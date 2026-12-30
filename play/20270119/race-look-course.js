// Where the road runs, without three.js: a centre line in metres with a place, a heading and a bend for every distance, and the
// cones that mark it. x to the right of the drawing, z down it (so a view from above, x to the right, shows the drawing itself).
import { field } from './brake-core.js';
import { HALF, line } from './brake-course.js';

export const HALF_WIDTH = 2.6; // metres from the centre line to a cone: chosen for play, no published figure
const random = (seed) => { let s = seed >>> 0 || 1; return () => { s = Math.imul(s ^ (s >>> 15), 2246822507) + 0x6d2b79f5 | 0; let t = Math.imul(s ^ (s >>> 13), 3266489909); t ^= t >>> 16; return (t >>> 0) / 4294967296; }; };

// points: [[x, z], ...]. Gives an even line, one point a `step`, evened out over about `soft` metres.
export function centreLine(points, { closed = false, step = 0.5, soft = 0 } = {}) {
  let p = closed ? [...points, points[0]] : points; const even = (list, gap, round) => { const at = [0]; for (let k = 1; k < list.length; k++) at.push(at[k - 1] + Math.hypot(list[k][0] - list[k - 1][0], list[k][1] - list[k - 1][1])); const total = at.at(-1), n = Math.max(2, Math.round(total / gap)), out = []; let j = 0; for (let k = 0; k < (round ? n : n + 1); k++) { const d = total * k / n; while (j < list.length - 2 && at[j + 1] < d) j++; const t = (d - at[j]) / ((at[j + 1] - at[j]) || 1); out.push([list[j][0] + (list[j + 1][0] - list[j][0]) * t, list[j][1] + (list[j + 1][1] - list[j][1]) * t]); } return out; };
  let line = even(p, step, closed);
  if (soft > 0) { const reach = Math.ceil(2.5 * soft / step), w = []; for (let k = -reach; k <= reach; k++) w.push(Math.exp(-0.5 * (k * step / soft) ** 2)); const n = line.length, src = line; line = src.map((unused, i) => { let x = 0, z = 0, s = 0; for (let k = -reach; k <= reach; k++) { let j = i + k; if (closed) j = (j % n + n) % n; else if (j < 0 || j >= n) continue; const q = w[k + reach]; x += src[j][0] * q; z += src[j][1] * q; s += q; } return [x / s, z / s]; }); line = even(closed ? [...line, line[0]] : line, step, closed); }
  const n = line.length, at = (k) => closed ? line[(k % n + n) % n] : line[Math.min(n - 1, Math.max(0, k))], spans = closed ? n : n - 1; let length = 0; for (let k = 0; k < spans; k++) length += Math.hypot(at(k + 1)[0] - at(k)[0], at(k + 1)[1] - at(k)[1]); const gap = length / spans;
  const heading = new Float64Array(n), bend = new Float64Array(n); for (let k = 0; k < n; k++) heading[k] = Math.atan2(at(k + 1)[0] - at(k - 1)[0], at(k + 1)[1] - at(k - 1)[1]);
  for (let k = 0; k < n; k++) { const i = closed ? (k + 1) % n : Math.min(n - 1, k + 1), j = closed ? (k - 1 + n) % n : Math.max(0, k - 1); let d = heading[i] - heading[j]; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; bend[k] = d / (2 * gap); }
  // at a distance along the line and `aside` metres to its left: { x, z, heading, bend }  (bend: 1/radius, positive to the left)
  const sample = (s, aside = 0, out = {}) => { let f = s / gap; if (closed) f = (f % n + n) % n; else f = Math.min(n - 1.000001, Math.max(0, f)); const k = Math.floor(f), t = f - k, a = at(k), b = at(k + 1), m = closed ? (k + 1) % n : Math.min(n - 1, k + 1); let dh = heading[m] - heading[k]; while (dh > Math.PI) dh -= 2 * Math.PI; while (dh < -Math.PI) dh += 2 * Math.PI; const h = heading[k] + dh * t; out.heading = h; out.bend = bend[k] + (bend[m] - bend[k]) * t; out.x = a[0] + (b[0] - a[0]) * t + Math.cos(h) * aside; out.z = a[1] + (b[1] - a[1]) * t - Math.sin(h) * aside; return out; };
  return { points: line, closed, length, step: gap, bend, heading, sample };
}
// Cones on both sides of a line: closer together where it bends; none where they would stand on another part of the road.
export function edgeCones(line, { half = HALF_WIDTH, straight = 6, corner = 2.6, seed = 7, wobble = 0.05 } = {}) {
  const cones = [], rnd = random(seed), n = line.points.length, near = (x, z, s) => { for (let k = 0; k < n; k += 2) { let away = Math.abs(k * line.step - s); if (line.closed) away = Math.min(away, line.length - away); if (away < half * 3.2) continue; const dx = line.points[k][0] - x, dz = line.points[k][1] - z; if (dx * dx + dz * dz < (half - 0.1) ** 2) return true; } return false; };
  for (const side of [1, -1]) { let s = 0, q = {}; while (s < line.length - 0.5) { line.sample(s, 0, q); const sharp = Math.min(1, Math.abs(q.bend) * 11); line.sample(s, side * (half + 0.02), q); const x = q.x + (rnd() - 0.5) * wobble * 2, z = q.z + (rnd() - 0.5) * wobble * 2, r = 1 - side * q.bend * half; if (r > 0.12 && !near(x, z, s) && !cones.some((c) => (c.x - x) ** 2 + (c.z - z) ** 2 < 1.1)) cones.push({ x, z, turn: rnd() * Math.PI / 2, side }); s += (straight + (corner - straight) * sharp) / Math.max(0.35, r); } }
  return cones;
}
// The braking game's course: the very line and width its rules use (brake-course.js on race-course.js), with the cones that stand there.
export function brakeCourse() { const road = line(), g = road.sample(0); return { kind: 'brake', line: road, half: HALF, cones: field().cones, gates: [{ x: g.x, z: g.z, heading: g.heading, width: 2 * HALF }] }; }
// A straight slalom: `count` cones `gap` metres apart, with a run in and a run out. The game may bring its own list of cones instead.
export function slalomCourse({ count = 12, gap = 12, before = 26, after = 30, lane = 5.5 } = {}) {
  const length = before + gap * (count - 1) + after, line = centreLine([[0, 0], [0, length]], {}), cones = []; for (let k = 0; k < count; k++) cones.push({ x: 0, z: before + gap * k, turn: 0.2 * k, slalom: true });
  for (const z of [before - 14, length - after + 14]) for (const x of [-1.9, 1.9]) cones.push({ x, z, turn: 0.4, gate: true }, { x: x * 1.32, z, turn: 0.9, gate: true });
  return { kind: 'slalom', line, half: lane, cones, gates: [{ x: 0, z: before - 14, heading: 0, width: 3.8 }, { x: 0, z: length - after + 14, heading: 0, width: 3.8 }] };
}
