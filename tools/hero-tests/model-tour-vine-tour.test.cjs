// The vine robot's new tour (project-model-tour-vineRobot-20261223.js) in Chrome, in the real page (tools/model-tour/vine-sample/serve.cjs
// serves the files as they are): fourteen beats in two chapters; at every beat's hold its words and its
// labels stand in the stage, large enough and clear of one another; the parts that stand are not cut off by the picture's edge; every
// moment looks the same whichever way it is come to, also after a beat that took the robot off the stage; nothing fails to load.
//
//   node --test tools/hero-tests/model-tour-vine-tour.test.cjs     (Playwright with Chrome: PLAYWRIGHT_MODULE; skipped without. About 2 minutes.)
// The whole of it played in real time, and many more moments compared: tools/model-tour/vine-sample/play.cjs.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
let there = true;
try { require(process.env.PLAYWRIGHT_MODULE || "playwright-core"); } catch (e) { there = false; }
const skip = there ? false : "Playwright is not available";
// Beats whose hold is a view into something larger than the picture: the machine's bed, and in a narrow one the air line, which comes in from the right.
const INTO = { "1486x750": ["waterjet", "air"], "768x1024x2": ["waterjet", "air"], "390x844x3": ["waterjet", "air"], "320x568x2": ["waterjet", "air"] };

for (const size of Object.keys(INTO)) test(`The whole tour at ${size}: words and labels in the stage, nothing that stands cut off`, { skip, timeout: 420000 }, async () => {
  const { open } = require("../model-tour/vine-sample/shoot.cjs"), { page, errors, beats, frames, close } = await open(size);
  try {
    assert.equal(beats.length, 14);
    const chapters = await page.evaluate(() => [...document.querySelectorAll(".tour-chapter")].map((n) => n.textContent.trim()).filter(Boolean));
    assert.deepEqual([...new Set(chapters)].slice(0, 2), ["Design", "Fabrication"]);
    for (const [k, { id }] of beats.entries()) {
      await page.evaluate((beat) => window.__caseTour.seekBeat(beat), k); await page.waitForTimeout(350); await frames(4);
      const seen = await page.evaluate(() => {
        const round = (n) => { const b = n.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; }, shown = (n) => { for (let e = n; e && e !== document.body; e = e.parentElement) { const s = getComputedStyle(e); if (Number(s.opacity) < 0.5 || s.visibility === "hidden" || s.display === "none") return false; } return true; };
        const texts = (root, pick) => [...document.querySelectorAll(root)].filter((n) => shown(n) && n.textContent.trim() && n.getBoundingClientRect().width).map((n) => ({ text: n.textContent.trim(), size: parseFloat(getComputedStyle(n).fontSize), box: round(n) }));
        return { stage: round(document.querySelector(".tour-stage")), frame: round(document.querySelector(".tour-frame")), words: texts(".tour-caption .tour-eyebrow, .tour-caption .tour-title, .tour-caption .tour-line"), labels: texts(".tour-overlay text") };
      });
      // (an upright screen has the words under the picture, in the same frame)
      const inside = ({ box }, stage) => box[0] >= stage[0] - 0.5 && box[2] <= stage[2] + 0.5 && box[1] >= stage[1] - 0.5 && box[3] <= stage[3] + 0.5;
      assert.ok(seen.words.length, `${id}: no words at its hold`);
      for (const [word, stage] of [...seen.words.map((word) => [word, seen.frame]), ...seen.labels.map((label) => [label, seen.stage])]) { assert.ok(inside(word, stage), `${id}: "${word.text}" is outside the stage: ${word.box.map(Math.round)} in ${stage.map(Math.round)}`); assert.ok(word.size >= 10.9, `${id}: "${word.text}" at ${word.size} px`); }
      for (const [i, a] of seen.labels.entries()) for (const b of seen.labels.slice(i + 1)) assert.ok(a.box[2] <= b.box[0] || b.box[2] <= a.box[0] || a.box[3] <= b.box[1] || b.box[3] <= a.box[1], `${id}: "${a.text}" over "${b.text}"`);
      if (INTO[size].includes(id)) continue;
      // The canvas alone: the outermost thing drawn keeps clear of the picture's four edges.
      const hide = await page.addStyleTag({ content: ".case-tour * { visibility: hidden !important; } .case-tour canvas { visibility: visible !important; }" });
      const picture = (await page.locator(".case-tour canvas").first().screenshot({ scale: "css" })).toString("base64"); await hide.evaluate((n) => n.remove());
      const room = await page.evaluate(async (data) => {
        const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob()), { width, height } = image, c = new OffscreenCanvas(width, height).getContext("2d"); c.drawImage(image, 0, 0);
        const { data: at } = c.getImageData(0, 0, width, height), out = { left: width, right: width, top: height, bottom: height };
        for (let y = 0, i = 0; y < height; y++) for (let x = 0; x < width; x++, i += 4) if (Math.min(at[i], at[i + 1], at[i + 2]) < 229) { out.left = Math.min(out.left, x); out.right = Math.min(out.right, width - 1 - x); out.top = Math.min(out.top, y); out.bottom = Math.min(out.bottom, height - 1 - y); }
        return out;
      }, picture);
      for (const [side, px] of Object.entries(room)) assert.ok(px >= 2, `${id}: cut off at the ${side} of the picture at its hold`);
    }
    assert.deepEqual([...new Set(errors)].filter((e) => !/X4122/.test(e)), []);
  } finally { await close(); }
});

