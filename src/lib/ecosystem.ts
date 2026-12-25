import { gsap } from "gsap";
import { slug, toolkit } from "./content";
import { useStore } from "./store";

/**
 * The toolkit exhibition: seven installations in one gallery. This file owns where each one
 * stands, how the camera frames it, and the shared state the scene and the copy both read.
 * Axes are three.js axes (Y up, Z towards the visitor), relative to AT.ecosystem.
 */
type V3 = [number, number, number];
type View = {
  /** degrees around and above the piece, and metres away */
  az: number; el: number; d: number;
  /** height the camera looks at, and an optional sideways offset, in the piece's own metres */
  y: number; x?: number;
};
export type World = {
  id: string; name: string; line: string; items: string[];
  /** the tool shown first when a visitor steps up */
  lead: string;
  /** place in the gallery: position, turn, scale */
  at: V3; turn: number; size: number;
  /** close view on wide screens; the tour keeps its angle and fits `box` (width, height) to the room there is */
  view: View; box: [number, number];
  /** where the caption hangs in the gallery, relative to `at`; `side` is the edge it grows from */
  tag: { p: V3; side: "l" | "r" | "c"; above?: boolean };
  /** the piece's own lamp: colour (linear), strength, place in its own metres */
  lamp: { c: V3; k: number; p: V3 };
};

const items = (cluster: string) => toolkit.find((c) => c.cluster === cluster)!.items.map((t) => slug(t.name));

export const WORLDS: World[] = [
  {
    id: "code", name: "Programming", line: "Five lines of cast type. Each one is a real line of its language.", items: items("Programming"), lead: "python",
    at: [-10.7, 0, 4.4], turn: 0.34, size: 0.9,
    view: { az: 14, el: 5, d: 13.5, y: 2.55 }, box: [8.4, 5.0],
    tag: { p: [-0.45, 0, 2.0], side: "c" }, lamp: { c: [1, 0.86, 0.7], k: 60, p: [-3.2, 6.4, 4.6] },
  },
  {
    id: "interface", name: "Frontend", line: "One page, taken apart into the four layers that make it.", items: items("Frontend"), lead: "react",
    at: [-5.9, 0, -3.0], turn: 0.5, size: 1.25,
    view: { az: -17, el: 10, d: 11.5, y: 1.95 }, box: [6.7, 3.9],
    tag: { p: [-0.1, 0, 2.3], side: "c" }, lamp: { c: [0.72, 0.9, 1], k: 84, p: [-4.4, 5, 5] },
  },
  {
    id: "server", name: "Backend", line: "Three frameworks in one tower, lit by the work inside.", items: items("Backend"), lead: "fastapi",
    at: [-0.85, 0, 5.2], turn: 0.2, size: 0.92,
    view: { az: -16, el: 7, d: 13.5, y: 2.75 }, box: [3.9, 6.5],
    tag: { p: [0, 0, 2.0], side: "c" }, lamp: { c: [0.9, 0.94, 1], k: 46, p: [-4.4, 5.4, 4] },
  },
  {
    id: "mind", name: "AI", line: "Signals cross thirteen woven layers and meet at one core.", items: items("AI"), lead: "langgraph",
    at: [4.7, 0, -3.6], turn: -0.12, size: 1.28,
    view: { az: -20, el: 3, d: 14, y: 3.5, x: 0.3 }, box: [7.6, 6.9],
    tag: { p: [0.7, 6.65, 0], side: "c", above: true }, lamp: { c: [0.95, 0.95, 1], k: 90, p: [-3.5, 8.5, 5] },
  },
  {
    id: "archive", name: "Database", line: "A building of records, with relations running between the floors.", items: items("Database"), lead: "postgresql",
    at: [5.6, 0, 9.2], turn: 0.42, size: 0.8,
    view: { az: 30, el: 17, d: 12.5, y: 1.65, x: 0.4 }, box: [6.9, 3.9],
    tag: { p: [0, 0, 2.6], side: "c" }, lamp: { c: [1, 0.92, 0.8], k: 34, p: [-2.4, 7.4, 4.8] },
  },
  {
    id: "cloud", name: "Cloud & DevOps", line: "One track from commit to release, up into the cloud.", items: items("Cloud & DevOps"), lead: "aws",
    at: [13.2, 0, -3.4], turn: -0.3, size: 1.12,
    view: { az: -14, el: 1, d: 15.5, y: 3.0 }, box: [7.8, 6.2],
    tag: { p: [-1.2, 1.95, 1], side: "c", above: true }, lamp: { c: [1, 0.96, 0.9], k: 120, p: [-3, 9.4, 5] },
  },
  {
    id: "ledger", name: "Data", line: "A wall of cells feeds a theatre of bars.", items: items("Data"), lead: "power-bi",
    at: [11.3, 0, 6.6], turn: -0.36, size: 0.82,
    view: { az: -18, el: 20, d: 12.5, y: 1.6 }, box: [7.4, 3.9],
    tag: { p: [0, 0, 1.3], side: "c" }, lamp: { c: [1, 0.86, 0.68], k: 60, p: [2.6, 6.6, 4.4] },
  },
];
export const worldOf = (tech: string) => WORLDS.findIndex((w) => w.items.includes(tech));

