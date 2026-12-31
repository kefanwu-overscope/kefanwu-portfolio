// A racing course as plain numbers, for the landscape that is built round it (race-scenery.js), and the ground it lies on: one function gives
// the height of road, verge and hills, and everything that is drawn uses that same function. No THREE, no page, no clock, no Math.random.
// Axes are the scene's: x and z on the ground, y up; heading 0 looks along +Z and grows to the left (+X). `across`: metres to the left of the
// middle; `side`: 1 left, -1 right. tools/studio-play-20270119/race-scenery.md
import { createApron } from './race-scenery-apron.js';

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, soft = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
export const chance = (a, b = 0, c = 0) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); h = Math.imul(h ^ (h >>> 15), 2246822519); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const RAD = Math.PI / 180, turn = (d) => Math.atan2(Math.sin(d), Math.cos(d));

/* ---------- the shape every course is brought into ----------
   n          pieces; every list has n + 1 numbers (closed: the last is the first again, but heading counts on)
   step       metres between two of them;  length: all of it
   x z y      the middle of the road;  heading, bend (1/m, plus to the left), bank (radians, plus: the left side is low)
   half       half the width of the asphalt;  kerb: width of a kerb, outside it
   kerbs      [{ side, from, to }] in metres along the road
   room       [left, right]: from the middle to the barrier's face, or null where the course has none
   line       the driving line, metres to the left of the middle;  load: 0 to 1, how much rubber lies there
   start      metres along the road of the start and finish line, or null;  grid: how many places are painted behind it
   gravel     [{ side, from, to, inner, outer }]: beds of gravel, metres from the middle
   paved      null, or { x0, x1, z0, z1 }: open asphalt (a cone course), instead of a road
   apron      null, or the shape of that asphalt where it follows a course that turns (race-scenery-apron.js)
   finish     metres along the road of a finish line of its own, or null
   band       null, or [from, to]: painted stripes beside the course on open asphalt, metres from the middle
   cones      [{ x, z }] kept clear of everything                                                                                        */
function finish(c) {
  const { n } = c, zero = () => new Float64Array(n + 1); c.y ??= zero(); c.bank ??= zero(); c.line ??= zero(); c.kerbs ??= []; c.gravel ??= []; c.cones ??= []; c.kerb ??= 0; c.start ??= null; c.grid ??= 0; c.room ??= null; c.paved ??= null; c.band ??= null; c.apron ??= null; c.finish ??= null; c.seed ??= 7;
  if (!c.load) { c.load = zero(); const near = Math.max(1, Math.round(16 / c.step)); for (let i = 0; i <= n; i++) { let most = 0; for (let k = -2; k <= near; k++) { const j = c.closed ? ((i + k) % n + n) % n : clamp(i + k, 0, n); most = Math.max(most, Math.abs(c.bend[j]) * (k > 2 ? 0.85 : 1)); } c.load[i] = clamp(most * 26); } }
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (let i = 0; i <= n; i++) { x0 = Math.min(x0, c.x[i]); x1 = Math.max(x1, c.x[i]); z0 = Math.min(z0, c.z[i]); z1 = Math.max(z1, c.z[i]); } if (c.paved) { x0 = Math.min(x0, c.paved.x0); x1 = Math.max(x1, c.paved.x1); z0 = Math.min(z0, c.paved.z0); z1 = Math.max(z1, c.paved.z1); }
  c.box = { x0, x1, z0, z1, x: (x0 + x1) / 2, z: (z0 + z1) / 2 }; return c;
}

