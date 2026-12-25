/**
 * Renders everything that has to be a flat picture from the live scene:
 *   public/stills/<section>.webp   frames for browsers without WebGL and for reduced data
 *   public/stills/eco-<piece>.webp each toolkit installation, close up
 *   src/app/opengraph-image.jpg    1200x630 social card (copied to twitter-image.jpg)
 *   src/app/apple-icon.png         180x180
 * Needs a running server and a GPU:  node scripts/stills.mjs [--base=http://localhost:3000] [--only=og,icon,stills,eco]
 */
import { readFileSync } from "node:fs";
import { copyFile, stat, writeFile } from "node:fs/promises";
import { chromium } from "playwright-core";
import sharp from "sharp";
const opt = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, "").split("=")));
const base = opt.base ?? "http://localhost:3000";
const only = (opt.only ?? "og,icon,stills,eco").split(",");
/** Where each section looks its best. */
const AT = { hero: 0, about: 0.62, capabilities: 0.332, work: 0.7, "work-omnivra": 0.4, "work-humanizer": 0.82, "work-lulc": 0.8, "work-nas": 0.5, experience: 0.42, metrics: 0.3, research: 0.85, education: 0.6, contact: 0.95 };
const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const open = async (width, height, scale = 1) => {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale });
  await page.goto(`${base}/?inspect=1&tier=high`);
  await page.waitForSelector(".loader[data-done]", { state: "attached", timeout: 40000 });
  await page.waitForTimeout(3300);
  return page;
};

const BARE = "main,header,.cursor,.anchors,.veil,.loader{visibility:hidden!important}main *{visibility:hidden!important}";
const PIECES = ["code", "interface", "server", "mind", "archive", "cloud", "ledger"];
const save = async (page, name, fix = (s) => s) => {
  const out = `public/stills/${name}.webp`;
  await fix(sharp(await page.screenshot())).webp({ quality: 78, effort: 6 }).toFile(out);
  console.log(out, `${Math.round((await stat(out)).size / 1024)} KB`);
};
const travel = async (page, id, at) => {
  for (const wait of [500, 1500]) { // twice: the first visit mounts the station, the second snaps to it
    await page.evaluate(([id, at]) => { const e = document.getElementById(id); scrollTo(0, e.getBoundingClientRect().top + scrollY + at * Math.max(e.offsetHeight - innerHeight, innerHeight * 0.6)); window.__world.snap = true; }, [id, at]);
    await page.waitForTimeout(wait);
  }
};

if (only.includes("eco")) await Promise.all([
  // Wide: step up to each piece. The gallery itself, cropped to a band, heads the printed page on phones
  (async () => {
    const page = await open(1600, 900, 1.5); await page.addStyleTag({ content: BARE });
    await travel(page, "toolkit", 0.5); await page.waitForTimeout(2500);
    await save(page, "toolkit");
    await save(page, "toolkit-tall", (s) => s.extract({ left: 0, top: 130, width: 2400, height: 1130 }).resize(1600));
    for (const [i, id] of PIECES.entries()) { await page.evaluate((i) => window.__step(i), i); await page.waitForTimeout(2700); await save(page, `eco-${id}`, (s) => s.resize(1800)); }
    await page.close();
  })(),
  // Tall: the stops of the tour
  (async () => {
    const page = await open(430, 932, 2); await page.addStyleTag({ content: BARE });
    for (const [i, id] of PIECES.entries()) { await travel(page, "toolkit", (i + 0.55) / PIECES.length); await page.waitForTimeout(1500); await save(page, `eco-${id}-tall`); }
    await page.close();
  })(),
]);
if (only.includes("stills")) {
  // Both shapes at once, each in its own window
  await Promise.all([[1600, 900, 1.5, ""], [430, 932, 2, "-tall"]].map(async ([w, h, scale, suffix]) => {
  const page = await open(w, h, scale);
  await page.addStyleTag({ content: BARE });
  for (const [id, at] of Object.entries(AT)) {
    await travel(page, id, at);
    await save(page, `${id}${suffix}`);
  }
  await page.close();
  }));
}
if (only.includes("og")) {
  const page = await open(1200, 630, 1);
  await page.addStyleTag({ content: "main,main *,header,.cursor,.anchors,.veil,.loader{visibility:hidden!important}.og{position:fixed;inset:0;z-index:99;color:#efe8da;padding:0 56px 50px;display:flex;flex-direction:column;justify-content:flex-end;background:linear-gradient(80deg,rgb(8 9 10/.86) 12%,rgb(8 9 10/.35) 46%,transparent 64%)}" });
  await page.evaluate(() => {
    Object.assign(window.__world.rig, { x: -1.4, y: 3.2, z: 27, tx: 0, ty: 4.3, tz: 0, sx: 0.44, sy: 0.02 }); window.__world.snap = true;
    const d = document.createElement("div"); d.className = "og";
    d.innerHTML = '<p class="t-serif" style="font-size:38px;margin-bottom:18px">AI Full Stack Engineer</p><p style="font-family:var(--font-display);font-weight:500;font-size:112px;line-height:.88;letter-spacing:-.05em">Prithwiraj<br>Das</p>';
    document.body.append(d);
  });
  await page.waitForTimeout(1500);
  await sharp(await page.screenshot()).jpeg({ quality: 88, mozjpeg: true }).toFile("src/app/opengraph-image.jpg");
  await copyFile("src/app/opengraph-image.jpg", "src/app/twitter-image.jpg");
  const alt = "A mechanical iris opening onto warm light, beside the name Prithwiraj Das, AI Full Stack Engineer";
  await writeFile("src/app/opengraph-image.alt.txt", alt); await writeFile("src/app/twitter-image.alt.txt", alt);
  console.log("social card", `${Math.round((await stat("src/app/opengraph-image.jpg")).size / 1024)} KB`);
  await page.close();
}
if (only.includes("icon")) {
  await sharp(readFileSync("src/app/icon.svg"), { density: 600 }).resize(180, 180).flatten({ background: "#08090a" }).png({ compressionLevel: 9 }).toFile("src/app/apple-icon.png");
  console.log("apple icon done");
}
await browser.close();
