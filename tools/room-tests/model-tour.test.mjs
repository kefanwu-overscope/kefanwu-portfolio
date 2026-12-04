// The steering model tour (v2 of 2026-12-04, on the shared engine since 2026-12-05: the engine
// project-model-tour-20261205.js and its data project-model-tour-steering-20261205.js): its timeline,
// rig, on-stage text, FEA fields and the ported U-joint ripple model, run in Node without a browser,
// and proof that it is the 2026-12-04 tour (project-model-tour-20261204.js, kept unreferenced as the
// oracle). The Chrome side is tools/hero-tests/model-tour.test.cjs; the vineRobot tour and the engine's
// other tour are tools/room-tests/model-tour-vineRobot.test.mjs.
import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';
import {
  buildTimeline, cameraAt, wheelAt, lineWeight, captionAt, overlayDraw, beatIndexAt, stageStrings, homeFit, keepTogether,
  fieldAt, rainbow, TOUR_RELEASE, TOUR_MODULES,
} from '../../project-model-tour-20261205.js';
import {
  STEERING_TOUR, TOUR as STEERING_MODULE_TOUR, rigAngles, rackUnits, rigPose, carryPoint, RACK_UNITS_PER_RADIAN, UNITS_PER_INCH, DISPLAY_RANGE_DEG, HOUSINGS,
  FEA_RESULT, FEA_ANCHORS, FEA_FIELD_URL, RIPPLE, RIPPLE_THETA_DEG, speedRatio, ripplePeakToPeak, speedRatioAt, rippleTraceAt, PARULA, parula,
  STEERING_RIG, bendGeometry, rackGeometry, feaGeometry,
} from '../../project-model-tour-steering-20261205.js';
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
    overlays: (beat.overlays || []).map((overlay) => overlayDraw(overlay, t, beat)), field: fieldAt(timeline, t), trace: rippleTraceAt(timeline, t) };
}

// The 2026-12-03 tour's beats: caption seconds on screen and camera travel (project-model-tour-20261203.js).
const BEFORE = {
  result: { caption: 3.05, travel: [0.6, 2.5] }, goal: { caption: 3.3, travel: [0, 1.5] }, requirements: { caption: 3.3, travel: [0, 1.5] },
  bends: { caption: 3.6, travel: [0, 1.5] }, phasing: { caption: 4.3, travel: [0, 1.0] }, fea: { caption: 3.8, travel: [0, 1.5] },
  build: { caption: 3.3, travel: [0, 1.5] }, hardware: { caption: 4.6, travel: [0, 1.8] }, validation: { caption: 3.45, travel: [0, 1.8] },
};

test('Eleven beats in 67.3 s; every caption readable for at least 3.8 s', () => {
  assert.equal(TOUR_RELEASE, 'tour4-20261206');
  assert.equal(STEERING_MODULE_TOUR, STEERING_TOUR, 'the module TOUR is the steering tour');
  assert.equal(TOUR_MODULES.steering, './project-model-tour-steering-20261205.js');
  assert.equal(timeline.beats.length, 11);
  near(timeline.duration, 67.3, 1e-9, 'duration');
  assert.deepEqual(timeline.beats.map((beat) => beat.id), ['result', 'goal', 'requirements', 'bends', 'phasing', 'ripple', 'fea', 'stress', 'build', 'hardware', 'validation']);
  assert.deepEqual(timeline.beats.map((beat) => beat.eyebrow), ['Result', 'Goal', 'Requirements', 'Decisions', 'Decisions', 'Analysis', 'Analysis', 'Analysis', 'Build', 'Final hardware', 'Validation']);
  for (const beat of timeline.beats) {
    const [a, b] = beat.caption;
    assert(b - a >= 3.8 - 1e-9, `${beat.id}: caption ${b - a} s`);
    assert(beat.holdTime > a + 0.6 && beat.holdTime < b - 0.3, `${beat.id}: its hold shows the caption whole`);
    if (beat.leader) assert(beat.leaderIn >= (beat.travel ? beat.travel[1] : a), `${beat.id}: the leader waits for the camera`);
    // Words land late in the move, never at its start.
    if (beat.travel) assert(a >= beat.travel[0] + 0.5 * (beat.travel[1] - beat.travel[0]), `${beat.id}: caption late in the travel`);
  }
});

