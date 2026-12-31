// The cone course of the steering project's game: a closed lap on open tarmac, driven three times without a stop. Where the road runs, where its cones stand, which way
// through, and the easy line. Data and plain geometry only: no three.js, no page, no clock. Metres, x and y with y to the LEFT of x, headings in radians counter-clockwise, as in race-core.js.
// The course is ours, made for play, and it is drawn DRAWN times its true size: all metres in this file and in the rules are metres as drawn. At its true size it is a lap of 575 m with the
// parts of a formula student autocross or endurance course (Formula SAE rules, a public document: straights of 45 to 77 m, slaloms, hairpins from 9 m outside diameter, at least 3.5 m
// wide), with longer gaps in its slalom and one longer straight, because it is taken fast.
// How to read it, and how to change it: tools/studio-play-20270119/steering.md.

export const LAPS = 3;
// The same time over a course drawn larger is a higher speed over the drawn ground. What a dial or a word says is the speed for the course at its true size: shown() in steering-core.js.
export const DRAWN = 1.5;
// ['on', metres] straight on; ['left' | 'right', radius of the middle in metres, degrees]. The car stands at the beginning of the first piece before the start.
// Whoever changes a piece must close the lap again: the tests say how far its end lies from its beginning.
export const ROAD = Object.freeze([
  ['on', 215],                   // past the start and through the fast slalom
  ['left', 43.3, 205],           // the sweeper
  ['on', 24.5],
  ['right', 37.8, 42],           // the kink, and into
  ['on', 93],                    // the offset gates, taken at speed
  ['right', 26.7, 48],           // the chicane, right
  ['left', 26.7, 48],            // and left
  ['on', 12],
  ['left', 34.4, 66],            // the last bend before
  ['on', 122.28],                // the run
  ['left', 16.1, 131],           // the hairpin
  ['on', 90.17],                 // and back to the start
]);
// What stands on it. at: metres from the beginning of the piece named by its number; share: the same as a share of it. Two kinds of gates:
//   half   two cones, `half` metres to each side of the way through; aside: that way lies so far left (+) or right (-) of the road's middle
//   pass   one cone on the road's middle; the way through is to its left (+1) or right (-1)
// name: the part of the course it belongs to. A part costs its penalty once a lap, however many of its gates are missed (as a slalom does in the real event).
// The first one is the start and the finish of every lap.
const FAST = 2.7, HALF = 2.5, BEND = 2.6; // m from the way through to a cone: the faster the car comes, the wider
const bend = (piece, name, shares, half = BEND, aside = 0) => shares.map((share) => ({ piece, share, name, half, aside }));
export const GATES = Object.freeze([
  { piece: 0, at: 11, name: 'start', half: FAST }, { piece: 0, at: 42, name: 'start', half: FAST, aside: 1.3 },
  ...[73, 99.5, 126, 152.5, 179].map((at, k) => ({ piece: 0, at, name: 'slalom', pass: k % 2 ? -1 : 1 })),
  { piece: 0, at: 203.5, name: 'slalom', half: HALF, aside: -1.2 },
  ...bend(1, 'sweeper', [0.2, 0.42, 0.64, 0.86]), { piece: 2, at: 12, name: 'sweeper', half: HALF },
  ...bend(3, 'offset', [0.6]), { piece: 4, at: 12, name: 'offset', half: 2.4, aside: -2.5 }, { piece: 4, at: 45.5, name: 'offset', half: 2.4, aside: 2.7 }, { piece: 4, at: 79, name: 'offset', half: 2.4, aside: -2.1 },
  ...bend(5, 'chicane', [0.55]), ...bend(6, 'chicane', [0.5]), { piece: 7, at: 9, name: 'chicane', half: HALF, aside: -0.9 },
  ...bend(8, 'run', [0.6]), { piece: 9, at: 19, name: 'run', half: FAST, aside: -2.3 }, { piece: 9, at: 62, name: 'run', half: FAST, aside: -0.8 },
  { piece: 9, at: 111, name: 'hairpin', half: FAST, aside: -1.4 }, ...bend(10, 'hairpin', [0.2, 0.55, 0.9], 2.9),
  { piece: 11, at: 59, name: 'last straight', half: FAST, aside: -2.5 },
]);

const STEP = 0.5, SOFT = 3.8;  // m between the points of the road; m over which the end of a bend is evened out
const RAD = Math.PI / 180, turn = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const clamp = (v, low, high) => (v < low ? low : v > high ? high : v), round = (k, n) => ((k % n) + n) % n;
export const PASS = 1.85;      // m beside a slalom cone: the middle of the way past it, and about where the easy line goes
const KEEP = 1.75;             // m the easy line stays off the cones of a gate: half the car, the foot of the cone and 0.6 m

