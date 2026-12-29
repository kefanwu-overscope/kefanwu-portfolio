// jA/Cket as a whole, for its tour (jacket-20270113) and for the build of its package (tools/jacket-whole-20270113/): where the battery, the
// heater, the two hoses and the jacket's openings are, how a hose lies between its two ends, and how the jacket fills. Millimetres in the
// cooling module's CAD axes: X right, Y up, Z out of the board, away from the wearer. What is recorded and what is placed by eye:
// tools/jacket-whole-20270113/README.md. Move the battery or the heater here, then run the build.
export const BATTERY = Object.freeze({ at: [-52, -87.5, 32.4], size: [151, 95, 65] }); // its middle: on the board's free corner, under the cold-side fan
export const HEATER = Object.freeze({ at: [5, 231, 78], tube: 30, fanSide: -1 });      // its tube's middle, across the top of the bag; the fan at the left end (-1)
export const HOSE = Object.freeze({ crest: 56.6, valley: 51.2, pitch: 33 }); // pitch: from one turn of its wire to the next (photographs: about a third of its width)
export const OPENING = Object.freeze({ cold: { at: [-180.77, -205, -81.42], out: [-0.8, 0, 0.6] }, hot: { at: [180.77, -205, -81.42], out: [0.8, 0, 0.6] }, radius: 50.8 });
export const PIECES = Object.freeze({ 'Jacket shell': [0, 20, -172], 'Jacket sleeve, left': [-285, 20, -200], 'Jacket sleeve, right': [285, 20, -200] }); // the shell's three pieces, each stored about this place
export const HOOD = Object.freeze([0, 366, -90]); // the hood, stored about this place
export const MIDDLE = Object.freeze([0, 0, -168]); // the jacket's own upright
const PORT = { cold: { at: [-170, 63, 71.825], out: [-1, 0, 0] }, hot: { at: [HEATER.at[0] + 173, HEATER.at[1], HEATER.at[2]], out: [1, 0, 0] } };
export const ports = PORT;

const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => add(a, b, -1), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---- a hose: over its outlet at one end (`port`), over the jacket's collar at the other (`jacket`); each may stand off by that many millimetres ----
const OVER = 14, REACH = { cold: [205, 190], hot: [205, 250] };
export function hoseCurve(side, { port = 0, jacket = 0, shift = [0, 0, 0] } = {}) {
  const a = PORT[side], b = OPENING[side], out = unit(add(b.out, [0, -0.25, 0]));
  const p0 = add(add(a.at, a.out, port - OVER), shift), p3 = add(add(b.at, b.out, 27 - OVER + jacket), shift), [r0, r1] = REACH[side];
  const p1 = add(p0, a.out, r0), p2 = add(p3, jacket > 0 ? unit(add(b.out, sub(out, b.out), clamp(jacket / 60))) : b.out, r1), n = 200, points = [];
  for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; points.push([0, 1, 2].map((k) => u * u * u * p0[k] + 3 * u * u * t * p1[k] + 3 * u * t * t * p2[k] + t * t * t * p3[k])); }
  // its two ends lie straight for the length of the collar they sit on; evenly spaced, with a frame carried along without twist
  const run = [0]; for (let i = 1; i <= n; i++) run.push(run[i - 1] + Math.hypot(...sub(points[i], points[i - 1])));
  const length = run[n], even = []; let j = 0;
  for (let i = 0; i <= n; i++) { const s = i / n * length; while (j < n - 1 && run[j + 1] < s) j++; const t = (s - run[j]) / (run[j + 1] - run[j]); even.push(add(points[j], sub(points[j + 1], points[j]), t)); }
  const frames = []; let side3 = null;
  for (let i = 0; i <= n; i++) {
    const t = unit(sub(even[Math.min(n, i + 1)], even[Math.max(0, i - 1)])), from = side3 || cross(t, [0, 0, 1]), u = unit(add(from, t, -dot(from, t)));
    side3 = u; frames.push({ o: even[i], t, u, v: cross(t, u) });
  }
  return { length, frames, n };
}
// Puts the points of a hose made on curve `from` onto curve `to`. `held`: where each point is on it (worked out once).
export function holdOn(curve, position, normal) {
  const count = position.length / 3, held = new Float32Array(count * 7);
  for (let i = 0; i < count; i++) {
    const p = [position[3 * i], position[3 * i + 1], position[3 * i + 2]]; let best = Infinity, at = 0;
    for (let k = 0; k <= curve.n; k++) { const o = curve.frames[k].o, d = (p[0] - o[0]) ** 2 + (p[1] - o[1]) ** 2 + (p[2] - o[2]) ** 2; if (d < best) { best = d; at = k; } }
    const f = curve.frames[at], d = sub(p, f.o), n = [normal[3 * i], normal[3 * i + 1], normal[3 * i + 2]];
    held.set([at + dot(d, f.t) / curve.length * curve.n, dot(d, f.u), dot(d, f.v), dot(n, f.t), dot(n, f.u), dot(n, f.v)], 7 * i);
  }
  return held;
}
export function layOn(curve, held, position, normal, put, turn) {
  for (let i = 0; i < held.length / 7; i++) {
    const s = held[7 * i], k = Math.round(clamp(s, 0, curve.n)), f = curve.frames[k], along = (s - k) / curve.n * curve.length, a = held[7 * i + 1], b = held[7 * i + 2], x = held[7 * i + 3], y = held[7 * i + 4], z = held[7 * i + 5];
    put(position, i, f.o[0] + f.t[0] * along + f.u[0] * a + f.v[0] * b, f.o[1] + f.t[1] * along + f.u[1] * a + f.v[1] * b, f.o[2] + f.t[2] * along + f.u[2] * a + f.v[2] * b);
    turn(normal, i, f.t[0] * x + f.u[0] * y + f.v[0] * z, f.t[1] * x + f.u[1] * y + f.v[1] * z, f.t[2] * x + f.u[2] * y + f.v[2] * z);
  }
}

