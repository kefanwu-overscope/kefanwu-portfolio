// Small solid shapes for parts.mjs. A solid is { p: [[x, y, z], ...], t: [[a, b, c], ...] }: closed, its triangles turned outward.
import { ShapeUtils, Vector2 } from '../../vendor/three/0.185.0/build/three.core.js';

export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], scale = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], length = (a) => Math.hypot(...a), unit = (a) => scale(a, 1 / (length(a) || 1));
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const RAD = Math.PI / 180, mix = (a, b, k) => a + (b - a) * k, smooth = (k) => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };

export const volume = ({ p, t }) => t.reduce((sum, [a, b, c]) => sum + dot(p[a], cross(p[b], p[c])) / 6, 0);
export const outward = (solid) => (volume(solid) < 0 ? { p: solid.p, t: solid.t.map(([a, b, c]) => [a, c, b]) } : solid);
export const join = (...solids) => { const p = [], t = []; for (const s of solids.flat(3)) { const at = p.length; for (const q of s.p) p.push(q); for (const [a, b, c] of s.t) t.push([a + at, b + at, c + at]); } return { p, t }; };
export const map = (solid, fn) => outward({ p: solid.p.map(fn), t: solid.t });
export const move = (solid, by) => map(solid, (q) => add(q, by));
// about the x axis, degrees: y toward z
export const turnX = (solid, degrees) => { const c = Math.cos(degrees * RAD), s = Math.sin(degrees * RAD); return map(solid, ([x, y, z]) => [x, y * c - z * s, y * s + z * c]); };
// its own axes (x, y, z) laid along three given directions, at a place
export const lay = (solid, [u, v, w], at = [0, 0, 0]) => map(solid, ([x, y, z]) => [0, 1, 2].map((k) => at[k] + x * u[k] + y * v[k] + z * w[k]));

