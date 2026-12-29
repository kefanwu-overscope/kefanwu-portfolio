// The Mk.7 driver seat's model tour (project-model-tour-seat-20261223.js on the shared engine, seven-tours-20261223) in Chrome: it plays by itself
// after the arrival, runs to its end and settles on frame 0 (pixel for pixel, within a level on a few pixels); torch, table and bender are asked
// for once, after the tour has started, and are there before the first beat that shows them; at every hold its words fit their box, no label is
// under 11 px, and each leader ends on the part it names; each making beat shows what it speaks of, and one workpiece only; a picture reached
// from either side is the same, the cut, the bend and the straps too; the seat wears its own finishes in the tour, on the 3D page and when it
// fades; when the machines never come the sheet is cut and bent without them; reduced motion never plays; without WebGL the stage is the cover
// and the steps as text; the pinned story keeps its own model. Words, numbers and seeking without a browser: tools/room-tests/model-tour-seat.test.mjs.
//
//   node --test tools/hero-tests/model-tour-seat.test.cjs
//   (Playwright with Chrome: set PLAYWRIGHT_MODULE to its folder if it is not resolvable as "playwright"; MODEL_TOUR_PORT chooses the local
//   server's port (default: any free port). Without Playwright it is skipped. About 5 minutes: one full tour.)
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const http = require("http");
const path = require("path");
const { isDeepStrictEqual } = require("node:util");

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
const URL_CS = "case-study.html?project=seat";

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
const same = (diff, levels = 2) => diff.max <= 1 || (diff.max <= levels && diff.changed <= diff.pixels * 0.0005);
// What the graphics card is given for a frame: every draw to the page's canvas with its program and all of its uniforms, of the last frame
// drawn: window.__drawn (as in model-tour-engine.test.cjs).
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

const SHEET = "Seat sheet", FOLD = "fold-faces", MACHINES = /model-tour\/seat-mk7-20261224\/(plasma-cutter|sheet-bender)/;

