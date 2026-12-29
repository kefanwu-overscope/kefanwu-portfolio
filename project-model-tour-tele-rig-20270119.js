// The guitar tour's rig (2026-12-29): it poses the package assets/studio-motion/telecaster-20270118/ and moves the cutter, the glue, the coats and
// the strings. Lengths are millimetres in the guitar's frame (telecaster-frame-20261229.js). Everything is a function of the channels alone.
// What is recorded, what is a standard size and what is schematic: tools/telecaster-20261229/README.md.
import { ABOUT, BACK, BLANK, BLANK_Y, BORES, BRIDGE_SCREWS, CLAMPS, CONTROLS, CUTTER, EDGE, GLUE_RINGS, GLUE_SIDES, POCKETS, POCKET_END, POCKET_FLOOR, PREDRILLED, ROUND, SADDLE_Z, SCALE, SEAMS, SPRAY, STRING_HOLES, STRIP, STRIPS, STRIP_FROM, TOP, UNCUT, UNIT as U, outside, pocketHalf, stringY, wayAt } from './telecaster-frame-20261229.js';

export const clamp01 = (v) => Math.min(1, Math.max(0, v)), mix = (a, b, u) => a + (b - a) * u, smooth = (v) => { const u = clamp01(v); return u * u * (3 - 2 * u); };
const STILL = [0, 0, 0, 1], HIDDEN = Object.freeze({ position: [0, 0, 0], quaternion: STILL, visible: false });
const about = ([x, y, z], a) => { const s = Math.sin(a / 2); return [x * s, y * s, z * s, Math.cos(a / 2)]; };
const put = ([x, y, z], quaternion = STILL, visible = true) => ({ position: [x * U, y * U, z * U], quaternion, visible });
const window01 = (t, [a, b]) => smooth((t - a) / (b - a));

export const FAR = 700; // a coat with all its strokes done
// The channels at rest: the finished guitar on a white page.
export const RESTING = Object.freeze({
  kit: 1, strung: 1, only: 0, // hardware there at all, how far the strings are in, one string alone (its number, 1 to 6)
  neck: 0, screws: 0, guard: 0, front: 0, bridge: 0, rear: 0, controls: 0, jack: 0, ferrules: 0, // how far each unit stands off its place (1: its whole lift)
  frets: 22, slide: 0, swing: 0, phase: 0, lever: 0, wired: 1, // frets there, the bridge along the scale (mm), one string's swing (mm) and its phase, the switch (0 as drawn, toward the bridge: its pickup; 1 toward the neck: that one), the wires laid
  cutY: -400, cutZ: 5.4, peel: 0, // a section: everything before y (from the high side) is taken away; or everything above z, pared off from the neck's end to the other (0 to 1)
  brown: FAR, primer: FAR, white: FAR, round: 1, // how many strokes of each coat are on (FAR: all), how much of the edge is rounded
  holes: 1, ways: 1, // the strings' holes drilled (0 to 1, one after another), the jack's way from the edge
  board: 0, order: 1, gap: 0, layout: 0, glue: 0, squeeze: 0, scrape: 0, clamps: 0, grip: 0, // 0 the body, 1 the strips; how far in they are, their gaps (mm)...
  pre: 99, low: 0, high: 0, // the wires' ways drilled in the strips: its clock (0 before, 99 after), how far the low and the high strips concerned stand together before the drill
  mill: 0, cut: 99, lift: 0, offcut: 0, // the router there, its clock, how far it has lifted, how far the offcuts have gone
  sheet: 0, laser: 0, template: 0, rise: 0, drill: 0, sand: 0, near: 0, masked: 0, can: 0, spray: 0, coat: 0, carry: 0 }); // (sheet: how far it has come in; rise: the template's height, mm; near: a hand's tool on the work, 0: held off it; coat: whose can, 0 the sealer's, 1 the primer's, 2 the white one)

// ---- the hardware's places ----
const LIFT = { neck: [74, 0, 46], neckScrews: [0, 0, -78], guard: [0, 0, 92], neckPickup: [0, 0, 56], bridge: [0, 0, 60], bridgePickup: [0, 0, 104], controls: [0, 0, 88], jack: [0, -74, 0], ferrules: [0, 0, -34], straps: [0, 0, 0], wires: [0, 0, 0], strings: [0, 0, 0] };
const OWN = { neck: 'neck', neckScrews: 'screws', guard: 'guard', neckPickup: 'front', bridge: 'bridge', bridgePickup: 'rear', controls: 'controls', jack: 'jack', ferrules: 'ferrules' };

