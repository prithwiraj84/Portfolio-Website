"use client";
import { useTexture } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { drifted, focusWorld, leanTo, stackAt, stage, WORLDS } from "@/lib/ecosystem";
import { AT, clamp, smooth, world } from "@/lib/journey";
import { useStore } from "@/lib/store";
import { damp, useStationFrame } from "../../util";
import { arrival, targets, tour } from "./piece";
import { PIECES } from "./pieces";

const ORIGIN = AT.ecosystem;
/** Light lying on the floor under each piece. One draw call. */
function Pools({ groups }: { groups: React.RefObject<(THREE.Group | null)[]> }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const [geo, mat] = useMemo(() => [new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: "varying vec2 v; varying vec3 c; void main(){ v=uv*2.-1.; c=instanceColor; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }",
    fragmentShader: `varying vec2 v; varying vec3 c; void main(){ float r=length(v); gl_FragColor=vec4(c*exp(-r*r*3.4)*smoothstep(1.,.4,r),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
  })], []);
  useEffect(() => () => { geo.dispose(); mat.dispose(); }, [geo, mat]);
  const o = useMemo(() => new THREE.Object3D(), []), c = useMemo(() => new THREE.Color(), []), lit = useRef(WORLDS.map(() => 0));
  useStationFrame(mesh, (_, dt) => {
    const m = mesh.current;
    if (!m) return;
    const { world: up, hover } = useStore.getState();
    WORLDS.forEach((w, i) => {
      const want = (tour.on ? 0.8 : up === null ? (hover === null ? 0.7 : hover === i ? 1.25 : 0.42) : up === i ? 0.9 : 0.05) * smooth(arrival(i), 0, 0.5);
      lit.current[i] = THREE.MathUtils.damp(lit.current[i], want, 3.6, dt);
      const g = groups.current?.[i];
      if (g) o.position.set(g.position.x, g.position.y + 0.012, g.position.z);
      o.rotation.x = -Math.PI / 2;
      o.scale.setScalar(w.size * [9, 8, 7, 10, 9, 10, 10][i]);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, c.setRGB(...w.lamp.c).multiplyScalar(0.085 * lit.current[i]));
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  });
  return <instancedMesh ref={mesh} args={[geo, mat, WORLDS.length]} frustumCulled={false} renderOrder={-1} />;
}

/**
 * Black mirror. No scene light touches it, so copy always has dark ground behind it; it shows
 * only what stands on it, softer with distance, and fades out before it could draw a horizon.
 * Additive, so it cannot show as a dark slab while the lights are still on.
 */
const MIRROR = {
  name: "GalleryFloor",
  uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, tRough: { value: null }, uMid: { value: new THREE.Vector3() }, uGain: { value: 1 } },
  vertexShader: "uniform mat4 textureMatrix; varying vec4 vR; varying vec3 vW; void main(){ vR=textureMatrix*vec4(position,1.); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }",
  fragmentShader: `uniform sampler2D tDiffuse, tRough; uniform vec3 uMid; uniform float uGain; varying vec4 vR; varying vec3 vW;
    void main(){
      vec2 q = vW.xz - uMid.xz; float far = smoothstep(1., .35, length(q / vec2(34., 24.)));
      vec3 v = cameraPosition - vW; float d = length(v), fr = pow(1. - v.y / d, 3.);
      float r = texture2D(tRough, vW.xz * .07).g;
      vec2 uv = vR.xy / vR.w + (r - .6) * .0022;
      // Reflections stretch towards the eye and blur with roughness
      vec3 c = vec3(0.); float s = 0.;
      float j = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5;
      for (int i = -4; i <= 4; i++) { float k = float(i) + j, w = exp(-k * k * .11); c += w * min(texture2D(tDiffuse, uv + vec2(k * .0009, k * .0050) * (.4 + r)).rgb, vec3(3.)); s += w; }
      c /= s;
      gl_FragColor = vec4(c * (.05 + .36 * fr) * (1.2 - .7 * r) * far * uGain, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
};
function Floor({ awake }: { awake: boolean }) {
  const high = useStore((s) => s.tier === "high");
  const rough = useTexture("/textures/floor-rough.webp", (t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; });
  const floor = useMemo(() => {
    const w = high ? 1280 : 768;
    const m = new Reflector(new THREE.PlaneGeometry(76, 54), { textureWidth: w, textureHeight: Math.round(w * 0.5), shader: MIRROR, multisample: high ? 4 : 0, clipBias: 0.002 });
    const u = (m.material as THREE.ShaderMaterial).uniforms;
    Object.assign(m.material, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    u.tRough.value = rough; u.uMid.value.set(ORIGIN[0], 0, ORIGIN[2] + 2);
    m.rotation.x = -Math.PI / 2;
    m.renderOrder = -3;
    return m;
  }, [high, rough]);
  useEffect(() => () => { floor.geometry.dispose(); floor.dispose(); }, [floor]);
  const ref = useRef<THREE.Object3D>(null);
  useStationFrame(ref, () => { (floor.material as THREE.ShaderMaterial).uniforms.uGain.value = smooth(world.p.toolkit, -0.2, 0); });
  // The mirror draws the gallery a second time, so it only exists while the gallery is on screen
  return <primitive ref={ref} object={floor} visible={awake} />;
}

/** In the tour each piece gets a small stage of its own instead of the shared floor. */
function Stand({ size }: { size: number }) {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: "varying vec2 v; void main(){ v=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: `varying vec2 v; void main(){ float r=length(v); gl_FragColor=vec4(vec3(.018,.019,.022),smoothstep(1.,.35,r)*.95);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
  }), []);
  useEffect(() => () => mat.dispose(), [mat]);
  return <mesh rotation-x={-Math.PI / 2} position-y={-0.01} material={mat} renderOrder={-2}><planeGeometry args={[size, size]} /></mesh>;
}

export function Ecosystem({ isTour }: { isTour: boolean }) {
  const g = useRef<THREE.Group>(null);
  const groups = useRef<(THREE.Group | null)[]>([]);
  const stop = useStore((s) => s.stop), low = useStore((s) => s.tier === "low");
  const [awake, setAwake] = useState(false);
  const [seen, setSeen] = useState(() => new Set<number>());
  const { camera, size } = useThree();
  // Laid out for a 1.95:1 window; narrower and wider ones close up or open out
  const spread = clamp(size.width / size.height / 1.95, 0.87, 1.12);

  useEffect(() => { tour.on = isTour; return () => { tour.on = false; }; }, [isTour]);
  useEffect(() => { stage.spread = spread; }, [spread]);
  // The tour only builds the pieces around the visitor; the gallery needs all seven
  const want = WORLDS.map((_, i) => i).filter((i) => !isTour || Math.abs(i - stop) <= 1);
  if (want.some((i) => !seen.has(i))) setSeen(new Set([...seen, ...want]));

  const find = useMemo(() => {
    const ray = new THREE.Raycaster(), local = new THREE.Ray(), inv = new THREE.Matrix4(), v = new THREE.Vector3(), at = new THREE.Vector2();
    return (x: number, y: number) => {
      ray.setFromCamera(at.set((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2), camera);
      let best = null as { world: number; tech: string } | null, d = Infinity;
      for (let i = 0; i < groups.current.length; i++) {
        const o = groups.current[i];
        if (!o?.visible) continue;
        local.copy(ray.ray).applyMatrix4(inv.copy(o.matrixWorld).invert());
        for (const { tech, box } of targets[i]) {
          if (!local.intersectBox(box, v)) continue;
          const k = v.applyMatrix4(o.matrixWorld).distanceTo(ray.ray.origin);
          if (k < d) { d = k; best = { world: i, tech }; }
        }
      }
      return best;
    };
  }, [camera]);

  // Pointer: hovering a tool names it, choosing it steps up to its piece
  const mouse = useRef<{ x: number; y: number } | null>(null), off = useRef(0);
  useEffect(() => {
    stage.pick = find;
    const live = () => world.p.toolkit > (tour.on ? -0.02 : 0.1) && world.p.toolkit < 1.02;
    const html = document.documentElement;
    const move = (e: PointerEvent) => { if (e.pointerType === "mouse") mouse.current = { x: e.clientX, y: e.clientY }; };
    const click = (e: MouseEvent) => {
      if (!live() || (e.target as HTMLElement).closest("button,a,header,[role=dialog]")) return;
      const hit = find(e.clientX, e.clientY);
      if (!hit) return;
      if (tour.on) { if (hit.world === tour.at && hit.tech) useStore.getState().set({ tech: hit.tech }); }
      else if (useStore.getState().world !== hit.world) focusWorld(hit.world, ORIGIN, hit.tech ?? undefined);
      else if (hit.tech) useStore.getState().set({ tech: hit.tech });
    };
    addEventListener("pointermove", move, { passive: true });
    addEventListener("click", click);
    return () => { stage.pick = null; removeEventListener("pointermove", move); removeEventListener("click", click); html.removeAttribute("data-key-hover"); };
  }, [find]);

  const v = useMemo(() => new THREE.Vector3(), []);
  const held = useRef(WORLDS.map(() => ({ x: 0, y: 0, dx: 0, dy: 0 })));
  useStationFrame(g, (_, dt) => {
    const p = world.p.toolkit, s = useStore.getState(), on = p > -0.2 && p < 1.3;
    if (on !== awake) setAwake(on);
    tour.at = s.stop;
    groups.current.forEach((o, i) => { if (o) o.visible = tour.on ? Math.abs(p * WORLDS.length - 0.5 - i) < 1.35 && arrival(i) > 0.001 : arrival(i) > 0.001; });

    if (!tour.on && s.world !== null && (drifted() || p < -0.05 || p > 1.05)) focusWorld(null, ORIGIN);

    if (mouse.current) {
      const over = document.querySelector("#toolkit :is(button, a, .eco-panel, .eco-tag):hover");
      const hit = p > 0.1 && p < 1.02 && !over ? find(mouse.current.x, mouse.current.y) : null;
      mouse.current = null;
      const html = document.documentElement;
      html.toggleAttribute("data-key-hover", Boolean(hit) && (s.world === null || hit!.world === s.world));
      if (!over && !tour.on) {
        if (s.world === null) {
          if (hit) { off.current = 0; if (hit.world !== s.hover || hit.tech !== s.tech) { if (hit.world !== s.hover) leanTo(hit.world, ORIGIN); s.set({ hover: hit.world, tech: hit.tech }); } }
          else if (s.hover !== null && !off.current) off.current = performance.now();
        } else if (hit?.world === s.world && hit.tech && hit.tech !== s.tech) s.set({ tech: hit.tech });
      }
    }
    // A short grace period, so crossing a gap between two parts does not blink
    if (off.current && performance.now() - off.current > 260) { off.current = 0; if (s.world === null) { leanTo(null, ORIGIN); s.set({ hover: null, tech: null }); } }

    // Captions hang from points in the gallery
    if (tour.on) return;
    WORLDS.forEach((w, i) => {
      const el = document.getElementById(`eco-tag-${w.id}`);
      const o = groups.current[i];
      if (!el || !o) return;
      v.set(o.position.x + w.tag.p[0] * w.size, o.position.y + w.tag.p[1] * w.size, o.position.z + w.tag.p[2] * w.size);
      o.parent!.localToWorld(v).project(camera);
      const W = el.offsetWidth, H = el.offsetHeight, pad = size.width * 0.032;
      const x = clamp(((v.x + 1) / 2) * size.width - (w.tag.side === "c" ? W / 2 : w.tag.side === "r" ? W : 0), pad, size.width - W - pad);
      const y = clamp(((1 - v.y) / 2) * size.height - (w.tag.above ? H : 0), 78, size.height - H - 14);
      // The camera leans while a piece is pointed at: its caption must not slip out from under the pointer
      const h = held.current[i], pinned = s.hover === i && el.matches(":hover");
      h.dx = pinned ? h.x - x : damp(h.dx, 0, 7, dt);
      h.dy = pinned ? h.y - y : damp(h.dy, 0, 7, dt);
      h.x = x + h.dx; h.y = y + h.dy;
      el.style.transform = `translate3d(${h.x.toFixed(1)}px, ${h.y.toFixed(1)}px, 0)`;
      el.dataset.up = String(arrival(i) > 0.92 && p < 1);
    });
  });

  return (
    <group ref={g}>
      {WORLDS.map((w, i) => {
        const Piece = PIECES[i], at = isTour ? stackAt(i) : [w.at[0] * spread, w.at[1], w.at[2]] as [number, number, number];
        return (
          <group key={w.id} ref={(o) => { groups.current[i] = o; }} position={at} rotation-y={w.turn} scale={w.size}>
            {seen.has(i) && <Suspense fallback={null}><Piece i={i} />{isTour && <Stand size={11} />}</Suspense>}
          </group>
        );
      })}
      <Pools groups={groups} />
      {!isTour && !low && <Suspense fallback={null}><Floor awake={awake} /></Suspense>}
    </group>
  );
}
