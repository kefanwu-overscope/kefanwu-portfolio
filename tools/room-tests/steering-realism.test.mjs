// realism-20270118: the steering model before the printed lower cage (steering-cage.test.mjs has the live one): the package before it (steering-assembly-20261223) with the wheel's two grips and their screws, the twill's
// coordinates on the plate, the black quick release, the steels without their blue and the middle shaft's two finished welds. Every published part keeps its
// shape, its place and its motion.
import assert from 'node:assert/strict';
import test from 'node:test';
import { isDeepStrictEqual } from 'node:util';
import { build, BASE, STEELS } from '../steering-realism-20270118/build.mjs';
import { CURRENT, decode, mesh, readPackage } from '../steering-assembly-20261223/check.mjs';
import { TOUR_STEEL } from '../../project-model-tour-steering-20261221.js';

const entry = { manifest: 'steering-realism-20270118/manifest.f74fe26697f0b007.json', sha256: 'f74fe26697f0b007b4d0ea74ee514fc126244e3734f1fd90ba0d8daaa59b2297' };
const before = readPackage(BASE), now = readPackage(entry.manifest), A = before.manifest, B = now.manifest, NEW = ['wheel_grips', 'wheel_grip_screws', 'middle_shaft_welds'];
const node = (name) => B.nodes.find((n) => n.name === name), slotsOf = (name) => node(name).materialIndices.map((i) => B.materials[i]);

test('The package is what the tool builds, from the package before it', () => {
  assert.equal(BASE, CURRENT.manifest); const made = build(); assert.deepEqual(made.entry, { manifest: entry.manifest, sha256: entry.sha256 }); assert.equal(now.sha256, entry.sha256);
  assert(made.grew < 110000, `${made.grew} bytes more`);
});
test('Every published part keeps its shape, place and motion; three parts are new', () => {
  assert.deepEqual(B.nodes.slice(A.nodes.length).map((n) => n.name), NEW);
  A.nodes.forEach((was, i) => { const is = B.nodes[i];
    assert.equal(is.name, was.name); for (const key of ['group', 'transform', 'tracks', 'initialTracks', 'visible']) assert.deepEqual(is[key], was[key], `${was.name}: ${key}`);
    for (const key of ['position', 'normal']) assert(isDeepStrictEqual(decode(now, is.geometry[key]), decode(before, was.geometry[key])), `${was.name}: ${key}`);
    const triangles = (pack, n) => { const d = [...decode(pack, n.geometry.index)], out = []; for (let k = 0; k < d.length; k += 3) out.push(d.slice(k, k + 3).join()); return out.sort(); };
    assert(isDeepStrictEqual(triangles(now, is), triangles(before, was)), `${was.name}: its triangles`); });
  for (const key of ['motion', 'initialMotion']) assert.equal(B.buffers[key].sha256, A.buffers[key].sha256);
  for (const key of Object.keys(A)) if (!['nodes', 'materials', 'buffers', 'source'].includes(key)) assert.deepEqual(B[key], A[key], key);
});
test('The grips and the welds look outward, stand no more than 8 mm outside the published bounds, and the grips turn with the wheel, the welds with the middle shaft', () => {
  for (const name of ['wheel_grips', 'wheel_grip_screws']) { assert.equal(node(name).group, node('mat_printed_part_10').group); assert.deepEqual(node(name).tracks, node('mat_printed_part_10').tracks); }
  assert.equal(node('middle_shaft_welds').group, node('mat_steel_part_12').group);
  for (const name of NEW) { const p = decode(now, node(name).geometry.position); for (let i = 0; i < p.length; i++) assert(p[i] >= A.bounds.initial.min[i % 3] - 0.049 && p[i] <= A.bounds.initial.max[i % 3] + 0.049, name); }
  assert(node('wheel_grips').geometry.index.count / 3 < 8000);
  // every face looks the way its corners' normals do (the grips and the heads stand open where they lie on the plate)
  for (const name of NEW) { const { position: p, normal: n, index } = mesh(now, node(name)); for (let i = 0; i < index.length; i += 3) { const [a, b, c] = [0, 1, 2].map((k) => index[i + k]), e = (q, k) => p[3 * q + k] - p[3 * a + k];
    const face = [e(b, 1) * e(c, 2) - e(b, 2) * e(c, 1), e(b, 2) * e(c, 0) - e(b, 0) * e(c, 2), e(b, 0) * e(c, 1) - e(b, 1) * e(c, 0)], area = Math.hypot(...face); if (area < 1e-7) continue;
    const d = face.reduce((s, v, k) => s + v * (n[3 * a + k] + n[3 * b + k] + n[3 * c + k]), 0) / area; assert(d > 0, `${name}: face ${i / 3} ${d}`); } }
});
test('The colours: neutral steels and black parts, a clear twill on the plate, a black quick release without any label', () => {
  for (const name of Object.keys(STEELS)) { const c = B.materials.find((m) => m.name === name).baseColor; assert(Math.max(...c.slice(0, 3)) - Math.min(...c.slice(0, 3)) < 0.002, name); }
  assert.deepEqual([...TOUR_STEEL.color], B.materials.find((m) => m.name === 'Matte machined steel').baseColor.slice(0, 3), 'the tour\'s steel is the package\'s');
  assert.equal(slotsOf('mat_printed_part_10')[0].finish.twill.tow, 2); assert(node('mat_printed_part_10').geometry.uv);
  for (const name of ['mat_steel_part_0', 'mat_steel_part_1']) { const [slot] = slotsOf(name); assert(Math.max(...slot.baseColor.slice(0, 3)) < 0.02, name); assert(!slot.map); }
});

