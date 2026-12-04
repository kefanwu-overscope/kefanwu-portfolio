// The vine robot model tour (project-model-tour-vineRobot-20261205.js) in Chrome at 320x568 (DPR 2, touch),
// 390x844 (DPR 3, touch), 768x1024 (DPR 2, touch), 1024x768, 1280x800 and 1440x900, on the case-study page
// (fix2, 2026-12-05):
//  * every leader at every hold (the beat's leader and each exploded-view part label) lands on its part:
//    the renderer's own pick at the drawn dot returns the named part, within 0.01 units of the anchor as
//    posed (a hit on another part in front, or on a cutout wall behind the anchor, fails); the analysis
//    beat has no leader;
//  * the reinforcement is off the stage (every vertex of every part outside the visible stage) on the
//    visible side of each of its visibility flips (hidden after the Iteration drop, shown at the
//    Analysis rise), and while the Iteration beat's words are on screen.
//
//   node --test tools/hero-tests/model-tour-vineRobot-picks.test.cjs
//   (Playwright with Chrome: set PLAYWRIGHT_MODULE to its folder if it is not resolvable as "playwright";
//   MODEL_TOUR_PORT chooses the local server's port (default: any free port). Without Playwright it is
//   skipped. About 2 minutes.)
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
const URL_CS = "case-study.html?project=vineRobot";
const LAYOUTS = [
  [320, { viewport: { width: 320, height: 568 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }],
  [390, { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }],
  [768, { viewport: { width: 768, height: 1024 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }],
  [1024, { viewport: { width: 1024, height: 768 } }],
  [1280, { viewport: { width: 1280, height: 800 } }],
  [1440, { viewport: { width: 1440, height: 900 } }],
];
const NEAR = 0.01;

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

// In the page: the leaders drawn now (the beat's and the part labels'), each picked at its dot.
const LEADERS = () => {
  const R = window.__caseTourRender, vm = window.__vm, eng = window.__eng, tl = window.__caseTour.timeline, st = window.__caseTour.getState();
  const beat = tl.beats[st.caption];
  const channels = Object.fromEntries(vm.VINE_RIG.channels.map((n) => [n, eng.channelAt(tl, st.t, n)]));
  const pose = vm.VINE_RIG.pose(null, { channels });
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const out = [];
  const group = document.querySelector(".tour-leader");
  if (group.style.visibility === "visible") {
    const x = Number(group.dataset.x), y = Number(group.dataset.y), hit = R.pick(x, y), anchor = vm.VINE_RIG.carry(null, pose, beat.leader?.name, beat.leader?.point || [0, 0, 0], beat.leader?.name);
    out.push({ kind: "beat", want: beat.leader?.name || null, hit: hit?.name || null, off: hit ? dist(hit.source, anchor) : null, x, y });
  }
  const entries = (beat.overlays || []).filter((o) => o.kind === "parts").flatMap((o) => o.items);
  const dots = [...document.querySelectorAll(".tour-drafting circle.tour-leader-dot")].filter((c) => getComputedStyle(c).opacity === "1").map((c) => ({ x: Number(c.getAttribute("cx")), y: Number(c.getAttribute("cy")) }));
  for (const node of [...document.querySelectorAll(".tour-drafting text.tour-part-label")].filter((n) => Number(getComputedStyle(n).opacity) > 0.5 && n.textContent)) {
    const entry = entries.find((e) => e.label.text === node.textContent);
    if (!entry) { out.push({ kind: "label", label: node.textContent, want: "?", hit: null, off: null }); continue; }
    const at = R.screenOf(entry.part, entry.point), dot = dots.find((d) => Math.hypot(d.x - at.x, d.y - at.y) < 1);
    const hit = dot ? R.pick(dot.x, dot.y) : null, anchor = vm.VINE_RIG.carry(null, pose, entry.part, entry.point, entry.part);
    out.push({ kind: "label", label: node.textContent, want: entry.part, dot: Boolean(dot), hit: hit?.name || null, off: hit ? dist(hit.source, anchor) : null });
  }
  return { beat: beat.id, leader: beat.leader?.name || null, labels: entries.length, out };
};
// In the page: every reinforcement part's exact box against the visible stage (the canvas clipped to .tour-stage).
const CAGE = () => {
  const R = window.__caseTourRender, vm = window.__vm, names = [...vm.REINFORCEMENT, ...vm.PARTS.feet];
  const c = document.querySelector("#case-3d-canvas").getBoundingClientRect(), s = document.querySelector(".tour-stage").getBoundingClientRect();
  const view = { x0: Math.max(0, s.left - c.left), y0: Math.max(0, s.top - c.top), x1: Math.min(c.width, s.right - c.left), y1: Math.min(c.height, s.bottom - c.top) };
  return names.map((n) => { const b = R.partBox(n, true); return { n, visible: R.partVisible(n), on: !(b.x1 < view.x0 || b.x0 > view.x1 || b.y1 < view.y0 || b.y0 > view.y1), into: +(view.y1 - b.y0).toFixed(2) }; });
};

test("vine robot model tour: leaders on their parts and the reinforcement off the stage, six layouts", { skip: chromium ? false : "Playwright is not available (set PLAYWRIGHT_MODULE)" }, async (t) => {
  const server = await startServer();
  const browser = await chromium.launch({ channel: "chrome", headless: true, args: ARGS });
  try {
    for (const [size, options] of LAYOUTS) {
      await t.test(`${size}: every hold's leaders pick their parts at the anchor; the reinforcement leaves the stage before it is hidden and arrives from off it, and is off it under the Iteration words`, async () => {
        const ctx = await browser.newContext(options);
        const page = await ctx.newPage();
        const errors = [];
        page.on("pageerror", (e) => errors.push(String(e)));
        page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
        await page.goto(`${server.base}/${URL_CS}`, { waitUntil: "load" });
        await page.waitForFunction(() => window.__caseTour?.getState().ready, null, { timeout: 40000 });
        await page.evaluate(() => window.__caseTour.pause());
        await page.evaluate(async () => {
          window.__vm = await import(new URL("project-model-tour-vineRobot-20261205.js", document.baseURI).href);
          window.__eng = await import(new URL("project-model-tour-20261205.js", document.baseURI).href);
        });
        // Narrow and portrait stages put the caption under the stage (the engine's own test) and show the phone labels only.
        const phone = await page.evaluate(() => getComputedStyle(document.querySelector(".tour-caption")).position !== "absolute");
        const beats = await page.evaluate(() => window.__caseTour.timeline.beats.length);
        assert.equal(beats, 9);
        for (let i = 0; i < beats; i++) {
          await page.evaluate((i) => window.__caseTour.seekBeat(i), i); await sleep(700);
          const s = await page.evaluate(LEADERS);
          if (s.beat === "fea") { assert.deepEqual(s.out, [], `${size} fea: no leader`); continue; }
          if (s.leader) assert.equal(s.out.filter((o) => o.kind === "beat").length, 1, `${size} ${s.beat}: its leader is drawn`);
          if (s.beat === "build") assert.equal(s.out.filter((o) => o.kind === "label").length, phone ? 4 : 6, `${size}: the exploded view's labels`);
          for (const o of s.out) {
            const what = `${size} ${s.beat} ${o.kind === "beat" ? "leader" : `"${o.label}"`}`;
            assert.ok(o.kind === "beat" || o.dot, `${what}: its dot is drawn where its anchor projects`);
            assert.equal(o.hit, o.want, `${what}: the dot picks ${o.hit}, not ${o.want}`);
            assert.ok(o.off <= NEAR, `${what}: the dot's hit is ${o.off?.toFixed(4)} units from the anchor`);
          }
        }
        // The reinforcement's visibility flips (the rig hides it at 0.999 of its drop): on the visible side, off the stage.
        const flips = await page.evaluate(() => { const tl = window.__caseTour.timeline, list = []; let prev = window.__eng.channelAt(tl, 0, "cage") < 0.999;
          for (let k = 1; k <= Math.round(tl.duration * 480); k++) { const t = k / 480, now = window.__eng.channelAt(tl, t, "cage") < 0.999; if (now !== prev) list.push({ t, shown: now }); prev = now; } return list; });
        assert.equal(flips.length, 2, `${size}: hidden once and shown once (${JSON.stringify(flips)})`);
        for (const f of flips) {
          // The visible side: the first shown sample, or the last one before it is hidden (a 1/480 s grid).
          await page.evaluate((t) => window.__caseTour.seekTime(t), f.shown ? f.t : f.t - 1 / 480); await sleep(250);
          const parts = await page.evaluate(CAGE);
          assert.equal(parts.length, 37);
          assert.ok(parts.every((p) => p.visible), `${size} t ${f.t}: shown on this side`);
          const on = parts.filter((p) => p.on);
          assert.deepEqual(on, [], `${size}: ${f.shown ? "shown" : "hidden"} at t ${f.t.toFixed(3)} with parts on the stage`);
        }
        // The Iteration words come after the reinforcement has left the stage.
        const test = await page.evaluate(() => { const b = window.__caseTour.timeline.beats.find((x) => x.id === "test"); return { caption: b.caption, hold: b.holdTime }; });
        for (const at of [test.caption[0], test.caption[0] + 0.2, test.hold]) {
          await page.evaluate((t) => window.__caseTour.seekTime(t), at); await sleep(250);
          const on = (await page.evaluate(CAGE)).filter((p) => p.visible && p.on);
          assert.deepEqual(on, [], `${size}: reinforcement on the stage under the Iteration words at t ${at.toFixed(2)}`);
        }
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), `${size}: no horizontal overflow`);
        assert.deepEqual(errors, []);
        await ctx.close();
      });
    }
  } finally {
    await browser.close();
    await server.close();
  }
});
