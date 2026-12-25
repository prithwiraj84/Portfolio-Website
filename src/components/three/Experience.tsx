"use client";
import { Environment, useGLTF } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { Suspense, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { focusWorld } from "@/lib/ecosystem";
import { AT, SECTIONS, useTour, world, type SectionId } from "@/lib/journey";
import { useStore, type Tier } from "@/lib/store";
import { Dust } from "./Atmosphere";
import { Effects } from "./Effects";
import { Pace } from "./Pace";
import { Rig } from "./Rig";
import { Finale, Identity } from "./stations/Burr";
import { Disciplines } from "./stations/Disciplines";
import { Ecosystem } from "./stations/ecosystem/Ecosystem";
import { Hero } from "./stations/Hero";
import { Cipher, Conduit, Field } from "./stations/Record";
import { Terrain } from "./stations/Terrain";
import { Humanizer, Lulc, Nas, Omnivra } from "./stations/Works";
import { Station } from "./util";

const MODELS: Partial<Record<SectionId, string[]>> = {
  about: ["burr"], capabilities: ["d1_ai", "d2_stack", "d3_backend", "d4_database", "d5_cloud", "d6_agents"],
  "work-omnivra": ["cortex"], "work-humanizer": ["pinfield"], "work-lulc": ["satellite", "strata"], "work-nas": ["board"],
  experience: ["conduit"], toolkit: ["e1_code", "e2_interface", "e3_server", "e4_mind", "e5_archive", "e6_cloud", "e7_ledger"], research: ["terrain", "optic"], education: ["cipher"],
};

// First-view progress, monotonic, from real network items
THREE.DefaultLoadingManager.onProgress = (_url, done, total) => {
  const s = useStore.getState();
  if (!s.ready) s.set({ loaded: Math.max(s.loaded, Math.min(0.95, done / Math.max(total, 9))) });
};
// R3F 9 still builds its clock on THREE.Clock; the deprecation notice is upstream's to act on
THREE.setConsoleFunction((type, message, ...rest) => {
  if (!String(message).includes("THREE.Clock")) console[type](message, ...rest);
});

/** Signals the DOM once the first view has really rendered, not merely downloaded. */
function FirstFrame({ hero }: { hero: React.RefObject<THREE.Group | null> }) {
  const n = useRef(0);
  useFrame(() => { if (hero.current?.parent?.visible && ++n.current === 4) useStore.getState().set({ loaded: 1, ready: true }); });
  return null;
}

/** Fetches the next stations while the browser is idle, a couple of sections ahead. */
function Preload() {
  const section = useStore((s) => s.section);
  const ready = useStore((s) => s.ready);
  const low = useStore((s) => s.tier === "low");
  useEffect(() => {
    if (!ready) return;
    const run = () => {
      for (const id of SECTIONS.slice(section, section + 4))
        for (const m of MODELS[id] ?? []) useGLTF.preload(`/models/${low && (m === "cortex" || m === "terrain") ? `${m}_lo` : m}.glb`, false, true);
    };
    const idle = "requestIdleCallback" in window;
    const h = idle ? requestIdleCallback(run, { timeout: 1500 }) : (setTimeout(run, 300) as unknown as number);
    return () => { if (idle) cancelIdleCallback(h); else clearTimeout(h); };
  }, [section, ready, low]);
  return null;
}

function Stations() {
  const tour = useTour();
  return (
    <>
      <Suspense fallback={null}><Station id="about" at={AT.about} radius={46}><Identity /></Station></Suspense>
      <Suspense fallback={null}><Station id="capabilities" at={AT.shaft} radius={104}><Disciplines /></Station></Suspense>
      <Suspense fallback={null}><Station id={["work", "work-omnivra"]} at={AT.cortex} radius={72}><Omnivra /></Station></Suspense>
      <Suspense fallback={null}><Station id="work-humanizer" at={AT.pins} radius={62}><Humanizer /></Station></Suspense>
      <Suspense fallback={null}><Station id="work-lulc" at={AT.globe} radius={70}><Lulc /></Station></Suspense>
      <Suspense fallback={null}><Station id="work-nas" at={AT.board} radius={54}><Nas /></Station></Suspense>
      <Suspense fallback={null}><Station id="experience" at={AT.conduit} radius={74}><Conduit /></Station></Suspense>
      <Suspense fallback={null}><Station id="metrics" at={AT.field} radius={56}><Field /></Station></Suspense>
      <Suspense fallback={null}><Station id="toolkit" at={AT.ecosystem} radius={78}><Ecosystem isTour={tour} /></Station></Suspense>
      <Suspense fallback={null}><Station id="research" at={AT.terrain} radius={48}><Terrain /></Station></Suspense>
      <Suspense fallback={null}><Station id="education" at={AT.cipher} radius={36}><Cipher /></Station></Suspense>
      <Suspense fallback={null}><Station id="contact" at={AT.finale} radius={44}><Finale /></Station></Suspense>
    </>
  );
}

/** Most pixels a tier may draw. Below this the canvas always matches the screen's own pixels. */
const BUDGET = { high: 5.6e6, mid: 3.1e6, low: 2e6 } as const;
/** What gives way, one step at a time, if a GPU cannot hold about 28 fps at the slowest even beat. */
const STEPS = [{ q: 1, aa: 4 }, { q: 1, aa: 2 }, { q: 0.85, aa: 2 }, { q: 0.7, aa: 0 }] as const;

/** Full screen resolution within the budget. Ignores a phone's address bar sliding in and out. */
function useSharpness(tier: Tier) {
  const [size, setSize] = useState(() => ({ w: innerWidth, h: innerHeight, d: devicePixelRatio }));
  useEffect(() => {
    const f = () => setSize((s) => (s.w === innerWidth && s.d === devicePixelRatio && Math.abs(s.h - innerHeight) < 140 ? s : { w: innerWidth, h: innerHeight, d: devicePixelRatio }));
    addEventListener("resize", f);
    return () => removeEventListener("resize", f);
  }, []);
  // Capable GPUs draw a little more than a standard screen shows, which steadies fine detail
  const want = Math.min(2, Math.max(size.d, tier === "high" ? 1.5 : 1));
  return Math.min(want, Math.sqrt(BUDGET[tier] / (size.w * size.h)));
}

export default function Experience() {
  const tier = useStore((s) => s.tier);
  const sharp = useSharpness(tier);
  const [step, setStep] = useState(0);
  const hero = useRef<THREE.Group>(null);
  const { q, aa } = STEPS[Math.min(step, STEPS.length - 1)];
  const flat = tier === "low" || step >= STEPS.length;
  return (
    <Canvas
      dpr={sharp * q}
      frameloop="never"
      shadows={tier !== "low" ? { type: THREE.PCFShadowMap } : false}
      camera={{ fov: 34, near: 0.3, far: 220, position: [0, 2.5, 43] }}
      gl={{ antialias: tier === "low", powerPreference: "high-performance", stencil: false, alpha: false, toneMapping: THREE.ACESFilmicToneMapping }}
      onCreated={({ gl }) => {
        gl.toneMappingExposure = 1.12;
        // Reading link logs stalls the main thread; keep them for development
        gl.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
        // If the GPU drops the context for good, fall back to rendered stills.
        gl.domElement.addEventListener("webglcontextlost", (e) => { e.preventDefault(); window.setTimeout(() => { if (gl.getContext().isContextLost()) { document.documentElement.dataset.scene = "static"; useStore.getState().set({ scene: "static", ready: true }); } }, 2500); });
      }}
      aria-hidden
      tabIndex={-1}
    >
      <Pace onSlow={() => setStep((n) => Math.min(n + 1, STEPS.length))} />
      <Rig post={!flat} />
      <Suspense fallback={null}>
        <Environment files="/textures/lab.hdr" />
        <Station id="hero" at={AT.hero} radius={92}><group ref={hero}><Hero /></group></Station>
        <Dust />
        <FirstFrame hero={hero} />
      </Suspense>
      <Stations />
      <Preload />
      <Effects flat={flat} aa={aa} />
    </Canvas>
  );
}

if (typeof window !== "undefined") {
  const w = window as unknown as { __world?: typeof world; __step?: (i: number | null, tech?: string) => void };
  // For the capture and test scripts: read the journey, and step up to a toolkit piece without waiting
  if (process.env.NODE_ENV !== "production" || location.search.includes("inspect")) { w.__world = world; w.__step = (i, tech) => focusWorld(i, AT.ecosystem, tech, true); }
}