// ---- the cutter's way: bands across each pocket, then once round ----
const inside = (loop, axis, at) => { const hits = []; for (let i = 0; i < loop.length; i++) { const a = loop[i], b = loop[(i + 1) % loop.length]; if ((a[axis] < at) !== (b[axis] < at)) hits.push(a[1 - axis] + (b[1 - axis] - a[1 - axis]) * (at - a[axis]) / (b[axis] - a[axis])); } return hits.length < 2 ? null : [Math.min(...hits), Math.max(...hits)]; };
const NECK = { floor: POCKET_FLOOR, loop: [[POCKET_END, -pocketHalf(POCKET_END)], [244, -pocketHalf(244)], [244, pocketHalf(244)], [POCKET_END, pocketHalf(POCKET_END)]] };
function job(name, { loop, floor }, axis, from, to, turn = 0) { // axis: 0 the bands run along x, 1 along y; turn: the pocket's own direction
  const c = Math.cos(turn), s = Math.sin(turn), own = loop.map(([x, y]) => [x * c + y * s, y * c - x * s]).map((p) => (axis ? [p[1], p[0]] : p));
  const v = own.map((p) => p[1]), v0 = Math.min(...v), v1 = Math.max(...v), r = Math.min(CUTTER, (v1 - v0) / 2), rows = v1 - v0 <= 2 * r + 0.1 ? 1 : Math.ceil((v1 - v0 - 2 * r) / (1.35 * r)) + 1, pitch = rows > 1 ? (v1 - v0 - 2 * r) / (rows - 1) : 0, u = own.map((p) => p[0]), u0 = Math.min(...u), u1 = Math.max(...u), way = [];
  const wide = r < CUTTER || rows === 1 ? (v1 - v0) / 2 : r;
  for (let k = 0; k < rows; k++) { const mid = v0 + wide + k * pitch, spans = [-0.92, 0, 0.92].map((f) => inside(own, 1, mid + f * wide) || inside(own, 1, mid)).filter(Boolean), a = Math.max(...spans.map((p) => p[0])) + CUTTER, b = Math.min(...spans.map((p) => p[1])) - CUTTER, ends = a < b ? [a, b] : [(a + b) / 2, (a + b) / 2]; way.push({ mid, ends: k % 2 ? ends.reverse() : ends, dir: k % 2 ? -1 : 1 }); }
  const steps = []; let long = 0; way.forEach((row, k) => { if (k) long += Math.hypot(row.ends[0] - way[k - 1].ends[1], pitch); const start = long; long += Math.abs(row.ends[1] - row.ends[0]) + 0.01; steps.push([start, long]); });
  const back = (a, b) => { const [x, y] = axis ? [b, a] : [a, b]; return [x * c - y * s, x * s + y * c]; };
  return { name, floor, from, to, u0: u0 - 1, u1: u1 + 1, v0, v1, r: wide, pitch, way, steps, long, back,
    at(t) { const d = clamp01((t - from) / (to - from)) * long; let k = steps.findIndex(([, end]) => d <= end); if (k < 0) k = way.length - 1; const row = way[k], prev = way[Math.max(0, k - 1)];
      if (d < steps[k][0]) { const f = (d - steps[k - 1][1]) / (steps[k][0] - steps[k - 1][1] || 1); return { k, u: mix(prev.ends[1], row.ends[0], f), v: mix(prev.mid, row.mid, f), moving: true, row }; }
      return { k, u: row.ends[0] + (d - steps[k][0]) * Math.sign(row.ends[1] - row.ends[0] || 1), v: row.mid, row }; } };
}
const SLOT_TURN = Math.atan2(43.4, 41.2);
export const JOBS = [job('neck', NECK, 1, 1.9, 2.7), job('neckPickup', POCKETS.neckPickup, 1, 2.9, 3.4), job('slot', POCKETS.slot, 0, 3.55, 3.85, SLOT_TURN), job('bridgePickup', POCKETS.bridgePickup, 1, 4.1, 5.7), job('controls', POCKETS.controls, 0, 5.95, 6.75)];
export const WAY_ROUND = [7.0, 9.3];
const MIDDLE = outside(CUTTER), OUTER = outside(2 * CUTTER + 0.5), INNER = outside(-0.5), N = ABOUT.length, LONG = [0]; for (let i = 1; i <= N; i++) LONG.push(LONG[i - 1] + Math.hypot(MIDDLE[i % N][0] - MIDDLE[i - 1][0], MIDDLE[i % N][1] - MIDDLE[i - 1][1]));
const TOTAL = LONG[N], onWay = (s) => { const d = Math.min(TOTAL, Math.max(0, s)); let i = 1; while (i < N && LONG[i] < d) i++; const a = MIDDLE[i - 1], b = MIDDLE[i % N], f = (d - LONG[i - 1]) / (LONG[i] - LONG[i - 1] || 1), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return { p: [mix(a[0], b[0], f), mix(a[1], b[1], f)], t: [(b[0] - a[0]) / l, (b[1] - a[1]) / l] }; };
const roundAt = (t) => clamp01((t - WAY_ROUND[0]) / (WAY_ROUND[1] - WAY_ROUND[0])) * TOTAL;
export function cutterAt(t) { // the cutter's tip (mm), and whether it cuts
  const stops = [...JOBS.map((j) => ({ from: j.from, to: j.to, at: (s) => { const { u, v } = j.at(s); return j.back(u, v); }, floor: j.floor })), { from: WAY_ROUND[0], to: WAY_ROUND[1], at: (s) => onWay(roundAt(s)).p, floor: BACK - 0.6 }];
  const last = stops.at(-1); if (t >= last.to) return { at: [...last.at(last.to), last.floor], cuts: false };
  for (let i = 0; i < stops.length; i++) { const now = stops[i]; if (t >= now.from && t <= now.to) return { at: [...now.at(t), now.floor], cuts: true };
    if (t < now.from) { const before = stops[i - 1], a = before ? before.at(before.to) : now.at(now.from), b = now.at(now.from), start = before ? before.to : now.from - 0.5, f = clamp01((t - start) / (now.from - start)), up = TOP + 9, z = before ? (f < 0.3 ? mix(before.floor, up, smooth(f / 0.3)) : f > 0.7 ? mix(up, now.floor, smooth((f - 0.7) / 0.3)) : up) : mix(TOP + 40, now.floor, smooth(f)); return { at: [mix(a[0], b[0], smooth((f - 0.2) / 0.6)), mix(a[1], b[1], smooth((f - 0.2) / 0.6)), z], cuts: false }; } }
  return { at: [0, 0, TOP + 40], cuts: false };
}

