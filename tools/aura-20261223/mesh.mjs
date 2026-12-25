// Plain solids for the aura module: plates with a small broken edge, turned bodies, bent wire, rounded boxes. Millimetres in, millimetres out.
// A mesh is { position, normal, index } (flat arrays, counter-clockwise from outside) and, where a part needs it, { color }.
import { ShapeUtils, Vector2 } from '../../vendor/three/0.185.0/build/three.core.js';

export const empty = () => ({ position: [], normal: [], index: [] });
export const sub = (a, b) => a.map((v, i) => v - b[i]), add = (a, b) => a.map((v, i) => v + b[i]), times = (a, s) => a.map((v) => v * s);
export const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0), length = (a) => Math.hypot(...a), unit = (a) => { const l = length(a) || 1; return a.map((v) => v / l); };
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

export function merge(...meshes) {
  const out = empty(), tinted = meshes.flat().some((m) => m.color);
  if (tinted) out.color = [];
  for (const m of meshes.flat()) {
    const base = out.position.length / 3;
    for (const v of m.position) out.position.push(v);
    for (const v of m.normal) out.normal.push(v);
    for (const v of m.index) out.index.push(v + base);
    if (tinted) for (const v of m.color || new Array(m.position.length).fill(1)) out.color.push(v);
  }
  return out;
}
// The same mesh through an affine map given by where the origin and the three axes go. A mirrored map turns the triangles round.
export function through(mesh, { o = [0, 0, 0], a = [1, 0, 0], b = [0, 1, 0], c = [0, 0, 1] }) {
  const out = { position: new Array(mesh.position.length), normal: new Array(mesh.normal.length), index: mesh.index.slice(), ...(mesh.color ? { color: mesh.color.slice() } : {}) };
  for (let i = 0; i < mesh.position.length; i += 3) for (let k = 0; k < 3; k++) {
    out.position[i + k] = o[k] + mesh.position[i] * a[k] + mesh.position[i + 1] * b[k] + mesh.position[i + 2] * c[k];
    out.normal[i + k] = mesh.normal[i] * a[k] + mesh.normal[i + 1] * b[k] + mesh.normal[i + 2] * c[k];
  }
  if (dot(cross(a, b), c) < 0) for (let i = 0; i < out.index.length; i += 3) [out.index[i + 1], out.index[i + 2]] = [out.index[i + 2], out.index[i + 1]];
  return out;
}
export const moved = (mesh, o) => through(mesh, { o });
// Local axes for a body that stands on an axis: u, v or w is the way it is drawn along (its local c).
const STAND = { u: { a: [0, 1, 0], b: [0, 0, 1], c: [1, 0, 0] }, v: { a: [0, 0, 1], b: [1, 0, 0], c: [0, 1, 0] }, w: { a: [1, 0, 0], b: [0, 1, 0], c: [0, 0, 1] } };
export const along = (axis, o = [0, 0, 0], turn = 0) => {
  const back = axis.startsWith('-'), { a, b, c } = STAND[back ? axis.slice(1) : axis], cos = Math.cos(turn), sin = Math.sin(turn);
  const A = add(times(a, cos), times(b, sin)), B = add(times(a, -sin), times(b, cos));
  return back ? { o, a: A, b: times(B, -1), c: times(c, -1) } : { o, a: A, b: B, c };
};

