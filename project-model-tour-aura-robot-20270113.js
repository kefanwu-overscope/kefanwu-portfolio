// AURA's whole luggage robot round its two front modules (whole-models-20261228), and how it drives: the board, the rear wheels in their forks, what hangs under the
// board, the battery, two suitcases under a strap, the marks on the floor. Built in the page from plain numbers: no file is fetched, no three.js here. What is measured
// in the team's photograph of the underside, what is read from pictures and what is placed by judgement: tools/model-tour/README.md, "AURA's whole robot".
//
// Robot frame, millimetres: X to the robot's right from the middle between the front wheels, V to the front from the front axle, W up from the floor.
import { AXLE, LEVEL, ORIGIN, SECOND_MODULE_MM, SIDE_A, SIDE_B, UNITS_PER_MM as MM } from './project-model-tour-aura-kit-20261223.js';
import { HOUSING_PLATES, PLATE_THICKNESS } from './project-model-tour-aura-plates-20261223.js';
import { circle, FLAT, inset, mesh, Part, rect, rounded } from './project-model-tour-solids-20261224.js';

// ---- measured in the photograph (good to 10 or 15 mm) ----
export const TRACK = 493, WHEELBASE = 492;                    // between the two steering axes; from the front axle to the rear one
export const BOARD = { x: [-382.5, 382.5], v: [-617, 103], w: LEVEL.deck };
// The other front module is stored where the first CAD had it; on the robot it stands this much further in (package units, along x).
export const CLOSER = -(SECOND_MODULE_MM - TRACK) * MM;
const HALF = TRACK / 2, TAU = 2 * Math.PI, DEG = Math.PI / 180;
export const robotAt = (x, v, w) => [ORIGIN[0] + (x + HALF) * MM, ORIGIN[1] + v * MM, ORIGIN[2] + w * MM];
const by = (x, v, w) => [x * MM, v * MM, w * MM], clamp = (u, a = 0, b = 1) => Math.min(b, Math.max(a, u)), smooth = (u) => { u = clamp(u); return u * u * u * (u * (6 * u - 15) + 10); };

// ==== how it drives ====
// The middle of the rear axle runs along a path: straight on, a turn to the left, straight on. The two front wheels stand square to the one point the robot turns about,
// on the line of the rear axle, so the wheel on the inside stands the further round (Ackermann). Every wheel rolls exactly as far as its own foot travels.
export const INNER = 33 * DEG;                                // the inside wheel in the steady turn; the model allows 38
const SHARPEST = 1 / (WHEELBASE / Math.tan(INNER) + HALF), ENTRY = 1150, EASE = 330, STEADY = 560, STEP = 2;
// Where a front wheel's middle stands outboard of its steering axis, and a rear one of the robot's middle.
export const FOOT = 6, REAR = HALF - 6;
export const bendAt = (s) => SHARPEST * smooth((s - ENTRY) / EASE) * (1 - smooth((s - ENTRY - EASE - STEADY) / EASE));
export const anglesAt = (bend) => [-1, 1].map((side) => Math.atan(WHEELBASE * bend / (1 + side * HALF * bend)));   // left, right; counter-clockwise from above
const FEET = [[-1, true], [1, true], [-1, false], [1, false]];  // front left, front right, rear left, rear right
const footOf = ([side, front], angles) => { if (!front) return [side * REAR, -WHEELBASE]; const a = angles[side < 0 ? 0 : 1]; return [side * HALF + side * FOOT * Math.cos(a), side * FOOT * Math.sin(a)]; };
const TABLE = [];
{ // by small steps, each with the bend at its middle
  let x = 0, y = 0, turn = 0, rolls = [0, 0, 0, 0], before = null;
  const row = (s) => { const angles = anglesAt(bendAt(s)), c = Math.cos(turn), n = Math.sin(turn), feet = FEET.map((f) => { const [a, b] = footOf(f, angles); return [x + c * a - n * (b + WHEELBASE), y + n * a + c * (b + WHEELBASE)]; }); return { angles, feet }; };
  for (let k = 0; k <= 2600; k++) {
    const s = k * STEP, now = row(s);
    if (before) rolls = rolls.map((r, i) => { const a = turn + (i < 2 ? (now.angles[i] + before.angles[i]) / 2 : 0); return r + (-(now.feet[i][0] - before.feet[i][0]) * Math.sin(a) + (now.feet[i][1] - before.feet[i][1]) * Math.cos(a)) / AXLE; });
    TABLE.push({ s, x, y, turn, rolls, feet: now.feet }); before = now;
    const bend = bendAt(s + STEP / 2), middle = turn + bend * STEP / 2; x -= Math.sin(middle) * STEP; y += Math.cos(middle) * STEP; turn += bend * STEP;
  }
}
const mixed = (a, b, u) => (Array.isArray(a) ? a.map((v, i) => mixed(v, b[i], u)) : a + (b - a) * u);
// Where it is after s millimetres: { x, y, turn, rolls, feet } on the floor (x to the right, y ahead, as it stood at the start), and its wheels' angles.
export function driveAt(s) {
  s = clamp(s, 0, STEP * (TABLE.length - 1)); const k = Math.min(TABLE.length - 2, Math.floor(s / STEP)), a = TABLE[k], b = TABLE[k + 1], u = s / STEP - k;
  return { s, angles: anglesAt(bendAt(s)), ...Object.fromEntries(['x', 'y', 'turn', 'rolls', 'feet'].map((name) => [name, mixed(a[name], b[name], u)])) };
}
// It stops where the front left wheel has gone round a whole number of times, straight again: the module then stands exactly as it is stored.
export const DRIVEN_MM = (() => { const from = ENTRY + 2 * EASE + STEADY + 120, turns = Math.ceil(driveAt(from).rolls[0] / TAU); return from + (turns * TAU - driveAt(from).rolls[0]) * AXLE; })();
export const TURN = [ENTRY + EASE, ENTRY + EASE + STEADY], TURNED = driveAt(DRIVEN_MM).turn;
// A point of the floor as the robot sees it. (The robot stays where it is on the stage; the floor passes under it.)
const seen = ({ x, y, turn }, [a, b]) => { const c = Math.cos(turn), n = Math.sin(turn), p = a - x, q = b - y; return [c * p + n * q, -n * p + c * q - WHEELBASE]; };

