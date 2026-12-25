// Which parts of a package run into each other, triangle by triangle, at a pose of the scanner's movement. Used by check.mjs.
import { deform, placeOf, UNITS_PER_MM } from '../../studio-scanner-motion-20261223.js';
import { readBufferView } from '../../studio-motion-runtime.js';
import { closed, mesh } from '../steering-assembly-20261223/check.mjs';
export { closed };

const LEAF = 6;
// A box tree over a mesh's triangles, in the mesh's own coordinates: flat arrays, children after their parent.
export function tree(position, index) {
  const n = index.length / 3, low = new Float64Array(3 * n), high = new Float64Array(3 * n), order = new Uint32Array(n).map((v, i) => i), boxes = [], kids = [];
  for (let t = 0; t < n; t++) for (let c = 0; c < 3; c++) { const a = position[3 * index[3 * t] + c], b = position[3 * index[3 * t + 1] + c], d = position[3 * index[3 * t + 2] + c]; low[3 * t + c] = Math.min(a, b, d); high[3 * t + c] = Math.max(a, b, d); }
  const build = (from, to) => {
    const id = kids.length / 2, b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]; kids.push(0, 0);
    for (let i = from; i < to; i++) for (let c = 0; c < 3; c++) { b[c] = Math.min(b[c], low[3 * order[i] + c]); b[3 + c] = Math.max(b[3 + c], high[3 * order[i] + c]); }
    boxes.push(...b);
    if (to - from <= LEAF) { kids[2 * id] = -1 - from; kids[2 * id + 1] = to; return id; }
    const size = [0, 1, 2].map((c) => b[3 + c] - b[c]), axis = size.indexOf(Math.max(...size)), middle = (from + to) >> 1;
    order.subarray(from, to).sort((s, t) => low[3 * s + axis] + high[3 * s + axis] - low[3 * t + axis] - high[3 * t + axis]);
    kids[2 * id] = build(from, middle); kids[2 * id + 1] = build(middle, to); return id;
  };
  build(0, n);
  return { boxes: Float64Array.from(boxes), kids: Int32Array.from(kids), order };
}
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const turned = ([x, y, z, w], v) => { const t = cross([x, y, z], v).map((c) => 2 * c), u = cross([x, y, z], t); return [v[0] + w * t[0] + u[0], v[1] + w * t[1] + u[1], v[2] + w * t[2] + u[2]]; };
const back = ([x, y, z, w]) => [-x, -y, -z, w];
// Two triangles: 0 if they do not cross; if they do, how far the one that goes less far through the other goes through it.
function crossed(T, S) {
  const plane = (A) => { const n = cross(sub(A[1], A[0]), sub(A[2], A[0])), l = Math.hypot(...n); return l < 1e-15 ? null : { n, l, a: A[0] }; }, s = plane(S), t = plane(T); if (!s || !t) return 0;
  const off = (P, { n, l, a }) => P.map((p) => dot(n, sub(p, a)) / l), dT = off(T, s), dS = off(S, t), deep = (d) => Math.min(Math.max(...d), -Math.min(...d)), reach = Math.min(deep(dT), deep(dS)); if (!(reach > 0)) return 0;
  const pierced = (P, d, A, { n }) => { for (let k = 0; k < 3; k++) { const a = d[k], b = d[(k + 1) % 3]; if (a * b > 0 || a === b) continue; const w = a / (a - b), q = P[(k + 1) % 3], x = [0, 1, 2].map((c) => P[k][c] + w * (q[c] - P[k][c])); if ([0, 1, 2].every((i) => dot(cross(sub(A[(i + 1) % 3], A[i]), sub(x, A[i])), n) >= 0)) return true; } return false; };
  return pierced(T, dT, S, s) || pierced(S, dS, T, t) ? reach : 0;
}

