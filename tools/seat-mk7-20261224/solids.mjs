// Closed solids from numbers: what the seat's small parts and the two shop kits are made with. Millimetres in, plain arrays out; no
// file access.
//
// A mesh here is { position: [], normal: [], index: [] } and may carry `uv` (a surface's own millimetres), wound outward. `prism` and `stack` give their surfaces by name (top,
// bottom, wall, ...), so that a cut edge can have another finish than a ground face; together the surfaces are one closed solid.
// The only import is the site's own three.js, for its flat-shape triangulation.
import { ShapeUtils, Vector2 } from '../../vendor/three/0.185.0/build/three.core.js';

export const TAU = 2 * Math.PI;
export const add = (a, b) => a.map((x, k) => x + b[k]), scale = (a, s) => a.map((x) => x * s), minus = (a, b) => a.map((x, k) => x - b[k]);
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };
const near = (v) => Math.round(v * 1e5) / 1e5 + 0;

// ---- flat outlines: lists of [u, v], the first point not repeated ----
export const circle = ([u, v], r, steps, phase = 0) => Array.from({ length: steps }, (unused, k) => [u + r * Math.cos(phase + TAU * k / steps), v + r * Math.sin(phase + TAU * k / steps)]);
export const polar = (r, degrees) => [r * Math.cos(degrees * Math.PI / 180), r * Math.sin(degrees * Math.PI / 180)];
export const turned = (ring, degrees) => { const c = Math.cos(degrees * Math.PI / 180), s = Math.sin(degrees * Math.PI / 180); return ring.map(([u, v]) => [u * c - v * s, u * s + v * c]); };
export const moved = (ring, [du, dv]) => ring.map(([u, v]) => [u + du, v + dv]);
export const mirrored = (ring) => ring.map(([u, v]) => [-u, v]).reverse();
export function area(ring) { let sum = 0; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) sum += ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1]; return sum / 2; }
export function inside(ring, u, v) {
  let within = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [au, av] = ring[i], [bu, bv] = ring[j]; if ((av > v) !== (bv > v) && u < (bu - au) * (v - av) / (bv - av) + au) within = !within; }
  return within;
}
// An arc from a to b about c, the way round that `turn` says (+1 anticlockwise), with both its ends. `step`: degrees a facet, at most.
export function arc(c, a, b, turn, step = 6) {
  const r = Math.hypot(a[0] - c[0], a[1] - c[1]), from = Math.atan2(a[1] - c[1], a[0] - c[0]);
  let by = Math.atan2(b[1] - c[1], b[0] - c[0]) - from;
  while (by * turn <= 1e-12) by += turn * TAU;
  while (by * turn > TAU + 1e-12) by -= turn * TAU;
  const n = Math.max(1, Math.ceil(Math.abs(by) / (step * Math.PI / 180) - 1e-6));
  return Array.from({ length: n + 1 }, (unused, k) => (k === 0 ? a : k === n ? b : [c[0] + r * Math.cos(from + by * k / n), c[1] + r * Math.sin(from + by * k / n)]));
}
// A polygon with its corners rounded. corners: [u, v, radius]; a corner without a radius stays sharp.
export function rounded(corners, step = 9) {
  const out = [], n = corners.length;
  corners.forEach(([u, v, r = 0], i) => {
    const a = corners[(i + n - 1) % n], b = corners[(i + 1) % n], da = unit([a[0] - u, a[1] - v]), db = unit([b[0] - u, b[1] - v]);
    const half = Math.acos(Math.max(-1, Math.min(1, da[0] * db[0] + da[1] * db[1]))) / 2;
    if (!(r > 0) || half > Math.PI / 2 - 1e-6) { out.push([u, v]); return; }
    const back = r / Math.tan(half), mid = unit([da[0] + db[0], da[1] + db[1]]), c = [u + mid[0] * r / Math.sin(half), v + mid[1] * r / Math.sin(half)];
    const p = [u + da[0] * back, v + da[1] * back], q = [u + db[0] * back, v + db[1] * back], turn = Math.sign((p[0] - c[0]) * (q[1] - c[1]) - (p[1] - c[1]) * (q[0] - c[0]));
    out.push(...arc(c, p, q, turn, step));
  });
  return clean(out);
}
export const rectangle = (u0, v0, u1, v1, r = 0, step = 15) => rounded([[u0, v0, r], [u1, v0, r], [u1, v1, r], [u0, v1, r]], step);
// Anticlockwise, without points on top of each other.
export function clean(ring, least = 1e-4) {
  const out = ring.filter((p, i) => { const q = ring[(i + 1) % ring.length]; return Math.hypot(q[0] - p[0], q[1] - p[1]) > least; });
  return area(out) < 0 ? out.reverse() : out;
}
// Each point moved so that both its sides move by d (inward for d > 0 on an anticlockwise ring).
export function inset(ring, d) {
  return ring.map((p, i) => {
    const a = ring[(i + ring.length - 1) % ring.length], b = ring[(i + 1) % ring.length], e = unit([p[0] - a[0], p[1] - a[1]]), f = unit([b[0] - p[0], b[1] - p[1]]);
    const m = [-(e[1] + f[1]), e[0] + f[0]], k = Math.max(0.5, m[0] * m[0] + m[1] * m[1]);
    return [p[0] + 2 * d * m[0] / k, p[1] + 2 * d * m[1] / k];
  });
}

