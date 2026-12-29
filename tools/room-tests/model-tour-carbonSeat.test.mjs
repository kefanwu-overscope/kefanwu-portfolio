// The carbon seat's model tour (project-model-tour-carbonSeat-20261223.js and its rig) in Node, without a browser: its timeline and chapters, exact
// seeking, hand-overs without a jump, its words against the page's data, what it must not say, one making step after another in the order the
// owner gave, and the work always held by something. The Chrome side: tools/hero-tests/model-tour-carbonSeat.test.cjs; parts against parts:
// tools/model-tour/carbon-tour/clearance.mjs.
import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import { existsSync, readFileSync } from 'node:fs';
import { beatIndexAt, cameraAt, captionAt, lightAt, overlayDraw, stageStrings, tourConflicts, TOUR_MODULES } from '../../project-model-tour-20261221.js';
import { MM, RIG, TOUR, channelsAt, making, named, parts, placeOf, poseAt, poses, seat, state, timeline } from '../model-tour/carbon-tour/stage.mjs';
import { ASSETS, BLOCKS, BOARD_TOP, BRUSH, FALL, OFFCUTS, PLACE, SEAMS, brushAt, placed } from '../../project-model-tour-carbonSeat-rig-20261223.js';
import { LAYUP, layupAt } from '../../project-model-tour-carbon-patches-20261224.js';
import { contacts } from '../model-tour/carbon-tour/clearance.mjs';

const read = (name) => readFileSync(new URL(`../../${name}`, import.meta.url), 'utf8');
const beatOf = (id) => timeline.beats.find((beat) => beat.id === id), at = (id, t) => beatOf(id).start + t;
const placement = (t) => { const pose = poseAt(t); return parts.map((part) => [part.name, RIG.transform(state, pose, part)]); };
const ease = (u) => { const x = Math.max(0, Math.min(1, u)); return x * x * (3 - 2 * x); }, ramp = ([a, b], t) => ease((t - a) / (b - a)); // (as the renderer's clearAt)
const cleared = (beat, t, name) => Math.min(1, ...(beat.clear || []).filter((spec) => spec.parts.includes(name)).map(({ out, in: back, floor = 0 }) => Math.max(1 - ramp(out, t - beat.start), floor, back ? ramp(back, t - beat.start) : 0)));
const presence = (place) => (place && place.visible !== false ? place.opacity ?? place.fade?.presence ?? 1 : 0);
const onStage = (t, least = 0.02) => { const beat = timeline.beats[beatIndexAt(timeline, t)]; return placement(t).filter(([name, place]) => presence(place) * cleared(beat, t, name) > least).map(([name]) => name); };
const data = vm.createContext({ window: {} });
for (const name of ['project-data.js', 'case-study-data.js', 'case-study-supplements.js', 'case-study-media.js']) vm.runInContext(read(name), data, { filename: name });
const roots = { caseStudyData: data.window.caseStudyData, projectData: data.window.projectData, caseStudySupplements: data.window.caseStudySupplements };
const field = (path) => path.replace(/\[(\d+)\]/g, '.$1').split('.').reduce((value, key, i) => (i ? value?.[key] : roots[key]), null);
const fold = (value) => String(value).replace(/\s+/g, ' ').trim().replace(/[.]$/, '').toLowerCase();
const words = (text) => text.split(/\s+/).filter(Boolean).length;
const round = (value) => JSON.parse(JSON.stringify(value, (key, v) => (typeof v === 'number' ? +v.toFixed(9) : v)));
const snapshot = (t) => { const beat = timeline.beats[beatIndexAt(timeline, t)];
  return round({ key: poseAt(t).key, camera: cameraAt(timeline, t), channels: channelsAt(t), placement: placement(t).map(([name, place]) => [name, place]), caption: captionAt(timeline, t), light: lightAt(timeline, t), overlays: beat.overlays.map((overlay) => overlayDraw(overlay, t, beat)) }); };
const SHELL = ['Shell, lower part', 'Shell, upper part'];
const DESIGN = ['result', 'goal', 'plies'], FABRICATION = ['mold', 'cloth', 'resin', 'layup', 'bag', 'demold', 'trim', 'status'];

