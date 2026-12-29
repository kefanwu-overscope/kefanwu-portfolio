// The guitar's tour (project-model-tour-education-20270103.js) in Chrome: words large enough, on the stage and clear of the caption; the live drawings the same in
// any order of seeks; the same pixels again; the end is the first picture; less motion and ?story=classic; the 3D page runs it too;
// no error on the console; how much is loaded before it starts. The numbers and the words are tools/room-tests/model-tour-education.test.mjs.
//
//   node --test tools/hero-tests/model-tour-education.test.cjs
//   (Playwright with Chrome: set PLAYWRIGHT_MODULE to its folder if it is not resolvable as "playwright". Without it: skipped.)
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
let chromium = null;
try { ({ chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright")); } catch (e) { /* skipped below */ }
const { launch, serve } = chromium ? require("../model-tour/line-tour/shoot.cjs") : {};
const skip = chromium ? false : "Playwright is not available (set PLAYWRIGHT_MODULE)";
const quiet = (errors) => errors.filter((line) => !/THREE\.WebGLProgram: Program Info Log|warning X4122/.test(line));
let site, browser;
test.before(async () => { if (!chromium) return; site = await serve(); browser = await launch(); });
test.after(async () => { await browser?.close(); await site?.close(); });

// The model under the words: everything but the stage is hidden, the caption too, and the pixels its lines stand on are read, four moments a second through the whole tour. Any that is not the page's
// white is a part of the model (or of the drawing) that the words would be printed on. (SWEEP=1440x900 for one size alone.)
const linesBox = (page, t) => page.evaluate(async (at) => {
  window.__caseTour.pause(); window.__caseTour.seekTime(at); for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const n of document.querySelectorAll(".tour-caption .tour-title, .tour-caption .tour-line")) {
    let o = n.textContent ? 1 : 0; for (let e = n; e && !e.classList.contains("case-tour"); e = e.parentElement) { const s = getComputedStyle(e); o *= s.display === "none" ? 0 : Number(s.opacity); }
    if (o < 0.05) continue; const r = document.createRange(); r.selectNodeContents(n); const b = r.getBoundingClientRect(); x0 = Math.min(x0, b.left); y0 = Math.min(y0, b.top); x1 = Math.max(x1, b.right); y1 = Math.max(y1, b.bottom);
  }
  return x1 > x0 ? { x: x0 - 6, y: y0 - 4, width: x1 - x0 + 12, height: y1 - y0 + 8 } : null;
}, t);
const marked = (page, png) => page.evaluate(async (d) => { const i = await createImageBitmap(await (await fetch(`data:image/png;base64,${d}`)).blob()), c = new OffscreenCanvas(i.width, i.height), g = c.getContext("2d"); g.drawImage(i, 0, 0); const p = g.getImageData(0, 0, c.width, c.height).data; let n = 0; for (let k = 0; k < p.length; k += 4) if (Math.min(p[k], p[k + 1], p[k + 2]) < 246) n++; return n; }, png);
test("the model never stands under the caption: every quarter of a second, three wide layouts", { skip }, async (t) => {
  const sizes = process.env.SWEEP ? process.env.SWEEP.split(",") : ["1440x900", "1280x800", "1024x768"];
  const sweep = (size) => t.test(size, async () => {
    const [width, height] = size.split("x").map(Number), context = await browser.newContext({ viewport: { width, height }, isMobile: width < 700, hasTouch: width < 700 }), page = await context.newPage(), hits = []; let looked = 0;
    try {
      await page.goto(`${site.base}/case-study.html?project=education`); await ready(page); await page.addStyleTag({ content: "body * { visibility: hidden !important; } .tour-stage, .tour-stage *:not(.tour-caption, .tour-caption *) { visibility: visible !important; }" });
      const beats = await page.evaluate(() => window.__caseTour.timeline.beats.map(({ id, start, end }) => ({ id, start, end })));
      assert.ok(await marked(page, (await (await page.$(".tour-stage")).screenshot({ scale: "css" })).toString("base64")) > 2000, "the model itself is seen");
      for (let at = 0; at < beats.at(-1).end; at += 0.25) { const box = await linesBox(page, at); if (!box) continue; looked++; const n = await marked(page, (await page.screenshot({ clip: box, scale: "css" })).toString("base64")), beat = beats.find((b) => at < b.end); if (n) hits.push(`${beat.id} ${(at - beat.start).toFixed(2)} s: ${n} px`); }
      assert.ok(looked > 250, `${looked} moments with words`); assert.deepEqual(hits, []);
    } finally { await context.close(); }
  });
  for (const size of sizes) await sweep(size);
});
const ready = (page) => page.waitForFunction(() => window.__caseTour?.getState().ready, null, { timeout: 60000 });
const go = (page, t) => page.evaluate(async (at) => { window.__caseTour.pause(); window.__caseTour.seekTime(at); for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame); }, t);
const seen = (page) => page.evaluate(() => {
  const stage = document.querySelector(".tour-stage").getBoundingClientRect(), clear = (node) => { let o = 1; for (let n = node; n && n.nodeType === 1 && !n.classList.contains("case-tour"); n = n.parentElement) { const s = getComputedStyle(n); if (s.display === "none") return 0; o *= Number(s.opacity); } return o; };
  const at = (b) => ({ x0: b.left - stage.left, x1: b.right - stage.left, y0: b.top - stage.top, y1: b.bottom - stage.top });
  const told = [...document.querySelectorAll(".tour-live text")].filter((n) => n.textContent && clear(n) > 0.4).map((n) => ({ text: n.textContent, size: parseFloat(getComputedStyle(n).fontSize), ...at(n.getBoundingClientRect()) }));
  const lines = [...document.querySelectorAll(".tour-caption .tour-title, .tour-caption .tour-line")].filter((n) => n.textContent && clear(n) > 0.05).map((n) => { const r = document.createRange(); r.selectNodeContents(n); return at(r.getBoundingClientRect()); });
  const live = [...document.querySelectorAll(".tour-live > *")].filter((n) => clear(n) > 0.02).map((n) => `${n.localName} ${[...n.attributes].filter((a) => a.name !== "data-look").map((a) => a.value).join("|")} ${n.textContent}`).join("\n");
  return { told, lines, live, w: stage.width, h: stage.height };
});
const meet = (a, b) => a.x0 < b.x1 - 1 && a.x1 > b.x0 + 1 && a.y0 + 3 < b.y1 && a.y1 - 3 > b.y0;
const pixels = async (page) => (await (await page.$(".tour-stage")).screenshot({ type: "png" })).toString("base64");
const differ = (page, a, b) => page.evaluate(async ([one, two]) => {
  const read = async (d) => { const i = await createImageBitmap(await (await fetch(`data:image/png;base64,${d}`)).blob()), c = new OffscreenCanvas(i.width, i.height), g = c.getContext("2d"); g.drawImage(i, 0, 0); return g.getImageData(0, 0, c.width, c.height).data; };
  const p = await read(one), q = await read(two); let over = 0; for (let i = 0; i < p.length; i += 4) if (Math.max(Math.abs(p[i] - q[i]), Math.abs(p[i + 1] - q[i + 1]), Math.abs(p[i + 2] - q[i + 2])) > 8) over++; return over;
}, [a, b]);

for (const size of ["1440x900", "390x844x2", "768x1024", "320x568x2"]) test(`at ${size}: words to read, on the stage, clear of the caption; the same picture in any order; no error`, { skip }, async () => {
  const [width, height, scale = 1] = size.split("x").map(Number), errors = [], context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, isMobile: width < 700, hasTouch: width < 700 }), page = await context.newPage();
  page.on("pageerror", (e) => errors.push(String(e))); page.on("console", (m) => { if (["error", "warning"].includes(m.type())) errors.push(m.text()); });
  try {
    await page.goto(`${site.base}/case-study.html?project=education`); await ready(page);
    const beats = await page.evaluate(() => window.__caseTour.timeline.beats.map(({ id, start, end, holdTime }) => ({ id, start, end, holdTime }))), kept = new Map();
    for (const beat of beats) await go(page, beat.holdTime); // (every step once: a first draw takes longer than four frames)
    for (const beat of beats) for (const t of [beat.holdTime, beat.start + 0.4 * (beat.end - beat.start), beat.start + 0.75 * (beat.end - beat.start)]) {
      await go(page, t); const now = await seen(page), where = `${beat.id} ${(t - beat.start).toFixed(2)} s`;
      for (const word of now.told) { assert(word.size >= 11, `${where}: ${word.text} ${word.size} px`); assert(word.x0 >= -1 && word.x1 <= now.w + 1 && word.y0 >= -1 && word.y1 <= now.h + 1, `${where}: ${word.text} leaves the stage ${JSON.stringify(word)}`); for (const line of now.lines) assert(!meet(word, line), `${where}: ${word.text} on the caption`); }
      now.told.forEach((a, i) => now.told.slice(i + 1).forEach((b) => assert(!meet(a, b), `${where}: ${a.text} on ${b.text}`)));
      if (beat.id === "trials" && t === beat.holdTime) assert.deepEqual(now.told.map(w => w.text), ["First kit: ages 8 and 9", "~10 min", "Too easy, so we added steps", "Second kit: grades 8 and 9", "~45 min", "The right level"]);
      if (beat.id === "bags" && t === beat.holdTime) assert.deepEqual(now.told.map(w => w.text).sort(), ["1","2","A","B","C","D","E"]); // (the bags come one by one: the order in the page is the order they were first seen in)
      kept.set(t, now.live);
    }
    for (const t of [...kept.keys()].reverse()) { await go(page, t); assert.equal((await seen(page)).live, kept.get(t), `${t.toFixed(2)} s, reached backwards`); }
    // Probe the actual mesh extents in the shots where the old camera
    // clipped active parts. The long neck can leave the picture sideways.
    const probes = [[16.9,["bag1_film","baseplate"]],[26,["body","baseplate","pickguard_edge"]],
      [34.5,["body","control_plate","jack_barrel"]],[45,["body","control_plate","baseplate"]],
      [68.5,["body","protection"]],[76.68,["pickguard_edge"]]];
    for(const [t,names] of probes){
      await go(page,t);
      const boxes=await page.evaluate(keys=>keys.map(key=>{
        const r=window.__caseTourRender;
        return r.partVisible(key)?r.partBox(key,true):null;
      }),names);
      boxes.forEach((b,i)=>assert.ok(b&&Math.min(b.x0,b.y0,b.stage.width-b.x1,b.stage.height-b.y1)>0,
        names[i]+' at '+t+' s '+JSON.stringify(b)));
    }
    const signal = beats.find((b) => b.id === "signal").holdTime, end = beats.at(-1).end;
    await go(page, signal); const one = await pixels(page); await go(page, 0); const first = await pixels(page); await go(page, end); assert.ok(await differ(page, first, await pixels(page)) < 60, "the end is the first picture"); await go(page, signal); assert.ok(await differ(page, one, await pixels(page)) < 60, "the same moment again");
    for(const t of [13.2,38,45,65.4,68.5,74.5,77]){
      await go(page,t);
      const before=await pixels(page);
      await go(page,t+2);await go(page,t);
      assert.ok(await differ(page,before,await pixels(page))<60,'reverse pixels at '+t);
    }
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, "no sideways scroll"); assert.deepEqual(quiet(errors), []);
  } finally { await context.close(); }
});

