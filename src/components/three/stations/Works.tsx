"use client";
import { useLoader } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { departments, indices } from "@/lib/content";
import { clamp, ramp, smooth, world } from "@/lib/journey";
import { useStore } from "@/lib/store";
import { Glow } from "../Atmosphere";
import { clock, CYAN, flowMaterial, materials, type FlowUniforms } from "../materials";
import { Anchor, geometryOf, useAsset, useStationFrame } from "../util";

const flowOf = (m: THREE.Material) => m.userData.flow as FlowUniforms;

/* ------------------------------------------------------------------ 01 Omnivra */
export function Omnivra() {
  const low = useStore((s) => s.tier === "low");
  const mats = useMemo(() => ({
    trunks: flowMaterial({ speed: 0.42, density: 1, width: 0.22, gain: 0 }),
    filaments: flowMaterial({ speed: 0.55, density: 1, width: 0.5, gain: 0, color: 0x585d62 }),
  }), []);
  const { root, n } = useAsset(low ? "cortex_lo" : "cortex", mats);
  const g = useRef<THREE.Group>(null);
  const hubs = useMemo(() => departments.map((_, i) => n[`hub_${i}`].position.clone().multiplyScalar(1.02)), [n]);
  const p = () => world.p["work-omnivra"];
  useStationFrame(g, (t) => {
    const v = p();
    const wake = smooth(v, -0.45, 0.25);
    root.scale.setScalar(0.72 + 0.28 * wake);
    root.rotation.set(0.06 * Math.sin(t * 0.1), -0.5 + v * 0.55 + t * 0.012, 0);
    flowOf(mats.trunks).uGain.value = wake * 1.1;
    flowOf(mats.filaments).uGain.value = smooth(v, 0, 0.4) * 0.6;
    n.nucleus.rotation.set(t * 0.12, t * 0.2, 0);
    n.nucleus_cage.rotation.set(-t * 0.07, t * 0.05, t * 0.04);
    n.nucleus_ring.rotation.set(0.4 * Math.sin(t * 0.4), 0, 0.3 * Math.cos(t * 0.3));
    for (let i = 0; i < 6; i++) n[`hubcore_${i}`].rotation.y = t * 0.4 + i;
  });
  return (
    <group ref={g}>
      <primitive object={root}>
        {hubs.map((h, i) => <Anchor key={i} id={`dept-${i}`} position={h} show={() => smooth(p(), 0.16 + i * 0.05, 0.24 + i * 0.05) * (1 - smooth(p(), 0.86, 0.96))} />)}
      </primitive>
      <Glow size={26} position={[0, 0, -9]} color={CYAN} gain={() => 0.016 * smooth(p(), -0.3, 0.3)} />
    </group>
  );
}

