// How the scanner's model moves (assets/studio-motion/scanner-20261223/): pure functions from a pose to places, with no DOM and no
// three.js. The package's generator bakes the published 8 s movement with them, its clearance check sweeps the whole travel with
// them, and a tour can pose the model anywhere in that travel with them. Lengths are millimetres in the CAD assembly's axes (X to the
// right, Y up, Z towards the viewer) unless a name says model units.
//
// A pose: { lift: the gantry's height above the published pose, across: the carriage's way to the right of it, tilt and pan: the
// sensor head's two servo angles in radians, press: 0 to 1, how far the stop button is pushed in }.
export const UNITS_PER_MM = 0.00564567;
const OFFSET = Object.freeze([-1.40612582, 0.64001712, 0.03256632]);
export const toModel = ([x, y, z]) => [UNITS_PER_MM * x + OFFSET[0], -UNITS_PER_MM * z + OFFSET[1], UNITS_PER_MM * y + OFFSET[2]];
export const REST = Object.freeze({ lift: 0, across: 0, tilt: 0, pan: 0, press: 0 });
// The travel that is free of contact in this model (tools/scanner-20261223/check.mjs sweeps it). The page's scan needs 162 to 165 mm up
// and 131 to 140 mm across.
export const TRAVEL = Object.freeze({ lift: Object.freeze([-88, 78]), across: Object.freeze([0, 166]) });

// ---- what turns ----
// Lead 8 mm to a turn: not known (the CAD's rod is plain; a photograph shows the thread, not its lead), a usual size for such a rod.
export const LEAD_MM = 8;
const TAU = 2 * Math.PI;
export const DRIVE = Object.freeze({ left: Object.freeze([94.5, 146.5]), right: Object.freeze([435.43, 146.5]) }); // the screws' axes, x and z
export const screwTurn = (lift) => -TAU * lift / LEAD_MM; // seen from above; the thread is right-handed, so the gantry climbs as the screw turns clockwise
export const TILT = Object.freeze({ pivot: Object.freeze([169, 181.09, 176.35]), axis: Object.freeze([1, 0, 0]) });
const LEAN = Math.atan2(0.1308, 0.9914); // the head's own lean in the published pose, about X
export const PAN = Object.freeze({ pivot: Object.freeze([192.28, 146, 196.8]), axis: Object.freeze([0, Math.cos(LEAN), Math.sin(LEAN)]) });
export const STOP_TRAVEL_MM = 4; // (schematic)

// ---- the two home switches: a lever that stands open until a moving part folds it back ----
// Hinges in millimetres; `open` is the lever's free angle. How far a real lever stands out is not known (schematic).
const LEVER = Object.freeze({ open: 0.36, arm: 15.2, bump: 1.26 });
export const LEVERS = Object.freeze({ height: Object.freeze({ hinge: Object.freeze([32.45, 97.1, 139.7]) }), across: Object.freeze({ hinge: Object.freeze([126.3, 87.7, 178.35]) }) });
const SHELF = 187.98, SERVO = Object.freeze({ end: 125.98, low: 170.9, high: 191.3 }); // the left end block's underside; the tilt servo's end and its height
const folded = (room) => Math.min(LEVER.open, Math.max(0, Math.asin(Math.min(1, Math.max(0, (room - LEVER.bump - 0.02) / LEVER.arm)))));
export const leverAngle = (name, { lift = 0, across = 0 } = {}) => (name === 'height' ? folded(SHELF + lift - LEVERS.height.hinge[1]) : SERVO.low + lift < 89.7 && SERVO.high + lift > 85.7 ? folded(SERVO.end + across - LEVERS.across.hinge[0]) : LEVER.open);
// Homed: down on to one switch, then left on to the other. Below a lift of `below` the carriage may not go further left than this.
export const HOME = Object.freeze({ lift: -88, across: 2.4, below: -80 });

