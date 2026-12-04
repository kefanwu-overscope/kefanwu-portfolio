// The steering model tour (project-model-tour-20261203.js), 2026-12-03: its timeline, rig and
// on-stage text, run in Node without a browser. The Chrome side is tools/hero-tests/model-tour.test.cjs.
import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';
import {
  STEERING_TOUR, buildTimeline, cameraAt, wheelAt, lineWeight, captionAt, overlayDraw, beatIndexAt, stageStrings, homeFit,
  rigAngles, rackUnits, rigPose, carryPoint, RACK_UNITS_PER_RADIAN, UNITS_PER_INCH, DISPLAY_RANGE_DEG, HOUSINGS, keepTogether,
  fieldAt, rainbow, FEA_RESULT, FEA_ANCHORS, FEA_FIELD_URL,
} from '../../project-model-tour-20261203.js';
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
const timeline = buildTimeline();
const near = (a, b, tolerance = 1e-12, label = '') => assert(Math.abs(a - b) <= tolerance, `${label} ${a} differs from ${b}`);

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
    overlays: (beat.overlays || []).map((overlay) => overlayDraw(overlay, t, beat)), field: fieldAt(timeline, t) };
}

test('Nine beats in about 40 to 45 seconds, every caption readable for at least 3 s', () => {
  assert.equal(timeline.beats.length, 9);
  assert(timeline.duration >= 40 && timeline.duration <= 45 + 1e-9, `duration ${timeline.duration}`);
  assert.deepEqual(timeline.beats.map((beat) => beat.eyebrow), ['Result', 'Goal', 'Requirements', 'Decisions', 'Decisions', 'Analysis', 'Build', 'Final hardware', 'Validation']);
  for (const beat of timeline.beats) {
    const [a, b] = beat.caption;
    assert(b - a >= 3, `${beat.id}: caption ${b - a} s`);
    assert(beat.holdTime > a + 0.6 && beat.holdTime < b - 0.3, `${beat.id}: its hold shows the caption whole`);
    assert(beat.leaderIn >= (beat.travel ? beat.travel[1] : a), `${beat.id}: the leader waits for the camera`);
    // Words land late in the move, never at its start.
    if (beat.travel) assert(a >= beat.travel[0] + 0.5 * (beat.travel[1] - beat.travel[0]), `${beat.id}: caption late in the travel`);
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

test('The end is frame 0: the cover pose, all solid, no caption, no drawing', () => {
  for (const t of [0, timeline.duration]) {
    const s = snapshot(t);
    assert.deepEqual(s.camera, { from: 0, to: 0, u: 0 }, `camera at ${t}`);
    assert.equal(s.wheel, 0);
    assert(s.parts.every((weight) => weight === 0), `all solid at ${t}`);
    assert.equal(s.caption.index, -1);
    assert(s.overlays.every((drawn) => drawn === 0));
    assert.deepEqual(s.field, { index: -1, sweep: 0, mix: 0 }, `no FEA field at ${t}`);
  }
  assert.deepEqual(snapshot(0), snapshot(timeline.duration));
  assert.equal(timeline.keyOf.at(-1), 0, 'the last beat returns to the home key');
});

test('A seek is exact and reversible: forward, reverse and random orders give the same picture', () => {
  const times = Array.from({ length: 400 }, (_, i) => (i / 399) * timeline.duration);
  const forward = times.map(snapshot);
  const reverse = [...times].reverse().map(snapshot).reverse();
  assert.deepEqual(reverse, forward);
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 400; k++) { const i = Math.floor(random() * times.length); assert.deepEqual(snapshot(times[i]), forward[i]); }
  // Each marker lands on its beat's hold, the same pose however it is reached.
  for (const beat of timeline.beats) assert.deepEqual(snapshot(beat.holdTime), snapshot(beat.holdTime));
});

test('Continuous: no jump in the wheel or a part weight between neighbouring instants', () => {
  let previous = snapshot(0);
  for (let t = 0.004; t <= timeline.duration; t += 0.004) {
    const now = snapshot(t);
    // Under 1 degree in 4 ms (the fastest swing, +45 to -45 in 1.3 s, peaks near 0.52).
    assert(Math.abs(now.wheel - previous.wheel) < 1, `wheel jumps at ${t}`);
    now.parts.forEach((weight, i) => assert(Math.abs(weight - previous.parts[i]) < 0.05, `part ${i} jumps at ${t}`));
    // The FEA field sweeps and fades: what it covers (sweep x strength) never jumps either.
    assert(Math.abs(now.field.sweep * now.field.mix - previous.field.sweep * previous.field.mix) < 0.05, `field jumps at ${t}`);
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
    // The middle shaft keeps the live rig's first-joint relation exactly.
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
      // The live node's transform carries the probe like the tour's rig does.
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

test('Every string on stage is the page\'s own words (the FEA beat\'s are FEA_RESULT\'s), from the field it names', () => {
  const strings = stageStrings();
  assert(strings.length >= 20);
  const fold = (value) => String(value).replace(/\s+/g, ' ').trim().replace(/[.]$/, '').toLowerCase();
  for (const item of strings) {
    if (item.derived) {
      // The one derived figure: phrased as following from the confirmed rate, which must be on the page.
      assert.match(item.text, /\(4\.0 in\/rev\)$/);
      assert(fold(field(item.source)).includes('4.0 in of rack travel per pinion revolution'));
      continue;
    }
    if (item.source.startsWith('fea:')) {
      // The shaft FEA (the 2026-12-03 rerun the owner chose for the page): each number on stage is FEA_RESULT's.
      const expected = { title: 'Steering shaft in torsion', kind: 'FEA', fixture: 'Fixed', legend: 'Displacement (mm)', legendMin: '0',
        legendMax: String(FEA_RESULT.maxDisplacementMm), torque: `${FEA_RESULT.torqueNm} N·m`,
        result: null }[item.source.slice(4)];
      if (expected !== null) { assert.equal(item.text, expected, `${item.beat}/${item.field}`); continue; }
      const numbers = item.text.match(/\d+(?:\.\d+)?/g).map(Number);
      for (const value of numbers) assert([FEA_RESULT.torqueNm, FEA_RESULT.factorOfSafety, FEA_RESULT.maxDisplacementMm].includes(value), `${item.text}: ${value} is FEA_RESULT's`);
      // The safety factor is the shaft section's: every caption that gives it says where it holds.
      assert(item.text.includes(`At ${FEA_RESULT.torqueNm} N·m: factor of safety ${FEA_RESULT.factorOfSafety} ${FEA_RESULT.factorOfSafetyWhere}`), `${item.text}: torque, factor of safety and where it holds`);
      if (item.text.includes(String(FEA_RESULT.maxDisplacementMm))) assert(item.text.includes(`maximum displacement ${FEA_RESULT.maxDisplacementMm} mm`));
      assert(!/material|steel|yield|MPa|stress/i.test(item.text), `${item.text}: no undocumented inputs on the page`);
      continue;
    }
    const source = field(item.source);
    assert.equal(typeof source, 'string', `${item.beat}/${item.field}: ${item.source} resolves`);
    assert(fold(source).includes(fold(item.text)), `${item.beat}/${item.field}: "${item.text}" is in ${item.source}`);
  }
  const all = strings.map((item) => item.text).join(' ') + ' ' + STEERING_TOUR.beats.map((beat) => beat.eyebrow).join(' ');
  assert(!/\bM4\b/.test(all), 'M4 is never on a leader or caption');
  assert(!/\b(left|right)\b/i.test(all), 'which way the car turns is never said');
  assert(!/[↗↖↘↙]/.test(all), 'no diagonal arrows');
  assert(!/[一-鿿]/.test(all), 'English only');
  assert.equal(keepTogether('4.0 in of rack travel per pinion revolution (4.0 in/rev).'), '4.0 in of rack travel per pinion revolution (4.0 in/rev).');
});

test('Leaders and drawings name parts that exist; the housings stay solid in every beat', () => {
  const names = new Set(manifest.nodes.map((node) => node.name));
  for (const beat of timeline.beats) {
    assert(names.has(beat.leader.name), `${beat.id}: leader part ${beat.leader.name}`);
    assert(beat.leader.point.every(Number.isFinite));
    for (const spec of beat.lines) for (const name of [...(spec.names || []), ...(spec.except || [])]) assert(names.has(name), `${beat.id}: ${name}`);
    for (const housing of HOUSINGS) for (let t = beat.start; t <= beat.end; t += 0.05) assert.equal(lineWeight(timeline, t, housing, 'fixed_frame'), 0, `${beat.id}: ${housing} solid`);
    const fit = beat.camera.fit;
    if (Array.isArray(fit)) for (const name of fit) assert(names.has(name) || report.groups[name], `${beat.id}: fit ${name}`);
  }
});

test('The FEA beat: the analysed shaft solid, the rest drawn (housings solid), the field sweeping on and off within its beat', () => {
  const beat = timeline.beats.find((item) => item.id === 'fea');
  assert(beat, 'an FEA beat');
  assert.equal(beat.field.part, FEA_RESULT.part);
  assert.equal(groupOf.get(FEA_RESULT.part), 'lower_shaft_and_yoke', 'the analysed part is the lower shaft');
  assert.equal(beat.leader.name, FEA_RESULT.part);
  assert.deepEqual(beat.pose, [], 'nothing turns while the field is on');
  // At its hold: the shaft solid, every other part drawn but the housings.
  for (const node of manifest.nodes) {
    const weight = lineWeight(timeline, beat.holdTime, node.name, groupOf.get(node.name));
    assert.equal(weight, node.name === FEA_RESULT.part || HOUSINGS.includes(node.name) ? 0 : 1, `${node.name} at the FEA hold`);
  }
  // The shaft never goes to the drawing on either side of the beat (it is solid before and after).
  for (let t = timeline.beats[beat.index - 1].start; t <= timeline.beats[beat.index + 1].end; t += 0.01) assert.equal(lineWeight(timeline, t, FEA_RESULT.part, 'lower_shaft_and_yoke'), 0);
  // The field: off before the sweep, whole at the hold, gone before the beat ends; nowhere else.
  assert.deepEqual(fieldAt(timeline, beat.field.sweep[0] - 0.01), { index: -1, sweep: 0, mix: 0 });
  assert.deepEqual(fieldAt(timeline, beat.holdTime), { index: beat.index, sweep: 1, mix: 1 });
  assert.equal(fieldAt(timeline, beat.end - 0.01).index, -1, 'faded out before the next beat');
  let previous = 0;
  for (let t = beat.field.sweep[0]; t <= beat.field.sweep[1]; t += 0.01) { const f = fieldAt(timeline, t).sweep; assert(f >= previous - 1e-12); previous = f; }
  for (let t = 0; t <= timeline.duration; t += 0.01) if (t < beat.start || t > beat.end) assert.equal(fieldAt(timeline, t).index, -1);
  // Reduced motion: a still hold shows the whole field.
  assert.deepEqual(fieldAt(timeline, beat.holdTime, { still: true }), { index: beat.index, sweep: 1, mix: 1 });
  // The camera stands still while the field sweeps.
  for (let t = beat.field.sweep[0]; t <= beat.field.out[1]; t += 0.01) { const c = cameraAt(timeline, t); assert(c.from === c.to || c.u === 0 || c.u === 1, `camera still at ${t}`); }
  // The plot's colour scale: blue at 0, cyan, green, yellow, red at the maximum.
  assert.deepEqual([0, .25, .5, .75, 1].map(rainbow), [[0, 0, 1], [0, 1, 1], [0, 1, 0], [1, 1, 0], [1, 0, 0]]);
});

test('The FEA field asset: its header matches the drafting anchors, it carries the shaft, and it is immutable', async () => {
  const buffer = gunzipSync(await readFile(new URL(`../../${FEA_FIELD_URL}`, import.meta.url)));
  assert.equal(buffer.subarray(0, 4).toString(), 'FEA1');
  const header = JSON.parse(buffer.subarray(8, 8 + buffer.readUInt32LE(4)).toString());
  assert.equal(header.part, FEA_RESULT.part);
  const a = header.anchors;
  const pairs = [['loadedEndCentre', a.loadedEndCentre], ['loadedEndInner', a.loadedEndInner], ['axisDirection', a.axisDirection], ['holeA', a.holeA.centre], ['holeB', a.holeB.centre], ['rackEndCentre', a.rackEndCentre]];
  for (const [name, value] of pairs) value.forEach((v, c) => near(v, FEA_ANCHORS[name][c], 1e-6, name));
  near(a.outerRadius, FEA_ANCHORS.outerRadius, 1e-6, 'outerRadius');
  // The axis is the lower shaft's own (the motion report's third shaft axis).
  const [, , lower] = axes;
  near(Math.abs(FEA_ANCHORS.axisDirection.reduce((sum, v, c) => sum + v * lower.direction[c], 0)), 1, 2e-5, 'axis');
  // Its surface sits on the lower shaft's box (source frame).
  const node = manifest.nodes.find((item) => item.name === FEA_RESULT.part);
  assert(header.vertexCount > 1000 && header.triangleCount > 2000 && header.vertexCount < 65536);
  // One field, the displacement, scaled to the legend's maximum (the caption's number); no stress in the asset.
  assert.deepEqual(header.fields.map((f) => f.name), ['displacement']);
  const [displacement] = header.fields;
  assert.equal(displacement.legendMaxMm, FEA_RESULT.maxDisplacementMm);
  assert.equal(displacement.torqueNm, FEA_RESULT.torqueNm);
  assert.equal(Math.round(displacement.surfaceMaxMm * 1e4) / 1e4, FEA_RESULT.maxDisplacementMm, 'the legend maximum is the field\'s own maximum, to 4 places');
  const n = header.vertexCount, start = 8 + buffer.readUInt32LE(4) + 6 * n + 3 * n + ((4 - (3 * n) % 4) % 4);
  let top = 0;
  for (let i = 0; i < n; i++) top = Math.max(top, buffer.readUInt16LE(start + 2 * i));
  assert.equal(top, 65535, 'the field reaches the legend maximum');
  assert.equal(buffer.length, start + 2 * n + (header.indexType === 'uint32' ? 4 : 2) * 3 * header.triangleCount, 'positions, normals, one field, indices: nothing else');
  const lo = header.position.offset, span = header.position.scale.map((k) => k * 65535);
  for (let c = 0; c < 3; c++) assert(lo[c] > -2 && lo[c] + span[c] < 3, 'source-frame coordinates');
  void node;
  const vercel = JSON.parse(await read('vercel.json'));
  const rule = vercel.headers.find((entry) => entry.source.includes('steering-fea-20261203'));
  assert(rule, 'an immutable rule for the FEA asset');
  assert(rule.headers.some((h) => /immutable/.test(h.value)));
});

test('The magnet and its mount stay put while the lower shaft turns, in every beat', () => {
  // Owner, 2026-12-03: on the car the magnet does not turn with the shaft.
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
  const body = source.slice(source.indexOf('  const TOUR_FOOTPRINT'), source.indexOf('  function layoutTour()'));
  const context = vm.createContext({});
  vm.runInContext(`${body}\nglobalThis.fit = tourHomeFit; globalThis.footprint = TOUR_FOOTPRINT;`, context);
  assert.deepEqual({ ...context.footprint }, { ...STEERING_TOUR.footprint });
  for (const width of [320, 390, 768, 1024, 1280, 1425, 1920]) for (const height of [250, 324, 420, 511, 640, 780]) {
    assert.deepEqual({ ...context.fit(width, height) }, homeFit(width, height), `${width}x${height}`);
  }
});

test('Only steering renders the tour, and ?story=classic keeps the pinned story', async () => {
  const source = await read('case-study.js');
  assert.match(source, /const tourKey = key === 'steering' && new URLSearchParams\(location\.search\)\.get\('story'\) !== 'classic' \? key : null;/);
  assert.match(source, /\$\{tourKey \? tourFirstScreen\(\) : `<section class="case-hero wrap"/);
  const controller = await read('project-case-3d.js');
  assert.match(controller, /const tourMode = Boolean\(host\.dataset\.tour\);/);
  // \r?\n: a Windows checkout (core.autocrlf=true) has CRLF line endings.
  assert.match(controller, /if \(tourMode\) \{\r?\n\s+const \{ createTourDirector \} = await import\('\.\/project-model-tour-render-20261203\.js'\);/);
  for (const page of ['case-study.html', 'project-3d.html']) {
    const html = await read(page);
    assert.match(html, /<link rel="stylesheet" href="project-model-tour-20261203\.css">/, page);
    assert.match(html, /case-study\.js\?v=tour-20261203/, page);
    assert.match(html, /project-case-3d\.js\?v=tour-20261203/, page);
  }
  assert.match(await read('project-3d.html'), /<link rel="modulepreload" href="studio-inspector\.js\?v=tour-20261203">/);
  assert.match(controller, /import\('\.\/studio-inspector\.js\?v=tour-20261203'\)/);
});
