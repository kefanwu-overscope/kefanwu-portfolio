// The steering tour's opening in Chrome (realism-20270118): while the column comes apart and goes together again, from 0 to 3 s of play, every part of
// it, the wheel with its grips too, is drawn, inside the stage, and clear of the words over the stage, at 1440, 768, 390 and 320 px. (The parts are
// those of the live package, assets/studio-motion/index.json, so a part added to the model is asked for as well.)
//
//   node --test tools/hero-tests/steering-opening-frame.test.cjs      (Playwright with Chrome: set PLAYWRIGHT_MODULE; skipped without it. About 1 minute.)
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const http = require("http");
const path = require("path");

const SITE = path.resolve(__dirname, "../..");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".svg": "image/svg+xml", ".webp": "image/webp", ".woff2": "font/woff2" };
const ARGS = ["--ignore-gpu-blocklist", "--enable-gpu-rasterization", "--use-angle=d3d11"];
let chromium = null;
try { ({ chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright")); } catch (e) { /* skipped below */ }
const SIZES = [[1440, 900], [768, 1024], [390, 844], [320, 640]];

test("The steering opening keeps the whole assembly, the wheel too, in the picture from 0 to 3 s", { skip: chromium ? false : "Playwright is not available (set PLAYWRIGHT_MODULE)" }, async (t) => {
  const entry = JSON.parse(fs.readFileSync(path.join(SITE, "assets/studio-motion/index.json"), "utf8")).projects.steering;
  const names = JSON.parse(fs.readFileSync(path.join(SITE, "assets/studio-motion", entry.manifest), "utf8")).nodes.filter((node) => node.geometry).map((node) => node.name);
  assert.ok(names.length > 60 && names.includes("mat_printed_part_10"));
  const server = http.createServer((req, res) => {
    const file = path.join(SITE, decodeURIComponent(new URL(req.url, "http://x").pathname));
    if (!file.startsWith(SITE) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream" }); fs.createReadStream(file).pipe(res);
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const browser = await chromium.launch({ channel: "chrome", headless: true, args: ARGS });
  t.after(async () => { await browser.close(); server.close(); });
  for (const [width, height] of SIZES) {
    await t.test(`${width} px`, async () => {
      const context = await browser.newContext({ viewport: { width, height }, ...(width < 768 ? { deviceScaleFactor: 2, isMobile: true, hasTouch: true } : {}) }), page = await context.newPage();
      await page.goto(`http://127.0.0.1:${server.address().port}/case-study.html?project=steering`);
      await page.waitForFunction(() => window.__caseTour?.getState().ready && window.__caseTourRender && !window.__caseTourRender.getState().deferred, null, { timeout: 90000 });
      const start = await page.evaluate(() => { window.__caseTour.pause(); return window.__caseTour.timeline.beats.find((beat) => beat.id === "result").start; });
      const out = [];
      for (let k = 0; k <= 20; k++) {
        const at = 0.15 * k;
        await page.evaluate((x) => window.__caseTour.seekTime(x), start + at);
        await page.waitForTimeout(90);
        out.push(...await page.evaluate(([list, when]) => { const R = window.__caseTourRender, stage = document.querySelector(".tour-stage").getBoundingClientRect(), over = [...document.querySelectorAll("h1")].map((n) => n.getBoundingClientRect().bottom - stage.top), top = Math.max(0, ...over.filter((y) => y < stage.height / 2));
          return list.flatMap((name) => { const b = R.partBox(name), seen = R.partVisible(name);
            return b && seen && b.x0 >= 0 && b.x1 <= b.stage.width && b.y0 >= top && b.y1 <= b.stage.height ? [] : [`${when.toFixed(2)} s ${name} ${b ? [b.x0, b.y0, b.x1, b.y1].map(Math.round) : "none"} of ${b && [b.stage.width, b.stage.height]} (top ${Math.round(top)})${seen ? "" : " not drawn"}`]; }); }, [names, at]));
      }
      assert.deepEqual(out, []);
      await context.close();
    });
  }
  // The hand-overs of the Fabrication chapter: the finished part leaves as the next machine comes in with its bar, and the stage is never empty.
  for (const [width, height] of [[1440, 900], [390, 844]]) {
    await t.test(`machine hand-overs, ${width} px`, async () => {
      const context = await browser.newContext({ viewport: { width, height } }), page = await context.newPage();
      await page.goto(`http://127.0.0.1:${server.address().port}/case-study.html?project=steering`);
      await page.waitForFunction(() => window.__caseTour?.getState().ready && window.__caseTourRender && !window.__caseTourRender.getState().deferred, null, { timeout: 90000 });
      const starts = await page.evaluate(() => { window.__caseTour.pause(); return Object.fromEntries(window.__caseTour.timeline.beats.map((beat) => [beat.id, beat.start])); });
      const stage = await page.evaluate(() => { const r = document.querySelector(".tour-stage").getBoundingClientRect(); return { x: 0, y: r.top, width: innerWidth, height: r.height }; });
      const empty = [];
      for (const [id, from, to] of [["made-lathe-shaft", 0, 2.0], ["made-mill-shaft", 0, 1.2], ["made-lathe-cage", 0, 1.0]]) {
        await page.evaluate((x) => window.__caseTour.seekTime(x), starts[id]); await page.waitForTimeout(2500); // (its files come as it is asked for)
        for (let at = from; at <= to + 1e-9; at += 0.05) {
          await page.evaluate((x) => window.__caseTour.seekTime(x), starts[id] + at); await page.waitForTimeout(90);
          const share = await page.evaluate(async (data) => {
            const image = new Image(); await new Promise((resolve) => { image.onload = resolve; image.src = `data:image/png;base64,${data}`; });
            const c = document.createElement("canvas"); c.width = 300; c.height = Math.round(300 * image.naturalHeight / image.naturalWidth); const g = c.getContext("2d"); g.drawImage(image, 0, 0, c.width, c.height);
            const d = g.getImageData(0, 0, c.width, Math.round(c.height * 0.8)).data; let dark = 0; for (let i = 0; i < d.length; i += 4) if (Math.min(d[i], d[i + 1], d[i + 2]) < 215) dark += 1; return dark / (d.length / 4);
          }, (await page.screenshot({ clip: stage })).toString("base64"));
          if (share < 0.006) empty.push(`${id} ${at.toFixed(2)} s ${(100 * share).toFixed(2)} %`);
        }
      }
      assert.deepEqual(empty, []);
      await context.close();
    });
  }
});
