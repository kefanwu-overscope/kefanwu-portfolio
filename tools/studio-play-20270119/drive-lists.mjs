// Fewer triangles for the cars of FULL THROTTLE (drive), out of the car this site has already: node drive-lists.mjs
// Reads assets/play/20270119/race/car-far.glb.gz (eight parts: the car as the chase camera sees it, 0 to 3, and the plain one that throws the shadow, 4 to 7), and writes
// assets/play/20270122/drive/car-lists.bin.gz: for some of the parts shorter lists of triangles over the SAME corner points, so that a phone's car and the rivals far
// away need no shape of their own on the wire. No point is moved or made: edges are closed one after another, the one that changes the shape least first
// (quadric error, a point falls on its neighbour), never across two materials, never so that a face turns over.
import fs from 'node:fs'; import zlib from 'node:zlib'; import path from 'node:path'; import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), FROM = `${ROOT}/assets/play/20270119/race/car-far.glb.gz`, TO = `${ROOT}/assets/play/20270122/drive/car-lists.bin.gz`;
// name: [part, triangles wanted]. phone: the visitor's car on a phone (part 0 to 3) and its shadow (4 to 7); mid, small: the rivals (the plain parts) further away
export const LISTS = { phone0: [0, 9000], phone1: [1, 6600], phone2: [2, 1100], phone3: [3, 520], mid4: [4, 1500], mid5: [5, 1000], mid6: [6, 170], mid7: [7, 84], small4: [4, 420], small5: [5, 330], small6: [6, 56], small7: [7, 0] };

function parts() {
  const b = zlib.gunzipSync(fs.readFileSync(FROM)), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n)), bin = b.subarray(28 + n), T = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, W = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
  const read = (k) => { const a = j.accessors[k], v = j.bufferViews[a.bufferView], w = W[a.type], A = T[a.componentType], size = A.BYTES_PER_ELEMENT, step = v.byteStride || w * size, out = new Float64Array(a.count * w); const copy = Uint8Array.from(bin.subarray((v.byteOffset || 0) + (a.byteOffset || 0), (v.byteOffset || 0) + (v.byteLength))), view = new DataView(copy.buffer), get = { 5120: 'getInt8', 5121: 'getUint8', 5122: 'getInt16', 5123: 'getUint16', 5125: 'getUint32', 5126: 'getFloat32' }[a.componentType]; for (let i = 0; i < a.count; i++) for (let c = 0; c < w; c++) out[i * w + c] = view[get](i * step + c * size, true); return out; };
  return j.nodes.map((node) => { const p = j.meshes[node.mesh].primitives[0], s = node.scale[0]; return { P: read(p.attributes.POSITION).map((v) => v * s), N: read(p.attributes.NORMAL).map((v) => v / 32767), K: read(p.attributes._KIND), I: Uint32Array.from(read(p.indices)) }; });
}

