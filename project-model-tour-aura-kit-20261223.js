// The AURA front swerve module's numbers and how it moves (seven-tours-20261223): plain numbers, no files, no three.js, so that the package's builder
// (tools/aura-20261223/), its checks and the page's tour (project-model-tour-aura-20261223.js) all run the same module.
//
// ==== chains ====
// Roller chains that really run. Every pin is exactly one pitch from the next, pins on a sprocket stand in its tooth gaps, and the loop
// closes with a whole, even number of links at any angle. No three.js here: the package's builder, its tests and a tour can all use it.
//
// A loop is a list of wheels, in the order the chain meets them running counter-clockwise in its own plane:
//   { x, y, r, press }  r: radius of the pin path; press: true for an idler that pushes on the loop from outside.
// `slack`: the number of the span (from that wheel to the next) that hangs in a shallow arc. Its curvature is what is solved so the
// loop closes; every other span is straight.
const TAU = 2 * Math.PI;
const wrap = (a) => a - TAU * Math.floor(a / TAU);
export const pitchRadius = (teeth, pitch) => pitch / (2 * Math.sin(Math.PI / teeth));

const point = ({ x, y }, s, heading) => [x + s * Math.sin(heading), y - s * Math.cos(heading)];
// From wheel A to wheel B: where the chain leaves A, how it runs, where it lands on B. curve 0: the common tangent.
function span(A, B, curve) {
  const s1 = A.press ? -A.r : A.r, s2 = B.press ? -B.r : B.r, dx = B.x - A.x, dy = B.y - A.y, D = Math.hypot(dx, dy), way = Math.atan2(dy, dx);
  if (Math.abs(curve) < 1e-7) { const heading = way - Math.asin((s2 - s1) / D); return { out: heading, into: heading, from: point(A, s1, heading), to: point(B, s2, heading) }; }
  const R = 1 / curve, a = Math.abs(R - s1), b = Math.abs(R - s2), along = (D * D + a * a - b * b) / (2 * D), off = Math.sqrt(Math.max(0, a * a - along * along)) * Math.sign(curve);
  const qx = A.x + (along * dx - off * dy) / D, qy = A.y + (along * dy + off * dx) / D;
  const heading = (W, s) => { const nx = (qx - W.x) / (R - s), ny = (qy - W.y) / (R - s); return Math.atan2(-nx, ny); };
  return { out: heading(A, s1), into: heading(B, s2), centre: { x: qx, y: qy }, R };
}
export function pathOf(wheels, { slack = -1, curve = 0 } = {}) {
  const n = wheels.length, spans = wheels.map((w, i) => span(w, wheels[(i + 1) % n], i === slack ? curve : 0)), pieces = [];
  let total = 0;
  const lay = (piece) => { piece.at = total; total += piece.long; pieces.push(piece); };
  wheels.forEach((w, i) => {
    const s = w.press ? -w.r : w.r, a = spans[(i + n - 1) % n].into, turn = w.press ? -wrap(a - spans[i].out) : wrap(spans[i].out - a);
    lay({ kind: 'arc', wheel: i, centre: w, s, a, long: Math.abs(s * turn) });
    const t = spans[i];
    if (t.centre) lay({ kind: 'arc', wheel: -1, centre: t.centre, s: t.R, a: t.out, long: Math.abs(t.R) * Math.abs(Math.atan2(Math.sin(t.into - t.out), Math.cos(t.into - t.out))) });
    else lay({ kind: 'line', wheel: -1, from: t.from, way: [Math.cos(t.out), Math.sin(t.out)], long: Math.hypot(t.to[0] - t.from[0], t.to[1] - t.from[1]) });
  });
  const at = (l) => {
    l -= total * Math.floor(l / total);
    let i = pieces.length - 1; while (i && pieces[i].at > l) i--;
    const p = pieces[i], d = l - p.at;
    return p.kind === 'line' ? [p.from[0] + p.way[0] * d, p.from[1] + p.way[1] * d] : point(p.centre, p.s, p.a + d / p.s);
  };
  return { pieces, total, at };
}
// Walk pin by pin: each next pin is the first point of the path one pitch away, as the crow flies.
function walk(path, start, pitch, links) {
  const places = [start]; let l = start, p = path.at(l);
  for (let i = 0; i < links; i++) {
    let next = l + pitch;
    for (let k = 0; k < 12; k++) { const q = path.at(next), d = Math.hypot(q[0] - p[0], q[1] - p[1]), off = pitch - d; next += off; if (Math.abs(off) < 1e-12) break; }
    l = next; p = path.at(l); places.push(l);
  }
  return places;
}
// The chain with one of its pins at angle `seat` (radians, from the first wheel's centre), closed by the slack span.
// Returns the pins (pin 0 is that one) and the curvature found, or null where no arc within `most` closes it.
export function closeLoop(wheels, { pitch, links, slack, seat, most = 0.02, sign = 1 }) {
  const start = (path) => { const arc = path.pieces.find((p) => p.wheel === 0); return arc.at + arc.s * wrap(seat + Math.PI / 2 - arc.a); };
  const left = (curve) => { const path = pathOf(wheels, { slack, curve: sign * curve }), l0 = start(path); return { path, l0, places: walk(path, l0, pitch, links), get over() { return this.places[links] - l0 - path.total; } }; };
  // (an arc that touches both wheels from outside cannot be tighter than the two of them set end to end)
  const A = wheels[slack], B = wheels[(slack + 1) % wheels.length], reach = Math.hypot(B.x - A.x, B.y - A.y) + (A.press ? -A.r : A.r) + (B.press ? -B.r : B.r);
  let low = 0, high = Math.min(most, 1.98 / reach), over = left(low).over, short = left(high).over, curve = low, found = null;
  if (over < 0 || short > 0) return null;
  // (false position, the end that does not move counted half each time, over the square of the curve, which the length goes by: about eight steps for a tenth of a nanometre)
  for (let k = 0, last = 0; k < 60; k++) {
    const a = low * low, b = high * high; curve = Math.sqrt(a + (b - a) * over / (over - short)); found = left(curve); const e = found.over;
    if (Math.abs(e) < 1e-10 || high - low < 1e-15) break;
    if (e > 0) { low = curve; over = e; if (last > 0) short /= 2; last = 1; } else { high = curve; short = e; if (last < 0) over /= 2; last = -1; }
  }
  const { path, places } = found;
  return { curve: sign * curve, path, pins: places.slice(0, links).map((l) => path.at(l)), places };
}

