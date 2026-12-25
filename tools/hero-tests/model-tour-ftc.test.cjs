// FTC robot's tour (project-model-tour-ftc-20270102.js) in Chrome: words large enough, on the stage and clear of the caption; any order of seeks gives the same
// picture; the end is the first picture; less motion and ?story=classic; the 3D page runs it too; no error on the console; how much is loaded before it starts.
// The numbers and the words are tools/room-tests/model-tour-ftc.test.mjs.
//
//   node --test tools/hero-tests/model-tour-ftc.test.cjs
//   (Playwright with Chrome: set PLAYWRIGHT_MODULE to its folder if it is not resolvable as "playwright". Without it: skipped.)
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
let chromium = null;
try { ({ chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright")); } catch (e) { /* skipped below */ }
const { launch, open, serve } = chromium ? require("../model-tour/line-tour/shoot.cjs") : {};
const skip = chromium ? false : "Playwright is not available (set PLAYWRIGHT_MODULE)";
const quiet = (errors) => errors.filter((line) => !/THREE\.WebGLProgram: Program Info Log|warning X4122/.test(line));
let site, browser;
test.before(async () => { if (!chromium) return; site = await serve(); browser = await launch(); });
test.after(async () => { await browser?.close(); await site?.close(); });

const ready = (page) => page.waitForFunction(() => window.__caseTour?.getState().ready, null, { timeout: 60000 });
const go = (page, t) => page.evaluate(async (at) => { window.__caseTour.pause(); window.__caseTour.seekTime(at); for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame); }, t);
const seen = (page) => page.evaluate(() => {
  const stage = document.querySelector(".tour-stage").getBoundingClientRect(), clear = (node) => { let o = 1; for (let n = node; n && n.nodeType === 1 && !n.classList.contains("case-tour"); n = n.parentElement) { const s = getComputedStyle(n); if (s.display === "none") return 0; o *= Number(s.opacity); } return o; };
  const at = (b) => ({ x0: b.left - stage.left, x1: b.right - stage.left, y0: b.top - stage.top, y1: b.bottom - stage.top });
  const told = [...document.querySelectorAll(".tour-overlay text")].filter((n) => n.textContent && clear(n) > 0.4).map((n) => ({ text: n.textContent, size: parseFloat(getComputedStyle(n).fontSize), ...at(n.getBoundingClientRect()) }));
  const lines = [...document.querySelectorAll(".tour-caption .tour-title, .tour-caption .tour-line")].filter((n) => n.textContent && clear(n) > 0.05).map((n) => { const r = document.createRange(); r.selectNodeContents(n); return at(r.getBoundingClientRect()); });
  const live = [...document.querySelectorAll(".tour-live > *, .ftc-callout > *")].filter((n) => clear(n) > 0.02).map((n) => `${n.localName} ${[...n.attributes].filter((a) => a.name !== "data-look").map((a) => a.value).join("|")} ${n.textContent}`).join("\n");
  return { told, lines, live, w: stage.width, h: stage.height };
});
const meet = (a, b) => a.x0 < b.x1 - 1 && a.x1 > b.x0 + 1 && a.y0 + 3 < b.y1 && a.y1 - 3 > b.y0;
const pixels = async (page) => (await (await page.$(".tour-stage")).screenshot({ type: "png" })).toString("base64");
const differ = (page, a, b) => page.evaluate(async ([one, two]) => {
  const read = async (d) => { const i = await createImageBitmap(await (await fetch(`data:image/png;base64,${d}`)).blob()), c = new OffscreenCanvas(i.width, i.height), g = c.getContext("2d"); g.drawImage(i, 0, 0); return g.getImageData(0, 0, c.width, c.height).data; };
  const p = await read(one), q = await read(two); let over = 0; for (let i = 0; i < p.length; i += 4) if (Math.max(Math.abs(p[i] - q[i]), Math.abs(p[i + 1] - q[i + 1]), Math.abs(p[i + 2] - q[i + 2])) > 8) over++; return over;
}, [a, b]);

for (const size of ["1440x900", "390x844x3", "768x1024", "320x568x2"]) test(`at ${size}: words to read, on the stage, clear of the caption; the same picture in any order; no error`, { skip }, async () => {
  const [width, height, scale = 1] = size.split("x").map(Number), errors = [], context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, isMobile: width < 700, hasTouch: width < 700 }), page = await context.newPage();
  page.on("pageerror", (e) => errors.push(String(e))); page.on("console", (m) => { if (["error", "warning"].includes(m.type())) errors.push(m.text()); });
  try {
    await page.goto(`${site.base}/case-study.html?project=ftc`); await ready(page);
    const beats = await page.evaluate(() => window.__caseTour.timeline.beats.map(({ id, start, end, holdTime }) => ({ id, start, end, holdTime }))), kept = new Map();
    for (const beat of beats) await go(page, beat.holdTime); // (every step once: a first draw takes longer than four frames)
    for (const beat of beats) for (const t of [beat.holdTime, beat.start + 0.4 * (beat.end - beat.start), beat.start + 0.75 * (beat.end - beat.start)]) {
      await go(page, t); const now = await seen(page), where = `${beat.id} ${(t - beat.start).toFixed(2)} s`;
      for (const word of now.told) { assert(word.size >= 11, `${where}: ${word.text} ${word.size} px`); assert(word.x0 >= -1 && word.x1 <= now.w + 1 && word.y0 >= -1 && word.y1 <= now.h + 1, `${where}: ${word.text} leaves the stage ${JSON.stringify(word)}`); for (const line of now.lines) assert(!meet(word, line), `${where}: ${word.text} on the caption`); }
      now.told.forEach((a, i) => now.told.slice(i + 1).forEach((b) => assert(!meet(a, b), `${where}: ${a.text} on ${b.text}`)));
      kept.set(t, now.live);
    }
    for (const t of [...kept.keys()].reverse()) { await go(page, t); assert.equal((await seen(page)).live, kept.get(t), `${t.toFixed(2)} s, reached backwards`); }
    const labels={reach:'kneeB',grip:'jaw1',exchange:'claw',cascade:'slide1',drive:'wheelFL',base:'motors',rails:'rail2'};
    for (const [id,group] of Object.entries(labels)) {
      const beat=beats.find(b=>b.id===id);
      await go(page,beat.holdTime);
      const hit=await page.evaluate(()=>{
        const label=document.querySelector('.ftc-callout'),p=label.querySelector('circle');
        const x=+p.getAttribute('cx'),y=+p.getAttribute('cy');
        const name=window.__caseTourRender.pick(x,y)?.name;
        return [label.style.display,label.style.opacity,name?.split('_')[0],label.querySelector('path').getTotalLength()];
      });
      assert.ok(hit[0]!=='none'&&+hit[1]>.5&&hit[2]===group&&hit[3]<=60,id+' label: '+JSON.stringify(hit));
    }
    const hook = beats.find((b) => b.id === "exchange").holdTime, end = beats.at(-1).end;
    await go(page, hook); const one = await pixels(page); await go(page, 0); const first = await pixels(page); await go(page, end); assert.ok(await differ(page, first, await pixels(page)) < 60, "the end is the first picture"); await go(page, hook); assert.ok(await differ(page, one, await pixels(page)) < 60, "the same moment again");
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, "no sideways scroll"); assert.deepEqual(quiet(errors), []);
  } finally { await context.close(); }
});