// ---- triangles over given rings, using every one of their points (so that a wall and a face share all of them) ----
export function triangulate(outer, holes = []) {
  const points = [outer, ...holes].flat(), triangles = ShapeUtils.triangulateShape(outer.map(([u, v]) => new Vector2(u, v)), holes.map((h) => h.map(([u, v]) => new Vector2(u, v)))).map((t) => [...t]);
  const next = new Map(); let at = 0;
  for (const ring of [outer, ...holes]) { ring.forEach((unused, k) => next.set(at + k, at + (k + 1) % ring.length)); at += ring.length; }
  for (const t of triangles) { const [a, b, c] = t.map((i) => points[i]); if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0) t.reverse(); }
  // (a point in the middle of a straight side is dropped by the triangulation: put back, the side's triangle cut there)
  const edges = new Set(triangles.flatMap(([a, b, c]) => [`${a},${b}`, `${b},${c}`, `${c},${a}`])), has = (a, b) => edges.has(`${a},${b}`);
  const wanted = []; at = 0;
  for (const [k, ring] of [outer, ...holes].entries()) { const way = (area(ring) > 0) === (k === 0); ring.forEach((unused, i) => { const a = at + i, b = at + (i + 1) % ring.length; wanted.push(way ? [a, b] : [b, a]); }); at += ring.length; }
  const missing = wanted.filter(([a, b]) => !has(a, b));
  if (missing.length) {
    const follow = new Map(missing);
    for (const [a] of missing) {
      if (missing.some(([, b]) => b === a)) continue;
      const chain = [a]; while (follow.has(chain.at(-1)) && chain.length <= missing.length) chain.push(follow.get(chain.at(-1)));
      const i = triangles.findIndex((t) => [0, 1, 2].some((k) => t[k] === a && t[(k + 1) % 3] === chain.at(-1)));
      if (i < 0) throw new Error('A flat shape could not be triangulated.');
      const c = triangles[i].find((p) => p !== a && p !== chain.at(-1));
      triangles.splice(i, 1, ...chain.slice(1).map((p, k) => [chain[k], p, c]));
    }
  }
  return { points, triangles };
}