export function simplify({ P, N, K, I }, want) {
  const nv = P.length / 3, key = new Map(), cls = new Int32Array(nv), of = []; // points that share a place are one corner; each of them (a wedge) keeps its own normal and material
  for (let v = 0; v < nv; v++) { const k = [0, 1, 2].map((c) => Math.round(P[3 * v + c] * 16000)).join(); if (!key.has(k)) { key.set(k, of.length); of.push([]); } cls[v] = key.get(k); of[cls[v]].push(v); }
  const nc = of.length, pos = (c) => [P[3 * of[c][0]], P[3 * of[c][0] + 1], P[3 * of[c][0] + 2]], X = of.map((_, c) => pos(c)), Q = Array.from({ length: nc }, () => new Float64Array(10)), tris = [], at = Array.from({ length: nc }, () => new Set());
  const cross = (a, b, c) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; return [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; };
  const plane = (q, n, d, w) => { const [a, b, c] = n; q[0] += w * a * a; q[1] += w * a * b; q[2] += w * a * c; q[3] += w * a * d; q[4] += w * b * b; q[5] += w * b * c; q[6] += w * b * d; q[7] += w * c * c; q[8] += w * c * d; q[9] += w * d * d; };
  const edges = new Map(); for (let t = 0; t < I.length; t += 3) { const v = [I[t], I[t + 1], I[t + 2]], c = v.map((i) => cls[i]); if (c[0] === c[1] || c[1] === c[2] || c[0] === c[2]) continue; const n = cross(X[c[0]], X[c[1]], X[c[2]]), l = Math.hypot(...n); if (l < 1e-12) continue; const id = tris.length; tris.push(v); for (const k of c) at[k].add(id); const u = n.map((x) => x / l), d = -(u[0] * X[c[0]][0] + u[1] * X[c[0]][1] + u[2] * X[c[0]][2]); for (const k of c) plane(Q[k], u, d, l / 2 + 2e-7); for (let e = 0; e < 3; e++) { const a = c[e], b = c[(e + 1) % 3], k = a < b ? `${a},${b}` : `${b},${a}`; if (!edges.has(k)) edges.set(k, []); edges.get(k).push([id, u, K[4 * v[0]]]); } }
  // the rim of an open sheet and the line between two materials hold their shape: a plane stands on them
  for (const [k, list] of edges) { if (list.length === 2 && list[0][2] === list[1][2]) continue; const [a, b] = k.split(',').map(Number), e = [0, 1, 2].map((i) => X[b][i] - X[a][i]), l = Math.hypot(...e) || 1; for (const [, u] of list) { const n = [e[1] * u[2] - e[2] * u[1], e[2] * u[0] - e[0] * u[2], e[0] * u[1] - e[1] * u[0]].map((x) => x / l), d = -(n[0] * X[a][0] + n[1] * X[a][1] + n[2] * X[a][2]); for (const c of [a, b]) plane(Q[c], n, d, l * l * 1.2); } }
  const cost = (a, b) => { const q = Q[a], r = Q[b], [x, y, z] = X[b], s = (i) => q[i] + r[i]; return s(0) * x * x + 2 * s(1) * x * y + 2 * s(2) * x * z + 2 * s(3) * x + s(4) * y * y + 2 * s(5) * y * z + 2 * s(6) * y + s(7) * z * z + 2 * s(8) * z + s(9) + 1e-9 * Math.hypot(X[a][0] - x, X[a][1] - y, X[a][2] - z); };
  // a heap of [cost, from, to, stamp]
  const heap = [], stamp = new Int32Array(nc), up = (i) => { while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } }, pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { let m = i, l = 2 * i + 1; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (l + 1 < heap.length && heap[l + 1][0] < heap[m][0]) m = l + 1; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
  const push = (a, b) => { heap.push([cost(a, b), a, b, stamp[a] + stamp[b]]); up(heap.length - 1); }, around = (a) => { const out = new Set(); for (const t of at[a]) for (const v of tris[t]) out.add(cls[v]); out.delete(a); return out; };
  for (const k of edges.keys()) { const [a, b] = k.split(',').map(Number); push(a, b); push(b, a); }
  let left = tris.length; const gone = new Uint8Array(nc); const wedge = (v, b) => { let best = -1, most = -2; for (const w of of[b]) { if (K[4 * w] !== K[4 * v] || K[4 * w + 2] !== K[4 * v + 2] || !used[w]) continue; const d = N[3 * w] * N[3 * v] + N[3 * w + 1] * N[3 * v + 1] + N[3 * w + 2] * N[3 * v + 2]; if (d > most) { most = d; best = w; } } return best; };
  const used = new Int32Array(nv); for (const t of tris) for (const v of t) used[v]++;
  while (left > want && heap.length) {
    const [, a, b, s] = pop(); if (gone[a] || gone[b] || s !== stamp[a] + stamp[b]) continue; const map = new Map(); let ok = true;
    for (const t of at[a]) { const v = tris[t], c = v.map((i) => cls[i]); if (c.includes(b)) continue; const n = cross(...c.map((k) => X[k])), m = cross(...c.map((k) => X[k === a ? b : k])), l = Math.hypot(...n) * Math.hypot(...m); if (!(l > 0) || (n[0] * m[0] + n[1] * m[1] + n[2] * m[2]) / l < 0.25) { ok = false; break; } const mine = v.find((i) => cls[i] === a); if (!map.has(mine)) { const w = wedge(mine, b); if (w < 0) { ok = false; break; } map.set(mine, w); } }
    if (!ok) continue;
    for (const t of [...at[a]]) { const v = tris[t]; if (v.some((i) => cls[i] === b)) { for (const i of v) { at[cls[i]].delete(t); used[i]--; } tris[t] = null; left--; } else { tris[t] = v.map((i) => { if (cls[i] !== a) return i; used[i]--; used[map.get(i)]++; return map.get(i); }); at[b].add(t); } }
    at[a].clear(); gone[a] = 1; for (let i = 0; i < 10; i++) Q[b][i] += Q[a][i]; stamp[b]++; for (const c of around(b)) { push(b, c); push(c, b); }
  }
  return tris.filter(Boolean).flat();
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const all = parts(), names = Object.keys(LISTS), lists = names.map((name) => { const [part, want] = LISTS[name], out = want ? simplify(all[part], want) : []; console.log(name, all[part].I.length / 3, '->', out.length / 3); return out; });
  // head: how many lists, then for each its part and its number of triangles (all 32 bit); then the corners, 16 bit
  const head = new Uint32Array(1 + 2 * names.length); head[0] = names.length; names.forEach((name, k) => { head[1 + 2 * k] = LISTS[name][0]; head[2 + 2 * k] = lists[k].length / 3; });
  const raw = Buffer.concat([Buffer.from(head.buffer), Buffer.from(Uint16Array.from(lists.flat()).buffer)]), zipped = zlib.gzipSync(raw, { level: 9 }); fs.mkdirSync(path.dirname(TO), { recursive: true }); fs.writeFileSync(TO, zipped); console.log(raw.length, 'bytes,', zipped.length, 'on the wire'); }