// ---- a pair of sprockets and their chain ----
// make({...}): `teeth` of the first wheel and of the wheel numbered `second`; `rest`: the first wheel's angle at which the package's
// chain was drawn. at(turn) gives, for the first wheel turned by `turn` radians from there: the pins of link 0, 1, 2 ... (each link keeps its number,
// so an inner link stays an inner link), and how far the second wheel has turned.
export function chainDrive({ wheels, pitch, links, slack, teeth, second, seat, most, sign }) {
  const step = TAU / teeth[0], seated = (turn) => { const k = Math.round(turn / step); return { k, seat: seat + turn - k * step }; };
  const angleOf = (pins, path, places) => {
    const arc = path.pieces.find((p) => p.wheel === second), middle = arc.at + arc.long / 2; let best = 0, near = Infinity;
    pins.forEach((_, i) => { const l = places[i] - path.total * Math.floor(places[i] / path.total), d = Math.abs(l - middle); if (d < near) { near = d; best = i; } });
    return Math.atan2(pins[best][1] - wheels[second].y, pins[best][0] - wheels[second].x);
  };
  const solve = (turn) => {
    const { k, seat: at } = seated(turn), found = closeLoop(wheels, { pitch, links, slack, seat: at, most, sign });
    if (!found) throw new Error(`the chain does not close at ${turn}`);
    return { k, ...found };
  };
  const zero = solve(0), gap = angleOf(zero.pins, zero.path, zero.places), own = TAU / teeth[1];
  return {
    pitch, links, wheels, teeth, gaps: [seat, gap],
    at(turn) {
      const { k, pins, path, places, curve } = solve(turn), expected = turn * teeth[0] / teeth[1], raw = angleOf(pins, path, places) - gap;
      // pin i of this walk is the chain's own pin i + k at rest: the chain has moved on by k pins
      const shift = ((k % links) + links) % links, own2 = expected + (raw - expected) - own * Math.round((raw - expected) / own);
      return { pins: pins.map((_, i) => pins[(i + shift) % links]), turns: [turn, own2], curve };
    },
  };
}
// Link i runs from pin i to pin i + 1. Its place as [x, y, angle].
export const linkPlaces = (pins) => pins.map((p, i) => { const q = pins[(i + 1) % pins.length]; return [p[0], p[1], Math.atan2(q[1] - p[1], q[0] - p[0])]; });

