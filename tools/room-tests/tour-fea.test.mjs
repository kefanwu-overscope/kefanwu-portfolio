// The model tours' FEA fields, in Node (fix2/c, 2026-12-06): what steering's FEA beats take off the stage (wow-20261221:
// everything but the analysed shaft, sliding off along the shaft and hidden once it is out there, and back the same way
// after the fatigue beat; the list of parts that used to fade is gone), the depth lift of each field (positive, under a
// millimetre), the renderer drawing a field's legend and drafting only with the field, narrow stages' legend band,
// and the vine's narrow caption keeping its qualifier. The Chrome side is tools/hero-tests/tour-fea.test.cjs.
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { buildTimeline, beatIndexAt, explodeAt, explodeOffset } from '../../project-model-tour-20261221.js';
import { STEERING_TOUR, FEA_RESULT } from '../../project-model-tour-steering-20261221.js';
import { TOUR as VINE_TOUR, FEA as VINE_FEA } from '../../project-model-tour-vineRobot-20261221.js';

const read = (name) => readFile(new URL(`../../${name}`, import.meta.url), 'utf8');
const catalog = JSON.parse(await read('assets/studio-motion/index.json'));
const steeringNames = new Set(JSON.parse(await read(`assets/studio-motion/${catalog.projects.steering.manifest}`)).nodes.map((node) => node.name));

// clear-order-20261228: the column goes in the screws' beat, before the FEA; the joints come back down the shaft for the bends beat, the wheel's end in the ripple's.
test('Steering: the rest slides off along the shaft in the screws beat and is hidden out there; the shaft alone in its FEA; the joints come back the same way', () => {
  const timeline = buildTimeline(STEERING_TOUR), of = (id) => timeline.beats.find((beat) => beat.id === id);
  const fixes = of('fixes'), fatigue = of('fatigue'), fea = of('fea'), bends = of('bends'), ripple = of('ripple');
  assert.deepEqual([fatigue.index, fea.index, bends.index, ripple.index], [1, 2, 3, 4].map((k) => fixes.index + k));
  const offset = (name, t) => Math.hypot(...(explodeOffset(explodeAt(timeline, t), name, null) || [0])) / 0.006125;
  assert.ok(steeringNames.has(FEA_RESULT.part));
  // The rack's end left before the screws beat; the column slides off up the shaft and the lower cage after it, each hidden only once it is out;
  // the pinion goes into the white. Between them the lists are every part but the shaft.
  const [held, column, cage, pinion, shaft] = fatigue.clear;
  assert.deepEqual([...new Set([held, column, cage, pinion].flatMap((entry) => entry.parts))].sort(), [...steeringNames].filter((name) => name !== FEA_RESULT.part).sort());
  assert.deepEqual(held.out, [-1, 0]); for (const entry of [held, column, cage, pinion]) assert.equal(entry.in, undefined);
  assert.deepEqual([shaft.parts, shaft.floor], [[FEA_RESULT.part], 0.3]);
  for (const entry of [column, cage]) for (const name of entry.parts) {
    assert.equal(offset(name, fatigue.start), 0, `${name} is in its place as the beat starts`);
    assert.ok(offset(name, fatigue.start + entry.out[0]) >= 399, `${name} is ${offset(name, fatigue.start + entry.out[0]).toFixed(0)} mm out as it is hidden`);
  }
  for (const entry of [column, cage, pinion]) assert.ok(fatigue.start + entry.out[1] <= fatigue.screwField.sweep[0], 'all gone before the field');
  assert.deepEqual(fea.clear, [{ except: [FEA_RESULT.part], out: [-1, 0] }], 'the shaft alone throughout');
  for (const t of [fatigue.start, fatigue.holdTime, fea.start, fea.holdTime]) assert.equal(offset(FEA_RESULT.part, t), 0, 'the shaft never leaves');
  // The bends: what it draws is the joints and their shafts, from out there, home before their angles are drawn, and the shaft on its way out.
  const hidden = new Set([...bends.clear[0].parts, FEA_RESULT.part]), joints = [...steeringNames].filter((name) => !hidden.has(name));
  assert.deepEqual(bends.clear[0].out, [-1, 0]); assert.deepEqual(bends.clear[1].parts, [FEA_RESULT.part]); assert.ok(joints.length >= 5);
  const angles = bends.start + Math.min(...bends.overlays.filter((item) => item.kind === 'angle').map((item) => item.draw[0] - (item.draw[0] > bends.start ? bends.start : 0)));
  for (const name of joints) { assert.ok(offset(name, bends.start) >= 399, `${name} starts out there`); assert.equal(offset(name, angles), 0, `${name} is home before the angles`); }
  assert.ok(offset(FEA_RESULT.part, bends.start + bends.clear[1].out[0]) >= 399, 'the shaft is out as it is hidden');
  // The ripple: the whole column home while its plots are read.
  for (const name of column.parts) assert.equal(offset(name, ripple.holdTime), 0, `${name} is in its place while the ripple is read`);
  // Lift: positive and under a millimetre (0.006125 source units per mm).
  assert.ok(STEERING_TOUR.field.lift > 0 && STEERING_TOUR.field.lift < 0.006125, `${STEERING_TOUR.field.lift}`);
  assert.equal(beatIndexAt(timeline, fea.end + 0.01), fea.index + 1);
});

