// The race course of STRAIGHT UP (javelin), as data, and the few sums that turn it into a line through the air. Rules only: no THREE, no DOM, no clock, no
// Math.random. Invented for play from end to end: nothing here is a place, a size or a flight of the project.
//
// World: x and y on the ground, y to the LEFT of x, z up; heading in radians, counter-clockwise. (three.js: position (x, z, -y).) Lengths are the game's own
// "metres": the aircraft is drawn 3.3 times its size in them, so that aircraft, gates and speed suit each other. Never show one on the screen.
// Along the course: s runs on from the pads; at every s stand three directions: ahead (along the line), left (always level), and up (square to both; on the
// vertical climbs it points back, to the camera). An aircraft is at s, u to the left and w up of the line.
import { clamp, mix, smooth } from './race-core.js';

export const NODE = 0.25, EASE = 2.6; // m between two nodes; m over which a bend begins and ends
const RAD = Math.PI / 180;
const S = (long, name, more) => ({ long, name, ...more }), T = (turn, radius, name, more) => ({ turn, radius, name, ...more }), P = (pitch, radius, name, more) => ({ pitch, radius, name, ...more });

// Pieces: a straight (metres), a bend to the side (degrees, plus left, radius) or a bend up or down (degrees, plus up, radius).
// `name` groups neighbours to one part of the course; `floor`: how high the ground or the roof below lies there, m.
// gates: `on` the part, `at` metres from its beginning. Shapes: a ring (r) or an opening (wide, high: half of each). u, w: where its middle is.
// solid: it is an opening in something, and whoever misses it hits that. slide: it moves to and fro, m and s. tight: to be passed upright.
export const COURSE = Object.freeze({
  pieces: [
    S(8.5, 'pads'), P(-112, 4, 'pads'), S(10, 'pads'), // up through the ring, and over into a short dive
    P(22, 24, 'sprint'), S(118.5, 'sprint'),
    S(42, 'zigzag'),
    T(-120, 60, 'bend'), S(58, 'bend'),
    P(90, 4, 'tower', { floor: 0 }), S(30, 'tower', { floor: 0 }), P(-90, 4, 'tower', { floor: 39.5 }),
    S(66, 'roof', { floor: 39.5 }),
    P(-52, 16, 'drop'), S(29, 'drop'), P(52, 30, 'drop'),
    S(24, 'curve'), T(-180, 46, 'curve'), S(52, 'curve'),
    T(100, 4, 'post'),
    S(150, 'weave'),
    P(90, 4, 'step'), S(8, 'step'), P(-90, 4, 'step'),
    S(22, 'home'), T(-135, 38, 'home'), S(100, 'home'), // the line hangs over the pads
    S(110, 'over'), // behind the line: they stand up and hang there
  ],
  gates: [
    { on: 'pads', at: 7, kind: 'ring', r: 6.6 },
    { on: 'sprint', at: 44, kind: 'ring', r: 5.6, u: 1.5, w: -1 }, // (the first two are wide: here somebody finds out how it steers)
    { on: 'sprint', at: 96, kind: 'ring', r: 5, u: -5, w: 0 },
    { on: 'zigzag', at: 8, kind: 'door', wide: 2.3, high: 2.6, u: 3, w: -1, solid: true, tight: true },
    { on: 'zigzag', at: 18, kind: 'door', wide: 2.3, high: 2.6, u: -3, w: -1, solid: true, tight: true },
    { on: 'bend', at: 50, kind: 'ring', r: 3.8, u: -4, w: 1.5 },
    { on: 'bend', at: 116, kind: 'ring', r: 3.8, u: 3, w: -1.5 },
    { on: 'bend', at: 178, kind: 'door', wide: 2.6, high: 2.4, solid: true, tight: true },
    { on: 'tower', at: 11, kind: 'shelf', wide: 1.7, high: 3, u: 1.7, solid: true, tight: true },
    { on: 'tower', at: 18, kind: 'shelf', wide: 1.6, high: 3, u: -1.8, solid: true, tight: true },
    { on: 'tower', at: 25, kind: 'shelf', wide: 1.6, high: 3, u: 1.8, solid: true, tight: true },
    { on: 'tower', at: 32, kind: 'shelf', wide: 1.6, high: 3, u: -1.8, solid: true, tight: true },
    { on: 'roof', at: 50, kind: 'slot', wide: 1.5, high: 1.7, w: 1, solid: true, tight: true, slide: { u: 3.6, w: 0, every: 4.8 } },
    { on: 'drop', at: 30, kind: 'ring', r: 4.2, u: 0, w: 1 },
    { on: 'curve', at: 13, kind: 'ring', r: 4, u: 0, w: 0 },
    { on: 'curve', at: 72, kind: 'ring', r: 3.8, u: -5, w: -1 }, // low over the water, then high, then low again
    { on: 'curve', at: 128, kind: 'ring', r: 3.8, u: 2, w: 2.2 },
    { on: 'curve', at: 176, kind: 'ring', r: 3.8, u: -2, w: -0.8 },
    { on: 'post', at: 5.6, kind: 'ring', r: 2.5, tight: true },
    { on: 'weave', at: 42, kind: 'ring', r: 3.6, u: 6, w: 2 },
    { on: 'weave', at: 80, kind: 'ring', r: 3.6, u: -5, w: -1 },
    { on: 'weave', at: 114, kind: 'ring', r: 3.6, u: 3, w: 2.5 },
    { on: 'weave', at: 147, kind: 'door', wide: 2.4, high: 2.2, solid: true, tight: true },
    { on: 'step', at: 13.5, kind: 'shelf', wide: 1.9, high: 3, u: 0, solid: true, tight: true },
    { on: 'home', at: 64, kind: 'ring', r: 3.8, u: -4, w: -1 },
    { on: 'home', at: 130, kind: 'ring', r: 3.6, u: 4, w: 1.5 },
    { on: 'home', at: 211, kind: 'line', wide: 12, high: 9 },
  ],
  // Where one has to be upright: from (there the speed should be down to `speed`, m/s) to (there one may tip over again); each from a gate, metres before or behind it.
  tights: [
    { name: 'zigzag', first: 3, before: 0, last: 4, behind: 0, speed: 14 },
    { name: 'tower', first: 7, before: 0, last: 11, behind: 1.5, speed: 15 },
    { name: 'slot', first: 12, before: 3, last: 12, behind: 0, speed: 14.5 },
    { name: 'post', first: 18, before: 7.5, last: 18, behind: 1.5, speed: 11 },
    { name: 'step', first: 22, before: 0, last: 23, behind: 2, speed: 15 },
  ],
  // The two shafts with walls: half as wide, and how far behind and before the line their walls stand.
  shafts: [{ name: 'tower', first: 7, last: 11, behind: 4, half: 3.6, deep: 2.6 }, { name: 'step', first: 22, last: 23, behind: 1, half: 3.4, deep: 2.6 }],
});
export const PADS = Object.freeze([1.6, -1.6, 4.8, -4.8]); // m to the left, for the visitor and the three rivals
export const PAD_HIGH = 1;      // m, how high the aircraft's middle is when it stands on its tail
export const SIDE = 14, HIGH = 12; // m to each side of the line, and above it, that one can fly

