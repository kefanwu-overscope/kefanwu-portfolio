// The courses of HOLD THE LINE (lineFollower), as data, and the few sums that turn them into roads. Four walled lanes run side by side, each with its own
// painted line in the middle. Every course is a figure of eight with a bridge: it turns left as much as right, and so all four lanes are equally long.
// Rules only: no THREE, no DOM, no clock, no Math.random. All of it invented for play; none of these is the project's own course.
//
// Plane of the ground: metres, x and y, y to the LEFT of x, z up; heading in radians, counter-clockwise. (three.js: position (x, z, -y), rotation.y = heading.)
import { clamp, smooth } from './race-core.js';

export const LANES = 4;
export const LANE = 0.40;        // m from one line to the next (PLAY: a little over twice the car, so that running wide can be seen)
export const WALL = 0.02;        // m, how thick the walls are
export const PLUG = 0.02;        // m: the car's power plug stands out so far on its right (read off the published model), and every lane has so much more room on that side
export const LEFT = (LANE - WALL - PLUG) / 2, RIGHT = LEFT + PLUG; // m from a lane's line to its two walls
export const INNER = 2 * LEFT;   // m, the room a car without its plug would need: as much to both sides
export const LOW = 0.035, HIGH = 0.06; // m, how high the walls between the lanes and the outer walls stand: the cars can be seen over all of them
export const ROAD = LANES * LANE + WALL; // m over all
export const LINE = 0.02;        // m, the painted line (PUBLISHED: TAPE, line-follower-frame-20261227.js)
export const laneAt = (lane) => ((LANES - 1) / 2 - lane) * LANE + PLUG / 2; // m to the left of the road's middle: lane 0 is the far left
export const wallsOf = (lane) => [laneAt(lane) + LEFT, laneAt(lane) - RIGHT]; // the same for the two faces a car can touch, left and right
export const STEP_S = 0.02;      // m between two nodes, about
const EASE = 0.3;                // m, over which a bend begins and ends
export const DECK = 0.26;        // m, how high the bridge's deck lies over the floor
export const DECK_THICK = 0.02;  // m
const RAMP = 2.3, TOP = 2.0;     // m, a ramp's length and the flat part over the road below

// A piece is a straight [metres] or a bend [degrees, radius]; plus is left. `free` straights take up what is missing for the course to close.
// The start and finish line lies at s = 0, 1.8 m after the last bend. `name` groups neighbouring pieces to one thing the driver meets: straight, sweeper, esses, corner, hairpin, bridge.
const S = (long, name = 'straight', more) => ({ long, name, ...more }), T = (angle, radius, name) => ({ angle, radius, name });
export const COURSES = Object.freeze({
  loop: Object.freeze({
    title: 'Big Loop', about: 'One of everything', // the first course
    pieces: [
      S(6.6, 'straight', { free: true, joints: true }), T(180, 1.94, 'sweeper'), S(0.9), T(-50, 1.39, 'esses'), T(100, 1.39, 'esses'), T(-50, 1.39, 'esses'), S(1.0),
      T(90, 1.39, 'corner'), S(6.2, 'bridge', { bridge: true, free: true }), T(-90, 1.39, 'corner'), S(2.4), T(-180, 1.29, 'hairpin'), S(1.8),
    ],
  }),
  ribbon: Object.freeze({
    title: 'Ribbon', about: 'Two long sweepers and a flick', // fast: the I term's course. (Without the flick one loose setting, left alone, won here half the time)
    pieces: [
      S(8, 'straight', { free: true, joints: true }), T(270, 1.99, 'sweeper'), S(6, 'bridge', { bridge: true, free: true }), T(-90, 1.39, 'corner'), S(4.6, 'straight', { joints: true }), T(-50, 1.39, 'esses'), T(50, 1.39, 'esses'), S(1.0), T(-180, 1.59, 'sweeper'), S(1.8),
    ],
  }),
  switchback: Object.freeze({
    title: 'Hairpins', about: 'Tight and busy', // slow: the P and D course
    pieces: [
      S(6, 'straight', { free: true, joints: true }), T(180, 1.29, 'hairpin'), S(1.0), T(-60, 1.39, 'esses'), T(60, 1.39, 'esses'), S(1.6), T(-60, 1.39, 'esses'), T(60, 1.39, 'esses'), S(1.2),
      T(90, 1.39, 'corner'), S(6, 'bridge', { bridge: true, free: true }), T(-90, 1.39, 'corner'), S(1.6), T(-180, 1.29, 'hairpin'), S(1.8),
    ],
  }),
});
export const ORDER = Object.freeze(Object.keys(COURSES));