// ---- collecting ----
export const empty = () => ({ position: [], normal: [], index: [], seen: new Map() });
export function vertex(mesh, p, n) {
  const key = `${near(p[0])},${near(p[1])},${near(p[2])},${near(n[0])},${near(n[1])},${near(n[2])}`;
  let at = mesh.seen.get(key);
  if (at === undefined) { at = mesh.position.length / 3; mesh.seen.set(key, at); mesh.position.push(...p); mesh.normal.push(...n); }
  return at;
}
export function triangle(mesh, a, b, c) { if (a !== b && b !== c && c !== a) mesh.index.push(a, b, c); }
export const done = ({ position, normal, index }) => ({ position, normal, index });
export function join(...meshes) {
  const out = { position: [], normal: [], index: [] }, all = meshes.flat();
  if (all.some((mesh) => mesh.uv)) { out.uv = []; for (const mesh of all) for (let i = 0; i < mesh.position.length / 3; i++) out.uv.push(mesh.uv ? mesh.uv[2 * i] : 0, mesh.uv ? mesh.uv[2 * i + 1] : 0); }
  for (const mesh of all) { const base = out.position.length / 3; for (const v of mesh.position) out.position.push(v); for (const v of mesh.normal) out.normal.push(v); for (const i of mesh.index) out.index.push(base + i); }
  return out;
}
// A mesh put somewhere: axes X, Y, Z (right-handed, of length 1) and an origin; `by` a size.
export function put(mesh, { origin = [0, 0, 0], x = [1, 0, 0], y = [0, 1, 0], z = [0, 0, 1], by = 1 } = {}) {
  const position = [], normal = [];
  for (let i = 0; i < mesh.position.length; i += 3) for (let k = 0; k < 3; k++) {
    const [a, b, c] = [mesh.position[i], mesh.position[i + 1], mesh.position[i + 2]], [l, m, n] = [mesh.normal[i], mesh.normal[i + 1], mesh.normal[i + 2]];
    position.push(origin[k] + by * (x[k] * a + y[k] * b + z[k] * c)); normal.push(x[k] * l + y[k] * m + z[k] * n);
  }
  return { position, normal, index: [...mesh.index], ...(mesh.uv ? { uv: [...mesh.uv] } : {}) };
}
export function spun(mesh, axis, degrees, about = [0, 0, 0]) { // turned about an axis through a point
  const a = unit(axis), c = Math.cos(degrees * Math.PI / 180), s = Math.sin(degrees * Math.PI / 180), turn = (v) => { const k = cross(a, v), d = dot(a, v) * (1 - c); return [0, 1, 2].map((i) => v[i] * c + k[i] * s + a[i] * d); };
  const [x, y, z] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map(turn);
  return put(mesh, { origin: minus(about, turn(about)), x, y, z });
}
export const shifted = (mesh, by) => put(mesh, { origin: by });

// The same shape with its normals made anew from its own triangles: neighbours are shaded together where they meet at less than `crease` degrees.
export function creased({ position, index, uv }, crease = 30) {
  const at = new Map(), id = [], faces = [], round = new Map(), limit = Math.cos(crease * Math.PI / 180), corner = (i) => [position[3 * i], position[3 * i + 1], position[3 * i + 2]];
  for (let i = 0; i < position.length / 3; i++) { const k = corner(i).map((v) => Math.round(v * 1e4)).join(); if (!at.has(k)) at.set(k, at.size); id.push(at.get(k)); }
  for (let t = 0; t < index.length; t += 3) { const [a, b, c] = [0, 1, 2].map((k) => corner(index[t + k])), n = cross(minus(b, a), minus(c, a)), size = Math.hypot(...n); faces.push({ n, own: scale(n, 1 / (size || 1)), size }); for (let k = 0; k < 3; k++) { const v = id[index[t + k]]; if (!round.has(v)) round.set(v, []); round.get(v).push(faces.length - 1); } }
  const out = { position: [], normal: [], index: [], ...(uv ? { uv: [] } : {}) }, seen = new Map();
  for (let t = 0; t < index.length; t += 3) for (let k = 0; k < 3; k++) {
    const i = index[t + k], me = faces[t / 3]; let sum = [0, 0, 0]; for (const f of round.get(id[i])) if (dot(faces[f].own, me.own) > limit) sum = add(sum, faces[f].n);
    const n = me.size > 1e-12 ? unit(sum) : [0, 0, 1], key = `${i},${n.map((v) => Math.round(v * 1e4)).join()}`; let v = seen.get(key);
    if (v === undefined) { v = out.position.length / 3; seen.set(key, v); out.position.push(...corner(i)); out.normal.push(...n); if (uv) out.uv.push(uv[2 * i], uv[2 * i + 1]); }
    out.index.push(v);
  }
  return out;
}

