// Thinning. Every machine of the hall is a heap of closed solids (kit.py: beveled boxes, round bars, turned parts, plates, letters).
// Each solid is taken by itself and made again from its own points with as few triangles as its shape allows; normals are those of the
// drawn solid, so an edge still catches the light although only one narrow face is left of it.
import { layout } from './lib.mjs';
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.hypot(a[0], a[1], a[2]), unit = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

// one object of the raw file -> its solids: { verts: [ids], tris: [t...] , ... }
export function solids(o) {
  const nv = o.position.length / 3, up = new Int32Array(nv).map((_, i) => i), find = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, V = o.vertex;
  for (let i = 0; i < V.length; i += 3) { const a = find(V[i]), b = find(V[i + 1]); if (a !== b) up[Math.max(a, b)] = Math.min(a, b); const c = find(V[i + 2]), d = find(V[i]); if (c !== d) up[Math.max(c, d)] = Math.min(c, d); }
  const map = new Map(); for (let t = 0; t < V.length / 3; t++) { const r = find(V[3 * t]); (map.get(r) || map.set(r, []).get(r)).push(t); }
  return [...map.values()].map((tris) => { let lo = 1e9, hi = -1; const s = new Set(); for (const t of tris) for (let c = 0; c < 3; c++) { const v = V[3 * t + c]; s.add(v); lo = Math.min(lo, v); hi = Math.max(hi, v); } return { o, tris, lo, count: s.size, dense: hi - lo + 1 === s.size, material: o.material[tris[0]] }; });
}
export const point = (o, v) => [o.position[3 * v], o.position[3 * v + 1], o.position[3 * v + 2]];

// Is it rows of n points each, one after the other, each joined to its neighbours only? Gives { n, rows, start, poles, caps }.
export function rings(s) {
  if (!s.dense || s.count < 12) return null; const V = s.o.vertex, faces = s.tris.map((t) => [V[3 * t] - s.lo, V[3 * t + 1] - s.lo, V[3 * t + 2] - s.lo]);
  for (const head of [0, 1]) for (const n of [72, 64, 56, 48, 44, 40, 36, 32, 30, 28, 24, 20, 18, 16, 14, 12, 10, 8, 6]) {
    const rest = s.count - head, tail = rest % n; if (tail > 1 || rest < n * 2 && !(head + tail)) continue; const R = (rest - tail) / n, row = (i) => i < head ? -1 : i >= head + R * n ? R : Math.floor((i - head) / n), col = (i) => (i - head) % n; if (R < 1) continue; let ok = true, caps = 0;
    for (const f of faces) { const r = f.map(row), a = Math.min(...r), b = Math.max(...r); if (b - a > 1) { if (!(a === 0 && b === R - 1 && R > 2)) { ok = false; break; } } if (a === b) { if (a === 0 || a === R - 1) { caps++; continue; } ok = false; break; } const c = f.filter((_, k) => r[k] >= 0 && r[k] < R).map(col), d = c.length < 2 ? 0 : Math.max(...c.flatMap((x) => c.map((y) => Math.min((x - y + n) % n, (y - x + n) % n)))); if (d > 1) { ok = false; break; } }
    if (!ok || faces.length - caps - (head + tail) * n < (R - 1) * (n - 1) * 1.7) continue; const joined = faces.some((f) => { const x = f.filter((v) => row(v) >= 0 && row(v) < R).map(col); return x.includes(0) && x.includes(n - 1) && !(f.map(row).every((r, _, q) => r === q[0])); }) || n < 3; return { n, rows: R, head, tail, caps, open: !joined };
  }
  return null;
}

// ---------------------------------------------------------------- the new shapes. A shape is { P, N, uv?, mat, kind: 'round' | 'box' | 'flat' } with three corners a triangle.
const sagitta = (r, tol) => r <= tol ? 3 : Math.ceil(Math.PI / Math.acos(1 - tol / r));
const share = (n, need) => { for (const d of [6, 5, 4, 3, 2]) if (n % d === 0 && n / d >= Math.max(3, need * .86)) return n / d; return need >= n * .8 ? n : need; };      // every second, third ... point: parts that meet keep meeting
const pickEven = (n, k) => k >= n ? [...Array(n).keys()] : [...new Set([...Array(k).keys()].map((i) => Math.round(i * n / k) % n))];

