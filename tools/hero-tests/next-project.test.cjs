// polish-20261222 in Chrome: the last block of a project page (the next project's cover beside its name, one link)
// and the "Scroll to explore" hint, which speaks only before the first stage. The room tests next-project.test.mjs
// and motion-story.test.mjs check the markup and the rule without a browser.
//
//   node --test tools/hero-tests/next-project.test.cjs
//   (Playwright with Chrome: set PLAYWRIGHT_MODULE; without it the test is skipped. About half a minute.)
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const http = require("http");
const path = require("path");

const SITE = path.resolve(__dirname, "../..");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2", ".jpg": "image/jpeg", ".gz": "application/gzip", ".pdf": "application/pdf" };
let chromium = null;
try { ({ chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright")); } catch (e) { /* skipped below */ }
const SIZES = {
  1486: { viewport: { width: 1486, height: 750 }, deviceScaleFactor: 1 },
  390: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
};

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

test("the end of a project page and the start of its story", { skip: chromium ? false : "Playwright is not available (set PLAYWRIGHT_MODULE)" }, async (t) => {
  const server = await startServer();
  const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--ignore-gpu-blocklist", "--enable-gpu-rasterization"] });
  const open = async (size, url) => {
    const ctx = await browser.newContext(SIZES[size]), page = await ctx.newPage(), errors = [], requests = [];
    page.on("pageerror", (e) => errors.push(String(e))); page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    page.on("request", (r) => requests.push(new URL(r.url()).pathname));
    await page.addInitScript(() => { window.shift = 0; new PerformanceObserver((list) => { for (const e of list.getEntries()) if (!e.hadRecentInput) window.shift += e.value; }).observe({ type: "layout-shift", buffered: true }); });
    await page.goto(`${server.base}/${url}`, { waitUntil: "load" });
    return { ctx, page, errors, requests };
  };
  const toEnd = (page) => page.evaluate(() => { const box = document.querySelector(".next-section").getBoundingClientRect(); scrollTo({ top: box.top + scrollY - 130, behavior: "instant" }); });
  try {
    for (const [size, url, next] of [[1486, "case-study.html?project=ftc", "steering"], [390, "project-3d.html?project=ansysCfd", "steering"], [1486, "case-study.html?project=seat", "lineFollower"], [390, "case-study.html?project=lineFollower", "pool"], [1486, "case-study.html?project=materialTest", "aura"], [390, "case-study.html?project=telecaster", "education"], [1486, "case-study.html?project=brakeSim", "jacket"]]) {
      await t.test(`${url} at ${size}: the ${next} cover arrives late, at its drawn size, and is part of the link`, async () => {
        const { ctx, page, errors, requests } = await open(size, url);
        await page.waitForTimeout(800);
        const mine = () => requests.filter((p) => p.includes(`/${next}-wide-`));
        assert.deepEqual(mine(), [], "Not fetched with the page");
        const reserved = await page.evaluate(() => { const box = document.querySelector(".next-cover").getBoundingClientRect(); return [box.width, box.height]; });
        assert.ok(reserved[0] > 200 && Math.abs(reserved[0] / reserved[1] - 1.5) < 0.01, `Its place is held: ${reserved}`);
        const before = await page.evaluate(() => window.shift);
        await toEnd(page);
        await page.waitForFunction(() => { const img = document.querySelector(".next-cover img"); return img.complete && img.naturalWidth > 0; }, null, { timeout: 15000 });
        assert.equal(mine().length, 1, "One file");
        const s = await page.evaluate(() => {
          const img = document.querySelector(".next-cover img"), drawn = img.getBoundingClientRect(), box = document.querySelector(".next-cover").getBoundingClientRect(), bar = document.querySelector(".chapter-nav").getBoundingClientRect(), link = document.querySelector(".next-link"), contact = document.querySelector(".next-section .case-contact").getBoundingClientRect();
          return { file: Number(/-wide-(\d+)\.webp/.exec(img.currentSrc)[1]), need: drawn.width * devicePixelRatio, room: innerHeight - bar.height - document.querySelector(".site-header").offsetHeight - document.querySelector(".next-section").offsetHeight, box: [box.width, box.height], hit: document.elementFromPoint(box.left + 4, box.top + box.height / 2).closest("a") === link,
            below: contact.top >= link.getBoundingClientRect().bottom, white: getComputedStyle(document.querySelector(".next-section")).backgroundColor, overflow: document.documentElement.scrollWidth - innerWidth, shift: window.shift };
        });
        assert.ok(s.file >= s.need && s.file <= s.need * 2, `A file as wide as it is drawn, not twice it: ${JSON.stringify(s)}`);
        assert.deepEqual(s.box.map(Math.round), reserved.map(Math.round)); assert.equal(s.shift, before, "No layout shift");
        assert.ok(s.room >= 0, `The whole block fits under the header and the chapter bar: ${s.room}`);
        assert.ok(s.hit && s.below && s.overflow <= 0, JSON.stringify(s)); assert.equal(s.white, "rgba(0, 0, 0, 0)");
        await (size === 390 ? page.locator(".next-cover").tap() : page.locator(".next-cover").click());
        await page.waitForURL(`**/${url.split("?")[0]}?project=${next}`, { timeout: 15000 });
        await page.waitForSelector(".case-animation-host", { timeout: 15000 });
        assert.equal(await page.evaluate(() => scrollY), 0, "The next page opens at its top");
        assert.deepEqual(errors, []); await ctx.close();
      });
    }
    await t.test("the model in the next cover stands in the middle of its box, at the others' size", async () => {
      for (const [url, next] of [["case-study.html?project=materialTest", "aura"], ["case-study.html?project=telecaster", "education"], ["case-study.html?project=vineRobot", "brakeSim"]]) {
        const { ctx, page } = await open(1486, url); await toEnd(page);
        await page.waitForFunction(() => { const img = document.querySelector(".next-cover img"); return img.complete && img.naturalWidth > 0; }, null, { timeout: 15000 });
        await page.evaluate(() => document.querySelector(".next-cover img").decode());
        const shot = (await page.locator(".next-cover").screenshot()).toString("base64");
        const [left, right, top, bottom] = await page.evaluate(async (data) => {                 // the drawn model's box, in shares of the cover's box
          const img = new Image(); img.src = `data:image/png;base64,${data}`; await img.decode();
          const canvas = Object.assign(document.createElement("canvas"), { width: img.width, height: img.height }), c = canvas.getContext("2d"); c.drawImage(img, 0, 0);
          const d = c.getImageData(0, 0, img.width, img.height).data; let x0 = 1e9, x1 = 0, y0 = 1e9, y1 = 0;
          for (let i = 0; i < d.length; i += 4) if (Math.min(d[i], d[i + 1], d[i + 2]) < 225) { const x = i / 4 % img.width, y = Math.floor(i / 4 / img.width); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
          return [x0 / img.width, x1 / img.width, y0 / img.height, y1 / img.height];
        }, shot);
        const at = `${next}: ${[left, right, top, bottom].map((v) => v.toFixed(2))}`;
        assert.ok(Math.abs((left + right) / 2 - 0.5) < 0.04 && Math.abs((top + bottom) / 2 - 0.5) < 0.04, `centred, ${at}`);
        assert.ok(Math.max(right - left, bottom - top) > 0.6 && left > 0.02 && right < 0.98 && top > 0.02 && bottom < 0.98, `large and whole, ${at}`);
        await ctx.close();
      }
    });
    // The layout sheet (detail-layout-20261222.css) loads after case-study.css and sets these links larger on phones: together they must still hold one line.
    await t.test("the contact links hold one line from 320 px up", async () => {
      const { ctx, page } = await open(390, "case-study.html?project=ansysCfd");
      for (const width of [320, 344, 360, 390, 430, 700]) {
        await page.setViewportSize({ width, height: 844 });
        const tops = await page.evaluate(() => [...document.querySelectorAll(".next-section .case-contact a")].map((a) => Math.round(a.getBoundingClientRect().top)));
        assert.equal(tops.length, 3); assert.equal(new Set(tops).size, 1, `${width}: ${tops}`);
      }
      await ctx.close();
    });
    await t.test("a next cover that cannot load leaves the name and one plain link", async () => {
      const { ctx, page } = await open(1486, "case-study.html?project=lineFollower");
      await ctx.route(/pool-wide-/, (route) => route.abort());
      await toEnd(page); await page.waitForFunction(() => !document.querySelector(".next-cover"), null, { timeout: 15000 });
      assert.equal(await page.evaluate(() => document.querySelector(".next-link").innerText.replace(/\s+/g, " ").trim().toLowerCase()), "next case / 12 pool sniper.");
      await ctx.close();
    });
    // Off the homepage since 2026-12-24 and 2026-12-25 (owner), still open by their addresses: their pages work without a place in the list.
    await t.test("the CFD page and Smelly have no number, and their links lead to the first project and to the project list", async () => {
      for (const [size, url] of [[1486, "case-study.html?project=ansysCfd"], [390, "case-study.html?project=ansysCfd"], [1486, "project-3d.html?project=ansysCfd"], [390, "project-3d.html?project=ansysCfd"], [1486, "case-study.html?project=formlabs"], [390, "project-3d.html?project=formlabs"]]) {
        const smelly = url.endsWith("formlabs"), key = url.split("=")[1];
        const { ctx, page, errors } = await open(size, url);
        const s = await page.evaluate(() => {
          const kicker = document.querySelector(".hero-kicker"), label = kicker.querySelector("span"), box = (e) => e.getBoundingClientRect();
          return { words: kicker.innerText.replace(/\s+/g, " ").trim().toLowerCase(), indent: box(label).left - box(document.querySelector("h1")).left, title: document.title, chapters: document.querySelectorAll(".chapter").length, body: document.body.innerText,
            next: document.querySelector(".next-link").innerText.replace(/\s+/g, " ").trim().toLowerCase(), back: document.querySelector(".nav-back").getAttribute("href"), over: document.documentElement.scrollWidth - innerWidth };
        });
        assert.equal(s.words, smelly ? "formlabs hackathon / mechanical hardware" : "ansys fluent / pyfluent automation"); assert.ok(Math.abs(s.indent) < 3, `no gap where the number was: ${s.indent}`);
        assert.doesNotMatch(s.body, /case \d+ \/|undefined/i); assert.match(s.title, smelly ? /^Smelly/ : /^Agent-based CFD/); assert.ok(s.chapters >= 3);
        assert.equal(s.next, "next case / 01 mk.8 steering system."); assert.equal(s.back, "index.html#work"); assert.ok(s.over <= 0, `${url} ${size}: ${s.over}`);
        await page.click(".nav-back"); await page.waitForURL("**/index.html#work", { timeout: 15000 });
        assert.equal(await page.evaluate((k) => document.querySelectorAll(`a[href*="${k}"], #project-${k}`).length, key), 0, "nothing on the homepage leads to it");
        assert.deepEqual(errors, []); await ctx.close();
      }
      const { ctx, page } = await open(1486, "case-study.html?project=lineFollower");
      assert.match(await page.evaluate(() => document.querySelector(".hero-kicker").innerText), /case 11 \/ 15/i); await ctx.close();
    });
    for (const [size, url] of [[1486, "case-study.html?project=brakeSim&story=classic"], [390, "project-3d.html?project=aura&story=classic"], [1486, "case-study.html?project=steering&story=classic"]]) {
      await t.test(`${url} at ${size}: the hint is there before the first stage only`, async () => {
        const { ctx, page, errors } = await open(size, url);
        await page.waitForSelector(".case-motion-story.is-enhanced", { timeout: 30000 });
        const goTo = async (share) => { await page.evaluate((f) => { const s = document.querySelector(".case-motion-story"), box = s.getBoundingClientRect(), top = parseFloat(getComputedStyle(s).getPropertyValue("--story-top"));
          scrollTo({ top: box.top + scrollY - top + f * (box.height - s.querySelector(".case-motion-pin").offsetHeight), behavior: "instant" }); }, share);
          await page.waitForFunction((f) => { const d = document.querySelector(".case-motion-story").dataset; return Math.abs(d.scrollProgress - f) < 0.01 && Math.abs(d.shownProgress - f) < 0.02; }, share, { timeout: 30000 }); await page.waitForTimeout(300); };
        const opacity = () => page.evaluate(() => Number(getComputedStyle(document.querySelector(".motion-scroll-cue")).opacity));
        await goTo(0); assert.equal(await opacity(), 1, "start");
        await goTo(0.5); assert.equal(await opacity(), 0, "on the way");
        await goTo(1); assert.equal(await opacity(), 0, "over the finished model");
        await goTo(0); assert.equal(await opacity(), 1, "back at the start");
        await goTo(1); await page.reload({ waitUntil: "load" }); await page.waitForSelector(".case-motion-story.is-enhanced", { timeout: 30000 });
        await goTo(0); assert.equal(await opacity(), 1, "after a refresh");
        // A window too short for the hint's own line under the tallest covers goes without it.
        if (size === 1486) for (const [height, shown] of [[657, "none"], [700, "block"]]) { await page.setViewportSize({ width: 1366, height }); assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector(".motion-scroll-cue")).display), shown, `1366x${height}`); }
        assert.deepEqual(errors, []); await ctx.close();
      });
    }
  } finally { await browser.close(); await server.close(); }
});
