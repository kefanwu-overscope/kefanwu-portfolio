// The shared tour engine's wait for a required source motion (project-model-tour-20261221.js), in Chrome.
// No shipped tour needs its source motion now (vineRobot v2 poses the model itself: sourceMotion false),
// but the engine keeps the path, so it is exercised here on a test-only variant: the vine module is served
// patched by Playwright's route() in this test's own browser context only (sourceMotion true, a required
// motion on its 'grow' channel); nothing on the site changes. The motion 9 s late (1440) and 40 s late
// (390): the clock waits at 0 until it is in, then runs from 0 and the motion is sought through the beat;
// the motion request fails: the cover and the nine steps as text, no tour; a model Retry after the motion
// was in: the new renderer waits again for its own motion (the per-renderer reset on disconnect).
// (fix2 2026-12-05: restores the three motion-gating tests the vine v2 candidate dropped, and adds the reset.)
//
//   node --test tools/hero-tests/model-tour-motion-gate.test.cjs
//   (Playwright with Chrome: set PLAYWRIGHT_MODULE to its folder if it is not resolvable as "playwright";
//   MODEL_TOUR_PORT chooses the local server's port (default: any free port). Without Playwright it is
//   skipped. About 2 minutes: a 40 s late motion.)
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
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const DESKTOP = { viewport: { width: 1440, height: 900 } };
const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true };
const URL_CS = "case-study.html?project=vineRobot";
const MODULE = /project-model-tour-vineRobot-20261221\.js(\?|$)/;
const MOTION = /assets\/studio-motion\/vineRobot\/motion\.[0-9a-f]+\.bin\.gz/;
// The test-only variant: the shipped module with its source motion required (its 'grow' channel seeks it).
const SHIPPED = "sourceMotion: false,";
const NEEDS = "sourceMotion: true, motion: Object.freeze({ channel: 'grow', required: true }),";

function startServer() {
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (p.endsWith("/")) p += "index.html";
    const file = path.join(SITE, p);
    if (!file.startsWith(SITE) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream", "cache-control": "no-cache" });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(Number(process.env.MODEL_TOUR_PORT || 0), "127.0.0.1", () => resolve({
    base: `http://127.0.0.1:${server.address().port}`, close: () => new Promise((r) => server.close(r)) })));
}
const until = (page, fn, timeout = 30000) => page.waitForFunction(fn, null, { timeout });

