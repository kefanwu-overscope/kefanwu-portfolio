// The LiDAR scanner's model tour (project-model-tour-scanner-20261223.js on the shared engine, seven-tours-20261223) in Chrome: it plays by itself
// after the arrival, fetches its own files only after its first picture, runs to its end and settles on frame 0 (pixel for pixel, within a level
// on a few pixels); at every hold its words fit their box and its labels stand inside the stage at 11 px or more without overlaps; no picture jumps where one beat hands over to the next; a picture reached from either side is the same; the two
// published figures are nowhere on the stage: the calibration's marks come up over the target, the scan's picture grows under the beam and
// ends as the published one, both readable on a phone; reduced motion never plays; without WebGL the stage is
// the cover and the steps as text; the pinned story keeps its own model and cover; the 3D page runs the same tour. Words, movement and seeking
// without a browser: tools/room-tests/model-tour-scanner.test.mjs.
//
//   node --test tools/hero-tests/model-tour-scanner.test.cjs
//   (Playwright with Chrome: set PLAYWRIGHT_MODULE to its folder if it is not resolvable as "playwright"; MODEL_TOUR_PORT chooses the local
//   server's port (default: any free port). Without Playwright it is skipped. About 5 minutes: one full tour.)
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
const URL_CS = "case-study.html?project=scanner";
const KITS = /assets\/model-tour\/scanner-20261223\/[^/]+\.glb\.gz/, FIGURES = '.tour-stage img[src*="scanner-live"], .tour-overlay image[href*="scanner-live"]';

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
  const p = read(x), q = read(y); let changed = 0, max = 0, over = 0;
  for (let i = 0; i < p.length; i += 4) { const d = Math.max(Math.abs(p[i] - q[i]), Math.abs(p[i + 1] - q[i + 1]), Math.abs(p[i + 2] - q[i + 2])); if (d) { changed++; max = Math.max(max, d); if (d > 10) over++; } }
  return { pixels: p.length / 4, changed, max, over };
}, [a.toString("base64"), b.toString("base64")]);
// (the same pose drawn twice was measured to differ by up to 7 levels on some 100 pixels, on the thin edges of the clear sheets; the limit is 10; a part that did not come back
// to its place, or kept another light, is tens of levels. 2026-12-24, close by a clear side plate at three pixels a pixel: the same moment six times
// over, 4 pixels of 1.6 million more than 10 levels apart, 20 at most, reached from the same side too; so 8 such pixels are let pass, up to 24 levels)
const same = (diff) => diff.over <= 8 && diff.max <= 24 && diff.changed <= diff.pixels * 0.0005;
const until = (page, fn, timeout = 30000) => page.waitForFunction(fn, null, { timeout });
const stageClip = (page) => page.evaluate(() => { const r = document.querySelector(".tour-stage").getBoundingClientRect(); return { x: 0, y: r.top, width: innerWidth, height: r.height }; });
// Overlay texts shown at a hold: their size and whether they sit inside the stage.
const labels = (page) => page.evaluate(() => { const stage = document.querySelector(".tour-stage").getBoundingClientRect();
  return [...document.querySelectorAll(".tour-overlay text")].filter((n) => Number(getComputedStyle(n).opacity) > .5 && n.textContent.trim() && n.getBoundingClientRect().width > 0).map((n) => { const b = n.getBoundingClientRect();
    return { text: n.textContent, size: parseFloat(getComputedStyle(n).fontSize), box: [b.left, b.top, b.right, b.bottom], inside: b.left >= stage.left && b.right <= stage.right && b.top >= stage.top && b.bottom <= stage.bottom }; }); });
const overlaps = (list) => { for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) { const a = list[i].box, b = list[j].box;
  if (Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > 0.5 && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > 0.5) return [list[i].text, list[j].text]; } return null; };
const ready = (page) => until(page, () => window.__caseTour?.getState().ready && !window.__caseTourRender?.getState().deferred, 60000);
const beatTimes = (page) => page.evaluate(() => Object.fromEntries(window.__caseTour.timeline.beats.map((b) => [b.id, b.start])));
const visible = (page, name) => page.evaluate((n) => window.__caseTourRender.partVisible(n), name);

