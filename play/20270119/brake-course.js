// The road of the brake play as it is seen, from the one source its rules use (race-course.js): the same middle line, the same width. What
// stands and is painted along it: kerbs, cones on the outside of the bends one brakes for, braking boards with three, two and one stripes, the striped
// braking zones, chevrons round the tight bends, beds of gravel, and how much room there is up to the barrier. Pure: no THREE, no page. Rules' axes (x, y; y to the left of x); `line` is the same road in the scene's axes (x, z = -y).
// Told in tools/studio-play-20270119/brakeSim.md.
import { NODES, ROAD, course } from './race-course.js';
import { CAR, chance, clamp, mix } from './race-core.js';

export const HALF = ROAD / 2;          // m, the painted edge: here the middle of the car is off the road (rules: OUT)
export const CONE_OUT = 0.26;          // m, a cone's middle stands this far outside the paint, so its foot (0.146 m) is clear of it
export const CONE_FOOT = 0.146;        // m, half its foot
export const CAR_SIZE = Object.freeze({ half: CAR.wide / 2, nose: CAR.nose, tail: CAR.long - CAR.nose }); // m from the centre of mass: half the width over the tyres, to the nose, to the tail
export const LEAD = 0.42, LATE = 0.28;  // s: the striped zone begins this long before the last moment for a firm pedal, at the usual speed (up to a third sooner, and so longer, before a bend that wants less than half of it: the hairpin); how late a person is, to press and to let go
export const KERB = 0.9;                // m, width of a kerb, outside the asphalt
const POST_STEP = 6, EDGE_POST = 1.0;   // m from one slim post to the next, and outside the paint
const EDGE_BOARD = 1.35, EDGE_CHEVRON = 3.4; // m outside the paint
export const GRASS = 10.6, RUNOFF = 17.5;      // m from the middle to the barrier: usually, and on the outside of a bend one brakes for, where the course leaves that much

const turn = (d) => Math.atan2(Math.sin(d), Math.cos(d));
let made = null, drawn = null;

// The road's middle as a smooth curve through the rules' own points (Catmull-Rom), one point about every half metre, in the scene's axes.
// sample(s, aside, out): { x, z, heading, bend }; heading 0 along +z, plus to the left; s in metres along the rules' road.
export function line() {
  if (drawn) return drawn;
  const { middle, aside, length, step } = course(), part = 4, n = NODES * part, at = (i) => middle[(i + NODES) % NODES], points = [], heading = new Float64Array(n), bend = new Float64Array(n), drive = new Float64Array(n);
  for (let i = 0; i < NODES; i++) { const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; for (let k = 0; k < part; k++) { const u = k / part, f = (p, q, r, s) => 0.5 * (2 * q + (r - p) * u + (2 * p - 5 * q + 4 * r - s) * u * u + (3 * q - p - 3 * r + s) * u ** 3); points.push([f(a[0], b[0], c[0], d[0]), -f(a[1], b[1], c[1], d[1])]); drive[i * part + k] = f(aside[(i - 1 + NODES) % NODES], aside[i], aside[(i + 1) % NODES], aside[(i + 2) % NODES]); } }
  const p = (k) => points[(k % n + n) % n]; for (let k = 0; k < n; k++) heading[k] = Math.atan2(p(k + 1)[0] - p(k - 1)[0], p(k + 1)[1] - p(k - 1)[1]);
  for (let k = 0; k < n; k++) bend[k] = turn(heading[(k + 2) % n] - heading[(k - 2 + n) % n]) / (4 * step / part);
  const gap = length / n;
  const sample = (s, off = 0, out = {}) => { const f = ((s / gap) % n + n) % n, k = Math.floor(f) % n, m = (k + 1) % n, t = f - Math.floor(f), h = heading[k] + turn(heading[m] - heading[k]) * t; out.heading = h; out.bend = mix(bend[k], bend[m], t); out.x = mix(points[k][0], points[m][0], t) + Math.cos(h) * off; out.z = mix(points[k][1], points[m][1], t) - Math.sin(h) * off; return out; };
  return (drawn = Object.freeze({ points, closed: true, length, step: gap, bend, heading, sample, drive })); // drive: the driving line, metres to the left of the middle
}