// ---- from pieces to a road ----
const RAD = Math.PI / 180;
function lay(pieces, longs) { // the raw course: where each piece begins, and its curvature
  let s = 0; return pieces.map((one, i) => { const long = one.angle ? Math.abs(one.angle) * RAD * one.radius : longs[i], out = { ...one, from: s, to: s + long, bend: one.angle ? Math.sign(one.angle) / one.radius : 0 }; s += long; return out; });
}
function walk(parts, closed) { // nodes every STEP_S along the middle; the curvature is averaged over EASE, which keeps every angle
  const long = parts.at(-1).to, n = Math.round(long / STEP_S), step = long / n, turned = [0]; // heading at the end of each part
  for (const part of parts) turned.push(turned.at(-1) + part.bend * (part.to - part.from));
  const total = turned.at(-1);
  const angle = (s) => { let turns = 0; if (closed) { turns = Math.floor(s / long); s -= turns * long; } else s = clamp(s, 0, long); let k = parts.length - 1; while (k && parts[k].from > s) k--; return turns * total + turned[k] + parts[k].bend * (s - parts[k].from); };
  const eased = (s) => { let sum = 0; const m = 12; for (let i = 0; i < m; i++) sum += angle(s + ((i + 0.5) / m - 0.5) * EASE); return sum / m; };
  const x = new Float64Array(n + 1), y = new Float64Array(n + 1), heading = new Float64Array(n + 1), bend = new Float64Array(n + 1);
  for (let i = 0; i <= n; i++) { heading[i] = eased(i * step); bend[i] = (angle(i * step + EASE / 2) - angle(i * step - EASE / 2)) / EASE; }
  for (let i = 1; i <= n; i++) { const h = (heading[i - 1] + heading[i]) / 2; x[i] = x[i - 1] + Math.cos(h) * step; y[i] = y[i - 1] + Math.sin(h) * step; }
  return { n, step, length: long, x, y, heading, bend, total };
}
// Where the bridge lies over another part of the road: its middle goes there, `over` that place. Both in m along the road.
function crossing({ n, step, x, y }, part) {
  let at = (part.from + part.to) / 2, over = null, least = Infinity; for (let i = Math.ceil(part.from / step); i * step <= part.to; i++) for (let k = 0; k < n; k++) { const s = k * step; if (s > part.from - 2 && s < part.to + 2) continue; const d = Math.hypot(x[i] - x[k], y[i] - y[k]); if (d < least) { least = d; at = i * step; over = s; } }
  return { at, over };
}
const built = new Map();
// A road: nodes along its middle, the things on it, its joints, its bridge. `course` is a key of COURSES, or a list of pieces for a test (then open unless `closed`).
export function road(course = ORDER[0], { closed = typeof course === 'string' } = {}) {
  if (typeof course === 'string' && built.has(course)) return built.get(course);
  const plan = typeof course === 'string' ? COURSES[course] : { title: '', pieces: course }, { pieces } = plan, longs = pieces.map((one) => one.long ?? 0);
  let parts = lay(pieces, longs), nodes = walk(parts, closed);
  if (closed) for (let round = 0; round < 4; round++) { // two straights grow or shrink until the end meets the start (a few rounds, since the nodes shift a little)
    const free = pieces.map((one, i) => (one.free === true ? i : -1)).filter((i) => i >= 0), [a, b] = free, turn = parts.map((_, i) => parts.slice(0, i).reduce((sum, one) => sum + (one.angle || 0) * RAD, 0));
    const [ax, ay, bx, by] = [Math.cos(turn[a]), Math.sin(turn[a]), Math.cos(turn[b]), Math.sin(turn[b])], ex = -nodes.x[nodes.n], ey = -nodes.y[nodes.n], det = ax * by - ay * bx;
    longs[a] += (ex * by - ey * bx) / det; longs[b] += (ax * ey - ay * ex) / det; parts = lay(pieces, longs); nodes = walk(parts, closed);
  }
  const { n, step, length } = nodes, z = new Float64Array(n + 1), slope = new Float64Array(n + 1), arch = new Float64Array(n + 1);
  const over = parts.find((part) => part.bridge), cross = over ? crossing(nodes, over) : null, top = cross?.at ?? null;
  if (over) {
    const height = (s) => { let d = Math.abs(s - top); if (closed) d = Math.min(d, length - d); return DECK * smooth((RAMP + TOP / 2 - d) / RAMP); };
    for (let i = 0; i <= n; i++) { const s = i * step, h = 0.06; z[i] = height(s); slope[i] = (height(s + h) - height(s - h)) / (2 * h); arch[i] = (height(s + h) - 2 * height(s) + height(s - h)) / (h * h); }
  }
  // The things on the way: neighbouring pieces of one name together.
  const things = []; for (const part of parts) { const last = things.at(-1); if (last && last.name === part.name) { last.to = part.to; last.turns.push([part.angle || 0, part.radius || 0]); } else things.push({ name: part.name, from: part.from, to: part.to, turns: [[part.angle || 0, part.radius || 0]] }); }
  const list = things.map((one, index) => Object.freeze({ index, name: one.name, from: one.from, to: one.to, long: one.to - one.from, hand: Math.sign(one.turns.find(([angle]) => angle)?.[0] ?? 0), radius: Math.min(...one.turns.map(([, radius]) => radius || 99)), angle: Math.max(...one.turns.map(([angle]) => Math.abs(angle))) }));
  // Joints between the course's sections: only where a piece says so, a section every 1.1 m.
  const joints = []; for (const part of parts) if (part.joints) { const count = Math.floor((part.to - part.from - 1.2) / JOINT); for (let i = 0; i <= count; i++) joints.push(part.from + 0.9 + i * JOINT); }
  const out = Object.freeze({ course: typeof course === 'string' ? course : null, title: plan.title, closed, n, step, length, x: nodes.x, y: nodes.y, heading: nodes.heading, bend: nodes.bend, z, slope, arch, things: list, joints: Object.freeze(joints), bridge: top === null ? null : Object.freeze({ at: top, over: cross.over, from: top - TOP / 2 - RAMP, to: top + TOP / 2 + RAMP, flat: [top - TOP / 2, top + TOP / 2], height: DECK }) });
  if (typeof course === 'string') built.set(course, out); return out;
}
export const JOINT = 1.1; // m between two joints
export const wrap = (way, s) => { const { length } = way; s %= length; return s < 0 ? s + length : s; };
const read = (way, list, s) => { let u = way.closed ? wrap(way, s) / way.step : clamp(s / way.step, 0, way.n - 1e-9); const i = Math.min(way.n - 1, Math.floor(u)); u -= i; return list[i] + (list[i + 1] - list[i]) * u; };
export const bendAt = (way, s) => read(way, way.bend, s);   // 1/m of the road's middle, plus to the left
export const headingAt = (way, s) => read(way, way.heading, s);
export const slopeAt = (way, s) => read(way, way.slope, s);  // rise over run
export const archAt = (way, s) => read(way, way.arch, s);    // 1/m, below 0 over a crest
// The place `across` metres to the left of the road's middle, `s` metres along it.
export function placeAt(way, s, across = 0) {
  const h = headingAt(way, s); return { x: read(way, way.x, s) - Math.sin(h) * across, y: read(way, way.y, s) + Math.cos(h) * across, z: read(way, way.z, s), heading: h, pitch: Math.atan(slopeAt(way, s)), bend: bendAt(way, s) };
}
export const thingAt = (way, s) => { if (way.closed) s = wrap(way, s); return way.things.find((one) => s < one.to) ?? way.things.at(-1); };
// The box the course fills: { min: [x, y], max: [x, y] }, walls and all.
export function bounds(way) {
  const min = [Infinity, Infinity], max = [-Infinity, -Infinity]; for (let i = 0; i <= way.n; i++) for (const side of [-ROAD / 2, ROAD / 2]) { const px = way.x[i] - Math.sin(way.heading[i]) * side, py = way.y[i] + Math.cos(way.heading[i]) * side; min[0] = Math.min(min[0], px); min[1] = Math.min(min[1], py); max[0] = Math.max(max[0], px); max[1] = Math.max(max[1], py); }
  return { min, max };
}
