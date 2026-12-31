// The seat's back as the visitor works on it: where a place on the flat cloth lies on the table, and which place is under a finger. Numbers only: no picture, no page.
//
// The surface is the project's own (tools/carbon-seat-20261223/surface.py), baked into one file by tools/studio-play-20270119/carbon-asset.py. The mold lies with its back up,
// as on the project page ("Twill cloth was draped over the back of the mold"): the shoulders away from the visitor, the front edge towards them.
// u and v are millimetres on the cloth laid out flat, as in carbon-core.js: u to the visitor's right of the centre line, v along the spine from the front edge.
// The table's own axes are metres: x to the right, y up from the steel top, z towards the visitor; the origin is the middle of the top.
import { CELLS, GRID, seen, unseen } from './carbon-core.js';

const C20 = Math.cos(Math.PI / 9), S20 = Math.sin(Math.PI / 9), MIDDLE = 0.29; // the way the mold leaves the shell is 20 degrees off the seat's own back; MIDDLE: half way along the spine, m
export const LIES = Object.freeze({ x: -0.1, y: 0.135, z: -0.03 }); // where the mold lies: its middle, and how high its back stands over the steel top
export const SHEET = Object.freeze({ u: 456, v0: -60, v1: 972, step: 12 }); // the cloth that comes off the roll: half its width, its two ends, and the net it is drawn with, mm
const clamp = (a, low, high) => (a < low ? low : a > high ? high : a);

