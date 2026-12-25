import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useSyncExternalStore } from "react";
import { stopOf, WORLDS } from "./ecosystem";
import { useStore } from "./store";

/**
 * The journey: one continuous camera move through one continuous world.
 *
 * Every section in the DOM owns a stretch of scroll. Keyframes are written relative to
 * those sections ("about at 40%"), then resolved to absolute scroll offsets whenever
 * layout changes, and compiled into a single scrubbed GSAP timeline. Text, camera, fog
 * and light therefore share one clock at every viewport size.
 */
export const SECTIONS = [
  "hero", "about", "capabilities", "work",
  "work-omnivra", "work-humanizer", "work-lulc", "work-nas",
  "experience", "metrics", "toolkit", "research", "education", "contact",
] as const;
export type SectionId = (typeof SECTIONS)[number];

type V3 = [number, number, number];

/** Station origins in world space (metres, Y up). */
export const AT = {
  hero: [0, 5.6, 0] as V3,
  about: [0, 5.2, -34] as V3,
  shaft: [0, 5.2, -68] as V3,
  cortex: [0, -92, -122] as V3,
  pins: [0, -92, -186] as V3,
  globe: [0, -92, -256] as V3,
  board: [0, -100, -326] as V3,
  conduit: [0, -100, -424] as V3,
  field: [104, -96, -428] as V3,
  ecosystem: [104, -104, -470] as V3,
  terrain: [104, -112, -540] as V3,
  cipher: [104, -108, -610] as V3,
  finale: [104, -106, -676] as V3,
};
/** Vertical distance between capability levels in the shaft. */
export const LEVEL = 13;

/** Animated channels. fog colour is scene-linear and tone-mapped, hence > 1 for ivory. */
type Rig = {
  x: number; y: number; z: number; tx: number; ty: number; tz: number;
  fov: number; sx: number; sy: number;
  fr: number; fg: number; fb: number; fd: number;
  env: number; key: number; rim: number;
};

const DARK = { fr: 0.0052, fg: 0.0057, fb: 0.0066, fd: 0.026, env: 0.55, key: 2.4, rim: 1.4 };
const DEEP = { ...DARK, fd: 0.017, env: 0.62 };
const SPACE = { ...DARK, fr: 0.003, fg: 0.0034, fb: 0.0042, fd: 0.006, env: 0.42, key: 3.4, rim: 2.0 };
const IVORY = { fr: 1.22, fg: 1.07, fb: 0.83, fd: 0.0085, env: 1.0, key: 2.4, rim: 0.5 };
const PAPER = { ...IVORY, fd: 0.005, env: 0.7 };

type Pose = {
  p?: V3; t?: V3; fov?: number;
  /** where the target sits in frame, NDC (lens shift keeps verticals vertical) */
  s?: [number, number];
};
/** Where a tall camera stands much further back, `mood.fd` drops to match, or fog would swallow the subject. */
type Alt = Pose & { mood?: Partial<Rig> };
/** `m` replaces the pose in tall frames, `l` on phones held sideways. */
type Key = Pose & { sec: SectionId; at: number; mood?: Partial<Rig>; ease?: string; m?: Alt; l?: Alt; only?: "wide" | "tour"; /** stand back in squarer windows, so the whole gallery stays in frame */ fit?: true };
type Frame = "tall" | "short" | "wide";

const add = (a: V3, x: number, y: number, z: number): V3 => [a[0] + x, a[1] + y, a[2] + z];
const A = AT;

const lvl = (k: number): Key => {
  const y = -LEVEL * k;
  const side = k % 2 ? -1 : 1;
  const c = 0.11 + (k + 0.5) * 0.148;
  return {
    sec: "capabilities", at: c, ease: "power2.inOut",
    p: add(A.shaft, side * -1.4, y + 1.5, 11.6), t: add(A.shaft, 0, y, 0), fov: 34, s: [side * 0.36, 0.02], mood: DARK,
    m: { p: add(A.shaft, 0, y + 1.8, 17.6), s: [0, 0.37] },
  };
};
/** Hold each level briefly so its copy can be read before the descent resumes. */
const levels: Key[] = Array.from({ length: 6 }, (_, k) => {
  const a = lvl(k);
  return [{ ...a, at: a.at - 0.032 }, { ...a, at: a.at + 0.032, ease: "none", p: add(a.p!, k % 2 ? 0.8 : -0.8, -0.35, -0.4) }];
}).flat();

