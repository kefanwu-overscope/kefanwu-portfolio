// The steering model tour (v2 of 2026-12-04, on the shared engine since 2026-12-05: the engine
// project-model-tour-20261219.js and its data project-model-tour-steering-20261219.js): its timeline,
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
  buildTimeline, cameraAt, wheelAt, lineWeight, captionAt, overlayDraw, beatIndexAt, stageStrings, homeFit, keepTogether,
  fieldAt, rainbow, TOUR_RELEASE, TOUR_MODULES,
} from '../../project-model-tour-20261219.js';
import {
  STEERING_TOUR, TOUR as STEERING_MODULE_TOUR, rigAngles, rackUnits, rigPose, carryPoint, RACK_UNITS_PER_RADIAN, UNITS_PER_INCH, DISPLAY_RANGE_DEG, HOUSINGS,
  FEA_RESULT, FEA_ANCHORS, FEA_FIELD_URL, RIPPLE, RIPPLE_THETA_DEG, speedRatio, ripplePeakToPeak, speedRatioAt, rippleTraceAt, PARULA, parula,
  STEERING_RIG, bendGeometry, rackGeometry, feaGeometry, MADE_PROCEDURAL, FATIGUE_PROCEDURAL, FATIGUE_RESULT,
} from '../../project-model-tour-steering-20261219.js';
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
  hardware: { caption: 4.6, travel: [0, 1.8] }, validation: { caption: 3.45, travel: [0, 1.8] },
};
// machining-20261216: the goal, requirements, phasing and build beats left the tour (the owner asked for a shorter Design
// chapter, "delete a few unimportant ones"; which four is the agent's choice).
const REMOVED = ['goal', 'requirements', 'phasing', 'build'];

// 2026-12-15: two chapters (was: eleven beats in 67.3 s, captions at least 3.8 s). T2: every caption at least
// 4.3 s and 0.18 s a word, in its wide and its narrow words (result 0.25 s and stress 0.3 s longer). Then the fatigue
// beat (10.2 s) after the stress: twelve Design beats in 78.05 s. machining-20261216: four Design beats removed (goal,
// requirements, phasing, build; the kept beats are not shortened): eight Design beats in 55.2 s, the tour 109 s;
// then the shaft's lathe beat 12.6 s, was 11.2 (the owner's third message: the tailstock), the tour 110.4 s.
test('Two chapters: the eight Design beats in 55.2 s, then five making beats to 110.4 s; every caption at least 4.3 s and 0.18 s a word', () => {
  assert.equal(TOUR_RELEASE, 'realism-20261217');
  assert.equal(STEERING_MODULE_TOUR, STEERING_TOUR, 'the module TOUR is the steering tour');
  assert.equal(TOUR_MODULES.steering, './project-model-tour-steering-20261219.js');
  assert.equal(timeline.beats.length, 13);
  assert.deepEqual(timeline.chapters.map((c) => [c.label, c.first, c.last]), [['Design', 0, 7], ['Fabrication', 8, 12]]);
  near(DESIGN_END, 55.2, 1e-9, 'the Design chapter');
  near(timeline.duration, 110.4, 1e-9, 'duration');
  assert.deepEqual(timeline.beats.map((beat) => beat.id), ['result', 'bends', 'ripple', 'fea', 'stress', 'fatigue', 'hardware', 'validation',
    'made-lathe-shaft', 'made-mill-shaft', 'made-lathe-cage', 'made-weld-inserts', 'made-weld-mount']);
  assert.deepEqual(timeline.beats.map((beat) => beat.eyebrow), ['Result', 'Decisions', 'Analysis', 'Analysis', 'Analysis', 'Fatigue', 'Final hardware', 'Validation',
    'Lathe', 'Mill', 'Lathe', 'TIG', 'TIG']);
  for (const id of REMOVED) assert(!STEERING_TOUR.beats.some((beat) => beat.id === id), `${id} is gone`);
  for (const beat of timeline.beats) {
    const [a, b] = beat.caption;
    const wide = words(beat.title.text) + words(beat.line.text) + words(beat.evidence?.text), narrow = words((beat.phoneTitle || beat.title).text) + words((beat.phoneLine || beat.line).text) + words(beat.evidence?.text);
    assert(b - a >= Math.max(4.3, 0.18 * Math.max(wide, narrow)) - 1e-9, `${beat.id}: caption ${b - a} s for ${wide} words`);
    assert(beat.holdTime > a + 0.6 && beat.holdTime < b - 0.3, `${beat.id}: its hold shows the caption whole`);
    if (beat.leader) assert(beat.leaderIn >= (beat.travel ? beat.travel[1] : a), `${beat.id}: the leader waits for the camera`);
    // Words land late in the move, never at its start.
    if (beat.travel) assert(a >= beat.travel[0] + 0.5 * (beat.travel[1] - beat.travel[0]), `${beat.id}: caption late in the travel`);
  }
});