// ==== the module's numbers ====
// Module frame, millimetres: u outboard, v to the robot's front, w up; what is measured and what is schematic: tools/aura-20261223/README.md.
const RAD = Math.PI / 180;
export const UNITS_PER_MM = 1 / 120, ORIGIN = [-0.18, 0.31, 0.025];   // the published package's own scale and place
export const SECOND_MODULE_MM = 814.84;                                // between the two steering axes (CAD)

// ---- the numbers ----
export const AXLE = 76.2;                       // the axle's height: the wheel is 152.4 across
export const STACK = 6;                         // disc, hub and wheel stand this much further outboard than in the CAD (measured)
export const STEERING = {                       // the final steering drive, seen from above in [u, v]; its chain runs in the plane w = 178
  pitch: 6.35, teeth: [80, 18], links: 116, plane: 178, stepper: [-193.5, 44.5], near: [-94.5, 66.5], far: [-100, -17.66], idler: 5.95, press: 8.95,
};
export const OLD_STEERING = { pitch: 6.35, teeth: [80, 10], links: 96, plane: 178, stepper: [98.28, 101.91] };
export const DRIVE = { pitch: 12.7, teeth: [16, 9], links: 34, plane: -38.4, shaft: [-130.89, 112] };   // in [v, w]
export const SLIDE = { 1: [-3, 12.6], [-1]: [-12.2, 9] };          // how far the motor can slide in its slots from where it stands, along v (module 1, module 2): the slots' own length, or the gusset
export const LEVEL = { base: [159.63, 165.98], lowerSpacer: [165.98, 175.98], sprocket: [175.98, 179.98], upperSpacer: [180, 185], bearing: [185, 195.5], topMount: [195.5, 200.5], deck: [200.5, 244.5] };