// ---- parts of the package whose points move ----
const L = UNCUT.lanes;
function writePocket(j, t, out) {
  const now = t < j.from ? { k: -1 } : j.at(t), top = TOP - 0.05, low = j.floor - 0.2, set = (i, u, v, z) => { const [x, y] = j.back(u, v); out[3 * i] = x * U; out[3 * i + 1] = y * U; out[3 * i + 2] = z * U; };
  const k = now.k, begun = k >= 0 && !now.moving, done = k < 0 ? j.v0 - 1 : k === 0 && !begun ? j.v0 - 1 : begun ? j.v0 + 2 * j.r + k * j.pitch : j.v0 + 2 * j.r + (k - 1) * j.pitch, from = k <= 0 ? j.v0 - 1 : j.v0 + 2 * j.r + (k - 1) * j.pitch, dir = k >= 0 ? now.row.dir : 1, far = dir > 0 ? j.u1 : j.u0;
  for (let i = 0; i < L; i++) { const v = mix(from, done, i / (L - 1)), h = begun ? Math.sqrt(Math.max(0, j.r ** 2 - Math.min(j.r, Math.abs(v - now.v)) ** 2)) : 0, e = begun ? Math.min(j.u1, Math.max(j.u0, now.u + dir * h)) : far; set(2 * i, e, v, top); set(2 * i + 1, far, v, top); set(2 * L + 2 * i, e, v, top); set(2 * L + 2 * i + 1, e, v, low); }
  const b = 4 * L, v1 = j.v1 + 1; [[j.u0, done], [j.u0, v1], [j.u1, done], [j.u1, v1]].forEach(([u, v], i) => set(b + i, u, v, top));
  const near = dir > 0 ? j.u0 : j.u1, reach = begun ? now.u : near; [[near, top], [near, low], [k >= 0 ? (begun ? reach : j.u1 + j.u0 - near) : near, top], [k >= 0 ? (begun ? reach : j.u1 + j.u0 - near) : near, low]].forEach(([u, z], i) => set(b + 4 + i, u, done, z));
}
const OFF = OUTER.map(([, y]) => (y > BLANK_Y[1] ? BLANK_Y[1] : y < BLANK_Y[0] ? BLANK_Y[0] : 0)), SIDE = OFF.map((v, i) => v || OFF[(i + 1) % N] || OFF[(i + N - 1) % N]); // where the way runs off the board
function writeWay(t, out) {
  const S = t < WAY_ROUND[0] ? -20 : roundAt(t), head = S + CUTTER, top = TOP + 0.03, low = BACK - 0.3, onBoard = (y) => Math.min(BLANK_Y[1], Math.max(BLANK_Y[0], y)), W = 2 * (N + 1) + 4 * L, set = (i, x, y, z) => { out[3 * i] = x * U; out[3 * i + 1] = onBoard(y) * U; out[3 * i + 2] = z * U; };
  const end = onWay(Math.min(TOTAL, head)), n = [end.t[1], -end.t[0]];
  for (let i = 0; i <= N; i++) { const gone = LONG[i] < head, a = gone ? [end.p[0] - n[0] * CUTTER, end.p[1] - n[1] * CUTTER] : INNER[i % N], b = gone ? [end.p[0] + n[0] * CUTTER, end.p[1] + n[1] * CUTTER] : OUTER[i % N]; set(2 * i, ...a, top); set(2 * i + 1, ...b, top); const side = gone ? 0 : SIDE[i % N]; set(W + 2 * i, b[0], side || b[1], top); set(W + 2 * i + 1, b[0], side || b[1], side ? BACK : top); } // (where the way runs off the board: the board's own side)
  const here = onWay(Math.max(0, S)), m = [here.t[1], -here.t[0]], M = 2 * (N + 1);
  for (let i = 0; i < L; i++) { const v = mix(-CUTTER, CUTTER, i / (L - 1)), h = S > 0 && head < TOTAL ? Math.sqrt(CUTTER ** 2 - v * v) : CUTTER, e = [here.p[0] + m[0] * v + here.t[0] * h, here.p[1] + m[1] * v + here.t[1] * h], f = [end.p[0] + n[0] * v, end.p[1] + n[1] * v], q = S > 0 ? e : f; set(M + 2 * i, ...q, top); set(M + 2 * i + 1, ...f, top); set(M + 2 * L + 2 * i, ...q, top); set(M + 2 * L + 2 * i + 1, ...q, low); }
}
const flatUp = (normal) => { for (let i = 0; i < normal.length; i += 3) { normal[i] = 0; normal[i + 1] = 0; normal[i + 2] = 1; } };
const uncut = Object.fromEntries([...JOBS.map((j) => [`uncut_${j.name}`, { changed: ({ channels: c }) => (c.cut <= j.from ? 'whole' : c.cut.toFixed(4)), write({ channels: c }, position, rest, normal) { writePocket(j, c.cut, position); flatUp(normal); return 'normals'; } }]),
  ['uncut_way', { changed: ({ channels: c }) => (c.cut <= WAY_ROUND[0] ? 'whole' : c.cut.toFixed(4)), write({ channels: c }, position, rest, normal) { writeWay(c.cut, position); flatUp(normal); return 'normals'; } }]]);
// a tube laid from its start: rings past the front close up on it
const laid = (share, { swing = false, k = 0 } = {}) => ({
  changed: ({ channels: c }) => `${share(c).toFixed(4)}|${swing && c.swing && (!c.only || c.only === k + 1) ? [c.swing, c.phase, c.only].join() : ''}`,
  write({ channels: c }, position, rest, normal) {
    const g = share(c), r = rest.position, sides = 6, rings = r.length / 3 / sides, moves = swing && c.swing && (!c.only || c.only === k + 1); if (g >= 1 && !moves) return false;
    position.set(r); normal.set(rest.normal);
    if (moves) for (let i = 0; i < r.length / 3; i++) { const x = r[3 * i] / U, z = r[3 * i + 2] / U; if (x > 0 && x < SCALE && z > SADDLE_Z - 3) position[3 * i + 1] += c.swing * shapeAt(x, c.phase) * U; }
    if (g < 1) { const last = Math.max(0, g) * (rings - 1), j = Math.min(rings - 2, Math.floor(last)), u = last - j; for (let ring = 0; ring < rings; ring++) if (ring > last) for (let s = 0; s < sides; s++) for (let n = 0; n < 3; n++) position[3 * (ring * sides + s) + n] = mix(r[3 * (j * sides + s) + n], r[3 * ((j + 1) * sides + s) + n], u); }
    return 'normals';
  } });