// a ring that is no circle (a side panel, a plate with round corners) keeps the points its outline needs
const roundness = (list, at, mid, rad, n) => list.every((r) => rad[r] < 1e-5 || [...Array(8).keys()].every((i) => len(sub(at(r, Math.floor(i * n / 8)), mid[r])) > .96 * rad[r]) && [...Array(n).keys()].every((c) => len(sub(at(r, c), mid[r])) > .94 * rad[r]));
function strip(list, at, n, tol) { const keep = new Set([0, n - 1]), off = (a, b, c) => Math.max(...list.map((r) => { const A = at(r, a), d = sub(at(r, b), A), l = dot(d, d), p = sub(at(r, c), A), t = l > 1e-12 ? Math.max(0, Math.min(1, dot(p, d) / l)) : 0; return len(sub(p, d.map((x) => x * t))); })), cut = (a, b) => { let w = tol, best = -1; for (let c = a + 1; c < b; c++) { const d = off(a, b, c); if (d > w) { w = d; best = c; } } if (best < 0) return; keep.add(best); cut(a, best); cut(best, b); }; cut(0, n - 1); return [...keep].sort((a, b) => a - b); }
function outline(list, at, n, tol) {
  const keep = new Set([0]); let far = 0, q = Math.floor(n / 2); for (let c = 1; c < n; c++) { const d = Math.max(...list.map((r) => len(sub(at(r, c), at(r, 0))))); if (d > far) { far = d; q = c; } } keep.add(q);
  const off = (a, b, c) => Math.max(...list.map((r) => { const A = at(r, a), d = sub(at(r, b), A), l = dot(d, d), p = sub(at(r, c), A), t = l > 1e-12 ? Math.max(0, Math.min(1, dot(p, d) / l)) : 0; return len(sub(p, d.map((x) => x * t))); }));
  const cut = (a, b) => { let w = tol * .7, best = -1; for (let c = a + 1; c < b; c++) { const d = off(a, b, c); if (d > w) { w = d; best = c; } } if (best < 0) return; keep.add(best); cut(a, best); cut(best, b); }; cut(0, q); cut(q, n); const c = [...keep].filter((x) => x < n).sort((a, b) => a - b); return c.length >= 3 ? c : pickEven(n, 3);
}

