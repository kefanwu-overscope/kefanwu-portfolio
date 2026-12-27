// The AURA front swerve module's model tour (project-model-tour-aura-20261223.js on the shared engine, seven-tours-20261223) in Chrome: it plays by
// itself after the arrival, asks for its own files only after its first picture, runs to its end and settles on frame 0 (pixel for pixel, within a level
// on a few pixels); at every hold its words fit their box and its labels stand inside the stage at 11 px or more without overlaps; both chains, both
// modules and the old layout are seen where the words speak of them; a picture reached from either side is the same; without the weld's files the
// plates are welded all the same; reduced motion never plays; without WebGL the stage is the cover and the steps as text; the pinned story keeps
// its own model and cover; the 3D page runs the same tour. Words, numbers and seeking without a browser: tools/room-tests/model-tour-aura.test.mjs.
//
//   node --test tools/hero-tests/model-tour-aura.test.cjs
//   (Playwright with Chrome: set PLAYWRIGHT_MODULE to its folder if it is not resolvable as "playwright"; MODEL_TOUR_PORT chooses the local
//   server's port (default: any free port). Without Playwright it is skipped. About 6 minutes: one full tour.)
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
const LAPTOP = { viewport: { width: 1486, height: 750 } };
const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true };
const URL_CS = "case-study.html?project=aura";
const KITS = /assets\/model-tour\/[^/]+\/[^/]+\.glb\.gz/;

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
const tourState = (page) => page.evaluate(() => window.__caseTour.getState());
// Two screenshots compared pixel by pixel in the page: how many pixels differ, and by how many levels at most.
const pixelDiff = (page, a, b) => page.evaluate(async ([a, b]) => {
  const load = (data) => new Promise((resolve, reject) => { const image = new Image(); image.onload = () => resolve(image); image.onerror = reject; image.src = `data:image/png;base64,${data}`; });
  const [x, y] = await Promise.all([load(a), load(b)]);
  const read = (image) => { const c = document.createElement("canvas"); c.width = image.naturalWidth; c.height = image.naturalHeight; const g = c.getContext("2d"); g.drawImage(image, 0, 0); return g.getImageData(0, 0, c.width, c.height).data; };
  const p = read(x), q = read(y); let changed = 0, max = 0;
  for (let i = 0; i < p.length; i += 4) { const d = Math.max(Math.abs(p[i] - q[i]), Math.abs(p[i + 1] - q[i + 1]), Math.abs(p[i + 2] - q[i + 2])); if (d) { changed++; max = Math.max(max, d); } }
  return { pixels: p.length / 4, changed, max };
}, [a.toString("base64"), b.toString("base64")]);
// (a few pixels along edges may fall to the other side of a sample or of the shadow map's grid: under one in ten thousand)
const same = (diff) => (diff.max <= 2 && diff.changed <= diff.pixels * 0.0005) || (diff.max <= 16 && diff.changed <= diff.pixels * 0.0001);
const until = (page, fn, timeout = 30000) => page.waitForFunction(fn, null, { timeout });
const stageClip = (page) => page.evaluate(() => { const r = document.querySelector(".tour-stage").getBoundingClientRect(); return { x: 0, y: r.top, width: innerWidth, height: r.height }; });
// Overlay texts shown at a hold: their size and whether they sit inside the stage.
const labels = (page) => page.evaluate(() => { const clear = (n) => { let all = 1; for (; n && !n.matches(".tour-stage"); n = n.parentElement) all *= Number(getComputedStyle(n).opacity); return all; }, stage = document.querySelector(".tour-stage").getBoundingClientRect();
  return [...document.querySelectorAll(".tour-overlay text")].filter((n) => n.textContent.trim() && n.getBoundingClientRect().width > 0 && clear(n) > .5).map((n) => { const b = n.getBoundingClientRect();
    return { text: n.textContent, size: parseFloat(getComputedStyle(n).fontSize), box: [b.left, b.top, b.right, b.bottom], inside: b.left >= stage.left && b.right <= stage.right && b.top >= stage.top && b.bottom <= stage.bottom }; }); });
