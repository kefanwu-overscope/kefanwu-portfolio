// How the scanner's tour moves its model (seven-tours-20261223): one pose from the tour's channels, for every part of the package
// scanner-20261223/ and for the separate pieces (project-model-tour-scanner-20261223.js, the beats, asks for them by name).
// Lengths are millimetres in the CAD's axes: x to the right, y up, z towards the viewer; studio-scanner-motion-20261223.js holds the
// machine's own movement (gantry, carriage, screws, belt, sleeves, servos, levers, stop cap, fans) and turns them into model units.
//
// Everything follows the channels alone, so a seek lands on the same picture from either side; at the channels' rest values every part
// is where the package has it, to the bit.
import { closedBodies } from './project-model-tour-20261221.js';
import { BENDING, REST, UNITS_PER_MM as S, beltPoints, deform, rideOf, toModel } from './studio-scanner-motion-20261223.js';
import { CIRCUIT_PARTS, CIRCUIT_REST, circuitPiece, circuitSpecs, circuitWire, isLaid, laidPart, laidPoint } from './project-model-tour-scanner-circuit-20261224.js'; // the electronics' boards and wires, in their box and laid out flat

export const cad = toModel; // a point in the CAD's millimetres, in the model's units
const DEG = Math.PI / 180, clamp01 = (v) => Math.min(1, Math.max(0, v)), smooth = (v) => { const u = clamp01(v); return u * u * u * (u * (6 * u - 15) + 10); };
const times = ([ax, ay, az, aw], [bx, by, bz, bw]) => [aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz];
const turned = ([x, y, z, w], [a, b, c]) => { const u = 2 * (y * c - z * b), v = 2 * (z * a - x * c), t = 2 * (x * b - y * a); return [a + w * u + y * t - z * v, b + w * v + z * u - x * t, c + w * t + x * v - y * u]; };
const about = ([x, y, z], angle) => { const s = Math.sin(angle / 2); return [x * s, y * s, z * s, Math.cos(angle / 2)]; };
const step = ([x, y, z]) => [S * x, -S * z, S * y]; // a way in millimetres, in model units
const FLAT = [Math.SQRT1_2, 0, 0, Math.SQRT1_2]; // the CAD's axes in the model's

// ---- the channels ----
// lift, across: the gantry's height and the carriage's way (mm); tilt, pan: the head's two servos (degrees); press: the stop cap; fans:
// turns; open: 0 whole to 1 opened (the first beat); frame, box: the clocks of the two making beats in seconds (BUILT: all done long ago);
// wrap: the sensor's cable, 0 none to 1 whole, out of the box; ring, target, rule, board: 1 while a piece is on the stage, with its
// place (ringIn, targetAt; board: the electronics on their way into the box); object: the ring where the live scan has it (OBJECT); scan: how far that scan has come, in rows.
export const BUILT = 100;
export const RESTING = Object.freeze({ lift: 0, across: 0, tilt: 0, pan: 0, press: 0, fans: 0, open: 0, frame: BUILT, box: BUILT, wrap: 1, scan: 0, object: 0, ring: 0, ringIn: 0, target: 0, targetAt: 120, rule: 0, board: 0, ...CIRCUIT_REST });
// The head leans a little in the published pose; this tilt levels the beam.
export const LEVEL = -Math.atan2(0.1308, 0.9914) / DEG;

// ---- what goes together ----
const both = (make) => ['left', 'right'].flatMap(make);
const side = (name) => (name.endsWith('right') ? 1 : -1);
// Units: parts that keep together whenever the scanner is taken apart. By group, but for these:
const OWN_UNIT = { ...Object.fromEntries(['lower_clamp', 'side_screws', 'side_nuts'].flatMap((name) => ['left', 'right'].map((end) => [`${name}_${end}`, `clamp_${end}`]))), truss_screws: 'truss', back_plate_screw: 'box_screw', vent_ties: 'ties' };
const UNIT = { base: 'base', tower_left: 'tower_left', tower_right: 'tower_right', switch_height: 'switch_height', lever_height: 'switch_height', switch_across: 'switch_across', lever_across: 'switch_across',
  rods: 'rods', screw_left: 'rods', screw_right: 'rods', top_left: 'top_left', top_right: 'top_right', side_left: 'plate_left', side_right: 'plate_right', truss: 'truss',
  gantry: 'gantry', pulley: 'gantry', idler: 'gantry', belt: 'gantry', carriage: 'gantry', tilt: 'gantry', head: 'gantry',
  wires: 'wires', sleeve_motor: 'wires', sleeve_sensor: 'cable', box: 'shell', box_shade: 'shell', foil_front: 'foil_front', foil_left: 'foil_left', foil_right: 'foil_right', box_back: 'back',
  supply: 'supply', supply_fan: 'supply', stop: 'stop', stop_cap: 'stop' };
