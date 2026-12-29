// The guitar's own numbers (2026-12-29), in millimetres: used by the package (tools/telecaster-20261229) and by the tour. x runs from the saddles
// (0) to the nut, y to the low string's side, z out of the front; the body's middle is z = 0. tools/telecaster-20261229/README.md says what
// was read from photographs, what is a standard size and what is schematic.
export const UNIT = 0.0028;
export const SCALE = 647.7, THICK = 44.45, TOP = THICK / 2, BACK = -TOP, ROUND = 3.2;
export const fretAt = (n) => SCALE * 2 ** (-n / 12); // from the saddles: each fret leaves 1 / 2^(1/12) of the string
export const FRETS = 22, BOARD_END = 171.6, BOARD_TOP = 31.75;
export const NUT_HALF = 21.4, END_HALF = 28;
export const boardHalf = (x) => END_HALF + (NUT_HALF - END_HALF) * (x - BOARD_END) / (SCALE - BOARD_END);
// The body's neck pocket takes the bought neck closely: its walls follow the neck's own taper (half its width at x), the wood under the neck ends flush with it.
export const pocketHalf = (x) => boardHalf(x) + 0.15;
// strings: 0 the low E ... 5 the high E
export const STRING_R = [0.62, 0.5, 0.4, 0.28, 0.22, 0.18].map((r) => r * 1.12);
export const stringY = (k, x) => { const at = 27 - 10.8 * k, nut = 17.3 - 6.92 * k; return at + (nut - at) * x / SCALE; };
export const SADDLE_Z = 35.6, NUT_Z = 33.6;
export const HEAD_FACE = 22.6, HEAD_THICK = 14;
export const posts = Array.from({ length: 6 }, (unused, k) => [SCALE + 30 + 25 * k, 17.5 - 7.2 * k]);

