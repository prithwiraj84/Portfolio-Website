"use client";
import { useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import * as THREE from "three";
import { clamp, LEVEL, smooth, world } from "@/lib/journey";
import { flowMaterial, materials, type FlowUniforms } from "../materials";
import { geometryOf, useAsset, useStationFrame } from "../util";

/** 0 → 1 while level k is in view; peaks (and holds) near 0.5. */
const level = (k: number) => clamp((world.p.capabilities - 0.11 - k * 0.148) / 0.148, -0.5, 1.5);
type Nodes = Record<string, THREE.Object3D>;
type Frame = (l: number, t: number) => void;

function Level({ k, children, frame, tilt = [0, 0, 0] }: { k: number; children: ReactNode; frame: Frame; tilt?: [number, number, number] }) {
  const g = useRef<THREE.Group>(null);
  useStationFrame(g, (t) => {
    if (!g.current) return;
    const l = level(k);
    const near = world.p.capabilities > -0.2 && Math.abs(l - 0.5) < 1.2;
    for (const c of g.current.children) c.visible = near;
    if (near) frame(l, t);
    // The first level assembles out of the dark once the last section has cleared
    if (k === 0) g.current.scale.setScalar(Math.max(0.001, smooth(world.p.capabilities, -0.2, -0.03)));
  });
  return <group ref={g} position={[0, -LEVEL * k, 0]} rotation={tilt}>{children}</group>;
}

/** Each level gets its own conduit uniforms so only the one in view is awake. */
function useFlow(speed: number, density: number, width = 0.1) {
  return useMemo(() => {
    const m = flowMaterial({ speed, density, width, gain: 0 });
    return { override: { FLOW: m }, u: m.userData.flow as FlowUniforms };
  }, [speed, density, width]);
}

function Cortex() {
  const f = useFlow(0.5, 1, 0.5);
  const { root, n } = useAsset("d1_ai", f.override);
  return (
    <Level k={0} frame={(l, t) => {
      const wake = smooth(l, 0.05, 0.6);
      n.lattice.rotation.set(0, -0.5 + l * 0.9 + t * 0.03, 0);
      n.lattice.scale.setScalar(1.25 - 0.25 * smooth(l, -0.2, 0.45));
      n.shards.rotation.set(l * 0.4, -t * 0.05 - l * 1.2, 0);
      n.shards.scale.setScalar(0.86 + 0.16 * wake);
      n.synapse.rotation.y = t * 0.12;
      n.core.scale.setScalar(0.5 + 0.5 * wake + 0.05 * Math.sin(t * 2));
      f.u.uGain.value = wake;
    }}><primitive object={root} scale={1.25} /></Level>
  );
}

function Stack() {
  const f = useFlow(0.55, 2, 0.14);
  const { root, n } = useAsset("d2_stack", f.override);
  return (
    <Level k={1} tilt={[0.34, 0.62, 0]} frame={(l, t) => {
      const e = smooth(l, 0, 0.55);
      for (let i = 0; i < 5; i++) n[`layer_${i}`].position.y = (2 - i) * (0.26 + 0.72 * e) + Math.sin(t * 0.6 + i) * 0.015;
      f.u.uGain.value = e;
      n.cta_0.visible = l > 0.42;
    }}><primitive object={root} scale={1.05} /></Level>
  );
}

function Gates() {
  const f = useFlow(0.9, 1, 0.3);
  const { root, n } = useAsset("d3_backend", f.override);
  const off = [2.1, -1.5, 2.7, -0.9];
  return (
    <Level k={2} tilt={[0, -0.42, 0]} frame={(l, t) => {
      // Tumblers settle outside-in; only when all four agree does the request go through.
      for (let i = 0; i < 4; i++) {
        const a = smooth(l, 0.02 + (3 - i) * 0.09, 0.2 + (3 - i) * 0.09);
        n[`tumbler_${i}`].rotation.z = off[i] * (1 - a) + 0.012 * Math.sin(t * 0.7 + i) * (1 - a);
      }
      const pass = smooth(l, 0.46, 0.56);
      f.u.uGain.value = pass;
      n.request.position.y = (1 - pass) * 1.4;
      n.status.scale.setScalar(0.35 + 0.65 * pass);
    }}><primitive object={root} scale={1.02} /></Level>
  );
}

function Platters() {
  const { root, n } = useAsset("d4_database");
  return (
    <Level k={3} tilt={[0.32, 0, -0.08]} frame={(l, t) => {
      for (let i = 0; i < 7; i++) n[`platter_${i}`].rotation.y = t * (i % 2 ? -0.16 : 0.12) * 0.6 + i * 0.9 + l * (i % 2 ? -2.4 : 2.0);
      n.arm.rotation.y = 0.55 - 0.5 * smooth(l, 0.1, 0.5) + 0.05 * Math.sin(t * 1.7);
      n.sector.visible = l > 0.3;
    }}><primitive object={root} scale={1.15} /></Level>
  );
}

function Containers() {
  const { root, n } = useAsset("d5_cloud");
  const mesh = useRef<THREE.InstancedMesh>(null);
  const cells = useMemo(() => {
    n.container.visible = false;
    const out: { p: THREE.Vector3; d: number; c: THREE.Color }[] = [];
    const tones = [0x8d9195, 0x3a3e43, 0x8d9195, 0xcfc4b0, 0x5b6065, 0x3a3e43].map((c) => new THREE.Color(c));
    for (let y = 0; y < 4; y++) for (let z = 0; z < 3; z++) for (let x = 0; x < 3; x++) {
      const h = (x * 7 + y * 13 + z * 5) % 11;
      if (h === 4 || h === 9) continue; // vacancies: room to scale into
      out.push({ p: new THREE.Vector3((x - 1) * 1.3, (y - 1.5) * 0.6, (z - 1) * 0.6), d: (y * 9 + z * 3 + x) / 36, c: tones[h % tones.length] });
    }
    return out;
  }, [n]);
  const m4 = useMemo(() => new THREE.Matrix4(), []);
  useLayoutEffect(() => { cells.forEach((c, i) => mesh.current?.setColorAt(i, c.c)); }, [cells]);
  return (
    <Level k={4} tilt={[0.26, -0.55, 0]} frame={(l, t) => {
      if (!mesh.current) return;
      const q = smooth(l, -0.1, 0.62);
      cells.forEach((c, i) => {
        const a = smooth(q, c.d * 0.62, c.d * 0.62 + 0.38);
        m4.makeTranslation(c.p.x, c.p.y + (1 - a) * 3.4, c.p.z);
        const s = a < 0.02 ? 0 : 1;
        m4.elements[0] = m4.elements[5] = m4.elements[10] = s;
        mesh.current!.setMatrixAt(i, m4);
      });
      mesh.current.instanceMatrix.needsUpdate = true;
      n.gantry.position.x = 1.3 * Math.sin(q * 9.4 + t * 0.12);
    }}>
      <group scale={1.12}>
        <primitive object={root} />
        <instancedMesh ref={mesh} args={[geometryOf(n.container), materials().TITANIUM, cells.length]} castShadow receiveShadow frustumCulled={false} />
      </group>
    </Level>
  );
}

function Orrery() {
  const f = useFlow(0.8, 1, 0.35);
  const { root, n } = useAsset("d6_agents", f.override);
  return (
    <Level k={5} tilt={[0.36, 0, 0.1]} frame={(l, t) => {
      const w = smooth(l, 0, 0.55);
      for (let i = 0; i < 6; i++) n[`agent_${i}`].rotation.y = i * 2.4 + (t * 0.22 + l * 2.6) * (1.5 - i * 0.17) * (i % 2 ? -1 : 1);
      n.director.rotation.set(t * 0.1, t * 0.16 + l, 0);
      n.halo.scale.setScalar(0.7 + 0.3 * w);
      f.u.uGain.value = w;
    }}><primitive object={root} scale={0.98} /></Level>
  );
}

const FRAMES = 8;
function Shaft() {
  const { n } = useAsset("hall") as { n: Nodes };
  const a = useRef<THREE.InstancedMesh>(null);
  const b = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    for (let i = 0; i < FRAMES; i++) {
      m.makeRotationY((i % 2) * (Math.PI / 2)).scale(new THREE.Vector3(1.45, 1.6, 1.45)).setPosition(0, LEVEL * 0.5 - i * LEVEL, 3);
      a.current?.setMatrixAt(i, m);
      b.current?.setMatrixAt(i, m);
    }
    if (a.current && b.current) a.current.instanceMatrix.needsUpdate = b.current.instanceMatrix.needsUpdate = true;
  }, []);
  const m = materials();
  // Node offsets were only for laying the kit out in Blender; geometry is authored about its own origin
  const lampGeo = useMemo(() => geometryOf(n.shaft_lamp).clone().translate(-60, 0, 0), [n]);
  return (
    <>
      <instancedMesh ref={a} args={[geometryOf(n.shaft), m.GRAPHITE, FRAMES]} receiveShadow frustumCulled={false} />
      <instancedMesh ref={b} args={[lampGeo, m.LAMP, FRAMES]} frustumCulled={false} />
    </>
  );
}

export function Disciplines() {
  return (<><Shaft /><Cortex /><Stack /><Gates /><Platters /><Containers /><Orrery /></>);
}
