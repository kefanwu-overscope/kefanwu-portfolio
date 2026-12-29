// Solids for the scanner's parts: plain arrays in, plain arrays out, no file access and no dependency but three.js's own polygon
// triangulation (the copy in vendor/). A mesh is { position, index } while it is being built (counter-clockwise seen from outside)
// and gets its normals once, at the end, from crease(). Lengths are whatever the caller uses (parts.mjs: millimetres).
import { ShapeUtils, Vector2 } from '../../vendor/three/0.185.0/build/three.module.js';

// ---- vectors ----
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], scale = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], length = (a) => Math.hypot(a[0], a[1], a[2]), unit = (a) => scale(a, 1 / (length(a) || 1));
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], mix = (a, b, t) => add(scale(a, 1 - t), scale(b, t));
export const TAU = 2 * Math.PI;
// A repeatable irregularity: the same number for the same seed on every run.
export function random(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ---- whole meshes ----
export const empty = () => ({ position: [], index: [] });
export function join(...meshes) {
  const out = empty();
  for (const mesh of meshes.flat(Infinity)) { const base = out.position.length / 3; for (const v of mesh.position) out.position.push(v); for (const i of mesh.index) out.index.push(base + i); if (mesh.color) { out.color ||= []; for (const v of mesh.color) out.color.push(v); } }
  return out;
}
export function map(mesh, fn, mirrored = false) {
  const position = [];
  for (let i = 0; i < mesh.position.length; i += 3) position.push(...fn([mesh.position[i], mesh.position[i + 1], mesh.position[i + 2]]));
  const index = mesh.index.slice();
  if (mirrored) for (let i = 0; i < index.length; i += 3) [index[i + 1], index[i + 2]] = [index[i + 2], index[i + 1]];
  return { ...mesh, position, index };
}
export const move = (mesh, by) => map(mesh, (p) => add(p, by));
// Axes [X, Y, Z] of a part built about its own Z, turned about it by `roll`.
export function frame(axis, roll = 0, side = null) {
  const z = unit(axis), hint = side || (Math.abs(z[1]) < 0.9 ? [0, 1, 0] : [0, 0, 1]), x = unit(cross(hint, z)), y = cross(z, x), c = Math.cos(roll), s = Math.sin(roll);
  return [add(scale(x, c), scale(y, s)), add(scale(y, c), scale(x, -s)), z];
}
export const place = (mesh, at, [X, Y, Z] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) => map(mesh, (p) => add(at, add(add(scale(X, p[0]), scale(Y, p[1])), scale(Z, p[2]))));
export const flip = (mesh) => ({ ...mesh, index: mesh.index.flatMap((v, i, all) => (i % 3 ? [] : [all[i], all[i + 2], all[i + 1]])) });
export function volume(mesh) {
  let sum = 0; const at = (i) => mesh.position.slice(3 * i, 3 * i + 3);
  for (let i = 0; i < mesh.index.length; i += 3) sum += dot(at(mesh.index[i]), cross(at(mesh.index[i + 1]), at(mesh.index[i + 2]))) / 6;
  return sum;
}
const outward = (mesh) => (volume(mesh) < 0 ? flip(mesh) : mesh);

// ---- solids ----
// A closed loop of [r, t] points swept round Z: r from the axis, t along it. r may be a function of the angle (a hexagon).
export function lathe(loop, segments = 32, phase = 0) {
  const out = empty(), n = loop.length, at = (v, a) => (typeof v === 'function' ? v(a) : v);
  for (let k = 0; k < segments; k++) { const a = phase + TAU * k / segments; for (const [r, t] of loop) { const R = at(r, a); out.position.push(R * Math.cos(a), R * Math.sin(a), t); } }
  for (let k = 0; k < segments; k++) for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, k2 = (k + 1) % segments, onAxis = (m) => loop[m][0] === 0, a = k * n + i, b = k2 * n + i, c = k2 * n + j, d = k * n + j;
    if (onAxis(i) && onAxis(j)) continue;
    if (!onAxis(i)) out.index.push(a, b, onAxis(j) ? d : c);
    if (!onAxis(j)) out.index.push(a, c, d);
  }
  return outward(out);
}
export const hexagon = (flats, phase = 0) => (a) => flats / 2 / Math.cos((((a - phase) % (Math.PI / 3)) + Math.PI / 3) % (Math.PI / 3) - Math.PI / 6);
export const cylinder = (r, from, to, segments = 32, bevel = 0) => lathe(bevel ? [[0, from], [r - bevel, from], [r, from + bevel], [r, to - bevel], [r - bevel, to], [0, to]] : [[0, from], [r, from], [r, to], [0, to]], segments);
export const ring = (inner, outer, from, to, segments = 32, bevel = 0) => lathe(bevel ? [[inner, from], [outer - bevel, from], [outer, from + bevel], [outer, to - bevel], [outer - bevel, to], [inner, to]] : [[inner, from], [outer, from], [outer, to], [inner, to]], segments);

