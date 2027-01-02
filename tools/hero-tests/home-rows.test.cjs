// The homepage's project list (polish-20261222) and sections (guides-20261222) in Chrome, sizes and layout:
//  - the big section headings really shrink with the window (their narrower sizes were once written against a weaker
//    selector than the 72px one, so they never applied);
//  - every section opens with one label size and one distance to its title; the leadership photo and text end on one
//    line from 1280px; the closing title and the 404's keep two lines; a method's picture opens its link's project;
//  - a card's status stays by its own sentence, the three methods' tools and links line up, the LinkedIn address keeps
//    one line, the leadership text does not end on two words, and its photo is sharp, or the largest public copy;
//  - the cards' words are one step larger from 1101px up only;
//  - up to 480px one card a project (phone-cards-20270118): number, name and year, the picture across the whole window, the
//    result under it, white ground, one hairline between two cards; no pose is cut, nothing passes the page's margins;
//  - from 481 to 600px the projects are compact rows: about four a phone screen, one crop shared by the cover, the line
//    drawing and the moving frames, a 44px slider on the row's rule that the next row does not cover, no number
//    parted from its unit, nothing cut off or past the page's margins;
//  - above 600px six cards enlarge the same kind of plate (guides-20261222), the others draw it at the picture's
//    size: the cover, the drawing and the frames stay together while a card draws, plays and returns, no
//    pose of the six passes reaches the picture's edge; the slider's track is the rule under the picture, its target
//    ends half way to the title (a click or tap just above a title opens the project), and keyboard focus rings its dot;
//  - Back from a project crossfades onto a row (its crop is not the stage's), and morphs onto a card's plate above 600px;
//  - in two columns the studio fills the one cell beside project 15 without changing that row; three columns are full,
//    so there, as in the phones' rows, it keeps its own section.
//
//   node --test tools/hero-tests/home-rows.test.cjs
//   (Playwright with Chrome: set PLAYWRIGHT_MODULE to its folder if it is not resolvable as "playwright";
//   ROWS_TEST_PORT chooses the local server's port (default: any free port). Without Playwright it is skipped.
//   About a minute.)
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