export const unitOf = (name, group) => OWN_UNIT[name] || UNIT[group];

// ---- the first beat: opened along the ways the parts come off (tools/model-tour/scanner-tour/clearance.mjs) ----
// A way is legs [from, to, [x, y, z]] in shares of `open`, one after the other, in the order in which it comes apart.
const MOVING = [[0.3, 0.5, [0, 30, 0]], [0.46, 0.96, [0, 0, 150]]];
export const OPEN = Object.freeze({
  truss: [[0, 0.24, [0, 0, -60]], [0.2, 0.54, [0, 104, 0]]], // (over the side plates before they come back)
  top_left: [[0.14, 0.42, [0, 44, 0]], ...MOVING], top_right: [[0.14, 0.42, [0, 44, 0]], ...MOVING],
  rods: MOVING, gantry: MOVING,
  plate_left: [[0.44, 0.72, [0, 0, -84]], [0.67, 1, [-95, 0, 0]]], plate_right: [[0.44, 0.72, [0, 0, -84]], [0.67, 1, [95, 0, 0]]],
  ...Object.fromEntries(['shell', 'foil_front', 'foil_left', 'foil_right', 'back', 'box_screw', 'ties'].map((unit) => [unit, [[0.3, 0.56, [0, 44, 0]], [0.5, 1, [0, 0, -140]]]])),
});

// ---- the frame's assembly: [when it starts, when it is home, legs on the way in as they come off again] on the `frame` clock ----
// One tower with what is fastened to it, its side plate, the same on the right, the rods and lead screws, the gantry wound down them, the rest.
const LEFT = { tower: [0.1, 0.95], plate: [1.6, 2.6] }, RIGHT = { tower: [2.95, 3.65], plate: [3.35, 4.1] }, TOPS = [7.1, 7.8];
export const FRAME = Object.freeze({
  base: { at: [-1, -0.5], way: [] },
  ...Object.fromEntries(['tower_left', 'clamp_left', 'switch_height', 'switch_across'].map((unit) => [unit, { at: LEFT.tower, way: [[0, 1, [0, 190, 0]]] }])),
  ...Object.fromEntries(['tower_right', 'clamp_right'].map((unit) => [unit, { at: RIGHT.tower, way: [[0, 1, [0, 190, 0]]] }])),
  plate_left: { at: LEFT.plate, way: [[0, 1, [0, 0, -190]]] }, plate_right: { at: RIGHT.plate, way: [[0, 1, [0, 0, -170]]] },
  rods: { at: [3.9, 4.75], way: [[0, 1, [0, 250, 0]]] },
  gantry: { at: [4.55, 5.4], way: [[0, 1, [0, 150, 0]]] }, // (down to where its nuts meet the lead screws' ends, WOUND; from there the screws take it)
  top_left: { at: TOPS, way: [[0, 1, [0, 120, 0]]] }, top_right: { at: TOPS, way: [[0, 1, [0, 120, 0]]] },
  truss: { at: [7.5, 8.3], way: [[0, 1, [0, 0, -140]]] },
  supply: { at: [7.8, 8.65], way: [[0, 1, [0, 130, 0]]] }, stop: { at: [8.0, 8.8], way: [[0, 1, [0, 110, 0]]] },
});
// The gantry's height at which its brass nuts stand on the ends of the lead screws, mm (above its travel: the top clamps are not on yet).
export const WOUND = 112;
// The clock at which the frame is whole.
export const FRAME_DONE = 9;

// ---- the electronics box: built behind the frame, then set in its place, on the `box` clock ----
const ALOFT = [0, 46, -165], SETTLE = [[0, 0.34, [0, 46, 0]], [0.28, 1, [0, 0, -165]]], SEAT = [6.5, 7.45];
export const BOX = Object.freeze({
  shell: { at: [0, 0.9], way: [[0, 1, [0, 0, -60]]] },
  back: { at: [2.55, 3.45], way: [[0, 1, [0, 0, -120]]] },
  foil_left: { at: [3.85, 4.65], way: [[0, 1, [-80, 0, 0]]] }, foil_right: { at: [3.85, 4.65], way: [[0, 1, [80, 0, 0]]] },
  foil_front: { at: [4.75, 5.55], way: [[0, 1, [0, 0, 90]]] },
  ties: { at: [6.15, 6.6], way: [[0, 1, [0, 24, 0]]] },
  box_screw: { at: [7.45, 7.95], way: [[0, 1, [0, 26, 0]]], alone: true },
});
const FOLD = { foil_left_top: [4.45, 5.2], foil_right_top: [4.45, 5.2], foil_front_top: [5.35, 6.2] };
// The hinges the foil's top laps fold about, and how far up they stand before: [a point, the axis, degrees].
const LAPS = Object.freeze({ foil_left: [[184.6, 146, 0], [0, 0, 1], 90], foil_right: [[344.9, 146, 0], [0, 0, 1], -90], foil_front: [[0, 146.6, 71.4], [1, 0, 0], 90] });

