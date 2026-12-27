// The steering tour with the model's three bearings and the lower shaft's two cross screws and lock nuts (steering-assembly-20261223),
// in Node: the fifteen parts belong somewhere at every instant of all fifteen beats (each bearing in its cage or on its shaft, each
// screw and nut in the lower shaft, or clear of it beside the pinion it holds), they are seated where the steering is whole and off the
// stage where it is not, they turn with their shafts, and the screws go in only once the pinion is home in the shaft, each before its
// nut. tools/model-tour/clearance-motion.cjs --beat checks the meshes; it allows pairs that touch at rest, as a screw does the shaft
// and the pinion's shank it goes through, so their order is checked here.
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { beatIndexAt, buildTimeline, channelAt, explodeAt, explodeOffset, wheelAt } from '../../project-model-tour-20261221.js';
import { playedAt } from '../../project-model-tour-pace-20270111.js';
import { FATIGUE_PROCEDURAL, FATIGUE_SCREWS, STEERING_RIG, STEERING_TOUR } from '../../project-model-tour-steering-20261221.js';

const read = (name) => readFile(new URL(`../../${name}`, import.meta.url), 'utf8');
const catalog = JSON.parse(await read('assets/studio-motion/index.json'));
const manifest = JSON.parse(await read(`assets/studio-motion/${catalog.projects.steering.manifest}`));
const timeline = buildTimeline(STEERING_TOUR), of = (id) => timeline.beats.find((beat) => beat.id === id), MM = 0.006125;
const state = STEERING_RIG.prepare(manifest), groupOf = new Map(Object.entries(state.groups).flatMap(([group, names]) => names.map((name) => [name, group])));
const parts = manifest.nodes.map((node) => ({ name: node.name, group: groupOf.get(node.name) || 'fixed_frame', position: [0, 0, 0], quaternion: [0, 0, 0, 1] })), byName = new Map(parts.map((part) => [part.name, part]));

const BEARING = (k) => [`bearing_${k}_outer_ring`, `bearing_${k}_shields`, `bearing_${k}_inner_ring`], BEARINGS = [1, 2, 3].flatMap(BEARING);
const NUTS = ['lock_nut_upper', 'lock_nut_upper_insert', 'lock_nut_lower', 'lock_nut_lower_insert'], FASTENERS = ['cross_screw_upper', 'cross_screw_lower', ...NUTS], ADDED = [...BEARINGS, ...FASTENERS];
const SHAFT = 'mat_steel_part_11', PINION = 'mat_steel_part_20';
// What each bearing travels with: the first in the cage both upper bearings sit in, the second on the upper shaft, the third on the
// lower shaft or in its own cage (which takes it along as the shaft goes to the lathe). Its inner ring turns with the shaft.
const CARRIERS = { 1: ['mat_steel_part_15', 'mat_steel_part_13'], 2: ['mat_steel_part_13', 'mat_steel_part_15'], 3: [SHAFT, 'mat_steel_part_14'] };

const channelsAt = (t) => Object.fromEntries(STEERING_RIG.channels.map((name) => [name, channelAt(timeline, t, name)]));
const poseAt = (t) => STEERING_RIG.pose(state, { wheel: wheelAt(timeline, t), channels: channelsAt(t), t, channelsAt });
// A part's place: the rig's pose and what the explode groups add, as the renderer sets it (mm).
function placer(t) {
  const pose = poseAt(t), exploded = explodeAt(timeline, t);
  return (name) => {
    const part = byName.get(name), at = STEERING_RIG.transform(state, pose, part) || part, moved = explodeOffset(exploded, name, part.group) || [0, 0, 0];
    return { position: at.position.map((v, c) => (v + moved[c]) / MM), quaternion: at.quaternion };
  };
}
// The renderer's clearAt (project-model-tour-render-20261221.js): 1 drawn, 0 off the stage.
const ease = (u) => { const v = Math.max(0, Math.min(1, u)); return v * v * (3 - 2 * v); };
function shownAt(t) {
  const beat = timeline.beats[beatIndexAt(timeline, t)], shown = new Map(parts.map((part) => [part.name, 1])), specs = beat.clear || (beat.field?.clear ? [beat.field.clear] : null);
  if (!specs || t < beat.start || t > beat.end) return shown;
  const ramp = ([a, b]) => ease((t - beat.start - a) / (b - a)), result = new Map();
  for (const spec of specs) {
    let value = spec.out ? 1 - ramp(spec.out) : 0;
    if (spec.floor) value = Math.max(value, spec.floor);
    if (spec.in) value = Math.max(value, ramp(spec.in));
    for (const name of spec.parts || parts.filter((part) => !spec.except.includes(part.name) && !spec.except.includes(part.group)).map((part) => part.name)) result.set(name, Math.min(result.get(name) ?? 1, value));
  }
  for (const [name, value] of result) shown.set(name, value);
  return shown;
}
const apart = (a, b) => Math.hypot(...a.position.map((v, c) => v - b.position[c])), sameTurn = (a, b) => Math.abs(a.quaternion.reduce((sum, v, c) => sum + v * b.quaternion[c], 0)) > 1 - 1e-9;
// Which way each screw's own axis points, and the lower shaft's towards the rack; a screw is clear of the shaft from 31 mm out along its
// axis (its shank ends 19.95 mm past the shaft's axis, the flats are 10.05 from it).
const DOWN = [0, -0.39073, -0.92050], CLEAR = 31, screwAxis = (name) => FATIGUE_SCREWS[name.includes('upper') ? 0 : 1].axis, dot = (a, b) => a.reduce((sum, v, c) => sum + v * b[c], 0);
const seated = (place, name) => { const part = byName.get(name), home = STEERING_RIG.transform(state, poseAt(0), part) || part; return Math.hypot(...place.position.map((v, c) => v - home.position[c] / MM)) < 1e-6 && Math.abs(place.quaternion[3]) > 1 - 1e-9; };

