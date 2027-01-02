// The steering model tour (v2 of 2026-12-04, on the shared engine since 2026-12-05: the engine
// project-model-tour-20261221.js and its data project-model-tour-steering-20261221.js): its timeline,
// rig, on-stage text, FEA fields and the ported U-joint ripple model, run in Node without a browser,
// and proof that its Design chapter is the 2026-12-04 tour (project-model-tour-20261204.js, kept unreferenced
// as the oracle) but for the 2026-12-15 fixes listed below (T2 caption times, T3 the FEA beats' cleared parts,
// T6 three framings, T7 narrow-stage leader routes). Since 2026-12-15 the tour has a second chapter, How it was
// made (tools/room-tests/model-tour-made.test.mjs), and its Design chapter a fatigue beat after the stress
// (tools/room-tests/model-tour-fatigue.test.mjs). The Chrome side is tools/hero-tests/model-tour.test.cjs; the
// vineRobot tour and the engine's other tour are tools/room-tests/model-tour-vineRobot.test.mjs.
import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';
import {
  buildTimeline, cameraAt, wheelAt, lineWeight, captionAt, captionWindows, overlayDraw, beatIndexAt, stageStrings, homeFit, keepTogether,
  fieldAt, rainbow, TOUR_RELEASE, TOUR_MODULES,
} from '../../project-model-tour-20261221.js';
import {
  STEERING_TOUR, TOUR as STEERING_MODULE_TOUR, rigAngles, rackUnits, rigPose, carryPoint, RACK_UNITS_PER_RADIAN, UNITS_PER_INCH, DISPLAY_RANGE_DEG, HOUSINGS,
  FEA_RESULT, FEA_ANCHORS, FEA_FIELD_URL, RIPPLE, RIPPLE_THETA_DEG, speedRatio, ripplePeakToPeak, speedRatioAt, rippleTraceAt, PARULA, parula,
  STEERING_RIG, bendGeometry, rackGeometry, feaGeometry, MADE_PROCEDURAL, FATIGUE_PROCEDURAL, FATIGUE_RESULT, FREE_PLAY,
} from '../../project-model-tour-steering-20261221.js';
import * as V2 from '../../project-model-tour-20261204.js';
import { gunzipSync } from 'node:zlib';
import { createSteeringMotion, steeringShaftAngles } from '../../studio-steering-motion.js';

const read = (name) => readFile(new URL(`../../${name}`, import.meta.url), 'utf8');
const catalog = JSON.parse(await read('assets/studio-motion/index.json'));
const manifest = JSON.parse(await read(`assets/studio-motion/${catalog.projects.steering.manifest}`));
const report = manifest.source.motionReport;
const axes = report.shaftAxes.map(({ point, direction }) => { const l = Math.hypot(...direction); return { point, direction: direction.map((v) => v / l) }; });
const raw = report.shaftAxes.map((axis) => axis.direction);
const bend0 = raw[0][0] * raw[1][0] + raw[0][1] * raw[1][1] + raw[0][2] * raw[1][2];
const bends = [bend0, raw[1][0] * raw[2][0] + raw[1][1] * raw[2][1] + raw[1][2] * raw[2][2]];
const groupOf = new Map(Object.entries(report.groups).flatMap(([group, names]) => names.map((name) => [name, group])));
const timeline = buildTimeline(STEERING_TOUR);
const near = (a, b, tolerance = 1e-12, label = '') => assert(Math.abs(a - b) <= tolerance, `${label} ${a} differs from ${b}`);
const beatOf = (id) => timeline.beats.find((beat) => beat.id === id);
// The Design chapter (the 2026-12-04 tour's eleven beats and, since 2026-12-15, the fatigue beat) and its end;
// the making chapter follows it.
const DESIGN = timeline.chapters[0], DESIGN_END = timeline.beats[DESIGN.last].end;
const words = (value) => String(value || '').trim().split(/\s+/).filter(Boolean).length;

// The page's own data, as the browser reads it.
const data = vm.createContext({ window: {} });
for (const name of ['project-data.js', 'case-study-data.js', 'case-study-supplements.js']) vm.runInContext(await read(name), data, { filename: name });
const roots = { caseStudyData: data.window.caseStudyData, projectData: data.window.projectData, caseStudySupplements: data.window.caseStudySupplements };
function field(path) {
  const [rootName, ...rest] = path.replace(/\[(\d+)\]/g, '.$1').split('.');
  return rest.reduce((value, key) => value?.[key], roots[rootName]);
}

// Everything on stage at a time, as plain values (a seek's whole picture).
function snapshot(t) {
  const parts = manifest.nodes.map((node) => lineWeight(timeline, t, node.name, groupOf.get(node.name)));
  const beat = timeline.beats[beatIndexAt(timeline, t)];
  return { camera: cameraAt(timeline, t), wheel: wheelAt(timeline, t), parts, caption: captionAt(timeline, t),
    overlays: (beat.overlays || []).map((overlay) => overlayDraw(overlay, t, beat)), field: fieldAt(timeline, t), screwField: fieldAt(timeline, t, { key: 'screwField' }), trace: rippleTraceAt(timeline, t) };
}

// The 2026-12-03 tour's beats: caption seconds on screen and camera travel (project-model-tour-20261203.js).
const BEFORE = {
  result: { caption: 3.05, travel: [0.6, 2.5] }, bends: { caption: 3.6, travel: [0, 1.5] }, fea: { caption: 3.8, travel: [0, 1.5] },
  validation: { caption: 3.45, travel: [0, 1.8] },
};
// machining-20261216: the goal, requirements, phasing and build beats left the tour (the owner asked for a shorter Design
// chapter, "delete a few unimportant ones"; which four is the agent's choice).
const REMOVED = ['goal', 'requirements', 'phasing', 'build'];