test('Dwell: each 2026-12-03 caption stays at least 1.24 times as long; camera moves are unchanged', () => {
  for (const [id, before] of Object.entries(BEFORE)) {
    const beat = STEERING_TOUR.beats.find((item) => item.id === id);
    const seconds = beat.caption[1] - beat.caption[0];
    assert(seconds >= 1.24 * before.caption && seconds <= 1.27 * before.caption, `${id}: ${seconds} s against ${before.caption} s`);
    assert.deepEqual(beat.travel, before.travel, `${id}: the camera move is the same`);
  }
});

test('Camera and mechanism never move at the same time; the wheel stays within the display range', () => {
  let max = 0;
  for (let t = 0; t <= timeline.duration; t += 0.002) {
    const wheel = wheelAt(timeline, t), next = wheelAt(timeline, t + 0.002);
    max = Math.max(max, Math.abs(wheel));
    if (Math.abs(next - wheel) > 1e-9) {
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
  assert.equal(timeline.keyOf.at(-1), 0, 'the last beat returns to the home key');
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
    assert(Math.abs(now.wheel - previous.wheel) < 1, `wheel jumps at ${t}`);
    now.parts.forEach((weight, i) => assert(Math.abs(weight - previous.parts[i]) < 0.05, `part ${i} jumps at ${t}`));
    assert(Math.abs(now.field.sweep * now.field.mix - previous.field.sweep * previous.field.mix) < 0.05, `field jumps at ${t}`);
    assert(Math.abs(now.field.stress * now.field.mix - previous.field.stress * previous.field.mix) < 0.05, `stress jumps at ${t}`);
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
  // No material, and stress words only where the stress is plotted.
  for (const item of strings) {
    assert(!/material|steel|yield|A36|aluminium|aluminum/i.test(item.text), `${item.text}: no material on the page`);
    if (/MPa|stress/i.test(item.text)) assert.equal(item.beat, 'stress', `${item.text}: stress words only in the stress beat`);
  }
  const all = strings.map((item) => item.text).join(' ') + ' ' + STEERING_TOUR.beats.map((beat) => beat.eyebrow).join(' ');
  assert(!/\bM4\b/.test(all), 'M4 is never on a leader or caption');
  assert(!/\b(left|right)\b/i.test(all), 'which way the car turns is never said');
  assert(!/[↗↖↘↙]/.test(all), 'no diagonal arrows');
  assert(!/[一-鿿]/.test(all), 'English only');
  assert.equal(keepTogether('4.0 in of rack travel per pinion revolution (4.0 in/rev).'), '4.0 in of rack travel per pinion revolution (4.0 in/rev).');
});

test('Leaders and veils name parts that exist; only the ripple beat has no leader; the housings are never dimmed', () => {
  const names = new Set(manifest.nodes.map((node) => node.name));
  for (const beat of timeline.beats) {
    if (beat.id === 'ripple') assert.equal(beat.leader, null, 'the ripple words are about the plots');
    else {
      assert(names.has(beat.leader.name), `${beat.id}: leader part ${beat.leader.name}`);
      assert(beat.leader.point.every(Number.isFinite));
    }
    for (const spec of beat.lines) for (const name of [...(spec.names || []), ...(spec.except || [])]) assert(names.has(name), `${beat.id}: ${name}`);
    for (const housing of HOUSINGS) for (let t = beat.start; t <= beat.end; t += 0.05) assert.equal(lineWeight(timeline, t, housing, 'fixed_frame'), 0, `${beat.id}: ${housing} at full shade`);
    const fit = beat.camera.fit;
    if (Array.isArray(fit)) for (const name of fit) assert(names.has(name) || report.groups[name], `${beat.id}: fit ${name}`);
  }
  for (let t = 0; t <= timeline.duration; t += 0.05) assert.equal(captionAt(timeline, t).index === beatOf('ripple').index ? captionAt(timeline, t).leader : 0, 0);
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
  assert.equal(beat.index, beatOf('phasing').index + 1);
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
  const source = await read('project-model-tour-render-20261205.js');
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

test('The steering tour is the 2026-12-04 tour: the same timeline, words, poses, veils, fields and traces at every instant', () => {
  const before = V2.buildTimeline();
  near(timeline.duration, before.duration, 0, 'duration');
  assert.deepEqual(timeline.segments, before.segments);
  assert.deepEqual(timeline.keyOf, before.keyOf);
  assert.deepEqual(timeline.pose, before.pose);
  const keys = ['id', 'eyebrow', 'title', 'phoneTitle', 'line', 'phoneLine', 'evidence', 'leader', 'camera', 'lines', 'start', 'end', 'travel', 'caption', 'fade', 'holdTime', 'leaderIn', 'leaderOut', 'field', 'overlays', 'duration', 'hold'];
  // fix2/c: the two FEA beats' field carries one addition, clear (the parts that leave the stage while the field is
  // shown: a renderer instruction that changes no time, word, pose, veil weight or field value below); every
  // other key of every beat is the 2026-12-04 tour's.
  const withoutClear = (field) => { if (!field) return field; const { clear, ...rest } = field; return rest; };
  timeline.beats.forEach((beat, i) => { for (const key of keys) assert.deepEqual(key === 'field' ? withoutClear(beat[key]) : beat[key], before.beats[i][key], `beat ${beat.id}: ${key}`); });
  assert.deepEqual(timeline.beats.filter((beat) => beat.field?.clear).map((beat) => beat.id), ['fea', 'stress']);
  assert.deepEqual(stageStrings(STEERING_TOUR), V2.stageStrings());
  assert.deepEqual({ ...STEERING_TOUR.footprint }, { ...V2.STEERING_TOUR.footprint });
  const names = manifest.nodes.map((node) => [node.name, groupOf.get(node.name)]);
  let instants = 0;
  for (let t = -0.25; t <= timeline.duration + 0.25; t += 0.0131) {
    const now = { camera: cameraAt(timeline, t), wheel: wheelAt(timeline, t), caption: captionAt(timeline, t), still: captionAt(timeline, t, { still: true }), field: fieldAt(timeline, t), trace: rippleTraceAt(timeline, t),
      veils: names.map(([name, group]) => lineWeight(timeline, t, name, group)) };
    const then = { camera: V2.cameraAt(before, t), wheel: V2.wheelAt(before, t), caption: V2.captionAt(before, t), still: V2.captionAt(before, t, { still: true }), field: V2.fieldAt(before, t), trace: V2.rippleTraceAt(before, t),
      veils: names.map(([name, group]) => V2.lineWeight(before, t, name, group)) };
    assert.deepEqual(now, then, `at ${t.toFixed(4)} s`);
    const beat = timeline.beats[beatIndexAt(timeline, t)], old = before.beats[V2.beatIndexAt(before, t)];
    assert.deepEqual((beat.overlays || []).map((o) => overlayDraw(o, t, beat)), (old.overlays || []).map((o) => V2.overlayDraw(o, t, old)));
    instants++;
  }
  assert(instants > 5000);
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
  assert.match(source, /import\('\.\/project-model-tour-20261205\.js'\), import\(`\.\/project-model-tour-\$\{tourKey\}-20261205\.js`\)/);
  const table = source.slice(source.indexOf('  const TOUR_PROJECTS = {'), source.indexOf('  const tourKey = '));
  const context = vm.createContext({}); vm.runInContext(`${table}\nglobalThis.projects = TOUR_PROJECTS;`, context);
  assert.deepEqual(Object.keys(context.projects), Object.keys(TOUR_MODULES), 'case-study.js and the engine list the same tours');
  const controller = await read('project-case-3d.js');
  assert.match(controller, /const tourMode = Boolean\(host\.dataset\.tour\);/);
  // \r?\n: a Windows checkout (core.autocrlf=true) has CRLF line endings.
  assert.match(controller, /if \(tourMode\) \{\r?\n\s+const \{ createTourDirector, tourPixelRatio \} = await import\('\.\/project-model-tour-render-20261205\.js'\);/);
  assert.match(controller, /guided tour of \$\{tourSteps\} steps/);
  assert.match(controller, /batchParts: !tourMode,/, 'a tour keeps every part its own mesh; other stages batch as before');
  const render = await read('project-model-tour-render-20261205.js');
  assert.match(render, /from '\.\/project-model-tour-20261205\.js';/, 'the render module imports the same specifier as case-study.js (one module instance)');
  for (const name of ['project-model-tour-steering-20261205.js', 'project-model-tour-vineRobot-20261205.js']) {
    const data = await read(name);
    assert.doesNotMatch(data, /import .* from '\.\/project-model-tour-2026120[34]/, `${name} never imports the 2026-12-03/04 modules`);
  }
  for (const page of ['case-study.html', 'project-3d.html']) {
    const html = await read(page);
    assert.match(html, /<link rel="stylesheet" href="project-model-tour-20261205\.css">/, page);
    assert.doesNotMatch(html, /project-model-tour-2026120[34]/, page);
    assert.match(html, /case-study\.js\?v=tour4-20261206/, page);
    assert.match(html, /project-case-3d\.js\?v=tour4-20261206/, page);
  }
  assert.match(await read('project-3d.html'), /<link rel="modulepreload" href="studio-inspector\.js\?v=tour4-20261206">/);
  assert.match(controller, /import\('\.\/studio-inspector\.js\?v=tour4-20261206'\)/);
  // The 2026-12-04 tour stays in the repository byte for byte (published, unreferenced): the oracle above.
  const css = await read('project-model-tour-20261205.css'), cssBefore = await read('project-model-tour-20261204.css');
  // Every 2026-12-04 rule is in the new sheet unchanged; the additions are scoped to other tours.
  // (Except the three facts' rules: since fix2 B2 the facts are their own block after the first screen, tour-facts.test.mjs.)
  for (const line of cssBefore.split(/\r?\n/).filter((l) => /\{.*\}/.test(l) && !/\.case-tour-hero \.case-summary/.test(l))) assert(css.includes(line), `rule kept: ${line.slice(0, 80)}`);
  const added = css.split(/\r?\n/).filter((l) => /\{.*\}/.test(l) && !cssBefore.includes(l));
  // data-tour-failure=motion: only a tour that needs its source motion can give up for want of it (steering never does).
  // tour-part-label, tour-load: vineRobot's exploded-view labels and FEA loads (overlay kinds steering never has);
  // tour-wait: the status line of a tour waiting for its motion (steering needs none, so it never has one).
  for (const line of added) assert(/data-tour-steps="9"|tour-figure|data-tour-failure=motion|tour-part-label|tour-load|tour-wait|\.case-tour-first > \.case-tour-facts/.test(line), `an added rule is scoped to another tour, to figures or to a tour without its motion: ${line}`);
  for (const beat of STEERING_TOUR.beats) for (const overlay of beat.overlays || []) assert(!['parts', 'loads', 'support'].includes(overlay.kind), `${beat.id}: steering has no ${overlay.kind} overlay`);
  assert.equal(STEERING_TOUR.motion, undefined, 'steering never waits for a motion (no tour-wait line)');
  assert.equal(STEERING_TOUR.sourceMotion, undefined, 'steering still fetches its source motion as before');
  assert.equal(STEERING_TOUR.rig.channels, undefined, 'the steering rig reads only its wheel');
});