// One string's shape at a moment of its swing (1 at its widest): its first tones together, the high ones smaller. Drawn slowly and large.
export const shapeAt = (x, phase) => { const a = Math.PI * x / SCALE; return (Math.sin(a) * Math.cos(phase) + 0.3 * Math.sin(2 * a) * Math.cos(2 * phase) + 0.16 * Math.sin(3 * a) * Math.cos(3 * phase)) / 1.2; };
export const widest = (x) => { let w = 0; for (let i = 0; i < 48; i++) w = Math.max(w, Math.abs(shapeAt(x, Math.PI * i / 24))); return w; };
const stringShare = (k) => (c) => (c.only ? 1 : clamp01(c.strung * 1.5 - 0.1 * k));
// The glue as it came out of the joints: thin in places, thick in others, a drop here and there (its places are ours, one rule for every seam).
const hash = (n) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const drop = (s, i) => { const at = (k) => { const a = hash(17 * s + k), b = hash(5.3 * s + 1.7 * k + 40); return 0.22 + 0.62 * a * a + (b > 0.9 ? 1.5 * (b - 0.9) / 0.1 : 0); }; return 0.25 * at(i - 1) + 0.5 * at(i) + 0.25 * at(i + 1); };
const BEADS = SEAMS.map((unused, s) => Array.from({ length: GLUE_RINGS }, (unused2, i) => ({ wide: drop(s, i), aside: 1.1 * (hash(3.1 * s + 0.37 * i) - 0.5) + 0.7 * Math.sin(i * 0.31 + s) })));
const beads = (tall, reach, name) => ({ // glue: a round bead grows along x; on top it comes out unevenly, and goes where the scraper has been
  changed: ({ channels: c }) => [c.glue, c.squeeze, c.scrape, c.gap].join(),
  write({ channels: c }, position, rest) {
    const r = rest.position, per = GLUE_RINGS * GLUE_SIDES; position.set(r);
    for (let s = 0; s < SEAMS.length; s++) for (let i = 0; i < GLUE_RINGS; i++) for (let k = 0; k < GLUE_SIDES; k++) {
      const v = 3 * (s * per + i * GLUE_SIDES + k), x = r[v] / U, f = i / (GLUE_RINGS - 1), y0 = SEAMS[s], { wide, aside } = BEADS[s][i], wave = 1.5 * wide;
      const on = name === 'side' ? smooth((c.glue * 1.6 - 0.6 * s / SEAMS.length - f * 0.98) / 0.03) : c.squeeze * wave * (c.scrape > 0 ? smooth((x - mix(BLANK[0] - 30, BLANK[1] + 30, c.scrape)) / 6) : 1);
      const y = r[v + 1] / U - y0, z = r[v + 2] / U - tall; const press = name === 'side' ? clamp01(c.gap / 3) : 1; position[v + 1] = (y0 + shiftOf(s, c.gap) - (name === 'side' ? 0.6 * press : c.gap / 2 - 0.5 * aside * on) + y * on * press) * U; position[v + 2] = ((name === 'side' ? 11 + 2.2 * aside : tall) + z * on * reach) * U;
    }
    return true;
  } });
const shiftOf = (n, gap) => ((STRIPS - 1) / 2 - n) * gap; // strip n's way out from the middle, all gaps alike
// The strips the wires' ways go through stand pushed together, away from the rest, while they are drilled: 11 to 13 low, 8 and 9 high.
const TOGETHER = Object.freeze({ low: -42, high: -84 }), stripShift = (n, c) => { const side = n >= 11 && n <= 13 ? 'low' : n === 8 || n === 9 ? 'high' : null, own = shiftOf(n - 1, c.gap); return side ? mix(own, TOGETHER[side], c[side]) : own; };
// The hand drill's way through them: each way in on [from, to] of the clock and out again by `clear`; s runs along the way from the first strip's face.
export const PRE = Object.freeze({ bridge: { from: 1.1, to: 2.2, clear: 2.5, side: 'low' }, neck: { from: 2.75, to: 3.7, clear: 4.0, side: 'low' }, middle: { from: 4.45, to: 5.1, clear: 5.4, side: 'high' } }), PRE_FROM = 0.55, PRE_END = 5.8;
const WAYS = PREDRILLED.map(([key, strips]) => { const bore = BORES[key], l = Math.hypot(bore.to[0] - bore.from[0], bore.to[1] - bore.from[1]), u = [(bore.to[0] - bore.from[0]) / l, (bore.to[1] - bore.from[1]) / l], y = STRIP_FROM - STRIP * strips[0]; return { key, ...PRE[key], u, z: bore.z, start: [wayAt(bore, y), y + TOGETHER[PRE[key].side]], long: strips.length * STRIP / u[1] + 6, faces: Object.fromEntries(strips.map((n, i) => [n, i * STRIP / u[1]])) }; });
const OUTSIDE = -28, deepAt = (w, t) => (t <= w.from ? OUTSIDE : t < w.to ? mix(OUTSIDE, w.long, (t - w.from) / (w.to - w.from)) : mix(w.long, OUTSIDE, smooth((t - w.to) / (w.clear - w.to))));
export function preAt(t) { // the bit's tip and the way it looks (a unit vector on the level)
  let k = WAYS.findIndex((w) => t < w.clear); if (k < 0) k = WAYS.length - 1; const w = WAYS[k], before = WAYS[k - 1], s = deepAt(w, t), tip = [w.start[0] + w.u[0] * s, w.start[1] + w.u[1] * s, w.z]; let u = w.u;
  if (before && t < w.from) { const f = smooth((t - before.clear) / (w.from - before.clear)), at = [before.start[0] + before.u[0] * OUTSIDE, before.start[1] + before.u[1] * OUTSIDE, before.z], a = Math.atan2(before.u[0], before.u[1]), b = Math.atan2(w.u[0], w.u[1]), c = mix(a, b, f); tip.forEach((v, i) => { tip[i] = mix(at[i], v, f); }); u = [Math.sin(c), Math.cos(c)]; }
  return { tip, u, turn: t * 9 };
}
export const boredAt = (key, n, t) => { const w = WAYS.find((own) => own.key === key); return t >= w.to || (t > w.from && deepAt(w, t) >= w.faces[n]); }; // the drill has come through that strip's near face
// the edge before it is rounded: the round's points go back out to the corner
const squareEdge = { changed: ({ channels: c }) => (c.round >= 1 ? 'round' : c.round.toFixed(4)),
  write({ channels: c }, position, rest, normal) {
    if (c.round >= 1) return false;
    const p = rest.position, n = rest.normal; position.set(p); normal.set(n);
    for (let i = 0; i < p.length; i += 3) {
      const z = p[i + 2] / U, side = z > 0 ? 1 : -1, sin = Math.abs(n[i + 2]), cos = Math.hypot(n[i], n[i + 1]); if (cos < 1e-3 || n[i + 2] * side < -1e-3 || Math.abs(Math.abs(z) - (TOP - ROUND * (1 - sin))) > 0.05) continue;
      const left = 1 - sandedAt(p[i] / U, p[i + 1] / U, c.round); if (left <= 0) continue;
      const hx = n[i] / cos, hy = n[i + 1] / cos, up = sin > 0.708, out = up ? 0 : ROUND * (1 - cos), rise = sin >= 0.706 ? ROUND * (1 - sin) : 0, o = sin >= 0.706 && sin <= 0.708 ? ROUND * (1 - cos) : out;
      position[i] += hx * o * left * U; position[i + 1] += hy * o * left * U; position[i + 2] += side * rise * left * U;
      const m = up ? [0, 0, side] : [hx, hy, 0]; for (let k = 0; k < 3; k++) normal[i + k] = mix(n[i + k], m[k], left);
    }
    return 'normals';
  } };
