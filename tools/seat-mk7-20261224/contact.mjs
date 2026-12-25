// Which meshes run into each other, triangle by triangle. Used by check.mjs. A mesh: { position, index }, all in the same coordinates.
const LEAF = 6;
// A box tree over a mesh's triangles: flat arrays, children after their parent.
export function tree({ position, index }) {
  const n = index.length / 3, low = new Float64Array(3 * n), high = new Float64Array(3 * n), order = Uint32Array.from({ length: n }, (unused, i) => i), boxes = [], kids = [];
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
  if (n) build(0, n);
  return { boxes: Float64Array.from(boxes), kids: Int32Array.from(kids), order };
}
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
// Two triangles: 0 if they do not cross; if they do, how far the one that goes less far through the other goes through it.
export function crossed(T, S) {
  const plane = (A) => { const n = cross(sub(A[1], A[0]), sub(A[2], A[0])), l = Math.hypot(...n); return l < 1e-15 ? null : { n, l, a: A[0] }; }, s = plane(S), t = plane(T); if (!s || !t) return 0;
  const off = (P, { n, l, a }) => P.map((p) => dot(n, sub(p, a)) / l), dT = off(T, s), dS = off(S, t), deep = (d) => Math.min(Math.max(...d), -Math.min(...d)), reach = Math.min(deep(dT), deep(dS)); if (!(reach > 0)) return 0;
  const pierced = (P, d, A, { n }) => { for (let k = 0; k < 3; k++) { const a = d[k], b = d[(k + 1) % 3]; if (a * b > 0 || a === b) continue; const w = a / (a - b), q = P[(k + 1) % 3], x = [0, 1, 2].map((c) => P[k][c] + w * (q[c] - P[k][c])); if ([0, 1, 2].every((i) => dot(cross(sub(A[(i + 1) % 3], A[i]), sub(x, A[i])), n) >= 0)) return true; } return false; };
  return pierced(T, dT, S, s) || pierced(S, dS, T, t) ? reach : 0;
}
const corner = ({ position, index }, t, k, by) => { const v = 3 * index[3 * t + k]; return by ? [position[v] + by[0], position[v + 1] + by[1], position[v + 2] + by[2]] : [position[v], position[v + 1], position[v + 2]]; };
// The deepest crossing of A, moved by `by`, with B; where it is in `at`. `skip(s, t)`: pairs of triangles that are not looked at.
export function crossing(A, B, { by = [0, 0, 0], skip = null, enough = Infinity } = {}) {
  const TA = A.tree ||= tree(A), TB = B.tree ||= tree(B), X = TA.boxes, Y = TB.boxes, stack = [0, 0]; let deep = 0, at = null;
  if (!X.length || !Y.length) return { deep, at };
  while (stack.length) {
    const j = stack.pop(), i = stack.pop(), a = 6 * i, b = 6 * j;
    if ([0, 1, 2].some((c) => X[a + c] + by[c] > Y[b + 3 + c] || Y[b + c] > X[a + 3 + c] + by[c])) continue;
    const ka = TA.kids[2 * i], kb = TB.kids[2 * j], size = (Z, k) => Z[k + 3] - Z[k] + Z[k + 4] - Z[k + 1] + Z[k + 5] - Z[k + 2];
    if (ka >= 0 && (kb < 0 || size(X, a) > size(Y, b))) { stack.push(ka, j, TA.kids[2 * i + 1], j); continue; }
    if (kb >= 0) { stack.push(i, kb, i, TB.kids[2 * j + 1]); continue; }
    for (let s = -1 - ka; s < TA.kids[2 * i + 1]; s++) {
      const p = TA.order[s], T = [0, 1, 2].map((c) => corner(A, p, c, by));
      for (let t = -1 - kb; t < TB.kids[2 * j + 1]; t++) { const q = TB.order[t]; if (skip?.(p, q)) continue; const now = crossed(T, [0, 1, 2].map((c) => corner(B, q, c))); if (now > deep) { deep = now; at = T[0]; if (deep > enough) return { deep, at }; } }
    }
  }
  return { deep, at };
}
// A mesh against itself: triangles that share a corner (by place in `corners`, one name a vertex) are neighbours and are left out.
export function selfCrossing(mesh, corners, options) {
  const of = (t) => [0, 1, 2].map((k) => corners[mesh.index[3 * t + k]]);
  return crossing(mesh, mesh, { ...options, skip: (s, t) => { if (s >= t) return true; const a = of(s), b = of(t); return a.some((x) => b.includes(x)); } });
}
