// jA/Cket's tour (project-model-tour-jacket-20270113.js) in Chrome: what a visitor reads is at least 11 px, on the
// stage and clear of the words beside it; both results of the thermal model stand on the chart, on a phone too; the curve has its
// fourteen readings; the two flows' lines start on the pump and on a radiator fan; any order of seeks gives the same picture, and the
// end is the first picture; less motion, no WebGL and ?story=classic have their own way through the same story; the 3D page runs it too.
// The numbers and the words are tools/room-tests/model-tour-jacket.test.mjs.
//
//   node --test tools/hero-tests/model-tour-jacket.test.cjs
//   (Playwright with Chrome: set PLAYWRIGHT_MODULE to its folder if it is not resolvable as "playwright". Without it: skipped.)
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
let chromium = null;
try { ({ chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright")); } catch (e) { /* skipped below */ }
const { open, serve } = chromium ? require("../model-tour/jacket-tour/shoot.cjs") : {};
const skip = chromium ? false : "Playwright is not available (set PLAYWRIGHT_MODULE)";
const SIZES = ["1440x900", "390x844x3", "320x568x2", "768x1024x2", "1024x768", "1280x800"];
const quiet = (errors) => errors.filter((line) => !/THREE\.WebGLProgram: Program Info Log/.test(line)); // (the live steering tour prints this compiler's note too)

// Every word the tools show now: where it is on the stage, how large, how clear.
const wordsOf = (page) => page.evaluate(() => {
  const stage = document.querySelector(".tour-stage").getBoundingClientRect(), caption = document.querySelector(".tour-caption").getBoundingClientRect();
  const clear = (node) => { let o = 1; for (let n = node; n && n.nodeType === 1 && !n.classList.contains("case-tour"); n = n.parentElement) { const s = getComputedStyle(n); if (s.display === "none") return 0; o *= Number(s.opacity); } return o; };
  const whole = (window.__caseTourRender.toolState()?.charts || []).some((chart) => chart.panel?.whole && chart.f > 0.4 && chart.left > 0.4); // (on a very low stage the chart has it to itself: a white sheet lies over the model and its names)
  const told = [...document.querySelectorAll(whole ? ".tour-jacket-charts text" : ".tour-toolkit text, .tour-jacket-charts text")].filter((n) => n.textContent && clear(n) > 0.05).map((n) => { const b = n.getBoundingClientRect(); return { text: n.textContent, size: parseFloat(getComputedStyle(n).fontSize), x0: b.left - stage.left, x1: b.right - stage.left, y0: b.top - stage.top, y1: b.bottom - stage.top, name: n.dataset.tool === "label" }; });
  const lines = [...document.querySelectorAll(".tour-caption .tour-title, .tour-caption .tour-line, .tour-caption .tour-eyebrow")].filter((n) => n.textContent && getComputedStyle(n).display !== "none").map((n) => { const range = document.createRange(); range.selectNodeContents(n); const b = range.getBoundingClientRect(); return { x0: b.left - stage.left, x1: b.right - stage.left, y0: b.top - stage.top, y1: b.bottom - stage.top }; });
  return { told, lines, stage: { w: stage.width, h: stage.height }, caption: { x0: caption.left - stage.left, x1: caption.right - stage.left, y0: caption.top - stage.top } };
});
// What the SVG layer and the words show now, as markup: every node on show with its attributes (what is hidden keeps old numbers).
const shownLayer = (page) => page.evaluate(() => {
  const seen = (node) => {
    if (node.nodeType !== 1) return node.nodeType === 3 ? node.data : "";
    const { display, opacity } = getComputedStyle(node);
    return display === "none" || Number(opacity) === 0 || (node.localName === "text" && !node.textContent) ? "" : `<${node.localName} ${[...node.attributes].map((a) => `${a.name}="${a.value}"`).sort().join(" ")}>${[...node.childNodes].map(seen).join("")}`;
  };
  return [".tour-overlay", ".tour-caption"].map((name) => seen(document.querySelector(name))).join("\n");
});
const meet = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
// The stage as drawn, in device pixels, read back in the page.
const shot = async (tour) => (await tour.page.screenshot({ scale: "device", clip: tour.clip })).toString("base64");
const compare = (page, a, b) => page.evaluate(async ([one, two]) => {
  const read = async (data) => { const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob()), c = new OffscreenCanvas(image.width, image.height), g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(image, 0, 0); return g.getImageData(0, 0, c.width, c.height).data; };
  const p = await read(one), q = await read(two); let max = 0, over = 0;
  for (let i = 0; i < p.length; i += 4) { const d = Math.max(Math.abs(p[i] - q[i]), Math.abs(p[i + 1] - q[i + 1]), Math.abs(p[i + 2] - q[i + 2])); max = Math.max(max, d); if (d > 8) over++; }
  return { max, over };
}, [a, b]);

for (const size of SIZES) test(`at ${size}: words to read, clear of the caption; both results of the model; fourteen readings; the same stage in any order`, { skip }, async () => {
  const tour = await open(size), { page, beats, seek, frames } = tour;
  tour.clip = await tour.clip();
  try {
    const timeline = await page.evaluate(() => window.__caseTour.timeline.beats.map(({ id, start, end, holdTime, caption, captionAgain, captionLast }) => ({ id, start, end, holdTime, caption, captionAgain, captionLast })));
    const go = async (t) => { await seek(t); await frames(4); }, layer = () => shownLayer(page), phone = await page.evaluate(() => getComputedStyle(document.querySelector(".tour-caption")).position !== "absolute");
    const times = timeline.slice(0, -1).flatMap(({ start, end, holdTime }) => [holdTime, start + 0.35 * (end - start), start + 0.62 * (end - start), start + 0.8 * (end - start)]), kept = new Map();
    for (const time of times) {
      await go(time);
      const { told, lines, stage } = await wordsOf(page);
      for (const word of told) {
        assert(word.size >= 11, `${word.text}: ${word.size} px`);
        for (const line of lines) assert(!meet(word, line), `${word.text} at ${time.toFixed(2)} s touches the caption: ${JSON.stringify([word, line])}`);
        assert(word.x0 >= -1 && word.x1 <= stage.w + 1 && word.y0 >= -1 && word.y1 <= stage.h + 1, `${word.text} at ${time.toFixed(2)} s leaves the stage: ${JSON.stringify(word)}`);
      }
      told.forEach((a, i) => told.slice(i + 1).forEach((b) => assert(!meet({ ...a, y0: a.y0 + 3, y1: a.y1 - 3, x0: a.x0 + 1, x1: a.x1 - 1 }, b), `${a.text} on ${b.text} at ${time.toFixed(2)} s: ${JSON.stringify([a, b])}`)));
      kept.set(time, await layer());
    }
    for (const time of [...times].reverse().filter((unused, k) => k % 3 !== 1)) { await go(time); assert.equal(await layer(), kept.get(time), `${time.toFixed(2)} s, reached backwards`); }
    // The words of a line are whole: nothing of a caption is cut off by its box.
    for (const { id, caption, captionAgain, captionLast } of timeline) for (const [a, b] of [caption, captionAgain, captionLast].filter(Boolean)) {
      await go((a + b) / 2); const box = await page.evaluate(() => { const c = document.querySelector(".tour-caption").getBoundingClientRect(), line = document.querySelector(".tour-line").getBoundingClientRect(), title = document.querySelector(".tour-title").textContent; return { over: line.bottom - c.bottom, title }; });
      assert(!phone || box.over <= 0.5, `${id}: "${box.title}" runs ${box.over.toFixed(1)} px out of its box`);
    }
    const chartAt = async (id, kind) => { await go(timeline.find((beat) => beat.id === id).holdTime); return (await page.evaluate(() => window.__caseTourRender.toolState())).charts.find((chart) => chart.kind === kind); };
    const runs = await chartAt("model", "runs"); assert(runs, "the model's chart stands"); assert.deepEqual(["measured", "untuned", "tuned"].map((name) => runs.marks.filter((mark) => mark.name === name && mark.shown > 0.99).length), [4, 4, 4], "all twelve results, on every stage");
    const said = (await wordsOf(page)).told.map((word) => word.text); for (const name of ["Measured", "Raw model", "Corrected model"]) assert(said.includes(name), `${name} is named`);
    await go(timeline.find((beat) => beat.id === "test").start + 11.5); const curve = (await page.evaluate(() => window.__caseTourRender.toolState())).charts.find((chart) => chart.kind === "curve"); assert.equal(curve?.pen.passed, 13, "the pen has passed all fourteen readings");
    // Where the two flows are named the part under the line's start is the one named.
    await go(timeline.find((beat) => beat.id === "floors").start + 4.2);
    const flows = (await page.evaluate(() => window.__caseTourRender.toolState())).painted.filter((item) => item.kind === "mark" && /L\/min|CFM/.test(item.label?.text || ""));
    assert.deepEqual(flows.map((item) => item.label.text), ["at least 0.74 L/min", "at least 37.3 CFM"]); const dots = flows.map((item) => item.strokes[0][0].slice(0, 2)); for (const [k, part] of [/^Pump/, /^Radiator fan/].entries()) { const hit = await page.evaluate(([x, y]) => window.__caseTourRender.pick(x, y), dots[k]); assert.match(hit?.name || "nothing", part, `the ${k ? "air" : "water"}'s flow starts on it at ${size}: ${JSON.stringify([dots[k], hit])}`); }
    // The end is the first picture again.
    await go(0); const first = await shot(tour); await go(timeline.at(-1).end - 1e-4); const { over, max } = await compare(page, first, await shot(tour)); assert(over <= 60, `the end is not the start: ${over} pixels, by up to ${max}`);
    assert.deepEqual(quiet(tour.errors), []);
  } finally { await tour.close(); }
});

test("less motion: a still picture a step, with its chart whole", { skip }, async () => {
  const tour = await open("1440x900", { still: true }), { page, seek, frames } = tour;
  try {
    const hold = await page.evaluate(() => window.__caseTour.timeline.beats.find((beat) => beat.id === "test").holdTime); await seek(hold); await frames(4);
    assert.equal((await page.evaluate(() => window.__caseTourRender.toolState())).charts.find((chart) => chart.kind === "curve").pen.passed, 13);
    assert.deepEqual(quiet(tour.errors), []);
  } finally { await tour.close(); }
});

test("without WebGL: the cover and the fourteen steps as text, no model asked for; ?story=classic asks for no tour; the 3D page runs the tour", { skip }, async () => {
  const site = await serve(); let browser = await chromium.launch({ channel: "chrome", args: ["--disable-webgl", "--disable-webgl2"] });
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } }), page = await context.newPage(), asked = [], errors = [];
    page.on("request", (request) => asked.push(request.url())); page.on("pageerror", (error) => errors.push(String(error)));
    await page.goto(`${site.base}/case-study.html?project=jacket`, { waitUntil: "load" }); await page.waitForTimeout(2500);
    const bare = await page.evaluate(() => ({ mode: document.querySelector(".case-animation-host").dataset.tourMode, said: document.querySelector("#tour-instructions").textContent, steps: [...document.querySelectorAll(".tour-beats li")].filter((li) => li.getBoundingClientRect().height > 0).map((li) => li.textContent.replace(/\s+/g, " ").trim()) }));
    assert.equal(bare.mode, "static"); assert.equal(bare.steps.length, 14); assert.match(bare.said, /steps of the heated and cooled jacket model, in two chapters, Design \(nine steps\) and Fabrication \(five steps\), are listed below/);
    for (const both of [/1\.5 to 27°C above the measured maximum/, /The raw model ran too hot/, /One fixed correction per run/, /Minimum flows/, /Measured/]) assert(bare.steps.some((step) => both.test(step)), `the text steps say ${both}`);
    assert.equal(asked.filter((url) => /studio-motion\/jacket/.test(url)).length, 0); assert.deepEqual(errors, []);
    await browser.close(); browser = await chromium.launch({ channel: "chrome", args: ["--ignore-gpu-blocklist"] });
    const again = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage(), wanted = []; again.on("request", (request) => wanted.push(request.url())); again.on("pageerror", (error) => errors.push(String(error)));
    await again.goto(`${site.base}/case-study.html?project=jacket&story=classic`, { waitUntil: "load" }); await again.waitForTimeout(2500);
    assert.equal(wanted.filter((url) => /project-model-tour-jacket/.test(url)).length, 0, "the pinned story has no tour"); assert.equal(await again.evaluate(() => Boolean(window.__caseTour)), false);
    await again.goto(`${site.base}/project-3d.html?project=jacket`, { waitUntil: "load" }); await again.waitForFunction(() => window.__caseTour?.getState().playing && window.__caseTour.getState().t > 1, null, { timeout: 60000 });
    assert.equal(await again.evaluate(() => window.__caseTour.timeline.beats.length), 14); assert.deepEqual(errors, []);
  } finally { await browser.close(); await site.close(); }
});
