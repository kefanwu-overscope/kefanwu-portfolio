// The circuit of FULL THROTTLE (drive), as data, and the few sums that turn it into a road with hills, a line to drive, kerbs and barriers.
// Rules only: no THREE, no DOM, no clock, no Math.random. All of it invented for play; it is nobody's real circuit. tools/studio-play-20270119/drive.md
//
// Plane of the ground: metres, x and y, y to the LEFT of x, z up; heading in radians, counter-clockwise.
// three.js: position (y, z, x) and rotation.y = heading for a model that looks along +Z, as race-car-real.js does (toThree below).
import { clamp, smooth } from './race-core.js';

export const ROAD = 7.6;     // m, width of the asphalt (PLAY: five cars' tyres. Two go side by side with room to spare, three do not)
export const HALF = ROAD / 2;
export const KERB = 0.9;     // m, width of a kerb, outside the asphalt
export const RUNOFF = 3.4;   // m from the edge of the asphalt to the barrier, kerb and grass: close, for one passes it at 110 km/h. A piece may have more (`wide`), where one leaves the road when one is too fast
export const WALL = HALF + RUNOFF; // m from the middle to the barrier's face, unless `room` says other: less inside a tight bend, more outside of one
const EASE = 12;             // m, over which a bend begins and ends
const SOFT = 8, TILT = 12;   // m, over which slopes begin and end, and banking (one sigma): a road that leaned over quicker than that would drop away under the wheels
const KEEP = 0.95;           // m the middle of the car keeps from the edge of the asphalt on the driving line: 0.2 m of it are left beside the outer tyres

// A piece is a straight [metres] or a bend [degrees, radius]; plus is left. `up`: metres climbed on it. `bank`: degrees, the road leans into the bend.
// `wide`: metres of run-off more than elsewhere, on the outside of the bend, with gravel in it where `beds` says so.
// Two `free` straights take up what is missing for the course to close. The start and finish line lies at s = 0. Neighbours of one name are one thing the driver meets.
const S = (long, name = 'straight', more) => ({ long, name, ...more }), T = (angle, radius, name, more) => ({ angle, radius, name, ...more });
export const COURSE = Object.freeze({
  pieces: [
    S(62, 'straight', { up: -0.3 }), //                         from the line: a look ahead, and time to catch the first car
    T(112, 33, 'sweeper', { up: 3.2, bank: 7, wide: 2 }), //    wide and banked, uphill: one short brake
    S(18, 'straight', { up: 1.4 }),
    T(-64, 24, 'esses', { up: 2.0, bank: 3 }), T(95, 20, 'esses', { up: 2.6, bank: 3 }), T(-98, 20, 'esses', { up: 2.6, bank: 3 }), T(82, 21, 'esses', { up: 2.2, bank: 3 }), T(-69, 25, 'esses', { up: 1.8, bank: 3 }), // climbing, one flick after another
    S(32, 'crest', { up: 0 }), S(50, 'drop', { up: -6.4 }), // over the top and down: the car goes light, the hairpin lies below
    T(165, 11, 'hairpin', { up: -1.4, bank: 4, wide: 3.2 }), // the slowest place
    S(111, 'long', { up: -3.0, free: true }), //                the long straight: tow, and out to pass
    T(-50, 46, 'kink', { up: -0.4, bank: 3 }), //               flat out: one must trust the wings
    S(26, 'run', { up: 1.0 }),
    T(-74, 20, 'horn', { up: 1.2, bank: 4 }), S(14, 'horn', { up: 0.2 }), T(167, 21, 'bowl', { up: 0.4, bank: 14, wide: 2 }), // a flick to the right, and into a steep bowl: its wall carries the car round
    S(57, 'dip', { up: -2.6 }),
    T(74, 22, 'gate', { up: -1.0, bank: 5 }),
    S(110, 'hollow', { up: 2.4 }), //                           down and up again: the car is pressed into its springs
    T(-28, 40, 'elbow', { up: 0.4, bank: 2 }), T(-122, 13, 'elbow', { up: -0.2, bank: 4, wide: 2.6 }), // it closes: who brakes too late sees the grass
    S(38, 'back', { up: -2.0 }),
    T(-44, 22, 'flick', { up: -1.0, bank: 3 }), T(88, 19, 'flick', { up: 0.2, bank: 3 }), T(-54, 22, 'flick', { up: -0.4, bank: 3 }),
    S(32, 'climb', { up: 2.2 }),
    T(-52, 23, 'brow', { up: 1.6, bank: 3 }), T(105, 19, 'brow', { up: -0.6, bank: 6, wide: 2 }), // a bend on the top of a hill
    S(78, 'braking', { up: -4.4 }), //                          downhill to the hardest braking of the lap
    T(127, 15, 'last', { up: -0.6, bank: 5, wide: 3.2 }), //    early on the throttle and out
    S(68, 'exit', { up: -0.2 }),
    T(66, 18, 'steps', { up: 0, bank: 3 }), S(8, 'steps'), T(-66, 18, 'steps', { up: 0, bank: 3 }), // left and right between the walls
    S(77, 'straight', { up: -0.3, free: true }),
  ],
});

