// The project pages' header and layout sheet in Chrome:
// - on a wide window the header is the homepage's (height, rule, mark and name at the same height and size), on
//   this page's own column: the mark over the titles' left edge, Resume over the figures' right edge;
//   a phone keeps its one 57 px row and 44 px targets;
// - a small laptop's chapter bar shows its last chapter, and a gallery of one picture is no small tile;
// - the sticky chapter bar sits directly under it, the scroll story pins directly under it, and a chapter
//   link lands its section below both;
// - a tour's first screen stays where it was under the 77 px header (stage top, and the stage ends at the fold);
// - detail-layout-20261222.css matches nothing inside a first screen or the scroll story, on any project.
//
//   node --test tools/hero-tests/detail-header-layout.test.cjs
//   (Playwright with Chrome: set PLAYWRIGHT_MODULE; without it the test is skipped. About a minute.)
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const http = require("http");
const path = require("path");

const SITE = path.resolve(__dirname, "../..");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2", ".jpg": "image/jpeg", ".gz": "application/gzip", ".pdf": "application/pdf" };
const ARGS = ["--ignore-gpu-blocklist", "--enable-gpu-rasterization", "--use-angle=d3d11"];
const SHEET = "detail-layout-20261222.css";
let chromium = null;
try { ({ chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright")); } catch (e) { /* skipped below */ }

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

// The header as drawn: its box and rule, the mark, and where the name's letters start.
const header = (page) => page.evaluate(async () => {
  await document.fonts.ready;
  const box = (r) => [r.left, r.top, r.width, r.height].map((v) => Math.round(v * 10) / 10);
  const bar = document.querySelector(".site-header"), mark = bar.querySelector(".brand-mark"), s = getComputedStyle(mark), b = getComputedStyle(bar);
  const words = document.createTreeWalker(mark.parentElement, NodeFilter.SHOW_TEXT); let name = null;
  for (let n = words.nextNode(); n; n = words.nextNode()) if (n.textContent.trim() === "Kefan Wu") { const r = document.createRange(); r.selectNodeContents(n); const q = getComputedStyle(n.parentElement); name = [...box(r.getBoundingClientRect()), q.fontSize, q.fontWeight, q.color]; }
  // The page's own column, and what stands on its two edges (a tour's first screen runs the window's width, title included).
  const column = document.querySelector(".chapter-nav-inner")?.getBoundingClientRect(), title = !document.querySelector(".case-tour-first") && document.querySelector(".case-hero h1"), last = [...bar.querySelectorAll(".nav-links a")].filter((a) => a.getClientRects().length).at(-1);
  const edges = column && { column: [column.left, column.right], header: [mark.getBoundingClientRect().left, last.getBoundingClientRect().right], title: title ? title.getBoundingClientRect().left : column.left };
  return { edges, height: bar.getBoundingClientRect().height, rule: b.borderBottomColor, ground: b.backgroundColor, mark: box(mark.getBoundingClientRect()), ink: s.backgroundColor, letters: [s.fontSize, s.fontWeight, s.letterSpacing, s.color, s.borderRadius], name };
});

test("project pages: the homepage's header, and the layout sheet below the model", { skip: chromium ? false : "Playwright is not available (set PLAYWRIGHT_MODULE)" }, async (t) => {
  const server = await startServer();
  const browser = await chromium.launch({ channel: "chrome", headless: true, args: ARGS });
  const open = async (viewport, url, options = {}) => {
    const ctx = await browser.newContext({ viewport, reducedMotion: "reduce", ...options });
    const page = await ctx.newPage();
    await page.route(/assets\/exploded\/|\.glb|\/models\//, (r) => r.abort());       // the layout does not need the models
    await page.goto(`${server.base}/${url}`, { waitUntil: "load" });
    if (/project=/.test(url)) await page.waitForSelector(".chapter-nav");
    return { ctx, page };
  };
  try {
    for (const [width, height] of [[768, 1024], [1024, 768], [1101, 800], [1440, 900], [2000, 1000]]) {
      await t.test(`the header is the homepage's, on the page's column, at ${width}`, async () => {
        const seen = [];
        for (const url of ["index.html", "case-study.html?project=aura", "project-3d.html?project=steering"]) {
          const { ctx, page } = await open({ width, height }, url); seen.push(await header(page)); await ctx.close();
        }
        assert.equal(seen[0].height, 72);
        const drawn = ({ edges, mark, name, ...rest }) => ({ ...rest, mark: mark.slice(1), name: name.slice(1), gap: Math.round(name[0] - mark[0]) });   // all but where the row starts
        for (const { edges, ...page } of seen.slice(1)) {
          assert.deepEqual(drawn(page), drawn(seen[0]));
          assert.ok(Math.abs(edges.header[0] - edges.column[0]) < 0.6 && Math.abs(edges.header[1] - edges.column[1]) < 0.6 && Math.abs(edges.title - edges.column[0]) < 0.6, `on the page's column: ${JSON.stringify(edges)}`);
        }
      });
    }
    await t.test("a phone keeps its one row and its targets", async () => {
      const { ctx, page } = await open({ width: 390, height: 844 }, "case-study.html?project=aura", { deviceScaleFactor: 3, isMobile: true, hasTouch: true });
      const at = await page.evaluate(() => Object.fromEntries([".site-header", ".wordmark", ".nav-back", ".nav-links a:not([hidden])"].map((s) => { const r = document.querySelector(s).getBoundingClientRect(); return [s, [r.top, r.width, r.height].map((v) => Math.round(v * 10) / 10)]; })));
      assert.equal(at[".site-header"][2], 57);
      for (const s of [".wordmark", ".nav-back", ".nav-links a:not([hidden])"]) assert.ok(at[s][2] >= 44 && at[s][0] >= 0 && at[s][0] + at[s][2] <= 57, `${s} ${at[s]}`);
      await ctx.close();
    });
    for (const [width, height] of [[1440, 900], [390, 844]]) {
      await t.test(`the chapter bar, the story and a chapter link follow the header at ${width}`, async () => {
        const { ctx, page } = await open({ width, height }, "case-study.html?project=aura", { reducedMotion: "no-preference" });
        const at = await page.evaluate(async () => {
          document.documentElement.style.scrollBehavior = "auto";
          const box = (s) => document.querySelector(s).getBoundingClientRect(), frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
          const story = document.querySelector(".case-motion-story"); await frame();
          scrollTo(0, story.getBoundingClientRect().top + scrollY + 400); await frame();
          const pinned = box(".case-motion-pin").top - box(".site-header").bottom, pin = box(".case-motion-pin").height;
          document.querySelector('.chapter-nav a[href="#decisions"]').click(); await frame();
          return { pinned, pin, header: box(".site-header").height, bar: box(".chapter-nav").top - box(".site-header").bottom, gap: box("#decisions").top - box(".chapter-nav").bottom };
        });
        assert.ok(Math.abs(at.pinned) < 0.6, `the stage pins under the header: ${at.pinned}`);
        assert.ok(Math.abs(at.pin - (height - at.header)) < 0.6, `the stage fills the window under it: ${at.pin}`);
        assert.ok(Math.abs(at.bar) < 0.6, `the chapter bar sticks under it: ${at.bar}`);
        assert.ok(at.gap > 8 && at.gap < 14, `the section lands below both: ${at.gap}`);
        await ctx.close();
      });
    }
    await t.test("at 1024 the chapter bar shows its last chapter; one picture in a gallery is no small tile", async () => {
      const { ctx, page } = await open({ width: 1024, height: 768 }, "case-study.html?project=aura");
      const bar = () => page.evaluate(() => { const box = document.querySelector(".chapter-nav-inner"), last = [...box.querySelectorAll("a")].at(-1).getBoundingClientRect(); return box.getBoundingClientRect().right - last.left - last.width; });
      assert.ok(await bar() > -1, `aura: ${await bar()}`);
      await page.goto(`${server.base}/case-study.html?project=ansysCfd`, { waitUntil: "load" }); await page.waitForSelector(".chapter-nav");
      assert.ok(await bar() > -48, `ansysCfd, one of the longest: more than half of the last word: ${await bar()}`);
      await page.setViewportSize({ width: 1440, height: 900 });
      const one = await page.evaluate(() => ({ count: document.querySelectorAll(".gallery-item").length, width: document.querySelector(".gallery-item").getBoundingClientRect().width, column: document.querySelector(".gallery-grid").getBoundingClientRect().width }));
      assert.equal(one.count, 1); assert.ok(one.width > one.column * 0.6 && one.width <= one.column, JSON.stringify(one));
      await ctx.close();
    });
    await t.test("a tour's first screen keeps its place and ends at the fold", async () => {
      // Stage tops under the 77 px header (commit 1228ed4a), the facts at the fold.
      for (const [key, width, height, stage] of [["steering", 1440, 900, 202.5], ["steering", 1486, 750, 198.8], ["vineRobot", 1440, 900, 202.5], ["steering", 390, 844, 158.2]]) {
        const { ctx, page } = await open({ width, height }, `case-study.html?project=${key}`);
        const at = await page.evaluate(async () => { await document.fonts.ready; await new Promise((r) => setTimeout(r, 300)); return { stage: document.querySelector(".tour-stage").getBoundingClientRect().top, facts: document.querySelector(".case-tour-facts").getBoundingClientRect().top }; });
        assert.ok(Math.abs(at.stage - stage) < 0.6, `${key} ${width}: stage at ${at.stage}, was ${stage}`);
        assert.ok(Math.abs(at.facts - height) < 1, `${key} ${width}: facts at ${at.facts}`);
        await ctx.close();
      }
    });
    await t.test("the layout sheet reaches no first screen and no story, and nothing overflows", async () => {
      const { ctx, page } = await open({ width: 1024, height: 768 }, "index.html");
      const keys = await page.evaluate(() => [...new Set([...document.querySelectorAll('a[href*="case-study.html?project="]')].map((a) => new URL(a.href).searchParams.get("project")))]);
      await ctx.close();
      assert.equal(keys.length, 16);
      for (const query of [...keys, "steering&story=classic"]) for (const width of [1024, 390]) {
        const opened = await open({ width, height: 844 }, `case-study.html?project=${query}`);
        const found = await opened.page.evaluate((file) => {
          const sheet = [...document.styleSheets].find((s) => s.href && s.href.includes(file)), last = [...document.styleSheets].filter((s) => s.href).at(-1);
          const rules = [], walk = (list) => { for (const rule of list) rule.cssRules && !rule.selectorText ? walk(rule.cssRules) : rules.push(rule); };
          walk(sheet.cssRules);
          const inside = []; let matched = 0;
          for (const rule of rules) for (const node of document.querySelectorAll(rule.selectorText)) { matched++; if (node.closest(".case-hero, .case-tour-first, .case-motion-story, .site-header")) inside.push(`${rule.selectorText} -> ${node.className || node.tagName}`); }
          return { last: last === sheet, rules: rules.length, matched, inside, overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth };
        }, SHEET);
        assert.deepEqual(found.inside, [], `${query} ${width}`);
        assert.ok(found.last && found.rules > 40 && found.matched > 100, `${query} ${width}: ${JSON.stringify(found)}`);
        assert.ok(found.overflow <= 0, `${query} ${width}: ${found.overflow}px sideways`);
        await opened.ctx.close();
      }
    });
  } finally { await browser.close(); await server.close(); }
});
