// The brake rotor's model tour (project-model-tour-brakeSim-20261223.js) in Node, without a browser: its timeline and chapters, exact seeking,
// hand-overs without a jump, its words against the page's data, what it must not say, its five masses, the seat kept for the strength step,
// and the tones of its iron. The versions' words, the cut from the whole plate and the grinder whole: model-tour-brake-making.test.mjs. The Chrome side: tools/hero-tests/model-tour-brakeSim.test.cjs; clearances: tools/model-tour/brake-tour/clearance.mjs.
import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { buildTimeline, beatIndexAt, cameraAt, captionAt, channelAt, explodeAt, explodeOffset, keepTogether, lightAt, overlayDraw, stageStrings, tourConflicts, TOUR_MODULES } from '../../project-model-tour-20261221.js';
import * as MODULE from '../../project-model-tour-brakeSim-20261223.js';
import { CLAMPED, CUT, CUTTING, MIDDLE, OVER, ROTOR, rotorRings, SHEET, SLATS } from '../../project-model-tour-brake-cut-20261223.js';
import { insideRing } from '../../project-model-tour-waterjet-20261223.js';
import { rings, THICKNESS } from '../brake-front-20261223/outlines.mjs';

const { TOUR, RIG, BRAKE, PARTS, MID, CLEARANCE, MASSES, MM, TURN, tourWith } = MODULE;
const read = (name) => readFileSync(new URL(`../../${name}`, import.meta.url), 'utf8');
const manifest = JSON.parse(read(`assets/studio-motion/${JSON.parse(read('assets/studio-motion/index.json')).projects.brakeSim.manifest}`));
const timeline = buildTimeline(TOUR), state = RIG.prepare(manifest), LIVE = new Set(Object.keys(TOUR.assets.files));
const parts = [...manifest.nodes.filter(({ name }) => BRAKE.includes(name)).map(({ name, group, transform }) => ({ name, group, position: transform.position, quaternion: transform.quaternion })), ...[...RIG.procedural, ...TOUR.assets.parts].map((spec) => ({ name: spec.name, group: spec.name, position: [0, 0, 0], quaternion: [0, 0, 0, 1], spec }))];
const beatOf = (id, line = timeline) => line.beats.find((beat) => beat.id === id);
const channelsAt = (t, line = timeline) => Object.fromEntries(RIG.channels.map((name) => [name, channelAt(line, t, name)]));
const poseAt = (t, line = timeline, assets = LIVE) => RIG.pose(state, { channels: channelsAt(t, line), t, assets });
const placement = (t, line = timeline, assets = LIVE) => { const pose = poseAt(t, line, assets); return parts.map((part) => [part.name, RIG.transform(state, pose, part)]); };
const data = vm.createContext({ window: {} });
for (const name of ['project-data.js', 'case-study-data.js', 'case-study-supplements.js', 'case-study-media.js']) vm.runInContext(read(name), data, { filename: name });
const roots = { caseStudyData: data.window.caseStudyData, projectData: data.window.projectData, caseStudySupplements: data.window.caseStudySupplements };
const field = (path) => path.replace(/\[(\d+)\]/g, '.$1').split('.').reduce((value, key, i) => (i ? value?.[key] : roots[key]), null);
const fold = (value) => String(value).replace(/\s+/g, ' ').trim().replace(/[.]$/, '').toLowerCase();
const turned = ([x, y, z, w], [a, b, c]) => { const tx = 2 * (y * c - z * b), ty = 2 * (z * a - x * c), tz = 2 * (x * b - y * a); return [a + w * tx + y * tz - z * ty, b + w * ty + z * tx - x * tz, c + w * tz + x * ty - y * tx]; };
const words = (text) => text.split(/\s+/).filter(Boolean).length;
const round = (value) => JSON.parse(JSON.stringify(value, (key, v) => (typeof v === 'number' ? +v.toFixed(9) : v)));
const snapshot = (t) => { const beat = timeline.beats[beatIndexAt(timeline, t)];
  return round({ camera: cameraAt(timeline, t), channels: channelsAt(t), placement: placement(t).map(([name, { position, quaternion, visible, opacity }]) => [name, position, quaternion, visible, opacity]), caption: captionAt(timeline, t), light: lightAt(timeline, t), explode: explodeAt(timeline, t),
    overlays: beat.overlays.map((overlay) => overlayDraw(overlay, t, beat)) }); };