// ==== shapes ====
const linear = (hex) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);
// Points of one place whose faces meet at less than `crease` degrees become one point, so that the renderer's own normals run round an edge.
function built(solids, colours = null, crease = 38, shade = null) {
  const position = [], index = [], color = [], limit = Math.cos(crease * DEG);
  for (const slot of solids.slots.keys()) {
    const { position: P, normal: N, index: I } = solids.slots.get(slot), seenAt = new Map(), own = [], tone = colours && linear(colours[slot]);
    for (let i = 0; i < P.length; i += 3) {
      const key = `${Math.round(P[i] * 50)},${Math.round(P[i + 1] * 50)},${Math.round(P[i + 2] * 50)}`, list = seenAt.get(key) || []; if (!list.length) seenAt.set(key, list);
      let hit = list.find(([n]) => n[0] * N[i] + n[1] * N[i + 1] + n[2] * N[i + 2] > limit);
      if (!hit) { hit = [[N[i], N[i + 1], N[i + 2]], position.length / 3]; list.push(hit); position.push(...robotAt(P[i], P[i + 1], P[i + 2])); if (tone) color.push(...tone); else if (shade) color.push(...shade(P[i], P[i + 1], P[i + 2], hit[0])); }
      own.push(hit[1]);
    }
    for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [own[I[i]], own[I[i + 1]], own[I[i + 2]]]; if (a !== b && b !== c && c !== a) index.push(a, b, c); }
  }
  return { position: Float32Array.from(position), index: Uint32Array.from(index), ...(color.length ? { color: Float32Array.from(color) } : {}) };
}
// Frames: (a, b) and the height h, as [X, V, W].
const UP = { o: [0, 0, 0], u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1] };                  // (X, V), up
const ACROSS = { o: [0, 0, 0], u: [0, 1, 0], v: [0, 0, 1], w: [1, 0, 0] };              // (V, W), to the right
const moved = (F, x, v, w) => ({ ...F, o: [x, v, w] });
// A plate with a round edge of radius r all round, both faces.
function soft(part, slot, F, outline, h0, h1, r, steps = 5) {
  const ring = (k) => { const a = k / steps * Math.PI / 2; return [inset(outline, r * (1 - Math.sin(a)) + 1e-4), r * (1 - Math.cos(a))]; }, all = Array.from({ length: steps + 1 }, (_, k) => ring(k));
  part.cap(slot, F, all[0][0], [], h0, false); part.cap(slot, F, all[0][0], [], h1, true);
  for (let k = 0; k < steps; k++) { const [[p, a], [q, b]] = [all[k], all[k + 1]]; part.skirt(slot, F, p, h0 + a, q, h0 + b, 50); part.skirt(slot, F, q, h1 - b, p, h1 - a, 50); }
  part.skirt(slot, F, outline, h0 + r, outline, h1 - r, 50);
}

// ---- the board: maple staves glued side by side, as the module's own piece of it is drawn ----
const hash = (i, seed) => { const v = Math.sin(127.1 * i + 311.7 * seed) * 43758.5453; return v - Math.floor(v); };
const noise = (x, seed) => { const i = Math.floor(x), f = x - i, t = f * f * (3 - 2 * f); return 2 * (hash(i, seed) + (hash(i + 1, seed) - hash(i, seed)) * t) - 1; };
const TONES = ['#c4965a', '#b5834a', '#cfa46a', '#bc8c50'].map(linear), STAVES = 17;
function board() {   // (the staves run from front to back: their ends show on the front and the rear edge)
  const { x: [x0, x1], v: [v0, v1], w: [w0, w1] } = BOARD, wide = (x1 - x0) / STAVES, long = v1 - v0, F = { o: [0, 0, 0], u: [-1, 0, 0], v: [0, 0, 1], w: [0, 1, 0] }, out = { position: [], index: [], color: [] };
  for (let i = 0; i < STAVES; i++) {
    const from = x0 + i * wide, to = from + wide, low = i ? 0.35 : 2, high = i === STAVES - 1 ? 2 : 0.35, seed = 7 * i + 1;
    const flat = []; for (let x = from + low + 1.2; x < to - high - 1; x += 1.3 + 3.4 * hash(flat.length + 11, seed)) flat.push(x);
    const tall = []; for (let w = w0 + 4; w < w1 - 3; w += 3 + 5 * hash(tall.length + 41, seed)) tall.push(w);
    const section = [[from + low, w0], ...flat.map((x) => [x, w0]), [to - high, w0], [to, w0 + high], ...tall.map((w) => [to, w]), [to, w1 - high], [to - high, w1], ...[...flat].reverse().map((x) => [x, w1]), [from + low, w1], [from, w1 - low], ...[...tall].reverse().map((w) => [from, w]), [from, w0 + low]].map(([x, w]) => [-x, w]);
    const cuts = [v0, v0 + long * (0.16 + 0.3 * hash(i, 3)), v0 + long * (0.58 + 0.28 * hash(i, 5)), v1];
    for (let k = 0; k < 3; k++) {
      const tone = TONES[(3 * i + 2 * k + (i > 8 ? 1 : 0)) % 4], own = seed + 31 * k, solid = new Part(); solid.plate('wood', F, section, [], cuts[k] + (k ? 0.15 : 0), cuts[k + 1] - (k < 2 ? 0.15 : 0));
      const piece = built(solid, null, 38, (x, v, w, n) => { const end = Math.abs(n[1]) > 0.7, s = end ? 0 : 0.5 * noise(x / 2.2 + w / 7.3 + 150, own) + 0.35 * noise(x / 6 + w / 11 + 190, own) + 0.15 * noise(x / 13 + w / 23 + 80, own), f = end ? 0.8 : 1 + 0.2 * s; return tone.map((c, j) => c * f * (1 + (j - 1) * -0.04 * s)); });
      const base = out.position.length / 3; for (const p of piece.position) out.position.push(p); for (const c of piece.color) out.color.push(c); for (const n of piece.index) out.index.push(base + n);
    }
  }
  return { position: Float32Array.from(out.position), index: Uint32Array.from(out.index), color: Float32Array.from(out.color) };
}

// ---- the rear wheels: fixed, each in a welded fork like the front ones, on a printed block that brings it to their height ----
// The fork's side plate (rear_wheel_housing3.DXF): [toward the front, up] from the axle; both sides are the same.
const arc = (x, y, r, from, to, n = 8) => Array.from({ length: n + 1 }, (_, i) => { const a = (from + (to - from) * i / n) * DEG; return [x + r * Math.cos(a), y + r * Math.sin(a)]; });
export const REAR_SIDE = [[-69.67, 83.43], [-69.67, 89.78], ...arc(-74.43, 80.63, 15.24, 180, 229.11).map((p, i) => (i ? p : [-89.67, 89.78])), ...arc(-64.41, 24.92, 20.32, 49.11, 13.3), ...arc(-54.56, 16.4, 12.7, 13.3, -60.64),
  [-93.38, -20.01], [-93.69, -24.98], [-100.02, -24.59], [-100.42, -30.92], [-94.08, -31.32], [-94.39, -36.29], [-20.55, -21.3], ...arc(20.52, -6.06, 15.24, -90, -13.12), [55, 74.72], [55, 89.78], [35, 89.78], [35, 83.43]].reverse();
