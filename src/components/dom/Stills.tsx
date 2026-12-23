"use client";
import { SECTIONS, TALL } from "@/lib/journey";
import { useStore } from "@/lib/store";

/** Pre-rendered frames of the world, one per section, for browsers without WebGL. */
export function Stills() {
  const section = useStore((s) => s.section);
  return (
    <div className="stills">
      {SECTIONS.map((id, i) => Math.abs(i - section) <= 1 && (
        <picture key={id}>
          <source media={TALL} srcSet={`/stills/${id}-tall.webp`} />
          <img src={`/stills/${id}.webp`} alt="" data-on={i === section || undefined} />
        </picture>
      ))}
    </div>
  );
}