// ---- single screws ----
// Every screw comes with the part it goes through, started in its hole, and is turned home when that part is in its place: none waits in the
// air. By the place of its middle: the way it still stands out, when it is turned home on which clock, the part it comes with (`unit`), and
// for a nut, `with` the part it sits in. `from`: when that part appears, if it is not the one this whole list appears with (the lower clamp).
const screwsOf = (sign) => { const { tower, plate } = sign < 0 ? LEFT : RIGHT, down = [tower[1] - 0.05, tower[1] + 0.65], in_ = [plate[1] - 0.05, plate[1] + 0.6]; return {
  // (the side plates' clamps: the lower clamp is on its tower by the two along z; the one along y goes into the base; those along x go through the
  // plate from inside, below into the lower clamp's nuts, at the top into the top clamp's; the upper clamp comes on its plate)
  [`side_screws_${sign < 0 ? 'left' : 'right'}`]: ({ size: [sx, sy], mid: [, y] }) => (sy > 12 ? { way: [0, 8, 0], at: down, unit: 'clamp' } : sx < 12 ? { way: [0, 0, 0], at: [0, 0.1], unit: 'clamp' }
    : { way: y > 200 && y < 300 ? [0, 0, 0] : [-sign * 11, 0, 0], at: y > 300 ? [TOPS[1] - 0.05, TOPS[1] + 0.55] : in_, unit: 'plate', from: plate[0] }),
  [`side_nuts_${sign < 0 ? 'left' : 'right'}`]: ({ mid: [, y] }) => ({ way: [0, 0, 0], at: [0, 0.1], unit: 'clamp', ...(y > 300 ? { with: 'top', from: TOPS[0] } : y > 200 ? { with: 'plate', from: plate[0] } : {}) }),
  [`housing_bolts_${sign < 0 ? 'left' : 'right'}`]: ({ mid: [x] }) => ({ way: [0, 8, 0], at: down.map((v) => v + 0.08 * (Math.round(x) % 3)), unit: 'tower' }),
}; };
const SCREWS = { ...screwsOf(-1), ...screwsOf(1), truss_screws: ({ mid: [x, , z] }) => (z > 90 ? { way: [0, 0, 0], at: [0, 0.1], unit: 'truss', with: x < 265 ? 'plate_left' : 'plate_right' } : { way: [0, 0, -12], at: [8.25, 8.85], unit: 'truss' }),
  back_fan_screws: () => ({ way: [0, 0, -14], at: [3.4, 4.05], unit: 'back', clock: 'box' }) };
// (the unit of a screw's part: where the part's own node goes, a body of another unit is moved back from it)
export const SCREW_PARTS = Object.freeze(Object.keys(SCREWS));

// ---- ways ----
const wayAt = (legs, u) => legs.reduce((sum, [from, to, way]) => { const v = smooth((u - from) / (to - from)); return v ? sum.map((x, k) => x + v * way[k]) : sum; }, [0, 0, 0]);
// How far from home a clock's piece is: 1 before it starts, 0 from when it is there.
const left = ([from, to], clock) => 1 - clamp01((clock - from) / (to - from));
// Where a unit is, mm from its place, and whether it is on the stage yet.
export function unitAt(unit, channels) {
  const { open = 0, frame = BUILT, box = BUILT } = channels, item = FRAME[unit] || BOX[unit];
  let offset = open > 0 && OPEN[unit] ? wayAt(OPEN[unit], open) : [0, 0, 0], shown = true;
  const add = (way) => { offset = offset.map((v, k) => v + way[k]); };
  if (FRAME[unit] && frame < BUILT) { const u = left(item.at, frame); add(wayAt(item.way, u)); shown = frame >= item.at[0]; }
  else if (BOX[unit] && box < BUILT) { add(wayAt(item.way, left(item.at, box))); shown = box >= item.at[0]; if (!item.alone) add(wayAt(SETTLE, left(SEAT, box))); }
  else if (unit === 'wires' && box < BUILT) shown = false;
  return { offset, shown };
}
const unitName = (unit, name) => (['clamp', 'plate', 'tower', 'top'].includes(unit) ? `${unit}_${name.endsWith('right') ? 'right' : 'left'}` : unit);

