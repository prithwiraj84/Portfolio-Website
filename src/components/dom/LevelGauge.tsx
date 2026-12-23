"use client";
import { gsap } from "gsap";
import { useEffect, useRef } from "react";
import { disciplines } from "@/lib/content";
import { world } from "@/lib/journey";
import { go } from "./scroll";

/** Lift indicator for the six-level descent: shows depth, and each stop is a control. */
export function LevelGauge() {
  const car = useRef<HTMLSpanElement>(null);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const tick = () => {
      const p = world.p.capabilities;
      if (!root.current || p < -0.4 || p > 1.4) return;
      const l = Math.min(5, Math.max(0, (p - 0.11 - 0.074) / 0.148));
      if (car.current) car.current.style.transform = `translate3d(0, ${(l / 5) * (root.current.offsetHeight - 44)}px, 0)`;
      root.current.style.opacity = String(Math.min(1, Math.max(0, (p - 0.06) * 20)) * Math.min(1, Math.max(0, (1.05 - p) * 20)));
    };
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, []);
  return (
    <div ref={root} className="js-only-motion absolute right-[var(--pad)] top-1/2 h-[min(23rem,54vh)] w-11 -translate-y-1/2 opacity-0 tall:hidden">
      <span className="absolute bottom-[22px] right-[7px] top-[22px] w-px bg-[var(--line)]" />
      <span ref={car} className="absolute right-0 top-[14px] h-4 w-[15px] border border-signal" aria-hidden />
      <ul className="flex h-full flex-col justify-between">
        {disciplines.map((d, k) => (
          <li key={d.title}>
            <button type="button" onClick={() => go("capabilities", 0.11 + (k + 0.5) * 0.148)} aria-label={`Level ${k + 1}, ${d.title}`} className="group flex h-11 w-11 items-center justify-end pr-[5px]">
              <span className="h-[5px] w-[5px] bg-[var(--fg)] opacity-60 transition-[opacity,transform] group-hover:scale-150 group-hover:opacity-100" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