// rings: equal lists of points, one after another; ends closed flat (or to a point) unless the last ring joins the first
export function loft(rings, { closed = false, open = false } = {}) {
  const n = rings[0].length, p = rings.flat(), t = [], last = closed ? rings.length : rings.length - 1;
  for (let i = 0; i < last; i++) for (let j = 0; j < n; j++) {
    const a = i * n + j, b = i * n + (j + 1) % n, c = ((i + 1) % rings.length) * n + j, d = ((i + 1) % rings.length) * n + (j + 1) % n;
    t.push([a, b, d], [a, d, c]);
  }
  if (!closed && !open) for (const [at, turn] of [[0, 1], [(rings.length - 1) * n, 0]]) for (const [a, b, c] of cap(rings[at / n])) t.push(turn ? [at + a, at + c, at + b] : [at + a, at + b, at + c]);
  return outward(clean({ p, t }));
}
// a flat ring's own triangles, turned the way the ring runs
function cap(ring) {
  let normal = [0, 0, 0]; for (let i = 0; i < ring.length; i++) normal = add(normal, cross(ring[i], ring[(i + 1) % ring.length]));
  normal = unit(normal); const u = unit(cross(Math.abs(normal[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0], normal)), v = cross(normal, u);
  return triangles(ring.map((q) => [dot(q, u), dot(q, v)]), []);
}
// a flat outline with holes in triangles that all run counterclockwise
function triangles(outline, holes) {
  const all = [outline, ...holes].flat();
  return ShapeUtils.triangulateShape(outline.map((q) => new Vector2(...q)), holes.map((h) => h.map((q) => new Vector2(...q))))
    .map(([a, b, c]) => ((all[b][0] - all[a][0]) * (all[c][1] - all[a][1]) - (all[b][1] - all[a][1]) * (all[c][0] - all[a][0]) < 0 ? [a, c, b] : [a, b, c]));
}
// corners at one place joined, empty triangles dropped
export function clean({ p, t }) {
  const key = new Map(), to = [], out = [];
  p.forEach((q) => { const k = q.map((c) => Math.round(c * 1e5)).join(); if (!key.has(k)) { key.set(k, out.length); out.push(q); } to.push(key.get(k)); });
  return { p: out, t: t.map((f) => f.map((i) => to[i])).filter(([a, b, c]) => a !== b && b !== c && c !== a) };
}
// a turned solid about the x axis: profile [[x, r], ...], a closed outline (or from axis to axis)
export function lathe(profile, segments = 48) {
  const closedLoop = !(profile[0][1] === 0 && profile.at(-1)[1] === 0);
  return loft(profile.map(([x, r]) => Array.from({ length: segments }, (unused, j) => { const a = 2 * Math.PI * j / segments; return [x, r * Math.sin(a), r * Math.cos(a)]; })), { closed: closedLoop, open: !closedLoop });
}
// an outline [[y, z], ...] pushed from x0 to x1, with holes, its rims chamfered by `bevel` (outline only)
export function prism(outline, x0, x1, { holes = [], bevel = 0 } = {}) {
  const area = (o) => o.reduce((s, q, i) => { const r = o[(i + 1) % o.length]; return s + q[0] * r[1] - r[0] * q[1]; }, 0);
  const ccw = (o, want = 1) => (Math.sign(area(o)) === want ? o : [...o].reverse()), out = ccw(outline), inner = holes.map((h) => ccw(h, -1));
  const inset = (o, by) => o.map((q, i) => {
    const a = o[(i + o.length - 1) % o.length], b = o[(i + 1) % o.length], d1 = [q[0] - a[0], q[1] - a[1]], d2 = [b[0] - q[0], b[1] - q[1]], l1 = Math.hypot(...d1), l2 = Math.hypot(...d2);
    const n1 = [-d1[1] / l1, d1[0] / l1], n2 = [-d2[1] / l2, d2[0] / l2], k = by / Math.max(0.3, 1 + n1[0] * n2[0] + n1[1] * n2[1]);
    return [q[0] + (n1[0] + n2[0]) * k, q[1] + (n1[1] + n2[1]) * k];
  });
  const small = bevel ? inset(out, bevel) : out, p = [], t = [], ring = (o, x) => { const at = p.length; for (const q of o) p.push([x, q[0], q[1]]); return at; };
  const band = (a, b, n) => { for (let j = 0; j < n; j++) { const k = (j + 1) % n; t.push([a + j, a + k, b + k], [a + j, b + k, b + j]); } };
  const rings = bevel ? [[small, x0], [out, x0 + bevel], [out, x1 - bevel], [small, x1]] : [[out, x0], [out, x1]], at = rings.map(([o, x]) => ring(o, x));
  for (let i = 1; i < at.length; i++) band(at[i - 1], at[i], out.length);
  const holeAt = inner.map((h) => [ring(h, x0), ring(h, x1)]);
  inner.forEach((h, i) => band(holeAt[i][0], holeAt[i][1], h.length));
  const faces = triangles(small, inner);
  for (const [end, side] of [[at[0], 0], [at.at(-1), 1]]) {
    const index = [...small.map((unused, j) => end + j), ...inner.flatMap((h, i) => h.map((unused, j) => holeAt[i][side] + j))];
    for (const [a, b, c] of faces) t.push(side ? [index[a], index[b], index[c]] : [index[a], index[c], index[b]]);
  }
  return outward(clean({ p, t }));
}
export const circle = (r, n = 32, at = [0, 0], from = 0) => Array.from({ length: n }, (unused, i) => { const a = from + 2 * Math.PI * i / n; return [at[0] + r * Math.cos(a), at[1] + r * Math.sin(a)]; });
export function rounded(w, h, r, n = 5, at = [0, 0]) {
  const out = [];
  for (const [cy, cz, from] of [[w / 2 - r, h / 2 - r, 0], [-w / 2 + r, h / 2 - r, 90], [-w / 2 + r, -h / 2 + r, 180], [w / 2 - r, -h / 2 + r, 270]])
    for (let i = 0; i <= n; i++) { const a = (from + 90 * i / n) * RAD; out.push([at[0] + cy + r * Math.cos(a), at[1] + cz + r * Math.sin(a)]); }
  return out;
}
// a polygon's corners rounded: corners [[y, z, radius], ...]
export function fillet(corners, n = 6) {
  return corners.flatMap(([y, z, r = 0], i) => {
    if (!r) return [[y, z]];
    const a = corners[(i + corners.length - 1) % corners.length], b = corners[(i + 1) % corners.length], u = unit([a[0] - y, a[1] - z, 0]), v = unit([b[0] - y, b[1] - z, 0]);
    const half = Math.acos(Math.max(-1, Math.min(1, dot(u, v)))) / 2, run = r / Math.tan(half), c = add([y, z, 0], scale(unit(add(u, v)), r / Math.sin(half)));
    const from = sub(add([y, z, 0], scale(u, run)), c), to = sub(add([y, z, 0], scale(v, run)), c), sweep = Math.PI - 2 * half, w = unit(sub(to, scale(from, dot(from, to) / (r * r))));
    return Array.from({ length: n + 1 }, (unused, k) => { const g = sweep * k / n, q = add(c, add(scale(from, Math.cos(g)), scale(w, r * Math.sin(g)))); return [q[0], q[1]]; });
  });
}
// a smooth line through points (centripetal enough for wires), `each` steps a stretch
export function through(points, each = 8) {
  const at = (i) => points[Math.max(0, Math.min(points.length - 1, i))], out = [];
  for (let i = 0; i < points.length - 1; i++) for (let k = 0; k < each; k++) {
    const u = k / each, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    out.push([0, 1, 2].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u * u * u)));
  }
  out.push([...points.at(-1)]);
  return out;
}
// a section [[a, b], ...] (or a radius) carried along a line; `side`: the way its first axis points, kept square to the line
export function sweep(line, section, { segments = 12, side = null, closed = false, size = () => 1 } = {}) {
  const shape = typeof section === 'number' ? circle(section, segments) : section, n = line.length;
  const along = line.map((q, i) => unit(closed ? sub(line[(i + 1) % n], line[(i + n - 1) % n]) : sub(line[Math.min(n - 1, i + 1)], line[Math.max(0, i - 1)])));
  let u = side || cross(along[0], Math.abs(along[0][0]) < 0.8 ? [1, 0, 0] : [0, 0, 1]);
  return loft(line.map((q, i) => {
    u = unit(sub(side && typeof side === 'function' ? side(i) : side || u, scale(along[i], dot(side && typeof side === 'function' ? side(i) : side || u, along[i]))));
    const v = cross(along[i], u), k = size(i / (n - 1));
    return shape.map(([a, b]) => add(q, add(scale(u, a * k), scale(v, b * k))));
  }), { closed });
}
export const box = (x, y, z, { bevel = 0, at = [0, 0, 0], round = 0 } = {}) => move(prism(round ? rounded(y, z, round) : [[-y / 2, -z / 2], [y / 2, -z / 2], [y / 2, z / 2], [-y / 2, z / 2]], -x / 2, x / 2, { bevel }), at);

