import * as THREE from "three";

/**
 * One shared material library for the whole world. GLB materials are placeholders:
 * their names are looked up here, so every asset is lit and textured identically and
 * the renderer compiles a handful of programs instead of dozens.
 */
export const clock = { value: 0 };

/** Uniforms per FLOW group so each scene can wake its own conduits. */
export type FlowUniforms = { uGain: { value: number }; uSpeed: { value: number }; uDensity: { value: number }; uWidth: { value: number } };

const loader = new THREE.TextureLoader();
const cache = new Map<string, THREE.Texture>();
function tex(name: string, repeat = 1) {
  const key = `${name}@${repeat}`;
  let t = cache.get(key);
  if (!t) {
    t = loader.load(`/textures/${name}.webp`);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat, repeat);
    t.anisotropy = 4;
    t.colorSpace = THREE.NoColorSpace;
    cache.set(key, t);
  }
  return t;
}

export const CYAN = new THREE.Color(0.16, 0.8, 0.95);
export const WARM = new THREE.Color(1, 0.84, 0.64);

/** Metal conduit with light travelling along uv.x; uv.y carries a per-strand phase. */
export function flowMaterial(opts: { color?: number; roughness?: number; gain?: number; speed?: number; density?: number; width?: number; tint?: THREE.Color } = {}) {
  const u: FlowUniforms = {
    uGain: { value: opts.gain ?? 1 }, uSpeed: { value: opts.speed ?? 0.25 },
    uDensity: { value: opts.density ?? 1 }, uWidth: { value: opts.width ?? 0.08 },
  };
  const m = new THREE.MeshStandardMaterial({ color: opts.color ?? 0x6d7175, metalness: 1, roughness: opts.roughness ?? 0.32, vertexColors: true });
  m.defines = { ...m.defines, USE_UV: "" };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u, { uTime: clock, uTint: { value: opts.tint ?? CYAN } });
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float uTime,uGain,uSpeed,uDensity,uWidth;uniform vec3 uTint;")
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        float ph = fract(vUv.x * uDensity - uTime * uSpeed * (0.7 + 0.6 * fract(vUv.y * 7.31)) - vUv.y * 5.17);
        float head = smoothstep(1.0 - uWidth, 1.0, ph) * smoothstep(1.0, 1.0 - uWidth * 0.12, ph);
        totalEmissiveRadiance += uTint * uGain * (head * 9.0 + 0.05);`);
  };
  m.customProgramCacheKey = () => "flow";
  m.userData.flow = u;
  return m;
}

function make() {
  const brushed = { roughnessMap: tex("brushed-rough"), normalMap: tex("brushed-normal"), normalScale: new THREE.Vector2(0.22, 0.22) };
  const titanium = new THREE.MeshStandardMaterial({ color: 0xb9bcbf, metalness: 1, roughness: 0.4, vertexColors: true, ...brushed });
  const graphite = new THREE.MeshStandardMaterial({ color: 0x3b3f44, metalness: 1, roughness: 0.46, vertexColors: true, ...brushed });
  const obsidian = new THREE.MeshStandardMaterial({ color: 0x0c0d0f, metalness: 0.0, roughness: 0.4, vertexColors: true, roughnessMap: tex("cast-rough"), normalMap: tex("cast-normal"), normalScale: new THREE.Vector2(0.25, 0.25), envMapIntensity: 1.5 });
  const ivory = new THREE.MeshStandardMaterial({ color: 0xd8cdb9, metalness: 0, roughness: 0.52, vertexColors: true });
  // Blades carry the one iridescent finish in the world: a thin oxide film on titanium.
  const blade = new THREE.MeshPhysicalMaterial({
    color: 0xa9adb1, metalness: 1, roughness: 0.34, vertexColors: true, ...brushed,
    iridescence: 0.4, iridescenceIOR: 1.9, iridescenceThicknessMinimum: 180, iridescenceThicknessMaximum: 320, side: THREE.DoubleSide,
  });
  const glass = new THREE.MeshStandardMaterial({ color: 0xbfd6da, metalness: 0.1, roughness: 0.05, transparent: true, opacity: 0.2, depthWrite: false, envMapIntensity: 3.2 });
  const signal = new THREE.MeshBasicMaterial({ color: CYAN.clone().multiplyScalar(5) });
  const lamp = new THREE.MeshBasicMaterial({ color: WARM.clone().multiplyScalar(6) });
  const flow = flowMaterial();
  return { TITANIUM: titanium, GRAPHITE: graphite, OBSIDIAN: obsidian, IVORY: ivory, BLADE: blade, GLASS: glass, SIGNAL: signal, LAMP: lamp, FLOW: flow } as const;
}

let lib: ReturnType<typeof make> | null = null;
export const materials = () => (lib ??= make());
export type MaterialName = keyof ReturnType<typeof make>;

/** Swap placeholder materials for library ones. `override` lets a scene supply its own. */
export function dress(root: THREE.Object3D, override: Partial<Record<string, THREE.Material>> = {}, shadows = true) {
  const m = materials();
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    const name = (mesh.material as THREE.Material).name;
    const next = override[mesh.name] ?? override[name] ?? m[name as MaterialName];
    if (next) mesh.material = next;
    const solid = !["GLASS", "SIGNAL", "LAMP"].includes(name);
    mesh.castShadow = shadows && solid;
    mesh.receiveShadow = shadows && solid;
  });
  return root;
}
