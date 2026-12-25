// sharp-20261214 in Chrome: the live detail stages that are not a model tour draw at the screen's density
// (project-stage-density-20261214.js: phones up to 2 device px per CSS px, DPR 1 desktops 2x), the tours keep
// tourPixelRatio, a stage whose frames keep arriving late steps back once to the old caps, and the cover's
// sizes pick a file at least as wide as the screen pixels it is drawn on (one cover URL per load). The
// room test tools/room-tests/stage-density.test.mjs checks the rule and the wiring without a browser.
//
//   node --test tools/hero-tests/stage-density.test.cjs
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
  1440: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  390: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
};
// Every animation frame arrives 70 ms late: what a fill-bound GPU does to the page.
const LATE_FRAMES = "(() => { const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (cb) => raf(() => setTimeout(() => cb(performance.now()), 70)); })();";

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

const stage = (page) => page.evaluate(() => {
  const canvas = document.querySelector("#case-3d-canvas"), img = document.querySelector(".case-animation-host .card-media > img");
  const box = canvas?.getBoundingClientRect();
  return {
    status: document.querySelector(".case-animation-host .card-media")?.dataset.status || null,
    ratio: canvas ? canvas.width / box.width : null, backing: canvas ? [canvas.width, canvas.height] : null,
    density: canvas?.dataset.density || null, watch: canvas?.densityWatch?.stats?.() || null,
    cover: img ? Number(/-wide-(\d+)\.webp/.exec(img.currentSrc)?.[1] || 0) : null,
  };
});

test("live detail stages: screen density, tours unchanged, one step down, cover sizes", { skip: chromium ? false : "Playwright is not available (set PLAYWRIGHT_MODULE)" }, async (t) => {
  const server = await startServer();
  const browser = await chromium.launch({ channel: "chrome", headless: true, args: ARGS });
  const open = async (size, url, init = null) => {
    const ctx = await browser.newContext(SIZES[size]);
    if (init) await ctx.addInitScript(init);
    const page = await ctx.newPage(); const errors = [], covers = new Set();
    page.on("pageerror", (e) => errors.push(String(e))); page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    page.on("request", (r) => { const m = /\/assets\/editorial\/.*-wide-\d+\.webp/.exec(r.url()); if (m) covers.add(m[0]); });
    await page.goto(`${server.base}/${url}`, { waitUntil: "load" });
    // The story is below the first screen on phones: bring the stage on screen (a tour is the first screen).
    await page.evaluate(() => { const story = document.querySelector(".case-motion-story"); if (story) scrollTo({ top: story.getBoundingClientRect().top + scrollY, behavior: "instant" }); });
    await page.waitForFunction(() => document.querySelector(".case-animation-host .card-media")?.dataset.status === "ready", null, { timeout: 40000 });
    return { ctx, page, errors, covers };
  };
  // Scroll through the first part of the story: every step poses the model and draws a frame.
  const scrub = async (page, steps = 70) => { for (let i = 0; i < steps; i++) { await page.mouse.wheel(0, 24); await page.waitForTimeout(40); } };
  try {
    await t.test("aura project-3d.html ?story=classic (its page has a tour) at 390 DPR 3: 2 device px per CSS px, the 1800w cover", async () => {
      const { ctx, page, errors, covers } = await open(390, "project-3d.html?project=aura&story=classic");
      const s = await stage(page);
      assert.ok(Math.abs(s.ratio - 2) < 0.01, JSON.stringify(s));
      assert.equal(s.density, "screen");
      assert.equal(s.cover, 1800, JSON.stringify(s));
      assert.equal(covers.size, 1, [...covers].join());
      assert.deepEqual(errors, []);
      await ctx.close();
    });
    await t.test("aura project-3d.html ?story=classic (its page has a tour) at 1440 DPR 1: 2x supersampling, the 1200w cover, no step down on this GPU", async () => {
      const { ctx, page, errors, covers } = await open(1440, "project-3d.html?project=aura&story=classic");
      await page.mouse.move(700, 450);
      await scrub(page);
      const s = await stage(page);
      assert.ok(Math.abs(s.ratio - 2) < 0.01, JSON.stringify(s));
      assert.equal(s.density, "screen", JSON.stringify(s));
      assert.ok(s.watch.samples >= 10 && !s.watch.tripped && s.watch.medianMs < 50, JSON.stringify(s.watch));
      assert.equal(s.cover, 1200, JSON.stringify(s));
      assert.equal(covers.size, 1, [...covers].join());
      assert.deepEqual(errors, []);
      await ctx.close();
    });
    await t.test("frames 70 ms late: the stage steps back once to the old caps (1x at DPR 1)", async () => {
      const { ctx, page, errors } = await open(1440, "project-3d.html?project=aura&story=classic", LATE_FRAMES);
      await page.mouse.move(700, 450);
      for (let round = 0; round < 6; round++) {
        if ((await stage(page)).density === "stepped") break;
        await scrub(page, 40);
      }
      await page.waitForTimeout(500);
      const s = await stage(page);
      assert.equal(s.density, "stepped", JSON.stringify(s));
      assert.ok(Math.abs(s.ratio - 1) < 0.01, JSON.stringify(s));
      assert.ok(s.watch.tripped && s.watch.medianMs > 50, JSON.stringify(s.watch));
      assert.deepEqual(errors, []);
      await ctx.close();
    });
    await t.test("the steering tour keeps tourPixelRatio (3 at 390 DPR 3) and its own cover sizes (1800w)", async () => {
      const { ctx, page, errors, covers } = await open(390, "project-3d.html?project=steering");
      const s = await stage(page);
      assert.ok(Math.abs(s.ratio - 3) < 0.01, JSON.stringify(s));
      assert.equal(s.density, null, "a tour stage has no stage-density state");
      assert.equal(s.cover, 1800);
      assert.equal(covers.size, 1, [...covers].join());
      assert.deepEqual(errors, []);
      await ctx.close();
    });
    await t.test("steering ?story=classic on case-study.html at 1440 DPR 1: a non-tour live stage, 2x", async () => {
      const { ctx, page, errors } = await open(1440, "case-study.html?project=steering&story=classic");
      const s = await stage(page);
      assert.ok(Math.abs(s.ratio - 2) < 0.01, JSON.stringify(s));
      assert.equal(s.density, "screen");
      assert.deepEqual(errors, []);
      await ctx.close();
    });
  } finally {
    await browser.close();
    await server.close();
  }
});
