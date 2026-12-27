// The model tours' FEA fields in Chrome (fix2/c, 2026-12-06): the field is clean over the analysed parts (no grey,
// white or part-coloured patches inside their silhouette at the holds), nothing stands over it (steering's other
// parts slide off the stage for the two FEA beats and the fatigue beat and come back after), the legend and drafting appear
// only with the field (a field that fails or has not arrived leaves the part plain), on narrow stages the vine's
// legend and load label stand clear of the model, and the vine's narrow caption keeps its qualifier; on upright phones, short
// ones too, steering's leader stands clear of the legend and the drafting (2026-12-22).
//
//   node --test tools/hero-tests/tour-fea.test.cjs
//   (Playwright with Chrome: set PLAYWRIGHT_MODULE to its folder if it is not resolvable as "playwright". Without
//   Playwright it is skipped. About 2 minutes.)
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
const WIDE = { viewport: { width: 2000, height: 1100 } };
const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true };
const SMALL = { viewport: { width: 320, height: 568 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const TABLET = { viewport: { width: 768, height: 1024 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const HOUSINGS = ["mat_steel_part_20", "mat_steel_part_21", "mat_steel_part_22"];

function startServer() {
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (p.endsWith("/")) p += "index.html";
    const file = path.join(SITE, p);
    if (!file.startsWith(SITE) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream", "cache-control": "no-cache" });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve({
    base: `http://127.0.0.1:${server.address().port}`, close: () => new Promise((r) => server.close(r)) })));
}
const until = (page, fn, timeout = 30000, arg) => page.waitForFunction(fn, arg, { timeout });
const frame = () => new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
async function seekBeat(page, id) {
  const index = await page.evaluate((key) => window.__caseTour.timeline.beats.findIndex((beat) => beat.id === key), id);
  await page.evaluate((i) => window.__caseTour.seekBeat(i), index);
  await sleep(500); await page.evaluate(frame);
  return index;
}
async function seekTime(page, id, dt) {
  await page.evaluate(([key, d]) => window.__caseTour.seekTime(window.__caseTour.timeline.beats.find((beat) => beat.id === key).start + d), [id, dt]);
  await sleep(500); await page.evaluate(frame);
}
const canvasClip = (page) => page.evaluate(() => { const b = document.querySelector("#case-3d-canvas").getBoundingClientRect(); return { x: Math.max(0, b.left), y: Math.max(0, b.top), width: b.width, height: Math.min(b.height, innerHeight - Math.max(0, b.top)) }; });
// Screenshot without the SVG overlay (its leader, arrows and labels cross the parts by design).
async function bare(page) {
  await page.addStyleTag({ content: ".tour-overlay{opacity:0!important}" }).then((h) => h.evaluate((n) => { n.id = "tour-fea-test-hide"; }));
  await page.evaluate(frame);
  const png = await page.screenshot({ clip: await canvasClip(page) });
  await page.evaluate(() => document.getElementById("tour-fea-test-hide")?.remove());
  return png;
}
// Inside the analysed parts' silhouette (interior samples: all eight neighbours alike), device pixels that are not
// field colours: grey or white (min channel > 48), or unchanged from the same view before the field came on (and,
// given a second hold, unchanged there too: the vine's blue parts match the field's low end in places, so a pixel
// counts as the part's own colour only when neither the displacement nor the stress has changed it).
async function notField(page, png, pre, coverage, dpr, other = null) {
  return page.evaluate(async ([b64, pre64, other64, cov, k]) => {
    const load = (d) => new Promise((resolve, reject) => { const i = new Image(); i.onload = () => resolve(i); i.onerror = reject; i.src = `data:image/png;base64,${d}`; });
    const a = await load(b64), b = await load(pre64), o = other64 ? await load(other64) : null;
    const c = document.createElement("canvas"); c.width = a.naturalWidth; c.height = a.naturalHeight;
    const g = c.getContext("2d");
    let r = null;
    if (o) { g.drawImage(o, 0, 0); r = g.getImageData(0, 0, c.width, c.height).data; }
    g.drawImage(b, 0, 0); const q = g.getImageData(0, 0, c.width, c.height).data;
    g.drawImage(a, 0, 0); const p = g.getImageData(0, 0, c.width, c.height).data;
    const code = (i, j) => (i < 0 || j < 0 || i >= cov.cols || j >= cov.rows ? "0" : cov.codes[j * cov.cols + i]);
    let pixels = 0, bad = 0, occluded = 0;
    for (let j = 0; j < cov.rows; j++) for (let i = 0; i < cov.cols; i++) {
      const c0 = code(i, j);
      if (c0 === "0") continue;
      let interior = true;
      for (let dj = -1; dj <= 1 && interior; dj++) for (let di = -1; di <= 1; di++) if (code(i + di, j + dj) !== c0) { interior = false; break; }
      if (!interior) continue;
      if (c0 === "2") { occluded++; continue; }
      for (let dy = 0; dy < Math.round(cov.step * k); dy++) for (let dx = 0; dx < Math.round(cov.step * k); dx++) {
        const X = Math.round((cov.x0 + i * cov.step) * k) + dx, Y = Math.round((cov.y0 + j * cov.step) * k) + dy;
        if (X >= c.width || Y >= c.height) continue;
        const o = 4 * (Y * c.width + X);
        pixels++;
        const low = Math.min(p[o], p[o + 1], p[o + 2]);
        let same = Math.max(Math.abs(p[o] - q[o]), Math.abs(p[o + 1] - q[o + 1]), Math.abs(p[o + 2] - q[o + 2])) <= 3;
        if (same && r) same = Math.max(Math.abs(r[o] - q[o]), Math.abs(r[o + 1] - q[o + 1]), Math.abs(r[o + 2] - q[o + 2])) <= 3;
        if (low > 48 || same) bad++;
      }
    }
    return { pixels, bad, occluded };
  }, [png.toString("base64"), pre.toString("base64"), other ? other.toString("base64") : null, coverage, dpr]);
}

test("model tours: FEA fields", { skip: chromium ? false : "Playwright is not available (set PLAYWRIGHT_MODULE)" }, async (t) => {
  const server = await startServer();
  const browser = await chromium.launch({ channel: "chrome", headless: true, args: ARGS });
  const open = async (options, url, { route = null, reducedMotion = "no-preference" } = {}) => {
    const ctx = await browser.newContext({ ...options, reducedMotion });
    if (route) await ctx.route(route.match, route.handler);
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    await page.goto(`${server.base}/${url}`, { waitUntil: "load" });
    await until(page, () => window.__caseTour?.getState().ready && window.__caseTourRender && !window.__caseTourRender.getState().deferred, 60000); // (realism-20261217: and the second chapter built, tools/model-tour/README.md "Merge round")
    // (wow-20261221: and steering's finely tessellated parts read; a view held before they are in keeps the published ones)
    await until(page, () => { const { fine } = window.__caseTourRender.getState(); return !fine || /^(ready|live|failed)$/.test(fine.state); }, 30000);
    await page.evaluate(() => window.__caseTour.pause());
    return { ctx, page, errors };
  };
  try {
    await t.test("steering: the shaft is all field at both FEA holds, nothing but the housings in front of it; the parts come back after", async () => {
      for (const [options, size, dpr, page3d] of [[WIDE, 2000, 1, false], [DESKTOP, 1440, 1, true], [PHONE, 390, 3, false]]) {
        const { ctx, page, errors } = await open(options, `${page3d ? "project-3d" : "case-study"}.html?project=steering`);
        await until(page, () => window.__caseTourRender.fieldState().loaded, 30000);
        await seekTime(page, "fea", 1.52); // the camera has landed, the sweep has not started
        const pre = await bare(page);
        for (const id of ["fea", "stress"]) {
          await seekBeat(page, id);
          const f = await page.evaluate(() => window.__caseTourRender.fieldState());
          assert.ok(f.visible && f.sweep === 1 && f.mix === 1 && f.lift > 0 && f.skinsVisible === 1, `${size} ${id}: ${JSON.stringify(f)}`);
          // Every vertex of the shaft takes a node of its own surface: within the FE mesh's node spacing (elements up
          // to 2.335 mm) and the registration (0.3 mm), so under 2 mm (0.006125 source units per mm).
          assert.ok(f.skins[0].missing === 0 && f.skins[0].maxDistance < 2 * 0.006125, `${size} ${id}: the skin takes its values from nodes on the shaft (${JSON.stringify(f.skins)})`);
          assert.ok(f.cleared.length >= 18 && f.cleared.every((item) => item.hidden), `${size} ${id}: the parts in front of the shaft are off the stage`);
          // (wow-20261221: every 3 px, as the finely tessellated shaft costs the probe's rays 12 times what the published one did;
          // notField still reads every device pixel of each cell inside the silhouette)
          const coverage = await page.evaluate(() => window.__caseTourRender.fieldCoverage(3));
          assert.deepEqual(Object.keys(coverage.occluders).filter((name) => !HOUSINGS.includes(name)), [], `${size} ${id}: only the housings stand in front of the shaft (${JSON.stringify(coverage.occluders)})`);
          const counts = await notField(page, await bare(page), pre, coverage, dpr);
          assert.ok(counts.pixels > 2000 && counts.bad <= Math.max(40, counts.pixels * 0.002), `${size} ${id}: ${counts.bad} of ${counts.pixels} device pixels inside the shaft are not field colours`);
        }
        // By the hardware beat every part is back, with its own material, and the field is gone (2026-12-15: they stay off
        // from the stress beat through the fatigue beat and come back at its end; machining-20261216: the build beat that
        // followed the fatigue beat was removed, so the next beat is the hardware).
        await seekBeat(page, "hardware");
        const after = await page.evaluate(() => window.__caseTourRender.fieldState());
        assert.ok(!after.visible && after.cleared.length === 0, `${size}: ${JSON.stringify(after.cleared)}`);
        for (const name of ["mat_steel_part_14", "mat_printed_part_2", "mat_steel_part_8"]) assert.equal(await page.evaluate((n) => window.__caseTourRender.partVisible(n), name), true, `${size}: ${name} is back`);
        assert.deepEqual(errors, []);
        await ctx.close();
      }
    });

    await t.test("steering: a hold is the same picture however it is reached (seek-exact), and the parts' slide and fade are a function of the tour time", async () => {
      const { ctx, page, errors } = await open(DESKTOP, "case-study.html?project=steering");
      await until(page, () => window.__caseTourRender.fieldState().loaded, 30000);
      await seekBeat(page, "stress");
      const direct = await bare(page);
      await seekBeat(page, "hardware"); await seekBeat(page, "fea"); await seekTime(page, "fea", 0.9); await seekBeat(page, "stress");
      const around = await bare(page);
      // The same picture: at most a few pixels one level apart (the GPU's own noise; the candidate before fix2 showed 6 such pixels on the same path).
      const diff = await page.evaluate(async ([a, b]) => {
        const load = (d) => new Promise((resolve, reject) => { const i = new Image(); i.onload = () => resolve(i); i.onerror = reject; i.src = `data:image/png;base64,${d}`; });
        const [x, y] = await Promise.all([load(a), load(b)]);
        const read = (im) => { const c = document.createElement("canvas"); c.width = im.naturalWidth; c.height = im.naturalHeight; const g = c.getContext("2d"); g.drawImage(im, 0, 0); return g.getImageData(0, 0, c.width, c.height).data; };
        const p = read(x), q = read(y); let changed = 0, max = 0;
        for (let i = 0; i < p.length; i += 4) { const d = Math.max(Math.abs(p[i] - q[i]), Math.abs(p[i + 1] - q[i + 1]), Math.abs(p[i + 2] - q[i + 2])); if (d) { changed++; max = Math.max(max, d); } }
        return { changed, max };
      }, [direct.toString("base64"), around.toString("base64")]);
      // (wow-20261221: or a handful a few levels apart: the released tour, sought again and again to this hold on this machine,
      // changes up to 18 pixels by up to 7 levels)
      assert.ok((diff.changed <= 60 && diff.max <= 2) || (diff.changed <= 20 && diff.max <= 8), `the stress hold, reached directly and the long way round (${JSON.stringify(diff)})`);
      // (wow-20261221: the other parts slide off the stage whole, and are hidden once they are out there)
      // (the rack and the bearing went in the bends beat and are hidden; what stood above the shaft is on its way off, whole)
      await seekTime(page, "fea", 0.3);
      const sliding = await page.evaluate(() => window.__caseTourRender.fieldState().cleared);
      const item = (name) => sliding.find((entry) => entry.part === name); // (only parts not whole are listed)
      for (const name of ["mat_steel_part_8", "mat_steel_part_12", "mat_steel_part_13", "mat_printed_part_10"]) {
        assert.ok(!item(name) && await page.evaluate((n) => window.__caseTourRender.partVisible(n), name), `${name} on the way off, whole: ${JSON.stringify(item(name))}`);
      }
      assert.ok(["mat_steel_part_19", "mat_printed_part_2"].every((name) => item(name)?.hidden), "the rack is off already");
      // (2026-12-15, the fatigue beat: the field fades at the stress beat's end (5.1 to 5.35 s) but the parts stay off through
      // the fatigue beat; at its end the shaft comes back from its 0.3 ghost, 6.55 to 7.05 s, and the hardware beat slides the rest on; as played since reading-pace-20261227: 10.8 to 11.2 and 12 to 12.5 s.)
      await seekTime(page, "stress", 10.98);
      const fadingField = await page.evaluate(() => window.__caseTourRender.fieldState());
      assert.ok(fadingField.mix > 0 && fadingField.mix < 1 && fadingField.cleared.length >= 18 && fadingField.cleared.every((item) => item.hidden), "the field fades; the parts stay off");
      await seekTime(page, "fatigue", 12.25);
      const back = await page.evaluate(() => window.__caseTourRender.fieldState());
      const shaft = back.cleared.find((item) => item.part === "mat_steel_part_11"), rest = back.cleared.filter((item) => item !== shaft);
      assert.ok(shaft && !shaft.hidden && shaft.opacity > 0.3 && shaft.opacity < 1 && rest.length >= 18 && rest.every((item) => item.hidden), `the shaft turns whole again at the fatigue beat's end: ${JSON.stringify(back.cleared.slice(0, 3))}`);
      assert.deepEqual(errors, []);
      await ctx.close();
    });

    // 2026-12-22: the leader ran left across the legend on phones up to about 670 px high (their stage is short, so the
    // shaft's loaded end is level with the legend's bar); 390x844 was clear.
    await t.test("steering, upright phones: the FEA leaders stand at least 8 px clear of the legend, the torque, the fixture and their labels, and end on the shaft", async () => {
      const close = []; // every size and beat, so that a failure names them all
      for (const [width, height] of [[320, 568], [360, 640], [375, 667], [390, 664], [390, 844]]) {
        const { ctx, page, errors } = await open({ viewport: { width, height }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, "case-study.html?project=steering");
        await until(page, () => window.__caseTourRender.fieldState().loaded, 30000);
        for (const [id, legend] of [["fea", ["Displacement (mm)", "0", "0.0842"]], ["stress", ["Von Mises stress (MPa)", "0", "272"]]]) {
          await seekBeat(page, id);
          const seen = await page.evaluate(() => {
            const overlay = document.querySelector(".tour-overlay"), shown = (n) => Number(getComputedStyle(n).opacity) > 0.5;
            const along = (n) => { const m = n.getScreenCTM(), length = n.getTotalLength(), points = []; for (let s = 0; s <= length; s += 1) { const p = n.getPointAtLength(s).matrixTransform(m); points.push([p.x, p.y]); } return points; };
            const group = overlay.querySelector(".tour-leader"), line = getComputedStyle(group).visibility === "visible" ? along(overlay.querySelector(".tour-leader-line")) : [];
            const gap = (left, top, right, bottom) => Math.min(...line.map(([x, y]) => Math.hypot(Math.max(left - x, 0, x - right), Math.max(top - y, 0, y - bottom))));
            const items = [...overlay.querySelectorAll("text, .tour-legend-bar")].filter((n) => shown(n) && (n.textContent.trim() || n.matches(".tour-legend-bar") && n.getAttribute("width"))).map((n) => { const b = n.getBoundingClientRect(); return [n.textContent.trim() || "bar", gap(b.left, b.top, b.right, b.bottom)]; });
            const drawn = [...overlay.querySelectorAll(".tour-drafting path")].filter((n) => n.getAttribute("d") && shown(n)).map((n, k) => [`drafting ${k}`, Math.min(...along(n).map(([x, y]) => gap(x, y, x, y)))]);
            return { points: line.length, gaps: [...items, ...drawn], drafting: drawn.length, hit: window.__caseTourRender.leaderHit() };
          });
          const at = `${width}x${height} ${id}`;
          assert.ok(seen.points > 50, `${at}: the leader is drawn`);
          assert.deepEqual([...legend, "bar", "100 N·m", "Fixed"].filter((text) => !seen.gaps.some(([name]) => name === text)), [], `${at}: legend, bar, torque and fixture shown (${JSON.stringify(seen.gaps)})`);
          assert.ok(seen.drafting >= 3, `${at}: the torque's arc and head and the fixture are measured (${seen.drafting})`);
          close.push(...seen.gaps.filter(([, px]) => px < 8).map(([name, px]) => `${at}: ${name} ${px.toFixed(1)} px`));
          assert.equal(seen.hit?.hit, "mat_steel_part_11", `${at}: the leader ends on the shaft`);
        }
        assert.deepEqual(errors, []);
        await ctx.close();
      }
      assert.deepEqual(close, [], "the leader stands at least 8 px clear");
    });

    await t.test("vineRobot: the reinforcement is all field at the Analysis hold (no part colour shows through)", async () => {
      for (const [options, size, dpr] of [[DESKTOP, 1440, 1], [PHONE, 390, 3]]) {
        const { ctx, page, errors } = await open(options, "case-study.html?project=vineRobot");
        await until(page, () => window.__caseTourRender.fieldState().loaded, 30000);
        await seekTime(page, "fea", 2.95); // the reinforcement is back, the sweep has not started
        const pre = await bare(page);
        await seekTime(page, "fea", 5.5); // the displacement hold
        const displacement = await bare(page);
        await seekBeat(page, "fea");
        const f = await page.evaluate(() => window.__caseTourRender.fieldState());
        assert.ok(f.visible && f.sweep === 1 && f.stress === 1 && f.skins.length === 37 && f.skinsVisible === 37 && f.skins.every((skin) => skin.missing === 0), `${size}: ${JSON.stringify({ ...f, skins: f.skins?.length })}`);
        const coverage = await page.evaluate(() => window.__caseTourRender.fieldCoverage(2));
        const counts = await notField(page, await bare(page), pre, coverage, dpr, displacement);
        // What remains is hairline joints between analysed parts (antialiased against the pail behind them).
        assert.ok(counts.pixels > 20000 && counts.bad <= counts.pixels * 0.003, `${size}: ${counts.bad} of ${counts.pixels} device pixels inside the reinforcement are not field colours`);
        assert.deepEqual(errors, []);
        await ctx.close();
      }
    });

    await t.test("a field that fails or has not arrived: the FEA beats show no legend, loads, torque or fixture, only the plain part and the caption", async () => {
      for (const [project, file] of [["steering", /lower-shaft-field\.bin\.gz/], ["vineRobot", /reinforcement-field\.bin\.gz/]]) {
        for (const [options, size] of [[DESKTOP, 1440], [PHONE, 390]]) {
          for (const mode of ["404", "held"]) {
            let release = null;
            const gate = new Promise((resolve) => { release = resolve; });
            const route = { match: file, handler: async (r) => { if (mode === "404") return r.fulfill({ status: 404, body: "" }); await gate; return r.continue().catch(() => {}); } };
            const { ctx, page, errors } = await open(options, `case-study.html?project=${project}`, { route });
            if (mode === "404") await until(page, () => window.__caseTourRender.fieldState().failed, 30000);
            await seekBeat(page, project === "steering" ? "stress" : "fea");
            const state = await page.evaluate(() => ({ field: window.__caseTourRender.fieldState(), texts: [...document.querySelectorAll(".tour-overlay text")].filter((n) => Number(getComputedStyle(n).opacity) > 0.05 && n.textContent.trim()).map((n) => n.textContent),
              drafting: [...document.querySelectorAll(".tour-overlay .tour-drafting path, .tour-overlay .tour-drafting rect")].filter((n) => (n.getAttribute("d") || n.tagName === "rect") && Number(getComputedStyle(n).opacity) > 0.05 && (n.tagName !== "rect" || n.getAttribute("width"))).length,
              caption: document.querySelector(".tour-title")?.textContent }));
            assert.ok(!state.field.visible && !state.field.attached, `${project} ${size} ${mode}: ${JSON.stringify(state.field)}`);
            assert.deepEqual(state.texts, [], `${project} ${size} ${mode}: no legend or drafting text without the field`);
            assert.equal(state.drafting, 0, `${project} ${size} ${mode}: no arrows, bar or fixture without the field`);
            assert.ok(state.caption, `${project} ${size} ${mode}: the caption stays`);
            if (project === "steering" && mode === "404" && size === 1440) {
              // Played (not sought) through the end of the fatigue beat (2026-12-15: where the parts the stress beat
              // took off come back), the parts still fade back in: the frame changes every frame of the fade although
              // the shaft's field, the camera and the pose do not.
              await page.evaluate(() => window.__caseTour.seekTime(window.__caseTour.timeline.beats.find((beat) => beat.id === "fatigue").start + 12));
              await sleep(300);
              const before = await page.evaluate(() => window.__caseTourRender.getState().frames.renders);
              await page.evaluate(() => window.__caseTour.play());
              await until(page, () => window.__caseTour?.getState().t > window.__caseTour.timeline.beats.find((beat) => beat.id === "fatigue").start + 12.5, 10000);
              await page.evaluate(() => window.__caseTour.pause());
              const after = await page.evaluate(() => window.__caseTourRender.getState().frames.renders);
              assert.ok(after - before >= 8, `steering 1440 404: the fade back is drawn (${after - before} frames over 0.5 s)`);
            }
            if (mode === "held") {
              release();
              await until(page, () => window.__caseTourRender.fieldState().visible, 30000);
              await page.evaluate(() => window.__caseTour.seekTime(window.__caseTour.getState().t)); await sleep(400); await page.evaluate(frame);
              const legend = await page.evaluate(() => [...document.querySelectorAll(".tour-overlay text")].filter((n) => Number(getComputedStyle(n).opacity) > 0.5).map((n) => n.textContent));
              assert.ok(legend.includes("Von Mises stress (MPa)"), `${project} ${size}: the legend comes with the field (${legend})`);
            }
            assert.deepEqual(errors.filter((e) => !/404|Failed to load resource/.test(e)), [], `${project} ${size} ${mode}`);
            await ctx.close();
          }
        }
      }
    });

    await t.test("every width: the vine's legend and load label stand clear of the model, inside the stage, at 11 px or more; its caption keeps the qualifier", async () => {
      const LAPTOP = { viewport: { width: 1280, height: 800 } }, SQUARE = { viewport: { width: 1024, height: 768 } };
      for (const [options, size, pages] of [[SMALL, 320, ["case-study", "project-3d"]], [PHONE, 390, ["case-study", "project-3d"]], [TABLET, 768, ["case-study", "project-3d"]],
        [SQUARE, 1024, ["case-study"]], [LAPTOP, 1280, ["project-3d"]], [DESKTOP, 1440, ["case-study"]]]) {
        for (const pageName of pages) {
          const { ctx, page, errors } = await open(options, `${pageName}.html?project=vineRobot`);
          await until(page, () => window.__caseTourRender.fieldState().loaded, 30000);
          for (const dt of [5.5, 8.2]) {
            await seekTime(page, "fea", dt);
            const labels = await page.evaluate(() => {
              const stage = document.querySelector(".tour-stage").getBoundingClientRect(), canvas = document.querySelector("#case-3d-canvas").getBoundingClientRect();
              return [...document.querySelectorAll(".tour-overlay text")].filter((n) => Number(getComputedStyle(n).opacity) > 0.5 && n.textContent.trim() && n.textContent !== "Fixed").map((n) => {
                const b = n.getBoundingClientRect(), hits = [];
                for (let x = b.left + 1; x < b.right; x += 3) for (let y = b.top + 1; y < b.bottom; y += 3) { const hit = window.__caseTourRender.pick(x - canvas.left, y - canvas.top); if (hit) hits.push(hit.name); }
                return { text: n.textContent, size: parseFloat(getComputedStyle(n).fontSize), inside: b.left >= stage.left && b.right <= stage.right && b.top >= stage.top && b.bottom <= stage.bottom, over: [...new Set(hits)], box: [b.left, b.top, b.right, b.bottom] };
              });
            });
            for (const text of [dt < 6 ? "Displacement (mm)" : "Von Mises stress (MPa)", "0", dt < 6 ? "1.475" : "119.5", "500 lbf per face"]) {
              const label = labels.find((item) => item.text === text);
              assert.ok(label && label.inside && label.size >= 11 && label.over.length === 0, `${pageName} ${size} ${dt}: "${text}" ${JSON.stringify(label)}`);
            }
            for (let i = 0; i < labels.length; i++) for (let j = i + 1; j < labels.length; j++) {
              const a = labels[i].box, b = labels[j].box;
              assert.ok(a[2] <= b[0] || b[2] <= a[0] || a[3] <= b[1] || b[3] <= a[1], `${pageName} ${size}: "${labels[i].text}" and "${labels[j].text}" overlap`);
            }
          }
          const caption = await page.evaluate(() => { const c = document.querySelector(".tour-caption"); return { text: c.querySelector(".tour-line-text").textContent, overflow: c.scrollHeight - c.clientHeight }; });
          // (guides-20261222: on phones a no-break space keeps the 5 with its psi)
          assert.match(caption.text, /it does not establish physical 5[ \u00a0]psi containment\.$/, `${pageName} ${size}`);
          assert.ok(caption.overflow <= 0, `${pageName} ${size}: the caption fits (${caption.overflow})`);
          assert.deepEqual(errors, []);
          await ctx.close();
        }
      }
    });

    await t.test("reduced motion: the FEA holds are still and whole (field, no parts in front)", async () => {
      const { ctx, page, errors } = await open(DESKTOP, "case-study.html?project=steering", { reducedMotion: "reduce" });
      await until(page, () => window.__caseTourRender.fieldState().loaded, 30000);
      await seekBeat(page, "stress");
      const f = await page.evaluate(() => window.__caseTourRender.fieldState());
      assert.ok(f.visible && f.stress === 1 && f.cleared.every((item) => item.hidden), JSON.stringify(f.cleared.slice(0, 2)));
      assert.equal((await page.evaluate(() => window.__caseTour.getState())).playing, false);
      assert.deepEqual(errors, []);
      await ctx.close();
    });
  } finally {
    await browser.close();
    await server.close();
  }
});
