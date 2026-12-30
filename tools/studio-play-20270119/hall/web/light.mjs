// The numbers that go to bake.py and those that come back.
import fs from 'node:fs'; import path from 'node:path'; import { WORK } from './lib.mjs';
const BAKE = path.join(WORK, 'bake');
// corners of the parts lit at their points: one entry for each different place and normal, with up to four spots a little inside its triangles
export function spots(parts, lift = .0012, pull = .28) {
  const index = new Map(), corner = [], P = [], N = [], of = []; for (const p of parts) {
    const n = p.P.length / 9; p.spot = new Uint32Array(3 * n); for (let t = 0; t < n; t++) { const c = [0, 1, 2].map((k) => (p.P[9 * t + k] + p.P[9 * t + 3 + k] + p.P[9 * t + 6 + k]) / 3), a = tri(p.P, t); for (let q = 0; q < 3; q++) { const i = 9 * t + 3 * q, w = p.P.slice(i, i + 3), m = p.N.slice(i, i + 3), l = Math.hypot(...m) || 1, k = `${p.item}|${w.map((x) => Math.round(x * 2e3))}|${m.map((x) => Math.round(x / l * 16))}`; let e = index.get(k); if (!e) index.set(k, e = { id: corner.length, list: [] }), corner.push(e); p.spot[3 * t + q] = e.id; e.list.push([a, w.map((x, j) => x * (1 - pull) + c[j] * pull + m[j] / l * lift), m.map((x) => x / l)]); } }
  }
  for (const e of corner) for (const [a, w, m] of e.list.sort((x, y) => y[0] - x[0]).slice(0, 4)) { P.push(...w); N.push(...m); of.push(e.id, Math.max(a, 1e-7)); }
  return { count: corner.length, P, N, of };
}
const tri = (P, t) => { const a = [0, 1, 2].map((k) => P[9 * t + 3 + k] - P[9 * t + k]), b = [0, 1, 2].map((k) => P[9 * t + 6 + k] - P[9 * t + k]); return Math.hypot(a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]) / 2; };
export const gather = (s, v) => { const L = new Float32Array(3 * s.count), W = new Float32Array(s.count); for (let i = 0; i < s.of.length / 2; i++) { const c = s.of[2 * i], w = Math.sqrt(s.of[2 * i + 1]); W[c] += w; for (let k = 0; k < 3; k++) L[3 * c + k] += w * v[3 * i + k]; } for (let c = 0; c < s.count; c++) for (let k = 0; k < 3; k++) L[3 * c + k] /= W[c] || 1; return L; };