// ---- outlines ----
export const area = (loop) => loop.reduce((s, [x, y], i) => { const [p, q] = loop[(i + 1) % loop.length]; return s + x * q - p * y; }, 0) / 2;
export const wound = (loop, positive) => (area(loop) > 0) === positive ? loop : loop.slice().reverse();
export function tidy(loop, least = 0.02) { return loop.filter((p, i) => Math.hypot(p[0] - loop.at(i - 1)[0], p[1] - loop.at(i - 1)[1]) > least); }
export function circle(x, y, r, n = Math.max(12, Math.round(8 + 3.2 * Math.sqrt(r) * 1.6))) { return Array.from({ length: n }, (_, i) => [x + r * Math.cos(2 * Math.PI * i / n), y + r * Math.sin(2 * Math.PI * i / n)]); }
export function slot(x, y, wide, long, turn = 0, n = 7) {
  const r = wide / 2, h = long / 2 - r, out = [];
  for (const [side, from] of [[1, -Math.PI / 2], [-1, Math.PI / 2]]) for (let i = 0; i <= n; i++) { const t = from + Math.PI * i / n; out.push([side * h + r * Math.cos(t), r * Math.sin(t)]); }
  const c = Math.cos(turn), s = Math.sin(turn);
  return out.map(([p, q]) => [x + p * c - q * s, y + p * s + q * c]);
}
// Corners given as [x, y, radius]: each one is replaced by an arc of that radius (0 or none keeps it sharp).
export function rounded(points, step = 0.42) {
  const out = [], n = points.length;
  points.forEach(([x, y, r = 0], i) => {
    if (!r) { out.push([x, y]); return; }
    const p = points[(i + n - 1) % n], q = points[(i + 1) % n], d1 = unit([p[0] - x, p[1] - y]), d2 = unit([q[0] - x, q[1] - y]);
    const half = Math.acos(Math.max(-1, Math.min(1, dot(d1, d2)))) / 2, reach = Math.min(r / Math.tan(half), 0.49 * Math.hypot(p[0] - x, p[1] - y), 0.49 * Math.hypot(q[0] - x, q[1] - y)), radius = reach * Math.tan(half);
    const mid = unit(add(d1, d2)), centre = [x + mid[0] * radius / Math.sin(half), y + mid[1] * radius / Math.sin(half)];
    const from = [x + d1[0] * reach, y + d1[1] * reach], sweep = Math.PI - 2 * half, turn = Math.sign(cross([...d1, 0], [...d2, 0])[2]) * -1;
    const count = Math.max(1, Math.round(sweep / step)), start = Math.atan2(from[1] - centre[1], from[0] - centre[0]);
    for (let k = 0; k <= count; k++) { const t = start + turn * sweep * k / count; out.push([centre[0] + radius * Math.cos(t), centre[1] + radius * Math.sin(t)]); }
  });
  return tidy(out, 0.01);
}
export const rectangle = (x0, y0, x1, y1, r = 0) => rounded([[x0, y0, r], [x1, y0, r], [x1, y1, r], [x0, y1, r]]);

// ---- plates ----
// A flat part: its outline and holes in the local a-b plane, from c = 0 to c = depth, with a broken edge of `bevel` at both faces.
// The faces keep the sheet's normal up to that edge and the walls theirs, so the edge catches the light like a real one.
// (`bevels`: one for each face; either may be a function of the corner's place, where only part of an edge is broken)
export function plate(outline, holes = [], depth = 6.35, { bevel = 0.35, crease = 0.5, bevels = [bevel, bevel] } = {}) {
  const loops = [wound(tidy(outline), true), ...holes.map((h) => wound(tidy(h), false))], m = empty(), caps = [[], []], inset = [[], []];
  const push = (x, y, z, nx, ny, nz) => { m.position.push(x, y, z); m.normal.push(nx, ny, nz); return m.position.length / 3 - 1; };
  for (const loop of loops) {
    const n = loop.length, out = loop.map((p, i) => { const q = loop[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[1] - p[1]) / l, (p[0] - q[0]) / l]; });
    const ring = loop.map(([x, y], i) => {
      const e = out[(i + n - 1) % n], f = out[i], k = Math.max(0.35, 1 + dot(e, f)), mitre = [(e[0] + f[0]) / k, (e[1] + f[1]) / k], sharp = Math.acos(Math.min(1, dot(e, f))) > crease, mid = unit(add(e, f));
      const top = [], low = [], before = sharp ? e : mid, after = sharp ? f : mid, cut = bevels.map((b) => (typeof b === 'function' ? b(x, y) : b));
      const cap = [0, 1].map((s) => { const at = [x - mitre[0] * cut[s], y - mitre[1] * cut[s]]; inset[s].push(at); const id = push(at[0], at[1], s ? depth : 0, 0, 0, s ? 1 : -1); caps[s].push(id); return id; });
      for (const w of sharp ? [before, after] : [before]) { low.push(push(x, y, cut[0], w[0], w[1], 0)); top.push(push(x, y, depth - cut[1], w[0], w[1], 0)); }
      return { cap, low, top };
    });
    for (let i = 0; i < n; i++) {
      const p = ring[i], q = ring[(i + 1) % n], pl = p.low.at(-1), pt = p.top.at(-1), ql = q.low[0], qt = q.top[0];
      m.index.push(pl, ql, qt, pl, qt, pt);
      m.index.push(p.cap[0], q.cap[0], ql, p.cap[0], ql, pl, pt, qt, q.cap[1], pt, q.cap[1], p.cap[1]);
    }
  }
  for (const s of [0, 1]) {
    const rings = []; let at = 0; for (const loop of loops) { rings.push(inset[s].slice(at, at + loop.length).map(([x, y]) => new Vector2(x, y))); at += loop.length; }
    for (const [a, b, c] of ShapeUtils.triangulateShape(rings[0], rings.slice(1))) m.index.push(...(s ? [caps[s][a], caps[s][b], caps[s][c]] : [caps[s][a], caps[s][c], caps[s][b]]));
  }
  return m;
}

