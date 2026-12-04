// The three facts on a model-tour page, in Chrome (both tour projects, both detail pages): the tour's first
// screen holds the title and the stage, which plays; the facts (My role / Result / Status) start just
// below the fold as their own block after the tour section, in larger type (body 18-20 px on desktop,
// 17 px on phones; labels 13 / 12 px), overlapping nothing and with no horizontal overflow. Without WebGL
// they follow the cover and the steps as text. ?story=classic keeps them in the hero (the room test
// tools/room-tests/tour-facts.test.mjs checks the source and the sizing).
//
//   node --test tools/hero-tests/tour-facts.test.cjs
//   (Playwright with Chrome: set PLAYWRIGHT_MODULE; without it the test is skipped. About a minute.)
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const http = require("http");
const path = require("path");

const SITE = path.resolve(__dirname, "../..");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2", ".jpg": "image/jpeg", ".gz": "application/gzip", ".pdf": "application/pdf" };
const ARGS = ["--ignore-gpu-blocklist", "--enable-gpu-rasterization", "--use-angle=d3d11"];
let chromium = null;
try { ({ chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright")); } catch (e) { /* skipped below */ }
const SIZES = {
  2000: { viewport: { width: 2000, height: 1100 } },
  1440: { viewport: { width: 1440, height: 900 } },
  390: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
};

function startServer() {
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (p.endsWith("/")) p += "index.html";
    const file = path.join(SITE, p);
    if (!file.startsWith(SITE) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream", "cache-control": "no-cache" });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve({
    base: `http://127.0.0.1:${server.address().port}`, close: () => new Promise((r) => server.close(r)) })));
}

const measure = (page) => page.evaluate(() => {
  const facts = document.querySelector(".case-summary"), tour = document.querySelector(".case-tour");
  const box = (n) => n && n.getBoundingClientRect();
  const f = box(facts);
  const overlaps = [".case-tour", ".hero-deck p", ".case-reading-actions", "#case-title", ".hero-deck h2"].filter((s) => {
    const n = document.querySelector(s); if (!n) return false; const b = n.getBoundingClientRect();
    return Math.min(f.right, b.right) - Math.max(f.left, b.left) > 0.5 && Math.min(f.bottom, b.bottom) - Math.max(f.top, b.top) > 0.5; });
  return {
    block: facts.classList.contains("case-tour-facts"), parent: facts.parentElement.className, label: facts.getAttribute("aria-label"),
    afterTour: Boolean(tour && tour.compareDocumentPosition(facts) & Node.DOCUMENT_POSITION_FOLLOWING),
    beforeBrief: Boolean(facts.compareDocumentPosition(document.querySelector("#brief, .chapter")) & Node.DOCUMENT_POSITION_FOLLOWING),
    labels: [...facts.querySelectorAll("dt")].map((n) => n.textContent),
    dt: Math.min(...[...facts.querySelectorAll("dt")].map((n) => parseFloat(getComputedStyle(n).fontSize))),
    dd: Math.min(...[...facts.querySelectorAll("dd")].map((n) => parseFloat(getComputedStyle(n).fontSize))),
    factsTop: f.top + scrollY, tourBottom: tour ? tour.getBoundingClientRect().bottom + scrollY : null, innerHeight, overlaps,
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    state: document.querySelector(".case-tour")?.dataset.tourState || null,
  };
});

test("model-tour pages: the facts follow the first screen, in larger type", { skip: chromium ? false : "Playwright is not available (set PLAYWRIGHT_MODULE)" }, async (t) => {
  const server = await startServer();
  const browser = await chromium.launch({ channel: "chrome", headless: true, args: ARGS });
  const open = async (b, size, url) => {
    const ctx = await b.newContext(SIZES[size]);
    const page = await ctx.newPage(); const errors = [];
    page.on("pageerror", (e) => errors.push(String(e))); page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    await page.goto(`${server.base}/${url}`, { waitUntil: "load" });
    return { ctx, page, errors };
  };
  try {
    for (const [key, page, size] of [["steering", "case-study", 1440], ["steering", "project-3d", 390], ["vineRobot", "case-study", 390], ["vineRobot", "project-3d", 1440], ["steering", "case-study", 2000]]) {
      await t.test(`${key} ${page}.html at ${size}`, async () => {
        const { ctx, page: p, errors } = await open(browser, size, `${page}.html?project=${key}`);
        await p.waitForFunction(() => window.__caseTour?.getState?.().playing && window.__caseTour.getState().t > 0.2, null, { timeout: 40000 });
        const m = await measure(p);
        assert.ok(m.block && /case-tour-first/.test(m.parent) && m.afterTour && m.beforeBrief, JSON.stringify(m));
        assert.equal(m.label, "Case study in 30 seconds");
        assert.deepEqual(m.labels, ["My role", "Result", "Status"]);
        assert.ok(m.tourBottom <= m.innerHeight && m.factsTop >= m.innerHeight - 1, `first screen ${JSON.stringify(m)}`);
        assert.ok(m.dt >= 12 && m.dd >= (size < 700 ? 16 : 18) && m.dd <= 20, `sizes ${m.dt} / ${m.dd}`);
        assert.deepEqual(m.overlaps, []); assert.ok(m.overflow <= 0, `overflow ${m.overflow}`);
        assert.deepEqual(errors, []);
        await ctx.close();
      });
    }
    await t.test("?story=classic keeps the facts in the hero", async () => {
      const { ctx, page, errors } = await open(browser, 1440, "case-study.html?project=vineRobot&story=classic");
      await page.waitForTimeout(1500);
      const m = await page.evaluate(() => ({ tourFacts: document.querySelectorAll(".case-tour-facts").length, hero: document.querySelectorAll(".case-hero > .case-summary").length, dd: parseFloat(getComputedStyle(document.querySelector(".case-summary dd")).fontSize) }));
      assert.deepEqual(m, { tourFacts: 0, hero: 1, dd: 16 });
      assert.deepEqual(errors, []);
      await ctx.close();
    });
    await t.test("without WebGL: the cover and the steps as text, then the facts", async () => {
      const plain = await chromium.launch({ channel: "chrome", headless: true, args: [...ARGS, "--disable-webgl", "--disable-webgl2"] });
      try {
        for (const size of [1440, 390]) {
          const { ctx, page, errors } = await open(plain, size, "case-study.html?project=steering");
          await page.waitForFunction(() => document.querySelector(".case-tour")?.dataset.tourState === "static", null, { timeout: 20000 });
          const m = await measure(page);
          const beats = await page.evaluate(() => { const b = document.querySelector(".tour-beats"); return { n: b.children.length, bottom: b.getBoundingClientRect().bottom + scrollY, shown: getComputedStyle(b).position === "static" }; });
          assert.ok(beats.shown && beats.n > 0 && m.factsTop >= beats.bottom, JSON.stringify({ beats, m }));
          assert.ok(m.block && m.dt >= 12 && m.dd >= 16); assert.deepEqual(m.overlaps, []); assert.ok(m.overflow <= 0);
          assert.deepEqual(errors, []);
          await ctx.close();
        }
      } finally { await plain.close(); }
    });
  } finally {
    await browser.close();
    await server.close();
  }
});
