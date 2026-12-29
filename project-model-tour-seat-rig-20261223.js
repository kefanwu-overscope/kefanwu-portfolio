// The Mk.7 driver seat's tour (seven-tours-20261223): how its parts stand at any moment. The beats are in project-model-tour-seat-20261223.js.
//
// The package of the page (assets/studio-motion/seat-mk7-20270118/) is posed group by group: opened, its pads off, its screws out, the seat
// over its frame. The sheet that is cut and bent is a mesh of the tour's own (project-model-tour-seat-fold-20261224.js); torch, table and
// bender are loaded after the start. Every channel at 0 is the page's cover. No state is kept: a seek lands on the same picture either way.
// What is recorded, read from photographs or schematic: tools/model-tour/README.md, "The Mk.7 driver seat's tour", and tools/seat-mk7-20261224/README.md.
import { BACK_PLACE, FACE, foldingSeat, UNIT } from './project-model-tour-seat-fold-20261224.js';
import { plasmaCutter, SLOTS as CUTTER_SLOTS, STEP as CUTTER_STEP, TABLE } from './project-model-tour-plasma-cutter-20261224.js';
import { sheetBender, SLOTS as BENDER_SLOTS, STEP as BENDER_STEP, strokeAt } from './project-model-tour-sheet-bender-20261224.js';
import { slotFinishes } from './project-model-tour-seat-kits-20261224.js';
import { panelPlaces, seatSheet } from './seat-sheet-20261224.js';

export const MM = UNIT;
export const LIGHTER = Object.freeze({ round: 48, step: 8, across: 6 }); // (the tour's own sheet: fewer points than the package's, for a phone; the two are never changed in the picture)
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), eased = (u) => { u = clamp(u); return u * u * u * (u * (6 * u - 15) + 10); };
const add = (a, b, k = 1) => [a[0] + k * b[0], a[1] + k * b[1], a[2] + k * b[2]], mix = (a, b, t) => a + (b - a) * t, mixed = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
export const times = ([ax, ay, az, aw], [bx, by, bz, bw]) => [aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz];
export const rotated = ([x, y, z, w], [a, b, c]) => { const u = 2 * (y * c - z * b), v = 2 * (z * a - x * c), t = 2 * (x * b - y * a); return [a + w * u + y * t - z * v, b + w * v + z * u - x * t, c + w * t + x * v - y * u]; };

// ---- the package, opened: where a group goes in the model's units, and the shares of the whole way it is late and takes ----
// (the same table as OPEN in tools/seat-mk7-20261224/parts.mjs, whose ways are checked there for contact; a room test compares the two)
const left = (rows) => Object.entries(rows).flatMap(([group, [x, y, z, late, span]]) => [[`${group}-left`, [x, y, z, late, span]], [`${group}-right`, [x, -y, z, late, span]]]);
export const OPEN = Object.freeze(Object.fromEntries([
  ['pad-back', [-0.1981, 0, 0.5442, 0.42, 0.45]], ['pad-pan', [0.0363, 0, 0.4425, 0.5, 0.45]], ...left({ 'pad-wing': [-0.4737, 0.1903, 0.4484, 0.18, 0.45], 'pad-ear': [-0.5737, 0.422, 0.5431, 0, 0.45] }),
  ['strips-back', [-0.1402, 0, 0.1327, 0.55, 0.45]], ['strips-pan', [0.0107, 0, 0.1308, 0.55, 0.45]], ...left({ 'strips-wing': [-0.0991, 0.1365, 0.0938, 0.5, 0.45], 'strips-ear': [0.0219, 0.1711, -0.0207, 0.55, 0.45] }),
  ['screws-pan', [0.0227, 0, 0.277, 0.55, 0.45]], ['screws-head', [-0.278, 0, 0, 0.55, 0.45]], ['frame-under', [-0.029, 0, -0.354, 0.55, 0.45]], ['frame-upper', [0.4247, 0, 0, 0.3, 0.35]],
  ['edging-pan-front', [-0.1154, 0, 0.0095, 0.12, 0.4]], ['edging-head-tab', [0, 0, 0.1158, 0.12, 0.4]],
  ...left({ 'edging-arch-front': [-0.1154, 0, 0.0095, 0.12, 0.4], 'edging-arch-outside': [-0.0463, 0, 0.1062, 0.12, 0.4], 'edging-pan-side': [0, -0.1158, 0, 0.12, 0.4], 'edging-back-side': [0, -0.1158, 0, 0.55, 0.4],
    'edging-hip-curve': [-0.0797, 0, -0.084, 0.12, 0.4], 'edging-wing-lower-edge': [-0.0992, -0.0524, -0.0287, 0.55, 0.4], 'edging-ear-lower-edge': [-0.1039, 0.0072, -0.0507, 0.12, 0.4],
    'edging-ear-outside': [-0.0358, 0.0178, 0.1087, 0.12, 0.4], 'edging-wing-lip': [-0.0007, 0.0144, 0.1149, 0.12, 0.4], 'edging-back-top': [0, 0, 0.1158, 0.55, 0.4] }),
]));
export const wayOf = (group, opened) => { const leg = OPEN[group]; if (!leg) return [0, 0, 0]; const u = eased((opened - leg[3]) / leg[4]); return [leg[0] * u, leg[1] * u, leg[2] * u]; };
const directionOf = (group) => { const [x, y, z] = OPEN[group] || [0, 0, 1], l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; };