// ---- the jacket filling: a slight, smooth swelling that starts at the opening the air comes in by. A picture of air inside, not a pressure ----
export const SWELL = 15, FRONT_SOFT = 240, FRONT_RUN = 1080; // mm; the edge of the air's front, and how far it has come at 1
const ARM = [[158, 232, -172], [276, 0, -180], [322, -235, -273]];
// p: a place on the jacket; cold, hot: how far the air from either side has come, 0 to 1. Writes the way out into `way`, gives how far.
export function swelling(p, cold, hot, way) {
  const [x, y, z] = p, s = Math.sign(x) || 1, ax = Math.abs(x);
  // out from the body's own upright, or, on a sleeve, from the arm's
  const [a, b] = y > ARM[1][1] ? [ARM[0], ARM[1]] : [ARM[1], ARM[2]], t = clamp((y - a[1]) / (b[1] - a[1])), armX = a[0] + (b[0] - a[0]) * t, armZ = a[2] + (b[2] - a[2]) * t;
  const sleeve = smooth(-52, -16, ax - armX) * smooth(290, 235, y), dx = x - 0, dz = (z - MIDDLE[2]) * 1.35;
  const body = Math.hypot(dx, dz) || 1, limb = Math.hypot(ax - armX, z - armZ) || 1;
  way[0] = dx / body * (1 - sleeve) + s * (ax - armX) / limb * sleeve; way[1] = 0; way[2] = dz / body * (1 - sleeve) + (z - armZ) / limb * sleeve;
  const l = Math.hypot(way[0], way[2]) || 1; way[0] /= l; way[2] /= l;
  const cuff = smooth(-225, -150, y) * sleeve * 0.45, trunk = smooth(-288, -215, y) * smooth(320, 190, y) * (1 - sleeve);
  // (the bag lies against the back, and the hoses hold the two openings where they are)
  const back = 1 - smooth(175, 140, ax) * smooth(-120, -70, z) * smooth(-175, -140, y);
  let far = 0, free = 1;
  for (const [side, amount] of [['cold', cold], ['hot', hot]]) {
    const o = OPENING[side].at, d = Math.hypot(x - o[0], y - o[1], z - o[2]); free *= smooth(58, 120, d);
    far = Math.max(far, smooth(0, FRONT_SOFT, amount * FRONT_RUN - d));
  }
  return SWELL * (cuff + trunk) * back * free * far;
}
// The same for a part's points at once: what of `swelling` never changes is worked out once a point (`heldSwell`), so a moment costs a line each.
// Five numbers a point: the way out (x, z), how far at the most, and how far the point is from either opening.
export function heldSwell(position) {
  const count = position.length / 3, held = new Float32Array(count * 5), way = [0, 0, 0];
  for (let i = 0; i < count; i++) {
    const p = [position[3 * i], position[3 * i + 1], position[3 * i + 2]], most = swelling(p, 1.4, 1.4, way);
    held.set([way[0], way[2], most, Math.hypot(...sub(p, OPENING.cold.at)), Math.hypot(...sub(p, OPENING.hot.at))], 5 * i);
  }
  return held;
}
export const swellNow = (held, i, cold, hot) => held[5 * i + 2] * Math.max(smooth(0, FRONT_SOFT, cold * FRONT_RUN - held[5 * i + 3]), smooth(0, FRONT_SOFT, hot * FRONT_RUN - held[5 * i + 4]));
