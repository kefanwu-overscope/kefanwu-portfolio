// The brake rotor's model tour (project-model-tour-brakeSim-20261223.js on the shared engine, seven-tours-20261223) in Chrome: it plays by itself
// after the arrival, fetches its own files only after its first picture, runs to its end and settles on frame 0 (pixel for pixel, within a level
// on a few pixels); at every hold its words fit their box and its labels stand inside the stage at 11 px or more without overlaps; the mass
// changes with the disc it belongs to (the two beats about heat, their arrows, colours and curve: model-tour-brake-heat.test.cjs); the
// iron is grey on the screen; a picture reached from either side is the same; without a machine's file the disc stands alone and nothing
// is said that the picture does not show; reduced motion never plays; without WebGL the stage is the cover and the steps as text; the pinned
// story keeps its own model and cover; the 3D page runs the same tour. Words, numbers and seeking without a browser: tools/room-tests/model-tour-brakeSim.test.mjs.
//
//   node --test tools/hero-tests/model-tour-brakeSim.test.cjs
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
const URL_CS = "case-study.html?project=brakeSim";
const KITS = /assets\/model-tour\/[^/]*\/[^/]+\.glb\.gz/;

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
    base: `http://127.0.0.1:${server.address().port}`, close: () => { server.close(); server.closeAllConnections(); } })));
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
const same = (diff) => diff.max <= 2 && diff.changed <= diff.pixels * 0.0005;
const until = (page, fn, timeout = 30000) => page.waitForFunction(fn, null, { timeout });
const stageClip = (page) => page.evaluate(() => { const r = document.querySelector(".tour-stage").getBoundingClientRect(); return { x: 0, y: r.top, width: innerWidth, height: r.height }; });
// Overlay texts shown at a hold: their size and whether they sit inside the stage.
const labels = (page) => page.evaluate(() => { const stageNode = document.querySelector(".tour-stage"), stage = stageNode.getBoundingClientRect();
  return [...document.querySelectorAll(".tour-overlay text")].filter((n) => { let seen = 1; for (let e = n; e && e !== stageNode; e = e.parentElement) seen *= getComputedStyle(e).display === "none" ? 0 : Number(getComputedStyle(e).opacity); return seen > .5 && n.textContent.trim(); }).map((n) => { const b = n.getBoundingClientRect();
    return { text: n.textContent, size: parseFloat(getComputedStyle(n).fontSize), box: [b.left, b.top, b.right, b.bottom], inside: b.left >= stage.left && b.right <= stage.right && b.top >= stage.top && b.bottom <= stage.bottom }; }); });
const overlaps = (list) => { for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) { const a = list[i].box, b = list[j].box;
  if (Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > 0.5 && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > 0.5) return [list[i].text, list[j].text]; } return null; };
const ready = (page) => until(page, () => window.__caseTour?.getState().ready && !window.__caseTourRender?.getState().deferred, 60000);
const beatTimes = (page) => page.evaluate(() => Object.fromEntries(window.__caseTour.timeline.beats.map((b) => [b.id, b.start])));
// The files a jump asked for, all come (or given up).
const loaded = (page) => until(page, () => { const s = window.__caseTourRender.assetState?.(); return !s || (!s.busy && !s.waiting && Object.values(s.files).every((f) => f !== "loading")); }, 60000);
const visible = (page, name) => page.evaluate((n) => window.__caseTourRender.partVisible(n), name);