// ---- walls ----
// A loop's outward normals either side of each point: the sides' own at a corner sharper than `crease` degrees, their mean elsewhere.
function wallNormals(loop, crease) {
  const side = loop.map((p, i) => { const q = loop[(i + 1) % loop.length], d = unit([q[0] - p[0], q[1] - p[1]]); return [d[1], -d[0]]; }), limit = Math.cos(crease * Math.PI / 180);
  return loop.map((unused, i) => { const a = side[(i + loop.length - 1) % loop.length], b = side[i]; if (a[0] * b[0] + a[1] * b[1] < limit) return [a, b]; const m = unit([a[0] + b[0], a[1] + b[1]]); return [m, m]; });
}
// Material on the left of the loop as it runs. low and high: each a height, or a height a point.
function wall(mesh, loop, low, high, { crease = 28, tilt = null } = {}) {
  const normals = wallNormals(loop, crease), at = (h, i) => (Array.isArray(h) ? h[i] : h), n3 = (n) => (tilt ? unit([n[0], n[1], tilt]) : [n[0], n[1], 0]);
  loop.forEach((p, i) => {
    const j = (i + 1) % loop.length, q = loop[j], n = n3(normals[i][1]), m = n3(normals[j][0]);
    const a = vertex(mesh, [...p, at(low, i)], n), b = vertex(mesh, [...q, at(low, j)], m), c = vertex(mesh, [...q, at(high, j)], m), d = vertex(mesh, [...p, at(high, i)], n);
    triangle(mesh, a, b, c); triangle(mesh, a, c, d);
  });
}
// The rounded edge between a wall and a flat face: its shading runs from the one's to the other's.
function edge(mesh, loop, from, inner, to, up, crease = 28) {
  const normals = wallNormals(loop, crease), flat = [0, 0, up];
  loop.forEach((p, i) => {
    const j = (i + 1) % loop.length, a = vertex(mesh, [...p, from], [...normals[i][1], 0]), b = vertex(mesh, [...loop[j], from], [...normals[j][0], 0]), c = vertex(mesh, [...inner[j], to], flat), d = vertex(mesh, [...inner[i], to], flat);
    if (up > 0) { triangle(mesh, a, b, c); triangle(mesh, a, c, d); } else { triangle(mesh, a, c, b); triangle(mesh, a, d, c); }
  });
}
function flat(mesh, outer, holes, w, up) {
  const { points, triangles } = triangulate(outer, holes), ids = points.map((p) => vertex(mesh, [...p, w], [0, 0, up]));
  for (const [a, b, c] of triangles) if (up > 0) triangle(mesh, ids[a], ids[b], ids[c]); else triangle(mesh, ids[a], ids[c], ids[b]);
}

// One plate: an outline with openings, from w0 to w1, every edge broken by `soften` (a length, or [below, above]).
// Gives { top, bottom, wall, holes }: the openings named in `cut` (a test on the opening's number) go to `holes`, the rest to `wall`.
export function prism(outer, holes, w0, w1, { soften = 0, crease = 28, own = () => false } = {}) {
  const [below, above] = Array.isArray(soften) ? soften : [soften, soften], out = { top: empty(), bottom: empty(), wall: empty(), holes: empty() };
  const loops = [clean(outer), ...holes.map((h) => clean(h).reverse())];
  const inner = (d) => loops.map((loop) => (d ? inset(loop, d) : loop)), high = inner(above), low = inner(below);
  loops.forEach((loop, k) => {
    const mesh = k && own(k - 1) ? out.holes : out.wall;
    wall(mesh, loop, w0 + below, w1 - above, { crease });
    if (above) edge(mesh, loop, w1 - above, high[k], w1, 1, crease);
    if (below) edge(mesh, loop, w0 + below, low[k], w0, -1, crease);
  });
  flat(out.top, high[0], high.slice(1), w1, 1); flat(out.bottom, low[0], low.slice(1), w0, -1);
  return Object.fromEntries(Object.entries(out).map(([k, m]) => [k, done(m)]));
}
export const solid = (parts) => join(Object.values(parts).filter((m) => m.index.length));