const DESIGN = ['result', 'goal', 'material', 'thermal-model', 'versions', 'mass', 'thermal-result', 'strength', 'fatigue'], FABRICATION = MODULE.FABRICATION_IDS;

test('The engine lists the brake tour; two chapters; every caption stands long enough for its words', () => {
  assert.equal(TOUR_MODULES.brakeSim, './project-model-tour-brakeSim-20261223.js');
  assert.equal(TOUR.key, 'brakeSim'); assert.equal(TOUR.sourceMotion, false);
  assert.deepEqual(timeline.beats.map(({ id }) => id), [...DESIGN, ...FABRICATION]);
  assert.deepEqual(timeline.chapters.map(({ label, count }) => [label, count]), [['Design', DESIGN.length], ['Fabrication', FABRICATION.length]]);
  assert.equal(new Set(timeline.beats.map(({ eyebrow }) => eyebrow)).size, timeline.beats.length, 'each step has a name of its own in the timeline');
  for (const beat of timeline.beats) {
    const [a, b] = beat.caption, longest = Math.max(...['line', 'phoneLine'].filter((key) => beat[key]).map((key) => words(beat.title.text) + words(beat[key].text)));
    assert(b - a >= Math.max(4.3, 0.18 * longest) - 1e-9, `${beat.id}: ${(b - a).toFixed(2)} s for ${longest} words`);
    assert(beat.holdTime > a + 0.6 && beat.holdTime < b - 0.3, `${beat.id}: its still picture shows the words whole`);
  }
  // The owner's wish: five to six seconds, one caption (half a second more since V3 is the fifth disc).
  const versions = beatOf('versions');
  assert(versions.duration >= 5 && versions.duration <= 6.5 && !versions.phoneLine && !versions.captionAgain);
  assert.deepEqual(tourConflicts(timeline), []);
});

test('The page registers the same tour: its id, steps, chapters and footprint', () => {
  const renderer = read('case-study.js'), entry = Function(`return ${/brakeSim: (\{ id: .*\}),?\r?\n/.exec(renderer)[1]}`)();
  assert.equal(entry.id, TOUR.id); assert.equal(entry.steps, TOUR.beats.length); assert.deepEqual(entry.chapters, timeline.chapters.map(({ label, count }) => [label, count]));
  assert.deepEqual(entry.footprint, { ...TOUR.footprint }); assert.equal(`./project-model-tour-brakeSim-${entry.module}.js`, TOUR_MODULES.brakeSim);
});

test('The last picture is the first one: the whole brake at rest, nothing of the tour\'s own; seeking is exact both ways', () => {
  for (const t of [0, timeline.duration]) {
    const now = snapshot(t);
    assert.deepEqual([now.camera.from, now.camera.to, now.camera.u || 0], [0, 0, 0]);
    assert.equal(now.caption.index, -1); assert(now.overlays.every((drawn) => drawn === 0)); assert(!now.explode || Object.keys(now.explode.offsets || {}).length === 0);
    for (const [name, place] of placement(t)) assert.equal(Boolean(place.visible && (place.opacity ?? 1) > 0), BRAKE.includes(name), name);
  }
  // The disc, its hub and pins end where they began, not a sixth of a turn on: the grain of the iron is the same too.
  assert(Math.abs(channelsAt(timeline.duration).spin) < 1e-9);
  const times = Array.from({ length: 300 }, (unused, i) => i / 299 * timeline.duration), forward = times.map(snapshot);
  assert.deepEqual([...times].reverse().map(snapshot).reverse(), forward);
});