test("less motion: it stands still at each step; ?story=classic has no tour; the 3D page runs it; the first load", { skip }, async () => {
  const still = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" }), a = await still.newPage();
  await a.goto(`${site.base}/case-study.html?project=education`); await ready(a); const t0 = await a.evaluate(() => window.__caseTour.getState().t); assert.ok(Number.isFinite(t0)); await a.waitForTimeout(900); assert.equal(await a.evaluate(() => window.__caseTour.getState().t), t0, "nothing plays"); await still.close();
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } }), page = await context.newPage(), errors = [], sizes = new Map();
  page.on("pageerror", (e) => errors.push(String(e))); page.on("response", async (r) => { try { sizes.set(new URL(r.url()).pathname, (await r.body()).length); } catch (e) { /* gone */ } });
  await page.goto(`${site.base}/project-3d.html?project=education`); await ready(page);
  const own = [...sizes].filter(([name]) => /education|model-tour-edu|finishes-guitar/.test(name)), total = own.reduce((sum, [, n]) => sum + n, 0); console.log(`# before the start: ${own.length} files of its own, ${total} bytes`); assert.ok(total < 2.4e6, `${total}`);
  await page.goto(`${site.base}/case-study.html?project=education&story=classic`); await page.waitForTimeout(1500); assert.equal(await page.evaluate(() => Boolean(window.__caseTour)), false); assert.deepEqual(errors, []); await context.close();
});