test("model tour engine: a tour that needs its source motion", { skip: chromium ? false : "Playwright is not available (set PLAYWRIGHT_MODULE)" }, async (t) => {
  const server = await startServer();
  const browser = await chromium.launch({ channel: "chrome", headless: true, args: ARGS });
  // A context with the patched module (and, optionally, a motion route).
  const open = async (options, { motion } = {}) => {
    const ctx = await browser.newContext(options);
    let patched = 0;
    await ctx.route(MODULE, async (route) => {
      const response = await route.fetch();
      const text = await response.text();
      if (text.split(SHIPPED).length !== 2) throw new Error("the motion patch does not apply: the vine module no longer says 'sourceMotion: false,' once");
      patched++;
      await route.fulfill({ response, body: text.replace(SHIPPED, NEEDS) });
    });
    if (motion) await ctx.route(MOTION, motion);
    const page = await ctx.newPage();
    const errors = [], requests = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    page.on("request", (r) => requests.push(r.url()));
    await page.goto(`${server.base}/${URL_CS}`, { waitUntil: "load" });
    return { ctx, page, errors, requests, patched: () => patched };
  };
  try {
    for (const [options, size, delay] of [[DESKTOP, 1440, 9000], [PHONE, 390, 40000]]) {
      await t.test(`${size}: the motion ${delay / 1000} s late: the clock waits at 0 until it is in, then runs from 0 and seeks the motion through the beat`, async () => {
        let requested = 0;
        const { ctx, page, errors, patched } = await open(options, { motion: async (r) => { requested = Date.now(); await sleep(delay); await r.continue(); } });
        await until(page, () => window.__caseTourRender?.motionState && document.querySelector(".tour-stage .card-media")?.dataset.status === "ready", 40000);
        assert.ok(patched() >= 1, "the test variant is in use");
        assert.equal(await page.evaluate(() => window.__caseTourRender.motionState().channel), "grow");
        // Until the motion is in: never ready, never playing, t 0, the controls disabled, the motion not sought.
        const waits = [];
        for (;;) {
          const w = await page.evaluate(() => { const n = document.querySelector(".tour-wait");
            return { s: window.__caseTour.getState(), m: window.__caseTourRender.motionState(), state: document.querySelector(".case-tour").dataset.tourState,
              disabled: [...document.querySelectorAll(".tour-toggle, .tour-segment, .tour-step, .tour-current, .tour-list-item")].every((b) => b.disabled), note: n && { hidden: n.hidden, text: n.textContent, role: n.getAttribute("role"), live: n.getAttribute("aria-live") } }; });
          if (w.m.ready) break;
          waits.push(w);
          assert.ok(!w.s.ready && !w.s.playing && w.s.t === 0 && w.s.motion === "waiting" && w.state === "waiting" && w.disabled && !(w.m.progress > 0), `waiting: ${JSON.stringify(w)}`);
          assert.ok(!requested || Date.now() - requested < delay + 20000, "the motion arrives");
          await sleep(100);
        }
        assert.ok(requested && Date.now() - requested >= delay - 50, `the motion arrived after its delay (${Date.now() - requested} ms)`);
        // The model is shown well before the motion on this route, so the wait is seen (a floor, not a timing).
        assert.ok(waits.length >= 3, `it waited (${waits.length} samples)`);
        // While it waited the stage said so (a status line), and the line is gone once the motion is in.
        assert.ok(waits.some((w) => w.note && !w.note.hidden && w.note.text === "Loading the animation…" && w.note.role === "status" && w.note.live === "polite"), `the waiting line (${JSON.stringify(waits.at(-1).note)})`);
        await page.waitForFunction(() => document.querySelector(".tour-wait")?.hidden === true, null, { timeout: 5000 });
        // From here the clock runs from 0, and the motion is sought through the middle of the first beat's growth.
        const growth = [];
        for (;;) {
          const g = await page.evaluate(() => ({ t: window.__caseTour.getState().t, p: window.__caseTourRender.motionState().progress }));
          growth.push(g);
          if (g.t > 5.2) break;
          await sleep(40);
        }
        assert.ok(growth[0].t < 1 && growth.filter((g) => g.t < 2.6).every((g) => g.p === 0 || Number.isNaN(g.p)), `starts at t 0 (${JSON.stringify(growth.slice(0, 3))})`);
        assert.ok(growth.some((g) => g.p > 0.05 && g.p < 0.95), `the motion passes through the middle (${JSON.stringify(growth.filter((g) => g.t > 2.5 && g.t < 5.2))})`);
        assert.equal(growth.at(-1).p, 1, "at its end by the first beat's hold");
        assert.deepEqual(errors, []);
        await ctx.close();
      });
    }

    await t.test("the motion request fails: the cover and the nine steps as text, no tour, no error but the failed request", async () => {
      for (const [options, size] of [[DESKTOP, 1440], [PHONE, 390]]) {
        const { ctx, page, errors, requests } = await open(options, { motion: (r) => r.abort() });
        await until(page, () => document.querySelector(".case-tour")?.dataset.tourState === "static", 40000);
        await sleep(1200);
        const s = await page.evaluate(() => { const section = document.querySelector(".case-tour"), cover = document.querySelector(".tour-stage .card-media > img"), canvas = document.querySelector("#case-3d-canvas");
          let lost = null; try { const gl = canvas?.getContext("webgl2"); lost = gl ? gl.isContextLost() : "no-context"; } catch (e) { lost = "error"; }
          return { failure: section.dataset.tourFailure, state: window.__caseTour.getState(), instructions: document.querySelector("#tour-instructions").textContent,
            shown: [...document.querySelectorAll(".tour-beats li")].filter((li) => li.getBoundingClientRect().height > 0).length,
            cover: getComputedStyle(cover).opacity, canvas: canvas ? getComputedStyle(canvas).visibility : "gone", lost, busy: document.querySelector(".tour-stage .card-media").getAttribute("aria-busy"),
            controls: getComputedStyle(document.querySelector(".tour-controls")).display, caption: getComputedStyle(document.querySelector(".tour-caption")).display }; });
        assert.deepEqual({ failure: s.failure, ready: s.state.ready, playing: s.state.playing, t: s.state.t, motion: s.state.motion, instructions: s.instructions, shown: s.shown, cover: s.cover, canvas: s.canvas, lost: s.lost, busy: s.busy, controls: s.controls, caption: s.caption },
          { failure: "motion", ready: false, playing: false, t: 0, motion: "failed", instructions: "The nine steps of the vine robot model are listed below.", shown: 9, cover: "1", canvas: "hidden", lost: true, busy: "false", controls: "none", caption: "none" }, `${size}`);
        // Not loaded again: one motion request, aborted.
        assert.equal(requests.filter((u) => MOTION.test(u)).length, 1, `${size}: one motion request`);
        assert.deepEqual(errors.filter((e) => !/Failed to load resource/.test(e)), [], `${size}: no error but the failed request`);
        assert.ok(errors.length <= 1, `${size}: ${JSON.stringify(errors)}`);
        await ctx.close();
      }
    });

    await t.test("a model Retry after the motion was in: the new renderer waits for its own motion, then the tour goes on", async () => {
      let count = 0, release = null;
      const held = new Promise((r) => { release = r; });
      const { ctx, page, errors, requests } = await open(DESKTOP, { motion: async (r) => { count++; if (count === 2) await held; await r.continue(); } });
      await until(page, () => window.__caseTour?.getState().ready && window.__caseTour.getState().playing && window.__caseTour.getState().t > 1, 40000);
      // The page's own model Retry (its button shows after a model error): a new inspector and renderer.
      await page.evaluate(() => document.querySelector("#case-3d-retry").click());
      await until(page, () => !window.__caseTour.getState().ready, 10000);
      for (let k = 0; k < 80 && count < 2; k++) await sleep(250);
      assert.equal(count, 2, "the new renderer asks for its own motion");
      const a = await page.evaluate(() => ({ s: window.__caseTour.getState(), state: document.querySelector(".case-tour").dataset.tourState }));
      await sleep(1500);
      const b = await page.evaluate(() => ({ s: window.__caseTour.getState(), state: document.querySelector(".case-tour").dataset.tourState, status: document.querySelector(".tour-stage .card-media").dataset.status }));
      assert.deepEqual([a.s.ready, a.s.playing, a.s.motion, a.state], [false, false, "waiting", "waiting"], `after the Retry: ${JSON.stringify(a)}`);
      assert.equal(b.s.t, a.s.t, "no clock while the new motion is out");
      assert.equal(b.s.motion, "waiting");
      release();
      await until(page, () => window.__caseTour?.getState().ready && window.__caseTour.getState().playing, 30000);
      const c = await page.evaluate(() => window.__caseTour.getState());
      assert.equal(c.motion, "in");
      assert.ok(c.t >= a.s.t, "the tour goes on from where it was");
      assert.equal(requests.filter((u) => MOTION.test(u)).length, 2);
      assert.deepEqual(errors, []);
      await ctx.close();
    });
  } finally {
    await browser.close();
    await server.close();
  }
});
