// What the jacket's tour builds for itself (jacket-20261224): the lines the water and the air follow, the earlier layout's few own
// pieces, a plain PC liquid cooler, a CNC mill's spindle head with its vise and the block being cut, the O-ring on its way into the
// groove with a cut-away of one edge, a plain infrared thermometer. The module itself is the page's model; numbers that belong to it are
// copied here from tools/jacket-model-20261223/parts.mjs (tools/room-tests/model-tour-jacket.test.mjs holds the two together).
// What is recorded and what is only drawn so that a step can be seen: tools/model-tour/README.md, "The cooling module's tour".
// No three.js here: every part is plain arrays, made from millimetres in the CAD's axes (X right, Y up, Z out of the board).
import { Part, mesh, FLAT, FRONT, SIDE, frame, at, add, sub, mul, dot, cross, unit, length, circle, rect, rounded, route } from './project-model-tour-solids-20261224.js';

// Model units a millimetre, and a CAD point or move in the model's axes (x right, y into the board, z up).
export const U = 0.008;
export const place = ([X, Y, Z]) => [(X + 15) * U, (73 - Z) * U, (Y + 140) * U + 0.03];
export const shift = ([X, Y, Z]) => [X * U, -Z * U, Y * U];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, u) => a + (b - a) * u, TAU = 2 * Math.PI;
export const ease = (u) => { u = clamp(u); return u * u * u * (u * (6 * u - 15) + 10); };

// ---- numbers of the module (the model's own) ----
export const BLOCK = Object.freeze({ x: [-120, 0], z: [11.825, 131.825], base: [88.9, 98.9], cover: [98.9, 108.9], floor: 4, grooveDepth: 1.9, grooveWidth: 3.2, grooveSquare: 102, grooveCorner: 8 });
export const DRAWING = Object.freeze({ ports: [[60, 20], [60, 100]], headers: { x: [15, 105], y: [[15, 25], [95, 105]] }, channels: { count: 16, first: 18.75, pitch: 5.5, width: 3, depth: 6 },
  coverHoles: [[32, 4], [60, 4], [88, 4], [116, 32], [116, 60], [116, 88], [88, 116], [60, 116], [32, 116], [4, 88], [4, 60], [4, 32]], corners: [[6, 6], [114, 6], [114, 114], [6, 114]] });
const THREAD = { inner: 5.72, outer: 6.58, pitch: 1.337 };
export const LAYOUT = Object.freeze({ radiator: 65, pump: 70, board: 60, width: { compact: 310, earlier: 371 } }); // how much further right the earlier layout had them, mm
export const HOSE = Object.freeze({ outside: 6, bore: 4, bend: { radiatorToPump: 35, pumpToBlock: 25, blockToRadiator: 25 }, overBarb: 15 });
export function hoseCorners(earlier = false) {
  const r = earlier ? LAYOUT.radiator : 0, p = earlier ? LAYOUT.pump : 0, top = earlier ? [80.5, 97, 105] : [30.53, 80.76, 39.56];
  return {
    radiatorToPump: [[76 + r, 146.5, 101.825], [10 + p, 146.5, 101.825], [10 + p, 146.5, 43.825]],
    pumpToBlock: [[-9.7 + p, 146.5, 33.825], [-50 + p, 146.5, 33.825], [-50 + p, 184, 71.825], [-100, 184, 71.825], [-100, 122.9, 71.825]],
    blockToRadiator: [[-20, 122.9, 71.825], [-20, 168, 71.825], [top[0], 168, top[1]], [top[2], 146.5, 41.825], [76 + r, 146.5, 41.825]],
  };
}
export const HOSES = Object.freeze(['radiatorToPump', 'pumpToBlock', 'blockToRadiator']);
export const hosePath = (key, earlier = false) => route(hoseCorners(earlier)[key], earlier ? 25 : HOSE.bend[key], 7.5);
const zOf = (dx) => BLOCK.z[0] + dx, xOf = (dy) => BLOCK.x[0] + dy; // the shop drawing's coordinates in the CAD's
const block = ([dx, dy]) => [zOf(dx), xOf(dy)];
const MID_Z = zOf(60);
export const AIR = route([[-30, -24, MID_Z], [-30, 25, MID_Z], [8.5, 25, MID_Z], [8.5, 64, MID_Z], [-60, 64, MID_Z], [-236, 62, MID_Z]], 11, 9);

// ---- parts of the rig ----
// Every part of the tour's own with what places it: at(pose) gives its transform, or null while it is away.
export const AWAY = Object.freeze({ position: [0, 0, 0], quaternion: [0, 0, 0, 1], visible: false });
const HERE = Object.freeze({ position: [0, 0, 0], quaternion: [0, 0, 0, 1], visible: true });
export const PARTS = [], PLACE = new Map();
const own = (spec, where) => { if (PLACE.has(spec.name)) throw new Error(`Jacket kit: two parts called ${spec.name}.`); PARTS.push(spec); PLACE.set(spec.name, where); return spec; };
const once = (make) => { let made = null; return () => (made ||= make()); };
// A solid of several slots as one rig part a slot, `name` for the first and `name: slot` for the others.
function solid(name, slots, make, where, more = {}) {
  const part = once(make);
  Object.entries(slots).forEach(([slot, material], k) => own({ name: k ? `${name}: ${slot}` : name, group: name, material, build: () => mesh(part(), slot, place), ...more }, where));
}
const LIKE = { milled: { like: 'Waterblock cover' }, edge: { like: 'Waterblock cover: cut edges' }, floor: { like: 'Waterblock base' }, groove: { like: 'Waterblock base: groove' }, rubber: { like: 'O-ring' } };
const steel = (color, metalness = 0.75, roughness = 0.42) => ({ color, metalness, roughness }), paint = (color, roughness = 0.5) => ({ color, metalness: 0, roughness });

