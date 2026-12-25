// The brake tour's two beats about heat (project-model-tour-brake-heat-20261223.js) in Chrome: at their telling moments on a wide stage, a laptop's,
// a phone's and a small phone's, every word and number stands inside the stage at 11 px or more, on nothing else; what the parts wear on the screen is the
// scale's colour with the metal's own light and shade left in it; the arrows of the braking and of the losses are never there together; the curve
// goes no further than the run has gone and stands whole at the end, also where motion is reduced; a picture reached from either side is the
// same. Data, clock, pads and pace without a browser: tools/room-tests/model-tour-brake-heat.test.mjs.
//
//   node --test tools/hero-tests/model-tour-brake-heat.test.cjs      (PLAYWRIGHT_MODULE as in model-tour-brakeSim.test.cjs; skipped without it; about 2 minutes)
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");

let chromium = null; for (const name of [process.env.PLAYWRIGHT_MODULE, "playwright", "playwright-core"].filter(Boolean)) { try { ({ chromium } = require(name)); break; } catch {} }
const { open } = require("../model-tour/brake-tour/shoot.cjs");

const quiet = (errors) => [...new Set(errors)].filter((line) => !/THREE\.WebGLProgram: Program Info Log/.test(line)); // (the live steering tour prints this compiler's note too)
const HEAT = "thermal-model", LIVE = "thermal-result";
const tools = (page) => page.evaluate(() => window.__caseTourRender.toolState());
// What is written over the model: its size, its place on the stage, and what it says.
const labels = (page) => page.evaluate(() => { const stageNode = document.querySelector(".tour-stage"), stage = stageNode.getBoundingClientRect();
  return [...document.querySelectorAll(".tour-overlay text")].filter((n) => { let seen = 1; for (let e = n; e && e !== stageNode; e = e.parentElement) seen *= getComputedStyle(e).display === "none" ? 0 : Number(getComputedStyle(e).opacity); return seen > .5 && n.textContent.trim(); }).map((n) => { const b = n.getBoundingClientRect();
    return { text: n.textContent.replace(/\u00a0/g, " "), size: parseFloat(getComputedStyle(n).fontSize), box: [b.left, b.top, b.right, b.bottom], inside: b.left >= stage.left && b.right <= stage.right && b.top >= stage.top && b.bottom <= stage.bottom }; }); });
const overlaps = (list) => { for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) { const a = list[i].box, b = list[j].box; if (Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > 0.5 && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > 1.5) return [list[i].text, list[j].text]; } return null; };