// ---- from pieces to a road ----
const RAD = Math.PI / 180;
export const NODE = 1; // m between two nodes, about
function lay(pieces, longs) { let s = 0, turned = 0; return pieces.map((one, i) => { const long = one.angle ? Math.abs(one.angle) * RAD * one.radius : longs[i], out = { ...one, from: s, to: s + long, bend: one.angle ? Math.sign(one.angle) / one.radius : 0, turned }; s += long; turned += (one.angle || 0) * RAD; return out; }); }
function walk(parts) {
  const long = parts.at(-1).to, n = Math.round(long / NODE), step = long / n, total = 2 * Math.PI;
  const angle = (s) => { const turns = Math.floor(s / long); s -= turns * long; let k = parts.length - 1; while (k && parts[k].from > s) k--; return turns * total + parts[k].turned + parts[k].bend * (s - parts[k].from); };
  // The heading is averaged twice over half of EASE: a bend grows and fades without a corner in it, and every angle stays what it is.
  const m = 16, near = new Float64Array(2 * m - 1), eased = (s) => { let sum = 0; for (let j = 0; j < near.length; j++) near[j] = angle(s + ((j + 1) / m - 1) * EASE / 2 * 1.4); for (let i = 0; i < m; i++) for (let k = 0; k < m; k++) sum += near[i + k]; return sum / m / m; }; // (summed in this order, so that the road stays the same to the last digit)
  const x = new Float64Array(n + 1), y = new Float64Array(n + 1), heading = new Float64Array(n + 1), bend = new Float64Array(n + 1);
  for (let i = 0; i <= n; i++) heading[i] = eased(i * step);
  for (let i = 0; i <= n; i++) { const a = i ? heading[i - 1] : heading[n - 1] - total, b = i < n ? heading[i + 1] : heading[1] + total; bend[i] = (b - a) / 2 / step; }
  for (let i = 1; i <= n; i++) { const h = (heading[i - 1] + heading[i]) / 2; x[i] = x[i - 1] + Math.cos(h) * step; y[i] = y[i - 1] + Math.sin(h) * step; }
  return { n, step, length: long, x, y, heading, bend };
}
// A value given piece by piece, made soft over so many metres round the closed course.
function soften(nodes, value, over = SOFT) {
  const { n, step } = nodes, near = Math.ceil(3 * over / step), weight = Array.from({ length: 2 * near + 1 }, (_, k) => Math.exp(-(((k - near) * step) ** 2) / 2 / over ** 2)), whole = weight.reduce((a, b) => a + b), raw = Array.from({ length: n }, (_, i) => value((i + 0.5) * step)), out = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) { let sum = 0; for (let k = -near; k <= near; k++) sum += weight[k + near] * raw[((i + k) % n + n) % n]; out[i] = sum / whole; } out[n] = out[0]; return out;
}
const closing = (list, i, n) => list[((i % n) + n) % n];