// ---- a stack of flat layers, each its own shape: a milled body ----
// rings: every outline any layer uses. layers: from below, { from, to, has(u, v) }: whether the layer is solid there (put together
// from `inside` tests on the rings). The layers' shapes may cross, share sides or lie in one another. A flat face's rim whose sides
// are all outer edges is rounded by `soften`.
export function stack({ rings, layers, soften = 0, crease = 28 }) {
  const key = (p) => `${near(p[0])},${near(p[1])}`, points = new Map(), id = (p) => { const k = key(p); if (!points.has(k)) points.set(k, { at: [near(p[0]), near(p[1])], id: points.size }); return points.get(k); };
  const raw = rings.flatMap((ring) => ring.map((p, i) => [p, ring[(i + 1) % ring.length]]));
  // every side cut where another meets it
  const pieces = new Map();
  for (const [p, q] of raw) {
    const d = [q[0] - p[0], q[1] - p[1]], cuts = [0, 1], long = Math.hypot(...d);
    for (const [a, b] of raw) {
      if (Math.min(a[0], b[0]) > Math.max(p[0], q[0]) + 1e-4 || Math.max(a[0], b[0]) < Math.min(p[0], q[0]) - 1e-4 || Math.min(a[1], b[1]) > Math.max(p[1], q[1]) + 1e-4 || Math.max(a[1], b[1]) < Math.min(p[1], q[1]) - 1e-4) continue;
      const e = [b[0] - a[0], b[1] - a[1]], k = d[0] * e[1] - d[1] * e[0], other = Math.hypot(...e);
      for (const c of [a, b]) { const t = ((c[0] - p[0]) * d[0] + (c[1] - p[1]) * d[1]) / (long * long), off = Math.abs((c[0] - p[0]) * d[1] - (c[1] - p[1]) * d[0]) / long; if (off < 2e-5 && t > 0 && t < 1) cuts.push(t); }
      if (Math.abs(k) < 1e-9 * long * other) continue;
      const t = ((a[0] - p[0]) * e[1] - (a[1] - p[1]) * e[0]) / k, s = ((a[0] - p[0]) * d[1] - (a[1] - p[1]) * d[0]) / k;
      if (t > 1e-7 && t < 1 - 1e-7 && s > -1e-7 && s < 1 + 1e-7) cuts.push(t);
    }
    cuts.sort((a, b) => a - b);
    let last = id(p);
    for (const t of cuts.slice(1)) { const now = id(t === 1 ? q : [p[0] + d[0] * t, p[1] + d[1] * t]); if (now.id === last.id) continue; pieces.set(last.id < now.id ? `${last.id},${now.id}` : `${now.id},${last.id}`, last.id < now.id ? [last, now] : [now, last]); last = now; }
  }
  const sides = [...pieces.values()].map(([a, b]) => {
    const d = unit([b.at[0] - a.at[0], b.at[1] - a.at[1]]), m = [(a.at[0] + b.at[0]) / 2, (a.at[1] + b.at[1]) / 2], step = 2e-3;
    return { a, b, left: layers.map((l) => !!l.has(m[0] - d[1] * step, m[1] + d[0] * step)), right: layers.map((l) => !!l.has(m[0] + d[1] * step, m[1] - d[0] * step)) };
  });
  // the boundary of a region as loops with the region on their left; at a point where several meet, the sharpest left turn
  const loopsOf = (left, right) => {
    const out = new Map(), all = [];
    for (const s of sides) { const l = left(s), r = right(s); if (l === r) continue; const step = l ? { from: s.a, to: s.b, side: s } : { from: s.b, to: s.a, side: s }; if (!out.has(step.from.id)) out.set(step.from.id, []); out.get(step.from.id).push(step); all.push(step); }
    const used = new Set(), loops = [];
    for (const first of all) {
      if (used.has(first)) continue;
      const loop = []; let step = first;
      while (!used.has(step)) {
        used.add(step); loop.push(step);
        const next = (out.get(step.to.id) || []).filter((s) => !used.has(s) || s === first), way = [step.to.at[0] - step.from.at[0], step.to.at[1] - step.from.at[1]];
        if (!next.length) throw new Error('A layer has an open outline.');
        const turn = (s) => { const v = [s.to.at[0] - s.from.at[0], s.to.at[1] - s.from.at[1]]; return Math.atan2(way[0] * v[1] - way[1] * v[0], way[0] * v[0] + way[1] * v[1]); };
        step = next.reduce((a, b) => (turn(b) > turn(a) ? b : a));
      }
      loops.push(loop);
    }
    return loops;
  };
  const mesh = empty(), faces = [], trims = layers.map(() => ({ low: new Set(), high: new Set() }));
  for (let i = 0; i <= layers.length; i++) { // the flat faces at the height between layer i-1 and layer i
    const w = i < layers.length ? layers[i].from : layers[i - 1].to, in_ = (list, k) => k >= 0 && k < layers.length && list[k];
    for (const up of [1, -1]) {
      const own = up > 0 ? i - 1 : i, other = up > 0 ? i : i - 1, has = (list) => in_(list, own) && !in_(list, other);
      const loops = loopsOf((s) => has(s.left), (s) => has(s.right)).map((loop) => {
        const ring = loop.map((s) => s.from.at), outerEdge = loop.every((s) => !in_(has(s.side.left) ? s.side.right : s.side.left, own) && !in_(has(s.side.left) ? s.side.right : s.side.left, other));
        if (soften && outerEdge) { for (const s of loop) trims[own][up > 0 ? 'high' : 'low'].add(s.side); return { ring: inset(ring, soften), rim: ring }; }
        return { ring, rim: null };
      });
      for (const l of loops) if (l.rim) edge(mesh, l.rim, w - up * soften, l.ring, w, up, crease);
      const outers = loops.filter((l) => area(l.ring) > 0), inners = loops.filter((l) => area(l.ring) < 0);
      for (const o of outers) faces.push([o.ring, inners.filter((h) => { const host = outers.filter((c) => inside(c.ring, ...mid(h.ring))).sort((a, b) => area(a.ring) - area(b.ring))[0]; return host === o; }).map((h) => h.ring), w, up]);
    }
  }
  for (const face of faces) flat(mesh, ...face);
  layers.forEach((layer, k) => {
    for (const loop of loopsOf((s) => s.left[k], (s) => s.right[k])) {
      const ring = loop.map((s) => s.from.at), normals = wallNormals(ring, crease);
      loop.forEach((s, i) => {
        const j = (i + 1) % ring.length, lo = layer.from + (trims[k].low.has(s.side) ? soften : 0), hi = layer.to - (trims[k].high.has(s.side) ? soften : 0), p = ring[i], q = ring[j], n = [...normals[i][1], 0], m = [...normals[j][0], 0];
        const a = vertex(mesh, [...p, lo], n), b = vertex(mesh, [...q, lo], m), c = vertex(mesh, [...q, hi], m), d = vertex(mesh, [...p, hi], n);
        triangle(mesh, a, b, c); triangle(mesh, a, c, d);
      });
    }
  });
  return done(mesh);
}
// a point just inside a ring's own boundary, on the region's side of a hole (its first side's middle, moved out of the hole)
function mid(ring) { const [p, q] = ring, d = unit([q[0] - p[0], q[1] - p[1]]); return [(p[0] + q[0]) / 2 - d[1] * 1e-3, (p[1] + q[1]) / 2 + d[0] * 1e-3]; }

