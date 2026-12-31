// What the cone course of the steering project's game hands over to the races' shared pictures: the course to the landscape and to the cones, the car's state to the car. Numbers
// only; no rules, no text, no input. How its gates are marked: steering-gates.js.
import { course } from './steering-course.js';
import { BESTS, BRAKES, FRAMES, FRAME_AT, PUSHES, WALL } from './steering-core.js';
import { hash } from './race-material.js';
import { fromLine } from './race-scenery-course.js';

// The rules think in x (ahead) and y (left); the picture stands in z (ahead) and x (left). Headings are the same: counter-clockwise from above.
export const toPicture = (x, y, out = {}) => { out.x = y; out.z = x; return out; };
// What the rules know as a flat list (drawn between two steps), and back as names. Angles: place 2. New ones only at the end: the scene reads some by their place.
// width: deg of free play at this instant; gap: -1 to 1, where the hand is in it.
export const VIEW = Object.freeze(['x', 'y', 'heading', 'speed', 'side', 'turn', 'pull', 'road', 'wheel', 'column', 's', 'aside', 'drive', 'slipFront', 'slipRear', 'time', 'width', 'gap']), ANGLES = Object.freeze([2]);
export const viewOf = ({ car, s, aside, road, wheel, column, drive, time, width, gap }) => [car.x, car.y, car.heading, car.speed, car.side, car.turn, car.pull, road, wheel, column, s, aside, drive, car.slipFront, car.slipRear, time, width, gap];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), slide = (slip, best) => clamp((Math.abs(slip) / best - 0.5) / 0.7); // (the tyres begin to sing well before they hold their most, and grow louder: that is the warning)
// The state of race-car.js, race-world.js and race-camera.js from that list. Steering turns to plus left there (radians); in the rules plus is right (degrees).
export function carOf(view, out = {}) {
  const [x, y, heading, speed, side, turn, pull, road, wheel, , , , drive, front, rear] = view, sin = Math.sin(heading), cos = Math.cos(heading);
  out.x = y; out.z = x; out.heading = heading; out.speed = speed; out.steer = -road; out.handWheel = -wheel * Math.PI / 180; out.ax = drive * (drive < 0 ? BRAKES : PUSHES); out.ay = pull; out.turn = turn;
  out.vz = speed * cos - side * sin; out.vx = speed * sin + side * cos; out.stop = drive < -0.12 ? 1 : 0; out.heat = 0; out.height = 0;
  out.scrub = [slide(front, BESTS[0]), slide(front, BESTS[0]), slide(rear, BESTS[1]), slide(rear, BESTS[1])]; return out;
}
// ---- the ground: a narrow road through grass, and close beside it all that makes speed to be seen. Metres from the road's middle ----
export const HALF = 5.7, KERB = 0.9, ROOM = WALL; // the tarmac's edge; a kerb outside it; the face of the barrier: the car is put back before it comes there
const POST = 7, EDGE = 0.55; // m between two slim posts, and from the tarmac's edge to them
// The course as race-world.js wants it: a closed line; its one gate with a painted line is the start and the finish of every lap.
export function raceCourse() {
  const { road, cones, gates, length } = course(), points = road.points.map(([x, y]) => [y, x]), q = {}, [first] = gates;
  const line = { points, closed: true, length, step: length / points.length, sample(s, aside = 0, out = {}) { road.at(s, aside, q); out.x = q.y; out.z = q.x; out.heading = q.heading; out.bend = q.bend; return out; } };
  return { kind: 'slalom', line, half: HALF, cones: [...cones.map((c, k) => ({ x: c.y, z: c.x, turn: gates[c.gate].heading + (hash(k, 5) - 0.5) * 0.5 })), ...rows()], gates: [{ x: first.y, z: first.x, heading: first.heading, width: 2 * first.half }] };
}
// Beside the cones that count, more of them in a row out to the tarmac's edge: one sees at once which way a gate is open, and whoever misses it goes through them and they fly. They count nothing (the missed
// gate does), and nobody who goes through a gate can touch them. They come after those that count: rows()[k] is the cone with the number cones.length + k. row: the gate they belong to.
export function rows() {
  const { gates, road } = course(), list = [], q = {}, put = (gate, aside) => { road.at(gate.s, aside, q); list.push({ x: q.y, z: q.x, row: gate.index, turn: gate.heading + (hash(list.length, 6) - 0.5) * 0.7 }); }, edge = HALF - 0.25, STEP = 1.08;
  for (const gate of gates) { if (gate.pass) { for (let a = STEP; a < edge; a += STEP) put(gate, -gate.pass * a); continue; } for (let a = gate.high + STEP; a < edge; a += STEP) put(gate, a); for (let a = gate.low - STEP; a > -edge; a -= STEP) put(gate, a); } return list;
}
// The bends, in metres along the road: { from, to, side } with the side they turn to.
export function turns(least = 1 / 60) {
  const { road, length } = course(), n = road.points.length, list = []; let open = null; for (let k = 0; k <= n; k++) { const b = road.bends[k % n], side = Math.abs(b) > least ? Math.sign(b) : 0, s = k * length / n; if (open && open.side !== side) { open.to = s; if (s - open.from > 8) list.push(open); open = null; } if (side && !open) open = { from: s, to: s, side }; } if (open) list.push({ ...open, to: length }); return list;
}
// What stands and lies beside the road, once worked out: kerbs, walls of tyres, posts, gantries, where people stand. All places in metres along the road; side 1 left, -1 right.
let beside_ = null;
export function beside() {
  if (beside_) return beside_; const { road, gates, length } = course(), bends = turns(), kerbs = [], walls = [], posts = [], folk = [], q = {}, wrap = (from, to, side, list) => { from = Math.max(0, from); if (to > from) list.push({ side, from, to: Math.min(length, to) }); };
  for (const { from, to, side } of bends) { wrap(from - 3, to + 2, side, kerbs); wrap((from + to) / 2, to + 16, -side, kerbs); wrap(from + 2, to + 14, -side, walls); } // (inside all through, outside where a car runs out of the bend)
  for (const gate of gates) if (gate.pass) wrap(gate.s - 3, gate.s + 5, -gate.pass, walls); // (behind each cone of the slalom, on the side one does not go)
  for (const side of [1, -1]) for (let s = 4; s < length - 3; s += POST) { if (kerbs.some((k) => k.side === side && s > k.from - 1 && s < k.to + 1)) continue; road.at(s, side * (HALF + EDGE), q); posts.push({ x: q.y, y: 0, z: q.x, heading: q.heading, s, side }); }
  // people stand behind the barrier where there is something to see: at the start, along the slalom, outside the tight bends
  const [slalom, , , , , pin] = [gates.filter((g) => g.name === 'slalom'), 0, 0, 0, 0, gates.filter((g) => g.name === 'hairpin')], rows = [[2, 40, 1], [slalom[0].s - 6, slalom.at(-1).s + 8, -1], [slalom[1].s, slalom[3].s, 1], [pin[1].s - 16, pin.at(-1).s + 26, -1], [length - 46, length - 4, -1]]; let n = 0;
  for (const [from, to, side] of rows) for (let s = from; s < to; s += 0.62) { n++; const luck = hash(n, 21); if (luck < 0.30) continue; road.at(s + 0.3 * hash(n, 22), side * (ROOM + 0.75 + 1.25 * hash(n, 23)), q); folk.push({ x: q.y, z: q.x, who: Math.floor(16 * hash(n, 24)) }); }
  const gantries = FRAMES.map((name) => gates.find((g) => g.name === name).s - FRAME_AT); // (light frames across the road, a little before a new part begins)
  return beside_ = Object.freeze({ kerbs, walls, posts, folk, gantries: gantries.map((s) => { road.at(s, 0, q); return { s, x: q.y, z: q.x, heading: q.heading }; }) });
}
// The same course for the landscape round it (race-scenery-course.js): the tarmac, its kerbs, the barriers with their panels, rubber where the easy line goes.
export function groundCourse() {
  const { road, route, cones, start, length } = course(), n = road.points.length, heading = Array.from(road.heading), bend = Array.from(road.bends), points = road.points.map(([x, y]) => [y, x]), { kerbs, walls } = beside();
  const drive = road.points.map(([x, y], i) => (route.points[i][1] - y) * Math.cos(heading[i]) - (route.points[i][0] - x) * Math.sin(heading[i])), room = [1, -1].map((side) => Float64Array.from({ length: n + 1 }, (unused, i) => { let most = ROOM; for (let k = -12; k <= 12; k++) { const b = bend[(i + k + n) % n] * side; if (b > 1e-6) most = Math.min(most, 1 / b - 4.5); } return most; }));
  return Object.assign(fromLine({ points, heading, bend, drive, closed: true, length, step: length / n }, { half: HALF, kind: 'brake', start, grid: 0, kerb: KERB, kerbs, room, cones: cones.map((c) => ({ x: c.y, z: c.x })) }), { walls, coarse: 2.2 });
}
// What the wheels stand on, for the drive's sound and for the lens: aside: metres to the left of the road's middle.
export function ground(s, aside, to = { kerb: 0, grass: 0 }) {
  const { length } = course(), side = Math.sign(aside) || 1, out = Math.abs(aside) + 0.62 - HALF, at = ((s % length) + length) % length, kerbed = out > 0 && beside().kerbs.some((k) => k.side === side && at > k.from && at < k.to); to.kerb = kerbed ? clamp(out / 0.3) * clamp(1 - (out - KERB - 1.2) / 0.3) : 0; to.grass = clamp((out - (kerbed ? KERB : 0)) / 1.2); return to;
}
