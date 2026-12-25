"use client";
import { useGLTF } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import { SECTIONS, type SectionId } from "@/lib/journey";
import { useStore } from "@/lib/store";
import { dress } from "./materials";

export const damp = THREE.MathUtils.damp;

/** Load an asset, dress it once, and index its nodes by name. */
export function useAsset(name: string, override?: Partial<Record<string, THREE.Material>>) {
  const { scene } = useGLTF(`/models/${name}.glb`, false, true);
  return useMemo(() => {
    const root = scene.clone(true);
    dress(root, override);
    const n: Record<string, THREE.Object3D> = {};
    root.traverse((o) => { if (o.name) n[o.name] = o; });
    return { root, n };
    // `override` is created once per station with useMemo
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene]);
}
export const geometryOf = (o: THREE.Object3D) => (o as THREE.Mesh).geometry;

/** Stand-in target: programs differ between drawing to screen and drawing into the post chain. */
let offscreen: THREE.WebGLRenderTarget | null = null;

/**
 * Starts compiling everything under `root` without waiting. Drivers link in the background,
 * so a station that mounts two sections early costs nothing on the frame it appears.
 */
export function warm(root: THREE.Object3D, gl: THREE.WebGLRenderer, camera: THREE.Camera, scene: THREE.Scene) {
  const post = gl.toneMapping === THREE.NoToneMapping;
  const prev = gl.getRenderTarget();
  if (post) gl.setRenderTarget((offscreen ??= new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType })));
  gl.compile(root, camera, scene);
  if (post) gl.setRenderTarget(prev);
}
const linked = (gl: THREE.WebGLRenderer) => (gl.info.programs as unknown as { isReady(): boolean }[] | null)?.every((p) => p.isReady()) ?? true;

/**
 * Mounts its children when the visitor is within `ahead` sections, hides them whenever
 * the camera is out of range, and unmounts far-away stations on low-tier devices so
 * their GPU memory is released.
 */
export function Station({ id, at, radius = 60, ahead = 2, children }: { id: SectionId | SectionId[]; at: [number, number, number]; radius?: number; ahead?: number; children: ReactNode }) {
  const ids = Array.isArray(id) ? id : [id];
  const lo = Math.min(...ids.map((s) => SECTIONS.indexOf(s)));
  const hi = Math.max(...ids.map((s) => SECTIONS.indexOf(s)));
  const near = useStore((s) => s.ready || lo < 2 ? s.section >= lo - ahead && s.section <= hi + (s.tier === "low" ? 1 : ahead) : false);
  const low = useStore((s) => s.tier === "low");
  const [seen, setSeen] = useState(false);
  const g = useRef<THREE.Group>(null);
  if (near && !seen) setSeen(true);
  if (low && seen && !near && !g.current) setSeen(false); // left before it had finished loading
  const c = useMemo(() => new THREE.Vector3(...at), [at]);
  const show = near || seen;
  const get = useThree((s) => s.get);
  // Closed while the station's programs are still linking
  const gate = useRef({ open: false, since: 0 });
  useEffect(() => {
    if (!show || !g.current) return;
    const { gl, camera, scene } = get();
    gate.current = { open: false, since: performance.now() };
    warm(g.current, gl, camera, scene);
  }, [show, get]);
  useFrame(({ camera, gl }) => {
    if (!g.current) return;
    const k = gate.current;
    if (!k.open && k.since) k.open = linked(gl) || performance.now() - k.since > 4000;
    // Small devices free far stations, but never while the driver is still linking their programs
    if (low && !near && k.open) setSeen(false);
    g.current.visible = k.open && camera.position.distanceTo(c) < radius;
  }, -1);
  if (!show) return null;
  return <group ref={g} position={at}>{children}</group>;
}

/** Runs only while the enclosing station is actually on screen. */
export function useStationFrame(ref: React.RefObject<THREE.Object3D | null>, fn: (t: number, dt: number) => void) {
  useFrame((state, dt) => {
    let o: THREE.Object3D | null = ref.current;
    if (!o) return;
    while (o) {
      if (!o.visible) return;
      o = o.parent;
    }
    fn(state.clock.elapsedTime, Math.min(dt, 1 / 20));
  });
}

/** Pins a DOM label (id `anchor-…`) to a point in the scene. */
export function Anchor({ id, position, show }: { id: string; position: [number, number, number] | THREE.Vector3; show: () => number }) {
  const ref = useRef<THREE.Object3D>(null);
  const el = useRef<HTMLElement | null>(null);
  const v = useMemo(() => new THREE.Vector3(), []);
  useEffect(() => {
    const label = document.getElementById(`anchor-${id}`);
    el.current = label;
    // Stations unmount on small devices; their labels must leave with them
    return () => { if (label) label.style.opacity = "0"; };
  }, [id]);
  useFrame(({ camera, size }) => {
    if (!el.current || !ref.current) return;
    const a = show();
    ref.current.getWorldPosition(v).project(camera);
    const on = a > 0.01 && v.z < 1 && v.x > -1.02 && v.x < 1 - 190 / size.width && v.y > -0.98 && v.y < 0.84;
    el.current.style.opacity = on ? String(a) : "0";
    if (on) el.current.style.transform = `translate3d(${((v.x + 1) / 2) * size.width}px, ${((1 - v.y) / 2) * size.height}px, 0)`;
  });
  return <object3D ref={ref} position={position} />;
}
