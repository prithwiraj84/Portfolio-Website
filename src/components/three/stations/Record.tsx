"use client";
import { useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { ramp, smooth, world } from "@/lib/journey";
import { useStore } from "@/lib/store";
import { flowMaterial, type FlowUniforms } from "../materials";
import { damp, useAsset, useStationFrame } from "../util";

/* --------------------------------------------------------------- Experience */
/** An ivory room. The role starts at 2026 and the line keeps running: it is current. */
export function Conduit() {
  const flow = useMemo(() => flowMaterial({ speed: 0.10, density: 9, width: 0.10, gain: 0.3, color: 0x54595e, tint: new THREE.Color(0.10, 0.72, 0.9) }), []);
  const glow = useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color(0.1, 0.85, 1.05) }), []);
  const { root, n } = useAsset("conduit", useMemo(() => ({ FLOW: flow, SIGNAL: glow }), [flow, glow]));
  const g = useRef<THREE.Group>(null);
  const tall = useThree((s) => s.size.width < s.size.height || s.size.width < 640);
  useEffect(() => () => { flow.dispose(); glow.dispose(); }, [flow, glow]);
  useStationFrame(g, (t) => {
    const p = world.p.experience;
    (flow.userData.flow as FlowUniforms).uGain.value = 0.34 * smooth(p, -0.2, 0.1);
    for (let i = 0; i < 4; i++) {
      const a = smooth(p, -0.5 + i * 0.06, -0.12 + i * 0.06);
      n[`num_${i}`].rotation.y = (1 - a) * 1.2;
      // Portrait frames stack the year 20 / 26 so it fills the frame instead of shrinking into it
      n[`num_${i}`].position.x = tall ? ((i % 2) - 0.5) * 5 : -6.9 + i * 4.75;
      n[`num_${i}`].position.y = (tall && i < 2 ? 6.6 : 0.02) - (1 - a) * (tall ? 14 : 7);
    }
    for (let i = 0; i < 6; i++) {
      const w = n[`window_${i}`];
      const k = smooth(p, 0.19 + i * 0.14, 0.27 + i * 0.14);
      w.scale.set(1 + 0.02 * Math.sin(t * 3 + i), 0.9 + 0.12 * k, 0.9 + 0.12 * k);
    }
  });
  return (
    <group ref={g}>
      <primitive object={root} />
      <mesh rotation-x={-Math.PI / 2} position={[30, 0, 0]} receiveShadow>
        <planeGeometry args={[320, 160]} />
        <meshStandardMaterial color="#efe6d6" roughness={0.7} metalness={0} envMapIntensity={1.5} />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ Metrics */
/**
 * Every mark is one unit. The same field re-forms for each figure: 12 blocks, 5,000
 * marks, 50,000 points, 25 bars, 1,000 tiles with one dark. Nothing is sampled or scaled.
 */
const N = 5000;
type Form = { p: Float32Array; s: Float32Array; r: Float32Array; c: [number, number, number]; n: number };
function forms(): Form[] {
  const mk = (n: number, c: [number, number, number], f: (i: number) => [number, number, number, number, number, number, number]): Form => {
    const p = new Float32Array(N * 3), s = new Float32Array(N * 3), r = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const [x, y, z, a, b, d, q] = f(i % n);
      p.set([x, y, z], i * 3);
      if (i < n) s.set([a, b, d], i * 3);
      r[i] = q;
    }
    return { p, s, r, c, n };
  };
  const G = Math.PI * (3 - Math.sqrt(5));
  return [
    mk(12, [0.10, 0.105, 0.112], (i) => { const h = [1.9, 1.3, 2.3, 1.6, 2.0, 1.2, 1.5, 2.4, 1.8, 1.4, 2.1, 1.7][i]; return [((i % 4) - 1.5) * 2.15, (1 - Math.floor(i / 4)) * 2.55, ((i * 5) % 3 - 1) * 0.5, 1.6, 1.95, h, 0]; }),
    mk(5000, [0.06, 0.063, 0.068], (i) => { const r = 0.0805 * Math.sqrt(i + 0.5), a = i * G; const y = r * Math.sin(a), x = r * Math.cos(a); return [x, y, 0.85 * Math.cos(r * 0.95) - 0.3, 0.062, 0.062, 0.16, a]; }),
    mk(5000, [0.06, 0.063, 0.068], (i) => { const a = i * G, r = 0.0805 * Math.sqrt(i + 0.5); return [r * Math.cos(a) * 1.1, r * Math.sin(a) * 0.4, -2, 0, 0, 0, 0]; }),
    mk(25, [0.42, 0.43, 0.44], (i) => { const t = i / 24 - 0.5; return [0, t * 8.4, 0, 6.4, 0.17, 0.62, t * 3.1]; }),
    mk(1000, [0.95, 0.9, 0.8], (i) => [((i % 40) - 19.5) * 0.262, (12 - Math.floor(i / 40)) * 0.262, 0, 0.225, 0.225, 0.12, 0]),
  ];
}
const DARK_TILE = 612;

