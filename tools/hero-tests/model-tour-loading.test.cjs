// The steering tour's loaded machines in Chrome, on slow and broken networks (wow-20261222): the files a picture shows
// together come on together or not at all, so a loaded chuck never turns in a stand-in's headstock; a visitor who goes to
// Fabrication before they are in waits for them, no more than 4 s, with the page's loading note after 0.3 s; a file that
// fails leaves its machine the plain parts for good; a finish tile that fails costs only that finish its detail; and with
// reduced motion no machine file is fetched until a step that shows a machine is chosen (the finely meshed steering parts,
// steering-parts.glb.gz, still are, as the page settles).
//
//   node --test tools/hero-tests/model-tour-loading.test.cjs
//   (Playwright with Chrome: set PLAYWRIGHT_MODULE to its folder if it is not resolvable as "playwright". Without
//   Playwright it is skipped.)
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const http = require("http");
const path = require("path");

const SITE = path.resolve(__dirname, "../..");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2", ".pdf": "application/pdf" };
const ARGS = ["--ignore-gpu-blocklist", "--enable-gpu-rasterization", "--use-angle=d3d11"];
let chromium = null;
try { ({ chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright")); } catch (e) { /* skipped below */ }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MODELS = /assets\/model-tour\/steering-(?:machines-20261221|process-20261222)\/([^?]+)/;
const DESKTOP = { viewport: { width: 1440, height: 900 } };

function startServer() {
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (p.endsWith("/")) p += "index.html";
    const file = path.join(SITE, p);
    if (!file.startsWith(SITE) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream", "cache-control": "no-cache" });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve({ base: `http://127.0.0.1:${server.address().port}`, close: () => new Promise((r) => server.close(r)) })));
}

// Every frame: which of the lathe's kit parts and which of its stand-ins are drawn, and the loading note.
const WATCH = () => {
  const stands = ["made-lathe-head", "made-lathe-bed", "made-lathe-chuck", "made-lathe-saddle", "made-lathe-tail", "made-lathe-tool"];
  window.__seen = { frames: 0, mixed: [], kit: 0, stand: 0, note: 0, noteText: "", waits: [] };
  const look = () => {
    const r = window.__caseTourRender, s = r?.assetState?.(), seen = window.__seen;
    if (s) {
      const kit = s.parts.filter((part) => part.visible && /^kit-(lathe|chuck)/.test(part.name)).map((part) => part.name), stand = stands.filter((name) => r.partVisible(name));
      seen.frames += 1; if (kit.length) seen.kit += 1; if (stand.length) seen.stand += 1;
      if (kit.length && stand.length) seen.mixed.push([window.__caseTour.getState().t.toFixed(2), kit[0], stand[0]]);
      const note = document.querySelector(".case-tour .tour-wait");
      if (note && !note.hidden) { seen.note += 1; seen.noteText = note.textContent; }
      const now = performance.now();
      if (s.waiting) { if (!seen.from) seen.from = now; seen.to = now; }
    }
    requestAnimationFrame(look);
  };
  requestAnimationFrame(look);
};

test("model tour loading: a machine's files come on together, or it keeps its plain parts", { skip: chromium ? false : "Playwright is not available (set PLAYWRIGHT_MODULE)" }, async (t) => {
  const server = await startServer();
  const browser = await chromium.launch({ channel: "chrome", headless: true, args: ARGS });
  const open = async ({ options = {}, files = async (name, route) => route.continue() } = {}) => {
    const ctx = await browser.newContext({ ...DESKTOP, ...options }), asked = [], errors = [];
    await ctx.route(MODELS, async (route) => { const name = MODELS.exec(route.request().url())[1]; asked.push(name); try { await files(name, route); } catch { /* the page has gone */ } });
    const page = await ctx.newPage();
    page.on("pageerror", (error) => errors.push(String(error)));
    await page.goto(`${server.base}/case-study.html?project=steering`, { waitUntil: "load", timeout: 90000 });
    await page.waitForFunction(() => window.__caseTour?.getState?.().ready, null, { timeout: 60000 });
    await page.evaluate(WATCH);
    return { ctx, page, asked, errors };
  };
  const fabrication = (page) => page.click('.tour-chapter[data-chapter="1"]');
  const settled = (page) => page.waitForFunction(() => { const s = window.__caseTourRender.assetState(), files = Object.values(s.files); return files.length && files.every((x) => x === "ready" || x === "failed") && !s.busy && !s.waiting; }, null, { timeout: 60000 });
  const seen = (page) => page.evaluate(() => window.__seen);
  t.after(async () => { await browser.close(); await server.close(); });

  await t.test("late: Fabrication pressed at once waits with the note, then shows the whole kit and never a mixture", async () => {
    const { ctx, page, errors } = await open({ files: async (name, route) => { if (name === "lathe.glb.gz") await sleep(2200); await route.continue(); } });
    await fabrication(page);
    await sleep(5200);
    const s = await seen(page);
    assert.deepEqual(s.mixed, []); assert.equal(s.stand, 0, "no stand-in was shown"); assert(s.kit > 30, `the kit is on the stage (${JSON.stringify(s)})`);
    assert(s.note > 5 && s.noteText === "Loading the animation…", "the note was up"); assert(s.to - s.from < 4100, `waited ${s.to - s.from} ms`);
    assert.equal(await page.evaluate(() => document.querySelector(".case-tour .tour-wait").hidden), true, "and gone again");
    assert.deepEqual(errors, []); await ctx.close();
  });

  await t.test("later than 4 s: the stand-ins play, all of them, and the kit comes on only when none is on the stage", async () => {
    const { ctx, page } = await open({ files: async (name, route) => { if (name === "lathe-chuck.glb.gz") await sleep(7000); await route.continue(); } });
    await fabrication(page);
    await sleep(6500);
    const s = await seen(page);
    assert.deepEqual(s.mixed, []); assert(s.stand > 30 && s.kit === 0, JSON.stringify(s)); assert(s.to - s.from > 3000 && s.to - s.from < 4300, `waited ${s.to - s.from} ms`);
    await settled(page); await sleep(600);
    assert.deepEqual((await seen(page)).mixed, []);
    assert.equal(await page.evaluate(() => window.__caseTourRender.assetState().live.includes("chuck")), false, "not while its beat is on");
    await page.evaluate(() => { const beat = window.__caseTour.timeline.beats.find((item) => item.id === "made-lathe-cage"); window.__caseTour.seekTime(beat.start + 3); });
    await page.waitForFunction(() => window.__caseTourRender.assetState().live.includes("chuck") && window.__caseTourRender.partVisible("made-cage-head") === false, null, { timeout: 5000 });
    await ctx.close();
  });

  await t.test("missing: one file of a set gone, the lathe keeps its plain parts and the mill has its own kit", async () => {
    const { ctx, page } = await open({ files: async (name, route) => (name === "lathe.glb.gz" ? route.fulfill({ status: 404, body: "" }) : route.continue()) });
    await settled(page); await fabrication(page); await sleep(2500);
    const s = await seen(page);
    assert.deepEqual(s.mixed, []); assert(s.stand > 20 && s.kit === 0, JSON.stringify(s)); assert.equal(s.note, 0);
    const live = await page.evaluate(() => window.__caseTourRender.assetState().live);
    assert(!live.includes("chuck") && !live.includes("tools") && live.includes("mill") && live.includes("millWide") && live.includes("weld"), live.join());
    await ctx.close();
  });

  await t.test("a finish tile that fails: asked for once more, then the kit is shown without that detail", async () => {
    const { ctx, page, asked } = await open({ files: async (name, route) => (name === "ground-n.webp" ? route.fulfill({ status: 404, body: "" }) : route.continue()) });
    await settled(page);
    const state = await page.evaluate(() => window.__caseTourRender.assetState());
    assert.deepEqual(Object.values(state.files).filter((x) => x !== "ready"), []);
    assert.equal(asked.filter((name) => name === "ground-n.webp").length, 2);
    await fabrication(page); await sleep(1800);
    const s = await seen(page); assert(s.kit > 10 && s.stand === 0, JSON.stringify(s)); await ctx.close();
  });

  await t.test("reduced motion: no machine file is fetched until a step that shows a machine is chosen", async () => {
    const { ctx, page, asked } = await open({ options: { reducedMotion: "reduce" } });
    await sleep(1500);
    const machines = () => asked.filter((name) => name !== "steering-parts.glb.gz");
    assert.deepEqual(machines(), []);
    await fabrication(page);
    // (steering-process-20261222: the step's still shows the bar in its chuck and the tool, no longer the lathe's headstock)
    await page.waitForFunction(() => { const s = window.__caseTourRender.assetState(); return s.live.includes("lathe") && s.parts.some((part) => part.visible && part.name.startsWith("kit-chuck")); }, null, { timeout: 20000 });
    assert(machines().length > 0); assert.deepEqual((await seen(page)).mixed, []); await ctx.close();
  });
});
