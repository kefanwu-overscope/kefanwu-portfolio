// The bought parts inside the Javelin and their wiring, each as itself: four speed controllers in the wing roots, the two boards of the flight
// controller, receiver, capacitor, satellite receiver, airspeed sensor, identification module, video transmitter, two packs with their leads,
// plugs and straps, the threaded inserts and the wiring. README.md ("What is on board") says of each what a photograph shows, what a data sheet
// gives and what is assumed. parts.mjs calls onboard() with its own put and make; colours: onboard-finishes.mjs. No lettering, no maker's mark.
//
// Millimetres in the aircraft's frame, as in parts.mjs. Who rides with whom (the rig):
//   esc_<quarter>                          with their wing quarter
//   everything in the front bay, the packs, their leads and straps too, with the nose
//   transmitter, remote_id, antenna, tail_wiring   with the tail
// Leads that cross from one of these to another are drawn cut at the joint between them, each end in a short black sleeve.
import { add, box, circle, join, lathe, lay, loft, map, mix, prism, RAD, rounded, scale, smooth, sub, sweep, unit } from './solids.mjs';

export const ONBOARD_NOSE = ['power_board', 'power_leads', 'pack_leads_1', 'pack_leads_2', 'pack_straps', 'capacitor', 'receiver', 'nose_wiring', 'inserts'], ONBOARD_TAIL = ['remote_id', 'tail_wiring'];
const alongZ = (solid) => map(solid, ([x, y, z]) => [y, z, x]);                     // [push, a, b] stood up: a along x, b along y
const plate = (outline, z0, z1, options) => alongZ(prism(outline, z0, z1, options));
const mirror = (solid) => map(solid, ([x, y, z]) => [x, -y, z]), mirrored = (line) => line.map(([x, y, z]) => [x, -y, z]);
// a smooth line through points that lie at uneven distances (a centripetal spline: it does not swing out beside the short stretches), straight off its ends
function route(points, each = 8) {
  const all = [sub(scale(points[0], 2), points[1]), ...points, sub(scale(points.at(-1), 2), points.at(-2))], out = [], blend = (a, b, s, t, u) => add(scale(a, (t - u) / (t - s)), scale(b, (u - s) / (t - s)));
  for (let i = 1; i < all.length - 2; i++) {
    const [a, b, c, d] = all.slice(i - 1, i + 3), t = [0]; for (const [q, r] of [[a, b], [b, c], [c, d]]) t.push(t.at(-1) + Math.max(1e-3, Math.sqrt(Math.hypot(...sub(r, q)))));
    for (let k = 0; k < each; k++) { const u = mix(t[1], t[2], k / each), ab = blend(a, b, t[0], t[1], u), bc = blend(b, c, t[1], t[2], u), cd = blend(c, d, t[2], t[3], u); out.push(blend(blend(ab, bc, t[0], t[2], u), blend(bc, cd, t[1], t[3], u), t[1], t[2], u)); }
  }
  return [...out, [...points.at(-1)]];
}
const toward = (a, b, by) => add(a, scale(unit(sub(b, a)), by)), off = (a, b) => 0.4 * Math.hypot(...sub(a, b)), square = (line, points) => [line[0], toward(points[0], points[1], off(line[0], line[1])), ...line.slice(1, -1), toward(points.at(-1), points.at(-2), off(line.at(-1), line.at(-2))), line.at(-1)]; // its ends cut square to the first and last stretch
const wire = (points, r, { each = 4, segments = 8 } = {}) => sweep(square(route(points, each), points), r, { segments });
const mound = (a, b, h, [x, y, z]) => lay(lathe([[0, 0], [0, 1], [0.35, 0.95], [0.7, 0.72], [0.93, 0.36], [1, 0]], 14), [[0, 0, h], [a, 0, 0], [0, b, 0]], [x, y, z]);

// ---- small parts on a board: lists by what they are made of, on a board's face at height z ----
const layers = () => ({ chips: [], caps: [], metal: [], gold: [] });
function placing(L, z) {
  const block = (list, x, y, a, b, h, up = 0, bevel = 0.12) => list.push(box(a, b, h, { bevel: Math.min(bevel, h / 4), at: [x, y, z + up + h / 2] }));
  return {
    block,
    // a chip with legs on some of its sides: { x: legs on both ends along x, y: along y }, or 'x+', 'x-', 'y+', 'y-' for one side
    chip(x, y, a, b, h, legs = {}) {
      block(L.chips, x, y, a, b, h, 0.1);
      for (const [side, n, pitch, long = 0.8, wide = 0.45 * pitch, tall = 0.35] of Object.entries(legs).map(([k, v]) => [k, ...v])) for (const g of side.length > 1 ? [side[1] === '+' ? 1 : -1] : [1, -1]) for (let i = 0; i < n; i++) {
        const s = (i - (n - 1) / 2) * pitch; if (side[0] === 'x') L.metal.push(box(long, wide, tall, { at: [x + g * (a / 2 + long / 2 - 0.05), y + s, z + tall / 2] })); else L.metal.push(box(wide, long, tall, { at: [x + s, y + g * (b / 2 + long / 2 - 0.05), z + tall / 2] }));
      }
    },
    // a capacitor or resistor: its body, its two silver ends; `along`: 'x' or 'y'
    small(list, x, y, long, wide, h, along = 'x') {
      const end = 0.24 * long, mid = long - 2 * end, g = (s) => (along === 'x' ? [s, 0] : [0, s]);
      block(list, x, y, ...(along === 'x' ? [mid + 0.02, wide] : [wide, mid + 0.02]), h, 0, 0.1);
      for (const s of [-1, 1]) { const [dx, dy] = g(s * (mid + end) / 2); block(L.metal, x + dx, y + dy, ...(along === 'x' ? [end, wide + 0.06] : [wide + 0.06, end]), h + 0.03, 0, 0.1); }
    },
    pad(x, y, a, b, hole = 0, r = 0.25) { L.gold.push(plate(rounded(a, b, Math.min(r, a / 2.2, b / 2.2), 2, [x, y]), z, z + 0.07, hole ? { holes: [circle(hole, 10, [x, y])] } : {})); },
  };
}

