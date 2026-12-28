// The tours on phones in Chrome (guides-20261222), both tours, every step, at 320x568, 360x640, 360x740, 361x780, 375x667, 390x664, 390x844
// and 412x915: the step is named once,
// in the row; a 20 px title over a 15 px sentence, whole, clear of the row and in a box no taller than the longest caption needs; the kind of
// evidence still said; every leader starts just above the title's place, also when it is first drawn while the words are still rising, and ends
// on its own part; the drawn labels and legends inside the stage, which keeps one height from the first step to the last. The row from the page's margin: Play, the step's name, then previous and next; the chapters'
// names from the same margin; every button 44 px and under the finger. A sideways drag that starts on Play scrubs like the rest of the row, a tap
// on it plays or pauses, a swipe up scrolls. Reduced motion: the name takes Play's place. A tablet keeps its label.
// The stylesheet's block and the leader's measuring: tools/room-tests/model-tour-phone.test.mjs.
//
//   node --test tools/hero-tests/model-tour-phone.test.cjs
//   (Playwright with Chrome: set PLAYWRIGHT_MODULE to its folder if it is not resolvable as "playwright".
//   Without Playwright it is skipped. About 2 minutes.)
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const http = require("http");
const path = require("path");

const SITE = path.resolve(__dirname, "../..");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2", ".jpg": "image/jpeg" };
const ARGS = ["--ignore-gpu-blocklist", "--enable-gpu-rasterization", "--use-angle=d3d11"];
let chromium = null;
try { ({ chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright")); } catch (e) { /* skipped below */ }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const TOURS = { steering: "case-study.html?project=steering", vineRobot: "project-3d.html?project=vineRobot" };
const EVIDENCE = { steering: ["result Measured", "fatigue Estimate", "ripple Calculated"], vineRobot: ["result Completed experiment", "vessel Tested, then simulated", "converters Built + used"] };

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

// What a step shows, in px from the stage's top left corner. `ink`: a node's words, line by line.
const look = (page) => page.evaluate(() => {
  const one = (name) => document.querySelector(`.case-tour ${name}`), stage = one(".tour-stage").getBoundingClientRect();
  const box = (node) => { const r = node.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top - stage.top, bottom: r.bottom - stage.top, width: r.width, height: r.height }; };
  const ink = (node) => { const range = document.createRange(); range.selectNodeContents(node); return [...range.getClientRects()].filter((r) => r.width > 0).map((r) => ({ left: r.left, right: r.right, top: r.top - stage.top, bottom: r.bottom - stage.top })); };
  const caption = one(".tour-caption"), title = one(".tour-title"), line = one(".tour-line"), leader = one(".tour-leader"), state = window.__caseTour.getState();
  return {
    step: window.__caseTour.timeline.beats[state.beat]?.id, stage: box(one(".tour-stage")), caption: box(caption), cut: caption.scrollHeight - caption.clientHeight,
    label: ink(one(".tour-eyebrow")).length, title: ink(title), line: ink(line), titleRest: caption.getBoundingClientRect().top - stage.top + title.offsetTop, last: line.offsetTop + line.offsetHeight,
    sizes: [title, line, one(".tour-current")].map((node) => parseFloat(getComputedStyle(node).fontSize)), evidence: one(".tour-evidence").textContent, shown: Number(line.style.opacity),
    leader: leader.style.visibility === "visible" ? leader.querySelector(".tour-leader-line").getAttribute("d").match(/-?[\d.]+/g)?.slice(0, 2).map(Number) || null : null,
    on: leader.style.visibility === "visible" ? window.__caseTourRender.leaderHit() : null,
    drawn: [...document.querySelectorAll(".tour-overlay text")].filter((n) => n.textContent.trim() && Number(getComputedStyle(n).opacity) > 0.5 && n.getClientRects().length).map((n) => ({ text: n.textContent, ...box(n) })),
    controls: box(one(".tour-controls")), overflow: document.documentElement.scrollWidth - innerWidth, foot: one(".tour-controls").getBoundingClientRect().bottom + scrollY,
  };
});
// The row as seen: the pictures' and words' edges, and what is under the middle of each button.
const row = (page) => page.evaluate(() => {
  const out = { width: innerWidth, buttons: {}, chapters: [], order: [] };
  for (const [name, node] of [["play", ".tour-toggle"], ["name", ".tour-current"], ["previous", ".tour-prev"], ["next", ".tour-next"], ...[...document.querySelectorAll(".tour-chapter")].map((n, k) => [`chapter ${k + 1}`, n])]) {
    const button = typeof node === "string" ? document.querySelector(node) : node;
    if (getComputedStyle(button).display === "none") continue;
    const r = button.getBoundingClientRect(), under = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    const inside = button.querySelector("path")?.getBoundingClientRect(), range = document.createRange(); range.selectNodeContents(button);
    const words = [...range.getClientRects()].filter((q) => q.width > 0);
    out.buttons[name] = { left: r.left, right: r.right, top: r.top, width: r.width, height: r.height, clear: button.contains(under), icon: inside && { left: inside.left, right: inside.right }, words: button.textContent.trim() && { left: Math.min(...words.map((q) => q.left)), right: Math.max(...words.map((q) => q.right)) } };
  }
  const track = document.querySelector(".tour-segments:not([hidden])").getBoundingClientRect(); out.track = { left: track.left, right: track.right };
  return out;
});

test("the tours on phones", { skip: chromium ? false : "Playwright is not available (set PLAYWRIGHT_MODULE)" }, async (t) => {
  const server = await startServer();
  const browser = await chromium.launch({ channel: "chrome", headless: true, args: ARGS });
  const open = async (width, height, tour, extra = {}) => {
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, ...extra });
    const page = await ctx.newPage(), errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    await page.goto(`${server.base}/${TOURS[tour]}`, { waitUntil: "load" });
    await page.waitForFunction(() => window.__caseTour?.getState().ready && !window.__caseTourRender?.getState().deferred, null, { timeout: 60000 });
    await page.evaluate(() => { window.__caseTour.pause(); return document.fonts.ready; });
    return { ctx, page, errors };
  };
  try {
    for (const tour of Object.keys(TOURS)) await t.test(`${tour}: every caption whole and clear at 320, 360, 361, 375, 390 and 412, its leader from the title to its part`, async () => {
      for (const [width, height] of [[412, 915], [390, 844], [390, 664], [375, 667], [361, 780], [360, 740], [360, 640], [320, 568]]) {
        const { ctx, page, errors } = await open(width, height, tour);
        const steps = await page.evaluate(() => window.__caseTour.timeline.beats.map((b) => ({ id: b.id, from: (b.phoneCaption || b.caption)[0], hold: b.holdTime })));
        const said = [], lasts = [], heights = new Set(); let leaders = 0;
        for (const step of steps) {
          const at = `${tour} ${width}x${height}, ${step.id}`;
          for (const time of [step.from + 0.16, step.hold]) { // the words on their way in (a leader is measured here first), then still
            await page.evaluate((v) => window.__caseTour.seekTime(v), time); await sleep(70);
            // (steering-opening-20270116: a jump to where a loaded model is needed within 2 s waits for it, on the picture before)
            await page.waitForFunction(() => !window.__caseTourRender.assetState?.()?.waiting, null, { timeout: 8000, polling: 30 }); await sleep(40);
            const s = await look(page); heights.add(s.stage.height);
            assert.equal(s.step, step.id);
            assert.equal(s.label, 0, `${at}: the step is named in the row only`);
            assert.deepEqual(s.sizes, [20, 15, width < 331 ? 14 : 15], `${at}: title, sentence and the row's name`);
            assert.ok(s.cut <= 0 && s.overflow <= 0, `${at}: nothing cut (${s.cut}), no sideways scroll (${s.overflow})`);
            assert.ok(Math.abs(s.caption.top - s.stage.bottom) < 1 && Math.abs(s.caption.bottom - s.controls.top) < 1, `${at}: stage, caption, row`);
            for (const r of [...s.title, ...s.line]) assert.ok(r.left > 19.5 && r.right < width - 19.5 && r.top >= s.caption.top, `${at}: words in the column (${r.left} to ${r.right})`);
            for (const d of s.drawn) assert.ok(d.bottom <= s.stage.bottom + 0.5 && d.left >= 0 && d.right <= width + 0.5, `${at}: "${d.text}" inside the stage`);
            if (s.leader) { leaders += 1; assert.ok(Math.abs(s.titleRest - s.leader[1] - 9) < 0.6 && s.leader[0] > 0 && s.leader[0] < width, `${at}: the leader ends 9 px over the title's place (${s.leader}, title ${s.titleRest})`); }
            if (time === step.hold) {
              assert.ok(s.shown > 0.99, `${at}: the sentence is up`);
              if (s.leader) assert.ok(s.on && s.on.hit === s.on.target, `${at}: the leader ends on its part (${JSON.stringify(s.on)})`);
              assert.ok(s.controls.top - Math.max(...s.line.map((r) => r.bottom)) >= 12, `${at}: white over the row`);
              if (s.evidence) said.push(`${s.step} ${s.evidence}`);
              lasts.push(s.last - s.caption.height);
              if (width > 320) assert.ok(s.foot <= height, `${at}: the whole tour on the first screen (${s.foot})`);
            }
          }
        }
        assert.deepEqual(said, EVIDENCE[tour], "the kind of evidence");
        assert.equal(heights.size, 1, `${tour} ${width}x${height}: the stage keeps its height (${[...heights]})`);
        assert.ok(leaders >= (tour === "vineRobot" ? 2 : 3), `${leaders} leaders were measured`);
        const spare = -Math.max(...lasts);
        assert.ok(spare >= 10 && spare <= 14, `${tour} ${width}: the box holds the longest caption and ${spare} px more`);
        assert.deepEqual(errors, []);
        await ctx.close();
      }
    });

    await t.test("the row and the chapters' names from the page's margin; reduced motion: the name in Play's place", async () => {
      for (const tour of Object.keys(TOURS)) for (const [width, height, still] of [[390, 844], [320, 740], [390, 844, true]]) {
        const at = `${tour} ${width}${still ? ", reduced motion" : ""}`, { ctx, page, errors } = await open(width, height, tour, still ? { reducedMotion: "reduce" } : {});
        await page.evaluate((i) => window.__caseTour.seekBeat(i), tour === "steering" ? 2 : 8); await sleep(150); // ("Sheared screws", the longest name)
        const r = await row(page), b = r.buttons, near = (a, v, what, by = 1.1) => assert.ok(Math.abs(a - v) <= by, `${at}: ${what} (${a}, not ${v})`);
        for (const [name, button] of Object.entries(b)) assert.ok(button.height >= 44 && (button.width >= 44 || /name/.test(name)) && button.clear, `${at}: ${name} is ${button.width} x ${button.height}${button.clear ? "" : ", covered"}`);
        if (still) { assert.equal(b.play, undefined, `${at}: no Play`); near(b.name.words.left, 20, "the name on the margin"); }
        else { near(b.play.icon.left, 20, "Play's triangle on the margin", 1.6); assert.ok(b.name.words.left - b.play.icon.right > 16 && b.name.words.left < 60, `${at}: then the name (${b.name.words.left})`); }
        near(r.track.left, 20, "the timeline from the margin"); near(r.track.right, width - 20, "to the margin"); near(b.next.icon.right, width - 20, "the last arrow on the margin", 1.6);
        assert.ok(b.name.right <= b.previous.left + 0.5 && Math.abs(b.previous.right - b.next.left) < 0.5, `${at}: the name, then both arrows together`);
        for (const one of [b.play, b.previous, b.next].filter(Boolean)) near(one.top, b.name.top, "one row", 0.5);
        const chapters = Object.keys(b).filter((name) => /chapter/.test(name));
        assert.equal(chapters.length, 2);
        if (chapters.length) { near(b["chapter 1"].words.left, 20, "the first chapter's name on the margin"); assert.ok(b["chapter 2"].words.left - b["chapter 1"].words.right < 40 && b["chapter 2"].left >= b["chapter 1"].right, `${at}: the second beside it`); }
        assert.deepEqual(errors, []);
        await ctx.close();
      }
    });

    await t.test("a sideways drag from Play scrubs and presses nothing; a tap still plays and pauses, a swipe up still scrolls; a tablet's Play is a button only", async () => {
      const now = (page) => page.evaluate(() => { const s = window.__caseTour.getState(), r = (n) => { const b = document.querySelector(n).getBoundingClientRect(); return { left: b.left, width: b.width, x: b.left + b.width / 2, y: b.top + b.height / 2 }; }; return { t: s.t, playing: s.playing, scrubbing: s.scrubbing, holds: s.holds, scroll: scrollY, end: window.__caseTour.timeline.chapters?.[0].end ?? window.__caseTour.timeline.duration, play: r(".tour-toggle"), track: r(".tour-segments:not([hidden])") }; });
      for (const tour of Object.keys(TOURS)) for (const [width, height, mouse] of [[390, 844], [320, 740], [390, 844, true]]) {
        const at = `${tour} ${width}${mouse ? ", a mouse" : ""}`, { ctx, page, errors } = await open(width, height, tour, mouse ? { isMobile: false, hasTouch: false } : {});
        const cdp = await ctx.newCDPSession(page), send = (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
        const down = (x, y) => (mouse ? page.mouse.move(x, y).then(() => page.mouse.down()) : send("touchStart", x, y)), move = (x, y) => (mouse ? page.mouse.move(x, y) : send("touchMove", x, y)), up = () => (mouse ? page.mouse.up() : send("touchEnd"));
        for (const playing of [false, true]) {
          await page.evaluate((go) => { window.__caseTour.seekTime(1); if (go) window.__caseTour.play(); else window.__caseTour.pause(); }, playing); await sleep(120);
          const from = await now(page); assert.equal(from.playing, playing, at);
          await down(from.play.x, from.play.y);
          for (let i = 1; i <= 12; i++) { await move(from.play.x + (width * 0.6 * i) / 12, from.play.y + (i % 2)); await sleep(16); }
          await sleep(60); const mid = await now(page);
          assert.ok(mid.scrubbing && !mid.playing && mid.holds.includes("scrub"), `${at}: a drag from Play scrubs (${JSON.stringify(mid.holds)})`);
          const share = (from.play.x + width * 0.6 - from.track.left) / from.track.width;
          assert.ok(Math.abs(mid.t / mid.end - share) < 0.03, `${at}: to the time over the finger (${(mid.t / mid.end).toFixed(3)}, ${share.toFixed(3)} along)`);
          await up(); await sleep(500);
          const after = await now(page);
          assert.ok(!after.scrubbing && after.playing === playing, `${at}: let go, it ${playing ? "plays on" : "stays paused"}: Play was not pressed`);
          assert.ok(playing ? after.t > mid.t : after.t === mid.t, `${at}: from there (${mid.t} to ${after.t})`);
          assert.equal(after.scroll, from.scroll, `${at}: the page stays`);
          // A press that does not move is still Play's own.
          await down(from.play.x, from.play.y); await sleep(40); await up(); await sleep(150);
          assert.equal((await now(page)).playing, !playing, `${at}: a tap on Play ${playing ? "pauses" : "plays"}`);
        }
        if (!mouse) {
          await page.evaluate(() => { window.__caseTour.seekTime(1); window.__caseTour.pause(); }); await sleep(120);
          const from = await now(page); await down(from.play.x, from.play.y);
          for (let i = 1; i <= 8; i++) { await move(from.play.x + i, from.play.y - i * 20); await sleep(16); }
          await up(); await sleep(500); const after = await now(page);
          assert.ok(after.scroll > from.scroll + 80 && after.t === from.t && !after.playing, `${at}: a swipe up from Play scrolls the page (${after.scroll}) and neither seeks nor plays`);
        }
        assert.deepEqual(errors, []);
        await ctx.close();
      }
      const { ctx, page } = await open(768, 1024, "steering", { deviceScaleFactor: 2 }), cdp = await ctx.newCDPSession(page), from = await now(page);
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: from.play.x, y: from.play.y }] });
      for (let i = 1; i <= 8; i++) { await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: from.play.x + i * 20, y: from.play.y }] }); await sleep(16); }
      const mid = await now(page); assert.ok(!mid.scrubbing && mid.t === from.t, "768: Play stands beside the label, not in the row");
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      await ctx.close();
    });

    await t.test("a tablet keeps the label over the title, Play beside it and the smaller words, also after the window was a phone's", async () => {
      const { ctx, page, errors } = await open(768, 1024, "steering", { deviceScaleFactor: 2 });
      const tablet = async (when) => {
        await page.evaluate(() => window.__caseTour.seekBeat(6)); await sleep(250); // (the bends: the one Design beat with a leader)
        const s = await look(page), r = await row(page);
        assert.deepEqual([s.label > 0, s.sizes, s.caption.height], [true, [17, 14, 13], 108], when);
        assert.ok(r.buttons.play.top < r.buttons.name.top - 100 && r.buttons.previous.left < r.buttons.name.left, `${when}: Play beside the label, the arrows on both sides`);
        assert.ok(s.titleRest - s.leader[1] > 28, `${when}: the leader from the label (${s.titleRest - s.leader[1]})`);
      };
      await tablet("768");
      await page.setViewportSize({ width: 700, height: 1024 }); await sleep(500);
      const phone = await look(page);
      assert.deepEqual([phone.label, phone.sizes], [0, [20, 15, 15]], "700: the phone's look");
      assert.ok(Math.abs(phone.titleRest - phone.leader[1] - 9) < 0.6, "and its leader");
      await page.setViewportSize({ width: 768, height: 1024 }); await sleep(500);
      await tablet("768 again");
      assert.deepEqual(errors, []);
      await ctx.close();
    });
  } finally {
    await browser.close();
    await server.close();
  }
});
