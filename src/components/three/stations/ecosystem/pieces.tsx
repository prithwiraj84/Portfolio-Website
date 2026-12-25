"use client";
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { world } from "@/lib/journey";
import { useStore } from "@/lib/store";
import { damp, geometryOf } from "../../util";
import { ease, usePiece, usePieceFrame, useTargets, type Finish } from "./piece";

const after = (name: string, prefix: string) => (name.startsWith(prefix) ? name.slice(prefix.length) : null);

/** The nearest named ancestor that stands for a tool. */
const owner = (o: THREE.Object3D, prefix: string): string | undefined => { for (let q: THREE.Object3D | null = o; q; q = q.parent) if (q.name.startsWith(prefix)) return q.name.slice(prefix.length); };

/* -------------------------------------------------------------- Programming */
const LINES = ["c", "python", "java", "javascript", "typescript"];
/** Type metal between laminated braces. The chosen line comes forward and the caret moves to it. */
export function Code({ i }: { i: number }) {
  const s = usePiece(i, "e1_code", (m, f) => {
    if (m.name === "caret") return ["SIGNAL", "caret"];
    const id = owner(m, "l_");
    if (id && m.name.startsWith("type_")) return ["IVORY", id];
    return id ? [f as Finish, f === "SIGNAL" ? `sig-${id}` : id] : [f as Finish];
  });
  const { g, root, n, home, kit } = s;
  useTargets(s, Object.fromEntries(LINES.map((k) => [k, `l_${k}`])));
  usePieceFrame(s, ({ t, dt, a, heat, on, any }) => {
    for (const [side, dir] of [["open", -1], ["close", 1]] as const)
      for (let k = 0; k < 3; k++) {
        const o = n[`${side}_${k}`], h = home[o.name], e = ease(a, 0.04 * k, 0.6 + 0.04 * k);
        o.position.set(h.p.x + dir * (1 - e) * (5 + k), h.p.y, h.p.z * (0.82 + 0.75 * heat + 0.08 * Math.sin(t * 0.6)));
        o.rotation.y = dir * (1 - e) * 1.4;
      }
    LINES.forEach((k, j) => {
      const o = n[`l_${k}`], h = home[o.name], e = ease(a, 0.3 + j * 0.07, 0.68 + j * 0.07), v = on(k);
      o.position.set(h.p.x, h.p.y + 0.02 * Math.sin(t * 0.7 + j * 1.3), h.p.z - (1 - e) * 9 + 0.85 * v - 0.16 * (any - v));
      o.scale.setScalar(0.4 + 0.6 * e);
    });
    const tech = useStore.getState().tech, line = LINES.includes(tech ?? "") ? tech! : "python";
    const l = n[`l_${line}`], c = n.caret;
    c.position.x = damp(c.position.x, l.position.x + (l.userData.end as number), 10, dt);
    c.position.y = damp(c.position.y, l.position.y, 10, dt);
    c.position.z = l.position.z;
    kit.part("caret").value = (ease(a, 0.9, 1) * (Math.sin(t * 5) > -0.2 ? 1 : 0.06)) * (0.55 + 0.45 * heat);
    for (let k = 0; k < 5; k++) {
      const o = n[`frag_${k}`], h = home[o.name], e = ease(a, 0.2 + k * 0.08, 0.7 + k * 0.06);
      o.position.set(h.p.x * (1.9 - 0.9 * e), h.p.y + 0.12 * Math.sin(t * 0.4 + k * 2), h.p.z * (1 + 0.25 * heat) - (1 - e) * 3);
      o.rotation.set(h.r.x + 0.12 * Math.sin(t * 0.31 + k), h.r.y + t * (k % 2 ? 0.1 : -0.08) * 0.5 + (1 - e) * 3, h.r.z + 0.08 * Math.sin(t * 0.27 + k));
    }
  });
  return <group ref={g}><primitive object={root} /></group>;
}