const BASE = HOUSING_PLATES.find(({ name }) => /base/.test(name)), HOLES = [[0, -66.67], [0, 66.67], [66.67, 0]];
const rearU = (side) => (u) => side * (HALF + u);                 // the fork's own u, outboard, to X
function forks() {
  const part = new Part();
  for (const side of [-1, 1]) {
    const x = rearU(side), ring = (list) => list.map(([u, v]) => [x(u), v - WHEELBASE]);
    part.plate('steel', UP, ring(BASE.outline), BASE.openings.map(ring), LEVEL.base[0], LEVEL.base[1], { breakTop: 0.4, breakBottom: 0.4 });
    for (const [u0, u1] of [SIDE_A, SIDE_B]) { const a = x(u0), b = x(u1); part.plate('steel', moved(ACROSS, 0, -WHEELBASE, AXLE), REAR_SIDE, [circle(0, 0, 18.46, 36)], Math.min(a, b), Math.max(a, b), { breakTop: 0.4, breakBottom: 0.4 }); }
    part.plate('steel', ACROSS, [[-101, 40.3], [-94.6, 39.9], [-93.7, 56.6], [-100, 57]].map(([v, w]) => [v - WHEELBASE, w]), [], Math.min(x(-51), x(42)), Math.max(x(-51), x(42)), { breakTop: 0.3, breakBottom: 0.3 });
  }
  return part;
}
function blocks(side) {
  const part = new Part(), x = rearU(side), ring = HOLES.flatMap(([u, v]) => circle(u, v, 14, 40)), hull = (() => { const p = [...ring].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (list) => { const h = []; for (const q of list) { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (q[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (q[0] - h.at(-2)[0]) <= 1e-6) h.pop(); h.push(q); } h.pop(); return h; }; return [...half(p), ...half([...p].reverse())]; })();
  part.plate('print', UP, hull.map(([u, v]) => [x(u), v - WHEELBASE]), [], LEVEL.base[1], BOARD.w[0], { breakTop: 0.8, breakBottom: 0.8 }); return part;
}
function axles() {
  const part = new Part();
  for (const side of [-1, 1]) {
    const x = rearU(side), F = moved(ACROSS, 0, -WHEELBASE, AXLE), rod = [Math.min(x(-78), x(66)), Math.max(x(-78), x(66))];
    part.turned('rod', F, [[0, rod[0]], [7.3, rod[0]], [7.95, rod[0] + 0.7], [7.95, rod[1] - 0.7], [7.3, rod[1]], [0, rod[1]]], { sides: 32 });
    const ringAt = (slot, u0, u1, r0, r1, e = 0.8) => { const [a, b] = [x(u0), x(u1)].sort((p, q) => p - q); part.turned(slot, F, [[r0, a], [r1 - e, a], [r1, a + e], [r1, b - e], [r1 - e, b], [r0, b]], { sides: 44, ring: true }); };
    for (const u of [[-76, -62], [48, 62], [-40, -28], [16, 28]]) ringAt('collar', ...u, 7.95, 16);
    for (const u of [[-56, -44.8], [33.4, 44.6]]) { ringAt('bearing', ...u, 14.2, 18.2, 0.5); ringAt('seal', u[0] + 0.9, u[1] - 0.9, 7.95, 14.2, 0.1); }
  }
  return part;
}

// ---- under the board and on it ----
function electronics() {
  const part = new Part(), top = BOARD.w[0], box = (slot, x, v, high, wide, long, edge = 0.8, under = top) => part.plate(slot, UP, rounded(x - wide / 2, v - long / 2, x + wide / 2, v + long / 2, Math.max(1.2, edge + 0.6)), [], under - high, under, { breakTop: edge, breakBottom: edge });
  // the motor driver, ribbed, between the two modules
  box('dark', -4, -112, 11, 104, 100); for (let i = 0; i < 15; i++) part.box('black', [-46 + i * 6, -150, top - 36], [-43.6 + i * 6, -80, top - 10.5], 0.4);
  for (let i = 0; i < 4; i++) part.turned('silver', moved(UP, -30 + i * 17, -69, 0), [[0, top - 27], [5.4, top - 27], [6, top - 26.4], [6, top - 10], [0, top - 10]], { sides: 20 });
  // a stepper driver near each side edge, ribbed, its terminals toward the middle
  for (const side of [-1, 1]) { box('black', side * 350, -235, 22, 62, 104); for (let i = 0; i < 8; i++) part.box('black', [Math.min(side * 323 + side * i * 7.4, side * 323 + side * (i * 7.4 + 2.6)), -286, top - 34], [Math.max(side * 323 + side * i * 7.4, side * 323 + side * (i * 7.4 + 2.6)), -184, top - 21], 0.4); box('green', side * 311, -235, 17, 14, 92, 0.6); }
  // the fuse block near the rear edge, on the middle line
  box('black', -58, -528, 26, 88, 148, 2); for (let i = 0; i < 4; i++) for (const x of [-76, -40]) box('dark', x, -486 - i * 20, 5, 28, 12, 0.5, top - 26); for (const x of [-76, -40]) box('amber', x, -566, 4, 18, 9, 0.4, top - 26);
  for (let i = 0; i < 6; i++) for (const x of [-96, -20]) box('silver', x, -478 - i * 18, 4, 9, 9, 0.4, top - 26);
  // the small computer and two boards beside it
  box('board', 214, -300, 10, 58, 88, 0.4, top - 6); box('dark', 208, -292, 3, 16, 16, 0.3, top - 16); for (const x of [198, 216, 234]) box('silver', x, -338, 15, 15, 18, 0.5, top - 14); box('blue', 214, -388, 9, 52, 40, 0.4, top - 5); box('blue', 156, -320, 9, 40, 52, 0.4, top - 5);
  for (const [x, v] of [[187, -264], [241, -264], [187, -336], [241, -336]]) box('silver', x, v, 6, 5, 5, 0.2); box('dark', 214, -388, 4, 20, 9, 0.3, top - 14); box('dark', 156, -320, 4, 9, 20, 0.3, top - 14);
  return built(part, { black: '#1b1c1e', dark: '#2b2d30', silver: '#a9adb0', green: '#3f9a3c', board: '#2c6b4a', blue: '#234a78', amber: '#c58a2e' });
}
// The emergency stop on the board's front edge.
function stop() {
  const part = new Part();
  const F = { o: [0, BOARD.v[1] + 0.4, BOARD.w[1] - 37], u: [-1, 0, 0], v: [0, 0, 1], w: [0, 1, 0] };
  part.plate('black', F, rounded(-35, -35, 35, 35, 5), [], 0, 26, { breakTop: 1 }); part.plate('yellow', F, rounded(-35, -35, 35, 35, 5), [], 26, 52, { breakTop: 1.5 });
  part.turned('black', F, [[0, 51], [14, 51], [14, 62], [0, 62]], { sides: 32 }); part.turned('red', F, [[0, 61], [15, 61], [19.4, 65], [20, 68], [19.4, 73], [16, 76.4], [10, 78], [0, 78.6]], { sides: 40, crease: 50 });
  return built(part, { black: '#1b1c1e', yellow: '#e0b21c', red: '#b5231f' });
}
// Blue foam round the four corners.
function foam() {
  const part = new Part(), { x: [x0, x1], v: [v0, v1], w: [w0, w1] } = BOARD, t = 14, low = w0 - 6, high = w1 + 6;
  for (const [cx, sx] of [[x0, 1], [x1, -1]]) for (const [cv, sv] of [[v0, 1], [v1, -1]]) {
    const L = [[-t, -t], [sv > 0 ? 98 : 150, -t], [sv > 0 ? 98 : 150, 0], [0, 0], [0, 150], [-t, 150]].map(([a, b]) => [cx + sx * a, cv + sv * b]);
    soft(part, 'foam', UP, sx * sv > 0 ? L : [...L].reverse(), low, high, 5.5, 4);
    // (its lips over the board's two faces; the outer piece as long as the upper lip, which on the rear edge ends short of the race car's rails)
    const wide = sv > 0 ? 98 : 150;
    for (const [a, b] of [[w1 + 0.05, w1 + 6], [w0 - 6, w0 - 0.05]]) part.plate('foam', UP, [[-2, -2], [wide, -2], [wide, 13], [13, 13], [13, 150], [-2, 150]].map(([p, q]) => [cx + sx * p, cv + sv * q]), [], a, b, { breakTop: 1.5, breakBottom: 1.5 });
  }
  return part;
}
// The battery stands in a bent steel holder on the rear edge, two tabs screwed to the top of the board; its terminals at the outside. (Its shoulder is 32 mm over the board.)
export const BATTERY = { x: 0, v: BOARD.v[0] - 4 - 181 / 2, wide: 130, long: 181, high: 166, foot: BOARD.w[1] - 93 };
function battery() {
  const part = new Part(), { x, v, wide, long, high, foot: w } = BATTERY, block = (slot, grow, a, b, r) => soft(part, slot, UP, rounded(x - wide / 2 - grow, v - long / 2 - grow, x + wide / 2 + grow, v + long / 2 + grow, 7, 6), w + a, w + b, r, 4);
  block('cream', -2, 0, high * 0.76, 2); block('navy', 0, high * 0.74, high * 0.86, 2); block('navy', -6, high * 0.85, high, 2.5);
  for (const [s, slot] of [[-1, 'red'], [1, 'black']]) part.turned(slot, moved(UP, x + s * 44, v - 66, w + high - 0.5), [[0, 0], [11, 0], [11, 5], [8.5, 7], [8.5, 17], [6, 21], [0, 22]], { sides: 28, crease: 45 });
  const strap = Array.from({ length: 25 }, (_, i) => { const a = i / 24 * Math.PI; return [x - 57 * Math.cos(a), w + high - 6 + 58 * Math.sin(a) ** 0.8]; });
  ribbon(part, 'navy', strap, v - 10, v + 10, 2.4); return built(part, { cream: '#dedbd0', navy: '#1f2f4d', red: '#b5231f', black: '#1b1c1e' });
}
function holder() {
  const part = new Part(), { x, v, wide, long, foot } = BATTERY, t = 1.6, a = x - wide / 2 - 0.4, b = x + wide / 2 + 0.4, back = v - long / 2 - 0.6, front = v + long / 2 + 0.6, top = BOARD.w[1], F = { o: [0, 0, 0], u: [0, 1, 0], v: [0, 0, 1], w: [1, 0, 0] };
  part.plate('sheet', UP, rect(a, back - t, b, front + t), [], foot - t, foot - 0.2);
  part.box('sheet', [a, front, foot - 0.2], [b, front + t, top - 0.1]); part.box('sheet', [a, back - t, foot - 0.2], [b, back, top + 4]);
  // (at each side only its corners turn in, as gussets)
  for (const [p, q] of [[a - t, a], [b, b + t]]) part.plate('sheet', F, [[back - t, foot - t], [front + t, foot - t], [front + t, top - 0.4], [front - 42, top - 0.4], [front - 42, foot + 34], [front - 46, foot + 28], [back + 46, foot + 28], [back + 42, foot + 34], [back + 42, top - 0.4], [back - t, top - 0.4]], [], p, q);
  for (const s of [-1, 1]) { part.box('sheet', [x + s * 40 - 17, front, top + 0.2], [x + s * 40 + 17, BOARD.v[0] + 36, top + t]); for (const d of [-10, 0, 10]) part.turned('screw', moved(UP, x + s * 40 + d, BOARD.v[0] + 22, top + t), [[0, 0], [3.6, 0], [3.2, 1.2], [1.4, 1.7], [0, 1.7]], { sides: 14, crease: 50 }); }
  return built(part, { sheet: '#8d9194', screw: '#1d1e20' });
}
// A few of the wires, in tidy bundles against the board: battery to fuses to motor driver, driver to each stepper driver, the small computer to the driver.
function wires() {
  const part = new Part(), w = BOARD.w[0] - 3.4, path = (points, n = 7) => { // (corners rounded)
    const out = [points[0]]; for (let i = 1; i + 1 < points.length; i++) { const [p, q, s] = [points[i - 1], points[i], points[i + 1]], near = (o) => { const d = [o[0] - q[0], o[1] - q[1]], l = Math.hypot(...d), k = Math.min(26, l * 0.45) / l; return [q[0] + d[0] * k, q[1] + d[1] * k]; }, [a, b] = [near(p), near(s)]; for (let k = 0; k <= n; k++) { const u = k / n; out.push([0, 1].map((j) => (1 - u) ** 2 * a[j] + 2 * u * (1 - u) * q[j] + u * u * b[j])); } } out.push(points.at(-1)); return out.map(([x, v]) => [x, v, w]); };
  const pair = (points, r, slots, off) => slots.forEach((slot, i) => { const d = (i - (slots.length - 1) / 2) * off; part.bar(slot, path(points.map(([x, v, across = 0]) => (across ? [x, v + d] : [x + d, v]))), r, { sides: 8 }); });
  pair([[-58, -614], [-58, -604]], 2.9, ['red', 'black'], 7.4);
  pair([[-58, -453], [-58, -330], [-24, -270], [-24, -163]], 2.4, ['red', 'black'], 6);
  pair([[-92, -453], [-92, -372, 1], [-250, -372, 1], [-300, -330], [-300, -283]], 1.7, ['red', 'black', 'blue', 'green'], 4.2);
  pair([[-30, -453], [-30, -357.5, 1], [250, -357.5, 1], [300, -330], [300, -283]], 1.7, ['red', 'black', 'blue', 'green'], 4.2);
  pair([[136, -320, 1], [70, -320, 1], [18, -270], [18, -163]], 1.5, ['yellow', 'white', 'blue'], 3.8);
  for (const [x, v] of [[-24, -230], [-170, -372], [120, -417], [-58, -390]]) part.box('black', [x - 9, v - 8, w - 5], [x + 9, v + 8, w + 3], 1.5);
  return built(part, { red: '#b32a26', black: '#1c1d1f', blue: '#2c57a0', green: '#3a8f48', yellow: '#d6b02c', white: '#d9dad8' });
}
// A band along points [X, W], from v0 to v1 wide, t thick.
function ribbon(part, slot, points, v0, v1, t) {
  const n = points.map((p, i) => { const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
  const ring = [...points.map((p, i) => [p[0] + n[i][0] * t, p[1] + n[i][1] * t]), ...points.map((p) => [p[0], p[1]]).reverse()];
  part.plate(slot, { o: [0, 0, 0], u: [0, 0, 1], v: [1, 0, 0], w: [0, 1, 0] }, ring.map(([x, w]) => [w, x]), [], v0, v1, { crease: 40 });
}
// Two large suitcases side by side: plain, no make; their size is not known.
export const CASES = { x: [-323, -7, 7, 323], v: [-455, 45], foot: 42, high: [640, 600] };
function suitcase(k) {
  const part = new Part(), [a, b] = [CASES.x[2 * k], CASES.x[2 * k + 1]], [v0, v1] = CASES.v, w = BOARD.w[1], low = w + CASES.foot, top = low + CASES.high[k];
  soft(part, 'shell', ACROSS, rounded(v0, low, v1, top, 46, 7), a, b, k ? 34 : 26, 6);
  if (!k) for (const [face, way] of [[a, -1], [b, 1]]) for (let i = 0; i < 7; i++) { const v = v0 + 62 + i * 62.7, h = [face - (way < 0 ? 3 : 4), face + (way < 0 ? 4 : 3)]; soft(part, 'shell', ACROSS, rounded(v - 13, low + 52, v + 13, top - 52, 11, 4), ...h, 2.4, 3); }
  // (the zip's line round the middle; on the soft one two pockets toward the back)
  const middle = (a + b) / 2; part.plate('trim', ACROSS, rounded(v0 - 1.4, low - 1.4, v1 + 1.4, top + 1.4, 47, 7), [], middle - 6, middle + 6, { breakTop: 0.8, breakBottom: 0.8 });
  if (k) { const F = { o: [0, v0 + 6, 0], u: [1, 0, 0], v: [0, 0, 1], w: [0, -1, 0] }; for (const [p, q] of [[low + 60, low + 330], [low + 360, top - 70]]) soft(part, 'pocket', F, rounded(a + 46, p, b - 46, q, 20, 5), 0, 18, 8, 4); }
  // handles on top and at the back, four small wheels
  const grip = (F, long, high) => part.bar('trim', [[-long, 0], [-long, high * 0.6], [-long * 0.86, high], [long * 0.86, high], [long, high * 0.6], [long, 0]].map(([p, h]) => [0, 1, 2].map((i) => F.o[i] + p * F.u[i] + h * F.w[i])), 6.5, { sides: 12 });
  grip({ o: [middle, (v0 + v1) / 2, top - 3], u: [0, 1, 0], w: [0, 0, 1] }, 70, 24);
  for (const x of [a + 44, b - 44]) for (const v of [v0 + 48, v1 - 48]) { part.turned('wheel', moved(ACROSS, 0, v, w + 21), [[0, x - 11], [19, x - 11], [21, x - 9], [21, x + 9], [19, x + 11], [0, x + 11]], { sides: 24 }); part.box('trim', [x - 15, v - 13, w + 27], [x + 15, v + 13, low + 14], 2); }
  return built(part, k ? { shell: '#2a3442', pocket: '#2f3a49', trim: '#1a1f27', wheel: '#17181a' } : { shell: '#4a4d50', trim: '#25272a', wheel: '#17181a' });
}
export const STRAP = { v: [-125, -87] };
function strap() {
  const part = new Part(), out = [], { x: [x0, , , x1], foot, high } = CASES, w = BOARD.w[1], { x: [b0, b1], w: [under] } = BOARD, top = [w + foot + high[0], w + foot + high[1]], turn = (cx, cw, r, a0, a1) => { for (let i = 0; i <= 8; i++) { const a = (a0 + (a1 - a0) * i / 8) * DEG; out.push([cx + r * Math.cos(a), cw + r * Math.sin(a)]); } };
  out.push([b0 + 26, under - 1.8]); out.push([b0 + 5, under - 1.8]); turn(b0 + 3, under + 3, 4.8, 250, 180); out.push([b0 - 1.8, w - 3]);
  turn(x0 + 26, top[0] - 26, 27.5, 186, 90); out.push([-34, top[0] + 1.5]); turn(-34, top[0] - 26, 27.5, 84, 38); turn(40, top[1] - 34 + 1.5, 34, 104, 90); turn(x1 - 34, top[1] - 34, 35.5, 90, -6);
  out.push([b1 + 1.8, w - 3]); turn(b1 - 3, under + 3, 4.8, 0, -70); out.push([b1 - 5, under - 1.8]); out.push([b1 - 26, under - 1.8]);
  ribbon(part, 'strap', out, ...STRAP.v, 1.8); return part;
}

// ---- the race car of the load test (about 400 lb with its driver), set on the board on its frame, its wheels in the air. Redrawn plain after the owner's photograph; its sizes by eye. ----
// Its own frame: X to the right, s back from its front axle, h up from the underside of its frame, which lies on the board. (Its nose looks the way the robot looks.)
export const CAR = { axle: 303, rest: BOARD.w[1] + 0.4, wheelbase: 1550, track: [590, 575], tyre: 255, hub: 104, from: 430 };
const carAt = (x, s, h) => [x, CAR.axle - s, CAR.rest + h], ALONG_CAR = { o: [0, CAR.axle, CAR.rest], u: [1, 0, 0], v: [0, 0, 1], w: [0, -1, 0] };
// A body through sections: [s, half width at the bottom, half width at the side, underside, height of the lower edge of the side, of its upper edge, of the top, half width of the top].
const ring = ([, b, m, h0, h1, h2, h3, t]) => [[-b, h0], [b, h0], [m, h1], [m, h2], [t, h3], [-t, h3], [-m, h2], [-m, h1]];
function loft(part, slot, sections, crease = 24) {
  part.cap(slot, ALONG_CAR, ring(sections[0]), [], sections[0][0], false); part.cap(slot, ALONG_CAR, ring(sections.at(-1)), [], sections.at(-1)[0], true);
  sections.slice(1).forEach((b, i) => { const a = sections[i]; part.skirt(slot, ALONG_CAR, ring(a), a[0], ring(b), b[0], crease); });
}
const SIDES = [[-640, 172, 70, 330], [40, 262, 74, 500], [800, 322, 80, 384]];   // s, half width of the side, its lower and upper edge
function carBody() {
  const part = new Part(), tube = (points, r = 12.7, slot = 'tube', sides = 10) => part.bar(slot, points.map((p) => carAt(...p)), r, { sides });
  loft(part, 'nose', [[-985, 74, 84, 118, 140, 214, 232, 70], [-968, 92, 104, 104, 134, 226, 246, 88], [-642, 150, 168, 32, 74, 322, 342, 142]]);
  loft(part, 'body', [[-640, 152, 172, 24, 70, 330, 350, 146], [40, 214, 262, 2, 74, 500, 532, 206]]);
  loft(part, 'body', [[40.2, 190, 226, 330, 380, 506, 556, 168], [112, 186, 222, 330, 380, 498, 540, 160]]);   // (the cowl over the wheel)
  // the open cockpit: a floor, two sides that lean out, cut back at the rear
  part.plate('body', ALONG_CAR, rect(-214, 2, 214, 8), [], 40, 648);
  for (const side of [-1, 1]) {
    const lower = [[40, 214, 2], [648, 268, 2]], bend = [[40, 262, 74], [672, 312, 79]], upper = [[40, 262, 500], [800, 322, 384]], wall = (a, b, c, d, t, slot = 'body') => { const out = [a, b, c, d].map(([s, x, h]) => carAt(side * x, s, h)), into = [a, b, c, d].map(([s, x, h]) => carAt(side * (x - t), s, h)); quads(part, slot, out, into, side); };
    wall(lower[0], lower[1], bend[1], bend[0], 9); wall(bend[0], bend[1], upper[1], upper[0], 9);
    const strip = SIDES.map(([s, x, , top]) => [s, x + 1.6, top]); strip[0] = [-150, 262 - 90 * 190 / 680 + 1.6, 432]; // (a light blue line along each side)
    for (let i = 0; i < 2; i++) { const [a, b] = [strip[i], strip[i + 1]]; wall([a[0], a[1], a[2] - 34 - 6 * i], [b[0], b[1], b[2] - 40 + 18 * i], [b[0], b[1], b[2] - 20 + 14 * i], [a[0], a[1], a[2] - 16 - 4 * i], 1.4, 'nose'); }
  }
  // seat, its back and the rest over it
  const lean = 0.62, B = { o: carAt(0, 470, 40), u: [1, 0, 0], v: [0, -Math.sin(lean), Math.cos(lean)], w: [0, Math.cos(lean), Math.sin(lean)] };
  soft(part, 'seat', B, rounded(-190, 0, 190, 520, 60, 6), -40, 26, 14, 3); soft(part, 'seat', moved(UP, 0, CAR.axle - 330, 0), rounded(-190, -150, 190, 150, 40, 5), CAR.rest + 9, CAR.rest + 92, 20, 3);
  soft(part, 'seat', { ...B, o: carAt(0, 770, 610) , v: [0, -0.1, 0.995], w: [0, 0.995, 0.1] }, rounded(-135, 0, 135, 260, 36, 5), -34, 22, 14, 3);
  // main hoop, padded on its straights, and its two braces
  const hoop = [[-312, 800, 14], [-312, 802, 390], [-292, 808, 560], [-186, 832, 960], [-160, 836, 1040], [-112, 840, 1096], [-52, 842, 1122]], whole = [...hoop, ...[...hoop].reverse().map(([x, s, h]) => [-x, s, h])];
  tube(whole, 14, 'tube', 14); for (const side of [-1, 1]) { tube([[side * 284, 810, 592], [side * 192, 831, 940]], 25, 'pad', 14); tube([[side * 176, 834, 990], [side * 182, 1440, 330]], 13); }
  tube([[-205, 827, 890], [205, 827, 890]]); tube([[-300, 806, 520], [300, 806, 520]]);
  // the tube frame behind: two rails a side, posts, diagonals, crosses
  for (const side of [-1, 1]) {
    const low = [[side * 268, 640, 13], [side * 262, 1225, 13], [side * 178, 1490, 128]], high = [[side * 312, 800, 384], [side * 262, 1225, 350], [side * 182, 1490, 316]]; tube(low); tube(high);
    for (const [a, b] of [[[268, 648, 13], [312, 800, 384]], [[266, 860, 13], [312, 800, 384]], [[266, 860, 13], [284, 1040, 365]], [[262, 1225, 13], [284, 1040, 365]], [[262, 1225, 13], [262, 1225, 350]], [[262, 1225, 13], [182, 1490, 316]], [[178, 1490, 128], [182, 1490, 316]]]) tube([a, b].map(([x, s, h]) => [side * x, s, h]), 11);
  }
  for (const [x, s, h] of [[268, 640, 13], [266, 860, 13], [262, 1225, 13], [178, 1490, 128], [182, 1490, 316], [262, 1225, 350], [312, 800, 384]]) tube([[-x, s, h], [x, s, h]], 11);
  // (the box behind the seat stands high enough for the robot's battery, which was in its holder under the car: the owner)
  part.box('pack', carAt(-205, 1130, 140), carAt(205, 880, 320), 6); part.turned('motor', { ...ACROSS, o: carAt(-100, 1330, 214) }, [[0, 0], [104, 0], [112, 8], [112, 170], [104, 178], [44, 178], [44, 200], [0, 200]], { sides: 36 });
  // arms to the wheels, which hang down
  for (const [s, y, inner] of [[0, 0, [232, 238]], [CAR.wheelbase, 1, [178, 186]]]) for (const side of [-1, 1]) for (const [h, k, to] of [[118, 0, CAR.hub - 62], [y ? 306 : 300, 1, CAR.hub + 66]]) for (const d of y ? [-250, -62] : [-150, 150]) tube([[side * inner[k], s + d, h], [side * (CAR.track[y] - 66), s, to]], 7.5, 'tube', 8);
  return part;
}
// The driver, schematic: one plain figure in two greys, against the seat's back, hands forward. No photograph shows it: size and pose by judgement.
// Its legs end under the cowl, where the body ahead of the cockpit is drawn as a solid.
function driver() {
  const part = new Part(), sides = 20, lean = 0.62, back = { o: carAt(0, 470, 40), u: [1, 0, 0], v: [0, Math.cos(lean), Math.sin(lean)], w: [0, -Math.sin(lean), Math.cos(lean)] };
  // a body through ellipses: [along w, half of it along u, along v, its middle along v]
  const round = (slot, F, sections) => { const loops = sections.map(([, a, b, c = 0]) => Array.from({ length: sides }, (_, k) => { const t = k / sides * TAU; return [a * Math.cos(t), c + b * Math.sin(t)]; })), end = sections.length - 1;
    part.cap(slot, F, loops[0], [], sections[0][0], false); part.cap(slot, F, loops[end], [], sections[end][0], true); for (let i = 0; i < end; i++) part.skirt(slot, F, loops[i], sections[i][0], loops[i + 1], sections[i + 1][0], 60); };
  const limb = (slot, from, to, ra, rb, cut = false) => { // (its ends round; `cut`: the far one flat)
    const [p, q] = [carAt(...from), carAt(...to)], d = q.map((v, k) => v - p[k]), long = Math.hypot(...d), w = d.map((v) => v / long), h = Math.hypot(w[1], w[2]), u = [0, w[2] / h, -w[1] / h], v = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]];
    const caps = [80, 50, 20].map((a) => [Math.sin(a * DEG), Math.cos(a * DEG)]), ends = [...caps.map(([s, c]) => [-s * ra, c * ra]), ...(cut ? [[long, rb]] : [...caps].reverse().map(([s, c]) => [long + s * rb, c * rb]))]; round(slot, { o: p, u, v, w }, ends.map(([t, r]) => [t, r, r])); };
  round('suit', back, [[50, 110, 58, 92], [64, 150, 88, 120], [110, 168, 102, 134], [230, 150, 94, 126], [380, 172, 108, 140], [465, 190, 94, 130], [512, 176, 72, 124], [543, 112, 54, 120], [554, 60, 40, 118]]);
  round('skin', { o: carAt(0, 655, 745), u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1] }, [[-116, 26, 34, 22], [-100, 48, 58, 14], [-60, 64, 78, 6], [-10, 74, 90], [40, 76, 92], [80, 62, 76], [104, 38, 46], [114, 14, 18]]);
  limb('skin', [0, 680, 545], [0, 662, 680], 66, 54);
  for (const side of [-1, 1]) {
    limb('suit', [side * 88, 425, 200], [side * 98, 54, 250], 76, 58, true);
    limb('suit', [side * 182, 668, 528], [side * 224, 505, 385], 50, 40); limb('suit', [side * 224, 505, 385], [side * 128, 290, 478], 40, 28); limb('skin', [side * 124, 280, 482], [side * 104, 226, 498], 32, 30);
  }
  return part;
}
// Four corners outside and the four behind them, as one thin wall.
function quads(part, slot, out, into, side) {
  const faces = [[0, 1, 2, 3, out], [3, 2, 1, 0, into]].map(([a, b, c, d, list]) => [a, b, c, d].map((i) => list[i])); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; faces.push([out[j], out[i], into[i], into[j]]); }
  for (const f of faces) { const p = side > 0 ? f : [...f].reverse(), u = [0, 1, 2].map((k) => p[1][k] - p[0][k]), v = [0, 1, 2].map((k) => p[2][k] - p[0][k]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n); part.push(slot, p, p.map(() => n.map((x) => x / l)), [[0, 1, 2], [0, 2, 3]]); }
}
function carWheels() {
  const part = new Part(), { tyre: R, track, wheelbase, hub } = CAR;
  for (const [i, s] of [0, wheelbase].entries()) for (const side of [-1, 1]) {
    const F = { o: carAt(side * track[i], s, hub), u: [0, side, 0], v: [0, 0, 1], w: [side, 0, 0] }, half = i ? 100 : 92, turn = (slot, profile, o = {}) => part.turned(slot, F, profile, { sides: 56, crease: 40, ...o });
    turn('tyre', [[131, -half + 16], [150, -half + 3], [176, -half], [214, -half + 3], [240, -half + 13], [R - 3, -half + 28], [R, -half + 46], [R, half - 46], [R - 3, half - 28], [240, half - 13], [214, half - 3], [176, half], [150, half - 3], [131, half - 16]], { ring: true });
    turn('rim', [[132, -half + 12], [137, -half + 12], [137, half - 12], [132, half - 10], [124, half - 16], [116, half - 60], [112, half - 66], [112, -half + 18]], { ring: true });
    turn('rim', [[40, half - 82], [112, half - 74], [112, half - 66], [92, half - 58], [40, half - 52]], { ring: true }); turn('dark', [[0, half - 96], [40, half - 96], [40, half - 54], [27, half - 44], [0, half - 44]]);
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, at = (r, h) => ({ ...F, o: F.o.map((p, j) => p + F.u[j] * r * Math.cos(a) + F.v[j] * r * Math.sin(a) + F.w[j] * h) }); part.turned(k % 2 ? 'dark' : 'rim', at(k % 2 ? 76 : 58, half - 58), [[0, 0], [k % 2 ? 13 : 7, 0], [k % 2 ? 12 : 7, k % 2 ? 3.4 : 12], [0, k % 2 ? 3.4 : 12]], { sides: 14 }); }
    turn('dark', [[0, -half + 22], [70, -half + 22], [70, -half + 60], [0, -half + 60]], { sides: 28 });
  }
  return part;
}