test('Nothing jumps: between two pictures no part moves or appears by a step, but where one disc takes another\'s place', () => {
  const step = 1 / 120, swaps = [];
  let before = placement(0), t0 = 0;
  for (let t = step; t <= timeline.duration; t += step) {
    const now = placement(t);
    now.forEach(([name, place], i) => {
      const old = before[i][1];
      if (Boolean(old.visible) !== Boolean(place.visible)) { swaps.push([name, t]); return; }
      if (!place.visible) return;
      // (a package part is measured at the disc's middle: its own origin is the model's, and a sixth of a turn is the same picture)
      const mid = (p) => (BRAKE.includes(name) ? turned(p.quaternion, MID).map((v, k) => v + p.position[k]) : p.position), was = mid(old), move = Math.hypot(...mid(place).map((v, k) => v - was[k])) / MM;
      assert(move < 12, `${name} moves ${move.toFixed(1)} mm in 1/120 s at ${t.toFixed(3)}`);
    });
    before = now; t0 = t;
  }
  assert(t0 > timeline.duration - 0.02);
  // The disc is whole at every moment, on the brake, as a version or on a machine.
  for (let t = 0; t <= timeline.duration; t += 0.05) {
    const shown = placement(t).filter(([, place]) => place.visible && (place.opacity ?? 1) > 0.02).map(([name]) => name);
    assert(PARTS.rotor.every((name) => shown.includes(name)) || shown.some((name) => /^(brake-(rotor|plate)-|grinder-disc|cut-piece)/.test(name)), `a disc at ${t.toFixed(2)} s (${shown.slice(0, 6)})`);
  }
});

test('The brake opens along its own axle and closes without a remainder; the pads touch the faces only by their own clearance', () => {
  const result = beatOf('result'), open = explodeAt(timeline, result.start + 4.6);
  assert.equal(open.key, 'caliper:1;pads:1;mount:1;', 'open at its still picture');
  for (const name of BRAKE.filter((name) => !PARTS.rotor.includes(name))) { const [x, y, z] = explodeOffset(open, name, manifest.nodes.find((node) => node.name === name).group); assert(Math.abs(x) > 20 * MM && !y && !z, `${name} moves along the axle`); }
  let most = 0; for (let t = 0; t < timeline.duration; t += 0.01) most = Math.max(most, channelsAt(t).clamp);
  assert(Math.abs(most - 1) < 1e-9); assert.equal(CLEARANCE, 0.875);
  // It turns slowly enough that no more than about three holes of a row pass a place in a second.
  for (let t = 0.05; t < timeline.duration; t += 0.05) { const by = Math.abs(channelsAt(t).spin - channelsAt(t - 0.05).spin); assert(by / 0.05 <= TURN + 1e-6 || Math.min(by % 60, 60 - by % 60) < 1e-6, `turn at ${t}`); } // (a sixth of a turn is the same picture)
});

test('Every word on the stage is the page\'s own, from the field it names', () => {
  const strings = stageStrings(TOUR);
  assert(strings.length >= 22);
  for (const { beat, field: slot, text, source } of strings) {
    const value = field(source);
    assert.equal(typeof value, 'string', `${beat}/${slot}: ${source}`);
    assert(fold(value).includes(fold(text)), `${beat}/${slot}: "${text}" is in ${source}`);
    assert.match(source, /^(caseStudyData|projectData|caseStudySupplements)\.brakeSim\./);
  }
  for (const beat of TOUR.beats) if (beat.evidence) assert.match(beat.evidence.source, /^caseStudyData\.brakeSim\.engineering\.checks\[\d\]\[3\]$/, `${beat.id}: its tag is the check row's own`);
  assert.equal(beatOf('thermal-result').evidence.text, 'Simulated');
});

test('Words of the tour that do not part at their hyphen: each stands in a caption, and only there a joiner goes in', () => {
  const lines = TOUR.beats.flatMap(({ title, line, phoneLine }) => [title, line, phoneLine]).filter(Boolean).map(({ text }) => text);
  assert.deepEqual([...TOUR.whole], ['surface-ground', 'warm-up', 'rear-cooling']);
  for (const words of TOUR.whole) assert(lines.some((line) => line.includes(words)), words);
  assert.equal(keepTogether('the rotor was surface-ground, re-cut', false, TOUR.whole), 'the rotor was surface-\u2060ground, re-cut');
  for (const line of lines) assert.equal(keepTogether(line, false, TOUR.whole).replaceAll('-\u2060', '-'), keepTogether(line));
});