// ---- the separate pieces (loaded after the start) ----
// The ring stands on its stem in the scan's field, in front of the sensor: 300 mm from it, as the page has it.
export const RING = Object.freeze({ x: 256, z: 516, radius: 57, middle: 112.5 });
// The same ring as the live scan finds it (project-model-tour-scanner-live-20261224.js): the published picture has the ring's middle 69 mm
// along and 81.5 mm above the corner where the scan starts, so with both axes home it stands here, on the floor, its stem that much longer.
export const OBJECT = Object.freeze({ x: 265.9, z: 516, radius: 57, middle: 127.8, stem: 24.9 });
// The sensor's lens with the head level, at rest: where a beam starts and the target's distance is counted from.
export const LENS = Object.freeze([194.5, 129.5, 209.5]);
export const LENS_LEVEL = Object.freeze([194.5, 134.3, 216]);
// The flat target stands in front of the carriage 60 mm along its way.
const TARGET_X = LENS[0] + 60, FLOOR = -9.6; // (the scanner's rubber feet stand 9.6 mm under its board)
// The rule lies on the floor beside the target, on the side it is looked at from.
const RULE_X = 155;
const PIECES = ['ring', 'object', 'target', 'rule'];
const upright = (yaw = 0, pitch = 0) => times(times(about([0, 0, 1], yaw * DEG), about([1, 0, 0], pitch * DEG)), FLAT); // CAD axes, turned about up and then about x
function pieceAt(name, c) {
  if (name === 'ring') return c.ring > 0 ? { position: cad([RING.x, 0, RING.z + 190 * (1 - smooth(c.ringIn))]), quaternion: upright(180), visible: true, opacity: smooth(c.ringIn * 2.2) * Math.min(1, c.ring) } : null;
  if (name === 'object') return c.object > 0 ? { position: cad([OBJECT.x, FLOOR, OBJECT.z]), quaternion: upright(180), visible: true, fade: { focus: cad([OBJECT.x, OBJECT.middle, OBJECT.z]), near: 1e6, far: 2e6, presence: Math.min(1, c.object) } } : null; // (it whitens whole: seen through, its tapes would show behind the card)
  if (name === 'target') return c.target > 0 ? { position: cad([TARGET_X, FLOOR, LENS_LEVEL[2] + c.targetAt]), quaternion: upright(180), visible: true, opacity: Math.min(1, c.target) } : null;
  if (name === 'rule') return c.rule > 0 ? { position: cad([RULE_X, FLOOR, LENS_LEVEL[2]]), quaternion: upright(-90), visible: true, opacity: Math.min(1, c.rule) } : null;
  return null;
}
// The electronics' way into the box, all along the way they go in: from beyond the stage's edge to behind it, then in. How far off they are, mm, or null when nothing of them is shown.
function boardAt(c) {
  if (!(c.board > 0) || c.box >= CLOSED) return null;
  const u = c.box, far = 1 - smooth((u + 0.2) / 1.35), out = 1 - smooth((u - 1.6) / (BOARD_IN[1] - 1.6)), [x, y, z] = ALOFT;
  return { off: [x, y, z - 118 * out - 460 * far], opacity: smooth((u - 0.3) / 0.2) };
}
const BOARD_IN = [1.6, 2.55], CLOSED = 6.4; // (from then on the foil is round the box and nothing of the board can be seen)