// ---- outlines ----
const lerp = (a, b, t) => a + (b - a) * t;
export function smooth(points, per = 6, closed = false) { // (centripetal enough for evenly spaced points: Catmull-Rom)
  const n = points.length, at = (i) => (closed ? points[(i + n) % n] : points[Math.min(n - 1, Math.max(0, i))]), out = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) for (let k = 0; k < per; k++) { const t = k / per, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; out.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3))); }
  if (!closed) out.push(points[n - 1]);
  return out;
}
// The body's edge from the photograph of the bare body (both perspectives taken out by the strips' and the holes' spacing), from the neck pocket's
// low side, round the tail, to the pocket's high side.
const TRACE = [[234.6, pocketHalf(234.6)], [235.2, 36], [240.4, 50], [247, 64], [251.6, 78.5], [253.8, 93.6], [252.6, 108], [247, 121.4], [236.8, 131.5], [223.4, 137.5], [209, 140], [194.4, 139.8], [180.1, 137.1], [166, 133.2], [151.9, 128.8], [138.3, 123.7], [124.9, 118.4], [110.8, 115], [96.3, 115.4], [82.2, 119.6], [68.7, 125.5], [55.7, 132], [42.6, 138.6], [29.4, 145], [16, 150.7], [2.2, 155.6], [-11.9, 159.4], [-26.3, 161.9], [-40.9, 163], [-55.5, 162.8], [-70.1, 160.9], [-84.1, 157], [-97.4, 151], [-109.6, 143], [-120.6, 133.4], [-130.4, 122.6], [-138.5, 110.4], [-144.2, 97], [-147.9, 82.9], [-150.2, 68.5], [-151.4, 53.9], [-151.9, 39.3], [-152.1, 24.7], [-152.1, 10.1], [-152.1, -4.6], [-151.9, -19.2], [-151.3, -33.8], [-150.4, -48.5], [-149, -62.9], [-147, -77.4], [-143.8, -91.7], [-139, -105.6], [-131.7, -118.1], [-122.6, -129.5], [-112, -139.6], [-99.8, -148], [-87, -154.8], [-73.5, -159.6], [-59.1, -162.2], [-44.4, -162.8], [-29.9, -161.4], [-15.5, -158.8], [-1.4, -155], [12.4, -150.1], [25.9, -144.5], [39.2, -138.3], [52.3, -131.8], [65.5, -125.3], [78.9, -119.6], [92.9, -115.6], [107.4, -114.6], [121.8, -117], [135.5, -121.7], [149, -127.2], [162.8, -132.2], [176.8, -136.3], [191.2, -138.9], [205.8, -139.4], [220.2, -137], [233.6, -131.2], [243, -121.4], [243.8, -108.8], [234.8, -98.4], [220.9, -92], [207.1, -86.8], [194.6, -79.4], [185, -68.8], [180.4, -55.4], [182.8, -41.6], [191, -32.6]];
export const EDGE = smooth(TRACE, 3);
export const TONGUE = [[199, -28.3], [208, 0.1 - boardHalf(208)], [237, 0.1 - boardHalf(237)], [241.8, -24.9], [243.2, -20.4], [243.2, 20.4], [241.8, 24.9], [237, boardHalf(237) - 0.1]]; // the neck pocket's floor, on to the edge
export const POCKET_END = 178.5, POCKET_FLOOR = TOP - 15.9;
const round = (points, r, n = 5) => { // a polygon with round corners
  const N = points.length;
  return points.flatMap((p, i) => { const a = points[(i + N - 1) % N], b = points[(i + 1) % N], R = Array.isArray(r) ? r[i] : r, u = [a[0] - p[0], a[1] - p[1]], v = [b[0] - p[0], b[1] - p[1]], U = Math.hypot(...u), V = Math.hypot(...v), cos = (u[0] * v[0] + u[1] * v[1]) / U / V, half = Math.acos(cos) / 2, d = Math.min(R / Math.tan(half), U * 0.48, V * 0.48);
    if (d < 0.05) return [p];
    const A = [p[0] + u[0] / U * d, p[1] + u[1] / U * d], B = [p[0] + v[0] / V * d, p[1] + v[1] / V * d], rr = d * Math.tan(half), m = [u[0] / U + v[0] / V, u[1] / U + v[1] / V], M = Math.hypot(...m), c = [p[0] + m[0] / M * rr / Math.sin(half), p[1] + m[1] / M * rr / Math.sin(half)];
    let a0 = Math.atan2(A[1] - c[1], A[0] - c[0]), a1 = Math.atan2(B[1] - c[1], B[0] - c[0]); while (a1 - a0 > Math.PI) a1 -= 2 * Math.PI; while (a1 - a0 < -Math.PI) a1 += 2 * Math.PI;
    return Array.from({ length: n + 1 }, (unused, k) => [c[0] + rr * Math.cos(lerp(a0, a1, k / n)), c[1] + rr * Math.sin(lerp(a0, a1, k / n))]); });
};
export const stadium = ([ax, ay], [bx, by], r, n = 9) => { const a = Math.atan2(by - ay, bx - ax), arc = (cx, cy, from) => Array.from({ length: n + 1 }, (unused, k) => [cx + r * Math.cos(from + Math.PI * k / n), cy + r * Math.sin(from + Math.PI * k / n)]); return [...arc(bx, by, a - Math.PI / 2), ...arc(ax, ay, a + Math.PI / 2)]; };
export const rounded = round;
export const POCKETS = { // (the order they are cut in here is ours)
  neckPickup: { floor: TOP - 18, loop: round([[143.5, -36], [143.5, 36], [150, 41.5], [159, 41.5], [166, 30], [166, -30], [159, -41.5], [150, -41.5]], 5) },
  slot: { floor: TOP - 20, loop: stadium([126.2, 0.4], [85, -43], 5.6) },
  bridgePickup: { floor: TOP - 22, loop: round([[35.6, -38], [17, -22], [20.6, 26], [46.5, 38], [61, 23], [56, -24]], 6) },
  controls: { floor: TOP - 38, loop: stadium([47.5, -92.5], [-61.5, -92.5], 15.6, 12) },
};
// The drilled ways for the wires: [from, to] on their axis, radius, depth. The three inner ones were drilled in the strips before the glue-up
// (the owner, 2026-12-25; their course from the pen marks on the board: one square across, two in line with the slot); the jack's goes in from the edge.
export const BORES = {
  bridge: { from: [30, -92], to: [30, -20], z: 5.2, r: 4.76, between: ['controls', 'bridgePickup'] },
  neck: { from: [41.05, -89.3], to: [87, -40.89], z: 7.6, r: 4.76, between: ['controls', 'slot'] },
  middle: { from: [122, -4.02], to: [146, 21.26], z: 9.6, r: 4.76, between: ['slot', 'neckPickup'] },
  jack: { from: [-55, -175], to: [-55, -95], z: -1, r: 11.1, between: ['edge', 'controls'] },
};
// The inner ways through the strips: which strips each crosses, in the drill's order, and how far along x its axis is at a height y.
export const PREDRILLED = Object.freeze([['bridge', [13, 12, 11]], ['neck', [13, 12, 11]], ['middle', [9, 8]]]);
export const wayAt = ({ from, to }, y) => from[0] + (to[0] - from[0]) * (y - from[1]) / (to[1] - from[1]);
export const STRING_HOLES = Array.from({ length: 6 }, (unused, k) => [-15, 27 - 10.8 * k]);
export const BRIDGE_SCREWS = [[-6, 32.4], [-6, 10.8], [-6, -10.8], [-6, -32.4]];
export const NECK_SCREWS = [[190, 19], [190, -19], [228, 19], [228, -19]];
// ---- the strips, from the low side (1) to the high side (17): their order of light and dark read from the same photograph, their colours from the two on the bench in neutral light ----
export const STRIP = 19.5, STRIP_FROM = 165, STRIPS = 17; // strip n lies between y = 165 - 19.5 n and the next
export const STRIP_COLOURS = [[67, 54, 46], [75, 62, 52], [89, 75, 63], [134, 117, 94], [101, 86, 73], [143, 126, 102], [88, 74, 62], [99, 85, 72], [99, 84, 71], [88, 74, 62], [83, 70, 58], [81, 67, 57], [143, 126, 102], [84, 70, 59], [86, 72, 61], [86, 73, 62], [102, 87, 74]];
export const BLANK = [-172, 268]; // the blank's two ends
// ---- the pickguard, read again from the photograph of the finished guitar on 2026-12-29 (its camera fitted to the frets and to the body's own
// outline; the eight screws agree with the pilot holes in the photograph of the bare white body within 0.6 mm; README.md has the figures) ----
// The high side follows the body's own edge: how far inside it the sheet ends, every 15 mm from the waist round the horn and the cutaway to the neck.
export const GUARD_INSIDE = [5.8, 5.8, 6.1, 6.2, 6.8, 7.7, 8.1, 8.4, 8.5, 8.4, 7.9, 7.4, 7.1, 6.4, 4.9, 3.8, 4.4, 4.7, 4.3, 3.8, 3.8, 5, 5.3];
export const GUARD = (() => {
  const low = 51.5, front = 65, sides = [40.5, -42.3]; // the straight edge toward the bridge, and the notch round the bridge's plate
  const beside = (x) => boardHalf(x) + 0.9; // along the neck
  const left = smooth([[62.6, 82.7], [75.3, 84.5], [88, 85.3], [100.8, 85.3], [113.5, 84.2], [126.2, 82.6], [138.7, 80.3], [151.1, 77.2], [163.4, 73.5], [175.3, 69], [186.9, 63.6], [198, 57.3], [208.5, 50.1], [216.8, 40.5], [222, beside(222)]], 3);
  const start = EDGE.findIndex(([x, y]) => x > 50 && y < 0), edge = smooth(TRACE, 6).slice(2 * start), inside = smooth(GUARD_INSIDE.map((v, i) => [15 * i, v]), 5); let way = 0;
  const right = edge.map((p, i) => { const a = edge[Math.max(0, i - 1)], b = edge[Math.min(edge.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (i) way += Math.hypot(p[0] - a[0], p[1] - a[1]); const k = inside.findIndex(([s]) => s >= way), [s1, d1] = inside.at(k), [s0, d0] = inside[Math.max(0, k - 1)], d = k > 0 ? lerp(d0, d1, (way - s0) / (s1 - s0)) : d1; return { way, at: [p[0] - (b[1] - a[1]) / l * d, p[1] + (b[0] - a[0]) / l * d] }; });
  // (it runs straight into the lower corner, and to the neck at the other end)
  const curve = right.filter((p) => p.way > 15 && p.at[1] < -beside(p.at[0])).map((p) => p.at), to = (a, b, axis, v) => { const t = (v - a[axis]) / (b[axis] - a[axis]); return a.map((c, k) => lerp(c, b[k], t)); };
  const corner = to(curve[2], curve[0], 0, low), tip = to(curve.at(-3), curve.at(-1), 1, -beside(curve.at(-1)[0]));
  const plate = [58, -92.5], r = 16.8, notch = Array.from({ length: 19 }, (unused, k) => { const t = Math.PI * (k / 18 - 0.5); return [plate[0] + r * Math.cos(t), plate[1] + r * Math.sin(t)]; }); // round the control plate
  const line = [[[low, 80.3], 5], ...left.map((p, i) => [p, i === left.length - 1 ? 1.3 : 0]), [[170.6, beside(170.6)], 0], [[170.6, -beside(170.6)], 0], [tip, 1.3], ...curve.filter((p) => Math.hypot(p[0] - tip[0], p[1] - tip[1]) > 6.8).reverse().map((p) => [p, 0]), [corner, 4.6],
    [[low, notch[0][1]], 0], ...notch.map((p) => [p, 0]), [[low, notch.at(-1)[1]], 0], [[low, sides[1]], 0], [[front, sides[1]], 3], [[front, sides[0]], 3], [[low, sides[0]], 0]];
  return round(line.map(([p]) => p), line.map(([, own]) => own), 6);
})();
export const GUARD_SCREWS = [[58.1, 74.6], [139.5, 74.4], [213.5, 35.3], [173.8, -36.3], [229.2, -112.3], [164.4, -116.8], [58.1, -116.8], [58.1, -61.6]];

// ---- the making: numbers the package and the rig share ----
export const CUTTER = 4.76; // the drawn cutter's radius
export const ABOUT = [...EDGE, ...TONGUE]; // the whole outline, the tongue included (counter-clockwise)
export const outside = (d) => ABOUT.map((p, i) => { const n = ABOUT.length, a = ABOUT[(i + n - 1) % n], b = ABOUT[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] + (b[1] - a[1]) / l * d, p[1] - (b[0] - a[0]) / l * d]; });
export const BLANK_Y = [STRIP_FROM - STRIPS * STRIP, STRIP_FROM];
export const HOLD_SCREWS = [[-158, 151], [-158, -152], [255, 152], [255, -152]]; // the board's four corners (the owner, 2026-12-25)
export const CLAMPS = [[-128, -1], [-20, 1], [92, -1], [204, 1]]; // x, and under (-1) or over (1) the board
export const PIPE = 30; // how far a clamp's pipe stands off the board's face
export const SEAMS = Array.from({ length: STRIPS - 1 }, (unused, k) => STRIP_FROM - STRIP * (k + 1));
export const GLUE_RINGS = 96, GLUE_SIDES = 6;
export const SHEET = [-186, -196, 284, 196]; // the fibreboard sheet the template is cut from
// The skins of what is still to be cut, as bands of point pairs: a pocket's [top ahead of the cutter's round, the wall before it, the untouched rest,
// the wall along that]; the way round's [the untouched way, the top before the round, the wall before it].
export const UNCUT = { lanes: 13, pocket: [13, 13, 2, 2], way: [ABOUT.length + 1, 13, 13, ABOUT.length + 1] };
// The timber finish leaves each material's controls here (studio-finishes-guitar-20261229.js), and the tour's rig sets them all.
// The can's strokes over the body: from side to side, a step further along x each time (millimetres); this share of a stroke crosses, the rest steps on.
export const SPRAY = Object.freeze({ strokes: 7, from: -100, to: 250, half: 190, cross: 0.8 });
export const CONTROLS = { body: [], walnut: [], maple: [], board: [], pearl: [], foil: [], printed: [], mirror: [] };