test('It keeps silent about what is not settled: the design review\'s strength numbers, pins and thicknesses, makers and other people\'s analyses', () => {
  const said = [...stageStrings(TOUR).map(({ text }) => text), ...TOUR.beats.map(({ eyebrow }) => eyebrow), ...TOUR.beats.flatMap(({ overlays = [] }) => overlays.map(({ say }) => say?.text || ''))].join(' | ');
  assert(!/case [12]\b|driven like|both cases|two cases|\blaps? of life/i.test(said), 'the results are named by what they are based on (owner, 2026-12-27)');
  assert(!/107,000|7,700|about 150|100,000|2\.455|0\.52|5\.56|53\.95|90\.75|von mises|deformation|equivalent life|82\.8/i.test(said), 'none of the design review\'s strength results, no lap time beside the logged power');
  assert(!/not (yet )?(been )?(cut|made|tested|fitted)|was (cut|surface-ground|fitted|tested)/i.test(said), 'the method, and nothing about which disc was cut (owner, 2026-12-27)');
  assert(!/\b(three|four|five|six|\d+)[- ](brake )?pins?\b|\bpins?\b/i.test(said), 'nothing about pins');
  // (the one thickness said is what the disc is specified at, never a measured one: tolerances, owner 2026-12-27)
  const spec = 'specified at 0.187 ±0.002 in thick, faces parallel within 0.001 in'.replace(' ±', '\u00a0±'); assert.equal(said.split(spec).length, 2);
  assert(!/\d\s?mm\b|0\.1\d+ in\b|thick|±|measured (at|to)/i.test(said.replace(spec, '')), 'no other thickness'); assert(!/october|fitted to the car|on the car/i.test(said));
  assert(!/[↗↖↘↙一-鿿]/.test(said));
  const source = read('project-model-tour-brakeSim-20261223.js');
  assert(!/slide3[3-9]|slide4\d|image3[3-9]/.test(source), 'no strength picture');
  for (const [, file] of source.matchAll(/['"](assets\/[^'"]+)['"]/g)) assert(existsSync(new URL(`../../${file}`, import.meta.url)), file);
});