test("Driver seat model tour", { skip: chromium ? false : "Playwright is not available (set PLAYWRIGHT_MODULE)" }, async (t) => {
  const server = await startServer();
  const browser = await chromium.launch({ channel: "chrome", headless: true, args: ARGS });
  const open = async (options, url, { launch, route, init } = {}) => {
    const ctx = await (launch || browser).newContext(options);
    if (route) await ctx.route(route.match, route.handler);
    if (init) await ctx.addInitScript(init);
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
      assert.ok(s.t === s.duration && s.duration > 78 && s.duration <= 102, `ended at ${s.t}`);
      await sleep(500);
      const last = await page.screenshot({ clip }), diff = await pixelDiff(page, first, last);
      assert.ok(last.equals(first) || same(diff), `the last frame is the first (${JSON.stringify(diff)})`);
      assert.equal(await page.evaluate(() => document.querySelector(".tour-toggle").getAttribute("aria-label")), "Replay the tour");
      await page.click(".tour-toggle"); await sleep(400);
      const again = await tourState(page);
      assert.ok(again.playing && again.t < 1, "replay from the start");
      assert.equal(requests.filter(({ url }) => /studio-motion\/seat-mk7-20270118\/manifest/.test(url)).length, 1, "its own model, once");
      assert.equal(requests.filter(({ url }) => /studio-motion\/seat\//.test(url)).length, 0, "never the earlier model");
      assert.equal(requests.filter(({ url }) => MACHINES.test(url)).length, 2, "each machine once");
      assert.deepEqual(errors, []);
      await ctx.close();
    });

    await t.test("every hold at 1440, 1486x750, 1024, 768, 390 and 320: the words fit, the labels stand inside the stage at 11 px or more without overlaps", async () => {
      const faults = [], ok = (fine, what) => { if (!fine) faults.push(what); }; // (all of them at once)
      for (const [options, size] of [[DESKTOP, "1440"], [LAPTOP, "1486"], [SMALL, "1024"], [TABLET, "768"], [PHONE, "390"], [LEAST, "320"]]) {
        const { ctx, page, errors } = await open(options, URL_CS);
        await ready(page);
        const beats = await page.evaluate(() => window.__caseTour.timeline.beats.map((b) => ({ id: b.id, leader: b.leader?.name || null })));
        for (const index of [3, 7, 0, 5, 8, 2, 6, 1, 4]) {
          await page.evaluate((i) => window.__caseTour.seekBeat(i), index); await sleep(700);
          const beat = beats[index], s = await tourState(page), at = `${size} ${beat.id}`;
          assert.equal(s.caption, index); assert.equal(s.playing, false);
          const list = await labels(page);
          for (const label of list) ok(label.inside && label.size >= 11, `${at}: "${label.text}" ${JSON.stringify(label)}`);
          ok(overlaps(list) === null, `${at}: labels overlap ${overlaps(list)}`);
          const planned = ["analysis", "cornering"].includes(beat.id) ? 5 : 0; ok(list.length === planned, `${at}: ${planned} labels are planned (${list.length})`); // (the legend's three, the load's, the fixtures')
          if (beat.leader) { // the line ends on the part it names: a spot beside its point, from the eye, meets that part first
            const hit = await page.evaluate((name) => { const R = window.__caseTourRender, beat = window.__caseTour.timeline.beats.find((b) => b.id === name), narrow = getComputedStyle(document.querySelector(".tour-caption")).position !== "absolute", p = R.screenOf(beat.leader.name, (narrow && beat.leader.phonePoint) || beat.leader.point);
              return { parts: [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]].map(([x, y]) => R.pick(p.x + x, p.y + y)?.name || null), x: p.x, y: p.y }; }, beat.id);
            ok(hit.parts.includes(beat.leader), `${at}: the leader ends on ${beat.leader}, there is ${JSON.stringify(hit)}`);
          }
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

    await t.test("the machines come after the start and before they are needed; each beat shows what it speaks of, one workpiece at a time", async () => {
      const { ctx, page, errors, requests } = await open(LAPTOP, URL_CS);
      await until(page, () => window.__caseTour?.getState().playing && window.__caseTour.getState().t > 0.05, 40000);
      const started = Date.now();
      await until(page, () => ["plasma-cutter", "sheet-bender"].every((id) => window.__caseTourRender.assetState().files[id] === "ready"), 40000);
      const at = await page.evaluate(() => window.__caseTour.getState().t); assert.ok(at < (await beatTimes(page)).cutting, `ready at ${at}`);
      const asked = requests.filter(({ url }) => MACHINES.test(url)); assert.ok(asked.length === 2 && asked.every((request) => request.at > started - 600), "asked for once the tour runs");
      await ready(page); await page.evaluate(() => window.__caseTour.pause());
      const beats = await beatTimes(page);
      const see = async (id, local, there, gone) => { await page.evaluate((x) => window.__caseTour.seekTime(x), beats[id] + local); await sleep(350); for (const name of there) assert.equal(await visible(page, name), true, `${id} ${local}: ${name}`); for (const name of gone) assert.equal(await visible(page, name), false, `${id} ${local}: no ${name}`); };
      const pad = "Pad, back", strap = "tour-strap-left", bar = "Cross tube, under", torch = "plasma-torch", table = "plasma-table", raw = "plasma-raw", head = "bender-bar-long", bed = "bender-bed", screw = "Pan screw 1", buckle = "Buckle";
      await see("result", 3.7, [SHEET, pad, screw], [FOLD, strap, torch, bed, buckle]);
      await see("pads", 3.0, [SHEET, pad], [FOLD, strap, torch, bed]);
      await see("support", 4, [SHEET], [pad, FOLD, strap]);
      await see("analysis", 5.6, [SHEET], [pad, FOLD, strap, bar, screw, "Hip bead, left"]);
      const whole = await page.evaluate(() => window.__caseTourRender.fieldState()); assert.equal(whole.skinsVisible, 2, "the field, on the sheet and its edges");
      await see("cornering", 6.2, [SHEET, "Hip bead, left"], [pad, FOLD, strap, bar, screw]);
      assert.equal(await page.evaluate(() => window.__caseTourRender.fieldState().skinsVisible), 4, "the second load's, its hip beads with it");
      await see("belts", 7.4, [SHEET, strap, bar], [pad, FOLD, torch]);
      assert.equal(await page.evaluate(() => window.__caseTourRender.fieldState().skinsVisible), 0, "and only there");
      await see("cutting", 3, [FOLD, raw, torch, table, "tour-point"], [SHEET, bed, strap, bar, screw]);
      await see("cutting", 11, [FOLD], [SHEET, raw, torch, "tour-point"]);
      await see("bending", 5, [FOLD, bed, head], [SHEET, table, raw, screw]);
      await see("bending", 11.5, [FOLD], [SHEET, bed, head, table]);
      await see("bending", 13.15, [bar], [SHEET, bed, screw]);
      await see("mounting", 0.15, [bar], [SHEET, FOLD, screw]);
      await see("mounting", 5.3, [SHEET, bar, screw], [FOLD, pad, bed]);
      await see("status", 5, [SHEET, pad, buckle, screw], [FOLD, bed, strap]);
      assert.deepEqual(errors, []);
      await ctx.close();
    });

    // (whole; that a part half gone still wears its finish shows in "nothing pops": a finish lost as the fade begins would change the picture at once)
    await t.test("the seat wears its own finishes, on both pages", async () => {
      for (const url of [URL_CS, "project-3d.html?project=seat"]) {
        const { ctx, page, errors } = await open(LAPTOP, url);
        await ready(page);
        const beats = await beatTimes(page), clip = await stageClip(page); await page.evaluate(() => window.__caseTour.pause());
        // Without its finish the sheet is one even grey and the pads are plain: the middle of the back spreads over many levels, and stays below the page's white.
        const levels = (shot) => page.evaluate(async (data) => { const image = new Image(); await new Promise((done) => { image.onload = done; image.src = `data:image/png;base64,${data}`; }); const c = document.createElement("canvas"); c.width = image.naturalWidth; c.height = image.naturalHeight; const g = c.getContext("2d"); g.drawImage(image, 0, 0); const p = g.getImageData(0, 0, c.width, c.height).data, all = []; for (let i = 0; i < p.length; i += 4) if (p[i] < 235 && Math.abs(p[i] - p[i + 2]) < 6) all.push(p[i]); all.sort((a, b) => a - b); return { low: all[Math.floor(all.length * 0.3)], high: all[Math.floor(all.length * 0.9)], many: all.length }; }, shot.toString("base64"));
        await page.evaluate((x) => window.__caseTour.seekTime(x), beats.support + 3); await sleep(500);
        const whole = await levels(await page.screenshot({ clip })); assert.ok(whole.high - whole.low > 45 && whole.many > 20000, JSON.stringify(whole));
        assert.deepEqual(errors, []);
        await ctx.close();
      }
    });

    // The mean change of the stage from one picture to the next, a thirtieth of a second apart, in levels, against that of the two pictures
    // before and the two after: pads, trim, belts, seat and frame that come or go at once change it by 2 to 18 where the rest changes it by
    // 0.1 to 0.8; whatever moves or fades does not stand out from its neighbours.
    await t.test("nothing pops: pads, trim, belts, seat and frame come and go by fading", async () => {
      const { ctx, page, errors } = await open(PHONE, URL_CS);
      await ready(page);
      const beats = await beatTimes(page), clip = await stageClip(page);
      await page.evaluate(() => window.__caseTour.pause());
      const grey = async () => page.evaluate(async (data) => { const image = new Image(); await new Promise((done) => { image.onload = done; image.src = `data:image/png;base64,${data}`; }); const c = document.createElement("canvas"); c.width = 195; c.height = Math.round(195 * image.naturalHeight / image.naturalWidth); const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(image, 0, 0, c.width, c.height);
        const p = g.getImageData(0, 0, c.width, c.height).data, now = new Float32Array(p.length / 4), was = window.__was; for (let i = 0; i < now.length; i++) now[i] = 0.3 * p[4 * i] + 0.59 * p[4 * i + 1] + 0.11 * p[4 * i + 2]; window.__was = now; return was ? now.reduce((sum, v, i) => sum + Math.abs(v - was[i]), 0) / now.length : 0; }, (await page.screenshot({ clip })).toString("base64"));
      for (const [id, from, to] of [["result", 1.6, 2.8], ["pads", 5.6, 7.3], ["analysis", 0, 1.4], ["analysis", 7.6, 8.8], ["cornering", 0, 1.4], ["cornering", 8.8, 10], ["belts", 8.8, 9.6], ["mounting", 0, 1.4], ["status", 0, 2.4], ["status", 3.2, 4.2], ["status", 6.1, 9.0]]) {
        await page.evaluate(() => { window.__was = null; }); const steps = [];
        for (let at = from; at < to; at += 1 / 30) { await page.evaluate((x) => { window.__caseTour.seekTime(x); return new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))); }, beats[id] + at); steps.push([at, await grey()]); }
        for (let k = 3; k < steps.length - 2; k++) { const near = [k - 2, k - 1, k + 1, k + 2].map((i) => steps[i][1]).sort((a, b) => a - b), usual = (near[1] + near[2]) / 2; assert.ok(steps[k][1] < 3 * usual + 0.8, `${id} at ${steps[k][0].toFixed(2)}: the picture changes by ${steps[k][1].toFixed(2)} levels at once, by ${usual.toFixed(2)} around it`); }
      }
      assert.deepEqual(errors, []);
      await ctx.close();
    });

    await t.test("a picture is the same from either side: opened, pads off, straps on their way, half cut, half bent, screws turning", async () => {
      for (const options of [DESKTOP, PHONE]) {
        const { ctx, page, errors } = await open(options, URL_CS, { init: RECORD });
        await ready(page);
        const beats = await beatTimes(page), clip = await stageClip(page);
        await page.evaluate(() => window.__caseTour.pause());
        for (const time of [beats.result + 2.4, beats.pads + 2.2, beats.support + 3.1, beats.analysis + 5.6, beats.cornering + 6.2, beats.belts + 4.6, beats.cutting + 3.1, beats.cutting + 7.4, beats.bending + 4.9, beats.bending + 10.4, beats.mounting + 4.3, beats.status + 2.9]) {
          const shots = [], drawn = [];
          for (const away of [-2, 3]) { for (const at of [time + away, time]) { await page.evaluate((x) => window.__caseTour.seekTime(x), at); await sleep(400); } shots.push(await page.screenshot({ clip })); drawn.push(await page.evaluate(() => window.__drawn)); }
          const diff = await pixelDiff(page, ...shots);
          // (one picture may be further off, the pads half there on a phone, and only where the card was given the same draws to the last digit: from
          // those this machine's still gives edges seen through the fading pads one of two values, 1,000 to 1,700 of them, all but 5 by 1 or 2 levels
          // and those by 7, the same way reached twice as much as from the other side; 2026-12-24, ten times: up to 10 levels from the same side too)
          assert.ok(drawn[0]?.length > 0, "the draws were recorded");
          // (on a desktop too since the pads are modelled cushions: 570 to 890 pixels by 1 or 2 levels, three times from each side, as much from the same side as
          // from the other, and as much with ?stage=off; 2026-12-28)
          const noise = time === beats.result + 2.4 && isDeepStrictEqual(...drawn) && diff.max <= 16 && diff.changed <= diff.pixels * 0.0015;
          // (the coloured sheet: reached again from the same side it also differs in 70 to 450 edge pixels, once in fourteen times by 23 levels, with the same draws)
          const edges = [beats.analysis + 5.6, beats.cornering + 6.2].includes(time) && isDeepStrictEqual(...drawn) && diff.max <= 32 && diff.changed <= diff.pixels * 0.0005;
          assert.ok(shots[0].equals(shots[1]) || same(diff, 4) || noise || edges, `${options.viewport.width} at ${time.toFixed(2)}: ${JSON.stringify(diff)}`);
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
      await page.click('.tour-segment[data-beat="2"]'); await sleep(900);
      const clip = await stageClip(page), a = await page.screenshot({ clip }); await sleep(300);
      assert.ok(a.equals(await page.screenshot({ clip })), "a still");
      assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector(".tour-title")).opacity), "1");
      assert.deepEqual(errors, []);
      await ctx.close();
    });

    await t.test("when the machines never come the sheet is still cut and bent, and the words go on", async () => {
      const { ctx, page, errors } = await open(LAPTOP, URL_CS, { route: { match: MACHINES, handler: (route) => route.abort() } });
      await until(page, () => window.__caseTour?.getState().ready, 40000);
      await until(page, () => window.__caseTourRender?.assetState?.().files["plasma-cutter"] === "failed", 40000);
      await page.evaluate(() => window.__caseTour.pause());
      const beats = await beatTimes(page);
      for (const [id, at, there] of [["cutting", 3, FOLD], ["cutting", 8, FOLD], ["bending", 5, FOLD], ["bending", 10.5, FOLD], ["mounting", 6, SHEET]]) {
        await page.evaluate((x) => window.__caseTour.seekTime(x), beats[id] + at); await sleep(400);
        assert.equal(await visible(page, there), true, `${id}: ${there}`);
        for (const name of ["plasma-torch", "plasma-table", "bender-bed"]) assert.notEqual(await visible(page, name), true, `${id}: no ${name}`);
        assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector(".tour-title")).opacity), "1", id);
      }
      assert.ok(errors.every((text) => /ERR_FAILED|Failed to load resource/.test(text)), errors.join("; "));
      await ctx.close();
    });

    await t.test("without WebGL: the cover and the steps as text; the model is never requested", async () => {
      const bare = await chromium.launch({ channel: "chrome", headless: true, args: ["--disable-webgl", "--disable-webgl2"] });
      try {
        const { ctx, page, errors, requests } = await open(DESKTOP, URL_CS, { launch: bare });
        await sleep(2500);
        const s = await page.evaluate(() => ({ mode: document.querySelector(".case-animation-host").dataset.tourMode, instructions: document.querySelector("#tour-instructions").textContent, steps: Number(document.querySelector(".case-tour").dataset.tourSteps),
          shown: [...document.querySelectorAll(".tour-beats li")].filter((li) => li.getBoundingClientRect().height > 0).length, cover: document.querySelector(".tour-stage .card-media > img").currentSrc }));
        assert.equal(s.mode, "static"); assert.match(s.instructions, /^The steps of the driver seat model, in two chapters, Design \(six steps\) and Fabrication \(four steps\), are listed below\.$/); assert.equal(s.shown, s.steps);
        assert.match(s.cover, /home-models-20270118\/seat-wide-/);
        assert.equal(requests.filter(({ url }) => /studio-motion\/seat/.test(url)).length, 0, "no model requests");
        assert.deepEqual(errors, []);
      } finally { await bare.close(); } // (left open after a failure it would keep the run from ending)
    });

    await t.test("the pinned story keeps its own model and cover and never loads the tour", async () => {
      const { ctx, page, errors, requests } = await open(DESKTOP, "project-3d.html?project=seat&story=classic");
      await sleep(6000);
      assert.equal(await page.evaluate(() => Boolean(window.__caseTour)), false);
      assert.ok(requests.some(({ url }) => /studio-motion\/seat\/manifest/.test(url)), "its own model");
      assert.equal(requests.filter(({ url }) => /seat-mk7-(20261224|20270118)\/|project-model-tour-(seat|render|toolkit|plasma|sheet)|studio-finishes-seat/.test(url)).length, 0, "nothing of the tour");
      assert.deepEqual(errors, []);
      await ctx.close();
    });

    await t.test("the 3D page runs the same tour", async () => {
      const { ctx, page, errors } = await open(DESKTOP, "project-3d.html?project=seat");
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