test('the grips and their screws go wherever the wheel goes, and the finished welds wherever the middle shaft goes, over the whole tour', async () => {
  const { buildTimeline, beatIndexAt, explodeAt, explodeOffset } = await import('../../project-model-tour-20261221.js');
  const { STEERING_TOUR } = await import('../../project-model-tour-steering-20261221.js');
  const timeline = buildTimeline(STEERING_TOUR), group = new Map(Object.entries(B.source.motionReport.groups).flatMap(([id, names]) => names.map((name) => [name, id])));
  const offset = (name, t) => explodeOffset(explodeAt(timeline, t), name, group.get(name)) || [0, 0, 0];
  // how far each of the beat's `clear` entries that name the part has gone (floors and returns with it)
  const shown = (name, beat) => (beat.clear || []).filter((spec) => (spec.parts ? spec.parts.includes(name) : !spec.except.includes(name))).map(({ out, in: back, floor }) => ({ out, back, floor }));
  const end = timeline.beats.at(-1).start + timeline.beats.at(-1).duration;
  // (the welds are being made in the first of these; in the second the shaft rolls out with the beads just made)
  const making = ['made-weld-inserts', 'made-weld-mount'];
  for (const [part, carrier] of [['wheel_grips', 'mat_printed_part_10'], ['wheel_grip_screws', 'mat_printed_part_10'], ['middle_shaft_welds', 'mat_steel_part_12']]) {
    assert.equal(group.get(part), group.get(carrier), `${part} turns with ${carrier}`);
    for (const beat of timeline.beats) {
      if (part === 'middle_shaft_welds' && making.includes(beat.id)) continue;
      assert.deepEqual(shown(part, beat), shown(carrier, beat), `${beat.id}: ${part} is taken off with ${carrier}`);
    }
    for (let t = 0; t < end; t += 0.05) {
      if (part === 'middle_shaft_welds' && making.includes(timeline.beats[beatIndexAt(timeline, t)].id)) continue;
      const a = offset(part, t), b = offset(carrier, t);
      assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 1e-9, `${part} leaves ${carrier} at ${t.toFixed(2)} s`);
    }
  }
});
