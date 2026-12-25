import * as THREE from "three";
import { clock, CYAN, materials } from "../../materials";

/**
 * Materials for the exhibition. Each installation gets its own instances, so it can be lit,
 * dimmed and brought to life by itself; all instances of a finish share one compiled program.
 * On top of the standard model every finish has
 *   - a lamp of its own: a real light, but evaluated only by that installation's materials;
 *     adding seven lights to the scene would slow down every other object on the page
 *   - `lit`: how much of the room's attention it has.
 */
export type Finish = "TITANIUM" | "GRAPHITE" | "CERAMIC" | "ALU" | "ANODIZED" | "IVORY" | "SMOKE" | "CRYSTAL" | "FLOW" | "WEAVE" | "NODES" | "CELLS" | "SIGNAL" | "LAMP";
type U<T> = { value: T };
export type Kit = {
  lit: U<number>; energy: U<number>; reveal: U<number>; scan: U<number>;
  lampAt: U<THREE.Vector3>; lampC: U<THREE.Color>;
  /** Dim or raise one part of the piece: `part("react").value = 0.5`. */
  part: (id: string) => U<number>;
  get: (finish: Finish, part?: string) => THREE.Material;
  dispose: () => void;
};

const LIGHT = /* glsl */ `
{ vec3 lv = (viewMatrix * vec4(uLampAt, 1.0)).xyz - geometryPosition; float ld = length(lv);
  IncidentLight lamp; lamp.direction = lv / ld; lamp.color = uLampC / (6.0 + ld * ld); lamp.visible = true;
  RE_Direct(lamp, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight); }`;

const HEAD = /* glsl */ `
uniform float uLit, uPart, uEnergy, uReveal, uScan, uTime; uniform vec3 uLampAt, uLampC, uTint;`;

/** What each living finish adds to the light leaving its surface. */
const WEAVE = `if (vUv.x > uReveal) discard;
    float w1 = fract(vUv.x * 0.9 - uTime * 0.26 + 0.22 * sin(vUv.y * 6.283)), w2 = fract(vUv.x * 1.6 - uTime * 0.41 - vUv.y * 0.37);
    totalEmissiveRadiance += uTint * (0.035 + uEnergy * (4.2 * smoothstep(0.90, 1.0, w1) + 2.2 * step(0.62, fract(vUv.y * 9.7)) * smoothstep(0.93, 1.0, w2)) + 7.0 * smoothstep(0.07, 0.0, uReveal - vUv.x) * step(uReveal, 0.999));`;
const GLOW: Partial<Record<Finish, string>> = {
  // Pulses run along uv.x; uv.y offsets each strand
  FLOW: `float ph = fract(vUv.x * 2.0 - uTime * (0.16 + 0.2 * fract(vUv.y * 7.31)) - vUv.y * 5.17);
    totalEmissiveRadiance += uTint * (0.05 + uEnergy * 7.0 * smoothstep(0.86, 1.0, ph));`,
  // The woven network: thoughts leave the tip together and reach the mouth together
  WEAVE, NODES: WEAVE,
  // Records: a scan passes through uv.y
  CELLS: `totalEmissiveRadiance += uTint * uEnergy * 1.5 * smoothstep(0.075, 0.0, abs(vUv.y - uScan)) * (0.4 + 0.6 * fract(vUv.x * 13.7));`,
};

const FRESNEL: Partial<Record<Finish, string>> = {
  SMOKE: `float fr = pow(1.0 - saturate(abs(dot(normalize(vViewPosition), normal))), 2.4); diffuseColor.a = mix(diffuseColor.a, 0.72, fr);`,
  // Cut crystal: the room bent through each facet, a little differently per colour
  CRYSTAL: `
    float nv = saturate(dot(geometryViewDir, normal)); float fr = pow(1.0 - nv, 3.0);
    #ifdef ENVMAP_TYPE_PMREM
      vec3 rf; vec3 vd = -geometryViewDir;
      // Planes inside the stone: the bent ray wanders a little across each facet
      vec3 gn = normalize(normal + 0.42 * (abs(fract(geometryPosition.yzx * 1.7 + normal.zxy * 2.3) - 0.5) * 2.0 - 0.5));
      rf.r = textureLod(envMap, envMapRotation * transformDirectionByInverseViewMatrix(refract(vd, gn, 0.660), viewMatrix), 2.0).r;
      rf.g = textureLod(envMap, envMapRotation * transformDirectionByInverseViewMatrix(refract(vd, gn, 0.650), viewMatrix), 2.0).g;
      rf.b = textureLod(envMap, envMapRotation * transformDirectionByInverseViewMatrix(refract(vd, gn, 0.640), viewMatrix), 2.0).b;
      rf = min(rf, vec3(1.5)); totalEmissiveRadiance += (rf * 0.8 + rf * rf * 0.9) * vec3(0.70, 0.94, 1.0) + fr * vec3(0.10, 0.14, 0.16);
    #endif
    totalEmissiveRadiance += uTint * uEnergy * 0.13 * nv * nv;
    diffuseColor.a = mix(diffuseColor.a, 0.98, fr);`,
};