// A body through several outlines with the same number of corners, one above the other: `rows` are [corners, c], from the lowest up. Its wall is smooth, both ends are flat.
export function lofted(rows) {
  const m = empty(), n = rows[0][0].length, at = rows.map(([loop, z]) => loop.map(([x, y]) => [x, y, z]));
  at.forEach((loop, i) => loop.forEach((p, k) => {
    const round = sub(loop[(k + 1) % n], loop[(k + n - 1) % n]), rise = sub(at[Math.min(at.length - 1, i + 1)][k], at[Math.max(0, i - 1)][k]);
    m.position.push(...p); m.normal.push(...unit(cross(round, rise)));
  }));
  for (let i = 0; i < at.length - 1; i++) for (let k = 0; k < n; k++) { const j = (k + 1) % n, a = i * n, b = a + n; m.index.push(a + k, a + j, b + j, a + k, b + j, b + k); }
  for (const [loop, s] of [[at[0], -1], [at.at(-1), 1]]) {
    const base = m.position.length / 3; for (const p of loop) { m.position.push(...p); m.normal.push(0, 0, s); }
    for (const [a, b, c] of ShapeUtils.triangulateShape(loop.map(([x, y]) => new Vector2(x, y)), [])) m.index.push(...(s > 0 ? [base + a, base + b, base + c] : [base + a, base + c, base + b]));
  }
  return m;
}
// A cast rib in the plane of `a` and `c`: a wedge from x0 to x1, [at x0, at x1] half as wide at its foot and at its crest, and as high. It has no underside.
export function wedge({ x0, x1, foot, crest, high, short = 0 }) {
  const p = [[x0, -foot[0], 0], [x1, -foot[1], 0], [x1, foot[1], 0], [x0, foot[0], 0], [x0, -crest[0], high[0]], [x1 - short, -crest[1], high[1]], [x1 - short, crest[1], high[1]], [x0, crest[0], high[0]]], m = empty();
  for (const f of [[0, 1, 5, 4], [2, 3, 7, 6], [1, 2, 6, 5], [4, 5, 6, 7], [3, 0, 4, 7]]) { const q = f.map((k) => p[k]), n = unit(cross(sub(q[1], q[0]), sub(q[2], q[0]))), b = m.position.length / 3; for (const v of q) { m.position.push(...v); m.normal.push(...n); } m.index.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  return m;
}

// ---- turned bodies ----
// Turned about the local c axis. The profile is [r, z] points, listed so that the metal lies to the left of the way it runs
// (up along the outside, back down along a bore). `loop`: the profile closes on itself. Corners sharper than `crease` stay sharp.
export function turned(profile, segments = 48, { loop = false, crease = 0.5, from = 0, sweep = 2 * Math.PI } = {}) {
  const pts = profile.filter((p, i) => (!loop && i === 0) || Math.hypot(p[0] - profile.at(i - 1)[0], p[1] - profile.at(i - 1)[1]) > 1e-4), m = empty(), whole = sweep > 2 * Math.PI - 1e-6;
  const N = pts.length, edge = (i) => { const p = pts[i], q = pts[(i + 1) % N], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[1] - p[1]) / l, (p[0] - q[0]) / l]; };
  const count = whole ? segments : segments + 1, ring = (r, z, nr, nz) => {
    const start = m.position.length / 3;
    for (let k = 0; k < count; k++) { const t = from + sweep * k / segments, c = Math.cos(t), s = Math.sin(t); m.position.push(r * c, r * s, z); m.normal.push(nr * c, nr * s, nz); }
    return start;
  };
  const rings = pts.map(([r, z], i) => {
    const e = loop || i > 0 ? edge((i + N - 1) % N) : null, f = loop || i < N - 1 ? edge(i) : null;
    if (e && f && Math.acos(Math.max(-1, Math.min(1, dot(e, f)))) < crease) { const k = unit(add(e, f)), id = ring(r, z, ...k); return [id, id]; }
    return [e ? ring(r, z, ...e) : -1, f ? ring(r, z, ...f) : -1];
  });
  for (let i = 0; i < (loop ? N : N - 1); i++) {
    const p = rings[i][1], q = rings[(i + 1) % N][0], rp = pts[i][0], rq = pts[(i + 1) % N][0];
    for (let k = 0; k < segments; k++) {
      const j = whole ? (k + 1) % segments : k + 1;
      if (rp > 1e-6) m.index.push(p + k, p + j, q + j);
      if (rq > 1e-6) m.index.push(p + k, q + j, q + k);
    }
  }
  return m;
}
// A plain round bar from z0 to z1 with broken edges.
export const bar = (r, z0, z1, { chamfer = 0.4, segments = 32 } = {}) => turned([[0, z0], [r - chamfer, z0], [r, z0 + chamfer], [r, z1 - chamfer], [r - chamfer, z1], [0, z1]], segments);
export const tube = (r, bore, z0, z1, { chamfer = 0.4, segments = 40 } = {}) => turned([[bore + chamfer, z0], [r - chamfer, z0], [r, z0 + chamfer], [r, z1 - chamfer], [r - chamfer, z1], [bore + chamfer, z1], [bore, z1 - chamfer], [bore, z0 + chamfer]], segments, { loop: true });