const GALLERY = { ...DEEP, fd: 0.0085, env: 0.62, key: 1.7, rim: 1.5 };
/** One stop per piece, held long enough to read, for frames too narrow to hang all seven. */
function tourKeys(short: boolean): Key[] {
  const n = WORLDS.length, W = innerWidth, H = innerHeight;
  const nav = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--nav")) * parseFloat(getComputedStyle(document.documentElement).fontSize);
  const top = 1 - (2 * (nav + (document.querySelector<HTMLElement>(".eco-head")?.offsetHeight ?? 90))) / H - 0.03;
  const copy = [...document.querySelectorAll<HTMLElement>(".eco-copy")];
  return WORLDS.flatMap((_, i) => {
    const low = -1 + (2 * ((copy[i]?.offsetHeight ?? 290) + H * 0.035)) / H + 0.07;
    const { p, t, s } = stopOf(i, 34, W / H, short ? [0.0, 0.94, -0.9, 0.78] : [-0.95, 0.95, Math.min(low, top - 0.3), top]);
    const base = { sec: "toolkit" as const, p: add(A.ecosystem, ...p), t: add(A.ecosystem, ...t), fov: 34, s, mood: { ...GALLERY, fd: 0.008 } };
    return [{ ...base, at: (i + 0.24) / n, ease: i ? "sine.inOut" : "sine.out" }, { ...base, at: (i + 0.8) / n, ease: "none" }];
  });
}