export const SIDE_A = [-51.1, -44.75], SIDE_B = [33.35, 39.7];
// Where a point of a flat plate's outline (tools/aura-20261223/outlines.mjs) lies when the three housing plates lie side by base by side.
export const FLAT = { 'Housing side, motor side': { way: 1, u: -62, foot: SIDE_A[1] }, 'Housing side, outer': { way: -1, u: 86, foot: SIDE_B[0] } };
export const flatPoint = (name, [a, b]) => { const f = FLAT[name]; return f ? [f.u - f.way * (LEVEL.base[1] - b), a] : [a, b]; };
const wheelsOf = {
  steering: () => { const { pitch, teeth, stepper, near, far, press } = STEERING; return [{ x: 0, y: 0, r: pitchRadius(teeth[0], pitch) }, { x: near[0], y: near[1], r: press, press: true }, { x: stepper[0], y: stepper[1], r: pitchRadius(teeth[1], pitch) }, { x: far[0], y: far[1], r: press, press: true }]; },
  oldSteering: () => { const { pitch, teeth, stepper } = OLD_STEERING; return [{ x: 0, y: 0, r: pitchRadius(teeth[0], pitch) }, { x: stepper[0], y: stepper[1], r: pitchRadius(teeth[1], pitch) }]; },
  drive: (slid = 0) => { const { pitch, teeth, shaft } = DRIVE; return [{ x: 0, y: AXLE, r: pitchRadius(teeth[0], pitch) }, { x: shaft[0] + slid, y: shaft[1], r: pitchRadius(teeth[1], pitch) }]; },
};
// The three drives. `at(turn)`: turn of the first (large) wheel in radians, counter-clockwise in the chain's own plane.
export const DRIVES = {
  steering: () => chainDrive({ wheels: wheelsOf.steering(), pitch: STEERING.pitch, links: STEERING.links, slack: 3, teeth: STEERING.teeth, second: 2, seat: 0 }),
  oldSteering: () => chainDrive({ wheels: wheelsOf.oldSteering(), pitch: OLD_STEERING.pitch, links: OLD_STEERING.links, slack: 1, teeth: OLD_STEERING.teeth, second: 1, seat: -135 * RAD, }),
  drive: (slid = 0) => chainDrive({ wheels: wheelsOf.drive(slid), pitch: DRIVE.pitch, links: DRIVE.links, slack: 1, teeth: DRIVE.teeth, second: 1, seat: 0 }),
};
// ---- the opening ----
// How the module comes apart, along its own axes: [group, millimetres in u, v, w, from, to] in the run of the motion (0 to 1). The chains cannot leave
// along an axis: they fade before anything moves. `clearance.mjs` runs over these same numbers.
export const OPENING = {
  samples: 145, seconds: 8,
  fade: { slots: ['Nickel chain', 'Dark chain', 'Bright pin ends'], from: 0, to: 0.09 },
  moves: [
    ['stepper', [-112, 0, 0], 0.09, 0.32], ['stepper_sprocket', [-112, 0, 0], 0.09, 0.32], ['idlers', [-112, 0, 0], 0.09, 0.32],
    ['stepper', [0, 0, 60], 0.30, 0.52], ['stepper_sprocket', [0, 0, 60], 0.30, 0.52], ['idlers', [0, 0, 60], 0.30, 0.52],
    ['turntable', [0, 0, 154], 0.09, 0.38], ['top_mount', [0, 0, 154], 0.09, 0.38], ['steering_sprocket', [0, 0, 84], 0.14, 0.40],
    ['axle', [128, 0, 0], 0.16, 0.42],
    ['encoder', [-185, 0, 0], 0.28, 0.58], ['encoder_coupling', [-70, 0, 0], 0.28, 0.54],
    ['motor_mount', [-122, 0, 0], 0.30, 0.56], ['drive_motor', [-122, 0, 0], 0.30, 0.56], ['motor_sprocket', [-122, 0, 0], 0.30, 0.56], ['slot_bolts', [-122, 0, 0], 0.30, 0.56],
    ['slot_bolts', [0, 0, -36], 0.57, 0.70], ['drive_motor', [0, 0, 62], 0.60, 0.84], ['motor_sprocket', [0, 0, 62], 0.60, 0.84],
    ['wheel', [0, 0, -147], 0.44, 0.70], ['drive_sprocket', [0, 0, -147], 0.44, 0.70], ['wheel_studs', [0, 0, -147], 0.44, 0.70], ['wheel_nuts', [0, 0, -147], 0.44, 0.70],
    ['wheel', [80, 0, 0], 0.68, 0.88], ['drive_sprocket', [80, 0, 0], 0.68, 0.88], ['wheel_studs', [80, 0, 0], 0.68, 0.88], ['wheel_nuts', [80, 0, 0], 0.68, 0.88],
    ['wheel_nuts', [20, 0, 0], 0.72, 0.88], ['wheel_studs', [-88, 0, 0], 0.72, 0.96], ['drive_sprocket', [-34, 0, 0], 0.74, 0.96],
  ],
};
const ease = (t) => { const x = Math.min(1, Math.max(0, t)); return x * x * x * (x * (6 * x - 15) + 10); };
export const openingAt = (group, progress) => OPENING.moves.filter(([name]) => name === group).reduce((at, [, by, from, to]) => { const e = ease((progress - from) / (to - from)); return at.map((v, i) => v + by[i] * e); }, [0, 0, 0]);
export const fadeAt = (progress) => 1 - ease((progress - OPENING.fade.from) / (OPENING.fade.to - OPENING.fade.from));