test("the homepage's project list and sections at their widths", { skip: !chromium && "Playwright not found (set PLAYWRIGHT_MODULE)" }, async (t) => {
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
  // The pixels of part of the page: x and y from the clip's corner in CSS px, r, g, b.
  const pixels = async (page, clip) => page.evaluate(async ({ src, w }) => {
    const image = await createImageBitmap(await (await fetch(src)).blob());
    const canvas = Object.assign(document.createElement("canvas"), { width: image.width, height: image.height }), g = canvas.getContext("2d");
    g.drawImage(image, 0, 0);
    const d = g.getImageData(0, 0, image.width, image.height).data, k = w / image.width;
    return Array.from({ length: d.length / 4 }, (_, i) => [(i % image.width) * k, Math.floor(i / image.width) * k, d[i * 4], d[i * 4 + 1], d[i * 4 + 2]]);
  }, { src: `data:image/png;base64,${(await page.screenshot({ clip })).toString("base64")}`, w: clip.width });
  // A card in the middle of the window; its picture's left edge, width and foot, and its title.
  const placed = (page, key) => page.evaluate(async (k) => {
    const card = document.getElementById(`project-${k}`);
    card.scrollIntoView({ block: "center", behavior: "instant" });
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const media = card.querySelector(".card-media"), m = media.getBoundingClientRect(), h = card.querySelector("h3").getBoundingClientRect();
    return { left: m.left, width: m.width, foot: m.bottom - parseFloat(getComputedStyle(media).paddingBottom), title: { x: h.left + 60, top: h.top } };
  }, key);
  try {
    await t.test("the section headings take their narrower sizes", async () => {
      const { ctx, page, errors } = await open({ viewport: { width: 1440, height: 900 } });
      for (const [width, px] of [[1440, 72], [1001, 72], [1000, 64], [900, 56], [768, 56], [720, 44], [390, 44], [370, 40], [320, 40]]) {
        await page.setViewportSize({ width, height: 900 });
        const got = await page.evaluate(() => [...document.querySelectorAll("#project-directory h2, #leadership-title, #approach h2")].map((h) => {
          const s = getComputedStyle(h);
          return [s.fontSize, s.lineHeight, document.documentElement.scrollWidth <= innerWidth];
        }));
        const size = [`${px}px`, `${px}px`, true];
        // Leadership's title is two sentences: on phones it is small enough to keep each on a line of its own.
        // From 1001 px Approach's title stands in a column a third wide, beside its picture (whole-loop-20270206): 5 % of the window, 72 px at most.
        const narrow = Math.min(72, width * .05), column = [`${narrow}px`, `${narrow}px`, true].map((v) => (v === true ? v : String(v).replace(/(\.\d\d)\d+/, '$1'))); got[2] = got[2].map((v) => (v === true ? v : String(v).replace(/(\.\d\d)\d+/, '$1')));
        assert.deepEqual(width > 720 ? got : [got[0], got[2]], width > 1000 ? [size, size, column] : width > 720 ? [size, size, size] : [size, size], `${width} px`);
        assert.ok(got[1][2] && (width > 720 || parseFloat(got[1][0]) <= 36), `${width} px: leadership ${got[1]}`);
      }
      assert.deepEqual(errors, []);
      await ctx.close();
    });

    await t.test("one opening for every section, leadership on one foot, closing titles on two lines", async () => {
      const { ctx, page, errors } = await open({ viewport: { width: 1440, height: 900 } });
      const lines = (id) => {
        const range = document.createRange();
        range.selectNodeContents(id ? document.getElementById(id) : document.querySelector("h1"));
        return new Set([...range.getClientRects()].filter((q) => q.width > 1).map((q) => Math.round(q.bottom))).size;
      };
      for (const width of [320, 360, 390, 720, 721, 768, 900, 1024, 1280, 1366, 1440, 1486, 2000]) {
        await page.setViewportSize({ width, height: 900 });
        const got = await page.evaluate(() => {
          const openers = [...document.querySelectorAll("main .kw-opener")].filter((o) => o.offsetParent);
          const foot = (q) => document.querySelector(q).getBoundingClientRect().bottom;
          return {
            labels: [...new Set(openers.map((o) => { const s = getComputedStyle(o.querySelector(".kw-label")); return `${s.fontSize}/${s.lineHeight} ${s.fontWeight}`; }))],
            below: [...new Set(openers.map((o) => getComputedStyle(o).marginBottom))], above: [...new Set(openers.map((o) => getComputedStyle(o).marginTop))],
            foot: foot(".role-path") - foot(".leadership-plate img"), card: getComputedStyle(document.querySelector(".project-sub")).fontSize, meta: getComputedStyle(document.querySelector(".project-meta")).fontSize,
            keep: [getComputedStyle(document.querySelector(".project-sub .keep")).whiteSpace, new Set([...document.querySelector(".project-sub .keep").getClientRects()].map((q) => Math.round(q.bottom))).size],
          };
        });
        assert.deepEqual([got.labels, got.below, got.above], [["15px/20px 500"], [width > 720 ? "40px" : "32px"], ["0px"]], `${width} px: the labels`);
        if (width >= 1280) assert.ok(Math.abs(got.foot) < 1, `${width} px: photo and text end together (${got.foot} px)`);
        else assert.ok(got.foot > 100, `${width} px: the photo stands above the text`);
        assert.equal(await page.evaluate(lines, "leadership-title"), 2, `${width} px: leadership title`);
        assert.equal(await page.evaluate(lines, "contact-title"), 2, `${width} px: contact title`);
        assert.deepEqual([got.meta, got.card], width > 1100 ? ["15px", "18px"] : width > 480 ? ["14px", "16px"] : width > 370 ? ["15px", "17px"] : ["14px", "17px"], `${width} px: card text`);
        if (width > 1100) assert.equal(got.keep[1], 1, `${width} px: "19% less" stays together`);
        else assert.equal(got.keep[0], "normal", `${width} px: the card's lines break as before`);
      }
      // One link a step, large enough to touch.
      await page.setViewportSize({ width: 1440, height: 900 });
      const units = await page.evaluate(() => [...document.querySelectorAll("#approach article")].map((unit) => [unit.querySelectorAll("a").length, unit.querySelector("a").getBoundingClientRect().height]));
      assert.deepEqual(units.map(([n, h]) => [n, h >= 44]), [[1, true], [1, true], [1, true]]);
      assert.deepEqual(errors, []);
      await page.goto(`${server.base}/404.html`, { waitUntil: "load" });
      await page.evaluate(() => document.fonts.ready);
      for (const width of [320, 370, 371, 390, 410, 720, 768, 1440]) {
        await page.setViewportSize({ width, height: 800 });
        assert.equal(await page.evaluate(lines), 2, `404 at ${width} px`);
      }
      await ctx.close();
    });

    await t.test("what belongs together stays together, at the widths where it came apart", async () => {
      const { ctx, page, errors } = await open({ viewport: { width: 1440, height: 900 } });
      for (const width of [320, 371, 390, 600, 610, 721, 768, 840, 1024, 1101, 1110, 1140, 1160, 1280, 1366, 1440, 1486, 2000]) {
        await page.setViewportSize({ width, height: 900 });
        const got = await page.evaluate(() => {
          const text = (el) => { const r = document.createRange(); r.selectNodeContents(el); return r; };
          const lines = (el) => new Set([...text(el).getClientRects()].filter((q) => q.width > 1).map((q) => Math.round(q.bottom))).size;
          const jav = document.querySelector('.project-card[data-project="javelin"]');
          const units = [...document.querySelectorAll("#approach article")].map((u) => {
            const [words, tools] = u.querySelectorAll("p"), link = u.querySelector("a");
            return { tools: tools.getBoundingClientRect().top, link: link.getBoundingClientRect().top, gap: link.getBoundingClientRect().top - tools.getBoundingClientRect().bottom, over: tools.getBoundingClientRect().top - words.getBoundingClientRect().bottom };
          });
          const lead = document.querySelector(".leadership-copy > p:not(.section-kicker)"), last = text(lead);
          last.setStart(lead.lastChild, lead.lastChild.data.trimEnd().length - "driver fit.".length);
          const words = text(lead).getClientRects(), end = Math.max(...[...words].map((q) => q.bottom));
          return {
            status: text(jav.querySelector(".kw-tag")).getBoundingClientRect().top - text(jav.querySelector(".project-sub")).getBoundingClientRect().bottom,
            units, address: lines(document.querySelector('.contact-rows a[href*="linkedin"]')),
            label: Math.min(...[...document.querySelectorAll(".contact-rows > div")].map((d) => { const a = text(d.querySelector("dt")).getBoundingClientRect(), b = d.querySelector("a").getBoundingClientRect(); return b.top >= a.bottom ? 99 : b.left - a.right; })),
            lastLine: Math.max(...[...words].filter((q) => Math.abs(q.bottom - end) < 3).map((q) => q.width)) / text(lead).getBoundingClientRect().width,
          };
        });
        assert.ok(got.status > 8 && got.status < 24, `${width} px: "In progress" is ${got.status} px under its sentence`);
        assert.equal(got.address, 1, `${width} px: the LinkedIn address on one line`);
        // 18.5 px on tablets before; from 721 to about 745px the row is narrower now, beside the two-line title.
        assert.ok(got.label >= 10, `${width} px: ${got.label} px between a contact label and its link`);
        if (width >= 1280) assert.ok(got.lastLine > .5, `${width} px: the leadership text's last line is ${got.lastLine} of its width`);
        if (width > 720 && width <= 1000) {
          for (const row of ["tools", "link"]) assert.ok(Math.max(...got.units.map((u) => u[row])) - Math.min(...got.units.map((u) => u[row])) < 1, `${width} px: the ${row} line up`);
        } else for (const u of got.units) assert.ok(u.gap < 24 && u.over < 24, `${width} px: a stacked unit has no hole (${u.over}, ${u.gap})`);
      }
      assert.deepEqual(errors, []);
      await ctx.close();
      // The largest step is the published 1467px photo: a larger copy could only come from the private original, so it is not offered.
      // At full width on a sharp tablet that file has fewer pixels than the screen (as before these steps); the page must pick it there, and
      // no smaller one. Everywhere else a screen pixel has a pixel of its own.
      for (const [width, dpr, largest] of [[390, 3], [1024, 1], [1024, 2, true], [1279, 2, true], [1440, 2]]) {
        const { ctx, page } = await open({ viewport: { width, height: 900 }, deviceScaleFactor: dpr });
        const got = await page.evaluate(async () => {
          const img = document.querySelector(".leadership-plate img");
          const early = performance.getEntriesByType("resource").some((r) => /fsae-mk7-shop|brake-rotor/.test(r.name));
          img.scrollIntoView({ block: "center", behavior: "instant" });
          for (let i = 0; i < 100 && !(img.complete && img.currentSrc); i++) await new Promise((r) => setTimeout(r, 50));
          const real = await createImageBitmap(await (await fetch(img.currentSrc)).blob());
          return { early, src: img.currentSrc.split("/").pop(), sharp: real.width / (img.getBoundingClientRect().width * devicePixelRatio) };
        });
        assert.ok(!got.early, `${width}@${dpr}: neither picture is part of the first load`);
        if (largest) assert.equal(got.src, "fsae-mk7-shop.webp", `${width}@${dpr}: the largest step there is`);
        else assert.ok(got.sharp >= 1, `${width}@${dpr}: ${got.src} has ${got.sharp} pixels a device pixel`);
        await ctx.close();
      }
    });

    for (const [name, opts, fit] of [["481x900", phone(481, 900, 2), 4], ["600x900", phone(600, 900, 2), 4]]) {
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
        assert.equal(rows.rows.length, 15);
        assert.equal(rows.columns, 1);
        assert.ok(rows.over <= 0, `no sideways overflow (${rows.over} px)`);
        for (const r of rows.rows) {
          const label = `${name} ${r.key} ${JSON.stringify(r)}`;
          assert.ok(r.beside >= 10, `the words stand beside the picture: ${label}`);
          assert.ok(Math.abs(r.square) <= 1, `the picture is square: ${label}`);
          assert.ok(r.crop < 0.1, `the cover and the moving frames share one plate: ${label}`);
          assert.ok(Math.abs(r.ratio - 640 / 427) < 0.003, `the plate keeps the frames' 640:427: ${label}`);
          // (the guitar lies across its whole plate, 1.12: more would cut its ends off)
          // (the line follower's second car and the pool-cue launcher fill their own plates more than the others do: 1.18 and 1.12)
          assert.ok(r.covers && r.zoomed > ({ lineFollower: 1.15, pool: 1.1, telecaster: 1.1, education: 1.15 }[r.key] || 1.3) && r.zoomed < 2.2, `the plate is enlarged and fills the square's width: ${label}`);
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

    for (const [name, opts] of [["320x568", phone(320, 568, 2)], ["360x740", phone(360, 740, 3)], ["390x844", phone(390, 844, 3)], ["430x932", phone(430, 932, 3)], ["480x900", phone(480, 900, 2)]]) {
      await t.test(`cards ${name}`, async () => {
        const { ctx, page, errors } = await open(opts);
        const got = await page.evaluate(async () => {
          const R = (el) => el.getBoundingClientRect(), out = [];
          for (const card of document.querySelectorAll("#project-cards .project-card[data-project]")) {
            card.scrollIntoView({ block: "center", behavior: "instant" });
            await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
            const media = card.querySelector(".card-media"), range = card.querySelector("input[type=range]"), title = R(card.querySelector("h3")), sub = card.querySelector("p.project-sub"), year = R(card.querySelector(".project-year")), meta = R(card.querySelector(".project-meta"));
            const c = R(card), m = R(media), s = R(range), w = R(sub), cover = R(media.querySelector(".card-explode-poster")), stage = R(media.querySelector(".card-explode-stage")), line = getComputedStyle(card, "::before");
            const at = (x, y) => { const el = document.elementFromPoint(x, y); return el === range ? "slider" : el?.closest(".project-card") === card ? el.className : `other: ${el?.className}`; };
            const words = [...card.querySelectorAll("h3, p")].filter((el) => R(el).height).map(R);
            out.push({
              key: card.dataset.project, order: title.bottom <= m.top + 0.5 && meta.bottom <= m.top + 0.5 && w.top >= m.bottom - 11, titleLines: Math.round(title.height / 28),
              wide: [m.left, innerWidth - m.right], shape: m.width / (m.height - 10),
              crop: Math.max(...["left", "top", "width", "height"].map((k) => Math.abs(cover[k] - stage[k]))), ratio: cover.width / cover.height,
              ground: getComputedStyle(card).backgroundColor, tint: getComputedStyle(card, "::after").content, line: line.display === "none" ? 0 : parseFloat(line.borderTopWidth),
              slider: [s.width, s.height], gone: getComputedStyle(card.querySelector(".card-explode-controls")).opacity,
              hits: [at(m.left + m.width / 2, m.top + 20), at(title.left + 20, title.top + 10), at(w.left + 30, w.top + 12)],
              left: Math.min(...words.map((q) => q.left)), right: Math.max(...words.map((q) => q.right)), apart: year.left >= title.right - 1 || year.top >= title.bottom - 1 || (() => { const r = document.createRange(); r.selectNodeContents(card.querySelector("h3")); return year.left - r.getBoundingClientRect().right >= 6; })(),
              cut: sub.scrollHeight - sub.clientHeight,
            });
          }
          return { cards: out, over: document.documentElement.scrollWidth - innerWidth, inner: innerWidth };
        });
        assert.equal(got.cards.length, 15);
        assert.ok(got.over <= 0, `no sideways overflow (${got.over} px)`);
        got.cards.forEach((r, i) => {
          const label = `${name} ${r.key} ${JSON.stringify(r)}`;
          assert.ok(r.order && r.titleLines === 1, `title over the picture on one line, result under it: ${label}`);
          assert.ok(Math.abs(r.wide[0]) < 1 && Math.abs(r.wide[1]) < 1 && Math.abs(r.shape - 1.8) < 0.01, `the picture runs from edge to edge, 1.8 to 1: ${label}`);
          assert.ok(r.crop < 0.1 && Math.abs(r.ratio - 640 / 427) < 0.003, `the cover and the moving frames share one plate: ${label}`);
          assert.ok(r.ground === "rgba(0, 0, 0, 0)" && r.tint === "none", `white ground, no tile: ${label}`);
          assert.equal(r.line, i ? 1 : 0, `one hairline between two cards: ${label}`);
          assert.ok(Math.abs(r.slider[0] - (got.inner - 40)) <= 1 && r.slider[1] >= 44, `a 44px slider inside the margins: ${label}`);
          assert.equal(r.gone, "0", `no lone dot at rest: ${label}`);
          assert.deepEqual(r.hits, ["card-open", "card-open", "card-open"], `picture and words open the project: ${label}`);
          assert.ok(r.left >= 19.5 && r.right <= got.inner - 19.5 && r.apart && r.cut <= 1, `inside the margins, the year clear of the name: ${label}`);
        });
        assert.deepEqual(errors, []);
        await ctx.close();
      });
    }

    const LARGER = { steering: 1.21, jacket: 1.06, javelin: 1.35, carbonSeat: 1.24, seat: 1.18, ftc: 1.33, materialTest: 1.045 };
    await t.test("cards above 600px: seven larger models, the rule is the slider", async () => {
      for (const [name, opts] of [["640x900 touch", phone(640, 900, 2)], ["768x1024 touch", phone(768, 1024, 2)], ["1024x768", { viewport: { width: 1024, height: 768 } }], ["1440x900", { viewport: { width: 1440, height: 900 } }], ["2000x1000", { viewport: { width: 2000, height: 1000 } }]]) {
        const { ctx, page, errors } = await open(opts);
        const found = await page.evaluate(async () => {
          const R = (el) => el.getBoundingClientRect(), out = [];
          for (const card of document.querySelectorAll("#project-cards .project-card[data-project]")) {
            card.scrollIntoView({ block: "center", behavior: "instant" });
            await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
            const media = card.querySelector(".card-media"), range = card.querySelector("input[type=range]"), label = card.querySelector(".card-explode-label");
            const m = R(media), s = R(range), cover = R(media.querySelector(".card-explode-poster")), stage = R(media.querySelector(".card-explode-stage"));
            const foot = R(card).top + m.width * 427 / 640;   // the picture's foot: the 1px rule starts here
            const at = (x, y) => { const el = document.elementFromPoint(x, y); return el === range ? "slider" : el?.closest(".project-card") === card ? el.className : `other: ${el?.className}`; };
            out.push({
              key: card.dataset.project, zoom: cover.width / m.width, ratio: cover.width / cover.height,
              apart: Math.max(...["left", "top", "width", "height"].map((k) => Math.abs(cover[k] - stage[k]))),
              covers: cover.left <= m.left + 0.5 && cover.right >= m.right - 0.5 && cover.top <= m.top + 0.5 && cover.bottom >= foot - 0.5,
              slider: [s.width - m.width, s.height, s.bottom - foot], words: R(card.querySelector(".project-body")).top - foot,
              hits: [at(m.left + m.width / 2, s.top + 3), at(m.left + m.width / 2, s.bottom - 3)], picture: at(m.left + m.width / 2, m.top + m.height * 0.4),
              gap: [8, 3].map((up) => { const h = R(card.querySelector("h3")); return at(h.left + 40, h.top - up); }),
              label: [R(label).left - m.left, R(label).top - m.top], shown: getComputedStyle(card.querySelector(".card-explode-ui")).opacity,
            });
          }
          return { cards: out, over: document.documentElement.scrollWidth - innerWidth };
        });
        assert.equal(found.cards.length, 15);
        assert.ok(found.over <= 0, `${name}: no sideways overflow (${found.over} px)`);
        for (const c of found.cards) {
          const info = `${name} ${c.key} ${JSON.stringify(c)}`;
          assert.ok(Math.abs(c.zoom - (LARGER[c.key] || 1)) < 0.002, `its size: ${info}`);
          assert.ok(Math.abs(c.ratio - 640 / 427) < 0.003 && c.apart < 0.1 && c.covers, `one 640:427 plate that fills the picture: ${info}`);
          assert.ok(Math.abs(c.slider[0]) <= 1 && c.slider[1] >= 44 && c.slider[2] >= 8 && c.slider[2] <= 12, `a slider of at least 44px, the dot and its focus ring inside it: ${info}`);
          assert.deepEqual(c.gap, ["card-open", "card-open"], `the words' side of the gap under the rule belongs to the project: ${info}`);
          assert.ok(Math.abs(c.words) <= 1, `the words start at the rule, as before: ${info}`);
          assert.deepEqual([...c.hits, c.picture], ["slider", "slider", "card-open"], `what a pointer meets: ${info}`);
          assert.deepEqual([c.label, c.shown], [[0, 0], opts.hasTouch ? "1" : "0"], `the preview's name in the corner: ${info}`);
        }
        // The track lies on the rule's own rows of pixels: what the card has played is ink on the rule, not a second line.
        const rule = await placed(page, "seat");
        await page.evaluate(() => { const input = document.querySelector("#project-seat input"); input.value = "50"; input.dispatchEvent(new Event("input", { bubbles: true })); });
        await sleep(400);
        const [ink, bare] = await Promise.all([0.25, 0.75].map(async (at) => {
          const dots = await pixels(page, { x: Math.round(rule.left + rule.width * at), y: Math.floor(rule.foot) - 6, width: 1, height: 14 });
          return dots.filter(([x, , r]) => x === 0 && r < 253).map(([, y, r]) => [y, r]);
        }));
        assert.ok(bare.length && ink.length === bare.length && ink.every(([y, r], i) => y === bare[i][0] && r < bare[i][1] - 60), `${name}: ink ${JSON.stringify(ink)} on the rule ${JSON.stringify(bare)}`);
        assert.deepEqual(errors, []);
        await ctx.close();
      }
    });

    await t.test("a click or a tap just above a title opens the project", async () => {
      for (const [name, opts] of [["1440x900", { viewport: { width: 1440, height: 900 } }], ["768x1024 touch", phone(768, 1024, 2)]]) for (const up of [8, 3]) {
        const { ctx, page, errors } = await open(opts), at = await placed(page, "javelin");
        await Promise.all([page.waitForURL(/case-study\.html\?project=javelin/, { timeout: 8000 }), opts.hasTouch ? page.touchscreen.tap(at.title.x, at.title.top - up) : page.mouse.click(at.title.x, at.title.top - up)])
          .catch((e) => assert.fail(`${name}, ${up} px above the title: ${e.message.split("\n")[0]}`));
        assert.deepEqual(errors, []);
        await ctx.close();
      }
    });

    await t.test("keyboard focus on a slider rings its dot, whole at both ends, clear of the model and the title; a click shows no ring", async () => {
      for (const [name, opts] of [["1440x900", { viewport: { width: 1440, height: 900 } }], ["390x844", phone(390, 844, 3)]]) {
        const { ctx, page, errors } = await open(opts), at = await placed(page, "javelin");   // a black and grey model: the ring is the only blue
        const inset = opts.hasTouch ? 20 : 0, x0 = Math.max(0, Math.floor(at.left) - 10);   // (the phone card's picture runs to the screen's edges, its slider keeps the margins)
        const blue = async () => {
          await sleep(500);
          const dots = (await pixels(page, { x: x0, y: Math.floor(at.foot) - 60, width: Math.min(opts.viewport.width - x0, Math.ceil(at.width) + 20), height: 76 })).filter(([, , r, g, b]) => b > 140 && b - r > 90 && b - g > 50);
          const X = dots.map((d) => d[0] + x0 - at.left), Y = dots.map((d) => d[1] + Math.floor(at.foot) - 60 - at.foot);
          return { count: dots.length, left: Math.min(...X), right: Math.max(...X) - at.width, top: Math.min(...Y), bottom: Math.max(...Y), size: [Math.max(...X) - Math.min(...X), Math.max(...Y) - Math.min(...Y)] };
        };
        await page.evaluate(() => document.querySelector("#project-javelin .card-open").focus({ preventScroll: true }));
        await page.keyboard.press("Shift+Tab");
        await page.keyboard.press("Home");
        assert.equal(await page.evaluate(() => { const el = document.activeElement; return el.matches("#project-javelin input:focus-visible") && getComputedStyle(el).outlineStyle; }), "none", "the ring is the only mark");
        const first = await blue();
        await page.keyboard.press("End");
        const last = await blue(), info = `${name} ${JSON.stringify([first, last])}`;
        for (const ring of [first, last]) {
          assert.ok(ring.count > 100 && ring.size.every((v) => v >= 16 && v <= 19), `an 18px ring: ${info}`);
          assert.ok(ring.top >= -11 && ring.bottom <= 11, `about the rule: ${info}`);
        }
        assert.ok(Math.abs(first.count - last.count) <= first.count * 0.12 && Math.abs(first.left - inset) <= 1.5 && Math.abs(last.right + inset) <= 1.5, `nothing cuts it at either end: ${info}`);
        if (!opts.hasTouch) {
          await page.evaluate(() => document.activeElement.blur());
          await page.mouse.click(at.left + at.width / 2, at.foot);
          assert.equal(await page.evaluate(() => document.activeElement.matches("#project-javelin input")), true);
          assert.equal((await blue()).count, 0, "a click leaves the plain dot");
        }
        assert.deepEqual(errors, []);
        await ctx.close();
      }
    });

    // The two narrowest cards above 600px, where the preview's name reaches furthest over the picture.
    for (const [name, opts] of [["640x900 touch", phone(640, 900, 2)], ["1024x768", { viewport: { width: 1024, height: 768 } }]]) await t.test(`the six larger passes at ${name}: every frame ends inside its picture, clear of the preview's name`, async () => {
      const { ctx, page, errors } = await open(opts);
      for (const key of Object.keys(LARGER)) {
        const got = await page.evaluate(async (k) => {
          const frames = (await (await fetch(document.querySelector("script[data-manifest]").dataset.manifest)).json()).projects[k].frames;
          const media = document.querySelector(`#project-${k} .card-media`), m = media.getBoundingClientRect(), p = media.querySelector(".card-explode-stage").getBoundingClientRect();
          const canvas = document.createElement("canvas"), W = canvas.width = 640, H = canvas.height = 427, g = canvas.getContext("2d", { willReadFrequently: true });
          // the picture's window in frame pixels
          const box = { left: (m.left - p.left) / p.width * W, right: (m.right - p.left) / p.width * W, top: (m.top - p.top) / p.height * H, bottom: (m.top + m.width * 427 / 640 - p.top) / p.height * H };
          // the name: its words' width and a little more (the layup counts to 100%), down to the foot of its line
          const n = media.querySelector(".card-explode-label").getBoundingClientRect(), px = W / p.width;
          const words = { right: (n.right + 8 - p.left) * px, bottom: (n.bottom - p.top) * px };
          let near = Infinity, cut = 0, under = Infinity;
          const one = async (src) => {
            const bitmap = await createImageBitmap(await (await fetch(src)).blob());
            g.fillStyle = "#fff";
            g.fillRect(0, 0, W, H);
            g.drawImage(bitmap, 0, 0, W, H);
            const d = g.getImageData(0, 0, W, H).data;
            let margin = Infinity;
            for (let i = 0, at = 0; i < d.length; i += 4, at += 1) {
              if (Math.min(d[i], d[i + 1], d[i + 2]) > 249) continue;   // paper, and the encoder's noise on it
              const x = at % W, y = (at / W) | 0;
              margin = Math.min(margin, x - box.left, box.right - x - 1, y - box.top, box.bottom - y - 1);
              if (x < words.right) under = Math.min(under, (y - words.bottom) / px);
            }
            near = Math.min(near, margin);
            cut += margin < 0 ? 1 : 0;
          };
          for (const src of frames) await one(src);
          return { frames: frames.length, near, cut, under };
        }, key);
        assert.ok(got.frames >= 120, `${key}: the whole pass (${got.frames})`);
        assert.ok(got.cut === 0 && got.near >= 5, `${key}: no pose is cut, the nearest stays ${got.near.toFixed(1)} frame px inside (${got.cut} cut)`);
        assert.ok(got.under > 1, `${key}: the model passes ${got.under.toFixed(1)} px under the name`);
      }
      assert.deepEqual(errors, []);
      await ctx.close();
    });

    await t.test("1440x900: the cover, the drawing and the frames stay on one plate while a card draws, plays and returns", async () => {
      const { ctx, page, errors } = await open({ viewport: { width: 1440, height: 900 } }, "?hero=photo");
      await page.evaluate(() => {
        const log = window.__plates = { apart: 0, drift: 0, frames: 0, seen: {} };
        const card = document.getElementById("project-javelin"), media = card.querySelector(".card-media");
        let first = null;
        const tick = () => {
          const m = media.getBoundingClientRect(), layers = [...media.querySelectorAll(":scope > img, .card-explode-stage")].map((el) => el.getBoundingClientRect());
          if (m.width) {
            const place = layers.map((r) => [r.left - m.left, r.top - m.top, r.width, r.height]);
            first = first || place[0];
            place.forEach((v) => v.forEach((n, i) => { log.apart = Math.max(log.apart, Math.abs(n - place[0][i])); log.drift = Math.max(log.drift, Math.abs(n - first[i])); }));
            log.frames += 1;
            const state = media.querySelector("img.card-draw-lines") ? "drawing" : card.classList.contains("is-explode-playing") ? "playing" : "cover";
            log.seen[state] = (log.seen[state] || 0) + 1;
          }
          requestAnimationFrame(tick);
        };
        tick();
        card.scrollIntoView({ block: "center", behavior: "instant" });
      });
      await page.waitForFunction(() => window.__cardDraw?.cards?.javelin?.phase === "done", null, { timeout: 15000 });
      const at = await page.evaluate(() => { const r = document.querySelector("#project-javelin .card-media").getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * 0.4]; });
      await page.mouse.move(at[0] - 20, at[1]);
      await page.mouse.move(at[0], at[1], { steps: 3 });
      await page.waitForFunction(() => window.cardExplosions.inspect(document.getElementById("project-javelin")).progress > 0.5, null, { timeout: 15000 });
      await page.mouse.move(2, 450);
      await page.waitForFunction(() => !document.getElementById("project-javelin").classList.contains("is-explode-playing"));
      await sleep(400);
      const log = await page.evaluate(() => window.__plates), info = JSON.stringify(log);
      for (const state of ["drawing", "playing", "cover"]) assert.ok(log.seen[state] > 2, `${state} was seen ${info}`);
      assert.ok(log.apart < 0.1, `the layers never part ${info}`);
      assert.ok(log.drift < 0.6, `the plate never moves in its picture ${info}`);
      assert.deepEqual(errors, []);
      await ctx.close();
    });

    for (const [name, opts] of [["390x844", phone(390, 844, 3)], ["768x1024 touch", phone(768, 1024, 2)]]) await t.test(`${name}: the line drawing lies on the same plate, and a swipe that starts on a slider scrolls the page`, async () => {
      const { ctx, page, errors } = await open(opts, "?hero=photo");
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
      for (const [width, height, result, key = "scanner"] of [[600, 700, "crossfade"], [568, 320, "crossfade"], [640, 700, "to-card"], [1440, 900, "to-card", "javelin"]]) {
        const { ctx, page, errors } = await open({ viewport: { width, height } }, "?hero=photo");
        // What the transition takes on the page it lands on (named before the first frame, unnamed at the end).
        await page.addInitScript(() => addEventListener("pagereveal", () => requestAnimationFrame(() => {
          const el = document.querySelector("[data-vt-named]"), r = el?.getBoundingClientRect();
          window.__named = el ? { cover: el.matches(".card-media > img"), ratio: r.width / r.height, zoom: r.width / el.parentElement.getBoundingClientRect().width } : null;
        })));
        await page.evaluate((k) => document.querySelector(`#project-${k} .card-media`).scrollIntoView({ block: "center", behavior: "instant" }), key);
        await sleep(300);
        await page.evaluate((k) => document.querySelector(`#project-${k} .card-open`).click(), key);
        await page.waitForURL(/case-study/);
        await page.waitForFunction(() => window.__vt?.enabled && document.querySelector(".case-animation-host[data-project] > .card-media"));
        await sleep(600);
        await page.evaluate(() => document.querySelector(".case-animation-host > .card-media").scrollIntoView({ block: "center", behavior: "instant" }));
        await sleep(300);
        await page.goBack({ waitUntil: "load" });
        const got = await page.waitForFunction(() => window.__vt?.reveal?.finishedAt && window.__vt.reveal.result).then((h) => h.jsonValue());
        assert.equal(got, result, `${width}x${height}`);
        // The card's end is its whole 3:2 plate, enlarged as the card shows it: the stage's picture lands on it at the same size.
        const named = await page.evaluate(() => window.__named);
        if (result === "to-card") assert.ok(named?.cover && Math.abs(named.ratio - 640 / 427) < 0.003 && Math.abs(named.zoom - (LARGER[key] || 1)) < 0.002, `${width}x${height} ${key}: ${JSON.stringify(named)}`);
        else assert.equal(named, null, `${width}x${height}: nothing is named`);
        assert.deepEqual(errors, []);
        await ctx.close();
      }
    });

    await t.test("the studio beside project 15 in two columns, its own section in three and in the phones' rows", async () => {
      const { ctx, page, errors } = await open({ viewport: { width: 1440, height: 900 } });
      for (const width of [1001, 1024, 1280, 1440, 1486, 2000, 1000, 768, 700, 601, 600, 390, 320]) {
        await page.setViewportSize({ width, height: 900 });
        await sleep(120);
        const g = await page.evaluate(() => {
          const R = (el) => { const b = el.getBoundingClientRect(); return { left: b.left, right: b.right, top: b.top, bottom: b.bottom, height: b.height }; };
          const tile = document.querySelector(".studio-tile"), last = document.getElementById("project-ftc"), grid = document.getElementById("project-cards");
          const heads = [...document.querySelectorAll("h2")].filter((h) => h.offsetParent && /Step inside/.test(h.textContent)).map((h) => h.id);
          const o = { heads, tile: R(tile), last: R(last), grid: R(grid), section: R(document.getElementById("studio")).height, sub: R(last.querySelector("p.project-sub")), cta: R(tile.querySelector(".studio-entry-cta")),
            picture: R(tile.querySelector(".studio-tile-preview")), media: R(last.querySelector(".card-media")), title: R(tile.querySelector("h2")), name: R(last.querySelector("h3")),
            columns: getComputedStyle(grid).gridTemplateColumns.split(" ").length };
          tile.style.display = "none";
          o.alone = R(last).height;
          tile.style.display = "";
          return o;
        });
        assert.equal(g.columns, width >= 1001 ? 3 : width >= 601 ? 2 : 1, `${width}: columns`);
        if (width >= 601 && width <= 1000) {
          assert.deepEqual(g.heads, ["studio-tile-title"], `${width}: one studio heading`);
          assert.equal(g.section, 0, `${width}: the separate section is gone`);
          assert.ok(Math.abs(g.tile.top - g.last.top) < 1 && Math.abs(g.tile.bottom - g.last.bottom) < 1, `${width}: on project 15's row ${JSON.stringify(g)}`);
          assert.ok(g.tile.left > g.last.right && Math.abs(g.tile.right - g.grid.right) < 1, `${width}: the cell beside it, to the grid's edge`);
          assert.ok(Math.abs((g.tile.right - g.tile.left) - (g.last.right - g.last.left)) < 1, `${width}: one cell wide`);
          const wide = g.picture.right - g.picture.left;
          assert.ok(Math.abs(g.picture.top - g.media.top) < 1 && Math.abs(wide - (g.media.right - g.media.left)) < 1 && Math.abs(g.picture.height - wide * 427 / 640) < 1, `${width}: a picture of the cards' size ${JSON.stringify([g.picture, g.media])}`);
          assert.ok(Math.abs(g.last.height - g.alone) < 1, `${width}: it does not stretch the row (${g.alone} -> ${g.last.height})`);
          assert.ok(Math.abs(g.title.bottom - g.name.bottom) < 1 && g.cta.top > g.title.bottom + 10 && g.cta.height >= 44, `${width}: title on the titles' line, button under it ${JSON.stringify([g.title, g.name, g.cta])}`);
          assert.ok(g.cta.bottom <= g.tile.bottom - 24 && g.cta.right <= g.tile.right, `${width}: the button stays inside its cell ${JSON.stringify([g.cta, g.tile])}`);
        } else {
          assert.deepEqual(g.heads, ["studio-entry-title"], `${width}: one studio heading`);
          assert.ok(g.section > 200 && g.tile.height === 0, `${width}: the section stays`);
        }
      }
      // Keyboard: after project 15 comes the studio, then the page goes on.
      await page.setViewportSize({ width: 900, height: 900 });
      await page.focus("#project-ftc .card-open");
      const stops = [];
      for (let i = 0; i < 3; i += 1) { await page.keyboard.press("Tab"); stops.push(await page.evaluate(() => document.activeElement.className || document.activeElement.tagName)); }
      assert.ok(stops.includes("studio-tile"), `the studio follows project 15 (${stops})`);
      assert.deepEqual(errors, []);
      await ctx.close();
    });
  } finally {
    await browser.close();
    await server.close();
  }
});