/* ----------------------------------------------------------------- Frontend */
const LAYERS = ["next-js", "react", "css", "html"];
/** Four plates on an optical bench. Choosing one opens the stack around it. */
export function Interface({ i }: { i: number }) {
  const s = usePiece(i, "e2_interface", (m, f) => {
    if (m.name === "address") return ["SIGNAL", "address"];
    const id = owner(m, "p_");
    return id ? [f as Finish, f === "SIGNAL" ? `sig-${id}` : id] : [f as Finish];
  });
  const { g, root, n, home, kit } = s;
  useTargets(s, Object.fromEntries(LAYERS.map((k) => [k, `p_${k}`])), 0.05);
  usePieceFrame(s, ({ t, a, heat, on }) => {
    const spread = ease(a, 0.35, 1) * (0.86 + 0.2 * heat);
    const rise = ease(a, 0, 0.5);
    LAYERS.forEach((k, j) => {
      const o = n[`p_${k}`], h = home[o.name];
      let z = h.p.z * spread;
      LAYERS.forEach((q, m) => { if (m !== j) z += on(q) * (j < m ? 0.6 : -0.3); }); // the ones in front make room
      o.position.set(world.pointer.x * 0.10 * heat * (1.5 - j), h.p.y - (1 - rise) * 5, z);
    });
    const open = on("react");
    for (let k = 0; k < 5; k++) {
      const o = n[`tile_${k}`];
      o.position.z = home[o.name].p.z + (0.05 + 0.32 * open) * [0.3, 1, 0.1, 0.8, 0.45][k] + 0.02 * Math.sin(t * 0.8 + k * 1.7) * (0.3 + open);
    }
    n.shapes.position.z = home.shapes.p.z + 0.14 * on("css");
    kit.part("address").value = 0.4 + 0.6 * heat;
    const load = (t * 0.22) % 1;
    n.address.scale.x = 0.2 + 0.8 * Math.min(1, load * 1.6);
    n.address.position.x = home.address.p.x - 0.62 * 0.5 * (1 - n.address.scale.x);
  });
  return <group ref={g}><primitive object={root} /></group>;
}

