// The material tests' model tour (project-model-tour-materialTest-20261227.js on the shared engine, new-tours-20261225) in Chrome: it plays by itself after
// the arrival, fetches its own files only after its first picture, runs to its end and settles on frame 0; at every hold its words fit and the charts'
// labels stand inside the stage at 11 px or more without overlaps; beats that go on from one another do not jump; a picture reached from either side is
// the same; the curve's end is the crosshead's place; reduced motion never plays; without WebGL the stage is the cover and the steps as text; the pinned
// story keeps its own model. Without a browser: tools/room-tests/model-tour-materialTest.test.mjs.
//   node --test tools/hero-tests/model-tour-materialTest.test.cjs     (PLAYWRIGHT_MODULE, Chrome; about 4 minutes: one full tour)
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
const URL_CS = "case-study.html?project=materialTest";
const KITS = /assets\/model-tour\/material-test-20270118\/[^/]+\.glb\.gz/;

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

test("Material tests model tour", { skip: chromium ? false : "Playwright is not available (set PLAYWRIGHT_MODULE)" }, async (t) => {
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
      assert.ok(s.t === s.duration && s.duration <= 100.5 + 1e-6, `ended at ${s.t}`);
      await sleep(500);
      const last = await page.screenshot({ clip }), diff = await pixelDiff(page, first, last);
      assert.ok(last.equals(first) || same(diff), `the last frame is the first (${JSON.stringify(diff)})`);
      assert.equal(await page.evaluate(() => document.querySelector(".tour-toggle").getAttribute("aria-label")), "Replay the tour");
      await page.click(".tour-toggle"); await sleep(400);
      const again = await tourState(page);
      assert.ok(again.playing && again.t < 1, "replay from the start");
      for (const file of ["cutter", "caliper", "bending"]) assert.equal(requests.filter(({ url }) => url.includes(`/${file}.`)).length, 1, `${file}, once`);
      assert.equal(requests.filter(({ url }) => /studio-motion\/materialTest\//.test(url)).length, 0, "never the earlier model");
      assert.deepEqual(errors, []);
      await ctx.close();
    });

    await t.test("every hold at 1440, 1486x750 and 390: the words fit, the labels stand inside the stage at 11 px or more without overlaps", async () => {
      for (const [options, size] of [[DESKTOP, "1440"], [LAPTOP, "1486"], [PHONE, "390"]]) {
        const { ctx, page, errors } = await open(options, URL_CS);
        await ready(page);
        const beats = await page.evaluate(() => window.__caseTour.timeline.beats.map((b) => ({ id: b.id, kinds: (b.overlays || []).map((o) => o.kind) })));
        for (const index of [3, 7, 0, 5, 2, 8, 11, 6, 1, 10, 4, 9]) {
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
        // (where a grip, or in bending the load cell, is drawn just before and just after the hand-over; since last-fixes-20261228 every step grows out of the one before it, and the strip, film or rod between them is measured too)
        const at = async (time) => { await page.evaluate((x) => window.__caseTour.seekTime(x), time); await sleep(250); return page.evaluate(() => ["lower_grip", "load_cell", "strip", "mt-cloth", "mt-cloth-strip", "mt-turning", "mt-film", "mt-rod-left"].filter((name) => window.__caseTourRender.partVisible(name)).map((name) => window.__caseTourRender.partBox(name)).filter(Boolean)); };
        for (const beat of beats.slice(0, -1)) {
                    const was = await at(beat.end - 0.01), is = await at(beat.end + 0.01);
          assert.equal(was.length, is.length, beat.id);
          was.forEach((box, i) => { for (const side of ["x0", "x1", "y0", "y1"]) assert.ok(Math.abs(box[side] - is[i][side]) < 1.5, `${options.viewport.width} after ${beat.id}: ${side} ${box[side]} -> ${is[i][side]}`); });
        }
        assert.deepEqual(errors, []);
        await ctx.close();
      }
    });

    await t.test("a picture is the same from either side: mid cut, mid pull, the strip and its polar curve half round, the neck running, the rod cracking", async () => {
      for (const options of [DESKTOP, PHONE]) {
        const { ctx, page, errors } = await open(options, URL_CS);
        await ready(page);
        const beats = await beatTimes(page), clip = await stageClip(page);
        await page.evaluate(() => window.__caseTour.pause());
        for (const time of [beats.directions + 0.8, beats.gauge + 1.1, beats.angle + 0.9, beats.film + 1.0, beats.setup + 1.8, beats.inputs + 0.9, beats.result + 2.2, beats.cut + 4, beats.md + 4, beats.three + 7.5, beats.angle + 4.4, beats.film + 6, beats.failure + 2.25, beats.failure + 3.6]) {
          const shots = [], places = [];
          for (const away of [-2, 3]) { for (const at of [time + away, time]) { await page.evaluate((x) => window.__caseTour.seekTime(x), at); await sleep(400); } shots.push(await page.screenshot({ clip }));
            places.push(await page.evaluate(async () => { const r = window.__caseTourRender; return JSON.stringify(["strip", "lower_grip", "upper_grip", "mt-film", "mt-film-edges", "mt-rod-whole", "mt-rod-left", "mt-rod-right", "mt-nose", "mt-head", "mt-cloth-strip"].map((name) => (r.partVisible(name) ? [name, r.partPose(name), r.partSums(name)] : name)).concat(r.toolState().live)); })); }
          assert.equal(places[0], places[1], `${options.viewport.width} at ${time.toFixed(2)}: every part's place and points, and the view, to the last digit`);
          const diff = await pixelDiff(page, ...shots);
          assert.ok(shots[0].equals(shots[1]) || same(diff), `${options.viewport.width} at ${time.toFixed(2)}: ${JSON.stringify(diff)}`);
        }
        assert.deepEqual(errors, []);
        await ctx.close();
      }
    });


    await t.test("the curve ends where the crosshead is: strain, stress and force at any time are the record's at that travel", async () => {
      const { ctx, page, errors } = await open(LAPTOP, URL_CS); await ready(page); const beats = await beatTimes(page); await page.evaluate(() => window.__caseTour.pause());
      for (const [id, at, name] of [["md", 3, "MD-1"], ["md", 5, "MD-1"], ["three", 3, "TD-1"], ["three", 8, "45-1"], ["film", 4, "LDPE-1"], ["film", 7, "LDPE-1"], ["failure", 3, "rod"], ["failure", 6, "rod"]]) {
        await page.evaluate((x) => window.__caseTour.seekTime(x), beats[id] + at); await sleep(350);
        const got = await page.evaluate(async (specimen) => { const live = window.__caseTourRender.toolState().live, { SPECIMENS, RODS } = await import("/project-model-tour-materialTest-data-20261227.js"), { loadAt, TOUCH } = await import("/project-model-tour-materialTest-shapes-20261227.js"), { NOSE_DOWN } = await import("/project-model-tour-materialTest-setup-20261227.js");
          const s = SPECIMENS[specimen], [x, y] = live.curves[specimen], travel = s ? live.lift : NOSE_DOWN - live.lift; return { x, y, wantX: s ? 100 * travel / s.gauge : travel, wantY: s ? loadAt(s.at, travel) / (s.width * s.thickness) : loadAt(RODS[4], travel + TOUCH[4]) }; }, name);
        assert.ok(Math.abs(got.x - got.wantX) < 1e-6 && Math.abs(got.y - got.wantY) < 1e-6, `${id} + ${at}: ${JSON.stringify(got)}`);
      }
      assert.deepEqual(errors, []); await ctx.close();
    });

    await t.test("without the tour's own files: the machine alone, and the tour still runs", async () => {
      const { ctx, page, errors } = await open(DESKTOP, URL_CS, { route: { match: KITS, handler: (route) => route.fulfill({ status: 404, body: "" }) } });
      await until(page, () => window.__caseTour?.getState().ready, 40000); await sleep(5000);
      const beats = await beatTimes(page);
      await page.evaluate(() => window.__caseTour.pause());
      for (const [id, at] of [["gauge", 3.2], ["setup", 4], ["failure", 5]]) {
        await page.evaluate((x) => window.__caseTour.seekTime(x), beats[id] + at); await sleep(500);
        assert.equal(await visible(page, "load_cell"), true, `${id}: the machine`);
        for (const piece of ["mt-caliper", "mt-fixture", "mt-nose", "mt-head"]) assert.ok(!(await visible(page, piece)), `${id}: ${piece}`);
      }
      assert.ok(errors.every((text) => /404|Failed to load|Model tour|case-tour/.test(text)), JSON.stringify(errors));
      await ctx.close();
    });

    await t.test("phone: two chapters and one timeline; a drag over the stage scrolls the page without pausing; a tap pauses", async () => {
      const { ctx, page, errors } = await open(PHONE, URL_CS);
      await until(page, () => window.__caseTour?.getState().playing && window.__caseTour.getState().t > 1.5, 40000);
      const nav = await page.evaluate(() => { const box = (n) => { const r = n.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.width), Math.round(r.height)]; };
        return { segments: [...document.querySelectorAll(".tour-segments:not([hidden]) .tour-segment")].map(box), chapters: [...document.querySelectorAll(".tour-chapter")].map((n) => [n.textContent.trim(), ...box(n)]), beats: window.__caseTour.timeline.chapters.map(({ count }) => count) }; });
      assert.deepEqual(nav.chapters.map(([name]) => name), ["Tension", "Bending"]);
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
      assert.equal(s.mode, "static"); assert.match(s.instructions, /^The steps of the testing machine model, in two chapters, Tension \(eight steps\) and Bending \(four steps\), are listed below\.$/); assert.equal(s.shown, s.steps);
      assert.match(s.cover, /home-models-20270118\/materialTest-wide-/);
      assert.equal(requests.filter(({ url }) => /studio-motion\/material/.test(url)).length, 0, "no model requests");
      assert.deepEqual(errors, []);
      await ctx.close(); await bare.close();
    });

    await t.test("the pinned story keeps its own model and cover and never loads the tour", async () => {
      const { ctx, page, errors, requests } = await open(DESKTOP, "project-3d.html?project=materialTest&story=classic");
      await sleep(6000);
      assert.equal(await page.evaluate(() => Boolean(window.__caseTour)), false);
      assert.ok(requests.some(({ url }) => /studio-motion\/materialTest\/manifest/.test(url)), "its own model");
      assert.equal(requests.filter(({ url }) => /(studio-motion|model-tour)\/material-test-(20261227|20270118)|project-model-tour-(materialTest|render|toolkit)/.test(url)).length, 0, "nothing of the tour");
      assert.deepEqual(errors, []);
      await ctx.close();
    });

    await t.test("the 3D page runs the same tour", async () => {
      const { ctx, page, errors } = await open(DESKTOP, "project-3d.html?project=materialTest");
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