// ---- parts whose own points move ----
// The belt has more corners than its line has points: which point each corner is on is found once, from the model as it lies.
const maps = new Map();
function cornersOf(name, rest) {
  let map = maps.get(rest);
  if (map) return map;
  const points = deform(name, REST), cell = 0.0006, grid = new Map(), key = (x, y, z) => (x * 16384 + y) * 16384 + z, at = (v) => Math.round(v / cell) + 8192; // (a number for a key: this runs while the page still loads)
  for (let i = 0; i < points.length; i += 3) { const k = key(at(points[i]), at(points[i + 1]), at(points[i + 2])); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(i); }
  map = new Uint32Array(rest.length / 3);
  for (let v = 0; v < rest.length; v += 3) {
    let best = -1, near = Infinity;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) for (const i of grid.get(key(at(rest[v]) + a, at(rest[v + 1]) + b, at(rest[v + 2]) + c)) || []) {
      const d = (points[i] - rest[v]) ** 2 + (points[i + 1] - rest[v + 1]) ** 2 + (points[i + 2] - rest[v + 2]) ** 2;
      if (d < near) { near = d; best = i; }
    }
    if (best < 0) throw new Error(`Scanner tour: a corner of ${name} is on none of its points.`);
    map[v / 3] = best;
  }
  maps.set(rest, map);
  return map;
}
const machine = (c) => ({ lift: c.lift, across: c.across, tilt: c.tilt * DEG, pan: c.pan * DEG, press: c.press, fans: c.fans * 2 * Math.PI });
const scratch = [];
const RINGS = 72;
const bends = Object.fromEntries(BENDING.map((name) => {
  const sleeve = name.startsWith('sleeve'), belt = name === 'belt', lead = !sleeve && !belt, cable = name === 'sleeve_sensor';
  return [name, {
    changed: ({ channels: c }) => (belt ? `${c.across}` : lead ? `${c.tilt},${c.pan}` : `${c.lift},${c.across},${cable ? `${c.tilt},${c.pan},${c.wrap}` : ''}`),
    write({ channels: c }, position, rest) {
      const wrap = cable ? c.wrap : 1;
      if (belt) cornersOf(name, rest.position); // (at the first picture, still under the cover, and not on the belt's first move)
      if (belt ? !c.across : lead ? !c.tilt && !c.pan : !c.lift && !c.across && !(cable && (c.tilt || c.pan || wrap < 1))) return false;
      const points = deform(name, machine(c), scratch);
      if (belt) { const map = cornersOf(name, rest.position); for (let v = 0; v < map.length; v++) { const i = map[v]; position[3 * v] = points[i]; position[3 * v + 1] = points[i + 1]; position[3 * v + 2] = points[i + 2]; } return true; }
      position.set(points);
      // (the cable laid from the box's opening on: the rings it has not reached lie at its end)
      if (wrap < 1) {
        const sides = points.length / 3 / RINGS, end = (1 - wrap) * (RINGS - 1), k = Math.min(RINGS - 2, Math.floor(end)), f = end - k;
        for (let ring = 0; ring <= k; ring++) for (let v = 0; v < 3 * sides; v++) position[3 * sides * ring + v] = points[3 * sides * k + v] * (1 - f) + points[3 * sides * (k + 1) + v] * f;
      }
      return true;
    },
  }];
}));
// Screws that are one part: each is a body of its own, found once, and goes its own way.
const inCad = (rest, v) => [rest[3 * v] / S, rest[3 * v + 2] / S, -rest[3 * v + 1] / S]; // (without the assembly's origin: for sizes and middles, see below)
const ORIGIN = toModel([0, 0, 0]);
const bodies = new Map();
function screwsIn(name, rest) {
  let list = bodies.get(rest.position);
  if (list) return list;
  list = closedBodies(rest.position, rest.index).map(({ vertices }) => {
    const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
    for (const v of vertices) { const p = inCad(rest.position, v), o = [ORIGIN[0] / S, ORIGIN[2] / S, -ORIGIN[1] / S]; for (let k = 0; k < 3; k++) { low[k] = Math.min(low[k], p[k] - o[k]); high[k] = Math.max(high[k], p[k] - o[k]); } }
    const mid = low.map((v, k) => (v + high[k]) / 2), size = low.map((v, k) => high[k] - v);
    return { vertices, mid, ...SCREWS[name]({ mid, size }) };
  });
  bodies.set(rest.position, list);
  return list;
}
const TURNS = 2.5; // of a screw on its last millimetres (a sign that it is turned; real ones take more)
const turning = Object.fromEntries(SCREW_PARTS.map((name) => [name, {
  changed: ({ channels: c }) => (name === 'back_fan_screws' ? `${c.box < 5 ? c.box : BUILT}` : c.frame < BUILT ? `${c.frame}` : `${c.open},${BUILT}`),
  write({ channels: c }, position, rest, normal) {
    const { position: P, normal: N } = rest, list = screwsIn(name, rest), home = unitName(list.length ? ownUnit(name) : '', name), base = unitAt(home, c).offset;
    let moved = false;
    for (const body of list) {
      const clock = body.clock === 'box' ? c.box : c.frame, there = body.from === undefined || clock >= BUILT ? 1 : clamp01((clock - body.from) / 0.25), unit = unitName(body.with || body.unit, name), at = unitAt(unit, c).offset;
      const u = clock < BUILT ? left(body.at, clock) : 0, away = smooth(u), way = body.way.map((v, k) => v * away + at[k] - base[k]), spin = u > 0 && u < 1 && Math.hypot(...body.way) ? -TURNS * 2 * Math.PI * Math.min(1, u * 1.6) : 0;
      if (!spin && there === 1 && !way.some(Boolean)) { for (const v of body.vertices) for (let k = 3 * v; k < 3 * v + 3; k++) { position[k] = P[k]; normal[k] = N[k]; } continue; }
      moved = true;
      const m = step(way), l = Math.hypot(...body.way) || 1, q = about(step(body.way).map((v) => v / S / l), spin), o = toModel(body.mid);
      for (const v of body.vertices) {
        const i = 3 * v, p = spin || there < 1 ? turned(q, [P[i] - o[0], P[i + 1] - o[1], P[i + 2] - o[2]]).map((x) => x * there) : null, n = spin ? turned(q, [N[i], N[i + 1], N[i + 2]]) : null;
        for (let k = 0; k < 3; k++) { position[i + k] = (p ? p[k] + o[k] : P[i + k]) + m[k]; normal[i + k] = n ? n[k] : N[i + k]; }
      }
    }
    return moved ? 'normals' : false;
  },
}]));
// The top laps' inner faces and rounded edges are drawn with the sheets' walls: while a lap stands up, their points beyond its fold stand with it.
const BEYOND = Object.freeze({ foil_left: ([x, y]) => x > 185.3 && y > 146.5, foil_right: ([x, y]) => x < 344.3 && y > 146.5, foil_front: ([, y, z]) => z < 71 && y > 144.3 });
const lapPoints = new Map();
function beyondFold(unit, rest) {
  let list = lapPoints.get(rest);
  if (!list) { list = []; for (let v = 0; v < rest.length / 3; v++) if (BEYOND[unit]([(rest[3 * v] - ORIGIN[0]) / S, (rest[3 * v + 2] - ORIGIN[2]) / S, -(rest[3 * v + 1] - ORIGIN[1]) / S])) list.push(v); lapPoints.set(rest, list); }
  return list;
}
const folding = Object.fromEntries(Object.keys(LAPS).flatMap((unit) => [unit, `${unit}_inner`].map((name) => [name, {
  changed: ({ channels: c }) => `${c.box < BUILT ? left(FOLD[`${unit}_top`], c.box) : 0}`,
  write({ channels: c }, position, { position: P, normal: N }, normal) {
    const lap = lapAt(`${unit}_top`, unit, c);
    if (!lap) return false;
    position.set(P); normal.set(N);
    for (const v of beyondFold(unit, P)) {
      const i = 3 * v, p = turned(lap.q, [P[i] - lap.pivot[0], P[i + 1] - lap.pivot[1], P[i + 2] - lap.pivot[2]]), n = turned(lap.q, [N[i], N[i + 1], N[i + 2]]);
      for (let k = 0; k < 3; k++) { position[i + k] = p[k] + lap.pivot[k]; normal[i + k] = n[k]; }
    }
    return 'normals';
  },
}])));
const ownUnit = (name) => (name.startsWith('side_') ? 'clamp' : name.startsWith('housing_') ? 'tower' : name === 'truss_screws' ? 'truss' : 'back');