// round bars, turned parts, letters: fewer sides (as many as the radius needs) and only the rows that make the shape
function lessRound(s, g, o, { tol, row: rowTol, least = 5, most = 72 }) {
  const { n, rows: R, head, tail, open } = g, V = o.vertex, id = (r, c) => s.lo + head + r * n + ((c % n) + n) % n, at = (r, c) => point(o, id(r, c)), mid = [], rad = []; let closed = false;
  for (let r = 0; r < R; r++) { const m = [0, 0, 0]; for (let c = 0; c < n; c++) at(r, c).forEach((x, k) => { m[k] += x / n; }); mid.push(m); let q = 0; for (let c = 0; c < n; c++) q = Math.max(q, len(sub(at(r, c), m))); rad.push(q); }
  // the drawn normals, by the cell of the grid they belong to: cell (r, c) lies between rows r, r + 1 and columns c, c + 1
  const cell = new Map(), caps = [], poles = []; const loc = (v) => { const i = v - s.lo; return i < head ? [-1, 0] : i >= head + R * n ? [R, 0] : [Math.floor((i - head) / n), (i - head) % n]; };
  for (const t of s.tris) {
    const p = [0, 1, 2].map((c) => loc(V[3 * t + c])), nr = (c) => [o.normal[9 * t + 3 * c], o.normal[9 * t + 3 * c + 1], o.normal[9 * t + 3 * c + 2]], rr = p.map((x) => x[0]), a = Math.min(...rr), b = Math.max(...rr);
    if (a === b) { caps.push([a, nr(0)]); continue; }
    let r = a; if (a === 0 && b === R - 1 && R > 2) { closed = true; r = R - 1; }
    const cs = p.filter((x) => x[0] >= 0 && x[0] < R).map((x) => x[1]), u = Math.min(...cs), v = Math.max(...cs), c = !open && u === 0 && v === n - 1 && n > 2 ? n - 1 : u;
    p.forEach((x, k) => { const side = closed && r === R - 1 && a === 0 ? (x[0] === R - 1 ? 0 : 1) : x[0] - r, east = x[1] === c ? 0 : 1; cell.set(`${r},${c},${side},${x[0] < 0 || x[0] >= R ? 0 : east}`, nr(k)); if (x[0] < 0 || x[0] >= R) for (const e of [0, 1]) cell.set(`${r},${c},${side},${e}`, nr(k)); });
  }
  const normal = (r, c, side, east) => { c = ((c % n) + n) % n; for (const d of [0, 1, -1, 2, -2]) { const q = cell.get(`${r},${((c + d) % n + n) % n},${side},${east}`) || cell.get(`${r},${((c + d) % n + n) % n},${side},${1 - east}`); if (q) return q; } for (let d = 3; d < n; d++) { const q = cell.get(`${r},${(c + d) % n},${side},${east}`); if (q) return q; } return null; };
  // rows: keep those a straight line between the kept ones would miss
  const far = (a, b, r) => { const span = b - a, f = (r - a) / span, i = ((r % R) + R) % R, A = ((a % R) + R) % R, B = ((b % R) + R) % R; let w = 0; const la = len(sub(mid[B], mid[A])), t = la > 1e-9 ? dot(sub(mid[i], mid[A]), unit(sub(mid[B], mid[A]))) / la : f, ff = Math.abs(rad[A] - rad[B]) > la ? (rad[i] - rad[A]) / ((rad[B] - rad[A]) || 1) : t; for (let c = 0; c < n; c += Math.max(1, Math.floor(n / 8))) { const p = at(i, c), x = at(A, c), y = at(B, c); w = Math.max(w, len(sub(p, [0, 1, 2].map((k) => x[k] + (y[k] - x[k]) * ff)))); } return w; };
  const keep = new Set(), split = (a, b) => { if (b - a < 2) return; let best = -1, w = rowTol; for (let r = a + 1; r < b; r++) { const d = far(a, b, r); if (d > w) { w = d; best = r; } } if (best < 0) return; keep.add(best); split(a, best); split(best, b); };
  if (closed) { let q = 0, w = -1; for (let r = 1; r < R; r++) { const d = len(sub(mid[r], mid[0])); if (d > w) { w = d; q = r; } } keep.add(0).add(q); split(0, q); split(q, R); } else { keep.add(0).add(R - 1); split(0, R - 1); }
  const list = [...keep].filter((r) => r < R).sort((a, b) => a - b), big = Math.max(...rad), k = share(n, Math.max(big < .007 ? Math.min(4, least) : least, Math.min(most, n, sagitta(big, tol)))), cols = open ? strip(list, at, n, tol) : roundness(list, at, mid, rad, n) ? pickEven(n, k) : outline(list, at, n, tol), P = [], N = [];
  const tri = (a, b, c) => { const g_ = cross(sub(b[0], a[0]), sub(c[0], a[0])); if (len(g_) < 1e-12) return; const m = [0, 1, 2].map((i) => a[1][i] + b[1][i] + c[1][i]), f = dot(g_, m) < 0 ? [a, c, b] : [a, b, c]; for (const x of f) { P.push(...x[0]); N.push(...x[1]); } };
  const band = (r0, r1, wrap) => { for (let i = 0; i < cols.length - (open ? 1 : 0); i++) { const c0 = cols[i], c1 = i + 1 < cols.length ? cols[i + 1] : cols[0] + n, last = wrap ? R - 1 : r1 - 1, A = [at(r0, c0), normal(r0, c0, 0, 0)], B = [at(r0, c1), normal(r0, c1 - 1, 0, 1)], C = [at(r1, c1), normal(last, c1 - 1, 1, 1)], D = [at(r1, c0), normal(last, c0, 1, 0)]; if (!A[1] || !B[1] || !C[1] || !D[1]) continue; tri(A, B, C); tri(A, C, D); } };
  for (let i = 0; i + 1 < list.length; i++) band(list[i], list[i + 1], false); if (closed) band(list.at(-1), list[0], true);
  for (const [has, r, pole] of [[head, 0, s.lo], [tail, R - 1, s.lo + head + R * n]]) if (has) for (let i = 0; i < cols.length; i++) { const c0 = cols[i], c1 = i + 1 < cols.length ? cols[i + 1] : cols[0] + n, rr = r === 0 && pole === s.lo ? -1 : R - 1, s0 = rr < 0 ? 1 : 0, A = [point(o, pole), normal(rr, c0, 1 - s0, 0)], B = [at(r, c0), normal(rr, c0, s0, 0)], C = [at(r, c1), normal(rr, c1 - 1, s0, 1)]; if (A[1] && B[1] && C[1]) tri(A, B, C); }
  if (!open) for (const r of [0, R - 1]) { const c = caps.find((x) => x[0] === r); if (!c || R === 1 && r) continue; const lid = ears(cols.map((q) => at(r, q)), c[1]); for (const [x, y, z] of lid) tri([at(r, cols[x]), c[1]], [at(r, cols[y]), c[1]], [at(r, cols[z]), c[1]]); }
  return { P, N, kind: 'round', closed, sides: cols.length, size: big, long: list.reduce((q, r, i) => i ? q + len(sub(mid[r], mid[list[i - 1]])) : 0, 0) };
}

