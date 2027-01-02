// The card-to-page flight (page-transitions-20261027.js, flight-20270205) in Chrome: in ordinary laptop windows a card's
// cover flies into its project page's stage and back.
//  - every homepage project, in the lowest windows that fly: at least half the stage is on screen when the cover lands;
//  - the cover lands on the cover: position and size within 1 px, whether the tour's modules are in or late;
//  - a stage whose cover is late shows the card's picture until then, also when the visitor scrolls, and the model's files wait for it;
//  - the model is built after the landing, and no line drawing plays on the way;
//  - back (browser and "Back to projects") returns to the card, at the scroll position the visitor left;
//  - the browser's Forward to a tour already on screen only cross-fades: no cover lands on the running model;
//  - a card whose object is partly under the header does not fly: the menu stays in front;
//  - the project page's files are fetched when the pointer reaches the cards, once, and not on phones; a page that is late waits half a second;
//  - Enter, a click in the middle of a hover pass, a second click or Back in mid-flight, a moving mouse: no harm;
//  - phones, phones on their side, portrait and low windows, reduced motion and ?vt=off: no flight.
//
//   node --test tools/hero-tests/card-flight.test.cjs
//   (Playwright with Chrome: set PLAYWRIGHT_MODULE; without it the test is skipped. About a minute.)
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const http = require("http");
const path = require("path");

const SITE = path.resolve(__dirname, "../..");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2", ".ico": "image/x-icon" };
let chromium = null;
try { ({ chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright")); } catch (e) { /* skipped below */ }
const KEYS = [...fs.readFileSync(path.join(SITE, "index.html"), "utf8").matchAll(/<article[^>]*\bid="project-(\w+)"/g)].map((m) => m[1]);
const LIMIT = Number(/const STAGE_WINDOW = (\d+);/.exec(fs.readFileSync(path.join(SITE, "page-transitions-20261027.js"), "utf8"))[1]);
const MODEL = /project-case-3d\.js|studio-inspector\.js|three\.(core|module)\.js/;

function startServer() {
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (p.endsWith("/")) p += "index.html";
    const file = path.join(SITE, p);
    if (!file.startsWith(SITE) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream", "cache-control": "public, max-age=600" });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve({
    base: `http://127.0.0.1:${server.address().port}`, close: () => new Promise((r) => { server.close(r); server.closeAllConnections(); }) })));
}

// On every page: what the arrival did, the cover's size frame by frame, and (when asked) the flight stopped at its last moment.
function probe() {
  addEventListener("pageshow", (e) => { window.__cached = e.persisted; });
  addEventListener("pageswap", () => { if (window.__vt) sessionStorage.setItem("t-left", String(Math.round(scrollY))); });
  addEventListener("pagereveal", (e) => {
    const o = window.__t = { vt: Boolean(e.viewTransition), sizes: [] };
    if (!e.viewTransition) return;
    const size = () => {
      const img = document.querySelector(".case-tour .card-media > img");
      if (img) o.sizes.push(new DOMMatrix(getComputedStyle(img).transform).a);
      if (!o.over || performance.now() - o.over < 1500) requestAnimationFrame(size);
    };
    requestAnimationFrame(size);
    e.viewTransition.ready.then(() => {
      const all = document.getAnimations().filter((a) => /view-transition/.test(a.effect.pseudoElement || ""));
      o.named = all.some((a) => a.effect.pseudoElement === "::view-transition-group(kw-morph)");
      o.ready = true;
      if (sessionStorage.getItem("t-stop") !== location.pathname) return;
      all.forEach((a) => { a.pause(); a.currentTime = a.effect.getComputedTiming().endTime - 0.01; });
      o.stopped = all;
    }, () => {});
    e.viewTransition.finished.then(() => { o.over = performance.now(); o.modelAtLanding = Boolean(document.querySelector("#case-3d-canvas")?.dataset.density); });
  });
}

