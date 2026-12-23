import type { CSSProperties, ElementType, ReactNode } from "react";

/**
 * A beat is a piece of copy that lives between two points of its section's progress.
 * Shell.tsx flips data-state (before | on | after); CSS owns the transition, so beats
 * are interruptible and cost nothing while idle.
 */
export function Beat({ from = -0.3, to = 9, as: T = "div", className = "", children, style }: { from?: number; to?: number; as?: ElementType; className?: string; children: ReactNode; style?: CSSProperties }) {
  return <T className={`beat ${className}`} data-from={from} data-to={to} data-state="before" style={style}>{children}</T>;
}

/** Masked display lines. `start` offsets the stagger. */
export function Lines({ lines, start = 0, className = "" }: { lines: ReactNode[]; start?: number; className?: string }) {
  return <>{lines.map((l, i) => <span key={i} className={`ln ${className}`} style={{ "--i": start + i } as CSSProperties}><span>{l}</span></span>)}</>;
}

export function Fx({ i = 0, as: T = "div", className = "", children }: { i?: number; as?: ElementType; className?: string; children: ReactNode }) {
  return <T className={`fx ${className}`} style={{ "--i": i } as CSSProperties}>{children}</T>;
}

export const Arrow = ({ out = false }: { out?: boolean }) => (
  <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
    {out ? <path d="M5 13 13 5M6.5 5H13v6.5" /> : <path d="M2.5 9h12.5M10 4l5 5-5 5" />}
  </svg>
);
