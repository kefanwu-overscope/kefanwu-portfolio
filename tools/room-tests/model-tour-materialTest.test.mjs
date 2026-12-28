// The material tests' model tour in Node, without a browser: its timeline, exact seeking, its words against the page's data, the specimens' shapes and the
// curves from one travel, and what must not be said. In Chrome: tools/hero-tests/model-tour-materialTest.test.cjs.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import { TOUR_MODULES, beatIndexAt, buildTimeline, cameraAt, captionAt, channelAt, stageStrings, tourConflicts } from '../../project-model-tour-20261221.js';
import { TOUR } from '../../project-model-tour-materialTest-20261227.js';
import { ASSETS, RESTING, RIG, reading, travelOf } from '../../project-model-tour-materialTest-rig-20261227.js';
import { FITS, MEANS, POLAR, SOFTEST, curveOf, members, modulusAt, testRoom } from '../../project-model-tour-materialTest-chart-20261227.js';
import { RODS, SPECIMENS } from '../../project-model-tour-materialTest-data-20261227.js';
import { filmAt, neckAt, rodAt, rodPoint } from '../../project-model-tour-materialTest-shapes-20261227.js';
import { sweep } from '../model-tour/material-tour/clearance.mjs';

const root = new URL('../../', import.meta.url), read = (name) => readFileSync(new URL(name, root), 'utf8'), timeline = buildTimeline(TOUR);
const data = vm.createContext({ window: {} }); for (const name of ['project-data.js', 'case-study-data.js', 'case-study-supplements.js']) vm.runInContext(read(name), data, { filename: name });
const roots = { caseStudyData: data.window.caseStudyData, projectData: data.window.projectData, caseStudySupplements: data.window.caseStudySupplements };
const field = (path) => path.replace(/\[(\d+)\]/g, '.$1').split('.').reduce((value, key, i) => (i ? value?.[key] : roots[key]), null);
const channelsAt = (t) => Object.fromEntries(RIG.channels.map((name) => [name, channelAt(timeline, t, name)])), beatOf = (id) => timeline.beats.find((beat) => beat.id === id);