// ---- lines that run along a path ----
// A path as a function of the distance along it: the place and two directions across it that do not twist.
export function along(path) {
  const run = [0], T = path.map((p, i) => unit(sub(path[Math.min(path.length - 1, i + 1)], path[Math.max(0, i - 1)])));
  for (let i = 1; i < path.length; i++) run.push(run[i - 1] + length(sub(path[i], path[i - 1])));
  const N = []; let side = unit(cross(T[0], Math.abs(T[0][1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
  for (const t of T) { side = unit(sub(side, mul(t, dot(side, t)))); N.push(side); }
  const total = run.at(-1); let k = 0;
  return { length: total, path, sample(s) {
    s = clamp(s, 0, total); while (k > 0 && run[k] > s) k -= 1; while (k < path.length - 2 && run[k + 1] < s) k += 1;
    const u = (s - run[k]) / Math.max(1e-9, run[k + 1] - run[k]), blend = (A) => [0, 1, 2].map((c) => mix(A[k][c], A[k + 1][c], u)), t = unit(blend(T)), n = blend(N), across = unit(sub(n, mul(t, dot(n, t))));
    return { p: blend(path), t, n: across, b: cross(t, across) };
  } };
}
// Round bars along paths, each showing only a window of its path: items: { path, radius, rings, window(pose) -> [from, to, size] (mm; size
// scales its thickness) or null }. taper: how many of its own radii an end takes to close.
export function bars(name, { items, sides = 8, material, key, shown, where = null, ...more }) {
  const lines = items.map((item) => ({ ...item, line: along(item.path) })), rows = lines.map((item) => item.rings || Math.max(6, Math.ceil(item.line.length / 4)));
  const starts = []; let vertices = 0; for (const n of rows) { starts.push(vertices); vertices += (n + 1) * sides; }
  const index = () => { const out = []; rows.forEach((n, j) => { for (let i = 0; i < n; i++) for (let k = 0; k < sides; k++) { const a = starts[j] + i * sides + k, b = starts[j] + i * sides + (k + 1) % sides; out.push(a, b, a + sides, b, b + sides, a + sides); } }); return Uint32Array.from(out); };
  const positions = (pose, out) => {
    lines.forEach((item, j) => {
      const window = item.window(pose), n = rows[j]; let o = 3 * starts[j];
      const [from, to, size = 1] = window && window[1] > window[0] ? [Math.max(0, window[0]), Math.min(item.line.length, window[1]), window[2]] : [0, 0, 0];
      const r = item.radius * size, end = Math.min((to - from) / 2, (item.taper ?? 0.8) * r), body = n - 4;
      for (let i = 0; i <= n; i++) {
        // (two rings close each end: a rounded tip whatever the window's length)
        const [s, w] = i === 0 ? [from, 0.02] : i === 1 ? [from + 0.3 * end, 0.72] : i === n ? [to, 0.02] : i === n - 1 ? [to - 0.3 * end, 0.72] : [mix(from + end, to - end, (i - 2) / body), 1];
        const { p, n: a, b } = item.line.sample(s);
        for (let k = 0; k < sides; k++) { const g = k / sides * TAU, c = Math.cos(g) * r * w, d = Math.sin(g) * r * w, q = place([p[0] + a[0] * c + b[0] * d, p[1] + a[1] * c + b[1] * d, p[2] + a[2] * c + b[2] * d]); out[o++] = q[0]; out[o++] = q[1]; out[o++] = q[2]; }
      }
    });
    return out;
  };
  own({ name, material, vertices, index, positions, changed: key, ...more }, (pose) => (shown(pose) ? where ? where(pose) : HERE : null));
  return { lines, length: (j) => lines[j].line.length };
}

// The water: one line from the radiator's outlet round to its inlet. `water` is how far its front has run, `waterTail` its end, millimetres from
// the start; inside the block it spreads along the first header, takes the sixteen channels together and gathers in the second header. In the
// hoses it lies round the model's own pale water (3.9 mm thick), within the clear wall.
const LINES = Object.fromEntries(HOSES.map((key) => [key, along(hosePath(key)).length]));
const PORT = 27, HEAD = 45, LANE = 80, Y_WATER = 95.9;
export const WATER = (() => { const out = {}; let s = 0; for (const [key, long] of [['radiatorToPump', LINES.radiatorToPump], ['pumpToBlock', LINES.pumpToBlock], ['portIn', PORT], ['headIn', HEAD], ['lanes', LANE], ['headOut', HEAD], ['portOut', PORT], ['blockToRadiator', LINES.blockToRadiator]]) { out[key] = [s, s + long]; s += long; } out.end = s; return Object.freeze(out); })();
const WATER_LOOK = { color: '#6490ab', metalness: 0, roughness: 0.4 };
const span = (key) => WATER[key][1] - WATER[key][0], ran = (pose, key) => clamp(pose.channels.water - WATER[key][0], 0, span(key)), left = (pose, key) => clamp(pose.channels.waterTail - WATER[key][0], 0, span(key));
// (inside the block a stretch thins away as the end passes it)
const thins = (pose, key) => 1 - ease(left(pose, key) / span(key)), some = (pose, ...keys) => keys.some((key) => ran(pose, key) > 0.01 && left(pose, key) < span(key) - 0.01);
const waterKey = (pose) => `${pose.channels.water.toFixed(2)},${pose.channels.waterTail.toFixed(2)}`;
const carried = (group) => (pose) => ({ position: pose.offset(group), quaternion: [0, 0, 0, 1], visible: true });
// (`pale` 0 to 1: the whole line goes over into the model's own pale water, which lies inside it)
const paling = (group) => (pose) => ({ ...carried(group)(pose), ...(pose.channels.pale > 0 ? { opacity: 1 - pose.channels.pale } : {}) }), dark = (pose) => pose.module && pose.channels.pale < 0.999;
for (const [key, name] of [['radiatorToPump', 'Water line, radiator to pump'], ['pumpToBlock', 'Water line, pump to waterblock'], ['blockToRadiator', 'Water line, waterblock to radiator']])
  bars(name, { items: [{ path: hosePath(key), radius: 4.35, window: (pose) => [left(pose, key), ran(pose, key), 1] }], sides: 14, material: WATER_LOOK, key: waterKey, where: paling('loop'), shown: (pose) => dark(pose) && some(pose, key), cast: false });
bars('Water line, inside the waterblock', { sides: 7, material: WATER_LOOK, key: waterKey, cast: false, where: paling('base'), shown: (pose) => dark(pose) && some(pose, 'portIn', 'headIn', 'lanes', 'headOut', 'portOut'), items: [
  { path: [[-100, 122.9, MID_Z], [-100, 109, MID_Z], [-100, Y_WATER, MID_Z]], radius: 2.4, window: (pose) => [0, ran(pose, 'portIn'), thins(pose, 'portIn')] },
  { path: [[-100, Y_WATER, zOf(15)], [-100, Y_WATER, zOf(60)], [-100, Y_WATER, zOf(105)]], radius: 1.9, window: (pose) => [HEAD - ran(pose, 'headIn'), HEAD + ran(pose, 'headIn'), thins(pose, 'headIn')] },
  ...Array.from({ length: DRAWING.channels.count }, (unused, i) => { const z = zOf(DRAWING.channels.first + i * DRAWING.channels.pitch); return { path: [[-100, Y_WATER, z], [-60, Y_WATER, z], [-20, Y_WATER, z]], radius: 1.15, rings: 8, window: (pose) => [0, ran(pose, 'lanes'), thins(pose, 'lanes')] }; }),
  { path: [[-20, Y_WATER, zOf(15)], [-20, Y_WATER, zOf(60)], [-20, Y_WATER, zOf(105)]], radius: 1.9, window: (pose) => { const f = ran(pose, 'headOut'); return f > 0 ? [0, 2 * HEAD, clamp(f / 8) * thins(pose, 'headOut')] : null; } },
  { path: [[-20, Y_WATER, MID_Z], [-20, 109, MID_Z], [-20, 122.9, MID_Z]], radius: 2.4, window: (pose) => [0, ran(pose, 'portOut'), thins(pose, 'portOut')] },
] });

// Streaks of a stream: short lines that travel along paths, evenly spread, `run` millimetres on. They only show which way it goes.
function streaks(name, { paths, every, long, radius, material, run, size, sides = 6, where = null }) {
  const items = paths.flatMap(({ path, phase = 0 }) => {
    const L = along(path).length + long, count = Math.max(1, Math.round(L / every));
    return Array.from({ length: count }, (unused, j) => ({ path, radius, rings: 16, taper: 7, window: (pose) => { const head = (((run(pose) + (j / count + phase) * L) % L) + L) % L; return [head - long, head, size(pose)]; } }));
  });
  bars(name, { items, sides, material, where, key: (pose) => `${run(pose).toFixed(2)},${size(pose).toFixed(4)}`, shown: (pose) => pose.module && size(pose) > 0.001, shadow: false });
}
const AIR_LOOK = { color: '#7d8c97', metalness: 0, roughness: 0.7 };
const aside = (path, dy, dz) => path.map(([x, y, z]) => [x, y + dy, z + dz]);
// The cold air, up from the fan, along the gaps between the fins (they stand 9.7 mm apart) and out through the round outlet.
streaks('Air, cold side', { material: AIR_LOOK, every: 74, long: 44, radius: 1.05, run: (pose) => pose.channels.air, size: (pose) => pose.channels.airSize,
  paths: [-38.7, -29, -19.3, -9.7, 0, 9.7, 19.3, 29, 38.7].map((dz, k) => { const dy = [-5, 3, -9, 6, -2, 8, -7, 4, -3][k]; return { path: aside(AIR, 0, dz + 0.6).map(([x, y, z]) => (y > 50 ? [x, y + dy * clamp((8.5 - x) / 30), z] : [x + 0.8 * dy, y, z])), phase: (k * 0.381) % 1 }; }) });
// In the earlier layout the fan stood beside the fins and blew straight through them. Its streaks run on a little further beyond the outlet
// than the final layout's (80 mm, 66), and faster: that fan gave the air more speed.
streaks('Air, earlier layout', { material: AIR_LOOK, every: 74, long: 50, radius: 1.05, run: (pose) => pose.channels.air, size: (pose) => pose.channels.airBefore,
  paths: [-38.7, -29, -19.3, -9.7, 0, 9.7, 19.3, 29, 38.7].map((dz, k) => { const y = 64 + [-8, 5, -3, 9, 0, -10, 7, -5, 3][k], z = MID_Z + dz + 0.6; return { path: [[82, y, z], [30, y, z], [-40, y, z], [-110, y, z], [-250, y, z]], phase: (k * 0.381) % 1 }; }) });
// The radiator's own air, from the board's side through the fans and the fins to the right.
streaks('Air, radiator', { material: AIR_LOOK, every: 120, long: 46, radius: 1.25, run: (pose) => pose.channels.air, size: (pose) => pose.channels.hotSize,
  paths: [77, -43].flatMap((y, f) => [[-34, 30], [30, 34], [36, -28], [-28, -36], [2, 4]].map(([dy, dz], k) => ({ path: [[46, y + dy, MID_Z + dz], [92, y + dy, MID_Z + dz], [150, y + dy, MID_Z + dz], [214, y + dy, MID_Z + dz]], phase: (k * 0.381 + 0.5 * f) % 1 }))) });
// Water on the move in the filled loop: paler lengths that drift along inside the line.
for (const [key, name] of [['radiatorToPump', 'Water drift, radiator to pump'], ['pumpToBlock', 'Water drift, pump to waterblock'], ['blockToRadiator', 'Water drift, waterblock to radiator']])
  streaks(name, { material: { color: '#8fb1c4', metalness: 0, roughness: 0.45 }, every: 58, long: 26, radius: 4.6, sides: 14, run: (pose) => pose.channels.drift, size: (pose) => pose.channels.driftSize, paths: [{ path: hosePath(key), phase: 0.2 }], where: carried('loop') });

// ---- one Peltier module, open ----
// The module's own size, place and leads (tools/jacket-model-20261223/parts.mjs), its inside as in a TEC1-12706: 127 pairs, 254 blocks on 16 by 16
// places, the two free ones where the leads come in. The current goes down each n-type block and up each p-type one, so the lower plate takes
// up heat (it lies on the finned heatsink) and the upper one gives it off (to the waterblock). Millimetres from the module's middle: x right, z front.
export const PELTIER = (() => {
  const n = 16, pitch = 2.4, spot = ([i, j]) => [(i - 7.5) * pitch, (7.5 - j) * pitch], cells = [];
  for (let i = 6; i >= 0; i--) cells.push([i, 0]);
  for (let i = 0; i < n; i++) for (let j = 1; j < n; j++) cells.push([i, i % 2 ? n - j : j]);
  for (let i = n - 1; i > 8; i--) cells.push([i, 0]);
  return Object.freeze({ number: 3, at: [-81, 92.825], half: 20, y: [85.04, 85.89, 86.19, 87.71, 88.01, 88.86], cells: cells.map(spot), tabs: [[7, 0], [8, 0]].map(spot), block: 1.4 });
})();
function openModule() {
  const p = new Part(), [cx, cz] = PELTIER.at, [y0, y1, y2, y3, y4, y5] = PELTIER.y, { cells, tabs, half, block: b } = PELTIER, e = b / 2, r = e + 0.2;
  const slab = (slot, [xa, za], [xb, zb], o, lo, hi, more) => p.plate(slot, FLAT, rect(cz + Math.min(za, zb) - o, cx + Math.min(xa, xb) - o, cz + Math.max(za, zb) + o, cx + Math.max(xa, xb) + o), [], lo, hi, more);
  slab('cold plate', [0, 0], [0, 0], half, y0, y1, { breakTop: 0.12, breakBottom: 0.12 }); slab('hot plate', [0, 0], [0, 0], half, y4, y5, { breakTop: 0.12, breakBottom: 0.12 });
  slab('cold tint', [0, 0], [0, 0], half + 0.03, y0 - 0.03, y1 + 0.03); slab('hot tint', [0, 0], [0, 0], half + 0.03, y4 - 0.03, y5 + 0.03);
  cells.forEach((c, k) => slab(k % 2 ? 'p-type' : 'n-type', c, c, e, y2, y3));
  for (let k = 0; k + 1 < cells.length; k++) slab('copper', cells[k], cells[k + 1], r, ...(k % 2 ? [y3, y4] : [y1, y2]));
  slab('copper', tabs[0], cells[0], r, y3, y4); slab('copper', cells.at(-1), tabs[1], r, y3, y4);
  [['red wire', -1], ['black wire', 1]].forEach(([slot, side]) => p.bar(slot, wireIn(side), 0.55, { sides: 8 }));
  return p;
}
// From the end of the package's lead round to the copper at the free place.
const wireIn = (side) => [[3, 86.95, 19.6], [2.7, 87, 19.4], [2, 87.1, 19.3], [1.4, 87.15, 18.9], [1.2, 87.16, 17.9]].map(([x, y, z]) => [PELTIER.at[0] + side * x, y, PELTIER.at[1] + z]);
const leadOut = (side) => [0, 0.6, 1.9, 3.1, 3.2, 2.2].map((d, i) => { const t = i / 5; return [PELTIER.at[0] + side * (3 + d), 86.95 - 0.55 * t * t * t, mix(PELTIER.at[1] + 19.6, BLOCK.z[1] + (side < 0 ? 3.4 : 2.2), t)]; });
const opens = (pose) => pose.module && pose.channels.peltier > 0, still = (up) => (pose) => (opens(pose) ? { ...HERE, position: add(pose.offset('peltier'), shift([0, up ? pose.channels.lid : 0, 0])) } : null);
const TINTED = { 'cold tint': '#8fb8d2', 'hot tint': '#dc9474' };
{
  const made = once(openModule), look = { 'cold plate': { like: 'Peltier module 3' }, 'hot plate': { like: 'Peltier module 3' }, copper: { color: '#bd7f55', metalness: 0.35, roughness: 0.45 }, 'n-type': paint('#565f66', 0.55), 'p-type': paint('#a3a9ab', 0.55), 'red wire': { like: 'Peltier module 3 red lead' }, 'black wire': { like: 'Peltier module 3 black lead' }, 'cold tint': paint(TINTED['cold tint'], 0.55), 'hot tint': paint(TINTED['hot tint'], 0.55) };
  for (const [slot, material] of Object.entries(look)) {
    const place0 = still(slot.startsWith('hot')), tint = slot in TINTED;
    own({ name: `Open Peltier module: ${slot}`, group: 'Open Peltier module', material, build: () => mesh(made(), slot, place), ...(tint ? { cast: false, unlined: true } : {}) }, tint ? (pose) => (pose.channels.warm > 0 ? { ...place0(pose), opacity: 0.8 * pose.channels.warm } : null) : place0);
  }
}
export const OPEN_MODULE = Object.freeze(PARTS.filter((spec) => spec.group === 'Open Peltier module').map((spec) => spec.name));
// The current: short marks from the red lead along the copper, down the n-type and up the p-type blocks to the black lead. They only show its way.
const CURRENT = (() => {
  const [cx, cz] = PELTIER.at, [, , y2, y3, y4] = PELTIER.y, low = y2 + 0.05, high = y4 + 0.05, front = 0.62, spot = ([x, z], y) => [cx + x, y, cz + z + front], chain = [spot(PELTIER.tabs[0], high)];
  PELTIER.cells.forEach((c, k) => chain.push(...(k % 2 ? [spot(c, low), spot(c, high)] : [spot(c, high), spot(c, low)]))); chain.push(spot(PELTIER.tabs[1], high));
  const wires = [[...leadOut(-1).reverse(), ...wireIn(-1).slice(1)], [...wireIn(1).reverse(), ...leadOut(1).slice(1)]];
  return [[wires[0], 0.78], [chain, 0.42], [wires[1], 0.78]].map(([path, radius]) => ({ path, radius, length: along(path).length }));
})();
{
  const long = 4.6, every = 31, total = CURRENT.reduce((sum, { length: l }) => sum + l, 0) + long, count = Math.round(total / every); let from = 0;
  const items = CURRENT.flatMap(({ path, radius, length: l }) => { const start = from; from += l; return Array.from({ length: count }, (unused, j) => ({ path, radius, rings: 9, taper: 1.2, window: (pose) => { const head = ((pose.channels.current + j / count * total) % total) - start, a = Math.max(0, head - long), b = Math.min(l, head); return b - a > 0.05 ? [a, b, pose.channels.currentSize] : null; } })); });
  bars('Current', { items, sides: 6, material: paint('#1f5f96', 0.5), key: (pose) => `${pose.channels.current.toFixed(3)},${pose.channels.currentSize.toFixed(4)}`, shown: (pose) => opens(pose) && pose.channels.currentSize > 0.001, where: (pose) => ({ ...HERE, position: pose.offset('peltier') }), cast: false, unlined: true });
}

// ---- the earlier layout ----
// The hoses between the two layouts: the same line with its ends and bends moved along. Clear walls, the water's faint line inside.
const between = HOSES.map((key) => { const [a, b] = [false, true].map((e) => along(hosePath(key, e))), n = 72; return { key, n, a: Array.from({ length: n + 1 }, (unused, i) => a.sample(a.length * i / n).p), b: Array.from({ length: n + 1 }, (unused, i) => b.sample(b.length * i / n).p) }; });
for (const { key, n, a, b } of between) for (const [kind, radius, sides, like] of [['Hose', HOSE.outside, 18, 'Hose, radiator to pump'], ['Water', HOSE.bore - 0.1, 12, 'Water, radiator to pump']]) {
  const vertices = (n + 1) * sides;
  own({ name: `${kind} between layouts, ${key}`, material: { like }, vertices, cast: false, unlined: true,
    index: () => { const out = []; for (let i = 0; i < n; i++) for (let k = 0; k < sides; k++) { const p = i * sides + k, q = i * sides + (k + 1) % sides; out.push(p, q, p + sides, q, q + sides, p + sides); } return Uint32Array.from(out); },
    changed: (pose) => pose.channels.layout.toFixed(5),
    positions: (pose, out) => {
      const line = along(a.map((p, i) => [0, 1, 2].map((c) => mix(p[c], b[i][c], pose.channels.layout)))); let o = 0;
      for (let i = 0; i <= n; i++) { const { p, n: u, b: v } = line.sample(line.length * i / n); for (let k = 0; k < sides; k++) { const g = k / sides * TAU, c = radius * Math.cos(g), d = radius * Math.sin(g), q = place([p[0] + u[0] * c + v[0] * d, p[1] + u[1] * c + v[1] * d, p[2] + u[2] * c + v[2] * d]); out[o++] = q[0]; out[o++] = q[1]; out[o++] = q[2]; } }
      return out;
    } }, (pose) => (pose.channels.layout > 0 && pose.module ? { ...HERE, position: pose.offset('fixed') } : null));
}
// The clamps at the hoses' ends, one part for the ends that move together (the model has them all in one).
function clampAt(part, path, end) {
  const p = end ? [...path].reverse() : path, d = unit(sub(p[1], p[0])), side = unit(Math.abs(d[2]) > 0.9 ? [1, 0, 0] : Math.abs(d[1]) > 0.9 ? [0.6, 0, 0.8] : [0, 0.8, 0.6]), F = frame(p[0], side, cross(d, side)), G = dot(F.w, d) > 0 ? F : frame(p[0], cross(d, side), side);
  part.turned('clampSteel', G, [[6.06, 2.6], [6.75, 2.6], [6.75, 7.4], [6.06, 7.4]], { sides: 28, ring: true }); part.plate('clampSteel', G, rect(6.4, -3.4, 10.6, 3.4), [], 2.2, 7.8, { breakTop: 0.4, breakBottom: 0.4 });
  part.turned('grip', G, [[6.06, 8.4], [7.5, 8.4], [7.7, 8.9], [7.7, 13.6], [7.5, 14.1], [6.06, 14.1]], { sides: 28, ring: true });
}
const CLAMPS = { Radiator: [['radiatorToPump', false], ['blockToRadiator', true]], Pump: [['radiatorToPump', true], ['pumpToBlock', false]], Waterblock: [['pumpToBlock', true], ['blockToRadiator', false]] };
for (const [side, ends] of Object.entries(CLAMPS)) solid(`${side} hose clamps`, { clampSteel: { like: 'Hose clamps' }, grip: { like: 'Hose clamps: red grips' } }, () => { const p = new Part(); for (const [key, end] of ends) clampAt(p, hosePath(key), end); return p; },
  (pose) => (pose.channels.layout > 0 && pose.module ? { ...HERE, position: add(pose.offset('fixed'), shift([side === 'Radiator' ? LAYOUT.radiator * pose.channels.layout : side === 'Pump' ? LAYOUT.pump * pose.channels.layout : 0, 0, 0])) } : null));
// The wider board: a length more of it at the right, which slides in behind the board's own face as the layout closes up.
const BOARD = { y: [-140, 190], z: [-6.985, -0.635], right: 140 };
own({ name: 'Backboard, wider', group: 'Backboard, wider', material: { like: 'Backboard' }, build: () => { const p = new Part().plate({ top: 'wood', side: 'woodEdge' }, FRONT, rect(138, BOARD.y[0] + 0.02, BOARD.right + LAYOUT.board, BOARD.y[1] - 0.02), [], BOARD.z[0] + 0.02, BOARD.z[1] - 0.02), out = mesh(p, 'wood', place); return { ...out, attributes: { objectCoordinates: { array: out.position.slice(), size: 3 } } }; } }, (pose) => wider(pose));
own({ name: 'Backboard, wider: laser-cut edge', group: 'Backboard, wider', material: { like: 'Backboard: laser-cut edge' }, build: () => mesh(new Part().plate({ top: 'wood', side: 'woodEdge' }, FRONT, rect(138, BOARD.y[0] + 0.02, BOARD.right + LAYOUT.board, BOARD.y[1] - 0.02), [], BOARD.z[0] + 0.02, BOARD.z[1] - 0.02), 'woodEdge', place) }, (pose) => wider(pose));
const wider = (pose) => (pose.channels.layout > 0 && pose.module ? { ...HERE, position: add(pose.offset('fixed'), shift([LAYOUT.board * (pose.channels.layout - 1), 0, 0])) } : null);
// Its own two printed and bent pieces: a straight duct, from the fins' right-hand ends to the upright fan, and the fan's support. The CAD's
// numbers, as in the page's figure of both layouts (tools/jacket-model-20261223/parts.mjs, earlierDuct and earlierFanSupport).
const BEFORE = { back: [19.1, 124.55], wall: [21.62, 122.03], lip: [23.43, 120.22], floor: [46.4, 49], cone: [0.05, 27.6], fan: [64, 71.825] }, BEFORE_HOLES = [[22.75, 30.575], [105.25, 30.575], [105.25, 113.075], [22.75, 113.075]].map((q) => circle(...q, 1.7, 14));
const earlier = (pose) => (pose.channels.layout > 0 && pose.module ? { ...HERE, position: pose.offset('fixed') } : null);
solid('Earlier air duct', { duct: { like: 'Printed air duct' } }, () => {
  const p = new Part(), s = 'duct', { back: [z0, z1], wall: [w0, w1], lip: [l0, l1], floor: [f0, f1], cone: [x0, x1], fan: c } = BEFORE;
  // The tray under the fins, and a collar 10 mm long at their ends: a floor and two walls with a lip inside each.
  p.plate(s, FLAT, [[w0, -110], [w1, -110], [w1, -10], [z1, -10], [z1, 0], [z0, 0], [z0, -10], [w0, -10]], [], f0, f1);
  for (const [o, w, l, face] of [[z0, w0, l0, 1], [z1, w1, l1, -1]]) {
    p.plate(s, FLAT, rect(Math.min(o, w), -10, Math.max(o, w), 0), [], f1, 72); p.plate(s, FLAT, rect(Math.min(o, l), -10, Math.max(o, l), 0), [], 72, 74);
    const head = Array.from({ length: 11 }, (unused, i) => { const t = Math.acos(1.275 / 4) * (i / 5 - 1); return [o + face * (4 * Math.cos(t) - 1.275), -6 + 4 * Math.sin(t)]; });
    p.plate(s, FLAT, [[o, -10], ...head, [o, 0], [l, 0], [l, -10]], [], 74, 78.8);
  }
  // The cone, from the collar's rectangle to the fan's circle, and the flange the support is screwed to.
  const edge = [18, 8, 18, 8], outline = ([y0, a, y1, b]) => { const q = [[y1, a], [y1, b], [y0, b], [y0, a]]; return q.flatMap((v, k) => { const w = q[(k + 1) % 4], n = edge[k]; return Array.from({ length: n }, (unused, m) => [mix(v[0], w[0], m / n), mix(v[1], w[1], m / n)]); }); };
  const outer = outline([f0, z0, 81.64, z1]), angle = outer.map(([y, z]) => Math.atan2(z - c[1], y - c[0])), inner = outline([f1, w0, 79.2, w1]), station = (o, r, f) => o.map(([y, z], i) => [mix(x0, x1, f), mix(y, c[0] + r * Math.cos(angle[i]), f), mix(z, c[1] + r * Math.sin(angle[i]), f)]);
  const rows = (o, r) => { const S = Array.from({ length: 7 }, (unused, j) => station(o, r, j / 6)); return Array.from({ length: outer.length + 1 }, (unused, i) => S.map((q) => q[i % outer.length])); }, A = rows(outer, 46.4), B = rows(inner, 43.4);
  p.grid(s, A); p.grid(s, B, true); p.grid(s, A.map((q, i) => [B[i][0], q[0]])); p.grid(s, A.map((q, i) => [q[6], B[i][6]]));
  return p.plate(s, SIDE, rect(12, 19.82, 116, 123.83), [circle(...c, 43.35, 48), ...BEFORE_HOLES], x1, 29.95);
}, earlier);
solid('Earlier fan bracket', { sheet: { like: 'Cold fan bracket' }, rim: { like: 'Cold fan bracket: sheet edges' } }, () => {
  const p = new Part(), faces = { top: 'sheet', side: 'rim', hole: 'rim' };
  p.plate(faces, SIDE, [[12, 10], [31.75, 10], [31.75, 19.83], [96.25, 19.83], [96.25, 10], [116, 10], [116, 123.825], [12, 123.825]], [circle(...BEFORE.fan, 43, 48), ...BEFORE_HOLES], 30, 32.5);
  // (its two feet, bent forward on the board)
  for (const [a, b] of [[12, 31.75], [96.25, 116]]) { p.plate(faces, SIDE, rect(a, -0.6, b, 10), [], 30, 32.5); p.plate(faces, FRONT, rect(32.5, a, 56, b), [41, 51].map((x) => circle(x, a < 64 ? 22.75 : 105.25, 1.7, 12)), -0.6, 1.9); }
  return p;
}, earlier);

// ---- a plain fan (a frame and a rotor of our own drawing, as the module's) ----
const FAN = { size: 119, depth: 24.95, ring: 57.2, hub: 21, blades: 7, hole: 52.5, bolt: 2.15 };
function fanFrame(slot) {
  const { size, depth, ring, hub, hole, bolt } = FAN, p = new Part(), F = FRONT, h = size / 2, o = rounded(-h, -h, h, h, size * 0.055, 5), holes = [circle(0, 0, ring, 48), ...[[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([a, b]) => circle(a * hole, b * hole, bolt, 12))], t = 3.6;
  p.plate(slot, F, o, holes, 0, t, { breakTop: 0.5, breakBottom: 0.5 }); p.plate(slot, F, o, holes, depth - t, depth, { breakTop: 0.5, breakBottom: 0.5 });
  p.turned(slot, F, [[ring, t], [ring + 1.5, t], [ring + 1.5, depth - t], [ring, depth - t]], { sides: 48, ring: true });
  p.turned(slot, F, [[0, depth - 3.4], [hub + 1, depth - 3.4], [hub + 1, depth - 0.8], [hub, depth - 0.3], [0, depth - 0.3]], { sides: 32 });
  for (let i = 0; i < 4; i++) { const g = Math.PI / 4 + i * Math.PI / 2 + 0.35; p.plate(slot, frame([0, 0, 0], [Math.cos(g), Math.sin(g), 0], [-Math.sin(g), Math.cos(g), 0]), rect(hub, -1.9, ring + 0.8, 1.9), [], depth - 3.3, depth - 0.5); }
  return p;
}
function fanRotor(slot) {
  const { depth, ring, hub, blades } = FAN, p = new Part(), top = depth - 4.6, h0 = 1.6, rows = 6, cols = 8, tip = ring - 1.1, rise = top - h0 - 2;
  p.turned(slot, FRONT, [[0, h0], [hub - 1.6, h0], [hub - 0.4, h0 + 0.5], [hub, h0 + 1.7], [hub, top], [0, top]], { sides: 40 });
  for (let b = 0; b < blades; b++) {
    const skin = (side) => Array.from({ length: rows + 1 }, (unused, i) => { const v = i / rows, r = hub - 0.6 + (tip - hub + 0.6) * v, wide = 0.80 - 0.16 * v, lean = -0.38 * v * v, high = rise * (0.98 - 0.12 * v);
      return Array.from({ length: cols + 1 }, (unused2, j) => { const s = j / cols, g = b * TAU / blades + lean + (s - 0.5) * wide, thick = side * Math.sqrt(Math.max(0, 1 - (2 * s - 1) ** 6)) * (1.1 - 0.35 * v), camber = 1.6 * Math.sin(Math.PI * s), slope = high / (wide * r), n = Math.hypot(1, slope), a = g - thick * slope / n / r, w = h0 + 1 + (rise - high) / 2 + s * high + camber * 0.5 + thick / n; return [r * Math.cos(a), r * Math.sin(a), w]; }); });
    const A = skin(1), B = skin(-1); p.grid(slot, A); p.grid(slot, B, true); p.grid(slot, [B[rows], A[rows]], true); p.grid(slot, [A[0], B[0]], true);
  }
  return p;
}
// A solid drawn about a frame's own axes, put into the frame.
const into = (F, part, rename) => new Part().join(part, (p) => at(F, ...p), (n) => [0, 1, 2].map((i) => n[0] * F.u[i] + n[1] * F.v[i] + n[2] * F.w[i]), rename);

// ---- the PC liquid cooler the model was checked on: a plain one, no maker's shape ----
// One processor on a piece of board, a cold plate with its pump housing, two hoses, a radiator with two fans. It stands where the
// module stood, its processor under the place of the waterblock, so the two rings move little between the two beats.
export const COOLER = Object.freeze({ processor: [-60, 60, 71.825], radiator: [105, 20, 71.825], away: 640 });
const cooler = (pose) => (pose.channels.cooler < 0.9995 && pose.channels.coolerOn > 0 ? { ...HERE, position: shift([-COOLER.away * pose.channels.cooler, 0, 0]) } : null);
const [PX, PY, PZ] = COOLER.processor;
solid('PC board', { board: paint('#2f373c', 0.62), socket: paint('#4a5358', 0.5), lid: steel('#b7bcc0', 0.85, 0.34), chip: paint('#1e2326', 0.55) }, () => {
  const p = new Part(), y = PY - 12;
  p.plate('board', FLAT, rounded(PZ - 78, PX - 88, PZ + 78, PX + 84, 5, 4), [[-68, -76], [-68, 74], [68, -76], [68, 74]].map(([a, b]) => circle(PZ + a, PX + b, 2.2, 14)), y - 1.8, y, { breakTop: 0.2 });
  p.plate('socket', FLAT, rounded(PZ - 33, PX - 29, PZ + 33, PX + 29, 3, 3), [], y, y + 5, { breakTop: 0.6 });
  p.plate('lid', FLAT, rounded(PZ - 22, PX - 17, PZ + 22, PX + 17, 2, 3), [], y + 5, y + 8.4, { breakTop: 0.5 });
  // (memory slots and a few plain parts round it, so it reads as a computer's board)
  for (let i = 0; i < 4; i++) p.plate('socket', FLAT, rect(PZ - 60, PX + 44 + 8 * i, PZ + 52, PX + 49 + 8 * i), [], y, y + 7, { breakTop: 0.4 });
  for (let i = 0; i < 6; i++) p.plate('chip', FLAT, rect(PZ - 62 + 17 * i, PX - 74, PZ - 50 + 17 * i, PX - 62), [], y, y + 6, { breakTop: 0.4 });
  for (let i = 0; i < 7; i++) p.turned('lid', { ...FLAT, o: [PX - 48, y, PZ - 51 + 17 * i] }, [[0, 0], [4, 0], [4, 9.4], [3.5, 10], [0, 10]], { sides: 16 });
  return p;
}, cooler);
const HEAD_Y = PY - 3.6, STEM = [[PX + 14, HEAD_Y + 26, PZ - 13], [PX + 14, HEAD_Y + 26, PZ + 13]];
solid('PC cold plate', { housing: paint('#24282b', 0.46), copper: { color: '#b87a55', metalness: 0.85, roughness: 0.36 }, rim: steel('#a9aeb2', 0.8, 0.36), bolt: steel('#8c9296', 0.8, 0.4) }, () => {
  const p = new Part(); p.plate('copper', FLAT, rounded(PZ - 28, PX - 28, PZ + 28, PX + 28, 5, 5), [], HEAD_Y, HEAD_Y + 4.5, { breakTop: 0.3, breakBottom: 0.3 });
  p.plate('housing', FLAT, rounded(PZ - 33, PX - 33, PZ + 33, PX + 33, 12, 8), [], HEAD_Y + 4.5, HEAD_Y + 15, { breakTop: 0.6 }); p.turned('housing', { ...FLAT, o: [PX, HEAD_Y + 15, PZ] }, [[0, 0], [30, 0], [30, 17], [28.6, 18.4], [0, 18.4]], { sides: 64 });
  p.turned('rim', { ...FLAT, o: [PX, HEAD_Y + 33.4, PZ] }, [[24, -0.2], [27.4, -0.2], [27.4, 0.7], [24, 0.7]], { sides: 64, ring: true });
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.turned('bolt', { ...FLAT, o: [PX + 39 * b, HEAD_Y - 3.4, PZ + 39 * a] }, [[0, 0], [2, 0], [2, 11], [4.6, 11], [4.6, 16], [3.8, 16.8], [0, 16.8]], { sides: 18 }); const u = unit([b, 0, a]), v = unit([-a, 0, b]); p.plate('rim', { o: [PX, HEAD_Y + 6.2, PZ], u: v, v: u, w: cross(v, u) }, rect(-5, 38, 5, 60), [], -0.9, 0.9); }
  for (const s of STEM) p.bar('housing', [[s[0] - 6, s[1], s[2]], s, [s[0] + 26, s[1], s[2]]], 6.6, { sides: 24 });
  return p;
}, cooler);
const [RX, RY] = COOLER.radiator, COOL_PATHS = [PZ - 13, PZ + 13].map((z, i) => { const end = [RX - 15, RY + 129, MID_Z + (i ? 30 : -30)]; return route([[STEM[i][0] + 24, STEM[i][1], z], [PX + 72 + 8 * i, STEM[i][1], z], [PX + 84 + 8 * i, end[1] + 9, end[2]], [end[0] - 34, end[1] + 1, end[2]], end], 22, 7.5); }); // (into the radiator's head, over the upper fan)
solid('PC cooler hoses', { sleeve: paint('#2b3033', 0.72), end: steel('#a4a9ad', 0.8, 0.35) }, () => {
  const p = new Part(); for (const path of COOL_PATHS) { p.bar('sleeve', path, 6, { sides: 20, ends: false }); for (const [a, b] of [[path[0], path[1]], [path.at(-1), path.at(-2)]]) p.bar('end', [a, add(a, mul(unit(sub(b, a)), 5)), add(a, mul(unit(sub(b, a)), 10))], 7.4, { sides: 28 }); }
  return p;
}, cooler);
const RAD = { y: [RY - 137, RY + 137], z: [MID_Z - 60, MID_Z + 60], x: [RX - 14, RX + 13] };
solid('PC radiator', { frame: { like: 'Radiator frame' }, fins: { like: 'Radiator fins' }, tubes: { like: 'Radiator fins: tubes' } }, () => {
  const p = new Part(), [y0, y1] = RAD.y, [z0, z1] = RAD.z, [x0, x1] = RAD.x, core = rect(y0 + 20, z0 + 5, y1 - 20, z1 - 5);
  p.plate('frame', SIDE, rounded(y0, z0, y1, z1, 5, 5), [core], x0, x1, { breakTop: 0.8, breakBottom: 0.8 });
  for (let y = y0 + 21; y < y1 - 21; y += 2.5) p.box('fins', [x0 + 2, y, z0 + 5.2], [x1 - 2, y + 0.7, z1 - 5.2]);
  for (let i = 0; i < 9; i++) p.box('tubes', [x0 + 1.4, y0 + 20, z0 + 9.2 + 12.7 * i], [x1 - 1.4, y1 - 20, z0 + 11.2 + 12.7 * i]);
  return p;
}, cooler);
const COOL_FANS = [RY + 60.5, RY - 60.5].map((y) => ({ o: [RAD.x[0] - 25.4, y, MID_Z], u: [0, 1, 0], v: [0, 0, 1], w: [1, 0, 0] }));
COOL_FANS.forEach((F, i) => {
  solid(`PC fan ${i + 1} frame`, { plastic: paint('#3a4146', 0.55) }, () => into(F, fanFrame('plastic')), cooler);
  own({ name: `PC fan ${i + 1} rotor`, material: paint('#5a646a', 0.5), build: () => { const p = into({ ...F, o: [0, 0, 0] }, fanRotor('plastic')); return mesh(p, 'plastic', shift); } }, (pose) => { const T = cooler(pose), a = -pose.channels.fans * Math.PI; return T && { ...T, position: add(T.position, place(F.o)), quaternion: [Math.sin(a), 0, 0, Math.cos(a)] }; });
});

// ---- the waterblock in the shop: its cover with the ports' threads ----
export function threadedCover(cutaway = false, piece = false) {
  const [z, x] = [BLOCK.z, BLOCK.x], [y0, y1] = [BLOCK.cover[0] + 0.04, BLOCK.cover[1]], { inner, outer, pitch } = THREAD, p = new Part();
  const holes = [...DRAWING.ports.map((q) => circle(...block(q), outer + 0.02, 64)), ...DRAWING.coverHoles.map((q) => circle(...block(q), 1.7, 14))];
  if (piece) return p.plate({ top: 'milled', side: 'edge' }, FLAT, biteRect(BITE.back), [], y0, y1, { breakTop: 0.35, breakBottom: 0.25, rim: onRim });
  p.plate({ top: 'milled', side: 'edge', hole: 'edge' }, FLAT, cutaway ? bitten(rect(z[0], x[0], z[1], x[1])) : rect(z[0], x[0], z[1], x[1]), holes, y0, y1, { breakTop: 0.35, breakBottom: 0.25, holeBreak: 0.4, ...(cutaway ? { rim: onRim } : {}) });
  for (const [b, a] of DRAWING.ports.map(block)) for (let y = y1 - 1.1; y - pitch / 2 > y0; y -= pitch) p.turned('thread', { ...FLAT, o: [a, y, b] }, [[outer, pitch / 2 - 0.09], [inner, 0.09], [inner, -0.09], [outer, 0.09 - pitch / 2]].reverse(), { sides: 64, ring: true, crease: 5 });
  return p;
}
const COVER_LOOK = { milled: LIKE.milled, edge: LIKE.edge, thread: steel('#8f9395', 0.75, 0.42) };
// The cover as it is cut and carried: `coverOn` 1; `coverX`, `coverUp`: millimetres to the right of its place on the block and over it.
export const coverAt = (pose) => ({ ...HERE, position: shift([pose.channels.coverX, pose.channels.coverUp, 0]) });
solid('Cover, threaded', COVER_LOOK, () => threadedCover(), (pose) => (pose.channels.coverOn > 0 && !pose.sectioned ? coverAt(pose) : null));

// ---- the seal, with a cut-away of the front edge between two screws ----
// The bite: CAD X from, to; Z from the front face back past the groove, short of the channels.
export const BITE = Object.freeze({ x: [-57, -35], back: 118.1 });
const biteRect = (back) => rect(back, BITE.x[0], BLOCK.z[1], BITE.x[1]); // in FLAT's (Z, X)
const bitten = (square) => { const [[z0, x0], , [z1, x1]] = square; return [[z0, x0], [z1, x0], [z1, BITE.x[0]], [BITE.back, BITE.x[0]], [BITE.back, BITE.x[1]], [z1, BITE.x[1]], [z1, x1], [z0, x1]]; };
// The block's own four sides, which carry its edge breaks; the sides the bite opened are cut, and sharp.
function onRim([za, xa], [zb, xb]) { const same = (a, b, sides) => Math.abs(a - b) < 1e-9 && sides.some((v) => Math.abs(v - a) < 1e-9); return same(za, zb, BLOCK.z) || same(xa, xb, BLOCK.x); }
const groove = (offset, n = 8) => { const h = BLOCK.grooveSquare / 2 + offset, [a, b] = block([60, 60]); return rounded(a - h, b - h, a + h, b + h, BLOCK.grooveCorner + offset, n); };
export function waterPocket() {
  const { headers: { x: [a, b], y: [[c, d], [e, f]] }, channels: { count, first, pitch, width } } = DRAWING, lane = (i) => first + i * pitch;
  const outside = [[a, c], [b, c], [b, d], [lane(count - 1) + width / 2, d], [lane(count - 1) + width / 2, e], [b, e], [b, f], [a, f], [a, e], [lane(0) - width / 2, e], [lane(0) - width / 2, d], [a, d]];
  return { outside: outside.map(block), islands: Array.from({ length: count - 1 }, (unused, i) => rect(lane(i) + width / 2, d, lane(i + 1) - width / 2, e).map(block)) };
}
function cutBase(piece) {
  const p = new Part(), [y0, y1] = BLOCK.base, floor = y0 + BLOCK.floor, low = y1 - BLOCK.grooveDepth, w = BLOCK.grooveWidth / 2, [g0, g1] = [groove(-w), groove(w)], line = zOf(60) + BLOCK.grooveSquare / 2, [x0, x1] = BITE.x, front = BLOCK.z[1];
  const faces = { top: 'milled', side: 'edge', hole: 'edge' };
  if (piece) {
    p.plate(faces, FLAT, biteRect(BITE.back), [], y0, low, { breakBottom: 0.25, rim: onRim }); p.plate(faces, FLAT, rect(line + w, x0, front, x1), [], low, y1, { breakTop: 0.3, rim: onRim }); return p.plate(faces, FLAT, rect(BITE.back, x0, line - w, x1), [], low, y1);
  }
  const square = rect(BLOCK.z[0], BLOCK.x[0], BLOCK.z[1], BLOCK.x[1]), corners = DRAWING.corners.map((q) => circle(...block(q), 2.05, 14)), threads = DRAWING.coverHoles.map((q) => circle(...block(q), 1.55, 12)), { outside, islands } = waterPocket();
  p.plate({ ...faces, top: 'floor' }, FLAT, bitten(square), corners, y0, floor, { breakBottom: 0.25, rim: onRim }); p.plate({ ...faces, top: 'groove', hole: 'milled' }, FLAT, bitten(square), [...corners, ...threads, outside], floor, low);
  // Outside the groove: round the block's own edge, in at the bite's side to the groove, round the groove and out again.
  const start = g1.findIndex(([z, x], i) => { const [zz, xx] = g1[(i + 1) % g1.length]; return Math.abs(z - (line + w)) < 1e-6 && Math.abs(zz - (line + w)) < 1e-6 && x < x0 && xx > x1; });
  const round = [...g1.slice(start + 1), ...g1.slice(0, start + 1)], [[z0]] = square;
  p.plate({ ...faces, side: 'edge' }, FLAT, [[front, x0], [line + w, x0], ...[...round].reverse(), [line + w, x1], [front, x1], [front, BLOCK.x[1]], [z0, BLOCK.x[1]], [z0, BLOCK.x[0]], [front, BLOCK.x[0]]], threads, low, y1, { breakTop: 0.3, rim: onRim });
  // Inside it: the land with the bite's corner taken out, and the walls between the channels.
  const at0 = g0.findIndex(([z, x], i) => { const [zz, xx] = g0[(i + 1) % g0.length]; return Math.abs(z - (line - w)) < 1e-6 && Math.abs(zz - (line - w)) < 1e-6 && x < x0 && xx > x1; }), land = [...g0.slice(at0 + 1), ...g0.slice(0, at0 + 1), [line - w, x0], [BITE.back, x0], [BITE.back, x1], [line - w, x1]];
  p.plate({ top: 'milled', side: 'groove', hole: 'milled' }, FLAT, land, [outside], low, y1);
  for (const q of islands) p.plate('milled', FLAT, q, [], floor, y1);
  return p;
}
// The faces the bite cut, each a hair before the metal it covers: flat colour, as a section is drawn, the cover's a little lighter than the base's.
function cutFaces(cover) {
  const p = new Part(), [y0, y1] = cover ? [BLOCK.cover[0] + 0.04, BLOCK.cover[1]] : BLOCK.base, { back } = BITE, [x0, x1] = BITE.x, front = BLOCK.z[1], low = y1 - BLOCK.grooveDepth, w = BLOCK.grooveWidth / 2, line = zOf(60) + BLOCK.grooveSquare / 2, b = 0.3, off = 0.02;
  const side = [[y0, back], [y0, front - b], [y0 + b, front], [y1 - b, front], [y1, front - b], ...(cover ? [] : [[y1, line + w], [low, line + w], [low, line - w], [y1, line - w]]), [y1, back]];
  p.cap('cut', SIDE, side, [], x0 + off, true); p.cap('cut', SIDE, side, [], x1 - off, false); return p.cap('cut', FRONT, rect(x0, y0, x1, y1), [], back + off, true);
}
const BASE_LOOK = { milled: LIKE.milled, edge: LIKE.edge, floor: LIKE.floor, groove: LIKE.groove };
const seal = (pose) => pose.sectioned;
solid('Section, base', BASE_LOOK, () => cutBase(false), (pose) => (seal(pose) ? HERE : null));
solid('Section, base cut', { cut: paint('#7d9ab8', 0.7) }, () => cutFaces(false), (pose) => (seal(pose) ? HERE : null), { cast: false });
solid('Section, cover cut', { cut: paint('#a3bad1', 0.7) }, () => cutFaces(true), (pose) => (seal(pose) && pose.channels.coverOn > 0 ? coverAt(pose) : null), { cast: false });
solid('Section, base piece', { milled: LIKE.milled, edge: LIKE.edge }, () => cutBase(true), (pose) => (seal(pose) && pose.channels.section < 0.999 ? { ...HERE, opacity: 1 - pose.channels.section } : null));
solid('Section, cover', COVER_LOOK, () => threadedCover(true), (pose) => (seal(pose) && pose.channels.coverOn > 0 ? coverAt(pose) : null));
solid('Section, cover piece', { milled: LIKE.milled, edge: LIKE.edge }, () => threadedCover(true, true), (pose) => (seal(pose) && pose.channels.coverOn > 0 && pose.channels.section < 0.999 ? { ...coverAt(pose), opacity: 1 - pose.channels.section } : null));

// The O-ring: 120 mm inside and 2.5 mm thick as it comes, round; pressed into the groove it takes the rounded square, stretched by
// 2.5 percent, and the cover presses it down to the groove's depth. `ringUp`: millimetres over the groove; `ringIn` 0 to 1: how far
// round it is pressed in, starting at one corner; `squeeze` 0 to 1: how far the cover has pressed it.
const RING = { radius: 61.25, thick: 1.25, half: BLOCK.grooveSquare / 2, corner: BLOCK.grooveCorner, middle: block([60, 60]), floor: BLOCK.base[1] - BLOCK.grooveDepth };
export const RING_AROUND = 8 * (RING.half - RING.corner) + TAU * RING.corner;
// A place round the ring: s millimetres of the groove's own line from the middle of the front edge, to the right (towards larger X).
export function ringPoint(s, pose) {
  const L = RING_AROUND, { half: h, corner: r } = RING, side = 2 * (h - r), arc = Math.PI * r / 2; s = ((s % L) + L) % L;
  let u = s + side / 2, k = 0; while (u >= side + arc) { u -= side + arc; k += 1; }
  const g = k * Math.PI / 2, turn = ([a, b]) => [a * Math.cos(g) - b * Math.sin(g) * -1, a * -Math.sin(g) + b * Math.cos(g)]; // (each side a quarter turn on: front, right, back, left)
  const local = u < side ? { p: [u - side / 2, h], n: [0, 1] } : (() => { const a = (u - side) / r; return { p: [h - r + r * Math.sin(a), h - r + r * Math.cos(a)], n: [Math.sin(a), Math.cos(a)] }; })();
  const p = turn(local.p), n = turn(local.n), f = s / L * TAU, c = [Math.sin(f), Math.cos(f)];
  // (pressed in from the corner at the front right, both ways round to the corner across from it)
  const from = Math.abs(((s / L - 0.125 + 1.5) % 1) - 0.5) * 2, e = ease((pose.channels.ringIn * 1.42 - from) / 0.42), up = pose.channels.ringUp + (1 - e) * 3.4;
  return { x: mix(RING.radius * c[0], p[0], e) + RING.middle[1], z: mix(RING.radius * c[1], p[1], e) + RING.middle[0], n: unit([mix(c[0], n[0], e), 0, mix(c[1], n[1], e)]), up, e };
}
const SECTION = Array.from({ length: 14 }, (unused, k) => { const g = k / 14 * TAU, c = Math.cos(g), s = Math.sin(g), pow = (v, q) => Math.sign(v) * Math.abs(v) ** q; return { round: [RING.thick * c, RING.thick + RING.thick * s], pressed: [1.42 * pow(c, 0.62), 0.94 + 0.915 * pow(s, 0.6)] }; });
function ringPart(name, from, to, steps, where) {
  const n = SECTION.length, vertices = (steps + 1) * n + 2 * (n + 1);
  own({ name, group: 'Seal ring', material: LIKE.rubber, vertices,
    index: () => { const out = []; for (let i = 0; i < steps; i++) for (let k = 0; k < n; k++) { const a = i * n + k, b = i * n + (k + 1) % n; out.push(a, a + n, b, b, a + n, b + n); } const c = (steps + 1) * n, d = c + n + 1; for (let k = 0; k < n; k++) out.push(c, c + 1 + k, c + 1 + (k + 1) % n, d, d + 1 + (k + 1) % n, d + 1 + k); return Uint32Array.from(out); },
    changed: ({ channels: c }) => `${c.ringUp.toFixed(3)},${c.ringIn.toFixed(4)},${c.squeeze.toFixed(4)}`,
    positions: (pose, out) => {
      let o = 0; const q = pose.channels.squeeze, put = (p) => { const m = place(p); out[o++] = m[0]; out[o++] = m[1]; out[o++] = m[2]; }, ring = (s) => { const w = ringPoint(s, pose); return SECTION.map(({ round, pressed }) => { const a = mix(round[0], pressed[0], q), h = mix(round[1], pressed[1], q); return [w.x + w.n[0] * a, RING.floor + w.up + h, w.z + w.n[2] * a]; }); };
      const rows = Array.from({ length: steps + 1 }, (unused, i) => ring(mix(from, to, i / steps))); for (const row of rows) row.forEach(put);
      for (const row of [rows[0], rows[steps]]) { put([0, 1, 2].map((c) => row.reduce((sum, p) => sum + p[c], 0) / n)); row.forEach(put); }
      return out;
    } }, where);
}
const bite = BITE.x.map((x) => x - RING.middle[1]);
ringPart('Seal ring', bite[1], bite[0] + RING_AROUND, 190, (pose) => (pose.channels.ringOn > 0 ? HERE : null));
ringPart('Seal ring, cut piece', bite[0], bite[1], 10, (pose) => (pose.channels.ringOn > 0 && pose.channels.section < 0.999 ? { ...HERE, opacity: 1 - pose.channels.section } : null));

// ---- the base on the CNC mill ----
// The program, in the shop drawing's coordinates (dx away from the back edge, dy from the left one), depth below the top face. One header
// is cleared and half of the other when the scene opens, and so are the channels at the back (`done`). Then the header's last two rows; the first
// channel, nearest the viewer, in two passes of 3 mm; the next three, one sweep each, back to those that are done; last the O-ring groove, one lap
// round. The spindle crosses the picture with each sweep, so there are few of them and none is fast (README, "How it is built"). Times are the beat's seconds.
const { headers: HEADERS, channels: CH } = DRAWING, R = CH.width / 2, laneAt = (i) => CH.first + (CH.count - 1 - i) * CH.pitch, OVER = 0.06, TOP = BLOCK.base[1] - 0.012;
const even = (u, r = 0.16) => { u = clamp(u); const f = (v) => (v < r ? v * v / (2 * r) : v - r / 2), g = u <= 1 - r ? f(u) : 1 - r - f(1 - u); return g / (1 - r); };
export const PROGRAM = (() => {
  const moves = [], pieces = [], done = 12, passes = 2; let t = 0, tool = [103.5, 101.4, CH.depth];
  const go = (to, dt, cut = null) => { const from = tool; moves.push({ t0: t, t1: t + dt, from, to }); if (cut) pieces.push({ ...cut, t0: t, t1: t + dt, from: from[cut.axis], to: to[cut.axis] }); t += dt; tool = to; };
  const [h0, h1] = HEADERS.x, [e, f] = HEADERS.y[1], [c, d] = HEADERS.y[0];
  // (rows of the second header: the two nearer the channels are done)
  go([h0 + R, 101.4, CH.depth], 0.5, { axis: 0, lo: h0, hi: h1, across: [100, 102.7], centre: 101.4, deep: [0, CH.depth] });
  go([h0 + R, f - R, CH.depth], 0.06); go([h1 - R, f - R, CH.depth], 0.5, { axis: 0, lo: h0, hi: h1, across: [102.64, f], centre: f - R, deep: [0, CH.depth] });
  go([laneAt(0), e + 1.6, CH.depth], 0.14); go([laneAt(0), e + 1.6, CH.depth / passes], 0.1);
  for (let k = 0; k < passes; k++) {
    const z = (k + 1) * CH.depth / passes, down = k % 2 === 0; if (k) go([laneAt(0), tool[1], z], 0.08);
    go([laneAt(0), down ? d - 1.6 : e + 1.6, z], [0.85, 0.8][k], { axis: 1, lo: d, hi: e, across: [laneAt(0) - R, laneAt(0) + R], centre: laneAt(0), deep: [k * CH.depth / passes, z] });
  }
  for (let i = 1; i < CH.count - done; i++) {
    const x = laneAt(i), up = tool[1] < 60;
    go([x, tool[1], CH.depth], 0.1); go([x, up ? e + 1.6 : d - 1.6, CH.depth], 0.8, { axis: 1, lo: d, hi: e, across: [x - R, x + R], centre: x, deep: [0, CH.depth] });
  }
  go([tool[0], tool[1], -9], 0.16); const start = [60 + BLOCK.grooveSquare / 2, 60]; go([start[0], start[1], -9], 0.2); go([start[0], start[1], BLOCK.grooveDepth], 0.14);
  const lap = { t0: t, t1: t + 1.62 }; t = lap.t1; const after = t; tool = [start[0], start[1], BLOCK.grooveDepth]; go([start[0], start[1], -60], 0.45);
  return Object.freeze({ moves, pieces, done, passes, lap, after, end: t, depth: CH.depth });
})();
// Where the cutter's tip is, [dx, dy, depth], c seconds into the program.
export function cutterAt(c) {
  const { moves, lap } = PROGRAM;
  if (c >= lap.t0 && c <= lap.t1) { const w = ringPoint(even((c - lap.t0) / (lap.t1 - lap.t0), 0.1) * RING_AROUND, { channels: { ringIn: 1, ringUp: 0 } }); return [w.z - BLOCK.z[0], w.x - BLOCK.x[0], BLOCK.grooveDepth]; }
  const move = moves.find(({ t1 }) => c <= t1) || moves.at(-1), u = even((c - move.t0) / (move.t1 - move.t0));
  return move.from.map((v, k) => mix(v, move.to[k], u));
}
const cadOf = ([dx, dy, depth]) => [xOf(dy), BLOCK.base[1] - depth, zOf(dx)];
// What is still to be cut: one little block a sweep, its end hollowed by the cutter that stands in it, gone when the sweep is done.
const ARC = 8, PIECE = 4 * (ARC + 1) + 12;
own({ name: 'Base, still to cut', material: LIKE.milled, vertices: PROGRAM.pieces.length * PIECE,
  index: () => {
    const out = []; PROGRAM.pieces.forEach((piece, j) => {
      // (axis 1 runs along X, axis 0 along Z: the two are mirror images, and so are the two ways along each)
      const o = j * PIECE, m = ARC + 1, flip = (piece.to > piece.from) !== (piece.axis === 1), quad = (a, b, c, d) => (flip ? out.push(a, c, b, a, d, c) : out.push(a, b, c, a, c, d));
      for (let k = 0; k < ARC; k++) { quad(o + k, o + k + 1, o + m + k + 1, o + m + k); quad(o + 2 * m + k, o + 3 * m + k, o + 3 * m + k + 1, o + 2 * m + k + 1); }
      const w = o + 4 * m; quad(w, w + 1, w + 2, w + 3); quad(w + 4, w + 5, w + 6, w + 7); quad(w + 8, w + 9, w + 10, w + 11);
    }); return Uint32Array.from(out);
  },
  changed: (pose) => clamp(pose.channels.cut, -0.01, PROGRAM.lap.t0).toFixed(4),
  positions: (pose, out) => {
    const c = pose.channels.cut; let o = 0; const put = (x, y, z) => { const q = place([x, y, z]); out[o++] = q[0]; out[o++] = q[1]; out[o++] = q[2]; };
    for (const { axis, lo, hi, across: [a0, a1], centre, deep, t0, t1, from, to } of PROGRAM.pieces) {
      const way = Math.sign(to - from), tool = mix(from, to, even((c - t0) / (t1 - t0))), L = lo - OVER, H = hi + OVER, far = way > 0 ? H : L, top = TOP - deep[0] - (deep[0] ? 0.004 : 0), low = BLOCK.base[1] - deep[1] - OVER, S = [a0 - OVER, a1 + OVER];
      const point = (along, over, y) => (axis === 1 ? put(xOf(along), y, zOf(over)) : put(xOf(over), y, zOf(along)));
      const near = Array.from({ length: ARC + 1 }, (unused, k) => { const over = mix(S[0], S[1], k / ARC), h = Math.sqrt(Math.max(0, R * R - (over - centre) ** 2)); return [over, clamp(tool + way * h, L, H)]; }), rest = c < t1 ? near : near.map(([over]) => [over, far]);
      rest.forEach(([over, at0]) => point(at0, over, top)); rest.forEach(([over]) => point(far, over, top)); rest.forEach(([over, at0]) => point(at0, over, top)); rest.forEach(([over, at0]) => point(at0, over, low));
      const [s0, s1] = [rest[0], rest[ARC]];
      point(s0[1], s0[0], top); point(far, s0[0], top); point(far, s0[0], low); point(s0[1], s0[0], low);
      point(far, s1[0], top); point(s1[1], s1[0], top); point(s1[1], s1[0], low); point(far, s1[0], low);
      point(far, s0[0], top); point(far, s1[0], top); point(far, s1[0], low); point(far, s0[0], low);
    }
    return out;
  } }, (pose) => (pose.channels.baseOn > 0 && pose.channels.cut < PROGRAM.lap.t0 ? baseAt(pose) : null));
// The groove's own ring of metal, taken away in one lap from the middle of the front edge.
const GROOVE_STEPS = 170, ACROSS = 6;
own({ name: 'Base, groove still to cut', material: LIKE.milled, vertices: (GROOVE_STEPS + 1) * (ACROSS + 1) + 4 * (ACROSS + 1), shadow: false,
  index: () => { const out = [], m = ACROSS + 1; for (let i = 0; i < GROOVE_STEPS; i++) for (let k = 0; k < ACROSS; k++) { const a = i * m + k; out.push(a, a + 1, a + m, a + 1, a + m + 1, a + m); } const w = (GROOVE_STEPS + 1) * m; for (let k = 0; k < ACROSS; k++) { out.push(w + k, w + m + k, w + k + 1, w + k + 1, w + m + k, w + m + k + 1, w + 2 * m + k, w + 2 * m + k + 1, w + 3 * m + k, w + 2 * m + k + 1, w + 3 * m + k + 1, w + 3 * m + k); } return Uint32Array.from(out); },
  changed: (pose) => clamp(pose.channels.cut, PROGRAM.lap.t0 - 0.2, PROGRAM.lap.t1).toFixed(4),
  positions: (pose, out) => {
    const { lap } = PROGRAM, c = pose.channels.cut, r = BLOCK.grooveWidth / 2, still = { channels: { ringIn: 1, ringUp: 0 } }, L = RING_AROUND, tool = even((c - lap.t0) / (lap.t1 - lap.t0), 0.1) * L, begun = c > lap.t0 - 0.1; let o = 0;
    const put = (s, a, y) => { const w = ringPoint(clamp(s, 0, L - 1e-4), still), q = place([w.x + w.n[0] * a, y, w.z + w.n[2] * a]); out[o++] = q[0]; out[o++] = q[1]; out[o++] = q[2]; };
    const over = Array.from({ length: ACROSS + 1 }, (unused, k) => mix(-r - OVER, r + OVER, k / ACROSS)), hollow = over.map((a) => (begun ? Math.sqrt(Math.max(0, r * r - a * a)) : 0)), first = hollow.map((h) => Math.min(L, tool + h)), last = hollow.map((h) => L - h), low = BLOCK.base[1] - BLOCK.grooveDepth - OVER;
    for (let i = 0; i <= GROOVE_STEPS; i++) over.forEach((a, k) => put(clamp(L * i / GROOVE_STEPS, Math.min(first[k], last[k]), last[k]), a, TOP));
    for (const end of [first.map((v, k) => Math.min(v, last[k])), last]) for (const y of [TOP, low]) over.forEach((a, k) => put(end[k], a, y));
    return out;
  } }, (pose) => (pose.channels.baseOn > 0 && pose.channels.cut < PROGRAM.lap.t1 ? baseAt(pose) : null));
export const baseAt = (pose) => ({ ...HERE, position: shift([pose.channels.baseX, pose.channels.baseUp, 0]) });

// The cutter in its holder, the spindle that turns them and its head: plain, no maker's shape. Drawn from the tip up.
const TOOL = (h) => ({ ...FLAT, o: [0, h, 0] });
// (all of the machine comes and goes sideways with its table and vise, the head sinking on its column as it comes)
const aways = (pose) => -760 * (1 - pose.channels.vise);
const spindle = (pose, turning) => { if (!(pose.channels.mill > 0.001)) return null; const c = pose.channels.cut, tip = cadOf(cutterAt(c)), a = turning ? -pose.channels.spin * Math.PI : 0, up = (1 - pose.channels.mill) * 330; return { position: place([tip[0] + aways(pose), tip[1] + up, tip[2]]), quaternion: [0, 0, Math.sin(a), Math.cos(a)], visible: true, fade: { focus: place([-60, 98.9, 71.8]), near: mix(620, 460, pose.channels.near) * U, far: mix(1300, 900, pose.channels.near) * U } }; };
// (the housing goes, dissolving, as the view comes in: it would stand over the cutter; the column and the guards behind go with it)
const wholeMill = (pose) => 1 - ease(clamp(pose.channels.near / 0.8));
const housed = (pose) => { const at = spindle(pose, false), there = wholeMill(pose); return at && there > 0.002 ? { ...at, opacity: there } : null; };
const tool = (name, slots, make, turning, where = (pose) => spindle(pose, turning)) => { const part = once(make); Object.entries(slots).forEach(([slot, material], k) => own({ name: k ? `${name}: ${slot}` : name, group: name, material, build: () => mesh(part(), slot, shift), ...(where === housed ? { dissolve: true } : {}) }, where)); };
tool('End mill', { flute: steel('#8a9096', 0.8, 0.3), shank: steel('#b4babd', 0.85, 0.26) }, () => {
  // Two flutes, turned round the shank over their length.
  const p = new Part(), n = 20, high = 11, steps = 30, turn = 1.35 * TAU, r = (g) => { const f = Math.abs(((g / Math.PI) % 1 + 1) % 1 - 0.5) * 2; return R * (f > 0.36 ? 1 : 0.62 + 0.38 * (f / 0.36) ** 0.6); };
  p.grid('flute', Array.from({ length: steps + 1 }, (unused, i) => Array.from({ length: n + 1 }, (unused2, k) => { const g = k / n * TAU, a = g + turn * i / steps; return [r(g) * Math.sin(a), high * i / steps, r(g) * Math.cos(a)]; })), true);
  p.cap('flute', TOOL(0), Array.from({ length: n }, (unused, k) => { const g = k / n * TAU; return [r(g) * Math.cos(g), r(g) * Math.sin(g)]; }), [], 0, false);
  p.turned('shank', TOOL(0), [[0, high], [R, high], [R, 24], [0, 24]], { sides: 20 }); return p;
}, true);
tool('Tool holder', { nut: steel('#43494e', 0.55, 0.42), body: steel('#a5abaf', 0.8, 0.32), ring: steel('#a9afb3', 0.6, 0.45) }, () => {
  const p = new Part(), nut = Array.from({ length: 72 }, (unused, k) => { const g = k / 72 * TAU, notch = (k % 12) < 2; return [(notch ? 8.6 : 9.8) * Math.cos(g), (notch ? 8.6 : 9.8) * Math.sin(g)]; });
  p.turned('nut', TOOL(0), [[0, 21.6], [4.4, 21.6], [8.6, 24.4], [8.6, 24.6], [0, 24.6]], { sides: 36 }); p.plate('nut', TOOL(0), nut, [], 24.6, 36, { crease: 20 }); p.turned('body', TOOL(0), [[0, 36], [8.6, 36], [11.5, 41], [11.5, 62], [0, 62]], { sides: 40 });
  p.turned('ring', TOOL(0), [[0, 62], [20, 62], [21, 63], [21, 67], [18.6, 68.4], [18.6, 71.4], [21, 72.8], [21, 77], [0, 77]], { sides: 48 }); return p;
}, true);
const machine = (color, metalness, roughness) => ({ color, metalness, roughness, machine: true });
// The spindle itself, turning: in the close view all that is left of the machine over the holder, grey metal up to the stage's edge.
tool('Spindle sleeve', { sleeve: machine('#c3c9cc', 0.3, 0.5), nose: machine('#b2b9bd', 0.3, 0.5) }, () => { const p = new Part(); p.turned('nose', TOOL(0), [[0, 77.05], [25, 77.05], [26.5, 78.6], [26.5, 87], [25, 88.5], [0, 88.5]], { sides: 56 }); return p.turned('sleeve', TOOL(0), [[0, 88.5], [23, 88.5], [23, 104], [22, 105], [22, 107], [23, 108], [23, 420], [0, 420]], { sides: 56 }); }, true);
tool('Spindle nose', { nose: machine('#7e868b', 0.6, 0.38) }, () => { const p = new Part(); return p.turned('nose', TOOL(0), [[28, 76], [38, 76], [40, 78], [40, 98], [0, 98], [0, 80], [28, 80]], { sides: 56 }); }, false, housed);
const CASTING = machine('#dde0e0', 0, 0.5), SHEETING = machine('#ccd1d2', 0, 0.55), DARK = machine('#3d444a', 0.1, 0.55);
tool('Spindle head', { cast: CASTING, cover: SHEETING, dark: DARK }, () => {
  const p = new Part(), front = 64;
  p.turned('cast', TOOL(0), [[0, 98], [50, 98], [54, 102], [54, 146], [0, 146]], { sides: 64 }); p.turned('dark', TOOL(0), [[0, 146], [51, 146], [51, 150], [0, 150]], { sides: 64 });
  p.plate('cast', FLAT, rounded(-330, -84, front, 84, 16, 6), [], 150, 430, { breakTop: 5, breakBottom: 5 }); p.turned('dark', TOOL(0), [[0, 430], [56, 430], [56, 556], [52, 560], [0, 560]], { sides: 48 });
  // (its front cover with four screws and a louvre)
  p.plate('cover', FRONT, rounded(-60, 176, 60, 404, 8, 5), [], front, front + 3, { breakTop: 0.8 });
  for (const [x, y] of [[-51, 185], [51, 185], [51, 395], [-51, 395]]) p.turned('dark', { ...FRONT, o: [x, y, front + 3] }, [[0, 0], [3.4, 0], [3.4, 1.6], [0, 1.6]], { sides: 16 });
  for (let k = 0; k < 6; k++) p.plate('dark', FRONT, rounded(-34, 306 + 13 * k, 34, 311 + 13 * k, 2.4, 3), [], front + 3, front + 3.5);
  // Two coolant nozzles, jointed, aimed at the cutter.
  for (const a of [-40, 40]) p.bar('dark', [[a * 0.8, 116, 36], [a * 0.92, 98, 44], [a * 0.72, 70, 46], [a * 0.5, 52, 38]], 3.2, { sides: 12 });
  return p;
}, false, housed);
// Behind and round it: the column with its ways, the table's saddle, and a cut-away of the guards that enclose such a mill, their rim dark.
// It stands with the table; it is there while the whole machine is seen, and white, then gone, in the close view.
solid('Mill frame', { cast: CASTING, guard: SHEETING, dark: DARK, way: machine('#a3aaae', 0.7, 0.36) }, () => {
  const p = new Part(), X = [-400, 280], Z = [-345, 250], low = -110, high = 215, sill = -40;
  p.plate('cast', FLAT, rounded(-430, -166, -215, 46, 12, 5), [], -140, 620, { breakTop: 2 });
  for (const x of [-141, 1]) p.plate('way', FRONT, rect(x, 60, x + 20, 620), [], -215, -206); for (let k = 0; k < 40; k++) p.box('dark', [-116, 62 + 14 * k, -215], [-4, 75 + 14 * k, k % 2 ? -207 : -204]);
  p.plate('cast', FLAT, rect(-74, -330, 278, 210), [], -34, -0.1, { breakBottom: 2 }); p.plate('dark', FLAT, rect(-30, -200, 230, 80), [], -84, -34); p.plate('cast', FLAT, rect(-215, -230, 240, 110), [], -140, -84);
  // The guards: behind on both sides of the column, at the sides with a window each, a low sill in front, the floor they stand on.
  p.plate('guard', FLAT, rect(Z[0], X[0], Z[1], X[1]), [], low - 6, low); for (const [a, b] of [[X[0], -166.5], [46.5, X[1]]]) { p.plate('guard', FRONT, rect(a, low, b, high), [], Z[0], Z[0] + 8); p.box('dark', [a, high, Z[0] - 3], [b, high + 10, Z[0] + 11]); }
  p.plate('guard', FRONT, rect(X[0], low, X[1], sill), [], Z[1] - 8, Z[1]); p.box('dark', [X[0], sill, Z[1] - 11], [X[1], sill + 8, Z[1] + 3]);
  const side = [[low, Z[0]], [high, Z[0]], [high, -70], [sill + 8, Z[1]], [low, Z[1]]], window = rounded(20, -300, 165, -110, 18, 5);
  for (const x of [X[0] - 8, X[1]]) { p.plate('guard', SIDE, side, [window], x, x + 8); p.bar('dark', [[x + 4, high, Z[0]], [x + 4, high + 4, -70], [x + 4, sill + 10, Z[1]]], 7, { sides: 10 }); p.bar('dark', [...window, window[0]].map(([y, z]) => [x + 4, y, z]), 5, { sides: 8 }); }
  return p;
}, (pose) => { const there = wholeMill(pose); return pose.channels.vise > 0.001 && there > 0.002 ? { ...HERE, position: shift([aways(pose), 0, 0]), fade: { focus: place([-60, 98.9, 71.8]), near: 620 * U, far: 1300 * U, presence: there } } : null; }, { cast: false });

// The vise that holds the block: jaws on its front and back edges, a few millimetres under its top face; parallels under it. `vise`
// 0 away to the left, 1 in place; `jaw`: how far the front jaw is open, mm.
const VISE = { up: [30, 68.9], jaw: 95.4, wide: [-138, 18] };
const vise = (pose, jaw = 0, near = 112, far = 210) => (pose.channels.vise > 0.001 ? { ...HERE, position: shift([aways(pose), 0, jaw * pose.channels.jaw]), fade: { focus: place([-60, 88, 72]), near: mix(420, near, pose.channels.near) * U, far: mix(900, far, pose.channels.near) * U } } : null);
solid('Vise', { body: machine('#33383b', 0.2, 0.55), bed: machine('#7d8386', 0.75, 0.4) }, () => {
  const p = new Part(), [y0, y1] = VISE.up, [x0, x1] = [-128, 8];
  p.plate('body', FLAT, rounded(-34, x0, 236, x1, 8, 5), [], y0, y1 - 10, { breakTop: 1.2, breakBottom: 1.2 }); for (const [a, b] of [[x0 + 14, x0 + 44], [x1 - 44, x1 - 14]]) p.plate('bed', FLAT, rect(-32, a, 228, b), [], y1 - 10, y1, { breakTop: 0.6 });
  p.plate('body', FLAT, rounded(BLOCK.z[0] - 48, VISE.wide[0] + 4, BLOCK.z[0] - 11, VISE.wide[1] - 4, 4, 4), [], y1 - 10, VISE.jaw - 1, { breakTop: 1.2 });
  for (const x of [x0 - 12, x1 + 12]) p.plate('body', FLAT, rounded(40, x - 13, 120, x + 13, 5, 4), [], y0, y0 + 13, { breakTop: 1 });
  p.bar('bed', [[-60, 50, 228], [-60, 50, 250], [-60, 50, 262]], 9, { sides: 24 }); p.bar('bed', [[-60, 50, 262], [-60, 50, 270], [-60, 50, 278]], 13, { sides: 6 }); return p;
}, (pose) => vise(pose));
solid('Vise jaw, fixed', { plate: steel('#b3b9bc', 0.8, 0.34) }, () => jaw(-1), (pose) => vise(pose));
solid('Vise jaw, moving', { plate: steel('#b3b9bc', 0.8, 0.34), bolt: steel('#3f4447', 0.5, 0.45), body: machine('#33383b', 0.2, 0.55) }, () => { const p = jaw(1); return p.plate('body', FLAT, rounded(BLOCK.z[1] + 11, VISE.wide[0] + 4, BLOCK.z[1] + 62, VISE.wide[1] - 4, 4, 4), [], VISE.up[1] + 0.1, VISE.jaw - 1, { breakTop: 1.2 }); }, (pose) => vise(pose, 1));
function jaw(side) {
  const p = new Part(), z = side < 0 ? [BLOCK.z[0] - 11, BLOCK.z[0] - 0.02] : [BLOCK.z[1] + 0.02, BLOCK.z[1] + 11], face = side < 0 ? z[1] : z[1];
  p.plate('plate', FLAT, rect(z[0], VISE.wide[0], z[1], VISE.wide[1]), [], VISE.up[1] + 0.1, VISE.jaw, { breakTop: 0.5 });
  if (side > 0) for (const x of [-110, -10]) p.turned('bolt', { ...FRONT, o: [x, 80, face] }, [[0, 0.01], [6, 0.01], [6, 0.6], [0, 0.6]], { sides: 24 });
  return p;
}
solid('Parallels', { bar: steel('#c3c8ca', 0.85, 0.24) }, () => { const p = new Part(); for (const z of [BLOCK.z[0] + 3, BLOCK.z[1] - 9]) p.plate('bar', FLAT, rect(z, -134, z + 6, 14), [], VISE.up[1] + 0.05, BLOCK.base[0] - 0.05, { breakTop: 0.4 }); return p; }, (pose) => vise(pose));
solid('Mill table', { top: machine('#83898c', 0.65, 0.46), slot: machine('#4c5154', 0.4, 0.5) }, () => {
  const p = new Part(), x = [-330, 210]; let z = -70; for (let i = 0; i < 6; i++) { p.plate('top', FLAT, rect(z, x[0], z + 44, x[1]), [], 0, 30, { breakTop: 0.8 }); if (i < 5) p.plate('slot', FLAT, rect(z + 44, x[0] + 1, z + 60, x[1] - 1), [], 0, 14); z += 60; } return p;
}, (pose) => vise(pose, 0, 78, 150));

// Chips: small curls thrown off the cutter, one every few hundredths of a second, falling and gone within a second.
const CHIPS = 84, LIFE = 0.75, EVERY = 0.052, noise = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
own({ name: 'Chips', material: steel('#c6cbce', 0.85, 0.3), instances: CHIPS, cast: false,
  build: () => { const n = 7, W = 0.55, p = new Part(); for (const flip of [false, true]) p.grid('chip', Array.from({ length: n + 1 }, (unused, i) => { const g = i / n * 4.1; return [[0.85 * Math.cos(g), -W, 0.85 * Math.sin(g) + (flip ? 0.08 : 0)], [0.85 * Math.cos(g), W, 0.85 * Math.sin(g) + (flip ? 0.08 : 0)]]; }), flip); return mesh(p, 'chip', shift); },
  changed: (pose) => pose.channels.cut.toFixed(4),
  instancesAt: (pose, matrix) => {
    const c = pose.channels.cut, stop = PROGRAM.after; let n = 0;
    for (let i = Math.max(0, Math.floor((c - LIFE) / EVERY)); i * EVERY < Math.min(c, stop) && n < CHIPS; i++) for (let k = 0; k < 4 && n < CHIPS; k++) {
      const born = i * EVERY, age = c - born; if (age <= 0 || age >= LIFE) continue;
      const tip = cutterAt(born); if (tip[2] < 0) continue;
      const g = noise(i, k) * TAU, v = 26 + 70 * noise(i, k + 9), up = 70 + 90 * noise(i, k + 17), p0 = cadOf([tip[0], tip[1], Math.min(tip[2], 1.5)]), p = place([p0[0] + v * Math.cos(g) * age, p0[1] + 1 + up * age - 330 * age * age, p0[2] + v * Math.sin(g) * age]);
      const size = (0.7 + 0.7 * noise(i, k + 23)) * clamp(age / 0.05) * clamp((LIFE - age) / 0.16), a = age * (5 + 9 * noise(i, k + 31)) + g, axis = unit([noise(i, k + 41) - 0.5, noise(i, k + 43) - 0.5, noise(i, k + 47) - 0.5]), s = Math.sin(a / 2), [x, y, z, w] = [axis[0] * s, axis[1] * s, axis[2] * s, Math.cos(a / 2)], o = 16 * n++;
      matrix[o] = (1 - 2 * (y * y + z * z)) * size; matrix[o + 1] = 2 * (x * y + z * w) * size; matrix[o + 2] = 2 * (x * z - y * w) * size; matrix[o + 3] = 0; matrix[o + 4] = 2 * (x * y - z * w) * size; matrix[o + 5] = (1 - 2 * (x * x + z * z)) * size; matrix[o + 6] = 2 * (y * z + x * w) * size; matrix[o + 7] = 0;
      matrix[o + 8] = 2 * (x * z + y * w) * size; matrix[o + 9] = 2 * (y * z - x * w) * size; matrix[o + 10] = (1 - 2 * (x * x + y * y)) * size; matrix[o + 11] = 0; matrix[o + 12] = p[0]; matrix[o + 13] = p[1]; matrix[o + 14] = p[2]; matrix[o + 15] = 1;
    }
    return n;
  } }, (pose) => (pose.channels.mill > 0.5 && pose.channels.cut > 0 && pose.channels.cut < PROGRAM.after + LIFE ? HERE : null));

// ---- the infrared thermometer: a plain pistol shape, a blank display, no maker's shape, colours or lettering ----
// It aims along the outlet's axis (to the right). `thermometer` 0 away to the left, 1 on its place before the outlet.
export const SIGHT = Object.freeze({ y: 62.585, z: 71.825, lens: -238, fins: -110.4, ring: 11 });
const gun = (pose) => (pose.channels.thermometer > 0.001 ? { ...HERE, position: shift([-430 * (1 - pose.channels.thermometer), -26 * (1 - pose.channels.thermometer), 0]) } : null);
solid('Thermometer', { shell: paint('#8b9195', 0.55), grip: paint('#838a8e', 0.7), nose: paint('#1d1f21', 0.45), display: paint('#17191b', 0.35), trigger: paint('#24272a', 0.5) }, () => {
  const p = new Part(), { y, z, lens } = SIGHT, F = { o: [lens, y, z], u: [0, 1, 0], v: [0, 0, 1], w: [1, 0, 0] }, X = (v) => lens + v;
  // The barrel, its nose with the lens set back in it.
  p.plate('shell', FRONT, [[X(-118), y - 13], [X(-112), y - 20], [X(-20), y - 20], [X(-9), y - 15], [X(-9), y + 15], [X(-20), y + 19], [X(-84), y + 24], [X(-114), y + 21], [X(-118), y + 14]], [], z - 17, z + 17, { breakTop: 3, breakBottom: 3 });
  p.turned('nose', F, [[0, -9.5], [16.5, -9.5], [17.5, -8], [17.5, -1.2], [16.3, 0], [10, 0], [9, -5], [0, -5]], { sides: 40 });
  p.turned('display', F, [[0, -5], [7.4, -5], [6.2, -3.9], [0, -3.2]], { sides: 32 });
  // The grip leans back, the trigger in front of it.
  const lean = [[X(-101), y - 18], [X(-124), y - 104], [X(-118), y - 111], [X(-84), y - 114], [X(-79), y - 108], [X(-66), y - 40], [X(-52), y - 18]];
  p.plate('grip', FRONT, lean, [], z - 14.5, z + 14.5, { breakTop: 3.4, breakBottom: 3.4 });
  p.plate('trigger', FRONT, [[X(-62), y - 19], [X(-58), y - 34], [X(-63), y - 47], [X(-57), y - 45], [X(-51), y - 33], [X(-50), y - 19]], [], z - 5, z + 5, { breakTop: 1, breakBottom: 1 });
  // The display at the back, facing the hand that is not there: blank.
  const back = frame([X(-118.2), y + 1, z], [0, 0.985, 0.0001], [0, 0, 1]); p.plate('display', back.w[0] < 0 ? back : { ...back, u: back.v, v: back.u, w: mul(back.w, -1) }, rounded(-10, -12, 11, 12, 2, 3), [], 0, 0.7, { breakTop: 0.3 });
  return p;
}, gun);