// The outside of a round body of radius `r` from z0 to z1 with one hole of radius `bore` in it, `deep`, at the angle 0 and the height `at`: the wall goes round the hole.
export function boredWall({ r, z0, z1, at, bore, deep, segments = 96, round = 36, chamfer = 0.35 }) {
  const reach = (bore + chamfer) * 1.55 / r, steps = Math.max(1, Math.round((2 * Math.PI - 2 * reach) / (2 * Math.PI / segments))), m = empty(), push = (t, z, away, nrm) => { m.position.push(away * Math.cos(t), away * Math.sin(t), z); m.normal.push(...nrm); return m.position.length / 3 - 1; };
  for (let i = 0; i <= steps; i++) { const t = reach + (2 * Math.PI - 2 * reach) * i / steps, n = [Math.cos(t), Math.sin(t), 0]; push(t, z0, r, n); push(t, z1, r, n); if (i) { const b = 2 * i; m.index.push(b - 2, b, b + 1, b - 2, b + 1, b - 1); } }
  const y0 = z0 - at, y1 = z1 - at, x1 = reach * r, rings = 5, first = m.position.length / 3, corners = [[x1, y0], [x1, y1], [-x1, y1], [-x1, y0]].map(([x, y]) => (Math.atan2(y, x) + 2 * Math.PI) % (2 * Math.PI));
  const turns = [...Array.from({ length: round }, (_, k) => 2 * Math.PI * k / round), ...corners].sort((a, b) => a - b).filter((t, i, list) => !i || t - list[i - 1] > 1e-4), n = turns.length;
  for (let q = 0; q <= rings; q++) for (const t of turns) { const c = Math.cos(t), s = Math.sin(t), far = Math.min(c > 1e-9 ? x1 / c : c < -1e-9 ? -x1 / c : 9e9, s > 1e-9 ? y1 / s : s < -1e-9 ? y0 / s : 9e9), d = (bore + chamfer) + (far - bore - chamfer) * (q / rings) ** 1.4, a = d * c / r; push(a, at + d * s, r, [Math.cos(a), Math.sin(a), 0]); }
  for (let q = 0; q < rings; q++) for (let k = 0; k < n; k++) { const j = (k + 1) % n, a = first + q * n, b = a + n; m.index.push(a + k, b + k, b + j, a + k, b + j, a + j); }
  // the broken edge, the hole's own wall and its floor
  const lip = (d, away, nrm) => { const start = m.position.length / 3; for (const t of turns) { const x = d * Math.cos(t), y = d * Math.sin(t); m.position.push(away ?? Math.sqrt(r * r - x * x), x, at + y); m.normal.push(...nrm(Math.cos(t), Math.sin(t))); } return start; }, slope = (c, s) => unit([1, -c, -s]), wall = (c, s) => [0, -c, -s];
  const strip = (a, b) => { for (let k = 0; k < n; k++) { const j = (k + 1) % n; m.index.push(a + k, b + j, a + j, a + k, b + k, b + j); } };
  const edge = r - chamfer - (bore * bore) / (2 * r); strip(lip(bore, edge, slope), lip(bore + chamfer, null, slope)); strip(lip(bore, r - deep, wall), lip(bore, edge, wall));
  const floor = lip(bore, r - deep, () => [1, 0, 0]); for (let k = 1; k < n - 1; k++) m.index.push(floor, floor + k, floor + k + 1);
  return m;
}