// ==== where everything stands when the module runs ====
// For a tour, and for the tests. Plain numbers, no files, no three.js.
//
//   place(group, pose, { second })   the move (a 4 x 4 matrix, columns first) that takes a group of the package from where it is stored to where it stands in
//                                    `pose`. Put it in front of the node's own transform. Angles are exact and any pose can be asked for in any order.
//   links(kind, pose, { second })    { inner, outer }: one matrix a link for the loose link geometry in the sets manifest ("Link: drive chain, inner" ...;
//                                    `outer` is for the outer plates and for the pin ends). kind: 'drive', 'steering' or 'oldSteering'.
//
// pose: { steer, wheel, slid }
//   steer   the module's turn about its steering axis, radians, counter-clockwise seen from above (about the package's +z), whichever module it is
//   wheel   how far the wheel has rolled, radians, positive toward the robot's front
//   slid    millimetres the motor has been moved in its slots from where it stands, positive toward the wheel (SLIDE says how far it can go). The drive chain
//           hangs lower the nearer the motor stands, and the motor's sprocket turns with it
// Everything is in the package's own frame (its coordinates before the inspector stands them up). `second`: the other module, 815 mm outboard.
export const TURNS_WITH_WHEEL = ['axle', 'drive_sprocket', 'wheel', 'wheel_studs', 'wheel_nuts', 'encoder_coupling'];
export const TURNS_WITH_STEERING = ['housing', 'steering_sprocket', 'turntable', 'axle', 'drive_sprocket', 'wheel', 'wheel_studs', 'wheel_nuts', 'axle_bearings', 'encoder_coupling', 'encoder', 'motor_mount', 'drive_motor', 'motor_sprocket', 'slot_bolts', 'drive_chain'];
export const STAYS_WITH_DECK = ['deck_screws', 'top_mount', 'stepper', 'stepper_sprocket', 'idlers', 'steering_chain'];
const SLIDES = ['drive_motor', 'motor_sprocket', 'slot_bolts'];

const matrix = (a, b, c, o) => [...a, 0, ...b, 0, ...c, 0, ...o, 1];
export const times = (p, q) => { const out = new Array(16); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) out[4 * j + i] = p[i] * q[4 * j] + p[4 + i] * q[4 * j + 1] + p[8 + i] * q[4 * j + 2] + p[12 + i] * q[4 * j + 3]; return out; };
const IDENTITY = matrix([1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, 0]);
// a turn in the module's own frame, about the line through `o`: u (from v to w) or w (from u to v)
function turn(axis, angle, o) {
  const c = Math.cos(angle), s = Math.sin(angle), m = axis === 'u' ? matrix([1, 0, 0], [0, c, s], [0, -s, c], [0, 0, 0]) : matrix([c, s, 0], [-s, c, 0], [0, 0, 1], [0, 0, 0]);
  for (let i = 0; i < 3; i++) m[12 + i] = o[i] - m[i] * o[0] - m[4 + i] * o[1] - m[8 + i] * o[2]; return m;
}
// the module's frame (millimetres) to the package, and back
const K = UNITS_PER_MM, toPackage = (second) => (second ? matrix([K, 0, 0], [0, K, 0], [0, 0, K], [ORIGIN[0] + SECOND_MODULE_MM * K, ORIGIN[1], ORIGIN[2]]) : matrix([-K, 0, 0], [0, K, 0], [0, 0, K], ORIGIN));
const fromPackage = (second) => (second ? matrix([1 / K, 0, 0], [0, 1 / K, 0], [0, 0, 1 / K], [-(ORIGIN[0] / K + SECOND_MODULE_MM), -ORIGIN[1] / K, -ORIGIN[2] / K]) : matrix([-1 / K, 0, 0], [0, 1 / K, 0], [0, 0, 1 / K], [ORIGIN[0] / K, -ORIGIN[1] / K, -ORIGIN[2] / K]));