/* ----------------------------------------------------------------- 02 Humanizer */
const COLS = 116, ROWS = 40, PITCH = 0.1;
export function Humanizer() {
  const { root, n } = useAsset("pinfield");
  const buf = useLoader(THREE.FileLoader, "/models/pinfield.bin", (l) => l.setResponseType("arraybuffer")) as ArrayBuffer;
  const fields = useMemo(() => {
    const a = new Uint8Array(buf), N = COLS * ROWS;
    return { mono: Float32Array.from(a.subarray(0, N), (v) => v / 255), serif: Float32Array.from(a.subarray(N, N * 2), (v) => v / 255) };
  }, [buf]);
  const mesh = useRef<THREE.InstancedMesh>(null);
  const g = useRef<THREE.Group>(null);
  const last = useRef(-9);
  useLayoutEffect(() => {
    n.pin.visible = false;
    const m = new THREE.Matrix4(), c = new THREE.Color(0x777b80);
    for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) {
      m.makeTranslation((i - (COLS - 1) / 2) * PITCH, (j - (ROWS - 1) / 2) * PITCH, -0.12);
      mesh.current?.setMatrixAt(j * COLS + i, m);
      mesh.current?.setColorAt(j * COLS + i, c);
    }
  }, [n]);
  useStationFrame(g, (t) => {
    const me = mesh.current;
    if (!me) return;
    const p = world.p["work-humanizer"];
    if (p < -1 || p > 1.4) return;
    // Two sweeps cross the bed: noise -> machine voice -> human voice
    const w1 = ramp(p, -0.32, 0.14) * 1.5, w2 = ramp(p, 0.34, 0.64) * 1.5, out = ramp(p, 0.95, 1.15) * 1.5;
    const still = p > 0.2 && p < 0.32 || p > 0.68 && p < 0.93;
    if (still && Math.abs(last.current - p) < 1e-5 && Math.floor(t * 20) % 3) return;
    last.current = p;
    const M = me.instanceMatrix.array as Float32Array, C = me.instanceColor!.array as Float32Array;
    for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) {
      const k = j * COLS + i, u = i / COLS + (j / ROWS) * 0.06;
      const a = smooth(w1 - u * 1.0, 0, 0.36), b = smooth(w2 - u * 1.0, 0, 0.36), o = smooth(out - u, 0, 0.36);
      const noise = 0.5 + 0.5 * Math.sin(i * 0.31 + t * 1.1) * Math.sin(j * 0.42 - t * 0.8 + i * 0.07);
      const ripple = Math.sin(b * Math.PI) * 0.5 + Math.sin(a * Math.PI) * 0.3;
      let h = noise * 0.55 * (1 - a) + fields.mono[k] * a * (1 - b) + fields.serif[k] * b + ripple * noise;
      h *= 1 - o;
      M[k * 16 + 14] = -0.12 + h * 0.66 + 0.012 * Math.sin(t * 0.9 + i * 0.2 + j * 0.3);
      // Raised pins warm from titanium to ivory as the voice becomes human
      const e = Math.min(1, h * 1.15), warm = e * (0.35 + 0.65 * b);
      C[k * 3] = 0.16 + e * 0.5 + warm * 0.9;
      C[k * 3 + 1] = 0.165 + e * 0.52 + warm * 0.76;
      C[k * 3 + 2] = 0.175 + e * 0.54 + warm * 0.52;
    }
    me.instanceMatrix.needsUpdate = true;
    me.instanceColor!.needsUpdate = true;
  });
  const pinMat = useMemo(() => {
    const m = materials().TITANIUM.clone();
    m.color.set(0xffffff); m.normalMap = null; m.roughnessMap = null; m.roughness = 0.38; m.metalness = 0.82;
    return m;
  }, []);
  useEffect(() => () => pinMat.dispose(), [pinMat]);
  return (
    <group ref={g} scale={1.12}>
      <primitive object={root} />
      <instancedMesh ref={mesh} args={[geometryOf(n.pin), pinMat, COLS * ROWS]} castShadow receiveShadow frustumCulled={false} />
    </group>
  );
}

/* ---------------------------------------------------------------------- 03 LULC */
const R = 7;
const PATCH = new THREE.Vector3(0.80, 0.40, 0.44).normalize();
const SHEET_TINT = [0x7f9a78, 0xa8b98a, 0xe9dfcf, 0x4fa9ba, 0xb98d62, 0xd9d4ca];