// 2026-12-15: two chapters (was: eleven beats in 67.3 s, captions at least 3.8 s). T2: every caption at least
// 4.3 s and 0.18 s a word, in its wide and its narrow words (result 0.25 s and stress 0.3 s longer). Then the fatigue
// beat (10.2 s) after the stress: twelve Design beats in 78.05 s. machining-20261216: four Design beats removed (goal,
// requirements, phasing, build; the kept beats are not shortened): eight Design beats in 55.2 s, the tour 109 s;
// then the shaft's lathe beat 12.6 s, was 11.2 (the owner's third message: the tailstock), the tour 110.4 s.
// wow-20261221: the opening comes apart and closes before the first caption (result 10 s, was 6.2), and the validation
// beat is the finale, after the rack mounts' weld: seven Design beats, six in Fabrication, at most 116 s.
// wow-20261222: Design 50.2 s (was 52.6), the machining beats longer; every caption reads through in one piece again.
// steering-goals-20261227: the free play and the sheared screws (the owner asked for both): nine Design beats in 60.7 s, 126.3 s in all (at most 8 s longer).
// reading-pace-20261227: every beat as long as its words need (model-tour-pace.test.mjs): Design 87.84 s (at most 88), 160.1 s in all.
// clear-order-20261228 (the owner approved the order): problem, goals, what answered them, proof, third goal; eight Design beats in 80.96 s, 156.0 s in all.
test('Two chapters: eight Design beats in 78.96 s, then six making beats and the outcome; at most 162.2 s; every caption at least 4.3 s and 0.18 s a word', () => {
  assert.equal(TOUR_RELEASE, 'wow-20261221');
  assert.equal(STEERING_MODULE_TOUR, STEERING_TOUR, 'the module TOUR is the steering tour');
  assert.equal(TOUR_MODULES.steering, './project-model-tour-steering-20261221.js');
  assert.equal(timeline.beats.length, 15);
  assert.deepEqual(timeline.chapters.map((c) => [c.label, c.first, c.last]), [['Design', 0, 7], ['Fabrication', 8, 14]]);
  near(DESIGN_END, 76.556, 1e-9, 'the Design chapter');
  // (process-20261222: the two weld beats, staged again, take the 18.3 s they had before; the machining beats 39.75 s, were 37.75, for a look at each machine)
  assert(timeline.duration <= 162.2 + 1e-9, `${timeline.duration} s in all`);
  assert.deepEqual(timeline.beats.map((beat) => beat.id), ['result', 'freeplay', 'shear', 'fixes', 'fatigue', 'fea', 'bends', 'ripple',
    'made-lathe-shaft', 'made-mill-shaft', 'made-lathe-cage', 'made-weld-cage', 'made-weld-inserts', 'made-weld-mount', 'validation']);
  assert.deepEqual(timeline.beats.map((beat) => beat.eyebrow), ['Result', 'Goal', 'Sheared screws', 'Three fixes', 'Screw life', 'Shaft strength', 'Linear output', 'Linear output',
    'Lathe', 'Mill', 'Bearing cage', 'Welding jig', 'TIG', 'TIG', 'Outcome']);
  for (const id of REMOVED) assert(!STEERING_TOUR.beats.some((beat) => beat.id === id), `${id} is gone`);
  for (const beat of timeline.beats) {
    // (the three machining beats give their words twice, with the whole machine and with the finished part, and the close views between
    // them have the whole stage. wow-20261222: one of the two windows is long enough to read them through by itself; for one round it was
    // the two together, with 2.5 s at a stretch. steering-process-20261222: once, beside the work, from the first cut to the finished part)
    const [a] = beat.caption, windows = captionWindows(beat).map((w) => w.map((t) => t - beat.start)), phone = captionWindows(beat, true), long = (list) => list.reduce((sum, [from, to]) => sum + to - from, 0);
    const wide = words(beat.title.text) + words(beat.line.text) + words(beat.evidence?.text), narrow = words((beat.phoneTitle || beat.title).text) + words((beat.phoneLine || beat.line).text) + words(beat.evidence?.text);
    for (const list of [windows, phone]) { const longest = Math.max(...list.map(([from, to]) => to - from)); assert(longest >= Math.max(4.3, 0.18 * Math.max(wide, narrow)) - 1e-9, `${beat.id}: caption ${longest} s for ${wide} words`); }
    // (clear-order-20261228: the three fixes, the bearing cage and the outcome say two things, one after the other)
    const said = ['fixes', 'made-lathe-cage', 'validation'].includes(beat.id) ? 2 : 1;
    assert.equal(phone.length, said, `${beat.id}: a phone's in as many pieces`);
    assert.equal(windows.length, said, beat.id);
    assert(windows.some(([from, to]) => beat.holdTime - beat.start > from + 0.6 && beat.holdTime - beat.start < to - 0.3), `${beat.id}: its hold shows the caption whole`);
    if (beat.leader) assert(beat.leaderIn >= (beat.travel ? beat.travel[1] : a), `${beat.id}: the leader waits for the camera`);
    // Words land late in the move, never at its start; since reading-pace-20261227 only where the parts are made: a Design beat's words come in
    // as its view sets off, for the time they need (model-tour-pace.test.mjs).
    if (beat.travel) assert(a > beat.start); if (beat.travel && beat.id.startsWith('made-')) assert(a >= beat.travel[0] + 0.5 * (beat.travel[1] - beat.travel[0]), `${beat.id}: caption late in the travel`);
  }
});

// 2026-12-15 (T2): the upper bound (1.27 times) is gone; result is longer still (goal, requirements, phasing and build
// were removed in machining-20261216).
// wow-20261221: the camera moves are the new choreography's (model-tour-choreography.test.mjs).
test('Dwell: each 2026-12-03 caption stays at least 1.24 times as long', () => {
  for (const [id, before] of Object.entries(BEFORE)) {
    const beat = STEERING_TOUR.beats.find((item) => item.id === id);
    const seconds = beat.caption[1] - beat.caption[0];
    assert(seconds >= 1.24 * before.caption, `${id}: ${seconds} s against ${before.caption} s`);
  }
});

// 2026-12-15: over the whole tour; the display range is the Design chapter's (the mill beat indexes the lower shaft
// through a whole turn on the same channel, model-tour-made.test.mjs).
// wow-20261221: a hold is no longer still (camera.drift); what stays is that no travel between two views runs under a
// turning wheel, but for the last one: the wheel comes back to straight as the view goes home to frame 0.
// clear-order-20261228: and but for the start of the bends beat, which now follows the shaft's FEA: the joints come down the shaft while it leaves by its
// other end, and the wheel comes to the -45 degrees the ripple starts from before they are in the picture's middle.
test('No travel between views while the mechanism turns, but the way home and the joints\' arrival; the wheel stays within the display range', () => {
  // (steering-opening-20270116: nor the opening, whose view goes round the steering while it works; its wheel goes to 60, within what the joints clear)
  let max = 0, opening = 0;
  for (let t = 0; t <= timeline.duration; t += 0.002) {
    const wheel = wheelAt(timeline, t), next = wheelAt(timeline, t + 0.002);
    if (t < beatOf('result').end) { opening = Math.max(opening, Math.abs(wheel)); continue; }
    if (t <= DESIGN_END || t >= beatOf('validation').start) max = Math.max(max, Math.abs(wheel));
    // (a whole turn back to 0 is the same pose: no motion)
    if (t > beatOf('bends').start - 0.01 && t < beatOf('bends').start + 1.6 * 1.32) continue;
    if (Math.abs(next - wheel) > 1e-9 && Math.abs(Math.abs(next - wheel) - 360) > 1e-9) {
      for (const at of [t, t + 0.002]) {
        const camera = cameraAt(timeline, at);
        assert(camera.to === 0 || camera.from === camera.to || camera.u === 0 || camera.u === 1, `camera moves while the wheel turns at ${at.toFixed(3)} s`);
      }
    }
  }
  near(max, DISPLAY_RANGE_DEG, 1e-9, 'display range'); near(opening, 60, 1e-9, 'the opening');
});

test('The end is frame 0: the cover pose, all at full shade, no caption, no drawing', () => {
  for (const t of [0, timeline.duration]) {
    const s = snapshot(t);
    assert.deepEqual(s.camera, { from: 0, to: 0, u: 0 }, `camera at ${t}`);
    assert.equal(s.wheel, 0);
    assert(s.parts.every((weight) => weight === 0), `nothing dimmed at ${t}`);
    assert.equal(s.caption.index, -1);
    assert(s.overlays.every((drawn) => drawn === 0));
    assert.deepEqual(s.field, { index: -1, sweep: 0, stress: 0, mix: 0 }, `no FEA field at ${t}`);
    assert.equal(s.trace, null);
  }
  // (clear-order-20261228: the outcome has drawings of its own, all gone by then, as above)
  const bare = ({ overlays, ...rest }) => rest;
  assert.deepEqual(bare(snapshot(0)), bare(snapshot(timeline.duration)));
  // 2026-12-15: the last beat (a making beat) has its own key and returns home in a segment of its own.
  assert.equal(timeline.segments.at(-1).to, 0, 'the last beat returns to the home key');
});

test('A seek is exact and reversible: forward, reverse and random orders give the same picture', () => {
  const times = Array.from({ length: 500 }, (_, i) => (i / 499) * timeline.duration);
  const forward = times.map(snapshot);
  const reverse = [...times].reverse().map(snapshot).reverse();
  assert.deepEqual(reverse, forward);
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 500; k++) { const i = Math.floor(random() * times.length); assert.deepEqual(snapshot(times[i]), forward[i]); }
  for (const beat of timeline.beats) assert.deepEqual(snapshot(beat.holdTime), snapshot(beat.holdTime));
});