test('The engine lists the seat\'s tour; two chapters; every caption stands long enough for its words', () => {
  assert.equal(TOUR_MODULES.carbonSeat, './project-model-tour-carbonSeat-20261223.js');
  assert.equal(TOUR.key, 'carbonSeat'); assert.equal(TOUR.sourceMotion, false);
  assert.deepEqual(timeline.beats.map(({ id }) => id), [...DESIGN, ...FABRICATION]);
  assert.deepEqual(timeline.chapters.map(({ label, count }) => [label, count]), [['Design', DESIGN.length], ['Fabrication', FABRICATION.length]]);
  assert.equal(new Set(timeline.beats.map(({ eyebrow }) => eyebrow)).size, timeline.beats.length, 'each step has a name of its own in the timeline');
  assert(timeline.duration >= 65 && timeline.duration <= 106, `${timeline.duration} s`);
  for (const beat of timeline.beats) {
    const [a, b] = beat.caption, longest = Math.max(...['line', 'phoneLine'].filter((key) => beat[key]).map((key) => words(beat.title.text) + words(beat[key].text)));
    assert(b - a >= Math.max(4.3, 0.18 * longest) - 1e-9, `${beat.id}: ${(b - a).toFixed(2)} s for ${longest} words`);
    assert(beat.holdTime > a + 0.6 && beat.holdTime < b - 0.3, `${beat.id}: its still picture shows the words whole`);
  }
  assert.deepEqual(tourConflicts(timeline), []);
  assert(seat.nodes.length + ASSETS.parts.length + RIG.procedural.length <= 253, 'room in the lines\' part numbers');
});

test('The page registers the same tour: its id, steps, chapters and footprint; the pinned story keeps the model it was written for', () => {
  const entry = Function(`return ${/carbonSeat: (\{ id: .*\}),?\r?\n/.exec(read('case-study.js'))[1]}`)();
  assert.equal(entry.id, TOUR.id); assert.equal(entry.steps, TOUR.beats.length); assert.deepEqual(entry.chapters, timeline.chapters.map(({ label, count }) => [label, count]));
  assert.deepEqual(entry.footprint, { ...TOUR.footprint }); assert.equal(`./project-model-tour-carbonSeat-${entry.module}.js`, TOUR_MODULES.carbonSeat);
  const story = Function(`return ${/const STORY_MODELS = (\{.*?\});/.exec(read('project-case-3d.js'))[1]}`)().carbonSeat;
  assert.equal(story, 'assets/studio-motion/carbonSeat/manifest.0bf7f9454f6e0f98.json'); assert(existsSync(new URL(`../../${story}`, import.meta.url)));
});

test('The last picture is the first one: the closed shell in the package\'s own pose, nothing else on the page; seeking is exact both ways', () => {
  for (const t of [0, timeline.duration]) {
    assert.deepEqual(onStage(t).sort(), [...SHELL].sort());
    for (const name of SHELL) { const own = seat.nodes.find((node) => node.name === name).transform, now = placeOf(poseAt(t), named(name)); own.position.forEach((v, k) => assert(Math.abs(v - now.position[k]) < 1e-6, name)); assert.deepEqual(round(now.quaternion), [0, 0, 0, 1]); }
    const now = snapshot(t); assert.deepEqual([now.camera.from, now.camera.to, now.camera.u || 0], [0, 0, 0]); assert.equal(now.caption.index, -1); assert(now.overlays.every((drawn) => drawn === 0));
  }
  assert.equal(poseAt(0).key, poseAt(timeline.duration).key);
  const times = Array.from({ length: 300 }, (unused, i) => i / 299 * timeline.duration), forward = times.map(snapshot);
  assert.deepEqual([...times].reverse().map(snapshot).reverse(), forward);
  // The pose's name covers every channel: two different states never share one (a picture is only drawn again when it changes).
  const seen = new Map(); for (const t of times) { const key = poseAt(t).key, c = JSON.stringify(channelsAt(t)); if (seen.has(key)) assert.equal(round(JSON.parse(seen.get(key))).turn, round(JSON.parse(c)).turn); seen.set(key, c); }
  assert.equal(poseAt(1).key.split(',').length, RIG.channels.length);
});

