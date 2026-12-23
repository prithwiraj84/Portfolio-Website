"use client";
import { slug, toolkit } from "@/lib/content";
import { useStore } from "@/lib/store";
import { Fx, Lines } from "./Beat";

const all = toolkit.flatMap((c) => c.items.map((t) => ({ ...t, cluster: c.cluster })));

/** The index is the accessible control surface; each name lifts its machined key in the scene. */
export function Toolkit() {
  const active = useStore((s) => s.tech);
  const set = useStore((s) => s.set);
  const live = useStore((s) => s.scene !== "static");
  const t = all.find((q) => slug(q.name) === active);
  return (
    <>
      <div className="flex items-start justify-between gap-8 pt-[3vh] tall:pt-0">
        <h2 id="tool-title" className="t-title text-[clamp(2.2rem,min(4.6vw,8vh),5.8rem)] short:text-[1.7rem]"><Lines lines={["My engineering", "toolkit."]} /></h2>
        <Fx i={3} className="w-[21rem] shrink-0 text-right tall:hidden">
          <div aria-live="polite" className="min-h-[9rem]">
            {t ? (
              <div key={t.name} className="swap">
                <p className="t-mid">{t.name}</p>
                <p className="mt-2 leading-snug text-fg-2">{t.note}</p>
                {t.used.length > 0 && <p className="t-serif mt-2 text-[1.2rem]">Used in {t.used.join(", ")}</p>}
              </div>
            ) : <p className="ml-auto max-w-[22ch] leading-snug text-fg-2">{live ? "Lift a key" : "Choose a tool"} to see what it is for and where I have used it.</p>}
          </div>
        </Fx>
      </div>
      <div>
        <div className="mb-3 min-h-[4.6rem] wide:hidden" aria-live="polite">
          {!t && <p className="max-w-[34ch] pt-5 text-[0.95rem] leading-snug text-fg-2">Choose a tool to see what it is for and where I have used it.</p>}
          {t && <div key={t.name} className="swap"><p className="font-display text-[1.25rem] font-medium tracking-[-0.03em]">{t.name}</p><p className="text-[0.95rem] leading-snug text-fg-2">{t.note}{t.used.length > 0 && ` Used in ${t.used.join(", ")}.`}</p></div>}
        </div>
        <div className="grid grid-cols-7 gap-x-6 max-lg:grid-cols-4 max-lg:gap-y-5 tall:block short:grid-cols-7 short:gap-x-3">
          {toolkit.map((c, i) => (
            <Fx key={c.cluster} i={4 + i} className="tall:grid tall:grid-cols-[7rem_1fr] tall:items-baseline tall:border-t tall:border-[var(--line)] tall:py-1">
              <h3 className="t-serif border-b border-[var(--line)] pb-1.5 text-[clamp(1.05rem,1.35vw,1.45rem)] tall:border-0 tall:pb-0">{c.cluster}</h3>
              <ul className="pt-1.5 tall:flex tall:flex-wrap tall:gap-x-3.5 tall:pt-0">
                {c.items.map((x) => {
                  const id = slug(x.name);
                  return (
                    <li key={x.name}>
                      <button type="button" data-cursor="Discover" aria-pressed={active === id} onPointerEnter={(e) => e.pointerType === "mouse" && set({ tech: id })} onFocus={() => set({ tech: id })} onClick={() => set({ tech: id })}
                        className="block w-full py-[0.24rem] text-left text-[clamp(0.98rem,1.12vw,1.18rem)] tracking-[-0.015em] text-fg-2 transition-[color,transform] duration-300 hover:text-ivory aria-pressed:translate-x-1.5 aria-pressed:text-signal tall:min-h-7 tall:py-0.5 tall:aria-pressed:translate-x-0 short:min-h-6 short:py-0 short:text-[0.9rem]">{x.name}</button>
                    </li>
                  );
                })}
              </ul>
            </Fx>
          ))}
        </div>
      </div>
    </>
  );
}