const KEYS: Key[] = [
  // Approach, open, pass through.
  { sec: "hero", at: 0, p: [0, 2.5, 34], t: [0, 2.5, 0], fov: 34, s: [0, 0.06], mood: DARK, m: { p: [0, 3.2, 43], t: [0, 3.2, 0], s: [0, 0.24], mood: { fd: 0.0195 } } },
  { sec: "hero", at: 0.34, p: [0, 3.3, 23], t: [0, 3.3, 0], fov: 34, s: [0, 0], ease: "sine.in", m: { p: [0, 3.6, 30], t: [0, 3.6, 0], s: [0, 0.1], mood: { fd: 0.0195 } } },
  { sec: "hero", at: 0.72, p: [0, 5.3, 8.5], t: [0, 5.5, -6], fov: 42, s: [0, 0], ease: "none", mood: { ...DARK, fd: 0.03 } },
  { sec: "hero", at: 1, p: [0, 5.6, -4], t: [0, 5.4, -20], fov: 46, s: [0, 0], ease: "none" },

  { sec: "about", at: 0, p: add(A.about, -1.8, 0.6, 15), t: A.about, fov: 34, s: [0.4, 0], ease: "sine.out", mood: DARK, m: { p: add(A.about, 0, 1.2, 19), s: [0, 0.4] } },
  { sec: "about", at: 0.45, p: add(A.about, -4.6, 2.6, 13.4), t: A.about, fov: 34, s: [0.4, 0], ease: "sine.inOut", m: { p: add(A.about, -3, 2.2, 20), s: [0, 0.42] } },
  { sec: "about", at: 0.86, p: add(A.about, -6.4, 3.4, 14), t: A.about, fov: 34, s: [0.42, 0.02], ease: "none", m: { p: add(A.about, -4, 3, 21), s: [0, 0.44] } },
  { sec: "about", at: 1.12, p: add(A.about, 0, 0.4, 7), t: add(A.about, 0, 0, -8), fov: 40, s: [0, 0], ease: "sine.in" },

  { sec: "capabilities", at: 0, p: add(A.shaft, 0, 1.6, 22), t: add(A.shaft, 0, 0.2, 0), fov: 40, s: [0, 0.26], ease: "none", mood: DARK },
  ...levels,

  // Out of the shaft and down onto the exhibition floor.
  { sec: "work", at: 0, p: [-3, -84, -90], t: A.cortex, fov: 38, s: [0.34, -0.1], ease: "sine.inOut", mood: DEEP },
  { sec: "work", at: 1, p: [-4, -88.6, -95], t: A.cortex, fov: 36, s: [0.3, 0.02], ease: "sine.inOut", mood: DEEP },

  { sec: "work-omnivra", at: 0.02, p: add(A.cortex, -4, 2.6, 25), t: A.cortex, fov: 36, s: [0.26, 0.08], ease: "sine.out", mood: DEEP, m: { p: add(A.cortex, -2, 3, 38), s: [0, 0.4], mood: { fd: 0.011 } } },
  { sec: "work-omnivra", at: 0.8, p: add(A.cortex, 9, 4.2, 21), t: A.cortex, fov: 36, s: [0.24, 0.06], ease: "none", m: { p: add(A.cortex, 12, 5, 35), s: [0, 0.4] } },
  { sec: "work-omnivra", at: 1.14, p: add(A.cortex, 2.2, 1.6, 4.4), t: add(A.cortex, 0, 0, -10), fov: 48, s: [0, 0], ease: "power1.in", mood: DEEP },

  { sec: "work-humanizer", at: 0, p: add(A.pins, -8.4, 1.4, 17.5), t: A.pins, fov: 34, s: [0, 0.16], ease: "sine.out", mood: DEEP, m: { p: add(A.pins, -9, 2, 52), s: [0, 0.42], mood: { fd: 0.006 } }, l: { p: add(A.pins, -10, 1.6, 23), s: [0, 0.3] } },
  { sec: "work-humanizer", at: 0.82, p: add(A.pins, 7.4, 1.8, 18), t: A.pins, fov: 34, s: [0, 0.16], ease: "none", m: { p: add(A.pins, 9, 2.5, 52), s: [0, 0.42] }, l: { p: add(A.pins, 9, 2, 24), s: [-0.1, 0.32] } },
  { sec: "work-humanizer", at: 1.14, p: add(A.pins, 0, 6.4, 5), t: add(A.pins, 0, 3, -20), fov: 42, s: [0, 0], ease: "power1.in", mood: { ...SPACE, fd: 0.011 } },

  { sec: "work-lulc", at: 0, p: add(A.globe, 5, 4, 38), t: A.globe, fov: 34, s: [-0.48, -0.04], ease: "sine.out", mood: SPACE, m: { p: add(A.globe, 5, 4, 60), s: [-0.2, 0.44] } },
  { sec: "work-lulc", at: 0.42, p: add(A.globe, 12, 7, 32), t: A.globe, fov: 34, s: [-0.52, -0.1], ease: "sine.inOut", m: { p: add(A.globe, 14, 8, 54), s: [-0.34, 0.42] } },
  { sec: "work-lulc", at: 0.88, p: add(A.globe, 14.5, 8, 29), t: A.globe, fov: 34, s: [-0.52, -0.12], ease: "none", m: { p: add(A.globe, 18, 9, 51), s: [-0.38, 0.42] } },

  { sec: "work-nas", at: -0.1, p: add(A.board, -5, 30, 13), t: A.board, fov: 34, s: [0, 0.22], ease: "sine.inOut", mood: { ...DEEP, fd: 0.014, key: 3, rim: 0.3 }, m: { p: add(A.board, -4, 46, 20), s: [0, 0.4], mood: { fd: 0.009 } } },
  { sec: "work-nas", at: 0.45, p: add(A.board, -9, 13.5, 21), t: add(A.board, -1, 0, 0), fov: 34, s: [0.06, 0.26], ease: "sine.inOut", m: { p: add(A.board, -10, 24, 34), s: [0, 0.4] } },
  { sec: "work-nas", at: 0.92, p: add(A.board, 13, 11, 21), t: add(A.board, 2, 0, 0), fov: 34, s: [0.02, 0.26], ease: "none", m: { p: add(A.board, 13, 22, 35), s: [0, 0.4], mood: { fd: 0.009 } }, mood: { ...DEEP, fd: 0.014, key: 3, rim: 0.3 } },

  // Lights on.
  { sec: "experience", at: -0.1, p: add(A.conduit, -10, 4.6, 37), t: add(A.conduit, 0, 3.4, 4), fov: 34, s: [0, 0.24], ease: "sine.inOut", mood: IVORY, m: { p: add(A.conduit, -5, 7, 58), t: add(A.conduit, 0, 7, 5), s: [0, 0.38] } },
  { sec: "experience", at: 0.12, p: add(A.conduit, 1.6, 3.6, 35), t: add(A.conduit, 0.4, 3.4, 4), fov: 34, s: [0, 0.26], ease: "sine.inOut", m: { p: add(A.conduit, 0.6, 6, 55), t: add(A.conduit, 0, 7, 5), s: [0, 0.38] } },
  { sec: "experience", at: 0.26, p: add(A.conduit, 11.5, 3.4, 15.5), t: add(A.conduit, 15.5, 2.8, 2), fov: 34, s: [0, 0.2], ease: "sine.inOut", mood: IVORY, m: { p: add(A.conduit, 13.5, 3.4, 21), s: [0, 0.36] } },
  { sec: "experience", at: 0.96, p: add(A.conduit, 48.5, 3.4, 15.5), t: add(A.conduit, 50.5, 2.8, 2), fov: 34, s: [0, 0.2], ease: "none", mood: IVORY, m: { p: add(A.conduit, 48.5, 3.4, 21), s: [0, 0.36] } },

  { sec: "metrics", at: -0.05, p: add(A.field, -9, 3, 27), t: A.field, fov: 34, s: [0.44, 0.02], ease: "sine.inOut", mood: PAPER, m: { p: add(A.field, -4, 3, 48), s: [0, 0.1] } },
  { sec: "metrics", at: 0.94, p: add(A.field, 6, 2, 25), t: A.field, fov: 34, s: [0.44, 0.02], ease: "none", mood: PAPER, m: { p: add(A.field, 4, 2, 48), s: [0, 0.1] } },

  // Lights off. Over the field, down into the gallery, then out between the pieces.
  { sec: "toolkit", at: -0.18, only: "wide", p: add(A.field, 0, 13, -1), t: add(A.ecosystem, 0, 5, 0), fov: 34, s: [0, 0], ease: "sine.in", mood: { ...GALLERY, fd: 0.014 } },
  { sec: "toolkit", at: 0.06, only: "wide", fit: true, p: add(A.ecosystem, -3.4, 7.6, 31), t: add(A.ecosystem, 0, 3.1, 0), fov: 34, s: [0, 0.02], ease: "sine.out", mood: GALLERY },
  { sec: "toolkit", at: 0.92, only: "wide", fit: true, p: add(A.ecosystem, 2.2, 6.6, 29), t: add(A.ecosystem, 0, 3.1, 0), fov: 34, s: [0, 0.02], ease: "none", mood: GALLERY },
  { sec: "toolkit", at: 1.16, only: "wide", p: add(A.ecosystem, -1.6, 4.2, 5), t: add(A.ecosystem, -1.8, 3.2, -14), fov: 40, s: [0, 0], ease: "sine.in", mood: GALLERY },
  { sec: "toolkit", at: 0, only: "tour" },

  { sec: "research", at: -0.1, p: add(A.terrain, -4, 12, 21), t: add(A.terrain, 0, 0.6, 0), fov: 34, s: [0.14, 0.04], ease: "sine.inOut", mood: { ...SPACE, fd: 0.016, env: 0.5, key: 3 }, m: { p: add(A.terrain, -3, 13, 27), s: [0, 0.3] } },
  { sec: "research", at: 0.5, p: add(A.terrain, -1.5, 5.6, 16.5), t: add(A.terrain, 1.5, 1.2, 0), fov: 34, s: [0.18, 0.06], ease: "sine.inOut", m: { p: add(A.terrain, 0, 7.5, 22), s: [0, 0.32] } },
  { sec: "research", at: 1, p: add(A.terrain, 4, 4.2, 15.5), t: add(A.terrain, 2, 1.4, 0), fov: 34, s: [0.18, 0.06], ease: "none", mood: { ...SPACE, fd: 0.016, env: 0.5, key: 3 }, m: { p: add(A.terrain, 4, 6.4, 21), s: [0, 0.32] } },

  { sec: "education", at: 0, p: add(A.cipher, -3, 1.6, 12.5), t: A.cipher, fov: 34, s: [0.46, 0.18], ease: "sine.inOut", mood: DARK, m: { p: add(A.cipher, -2, 2, 19), s: [0, 0.62], mood: { fd: 0.018 } } },
  { sec: "education", at: 1, p: add(A.cipher, 3.4, 0.4, 12.5), t: A.cipher, fov: 34, s: [0.46, 0.18], ease: "none", mood: DARK, m: { p: add(A.cipher, 2, 1, 19), s: [0, 0.62], mood: { fd: 0.018 } } },

  { sec: "contact", at: -0.2, p: add(A.finale, 5, 2.4, 20), t: A.finale, fov: 34, s: [0.42, 0.06], ease: "sine.inOut", mood: DARK, m: { p: add(A.finale, 5, 3, 25), s: [0, 0.42] } },
  { sec: "contact", at: 1, p: add(A.finale, 5.6, 2.6, 11.4), t: A.finale, fov: 34, s: [0.42, 0.06], ease: "power1.out", mood: DARK, m: { p: add(A.finale, 8, 4, 24.5), s: [0, 0.52], mood: { fd: 0.016 } } },
];