// (each drive keeps the last few angles it was asked for: a frame asks for the same one several times)
const drives = new Map();
function drive(kind) {
  if (!drives.has(kind)) { const run = DRIVES[kind](), kept = new Map(); drives.set(kind, { ...run, at(turn) { if (!kept.has(turn)) { if (kept.size > 5) kept.delete(kept.keys().next().value); kept.set(turn, run.at(turn)); } return kept.get(turn); } }); }
  return drives.get(kind);
}
// The drive chain with the motor pushed `slid` millimetres toward the wheel, and how far its sprocket has turned then: the chain draws it round as it is tightened.
const pushed = new Map();
const slidDrive = (slid) => { if (!pushed.has(slid)) { if (pushed.size > 5) pushed.delete(pushed.keys().next().value); pushed.set(slid, DRIVES.drive(slid)); } return pushed.get(slid); };
const slidTurn = (wheel, slid) => { const run = slidDrive(slid), [big, small] = DRIVE.teeth, own = TAU / small, turned = run.gaps[1] + run.at(wheel).turns[1] - drive('drive').gaps[1]; return turned - own * Math.round((turned - wheel * big / small - slid / pitchRadius(small, DRIVE.pitch)) / own); };
// The chain of the drive before the redesign with its links standing `lift` millimetres off the bottom of the small sprocket's gaps, where a chain climbs over the
// teeth; the slack it hangs with is just enough for it. Its pins, as DRIVES' at() gives them.
export const climbedPins = (steer, lift) => { const own = DRIVES.oldSteering(), wheels = own.wheels.map((w, i) => (i ? { ...w, r: w.r + lift } : w)); return chainDrive({ wheels, pitch: OLD_STEERING.pitch, links: OLD_STEERING.links, slack: 1, teeth: OLD_STEERING.teeth, second: 1, seat: -135 * RAD }).at(-steer).pins; };
// the pose in the module's own frame: seen from above, the module at rest in the package is a mirror image
const own = ({ steer = 0, wheel = 0, slid = 0 } = {}, second = false) => ({ steer: second ? steer : -steer, wheel: -wheel, slid });

export function place(group, pose = {}, { second = false } = {}) {
  const { steer, wheel, slid } = own(pose, second); let m = IDENTITY;
  if (TURNS_WITH_WHEEL.includes(group)) m = turn('u', wheel, [0, 0, AXLE]);
  if (group === 'motor_sprocket') m = turn('u', slid ? slidTurn(wheel, slid) : drive('drive').at(wheel).turns[1], [0, DRIVE.shaft[0], DRIVE.shaft[1]]);
  if (SLIDES.includes(group)) m = times(matrix([1, 0, 0], [0, 1, 0], [0, 0, 1], [0, slid, 0]), m);
  if (TURNS_WITH_STEERING.includes(group)) m = times(turn('w', steer, [0, 0, 0]), m);
  if (group === 'stepper_sprocket') m = turn('w', drive('steering').at(steer).turns[1], [...STEERING.stepper, 0]);
  if (group === 'old:stepper_sprocket') m = turn('w', drive('oldSteering').at(steer).turns[1], [...OLD_STEERING.stepper, 0]);
  return m === IDENTITY ? m : times(times(toPackage(second), m), fromPackage(second));
}

// `pins`: where the chain's pins stand, when they are not where the drive has them (climbedPins).
export function links(kind, pose = {}, { second = false, pins = null } = {}) {
  const { steer, wheel, slid } = own(pose, second), onWheel = kind === 'drive'; pins ||= (onWheel && slid ? slidDrive(slid) : drive(kind)).at(onWheel ? wheel : steer).pins;
  // the chain's plane in the module's frame, then the module's turn (the drive chain rides on it; a steering chain does not)
  const plane = onWheel ? times(turn('w', steer, [0, 0, 0]), matrix([0, 1, 0], [0, 0, 1], [1, 0, 0], [DRIVE.plane, 0, 0])) : matrix([1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, STEERING.plane]);
  // a link is the same on both sides of its plane, so in the mirrored module it is turned over instead of mirrored: the matrices stay plain turns
  const base = times(toPackage(second), plane), over = second ? 1 : -1, out = { inner: [], outer: [] };
  linkPlaces(pins).forEach(([x, y, t], i) => { const c = Math.cos(t), s = Math.sin(t); out[i % 2 ? 'outer' : 'inner'].push(times(base, matrix([c / K, s / K, 0], [-s / K, c / K, 0], [0, 0, over / K], [x, y, 0]))); });
  return out;
}