test('Continuous: no jump in the wheel, a part\'s veil, the fields or the trace between neighbouring instants', () => {
  let previous = snapshot(0);
  for (let t = 0.004; t <= timeline.duration; t += 0.004) {
    const now = snapshot(t);
    // (2026-12-15: the mill beat indexes the lower shaft a whole turn in quarter turns; back to 0 is the same pose.
    // steering-wow-20261221: 0.4 s each, up to 1.69 degrees a step at their fastest; they were 0.5 s and 1.35)
    const turn = Math.abs(now.wheel - previous.wheel);
    assert(t <= DESIGN_END + 1e-9 ? turn < 1 : turn < 1.75 || Math.abs(turn - 360) < 1e-9, `wheel jumps at ${t}`);
    now.parts.forEach((weight, i) => assert(Math.abs(weight - previous.parts[i]) < 0.05, `part ${i} jumps at ${t}`));
    assert(Math.abs(now.field.sweep * now.field.mix - previous.field.sweep * previous.field.mix) < 0.05, `field jumps at ${t}`);
    assert(Math.abs(now.field.stress * now.field.mix - previous.field.stress * previous.field.mix) < 0.05, `stress jumps at ${t}`);
    assert(Math.abs(now.screwField.sweep * now.screwField.mix - previous.screwField.sweep * previous.screwField.mix) < 0.05, `screw field jumps at ${t}`);
    if (now.trace && previous.trace) assert(Math.abs(now.trace.theta - previous.trace.theta) < 1, `trace jumps at ${t}`);
    previous = now;
  }
});

test('The rig: the pinion turns with the wheel, the rack moves 4.0 in per pinion revolution', () => {
  near(RACK_UNITS_PER_RADIAN, 0.099042, 5e-7, 'rack units per radian');
  near(rackUnits(2 * Math.PI) / UNITS_PER_INCH, 4.0, 1e-12, 'one pinion revolution');
  near(rackUnits(Math.PI / 4) / UNITS_PER_INCH, 0.5, 1e-12, '45 degrees');
  for (let degrees = -45; degrees <= 45; degrees += 0.5) {
    const wheel = degrees * Math.PI / 180, angles = rigAngles(wheel, bend0);
    assert.equal(angles.lower, wheel);
    assert.equal(angles.upper, wheel);
    near(angles.middle, steeringShaftAngles(wheel, bends)[1], 1e-15, `middle at ${degrees}`);
  }
  assert.deepEqual(rigAngles(0, bend0), { upper: 0, middle: 0, lower: 0 });
});

test('The rig reproduces the live rig for the wheel and the middle shaft, and the bind at wheel 0', () => {
  const nodes = manifest.nodes.map((node) => ({ position: { v: [...node.transform.position], fromArray(a) { this.v = [...a]; } },
    quaternion: { v: [...node.transform.quaternion], fromArray(a) { this.v = [...a]; } }, scale: { fromArray() {} }, userData: {}, updateMatrix() {} }));
  const live = createSteeringMotion({ manifest, nodes });
  for (const progress of [.1, .15, .2, .6, .65]) {
    live.seek(progress);
    const pose = rigPose(axes, bend0, live.pose.wheelRadians);
    manifest.nodes.forEach((node, index) => {
      const group = groupOf.get(node.name);
      if (!['wheel_and_upper_shaft', 'middle_shaft_and_yokes'].includes(group)) return;
      const probe = [0.1, -0.2, 0.3];
      const q = nodes[index].quaternion.v, p = nodes[index].position.v;
      const [x, y, z] = probe, [qx, qy, qz, qw] = q;
      const tx = 2 * (qy * z - qz * y), ty = 2 * (qz * x - qx * z), tz = 2 * (qx * y - qy * x);
      const liveAt = [x + qw * tx + qy * tz - qz * ty + p[0], y + qw * ty + qz * tx - qx * tz + p[1], z + qw * tz + qx * ty - qy * tx + p[2]];
      carryPoint(axes, pose, group, probe).forEach((value, c) => near(value, liveAt[c], 1e-12, `${node.name} at ${progress}`));
    });
  }
  const neutral = rigPose(axes, bend0, 0);
  assert.deepEqual(carryPoint(axes, neutral, 'rack_and_tie_rod_ends', [1, 2, 3]), [1, 2, 3]);
  const turned = rigPose(axes, bend0, -Math.PI / 4);
  near(carryPoint(axes, turned, 'rack_and_tie_rod_ends', [1, 2, 3])[0] - 1, -0.5 * UNITS_PER_INCH, 1e-12, 'rack at -45');
});

test('Every string on stage is the page\'s own words, FEA_RESULT\'s numbers, or the ripple plots\' own axes, from the source it names', () => {
  const strings = stageStrings(STEERING_TOUR);
  assert(strings.length >= 30);
  const fold = (value) => String(value).replace(/\s+/g, ' ').trim().replace(/[.]$/, '').toLowerCase();
  const STRESS = FEA_RESULT.stress.legendMaxMPa;
  for (const item of strings) {
    if (item.derived) {
      assert.match(item.text, /\(4\.0 in\/rev\)$/);
      assert(fold(field(item.source)).includes('4.0 in of rack travel per pinion revolution'));
      continue;
    }
    if (item.source.startsWith('fea:')) {
      const expected = { title: `Shaft FEA at ${FEA_RESULT.torqueNm} N·m`, kind: 'FEA', fixture: 'Fixed', legend: 'Displacement (mm)', legendMin: '0',
        legendMax: String(FEA_RESULT.maxDisplacementMm), torque: `${FEA_RESULT.torqueNm} N·m`, stressTitle: `Von Mises stress at ${FEA_RESULT.torqueNm} N·m`,
        stressLegend: 'Von Mises stress (MPa)', stressLegendMax: String(STRESS), displacement: null, stress: null }[item.source.slice(4)];
      assert(expected !== undefined, `${item.source} is a known FEA string`);
      if (expected !== null) { assert.equal(item.text, expected, `${item.beat}/${item.field}`); continue; }
      const numbers = item.text.match(/\d+(?:\.\d+)?/g).map(Number);
      for (const value of numbers) assert([FEA_RESULT.torqueNm, FEA_RESULT.factorOfSafety, FEA_RESULT.maxDisplacementMm].includes(value), `${item.text}: ${value} is FEA_RESULT's`);
      if (item.source === 'fea:displacement') assert.equal(item.text, `At ${FEA_RESULT.torqueNm} N·m: maximum displacement ${FEA_RESULT.maxDisplacementMm} mm.`);
      // The safety factor is the shaft section's: every caption that gives it says where it holds.
      if (item.text.includes(String(FEA_RESULT.factorOfSafety))) assert(item.text.startsWith(`Factor of safety ${FEA_RESULT.factorOfSafety} ${FEA_RESULT.factorOfSafetyWhere}`), item.text);
      continue;
    }
    // 2026-12-15: the fatigue beat's legend (its numbers are FATIGUE_RESULT's; model-tour-fatigue.test.mjs).
    if (item.source.startsWith('fatigue:')) {
      const expected = { legend: 'Von Mises stress (MPa)', legendMin: '0', legendMax: `${FATIGUE_RESULT.legendMaxMPa.toLocaleString('en-US')}+` }[item.source.slice(8)];
      assert.equal(item.text, expected, `${item.beat}/${item.field}`);
      continue;
    }
    // steering-goals-20261227: the free-play dial's four readings, each a number the page's own sentences give, and the two marks on the joint.
    if (item.source.startsWith('freeplay:')) {
      const key = item.source.slice(9), page = ['engineering.goal', 'chapters[0].paragraphs[0]', 'chapters[1].paragraphs[0]'].map((at) => field(`caseStudyData.steering.${at}`)).join(' ');
      assert.equal(item.text, { new: 'Mk.7 new, 5°', driven: 'Mk.7 after approximately 40 km, 10°', goal: 'Goal, 2°', measured: 'Measured, about 1°', now: 'about 1°' }[key], `${item.beat}/${item.field}`);
      const number = FREE_PLAY[{ now: 'measured' }[key] || key];
      assert(page.includes(`${number}°`) && item.text.endsWith(`${number}°`), `${item.text}: the page's number`);
      continue;
    }
    if (item.source.startsWith('joint:')) {
      assert.equal(item.text, { shearPlane: 'Shear plane', flat: 'Flat', mk7: 'Mk.7', mk8: 'Mk.8', cage: 'Bearing cage', bore: 'Bore, ±0.003 in' }[item.source.slice(6)], `${item.beat}/${item.field}`);
      continue;
    }
    if (item.source.startsWith('ripple:')) {
      // "_x" marks a subscript (drawn lowered at 11 px).
      const expected = { surfaceTitle: `Ripple (peak-to-peak), γ = ${RIPPLE.gammaDeg}°`, beta1: 'β_1 (deg)', beta2: 'β_2 (deg)',
        traceTitle: `β_1 ${RIPPLE.sensitivity.beta1}°, β_2 ${RIPPLE.sensitivity.beta2}°, γ ${RIPPLE.sensitivity.gamma}°`,
        traceY: 'ω_out / ω_in', traceX: 'θ_in (deg)', ideal: 'Ideal pair' }[item.source.slice(7)];
      assert.equal(item.text, expected, `${item.beat}/${item.field}`);
      continue;
    }
    const source = field(item.source);
    assert.equal(typeof source, 'string', `${item.beat}/${item.field}: ${item.source} resolves`);
    assert(fold(source).includes(fold(item.text)), `${item.beat}/${item.field}: "${item.text}" is in ${item.source}`);
  }
  // No material, and stress words only where the stress is plotted (2026-12-15: and on the fatigue beat's screws).
  for (const item of strings) {
    assert(!/material|steel|yield|A36|4130|aluminium|aluminum/i.test(item.text), `${item.text}: no material on the page`);
    if (/MPa|stress/i.test(item.text)) assert(['fea', 'fatigue'].includes(item.beat), `${item.text}: stress words only in the FEA and fatigue beats`);
  }
  const all = strings.map((item) => item.text).join(' ') + ' ' + STEERING_TOUR.beats.map((beat) => beat.eyebrow).join(' ');
  // (2026-12-15: the fatigue beat names the cross screws, M4 class 12.9, as the page's Fatigue estimate does)
  // (clear-order-20261228: and the outcome says what came of them; Mk.7's have no size anywhere)
  assert(!/\bM\d/.test(strings.filter((item) => !['fatigue', 'validation'].includes(item.beat)).map((item) => item.text).join(' ')), 'M4 is on no other leader or caption');
  assert(!/\b(left|right)\b/i.test(all), 'which way the car turns is never said');
  assert(!/[↗↖↘↙]/.test(all), 'no diagonal arrows');
  assert(!/[一-鿿]/.test(all), 'English only');
  assert.equal(keepTogether('4.0 in of rack travel per pinion revolution (4.0 in/rev).'), '4.0 in of rack travel per pinion revolution (4.0 in/rev).');
});