function patch(m: THREE.MeshStandardMaterial, finish: Finish, kit: Omit<Kit, "get" | "dispose" | "part">, part: U<number>, tint: THREE.Color) {
  const uv = finish === "FLOW" || finish === "WEAVE" || finish === "NODES" || finish === "CELLS";
  if (uv) m.defines = { ...m.defines, USE_UV: "" };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uLit: kit.lit, uPart: part, uEnergy: kit.energy, uReveal: kit.reveal, uScan: kit.scan, uTime: clock, uLampAt: kit.lampAt, uLampC: kit.lampC, uTint: { value: tint } });
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>${HEAD}`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>\n${GLOW[finish] ?? ""}${finish === "SMOKE" ? FRESNEL.SMOKE : ""}`)
      .replace("#include <lights_fragment_begin>", `#include <lights_fragment_begin>\n${LIGHT}${finish === "CRYSTAL" ? FRESNEL.CRYSTAL : ""}`)
      .replace("#include <opaque_fragment>", "outgoingLight *= uLit * uPart;\n#include <opaque_fragment>");
  };
  const map = m.normalMap ? "n" : "", vc = m.vertexColors ? "c" : "";
  m.customProgramCacheKey = () => `eco-${finish === "NODES" ? "WEAVE" : GLOW[finish] || FRESNEL[finish] ? finish : "solid"}${map}${vc}`;
  return m;
}

function base(finish: Finish): THREE.MeshStandardMaterial {
  const lib = materials();
  switch (finish) {
    case "TITANIUM": { const m = (lib.TITANIUM as THREE.MeshStandardMaterial).clone(); m.roughness = 0.36; return m; }
    case "GRAPHITE": return (lib.GRAPHITE as THREE.MeshStandardMaterial).clone();
    case "IVORY": case "CELLS": return (lib.IVORY as THREE.MeshStandardMaterial).clone();
    case "NODES": return new THREE.MeshStandardMaterial({ color: 0xc4c8cb, metalness: 1, roughness: 0.24, vertexColors: true, envMapIntensity: 1.3 });
    case "ALU": return new THREE.MeshStandardMaterial({ color: 0xd9dcdf, metalness: 1, roughness: 0.16, vertexColors: true, envMapIntensity: 1.25 });
    case "ANODIZED": return new THREE.MeshStandardMaterial({ color: 0x6d6257, metalness: 1, roughness: 0.38, vertexColors: true, envMapIntensity: 1.2 });
    case "CERAMIC": return new THREE.MeshStandardMaterial({ color: 0x0b0c0e, metalness: 0, roughness: 0.13, vertexColors: true, envMapIntensity: 1.9 });
    case "SMOKE": return new THREE.MeshStandardMaterial({ color: 0x39444a, metalness: 0.2, roughness: 0.07, transparent: true, opacity: 0.34, depthWrite: false, envMapIntensity: 2.4, side: THREE.DoubleSide });
    case "CRYSTAL": return new THREE.MeshStandardMaterial({ color: 0x0c1316, metalness: 0, roughness: 0.04, transparent: true, opacity: 0.62, envMapIntensity: 2.6 });
    default: return new THREE.MeshStandardMaterial({ color: 0x74787c, metalness: 1, roughness: 0.3, vertexColors: true });
  }
}

/** Emissive parts: `lit` scales them too, so a dimmed piece really goes quiet. */
function light(kit: Pick<Kit, "lit" | "energy">, part: U<number>, color: THREE.Color, warm: boolean) {
  const m = new THREE.MeshBasicMaterial({ color });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uLit: kit.lit, uPart: part, uEnergy: kit.energy });
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uLit, uPart, uEnergy;")
      .replace("#include <opaque_fragment>", `outgoingLight *= uLit * uPart${warm ? " * (0.55 + 0.45 * uEnergy)" : ""};\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => (warm ? "eco-lamp" : "eco-signal");
  return m;
}

export function makeKit(lamp: { c: [number, number, number]; k: number }): Kit {
  const shared = { lit: { value: 0 }, energy: { value: 0 }, reveal: { value: 1 }, scan: { value: -1 }, lampAt: { value: new THREE.Vector3() }, lampC: { value: new THREE.Color(...lamp.c).multiplyScalar(lamp.k) } };
  const parts = new Map<string, U<number>>(), made = new Map<string, THREE.Material>();
  const part = (id: string) => { let p = parts.get(id); if (!p) parts.set(id, (p = { value: 1 })); return p; };
  return {
    ...shared, part,
    get(finish, id = "") {
      const key = `${finish}/${id}`;
      let m = made.get(key);
      if (!m) {
        const p = part(id);
        if (finish === "SIGNAL") m = light(shared, p, CYAN.clone().multiplyScalar(4.2), false);
        else if (finish === "LAMP") m = light(shared, p, new THREE.Color(3.4, 2.5, 1.65), true);
        else m = patch(base(finish), finish, shared, p, CYAN);
        made.set(key, m);
      }
      return m;
    },
    dispose() { for (const m of made.values()) m.dispose(); },
  };
}
