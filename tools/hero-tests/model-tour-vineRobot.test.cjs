// The vine everting robot's model tour, v2 (project-model-tour-vineRobot-20261221.js on the shared engine,
// 2026-12-05) in Chrome: it plays by itself after the arrival and never requests the published 8 MB motion;
// it runs its 83.3 s to the end and settles on frame 0 (pixel for pixel, within a level on a few pixels);
// every hold puts its leader on the named part, its labels (the exploded view's part names) and figures
// inside the stage at 11 px or more without overlaps; the converters and the reinforcement leave the stage
// before they are hidden; a drag over the stage scrolls the page and a tap pauses; reduced motion never
// plays; without WebGL the stage is the cover and the nine steps as text; the analysis beat draws the saved
// study's field on the reinforcement with its own legend; the 3D page runs the same tour.
//
//   node --test tools/hero-tests/model-tour-vineRobot.test.cjs
//   (Playwright with Chrome: set PLAYWRIGHT_MODULE to its folder if it is not resolvable as "playwright";
//   MODEL_TOUR_PORT chooses the local server's port (default: any free port). Without Playwright it is
//   skipped. About 4 minutes: one full 83 s tour. Leaders at every hold in six layouts, and the reinforcement's
//   flips at six widths: model-tour-vineRobot-picks.test.cjs; the engine's motion wait: model-tour-motion-gate.test.cjs.)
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
const until = (page, fn, timeout = 30000) => page.waitForFunction(fn, null, { timeout });
// Overlay texts shown at a hold: their size and whether they sit inside the stage.
const labels = (page) => page.evaluate(() => { const stage = document.querySelector(".tour-stage").getBoundingClientRect();
  return [...document.querySelectorAll(".tour-overlay text")].filter((n) => Number(getComputedStyle(n).opacity) > .5 && n.textContent.trim()).map((n) => { const b = n.getBoundingClientRect();
    return { text: n.textContent, size: parseFloat(getComputedStyle(n).fontSize), box: [b.left, b.top, b.right, b.bottom], inside: b.left >= stage.left && b.right <= stage.right && b.top >= stage.top && b.bottom <= stage.bottom }; }); });

const overlaps = (list) => { for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) { const a = list[i].box, b = list[j].box;
  if (Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > 0.5 && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > 0.5) return [list[i].text, list[j].text]; } return null; };
const offStage = (page, name) => page.evaluate((name) => { const b = window.__caseTourRender.partBox(name); if (!b) return null;
  return { box: b, off: b.x1 < 0 || b.y1 < 0 || b.x0 > b.stage.width || b.y0 > b.stage.height }; }, name);