function sheetMaterial(i: number) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { uC: { value: new THREE.Color(SHEET_TINT[i]) }, uI: { value: i }, uA: { value: 0 }, uTime: clock },
    vertexShader: "varying vec2 v; varying float vF; void main(){ v=uv; vec4 mv=modelViewMatrix*vec4(position,1.); vec3 n=normalize(normalMatrix*normal); vF=abs(dot(n,normalize(-mv.xyz))); gl_Position=projectionMatrix*mv; }",
    // Each index reads the same landscape through a different response curve, at raster-cell resolution
    fragmentShader: `uniform vec3 uC; uniform float uI,uA,uTime; varying vec2 v; varying float vF;
      float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*45758.5);} 
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);} 
      float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.03+7.1;a*=.5;}return s;}
      void main(){ vec2 g=floor(v*64.)/64.; float land=fbm(g*4.6+2.); float k=uI;
        float r= k<1.5 ? smoothstep(.38-.05*k,.72,land) : k<2.5 ? smoothstep(.62,.40,land)*step(.42,n(g*17.)) : k<3.5 ? smoothstep(.09,.0,abs(land-.47-.10*sin(g.y*7.))) : k<4.5 ? smoothstep(.55,.30,land) : smoothstep(.55,.78,n(g*9.+3.))*step(.4,land);
        vec2 e=min(v,1.-v); float edge=smoothstep(0.,.01,min(e.x,e.y));
        vec2 c=abs(fract(v*64.)-.5); float cell=smoothstep(.5,.42,max(c.x,c.y));
        float a=(.10+.86*r*cell)*edge*uA; gl_FragColor=vec4(uC*(.22+.95*r),a*(.55+.45*vF));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
  });
}

function Sheets() {
  const { n } = useAsset("strata");
  const g = useRef<THREE.Group>(null);
  const mats = useMemo(() => indices.map((_, i) => sheetMaterial(i)), []);
  useEffect(() => () => mats.forEach((m) => m.dispose()), [mats]);
  const q = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), PATCH), []);
  const refs = useRef<(THREE.Group | null)[]>([]);
  useStationFrame(g, (t) => {
    const p = world.p["work-lulc"];
    refs.current.forEach((o, i) => {
      if (!o) return;
      const lift = smooth(p, 0.16 + i * 0.045, 0.46 + i * 0.045);
      o.position.z = 0.1 + lift * (0.55 + i * 0.68) + Math.sin(t * 0.5 + i * 0.7) * 0.02;
      o.scale.setScalar(1.28 + lift * i * 0.045);
      mats[i].uniforms.uA.value = smooth(lift, 0.02, 0.4);
      o.visible = lift > 0.01;
    });
  });
  const T = materials().TITANIUM;
  return (
    <group ref={g} position={PATCH.clone().multiplyScalar(R)} quaternion={q}>
      {indices.map((ix, i) => (
        <group key={ix.code} ref={(o) => { refs.current[i] = o; }}>
          <mesh geometry={geometryOf(n.sheet)} material={mats[i]} renderOrder={i} />
          <mesh geometry={geometryOf(n.sheet_frame)} material={T} />
          <Anchor id={`index-${i}`} position={[1.52, 1.4 - i * 0.56, -0.3]} show={() => smooth(world.p["work-lulc"], 0.34 + i * 0.045, 0.44 + i * 0.045) * (1 - smooth(world.p["work-lulc"], 0.94, 1.02))} />
        </group>
      ))}
    </group>
  );
}

function PinGlobe() {
  const tier = useStore((s) => s.tier);
  const buf = useLoader(THREE.FileLoader, `/models/earth-${tier === "high" ? "hi" : "lo"}.bin`, (l) => l.setResponseType("arraybuffer")) as ArrayBuffer;
  const data = useMemo(() => new Float32Array(buf), [buf]);
  const count = data.length / 4;
  const mesh = useRef<THREE.InstancedMesh>(null);
  const size = tier === "high" ? 0.098 : 0.155;
  const geo = useMemo(() => {
    const c = new THREE.CylinderGeometry(size * 0.86, size, 1, 6, 1).translate(0, 0.5, 0);
    const a = new Float32Array(c.attributes.position.count * 3);
    for (let i = 0; i < a.length / 3; i++) { const y = c.attributes.position.getY(i); a.fill(0.45 + 0.55 * y, i * 3, i * 3 + 3); }
    c.setAttribute("color", new THREE.BufferAttribute(a, 3));
    return c;
  }, [size]);
  const mat = useMemo(() => { const m = materials().TITANIUM.clone(); m.normalMap = null; m.color.set(0xffffff); m.roughness = 0.5; return m; }, []);
  useEffect(() => () => { geo.dispose(); }, [geo]);
  useEffect(() => () => { mat.dispose(); }, [mat]);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color();
    const lowC = new THREE.Color(0x6b7075), hiC = new THREE.Color(0xe9dfcf);
    for (let i = 0; i < count; i++) {
      d.set(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]);
      const h = data[i * 4 + 3];
      q.setFromUnitVectors(up, d);
      m.compose(d.clone().multiplyScalar(R - 0.05), q, s.set(1, 0.1 + h * 0.42, 1));
      mesh.current?.setMatrixAt(i, m);
      mesh.current?.setColorAt(i, c.copy(lowC).lerp(hiC, clamp(h * 0.85)));
    }
    if (mesh.current) { mesh.current.instanceMatrix.needsUpdate = true; if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true; }
  }, [count, data]);
  return <instancedMesh key={count} ref={mesh} args={[geo, mat, count]} castShadow receiveShadow frustumCulled={false} />;
}

function Atmosphere() {
  const m = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending, uniforms: { uS: { value: new THREE.Vector3(-0.45, 0.72, 0.5).normalize() } },
    vertexShader: "varying vec3 vN,vW; void main(){ vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vW=normalize(cameraPosition-w.xyz); gl_Position=projectionMatrix*viewMatrix*w; }",
    fragmentShader: `uniform vec3 uS; varying vec3 vN,vW; void main(){ float r=pow(clamp(dot(-vN,vW)*-1.+.0,0.,1.),1.); float f=pow(clamp(dot(vN,-vW),0.,1.),3.2); float lit=.25+.75*smoothstep(-.4,.9,dot(vN,uS)); gl_FragColor=vec4(vec3(.34,.60,.70)*f*lit*.75,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
  }), []);
  useEffect(() => () => m.dispose(), [m]);
  return <mesh material={m} scale={R * 1.13}><sphereGeometry args={[1, 64, 48]} /></mesh>;
}