// 2026-12-15 (T2): the upper bound (1.27 times) is gone; result is longer still (goal, requirements, phasing and build
// were removed in machining-20261216).
test('Dwell: each 2026-12-03 caption stays at least 1.24 times as long; camera moves are unchanged', () => {
  for (const [id, before] of Object.entries(BEFORE)) {
    const beat = STEERING_TOUR.beats.find((item) => item.id === id);
    const seconds = beat.caption[1] - beat.caption[0];
    assert(seconds >= 1.24 * before.caption, `${id}: ${seconds} s against ${before.caption} s`);
    assert.deepEqual(beat.travel, before.travel, `${id}: the camera move is the same`);
  }
});

// 2026-12-15: over the whole tour; the display range is the Design chapter's (the mill beat indexes the lower shaft
// through a whole turn on the same channel, model-tour-made.test.mjs).
test('Camera and mechanism never move at the same time; the wheel stays within the display range', () => {
  let max = 0;
  for (let t = 0; t <= timeline.duration; t += 0.002) {
    const wheel = wheelAt(timeline, t), next = wheelAt(timeline, t + 0.002);
    if (t <= DESIGN_END) max = Math.max(max, Math.abs(wheel));
    // (a whole turn back to 0 is the same pose: no motion)
    if (Math.abs(next - wheel) > 1e-9 && Math.abs(Math.abs(next - wheel) - 360) > 1e-9) {
      for (const at of [t, t + 0.002]) {
        const camera = cameraAt(timeline, at);
        assert(camera.from === camera.to || camera.u === 0 || camera.u === 1, `camera moves while the wheel turns at ${at.toFixed(3)} s`);
      }
    }
  }
  near(max, DISPLAY_RANGE_DEG, 1e-9, 'display range');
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
  assert.deepEqual(snapshot(0), snapshot(timeline.duration));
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
    // (2026-12-15: the mill beat indexes the lower shaft a whole turn in quarter turns of 0.5 s each, up to 1.35 degrees
    // a step at their fastest; back to 0 is the same pose)
    const turn = Math.abs(now.wheel - previous.wheel);
    assert(t <= DESIGN_END + 1e-9 ? turn < 1 : turn < 1.4 || Math.abs(turn - 360) < 1e-9, `wheel jumps at ${t}`);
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
      const expected = { title: 'Steering shaft in torsion', kind: 'FEA', fixture: 'Fixed', legend: 'Displacement (mm)', legendMin: '0',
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
    if (/MPa|stress/i.test(item.text)) assert(['stress', 'fatigue'].includes(item.beat), `${item.text}: stress words only in the stress and fatigue beats`);
  }
  const all = strings.map((item) => item.text).join(' ') + ' ' + STEERING_TOUR.beats.map((beat) => beat.eyebrow).join(' ');
  // (2026-12-15: the fatigue beat names the cross screws, M4 class 12.9, as the page's Fatigue estimate does)
  assert(!/\bM4\b/.test(strings.filter((item) => item.beat !== 'fatigue').map((item) => item.text).join(' ')), 'M4 is on no other leader or caption');
  assert(!/\b(left|right)\b/i.test(all), 'which way the car turns is never said');
  assert(!/[↗↖↘↙]/.test(all), 'no diagonal arrows');
  assert(!/[一-鿿]/.test(all), 'English only');
  assert.equal(keepTogether('4.0 in of rack travel per pinion revolution (4.0 in/rev).'), '4.0 in of rack travel per pinion revolution (4.0 in/rev).');
});

