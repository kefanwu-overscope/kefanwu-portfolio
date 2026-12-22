// polish-20261222, the homepage's project list in Chrome, sizes and layout:
//  - the two big section headings really shrink with the window (their narrower sizes were written against a weaker
//    selector than the 72px one, so they never applied);
//  - up to 600px the projects are compact rows: about four a phone screen, one crop shared by the cover, the line
//    drawing and the moving frames, a 44px slider on the row's rule that the next row does not cover, no number
//    parted from its unit, nothing cut off or past the page's margins;
//  - Back from a project crossfades onto a row (its crop is not the stage's), and morphs onto a card above 600px;
//  - from three columns up the studio fills the two cells beside project 16 without changing that row.
//
//   node --test tools/hero-tests/home-rows.test.cjs
//   (Playwright with Chrome: set PLAYWRIGHT_MODULE to its folder if it is not resolvable as "playwright";
//   ROWS_TEST_PORT chooses the local server's port (default: any free port). Without Playwright it is skipped.
//   About 40 seconds.)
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
const phone = (width, height, deviceScaleFactor) => ({ viewport: { width, height }, deviceScaleFactor, isMobile: true, hasTouch: true });

function startServer() {
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (p.endsWith("/")) p += "index.html";
    const file = path.join(SITE, p);
    if (!file.startsWith(SITE) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream", "cache-control": "no-cache" });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(Number(process.env.ROWS_TEST_PORT || 0), "127.0.0.1", () => resolve({
    base: `http://127.0.0.1:${server.address().port}`, close: () => new Promise((r) => server.close(r)),
  })));
}

