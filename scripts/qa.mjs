/**
 * Behavioural checks against a running server (production build recommended).
 *   node scripts/qa.mjs [desktop|keyboard|mobile|reduced|static|seo|all] [--base=http://localhost:3000]
 * Each part is independent, so they can run side by side. Exits 1 if anything fails.
 */
import { chromium } from "playwright-core";
const argv = process.argv.slice(2);
const base = argv.find((a) => a.startsWith("--base="))?.slice(7) ?? "http://localhost:3000";
const parts = argv.filter((a) => !a.startsWith("--"));
let failed = 0;
const TOOLS = ["C", "Python", "Java", "JavaScript", "TypeScript", "React", "Next.js", "HTML", "CSS", "FastAPI", "Flask", "Node.js", "LangGraph", "Groq", "OpenAI", "Anthropic", "Gemini", "OpenRouter", "PostgreSQL", "SQLite", "Supabase", "AWS", "Oracle Cloud", "Docker", "GitHub CI/CD", "Power BI", "MS Excel"];
const ok = (part, name, pass, info = "") => { if (!pass) failed++; console.log(`${pass ? "PASS" : "FAIL"}  ${part}: ${name}${info !== "" ? `  (${info})` : ""}`); };

async function open(browser, { size = [1440, 810], touch = false, reduced = false, query = "", grant = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width: size[0], height: size[1] }, hasTouch: touch, isMobile: touch, reducedMotion: reduced ? "reduce" : "no-preference", permissions: grant ? ["clipboard-read", "clipboard-write"] : [] });
  const page = await ctx.newPage(); page.setDefaultTimeout(9000);
  const issues = [];
  page.on("console", (m) => { if (["error", "warning"].includes(m.type())) issues.push(m.text().slice(0, 160)); });
  page.on("pageerror", (e) => issues.push(e.message.slice(0, 160)));
  page.on("response", (r) => { if (r.status() >= 400) issues.push(`${r.status()} ${r.url()}`); });
  await page.goto(`${base}/?inspect=1${query}`);
  await page.waitForSelector(".loader[data-done]", { state: "attached", timeout: 40000 });
  await page.waitForTimeout(reduced || query.includes("static") ? 700 : 2600);
  return { page, issues };
}
/** The section whose stretch of the page contains the viewport centre. */
const here = (page) => page.evaluate(() => [...document.querySelectorAll(".scene")].find((s) => { const r = s.getBoundingClientRect(); return r.top <= innerHeight / 2 && r.bottom > innerHeight / 2; })?.id);
const goTo = async (page, id, at) => { await page.evaluate(([id, at]) => { const e = document.getElementById(id); scrollTo(0, e.getBoundingClientRect().top + scrollY + at * Math.max(e.offsetHeight - innerHeight, innerHeight * 0.6)); if (window.__world) window.__world.snap = true; }, [id, at]); await page.waitForTimeout(900); };