// Outlines are lists of [x, y]; the outer one is walked counter-clockwise, holes the other way (either is accepted and turned).
export const area = (loop) => loop.reduce((s, p, i) => { const q = loop[(i + 1) % loop.length]; return s + (p[0] * q[1] - q[0] * p[1]) / 2; }, 0);
const turned = (loop, sense) => (Math.sign(area(loop)) === sense ? loop : loop.slice().reverse());
export function circle(cx, cy, r, n = 24, phase = 0) { return Array.from({ length: n }, (unused, k) => [cx + r * Math.cos(phase + TAU * k / n), cy + r * Math.sin(phase + TAU * k / n)]); }
export function roundedRect(x0, y0, x1, y1, r, n = 5) {
  const out = [], corner = (cx, cy, from, R) => { if (!R) { out.push([cx, cy]); return; } for (let k = 0; k <= n; k++) { const a = from + Math.PI / 2 * k / n; out.push([cx + R * Math.cos(a), cy + R * Math.sin(a)]); } };
  const R = Array.isArray(r) ? r : [r, r, r, r]; // corners: (x1,y0) (x1,y1) (x0,y1) (x0,y0)
  corner(x1 - R[0], y0 + R[0], -Math.PI / 2, R[0]); corner(x1 - R[1], y1 - R[1], 0, R[1]); corner(x0 + R[2], y1 - R[2], Math.PI / 2, R[2]); corner(x0 + R[3], y0 + R[3], Math.PI, R[3]);
  return out;
}
// A loop moved sideways by d (to its left; for a counter-clockwise outline, inwards), corners mitred.
export function inset(loop, d) {
  const n = loop.length;
  return loop.map((p, i) => {
    const a = loop[(i + n - 1) % n], b = loop[(i + 1) % n], u = [p[0] - a[0], p[1] - a[1]], v = [b[0] - p[0], b[1] - p[1]], lu = Math.hypot(...u) || 1, lv = Math.hypot(...v) || 1;
    const nu = [-u[1] / lu, u[0] / lu], nv = [-v[1] / lv, v[0] / lv], m = [nu[0] + nv[0], nu[1] + nv[1]], k = Math.max(0.5, (m[0] * m[0] + m[1] * m[1]) / 2);
    return [p[0] + d * m[0] / k, p[1] + d * m[1] / k];
  });
}
// Three.js fills whatever it is given and says nothing: a hole over the outline's edge, or outside it, closes hollows of the outline or drops a corner.
// So every hole has to lie clear inside its outline and clear of the others, and the faces have to cover the outline less its holes, no more and no
// less. Anything else is an error in the shape and stops the build (the Telecaster's pickguard, 2026-12-29).
const inLoop = ([x, y], loop) => { let inside = false; for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) { const [ax, ay] = loop[i], [bx, by] = loop[j]; if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) inside = !inside; } return inside; };
export function loopGap(one, other) { // the smallest distance between two closed loops' lines; 0 when they cross
  let gap = Infinity; const off = ([x, y], [ax, ay], [bx, by]) => { const dx = bx - ax, dy = by - ay, t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - ax - t * dx, y - ay - t * dy); }, side = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  one.forEach((a, i) => { const b = one[(i + 1) % one.length]; other.forEach((c, j) => { const d = other[(j + 1) % other.length]; if (side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0) gap = 0; else gap = Math.min(gap, off(a, c, d), off(b, c, d), off(c, a, b), off(d, a, b)); }); });
  return gap;
}
// (a face that is already published with a small fault of this kind, and is made again byte for byte until its package gets a new one: the fault is named there)
let known = null; export function asPublished(fault, make) { known = fault; try { return make(); } finally { known = null; } }
export function sound({ points, triangles }, outline, holes) { // (triangles: a flat list of corners); gives the same back, or throws
  if (known) return { points, triangles };
  const say = (loop) => `(${loop[0].map((v) => +v.toFixed(3)).join(', ')})`, clear = 1e-6;
  holes.forEach((hole, i) => {
    if (!inLoop(hole[0], outline) || loopGap(hole, outline) < clear) throw new Error(`the hole at ${say(hole)} touches its outline or lies outside it`);
    holes.slice(0, i).forEach((other) => { if (loopGap(hole, other) < clear || inLoop(hole[0], other) || inLoop(other[0], hole)) throw new Error(`the holes at ${say(other)} and ${say(hole)} meet`); });
  });
  const want = Math.abs(area(outline)) - holes.reduce((s, h) => s + Math.abs(area(h)), 0); let is = 0; for (let i = 0; i < triangles.length; i += 3) is += Math.abs(area([points[triangles[i]], points[triangles[i + 1]], points[triangles[i + 2]]]));
  if (Math.abs(is - want) > 1e-6 * Math.abs(area(outline)) + 1e-9) throw new Error(`the face at ${say(outline)} covers ${is.toFixed(3)}, its outline less its holes ${want.toFixed(3)}`);
  return { points, triangles };
}
export function triangulate(outline, holes = []) {
  const v = (loop) => loop.map(([x, y]) => new Vector2(x, y));
  return sound({ points: [outline, ...holes].flat(), triangles: ShapeUtils.triangulateShape(v(outline), holes.map(v)).flat() }, outline, holes);
}
// A plate: the outline and its holes in XY, from z0 to z1, with an optional small chamfer on both faces.
export function extrude(outline, holes, z0, z1, bevel = 0) {
  const outer = turned(outline, 1), inner = holes.map((h) => turned(h, -1)), loops = [outer, ...inner], out = empty();
  const put = (loop, z) => { const base = out.position.length / 3; for (const [x, y] of loop) out.position.push(x, y, z); return base; };
  const cap = (lists, z, up) => { const base = out.position.length / 3, { points, triangles } = triangulate(lists[0], lists.slice(1)); for (const [x, y] of points) out.position.push(x, y, z); for (let i = 0; i < triangles.length; i += 3) { const [a, b, c] = triangles.slice(i, i + 3), P = [points[a], points[b], points[c]], up2 = area(P) > 0; out.index.push(...((up2 === up) ? [base + a, base + b, base + c] : [base + a, base + c, base + b])); } };
  const small = bevel ? loops.map((l) => inset(l, bevel)) : loops;
  cap(small, z0, false); cap(small, z1, true);
  loops.forEach((loop, k) => {
    const rows = bevel ? [[small[k], z0], [loop, z0 + bevel], [loop, z1 - bevel], [small[k], z1]] : [[loop, z0], [loop, z1]], base = rows.map(([l, z]) => put(l, z)), n = loop.length;
    for (let r = 0; r + 1 < rows.length; r++) for (let i = 0; i < n; i++) { const j = (i + 1) % n; out.index.push(base[r] + i, base[r] + j, base[r + 1] + j, base[r] + i, base[r + 1] + j, base[r + 1] + i); }
  });
  return out;
}
// A block between two corners, its four upright (Z) edges rounded by r and its top and bottom edges chamfered.
export const block = ([x0, y0, z0], [x1, y1, z1], r = 0, bevel = 0, n = 4) => extrude(r ? roundedRect(x0, y0, x1, y1, r, n) : [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], [], z0, z1, bevel);

