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
import { buildTimeline, channelAt, wheelAt } from '../../project-model-tour-20261218.js';
import {
  STEERING_TOUR, STEERING_RIG, MADE_PROCEDURAL, MADE_PARTS, MADE_FRAMES, INSERT_SEAMS, MOUNT_SEAMS, weldAt, arcOf, arcFlicker,
  ARC_LIGHT, MILL_UP_ANGLE, fillerRodAt, TINT_STOPS, TINT_WIDTH, TINT_STRENGTH, MOUNT_HOLES, tintColour, TINT_FACING, WELD_RIBBONS, SPINDLE, TOOL_HELIX, V_BLOCK, clampOpenAt, MILL_INDEX_DEG,
  TOUR_STEEL,
  multiplyQuaternions, rotateByQuaternion,
} from '../../project-model-tour-steering-20261218.js';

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
    const welding = Boolean(weld && weld.arc > 0.02);
    assert.equal(Boolean(arc), welding, `at ${t.toFixed(2)}: the arc with the weld`);
    assert.equal(Boolean(pose.arc), welding, `at ${t.toFixed(2)}: the pose's arc (the renderer's arc light)`);
    for (const name of ['made-arc', 'made-arc-glow', 'made-weld-pool']) if (!welding) assert(!shown(name, pose), `${name} off at ${t.toFixed(2)}`);
    for (const name of ['made-insert-light', 'made-mount-light']) {
      if (!welding) assert(!placeOf(name, pose).visible, `${name} off at ${t.toFixed(2)}`);
      if (!welding && t > FROM) assert.equal(Math.max(...paint(name, pose)), 0, `${name} unlit at ${t.toFixed(2)}`);
    }
    if (!welding) continue;
    on++;
    // only in a weld beat, with the torch on the seam (not lifted, not between seams) and fully drawn
    const id = timeline.beats.find((item) => t >= item.start && t < item.end)?.id;
    assert(['made-weld-inserts', 'made-weld-mount'].includes(id), `the arc in a weld beat (${id} at ${t.toFixed(2)})`);
    assert(weld.p > 0.15 && weld.p < 0.9 && weld.opacity > 0.999, `the torch down on its seam at ${t.toFixed(2)}`);
    assert(norm(sub(arc.position, weld.tip)) < 1.5 * 0.006125, 'the arc at the tungsten\'s tip');
    // mild variation only: within 6% of steady
    assert(Math.abs(arcFlicker(t) - 1) <= 0.061, 'no strobing');
    assert(arc.strength <= 1.061 && arc.color.every((v) => v > 0) && arc.color[2] < arc.color[1] && arc.color[1] < arc.color[0], 'warm, never blue');
  }
  assert(on > 400, `the arc burns for a while (${on} samples)`);
  // At rest, at frame 0, at the end and in a still of the Design chapter: off.
  for (const t of [0, FROM - 0.01, timeline.duration]) assert.equal(poseAt(t).arc, null, `no arc at ${t}`);
  // The two kinds' lights reach no further than ARC_LIGHT says, and the mount's keeps off the plate's hole.
  // (review fix: the shaft's light reaches 18 mm, was 12)
  assert(ARC_LIGHT.mount.reach <= 6 && ARC_LIGHT.weld.reach <= 18);
});

