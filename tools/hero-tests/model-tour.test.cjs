// The steering model tour (v2 of 2026-12-04, on the shared engine project-model-tour-20261221.js since 2026-12-05) in Chrome:
// it plays by itself after the arrival, runs to its end and settles on frame 0 (pixel for pixel the
// frame it started from); a mouse press on the stage pauses it, a touch drag scrolls the page and does
// not; a marker seeks exactly to its beat's hold; reduced motion never plays and shows still beats;
// without WebGL the stage is the cover and the steps as text; the canvas draws at the screen's density
// (3 on a DPR 3 phone, 2 on a DPR 1 desktop); the FEA beats show the displacement, then the von Mises
// stress; the ripple beat draws the script's two plots and its trace follows the wheel; ?story=classic
// and every project without a tour keep the pinned story and never load the tour (the vine robot's own
// tour is tools/hero-tests/model-tour-vineRobot.test.cjs). Since 2026-12-15 the tour has two chapters on one
// stage, Design (eight beats since machining-20261216, which removed the goal, requirements, phasing and build beats;
// it was twelve: the 2026-12-04 eleven and the fatigue estimate after the stress) and Fabrication
// (five): the play runs through both; a chapter button shows its steps and plays from its first beat; the making
// beats' leaders end on the welds and the shaft; the fatigue beat colours its two cross screws by their field,
// with its legend inside the stage.
// wow-20261221: the validation beat closes the tour (Design seven beats, Fabrication six with it); 115.9 s, 118.3 s since steering-process-20261222; 126.3 s since steering-goals-20261227, 128.8 s since steering-mk7-20270110, 160.1 s since reading-pace-20261227 (the free play and the sheared screws: Design nine beats).
//
//   node --test tools/hero-tests/model-tour.test.cjs
//   (Playwright with Chrome: set PLAYWRIGHT_MODULE to its folder if it is not resolvable as "playwright";
//   MODEL_TOUR_PORT chooses the local server's port (default: any free port). Without Playwright it is
//   skipped. About 3 minutes: one full 160.1 s tour.)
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
      await until(page, () => window.__caseTour?.getState().playing && window.__caseTour.getState().t > 0 &&
        getComputedStyle(document.querySelector(".tour-stage .card-media > img")).opacity === "0");
      const clip = await page.evaluate(() => { const r = document.querySelector(".tour-stage").getBoundingClientRect(); return { x: 0, y: r.top, width: innerWidth, height: r.height }; });
      // (wow-20261221: this opening moves from 0.2 s, so the picture of frame 0 is taken at 0, once the tour has started by itself)
      await page.evaluate(() => { window.__caseTour.pause(); window.__caseTour.seekTime(0); }); await sleep(300);
      const first = await page.screenshot({ clip });
      await page.evaluate(() => window.__caseTour.play());
      // The first screen holds the title and the model; the three facts start just below it (tour-facts.test.cjs).
      const screen = await page.evaluate(() => ({ title: document.querySelector("#case-title").getBoundingClientRect().bottom, tour: document.querySelector(".case-tour").getBoundingClientRect().bottom, facts: document.querySelector(".case-summary").getBoundingClientRect().top, stage: document.querySelector(".tour-stage").getBoundingClientRect().height }));
      assert.ok(screen.tour <= 900 && screen.facts >= 899 && screen.title < 300 && screen.stage >= 340, JSON.stringify(screen));
      await until(page, () => window.__caseTour?.getState().t > 3);
      assert.equal((await tourState(page)).playing, true, "plays on");
      await until(page, () => window.__caseTour?.getState().ended, 190000);
      await sleep(500);
      const last = await page.screenshot({ clip });
      if (!last.equals(first) && process.env.MODEL_TOUR_DUMP) { fs.writeFileSync(path.join(process.env.MODEL_TOUR_DUMP, "first.png"), first); fs.writeFileSync(path.join(process.env.MODEL_TOUR_DUMP, "last.png"), last); }
      assert.ok(last.equals(first), "the last frame is the first, pixel for pixel");
      const end = await tourState(page);
      assert.equal(end.caption, -1);
      assert.equal(await page.evaluate(() => document.querySelector(".tour-toggle").getAttribute("aria-label")), "Replay the tour");
      await page.click(".tour-toggle"); await sleep(400);
      const again = await tourState(page);
      assert.ok(again.playing && again.t < 1, "replay from the start");
      assert.deepEqual(errors, []);
      await ctx.close();
    });

    await t.test("a mouse press pauses; Play resumes from the same time; a timeline step seeks exactly to its hold", async () => {
      const { ctx, page, errors } = await open(DESKTOP, "case-study.html?project=steering");
      await until(page, () => window.__caseTour?.getState().playing && window.__caseTour.getState().t > 2.5);
      const box = await page.evaluate(() => { const r = document.querySelector(".tour-stage").getBoundingClientRect(); return { x: r.left + r.width * .7, y: r.top + r.height / 2 }; });
      await page.mouse.click(box.x, box.y);
      const paused = await tourState(page); await sleep(500);
      assert.equal(paused.playing, false);
      assert.equal((await tourState(page)).t, paused.t, "the clock holds");
      await page.click(".tour-toggle"); await sleep(500);
      const resumed = await tourState(page);
      assert.ok(resumed.playing && resumed.t > paused.t && resumed.t < paused.t + 1, "resumes where it was");
      // Every step, out of order: the hold is exact and its leader ends on the named part (the
      // ripple beat and the two lathe beats have none: their words are about the plots or the bar; nor has the
      // fatigue beat: a line to one of its two screws would rank them).
      // The second chapter's steps show once its button is pressed (2026-12-15).
      // (navigator-20261215: the numbered marks became the timeline's segments; a step is chosen from the keyboard,
      // Enter on its segment, which seeks to its hold; a pointer press seeks to the time under the pointer instead,
      // tools/hero-tests/model-tour-navigator.test.cjs)
      // (steering-goals-20261227: fifteen beats, Design 0-8 and Fabrication 9-14)
      for (const index of [4, 2, 7, 8, 0, 6, 5, 3, 1, "how", 12, 10, 14, 9, 11, 13]) {
        if (index === "how") {
          await page.click('.tour-chapter[data-chapter="1"]'); await sleep(300);
          const s = await tourState(page), start = await page.evaluate(() => window.__caseTour.timeline.chapters[1].start);
          assert.ok(s.playing && s.t >= start && s.t < start + 1, `the chapter button plays its first beat (${s.t})`);
          assert.equal(await page.evaluate(() => [...document.querySelectorAll(".tour-segments:not([hidden]) .tour-segment")].map((b) => b.dataset.beat).join()), "9,10,11,12,13,14");
          assert.equal(await page.evaluate(() => document.querySelector('.tour-chapter[data-chapter="1"]').getAttribute("aria-pressed")), "true");
          continue;
        }
        await page.focus(`.tour-segment[data-beat="${index}"]`); await page.keyboard.press("Enter"); await sleep(250);
        const s = await tourState(page), beat = await page.evaluate((i) => { const b = window.__caseTour.timeline.beats[i]; return { hold: b.holdTime, id: b.id, leader: Boolean(b.leader) }; }, index);
        assert.equal(s.t, beat.hold); assert.equal(s.playing, false); assert.equal(s.caption, index);
        assert.equal(await page.evaluate(() => document.querySelector(".tour-segment[aria-current=step]").dataset.beat), String(index));
        const hit = await page.evaluate(() => window.__caseTourRender.leaderHit());
        // (owner, 2026-12-25: the line itself is not shown at any width; where it would end is still worked out, and checked)
        assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector(".tour-leader")).display), "none", `${beat.id}: no line from the words to the part`);
        if (beat.leader) assert.equal(hit.hit, hit.target, `the leader ends on ${hit.target}`);
        else assert.equal(hit, null, `${beat.id}: no leader`);
      }
      // Back to the first chapter's steps; scrolling the stage more than half away holds the clock; back in view it resumes.
      await page.click('.tour-chapter[data-chapter="0"]'); await sleep(300);
      assert.equal(await page.evaluate(() => document.querySelectorAll(".tour-segments:not([hidden]) .tour-segment").length), 9);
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
      await until(page, () => window.__caseTour?.getState().playing && window.__caseTour.getState().t > 1.5);
      const screen = await page.evaluate(() => ({ tour: document.querySelector(".case-tour").getBoundingClientRect().bottom, overflow: document.documentElement.scrollWidth - innerWidth }));
      assert.ok(screen.tour <= 844, `the tour ends at ${screen.tour}`); assert.equal(screen.overflow, 0);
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
      // Every beat's caption fits its fixed box under the stage (the facts never move), in both chapters.
      for (let index = 0; index < 15; index++) {
        await page.evaluate((i) => window.__caseTour.seekBeat(i), index); await sleep(200);
        const fit = await page.evaluate(() => { const c = document.querySelector(".tour-caption"); return { over: c.scrollHeight - c.clientHeight, ink: Math.max(...[...c.querySelectorAll("p")].map((n) => n.getBoundingClientRect().bottom)), controls: document.querySelector(".tour-controls").getBoundingClientRect().top }; });
        assert.ok(fit.over <= 0 && fit.ink <= fit.controls, `beat ${index + 1}: caption fits (${JSON.stringify(fit)})`);
      }
      assert.deepEqual(errors, []);
      await ctx.close();
    });

    await t.test("reduced motion: no autoplay; a timeline step shows its beat still", async () => {
      const { ctx, page, errors } = await open({ ...DESKTOP, reducedMotion: "reduce" }, "case-study.html?project=steering");
      await until(page, () => window.__caseTour?.getState().ready && !window.__caseTourRender?.getState().deferred); // (realism-20261217: and the second chapter built, tools/model-tour/README.md "Merge round")
      await sleep(1200);
      const idle = await tourState(page);
      assert.equal(idle.playing, false); assert.equal(idle.t, 0);
      assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector(".tour-toggle")).display), "none", "no Play button is rendered");
      await page.click('.tour-segment[data-beat="3"]'); await sleep(250);
      const clip = { x: 0, y: 200, width: 1440, height: 500 };
      const a = await page.screenshot({ clip }); await sleep(150);
      assert.ok(a.equals(await page.screenshot({ clip })), "a still");
      assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector(".tour-title")).opacity), "1");
      assert.deepEqual(errors, []);
      await ctx.close();
    });

    // realism-20261217 (merge round): steering's second chapter (machines, stock, tools, chips, beads, torch) is built,
    // keyed, compiled and baked after the tour's first frame. Entered at once, before that is done, the tour's clock
    // waits on the last picture (stalled; the controls show it playing, or, inside the tour's first 350 ms look, waiting
    // for that look as on the live site), and the chapter then plays from its start; nothing is drawn half made.
    await t.test("the Fabrication chapter entered the moment the tour is ready: the clock waits, then its first beat plays from its start", async () => {
      for (const [options, size] of [[DESKTOP, 1440], [PHONE, 390]]) {
        const { ctx, page, errors } = await open(options, "case-study.html?project=steering");
        await page.waitForFunction(() => window.__caseTour?.getState().ready, null, { timeout: 30000, polling: "raf" });
        const r = await page.evaluate(() => new Promise((done) => {
          const tour = window.__caseTour, render = window.__caseTourRender, start = tour.timeline.chapters[1].start;
          const deferred = render.getState().deferred, t0 = performance.now();
          [...document.querySelectorAll(".tour-chapter")].find((b) => b.dataset.chapter === "1").click();
          const atClick = tour.getState();
          // The first frame drawn at beat 9, the chapter's first (data-tour-beat is written when a frame is drawn): what was left then. Then,
          // for the clock, the first frame it plays (a click inside the tour's first 350 ms look at the whole object
          // waits for that look, as on the live site).
          let first = null;
          const step = (now) => {
            if (!first && document.querySelector("[data-tour-beat]").dataset.tourBeat === "9") first = { shown: now - t0, stalled: render.getState().frames.stalled || 0, left: render.getState().deferred, t: tour.getState().t };
            if (first && tour.getState().playing) return done({ deferred, start, atClick: { t: atClick.t, playing: atClick.playing, holds: atClick.holds }, ...first, firstT: first.t, t: tour.getState().t, playing: true });
            if (now - t0 > 15000) return done({ deferred, timeout: true, first });
            requestAnimationFrame(step);
          };
          requestAnimationFrame(step);
        }));
        assert.ok(!r.timeout, `${size}: the chapter's first beat is drawn (${JSON.stringify(r)})`);
        assert.ok(Math.abs(r.atClick.t - r.start) < 1e-9 && (r.atClick.playing || r.atClick.holds.every((hold) => hold === "waiting")), `${size}: the click seeks to the chapter and plays, or waits only for the first look (${JSON.stringify(r)})`);
        assert.ok(r.left === false, `${size}: built by the first frame that shows it (${JSON.stringify(r)})`);
        assert.ok(r.firstT >= r.start && r.firstT < r.start + 0.5 && r.t >= r.start && r.t < r.start + 0.5, `${size}: it shows and plays from the chapter's start (the clock waited): ${JSON.stringify(r)}`);
        assert.ok(!r.deferred || r.stalled > 0, `${size}: entered before the build was done, the clock waited (${JSON.stringify(r)})`);
        await sleep(1200);
        const later = await tourState(page);
        assert.ok(later.playing && later.t > r.t + 0.5, `${size}: then it plays on (${later.t})`);
        assert.deepEqual(errors, []);
        await ctx.close();
      }
    });

    await t.test("without WebGL: the cover and the fifteen steps (two chapters) as text; the model is never requested", async () => {
      const bare = await chromium.launch({ channel: "chrome", headless: true, args: ["--disable-webgl", "--disable-webgl2"] });
      const { ctx, page, errors, requests } = await open(DESKTOP, "case-study.html?project=steering", { launch: bare });
      await sleep(2500);
      const s = await page.evaluate(() => ({ mode: document.querySelector(".case-animation-host").dataset.tourMode,
        shown: [...document.querySelectorAll(".tour-beats li")].filter((li) => li.getBoundingClientRect().height > 0).length }));
      assert.deepEqual(s, { mode: "static", shown: 15 });
      assert.deepEqual(requests.filter((u) => /studio-motion|studio-inspector|three\.module|project-model-tour-render|steering-fea|steering-fatigue/.test(u)), []);
      assert.deepEqual(errors, []);
      await ctx.close(); await bare.close();
    });

    await t.test("the FEA beats: the shaft carries the displacement, then the von Mises stress, over its own surface, with their legends inside the stage; elsewhere it is plain", async () => {
      const labelsOnStage = (page) => page.evaluate(() => { const stage = document.querySelector(".tour-stage").getBoundingClientRect();
        return [...document.querySelectorAll(".tour-overlay text")].filter((n) => Number(getComputedStyle(n).opacity) > .5 && n.textContent).map((n) => { const b = n.getBoundingClientRect();
          return { text: n.textContent, size: parseFloat(getComputedStyle(n).fontSize), inside: b.left >= stage.left && b.right <= stage.right && b.top >= stage.top && b.bottom <= stage.bottom }; }); });
      for (const [options, size] of [[DESKTOP, 1440], [PHONE, 390]]) {
        const { ctx, page, errors } = await open(options, "case-study.html?project=steering");
        await until(page, () => window.__caseTour?.getState().ready && !window.__caseTourRender?.getState().deferred); // (realism-20261217: and the second chapter built, tools/model-tour/README.md "Merge round")
        const index = await page.evaluate(() => window.__caseTour.timeline.beats.findIndex((beat) => beat.id === "fea"));
        for (const [beat, stress, texts] of [[index, 0, ["100 N·m", "Fixed", "Displacement (mm)", "0", "0.0842"]], [index + 1, 1, ["100 N·m", "Fixed", "Von Mises stress (MPa)", "0", "272"]]]) {
          await page.evaluate((i) => window.__caseTour.seekBeat(i), beat);
          await until(page, () => window.__caseTourRender.fieldState().visible, 15000); await sleep(300);
          const f = await page.evaluate(() => window.__caseTourRender.fieldState());
          assert.ok(f.loaded && f.attached && f.sweep === 1 && f.mix === 1 && f.stress === stress, `${size}: ${JSON.stringify(f)}`);
          assert.ok(f.boxDelta < 0.003, `${size}: the field surface sits on the shaft (box differs by ${f.boxDelta} units)`);
          assert.ok(f.matrixDelta !== null && f.matrixDelta < 1e-9, `${size}: the field is placed where the shaft is (world matrices differ by ${f.matrixDelta})`);
          const hit = await page.evaluate(() => window.__caseTourRender.leaderHit());
          assert.equal(hit.hit, "mat_steel_part_11", `${size}: the leader ends on the analysed shaft`);
          const labels = await labelsOnStage(page);
          for (const text of texts) {
            const label = labels.find((item) => item.text === text);
            assert.ok(label && label.inside && label.size >= 11, `${size}: "${text}" on stage, inside it, at 11 px or more (${JSON.stringify(label)})`);
          }
        }
        // Other beats: no field.
        await page.evaluate((i) => window.__caseTour.seekBeat(i), index + 2); await sleep(300);
        assert.equal(await page.evaluate(() => window.__caseTourRender.fieldState().visible), false, `${size}: no field outside its beats`);
        assert.deepEqual(errors, []);
        await ctx.close();
      }
    });

    // 2026-12-15: the fatigue beat (after the stress). Its two cross screws (drawn: not in the CAD) carry their static
    // von Mises field; the shaft is see-through round them; the legend is inside the stage; no leader; elsewhere no
    // screws and no screw field. Both pages, at 1440 and 390 (the 320 to 1280 widths: the release's own sweep).
    await t.test("the fatigue beat: the two cross screws carry their field inside the stage, with its legend; no leader; elsewhere neither", async () => {
      const labelsOnStage = (page) => page.evaluate(() => { const stage = document.querySelector(".tour-stage").getBoundingClientRect();
        return [...document.querySelectorAll(".tour-overlay text")].filter((n) => Number(getComputedStyle(n).opacity) > .5 && n.textContent).map((n) => { const b = n.getBoundingClientRect();
          return { text: n.textContent, size: parseFloat(getComputedStyle(n).fontSize), inside: b.left >= stage.left && b.right <= stage.right && b.top >= stage.top && b.bottom <= stage.bottom }; }); });
      for (const [options, size, url] of [[DESKTOP, 1440, "case-study.html?project=steering"], [PHONE, 390, "project-3d.html?project=steering"]]) {
        const { ctx, page, errors, requests } = await open(options, url);
        await until(page, () => window.__caseTour?.getState().ready && !window.__caseTourRender?.getState().deferred); // (realism-20261217: and the second chapter built, tools/model-tour/README.md "Merge round")
        const index = await page.evaluate(() => window.__caseTour.timeline.beats.findIndex((beat) => beat.id === "fatigue"));
        assert.equal(index, 7, "the eighth beat, after the sheared screws (steering-goals-20261227; the sixth before)");
        await page.evaluate((i) => window.__caseTour.seekBeat(i), index);
        await until(page, () => window.__caseTourRender.screwFieldState().visible, 15000); await sleep(400);
        const f = await page.evaluate(() => window.__caseTourRender.screwFieldState());
        assert.ok(f.loaded && f.attached && f.sweep === 1 && f.mix === 1 && f.vertices === 4038, `${size}: ${JSON.stringify(f)}`);
        assert.ok(f.matrixDelta !== null && f.matrixDelta < 1e-9, `${size}: the screws' field is placed where the shaft is (${f.matrixDelta})`);
        assert.equal(await page.evaluate(() => window.__caseTourRender.fieldState().visible), false, `${size}: the shaft's own field is off`);
        assert.equal(await page.evaluate(() => window.__caseTourRender.leaderHit()), null, `${size}: no leader`);
        const boxes = await page.evaluate(() => window.__caseTourRender.tourPartBoxes());
        assert.deepEqual(boxes.map((box) => box.name).sort(), ["fatigue-nut-lower", "fatigue-nut-upper", "fatigue-screw-lower", "fatigue-screw-upper"], `${size}: the two screws with their nuts, and no other tour part`);
        for (const box of boxes) assert.ok(box.left >= 0 && box.top >= 0 && box.right <= box.width && box.bottom <= box.height, `${size}: ${box.name} inside the stage (${JSON.stringify(box)})`);
        const labels = await labelsOnStage(page);
        for (const text of ["Von Mises stress (MPa)", "0", "1,100+"]) {
          const label = labels.find((item) => item.text === text);
          assert.ok(label && label.inside && label.size >= 11, `${size}: "${text}" on stage, inside it, at 11 px or more (${JSON.stringify(label)})`);
        }
        const caption = await page.evaluate(() => ({ beat: document.querySelector(".tour-caption").dataset.beat, text: document.querySelector(".tour-caption").textContent.replace(/\s+/g, " ").trim() }));
        assert.equal(caption.beat, "fatigue");
        assert.match(caption.text, size === 1440 ? /About 5 endurance events for the two M4 class 12\.9 cross screws, from fastener fatigue data; infinite life predicted in the plain shaft section\./ : /About 5 endurance events for the two M4 class 12\.9 cross screws/);
        assert.equal(requests.filter((u) => /steering-fatigue-20261215\/cross-screws-field\.bin\.gz/.test(u)).length, 1, `${size}: the field is requested once`);
        // The beats round it: no screw field, and no screws but the screws beat's: at its hold the Mk.7 joint, sheared (steering-mk7-20270110), and none of Mk.8's with it.
        for (const other of [index - 1, index + 1]) {
          await page.evaluate((i) => window.__caseTour.seekBeat(i), other); await sleep(300);
          assert.equal(await page.evaluate(() => window.__caseTourRender.screwFieldState().visible), false, `${size}: no screw field in beat ${other + 1}`);
          assert.deepEqual((await page.evaluate(() => window.__caseTourRender.tourPartBoxes())).map((box) => box.name).filter((name, k, all) => all.indexOf(name) === k).sort(), other < index ? ["mk7-joint-pinion", "mk7-joint-screws", "mk7-joint-shaft"] : [], `${size}: the screws in beat ${other + 1}`);
        }
        assert.deepEqual(errors, []);
        await ctx.close();
      }
    });

    // steering-process-20261222: the chuck is drawn whole and solid beside the words in both lathe beats, and hangs out of the views' spans toward
    // them; how far depends on the window's size and shape. From the moment the view is in on the work until the chuck goes, white stands between.
    await t.test("the lathe beats: the chuck stands clear of the words at every desktop size", async () => {
      const { ctx, page, errors } = await open(DESKTOP, "case-study.html?project=steering");
      await until(page, () => window.__caseTour?.getState().ready && !window.__caseTourRender?.getState().deferred);
      // (every machine file in, so no seek waits for one; then each instant is measured once its own picture has been drawn)
      await until(page, () => { const files = Object.values(window.__caseTourRender.assetState()?.files || {}); return files.length > 0 && files.every((state) => state === "ready"); });
      for (const [width, height] of [[1024, 768], [1180, 820], [1280, 800], [1366, 768], [1440, 900], [1486, 750], [1536, 864], [1920, 1080], [2560, 1440]]) {
        await page.setViewportSize({ width, height }); await sleep(500);
        for (const [id, from, to] of [["made-lathe-shaft", 3.6, 12], ["made-lathe-cage", 2.2, 12.4]]) { let met = 0; for (let u = from; u <= to + 1e-6; u += 0.4) {
          const drawn = await page.evaluate(({ id, u }) => {
            const beat = window.__caseTour.timeline.beats.find((item) => item.id === id), { renders } = window.__caseTourRender.getState().frames;
            window.__caseTour.pause?.(); window.__caseTour.seekTime(beat.start + u); return renders;
          }, { id, u });
          await page.waitForFunction((renders) => window.__caseTourRender.getState().frames.renders > renders && !window.__caseTourRender.assetState().waiting, drawn, { timeout: 10000 });
          const seen = await page.evaluate(() => new Promise((done) => {
            requestAnimationFrame(() => requestAnimationFrame(() => {
              const frame = document.querySelector(".tour-frame").getBoundingClientRect(), range = document.createRange();
              const rects = [".tour-title", ".tour-line"].flatMap((name) => { range.selectNodeContents(document.querySelector(`.tour-caption ${name}`)); return [...range.getClientRects()]; });
              const chuck = window.__caseTourRender.tourPartBoxes().filter((box) => box.name === "kit-chuck"); // (its two bodies and three jaws)
              done({ words: Math.max(...rects.map((rect) => rect.right)) - frame.left, chuck: chuck.length ? Math.min(...chuck.map((box) => box.left)) : null });
            }));
          }));
          assert.ok(seen.words > 100, "the words are there");
          if (seen.chuck === null) continue;
          met += 1; assert.ok(seen.chuck - seen.words >= 16, `${width}x${height}, ${id} at ${u.toFixed(1)} s: ${(seen.chuck - seen.words).toFixed(1)} px of white between the words and the chuck`);
        }
        assert.ok(met >= 18, `${width}x${height}, ${id}: the chuck was measured ${met} times`); }
      }
      assert.deepEqual(errors, []);
      await ctx.close();
    });

    // guides-assembly-20261223: one workpiece in the picture in the three machining beats, at every size. The finished shaft is out before the raw bar is in, the milled
    // one before the slug, and no finished cage stands by it. Counted where it was wrong, sixty times a second, and five times a second over the rest. (The shaft's beat from
    // its cut at 1.0 s on: before it, the steering the shaft has just come out of is still going off to the left. 900x1124 is the closest: the narrowest and highest window with the
    // words beside the model, its stage nearly square; the one is out there about a sixtieth of a second before the other is in.)
    await t.test("the machining beats: one workpiece on the stage, and never an empty stage for long", async () => {
      const works = ["mat_steel_part_11", "mat_steel_part_15", "made-shaft-stock", "made-mill-stock", "made-mill-body", "made-cage-stock"];
      for (const [options, sizes] of [[DESKTOP, [[1486, 750], [2000, 1000], [1280, 800], [1024, 768]]], [{ viewport: { width: 900, height: 1124 } }, [[900, 1124]]], [{ ...PHONE, deviceScaleFactor: 1 }, [[390, 844], [390, 664], [320, 568], [768, 1024]]]]) {
        const { ctx, page, errors } = await open(options, "case-study.html?project=steering");
        await until(page, () => window.__caseTour?.getState().ready && !window.__caseTourRender?.getState().deferred);
        await until(page, () => { const files = Object.values(window.__caseTourRender.assetState()?.files || {}); return files.length > 0 && files.every((state) => state === "ready"); });
        for (const [width, height] of sizes) {
          await page.setViewportSize({ width, height }); await sleep(500);
          for (const [id, first, busy] of [["made-lathe-shaft", 1.0167, 2], ["made-mill-shaft", 0, 0.5], ["made-lathe-cage", 0, 1.3]]) {
            const rows = await page.evaluate(async ({ id, first, busy, works }) => {
              const tour = window.__caseTour, R = window.__caseTourRender, beat = tour.timeline.beats.find((item) => item.id === id), rows = [], raf = () => new Promise((done) => requestAnimationFrame(done));
              const on = (l, t, r, b, w, h) => r > 0 && l < w && b > 0 && t < h;
              tour.pause?.();
              for (let u = first; u < beat.duration - 0.002; u += u < busy ? 1 / 60 : 0.2) {
                const { renders } = R.getState().frames;
                tour.seekTime(beat.start + u + 1e-4);
                for (let k = 0; k < 600 && (R.getState().frames.renders === renders || R.assetState().waiting); k++) await raf();
                const seen = works.filter((name) => { const box = R.partVisible(name) && R.partBox(name); return box && on(box.x0, box.y0, box.x1, box.y1, box.stage.width, box.stage.height); });
                rows.push({ u, seen, drawn: R.getState().frames.renders > renders, bare: !seen.length && !R.tourPartBoxes().some((box) => on(box.left, box.top, box.right, box.bottom, box.width, box.height)) });
              }
              return rows;
            }, { id, first, busy, works });
            const at = `${width}x${height}, ${id}`;
            for (const { u, seen, drawn } of rows) {
              assert.ok(drawn, `${at} at ${u.toFixed(3)} s: drawn`);
              assert.ok(seen.length <= 1, `${at} at ${u.toFixed(3)} s: ${seen.join(" and ")}`);
              if (u >= busy) assert.equal(seen.length, 1, `${at} at ${u.toFixed(3)} s: the workpiece is there`);
            }
            // between the one going out and the next coming in
            let run = 0; for (const { u, bare } of rows) { run = bare ? run + 1 : 0; assert.ok(run <= 6, `${at} at ${u.toFixed(3)} s: nothing on the stage for ${run} pictures`); }
            const none = rows.filter(({ u, seen }) => u < busy && !seen.length).length; assert.ok(none <= 18, `${at}: no workpiece for ${none} pictures`);
          }
        }
        assert.deepEqual(errors, []);
        await ctx.close();
      }
    });

    await t.test("the ripple beat: the script's surface and trace inside the stage, crisp, the trace following the wheel", async () => {
      for (const [options, size, density] of [[DESKTOP, 1440, 2], [PHONE, 390, 3]]) {
        const { ctx, page, errors } = await open(options, "case-study.html?project=steering");
        await until(page, () => window.__caseTour?.getState().ready && !window.__caseTourRender?.getState().deferred); // (realism-20261217: and the second chapter built, tools/model-tour/README.md "Merge round")
        // The tour's canvas draws at the screen's density (2x2 supersampled on a DPR 1 desktop).
        const canvas = await page.evaluate(() => { const c = document.getElementById("case-3d-canvas"); return { ratio: c.width / c.getBoundingClientRect().width }; });
        assert.ok(Math.abs(canvas.ratio - density) < 0.01, `${size}: the model canvas at ${canvas.ratio} device pixels per CSS pixel`);
        const index = await page.evaluate(() => window.__caseTour.timeline.beats.findIndex((beat) => beat.id === "ripple"));
        await page.evaluate((i) => window.__caseTour.seekBeat(i), index); await sleep(400);
        const r = await page.evaluate(() => window.__caseTourRender.rippleState());
        assert.ok(r.shown && r.f === 1 && r.from === -45 && r.to === 45 && r.theta === 45, `${size}: ${JSON.stringify(r)}`);
        assert.ok(Math.abs(r.canvas.width / r.canvas.cssWidth - density) < 0.02, `${size}: the surface canvas at the screen's density`);
        const geometry = await page.evaluate(() => { const stage = document.querySelector(".tour-stage").getBoundingClientRect();
          const texts = [...document.querySelectorAll(".tour-overlay text")].filter((n) => Number(getComputedStyle(n).opacity) > .5 && n.textContent.trim()).map((n) => { const b = n.getBoundingClientRect();
            return { text: n.textContent, size: Math.min(...[n, ...n.querySelectorAll("tspan")].map((t) => parseFloat(getComputedStyle(t).fontSize))), box: [b.left, b.top, b.right, b.bottom], inside: b.left >= stage.left && b.right <= stage.right && b.top >= stage.top && b.bottom <= stage.bottom }; });
          return { texts, caption: document.querySelector(".tour-caption").dataset.beat };
        });
        assert.equal(geometry.caption, "ripple");
        for (const text of ["Ripple (peak-to-peak), γ = 3°", "β1 (deg)", "β2 (deg)", "β1 27.5°, β2 30.5°, γ 3°", "ωout / ωin", "θin (deg)", "Ideal pair"]) {
          const label = geometry.texts.find((item) => item.text.replace(/\u200b/g, "") === text);
          assert.ok(label && label.inside, `${size}: "${text}" inside the stage (${JSON.stringify(label)})`);
        }
        for (const label of geometry.texts) assert.ok(label.size >= 11, `${size}: "${label.text}" at ${label.size} px (subscripts included)`);
        // No two labels of the plots overlap.
        const plotted = geometry.texts.filter((item) => item.inside);
        for (let i = 0; i < plotted.length; i++) for (let j = i + 1; j < plotted.length; j++) {
          const [a, b] = [plotted[i].box, plotted[j].box];
          const overlap = Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > 1 && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > 1;
          assert.ok(!overlap, `${size}: "${plotted[i].text}" and "${plotted[j].text}" overlap`);
        }
        // Playing on from the hold, the wheel swings back: the trace's dot is at the wheel's angle every frame.
        await page.evaluate(() => window.__caseTour.play()); await sleep(900); await page.evaluate(() => window.__caseTour.pause()); await sleep(200);
        const after = await page.evaluate(() => ({ ripple: window.__caseTourRender.rippleState(), wheel: window.__caseTourRender.getState().wheel * 180 / Math.PI }));
        assert.ok(after.ripple.theta !== null && Math.abs(after.ripple.theta - after.wheel) < 1e-9 && after.ripple.theta < 45, `${size}: ${JSON.stringify(after)}`);
        assert.deepEqual(errors, []);
        await ctx.close();
      }
    });

    await t.test("the magnet and its mount stay put while the wheel turns the lower shaft", async () => {
      const { ctx, page, errors } = await open(DESKTOP, "case-study.html?project=steering");
      await until(page, () => window.__caseTour?.getState().ready && !window.__caseTourRender?.getState().deferred); // (realism-20261217: and the second chapter built, tools/model-tour/README.md "Merge round")
      // The wheel turns in the ripple and hardware beats; at their holds it stands at +45 and -45 degrees
      // (machining-20261216: the goal beat, at -45, was removed).
      for (const id of ["ripple", "hardware"]) {
        const index = await page.evaluate((name) => window.__caseTour.timeline.beats.findIndex((beat) => beat.id === name), id);
        await page.evaluate((i) => window.__caseTour.seekBeat(i), index); await sleep(300);
        assert.ok(Math.abs(Math.abs(await page.evaluate(() => window.__caseTourRender.getState().wheel)) - Math.PI / 4) < 1e-9, `${id}: wheel at 45 either way`);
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

    await t.test("?story=classic and every project without a tour keep the pinned story and never load the tour", async () => {
      for (const url of ["case-study.html?project=steering&story=classic", "case-study.html?project=brakeSim&story=classic", "case-study.html?project=telecaster&story=classic", "case-study.html?project=materialTest&story=classic", "case-study.html?project=lineFollower&story=classic", "case-study.html?project=vineRobot&story=classic", "case-study.html?project=scanner&story=classic", "project-3d.html?project=pool&story=classic", "project-3d.html?project=steering&story=classic"]) {
        const { ctx, page, errors, requests } = await open(DESKTOP, url);
        await sleep(1800);
        const s = await page.evaluate(() => ({ tour: !!document.querySelector(".case-tour, .case-tour-first"), story: !!document.querySelector(".case-motion-story.is-enhanced") }));
        assert.deepEqual(s, { tour: false, story: true }, url);
        assert.deepEqual(requests.filter((u) => /project-model-tour-/.test(u) && !/\.css/.test(u)), [], `${url}: no tour module`);
        assert.deepEqual(errors, [], url);
        await ctx.close();
      }
    });
  } finally {
    await browser.close();
    await server.close();
  }
});
