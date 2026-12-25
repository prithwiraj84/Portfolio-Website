"use client";
import { gsap } from "gsap";
import { useEffect, useRef, useState } from "react";
import { slug, toolkit, type Tech } from "@/lib/content";
import { focusWorld, leanTo, WORLDS } from "@/lib/ecosystem";
import { AT, clamp, TALL, useTour, world } from "@/lib/journey";
import { useStore } from "@/lib/store";
import { Arrow, Beat, Fx, Lines } from "./Beat";

const TOOLS: Record<string, Tech> = Object.fromEntries(toolkit.flatMap((c) => c.items.map((t) => [slug(t.name), t])));
const two = (n: number) => String(n).padStart(2, "0");
const COUNT = WORLDS.length;
const step = (i: number, tech?: string) => focusWorld(i, AT.ecosystem, tech);
const back = () => focusWorld(null, AT.ecosystem);

function Used({ t }: { t: Tech }) {
  return t.used.length > 0 && <p className="t-serif mt-1.5 text-[1.15rem]">Used in {t.used.join(", ")}</p>;
}

/** Whether the visitor last used the keyboard: only then does focus need somewhere to go back to. */
let keys = false;
const seen = (e: React.FocusEvent) => e.target.matches(":focus-visible");

/** Captions hung in the gallery. The scene moves them; everything in them works by keyboard. */
function Gallery() {
  const up = useStore((s) => s.world), hover = useStore((s) => s.hover), tech = useStore((s) => s.tech);
  const set = useStore((s) => s.set);
  const point = (i: number, id: string | null) => { if (up !== null) return; if (hover !== i) leanTo(i, AT.ecosystem); set({ hover: i, tech: id }); };
  const leave = () => { if (up !== null) return; leanTo(null, AT.ecosystem); set({ hover: null, tech: null }); };
  return (
    <Beat from={0.2} to={0.985} className="eco-map">
      <ul inert={up !== null} data-away={up !== null || undefined}>
        {WORLDS.map((w, i) => (
          <li key={w.id} id={`eco-tag-${w.id}`} className="eco-tag" data-side={w.tag.side} data-above={w.tag.above} data-dim={(hover !== null && hover !== i) || undefined} onPointerLeave={(e) => e.pointerType === "mouse" && leave()}>
            <h3>
              <button type="button" data-cursor="Step closer" onPointerEnter={(e) => e.pointerType === "mouse" && point(i, null)} onFocus={(e) => seen(e) && point(i, null)} onClick={() => step(i)}>
                <span className="t-mono" aria-hidden>{two(i + 1)}</span><span className="t-serif">{w.name}</span>
              </button>
            </h3>
            <ul aria-label={`${w.name} tools`}>
              {w.items.map((id) => (
                <li key={id}>
                  <button type="button" data-cursor="Step closer" data-on={tech === id || undefined} onPointerEnter={(e) => e.pointerType === "mouse" && point(i, id)} onFocus={(e) => seen(e) && point(i, id)} onClick={() => step(i, id)}>{TOOLS[id].name}</button>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </Beat>
  );
}

/** What a visitor reads after stepping up to a piece. */
function Panel() {
  const up = useStore((s) => s.world), tech = useStore((s) => s.tech), set = useStore((s) => s.set);
  const title = useRef<HTMLHeadingElement>(null), was = useRef(false);
  const box = useRef<HTMLDivElement>(null);
  const open = up !== null;
  // While it closes, keep showing the piece that is being left
  const [last, setLast] = useState(0);
  if (up !== null && up !== last) setLast(up);
  const i = up ?? last, w = WORLDS[i];
  const t = TOOLS[tech ?? ""] ?? TOOLS[w.lead];
  useEffect(() => {
    if (up !== null) { was.current = true; title.current?.focus({ preventScroll: true }); return; }
    if (!was.current) return;
    was.current = false;
    // Hand the keyboard back to the caption it came from
    if (keys && (box.current?.contains(document.activeElement) || document.activeElement === document.body)) document.querySelector<HTMLElement>(`#eco-tag-${WORLDS[last].id} h3 button`)?.focus({ preventScroll: true });
  }, [up, last]);
  useEffect(() => {
    const down = (e: Event) => { keys = e.type === "keydown"; };
    addEventListener("keydown", down, true); addEventListener("pointerdown", down, true);
    return () => { removeEventListener("keydown", down, true); removeEventListener("pointerdown", down, true); };
  }, []);
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") back(); };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [open]);
  return (
    <div ref={box} className="eco-panel" data-open={open || undefined} inert={!open}>
      <button type="button" className="link eco-back" onClick={back}><span className="rotate-180"><Arrow /></span>All seven</button>
      <div key={w.id} className="swap">
        <p className="t-mono text-fg-2">{two(i + 1)} / {two(COUNT)}</p>
        <h3 ref={title} tabIndex={-1} className="t-serif">{w.name}</h3>
        <p className="mt-2 max-w-[30ch] leading-snug text-fg-2">{w.line}</p>
      </div>
      <ul aria-label={`${w.name} tools`} data-many={w.items.length > 4 || undefined}>
        {w.items.map((id) => (
          <li key={id}><button type="button" aria-pressed={TOOLS[id] === t} onPointerEnter={(e) => e.pointerType === "mouse" && set({ tech: id })} onFocus={() => set({ tech: id })} onClick={() => set({ tech: id })}>{TOOLS[id].name}</button></li>
        ))}
      </ul>
      <div className="eco-note" aria-live="polite">{open && <div key={t.name} className="swap"><p className="leading-snug">{t.note}</p><Used t={t} /></div>}</div>
      <div className="flex gap-7">
        <button type="button" className="link" onClick={() => step((i + COUNT - 1) % COUNT)}>Previous</button>
        <button type="button" className="link" onClick={() => step((i + 1) % COUNT)}>Next</button>
      </div>
    </div>
  );
}

/**
 * One piece at a time: phones, upright tablets, and every visit without a live scene, where
 * each stop brings its own rendered picture. With reduced motion or no JavaScript it is simply
 * a page of seven entries with every note written out.
 */
function Tour() {
  const tech = useStore((s) => s.tech), stop = useStore((s) => s.stop), set = useStore((s) => s.set);
  return (
    <div className="eco-tour">
      {WORLDS.map((w, i) => {
        const id = stop === i && tech && w.items.includes(tech) ? tech : w.lead, t = TOOLS[id];
        return (
          <Beat key={w.id} as="article" from={i ? (i + 0.06) / COUNT : -0.1} to={i === COUNT - 1 ? 1.02 : (i + 0.96) / COUNT} className="eco-stop">
            <picture>
              <source media={TALL} srcSet={`/stills/eco-${w.id}-tall.webp`} />
              {/* Pre-sized stills, loaded only where there is no live scene */}
              <img src={`/stills/eco-${w.id}.webp`} alt="" loading="lazy" decoding="async" />
            </picture>
            <div className="eco-copy">
              <Fx><p className="t-mono text-fg-2">{two(i + 1)} / {two(COUNT)}</p><h3 className="t-serif">{w.name}</h3></Fx>
              <Fx i={1}><p className="eco-line leading-snug text-fg-2">{w.line}</p></Fx>
              <Fx i={2}>
                <ul className="eco-pick" aria-label={`${w.name} tools`}>
                  {w.items.map((k) => <li key={k}><button type="button" aria-pressed={k === id} onClick={() => set({ tech: k })}>{TOOLS[k].name}</button></li>)}
                </ul>
                <div className="eco-note" aria-live="polite"><div key={t.name} className="swap"><p className="leading-snug">{t.note}</p><Used t={t} /></div></div>
                <dl className="eco-all">
                  {w.items.map((k) => <div key={k}><dt>{TOOLS[k].name}</dt><dd>{TOOLS[k].note}{TOOLS[k].used.length > 0 && ` Used in ${TOOLS[k].used.join(", ")}.`}</dd></div>)}
                </dl>
              </Fx>
            </div>
          </Beat>
        );
      })}
    </div>
  );
}

export function Toolkit() {
  const up = useStore((s) => s.world), hover = useStore((s) => s.hover), tech = useStore((s) => s.tech);
  const still = useStore((s) => s.scene === "static");
  const touring = useTour() || still;
  const t = up === null && !touring && tech ? TOOLS[tech] : null, w = hover === null ? null : WORLDS[hover];

  // The tour's stop follows the scroll and opens on that piece's lead tool
  useEffect(() => {
    if (!touring) return;
    back();
    let at = -1;
    const tick = () => {
      const i = clamp(Math.floor(world.p.toolkit * COUNT), 0, COUNT - 1);
      if (i !== at) { at = i; useStore.getState().set({ stop: i, tech: WORLDS[i].lead }); }
    };
    gsap.ticker.add(tick);
    return () => { gsap.ticker.remove(tick); useStore.getState().set({ tech: null }); };
  }, [touring]);

  return (
    <>
      <Beat from={-0.14} to={1.0} className="eco-head">
        <div data-away={up !== null || undefined}>
          <Fx><p className="t-mono text-fg-2">04 / ENGINEERING ECOSYSTEM</p></Fx>
          <h2 id="tool-title" className="t-title"><Lines lines={["My engineering", "toolkit."]} start={1} /></h2>
          <Fx i={3} className="eco-say">
            <div aria-live="polite">
              {t ? <div key={t.name} className="swap"><p className="t-mid">{t.name}</p><p className="mt-1.5 max-w-[34ch] leading-snug text-fg-2">{t.note}</p></div>
                : w && up === null && !touring ? <p key={w.id} className="swap max-w-[34ch] leading-snug text-fg-2">{w.line}</p>
                : <p className="max-w-[34ch] leading-snug text-fg-2">Seven installations, one for each part of my stack. Step up to any of them.</p>}
            </div>
          </Fx>
        </div>
      </Beat>
      <Gallery />
      <Panel />
      <Tour />
    </>
  );
}