test('The waterjet cuts the rotor itself: its outline, sixty holes and seats; the plate is clamped; what falls goes between the slats', () => {
  // The outline is the one the model was made from.
  const own = rotorRings(), model = rings('v3'), far = (a, b) => { assert.equal(a.length, b.length); return Math.max(...a.map(([x, y], i) => Math.hypot(x - b[i][0], y - b[i][1]))); };
  assert(far(own.outer, model.outer) < 1e-9); assert(far(own.inner, model.bore) < 1e-9); own.openings.forEach((ring, k) => assert(far(ring, model.openings[k]) < 1e-9));
  assert.equal(own.openings.length, 60); assert.equal(CUT.thickness, THICKNESS); assert.equal(ROTOR.thickness, THICKNESS);
  // Every hole, then the inside, then the rim, while the view stands on the plate; the disc leaves only when it is cut out.
  const beat = beatOf('waterjet'), cut = CUT.loops;
  assert.equal(CUT.done, 0, 'the plate comes in whole'); assert.deepEqual(cut.map(({ kind }) => kind), [...Array(60).fill('hole'), 'window', 'outline']);
  for (const loop of cut) assert(loop.opens >= CUTTING.first[0] && loop.closes <= CUTTING.rim[1] + 1e-9);
  for (let t = 0; t < beat.duration; t += 0.02) { const c = channelsAt(beat.start + t); if (c.piece > 0) assert(Math.abs(c.cut - t) < 0.002, 'the cut runs with the clock'); if (t > 0.61 && t < CUTTING.rim[1]) assert(c.out === 0, `the disc lies in its plate at ${t}`); }
  // The head goes at a pace the eye can follow: over the disc's whole width no faster than in 0.45 s, and in the time lapse no faster than in 0.35.
  let before = CUT.at(CUTTING.first[0]).nozzle;
  for (let t = CUTTING.first[0]; t <= CUTTING.rim[1]; t += 1 / 60) { const { nozzle } = CUT.at(t), pace = 60 * Math.hypot(nozzle[0] - before[0], nozzle[1] - before[1]), lapse = t > CUTTING.rest[0] && t < CUTTING.rest[1] + 1 / 60; assert(pace < 2 * ROTOR.outside / (lapse ? 0.35 : 0.45), `${pace.toFixed(0)} mm a second at ${t.toFixed(2)}`); before = nozzle; }
  // Two clamps on either side, whole on the plate, their feet over a slat, well clear of the cut.
  assert.equal(CLAMPED.length, 4); assert.deepEqual([...new Set(CLAMPED.map(({ out }) => out.join()))].sort(), ['0,-1', '0,1']);
  for (const { at: [x, y] } of CLAMPED) { assert(Math.hypot(x, y) > ROTOR.outside + 40); assert(SHEET.x[0] + 11 < x && x < SHEET.x[1] - 11 && Math.abs(y) + 10 <= SHEET.y[1]); assert(SLATS.some((slat) => Math.abs(slat - x) < 0.5)); }
  SLATS.forEach((slat) => assert(Math.abs(((slat - MIDDLE[0]) / 76.2 - 0.5) % 1) < 1e-6, 'a slat of the machine'));
  // What is cut out of a hole falls between two slats, or lies over one (nine of them) and stays on it; none goes down through a slat. The first three, cut in
  // front of the reader, fall. The middle is wider than the way between two slats and stays lying on two of them.
  for (const [k, { kind, centre: [x, centreY], index }] of cut.entries()) if (kind === 'hole') { const r = Math.hypot(own.openings[index][0][0] - x, own.openings[index][0][1] - centreY), near = Math.min(...SLATS.map((slat) => Math.abs(slat - x))); if (OVER.includes(index)) assert(near < r + 1.6 && k > 2); else assert(near > r + 1.6 + 1, `a slug at ${x}`); }
  assert.equal(OVER.length, 9); assert.equal(cut.find(({ kind }) => kind === 'window').index, 60); const under = SLATS.filter((slat) => Array.from({ length: 220 }, (unused, k) => (k - 110) / 2).filter((y) => insideRing(own.inner, [slat, y])).length / 2 > 12);
  assert.equal(under.length, 2); assert(under[0] < -20 && under[1] > 20, 'the middle lies on a slat at either side');
});

test('The versions beat changes one number, the mass, by the page\'s own list, and only while its discs are there', () => {
  const beat = beatOf('versions'), reading = beat.overlays.find(({ kind }) => kind === 'reading'), list = roots.caseStudySupplements.brakeSim.sections.find(({ id }) => id === 'brakeSim-design-iterations').items;
  assert.deepEqual(MASSES.map(([, { text }]) => text), ['1.39 lb', '1.09 lb', '1.03 lb', '1.07 lb', '1.09 lb']);
  MASSES.forEach(([, { text, source }]) => assert(list.some(({ value }) => value === field(source) && value.includes(text)), text));
  assert.equal(reading.needs, 'rotor-versions'); assert(LIVE.has(reading.needs));
  // Each number belongs to the disc that is more than half there when it changes.
  MASSES.forEach(([at, { text }], k) => { const mid = channelsAt(beat.start + at + 0.12).version; if (k) assert(Math.abs(mid - k) <= 0.62, `${text} at version ${mid.toFixed(2)}`); });
  // Without the file the brake's own disc stays where it is.
  const without = placement(beat.start + 2.5, timeline, new Set()).filter(([, { visible }]) => visible).map(([name]) => name);
  assert(PARTS.rotor.every((name) => without.includes(name)));
});

