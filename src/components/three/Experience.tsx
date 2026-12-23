"use client";
import { Environment, PerformanceMonitor, useGLTF } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { Suspense, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { AT, SECTIONS, world, type SectionId } from "@/lib/journey";
import { useStore } from "@/lib/store";
import { Dust } from "./Atmosphere";
import { Effects } from "./Effects";
import { Rig } from "./Rig";
import { Finale, Identity } from "./stations/Burr";
import { Disciplines } from "./stations/Disciplines";
import { Hero } from "./stations/Hero";
import { Cipher, Conduit, Console, Field } from "./stations/Record";
import { Terrain } from "./stations/Terrain";
import { Humanizer, Lulc, Nas, Omnivra } from "./stations/Works";
import { Station } from "./util";

const MODELS: Partial<Record<SectionId, string[]>> = {
  about: ["burr"], capabilities: ["d1_ai", "d2_stack", "d3_backend", "d4_database", "d5_cloud", "d6_agents"],
  "work-omnivra": ["cortex"], "work-humanizer": ["pinfield"], "work-lulc": ["satellite", "strata"], "work-nas": ["board"],
  experience: ["conduit"], toolkit: ["console"], research: ["terrain", "optic"], education: ["cipher"],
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
      <Suspense fallback={null}><Station id="toolkit" at={AT.console} radius={64}><Console /></Station></Suspense>
      <Suspense fallback={null}><Station id="research" at={AT.terrain} radius={48}><Terrain /></Station></Suspense>
      <Suspense fallback={null}><Station id="education" at={AT.cipher} radius={36}><Cipher /></Station></Suspense>
      <Suspense fallback={null}><Station id="contact" at={AT.finale} radius={44}><Finale /></Station></Suspense>
    </>
  );
}

const DPR = { high: [1, 1.75], mid: [0.9, 1.4], low: [0.75, 1.25] } as const;

export default function Experience() {
  const tier = useStore((s) => s.tier);
  const [q, setQ] = useState(1);
  const [degraded, setDegraded] = useState(false);
  const [hidden, setHidden] = useState(false);
  const hero = useRef<THREE.Group>(null);
  useEffect(() => {
    const f = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", f);
    return () => document.removeEventListener("visibilitychange", f);
  }, []);
  const [lo, hi] = DPR[tier];
  const dpr = Math.min(hi, typeof devicePixelRatio === "number" ? devicePixelRatio : 1) * q;
  const flat = tier === "low" || degraded;
  return (
    <Canvas
      dpr={Math.max(lo, dpr)}
      frameloop={hidden ? "never" : "always"}
      shadows={tier !== "low" ? { type: THREE.PCFShadowMap } : false}
      camera={{ fov: 34, near: 0.3, far: 220, position: [0, 2.5, 43] }}
      gl={{ antialias: tier === "low", powerPreference: "high-performance", stencil: false, alpha: false, toneMapping: THREE.ACESFilmicToneMapping }}
      onCreated={({ gl }) => {
        gl.toneMappingExposure = 1.12;
        // Reading link logs stalls the main thread; keep them for development
        gl.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
        // If the GPU drops the context for good, fall back to rendered stills.
        gl.domElement.addEventListener("webglcontextlost", (e) => { e.preventDefault(); window.setTimeout(() => { if (gl.getContext().isContextLost()) useStore.getState().set({ scene: "static", ready: true }); }, 2500); });
      }}
      aria-hidden
      tabIndex={-1}
    >
      <PerformanceMonitor
        // Resolution gives way first and settles if it keeps swinging; the post chain goes only
        // when the lowest resolution still cannot hold 30 fps.
        bounds={() => [42, 58]} flipflops={4} iterations={12}
        onChange={({ factor }) => setQ(0.66 + 0.34 * factor)}
        onDecline={({ factor, fps }) => { if (factor <= 0.01 && fps < 30) setDegraded(true); }}
        onFallback={() => setQ(0.8)}
      />
      <Rig post={!flat} />
      <Suspense fallback={null}>
        <Environment files="/textures/lab.hdr" />
        <Station id="hero" at={AT.hero} radius={92}><group ref={hero}><Hero /></group></Station>
        <Dust />
        <FirstFrame hero={hero} />
      </Suspense>
      <Stations />
      <Preload />
      <Effects degraded={flat} />
    </Canvas>
  );
}

if (typeof window !== "undefined") {
  const w = window as unknown as { __world?: typeof world };
  if (process.env.NODE_ENV !== "production" || location.search.includes("inspect")) w.__world = world;
}