test("vine robot model tour v2", { skip: chromium ? false : "Playwright is not available (set PLAYWRIGHT_MODULE)" }, async (t) => {
  const server = await startServer();
  const browser = await chromium.launch({ channel: "chrome", headless: true, args: ARGS });
  const open = async (options, url, { launch, route } = {}) => {
    const b = launch || browser;
    const ctx = await b.newContext(options);
    if (route) await ctx.route(route.match, route.handler);
    const page = await ctx.newPage();
    const errors = [], requests = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    page.on("request", (r) => requests.push(r.url()));
    await page.goto(`${server.base}/${url}`, { waitUntil: "load" });
    return { ctx, page, errors, requests };
  };
  try {
    await t.test("plays by itself, never requests the published motion, runs 83.3 s and settles on frame 0; Replay starts again", async () => {
      const { ctx, page, errors, requests } = await open(DESKTOP, URL_CS);
      await until(page, () => window.__caseTour?.getState().ready && window.__caseTour.getState().t < .5 &&
        getComputedStyle(document.querySelector(".tour-stage .card-media > img")).opacity === "0", 40000);
      await page.evaluate(() => window.__caseTour.pause()); await page.evaluate(() => window.__caseTour.seekTime(0)); await sleep(400);
      const clip = await page.evaluate(() => { const r = document.querySelector(".tour-stage").getBoundingClientRect(); return { x: 0, y: r.top, width: innerWidth, height: r.height }; });
      const first = await page.screenshot({ clip });
      await page.evaluate(() => window.__caseTour.play());
      await until(page, () => window.__caseTour?.getState().t > 5.0, 20000);
      assert.equal((await tourState(page)).playing, true, "autoplay");
      await until(page, () => window.__caseTour?.getState().ended, 100000);
      const s = await tourState(page);
      assert.ok(Math.abs(s.duration - 83.3) < 1e-6 && s.t === s.duration, `ended at ${s.t}`);
      await sleep(500);
      const last = await page.screenshot({ clip });
      if (!last.equals(first) && process.env.MODEL_TOUR_DUMP) { fs.writeFileSync(path.join(process.env.MODEL_TOUR_DUMP, "vine-first.png"), first); fs.writeFileSync(path.join(process.env.MODEL_TOUR_DUMP, "vine-last.png"), last); }
      const diff = await pixelDiff(page, first, last);
      assert.ok(last.equals(first) || (diff.max <= 2 && diff.changed <= diff.pixels * 0.0005), `the last frame is the first (${JSON.stringify(diff)})`);
      assert.equal(await page.evaluate(() => document.querySelector(".tour-toggle").getAttribute("aria-label")), "Replay the tour");
      await page.click(".tour-toggle"); await sleep(400);
      const again = await tourState(page);
      assert.ok(again.playing && again.t < 1, "replay from the start");
      assert.equal(requests.filter((url) => /vineRobot\/motion\./.test(url)).length, 0, "the published motion is never requested");
      assert.equal(requests.filter((url) => /model-tour\/vineRobot-fea-20261205\/reinforcement-field\.bin\.gz/.test(url)).length, 1, "the field asset, once");
      assert.deepEqual(errors, []);
      await ctx.close();
    });

    await t.test("every hold at 1440 and 390: leaders on their parts, labels inside the stage at 11 px or more without overlaps, the bodies where the beat has them", async () => {
      for (const [options, size] of [[DESKTOP, 1440], [PHONE, 390]]) {
        const { ctx, page, errors } = await open(options, URL_CS);
        await until(page, () => window.__caseTour?.getState().ready, 40000);
        const beats = await page.evaluate(() => window.__caseTour.timeline.beats.map((b) => ({ id: b.id, leader: b.leader?.name || null, figures: (b.overlays || []).some((o) => o.kind === "figures") })));
        assert.equal(beats.length, 9);
        const shown = { result: "tour-vine-circular", goal: "tour-vine-circular", requirements: "tour-vine-circular", outlet: "tour-vine-partitioned", bodies: "tour-vine-stick" };
        for (const index of [3, 7, 0, 5, 2, 8, 6, 1, 4]) {
          await page.evaluate((i) => window.__caseTour.seekBeat(i), index); await sleep(600);
          const beat = beats[index], s = await tourState(page);
          assert.equal(s.caption, index); assert.equal(s.playing, false);
          const hit = await page.evaluate(() => window.__caseTourRender.leaderHit());
          if (beat.leader) assert.equal(hit && hit.hit, beat.leader, `${size} ${beat.id}: the leader ends on ${beat.leader} (${JSON.stringify(hit)})`);
          else assert.equal(hit, null, `${size} ${beat.id}: no leader`);
          for (const body of ["tour-vine-circular", "tour-vine-partitioned", "tour-vine-stick"]) {
            const visible = await page.evaluate((name) => window.__caseTourRender.partVisible(name), body);
            assert.equal(visible, shown[beat.id] === body, `${size} ${beat.id}: ${body} ${visible ? "shown" : "hidden"}`);
          }
          const list = await labels(page);
          for (const label of list) assert.ok(label.inside && label.size >= 11, `${size} ${beat.id}: "${label.text}" ${JSON.stringify(label)}`);
          assert.equal(overlaps(list), null, `${size} ${beat.id}: labels overlap ${overlaps(list)}`);
          if (beat.id === "build") {
            const names = list.filter((item) => /assembly|spool|brackets|plates|pail|converter/.test(item.text)).map((item) => item.text);
            assert.equal(names.length, size === 1440 ? 6 : 4, `${size}: the exploded view's labels (${names})`);
          }
          if (beat.id === "test") for (const name of ["mat_aero_part_3", "mat_printed_part_19", "mat_printed_part_34"]) assert.equal(await page.evaluate((n) => window.__caseTourRender.partVisible(n), name), false, `${size}: ${name} is off the first vessel`);
          if (beat.figures) {
            await sleep(300);
            const decoded = await page.evaluate(() => window.__caseTourRender.figureState().figures.map((item) => item.decoded));
            assert.deepEqual(decoded, [true, true], `${size}: both figures have decoded`);
          }
          const cap = await page.evaluate(() => { const c = document.querySelector(".tour-caption"); const stacked = getComputedStyle(c).position !== "absolute";
            return { stacked, over: c.scrollHeight - c.clientHeight, ink: Math.max(...[...c.querySelectorAll("p")].map((n) => n.getBoundingClientRect().bottom)), controls: document.querySelector(".tour-controls").getBoundingClientRect().top }; });
          if (cap.stacked) assert.ok(cap.over <= 0 && cap.ink <= cap.controls, `${size} ${beat.id}: caption fits its box ${JSON.stringify(cap)}`);
        }
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), `${size}: no horizontal overflow`);
        assert.deepEqual(errors, []);
        await ctx.close();
      }
    });

    // guides-20261222: the pail's label has a side of its own (`lean`) from 701 px wide: both sides cost nearly the same on a tablet, and a
    // stage 2 px lower had sent the words to the left, across the converter (768x950, 768x1024). On a phone the placer is as it was.
    await t.test("tablets and desktops: the pail's label stands at the right of its dot, over the pail and not across the converter", async () => {
      for (const [width, height] of [[701, 1000], [768, 900], [768, 950], [768, 1024], [820, 1180], [1024, 768], [1440, 900]]) {
        const { ctx, page, errors } = await open({ viewport: { width, height }, ...(width < 900 ? { deviceScaleFactor: 2, isMobile: true, hasTouch: true } : {}) }, URL_CS); // (a tablet has no scroll bar beside the page)
        await until(page, () => window.__caseTour?.getState().ready && !window.__caseTourRender?.getState().deferred, 40000);
        await page.evaluate(() => window.__caseTour.seekBeat(3)); await sleep(500);
        const at = `${width}x${height}`, label = (await labels(page)).find((item) => /pail/.test(item.text));
        assert.ok(label && label.inside, `${at}: the label is drawn, inside the stage`);
        const converter = await page.evaluate(() => window.__caseTourRender.partBox("mat_printed_part_30").x1 + document.querySelector(".tour-stage").getBoundingClientRect().left);
        assert.ok(label.box[0] > converter, `${at}: clear of the converter (${label.box[0]}, which ends at ${converter})`);
        assert.deepEqual(errors, []);
        await ctx.close();
      }
    });

    // guides-20261222: the last step stands at frame 0's framing. In a window nearly as high as wide "max working" and "at 5" lay on the blue
    // converter plate; case-study.js now moves that framing right there, for the cover, the arrival drawing and the live model together.
    await t.test("the last step's words stand on white in every window that has them beside the picture, and the cover is still frame 0", async () => {
      const ink = (page, clip) => page.screenshot({ clip }).then((png) => page.evaluate(async (data) => { const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob()), c = new OffscreenCanvas(image.width, image.height), g = c.getContext("2d"); g.drawImage(image, 0, 0);
        const d = g.getImageData(0, 0, c.width, c.height).data; let left = Infinity, right = -1; for (let i = 0; i < d.length; i += 4) if (Math.min(d[i], d[i + 1], d[i + 2]) < 200) { const x = i / 4 % c.width; left = Math.min(left, x); right = Math.max(right, x); } return right < 0 ? null : [left, right]; }, png.toString("base64")));
      for (const [width, height] of [[900, 1100], [960, 1000], [1024, 768], [1024, 1000], [1280, 1000], [1280, 1200], [1440, 900]]) {
        const { ctx, page, errors } = await open({ viewport: { width, height } }, URL_CS), at = `${width}x${height}`;
        await until(page, () => window.__caseTour?.getState().ready && !window.__caseTourRender?.getState().deferred, 40000);
        await page.evaluate(() => window.__caseTour.seekBeat(8)); await sleep(500);
        const words = await page.evaluate(() => [".tour-title", ".tour-line"].flatMap((name) => { const range = document.createRange(); range.selectNodeContents(document.querySelector(name)); return [...range.getClientRects()].filter((r) => r.width > 2).map((r) => ({ x: r.left, y: r.top, width: r.width, height: r.height })); }));
        assert.ok(words.length >= 3, `${at}: the title's and the sentence's lines`);
        await page.addStyleTag({ content: ".tour-caption, .tour-overlay { visibility: hidden !important; }" }); await sleep(100);
        for (const line of words) assert.equal(await ink(page, line), null, `${at}: nothing under the words (${JSON.stringify(line)})`);
        await page.evaluate(() => window.__caseTour.seekTime(0)); await sleep(400);
        const stage = await page.evaluate(() => { const r = document.querySelector(".tour-stage").getBoundingClientRect(); return { x: 0, y: r.top, width: r.width, height: r.height }; });
        const model = await ink(page, stage);
        await page.addStyleTag({ content: ".case-tour canvas { visibility: hidden !important; } .case-tour .card-media > img { opacity: 1 !important; visibility: visible !important; transition: none !important; }" }); await sleep(400);
        const cover = await ink(page, stage);
        assert.ok(model && cover && Math.abs(model[0] - cover[0]) <= 2 && Math.abs(model[1] - cover[1]) <= 2, `${at}: the cover is frame 0 (${cover}, the model ${model})`);
        assert.ok(cover[1] < stage.width - 36, `${at}: inside the page's margin`);
        assert.deepEqual(errors, []);
        await ctx.close();
      }
    });

    await t.test("swapped converters and the reinforcement are off the stage before they are hidden; the swap is seek-exact", async () => {
      for (const [options, size] of [[DESKTOP, 1440], [PHONE, 390]]) {
        const { ctx, page, errors } = await open(options, URL_CS);
        await until(page, () => window.__caseTour?.getState().ready, 40000);
        const beats = await page.evaluate(() => Object.fromEntries(window.__caseTour.timeline.beats.map((b) => [b.id, b.start])));
        await page.evaluate(() => window.__caseTour.pause());
        // Just before each disappears (its path 0.99 of the way; the hide is at 0.999).
        const cases = [
          { t: beats.test + 1.6 + 1.3 * 0.93, part: "mat_aero_part_3" }, { t: beats.test + 1.6 + 1.3 * 0.93, part: "mat_printed_part_19" },
          { t: beats.outlet + 1.7 + 3.0 * 0.44, part: "mat_printed_part_30" }, { t: beats.outlet + 1.7 + 3.0 * 0.56, part: "tour-converter-partitioned" },
          { t: beats.bodies + 2.8 + 3.0 * 0.44, part: "tour-converter-partitioned" }, { t: beats.bodies + 2.8 + 3.0 * 0.56, part: "tour-converter-stick" },
          { t: beats.bodies + 13.0 + 3.0 * 0.44, part: "tour-converter-stick" }, { t: beats.bodies + 13.0 + 3.0 * 0.56, part: "mat_printed_part_30" },
        ];
        for (const item of cases) {
          await page.evaluate((t) => window.__caseTour.seekTime(t), item.t); await sleep(250);
          const at = await offStage(page, item.part);
          assert.ok(at && at.off, `${size} t ${item.t.toFixed(2)}: ${item.part} is off the stage (${JSON.stringify(at)})`);
        }
        // Seek-exact: the same frame from two directions.
        const mid = beats.outlet + 1.7 + 3.0 * 0.75;
        const clip = await page.evaluate(() => { const r = document.querySelector(".tour-stage").getBoundingClientRect(); return { x: 0, y: r.top, width: innerWidth, height: r.height }; });
        await page.evaluate((t) => window.__caseTour.seekTime(t), mid - 2); await sleep(300);
        await page.evaluate((t) => window.__caseTour.seekTime(t), mid); await sleep(400);
        const a = await page.screenshot({ clip });
        await page.evaluate((t) => window.__caseTour.seekTime(t), mid + 3); await sleep(300);
        await page.evaluate((t) => window.__caseTour.seekTime(t), mid); await sleep(400);
        const b = await page.screenshot({ clip });
        const diff = await pixelDiff(page, a, b);
        assert.ok(a.equals(b) || (diff.max <= 2 && diff.changed <= diff.pixels * 0.0005), `${size}: the same frame either way (${JSON.stringify(diff)})`);
        assert.deepEqual(errors, []);
        await ctx.close();
      }
    });

    await t.test("phone: one timeline of nine steps, the step's name and prev/next in one 44 px row; a drag over the stage scrolls the page without pausing; a tap pauses", async () => {
      const { ctx, page, errors } = await open(PHONE, URL_CS);
      await until(page, () => window.__caseTour?.getState().playing && window.__caseTour.getState().t > 1.5, 40000);
      // (navigator-20261215: was nine numbered marks in two rows, 88 px; now one line of nine segments over one row)
      const nav = await page.evaluate(() => { const box = (n) => { const r = n.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.width), Math.round(r.height)]; };
        return { segments: [...document.querySelectorAll(".tour-segments:not([hidden]) .tour-segment")].map(box), buttons: [...document.querySelectorAll(".tour-step, .tour-current")].map(box),
          controls: document.querySelector(".tour-controls").getBoundingClientRect().height }; });
      assert.equal(nav.segments.length, 9); assert.equal(new Set(nav.segments.map((m) => m[0])).size, 1, "one line");
      assert.equal(nav.controls, 44, "one 44 px row of controls");
      assert.equal(nav.buttons.length, 3);
      for (const [, w, h] of nav.buttons) assert.ok(w >= 44 && h >= 44, `a control is ${w} x ${h}`);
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
      await page.click('.tour-segment[data-beat="3"]'); await sleep(700);
      const clip = { x: 0, y: 200, width: 1440, height: 500 };
      const a = await page.screenshot({ clip }); await sleep(250);
      assert.ok(a.equals(await page.screenshot({ clip })), "a still");
      assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector(".tour-title")).opacity), "1");
      assert.deepEqual(errors, []);
      await ctx.close();
    });

    await t.test("without WebGL: the cover and the nine steps as text; the model is never requested", async () => {
      const bare = await chromium.launch({ channel: "chrome", headless: true, args: ["--disable-webgl", "--disable-webgl2"] });
      const { ctx, page, errors, requests } = await open(DESKTOP, URL_CS, { launch: bare });
      await sleep(2500);
      const s = await page.evaluate(() => ({ mode: document.querySelector(".case-animation-host").dataset.tourMode, instructions: document.querySelector("#tour-instructions").textContent,
        shown: [...document.querySelectorAll(".tour-beats li")].filter((li) => li.getBoundingClientRect().height > 0).length }));
      assert.deepEqual(s, { mode: "static", instructions: "The nine steps of the vine robot model are listed below.", shown: 9 });
      assert.equal(requests.filter((url) => /studio-motion\/vineRobot/.test(url)).length, 0, "no model requests");
      // (guides-20261222: no words stand beside the cover here, so in a high window it stays in the middle)
      await page.setViewportSize({ width: 960, height: 1000 }); await sleep(500);
      const off = await page.evaluate(() => { const stage = document.querySelector(".tour-stage"), [scale, x] = stage.dataset.tourFit.split(" ").map(Number), half = stage.getBoundingClientRect().width / 2; return x + scale * half - half; });
      assert.ok(Math.abs(off) < 0.1, `the cover is ${off} px off the middle`);
      assert.deepEqual(errors, []);
      await ctx.close(); await bare.close();
    });

    await t.test("the analysis: the saved study's field on the reinforcement, swept on, with its own legend, loads and fixture inside the stage", async () => {
      for (const [options, size] of [[DESKTOP, 1440], [PHONE, 390]]) {
        const { ctx, page, errors } = await open(options, URL_CS);
        await until(page, () => window.__caseTour?.getState().ready, 40000);
        await page.evaluate(() => window.__caseTour.seekBeat(5));
        await until(page, () => window.__caseTourRender.fieldState().loaded, 20000); await sleep(600);
        const f = await page.evaluate(() => window.__caseTourRender.fieldState());
        assert.ok(f.attached && f.visible && f.sweep === 1 && f.stress === 1 && f.mix === 1, `${size}: field shown (${JSON.stringify(f)})`);
        assert.ok(f.vertices === 36302 && f.triangles === 49806, `${f.vertices} ${f.triangles}`);
        const list = await labels(page);
        const texts = list.map((item) => item.text);
        for (const text of ["Von Mises stress (MPa)", "0", "119.5", "500 lbf per face", "Fixed"]) assert.ok(texts.includes(text), `${size}: "${text}" (${texts})`);
        for (const label of list) assert.ok(label.inside && label.size >= 11, `${size}: "${label.text}" ${JSON.stringify(label)}`);
        const words = await page.evaluate(() => document.querySelector(".tour-line-text").textContent);
        assert.ok(!/6\.524|0\.2339|6\.5 mm|0\.234 GPa/.test(words), `${size}: never the earlier run's numbers with this field (${words})`);
        if (/\d/.test(words)) assert.match(words, /1\.475\smm displacement and 119\.5\sMPa/, `${size}: the saved study's numbers`);
        assert.deepEqual(errors, []);
        await ctx.close();
      }
    });

    await t.test("the 3D page runs the same tour", async () => {
      const { ctx, page, errors } = await open(DESKTOP, "project-3d.html?project=vineRobot");
      await until(page, () => window.__caseTour?.getState().playing && window.__caseTour.getState().t > 1, 40000);
      const s = await tourState(page);
      assert.ok(Math.abs(s.duration - 83.3) < 1e-6);
      assert.deepEqual(errors, []);
      await ctx.close();
    });
  } finally {
    await browser.close();
    await server.close();
  }
});