/* ------------------------------------------------------------------ Backend */
const STACK = [...Array(5).fill("node-js"), "flask", ...Array(7).fill("fastapi")] as string[];
const PITCH: Record<string, number> = { "node-js": 0.35, flask: 0.92, fastapi: 0.285 };
const KINDS = { "node-js": "node", flask: "flask", fastapi: "fast" } as const;
/** A twisting rack. The chosen framework's modules part, and the light inside gets out. */
export function Server({ i }: { i: number }) {
  const s = usePiece(i, "e3_server");
  const { g, root, n, kit } = s;
  const low = useStore((q) => q.tier === "low");
  const meshes = useRef<Record<string, THREE.InstancedMesh | null>>({});
  const crown = useRef<THREE.Object3D>(null);
  const sets = useMemo(() => {
    for (const k of ["node", "flask", "fast"]) for (const p of ["body", "trim", "led"]) n[`${k}_${p}`].visible = false;
    n.gap.visible = false;
    const of = (tech: string, part: string) => n[`${KINDS[tech as keyof typeof KINDS]}_${part}`] as THREE.Mesh;
    return (["node-js", "flask", "fastapi"] as const).flatMap((tech) => {
      const count = STACK.filter((k) => k === tech).length;
      const fin = { "node-js": ["TITANIUM", "CERAMIC"], flask: ["ANODIZED", "CERAMIC"], fastapi: ["CERAMIC", "ANODIZED"] }[tech] as Finish[];
      return [
        { key: `${tech}/body`, geo: geometryOf(of(tech, "body")), mat: kit.get(fin[0], tech), count, solid: true },
        { key: `${tech}/trim`, geo: geometryOf(of(tech, "trim")), mat: kit.get(fin[1], tech), count, solid: false },
        { key: `${tech}/led`, geo: geometryOf(of(tech, "led")), mat: kit.get("SIGNAL", `led-${tech}`), count, solid: false },
        { key: `${tech}/gap`, geo: geometryOf(n.gap), mat: kit.get("LAMP", tech), count, solid: false },
      ];
    });
  }, [n, kit]);
  useTargets(s, { "node-js": [[-1.3, 0.28, -1.3], [1.3, 2.02, 1.3]], flask: [[-1.2, 2.04, -1.2], [1.2, 2.92, 1.2]], fastapi: [[-1.3, 2.96, -1.3], [1.3, 5.1, 1.3]] }, 0);
  const tmp = useMemo(() => ({ o: new THREE.Object3D() }), []);
  usePieceFrame(s, ({ t, a, heat, on }) => {
    const { o } = tmp, seen: Record<string, number> = {};
    let y = 0.28;
    STACK.forEach((tech, k) => {
      const e = ease(a, 0.05 + k * 0.045, 0.42 + k * 0.045), v = on(tech), pitch = PITCH[tech] * (1 + (tech === "flask" ? 0.1 : 0.2) * v);
      const idx = (seen[tech] = (seen[tech] ?? -1) + 1);
      o.rotation.y = -(k * 9 * e + 2.2 * Math.sin(t * 0.35 + k * 0.35) * (0.6 + heat) + v * 7 * (idx % 2 ? 1 : -1) - (1 - e) * 80) * (Math.PI / 180);
      o.position.set(0, y + pitch / 2 + (1 - e) * (4 + k * 0.3), 0);
      o.scale.setScalar(Math.max(0.001, ease(e, 0, 0.3)));
      o.updateMatrix();
      for (const p of ["body", "trim", "led"]) meshes.current[`${tech}/${p}`]?.setMatrixAt(idx, o.matrix);
      o.position.y = y + pitch + (1 - e) * (4 + k * 0.3);
      o.updateMatrix();
      meshes.current[`${tech}/gap`]?.setMatrixAt(idx, o.matrix);
      y += pitch;
    });
    for (const m of Object.values(meshes.current)) if (m) m.instanceMatrix.needsUpdate = true;
    n.crown.position.y = y + 0.02 + (1 - ease(a, 0.6, 1)) * 9;
    n.crown.rotation.y = -t * 0.12;
    for (const k of ["node-js", "flask", "fastapi"]) kit.part(`led-${k}`).value = 0.3 + 0.9 * on(k);
    n.risers.scale.y = n.clips.scale.y = Math.max(0.001, ease(a, 0.2, 0.95));
    n.risers.visible = n.clips.visible = a > 0.2;
  });
  return (
    <group ref={g}>
      <primitive object={root} ref={crown} />
      {sets.map((q) => <instancedMesh key={q.key} ref={(m) => { meshes.current[q.key] = m; }} args={[q.geo, q.mat, q.count]} castShadow={q.solid && !low} receiveShadow={q.solid} frustumCulled={false} />)}
    </group>
  );
}