export function Field() {
  const tier = useStore((s) => s.tier);
  const { gl } = useThree();
  const mesh = useRef<THREE.InstancedMesh>(null);
  const g = useRef<THREE.Group>(null);
  const F = useMemo(() => forms(), []);
  const cur = useRef(-1);
  const geo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ metalness: 0.55, roughness: 0.42, envMapIntensity: 1 }), []);
  const cloud = useMemo(() => {
    const n = 50000, a = new Float32Array(n * 3), geoP = new THREE.BufferGeometry();
    for (let i = 0; i < n; i++) { const x = i % 250, y = (i / 250) | 0; a.set([(x / 249 - 0.5) * 2, (y / 199 - 0.5) * 2, ((i * 2654435761) >>> 0) / 4294967296], i * 3); }
    geoP.setAttribute("position", new THREE.BufferAttribute(a, 3));
    geoP.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 30);
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uA: { value: 0 }, uD: { value: 1 } },
      vertexShader: `uniform float uT,uA,uD; varying float vA,vC; void main(){ vec3 q=position; float r=q.z; float u=q.x, v=q.y;
        float tw=u*2.6+uT*.22; float w=1.9+.8*sin(u*3.+uT*.35);
        float y=v*w; float z=(sin(v*2.4+u*4.-uT*.5)*.55)*w*.55;
        vec3 p=vec3(u*7.4, y*cos(tw)-z*sin(tw), y*sin(tw)+z*cos(tw));
        p+= (r-.5)*vec3(.10,.10,.10); p*=mix(.25,1.,uA); p.x+=(1.-uA)*(r-.5)*14.;
        vec4 mv=modelViewMatrix*vec4(p,1.); vC=smoothstep(.985,1.,sin(u*9.-uT*1.4+r*6.283)); vA=uA; gl_PointSize=uD*(1.15+1.1*vC)*clamp(26./-mv.z,.5,2.2); gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `varying float vA,vC; void main(){ float a=smoothstep(.5,.2,length(gl_PointCoord-.5)); gl_FragColor=vec4(mix(vec3(.028,.030,.034),vec3(.0,.42,.54),vC),a*vA*.86);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    });
    return { geoP, m };
  }, []);
  useEffect(() => { cloud.m.uniforms.uD.value = gl.getPixelRatio() * (tier === "low" ? 1.1 : 1.35); }, [cloud, gl, tier]);
  useEffect(() => () => { geo.dispose(); mat.dispose(); cloud.geoP.dispose(); cloud.m.dispose(); }, [geo, mat, cloud]);
  const o = useMemo(() => new THREE.Object3D(), []);

  useLayoutEffect(() => { const c = new THREE.Color(0.06, 0.06, 0.07); for (let i = 0; i < N; i++) mesh.current?.setColorAt(i, c); }, []);

  useStationFrame(g, (t, dt) => {
    const me = mesh.current;
    if (!me || !g.current) return;
    const p = Math.min(4.999, Math.max(0, world.p.metrics * 5));
    const want = Math.floor(p) + smooth(p % 1, 0.8, 1);
    if (cur.current < 0) cur.current = want;
    const goal = damp(cur.current, want, 6, dt);
    const moved = Math.abs(goal - cur.current) > 1e-4;
    cur.current = goal;
    const a = Math.min(4, Math.floor(goal)), b = Math.min(4, a + 1), f = goal - a;
    g.current.rotation.y = 0.32 + Math.sin(t * 0.14) * 0.14 + world.pointer.x * 0.08 - (a >= 3 ? 0.2 : 0);
    g.current.rotation.x = 0.1 + world.pointer.y * -0.05;
    const cl = 1 - Math.min(1, Math.abs(goal - 2) * 1.6);
    cloud.m.uniforms.uA.value = smooth(cl, 0, 1);
    cloud.m.uniforms.uT.value = t;
    if (!moved && me.userData.done) return;
    me.userData.done = !moved;
    const A = F[a], B = F[b];
    const n = Math.max(A.n, f > 0.001 ? B.n : 0);
    const C = me.instanceColor!.array as Float32Array;
    for (let i = 0; i < n; i++) {
      const k = i * 3, u = Math.min(1, Math.max(0, f * 1.5 - (i / n) * 0.5)), e = u * u * (3 - 2 * u), h = 1 - e;
      o.position.set(A.p[k] * h + B.p[k] * e, A.p[k + 1] * h + B.p[k + 1] * e, A.p[k + 2] * h + B.p[k + 2] * e + Math.sin(e * Math.PI) * 1.4 * (((i * 7) % 5) / 5));
      o.scale.set(A.s[k] * h + B.s[k] * e, A.s[k + 1] * h + B.s[k + 1] * e, A.s[k + 2] * h + B.s[k + 2] * e);
      const spin = A.r[i] * h + B.r[i] * e;
      const bars = (a === 3 ? h : 0) + (b === 3 ? e : 0);
      o.rotation.set(0, spin * bars, spin * (1 - bars) * ((a === 1 ? h : 0) + (b === 1 ? e : 0)));
      o.updateMatrix();
      me.setMatrixAt(i, o.matrix);
      const dark = i === DARK_TILE ? (a === 4 ? 1 : b === 4 ? e : 0) : 0;
      for (let q = 0; q < 3; q++) C[k + q] = (A.c[q] * h + B.c[q] * e) * (1 - dark * 0.985);
    }
    me.count = n;
    me.instanceMatrix.needsUpdate = true;
    me.instanceColor!.needsUpdate = true;
  });
  return (
    <group ref={g}>
      <instancedMesh ref={mesh} args={[geo, mat, N]} castShadow receiveShadow frustumCulled={false} />
      <points geometry={cloud.geoP} material={cloud.m} frustumCulled={false} />
    </group>
  );
}

