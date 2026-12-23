"use client";
import { useEffect, useRef, useState } from "react";
import { site } from "@/lib/content";
import { world } from "@/lib/journey";
import { Arrow } from "./Beat";

/** Reaching for the button seats the missing piece in the cube. Copying keeps it there. */
export function EmailAction() {
  const [copied, setCopied] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => { clearTimeout(timer.current); world.dock = 0; }, []);
  const dock = (on: boolean) => { world.dock = on || copied ? 1 : 0; };
  const copy = async () => {
    try { await navigator.clipboard.writeText(site.email); } catch { return; }
    setCopied(true);
    world.dock = 1;
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => { setCopied(false); world.dock = 0; }, 2600);
  };
  const h = { onPointerEnter: () => dock(true), onPointerLeave: () => dock(false), onFocus: () => dock(true), onBlur: () => dock(false) };
  return (
    <div className="flex flex-wrap items-center gap-x-8 gap-y-2">
      <a className="cta" href={`mailto:${site.email}?subject=${encodeURIComponent("Let's engineer it")}`} {...h}>Start a conversation<Arrow /></a>
      <button type="button" className="link min-w-[16.5rem]" onClick={copy} data-cursor={copied ? "Copied" : "Copy"} {...h}>
        <span aria-live="polite">{copied ? "Address copied" : site.email}</span>
      </button>
    </div>
  );
}
