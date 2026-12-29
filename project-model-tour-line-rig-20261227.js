// The line follower tour's rig (2026-12-27): it poses the package assets/studio-motion/line-follower-20270118/ and draws the floor and the
// tape. Lengths are millimetres in the car's frame (line-follower-frame-20261227.js); the floor's frame is the car's at home.
// What is recorded, what is illustrated and what is schematic: tools/line-follower-20261227/README.md.
import { LEAN, MIDDLE, RADIUS, SCALE_TOP, SEGMENTS, SENSORS, SWITCH, TRACK, UNIT as U, WIRE } from './line-follower-frame-20261227.js';
import { CORNER, CORNER_SEEN, COURSE, LOG } from './project-model-tour-line-data-20261227.js';

const clamp01 = (v) => Math.min(1, Math.max(0, v)), mix = (a, b, u) => a + (b - a) * u, smooth = (v) => { const u = clamp01(v); return u * u * (3 - 2 * u); };
const times = ([ax, ay, az, aw], [bx, by, bz, bw]) => [aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz];
const turned = ([x, y, z, w], [a, b, c]) => { const u = 2 * (y * c - z * b), v = 2 * (z * a - x * c), t = 2 * (x * b - y * a); return [a + w * u + y * t - z * v, b + w * v + z * u - x * t, c + w * t + x * v - y * u]; };
const about = ([x, y, z], a) => { const s = Math.sin(a / 2); return [x * s, y * s, z * s, Math.cos(a / 2)]; };
const REST = about([1, 0, 0], -LEAN), HIDDEN = Object.freeze({ position: [0, 0, 0], quaternion: [0, 0, 0, 1], visible: false });

export const BUILT = 99;
// The channels at rest: the finished car on a white page.
export const RESTING = Object.freeze({ first: 0, wing: 1, wingUp: 0, up: 0, scale: 0, reading: 0, // the two cars and the scale
  floor: 0, wide: 0, slide: 0, shift: 0, turn: 0, course: 0, spin: 0, lead: 0, // the floor under it: how much is there, how far it has gone by, where the tape lies; the wheels' own turns, and how far the right one is ahead
  log: -1, corner: 0, lap: 0, lamps: 0, bare: 0, narrow: 0, // the recorded run (ms), the sharp corner (s), the lap (s), the sensors' lights, only the sensor boards, the 4 mm boards
  circuit: 0, lever: 0, build: BUILT, wires: 1 }); // the circuit's clock (s), the switch's lever (0 up and on, 1 down and off), the build's, the jumpers laid

// ---- the recorded run: which sensors see the tape, both wheels' commands, and from them where the tape is drawn and how far the floor goes by ----
export const LOG_LONG = 5000;
const eventAt = (list, ms) => { let a = 0, b = list.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (list[m][0] <= ms) a = m; else b = m - 1; } return list[a]; };
const placeOf = (bits) => { let n = 0, sum = 0; for (let i = 0; i < 14; i++) if (bits >> i & 1) { n++; sum += SENSORS[i][0]; } return n ? sum / n : null; };
const STEP = 20, GAIN = 3.45; // ms between two numbers of a table; mm a second for each count of a wheel's command (the lap's own: course.mjs)
const RUN = (() => {
  const raw = [], way = [0], wheels = [[0, 0]]; let held = 0;
  for (let ms = 0; ms <= LOG_LONG; ms += STEP) { const [, bits, l, r] = eventAt(LOG, ms), at = placeOf(bits); held = at === null ? held * 0.93 : at; raw.push(held); way.push(way.at(-1) + GAIN * (l + r) / 2 * STEP / 1000); wheels.push([wheels.at(-1)[0] + GAIN * l * STEP / 1000, wheels.at(-1)[1] + GAIN * r * STEP / 1000]); }
  let at = raw; for (let k = 0; k < 3; k++) at = at.map((v, i) => (at[Math.max(0, i - 1)] + 2 * v + at[Math.min(at.length - 1, i + 1)]) / 4);
  return { at, way, wheels };
})();
const from = (table, k) => { const i = Math.min(table.length - 1, Math.max(0, Math.floor(k))), j = Math.min(table.length - 1, i + 1), u = clamp01(k - i); return Array.isArray(table[i]) ? table[i].map((v, n) => mix(v, table[j][n], u)) : mix(table[i], table[j], u); };