test('The filler rod: shown with the torch, fed from the leading side opposite the torch at a low angle, only ever shortening', () => {
  for (const [id, kind, seams] of WELDS) {
    const item = beat(id);
    let last = Infinity, first = null, end = null, dabs = 0;
    for (let t = item.start; t <= item.end + 1e-9; t += 0.005) {
      const pose = poseAt(t), c = pose.channels, weld = weldAt(c), rod = fillerRodAt(c);
      const torch = placeOf('made-torch', pose), rodPlace = placeOf('made-filler-rod', pose);
      assert.equal(Boolean(rod), Boolean(weld && weld.opacity > 0), `${id} ${t.toFixed(3)}: the rod with the torch`);
      assert.equal(rodPlace.visible && rodPlace.opacity > 0, torch.visible && torch.opacity > 0, `${id} ${t.toFixed(3)}: shown together`);
      if (!rod) continue;
      if (weld.kind !== kind) continue;
      assert(rod.length <= last + 1e-9, `${id} ${t.toFixed(3)}: the rod never grows (${rod.length} after ${last})`);
      last = rod.length; first ??= rod.length; end = rod.length;
      // leading side, low angle (20 degrees off the work), the torch leaning the other way
      assert(dot(rod.axis, weld.travel) > Math.cos(25 * Math.PI / 180), `${id}: fed along the travel`);
      assert(dot(weld.direction, weld.travel) <= 0.01, `${id}: the torch does not lean the rod's way`);
      assert(dot(rod.axis, weld.direction) < Math.cos(60 * Math.PI / 180), `${id}: rod and torch well apart`);
      assert(dot(sub(rod.tip, weld.tip), weld.travel) > 0, `${id}: the rod's tip ahead of the arc`);
      if (rod.dab > 0.9) dabs++;
    }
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
  for (const name of ['made-insert-tint', 'made-mount-tint']) {
    const material = spec(name).material;
    assert(!material.multiply && !material.basic && !material.additive && material.toneMapped !== false, `${name}: lit, blended over the steel`);
    assert(material.transparent && material.vertexColors && material.receiveShadow, `${name}: see-through, coloured per vertex, in the steel's shadows`);
    assert.equal(material.roughness, TOUR_STEEL.roughness); assert.equal(material.metalness, TOUR_STEEL.metalness);
    // and gone where its face turns edge-on (the mount's tab drew a bluish one-pixel line at its silhouette)
    assert.deepEqual(material.facing, TINT_FACING, `${name}: fades edge-on`);
  }
  assert(TINT_FACING[0] > 0 && TINT_FACING[0] < TINT_FACING[1] && TINT_FACING[1] <= 0.35, 'only near edge-on');
  const renderer = await read('project-model-tour-render-20261218.js');
  assert.match(renderer, /if \(spec\.facing\) facingFade\(material, spec\.facing\);/);
  assert.match(renderer, /object\.receiveShadow = spec\.shadow !== false \|\| Boolean\(spec\.material\?\.receiveShadow\);/);
  // the mount's darker plate shows the tint at full strength; the shaft's lighter tube a little fainter
  assert.deepEqual(TINT_STRENGTH, { weld: 0.8, mount: 1 });
  assert.match(renderer, /diffuseColor\.a \*= smoothstep\([^;]*abs\(dot\(normalize\(vTourFacingN\), normalize\(vTourFacingV\)\)\)\);/);
  // wider than the bands were (4.2 mm on the shaft's seams, 3 and 2.3 mm on the mount's); round 4: 10 mm on the mount's
  // plate (6 before), so its gradient has room at a glance
  assert.deepEqual(TINT_WIDTH, { insert: [11, 7], mount: [10, 6] });
  // its width varies gently along the seam; round the shaft's closed seams it meets itself (x 0 and 1 the same
  // point); the mount's ends round off (narrower than its middle)
  // (vertices run seam by seam, side by side, station by station, toe to far edge: TINT_ROWS of them)
  const rows = (layout) => layout.f.indexOf(1) + 1, stations = (layout) => layout.count / (4 * rows(layout));
  const vertex = (layout, k, side, i, j) => { const n = ((2 * k + side) * stations(layout) + i) * rows(layout) + j; return [0, 1, 2].map((c) => layout.position[3 * n + c]); };
  // (its width across the metal, toe to far edge, summed row to row: the insert's far side bends round the cone)
  const span = (layout, k, side, i) => { let sum = 0; for (let j = 1; j < rows(layout); j++) sum += Math.hypot(...vertex(layout, k, side, i, j).map((v, c) => v - vertex(layout, k, side, i, j - 1)[c])); return sum / 0.006125; };
  for (const k of [0, 1]) {
    const insert = WELD_RIBBONS.insertTint, mount = WELD_RIBBONS.mountTint, last = stations(insert) - 1, mid = (stations(mount) - 1) / 2;
    assert(Math.hypot(...vertex(insert, k, 0, 0, rows(insert) - 1).map((v, c) => v - vertex(insert, k, 0, last, rows(insert) - 1)[c])) < 1e-6, `insert seam ${k}: closed`);
    for (const side of [0, 1]) {
      const widths = Array.from({ length: stations(insert) }, (u, i) => span(insert, k, side, i)), nominal = TINT_WIDTH.insert[side];
      assert(Math.max(...widths) / Math.min(...widths) > 1.1 && Math.max(...widths) <= nominal * 1.16 && Math.min(...widths) >= nominal * 0.84, `insert seam ${k} side ${side}: width varies gently (${Math.min(...widths).toFixed(2)} to ${Math.max(...widths).toFixed(2)} mm of ${nominal})`);
      // (no jump from one station to the next: the slow waves and the bead's ripples, 28 round a seam, at most 3 per cent)
      for (let i = 1; i <= last; i++) assert(Math.abs(widths[i] - widths[i - 1]) < 0.05 * nominal, `insert seam ${k} side ${side}: smooth along the seam`);
      const ends = [span(mount, k, side, 0), span(mount, k, side, stations(mount) - 1)], middle = span(mount, k, side, mid);
      assert(Math.max(...ends) < 0.4 * middle, `mount seam ${k} side ${side}: rounded ends (${ends.map((e) => e.toFixed(2))} of ${middle.toFixed(2)} mm)`);
    }
  }
  // the mount plate's tint stops at its holes: no drawn triangle has a corner in a hole, and it is gone at the rim
  {
    const layout = WELD_RIBBONS.mountTint, seam = (k) => MOUNT_SEAMS[k], MM = 0.006125;
    const holeGap = (n) => {
      const k = layout.seam[n], s0 = seam(k), t = s0.to.map((v, i) => v - s0.from[i]), L = Math.hypot(...t), u = t.map((v) => v / L), d = [0, 1, 2].map((i) => layout.position[3 * n + i] - s0.from[i]);
      const g = [-u[1], u[0], 0].map((v) => v * s0.gap), gl = Math.hypot(...g);
      const a = d.reduce((sum, v, i) => sum + v * u[i], 0) / MM, w = d.reduce((sum, v, i) => sum + v * g[i] / gl, 0) / MM, down = -d[2] / MM;
      return down < 0.2 ? Math.hypot(a - MOUNT_HOLES[k].a, w - MOUNT_HOLES[k].w) - MOUNT_HOLES[k].r : Infinity;
    };
    let near = 0;
    for (let i = 0; i < layout.index.length; i++) assert(holeGap(layout.index[i]) > -1e-6, 'no tint over a hole');
    for (let n = 0; n < layout.count; n++) if (holeGap(n) < 0.05) { near++; assert(layout.mask[n] < 0.05, 'gone at the rim'); }
    assert(near > 0, 'the plate\'s tint reaches its holes');
  }
  for (const [id, kind, seams] of WELDS) {
    const item = beat(id), name = kind === 'weld' ? 'made-insert-tint' : 'made-mount-tint', layout = kind === 'weld' ? WELD_RIBBONS.insertTint : WELD_RIBBONS.mountTint;
    let previous = null;
    const holdEnd = kind === 'weld' ? item.end : item.start + 7.6;
    for (let t = item.start; t <= holdEnd + 1e-9; t += 0.02) {
      const pose = poseAt(t), alpha = paint(name, pose).filter((unused, i) => i % 4 === 3), weld = weldAt(pose.channels);
      if (previous) for (let n = 0; n < alpha.length; n++) assert(alpha[n] >= previous[n] - 1e-6, `${id} ${t.toFixed(2)}: the tint never fades within the beat`);
      // nothing ahead of the arc on the seam being laid
      if (weld && weld.kind === kind && weld.arc > 0.5) for (let n = 0; n < alpha.length; n++) if (layout.seam[n] === weld.k && layout.x[n] > weld.x + 0.02) assert.equal(alpha[n], 0, `${id}: no tint ahead of the torch`);
      previous = alpha;
    }
    // at the hold's end every band of every seam is there
    const final = paint(name, poseAt(holdEnd - 0.01)).filter((unused, i) => i % 4 === 3);
    for (let n = 0; n < final.length; n++) assert(Math.abs(final[n] - tintColour(layout.f[n])[3] * TINT_STRENGTH[kind] * layout.mask[n]) < 1e-6, `${id}: finished at ${n}`);
  }
  // The inserts' tint goes with the welded inserts at the start of the mount beat; the mount's with its beads as the
  // model returns home; none in the Design chapter, at frame 0 or at the end.
  const mount = beat('made-weld-mount');
  for (const [t, name] of [[mount.start + 0.75, 'made-insert-tint'], [mount.start + 8.45, 'made-mount-tint']]) assert(Math.max(...paint(name, poseAt(t)).filter((u, i) => i % 4 === 3)) < 1e-6, `${name} gone at ${t}`);
  for (let t = 0; t < FROM; t += 0.05) for (const name of ['made-insert-tint', 'made-mount-tint']) assert(!placeOf(name, poseAt(t)).visible, `${name} not in Design (${t.toFixed(2)})`);
  for (const t of [timeline.duration, timeline.duration + 1]) for (const name of MADE_PARTS.weld) assert(!shown(name, poseAt(t)), `${name} not at the end`);
});

test('The mill\'s cutter and drill turn with the spindle: 2 turns a second, clockwise seen from above, right-hand flutes; no aliasing', () => {
  assert.equal(TOOL_HELIX, 'right');
  assert.equal(SPINDLE.turnsPerSecond, 2);
  // per frame at 60 and 30 fps: 12 and 24 degrees, under half the four-flute cutter's (90) and the drill's (180) symmetry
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
      // (unless the head itself moved between the two samples, the turn is the spindle's 12 degrees)
      const same = norm(sub(a.position, b.position)) < 1e-9;
      if (same) { assert(Math.abs(angle - 12) < 1e-6, `${name}: 12 degrees clockwise a frame (${angle})`); turning++; }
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
  const NEW = [...MADE_PARTS.holding, ...MADE_PARTS.weld, 'made-mill-head', 'made-mill-head-2', 'made-mill-cutter', 'made-mill-drill', 'made-arc'];
  const picture = (t) => {
    const pose = poseAt(t);
    const places = NEW.map((name) => placeOf(name, pose));
    const paints = ['made-insert-tint', 'made-mount-tint', 'made-insert-light', 'made-mount-light'].map((name) => Array.from(paint(name, pose)).filter((u, i) => i % 53 === 0));
    const rod = spec('made-filler-rod'), out = new Float32Array(rod.vertices * 3), heat = new Float32Array(rod.vertices);
    rod.positions(pose, out, { tourHeat: { array: heat } });
    return { places, paints, arc: pose.arc, motionKey: pose.motionKey, rod: Array.from(out).filter((u, i) => i % 17 === 0), heat: Array.from(heat).filter((u, i) => i % 7 === 0) };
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