// ---- a single speed controller, bare: x along it with the motor's end at +x, y across, its face with the parts on it toward +z ----
// Places, sizes and number of the parts on its face were read off the photograph of one; its other face is assumed plain.
export const ESC = { size: [48, 22], board: [-1, 0.6], pads: { motor: [21.2, [-7, 0, 7]], power: [-21, 7.55], signal: [-23.1, [2.2, 0.1, -2]] } };
export const ESC_AT = { top_right: [23.4, 7, 92], bottom_right: [25.9, -12.7, 60], top_left: [-23.4, 7, -92], bottom_left: [-25.9, -12.7, -60] }, ESC_X = 75.5; // y, z of its middle and the turn of its width from level
function controller() {
  const L = layers(), z = ESC.board[1], P = placing(L, z), [long, wide] = ESC.size, N = 5;
  // the board, with the plated half-round notches near its corners
  const edge = []; for (const [end, way] of [[1, 1], [-1, -1]]) { // along +x's end from -y to +y, then back along -x's
    edge.push([end * long / 2, -way * wide / 2]);
    for (const from of [-8.1, 8.1]) for (let i = 0; i < N; i++) { const y = way * (from + (i - 2) * 0.95); for (const a of [-90, -45, 0, 45, 90]) edge.push([end * (long / 2 - 0.3 * Math.cos(a * RAD)), y + way * 0.3 * Math.sin(a * RAD)]); }
    edge.push([end * long / 2, way * wide / 2]);
  }
  const holes = [...ESC.pads.motor[1].map((y) => [ESC.pads.motor[0], y]), ...[1, -1].map((g) => [ESC.pads.power[0], g * ESC.pads.power[1]])].map((c) => circle(0.33, 10, c));
  const board = plate(edge, ...ESC.board, { holes });
  for (const y of ESC.pads.motor[1]) P.pad(ESC.pads.motor[0], y, 5.4, 5.6, 0.33);
  for (const g of [1, -1]) P.pad(ESC.pads.power[0], g * ESC.pads.power[1], 5.8, 6.3, 0.33);
  for (const y of ESC.pads.signal[1]) P.pad(ESC.pads.signal[0], y, 1.5, 1.3, 0.25);
  // u across from the photograph's middle to the right (which is -y here), v down from the motor's end
  const at = (u, v) => [24 - v, -u];
  L.metal.push(plate(rounded(0.75, 21, 0.1, 1, at(0.1, 6.7)), z, z + 0.05));                                   // the white line behind the pads
  for (const u of [-4.75, 4.9]) { const [x, y] = at(u, 11.9); P.block(L.chips, x, y, 8.4, 6.3, 1.5, 0.05); P.block(L.metal, ...at(u - 3.55, 11.9), 8.4, 0.75, 0.4); for (const v of [9, 10.95, 12.9, 14.85]) P.block(L.metal, ...at(u + 3.95, v), 1.25, 1.6, 0.55); }
  for (const v of [18, 20.25, 22.55, 24.85]) P.small(L.caps, ...at(-8, v), 4, 1.7, 1.55, 'y');
  for (const v of [19.05, 21.4]) P.small(L.caps, ...at(1.9, v), 4.1, 1.7, 1.55, 'y');
  P.small(L.caps, ...at(-8.4, 28.8), 3.9, 1.9, 1.7, 'y'); P.small(L.chips, ...at(-8.6, 31.35), 4.2, 1.5, 1, 'y'); P.small(L.chips, ...at(-7.7, 26.8), 3, 0.8, 0.6, 'y');
  P.chip(...at(-4.35, 29.8), 2.9, 1.6, 0.9, { y: [3, 0.95, 0.75] });
  P.chip(...at(3.75, 28.2), 4.5, 4.5, 0.85, { x: [8, 0.5, 0.35, 0.25, 0.12], y: [8, 0.5, 0.35, 0.25, 0.12] });
  P.chip(...at(3.7, 35.6), 5.6, 5.6, 0.95, { x: [10, 0.5, 0.35, 0.25, 0.12], y: [10, 0.5, 0.35, 0.25, 0.12] });
  P.chip(...at(-7.5, 38.9), 3.1, 2.1, 1, { y: [4, 0.75, 0.8] });
  for (const [u, v, a, b, along, list] of [[-8, 33.5, 2.4, 1.3, 'y', 'caps'], [-4.9, 33.5, 2.2, 1.6, 'y', 'chips'], [-4.5, 38.6, 2.2, 1.35, 'x', 'caps'], [-2, 36.6, 1.7, 1.1, 'x', 'metal'], [-6.4, 35.8, 1.2, 0.8, 'x', 'caps'], [-5.2, 35.8, 1.2, 0.8, 'x', 'caps'], [-4.1, 35.8, 1.2, 0.8, 'x', 'caps'], [-3.2, 39.6, 1.1, 0.75, 'x', 'caps'], [-2.1, 39.6, 1.1, 0.75, 'x', 'caps'], [-2.4, 26.9, 1.2, 0.9, 'x', 'caps'],
    [7.4, 27.4, 1.2, 0.75, 'x', 'caps'], [8.6, 27.4, 1.2, 0.75, 'x', 'caps'], [6.6, 31.5, 1.5, 0.8, 'y', 'caps'], [1.7, 40, 1.2, 0.85, 'x', 'caps'], [3.6, 40.1, 1.2, 0.85, 'x', 'caps'], [0.6, 28.6, 1.1, 0.6, 'y', 'chips'], [0.6, 30.4, 1.1, 0.6, 'y', 'chips'], [-0.6, 26.4, 1.1, 0.6, 'y', 'chips'], [0.5, 26.7, 1.1, 0.6, 'y', 'chips'], [0, 34.4, 1, 0.55, 'x', 'chips'], [0, 37, 1, 0.55, 'y', 'chips'], [0, 38.6, 1, 0.55, 'y', 'chips'], [8.4, 36.2, 1.1, 0.6, 'y', 'chips'], [8.4, 37.3, 2, 0.6, 'y', 'chips'], [6.3, 40.2, 1.1, 0.6, 'y', 'chips'], [4, 23.6, 1.6, 0.6, 'y', 'chips'], [4, 25, 1.6, 0.6, 'y', 'chips']]) P.small(L[list], ...at(u, v), a, b, 0.55 + 0.25 * b, along);
  for (const [u, v] of [[-1.3, 32.7], [0.3, 32.7]]) L.gold.push(plate(circle(0.5, 10, at(u, v)), z, z + 0.07));
  // the soldered ends of the leads: bare and tinned on their pads
  const R = [0.85, 1.55], M = ESC.pads.motor, W = ESC.pads.power;
  for (const y of M[1]) L.metal.push(mound(2.3, 2, 1.7, [M[0], y, z]), prism(circle(R[0], 12, [y, z + LIFT.motor]), M[0] - 0.6, 24.6, { bevel: 0.2 }));
  for (const g of [1, -1]) L.metal.push(mound(2.6, 2.6, 2.9, [W[0], g * W[1], z]), prism(circle(R[1], 14, [g * W[1], z + LIFT.power]), -24.4, W[0] + 1, { bevel: 0.3 }));
  for (const y of ESC.pads.signal[1].slice(1)) L.metal.push(mound(0.7, 0.6, 0.7, [ESC.pads.signal[0], y, z]));
  return { board, ...L };
}
const LIFT = { motor: 1.25, power: 2.12 };                    // how far a lead's middle lies above the board's face
const THICK = 2.1, MOTOR_LEAD = 1.12, SIGNAL = 0.65, WOUND = 0.74;   // the leads' radii: 12 AWG, 20 AWG and 26 AWG silicone; how far the two signal leads lie from their middle
export function onEsc(quarter, [x, y, z]) { const [Y, Z, turn] = ESC_AT[quarter], c = Math.cos(turn * RAD), s = Math.sin(turn * RAD); return [ESC_X + x, Y + c * y - s * z, Z + s * y + c * z]; }

// The leads between a controller and its motor: off the end of the board, round, and out through the wing's slot, where the three stand in a row
// (x, for each) and meet the ones that come out of the pod. For the starboard side; the port one is its mirror image. The pads from top to bottom.
const SLOT = [82.3, 84.9, 87.45], reach = (x, down) => [33.4, 40, 127.9].map((r) => [x, r * Math.SQRT1_2, (down ? -r : r) * Math.SQRT1_2]);
const MOTOR_RUNS = {
  top: [[7, SLOT[2], [[103, 21.6, 14.7], [104.2, 22, 17.6], [101.8, 22.1, 20.6], [97, 21.9, 21.6], [92.4, 21.6, 21.6], [88.7, 22.3, 22.3]]],
    [0, SLOT[1], [[104, 21.3, 7.5], [108, 20.9, 11], [108.8, 21.1, 16], [106.4, 20.2, 19.2], [102, 19.5, 20.3], [97, 19.4, 20.5], [88.8, 19.6, 20.6], [85.8, 20.9, 21.2]]],
    [-7, SLOT[0], [[105, 21.3, 0.4], [110.6, 20.6, 5], [111.9, 19.5, 12], [110.4, 18.8, 16.3], [106, 18.6, 17.7], [101, 18.65, 17.9], [92, 18.7, 18], [85.4, 18.9, 18.4], [82.9, 20.2, 20.2]]]],
  bottom: [[-7, SLOT[2], [[103.2, 20.7, -18.6], [105.4, 21, -21], [103.6, 21.8, -23], [98, 22.4, -23.6], [92.4, 22.4, -23.7], [88.9, 22.4, -23.2]]],
    [0, SLOT[1], [[104.5, 23.9, -12.6], [109, 22.5, -16], [110, 20.8, -21], [107.4, 19.8, -24.8], [100, 19.6, -26], [91, 19.6, -25.9], [86.6, 20.3, -24.8], [85.1, 21.9, -23.6]]],
    [7, SLOT[0], [[106, 27.2, -6.6], [112.4, 25, -11.5], [114.4, 21.8, -19], [111.6, 18.8, -25], [103, 17.4, -27.8], [90, 17.2, -28], [84.4, 18.2, -26.6], [82.7, 20.2, -24.9], [82.4, 21.9, -23.6]]]],
};
function motorLeads(quarter) {
  const low = quarter.startsWith('bottom'), port = quarter.endsWith('left'), star = low ? 'bottom_right' : 'top_right';
  const all = join(MOTOR_RUNS[low ? 'bottom' : 'top'].map(([y, x, round]) => wire([onEsc(star, [24.15, y, ESC.board[1] + LIFT.motor]), ...round, ...reach(x, low)], MOTOR_LEAD, { each: 5, segments: 12 })));
  return port ? mirror(all) : all;
}
// The two thick leads forward as far as the joint with the nose (x 43.8), where the loom goes on; each in a short black sleeve there.
export const RING = 43.8;
const AT_RING = { top: { upper: [20.9, 14.7], lower: [20.9, -0.4] }, bottom: { upper: [27.6, -4.8], lower: [20.9, -17.8] } };  // y, z where they pass the joint
function powerRuns(quarter) { // [red, black]: lines from the pad to the joint
  const low = quarter.startsWith('bottom'), port = quarter.endsWith('left'), star = low ? 'bottom_right' : 'top_right', at = AT_RING[low ? 'bottom' : 'top'];
  const line = (upper) => { const q = onEsc(star, [-23.95, (upper ? 1 : -1) * ESC.pads.power[1], ESC.board[1] + LIFT.power]), [y, z] = at[upper ? 'upper' : 'lower'], end = [[47.6, mix(q[1], y, 0.75), mix(q[2], z, 0.75)], [45.4, y, z], [RING + 0.02, y, z]]; return port ? mirrored([q, ...end]) : [q, ...end]; };
  return port ? [line(false), line(true)] : [line(true), line(false)];      // (the same part on both sides: its + pad is the upper one to starboard, the lower one to port)
}
const SIGNAL_AT = { top: [26.6, 8.4], bottom: [27.6, -11.4] };
function signalLeads(quarter) { // [signal, ground]: from their pads, off the end of the board, one above the other as far as the joint
  const low = quarter.startsWith('bottom'), port = quarter.endsWith('left'), star = low ? 'bottom_right' : 'top_right', [y, z] = SIGNAL_AT[low ? 'bottom' : 'top'], face = ESC.board[1], g = port ? -1 : 1;
  const from = onEsc(star, [-26.4, -0.95 * g, 1.6]), middle = route([from, [47, mix(from[1], y, 0.7), mix(from[2], z, 0.7)], [RING + 0.7, y, z]], 8);
    const both = [1, 2].map((k) => { const at = [0, 0, WOUND * Math.cos((g > 0 ? k - 1 : k) * Math.PI)], v = g * ESC.pads.signal[1][k], end = add([RING + 0.02, y, z], at);
    const start = [onEsc(star, [-22.7, v, face + SIGNAL + 0.12]), onEsc(star, [-23.9, v, face + SIGNAL + 0.12])], line = [...start, ...middle.map((q) => add(q, at))];
    return [start[0], ...route([start[0], start[1], line[2]], 4).slice(1, -1), ...line.slice(2), add(end, [0.25, 0, 0]), end]; }).map((line) => sweep(line, SIGNAL, { segments: 8 })).map((lead) => (port ? mirror(lead) : lead));
  return both;
}

