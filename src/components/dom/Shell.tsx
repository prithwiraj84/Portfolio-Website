"use client";
import { gsap } from "gsap";
import dynamic from "next/dynamic";
import { Component, useEffect, useRef, type ReactNode } from "react";
import { departments, indices } from "@/lib/content";
import { probe } from "@/lib/device";
import { scrollFor, SECTIONS, startJourney, world, type SectionId } from "@/lib/journey";
import { useStore } from "@/lib/store";
import { Cursor } from "./Cursor";
import { Loader } from "./Loader";
import { Nav } from "./Nav";
import { go, startLenis } from "./scroll";
import { Stills } from "./Stills";

const Experience = dynamic(() => import("../three/Experience"), { ssr: false });

/** If the 3D layer throws, the site carries on with rendered stills. */
class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(e: unknown) {
    console.warn("3D scene unavailable, using stills:", e);
    document.documentElement.dataset.scene = "static";
    useStore.getState().set({ scene: "static", ready: true, loaded: 1 });
  }
  render() { return this.state.failed ? null : this.props.children; }
}

function useBoot() {
  useEffect(() => {
    const { set } = useStore.getState();
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const q = new URLSearchParams(location.search);
    const { webgl, tier } = probe();
    const forced = q.get("tier");
    const t = forced === "high" || forced === "mid" || forced === "low" ? forced : tier;
    const still = !webgl || reduced || q.has("static");
    document.documentElement.dataset.scene = still ? "static" : "live";
    set({ reduced, tier: t, scene: still ? "static" : "live", ...(still ? { ready: true, loaded: 1 } : {}) });

    // Never trap a visitor behind the loader on a stalled connection
    const bail = window.setTimeout(() => { if (!useStore.getState().ready) useStore.getState().set({ ready: true }); }, 15000);
    return () => clearTimeout(bail);
  }, []);
}

function useMotion() {
  const ready = useStore((s) => s.ready);
  useEffect(() => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const stopLenis = reduced ? () => {} : startLenis();
    const stopJourney = startJourney(reduced);
    const beats = [...document.querySelectorAll<HTMLElement>(".beat")].map((el) => ({
      el, sec: el.closest<HTMLElement>(".scene")!.id as SectionId, from: Number(el.dataset.from), to: Number(el.dataset.to), state: "before",
    }));
    const scenes = SECTIONS.map((id) => ({ id, el: document.getElementById(id) }));
    const tick = () => {
      const live = useStore.getState().ready && world.intro > 0.3;
      for (const b of beats) {
        const p = world.p[b.sec];
        const s = !live ? "before" : p < b.from ? "before" : p > b.to ? "after" : "on";
        if (s !== b.state) { b.state = s; b.el.dataset.state = s; }
      }
      for (const s of scenes) {
        const p = world.p[s.id];
        s.el?.toggleAttribute("data-live", p > -0.35 && p < 1.05);
      }
    };
    gsap.ticker.add(tick);
    const onPointer = (e: PointerEvent) => {
      world.pointer.x = (e.clientX / innerWidth) * 2 - 1;
      world.pointer.y = -((e.clientY / innerHeight) * 2 - 1);
    };
    // Keyboard users can tab to copy that is off-stage; bring the stage to them.
    const onFocus = (e: FocusEvent) => {
      const el = (e.target as HTMLElement).closest?.<HTMLElement>(".beat");
      const b = el && beats.find((q) => q.el === el);
      if (!b || b.state === "on" || reduced || !(e.target as HTMLElement).matches(":focus-visible")) return;
      const mid = b.to > 2 ? Math.max(b.from + 0.05, 0.4) : (b.from + b.to) / 2;
      const y = scrollFor(b.sec, mid);
      if (Math.abs(y - scrollY) > 4) go(b.sec, mid, false);
    };
    const coarse = matchMedia("(pointer: coarse)").matches;
    if (!coarse) addEventListener("pointermove", onPointer, { passive: true });
    document.addEventListener("focusin", onFocus);
    return () => {
      gsap.ticker.remove(tick);
      removeEventListener("pointermove", onPointer);
      document.removeEventListener("focusin", onFocus);
      stopJourney();
      stopLenis();
    };
  }, []);
  useEffect(() => {
    if (!ready) return;
    const quick = useStore.getState().reduced || useStore.getState().scene === "static" || scrollY > innerHeight * 0.5;
    const tw = gsap.to(world, { intro: 1, duration: quick ? 0.4 : 2.8, ease: "power2.inOut" });
    return () => { tw.kill(); };
  }, [ready]);
}

export function Shell({ children }: { children: ReactNode }) {
  useBoot();
  useMotion();
  const scene = useStore((s) => s.scene);
  const reduced = useStore((s) => s.reduced);
  const main = useRef<HTMLElement>(null);
  return (
    <>
      <a href="#work" onClick={(e) => { e.preventDefault(); go("work"); }} className="fixed left-4 top-4 z-[70] -translate-y-24 bg-ivory px-4 py-3 font-display font-medium text-obsidian focus:translate-y-0">Skip to work</a>
      <Loader />
      <Nav />
      <div className="world" aria-hidden>
        {scene === "live" && <SceneBoundary><Experience /></SceneBoundary>}
        {scene === "static" && !reduced && <Stills />}
      </div>
      <div className="anchors js-only-motion" aria-hidden>
        {departments.map((d, i) => <div key={d} id={`anchor-dept-${i}`} className="anchor"><span>{d}</span></div>)}
        {indices.map((d, i) => <div key={d.code} id={`anchor-index-${i}`} className="anchor tall:hidden"><span>{d.code}</span></div>)}
      </div>
      <main ref={main}>{children}</main>
      <div className="veil" aria-hidden />
      <Cursor />
    </>
  );
}
