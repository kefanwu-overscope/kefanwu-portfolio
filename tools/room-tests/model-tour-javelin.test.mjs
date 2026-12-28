// The Javelin's model tour (project-model-tour-javelin-20261223.js) in Node, without a browser: its timeline and chapters, exact seeking,
// hand-overs without a jump, its words against the page's data, what it must not say or show (nothing has flown), and the way the body tips
// for each faster pair, worked out again from where the motors sit. The Chrome side: tools/hero-tests/model-tour-javelin.test.cjs;
// clearances: tools/model-tour/javelin-tour/clearance.mjs.
import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import { existsSync, readFileSync } from 'node:fs';
import { buildTimeline, beatIndexAt, cameraAt, captionAt, channelAt, explodeAt, lightAt, overlayDraw, stageStrings, tourConflicts, TOUR_MODULES } from '../../project-model-tour-20261221.js';
import * as PROPS from '../../project-model-tour-javelin-props-20261225.js';
import { AIRCRAFT, BENCH, CENTRE, MM, PAIRS, RIG, SCREENED, SLICE, TOUR, attitude, spinOf, strapAt } from '../../project-model-tour-javelin-20261223.js';
import * as TEST from '../../project-model-tour-javelin-prototype-20270116.js';
import { QUARTERS, TURNS } from '../../project-model-tour-javelin-rig-20261223.js';

const read = (name) => readFileSync(new URL(`../../${name}`, import.meta.url), 'utf8');
const manifest = JSON.parse(read(`assets/studio-motion/${JSON.parse(read('assets/studio-motion/index.json')).projects.javelin.manifest}`));
const timeline = buildTimeline(TOUR), state = RIG.prepare(manifest);
const parts = [...manifest.nodes.map(({ name, group }) => ({ name, group })), ...RIG.procedural.map(({ name, group }) => ({ name, group, own: true }))];
const beatOf = (id) => timeline.beats.find((beat) => beat.id === id);
const channelsAt = (t) => Object.fromEntries(RIG.channels.map((name) => [name, channelAt(timeline, t, name)]));
const placement = (t) => { const pose = RIG.pose(state, { channels: channelsAt(t), t }); return parts.map((part) => [part.name, RIG.transform(state, pose, part)]); };
const ease = (u) => { const x = Math.max(0, Math.min(1, u)); return x * x * (3 - 2 * x); }, ramp = ([a, b], t) => ease((t - a) / (b - a)); // (as the renderer's clearAt)
const cleared = (beat, t, name) => Math.min(1, ...(beat.clear || []).filter((spec) => spec.parts.includes(name)).map(({ out, in: back, floor = 0 }) => Math.max(1 - ramp(out, t - beat.start), floor, back ? ramp(back, t - beat.start) : 0)));
const onStage = (t) => { const beat = timeline.beats[beatIndexAt(timeline, t)]; return placement(t).filter(([name, place]) => place.visible && (place.opacity ?? 1) > 0.02 && cleared(beat, t, name) > 0.02).map(([name]) => name); };
const data = vm.createContext({ window: {} });
for (const name of ['project-data.js', 'case-study-data.js', 'case-study-supplements.js', 'case-study-media.js']) vm.runInContext(read(name), data, { filename: name });
const roots = { caseStudyData: data.window.caseStudyData, projectData: data.window.projectData, caseStudySupplements: data.window.caseStudySupplements };
const field = (path) => path.replace(/\[(\d+)\]/g, '.$1').split('.').reduce((value, key, i) => (i ? value?.[key] : roots[key]), null);
const fold = (value) => String(value).replace(/\s+/g, ' ').trim().replace(/[.]$/, '').toLowerCase();
const words = (text) => text.split(/\s+/).filter(Boolean).length;
const round = (value) => JSON.parse(JSON.stringify(value, (key, v) => (typeof v === 'number' ? +v.toFixed(9) : v)));
const snapshot = (t) => { const beat = timeline.beats[beatIndexAt(timeline, t)];
  return round({ camera: cameraAt(timeline, t), channels: channelsAt(t), placement: placement(t).map(([name, { position, quaternion, visible, opacity }]) => [name, position, quaternion, visible, opacity]), caption: captionAt(timeline, t), light: lightAt(timeline, t), explode: explodeAt(timeline, t),
    overlays: beat.overlays.map((overlay) => overlayDraw(overlay, t, beat)) }); };
