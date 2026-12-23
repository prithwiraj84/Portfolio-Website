"use client";
import { gsap } from "gsap";
import { useEffect, useRef } from "react";

/** A ring that trails the native pointer and names what a target does. The real cursor stays. */
export function Cursor() {
  const ref = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !matchMedia("(hover: hover) and (pointer: fine)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) { if (el) el.style.display = "none"; return; }
    gsap.set(el, { x: -100, y: -100 });
    const x = gsap.quickTo(el, "x", { duration: 0.32, ease: "power3" });
    const y = gsap.quickTo(el, "y", { duration: 0.32, ease: "power3" });
    let first = true;
    const move = (e: PointerEvent) => {
      if (first) { gsap.set(el, { x: e.clientX, y: e.clientY }); first = false; }
      x(e.clientX); y(e.clientY);
      const t = (e.target as HTMLElement).closest?.<HTMLElement>("[data-cursor]")?.dataset.cursor ?? (document.documentElement.hasAttribute("data-key-hover") ? "Discover" : "");
      if (t) { if (label.current && label.current.textContent !== t) label.current.textContent = t; el.dataset.label = t; } else delete el.dataset.label;
    };
    const down = () => { el.dataset.press = ""; };
    const up = () => { delete el.dataset.press; };
    const leave = () => gsap.to(el, { autoAlpha: 0, duration: 0.2 });
    const enter = () => gsap.to(el, { autoAlpha: 1, duration: 0.2 });
    addEventListener("pointermove", move, { passive: true });
    addEventListener("pointerdown", down);
    addEventListener("pointerup", up);
    document.documentElement.addEventListener("pointerleave", leave);
    document.documentElement.addEventListener("pointerenter", enter);
    return () => {
      removeEventListener("pointermove", move); removeEventListener("pointerdown", down); removeEventListener("pointerup", up);
      document.documentElement.removeEventListener("pointerleave", leave); document.documentElement.removeEventListener("pointerenter", enter);
      gsap.killTweensOf(el);
    };
  }, []);
  return <div ref={ref} className="cursor" aria-hidden><i /><b ref={label} /></div>;
}