export const sandWay = (f) => { const i = f * (EDGE.length - 1), a = Math.min(EDGE.length - 2, Math.floor(i)), p = EDGE[a], q = EDGE[a + 1], u = i - a, l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return { p: [mix(p[0], q[0], u), mix(p[1], q[1], u)], n: [(q[1] - p[1]) / l, -(q[0] - p[0]) / l] }; };
const ANGLES = EDGE.map(([x, y]) => Math.atan2(y - 10, x - 40)); for (let i = 1; i < ANGLES.length; i++) while (ANGLES[i] < ANGLES[i - 1] - Math.PI) ANGLES[i] += 2 * Math.PI;
const shareOf = (x, y) => { let best = 0, d = Infinity; for (let i = 0; i < EDGE.length; i += 3) { const e = (EDGE[i][0] - x) ** 2 + (EDGE[i][1] - y) ** 2; if (e < d) { d = e; best = i; } } return best / (EDGE.length - 1); };
const SHARES = new Map(), sandedAt = (x, y, f) => { const key = Math.round(x * 4) * 10007 + Math.round(y * 4); let s = SHARES.get(key); if (s === undefined) SHARES.set(key, s = shareOf(x, y)); return smooth((f * 1.06 - s) / 0.05); };
// the caps that stand for the strings' holes and the bridge's screws not yet drilled: each goes when the bit is at its deepest in it
const DRILL_LIST = [...BRIDGE_SCREWS.slice().reverse(), ...STRING_HOLES], opened = (c) => Math.max(0, Math.floor(c.holes * DRILL_LIST.length + 0.6)), capOf = new WeakMap();
const caps = { changed: ({ channels: c }) => opened(c),
  write({ channels: c }, position, rest) {
    const r = rest.position, n = opened(c); position.set(r); if (!n) return true;
    let own = capOf.get(rest); if (!own) { own = Uint8Array.from({ length: r.length / 3 }, (unused, i) => { let best = 0, least = Infinity; DRILL_LIST.forEach(([x, y], k) => { const d = (r[3 * i] / U - x) ** 2 + (r[3 * i + 1] / U - y) ** 2; if (d < least) { least = d; best = k; } }); return best; }); capOf.set(rest, own); }
    for (let i = 0; i < own.length; i++) if (own[i] < n) { const [x, y] = DRILL_LIST[own[i]]; position[3 * i] = x * U; position[3 * i + 1] = y * U; position[3 * i + 2] = 0; }
    return true;
  } };
const reshape = { ...uncut, plug_strings: caps, body: squareEdge, glue_beads: beads(6, 1, 'side'), glue_seams: beads(TOP, 0.75, 'top'), ...Object.fromEntries(Array.from({ length: 6 }, (unused, k) => [`string_${k + 1}`, laid(stringShare(k), { swing: true, k })])) };

// ---- the hand drill: the jack's way from the edge, then the strings' holes through the template ----
export const DRILLED = { jack: [0.4, 2.2], holes: [3.0, 5.4] }; // on the drill's clock
export function drillAt(t) {
  const { from } = BORES.jack, [a, b] = DRILLED.jack;
  if (t < 2.7) { const f = smooth((t - a) / (b - a - 0.5)), out = smooth((t - (b - 0.35)) / 0.7); return { large: true, tip: [from[0], mix(mix(-240, -104, f), -330, out), BORES.jack.z], turn: t * 9 }; }
  const list = [...BRIDGE_SCREWS.slice().reverse().map((p) => [...p, TOP - 12]), ...STRING_HOLES.map((p) => [...p, BACK - 2])], [c, d] = DRILLED.holes, i = Math.min(list.length - 1, Math.max(0, Math.floor((t - c) / (d - c) * list.length))), u = clamp01((t - c) / (d - c) * list.length - i), p = list[i], q = list[Math.min(list.length - 1, i + 1)], up = TOP + 13;
  const gone = smooth((t - d) / 0.6), come = 1 - smooth((t - 2.7) / 0.3); return { large: false, i, tip: [mix(p[0], q[0], smooth((u - 0.7) / 0.3)), mix(p[1], q[1], smooth((u - 0.7) / 0.3)), (u < 0.35 ? mix(up, p[2], smooth(u / 0.35)) : mix(p[2], up, smooth((u - 0.35) / 0.35))) + 220 * (gone + come)], turn: t * 14 };
}
// ---- the spray can's strokes: across the body from side to side, a little further along x each time ----
export const STROKES = SPRAY.strokes;
export const canAt = (f) => { const k = f * STROKES, i = Math.min(STROKES - 1, Math.floor(k)), u = k - i, x = mix(SPRAY.from, SPRAY.to, clamp01((i + smooth((u - SPRAY.cross) / (1 - SPRAY.cross)) * (i < STROKES - 1 ? 1 : 0)) / (STROKES - 1))), side = i % 2 ? -1 : 1; return [x, side * SPRAY.half * mix(-1, 1, smooth(u / SPRAY.cross)), TOP + 150]; };