// Corner normals: faces that meet at less than `crease` degrees are one smooth surface, any other edge is sharp.
export function shade(solid, crease = 32) {
  const { p, t } = clean(solid), limit = Math.cos(crease * RAD), faceNormal = t.map(([a, b, c]) => cross(sub(p[b], p[a]), sub(p[c], p[a]))), flat = faceNormal.map(unit), edges = new Map();
  t.forEach((f, i) => f.forEach((a, k) => { const b = f[(k + 1) % 3], key = a < b ? a * 1e6 + b : b * 1e6 + a; if (!edges.has(key)) edges.set(key, []); edges.get(key).push([i, k]); }));
  const parent = Array.from({ length: 3 * t.length }, (unused, i) => i), find = (i) => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
  const corner = (i, v) => 3 * i + t[i].indexOf(v);
  for (const [key, at] of edges) if (at.length === 2 && dot(flat[at[0][0]], flat[at[1][0]]) >= limit) { const b = key % 1e6, a = (key - b) / 1e6; for (const v of [a, b]) parent[find(corner(at[0][0], v))] = find(corner(at[1][0], v)); }
  const sum = new Map();
  t.forEach((f, i) => f.forEach((v, k) => {
    const root = find(3 * i + k), a = unit(sub(p[f[(k + 1) % 3]], p[v])), b = unit(sub(p[f[(k + 2) % 3]], p[v])), w = Math.acos(Math.max(-1, Math.min(1, dot(a, b))));
    sum.set(root, add(sum.get(root) || [0, 0, 0], scale(faceNormal[i], w)));
  }));
  const place = new Map(), position = [], normal = [], index = [];
  t.forEach((f, i) => f.forEach((v, k) => {
    const root = find(3 * i + k), key = `${v},${root}`;
    if (!place.has(key)) { place.set(key, position.length / 3); position.push(...p[v]); normal.push(...unit(sum.get(root))); }
    index.push(place.get(key));
  }));
  return { position, normal, index };
}
