import type { Tier } from "./store";

/** One-time capability probe. Conservative: PerformanceMonitor can only step down from here. */
export function probe(): { webgl: boolean; tier: Tier } {
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2", { failIfMajorPerformanceCaveat: false });
  if (!gl) return { webgl: false, tier: "low" };
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const gpu = String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : "").toLowerCase();
  gl.getExtension("WEBGL_lose_context")?.loseContext();

  if (/swiftshader|llvmpipe|software|basic render/.test(gpu)) return { webgl: true, tier: "low" };
  const coarse = matchMedia("(pointer: coarse)").matches;
  const small = Math.min(screen.width, screen.height) < 820;
  const memory = (navigator as { deviceMemory?: number }).deviceMemory ?? 8;
  const cores = navigator.hardwareConcurrency ?? 4;
  if (coarse || small) return { webgl: true, tier: memory >= 6 && cores >= 8 ? "mid" : "low" };
  if (/nvidia|geforce|rtx|radeon rx|radeon pro|apple m\d|apple gpu|arc\(tm\)|arc a\d/.test(gpu)) return { webgl: true, tier: "high" };
  return { webgl: true, tier: memory >= 8 && cores >= 8 ? "mid" : "low" };
}