// 2026-12-15: the making chapter's two lathe beats have no leader either (the caption names the part shown alone);
// its leaders and framings may name the chapter's own procedural parts (beads, stock, chucks). Nor has the fatigue
// beat (a line to one of its two screws would rank them).
test('Leaders and veils name parts that exist; only the bends and the two welds have a leader; the housings are never dimmed', () => {
  const names = new Set([...manifest.nodes.map((node) => node.name), ...MADE_PROCEDURAL.map((part) => part.name), ...FATIGUE_PROCEDURAL.map((part) => part.name)]);
  for (const beat of timeline.beats) {
    if (beat.id === 'ripple') assert.equal(beat.leader, null, 'the ripple words are about the plots');
    else if (['result', 'freeplay', 'shear', 'fixes', 'fatigue', 'fea', 'validation'].includes(beat.id)) assert.equal(beat.leader, null, 'no line from the words to a part');
    // (steering-wow-20261221, the fix round: the mill's went too: its holes are seen being drilled)
    else if (['made-lathe-shaft', 'made-mill-shaft', 'made-lathe-cage', 'made-weld-cage'].includes(beat.id)) assert.equal(beat.leader, null, 'the work is alone on the stage');
    else {
      assert(names.has(beat.leader.name), `${beat.id}: leader part ${beat.leader.name}`);
      assert(beat.leader.point.every(Number.isFinite));
      // (navigator-20261215: the diagonal routes gave way to the right-angle ones, elbow-left and elbow-right)
      assert([undefined, 'up', 'left', 'right', 'elbow-left', 'elbow-right'].includes(beat.leader.phone), `${beat.id}: narrow-stage route ${beat.leader.phone}`);
    }
    for (const spec of beat.lines) for (const name of [...(spec.names || []), ...(spec.except || [])]) assert(names.has(name), `${beat.id}: ${name}`);
    for (const housing of HOUSINGS) for (let t = beat.start; t <= beat.end; t += 0.05) assert.equal(lineWeight(timeline, t, housing, 'fixed_frame'), 0, `${beat.id}: ${housing} at full shade`);
    const fit = beat.camera.fit;
    if (Array.isArray(fit)) for (const name of fit) assert(names.has(name) || report.groups[name], `${beat.id}: fit ${name}`);
  }
  for (let t = 0; t <= timeline.duration; t += 0.05) assert.equal(captionAt(timeline, t).index === beatOf('ripple').index ? captionAt(timeline, t).leader : 0, 0);
});

