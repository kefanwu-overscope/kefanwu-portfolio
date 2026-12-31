// HEAVY DUTY (aura): the works one drives through, as plain numbers. The rules (aura-core.js) push against it, the way finder reads it, and tools/studio-play-20270119/aura-world.py builds and lights the picture from the same list.
// Rules only: no THREE, no DOM, no clock, no Math.random.
// Seen from above with x to the right and z down; metres; y up. Forward at heading h is (sin h, cos h), to the left (cos h, -sin h). Every place here is made up for play.

const box = (k, x, z, w, d, h, more) => Object.freeze({ k, x, z, w, d, h, y: 0, ...more });
export const EDGE = Object.freeze({ x: [-34, 34], z: [-20, 21.5] }), DOCK = 0.6;                       // the store's floor lies this much over the yard, as a lorry's bed does
export const HALLS = Object.freeze({ shop: Object.freeze({ x: [-34, -10], z: [-18, 18], y: 0, high: 6.4 }), store: Object.freeze({ x: [14, 34], z: [-18, 8], y: DOCK, high: 6.4 }), pit: Object.freeze({ x: [17, 34], z: [11, 21.5], y: 0, high: 4.2 }) });
export const RAMP = Object.freeze({ x: [6.6, 12.8], z: [-13.8, -10.2] });
const T = 0.3, wall = (x, z, w, d, high, base = 0) => box('wall', x, z, w, d, base + high, { y: base });
// a wall along z at x, from z0 to z1, with gaps [from, to]
const alongZ = (x, z0, z1, gaps, high) => { const out = []; let at = z0; for (const [a, b] of [...gaps, [z1, z1]]) { if (a > at) out.push(wall(x, (at + a) / 2, T, a - at, high)); at = b; } return out; };
export const GATES = Object.freeze([ // the roller doors: which way they lie, how wide; `turn` takes part of the round of one door, so that of the two of the workshop one is always open
  { name: 'north', x: -10, z: -11.8, w: 4, high: 3.1, phase: 0 }, { name: 'south', x: -10, z: 10, w: 4, high: 3.1, phase: 0.5 },
].map(Object.freeze));
export const ROUND = 17, WARN = 1.6, SHUTS = 0.9, SHUT = 4.0;                                          // s: a door's whole round; the lamp before it moves; its way down (and up again); how long it stays shut
const rack = (x, z, w, base = DOCK) => box('rack', x, z, w, 1.2, base + 4.4, { y: base });
// the four posts in the yard that carry a hoist over a square; indoors the hoists hang from the roof
export const JIBS = Object.freeze({ b: [3.2, 15.2], c: [7.2, 2.2], h: [-6.4, 20.4], i: [4.2, 20.4] });
export const BOXES = Object.freeze([
  // the workshop
  wall(-34, 0, T, 36, 6.4), wall(-22, -18, 24, T, 6.4), wall(-22, 18, 24, T, 6.4), ...alongZ(-10, -18, 18, [[-13.8, -9.8], [8, 12]], 6.4),
  box('mill', -21.6, -3.6, 3.6, 2.3, 2.3), box('mill', -15.8, -3.6, 3.6, 2.3, 2.3, { hue: 1 }), box('lathe', -21.8, 0.9, 3.8, 1.3, 1.5), box('bench', -15.6, 0.9, 3.6, 1.2, 0.95),
  box('column', -26, -7.2, 0.35, 0.35, 6.4), box('column', -18.4, -7.2, 0.35, 0.35, 6.4), box('column', -26, 6.6, 0.35, 0.35, 6.4), box('column', -18.4, 6.6, 0.35, 0.35, 6.4),
  box('booth', -26.6, -10.4, 3.4, 0.9, 1.9), box('cabinet', -17.2, -17.3, 6, 0.8, 1.9), box('cabinet', -29, 17.35, 4.8, 0.8, 1.9, { hue: 1 }), box('bench', -20, 17.2, 4.4, 1.0, 0.95), box('pallet', -13.0, -16.6, 1.3, 1.3, 1.5, { hue: 2 }),
  box('stock', -21.2, 13.4, 3.2, 1.3, 1.3), box('pallet', -26.4, 11.6, 1.25, 1.25, 1.35), box('pallet', -13.1, 16.4, 1.25, 1.25, 1.7, { hue: 1 }), box('cabinet', -33.3, 6.8, 0.8, 4.4, 1.9), box('bench', -33.2, -7.6, 1.0, 5, 0.95), box('pallet', -14.3, 5.3, 1.25, 1.25, 1.1, { hue: 1 }),
  // the store, on its high floor
  box('floor', 24, -5, 20, 26, DOCK), box('floor', 13.4, -12, 1.2, 3.6, DOCK), wall(34, -5, T, 26, 6.4 + DOCK), wall(24, -18, 20, T, 6.4 + DOCK), wall(24, 8, 20, T, 6.4 + DOCK), ...alongZ(14, -18, 8, [[-13.6, -10.4], [-4.2, -1.0], [2.2, 5.4]], 6.4 + DOCK),
  rack(23.6, -17.1, 11), rack(23.8, -9.4, 9.6), rack(22.6, -5.1, 12), rack(22.6, 0.0, 12), box('pallet', 20.6, -15.7, 1.25, 1.25, DOCK + 1.2, { y: DOCK }), box('pallet', 25.4, -11.6, 1.25, 1.25, DOCK + 1.5, { y: DOCK, hue: 1 }), box('pallet', 18, 7.0, 1.25, 1.25, DOCK + 1.3, { y: DOCK, hue: 2 }), box('pallet', 20, 7.0, 1.25, 1.25, DOCK + 1.7, { y: DOCK }), box('pallet', 26, 7.0, 1.25, 1.25, DOCK + 1.4, { y: DOCK, hue: 1 }), box('pallet', 32.8, 1.6, 1.25, 1.25, DOCK + 1.6, { y: DOCK }), box('pallet', 32.9, -8.4, 1.25, 1.25, DOCK + 1.3, { y: DOCK, hue: 2 }),
  // the yard
  ...Object.values(JIBS).map(([x, z]) => box('jib', x, z, 0.32, 0.32, 4.7)), box('rail', 10, -13.95, 6.8, 0.16, 1.0), box('rail', 10, -10.05, 6.8, 0.16, 1.0), box('container', 1.2, -17.9, 6.1, 2.44, 2.6), box('container', 8.6, -17.9, 6.1, 2.44, 5.2, { hue: 1 }), box('container', 4.4, -5.4, 6.1, 2.44, 2.6, { hue: 2 }), box('container', -3.9, 2.4, 2.44, 6.1, 2.6, { hue: 3 }),
  box('pallet', -8.6, -5.4, 1.25, 1.25, 1.1), box('pallet', -8.6, -3.9, 1.25, 1.25, 1.6, { hue: 2 }), box('drums', -8.7, 14.4, 1.2, 1.2, 0.9), box('drums', 12.9, 0.6, 1.2, 1.2, 0.9, { hue: 1 }), box('barrier', 6.6, 8.6, 2.4, 0.5, 0.85), box('barrier', -0.2, 8.6, 2.4, 0.5, 0.85, { hue: 1 }), box('skip', 11.9, 19.4, 3.4, 1.8, 1.4), box('pallet', -4.2, -18.6, 1.25, 1.25, 1.2, { hue: 1 }), box('lamp', -0.4, -9.2, 0.24, 0.24, 6), box('lamp', 10.9, 9.9, 0.24, 0.24, 6), box('lamp', -9.1, 19.6, 0.24, 0.24, 6),
  wall(3.5, -19.9, 27, 0.2, 2.2), wall(3.5, 21.5, 27, 0.2, 2.2), wall(-10, -18.95, 0.2, 1.9, 2.2), wall(14, -18.95, 0.2, 1.9, 2.2), wall(-10, 19.75, 0.2, 3.5, 2.2), wall(33.9, 9.5, 0.2, 3, 2.2),
  // the race car's own bay
  wall(17, 11.9, T, 1.8, 4.2), wall(17, 20.3, T, 2.4, 4.2), wall(25.5, 21.5, 17, T, 4.2), wall(34, 16.25, T, 10.5, 4.2), wall(25.5, 11, 17, T, 4.2), box('cabinet', 21.5, 11.6, 5, 0.8, 1.9), box('bench', 28.6, 11.75, 4.4, 1.0, 0.95), box('tyres', 32.9, 19.9, 1.3, 1.6, 1.3), box('tyres', 20, 20.6, 2.4, 0.9, 1.3),
]);
export const PUDDLES = Object.freeze([[-5.4, 11.2, 2.6, 1.7], [3.9, -11.6, 2.1, 1.5], [-13.0, 11.0, 1.9, 1.2], [9.6, 13.2, 1.8, 1.3], [-28.4, -6.2, 1.3, 1.7]].map(Object.freeze)); // x, z, half its length along x and z
export const CONES = Object.freeze([[-7.4, 12.9], [-3.2, 13.2], [-2.6, 9.6], [1.6, -10.4], [5.4, -9.9], [-14.6, 12.6], [-11.6, 12.5], [7.8, 14.8], [11.5, 14.6], [27.5, -14.2], [27.5, -10.4], [15.6, 12.9], [15.6, 19.1]].map(Object.freeze));
// where the run begins, x, z and heading: straight before the first load, with nothing between, so that whoever only holds GO gets it; and once it is on the deck, the door lies ahead
export const START = Object.freeze([-30.7, -9, 0.116]);
// where a load is taken and where it goes
export const STATIONS = Object.freeze({ a: [-29.6, 0.4], b: [3.2, 12.6], c: [9.4, 3.6], d: [-30.4, -14.2], e: [-22.4, -14.6], f: [31.2, -14.6], g: [31.0, -2.6], h: [-6.4, 17.2], i: [4.2, 17.6], j: [-30.4, 12.4], pit: [25.6, 16.2] });
// driverless trucks: a closed way of straight pieces, and how fast (the speed is the game's)
export const TRUCKS = Object.freeze([
  { way: [[0.2, -8.4], [0.2, 6.6], [10.4, 6.6], [10.4, -8.4]], speed: 1.9, from: 6 }, { way: [[17.4, -12.9], [30.2, -12.9], [30.2, -7.2], [17.4, -7.2]], speed: 1.7, from: 24 }, { way: [[-25, -6.4], [-12.2, -6.4], [-12.2, 3.6], [-25, 3.6]], speed: 1.8, from: 4 },
].map(Object.freeze));
export const TRUCK = Object.freeze({ long: 2.3, wide: 1.0, high: 2.1, round: 1.1 });

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), inside = (x, z, { x: [x0, x1], z: [z0, z1] }) => x > x0 && x < x1 && z > z0 && z < z1;
export const ground = (x, z) => (x >= HALLS.store.x[0] && inside(x, z, { x: [13.99, 35], z: HALLS.store.z }) ? DOCK : z > RAMP.z[0] && z < RAMP.z[1] && x > RAMP.x[0] && x < 14 ? DOCK * clamp((x - RAMP.x[0]) / (RAMP.x[1] - RAMP.x[0]), 0, 1) : 0);
export const slope = (x, z) => (z > RAMP.z[0] && z < RAMP.z[1] && x > RAMP.x[0] && x < RAMP.x[1] ? DOCK / (RAMP.x[1] - RAMP.x[0]) : 0); // towards x
export const wetAt = (x, z) => PUDDLES.some(([a, b, w, d]) => ((x - a) / w) ** 2 + ((z - b) / d) ** 2 < 1);
export const roofed = (x, z) => Object.values(HALLS).some((hall) => inside(x, z, hall));
// how far a door is down, 0 open to 1 shut, and whether its lamp turns
export function gateAt(gate, time, offset = 0) {
  const t = (((time + offset) / ROUND + gate.phase) % 1) * ROUND, open = ROUND - WARN - 2 * SHUTS - SHUT, down = t - open - WARN;
  return { shut: down < 0 ? 0 : down < SHUTS ? down / SHUTS : down < SHUTS + SHUT ? 1 : 1 - (down - SHUTS - SHUT) / SHUTS, warns: t > open, soon: t > open && down < SHUTS };
}
// where a truck is after s metres of its way: its corners are quarter rounds
const LAID = TRUCKS.map(({ way }) => {
  const r = TRUCK.round, parts = []; let long = 0; const n = way.length, dir = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l, l]; };
  for (let k = 0; k < n; k++) { const a = way[k], b = way[(k + 1) % n], c = way[(k + 2) % n], [ux, uz, l] = dir(a, b), [vx, vz] = dir(b, c), straight = l - 2 * r, x = a[0] + ux * r, z = a[1] + uz * r; parts.push({ from: long, long: straight, x, z, ux, uz }); long += straight; const arc = r * Math.PI / 2, side = Math.sign(ux * vz - uz * vx); parts.push({ from: long, long: arc, cx: b[0] - ux * r + vx * r, cz: b[1] - uz * r + vz * r, ux, uz, vx, vz, side }); long += arc; }
  return { parts, long };
});
export const roundOf = (k) => LAID[k].long;
export function truckAt(k, s) {
  const { parts, long } = LAID[k]; s = ((s % long) + long) % long; const p = parts.findLast((one) => one.from <= s), u = s - p.from;
  if (p.x !== undefined) return { x: p.x + p.ux * u, z: p.z + p.uz * u, h: Math.atan2(p.ux, p.uz) };
  const a = u / TRUCK.round, c = Math.cos(a), n = Math.sin(a), r = TRUCK.round; return { x: p.cx - p.vx * r * c + p.ux * r * n, z: p.cz - p.vz * r * c + p.uz * r * n, h: Math.atan2(p.ux * c + p.vx * n, p.uz * c + p.vz * n) };
}

