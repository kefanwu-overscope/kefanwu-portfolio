// The steering model tour (project-model-tour-20261203.js, 2026-12-03) in Chrome: it plays by
// itself after the arrival, runs to its end and settles on frame 0 (pixel for pixel the frame it
// started from); a mouse press on the stage pauses it, a touch drag scrolls the page and does not;
// a marker seeks exactly to its beat's hold; reduced motion never plays and shows still beats; without
// WebGL the stage is the cover and the steps as text; ?story=classic and every other project keep
// today's pinned story and never load the tour.
//
//   node --test tools/hero-tests/model-tour.test.cjs
//   (Playwright with Chrome: set PLAYWRIGHT_MODULE to its folder if it is not resolvable as "playwright";
//   MODEL_TOUR_PORT chooses the local server's port (default: any free port). Without Playwright it is
//   skipped. About 1.5 minutes: one full 41 s tour.)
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
const until = (page, fn, timeout = 30000) => page.waitForFunction(fn, null, { timeout });

test("steering model tour", { skip: chromium ? false : "Playwright is not available (set PLAYWRIGHT_MODULE)" }, async (t) => {
  const server = await startServer();
  const browser = await chromium.launch({ channel: "chrome", headless: true, args: ARGS });
  const open = async (options, url, { launch } = {}) => {
    const b = launch || browser;
    const ctx = await b.newContext(options);
    const page = await ctx.newPage();
    const errors = [], requests = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    page.on("request", (r) => requests.push(r.url()));
    await page.goto(`${server.base}/${url}`, { waitUntil: "load" });
    return { ctx, page, errors, requests };
  };
  try {
    await t.test("plays by itself to the end and settles on frame 0, exactly; Replay starts again", async () => {
      const { ctx, page, errors } = await open(DESKTOP, "case-study.html?project=steering");
      await until(page, () => window.__caseTour.getState().ready && window.__caseTour.getState().t < .5 &&
        getComputedStyle(document.querySelector(".tour-stage .card-media > img")).opacity === "0");
      const clip = await page.evaluate(() => { const r = document.querySelector(".tour-stage").getBoundingClientRect(); return { x: 0, y: r.top, width: innerWidth, height: r.height }; });
      const first = await page.screenshot({ clip });
      // The first screen holds the title, the model and the three facts.
      const screen = await page.evaluate(() => ({ title: document.querySelector("#case-title").getBoundingClientRect().bottom, facts: document.querySelector(".case-summary").getBoundingClientRect().bottom, stage: document.querySelector(".tour-stage").getBoundingClientRect().height }));
      assert.ok(screen.facts <= 900 && screen.title < 300 && screen.stage >= 340, JSON.stringify(screen));
      await until(page, () => window.__caseTour.getState().t > 3);
      assert.equal((await tourState(page)).playing, true, "autoplay");
      await until(page, () => window.__caseTour.getState().ended, 70000);
      await sleep(500);
      assert.ok((await page.screenshot({ clip })).equals(first), "the last frame is the first, pixel for pixel");
      const end = await tourState(page);
      assert.equal(end.caption, -1);
      assert.equal(await page.evaluate(() => document.querySelector(".tour-toggle").getAttribute("aria-label")), "Replay the tour");
      await page.click(".tour-toggle"); await sleep(400);
      const again = await tourState(page);
      assert.ok(again.playing && again.t < 1, "replay from the start");
      assert.deepEqual(errors, []);
      await ctx.close();
    });

    await t.test("a mouse press pauses; Play resumes from the same time; a marker seeks exactly to its hold", async () => {
      const { ctx, page, errors } = await open(DESKTOP, "case-study.html?project=steering");
      await until(page, () => window.__caseTour.getState().playing && window.__caseTour.getState().t > 2.5);
      const box = await page.evaluate(() => { const r = document.querySelector(".tour-stage").getBoundingClientRect(); return { x: r.left + r.width * .7, y: r.top + r.height / 2 }; });
      await page.mouse.click(box.x, box.y);
      const paused = await tourState(page); await sleep(500);
      assert.equal(paused.playing, false);
      assert.equal((await tourState(page)).t, paused.t, "the clock holds");
      await page.click(".tour-toggle"); await sleep(500);
      const resumed = await tourState(page);
      assert.ok(resumed.playing && resumed.t > paused.t && resumed.t < paused.t + 1, "resumes where it was");
      // Every step mark, out of order: the hold is exact and its leader ends on the named part.
      for (const index of [6, 2, 8, 4, 0, 7, 1, 5, 3]) {
        await page.click(`.tour-marker[data-beat="${index}"]`); await sleep(250);
        const s = await tourState(page), hold = await page.evaluate((i) => window.__caseTour.timeline.beats[i].holdTime, index);
        assert.equal(s.t, hold); assert.equal(s.playing, false); assert.equal(s.caption, index);
        assert.equal(await page.evaluate(() => document.querySelector(".tour-marker[aria-current=step]").dataset.beat), String(index));
        const hit = await page.evaluate(() => window.__caseTourRender.leaderHit());
        assert.equal(hit.hit, hit.target, `the leader ends on ${hit.target}`);
      }
      // Scrolling the stage more than half away holds the clock; back in view it resumes.
      await page.click(".tour-toggle"); await sleep(300);
      await page.mouse.move(700, 300); await page.mouse.wheel(0, 700); await sleep(500);
      const away = await tourState(page);
      assert.ok(away.holds.includes("offscreen") && !away.playing, "a wheel scrolls the page and the tour waits");
      await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" })); await sleep(600);
      assert.ok((await tourState(page)).playing, "back in view, it plays on");
      assert.deepEqual(errors, []);
      await ctx.close();
    });

    await t.test("phone: a drag over the stage scrolls the page without pausing; a tap pauses", async () => {
      const { ctx, page, errors } = await open(PHONE, "case-study.html?project=steering");
      await until(page, () => window.__caseTour.getState().playing && window.__caseTour.getState().t > 1.5);
      const screen = await page.evaluate(() => ({ facts: document.querySelector(".case-summary").getBoundingClientRect().bottom, overflow: document.documentElement.scrollWidth - innerWidth }));
      assert.ok(screen.facts <= 844, `the facts end at ${screen.facts}`); assert.equal(screen.overflow, 0);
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
      // Every beat's caption fits its fixed box under the stage (the facts never move).
      for (let index = 0; index < 9; index++) {
        await page.evaluate((i) => window.__caseTour.seekBeat(i), index); await sleep(200);
        const fit = await page.evaluate(() => { const c = document.querySelector(".tour-caption"); return { over: c.scrollHeight - c.clientHeight, ink: Math.max(...[...c.querySelectorAll("p")].map((n) => n.getBoundingClientRect().bottom)), controls: document.querySelector(".tour-controls").getBoundingClientRect().top }; });
        assert.ok(fit.over <= 0 && fit.ink <= fit.controls, `beat ${index + 1}: caption fits (${JSON.stringify(fit)})`);
      }
      assert.deepEqual(errors, []);
      await ctx.close();
    });

    await t.test("reduced motion: no autoplay; a marker shows its beat still", async () => {
      const { ctx, page, errors } = await open({ ...DESKTOP, reducedMotion: "reduce" }, "case-study.html?project=steering");
      await until(page, () => window.__caseTour.getState().ready);
      await sleep(1200);
      const idle = await tourState(page);
      assert.equal(idle.playing, false); assert.equal(idle.t, 0);
      assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector(".tour-toggle")).display), "none", "no Play button is rendered");
      await page.click('.tour-marker[data-beat="3"]'); await sleep(250);
      const clip = { x: 0, y: 200, width: 1440, height: 500 };
      const a = await page.screenshot({ clip }); await sleep(150);
      assert.ok(a.equals(await page.screenshot({ clip })), "a still");
      assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector(".tour-title")).opacity), "1");
      assert.deepEqual(errors, []);
      await ctx.close();
    });

    await t.test("without WebGL: the cover and the nine steps as text; the model is never requested", async () => {
      const bare = await chromium.launch({ channel: "chrome", headless: true, args: ["--disable-webgl", "--disable-webgl2"] });
      const { ctx, page, errors, requests } = await open(DESKTOP, "case-study.html?project=steering", { launch: bare });
      await sleep(2500);
      const s = await page.evaluate(() => ({ mode: document.querySelector(".case-animation-host").dataset.tourMode,
        shown: [...document.querySelectorAll(".tour-beats li")].filter((li) => li.getBoundingClientRect().height > 0).length }));
      assert.deepEqual(s, { mode: "static", shown: 9 });
      assert.deepEqual(requests.filter((u) => /studio-motion|studio-inspector|three\.module|project-model-tour-render|steering-fea/.test(u)), []);
      assert.deepEqual(errors, []);
      await ctx.close(); await bare.close();
    });

    await t.test("the FEA beat: the shaft carries the field over its own surface, with its legend inside the stage; elsewhere it is plain", async () => {
      for (const [options, size] of [[DESKTOP, 1440], [PHONE, 390]]) {
        const { ctx, page, errors } = await open(options, "case-study.html?project=steering");
        await until(page, () => window.__caseTour.getState().ready);
        const index = await page.evaluate(() => window.__caseTour.timeline.beats.findIndex((beat) => beat.id === "fea"));
        await page.evaluate((i) => window.__caseTour.seekBeat(i), index);
        await until(page, () => window.__caseTourRender.fieldState().visible, 15000); await sleep(300);
        const f = await page.evaluate(() => window.__caseTourRender.fieldState());
        assert.ok(f.loaded && f.attached && f.sweep === 1 && f.mix === 1, `${size}: ${JSON.stringify(f)}`);
        assert.ok(f.boxDelta < 0.003, `${size}: the field surface sits on the shaft (box differs by ${f.boxDelta} units)`);
        assert.ok(f.matrixDelta !== null && f.matrixDelta < 1e-9, `${size}: the field is placed where the shaft is (world matrices differ by ${f.matrixDelta})`);
        const hit = await page.evaluate(() => window.__caseTourRender.leaderHit());
        assert.equal(hit.hit, "mat_steel_part_11", `${size}: the leader ends on the analysed shaft`);
        const labels = await page.evaluate(() => { const stage = document.querySelector(".tour-stage").getBoundingClientRect();
          return [...document.querySelectorAll(".tour-overlay text")].filter((n) => Number(getComputedStyle(n).opacity) > .5 && n.textContent).map((n) => { const b = n.getBoundingClientRect();
            return { text: n.textContent, size: parseFloat(getComputedStyle(n).fontSize), inside: b.left >= stage.left && b.right <= stage.right && b.top >= stage.top && b.bottom <= stage.bottom }; }); });
        for (const text of ["100 N·m", "Fixed", "Displacement (mm)", "0", "0.0842"]) {
          const label = labels.find((item) => item.text === text);
          assert.ok(label && label.inside && label.size >= 11, `${size}: "${text}" on stage, inside it, at 11 px or more (${JSON.stringify(label)})`);
        }
        // Other beats: no field.
        await page.evaluate((i) => window.__caseTour.seekBeat(i), index + 1); await sleep(300);
        assert.equal(await page.evaluate(() => window.__caseTourRender.fieldState().visible), false, `${size}: no field outside its beat`);
        assert.deepEqual(errors, []);
        await ctx.close();
      }
    });

    await t.test("the magnet and its mount stay put while the wheel turns the lower shaft", async () => {
      const { ctx, page, errors } = await open(DESKTOP, "case-study.html?project=steering");
      await until(page, () => window.__caseTour.getState().ready);
      // Beats 2, 5 and 8 turn the wheel; at the goal and hardware holds it stands at -45 degrees.
      for (const id of ["goal", "hardware"]) {
        const index = await page.evaluate((name) => window.__caseTour.timeline.beats.findIndex((beat) => beat.id === name), id);
        await page.evaluate((i) => window.__caseTour.seekBeat(i), index); await sleep(300);
        assert.ok(Math.abs((await page.evaluate(() => window.__caseTourRender.getState().wheel)) + Math.PI / 4) < 1e-9, `${id}: wheel at -45`);
        for (const name of ["mat_printed_part_2", "mat_steel_part_18"]) {
          const pose = await page.evaluate((n) => window.__caseTourRender.partPose(n), name);
          assert.equal(pose.group, "fixed_frame");
          pose.position.forEach((v, c) => assert.ok(Math.abs(v - pose.source.position[c]) < 1e-9, `${id}: ${name} has not moved`));
          pose.quaternion.forEach((v, c) => assert.ok(Math.abs(v - pose.source.quaternion[c]) < 1e-9, `${id}: ${name} has not turned`));
        }
        const shaft = await page.evaluate(() => window.__caseTourRender.partPose("mat_steel_part_11"));
        assert.ok(shaft.quaternion.some((v, c) => Math.abs(v - shaft.source.quaternion[c]) > 1e-3), `${id}: the lower shaft has turned`);
      }
      assert.deepEqual(errors, []);
      await ctx.close();
    });

    await t.test("?story=classic and every other project keep today's pinned story and never load the tour", async () => {
      for (const url of ["case-study.html?project=steering&story=classic", "case-study.html?project=vineRobot", "project-3d.html?project=scanner", "project-3d.html?project=steering&story=classic"]) {
        const { ctx, page, errors, requests } = await open(DESKTOP, url);
        await sleep(1800);
        const s = await page.evaluate(() => ({ tour: !!document.querySelector(".case-tour, .case-tour-first"), story: !!document.querySelector(".case-motion-story.is-enhanced") }));
        assert.deepEqual(s, { tour: false, story: true }, url);
        assert.deepEqual(requests.filter((u) => /project-model-tour-(20261203|render)/.test(u) && !/\.css/.test(u)), [], `${url}: no tour module`);
        assert.deepEqual(errors, [], url);
        await ctx.close();
      }
    });
  } finally {
    await browser.close();
    await server.close();
  }
});