const turned = ([x, y, z, w], [a, b, c]) => { const tx = 2 * (y * c - z * b), ty = 2 * (z * a - x * c), tz = 2 * (x * b - y * a); return [a + w * tx + y * tz - z * ty, b + w * ty + z * tx - x * tz, c + w * tz + x * ty - y * tx]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

const DESIGN = ['result', 'goal', 'sequence', 'thrust', 'prototype', 'sunroof', 'stabilizers', 'shape', 'inside', 'propellers'], FABRICATION = ['printed', 'tubes', 'assembly', 'bench', 'status'];
// The few words on stage that are not the page's own sentences: what a picture or a number is.
const STAGE_ONLY = ['Intended', 'Calculated', '8S, 10% slip assumed', 'Diameter × pitch', '5 × 5 in', '5.25 × 6.25 in', '5.5 × 6.5 in', '6 × 6 in', '6.5 × 6.5 in', 'Pitch speed', 'km/h', 'Pitch speed, km/h', 'Goal 300 km/h', 'Too slow', 'Tip Mach', 'at 300 km/h', 'Tip Mach at 300 km/h', 'Limit 0.80', 'Tip too fast', 'Fits both'];

test('The engine lists the Javelin\'s tour; two chapters; every caption stands long enough for its words', () => {
  assert.equal(TOUR_MODULES.javelin, './project-model-tour-javelin-20261223.js');
  assert.equal(TOUR.key, 'javelin'); assert.equal(TOUR.sourceMotion, false);
  assert.deepEqual(timeline.beats.map(({ id }) => id), [...DESIGN, ...FABRICATION]);
  assert.deepEqual(timeline.chapters.map(({ label, count }) => [label, count]), [['Design', DESIGN.length], ['Fabrication', FABRICATION.length]]);
  // (the first prototype's three captions are one scene, under one name)
  assert.equal(new Set(timeline.beats.map(({ eyebrow }) => eyebrow)).size, timeline.beats.length - 2, 'each step has a name of its own in the timeline');
  assert.deepEqual(timeline.beats.filter(({ eyebrow }) => eyebrow === 'Prototype').map(({ id }) => id), ['prototype', 'sunroof', 'stabilizers']);
  assert(timeline.duration >= 65 && timeline.duration <= 127, `${timeline.duration} s`);
  for (const beat of timeline.beats) {
    const [a, b] = beat.caption, longest = Math.max(...['line', 'phoneLine'].filter((key) => beat[key]).map((key) => words(beat.title.text) + words(beat[key].text)));
    assert(b - a >= Math.max(4.3, 0.18 * longest) - 1e-9, `${beat.id}: ${(b - a).toFixed(2)} s for ${longest} words`);
    assert(beat.holdTime > a + 0.6 && beat.holdTime < b - 0.3, `${beat.id}: its still picture shows the words whole`);
  }
  assert.deepEqual(tourConflicts(timeline), []);
});

test('The page registers the same tour: its id, steps, chapters and footprint; the pinned story keeps the model it was written for', () => {
  const renderer = read('case-study.js'), entry = Function(`return ${/javelin: (\{ id: .*\}),?\r?\n/.exec(renderer)[1]}`)();
  assert.equal(entry.id, TOUR.id); assert.equal(entry.steps, TOUR.beats.length); assert.deepEqual(entry.chapters, timeline.chapters.map(({ label, count }) => [label, count]));
  assert.deepEqual(entry.footprint, { ...TOUR.footprint }); assert.equal(`./project-model-tour-javelin-${entry.module}.js`, TOUR_MODULES.javelin);
  const story = Function(`return ${/const STORY_MODELS = (\{.*?\});/.exec(read('project-case-3d.js'))[1]}`)().javelin;
  assert.equal(story, 'assets/studio-motion/javelin/manifest.abd6d43cbbda460e.json'); assert(existsSync(new URL(`../../${story}`, import.meta.url)));
});

test('The last picture is the first one: the whole closed aircraft, nothing of the bench or the tour\'s own; seeking is exact both ways', () => {
  const [first, last] = [0, timeline.duration].map((t) => { const shown = onStage(t); assert.deepEqual([...shown].sort(), AIRCRAFT.filter((name) => manifest.nodes.find((node) => node.name === name).visible).sort()); /* (all but the packs' folded leads: they are plugged in) */ return placement(t).filter(([name]) => AIRCRAFT.includes(name)); });
  for (const t of [0, timeline.duration]) { const now = snapshot(t); assert.deepEqual([now.camera.from, now.camera.to, now.camera.u || 0], [0, 0, 0]); assert.equal(now.caption.index, -1); assert(now.overlays.every((drawn) => drawn === 0)); }
  first.forEach(([name, place], i) => { for (const key of ['position', 'quaternion']) place[key].forEach((v, k) => assert(Math.abs(v - last[i][1][key][k]) < 1e-9, `${name} ${key}`)); });
  // (and it is the package's own pose, the one its cover is drawn from)
  for (const node of manifest.nodes) if (AIRCRAFT.includes(node.name) && node.visible) { const [, place] = first.find(([name]) => name === node.name); node.transform.position.forEach((v, k) => assert(Math.abs(v - place.position[k]) < 1e-6, node.name)); }
  const times = Array.from({ length: 300 }, (unused, i) => i / 299 * timeline.duration), forward = times.map(snapshot);
  assert.deepEqual([...times].reverse().map(snapshot).reverse(), forward);
});

test('Nothing jumps: from one picture to the next no part moves far, and a part comes or goes only while it is not to be seen', () => {
  const step = 1 / 120; let before = placement(0), beat0 = timeline.beats[0], t0 = 0;
  for (let t = step; t <= timeline.duration; t += step) {
    const now = placement(t), beat = timeline.beats[beatIndexAt(timeline, t)];
    const visible = now.filter(([name, part]) => part.visible && (part.opacity ?? 1) * cleared(beat, t, name) > 0.02);
    const props = visible.filter(([name]) => /^(propeller_|candidate_)/.test(name));
    assert(!(props.length === 1 && visible.length === 1), `lone blade at ${beat.id} ${t}`);
    if (beat.id === 'propellers') {
      assert(!props.some(([name]) => name.startsWith('propeller_')), 'no aircraft blade among the candidates');
      assert(props.length === 0 || props.length === PROPS.shownOn(false).length, 'the row enters and leaves together');
    }
    now.forEach(([name, place], i) => {
      const old = before[i][1], a = old.visible ? (old.opacity ?? old.fade?.presence ?? 1) * cleared(beat0, t0, name) : 0, b = place.visible ? (place.opacity ?? place.fade?.presence ?? 1) * cleared(beat, t, name) : 0;
      if (name === 'wing_slice' && channelsAt(t).slice < 0.05) return; // (it comes out of the inside of the wing)
      if (/^pack_/.test(name) && !channelsAt(t).cover && !channelsAt(t).quarters && !channelsAt(t).nose) return; // (taken out of the closed bay unseen, to be put in again)
      if (Math.min(a, b) < 0.2) { // (the finished strap takes the closing one's place, webbing for webbing: STEPS)
        const swap = /^strap/.test(name) && [a, b].includes(1); assert(Math.abs(a - b) < 0.25 || swap, `${name} ${a ? 'goes' : 'comes'} by ${Math.abs(a - b).toFixed(2)} at ${beat.id} ${(t - beat.start).toFixed(3)}`); return;
      }
      const move = Math.hypot(...place.position.map((v, k) => v - old.position[k])) / MM;
      assert(move < 12, `${name} moves ${move.toFixed(1)} mm in 1/120 s at ${beat.id} ${(t - beat.start).toFixed(3)}`);
    });
    before = now; beat0 = beat; t0 = t;
  }
  // Something is on the page at every moment but a hand-over's few pictures.
  for (let t = 0, empty = 0; t <= timeline.duration; t += 0.05) { empty = onStage(t).length ? 0 : empty + 0.05; assert(empty <= 0.16, `an empty page at ${t.toFixed(2)} s`); }
});

test('The look inside: the front bay with its cover off, then the rear, where the skins turn see-through round what lies in them', () => {
  const beat = beatOf('inside'), [front, rear] = beat.overlays.filter(({ kind }) => kind === 'parts'), inside = (t) => (name) => cleared(beat, t, name);
  assert.deepEqual(front.items.map(({ label }) => label.text), ['Flight Controller', 'GPS Module', 'FPV camera', 'pitot tube']); assert.deepEqual(rear.items.map(({ label }) => label.text), ['ESC', 'Video Transmitter', 'tail-mounted antenna']);
  assert(front.out[1] < rear.draw[0] && beat.holdTime > front.draw[1] && beat.holdTime < front.out[0] && rear.hold > rear.draw[1] && rear.hold < rear.out[0], 'one group after the other, each placed while it is read');
  const first = inside(beat.holdTime), then = inside(rear.hold);
  for (const name of ['flight_controller', 'gnss_patch', 'pack_1', 'nose', 'tail', 'wing_top_right']) assert.equal(first(name), 1, name);
  assert.equal(first('cover'), 0); assert.equal(then('cover'), 0);
  for (const q of QUARTERS) { assert.equal(then(`esc_board_${q}`), 1, q); assert(then(`wing_${q}`) < 0.25, q); }
  for (const name of ['transmitter', 'antenna_head', 'remote_id']) assert.equal(then(name), 1, name);
  assert(then('tail') < 0.25 && then('nose') < 0.25);
  // (where the identification board sits is not known from any record: it is drawn, and never named)
  assert(!stageStrings(TOUR).some(({ text }) => /remote id/i.test(text)));
});

test('Every word on the stage is the page\'s own, from the field it names, but for "Intended" and the comparison\'s own signs, sizes and limits', () => {
  const strings = stageStrings(TOUR); assert(strings.length >= 30);
  for (const { beat, field: slot, text, source } of strings) {
    if (!source && STAGE_ONLY.includes(text)) continue;
    const value = field(source); assert.equal(typeof value, 'string', `${beat}/${slot}: ${source}`);
    assert(fold(value).includes(fold(text)), `${beat}/${slot}: "${text}" is in ${source}`);
    assert.match(source, /^(caseStudyData|projectData|caseStudySupplements)\.javelin\./);
    assert(!/detailParagraphs/.test(source));
  }
});

test('It says what has not happened: nothing has flown, 300 km/h is a target, and the bench test claims no thrust, current or propeller', () => {
  const said = stageStrings(TOUR).map(({ text }) => text).join(' | ');
  assert.match(beatOf('bench').line.text, /^The motors have been spun on a white bench stand; the aircraft has not flown\.$/);
  assert.match(beatOf('status').line.text, /300 km\/h is a design target, not flight-validated/); assert.match(beatOf('goal').line.text, /targeting 300 km\/h/);
  assert.match(beatOf('sequence').line.text, /intended/);
  assert(!/\b(kgf?|grams?|newtons?|amps?|\d+\s?A|static thrust|thrust stand)\b/i.test(said)); assert(!/clockwise|\bCCW?\b/i.test(said), 'no direction of a rotor is stated');
  assert(!/\b(flew|flown at|reached|achieved|flight-tested)\b/i.test(said)); assert(!/[↗↖↘↙一-鿿]/.test(said));
  const source = read('project-model-tour-javelin-20261223.js') + read('project-model-tour-javelin-rig-20261223.js') + read('project-model-tour-javelin-prototype-20270116.js');
  assert(!/[A-Z]:[\\/]|Users[\\/]|drive\.google/i.test(source), 'no private path');
  for (const [, file] of source.matchAll(/['"](assets\/[^'"]+)['"]/g)) assert(existsSync(new URL(`../../${file}`, import.meta.url)), file);
});

test('On the stand only the bare motors turn, once it stands and the strap is tied; anywhere else the stand is gone, and the body never turns on it', () => {
  const bench = beatOf('bench'); let turning = 0;
  for (let t = 0; t <= timeline.duration; t += 0.05) {
    const c = channelsAt(t), next = channelsAt(Math.min(timeline.duration, t + 0.05)), inBench = t >= bench.start && t < bench.end, shown = onStage(t);
    if (shown.includes('stand')) { assert(['bench', 'status'].includes(timeline.beats[beatIndexAt(timeline, t)].id)); assert(!c.pitch && !c.yaw && !c.roll); assert(!shown.some((name) => /^propeller|^nut/.test(name)) , `no propeller on the stand (${t.toFixed(2)})`); }
    if (inBench && next.spin !== c.spin && next.spin > c.spin) { turning += 1; assert(c.stand === 0 && c.tied === 1 && c.ground === 1, `${(t - bench.start).toFixed(2)}`); }
  }
  assert(turning > 40, 'they are seen to turn');
  // The spin of every run ends on whole turns, so the bells stop as they stood.
  for (const id of ['thrust', 'bench']) { const beat = beatOf(id); let most = 0; for (let t = beat.start; t < beat.end - 0.002; t += 0.01) most = Math.max(most, channelsAt(t).spin); assert(Math.abs(most - 1440) < 2, `${id}: ${most}`); }
});

test('Each faster pair tips the body the way its pull turns it about its middle, and only while that pair turns faster', () => {
  const beat = beatOf('thrust'), far = (name) => { let most = 0, at = 0; for (let t = beat.start; t < beat.end; t += 0.01) { const v = channelsAt(t)[name]; if (Math.abs(v) > Math.abs(most)) { most = v; at = t; } } return [most, at]; };
  const axle = Object.fromEntries(QUARTERS.map((q) => [q, manifest.nodes.find(({ name }) => name === `shaft_${q}`).transform.position]));
  const about = (names, torque) => names.reduce((sum, q) => torque(q).map((v, k) => v + sum[k]), [0, 0, 0]);
  // The rotors pull towards the nose, which is -x.
  const pull = (q) => cross(axle[q].map((v, k) => v - CENTRE[k]), [-1, 0, 0]), drag = (q) => [-TURNS[q], 0, 0];
  for (const [name, turn, axis, torque] of [['top', 'pitch', 1, about(PAIRS.top, pull)], ['right', 'yaw', 2, about(PAIRS.right, pull)], ['pair', 'roll', 0, about(PAIRS.pair, drag)]]) {
    const [angle, at] = far(turn); assert(Math.abs(angle) >= 5 && Math.abs(angle) <= 12, `${turn} ${angle}`);
    assert.equal(Math.sign(angle), Math.sign(torque[axis]), `${name} pair faster: ${turn}`); assert(Math.abs(torque[axis]) > 0.1);
    for (const k of [0, 1, 2]) if (k !== axis) assert(Math.abs(torque[k]) < 0.02, `${name}: about one axis only`);
    assert(channelsAt(at).spin > 0); const q = PAIRS[name][0], other = QUARTERS.find((name2) => !PAIRS[name].includes(name2)), rate = (quarter) => Math.abs(spinOf(channelsAt(at + 0.05), quarter) - spinOf(channelsAt(at - 0.05), quarter)) / 0.1;
    assert(rate(q) > rate(other) + 20, `${name} turns faster while the body tips`);
  }
  // Neighbours turn opposite ways, a diagonal the same way.
  assert.equal(TURNS.top_left, TURNS.bottom_right); assert.equal(TURNS.top_right, TURNS.bottom_left); assert.equal(TURNS.top_left, -TURNS.top_right);
  // Slow enough to be followed: never faster than two blades past a place in a third of a second.
  for (let t = beat.start; t < beat.end - 0.06; t += 0.05) for (const q of QUARTERS) assert(Math.abs(spinOf(channelsAt(t + 0.05), q) - spinOf(channelsAt(t), q)) / 0.05 < 540, `${q} at ${t}`);
});

test('The intended sequence turns the nose up and then over to level, about the body\'s own middle', () => {
  const beat = beatOf('sequence'), nose = (t) => turned(attitude(channelsAt(t)), [-1, 0, 0]);
  assert.deepEqual(round(nose(beat.start + 2.5)).map((v) => Math.round(v * 1000) / 1000 + 0), [0, 0, 1], 'straight up');
  assert.deepEqual(round(nose(beat.end - 0.5)).map((v) => Math.round(v * 1000) / 1000 + 0), [-1, 0, 0], 'level');
  const c = channelsAt(beat.start + 4); assert(!c.spin && !c.yaw && !c.roll, 'nothing else moves');
});

test('The tour\'s own strap ends where the package\'s strap lies, and the slice has the wing\'s own outline', () => {
  const laid = strapAt(1), radius = laid.filter(([, z]) => z > 10).map(([y, z]) => Math.hypot(y, z));
  assert(Math.min(...radius) > 41 && Math.max(...radius) < 43.5, 'over the body');
  assert(strapAt(0).at(-1)[1] > 100, 'open, its free end stands up'); assert.equal(strapAt(0.5).length, laid.length);
  assert(SLICE.span[0] > 50 && SLICE.span[1] < 100 && SLICE.back[0] - SLICE.front > 70);
  assert.deepEqual(BENCH.filter((name) => !manifest.nodes.some((node) => node.name === name)), []);
});

test('"Intended" stands beside the turn, and the propellers compared are rows of the owner\'s screening under "Calculated" and what they assume', () => {
  const sequence = beatOf('sequence'), arc = sequence.overlays.find(({ kind }) => kind === 'mark'), local = (t) => t - sequence.start;
  assert.equal(arc.label.text, 'Intended'); assert(local(arc.draw[1]) <= 1.5 && local(arc.out[0]) >= 7.9, 'from the first turn to the last');
  assert.equal(sequence.ghosts.length, 1); assert.equal(sequence.ghosts[0].at.length, 2); assert(sequence.ghosts[0].parts.every((name) => AIRCRAFT.includes(name)));
  const beat = beatOf('propellers'), chart = beat.overlays.find(({ kind }) => kind === 'compare');
  assert.deepEqual(chart.tags.map(({ text }) => text), ['Calculated', '8S, 10% slip assumed']); assert.equal(chart.rows[1].short.text, 'Tip Mach at 300 km/h');
  assert.equal(SCREENED.length, 10); assert.deepEqual(chart.rows.map(({ of, at }) => [of, at]), [['speed', 300], ['mach', 0.8]]);
  // The script's own check, worked out again: helical tip speed at 300 km/h over 343 m/s, at the estimated 37,128 RPM, for the diameters it screened (in).
  const mach = (inches) => Math.hypot(Math.PI * inches * 0.0254 * 37128 / 60, 300 / 3.6) / 343, speedOf = (pitch) => pitch * 0.0254 * 37128 * 60 / 1000 * 0.9;
  for (const [d, p, speed, tip] of SCREENED) { assert(Math.abs(mach(d) - tip) < 0.002, `${d} in: ${tip}`); assert(Math.abs(speedOf(p) - speed) < 0.2, `${p} in: ${speed}`); }
  assert.equal(SCREENED.filter((row) => row[4]).length, 3);
  // Five side by side, three on a phone: too slow, tip too fast and the one that clears both lines are there on either; its row within the RPM limit is the one shown.
  for (const [narrow, count] of [[false, 5], [true, 3]]) { const rows = PROPS.shownOn(narrow); assert.equal(rows.length, count); assert(rows.every((row) => SCREENED.includes(row))); assert.deepEqual([...new Set(rows.map(PROPS.fails))], ['speed', null, 'mach']); assert.equal(rows.filter((row) => !PROPS.fails(row)).length, 1); assert.equal(rows.find((row) => !PROPS.fails(row))[4], true); }
  assert.deepEqual(chart.candidates, PROPS.shownOn(false)); assert.deepEqual(chart.sizes.map(({ text }) => text), ['5 × 5 in', '5.25 × 6.25 in', '5.5 × 6.5 in', '6 × 6 in', '6.5 × 6.5 in']);
  // One at a time: each goes pale only once its own measure has come to rest, and all of it stands at the hold.
  chart.candidates.forEach((row, k) => { const why = PROPS.fails(row), fall = chart.falls[k]; assert.equal(Boolean(fall), Boolean(why)); if (why) assert(fall[0] >= chart.rows.find(({ of }) => of === why).rise[1]); });
  const at = PROPS.comparisonAt(chart, 7.4); assert(at.every(({ rise, dropped, fails }) => rise.speed === 1 && rise.mach === 1 && dropped === (fails ? 1 : 0)));
  const said = stageStrings(TOUR).filter((one) => one.beat === 'propellers').map(({ text }) => text).join(' '); assert(!/\b(fitted|flown|chosen|selected|bought)\b|\dE\b|\bEC\b|APC|Pylon/.test(said), 'no propeller is named or said to be the one used');
  // True sizes at one scale, and the twist of the asked pitch: at 40 mm out on the blade its helix.
  for (const [d, p] of PROPS.shownOn(false)) { const { p: points, t } = PROPS.propellerMesh(d, p), tip = Math.max(...points.map(([, , z]) => z)); assert(Math.abs(2 * tip - 25.4 * d) < 1e-6, `${d} in across`);
    const s = d / 5, edges = new Map(); for (const f of t) f.forEach((a, i) => { const b = f[(i + 1) % 3], key = [a, b].sort((x, y) => x - y).join(); edges.set(key, (edges.get(key) || 0) + 1); }); assert([...edges.values()].every((n) => n === 2), 'closed');
    assert(Math.abs(PROPS.twistAt(40, d, p) + Math.atan(5 * 25.4 / (2 * Math.PI * 40)) - Math.atan(p * 25.4 / (2 * Math.PI * 40 * s))) < 1e-9); }
});

test('The first prototype: no stabilizers and no motors, on its stick in the wind and swinging more and more; then the four slide on, one after another, and nothing is claimed after that', () => {
  const [first, roof, four] = ['prototype', 'sunroof', 'stabilizers'].map(beatOf), fitted = (names) => names.filter((name) => /^(propeller|bell|motor_base|flight_controller|pitot|nose$|tail$)/.test(name));
  const bare = onStage(first.start + 3.2); assert.deepEqual([...bare].sort(), ['proto_body', ...QUARTERS.map((q) => `proto_wing_${q}`)].sort(), 'the bare printed shape alone');
  for (let t = roof.start; t < roof.end; t += 0.1) { const shown = onStage(t); assert.deepEqual(fitted(shown), []); assert(!shown.some((name) => /stabilizer/.test(name))); assert(shown.includes('proto_stick') && shown.includes('proto_car')); }
  // Moving air is drawn in this test and nowhere else.
  for (let t = 0; t <= timeline.duration; t += 0.05) if (onStage(t).includes('proto_air')) assert.equal(timeline.beats[beatIndexAt(timeline, t)].id, 'sunroof');
  const yaw = (t) => { const c = channelsAt(t); return Math.abs(TEST.swingAt(c.gust).yaw * c.swing); }, most = (a, b) => { let m = 0; for (let t = a; t < b; t += 0.02) m = Math.max(m, yaw(roof.start + t)); return m; };
  assert(most(0.5, 1.5) < 8 && most(1.5, 3) < most(3, 6) && most(3, 6) > 30 && most(3, 6) < 60, 'it grows');
  assert(yaw(roof.end - 0.001) < 0.1, 'and is held still again as the air stops');
  // The stick goes through the prototype's middle and turns nothing off its place: the hole stays round it at every angle.
  for (let t = roof.start; t < roof.end; t += 0.05) { const pose = RIG.pose(state, { channels: channelsAt(t), t }), [stick, body] = ['proto_stick', 'proto_body'].map((name) => RIG.transform(state, pose, { name })), place = (part, p) => turned(part.quaternion, p).map((v, k) => v + part.position[k]);
    if (channelsAt(t).stick < 1) continue; for (const z of [-41, 0, 41]) { const p = [TEST.STICK.x * MM, 0, CENTRE[2] + z * MM], [a, b] = [place(stick, p), place(body, p)]; assert(Math.hypot(...a.map((v, k) => v - b[k])) < 1e-6); } }
  const on = (t) => TEST.FINS.filter((name) => onStage(four.start + t).includes(name)).length; assert.deepEqual([0.7, 1.35, 1.75, 2.15, 2.7].map(on), [0, 1, 2, 3, 4]);
  assert.deepEqual(TEST.PROTOTYPE.filter((name) => onStage(four.end + 0.01).includes(name)), []);
  const said = stageStrings(TOUR).filter(({ beat }) => ['prototype', 'sunroof', 'stabilizers'].includes(beat)).map(({ text }) => text).join(' | ');
  assert.match(said, /very unstable/); assert(!/\d|\b(stable|steady|solved|fixed|retest|flew|flight)\b/i.test(said), said);
});
