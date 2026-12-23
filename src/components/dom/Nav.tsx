"use client";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { useEffect, useRef } from "react";
import { nav, site } from "@/lib/content";
import { SECTIONS, TALL, type SectionId } from "@/lib/journey";
import { useStore } from "@/lib/store";
import { go, holdScroll } from "./scroll";

const groupOf = (i: number) => {
  const s = SECTIONS[i];
  if (s === "hero") return "hero";
  if (s === "about" || s === "capabilities") return "about";
  if (s.startsWith("work")) return "work";
  if (s === "contact") return "contact";
  return "experience";
};

export function Nav() {
  const active = useStore((s) => groupOf(s.section));
  const open = useStore((s) => s.menu);
  const ready = useStore((s) => s.ready);
  const set = useStore((s) => s.set);
  const btn = useRef<HTMLButtonElement>(null);
  const sheet = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    holdScroll(true);
    document.body.style.overflow = "hidden";
    const trigger = btn.current;
    const items = () => [trigger!, ...(sheet.current?.querySelectorAll<HTMLElement>("a") ?? [])];
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") { set({ menu: false }); trigger?.focus(); }
      if (e.key !== "Tab") return;
      const f = items(), i = f.indexOf(document.activeElement as HTMLElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f.at(-1)?.focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0]?.focus(); }
    };
    const wide = matchMedia(TALL);
    const close = () => set({ menu: false });
    addEventListener("keydown", key);
    wide.addEventListener("change", close);
    return () => { holdScroll(false); document.body.style.overflow = ""; removeEventListener("keydown", key); wide.removeEventListener("change", close); };
  }, [open, set]);

  const jump = (e: React.MouseEvent, id: SectionId) => {
    e.preventDefault();
    set({ menu: false });
    requestAnimationFrame(() => { holdScroll(false); go(id, id === "contact" ? 1 : id === "experience" || id === "about" ? 0.02 : 0); });
  };

  return (
    <MotionConfig reducedMotion="user">
      <motion.header initial={false} animate={{ y: ready ? 0 : -90 }} transition={{ duration: 1, delay: ready ? 0.9 : 0, ease: [0.16, 1, 0.3, 1] }}
        className="navbar fixed inset-x-0 top-0 z-30 flex h-[var(--nav)] items-center justify-between px-[var(--pad)] font-display font-medium tracking-[-0.02em] text-[var(--fg)] transition-colors duration-700">
        <a href="#hero" onClick={(e) => jump(e, "hero")} className="flex min-h-11 items-center text-[1.06rem]">{site.name}</a>
        <nav aria-label="Primary" className="tall:hidden">
          <ul className="flex gap-1">
            {nav.map((n) => (
              <li key={n.target}>
                <a href={`#${n.target}`} onClick={(e) => jump(e, n.target)} aria-current={active === n.target ? "true" : undefined}
                  className="relative flex min-h-11 items-center px-3.5 text-[0.98rem] opacity-70 transition-opacity duration-300 hover:opacity-100 aria-[current]:opacity-100">
                  {n.label}
                  {active === n.target && <motion.span layoutId="nav-active" className="absolute inset-x-3.5 bottom-1.5 h-[2px] bg-current" transition={{ type: "spring", stiffness: 380, damping: 36 }} />}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <button ref={btn} type="button" aria-expanded={open} aria-controls="menu" onClick={() => set({ menu: !open })} className="relative z-10 -mr-2 flex min-h-11 items-center px-2 text-[1.06rem] wide:hidden">
          {open ? "Close" : "Menu"}
        </button>
      </motion.header>
      <AnimatePresence>
        {open && (
          <motion.div ref={sheet} id="menu" role="dialog" aria-modal="true" aria-label="Menu" initial={{ clipPath: "inset(0 0 100% 0)" }} animate={{ clipPath: "inset(0 0 0% 0)" }} exit={{ clipPath: "inset(0 0 100% 0)" }} transition={{ duration: 0.6, ease: [0.76, 0, 0.24, 1] }}
            data-tone="dark" className="fixed inset-0 z-[29] flex flex-col justify-between bg-graphite px-[var(--pad)] pb-[max(2rem,env(safe-area-inset-bottom))] pt-28 text-ivory wide:hidden">
            <ul>
              {nav.map((n, i) => (
                <motion.li key={n.target} initial={{ y: 36, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.18 + i * 0.05, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}>
                  <a href={`#${n.target}`} onClick={(e) => jump(e, n.target)} aria-current={active === n.target ? "true" : undefined} className="block py-1 font-display text-[3.2rem] font-medium leading-[1.05] tracking-[-0.045em] text-ivory/60 aria-[current]:text-ivory">{n.label}</a>
                </motion.li>
              ))}
            </ul>
            <a href={`mailto:${site.email}`} className="link self-start">{site.email}</a>
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}
