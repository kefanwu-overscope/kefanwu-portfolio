// The model tours' FEA fields, in Node (fix2/c, 2026-12-06): the parts steering's FEA beats take off the stage
// (FEA_CLEAR: never the analysed shaft; since 2026-12-15 (T3) one housing, the one seen through the shaft's upper
// cross hole, and the parts left floating; out as the displacement beat's camera lands, back as the
// stress beat's field fades, so every other beat is untouched; since the fatigue estimate of 2026-12-15 they stay off
// the stage through the fatigue beat after the stress, which brings every part back before it ends), the depth lift of each field (positive, under a
// millimetre), the renderer drawing a field's legend and drafting only with the field, narrow stages' legend band,
// and the vine's narrow caption keeping its qualifier. The Chrome side is tools/hero-tests/tour-fea.test.cjs.
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { buildTimeline, beatIndexAt } from '../../project-model-tour-20261218.js';
import { STEERING_TOUR, FEA_CLEAR, FEA_KEEPS, FEA_RESULT, HOUSINGS } from '../../project-model-tour-steering-20261218.js';
import { TOUR as VINE_TOUR, FEA as VINE_FEA } from '../../project-model-tour-vineRobot-20261218.js';

const read = (name) => readFile(new URL(`../../${name}`, import.meta.url), 'utf8');
const catalog = JSON.parse(await read('assets/studio-motion/index.json'));
const steeringNames = new Set(JSON.parse(await read(`assets/studio-motion/${catalog.projects.steering.manifest}`)).nodes.map((node) => node.name));

test('Steering: the parts in front of the shaft leave only for the two FEA beats and the fatigue beat, never the shaft, and of the housings only the one in its cross hole', () => {
  assert.ok(FEA_CLEAR.length >= 5 && new Set(FEA_CLEAR).size === FEA_CLEAR.length);
  for (const name of FEA_CLEAR) assert.ok(steeringNames.has(name), `${name} is a part of the model`);
  assert.ok(!FEA_CLEAR.includes(FEA_RESULT.part), 'the analysed shaft stays');
  // 2026-12-15 (T3): the housing seen through the upper cross hole (the grey dot) leaves with them; the other two stay.
  assert.deepEqual(HOUSINGS.filter((name) => FEA_CLEAR.includes(name)), ['mat_steel_part_20']);
  assert.deepEqual([...FEA_KEEPS], ['mat_steel_part_21', 'mat_steel_part_22']);
  for (const name of ['mat_steel_part_5', 'mat_steel_part_12', 'mat_steel_part_19']) assert.ok(FEA_CLEAR.includes(name), `${name}: no floating yoke or support arm`);
  const timeline = buildTimeline(STEERING_TOUR);
  const cleared = timeline.beats.filter((beat) => beat.field?.clear);
  assert.deepEqual(cleared.map((beat) => beat.id), ['fea', 'stress']);
  const [fea, stress] = cleared;
  assert.equal(fea.field.clear.parts, FEA_CLEAR); assert.equal(stress.field.clear.parts, FEA_CLEAR);
  // Out while the displacement beat's camera travels (before the sweep starts); off through the stress beat and the
  // fatigue beat (2026-12-15), back at the fatigue beat's end.
  const [a, b] = fea.field.clear.out;
  assert.ok(a >= 0 && b <= fea.travel[1] - fea.start + 1e-9 && b <= fea.field.sweep[0] - fea.start, `out over ${a}-${b} s`);
  assert.equal(fea.field.clear.in, undefined);
  assert.equal(stress.field.clear.out, undefined);
  assert.equal(stress.field.clear.in, undefined);
  const fatigue = timeline.beats[stress.index + 1];
  assert.equal(fatigue.id, 'fatigue');
  const back = fatigue.clear.find((spec) => spec.parts === FEA_CLEAR);
  assert.ok(back && back.out === undefined && back.in[0] > fatigue.screwField.out[1] - fatigue.start && back.in[1] < fatigue.duration, 'back after the screws\' field has gone, before the fatigue beat ends');
  for (const spec of fatigue.clear) assert.ok(spec.in && spec.in[1] < fatigue.duration, 'every part is back before the fatigue beat ends');
  // Lift: positive and under a millimetre (0.006125 source units per mm).
  assert.ok(STEERING_TOUR.field.lift > 0 && STEERING_TOUR.field.lift < 0.006125, `${STEERING_TOUR.field.lift}`);
  assert.equal(beatIndexAt(timeline, stress.end + 0.01), stress.index + 1);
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
  const render = await read('project-model-tour-render-20261218.js');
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