// FULL THROTTLE. track: the module drive-track.js itself, way: what its road() returns. Its plane (x, y left) becomes (z, x) here.
export function fromTrack(track, way = track.road()) {
  return finish({ kind: 'circuit', closed: true, n: way.n, step: way.step, length: way.length, x: way.y, z: way.x, y: way.z, heading: way.heading, bend: way.bend, bank: way.bank, half: track.HALF, kerb: track.KERB, kerbs: way.kerbs.map(({ side, from, to }) => ({ side, from, to })), room: way.room, line: way.line, start: 0, grid: 6,
    gravel: (way.things || []).filter((one) => one.name === 'hairpin' || one.name === 'last').map((one) => ({ side: -one.hand, from: one.from - 6, to: one.name === 'last' ? one.from + 46 : one.to + 4, inner: track.HALF + track.KERB + 0.9, outer: 60 })) });
}
// HOT LAP and any other flat line of race-look-course.js or brake-course.js: { points: [[x, z]], heading, bend, length, step, closed, drive? }.
export function fromLine(line, { half = 3, kerbs = [], kerb = 0, room = null, start = 0, grid = 0, gravel = [], cones = [], kind = 'lap', height = null, finish: goal = null, apron = null } = {}) {
  const m = line.points.length, closed = !!line.closed, n = closed ? m : m - 1, take = (f) => Float64Array.from({ length: n + 1 }, (_, i) => f(closed ? i % m : i)), heading = new Float64Array(n + 1); heading[0] = line.heading[0]; for (let i = 1; i <= n; i++) heading[i] = heading[i - 1] + turn(line.heading[closed ? i % m : i] - heading[i - 1]);
  const c = finish({ kind, closed, n, step: line.length / n, length: line.length, x: take((i) => line.points[i][0]), z: take((i) => line.points[i][1]), y: height ? take((i) => height(i * line.length / n)) : null, heading, bend: take((i) => line.bend[i]), bank: null, half, kerb, kerbs, room, start, grid, gravel, cones, finish: goal, line: line.drive ? take((i) => line.drive[i]) : null }); return apron ? pave(c, apron) : c;
}
// CONE RUSH: a course that turns, marked out on wide open tarmac that follows it. how: see createApron().
export function pave(c, how = {}) { const a = c.apron = createApron(c, how), { x0, x1, z0, z1 } = a; c.paved = { x0, x1, z0, z1 }; c.box = { x0, x1, z0, z1, x: (x0 + x1) / 2, z: (z0 + z1) / 2 }; return c; }
// Open asphalt, straight on: a strip with cones somewhere on it. from, to: the way the car drives, along +Z; wide: how far the asphalt reaches to each side; edge: where the game's own ground ends (a white line, then painted stripes).
export function openGround({ length = 340, wide = 15, before = 40, after = 60, edge = 12, cones = [], start = 0 } = {}) {
  const n = Math.round(length / 2), step = length / n, list = (f) => Float64Array.from({ length: n + 1 }, (_, i) => f(i * step)); return finish({ kind: 'open', closed: false, n, step, length, x: list(() => 0), z: list((s) => s), heading: list(() => 0), bend: list(() => 0), half: 4.5, start, cones, band: [edge, wide - 0.6], room: [list(() => wide + 0.8), list(() => wide + 0.8)], paved: { x0: -wide, x1: wide, z0: -before, z1: length + after } });
}

/* ---------- reading a course ---------- */
export function at(c, s, across = 0, out = {}) {
  if (c.closed) s = ((s % c.length) + c.length) % c.length; const f = clamp(s / c.step, 0, c.n - 1e-6), i = Math.floor(f), t = f - i, h = mix(c.heading[i], c.heading[i + 1], t), more = c.closed ? 0 : s - f * c.step; // (before and after an open course the line goes straight on)
  out.heading = h; out.bank = mix(c.bank[i], c.bank[i + 1], t); out.bend = mix(c.bend[i], c.bend[i + 1], t); out.line = mix(c.line[i], c.line[i + 1], t); out.load = mix(c.load[i], c.load[i + 1], t); out.x = mix(c.x[i], c.x[i + 1], t) + Math.cos(h) * across + Math.sin(h) * more; out.z = mix(c.z[i], c.z[i + 1], t) - Math.sin(h) * across + Math.cos(h) * more; out.y = mix(c.y[i], c.y[i + 1], t) + lean(c, across, out.bank); return out;
}
// the road leans with its bank as far as the outer edge of a kerb, then the ground goes on level
export const lean = (c, across, bank) => { const edge = c.half + c.kerb, a = Math.abs(across); return -Math.tan(bank) * (a <= edge ? across : Math.sign(across) * edge); };
export const roomAt = (c, s, side) => { if (!c.room) return Infinity; const list = c.room[side > 0 ? 0 : 1]; if (c.closed) s = ((s % c.length) + c.length) % c.length; const f = clamp(s / c.step, 0, c.n - 1e-6), i = Math.floor(f); return mix(list[i], list[i + 1], f - i); };

