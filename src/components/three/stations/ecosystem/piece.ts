import { useGLTF } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { smooth, world } from "@/lib/journey";
import { stage, WORLDS } from "@/lib/ecosystem";
import { useStore } from "@/lib/store";
import { damp, useStationFrame, warm } from "../../util";
import { makeKit, type Finish, type Kit } from "./kit";

export type Home = { p: THREE.Vector3; r: THREE.Euler };
/** A tool's volume in the piece's own space, for the pointer. */
export type Target = { tech: string; box: THREE.Box3 };
export const targets: Target[][] = WORLDS.map(() => []);

/** What a piece needs to know to move this frame. */
export type Now = {
  t: number; dt: number;
  /** 0 → 1 as the visitor arrives; each piece builds itself out of it */
  a: number;
  /** attention: 0 idle, 0.5 under the pointer, 1 stepped up to */
  heat: number;
  /** 0 → 1 for the tool being shown, and the strongest of them all */
  on: (tech: string) => number; any: number;
};

/** On upright and short screens the pieces come one at a time; see `Ecosystem`. */
export const tour = { on: false, at: 0 };
export const arrival = (i: number) => {
  const p = world.p.toolkit;
  return tour.on ? smooth(p * WORLDS.length, i - 0.32, i + 0.14) : smooth(p, -0.2 + i * 0.045, 0.1 + i * 0.045);
};
export const ease = (a: number, from: number, to: number) => smooth(a, from, to);

/** Loads a piece, gives every part its finish, and remembers where everything belongs. */
export function usePiece(i: number, file: string, finish: (mesh: THREE.Mesh, name: string) => [Finish, string?] = (_, f) => [f as Finish]) {
  const { scene } = useGLTF(`/models/${file}.glb`, false, true);
  const kit = useMemo(() => makeKit(WORLDS[i].lamp), [i]);
  const get = useThree((s) => s.get);
  const g = useRef<THREE.Group>(null);
  const asset = useMemo(() => {
    const root = scene.clone(true), n: Record<string, THREE.Object3D> = {}, home: Record<string, Home> = {};
    root.traverse((o) => {
      if (o.name) { n[o.name] = o; home[o.name] = { p: o.position.clone(), r: o.rotation.clone() }; }
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const [f, part] = finish(mesh, (mesh.material as THREE.Material).name);
      mesh.material = kit.get(f, part);
      const solid = !["SMOKE", "CRYSTAL", "SIGNAL", "LAMP", "FLOW", "WEAVE"].includes(f);
      mesh.castShadow = mesh.receiveShadow = solid;
    });
    return { root, n, home };
    // `finish` is a constant of each piece
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene, kit]);
  useEffect(() => {
    const { gl, camera, scene: world3 } = get();
    if (g.current) warm(g.current, gl, camera, world3);
  }, [get, asset]);
  useEffect(() => () => kit.dispose(), [kit]);
  return { i, g, kit, ...asset };
}
export type Piece = ReturnType<typeof usePiece>;

/** Volumes around named parts, measured once while everything is still at home. */
export function useTargets({ i, root, n }: Piece, parts: Record<string, string | string[] | [number[], number[]]>, pad = 0.12) {
  useEffect(() => {
    const at = root.parent;
    root.updateWorldMatrix(true, true);
    const inv = at ? at.matrixWorld.clone().invert() : new THREE.Matrix4();
    targets[i] = Object.entries(parts).map(([tech, of]) => {
      const box = new THREE.Box3();
      if (typeof of !== "string" && Array.isArray(of[0])) box.set(new THREE.Vector3(...(of[0] as number[])), new THREE.Vector3(...(of[1] as unknown as number[])));
      else for (const name of [of].flat() as string[]) box.union(new THREE.Box3().setFromObject(n[name], true).applyMatrix4(inv));
      return { tech, box: box.expandByScalar(pad) };
    });
    return () => { targets[i] = []; };
    // Measured once, when the piece mounts
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [root]);
}

const w = new THREE.Vector3();
const from = (o: THREE.Object3D): [number, number] => { o.getWorldPosition(w); return [w.x - stage.x, w.z - stage.z]; };

/** Runs the piece: attention, light and tool highlights are shared; `move` is its own. */
export function usePieceFrame(piece: Piece, move: (s: Now) => void) {
  const { i, g, kit } = piece;
  const st = useRef({ heat: 0, on: Object.fromEntries(WORLDS[i].items.map((k) => [k, 0])) as Record<string, number> });
  const now = useRef<Now | null>(null);
  useStationFrame(g, (t, dt) => {
    const { world: up, hover, tech } = useStore.getState();
    const s = st.current, a = arrival(i), mine = tour.on ? tour.at === i : up === i;
    const near = mine || (up === null && hover === i);
    s.heat = damp(s.heat, mine ? 1 : near ? 0.5 : 0, 3.2, dt);
    let any = 0;
    for (const k of WORLDS[i].items) { s.on[k] = damp(s.on[k], near && tech === k ? 1 : 0, 6, dt); any = Math.max(any, s.on[k]); }
    for (const k of WORLDS[i].items) kit.part(k).value = 1 + 0.16 * s.on[k] - 0.5 * (any - s.on[k]);
    for (const k of WORLDS[i].items) kit.part(`sig-${k}`).value = s.on[k];
    // Stepping up to a piece clears whatever stands between it and the visitor
    const blocks = up !== null && !mine && g.current && Math.hypot(...from(g.current)) < Math.hypot(stage.tx - stage.x, stage.tz - stage.z) + 1.5;
    const want = tour.on ? 1.1 : up === null ? (hover === null ? 1 : near ? 1.3 : 0.62) : mine ? 1.15 : blocks ? 0 : 0.025;
    kit.lit.value = damp(kit.lit.value, want * smooth(a, 0, 0.5), 3.6, dt);
    kit.energy.value = damp(kit.energy.value, near ? 1 : 0.3, 2.6, dt);
    if (g.current) g.current.scale.setScalar(blocks && kit.lit.value < 0.02 ? 0.0001 : 1);
    if (g.current) kit.lampAt.value.set(...WORLDS[i].lamp.p).applyMatrix4(g.current.parent!.matrixWorld);
    const r = (now.current ??= { t: 0, dt: 0, a: 0, heat: 0, on: (k) => s.on[k], any: 0 });
    r.t = t; r.dt = dt; r.a = a; r.heat = s.heat; r.any = any;
    move(r);
  });
}
export type { Finish, Kit };