test('The fifteen parts are the package\'s, and the views are framed without them (the camera is the published one)', () => {
  assert.equal(ADDED.length, 15); assert.ok(ADDED.every((name) => byName.has(name)));
  assert.deepEqual([...STEERING_RIG.unframed].sort(), [...ADDED].sort());
});

test('Every instant of all fifteen beats: each bearing stays with its cage or its shaft, each screw and nut with the lower shaft or beside the pinion', () => {
  assert.equal(timeline.beats.length, 15);
  const seen = new Set(), beside = new Set();
  for (let t = 0; t <= timeline.duration; t += 1 / 30) {
    const place = placer(t), shown = shownAt(t), beat = timeline.beats[beatIndexAt(timeline, t)], when = `${beat.id} ${(t - beat.start).toFixed(2)} s`;
    if (!ADDED.some((name) => shown.get(name) > 0)) continue;
    seen.add(beat.id);
    for (const k of [1, 2, 3]) for (const name of BEARING(k)) {
      if (!(shown.get(name) > 0)) continue;
      const carried = CARRIERS[k].filter((carrier) => shown.get(carrier) > 0 && apart(place(name), place(carrier)) < 0.01 && sameTurn(place(name), place(carrier)));
      assert.ok(carried.length, `${name} is on its own (${when})`);
    }
    // A screw or nut is on its own axis, on its own side, from the shaft or from the pinion: how far out, or null where it is neither.
    const from = (name, base) => { const off = place(name).position.map((v, c) => v - base[c]), along = dot(off, screwAxis(name)) * (name.startsWith('cross_screw') ? -1 : 1); return along > -0.01 && Math.abs(Math.hypot(...off) - Math.abs(along)) < 0.01 ? along : null; };
    const shaft = place(SHAFT).position, pinion = place(PINION).position;
    for (const name of FASTENERS) {
      const opacity = shown.get(name);
      // (switched on and off only out there: as the finale begins, 1.1 m away, and at the end of the FEA beat's slide, 480 mm down)
      assert.ok(opacity === 0 || opacity === 1 || beat.id === 'validation' && t < beat.start + 0.05 || beat.id === 'fea' && t > beat.start + playedAt(beat, 1.45)
        // (steering-mk7-20270110: and with the whole of Mk.8 while the Mk.7 steering has the free-play beat's picture)
        || beat.id === 'freeplay' && (t < beat.start + playedAt(beat, 0.42) + 1e-9 || t > beat.start + playedAt(beat, 3.7) - 1e-9 && t < beat.start + playedAt(beat, 4.1) + 1e-9), `${name} fades in the picture (${when})`);
      if (!(opacity > 0)) continue;
      // in the shaft or just beside it; or beside the pinion, going where it goes; or (the FEA beat, the rack long gone) beside the others
      // that slide off that end of the shaft
      const slid = beat.id === 'fea' ? dot(place(name).position.map((v, c) => v - shaft[c]), DOWN) : 0, stand = name.startsWith('cross_screw') ? 44 : 30;
      const out = (shown.get(SHAFT) > 0 ? from(name, shaft.map((v, c) => v + slid * DOWN[c])) : null) ?? (shown.get(PINION) > 0 ? from(name, pinion) : null);
      assert.ok(out !== null && slid > -0.01 && out < stand + 0.01, `${name} is on its own (${when})`);
      assert.ok(slid < 0.01 || out > stand - 0.01, `${name} slides along the shaft while still in it (${when})`);
      if (Math.abs(out - stand) < 0.01) beside.add(beat.id);
    }
  }
  // Where any of them is drawn at all: the four beats that show the steering whole or coming apart, and the ripple's (its wheel end).
  assert.deepEqual([...seen], ['result', 'freeplay', 'bends', 'ripple', 'fea', 'hardware', 'made-lathe-shaft', 'validation']);
  assert.deepEqual([...beside], ['result', 'ripple', 'fea', 'hardware', 'made-lathe-shaft', 'validation']);
});