// ---- round things ----
// A closed loop of [r, w] swept round the w axis; r may be a function of the angle (a hexagon). Neighbouring bands are shaded
// together where they meet at less than `crease` degrees.
export function lathe(loop, segments, { crease = 20, phase = 0 } = {}) {
  const mesh = empty(), n = loop.length, at = (r, a) => (typeof r === 'function' ? r(a) : r), angles = Array.from({ length: segments }, (unused, k) => phase + TAU * k / segments);
  const sum = loop.reduce((s, p, i) => { const q = loop[(i + 1) % n]; return s + at(p[0], angles[0]) * q[1] - at(q[0], angles[0]) * p[1]; }, 0), way = Math.sign(sum), limit = Math.cos(crease * Math.PI / 180);
  const band = loop.map((p, i) => { const q = loop[(i + 1) % n], d = [at(q[0], angles[0]) - at(p[0], angles[0]), q[1] - p[1]], l = Math.hypot(...d) || 1; return [way * d[1] / l, -way * d[0] / l]; });
  const flatSided = (i) => typeof loop[i][0] === 'function' && typeof loop[(i + 1) % n][0] === 'function';
  const joinAt = (i) => { const a = (i + n - 1) % n, b = i; if (flatSided(a) || flatSided(b)) return null; const c = band[a][0] * band[b][0] + band[a][1] * band[b][1]; return c > limit ? unit([band[a][0] + band[b][0], band[a][1] + band[b][1]]) : null; };
  const shared = loop.map((unused, i) => joinAt(i));
  loop.forEach((p, i) => {
    const e = (i + 1) % n, q = loop[e], np = shared[i] || band[i], nq = shared[e] || band[i];
    for (let k = 0; k < segments; k++) {
      const a = angles[k], b = angles[(k + 1) % segments], P = at(p[0], a), P2 = at(p[0], b), Q = at(q[0], a), Q2 = at(q[0], b);
      if (P < 1e-9 && Q < 1e-9) continue;
      const dir = (n2, t) => [n2[0] * Math.cos(t), n2[0] * Math.sin(t), n2[1]], point = (r, t, w) => [r * Math.cos(t), r * Math.sin(t), w];
      let na = dir(np, a), nb = dir(np, b), ma = dir(nq, a), mb = dir(nq, b);
      if (flatSided(i)) { // (each flat of a hexagon has one normal, however many pieces it is cut into)
        const x = P2 * Math.cos(b) - P * Math.cos(a), y = P2 * Math.sin(b) - P * Math.sin(a), l = Math.hypot(x, y), up = way * Math.sign(q[1] - p[1]) / l; na = nb = ma = mb = [y * up, -x * up, 0];
      }
      const A = vertex(mesh, point(P, a, p[1]), P < 1e-9 ? [0, 0, Math.sign(np[1])] : na), B = vertex(mesh, point(P2, b, p[1]), P < 1e-9 ? [0, 0, Math.sign(np[1])] : nb), C = vertex(mesh, point(Q2, b, q[1]), Q < 1e-9 ? [0, 0, Math.sign(nq[1])] : mb), D = vertex(mesh, point(Q, a, q[1]), Q < 1e-9 ? [0, 0, Math.sign(nq[1])] : ma);
      if (way > 0) { if (P >= 1e-9) triangle(mesh, A, B, C); if (Q >= 1e-9) triangle(mesh, A, C, D); } else { if (P >= 1e-9) triangle(mesh, A, C, B); if (Q >= 1e-9) triangle(mesh, A, D, C); }
    }
  });
  return done(mesh);
}
export const hexagon = (flats, phase = 0) => (a) => flats / 2 / Math.cos((((a - phase) % (Math.PI / 3)) + Math.PI / 3) % (Math.PI / 3) - Math.PI / 6);
// A round bar of varying radius: rows [r, w] from one end to the other, both ends closed.
export const spindle = (rows, segments, options) => lathe([[0, rows[0][1]], ...rows, [0, rows.at(-1)[1]]], segments, options);
// An edge with its corner taken off in `steps`: points for a lathe loop, from [r - e, w] to [r, w - s * e].
export const roundOff = (r, w, e, s, steps = 3) => Array.from({ length: steps + 1 }, (unused, k) => { const t = Math.PI / 2 * k / steps; return [r - e + e * Math.sin(t), w - s * e * (1 - Math.cos(t))]; });