test("brake rotor model tour", { skip: chromium ? false : "Playwright is not available (set PLAYWRIGHT_MODULE)" }, async (t) => {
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
      assert.ok(s.t === s.duration && s.duration > 80, `ended at ${s.t}`);
      await sleep(500);
      const last = await page.screenshot({ clip }), diff = await pixelDiff(page, first, last);
      if (process.env.MODEL_TOUR_DUMP) { fs.writeFileSync(path.join(process.env.MODEL_TOUR_DUMP, "brake-first.png"), first); fs.writeFileSync(path.join(process.env.MODEL_TOUR_DUMP, "brake-last.png"), last); }
      assert.ok(last.equals(first) || same(diff), `the last frame is the first (${JSON.stringify(diff)})`);
      assert.equal(await page.evaluate(() => document.querySelector(".tour-toggle").getAttribute("aria-label")), "Replay the tour");
      await page.click(".tour-toggle"); await sleep(400);
      const again = await tourState(page);
      assert.ok(again.playing && again.t < 1, "replay from the start");
      for (const file of ["rotor-versions", "waterjet", "surface-grinder"]) assert.equal(requests.filter(({ url }) => url.includes(`/${file}.`)).length, 1, `${file}, once`);
      assert.equal(requests.filter(({ url }) => /brake-dr-20261005\/(manifest|geometry|motion)/.test(url)).length, 0, "never the earlier model");
      assert.deepEqual(errors, []);
      await ctx.close();
    });

    await t.test("every hold at 1440, 1486x750 and 390: the words fit, the labels stand inside the stage at 11 px or more without overlaps", async () => {
      for (const [options, size] of [[DESKTOP, "1440"], [LAPTOP, "1486"], [PHONE, "390"]]) {
        const { ctx, page, errors } = await open(options, URL_CS);
        await ready(page);
        const beats = await page.evaluate(() => window.__caseTour.timeline.beats.map((b) => ({ id: b.id, kinds: (b.overlays || []).map((o) => o.kind) })));
        for (const index of [3, 7, 0, 5, 2, 8, 6, 1, 4, 9].filter((k) => k < beats.length)) {
          await page.evaluate((i) => window.__caseTour.seekBeat(i), index); await sleep(700);
          const beat = beats[index], s = await tourState(page), at = `${size} ${beat.id}`;
          assert.equal(s.caption, index); assert.equal(s.playing, false);
          assert.equal(await page.evaluate(() => window.__caseTourRender.leaderHit()), null, `${at}: no leader`);
          const list = await labels(page);
          for (const label of list) assert.ok(label.inside && label.size >= 11, `${at}: "${label.text}" ${JSON.stringify(label)}`);
          assert.equal(overlaps(list), null, `${at}: labels overlap ${overlaps(list)}`);
          // (the opened brake: four names, each leader's end on its own part)
          if (beat.kinds.includes("parts")) { const named = await page.evaluate((i) => window.__caseTour.timeline.beats[i].overlays.find(({ kind }) => kind === "parts").items.map(({ label, part, point }) => { const p = window.__caseTourRender.screenOf(part, point); return [label.text, part, window.__caseTourRender.pick(p.x, p.y)?.name]; }), index);
            assert.deepEqual(named.map(([name]) => name), ["Rotor", "Hub", "Pads", "Caliper"]); assert.deepEqual(list.map(({ text }) => text).sort(), ["Caliper", "Hub", "Pads", "Rotor"], at);
            for (const [name, part, hit] of named) assert.equal(hit, part, `${at}: ${name}`); }
          const cap = await page.evaluate(() => { const c = document.querySelector(".tour-caption"), lines = [...c.querySelectorAll("p")].filter((n) => n.textContent.trim() && getComputedStyle(n).display !== "none").map((n) => { const r = document.createRange(); r.selectNodeContents(n); return r.getBoundingClientRect(); });
            return { stacked: getComputedStyle(c).position !== "absolute", bottom: c.getBoundingClientRect().bottom, ink: Math.max(...lines.map((r) => r.bottom)), right: Math.max(...lines.map((r) => r.right)), stage: document.querySelector(".tour-stage").getBoundingClientRect().bottom, controls: document.querySelector(".tour-controls").getBoundingClientRect().top }; });
          assert.ok(cap.ink <= (cap.stacked ? cap.bottom : cap.stage) && (!cap.stacked || cap.ink <= cap.controls), `${at}: the words fit ${JSON.stringify(cap)}`);
        }
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), `${size}: no horizontal overflow`);
        assert.deepEqual(errors, []);
        await ctx.close();
      }
    });

    await t.test("the versions: one disc at a time with its own mass and what became of it under it, forwards and backwards", async () => {
      const { ctx, page, errors } = await open(DESKTOP, URL_CS);
      await ready(page);
      const start = (await beatTimes(page)).versions;
      await page.evaluate(() => window.__caseTour.pause());
      const shown = [[0.7, "1.39 lb", "mk7", ["Starting point"]], [1.7, "1.09 lb", "diamond", ["Hard to make"]], [2.9, "1.03 lb", "small-holes", ["Holes were too small"]], [4.0, "1.07 lb", "design-review", ["72 larger round holes"]], [5.3, "1.09 lb", "v3", ["Current design", "Lower stress"]]];
      await page.evaluate((x) => window.__caseTour.seekTime(x), start + 0.7); await loaded(page); // (its discs come in a file of their own)
      for (const [at, mass, disc, notes] of [...shown, ...[...shown].reverse()]) {
        await page.evaluate((x) => window.__caseTour.seekTime(x), start + at); await sleep(300);
        const texts = (await labels(page)).map(({ text }) => text.replace(/\u00a0/g, " "));
        assert.deepEqual([...texts].sort(), ["Rotor mass", mass, ...notes].sort(), `at ${at} s`);
        for (const id of ["mk7", "diamond", "small-holes", "fallback", "design-review", "v3"]) assert.equal(await visible(page, `brake-rotor-${id}`), id === disc, `at ${at} s: ${id}`);
      }
      assert.deepEqual(errors, []);
      await ctx.close();
    });

    await t.test("no jump where one step ends and the next begins: the disc stands where it stood, at both sizes", async () => {
      for (const [options, size] of [[LAPTOP, "1486"], [PHONE, "390"]]) {
        const { ctx, page, errors } = await open(options, URL_CS);
        await ready(page);
        const beats = await page.evaluate(() => { window.__caseTour.pause(); return window.__caseTour.timeline.beats.map(({ id, start }) => ({ id, start })); });
        for (const { start } of beats) { await page.evaluate((x) => window.__caseTour.seekTime(x), start + 4); await loaded(page); }
        const disc = async (time) => { await page.evaluate((x) => window.__caseTour.seekTime(x), time); await sleep(250);
          for (const name of ["rotor_face_outboard", "brake-rotor-v3", "cut-piece", "grinder-disc"]) if (await visible(page, name)) return page.evaluate((n) => window.__caseTourRender.partBox(n), name);
          return null; };
        for (const { id, start } of beats.slice(1)) {
          const [a, b] = [await disc(start - 0.004), await disc(start + 0.004)], off = a && b ? Math.max(...["x0", "x1", "y0", "y1"].map((k) => Math.abs(a[k] - b[k]))) : Infinity;
          assert.ok(off < 1.5, `${size} into ${id}: ${off} px ${JSON.stringify([a, b])}`);
          // and no part drawn for the one frame between two steps: the first picture of a step shows what its next one does
          if (["versions", "mass", "thermal-result", "waterjet", "grinding"].includes(id)) for (const part of ["caliper_outboard", "hub_body"]) assert.equal(await visible(page, part) || false, false, `${size} into ${id}: ${part}`);
        }
        const cut = beats.find(({ id }) => id === "waterjet").start;
        for (const at of [0.62, 1.4]) { await page.evaluate((x) => window.__caseTour.seekTime(x), cut + at); await sleep(200); assert.equal(await visible(page, "rotor_face_outboard"), false, `${size}: the finished disc over the plate at ${at}`); }
        assert.deepEqual(errors, []);
        await ctx.close();
      }
    });

    await t.test("the iron is grey on the screen: its ground face, its raw plate and the piece cut from it, within four levels of neutral", async () => {
      const { ctx, page, errors } = await open(LAPTOP, URL_CS);
      await ready(page);
      const beats = await beatTimes(page);
      await page.evaluate(() => window.__caseTour.pause());
      for (const [id, at, part, low, high] of [["material", 4, "rotor_face_outboard", 130, 215], ["mass", 4, "rotor_face_outboard", 150, 210], ["waterjet", 11.75, "cut-sheet", 120, 190], ["waterjet", 13.8, "cut-piece", 100, 165], ["grinding", 10.8, "rotor_face_outboard", 150, 210]]) {
        await page.evaluate((x) => window.__caseTour.seekTime(x), beats[id] + at); await sleep(400);
        const box = await page.evaluate((name) => window.__caseTourRender.partBox(name), part), clip = await stageClip(page);
        const shot = await page.screenshot({ clip: { x: box.x0, y: clip.y + box.y0, width: box.x1 - box.x0, height: box.y1 - box.y0 } });
        // (of the disc the ring its holes are in, of the plate its middle; what is white is seen through a hole)
        const tone = await page.evaluate(async ([data, plate]) => {
          const image = new Image(); image.src = `data:image/png;base64,${data}`; await image.decode();
          const c = document.createElement("canvas"); c.width = image.naturalWidth; c.height = image.naturalHeight; const g = c.getContext("2d"); g.drawImage(image, 0, 0);
          const p = g.getImageData(0, 0, c.width, c.height).data, light = [], tint = [];
          for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) { const r = Math.hypot(2 * x / c.width - 1, 2 * y / c.height - 1), i = 4 * (y * c.width + x), px = [p[i], p[i + 1], p[i + 2]];
            if ((plate ? r > 0.35 : r < 0.66 || r > 0.92) || Math.min(...px) > 250) continue; light.push(px[1]); tint.push(Math.max(...px) - Math.min(...px)); }
          const mid = (list, share) => list.sort((a, b) => a - b)[Math.floor(list.length * share)];
          return { count: light.length, light: mid(light, 0.5), tint: [mid(tint, 0.5), mid(tint, 0.95)] };
        }, [shot.toString("base64"), part === "cut-sheet"]);
        assert.ok(tone.count > 5000 && tone.tint[0] <= 4 && tone.tint[1] <= 6 && tone.light >= low && tone.light <= high, `${id} ${part}: ${JSON.stringify(tone)}`);
      }
      assert.deepEqual(errors, []);
      await ctx.close();
    });

    await t.test("a picture is the same from either side: between two versions, on the waterjet, out of the plate, under the wheel and off the grinder's table", async () => {
      for (const options of [DESKTOP, PHONE]) {
        const { ctx, page, errors } = await open(options, URL_CS);
        await ready(page);
        const beats = await beatTimes(page), clip = await stageClip(page);
        await page.evaluate(() => window.__caseTour.pause());
        for (const time of [beats.versions + 2.2, beats.waterjet + 6.2, beats.waterjet + 12.1, beats.grinding + 3.1, beats.grinding + 6.3, beats.grinding + 9.8]) {
          const shots = [];
          for (const away of [-2, 3]) { for (const at of [time + away, time]) { await page.evaluate((x) => window.__caseTour.seekTime(x), at); await sleep(400); } shots.push(await page.screenshot({ clip })); }
          const diff = await pixelDiff(page, ...shots);
          // (while the grinder's tray is half gone the same state drawn twice already differs by three levels on some 300 of the phone's 1.7 million pixels)
          assert.ok(shots[0].equals(shots[1]) || same(diff) || (time === beats.grinding + 3.1 && diff.max <= 4 && diff.changed <= diff.pixels * 0.0005), `${options.viewport.width} at ${time.toFixed(2)}: ${JSON.stringify(diff)}`);
        }
        assert.deepEqual(errors, []);
        await ctx.close();
      }
    });

    await t.test("starts and plays while the later beats' files are still on their way", async () => {
      let free; const held = new Promise((done) => { free = done; }), asked = [], come = [];
      const { ctx, page } = await open(DESKTOP, URL_CS, { route: { match: (url) => KITS.test(url.href), handler: async (route) => { asked.push(route.request().url()); await held; come.push(route.request().url()); await route.continue().catch(() => {}); } } });
      await until(page, () => window.__caseTour?.getState().playing && window.__caseTour.getState().t > 4, 40000);
      assert.ok(asked.some((url) => KITS.test(url)), "asked for by then"); assert.deepEqual(come, [], "none has come");
      free(); await until(page, () => { const files = Object.values(window.__caseTourRender.assetState().files); return files.length === 3 && files.every((state) => state === "ready"); }, 60000);
      assert.equal(await page.evaluate(() => window.__caseTour.getState().playing), true, "and the tour plays on");
      await ctx.close();
    });

    await t.test("without the tour's own files: the brake's own disc stands alone, no mass is named, and the tour still runs", async () => {
      const { ctx, page, errors } = await open(DESKTOP, URL_CS, { route: { match: KITS, handler: (route) => route.fulfill({ status: 404, body: "" }) } });
      await until(page, () => window.__caseTour?.getState().ready, 40000); await sleep(5000);
      const beats = await beatTimes(page);
      await page.evaluate(() => window.__caseTour.pause());
      for (const [id, at, disc, edge] of [["versions", 2.6, "rotor_face_outboard", "rotor_cut_edge"], ["waterjet", 8, "cut-piece", "cut-piece"], ["grinding", 4.4, "rotor_face_outboard", "rotor_cut_edge"]]) {
        await page.evaluate((x) => window.__caseTour.seekTime(x), beats[id] + at); await sleep(500);
        assert.equal(await visible(page, disc), true, `${id}: the disc`);
        assert.equal(await visible(page, "cut-sheet") || false, false, `${id}: no plate that nothing holds`);
        assert.equal(await visible(page, "caliper_outboard"), false, `${id}: alone`);
        assert.deepEqual(await labels(page), [], `${id}: no label without its picture`);
        const box = await page.evaluate((name) => window.__caseTourRender.partBox(name), edge);
        assert.ok(box.x0 > 0 && box.x1 < box.stage.width && box.y0 > 0 && box.y1 < box.stage.height, `${id}: whole on the stage (${JSON.stringify(box)})`);
      }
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
      t.after(() => bare.close());
      const { ctx, page, errors, requests } = await open(DESKTOP, URL_CS, { launch: bare });
      await sleep(2500);
      const s = await page.evaluate(() => ({ mode: document.querySelector(".case-animation-host").dataset.tourMode, instructions: document.querySelector("#tour-instructions").textContent, steps: Number(document.querySelector(".case-tour").dataset.tourSteps),
        shown: [...document.querySelectorAll(".tour-beats li")].filter((li) => li.getBoundingClientRect().height > 0).length, cover: document.querySelector(".tour-stage .card-media > img").currentSrc }));
      assert.equal(s.mode, "static"); assert.match(s.instructions, /^The steps of the brake model, in two chapters, Design \(\w+ steps\) and Fabrication \(\w+ steps\), are listed below\.$/); assert.equal(s.shown, s.steps);
      assert.match(s.cover, /home-models-20270118\/brakeSim-wide-/);
      assert.equal(requests.filter(({ url }) => /studio-motion\/brake/.test(url)).length, 0, "no model requests");
      assert.deepEqual(errors, []);
      await ctx.close();
    });

    await t.test("the pinned story keeps its own model and cover and never loads the tour", async () => {
      const { ctx, page, errors, requests } = await open(DESKTOP, "project-3d.html?project=brakeSim&story=classic");
      await sleep(6000);
      assert.equal(await page.evaluate(() => Boolean(window.__caseTour)), false);
      assert.ok(requests.some(({ url }) => /studio-motion\/brake-dr-20261005\/manifest/.test(url)), "its own model");
      assert.equal(requests.filter(({ url }) => /brake-front-20270118|home-models-20270118\/brakeSim|project-model-tour-(brake|render|surface)/.test(url)).length, 0, "nothing of the tour");
      assert.deepEqual(errors, []);
      await ctx.close();
    });

    await t.test("the 3D page runs the same tour", async () => {
      const { ctx, page, errors } = await open(DESKTOP, "project-3d.html?project=brakeSim");
      await until(page, () => window.__caseTour?.getState().playing && window.__caseTour.getState().t > 1, 40000);
      assert.equal((await tourState(page)).duration, await page.evaluate(() => window.__caseTour.timeline.duration));
      assert.deepEqual(errors, []);
      await ctx.close();
    });
  } finally {
    await browser.close();
    server.close();
  }
});