test('Seated and drawn where the steering is whole; off the stage in the bends, the FEA, the fatigue beat and where the parts are made', () => {
  const settled = (t, why) => { const place = placer(t), shown = shownAt(t); for (const name of ADDED) assert.ok(shown.get(name) === 1 && seated(place(name), name), `${name}: ${why}`); };
  settled(0, 'the first frame'); settled(of('result').start + 4.1, 'the opening, closed again');
  settled(of('hardware').start + 2.3, 'the final hardware, before its leader'); settled(of('hardware').start + 6.6, 'and once its wheel is back at rest');
  assert.ok(of('hardware').holdTime > of('hardware').start + 2.3 && of('hardware').holdTime < of('hardware').start + 6.6, 'a step or a still shows it with its screws in');
  // From there the screws and nuts come out: the lathe beat starts with them beside the shaft, everything else at home, and the rack free to go.
  for (const t of [of('hardware').end - 1e-6, of('made-lathe-shaft').start]) {
    const place = placer(t), shown = shownAt(t);
    for (const name of [...BEARINGS, SHAFT, PINION]) assert.ok(shown.get(name) === 1 && seated(place(name), name), `${name} is at home as the lathe beat takes over`);
    for (const name of FASTENERS) { assert.equal(shown.get(name), 1); assert.ok(Math.abs(apart(place(name), place(SHAFT)) - (name.startsWith('cross_screw') ? 44 : 30)) < 0.01, `${name} is out as the lathe beat takes over`); }
  }
  settled(of('validation').start + 4, 'the finale, before the wheel turns'); settled(timeline.duration, 'the last frame');
  assert.ok(of('validation').start + 4 < of('validation').pose[0][0]);
  // The stills (reduced motion shows the holds): which of the fifteen each beat has on the stage (in the bends beat the wheel's end waits 900 mm
  // up its own axis and the lower shaft with its screws 620 mm down its own, out of every layout's picture).
  const drawn = (id) => { const shown = shownAt(of(id).holdTime), exploded = explodeAt(timeline, of(id).holdTime); return ADDED.filter((name) => shown.get(name) > 0 && Math.hypot(...(explodeOffset(exploded, name, byName.get(name).group) || [0])) < 619 * MM); };
  for (const id of ['result', 'freeplay', 'hardware', 'validation']) assert.deepEqual(drawn(id), ADDED, id);
  assert.deepEqual(drawn('ripple'), [...BEARING(1), ...BEARING(2), ...FASTENERS]);
  for (const id of ['bends', 'fea', 'stress', 'shear', 'fatigue', 'made-lathe-shaft', 'made-mill-shaft', 'made-lathe-cage', 'made-weld-inserts', 'made-weld-mount']) assert.deepEqual(drawn(id), [], id);
  // and in the chapter where the shaft and the cage are made none of them shows once the lathe has the stage
  for (let t = of('made-lathe-shaft').start + 1; t < of('validation').start - 1e-6; t += 0.05) { const shown = shownAt(t); for (const name of ADDED) assert.equal(shown.get(name), 0, `${name} at ${t.toFixed(2)} s`); }
});

test('Turned: the inner rings, screws and nuts go round with their shafts; the outer rings and shields stand still with the cages', () => {
  const turning = { bearing_1_inner_ring: 'mat_steel_part_13', bearing_2_inner_ring: 'mat_steel_part_13', bearing_3_inner_ring: SHAFT, ...Object.fromEntries(FASTENERS.map((name) => [name, SHAFT])) };
  // (steering-goals-20261227: the turn that ended the opening is the free-play beat's)
  for (const id of ['freeplay', 'hardware', 'validation', 'ripple']) {
    const beat = of(id), t = [...Array(400).keys()].map((k) => beat.start + k * beat.duration / 400).find((time) => time > beat.start + playedAt(beat, 1.3) && Math.abs(wheelAt(timeline, time)) > 40);
    assert.ok(t, id);
    const place = placer(t), shown = shownAt(t);
    for (const name of ADDED) {
      if (id === 'ripple' && name.startsWith('bearing_3')) { assert.equal(shown.get(name), 0); continue; } // (it left with its cage in the bends beat)
      assert.equal(shown.get(name), 1);
      if (turning[name]) { assert.deepEqual(place(name), place(turning[name]), `${id}: ${name}`); assert.ok(Math.abs(place(name).quaternion[3]) < 0.95, `${id}: ${name} has turned`); }
      else assert.ok(seated(place(name), name), `${id}: ${name} stands still`);
    }
    // (their offsets are along the axes at rest, so nothing may be on its way in or out across the shaft while the wheel is turned)
    for (let time = beat.start; time < beat.end; time += 1 / 60) if (Math.abs(wheelAt(timeline, time)) > 0) for (const name of FASTENERS) {
      const off = (explodeOffset(explodeAt(timeline, time), name, null) || [0, 0, 0]).map((v) => v / MM), slid = dot(off, DOWN);
      assert.ok(Math.hypot(...off.map((v, c) => v - slid * DOWN[c])) < 0.02, `${id} ${(time - beat.start).toFixed(2)} s: ${name}`);
    }
  }
});

