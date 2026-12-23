/**
 * Visual QA: drives the real page in Chrome with the GPU on and captures any point of the journey.
 *   node scripts/shoot.mjs <outDir> [--size=1440x810] [--tier=high] [--touch] [--reduced] [--static] [--base=url] hero:0 about:0.5 ...
 * Prints console errors, failed requests and horizontal overflow so problems surface with the pictures.
 */
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";

const args = process.argv.slice(2);
const opt = Object.fromEntries(args.filter((a) => a.startsWith("--")).map((a) => a.slice(2).split("=")).map(([k, v]) => [k, v ?? true]));
const [out, ...stops] = args.filter((a) => !a.startsWith("--"));
const [width, height] = (opt.size ?? "1440x810").split("x").map(Number);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--enable-gpu-rasterization", "--hide-scrollbars"] });
const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: Number(opt.dpr ?? 1), hasTouch: !!opt.touch, isMobile: !!opt.touch, reducedMotion: opt.reduced ? "reduce" : "no-preference" });
const page = await ctx.newPage();
const issues = new Map();
const note = (s) => issues.set(s, (issues.get(s) ?? 0) + 1);
page.on("console", (m) => { if (["error", "warning"].includes(m.type())) note(`${m.type()}: ${m.text().slice(0, 300)}`); });
page.on("pageerror", (e) => note(`pageerror: ${e.message.slice(0, 400)}`));
page.on("response", (r) => { if (r.status() >= 400) note(`${r.status()} ${r.url()}`); });
const q = new URLSearchParams({ inspect: "1", ...(opt.tier ? { tier: opt.tier } : {}), ...(opt.static ? { static: "1" } : {}) });
const t0 = Date.now();
const res = await page.goto(`${opt.base ?? "http://localhost:3000"}/?${q}`, { waitUntil: "domcontentloaded" });
if (!res?.ok()) { console.error(`page returned ${res?.status()}: check the server log`); await browser.close(); process.exit(1); }
if (opt.loader) { await page.waitForTimeout(700); await page.screenshot({ path: `${out}/loader.png`, timeout: 8000 }).catch((e) => console.log("loader shot skipped:", e.message.split("\n")[0])); }
await page.waitForSelector(".loader[data-done]", { state: "attached", timeout: 60000 });
console.log("ready in", Date.now() - t0, "ms");
await page.waitForTimeout(3300);
for (const s of stops) {
  const [id, at = "0"] = s.split(":");
  await page.evaluate(([id, at]) => {
    const el = document.getElementById(id), vh = innerHeight;
    const top = el.getBoundingClientRect().top + scrollY;
    window.scrollTo(0, top + Number(at) * Math.max(el.offsetHeight - vh, vh * 0.6));
    if (window.__world) window.__world.snap = true;
  }, [id, at]);
  await page.waitForTimeout(350);
  await page.evaluate(() => { if (window.__world) window.__world.snap = true; });
  await page.waitForTimeout(Number(opt.wait ?? 1250));
  await page.screenshot({ path: `${out}/${id}_${at}.png` });
}
const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
if (over > 0) note(`horizontal overflow: ${over}px`);
for (const [k, n] of issues) console.log(`x${n} ${k}`);
if (!issues.size) console.log("no console errors, failed requests or overflow");
await browser.close();
