"use client";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { scrollFor, world, type SectionId } from "@/lib/journey";
import { useStore } from "@/lib/store";

let lenis: Lenis | null = null;

/** Lenis smooths the wheel only; touch keeps its native momentum. One RAF, owned by GSAP. */
export function startLenis() {
  gsap.registerPlugin(ScrollTrigger);
  const l = new Lenis({ lerp: 0.105, wheelMultiplier: 0.95, smoothWheel: true, syncTouch: false });
  lenis = l;
  l.on("scroll", ScrollTrigger.update);
  const tick = (t: number) => l.raf(t * 1000);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);
  return () => {
    gsap.ticker.remove(tick);
    l.destroy();
    lenis = null;
  };
}
export const holdScroll = (on: boolean) => { if (on) lenis?.stop(); else lenis?.start(); };

const to = (y: number, immediate: boolean) => {
  if (lenis) lenis.scrollTo(y, immediate ? { immediate: true, force: true } : { duration: 1.5, easing: (t) => 1 - Math.pow(1 - t, 4) });
  else window.scrollTo(0, y);
};

/**
 * Go to a section. Short hops glide. Long ones would drag the camera through the whole
 * world, so they cut behind a brief fade instead, like a film edit.
 */
export function go(id: SectionId, at = 0, focus = true) {
  // Still pages have no journey inside a section, so always land on its top
  const y = Math.max(0, Math.round(scrollFor(id, useStore.getState().reduced ? 0 : at)));
  const land = () => {
    if (!focus) return;
    const h = document.getElementById(id)?.querySelector<HTMLElement>("h1,h2,h3");
    if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
  };
  const far = Math.abs(y - window.scrollY) > window.innerHeight * 3;
  const veil = document.querySelector<HTMLElement>(".veil");
  if (useStore.getState().reduced || !far || !veil) { to(y, false); land(); return; }
  gsap.killTweensOf(veil);
  gsap.timeline()
    .to(veil, { opacity: 1, duration: 0.38, ease: "power2.in" })
    .add(() => { to(y, true); ScrollTrigger.update(); world.snap = true; land(); })
    .to(veil, { opacity: 0, duration: 0.75, ease: "power2.out", delay: 0.28 });
}