function Satellite() {
  const { root, n } = useAsset("satellite");
  const g = useRef<THREE.Group>(null);
  const cone = useRef<THREE.Mesh>(null);
  const v = useMemo(() => new THREE.Vector3(), []);
  const mat = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uTime: clock },
    vertexShader: "varying float h; void main(){ h=uv.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: `uniform float uTime; varying float h; void main(){ float s=.5+.5*sin((h*26.)+uTime*5.); gl_FragColor=vec4(vec3(.12,.62,.75)*(.02+.07*s*s)*smoothstep(0.,.25,h),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
  }), []);
  useEffect(() => () => mat.dispose(), [mat]);
  useStationFrame(g, (t) => {
    const p = world.p["work-lulc"];
    // Inclined track: rises over the limb and crosses above the analysed patch
    const a = clamp(p * 0.95 + 0.02 + Math.sin(t * 0.1) * 0.01, -0.4, 1.3);
    v.set(-0.85 + 1.75 * a, 0.86 + 0.25 * Math.sin(a * 3), 0.62 - 0.1 * a).normalize().multiplyScalar(R + 3.4);
    g.current!.position.copy(v);
    g.current!.up.set(0.6, 0.2, 0.4);
    g.current!.lookAt(g.current!.parent!.localToWorld(new THREE.Vector3(0, 0, 0)));
    n.wing_l.rotation.x = n.wing_r.rotation.x = 0.5 + 0.2 * Math.sin(t * 0.2);
  });
  return (
    <group ref={g}>
      {/* payload looks down -Y in the asset; +Z after lookAt */}
      <group rotation={[-Math.PI / 2, 0, 0]} scale={0.62}><primitive object={root} /></group>
      <mesh ref={cone} material={mat} position={[0, 0, 2.2]} rotation={[-Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.1, 1.25, 3.6, 4, 1, true]} /></mesh>
    </group>
  );
}

export function Lulc() {
  const g = useRef<THREE.Group>(null);
  const spin = useRef<THREE.Group>(null);
  useStationFrame(g, () => {
    // South Asia turns to face the analytical patch, where the study lives
    if (spin.current) spin.current.rotation.y = -2.9 + smooth(world.p["work-lulc"], -0.9, 0.3) * 1.05;
  });
  return (
    <group ref={g}>
      <group ref={spin} rotation={[0.12, 0, 0.1]}>
        <PinGlobe />
        <mesh material={materials().OBSIDIAN} receiveShadow><sphereGeometry args={[R - 0.04, 96, 64]} onUpdate={(geo) => {
          if (!geo.attributes.color) geo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 3).fill(1), 3));
        }} /></mesh>
      </group>
      <Atmosphere />
      <Satellite />
      <Sheets />
    </group>
  );
}

/* ----------------------------------------------------------------------- 04 NAS */
export function Nas() {
  const flow = useMemo(() => flowMaterial({ speed: 0.35, density: 2, width: 0.12, gain: 0 }), []);
  const { root, n } = useAsset("board", useMemo(() => ({ FLOW: flow }), [flow]));
  const g = useRef<THREE.Group>(null);
  const waves = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: clock, uG: { value: 0 } },
    vertexShader: "varying vec2 v; void main(){ v=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: `uniform float uTime,uG; varying vec2 v; void main(){ float r=length(v); float w=fract(r*4.-uTime*.22); float l=smoothstep(.96,.995,w)*smoothstep(1.,.995,w)*2.; float f=smoothstep(1.,.15,r)*smoothstep(.02,.1,r); gl_FragColor=vec4(vec3(.12,.62,.75)*l*f*uG,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
  }), []);
  useEffect(() => () => { waves.dispose(); flow.dispose(); }, [waves, flow]);
  useStationFrame(g, (t) => {
    const p = world.p["work-nas"];
    const on = smooth(p, 0.05, 0.35);
    flowOf(flow).uGain.value = on * 1.1;
    waves.uniforms.uG.value = smooth(p, 0.12, 0.4) * 1.5;
    n.led.visible = Math.sin(t * 5) > -0.3;
    n.sd_card.position.z = n.sd_card.userData.z0 ?? (n.sd_card.userData.z0 = n.sd_card.position.z);
    n.sd_card.position.z += (1 - smooth(p, -0.1, 0.3)) * 2.6;
    for (let i = 0; i < 3; i++) n[`role_led_${i}`].visible = p > 0.22 + i * 0.06;
    for (const k of ["blocks", "blocks_iv"]) n[k].scale.y = 0.05 + 0.95 * smooth(p, -0.3, 0.3);
  });
  return (
    <group ref={g}>
      <primitive object={root} />
      <mesh rotation-x={-Math.PI / 2} position={[-4.4, 0.03, 0]} material={waves}><planeGeometry args={[46, 46]} /></mesh>
      {/* A hair below zero: the ivory room's floor shares this plane further down the hall */}
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.06, 0]} receiveShadow>
        <planeGeometry args={[180, 180]} />
        <meshStandardMaterial color="#0b0c0e" metalness={0.45} roughness={0.5} envMapIntensity={1.1} />
      </mesh>
    </group>
  );
}