/* ---------- noise ---------- */
const lattice = (i, j, k) => chance(i, j, k) * 2 - 1;
// Neighbouring points ask for the same few corners of the lattice: each corner's direction is worked out once and kept (the last 8192 of them), with the very same numbers.
const KEPT = 8192, keptI = new Int32Array(KEPT), keptJ = new Int32Array(KEPT), keptS = new Int32Array(KEPT).fill(-1), keptC = new Float64Array(KEPT), keptN = new Float64Array(KEPT);
function corner(i, j, seed) { const k = (Math.imul(i, 73856093) ^ Math.imul(j, 19349663) ^ Math.imul(seed, 83492791)) >>> 19; if (keptI[k] !== i || keptJ[k] !== j || keptS[k] !== seed) { const q = chance(i, j, seed) * 6.283185307; keptI[k] = i; keptJ[k] = j; keptS[k] = seed; keptC[k] = Math.cos(q); keptN[k] = Math.sin(q); } return k; }
export function noise(x, y, seed = 0) {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * u * (u * (u * 6 - 15) + 10), b = v * v * v * (v * (v * 6 - 15) + 10); let k = corner(i, j, seed); const p = keptC[k] * u + keptN[k] * v; k = corner(i + 1, j, seed); const q = keptC[k] * (u - 1) + keptN[k] * v; k = corner(i, j + 1, seed); const r = keptC[k] * u + keptN[k] * (v - 1); k = corner(i + 1, j + 1, seed); const s = keptC[k] * (u - 1) + keptN[k] * (v - 1);
  return 1.42 * mix(mix(p, q, a), mix(r, s, a), b); // about -1 to 1
}
export function rolling(x, y, seed, octaves = 4, fall = 0.5) { let sum = 0, w = 1, all = 0; for (let k = 0; k < octaves; k++) { sum += w * noise(x, y, seed + k); all += w; w *= fall; const t = x * 1.6 - y * 1.2; y = x * 1.2 + y * 1.6; x = t; } return sum / all; }