/* ----------------------------------------------------------------------- AI */
const MINDS = ["langgraph", "groq", "openai", "anthropic", "gemini", "openrouter"];
/** The woven horn. It draws itself from the tip, then thinks: light crosses every layer in step. */
export function Mind({ i }: { i: number }) {
  const s = usePiece(i, "e4_mind", (m, f) => {
    if (m.name === "nodes" || m.name === "hoops") return ["NODES"];
    if (m.name === "strings") return ["WEAVE"];
    const gem = after(m.name, "gem_"), link = after(m.name, "link_");
    return gem ? ["CRYSTAL", gem] : link ? ["FLOW", `link-${link}`] : [f as Finish];
  });
  const { g, root, n, home, kit } = s;
  const sway = useMemo(() => {
    // The six crystals and their links turn together around the mouth
    const pivot = new THREE.Group();
    pivot.position.copy(n.core.position);
    root.add(pivot);
    root.updateWorldMatrix(true, true);
    for (const k of MINDS) { pivot.attach(n[`g_${k}`]); pivot.attach(n[`link_${k}`]); }
    return { pivot, axis: new THREE.Vector3(...(n.core.userData.axis as [number, number, number])).normalize(), at: Object.fromEntries(MINDS.map((k) => [k, n[`g_${k}`].position.clone()])) };
  }, [n, root]);
  useTargets(s, Object.fromEntries(MINDS.map((k) => [k, `g_${k}`])), 0.16);
  usePieceFrame(s, ({ t, a, heat, on }) => {
    kit.reveal.value = 0.02 + 1.0 * ease(a, 0, 0.86);
    const e = ease(a, 0.72, 1);
    n.core.scale.setScalar(Math.max(0.001, e * (1 + 0.05 * heat + 0.012 * Math.sin(t * 1.4))));
    n.crystal.rotation.y = t * 0.16; n.filament.rotation.y = -t * 0.4;
    n.gimbal_0.rotation.set(1.1 + 0.25 * Math.sin(t * 0.23), t * 0.21, 0.4);
    n.gimbal_1.rotation.set(0.5, -t * 0.15, 1.0 + 0.2 * Math.sin(t * 0.19));
    sway.pivot.quaternion.setFromAxisAngle(sway.axis, 0.14 * Math.sin(t * 0.17) + (1 - e) * 1.6);
    MINDS.forEach((k, j) => {
      const o = n[`g_${k}`], v = on(k), u = ease(a, 0.7 + j * 0.035, 0.84 + j * 0.03);
      o.position.copy(sway.at[k]).multiplyScalar((0.35 + 0.65 * u) * (1 + 0.1 * v));
      o.scale.setScalar(Math.max(0.001, u * (1 + 0.5 * v)));
      o.rotation.set(0.2 * Math.sin(t * 0.3 + j), t * (0.12 + 0.03 * j) + v * 1.2, home[o.name].r.z);
      n[`link_${k}`].visible = u > 0.95;
      kit.part(`link-${k}`).value = 0.55 + 1.6 * v;
    });
  });
  return <group ref={g}><primitive object={root} /></group>;
}

/* ----------------------------------------------------------------- Database */
/** A building of records. A scan passes through every floor; each store answers in its own way. */
export function Archive({ i }: { i: number }) {
  const s = usePiece(i, "e5_archive", (m, f) => {
    if (m.name === "scan") return ["SIGNAL", "scan"];
    const id = owner(m, "d_");
    if (f === "SIGNAL") return ["SIGNAL", `edge-${id}`];
    if (m.name === "relations") return ["FLOW", "relations"];
    if (m.name.startsWith("rec_")) return ["CELLS", id];
    return id ? [f as Finish, id] : [f as Finish];
  });
  const { g, root, n, home, kit } = s;
  useTargets(s, { sqlite: "d_sqlite", supabase: "d_supabase", postgresql: "d_postgresql" }, 0.02);
  usePieceFrame(s, ({ t, a, heat, on }) => {
    n.d_postgresql.scale.y = Math.max(0.001, ease(a, 0, 0.55));
    const sq = n.d_sqlite, sb = n.d_supabase, e1 = ease(a, 0.4, 0.85), e2 = ease(a, 0.5, 1);
    sq.position.copy(home.d_sqlite.p); sq.position.y += (1 - e1) * 6 + 0.42 * on("sqlite") + 0.015 * Math.sin(t * 0.9);
    sq.rotation.y = (1 - e1) * 1.5 + 0.5 * on("sqlite");
    sb.position.copy(home.d_supabase.p); sb.position.x += (1 - e2) * 7 + 0.3 * on("supabase"); sb.position.y += 0.12 * on("supabase");
    sb.visible = e2 > 0.01;
    const y = 1.85 + 1.5 * Math.sin(t * 0.5);
    n.scan.position.y = y; n.scan.visible = a > 0.9;
    kit.scan.value = y / 3.2;
    kit.part("scan").value = 0.18 + 0.5 * heat;
    kit.part("edge-sqlite").value = 0.25 + 0.9 * on("sqlite");
    kit.part("edge-supabase").value = 0.16 + 0.1 * Math.sin(t * 2.2) * heat + 0.85 * on("supabase");
    kit.part("relations").value = 0.8 + 1.4 * on("postgresql");
  });
  return <group ref={g}><primitive object={root} /></group>;
}

