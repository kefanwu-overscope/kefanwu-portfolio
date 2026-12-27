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

test('Steering: the shaft alone on the stage in the two FEA beats, the screws beat (with the pinion) and the fatigue beat: the rest slides off along it, is hidden out there, and comes back the same way', () => {
  const timeline = buildTimeline(STEERING_TOUR), of = (id) => timeline.beats.find((beat) => beat.id === id);
  const ripple = of('ripple'), fea = of('fea'), stress = of('stress'), shear = of('shear'), fatigue = of('fatigue'), hardware = of('hardware');
  assert.deepEqual([stress.index, shear.index, fatigue.index, hardware.index], [1, 2, 3, 4].map((k) => fea.index + k));
  const offset = (name, t) => Math.hypot(...(explodeOffset(explodeAt(timeline, t), name, null) || [0])) / 0.006125;
  assert.ok(steeringNames.has(FEA_RESULT.part));
  // What the ripple beat shows above the shaft slides off as that beat ends, and is out (then hidden) before the camera has
  // closed in and the sweep starts; the rack and the bearing left in the bends beat and stay hidden. Between them the two
  // lists are every part but the shaft.
  const [held, out] = fea.clear, listed = new Set([...held.parts, ...out.parts]);
  assert.deepEqual([...listed].sort(), [...steeringNames].filter((name) => name !== FEA_RESULT.part).sort());
  assert.deepEqual(held.out, [-1, 0]); assert.equal(held.in, undefined); assert.equal(out.in, undefined);
  assert.deepEqual([...ripple.clear[0].parts].sort(), [...held.parts].sort()); assert.deepEqual(ripple.clear[0].out, [-1, 0]);
  assert.ok(fea.start + out.out[1] <= Math.min(fea.travel[1], fea.field.sweep[0]));
  for (const beat of [stress, fatigue]) assert.deepEqual(beat.clear[0], { except: [FEA_RESULT.part], out: [-1, 0] }, `${beat.id}: gone throughout`);
  for (const name of steeringNames) {
    const times = held.parts.includes(name) ? [hardware.start + 0.05] : [fea.start + out.out[0], hardware.start + 0.05];
    for (const t of name === FEA_RESULT.part ? [fea.start, fea.holdTime, stress.holdTime, fatigue.holdTime, hardware.start + 0.05, hardware.holdTime] : times) {
      if (name === FEA_RESULT.part) assert.equal(offset(name, t), 0, 'the shaft never leaves'); else assert.ok(offset(name, t) >= 399, `${name} is ${offset(name, t).toFixed(0)} mm out at ${t.toFixed(2)} s`);
    }
    if (!held.parts.includes(name)) assert.equal(offset(name, ripple.holdTime), 0, `${name} is in its place while the ripple is read`);
    assert.ok(offset(name, hardware.caption[0]) < 10, `${name} is all but back when the words come`); assert.equal(offset(name, hardware.leaderIn), 0, `${name} is back in its place as the leader comes`);
  }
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