// A tube along a line of points: a round (or, with `outline`, any) section carried along without twisting. `closedEnds` caps it.
export function tube(points, radius, sides = 12, { outline = null, up = null, caps = true } = {}) {
  const out = empty(), n = points.length, section = outline || circle(0, 0, 1, sides), m = section.length;
  let T = unit(sub(points[1], points[0])), N = up ? unit(sub(up, scale(T, dot(up, T)))) : frame(T)[0];
  for (let i = 0; i < n; i++) {
    const t = unit(sub(points[Math.min(n - 1, i + 1)], points[Math.max(0, i - 1)])), axis = cross(T, t), s = length(axis);
    if (s > 1e-9) { const k = scale(axis, 1 / s), a = Math.atan2(s, dot(T, t)); N = add(add(scale(N, Math.cos(a)), scale(cross(k, N), Math.sin(a))), scale(k, dot(k, N) * (1 - Math.cos(a)))); }
    T = t; const B = cross(T, N), R = typeof radius === 'function' ? radius(i / (n - 1), i) : radius;
    for (const [u, v] of section) out.position.push(...add(points[i], add(scale(N, u * R), scale(B, v * R))));
  }
  for (let i = 0; i + 1 < n; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m, c = a + m, d = b + m; out.index.push(a, b, d, a, d, c); }
  if (caps) for (const end of [0, n - 1]) { const base = out.position.length / 3; for (let j = 0; j < m; j++) out.position.push(...out.position.slice(3 * (end * m + j), 3 * (end * m + j) + 3)); const { triangles } = triangulate(section); for (let i = 0; i < triangles.length; i += 3) out.index.push(...(end ? [0, 1, 2] : [0, 2, 1]).map((k) => base + triangles[i + k])); }
  return out;
}
// A smooth line through points (Catmull-Rom), `per` steps to a span.
export function through(points, per = 8) {
  const out = [];
  for (let i = 0; i + 1 < points.length; i++) {
    const p0 = points[Math.max(0, i - 1)], p1 = points[i], p2 = points[i + 1], p3 = points[Math.min(points.length - 1, i + 2)];
    for (let k = 0; k < per; k++) { const t = k / per, t2 = t * t, t3 = t2 * t; out.push([0, 1, 2].map((c) => 0.5 * (2 * p1[c] + (p2[c] - p0[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t2 + (3 * p1[c] - p0[c] - 3 * p2[c] + p3[c]) * t3))); }
  }
  out.push(points[points.length - 1]);
  return out;
}

// A turned rod whose surface at every angle is a list of [r, z] corners, the same number of them at each angle, walked from one end
// to the other: threads and helical cuts. `column(angle)` gives the corners; `shift` how many corners a full turn moves the pattern on.
export function helical(column, segments, shift) {
  const out = empty(), columns = Array.from({ length: segments }, (unused, k) => column(TAU * k / segments)), n = columns[0].length;
  columns.forEach((list, k) => { const a = TAU * k / segments; for (const [r, z] of list) out.position.push(r * Math.cos(a), r * Math.sin(a), z); });
  const id = (k, i) => (k < segments ? k * n + Math.min(n - 1, Math.max(0, i)) : Math.min(n - 1, Math.max(0, i + shift)));
  for (let k = 0; k < segments; k++) for (let i = -Math.abs(shift); i + 1 < n + Math.abs(shift); i++) { const a = id(k, i), b = id(k + 1, i), c = id(k + 1, i + 1), d = id(k, i + 1); out.index.push(a, b, c, a, c, d); }
  return outward(tidy(out));
}
// Without triangles that have closed up (two corners in one place) and without unused points.
export function tidy(mesh, grid = 1e-5) {
  const seen = new Map(), out = empty(), to = [], position = mesh.position;
  for (let i = 0; i < position.length; i += 3) { const key = `${Math.round(position[i] / grid)},${Math.round(position[i + 1] / grid)},${Math.round(position[i + 2] / grid)}`; if (!seen.has(key)) { seen.set(key, out.position.length / 3); out.position.push(position[i], position[i + 1], position[i + 2]); } to.push(seen.get(key)); }
  for (let i = 0; i < mesh.index.length; i += 3) { const t = [to[mesh.index[i]], to[mesh.index[i + 1]], to[mesh.index[i + 2]]]; if (t[0] !== t[1] && t[1] !== t[2] && t[0] !== t[2]) out.index.push(...t); }
  return out;
}

// Normals: corners that meet at less than `degrees` are shaded as one round surface, the rest stay crisp. Welds first.
export function crease(mesh, degrees = 33, grid = 1e-4) {
  const color = mesh.color, position = mesh.position, points = [], ids = [], seen = new Map();
  for (let i = 0; i < position.length; i += 3) { const key = `${Math.round(position[i] / grid)},${Math.round(position[i + 1] / grid)},${Math.round(position[i + 2] / grid)}`; if (!seen.has(key)) { seen.set(key, points.length); points.push([position[i], position[i + 1], position[i + 2]]); } ids.push(seen.get(key)); }
  const faces = [], around = points.map(() => []), limit = Math.cos(degrees * Math.PI / 180);
  for (let i = 0; i < mesh.index.length; i += 3) {
    const raw = [mesh.index[i], mesh.index[i + 1], mesh.index[i + 2]], v = raw.map((k) => ids[k]);
    if (v[0] === v[1] || v[1] === v[2] || v[0] === v[2]) continue;
    const [A, B, C] = v.map((k) => points[k]), n = cross(sub(B, A), sub(C, A)), size = length(n);
    if (size < 1e-9) continue;
    const at = [A, B, C], angles = [0, 1, 2].map((k) => { const p = unit(sub(at[(k + 1) % 3], at[k])), q = unit(sub(at[(k + 2) % 3], at[k])); return Math.acos(Math.min(1, Math.max(-1, dot(p, q)))); });
    const f = faces.push({ v, raw, n: scale(n, 1 / size), angles }) - 1; v.forEach((k, c) => around[k].push([f, c]));
  }
  const out = { position: [], normal: [], index: [], ...(color ? { color: [] } : {}) }, made = new Map();
  for (const face of faces) face.v.forEach((k, c) => {
    let n = [0, 0, 0];
    for (const [f, c2] of around[k]) if (dot(faces[f].n, face.n) >= limit) n = add(n, scale(faces[f].n, faces[f].angles[c2]));
    n = unit(n);
    const tint = color ? color.slice(3 * face.raw[c], 3 * face.raw[c] + 3) : [], key = `${k}|${n.map((x) => Math.round(x * 2000)).join()}|${tint.map((x) => Math.round(x * 500)).join()}`;
    if (!made.has(key)) { made.set(key, out.position.length / 3); out.position.push(...points[k]); out.normal.push(...n); if (color) out.color.push(...tint); }
    out.index.push(made.get(key));
  });
  return out;
}
// How many edges are not shared by exactly two faces the right way round (0: a closed solid).
export function openEdges(mesh, grid = 1e-4) {
  const { index } = tidy(mesh, grid), edges = new Map();
  for (let i = 0; i < index.length; i += 3) for (let k = 0; k < 3; k++) { const a = index[i + k], b = index[i + (k + 1) % 3], key = a < b ? `${a},${b}` : `${b},${a}`; edges.set(key, (edges.get(key) || 0) + (a < b ? 1 : -1)); }
  return [...edges.values()].filter(Boolean).length;
}
// The separate bodies of a mesh, largest first: faces joined over every edge that exactly two of them share, so two parts that only
// touch (the same corners in the same place) stay two.
export function bodies(mesh) {
  const { position, index } = tidy(mesh), count = index.length / 3, parent = Array.from({ length: count }, (unused, i) => i), root = (i) => { while (parent[i] !== i) i = parent[i] = parent[parent[i]]; return i; };
  const edges = new Map(), groups = new Map();
  for (let i = 0; i < index.length; i++) { const f = Math.floor(i / 3), a = index[i], b = index[3 * f + (i + 1) % 3], key = a < b ? `${a},${b}` : `${b},${a}`; if (!edges.has(key)) edges.set(key, []); edges.get(key).push(f); }
  for (const list of edges.values()) if (list.length === 2) parent[root(list[0])] = root(list[1]);
  for (let f = 0; f < count; f++) { const r = root(f); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(...index.slice(3 * f, 3 * f + 3)); }
  return [...groups.values()].map((list) => compact({ position, index: list })).sort((p, q) => q.index.length - p.index.length);
}
export function compact(mesh) {
  const to = new Map(), out = empty();
  for (const i of mesh.index) { if (!to.has(i)) { to.set(i, out.position.length / 3); out.position.push(mesh.position[3 * i], mesh.position[3 * i + 1], mesh.position[3 * i + 2]); } out.index.push(to.get(i)); }
  return out;
}
export function bounds(mesh) {
  const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < mesh.position.length; i++) { const k = i % 3; low[k] = Math.min(low[k], mesh.position[i]); high[k] = Math.max(high[k], mesh.position[i]); }
  return { low, high };
}

// ---- fasteners (axis +Z; the head sits on z = 0 and points up, the shank goes down) ----
export function socketScrew({ head = 5.5, high = 3, flats = 2.5, shank = 3, long = 10, segments = 24 }) {
  const R = head / 2, s = shank / 2, hex = hexagon(flats, 0), wide = flats / Math.sqrt(3) + 0.15, deep = high * 0.55;
  return lathe([[0, high - deep], [hex, high - deep], [hex, high - 0.15], [wide, high], [R - 0.35, high], [R, high - 0.35], [R, 0], [s, 0], [s, -long + 0.35], [s - 0.35, -long], [0, -long]], segments);
}
// A round-headed screw with a cross recess: a star cut into the top of the head (no lettering).
export function panScrew({ head = 5.6, high = 2.2, shank = 3, long = 6, segments = 24, cross: reach = 0.46 }) {
  const R = head / 2, s = shank / 2, w = 0.09 * head, l = reach * R, floor = high / 2, out = empty(), put = (points, z) => { const base = out.position.length / 3; for (const [x, y] of points) out.position.push(x, y, z); return base; };
  const star = [[l, w], [w, w], [w, l], [-w, l], [-w, w], [-l, w], [-l, -w], [-w, -w], [-w, -l], [w, -l], [w, -w], [l, -w]], m = star.length;
  const dome = [5, 4, 3, 2, 1, 0].map((k) => [R * (0.55 + 0.45 * Math.cos(Math.PI / 10 * k)), high * (0.35 + 0.65 * Math.sin(Math.PI / 10 * k))]), profile = [...dome, [R, 0], [s, 0], [s, -long]], n = profile.length;
  const face = (outline, holes, z, up) => { const { points, triangles } = triangulate(outline, holes), base = put(points, z); for (let i = 0; i < triangles.length; i += 3) { const t = triangles.slice(i, i + 3); if ((area(t.map((j) => points[j])) > 0) !== up) t.reverse(); out.index.push(...t.map((j) => base + j)); } };
  for (let k = 0; k < segments; k++) for (const [r, t] of profile) out.position.push(r * Math.cos(TAU * k / segments), r * Math.sin(TAU * k / segments), t);
  for (let k = 0; k < segments; k++) for (let i = 0; i + 1 < n; i++) { const a = k * n + i, b = ((k + 1) % segments) * n + i; out.index.push(a, a + 1, b + 1, a, b + 1, b); }
  face(circle(0, 0, dome[0][0], segments), [star], high, true); face(star, [], floor, true); face(circle(0, 0, s, segments), [], -long, false);
  const top = put(star, high), low = put(star, floor);
  for (let i = 0; i < m; i++) { const j = (i + 1) % m; out.index.push(top + i, top + j, low + j, top + i, low + j, low + i); }
  return out;
}
export const nut = (flats, high, bore, segments = 24) => lathe([[bore, 0], [hexagon(flats, 0), 0], [hexagon(flats, 0), high], [bore, high]], segments);