export function build(course = COURSE) {
  const { pieces } = course, longs = pieces.map((one) => one.long ?? 0); let parts = lay(pieces, longs), nodes = walk(parts);
  const [a, b] = pieces.map((one, i) => (one.free ? i : -1)).filter((i) => i >= 0);
  for (let round = 0; round < 6; round++) { // two straights grow or shrink until the end meets the start
    const ax = Math.cos(parts[a].turned), ay = Math.sin(parts[a].turned), bx = Math.cos(parts[b].turned), by = Math.sin(parts[b].turned), ex = -nodes.x[nodes.n], ey = -nodes.y[nodes.n], det = ax * by - ay * bx;
    longs[a] += (ex * by - ey * bx) / det; longs[b] += (ax * ey - ay * ex) / det; parts = lay(pieces, longs); nodes = walk(parts);
  }
  const { n, step, length, x, y, heading, bend } = nodes, gapX = x[n], gapY = y[n]; for (let i = 0; i <= n; i++) { x[i] -= gapX * i / n; y[i] -= gapY * i / n; } // the last centimetres
  const pieceAt = (s) => { s = ((s % length) + length) % length; let k = parts.length - 1; while (k && parts[k].from > s) k--; return parts[k]; };
  // Heights: every piece's climb is spread over it; what does not come back to zero is taken off evenly.
  const rest = parts.reduce((sum, one) => sum + (one.up || 0), 0) / length, slope = soften(nodes, (s) => { const one = pieceAt(s); return (one.up || 0) / (one.to - one.from) - rest; }), z = new Float64Array(n + 1), arch = new Float64Array(n + 1);
  for (let i = 1; i <= n; i++) z[i] = z[i - 1] + (slope[i - 1] + slope[i]) / 2 * step; const left = z[n] / n; let low = Infinity; for (let i = 0; i <= n; i++) { z[i] -= left * i; low = Math.min(low, z[i]); } for (let i = 0; i <= n; i++) { z[i] -= low; arch[i] = (closing(slope, i + 1, n) - closing(slope, i - 1, n)) / 2 / step; }
  const bank = soften(nodes, (s) => { const one = pieceAt(s); return (one.bank || 0) * RAD * Math.sign(one.angle || 0); }, TILT); // rad, plus: the left side is low (it leans into a left bend)
  const twist = new Float64Array(n + 1); for (let i = 0; i <= n; i++) twist[i] = (Math.tan(closing(bank, i + 1, n)) - Math.tan(closing(bank, i - 1, n))) / 2 / step; // how quickly the lean changes, per metre
  // How far the barrier stands on each side: closer inside a tight bend, so that it never crosses the middle of the circle, and nobody can cut through.
  // More of it outside a bend that has `wide`: from its beginning to a few car's lengths behind its end, where one ends up when one is too fast. It opens and closes over 16 m.
  const extra = (s, side) => { let most = 0; for (const one of parts) if (one.wide && Math.sign(one.angle) === -side) { const half = (one.to - one.from) / 2 + 6, d = Math.abs(((s - (one.from + one.to) / 2 - 6) % length + 1.5 * length) % length - length / 2) - half; most = Math.max(most, one.wide * smooth((16 - d) / 16)); } return most; };
  const room = [1, -1].map((side) => { const out = new Float64Array(n + 1), reach = Math.ceil(9 / step); for (let i = 0; i <= n; i++) { let most = WALL + extra(i * step, side); for (let k = -reach; k <= reach; k++) { const c = closing(bend, i + k, n) * side; if (c > 1e-6) most = Math.min(most, Math.max(HALF + 1.6, 1 / c - 3.5)); } out[i] = most; } return out; });
  // The driving line: the least bent one inside the road (each point goes to where a thin springy strip would lie, over and over; first with few points, then with more).
  const most = HALF - KEEP; let aside = null, curve = null, m = 0;
  for (const every of [9, 5, 3, 2]) {
    const was = aside, old = m; m = Math.floor(n / every); const count = m, at = (i) => ((i % count) + count) % count;
    const mid = Array.from({ length: m }, (_, i) => { const u = i * n / m, k = Math.floor(u), f = u - k; return [x[k] + (x[k + 1] - x[k]) * f, y[k] + (y[k + 1] - y[k]) * f, heading[k] + (heading[k + 1] - heading[k]) * f]; });
    aside = new Float64Array(m); if (was) for (let i = 0; i < m; i++) { const u = i * old / m, k = Math.floor(u); aside[i] = was[k % old] + (was[(k + 1) % old] - was[k % old]) * (u - k); }
    const nx = mid.map((p) => -Math.sin(p[2])), ny = mid.map((p) => Math.cos(p[2])), px = mid.map((p, i) => p[0] + nx[i] * aside[i]), py = mid.map((p, i) => p[1] + ny[i] * aside[i]);
    for (let round = 0; round < 700; round++) for (let i = 0; i < m; i++) {
      const p = at(i - 2), q = at(i - 1), r = at(i + 1), s = at(i + 2), goal = ((4 * (px[q] + px[r]) - px[p] - px[s]) / 6 - mid[i][0]) * nx[i] + ((4 * (py[q] + py[r]) - py[p] - py[s]) / 6 - mid[i][1]) * ny[i];
      aside[i] = clamp(aside[i] + (goal - aside[i]) * 1.7, -most, most); px[i] = mid[i][0] + nx[i] * aside[i]; py[i] = mid[i][1] + ny[i] * aside[i];
    }
    curve = mid.map((_, i) => { const p = at(i - 1), r = at(i + 1), ax = px[i] - px[p], ay = py[i] - py[p], bx = px[r] - px[i], by = py[r] - py[i], turn = Math.atan2(ax * by - ay * bx, ax * bx + ay * by); return 2 * turn / (Math.hypot(ax, ay) + Math.hypot(bx, by)); });
  }
  const at = (i) => ((i % m) + m) % m, soft = (j) => (curve[at(j - 1)] + 2 * curve[at(j)] + curve[at(j + 1)]) / 4;
  const line = new Float64Array(n + 1), lineBend = new Float64Array(n + 1); for (let i = 0; i <= n; i++) { const u = i * m / n, k = Math.floor(u), f = u - k; line[i] = aside[at(k)] * (1 - f) + aside[at(k + 1)] * f; lineBend[i] = soft(k) * (1 - f) + soft(k + 1) * f; }
  // How the driving line curves up or down, per metre: the hills, and what it climbs or drops by crossing a road that leans.
  const rides = Array.from({ length: n + 1 }, (_, i) => z[i] - Math.tan(bank[i]) * line[i]), few = Math.max(1, Math.round(4 / step)), lineArch = new Float64Array(n + 1); for (let i = 0; i <= n; i++) lineArch[i] = (closing(rides, i + few, n) - 2 * rides[i % n] + closing(rides, i - few, n)) / (few * step) ** 2;
  // The things on the way: neighbouring pieces of one name together, the straight before the line and the one behind it too.
  const things = []; for (const part of parts) { const last = things.at(-1); if (last && last.name === part.name) { last.to = part.to; last.turns.push(part); } else things.push({ name: part.name, from: part.from, to: part.to, turns: [part] }); }
  const list = things.map((one, index) => Object.freeze({ index, name: one.name, from: one.from, to: one.to, hand: Math.sign(one.turns[0].angle || 0), radius: Math.min(...one.turns.map((t) => t.radius || 999)), angle: one.turns.reduce((sum, t) => sum + (t.angle || 0), 0) }));
  const way = { n, step, length, x, y, z, heading, bend, slope, arch, bank, twist, room, line, lineBend, lineArch, things: Object.freeze(list), parts: Object.freeze(parts.map((one) => Object.freeze(one))) };
  way.kerbs = Object.freeze(kerbs(way));
  way.beds = Object.freeze(list.filter((one) => one.name === 'hairpin' || one.name === 'last').map((one) => Object.freeze({ side: -one.hand, from: one.from - 6, to: one.name === 'last' ? one.from + 46 : one.to + 4, inner: HALF + KERB + 0.9 }))); // gravel, where the landscape draws it (race-scenery-course.js, fromTrack: change both)
  return Object.freeze(way);
}
let made = null;
export const road = () => (made ??= build());