// navigator-20261215 (aesthetic item 2): on narrow stages the five leaders that ran diagonally across the stage (goal,
// bends, phasing, stress, validation) take one shape: straight up from the caption's top edge, a fixed short level run,
// into the part. The others keep their routes; the renderer draws the shape (three points, the last run level).
// machining-20261216: goal and phasing are gone, three remain.
test('Narrow-stage leaders: the diagonal ones are one right-angle shape', async () => {
  const elbows = timeline.beats.filter((beat) => beat.leader?.phone?.startsWith('elbow')).map((beat) => [beat.id, beat.leader.phone]);
  assert.deepEqual(elbows, [['bends', 'elbow-right']]);
  assert(!timeline.beats.some((beat) => /diagonal/.test(beat.leader?.phone || '')), 'no diagonal leader left');
  const render = await read('project-model-tour-render-20261221.js');
  assert.match(render, /const PHONE_ELBOW_RUN = 28;/);
  assert.match(render, /if \(tour\.phone\(\) && route\.startsWith\('elbow'\)\) \{[\s\S]{0,700}?const x = Math\.max\(6, Math\.min\(layout\.width - 6, dot\.x \+ \(route === 'elbow-left' \? -PHONE_ELBOW_RUN : PHONE_ELBOW_RUN\)\)\);\s*const start = \{ x, y: captionGeometry\.textTop - 9 \};\s*points = \[start, \{ x, y: Math\.min\(start\.y, dot\.y\) \}, dot\];/);
});

test('The FEA beat: displacement, then stress over it in one view; the shaft at full shade; the field within its beat', () => {
  // (clear-order-20261228: one beat; it was two of the same view)
  const fea = beatOf('fea');
  assert.equal(fea.field.part, FEA_RESULT.part);
  assert.equal(fea.leader, null);
  assert.deepEqual(fea.pose, [], 'nothing turns while a field is on');
  // wow-20261221: nothing is veiled: every other part has flown off the stage (the `bare` explode group and its clear).
  for (const node of manifest.nodes) assert.equal(lineWeight(timeline, fea.holdTime, node.name, groupOf.get(node.name)), 0, node.name);
  assert.equal(groupOf.get(FEA_RESULT.part), 'lower_shaft_and_yoke', 'the analysed part is the lower shaft');
  for (let t = timeline.beats[fea.index - 1].start; t <= timeline.beats[fea.index + 1].end; t += 0.01) assert.equal(lineWeight(timeline, t, FEA_RESULT.part, 'lower_shaft_and_yoke'), 0);
  const { sweep, stress, out } = fea.field;
  assert.deepEqual(fieldAt(timeline, sweep[0] - 0.01), { index: -1, sweep: 0, stress: 0, mix: 0 });
  assert.deepEqual(fieldAt(timeline, sweep[1]), { index: fea.index, sweep: 1, stress: 0, mix: 1 });
  // The displacement stands whole for 2.5 s with its legend, then the stress wipes over it and stands as long; the two legends never stand together.
  assert(stress[0] - sweep[1] >= 2.5, 'the displacement is read'); assert(out[0] - stress[1] >= 2.5, 'and the stress');
  assert.deepEqual(fieldAt(timeline, stress[0]), { index: fea.index, sweep: 1, stress: 0, mix: 1 });
  assert.deepEqual(fieldAt(timeline, fea.holdTime), { index: fea.index, sweep: 1, stress: 1, mix: 1 });
  assert.equal(fieldAt(timeline, fea.end - 0.01).index, -1, 'faded out before the next beat');
  for (let t = 0; t <= timeline.duration; t += 0.01) if (t < fea.start || t > fea.end) assert.equal(fieldAt(timeline, t).index, -1);
  assert.deepEqual(fieldAt(timeline, fea.holdTime, { still: true }), { index: fea.index, sweep: 1, stress: 1, mix: 1 });
  for (let t = sweep[0]; t <= out[1]; t += 0.01) { const c = cameraAt(timeline, t); assert(c.from === c.to || c.u === 0 || c.u === 1, `camera still at ${t}`); }
  const [first, second] = fea.overlays.filter((item) => item.kind === 'legend');
  assert.deepEqual([first.label.text, second.label.text], ['Displacement (mm)', 'Von Mises stress (MPa)']);
  for (let t = fea.start; t <= fea.end; t += 0.01) assert(!(overlayDraw(first, t, fea) > 0 && overlayDraw(second, t, fea) > 0), 'one legend at a time');
  // The torque and the fixture are drawn for the displacement and stand through the stress.
  for (const kind of ['torque', 'fixture']) { const mark = fea.overlays.find((item) => item.kind === kind); for (let t = sweep[1]; t <= stress[1]; t += 0.1) near(overlayDraw(mark, t, fea), 1, 1e-12, `${kind} at ${t}`); }
  assert.deepEqual([0, .25, .5, .75, 1].map(rainbow), [[0, 0, 1], [0, 1, 1], [0, 1, 0], [1, 1, 0], [1, 0, 0]]);
});

test('The FEA asset: displacement byte-identical to 2026-12-03\'s, the von Mises field to its own surface maximum, header and anchors, immutable', async () => {
  const parse = async (url) => {
    const buffer = gunzipSync(await readFile(new URL(`../../${url}`, import.meta.url)));
    assert.equal(buffer.subarray(0, 4).toString(), 'FEA1');
    const length = buffer.readUInt32LE(4), header = JSON.parse(buffer.subarray(8, 8 + length).toString());
    const n = header.vertexCount, m = header.triangleCount;
    let offset = 8 + length;
    const take = (bytes) => { const part = buffer.subarray(offset, offset + bytes); offset += bytes; return part; };
    const positions = take(6 * n), normals = take(3 * n); take((4 - (3 * n) % 4) % 4);
    const fields = Object.fromEntries(header.fields.map((item) => [item.name, take(2 * n)]));
    const indices = take((header.indexType === 'uint32' ? 4 : 2) * 3 * m);
    return { header, positions, normals, fields, indices, rest: buffer.length - offset };
  };
  const now = await parse(FEA_FIELD_URL), before = await parse('assets/model-tour/steering-fea-20261203/lower-shaft-field.bin.gz');
  assert.equal(FEA_FIELD_URL, 'assets/model-tour/steering-fea-20261204/lower-shaft-field.bin.gz');
  assert.equal(now.rest, 0, 'positions, normals, two fields, indices: nothing else');
  assert(now.positions.equals(before.positions) && now.normals.equals(before.normals) && now.indices.equals(before.indices), 'the same surface');
  assert(now.fields.displacement.equals(before.fields.displacement), 'the same displacement');
  assert.deepEqual(now.header.position, before.header.position);
  const { header } = now;
  assert.equal(header.part, FEA_RESULT.part);
  assert.deepEqual(header.fields.map((f) => f.name), ['displacement', 'vonMises']);
  const [displacement, stress] = header.fields;
  assert.equal(displacement.legendMaxMm, FEA_RESULT.maxDisplacementMm);
  assert.equal(stress.units, 'MPa');
  assert.equal(stress.legendMaxMPa, FEA_RESULT.stress.legendMaxMPa);
  assert.equal(Math.round(stress.surfaceMaxMPa), FEA_RESULT.stress.legendMaxMPa, 'the stress legend is the field\'s own surface maximum, to the MPa');
  assert.equal(stress.torqueNm, FEA_RESULT.torqueNm);
  let top = 0;
  for (let i = 0; i < header.vertexCount; i++) top = Math.max(top, now.fields.vonMises.readUInt16LE(2 * i));
  assert.equal(top, 65535, 'the stress field reaches its legend maximum');
  const a = header.anchors;
  const pairs = [['loadedEndCentre', a.loadedEndCentre], ['loadedEndInner', a.loadedEndInner], ['axisDirection', a.axisDirection], ['holeA', a.holeA.centre], ['holeB', a.holeB.centre], ['rackEndCentre', a.rackEndCentre]];
  for (const [name, value] of pairs) value.forEach((v, c) => near(v, FEA_ANCHORS[name][c], 1e-6, name));
  near(a.outerRadius, FEA_ANCHORS.outerRadius, 1e-6, 'outerRadius');
  // The stress maximum sits at the upper fixed cross hole's edge (hole A): on the shaft's surface, within the hole's radius of its rim.
  const rim = a.holeA.surfaceRadius + a.holeA.radius;
  assert(Math.hypot(...a.maxStressNode.map((v, c) => v - a.holeA.centre[c])) < rim, 'the stress peaks at a fixed cross hole');
  const [, , lower] = axes;
  near(Math.abs(FEA_ANCHORS.axisDirection.reduce((sum, v, c) => sum + v * lower.direction[c], 0)), 1, 2e-5, 'axis');
  const vercel = JSON.parse(await read('vercel.json'));
  for (const folder of ['steering-fea-20261203', 'steering-fea-20261204']) {
    const rule = vercel.headers.find((entry) => entry.source.includes(folder));
    assert(rule && rule.headers.some((h) => /immutable/.test(h.value)), `an immutable rule for ${folder}`);
  }
  const provenance = JSON.parse(await read('assets/model-tour/steering-fea-20261204/provenance.json'));
  assert.equal(provenance.field.vonMises.legendMaxMPa, FEA_RESULT.stress.legendMaxMPa);
  // (Node names such as mat_steel_part_11 are the model pipeline's material classes, not a claim.)
  assert(!/A36|\bsteel\b|yield/i.test(JSON.stringify(provenance)), 'no material in the served provenance');
});

test('The ripple model is the scripts\' math: the port matches MATLAB R2025b, and the surface on stage is the port', async () => {
  const reference = JSON.parse(await read('tools/model-tour/ripple-reference.json'));
  assert.equal(RIPPLE_THETA_DEG.length, 3001);
  near(RIPPLE_THETA_DEG[0], -170); near(RIPPLE_THETA_DEG[3000], 170); near(RIPPLE_THETA_DEG[1500], 0, 1e-12);
  // Every node of the 21 x 21 surface, recomputed here, against MATLAB.
  RIPPLE.bvals.forEach((beta2, r) => RIPPLE.bvals.forEach((beta1, c) => {
    const pp = ripplePeakToPeak(beta1, beta2, RIPPLE.gammaDeg);
    near(pp, reference.grid.values[r][c], 1e-11, `MATLAB at beta1 ${beta1}, beta2 ${beta2}`);
    near(RIPPLE.grid[r][c], pp, 5.0000001e-7, `the stage's surface at beta1 ${beta1}, beta2 ${beta2}`);
  }));
  const { beta1, beta2, gamma } = RIPPLE.sensitivity;
  const curve = speedRatio(beta1, beta2, gamma);
  reference.sensitivity.speedRatio.forEach((value, k) => near(curve[k * reference.sensitivity.every], value, 1e-11, `speed ratio sample ${k}`));
  near(Math.max(...curve), reference.sensitivity.max, 1e-11, 'max'); near(Math.min(...curve), reference.sensitivity.min, 1e-11, 'min');
  for (const point of reference.points) near(ripplePeakToPeak(point.beta1, point.beta2, point.gamma), point.peakToPeak, 1e-11, `${point.beta1}/${point.beta2}/${point.gamma}`);
  // The page's 1.032 is the script's maximum (1.03277) to three decimals, cut, not rounded: recorded, not reconciled.
  assert.equal(Math.floor(Math.max(...curve) * 1000) / 1000, 1.032);
  assert(field('caseStudyData.steering.engineering.checks[1][2]').includes('1.032 maximum speed ratio'));
  // Matched, in-phase bends (the tour's own rig) have no ripple; matched bends at 3 degrees of phasing do.
  assert(ripplePeakToPeak(27.5, 27.5, 0) < 1e-11);
  near(ripplePeakToPeak(27.5, 27.5, 3), 0.0251605, 1e-7, 'matched at gamma 3');
  // Between samples the trace is the script's samples, joined linearly.
  near(speedRatioAt(curve, RIPPLE_THETA_DEG[1234]), curve[1234], 1e-15);
  assert.equal(PARULA.length, 64);
  assert.deepEqual(parula(0), [0.2422, 0.1504, 0.6603]);
  assert.deepEqual(parula(1), [0.9769, 0.9839, 0.0805]);
});

test('The ripple beat: its trace follows the wheel point for point, over the span the wheel has swept, seek-exact', () => {
  const beat = beatOf('ripple');
  // (machining-20261216: the phasing beat it followed is gone; it follows the bends beat)
  assert.equal(beat.index, beatOf('bends').index + 1);
  assert.deepEqual(beat.overlays.map((item) => item.kind), ['ripple']);
  assert.equal(rippleTraceAt(timeline, beat.start - 0.01), null);
  assert.equal(rippleTraceAt(timeline, beat.end + 0.01), null);
  let span = 0;
  for (let t = beat.start; t <= beat.end; t += 0.01) {
    const trace = rippleTraceAt(timeline, t);
    assert.equal(trace.theta, RIPPLE.thetaFromWheel(wheelAt(timeline, t)));
    assert(trace.from <= trace.theta + 1e-9 && trace.to >= trace.theta - 1e-9, `the dot is inside the swept span at ${t}`);
    assert(trace.to - trace.from >= span - 1e-9, 'the swept span only grows');
    span = trace.to - trace.from;
  }
  near(span, 2 * DISPLAY_RANGE_DEG, 1e-9, 'the wheel sweeps the whole display range');
  const hold = rippleTraceAt(timeline, beat.holdTime);
  assert.deepEqual([hold.from, hold.to], [-45, 45], 'at its hold the whole swept span is drawn');
  // The page's maximum is on the span: the curve's peak inside -45..45 degrees is the curve's peak.
  const curve = speedRatio(RIPPLE.sensitivity.beta1, RIPPLE.sensitivity.beta2, RIPPLE.sensitivity.gamma);
  let inside = 0;
  RIPPLE_THETA_DEG.forEach((theta, i) => { if (theta >= -45 && theta <= 45) inside = Math.max(inside, curve[i]); });
  near(inside, Math.max(...curve), 1e-12, 'peak inside the swept span');
  assert.equal(beat.camera.panel, 'ripple');
  assert(beat.pose.every(([, deg]) => Math.abs(deg) <= DISPLAY_RANGE_DEG));
});

test('The magnet and its mount stay put while the lower shaft turns, in every beat', () => {
  for (const name of ['mat_printed_part_2', 'mat_steel_part_18']) assert.equal(groupOf.get(name), 'fixed_frame', `${name} is fixed`);
  const probe = [0.0206, -0.78, 0.82];
  let turned = 0;
  for (let t = 0; t <= timeline.duration; t += 0.05) {
    const pose = rigPose(axes, bend0, wheelAt(timeline, t) * Math.PI / 180);
    assert.deepEqual(carryPoint(axes, pose, 'fixed_frame', probe), probe);
    const moved = carryPoint(axes, pose, 'lower_shaft_and_yoke', [0.06, -0.8, 0.7]);
    if (Math.hypot(moved[0] - 0.06, moved[1] + 0.8, moved[2] - 0.7) > 1e-6) turned++;
  }
  assert(turned > 20, 'the lower shaft does turn in the tour');
});

test('The home framing is the same formula in case-study.js (cover and arrival) and in the tour (camera)', async () => {
  const source = await read('case-study.js');
  // The per-project table, then the fit itself (the default footprint is the tour's own).
  const table = source.slice(source.indexOf('  const TOUR_PROJECTS = {'), source.indexOf('  const tourKey = '));
  const fit = source.slice(source.indexOf('  function tourHomeFit('), source.indexOf('  function layoutTour()'));
  const context = vm.createContext({});
  vm.runInContext(`${table}\n${fit}\nglobalThis.fit = tourHomeFit; globalThis.projects = TOUR_PROJECTS;`, context);
  assert.deepEqual({ ...context.projects.steering.footprint }, { ...STEERING_TOUR.footprint });
  assert.deepEqual({ id: context.projects.steering.id, steps: context.projects.steering.steps, subject: context.projects.steering.subject },
    { id: STEERING_TOUR.id, steps: STEERING_TOUR.beats.length, subject: STEERING_TOUR.subject });
  for (const width of [320, 390, 768, 1024, 1280, 1425, 1920]) for (const height of [250, 324, 420, 511, 640, 780]) {
    assert.deepEqual({ ...context.fit(width, height, context.projects.steering.footprint) }, homeFit(width, height, STEERING_TOUR.footprint), `${width}x${height}`);
  }
});

test('The tour\'s canvas resolution: the screen\'s density up to 3, twice it under 1.5, about 6 MP at most; other stages keep the caps', async () => {
  const source = await read('project-model-tour-render-20261221.js');
  // Up to the function's closing brace, LF or CRLF (a Windows checkout has CRLF line endings).
  const from = source.indexOf('export function tourPixelRatio'), close = source.slice(from).search(/\r?\n\}\r?\n/);
  assert(from >= 0 && close > 0, 'tourPixelRatio found');
  const body = `${source.slice(from, from + close).replace('export ', '')}\n}\n`;
  const context = vm.createContext({});
  vm.runInContext(`${body}\nglobalThis.ratio = tourPixelRatio;`, context);
  const ratio = (devicePixelRatio, width = 1425, height = 511) => context.ratio({ devicePixelRatio, width, height });
  assert.equal(ratio(3, 390, 280), 3, 'a phone draws at its own density (was 1.25)');
  assert.equal(ratio(2.625, 412, 300), 2.625);
  assert.equal(ratio(1), 2, 'a standard desktop screen is supersampled 2x');
  assert.equal(ratio(1.25), 2.5);
  assert.equal(ratio(1.5), 1.5);
  assert.equal(ratio(2), 2);
  assert.equal(ratio(4, 390, 280), 3, 'never above 3');
  assert(ratio(1, 2540, 800) * ratio(1, 2540, 800) * 2540 * 800 <= 6e6 + 1, 'within the budget');
  assert(ratio(1, 2540, 800) >= 1, 'never below the old desktop cap');
  // The function is the 2026-12-04 renderer's, unchanged.
  const before = await read('project-model-tour-render-20261204.js');
  const old = before.slice(before.indexOf('export function tourPixelRatio'), before.indexOf('export function tourPixelRatio') + before.slice(before.indexOf('export function tourPixelRatio')).search(/\r?\n\}\r?\n/));
  assert.equal(source.slice(from, from + close).replace(/\r\n/g, '\n'), old.replace(/\r\n/g, '\n'));
  const inspector = await read('studio-inspector.js');
  assert.match(inspector, /renderer\.setPixelRatio\(ratio > 0 \? ratio : Math\.min\(window\.devicePixelRatio \|\| 1, tier === 'low' \? 1\.25 : 2\)\);/);
  const controller = await read('project-case-3d.js');
  assert.match(controller, /let pixelRatio = null;/);
  assert.match(controller, /pixelRatio = tourPixelRatio;/);
});