// ---- the rig ----
const HIDDEN = Object.freeze({ position: [0, 0, 0], quaternion: [0, 0, 0, 1], visible: false });
const AT_REST = (ride) => !ride.shift.some(Boolean) && ride.turn[3] === 1;
function rideAt(pose, name) {
  let ride = pose.rides[name];
  if (!ride) {
    const { turn, pivot, shift } = rideOf(name, pose.machine);
    ride = pose.rides[name] = AT_REST({ turn, shift }) ? { still: true } : { q: [turn[0], -turn[2], turn[1], turn[3]], pivot: toModel(pivot), shift: step(shift) };
  }
  return ride;
}
function unitPlace(pose, unit) { return pose.units[unit] || (pose.units[unit] = (() => { const { offset, shown } = unitAt(unit, pose.channels); return { shown, shift: offset.some(Boolean) ? step(offset) : null, offset }; })()); }
// A lap of foil that still stands up, about its hinge.
function lapAt(name, group, c) {
  const window = FOLD[name], [point, axis, degrees] = LAPS[group], u = window && c.box < BUILT ? left(window, c.box) : 0;
  return u ? { q: about(step(axis).map((v) => v / S), degrees * smooth(u) * DEG), pivot: toModel(point) } : null;
}
export const RIG = Object.freeze({
  channels: Object.freeze(Object.keys(RESTING)),
  reshape: Object.freeze({ ...bends, ...turning, ...folding }),
  placed: true, deferParts: true, precompile: true, // (the see-through copies ready before a beat fades the whole scanner)
  prepare(manifest) {
    const look = manifest.source?.look;
    if (manifest.project !== 'scanner' || !look?.rides) throw new Error('Scanner tour: not the scanner model of 2026-12-23.');
    const parts = new Map(manifest.nodes.map((node) => [node.name, { ride: 'fixed', unit: unitOf(node.name, node.group), group: node.group }]));
    for (const [ride, names] of Object.entries(look.rides)) for (const name of names) parts.get(name).ride = ride;
    for (const [name, { unit }] of parts) if (!unit) throw new Error(`Scanner tour: part ${name} belongs nowhere.`);
    return { parts, groups: {} };
  },
  pose(state, { channels = {}, assets = null } = {}) {
    const c = { ...RESTING, ...channels };
    return { channels: c, machine: machine(c), assets, rides: {}, units: {}, boards: boardAt(c), wheel: 0, key: Object.values(c).join() };
  },
  transform(state, pose, part) {
    const own = state.parts.get(part.name), c = pose.channels;
    if (!own) return (PIECES.includes(part.name) ? pieceAt(part.name, c) : circuitPiece(part.name, c, pose.boards) || circuitWire(part.name, c, pose.boards)) || HIDDEN;
    if (isLaid(part.name, c)) return laidPart(part, own.ride, c, pose.machine);
    const { shown, shift } = unitPlace(pose, own.unit), ride = rideAt(pose, own.ride);
    if (!shown || (own.group === 'box_shade' && c.box < 5) || (part.name === 'sleeve_sensor' && !(c.wrap > 0))) return HIDDEN;
    let { position, quaternion } = part;
    if (!ride.still) { position = turned(ride.q, position.map((v, k) => v - ride.pivot[k])).map((v, k) => v + ride.pivot[k] + ride.shift[k]); quaternion = times(ride.q, quaternion); }
    const lap = c.box < BUILT && FOLD[part.name] ? lapAt(part.name, own.group, c) : null;
    if (lap) { position = turned(lap.q, position.map((v, k) => v - lap.pivot[k])).map((v, k) => v + lap.pivot[k]); quaternion = times(lap.q, quaternion); }
    if (shift) position = position.map((v, k) => v + shift[k]);
    return { position, quaternion, visible: true };
  },
  // Where a point of a part goes with it (model units).
  carry(state, pose, group, point, name) {
    const own = state.parts.get(name) || [...state.parts.values()].find((part) => part.group === group);
    if (!own) return point;
    if (isLaid(name, pose.channels)) return laidPoint(name, own.ride, pose.channels, pose.machine, point);
    const ride = rideAt(pose, own.ride), { shift } = unitPlace(pose, own.unit);
    let p = point;
    if (!ride.still) p = turned(ride.q, p.map((v, k) => v - ride.pivot[k])).map((v, k) => v + ride.pivot[k] + ride.shift[k]);
    return shift ? p.map((v, k) => v + shift[k]) : p;
  },
  points: {
    lens: (state, pose) => toModel(lensAt(pose).at),
    spot: (state, pose) => toModel(spotAt(pose)),
    straight: (state, pose) => { const level = { ...pose, machine: { ...pose.machine, pan: 0 } }, { at } = lensAt(level); return toModel(spotAt(level).map((v, k) => at[k] + (v - at[k]) * 0.66)); }, // on its way with the head not turned aside
    origin: (state, pose) => { const { at, way } = lensAt(pose); return toModel(at.map((v, k) => v + way[k] * 38)); }, // a little before the lens
    // (the live scan: where the beam crosses the object's face, card or none, and where one that passes it is given up)
    plane: (state, pose) => { const { at, way } = lensAt(pose); return toModel(at.map((v, k) => v + way[k] * (OBJECT.z - 2 - at[2]) / way[2])); },
    beyond: (state, pose) => { const { at, way } = lensAt(pose); return toModel(at.map((v, k) => v + way[k] * (BACKDROP - at[2]) / way[2])); },
    carriage: (state, pose) => toModel([181 + pose.channels.across, 200 + pose.channels.lift, 150]),
  },
  procedural: Object.freeze(circuitSpecs()),
});
// The beam: where it leaves the lens and which way it goes, mm.
const lensAt = ({ machine: pose }) => {
  const { turn, pivot, shift } = rideOf('pan', pose), go = (v) => turned(turn, v);
  return { at: go(LENS.map((v, k) => v - pivot[k])).map((v, k) => v + pivot[k] + shift[k]), way: go([0, -0.1308, 0.9914]) };
};
export const BACKDROP = 590; // how far a beam that meets nothing is drawn (its end has no meaning)
function spotAt(pose) {
  const { at, way } = lensAt(pose), c = pose.channels, on = (z) => at.map((v, k) => v + way[k] * (z - at[2]) / way[2]);
  if (c.target > 0.5) { const p = on(LENS_LEVEL[2] + c.targetAt - 4); return Math.abs(p[0] - TARGET_X) < 85 && p[1] < 150 ? p : on(BACKDROP); }
  if (c.ring > 0.5) { const p = on(RING.z - 2); return cardAt(RING.x - p[0], p[1]) ? p : on(BACKDROP); }
  return on(BACKDROP);
}
// Whether the ring's cardboard is at (x from its middle on its own face, y above the board): its rim, its three spokes and its stem, as plain
// shapes fitted to the piece (they agree with it at 96 of 100 places).
// The same for a head that is not turned aside, its beam level: from the lens to a plane z before the scanner, for lines that stay behind.
export const beamFrom = (across, lift, z) => [LENS_LEVEL, [LENS_LEVEL[0], LENS_LEVEL[1], z]].map(([x, y, w]) => toModel([x + across, y + lift, w]));
export const objectAt = (x, y) => (Math.abs(x) < 14 && y > FLOOR && y < 60) || cardAt(x, y - OBJECT.middle + RING.middle); // (the same for the live scan's ring)
export function cardAt(x, y) {
  const dy = y - RING.middle, r = Math.hypot(x, dy);
  if (Math.abs(x) < 14 && y > 0 && y < 60) return true;
  if (r > RING.radius) return false;
  if (r > 47 || r < 11) return true;
  return [99, 226, 325].some((degrees) => { const a = degrees * DEG, along = x * Math.cos(a) + dy * Math.sin(a), off = Math.abs(x * Math.sin(a) - dy * Math.cos(a)); return along > 0 && off < 7 - 0.12 * (r - 30); });
}