export const wrap = (way, s) => { const { length } = way; s %= length; return s < 0 ? s + length : s; };
// How far car b is ahead of car a on the road, by the shorter way round: who is a lap behind still stands in the way of the others.
export const lead = (way, a, b) => { const d = wrap(way, b.s - a.s); return d > way.length / 2 ? d - way.length : d; };
export const read = (way, list, s) => { const u = wrap(way, s) / way.step, i = Math.min(way.n - 1, Math.floor(u)); return list[i] + (list[i + 1] - list[i]) * (u - i); };
export const laps = (way, s) => Math.floor(s / way.length);
export const headingAt = (way, s) => read(way, way.heading, s) + laps(way, s) * 2 * Math.PI; // counts on over the laps, so that it never jumps
export const thingAt = (way, s) => { s = wrap(way, s); return way.things.find((one) => s < one.to) ?? way.things.at(-1); };

// The height of the ground beside the middle: the road leans with its bank to the outer edge of its kerbs, then the grass goes level again.
const lean = (across, bank) => -Math.tan(bank) * across * (Math.abs(across) <= HALF + KERB ? 1 : (HALF + KERB) / Math.abs(across));
// The place `across` metres to the left of the middle, `s` metres along it. pitch: plus uphill. roll: plus when the left side is low.
export function placeAt(way, s, across = 0) {
  const h = headingAt(way, s), bank = read(way, way.bank, s);
  return { x: read(way, way.x, s) - Math.sin(h) * across, y: read(way, way.y, s) + Math.cos(h) * across, z: read(way, way.z, s) + lean(across, bank), heading: h, pitch: Math.atan(read(way, way.slope, s)), roll: bank, bend: read(way, way.bend, s) };
}
export const heightAt = (way, s, across = 0) => read(way, way.z, s) + lean(across, read(way, way.bank, s));
// Where a point is: s near `near`, and how far to the left of the middle. Good for points up to the barrier (closer than any bend's middle).
export function locate(way, x, y, near) {
  let s = near, across = 0;
  for (let k = 0; k < 4; k++) { const h = headingAt(way, s), c = Math.cos(h), n = Math.sin(h), dx = x - read(way, way.x, s), dy = y - read(way, way.y, s), along = dx * c + dy * n; across = dy * c - dx * n; const move = clamp(along / Math.max(0.25, 1 - across * read(way, way.bend, s)), -4, 4); s += move; if (Math.abs(move) < 1e-4) break; }
  return { s, across };
}
// Where a point is, asked without knowing: looks along the whole course.
export function find(way, x, y) { let best = Infinity, near = 0; for (let i = 0; i < way.n; i += 3) { const d = (x - way.x[i]) ** 2 + (y - way.y[i]) ** 2; if (d < best) { best = d; near = i * way.step; } } return { ...locate(way, x, y, near), far: Math.sqrt(best) }; }