test("a card's cover flies into its project page and back", { skip: chromium ? false : "Playwright is not available (set PLAYWRIGHT_MODULE)" }, async (t) => {
  const server = await startServer();
  const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--use-angle=d3d11", "--enable-gpu"], ignoreDefaultArgs: ["--disable-back-forward-cache"] });
  const open = async (viewport, { url = "index.html?cards=static", block = null, late = 0, ...context } = {}) => {
    const ctx = await browser.newContext({ viewport, ...context });
    if (block) await ctx.route(block, (r) => r.abort());
    if (late) await ctx.route(/project-model-tour-[\w-]*\.js/, async (r) => { await new Promise((q) => setTimeout(q, late)); await r.continue().catch(() => {}); });
    await ctx.addInitScript(probe);
    const page = await ctx.newPage(), errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => { if (m.type() === "error" && !(block && /ERR_FAILED/.test(m.text()))) errors.push(m.text()); });
    await page.goto(`${server.base}/${url}`, { waitUntil: "load" });
    return { ctx, page, errors };
  };
  const ready = (page) => page.waitForFunction(() => window.__vt, null, { polling: 30 });
  const aim = async (page, key) => {
    await ready(page);
    await page.evaluate((k) => { const r = document.querySelector(`#project-${k} .card-media`).getBoundingClientRect(); scrollBy({ top: r.top + r.height / 2 - innerHeight / 2, behavior: "instant" }); }, key);
    await page.waitForTimeout(120);
  };
  const click = (page, key) => page.evaluate((k) => document.querySelector(`#project-${k} .card-open`).click(), key);
  // (a page that comes back from the back/forward cache tells Playwright nothing: its address is asked for)
  const at = async (page, name) => {
    for (let i = 0; i < 400; i++) {
      if (await page.evaluate((n) => location.pathname.endsWith(n) && Boolean(window.__vt), name).catch(() => false)) return;
      await page.waitForTimeout(25);
    }
    throw new Error(`never at ${name}`);
  };
  const reveal = (page) => page.evaluate(() => ({ ...(window.__vt.reveal || { result: "no runtime at the first frame" }), named: window.__t?.named }));
  const landed = (page) => page.waitForFunction(() => window.__t?.over, null, { polling: 30, timeout: 8000 });
  const stopAt = (page, where) => page.evaluate((v) => (v ? sessionStorage.setItem("t-stop", v) : sessionStorage.removeItem("t-stop")), where);
  // The stopped flight's last frame against the element it lands on, in CSS px: left, top, width, height.
  const gap = async (page) => {
    await page.waitForFunction(() => window.__t?.stopped, null, { polling: 30, timeout: 8000 });
    return page.evaluate(() => {
      const s = getComputedStyle(document.documentElement, "::view-transition-group(kw-morph)"), m = new DOMMatrix(s.transform);
      const [ox, oy] = s.transformOrigin.split(" ").map(parseFloat), r = document.querySelector("[data-vt-named]").getBoundingClientRect();
      const d = [m.e + ox * (1 - m.a) - r.x, m.f + oy * (1 - m.d) - r.y, parseFloat(s.width) * m.a - r.width, parseFloat(s.height) * m.d - r.height];
      window.__t.stopped.forEach((a) => a.finish());
      return d;
    });
  };
  try {
    await t.test(`every project lands at least half on screen in the lowest windows that fly (${LIMIT} px)`, async () => {
      assert.equal(KEYS.length, 15);
      let lowest = [2, ""];
      await Promise.all([640, 900, 1280, 1920].map(async (width) => {
        const { ctx, page } = await open({ width, height: LIMIT }, { block: /project-case-3d\.js|project-model-tour-.*\.js/ });
        for (const key of KEYS) {
          await page.goto(`${server.base}/index.html?cards=static`, { waitUntil: "load" });
          await aim(page, key);
          await click(page, key);
          await page.waitForURL(/project=/); await ready(page);
          const r = await reveal(page);
          assert.equal(r.result, "to-stage", `${key} at ${width}x${LIMIT}: ${JSON.stringify(r)}`);
          if (r.stageShare < lowest[0]) lowest = [r.stageShare, `${key} at ${width}`];
        }
        await ctx.close();
      }));
      assert.ok(lowest[0] >= 0.6, `the lowest share: ${lowest}`);   // measured .67: jA/Cket and the material tests, 900 px wide
    });

    await t.test("a stage whose cover is late is never empty: the card's picture stays until then, and the model's files wait", async () => {
      const { ctx, page, errors } = await open({ width: 1440, height: 900 });
      let letGo; const held = new Promise((r) => { letGo = r; });
      await ctx.route(/brakeSim-wide-1[28]00\.webp/, async (r) => { await held; await r.continue().catch(() => {}); });
      await aim(page, "brakeSim"); await click(page, "brakeSim"); await page.waitForURL(/project=/, { waitUntil: "commit" });
      await page.waitForFunction(() => window.__vt?.reveal?.standIn, null, { polling: 30, timeout: 8000 });
      const now = () => page.evaluate(() => { const i = document.querySelector(".case-tour .card-media > img"); return { behind: i.style.background, there: i.complete, ahead: document.querySelectorAll('link[rel="modulepreload"][href*="three"]').length, over: Boolean(window.__t.over) }; });
      await page.waitForTimeout(900);   // the old limit was 600 ms
      let s = await now();
      assert.ok(!s.over && !s.there && /home-traced-20270206\/brakeSim/.test(s.behind) && s.ahead === 0, JSON.stringify(s));
      await page.mouse.move(700, 500); await page.mouse.wheel(0, 40); await landed(page);
      s = await now(); assert.ok(!s.there && /home-traced-20270206\/brakeSim/.test(s.behind) && s.ahead === 0, `after a scroll: ${JSON.stringify(s)}`);
      letGo(); await page.waitForFunction(() => document.querySelectorAll('link[rel="modulepreload"][href*="three"]').length === 2, null, { polling: 30, timeout: 8000 });
      s = await now(); assert.ok(s.there && s.behind === "", JSON.stringify(s));
      assert.deepEqual(errors, []); await ctx.close();
    });

    await t.test("the cover lands on the cover, and the return on the card where the visitor left", async () => {
      for (const [viewport, key] of [[{ width: 1440, height: 900 }, "telecaster"], [{ width: 1366, height: 650 }, "steering"], [{ width: 1024, height: 768 }, "pool"]]) {
        const { ctx, page, errors } = await open(viewport);
        const name = `${key} at ${viewport.width}x${viewport.height}`;
        await aim(page, key); await stopAt(page, "/case-study.html");
        await click(page, key); await page.waitForURL(/project=/);
        const forward = await gap(page);
        assert.ok(forward.every((d) => Math.abs(d) <= 1), `${name}, forward: ${forward}`);
        await landed(page);
        const left = Number(await page.evaluate(() => sessionStorage.getItem("t-left")));
        assert.ok(left > 0);
        for (const how of ["back", "link"]) {
          await stopAt(page, "/index.html");
          if (how === "back") await page.goBack({ waitUntil: "commit" }); else await page.evaluate(() => document.querySelector('a[href*="#project-"]').click());
          await at(page, "index.html");
          const back = await gap(page);
          assert.ok(back.every((d) => Math.abs(d) <= 1), `${name}, ${how}: ${back}`);
          const now = await page.evaluate((k) => { const r = document.querySelector(`#project-${k} .card-media`).getBoundingClientRect(); return { y: Math.round(scrollY), seen: Math.min(r.bottom, innerHeight) - Math.max(r.top, 0), of: r.height }; }, key);
          if (how === "back") assert.ok(Math.abs(now.y - left) <= 1, `${name}: back at ${now.y}, left at ${left}`);
          assert.ok(now.seen > now.of * 0.9, `${name}, ${how}: the card is on screen`);
          await landed(page); await stopAt(page, "");
          if (how === "back") { await click(page, key); await at(page, "case-study.html"); await landed(page); }
        }
        assert.deepEqual(errors, []);
        await ctx.close();
      }
    });

    await t.test("the cover keeps its size from the flight to the live model, with the tour's modules in time or late; the model is built after the landing", async () => {
      for (const late of [0, 700]) {
        const { ctx, page, errors } = await open({ width: 1440, height: 900 }, { late });
        const asked = new Map();
        page.on("request", (r) => { const u = new URL(r.url()); if (/\.js$/.test(u.pathname)) asked.set(u.pathname, [...(asked.get(u.pathname) || []), u.search]); });
        await aim(page, "telecaster"); await click(page, "telecaster"); await page.waitForURL(/project=/);
        await landed(page);
        await page.waitForFunction(() => window.__caseTour?.getState().ready, null, { timeout: 30000 });
        const r = await page.evaluate(() => ({ low: Math.min(...window.__t.sizes), high: Math.max(...window.__t.sizes), at: window.__t.modelAtLanding, entry: document.documentElement.dataset.vtEntry, drawings: document.querySelectorAll(".case-drawing").length, arrival: document.querySelector(".case-tour .card-media").dataset.arrival ?? "" }));
        assert.ok(r.low > 1.3 && r.high - r.low < 0.001, `modules ${late} ms late: ${JSON.stringify(r)}`);
        assert.deepEqual([r.at, r.entry, r.drawings, r.arrival], [false, "morph", 0, ""]);
        assert.deepEqual([...asked].filter(([, labels]) => new Set(labels).size > 1), [], "a script fetched ahead is not downloaded again under another label");
        assert.deepEqual(errors, []);
        await ctx.close();
      }
    });

    await t.test("Forward to a page whose model is already on screen only cross-fades", async () => {
      const { ctx, page, errors } = await open({ width: 1440, height: 900 });
      await aim(page, "pool"); await click(page, "pool"); await page.waitForURL(/project=/);
      await page.waitForFunction(() => window.__caseTour?.getState().t > 2, null, { timeout: 30000 });
      await page.goBack({ waitUntil: "commit" }); await at(page, "index.html"); await landed(page);
      await page.evaluate(() => history.forward()); await at(page, "case-study.html"); await landed(page);
      const s = await page.evaluate(() => ({ cached: window.__cached, status: document.querySelector(".case-tour .card-media").dataset.status, result: window.__vt.reveal.result, named: document.querySelectorAll("[data-vt-named]").length, morph: document.documentElement.dataset.vtMorph ?? "", playing: window.__caseTour.getState().playing }));
      assert.deepEqual(s, { cached: true, status: "ready", result: "live", named: 0, morph: "", playing: true });
      assert.deepEqual(errors, []);
      await ctx.close();
    });

    await t.test("a card whose object is partly under the header only cross-fades, there and back; one that is clear of it flies", async () => {
      // Every cover has white above its object (the share the rule allows), so the menu is never crossed by a part that was hidden.
      for (const [top, flies, back] of [[-30, false, "card-under-header"], [50, false, "card-under-header"], [58, true, "to-card"]]) {
        const { ctx, page, errors } = await open({ width: 1366, height: 650 }, { block: MODEL });
        await ready(page);
        const place = (y) => page.evaluate((n) => { scrollBy({ top: document.querySelector("#project-ftc .card-media").getBoundingClientRect().top - n, behavior: "instant" }); return document.querySelector("#project-ftc .card-media").getBoundingClientRect().top; }, y);
        await place(top); await page.waitForTimeout(120);
        await click(page, "ftc"); await page.waitForURL(/project=/); await ready(page); await landed(page);
        assert.deepEqual(await page.evaluate(() => [window.__t.vt, window.__t.named]), [true, flies], `card at ${top} px`);
        await page.evaluate(() => { window.__t = null; });
        await page.goBack({ waitUntil: "commit" }); await at(page, "index.html"); await landed(page);
        assert.equal((await reveal(page)).result, back, `card at ${top} px, back`);
        assert.deepEqual(errors, []);
        await ctx.close();
      }
    });

    await t.test("the project page's files are fetched once the pointer is at the cards, and a late page waits half a second", async () => {
      const FILES = /\/(project-data|case-study(-data|-media|-supplements)?)\.(js|css)$/;
      for (const [viewport, files] of [[{ width: 1366, height: 650 }, 6], [{ width: 390, height: 844 }, 0]]) {
        const { ctx, page, errors } = await open(viewport);
        const asked = [];
        page.on("request", (r) => { const u = new URL(r.url()); if (FILES.test(u.pathname)) asked.push(u.pathname + u.search); });
        await aim(page, "steering");
        assert.deepEqual(asked, [], "nothing before that");
        const box = await page.locator("#project-steering .card-media").boundingBox();
        await page.mouse.move(box.x + 40, box.y + 40); await page.mouse.move(box.x + 80, box.y + 60);
        await page.waitForTimeout(900);
        assert.equal(asked.length, files, `${viewport.width} px: ${asked}`);
        if (files) {
          await click(page, "steering"); await page.waitForURL(/project=/); await ready(page);
          const again = await page.evaluate(() => performance.getEntriesByType("resource").map((r) => [new URL(r.name).pathname + new URL(r.name).search, r.deliveryType]));
          for (const file of asked) assert.deepEqual(again.find(([name]) => name === file), [file, "cache"], "used from the cache, under the same label");
        }
        assert.deepEqual(errors, []);
        await ctx.close();
      }
      const { ctx, page, errors } = await open({ width: 1366, height: 650 });
      await ctx.route(/case-study-supplements\.js/, async (r) => { await new Promise((q) => setTimeout(q, 3000)); await r.continue().catch(() => {}); });
      await aim(page, "steering"); await click(page, "steering"); await page.waitForURL(/project=/, { waitUntil: "commit" });
      await page.waitForFunction(() => window.__vt?.reveal, null, { polling: 30 });
      const late = await page.evaluate(() => ({ at: window.__vt.reveal.at, capped: window.__vtBoot.capped, result: window.__vt.reveal.result }));
      assert.ok(late.capped && late.result === "crossfade" && late.at >= 450 && late.at < 1000, JSON.stringify(late));
      assert.deepEqual(errors, []);
      await ctx.close();
    });

    await t.test("Enter, a click in mid-pass with the card's drawing on, a second click, Back in mid-flight, a moving mouse", async () => {
      for (const how of ["enter", "hover", "double", "back", "moving"]) {
        const { ctx, page, errors } = await open({ width: 1440, height: 900 }, { url: how === "hover" ? "index.html" : "index.html?cards=static" });
        await aim(page, "aura");
        const box = await page.locator("#project-aura .card-media").boundingBox(), x = box.x + box.width / 2, y = box.y + box.height / 2;
        if (how === "enter") { await page.focus("#project-aura .card-open"); await page.keyboard.press("Enter"); }
        else {
          await page.mouse.move(x - 40, y); await page.mouse.move(x, y, { steps: 3 });
          if (how === "hover") await page.waitForFunction(() => window.cardExplosions.inspect(document.querySelector("#project-aura"))?.progress > 0.25, null, { timeout: 15000 });
          await page.mouse.down(); await page.mouse.up();
          if (how === "double") { await page.mouse.down().catch(() => {}); await page.mouse.up().catch(() => {}); }
          if (how === "moving") for (let i = 1; i <= 12; i++) { await page.mouse.move(x + 3 * i, y); await page.waitForTimeout(16); }
        }
        await at(page, "case-study.html");
        if (how === "back") {
          await page.waitForFunction(() => window.__t?.ready, null, { polling: 10 });
          await page.goBack({ waitUntil: "commit" });
          await at(page, "index.html");
          await page.waitForTimeout(900);
          const s = await page.evaluate(() => ({ named: document.querySelectorAll("[data-vt-named]").length, morph: document.documentElement.dataset.vtMorph ?? "", y: Math.round(scrollY), left: Number(sessionStorage.getItem("t-left")), cover: getComputedStyle(document.querySelector("#project-aura .card-media > img")).opacity }));
          assert.deepEqual([s.named, s.morph, s.cover], [0, "", "1"], `back in mid-flight: ${JSON.stringify(s)}`);
          assert.ok(s.y > 300);
        } else {
          const r = await reveal(page);
          // A mouse that still moves when the new page is not painted yet makes Chromium drop the transition (page-transitions-20261027.js,
          // header): that visit opens with a cut and its line drawing, as a deep link does. Measured 2027-01-01: from about 30 ms after the click.
          if (how !== "moving" && how !== "double") assert.equal(r.result, "to-stage", `${how}: ${JSON.stringify(r)}`);
          await page.waitForFunction(() => window.__caseTour?.getState().ready, null, { timeout: 30000 });
          const s = await page.evaluate(() => ({ named: document.querySelectorAll("[data-vt-named]").length, morph: document.documentElement.dataset.vtMorph ?? "", hold: Boolean(document.querySelector("#kw-vt-hold")), drawings: document.querySelectorAll(".case-drawing").length, project: new URLSearchParams(location.search).get("project") }));
          assert.deepEqual(s, { named: 0, morph: "", hold: false, drawings: r.result === "to-stage" ? 0 : s.drawings, project: "aura" }, how);
        }
        assert.deepEqual(errors, [], how);
        await ctx.close();
      }
    });

    await t.test("phones, phones on their side, portrait and low windows, reduced motion and ?vt=off never fly", async () => {
      const phone = { isMobile: true, hasTouch: true, deviceScaleFactor: 2 };
      await Promise.all([
        ["a phone", { width: 390, height: 844 }, phone], ["a phone on its side", { width: 844, height: 390 }, phone], ["a large phone on its side", { width: 956, height: 440 }, phone],
        ["a portrait tablet", { width: 768, height: 1024 }, {}], ["a low window", { width: 1280, height: LIMIT - 1 }, {}], ["a narrow window", { width: 600, height: 700 }, {}],
        ["reduced motion", { width: 1440, height: 900 }, { reducedMotion: "reduce" }], ["?vt=off", { width: 1440, height: 900 }, { url: "index.html?cards=static&vt=off" }],
      ].map(async ([name, viewport, options]) => {
        const { ctx, page, errors } = await open(viewport, { ...options, block: MODEL });
        await aim(page, "steering"); await click(page, "steering"); await page.waitForURL(/project=/); await ready(page);
        const s = await page.evaluate(() => ({ named: Boolean(window.__t?.named), hold: window.__vtBoot.hold, entry: document.documentElement.dataset.vtEntry ?? "" }));
        assert.deepEqual(s, { named: false, hold: "", entry: "" }, name);
        assert.deepEqual(errors, [], name);
        await ctx.close();
      }));
    });
  } finally { await browser.close(); await server.close(); }
});