test("brake tour: heat in, heat out, and the temperature live", { skip: chromium ? false : "Playwright is not available (set PLAYWRIGHT_MODULE)" }, async (t) => {
  for (const size of ["1440x900", "1486x750", "390x844x2", "320x568x2"]) await t.test(size, async () => {
    const { page, errors, beats, seek, frames, clip, close } = await open(size);
    try {
      const at = async (id, time) => { await seek(beats.find((beat) => beat.id === id).start + time); await frames(4); }, words = async (id, time, wanted, not = []) => {
        await at(id, time); const list = await labels(page), texts = list.map(({ text }) => text), where = `${size} ${id} ${time}`;
        for (const text of wanted) assert.ok(texts.includes(text), `${where}: "${text}" in ${JSON.stringify(texts)}`); for (const text of not) assert.ok(!texts.includes(text), `${where}: "${text}" is there`);
        for (const label of list) assert.ok(label.inside && label.size >= 11, `${where}: ${JSON.stringify(label)}`); assert.equal(overlaps(list), null, `${where}: ${overlaps(list)}`);
      };
      const SCALE = ["Temperature", "350–450°C", "23°C", "800°C"], OUT = ["Convection", "Radiation", "Conduction"], CURVE = ["Front rotor, °C", "23", "Simulated laps"];
      await words(HEAT, 3.9, [...SCALE, "Braking heat"], OUT); await words(HEAT, 6.2, [...SCALE, ...OUT], ["Braking heat"]); await words(HEAT, 8.4, [...SCALE, "Braking heat"], OUT); await words(HEAT, 11, [...SCALE, ...OUT], ["Braking heat"]);
      const NAME = "Michigan 2024 endurance course", named = size.startsWith("320") ? [] : [NAME]; // (the lowest panel has the word in the name's place)
      await words(LIVE, 3.2, [...SCALE, ...CURVE, ...named, "Straight", "Lap 1 of 22"], ["Braking", "Cornering"]); await words(LIVE, 4.1, [...SCALE, ...CURVE, ...named, "Braking", "Lap 1 of 22"], ["Straight", "After three warm-up laps"]); await words(LIVE, 5.95, [...SCALE, ...CURVE, "Cornering"], ["Braking"]); await words(LIVE, 9.1, [...SCALE, ...CURVE, "Braking"]); for (const time of [10.8, 11.4, 12.2, 13]) await words(LIVE, time, [...SCALE, ...CURVE, NAME], ["Braking", "Cornering", "Straight"]); await words(LIVE, 14.5, [...SCALE, ...CURVE, "Braking", "Lap 22 of 22"]);
      await words(LIVE, 16.6, [...SCALE, ...CURVE, "After three warm-up laps", "22", NAME, "Lap 22 of 22"], ["Braking", "Cornering", "Straight"]);

      // The car on the course: on the line, inside the panel, on a marked stretch while the pads are on; its word rests while the laps run by.
      for (const [time, told, word] of [[4.1, 1, "braking"], [5.95, 1, "cornering"], [9.1, 1, "braking"], [12.2, 0, ""], [14.5, 1, "braking"], [16.6, 0, ""]]) { await at(LIVE, time); const { panel, map, plot, ...live } = (await tools(page)).painted.find(({ kind }) => kind === "live"); assert.equal(live.told, told, `${size} ${time}`); assert.equal(live.word, word);
        assert.ok(map.dot[0] >= panel.x + 5 && map.dot[0] <= panel.x + panel.w - 5 && map.dot[1] >= panel.y + 14 && map.dot[1] < plot.y - 8 && map.room.k * 546 > 250, JSON.stringify(map)); }

      // The curve: as far as the run has gone, never beyond; whole at the end.
      let before = -1; for (const time of [3.5, 5.5, 9, 11, 12.5, 14.6, 16.6]) { await at(LIVE, time); const { painted } = await tools(page), live = painted.find(({ kind }) => kind === "live"), { panel, plot, dot } = live; assert.ok(live.laps > before); before = live.laps;
        assert.ok(plot.x >= panel.x && plot.x + plot.w <= panel.x + panel.w && plot.y >= panel.y && plot.y + plot.h <= panel.y + panel.h && plot.h > 50 && dot[0] <= plot.x + plot.w + 0.5 && dot[1] >= plot.y && dot[1] <= plot.y + plot.h, JSON.stringify(live));
        // the disc is whole beside it or over it
        const box = await page.evaluate(() => window.__caseTourRender.partBox("rotor_face_outboard")); assert.ok(box.x0 > 0 && box.x1 < box.stage.width && box.y0 > 0 && (box.x0 > panel.x + panel.w || box.y1 < panel.y + 2), `${size} ${time}: ${JSON.stringify([box, panel])}`); }
      assert.ok(Math.abs(before - 22) < 1e-3);

      // On the screen, in the ring's left edge (nothing else is there): the face's own middle tone is the scale's colour a little darker, and the metal's light and shade are still in it.
      const face = async (id, time) => { await at(id, time); const box = await page.evaluate(() => window.__caseTourRender.partBox("rotor_face_outboard")), stage = await clip(), shot = await page.screenshot({ clip: { x: box.x0, y: stage.y + box.y0 + (box.y1 - box.y0) * 0.2, width: (box.x1 - box.x0) * 0.18, height: (box.y1 - box.y0) * 0.5 } }), { tints } = await tools(page), worn = tints.find(({ name }) => name === "rotor_face_outboard");
        const seen = await page.evaluate(async (data) => { const image = new Image(); image.src = `data:image/png;base64,${data}`; await image.decode(); const c = document.createElement("canvas"); c.width = image.naturalWidth; c.height = image.naturalHeight; const g = c.getContext("2d"); g.drawImage(image, 0, 0); const p = g.getImageData(0, 0, c.width, c.height).data, all = [];
          for (let i = 0; i < p.length; i += 4) { const px = [p[i], p[i + 1], p[i + 2]]; if (Math.min(...px) > 248 || Math.max(...px) < 60) continue; all.push(px); } all.sort((a, b) => a[0] + a[1] + a[2] - b[0] - b[1] - b[2]); const of = (share) => all[Math.floor(all.length * share)]; return { count: all.length, low: of(0.15), mid: of(0.5), high: of(0.85) }; }, shot.toString("base64"));
        return { ...seen, colour: worn.colour.map((v) => v * 255), cover: worn.cover }; };
      const lean = ([r, , b]) => r - b, cool = await face(LIVE, 3.0), warm = await face(HEAT, 8.6), hot = await face(LIVE, 16.6), back = await face(HEAT, 11.9);
      for (const one of [cool, warm, hot, back]) { assert.equal(one.cover, 1); assert.ok(Math.abs(lean(one.mid) - lean(one.colour)) < 42, `${size}: ${JSON.stringify(one)}`); }
      assert.ok(lean(cool.mid) < -45 && lean(back.mid) > 55 && warm.mid[1] < back.mid[1] - 10 && hot.mid[1] < warm.mid[1] - 10, `${size}: ${JSON.stringify([cool, warm, hot, back].map(({ mid }) => mid))}`);
      if (size === "1486x750") for (const one of [cool, warm, hot]) assert.ok(one.high[1] - one.low[1] > 12, `light and shade ${JSON.stringify(one)}`);

      // The same picture from either side. (The see-through half of the caliper is not drawn to the last level twice by this card, from the same side neither: up to 6 levels in about a hundred pixels at 320, measured 2026-12-24;
      // up to 14 in about 250 of 906,360 at 390 now that the caliper is black, twice from the same side as from either.)
      for (const [id, time] of [[HEAT, 7.9], [LIVE, 9], [LIVE, 11.6]]) { const shots = []; for (const from of [-1.7, 2.3]) { await at(id, time + from); await at(id, time); await frames(6); shots.push(await page.screenshot({ clip: await clip() })); }
        const diff = shots[0].equals(shots[1]) ? { max: 0, changed: 0, pixels: 1 } : await page.evaluate(async (pair) => { const [a, b] = await Promise.all(pair.map(async (data) => { const image = new Image(); image.src = `data:image/png;base64,${data}`; await image.decode(); const c = document.createElement("canvas"); c.width = image.naturalWidth; c.height = image.naturalHeight; const g = c.getContext("2d"); g.drawImage(image, 0, 0); return g.getImageData(0, 0, c.width, c.height).data; })); let max = 0, changed = 0; for (let i = 0; i < a.length; i += 4) { const d = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])); if (d) { changed += 1; max = Math.max(max, d); } } return { max, changed, pixels: a.length / 4 }; }, shots.map((shot) => shot.toString("base64")));
        assert.ok(diff.max <= 16 && diff.changed <= diff.pixels * 0.0005, `${size} ${id} ${time}: ${JSON.stringify(diff)}`); }
      // Picture by picture, 30 a second, over the whole step: the point is there in every one, whole from the moment the map has come in to its going, and never leaps.
      if (size === "1440x900" || size.startsWith("390")) {
        const start = beats.find(({ id }) => id === LIVE).start, seen = await page.evaluate(async (from) => { const out = []; for (let k = 0; k < 588; k++) { window.__caseTour.seekTime(from + k / 30 + 1e-4); await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
          const dot = document.querySelector(".tour-track-dot"); if (!dot) { out.push(null); continue; } const own = []; let all = 1; for (let node = dot; node && !node.classList.contains("tour-overlay"); node = node.parentElement) { const { opacity, display } = getComputedStyle(node); if (node.dataset.tool !== "live") own.push(Number(opacity)); all *= display === "none" ? 0 : Number(opacity); }
          out.push({ own: Math.min(...own), all, x: Number(dot.getAttribute("cx")), y: Number(dot.getAttribute("cy")) }); } return out; }, start);
        let leap = 0; const width = (await (async () => { await at(LIVE, 9); return (await tools(page)).painted.find(({ kind }) => kind === "live").panel.w; })());
        for (let k = 91; k < 519; k++) { const now = seen[k], was = seen[k - 1]; assert.ok(now && now.own === 1 && now.all === 1, `${size}, picture ${k}: ${JSON.stringify(now)}`); if (k > 91) leap = Math.max(leap, Math.hypot(now.x - was.x, now.y - was.y)); }
        assert.ok(leap > 1 && leap < 0.053 * width, `${size}: the largest leap is ${leap.toFixed(1)} px of ${width}`); t.diagnostic(`${size}: the point's largest step is ${leap.toFixed(1)} px a picture in a map ${width} px wide`);
      }
      assert.deepEqual(quiet(errors), []);
    } finally { await close(); }
  });

  await t.test("reduced motion and a step's own button: the losses with their colours, and the whole curve", async () => {
    const { page, errors, beats, frames, close } = await open("390x844x2", { still: true });
    try {
      for (const [id, wanted] of [[HEAT, "Convection"], [LIVE, "After three warm-up laps"]]) { await page.evaluate((k) => window.__caseTour.seekBeat(k), beats.findIndex((beat) => beat.id === id)); await page.waitForTimeout(500); await frames(4); const texts = (await labels(page)).map(({ text }) => text); assert.ok(texts.includes(wanted), JSON.stringify(texts)); }
      const live = (await tools(page)).painted.find(({ kind }) => kind === "live"); assert.ok(Math.abs(live.laps - 22) < 1e-3 && live.f === 1 && live.strip === 0);
      assert.deepEqual(quiet(errors), []);
    } finally { await close(); }
  });
});