// A box with every edge rounded by r.
export function box([u0, v0, w0], [u1, v1, w1], r = 1, steps = 3) {
  const low = [u0, v0, w0], high = [u1, v1, w1], mesh = empty(); r = Math.min(r, ...low.map((v, k) => (high[k] - v) / 2.001));
  for (let axis = 0; axis < 3; axis++) for (const side of [-1, 1]) {
    const u = (axis + 1) % 3, v = (axis + 2) % 3, rows = (c) => [...Array.from({ length: steps }, (unused, i) => [low[c] + r, -Math.PI / 4 * (steps - i) / steps]), [low[c] + r, 0], [high[c] - r, 0], ...Array.from({ length: steps }, (unused, i) => [high[c] - r, Math.PI / 4 * (i + 1) / steps])];
    const U = rows(u), V = rows(v), ids = U.map(([pu, au]) => V.map(([pv, av]) => {
      const n = [0, 0, 0]; n[axis] = side; n[u] = Math.tan(au); n[v] = Math.tan(av);
      const d = unit(n), p = [0, 0, 0]; p[axis] = (side > 0 ? high[axis] - r : low[axis] + r) + d[axis] * r; p[u] = pu + d[u] * r; p[v] = pv + d[v] * r;
      return vertex(mesh, p, d);
    }));
    for (let i = 0; i + 1 < U.length; i++) for (let j = 0; j + 1 < V.length; j++) {
      const [a, b, c, d] = [ids[i][j], ids[i + 1][j], ids[i + 1][j + 1], ids[i][j + 1]];
      if (side > 0) { triangle(mesh, a, b, c); triangle(mesh, a, c, d); } else { triangle(mesh, a, c, b); triangle(mesh, a, d, c); }
    }
  }
  return done(mesh);
}
// A round bar along a path of points (a cable, a handle): closed ends; radius a number or one a point.
export function tube(path, radius, sides = 12, { closed = false } = {}) {
  const mesh = empty(), n = path.length, r = (i) => (Array.isArray(radius) ? radius[i] : radius), way = path.map((p, i) => unit(minus(path[closed ? (i + 1) % n : Math.min(n - 1, i + 1)], path[closed ? (i + n - 1) % n : Math.max(0, i - 1)])));
  let x = unit(cross(Math.abs(way[0][2]) < 0.9 ? [0, 0, 1] : [1, 0, 0], way[0]));
  const frames = way.map((z) => { x = unit(minus(x, scale(z, dot(x, z)))); return [x, cross(z, x)]; });
  let twist = 0; if (closed) { const z = way[0], back = unit(minus(x, scale(z, dot(x, z)))); twist = Math.atan2(dot(back, frames[0][1]), dot(back, frames[0][0])); }
  const ring = path.map((p, i) => Array.from({ length: sides }, (unused, k) => { const a = TAU * k / sides - (closed ? twist * i / n : 0), d = add(scale(frames[i][0], Math.cos(a)), scale(frames[i][1], Math.sin(a))); return vertex(mesh, add(p, scale(d, r(i))), d); }));
  for (let i = 0; i + (closed ? 0 : 1) < n; i++) for (let k = 0; k < sides; k++) { const j = (i + 1) % n, l = (k + 1) % sides; triangle(mesh, ring[i][k], ring[i][l], ring[j][l]); triangle(mesh, ring[i][k], ring[j][l], ring[j][k]); }
  if (!closed) for (const [i, s] of [[0, -1], [n - 1, 1]]) {
    const normal = scale(way[i], s), centre = vertex(mesh, path[i], normal), rim = Array.from({ length: sides }, (unused, k) => { const a = TAU * k / sides, d = add(scale(frames[i][0], Math.cos(a)), scale(frames[i][1], Math.sin(a))); return vertex(mesh, add(path[i], scale(d, r(i))), normal); });
    for (let k = 0; k < sides; k++) { const l = (k + 1) % sides; if (s > 0) triangle(mesh, centre, rim[k], rim[l]); else triangle(mesh, centre, rim[l], rim[k]); }
  }
  return done(mesh);
}
export const torus = (R, r, around, sides) => tube(Array.from({ length: around }, (unused, k) => [R * Math.cos(TAU * k / around), R * Math.sin(TAU * k / around), 0]), r, sides, { closed: true });

