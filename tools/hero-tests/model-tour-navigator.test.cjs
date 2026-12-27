// The tours' timeline navigator (navigator-20261215) in Chrome: the numbered step marks became one segmented timeline
// (a segment per beat as long as its beat, the section names under it, a click or a drag seeks and the model follows,
// arrows step); on narrow stages one line, the step's name (it opens the list of steps) and prev/next. Here: click,
// drag and keyboard seeks; a vertical swipe that starts on the timeline scrolls the page (390 and 320); the labels at
// 320/390/768/1024/1280/1440 in both chapters (none truncated or overlapping, every name in full at 1280 and 1440,
// a name left out, never a number, where it still does not fit); a press that ends without its release (pointercancel,
// a resize across the narrow breakpoint mid-drag) never leaves the clock held; a click after the end;
// the page height through chapter switches, step changes, play and the open list; the caption's one place on wide
// stages; the narrow leaders' right-angle shape; reduced motion; the vine robot's tour (one timeline, no chapters).
// The layout math and the source are tools/room-tests/model-tour-navigator.test.mjs.
//
//   node --test tools/hero-tests/model-tour-navigator.test.cjs
//   (Playwright with Chrome: set PLAYWRIGHT_MODULE to its folder if it is not resolvable as "playwright".
//   Without Playwright it is skipped. About 4 minutes.)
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
const SIZES = {
  1440: { viewport: { width: 1440, height: 900 } },
  1280: { viewport: { width: 1280, height: 800 } },
  1024: { viewport: { width: 1024, height: 768 } },
  768: { viewport: { width: 768, height: 1024 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  390: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
  320: { viewport: { width: 320, height: 568 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
};
const { earlierVine } = require("./earlier-vine.cjs");
const STEERING = "case-study.html?project=steering", VINE = "project-3d.html?project=vineRobot";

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
const state = (page) => page.evaluate(() => window.__caseTour.getState());
const until = (page, fn, timeout = 40000) => page.waitForFunction(fn, null, { timeout });
const height = (page) => page.evaluate(() => document.documentElement.scrollHeight);
// The shown chapter's timeline: its box, the group's start and span, and each segment as drawn with its beat's start
// and duration. A section too short for its name is drawn a little wider (the engine's fitSections), so the time under
// a point is read from the segments as drawn: the segment under it, and how far along it (timeUnder, below).
const track = (page) => page.evaluate(() => {
  const ol = document.querySelector(".tour-segments:not([hidden])"), r = ol.getBoundingClientRect();
  const T = window.__caseTour.timeline, c = T.chapters ? T.chapters[window.__caseTour.getState().chapter] : { start: 0, end: T.duration };
  const segments = [...ol.children].map((li) => { const b = li.getBoundingClientRect(), beat = T.beats[Number(li.firstElementChild.dataset.beat)]; return { index: beat.index, left: b.left, right: b.right, start: beat.start, duration: beat.duration }; });
  return { left: r.left, width: r.width, top: r.top, height: r.height, start: c.start, span: c.end - c.start, segments };
});
const timeUnder = (tr, x) => {
  const k = tr.segments.findIndex((s) => x < s.right), s = tr.segments[k < 0 ? tr.segments.length - 1 : k];
  return s.start + Math.min(1, Math.max(0, (x - s.left) / (s.right - s.left))) * s.duration;
};
// The step the time is in, and the most a pixel can be worth there (the slack of a pointer position).
const pixel = (tr, x) => { const s = tr.segments.find((g) => x < g.right) || tr.segments.at(-1); return s.duration / (s.right - s.left); };
// The labels under (or beside) the timeline: none cut, none over another, at least 11 px.
const labels = (page) => page.evaluate(() => {
  const out = { sections: [], current: null, problems: [] };
  for (const node of document.querySelectorAll(".tour-sections:not([hidden]) .tour-section")) {
    const text = node.querySelector(".tour-section-text"), r = node.getBoundingClientRect(), t = text.getBoundingClientRect();
    if (getComputedStyle(node).display === "none") continue;
    const item = { label: node.dataset.label, shown: text.textContent, blank: node.hasAttribute("data-blank"), left: t.left, right: t.right, slot: [r.left, r.right], size: parseFloat(getComputedStyle(node).fontSize) };
    out.sections.push(item);
    if (text.textContent && (t.right > r.right + 0.5 || t.left < r.left - 0.5)) out.problems.push(`${item.label} spills out of its slot`);
    if (text.textContent && item.size < 11) out.problems.push(`${item.label} at ${item.size} px`);
    if (text.textContent !== node.dataset.label && text.textContent !== "") out.problems.push(`${item.label} shows ${text.textContent}`);
    if (!text.textContent && !node.hasAttribute("data-blank")) out.problems.push(`${item.label}: blank but not marked`);
    if (/^\d+$/.test(text.textContent) || node.hasAttribute("data-short")) out.problems.push(`${item.label}: a number for a name`);
    if (getComputedStyle(text).textOverflow === "ellipsis" || /…/.test(text.textContent)) out.problems.push(`${item.label}: an ellipsis`);
  }
  const shown = out.sections.filter((s) => s.shown);
  for (let k = 1; k < shown.length; k++) if (shown[k].left < shown[k - 1].right - 0.5) out.problems.push(`${shown[k - 1].label} and ${shown[k].label} overlap`);
  const current = document.querySelector(".tour-current");
  if (current && getComputedStyle(current).display !== "none") {
    const text = current.querySelector(".tour-current-text");
    out.current = { text: text.textContent, size: Math.min(...[...text.querySelectorAll("*"), text].map((n) => parseFloat(getComputedStyle(n).fontSize))), over: text.scrollWidth - text.clientWidth, box: current.getBoundingClientRect().toJSON() };
    if (out.current.over > 0.5) out.problems.push(`the current step's name is cut by ${out.current.over} px`);
    if (out.current.size < 11) out.problems.push(`the current step's name at ${out.current.size} px`);
  }
  for (const b of document.querySelectorAll(".tour-chapter, .tour-step, .tour-current, .tour-toggle")) {
    if (getComputedStyle(b).display === "none") continue;
    const r = b.getBoundingClientRect();
    if (r.height < 44 || (b.classList.contains("tour-step") && r.width < 44)) out.problems.push(`${b.className} is ${r.width} x ${r.height}`);
    if (b.classList.contains("tour-chapter") && b.scrollWidth > b.clientWidth + 0.5) out.problems.push(`${b.textContent} is cut`);
  }
  out.overflow = document.documentElement.scrollWidth - innerWidth;
  return out;
});

test("tour timeline navigator", { skip: chromium ? false : "Playwright is not available (set PLAYWRIGHT_MODULE)" }, async (t) => {
  const server = await startServer();
  const browser = await chromium.launch({ channel: "chrome", headless: true, args: ARGS });
  const open = async (size, url, extra = {}, prepare = null) => {
    const ctx = await browser.newContext({ ...SIZES[size], ...extra });
    if (prepare) await prepare(ctx);
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    await page.goto(`${server.base}/${url}`, { waitUntil: "load" });
    await until(page, () => window.__caseTour?.getState().ready && !window.__caseTourRender?.getState().deferred); // (realism-20261217: and the second chapter built, tools/model-tour/README.md "Merge round")
    return { ctx, page, errors };
  };
  try {
    await t.test("1440: a click seeks to the time under the pointer; a drag scrubs (the model follows) and holds the clock; release plays on only if it was playing", async () => {
      const { ctx, page, errors } = await open(1440, STEERING);
      await until(page, () => window.__caseTour.getState().playing && window.__caseTour.getState().t > 2);
      const h0 = await height(page);
      let tr = await track(page);
      const at = (f) => ({ x: tr.left + f * tr.width, y: tr.top + tr.height / 2 }), time = (f) => timeUnder(tr, at(f).x), slack = Math.max(...tr.segments.map((g) => g.duration / (g.right - g.left))) * 1.5;
      // Every name shows at 1440; the seek reads the drawn segments. (machining-20261216: with Design's eight steps no section
      // is drawn wider than its share at 1440 any more (the widened one, Requirements, left the tour), so the click below goes
      // three quarters into a widened section if there is one, else into the narrowest drawn one; the widening itself stays
      // covered by tools/room-tests/model-tour-navigator.test.mjs.)
      // Over each drawn segment's middle the tip names that segment's step; a click on the widened one seeks into it.
      for (const g of tr.segments) {
        await page.mouse.move((g.left + g.right) / 2, tr.top + tr.height / 2); await sleep(40);
        assert.equal(await page.evaluate(() => { const n = document.querySelector(".tour-tip"); return n.hidden ? null : Number(n.dataset.beat); }), g.index, `the tip over step ${g.index + 1}`);
      }
      const wide = tr.segments.find((g) => (g.right - g.left) / tr.width - g.duration / tr.span > 0.005)
        || tr.segments.reduce((a, g) => (g.right - g.left < a.right - a.left ? g : a));
      await page.mouse.click(wide.left + 0.75 * (wide.right - wide.left), tr.top + tr.height / 2); await sleep(60);
      const into = await state(page);
      assert.ok(into.beat === wide.index && Math.abs(into.t - (wide.start + 0.75 * wide.duration)) < 0.3, `three quarters along the drawn step: ${into.t} vs ${wide.start + 0.75 * wide.duration}`);
      await page.mouse.move(0, 0);
      // A click while playing: a seek there, and it plays on.
      let p = at(0.5); await page.mouse.click(p.x, p.y); await sleep(60);
      let s = await state(page);
      assert.ok(Math.abs(s.t - time(0.5)) < slack + 0.2, `click at the middle: ${s.t} vs ${time(0.5)}`);
      assert.ok(s.playing && !s.holds.includes("user"), "a click while playing plays on");
      // Paused, then a drag: the clock is held while the pointer moves, the model follows, and it stays paused after.
      await page.click(".tour-toggle"); await sleep(100);
      assert.equal((await state(page)).playing, false);
      p = at(0.2); await page.mouse.move(p.x, p.y); await page.mouse.down();
      const frames = [];
      for (const f of [0.3, 0.45, 0.6]) {
        p = at(f); await page.mouse.move(p.x, p.y, { steps: 4 }); await sleep(250);
        s = await state(page);
        assert.ok(s.scrubbing && !s.playing && s.holds.includes("scrub"), `mid-drag: ${JSON.stringify(s.holds)}`);
        assert.ok(Math.abs(s.t - time(f)) < slack, `mid-drag at ${f}: ${s.t} vs ${time(f)}`);
        assert.equal(await page.evaluate(() => document.querySelector(".tour-tip").hidden), false, "the tip shows the step under the pointer");
        frames.push(await page.screenshot({ clip: await page.evaluate(() => { const r = document.querySelector(".tour-stage").getBoundingClientRect(); return { x: 0, y: r.top, width: innerWidth, height: r.height }; }) }));
      }
      assert.ok(!frames[0].equals(frames[1]) && !frames[1].equals(frames[2]), "the model follows the pointer");
      const held = (await state(page)).t;
      await page.mouse.up(); await sleep(400);
      s = await state(page);
      assert.ok(!s.playing && !s.scrubbing && s.t === held, "a drag from a paused tour leaves it paused where it was let go");
      // Playing, then a drag: paused while dragging, playing again once let go.
      await page.click(".tour-toggle"); await sleep(200);
      p = at(0.7); await page.mouse.move(p.x, p.y); await page.mouse.down(); p = at(0.75); await page.mouse.move(p.x, p.y, { steps: 3 }); await sleep(200);
      s = await state(page); assert.ok(s.scrubbing && !s.playing, "a drag while playing pauses");
      await page.mouse.up(); await sleep(300);
      s = await state(page); assert.ok(s.playing && s.t > time(0.75) - slack, "and let go, it plays on from there");
      // Hover: the tip names the beat under the pointer, its full title.
      await page.mouse.move(0, 0); await sleep(100);
      p = at(0.07); await page.mouse.move(p.x, p.y); await sleep(150);
      const tip = await page.evaluate(() => { const n = document.querySelector(".tour-tip"), i = Number(n.dataset.beat); return { hidden: n.hidden, title: n.querySelector(".tour-tip-title").textContent, expected: window.__caseTour.timeline.beats[i].title.text, head: n.querySelector(".tour-tip-head").textContent }; });
      assert.ok(!tip.hidden && tip.title === tip.expected, JSON.stringify(tip));
      assert.equal(await height(page), h0, "the page height never changed");
      assert.deepEqual(errors, []);
      await ctx.close();
    });

    await t.test("keyboard: one tab stop on the timeline; arrows step and Home/End go to the chapter's ends; every step is named in full", async () => {
      const { ctx, page, errors } = await open(1440, STEERING);
      const names = await page.evaluate(() => [...document.querySelectorAll(".tour-segment")].map((b) => b.getAttribute("aria-label")));
      const expected = await page.evaluate(() => window.__caseTour.timeline.beats.map((b) => `Step ${b.local + 1} of ${window.__caseTour.timeline.chapters[b.chapter].count} in ${window.__caseTour.timeline.chapters[b.chapter].label}: ${b.eyebrow}. ${b.title.text}`));
      assert.deepEqual(names, expected);
      assert.ok(names[9].startsWith("Step 1 of 6 in Fabrication: Lathe. "), names[9]); // (steering-goals-20261227: Design is nine steps, the validation closes Fabrication)
      assert.equal(await page.evaluate(() => document.querySelectorAll('.tour-segments:not([hidden]) .tour-segment[tabindex="0"]').length), 1, "one tab stop");
      // Tab from the play button reaches the chapter names and then the timeline's one stop.
      await page.focus(".tour-toggle");
      const order = [];
      for (let k = 0; k < 4; k++) { await page.keyboard.press("Tab"); order.push(await page.evaluate(() => document.activeElement.className + (document.activeElement.dataset.beat ? `#${document.activeElement.dataset.beat}` : ""))); }
      assert.ok(/tour-chapter/.test(order[0]) && /tour-chapter/.test(order[1]) && /tour-segment#/.test(order[2]) && /tour-explore/.test(order[3]), order.join(" > "));
      await page.focus(".tour-segments:not([hidden]) .tour-segment[tabindex='0']");
      const step = async (key) => { await page.keyboard.press(key); await sleep(120); const s = await state(page); return { s, focus: await page.evaluate(() => Number(document.activeElement.dataset.beat)), hold: await page.evaluate((i) => window.__caseTour.timeline.beats[i].holdTime, s.beat) }; };
      let r = await step("Home"); assert.equal(r.s.beat, 0); assert.equal(r.s.t, r.hold); assert.equal(r.focus, 0);
      r = await step("ArrowRight"); assert.equal(r.s.beat, 1); assert.equal(r.focus, 1); assert.equal(r.s.t, r.hold); assert.equal(r.s.playing, false);
      r = await step("ArrowRight"); assert.equal(r.s.beat, 2);
      r = await step("ArrowLeft"); assert.equal(r.s.beat, 1);
      r = await step("End"); assert.equal(r.s.beat, 8, "End: the chapter's last step"); assert.equal(r.s.chapter, 0);
      const visible = await page.evaluate(() => { const tip = document.querySelector(".tour-tip"); return !tip.hidden && tip.querySelector(".tour-tip-title").textContent; });
      assert.equal(visible, await page.evaluate(() => window.__caseTour.timeline.beats[8].title.text), "a focused step shows its tip");
      r = await step("ArrowRight"); assert.equal(r.s.beat, 9, "past the end of Design: the first Fabrication step"); assert.equal(r.s.chapter, 1); assert.equal(r.focus, 9, "the focus follows into the other chapter");
      r = await step("End"); assert.equal(r.s.beat, 14);
      r = await step("Home"); assert.equal(r.s.beat, 9);
      r = await step("Enter"); assert.equal(r.s.t, r.hold);
      assert.equal(await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle), "solid", "a visible focus ring");
      assert.deepEqual(errors, []);
      await ctx.close();
    });

    await t.test("labels at six widths in both chapters: none cut, none overlapping, at least 11 px; every name in full at 1280 and 1440, a name left out (never a number) where it still does not fit; 44 px targets; no overflow", async () => {
      const report = {};
      for (const size of [1440, 1280, 1024, 768, 390, 320]) {
        const { ctx, page, errors } = await open(size, STEERING);
        await page.evaluate(() => window.__caseTour.pause());
        const rows = [];
        for (const beat of [0, 1, 3, 6, 7, 9, 10, 12, 14]) {
          await page.evaluate((i) => window.__caseTour.seekBeat(i), beat); await sleep(120);
          const l = await labels(page);
          assert.deepEqual(l.problems, [], `${size}, step ${beat + 1}: ${l.problems.join("; ")}`);
          assert.ok(l.overflow <= 0, `${size}: no horizontal overflow (${l.overflow}; below 0 is the scrollbar's gutter)`);
          rows.push(l.current ? l.current.text : l.sections.map((s) => s.shown || "-").join(" | "));
        }
        report[size] = [...new Set(rows)];
        assert.deepEqual(errors, []);
        await ctx.close();
      }
      // Wide: Design's seven names (steering-goals-20261227: Goal and Screws) and Fabrication's five (wow-20261221: the validation closes it), all in full at 1440 and 1280
      // ("-" is a name left out); narrow: "NN / 09 Eyebrow".
      for (const size of [1440, 1280]) {
        assert.ok(report[size].includes("Result | Goal | Decisions | Analysis | Screws | Fatigue | Final hardware"), `${size}: ${JSON.stringify(report[size])}`);
        assert.ok(report[size].includes("Lathe | Mill | Lathe | TIG | Validation"), `${size}: ${JSON.stringify(report[size])}`);
        assert.ok(report[size].every((r) => !r.split(" | ").includes("-")), `${size}: no name left out`);
      }
      assert.ok(report[1024].some((r) => r.split(" | ").length === 5), JSON.stringify(report[1024]));
      assert.ok(report[390].includes("01 / 09 Result") && report[390].includes("06 / 06 Validation"), JSON.stringify(report[390]));
    });

    await t.test("the page height holds through chapter switches, step changes, playing and the phone's list; the list opens over the stage and closes", async () => {
      for (const size of [1440, 390]) {
        const { ctx, page, errors } = await open(size, STEERING);
        const h0 = await height(page), heights = [h0];
        await page.click('.tour-chapter[data-chapter="1"]'); await sleep(400); heights.push(await height(page));
        await page.click('.tour-chapter[data-chapter="0"]'); await sleep(400); heights.push(await height(page));
        for (const beat of [4, 6, 11, 13]) { await page.evaluate((i) => window.__caseTour.seekBeat(i), beat); await sleep(150); heights.push(await height(page)); }
        await page.evaluate(() => window.__caseTour.play()); for (let k = 0; k < 6; k++) { await sleep(500); heights.push(await height(page)); }
        if (size === 390) {
          await page.evaluate(() => window.__caseTour.pause());
          await page.tap(".tour-current"); await sleep(300);
          const open1 = await page.evaluate(() => { const list = document.querySelector(".tour-list"), r = list.getBoundingClientRect(), stage = document.querySelector(".tour-stage").getBoundingClientRect();
            return { list: window.__caseTour.getState().list, expanded: document.querySelector(".tour-current").getAttribute("aria-expanded"), top: r.top, bottom: r.bottom, stageTop: stage.top,
              items: [...list.querySelectorAll(".tour-list-item")].map((b) => [b.getBoundingClientRect().height, b.querySelector(".tour-list-title").scrollWidth <= b.querySelector(".tour-list-title").clientWidth + 0.5]),
              chapters: [...list.querySelectorAll(".tour-list-chapter")].map((n) => n.textContent), overflow: document.documentElement.scrollWidth - innerWidth }; });
          assert.ok(open1.list && open1.expanded === "true", "the list opens");
          assert.ok(open1.top >= 0 && open1.top >= open1.stageTop - 64, `over the stage: ${JSON.stringify(open1)}`);
          assert.equal(open1.items.length, 15); assert.ok(open1.items.every(([h, fits]) => h >= 44 && fits), "every step a 44 px target, its title whole");
          assert.deepEqual(open1.chapters, ["Design", "Fabrication"]); assert.ok(open1.overflow <= 0);
          heights.push(await height(page));
          await page.tap('.tour-list-item[data-beat="9"]'); await sleep(300);
          const s = await state(page), hold = await page.evaluate(() => window.__caseTour.timeline.beats[9].holdTime);
          assert.ok(!s.list && s.beat === 9 && s.t === hold && s.chapter === 1, `a list item seeks to its step and closes the list: ${JSON.stringify(s)}`);
          await page.tap(".tour-current"); await sleep(200);
          await page.keyboard.press("Escape"); await sleep(200);
          assert.equal((await state(page)).list, false, "Escape closes it");
          await page.tap(".tour-next"); await sleep(200); assert.equal((await state(page)).beat, 10, "next");
          await page.tap(".tour-prev"); await sleep(200); assert.equal((await state(page)).beat, 9, "previous");
          heights.push(await height(page));
        }
        assert.deepEqual([...new Set(heights)], [h0], `${size}: the page height`);
        assert.deepEqual(errors, []);
        await ctx.close();
      }
    });

    for (const size of [390, 320]) {
      await t.test(`${size}: a vertical swipe that starts on the timeline row scrolls the page and seeks nothing; a sideways drag on it scrubs`, async () => {
        const { ctx, page, errors } = await open(size, STEERING);
        await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
        await page.evaluate(() => window.__caseTour.pause());
        await page.evaluate(() => window.__caseTour.seekBeat(2)); await sleep(200);
        const before = await state(page);
        const cdp = await ctx.newCDPSession(page);
        const row = await page.evaluate(() => { const r = document.querySelector(".tour-nav").getBoundingClientRect(); return { x: r.left + r.width * 0.3, y: r.top + r.height - 22 }; });
        if (row.y > (SIZES[size].viewport.height - 30)) { await page.evaluate((y) => scrollTo({ top: y, behavior: "instant" }), row.y - SIZES[size].viewport.height + 120); await sleep(200); }
        const nav = await page.evaluate(() => { const r = document.querySelector(".tour-nav").getBoundingClientRect(); return { x: r.left + r.width * 0.3, y: r.top + r.height - 22, scroll: scrollY }; });
        const touch = (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
        await touch("touchStart", nav.x, nav.y);
        for (let i = 1; i <= 8; i++) { await touch("touchMove", nav.x + i, nav.y - i * 20); await sleep(16); }
        await touch("touchEnd"); await sleep(500);
        const after = await state(page);
        assert.ok(await page.evaluate(() => scrollY) > nav.scroll + 40, "the page scrolled");
        assert.ok(after.t === before.t && !after.scrubbing && !after.holds.includes("scrub"), `nothing was sought: ${before.t} -> ${after.t}`);
        assert.equal(after.list, false, "and the list did not open");
        // Back, then a sideways drag along the row: it scrubs, the clock held while it moves.
        await page.evaluate((y) => scrollTo({ top: y, behavior: "instant" }), nav.scroll); await sleep(200);
        const tr = await track(page);
        const y = await page.evaluate(() => { const r = document.querySelector(".tour-nav").getBoundingClientRect(); return r.top + r.height - 22; });
        await touch("touchStart", tr.left + tr.width * 0.2, y);
        for (let i = 1; i <= 10; i++) { await touch("touchMove", tr.left + tr.width * (0.2 + i * 0.05), y + (i % 2)); await sleep(16); }
        const mid = await state(page);
        assert.ok(mid.scrubbing && mid.holds.includes("scrub"), "a sideways drag scrubs");
        const under = timeUnder(tr, tr.left + tr.width * 0.7);
        assert.ok(Math.abs(mid.t - under) < pixel(tr, tr.left + tr.width * 0.7) * 2 + 0.05, `the time under the finger: ${mid.t} vs ${under}`);
        await touch("touchEnd"); await sleep(400);
        const end = await state(page);
        assert.ok(!end.scrubbing && !end.playing && end.list === false, "let go: paused there (it was paused), the list shut");
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0);
        assert.deepEqual(errors, []);
        await ctx.close();
      });
    }

    await t.test("wide stages: the caption stands at one place for every step; narrow stages: the three right-angle leaders", async () => {
      for (const size of [1440, 1280, 1024]) {
        const { ctx, page, errors } = await open(size, STEERING);
        await page.evaluate(() => window.__caseTour.pause());
        const places = new Set();
        for (let beat = 0; beat < 15; beat++) {
          await page.evaluate((i) => window.__caseTour.seekBeat(i), beat); await sleep(100);
          places.add(await page.evaluate(() => { const r = document.querySelector(".tour-caption").getBoundingClientRect(); return `${Math.round(r.left)},${Math.round(r.top)}`; }));
        }
        assert.equal(places.size, 1, `${size}: one caption place (${[...places].join(" ")})`);
        assert.deepEqual(errors, []);
        await ctx.close();
      }
      for (const size of [390, 320]) {
        const { ctx, page, errors } = await open(size, STEERING);
        await page.evaluate(() => window.__caseTour.pause());
        for (const beat of [2, 5, 14]) { // (bends, stress, validation; the goal and phasing beats were removed)
          await page.evaluate((i) => window.__caseTour.seekBeat(i), beat); await sleep(500);
          const shape = await page.evaluate(() => { const d = document.querySelector(".tour-leader-line").getAttribute("d"); const n = d.match(/-?[\d.]+/g).map(Number); const pts = []; for (let k = 0; k + 1 < n.length; k += 2) pts.push([n[k], n[k + 1]]); return pts; });
          assert.equal(shape.length, 3, `${size}, step ${beat + 1}: three points`);
          const [[x0, y0], [x1, y1], [x2, y2]] = shape;
          assert.ok(Math.abs(x0 - x1) < 0.2 && y1 < y0, `${size}, step ${beat + 1}: straight up first`);
          assert.ok(Math.abs(y1 - y2) < 0.2 && Math.abs(Math.abs(x2 - x1) - 28) < 0.2, `${size}, step ${beat + 1}: then 28 px level (${JSON.stringify(shape)})`);
          const hit = await page.evaluate(() => window.__caseTourRender.leaderHit());
          assert.equal(hit.hit, hit.target, `${size}, step ${beat + 1}: on its part`);
        }
        assert.deepEqual(errors, []);
        await ctx.close();
      }
    });

    // Verifier (navigator-20261215): a scrub whose release never comes as a release must not leave the clock held.
    await t.test("a drag that ends otherwise: a resize across the narrow breakpoint mid-drag, then the release; a touch scrub cancelled (pointercancel); a click after the end", async () => {
      const { ctx, page, errors } = await open(1440, STEERING);
      await until(page, () => window.__caseTour.getState().playing);
      let tr = await track(page);
      const y = tr.top + tr.height / 2;
      // (verifier) The names as first fitted; after each trip across the narrow breakpoint and back they are fitted again.
      const fresh = await labels(page);
      assert.deepEqual(fresh.problems, []);
      const refitted = async (when) => {
        const now = await labels(page);
        assert.deepEqual(now.problems, [], `${when}: ${now.problems.join("; ")}`);
        assert.deepEqual(now.sections.map((s) => [s.shown, Math.round(s.slot[1] - s.slot[0])]), fresh.sections.map((s) => [s.shown, Math.round(s.slot[1] - s.slot[0])]), `${when}: fitted as on load`);
      };
      // Playing, a drag, the window narrowed under 900 px while the button is down, more drag, the release: it plays on.
      await page.mouse.move(tr.left + tr.width * 0.3, y); await page.mouse.down();
      await page.mouse.move(tr.left + tr.width * 0.4, y, { steps: 4 }); await sleep(150);
      assert.ok((await state(page)).scrubbing, "scrubbing");
      await page.setViewportSize({ width: 820, height: 900 }); await sleep(400);
      await page.mouse.move(300, y, { steps: 3 }); await sleep(150);
      await page.mouse.up(); await sleep(400);
      let s = await state(page);
      assert.ok(!s.scrubbing && !s.holds.includes("scrub") && s.playing, `let go after the resize: playing on, no hold (${JSON.stringify(s.holds)})`);
      assert.equal(await page.evaluate(() => document.querySelector(".case-tour").hasAttribute("data-tour-scrub")), false);
      // Back to 1440 and paused: the same, released after the resize: it stays paused, and Play plays.
      await page.setViewportSize({ width: 1440, height: 900 }); await sleep(400);
      await page.evaluate(() => window.__caseTour.pause());
      await page.evaluate(() => window.__caseTour.seekTime(10)); await sleep(200);
      await refitted("back at 1440 after the drag");
      tr = await track(page);
      await page.mouse.move(tr.left + tr.width * 0.5, y); await page.mouse.down();
      await page.mouse.move(tr.left + tr.width * 0.6, y, { steps: 4 }); await sleep(150);
      await page.setViewportSize({ width: 820, height: 900 }); await sleep(300);
      await page.mouse.up(); await sleep(300);
      s = await state(page);
      assert.ok(!s.scrubbing && !s.holds.includes("scrub") && !s.playing, `paused, no hold: ${JSON.stringify(s.holds)}`);
      await page.setViewportSize({ width: 1440, height: 900 }); await sleep(400);
      await refitted("back at 1440 after the paused drag");
      await page.click(".tour-toggle"); await sleep(300);
      assert.ok((await state(page)).playing, "and Play plays");
      // After the end: Replay; a click on the timeline seeks there, paused, and the button is Play again.
      const duration = (await state(page)).duration;
      await page.evaluate((d) => { window.__caseTour.seekTime(d - 0.3); window.__caseTour.play(); }, duration);
      await until(page, () => window.__caseTour.getState().ended, 5000);
      assert.equal(await page.getAttribute(".tour-toggle", "aria-label"), "Replay the tour");
      tr = await track(page);
      await page.mouse.click(tr.left + tr.width * 0.4, y); await sleep(200);
      s = await state(page);
      assert.ok(!s.ended && !s.playing && !s.scrubbing && Math.abs(s.t - timeUnder(tr, tr.left + tr.width * 0.4)) < 0.3, `a click after the end: ${JSON.stringify(s)}`);
      assert.equal(await page.getAttribute(".tour-toggle", "aria-label"), "Play the tour");
      assert.deepEqual(errors, []);
      await ctx.close();
      // 390: a sideways touch scrub, then the browser cancels the touch: the hold goes, the tour waits paused there.
      const phone = await open(390, STEERING);
      await phone.page.evaluate(() => window.__caseTour.play()); await sleep(300);
      const cdp = await phone.ctx.newCDPSession(phone.page);
      const touch = (type, x, yy) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" || type === "touchCancel" ? [] : [{ x, y: yy }] });
      const ptr = await track(phone.page);
      const row = await phone.page.evaluate(() => { const r = document.querySelector(".tour-nav").getBoundingClientRect(); return r.top + r.height - 22; });
      await touch("touchStart", ptr.left + ptr.width * 0.2, row);
      for (let i = 1; i <= 8; i++) { await touch("touchMove", ptr.left + ptr.width * (0.2 + i * 0.05), row); await sleep(16); }
      assert.ok((await state(phone.page)).scrubbing, "scrubbing");
      await touch("touchCancel"); await sleep(300);
      const c = await state(phone.page);
      assert.ok(!c.scrubbing && !c.holds.includes("scrub") && !c.playing, `cancelled: no hold, paused there (${JSON.stringify(c.holds)})`);
      await phone.page.tap(".tour-toggle"); await sleep(300);
      assert.ok((await state(phone.page)).playing, "and Play plays");
      assert.deepEqual(phone.errors, []);
      await phone.ctx.close();
    });

    await t.test("reduced motion: no autoplay; a drag along the timeline snaps to the steps' still poses", async () => {
      const { ctx, page, errors } = await open(1440, STEERING, { reducedMotion: "reduce" });
      await sleep(800);
      assert.equal((await state(page)).playing, false);
      const tr = await track(page), holds = await page.evaluate(() => window.__caseTour.timeline.beats.map((b) => b.holdTime));
      await page.mouse.move(tr.left + tr.width * 0.05, tr.top + tr.height / 2); await page.mouse.down();
      for (const f of [0.15, 0.33, 0.52, 0.81]) {
        await page.mouse.move(tr.left + tr.width * f, tr.top + tr.height / 2, { steps: 3 }); await sleep(150);
        const s = await state(page);
        assert.ok(holds.includes(s.t) && !s.playing, `a still pose at ${f}: ${s.t}`);
      }
      await page.mouse.up(); await sleep(200);
      assert.equal((await state(page)).playing, false);
      assert.deepEqual(errors, []);
      await ctx.close();
    });

    await t.test("a tour without chapters (the earlier vine robot's): one timeline of nine segments and nine sections, no chapter buttons; a click seeks; prev/next on a phone", async () => {
      const { ctx, page, errors } = await open(1440, VINE, {}, earlierVine);
      const nav = await page.evaluate(() => ({ chapters: document.querySelectorAll(".tour-chapter").length, groups: document.querySelectorAll(".tour-segments").length,
        segments: [...document.querySelectorAll(".tour-segment")].map((b) => b.getBoundingClientRect().width), names: [...document.querySelectorAll(".tour-segment")].map((b) => b.getAttribute("aria-label")),
        durations: window.__caseTour.timeline.beats.map((b) => b.duration), total: window.__caseTour.timeline.duration }));
      assert.equal(nav.chapters, 0); assert.equal(nav.groups, 1); assert.equal(nav.segments.length, 9);
      const width = nav.segments.reduce((a, b) => a + b, 0);
      nav.segments.forEach((w, k) => assert.ok(Math.abs(w / width - nav.durations[k] / nav.total) < 0.004, `segment ${k + 1}: ${w} of ${width}`));
      assert.ok(nav.names[0].startsWith("Step 1 of 9: Result. "), nav.names[0]);
      const l = await labels(page); assert.deepEqual(l.problems, []);
      assert.equal(l.sections.length, 9);
      const tr = await track(page);
      await page.mouse.click(tr.left + tr.width * 0.6, tr.top + tr.height / 2); await sleep(100);
      assert.ok(Math.abs((await state(page)).t - timeUnder(tr, tr.left + tr.width * 0.6)) < tr.span / tr.width * 1.5 + 0.2);
      assert.deepEqual(errors, []);
      await ctx.close();
      const phone = await open(390, VINE, {}, earlierVine);
      await phone.page.evaluate(() => window.__caseTour.pause());
      const was = (await state(phone.page)).beat;
      await phone.page.tap(".tour-next"); await sleep(200);
      assert.equal((await state(phone.page)).beat, was + 1, "next");
      const pl = await labels(phone.page); assert.deepEqual(pl.problems, []);
      assert.match(pl.current.text, /^0\d \/ 09 /);
      assert.equal(await phone.page.evaluate(() => document.querySelector(".tour-controls").getBoundingClientRect().height), 44);
      assert.deepEqual(phone.errors, []);
      await phone.ctx.close();
    });
  } finally {
    await browser.close();
    await server.close();
  }
});