// a flat outline -> triangles, by cutting off ears
export function ears(pts, n) {
  const u = unit(Math.abs(n[0]) < .8 ? cross(n, [1, 0, 0]) : cross(n, [0, 1, 0])), v = cross(n, u), q = pts.map((p) => [dot(p, u), dot(p, v)]); let id = pts.map((_, i) => i), area = 0; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length]; area += a[0] * b[1] - a[1] * b[0]; } if (area < 0) id.reverse(); const out = [], side = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  while (id.length > 3) { let best = -1, w = -1; for (let i = 0; i < id.length; i++) { const a = id[(i + id.length - 1) % id.length], b = id[i], c = id[(i + 1) % id.length], s = side(q[a], q[b], q[c]); if (s <= 1e-12) { if (s > -1e-12) { best = i; w = 9; break; } continue; } if (id.some((k) => k !== a && k !== b && k !== c && side(q[a], q[b], q[k]) > 1e-12 && side(q[b], q[c], q[k]) > 1e-12 && side(q[c], q[a], q[k]) > 1e-12)) continue; const d = (x, y) => Math.hypot(q[x][0] - q[y][0], q[x][1] - q[y][1]), f = s / (d(a, b) ** 2 + d(b, c) ** 2 + d(c, a) ** 2); if (f > w) { w = f; best = i; } } if (best < 0) best = 0; const a = id[(best + id.length - 1) % id.length], b = id[best], c = id[(best + 1) % id.length]; if (w !== 9) out.push([a, b, c]); id.splice(best, 1); }
  out.push(id); return out;
}