test('Nothing jumps: from one picture to the next no part moves far, and a part comes or goes only while it is not to be seen', () => {
  const step = 1 / 120; let before = placement(0), beat0 = timeline.beats[0], t0 = 0;
  // The same surface under another name, in the same place at the same moment: the shell and its layers, the fallen cloth and the first laid layer, the laid layers and the laminate,
  // the laminate and the cut shell with its offcuts, the seams and the last block. (A patch comes and goes inside the shell, between its two layers; a laid one goes when the ply over it is down.)
  const swaps = (name) => SHELL.includes(name) || /^(Layer|Patch|Laid layer|Laid patch|Laminate|Offcut|Cloth|Open seams|Putty|Trim line)/.test(name);
  for (let t = step; t <= timeline.duration; t += step) {
    const now = placement(t), beat = timeline.beats[beatIndexAt(timeline, t)];
    now.forEach(([name, place], i) => {
      const old = before[i][1], a = presence(old) * cleared(beat0, t0, name), b = presence(place) * cleared(beat, t, name);
      if (Math.min(a, b) < 0.2) { assert(Math.abs(a - b) < 0.25 || (swaps(name) && [a, b].includes(0)), `${name} ${a ? 'goes' : 'comes'} by ${Math.abs(a - b).toFixed(2)} at ${beat.id} ${(t - beat.start).toFixed(3)}`); return; }
      const move = Math.hypot(...place.position.map((v, k) => v - old.position[k])) / MM;
      assert(move < 14, `${name} moves ${move.toFixed(1)} mm in 1/120 s at ${beat.id} ${(t - beat.start).toFixed(3)}`);
    });
    before = now; beat0 = beat; t0 = t;
  }
  for (let t = 0, empty = 0; t <= timeline.duration; t += 0.05) { empty = onStage(t).length ? 0 : empty + 0.05; assert(empty <= 0.3, `an empty page at ${t.toFixed(2)} s`); }
});

test('Every word on the stage is the page\'s own, from the field it names', () => {
  const strings = stageStrings(TOUR); assert(strings.length >= 22);
  for (const { beat, field: slot, text, source } of strings) {
    const value = field(source); assert.equal(typeof value, 'string', `${beat}/${slot}: ${source}`);
    assert(fold(value).includes(fold(text)), `${beat}/${slot}: "${text}" is in ${source}`);
    assert.match(source, /^(caseStudyData|projectData|caseStudySupplements)\.carbonSeat\./); assert(!/detailParagraphs/.test(source));
  }
  // The making is told by the page's own section, sentence by sentence, in its order.
  const section = roots.caseStudySupplements.carbonSeat.sections[1]; assert.equal(section.title, 'Fabrication'); assert.equal(section.items.length, 7);
  assert.deepEqual(FABRICATION.slice(0, 7).map((id) => beatOf(id).line.source), [...section.items].map((unused, k) => `caseStudySupplements.carbonSeat.sections[1].items[${k}].value`));
  FABRICATION.slice(0, 7).forEach((id, k) => id === 'layup' ? assert(section.items[k].value.endsWith(beatOf(id).line.text.replace(/^L/, 'l')), 'the end of its sentence') : assert.equal(beatOf(id).line.text, section.items[k].value));
});