// The parts of a package as bodies that can be put at a pose.
export function bodies(pack) {
  const rides = {}, { look } = pack.manifest.source; for (const [ride, names] of Object.entries(look?.rides || { fixed: pack.manifest.nodes.map((n) => n.name) })) for (const name of names) rides[name] = ride;
  return pack.manifest.nodes.map((node) => { const { position, index, normal } = mesh(pack, node), path = node.tracks.deformationPosition, deforms = look?.bends?.includes(node.name) ? node.name : null; return { corners: path?.elementMap ? Array.from(readBufferView(pack.buffer.motion.buffer, path.elementMap)) : null, name: node.name, group: node.group, ride: rides[node.name], transform: node.transform, position: Float64Array.from(position), normal, index, deforms, tree: deforms ? null : tree(position, index), node }; });
}
// Where a body is at a pose; a bending one gets its points of that pose.
export function at(body, pose) {
  const { position, quaternion } = placeOf(body.ride, pose, body.transform.position, body.transform.quaternion);
  if (!body.deforms) return { ...body, p: position, q: quaternion };
  const points = deform(body.deforms, pose), corners = body.corners || Array.from({ length: points.length / 3 }, (unused, i) => i), moved = Float64Array.from(corners.flatMap((v) => points.slice(3 * v, 3 * v + 3)));
  return { ...body, position: moved, tree: tree(moved, body.index), p: position, q: quaternion };
}
// The deepest crossing of two placed bodies, in millimetres; 0 when they are clear. Stops at the first crossing deeper than `enough`.
export function crossing(A, B, enough = Infinity) {
  const inv = back(B.q), o = turned(inv, sub(A.p, B.p)), axes = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((e) => turned(inv, turned(A.q, e))), move = (x, y, z) => [0, 1, 2].map((c) => o[c] + axes[0][c] * x + axes[1][c] * y + axes[2][c] * z);
  const corner = (body, t, k, moved) => { const v = 3 * body.index[3 * t + k], p = body.position; return moved ? move(p[v], p[v + 1], p[v + 2]) : [p[v], p[v + 1], p[v + 2]]; };
  const placed = new Map(), boxA = (i) => { let b = placed.get(i); if (b) return b; const x = A.tree.boxes, k = 6 * i, m = move((x[k] + x[k + 3]) / 2, (x[k + 1] + x[k + 4]) / 2, (x[k + 2] + x[k + 5]) / 2), h = [0, 1, 2].map((c) => (x[k + 3 + c] - x[k + c]) / 2), e = [0, 1, 2].map((c) => Math.abs(axes[0][c]) * h[0] + Math.abs(axes[1][c]) * h[1] + Math.abs(axes[2][c]) * h[2]); b = [m[0] - e[0], m[1] - e[1], m[2] - e[2], m[0] + e[0], m[1] + e[1], m[2] + e[2]]; placed.set(i, b); return b; };
  const stack = [0, 0], X = B.tree.boxes; let deep = 0;
  while (stack.length) {
    const j = stack.pop(), i = stack.pop(), a = boxA(i), k = 6 * j;
    if (a[0] > X[k + 3] || X[k] > a[3] || a[1] > X[k + 4] || X[k + 1] > a[4] || a[2] > X[k + 5] || X[k + 2] > a[5]) continue;
    const ka = A.tree.kids[2 * i], kb = B.tree.kids[2 * j];
    if (ka >= 0 && (kb < 0 || a[3] - a[0] + a[4] - a[1] + a[5] - a[2] > X[k + 3] - X[k] + X[k + 4] - X[k + 1] + X[k + 5] - X[k + 2])) { stack.push(ka, j, A.tree.kids[2 * i + 1], j); continue; }
    if (kb >= 0) { stack.push(i, kb, i, B.tree.kids[2 * j + 1]); continue; }
    for (let s = -1 - ka; s < A.tree.kids[2 * i + 1]; s++) {
      const T = [0, 1, 2].map((c) => corner(A, A.tree.order[s], c, true));
      for (let t = -1 - kb; t < B.tree.kids[2 * j + 1]; t++) { const S = [0, 1, 2].map((c) => corner(B, B.tree.order[t], c, false)); deep = Math.max(deep, crossed(T, S)); if (deep > enough) return deep / UNITS_PER_MM; }
    }
  }
  return deep / UNITS_PER_MM;
}
// Every pair of parts that cross by more than `least` mm at a pose. `only(a, b)` picks the pairs to look at.
export function contacts(list, pose, { least = 0.02, only = () => true } = {}) {
  const placed = list.map((b) => at(b, pose)), out = new Map();
  for (let i = 0; i < placed.length; i++) for (let j = i + 1; j < placed.length; j++) { const A = placed[i], B = placed[j]; if (!only(A, B)) continue; const deep = crossing(A, B); if (deep > least) out.set([A.name, B.name].sort().join(' + '), +deep.toFixed(3)); }
  return out;
}