// ---- small things made here: the drawn laser line, the spray, chips ----
const flat = { basic: true, toneMapped: false };
const FAN = 26, CHIPS = 110;
const chip = () => { const p = [], w = 1.5, n = 5; for (let i = 0; i <= n; i++) { const a = 2.4 * i / n; p.push(2.5 * Math.cos(a), 2.5 * Math.sin(a), -w, 2.5 * Math.cos(a), 2.5 * Math.sin(a), w); } const index = []; for (let i = 0; i < n; i++) index.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 2, 2 * i + 1, 2 * i + 3); return { position: Float32Array.from(p, (v) => v * U), index: Uint32Array.from(index) }; };
function chipsAt(t, out) {
  let n = 0; const every = 0.013, life = 0.62;
  for (let k = Math.ceil((t - life) / every); k * every <= t && n < CHIPS; k++) {
    const born = k * every, from = cutterAt(born); if (k < 0 || !from.cuts) continue;
    const age = t - born, a = 2 * Math.PI * hash(k), v = 60 + 130 * hash(k + 0.3), z = Math.max(TOP + 1.2, TOP + 3 + (130 + 120 * hash(k + 0.7)) * age - 900 * age * age), d = v * Math.min(age, 0.42), s = (0.7 + 0.8 * hash(k + 0.9)) * (1 - smooth((age - 0.45) / 0.17)), q = about([0.6, 0.64, 0.48], a + age * 16), [x, y, qz, w] = q;
    const m = [1 - 2 * (y * y + qz * qz), 2 * (x * y + w * qz), 2 * (x * qz - w * y), 2 * (x * y - w * qz), 1 - 2 * (x * x + qz * qz), 2 * (y * qz + w * x), 2 * (x * qz + w * y), 2 * (y * qz - w * x), 1 - 2 * (x * x + y * y)].map((c) => c * s);
    out.set([m[0], m[1], m[2], 0, m[3], m[4], m[5], 0, m[6], m[7], m[8], 0, (from.at[0] + d * Math.cos(a)) * U, (from.at[1] + d * Math.sin(a)) * U, z * U, 1], 16 * n); n++;
  }
  return n;
}
export const LASER_FROM = 0.72; // the laser is met on the last stretch of its way round
const procedural = [
  { name: 'laser_line', group: 'laser_line', vertices: 2 * (N + 1), index: () => Uint32Array.from(Array.from({ length: N }, (unused, i) => [2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 2, 2 * i + 1, 2 * i + 3]).flat()), material: { ...flat, color: '#2c1d13', side: 'double' }, shadow: false, cast: false, receive: false, renderOrder: 2,
    changed: ({ channels: c }) => c.laser.toFixed(4), positions({ channels: c }, out) { const s = laserS(c.laser), end = pointOn(ABOUT, s); for (let i = 0; i <= N; i++) { const on = i / N <= s, p = on ? ABOUT[i % N] : end, w = on ? 0.55 : 0, q = ABOUT[(i + 1) % N], b = ABOUT[(i + N - 1) % N], l = Math.hypot(q[0] - b[0], q[1] - b[1]) || 1; for (const side of [0, 1]) out.set([(p[0] + (side ? w : -w) * (q[1] - b[1]) / l) * U, (p[1] - (side ? w : -w) * (q[0] - b[0]) / l) * U, SHEET_TOP * U], 3 * (2 * i + side)); } } },
  { name: 'laser_beam', group: 'laser_beam', vertices: 4, index: () => Uint32Array.from([0, 1, 2, 2, 1, 3]), material: { ...flat, color: '#ff5a36', side: 'double' }, shadow: false, cast: false, receive: false, renderOrder: 3,
    changed: ({ channels: c }) => c.laser.toFixed(4), positions({ channels: c }, out) { const [x, y] = pointOn(ABOUT, laserS(c.laser)); [[-0.7, 0], [0.7, 0], [-0.7, 10], [0.7, 10]].forEach(([d, z], i) => out.set([(x + d) * U, (y - d * 0.3) * U, (SHEET_TOP + z) * U], 3 * i)); } },
  { name: 'spray', group: 'spray', vertices: 2 * (FAN + 1), colors: () => new Float32Array(6 * (FAN + 1)).fill(1), colorsMove: true, index: () => Uint32Array.from(Array.from({ length: FAN }, (unused, i) => [2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 2, 2 * i + 1, 2 * i + 3]).flat()), material: { ...flat, color: '#ffffff', vertexColors: true, multiply: true, transparent: true, side: 'double' }, shadow: false, cast: false, receive: false, renderOrder: 4,
    changed: ({ channels: c }) => [c.can, c.spray].join(), positions({ channels: c }, out, { color }) { const [x, y, z] = canAt(c.can), way = z - 6; for (let i = 0; i <= FAN; i++) { const a = 2 * Math.PI * i / FAN, k = 0.88 + 0.08 * c.spray * 0; out.set([(x + 9.6) * U, y * U, z * U, (x + 9.6 + 46 * Math.cos(a)) * U, (y + 30 * Math.sin(a)) * U, (z - way * 0.84) * U], 6 * i); for (let n = 0; n < 3; n++) { color.array[6 * i + n] = mix(1, k - 0.07, c.spray); color.array[6 * i + 3 + n] = 1; } } } },
  { name: 'chips', group: 'chips', build: chip, instances: CHIPS, material: { color: '#a4835f', roughness: 0.8, side: 'double' }, shadow: false, changed: ({ channels: c }) => c.cut.toFixed(4), instancesAt: ({ channels: c }, out) => chipsAt(c.cut, out) },
];
const SHEET_TOP = 6.35, AROUND = ABOUT.reduce((far, [x, y], i) => [...far, far[i] + Math.hypot(ABOUT[(i + 1) % N][0] - x, ABOUT[(i + 1) % N][1] - y)], [0]);
const laserS = (f) => { if (f >= 1) return 1; const first = AROUND[Math.round(LASER_FROM * N)], want = mix(first, AROUND[N], clamp01(f)); let i = 0; while (AROUND[i + 1] < want) i++; return (i + (want - AROUND[i]) / (AROUND[i + 1] - AROUND[i] || 1)) / N; }; // (at one speed along the outline: its points are not evenly apart)
const pointOn = (loop, s) => { const k = clamp01(s) * loop.length, i = Math.min(loop.length - 1, Math.floor(k)), a = loop[i], b = loop[(i + 1) % loop.length]; return [mix(a[0], b[0], k - i), mix(a[1], b[1], k - i)]; };
export const laserPoint = (f) => [...pointOn(ABOUT, laserS(f)), SHEET_TOP];