test('It says no more than is recorded: no sanding, pump, pressure, time, temperature, angle, load, mass or fit; no number, size or thickness for the patches, and nothing of the first seat', () => {
  const said = stageStrings(TOUR).map(({ text }) => text).join(' | '), made = roots.caseStudySupplements.carbonSeat.sections[1].items.map(({ label, value }) => `${label} ${value}`).join(' | ');
  for (const text of [said, made]) { assert(!/\b(sand(ed|ing)?|pump|gauge|pressure|kpa|psi|bar|hours?|minutes?|°|degrees?|oven|post-?cure|weigh|grams|kg|lb|strength|stiff(ness)?|aluminum|Mk\.7|flawless|perfect)\b/i.test(text), text); assert(!/\b(ten|10) (local |reinforcement )?patches|\bmm\b|thicker/i.test(text), text); assert(!/[↗↖↘↙一-鿿]/.test(text)); }
  assert.equal(beatOf('status').title.text, 'Ready to implement on Mk.8'); assert.match(beatOf('status').line.text, /^The shell is cured, demolded, and trimmed\.$/);
  assert.match(roots.caseStudyData.carbonSeat.recordNote, /schematic/); assert.match(roots.caseStudyData.carbonSeat.recordNote, /Its 20 layers stand for the 20 main plies; the patches between them are schematic in number, size, and place\./);
  const source = ['project-model-tour-carbonSeat-20261223.js', 'project-model-tour-carbonSeat-rig-20261223.js', 'project-model-tour-package-20261223.js'].map(read).join('\n');
  assert(!/[A-Z]:[\\/]|Users[\\/]|drive\.google/i.test(source), 'no private path');
  for (const [, file] of source.matchAll(/['"](assets\/[^'"]+)['"]/g)) assert(existsSync(new URL(`../../${file}`, import.meta.url)), file);
});

test('Every part of the making package is used, in its own order and nowhere twice; it is asked for after the start and shown only from the mold on', () => {
  assert.deepEqual([...new Set(ASSETS.parts.map(({ node }) => node))].sort(), making.nodes.map(({ name }) => name).sort()); assert.equal(ASSETS.parts.length, making.nodes.length);
  assert.equal(BLOCKS.length, 18); assert.equal(SEAMS.length, 16); assert.equal(OFFCUTS.length, 8);
  const order = (group) => making.nodes.filter((node) => node.group === group).sort((a, b) => a.order - b.order).map(({ name }) => name.replace(/^[^,]+, /, ''));
  assert.deepEqual(BLOCKS.map(([name]) => name), order('mould blocks')); assert.deepEqual(OFFCUTS.map(([name]) => name), order('offcuts'));
  assert.equal(typeof ASSETS.files.making.reader, 'function'); assert.deepEqual(ASSETS.sets, [['making']]);
  const own = new Set(making.nodes.map(({ name }) => name)); for (let t = 0; t < beatOf('mold').start; t += 0.05) assert(!onStage(t).some((name) => own.has(name)), `${t}`);
  assert(!read('project-model-tour-carbonSeat-20261223.js').includes("'./project-model-tour-package"), 'the reader itself comes with the package');
});

test('Until the making is on the stage the finished shell stands alone where the page has it; its stand-ins still ask for it; the opened shell does not wait', () => {
  const rests = RIG.procedural.map(({ name }) => name);
  for (let t = beatOf('mold').start; t < timeline.duration; t += 0.25) {
    const late = RIG.pose(state, { channels: channelsAt(t), t, assets: new Set() }), there = RIG.pose(state, { channels: channelsAt(t), t, assets: new Set(['making']) }); assert.equal(there.key, poseAt(t).key); assert.equal(there.alone, undefined); assert.notEqual(late.key, there.key);
    for (const name of SHELL) assert.deepEqual(RIG.transform(state, late, named(name)), RIG.transform(state, poseAt(0), named(name)), `${name} at ${t}`);
    for (const name of rests) assert(!presence(RIG.transform(state, late, named(name))), `no ${name} at ${t}`);
    // (a stand-in, as the renderer keeps one for each part that is still on its way: wherever its part will be)
    for (const { name, group, spec } of parts.filter(({ from }) => from === 'making')) assert.equal(Boolean(presence(RIG.transform(state, late, { name, group, spec, stub: true }))), Boolean(presence(RIG.transform(state, there, { name, group, spec }))), `${name} at ${t}`);
  }
  const opened = at('plies', 3.4); for (const part of parts.filter(({ from }) => from === 'seat')) assert.deepEqual(RIG.transform(state, RIG.pose(state, { channels: channelsAt(opened), assets: new Set() }), part), RIG.transform(state, poseAt(opened), part));
  // the shell is cleared from a beat only once the making is there, and the making may come between two beats
  for (const beat of timeline.beats) for (const spec of beat.clear || []) assert.equal(spec.once, 'making', beat.id); assert.equal(ASSETS.between, true); assert(ASSETS.wait >= 5000 && ASSETS.wait <= 9000);
});