// A closed line of points: place, heading and bend (1/radius, plus to the left) at a distance s along it, `aside` metres to its left. s may be any number: after a lap it goes on counting.
function lineOf(points) {
  const n = points.length, heading = new Float64Array(n), bends = new Float64Array(n), at = new Float64Array(n + 1), p = (k) => points[round(k, n)];
  for (let k = 0; k < n; k++) { const a = p(k), b = p(k + 1), c = p(k - 1); at[k + 1] = at[k] + Math.hypot(b[0] - a[0], b[1] - a[1]); heading[k] = Math.atan2(b[1] - c[1], b[0] - c[0]); }
  for (let k = 0; k < n; k++) { const a = round(k - 1, n), b = (k + 1) % n; bends[k] = turn(heading[b] - heading[a]) / ((at[k + 1] - at[k]) + (at[a + 1] - at[a])); }
  const length = at[n], place = (s) => { s -= length * Math.floor(s / length); let k = Math.min(n - 1, Math.floor(s / length * n)); while (k > 0 && at[k] > s) k--; while (k < n - 1 && at[k + 1] <= s) k++; return [k, clamp((s - at[k]) / (at[k + 1] - at[k]), 0, 1)]; };
  return Object.freeze({ points, closed: true, length, heading, bends, place,
    at(s, aside = 0, out = {}) {
      const [k, u] = place(s), j = (k + 1) % n, a = points[k], b = points[j], h = heading[k] + turn(heading[j] - heading[k]) * u;
      out.x = a[0] + (b[0] - a[0]) * u - Math.sin(h) * aside; out.y = a[1] + (b[1] - a[1]) * u + Math.cos(h) * aside; out.heading = h; out.bend = bends[k] + (bends[j] - bends[k]) * u; return out;
    },
    // where a place lies: s along the line and how far to its left, looked for near `from` (the course passes itself, and laps go on counting; a car is where it was)
    find(x, y, from = null, reach = 9) {
      let first = 0, many = n, laps = 0; if (from !== null) { first = place(from)[0] - Math.ceil(reach / length * n); many = 2 * Math.ceil(reach / length * n) + 1; laps = Math.floor(from / length); }
      let best = Infinity, s = 0, aside = 0; for (let i = first; i < first + many; i++) { const k = round(i, n), [ax, ay] = points[k], [bx, by] = p(k + 1), lx = bx - ax, ly = by - ay, long = at[k + 1] - at[k], u = clamp(((x - ax) * lx + (y - ay) * ly) / (long * long), 0, 1), dx = x - ax - lx * u, dy = y - ay - ly * u, d = dx * dx + dy * dy; if (d < best) { best = d; s = (laps + Math.floor(i / n)) * length + at[k] + long * u; aside = (lx * dy - ly * dx) / long; } }
      return [s, aside];
    } });
}
// The road's middle, laid piece by piece with the ends of its bends evened out. What its end misses its beginning by is shared out over the whole lap.
export function lay(pieces = ROAD) {
  const starts = []; let whole = 0; for (const [kind, size, degrees] of pieces) { const long = kind === 'on' ? size : size * degrees * RAD; starts.push([whole, long, kind === 'on' ? 0 : (kind === 'left' ? 1 : -1) / size]); whole += long; }
  const n = Math.round(whole / STEP), gap = whole / n, sharp = new Float64Array(n), reach = Math.ceil(3 * SOFT / gap), weights = []; for (const [from, long, bend] of starts) for (let k = Math.floor(from / gap); k * gap < from + long && k < n; k++) sharp[k] += bend * Math.max(0, Math.min((k + 1) * gap, from + long) - Math.max(k * gap, from)) / gap;
  let sum = 0; for (let k = -reach; k <= reach; k++) { const w = Math.exp(-0.5 * (k * gap / SOFT) ** 2); weights.push(w); sum += w; }
  const points = []; let x = 0, y = 0, h = 0; for (let k = 0; k < n; k++) { let bend = 0; for (let i = -reach; i <= reach; i++) bend += sharp[round(k + i, n)] * weights[i + reach] / sum; points.push([x, y]); h += bend * gap / 2; x += Math.cos(h) * gap; y += Math.sin(h) * gap; h += bend * gap / 2; }
  points.forEach((one, k) => { one[0] -= x * k / n; one[1] -= y * k / n; }); return { points, starts, whole, open: Math.hypot(x, y), end: [x, y], turned: h / RAD };
}