// ---- how a mesh is: open or wrongly turned sides after joining its corners by place, its volume, its box ----
export function report({ position, index }, weld = 1e3) {
  const key = new Map(), id = [], edges = new Map(), low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity]; let volume = 0;
  for (let i = 0; i < position.length; i += 3) { const p = [position[i], position[i + 1], position[i + 2]], k = p.map((v) => Math.round(v * weld)).join(); if (!key.has(k)) key.set(k, key.size); id.push(key.get(k)); p.forEach((v, c) => { low[c] = Math.min(low[c], v); high[c] = Math.max(high[c], v); }); }
  for (let i = 0; i < index.length; i += 3) {
    const t = [index[i], index[i + 1], index[i + 2]], p = t.map((v) => [position[3 * v], position[3 * v + 1], position[3 * v + 2]]); volume += dot(p[0], cross(p[1], p[2])) / 6;
    for (let k = 0; k < 3; k++) { const a = id[t[k]], b = id[t[(k + 1) % 3]]; if (a !== b) { const e = a < b ? `${a},${b}` : `${b},${a}`; edges.set(e, (edges.get(e) || 0) + (a < b ? 1 : -1)); } }
  }
  return { openSides: [...edges.values()].filter(Boolean).length, volume, low, high, triangles: index.length / 3, vertices: position.length / 3 };
}