// ---- the floor: small crosses, 400 mm apart, that end round the robot, and the lines its wheels leave (`floor` above 1: drawn that much larger, for a wide view) ----
const CROSS = 400, REACH = 1120, MOST = 90, ALONG = 110, LINES = 4;
const crossShape = () => { const part = new Part(); part.plate('mark', UP, rect(-24, -1.7, 24, 1.7), [], -1.4, -0.9); part.plate('mark', UP, rect(-1.7, -24, 1.7, 24), [], -1.4, -0.9); return mesh(part, 'mark'); };
function crosses(pose, out) {
  const { drive, floor } = pose.robot; let n = 0; if (!(floor > 0)) return 0; const reach = REACH * clamp(floor * 0.65, 1, 1.75);
  const c = Math.cos(drive.turn), s = Math.sin(drive.turn), middle = [drive.x - s * 220, drive.y + c * 220], from = middle.map((v) => Math.floor((v - reach) / CROSS)), to = middle.map((v) => Math.ceil((v + reach) / CROSS));
  for (let i = from[0]; i <= to[0]; i++) for (let j = from[1]; j <= to[1] && n < MOST; j++) {
    const p = [i * CROSS + 200, j * CROSS], far = Math.hypot(p[0] - middle[0], p[1] - middle[1]), k = floor * smooth((reach - far) / 460); if (!(k > 0.02)) continue;
    const [x, v] = seen(drive, p), at = robotAt(x, v, 0); out.set([c * MM * k, -s * MM * k, 0, 0, s * MM * k, c * MM * k, 0, 0, 0, 0, MM, 0, ...at, 1], 16 * n); n += 1;
  }
  return n;
}
// Each line: from where the wheel was up to ALONG steps ago to where it stands.
const BACK = 1900, WIDE_LINE = 5;
function tracks(pose, out) {
  const { drive, floor } = pose.robot; let o = 0;
  for (let i = 0; i < LINES; i++) for (let k = 0; k < ALONG; k++) {
    const s = Math.max(0, drive.s - BACK * (1 - k / (ALONG - 1))), here = seen(drive, driveAt(s).feet[i]), next = seen(drive, driveAt(s + 4).feet[i]), l = Math.hypot(next[0] - here[0], next[1] - here[1]) || 1, half = WIDE_LINE / 2 * floor * smooth(k / (ALONG * 0.5)) * (drive.s > 1 ? 1 : 0), n = [-(next[1] - here[1]) / l * half, (next[0] - here[0]) / l * half];
    for (const sign of [1, -1]) { out.set(robotAt(here[0] + sign * n[0], here[1] + sign * n[1], -0.8), o); o += 3; }
  }
}
const trackIndex = () => { const out = []; for (let i = 0; i < LINES; i++) for (let k = 0; k + 1 < ALONG; k++) { const a = 2 * (i * ALONG + k); out.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } return new Uint32Array(out); };

