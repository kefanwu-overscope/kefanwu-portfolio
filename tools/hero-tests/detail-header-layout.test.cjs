// The project pages' header and layout sheet in Chrome:
// - on a wide window the header is the homepage's (height, rule, mark and name in the same place and size: the
//   page margins are the homepage's too since guides-20261222), and it stands on this page's own column: the mark
//   over the titles' left edge, Resume over the figures' right edge; a phone keeps one 60 px row and 44 px targets;
// - every small label is drawn alike, a link's line runs under its words, and a result's figure starts its sentence;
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
          // The same page margin. Past the 1440px column the homepage centres on the window, these pages on the window less its scrollbar.
          assert.ok(Math.abs(page.mark[0] - seen[0].mark[0]) <= (width > 1568 ? 3 : 0), `margin ${page.mark[0]}, the homepage's ${seen[0].mark[0]}`);
          assert.ok(Math.abs(edges.header[0] - edges.column[0]) < 0.6 && Math.abs(edges.header[1] - edges.column[1]) < 0.6 && Math.abs(edges.title - edges.column[0]) < 0.6, `on the page's column: ${JSON.stringify(edges)}`);
        }
      });
    }
    await t.test("a phone keeps its one row and its targets", async () => {
      const { ctx, page } = await open({ width: 390, height: 844 }, "case-study.html?project=aura", { deviceScaleFactor: 3, isMobile: true, hasTouch: true });
      const at = await page.evaluate(() => Object.fromEntries([".site-header", ".wordmark", ".nav-back", ".nav-links a:not([hidden])"].map((s) => { const r = document.querySelector(s).getBoundingClientRect(); return [s, [r.top, r.width, r.height].map((v) => Math.round(v * 10) / 10)]; })));
      assert.equal(at[".site-header"][2], 60);
      for (const s of [".wordmark", ".nav-back", ".nav-links a:not([hidden])"]) assert.ok(at[s][2] >= 44 && at[s][0] >= 0 && at[s][0] + at[s][2] <= 60, `${s} ${at[s]}`);
      await ctx.close();
    });
    for (const [width, height] of [[1440, 900], [390, 844]]) {
      await t.test(`the chapter bar, the story and a chapter link follow the header at ${width}`, async () => {
        const { ctx, page } = await open({ width, height }, "case-study.html?project=aura&story=classic", { reducedMotion: "no-preference" });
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
    await t.test("the story's own row and controls stand on the page's column, also past its 1440px", async () => {
      for (const [width, height] of [[2000, 1000], [1600, 900], [1486, 750], [1024, 768], [390, 844]]) for (const url of ["case-study.html?project=scanner&story=classic", "project-3d.html?project=ansysCfd"]) {
        const { ctx, page } = await open({ width, height }, url); await page.waitForSelector(".motion-story-footer", { state: "attached" });
        const at = await page.evaluate(() => { const box = (s) => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left, r.right]; }; return { page: box(".case-summary"), head: box(".motion-story-heading"), foot: box(".motion-story-footer"), over: document.documentElement.scrollWidth - document.documentElement.clientWidth }; });
        for (const part of ["head", "foot"]) assert.ok(at[part].every((x, i) => Math.abs(x - at.page[i]) < 0.6), `${url} ${width}: ${JSON.stringify(at)}`);
        assert.ok(at.over <= 0, `${url} ${width}`); await ctx.close();
      }
    });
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
      // Stage tops under the 77 px header (commit 1228ed4a), the facts at the fold. The phone's moved 6.7 px on 2026-12-22,
      // with the 60 px header (57 before) and the two label lines at 20 px (18 before); its fold did not.
      for (const [key, width, height, stage] of [["steering", 1440, 900, 202.5], ["steering", 1486, 750, 198.8], ["vineRobot", 1440, 900, 202.5], ["steering", 390, 844, 164.9]]) {
        const { ctx, page } = await open({ width, height }, `case-study.html?project=${key}`);
        const at = await page.evaluate(async () => { await document.fonts.ready; await new Promise((r) => setTimeout(r, 300)); return { stage: document.querySelector(".tour-stage").getBoundingClientRect().top, facts: document.querySelector(".case-tour-facts").getBoundingClientRect().top }; });
        assert.ok(Math.abs(at.stage - stage) < 0.6, `${key} ${width}: stage at ${at.stage}, was ${stage}`);
        assert.ok(Math.abs(at.facts - height) < 1, `${key} ${width}: facts at ${at.facts}`);
        await ctx.close();
      }
    });
    for (const [width, height] of [[1440, 900], [390, 844]]) {
      await t.test(`labels, links and result figures at ${width}`, async () => {
        for (const key of ["brakeSim", "steering", "javelin"]) {
          const { ctx, page } = await open({ width, height }, `case-study.html?project=${key}`);
          const seen = await page.evaluate(async () => {
            await document.fonts.ready; document.querySelectorAll("details").forEach((d) => { d.open = true; });
            const shown = (e) => e.getClientRects().length && e.textContent.trim(), css = (e) => getComputedStyle(e);
            const LABELS = ".eyebrow:not(.motion-step-count), .case-summary dt, .verification-table thead th, .verification-cell-label, .evidence-type, .evidence-basis, .source-spec dt, .documented-specs dt, .bom-table thead th";
            const looks = {}; for (const e of document.querySelectorAll(LABELS)) if (shown(e) && !e.closest(".tour-caption")) { const c = css(e); (looks[[c.fontWeight, c.fontSize, c.lineHeight, c.fontFamily.split(",")[0], c.letterSpacing, c.textTransform, c.color].join(" ")] ||= new Set()).add(e.className || e.tagName); }
            const blue = [...document.querySelectorAll(".mono, .eyebrow, .evidence-type, .evidence-basis, dt")].filter((e) => shown(e) && css(e).color === css(document.querySelector(".reading-primary")).color).map((e) => e.className);
            const links = [...document.querySelectorAll(".case-reading-actions a, .chapter-detail-link, .case-contact a, .text-link, .motion-skip, .gallery-browse")].filter(shown).map((a) => { const w = a.querySelector(".link-text"), r = a.getBoundingClientRect(); return { line: css(w).textDecorationLine, under: css(a).borderBottomWidth, tall: r.height, words: w.getBoundingClientRect().width < r.width + 0.5 }; });
            const figure = document.querySelector(".result-figure"), words = figure && document.createRange(); if (words) words.selectNodeContents(figure.nextSibling);
            const row = figure && { size: css(figure).fontSize, below: words.getBoundingClientRect().top >= figure.getBoundingClientRect().bottom - 8, text: figure.parentElement.textContent };
            return { looks: Object.fromEntries(Object.entries(looks).map(([k, v]) => [k, [...v]])), blue, links, row, stored: window.caseStudyData[document.body.dataset.project].summary[1] };
          });
          assert.deepEqual(Object.keys(seen.looks).sort(), ["500 15px 20px Inter normal none rgb(17, 19, 21)", "500 15px 20px Inter normal none rgb(75, 83, 91)"], `${key}: label grey, and ink for the kind of evidence: ${JSON.stringify(seen.looks)}`);
          assert.deepEqual(seen.blue, [], `${key}: blue is for links`);
          assert.ok(seen.links.length > 5 && seen.links.every((l) => l.line === "underline" && l.under === "0px" && l.tall >= 44 && l.words), `${key}: ${JSON.stringify(seen.links)}`);
          if (key === "javelin") assert.equal(seen.row, null);
          else assert.deepEqual(seen.row, { size: width > 700 ? "48px" : "40px", below: true, text: seen.stored[1] }, key);
          await ctx.close();
        }
      });
    }
    await t.test("in the three facts no number leaves its unit, no line starts on a dash and the last word is not alone", async () => {
      const KEYS = ["steering", "vineRobot", "brakeSim", "jacket", "scanner", "javelin", "materialTest", "aura", "carbonSeat", "seat", "lineFollower", "pool", "telecaster", "education", "ftc", "formlabs", "ansysCfd"];
      const { ctx, page } = await open({ width: 320, height: 844 }, "index.html");
      for (const key of KEYS) {
        await page.goto(`${server.base}/case-study.html?project=${key}`); await page.waitForSelector(".case-summary");
        for (const width of [320, 360, 390, 701, 768, 1024, 1280, 1366, 1486, 2000]) {
          await page.setViewportSize({ width, height: 844 });
          const seen = await page.evaluate(async () => {
            await document.fonts.ready;
            const facts = document.querySelector(".case-summary"), box = facts.getBoundingClientRect();
            const cut = [...facts.querySelectorAll(".nowrap, .result-figure")].filter((e) => e.getClientRects().length !== 1 || e.getBoundingClientRect().right > box.right + 0.5).map((e) => e.textContent);
            // Each fact's words, line by line.
            const lines = [...facts.querySelectorAll("dd")].map((dd) => {
              const walker = document.createTreeWalker(dd, NodeFilter.SHOW_TEXT), lines = []; let bottom;
              for (let node; (node = walker.nextNode());) for (const m of node.data.matchAll(/\S+/g)) {
                const r = document.createRange(); r.setStart(node, m.index); r.setEnd(node, m.index + m[0].length); const b = r.getBoundingClientRect().bottom;
                if (bottom === undefined || Math.abs(b - bottom) > 4) lines.push([]); lines.at(-1).push(m[0]); bottom = b;
              }
              return lines.map((words) => words.join(" "));
            });
            return { cut, lines };
          });
          assert.deepEqual(seen.cut, [], `${key} ${width}`);
          for (const fact of seen.lines) {
            assert.doesNotMatch(fact.at(-1), /^[\d.,]+ ?\S{0,3}$/, `${key} ${width}: a value alone on the last line`);
            assert.ok(!fact.some((line) => line.startsWith("—")), `${key} ${width}: ${fact.join(" / ")}`);
            // (Two last words longer than the narrowest column may part: "student/parent/educator research.")
            const two = fact.join(" ").split(" ").slice(-2).join(" ");
            if (two.length <= 20) assert.ok(fact.at(-1).endsWith(two), `${key} ${width}: ${fact.join(" / ")}`);
          }
        }
      }
      await ctx.close();
    });
    await t.test("the layout sheet reaches no first screen and no story, and nothing overflows", async () => {
      const { ctx, page } = await open({ width: 1024, height: 768 }, "index.html");
      const keys = await page.evaluate(() => [...new Set([...document.querySelectorAll('a[href*="case-study.html?project="]')].map((a) => new URL(a.href).searchParams.get("project")))]);
      await ctx.close();
      assert.equal(keys.length, 15);
      keys.push("formlabs", "ansysCfd"); // their pages have no card since 2026-12-25 and 2026-12-24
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
        // (over 100 matches until guides-20261222, when the small labels' sizes left this sheet for case-study.css's one rule)
        assert.ok(found.last && found.rules > 40 && found.matched > 90, `${query} ${width}: ${JSON.stringify(found)}`);
        assert.ok(found.overflow <= 0, `${query} ${width}: ${found.overflow}px sideways`);
        await opened.ctx.close();
      }
    });
  } finally { await browser.close(); await server.close(); }
});
