// The carbon seat's model tour (project-model-tour-carbonSeat-20261223.js on the shared engine, seven-tours-20261223) in Chrome: it plays by
// itself after the arrival, runs to its end and settles on frame 0 (pixel for pixel, within a level on a few pixels); the parts of the making are
// asked for once, after the tour has started, and are there before the first beat that shows them; at every hold its words fit their box and
// its labels stand inside the stage at 11 px or more; "Hip" and "Shoulder" stand at the shell; each making beat shows what it speaks of, and
// one workpiece only; a picture reached from either side is the same, cloth and bag too; when the making never comes the shell stays and the words
// go on, and when it is late it goes on the stage with the next step; reduced motion never plays; without WebGL the stage is the cover and the steps as text; the pinned story keeps its own model and
// cover; the 3D page runs the same tour. Words, numbers and seeking without a browser: tools/room-tests/model-tour-carbonSeat.test.mjs.
//
//   node --test tools/hero-tests/model-tour-carbonSeat.test.cjs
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
// (from 368 to 430 px wide the caption is lowest: 96 px)
const NARROW = { viewport: { width: 375, height: 667 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const LEAST = { viewport: { width: 320, height: 568 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const URL_CS = "case-study.html?project=carbonSeat";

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

const SHELL = ["Shell, lower part", "Shell, upper part"];
const MAKING = /studio-motion\/carbon-seat-20261223\/making/;
// In the page, before its own scripts: was the tour there to play when the making was asked for?
const listen = () => { const get = window.fetch; window.__asked = []; window.fetch = function (what, ...rest) { const url = String(what?.url || what); if (/carbon-seat-20261223\/making/.test(url)) window.__asked.push({ url, ready: Boolean(window.__caseTour?.getState?.().ready) }); return get.call(this, what, ...rest); }; };

test("Carbon seat model tour", { skip: chromium ? false : "Playwright is not available (set PLAYWRIGHT_MODULE)" }, async (t) => {
  const server = await startServer();
  const browser = await chromium.launch({ channel: "chrome", headless: true, args: ARGS });
  const open = async (options, url, { launch, route, init } = {}) => {
    const ctx = await (launch || browser).newContext(options);
    if (route) await ctx.route(route.match, route.handler);
    const page = await ctx.newPage(); if (init) await page.addInitScript(init);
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
      assert.ok(s.t === s.duration && s.duration > 90 && s.duration <= 106, `ended at ${s.t}`);
      await sleep(500);
      const last = await page.screenshot({ clip }), diff = await pixelDiff(page, first, last);
      assert.ok(last.equals(first) || same(diff), `the last frame is the first (${JSON.stringify(diff)})`);
      assert.equal(await page.evaluate(() => document.querySelector(".tour-toggle").getAttribute("aria-label")), "Replay the tour");
      await page.click(".tour-toggle"); await sleep(400);
      const again = await tourState(page);
      assert.ok(again.playing && again.t < 1, "replay from the start");
      assert.equal(requests.filter(({ url }) => /studio-motion\/carbon-seat-20261223\/manifest/.test(url)).length, 1, "its own model, once");
      assert.equal(requests.filter(({ url }) => /studio-motion\/carbonSeat\//.test(url)).length, 0, "never the earlier model");
      assert.equal(requests.filter(({ url }) => MAKING.test(url) && /\.json/.test(url)).length, 1, "the making, once");
      assert.deepEqual(errors, []);
      await ctx.close();
    });

    await t.test("every hold at 1440, 1486x750, 1024, 768, 390, 375 and 320: the words fit, the labels stand inside the stage at 11 px or more without overlaps", async () => {
      const faults = [], ok = (fine, what) => { if (!fine) faults.push(what); }; // (all of them at once)
      for (const [options, size] of [[DESKTOP, "1440"], [LAPTOP, "1486"], [SMALL, "1024"], [TABLET, "768"], [PHONE, "390"], [NARROW, "375"], [LEAST, "320"]]) {
        const { ctx, page, errors } = await open(options, URL_CS);
        await ready(page);
        const beats = await page.evaluate(() => window.__caseTour.timeline.beats.map((b) => ({ id: b.id })));
        for (const index of [3, 7, 0, 5, 10, 2, 8, 6, 1, 4, 9]) {
          await page.evaluate((i) => window.__caseTour.seekBeat(i), index); await sleep(700);
          const beat = beats[index], s = await tourState(page), at = `${size} ${beat.id}`;
          assert.equal(s.caption, index); assert.equal(s.playing, false);
          const list = await labels(page);
          for (const label of list) ok(label.inside && label.size >= 11, `${at}: "${label.text}" ${JSON.stringify(label)}`);
          ok(overlaps(list) === null, `${at}: labels overlap ${overlaps(list)}`);
          const has = (text) => list.some((label) => label.text.replace(/\u00a0/g, " ").includes(text));
          if (beat.id === "goal") for (const text of ["Hip", "Shoulder"]) ok(has(text), `${at}: ${text}`); else ok(list.length === 0, `${at}: no label but on the goal (${list.length})`);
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

    await t.test("the making comes after the start and before it is needed; each beat shows what it speaks of, one workpiece at a time", async () => {
      const { ctx, page, errors, requests } = await open(LAPTOP, URL_CS, { init: listen });
      await until(page, () => window.__caseTour?.getState().playing && window.__caseTour.getState().t > 0.05, 40000);
      await until(page, () => window.__caseTourRender.assetState().files.making === "ready", 40000);
      const at = await page.evaluate(() => window.__caseTour.getState().t); assert.ok(at < (await beatTimes(page)).mold, `ready at ${at}`);
      const asked = await page.evaluate(() => window.__asked); assert.ok(asked.length && asked.every((one) => one.ready), `asked for only once the tour is there to play (${JSON.stringify(asked)})`);
      assert.equal(new Set(requests.map(({ url }) => url).filter((url) => MAKING.test(url))).size, requests.filter(({ url }) => MAKING.test(url)).length, "each file once");
      await ready(page); await page.evaluate(() => window.__caseTour.pause());
      const beats = await beatTimes(page);
      const see = async (id, local, there, gone) => { await page.evaluate((x) => window.__caseTour.seekTime(x), beats[id] + local); await sleep(350); for (const name of there) assert.equal(await visible(page, name), true, `${id} ${local}: ${name}`); for (const name of gone) assert.equal(await visible(page, name), false, `${id} ${local}: no ${name}`); };
      const cloth = "Cloth, main sheet", laminate = "Laminate, untrimmed", film = "Bag film, over the back", under = "Bag film, under the mould", block = "Block, right shoulder, upper";
      await see("result", 4.5, ["Layer 01 of 20", "Layer 20 of 20"], [...SHELL, block, cloth, "Laid layer 02 of 20"]);
      await see("goal", 4.5, SHELL, [block, cloth, laminate, "Laid layer 02 of 20"]);
      await see("plies", 3.4, ["Layer 01 of 20", "Layer 20 of 20", "Patch 01 of 10", "Patch 02 of 10"], [...SHELL, "Patch 03 of 10", block, cloth]);
      await see("mold", 9, [block, "Putty, centre", "tour-stand"], [...SHELL, cloth, laminate, film, "tour-cradle", "tour-board"]);
      await see("cloth", 9, [cloth, "Cloth, left side pieces", "tour-stand"], [...SHELL, "Flat brush", laminate]);
      await see("resin", 2.4, [cloth, "Flat brush"], [...SHELL, laminate, "Laid patch 01 of 10", "Laid layer 02 of 20"]);
      await see("layup", 2.6, [cloth, "Laid patch 01 of 10", "Flat brush"], [...SHELL, laminate, "Laid patch 02 of 10", "Laid layer 02 of 20"]);
      await see("layup", 5.6, ["Laid layer 03 of 20", "Laid patch 02 of 10"], [...SHELL, cloth, "Flat brush", "Laid patch 01 of 10", "Laid layer 05 of 20"]);
      await see("layup", 13, ["Laid layer 02 of 20", "Laid layer 20 of 20", "tour-stand"], [...SHELL, cloth, "Flat brush", laminate, "Laid patch 10 of 10"]);
      await see("bag", 7, [laminate, film, under, "tour-board"], [...SHELL, cloth, "tour-stand"]);
      await see("demold", 5, [laminate, block, "tour-board"], [...SHELL, film, under]);
      await see("trim", 9.5, [...SHELL, "tour-board"], [laminate, block, "Offcut, top", "Offcut, right window"]);
      await see("status", 6.5, SHELL, [laminate, block, "tour-board"]);
      await see("cloth", 1, ["Cloth, left side pieces"], SHELL); // (the shell once cleared from a beat does not come back in the next)
      assert.deepEqual(errors, []);
      await ctx.close();
    });

    await t.test("Hip and Shoulder stand at the shell's own edge, and their lines lie on the driver's side", async () => {
      for (const options of [LAPTOP, PHONE]) {
        const { ctx, page, errors } = await open(options, URL_CS);
        await ready(page); await until(page, () => window.__caseTourRender.assetState().files.making === "ready", 40000); await sleep(600);
        for (const id of ["plies", "goal"]) { await page.evaluate((x) => { const { beats } = window.__caseTour.timeline; window.__caseTour.seekBeat(beats.findIndex((b) => b.id === x)); }, id); await sleep(700); }
        const hits = await page.evaluate(() => { const R = window.__caseTourRender, beat = window.__caseTour.timeline.beats.find((b) => b.id === "goal"), stage = document.querySelector(".tour-stage").getBoundingClientRect();
          return beat.overlays.filter((o) => o.label).map((o) => { const at = R.screenOf("tour-board", o.at), word = [...document.querySelectorAll(".tour-overlay text")].find((n) => n.textContent === o.label.text)?.getBoundingClientRect();
            const near = Array.from({ length: 16 }, (_, k) => k * Math.PI / 8).some((a) => [6, 12].some((r) => /^Shell/.test(R.pick(at.x + r * Math.cos(a), at.y + r * Math.sin(a))?.name || ""))); return { label: o.label.text, near, gap: word ? Math.hypot(Math.max(word.left - stage.left - at.x, 0, at.x - (word.right - stage.left)), Math.max(word.top - stage.top - at.y, 0, at.y - (word.bottom - stage.top))) : null }; }); });
        assert.equal(hits.length, 2); for (const { label, near, gap } of hits) assert.ok(near && gap !== null && gap < 60, `${options.viewport.width} ${label}: ${near} ${gap}`);
        assert.deepEqual(errors, []);
        await ctx.close();
      }
    });

    await t.test("a picture is the same from either side: opened, opened wide, turned over, cloth and bag falling, half wet, a patch under the brush, plies falling, half trimmed", async () => {
      for (const options of [DESKTOP, PHONE]) {
        const { ctx, page, errors } = await open(options, URL_CS);
        await ready(page);
        const beats = await beatTimes(page), clip = await stageClip(page);
        await page.evaluate(() => window.__caseTour.pause());
        for (const time of [beats.result + 4.2, beats.plies + 3.4, beats.mold + 6.4, beats.cloth + 5.4, beats.resin + 2.7, beats.layup + 2.6, beats.layup + 9.2, beats.bag + 2.9, beats.demold + 5.2, beats.trim + 5.4]) {
          const shots = [];
          for (const away of [-2, 3]) { for (const at of [time + away, time]) { await page.evaluate((x) => window.__caseTour.seekTime(x), at); await sleep(400); } shots.push(await page.screenshot({ clip })); }
          const diff = await pixelDiff(page, ...shots);
          // (the cloth's threads and the film are drawn by coverage: the same time drawn twice, from the same side too, differs on a few of their edge pixels: up to 19 levels measured in the wetted cloth)
          assert.ok(shots[0].equals(shots[1]) || (diff.max <= 24 && diff.changed <= diff.pixels * 0.0005), `${options.viewport.width} at ${time.toFixed(2)}: ${JSON.stringify(diff)}`);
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
      await page.click('.tour-segment[data-beat="1"]'); await sleep(900);
      const clip = await stageClip(page), a = await page.screenshot({ clip }); await sleep(300);
      assert.ok(a.equals(await page.screenshot({ clip })), "a still");
      assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector(".tour-title")).opacity), "1");
      assert.deepEqual(errors, []);
      await ctx.close();
    });

    await t.test("when the making never comes the finished shell stays and the words go on", async () => {
      const { ctx, page, errors } = await open(LAPTOP, URL_CS, { route: { match: MAKING, handler: (route) => route.abort() } });
      await until(page, () => window.__caseTour?.getState().ready, 40000);
      await until(page, () => window.__caseTourRender?.assetState?.().files.making === "failed", 40000);
      await page.evaluate(() => window.__caseTour.pause());
      const beats = await beatTimes(page);
      for (const [id, at] of [["mold", 4], ["cloth", 6], ["bag", 7], ["trim", 6], ["status", 6.5]]) {
        await page.evaluate((x) => window.__caseTour.seekTime(x), beats[id] + at); await sleep(400);
        for (const name of SHELL) assert.equal(await visible(page, name), true, `${id}: ${name}`);
        for (const name of ["tour-stand", "tour-board", "tour-cradle"]) assert.equal(await visible(page, name), false, `${id}: no ${name}`);
        assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector(".tour-title")).opacity), "1", id);
      }
      assert.ok(errors.every((text) => /ERR_FAILED|Failed to load resource/.test(text)), errors.join("; "));
      await ctx.close();
    });

    await t.test("a making that is late: the chapter's first step waits for it with the page's note, then plays on with the finished shell alone; the making goes on the stage with the next step", async () => {
      let come; const gate = new Promise((resolve) => { come = resolve; });
      const { ctx, page, errors } = await open(LAPTOP, URL_CS, { route: { match: MAKING, handler: async (route) => { await gate; await route.continue().catch(() => {}); } } });
      await until(page, () => window.__caseTour?.getState().playing && window.__caseTour.getState().t > .8, 40000);
      const beats = await beatTimes(page), state = () => page.evaluate(() => ({ t: window.__caseTour.getState().t, playing: window.__caseTour.getState().playing, waiting: window.__caseTourRender.assetState().waiting, live: window.__caseTourRender.assetState().live, file: window.__caseTourRender.assetState().files.making }));
      const shows = async (there, gone, at) => { for (const name of there) assert.equal(await visible(page, name), true, `${at}: ${name}`); for (const name of gone) assert.equal(await visible(page, name), false, `${at}: no ${name}`); };
      const RESTS = ["tour-cradle", "tour-stand", "tour-board"];
      await page.click(".tour-chapter:nth-of-type(2)"); await sleep(1500);
      const held = await state(); assert.ok(held.playing && held.waiting && held.t < beats.mold + .3, `it waits at the chapter's start ${JSON.stringify(held)}`);
      await page.waitForFunction((x) => window.__caseTour.getState().t > x, beats.mold + 2, { timeout: 20000 });
      await shows(SHELL, RESTS, "without the making");
      come(); await until(page, () => window.__caseTourRender.assetState().files.making === "ready", 20000);
      const came = await state(); assert.ok(came.t < beats.cloth - .5 && came.playing, `it came while the first step played ${JSON.stringify(came)}`);
      await shows(SHELL, RESTS, "not in the middle of a step"); assert.deepEqual((await state()).live, []);
      await page.waitForFunction((x) => window.__caseTour.getState().t > x, beats.cloth + .8, { timeout: 20000 });
      assert.deepEqual((await state()).live, ["making"]); await shows(["Block, right waist", "Cloth, left side pieces", "tour-stand"], SHELL, "from the next step on");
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
        assert.equal(s.mode, "static"); assert.match(s.instructions, /^The steps of the seat shell model, in two chapters, Design \(three steps\) and Fabrication \(eight steps\), are listed below\.$/); assert.equal(s.shown, s.steps);
        assert.match(s.cover, /carbon-seat-20261223\/carbonSeat-wide-/);
        assert.equal(requests.filter(({ url }) => /studio-motion\/carbon/.test(url)).length, 0, "no model requests");
        assert.deepEqual(errors, []);
      } finally { await bare.close(); } // (left open after a failure it would keep the run from ending)
    });

    await t.test("the pinned story keeps its own model and cover and never loads the tour", async () => {
      const { ctx, page, errors, requests } = await open(DESKTOP, "project-3d.html?project=carbonSeat&story=classic");
      await sleep(6000);
      assert.equal(await page.evaluate(() => Boolean(window.__caseTour)), false);
      assert.ok(requests.some(({ url }) => /studio-motion\/carbonSeat\/manifest/.test(url)), "its own model");
      assert.equal(requests.filter(({ url }) => /carbon-seat-20261223\/(manifest|making)|project-model-tour-(carbonSeat|render|toolkit|package)|studio-finishes-carbon/.test(url)).length, 0, "nothing of the tour");
      assert.deepEqual(errors, []);
      await ctx.close();
    });

    await t.test("the 3D page runs the same tour", async () => {
      const { ctx, page, errors } = await open(DESKTOP, "project-3d.html?project=carbonSeat");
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