/** Mutable state read inside the render loop. */
export const stage = {
  /** 0 = the camera follows the scroll, 1 = it holds a close view */
  k: 0,
  x: 0, y: 0, z: 0, tx: 0, ty: 0, tz: 0, sx: 0.3, sy: 0,
  /** the piece under the pointer pulls the gaze a little */
  lean: { k: 0, x: 0, y: 0, z: 0 },
  /** how far the gallery opens out sideways for the window's shape */
  spread: 1,
  /** set by the scene: finds the piece, and the tool, under a point on screen */
  pick: null as null | ((x: number, y: number) => { world: number; tech: string | null } | null),
};

/** Phones and upright tablets tour the pieces one by one, stacked down the page. */
const STEP = 16;
export const stackAt = (i: number): V3 => [0, (3 - i) * STEP, 0];

const RAD = Math.PI / 180;
const eye = (v: View, t: V3, d: number): V3 => [t[0] + Math.sin(v.az * RAD) * Math.cos(v.el * RAD) * d, t[1] + Math.sin(v.el * RAD) * d, t[2] + Math.cos(v.az * RAD) * Math.cos(v.el * RAD) * d];

/** Close view of one piece in the gallery, relative to its origin. */
export function poseOf(i: number) {
  const w = WORLDS[i], v = w.view;
  const t: V3 = [w.at[0] * stage.spread + (v.x ?? 0) * w.size, w.at[1] + v.y * w.size, w.at[2]];
  // Narrower windows leave less room beside the panel: stand back until the piece fits it
  const aspect = innerWidth / innerHeight, room = 2 * (0.95 - 0.3) * Math.tan(17 * RAD) * aspect;
  return { p: eye(v, t, Math.max(v.d, w.box[0] / room + 1.2) * w.size), t };
}
/**
 * One stop of the tour. `room` is the clear part of the screen in clip space (left, right,
 * bottom, top): the piece is centred in it and stood back until it fits.
 */
export function stopOf(i: number, fov: number, aspect: number, room: [number, number, number, number]) {
  const w = WORLDS[i], k = Math.tan((fov / 2) * RAD), [l, r, b, u] = room;
  const d = Math.max((w.box[0] * w.size) / ((r - l) * k * aspect), (w.box[1] * w.size) / ((u - b) * k)) + w.size * 1.2;
  const at = stackAt(i), t: V3 = [at[0] + (w.view.x ?? 0) * w.size, at[1] + (w.box[1] / 2) * w.size, at[2]];
  return { p: eye({ ...w.view, el: Math.max(5, w.view.el) }, t, d), t, s: [(l + r) / 2, (b + u) / 2] as [number, number] };
}
let heldAt = 0;
/** Step up to a piece, or back to the whole gallery. `origin` is AT.ecosystem. */
export function focusWorld(i: number | null, origin: V3, tech?: string, instant = false) {
  const { world, set } = useStore.getState();
  if (i === null) {
    if (world === null) return;
    set({ world: null, tech: null });
    gsap.to(stage, { k: 0, duration: instant ? 0 : 1.5, ease: "power3.inOut", overwrite: "auto" });
    return;
  }
  const { p, t } = poseOf(i);
  const next = { x: origin[0] + p[0], y: origin[1] + p[1], z: origin[2] + p[2], tx: origin[0] + t[0], ty: origin[1] + t[1], tz: origin[2] + t[2] };
  if (stage.k < 0.02) Object.assign(stage, next);
  else gsap.to(stage, { ...next, duration: 1.5, ease: "power3.inOut", overwrite: "auto" });
  gsap.to(stage, { k: 1, duration: instant ? 0 : 1.5, ease: "power3.inOut" });
  gsap.to(stage.lean, { k: 0, duration: 0.6, overwrite: "auto" });
  heldAt = window.scrollY;
  set({ world: i, hover: null, tech: tech ?? WORLDS[i].lead });
}
/** Scrolling on is the most natural way to say "back": a third of a screen lets go. */
export const drifted = () => Math.abs(window.scrollY - heldAt) > window.innerHeight * 0.34;

export function leanTo(i: number | null, origin: V3) {
  if (i === null) { gsap.to(stage.lean, { k: 0, duration: 1.1, ease: "power2.out", overwrite: "auto" }); return; }
  const w = WORLDS[i];
  gsap.to(stage.lean, { k: 1, x: origin[0] + w.at[0] * stage.spread, y: origin[1] + w.at[1] + w.view.y * w.size, z: origin[2] + w.at[2], duration: 1.1, ease: "power2.out", overwrite: "auto" });
}