test("the homepage's project list at its widths", { skip: !chromium && "Playwright not found (set PLAYWRIGHT_MODULE)" }, async (t) => {
  const server = await startServer();
  const browser = await chromium.launch({ channel: process.env.HERO_TEST_CHANNEL || "chrome", headless: true, args: ARGS })
    .catch(() => chromium.launch({ headless: true, args: ARGS }));
  const open = async (opts, query = "?hero=photo&cards=static") => {
    const ctx = await browser.newContext(opts);
    const page = await ctx.newPage();
    const errors = [];
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.goto(`${server.base}/index.html${query}`, { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    await sleep(500);
    return { ctx, page, errors };
  };
  try {
    await t.test("the two section headings take their narrower sizes", async () => {
      const { ctx, page, errors } = await open({ viewport: { width: 1440, height: 900 } });
      for (const [width, px] of [[1440, 72], [1001, 72], [1000, 64], [900, 56], [768, 56], [720, 44], [390, 44], [370, 40], [320, 40]]) {
        await page.setViewportSize({ width, height: 900 });
        const got = await page.evaluate(() => [...document.querySelectorAll("#project-directory h2, #approach h2")].map((h) => {
          const s = getComputedStyle(h);
          return [s.fontSize, s.lineHeight, document.documentElement.scrollWidth <= innerWidth];
        }));
        assert.deepEqual(got, [[`${px}px`, `${px}px`, true], [`${px}px`, `${px}px`, true]], `${width} px`);
      }
      assert.deepEqual(errors, []);
      await ctx.close();
    });

    for (const [name, opts, fit] of [["320x568", phone(320, 568, 2), 2], ["360x740", phone(360, 740, 3), 3], ["390x844", phone(390, 844, 3), 4], ["430x932", phone(430, 932, 3), 4], ["600x900", phone(600, 900, 2), 4]]) {
      await t.test(`rows ${name}`, async () => {
        const { ctx, page, errors } = await open(opts);
        const rows = await page.evaluate(async () => {
          const R = (el) => el.getBoundingClientRect();
          const out = [];
          for (const card of document.querySelectorAll("#project-cards .project-card[data-project]")) {
            card.scrollIntoView({ block: "center", behavior: "instant" });
            await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
            const media = card.querySelector(".card-media"), body = card.querySelector(".project-body"), range = card.querySelector("input[type=range]");
            const c = R(card), m = R(media), s = R(range), words = R(body);
            const cover = R(media.querySelector(".card-explode-poster")), stage = R(media.querySelector(".card-explode-stage"));
            // The words, line by line: no number stands on another line than its unit, no line passes the margins.
            const parted = [];
            let right = 0;
            const walk = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
            for (let n; (n = walk.nextNode());) {
              const range = document.createRange();
              range.selectNodeContents(n);
              for (const q of range.getClientRects()) right = Math.max(right, q.right);
            }
            const sub = card.querySelector("p.project-sub");
            const text = document.createTreeWalker(sub, NodeFilter.SHOW_TEXT);
            for (let n; (n = text.nextNode());) {
              for (const hit of n.data.matchAll(/(?:under-|\$)?\d[\d.,]*(?:%|[-\s\u00a0]?(?:kg|lb|s|km\/h|ply|run|day|point|tensile|rods|real|H32)\b)/g)) {
                const range = document.createRange();
                range.setStart(n, hit.index);
                range.setEnd(n, hit.index + hit[0].length);
                if (new Set([...range.getClientRects()].filter((q) => q.width > 0.5).map((q) => Math.round(q.top))).size > 1) parted.push(hit[0]);
              }
            }
            const at = (x, y) => { const el = document.elementFromPoint(x, y); return el === range ? "slider" : el?.closest(".project-card") === card ? el.className : `other: ${el?.className}`; };
            out.push({
              key: card.dataset.project, height: c.height, top: c.top + scrollY,
              beside: words.left - m.right, square: m.width - (m.height - 22),
              crop: [cover.left - stage.left, cover.top - stage.top, cover.width - stage.width, cover.height - stage.height].map((v) => Math.abs(v)).reduce((a, b) => Math.max(a, b)),
              ratio: cover.width / cover.height, zoomed: cover.width / m.width,
              covers: cover.left <= m.left + 0.5 && cover.right >= m.right - 0.5,
              slider: [s.width - m.width, s.height, s.top + s.height / 2 - c.bottom],
              hits: [at(s.left + s.width / 2, s.top + 3), at(s.left + s.width / 2, c.bottom), at(s.left + s.width / 2, s.bottom - 3)],
              picture: at(m.left + m.width / 2, m.top + (s.top - m.top) / 2), text: at(words.left + 30, words.top + 40),
              parted, right, cut: sub.scrollHeight - sub.clientHeight,
            });
          }
          return { rows: out, margin: innerWidth - 20, over: document.documentElement.scrollWidth - innerWidth, columns: getComputedStyle(document.getElementById("project-cards")).gridTemplateColumns.split(" ").length };
        });
        assert.equal(rows.rows.length, 16);
        assert.equal(rows.columns, 1);
        assert.ok(rows.over <= 0, `no sideways overflow (${rows.over} px)`);
        for (const r of rows.rows) {
          const label = `${name} ${r.key} ${JSON.stringify(r)}`;
          assert.ok(r.beside >= 10, `the words stand beside the picture: ${label}`);
          assert.ok(Math.abs(r.square) <= 1, `the picture is square: ${label}`);
          assert.ok(r.crop < 0.1, `the cover and the moving frames share one plate: ${label}`);
          assert.ok(Math.abs(r.ratio - 640 / 427) < 0.003, `the plate keeps the frames' 640:427: ${label}`);
          assert.ok(r.covers && r.zoomed > 1.3 && r.zoomed < 2.2, `the plate is enlarged and fills the square's width: ${label}`);
          assert.ok(Math.abs(r.slider[0]) <= 1 && r.slider[1] >= 44 && Math.abs(r.slider[2]) <= 1, `a 44px slider on the row's rule: ${label}`);
          assert.deepEqual(r.hits, ["slider", "slider", "slider"], `nothing covers the slider: ${label}`);
          assert.deepEqual([r.picture, r.text], ["card-open", "card-open"], `the picture and the words open the project: ${label}`);
          assert.deepEqual(r.parted, [], `no number is parted from its unit: ${label}`);
          assert.ok(r.right <= rows.margin + 0.5, `the words stay inside the page's margin: ${label}`);
          assert.ok(r.cut <= 1, `the result is not cut off: ${label}`);
        }
        const shown = 60, usable = opts.viewport.height - shown;   // under the fixed header
        const whole = rows.rows.filter((r) => r.top + r.height - rows.rows[0].top <= usable).length;
        assert.ok(whole >= fit, `${fit} whole rows on a ${name} screen (${whole})`);
        assert.deepEqual(errors, []);
        await ctx.close();
      });
    }

    await t.test("390x844: the line drawing lies on the same plate, and a swipe that starts on a slider scrolls the page", async () => {
      const { ctx, page, errors } = await open(phone(390, 844, 3), "?hero=photo");
      await page.evaluate(() => document.getElementById("project-javelin").scrollIntoView({ block: "center", behavior: "instant" }));
      const drawn = await page.waitForFunction(() => {
        const line = document.querySelector("#project-javelin img.card-draw-lines");
        if (!line) return null;
        const a = line.getBoundingClientRect(), b = document.querySelector("#project-javelin .card-explode-poster").getBoundingClientRect();
        return { apart: Math.max(...["left", "top", "width", "height"].map((k) => Math.abs(a[k] - b[k]))) };
      }, null, { timeout: 4000, polling: 20 }).then((h) => h.jsonValue());
      assert.ok(drawn.apart < 0.1, `the drawing and the cover are registered (${drawn.apart} px)`);
      await sleep(1800);
      const cdp = await ctx.newCDPSession(page);
      const from = await page.evaluate(() => { const r = document.querySelector("#project-javelin input").getBoundingClientRect(); return { x: r.left + r.width * 0.7, y: r.top + r.height / 2, scroll: scrollY }; });
      const touch = (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 1 }] });
      await touch("touchStart", from.x, from.y);
      for (let i = 1; i <= 12; i += 1) { await sleep(16); await touch("touchMove", from.x, from.y - i * 20); }
      await touch("touchEnd");
      await sleep(900);
      const after = await page.evaluate(() => { const c = document.getElementById("project-javelin"); return { scroll: scrollY, value: c.querySelector("input").value, playing: c.classList.contains("is-explode-playing") }; });
      assert.ok(after.scroll - from.scroll > 150, `the page scrolled ${after.scroll - from.scroll} px`);
      assert.deepEqual([after.value, after.playing], ["0", false], "the card is on its cover");
      assert.deepEqual(errors, []);
      await ctx.close();
    });

    await t.test("Back from a project crossfades onto a phone row and still morphs onto a card above 600px", async () => {
      for (const [width, height, result] of [[600, 700, "crossfade"], [568, 320, "crossfade"], [640, 700, "to-card"]]) {
        const { ctx, page, errors } = await open({ viewport: { width, height } }, "?hero=photo");
        await page.evaluate(() => document.querySelector("#project-scanner .card-media").scrollIntoView({ block: "center", behavior: "instant" }));
        await sleep(300);
        await page.evaluate(() => document.querySelector("#project-scanner .card-open").click());
        await page.waitForURL(/case-study/);
        await page.waitForFunction(() => window.__vt?.enabled && document.querySelector(".case-animation-host[data-project] > .card-media"));
        await sleep(600);
        await page.evaluate(() => document.querySelector(".case-animation-host > .card-media").scrollIntoView({ block: "center", behavior: "instant" }));
        await sleep(300);
        await page.goBack({ waitUntil: "load" });
        const got = await page.waitForFunction(() => window.__vt?.reveal?.finishedAt && window.__vt.reveal.result).then((h) => h.jsonValue());
        assert.equal(got, result, `${width}x${height}`);
        assert.deepEqual(errors, []);
        await ctx.close();
      }
    });

    await t.test("the studio beside project 16 at three columns, its own section below that", async () => {
      const { ctx, page, errors } = await open({ viewport: { width: 1440, height: 900 } });
      for (const width of [1001, 1024, 1280, 1440, 1486, 2000, 1000, 768, 390]) {
        await page.setViewportSize({ width, height: 900 });
        await sleep(120);
        const g = await page.evaluate(() => {
          const R = (el) => { const b = el.getBoundingClientRect(); return { left: b.left, right: b.right, top: b.top, bottom: b.bottom, height: b.height }; };
          const tile = document.querySelector(".studio-tile"), last = document.getElementById("project-ftc"), grid = document.getElementById("project-cards");
          const heads = [...document.querySelectorAll("h2")].filter((h) => h.offsetParent && /Step inside/.test(h.textContent)).map((h) => h.id);
          const o = { heads, tile: R(tile), last: R(last), grid: R(grid), section: R(document.getElementById("studio")).height, sub: R(last.querySelector("p.project-sub")), cta: R(tile.querySelector(".studio-entry-cta")) };
          tile.style.display = "none";
          o.alone = R(last).height;
          tile.style.display = "";
          return o;
        });
        if (width >= 1001) {
          assert.deepEqual(g.heads, ["studio-tile-title"], `${width}: one studio heading`);
          assert.equal(g.section, 0, `${width}: the separate section is gone`);
          assert.ok(Math.abs(g.tile.top - g.last.top) < 1 && Math.abs(g.tile.bottom - g.last.bottom) < 1, `${width}: on project 16's row ${JSON.stringify(g)}`);
          assert.ok(g.tile.left > g.last.right && Math.abs(g.tile.right - g.grid.right) < 1, `${width}: the two cells beside it`);
          assert.ok(Math.abs(g.last.height - g.alone) < 1, `${width}: it does not stretch the row (${g.alone} -> ${g.last.height})`);
          assert.ok(g.cta.bottom <= g.last.bottom - 40 && g.cta.height >= 44, `${width}: its button ends with the card's words`);
        } else {
          assert.deepEqual(g.heads, ["studio-entry-title"], `${width}: one studio heading`);
          assert.ok(g.section > 200 && g.tile.height === 0, `${width}: the section stays`);
        }
      }
      // Keyboard: after project 16 comes the studio, then the page goes on.
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.focus("#project-ftc .card-open");
      const stops = [];
      for (let i = 0; i < 3; i += 1) { await page.keyboard.press("Tab"); stops.push(await page.evaluate(() => document.activeElement.className || document.activeElement.tagName)); }
      assert.ok(stops.includes("studio-tile"), `the studio follows project 16 (${stops})`);
      assert.deepEqual(errors, []);
      await ctx.close();
    });
  } finally {
    await browser.close();
    await server.close();
  }
});