// ---- the course and the lap: the sensors' middle runs along the tape, the axle comes after it (an illustration; the lap takes the measured 18 s) ----
export const LAP = 18;
const round = (points, times) => { let p = points; for (let k = 0; k < times; k++) p = p.flatMap((a, i) => { const b = p[(i + 1) % p.length]; return [[a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]]; }); return p; };
const dense = (points, step) => { const out = []; for (let i = 0; i < points.length; i++) { const a = points[i], b = points[(i + 1) % points.length], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let k = 0; k < n; k++) out.push([mix(a[0], b[0], k / n), mix(a[1], b[1], k / n)]); } return out; };
const wheelsOf = (poses) => { const out = [[0, 0]]; for (let i = 1; i < poses.length; i++) { const [x0, y0, h0] = poses[i - 1], [x1, y1, h1] = poses[i], h = (h0 + h1) / 2, ds = (x1 - x0) * Math.sin(h) - (y1 - y0) * Math.cos(h), dh = (h1 - h0) * TRACK / 2; out.push([out.at(-1)[0] + ds - dh, out.at(-1)[1] + ds + dh]); } return out; };
const LAPS = 360, lap = (() => {
  const line = dense(round(COURSE, 3), 4), start = line.reduce((best, p, i) => (Math.hypot(p[0], p[1] + 143.5) < Math.hypot(line[best][0], line[best][1] + 143.5) ? i : best), 0), n = line.length, poses = []; let x = 0, y = 0;
  for (let i = 0; i <= n; i++) { const g = i === 0 || i === n ? [0, -143.5] : line[(start + i) % n], d = Math.hypot(g[0] - x, g[1] - y); x = g[0] - (g[0] - x) * 143.5 / d; y = g[1] - (g[1] - y) * 143.5 / d; let h = Math.atan2(g[0] - x, y - g[1]); if (i) h += Math.round((poses.at(-1)[2] - h) / (2 * Math.PI)) * 2 * Math.PI; poses.push([x, y, h]); }
  // (home again: the last stretch closes on the start's own place)
  const end = poses.at(-1), full = Math.round(end[2] / (2 * Math.PI)) * 2 * Math.PI, m = Math.round(n * 0.09);
  for (let i = n - m; i <= n; i++) { const u = smooth((i - n + m) / m); poses[i] = [mix(poses[i][0], poses[i][0] - end[0], u), mix(poses[i][1], poses[i][1] - end[1], u), mix(poses[i][2], poses[i][2] - end[2] + full, u)]; }
  const table = Array.from({ length: LAPS + 1 }, (unused, k) => from(poses, k / LAPS * n));
  return { table, wheels: wheelsOf(table) };
})();
const cornerWheels = wheelsOf(CORNER);
export const CORNER_LONG = (CORNER.length - 1) * STEP / 1000;

// Everything a picture needs of the car's place: on the floor (x, y, heading), its wheels' way, the tape under it, what its sensors see.
export function stateOf(c) {
  let x = 0, y = 0, h = 0, wheels = [c.spin, c.spin + c.lead], shift = c.shift, slide = c.slide, bits = null, command = null, step = 0;
  if (c.lap > 0) { const k = c.lap / LAP * LAPS; [x, y, h] = from(lap.table, k); wheels = from(lap.wheels, k); }
  else if (c.corner > 0) { const k = c.corner * 1000 / STEP, seen = eventAt(CORNER_SEEN, c.corner * 1000); [x, y, h] = from(CORNER, k); wheels = from(cornerWheels, k); [, bits, , , step] = seen; command = [seen[2], seen[3]]; }
  else if (c.log >= 0) { const k = c.log / STEP, seen = eventAt(LOG, c.log); shift = c.shift + from(RUN.at, k); slide += from(RUN.way, k); wheels = from(RUN.wheels, k); bits = seen[1]; command = [seen[2], seen[3]]; }
  if (bits === null) { bits = 0; const s = Math.sin(c.turn), k = Math.cos(c.turn); if (c.floor > 0 && !(c.lap > 0)) for (let i = 0; i < 14; i++) if (Math.abs((sensorX(i, c.narrow) - shift) * k) < 10) bits |= 1 << i; void s; }
  return { x, y, h, wheels, shift, slide, bits, command, step, error: placeOf(bits) };
}
export const sensorX = (i, narrow = 0) => (narrow > 0.5 ? (i < 7 ? 43.5 - 4 * i : -19.5 - 4 * (i - 7)) : SENSORS[i][0]);