// ---- where everything is ----
const CAPS = ['can_cap_sealer', 'can_cap_primer', 'can_cap'], SHEET_FROM = 1000;
const BOARD = new Set(['uncut', 'offcut_head', 'offcut_tail', 'hold']), ROUTER = new Set(['router', 'brush', 'gantry', 'bed']);
const SWITCH_TURN = 2 * Math.atan2(9.5, 26); // the lever is drawn leaning toward the bridge (tools/telecaster-20261229/parts.mjs); this turns it to the same lean toward the neck
function place(name, group, c) {
  if (OWN[group] || group === 'wires' || group === 'strings' || group === 'straps') {
    if (!c.kit) return HIDDEN;
    if (group === 'strings') { const k = Number(name.slice(-1)); return c.only ? (k === c.only ? put([0, 0, 0]) : HIDDEN) : stringShare(k - 1)(c) > 0 ? put([0, 0, 0]) : HIDDEN; }
    if (group === 'wires') return c.wired > 0 ? put([0, 0, 0]) : HIDDEN;
    const f = group === 'straps' ? 0 : c[OWN[group]], way = LIFT[group], at = way.map((v) => v * f);
    if (group === 'bridge' || group === 'bridgePickup') at[0] += c.slide;
    if (group === 'neck' && name.startsWith('fret_')) { const n = Number(name.slice(5)), on = clamp01(c.frets - n + 1); if (on <= 0) return HIDDEN; at[2] += 26 * (1 - smooth(on)); }
    if (name === 'lever' || name === 'lever_tip') { const a = c.lever * SWITCH_TURN, q = about([0, 1, 0], a), [px, , pz] = [40, 0, TOP - 6], cs = Math.cos(a), sn = Math.sin(a); return put([at[0] + px - (px * cs + pz * sn), at[1], at[2] + pz - (pz * cs - px * sn)], q); }
    return put(at);
  }
  if (group === 'body') return c.board === 0 || (c.white > 99 && c.order < 0.3) ? // (the finished one still leaves while the first strips are on their way)
    put([0, 0, 0]) : HIDDEN;
  if (group.startsWith('strip_')) { if (c.board !== 1 || (name.startsWith('layout') && !c.layout)) return HIDDEN; const n = Number(group.slice(6)), own = clamp01(c.order * 1.9 - 0.9 * ((n * 7) % STRIPS) / STRIPS); return own <= 0 || (name.startsWith('whole_') && boredAt(name.split('_')[1], n, c.pre)) ? HIDDEN : put([(1000 + 60 * (n % 3)) * (1 - own) ** 2, stripShift(n, c), 0]); }
  if (group === 'glue') return c.board === 1 && (name === 'glue_beads' ? c.glue > 0 && c.gap > 0.4 : c.squeeze > 0 && c.scrape < 1) ? put([0, 0, 0]) : HIDDEN;
  if (group.startsWith('clamp_') || group.startsWith('jaw_')) { if (!(c.clamps > 0)) return HIDDEN; const k = Number(group.at(-1)) - 1, [, side] = CLAMPS[k], f = smooth(c.clamps * 1.45 - 0.15 * k), open = 24 * (1 - c.grip), spread = shiftOf(0, c.gap); return put([0, group[0] === 'j' ? -spread - open : spread + open * 0.6, side * 330 * (1 - f)]); }
  if (group === 'scraper') { if (!(c.scrape > 0 && c.scrape < 1)) return HIDDEN; const f = c.scrape, lanes = 3, y = mix(-130, 130, 0.5 - 0.5 * Math.cos(Math.PI * f * lanes)); return put([mix(BLANK[0] - 30, BLANK[1] + 30, f), y, TOP + 0.6 + 70 * (1 - c.near)], about([0, 1, 0], 0.5)); }
  if (ROUTER.has(group)) {
    if (!c.mill) return HIDDEN; if (group === 'bed') return put([0, 0, 0]);
    const { at: [x, y, z] } = cutterAt(c.cut), up = c.lift;
    return group === 'gantry' ? put([x, 0, up]) : group === 'brush' ? put([x, y, TOP + 1 + up]) : put([x, y, z + up], name === 'cutter' ? about([0, 0, 1], -c.cut * 21) : STILL);
  }
  if (BOARD.has(group)) {
    if (c.board || c.offcut >= 1 || !(c.mill || c.offcut > 0 || c.cut < 99)) return HIDDEN;
    if (group === 'uncut') { const j = JOBS.find((own) => `uncut_${own.name}` === name); return (j ? c.cut < j.to : c.cut < WAY_ROUND[1]) ? put([0, 0, 0]) : HIDDEN; }
    return put([0, 0, 0]);
  }
  if (group === 'plugs' || group === 'plug_jack' || group === 'plug_ways') { if (c.board !== 0) return HIDDEN; const on = group === 'plugs' ? c.holes < 1 : c.ways < 1; return on ? put([0, 0, 0]) : HIDDEN; }
  if (group === 'template') return c.template > 0 ? put([SHEET_FROM * (1 - c.sheet), 0, c.rise]) : HIDDEN;
  if (group === 'sheet' || group === 'laser_line') return c.template > 0 ? put([SHEET_FROM * (1 - c.sheet), 0, 0]) : HIDDEN;
  if (group === 'laser' || group === 'laser_beam') { if (!(c.template > 0)) return HIDDEN; if (group === 'laser_beam') return c.laser < 1 && c.laser > 0 ? put([0, 0, 0]) : HIDDEN; const [x, y, z] = laserPoint(c.laser); return put([x, y, z + 80 * smooth((c.laser - 1) / 0.5) + 120 * (1 - smooth(c.near))]); }
  if (group === 'bit_way' || (group === 'drill' && c.pre > PRE_FROM && c.pre < PRE_END)) { // (level, its tip along the way; the chuck holds this long bit further back)
    if (!(c.pre > PRE_FROM && c.pre < PRE_END)) return HIDDEN; const { tip, u, turn } = preAt(c.pre), lay = times(about([0, 0, 1], -Math.atan2(u[0], u[1])), about([1, 0, 0], Math.PI / 2)), back = group === 'drill' ? 50 : 0;
    return put([tip[0] - u[0] * back, tip[1] - u[1] * back, tip[2]], name === 'drill_body' ? lay : times(lay, about([0, 0, 1], -turn))); }
  if (group === 'drill' || group === 'bit_small' || group === 'bit_large') {
    if (!(c.drill > 0)) return HIDDEN; const { large, tip, turn } = drillAt(c.drill); if ((group === 'bit_small' && large) || (group === 'bit_large' && !large)) return HIDDEN;
    const spin = about([0, 0, 1], name === 'drill_body' ? 0 : -turn), lay = about([1, 0, 0], Math.PI / 2), q = large ? times(lay, spin) : spin; return put(tip, q); }
  if (group === 'sand') { if (!(c.sand > 0 && c.sand < 1)) return HIDDEN; const { p, n } = sandWay(clamp01(c.sand)), swing = 10 * Math.sin(c.sand * 60); const a = Math.atan2(n[1], n[0]); return put([p[0] - n[0] * 9 + -n[1] * swing, p[1] - n[1] * 9 + n[0] * swing, TOP - 1.2 + 90 * (1 - c.near)], times(about([0, 0, 1], a + Math.PI / 2), about([1, 0, 0], -0.32))); }
  if (group === 'masks' || group === 'handle') return c.masked ? put([0, 0, 0]) : HIDDEN;
  if (group === 'can') { if (!(c.can > 0) || (name.startsWith('can_cap') && name !== CAPS[c.coat])) return HIDDEN; const [x, y, z] = canAt(c.can); return put([x, y, z + 110 * (1 - c.near)], about([0, 1, 0], Math.PI / 2 - 0)); }
  if (group === 'spray') return c.can > 0 && c.spray > 0 ? put([0, 0, 0]) : HIDDEN;
  if (group === 'chips') return c.mill && c.cut < WAY_ROUND[1] + 0.7 ? put([0, 0, 0]) : HIDDEN;
  return HIDDEN;
}
const times = ([ax, ay, az, aw], [bx, by, bz, bw]) => [aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz];

