// The course of the brake play: the line this site already publishes for the Michigan 2024 endurance course (assets/model-tour/brake-track-20261227/),
// made into a road with a width, a line to drive on it, and how fast each bend can be taken. Rules only: no THREE, no DOM. See tools/studio-play-20270119/race.md.
import { LINE } from '../../assets/model-tour/brake-track-20261227/track.js';
import { clamp, mix } from './race-core.js';

export const LARGER = 1.5;    // the published line drawn so many times as large, its shape as it is (PLAY: a car half as fast again needs half as much more of everything, or there would be no time left to see a bend)
export const ROAD = 8.5;      // m, width of the road, wider by about as much (PLAY; RULES, Formula SAE endurance: at least 4.5 m)
export const NODES = 860;     // points along the course, about 2 m apart
const SOFTEN = 5 * LARGER;    // m, how far the drawn line's corners are rounded into bends (PLAY: the line has a point every 1 to 48 m, before it is drawn larger)
const KEEP = 1.5;             // m the middle of the car keeps from the edge of the road on its line: half a car and a little
const TIGHTEST = 10 * LARGER; // m, no bend of the driving line is meant to be tighter: in the hairpins it stays on the outside

let made = null;
// The course, worked out once and then kept. Everything is by node; s of node i is i * step, in metres along the middle of the road from the timing line.
export function course() {
  if (made) return made;
  const points = [[0, 0]]; for (let i = 0, x = 0, y = 0; i < LINE.length; i += 2) { x += LINE[i]; y += LINE[i + 1]; const p = [x / 10 * LARGER, -y / 10 * LARGER]; if (i) points.push(p); else points[0] = p; } // its y runs down, ours up; tenths of a metre
  // even(): so many points at equal distances along a closed line.
  const even = (line, count) => {
    const far = [0]; for (let i = 1; i <= line.length; i++) { const a = line[i - 1], b = line[i % line.length]; far.push(far[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
    const long = far.at(-1), out = []; for (let i = 0, j = 0; i < count; i++) { const s = i * long / count; while (far[j + 1] <= s) j++; const u = (s - far[j]) / (far[j + 1] - far[j]), a = line[j], b = line[(j + 1) % line.length]; out.push([mix(a[0], b[0], u), mix(a[1], b[1], u)]); }
    return [out, long];
  };
  const [fine] = even(points, Math.round(1218 * LARGER)), near = Math.ceil(3 * SOFTEN), weight = Array.from({ length: 2 * near + 1 }, (_, k) => Math.exp(-((k - near) ** 2) / 2 / SOFTEN ** 2)), whole = weight.reduce((a, b) => a + b);
  const soft = fine.map((_, i) => [0, 1].map((d) => weight.reduce((sum, w, k) => sum + w * fine[(i + k - near + fine.length) % fine.length][d], 0) / whole));
  const [middle, length] = even(soft, NODES), step = length / NODES, at = (i) => (i + NODES) % NODES;
  const normal = middle.map((_, i) => { const a = middle[at(i - 1)], b = middle[at(i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }); // to the left
  const bends = (line) => line.map((b, i) => { const a = line[at(i - 1)], c = line[at(i + 1)], p = Math.hypot(b[0] - a[0], b[1] - a[1]), q = Math.hypot(c[0] - b[0], c[1] - b[1]), d = Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]); return Math.atan2(Math.sin(d), Math.cos(d)) / ((p + q) / 2); });
  // The line to drive: the least bent one inside the road (each point moved to where a thin springy strip would lie, over and over).
  const bent = bends(middle), most = ROAD / 2 - KEEP, low = [], high = [];
  for (let i = 0; i < NODES; i++) { let k = 0; for (let d = -2; d <= 2; d++) if (Math.abs(bent[at(i + d)]) > Math.abs(k)) k = bent[at(i + d)]; const inside = clamp(1 / Math.abs(k || 1e-6) - TIGHTEST, -most, most); high.push(k > 0 ? inside : most); low.push(k < 0 ? -inside : -most); }
  const aside = new Array(NODES).fill(0), line = middle.map((p) => [...p]);
  for (let round = 0; round < 1600; round++) for (let i = 0; i < NODES; i++) {
    const a = line[at(i - 2)], b = line[at(i - 1)], c = line[at(i + 1)], d = line[at(i + 2)], [x, y] = middle[i], [nx, ny] = normal[i];
    const goal = ((4 * (b[0] + c[0]) - a[0] - d[0]) / 6 - x) * nx + ((4 * (b[1] + c[1]) - a[1] - d[1]) / 6 - y) * ny;
    aside[i] = clamp(aside[i] + (goal - aside[i]) * 1.7, low[i], high[i]); line[i][0] = x + nx * aside[i]; line[i][1] = y + ny * aside[i];
  }
  const raw = bends(line), bend = raw.map((k, i) => (raw[at(i - 1)] + 2 * k + raw[at(i + 1)]) / 4);
  return (made = Object.freeze({ length, step, middle, normal, line, aside, bend }));
}
// The road at s metres: middle, heading, the driving line and its bend (1/m, plus to the left).
export function roadAt(s) {
  const { length, step, middle, line, bend } = course(), f = (((s % length) + length) % length) / step, i = Math.floor(f) % NODES, j = (i + 1) % NODES, u = f - Math.floor(f);
  return { x: mix(middle[i][0], middle[j][0], u), y: mix(middle[i][1], middle[j][1], u), heading: Math.atan2(middle[j][1] - middle[i][1], middle[j][0] - middle[i][0]), lineX: mix(line[i][0], line[j][0], u), lineY: mix(line[i][1], line[j][1], u), bend: mix(bend[i], bend[j], u) };
}
// Where a point is on the road: s, and how far to the left of the middle. Looks only around `near` (m): the course passes itself 23 m away.
export function placeOn(x, y, near) {
  const { length, step, middle } = course(), from = Math.floor(near / step) - 4; let best = Infinity, s = near, across = 0;
  for (let k = 0; k < 12; k++) {
    const i = ((from + k) % NODES + NODES) % NODES, a = middle[i], b = middle[(i + 1) % NODES], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
    const u = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / l / l, 0, 1), px = x - a[0] - dx * u, py = y - a[1] - dy * u, d = px * px + py * py;
    if (d < best) { best = d; s = (from + k + u) * step; across = Math.sqrt(d) * Math.sign(dx * py - dy * px); }
  }
  return { s, across, length };
}
// Corners: every place where the driving line bends enough to matter, with its safe speed for a given side grip (m/s^2) and top speed.
// side: the grip, or a function that gives the speed for a bend (1/m), for a car whose wings give it more grip the faster it goes.
export function corners(side, top, matter = 0.86) {
  const { bend, step } = course(), fair = typeof side === 'function' ? side : (k) => Math.sqrt(side / k), safe = bend.map((k) => Math.min(top, fair(Math.max(1e-6, Math.abs(k))))), out = [];
  for (let i = 0; i < NODES; i++) {
    let least = safe[i] < top * matter; for (let d = -4; d <= 4 && least; d++) { const v = safe[(i + d + NODES) % NODES]; if (v < safe[i] || (v === safe[i] && d < 0)) least = false; }
    if (!least) continue;
    let from = i; while (from > 0 && safe[from - 1] < safe[i] * 1.06 && Math.sign(bend[from - 1]) === Math.sign(bend[i])) from--;
    let to = i; while (to < NODES - 1 && safe[to + 1] < safe[i] * 1.06 && Math.sign(bend[to + 1]) === Math.sign(bend[i])) to++;
    out.push(Object.freeze({ s: from * step, end: to * step, tip: i * step, safe: safe[i], hand: bend[i] > 0 ? 'left' : 'right', radius: 1 / Math.abs(bend[i]) }));
  }
  return { safe, list: out };
}