// ---- the car, put together ----
// A unit's seconds on the build's clock, and where it comes from; the printed wheels and wing stand there from the start (waits).
export const BUILD = Object.freeze({
  drive: { at: [0.3, 1.1], from: [0, 0, 70] }, drivers: { at: [0.8, 1.5], from: [0, 0, 70] }, arrays: { at: [1.1, 1.8], from: [0, 0, -45] }, caster: { at: [1.4, 2.0], from: [0, 0, -45] },
  battery: { at: [1.7, 2.4], from: [0, 0, 80] }, controller: { at: [2.1, 2.9], from: [0, 0, 80] }, switch: { at: [1.4, 2.1], from: [0, 24, 0] }, breadboard: { at: [2.6, 3.3], from: [0, 0, 70] }, leads: { at: [3.2, 3.9], from: [0, 0, 60] }, plug: { at: [3.4, 4.1], from: [-60, 0, 0] },
  wheel_left: { at: [4.3, 5.1], from: [46, 0, 0], waits: true }, wheel_right: { at: [4.3, 5.1], from: [-46, 0, 0], waits: true }, wing: { at: [5.3, 6.2], from: [0, 24, 44], waits: true },
});
export const WIRED = [3.0, 4.4]; // its jumpers are laid between these seconds
const UNITS = { motor_left: 'drive', motor_right: 'drive', clamps: 'drive', driver_left: 'drivers', driver_right: 'drivers', array_left: 'arrays', array_right: 'arrays', caster: 'caster', battery: 'battery', controller: 'controller', breadboard: 'breadboard', switch: 'switch', battery_leads: 'leads', plug: 'plug', wheel_left: 'wheel_left', wheel_right: 'wheel_right', wing: 'wing' };
export const LOOMS = Object.freeze({ links: [0, 0.3], signals_right: [0.05, 0.6], signals_left: [0.15, 0.7], power_right: [0.3, 0.7], power_left: [0.4, 0.8], drive_right: [0.5, 0.95], drive_left: [0.55, 1] });
export const unitOf = (group) => UNITS[group] || null;
const ONLY = Object.freeze({ first: 'first', scale: 'scale', array4: 'array4' }), LIGHT = new Set(['wing']);
const NOT_FIRST = new Set(['chassis', 'battery', 'battery_leads', 'array_left', 'array_right', 'caster', 'plug', 'switch', 'wing', 'signals_left', 'signals_right', 'power_left', 'power_right', 'drive_left', 'drive_right']); // what the first car does not share with the second

// Car's place to the model's.
function carPlace(s, c, at, q) {
  const p = turned(REST, at), z = about([0, 0, 1], s.h), v = turned(z, p);
  return { position: [(v[0] + s.x) * U, (v[1] + s.y + MIDDLE) * U, (v[2] + RADIUS + c.up) * U], quaternion: times(z, q ? times(REST, q) : REST), visible: true };
}
const model = (x, y, z) => [x * U, (y + MIDDLE) * U, z * U]; // the floor's frame to the model's

// ---- the model's parts that change their shape ----
const lay = (span) => ({
  changed: ({ channels: c }) => clamp01((c.wires - span[0]) / (span[1] - span[0])).toFixed(4),
  write({ channels: c }, position, rest, normal) {
    const g = clamp01((c.wires - span[0]) / (span[1] - span[0])); if (g >= 1) return false;
    const { rings, sides, corners } = WIRE, last = g * (rings - 1), j = Math.floor(last), u = last - j, r = rest.position; normal.set(rest.normal);
    for (let w = 0; w < position.length / 3 / corners; w++) for (let i = 0; i < corners; i++) {
      const own = i < rings * sides, ring = own ? Math.floor(i / sides) : i < rings * sides + sides ? 0 : rings - 1, k = 3 * (w * corners + i);
      if (ring <= last) { position[k] = r[k]; position[k + 1] = r[k + 1]; position[k + 2] = r[k + 2]; continue; }
      const a = 3 * (w * corners + j * sides + i % sides), b = a + 3 * sides; for (let n = 0; n < 3; n++) position[k + n] = mix(r[a + n], r[b + n], u);
    }
    return 'normals';
  },
});
const reshape = {
  ...Object.fromEntries(Object.entries(LOOMS).map(([name, span]) => [name, lay(span)])),
  scale_digits: { changed: ({ channels: c }) => String(Math.round(c.reading)), write({ channels: c }, position, rest) {
    const text = String(Math.round(c.reading)).padStart(3, ' '), n = rest.position.length / 21; position.set(rest.position);
    for (let d = 0; d < 3; d++) for (let b = 0; b < 7; b++) { const lit = text[d] !== ' ' && SEGMENTS[Number(text[d])][b] === '1'; if (!lit) { const at = (d * 7 + b) * n; for (let i = 0; i < n; i += 3) for (let k = 0; k < 3; k++) position[at + i + k] = rest.position[at + k]; } }
    return true;
  } },
};

