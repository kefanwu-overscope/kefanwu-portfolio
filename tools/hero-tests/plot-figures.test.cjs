// guides-20261222 in Chrome: plots beside their text on desktop, the thermal plot that slides on phones (real touch
// events), and the resume reader's bar on phones. The room test plot-figures.test.mjs checks the rules without a browser.
//
//   node --test tools/hero-tests/plot-figures.test.cjs
//   (Playwright with Chrome: set PLAYWRIGHT_MODULE; without it the test is skipped. About two minutes.)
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
const phone = (width, height = 844) => ({ viewport: { width, height }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
const desktop = (width, height) => ({ viewport: { width, height }, deviceScaleFactor: 1 });
// The reader as the studio builds it, without the room behind it.
const READER = `<!doctype html><meta name="viewport" content="width=device-width"><link rel="icon" href="data:,"><link rel="stylesheet" href="/experience.css"><body><div class="exp-sheet is-expanded" id="exp-paper"></div>
<script type="module">import { resumeHTML } from "/experience-resume.js"; document.documentElement.classList.add("exp-paper-active", "exp-paper-open"); document.getElementById("exp-paper").innerHTML = resumeHTML(); await document.fonts.ready; window.ready = true;</script>`;

function startServer() {
  const server = http.createServer((req, res) => {
    const p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (p === "/reader-only") { res.writeHead(200, { "content-type": TYPES[".html"] }); res.end(READER); return; }
    const file = path.join(SITE, p);
    if (!file.startsWith(SITE) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream", "cache-control": "no-cache" });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve({
    base: `http://127.0.0.1:${server.address().port}`, close: () => new Promise((r) => server.close(r)) })));
}

test("plots beside their text, plots that slide, and the resume bar", { skip: chromium ? false : "Playwright is not available (set PLAYWRIGHT_MODULE)" }, async (t) => {
  const server = await startServer();
  const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--ignore-gpu-blocklist", "--enable-gpu-rasterization"] });
  const open = async (context, url) => {
    const ctx = await browser.newContext(context), page = await ctx.newPage(), errors = [];
    page.on("pageerror", (e) => errors.push(String(e))); page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    await page.goto(`${server.base}/${url}`, { waitUntil: "load" });
    return { ctx, page, errors };
  };
  const wide = () => ({ over: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    chapters: [...document.querySelectorAll(".chapter-wide, .chapter-equation")].map((section) => {
      const box = (selector) => { const { left, top, right, bottom, width } = section.querySelector(selector).getBoundingClientRect(); return { left, top, right, bottom, width }; };
      return { id: section.id, beside: section.classList.contains("chapter-beside"), copy: box(".chapter-copy"), img: box(".chapter-figure img"), plus: box(".image-affordance"), button: section.querySelector(".image-affordance").tagName === "BUTTON", caption: box("figcaption"), note: box(".evidence-type"), page: section.getBoundingClientRect().right };
    }) });
  try {
    await t.test("desktop: a plot stands beside its text, with its \"+\" on the caption's line; brake figures use the normal chapter breakpoint", async () => {
      for (const key of ["scanner", "materialTest", "ansysCfd", "education", "brakeSim", "jacket"]) {
        const { ctx, page, errors } = await open(desktop(1440, 900), `case-study.html?project=${key}&arrival=off&draw=off`);
        for (const [width, height] of [[1440, 900], [1366, 657], [1280, 800], [1279, 800], [1024, 768]]) {
          await page.setViewportSize({ width, height });
          const { over, chapters } = await page.evaluate(wide); assert.ok(over <= 0, `${key} ${width}: ${over}`);
          for (const c of chapters) {
            const at = `${key}/${c.id} ${width}: ${JSON.stringify(c)}`;
            if (key === 'brakeSim' && c.id === 'hardware') assert.ok(!c.beside && Math.abs(c.img.width - (c.page - c.copy.left - 32)) < 1, `full-width thermal plot: ${at}`);
            if (c.beside && width >= (key === "brakeSim" ? 1001 : 1280)) {
              assert.ok(Math.abs(c.img.top - c.copy.top) < 1 && c.img.left - c.copy.right >= 40, `tops level, clear of the text, ${at}`);
              assert.ok(c.img.right <= c.page + 1 && c.img.bottom - c.img.top <= height * 0.68 + 1, `inside the column and the window, ${at}`);
              assert.ok(c.button && c.plus.top > c.img.bottom && Math.abs(c.plus.right - c.img.right) < 1 && Math.abs((c.plus.top + c.plus.bottom) / 2 - (c.note.top + Math.min(18.15, c.note.bottom - c.note.top) / 2)) < 2, `"+" off the plot, ${at}`);
            } else assert.ok(c.img.top > c.copy.bottom && c.plus.bottom < c.caption.top, `stacked, ${at}`);
          }
        }
        if (key === "materialTest") { // the "+" is the button, the plot passes its clicks on, and closing returns to the button
          await page.setViewportSize({ width: 1440, height: 900 });
          const plus = page.locator("#direction button.image-affordance"), opened = () => page.evaluate(() => [document.getElementById("case-lightbox").open, document.activeElement === document.querySelector("#direction .image-affordance")]);
          assert.equal(await plus.evaluate((e) => getComputedStyle(e).cursor), "zoom-in");
          for (const open of [() => plus.click(), () => page.locator("#direction .chapter-figure img").click(), () => page.keyboard.press("Enter")]) {
            await open(); assert.equal((await opened())[0], true); await page.keyboard.press("Escape"); await page.waitForTimeout(200); assert.deepEqual(await opened(), [false, true]);
          }
        }
        assert.deepEqual(errors, []); await ctx.close();
      }
    });

    const strip = (id) => { const s = document.querySelector(`#${id} .plot-strip`); return { left: s.scrollLeft, max: s.scrollWidth - s.clientWidth, top: scrollY, x: scrollX, open: document.getElementById("case-lightbox").open, over: document.documentElement.scrollWidth - document.documentElement.clientWidth }; };
    for (const [page3d, size] of [[false, 390], [true, 390], [false, 430]]) await t.test(`${size} px, touch, ${page3d ? "3D" : "main"} page: a slide moves the plot, an up or down swipe moves the page, a tap opens the viewer`, async () => {
      const { ctx, page, errors } = await open(phone(size), `${page3d ? "project-3d" : "case-study"}.html?project=brakeSim&arrival=off&draw=off`);
      const cdp = await ctx.newCDPSession(page);
      const touch = (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 1 }] });
      const swipe = async (x, y, dx = 0, dy = 0) => { await touch("touchStart", x, y); for (let i = 1; i <= 12; i++) { await page.waitForTimeout(20); if (dx || dy) await touch("touchMove", x + dx * i / 12, y + dy * i / 12); } await touch("touchEnd"); await page.waitForTimeout(900); };
      await page.locator("#validation .chapter-figure img").tap();
      assert.match(await page.locator("#lightbox-original").getAttribute("href"), /fatigue-damage/);
      await page.locator("#lightbox-close").tap();
      {
        const id = "hardware";
        const state = () => page.evaluate(strip, id);
        const show = async () => { await page.evaluate((id) => scrollBy({ top: document.querySelector(`#${id} .plot-strip`).getBoundingClientRect().top - 200, behavior: "instant" }), id); await page.waitForTimeout(500); return state(); };
        // The plot stays where each slide left it. The page never moves it by script; a script that did, after a slide by
        // hand, would sometimes cost the next swipe in this emulation (a turn of the phone or the arrow keys do not).
        let was = await show(); assert.equal(was.left, 0, "At rest the plot shows its left end");
        assert.ok(was.max > 280, String(was.max));
        await swipe(220, 400, 0, -200); assert.ok((await state()).top > was.top + 120, "At rest, up"); was = await show();
        await swipe(330, 400, -200, 0); let now = await state();
        assert.ok((now.left > 120) && now.top === was.top && !now.open, `sideways: ${JSON.stringify([was, now])}`);
        await swipe(330, 400, -170, -60); now = await state();
        assert.ok((now.left > was.left + 250) && now.top === was.top && !now.open, `across and a little up: ${JSON.stringify([was, now])}`);
        for (const [name, dx, dy, sign] of [["up", 0, -200, 1], ["down", 0, 200, -1], ["up and a little across", -60, -190, 1]]) {
          was = await show(); await swipe(220, 400, dx, dy); now = await state();
          assert.ok((now.top - was.top) * sign > 120 && now.left === was.left && !now.open, `${name}: ${JSON.stringify([was, now])}`);
        }
        assert.equal(now.x, 0); assert.ok(now.over <= 0, "The page itself does not slide");
        await show(); await swipe(200, 400); assert.equal((await state()).open, true, "A tap on the plot opens it");
        await page.waitForFunction(() => document.querySelector(".lightbox-stage").dataset.pan === "true", null, { timeout: 10000 });
        assert.deepEqual(await page.evaluate(() => ["role", "tabindex", "aria-label"].map((name) => document.querySelector(".lightbox-stage").getAttribute(name))), ["region", "0", "Enlarged image. Scroll sideways to pan."], "The viewer still pans there");
        await page.locator("#lightbox-close").tap(); await page.waitForTimeout(300);
        assert.equal(await page.evaluate((id) => document.activeElement === document.querySelector(`#${id} button.image-affordance`), id), true, "Closing returns to the button");
        await show(); const plus = await page.evaluate((id) => { const { left, top, width, height } = document.querySelector(`#${id} .image-affordance`).getBoundingClientRect(); return [left + width / 2, top + height / 2]; }, id);
        await swipe(plus[0] - 20, plus[1] + 20); assert.equal((await state()).open, true, "20 px off its middle the \"+\" still takes the tap");
        assert.match(await page.locator("#lightbox-original").getAttribute("href"), /slide32-image3/);
        await page.locator("#lightbox-close").tap(); await page.waitForTimeout(300);
      }
      assert.deepEqual(errors, []); await ctx.close();
    });

    await t.test("every upright width: the graphs pan; the whole damage map and scale fit without a slide", async () => {
      const { ctx, page } = await open(phone(320, 900), "case-study.html?project=brakeSim&arrival=off&draw=off");
      // From the pictures themselves, across the middle of each: where the white between its two parts starts and ends, and the map's colour bar.
      const [graphs, map] = await page.evaluate(() => Promise.all(["hardware", "validation"].map(async (id) => {
        const img = document.querySelector(`#${id} .chapter-figure img`); img.loading = "eager"; await img.decode();
        const c = Object.assign(document.createElement("canvas"), { width: img.naturalWidth, height: img.naturalHeight }), g = c.getContext("2d"); g.drawImage(img, 0, 0);
        const { data } = g.getImageData(0, 0, c.width, c.height), any = (x, test) => { for (let y = Math.round(c.height * 0.45); y < c.height * 0.62; y++) if (test(...data.subarray(4 * (y * c.width + x), 4 * (y * c.width + x) + 3))) return true; return false; };
        const columns = [...Array(c.width).keys()], ink = columns.filter((x) => any(x, (...v) => Math.min(...v) < 200)), vivid = columns.filter((x) => any(x, (...v) => Math.max(...v) - Math.min(...v) > 100));
        let gap = [0, 0]; for (let i = 1; i < ink.length; i++) if (ink[i] > c.width * 0.4 && ink[i] - ink[i - 1] > gap[1] - gap[0]) gap = [ink[i - 1], ink[i]];
        return { gap: gap.map((x) => x / c.width), bar: [vivid.find((x) => x >= gap[1]), vivid.at(-1)].map((x) => x / c.width) };
      })));
      assert.ok(Math.abs(graphs.gap[0] - 0.491) < 0.004 && Math.abs(graphs.gap[1] - 0.509) < 0.004 && map.gap[0] < 0.52 && map.bar[0] > 0.78, JSON.stringify([graphs, map]));
      for (let width = 320; width <= 700; width += 5) {
        await page.setViewportSize({ width, height: 900 }); await page.waitForTimeout(60);
        const [plot, damage] = await page.evaluate(() => [...document.querySelectorAll("#hardware .plot-strip, #validation .image-open")].map((s) => { const i = s.querySelector("img").getBoundingClientRect(), plus = s.closest("figure").querySelector(".image-affordance").getBoundingClientRect(), label = s.closest("figure").querySelector(".evidence-type").getBoundingClientRect();
          return { left: i.left, right: i.right, width: i.width, height: i.height, edge: (innerWidth - i.left) / i.width, slides: ['auto', 'scroll'].includes(getComputedStyle(s).overflowX) && s.scrollWidth > s.clientWidth + 1, region: s.getAttribute("role") === "region" && s.tabIndex === 0 && !!s.getAttribute("aria-label"), level: Math.abs(plus.top + plus.height / 2 - label.top - 10) }; }));
        const at = `${width}: ${JSON.stringify([plot, damage])}`;
        assert.ok(plot.slides && plot.region && plot.width >= 650 && (plot.edge < graphs.gap[0] - 0.01 || plot.edge > graphs.gap[1] + 0.02), at);
        assert.ok(!damage.slides && !damage.region && damage.left >= 20 && damage.right <= width - 20 + 0.1 && damage.width >= width - 41, at);
        assert.ok(damage.height < 640 && plot.level < 2 && damage.level < 2, at);
      }
      await ctx.close();
    });

    await t.test("phones: Tab reaches the plot, the arrow keys show all of it, Enter on \"+\" opens it; on desktop it is no extra stop", async () => {
      const { ctx, page } = await open(phone(320, 568), "case-study.html?project=brakeSim&arrival=off&draw=off");
      for (const width of [320, 360, 390, 414, 700]) {
        await page.setViewportSize({ width, height: 844 });
        assert.ok((await page.evaluate(wide)).over <= 0, String(width));
        assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll(".plot-strip")].map((s) => [Math.round(s.getBoundingClientRect().left), Math.round(s.getBoundingClientRect().right), Math.round(s.firstElementChild.getBoundingClientRect().left) === Math.round(s.closest(".chapter").getBoundingClientRect().left)])), [[0, width, true]], "From the text's edge to the screen's");
      }
      await page.setViewportSize({ width: 390, height: 844 });
      await page.evaluate(() => document.querySelector("#hardware .chapter-detail-link").focus({ preventScroll: true }));
      await page.keyboard.press("Tab");
      const region = await page.evaluate(() => { const e = document.activeElement; return [e.className, e.getAttribute("role"), e.getAttribute("aria-label"), getComputedStyle(e).outlineStyle]; });
      assert.deepEqual([region[0], region[1], region[3]], ["plot-strip plot-strip-graphs", "region", "solid"]); assert.match(region[2], /^Thermal prediction .+ Scroll sideways to pan\.$/);
      for (let i = 0; i < 30; i++) { await page.keyboard.press("ArrowRight"); await page.waitForTimeout(40); }
      await page.waitForFunction(() => { const s = document.querySelector("#hardware .plot-strip"); return s.scrollLeft >= s.scrollWidth - s.clientWidth - 1 && s.querySelector("img").getBoundingClientRect().right <= innerWidth; }, null, { timeout: 5000 });
      await page.keyboard.press("Tab"); await page.keyboard.press("Enter");
      assert.equal(await page.evaluate(() => document.getElementById("case-lightbox").open), true); await page.keyboard.press("Escape"); await ctx.close();

      const wideWindow = await open(desktop(1440, 900), "case-study.html?project=brakeSim&arrival=off&draw=off");
      for (const [width, height] of [[568, 320], [667, 375], [768, 1024], [1440, 900]]) { // a phone on its side is too low for the large plot
        await wideWindow.page.setViewportSize({ width, height });
        assert.deepEqual(await wideWindow.page.evaluate(() => [...document.querySelectorAll(".plot-strip")].map((s) => [s.hasAttribute("tabindex"), s.hasAttribute("role"), s.scrollWidth - s.clientWidth])), [[false, false, 0]], `${width}x${height}`);
      }
      await wideWindow.page.locator("#hardware .image-open").click({ position: { x: 8, y: 8 } });
      assert.equal(await wideWindow.page.evaluate(() => getComputedStyle(document.querySelector("#hardware button.image-affordance")).cursor), "zoom-in", "The \"+\" keeps the picture's pointer");
      assert.equal(await wideWindow.page.evaluate(() => document.getElementById("case-lightbox").open), true, "The white around the plot opens it too, as before"); await wideWindow.ctx.close();
    });

    await t.test("the resume reader's bar holds every button, in both views, upright and in landscape", async () => {
      const { ctx, page, errors } = await open(phone(390), "reader-only"); await page.waitForFunction(() => window.ready);
      for (const [width, height, rows] of [[320, 568, 2], [360, 740, 2], [390, 844, 2], [414, 896, 2], [479, 800, 2], [480, 800, 1], [568, 320, 1], [667, 375, 1], [844, 390, 1]]) {
        await page.setViewportSize({ width, height });
        for (const label of ["Width", "100%", "400%"]) {
          const s = await page.evaluate((label) => {
            const paper = document.getElementById("exp-paper"); paper.classList.toggle("is-text", label !== "Width"); paper.querySelector('[data-resume-zoom="fit"]').textContent = label;
            const bar = paper.querySelector(".exp-sheet__toolbar").getBoundingClientRect(), items = [...paper.querySelectorAll(".exp-sheet__toolbar :is(a, button)")];
            return { bar: bar.height, page: paper.querySelector(".exp-sheet__viewport").getBoundingClientRect().top, rows: new Set(items.map((e) => Math.round(e.getBoundingClientRect().top))).size, count: items.length,
              bad: items.filter((e, i) => { const b = e.getBoundingClientRect(); return b.top < bar.top || b.bottom > bar.bottom || b.left < 0 || b.right > innerWidth || b.width < 44 || b.height < 44 || !e.contains(document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2))
                || items.some((other, j) => { const o = other.getBoundingClientRect(); return j > i && b.left < o.right - 0.1 && o.left < b.right - 0.1 && b.top < o.bottom - 0.1 && o.top < b.bottom - 0.1; }); }).map((e) => e.textContent) };
          }, label);
          assert.deepEqual([s.bad, s.rows, s.count, s.page], [[], rows, 8, s.bar], `${width}x${height} ${label}: ${JSON.stringify(s)}`);
        }
      }
      assert.deepEqual(errors, []); await ctx.close();
    });
  } finally { await browser.close(); await server.close(); }
});