/** Live, mutable world state. Read inside the render loop; never drives React renders. */
export const world = {
  rig: { x: 0, y: 2.5, z: 34, tx: 0, ty: 2.5, tz: 0, fov: 34, sx: 0, sy: 0.06, ...DARK } as Rig,
  /** local progress per section: 0 when it pins, 1 when it releases; runs outside that range */
  p: Object.fromEntries(SECTIONS.map((s) => [s, -1])) as Record<SectionId, number>,
  /** set after a jump so damped followers snap instead of flying across the world */
  snap: true,
  /** 0 → 1 opening move, played once when the first assets are ready */
  intro: 0,
  pointer: { x: 0, y: 0 },
  /** frames drawn so far, read by the performance script */
  frames: 0,
  /** 0..1, raised while the contact CTA is hovered or focused */
  dock: 0,
};

/** Same query as the `tall` CSS variant, so copy and camera always agree on the layout. */
export const TALL = "(max-width: 639px), (max-aspect-ratio: 999/1000)";
/** Upright and very short frames: the toolkit is a tour of single pieces instead of one gallery. */
const TOUR = `${TALL}, (max-height: 560px)`;
const watch = (f: () => void) => { const q = matchMedia(TOUR); q.addEventListener("change", f); return () => q.removeEventListener("change", f); };
export const useTour = () => useSyncExternalStore(watch, () => matchMedia(TOUR).matches, () => false);

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** Progress of v through [a, b], clamped and optionally smoothed. */
export const ramp = (v: number, a: number, b: number) => clamp((v - a) / (b - a));
export const smooth = (v: number, a: number, b: number) => {
  const t = ramp(v, a, b);
  return t * t * (3 - 2 * t);
};