// ---- the yellow plugs: two halves, each 15.7 by 8.4 with two corners cut; x along the pair, 0 where the two bodies meet, the aircraft's half behind it ----
const cutBox = (d = 0) => [[-4.2 + d, -7.85 + d], [4.2 - d, -7.85 + d], [4.2 - d, 5.5 - 0.4 * d], [1.9 - 0.4 * d, 7.85 - d], [-1.9 + 0.4 * d, 7.85 - d], [-4.2 + d, 5.5 - 0.4 * d]];
const PIN = 3.6, plugBack = () => join(prism(cutBox(), 0, 8, { holes: [cutBox(1.05)] }), prism(cutBox(), 8, 17, { bevel: 0.4 }));                 // open in front, its two pins standing in it
const plugPins = () => join([1, -1].map((g) => { const c = [0, g * PIN]; return [1, -1].map((s) => prism([...Array.from({ length: 11 }, (unused, i) => { const a = (s > 0 ? 0 : Math.PI) + (0.16 + (Math.PI - 0.32) * i / 10); return [c[0] + 1.72 * Math.cos(a), c[1] + 1.72 * Math.sin(a)]; })], 1.1, 8.2, { bevel: 0.25 })); })); // each pin split along its length
const plugFront = () => join(prism(cutBox(), -9, -0.06, { bevel: 0.4, holes: [1, -1].map((g) => circle(1.95, 16, [0, g * PIN])) }), prism(cutBox(1.35), -0.4, 7, { bevel: 0.3, holes: [1, -1].map((g) => circle(1.95, 16, [0, g * PIN])) }));
const collar = (x0, x1, body, { w = 9.7, h = 16.9, to = [9.2, 15.6] } = {}) => { // the shrunk sleeve over a plug's back and its soldered leads: creased; past the plug's body (it ends at `body`) drawn in a little toward its free end
  const n = 9, rings = []; for (let i = 0; i <= n; i++) { const k = i / n, x = mix(x0, x1, k), past = Math.max(0, (x - body) / (x1 - body)), pinch = i % 2 && past ? 0.16 : 0, a = mix(w, to[0], smooth(past)) - pinch, b = mix(h, to[1], smooth(past)) - pinch; rings.push(rounded(a, b, mix(1.3, 3.2, past), 4).map(([y, z]) => [x, y, z])); }
  return loft(rings);
};
export const PLUG = { x: -11, y: 24.7, z: 10.9 };                      // where the two halves meet, to starboard; the port one is its mirror place, upside down
const LEAD = 1.7;                                                       // the packs' own leads: 14 AWG silicone

// The thick loom from the joint with the ring to the two plugs (starboard as drawn; port its mirror image, where red is the lower one), and from each
// plug one thick lead on to the power board: red to starboard, black to port.
const FEED = 1.6, FEED_TO = [[18, 24.7, 4.7], [20.9, 24.8, 4.1], [22, 24.9, 1.2], [20.6, 25, -1.7], [16, 25.1, -2.9], [-8, 25.6, -4], [-52, 25.8, -5], [-78, 24.6, -7], [-90, 21, -8.4], [-95.6, 17, -9.2], [-98.4, 15, -10.2], [-101.6, 14.8, -10.42]];
const LOOM = { // from [y, z] at the joint to [y, z] in the back of the sleeve
  top_upper: [AT_RING.top.upper, [[34, 21.2, 14.9], [26, 22.3, 15.1]], [22.5, 15.1]], top_lower: [AT_RING.top.lower, [[36, 21, 1.6], [28, 21.8, 6.2], [23, 22.3, 8.3]], [22.4, 8.5]],
  bottom_upper: [AT_RING.bottom.upper, [[37, 27.7, 0.4], [30, 27.7, 9.6], [24.6, 27.1, 14.4]], [26.9, 15.1]], bottom_lower: [AT_RING.bottom.lower, [[38, 22.6, -15.2], [31.4, 25.7, -4.6], [26, 27, 5], [22.6, 27, 8.1]], [26.9, 8.5]],
};
const loomLine = ([from, way, to]) => [[RING - 0.3, ...from], [RING - 2, ...from], ...way, [17.6, ...to], [12, ...to]];

// The packs' leads joined to the plugs: the front pack's go round its front and back along port, the rear pack's up through the gap and forward along starboard.
const HALF = PLUG.x - 9, inPlug = (g, upper) => [[HALF - 6, g * PLUG.y, PLUG.z + (upper ? PIN : -PIN)], [HALF + 1, g * PLUG.y, PLUG.z + (upper ? PIN : -PIN)]];
const PACK_FRONT = -71.19, REAR_FRONT = 36.74;
const JOINED = {
  1: { black: [[PACK_FRONT - 0.04, -10.4, 14.3], [PACK_FRONT - 2.4, -10.4, 14.3], [-77.4, -13, 14.5], [-78.2, -18.4, 14.5], [-75.2, -23, 14.5], [-68, -24.7, 14.5], [-50, -25, 14.5], [-34, -24.8, 14.5], ...inPlug(-1, true)],
    red: [[PACK_FRONT - 0.04, -5.2, 10.2], [PACK_FRONT - 3.2, -5.2, 10.2], [-79.6, -8.4, 9.2], [-81.8, -15.4, 8.1], [-79, -22, 7.4], [-70, -24.8, 7.3], [-50, -25.2, 7.3], [-34, -24.8, 7.3], ...inPlug(-1, false)] },
  2: { red: [[REAR_FRONT - 0.04, 4.2, 12], [33, 4.2, 12], [28.4, 6, 14.4], [27.4, 11, 18.2], [27.6, 16.8, 20.8], [25, 21.6, 21.7], [16, 22.8, 21.7], [0, 22.8, 21.7], [-26, 22.8, 21.7], [-34, 23.1, 21.4], [-37.6, 23.8, 18.1], [-34.4, 24.5, 14.8], ...inPlug(1, true)],
    black: [[REAR_FRONT - 0.04, 9.6, 12], [35, 9.6, 12], [32, 13, 15.8], [31.2, 17.6, 19.8], [29.6, 23, 21.6], [24, 26, 21.7], [14, 26.4, 21.7], [0, 26.4, 21.7], [-26, 26.4, 21.7], [-36, 26.6, 21.6], [-41, 26.3, 18.8], [-42, 25.4, 14], [-39.4, 24.9, 9.4], [-34, 24.7, 7.4], ...inPlug(1, false)] },
};
// the same leads laid across the pack's own front while it is out of the aircraft, their plug at the end; x from the pack's front face
const FOLDED = /^pack_(lead_red|lead_black|plug)_/;
const LOOSE = { red: [[1, 3.8, 13], [-1.2, 4.2, 13.1], [-2.3, 7, 13.3], [-3, 10.2, 12], [-4.6, 11.7, 8], [-6, 10, 3.8], [-6, 7, 2.6], [-6, 3, 2.6]], black: [[1, -0.6, 14], [-1.6, -0.5, 14.6], [-4.4, 0.8, 16.2], [-6.3, 3.6, 16.6], [-6.6, 6.7, 14.6], [-6.5, 7, 11.6], [-6, 5, 9.9], [-6, 2, 9.8]] };

