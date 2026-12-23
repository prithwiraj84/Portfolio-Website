"use client";
import { useStore } from "@/lib/store";

/**
 * Painted with the first HTML, before any script runs, and reports real asset progress. The iris is a still of the same object, so the live scene fades in over it.
 */
export function Loader() {
  const loaded = useStore((s) => s.loaded);
  const ready = useStore((s) => s.ready);
  const pct = Math.round((ready ? 1 : loaded) * 100);
  return (
    <div className="loader" data-done={ready || undefined} role="status" aria-label={ready ? "Loaded" : "Loading"}>
      <div className="iris">
        {/* eslint-disable-next-line @next/next/no-img-element -- must paint before hydration */}
        <img src="/stills/iris.webp" alt="" width={760} height={760} fetchPriority="high" />
      </div>
      <div className="absolute inset-x-[var(--pad)] bottom-[clamp(1.5rem,4vh,3rem)]">
        <div className="flex items-end justify-between gap-6 pb-4">
          <p className="font-display text-[clamp(1.5rem,2.6vw,2.6rem)] font-medium uppercase leading-[0.95] tracking-[-0.04em]">
            Prithwiraj Das<br /><span className="text-titanium">Digital Engineer / AI Systems</span>
          </p>
          <p className="font-display text-[clamp(1.5rem,2.6vw,2.6rem)] font-medium leading-none tracking-[-0.04em] tabular-nums" aria-hidden>{pct}</p>
        </div>
        <div className="h-px w-full bg-ivory/20"><div className="h-px origin-left bg-signal transition-transform duration-500 ease-out" style={{ transform: `scaleX(${pct / 100})` }} /></div>
      </div>
    </div>
  );
}