type Span = { id: SectionId; top: number; run: number; el: HTMLElement };
let spans: Span[] = [];

function measure() {
  const vh = window.innerHeight;
  spans = SECTIONS.flatMap((id) => {
    const el = document.getElementById(id);
    if (!el) return [];
    const top = el.getBoundingClientRect().top + window.scrollY;
    return [{ id, el, top, run: Math.max(el.offsetHeight - vh, vh * 0.6) }];
  });
}

const frame = (): Frame => (matchMedia(TALL).matches ? "tall" : matchMedia("(max-height: 560px)").matches ? "short" : "wide");

function toRig(k: Key, f: Frame, prev: Rig): Rig {
  const alt = f === "tall" ? k.m : f === "short" ? k.l : undefined;
  const o = { ...k, ...alt };
  const [tx, ty, tz] = o.t!;
  const back = k.fit ? Math.max(1, (2.06 * innerHeight) / innerWidth) ** 0.7 : 1;
  const [x, y, z] = o.p!.map((v, i) => o.t![i] + (v - o.t![i]) * back);
  return { ...prev, x, y, z, tx, ty, tz, fov: o.fov ?? prev.fov, sx: o.s?.[0] ?? 0, sy: o.s?.[1] ?? 0, ...k.mood, ...alt?.mood };
}