/* ----------------------------------------------------------- Cloud & DevOps */
const CARGO = 6;
/** Two regions of compute on hung plates. Containers climb the rail; each gate lights as one passes. */
export function Cloud({ i }: { i: number }) {
  const s = usePiece(i, "e6_cloud", (m, f) => {
    if (m.name === "pipeline") return ["FLOW", "github-ci-cd"];
    if (m.name === "rail" || m.name.startsWith("gate_body")) return [f as Finish, "github-ci-cd"];
    const gate = after(m.name, "gate_sig_");
    return gate ? ["SIGNAL", `gate-${gate}`] : [f as Finish];
  });
  const { g, root, n, kit } = s;
  const low = useStore((q) => q.tier === "low");
  const refs = useRef<Record<string, THREE.InstancedMesh | null>>({});
  const data = useMemo(() => {
    n.module.visible = n.vents.visible = n.cargo.visible = false;
    const raw = n.data.userData.mods as number[], pts = n.data.userData.path as number[];
    const mods: [number, number, number, number][][] = [[], []];
    for (let k = 0; k < raw.length; k += 5) mods[raw[k + 4]].push([raw[k], raw[k + 2], -raw[k + 1], raw[k + 3]]); // Blender axes to three
    const path = [];
    for (let k = 0; k < pts.length; k += 3) path.push(new THREE.Vector3(pts[k], pts[k + 2], -pts[k + 1]));
    return { mods, curve: new THREE.CatmullRomCurve3(path) };
  }, [n]);
  const gates = useMemo(() => [0, 1, 2, 3].map((k) => { let best = 0, d = 1e9; for (let u = 0; u <= 1; u += 0.004) { const q = data.curve.getPointAt(u).distanceTo(n[`gate_${k}`].position); if (q < d) { d = q; best = u; } } return best; }), [data, n]);
  useTargets(s, { aws: [[-3, 3.6, -1.6], [0.18, 6.1, 1.6]], "oracle-cloud": [[0.2, 3.6, -1.6], [3.1, 6.1, 1.6]], docker: [[-4.1, 0, 1.2], [2.2, 1.5, 3.0]], "github-ci-cd": [[1.4, 0.8, -1.8], [3.7, 3.5, 2.4]] }, 0);
  const o = useMemo(() => new THREE.Object3D(), []), head = useRef(0), q = useMemo(() => ({ p: new THREE.Vector3(), t: new THREE.Vector3() }), []);
  usePieceFrame(s, ({ t, dt, a, heat, on }) => {
    (["aws", "oracle-cloud"] as const).forEach((tech, side) => {
      const v = on(tech);
      data.mods[side].forEach(([x, y, z, k], j) => {
        const e = ease(a, 0.25 + ((j * 13) % 29) * 0.013, 0.62 + ((j * 13) % 29) * 0.013);
        const out = 1 + (1 - e) * 2.4 + 0.10 * v;
        o.position.set(x * out, y + (1 - e) * 3 + 0.012 * Math.sin(t * 0.8 + j) * (1 + heat) + v * 0.06 * Math.sin(t * 2 + j * 0.7), z * out);
        o.rotation.set(0, (1 - e) * 2, 0);
        o.scale.setScalar(Math.max(0.001, e * k * (1 + 0.1 * v)));
        o.updateMatrix();
        refs.current[`${tech}/module`]?.setMatrixAt(j, o.matrix);
        refs.current[`${tech}/vents`]?.setMatrixAt(j, o.matrix);
      });
    });
    for (let k = 0; k < 3; k++) { const e = ease(a, 0.1 + k * 0.1, 0.55 + k * 0.1), p = n[`plate_${k}`]; p.scale.set(Math.max(0.001, e), 1, Math.max(0.001, e)); }
    n.cables.visible = a > 0.3;
    head.current += dt * (0.028 + 0.05 * on("docker") + 0.03 * on("github-ci-cd") + 0.012 * heat);
    const at: number[] = [];
    for (let k = 0; k < CARGO; k++) {
      const u = (head.current + k / CARGO) % 1;
      at.push(u);
      data.curve.getPointAt(u, q.p); data.curve.getTangentAt(u, q.t);
      o.position.copy(q.p); o.position.y += 0.19;
      o.up.set(0, 1, 0);
      o.lookAt(q.p.x + q.t.x, q.p.y + 0.19 + q.t.y, q.p.z + q.t.z);
      o.scale.setScalar(Math.max(0.001, ease(a, 0.6, 0.9) * Math.min(1, u * 14, (1 - u) * 14) * (1 + 0.25 * on("docker"))));
      o.updateMatrix();
      refs.current["docker/cargo"]?.setMatrixAt(k, o.matrix);
    }
    gates.forEach((u, k) => {
      const near = Math.max(...at.map((c) => 1 - Math.min(1, Math.abs(c - u) / 0.05)));
      kit.part(`gate-${k}`).value = (0.12 + 1.1 * near) * (0.4 + 0.6 * heat) + on("github-ci-cd") * 0.6;
    });
    for (const m of Object.values(refs.current)) if (m) m.instanceMatrix.needsUpdate = true;
  });
  return (
    <group ref={g}>
      <primitive object={root} />
      {(["aws", "oracle-cloud"] as const).flatMap((tech, side) => [
        <instancedMesh key={`${tech}/module`} ref={(m) => { refs.current[`${tech}/module`] = m; }} args={[geometryOf(n.module), kit.get(side ? "TITANIUM" : "IVORY", tech), data.mods[side].length]} castShadow={!low} receiveShadow frustumCulled={false} />,
        <instancedMesh key={`${tech}/vents`} ref={(m) => { refs.current[`${tech}/vents`] = m; }} args={[geometryOf(n.vents), kit.get("CERAMIC", tech), data.mods[side].length]} frustumCulled={false} />,
      ])}
      <instancedMesh ref={(m) => { refs.current["docker/cargo"] = m; }} args={[geometryOf(n.cargo), kit.get("ANODIZED", "docker"), CARGO]} castShadow={!low} frustumCulled={false} />
    </group>
  );
}