export function makeSurface({ net, columns, rows, step, u0, v0 }) {
  const basis = new Float64Array(8), slope = new Float64Array(8);
  const weights = (t, d, out, k) => {
    if (d) { out[k] = -((1 - t) ** 2) / 2 / step; out[k + 1] = (3 * t * t - 4 * t) / 2 / step; out[k + 2] = (-3 * t * t + 2 * t + 1) / 2 / step; out[k + 3] = (t * t) / 2 / step; } else { out[k] = (1 - t) ** 3 / 6; out[k + 1] = (3 * t ** 3 - 6 * t * t + 4) / 6; out[k + 2] = (-3 * t ** 3 + 3 * t * t + 3 * t + 1) / 6; out[k + 3] = t ** 3 / 6; }
  };
  // the place itself (at), and the ways along u and v there (along, up), in the table's axes, metres
  function look(u, v, at, along = null, up = null) {
    const a = clamp((-u - u0) / step, 0, columns - 3 - 1e-9), b = clamp((v - v0) / step, 0, rows - 3 - 1e-9), i = Math.floor(a), j = Math.floor(b), p = [0, 0, 0], q = [0, 0, 0], r = [0, 0, 0];
    weights(a - i, 0, basis, 0); weights(b - j, 0, basis, 4); if (along) { weights(a - i, 1, slope, 0); weights(b - j, 1, slope, 4); }
    for (let n = 0; n < 4; n++) for (let m = 0; m < 4; m++) {
      const k = 3 * ((j + n) * columns + i + m), w = basis[4 + n] * basis[m], wu = along ? basis[4 + n] * slope[m] : 0, wv = along ? slope[4 + n] * basis[m] : 0;
      for (let c = 0; c < 3; c++) { p[c] += w * net[k + c]; q[c] += wu * net[k + c]; r[c] += wv * net[k + c]; }
    }
    turn(p, at); at[0] += LIES.x; at[1] += LIES.y; at[2] += LIES.z + MIDDLE;
    if (along) { turn(q, along); turn(r, up); for (let c = 0; c < 3; c++) along[c] *= -1000; for (let c = 0; c < 3; c++) up[c] *= 1000; } // (per millimetre of cloth, a metre of table: about 1)
    return at;
  }
  // the seat's axes to the table's: a turn, no mirror
  function turn(p, out) { out[0] = -p[0] / 1000; out[1] = (p[1] * C20 - p[2] * S20) / 1000; out[2] = -(p[1] * S20 + p[2] * C20) / 1000; return out; }
  const point = (p, out = [0, 0, 0]) => { turn(p, out); out[0] += LIES.x; out[1] += LIES.y; out[2] += LIES.z + MIDDLE; return out; };

  // ---- the net everything is drawn from: place, way along u, way along v, and the way out of the surface ----
  const wide = Math.round((2 * SHEET.u) / SHEET.step) + 1, tall = Math.round((SHEET.v1 - SHEET.v0) / SHEET.step) + 1, count = wide * tall;
  const at = new Float32Array(3 * count), along = new Float32Array(3 * count), up = new Float32Array(3 * count), out = new Float32Array(3 * count), one = [0, 0, 0], two = [0, 0, 0], three = [0, 0, 0];
  for (let j = 0; j < tall; j++) for (let i = 0; i < wide; i++) {
    const k = 3 * (j * wide + i); look(-SHEET.u + i * SHEET.step, SHEET.v0 + j * SHEET.step, one, two, three);
    const n = [two[1] * three[2] - two[2] * three[1], two[2] * three[0] - two[0] * three[2], two[0] * three[1] - two[1] * three[0]], long = Math.hypot(...n) || 1; // (along x up: away from the driver, so up from the table)
    for (let c = 0; c < 3; c++) { at[k + c] = one[c]; along[k + c] = two[c]; up[k + c] = three[c]; out[k + c] = n[c] / long; }
  }
  // a place between the net's knots, `lift` metres off the surface. where: [x, y, z] and, if asked for, the way out
  function spot(u, v, lift, where, normal = null) {
    const a = clamp((u + SHEET.u) / SHEET.step, 0, wide - 1.0001), b = clamp((v - SHEET.v0) / SHEET.step, 0, tall - 1.0001), i = Math.floor(a), j = Math.floor(b), s = a - i, t = b - j, k = 3 * (j * wide + i), w = 3 * wide;
    const p = (1 - s) * (1 - t), q = s * (1 - t), r = (1 - s) * t, o = s * t; let nx = 0, ny = 0, nz = 0;
    nx = out[k] * p + out[k + 3] * q + out[k + w] * r + out[k + w + 3] * o; ny = out[k + 1] * p + out[k + 4] * q + out[k + w + 1] * r + out[k + w + 4] * o; nz = out[k + 2] * p + out[k + 5] * q + out[k + w + 2] * r + out[k + w + 5] * o;
    for (let c = 0; c < 3; c++) where[c] = at[k + c] * p + at[k + 3 + c] * q + at[k + w + c] * r + at[k + w + 3 + c] * o + lift * (c === 0 ? nx : c === 1 ? ny : nz);
    if (normal) { const l = Math.hypot(nx, ny, nz) || 1; normal[0] = nx / l; normal[1] = ny / l; normal[2] = nz / l; } return where;
  }

  // ---- what is under a finger ----
  // The cells of the rules, two by two, as triangles: a ray is tried against all of them (about three thousand: a tenth of a millisecond).
  const faces = [];
  for (let j = 0; j < GRID.rows; j += 2) for (let i = 0; i < GRID.columns; i += 2) {
    let on = false; for (let b = 0; b < 2; b++) for (let a = 0; a < 2; a++) if (CELLS.of[(j + b) * GRID.columns + i + a] >= 0) on = true; if (!on) continue;
    const u = GRID.x0 + i * GRID.cell, v = GRID.v0 + j * GRID.cell, d = 2 * GRID.cell, corner = [[u, v], [u + d, v], [u, v + d], [u + d, v + d]].map(([x, y]) => [x, y, ...look(x, y, [0, 0, 0])]);
    faces.push(corner[0], corner[1], corner[2], corner[3], corner[2], corner[1]);
  }
  const face = new Float64Array(faces.length * 5); faces.forEach((c, k) => face.set(c, 5 * k));
  // from: the eye, way: a unit direction, both in the table's axes. The nearest place: [u, v, distance], or null
  function hit(from, way) {
    let best = Infinity, bu = 0, bv = 0; const [ox, oy, oz] = from, [dx, dy, dz] = way;
    for (let k = 0; k < face.length; k += 15) {
      const ax = face[k + 2], ay = face[k + 3], az = face[k + 4], ex = face[k + 7] - ax, ey = face[k + 8] - ay, ez = face[k + 9] - az, fx = face[k + 12] - ax, fy = face[k + 13] - ay, fz = face[k + 14] - az;
      const px = dy * fz - dz * fy, py = dz * fx - dx * fz, pz = dx * fy - dy * fx, det = ex * px + ey * py + ez * pz; if (det > -1e-12 && det < 1e-12) continue;
      const tx = ox - ax, ty = oy - ay, tz = oz - az, s = (tx * px + ty * py + tz * pz) / det; if (s < -1e-9 || s > 1 + 1e-9) continue;
      const qx = ty * ez - tz * ey, qy = tz * ex - tx * ez, qz = tx * ey - ty * ex, t = (dx * qx + dy * qy + dz * qz) / det; if (t < -1e-9 || s + t > 1 + 1e-9) continue;
      const far = (fx * qx + fy * qy + fz * qz) / det; if (far <= 1e-6 || far >= best) continue;
      best = far; bu = face[k] + s * (face[k + 5] - face[k]) + t * (face[k + 10] - face[k]); bv = face[k + 1] + s * (face[k + 6] - face[k + 1]) + t * (face[k + 11] - face[k + 1]);
    }
    return best < Infinity ? [bu, bv, best] : null;
  }

  // ---- beside the seat: a level plane over the table ----
  // The spine's z by v, so that a hand which leaves the seat goes on at the same pace.
  const spine = []; for (let v = GRID.v0; v <= GRID.v0 + GRID.rows * GRID.cell; v += 24) spine.push([v, look(0, v, [0, 0, 0])[2]]);
  // Before the front edge, where the spine drops into the tray, it goes on over the table's own front at an even pace.
  const TURNS = 120, PACE = 0.7;
  const zOf = (v) => { if (v < TURNS) return zOf(TURNS) + PACE * (TURNS - v) / 1000; const n = spine.length, k = clamp(Math.floor((v - spine[0][0]) / 24), 0, n - 2), [a, za] = spine[k], [b, zb] = spine[k + 1]; return za + ((v - a) / (b - a)) * (zb - za); };
  const front = zOf(TURNS), vOf = (z) => { if (z > front) return TURNS - (z - front) * 1000 / PACE; let k = 0; while (k < spine.length - 2 && spine[k + 1][1] > z) k++; const [a, za] = spine[k], [b, zb] = spine[k + 1]; return a + ((z - za) / (zb - za)) * (b - a); };
  const LEVEL = 0.03; // m over the steel
  // the hand of the rules, x as seen and v, in space: on the seat where it touches, elsewhere over the table
  function hand(x, v, where, normal) {
    const u = unseen(x, v), i = Math.floor((u - GRID.x0) / GRID.cell), j = Math.floor((v - GRID.v0) / GRID.cell), on = i >= 0 && i < GRID.columns && j >= 0 && j < GRID.rows && CELLS.of[j * GRID.columns + i] >= 0;
    if (on) { spot(u, v, 0, where, normal); return true; }
    where[0] = LIES.x + x / 1000; where[1] = LEVEL; where[2] = zOf(v); if (normal) { normal[0] = 0; normal[1] = 1; normal[2] = 0; } return false;
  }
  // the other way: where a ray meets that plane, as the rules' x and v
  const beside = (from, dir) => { const t = (LEVEL - from[1]) / dir[1]; return !(t > 0) ? null : [(from[0] + t * dir[0] - LIES.x) * 1000, vOf(from[2] + t * dir[2])]; };
  return { look, turn, point, spot, hit, hand, beside, zOf, vOf, seen, unseen, grid: { wide, tall, count, at, along, up, out } };
}