// a box with rounded edges: six faces, one narrow face along each edge, a corner; the light runs round the edge because each point keeps the normal of its large face
function chamfered(s, o, plain) {
  const V = o.vertex, faces = s.tris.map((t) => { const [a, b, c] = [0, 1, 2].map((k) => point(o, V[3 * t + k])), g = cross(sub(b, a), sub(c, a)); return { a: len(g) / 2, n: unit(g), p: [a, b, c] }; });
  const dirs = []; for (const f of faces) { const d = dirs.find((x) => Math.abs(dot(x.n, f.n)) > .9995); if (d) d.a += f.a; else dirs.push({ n: f.n, a: f.a }); } dirs.sort((a, b) => b.a - a.a); const X = dirs[0].n, y = dirs.find((d) => Math.abs(dot(d.n, X)) < .02); if (!y) return null; const Z = unit(cross(X, y.n)), Y = cross(Z, X), ax = [X, Y, Z];
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const f of faces) for (const p of f.p) ax.forEach((d, k) => { const x = dot(p, d); lo[k] = Math.min(lo[k], x); hi[k] = Math.max(hi[k], x); });
  const half = hi.map((x, k) => (x - lo[k]) / 2), mid = hi.map((x, k) => (x + lo[k]) / 2); let b = Infinity; for (let k = 0; k < 3; k++) for (const f of faces) if (Math.abs(dot(f.n, ax[k])) > .9995) for (const p of f.p) for (let j = 0; j < 3; j++) if (j !== k) { const e = half[j] - Math.abs(dot(p, ax[j]) - mid[j]); if (e > 1e-6 && e < b) b = e; } if (!isFinite(b)) b = 0; const flat = faces.filter((f) => ax.some((d) => Math.abs(dot(f.n, d)) > .9995)).reduce((q, f) => q + f.a, 0) / faces.reduce((q, f) => q + f.a, 0), sum = 8 * (half[0] * half[1] + half[1] * half[2] + half[0] * half[2]);
  if (flat < .3 || b > .016 || b > Math.min(...half)) return null; { const e = Math.max(b * 1.05, 1e-5) + 1e-5, pts = [...new Set(faces.flatMap((f) => f.p))].map((p) => ax.map((d, k) => dot(p, d) - mid[k])); if (pts.some((p) => p.filter((x, k) => half[k] - Math.abs(x) < e + .001).length < 2)) return null; /* a hole is cut into it */ for (const [i, j] of [[0, 1], [1, 2], [0, 2]]) for (const u of [-1, 1]) for (const v of [-1, 1]) if (!pts.some((p) => u * p[i] > half[i] - e && v * p[j] > half[j] - e)) return null; } if (b < plain) b = 0; const P = [], N = [], cid = [], w = (c) => [0, 1, 2].map((i) => ax[0][i] * (mid[0] + c[0]) + ax[1][i] * (mid[1] + c[1]) + ax[2][i] * (mid[2] + c[2]));
  const tri = (a, bb, c) => { const g = cross(sub(bb[0], a[0]), sub(c[0], a[0])), m = [0, 1, 2].map((i) => a[1][i] + bb[1][i] + c[1][i]); for (const x of dot(g, m) < 0 ? [a, c, bb] : [a, bb, c]) { P.push(...x[0]); N.push(...x[1]); cid.push(x[2]); } };
  const corner = (k, sg) => { const j = [0, 1, 2].filter((i) => i !== k), c = [0, 0, 0]; c[k] = sg[k] * half[k]; for (const i of j) c[i] = sg[i] * (half[i] - b); return [w(c), ax[k].map((x) => x * sg[k]), 8 * k + (sg[0] > 0) + 2 * (sg[1] > 0) + 4 * (sg[2] > 0)]; }, S = [-1, 1], face = [];
  for (let k = 0; k < 3; k++) for (const u of S) { const [i, j] = [0, 1, 2].filter((x) => x !== k), q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, r]) => { const sg = [0, 0, 0]; sg[k] = u; sg[i] = p; sg[j] = r; return corner(k, sg); }); face.push(P.length / 9); tri(q[0], q[1], q[2]); tri(q[0], q[2], q[3]); }
  if (b) { for (let k = 0; k < 3; k++) { const [i, j] = [0, 1, 2].filter((x) => x !== k); for (const u of S) for (const v of S) { const sg = (e) => { const g = [0, 0, 0]; g[k] = e; g[i] = u; g[j] = v; return g; }, A = corner(i, sg(-1)), B = corner(i, sg(1)), C = corner(j, sg(1)), D = corner(j, sg(-1)); tri(A, B, C); tri(A, C, D); } } for (const u of S) for (const v of S) for (const t of S) tri(corner(0, [u, v, t]), corner(1, [u, v, t]), corner(2, [u, v, t])); }
  return { P, N, cid, kind: 'box', size: Math.max(...half) * 2, bevel: b, flatTris: 12, area: sum };
}