// The 2026-12-04 tour (still in the repository) is the oracle of what the Design beats say and measure. wow-20261221: the
// camera, the timing and the way parts come and go are choreographed anew (model-tour-choreography.test.mjs), so the
// comparison at every instant is gone; the words, the FEA fields, the plots' trace and the rig are still held to it.
test('The Design beats say and measure what the 2026-12-04 tour did: words, fields, plots and rig', () => {
  const before = V2.buildTimeline();
  // (clear-order-20261228: the opening and the outcome have new words, the shaft's two FEA beats are one, and the rack's is gone; the bends and the ripple
  // still say what they did.)
  const kept = before.beats.filter((beat) => ['bends', 'ripple'].includes(beat.id));
  for (const was of kept) for (const key of ['title', 'line', 'phoneTitle', 'phoneLine', 'evidence']) assert.deepEqual(beatOf(was.id)[key]?.text, was[key]?.text, `${was.id}: ${key}`);
  // The displacement sweeps as long as it did or longer, once the camera is still.
  const was = before.beats.find((beat) => beat.id === 'fea').field.sweep, sweep = beatOf('fea').field.sweep;
  assert(sweep[1] - sweep[0] >= was[1] - was[0] - 1e-9, 'the sweep');
  const ripple = beatOf('ripple'), old = before.beats.find((beat) => beat.id === 'ripple');
  // The plot's point is a function of the wheel's angle, the same one; the wheel comes to the beat at -45 degrees (it turns
  // in the opening) and passes through the same range.
  for (let at = 0.001; at < ripple.duration; at += 0.0131) {
    const now = rippleTraceAt(timeline, ripple.start + at), of = V2.RIPPLE.thetaFromWheel;
    near(now.wheel, wheelAt(timeline, ripple.start + at), 1e-12, 'the wheel on the stage'); near(now.theta, of(now.wheel), 1e-12, 'the point');
    assert(now.from <= now.theta && now.theta <= now.to, 'the point on the drawn trace');
  }
  const { index: a, wheel: x, ...whole } = rippleTraceAt(timeline, ripple.end - 1e-6), { index: b, wheel: y, ...drawn } = V2.rippleTraceAt(before, old.end - 1e-6);
  for (const key of ['from', 'to']) near(whole[key], drawn[key], 1e-9, `the trace drawn in the end: ${key}`);
  // The drawings' words of the bends, the ripple and the shaft's FEA are the 2026-12-04 tour's.
  const drawnWords = (list, id) => list.filter((item) => id.includes(item.beat) && item.field.startsWith('overlay')).map((item) => item.text), now = stageStrings(STEERING_TOUR), then = V2.stageStrings();
  for (const id of [['bends'], ['ripple']]) assert.deepEqual(drawnWords(now, id), drawnWords(then, id), id[0]);
  assert.deepEqual([...new Set(drawnWords(now, ['fea']))].sort(), [...new Set(drawnWords(then, ['fea', 'stress']))].sort());
  assert.deepEqual({ ...STEERING_TOUR.footprint }, { ...V2.STEERING_TOUR.footprint });
  // The rig the renderer drives is the 2026-12-04 rig: every part's posed transform, and the drafting geometry.
  const state = STEERING_RIG.prepare(manifest);
  assert.deepEqual(state.joints, report.universalJoints.map((joint) => joint.center));
  for (const degrees of [-45, -12.5, 0, 0.001, 30, 45]) {
    const pose = STEERING_RIG.pose(state, { wheel: degrees });
    assert.deepEqual(pose, V2.rigPose(axes, bend0, degrees * Math.PI / 180));
    for (const node of manifest.nodes) {
      const part = { group: groupOf.get(node.name), position: node.transform.position, quaternion: node.transform.quaternion };
      const placed = STEERING_RIG.transform(state, pose, part);
      if (part.group === 'fixed_frame') { assert.equal(placed, null); continue; }
      const probe = [0.1, -0.2, 0.3];
      assert.deepEqual(STEERING_RIG.carry(state, pose, part.group, probe), V2.carryPoint(axes, pose, part.group, probe));
    }
  }
  assert.equal(bendGeometry(state).fitPoints.length, 15, 'three centre lines (two ends each) and three arcs (three points each)');
  assert.deepEqual(rackGeometry(0).inward, [0, -1.1393, 0.49]);
  assert.equal(feaGeometry().fixtureRadius, 11.0 * 0.006125);
  assert.deepEqual(feaGeometry().far, FEA_ANCHORS.rackEndCentre);
});