/* ---------- the land ---------- */
// look.hills: { near, middle, far }: heights in metres of the rise beside the course, the hills round it and the range behind them.
export function createLand(c, { hills = {}, flat = 0 } = {}) {
  const H = { near: 7, middle: 105, far: 520, ...hills }, { box, n, step } = c, CELL = 4, PAD = 96, gx = Math.ceil((box.x1 - box.x0 + 2 * PAD) / CELL) + 1, gz = Math.ceil((box.z1 - box.z0 + 2 * PAD) / CELL) + 1, ax = box.x0 - PAD, az = box.z0 - PAD;
  const who = new Int32Array(gx * gz), far = new Float32Array(gx * gz), calm = new Float32Array(gx * gz), skip = Math.max(1, Math.round(4 / step)), last = c.closed ? n : n + 1, wide = c.half + c.kerb;
  for (let j = 0; j < gz; j++) for (let i = 0; i < gx; i++) { const x = ax + i * CELL, z = az + j * CELL; let best = Infinity, k0 = 0, sum = 0, all = 0; for (let k = 0; k < last; k += skip) { const dx = x - c.x[k], dz = z - c.z[k], d = dx * dx + dz * dz, w = 1 / ((d + 40) * (d + 40)); sum += w * c.y[k]; all += w; if (d < best) { best = d; k0 = k; } } for (const [a, b, d, e] of c.apron?.arms || []) { const lx = d - a, lz = e - b, t = clamp(((x - a) * lx + (z - b) * lz) / (lx * lx + lz * lz)); best = Math.min(best, (x - a - lx * t) ** 2 + (z - b - lz * t) ** 2); } const at = j * gx + i; who[at] = k0; far[at] = Math.sqrt(best); calm[at] = sum / all; }
  const grid = (list, x, z) => { const u = clamp((x - ax) / CELL, 0, gx - 1.001), v = clamp((z - az) / CELL, 0, gz - 1.001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * gx + i; return mix(mix(list[k], list[k + 1], a), mix(list[k + gx], list[k + gx + 1], a), b); };
  // Where a point is on the course: s, across, and how far from the middle. Exact near the road, coarse beyond.
  function place(x, z, out = {}) {
    const u = clamp(Math.round((x - ax) / CELL), 0, gx - 1), v = clamp(Math.round((z - az) / CELL), 0, gz - 1), k0 = who[v * gx + u], reach = skip + Math.ceil(5 / step); let best = Infinity, bi = 0, bt = 0;
    for (let k = k0 - reach; k <= k0 + reach; k++) { let i = k; if (c.closed) i = ((k % n) + n) % n; else if (k < 0 || k >= n) continue; const px = c.x[i], pz = c.z[i], dx = c.x[i + 1] - px, dz = c.z[i + 1] - pz, t = clamp(((x - px) * dx + (z - pz) * dz) / (dx * dx + dz * dz)), ex = x - px - dx * t, ez = z - pz - dz * t, d = ex * ex + ez * ez; if (d < best) { best = d; bi = i; bt = t; } }
    const h = mix(c.heading[bi], c.heading[bi + 1], bt), ex = x - mix(c.x[bi], c.x[bi + 1], bt), ez = z - mix(c.z[bi], c.z[bi + 1], bt); out.i = bi; out.t = bt; out.s = (bi + bt) * step; out.far = Math.sqrt(best); out.across = (Math.cos(h) * ex - Math.sin(h) * ez >= 0 ? 1 : -1) * out.far; return out;
  }
  const P = {}; let lowest = Infinity; for (let i = 0; i <= n; i++) lowest = Math.min(lowest, c.y[i]);
  // metres outside the paved ground (0 on it), for an open place
  const beside = (x, z) => { if (c.apron) return Math.max(0, c.apron.out(x, z) ?? distance(x, z) - c.apron.reach); const p = c.paved; return Math.hypot(Math.max(0, p.x0 - x, x - p.x1), Math.max(0, p.z0 - z, z - p.z1)); };
  function rise(x, z, d) { // what the land adds, d metres from the course
    if (d < 0) return 0; const a = soft((d - 4) / 70), b = soft((d - 45) / 480), e = soft((d - 1300) / 2300), px = x + 3000, pz = z - 1700; let y = 0;
    if (a > 0) y += a * H.near * (0.55 * rolling(px / 118, pz / 118, 11, 3) + 0.10 * soft((d - 10) / 120));
    if (b > 0) { const r = rolling(px / 640, pz / 640, 21, 4, 0.46), back = 0.5 + 0.5 * r; y += b * H.middle * (0.16 + 1.28 * back * back * (0.6 + 0.4 * soft(d / 1500))); }
    if (e > 0) { const r = 1 - Math.abs(rolling(px / 2600, pz / 2600, 31, 4, 0.42)) * 1.55, v = 0.5 + 0.5 * noise(px / 3900, pz / 3900, 37); y += e * H.far * (0.22 + (0.45 + 0.75 * v) * clamp(r) ** 1.7); } return y; }
  function height(x, z) {
    if (c.paved) { const d = beside(x, z); return d <= 0 ? 0 : rise(x, z, d - 3); }
    const p = place(x, z, P), inside = x > ax && x < ax + (gx - 1) * CELL && z > az && z < az + (gz - 1) * CELL, d = p.far, wall = Math.min(roomAt(c, p.s, Math.sign(p.across)), wide + 6.5), bank = mix(c.bank[p.i], c.bank[p.i + 1], p.t), own = mix(c.y[p.i], c.y[p.i + 1], p.t) + lean(c, p.across, bank);
    if (d <= wall) return own; const wide_ = inside ? grid(calm, x, z) : calmFar(x, z), k = soft((d - wall) / 14); return mix(own, wide_, k) + rise(x, z, (inside ? d : distance(x, z)) - wall - 3); }
  const calmFar = (x, z) => { const u = clamp(x, ax, ax + (gx - 1.01) * CELL), v = clamp(z, az, az + (gz - 1.01) * CELL); return mix(grid(calm, u, v), 0, soft(Math.hypot(x - u, z - v) / 700)); };
  const distance = (x, z) => { const u = clamp(x, ax, ax + (gx - 1.01) * CELL), v = clamp(z, az, az + (gz - 1.01) * CELL), more = Math.hypot(x - u, z - v); return more ? Math.max(more + 0.55 * grid(far, u, v), grid(far, u, v)) : grid(far, u, v); };
  return { height, place, distance, beside, course: c, lowest,
    normal(x, z, out, e = 0.6) { const a = height(x - e, z), b = height(x + e, z), f = height(x, z - e), g = height(x, z + e), nx = (a - b) / (2 * e), nz = (f - g) / (2 * e), l = 1 / Math.hypot(nx, 1, nz); out[0] = nx * l; out[1] = l; out[2] = nz * l; return out; } };
}

/* ---------- a course to try things on ---------- */
// About 800 m: a straight, a sweeper, a crest, a hairpin. Only for the lab, and for a page that has no course of its own.
export function testCourse() {
  const P = [[0, 0, 1], [0, 60, 0.4], [2, 118, 0.6], [20, 160, 1.6], [62, 176, 3.2], [104, 160, 5.2], [128, 122, 7.4], [150, 88, 8.2], [184, 74, 6.0], [214, 52, 3.4], [214, 26, 2.6], [192, 14, 2.4], [160, 20, 2.3], [128, 12, 2.2], [112, -22, 2.0], [84, -58, 1.8], [40, -66, 1.6], [8, -42, 1.2]], m = P.length, raw = [], per = 48, cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);
  for (let i = 0; i < m; i++) for (let k = 0; k < per; k++) { const [a, b, c, d] = [-1, 0, 1, 2].map((q) => P[(i + q + m) % m]); raw.push([0, 1, 2].map((q) => cr(a[q], b[q], c[q], d[q], k / per))); }
  const s = [0]; for (let i = 1; i <= raw.length; i++) { const a = raw[i - 1], b = raw[i % raw.length]; s.push(s[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); } const length = s.at(-1), n = Math.round(length), step = length / n, x = new Float64Array(n + 1), z = x.slice(), y = x.slice(), heading = x.slice(), bend = x.slice(), bank = x.slice();
  for (let i = 0, j = 0; i <= n; i++) { const d = Math.min(i * step, length - 1e-9); while (s[j + 1] <= d) j++; const t = (d - s[j]) / (s[j + 1] - s[j]), a = raw[j], b = raw[(j + 1) % raw.length]; x[i] = mix(a[0], b[0], t); z[i] = mix(a[1], b[1], t); y[i] = mix(a[2], b[2], t); }
  const w = (i) => ((i % n) + n) % n; for (let i = 0; i <= n; i++) { const h = Math.atan2(x[w(i + 1)] - x[w(i - 1)], z[w(i + 1)] - z[w(i - 1)]); heading[i] = i ? heading[i - 1] + turn(h - heading[i - 1]) : h; } for (let i = 0; i <= n; i++) bend[i] = turn(heading[w(i + 3)] - heading[w(i - 3)]) / (6 * step); for (let i = 0; i <= n; i++) bank[i] = clamp(bend[i] * 2.2, -0.09, 0.09);
  const half = 4.5, room = [1, -1].map((side) => Float64Array.from({ length: n + 1 }, (_, i) => { let most = 11; for (let k = -9; k <= 9; k++) { const q = bend[w(i + k)] * side; if (q > 1e-6) most = Math.min(most, Math.max(half + 1.8, 1 / q - 4.5)); } return most; })), kerbs = [], line = new Float64Array(n + 1); for (let i = 0; i <= n; i++) { let q = 0; for (let k = -14; k <= 14; k++) q += bend[w(i + k)] / 29; line[i] = clamp(q * 110, -3.4, 3.4); }
  let open = null; for (let i = 0; i <= n; i++) { const side = line[i] > 2.6 ? 1 : line[i] < -2.6 ? -1 : 0; if (open && side !== open.side) { open.to = i * step; if (open.to - open.from > 6) kerbs.push(open); open = null; } if (side && !open) open = { side, from: i * step, to: 0 }; } if (open) { open.to = length; kerbs.push(open); }
  return finish({ kind: 'test', closed: true, n, step, length, x, z, y, heading, bend, bank, half, kerb: 0.9, kerbs, room, line, start: 0, grid: 6, gravel: [] });
}
export const measure = RAD;