// ---- the floor and the tape on it ----
const linear = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)), GREY = linear('#a6abb0'), SEAM = linear('#aeb2b6'), WIDE = 2.6 / 2;
const RINGS = 12, SPOKES = 56, BOUNDS = COURSE.reduce((b, [x, y]) => [Math.min(b[0], x), Math.max(b[1], x), Math.min(b[2], y), Math.max(b[3], y)], [Infinity, -Infinity, Infinity, -Infinity]);
const patch = (c) => ({ x: mix(0, (BOUNDS[0] + BOUNDS[1]) / 2, c.wide), y: mix(-MIDDLE, (BOUNDS[2] + BOUNDS[3]) / 2, c.wide), a: mix(180, (BOUNDS[1] - BOUNDS[0]) * 0.71, c.wide), b: mix(225, (BOUNDS[3] - BOUNDS[2]) * 0.71, c.wide) });
const shade = (p, x, y) => 1 - smooth((Math.hypot((x - p.x) / p.a, (y - p.y) / p.b) - 0.7) / 0.3);
const LINES = 20, CUTS = 16, strip = (n) => () => { const out = new Uint32Array(n * 6); for (let i = 0; i < n; i++) out.set([2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 2, 2 * i + 1, 2 * i + 3], 6 * i); return out; };
const WAY = dense(COURSE, 18), OPEN = WAY.length;
const floorKey = ({ channels: c, state: s }) => (c.floor > 0 ? [c.floor, c.wide, c.wide > 0.999 ? 0 : s.slide].join() : '');
const flat = { basic: true, toneMapped: false }, wash = { ...flat, color: '#ffffff', vertexColors: true, multiply: true, transparent: true, side: 'double' };
const procedural = [
  { name: 'floor', group: 'floor', vertices: 1 + RINGS * SPOKES, colors: () => new Float32Array(3 * (1 + RINGS * SPOKES)).fill(1), colorsMove: true, material: wash, shadow: false, cast: false, receive: false, renderOrder: 1,
    index: () => { const out = []; for (let j = 0; j < SPOKES; j++) { const n = (j + 1) % SPOKES; out.push(0, 1 + j, 1 + n); for (let i = 0; i + 1 < RINGS; i++) { const a = 1 + i * SPOKES; out.push(a + j, a + SPOKES + j, a + n, a + n, a + SPOKES + j, a + SPOKES + n); } } return Uint32Array.from(out); },
    changed: floorKey, positions({ channels: c }, out, { color }) { const p = patch(c), at = (k, r, a) => { const x = p.x + p.a * r * Math.cos(a), y = p.y + p.b * r * Math.sin(a), f = c.floor * (1 - smooth((r - 0.6) / 0.4)); out.set(model(x, y, 0), 3 * k); for (let n = 0; n < 3; n++) color.array[3 * k + n] = mix(1, GREY[n], f); }; at(0, 0, 0); for (let i = 0; i < RINGS; i++) for (let j = 0; j < SPOKES; j++) at(1 + i * SPOKES + j, 0.5 + 0.5 * (i + 1) / RINGS - (i ? 0 : 0.04), j / SPOKES * 2 * Math.PI); } },
  { name: 'seams', group: 'floor', vertices: LINES * (CUTS + 1) * 2, colors: () => new Float32Array(3 * LINES * (CUTS + 1) * 2).fill(1), colorsMove: true, material: wash, shadow: false, cast: false, receive: false, renderOrder: 2,
    index: () => Uint32Array.from(Array.from({ length: LINES }, (unused, l) => Array.from(strip(CUTS)(), (v) => v + l * (CUTS + 1) * 2)).flat()),
    changed: floorKey, positions({ channels: c, state: s }, out, { color }) {
      const p = patch(c), gap = 300, half = LINES / 2;
      for (let l = 0; l < LINES; l++) { const across = l < half, base = across ? Math.ceil((p.y - p.b - s.slide) / gap) * gap + s.slide + (l) * gap : Math.ceil((p.x - p.a - 110) / gap) * gap + 110 + (l - half) * gap;
        for (let i = 0; i <= CUTS; i++) for (const side of [0, 1]) { const u = 2 * i / CUTS - 1, x = across ? p.x + p.a * u : base + WIDE * (2 * side - 1), y = across ? base + WIDE * (2 * side - 1) : p.y + p.b * u, k = l * (CUTS + 1) * 2 + 2 * i + side, inside = Math.abs(across ? (base - p.y) / p.b : (base - p.x) / p.a) < 1, f = inside ? c.floor * shade(p, x, y) : 0; out.set(model(x, y, inside ? 0.1 : -1), 3 * k); for (let n = 0; n < 3; n++) color.array[3 * k + n] = mix(1, SEAM[n], f); } }
    } },
  { name: 'tape', group: 'floor', vertices: 4, index: () => Uint32Array.from([0, 1, 2, 2, 1, 3]), material: { ...flat, color: '#ffffff', side: 'double' }, shadow: false, cast: false, receive: false,
    changed: ({ channels: c, state: s }) => [s.shift, c.turn, c.course].join(), positions({ channels: c, state: s }, out) { const k = Math.cos(c.turn), n = Math.sin(c.turn), at = (i, side, far) => { const x = side * 10, y = far; out.set(model(s.shift + x * k - y * n, -143.5 + x * n + y * k, 0.8), 3 * i); }; const tail = mix(420, 83.5, clamp01(c.course * 12)); at(0, -1, -300); at(1, 1, -300); at(2, -1, tail); at(3, 1, tail); } },
  { name: 'tape_course', group: 'floor', vertices: 2 * (OPEN + 1), index: strip(OPEN), material: { ...flat, color: '#ffffff', side: 'double' }, shadow: false, cast: false, receive: false,
    changed: ({ channels: c }) => String(c.course), positions({ channels: c }, out) {
      for (let i = 0; i <= OPEN; i++) { const k = (i - 0.15 * OPEN) * c.course + OPEN, a = Math.floor(k), u = k - a, p = WAY[a % OPEN], q = WAY[(a + 1) % OPEN], b = WAY[(a - 1) % OPEN], x = mix(p[0], q[0], u), y = mix(p[1], q[1], u); let dx = q[0] - b[0], dy = q[1] - b[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l; const straight = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, wide = 10 / Math.max(0.55, Math.abs((dx * (q[0] - p[0]) + dy * (q[1] - p[1])) / straight)); out.set(model(x - dy * wide, y + dx * wide, 0.8), 6 * i); out.set(model(x + dy * wide, y - dx * wide, 0.8), 6 * i + 3); }
    } },
];

export const RIG = Object.freeze({
  channels: Object.freeze(Object.keys(RESTING)), reshape: Object.freeze(reshape), placed: true, deferParts: true, precompile: true,
  prepare(manifest) {
    if (manifest.project !== 'lineFollower' || !manifest.nodes.some(({ name }) => name === 'wing_blade')) throw new Error('Line follower tour: not the model of 2026-12-27.');
    return { parts: new Map(manifest.nodes.map(({ name, group, transform }) => [name, { group, at: group.startsWith('wheel_') ? [Math.sign(transform.position[0]) * 64.5, 0, 0] : name === 'wing_blade' ? [0, 43.4, 19.5] : name === 'switch_lever' ? SWITCH.pivot : [0, 0, 0] }])), groups: {} };
  },
  pose(state, { channels = {} } = {}) { const c = { ...RESTING, ...channels }; return { channels: c, state: stateOf(c), key: Object.values(c).join() }; },
  transform(state, pose, part) {
    const { channels: c, state: s } = pose, own = state.parts.get(part.name);
    if (!own) {
      return c.floor > 0 && (part.name !== 'tape' || c.course < 0.999) && (part.name !== 'tape_course' || c.course > 0) ? { position: [0, 0, 0], quaternion: [0, 0, 0, 1], visible: true } : HIDDEN;
    }
    const { group, at } = own, only = ONLY[group];
    if (only === 'scale') return c.scale > 0 ? { position: [0, 0, 0], quaternion: [0, 0, 0, 1], visible: true } : HIDDEN;
    if (only === 'array4') return c.narrow > 0.5 ? carPlace(s, c, at) : HIDDEN;
    if (c.bare > 0.5) return !(c.narrow > 0.5) && (group === 'array_left' || group === 'array_right') ? carPlace(s, c, at) : HIDDEN;
    if (only === 'first') return c.first > 0.5 ? carPlace(s, c, at) : HIDDEN;
    if (c.first > 0.5) {
      if (NOT_FIRST.has(group)) return HIDDEN;
      // (the shared parts, where the first car has them: the controller lengthwise on its upper deck, the drivers on edge under it)
      if (group === 'controller') { const q = about([0, 0, 1], -Math.PI / 2); return carPlace(s, c, [1 + 68.55, -31.45 - 1.8, 21.95], q); }
      if (group === 'driver_left' || group === 'driver_right') { const right = group === 'driver_right', q = about([0, 1, 0], right ? -Math.PI / 2 : Math.PI / 2), middle = [right ? -32.6 : 32.7, -111.6, -5.2], r = turned(q, middle), to = [right ? -17 : 16, right ? -91 : -95, 8.8]; return carPlace(s, c, to.map((v, k) => v - r[k]), q); }
      if (group === 'breadboard') return carPlace(s, c, at);
    }
    if (part.name.startsWith('tie_') && c.wires < 0.6) return HIDDEN;
    let place = at;
    if (LIGHT.has(group)) { if (!(c.wing > 0.5)) return HIDDEN; place = [at[0], at[1] + Math.min(0.3, c.wingUp), at[2] + c.wingUp]; }
    const unit = BUILD[UNITS[group]];
    if (c.build < BUILT && unit) { const u = clamp01((c.build - unit.at[0]) / (unit.at[1] - unit.at[0])), k = (1 - u) ** 3; if (u <= 0 && !unit.waits) return HIDDEN; place = place.map((v, i) => v + unit.from[i] * k); }
    if (part.name === 'switch_nut' && c.build < BUILD.switch.at[1]) return HIDDEN; // (it goes on in front of the arch, once the switch sits in its hole)
    if (part.name === 'switch_lever' && c.lever > 0) return carPlace(s, c, place, about([1, 0, 0], 2 * SWITCH.tilt * c.lever));
    const wheel = group === 'wheel_left' ? s.wheels[0] : group === 'wheel_right' ? s.wheels[1] : null;
    return carPlace(s, c, place, wheel === null ? null : about([1, 0, 0], wheel / RADIUS));
  },
  carry(state, pose, group, point, name) {
    const own = state.parts.get(name), next = own && RIG.transform(state, pose, { name }); if (!next || next.visible === false) return point;
    const home = carPlace({ x: 0, y: 0, h: 0 }, { up: 0 }, own.at), inv = [-home.quaternion[0], -home.quaternion[1], -home.quaternion[2], home.quaternion[3]], local = turned(inv, point.map((v, k) => v - home.position[k]));
    return turned(next.quaternion, local).map((v, k) => v + next.position[k]);
  },
  points: Object.freeze({
    ...Object.fromEntries(Array.from({ length: 14 }, (unused, i) => [`sensor${i}`, (state, { channels: c, state: s }) => carPlace(s, c, [sensorX(i, c.narrow), SENSORS[i][1], SENSORS[i][2]]).position])),
    seen: (state, { channels: c, state: s }) => carPlace(s, c, [s.error ?? 0, SENSORS[0][1], SENSORS[0][2]]).position, ahead: (state, { channels: c, state: s }) => carPlace(s, c, [0, -190, SENSORS[0][2]]).position,
    left: (state, { channels: c, state: s }) => carPlace(s, c, [86, 0, 0]).position, right: (state, { channels: c, state: s }) => carPlace(s, c, [-86, 0, 0]).position,
    left_back: (state, { channels: c, state: s }) => carPlace(s, c, [73, 0, 0]).position, right_back: (state, { channels: c, state: s }) => carPlace(s, c, [-73, 0, 0]).position,
    board: () => model(-62, -142, 152), board_end: () => model(62, 22, 152),
    wing: (state, { channels: c, state: s }) => carPlace(s, c, [44, 52, 30 + c.wingUp]).position,
  }),
  procedural: Object.freeze(procedural),
});

// ---- the circuit: the way of each connection, in the car's frame. Where a wire of the model runs, along it (tools/line-follower-20261227/parts.mjs); what
// connects to what is the report's wiring diagram, the way between two ends that no photograph shows is drawn (README) ----
const smoothWay = (points, n = 9) => points.slice(1).flatMap((q, i) => { const p = points[i], o = points[i - 1] || p, r = points[i + 2] || q; return Array.from({ length: n }, (unused, k) => { const u = (k + 1) / n, v = u * u, w = v * u; return p.map((b, d) => 0.5 * (2 * b + (q[d] - o[d]) * u + (2 * o[d] - 5 * b + 4 * q[d] - r[d]) * v + (3 * b - o[d] - 3 * q[d] + r[d]) * w)); }); }).reduce((all, one) => [...all, one], [points[0]]);
const both = (make) => [1, -1].map((sign) => smoothWay(make(sign)));
export const CIRCUIT = Object.freeze({
  supply: [smoothWay([[36, -27.5, 6], [53, -40, 11], [54, -58, 17.5], [44, -68, 21.5], [40, -80, 19], [45, -93, 15], [38, -98, 5], [28, -97, 0.5], [17, -97.5, 0], [7, -98.4, -1], [-0.5, -98.6, -2.2]])],
  switched: [smoothWay(SWITCH.lead)],
  feeds: [...both((s) => [[9.3, -150.4, 3], [s * 13, -149, 4], [s * 13, -147, 9], [s * 17, -134, 15], [s * 22, -124.5, 5], [s * 22, -122, -4.2]]), smoothWay([[9.3, -150.4, 3], [-14, -151, 5], [-37, -150, 4], [-60, -128, 6], [-84, -112, 3], [-92, -100, 4], [-90, -88, 6], [-77, -87, 7.2], [-53, -87, 7.2]])],
  logic: [...both((s) => [[-12, -92.6, 10], [-11, -100, 20], [s * 8 - 4, -118, 19], [s * 30, -131, 14], [s * 41, -125, 5], [s * 41, -121, -4]]), ...both((s) => [[-12, -92.6, 10], [-11, -100, 20], [s * 14 - 4, -122, 21], [s * 48, -140, 10], [s * 56, -142, -6]])],
  inputs: Array.from({ length: 14 }, (unused, i) => { const x = SENSORS[i][0], s = Math.sign(x), k = Math.round((Math.abs(x) - 19.5) / 8), from = s * (31 + 3.2 * k), to = s > 0 ? 40 - 2.54 * (6 - k) : -26 + 2.54 * (6 - k), knot = [s * 47 + 1.5 * Math.cos(2.4 * k), -119 + 0.8 * Math.sin(2.4 * k), 13 + 1.5 * Math.sin(2.4 * k)];
    return smoothWay([SENSORS[i], [from, -132.6, -9.4], [from * 0.6 + knot[0] * 0.4 + s * 5, -127, 7 + 0.4 * k], knot, [to * 0.6 + knot[0] * 0.4, -104, 21 - 0.3 * k], [to, -94.6, 18], [to, -92.6, 9]], 6); }),
  commands: [1, -1].flatMap((s) => [0, 1].map((k) => smoothWay([[-6 + s * 4 + 2.54 * k, -44.4, 10], [-6 + s * 5 + 2.54 * k, -49, 20], [s * 14 + 3 * k, -74, 22], [s * 31 + 3 * k, -99, 18], [s * 33 + 3 * k, -110, 4], [s * 33 + 3 * k, -114, -3]]))), // left's pair, right's pair
  drives: both((s) => [[s * 41, -101, -3], [s * 52, -92, 2], [s * 56, -66, 6], [s * 50, -36, 7], [s * 36, -12, 7], [s * 30, -2, 5]]),
});
export const carPoint = ({ channels: c, state: s }, at) => carPlace(s, c, at).position;
export const homeAt = (x, y, z) => carPlace({ x: 0, y: 0, h: 0 }, { up: 0 }, [x, y, z]).position; // a point of the car at home, in the model
export const floorAt = model, SCALE = SCALE_TOP;
export default RIG;