// ---- wire ----
// A round cable through the given points (a smooth curve through them all).
export function cable(points, radius, { segments = 10, per = 6 } = {}) {
  const path = [], n = points.length, at = (i) => points[Math.max(0, Math.min(n - 1, i))];
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < per; k++) {
    const t = k / per, [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    path.push(p1.map((_, c) => 0.5 * (2 * p1[c] + (p2[c] - p0[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t * t + (3 * p1[c] - p0[c] - 3 * p2[c] + p3[c]) * t * t * t)));
  }
  path.push(points[n - 1]);
  const m = empty(); let side = null;
  path.forEach((p, i) => {
    const t = unit(sub(path[Math.min(path.length - 1, i + 1)], path[Math.max(0, i - 1)]));
    side = unit(sub(side || (Math.abs(t[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]), times(t, dot(side || (Math.abs(t[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]), t))));
    const other = cross(t, side);
    for (let k = 0; k < segments; k++) { const a = 2 * Math.PI * k / segments, nrm = add(times(side, Math.cos(a)), times(other, Math.sin(a))); m.position.push(...add(p, times(nrm, radius))); m.normal.push(...nrm); }
    if (i) for (let k = 0; k < segments; k++) { const j = (k + 1) % segments, a = (i - 1) * segments, b = i * segments; m.index.push(a + k, a + j, b + j, a + k, b + j, b + k); }
  });
  for (const [end, s] of [[0, -1], [path.length - 1, 1]]) {
    const t = times(unit(sub(path[end ? end : 1], path[end ? end - 1 : 0])), s), base = m.position.length / 3;
    for (let k = 0; k < segments; k++) { m.position.push(...m.position.slice(3 * (end * segments + k), 3 * (end * segments + k) + 3)); m.normal.push(...t); }
    for (let k = 1; k < segments - 1; k++) m.index.push(...(s > 0 ? [base, base + k, base + k + 1] : [base, base + k + 1, base + k]));
  }
  return m;
}

// ---- screws ----
// Socket head cap screw: seat at c = 0, head toward +c, shank toward -c. The recess is a real hexagon.
export function socketScrew({ thread, head = 1.5 * thread, high = thread, shank = 10, key = 0.8 * thread, washer = 0, thick = 0.12 * head, segments = 24, round = 0.1 * thread }) {
  const parts = [], lift = washer ? thick : 0, hex = Array.from({ length: 6 }, (_, i) => [key / Math.sqrt(3) * Math.cos(Math.PI * i / 3), key / Math.sqrt(3) * Math.sin(Math.PI * i / 3)]), deep = 0.55 * high;
  if (washer) parts.push(tube(washer / 2, thread / 2, 0, thick, { chamfer: 0.12 * thick + 0.05, segments }));
  parts.push(moved(plate(circle(0, 0, head / 2, segments), [hex], high, { bevels: [0.05, round], crease: 0.6 }), [0, 0, lift]));
  parts.push(moved(through(plate(hex, [], 0.2, { bevel: 0.01 }), {}), [0, 0, lift + high - deep]));
  if (shank) parts.push(moved(bar(thread / 2, -shank, 0.1, { chamfer: 0.12 * thread, segments: Math.max(10, Math.round(segments * 0.6)) }), [0, 0, lift]));
  return merge(parts);
}
// Threads drawn as rings (not a helix): ridges of the given pitch from z0 to z1.
export function threaded(r, z0, z1, pitch, segments = 14) {
  const n = Math.max(1, Math.round((z1 - z0) / pitch)), p = (z1 - z0) / n, profile = [[0, z0], [r * 0.82, z0]];
  for (let i = 0; i < n; i++) profile.push([r, z0 + (i + 0.5) * p], [r * 0.86, z0 + (i + 1) * p]);
  profile.push([0, z1]);
  return turned(profile, segments, { crease: 1.4 });
}
export function hexNut(across, high, bore, { washer = 0, thick = 0.8, segments = 40 } = {}) {
  const hex = Array.from({ length: 6 }, (_, i) => [across / Math.sqrt(3) * Math.cos(Math.PI * (i + 0.5) / 3), across / Math.sqrt(3) * Math.sin(Math.PI * (i + 0.5) / 3)]);
  return merge(moved(plate(hex, [circle(0, 0, bore, 24)], high, { bevel: 0.08 * across }), [0, 0, washer ? thick : 0]), washer ? tube(washer / 2, bore, 0, thick, { chamfer: 0.15, segments }) : empty());
}