test('Strength and fatigue: the test-day result and the worst case on one still disc and one scale, then one worst-case life map; the analysis\' own values; the tour runs without them too', () => {
  const [fea, life] = MODULE.STRENGTH; assert.deepEqual([fea.id, life.id], ['strength', 'fatigue']);
  const without = buildTimeline(tourWith(null)), old = DESIGN.filter((id) => !['strength', 'fatigue'].includes(id));
  assert.deepEqual(without.beats.map(({ id }) => id), [...old, ...FABRICATION]); assert.deepEqual(tourConflicts(without), []); assert.equal(TOUR.chapters[1].from, DESIGN.length);
  const told = JSON.parse(read('assets/model-tour/brake-v3-20270108/provenance.json'));
  for (const [beat, key, slot, lows] of [[fea, 'field', 'strength', [2.95, 1.19]], [life, 'screwField', 'life', [16.8]]]) {
    if (slot === 'life') assert.deepEqual([beat.overlays.at(-1).values.map(([, value]) => value.text), beat.overlays[0].ticks.map(({ text }) => text)], [['15'], ['100 million+', '15']]);
    const own = beatOf(beat.id), spec = TOUR[key], file = readFileSync(new URL(`../../${spec.url}`, import.meta.url)), raw = gunzipSync(file), length = raw.readUInt32LE(4), head = JSON.parse(raw.subarray(8, 8 + length)), n = head.vertexCount;
    assert.equal(told.files[`${slot}.bin.gz`].sha256, createHash('sha256').update(file).digest('hex')); assert.equal(raw.subarray(0, 4).toString(), 'FEA1');
    const start = 8 + length + 6 * n + 4 * Math.ceil(3 * n / 4), at = (k, i) => raw.readUInt16LE(start + 2 * (k * n + i)) / 65535, slots = head.fields;
    // the reddest place of each map is (the life rounded down to 15) the number under the disc
    assert.equal(slots.length, lows.length); assert.deepEqual([...spec.fields], slots.map(({ name }) => name));
    slots.forEach(({ safe, low }, k) => { const worst = safe - (safe - low) * Math.max(...Array.from({ length: n }, (unused, i) => at(k, i))), value = slot === 'life' ? 10 ** worst : worst; assert(Math.abs(value / lows[k] - 1) < 0.04, `${slot} ${k + 1}: ${value}`); });
    for (const { safe, low } of slots) assert.deepEqual([safe, low], [slots[0].safe, slots[0].low]);
    // every node on the outboard face, inside the rim and outside the hub's opening
    const { offset, scale } = head.position; for (let i = 0; i < n; i += 7) { const [x, y, z] = [0, 1, 2].map((c) => offset[c] + raw.readUInt16LE(8 + length + 2 * (3 * i + c)) * scale[c]), r = Math.hypot(y, z - MID[2]) / MM; assert(Math.abs(x / MM - ROTOR.thickness / 2) < 1e-3 && r > 40 && r < ROTOR.outside + 0.1, `node ${i}: ${r}`); }
    const reading = beat.overlays.find(({ kind }) => kind === 'reading'), legends = beat.overlays.filter(({ kind }) => kind === 'legend');
    assert.equal(legends.length, lows.length); assert.deepEqual(legends[0].ticks, legends.at(-1).ticks); assert.equal(reading.values.length, lows.length);
    if (lows.length > 1) assert(reading.values[1][0] > beat[key].stress[0] && reading.values[1][0] < beat[key].stress[1], 'the number changes while the second map comes on');
    for (const t of [0, 0.2, 0.5, 0.9]) for (const name of ['disc', 'caliper', 'mount']) assert.equal(channelsAt(own.start + t * (own.end - own.start) + 0.001)[name], 1, name);
  }
});

test('The disc is a neutral grey: a darker ground face, its cut rim and hole walls matt, and the page\'s model says the same', () => {
  const spread = (hex) => { const [r, g, b] = [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16)); return Math.max(r, g, b) - Math.min(r, g, b); };
  const source = read('tools/brake-front-20261223/parts.mjs'), tones = [...source.matchAll(/#[0-9a-f]{6}/gi)].map(([hex]) => hex);
  assert(tones.includes('#a6a6a6') && tones.includes('#727272') && tones.includes('#6b6b6b'));
  for (const hex of ['#a6a6a6', '#a1a1a1', '#ababab', '#727272', '#6b6b6b']) assert(spread(hex) <= 2, hex);
});
