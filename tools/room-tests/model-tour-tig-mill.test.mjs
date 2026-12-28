// The steering tour, machining-20261216 (the owner's scope addition): TIG light, a molten pool, a filler rod and the
// heat tint in both weld beats; the mill's cutter and drill turning; the shaft held in V-blocks. Run in Node without a
// browser: the arc (and so the arc's light, its glow and the pool) only while a bead is being laid; the rod shown with
// the torch, fed from the leading side opposite the torch, and only ever shortening; the tint's bands in temper order
// from the bead out, coming behind the torch and staying to the beat's end, never in the Design chapter; the spindle's
// speed and hand (no aliasing at 60 or 30 frames a second, the right-hand flutes cutting clockwise seen from above);
// the V faces and the screws; every new part exact and the same in any seek order. Interference (the V-blocks,
// clamps, screws, rod, pool and the turning cutter) is tools/model-tour/clearance-motion.cjs --made.
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { buildTimeline, channelAt, wheelAt } from '../../project-model-tour-20261221.js';
import { jigTorch } from '../../project-model-tour-steering-jig-20270115.js';
import {
  STEERING_TOUR, STEERING_RIG, MADE_PROCEDURAL, MADE_PARTS, MADE_FRAMES, INSERT_SEAMS, MOUNT_SEAMS, weldAt, arcOf, arcFlicker,
  ARC_LIGHT, MILL_UP_ANGLE, fillerRodAt, TINT_STOPS, TINT_WIDTH, TINT_STRENGTH, MOUNT_HOLES, tintColour, TINT_FACING, WELD_RIBBONS, SPINDLE, TOOL_HELIX, V_BLOCK, clampOpenAt, MILL_INDEX_DEG,
  TOUR_STEEL, MOUNT_TINT_STOPS, tintLutOf, ARC_POOL_LIGHT, WELD_PACE, WELD_COOL,
  multiplyQuaternions, rotateByQuaternion, TORCH_FAR,
} from '../../project-model-tour-steering-20261221.js';