test('One making step after another, each once: blocks, filling, side pieces, main sheet, brush, layers with their patches, bag, mold out, cut', () => {
  const first = (name, over = 0) => { for (let t = 0; t <= timeline.duration; t += 0.02) if (channelsAt(t)[name] > over) return t; return null; }, last = (name, value) => { for (let t = timeline.duration; t >= 0; t -= 0.02) if (channelsAt(t)[name] < value && channelsAt(Math.min(timeline.duration, t + 0.02))[name] >= value) return t; return null; };
  const row = ['close', 'filled', 'sides', 'main', 'brush', 'lay', 'bag', 'cure', 'draw', 'trim', 'off'].map((name) => first(name)); row.forEach((t, k) => { if (k) assert(t > row[k - 1], `step ${k}: ${row}`); });
  // Every clock runs forward only while its step is told, and never runs a second time.
  for (const [name, id] of [['close', 'mold'], ['filled', 'mold'], ['sides', 'cloth'], ['main', 'cloth'], ['brush', 'resin'], ['lay', 'layup'], ['draw', 'demold'], ['trim', 'trim'], ['off', 'trim']]) {
    const beat = beatOf(id); let before = 0, rises = 0, up = false;
    for (let t = 0; t <= timeline.duration; t += 0.01) { const v = channelsAt(t)[name]; if (v > before + 1e-9) { assert(t >= beat.start - 0.011 && t <= beat.end + 0.011, `${name} at ${t}`); if (!up) rises++; up = true; } else if (v < before - 1e-9) up = false; before = v; }
    assert(rises === 1 || name === 'trim', `${name} starts ${rises} times`);
  }
  // The brush: a few rows over one area, then the wet runs on over the rest while nothing but the front moves.
  assert(BRUSH.rows >= 3 && BRUSH.rows <= 6); assert.equal(brushAt(BRUSH.done + 1).shown, 0); assert(brushAt(BRUSH.end).front < -100);
  let front = Infinity; for (let clock = 0.01; clock <= BRUSH.end; clock += 0.01) { const now = brushAt(clock).front; assert(now <= front + 1e-9, `the wet runs back at ${clock}`); front = now; }
  // From one row to the next its handle passes through upright: from picture to picture (a thirtieth of a second) it never swings over in one.
  for (let clock = BRUSH.enter; clock < BRUSH.done; clock += 1 / 30) { const [a, b] = [brushAt(clock), brushAt(clock + 1 / 30)]; assert(Math.abs(a.side - b.side) < 0.6, `the brush swings over at ${clock.toFixed(2)}`); }
  // Layers 2 to 20 and the one patch shown between two of them: every one is seen coming and all are down at the end (their order and pace: carbon-patches.test.mjs).
  const laying = beatOf('layup'), came = new Set(); for (let t = laying.start; t < laying.end; t += 0.02) for (const name of onStage(t, 0.9)) if (/^Laid/.test(name)) came.add(name);
  assert.deepEqual([...came].sort(), parts.filter(({ name }) => /^Laid layer|^Laid patch 02/.test(name)).map(({ name }) => name).sort()); assert.equal(came.size, 21);
  assert(Math.abs(channelsAt(laying.end - 0.01).lay - LAYUP.end) < 1e-9); assert.deepEqual(onStage(laying.end - 0.01).filter((name) => /^Laid/.test(name)), Array.from({ length: 20 }, (unused, k) => `Laid layer ${String(k + 1).padStart(2, '0')} of 20`));
  // A part that has not begun is away: shown at no strength it would still cast its shadow.
  assert.equal(layupAt(0).plies(2).shown, 0); const faint = (t) => { const pose = poseAt(t); return parts.filter((part) => { const place = part.from === 'tour' || part.spec?.shadow === false ? null : placeOf(pose, part); return place && (place.opacity ?? 1) < 1e-6; }).map(({ name }) => name); };
  for (let t = 0.1; t < timeline.duration - 0.1; t += 0.1) { const now = faint(t); if (now.length) assert.deepEqual(faint(t + 0.03).filter((name) => now.includes(name)), [], `at ${t.toFixed(1)}`); }
  // Soft parts are shown in shapes that were stored: their clocks stay within the stored fall.
  const most = (name) => { let m = 0; for (let t = 0; t <= timeline.duration; t += 0.02) m = Math.max(m, channelsAt(t)[name]); return m; };
  for (const [name, seconds] of Object.entries(FALL)) assert(Math.abs(most(name) - 1 - seconds) < 1e-6, name);
  assert(Object.keys(FALL).length === 3 && poses);
});