// The few large triangles of a far copy: light at their corners alone would spread a bright hem over a whole panel. So several spots in each
// triangle, and at the corners those values whose straight run between them fits the spots best.
export function fitted(parts, lift = .013) {
  const s = spots(parts, lift, .08), P = [], N = [], of = [], at = []; for (const p of parts) for (let t = 0; t < p.P.length / 9; t++) {
    const i = 9 * t, e = Math.max(...[[0, 3], [3, 6], [6, 0]].map(([a, b]) => Math.hypot(...[0, 1, 2].map((k) => p.P[i + a + k] - p.P[i + b + k])))), m = e < .06 ? 1 : e < .4 ? 2 : 4, area = tri(p.P, t) / (m * m);
    for (let u = 0; u < m; u++) for (let v = 0; v < m - u; v++) for (const up of u + v < m - 1 ? [0, 1] : [0]) {      // the middles of the m x m small triangles
      const b = up ? [(u + 2 / 3) / m, (v + 2 / 3) / m] : [(u + 1 / 3) / m, (v + 1 / 3) / m], w = [1 - b[0] - b[1], ...b], x = [0, 0, 0], n = [0, 0, 0]; for (let q = 0; q < 3; q++) for (let k = 0; k < 3; k++) { x[k] += w[q] * p.P[i + 3 * q + k]; n[k] += w[q] * p.N[i + 3 * q + k]; }
      const l = Math.hypot(...n) || 1; for (let k = 0; k < 3; k++) { n[k] /= l; P.push(x[k] + n[k] * lift); } N.push(...n); of.push(...p.spot.subarray(3 * t, 3 * t + 3)); at.push(...w.map((x) => Math.max(0, x)), Math.max(area, 1e-7));
    } }
  return { count: s.count, P, N, corners: of, at };
}
export function fit(s, v) {
  const n = s.at.length / 4, L = new Float32Array(3 * s.count), D = new Float32Array(s.count), M = new Float32Array(s.count); for (let i = 0; i < n; i++) for (let q = 0; q < 3; q++) { const c = s.corners[3 * i + q], b = s.at[4 * i + q] * s.at[4 * i + 3]; D[c] += b * s.at[4 * i + q]; M[c] += b; for (let k = 0; k < 3; k++) L[3 * c + k] += b * v[3 * i + k]; }
  for (let c = 0; c < s.count; c++) for (let k = 0; k < 3; k++) L[3 * c + k] /= M[c] || 1; const first = L.slice(), R = new Float32Array(3 * s.count);
  for (let turn = 0; turn < 60; turn++) { for (let i = 0; i < R.length; i++) R[i] = .03 * D[(i / 3) | 0] * (first[i] - L[i]); for (let i = 0; i < n; i++) { const w = s.at[4 * i + 3]; for (let k = 0; k < 3; k++) { let e = v[3 * i + k]; for (let q = 0; q < 3; q++) e -= s.at[4 * i + q] * L[3 * s.corners[3 * i + q] + k]; for (let q = 0; q < 3; q++) R[3 * s.corners[3 * i + q] + k] += w * s.at[4 * i + q] * e; } } for (let i = 0; i < R.length; i++) if (D[(i / 3) | 0]) L[i] = Math.max(0, L[i] + .4 * R[i] / D[(i / 3) | 0]); }
  return L;
}

// how open it is around each corner (0 to 1), in sixteen steps, which hardly weigh anything
export const openAt = (s, v) => { const L = new Float32Array(s.count), W = new Float32Array(s.count); for (let i = 0; i < s.of.length / 2; i++) { const c = s.of[2 * i], w = Math.sqrt(s.of[2 * i + 1]); W[c] += w; L[c] += w * v[i]; } return Uint8Array.from(L, (x, c) => 17 * Math.round(15 * Math.min(1, x / (W[c] || 1)))); };

export function writeBake(zone, { collection, size, meshes, sets, materials, colors, floor, rects = [], moved = {} }) {
  const blob = [], j = { zone, collection, size, colors, floor, rects, moved, meshes: [], sets: [] }; let at = 0; const put = (a, t) => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), pad = Buffer.alloc((4 - b.length % 4) % 4); blob.push(b, pad); const r = [at, t, a.length]; at += b.length + pad.length; return r; };
  for (const m of meshes) { if (!m.P.length) continue; const r = { name: m.name, P: put(Float32Array.from(m.P), 'f4'), N: put(Float32Array.from(m.N), 'f4') }; if (m.uv) r.uv = put(Float32Array.from(m.uv), 'f4'); if (m.uv1) r.uv1 = put(Float32Array.from(m.uv1), 'f4'); const used = [...new Set(m.mat)], to = new Map(used.map((x, i) => [x, i])); r.mat = put(Uint16Array.from(m.mat, (x) => to.get(x)), 'u2'); r.materials = used.map((i) => (m.materials || materials)[i]); j.meshes.push(r); }
  for (const s of sets) if (s.P.length) j.sets.push({ name: s.name, models: s.models || 'drawn', show: s.show || [], open: s.open || '', P: put(Float32Array.from(s.P), 'f4'), N: put(Float32Array.from(s.N), 'f4') });
  fs.mkdirSync(BAKE, { recursive: true }); fs.writeFileSync(path.join(BAKE, zone + '.bin'), Buffer.concat(blob)); fs.writeFileSync(path.join(BAKE, zone + '.json'), JSON.stringify(j)); return path.join(BAKE, zone + '.json');
}
export const readFloat = (zone, name) => { const b = fs.readFileSync(path.join(BAKE, `${zone}.${name}.f32`)); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