// corners: road().corners of brake-core.js. usual: the speed a car usually has, by node.
// slowing(speed): m/s^2, what a held pedal and the air take.
export function furniture({ corners, usual, step, slowing }) {
  if (made) return made;
  const road = line(), { length, points } = road, n = points.length, q = {}, cones = [], boards = [], chevrons = [], zones = [];
  // Free of the road itself? The course passes itself no nearer than 24 m, but the inside of a hairpin is narrow.
  const clear = (x, z, s, least) => { for (let k = 0; k < n; k += 2) { let away = Math.abs(k * road.step - s); away = Math.min(away, length - away); if (away < 3) continue; const dx = points[k][0] - x, dz = points[k][1] - z; if (dx * dx + dz * dz < least * least) return false; } return true; };
  const stand = (s, off) => { road.sample(s, off, q); return { x: q.x, z: q.z, heading: q.heading }; };
  // The bends that need the pedal, each with its zone. It is as long as a held pedal needs: who presses at its beginning and lets go at its end, both
  // LATE, has the bend's speed. The rest of the way to the bend is in hand.
  const reach = (v, safe) => { let s = v * LATE, t = 0; const way = []; while (v > safe && t < 5) { v -= slowing(v) / 120; s += v / 120; t += 1 / 120; way.push(s); } return way[Math.max(0, way.length - Math.round(LATE * 120))] ?? s; };
  corners.forEach((corner, index) => { if (!corner.pedal) return; const v = usual[Math.round(corner.board / step) % usual.length]; const from = corner.board - LEAD * clamp(v / corner.safe / 1.7, 1, 1.35) * v; zones.push(Object.freeze({ corner: index, from, to: Math.min(corner.s - 1, corner.board - LEAD * v + Math.max(5, reach(v, corner.safe))), bend: corner.tip, hand: corner.hand, radius: corner.radius })); });
  for (let i = 1; i < zones.length; i++) if (zones[i].from < zones[i - 1].to + 6) zones[i] = Object.freeze({ ...zones[i], from: zones[i - 1].to + 6 });
  // Kerbs: on the inside round the tightest point of every bend, and on the outside where the driving line comes out of one.
  const kerbs = [], sharp = (s) => { let most = 0; for (let d = -6; d <= 6; d += 2) { road.sample(s + d, 0, q); if (Math.abs(q.bend) > Math.abs(most)) most = q.bend; } return most; };
  for (const side of [1, -1]) { let from = null; const wanted = (s) => { const b = sharp(s) * side; road.sample(s, 0, q); const line_ = road.drive[Math.round(s / road.step) % n] * side; return b > 0.020 || (line_ > 1.0 && -sharp(s - 13) * side > 0.020 && b > -0.020); }; for (let s = 6; s <= length - 6; s += 1) { const on = s < length - 7 && wanted(s); if (on && from === null) from = s; else if (!on && from !== null) { if (s - from > 5) kerbs.push(Object.freeze({ side, from: from - 1.5, to: s + 1.5 })); from = null; } } }
  // Cones: only on the outside of a bend one brakes for, from where the car turns in to where it is through; that is where a little too fast ends. Not on a kerb.
  for (const zone of zones) {
    const { tip, s: turnIn, hand } = corners[zone.corner], side = hand === 'left' ? -1 : 1, gap = 3.4; for (let s = turnIn - 10; s <= tip + 10; s += gap) {
      const w = (s + length) % length; road.sample(w, 0, q); if (q.bend * side > 0.0135 || kerbs.some((k) => k.side === side && w > k.from - 0.4 && w < k.to + 0.4)) continue; const at = stand(w, side * (HALF + CONE_OUT));
      if (clear(at.x, at.z, w, HALF + 0.2) && !cones.some((c) => (c.x - at.x) ** 2 + (c.z - at.z) ** 2 < 1.2)) cones.push({ x: at.x, z: at.z, y: 0, turn: chance(17 + side, Math.round(w * 10)) * Math.PI / 2, side, s: w });
    }
  }
  // Boards: three stripes, two, one, on both sides; the last stands where the zone begins.
  zones.forEach((zone, k) => { const before = k ? zones[k - 1].bend : -length, v = usual[Math.round(((zone.from + length) % length) / step) % usual.length], gap = clamp(v * 0.5, 8, 20); for (let stripes = 3; stripes >= 1; stripes--) { const s = zone.from - (stripes - 1) * gap; if (s < before + 6) continue; for (const side of [1, -1]) { const at = stand(s, side * (HALF + EDGE_BOARD)); if (clear(at.x, at.z, s, HALF + 0.6)) boards.push({ ...at, s, side, stripes, zone: k }); } } });
  // Chevrons: round the outside of the tight bends, each facing the car that comes.
  for (const zone of zones) { if (zone.radius > 38) continue; const corner = corners[zone.corner], out = corner.hand === 'left' ? -1 : 1, many = zone.radius < 17 ? 7 : 5, gap = clamp(zone.radius * 0.24, 2.8, 5.6); for (let k = 0; k < many; k++) { const s = corner.tip + (k - (many - 1) * 0.36) * gap, at = stand(s, out * (HALF + EDGE_CHEVRON)); if (!clear(at.x, at.z, s, HALF + 0.9)) continue; const eye = stand(Math.max(corner.board, s - 36), 0); chevrons.push({ x: at.x, z: at.z, heading: Math.atan2(at.x - eye.x, at.z - eye.z), hand: corner.hand, s }); } }
  for (const b of [...boards, ...chevrons]) for (let i = cones.length - 1; i >= 0; i--) if ((cones[i].x - b.x) ** 2 + (cones[i].z - b.z) ** 2 < 0.36) cones.splice(i, 1);
  // Slim posts at an even step beside the paint, where nothing else stands: what rushes by.
  const posts = []; for (const side of [1, -1]) for (let s = 14; s < length - 8; s += POST_STEP) { road.sample(s, 0, q); if (q.bend * side > 0.023 || kerbs.some((k) => k.side === side && s > k.from - 1 && s < k.to + 1)) continue; const at = stand(s, side * (HALF + EDGE_POST)); if (!clear(at.x, at.z, s, HALF + 0.6) || [...boards, ...chevrons, ...cones].some((b) => (b.x - at.x) ** 2 + (b.z - at.z) ** 2 < 1.7)) continue; posts.push({ ...at, y: 0, s, side }); }
  // How far it is to the barrier, [left, right] by the line's own points: grass, more of it behind the bends one brakes for, less where the course comes past itself or
  // turns round a point. A coarse look first; then the least of its neighbours, evened out, so that a rail runs smoothly and never nearer than found.
  const every = 6, coarse = Math.floor(n / every), rooms = [1, -1].map((side) => {
    const found = Array.from({ length: coarse }, (_, i) => {
      const k = i * every, s = k * road.step; let want = GRASS, b = 0; for (let d = -10; d <= 10; d += 2) b = Math.max(b, road.bend[(k + d + n) % n] * side);
      for (const zone of zones) { const c = corners[zone.corner]; if ((c.hand === 'left' ? -1 : 1) !== side) continue; let d = s - c.tip; if (d < -length / 2) d += length; want = Math.max(want, mix(GRASS, RUNOFF, clamp((d + 30) / 15, 0, 1) * clamp((52 - d) / 20, 0, 1))); }
      if (b > 1e-6) want = Math.min(want, Math.max(HALF + KERB + 1.3, 1 / b - 3.6));
      for (; want > HALF + KERB + 1.3; want -= 0.4) { const at = stand(s, side * want); let ok = true; for (let m = 0; m < n && ok; m += every) { let away = Math.abs(m - k); away = Math.min(away, n - away) * road.step; if (away > 21) { const dx = points[m][0] - at.x, dz = points[m][1] - at.z; if (dx * dx + dz * dz < (want + 0.8) ** 2) ok = false; } } if (ok) break; }
      return want;
    }), least = found.map((_, i) => Math.min(...[-2, -1, 0, 1, 2].map((d) => found[(i + d + coarse) % coarse]))), even = least.map((_, i) => [-2, -1, 0, 1, 2].reduce((sum, d) => sum + least[(i + d + coarse) % coarse], 0) / 5);
    return Float64Array.from({ length: n + 1 }, (_, k) => { const u = (k % n) / every, i = Math.floor(u) % coarse, f = Math.floor(u) >= coarse ? 0 : u - Math.floor(u); return mix(even[i], even[(i + 1) % coarse], f); });
  });
  // Gravel, where one brakes hardest (the landscape draws six beds).
  const gravel = zones.map((zone) => ({ zone, much: usual[Math.round(corners[zone.corner].board / step) % usual.length] - corners[zone.corner].safe })).sort((a, b) => b.much - a.much).slice(0, 6).map(({ zone }) => { const c = corners[zone.corner]; return Object.freeze({ side: c.hand === 'left' ? -1 : 1, from: c.tip - 14, to: c.tip + 26, inner: HALF + KERB + 0.7, outer: 60 }); });
  // Tyres in front of the barrier, where a car that was too fast would arrive; a plain rail elsewhere.
  const walls = zones.map((zone) => { const c = corners[zone.corner]; return Object.freeze({ side: c.hand === 'left' ? -1 : 1, from: c.tip - 12, to: c.tip + 36 }); });
  // By place along the road, so that the rules look only at the near ones.
  cones.sort((a, b) => a.s - b.s);
  return (made = Object.freeze({ cones, boards, chevrons, posts, zones, kerbs, gravel, rooms, walls }));
}
// metres from the middle to the barrier's face, `s` along the road, on the left (side 1) or the right (-1)
export const roomBeside = (s, side) => { const road = line(), list = made.rooms[side > 0 ? 0 : 1], f = ((s / road.step) % road.points.length + road.points.length) % road.points.length, k = Math.floor(f); return mix(list[k], list[k + 1], f - k); };
