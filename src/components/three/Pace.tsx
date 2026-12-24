"use client";
import { useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { world } from "@/lib/journey";

const pick = (a: number[], q: number) => [...a].sort((x, y) => x - y)[Math.floor((a.length - 1) * q)];

/**
 * Owns the frame loop (the canvas runs with frameloop="never").
 *
 * Sharpness comes first. A 144 Hz panel would otherwise have the GPU racing to draw frames nobody
 * needs, so drawing is held to an even beat of the display, 75 fps at most, and the time saved pays
 * for full resolution. Only a GPU that cannot hold about 28 fps for a few seconds triggers `onSlow`,
 * and the picture gives way one step.
 */
export function Pace({ onSlow }: { onSlow: () => void }) {
  const advance = useThree((s) => s.advance);
  const slow = useRef(onSlow);
  useEffect(() => { slow.current = onSlow; });
  useEffect(() => {
    let raf = 0, prev = 0, last = 0, clock = 0;
    let period = 1000 / 60, beat = 1;
    let strain = 0;
    const ticks: number[] = [], gaps: number[] = [];

    const judge = () => {
      const typical = pick(gaps, 0.5), hitch = pick(gaps, 1) > 220;
      gaps.length = 0;
      if (hitch) return; // a station was arriving: says nothing about the steady state
      strain = typical > 36 ? strain + 1 : 0;
      if (strain >= 3) { strain = 0; slow.current(); }
    };

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const d = now - prev;
      prev = now;
      if (d > 500) { last = now; ticks.length = gaps.length = 0; return; } // tab was away
      ticks.push(d);
      if (ticks.length >= 90) {
        period = Math.min(17, Math.max(4, pick(ticks, 0.2)));
        ticks.length = 0;
        beat = Math.max(1, Math.floor(1000 / 60 / period + 0.3));
      }
      const gap = now - last;
      if (gap < (beat - 0.5) * period) return;
      last = now;
      clock += Math.min(gap, 100) / 1000;
      advance(clock);
      world.frames++;
      gaps.push(gap);
      if (gaps.length >= 40) judge();
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [advance]);
  return null;
}