// 2026-12-15: the making chapter's two lathe beats have no leader either (the caption names the part shown alone);
// its leaders and framings may name the chapter's own procedural parts (beads, stock, chucks). Nor has the fatigue
// beat (a line to one of its two screws would rank them).
test('Leaders and veils name parts that exist; only the ripple, fatigue and lathe beats have no leader; the housings are never dimmed', () => {
  const names = new Set([...manifest.nodes.map((node) => node.name), ...MADE_PROCEDURAL.map((part) => part.name), ...FATIGUE_PROCEDURAL.map((part) => part.name)]);
  for (const beat of timeline.beats) {
    if (beat.id === 'ripple') assert.equal(beat.leader, null, 'the ripple words are about the plots');
    else if (beat.id === 'fatigue') assert.equal(beat.leader, null, 'no line to one screw');
    else if (beat.id === 'made-lathe-shaft' || beat.id === 'made-lathe-cage') assert.equal(beat.leader, null, 'the part on the lathe is alone on the stage');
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
  assert.deepEqual(elbows, [['bends', 'elbow-right'], ['stress', 'elbow-right'], ['validation', 'elbow-right']]);
  assert(!timeline.beats.some((beat) => /diagonal/.test(beat.leader?.phone || '')), 'no diagonal leader left');
  const render = await read('project-model-tour-render-20261219.js');
  assert.match(render, /const PHONE_ELBOW_RUN = 28;/);
  assert.match(render, /if \(tour\.phone\(\) && route\.startsWith\('elbow'\)\) \{[\s\S]{0,700}?const x = Math\.max\(6, Math\.min\(layout\.width - 6, dot\.x \+ \(route === 'elbow-left' \? -PHONE_ELBOW_RUN : PHONE_ELBOW_RUN\)\)\);\s*const start = \{ x, y: captionGeometry\.textTop - 9 \};\s*points = \[start, \{ x, y: Math\.min\(start\.y, dot\.y\) \}, dot\];/);
});

test('The FEA beats: displacement, then stress in the same view; the shaft at full shade; the fields within their two beats', () => {
  const fea = beatOf('fea'), stress = beatOf('stress');
  assert.equal(stress.index, fea.index + 1);
  assert(stress.camera.same && !stress.travel, 'the stress keeps the displacement\'s view');
  assert.equal(timeline.keyOf[stress.index], timeline.keyOf[fea.index]);
  for (const beat of [fea, stress]) {
    assert.equal(beat.field.part, FEA_RESULT.part);
    assert.equal(beat.leader.name, FEA_RESULT.part);
    assert.deepEqual(beat.pose, [], 'nothing turns while a field is on');
    for (const node of manifest.nodes) {
      const weight = lineWeight(timeline, beat.holdTime, node.name, groupOf.get(node.name));
      assert.equal(weight, node.name === FEA_RESULT.part || HOUSINGS.includes(node.name) ? 0 : 1, `${node.name} at the ${beat.id} hold`);
    }
  }
  assert.equal(groupOf.get(FEA_RESULT.part), 'lower_shaft_and_yoke', 'the analysed part is the lower shaft');
  for (let t = timeline.beats[fea.index - 1].start; t <= timeline.beats[stress.index + 1].end; t += 0.01) assert.equal(lineWeight(timeline, t, FEA_RESULT.part, 'lower_shaft_and_yoke'), 0);
  assert.deepEqual(fieldAt(timeline, fea.field.sweep[0] - 0.01), { index: -1, sweep: 0, stress: 0, mix: 0 });
  assert.deepEqual(fieldAt(timeline, fea.holdTime), { index: fea.index, sweep: 1, stress: 0, mix: 1 });
  // The displacement carries into the stress beat whole, then the stress wipes over it.
  assert.deepEqual(fieldAt(timeline, fea.end - 1e-6), { index: fea.index, sweep: 1, stress: 0, mix: 1 });
  assert.deepEqual(fieldAt(timeline, stress.start), { index: stress.index, sweep: 1, stress: 0, mix: 1 });
  assert.deepEqual(fieldAt(timeline, stress.holdTime), { index: stress.index, sweep: 1, stress: 1, mix: 1 });
  assert.equal(fieldAt(timeline, stress.end - 0.01).index, -1, 'faded out before the next beat');
  for (let t = 0; t <= timeline.duration; t += 0.01) if (t < fea.start || t > stress.end) assert.equal(fieldAt(timeline, t).index, -1);
  assert.deepEqual(fieldAt(timeline, fea.holdTime, { still: true }), { index: fea.index, sweep: 1, stress: 0, mix: 1 });
  assert.deepEqual(fieldAt(timeline, stress.holdTime, { still: true }), { index: stress.index, sweep: 1, stress: 1, mix: 1 });
  for (let t = fea.field.sweep[0]; t <= stress.field.out[1]; t += 0.01) { const c = cameraAt(timeline, t); assert(c.from === c.to || c.u === 0 || c.u === 1, `camera still at ${t}`); }
  // The torque and the fixture are drawn in the displacement beat and carried through the stress beat.
  for (const kind of ['torque', 'fixture']) {
    const a = fea.overlays.find((item) => item.kind === kind), b = stress.overlays.find((item) => item.kind === kind);
    near(overlayDraw(a, fea.end - 1e-6, fea), 1, 1e-12, `${kind} drawn at the end of the displacement beat`);
    near(overlayDraw(b, stress.start, stress), 1, 1e-12, `${kind} still drawn as the stress begins`);
    assert.equal(b.draw, null);
  }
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
  // The stress leader's point is on the camera's side of that hole, on the shaft's surface.
  const leader = beatOf('stress').leader.point;
  assert(Math.hypot(...leader.map((v, c) => v - a.holeA.centre[c])) < rim);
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
  const source = await read('project-model-tour-render-20261219.js');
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

// 2026-12-15: the Design chapter is the 2026-12-04 tour but for the fixes pinned here, beat for beat at the same time
// into each beat (result is 0.25 s and stress 0.3 s longer, so the beats after them start later): T2 four captions in
// earlier and two beats longer (the stress beat's fade out with it), T3 the FEA beats' cleared parts, T6 three
// framings (result with the rack, bends with the wheel's plate, phasing at margin 1.12), T7 narrow-stage leader routes.
// Equal but for floating-point rounding (a later beat's times are a sum with one more term).
const closeDeep = (a, b, label, tolerance = 1e-9) => {
  if (typeof a === 'number' && typeof b === 'number') return near(a, b, tolerance, label);
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    assert.deepEqual(Object.keys(a).sort(), Object.keys(b).sort(), label);
    for (const key of Object.keys(a)) closeDeep(a[key], b[key], `${label}.${key}`, tolerance);
    return;
  }
  assert.deepEqual(a, b, label);
};
const T_FIXES = {
  result: { caption: [1.55, 5.85], duration: 6.2, fit: true },
  bends: { fit: true, overlaysOut: [5.45, 5.75] },
  stress: { caption: [0.35, 5.4], duration: 6.05, out: [5.6, 5.95], from: 5.3 },
  // navigator-20261215 (framing): the displacement beat's view (the stress beat keeps it) framed on the analysed shaft
  // alone, not on the lower yoke and housings that leave it (fitTo).
  fea: { fitTo: ['mat_steel_part_11'] },
};
// 2026-12-15 (the fatigue estimate): the fatigue beat sits between the stress and the (since removed) build beats; every
// other Design beat is compared with its 2026-12-04 self. machining-20261216: the goal, requirements, phasing and build
// beats are gone, so three beats follow a different beat than they did (bends after result, ripple after bends, hardware
// after fatigue): each one's camera leaves from its new neighbour's view and its veils cross from its new neighbour's
// (inside the beat's own fade window); the bends beat's centre lines, which the phasing beat used to carry on, draw out
// at its end (overlaysOut). Everything else is the 2026-12-04 beat at the same instant into it.
test('The Design chapter is the 2026-12-04 tour at every instant into each beat, but for the 2026-12-15 fixes, the fatigue beat and the removed beats', () => {
  const before = V2.buildTimeline();
  const design = timeline.beats.slice(0, DESIGN.last + 1).filter((beat) => beat.id !== 'fatigue');
  const kept = before.beats.filter((beat) => !REMOVED.includes(beat.id));
  assert.deepEqual(design.map((beat) => beat.id), kept.map((beat) => beat.id));
  assert.deepEqual(before.beats.filter((beat) => REMOVED.includes(beat.id)).map((beat) => beat.id), REMOVED);
  const removedSeconds = before.beats.filter((beat) => REMOVED.includes(beat.id)).reduce((sum, beat) => sum + beat.duration, 0);
  near(removedSeconds, 22.85, 1e-9, 'the removed beats');
  near(DESIGN_END - before.duration, 0.55 + beatOf('fatigue').duration - removedSeconds, 1e-9, 'the Design chapter: 0.25 s (result) and 0.3 s (stress) longer, the fatigue beat, less the removed beats');
  // Camera keys by beat: a kept beat's old key is its new key; a move that left a removed beat's view now leaves the new neighbour's.
  const keyMap = new Map([[0, 0]]);
  kept.forEach((was, k) => keyMap.set(before.keyOf[was.index], timeline.keyOf[design[k].index]));
  const fromKey = (beat, key) => (keyMap.has(key) ? keyMap.get(key) : timeline.keyOf[beat.index - 1]);
  const neighbourChanged = (beat, was) => timeline.beats[beat.index - 1]?.id !== before.beats[was.index - 1]?.id;
  assert.deepEqual(design.filter((beat, k) => neighbourChanged(beat, kept[k])).map((beat) => beat.id), ['bends', 'ripple', 'hardware']);
  // A beat with its times counted from its own start, so beats after a longer one compare.
  const local = (beat) => {
    const off = (v) => (v == null ? v : +(v - beat.start).toFixed(9)), span = (r) => (r ? r.map(off) : r);
    const { index, start, end, chapter, local: n, ...rest } = beat;
    return { ...rest, travel: span(beat.travel), fade: span(beat.fade), caption: span(beat.caption), pose: (beat.pose || []).map(([t, d]) => [off(t), d]),
      holdTime: off(beat.holdTime), leaderIn: off(beat.leaderIn), leaderOut: off(beat.leaderOut),
      field: beat.field && { ...beat.field, sweep: span(beat.field.sweep), stress: span(beat.field.stress), out: span(beat.field.out) },
      overlays: (beat.overlays || []).map((o) => ({ ...o, draw: span(o.draw), out: span(o.out) })) };
  };
  design.forEach((beat, i) => {
    const was = kept[i], now = local(beat), old = local(was), fix = T_FIXES[beat.id] || {}, changed = neighbourChanged(beat, was);
    // T2: the caption (and the leader's exit, the same time before the caption's end), the duration, the stress fade.
    assert.deepEqual(now.caption, fix.caption || old.caption, `beat ${beat.id}: caption`);
    near(now.leaderOut == null ? 0 : now.caption[1] - now.leaderOut, old.leaderOut == null ? 0 : old.caption[1] - old.leaderOut, 1e-9, `beat ${beat.id}: leader out`);
    near(now.duration, fix.duration || old.duration, 1e-9, `beat ${beat.id}: duration`);
    if (fix.out) {
      assert.deepEqual(now.field.out, fix.out, `beat ${beat.id}: field out`);
      for (const o of now.overlays) if (o.out) assert.deepEqual(o.out, fix.out, `beat ${beat.id}: ${o.kind} out`);
      now.field.out = old.field.out; for (const [k, o] of now.overlays.entries()) if (o.out) o.out = old.overlays[k].out;
    }
    if (fix.overlaysOut) {
      for (const [k, o] of now.overlays.entries()) { assert.deepEqual(o.out, fix.overlaysOut, `beat ${beat.id}: ${o.kind} draws out in the beat`); o.out = old.overlays[k].out; }
    }
    // T7: the leader's route on a narrow stage; T6: framings; T3: the cleared parts.
    if (now.leader) { const { phone, ...leader } = now.leader; now.leader = leader; }
    const { fit, margin, ...camera } = now.camera, { fit: oldFit, margin: oldMargin, ...oldCamera } = old.camera;
    if (fix.fitTo) assert.deepEqual(fit, fix.fitTo, `beat ${beat.id}: framed anew`);
    else if (fix.fit) assert(oldFit.every((name) => fit.includes(name)) && fit.length === oldFit.length + 1, `beat ${beat.id}: one more part framed`);
    else assert.deepEqual(fit, oldFit, `beat ${beat.id}: fit`);
    assert.equal(margin, fix.margin ?? oldMargin, `beat ${beat.id}: margin`);
    if (now.field) delete now.field.clear;
    // (the shared engine's named channels, 2026-12-05: none in a Design beat; the making channels are chapter 2's)
    assert.deepEqual(now.channels, {}, `beat ${beat.id}: no making channel`);
    for (const key of ['caption', 'leaderOut', 'duration', 'camera', 'channels']) { delete now[key]; delete old[key]; }
    assert.deepEqual(camera, oldCamera, `beat ${beat.id}: camera`);
    closeDeep(now, old, `beat ${beat.id}: every other key`);
    // Every instant into the beat (up to the fixes' windows): the same camera move, wheel, veils, field, trace and drafting.
    const names = manifest.nodes.map((node) => [node.name, groupOf.get(node.name)]);
    const upTo = Math.min(beat.duration, was.duration, fix.from ?? Infinity);
    const fadeEnd = changed && beat.fade ? beat.fade[1] - beat.start : 0, overlaysFrom = fix.overlaysOut ? fix.overlaysOut[0] : Infinity;
    let instants = 0;
    for (let at = 0; at < upTo; at += 0.0131) {
      const t = beat.start + at, u = was.start + at;
      // (a field's or trace's index is its beat's: compared by id)
      const byId = (x, tl) => (x && typeof x.index === 'number' ? { ...x, index: x.index < 0 ? x.index : tl.beats[x.index].id } : x);
      const now = { wheel: wheelAt(timeline, t), field: byId(fieldAt(timeline, t), timeline), trace: byId(rippleTraceAt(timeline, t), timeline) };
      const then = { wheel: V2.wheelAt(before, u), field: byId(V2.fieldAt(before, u), before), trace: byId(V2.rippleTraceAt(before, u), before) };
      if (at >= fadeEnd) { now.veils = names.map(([name, group]) => lineWeight(timeline, t, name, group)); then.veils = names.map(([name, group]) => V2.lineWeight(before, u, name, group)); }
      if (at < overlaysFrom) { now.drafting = (beat.overlays || []).map((o) => overlayDraw(o, t, beat)); then.drafting = (was.overlays || []).map((o) => V2.overlayDraw(o, u, was)); }
      closeDeep(now, then, `${beat.id} at ${at.toFixed(4)} s into it`);
      const c = cameraAt(timeline, t), d = V2.cameraAt(before, u);
      assert.deepEqual([c.from, c.to], [fromKey(beat, d.from), keyMap.get(d.to)], `${beat.id} camera keys at ${at.toFixed(4)} s`); near(c.u, d.u, 1e-9, `${beat.id} camera move`);
      // (a caption is compared by its beat's id)
      const caption = captionAt(timeline, t), oldCaption = V2.captionAt(before, u);
      if (!fix.caption) {
        const { index: a, ...restNow } = caption, { index: b, ...restOld } = oldCaption;
        assert.equal(a < 0 ? a : timeline.beats[a].id, b < 0 ? b : before.beats[b].id, `${beat.id} caption beat at ${at.toFixed(4)} s`);
        closeDeep(restNow, restOld, `${beat.id} caption at ${at.toFixed(4)} s`);
      }
      instants++;
    }
    assert(instants > 200, `${beat.id}: ${instants} instants`);
    // Across the new neighbour: inside the fade the veils move monotonically from the neighbour's to the beat's own.
    if (changed && beat.fade) {
      for (const [name, group] of names) {
        const a = lineWeight(timeline, beat.start - 1e-6, name, group), b = lineWeight(timeline, beat.fade[1] + 1e-6, name, group);
        near(lineWeight(timeline, beat.start + 1e-6, name, group), a, 1e-4, `${beat.id}: ${name} continuous at the start`);
        let last = a;
        for (let t = beat.start; t <= beat.fade[1]; t += 0.01) { const w = lineWeight(timeline, t, name, group); assert((w - last) * (b - a) >= -1e-9, `${beat.id}: ${name} monotone`); last = w; }
      }
    }
  });
  // The words on stage: the 2026-12-04 tour's (but for the removed beats', and with the fatigue beat's), then the making chapter's.
  const strings = stageStrings(STEERING_TOUR).filter((item) => item.beat !== 'fatigue'), oldStrings = V2.stageStrings().filter((item) => !REMOVED.includes(item.beat));
  assert.deepEqual(strings.slice(0, oldStrings.length), oldStrings);
  assert(strings.slice(oldStrings.length).every((item) => item.beat.startsWith('made-')));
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

test('Tours are opt-in per project (steering, vineRobot); ?story=classic keeps the pinned story; every changed runtime file is new or re-labelled', async () => {
  const source = await read('case-study.js');
  assert.match(source, /const tourKey = has\(TOUR_PROJECTS, key\) && new URLSearchParams\(location\.search\)\.get\('story'\) !== 'classic' \? key : null;/);
  assert.match(source, /const liveModel = studioMode \|\| key === 'steering' \|\| Boolean\(tourKey\);/, 'live where a tour runs, and for steering as before');
  assert.match(source, /\$\{tourKey \? tourFirstScreen\(\) : `<section class="case-hero wrap"/);
  assert.match(source, /import\('\.\/project-model-tour-20261219\.js'\), import\(`\.\/project-model-tour-\$\{tourKey\}-20261219\.js`\)/);
  const table = source.slice(source.indexOf('  const TOUR_PROJECTS = {'), source.indexOf('  const tourKey = '));
  const context = vm.createContext({}); vm.runInContext(`${table}\nglobalThis.projects = TOUR_PROJECTS;`, context);
  assert.deepEqual(Object.keys(context.projects), Object.keys(TOUR_MODULES), 'case-study.js and the engine list the same tours');
  const controller = await read('project-case-3d.js');
  assert.match(controller, /const tourMode = Boolean\(host\.dataset\.tour\);/);
  // \r?\n: a Windows checkout (core.autocrlf=true) has CRLF line endings.
  assert.match(controller, /if \(tourMode\) \{\r?\n\s+const \{ createTourDirector, tourPixelRatio \} = await import\('\.\/project-model-tour-render-20261219\.js'\);/);
  assert.match(controller, /guided tour of \$\{tourSteps\} steps/);
  assert.match(controller, /batchParts: !tourMode,/, 'a tour keeps every part its own mesh; other stages batch as before');
  const render = await read('project-model-tour-render-20261219.js');
  assert.match(render, /from '\.\/project-model-tour-20261219\.js';/, 'the render module imports the same specifier as case-study.js (one module instance)');
  for (const name of ['project-model-tour-steering-20261219.js', 'project-model-tour-vineRobot-20261219.js']) {
    const data = await read(name);
    assert.doesNotMatch(data, /import .* from '\.\/project-model-tour-2026120[34]/, `${name} never imports the 2026-12-03/04 modules`);
  }
  for (const page of ['case-study.html', 'project-3d.html']) {
    const html = await read(page);
    assert.match(html, /<link rel="stylesheet" href="project-model-tour-20261217\.css\?v=closer-20261217">/, page);
    assert.doesNotMatch(html, /project-model-tour-2026120[34]|project-model-tour-20261215/, page);
    assert.match(html, /case-study\.js\?v=realism-20261217/, page);
    assert.match(html, /project-case-3d\.js\?v=realism-20261217/, page);
  }
  assert.match(await read('project-3d.html'), /<link rel="modulepreload" href="studio-inspector\.js\?v=steel-20261216">/);
  assert.match(controller, /import\('\.\/studio-inspector\.js\?v=steel-20261216'\)/);
  // The 2026-12-04 tour stays in the repository byte for byte (published, unreferenced): the oracle above.
  const css = await read('project-model-tour-20261217.css'), cssBefore = await read('project-model-tour-20261204.css'), cssPublished = await read('project-model-tour-20261216.css');
  // navigator-20261215: the rules the timeline replaced, named one by one: the numbered marks and their rows (wide, narrow,
  // the nine-step and the chapter rows), the caption centred on the stage's height (now at one fixed top), the blue focus
  // ring (now near-black) and the narrow control rows' heights (one 88 px rule for a tour in chapters).
  const REPLACED = [
    /^\.tour-markers /, /^\.tour-markers li /, /^\.tour-marker[ :[]/, /^\.tour-marker::/, /^\.case-tour \.tour-caption \{ position: absolute; z-index: 3; left: var\(--gutter\); top: 50%;/,
    /^\.case-tour \.tour-controls button:focus-visible \{ outline: 2px solid #245cab;/, /^\.case-tour \.tour-controls \{ height: 88px; align-items: stretch; \}$/,
    /^\.case-tour\[data-tour-steps="9"\] \.tour-(controls|markers) /, /^\.case-tour\[data-tour-chapters\] \.tour-(controls|markers) /,
  ];
  const replaced = (line) => REPLACED.some((re) => re.test(line.trim()));
  const rules = (sheet) => sheet.split(/\r?\n/).filter((l) => /\{.*\}/.test(l));
  // Every 2026-12-04 rule, and every rule of the published 2026-12-16 sheet, is in the new sheet unchanged but for those.
  // (Except the three facts' rules: since fix2 B2 the facts are their own block after the first screen, tour-facts.test.mjs.)
  // (And since 2026-12-15, T8: the rack-travel label's two lines at 12.5 px, kept inside the stage.)
  for (const line of rules(cssBefore).filter((l) => !/\.case-tour-hero \.case-summary|\.tour-travel-(label|rate) \{/.test(l))) assert(css.includes(line) || replaced(line), `rule kept: ${line.slice(0, 80)}`);
  for (const line of rules(cssPublished)) assert(css.includes(line) || replaced(line), `published rule kept: ${line.slice(0, 80)}`);
  assert.equal(rules(cssPublished).filter(replaced).length, 28, 'the replaced rules, counted (two of them twice, in two media blocks)');
  assert.match(css, /\.tour-travel-label \{ font-size: 12\.5px; fill: #30383f; \}/); assert.match(css, /\.tour-travel-rate \{ font-size: 12\.5px; fill: #5c6670; \}/);
  const added = rules(css).filter((l) => !cssBefore.includes(l));
  // data-tour-failure=motion: only a tour that needs its source motion can give up for want of it (steering never does).
  // tour-part-label, tour-load: vineRobot's exploded-view labels and FEA loads (overlay kinds steering never has);
  // tour-wait: the status line of a tour waiting for its motion (steering needs none, so it never has one).
  // 2026-12-15: a tour in chapters (steering) has its chapter buttons and a wrapping control row on narrow stages.
  // navigator-20261215: the timeline (tour-nav, tour-track, tour-segment(s), tour-section(s), tour-tip; on narrow stages
  // tour-step, tour-current, tour-list), the caption at its fixed top and the near-black focus ring.
  for (const line of added) assert(/data-tour-steps="9"|tour-figure|data-tour-failure=motion|tour-part-label|tour-load|tour-wait|\.case-tour-first > \.case-tour-facts|tour-chapter|data-tour-chapters|tour-travel-(label|rate)|tour-(nav|track|segments?|sections?|tip|step|current|list)\b|^\.case-tour \.tour-caption \{ position: absolute; z-index: 3; left: max\(var\(--gutter\), calc\(\(100% - 400px - 1\.4 \* var\(--tour-stage-h\)\) \/ 2\)\); top: max\(76px, calc\(50% - 112px\)\);|^\.case-tour \.tour-controls button:focus-visible \{ outline: 2px solid #15232f;/.test(line.trim()), `an added rule is scoped to another tour, to figures, to a tour in chapters, to the timeline or to a tour without its motion: ${line}`);
  for (const beat of STEERING_TOUR.beats) for (const overlay of beat.overlays || []) assert(!['parts', 'loads', 'support'].includes(overlay.kind), `${beat.id}: steering has no ${overlay.kind} overlay`);
  assert.equal(STEERING_TOUR.motion, undefined, 'steering never waits for a motion (no tour-wait line)');
  assert.equal(STEERING_TOUR.sourceMotion, undefined, 'steering still fetches its source motion as before');
  // 2026-12-15: the steering rig reads its wheel and, in the making chapter only, its five making channels; and, in the
  // fatigue beat only, the channel that shows its two cross screws.
  // (realism-20261217: and the two weld beats' torch channels, the torch on its way in and out)
  assert.deepEqual([...STEERING_TOUR.rig.channels], ['lathe', 'mill', 'cage', 'weld', 'mount', 'fatigue', 'mountTorch', 'weldTorch']);
});