// In the turn, the line each wheel stands square to: they meet in the one point the robot turns about (`centre`, on the line of the rear axle; a small ring).
const RING = 28, SQUARE = 3;
export const centreAt = (bend) => [-1 / bend, -WHEELBASE];
function squares(pose, out) {
  const { drive, floor } = pose.robot, bend = bendAt(drive.s), k = floor * smooth((bend / SHARPEST - 0.72) / 0.26); let o = 0;
  const put = (x, v) => { out.set(robotAt(x, v, -0.5), o); o += 3; };
  if (!(k > 0)) { out.fill(0); return; }
  const c = centreAt(bend);
  for (const foot of [FEET[0], FEET[1], FEET[3]]) {   // (the rear ones share one line)
    const f = footOf(foot, drive.angles), l = Math.hypot(f[0] - c[0], f[1] - c[1]), e = [(f[0] - c[0]) / l, (f[1] - c[1]) / l], n = [-e[1] * 1.7 * k, e[0] * 1.7 * k], from = l - (l - 13) * smooth(k * 1.2);
    for (const [d, sign] of [[from, 1], [from, -1], [l, 1], [l, -1]]) put(c[0] + e[0] * d + sign * n[0], c[1] + e[1] * d + sign * n[1]);
  }
  for (let i = 0; i <= RING; i++) for (const r of [13, 9]) { const a = i / RING * TAU; put(c[0] + k * r * Math.cos(a), c[1] + k * r * Math.sin(a)); }
}
const squareIndex = () => { const out = [], quad = (a) => out.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); for (let i = 0; i < SQUARE; i++) quad(4 * i); for (let i = 0; i < RING; i++) quad(4 * SQUARE + 2 * i); return new Uint32Array(out); };