/** Compile keyframes for the current layout into one scrubbed timeline. Returns cleanup. */
export function startJourney(reduced: boolean) {
  gsap.registerPlugin(ScrollTrigger);
  let tl: gsap.core.Timeline | null = null;
  let lastSection = -1;

  const build = () => {
    measure();
    tl?.scrollTrigger?.kill();
    tl?.kill();
    const f = frame();
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const at = (k: Key) => {
      const s = spans.find((q) => q.id === k.sec);
      return s ? s.top + k.at * s.run : 0;
    };
    const keys = KEYS.flatMap((k) => (!k.only ? [k] : k.only === "wide" ? (f === "wide" ? [k] : []) : f === "wide" ? [] : tourKeys(f === "short")));
    let state = toRig(keys[0], f, world.rig);
    const start = { ...state };

    if (reduced) {
      // No camera: each section is a still page. Only the nav and its tone follow the scroll.
      const apply = () => progress(window.scrollY);
      tl = gsap.timeline({ scrollTrigger: { start: 0, end: max, onUpdate: apply, onRefresh: apply } });
      apply();
      return;
    }

    tl = gsap.timeline({ defaults: { overwrite: false }, paused: true });
    tl.set(world.rig, start, 0);
    let t = Math.max(0, at(keys[0]));
    for (const k of keys.slice(1)) {
      const end = Math.min(max, Math.max(t + 1, at(k)));
      state = toRig(k, f, state);
      tl.to(world.rig, { ...state, duration: end - t, ease: k.ease ?? "sine.inOut" }, t);
      t = end;
    }
    tl.to({}, { duration: Math.max(0.001, max - t) }, t);
    ScrollTrigger.create({ animation: tl, start: 0, end: max, scrub: true, onUpdate: (st) => progress(st.scroll()) });
    tl.progress(clamp(window.scrollY / max));
    progress(window.scrollY);
  };

  const progress = (y: number) => {
    let idx = 0;
    for (let i = 0; i < spans.length; i++) {
      const s = spans[i];
      world.p[s.id] = (y - s.top) / s.run;
      if (y + (reduced ? 48 : window.innerHeight * 0.5) >= s.top) idx = i;
    }
    if (idx !== lastSection) {
      lastSection = idx;
      useStore.getState().set({ section: idx });
      const tone = spans[idx]?.el.dataset.tone ?? "dark";
      document.documentElement.dataset.tone = tone;
    }
  };

  build();
  let raf = 0;
  let w = window.innerWidth;
  let h = window.innerHeight;
  const ro = new ResizeObserver(() => {
    // Ignore the mobile URL bar collapsing: same width, small height change.
    const small = window.innerWidth === w && Math.abs(window.innerHeight - h) < 140 && matchMedia("(pointer: coarse)").matches;
    w = window.innerWidth;
    h = window.innerHeight;
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      if (!small) world.snap = true;
      build();
    });
  });
  ro.observe(document.body);
  return () => {
    ro.disconnect();
    cancelAnimationFrame(raf);
    tl?.scrollTrigger?.kill();
    tl?.kill();
  };
}

/** Absolute scroll offset of a section at a given local progress. */
export function scrollFor(id: SectionId, at = 0) {
  if (!spans.length) measure();
  const s = spans.find((q) => q.id === id);
  return s ? s.top + at * s.run : 0;
}
