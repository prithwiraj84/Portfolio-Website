"use client";
import { MeshReflectorMaterial, useTexture } from "@react-three/drei";
import { Activity, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { smooth, world } from "@/lib/journey";
import { useStore } from "@/lib/store";
import { Beam, Glow } from "../Atmosphere";
import { materials, WARM } from "../materials";
import { geometryOf, useAsset, useStationFrame } from "../util";

const BLADES = 16;
const DEG = Math.PI / 180;
const GLOW = new THREE.Color(1, 0.74, 0.46);

/** Mechanical iris. Blade pivots, housing arcs and dials are all separate nodes. */
function Aperture() {
  const low = useStore((s) => s.tier === "low");
  const signal = useMemo(() => {
    const m = new THREE.ShaderMaterial({
      uniforms: { uP: { value: 0 }, uG: { value: 1 } },
      vertexShader: "varying float a; void main(){ a=uv.x; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
      fragmentShader: `uniform float uP,uG; varying float a; void main(){ float on=1.-smoothstep(uP-.004,uP,a); gl_FragColor=vec4(mix(vec3(.012,.014,.016),vec3(.13,.66,.8)*3.4*uG,on),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
    });
    return m;
  }, []);
  const { root, n } = useAsset(low ? "aperture_lo" : "aperture", useMemo(() => ({ SIGNAL: signal }), [signal]));
  const g = useRef<THREE.Group>(null);
  const iris = useRef<THREE.InstancedMesh>(null);
  const wells = useRef<THREE.InstancedMesh>(null);
  const wellLamps = useRef<THREE.InstancedMesh>(null);
  const parts = useMemo(() => {
    n.blade.visible = n.well.visible = n.well_lamp.visible = false;
    return Object.values(n).filter((o) => typeof o.userData.mid === "number");
  }, [n]);
  const tmp = useMemo(() => ({ a: new THREE.Matrix4(), b: new THREE.Matrix4(), tilt: new THREE.Matrix4(), axis: new THREE.Vector3(0.35, 1, 0).normalize() }), []);

  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    for (let i = 0; i < 6; i++) {
      m.makeRotationZ((i * Math.PI) / 12).setPosition(0, 0, -3.4 - i * 2.6);
      wells.current?.setMatrixAt(i, m);
      wellLamps.current?.setMatrixAt(i, m);
    }
    if (wells.current) wells.current.instanceMatrix.needsUpdate = true;
    if (wellLamps.current) wellLamps.current.instanceMatrix.needsUpdate = true;
  }, []);

  useStationFrame(g, (t) => {
    const p = world.p.hero;
    const open = smooth(p, 0.16, 0.62);
    const part = smooth(p, 0.06, 0.9);
    const breathe = Math.sin(t * 0.35) * 0.9 * (1 - open);
    const phi = (50 - 60 * open - 7 * world.intro * (1 - open) + breathe) * DEG;
    const mesh = iris.current;
    if (mesh) {
      tmp.tilt.makeRotationAxis(tmp.axis, (5 + 9 * open) * DEG);
      for (let i = 0; i < BLADES; i++) {
        tmp.a.makeRotationZ((i / BLADES) * Math.PI * 2 + open * 0.35);
        tmp.a.multiply(tmp.b.makeTranslation(5 + part * 1.1, 0, 0)).multiply(tmp.b.makeRotationZ(phi)).multiply(tmp.tilt);
        mesh.setMatrixAt(i, tmp.a);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
    for (const o of parts) {
      const mid = o.userData.mid as number;
      const k = Math.round((mid / (Math.PI * 2)) * 8);
      const out = part * (0.9 + (k % 3) * 0.55);
      o.position.set(Math.cos(mid) * out, Math.sin(mid) * out, part * ((k % 2) * 2.2 - 0.7));
      o.rotation.z = part * (k % 2 ? 0.09 : -0.06);
    }
    for (let i = 0; i < 3; i++) {
      const spin = t * [0.018, -0.012, 0.009][i] + part * [0.9, -1.2, 0.7][i] + (1 - world.intro) * [0.8, -1, 0.6][i];
      for (const name of [`dial_${i}`, `ticks_${i}`]) {
        const o = n[name];
        o.rotation.set(part * [0.16, -0.12, 0.2][i], part * [0.22, 0.3, -0.24][i], spin);
      }
    }
    n.collar.scale.setScalar(1 + part * 0.16);
    n.louvres.scale.setScalar(1 + part * 0.16);
    n.louvres.rotation.z = -open * 0.6;
    n.signal.scale.setScalar(1 + part * 0.16);
    // The ring is the loading gauge: it fills with real progress, then stays lit.
    signal.uniforms.uP.value = THREE.MathUtils.lerp(signal.uniforms.uP.value, Math.max(useStore.getState().loaded, world.intro) * 1.01, 0.08);
    signal.uniforms.uG.value = 0.75 + 0.25 * Math.sin(t * 0.8);
  });

  const m = materials();
  return (
    <group ref={g}>
      <primitive object={root} />
      <instancedMesh ref={iris} args={[geometryOf(n.blade), m.BLADE, BLADES]} castShadow receiveShadow frustumCulled={false} />
      <instancedMesh ref={wells} args={[geometryOf(n.well), m.GRAPHITE, 6]} receiveShadow frustumCulled={false} />
      <instancedMesh ref={wellLamps} args={[geometryOf(n.well_lamp), m.LAMP, 6]} frustumCulled={false} />
      <Glow size={15} color={GLOW} position={[0, 0, -16]} gain={() => world.intro * (2.0 + 1.1 * smooth(world.p.hero, 0.1, 0.4)) * (1 - smooth(world.p.hero, 0.5, 0.8))} />
      <Glow size={12} color={GLOW} position={[0, 0, -1.6]} gain={() => world.intro * 0.34 * (1 - smooth(world.p.hero, 0.3, 0.55))} />
    </group>
  );
}

const Z0 = 38, BAY = 6, COUNT = 14;

/** The nave: instanced piers, lintels and one continuous skylight. */
export function Hall({ floor = -5.6, from = Z0, count = COUNT, reflect = false }: { floor?: number; from?: number; count?: number; reflect?: boolean }) {
  const { n } = useAsset("hall");
  const piers = useRef<THREE.InstancedMesh>(null);
  const beams = useRef<THREE.InstancedMesh>(null);
  const lamps = useRef<THREE.InstancedMesh>(null);
  const tier = useStore((s) => s.tier);
  const rough = useTexture("/textures/floor-rough.webp", (t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(44 / 13, (count * BAY + 20) / 13); t.anisotropy = 8; });
  const near = useStore((s) => s.section <= 1);
  const len = count * BAY;
  const mid = from - len / 2;

  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    for (let i = 0; i < count; i++) {
      const z = from - i * BAY;
      m.makeTranslation(12.4, 0, z);
      piers.current?.setMatrixAt(i * 2, m);
      m.makeRotationY(Math.PI).setPosition(-12.4, 0, z);
      piers.current?.setMatrixAt(i * 2 + 1, m);
      m.makeTranslation(0, 0, z);
      beams.current?.setMatrixAt(i, m);
      lamps.current?.setMatrixAt(i, m);
    }
    for (const r of [piers, beams, lamps]) if (r.current) r.current.instanceMatrix.needsUpdate = true;
  }, [count, from]);

  const m = materials();
  return (
    <group position={[0, floor, 0]}>
      <instancedMesh ref={piers} args={[geometryOf(n.pier), m.OBSIDIAN, count * 2]} receiveShadow frustumCulled={false} />
      <instancedMesh ref={beams} args={[geometryOf(n.beam), m.GRAPHITE, count]} frustumCulled={false} />
      <instancedMesh ref={lamps} args={[geometryOf(n.lamp), m.LAMP, count]} frustumCulled={false} />
      {/* The mirror redraws the whole scene, so it sleeps once the hero is behind us */}
      <Activity mode={near || !reflect ? "visible" : "hidden"}>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, mid]} receiveShadow>
        <planeGeometry args={[44, len + 20]} />
        {reflect && tier !== "low" ? (
          <MeshReflectorMaterial
            resolution={tier === "high" ? 1024 : 512} mirror={0.75} mixBlur={4} mixStrength={64} blur={[180, 48]} mixContrast={1}
            depthScale={0}
            color="#0d0e10" metalness={0.5} roughness={0.95} roughnessMap={rough}
          />
        ) : (
          <meshStandardMaterial color="#0a0b0d" metalness={0.6} roughness={0.72} roughnessMap={rough} envMapIntensity={1.5} />
        )}
      </mesh>
      </Activity>
    </group>
  );
}

export function Hero() {
  const low = useStore((s) => s.tier === "low");
  return (
    <>
      <Hall reflect />
      <Aperture />
      {!low && (
        <>
          <Beam top={0.6} bottom={6.4} height={17} position={[-5.5, 2.4, 4]} rotation={[0.12, 0, -0.34]} color={WARM} gain={() => 0.055 * world.intro * (1 - smooth(world.p.hero, 0.5, 0.8))} />
          <Beam top={0.4} bottom={4.2} height={17} position={[6.4, 2.4, -7]} rotation={[-0.1, 0, 0.26]} color={WARM} gain={() => 0.045 * world.intro * (1 - smooth(world.p.hero, 0.6, 0.9))} />
        </>
      )}
    </>
  );
}