export function thinSolid(o, s, level) {
  const V = o.vertex, keep = () => { const P = [], N = [], uv = o.uv ? [] : undefined; for (const t of s.tris) for (let c = 0; c < 3; c++) { P.push(...point(o, V[3 * t + c])); const i = 3 * (3 * t + c); N.push(o.normal[i], o.normal[i + 1], o.normal[i + 2]); if (uv) uv.push(o.uv[2 * (3 * t + c)], o.uv[2 * (3 * t + c) + 1]); } return { P, N, uv, kind: 'flat', size: 1 }; };
  if (o.uv) return keep();
  if (s.count >= 56 && s.count <= 152 && s.tris.length === 2 * s.count - 4) { const b = chamfered(s, o, level.plain); if (b) return b; }
  if (s.count === 8 && s.tris.length === 12) { const k = keep(); k.kind = 'box'; return k; }
  const g = rings(s); if (g && g.n >= 6 && (g.rows > 1 || g.head || g.tail)) return lessRound(s, g, o, level);
  // a lid: one outline, its points in order -> the points the outline needs, cut into triangles anew
  if (s.dense && s.tris.length === s.count - 2 && s.count > 8) { const seen = new Set(); for (const t of s.tris) for (let c = 0; c < 3; c++) { const a = V[3 * t + c] - s.lo, b = V[3 * t + (c + 1) % 3] - s.lo; if ((a + 1) % s.count === b || (b + 1) % s.count === a) seen.add(Math.min(a, b) === 0 && Math.max(a, b) === s.count - 1 ? s.count - 1 : Math.min(a, b)); } if (seen.size === s.count) { const i = 9 * s.tris[0], n = [o.normal[i], o.normal[i + 1], o.normal[i + 2]], same = s.tris.every((t) => o.normal[9 * t] * n[0] + o.normal[9 * t + 1] * n[1] + o.normal[9 * t + 2] * n[2] > .9999); if (same) { const at = (r, c) => point(o, s.lo + c % s.count), cols = outline([0], at, s.count, level.row / .7), P = [], N = []; for (const f of ears(cols.map((c) => at(0, c)), n)) { const q = f.map((k) => at(0, cols[k])), g_ = cross(sub(q[1], q[0]), sub(q[2], q[0])); if (len(g_) < 1e-11) continue; for (const x of dot(g_, n) < 0 ? [q[0], q[2], q[1]] : q) { P.push(...x); N.push(...n); } } return { P, N, kind: 'flat', size: Math.max(...cols.map((c) => len(sub(at(0, c), at(0, 0))))) }; } } }
  // a lone lid of a bar: a ring of points without rows
  if (s.dense && s.tris.length === s.count - 2 && s.count >= 8) { const pts = [...Array(s.count).keys()].map((i) => point(o, s.lo + i)), m = [0, 1, 2].map((k) => pts.reduce((q, p) => q + p[k], 0) / pts.length), rs = pts.map((p) => len(sub(p, m))), r = Math.max(...rs); if (r < .2 && Math.min(...rs) > .55 * r && s.count <= 72 && round(pts, m, r)) { const k = share(s.count, Math.max(level.least, Math.min(s.count, sagitta(r, level.tol)))), c = pickEven(s.count, k), i = 9 * s.tris[0], n = [o.normal[i], o.normal[i + 1], o.normal[i + 2]], P = [], N = []; for (let q = 1; q + 1 < c.length; q++) { const f = [pts[c[0]], pts[c[q]], pts[c[q + 1]]], g_ = cross(sub(f[1], f[0]), sub(f[2], f[0])); for (const p of dot(g_, n) < 0 ? [f[0], f[2], f[1]] : f) { P.push(...p); N.push(...n); } } return { P, N, kind: 'round', size: r, long: 0 }; } }
  return keep();
}
const round = (pts, m, r) => { let turn = 0; for (let i = 0; i < pts.length; i++) { const a = unit(sub(pts[i], m)), b = unit(sub(pts[(i + 1) % pts.length], m)); turn += Math.acos(Math.max(-1, Math.min(1, dot(a, b)))); } return Math.abs(turn - 2 * Math.PI) < .3; };
export const LETTER = { tol: .0014, row: .0014, least: 7, most: 16, plain: .004 }, SOFT = { tol: .0024, row: .0026, least: 6, most: 12, plain: .005 }, TUBE = { tol: .004, row: .004, least: 6, most: 6, plain: .004 }, NEAR = { tol: .001, row: .0009, least: 6, most: 72, plain: .0018 }, WIDE = { tol: .003, row: .003, least: 6, most: 48, plain: .004 }, FAR = { tol: .010, row: .012, least: 4, most: 16, plain: .02 };

// the middle line of a tube, for the soft glow around it: [points], closed?, radius
export function midline(o, s) {
  const g = rings(s); if (!g || g.open || g.n > 20 || g.rows < 2) return null; const { n, rows: R, head } = g, mid = [], rad = []; for (let r = 0; r < R; r++) { const m = [0, 0, 0]; for (let c = 0; c < n; c++) point(o, s.lo + head + r * n + c).forEach((x, k) => { m[k] += x / n; }); mid.push(m); rad.push(len(sub(point(o, s.lo + head + r * n), m))); }
  const row = (v) => Math.floor((v - s.lo - head) / n), closed = R > 2 && s.tris.some((t) => { const r = [0, 1, 2].map((c) => row(o.vertex[3 * t + c])); return Math.min(...r) === 0 && Math.max(...r) === R - 1; }), pts = closed ? [...mid, mid[0]] : mid; let long = 0; for (let i = 1; i < pts.length; i++) long += len(sub(pts[i], pts[i - 1]));
  const keep = new Set([0, pts.length - 1]), cut = (a, b) => { let w = .015, best = -1; const d = sub(pts[b], pts[a]), l = dot(d, d); for (let i = a + 1; i < b; i++) { const p = sub(pts[i], pts[a]), t = l > 1e-9 ? Math.max(0, Math.min(1, dot(p, d) / l)) : 0, e = len(sub(p, d.map((x) => x * t))); if (e > w) { w = e; best = i; } } if (best < 0) return; keep.add(best); cut(a, best); cut(best, b); }; cut(0, pts.length - 1);
  const line = [...keep].sort((a, b) => a - b).map((i) => pts[i]); if (closed) line.pop(); return { points: line, closed, radius: Math.max(...rad), long };
}