// ---- the package's places the beats speak of ----
const panels = panelPlaces({ bends: 1 }), BACK_ORIGIN = BACK_PLACE[3];
// A point of a panel: u across the seat (left positive), v up the panel, w off its face toward the driver, mm.
export const onPanel = (panel, [u, v, w = 0]) => { const [x, y, z, o] = panels.get(panel); return [0, 1, 2].map((k) => o[k] + MM * (x[k] * u + y[k] * v + z[k] * w)); };
const PAN = panels.get('pan');

// ---- the two straps of the fourth beat: down through the pan's openings, round the bar under it, and up again beside themselves ----
// (schematic: how they lie; the bar and the openings are the package's. v and w in the pan's coordinates, mm; the bar's middle at v -240)
export const BAR = Object.freeze({ v: -240, w: -17.89, r: 12.7 });
export const STRAP = Object.freeze({ half: 25, deep: 1.5, u: 104, long: 1500, fine: 420 });
const round = (degrees, r = BAR.r + 0.5 * STRAP.deep + 0.2) => [BAR.v + r * Math.cos(degrees * Math.PI / 180), BAR.w + r * Math.sin(degrees * Math.PI / 180)];
export const STRAP_WAY = (() => {
  // (down in front of the bar, under it, and up again behind it: the opening is wide enough for both)
  const knots = [[-232, 300], [-243, 150], [-250.5, 70], [-253.6, 30], [-254.4, 8], [-254.4, -6], ...[180, 205, 230, 255, 280, 305, 330, 0].map((a) => round(a)), [-225.6, -6], [-225, 8], [-222.6, 26], [-216, 56], [-204, 104], [-194, 145]];
  const points = [], spline = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  for (let i = 0; i + 1 < knots.length; i++) { const [a, b, c, d] = [knots[Math.max(0, i - 1)], knots[i], knots[i + 1], knots[Math.min(knots.length - 1, i + 2)]], n = Math.max(3, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 1.6)); for (let k = 0; k < n; k++) points.push([0, 1].map((x) => spline(a[x], b[x], c[x], d[x], k / n))); }
  points.push(knots.at(-1)); const long = [0]; for (let i = 1; i < points.length; i++) long.push(long[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  return Object.freeze({ points, long, total: long.at(-1) });
})();
// The place q mm along that way (before its beginning: straight on upward), and the way there.
export function strapAt(q) {
  const { points, long } = STRAP_WAY; let i = 0;
  if (q > 0) { let a = 0, b = long.length - 2; while (a < b) { const m = (a + b + 1) >> 1; if (long[m] <= q) a = m; else b = m - 1; } i = a; }
  const p = points[i], n = points[i + 1], l = long[i + 1] - long[i], t = (q - long[i]) / l, d = [(n[0] - p[0]) / l, (n[1] - p[1]) / l];
  return { at: [p[0] + (n[0] - p[0]) * t, p[1] + (n[1] - p[1]) * t], way: d };
}
const STRAP_ROWS = [...Array.from({ length: STRAP.fine / 3 + 1 }, (unused, i) => 3 * i), ...Array.from({ length: 24 }, (unused, i) => STRAP.fine + (STRAP.long - STRAP.fine) * (i + 1) / 24)];
// `fed`: 0 its end is over the picture, 1 it lies round the bar and stands up beside itself.
export const strapPoints = (side, fed, array, normal = null) => {
  const end = mix(-260, STRAP_WAY.total, fed), { half, deep, u } = STRAP, [X, Y, W, O] = PAN; let k = 0;
  const put = (a, [v, w], n, x) => { for (let c = 0; c < 3; c++) { array[k + c] = O[c] + MM * (X[c] * a + Y[c] * v + W[c] * w); if (normal) normal[k + c] = X[c] * x + Y[c] * n[0] + W[c] * n[1]; } k += 3; };
  for (const s of STRAP_ROWS) {
    const { at, way } = strapAt(end - s), n = [way[1], -way[0]], up = [at[0] + n[0] * deep / 2, at[1] + n[1] * deep / 2], down = [at[0] - n[0] * deep / 2, at[1] - n[1] * deep / 2], a = side * u;
    put(a - half, up, n, 0); put(a + half, up, n, 0); put(a - half, down, [-n[0], -n[1]], 0); put(a + half, down, [-n[0], -n[1]], 0);
    put(a - half, up, [0, 0], -1); put(a - half, down, [0, 0], -1); put(a + half, up, [0, 0], 1); put(a + half, down, [0, 0], 1);
  }
  return array;
};
const strapSpec = (name, side) => {
  const rows = STRAP_ROWS.length, vertices = 8 * rows, index = [], uv = new Float32Array(2 * vertices), quad = (a, b, c, d) => index.push(a, b, c, a, c, d);
  STRAP_ROWS.forEach((s, i) => { for (let k = 0; k < 8; k++) { uv[2 * (8 * i + k)] = [-1, 1, -1, 1, -1, -1, 1, 1][k] * STRAP.half; uv[2 * (8 * i + k) + 1] = s; } });
  // (x across, the way down it, and the face's normal: X x way is the normal's other way round, so the winding is turned with it)
  for (let i = 0; i + 1 < rows; i++) { const a = 8 * i, b = 8 * (i + 1); quad(a, a + 1, b + 1, b); quad(a + 3, a + 2, b + 2, b + 3); quad(a + 5, a + 4, b + 4, b + 5); quad(a + 6, a + 7, b + 7, b + 6); }
  quad(1, 0, 2, 3); let made = null; const normal = new Float32Array(3 * vertices), end = 8 * (rows - 1); quad(end, end + 1, end + 3, end + 2);
  return Object.freeze({ name, group: 'straps', vertices, material: Object.freeze({ like: 'Belt under the driver, left' }),
    build: () => ({ position: strapPoints(side, 0, new Float32Array(3 * vertices), normal), index: Uint16Array.from(index), attributes: { uv: { array: uv, size: 2 } } }),
    changed: (pose) => `${pose.fed}`, positions: (pose, array) => { made = pose.fed; return strapPoints(side, made, array, normal); }, normals: (array) => array.set(normal) });
};

// ---- the making: where table and bender stand, and the ways of the sheet between them ----
// (both turned so that the sheet's front looks at the seat's front: it goes from one to the other without a turn, and by one tilt to its place)
export const TABLE_AT = Object.freeze({ origin: Object.freeze([-2.6, 0, 0.6]), turn: -90 }), BENDER_AT = Object.freeze({ origin: Object.freeze([-0.22, 0, 0.9]), turn: -90 });
let made = null;
const tools = () => {
  if (made) return made;
  const sheet = seatSheet(LIGHTER);
  return (made = { fold: foldingSeat({ sheet, shown: (pose) => pose.sheet }), cutter: plasmaCutter({ sheet, shown: (pose) => pose.cutter, frame: TABLE_AT, fallen: true }) });
};
// (the kits' own files and places need no sheet: the renderer asks for them before the sheet is made)
const bender = sheetBender({ shown: (pose) => pose.bender, frame: BENDER_AT });
const CUTTER_PARTS = Object.freeze(['table', 'holds', 'torch', 'lead']);
export const cutPlanOf = () => tools().cutter.plan;
// Shares of the torch's whole way: where the second belt opening and the outline begin and end.
export const cutMarks = () => { const { loops, total } = cutPlanOf(), opening = loops.at(-2), outline = loops.at(-1); return { opening: [opening.from / total, opening.to / total], outline: [outline.from / total, outline.to / total] }; };
const ENTRY = 16, LIES = 0.012; // how high the blank goes into the bender, and how close it then lies on its bed, mm
const FLAT = [[0, -1, 0], [1, 0, 0], [0, 0, 1]], TILT = Math.atan2(BACK_PLACE[1][2], BACK_PLACE[1][0]);
const ORIGIN = { table: [TABLE_AT.origin[0] - TABLE.middle * MM, 0, TABLE_AT.origin[2] + FACE], bender: bender.sheetIn('pan').place[3] };
function placeOfSheet({ rise, enter, press, seat }) {
  // straight up from the slats to the height at which it goes into the bender, along at that height, and down on its bed
  const over = ORIGIN.bender[2] + ENTRY * MM, at = [mix(ORIGIN.table[0], ORIGIN.bender[0], enter), 0, press > 0 ? mix(over, ORIGIN.bender[2] + LIES * MM, press) : mix(ORIGIN.table[2], over, rise)];
  if (seat <= 0) return [...FLAT, at];
  const a = TILT * seat, y = [Math.cos(a), 0, Math.sin(a)], w = [-Math.sin(a), 0, Math.cos(a)];
  // (it turns about a point 150 mm up its back, which goes the short way)
  const p = add(at, [150 * MM, 0, 0]), q = add(BACK_ORIGIN, BACK_PLACE[1], 150 * MM), m = add(mixed(p, q, seat), [0, 0, 0.16 * Math.sin(Math.PI * seat)]);
  return seat >= 1 ? BACK_PLACE : [FLAT[0], y, w, add(m, y, -150 * MM)];
}

// ---- what goes white with its distance: near the cut only the metal round it is there; as the view opens the whole table is. Table and
// hold-downs go white where the sheet does in the picture, whatever their height (project-model-tour-seat-kits-20261224.js, `behind`), and
// the legs toward the floor. The bender's stand goes white with its depth. (Seen from far above, a distance is a height.) ----
const FAR = Object.freeze({ focus: [0, 0, 0], near: 1e5, far: 2e5, presence: 1 }), CUT_AT = [TABLE_AT.origin[0] - 1.61, 0.04];
const growing = (from, to, wide) => from * (to / from) ** wide;
// (near the cut from close to it and over a long way: gone within a hand's width of its rim, the even grey sheet looked as if it had a dark ring of smoke
// round it. As the view opens the white leaves the middle first)
const rimAt = (wide, presence) => ({ focus: [mix(CUT_AT[0], TABLE_AT.origin[0], wide), mix(CUT_AT[1], 0, wide), TABLE_AT.origin[2] + 2 * FACE], near: growing(0.1, 6.53, Math.sqrt(wide)), far: growing(1.9, 8.27, wide), presence });
// The torch and its lead go white upward from where the torch works, no sooner than the sheet behind them in the picture; in the whole view
// that is over the page past the table.
const upAt = (wide, focus, presence) => ({ focus, near: growing(130, 990, wide) * MM, far: growing(230, 1390, wide) * MM, presence });
const STAND = Object.freeze({ focus: [BENDER_AT.origin[0], 0, BENDER_AT.origin[2] + 40], near: 40 + BENDER_AT.origin[2] + 0.35, far: 40 + BENDER_AT.origin[2] + 1.1 });

// ---- the cut's light: a small white point in the slot, and short pale sparks under the sheet, along the slats (schematic) ----
const SPARKS = 44, LIFE = 0.3, TOP = 2 * FACE / UNIT;
const noise = (i, k) => { const x = Math.sin(127.1 * i + 311.7 * k) * 43758.5453; return x - Math.floor(x); };
const disc = (r, z, tall = 0, n = 28) => { // (with `tall`: and the thin bright column from it up to the torch)
  const position = new Float32Array(3 * (tall ? 3 * n + 1 : n + 1)), index = []; for (let i = 0; tall && i < n; i++) { const a = 2 * Math.PI * i / n, j = (i + 1) % n, b = n + 1; [[1.1, z], [0.8, tall]].forEach(([q, h], k) => position.set([q * MM * Math.cos(a), q * MM * Math.sin(a), h * MM], 3 * (b + k * n + i))); index.push(b + i, b + j, b + n + j, b + i, b + n + j, b + n + i); }
   position[2] = z * MM; for (let i = 0; i < n; i++) { const a = 2 * Math.PI * i / n; position.set([r * MM * Math.cos(a), r * MM * Math.sin(a), z * MM], 3 * (i + 1)); index.push(0, i + 1, (i + 1) % n + 1); } return { position, index: Uint16Array.from(index) }; };
const sparkPoints = (pose, array) => {
  array.fill(0); if (!pose.spot) return array;
  for (let i = 0; i < SPARKS; i++) {
    const turns = pose.t / LIFE - i / SPARKS, birth = Math.floor(turns), age = (turns - birth) * LIFE, born = pose.t - age, from = pose.spotAt(born), k = 24 * i; if (!from) { array.fill(0, k, k + 24); continue; }
    const a = 2 * noise(i, birth) - 1, out = 0.3 + 2.6 * noise(i + 50, birth), speed = 260 + 300 * noise(i + 90, birth), d = [0.12 * a, noise(i + 17, birth) < 0.7 ? -out : out, -0.55], long = 9 + 15 * noise(i + 130, birth), share = age / LIFE, wide = 0.75 * (1 - share * share);
    const tip = [0, 1, 2].map((c) => from[c] + MM * d[c] * (speed * age + 1) - (c === 2 ? 4900 * age * age * MM : 0)), tail = [0, 1, 2].map((c) => tip[c] - MM * d[c] * Math.min(long, speed * age));
    [[1, 0, 0], [0, 1, 0]].forEach((side, j) => { [[tail, -1], [tail, 1], [tip, 1], [tip, -1]].forEach(([p, s], m) => { for (let c = 0; c < 3; c++) array[k + 12 * j + 3 * m + c] = p[c] + side[c] * s * wide * MM; }); });
  }
  return array;
};
const sparkIndex = Uint16Array.from({ length: SPARKS * 2 * 6 }, (unused, i) => 4 * Math.floor(i / 6) + [0, 1, 2, 0, 2, 3][i % 6]);

// ---- the rig ----
const leaving = (away) => 1 - clamp((away - 0.62) / 0.3); // (what goes up and out of the picture is gone before it would stop)
const whole = (v) => { v = clamp(v); return v * v * (3 - 2 * v); }; // (the kits' own way from their channel to a presence: sheet and table are there alike)
const CLEAR = 2000; // how far the torch goes up when it has cut, mm
const INSIDE = 13.2 * MM - 2 * FACE; // the pan's screws up by this much: they end inside the round plate
const PADS = ['pad-back', 'pad-pan', 'pad-wing-left', 'pad-wing-right', 'pad-ear-left', 'pad-ear-right'];
export const CHANNELS = Object.freeze([
  'open',   // the package opened, 0 to 1
  'pads',   // the pads: 0 not there, 1 on (between: coming from farther out along their own way)
  'peel',   // the pads off, ears first, then wings, back and pan, 0 to 1
  'press',  // the back pad pressed on again while the others are off, 0 to 1
  'fed',    // the two straps, 0 over the picture, 1 round the bar
  'away',   // everything of the package up and out of the picture, 0 to 1
  'gone',   // 1: the package is not there (its frame apart: `frame`)
  'table', 'torch', 'cut', 'line', 'waste', // the cutter: how much of table and torch is there, how far the cut is, the least width of its line, 1: the waste has gone
  'clear',                                  // the torch up and out of the picture
  'wide',                                   // how much of sheet and table is there: 0 round one opening, 1 all
  'rise', 'enter', 'down', 'seat',          // the blank over the table; into the bender; down on its bed; up into the seat's own place
  'blank',                                  // the tour's own sheet: 0 not there, 1 there
  'machine', 'lift', 'stroke',              // the bender; its clamp bar, 1 up; the leaf's stroke
  'lips', 'arches', 'sides',                // the other bends, in their groups
  'off',                                    // the folded sheet up and out of the picture
  'bare',   // 1: the package without its edging and strips
  'trim',   // edging and strips on their ways, 1 off and gone
  'frame',  // 1: the frame under and behind the seat is not there
  'raise',  // how high the seat stands over it, mm
  'screws', // 0 in, 1 out and over their holes, 2 gone
  'inside', // 1: the pan's screws end inside the plate under it (seen from below; what they screw into is not drawn: its kind is not recorded)
  'harness', // the belts, 0 to 1
]);
const isScrew = (group) => group === 'screws-pan' || group === 'screws-head', isFrame = (group) => group === 'frame-under' || group === 'frame-upper';
const isTrim = (group) => group.startsWith('edging-') || group.startsWith('strips-'), isBelt = (group) => group.startsWith('belt-') || group === 'buckle' || group === 'frame-sides';
const TURNS = 4, OUT = 34; // a screw's turns on its way out, and that way, mm
const AWAY = Object.freeze({ position: [0, 0, 0], quaternion: [0, 0, 0, 1], scale: [1, 1, 1], visible: false });
const HOME = Object.freeze({ position: [0, 0, 0], quaternion: [0, 0, 0, 1], scale: [1, 1, 1], visible: true });

export const RIG = Object.freeze({
  channels: CHANNELS, deferParts: true, precompile: true, fades: true, // (fades: the package's own parts are given an opacity here, not only the tour's)
  prepare(manifest) { return { groups: {}, groupOf: new Map(manifest.nodes.map((node) => [node.name, node.group])), at: new Map(manifest.nodes.map((node) => [node.name, node.transform])) }; },
  pose(state, { channels, t = 0, channelsAt = null }) {
    const c = channels, making = c.blank > 0 || c.table > 0;
    const pose = { ...c, t, key: '' };
    pose.cutter = c.table > 0.001 ? { cut: c.cut, table: c.table, torch: c.torch, up: CLEAR * c.clear, waste: 1 - c.waste, line: c.line } : null;
    pose.sheet = c.blank * leaving(c.off) > 0.002 ? {
      bends: { pan: strokeAt('pan', c.stroke).amount, ...Object.fromEntries(['wingLip', 'hipLip', 'hipEnd', 'archLip'].map((kind) => [kind, c.lips])), ear: c.lips, head: c.lips, arch: c.arches, hip: c.sides, wing: c.sides },
      rims: 0, held: 'back', opacity: leaving(c.off), place: placeOfSheet({ rise: c.rise, enter: c.enter, press: c.down, seat: c.seat }),
    } : null;
    if (pose.sheet && c.off > 0) pose.sheet.place = [...pose.sheet.place.slice(0, 3), add(pose.sheet.place[3], [0, 0, 2.8 * c.off])];
    pose.bender = c.machine > 0.002 ? { bend: 'pan', bar: 'long', machine: c.machine, lift: 60 * c.lift, leaf: strokeAt('pan', c.stroke).leaf } : null;
    pose.spot = null; pose.spotAt = () => null;
    if (pose.cutter && c.cut > 0 && c.torch > 0.5) {
      const { cutter } = tools(), tip = (cut) => { const at = cutter.torchAt(cut); return at.cutting ? cutter.point([at.x, at.y, 0]) : null; };
      pose.spot = tip(c.cut); pose.spotAt = (when) => { const own = channelsAt ? channelsAt(Math.max(0, when)) : c; return own.table > 0.5 ? tip(own.cut) : null; };
    }
    pose.making = making;
    // (what a picture depends on, for the renderer's cache; the sparks move with the time)
    pose.key = `${CHANNELS.map((name) => +c[name].toFixed(5)).join()}|${pose.spot ? t.toFixed(4) : ''}`;
    return pose;
  },
  transform(state, pose, part) {
    const { name } = part;
    // (the sheet comes in solid and white, as the table does: its slats never show through it)
    if (name === 'fold-faces' || name === 'fold-edges') return pose.sheet ? { ...tools().fold.place(name, pose), fade: pose.cutter ? rimAt(pose.wide, whole(pose.blank)) : FAR } : AWAY;
    if (name.startsWith('plasma-')) {
      if (!pose.cutter) return AWAY;
      const at = tools().cutter.placeOf(name, pose), presence = at.fade?.presence ?? whole(pose.blank);
      return { ...at, fade: name === 'plasma-torch' || name === 'plasma-lead' ? upAt(pose.wide, at.fade.focus, presence) : rimAt(pose.wide, presence) };
    }
    if (name.startsWith('bender-')) { if (!pose.bender) return AWAY; const at = bender.placeOf(name, pose); return { ...at, fade: { ...(name === 'bender-bed' ? STAND : FAR), presence: at.fade.presence } }; }
    if (name === 'tour-sparks') return pose.spot ? HOME : AWAY;
    if (name === 'tour-point' || name === 'tour-point-rim') { const k = Math.max(1, pose.line / 1.8); return pose.spot ? { ...HOME, position: add(pose.spot, [0, 0, TOP * MM]), scale: [k, k, 1] } : AWAY; }
    if (pose.away >= 1 || (pose.gone >= 1 && !isFrame(part.group))) return AWAY;
    const lift = 2.8 * pose.away, seen = (1 - pose.gone) * leaving(pose.away);
    if (part.group === 'straps') { const there = seen * clamp(pose.fed / 0.04); return there > 0.002 ? { ...HOME, position: [0, 0, lift], opacity: there } : AWAY; }
    const group = part.group, home = state.at.get(name); let position = home.position, quaternion = home.quaternion, opacity = seen;
    if (PADS.includes(group)) {
      const peel = Math.max(pose.open, group === 'pad-back' ? pose.peel * (1 - pose.press) : pose.peel);
      position = add(add(position, wayOf(group, peel)), directionOf(group), 0.5 * (1 - pose.pads));
      if (group === 'pad-pan') position = add(position, [-0.53 * wayOf(group, pose.peel)[2], 0, 0]); // (forward too, clear of the back pad on its way past)
      opacity *= clamp((pose.pads - 0.25) / 0.6);
    } else if (isTrim(group)) { position = add(position, wayOf(group, Math.max(pose.open, group.startsWith('edging-back-top') ? 0 : pose.trim))); // (that piece has the frame's tabs beside it: it comes in where it is)
       opacity *= 1 - Math.max(pose.bare, clamp((pose.trim - 0.55) / 0.4)); }
    else if (isScrew(group)) {
      const out = clamp(pose.screws), far = clamp(pose.screws - 1); position = add(position, wayOf(group, pose.open)); opacity *= 1 - far;
      if (pose.inside > 0 && group === 'screws-pan') position = add(position, rotated(quaternion, [0, 0, 1]), INSIDE * pose.inside);
      if (pose.screws > 0) { position = add(position, rotated(quaternion, [0, 0, 1]), (OUT * out + 60 * far) * MM); quaternion = times(quaternion, [0, 0, Math.sin(Math.PI * TURNS * out), Math.cos(Math.PI * TURNS * out)]); }
    } else if (isFrame(group)) { position = add(position, wayOf(group, pose.open)); opacity = (1 - pose.frame) * leaving(pose.away); }
    else if (isBelt(group)) opacity *= pose.harness;
    if (!isFrame(group) && !isScrew(group)) position = add(position, [0, 0, pose.raise * MM]);
    if (lift) position = add(position, [0, 0, lift]);
    return { position, quaternion, scale: home.scale, visible: opacity > 0.002, opacity };
  },
  carry(state, pose, group, point, name) {
    const at = RIG.transform(state, pose, { name: name || '', group }); if (!at || !at.visible) return point;
    const p = rotated(at.quaternion, point.map((v, i) => v * at.scale[i])); return p.map((v, i) => v + at.position[i]);
  },
  // Where the cut is, for a camera that keeps by it.
  points: { cut: (state, pose) => { const { cutter } = tools(), at = cutter.torchAt(pose.cut); return cutter.point([at.x, at.y, TOP]); } },
  procedural: Object.freeze([
    ...(() => { // (made when the renderer first builds them, after the tour's first frame: the sheet with its cut takes a tenth of a second)
      const lazy = (name, like, own) => Object.freeze({ name, group: name.startsWith('fold') ? 'fold' : 'plasma-sheet', material: Object.freeze({ like, machine: true }), get vertices() { return own().vertices; }, build: () => own().build(), changed: (pose) => own().changed(pose), ...(name.endsWith('raw') || name.endsWith('raw-edges') ? {} : { positions: (pose, array) => own().positions(pose, array), normals: (array) => own().normals(array) }) });
      const find = (kit, name) => () => tools()[kit].procedural.find((spec) => spec.name === name);
      return [['fold', 'fold-faces', 'Seat sheet'], ['fold', 'fold-edges', 'Seat cut edges'], ['cutter', 'plasma-raw', 'Seat sheet'], ['cutter', 'plasma-raw-edges', 'Seat cut edges'], ['cutter', 'plasma-slot', 'Seat sheet'], ['cutter', 'plasma-slot-dark', 'Edging, head tab']].map(([kit, name, like]) => lazy(name, like, find(kit, name)));
    })(),
    strapSpec('tour-strap-left', 1), strapSpec('tour-strap-right', -1),
    Object.freeze({ name: 'tour-sparks', shadow: false, unlined: true, vertices: 8 * SPARKS, material: Object.freeze({ color: '#ffd59a', basic: true, toneMapped: false, side: 'double' }),
      build: () => ({ position: new Float32Array(24 * SPARKS), index: sparkIndex }), changed: (pose) => (pose.spot ? pose.t.toFixed(4) : ''), positions: sparkPoints }),
    Object.freeze({ name: 'tour-point-rim', shadow: false, unlined: true, material: Object.freeze({ color: '#ffe2ae', basic: true, toneMapped: false }), build: () => disc(3.6, 0.16) }),
    Object.freeze({ name: 'tour-point', shadow: false, unlined: true, material: Object.freeze({ color: '#ffffff', basic: true, toneMapped: false }), build: () => disc(2, 0.3, TABLE.standoff) }),
  ]),
  unframed: Object.freeze(['tour-strap-left', 'tour-strap-right', 'tour-sparks', 'tour-point', 'tour-point-rim']),
});

// The torch with its table and the bender: two files, asked for after the tour has begun.
const cutterFile = plasmaFile();
function plasmaFile() { // (the cutter's file and parts without making the sheet)
  const stub = { loops: [[[1, -1], [1, 1], [-1, 1], [-1, -1]].map((p) => p.map((v) => v * MM))] }, { files, parts } = plasmaCutter({ sheet: stub, shown: () => null, frame: TABLE_AT });
  return { files, parts: parts.map((part) => Object.freeze({ ...part, place: (channels, pose) => (pose?.cutter ? tools().cutter.placeOf(part.name, pose) : AWAY) })) };
}
export const ASSETS = Object.freeze({
  base: bender.assets.base, wait: 4000, sets: Object.freeze([['plasma-cutter'], ['sheet-bender']]),
  files: Object.freeze({ ...cutterFile.files, ...bender.files }), parts: Object.freeze([...cutterFile.parts, ...bender.parts]),
  finish: async ({ THREE }) => slotFinishes({ THREE, slots: { ...CUTTER_SLOTS, ...BENDER_SLOTS } }),
});
export { CUTTER_PARTS, CUTTER_STEP, BENDER_STEP, tools, bender, placeOfSheet, TILT };
