// What nobody can see from where one may stand is left out. Rays from eyes on the free floor (standing and sitting) and from every player's place.
import { layout } from './lib.mjs';
export class Tree {      // a tree of boxes over triangles, for one question: is anything between two points?
  constructor(P) {
    const n = P.length / 9; this.P = P; this.id = new Uint32Array(n).map((_, i) => i); const C = new Float32Array(3 * n), B = this.B = new Float32Array(6 * n);
    for (let t = 0; t < n; t++) for (let k = 0; k < 3; k++) { const a = P[9 * t + k], b = P[9 * t + 3 + k], c = P[9 * t + 6 + k]; B[6 * t + k] = Math.min(a, b, c); B[6 * t + 3 + k] = Math.max(a, b, c); C[3 * t + k] = (B[6 * t + k] + B[6 * t + 3 + k]) / 2; }
    this.box = []; this.kid = []; this.build(C, 0, n); this.box = new Float32Array(this.box); this.kid = new Int32Array(this.kid);
  }
  build(C, from, to) {
    const me = this.kid.length / 2, b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], id = this.id, B = this.B; for (let i = from; i < to; i++) for (let k = 0; k < 3; k++) { b[k] = Math.min(b[k], B[6 * id[i] + k]); b[k + 3] = Math.max(b[k + 3], B[6 * id[i] + 3 + k]); }
    this.box.push(...b); this.kid.push(0, 0); if (to - from <= 4) { this.kid[2 * me] = -from - 1; this.kid[2 * me + 1] = to; return me; }
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = from; i < to; i++) for (let k = 0; k < 3; k++) { const x = C[3 * id[i] + k]; lo[k] = Math.min(lo[k], x); hi[k] = Math.max(hi[k], x); } const k = [0, 1, 2].sort((x, y) => hi[y] - lo[y] - hi[x] + lo[x])[0]; let mid = (lo[k] + hi[k]) / 2, i = from, j = to - 1;
    while (i <= j) { if (C[3 * id[i] + k] < mid) i++; else { const q = id[i]; id[i] = id[j]; id[j] = q; j--; } } if (i === from || i === to) { id.subarray(from, to).sort((x, y) => C[3 * x + k] - C[3 * y + k]); i = (from + to) >> 1; }
    const l = this.build(C, from, i), r = this.build(C, i, to); this.kid[2 * me] = l; this.kid[2 * me + 1] = r; return me;
  }
  blocked(a, b) {
    const d0 = b[0] - a[0], d1 = b[1] - a[1], d2 = b[2] - a[2], i0 = 1 / (d0 || 1e-12), i1 = 1 / (d1 || 1e-12), i2 = 1 / (d2 || 1e-12), S = this.stack ||= new Int32Array(128), X = this.box, K = this.kid, P = this.P, id = this.id; let n = 1; S[0] = 0;
    while (n) {
      const q = S[--n], o = 6 * q; let x0 = (X[o] - a[0]) * i0, x1 = (X[o + 3] - a[0]) * i0, y0 = (X[o + 1] - a[1]) * i1, y1 = (X[o + 4] - a[1]) * i1, z0 = (X[o + 2] - a[2]) * i2, z1 = (X[o + 5] - a[2]) * i2; const lo = Math.max(Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1), 0), hi = Math.min(Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1), 1); if (lo > hi) continue;
      if (K[2 * q] >= 0) { S[n++] = K[2 * q]; S[n++] = K[2 * q + 1]; continue; }
      for (let i = -K[2 * q] - 1; i < K[2 * q + 1]; i++) { const t = 9 * id[i], ax = P[t], ay = P[t + 1], az = P[t + 2], e1x = P[t + 3] - ax, e1y = P[t + 4] - ay, e1z = P[t + 5] - az, e2x = P[t + 6] - ax, e2y = P[t + 7] - ay, e2z = P[t + 8] - az, px = d1 * e2z - d2 * e2y, py = d2 * e2x - d0 * e2z, pz = d0 * e2y - d1 * e2x, det = e1x * px + e1y * py + e1z * pz; if (Math.abs(det) < 1e-14) continue; const f = 1 / det, sx = a[0] - ax, sy = a[1] - ay, sz = a[2] - az, u = (sx * px + sy * py + sz * pz) * f; if (u < 0 || u > 1) continue; const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, v = (d0 * qx + d1 * qy + d2 * qz) * f; if (v < 0 || u + v > 1) continue; const w = (e2x * qx + e2y * qy + e2z * qz) * f; if (w > 1e-4 && w < .9999) return true; }
    }
    return false;
  }
}
const inside = (p, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) if ((poly[i][1] > p[1]) !== (poly[j][1] > p[1]) && p[0] < (poly[j][0] - poly[i][0]) * (p[1] - poly[i][1]) / (poly[j][1] - poly[i][1]) + poly[i][0]) c = !c; return c; };
const ROOM = [layout.room.x, layout.room.y], solid = layout.items.filter((i) => i.solid !== false && i.footprint);
export const FREE = []; for (let x = ROOM[0][0] + .35; x < ROOM[0][1] - .3; x += .5) for (let y = ROOM[1][0] + .35; y < ROOM[1][1] - .3; y += .5) if (!solid.some((i) => inside([x, y], i.footprint))) FREE.push([x, y]);
export function eyesFor(box, item) {      // box: [x0, y0, z0, x1, y1, z1]
  const c = [(box[0] + box[3]) / 2, (box[1] + box[4]) / 2], R = Math.hypot(box[3] - box[0], box[4] - box[1]) / 2, bins = new Map(); for (const p of FREE) { const d = Math.hypot(p[0] - c[0], p[1] - c[1]) - R, b = d < .4 ? 0 : d < 1.2 ? 1 : d < 3 ? 2 : d < 7 ? 3 : 4, a = Math.floor((Math.atan2(p[1] - c[1], p[0] - c[0]) / Math.PI + 1) * (b < 2 ? 30 : 10)), k = a + ':' + b; if (!bins.has(k)) bins.set(k, p); }
  const eyes = []; for (const [x, y] of bins.values()) for (const z of [1.65, .95]) eyes.push([x, y, z]); for (const v of Object.values(layout.cameras)) if (v.position[2] < 2.5) eyes.push(v.position); /* where the approved pictures were taken from */ const it = layout.items.find((i) => i.id === item), pl = it?.play; if (pl) { const h = pl.hands || pl.look; for (const e of [[...pl.stand, pl.eye || 1.65], [...pl.stand, 1.65], ...(h ? [[(pl.stand[0] * 2 + h[0]) / 3, (pl.stand[1] * 2 + h[1]) / 3, (pl.eye || 1.65) + .05], [(pl.stand[0] + h[0]) / 2, (pl.stand[1] + h[1]) / 2, h[2] + .45]] : [])]) eyes.unshift(e, [e[0] + .3, e[1], e[2]], [e[0] - .3, e[1], e[2]]); } return eyes;
}
// from how many eyes how many places of P are seen: tells which side of an open sheet is its face
export function views(tree, P, eyes, lift = .0015) {
  let sum = 0; const W = [[1 / 3, 1 / 3, 1 / 3], [.6, .2, .2], [.2, .6, .2], [.2, .2, .6]]; for (let t = 0; t < P.length; t += 9) { const g = [0, 1, 2].map((k) => { const i = (k + 1) % 3, j = (k + 2) % 3; return (P[t + 3 + i] - P[t + i]) * (P[t + 6 + j] - P[t + j]) - (P[t + 3 + j] - P[t + j]) * (P[t + 6 + i] - P[t + i]); }), l = Math.hypot(...g) || 1, m = g.map((x) => x / l); let n = 0;
    for (const w of W) { const p = [0, 1, 2].map((k) => P[t + k] * w[0] + P[t + 3 + k] * w[1] + P[t + 6 + k] * w[2] + m[k] * lift); for (const E of eyes) { const to = E.map((x, k) => x - p[k]), c = (to[0] * m[0] + to[1] * m[1] + to[2] * m[2]) / Math.hypot(...to); if (c > .03 && !tree.blocked(p, E)) n += c; } } sum += n * l; }
  return sum;
}
export function visible(tree, P, eyes, lift = .0015) {      // for each triangle of P: 1 if some eye sees some point of it
  const n = P.length / 9, out = new Uint8Array(n), W = [[1 / 3, 1 / 3, 1 / 3], [.8, .1, .1], [.1, .8, .1], [.1, .1, .8]], more = []; for (let i = 1; i < 6; i++) for (let j = 1; i + j < 7; j++) more.push([i / 7, j / 7, 1 - (i + j) / 7]); let last = 0;
  for (let t = 0; t < n; t++) {
    const a = P.subarray(9 * t, 9 * t + 9), g = [(a[4] - a[1]) * (a[8] - a[2]) - (a[5] - a[2]) * (a[7] - a[1]), (a[5] - a[2]) * (a[6] - a[0]) - (a[3] - a[0]) * (a[8] - a[2]), (a[3] - a[0]) * (a[7] - a[1]) - (a[4] - a[1]) * (a[6] - a[0])], l = Math.hypot(...g) || 1, m = g.map((x) => x / l), pts = (l / 2 > .004 ? [...W, ...more] : l / 2 > 4e-5 ? W : W.slice(0, 1)).map((w) => [0, 1, 2].map((k) => a[k] * w[0] + a[3 + k] * w[1] + a[6 + k] * w[2] + m[k] * lift));
    if (l / 2 > 4e-5) { const c = pts[0].map((x, k) => x - m[k] * lift), rim = (p) => { const d = Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) || 1, f = Math.min(.25, .004 / d); pts.push([0, 1, 2].map((k) => p[k] + (c[k] - p[k]) * f + m[k] * lift)); }; for (let i = 0; i < 3; i++) { const p = 3 * i, q = 3 * ((i + 1) % 3), w = [0, 1, 2].map((k) => a[q + k] - a[p + k]), steps = Math.max(2, Math.min(12, Math.ceil(Math.hypot(...w) / .06))); for (let s = 0; s < steps; s++) rim([0, 1, 2].map((k) => a[p + k] + w[k] * s / steps)); } }      // a long face often shows nothing but a narrow hem beside what lies on it
    find: for (let e = 0; e < eyes.length; e++) { const i = (last + e) % eyes.length, E = eyes[i]; if ((E[0] - pts[0][0]) * m[0] + (E[1] - pts[0][1]) * m[1] + (E[2] - pts[0][2]) * m[2] <= .002) continue; for (const p of pts) if (!tree.blocked(p, E)) { out[t] = 1; last = i; break find; } }
    if (out[t] || l / 2 < 2e-4) continue;      // before a larger face goes: every two centimetres of it. What stands before it may leave a window anywhere (HOT LAP's head under its sign)
    const w = [0, 1, 2].map((c) => Math.hypot(...[0, 1, 2].map((k) => a[3 * c + k] - a[3 * ((c + 1) % 3) + k]))), rows = Math.min(40, Math.ceil(Math.max(...w) / .02)), near = eyes.filter((E) => { const to = E.map((x, k) => x - pts[0][k]); return Math.hypot(...to) < 6 && to[0] * m[0] + to[1] * m[1] + to[2] * m[2] > .002; }); if (rows < 3 || !near.length) continue;
    grid: for (let i = 0; i < rows; i++) for (let j = 0; i + j < rows; j++) { const u = (i + 1 / 3) / rows, v = (j + 1 / 3) / rows, p = [0, 1, 2].map((k) => a[k] * u + a[3 + k] * v + a[6 + k] * (1 - u - v) + m[k] * lift); for (const E of near) if (!tree.blocked(p, E)) { out[t] = 1; break grid; } }
  }
  return out;
}