// ---- the belt: an open band clamped to the carriage at both ends, round the motor's pulley and the idler ----
// Rounded teeth, 2 mm pitch (schematic: photographs show a black toothed belt of about that pitch). Radii are to the pitch line. (On the
// idler the belt lies about a millimetre below the 18 mm rims, as photographed.)
export const BELT = Object.freeze({ pitch: 2, motor: Object.freeze([22.1, 216]), motorRadius: 26 * 2 / TAU, idler: Object.freeze([456.4, 216]), idlerRadius: 7.4,
  front: 180, back: 174, outside: 0.38, root: 0.25, tip: 1, entry: Object.freeze([156.12, 226.3]), exit: Object.freeze([207.44, 226.3]), clampRadius: 17.15, top: 243.74, tailLeft: 15.4, tailRight: 15.7 });
export const pulleyTurn = (across, radius) => -across / radius; // about Z towards the viewer: the top run follows the carriage

// The band's line at a distance s from its left end (s grows from the left clamp to the motor, along the bottom, round the idler
// and back to the right clamp). Returns [x, y, tx, ty]: a point of the pitch line in the gantry's frame and the direction of travel.
export function beltLine(across) {
  const b = BELT, [mx, my] = b.motor, [ix, iy] = b.idler, rm = b.motorRadius, ri = b.idlerRadius, left = [b.entry[0] + across, b.entry[1]], right = [b.exit[0] + across, b.exit[1]], parts = [];
  const line = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), t = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; parts.push([l, (s) => [p[0] + t[0] * s, p[1] + t[1] * s, t[0], t[1]]]); };
  const arc = (c, r, from, to) => { const sense = Math.sign(to - from); parts.push([Math.abs(to - from) * r, (s) => { const a = from + sense * s / r; return [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a), -sense * Math.sin(a), sense * Math.cos(a)]; }]); };
  // tangent points: a line leaving a circle's top or bottom towards a point, and the line under both circles
  const touch = (c, r, p, side) => { const dx = p[0] - c[0], dy = p[1] - c[1], d = Math.hypot(dx, dy); return Math.atan2(dy, dx) + side * Math.acos(r / d); };
  const R = b.clampRadius, quarter = Math.PI / 2, rise = Math.asin((left[1] + R - b.top + 1) / R), reach = R * Math.cos(rise) - 1, tailLeft = left[0] + reach, tailRight = right[0] - reach;
  // left end: flat on the carriage's top, down through the curved slot, out to the motor
  line([tailLeft - b.tailLeft, b.top], [tailLeft, b.top]);
  arc([tailLeft, b.top - 1], 1, quarter, 0);
  arc([left[0], left[1] + R], R, -rise, -quarter);
  const am = touch(b.motor, rm, left, 1), ai = touch(b.idler, ri, right, -1);
  line(left, [mx + rm * Math.cos(am), my + rm * Math.sin(am)]);
  const under = -quarter + Math.asin((rm - ri) / (ix - mx));
  arc(b.motor, rm, am, TAU + under);
  line([mx + rm * Math.cos(under), my + rm * Math.sin(under)], [ix + ri * Math.cos(under), iy + ri * Math.sin(under)]);
  arc(b.idler, ri, under, ai);
  line([ix + ri * Math.cos(ai), iy + ri * Math.sin(ai)], right);
  arc([right[0], right[1] + R], R, -quarter, -Math.PI + rise);
  arc([tailRight, b.top - 1], 1, Math.PI, quarter);
  line([tailRight, b.top], [tailRight + b.tailRight, b.top]);
  const total = parts.reduce((sum, [l]) => sum + l, 0);
  return { total, at(s) { let k = 0; while (k + 1 < parts.length && s > parts[k][0]) { s -= parts[k][0]; k++; } return parts[k][1](s); } };
}
// One pitch of the band's outline, across its thickness: the smooth back and one trapezoid tooth on the inside.
export const BELT_PROFILE = Object.freeze([[0, 'back'], [0, 'root'], [0.42, 'root'], [0.62, 'tip'], [1.38, 'tip'], [1.58, 'root']].map(Object.freeze));
export const beltTeeth = () => Math.floor((beltLine(0).total - 0.02) / BELT.pitch);
// Every distinct point of the band, tooth by tooth: BELT_PROFILE's points at the back edge, then at the front edge.
export function beltPoints(across, out = []) {
  const { at } = beltLine(across), teeth = beltTeeth(), depth = { back: -BELT.outside, root: BELT.root, tip: BELT.tip };
  let k = 0;
  for (let tooth = 0; tooth <= teeth; tooth++) for (const [along, level] of BELT_PROFILE) {
    if (tooth === teeth && along) break;
    // (walked this way round, the inside of the loop is on the left)
    const [x, y, tx, ty] = at(tooth * BELT.pitch + along), d = depth[level], px = x - ty * d, py = y + tx * d;
    for (const z of [BELT.back, BELT.front]) { out[k++] = px; out[k++] = py; out[k++] = z; }
  }
  out.length = k;
  return out;
}