// The section from above: a plane that enters at the neck's end and pares the front face off toward the other end, then comes level at cutZ. (A plane
// parallel to the face would take the whole face away between two pictures.)
const ENDS = [-168, 262], STEEP = 0.25;
export function parted(c, dz = 0) { // the plane: a unit normal and its distance (mm)
  if (!(c.peel > 0)) return [0, 0, 1, 1e4];
  const front = mix(ENDS[1], ENDS[0], clamp01(c.peel / 0.8)), deep = TOP - c.cutZ, slope = Math.min(STEEP, deep / Math.max(1, ENDS[1] - front)) * (1 - smooth((c.peel - 0.8) / 0.2)), level = mix(TOP - slope * (ENDS[1] - front), c.cutZ, smooth((c.peel - 0.8) / 0.2)), l = Math.hypot(slope, 1); // (its height at the neck's end)
  return [slope / l, 0, 1 / l, (level + slope * ENDS[1] - dz) / l];
}
function paint(c) {
  const lay = (kind, dx, dz) => { for (const own of CONTROLS[kind]) { if (c.cutY > -399) own.section.value.set(0, -1, 0, -c.cutY); else own.section.value.set(...parted(c, dz)); void dx; } };
  for (const own of CONTROLS.body) { own.coats.value.set(c.brown, c.primer, c.white, 0); }
  lay('body', 0, 0); lay('maple', 0, LIFT.neck[2] * c.neck); lay('board', 0, LIFT.neck[2] * c.neck);
}
const GONE = -400; export { GONE };
export const spot = ([x, y, z]) => [x * U, y * U, z * U];
export const RIG = Object.freeze({
  channels: Object.freeze(Object.keys(RESTING)), reshape: Object.freeze(reshape), placed: true, deferParts: true, precompile: true,
  prepare(manifest) {
    if (manifest.project !== 'telecaster' || !manifest.nodes.some(({ name }) => name === 'bit_way')) throw new Error('Guitar tour: not the model of 2026-12-30.');
    return { parts: new Map(manifest.nodes.map(({ name, group }) => [name, group])) };
  },
  pose(state, { channels = {} } = {}) { const c = { ...RESTING, ...channels }; paint(c); return { channels: c, key: Object.values(c).join() }; },
  transform(state, pose, part) { return place(part.name, state.parts.get(part.name) || part.group, pose.channels); },
  carry(state, pose, group, point) { const p = place('', group, pose.channels).position; return point.map((v, k) => v + p[k]); },
  points: Object.freeze({
    cutter: (state, pose) => { const [x, y] = cutterAt(pose.channels.cut).at; return spot([x, y, TOP]); },
    laser: (state, pose) => spot(laserPoint(pose.channels.laser)),
    drill: (state, pose) => spot((pose.channels.pre > PRE_FROM && pose.channels.pre < PRE_END ? preAt(pose.channels.pre) : drillAt(pose.channels.drill)).tip),
    plucked: (state, pose) => { const c = pose.channels, x = 154, k = (c.only || 3) - 1; return spot([x, stringY(k, x) + c.swing * shapeAt(x, c.phase), 36]); },
  }),
  procedural: Object.freeze(procedural.map(Object.freeze)),
});