const STRAPS = [[-47, -27], [3, 23]];
const strapLoop = (d, r) => { const side = 18.75 + d, top = 26.05 + d, low = -26.7 - d; return [...fan(side, top, r, 0), ...fan(-side, top, r, 1), ...fan(-side, low, r, 2), ...fan(side, low, r, 3)]; };
const fan = (y, z, r, q) => Array.from({ length: 6 }, (unused, i) => { const a = (90 * q + 18 * i) * RAD, [sy, sz] = [[1, 1], [-1, 1], [-1, -1], [1, -1]][q]; return [y - sy * r + r * Math.cos(a), z - sz * r + r * Math.sin(a)]; });

function boardsOfFlight() {
  // the lower, power board: 54 by 36, its pads along its rear edge; the upper one 45 by 36, both on four screws 31 mm apart (31 by 31)
  const low = layers(), top = layers(), A = placing(low, -12.2), B = placing(top, -4.4), HOLES = [[-15.5, -15.5], [-15.5, 15.5], [15.5, -15.5], [15.5, 15.5]].map(([x, y]) => [x - 124.99, y]);
  const drilled = HOLES.map((c) => circle(1.6, 18, c)), at = [-124.99, 0];
  const lowBoard = plate(rounded(54, 36, 2, 5, at), -13.8, -12.2, { holes: drilled }), topBoard = plate(rounded(45, 36, 2, 5, [at[0] + 4.5, 0]), -6, -4.4, { holes: drilled });
  for (const c of HOLES) { low.gold.push(plate(circle(2.5, 22, c), -12.2, -12.14, { holes: [circle(1.75, 18, c)] })); }
  for (const y of [14.8, 2.5, -1.9, -6.6, -10.9, -15.2]) A.pad(-100.7, y, 4.6, 3.7);
  A.small(low.chips, -101.4, 8.7, 7, 6, 1.2, 'y');                                                                                                // the shunt
  for (const y of [-15.2, -11.6, -8, -4.4]) A.pad(-105.6, y, 1.7, 1.7);
  A.block(low.metal, -119, 9.6, 11.6, 4, 0.9); const coil = join(box(10, 10, 3.2, { bevel: 0.5, round: 0.8, at: [-119, 9.6, -12.2 + 1.9] }), plate(rounded(7.4, 7.4, 1.4, 4, [-119, 9.6]), -8.72, -8.3, { bevel: 0.15 }));
  A.chip(-119.5, -10.4, 6.5, 4.4, 1, { y: [10, 0.65, 0.9] });
  for (const [x, y] of [[-110.4, 2.6], [-128.2, 9.8]]) { A.block(low.chips, x, y, 5, 5, 1, 0.05); for (let i = 0; i < 4; i++) A.block(low.metal, x - 1.9 + 1.27 * i, y - 2.7, 0.6, 0.8, 0.35); A.block(low.metal, x, y + 2.7, 4.2, 0.6, 0.3); }
  A.small(low.chips, -111.6, 8.9, 7, 3, 0.7, 'y');
  for (let i = 0; i < 4; i++) A.small(low.caps, -112.6 - 3 * i, -3.4, 3, 1.7, 1.5, 'y'); for (let i = 0; i < 3; i++) A.small(low.caps, -115.4 - 3 * i, 1, 2.6, 1.6, 1.4, 'y');
  A.small(low.chips, -129, -10.6, 4.6, 2.6, 1.9, 'x'); A.small(low.caps, -127.6, -3.4, 2, 1.25, 0.8, 'x');
  for (let i = 0; i < 6; i++) A.small(i % 2 ? low.caps : low.chips, -133.2, -9 + 3.4 * i, 1.6, 0.8, 0.6, i % 3 ? 'x' : 'y');
  for (let i = 0; i < 7; i++) A.pad(-138.6, -9 + 3 * i, 1.6, 1.4, 0.4);
  // the upper board
  B.chip(-126.2, 6.4, 10, 10, 1, { x: [14, 0.62, 0.7, 0.3, 0.12], y: [14, 0.62, 0.7, 0.3, 0.12] });
  B.chip(-113.6, 8.6, 5.2, 4, 0.9, { x: [4, 0.95, 0.8] }); B.block(top.chips, -106.6, 6, 3.2, 3.2, 0.9, 0.05); B.block(top.metal, -106.6, 0.6, 2.8, 2.6, 0.9); B.chip(-113.8, 1.2, 6, 5, 0.9, { y: [4, 1.27, 0.8] }); B.block(top.metal, -134.8, 1.4, 3.2, 2.5, 0.8); // (sensor, regulator, memory, crystal)
  B.chip(-123.6, -5.2, 4.9, 3.8, 1.2, { y: [4, 1.1, 0.9] }); B.chip(-132.6, -5.4, 3, 3, 0.8, { y: [3, 0.8, 0.5] });
  for (const [x, y, along] of [[-119, 11.4, 'x'], [-119, 13.2, 'x'], [-133, 11.8, 'y'], [-133, 8.4, 'y'], [-118.4, 5, 'y'], [-118.4, 1.6, 'y'], [-127, -1.6, 'x'], [-123.6, -1.6, 'x'], [-130.4, -1.6, 'x'], [-109, -4.4, 'y'], [-111.4, -4.4, 'y'], [-116, -4.6, 'x'], [-116, -6.4, 'x'], [-104, 9.6, 'x'], [-104, 11.4, 'x'], [-109.6, 10.6, 'y'], [-128.4, -5, 'y']]) B.small((x + y * 3) % 2 > 0.9 ? top.chips : top.caps, x, y, 1.7, 0.95, 0.7, along);
  for (let i = 0; i < 9; i++) top.gold.push(plate(circle(0.95, 14, [-99.9, -10.16 + 2.54 * i]), -4.4, -4.34, { holes: [circle(0.5, 10, [-99.9, -10.16 + 2.54 * i])] }));
  for (let i = 0; i < 8; i++) B.pad(-133.6 + 2.6 * i, 16.5, 1.6, 2.1); for (let i = 0; i < 4; i++) B.pad(-105.4 + 2 * i, -16.6, 1.2, 1.7);
  for (const c of HOLES) top.gold.push(plate(circle(2.45, 20, c), -4.4, -4.35, { holes: [circle(1.75, 16, c)] }));
  for (const [x, y, long, wide, push] of PLUGS) for (let i = 0, n = Math.round((long - 2) / 1.25); i < n; i++) { const d = (i - (n - 1) / 2) * 1.25; B.block(top.metal, push === 'x' ? x + wide / 2 + 0.45 : x + d, push === 'x' ? y + d : y + wide / 2 + 0.45, push === 'x' ? 1 : 0.4, push === 'x' ? 0.4 : 1, 0.3); }
  const plugs = join(PLUGS.map(([x, y, long, wide, push]) => join(box(...(push === 'x' ? [wide, long] : [long, wide]), 2.8, { bevel: 0.2, at: [x, y, -4.4 + 1.42] }))));
  const screws = join(HOLES.map(([x, y]) => join(lay(lathe([[0, 1.62], [0, 3.2], [0.45, 3.2], [0.45, 1.62]], 24), [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [x, y, -4.32]),
    alongZ(prism(circle(2.7, 26, [x, y]), -3.86, -1.1, { bevel: 0.3, holes: [circle(1.45, 6, [x, y])] })), alongZ(prism(circle(1.42, 14, [x, y]), -17.3, -2.4)),
    lay(lathe([[-17.32, 1.5], [-17.32, 2.6], [-13.83, 2.6], [-13.83, 1.5]], 20), [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [x, y, 0]), lay(lathe([[-12.1, 1.5], [-12.1, 2.5], [-6.03, 2.5], [-6.03, 1.5]], 20), [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [x, y, 0]))));
  return { low, top, lowBoard, topBoard, coil, plugs, screws };
}
// the cream plugs on the upper board: middle, length, width; which way their wires go in
const PLUGS = [[-119.2, -15.5, 11, 4.2, 'y'], [-131.6, -15.5, 9, 4.2, 'y'], [-141.1, 1, 11, 4, 'x']], INTO = { rear: (i) => [-123.7 + 1.28 * i, -17.66, -3], front: (i) => [-134.6 + 1.2 * i, -17.66, -3], nose: (i) => [-143.18, -3.4 + 1.25 * i, -3] };
const PADS = (i) => [-133.6 + 2.6 * i, 16.2, -3.6];

// ---- the video transmitter's lead to the antenna at the tip of the tail: 102 mm, a loose loop ----
const TAIL_LEAD = [[196.6, -6.6, 1], [201, -6.6, 0.8], [208, -6, -3], [214.6, -3, -7.4], [217.6, 3, -7.4], [215.8, 7.8, -2.6], [209.6, 8.8, 4.4], [204.6, 5, 9.6], [206, -1.4, 10.6], [212, -4, 7], [219, -2, 2], [224, -0.2, 0.2], [227.6, 0, 0]];

function rest({ put, make, AIR, LEAN }) {
  const RED = 'Red silicone lead', BLACK = 'Black silicone lead', SLEEVE = 'Black shrink sleeve', YELLOW = 'Yellow plugs';
  // ---- flight controller and power board ----
  const f = boardsOfFlight(), fc = (name, slot, solid, crease) => put(name, name.startsWith('power') ? 'power_board' : 'flight_controller', slot, make(name, solid, crease));
  fc('flight_controller', 'Blue circuit board', () => f.topBoard); fc('flight_controller_parts', 'Black chips', () => join(f.top.chips)); fc('flight_controller_sockets', 'Cream plugs', () => f.plugs);
  fc('flight_controller_metal', 'Solder', () => join(f.top.metal, f.screws)); fc('flight_controller_gold', 'Gold pads', () => join(f.top.gold)); fc('flight_controller_caps', 'Brown capacitors', () => join(f.top.caps));
  fc('power_board', 'Blue circuit board', () => f.lowBoard); fc('power_board_gold', 'Gold pads', () => join(f.low.gold)); fc('power_board_metal', 'Solder', () => join(f.low.metal));
  fc('power_board_chips', 'Black chips', () => join(f.low.chips)); fc('power_board_caps', 'Brown capacitors', () => join(f.low.caps)); fc('power_board_coil', 'Grey coil', () => f.coil);

  // ---- the thick loom, its two plugs, and the leads on to the power board ----
  const loom = (name, slot, solid, crease = 50) => put(name, 'power_leads', slot, make(name, solid, crease)), thick = (line, r = THICK) => wire(line, r, { each: 5, segments: 16 });
  const cuff = ([y, z]) => prism(circle(THICK + 0.22, 18, [y, z]), RING - 1.9, RING - 0.32, { bevel: 0.15 }), lines = Object.fromEntries(Object.entries(LOOM).map(([k, v]) => [k, loomLine(v)]));
  loom('power_red', RED, () => join(thick(lines.top_upper), thick(lines.bottom_upper), mirror(join(thick(lines.top_lower), thick(lines.bottom_lower))), thick(FEED_TO, FEED)));
  loom('power_black', BLACK, () => join(thick(lines.top_lower), thick(lines.bottom_lower), mirror(join(thick(lines.top_upper), thick(lines.bottom_upper), thick(FEED_TO, FEED))), Object.values(LOOM).map(([from]) => [cuff(from), mirror(cuff(from))])));
  const on = (solid, x = PLUG.x) => join(move3(solid, [x, PLUG.y, PLUG.z]), move3(map(solid, ([a, b, c]) => [a, -b, -c]), [x, -PLUG.y, PLUG.z]));
  loom('power_plugs', YELLOW, () => on(plugBack()), 30); loom('power_pins', 'Gold pads', () => on(plugPins()), 30); loom('power_sleeves', SLEEVE, () => on(collar(15.4, 29.2, 17)), 60);
  loom('power_solder', 'Solder', () => join([1, -1].map((g) => join(mound(2, 1.7, 1.7, [-101.2, g * 14.95, -12.09]), prism(circle(1.2, 12, [g * 14.8, -10.42]), -103, -101.2, { bevel: 0.25 })))), 40);

  // ---- the packs' leads, joined; and the straps ----
  for (const n of [1, 2]) {
    const g = n === 1 ? -1 : 1, half = (solid) => (g > 0 ? move3(solid, [PLUG.x, PLUG.y, PLUG.z]) : move3(map(solid, ([a, b, c]) => [a, -b, -c]), [PLUG.x, -PLUG.y, PLUG.z])), p = (kind, slot, solid, crease = 50) => put(`pack_joined_${kind}_${n}`, `pack_leads_${n}`, slot, make(`pack_joined_${kind}_${n}`, solid, crease));
    p('red', RED, () => wire(JOINED[n].red, LEAD, { each: 4, segments: 12 })); p('black', BLACK, () => join(wire(JOINED[n].black, LEAD, { each: 4, segments: 12 }), half(collar(-4.6, -17.2, -9))));
    p('plug', YELLOW, () => half(plugFront()), 30);
  }
  put('pack_straps', 'pack_straps', 'Hook and loop', make('pack_straps', () => join(STRAPS.map(([a, b]) => join(prism(strapLoop(0.95, 3.2), a, b, { holes: [strapLoop(0, 2.4)] }), prism([[3, 27.02], [15, 27.02], [15.3, 27.4], [15, 27.88], [3.3, 27.88]], a + 0.2, b - 0.2, { bevel: 0.1 })))), 40));

  // ---- capacitor: 16 by 25, lying behind the boards to starboard; its two leads turn back under it to the power board ----
  const cap = [-92.5, 20.5, 6], can = (p) => lathe(p, 36), capIn = (solid) => move3(solid, cap), at = (name, slot, solid, crease) => put(name, 'capacitor', slot, make(name, solid, crease));
  at('capacitor', 'Capacitor sleeve', () => capIn(can([[-12.4, 7.2], [-12.5, 7.6], [-12.1, 8], [-9.9, 8], [-9.5, 7.75], [-9.1, 7.75], [-8.7, 8], [11.7, 8], [12.4, 7.5], [12.5, 6.8], [12.5, 0], [-11.9, 0], [-11.9, 7.2]].reverse())), 40);
  at('capacitor_band', 'Capacitor band', () => capIn(loft([-8.6, 11.6].map((x) => { const arc = (r, back) => Array.from({ length: 9 }, (unused, i) => { const a = (62 + (back ? 32 - 4 * i : 4 * i)) * RAD; return [x, r * Math.cos(a), r * Math.sin(a)]; }); return [...arc(8.05), ...arc(7.8, true)]; }))), 40);
  at('capacitor_end', 'Silvered face', () => capIn(join(prism(circle(7.15, 32), -12.3, -11.95, { bevel: 0.1 }), [0, 1, 2].map((i) => turnBox(12.6, 0.35, 60 * i)))), 30);
  at('capacitor_red', RED, () => wire([[-81, 18.2, 5], [-77.4, 18.2, 4.8], [-75.4, 17.4, 0.6], [-77.6, 16.4, -3.6], [-84, 15.6, -5.2], [-91, 14.4, -5.8], [-95.6, 9, -6.6], [-97, 4.6, -8.6], [-99.4, 2.7, -10.7], [-101.6, 2.5, -11.02]], 1, { each: 4, segments: 10 }), 50);
  at('capacitor_black', BLACK, () => wire([[-81, 23, 5], [-76.8, 23, 4.6], [-74.2, 20.4, -0.4], [-76.4, 17.8, -5.6], [-84, 15.4, -7.8], [-91, 14.4, -8.6], [-94.7, 8, -9.7], [-95, 0.4, -9.7], [-97.2, -4.6, -10], [-99.4, -6.4, -10.8], [-101.6, -6.6, -11.02]], 1, { each: 4, segments: 10 }), 50);
  at('capacitor_solder', 'Solder', () => join([2.5, -6.6].map((y) => mound(1.8, 1.5, 1.5, [-101.4, y, -12.09]))), 40);

  // ---- satellite receiver: 20 by 20 by 12.4, its ceramic patch 15 by 15 by 4 on top, its plug behind ----
  const G = [-161.32, 0.3], gps = (name, slot, solid, crease) => put(name, 'gnss', slot, make(name, solid, crease));
  gps('gnss_board', 'Black circuit board', () => join(plate(rounded(20, 20, 0.8, 3, G), 13.4, 14.9), box(18.6, 18.4, 6.2, { bevel: 0.4, round: 0.8, at: [G[0], G[1], 9.9] })));
  gps('gnss_block', 'Ceramic', () => plate(rounded(15, 15, 0.7, 3, G), 14.95, 18.98, { bevel: 0.25 }));
  gps('gnss_patch', 'Silvered face', () => join(plate(rounded(11.6, 11.6, 0.4, 2, G), 18.99, 19.09), lay(lathe([[0, 0], [0, 0.95], [0.12, 0.9], [0.22, 0.6], [0.26, 0]], 16), [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [G[0] + 1.4, G[1], 19.08])));
  gps('gnss_socket', 'Cream plugs', () => box(3.6, 8.2, 2.9, { bevel: 0.2, at: [G[0] + 11.2, G[1], 10.2] }));

  // ---- receiver: 22 by 13, under the satellite receiver; its antenna a T across the bay, on a thin lead ----
  const E = [-158, -3.4], rx = (name, slot, solid, crease) => put(name, 'receiver', slot, make(name, solid, crease)), r1 = layers(), Q = placing(r1, 3);
  Q.block(r1.metal, E[0] - 3, E[1], 11.4, 10.4, 2.1, 0, 0.3); Q.chip(E[0] + 6, E[1] + 2, 3.4, 3.4, 0.8, { x: [4, 0.65, 0.5], y: [4, 0.65, 0.5] }); for (let i = 0; i < 4; i++) Q.pad(E[0] + 9.6, E_Y(i), 1.6, 1.1); for (let i = 0; i < 3; i++) Q.small(r1.caps, E[0] + 5 + 1.6 * i, E[1] - 3.4, 1.6, 0.8, 0.7, 'y');
  rx('receiver', 'Black circuit board', () => plate(rounded(22, 13, 0.8, 3, E), 1.9, 3)); rx('receiver_parts', 'Solder', () => join(r1.metal, r1.chips, r1.caps, r1.gold));
  const T = [-105, 2.6, 18.6];
  rx('receiver_antenna', SLEEVE, () => join(plate(rounded(4.6, 9.4, 2.1, 5, T), T[2] - 1.35, T[2] + 1.35, { bevel: 0.75 }), prism(circle(1.45, 14, [T[1], T[2]]), T[0] - 4.8, T[0] - 1.6, { bevel: 0.35 }), alongY(prism(circle(0.75, 10), T[1] - 21.5, T[1] + 21.5, { bevel: 0.2 }), T), alongY(prism(circle(1.4, 12), T[1] - 21.6, T[1] - 14.6, { bevel: 0.4 }), T),
    wire([[T[0] - 4.6, T[1], T[2]], [-112, 3.6, 18.2], [-121, 9, 16.4], [-132, 11.4, 14.4], [-142, 10.4, 12], [-147.4, 7, 8], [-148.6, 2, 5], [-150, -0.6, 4.4], [-152, -1.4, 4.4]], 0.62, { each: 5, segments: 8 })), 40);

  // ---- airspeed sensor: the board on the starboard wall, its plug, and two clear tubes to the probe ----
  const cl = Math.cos(LEAN * RAD), sl = Math.sin(LEAN * RAD), leaning = (solid) => lay(solid, [[1, 0, 0], [0, cl, sl], [0, -sl, cl]], AIR), spot = (x, y, z) => [x, AIR[1] + cl * y - sl * z, AIR[2] + sl * y + cl * z];
  const L = layers(), PORTS = [[-7.7, 0.56], [-2.5, -2.23]];
  put('airspeed_plug', 'airspeed_sensor', 'Cream plugs', make('airspeed_plug', () => leaning(box(4.2, 2.9, 8, { bevel: 0.2, at: [-111.6, -2.3, 0] }))));
  const hose = (line) => wire(line, 1.95, { each: 5, segments: 12 }), rim = (x0, x1, y, z) => prism(circle(1.95, 20, [y, z]), x0, x1, { holes: [circle(1.33, 16, [y, z])] });
  put('airspeed_tubes', 'airspeed_sensor', 'Clear tubing', make('airspeed_tubes', () => {
    const [a, b] = PORTS.map(([y, z]) => spot(-131, y, z));
    return join(hose([a, [-139, a[1], a[2]], [-147, a[1] - 2.2, a[2] - 4], [-156, 9.4, -4.4], [-163, 1.8, -8.6], [-166.6, 0, -9], [-169.5, 0, -9]]), rim(-176, -169.52, 0, -9),
      hose([b, [-140, b[1], b[2]], [-150, b[1] - 2.6, b[2] - 1.4], [-162, 17.4, 9], [-174, 14, 11.4], [-183, 7.6, 13.6], [-188.4, 2, 14], [-190.6, 0, 12.4], [-190.6, 0, 9.25]]), lay(rim(3.4, 9.24, 0, 0), [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [-190.6, 0, 0]));
  }, 50));

  // ---- identification module, flat beside the tail's middle wall, to starboard: its face up, as the page says that it points to the sky (in the dullest black: a board's own sheen shone white through the tail's openings) ----
  const r2 = layers(), W = placing(r2, 0), faceUp = (solid) => lay(solid, [[1, 0, 0], [0, -1, 0], [0, 0, 1]], [167, 15, 3]); // (x along the body, y to the wall, its face up)
  W.block(r2.metal, 4, 1, 17, 14, 2.5, 0, 0.3); W.block(r2.metal, -15.4, -3, 6.4, 8.6, 3, 0, 0.4); W.chip(-7.6, 5, 4, 4, 0.9, { x: [5, 0.7, 0.5], y: [5, 0.7, 0.5] }); for (let i = 0; i < 4; i++) W.small(r2.caps, -8.4 + 1.6 * i, -3.6, 1.7, 0.85, 0.7, 'y'); for (let i = 0; i < 5; i++) W.pad(-16.2, 4.4 + 1.6 * i, 1.6, 1.1);
  put('remote_id', 'remote_id', 'Hook and loop', make('remote_id', () => faceUp(join(plate(rounded(35.3, 23.5, 1.2, 4), -1.2, 0), join(r2.chips, r2.caps, box(6, 15, 1, { bevel: 0.2, at: [14.4, 0.6, 0.5] })))))); put('remote_id_parts', 'remote_id', 'Grey metal case', make('remote_id_parts', () => faceUp(join(r2.metal, r2.gold))));

  // ---- video transmitter: 37 by 24 by 6.7, a metal case whose back is its heat sink ----
  const V = { x: 173.5, back: -3.1, z: 0.44 }, tx = (name, slot, solid, crease) => put(name, 'transmitter', slot, make(name, solid, crease));
  tx('transmitter', 'Grey metal case', () => { const fins = 12, wide = 33 / (2 * fins - 1); return join(map(prism(rounded(37, 24, 1.6, 4), -3.5, 0, { bevel: 0.3 }), ([p, a, b]) => [V.x + a, V.back + p, V.z + b]), Array.from({ length: fins }, (unused, i) => box(wide, 3.22, 22.4, { bevel: 0.12, at: [V.x - 16.5 + wide * (2 * i + 0.5), V.back - 5.09, V.z] }))); });
  tx('transmitter_connector', 'Black oxide screws', () => join(lay(lathe([[0, 1], [0, 2.4], [2.2, 2.4], [2.6, 1.9], [4.9, 1.9], [4.9, 1]], 20), [[1, 0, 0], [0, 1, 0], [0, 0, 1]], [V.x + 18.5, -6.6, 1]), prism(circle(4.2, 6), 227.8, 234.35, { bevel: 0.35, holes: [circle(3, 20)] }), prism(circle(2.6, 20), 226, 229)));
  tx('transmitter_lead', BLACK, () => join(wire(TAIL_LEAD, 1.2, { each: 6, segments: 10 }), prism(circle(1.75, 16, [-6.6, 1]), 196.2, 199, { bevel: 0.2 }), prism(circle(2.1, 16), 223.6, 227.6, { bevel: 0.3 })), 50);

  // ---- the threaded brass inserts of the cover's six screws ----
  const bosses = [[-146.72, 12.85], [-55.85, 23.05], [39.12, 27.27]].flatMap(([x, y]) => [[x, y], [x, -y]]);
  put('inserts', 'inserts', 'Brass inserts', make('inserts', () => join(bosses.map((c) => join(plate(circle(1.9, 24, c), 20.7, 26.63, { holes: [circle(1.6, 20, c)] }),
    plate(Array.from({ length: 48 }, (unused, i) => { const a = 2 * Math.PI * i / 48, r = 2.27 + 0.15 * Math.cos(12 * a); return [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]; }), 26.62, 26.72, { holes: [circle(1.6, 20, c)] })))), 30));
  put('insert_bores', 'inserts', 'Camera bore', make('insert_bores', () => join(bosses.map((c) => plate(circle(1.59, 20, c), 20.75, 26.4, { holes: [circle(1.56, 20, c)] }))), 30)); // the threaded hole's shade: no light falls in from the side
}
const alongY = (solid, [x, , z]) => map(solid, ([a, b, c]) => [x + 0.4 + b, a, z + c]); // pushed along x: turned to lie along y at that x and z
const move3 = (solid, by) => map(solid, (q) => add(q, by)), turnBox = (long, deep, degrees) => { const a = degrees * RAD, u = [0, Math.cos(a), Math.sin(a)], v = [0, -Math.sin(a), Math.cos(a)]; return lay(box(0.1, long, deep), [[1, 0, 0], u, v], [-12.33, 0, 0]); };

// ---- the packs' own small things: the red strip along one side, the leads and plug while the pack is out, the balance lead with its plug ----
function packs({ put, make, PACK }) {
  const [l, w, h] = PACK.size;
  PACK.at.forEach((at, i) => {
    const n = i + 1, own = (name, slot, solid, crease = 50, key = name) => put(`${name}_${n}`, `pack_${n}`, slot, make(key, solid, crease), { at, visible: !FOLDED.test(`${name}_`) }), out = (line) => line.map(([x, y, z]) => [x - l / 2, y, z]);
    own('pack_strip', 'Dark red strip', () => box(l - 12, 0.5, 15, { bevel: 0.15, at: [2, -w / 2 - 0.02, 3.4] }), 40);
    own('pack_lead_red', 'Red silicone lead', () => wire(out(LOOSE.red), LEAD, { each: 5, segments: 12 })); own('pack_lead_black', 'Black silicone lead', () => join(wire(out(LOOSE.black), LEAD, { each: 5, segments: 12 }), lay(collar(-4.6, -12, -9, { h: 16.6 }), [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [-l / 2 - 6, -6.8, 6.2])));
    own('pack_plug', 'Yellow plugs', () => lay(plugFront(), [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [-l / 2 - 6, -6.8, 6.2]), 30);
    // the balance lead: five thin wires, flat, to a small black plug: on the front pack folded back over its top, on the rear pack hanging in front of it
    const flat = (line, side) => join([-2, -1, 0, 1, 2].map((k) => wire(line.map(([x, y, z]) => add([x - l / 2, y, z], [0, 1.15 * k * side[1], 1.15 * k * side[2]])), 0.56, { each: 4, segments: 7 })));
    own('pack_balance', 'Black silicone lead', () => (n === 1 ? join(flat([[1, -10.6, 14], [-0.9, -10.6, 14.4], [-1.5, -10.6, 16.6], [-0.9, -10.6, 19.2], [1.6, -10.6, 20.1], [5, -10.6, 20.2], [9.4, -10.6, 20.4]], [0, 1, 0]), box(6.6, 12.8, 4, { bevel: 0.35, at: [-l / 2 + 12.4, -10.6, h / 2 + 2.2] }))
      : join(flat([[1, -10.5, 12.6], [-0.8, -10.5, 12.2], [-1.15, -10.5, 10.6], [-1.15, -10.5, 4], [-1.15, -10.5, -3.6]], [0, 1, 0]), box(4, 12.8, 6.6, { bevel: 0.35, at: [-l / 2 - 2.3, -10.5, -6.6] }))), 50, `pack_balance_${n}`);
  });
}

// ---- the thin wiring: one mesh a colour. Bundles lie along the walls, meet the ring's and the tail's at the joints in short black sleeves, and
// go into the boards' plugs or onto their pads. What goes where is right for these parts; which colour is which is as photographed only for the bundles from the ring.
const BOTTOM = [-8, -27], FLAT = 1.35;
function wiring({ put, make }) {
  const nose = { white: [], purple: [], green: [], blue: [], yellow: [], red: [], black: [] }, tail = { red: [], black: [], yellow: [], blue: [] }, sleeves = [], tailSleeves = [];
  const SLOT_OF = { white: 'White wire', purple: 'Purple wire', green: 'Green wire', blue: 'Blue wire', yellow: 'Yellow wire', red: 'Red silicone lead', black: 'Black silicone lead' };
  const run = (into, colour, line, r = 0.5, each = 4) => into[colour].push(wire(line, r, { each, segments: 7 }));
  const wrap = (line, r, from, to) => { const p = route(line, 6), a = Math.round(from * (p.length - 1)), b = Math.max(a + 2, Math.round(to * (p.length - 1))); return sweep(p.slice(a, b + 1), r, { segments: 12 }); };
  // from the four controllers: signal and ground of each, twisted, along the wall of their own side
  const pair = (colour, middle, ends) => {
    const line = route(middle.slice(1), 9), n = line.length, start = middle[0], turns = 4.75, first = start[1] > 0 ? 0 : 1; // (they come from the controller one above the other, and end side by side, the inner one towards the board)
    ends.forEach((end, i) => { const off = (k) => { const w = (i + first) * Math.PI + 2 * Math.PI * turns * k / (n - 1); return [0, WOUND * Math.sin(w), WOUND * Math.cos(w)]; }, on = [add(line.at(-1), off(n - 1)), ...end]; nose[i ? 'black' : colour].push(sweep([add(start, off(0)), add(start, add([-0.25, 0, 0], off(0))), ...line.map((q, k) => add(q, off(k))), ...square(route(on, 4), on).slice(2)], SIGNAL, { segments: 8 })); });
  };
  // the last stretch of a wire that runs beside a board: from its lane (y) round into its plug (port) or onto its pad (starboard); from: 1 coming from behind, -1 from ahead
  const into = (to, y, from) => { const k = Math.abs(y - to[1]), g = Math.sign(y); return [[to[0] + from * 0.95 * k, y, to[2]], [to[0] + from * 0.16 * k, to[1] + g * Math.max(1, 0.45 * k), to[2]], [to[0], to[1] + g * 0.5, to[2]], to]; };
  const TOP = [[RING - 0.3, 26.6, 8.4], [41.6, 26.6, 8.4], [33, 31.2, 7.4], [18, 32, 7.2], [-30, 31.8, 7.2], [-62, 31.1, 6], [-82, 30.6, 3]], LOW = [[RING - 0.3, 27.6, -11.4], [41.6, 27.6, -11.4], [20, 29.6, -11.2], [-30, 29.6, -11.2], [-66, 29, -10.4], [-88, 27.6, -8.6]];
  pair('white', [...TOP, [-92, 28.9, -1.8], [-100, 24.4, -3.4], [-106, 21, -3.6]], [into(PADS(7), 20.4, 1), into(PADS(6), 21.7, 1)]);
  pair('purple', [...LOW, [-100, 25.6, -7], [-108, 23.8, -4.4]], [into(PADS(5), 23, 1), into(PADS(4), 24.3, 1)]);
  pair('yellow', mirrored([...LOW, [-100, 25.8, -4.4], [-106, 25.6, -3.2]]), [into(INTO.rear(3), -25, 1), into(INTO.rear(2), -26.2, 1)]);
  pair('green', mirrored([...TOP, [-96, 29.6, -1.4], [-106, 28.2, -3]]), [into(INTO.rear(1), -27.5, 1), into(INTO.rear(0), -28.7, 1)]);
  for (const g of [1, -1]) for (const [line, k] of [[TOP, 0], [LOW, 0]]) { const l = line.map(([x, y, z]) => [x, g * y, z]); sleeves.push(wrap(l.slice(0, 2), 1.75, 0, 0.9), wrap(l, 1.8, 0.36, 0.44), wrap(l, 1.8, 0.7, 0.8)); }
  // the flat strip of four from the tail's loom: under the floor, up on the port side of its neck, across to the boards
  ['yellow', 'blue', 'red', 'black'].forEach((colour, i) => { const k = i - 1.5, on = (x, y, z, dy, dz) => [x, y + k * FLAT * dy, z + k * FLAT * dz];
    run(nose, colour, [on(RING - 0.3, BOTTOM[0], BOTTOM[1] - 1.4, 0.95, 0.25), on(RING - 4, BOTTOM[0], BOTTOM[1] - 1.4, 0.95, 0.25), on(30, -9.4, -29.6, 0.95, -0.2), on(-30, -9.8, -29.9, 0.95, -0.25), on(-56, -10, -29.4, 0.95, -0.25), on(-67, -13, -26.4, 0.9, -0.75), on(-74, -17.2, -20, 0.62, -0.92), on(-79, -18.8, -12.6, 0.62, -1), on(-86, -20.6, -5, 0.55, -0.8), on(-95, -21.6, -3, 0.95, -0.3), on(-104, -21.5, -3, 0.95, 0), ...into(INTO.rear(4 + i), -21.5 + k * FLAT * 0.95, 1)], 0.55); });
  sleeves.push(box(4, 4 * FLAT + 1.6, 2.4, { bevel: 0.3, round: 0.9, at: [RING - 2.5, BOTTOM[0] - 0.1, BOTTOM[1] - 1.5] }));
  // satellite receiver (6) and receiver (4) to the plug at the upper board's front
  ['red', 'black', 'yellow', 'green', 'white', 'blue'].forEach((colour, i) => run(nose, colour, [[-148.24, 0.3 + 1.25 * (i - 2.5), 10.2], [-146.6, 0.3 + 1.25 * (i - 2.5), 10.2], [-144.4, 0.9 + 1.2 * (i - 2.5), 6], [-145.4, 1 + 1.25 * (i - 2.5), -0.6], [-145.4, INTO.nose(i + 2)[1], -2.8], [-144.4, INTO.nose(i + 2)[1], -3], INTO.nose(i + 2)], 0.45));
  ['red', 'black', 'white', 'yellow'].forEach((colour, i) => { const y = -22.45 + 1.05 * i, x = -146.2 + 1.05 * i; run(nose, colour, [[-147.6, E_Y(i), 3.7], [x - 0.5, E_Y(i), 3.6], [x + 0.2, E_Y(i) - 1.6, 3.4], [x + 0.6, y + 4.4, 1.4], [x + 2, y + 0.7, -0.6], [x + 5, y, -2.4], ...into(INTO.front(3 - i), y, -1)], 0.45); });
  // camera: three wires along port
  ['red', 'black', 'yellow'].forEach((colour, i) => { const k = 1.15 * (i - 1); run(nose, colour, [[-204.2, -3.9 + 1.3 * (i - 1), 0], [-201.6, -3.9 + 1.3 * (i - 1), 0], [-194, -6.6 + k, -2], [-184, -11.4 + k, -5], [-168, -17 + k, -6.4], [-152, -22 + k, -5.4], [-143, -24.5 + k, -3.6], ...into(INTO.front(6 - i), -24.6 + 1.05 * (i - 1), -1)], 0.45); });
  // airspeed sensor: four wires down and forward over the others to the pads on the starboard edge
  ['red', 'black', 'green', 'white'].forEach((colour, i) => { const y = 22.95 - 1.05 * i, x = -107.9 + 0.62 * i; run(nose, colour, [AIR_PLUG(i), add(AIR_PLUG(i), [0.9 + 0.4 * i, 0, 0]), [x, AIR_PLUG(i)[1] - 0.6, 7 + 1 * i], [x, y + 0.5, 1.6 + 0.5 * i], [-111 + 0.6 * i, y, -1.2], [PADS(i)[0] + 3.4, y, -1.3], [PADS(i)[0] + 0.6, 18.6 + 0.4 * (3 - i), -2], [PADS(i)[0], 17, -3.3], PADS(i)], 0.45); });
  // the tail's loom: under the rear pack, in the tail apart to the transmitter (port) and the identification module (starboard)
  const strip = (k, x, y = 0) => [x, BOTTOM[0] + y + k * FLAT * 0.95, BOTTOM[1] - 1.4 + k * FLAT * 0.25 + (x > RING + 6 ? 1 : 0)];
  const lanes = (into2, colour, base, aside, g, before = []) => run(into2, colour, [...before, ...base.map((q, n) => add(q, scale(aside[n], g)))], 0.55);
  [['yellow', -1.5, 1], ['red', 0.5, 0], ['black', 1.5, -1]].forEach(([colour, k, g]) => lanes(tail, colour, [[143, -7.6, -24.6], [148.4, -7.6, -16], [150.6, -7, -7.6], [152.9, -6.6, -3.6], [154.9, -6.6, -3.6]], [[0.8, -0.7, -0.8], [1.25, -0.1, -0.35], [1.1, 0, -0.7], [0, 0, -1.8], [0, 0, -1.8]], g, [strip(k, RING + 0.1), strip(k, 52), strip(k, 90), strip(k, 133)]));
  run(tail, 'blue', [strip(-0.5, RING + 0.1), strip(-0.5, 52), strip(-0.5, 90), strip(-0.5, 107)], 0.55);
  [['blue', 1], ['red', 0], ['black', -1]].forEach(([colour, g]) => lanes(tail, colour, [[107, -7.4, -26.15], [113, -7, -26.1], [121, -2.6, -26], [131, 4.6, -25], [138.6, 8.2, -20.6], [143.4, 8.8, -12], [145.6, 9, -3.5], [147.4, 9, 2.2], [149.3, 9, 3.66], [150.9, 9, 3.66]], [[0, 1.3, 0], [0, 1.3, 0], [-0.5, 1.2, -0.2], [-0.4, 1, -0.8], [0.3, 1.2, -0.5], [0, 1.4, 0], [0, 1.5, 0], [0, 1.6, 0], [0, 1.6, 0], [0, 1.6, 0]], g));
  const flatBox = (x, long) => box(long, 4 * FLAT + 1.6, 2.4, { bevel: 0.3, round: 0.9, at: [x, BOTTOM[0] - 0.1, BOTTOM[1] - (x > RING + 6 ? 0.5 : 1.5)] }); tailSleeves.push(flatBox(RING + 2.4, 4), flatBox(76, 6), box(8, 4 * FLAT + 1.8, 3.6, { bevel: 0.3, round: 1.2, at: [108, BOTTOM[0] + 0.1, BOTTOM[1] + 0.2] }));
  tail.black.push(...tailSleeves); nose.black.push(...sleeves);
  for (const [colour, all] of Object.entries(nose)) put(`wires_${colour}`, 'nose_wiring', SLOT_OF[colour], make(`wires_${colour}`, () => join(all), 60));
  for (const [colour, all] of Object.entries(tail)) put(`tail_wires_${colour}`, 'tail_wiring', SLOT_OF[colour], make(`tail_wires_${colour}`, () => join(all), 60));
}
const E_Y = (i) => -8.3 + 1.5 * i, AIR_PLUG = (i) => { const z = 1.7 * (i - 1.5) - 0.2, c = Math.cos(23.1 * RAD), s = Math.sin(23.1 * RAD); return [-109.44, 26.6 - 2.9 * c - s * z, 13 - 2.9 * s + c * z]; };

export function onboard({ put, make, QUARTERS, PACK, AIR, LEAN }) {
  // ---- the four controllers ----
  const esc = controller(), LAYERS = [['board', 'Black circuit board', () => esc.board], ['pads', 'Gold pads', () => join(esc.gold)], ['chips', 'Black chips', () => join(esc.chips)], ['caps', 'Brown capacitors', () => join(esc.caps)], ['metal', 'Solder', () => join(esc.metal)]];
  const SIGNALS = { top_right: 'White wire', bottom_right: 'Purple wire', top_left: 'Green wire', bottom_left: 'Yellow wire' };
  for (const q of QUARTERS) {
    const [y, z, turn] = ESC_AT[q], at = { at: [ESC_X, y, z], turn }, group = `esc_${q}`;
    for (const [kind, slot, solid] of LAYERS) put(`esc_${kind}_${q}`, group, slot, make(`esc_${kind}`, solid), at);
    put(`esc_leads_${q}`, group, 'Black rubber', make(`esc_leads_${q}`, () => motorLeads(q), 50));
    const runs = powerRuns(q), lead = (line) => wire(line, THICK, { each: 5, segments: 16 });
    put(`esc_red_${q}`, group, 'Red silicone lead', make(`esc_red_${q}`, () => lead(runs[0]), 50));
    put(`esc_black_${q}`, group, 'Black silicone lead', make(`esc_black_${q}`, () => join(lead(runs[1]), signalLeads(q)[1], runs.map((line) => { const [, ye, ze] = line.at(-1); return prism(circle(THICK + 0.22, 18, [ye, ze]), RING + 0.02, RING + 1.6, { bevel: 0.15, holes: [circle(THICK - 0.3, 14, [ye, ze])] }); })), 50));
    put(`esc_signal_${q}`, group, SIGNALS[q], make(`esc_signal_${q}`, () => signalLeads(q)[0], 50));
  }
  rest({ put, make, AIR, LEAN });
  packs({ put, make, PACK });
  wiring({ put, make });
}