test("less motion: it stands still at each step; ?story=classic has no tour; the 3D page runs it; the first load", { skip }, async () => {
  const still = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" }), a = await still.newPage();
  await a.goto(`${site.base}/case-study.html?project=ftc`); await ready(a); assert.equal(await a.evaluate(() => window.__caseTour.getState().playing), false); const t0 = await a.evaluate(() => window.__caseTour.getState().t); await a.waitForTimeout(900); assert.equal(await a.evaluate(() => window.__caseTour.getState().t), t0, "nothing plays"); await still.close();
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } }), page = await context.newPage(), errors = [], sizes = new Map();
  page.on("pageerror", (e) => errors.push(String(e))); page.on("response", async (r) => { try { sizes.set(new URL(r.url()).pathname, (await r.body()).length); } catch (e) { /* gone */ } });
  await page.goto(`${site.base}/project-3d.html?project=ftc`); await ready(page); await page.waitForFunction(()=>window.__caseTour.getState().t>.2);
  const own = [...sizes].filter(([name]) => /ftc-|ftc\./.test(name)), total = own.reduce((sum, [, n]) => sum + n, 0); console.log(`# before the start: ${own.length} files of its own, ${total} bytes`); assert.ok(total < 2.4e6, `${total}`);
  await page.goto(`${site.base}/case-study.html?project=ftc&story=classic`); await page.waitForTimeout(1500); assert.equal(await page.evaluate(() => Boolean(window.__caseTour)), false); assert.deepEqual(errors, []); await context.close();
});