test('vineRobot: the Analysis beat keeps its qualifier on narrow stages, frames its model under the legend band, puts its load label there', () => {
  const fea = VINE_TOUR.beats.find((beat) => beat.id === 'fea');
  assert.equal(fea.phoneLine.text, fea.line.text, 'the same sentence in every layout');
  assert.match(fea.phoneLine.text, /; it does not establish physical 5 psi containment\.$/);
  assert.equal(fea.camera.legendBand, true);
  assert.equal(fea.overlays.find((overlay) => overlay.kind === 'loads').phoneBand, true);
  assert.equal(fea.field.clear, undefined, 'nothing leaves the vine stage for the field');
  // Lift: positive and under a millimetre (0.00661 source units per mm).
  assert.ok(VINE_FEA.field.lift > 0 && VINE_FEA.field.lift < 0.00661, `${VINE_FEA.field.lift}`);
});

test('The renderer: the field over its own skins, lifted in depth only; drafting only with the field; the narrow legend band', async () => {
  const render = await read('project-model-tour-render-20261221.js');
  // The lift moves depth only: x and y are the unlifted clip position.
  assert.match(render, /gl_Position = vec4\(clip\.xy, lifted\.z \/ lifted\.w \* clip\.w, clip\.w\);/);
  assert.match(render, /const FIELD_DRAFTING = new Set\(\['legend', 'torque', 'fixture', 'loads', 'support'\]\);/);
  assert.match(render, /if \(beat\.field && FIELD_DRAFTING\.has\(item\.kind\) && !field\.mesh\) continue;/);
  // (2026-12-15: the fatigue beat's legend only with the screws' field)
  assert.match(render, /if \(beat\.screwField && FIELD_DRAFTING\.has\(item\.kind\) && !screws\.mesh\) continue;/);
  assert.match(render, /function buildSkins\(fieldPart\)/);
  // (2026-12-15: and the making chapter's fading procedural parts, and the fatigue beat's screw field)
  assert.match(render, /hide: \[\.\.\.\(field\.mesh \? \[field\.mesh, \.\.\.field\.skins\.map\(\(skin\) => skin\.mesh\)\] : \[\]\), \.\.\.\(screws\.mesh \? \[screws\.mesh\] : \[\]\), \.\.\.field\.fading, \.\.\.partFading\.map\(\(part\) => part\.object\),[^\]]*?\.\.\.model\.parts\.filter\(\(part\) => part\.spec\?\.instances\)\.map\(\(part\) => part\.object\), \.\.\.model\.unlined\]/, 'the fields, the skins, fading parts, instanced parts (machining-20261216: the chips) and see-through or added-light parts (the weld\'s glow, tint and light) stay out of the veil\'s G-buffer');
  assert.match(render, /else if \(spec\.legendBand && mz\.y < PHONE_LEGEND_BAND\)/);
  // 2026-12-15: legendBand 'bottom' (the fatigue beat) keeps the band, and the narrow legend, at the stage's foot.
  assert.match(render, /if \(spec\.legendBand === 'bottom'\) \{ if \(mz\.y \+ mz\.height > height - PHONE_LEGEND_BAND\)/);
  assert.match(render, /if \(foot\) legendAt = \{ x: 14, y: layout\.height - PHONE_LEGEND_BAND \+ 24 \}/);
});