// Kerbs: inside where the driving line touches the edge in a bend, and outside for a dozen lengths where it comes out of one.
function kerbs(way) {
  const out = [], { n, step, line, lineBend } = way, touch = HALF - KEEP - 0.55, sharp = (i) => Math.abs(closing(lineBend, i, n)) > 0.006, after = Math.round(45 / step); let open = null;
  const wanted = (i) => { const side = line[i] > touch ? 1 : line[i] < -touch ? -1 : 0; if (!side) return 0; if (sharp(i)) return side; for (let k = 1; k <= after; k++) if (sharp(i - k)) return side; return 0; };
  for (let i = 0; i <= n; i++) { const side = i < n ? wanted(i) : 0; if (open && side !== open.side) { open.to = i * step; if (open.to - open.from > 6) out.push(open); open = null; } if (side && !open) open = { side, from: i * step, to: 0 }; }
  return out.map((one) => Object.freeze({ side: one.side, from: Math.max(0, one.from - 4), to: Math.min(way.length, one.to + 4) }));
}
// What a tyre stands on.
export function groundOf(way, s, across) {
  const out = Math.abs(across) - HALF; if (out <= 0) return 'road';
  if (out <= KERB) { const side = Math.sign(across), at = wrap(way, s); for (const one of way.kerbs) if (one.side === side && at >= one.from && at <= one.to) return 'kerb'; }
  if (way.beds && out > KERB + 0.9) { const side = Math.sign(across), at = wrap(way, s); for (const one of way.beds) if (one.side === side && at >= one.from && at <= one.to) return 'gravel'; }
  return 'grass';
}
// The ground under one tyre: `out` gets its height z, how it climbs along the course (`along`, per metre driven there) and to the left (`left`). One look into the lists for all of it.
export function groundAt(way, s, across, out) {
  const u = wrap(way, s) / way.step, i = Math.min(way.n - 1, Math.floor(u)), f = u - i, at = (list) => list[i] + (list[i + 1] - list[i]) * f, wide = HALF + KERB, q = across > wide ? wide : across < -wide ? -wide : across, tan = Math.tan(at(way.bank));
  out.z = at(way.z) - tan * q; out.along = (at(way.slope) - (way.twist ? at(way.twist) : 0) * q) / Math.max(0.25, 1 - across * at(way.bend)); out.left = q === across ? -tan : 0; return out;
}
export const wallAt = (way, s, side) => read(way, way.room[side > 0 ? 0 : 1], s); // m from the middle to the barrier on the left (1) or right (-1)

// The land round the circuit, for the picture: exactly the road's height at the road, and between two parts of it a soft mixture of both.
export function landAt(way, x, y) {
  let sum = 0, weight = 0, best = Infinity, near = 0;
  for (let i = 0; i < way.n; i += 4) { const d = (x - way.x[i]) ** 2 + (y - way.y[i]) ** 2, w = 1 / (d + 1) ** 2; sum += w * way.z[i]; weight += w; if (d < best) { best = d; near = i * way.step; } }
  const far = Math.sqrt(best), soft = sum / weight; if (far > WALL + 12) return soft;
  const { s, across } = locate(way, x, y, near), own = heightAt(way, s, across); return own + (soft - own) * smooth((Math.abs(across) - WALL) / 12);
}
export function bounds(way) { const min = [Infinity, Infinity], max = [-Infinity, -Infinity]; for (let i = 0; i <= way.n; i++) { min[0] = Math.min(min[0], way.x[i] - WALL); min[1] = Math.min(min[1], way.y[i] - WALL); max[0] = Math.max(max[0], way.x[i] + WALL); max[1] = Math.max(max[1], way.y[i] + WALL); } return { min, max }; }
export const toThree = ({ x, y, z = 0 }) => [y, z, x]; // for a model that looks along +Z: position, with rotation.y = heading