let made = null;
export function road() {
  if (made) return made;
  const parts = [], things = new Map(); let s = 0, heading = 0, pitch = Math.PI / 2;
  for (const one of COURSE.pieces) {
    const long = one.long ?? Math.abs(one.turn ?? one.pitch) * RAD * one.radius, turn = (one.turn ?? 0) * RAD, tip = (one.pitch ?? 0) * RAD;
    parts.push({ from: s, to: s + long, heading, pitch, turn: turn / long, tip: tip / long }); const thing = things.get(one.name) ?? { name: one.name, from: s }; thing.to = s + long; things.set(one.name, thing);
    if (one.floor !== undefined) (thing.floors ??= []).push([s, s + long, one.floor]); s += long; heading += turn; pitch += tip;
  }
  const length = s, n = Math.round(length / NODE), step = length / n; let k = 0;
  const raw = (at) => { at = clamp(at, 0, length); while (k && parts[k].from > at) k--; while (k < parts.length - 1 && parts[k].to < at) k++; const p = parts[k]; return [p.heading + p.turn * (at - p.from), p.pitch + p.tip * (at - p.from)]; };
  const names = ['x', 'y', 'z', 'heading', 'pitch', 'turn', 'tip', 'floor'], way = Object.fromEntries(names.map((name) => [name, new Float64Array(n + 1)])), M = 10;
  for (let i = 0; i <= n; i++) { let a = 0, b = 0; for (let j = 0; j < M; j++) { const [h, p] = raw(i * step + ((j + 0.5) / M - 0.5) * EASE); a += h; b += p; } way.heading[i] = a / M; way.pitch[i] = b / M; }
  way.z[0] = PAD_HIGH; way.pitch[0] = Math.PI / 2;
  for (let i = 1; i <= n; i++) { const h = (way.heading[i] + way.heading[i - 1]) / 2, p = (way.pitch[i] + way.pitch[i - 1]) / 2; way.x[i] = way.x[i - 1] + Math.cos(p) * Math.cos(h) * step; way.y[i] = way.y[i - 1] + Math.cos(p) * Math.sin(h) * step; way.z[i] = way.z[i - 1] + Math.sin(p) * step; }
  for (let i = 0; i <= n; i++) { const a = Math.max(0, i - 1), b = Math.min(n, i + 1); way.turn[i] = (way.heading[b] - way.heading[a]) / ((b - a) * step); way.tip[i] = (way.pitch[b] - way.pitch[a]) / ((b - a) * step); for (const { floors = [] } of things.values()) for (const [from, to, high] of floors) if (i * step >= from && i * step < to) way.floor[i] = high; }
  const gates = COURSE.gates.map((one, index) => Object.freeze({ index, u: 0, w: 0, solid: false, tight: false, ...one, s: things.get(one.on).from + one.at }));
  const tights = COURSE.tights.map((one, index) => Object.freeze({ index, name: one.name, from: gates[one.first].s - one.before, to: gates[one.last].s + one.behind, speed: one.speed, first: one.first, last: one.last }));
  const shafts = COURSE.shafts.map((one) => Object.freeze({ name: one.name, from: gates[one.first].s, to: gates[one.last].s + one.behind, half: one.half, deep: one.deep }));
  made = Object.freeze({ shafts: Object.freeze(shafts), ...way, n, step, length, finish: gates.at(-1).s, gates: Object.freeze(gates), tights: Object.freeze(tights), things: Object.freeze([...things.values()].map(({ name, from, to }) => Object.freeze({ name, from, to }))) }); return made;
}
const at = (way, list, s) => { const g = clamp(s, 0, way.length) / way.step, i = Math.min(way.n - 1, Math.floor(g)); return mix(list[i], list[i + 1], g - i); };
export const bendsAt = (way, s) => ({ pitch: at(way, way.pitch, s), turn: at(way, way.turn, s), tip: at(way, way.tip, s), z: at(way, way.z, s), floor: way.floor[Math.round(clamp(s, 0, way.length) / way.step)] });
// The place u to the left and w up of the line at s.
export function placeAt(way, s, u = 0, w = 0) {
  const heading = at(way, way.heading, s), pitch = at(way, way.pitch, s), sh = Math.sin(heading), ch = Math.cos(heading), sp = Math.sin(pitch), cp = Math.cos(pitch);
  return { x: at(way, way.x, s) - u * sh - w * sp * ch, y: at(way, way.y, s) + u * ch - w * sp * sh, z: at(way, way.z, s) + w * cp, heading, pitch };
}
// Where the middle of a gate is at a time: only the slot moves.
export function gateAt(gate, time) { if (!gate.slide) return { u: gate.u, w: gate.w }; const swing = Math.sin((time / gate.slide.every) * 2 * Math.PI); return { u: gate.u + gate.slide.u * swing, w: gate.w + gate.slide.w * swing }; }
export const thingAt = (way, s) => way.things.find((one) => s < one.to) ?? way.things.at(-1);
export { smooth };