const overlaps = (list) => { for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) { const a = list[i].box, b = list[j].box;
  if (Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > 0.5 && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > 0.5) return [list[i].text, list[j].text]; } return null; };
const ready = (page) => until(page, () => window.__caseTour?.getState().ready && !window.__caseTourRender?.getState().deferred, 60000);
const beatTimes = (page) => page.evaluate(() => Object.fromEntries(window.__caseTour.timeline.beats.map((b) => [b.id, b.start])));
const visible = (page, name) => page.evaluate((n) => window.__caseTourRender.partVisible(n), name);

test("AURA swerve module model tour", { skip: chromium ? false : "Playwright is not available (set PLAYWRIGHT_MODULE)" }, async (t) => {
  const server = await startServer();
  const browser = await chromium.launch({ channel: "chrome", headless: true, args: ARGS });
  const open = async (options, url, { launch, route } = {}) => {
    const ctx = await (launch || browser).newContext(options);
    if (route) await ctx.route(route.match, route.handler);
    const page = await ctx.newPage();
    const errors = [], requests = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    page.on("request", (r) => requests.push({ url: r.url(), at: Date.now() }));
    await page.goto(`${server.base}/${url}`, { waitUntil: "load" });
    return { ctx, page, errors, requests };
  };
  try {
    await t.test("plays by itself, fetches its own files after the first picture, runs to its end and settles on frame 0; Replay starts again", async () => {
      const { ctx, page, errors, requests } = await open(DESKTOP, URL_CS);
      await until(page, () => window.__caseTour?.getState().ready && window.__caseTour.getState().t < .5 &&
        getComputedStyle(document.querySelector(".tour-stage .card-media > img")).opacity === "0", 40000);
      const shown = Date.now(), early = requests.filter(({ url, at }) => KITS.test(url) && at < shown - 1500).map(({ url }) => url);
      assert.deepEqual(early, [], "no file of a later beat before the model is on screen");
      await page.evaluate(() => window.__caseTour.pause()); await page.evaluate(() => window.__caseTour.seekTime(0)); await sleep(400);
      const clip = await stageClip(page), first = await page.screenshot({ clip });
      await page.evaluate(() => window.__caseTour.play());
      await until(page, () => window.__caseTour?.getState().t > 5.0, 20000);
      assert.equal((await tourState(page)).playing, true, "autoplay");
      await until(page, () => window.__caseTour?.getState().ended, 200000);
      const s = await tourState(page);
      assert.ok(s.t === s.duration && s.duration > 100, `ended at ${s.t}`);
      await sleep(500);
      const last = await page.screenshot({ clip }), diff = await pixelDiff(page, first, last);
      assert.ok(last.equals(first) || same(diff), `the last frame is the first (${JSON.stringify(diff)})`);
      assert.equal(await page.evaluate(() => document.querySelector(".tour-toggle").getAttribute("aria-label")), "Replay the tour");
      await page.click(".tour-toggle"); await sleep(400);
      const again = await tourState(page);
      assert.ok(again.playing && again.t < 1, "replay from the start");
      for (const file of ["weld.glb"]) assert.equal(requests.filter(({ url }) => url.includes(`/${file}`)).length, 1, `${file}, once`);
      assert.equal(requests.filter(({ url }) => /studio-motion\/aura\//.test(url)).length, 0, "never the earlier model");
      assert.deepEqual(errors, []);
      await ctx.close();
    });

    await t.test("every hold at 1440, 1486x750 and 390: the words fit, the labels stand inside the stage at 11 px or more without overlaps", async () => {
      for (const [options, size] of [[DESKTOP, "1440"], [LAPTOP, "1486"], [PHONE, "390"]]) {
        const { ctx, page, errors } = await open(options, URL_CS);
        await ready(page);
        const beats = await page.evaluate(() => window.__caseTour.timeline.beats.map((b) => ({ id: b.id, kinds: (b.overlays || []).map((o) => o.kind) })));
        for (const index of [3, 7, 0, 10, 5, 2, 12, 8, 6, 11, 1, 4, 9]) {
          await page.evaluate((i) => window.__caseTour.seekBeat(i), index); await sleep(700);
          const beat = beats[index], s = await tourState(page), at = `${size} ${beat.id}`;
          assert.equal(s.caption, index); assert.equal(s.playing, false);
          assert.equal(await page.evaluate(() => window.__caseTourRender.leaderHit()), null, `${at}: no leader`);
          const list = await labels(page);
          for (const label of list) assert.ok(label.inside && label.size >= 11, `${at}: "${label.text}" ${JSON.stringify(label)}`);
          assert.equal(overlaps(list), null, `${at}: labels overlap ${overlaps(list)}`);
          assert.deepEqual(list.map(({ text }) => text).sort(), beat.id === "load-test" ? ["200 lb target", "about 400 lb"] : [], at);
          const cap = await page.evaluate(() => { const c = document.querySelector(".tour-caption"), lines = [...c.querySelectorAll("p")].filter((n) => n.textContent.trim() && getComputedStyle(n).display !== "none").map((n) => { const r = document.createRange(); r.selectNodeContents(n); return r.getBoundingClientRect(); });
            return { stacked: getComputedStyle(c).position !== "absolute", bottom: c.getBoundingClientRect().bottom, ink: Math.max(...lines.map((r) => r.bottom)), right: Math.max(...lines.map((r) => r.right)), stage: document.querySelector(".tour-stage").getBoundingClientRect().bottom, controls: document.querySelector(".tour-controls").getBoundingClientRect().top }; });
          assert.ok(cap.ink <= (cap.stacked ? cap.bottom : cap.stage) && (!cap.stacked || cap.ink <= cap.controls), `${at}: the words fit ${JSON.stringify(cap)}`);
        }
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), `${size}: no horizontal overflow`);
        assert.deepEqual(errors, []);
        await ctx.close();
      }
    });

    await t.test("what the words speak of is on the stage: two modules, the old layout and the new one, the printed housing, the welded one", async () => {
      const { ctx, page, errors } = await open(DESKTOP, URL_CS);
      await ready(page);
      const beats = await beatTimes(page), at = async (id, x) => { await page.evaluate((v) => window.__caseTour.seekTime(v), beats[id] + x); await sleep(300); };
      await page.evaluate(() => window.__caseTour.pause());
      await at("robot", 9); for (const name of ["Tyre", "Second module: Tyre", "Rear tyre, left", "Rear tyre, right", "Robot board", "Battery", "Luggage strap"]) assert.equal(await visible(page, name), true, name);
      await at("turn", 6); for (const name of ["Tyre", "Second module: Tyre", "Rear tyre, left", "Turning lines", "Wheel tracks"]) assert.equal(await visible(page, name), true, name);
      await at("iteration", 5); assert.equal(await visible(page, "Old layout: Flat stepper plate"), true); assert.equal(await visible(page, "Blue stepper bracket"), false);
      await at("iteration", 11); assert.equal(await visible(page, "Old layout: Flat stepper plate"), false); assert.equal(await visible(page, "Blue stepper bracket"), true); assert.equal(await visible(page, "Idler rollers"), true);
      await at("test-fit", 4.4); assert.equal(await visible(page, "Printed: Housing side, outer"), true); assert.equal(await visible(page, "Housing side, outer"), false);
      await at("waterjet", 6); for (const name of ["cut-sheet", "cut-piece-1"]) assert.equal(await visible(page, name), true, name); assert.equal(await visible(page, "Bare: Housing side, outer"), false);
      await at("waterjet", 11.8); assert.equal(await visible(page, "cut-sheet"), false); assert.equal(await visible(page, "Bare: Housing side, outer"), true);
      await at("weld", 5.6); for (const name of ["Bare: Housing side, outer", "Welding clamp 1", "Welding table", "Weld tacks"]) assert.equal(await visible(page, name), true, name);
      await at("paint", 6.2); assert.equal(await visible(page, "Housing side, outer"), true); assert.equal(await visible(page, "Bare: Housing side, outer"), false); assert.equal(await visible(page, "Tyre"), false);
      assert.deepEqual(errors, []);
      await ctx.close();
    });

    await t.test("a picture is the same from either side: as the old layout goes, under the arc and as the module closes", async () => {
      for (const options of [DESKTOP, PHONE]) {
        const { ctx, page, errors } = await open(options, URL_CS);
        await ready(page);
        const beats = await beatTimes(page), clip = await stageClip(page);
        await page.evaluate(() => window.__caseTour.pause());
        for (const time of [beats.iteration + 6.6, beats.waterjet + 4.4, beats.weld + 5.2, beats["load-test"] + 6.8]) {
          const shots = [];
          for (const away of [-2, 3]) { for (const at of [time + away, time]) { await page.evaluate((x) => window.__caseTour.seekTime(x), at); await sleep(400); } shots.push(await page.screenshot({ clip })); }
          const diff = await pixelDiff(page, ...shots);
          assert.ok(shots[0].equals(shots[1]) || same(diff), `${options.viewport.width} at ${time.toFixed(2)}: ${JSON.stringify(diff)}`);
        }
        assert.deepEqual(errors, []);
        await ctx.close();
      }
    });

    await t.test("without the machines' files the sheet is cut and the plates are held and joined all the same, and the tour still runs", async () => {
      const { ctx, page, errors } = await open(DESKTOP, URL_CS, { route: { match: KITS, handler: (route) => route.fulfill({ status: 404, body: "" }) } });
      await until(page, () => window.__caseTour?.getState().ready, 40000); await sleep(5000);
      const beats = await beatTimes(page);
      await page.evaluate(() => window.__caseTour.pause());
      await page.evaluate((x) => window.__caseTour.seekTime(x), beats.weld + 5.6); await sleep(500);
      for (const name of ["Bare: Housing side, outer", "Bare: Housing base with its ear", "Welding clamp 1"]) assert.equal(await visible(page, name), true, name);
      await page.evaluate((x) => window.__caseTour.seekTime(x), beats.weld + 9.6); await sleep(500);
      const box = await page.evaluate(() => window.__caseTourRender.partBox("Bare: Housing side, outer"));
      assert.ok(box.x0 > 0 && box.x1 < box.stage.width && box.y0 > 0 && box.y1 < box.stage.height, `whole on the stage (${JSON.stringify(box)})`);
      await page.evaluate((x) => window.__caseTour.seekTime(x), beats.waterjet + 7); await sleep(500); assert.equal(await visible(page, "cut-sheet"), true, "the sheet is there without its machine");
      await page.evaluate(() => window.__caseTour.play()); await sleep(1500); assert.equal((await tourState(page)).playing, true);
      assert.ok(errors.every((text) => /404|Failed to load|Model tour/.test(text)), JSON.stringify(errors));
      await ctx.close();
    });

    await t.test("phone: two chapters and one timeline; a drag over the stage scrolls the page without pausing; a tap pauses", async () => {
      const { ctx, page, errors } = await open(PHONE, URL_CS);
      await until(page, () => window.__caseTour?.getState().playing && window.__caseTour.getState().t > 1.5, 40000);
      const nav = await page.evaluate(() => { const box = (n) => { const r = n.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.width), Math.round(r.height)]; };
        return { segments: [...document.querySelectorAll(".tour-segments:not([hidden]) .tour-segment")].map(box), chapters: [...document.querySelectorAll(".tour-chapter")].map((n) => [n.textContent.trim(), ...box(n)]), beats: window.__caseTour.timeline.chapters.map(({ count }) => count) }; });
      assert.deepEqual(nav.chapters.map(([name]) => name), ["Design", "Fabrication"]);
      assert.equal(nav.segments.length, nav.beats[0]); assert.equal(new Set(nav.segments.map((m) => m[0])).size, 1, "one line");
      for (const [name, , w, h] of nav.chapters) assert.ok(w >= 44 && h >= 44, `${name} is ${w} x ${h}`);
      const cdp = await ctx.newCDPSession(page);
      const p = await page.evaluate(() => { const r = document.querySelector(".tour-stage").getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * .6 }; });
      const touch = (type, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x: p.x, y }] });
      await touch("touchStart", p.y);
      for (let i = 1; i <= 8; i++) { await touch("touchMove", p.y - i * 25); await sleep(16); }
      await touch("touchEnd"); await sleep(700);
      assert.ok(await page.evaluate(() => scrollY) > 40, "the page scrolled");
      assert.ok(!(await tourState(page)).holds.includes("user"), "a drag is not a pause");
      await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" })); await sleep(500);
      await page.touchscreen.tap(p.x, p.y); await sleep(250);
      assert.ok((await tourState(page)).holds.includes("user"), "a tap pauses");
      assert.deepEqual(errors, []);
      await ctx.close();
    });

    await t.test("reduced motion: no autoplay; a timeline step shows its beat still", async () => {
      const { ctx, page, errors } = await open({ ...DESKTOP, reducedMotion: "reduce" }, URL_CS);
      await until(page, () => window.__caseTour?.getState().ready, 40000);
      await sleep(1500);
      const idle = await tourState(page);
      assert.equal(idle.playing, false); assert.equal(idle.t, 0);
      await page.click('.tour-segment[data-beat="4"]'); await sleep(900);
      const clip = await stageClip(page), a = await page.screenshot({ clip }); await sleep(300);
      assert.ok(a.equals(await page.screenshot({ clip })), "a still");
      assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector(".tour-title")).opacity), "1");
      assert.deepEqual(errors, []);
      await ctx.close();
    });

    await t.test("without WebGL: the cover and the steps as text; the model is never requested", async () => {
      const bare = await chromium.launch({ channel: "chrome", headless: true, args: ["--disable-webgl", "--disable-webgl2"] });
      try {
      const { ctx, page, errors, requests } = await open(DESKTOP, URL_CS, { launch: bare });
      await sleep(2500);
      const s = await page.evaluate(() => ({ mode: document.querySelector(".case-animation-host").dataset.tourMode, instructions: document.querySelector("#tour-instructions").textContent, steps: Number(document.querySelector(".case-tour").dataset.tourSteps),
        shown: [...document.querySelectorAll(".tour-beats li")].filter((li) => li.getBoundingClientRect().height > 0).length, cover: document.querySelector(".tour-stage .card-media > img").currentSrc }));
      assert.equal(s.mode, "static"); assert.match(s.instructions, /^The steps of the swerve module model, in two chapters, Design \(nine steps\) and Fabrication \(four steps\), are listed below\.$/); assert.equal(s.shown, s.steps);
      assert.match(s.cover, /aura-20261223\/aura-wide-/);
      assert.equal(requests.filter(({ url }) => /studio-motion\/aura/.test(url)).length, 0, "no model requests");
      assert.deepEqual(errors, []);
      await ctx.close();
      } finally { await bare.close(); }
    });

    await t.test("the pinned story keeps its own model and cover and never loads the tour", async () => {
      const { ctx, page, errors, requests } = await open(DESKTOP, "project-3d.html?project=aura&story=classic");
      await sleep(6000);
      assert.equal(await page.evaluate(() => Boolean(window.__caseTour)), false);
      assert.ok(requests.some(({ url }) => /studio-motion\/aura\/manifest/.test(url)), "its own model");
      assert.equal(requests.filter(({ url }) => /aura-20261223|project-model-tour-(aura|render)/.test(url)).length, 0, "nothing of the tour");
      assert.deepEqual(errors, []);
      await ctx.close();
    });

    await t.test("the 3D page runs the same tour", async () => {
      const { ctx, page, errors } = await open(DESKTOP, "project-3d.html?project=aura");
      await until(page, () => window.__caseTour?.getState().playing && window.__caseTour.getState().t > 1, 40000);
      assert.equal((await tourState(page)).duration, await page.evaluate(() => window.__caseTour.timeline.duration));
      assert.deepEqual(errors, []);
      await ctx.close();
    });
  } finally {
    await browser.close();
    await server.close();
  }
});
