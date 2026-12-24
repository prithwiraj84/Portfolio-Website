/**
 * Load weight, web vitals and frame times against a running server (use a production build).
 *   node scripts/perf.mjs [--size=1440x810] [--tier=high] [--touch] [--dpr=1] [--base=http://localhost:3000] [--secs=36] [--discrete]
 * On a laptop with two GPUs, Chrome uses the integrated one unless --discrete is given. The GPU in use is printed.
 * Scrolls the whole page at a steady pace with real wheel input and reports frame times per section.
 */
import { chromium } from "playwright-core";
const opt = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith("--")).map((a) => a.slice(2).split("=")).map(([k, v]) => [k, v ?? true]));
const [width, height] = (opt.size ?? "1440x810").split("x").map(Number);
const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--enable-gpu-rasterization", "--hide-scrollbars", ...(opt.discrete ? ["--force_high_performance_gpu"] : [])] });
const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: Number(opt.dpr ?? 1), hasTouch: !!opt.touch, isMobile: !!opt.touch });
const page = await ctx.newPage();
const issues = new Map(), note = (s) => issues.set(s, (issues.get(s) ?? 0) + 1);
page.on("console", (m) => { if (["error", "warning"].includes(m.type())) note(`${m.type()}: ${m.text().slice(0, 240)}`); });
page.on("pageerror", (e) => note(`pageerror: ${e.message.slice(0, 240)}`));
const cdp = await ctx.newCDPSession(page);
await cdp.send("Network.enable");
const bytes = {}, type = {};
let total = 0;
cdp.on("Network.responseReceived", (e) => { type[e.requestId] = e.type === "Fetch" || e.type === "XHR" ? "Assets" : e.type; });
cdp.on("Network.loadingFinished", (e) => { const t = type[e.requestId] ?? "Other"; bytes[t] = (bytes[t] ?? 0) + e.encodedDataLength; total += e.encodedDataLength; });
await page.addInitScript(() => {
  window.__v = { lcp: 0, cls: 0, long: 0 };
  new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__v.lcp = e.startTime; }).observe({ type: "largest-contentful-paint", buffered: true });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__v.cls += e.value; }).observe({ type: "layout-shift", buffered: true });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__v.long += Math.max(0, e.duration - 50); }).observe({ type: "longtask", buffered: true });
});
const t0 = Date.now();
await page.goto(`${opt.base ?? "http://localhost:3000"}/?inspect=1${opt.tier ? `&tier=${opt.tier}` : ""}`);
await page.waitForSelector(".loader[data-done]", { state: "attached", timeout: 40000 });
const ready = Date.now() - t0, first = total, firstBy = { ...bytes };
await page.waitForTimeout(3500);
const v0 = await page.evaluate(() => ({ ...window.__v }));
const gpu = await page.evaluate(() => {
  const gl = document.createElement("canvas").getContext("webgl2"), x = gl?.getExtension("WEBGL_debug_renderer_info");
  const name = x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : "unknown GPU";
  gl?.getExtension("WEBGL_lose_context")?.loseContext();
  return name.replace(/^ANGLE \([^,]+, /, "").replace(/ \(0x.*$/, "");
});
const kb = (n) => `${Math.round(n / 1024)} KB`;
console.log(`[${width}x${height} ${opt.tier ?? "auto"} | ${gpu}] ready ${ready} ms | to first view ${kb(first)} (${Object.entries(firstBy).map(([k, v]) => `${k} ${kb(v)}`).join(", ")}) | LCP ${Math.round(v0.lcp)} ms | blocking ${Math.round(v0.long)} ms`);
await page.evaluate(() => {
  window.__f = {}; let last = performance.now();
  const ids = [...document.querySelectorAll(".scene")].map((e) => ({ id: e.id, e }));
  let seen = -1;
  // Only frames the scene really drew count: it is paced below the display's refresh rate
  const tick = (t) => { requestAnimationFrame(tick); const n = window.__world?.frames ?? t; if (n === seen) return; seen = n; const mid = innerHeight / 2; const s = ids.find(({ e }) => { const r = e.getBoundingClientRect(); return r.top <= mid && r.bottom > mid; }); if (s) (window.__f[s.id] ??= []).push(t - last); last = t; };
  requestAnimationFrame(tick);
});
const max = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
const secs = Number(opt.secs ?? 36), step = max / (secs * 20);
await page.mouse.move(width / 2, height / 2);
const s0 = Date.now();
for (let i = 1; i <= secs * 20; i++) {
  if (opt.touch) await page.evaluate((y) => window.scrollTo(0, y), step * i); else await page.mouse.wheel(0, (step / 0.95) * Number(opt.dpr ?? 1)); // wheel deltas are in screen pixels
  const wait = s0 + i * 50 - Date.now();
  if (wait > 0) await page.waitForTimeout(wait);
}
const { f, v, y, c } = await page.evaluate(() => ({ f: window.__f, v: window.__v, y: scrollY, c: `${document.querySelector("canvas")?.width}x${document.querySelector("canvas")?.height} canvas on ${Math.round(innerWidth * devicePixelRatio)}x${Math.round(innerHeight * devicePixelRatio)} screen pixels` }));
const q = (a, p) => [...a].sort((x, z) => x - z)[Math.min(a.length - 1, Math.floor(a.length * p))];
const all = Object.values(f).flat();
for (const [id, a] of Object.entries(f)) console.log(`  ${id.padEnd(15)} median ${q(a, 0.5).toFixed(1)} ms  p95 ${q(a, 0.95).toFixed(1)}  worst ${Math.max(...a).toFixed(0)}  (${Math.round((1000 * a.length) / a.reduce((x, z) => x + z, 0))} fps avg)`);
console.log(`  overall ${Math.round((1000 * all.length) / all.reduce((x, z) => x + z, 0))} fps avg, ${((100 * all.filter((x) => x > 34).length) / all.length).toFixed(1)}% frames over 34 ms | reached ${Math.round((100 * y) / max)}% | CLS ${v.cls.toFixed(4)} | whole page ${kb(total)} | ${c}`);
for (const [k, n] of issues) console.log(`  x${n} ${k}`);
if (!issues.size) console.log("  console clean");
await browser.close();