// The easy line: the least bent one that keeps clear of every cone (each point moved to where a thin springy strip would lie, over and over; as in race-course.js).
const NODE = 3.1, FREE = 5.2; // m between its points while it is looked for; m from the road's middle it may go where no gate says otherwise
function strip(line, gates) {
  const n = Math.round(line.length / NODE), gap = line.length / n, middle = [], side = [], low = new Float64Array(n).fill(-FREE), high = new Float64Array(n).fill(FREE), aside = new Float64Array(n), out = {};
  for (let i = 0; i < n; i++) { line.at(i * gap, 0, out); middle.push([out.x, out.y]); side.push([-Math.sin(out.heading), Math.cos(out.heading)]); }
  for (const { s, clear } of gates) for (const i of [Math.floor(s / gap), Math.ceil(s / gap)]) { const k = i % n; low[k] = Math.max(low[k], clear[0]); high[k] = Math.min(high[k], clear[1]); }
  for (let i = 0; i < n; i++) aside[i] = clamp(0, low[i], high[i]); const xy = middle.map(([x, y], i) => [x + side[i][0] * aside[i], y + side[i][1] * aside[i]]);
  for (let r = 0; r < 1400; r++) for (let i = 0; i < n; i++) {
    const a = xy[(i + n - 2) % n], b = xy[(i + n - 1) % n], c = xy[(i + 1) % n], d = xy[(i + 2) % n], [x, y] = middle[i], [nx, ny] = side[i];
    const goal = ((4 * (b[0] + c[0]) - a[0] - d[0]) / 6 - x) * nx + ((4 * (b[1] + c[1]) - a[1] - d[1]) / 6 - y) * ny;
    aside[i] = clamp(aside[i] + (goal - aside[i]) * 1.6, low[i], high[i]); xy[i][0] = x + nx * aside[i]; xy[i][1] = y + ny * aside[i];
  }
  return (s) => { const f = round(s / gap, n), k = Math.floor(f), u = f - k, [a, b, c, d] = [-1, 0, 1, 2].map((i) => aside[round(k + i, n)]); return b + u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a))) / 2; }; // (a smooth curve through them)
}

// { road, length, laps, gates, cones, parts, route, routeOf, start, finish }
//   gates[i]  one lap of them; s, x, y, heading (across it), low and high: the opening, metres left of the road's middle; to: the middle of its way through, the same; pass, half, name, part (its number), cones
//   cones[i]  x, y, gate
//   route     the easy line, the same kind of line as the road; routeOf(s) the metres along it for metres along the road (any lap)
export function build(pieces = ROAD, list = GATES) {
  const { points, starts, whole } = lay(pieces), line = lineOf(points), scale = line.length / whole, gates = [], cones = [], parts = [], out = {};
  for (const { piece, at, share, name, half = 0, aside = 0, pass = 0 } of list) {
    const [from, long] = starts[piece], s = (from + (at ?? share * long)) * scale; line.at(s, 0, out); if (!parts.includes(name)) parts.push(name);
    const low = pass ? (pass > 0 ? 0 : -7) : aside - half, high = pass ? (pass > 0 ? 7 : 0) : aside + half, clear = pass ? [low + (pass > 0 ? PASS - 0.1 : 1.9), high - (pass > 0 ? 1.9 : PASS - 0.1)] : [Math.min(aside, low + KEEP), Math.max(aside, high - KEEP)];
    const gate = { index: gates.length, s, x: out.x, y: out.y, heading: out.heading, name, part: parts.indexOf(name), pass, half, cones: [], to: pass ? pass * PASS : aside, low, high, clear };
    for (const side of pass ? [0] : [high, low]) { line.at(s, side, out); gate.cones.push(cones.length); cones.push(Object.freeze({ x: out.x, y: out.y, gate: gate.index })); }
    gates.push(Object.freeze(gate));
  }
  const find = strip(line, gates), n = points.length, route = lineOf(points.map((unused, k) => { const s = k * line.length / n; line.at(s, find(s), out); return [out.x, out.y]; })), along = new Float64Array(n + 1);
  for (let k = 0; k < n; k++) along[k + 1] = along[k] + Math.hypot(route.points[(k + 1) % n][0] - route.points[k][0], route.points[(k + 1) % n][1] - route.points[k][1]);
  return Object.freeze({ road: line, length: line.length, laps: LAPS, gates: Object.freeze(gates), cones: Object.freeze(cones), parts: Object.freeze(parts), route, start: gates[0]?.s ?? 0, finish: gates[0]?.s ?? 0,
    routeOf(s) { const lap = Math.floor(s / line.length), f = (s / line.length - lap) * n, k = Math.min(n - 1, Math.floor(f)); return lap * route.length + along[k] + (along[k + 1] - along[k]) * (f - k); } });
}
let made = null;
export const course = () => made ??= build();