test('The work is held by something whenever it is at rest: cradle, stand, board; and the last thing it stands on is the page\'s own floor', () => {
  const work = ['mould blocks', 'laminate', 'laid layers', 'shell'].flatMap((group) => parts.filter((part) => part.group === group));
  const low = (t) => { const pose = poseAt(t), beat = timeline.beats[beatIndexAt(timeline, t)]; let least = Infinity; for (const part of work) { const place = placeOf(pose, part); if (!place || presence(place) * cleared(beat, t, part.name) < 0.9) continue; const [x, y, z, w] = place.quaternion; for (let i = 0; i < part.position.length; i += 9) { const [a, b, c] = [part.position[i], part.position[i + 1], part.position[i + 2]], u = 2 * (y * c - z * b), v = 2 * (z * a - x * c), s = 2 * (x * b - y * a); least = Math.min(least, c + w * s + x * v - y * u + place.position[2]); } } return least / MM; };
  const rests = (t) => onStage(t, 0.9).filter((name) => name.startsWith('tour-')); let still = 0;
  for (let t = at('mold', 1.2); t < at('status', 0); t += 0.1) {
    const a = channelsAt(t), b = channelsAt(t + 0.1); if (a.turn !== b.turn || a.lift !== b.lift || a.hold !== b.hold) continue; still++;
    const held = rests(t); assert.equal(held.length, 1, `${t.toFixed(1)}: ${held}`);
    const place = { 'tour-cradle': PLACE.cradle, 'tour-stand': PLACE.stand }[held[0]] || (a.draw > 0 || a.turn < 0 ? PLACE.back : PLACE.bag); assert(Math.abs(a.turn - place[0]) < 1e-6 && Math.abs(a.lift - place[1]) < 1e-6, `${t.toFixed(1)}: ${held} ${a.turn} ${a.lift}`);
  }
  assert(still > 250, `${still}`);
  for (const t of [at('trim', 2), at('trim', 9.5)]) assert(Math.abs(low(t) - BOARD_TOP) < 1, `on the board: ${low(t).toFixed(1)}`);
  assert(low(0) > 3 && low(0) < 8 && Math.abs(low(0) - low(timeline.duration)) < 1e-6);
  assert.deepEqual(placed([0, 0, 0], PLACE.upright).map((v) => Math.round(v)), [0, 0, 0]);
});

test('Nothing runs into anything at the moments looked at longest (the whole sweep is tools/model-tour/carbon-tour/clearance.mjs)', () => {
  for (const t of [at('mold', 3), at('mold', 9), at('cloth', 9), at('resin', 2.4), at('layup', 2.6), at('layup', 6), at('bag', 7), at('demold', 1.2), at('demold', 5), at('trim', 6)]) assert.deepEqual(contacts(t).map(([a, b, deep]) => `${a} / ${b} ${deep.toFixed(2)} mm at ${t.toFixed(1)}`), []);
  const stand = at('mold', 11), raised = contacts(stand, (placedPart) => { if (placedPart.part.name === 'tour-stand') placedPart.position = placedPart.position.map((v, k) => v + (k === 2 ? 25 * MM : 0)); }); assert(raised.length > 0, 'a stand 25 mm too high is noticed');
});