// ---- the two cable sleeves ----
// Where each one runs is read from photographs; how it hangs between its two fixed ends is schematic: one smooth line whose length
// never changes, slack taken up by its middle. `from` moves with the gantry or the carriage, `to` stays on the electronics box.
const clamp01 = (v) => Math.min(1, Math.max(0, v)), smooth = (v) => { const t = clamp01(v); return t * t * (3 - 2 * t); }, blend = (a, b, t) => a.map((v, c) => v + t * (b[c] - v));
const FLOOR = 10.8; // lowest its axis may come, less its radius (the board's top is at 6.8)
export const SLEEVES = Object.freeze({
  motor: Object.freeze({ radius: 6.2, rides: 'gantry', length: 410, within() {}, from: Object.freeze([9.5, 205, 133.6]), leave: Object.freeze([-0.25, -0.35, -0.9]), to: Object.freeze([186.5, 30.6, 30.6]), arrive: Object.freeze([1, 0.05, 0]),
    run: ([, y], slack) => ({ via: [[-1 - 0.02 * slack, 140 + 0.72 * (y - 205) + 0.05 * slack, 97 - 0.35 * slack], [16 - 0.18 * slack, 62 + 0.45 * (y - 205) + 0.1 * slack, 76 - 0.7 * slack], [82, 19 + 0.24 * (y - 205), 38 - 0.25 * slack], [138, 16 + 0.08 * (y - 205), 29]] }) }),
  // down behind the hood, along the board and round to the box; low and far to the right the slack stands up in an arch beside the box
  sensor: Object.freeze({ radius: 6.6, rides: 'pan', length: 362, within(p, i) { if (p[i] > 398) p[i] = 398; else if (p[i] < 354 && p[i + 2] < 116) p[i] = 354; }, from: Object.freeze([196.3, 128.5, 180.6]), leave: Object.freeze([0.12, -1, -0.35]), to: Object.freeze([343.5, 30.6, 30.6]), arrive: Object.freeze([-1, 0.02, 0]),
    run([x, y], slack) {
      const a = clamp01((x - 196.3) / 166), low = smooth((104 + 26 * a - y) / 64), arch = low * smooth((x - 205) / 150), up = 1 - low, high = Math.max(0, y - 128.5), flat = 1 - arch;
      return { leave: [0.12 + 0.7 * low * (1 - arch), -1 + 0.6 * low, -0.35 - 0.6 * low],
        via: [[x + (30 - 24 * a) * up + (42 - 38 * a) * low, blend([64 + 0.62 * (y - 128.5) + 0.2 * high - 0.12 * slack], [19 + 6 * arch], low)[0], 172 - 14 * low - 16 * arch + 0.3 * slack * up * flat],
          [308 + 74 * a, 20 + (0.62 - 0.3 * a) * high + 0.42 * slack * arch * arch, 152 - 42 * arch + 0.35 * slack * flat],
          [382 - 0.12 * high * (1 - a), 18 + (0.26 - 0.1 * a) * high + 0.86 * slack * arch, 100 - 24 * smooth(2 * arch) + 0.1 * slack * flat], [381 - 6 * arch, 18 + (0.42 * slack + 4) * arch, 48 - 4 * arch]] };
    } }),
});
// A smooth line through points that lie at uneven distances: at each one the direction is weighted towards its nearer neighbour.
function spline(points, start, end, steps) {
  const out = [], n = points.length, gap = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1], p[2] - points[i][2]) || 1e-6), way = (i, c) => (points[i + 1][c] - points[i][c]) / gap[i];
  const slope = points.map((p, i) => { if (i && i < n - 1) return [0, 1, 2].map((c) => (way(i - 1, c) * gap[i] + way(i, c) * gap[i - 1]) / (gap[i - 1] + gap[i])); const given = i ? end : start, l = Math.hypot(...given); return given.map((v) => v / l); });
  for (let i = 0; i + 1 < n; i++) for (let k = 0; k < steps; k++) { const t = k / steps, t2 = t * t, t3 = t2 * t; out.push([0, 1, 2].map((c) => (2 * t3 - 3 * t2 + 1) * points[i][c] + (t3 - 2 * t2 + t) * gap[i] * slope[i][c] + (3 * t2 - 2 * t3) * points[i + 1][c] + (t3 - t2) * gap[i] * slope[i + 1][c])); }
  out.push(points[n - 1]);
  return out;
}
const measure = (line) => { let sum = 0; for (let i = 1; i < line.length; i++) sum += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1], line[i][2] - line[i - 1][2]); return sum; };
// `count` points evenly spaced along the sleeve, from its moving end to the box.
// Even steps along a line.
function evenly(path, count) {
  const total = measure(path), out = [path[0]];
  let i = 1, walked = 0;
  for (let k = 1; k < count - 1; k++) {
    const want = total * k / (count - 1);
    for (;;) { const a = path[i - 1], b = path[i], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); if (walked + l >= want || i === path.length - 1) { const t = Math.min(1, (want - walked) / (l || 1)); out.push([0, 1, 2].map((c) => a[c] + (b[c] - a[c]) * t)); break; } walked += l; i++; }
  }
  out.push(path[path.length - 1]);
  return out;
}
// Lets a line of a given length ease its bends the way a stiff sleeve does: the ends and their directions hold, it stays off the board
// and inside its own limits. Always the same number of steps, so a pose always gives the same line and near poses give near lines.
const EASE = 120, KNOTS = 37;
function ease(points, length, limits) {
  const n = points.length, last = n - 2, step = length / (n - 1), p = new Float64Array(3 * n), q = new Float64Array(3 * n);
  points.forEach((v, i) => p.set(v, 3 * i));
  for (let k = 0; k < EASE; k++) {
    q.set(p);
    for (let i = 2; i < last; i++) { for (let c = 3 * i; c < 3 * i + 3; c++) p[c] = q[c] - 0.11 * (q[c - 6] - 4 * q[c - 3] + 6 * q[c] - 4 * q[c + 3] + q[c + 6]); limits(p, 3 * i); }
    for (let turns = k < EASE - 1 ? 4 : 40; turns; turns--) for (let odd = 0; odd < 2; odd++) for (let i = odd; i + 1 < n; i += 2) {
      const a = 3 * i, b = a + 3, x = p[b] - p[a], y = p[b + 1] - p[a + 1], z = p[b + 2] - p[a + 2], l = Math.sqrt(x * x + y * y + z * z) || 1, wa = i > 1 ? 1 : 0, wb = i + 1 < last ? 1 : 0;
      if (!wa && !wb) continue;
      const f = (l - step) / l / (wa + wb), fa = wa * f, fb = wb * f;
      p[a] += fa * x; p[a + 1] += fa * y; p[a + 2] += fa * z; p[b] -= fb * x; p[b + 1] -= fb * y; p[b + 2] -= fb * z;
    }
  }
  return points.map((unused, i) => [p[3 * i], p[3 * i + 1], p[3 * i + 2]]);
}
export function sleeveLine(name, pose = REST, count = 72) {
  const s = SLEEVES[name], end = rideOf(s.rides, pose), from = rotate(end.turn, s.from.map((v, c) => v - end.pivot[c])).map((v, c) => v + end.pivot[c] + end.shift[c]), floor = FLOOR + s.radius;
  // (the points between give way together until the length is right)
  let leave = s.leave;
  const line = (slack) => { const run = s.run(from, slack); leave = rotate(end.turn, run.leave || s.leave); return spline([from, ...run.via.map(([x, y, z]) => [x, Math.max(floor, y), z]), s.to], leave, s.arrive, 14); };
  let least = -20, most = 260;
  for (let k = 0; k < 16; k++) { const mid = (least + most) / 2; if (measure(line(mid)) < s.length) least = mid; else most = mid; }
  const guess = evenly(line((least + most) / 2), KNOTS), step = s.length / (KNOTS - 1), unit = (v) => v.map((x) => x / Math.hypot(...v)), out = unit(leave), back = unit(s.arrive);
  guess[1] = from.map((v, c) => v + step * out[c]); guess[KNOTS - 2] = s.to.map((v, c) => v - step * back[c]);
  const eased = ease(guess, s.length, (p, i) => { if (p[i + 1] < floor) p[i + 1] = floor; s.within(p, i); });
  return evenly(spline(eased, leave, s.arrive, 4), count);
}
// Rings of points round a line. `out` gets `sides` points for each of the line's points.
function skin(line, sides, radius, out) {
  const rings = line.length; let k = 0, N = null;
  for (let i = 0; i < rings; i++) {
    const a = line[Math.max(0, i - 1)], b = line[Math.min(rings - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), T = [(b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l];
    const d = N ? N[0] * T[0] + N[1] * T[1] + N[2] * T[2] : T[2]; N = (N || [0, 0, 1]).map((v, c) => v - d * T[c]); const m = Math.hypot(...N); N = N.map((v) => v / m);
    const B = [T[1] * N[2] - T[2] * N[1], T[2] * N[0] - T[0] * N[2], T[0] * N[1] - T[1] * N[0]];
    for (let j = 0; j < sides; j++) { const angle = TAU * j / sides, r = radius(i, j), u = r * Math.cos(angle), v = r * Math.sin(angle); for (let c = 0; c < 3; c++) out[k++] = line[i][c] + u * N[c] + v * B[c]; }
  }
  out.length = k;
  return out;
}
// The sleeve's skin: a soft braid round a bundle of wires, so not quite round and not the same all along; gathered into a narrower neck at
// its moving end.
const NECK = [0.62, 0.66, 0.82, 0.92];
export function sleevePoints(name, pose, { rings = 72, sides = 16, out = [] } = {}) {
  const R = SLEEVES[name].radius;
  return skin(sleeveLine(name, pose, rings), sides, (i, j) => { const a = TAU * j / sides; return R * (NECK[i] ?? 0.93 + 0.02 * Math.sin(0.9 * i) + 0.015 * Math.sin(2.3 * i + 1)) * (1 + 0.03 * Math.cos(2 * a + 0.11 * i) + 0.01 * Math.cos(3 * a - 0.3 * i)); }, out);
}

// ---- the servos' leads: three flat wires from each servo to the mouth of the sensor's sleeve (where they run is schematic) ----
// Each belongs to what its servo sits on; `follow` says how far each of its points goes with the head when the head turns.
export const LEADS = Object.freeze({
  tilt: Object.freeze({ rides: 'carriage', flat: Object.freeze([0, 1, 0]), path: Object.freeze([[130.3, 181.09, 189.35], [130.3, 181.09, 192.35], [131, 173, 197], [146, 158, 197.5], [164.5, 151, 185.5], [178.5, 146.2, 172.4], [190.5, 137, 173.2], [195, 126, 176]]), follow: Object.freeze([0, 0, 0, 0.1, 0.45, 0.85, 1, 1]) }),
  pan: Object.freeze({ rides: 'tilt', flat: Object.freeze([1, 0, 0]), path: Object.freeze([[192.28, 182.67, 214.75], [192.28, 182.27, 217.72], [195, 181, 222.5], [208, 168.5, 221], [214, 157, 205], [212, 150.5, 185], [204, 138.5, 172], [197.5, 126, 176]]), follow: Object.freeze([0, 0, 0, 0.05, 0.3, 0.8, 1, 1]) }),
});
export const LEAD_WIRES = Object.freeze({ brown: -2.2, red: 0, orange: 2.2 }); // (across the flat lead)
// One wire's skin, in the rest place of what the lead rides with.
export function leadPoints(servo, wire, pose = REST, { per = 6, sides = 8, out = [] } = {}) {
  const { path, flat, follow, rides } = LEADS[servo], { tilt = 0, pan = 0 } = pose, head = rideOf('pan', { ...REST, tilt: rides === 'tilt' ? 0 : tilt, pan }), n = path.length, line = []; let d = flat;
  const points = path.map((p, i) => {
    const a = path[Math.max(0, i - 1)], b = path[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), t = [0, 1, 2].map((c) => (b[c] - a[c]) / l), along = d[0] * t[0] + d[1] * t[1] + d[2] * t[2], across = d.map((v, c) => v - along * t[c]), m = Math.hypot(...across);
    d = across.map((v) => v / m); const at = p.map((v, c) => v + LEAD_WIRES[wire] * (i < 2 ? 1 : 0.86) * d[c]); if (!follow[i]) return at;
    const there = rotate(head.turn, at.map((v, c) => v - head.pivot[c])); return at.map((v, c) => v + follow[i] * (there[c] + head.pivot[c] + head.shift[c] - v));
  });
  for (let i = 0; i + 1 < n; i++) { const p = [points[Math.max(0, i - 1)], points[i], points[i + 1], points[Math.min(n - 1, i + 2)]]; for (let k = 0; k < per; k++) { const t = k / per, t2 = t * t, t3 = t2 * t; line.push([0, 1, 2].map((c) => 0.5 * (2 * p[1][c] + (p[2][c] - p[0][c]) * t + (2 * p[0][c] - 5 * p[1][c] + 4 * p[2][c] - p[3][c]) * t2 + (3 * p[1][c] - p[0][c] - 3 * p[2][c] + p[3][c]) * t3))); } }
  line.push(points[n - 1]);
  return skin(line, sides, () => 0.74, out);
}

// ---- the published card movement: up 39 mm and across 119 mm together, and back, in 8 s ----
export const CARD = Object.freeze({ seconds: 8, samples: 121, lift: 0.22 / UNITS_PER_MM, across: 0.68 / UNITS_PER_MM });
export const cardPose = (progress) => { const e = (1 - Math.cos(TAU * progress)) / 2; return { ...REST, lift: CARD.lift * e, across: CARD.across * e }; };

// ---- places ----
const turn = (axis, angle) => { const s = Math.sin(angle / 2); return [axis[0] * s, axis[1] * s, axis[2] * s, Math.cos(angle / 2)]; };
const times = ([ax, ay, az, aw], [bx, by, bz, bw]) => [aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz];
const rotate = ([x, y, z, w], [a, b, c]) => { const u = 2 * (y * c - z * b), v = 2 * (z * a - x * c), t = 2 * (x * b - y * a); return [a + w * u + y * t - z * v, b + w * v + z * u - x * t, c + w * t + x * v - y * u]; };
const toModelTurn = ([x, y, z, w]) => [x, -z, y, w];
// What each part rides with, as a turn (a quaternion) about a point and a shift, in millimetres. `rides` is written next to every node in
// the manifest (source.look.rides).
export function rideOf(rides, pose) {
  const { lift, across, tilt, pan, press } = { ...REST, ...pose }, none = [0, 0, 0, 1];
  switch (rides) {
    case 'fixed': return { turn: none, pivot: [0, 0, 0], shift: [0, 0, 0] };
    case 'stop': return { turn: none, pivot: [0, 0, 0], shift: [0, -STOP_TRAVEL_MM * press, 0] };
    case 'gantry': return { turn: none, pivot: [0, 0, 0], shift: [0, lift, 0] };
    case 'carriage': return { turn: none, pivot: [0, 0, 0], shift: [across, lift, 0] };
    case 'screw_left': case 'screw_right': { const [x, z] = DRIVE[rides.slice(6)]; return { turn: turn([0, 1, 0], screwTurn(lift)), pivot: [x, 0, z], shift: [0, 0, 0] }; }
    case 'lever_height': return { turn: turn([0, 0, 1], LEVER.open - leverAngle('height', { lift, across })), pivot: LEVERS.height.hinge, shift: [0, 0, 0] };
    case 'lever_across': return { turn: turn([0, 1, 0], LEVER.open - leverAngle('across', { lift, across })), pivot: LEVERS.across.hinge, shift: [0, 0, 0] };
    case 'back_rotor': case 'front_rotor': { const back = rides === 'back_rotor'; return { turn: turn([0, 0, back ? -1 : 1], (pose && pose.fans) || 0), pivot: back ? [266.25, 89.45, 0] : [264.75, 59.95, 0], shift: [0, 0, 0] }; }
    case 'motor_pulley': return { turn: turn([0, 0, 1], pulleyTurn(across, BELT.motorRadius)), pivot: [...BELT.motor, 0], shift: [0, lift, 0] };
    case 'idler': return { turn: turn([0, 0, 1], pulleyTurn(across, BELT.idlerRadius)), pivot: [...BELT.idler, 0], shift: [0, lift, 0] };
    case 'tilt': return { turn: turn(TILT.axis, tilt), pivot: TILT.pivot, shift: [across, lift, 0] };
    case 'pan': { const q = turn(TILT.axis, tilt), p = PAN.pivot, at = rotate(q, p.map((v, c) => v - TILT.pivot[c])).map((v, c) => v + TILT.pivot[c] - p[c]); return { turn: times(q, turn(PAN.axis, pan)), pivot: p, shift: [across + at[0], lift + at[1], at[2]] }; }
    default: throw new Error(`Unknown ride: ${rides}`);
  }
}
// A node's transform in the model's own units, from its rest place (model units) and what it rides with.
export function placeOf(rides, pose, position = [0, 0, 0], quaternion = [0, 0, 0, 1]) {
  const ride = rideOf(rides, pose), q = toModelTurn(ride.turn), pivot = toModel(ride.pivot), s = UNITS_PER_MM, shift = [s * ride.shift[0], -s * ride.shift[2], s * ride.shift[1]];
  const turned = rotate(q, position.map((v, c) => v - pivot[c]));
  return { position: turned.map((v, c) => v + pivot[c] + shift[c]), quaternion: times(q, quaternion) };
}
// The points of a part that bends, in model units, by its node's name: the belt (it rides with the gantry: its own node carries the
// lift), the two sleeves (they hang in the room), and the servos' leads (each rides with what its servo sits on; they only bend when the
// head turns, so the published movement needs no path for them).
export const BENDING = Object.freeze(['belt', ...Object.keys(SLEEVES).map((name) => `sleeve_${name}`), ...Object.keys(LEADS).flatMap((servo) => Object.keys(LEAD_WIRES).map((wire) => `${servo}_servo_${wire}`))]);
export function deform(name, pose, out = []) {
  const [first, , wire] = name.split('_'), points = name === 'belt' ? beltPoints(pose.across || 0) : first === 'sleeve' ? sleevePoints(name.slice(7), pose) : leadPoints(first, wire, pose);
  for (let i = 0; i < points.length; i += 3) { const p = toModel([points[i], points[i + 1], points[i + 2]]); out[i] = p[0]; out[i + 1] = p[1]; out[i + 2] = p[2]; }
  out.length = points.length;
  return out;
}