// ---- the pieces' files and finishes ----
const FINISHES = Object.freeze({
  'Plain cardboard': [[0.2705, 0.1746, 0.0887], 0.88, 0], 'Cardboard, cut edge': [[1, 1, 1], 0.86, 0, true], 'Black tape': [[0.0144, 0.0144, 0.016], 0.5, 0],
  'Plain steel rule': [[0.5841, 0.6038, 0.6105], 0.32, 0.8], 'Rule marks': [[0.013, 0.0137, 0.0144], 0.6, 0], 'Circuit boards and plastics': [[1, 1, 1], 0.46, 0, true], 'Circuit metal': [[1, 1, 1], 0.3, 0.85, true],
});
// Plain cardboard's face, a little greyer than its plain colour: soft clouds, fibres and flecks in its paper; each fades out before it is finer
// than a pixel. (the files' positions are fiftieths of a millimetre)
const GRAIN = `
varying vec2 vCard;
float cardHash(vec2 p) { p = fract(p * vec2(0.1031, 0.1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float cardNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(cardHash(i), cardHash(i + vec2(1.0, 0.0)), f.x), mix(cardHash(i + vec2(0.0, 1.0)), cardHash(i + vec2(1.0, 1.0)), f.x), f.y) - 0.5; }
`;
function grain(shader) {
  shader.vertexShader = shader.vertexShader.replace('void main() {', 'varying vec2 vCard;\nvoid main() {')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvCard = vec2(position.x + 0.7 * position.z, position.y) * 0.02;');
  shader.fragmentShader = shader.fragmentShader.replace('void main() {', `${GRAIN}\nvoid main() {`)
    .replace('#include <color_fragment>', `#include <color_fragment>
	vec2 cardAt = mat2(0.985, 0.174, -0.174, 0.985) * vCard;
	float cardFine = length(fwidth(vCard));
	diffuseColor.rgb *= vec3(0.89, 0.97, 1.22) * (1.0 + 0.09 * cardNoise(cardAt * vec2(0.11, 0.3)) * (1.0 - smoothstep(1.2, 3.0, cardFine))
		+ 0.12 * cardNoise(cardAt * vec2(0.55, 1.1) + 17.0) * (1.0 - smoothstep(0.35, 0.9, cardFine)) + 0.2 * cardNoise(cardAt * vec2(1.7, 2.6) + 41.0) * (1.0 - smoothstep(0.16, 0.42, cardFine)));`);
}
const box = (x0, y0, z0, x1, y1, z1) => [x0, x1].flatMap((x) => [y0, y1].flatMap((y) => [z0, z1].map((z) => [x, y, z]))); // a piece's corners, its own millimetres
export const RULE = Object.freeze([[RULE_X - 15, FLOOR, 211], [RULE_X + 15, FLOOR, 821]]); // two of its corners
export const ASSETS = Object.freeze({
  base: 'assets/model-tour/scanner-20261223/', wait: 1500, sets: [['targets', 'object'], ['circuit']],
  files: { targets: { file: 'targets.13a44ff6c28918ff.glb.gz', scale: S }, object: { file: 'object.0e21d78941792dee.glb.gz', scale: S }, circuit: { file: 'circuit.af84a431c502e236.glb.gz', scale: S } },
  parts: [
    { name: 'ring', file: 'targets', node: 'ring', frame: box(-57, 0, -3, 57, 169, 3) }, { name: 'object', file: 'object', node: 'object', material: { machine: true }, frame: box(-57, 0, -3, 57, 194, 3) }, { name: 'target', file: 'targets', node: 'target', frame: box(-75, 0, -20, 75, 160, 20) },
    { name: 'rule', file: 'targets', node: 'rule', frame: box(0, 0, 0, 610, 1, 30) },
    ...CIRCUIT_PARTS.map(({ name, node }) => ({ name, file: 'circuit', node, frame: box(-24, 0, -24, 24, 20, 24) })),
  ],
  finish: ({ THREE }) => {
    const made = new Map();
    return {
      get(name) {
        const own = FINISHES[name];
        if (own && !made.has(name)) made.set(name, new THREE.MeshPhysicalMaterial({ name, color: new THREE.Color().setRGB(...own[0]), roughness: own[1], metalness: own[2], vertexColors: Boolean(own[3]) }));
        if (own && name === 'Plain cardboard' && made.get(name).onBeforeCompile !== grain) { made.get(name).onBeforeCompile = grain; made.get(name).customProgramCacheKey = () => 'scanner-cardboard'; }
        return made.get(name) || null;
      },
      dispose() { for (const material of made.values()) material.dispose(); made.clear(); },
    };
  },
});
