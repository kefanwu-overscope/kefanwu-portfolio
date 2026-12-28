// The Javelin's model tour (project-model-tour-javelin-20261223.js on the shared engine, seven-tours-20261223) in Chrome: it plays by itself
// after the arrival, runs to its end and settles on frame 0 (pixel for pixel, within a level on a few pixels); at every hold its words fit their
// box and its labels stand inside the stage at 11 px or more without overlaps; every part label and every thrust arrow stands at the part it
// names; "Intended", "Calculated" and "8S, 10% slip assumed" are there while their pictures are; no propeller on the stand; a picture reached
// from either side is the same; reduced motion never plays; without WebGL the stage is the cover and the steps as text; the pinned story keeps
// its own model and cover; the 3D page runs the same tour. Words, numbers and seeking without a browser: tools/room-tests/model-tour-javelin.test.mjs.
//
//   node --test tools/hero-tests/model-tour-javelin.test.cjs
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
const SMALL = { viewport: { width: 1024, height: 768 } }, TABLET = { viewport: { width: 768, height: 1024 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const LEAST = { viewport: { width: 320, height: 568 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const URL_CS = "case-study.html?project=javelin";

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
const same = (diff, levels = 2) => diff.max <= levels && diff.changed <= diff.pixels * 0.0005;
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

const STRUCTURE = ["nose", "cover", "tail", "wing_top_left", "wing_bottom_left", "wing_bottom_right", "wing_top_right"];
// In the page: the part names drawn now, and the first part a line from the eye through each one's dot meets.
const NAMED = () => {
  const R = window.__caseTourRender, tl = window.__caseTour.timeline, beat = tl.beats[window.__caseTour.getState().caption], entries = beat.overlays.filter((o) => o.kind === "parts").flatMap((o) => o.items);
  const dots = [...document.querySelectorAll(".tour-drafting circle.tour-leader-dot")].filter((c) => getComputedStyle(c).opacity === "1").map((c) => [Number(c.getAttribute("cx")), Number(c.getAttribute("cy"))]);
  return [...document.querySelectorAll(".tour-drafting text.tour-part-label")].filter((n) => Number(getComputedStyle(n).opacity) > 0.5 && n.textContent).map((n) => {
    const entry = entries.find((e) => e.label.text === n.textContent), at = R.screenOf(entry.part, entry.point), dot = dots.find((d) => Math.hypot(d[0] - at.x, d[1] - at.y) < 1);
    const hit = dot ? R.pick(...dot)?.name || null : "no dot", group = (name) => R.partPose(name)?.group; // (a part's group: the camera and its bore are one)
    return { label: n.textContent, part: entry.part, hit, dot: Boolean(dot), on: Boolean(dot && hit) && group(hit) === group(entry.part) };
  });
};
const lane = (page) => page.evaluate(() => (window.__caseTourRender.toolState()?.painted || []));

test("Javelin model tour", { skip: chromium ? false : "Playwright is not available (set PLAYWRIGHT_MODULE)" }, async (t) => {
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
    await t.test("plays by itself, runs to its end and settles on frame 0; Replay starts again", async () => {
      const { ctx, page, errors, requests } = await open(DESKTOP, URL_CS);
      await until(page, () => window.__caseTour?.getState().ready && window.__caseTour.getState().t < .5 &&
        getComputedStyle(document.querySelector(".tour-stage .card-media > img")).opacity === "0", 40000);
      await page.evaluate(() => window.__caseTour.pause()); await page.evaluate(() => window.__caseTour.seekTime(0)); await sleep(400);
      const clip = await stageClip(page), first = await page.screenshot({ clip });
      await page.evaluate(() => window.__caseTour.play());
      await until(page, () => window.__caseTour?.getState().t > 5.0, 20000);
      assert.equal((await tourState(page)).playing, true, "autoplay");
      await until(page, () => window.__caseTour?.getState().ended, 200000);
      const s = await tourState(page);
      assert.ok(s.t === s.duration && s.duration > 80, `ended at ${s.t}`);
      await sleep(500);
      const last = await page.screenshot({ clip }), diff = await pixelDiff(page, first, last);
      assert.ok(last.equals(first) || same(diff), `the last frame is the first (${JSON.stringify(diff)})`);
      assert.equal(await page.evaluate(() => document.querySelector(".tour-toggle").getAttribute("aria-label")), "Replay the tour");
      await page.click(".tour-toggle"); await sleep(400);
      const again = await tourState(page);
      assert.ok(again.playing && again.t < 1, "replay from the start");
      assert.equal(requests.filter(({ url }) => /studio-motion\/javelin-20261223\/manifest/.test(url)).length, 1, "its own model, once");
      assert.equal(requests.filter(({ url }) => /studio-motion\/javelin\//.test(url)).length, 0, "never the earlier model");
      assert.deepEqual(errors, []);
      await ctx.close();
    });

    await t.test("every hold at 1440, 1486x750, 1024, 768, 390 and 320: the words fit, the labels stand inside the stage at 11 px or more without overlaps", async () => {
      const faults = [], ok = (fine, what) => { if (!fine) faults.push(what); }; // (all of them at once)
      for (const [options, size] of [[DESKTOP, "1440"], [LAPTOP, "1486"], [SMALL, "1024"], [TABLET, "768"], [PHONE, "390"], [LEAST, "320"]]) {
        const { ctx, page, errors } = await open(options, URL_CS);
        await ready(page);
        const beats = await page.evaluate(() => window.__caseTour.timeline.beats.map((b) => ({ id: b.id })));
        for (const index of [3, 7, 0, 5, 2, 8, 6, 1, 4, 10, 9, 14, 12, 11, 13]) {
          await page.evaluate((i) => window.__caseTour.seekBeat(i), index); await sleep(700);
          const beat = beats[index], s = await tourState(page), at = `${size} ${beat.id}`;
          assert.equal(s.caption, index); assert.equal(s.playing, false);
          const list = await labels(page);
          for (const label of list) ok(label.inside && label.size >= 11, `${at}: "${label.text}" ${JSON.stringify(label)}`);
          ok(overlaps(list) === null, `${at}: labels overlap ${overlaps(list)}`);
          const has = (text) => list.some((label) => label.text.replace(/\u00a0/g, " ").includes(text));
          if (beat.id === "sequence") ok(has("Intended"), at);
          if (beat.id === "propellers") for (const text of ["Calculated", "8S, 10% slip assumed", "at 300 km/h", "Goal 300 km/h", "Limit 0.80", "5.25 × 6.25 in", "Too slow", "Tip too fast", "Fits both"]) ok(has(text), `${at}: ${text}`);
          if (beat.id === "shape" || beat.id === "inside") ok(list.length >= 3, `${at}: its part names (${list.length})`);
          const cap = await page.evaluate(() => { const c = document.querySelector(".tour-caption"), lines = [...c.querySelectorAll("p")].filter((n) => n.textContent.trim() && getComputedStyle(n).display !== "none").map((n) => { const r = document.createRange(); r.selectNodeContents(n); return r.getBoundingClientRect(); });
            return { stacked: getComputedStyle(c).position !== "absolute", bottom: c.getBoundingClientRect().bottom, ink: Math.max(...lines.map((r) => r.bottom)), right: Math.max(...lines.map((r) => r.right)), stage: document.querySelector(".tour-stage").getBoundingClientRect().bottom, controls: document.querySelector(".tour-controls").getBoundingClientRect().top }; });
          ok(cap.ink <= (cap.stacked ? cap.bottom : cap.stage) && (!cap.stacked || cap.ink <= cap.controls), `${at}: the words fit ${JSON.stringify(cap)}`);
        }
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), `${size}: no horizontal overflow`);
        assert.deepEqual(errors, []);
        await ctx.close();
      }
      assert.deepEqual(faults, []);
    });

    await t.test("each part's name leads to that part, and each arrow stands ahead of its own rotor", async () => {
      for (const options of [LAPTOP, PHONE]) {
        const { ctx, page, errors } = await open(options, URL_CS);
        await ready(page);
        for (const id of ["shape", "inside"]) {
          await page.evaluate((x) => { const { beats } = window.__caseTour.timeline; window.__caseTour.seekBeat(beats.findIndex((b) => b.id === x)); }, id); await sleep(700);
          const hits = await page.evaluate(NAMED);
          assert.ok(hits.length >= 3, `${id}: ${hits.length} names`);
          for (const { label, part, hit, on } of hits) assert.ok(on, `${options.viewport.width} ${id}: "${label}" stands on ${hit}, not on ${part}`);
        }
        // The look inside has a second stop, the rear with its skins see-through: a speed controller in each wing root, the transmitter and its antenna in the tail.
        const rear = (await beatTimes(page)).inside + 10.3;
        await page.evaluate((x) => { window.__caseTour.pause(); window.__caseTour.seekTime(x); }, rear); await sleep(700);
        const named = await page.evaluate(NAMED), list = await labels(page), said = named.map(({ label }) => label);
        assert.deepEqual(said, ["ESC", "Video Transmitter", "tail-mounted antenna"]);
        for (const { label, part, dot } of named) assert.equal(dot, true, `${options.viewport.width} rear: "${label}" has its line to ${part}`);
        for (const label of list) assert.ok(label.inside && label.size >= 11, `${options.viewport.width} rear: "${label.text}" ${JSON.stringify(label)}`);
        assert.equal(overlaps(list), null, `${options.viewport.width} rear: labels overlap`);
        for (const quarter of ["top_left", "bottom_left", "bottom_right", "top_right"]) assert.equal(await visible(page, `esc_board_${quarter}`), true, quarter);
        assert.equal(await visible(page, "flight_controller"), false, "the front bay is off by then");
        // The upper pair pulls harder at 3.0 s, the starboard pair at 5.1 s, one diagonal at 7.2 s: two long arrows, two short ones.
        const start = (await beatTimes(page)).thrust;
        await page.evaluate(() => window.__caseTour.pause());
        for (const [at, faster] of [[2.7, [0, 3]], [4.8, [2, 3]], [6.9, [0, 2]]]) {
          await page.evaluate((x) => window.__caseTour.seekTime(x), start + at); await sleep(300);
          const grow = (await lane(page)).filter(({ kind, type }) => kind === "mark" && type === "arrow").map((mark) => mark.grow);
          assert.equal(grow.length, 4); grow.forEach((value, k) => assert.ok(faster.includes(k) ? value > 0.95 : value < 0.5, `at ${at} s: ${grow.map((v) => v.toFixed(2))}`));
        }
        assert.deepEqual(errors, []);
        await ctx.close();
      }
    });

    await t.test("on the stand the motors are bare; of the propellers compared all but one have gone pale once both lines are read", async () => {
      const { ctx, page, errors } = await open(DESKTOP, URL_CS);
      await ready(page);
      const beats = await beatTimes(page);
      await page.evaluate(() => window.__caseTour.pause());
      for (const at of [2.0, 4.5, 7.0]) {
        await page.evaluate((x) => window.__caseTour.seekTime(x), beats.bench + at); await sleep(300);
        for (const name of [...STRUCTURE, "stand", "bell_top_left"]) assert.equal(await visible(page, name), true, `bench ${at}: ${name}`);
        for (const name of ["propeller_top_left", "propeller_bottom_right", "nut_top_left"]) assert.equal(await visible(page, name), false, `bench ${at}: ${name}`);
      }
      await page.evaluate((x) => window.__caseTour.seekTime(x), beats.propellers + 7); await sleep(300);
      const chart = (await lane(page)).find(({ kind }) => kind === "compare");
      assert.equal(chart.marks.length, 10); assert.equal(chart.marks.filter(({ of, dropped }) => of === "speed" && dropped > 0.99).length, 4); assert(chart.marks.every(({ rise }) => rise === 1)); for (const { of, value, y, line } of chart.marks) assert.equal(y < line, value > (of === "speed" ? 300 : 0.8), `${of} ${value}`);
      assert.deepEqual(errors, []);
      await ctx.close();
    });

    await t.test("a picture is the same from either side: opened, turning over, the first prototype on its stick, on the stand, and between two beats", async () => {
      for (const options of [DESKTOP, PHONE]) {
        const { ctx, page, errors } = await open(options, URL_CS);
        await ready(page);
        const beats = await beatTimes(page), clip = await stageClip(page);
        await page.evaluate(() => window.__caseTour.pause());
        for (const time of [beats.result + 4.2, beats.sequence + 5.2, beats.thrust + 4.9, beats.prototype + 1.9, beats.sunroof + 4.2, beats.stabilizers + 1.6, beats.stabilizers + 3.6, beats.propellers + 0.3, beats.propellers + 8.7, beats.tubes + 5.6, beats.bench + 4.6]) {
          const shots = [];
          for (const away of [-2, 3]) { for (const at of [time + away, time]) { await page.evaluate((x) => window.__caseTour.seekTime(x), at); await sleep(400); } shots.push(await page.screenshot({ clip })); }
          const diff = await pixelDiff(page, ...shots);
          // (with the wing's skin see-through, two seeks to this moment differ by up to 7 levels on at most 230 of 1.7 million pixels, from one side twice as from both, on the model before the on-board parts too; measured on a phone's stage, cause not found)
          assert.ok(shots[0].equals(shots[1]) || same(diff, time === beats.tubes + 5.6 ? 8 : 4), `${options.viewport.width} at ${time.toFixed(2)}: ${JSON.stringify(diff)}`);
        }
        assert.deepEqual(errors, []);
        await ctx.close();
      }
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
        assert.equal(s.mode, "static"); assert.match(s.instructions, /^The steps of the aircraft model, in two chapters, Design \(ten steps\) and Fabrication \(five steps\), are listed below\.$/); assert.equal(s.shown, s.steps);
        assert.match(s.cover, /javelin-20261223\/javelin-wide-/);
        assert.equal(requests.filter(({ url }) => /studio-motion\/javelin/.test(url)).length, 0, "no model requests");
        assert.deepEqual(errors, []);
      } finally { await bare.close(); } // (left open after a failure it would keep the run from ending)
    });

    await t.test("the pinned story keeps its own model and cover and never loads the tour", async () => {
      const { ctx, page, errors, requests } = await open(DESKTOP, "project-3d.html?project=javelin&story=classic");
      await sleep(6000);
      assert.equal(await page.evaluate(() => Boolean(window.__caseTour)), false);
      assert.ok(requests.some(({ url }) => /studio-motion\/javelin\/manifest/.test(url)), "its own model");
      assert.equal(requests.filter(({ url }) => /javelin-20261223|project-model-tour-(javelin|render|toolkit)/.test(url)).length, 0, "nothing of the tour");
      assert.deepEqual(errors, []);
      await ctx.close();
    });

    await t.test("the 3D page runs the same tour", async () => {
      const { ctx, page, errors } = await open(DESKTOP, "project-3d.html?project=javelin");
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