test("A moment looks the same whichever way it is come to, also after the robot was off the stage", { skip, timeout: 240000 }, async () => {
  const { open } = require("../model-tour/vine-sample/shoot.cjs"), { page, beats, seek, frames, close } = await open("1486x750");
  try {
    await page.addStyleTag({ content: ".case-tour * { visibility: hidden !important; } .case-tour canvas { visibility: visible !important; }" });
    const start = (id) => beats.find((beat) => beat.id === id).start, shot = async (t) => { await seek(t); await frames(4); return page.locator(".case-tour canvas").first().screenshot(); };
    const moments = [["spool", 4], ["vessel", 3], ["converters", 8], ["bodies", 6.5], ["assembly", 5], ["status", 3]].map(([id, t]) => [`${id} ${t} s`, start(id) + t]), first = [];
    for (const [, t] of moments) first.push(await shot(t));
    for (const away of [start("air") + 2.5, start("fea") + 5, start("waterjet") + 6, start("bamboo") + 5]) for (const [k, [name, t]] of moments.entries()) {
      await shot(away); const again = await shot(t);
      const [most, over] = again.equals(first[k]) ? [0, 0] : await page.evaluate(async ([a, b]) => { const pixels = async (data) => { const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob()), c = new OffscreenCanvas(image.width, image.height).getContext("2d"); c.drawImage(image, 0, 0); return c.getImageData(0, 0, image.width, image.height).data; };
        const [A, B] = [await pixels(a), await pixels(b)]; let m = 0, n = 0; for (let i = 0; i < A.length; i += 4) { const d = Math.max(Math.abs(A[i] - B[i]), Math.abs(A[i + 1] - B[i + 1]), Math.abs(A[i + 2] - B[i + 2])); m = Math.max(m, d); n += d > 2; } return [m, n]; }, [first[k].toString("base64"), again.toString("base64")]);
      assert.ok(over <= 20, `${name}, come to from ${away.toFixed(1)} s: ${over} pixels differ, by up to ${most} levels`);
    }
  } finally { await close(); }
});

// The pictures above come from a page that has looked at every beat once. A visitor's has not: this one is played from its start, nothing sought, and stopped at
// five moments; each has to be the picture of a page that has been everywhere. (2026-12-24: the pail's wall, which the spool's beat makes clear, stayed clear
// as glass from the gaskets' beat on for whoever only watched, and every check that jumped to its moments passed.)
test("Who only watches sees the pictures of a page that has been everywhere", { skip, timeout: 420000 }, async () => {
  const { open } = require("../model-tour/vine-sample/shoot.cjs"), fresh = await open("1486x750", { fresh: true }), pages = [fresh];
  try {
    const everywhere = await open("1486x750"); pages.push(everywhere);
    const start = (id) => fresh.beats.find((beat) => beat.id === id).start, bare = ".case-tour * { visibility: hidden !important; } .case-tour canvas { visibility: visible !important; }";
    for (const { page } of pages) await page.addStyleTag({ content: bare });
    const shot = async ({ page, frames }) => { await frames(4); return page.locator(".case-tour canvas").first().screenshot(); };
    assert.ok(await fresh.page.evaluate(() => window.__caseTour.getState().t) < start("goal"), "the page that is played is still at its start");
    for (const [name, t] of [["the robot fading for the gaskets", start("gasket") + 1.05], ["the robot coming back", start("gasket") + 6.7], ["the lid's gasket", start("gasket") + 9.1], ["the air line's end", start("vessel") - 1.5], ["the first vessel", start("vessel") + 3.6]]) {
      await fresh.page.evaluate(() => window.__caseTour.play());
      await fresh.page.waitForFunction((at) => window.__caseTour.getState().t >= at, t, { polling: "raf", timeout: 120000 });
      const at = await fresh.page.evaluate(() => { window.__caseTour.pause(); return window.__caseTour.getState().t; }), played = await shot(fresh);
      await everywhere.page.evaluate((time) => window.__caseTour.seekTime(time), at); const sought = await shot(everywhere);
      const share = played.equals(sought) ? 0 : await everywhere.page.evaluate(async ([a, b]) => { const pixels = async (data) => { const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob()), c = new OffscreenCanvas(image.width, image.height).getContext("2d"); c.drawImage(image, 0, 0); return c.getImageData(0, 0, image.width, image.height).data; };
        const [A, B] = [await pixels(a), await pixels(b)]; let n = 0; for (let i = 0; i < A.length; i += 4) n += Math.max(Math.abs(A[i] - B[i]), Math.abs(A[i + 1] - B[i + 1]), Math.abs(A[i + 2] - B[i + 2])) > 24; return 400 * n / A.length; }, [played.toString("base64"), sought.toString("base64")]);
      console.log(`  ${name}, ${at.toFixed(2)} s: ${share.toFixed(3)} % of the picture differs`);
      assert.ok(share < 0.05, `${name} (${at.toFixed(2)} s), played to: ${share.toFixed(2)} % of the picture is not what a page that has been everywhere shows`);
    }
    assert.deepEqual([...new Set(pages.flatMap(({ errors }) => errors))].filter((e) => !/X4122/.test(e)), []);
  } finally { for (const { close } of pages) await close(); }
});