test("LiDAR scanner model tour", { skip: chromium ? false : "Playwright is not available (set PLAYWRIGHT_MODULE)" }, async (t) => {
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
      assert.ok(s.t === s.duration && Math.abs(s.duration - 120) < 1e-6, `ended at ${s.t}`);
      await sleep(500);
      const last = await page.screenshot({ clip }), diff = await pixelDiff(page, first, last);
      assert.ok(last.equals(first) || same(diff), `the last frame is the first (${JSON.stringify(diff)})`);
      assert.equal(await page.evaluate(() => document.querySelector(".tour-toggle").getAttribute("aria-label")), "Replay the tour");
      await page.click(".tour-toggle"); await sleep(400);
      const again = await tourState(page);
      assert.ok(again.playing && again.t < 1, "replay from the start");
      for (const file of ["targets", "object", "circuit"]) assert.equal(requests.filter(({ url }) => url.includes(`/${file}.`)).length, 1, `${file}, once`);
      assert.equal(requests.filter(({ url }) => /studio-motion\/scanner-color-20261024\//.test(url)).length, 0, "never the earlier model");
      assert.deepEqual(errors, []);
      await ctx.close();
    });

    await t.test("every hold at 1440, 1486x750 and 390: the words fit, the labels stand inside the stage at 11 px or more without overlaps", async () => {
      for (const [options, size] of [[DESKTOP, "1440"], [LAPTOP, "1486"], [PHONE, "390"]]) {
        const { ctx, page, errors } = await open(options, URL_CS);
        await ready(page);
        const beats = await page.evaluate(() => window.__caseTour.timeline.beats.map((b) => ({ id: b.id, kinds: (b.overlays || []).map((o) => o.kind) })));
        for (const index of [3, 7, 0, 5, 2, 8, 11, 6, 12, 1, 10, 4, 9]) {
          await page.evaluate((i) => window.__caseTour.seekBeat(i), index); await sleep(700);
          const beat = beats[index], s = await tourState(page), at = `${size} ${beat.id}`;
          assert.equal(s.caption, index); assert.equal(s.playing, false);
          const hit = await page.evaluate(() => window.__caseTourRender.leaderHit()), named = await page.evaluate((i) => window.__caseTour.timeline.beats[i].leader?.name || null, index);
          if (named) assert.equal(hit?.hit, named, `${at}: ${JSON.stringify(hit)}`); else assert.equal(hit, null, `${at}: no leader`);
          const list = await labels(page);
          for (const label of list) assert.ok(label.inside && label.size >= 11, `${at}: "${label.text}" ${JSON.stringify(label)}`);
          assert.equal(overlaps(list), null, `${at}: labels overlap ${overlaps(list)}`);
          const cap = await page.evaluate(() => { const c = document.querySelector(".tour-caption"), lines = [...c.querySelectorAll("p")].filter((n) => n.textContent.trim() && getComputedStyle(n).display !== "none").map((n) => { const r = document.createRange(); r.selectNodeContents(n); return r.getBoundingClientRect(); });
            return { stacked: getComputedStyle(c).position !== "absolute", bottom: c.getBoundingClientRect().bottom, ink: Math.max(...lines.map((r) => r.bottom)), right: Math.max(...lines.map((r) => r.right)), stage: document.querySelector(".tour-stage").getBoundingClientRect().bottom, controls: document.querySelector(".tour-controls").getBoundingClientRect().top }; });
          assert.ok(cap.ink <= (cap.stacked ? cap.bottom : cap.stage) && (!cap.stacked || cap.ink <= cap.controls), `${at}: the words fit ${JSON.stringify(cap)}`);
        }
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), `${size}: no horizontal overflow`);
        assert.deepEqual(errors, []);
        await ctx.close();
      }
    });

    await t.test("one beat hands over to the next without a jump, at 1486 and 390", async () => {
      for (const options of [LAPTOP, PHONE]) {
        const { ctx, page, errors } = await open(options, URL_CS);
        await ready(page);
        const beats = await page.evaluate(() => window.__caseTour.timeline.beats.map(({ id, start, end }) => ({ id, start, end })));
        await page.evaluate(() => window.__caseTour.pause());
        // (where a part of the base and one of the gantry are drawn, just before and just after each hand-over)
        const at = async (time) => { await page.evaluate((x) => window.__caseTour.seekTime(x), time); await sleep(250); return page.evaluate(() => ["base_face", "end_block_left"].map((name) => window.__caseTourRender.partBox(name)).filter(Boolean)); };
        for (const beat of beats.slice(0, -1)) {
          if (beat.id === "reconstruction") continue; // (white between the chapters: the model leaves under the figure)
          const was = await at(beat.end - 0.01), is = await at(beat.end + 0.01);
          assert.equal(was.length, is.length, beat.id);
          was.forEach((box, i) => { for (const side of ["x0", "x1", "y0", "y1"]) assert.ok(Math.abs(box[side] - is[i][side]) < 1.5, `${options.viewport.width} after ${beat.id}: ${side} ${box[side]} -> ${is[i][side]}`); });
        }
        assert.deepEqual(errors, []);
        await ctx.close();
      }
    });

    await t.test("a picture is the same from either side: opened, half calibrated, on the raster, half melted, half built, half wrapped", async () => {
      for (const options of [DESKTOP, PHONE]) {
        const { ctx, page, errors } = await open(options, URL_CS);
        await ready(page);
        const beats = await beatTimes(page), clip = await stageClip(page);
        await page.evaluate(() => window.__caseTour.pause());
        for (const time of [beats.result + 2.2, beats.servo + 3.1, beats.calibration + 7.2, beats.raster + 5.3, beats.reconstruction + 2.8, beats.frame + 3.2, beats.box + 5.6]) {
          const shots = [], places = [];
          for (const away of [-2, 3]) { for (const at of [time + away, time]) { await page.evaluate((x) => window.__caseTour.seekTime(x), at); await sleep(400); } shots.push(await page.screenshot({ clip }));
            places.push(await page.evaluate(async () => { const { PACKAGE } = await import("/project-model-tour-scanner-parts-20261223.js"), r = window.__caseTourRender; return JSON.stringify([...PACKAGE.map((name) => (r.partVisible(name) ? [name, r.partPose(name), r.partSums(name)] : name)), r.partBox("base_face", true)]); })); }
          assert.equal(places[0], places[1], `${options.viewport.width} at ${time.toFixed(2)}: every part's place and points, and the view, to the last digit`);
          const diff = await pixelDiff(page, ...shots);
          assert.ok(shots[0].equals(shots[1]) || same(diff), `${options.viewport.width} at ${time.toFixed(2)}: ${JSON.stringify(diff)}`);
        }
        assert.deepEqual(errors, []);
        await ctx.close();
      }
    });

    const live = (page) => page.evaluate(() => window.__caseTourRender.toolState().live);
    // (the words on the stage now: inside it, 11 px or more, none over another)
    const readable = async (page, at) => { const list = await labels(page); for (const label of list) assert.ok(label.inside && label.size >= 11, `${at}: "${label.text}" ${JSON.stringify(label)}`); assert.equal(overlaps(list), null, `${at}: labels overlap ${overlaps(list)}`); return list; };
    const SMALL = { viewport: { width: 320, height: 568 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
    const seekTo = async (page, time, wait = 500) => { await page.evaluate((x) => window.__caseTour.seekTime(x), time); await sleep(wait); };
    // A point of the scan's picture as drawn (shares of its width and height from its upper left corner).
    const drawnAt = (page, u, v) => page.evaluate(([u, v]) => { const c = document.querySelector("canvas.tour-plot"); return c && c.style.display !== "none" ? [...c.getContext("2d").getImageData(Math.min(c.width - 1, Math.floor(u * c.width)), Math.min(c.height - 1, Math.floor(v * c.height)), 1, 1).data] : null; }, [u, v]);
    await t.test("the live calibration: each pair of marks comes up over the target as it stops; at the still picture all fourteen stand, no pasted plot", async () => {
      for (const options of [DESKTOP, LAPTOP, PHONE, SMALL]) {
        const { ctx, page, errors } = await open(options, URL_CS), at = options.viewport.width;
        await ready(page);
        const beats = await beatTimes(page), stops = await page.evaluate(async () => (await import("/project-model-tour-scanner-live-20261224.js")).STOPS.map(({ distance, at }) => ({ distance, at })));
        await page.evaluate(() => window.__caseTour.pause());
        for (const k of [0, 3, 4, 8, 12, 13]) {
          await seekTo(page, beats.calibration + stops[k].at + 0.001, 250);
          const before = await live(page); assert.equal(before.marks.filter(({ after }) => after > 0).length, k, `${at}: nothing at ${stops[k].distance} cm before the target`);
          assert.ok(Math.abs(before.target.px - before.marks[k].px) < 1, `${at}: over the target at ${stops[k].distance} cm`);
          // (the thin line from the target to the axis passes no word)
          const words = await readable(page, `${at} at ${stops[k].distance} cm`), line = await page.evaluate(() => { const n = document.querySelector(".tour-live [data-live=errors-now]"), b = n.getBoundingClientRect(); return Number(n.style.opacity) > 0 ? [b.left - 1, b.top, b.right + 1, b.bottom] : null; });
          const [width, x] = await page.evaluate(() => { const b = document.querySelector(".tour-stage").getBoundingClientRect(); return [b.width, b.left]; }); assert.ok(before.target.px + x < x + width - 4, `${at} at ${stops[k].distance} cm: the target is on the stage`);
          for (const { text, box } of words) assert.ok(!line || !(box[0] < line[2] && box[2] > line[0] && box[1] < line[3] && box[3] > line[1]), `${at} at ${stops[k].distance} cm: the target's line runs through "${text}"`);
        }
        await seekTo(page, beats.calibration + 10.2);
        await readable(page, `${at}, the still picture`);
        const plot = await live(page), stage = await page.evaluate(() => { const r = document.querySelector(".tour-stage").getBoundingClientRect(); return [r.width, r.height]; });
        assert.ok(plot.marks.length === 14 && plot.marks.every(({ before, after }) => before === 1 && after === 1), `${at}: whole`);
        for (const { px } of plot.marks) assert.ok(px > plot.x0 && px < Math.min(stage[0], plot.panel.x + plot.panel.w), `${at}: a mark at ${px}`);
        assert.ok(plot.foot - plot.top >= (at === 390 ? 170 : at === 320 ? 90 : 150) && plot.foot < stage[1], `${at}: ${plot.foot - plot.top} px high`);
        assert.equal(await page.evaluate((q) => document.querySelectorAll(q).length, FIGURES), 0);
        assert.deepEqual(errors, []);
        await ctx.close();
      }
    });

    await t.test("the live scan: the newest cell takes the colour of what the beam meets, the picture is whole at the end and ends as the published one", async () => {
      for (const options of [LAPTOP, PHONE]) {
        const { ctx, page, errors } = await open(options, URL_CS), at = options.viewport.width;
        await ready(page);
        const beats = await beatTimes(page);
        await page.evaluate(() => window.__caseTour.pause());
        for (const s of [2.3, 3.7, 6.1, 9.2]) {
          await seekTo(page, beats.raster + s, 300);
          const { cell, dot, box } = await live(page), u = 1 - (Math.round(cell.column) + 0.5) / 26, v = 1 - (cell.row + 0.5) / 16, colour = await drawnAt(page, u, v), last = Math.round(cell.column) + (cell.row % 2 ? 1 : -1), done = last >= 0 && last < 26 ? await drawnAt(page, 1 - (last + 0.5) / 26, v) : null, ahead = await drawnAt(page, 0.5, 1 - (Math.min(15, cell.row + 1) + 0.5) / 16);
          assert.ok(Math.abs(cell.px[0] - (box.x + box.w * u)) < box.w / 26 && Math.abs(cell.px[1] - (box.y + box.h * v)) < box.h / 16, `${at} at ${s}: the frame is on the newest cell`);
          assert.ok(colour[3] > 0 && (!done || done[3] === 255) && (cell.row === 15 || ahead[3] === 0), `${at} at ${s}: ${colour} ${done} ${ahead}`); // (it fills while the beam crosses it; the one before it stands)
          assert.ok(dot && dot.px[0] > 0 && dot.px[0] < at && dot.px[1] > 0 && (at === 390 ? dot.px[1] < box.y : dot.px[0] < box.x), `${at} at ${s}: the beam's dot is on the stage and clear of the picture (${JSON.stringify([dot, box])})`);
        }
        // Left is left and up is up: within a row the beam's dot and the newest cell go the same way over the stage, and from row to row both rise.
        const seen = []; for (const s of [1.8, 2.6, 3.2, 3.8, 7]) { await seekTo(page, beats.raster + s, 250); const { cell, dot } = await live(page); seen.push({ s, row: cell.row, cell: cell.px, dot: dot.px }); }
        const [a, b, c, d, high] = seen, way = (from, to, k) => [Math.sign(to.cell[k] - from.cell[k]), Math.sign(to.dot[k] - from.dot[k])];
        assert.ok(a.row === b.row && c.row === d.row && c.row === a.row + 1 && high.row > c.row + 3, JSON.stringify(seen));
        assert.deepEqual([way(a, b, 0), way(c, d, 0), way(a, high, 1)], [[-1, -1], [1, 1], [-1, -1]], `${at}: ${JSON.stringify(seen)}`);
        await seekTo(page, beats.reconstruction + 5.7); // (the cells have melted into the surface at 5.4)
        const { box, melt, scan } = await live(page); assert.equal(melt, 1); assert.equal(scan, 16); assert.ok(box.h >= (at === 390 ? 220 : 300), `${at}: ${box.h} px high`);
        // (the published picture's own places: its ground, the spoke that stands up, the two upper windows, the stem)
        const wanted = [[0.05, 0.05, "ground"], [0.47, 0.3, "ring"], [0.25, 0.42, "ground"], [0.68, 0.38, "ground"], [0.48, 0.95, "ring"], [0.95, 0.95, "ground"], [0.02, 0.5, "ring"], [0.97, 0.5, "ground"]];
        for (const [u, v, what] of wanted) { const [r, g, b] = await drawnAt(page, u, v); assert.ok(what === "ground" ? r > 150 && g > 200 && b < 80 : r < 80 && g < 90 && b > 90, `${at}: ${what} at ${u}, ${v}: ${[r, g, b]}`); }
        assert.equal(await page.evaluate((q) => document.querySelectorAll(q).length, FIGURES), 0);
        await seekTo(page, beats.frame + 1); assert.equal(await drawnAt(page, 0.5, 0.5), null);
        assert.deepEqual(errors, []);
        await ctx.close();
      }
    });

    await t.test("without the tour's own files: the scanner alone, and the tour still runs", async () => {
      const { ctx, page, errors } = await open(DESKTOP, URL_CS, { route: { match: KITS, handler: (route) => route.fulfill({ status: 404, body: "" }) } });
      await until(page, () => window.__caseTour?.getState().ready, 40000); await sleep(5000);
      const beats = await beatTimes(page);
      await page.evaluate(() => window.__caseTour.pause());
      for (const [id, at] of [["goal", 3.2], ["calibration", 3], ["raster", 5], ["box", 2.6]]) {
        await page.evaluate((x) => window.__caseTour.seekTime(x), beats[id] + at); await sleep(500);
        assert.equal(await visible(page, "base_face"), true, `${id}: the scanner`);
        for (const piece of ["ring", "object", "target", "rule", "driver_1"]) assert.ok(!(await visible(page, piece)), `${id}: ${piece}`);
      }
      assert.ok(errors.every((text) => /404|Failed to load|Model tour|case-tour/.test(text)), JSON.stringify(errors));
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
      const { ctx, page, errors, requests } = await open(DESKTOP, URL_CS, { launch: bare });
      await sleep(2500);
      const s = await page.evaluate(() => ({ mode: document.querySelector(".case-animation-host").dataset.tourMode, instructions: document.querySelector("#tour-instructions").textContent, steps: Number(document.querySelector(".case-tour").dataset.tourSteps),
        shown: [...document.querySelectorAll(".tour-beats li")].filter((li) => li.getBoundingClientRect().height > 0).length, cover: document.querySelector(".tour-stage .card-media > img").currentSrc }));
      assert.equal(s.mode, "static"); assert.match(s.instructions, /^The steps of the LiDAR scanner model, in two chapters, Design \(nine steps\) and Fabrication \(four steps\), are listed below\.$/); assert.equal(s.shown, s.steps);
      assert.match(s.cover, /scanner-20261223\/scanner-wide-/);
      assert.equal(requests.filter(({ url }) => /studio-motion\/scanner/.test(url)).length, 0, "no model requests");
      assert.deepEqual(errors, []);
      await ctx.close(); await bare.close();
    });

    await t.test("the pinned story keeps its own model and cover and never loads the tour", async () => {
      const { ctx, page, errors, requests } = await open(DESKTOP, "project-3d.html?project=scanner&story=classic");
      await sleep(6000);
      assert.equal(await page.evaluate(() => Boolean(window.__caseTour)), false);
      assert.ok(requests.some(({ url }) => /studio-motion\/scanner-color-20261024\/manifest/.test(url)), "its own model");
      assert.equal(requests.filter(({ url }) => /(studio-motion|editorial|model-tour)\/scanner-20261223|project-model-tour-(scanner|render|toolkit)/.test(url)).length, 0, "nothing of the tour");
      assert.deepEqual(errors, []);
      await ctx.close();
    });

    await t.test("the 3D page runs the same tour", async () => {
      const { ctx, page, errors } = await open(DESKTOP, "project-3d.html?project=scanner");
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