const checks = {
  async desktop(b) {
    const P = "desktop";
    const { page, issues } = await open(b, { grant: true, query: "&tier=low" });
    for (const [label, id] of [["Contact", "contact"], ["About", "about"], ["Work", "work"], ["Experience", "experience"], ["Home", "hero"]]) {
      await page.click(`nav[aria-label=Primary] a:has-text("${label}")`);
      await page.waitForTimeout(2300);
      const at = await here(page), cur = await page.textContent("nav[aria-label=Primary] [aria-current]");
      ok(P, `nav ${label}`, at === id && cur.trim() === label, `at ${at}, active ${cur.trim()}`);
    }
    await page.click("text=Explore my work"); await page.waitForTimeout(2300);
    ok(P, "hero CTA reaches work", (await here(page)) === "work");
    await page.click("#work a:has-text('Multi-Temporal')"); await page.waitForTimeout(2300);
    ok(P, "project index opens its project", (await here(page)) === "work-lulc");
    const links = await page.$$eval("main a[target=_blank]", (as) => as.map((a) => ({ href: a.href, rel: a.rel })));
    ok(P, "external links are https with noreferrer", links.length > 0 && links.every((l) => l.href.startsWith("https://") && l.rel.includes("noreferrer")), `${links.length} links`);
    await goTo(page, "capabilities", 0.2);
    await page.click("button[aria-label^='Level 5']"); await page.waitForTimeout(2200);
    ok(P, "level gauge moves the lift", (await page.textContent("#capabilities .beat[data-state=on] h3")).includes("Cloud"));
    await goTo(page, "toolkit", 0.5); await page.waitForSelector(".eco-tag[data-up=true] >> nth=6");
    ok(P, "gallery shows every technology once", (await page.$$eval(".eco-tag > ul button", (es) => es.map((e) => e.textContent).join())) === TOOLS.join(), `${TOOLS.length} names`);
    await page.hover(".eco-tag button:has-text('LangGraph')"); await page.waitForTimeout(500);
    ok(P, "hovering a name shows its note", (await page.textContent(".eco-say .swap")).startsWith("LangGraph"));
    // Sweep across the gallery until the pointer finds a piece, then step up to it by clicking the model itself
    let hit = 0;
    for (let x = 480; x <= 1300 && !hit; x += 40) { await page.mouse.move(x, 420); await page.waitForTimeout(90); hit = await page.evaluate(() => document.documentElement.hasAttribute("data-key-hover") && !document.querySelector("#toolkit button:hover") ? 1 : 0) && x; }
    ok(P, "the pointer finds a 3D piece", hit > 0, `x ${hit}`);
    await page.mouse.click(hit, 420); await page.waitForTimeout(2200);
    const open3d = await page.textContent(".eco-panel[data-open] h3").catch(() => "");
    ok(P, "clicking it steps up to it", open3d !== "", open3d);
    await page.click(".eco-panel .link:has-text('Next')"); await page.waitForTimeout(1700);
    ok(P, "Next goes to another piece", ![open3d, ""].includes(await page.textContent(".eco-panel h3")));
    await page.click(".eco-back"); await page.waitForTimeout(1800);
    ok(P, "All seven goes back", !(await page.$(".eco-panel[data-open]")) && !(await page.$(".eco-tag[data-dim]")));
    await page.click(".eco-tag button:has-text('FastAPI')"); await page.waitForTimeout(1800);
    ok(P, "clicking a name opens its piece on that tool", (await page.textContent(".eco-panel[data-open] [aria-pressed=true]")) === "FastAPI" && (await page.textContent(".eco-note")).includes("Omnivra"));
    await page.mouse.move(700, 400); await page.mouse.wheel(0, 700); await page.waitForTimeout(2000);
    ok(P, "scrolling on lets go of the piece", !(await page.$(".eco-panel[data-open]")));
    for (const [w, h] of [[1024, 768], [1180, 820], [1280, 720], [1536, 730], [1920, 1080], [2560, 1080]]) {
      await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(700); await goTo(page, "toolkit", 0.5); await page.waitForTimeout(700);
      const bad = await page.evaluate(() => {
        const r = [...document.querySelectorAll(".eco-tag h3 button, .eco-tag > ul button, .eco-head h2, .eco-say p")].map((e) => ({ t: e.textContent.slice(0, 18), r: e.getBoundingClientRect() }));
        const out = r.filter(({ r }) => r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight).map((x) => `${x.t} off screen`);
        r.forEach((a, i) => r.slice(i + 1).forEach((b) => { if (Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left) > 1 && Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top) > 6) out.push(`${a.t} / ${b.t}`); }));
        return out;
      });
      ok(P, `captions clear of each other at ${w}x${h}`, !bad.length, bad.slice(0, 4).join("; "));
    }
    await page.setViewportSize({ width: 1440, height: 810 }); await page.waitForTimeout(500);
    await goTo(page, "research", 0.7);
    await page.focus(".epoch"); await page.keyboard.press("Home"); await page.keyboard.press("ArrowRight"); await page.waitForTimeout(200);
    ok(P, "period slider by keyboard", (await page.getAttribute(".epoch", "aria-valuetext")) === "2000");
    await goTo(page, "contact", 1);
    await page.hover("#contact .cta"); await page.waitForTimeout(200);
    ok(P, "contact hover docks the cube", (await page.evaluate(() => window.__world.dock)) === 1);
    ok(P, "mailto target", (await page.getAttribute("#contact .cta", "href")).startsWith("mailto:prithwirajdas84@gmail.com"));
    await page.click("#contact button"); await page.waitForTimeout(200);
    ok(P, "copy email", (await page.evaluate(() => navigator.clipboard.readText())) === "prithwirajdas84@gmail.com" && (await page.textContent("#contact button")).includes("Address copied"));
    for (const w of [1024, 1280, 1720]) { await page.setViewportSize({ width: w, height: 760 }); await page.waitForTimeout(500); const o = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); ok(P, `no horizontal overflow at ${w}`, o <= 0, o); }
    ok(P, "console clean", !issues.length, issues.slice(0, 3).join(" | "));
  },

  async keyboard(b) {
    const P = "keyboard";
    const { page, issues } = await open(b, { query: "&tier=low" });
    await page.keyboard.press("Tab");
    ok(P, "first stop is the skip link", (await page.evaluate(() => document.activeElement.textContent)) === "Skip to work");
    await page.keyboard.press("Enter"); await page.waitForTimeout(2300);
    ok(P, "skip link lands on work", (await here(page)) === "work" && (await page.evaluate(() => document.activeElement.id)) === "work-title");
    // Walk every stop after it: each must end up on screen inside a visible beat
    const bad = []; let n = 0;
    for (; n < 110; n++) {
      await page.keyboard.press("Tab"); await page.waitForTimeout(90);
      const id = await page.evaluate(() => document.activeElement === document.body ? null : (document.activeElement.textContent || document.activeElement.getAttribute("aria-label") || document.activeElement.tagName).trim().slice(0, 32));
      if (id === null) break;
      let good = false;
      for (let k = 0; k < 24 && !good; k++) {
        good = await page.evaluate(() => { const e = document.activeElement, r = e.getBoundingClientRect(), beat = e.closest(".beat"); return r.width > 0 && r.top >= -2 && r.bottom <= innerHeight + 2 && (!beat || beat.dataset.state === "on"); });
        if (!good) await page.waitForTimeout(100);
      }
      if (!good) bad.push(id);
    }
    ok(P, "every focus stop is brought on screen", !bad.length, `${n} stops${bad.length ? `, off screen: ${bad.join(", ")}` : ""}`);
    const { page: p2 } = await open(b, { query: "&tier=low" });
    await goTo(p2, "toolkit", 0.5); await p2.waitForSelector(".eco-tag[data-up=true] >> nth=6");
    await p2.focus("#eco-tag-server h3 button"); await p2.keyboard.press("Enter"); await p2.waitForTimeout(1900);
    ok(P, "Enter steps up and moves focus to the piece", await p2.evaluate(() => document.activeElement.textContent === "Backend" && !!document.activeElement.closest(".eco-panel")));
    await p2.keyboard.press("Escape"); await p2.waitForTimeout(1200);
    ok(P, "Escape returns focus to its caption", await p2.evaluate(() => !!document.activeElement.closest("#eco-tag-server")));
    ok(P, "console clean", !issues.length, issues.slice(0, 3).join(" | "));
  },

  async mobile(b) {
    const P = "mobile";
    const { page, issues } = await open(b, { size: [390, 844], touch: true });
    await page.tap("button[aria-controls=menu]"); await page.waitForTimeout(900);
    ok(P, "menu opens as a dialog", await page.isVisible("#menu[role=dialog]") && (await page.getAttribute("button[aria-controls=menu]", "aria-expanded")) === "true");
    for (let i = 0; i < 9; i++) await page.keyboard.press("Tab");
    ok(P, "focus stays inside the menu", await page.evaluate(() => !!document.activeElement.closest("#menu") || document.activeElement.getAttribute("aria-controls") === "menu"));
    await page.keyboard.press("Escape"); await page.waitForTimeout(900);
    ok(P, "Escape closes it and returns focus", !(await page.$("#menu")) && (await page.evaluate(() => document.activeElement.getAttribute("aria-controls"))) === "menu");
    await page.tap("button[aria-controls=menu]"); await page.waitForTimeout(900);
    await page.tap("#menu a:has-text('Experience')"); await page.waitForTimeout(2600);
    ok(P, "menu link travels", (await here(page)) === "experience" && !(await page.$("#menu")));
    ok(P, "page scrolls again after the menu", (await page.evaluate(() => document.body.style.overflow)) === "");
    const stop = (i) => goTo(page, "toolkit", (i + 0.5) / 7);
    const names = [];
    for (let i = 0; i < 7; i++) { await stop(i); names.push(...await page.$$eval(".eco-stop[data-state=on] .eco-pick button", (es) => es.filter((e) => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; }).map((e) => e.textContent))); }
    ok(P, "the tour shows every technology, one stop each", names.join() === TOOLS.join(), `${names.length} names`);
    await stop(5); await page.tap(".eco-stop[data-state=on] button:has-text('Docker')"); await page.waitForTimeout(600);
    ok(P, "tapping a name shows its note", (await page.textContent(".eco-stop[data-state=on] .eco-note")).startsWith("Reproducible"));
    await stop(2); await page.waitForTimeout(1200); let hit = "";
    for (let y = 220; y <= 560 && !hit; y += 30) { await page.touchscreen.tap(195, y); await page.waitForTimeout(150); const t = await page.textContent(".eco-stop[data-state=on] [aria-pressed=true]"); if (t !== "FastAPI") hit = t; }
    ok(P, "tapping the model selects a tool", hit !== "", hit);
    const small = await page.$$eval("main a, main button, main input, header button, header a", (es) => es.filter((e) => e.offsetParent && e.getBoundingClientRect().height > 0 && e.getBoundingClientRect().height < 24).map((e) => (e.textContent || e.tagName).slice(0, 24)));
    ok(P, "touch targets are at least 24px tall", !small.length, small.slice(0, 5).join(", "));
    for (const [w, h] of [[360, 640], [390, 844], [430, 932], [768, 1024], [844, 390]]) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(450); const o = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); ok(P, `no horizontal overflow at ${w}x${h}`, o <= 0, o); }
    ok(P, "console clean", !issues.length, issues.slice(0, 3).join(" | "));
  },

  async reduced(b) {
    const P = "reduced motion";
    const { page, issues } = await open(b, { reduced: true, query: "&tier=low" });
    const hidden = await page.$$eval("main h1, main h2, main h3, main p, main li, main dd", (es) => es.filter((e) => { if (!e.offsetParent || e.closest(".sr-only") || !e.textContent.trim()) return false; for (let n = e; n && n.tagName !== "MAIN"; n = n.parentElement) if (+getComputedStyle(n).opacity < 0.3) return true; return false; }).map((e) => e.textContent.slice(0, 30)));
    ok(P, "all copy is visible without animation", !hidden.length, hidden.slice(0, 4).join(", "));
    const clash = await page.evaluate(() => { const bs = [...document.querySelectorAll(".beat")].filter((b) => b.offsetParent && !b.querySelector(".beat") && b.offsetHeight); const hits = []; for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) { if (bs[i].contains(bs[j]) || bs[j].contains(bs[i])) continue; const a = bs[i].getBoundingClientRect(), c = bs[j].getBoundingClientRect(); if (Math.min(a.right, c.right) - Math.max(a.left, c.left) > 8 && Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top) > 8) hits.push(`${bs[i].textContent.slice(0, 24)} / ${bs[j].textContent.slice(0, 24)}`); } return hits; });
    ok(P, "no overlapping copy", !clash.length, clash.join("; "));
    await page.click("nav[aria-label=Primary] a:has-text('Contact')"); await page.waitForTimeout(500);
    ok(P, "nav jumps straight there", (await here(page)) === "contact");
    ok(P, "page is shorter than the animated one", (await page.evaluate(() => document.documentElement.scrollHeight / innerHeight)) < 32, `${(await page.evaluate(() => document.documentElement.scrollHeight / innerHeight)).toFixed(1)} screens`);
    ok(P, "console clean", !issues.length, issues.slice(0, 3).join(" | "));
  },

  async static(b) {
    const P = "no WebGL";
    const { page, issues } = await open(b, { query: "&static=1" });
    ok(P, "stills replace the canvas", !(await page.$("canvas")) && !!(await page.$(".stills img[data-on]")));
    for (const id of ["about", "work-lulc", "metrics", "contact"]) { await goTo(page, id, 0.5); ok(P, `still for ${id} loads`, await page.evaluate(() => { const i = document.querySelector(".stills img[data-on]"); return i.complete && i.naturalWidth > 0; })); }
    await goTo(page, "toolkit", 3.5 / 7); await page.waitForTimeout(700);
    ok(P, "the tour carries its own stills", await page.evaluate(() => { const i = document.querySelector(".eco-stop[data-state=on] img"); return i.offsetParent !== null && i.naturalWidth > 0 && i.currentSrc.includes("eco-mind"); }));
    ok(P, "console clean", !issues.length, issues.slice(0, 3).join(" | "));
    const ctx = await b.newContext({ javaScriptEnabled: false }); const p2 = await ctx.newPage(); await p2.goto(base);
    ok(P, "copy is readable with JavaScript off", await p2.isVisible("h1") && await p2.isVisible("text=Have an idea?") && !(await p2.isVisible(".loader")));
  },

  async seo() {
    const P = "seo";
    const html = await (await fetch(base)).text();
    const has = (r) => r.test(html);
    ok(P, "title", has(/<title>Prithwiraj Das \| AI Full Stack Engineer<\/title>/));
    for (const [n, r] of [["description", /name="description" content="[^"]{70,170}"/], ["canonical", /rel="canonical"/], ["og:image", /property="og:image" content="https?:\/\//], ["og:image:alt", /property="og:image:alt"/], ["twitter:image", /name="twitter:image"/], ["apple icon", /rel="apple-touch-icon"/], ["icon", /rel="icon"/], ["lang", /<html lang="en"/]]) ok(P, n, has(r));
    ok(P, "one h1", (html.match(/<h1/g) ?? []).length === 1);
    const levels = [...html.matchAll(/<h([1-6])/g)].map((m) => +m[1]);
    ok(P, "heading levels never skip", levels.every((l, i) => i === 0 || l <= levels[i - 1] + 1), levels.join(""));
    const ld = JSON.parse(html.match(/application\/ld\+json">(.*?)<\/script>/s)[1]);
    ok(P, "structured data parses", ld["@graph"].some((g) => g["@type"] === "Person"), `${ld["@graph"].length} nodes`);
    ok(P, "every image has alt", (html.match(/<img(?![^>]*\balt=)/g) ?? []).length === 0);
    const prof = await (await fetch(base + "/profile")).text(), pg = JSON.parse(prof.match(/application\/ld\+json">(.*?)<\/script>/s)[1])["@graph"];
    const text = prof.replace(/<script.*?<\/script>/gs, "").replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&#x27;/g, "'").replace(/\s+/g, " ");
    const faq = pg.find((g) => g["@type"] === "FAQPage").mainEntity;
    ok(P, "every structured question is on the page", faq.length > 5 && faq.every((f) => text.includes(f.name)), `${faq.length} questions`);
    ok(P, "home and profile each name their own canonical", /rel="canonical" href="[^"]*\/profile"/.test(prof) && /rel="canonical" href="https?:\/\/[^/"]+\/?"/.test(html));
    ok(P, "profile has one h1, a social image and no canvas", (prof.match(/<h1/g) ?? []).length === 1 && /property="og:image" content="https?:/.test(prof) && !prof.includes("<canvas"));
    const ids = new Set(pg.concat(ld["@graph"]).map((g) => g["@id"]).filter(Boolean)), refs = [...JSON.stringify([ld, pg]).matchAll(/\{"@id":"([^"]+)"\}/g)].map((m) => m[1]);
    ok(P, "structured data links resolve", refs.every((r) => ids.has(r)), `${refs.length} links`);
    const txt = await (await fetch(base + "/llms.txt")).text();
    ok(P, "llms.txt is a summary with links", txt.startsWith("# Prithwiraj Das") && txt.includes("](https://"), `${txt.length} characters`);
    const map = await (await fetch(base + "/sitemap.xml")).text(), pics = [...map.matchAll(/<image:loc>[^<]*?(\/stills[^<]+)/g)].map((m) => m[1]);
    ok(P, "sitemap lists both pages, and its pictures exist", (map.match(/<url>/g) ?? []).length === 2 && pics.length > 0 && (await Promise.all(pics.map((u) => fetch(base + u)))).every((r) => r.ok), `${pics.length} pictures`);
    for (const u of ["/robots.txt", "/sitemap.xml", "/icon.svg", "/profile", "/llms.txt"]) { const r = await fetch(base + u); ok(P, u, r.ok, r.headers.get("content-type")); }
    const og = html.match(/property="og:image" content="([^"]+)"/)?.[1];
    if (og) { const r = await fetch(base + new URL(og).pathname); ok(P, "og:image is served", r.ok, `${Math.round((await r.arrayBuffer()).byteLength / 1024)} KB`); }
    const h = (await fetch(base)).headers;
    ok(P, "security headers", !!h.get("x-content-type-options") && !!h.get("referrer-policy"));
    const nf = await fetch(base + "/nope"); ok(P, "404 status", nf.status === 404);
  },
};
const run = !parts.length || parts.includes("all") ? Object.keys(checks) : parts;
const browser = run.some((r) => r !== "seo") ? await chromium.launch({ channel: "chrome", headless: true, args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] }) : null;
for (const r of run) { try { await checks[r](browser); } catch (e) { ok(r, "ran to the end", false, e.message.split("\n")[0]); } }
await browser?.close();
process.exit(failed ? 1 : 0);
