"use client";
import type { ReactNode } from "react";
import type { SectionId } from "@/lib/journey";
import { go } from "./scroll";

/** In-page link: works as a plain anchor without JS, travels with the camera with it. */
export function GoLink({ to, at = 0, className, cursor, children }: { to: SectionId; at?: number; className?: string; cursor?: string; children: ReactNode }) {
  return <a href={`#${to}`} className={className} data-cursor={cursor} onClick={(e) => { e.preventDefault(); go(to, at); }}>{children}</a>;
}
