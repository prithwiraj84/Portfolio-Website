"use client";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { stage } from "@/lib/ecosystem";
import { world } from "@/lib/journey";
import { useStore } from "@/lib/store";
import { clock, materials } from "./materials";
import { damp } from "./util";

/** three's ACES fit on the CPU: a clear colour skips tone mapping unless a post chain runs. */
function aces(c: THREE.Color, exposure: number) {
  const r0 = (c.r * exposure) / 0.6, g0 = (c.g * exposure) / 0.6, b0 = (c.b * exposure) / 0.6;
  const fit = (v: number) => (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.432951) + 0.238081);
  const r = fit(0.59719 * r0 + 0.35458 * g0 + 0.04823 * b0), g = fit(0.076 * r0 + 0.90834 * g0 + 0.01566 * b0), b = fit(0.0284 * r0 + 0.13383 * g0 + 0.83777 * b0);
  const k = (v: number) => Math.min(1, Math.max(0, v));
  c.setRGB(k(1.60475 * r - 0.53108 * g - 0.07367 * b), k(-0.10208 * r + 1.10813 * g - 0.00605 * b), k(-0.00327 * r - 0.07276 * g + 1.07602 * b));
}

/** Camera, fog and light: everything the scroll timeline animates globally. */
export function Rig({ post }: { post: boolean }) {
  const { camera, scene, gl } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const tier = useStore((s) => s.tier);
  const reduced = useStore((s) => s.reduced);
  const key = useRef<THREE.DirectionalLight>(null);
  const rim = useRef<THREE.DirectionalLight>(null);
  const s = useMemo(() => ({ pos: new THREE.Vector3(), tgt: new THREE.Vector3(), px: 0, py: 0, right: new THREE.Vector3(), look: new THREE.Vector3(), fog: new THREE.Color() }), []);

  useEffect(() => {
    scene.fog = new THREE.FogExp2(0x000000, 0.026);
    scene.background = new THREE.Color(0, 0, 0);
    const k = key.current;
    const r = rim.current;
    if (k && r) scene.add(k.target, r.target);
    return () => { if (k && r) scene.remove(k.target, r.target); };
  }, [scene]);

  useFrame((_, raw) => {
    const dt = Math.min(raw, 1 / 20);
    const r = world.rig;
    if (!reduced) clock.value += dt;
    const l = world.snap ? 1e4 : 7;
    const p = s.pos, t = s.tgt;
    // The toolkit can hold the camera at one piece (k), or let the pointer tug at it (lean)
    const k = stage.k, n = stage.lean, a = n.k * 0.05 * (1 - k);
    const mix = (from: number, held: number, pull: number) => { const v = from + (pull - from) * a; return v + (held - v) * k; };
    p.set(damp(p.x, mix(r.x, stage.x, n.x), l, dt), damp(p.y, mix(r.y, stage.y, n.y), l, dt), damp(p.z, mix(r.z, stage.z, n.z), l, dt));
    t.set(damp(t.x, mix(r.tx, stage.tx, n.x + (n.x - r.tx) * 2), l, dt), damp(t.y, mix(r.ty, stage.ty, n.y), l, dt), damp(t.z, mix(r.tz, stage.tz, n.z), l, dt));
    if (world.snap) world.snap = false;

    // Opening move: a slow push from further back while the lights come up.
    const intro = world.intro;
    const back = (1 - intro) * 9 * Math.max(0, 1 - Math.max(0, world.p.hero) * 4);

    // Pointer parallax is a small orbit, not a pan, so near and far planes separate.
    s.px = damp(s.px, reduced ? 0 : world.pointer.x, 2.5, dt);
    s.py = damp(s.py, reduced ? 0 : world.pointer.y, 2.5, dt);
    s.look.copy(t).sub(p);
    const d = Math.min(s.look.length(), 30);
    s.right.crossVectors(s.look, cam.up).normalize();
    // Close to a piece, the pointer looks around it
    cam.position.copy(p).addScaledVector(s.right, s.px * d * (0.022 + 0.11 * k));
    cam.position.y += s.py * d * (0.014 + 0.05 * k);
    cam.position.z += back;
    cam.lookAt(t);
    cam.fov = r.fov;
    cam.updateProjectionMatrix();
    cam.projectionMatrix.elements[8] = -(r.sx + (stage.sx - r.sx) * k);
    cam.projectionMatrix.elements[9] = -(r.sy + (stage.sy - r.sy) * k);
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    cam.updateMatrixWorld();

    const lift = 0.04 + 0.96 * intro;
    s.fog.setRGB(r.fr * lift, r.fg * lift, r.fb * lift);
    (scene.background as THREE.Color).copy(s.fog);
    // three mixes fog in after tone mapping, so without a post chain both need the mapped colour
    if (!post) aces(scene.background as THREE.Color, gl.toneMappingExposure);
    const fog = scene.fog as THREE.FogExp2;
    fog.color.copy(scene.background as THREE.Color);
    fog.density = r.fd;
    scene.environmentIntensity = r.env * lift;
    materials().LAMP.color.setRGB(6 * lift, 5.04 * lift, 3.84 * lift);

    if (key.current && rim.current) {
      key.current.intensity = r.key * lift;
      rim.current.intensity = r.rim * lift;
      const tx = t.x, ty = Math.max(t.y, p.y - 40), tz = t.z;
      key.current.target.position.set(tx, ty, tz);
      key.current.position.set(tx - 9, ty + 17, tz + 11);
      rim.current.target.position.set(tx, ty, tz);
      rim.current.position.set(tx + 12, ty + 7, tz - 14);
    }
  }, -2);

  const shadow = tier !== "low";
  useEffect(() => { gl.shadowMap.enabled = shadow; }, [gl, shadow]);
  return (
    <>
      <directionalLight ref={key} color="#ffe9cf" castShadow={shadow} shadow-mapSize={tier === "high" ? [2048, 2048] : [1024, 1024]} shadow-bias={-0.0004} shadow-normalBias={0.04} shadow-radius={5}>
        <orthographicCamera attach="shadow-camera" args={[-17, 17, 17, -17, 0.5, 60]} />
      </directionalLight>
      <directionalLight ref={rim} color="#bfe6ff" />
    </>
  );
}