// ---- the way: how far it is from everywhere to a place, on a grid; drops from the dock are allowed downwards only
export const CELL = 0.4, NX = Math.ceil((EDGE.x[1] - EDGE.x[0]) / CELL), NZ = Math.ceil((EDGE.z[1] - EDGE.z[0]) / CELL);
const at = (x, z) => clamp(Math.floor((z - EDGE.z[0]) / CELL), 0, NZ - 1) * NX + clamp(Math.floor((x - EDGE.x[0]) / CELL), 0, NX - 1), middle = (i) => [EDGE.x[0] + ((i % NX) + 0.5) * CELL, EDGE.z[0] + (Math.floor(i / NX) + 0.5) * CELL];
let room = null, tall = null, walls = null; // the way to the next thing that stands there, in every cell (m); the same for what is higher than a camera; for walls alone, which a camera must not look through
function measure(boxes) { const out = new Float32Array(NX * NZ); for (let i = 0; i < out.length; i++) { const [x, z] = middle(i); let best = 9; for (const b of boxes) { const dx = Math.max(0, Math.abs(x - b.x) - b.w / 2), dz = Math.max(0, Math.abs(z - b.z) - b.d / 2), l = Math.hypot(dx, dz); if (l < best) best = l; } out[i] = best; } return out; }
export const roomAt = (x, z) => { room ??= measure(BOXES.filter((b) => b.k !== 'floor')); return x < EDGE.x[0] || x > EDGE.x[1] || z < EDGE.z[0] || z > EDGE.z[1] ? 0 : room[at(x, z)]; };
export const viewAt = (x, z) => { tall ??= measure(BOXES.filter((b) => b.h - b.y > 1.7)); return x < EDGE.x[0] || x > EDGE.x[1] || z < EDGE.z[0] || z > EDGE.z[1] ? 0 : tall[at(x, z)]; };
export const wallAt = (x, z) => { walls ??= measure(BOXES.filter((b) => b.k === 'wall' && b.h - b.y > 1.7)); return x < EDGE.x[0] || x > EDGE.x[1] || z < EDGE.z[0] || z > EDGE.z[1] ? 0 : walls[at(x, z)]; };
const SIDES = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]], FIELDS = new Map();
export function fieldTo(name, loaded = false) { // metres (a narrow place counts as longer) from every cell to that station
  const key = `${name}${loaded}`; if (FIELDS.has(key)) return FIELDS.get(key); roomAt(0, 0);
  const far = new Float64Array(NX * NZ).fill(1e9), heap = [], up = (i) => ground(...middle(i)), cost = (i) => { const r = room[i]; return r < 0.52 ? 1e6 : 1 + 2.6 * Math.max(0, 1.5 - r) ** 2; };
  const push = (d, i) => { heap.push([d, i]); let k = heap.length - 1; while (k) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { let c = 2 * k + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[k][0] <= heap[c][0]) break; [heap[c], heap[k]] = [heap[k], heap[c]]; k = c; } } return top; };
  const start = at(...STATIONS[name]); far[start] = 0; push(0, start);
  while (heap.length) { const [d, i] = pop(); if (d > far[i]) continue; const cx = i % NX, cz = Math.floor(i / NX), high = up(i); for (const [dx, dz, l] of SIDES) { const x = cx + dx, z = cz + dz; if (x < 0 || z < 0 || x >= NX || z >= NZ) continue; const j = z * NX + x, c = cost(j); if (c > 1e5) continue; const rise = high - up(j); if (rise > 0.2) continue; /* (from j to i: not up a step) */ const to = d + l * CELL * c + (rise < -0.2 ? (loaded ? 14 : 1) : 0); if (to < far[j]) { far[j] = to; push(to, j); } } }
  FIELDS.set(key, far); return far;
}
// the way from here to that station: points a step apart, smoothed
export function wayTo(name, x, z, loaded = false, step = 0.5, most = 400) {
  const far = fieldTo(name, loaded); let i = at(x, z); if (far[i] > 1e8) { let best = i, near = 1e9; const cx = i % NX, cz = Math.floor(i / NX); for (let dz = -4; dz <= 4; dz++) for (let dx = -4; dx <= 4; dx++) { const a = cx + dx, b = cz + dz; if (a < 0 || b < 0 || a >= NX || b >= NZ) continue; const j = b * NX + a, l = dx * dx + dz * dz; if (far[j] < 1e8 && l < near) { near = l; best = j; } } i = best; }
  const raw = [[x, z]]; for (let k = 0; k < 900 && far[i] > 0; k++) { const cx = i % NX, cz = Math.floor(i / NX); let best = i, low = far[i]; for (const [dx, dz] of SIDES) { const a = cx + dx, b = cz + dz; if (a < 0 || b < 0 || a >= NX || b >= NZ) continue; const j = b * NX + a; if (far[j] < low) { low = far[j]; best = j; } } if (best === i) break; i = best; raw.push(middle(i)); } raw.push([...STATIONS[name]]);
  let line = raw; for (let turn = 0; turn < 14; turn++) line = line.map((p, k) => { if (!k || k === line.length - 1) return p; const a = line[k - 1], b = line[k + 1], q = [(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4]; return roomAt(q[0], q[1]) >= Math.min(0.8, roomAt(p[0], p[1])) ? q : p; });
  const out = [line[0]]; let left = step; for (let k = 1; k < line.length && out.length < most; k++) { let [ax, az] = line[k - 1]; const [bx, bz] = line[k]; let l = Math.hypot(bx - ax, bz - az); while (l >= left && l > 0) { const u = left / l; ax += (bx - ax) * u; az += (bz - az) * u; out.push([ax, az]); l -= left; left = step; } left -= l; } out.push([...STATIONS[name]]); return out;
}
// the errands in their order, for whoever only wants to know where to go: load k, before or after it is on the deck
const ERRANDS = [['a', 'b'], ['c', 'd'], ['e', 'f'], ['g', 'h'], ['i', 'j'], ['a', 'pit']];
export const LOADS_AT = (k, loaded) => ERRANDS[k]?.[loaded ? 1 : 0] ?? null;
