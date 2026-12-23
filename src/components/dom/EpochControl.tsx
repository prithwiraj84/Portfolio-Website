"use client";
import { gsap } from "gsap";
import { useEffect } from "react";
import { epochs, landClasses } from "@/lib/content";
import { world } from "@/lib/journey";
import { useStore } from "@/lib/store";

/** The study's eight periods. Scroll walks through them until the visitor takes the control. */
export function EpochControl() {
  const epoch = useStore((s) => s.epoch);
  const pinned = useStore((s) => s.epochPinned);
  const set = useStore((s) => s.set);
  const live = useStore((s) => s.scene !== "static");
  useEffect(() => {
    if (pinned) return;
    const tick = () => {
      const p = world.p.research;
      if (p < -0.3 || p > 1.3) return;
      const e = Math.min(7, Math.max(0, Math.floor(((p - 0.4) / 0.5) * 8)));
      if (e !== useStore.getState().epoch) set({ epoch: e });
    };
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, [pinned, set]);
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-4">
      {!live ? (
        <div>
          <p className="font-display text-[clamp(2.2rem,4vw,4.6rem)] font-medium leading-none tracking-[-0.055em]">{epochs[0]}–{epochs[7]}</p>
          <p className="t-serif mt-2 text-[1.15rem] text-fg-2">Eight periods of land cover: {epochs.join(", ")}</p>
        </div>
      ) : <div className="hit w-[min(46rem,100%)]" data-cursor="Drag">
        <p className="mb-1 flex items-baseline gap-4"><span className="font-display text-[clamp(2.2rem,4vw,4.6rem)] font-medium leading-none tracking-[-0.055em] tabular-nums">{epochs[epoch]}</span><span className="t-serif text-[1.15rem] text-fg-2">land cover</span></p>
        <input type="range" min={0} max={7} step={1} value={epoch} aria-label="Study period" aria-valuetext={String(epochs[epoch])} className="epoch" onChange={(e) => set({ epoch: Number(e.target.value), epochPinned: true })} />
        <div className="flex justify-between text-[0.86rem] tabular-nums tracking-[-0.01em] text-fg-2" aria-hidden>{epochs.map((y, i) => <span key={y} className={i === epoch ? "text-ivory" : ""}>{y}</span>)}</div>
      </div>}
      <div className="max-w-[25rem]">
        <ul className="flex flex-wrap gap-x-4 gap-y-1">{landClasses.map((c) => <li key={c.name} className="flex items-center gap-1.5 text-[0.92rem]"><i className="h-2.5 w-2.5" style={{ background: c.color }} />{c.name}</li>)}</ul>
        <p className="mt-2 text-[0.86rem] leading-snug text-fg-2">Illustrative terrain. The periods and classes are the study&apos;s own; the relief and pattern shown are modelled.</p>
      </div>
    </div>
  );
}
