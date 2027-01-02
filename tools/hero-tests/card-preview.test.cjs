// hover-20261203, homepage project previews (exploded.js) in Chrome: a card's model animation plays while a
// mouse rests on it or a finger presses and holds its picture; the wheel and a vertical touch always scroll
// the page, and no card ever takes them. (hold-20261203: the one exception is a touch whose hold is already
// playing: the finger may then drift and the page does not move under it.)
//
//   node --test tools/hero-tests/card-preview.test.cjs
//   (Playwright with Chrome: set PLAYWRIGHT_MODULE to its folder if it is not resolvable as "playwright";
//   PREVIEW_TEST_PORT chooses the local server's port (default: any free port). Without Playwright it is
//   skipped. About 2 minutes.)
//
// Touch here is CDP Input.dispatchTouchEvent in a phone emulation (390x844, hasTouch): a held synthetic touch,
// not a real finger. In this path Chrome raises no context menu and no callout, and the release of a long hold
// still produces a click, which is exactly what the click guard has to swallow. Real long-press behaviour
// (Android's context menu, iOS's link callout) is not reproduced here.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const http = require("http");
const path = require("path");

const SITE = path.resolve(__dirname, "../..");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2", ".jpg": "image/jpeg", ".bin": "application/octet-stream", ".pdf": "application/pdf" };
let chromium = null;
try { ({ chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright")); } catch (e) { /* skipped below */ }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const DESKTOP = { viewport: { width: 1440, height: 900 } };
const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true };
const sub = (t, name, ...rest) => (process.env.PREVIEW_ONLY && !name.includes(process.env.PREVIEW_ONLY) ? Promise.resolve() : t.test(name, ...rest));

// Per frame: every wheel event (read on window in the bubble phase, after any card's own listener), and for
// each card whether it was armed, active or showing a pose; plus "blank" frames: the stage visible without a
// decoded pose other than the cover's; and "poseOverInk": a pose shown while the card's line drawing
// (card-drawing-20261027.js) is still on its cover.
const PROBE = `(() => {
  const log = window.__pv = { wheels: 0, wheelsPrevented: 0, cards: {}, blank: 0, coverGone: 0, poseOverInk: 0 };
  addEventListener("wheel", (e) => { log.wheels += 1; if (e.defaultPrevented) log.wheelsPrevented += 1; }, { passive: true });
  const tick = () => {
    for (const card of document.querySelectorAll(".project-card.has-explode")) {
      const k = card.dataset.project, c = log.cards[k] || (log.cards[k] = { armed: 0, active: 0, playing: 0 });
      if (card.classList.contains("is-explode-armed")) c.armed += 1;
      if (card.classList.contains("is-explode-active")) c.active += 1;
      const stage = card.querySelector(".card-explode-stage"), poster = card.querySelector(".card-explode-poster");
      if (card.classList.contains("is-explode-playing")) {
        c.playing += 1;
        if (card.querySelector(".card-draw-veil, .card-draw-lines")) log.poseOverInk += 1;
      }
      if (stage && Number(getComputedStyle(stage).opacity) > 0.01) {
        const img = stage.firstElementChild;
        if (!img || !img.complete || !img.naturalWidth) log.blank += 1;
      }
      if (poster && Number(getComputedStyle(poster).opacity) < 0.99) log.coverGone += 1;
    }
    requestAnimationFrame(tick);
  };
  addEventListener("DOMContentLoaded", () => requestAnimationFrame(tick));
})();`;

function startServer() {
  const server = http.createServer((req, res) => {
    const u = new URL(req.url, "http://x");
    let p = decodeURIComponent(u.pathname);
    if (p.endsWith("/")) p += "index.html";
    const file = path.join(SITE, p);
    if (!file.startsWith(SITE) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream", "cache-control": "no-cache" });
    fs.createReadStream(file).pipe(res);
  });
  const port = Number(process.env.PREVIEW_TEST_PORT || 0);
  return new Promise((resolve) => server.listen(port, "127.0.0.1", () => resolve({
    base: `http://127.0.0.1:${server.address().port}`, close: () => new Promise((r) => server.close(r)),
  })));
}

const FRAME_URL = /\/assets\/exploded\/.+\.(bin|webp)(\?|$)/;
async function open(browser, base, opts = DESKTOP, query = "?draw=off", init = null) {
  const ctx = await browser.newContext(opts);
  await ctx.addInitScript(PROBE);
  if (init) await ctx.addInitScript(init);
  const page = await ctx.newPage();
  const errors = [], frames = [];
  // frames.inflight / frames.maxInflight: frame requests in flight at once (the loader's limit is 3).
  frames.inflight = 0; frames.maxInflight = 0;
  const settled = (r) => { if (FRAME_URL.test(r.url())) frames.inflight -= 1; };
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("request", (r) => { if (FRAME_URL.test(r.url())) { frames.push(r.url()); frames.inflight += 1; frames.maxInflight = Math.max(frames.maxInflight, frames.inflight); } });
  page.on("requestfinished", settled);
  page.on("requestfailed", settled);
  await page.goto(`${base}/index.html${query}`, { waitUntil: "load" });
  await page.waitForFunction(() => window.cardExplosions && window.cardExplosions.inspect
    && document.querySelectorAll(".project-card.has-explode").length === 15, null, { timeout: 15000 });
  return { ctx, page, errors, frames };
}
const resetLog = (page) => page.evaluate(() => { const l = window.__pv; l.wheels = 0; l.wheelsPrevented = 0; l.cards = {}; l.blank = 0; l.coverGone = 0; l.poseOverInk = 0; });
// Line art on: the hero has ended and the cards wait in pencil off screen.
async function linesReady(page) {
  await page.waitForFunction(() => window.__heroDraw && window.__heroDraw.state === "done", null, { timeout: 15000 });
  await page.waitForFunction(() => window.__cardDraw && Object.values(window.__cardDraw.cards).filter((c) => c.phase === "primed").length >= 14, null, { timeout: 15000 });
}
const drawOf = (page, key) => page.evaluate((k) => ({ ...window.__cardDraw.cards[k] }), key);
const log = (page) => page.evaluate(() => window.__pv);
// The card's media box (viewport px), a point on its picture clear of the slider band, and its preview state:
// shown (a pose other than the cover is on screen, is-explode-playing), playing (a pass is running or holding),
// armed (the rest is complete: the slider shows), range (the slider's value), owner, progress, pressing.
const card = (page, key) => page.evaluate((k) => {
  const c = document.querySelector(`.project-card[data-project="${k}"]`);
  const m = c.querySelector(".card-media").getBoundingClientRect();
  return { ...window.cardExplosions.inspect(c), x: Math.round(m.left + m.width / 2), y: Math.round(m.top + m.height * 0.4),
    top: m.top, bottom: m.bottom, shown: c.classList.contains("is-explode-playing"), armed: c.classList.contains("is-explode-armed"),
    range: Number(c.querySelector(".card-explode-controls input").value) };
}, key);
// The card's picture centred in the window (instant), then the page left to settle.
async function centre(page, key) {
  await page.evaluate((k) => {
    const m = document.querySelector(`.project-card[data-project="${k}"] .card-media`).getBoundingClientRect();
    scrollTo({ top: Math.round(m.top + scrollY - (innerHeight - m.height) / 2), behavior: "instant" });
  }, key);
  await sleep(250);
}
async function settleScroll(page, quietMs = 250, capMs = 6000) {
  const t0 = Date.now();
  let y = await page.evaluate(() => scrollY), quiet = Date.now();
  while (Date.now() - t0 < capMs) {
    await sleep(40);
    const n = await page.evaluate(() => scrollY);
    if (n !== y) { y = n; quiet = Date.now(); } else if (Date.now() - quiet >= quietMs) break;
  }
}
const playingNow = (page, key, timeout = 8000) => page.waitForFunction((k) =>
  document.querySelector(`.project-card[data-project="${k}"]`).classList.contains("is-explode-playing"), key, { timeout });
const touch = (cdp, type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" || type === "touchCancel" ? [] : [{ x, y, id: 1, radiusX: 4, radiusY: 4, force: 1 }] });

test("homepage previews play on a rest or a press-and-hold, never on the wheel", { skip: !chromium && "Playwright not found (set PLAYWRIGHT_MODULE)" }, async (t) => {
  const server = await startServer();
  const { base } = server;
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || "chrome", headless: true });
  try {
    await sub(t, "a mouse rest plays the card at its fixed pace to the last pose and holds; leaving cuts back to the cover", async () => {
      const { ctx, page, errors, frames } = await open(browser, base);
      await centre(page, "steering");
      const c = await card(page, "steering");
      await page.mouse.move(c.x - 40, c.y);
      await page.mouse.move(c.x, c.y, { steps: 4 });
      await playingNow(page, "steering");
      const t0 = Date.now();
      await page.waitForFunction(() => window.cardExplosions.inspect(document.querySelector('.project-card[data-project="steering"]')).progress === 1, null, { timeout: 10000 });
      const ms = Date.now() - t0;
      const end = await card(page, "steering");
      assert.equal(end.range, 100, "the dot reaches the end with the pose");
      assert.equal(end.owner, "hover");
      // 121 frames at 40 a second: about 3 s from the first pose to the last.
      assert.ok(ms > 2200 && ms < 4800, `a pass took ${ms} ms`);
      await sleep(700);
      assert.equal((await card(page, "steering")).progress, 1, "it holds on the last pose");
      assert.ok(frames.length > 0, "frames were requested on the rest");
      await page.mouse.move(6, c.y);
      await sleep(120);
      const off = await card(page, "steering");
      assert.deepEqual([off.shown, off.playing, off.armed, off.range, off.progress], [false, false, false, 0, 0], "back to the frame-0 cover");
      assert.equal((await log(page)).blank, 0, "the stage never showed without a decoded pose");
      assert.deepEqual(errors, []);
      await ctx.close();
    });

    await sub(t, "the wheel over a card always scrolls the page: no card takes it, and the card under the wheel stays on its cover", async () => {
      const { ctx, page, errors, frames } = await open(browser, base);
      await centre(page, "scanner");
      const c = await card(page, "scanner");
      // A real move onto the card, then the wheel at once (a visitor scrolling with the mouse on a card).
      await page.mouse.move(c.x - 30, c.y);
      await page.mouse.move(c.x, c.y, { steps: 3 });
      await resetLog(page);
      const y0 = await page.evaluate(() => scrollY);
      for (let i = 0; i < 10; i += 1) { await page.mouse.wheel(0, 100); await sleep(60); }
      await settleScroll(page);
      const y1 = await page.evaluate(() => scrollY);
      const l = await log(page);
      assert.ok(y1 - y0 >= 950, `the page scrolled ${y1 - y0} px for 1000 px of wheel`);
      assert.ok(l.wheels >= 10);
      assert.equal(l.wheelsPrevented, 0, "no wheel event was cancelled");
      assert.equal((l.cards.scanner || {}).playing || 0, 0, "the card under the wheel stayed on frame 0");
      assert.equal(frames.length, 0, "nothing loaded for it");
      // Even while a card plays, the wheel scrolls the page.
      await centre(page, "javelin");
      const j = await card(page, "javelin");
      await page.mouse.move(j.x - 30, j.y);
      await page.mouse.move(j.x, j.y, { steps: 3 });
      await playingNow(page, "javelin");
      await resetLog(page);
      const y2 = await page.evaluate(() => scrollY);
      for (let i = 0; i < 5; i += 1) { await page.mouse.wheel(0, 100); await sleep(60); }
      await settleScroll(page);
      assert.ok((await page.evaluate(() => scrollY)) - y2 >= 450, "a playing card does not hold the wheel");
      assert.equal((await log(page)).wheelsPrevented, 0);
      // The page took the card from under the still cursor: it is back on its cover.
      const gone = await card(page, "javelin");
      const under = await page.evaluate(([x, y]) => { const r = document.querySelector('.project-card[data-project="javelin"]').getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; }, [j.x, j.y]);
      assert.equal(under, false, "the scroll took the card from under the cursor");
      assert.deepEqual([gone.shown, gone.playing, gone.progress], [false, false, 0], "back to the cover once it left the cursor");
      assert.deepEqual(errors, []);
      await ctx.close();
    });

    await sub(t, "passing over the grid while wheel-scrolling starts and loads nothing (still and nudged cursor, steady and slow notches)", async () => {
      // 100 px notches every 100 ms (1000 px/s), 300 ms or 500 ms (200 px/s) through the grid, with the cursor in
      // the middle column; the nudged run moves the mouse 2 px with every notch (a real move over a card each
      // time). A nudge followed by a rest of DWELL_MS is a rest by design, so slow notches are run with a still cursor.
      // (Headless Chrome scrolls a notch at once, one scroll event per notch, so the quiet gap is the full interval.)
      for (const [nudge, every, count] of [[false, 100, 40], [true, 100, 40], [false, 300, 20], [false, 500, 12]]) {
        const label = `${nudge ? "nudged" : "still"}, a notch every ${every} ms`;
        const { ctx, page, errors, frames } = await open(browser, base);
        const top = await page.evaluate(() => Math.round(document.getElementById("project-cards").getBoundingClientRect().top + scrollY - innerHeight));
        await page.evaluate((y) => scrollTo({ top: y, behavior: "instant" }), top);
        await sleep(300);
        await page.mouse.move(700, 300);
        await page.mouse.move(720, 450, { steps: 3 });
        await resetLog(page);
        const y0 = await page.evaluate(() => scrollY);
        for (let i = 0; i < count; i += 1) {
          if (nudge) await page.mouse.move(720 + (i % 2 ? 2 : -2), 450);
          await page.mouse.wheel(0, 100);
          if (i < count - 1) await sleep(every);
        }
        await sleep(200);   // after the last notch: still under the post-scroll rest (600 ms)
        const l = await log(page);
        const touched = Object.entries(l.cards).filter(([, c]) => c.armed || c.active || c.playing).map(([k]) => k);
        assert.deepEqual(touched, [], `${label}: no card armed, activated or played`);
        assert.equal(frames.length, 0, `${label}: no frame request (${frames.length})`);
        assert.equal(l.wheelsPrevented, 0, label);
        assert.ok((await page.evaluate(() => scrollY)) - y0 >= count * 100 - 50, `${label}: the page took every notch`);
        assert.deepEqual(errors, []);
        await ctx.close();
      }
    });

    await sub(t, "a small mouse move between slow wheel notches starts nothing; the rest completes only once the page has been still for the post-scroll pause", async () => {
      // A notch every 300 ms with a 2 px real move 50 ms after each notch (a hand on the mouse while scrolling).
      // Every move restarts a rest over a card, and the scroll gap (250 ms after the move) is longer than DWELL_MS.
      const { ctx, page, errors, frames } = await open(browser, base);
      const top = await page.evaluate(() => Math.round(document.getElementById("project-cards").getBoundingClientRect().top + scrollY - innerHeight));
      await page.evaluate((y) => scrollTo({ top: y, behavior: "instant" }), top);
      await sleep(300);
      await page.mouse.move(700, 300);
      await page.mouse.move(720, 450, { steps: 3 });
      await resetLog(page);
      await page.evaluate(() => {
        window.__s1 = { lastScroll: -1, armedAt: -1, armed: "" };
        addEventListener("scroll", () => { window.__s1.lastScroll = performance.now(); }, { passive: true });
        const mo = new MutationObserver((records) => {
          for (const r of records) if (window.__s1.armedAt < 0 && r.target.classList.contains("is-explode-armed")) {
            window.__s1.armedAt = performance.now(); window.__s1.armed = r.target.dataset.project;
          }
        });
        document.querySelectorAll(".project-card.has-explode").forEach((c) => mo.observe(c, { attributes: true, attributeFilter: ["class"] }));
      });
      const y0 = await page.evaluate(() => scrollY);
      const count = 20;
      for (let i = 0; i < count; i += 1) {
        await page.mouse.wheel(0, 100);
        await sleep(50);
        await page.mouse.move(720 + (i % 2 ? 2 : -2), 450);
        if (i < count - 1) await sleep(250);
      }
      await sleep(150);   // 200 ms after the last notch (150 ms after the last move)
      const l = await log(page);
      const touched = Object.entries(l.cards).filter(([, c]) => c.armed || c.active || c.playing).map(([k]) => k);
      assert.deepEqual(touched, [], "no card armed, activated or played while the page was scrolling");
      assert.equal(frames.length, 0, `no frame request while scrolling (${frames.length})`);
      assert.ok((await page.evaluate(() => scrollY)) - y0 >= count * 100 - 50, "the page took every notch");
      // A real move onto a card 50 ms after a notch: the rest completes, but only after the post-scroll pause.
      await page.mouse.move(6, 40, { steps: 2 });   // off the cards (the running head)
      await centre(page, "javelin");
      await sleep(700);
      await page.evaluate(() => { window.__s1.armedAt = -1; window.__s1.armed = ""; });
      await page.mouse.wheel(0, 60);
      await sleep(50);
      const j = await card(page, "javelin");
      await page.mouse.move(j.x - 20, j.y);
      await page.mouse.move(j.x, j.y, { steps: 2 });
      await page.waitForFunction(() => window.__s1.armedAt > 0, null, { timeout: 4000 });
      const s1 = await page.evaluate(() => window.__s1);
      const after = s1.armedAt - s1.lastScroll;
      assert.equal(s1.armed, "javelin");
      assert.ok(after >= 500, `the rest completed ${Math.round(after)} ms after the last scroll event (at least the post-scroll pause)`);
      await playingNow(page, "javelin");
      assert.equal((await card(page, "javelin")).owner, "hover");
      assert.deepEqual(errors, []);
      await ctx.close();
    });

    await sub(t, "a still cursor that a scroll brought onto a card plays it after the page rests; a drawing on the card inks first", async () => {
      // Line art on (no ?draw=off): the scanner card waits in pencil off screen, draws once on screen, then plays.
      const { ctx, page, errors } = await open(browser, base, DESKTOP, "");
      await linesReady(page);
      await resetLog(page);
      const at = await page.evaluate(() => {
        const m = document.querySelector('.project-card[data-project="scanner"] .card-media').getBoundingClientRect();
        const top = Math.round(m.top + scrollY - (innerHeight - m.height) / 2);
        return { top, x: Math.round(m.left + m.width / 2), y: Math.round((innerHeight - m.height) / 2 + m.height * 0.4) };
      });
      await page.mouse.move(at.x, at.y);          // over the hero, where the card will be
      await page.evaluate((y) => scrollTo({ top: y, behavior: "instant" }), at.top);
      const stopAt = Date.now();
      await playingNow(page, "scanner", 9000);
      const waited = Date.now() - stopAt;
      const draw = await page.evaluate(() => window.__cardDraw.cards.scanner);
      assert.equal(draw.phase, "done", "the drawing had finished when the frames began");
      assert.equal(draw.why, "complete", `it inked in full, not settled (${draw.why}/${draw.settledBy || ""})`);
      assert.ok(waited >= 600, `the rest needed at least the post-scroll pause (${waited} ms)`);
      assert.equal((await card(page, "scanner")).owner, "hover");
      assert.equal((await log(page)).poseOverInk, 0, "no pose over the drawing");
      assert.deepEqual(errors, []);
      await ctx.close();
    });

    await sub(t, "a real move onto a card that is still drawing settles the drawing (as before), and the model plays only after", async () => {
      const { ctx, page, errors } = await open(browser, base, DESKTOP, "");
      await linesReady(page);
      await resetLog(page);
      await centre(page, "javelin");
      await page.waitForFunction(() => window.__cardDraw.cards.javelin.phase === "playing", null, { timeout: 6000 });
      const c = await card(page, "javelin");
      await page.mouse.move(c.x - 30, c.y);
      await page.mouse.move(c.x, c.y, { steps: 3 });
      await playingNow(page, "javelin");
      const d = await drawOf(page, "javelin");
      assert.deepEqual([d.phase, d.settledBy], ["done", "hover"], `the hover rushed the drawing (${d.phase}/${d.settledBy})`);
      assert.equal((await log(page)).poseOverInk, 0, "no pose over the drawing");
      assert.deepEqual(errors, []);
      await ctx.close();
    });

    await sub(t, "the hero's projects button: after its glide the first card under the still cursor inks, then plays", async () => {
      const { ctx, page, errors } = await open(browser, base, DESKTOP, "");
      await page.waitForFunction(() => window.__heroDraw && window.__heroDraw.state === "done", null, { timeout: 15000 });
      await resetLog(page);
      const b = await page.evaluate(() => { const r = document.querySelector("a.hero-projects").getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }; });
      await page.mouse.move(b.x - 20, b.y);
      await page.mouse.move(b.x, b.y, { steps: 3 });
      await page.mouse.down();
      await page.mouse.up();
      await playingNow(page, "steering", 6000);
      const s = await card(page, "steering"), d = await drawOf(page, "steering");
      assert.equal(s.owner, "hover");
      assert.deepEqual([d.phase, d.why], ["done", "complete"], "its drawing inked in full first");
      assert.equal((await log(page)).poseOverInk, 0);
      assert.deepEqual(errors, []);
      await ctx.close();
    });

    await sub(t, "keyboard: a card link with visible focus plays after the rest and Enter still opens it; the slider never autoplays", async () => {
      const { ctx, page, errors } = await open(browser, base);
      await centre(page, "aura");
      await page.evaluate(() => document.querySelector('.project-card[data-project="aura"] .card-explode-controls input').focus());
      await page.keyboard.press("Shift");
      await sleep(900);
      let a = await card(page, "aura");
      assert.deepEqual([a.shown, a.playing], [false, false], "focus on the slider does not autoplay");
      for (let i = 0; i < 10; i += 1) await page.keyboard.press("ArrowRight");
      await page.waitForFunction(() => document.querySelector('.project-card[data-project="aura"]').classList.contains("is-explode-playing"), null, { timeout: 8000 });
      a = await card(page, "aura");
      assert.ok(a.range > 0 && a.owner === "control", `arrow keys seek (${a.range}, ${a.owner})`);
      // A mouse that comes to rest on the card meanwhile does not take over the keyboard's seek.
      await page.mouse.move(a.x - 30, a.y);
      await page.mouse.move(a.x, a.y, { steps: 3 });
      await sleep(800);
      const kept = await card(page, "aura");
      assert.deepEqual([kept.owner, kept.playing, kept.range], ["control", false, a.range], "the keyboard's pose is kept");
      await page.keyboard.press("Tab");   // the card's own link
      assert.equal(await page.evaluate(() => document.activeElement.matches('.project-card[data-project="aura"] .card-open:focus-visible')), true);
      await page.waitForFunction(() => window.cardExplosions.inspect(document.querySelector('.project-card[data-project="aura"]')).owner === "focus", null, { timeout: 4000 });
      await page.waitForFunction(() => window.cardExplosions.inspect(document.querySelector('.project-card[data-project="aura"]')).progress > 0.2, null, { timeout: 8000 });
      await Promise.all([page.waitForURL(/case-study\.html\?project=aura/, { timeout: 8000 }), page.keyboard.press("Enter")]);
      assert.deepEqual(errors, []);
      await ctx.close();
    });

    await sub(t, "a parked mouse over the grid: a Tab that scrolls the page leaves the play with the focused card (link, then slider)", async () => {
      for (const target of ["link", "slider"]) {
        const { ctx, page, errors } = await open(browser, base);
        await page.evaluate(() => document.querySelector('.project-card[data-project="steering"]').scrollIntoView({ block: "start", behavior: "instant" }));
        await sleep(800);
        await page.mouse.move(690, 860);
        await page.mouse.move(700, 870, { steps: 2 });   // parked on a card near the bottom of the window
        const parkedOn = await page.evaluate(() => document.elementFromPoint(700, 870)?.closest(".project-card")?.dataset.project || null);
        assert.ok(parkedOn, "the cursor is parked on a card");
        await playingNow(page, parkedOn);
        // Keyboard focus moves on from carbonSeat's link (the last of its row) to the next card, which the browser scrolls into view.
        await page.evaluate(() => document.querySelector('.project-card[data-project="carbonSeat"] .card-open').focus({ preventScroll: true }));
        for (let i = 0; i < 6; i += 1) {
          await page.keyboard.press("Tab");
          const at = await page.evaluate(() => { const e = document.activeElement; return { card: e.closest(".project-card")?.dataset.project, link: e.classList.contains("card-open"), range: e.type === "range" }; });
          if (at.card && at.card !== "carbonSeat" && (target === "link" ? at.link : at.range)) break;
        }
        await settleScroll(page, 150);   // the page's smooth scroll into view has ended
        const focus = await page.evaluate(() => { const e = document.activeElement; return { card: e.closest(".project-card")?.dataset.project, visible: e.matches(":focus-visible"), y: scrollY }; });
        const under = await page.evaluate(() => document.elementFromPoint(700, 870)?.closest(".project-card")?.dataset.project || null);
        assert.ok(focus.card && focus.card !== "carbonSeat" && focus.visible, `${target}: keyboard focus on the next card (${JSON.stringify(focus)})`);
        assert.ok(under && under !== focus.card && under !== parkedOn, `${target}: the focus scroll brought another card (${under}) under the parked cursor (focus on ${focus.card})`);
        await sleep(1600);   // well past the post-scroll pause
        const f = await card(page, focus.card), u = await card(page, under);
        assert.deepEqual([u.active, u.playing, u.shown], [false, false, false], `${target}: the card under the cursor (${under}) does not take over`);
        if (target === "link") assert.deepEqual([f.active, f.owner, f.playing], [true, "focus", true], `${target}: the focused card plays`);
        else assert.deepEqual([f.active, f.owner, f.playing], [true, "control", false], `${target}: the focused slider keeps its card, without autoplay`);
        assert.deepEqual(errors, []);
        await ctx.close();
      }
    });

    await sub(t, "a click or Enter in the middle of a pass leaves with the card on its cover (the morph starts from frame 0)", async () => {
      // An ordinary laptop window: the card-to-stage morph plays from 480 px up (page-transitions-20261027.js, STAGE_WINDOW).
      for (const how of ["click", "enter"]) {
        const { ctx, page, errors } = await open(browser, base, { viewport: { width: 1440, height: 900 } });
        const key = how === "click" ? "steering" : "scanner";
        await page.evaluate((k) => addEventListener("pageswap", (e) => {
          const c = document.querySelector(`.project-card[data-project="${k}"]`);
          sessionStorage.setItem("swap", JSON.stringify({ vt: Boolean(e.viewTransition), shown: c.classList.contains("is-explode-playing"),
            stage: getComputedStyle(c.querySelector(".card-explode-stage")).opacity, named: Boolean(c.querySelector("[data-vt-named]")) }));
        }), key);
        await centre(page, key);
        const c = await card(page, key);
        await page.mouse.move(c.x - 30, c.y);
        await page.mouse.move(c.x, c.y, { steps: 3 });
        if (how === "enter") {
          await page.evaluate((k) => document.querySelector(`.project-card[data-project="${k}"] .card-explode-controls input`).focus(), key);
          await page.keyboard.press("Tab");
        }
        await page.waitForFunction((k) => window.cardExplosions.inspect(document.querySelector(`.project-card[data-project="${k}"]`)).progress > 0.3, key, { timeout: 10000 });
        assert.equal((await card(page, key)).shown, true, "mid-pass");
        const go = how === "click" ? page.mouse.down().then(() => page.mouse.up()) : page.keyboard.press("Enter");
        await Promise.all([page.waitForURL(new RegExp(`case-study\\.html\\?project=${key}`), { timeout: 10000 }), go]);
        const swap = await page.evaluate(() => JSON.parse(sessionStorage.getItem("swap") || "null"));
        assert.ok(swap, `${how}: pageswap ran`);
        assert.deepEqual([swap.shown, swap.stage], [false, "0"], `${how}: the outgoing card shows its cover (${JSON.stringify(swap)})`);
        assert.deepEqual(errors, []);
        await ctx.close();
      }
    });

    await sub(t, "back from the back/forward cache: a keyboard scroll with no mouse event plays nothing (the old cursor position is forgotten)", async () => {
      // Playwright's default launch turns the back/forward cache off; this browser keeps it.
      const bf = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || "chrome", headless: true, ignoreDefaultArgs: ["--disable-back-forward-cache"] });
      try {
        const ctx = await bf.newContext(DESKTOP);
        await ctx.addInitScript(`addEventListener("pageshow", (e) => { window.__shown = e.persisted; });`);
        const page = await ctx.newPage();
        const errors = [], frames = [];
        page.on("pageerror", (e) => errors.push(String(e)));
        page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
        page.on("request", (r) => { if (FRAME_URL.test(r.url())) frames.push(r.url()); });
        await page.goto(`${base}/index.html?draw=off`, { waitUntil: "load" });
        await page.waitForFunction(() => window.cardExplosions && document.querySelectorAll(".project-card.has-explode").length === 15, null, { timeout: 15000 });
        await centre(page, "steering");
        const c = await card(page, "steering");
        await page.mouse.move(c.x - 30, c.y);
        await page.mouse.move(c.x, c.y, { steps: 3 });
        await playingNow(page, "steering");
        await page.evaluate(() => { window.__shown = undefined; });   // set again only by the pageshow of the return
        await Promise.all([page.waitForURL(/case-study\.html\?project=steering/, { timeout: 10000 }), page.mouse.down().then(() => page.mouse.up())]);
        await page.waitForLoadState("load");
        await sleep(800);
        await page.goBack({ waitUntil: "commit" });
        await page.waitForFunction(() => window.__shown !== undefined && window.cardExplosions, null, { timeout: 10000 });
        await sleep(600);
        assert.equal(await page.evaluate(() => window.__shown), true, "the homepage came back from the back/forward cache");
        const n0 = frames.length;
        await page.keyboard.press("PageDown");
        await sleep(400);
        await page.keyboard.press("PageUp");
        await sleep(1800);   // past the post-scroll pause
        const lit = await page.evaluate(() => [...document.querySelectorAll(".project-card.is-explode-playing, .project-card.is-explode-active, .project-card.is-explode-armed")].map((e) => e.dataset.project));
        assert.deepEqual(lit, [], "no card armed, activated or played");
        assert.equal(frames.length - n0, 0, "nothing loaded");
        // The mouse is known again once it moves: a rest plays as usual.
        await centre(page, "steering");
        const c2 = await card(page, "steering");
        await page.mouse.move(c2.x - 30, c2.y);
        await page.mouse.move(c2.x, c2.y, { steps: 3 });
        await playingNow(page, "steering");
        assert.deepEqual(errors, []);
        await ctx.close();
      } finally {
        await bf.close();
      }
    });

    await sub(t, "a slider that kept focus after a click or a drag does not hold back a later rest or hold", async () => {
      {
        const { ctx, page, errors } = await open(browser, base);
        await centre(page, "materialTest");
        const box = await page.evaluate(() => { const r = document.querySelector('.project-card[data-project="materialTest"] .card-explode-controls input').getBoundingClientRect(); return { x: Math.round(r.left + r.width * 0.3), y: Math.round(r.top + r.height / 2) }; });
        const c = await card(page, "materialTest");
        await page.mouse.move(c.x, c.y);
        await page.mouse.move(box.x, box.y, { steps: 3 });
        await page.mouse.down();
        await page.mouse.up();   // a click on the track: a seek; focus stays on the slider
        assert.equal(await page.evaluate(() => document.activeElement.matches('.project-card[data-project="materialTest"] input')), true);
        await sleep(600);
        const clicked = await card(page, "materialTest");
        assert.deepEqual([clicked.owner, clicked.playing], ["control", false], "a slider click is manual control: no rest takes over while the pointer stays");
        await page.mouse.move(6, c.y, { steps: 3 });   // away: back to the cover
        await sleep(300);
        await page.mouse.move(c.x - 30, c.y);
        await page.mouse.move(c.x, c.y, { steps: 3 });   // back, and rest
        await page.waitForFunction(() => window.cardExplosions.inspect(document.querySelector('.project-card[data-project="materialTest"]')).owner === "hover", null, { timeout: 4000 });
        await playingNow(page, "materialTest");
        assert.deepEqual(errors, []);
        await ctx.close();
      }
      for (const width of [PHONE.viewport.width, 540]) {
      const { ctx, page, errors } = await open(browser, base, { ...PHONE, viewport: { ...PHONE.viewport, width } });
      await centre(page, "pool");
      const cdp = await ctx.newCDPSession(page);
      const s = await page.evaluate(() => { const r = document.querySelector('.project-card[data-project="pool"] .card-explode-controls input').getBoundingClientRect(); return { x: Math.round(r.left + 12), y: Math.round(r.top + r.height / 2), w: r.width }; });
      if (width <= 480) {
        // At rest the slider is hidden here and takes no touch (cards-fast-scroll.test.cjs: a tap there opens the project): a
        // sideways drag over it does nothing, and a hold plays the card and ends on its cover, as anywhere on the picture.
        const url = page.url();
        await touch(cdp, "touchStart", s.x, s.y);
        for (let i = 1; i <= 8; i += 1) { await sleep(16); await touch(cdp, "touchMove", s.x + i * 15, s.y); }
        await touch(cdp, "touchEnd");
        await sleep(300);
        const rested = await card(page, "pool");
        assert.deepEqual([rested.range, rested.active, page.url()], [0, false, url], "a drag over the hidden slider seeks and opens nothing");
        await touch(cdp, "touchStart", s.x, s.y);
        await page.waitForFunction(() => window.cardExplosions.inspect(document.querySelector('.project-card[data-project="pool"]')).playing, null, { timeout: 4000 });
        await sleep(800);
        await touch(cdp, "touchEnd");
        await sleep(600);
        const over = await card(page, "pool");
        assert.deepEqual([over.range, over.active, over.shown, page.url()], [0, false, false, url], "a hold on the picture's foot ends on the cover");
        await page.evaluate(() => document.querySelector('.project-card[data-project="pool"] .card-explode-controls input').focus());   // focus shows it
      }
      await touch(cdp, "touchStart", s.x, s.y);   // a sideways drag on the slider: a seek
      for (let i = 1; i <= 8; i += 1) { await sleep(16); await touch(cdp, "touchMove", s.x + i * 15, s.y); }
      await touch(cdp, "touchEnd");
      await sleep(300);
      const dragged = await card(page, "pool");
      assert.ok(dragged.range > 0, `the drag seeks (${dragged.range})`);
      const url = page.url();
      const c = await card(page, "pool");
      await touch(cdp, "touchStart", c.x, c.y);   // then a hold on the picture
      await page.waitForFunction(() => window.cardExplosions.inspect(document.querySelector('.project-card[data-project="pool"]')).owner === "press", null, { timeout: 4000 });
      await sleep(800);
      const held = await card(page, "pool");
      assert.ok(held.playing && held.shown, "the hold plays");
      await touch(cdp, "touchEnd");
      await sleep(600);
      assert.equal(page.url(), url, "and its release opens nothing");
      await cdp.detach();
      assert.deepEqual(errors, []);
      await ctx.close();
      }
    });

    await sub(t, "phone, line art on: a hold on a card that is drawing lets it ink in full, then plays", async () => {
      const { ctx, page, errors } = await open(browser, base, PHONE, "");
      await linesReady(page);
      await resetLog(page);
      await centre(page, "carbonSeat");
      const cdp = await ctx.newCDPSession(page);
      const c = await card(page, "carbonSeat");
      await touch(cdp, "touchStart", c.x, c.y);
      await playingNow(page, "carbonSeat", 9000);
      const d = await drawOf(page, "carbonSeat");
      assert.deepEqual([d.phase, d.why, d.settledBy || ""], ["done", "complete", ""], "the drawing completed on its own, the hold did not cut it");
      assert.equal((await log(page)).poseOverInk, 0, "no pose over the drawing");
      await touch(cdp, "touchEnd");
      await sleep(500);
      assert.ok(page.url().includes("index.html"));
      await cdp.detach();
      assert.deepEqual(errors, []);
      await ctx.close();
    });

    await sub(t, "reduced motion and data saver: a rest never plays or loads; the slider still seeks", async () => {
      const saveData = `Object.defineProperty(Navigator.prototype, "connection", { configurable: true, get: () => Object.assign(new EventTarget(), { saveData: true, effectiveType: "4g", downlink: 10, rtt: 50 }) });`;
      for (const [opts, init, label] of [[{ ...DESKTOP, reducedMotion: "reduce" }, null, "reduced motion"], [DESKTOP, saveData, "save-data"]]) {
        const { ctx, page, errors, frames } = await open(browser, base, opts, "?draw=off", init);
        await centre(page, "seat");
        const c = await card(page, "seat");
        await page.mouse.move(c.x - 30, c.y);
        await page.mouse.move(c.x, c.y, { steps: 3 });
        await sleep(1500);
        const s = await card(page, "seat");
        assert.deepEqual([s.shown, s.playing, s.armed], [false, false, true], `${label}: no play; the rest shows the slider`);
        assert.equal(frames.length, 0, `${label}: nothing loaded by itself`);
        const ui = await page.evaluate(() => getComputedStyle(document.querySelector('.project-card[data-project="seat"] .card-explode-ui')).opacity);
        assert.equal(ui, "1", `${label}: the slider is visible`);
        await page.evaluate(() => document.querySelector('.project-card[data-project="seat"] .card-explode-controls input').focus());
        for (let i = 0; i < 8; i += 1) await page.keyboard.press("ArrowRight");
        await page.waitForFunction(() => document.querySelector('.project-card[data-project="seat"]').classList.contains("is-explode-playing"), null, { timeout: 8000 });
        assert.ok(frames.length > 0, `${label}: the slider loads on use`);
        assert.deepEqual(errors, []);
        await ctx.close();
      }
    });

    await sub(t, "frames that arrive late: the cover stays, never a blank stage", async () => {
      const { ctx, page, errors, frames } = await open(browser, base);
      await page.route(FRAME_URL, async (route) => { await sleep(900); await route.continue(); });
      await centre(page, "brakeSim");
      const c = await card(page, "brakeSim");
      await resetLog(page);
      await page.mouse.move(c.x - 30, c.y);
      await page.mouse.move(c.x, c.y, { steps: 3 });
      await sleep(600);
      const waiting = await card(page, "brakeSim");
      assert.deepEqual([waiting.playing, waiting.shown], [true, false], "the pass has begun, and the cover stays while nothing has decoded");
      await playingNow(page, "brakeSim", 15000);
      const l = await log(page);
      assert.equal(l.blank, 0, "no frame showed the stage without a decoded pose");
      assert.equal(l.coverGone, 0, "the cover itself never faded");
      await page.waitForFunction(() => window.cardExplosions.inspect(document.querySelector('.project-card[data-project="brakeSim"]')).progress === 1, null, { timeout: 20000 });
      assert.ok(frames.maxInflight >= 1 && frames.maxInflight <= 3, `at most 3 frame requests in flight during a pass (${frames.maxInflight})`);
      assert.deepEqual(errors, []);
      await ctx.close();
    });

    await sub(t, "phone: a held touch plays the card; release returns to the cover and opens nothing; a tap right after opens the project", async () => {
      const { ctx, page, errors, frames } = await open(browser, base, PHONE);
      await centre(page, "steering");
      const cdp = await ctx.newCDPSession(page);
      const c = await card(page, "steering");
      const url = page.url();
      await touch(cdp, "touchStart", c.x, c.y);
      await sleep(250);
      assert.equal((await card(page, "steering")).pressing, true, "the press is held");
      await playingNow(page, "steering", 8000);
      await sleep(900);
      const mid = await card(page, "steering");
      assert.ok(mid.progress > 0.1 && mid.owner === "press", `it plays while held (${mid.progress}, ${mid.owner})`);
      await touch(cdp, "touchEnd");
      await sleep(700);
      assert.equal(page.url(), url, "releasing the hold opened nothing");
      const after = await card(page, "steering");
      assert.deepEqual([after.shown, after.playing, after.range, after.progress], [false, false, 0, 0], "back to the cover");
      assert.ok(frames.length > 0);
      await touch(cdp, "touchStart", c.x, c.y);
      await sleep(80);
      await Promise.all([page.waitForURL(/case-study\.html\?project=steering/, { timeout: 8000 }), touch(cdp, "touchEnd")]);
      await cdp.detach();
      assert.deepEqual(errors, []);
      await ctx.close();
    });

    await sub(t, "phone: a tap opens the project; a finger that moves first cancels the press and the page scrolls", async () => {
      {
        const { ctx, page, errors, frames } = await open(browser, base, PHONE);
        await centre(page, "vineRobot");
        const cdp = await ctx.newCDPSession(page);
        const c = await card(page, "vineRobot");
        await touch(cdp, "touchStart", c.x, c.y);
        await sleep(90);
        await Promise.all([page.waitForURL(/case-study\.html\?project=vineRobot/, { timeout: 8000 }), touch(cdp, "touchEnd")]);
        assert.equal(frames.length, 0, "a tap loads no frames");
        await cdp.detach();
        assert.deepEqual(errors, []);
        await ctx.close();
      }
      const { ctx, page, errors, frames } = await open(browser, base, PHONE);
      await centre(page, "pool");
      const cdp = await ctx.newCDPSession(page);
      const c = await card(page, "pool");
      const y0 = await page.evaluate(() => scrollY);
      await resetLog(page);
      await touch(cdp, "touchStart", c.x, c.y);
      for (let i = 1; i <= 8; i += 1) { await sleep(16); await touch(cdp, "touchMove", c.x, c.y - i * 8); }
      await sleep(900);   // the finger stays down, still, past the long-press time
      await touch(cdp, "touchEnd");
      await settleScroll(page);
      const l = await log(page);
      assert.ok((await page.evaluate(() => scrollY)) - y0 > 20, "the page scrolled with the finger");
      assert.equal((l.cards.pool || {}).playing || 0, 0, "the moved press never played");
      assert.equal(frames.length, 0, "and loaded nothing");
      assert.ok(page.url().includes("index.html"), "a moved touch is not a tap");
      // A vertical flick that starts on a card's picture scrolls the page and plays nothing.
      await centre(page, "telecaster");
      const f = await card(page, "telecaster");
      const y1 = await page.evaluate(() => scrollY);
      await touch(cdp, "touchStart", f.x, f.y);
      for (let i = 1; i <= 10; i += 1) { await sleep(16); await touch(cdp, "touchMove", f.x, f.y - i * 30); }
      await touch(cdp, "touchEnd");
      await settleScroll(page);
      assert.ok((await page.evaluate(() => scrollY)) - y1 > 150, "the flick scrolled the page");
      const l2 = await log(page);
      assert.equal(Object.values(l2.cards).reduce((n, x) => n + x.playing, 0), 0, "no card played");
      assert.equal(frames.length, 0);
      await cdp.detach();
      assert.deepEqual(errors, []);
      await ctx.close();
    });

    // hold-20261203: the owner, on a real phone, "有个问题，在手机端手指轻微移动动画就会中断". Once a hold plays, Chrome's
    // phone emulation took a drift past its own 15 px touch slop for a pan: pointercancel, the pass ended and the
    // page scrolled under the finger. The card now cancels that touch's touchmove while its hold plays.
    const cancels = (page) => page.evaluate(() => { window.__hc = { cancels: 0, prevented: 0, moves: 0 };
      addEventListener("pointercancel", (e) => { if (e.pointerType === "touch") window.__hc.cancels += 1; }, { capture: true });
      addEventListener("touchmove", (e) => { window.__hc.moves += 1; if (e.defaultPrevented) window.__hc.prevented += 1; }, { passive: true }); });
    const hc = (page) => page.evaluate(() => window.__hc);

    await sub(t, "phone (hold-20261203): once a hold plays, a drifting finger (30 px, 16 px, a slow creep) keeps it playing and the page does not scroll", async () => {
      const { ctx, page, errors } = await open(browser, base, PHONE);
      const cdp = await ctx.newCDPSession(page);
      for (const [label, key, moves] of [
        ["30 px up over 320 ms", "steering", Array.from({ length: 20 }, (_, i) => [0, -1.5 * (i + 1), 16])],
        ["16 px diagonally over 320 ms", "brakeSim", Array.from({ length: 20 }, (_, i) => [0.56 * (i + 1), 0.56 * (i + 1), 16])],
        ["a slow creep down, 1 px every 40 ms for 30 px", "aura", Array.from({ length: 30 }, (_, i) => [0, i + 1, 40])],
      ]) {
        await centre(page, key);
        await cancels(page);
        const c = await card(page, key);
        const url = page.url();
        await touch(cdp, "touchStart", c.x, c.y);
        await playingNow(page, key, 8000);
        await sleep(250);
        const y0 = await page.evaluate(() => scrollY);
        for (const [dx, dy, wait] of moves) { await sleep(wait); await touch(cdp, "touchMove", c.x + dx, c.y + dy); }
        const drifted = await card(page, key);
        await sleep(500);
        const held = await card(page, key);
        const y1 = await page.evaluate(() => scrollY);
        const h = await hc(page);
        assert.equal(h.cancels, 0, `${label}: no pointercancel`);
        assert.equal(y1 - y0, 0, `${label}: the page did not scroll under the held finger`);
        assert.deepEqual([held.shown, held.playing, held.owner, held.pressing], [true, true, "press", true], `${label}: still playing for the hold`);
        assert.ok(held.index > drifted.index || held.progress === 1, `${label}: the pass kept advancing after the drift (${drifted.index} -> ${held.index})`);
        await touch(cdp, "touchEnd");
        await sleep(700);
        const after = await card(page, key);
        assert.equal(page.url(), url, `${label}: releasing opened nothing`);
        assert.deepEqual([after.shown, after.playing, after.progress], [false, false, 0], `${label}: back to the cover on release`);
      }
      await cdp.detach();
      assert.deepEqual(errors, []);
      await ctx.close();
    });

    await sub(t, "phone (hold-20261203): a swipe that starts on a card before the hold plays still scrolls the page and plays nothing; no touchmove is cancelled", async () => {
      const { ctx, page, errors } = await open(browser, base, PHONE);
      const cdp = await ctx.newCDPSession(page);
      // A finger that rests 0, 150 and 300 ms on the picture (the last inside the frame warm-up), then swipes up.
      for (const [rest, key] of [[0, "scanner"], [150, "javelin"], [300, "materialTest"]]) {
        await centre(page, key);
        await cancels(page);
        await resetLog(page);
        const c = await card(page, key);
        // On the picture, clear of its slider (polish-20261222: the phone rows' pictures are smaller).
        const y = await page.evaluate(([k, wanted]) => Math.min(wanted, document.querySelector(`.project-card[data-project="${k}"] .card-explode-controls`).getBoundingClientRect().top - 8), [key, c.y + 60]);
        assert.ok(y > c.y, `rest ${rest} ms: the swipe starts on the picture, above the slider`);
        const y0 = await page.evaluate(() => scrollY);
        await touch(cdp, "touchStart", c.x, y);
        if (rest) await sleep(rest);
        for (let i = 1; i <= 12; i += 1) { await sleep(16); await touch(cdp, "touchMove", c.x, y - i * 20); }
        await touch(cdp, "touchEnd");
        await settleScroll(page);
        const y1 = await page.evaluate(() => scrollY);
        const l = await log(page), h = await hc(page);
        assert.ok(y1 - y0 > 150, `rest ${rest} ms: the swipe scrolled the page (${y1 - y0} px)`);
        assert.equal(Object.values(l.cards).reduce((n, x) => n + x.playing, 0), 0, `rest ${rest} ms: no card played`);
        assert.equal(h.prevented, 0, `rest ${rest} ms: no touchmove was cancelled`);
        assert.ok(page.url().includes("index.html"), `rest ${rest} ms: not a tap`);
      }
      await cdp.detach();
      assert.deepEqual(errors, []);
      await ctx.close();
    });

    await sub(t, "phone (hold-20261203): a finger that jitters a few px (up to 6 px each way) before the hold plays still starts it", async () => {
      const { ctx, page, errors } = await open(browser, base, PHONE);
      await centre(page, "seat");
      const cdp = await ctx.newCDPSession(page);
      const c = await card(page, "seat");
      const jitter = [[3, -2], [-4, 5], [6, 1], [-2, -6], [5, 4], [-6, -3], [1, 6], [4, -5], [-5, 2], [2, -1], [0, 3], [-3, 0], [1, 1]];
      await touch(cdp, "touchStart", c.x, c.y);
      for (const [dx, dy] of jitter) { await sleep(30); await touch(cdp, "touchMove", c.x + dx, c.y + dy); }
      await playingNow(page, "seat", 8000);
      await sleep(400);
      const s = await card(page, "seat");
      assert.deepEqual([s.playing, s.owner], [true, "press"], "the jittery hold plays");
      await touch(cdp, "touchEnd");
      await sleep(700);
      const after = await card(page, "seat");
      assert.deepEqual([after.shown, after.playing, after.progress], [false, false, 0], "back to the cover on release");
      assert.ok(page.url().includes("index.html"), "releasing opened nothing");
      await cdp.detach();
      assert.deepEqual(errors, []);
      await ctx.close();
    });

    // card-motion-20261203: the homepage sets with "fps": 60 step one pose per display frame; a set without fps
    // (steering) keeps its 40 fps pass, whose poses stay up 1 or 2 frames of a 60 Hz display. The display here is a
    // virtual 60 Hz one clocked by Chrome's own rAF (a slot is missed only when a native frame is late), and the
    // pose is read on every virtual vsync of a second pass (frames decoded). The exact stepping is pinned without
    // a browser in tools/room-tests/card-motion.test.mjs.
    await sub(t, "a 60 fps set shows one pose per vsync on a 60 Hz display; a 40 fps set keeps its 1-2 rhythm (card-motion-20261203)", async () => {
      const VSYNC60 = `(() => {
        const period = 1000 / 60, native = window.requestAnimationFrame.bind(window);
        let queue = [], lastSlot = -1, ids = 0, armed = false;
        const tick = (now) => { armed = false; const slot = Math.floor(now / period);
          if (slot > lastSlot && queue.length) { lastSlot = slot; const run = queue; queue = [];
            for (const [, cb] of run) { try { cb(slot * period); } catch (e) { setTimeout(() => { throw e; }); } } }
          else if (slot > lastSlot) lastSlot = slot;
          if (queue.length) { armed = true; native(tick); } };
        window.requestAnimationFrame = (cb) => { const id = ++ids; queue.push([id, cb]); if (!armed) { armed = true; native(tick); } return id; };
        window.cancelAnimationFrame = (id) => { queue = queue.filter(([i]) => i !== id); };
        const rec = window.__vs = { key: null, log: [] };
        const sample = () => { if (rec.key) { const c = document.querySelector('.project-card[data-project="' + rec.key + '"]');
          const s = window.cardExplosions && window.cardExplosions.inspect(c); if (s) rec.log.push(Math.round(s.progress * (s.frames - 1))); }
          requestAnimationFrame(sample); };
        requestAnimationFrame(sample);
      })();`;
      const { ctx, page, errors } = await open(browser, base, DESKTOP, "?draw=off", VSYNC60);
      const done = (k) => page.waitForFunction((key) => window.cardExplosions.inspect(document.querySelector(`.project-card[data-project="${key}"]`)).progress === 1, k, { timeout: 15000 });
      const result = {};
      for (const key of ["aura", "steering"]) {
        await centre(page, key);
        const c = await card(page, key);
        await page.mouse.move(c.x - 40, c.y);
        await page.mouse.move(c.x, c.y, { steps: 4 });
        await done(key);
        await page.mouse.move(6, c.y);
        await sleep(300);
        await page.evaluate((k) => { window.__vs.key = k; window.__vs.log = []; }, key);
        await page.mouse.move(c.x - 40, c.y);
        await page.mouse.move(c.x, c.y, { steps: 4 });
        await done(key);
        await sleep(100);
        const log = await page.evaluate(() => { const l = window.__vs.log; window.__vs.key = null; return l; });
        const last = Math.max(...log), start = log.findIndex((i) => i > 0) - 1, end = log.indexOf(last);
        const seq = log.slice(start, end + 1), steps = seq.slice(1).map((x, i) => x - seq[i]);
        result[key] = { last, vsyncs: steps.length, ones: steps.filter((d) => d === 1).length, zeros: steps.filter((d) => d === 0).length, max: Math.max(...steps) };
        await page.mouse.move(6, c.y);
        await sleep(300);
      }
      const a = result.aura, st = result.steering;
      assert.equal(a.last, 149, "the 60 fps set has 150 frames");
      assert.ok(a.ones >= 0.9 * a.vsyncs && a.max <= 3, `aura: one pose per vsync (${JSON.stringify(a)})`);
      assert.ok(a.vsyncs >= 145 && a.vsyncs <= 165, `aura: about 149 vsyncs, 2.5 s (${a.vsyncs})`);
      assert.equal(st.last, 120, "steering keeps its 121 frames");
      assert.ok(st.vsyncs >= 165 && st.vsyncs <= 200, `steering: about 180 vsyncs, 3.0 s (${st.vsyncs})`);
      assert.ok(st.zeros >= 0.2 * st.vsyncs && st.zeros <= 0.45 * st.vsyncs, `steering: poses held 1 or 2 vsyncs, unevenly as before (${JSON.stringify(st)})`);
      assert.deepEqual(errors, []);
      await ctx.close();
    });

    await sub(t, "phone with reduced motion: a held touch plays nothing", async () => {
      const { ctx, page, errors, frames } = await open(browser, base, { ...PHONE, reducedMotion: "reduce" });
      await centre(page, "telecaster");
      const cdp = await ctx.newCDPSession(page);
      const c = await card(page, "telecaster");
      await resetLog(page);
      await touch(cdp, "touchStart", c.x, c.y);
      await sleep(1500);
      const s = await card(page, "telecaster");
      assert.deepEqual([s.shown, s.playing, s.pressing], [false, false, false], "no press is taken and nothing plays");
      assert.equal(frames.length, 0);
      await touch(cdp, "touchCancel");
      await cdp.detach();
      assert.deepEqual(errors, []);
      await ctx.close();
    });
  } finally {
    await browser.close();
    await server.close();
  }
});