test('The screws are the last step after the pinion: in only once it is home in the shaft, out before it leaves, each screw home before its nut', () => {
  const entered = {};
  // (all of each beat; while the wheel is turned they sit in their shafts, and the test above has them turning with them)
  for (const id of ['result', 'freeplay', 'bends', 'ripple', 'fea', 'hardware', 'made-lathe-shaft', 'validation']) {
    const beat = of(id);
    for (let t = beat.start; t < beat.end; t += 1 / 240) {
      if (Math.abs(wheelAt(timeline, t)) > 0) continue;
      const place = placer(t), shown = shownAt(t), shaft = place(SHAFT), pinion = apart(place(PINION), shaft);
      for (const end of ['upper', 'lower']) {
        if (!(shown.get(`cross_screw_${end}`) > 0)) continue;
        assert.ok(shown.get(SHAFT) > 0);
        const screw = apart(place(`cross_screw_${end}`), shaft), nut = apart(place(`lock_nut_${end}`), shaft), when = `${id} ${(t - beat.start).toFixed(3)} s, ${end}`;
        assert.ok(screw >= CLEAR || pinion < 0.05, `${when}: the screw is ${screw.toFixed(1)} mm out, the pinion ${pinion.toFixed(2)}`);
        assert.ok(nut > 0.005 || screw < 0.05, `${when}: the nut is on, the screw still ${screw.toFixed(2)} mm out`);
        if (screw < CLEAR && !(`${id} ${end}` in entered)) entered[`${id} ${end}`] = t - beat.start;
      }
    }
  }
  // In the two beats that build it up: the shaft and the pinion are home, then the screws go in, and they are home while the view is still near.
  const home = (id, name) => { const beat = of(id); let t = beat.pose[0][0] - 0.01; while (t > beat.start && apart(placer(t)(name), placer(t)(SHAFT)) < 0.05 && Math.hypot(...placer(t)(SHAFT).position) < 0.05) t -= 1 / 240; return t - beat.start; };
  for (const id of ['hardware', 'validation']) for (const end of ['upper', 'lower']) assert.ok(entered[`${id} ${end}`] > home(id, PINION) + 0.1, `${id}: the ${end} screw goes in at ${entered[`${id} ${end}`]} s, the pinion is home at ${home(id, PINION)} s`);
  // In the lathe beat the rack goes off the shaft at once: both screws have been out of it since before that beat began.
  const lathe = of('made-lathe-shaft').start, still = placer(lathe), going = placer(lathe + 0.1);
  assert.ok(apart(still(PINION), still(SHAFT)) < 0.01 && apart(going(PINION), going(SHAFT)) > 5);
  for (const end of ['upper', 'lower']) assert.ok(apart(still(`cross_screw_${end}`), still(SHAFT)) > CLEAR);
});

test('The fatigue beat\'s own screws and nuts have the finish of the model\'s: one and the same hardware', () => {
  const colour = (name) => manifest.materials.find((material) => material.name === name), dark = colour('Black oxide steel'), nylon = colour('White nylon');
  const near = (a, b) => Math.hypot(...a.map((v, c) => v - b[c])) < 0.02; // (the tour's own parts take a 2.2 power for the sRGB curve)
  for (const spec of FATIGUE_PROCEDURAL) {
    assert.deepEqual([spec.material.metalness, spec.material.roughness], [dark.metalness, dark.roughness]);
    const { color } = spec.build(), used = new Set();
    for (let i = 0; i < color.length; i += 3) used.add([...color.slice(i, i + 3)].join());
    const found = [...used].map((key) => key.split(',').map(Number));
    assert.ok(found.some((c) => near(c, dark.baseColor)), `${spec.name}: the dark finish`);
    if (spec.name.includes('nut')) { assert.equal(found.length, 2); assert.ok(found.some((c) => near(c, nylon.baseColor)), `${spec.name}: the nylon ring`); }
  }
});