const read = (name) => readFile(new URL(`../../${name}`, import.meta.url), 'utf8');
const timeline = buildTimeline(STEERING_TOUR);
const names = STEERING_RIG.channels;
const channelsAt = (t) => Object.fromEntries(names.map((name) => [name, channelAt(timeline, t, name)]));
const catalog = JSON.parse(await read('assets/studio-motion/index.json'));
const manifest = JSON.parse(await read(`assets/studio-motion/${catalog.projects.steering.manifest}`));
const state = STEERING_RIG.prepare(manifest);
const poseAt = (t, still = false) => STEERING_RIG.pose(state, { wheel: wheelAt(timeline, t), channels: channelsAt(t), t, still, channelsAt });
const beat = (id) => timeline.beats.find((item) => item.id === id);
const spec = (name) => MADE_PROCEDURAL.find((item) => item.name === name);
const placeOf = (name, pose) => STEERING_RIG.transform(state, pose, { spec: spec(name), group: spec(name).group || null, name });
const shown = (name, pose) => { const at = placeOf(name, pose); return at.visible && at.opacity > 0; };
const FROM = timeline.beats[timeline.chapters[1].first].start;
const WELDS = [['made-weld-inserts', 'weld', INSERT_SEAMS], ['made-weld-mount', 'mount', MOUNT_SEAMS]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub = (a, b) => a.map((v, i) => v - b[i]);
const norm = (a) => Math.hypot(...a);
const paint = (name, pose) => {
  const item = spec(name), built = item.build(), array = new Float32Array(built.color.length);
  item.paint(pose, { color: { array } });
  return array;
};

test('The arc (its light, glow and the pool) is on only while a bead is being laid; off everywhere else', () => {
  let on = 0;
  for (let t = 0; t <= timeline.duration + 1e-9; t += 0.01) {
    const pose = poseAt(t), c = pose.channels, weld = weldAt(c), arc = arcOf(c, t);
    const jig = c.jig > 0 && jigTorch(c)?.arc > 0.02 ? jigTorch(c) : null, welding = Boolean(weld && weld.arc > 0.02) || Boolean(jig); // (steering-jig-20270115: the upper cage's own welds)
    assert.equal(Boolean(arc), welding && !jig, `at ${t.toFixed(2)}: the arc with the weld`);
    assert.equal(Boolean(pose.arc), welding, `at ${t.toFixed(2)}: the pose's arc (the renderer's arc light)`);
    // (realism-20261217: the mount's arc column, glare and pool are its own parts; its light is a real light in the
    // shaders (pose.arc), so the old painted mount light is gone)
    // (stage 2: the shaft's own arc, glow, pool and painted light are gone; both welds use the mount's parts)
    // (correction round: no pool body, the bead's leading end is the pool)
    for (const name of ['made-mount-arc', 'made-mount-glare']) if (!welding) assert(!shown(name, pose), `${name} off at ${t.toFixed(2)}`);
    for (const name of ['made-arc', 'made-arc-glow', 'made-weld-pool', 'made-insert-light', 'made-insert-tint', 'made-torch']) assert(!spec(name), `${name}: no longer a part`);
    if (!welding) continue;
    on++;
    // only in a weld beat, with the torch on the seam (not lifted, not between seams) and fully drawn
    const id = timeline.beats.find((item) => t >= item.start && t < item.end)?.id;
    if (jig) { assert.equal(id, 'made-weld-cage', 'the cage\'s own welds'); assert(jig.arc <= 1); continue; }
    assert(['made-weld-inserts', 'made-weld-mount'].includes(id), `the arc in a weld beat (${id} at ${t.toFixed(2)})`);
    // (steering-wow-20261221: each seam's own first and last arc, WELD_PACE)
    const pace = WELD_PACE[weld.kind][weld.k];
    assert(weld.p > pace.from && weld.p < pace.to && weld.opacity > 0.999, `the torch down on its seam at ${t.toFixed(2)}`);
    assert(norm(sub(arc.position, weld.tip)) < 1.5 * 0.006125, 'the arc at the tungsten\'s tip');
    // mild variation only: within 6% of steady
    assert(Math.abs(arcFlicker(t) - 1) <= 0.061, 'no strobing');
    // the shaft's light warm, never blue; (realism-20261217) the mount's the arc's own near-white, a little cool (no
    // channel more than 20 per cent over another), steady (its unsteadiness only in the arc's core: `level`), with the
    // pool's orange light beside it
    assert(arc.level <= 1.061 && arc.color.every((v) => v > 0), 'a light');
    // (stage 2: the shaft's the same as the mount's, was warm and flickering)
    assert(Math.max(...arc.color) <= 1.2 * Math.min(...arc.color) && arc.color[2] >= arc.color[0], 'a near-white, a little cool');
    assert(Math.abs(arc.strength - weld.arc * ARC_LIGHT[arc.kind].gain) < 1e-9, 'steady');
    assert(arc.pool && arc.pool.color[0] > arc.pool.color[1] && arc.pool.color[1] > arc.pool.color[2], 'the pool\'s light orange');
  }
  assert(on > 400, `the arc burns for a while (${on} samples)`);
  // At rest, at frame 0, at the end and in a still of the Design chapter: off.
  for (const t of [0, FROM - 0.01, timeline.duration]) assert.equal(poseAt(t).arc, null, `no arc at ${t}`);
  // The two kinds' lights reach no further than ARC_LIGHT says, and the mount's keeps off the plate's hole.
  // (review fix: the shaft's light reaches 18 mm, was 12)
  // (realism-20261217: the mount's is a real light falling off over 30 mm (it lights the plate, the tabs, the torch's
  // cup and the rod, as an arc does), was a painted overlay held to 6 mm; the pool's light within 10 mm)
  // (stage 2: the shaft's the mount's, 30 mm, was 18)
  // (steering-wow-20261221, the fix round: the pool's light within 12 mm, was 10: it is what still lights the joint for the moment the arc is out)
  assert(ARC_LIGHT.mount.reach <= 30 && ARC_LIGHT.weld.reach <= 30 && ARC_POOL_LIGHT.reach <= 12);
});

test('The filler rod: shown with the torch, fed from the leading side opposite the torch at a low angle, only ever shortening', () => {
  for (const [id, kind, seams] of WELDS) {
    const item = beat(id);
    let last = Infinity, first = null, end = null, dabs = 0;
    for (let t = item.start; t <= item.end + 1e-9; t += 0.005) {
      const pose = poseAt(t), c = pose.channels, weld = weldAt(c), rod = fillerRodAt(c);
      // (realism-20261217: the mount's beat has its own torch, made-mount-torch; stage 2: the shaft's beat uses it too)
      const torch = placeOf('made-mount-torch', pose), rodPlace = placeOf('made-filler-rod', pose);
      // (realism-20261217: the torch is drawn until it is TORCH_FAR away, out of the picture; the rod with it)
      assert.equal(Boolean(rod), Boolean(weld && weld.opacity > 0 && weld.far < TORCH_FAR - 1e-6), `${id} ${t.toFixed(3)}: the rod with the torch`);
      assert.equal(rodPlace.visible && rodPlace.opacity > 0, torch.visible && torch.opacity > 0, `${id} ${t.toFixed(3)}: shown together`);
      if (!rod) continue;
      if (weld.kind !== kind) continue;
      assert(rod.length <= last + 1e-9, `${id} ${t.toFixed(3)}: the rod never grows (${rod.length} after ${last})`);
      last = rod.length; first ??= rod.length; end = rod.length;
      // leading side, the torch leaning the other way
      // (steering-wow-20261221, the fix round: held steeper, 60 to 73 degrees off the travel, was 20: lying along the seam it was seen end-on in front of
      // the pool, or never seen to reach it; it still comes from ahead of the pool, and out of the work, never through it)
      assert(dot(rod.axis, weld.travel) > Math.cos(75 * Math.PI / 180), `${id}: fed from ahead of the pool`);
      const off = kind === 'weld' ? [weld.normal[0], weld.normal[1], weld.normal[2]].map((v, i) => v - dot(weld.normal, weld.seam.frame.u) * weld.seam.frame.u[i]) : weld.normal;
      assert(dot(rod.axis, off) / norm(off) > 0.2, `${id}: up off the metal (the shaft's off its round)`);
      // (steering-wow-20261221: not while it swings from one seam's lean to the other's, off the work, no arc)
      if (!weld.crossing) assert(dot(weld.direction, weld.travel) <= 0.01, `${id}: the torch does not lean the rod's way`);
      // (steering-wow-20261221, the fix round: 50 degrees and more, was 60: on the mount the rod stands up into the corner's open side, 52 degrees off the torch)
      // (process-20261222: while welding; between the mount's joints the torch swings over and the rod is drawn back out of the picture)
      if (!weld.crossing) assert(dot(rod.axis, weld.direction) < Math.cos(50 * Math.PI / 180), `${id}: rod and torch well apart`);
      // (stage 2: while the torch is down; lifted, carried in or out with the torch, or crossing between seams, the rod goes
      // with the hand, not fed)
      if (!(weld.lifted > 0) && !weld.crossing) assert(dot(sub(rod.tip, weld.tip), weld.travel) > 0, `${id} ${t.toFixed(3)}: the rod's tip ahead of the arc`);
      if (rod.dab > 0.9) dabs++;
    }
    // (process-20261222: both of the mount's joints are laid in its beat again, so its rod comes in unused, 50 mm)
    const size = kind === 'weld' ? [46, 32] : [50, 35];
    assert(Math.abs(first - size[0]) < 0.5 && Math.abs(end - size[1]) < 1e-6, `${id}: ${first} mm down to ${end} mm`);
    assert(dabs > 10, `${id}: the rod dabs into the pool (${dabs} samples)`);
  }
});

// (machining-20261216, the second round: the owner said the tint's gradient looked unnatural; it was five flat bands)
test('The heat tint: one continuous temper gradient from the bead out, the steel with its colour changed (lit, see-through); wider, its width varying; behind the torch as the metal cools; held to the beat\'s end; never in Design', async () => {
  // grey nearest the weld (hottest), then blue, purple, bronze, straw (coolest), then bare metal; strength falling
  // outward (the cooler colours fainter) to nothing at the outer edge (no outer line)
  const names = TINT_STOPS.map((stop) => stop[0]).filter((name, i, all) => name !== all[i - 1]);
  assert.deepEqual(names, ['grey', 'blue', 'purple', 'bronze', 'straw', 'bare']);
  for (let i = 1; i < TINT_STOPS.length; i++) { assert(TINT_STOPS[i][1] > TINT_STOPS[i - 1][1]); assert(TINT_STOPS[i][3] <= TINT_STOPS[i - 1][3]); }
  // (round 4: each colour a multiple of the steel's, so the bare metal at the far edge is the steel itself, unseen)
  const steel = Array.isArray(TOUR_STEEL.color) ? TOUR_STEEL.color : [TOUR_STEEL.color, TOUR_STEEL.color, TOUR_STEEL.color];
  assert.equal(TINT_STOPS.at(-1)[1], 1); assert.equal(TINT_STOPS.at(-1)[3], 0); assert.deepEqual(tintColour(1), [...steel, 0]);
  // the cooler colours wider: bronze to the last straw spans more than grey to purple
  const at = (name, last = false) => (last ? TINT_STOPS.filter((stop) => stop[0] === name).at(-1) : TINT_STOPS.find((stop) => stop[0] === name))[1];
  assert(at('straw', true) - at('bronze') > at('purple') - at('grey'));
  // (round 4: multiplied over the darker matte steel it could only darken and read as a faint smear; now readable but
  // still a temper colour on steel, not a paint:) at most 90 per cent strength; no channel above 1.2 times the steel's
  // (never brighter than the steel by much: the straw and bronze a little warmer and lighter, nothing near white); its
  // lightness 0.55 to 1.1 times the steel's (the grey beside the bead the darkest); and never strongly coloured: no
  // channel more than 2.7 times another (the bronze, the most coloured, about 2.6), and the blue never above 1.6 times
  // the red or green it sits over
  const lum = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
  for (let f = 0; f <= 1 + 1e-9; f += 0.005) {
    const [r, g, b, a] = tintColour(f), k = [r, g, b].map((c, i) => c / steel[i]);
    assert(a <= 0.9 + 1e-9, `${f.toFixed(3)}: at most 90 per cent (${a.toFixed(3)})`);
    assert(Math.max(...k) <= 1.2 + 1e-9, `${f.toFixed(3)}: never much brighter than the steel (${k.map((c) => c.toFixed(3))})`);
    assert(lum([r, g, b]) >= 0.55 * lum(steel) && lum([r, g, b]) <= 1.1 * lum(steel), `${f.toFixed(3)}: lightness near the steel's`);
    assert(Math.max(...k) <= 2.7 * Math.min(...k) && k[2] <= 1.6 * Math.max(k[0], k[1]), `${f.toFixed(3)}: not strongly coloured (${k.map((c) => c.toFixed(3))})`);
    // continuous: no band edge (a step of 0.005 across moves no channel more than 0.02)
    if (f + 0.005 <= 1) tintColour(f + 0.005).forEach((c, i) => assert(Math.abs(c - [r, g, b, a][i]) < 0.02, `${f.toFixed(3)}: continuous`));
  }
  // and never past its neighbouring stops (no overshoot between them)
  for (let i = 0; i + 1 < TINT_STOPS.length; i++) for (let f = TINT_STOPS[i][1]; f <= TINT_STOPS[i + 1][1]; f += 0.002) {
    const lo = tintColour(TINT_STOPS[i][1]), hi = tintColour(TINT_STOPS[i + 1][1]), c = tintColour(f);
    c.forEach((value, j) => assert(value >= Math.min(lo[j], hi[j]) - 1e-9 && value <= Math.max(lo[j], hi[j]) + 1e-9, `no overshoot at ${f.toFixed(3)}`));
  }
  // the steel with its colour changed: see-through over the steel (zero tint leaves the metal as it is), lit and
  // tone-mapped as the steel is, with its roughness and metalness (so the highlights pass across it, tinted), in the
  // same shadows; its colour per vertex
  // (realism-20261217: the mount's tint is no longer a ribbon: it is on the plate's and tabs' own surface, below; stage 2:
  // the shaft's too, on the shaft's and inserts' own surface, from its own weld field)
  assert(TINT_FACING[0] > 0 && TINT_FACING[0] < TINT_FACING[1] && TINT_FACING[1] <= 0.35, 'only near edge-on');
  const renderer = await read('project-model-tour-render-20261221.js');
  assert.match(renderer, /if \(spec\.facing\) facingFade\(material, spec\.facing\);/);
  // (realism-20261217, machines: a part may also opt out of receiving shadows alone, spec.receive false: the turned
  // stock, whose fine turning marks the shadow map's texels beat against on a phone)
  assert.match(renderer, /object\.receiveShadow = \(spec\.shadow !== false && spec\.receive !== false\) \|\| Boolean\(spec\.material\?\.receiveShadow\);/);
  // the mount's darker plate shows the tint at full strength; the shaft's lighter tube a little fainter
  assert.deepEqual(TINT_STRENGTH, { weld: 0.8, mount: 1 });
  assert.match(renderer, /diffuseColor\.a \*= smoothstep\([^;]*abs\(dot\(normalize\(vTourFacingN\), normalize\(vTourFacingV\)\)\)\);/);
  // wider than the bands were (4.2 mm on the shaft's seams, 3 and 2.3 mm on the mount's); round 4: 10 mm on the mount's
  // plate (6 before), so its gradient has room at a glance
  assert.deepEqual(TINT_WIDTH, { insert: [11, 7], mount: [10, 6] });
  // (stage 2) The shaft's tint, on the shaft's and inserts' own surface: its weld field, ring seams (the renderer's ring
  // branch), on only through the inserts' beat and the first moments of the mount's (fading out as the welded shaft
  // goes), never in Design; its stations age behind the torch as the mount's do; cooled at the hold.
  {
    const inserts = beat('made-weld-inserts'), mount = beat('made-weld-mount');
    for (let t = 0; t < FROM; t += 0.05) assert(!poseAt(t).weldField, `no tint in Design (${t.toFixed(2)})`);
    let previous = null, lastT = 0;
    for (let t = inserts.start + 1.6; t <= inserts.start + 7.8; t += 0.02) {
      const field = poseAt(t).weldField, N = field.stations + 1;
      assert.equal(field.kind, 'weld');
      assert(field.ring && field.ring.length === 4 && field.span > 1 && field.on > 0.999, 'a ring seam, on');
      assert.equal(field.ages.length, INSERT_SEAMS.length * N);
      for (let k = 0; k < INSERT_SEAMS.length; k++) for (let n = 0; n < N; n++) {
        const age = field.ages[k * N + n];
        if (n / field.stations > field.front[k] + 0.02) assert(age < 0, `${(t - inserts.start).toFixed(2)}: seam ${k} station ${n} ahead of the arc`);
        if (previous && previous.ages[k * N + n] >= 0) assert(Math.abs(age - previous.ages[k * N + n] - (t - lastT)) < 1e-6, `seam ${k} station ${n} ages with the clock`);
      }
      if (previous) field.front.forEach((x, k) => assert(x >= previous.front[k] - 1e-12, 'the front only advances'));
      previous = field; lastT = t;
    }
    assert(Array.from(poseAt(inserts.start + 9, true).weldField.ages).every((age) => age >= WELD_COOL.done), 'cooled in a still at the hold');
    assert.notEqual(poseAt(mount.start + 1.2).weldField?.kind, 'weld', 'the inserts\' tint gone with the welded shaft');
  }
  const mount = beat('made-weld-mount');
  // (realism-20261217) The mount's tint, on the plate's and tabs' own surface (the renderer's weld surface), from the
  // weld field: its stops in temper order from the toe (an oxide grey, blue, purple, bronze, straw, the bare steel), each a
  // multiple of the steel's colour; their curve (32 steps) continuous, never past its neighbouring stops, at most 80 per
  // cent strength, nothing at the far edge
  {
    const stops = MOUNT_TINT_STOPS, firstOf = (test) => stops.findIndex(([, k]) => test(k));
    const order = [
      firstOf(([r, g, b]) => b > 1.2 * Math.max(r, g)),
      firstOf(([r, g, b]) => b > g && r > g && b >= 0.9 * r && b <= 1.2 * r),
      firstOf(([r, g, b]) => r > g && g > b && b < 0.6 * r),
      firstOf(([r, g, b]) => r > 1.05 && r > g && g > b && g > 0.8 * r && b < 0.75 * r)];
    assert(Math.max(...stops[0][1]) - Math.min(...stops[0][1]) < 0.1, 'an oxide grey at the toe');
    // (the second round's limits on a temper colour: no channel above 1.2 times the steel's, none more than 2.7 times
    // another, the blue at most 1.6 times the red or green)
    for (const [f, k] of stops) assert(Math.max(...k) <= 1.2 + 1e-9 && Math.max(...k) <= 2.7 * Math.min(...k) && k[2] <= 1.6 * Math.max(k[0], k[1]), `${f}: a temper colour, not a paint (${k})`);
    assert(order.every((i, n) => i > 0 && (n === 0 || i > order[n - 1])), `grey, blue, purple, bronze, straw (${order})`);
    assert.deepEqual(stops.at(-1), [1, [1, 1, 1], 0], 'the bare steel at the far edge');
    for (let i = 1; i < stops.length; i++) assert(stops[i][0] > stops[i - 1][0]);
    const lut = tintLutOf();
    assert.equal(lut.length, 32 * 4);
    for (let i = 0; i < 32; i++) {
      const f = i / 31, j = Math.max(0, stops.findIndex(([x]) => x >= f) - 1), a = stops[j], b = stops[Math.min(stops.length - 1, j + 1)];
      const lo = [...a[1], a[2]], hi = [...b[1], b[2]];
      for (let c = 0; c < 4; c++) {
        const value = lut[4 * i + c];
        assert(value >= Math.min(lo[c], hi[c]) - 1e-9 && value <= Math.max(lo[c], hi[c]) + 1e-9, `no overshoot at ${f.toFixed(3)}`);
        if (i > 0) assert(Math.abs(value - lut[4 * (i - 1) + c]) < 0.25, `continuous at ${f.toFixed(3)}`);
      }
      assert(lut[4 * i + 3] <= 0.8 + 1e-9, 'at most 80 per cent');
    }
    assert.deepEqual(Array.from(lut.slice(-4)), [1, 1, 1, 0]);
    // the field: none before the mount's channel runs, none once the model goes home (8.45 s on)
    // (stage 2: the shaft's field may still be fading out over the beat's first 0.7 s)
    // (process-20261222: the plates come in unwelded: while the finished shaft leaves the field is still the shaft's, cold; then the mount's, no
    // station of either joint reached until the arc is struck)
    for (const dt of [0.1, 0.5, 1.09]) assert.equal(poseAt(mount.start + dt).weldField.kind, 'weld', `${dt}: the leaving shaft's tint`);
    for (const dt of [1.15, 2.5, 3.4]) {
      const field = poseAt(mount.start + dt).weldField, N = field.stations + 1;
      assert.equal(field.kind, 'mount');
      for (let n = 0; n < N; n++) assert(field.ages[n] < 0 && field.ages[N + n] < 0, `${dt}: both joints bare (${n})`);
    }
    // (stage 2, fault 6: the tint stays with the beads through the fly-back and fades with them as the model returns
    // home, was gone at 8.45 s while the beads were still there)
    let on = 1;
    // (wow-20261221: that is in the finale now, the beat after this one)
    for (let dt = mount.duration + 0.01; dt < mount.duration + 3.3; dt += 0.05) { const field = poseAt(mount.start + dt).weldField; const now = field ? field.on : 0; assert(now <= on + 1e-9, `fading at ${dt.toFixed(2)}`); on = now; }
    assert(!poseAt(mount.start + mount.duration + 3.3).weldField, 'no field once the finale has its column');
    // each seam's stations: a station's age is negative until the arc reaches it (nothing ahead of the torch), then the
    // time since, exactly (so the colours come behind the torch and never go back); the front only ever advances
    let previous = null, lastT = 0;
    for (let t = mount.start + 1.9; t <= mount.start + 8.5; t += 0.02) {
      const field = poseAt(t).weldField, N = field.stations + 1;
      assert.equal(field.ages.length, MOUNT_SEAMS.length * N);
      for (let k = 0; k < MOUNT_SEAMS.length; k++) for (let n = 0; n < N; n++) {
        const age = field.ages[k * N + n];
        if (n / field.stations > field.front[k] + 0.02) assert(age < 0, `${(t - mount.start).toFixed(2)}: seam ${k} station ${n} ahead of the arc`);
        // (steering-wow-20261221, the fix round: a seam laid before the beat is cold and stays so)
        if (previous && previous.ages[k * N + n] >= WELD_COOL.done) assert(age >= WELD_COOL.done, `${(t - mount.start).toFixed(2)}: seam ${k} station ${n} stays cold`);
        else if (previous && previous.ages[k * N + n] >= 0) assert(Math.abs(age - previous.ages[k * N + n] - (t - lastT)) < 1e-6, `${(t - mount.start).toFixed(2)}: seam ${k} station ${n} ages with the clock`);
      }
      if (previous) field.front.forEach((x, k) => assert(x >= previous.front[k] - 1e-12, 'the front only advances'));
      previous = field; lastT = t;
    }
    // finished: in a still at the hold (a reduced-motion still, or the tour paused at the hold) every station cooled,
    // its final colours; in play the last stretch of the second seam is still cooling at the hold and done by 6.6 s
    // (steering-wow-20261221: the second seam is watched close to, to its end at 5.55 s: done by 7.55 s, its hold 7.45 s)
    // (process-20261222: the second seam ends at 7.6 s of the beat's 9.5: done by 9.55 s, as the finale begins)
    for (const pose of [poseAt(mount.start + 10.9), poseAt(mount.holdTime, true)]) assert(Array.from(pose.weldField.ages).every((age) => age >= WELD_COOL.done), 'cooled');
  }
  for (const t of [timeline.duration, timeline.duration + 1]) for (const name of MADE_PARTS.weld) assert(!shown(name, poseAt(t)), `${name} not at the end`);
});

test('The mill\'s cutter and drill turn with the spindle: 0.9 of a turn a second, clockwise seen from above, right-hand flutes; no aliasing', () => {
  assert.equal(TOOL_HELIX, 'right');
  // (steering-process-20261222: it was 2: with the view on the cutter its four flutes flickered eight times a second)
  assert.equal(SPINDLE.turnsPerSecond, 0.9);
  // per frame at 60 and 30 fps: 5.4 and 10.8 degrees, under half the four-flute cutter's (90) and the drill's (180) symmetry
  for (const fps of [60, 30]) { const step = 360 * SPINDLE.turnsPerSecond / fps; assert(step < 90 / 2 && step > 3, `${fps} fps: ${step} degrees a frame`); }
  const mill = beat('made-mill-shaft'), frame = MADE_FRAMES.shaft;
  let turning = 0;
  for (const name of ['made-mill-cutter', 'made-mill-drill']) {
    for (let t = mill.start + 0.5; t < mill.end - 0.5; t += 0.1) {
      const a = placeOf(name, poseAt(t)), b = placeOf(name, poseAt(t + 1 / 60));
      if (!(a.visible && b.visible && a.opacity > 0.5)) continue;
      // the tool's axis (local +Z, from its cutting end up to the spindle) points away from the shaft, up
      const axis = rotateByQuaternion([0, 0, 1], a.quaternion);
      assert(dot(axis, frame.radial(MILL_UP_ANGLE)) > 0.999, `${name}: the axis is the mill's up`);
      // a point on the tool's rim moves clockwise seen from above (from +axis looking down): (p0 x p1) . axis < 0
      const p0 = rotateByQuaternion([1, 0, 0], a.quaternion), p1 = rotateByQuaternion([1, 0, 0], b.quaternion);
      const cross = [p0[1] * p1[2] - p0[2] * p1[1], p0[2] * p1[0] - p0[0] * p1[2], p0[0] * p1[1] - p0[1] * p1[0]];
      const angle = Math.atan2(-dot(cross, axis), dot(p0, p1)) * 180 / Math.PI;
      // (unless the head itself moved between the two samples, the turn is the spindle's 5.4 degrees)
      const same = norm(sub(a.position, b.position)) < 1e-9;
      if (same) { assert(Math.abs(angle - 5.4) < 1e-6, `${name}: 5.4 degrees clockwise a frame (${angle})`); turning++; }
      else assert(angle > 0, `${name}: clockwise`);
    }
    // the standing head does not turn
    const head = name === 'made-mill-cutter' ? 'made-mill-head' : 'made-mill-head-2';
    const t0 = mill.start + 4, h0 = placeOf(head, poseAt(t0)), h1 = placeOf(head, poseAt(t0 + 0.05));
    if (h0.visible) assert.deepEqual(h0.quaternion, h1.quaternion, `${head} stands still`);
  }
  assert(turning >= 10, `turning seen (${turning})`);
  // Held still (reduced motion's still frames), the tools are not turned: the pose's time is the beat's
  const still = placeOf('made-mill-cutter', STEERING_RIG.pose(state, { wheel: 0, channels: channelsAt(mill.start + 2), t: 0, still: true }));
  const ref = placeOf('made-mill-cutter', STEERING_RIG.pose(state, { wheel: 0, channels: channelsAt(mill.start + 2), t: 0 }));
  assert.deepEqual(still.quaternion, ref.quaternion);
  assert.equal(typeof multiplyQuaternions, 'function');
});

test('The V-blocks: a matched pair under the round section, the shaft on both V faces; the clamps open whenever the shaft turns', () => {
  // the faces 45 degrees either side of the down direction, at the shaft's radius (drawn 0.02 mm in, onto the mesh's
  // flats), the apex sqrt 2 times that below the axis; both blocks on the 19.05 mm section (s 45.5 to 130.2), clear of
  // the flats and holes (s 0 to 26.9)
  assert.equal(V_BLOCK.radius, 9.525);
  assert(V_BLOCK.radius - V_BLOCK.seat > 0 && V_BLOCK.radius - V_BLOCK.seat <= 0.021);
  assert(Math.abs(V_BLOCK.apex + V_BLOCK.seat * Math.SQRT2) < 1e-9);
  for (const at of V_BLOCK.at) assert(at >= 45.6 && at + V_BLOCK.length <= 130.1 && at > 26.924 + 6, `block at s ${at}`);
  // Each index turns the shaft only while both screws are up: clampOpenAt is 1 wherever the index angle is moving.
  const mill = beat('made-mill-shaft');
  const group = Object.entries(state.groups).find(([, list]) => list.includes('mat_steel_part_11'))[0];
  const shaft = { spec: null, group, name: 'mat_steel_part_11', position: [0, 0, 0], quaternion: [0, 0, 0, 1] };
  const turnOf = (t) => JSON.stringify(STEERING_RIG.transform(state, poseAt(t), shaft));
  let turns = 0;
  // (to the beat's end: there the channel goes back to 0, the shaft at 360 degrees as at 0)
  for (let t = mill.start; t < mill.end - 0.01; t += 1 / 240) {
    const moving = turnOf(t) !== turnOf(t + 1 / 480);
    if (!moving) continue;
    turns++;
    assert(clampOpenAt(channelAt(timeline, t, 'mill')) > 1 - 1e-6, `the clamps open while the shaft turns (${t.toFixed(4)})`);
  }
  assert(turns > 50, `the shaft indexes (${turns} samples)`);
  assert.deepEqual([...MILL_INDEX_DEG], [0, 90, 180, 270, 270, 360]);
  // the screws are down on the shaft through every cut (each operation's middle), and up at each index
  for (let k = 0; k < 6; k++) assert.equal(clampOpenAt(1.5 + k), 0, `clamped through cut ${k + 1}`);
});

test('Every new part is exact: the same picture in forward, reverse and random seek orders, including the paint and the arc', () => {
  const NEW = [...MADE_PARTS.holding, ...MADE_PARTS.weld, 'made-mill-head', 'made-mill-head-2', 'made-mill-cutter', 'made-mill-drill', 'made-mount-torch', 'made-mount-tungsten'];
  // (stage 2: the middle shaft and its inserts, turned under the torch while a seam is laid)
  const ROLLED = ['mat_steel_part_12', 'mat_steel_part_7', 'mat_steel_part_10'].map((name) => ({ spec: null, name, position: [0, 0, 0], quaternion: [0, 0, 0, 1],
    group: Object.entries(state.groups).find(([, list]) => list.includes(name))?.[0] ?? null }));
  const picture = (t) => {
    const pose = poseAt(t);
    const places = [...NEW.map((name) => placeOf(name, pose)), ...ROLLED.map((part) => STEERING_RIG.transform(state, pose, part))];
    // (realism-20261217: the mount's bead, its heat glow and oxide colours per vertex, and the weld field the renderer
    // tints and heats the plate and tabs from; stage 2: the shaft's bead and field the same way, was its tint and light
    // ribbons' paint)
    const beadOf = (name) => {
      const beads = spec(name), bead = new Float32Array(beads.vertices * 3), beadHeat = new Float32Array(beads.vertices), beadColour = new Float32Array(beads.vertices * 3);
      beads.positions(pose, bead, { tourHeat: { array: beadHeat }, color: { array: beadColour } });
      return { at: Array.from(bead).filter((u, i) => i % 31 === 0), heat: Array.from(beadHeat).filter((u, i) => i % 11 === 0), colour: Array.from(beadColour).filter((u, i) => i % 29 === 0) };
    };
    const field = pose.weldField ? { kind: pose.weldField.kind, on: pose.weldField.on, front: pose.weldField.front, ages: Array.from(pose.weldField.ages) } : null;
    const mountBead = beadOf('made-mount-beads'), paints = beadOf('made-insert-beads');
    const rod = spec('made-filler-rod'), out = new Float32Array(rod.vertices * 3), heat = new Float32Array(rod.vertices);
    rod.positions(pose, out, { tourHeat: { array: heat } });
    return { places, paints, mountBead, field, arcDim: pose.arcDim, arc: pose.arc, motionKey: pose.motionKey, rod: Array.from(out).filter((u, i) => i % 17 === 0), heat: Array.from(heat).filter((u, i) => i % 7 === 0) };
  };
  const times = [beat('made-mill-shaft'), beat('made-weld-inserts'), beat('made-weld-mount')].flatMap((item) => Array.from({ length: 90 }, (u, i) => item.start + (i / 89) * item.duration));
  const forward = times.map(picture);
  const reverse = [...times].reverse().map(picture).reverse();
  assert.deepEqual(reverse, forward);
  const order = times.map((t, i) => i).sort((a, b) => ((a * 7919) % 211) - ((b * 7919) % 211));
  const random = new Array(times.length);
  for (const i of order) random[i] = picture(times[i]);
  assert.deepEqual(random, forward);
});

// (steering-wow-20261221, the fix round, perf) The renderer keeps a bead's normals and bounds while its `shape` stays the same: then its points must be the same.
test('The weld beads\' shape key: the same key, the same points; and while they only cool it does not change', () => {
  for (const [id, name, from, to] of [['made-weld-inserts', 'made-insert-beads', 1.4, 8.6], ['made-weld-mount', 'made-mount-beads', 1.4, 7.5]]) {
    const part = spec(name), item = beat(id), points = new Map();
    let kept = 0, last = null;
    for (let t = item.start + from; t < item.start + to; t += 1 / 20) {
      const pose = poseAt(t), key = part.shape(pose), out = new Float32Array(part.vertices * 3);
      part.positions(pose, out, null);
      if (key === last) kept++;
      last = key;
      if (points.has(key)) assert.deepEqual(out, points.get(key), `${name} at ${(t - item.start).toFixed(2)} s`);
      else { points.clear(); points.set(key, out); }
    }
    assert(kept > 25, `${name}: its points kept while it cools (${kept} samples)`);
  }
});

// The fix round: what comes and goes between the two beats is carried on and off the stage, never cut.
test('The hand-overs: each group leaves and comes with the view, and is where it belongs when it is at rest', () => {
  const at = { mat_steel_part_15: MADE_FRAMES.cage.point(14.4), mat_steel_part_12: MADE_FRAMES.middle.o, mat_steel_part_16: [0.9986, -1.14945, 0.1366] };
  const place = (name, t) => STEERING_RIG.transform(state, poseAt(t), { spec: null, name, position: at[name], quaternion: [0, 0, 0, 1],
    group: Object.entries(state.groups).find(([, list]) => list.includes(name))?.[0] ?? 'fixed_frame' });
  const inserts = beat('made-weld-inserts'), mount = beat('made-weld-mount');
  const step = (name, a, b) => { let far = 0, before = null; for (let t = a; t <= b; t += 0.01) { const p = place(name, t); if (p?.position && before) far = Math.max(far, norm(sub(p.position, before))); before = p?.position || before; } return far / 0.006125; };
  // (a step of 0.01 s moves nothing more than 14 mm: a carry, not a cut)
  for (const [name, a, b] of [['mat_steel_part_15', inserts.start, inserts.start + 1.19], ['mat_steel_part_12', inserts.start + 0.01, inserts.start + 2.2], ['mat_steel_part_12', mount.start, mount.start + 1.09], ['mat_steel_part_16', mount.start + 0.01, mount.start + 1.5]]) assert(step(name, a, b) < 14, `${name}: ${step(name, a, b).toFixed(1)} mm in 0.01 s`);
  // the bracket at rest from the hand-over's end, exactly
  const rest = place('mat_steel_part_16', mount.start + 1.3).position;
  for (const t of [2, 4, 7]) assert.deepEqual(place('mat_steel_part_16', mount.start + t).position, rest);
});