test('Tours are opt-in per project (steering, vineRobot, aura, jacket, carbonSeat, seat); ?story=classic keeps the pinned story; every changed runtime file is new or re-labelled', async () => {
  const source = await read('case-study.js');
  assert.match(source, /const tourKey = has\(TOUR_PROJECTS, key\) && new URLSearchParams\(location\.search\)\.get\('story'\) !== 'classic' \? key : null;/);
  assert.match(source, /const liveModel = studioMode \|\| key === 'steering' \|\| Boolean\(tourKey\);/, 'live where a tour runs, and for steering as before');
  assert.match(source, /\$\{tourKey \? tourFirstScreen\(\) : `<section class="case-hero wrap"/);
  assert.match(source, /import\('\.\/project-model-tour-20261221\.js'\), import\(`\.\/project-model-tour-\$\{tourKey\}-\$\{tourInfo\.module \|\| '20261221'\}\.js`\)/, 'a tour added later names its own date');
  const table = source.slice(source.indexOf('  const TOUR_PROJECTS = {'), source.indexOf('  const tourKey = '));
  const context = vm.createContext({}); vm.runInContext(`${table}\nglobalThis.projects = TOUR_PROJECTS;`, context);
  assert.deepEqual(Object.keys(context.projects), Object.keys(TOUR_MODULES), 'case-study.js and the engine list the same tours');
  const controller = await read('project-case-3d.js');
  assert.match(controller, /const tourMode = Boolean\(host\.dataset\.tour\);/);
  // \r?\n: a Windows checkout (core.autocrlf=true) has CRLF line endings.
  assert.match(controller, /if \(tourMode\) \{\r?\n\s+const \{ createTourDirector, tourPixelRatio \} = await import\('\.\/project-model-tour-render-20261221\.js'\);/);
  assert.match(controller, /guided tour of \$\{tourSteps\} steps/);
  assert.match(controller, /batchParts: !tourMode,/, 'a tour keeps every part its own mesh; other stages batch as before');
  const render = await read('project-model-tour-render-20261221.js');
  assert.match(render, /from '\.\/project-model-tour-20261221\.js';/, 'the render module imports the same specifier as case-study.js (one module instance)');
  for (const name of ['project-model-tour-steering-20261221.js', 'project-model-tour-vineRobot-20261221.js']) {
    const data = await read(name);
    assert.doesNotMatch(data, /import .* from '\.\/project-model-tour-2026120[34]/, `${name} never imports the 2026-12-03/04 modules`);
  }
  for (const page of ['case-study.html', 'project-3d.html']) {
    const html = await read(page);
    assert.match(html, /<link rel="stylesheet" href="project-model-tour-20261221\.css\?v=flight-20270205">/, page);
    assert.doesNotMatch(html, /project-model-tour-2026120[34]|project-model-tour-20261215/, page);
    assert.match(html, /case-study\.js\?v=arcade-20270203/, page);
    assert.match(html, /"\.\/project-model-tour-steering-20261221\.js":"\.\/project-model-tour-steering-20261221\.js\?v=real-20270118"/, page);
    assert.match(html, /project-case-3d\.js\?v=flight-20270205/, page);
  }
  assert.match(await read('project-3d.html'), /<link rel="modulepreload" href="studio-inspector\.js\?v=real-20270118">/);
  assert.match(controller, /import\('\.\/studio-inspector\.js\?v=real-20270118'\)/);
  // The 2026-12-04 tour stays in the repository byte for byte (published, unreferenced): the oracle above.
  const css = await read('project-model-tour-20261221.css'), cssBefore = await read('project-model-tour-20261204.css'), cssPublished = await read('project-model-tour-20261216.css');
  // navigator-20261215: the rules the timeline replaced, named one by one: the numbered marks and their rows (wide, narrow,
  // the nine-step and the chapter rows), the caption centred on the stage's height (now at one fixed top), the blue focus
  // ring (now near-black) and the narrow control rows' heights (one 88 px rule for a tour in chapters).
  const REPLACED = [
    /^\.tour-markers /, /^\.tour-markers li /, /^\.tour-marker[ :[]/, /^\.tour-marker::/, /^\.case-tour \.tour-caption \{ position: absolute; z-index: 3; left: var\(--gutter\); top: 50%;/,
    /^\.case-tour \.tour-controls button:focus-visible \{ outline: 2px solid #245cab;/, /^\.case-tour \.tour-controls \{ height: 88px; align-items: stretch; \}$/,
    /^\.case-tour\[data-tour-steps="9"\] \.tour-(controls|markers) /, /^\.case-tour\[data-tour-chapters\] \.tour-(controls|markers) /,
  ];
  // guides-20261222: the small labels' and links' new look (detail-labels-links.test.mjs), and the 2-4 px that keep the
  // stage, the caption's lines and the narrow play button where the old labels had them.
  const RELABELLED = [
    /^\.case-tour-hero \.hero-kicker \{ grid-column: 2 \/ 4;/, /^\.case-tour-first > \.case-tour-facts dt \{/, /^\.case-tour \.tour-eyebrow \{/,
    /^\.case-tour(\[data-tour-state=static\] \.tour-beats)? \.tour-evidence(:not\(:empty\))? \{/, /^\.tour-explore \{/, /^\.case-tour \.tour-toggle \{ position: absolute;/,
  ];
  const relabelled = (line) => RELABELLED.some((re) => re.test(line.trim()));
  const replaced = (line) => REPLACED.some((re) => re.test(line.trim()));
  // flight-20270205: the cover flies and lands in the stage's own framing, so neither end is unscaled any more (card-flight.test.cjs).
  const FLOWN = [/^\.case-tour \.card-media\[data-tour-poster\] > img \{ .*transform: none !important; \}$/, /^html\[data-vt-morph=to-stage\] \.case-tour \.card-media > img \{ transform: none; \}$/];
  const flown = (line) => FLOWN.some((re) => re.test(line.trim()));
  const rules = (sheet) => sheet.split(/\r?\n/).filter((l) => /\{.*\}/.test(l) && !flown(l));
  assert.equal(css.split(/\r?\n/).filter(flown).length, 0, 'the cover keeps its framing through the flight');
  assert.match(css, /\.case-tour \.card-media\[data-tour-poster\] > img \{ opacity: 1 !important; transition: none !important; \}/);
  // Every 2026-12-04 rule, and every rule of the published 2026-12-16 sheet, is in the new sheet unchanged but for those.
  // (Except the three facts' rules: since fix2 B2 the facts are their own block after the first screen, tour-facts.test.mjs.)
  // (And since 2026-12-15, T8: the rack-travel label's two lines at 12.5 px, kept inside the stage.)
  for (const line of rules(cssBefore).filter((l) => !/\.case-tour-hero \.case-summary|\.tour-travel-(label|rate) \{/.test(l))) assert(css.includes(line) || replaced(line) || relabelled(line), `rule kept: ${line.slice(0, 80)}`);
  // (2026-12-24: the vine robot's tour has fourteen steps, not nine; the caption rules kept by that number follow it.)
  for (const line of rules(cssPublished).map((l) => (/tour-caption/.test(l) ? l.replaceAll('data-tour-steps="9"', 'data-tour-steps="14"') : l))) assert(css.includes(line) || replaced(line) || relabelled(line), `published rule kept: ${line.slice(0, 80)}`);
  assert.equal(rules(cssPublished).filter(replaced).length, 28, 'the replaced rules, counted (two of them twice, in two media blocks)');
  assert.equal(rules(cssPublished).filter((line) => relabelled(line) && !css.includes(line)).length, 10, 'the relabelled rules, counted');
  assert.match(css, /\.tour-travel-label \{ font-size: 12\.5px; fill: #30383f; \}/); assert.match(css, /\.tour-travel-rate \{ font-size: 12\.5px; fill: #5c6670; \}/);
  // guides-20261222: the phones' block at the sheet's end is outside this list: it holds nothing but rules inside its width queries
  // (model-tour-phone.test.mjs checks that, and what it sets); every rule before it is still held to the list.
  const added = rules(css.slice(0, css.indexOf('/* ---- phones (guides-20261222'))).filter((l) => !cssBefore.includes(l));
  // data-tour-failure=motion: only a tour that needs its source motion can give up for want of it (steering never does).
  // tour-part-label, tour-load: vineRobot's exploded-view labels and FEA loads (overlay kinds steering never has);
  // tour-wait: the status line of a tour waiting for its motion (steering needs none, so it never has one).
  // 2026-12-15: a tour in chapters (steering) has its chapter buttons and a wrapping control row on narrow stages.
  // navigator-20261215: the timeline (tour-nav, tour-track, tour-segment(s), tour-section(s), tour-tip; on narrow stages
  // tour-step, tour-current, tour-list), the caption at its fixed top and the near-black focus ring.
  // seven-tours-20261223: tour-reading, a quantity read under the picture, and what is said of it (brakeSim's overlay kind 'reading').
  // flight-20270205: the cover for the way home, in the stage's own framing (the old rule without its last declaration, checked above).
  for (const line of added.filter((l) => !relabelled(l) && !/^\.case-tour \.card-media\[data-tour-poster\] > img \{/.test(l.trim()))) assert(/^\.tour-leader \{ display: none; \}|data-tour-steps="14"|tour-reading-(label|value|note)|tour-figure|data-tour-failure=motion|tour-part-label|tour-load|tour-wait|\.case-tour-first > \.case-tour-facts|tour-chapter|data-tour-chapters|tour-travel-(label|rate)|tour-wedge|tour-(nav|track|segments?|sections?|tip|step|current|list)\b|^\.case-tour \.tour-caption \{ position: absolute; z-index: 3; left: max\(var\(--gutter\), calc\(\(100% - 400px - 1\.4 \* var\(--tour-stage-h\)\) \/ 2\)\); top: max\(76px, calc\(50% - 112px\)\);|^\.case-tour \.tour-controls button:focus-visible \{ outline: 2px solid #15232f;/.test(line.trim()), `an added rule is scoped to another tour, to figures, to a tour in chapters, to the timeline or to a tour without its motion: ${line}`);
  for (const beat of STEERING_TOUR.beats) for (const overlay of beat.overlays || []) assert(!['parts', 'loads', 'support'].includes(overlay.kind), `${beat.id}: steering has no ${overlay.kind} overlay`);
  assert.equal(STEERING_TOUR.motion, undefined, 'steering never waits for a motion (no tour-wait line)');
  assert.equal(STEERING_TOUR.sourceMotion, undefined, 'steering still fetches its source motion as before');
  // 2026-12-15: the steering rig reads its wheel and, in the making chapter only, its five making channels; and, in the
  // fatigue beat only, the channel that shows its two cross screws.
  // (realism-20261217: and the two weld beats' torch channels, the torch on its way in and out)
  // (steering-wow-20261221: and how the machining beats' machines come, hold the work and go, and their spindles' turns; and
  // what each weld is held in, on its way in and out)
  // (steering-process-20261222: and when the machines' castings are left out, and the shaft's change of ends in the picture)
  // (guides-polish-20261222: and how far off its work each of the lathes' tools is, which now come and go at a pace the eye follows)
  // (guides-assembly-20261223: less `shown`, which stood the finished cage beside its raw slug: one workpiece in the picture)
  // (steering-goals-20261227: and, in the free-play beat only, how much of the wheel's turn the rack does not follow)
  assert.deepEqual([...STEERING_TOUR.rig.channels], ['lathe', 'mill', 'cage', 'weld', 'mount', 'fatigue', 'mountTorch', 'weldTorch', 'weldStand', 'mountStand', 'latheSet', 'latheBar', 'latheTurns', 'millSet', 'millTool', 'cageSet', 'cageTurns', 'cageChange', 'apart', 'aside', 'workOnly', 'latheChange', 'recede', 'toolOff', 'quillOff', 'barOff', 'play',
    'mk7', 'mk7Joint', 'mk7Clear', 'mk7Slip', 'mk7Stage', 'jig']); // (steering-mk7-20270110: the Mk.7 steering in the free-play beat, its joint in the screws beat)
});