/* --------------------------------------------------------------------- Data */
const ROWS = [13, 21, 29, 37], BARS = ROWS.reduce((x, y) => x + y, 0), SPAN = (200 * Math.PI) / 180;
/** Illustrative shapes only: a wave, a ranking, two peaks. */
const SHAPES: ((u: number, r: number) => number)[] = [
  (u, r) => 0.5 + 0.5 * Math.sin(u * 9 + r * 1.7),
  (u, r) => Math.pow(u, 1.5) * 0.9 + 0.08 * Math.sin(u * 40 + r),
  (u, r) => Math.exp(-Math.pow((u - 0.28) * 7, 2)) * 0.95 + Math.exp(-Math.pow((u - 0.72) * (6 + r), 2)) * 0.8,
];
/** Bars that keep re-forming in front of a curved wall of cells. */
export function Ledger({ i }: { i: number }) {
  const s = usePiece(i, "e7_ledger", (m, f) => {
    if (m.name === "cells") return ["CELLS", "ms-excel"];
    if (m.name === "lattice") return [f as Finish, "ms-excel"];
    return /^(sheet|line)_/.test(m.name) ? [f as Finish, "power-bi"] : [f as Finish];
  });
  const { g, root, n, kit } = s;
  const low = useStore((q) => q.tier === "low");
  const bars = useRef<THREE.InstancedMesh>(null), caps = useRef<THREE.InstancedMesh>(null);
  const list = useMemo(() => {
    n.bar.visible = n.cap.visible = false;
    return ROWS.flatMap((count, r) => Array.from({ length: count }, (_, k) => {
      const u = (k + 0.5) / count, th = SPAN * (u - 0.5), R = 0.83 + r * 0.56;
      return { u, r, th, x: R * Math.sin(th), z: -R * Math.cos(th), y: 0.1 + r * 0.13, j: ((k * 7) % 5) / 5 };
    }));
  }, [n]);
  useLayoutEffect(() => { for (const m of [bars.current, caps.current]) m?.instanceMatrix.setUsage(THREE.DynamicDrawUsage); }, []);
  useTargets(s, { "power-bi": [[-2.95, 0, -2.6], [2.95, 2.0, 0.6]], "ms-excel": [[-3.5, 0.4, -3.7], [3.5, 3.7, -1.5]] }, 0);
  const o = useMemo(() => new THREE.Object3D(), []);
  usePieceFrame(s, ({ t, a, heat, on }) => {
    const beat = t / 5.5, k0 = Math.floor(beat) % SHAPES.length, k1 = (k0 + 1) % SHAPES.length, f = beat % 1, bi = on("power-bi");
    list.forEach((b, k) => {
      const m = ease(f, 0.55 + b.u * 0.25, 0.75 + b.u * 0.25), e = ease(a, 0.15 + b.u * 0.4 + b.r * 0.05, 0.5 + b.u * 0.4 + b.r * 0.02);
      const v = SHAPES[k0](b.u, b.r) * (1 - m) + SHAPES[k1](b.u, b.r) * m;
      const h = Math.max(0.02, (0.14 + v * (0.34 + 0.27 * b.r) * (1 + 0.28 * bi + 0.08 * heat) + 0.1 * b.j) * e);
      o.position.set(b.x, b.y, b.z); o.rotation.y = -b.th; o.scale.set(1, h, 1); o.updateMatrix();
      bars.current?.setMatrixAt(k, o.matrix);
      o.position.y = b.y + h; o.scale.set(1, 1, 1); o.updateMatrix();
      caps.current?.setMatrixAt(k, o.matrix);
    });
    for (const m of [bars.current, caps.current]) if (m) m.instanceMatrix.needsUpdate = true;
    n.area_0.scale.y = Math.max(0.001, ease(a, 0.5, 0.9) * (0.92 + 0.08 * Math.sin(t * 0.7) + 0.15 * bi));
    n.area_1.scale.y = Math.max(0.001, ease(a, 0.55, 1) * (0.92 + 0.08 * Math.sin(t * 0.6 + 2) + 0.15 * bi));
    n.wall.scale.y = Math.max(0.001, ease(a, 0, 0.6));
    n.wall.position.z = -0.22 * on("ms-excel") * -1;
    kit.scan.value = -0.1 + ((t * 0.22) % 1) * 1.25;
  });
  return (
    <group ref={g}>
      <primitive object={root} />
      <instancedMesh ref={bars} args={[geometryOf(n.bar), kit.get("ANODIZED", "power-bi"), BARS]} castShadow={!low} receiveShadow frustumCulled={false} />
      <instancedMesh ref={caps} args={[geometryOf(n.cap), kit.get("ALU", "power-bi"), BARS]} frustumCulled={false} />
    </group>
  );
}

export const PIECES = [Code, Interface, Server, Mind, Archive, Cloud, Ledger];

