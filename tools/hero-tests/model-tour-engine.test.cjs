// The tour engine's opt-in features of 2026-12-21 in Chrome: a beat's own camera path, drift and lens, the softbox light,
// explode groups and a tour's own models (project-model-tour-20261221.js, -render-20261221.js,
// -assets-20261221.js; the numbers are tools/room-tests/model-tour-engine.test.mjs). They are exercised on a test-only
// variant of the steering tour, served by Playwright's route() in this test's own browser contexts; nothing on the site
// changes. Checked: any order of seeks gives the same picture; the tour's models are asked for only once it plays, and a
// file that fails leaves its beat the parts it had; a lit beat gives the page its own light back; the background stays
// white; and a pose is the same after the models arrive.
//
//   node --test tools/hero-tests/model-tour-engine.test.cjs
//   (Playwright with Chrome: set PLAYWRIGHT_MODULE to its folder if it is not resolvable as "playwright";
//   MODEL_TOUR_PORT chooses the local server's port (default: any free port). Without Playwright it is skipped.)
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const http = require("http");
const path = require("path");
const { gzipSync } = require("node:zlib");
const { isDeepStrictEqual } = require("node:util");

const SITE = path.resolve(__dirname, "../..");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2" };
const ARGS = ["--ignore-gpu-blocklist", "--enable-gpu-rasterization", "--use-angle=d3d11"];
let chromium = null;
try { ({ chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright")); } catch (e) { /* skipped below */ }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const DESKTOP = { viewport: { width: 1440, height: 900 } };
const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true };
const MODULE = /project-model-tour-steering-20261221\.js(\?|$)/;
const MODELS = /assets\/model-tour\/engine-test\/([^?]+)/;

// (steering-wow-20261221, the fix round: the variant's own close view of the weld is 26 to 30 mm across, was 16 to 20: the beat's hold now looks along
// the bracket, where 16 mm is all steel on a phone and no background is left to check)
// The variant: the shipped tour without whatever of these features it uses itself, plus one of each. Its two models are the
// checks' tiny fixture; one of them stands in for the lathe's chuck.
const SHIPPED = "export const TOUR = STEERING_TOUR;";
const VARIANT = `export const TOUR = (() => {
  const plain = STEERING_TOUR.beats.map(({ light, explode, ...beat }) => { const { path, drift, lens, ...camera } = beat.camera; return { ...beat, camera }; });
  const change = (id, more) => { const beat = plain.find((item) => item.id === id); Object.assign(beat, more(beat)); };
  change('freeplay', ({ camera }) => ({ camera: { ...camera, drift: { push: 0.08, arc: 6 } }, light: { softbox: [[1.2, 0], [2.2, 1], [4.6, 1], [5.4, 0]], turn: [[1.2, -70], [5.4, 70]] } }));
  change('made-lathe-cage', ({ camera }) => ({ camera: { ...camera, lens: 18, drift: { push: 0.1, arc: 7 } } }));
  change('bends', () => ({ explode: { column: [[1.6, 0], [3, 1], [4, 1], [5.4, 0]] } }));
  change('made-weld-mount', ({ camera: { before, ...camera } }) => ({
    camera: { ...camera, path: [{ t: 1.4, margin: 1.15 }, { t: 2.4, aim: 'pool', span: 30 * MM, follow: [1.5, 3.3] }, { t: 3.3, aim: 'pool', span: 26 * MM, follow: [1.5, 3.3] }, { t: 5.2 }] } }));
  const chuck = MADE_PROCEDURAL.find((spec) => spec.name === 'made-lathe-chuck');
  return Object.freeze({ ...STEERING_TOUR, beats: plain, rig: Object.freeze({ ...STEERING_RIG, points: { pool: (state, pose) => pose.arc?.position || null } }),
    explode: { column: { stagger: 0.4, members: [{ parts: ['wheel_and_upper_shaft'], axis: [0, 1, 0.2], distance: 60 * MM }, { parts: ['middle_shaft_and_yokes'], axis: [0, -1, 0.6], distance: 30 * MM }] } },
    assets: { base: './assets/model-tour/engine-test/', wait: 4000, files: { fixture: { file: 'fixture.glb.gz', scale: MM }, lost: { file: 'lost.glb.gz', scale: MM } }, parts: [
      { name: 'engine-test-block', file: 'fixture', frame: [[-30, -20, -4], [30, 20, 40]], replaces: ['made-lathe-chuck'], place: chuck.place, nodes: (channels) => ({ arm: { turn: [[1, 0, 0], (channels.lathe || 0) * 40] } }) },
      { name: 'engine-test-lost', file: 'lost', replaces: ['made-lathe-chuck-2'], place: MADE_PROCEDURAL.find((spec) => spec.name === 'made-lathe-chuck-2').place } ] } });
})();`;

// (guides-20261222) What the graphics card is given for a frame: every draw to the page's canvas with its program and all of
// its uniforms (the camera, the parts' places, the lights, the weld's times), of the last frame drawn: window.__drawn.
const RECORD = () => {
  const P = WebGL2RenderingContext.prototype, ids = new WeakMap(), names = new WeakMap(), values = new Map();
  let count = 0, program = null, screen = true, frame = [];
  const id = (item) => { if (!item || typeof item !== "object") return String(item); if (!ids.has(item)) ids.set(item, `#${++count}`); return ids.get(item); };
  const wrap = (name, before) => { const own = P[name]; P[name] = function (...args) { before(args); return own.apply(this, args); }; };
  const locate = P.getUniformLocation; P.getUniformLocation = function (owner, name) { const at = locate.call(this, owner, name); if (at) names.set(at, name); return at; };
  wrap("useProgram", ([next]) => { program = next; if (next && !values.has(next)) values.set(next, new Map()); });
  wrap("bindFramebuffer", ([, target]) => { screen = !target; });
  for (const name of Object.getOwnPropertyNames(P).filter((item) => /^uniform(\d|Matrix)/.test(item))) wrap(name, ([at, ...rest]) => { if (at) values.get(program).set(names.get(at), rest.map((v) => (ArrayBuffer.isView(v) || Array.isArray(v) ? [...v].join() : id(v))).join("|")); });
  for (const name of ["drawArrays", "drawElements", "drawArraysInstanced", "drawElementsInstanced"]) wrap(name, (args) => { if (screen) frame.push(`${name} ${id(program)} ${args.join()} ${[...values.get(program)].map((item) => item.join("=")).sort().join(";")}`); });
  const raf = window.requestAnimationFrame;
  window.requestAnimationFrame = (run) => raf.call(window, (now) => { run(now); if (frame.length) { window.__drawn = frame; frame = []; } });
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
  return new Promise((resolve) => server.listen(Number(process.env.MODEL_TOUR_PORT || 0), "127.0.0.1", () => resolve({
    base: `http://127.0.0.1:${server.address().port}`, close: () => new Promise((r) => server.close(r)) })));
}

test("model tour engine: camera paths, light, explode groups and a tour's own models", { skip: chromium ? false : "Playwright is not available (set PLAYWRIGHT_MODULE)" }, async (t) => {
  const { fixtureGlb } = await import("../model-tour/fixture-glb.mjs"), fixture = gzipSync(fixtureGlb({ packed: true }));
  const server = await startServer();
  const browser = await chromium.launch({ channel: "chrome", headless: true, args: ARGS });
  const open = async (options, { hold = null } = {}) => {
    const ctx = await browser.newContext(options), asked = [];
    await ctx.addInitScript(RECORD);
    await ctx.route(MODULE, async (route) => {
      const response = await route.fetch(), text = await response.text();
      if (text.split(SHIPPED).length !== 2) throw new Error("the variant does not apply: the steering module no longer ends with its TOUR line");
      await route.fulfill({ response, body: text.replace(SHIPPED, () => VARIANT) });
    });
    const page = await ctx.newPage(), errors = [];
    await ctx.route(MODELS, async (route) => {
      const name = MODELS.exec(route.request().url())[1];
      asked.push({ name, playing: await page.evaluate(() => { const s = window.__caseTour?.getState?.(); return Boolean(s && s.ready); }).catch(() => null) });
      if (hold) await hold;
      if (name === "fixture.glb.gz") await route.fulfill({ status: 200, contentType: "application/octet-stream", body: fixture }); else await route.fulfill({ status: 404, body: "" });
    });
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => { if (m.type() === "error" && !/404/.test(m.text())) errors.push(m.text()); });
    await page.goto(`${server.base}/case-study.html?project=steering`, { waitUntil: "load" });
    await page.waitForFunction(() => window.__caseTour?.getState?.().ready && window.__caseTourRender, null, { timeout: 60000 });
    return { ctx, page, errors, asked };
  };
  const arrived = (page) => page.waitForFunction(() => { const s = window.__caseTourRender.assetState(); return s.files?.fixture === "ready" && s.files?.lost === "failed" && !window.__caseTourRender.getState().deferred && /^(ready|live)$/.test(window.__caseTourRender.getState().fine?.state); }, null, { timeout: 60000 });
  const at = (page, beat, seconds) => page.evaluate(([id, s]) => { const { timeline } = window.__caseTour; return id === null ? s : timeline.beats.find((item) => item.id === id).start + s; }, [beat, seconds]);
  const shot = async (page, time, seek = true) => {
    if (seek) await page.evaluate((s) => { window.__caseTour.pause(); window.__caseTour.seekTime(s); }, time);
    await page.waitForFunction((s) => { const r = window.__caseTourRender; return Math.abs(window.__caseTour.getState().t - s) < 1e-6 && !r.getState().deferred && !r.assetState().waiting; }, time, { timeout: 20000 });
    await sleep(260);
    // (the drawing without the page's own lines over it: Chrome draws an unchanged SVG line's soft edge a little differently
    // from one time to the next, on the released tour too; where the lines are is compared as numbers. (order-20270115: a mark in a hidden group has no
    // box; checkVisibility alone calls it visible)
    const lines = await page.evaluate(() => { const found = [...document.querySelectorAll(".tour-overlay path, .tour-overlay circle, .tour-overlay text")].filter((n) => n.getClientRects().length && n.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })).map((n) => ["d", "cx", "cy", "x", "y", "transform"].map((name) => n.getAttribute(name) || "").join("|") + (n.textContent || "")).filter((line) => /\w/.test(line)).sort(); document.querySelector(".tour-overlay").style.opacity = "0"; return found; });
    await sleep(60);
    const box = await (await page.$(".tour-stage")).boundingBox(), png = (await page.screenshot({ scale: "device", clip: box })).toString("base64");
    await page.evaluate(() => { document.querySelector(".tour-overlay").style.opacity = ""; });
    return { png, lines, drawn: await page.evaluate(() => window.__drawn) };
  };
  const differ = (page, { png: a }, { png: b }) => page.evaluate(async ([one, two]) => {
    const read = async (data) => { const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob()), c = new OffscreenCanvas(image.width, image.height), g = c.getContext("2d"); g.drawImage(image, 0, 0); return g.getImageData(0, 0, c.width, c.height).data; };
    const p = await read(one), q = await read(two); let max = 0, changed = 0, white = 0, near = 0;
    for (let i = 0; i < p.length; i += 4) { const d = Math.max(Math.abs(p[i] - q[i]), Math.abs(p[i + 1] - q[i + 1]), Math.abs(p[i + 2] - q[i + 2])); max = Math.max(max, d); if (d > 2) changed += 1; const low = Math.min(q[i], q[i + 1], q[i + 2]); if (low === 255) white += 1; else if (low >= 246 && low < 254) near += 1; }
    return { max, changed, white: +(white * 4 / p.length).toFixed(3), near: +(near * 4 / p.length).toFixed(3) };
  }, [a, b]);
  try {
    for (const [options, size] of [[DESKTOP, 1440], [PHONE, 390]]) await t.test(`${size}: the same picture whatever order it is reached in, on white`, async () => {
      const { ctx, page, errors, asked } = await open(options);
      await page.evaluate(() => document.querySelector(".tour-stage").scrollIntoView({ block: "center", behavior: "instant" }));
      await arrived(page);
      assert.deepEqual(asked.map(({ name }) => name).sort(), ["fixture.glb.gz", "lost.glb.gz"]); assert(asked.every(({ playing }) => playing), "asked for only once the tour is ready");
      const times = [];
      for (const [beat, s] of [[null, 0], ["bends", 2.2], ["bends", 3.5], ["freeplay", 1.7], ["freeplay", 3.4], ["freeplay", 3.9], ["made-lathe-shaft", 4], ["made-lathe-shaft", 8], ["made-lathe-cage", 5], ["made-weld-mount", 2], ["made-weld-mount", 2.8], ["made-weld-mount", 7]]) times.push([`${beat}+${s}`, await at(page, beat, s)]);
      const one = new Map();
      for (const [name, time] of times) one.set(name, await shot(page, time));
      for (const k of [7, 2, 10, 0, 4, 9, 1, 11, 6, 3, 8, 5]) {
        const [name, time] = times[k], again = await shot(page, time), d = await differ(page, one.get(name), again);
        // (guides-20261222: one picture may be further off, the weld's pool on a phone, and only where the card was given the same draws to
        // the last digit: from those this machine's still gives the few pixels on the pool's bright edge one of two values, how many by
        // where that edge falls on them: 5 by 10 levels at 390px on d6e58247, and 16 by 21 with the phone's stage 5 px taller)
        assert(again.drawn.length > 0, `${name}: its draws were recorded`);
        const limit = size === 390 && name === "made-weld-mount+7" && isDeepStrictEqual(again.drawn, one.get(name).drawn) ? 32 : 12;
        assert(d.changed <= limit && d.max <= limit, `${name}: ${JSON.stringify(d)}, at most ${limit}`); assert.deepEqual(again.lines, one.get(name).lines, `${name}: the lines over it`); if (process.env.MODEL_TOUR_VERBOSE) console.log(size, name, JSON.stringify(d));
        // (the background is #fff itself, not a near white: the pixels just under it are only the drawing's own edges and glow)
        assert(d.white > 0.15 && d.near < 0.05, `${name}: on white (${JSON.stringify(d)})`);
      }
      // What the features did, read from the renderer.
      const lit = async (beat, s) => { await shot(page, await at(page, beat, s)); return page.evaluate(() => window.__caseTourRender.lightState()); };
      const on = await lit("freeplay", 3.4), off = await lit("freeplay", 5.8); assert(on.ready && on.value?.softbox === 1 && off.value === null, JSON.stringify([on, off]));
      const state = await page.evaluate(() => window.__caseTourRender.assetState()); assert.deepEqual(state.live, ["fixture"]); assert(state.stats.longest < 60, JSON.stringify(state.stats));
      assert.deepEqual(errors, []);
      await ctx.close();
    });
    await t.test("1440: until its models arrive a beat shows the parts it had; then theirs, from the next time it is reached", async () => {
      let release; const hold = new Promise((resolve) => { release = resolve; });
      const { ctx, page, errors } = await open(DESKTOP, { hold });
      await page.evaluate(() => { document.querySelector(".tour-stage").scrollIntoView({ block: "center", behavior: "instant" }); window.__caseTour.pause(); });
      const time = await at(page, "made-lathe-shaft", 4), chuck = () => page.evaluate(() => [window.__caseTourRender.assetState().live, window.__caseTourRender.partVisible("made-lathe-chuck"), window.__caseTourRender.partVisible("engine-test-block")]);
      await page.waitForFunction(() => !window.__caseTourRender.getState().deferred, null, { timeout: 60000 });
      await page.evaluate((s) => window.__caseTour.seekTime(s), time);
      await page.waitForFunction(() => window.__caseTourRender.assetState().waiting, null, { timeout: 5000 }); // up to the variant's 4 s, once
      await page.waitForFunction(() => window.__caseTourRender.partVisible("made-lathe-chuck") === true, null, { timeout: 8000 });
      await sleep(400); const waited = await shot(page, time, false); // (the first picture after the wait: drawn, though the tour is paused)
      await shot(page, 0); const before = await shot(page, time), same = await differ(page, waited, before);
      assert.deepEqual(await chuck(), [[], true, false], "the beat with the parts it had"); assert(same.changed <= 12 && same.max <= 12, `not a kept picture (${JSON.stringify(same)})`);
      await shot(page, 0); const t0 = Date.now(); await shot(page, time); assert(Date.now() - t0 < 2500, "a second visit does not wait again");
      assert.deepEqual(await chuck(), [[], true, false]);
      release(); await arrived(page);
      await shot(page, 0); const after = await shot(page, time), d = await differ(page, before, after);
      assert.deepEqual(await chuck(), [["fixture"], false, true]); assert(d.changed > 2000, `the block is there (${JSON.stringify(d)})`);
      assert.deepEqual(errors, []);
      await ctx.close();
    });
  } finally { await browser.close(); await server.close(); }
});
