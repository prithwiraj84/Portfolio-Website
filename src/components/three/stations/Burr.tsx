"use client";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { clamp, ramp, smooth, world } from "@/lib/journey";
import { Beam } from "../Atmosphere";
import { CYAN, WARM } from "../materials";
import { damp, useAsset, useStationFrame } from "../util";
import { Hall } from "./Hero";

function useBurr() {
  const signal = useMemo(() => new THREE.MeshBasicMaterial({ color: CYAN.clone().multiplyScalar(3) }), []);
  const asset = useAsset("burr", useMemo(() => ({ SIGNAL: signal }), [signal]));
  const pieces = useMemo(
    () => Object.values(asset.n).filter((o) => o.name.startsWith("piece")).map((o) => ({ o, home: o.position.clone(), r: o.position.length() })).sort((a, b) => a.r - b.r),
    [asset],
  );
  return { ...asset, signal, pieces };
}

/** Identity: a solid block that turns out to be a system of interlocking parts. */
export function Identity() {
  const { root, n, signal, pieces } = useBurr();
  const g = useRef<THREE.Group>(null);
  useStationFrame(g, (t) => {
    const p = world.p.about;
    const apart = smooth(p, 0.3, 0.74);
    const leave = smooth(p, 0.94, 1.2);
    pieces.forEach(({ o, home }, i) => {
      // outer pieces let go first, one after another
      const k = smooth(apart, 0.3 * (1 - i / pieces.length), 0.7 + 0.3 * (1 - i / pieces.length));
      const e = 1 + k * 1.15 + leave * 5;
      o.position.set(home.x * e, home.y * e + Math.sin(t * 0.5 + i) * 0.03 * k, home.z * e);
      o.rotation.set(leave * home.y * 0.5, leave * home.x * 0.5, k * 0.02 * Math.sin(t * 0.3 + i * 2));
    });
    const c = 1 + 0.12 * Math.sin(t * 1.4);
    n.core.scale.setScalar((1 - leave * 0.999) * (1 + apart * 0.12));
    signal.color.copy(CYAN).multiplyScalar((0.6 + 3.4 * apart) * c);
    root.rotation.set(0.12 * apart, 0.5 + ramp(p, -0.6, 1.1) * 1.1 + t * 0.02, 0);
  });
  return (
    <group ref={g}>
      <primitive object={root} />
      <Beam top={0.5} bottom={3.6} height={14} position={[0, 4.6, 0]} color={WARM} gain={() => 0.05 * smooth(world.p.about, -0.5, 0) * (1 - smooth(world.p.about, 0.9, 1.05))} />
    </group>
  );
}

/** Contact: the same cube, whole except for one piece. Hovering the call to action seats it. */
export function Finale() {
  const { root, n, signal, pieces } = useBurr();
  const g = useRef<THREE.Group>(null);
  const s = useRef({ dock: 0 });
  const key = useMemo(() => {
    const e = pieces.find((q) => q.o.name === "piece_key")!;
    return { ...e, dir: new THREE.Vector3(0.42, 1, 0.3).normalize() };
  }, [pieces]);
  useStationFrame(g, (t, dt) => {
    s.current.dock = damp(s.current.dock, world.dock, 5, dt);
    const d = s.current.dock;
    const arrive = smooth(world.p.contact, -0.4, 0.5);
    pieces.forEach(({ o, home }) => {
      const e = 1 + (1 - arrive) * 0.9;
      if (o !== key.o) o.position.copy(home).multiplyScalar(e);
    });
    const gap = (1 - d) * (1.5 + (1 - arrive) * 1.6);
    key.o.position.copy(key.home).addScaledVector(key.dir, gap);
    key.o.position.y += Math.sin(t * 0.8) * 0.06 * (1 - d);
    key.o.rotation.set((1 - d) * 0.22, (1 - d) * (0.35 + Math.sin(t * 0.4) * 0.08), (1 - d) * -0.12);
    n.core.scale.setScalar(1);
    signal.color.copy(CYAN).multiplyScalar(clamp(1.6 + 0.5 * Math.sin(t * 1.2) + d * 5, 0, 8));
    root.rotation.y = -0.18 + Math.sin(t * 0.12) * 0.12;
  });
  return (
    <group ref={g}>
      <Hall floor={-3.4} from={30} count={13} reflect />
      <primitive object={root}>
        <mesh material={signal} position={[1.24, 1.24, 1.24]}><boxGeometry args={[0.34, 0.34, 0.34]} /></mesh>
      </primitive>
      <Beam top={0.4} bottom={4.4} height={14} position={[0, 4.4, 0]} color={WARM} gain={() => 0.06 * smooth(world.p.contact, -0.4, 0.2)} />
    </group>
  );
}