/* ------------------------------------------------------------------ Toolkit */
export function Console() {
  const live = useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 3.4, 4.2) }), []);
  const { root, n } = useAsset("console", useMemo(() => ({ SIGNAL: live }), [live]));
  const g = useRef<THREE.Group>(null);
  const { camera } = useThree();
  const keys = useMemo(() => Object.values(n).filter((o) => o.name.startsWith("k_")).map((o) => ({ o, id: o.name.slice(2), y: o.position.y, strip: n[`s_${o.name.slice(2)}`] })), [n]);
  const pick = useMemo(() => {
    const ray = new THREE.Raycaster(), at = new THREE.Vector2(), targets = keys.map((k) => k.o);
    return (x: number, y: number) => {
      ray.setFromCamera(at.set((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2), camera);
      return ray.intersectObjects(targets, false)[0]?.object.name.slice(2) ?? null;
    };
  }, [keys, camera]);
  const tall = useThree((s) => s.size.width < s.size.height || s.size.width < 640);
  const hover = useRef<string | null>(null);
  const mouse = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const onStage = () => world.p.toolkit > -0.4 && world.p.toolkit < 1.4;
    const onMove = (e: PointerEvent) => { if (e.pointerType === "mouse") mouse.current = { x: e.clientX, y: e.clientY }; };
    const onClick = (e: MouseEvent) => {
      if (!onStage() || (e.target as HTMLElement).closest("button,a")) return;
      const id = pick(e.clientX, e.clientY);
      if (id) useStore.getState().set({ tech: id });
    };
    addEventListener("pointermove", onMove, { passive: true });
    addEventListener("click", onClick);
    return () => { removeEventListener("pointermove", onMove); removeEventListener("click", onClick); document.documentElement.removeAttribute("data-key-hover"); };
  }, [pick]);
  useEffect(() => () => live.dispose(), [live]);

  useStationFrame(g, (t, dt) => {
    const p = world.p.toolkit;
    const active = useStore.getState().tech;
    // Portrait frames crop the tray, so slide the chosen key to the middle
    const chosen = tall && active ? keys.find((k) => k.id === active) : null;
    if (g.current) g.current.position.x = damp(g.current.position.x, chosen ? -chosen.o.position.x : 0, 5, dt);
    if (mouse.current && p > -0.4 && p < 1.4) {
      const id = pick(mouse.current.x, mouse.current.y);
      mouse.current = null;
      if (id !== hover.current) {
        hover.current = id;
        if (id && !(document.querySelector("#toolkit :hover")?.closest("button"))) useStore.getState().set({ tech: id });
        document.documentElement.toggleAttribute("data-key-hover", Boolean(id));
      }
    }
    keys.forEach((k, i) => {
      const rise = smooth(p, -0.45 + (i % 9) * 0.025, -0.1 + (i % 9) * 0.025);
      const on = k.id === active || k.id === hover.current;
      k.o.position.y = damp(k.o.position.y, k.y - (1 - rise) * 1.1 + (on ? 0.42 : 0) + Math.sin(t * 0.7 + i) * 0.006, 11, dt);
      k.strip.visible = on;
    });
  });
  return (
    <group ref={g} scale={0.98}>
      <primitive object={root} />
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.16, 0]} receiveShadow>
        {/* Short in z: the terrain sits lower, just beyond this bench */}
        <planeGeometry args={[160, 84]} />
        <meshStandardMaterial color="#0c0d0f" metalness={0.4} roughness={0.55} envMapIntensity={0.9} />
      </mesh>
    </group>
  );
}

/* ---------------------------------------------------------------- Education */
export function Cipher() {
  const { root, n } = useAsset("cipher");
  const g = useRef<THREE.Group>(null);
  useStationFrame(g, (t) => {
    const p = world.p.education;
    for (let k = 0; k < 7; k++) {
      const a = smooth(p, -0.3 + k * 0.09, 0.1 + k * 0.09);
      n[`ring_${k}`].rotation.x = (1 - a) * (k % 2 ? -3.1 : 2.6) * (1 + k * 0.15) + 0.0;
    }
    n.keyway.visible = p > 0.62;
    root.rotation.set(0.5 + 0.03 * Math.sin(t * 0.4), -0.5 + ramp(p, -0.5, 1.5) * 0.7, 0.16);
  });
  return <group ref={g}><primitive object={root} scale={1.08} /></group>;
}