// ==== the parts, as the tour takes them ====
// `rides`: what moves it (ways below). A copy of one of the model's own bodies says where that body is stored and how far it is moved.
const painted = 'Housing side, outer', PLAIN = { position: [0, 0, 0], quaternion: [0, 0, 0, 1] };
const wheelCopies = ['Tyre', 'Dish hub', 'Hub bearing shields'].flatMap((of) => [-1, 1].map((side) => ({ name: `Rear ${of.toLowerCase()}, ${side < 0 ? 'left' : 'right'}`, group: 'robot_rear', rides: 'rear', side, of, body: { of }, material: { like: of } })));
const solid = (make, slot = null) => () => { const part = make(); return part instanceof Part ? built(slot ? part : part) : part; };
export const ROBOT_PARTS = Object.freeze([
  { name: 'Robot board', group: 'robot_board', rides: 'board', build: board, material: { color: '#ffffff', vertexColors: true, roughness: 0.55 } },
  { name: 'Rear forks', group: 'robot_rear', rides: 'rear', build: solid(forks), material: { like: painted } },
  { name: 'Rear axles', group: 'robot_rear', rides: 'rear', build: () => built(axles(), { rod: '#2a2b2e', collar: '#a7adb1', bearing: '#97999a', seal: '#1a1b1d' }), material: { color: '#ffffff', vertexColors: true, roughness: 0.4, metalness: 0.55 } },
  { name: 'Rear block, left', group: 'robot_rear', rides: 'rear', build: solid(() => blocks(-1)), material: { color: '#3f9a3c', roughness: 0.58 } },
  { name: 'Rear block, right', group: 'robot_rear', rides: 'rear', build: solid(() => blocks(1)), material: { color: '#222326', roughness: 0.66 } },
  ...wheelCopies,
  { name: 'Robot electronics', group: 'robot_electronics', rides: 'electronics', build: electronics, material: { color: '#ffffff', vertexColors: true, roughness: 0.55 } },
  { name: 'Stop button', group: 'robot_board', rides: 'board', build: stop, material: { color: '#ffffff', vertexColors: true, roughness: 0.5 } },
  { name: 'Corner foam', group: 'robot_foam', rides: 'board', build: solid(foam), material: { color: '#3d5f9e', roughness: 0.95 } },
  { name: 'Battery holder', group: 'robot_electronics', rides: 'electronics', build: holder, material: { color: '#ffffff', vertexColors: true, roughness: 0.45, metalness: 0.5 } },
  { name: 'Robot wires', group: 'robot_electronics', rides: 'electronics', build: wires, material: { color: '#ffffff', vertexColors: true, roughness: 0.6 } },
  { name: 'Battery', group: 'robot_battery', rides: 'battery', build: battery, material: { color: '#ffffff', vertexColors: true, roughness: 0.42 } },
  { name: 'Suitcase, hard shell', group: 'robot_cases', rides: 'case0', build: () => suitcase(0), material: { color: '#ffffff', vertexColors: true, roughness: 0.6 } },
  { name: 'Suitcase, soft', group: 'robot_cases', rides: 'case1', build: () => suitcase(1), material: { color: '#ffffff', vertexColors: true, roughness: 0.85 } },
  { name: 'Luggage strap', group: 'robot_strap', rides: 'strap', build: solid(strap), material: { color: '#cf5a26', roughness: 0.8, side: 'double' } },
  { name: 'Race car', group: 'robot_car', rides: 'car', build: () => built(carBody(), { body: '#191c21', nose: '#6fb3e2', tube: '#1c1e21', pad: '#4a4642', seat: '#141517', pack: '#20304e', motor: '#7c8084' }, 26), material: { color: '#ffffff', vertexColors: true, roughness: 0.5 } },
  { name: 'Race car wheels', group: 'robot_car', rides: 'car', build: () => built(carWheels(), { tyre: '#1d1d1e', rim: '#b9bdc0', dark: '#26282a' }), material: { color: '#ffffff', vertexColors: true, roughness: 0.6 } },
  { name: 'Driver', group: 'robot_car', rides: 'car', build: () => built(driver(), { suit: '#7c8186', skin: '#aeb2b5' }, 50), material: { color: '#ffffff', vertexColors: true, roughness: 0.9 } },
  { name: 'Floor crosses', group: 'robot_floor', rides: 'floor', build: crossShape, instances: MOST, instancesAt: crosses, changed: (pose) => `${pose.robot.drive.s},${pose.robot.floor}`, shadow: false, material: { color: '#c3cad0', basic: true, toneMapped: false } },
  { name: 'Wheel tracks', group: 'robot_floor', rides: 'floor', vertices: 2 * LINES * ALONG, index: trackIndex, positions: (pose, out) => tracks(pose, out), changed: (pose) => `${pose.robot.drive.s},${pose.robot.floor}`, shadow: false, material: { color: '#aeb8c1', basic: true, toneMapped: false, side: 'double' } },
  { name: 'Turning lines', group: 'robot_floor', rides: 'floor', vertices: 4 * SQUARE + 2 * (RING + 1), index: squareIndex, positions: (pose, out) => squares(pose, out), changed: (pose) => `${pose.robot.drive.s},${pose.robot.floor}`, shadow: false, material: { color: '#5f7488', basic: true, toneMapped: false, side: 'double' } },
].map((part) => Object.freeze(part)));
export const ROBOT_GROUPS = Object.freeze([...new Set(ROBOT_PARTS.map(({ group }) => group))]);
const OF = new Map(ROBOT_PARTS.map((part) => [part.name, part]));
export const isRobot = (name) => OF.has(name);
// The channels, each 0 (not there) to 1 (in place), and how far off each part starts, mm. `go`: how far the robot has driven, mm. `floor`: the marks.
export const ROBOT_CHANNELS = Object.freeze(['go', 'floor', 'rear', 'electronics', 'board', 'battery', 'case0', 'case1', 'strap', 'car', 'settle', 'over']);
// (what is fixed to the underside comes from below, which is from above while the robot lies on its back: `over`, half turns about its long axis)
export const COMES = Object.freeze({ second: [0, 0, -140], rear: [0, 0, -150], electronics: [0, 0, -90], board: [0, 0, 150], battery: [0, 0, 120], case0: [0, 0, 130], case1: [0, 0, 130], strap: [0, 0, 0], car: [0, 0, CAR.from] });
// The turn of the whole robot, as a move of everything: { q, p }, or null while it stands on its wheels. It is lifted so far that no corner goes under the floor.
// (the half width of the board with its foam, and some air, over the edge it turns on; half the robot's height either way of its middle; on its back it lies on the foam)
const PIVOT = 122.25, lifted = (s, c) => 412 * Math.abs(s) + 8 * (1 - c) / 2 + PIVOT * (Math.sqrt(c * c + 0.03) - Math.sqrt(1.03));
export function turnedOver(over) {
  if (!over) return null; const a = over * Math.PI, c = Math.cos(a), s = Math.sin(a), [x, , z] = robotAt(0, 0, PIVOT);   // (about the stage's y axis)
  return { q: [0, Math.sin(a / 2), 0, Math.cos(a / 2)], p: [x - c * x - s * z, 0, z + s * x - c * z + lifted(s, c) * MM] };
}
export const robotPose = (c) => ({ drive: driveAt(c.go || 0), floor: c.floor || 0, over: turnedOver(c.over || 0) });
// How far the car's wheels swing on their arms once its frame has come to rest, mm.
const swing = (u) => (u > 0 && u < 1 ? -15 * Math.sin(u * 3 * TAU / 2) * Math.exp(-3.2 * u) * (1 - u) : 0);
const GONE = Object.freeze({ ...PLAIN, visible: false });
export function robotPlace(name, pose, state) {
  const part = OF.get(name), c = pose.channels;
  if (part.rides === 'floor') return { ...PLAIN, visible: c.floor > 0 };
  const on = c[part.rides]; if (!(on > 0)) return GONE;
  const move = by(...COMES[part.rides].map((v) => v * (1 - on)));
  if (name === 'Battery holder') move.splice(1, 2, -110 * (1 - on) * MM, 0);   // (its tabs lie on the board's top: from behind)
  if (name === 'Race car wheels') move[2] += swing(c.settle || 0) * MM;
  if (!part.of) return { ...PLAIN, position: move, visible: true };
  // a rear wheel: the model's own front one, its middle over the fork's, rolled as far as it has come
  const own = state.parts.get(part.of), a = -pose.robot.drive.rolls[part.side < 0 ? 2 : 3], q = [Math.sin(a / 2), 0, 0, Math.cos(a / 2)], hub = robotAt(part.side * REAR, -WHEELBASE, AXLE), front = [ORIGIN[0] - FOOT * MM, ORIGIN[1], ORIGIN[2] + AXLE * MM], d = own.position.map((v, i) => v - front[i]), k = Math.cos(a), s = Math.sin(a);
  return { position: [hub[0] + d[0] + move[0], hub[1] + k * d[1] - s * d[2] + move[1], hub[2] + s * d[1] + k * d[2] + move[2]], quaternion: q, scale: own.scale, visible: true };
}