test('Two chapters, 75 to 100.5 seconds; every caption stands long enough; nothing in conflict', () => {
  assert.equal(TOUR_MODULES.materialTest, './project-model-tour-materialTest-20261227.js');
  assert.deepEqual(timeline.chapters.map(({ label, count }) => [label, count]), [['Tension', 8], ['Bending', 4]]);
  assert(timeline.duration >= 75 && timeline.duration <= 100.5 + 1e-9, `${timeline.duration} s`);
  for (const beat of timeline.beats) { const [a, b] = beat.caption, words = `${beat.title.text} ${beat.line.text}`.split(/\s+/).length; assert(b - a >= Math.max(4.3, 0.18 * words) - 1e-9, `${beat.id}: ${(b - a).toFixed(2)} s for ${words} words`); assert(beat.holdTime > a + 0.6 && beat.holdTime < b - 0.2, beat.id); }
  assert.deepEqual(tourConflicts(timeline), []);
});
test('Bamboo is a closed outward skin up to the load drop; only the lower fibres open first', () => {
  const rig = RIG.prepare({ project: 'materialTest', source: { gaugeMm: 100 }, nodes: [] });
  const rods = RIG.procedural.filter(p => p.name.startsWith('mt-rod-'));
  const sample = t => {
    const pose = RIG.pose(rig, { channels: channelsAt(t) });
    return rods.filter(p => RIG.transform(rig, pose, p).visible).map(p => {
      const xyz = p.positions(pose, new Float32Array(p.vertices * 3)), faces = p.index();
      const points = Array.from({ length: p.vertices }, (_, i) => [...xyz.subarray(3 * i, 3 * i + 3)]);
      const edges = new Map();
      let volume = 0;
      for (let i = 0; i < faces.length; i += 3) {
        const [a,b,c] = [points[faces[i]], points[faces[i+1]], points[faces[i+2]]];
        volume += a[0]*(b[1]*c[2]-b[2]*c[1]) + a[1]*(b[2]*c[0]-b[0]*c[2]) + a[2]*(b[0]*c[1]-b[1]*c[0]);
        for (const [u,v] of [[a,b],[b,c],[c,a]]) {
          const edge = u + ':' + v;
          assert(!edges.has(edge), 'no duplicate directed edge');
          edges.set(edge, v + ':' + u);
        }
      }
      assert(volume > 0 && [...edges.values()].every(e => edges.has(e)), p.name);
      return xyz;
    });
  };
  const whole = sample(beatOf('failure').start + 2.25);
  assert.equal(whole.length, 1);
  assert.equal(sample(beatOf('failure').start + 3.25).length, 2);
  const shape = rodAt(4.9);
  assert(rodPoint(shape, 0, -2.965, 0, 1)[0] > 0);
  assert.equal(rodPoint(shape, 0, 2.965, 0, 1)[0], 0);
  assert.deepEqual(sample(beatOf('failure').start + 2.25), whole);
});
test('The page registers the same tour, with its covers, its drawing and the older model for the pinned story', () => {
  const renderer = read('case-study.js'), entry = Function(`return ${/materialTest: (\{ id: .*\}),?\r?\n/.exec(renderer)[1]}`)();
  assert.equal(entry.id, TOUR.id); assert.equal(entry.steps, TOUR.beats.length); assert.deepEqual(entry.footprint, { ...TOUR.footprint }); assert.deepEqual(entry.chapters, timeline.chapters.map(({ label, count }) => [label, count]));
  const covers = /TOUR_COVERS = \{[^}]*materialTest: '([^']+)'/.exec(renderer)[1]; for (const width of [480, 960, 1200, 1800]) assert(existsSync(new URL(`${covers}materialTest-wide-${width}.webp`, root)));
  assert.match(read('project-case-3d.js'), /materialTest: 'assets\/studio-motion\/materialTest\/manifest\.c781882d09d49302\.json'/);
  for (const { file } of Object.values(ASSETS.files)) assert(existsSync(new URL(ASSETS.base + file, root)), file);
});
test('Every word on stage is the page\'s own', () => {
  const fold = (value) => String(value).replace(/\s+/g, ' ').trim().replace(/[.]$/, '').toLowerCase();
  for (const beat of timeline.beats) for (const { field: name, text, source } of stageStrings({ ...TOUR, beats: [beat] })) { if (!source) continue; const own = field(source); assert(own && fold(own).includes(fold(text)), `${beat.id} ${name}: "${text}" is not in ${source}`); }
  const all = JSON.stringify(stageStrings(TOUR)) + read('project-model-tour-materialTest-chart-20261227.js'); assert.doesNotMatch(all, /GPa|2519|3345/); assert.doesNotMatch(all, /[\u3400-\u9fff]/);
});
test('The first and the last picture are the model at rest; a time gives one picture from either side; no jump where a specimen is seen', () => {
  for (const t of [0, timeline.duration]) { const c = channelsAt(t); for (const name of ['lift', 'film', 'rod', 'sheet', 'table', 'caliper', 'tools', 'body', 'named', 'strip', 'there', 'cover', 'machine']) assert.equal(c[name], RESTING[name], `${name} at ${t}`); assert.equal(captionAt(timeline, t).index, -1); }
  const shot = (t) => JSON.stringify([channelsAt(t), cameraAt(timeline, t), beatIndexAt(timeline, t)]), times = Array.from({ length: 200 }, (unused, i) => i / 199 * timeline.duration), forward = times.map(shot); assert.deepEqual([...times].reverse().map(shot).reverse(), forward);
  // (while a specimen is whole in the picture the crosshead only goes one way: nothing springs back)
  let was = null; for (let t = 0; t <= timeline.duration; t += 1 / 60) { const c = channelsAt(t), key = `${c.strip} ${c.film} ${c.rod}`, seen = c.there > 0.02 && (c.strip || c.film || c.rod) && t < beatOf('inputs').start; if (seen && was?.key === key && was.beat === beatIndexAt(timeline, t)) assert((c.rod ? was.lift - c.lift : c.lift - was.lift) >= -1e-9, `a specimen goes back at ${t.toFixed(2)}`); was = seen ? { key, lift: c.lift, beat: beatIndexAt(timeline, t) } : null; }
});
test('A strip\'s stretch and its curve are one travel, whole at 20 mm; the film\'s length is the crosshead\'s, and it necks after its curve bends over', () => {
  assert.equal(channelAt(timeline, beatOf('md').end - 0.01, 'lift'), 20);
  for (const name of ['MD-1', 'TD-1', '45-1']) assert(Math.abs(curveOf(name).at(-1)[0] - 2000 / SPECIMENS[name].gauge) < 0.2, name);
  for (const x of [0, 6, 12, 20, 45, 120, 200]) { const rows = filmAt(x); assert(Math.abs(rows.at(-1)[0] - 100 - x) < 1e-6); assert(rows.every(([y], i) => !i || y > rows[i - 1][0])); assert(rows.every(([, w]) => w > 0.5 && w <= 1)); }
  assert.equal(neckAt(12).share, 0); assert(neckAt(20).neck > 1.4); let last = 0; for (let x = 12; x <= 200; x++) { const { share } = neckAt(x); assert(share >= last - 1e-9); last = share; }
  assert.deepEqual(['MD', 'TD', '45', 'LDPE'].map((group) => members(group).length), [7, 7, 8, 8]); assert.equal(Object.keys(RODS).length, 11);
});
test('The rod lies on its rollers all the way, opens only after its peak and never closes', () => {
  let crack = 0; for (let x = 0; x <= 18.9; x += 0.1) { const shape = rodAt(x); assert(shape.crack >= crack - 1e-9); crack = shape.crack; const [, top] = rodPoint(shape, 0, 2.965, 0, 1); assert(Math.abs(top - (2.965 - x)) < 0.45, `under the nose at ${x.toFixed(1)}: ${top.toFixed(2)}`); }
  assert.equal(rodAt(3).crack, 0); assert(crack > 0.9); assert.equal(travelOf({ lift: 0 }), 0);
});
test('The charts state the page\'s numbers: the fits\' slopes, the relation through the three means, its least value near 46 degrees; the caliper reads the record', () => {
  for (const [group, modulus] of [['MD', 76.30], ['TD', 69.89], ['45', 41.78], ['LDPE', 100.96]]) assert(Math.abs(FITS[group].slope * 100 - modulus) < 1e-9);
  assert(Math.abs(modulusAt(0) - MEANS.md) < 1e-9 && Math.abs(modulusAt(45) - MEANS.bias) < 1e-9 && Math.abs(modulusAt(90) - MEANS.td) < 1e-9); assert.equal(Math.round(SOFTEST), 46);
  // (the owner's polar figure: a whole turn, their rings and their marks; the strip's angle is the curve's)
  assert.deepEqual([POLAR.rings, POLAR.marks], [[20, 40, 60, 80], [0, 45, 90, 180, 225, 270]]); for (const d of [0, 45, 90]) assert(Math.abs(modulusAt(d) - modulusAt(d + 180)) < 1e-9); assert.equal(channelAt(timeline, beatOf('angle').holdTime, 'angle'), 360);
  assert.equal(reading(channelAt(timeline, beatOf('gauge').start + 4.5, 'gap')), '100.02');
  const zone = { x: 20, y: 0, width: 350, height: 400, gutter: 20, gap: 20 }; assert.equal(testRoom({ camera: {} }, { zone, width: 390, height: 500 }), null); const room = testRoom({ camera: { panel: 'tests' } }, { zone, width: 390, height: 500 }); assert(room.rest.height + room.panel.h <= 400);
});
test('Nothing runs into anything else, ten times a second', () => { assert.deepEqual(sweep({ step: 0.1, only: [] }).found, []); });
