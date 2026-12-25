// The small solid modeller the jacket parts are made with. No file access, no dependency but the site's own three.js (for its
// polygon triangulation). Lengths are millimetres in the CAD's axes: X to the right, Y up, Z out of the board towards the front.
//
// A Part collects closed pieces. Every piece is a closed solid on its own; pieces of one part may touch or overlap, which stays
// inside the material and is never seen. Each piece's faces go to a material slot by name.
import { ShapeUtils, Vector2 } from '../../vendor/three/0.185.0/build/three.module.js';

export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const length = (a) => Math.hypot(a[0], a[1], a[2]), unit = (a) => { const l = length(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const TAU = Math.PI * 2;

// A frame places a drawing plane (u, v) and its height h in space. w = u x v always, so nothing is ever mirrored by accident.
export const frame = (origin, u, v) => ({ o: origin, u: unit(u), v: unit(v), w: unit(cross(unit(u), unit(v))) });
export const at = (F, a, b, h) => [0, 1, 2].map((i) => F.o[i] + a * F.u[i] + b * F.v[i] + h * F.w[i]);
const along = (F, a, b, h) => [0, 1, 2].map((i) => a * F.u[i] + b * F.v[i] + h * F.w[i]);
// Plates lying flat (h = Y), standing against the board (h = Z), and facing right (h = X).
export const FLAT = { o: [0, 0, 0], u: [0, 0, 1], v: [1, 0, 0], w: [0, 1, 0] };   // (a, b) = (Z, X)
export const FRONT = { o: [0, 0, 0], u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1] };  // (a, b) = (X, Y)
export const SIDE = { o: [0, 0, 0], u: [0, 1, 0], v: [0, 0, 1], w: [1, 0, 0] };   // (a, b) = (Y, Z)

// ---- outlines ----
export const area = (p) => p.reduce((s, [x, y], i) => { const [a, b] = p[(i + 1) % p.length]; return s + x * b - a * y; }, 0) / 2;
export const ccw = (p) => (area(p) < 0 ? [...p].reverse() : p), cw = (p) => (area(p) > 0 ? [...p].reverse() : p);
export const circle = (x, y, r, n = 24, from = 0) => Array.from({ length: n }, (unused, i) => { const t = from + i / n * TAU; return [x + r * Math.cos(t), y + r * Math.sin(t)]; });
export const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
export function rounded(x0, y0, x1, y1, r, n = 5) {
  const out = [], corner = (cx, cy, a) => { for (let i = 0; i <= n; i++) { const t = a + i / n * Math.PI / 2; out.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]); } };
  corner(x1 - r, y0 + r, -Math.PI / 2); corner(x1 - r, y1 - r, 0); corner(x0 + r, y1 - r, Math.PI / 2); corner(x0 + r, y0 + r, Math.PI);
  return out;
}
// Moves every side of an outline towards its material by c (outlines run counter-clockwise, holes clockwise).
export function inset(p, c) {
  const n = p.length, side = p.map((a, i) => { const b = p[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; });
  return p.map((a, i) => { const m = side[(i + n - 1) % n], k = side[i], d = 1 + m[0] * k[0] + m[1] * k[1]; return [a[0] - c * (m[0] + k[0]) / d, a[1] - c * (m[1] + k[1]) / d]; });
}

export class Part {
  constructor() { this.slots = new Map(); }
  // points, normals: arrays of triples; faces: index triples, counter-clockwise from outside; uv optional.
  push(slot, points, normals, faces, uv) {
    if (!this.slots.has(slot)) this.slots.set(slot, { position: [], normal: [], index: [], uv: [] });
    const s = this.slots.get(slot), base = s.position.length / 3;
    for (let i = 0; i < points.length; i++) { s.position.push(...points[i]); s.normal.push(...normals[i]); if (uv) s.uv.push(...uv[i]); }
    for (const [a, b, c] of faces) s.index.push(base + a, base + b, base + c);
    return this;
  }
  cap(slot, F, outline, holes, h, up) {
    const flat = [outline, ...holes].flat(), V = (p) => new Vector2(p[0], p[1]);
    const faces = ShapeUtils.triangulateShape(outline.map(V), holes.map((q) => q.map(V))).map(([a, b, c]) => {
      const [p, q, r] = [flat[a], flat[b], flat[c]], left = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]) > 0;
      return left === up ? [a, b, c] : [a, c, b];
    });
    return this.push(slot, flat.map(([a, b]) => at(F, a, b, h)), flat.map(() => (up ? F.w : mul(F.w, -1))), faces);
  }
  // The side between outline p at height h0 and the matching outline q at h1; round where neighbouring sides meet under `crease` degrees.
  skirt(slot, F, p, h0, q, h1, crease = 32) {
    const n = p.length, N = p.map((a, i) => {
      const j = (i + 1) % n, e = sub(at(F, ...p[j], h0), at(F, ...a, h0)), long = length(e) > 1e-9 ? e : sub(at(F, ...q[j], h1), at(F, ...q[i], h1));
      return unit(cross(long, sub(at(F, ...q[i], h1), at(F, ...a, h0))));
    });
    const limit = Math.cos(crease * Math.PI / 180), soft = (m, k) => (dot(m, k) > limit ? unit(add(m, k)) : k);
    const P = [], Q = [], T = [];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, start = soft(N[(i + n - 1) % n], N[i]), end = soft(N[j], N[i]), b = P.length;
      P.push(at(F, ...p[i], h0), at(F, ...p[j], h0), at(F, ...q[j], h1), at(F, ...q[i], h1)); Q.push(start, end, end, start); T.push([b, b + 1, b + 2], [b, b + 2, b + 3]);
    }
    return this.push(slot, P, Q, T);
  }
  // A plate: outline and holes raised from h0 to h1. faces: { top, bottom, side, hole } slots (or one name for all);
  // breakTop / breakBottom: a small 45 degree edge break round the outline; holeBreak: the same round the holes at the top.
  // `hole` may be a list, one slot for each hole. layers: the outline's side in bands of equal height, one slot each, from h0 up.
  plate(faces, F, outline, holes, h0, h1, { breakTop = 0, breakBottom = 0, holeBreak = 0, crease, layers } = {}) {
    const s = typeof faces === 'string' ? { top: faces, bottom: faces, side: faces, hole: faces } : { hole: faces.side, bottom: faces.top, ...faces };
    const o = ccw(outline), H = holes.map(cw), t = breakTop ? inset(o, breakTop) : o, b = breakBottom ? inset(o, breakBottom) : o, K = holeBreak ? H.map((q) => inset(q, holeBreak)) : H;
    this.cap(s.top, F, t, K, h1, true); this.cap(s.bottom, F, b, H, h0, false);
    if (breakBottom) this.skirt(s.side, F, b, h0, o, h0 + breakBottom, crease);
    const bands = layers || [s.side], from = h0 + breakBottom, step = (h1 - breakTop - from) / bands.length; bands.forEach((slot, i) => this.skirt(slot, F, o, from + i * step, o, i === bands.length - 1 ? h1 - breakTop : from + (i + 1) * step, crease));
    if (breakTop) this.skirt(s.side, F, o, h1 - breakTop, t, h1, crease);
    H.forEach((q, i) => { const slot = Array.isArray(s.hole) ? s.hole[i] : s.hole; this.skirt(slot, F, q, h0, q, h1 - holeBreak, 50); if (holeBreak) this.skirt(slot, F, q, h1 - holeBreak, K[i], h1, 50); });
    return this;
  }
  box(slot, a, b, edge = 0) { return this.plate(slot, FRONT, rect(a[0], a[1], b[0], b[1]), [], a[2], b[2], { breakTop: edge, breakBottom: edge }); }
  // A turned solid about F.w: profile = [radius, height] from the axis round the outside and back to the axis (or closed: ring).
  turned(slot, F, profile, { sides = 24, crease = 32, ring = false } = {}) {
    const pairs = ring ? profile.map((p, i) => [p, profile[(i + 1) % profile.length]]) : profile.slice(1).map((p, i) => [profile[i], p]);
    const N = pairs.map(([a, b]) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; }), limit = Math.cos(crease * Math.PI / 180);
    const soft = (m, k) => { if (!m || m[0] * k[0] + m[1] * k[1] < limit) return k; const l = Math.hypot(m[0] + k[0], m[1] + k[1]); return [(m[0] + k[0]) / l, (m[1] + k[1]) / l]; };
    pairs.forEach(([a, b], i) => {
      const n0 = soft(i || ring ? N[(i + N.length - 1) % N.length] : null, N[i]), n1 = soft(i + 1 < N.length || ring ? N[(i + 1) % N.length] : null, N[i]), P = [], Q = [], T = [];
      for (let k = 0; k <= sides; k++) { const t = k / sides * TAU, c = Math.cos(t), s = Math.sin(t); for (const [[r, h], n] of [[a, n0], [b, n1]]) { P.push(at(F, r * c, r * s, h)); Q.push(along(F, n[0] * c, n[0] * s, n[1])); } }
      for (let k = 0; k < sides; k++) { const v = 2 * k; if (a[0] > 1e-9) T.push([v, v + 2, v + 1]); if (b[0] > 1e-9) T.push([v + 1, v + 2, v + 3]); }
      this.push(slot, P, Q, T);
    });
    return this;
  }
  // A round bar along a path of points (its length along the path is stored as uv.x when `metre` is set).
  bar(slot, path, radius, { sides = 14, ends = true, metre = false } = {}) {
    const n = path.length, tangent = path.map((p, i) => unit(sub(path[Math.min(n - 1, i + 1)], path[Math.max(0, i - 1)])));
    let side = unit(cross(tangent[0], Math.abs(tangent[0][1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), run = 0; const P = [], Q = [], T = [], U = [];
    for (let i = 0; i < n; i++) {
      side = unit(sub(side, mul(tangent[i], dot(side, tangent[i])))); const up = cross(tangent[i], side); if (i) run += length(sub(path[i], path[i - 1]));
      for (let k = 0; k <= sides; k++) { const t = k / sides * TAU, d = add(mul(side, Math.cos(t)), mul(up, Math.sin(t))); P.push(add(path[i], mul(d, radius))); Q.push(d); U.push([run, k / sides]); }
    }
    const m = sides + 1;
    for (let i = 0; i < n - 1; i++) for (let k = 0; k < sides; k++) { const v = i * m + k; T.push([v, v + 1, v + m], [v + 1, v + m + 1, v + m]); }
    this.push(slot, P, Q, T, metre ? U : undefined);
    if (ends) for (const [i, s] of [[0, -1], [n - 1, 1]]) {
      const ring = P.slice(i * m, i * m + sides), c = mul(tangent[i], s);
      this.push(slot, [path[i], ...ring], ring.concat([0]).map(() => c), ring.map((unused, k) => (s > 0 ? [0, k + 1, (k + 1) % sides + 1] : [0, (k + 1) % sides + 1, k + 1])), metre ? [[i ? run : 0, 0], ...ring.map((unused, k) => [i ? run : 0, k / sides])] : undefined);
    }
    return this;
  }
  // Sheet metal: a centre line of corner points in the (u, v) plane, thickness t, bent at each corner with centre radius r, and
  // `width` = [w0, w1] along F.w. holes: { leg, s: distance from the leg's first corner, w, r } round holes through a leg.
  sheet(slot, F, corners, t, r, [w0, w1], holes = [], { bends = 6, edge = slot } = {}) {
    const P2 = corners, legs = []; let last = P2[0];
    for (let i = 1; i < P2.length; i++) {
      const a = P2[i - 1], b = P2[i], d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...d), e = [d[0] / l, d[1] / l]; let end = b, bend = null;
      if (i < P2.length - 1) {
        const c = P2[i + 1], f = [c[0] - b[0], c[1] - b[1]], m = Math.hypot(...f), g = [f[0] / m, f[1] / m], turn = e[0] * g[1] - e[1] * g[0], angle = Math.atan2(Math.abs(turn), e[0] * g[0] + e[1] * g[1]), trim = r * Math.tan(angle / 2);
        end = [b[0] - e[0] * trim, b[1] - e[1] * trim]; const s = Math.sign(turn), normal = [-e[1] * s, e[0] * s];
        bend = { c: [end[0] + normal[0] * r, end[1] + normal[1] * r], s, angle, from: Math.atan2(-normal[1], -normal[0]), next: [b[0] + g[0] * trim, b[1] + g[1] * trim] };
      }
      legs.push({ a, start: last, end, e, bend }); if (bend) last = bend.next;
    }
    const h = t / 2;
    legs.forEach(({ a, start, end, e, bend }, i) => {
      // A flat leg is a small plate of its own; where legs and bends meet, the cut faces are inside the sheet and left out.
      const G = { o: at(F, start[0], start[1], 0), u: along(F, e[0], e[1], 0), v: F.w }; G.w = cross(G.u, G.v);
      const l = Math.hypot(end[0] - start[0], end[1] - start[1]), off = Math.hypot(start[0] - a[0], start[1] - a[1]), H = holes.filter((q) => q.leg === i).map((q) => cw(circle(q.s - off, q.w, q.r, 16))), o = rect(0, w0, l, w1);
      this.cap(slot, G, o, H, h, true); this.cap(slot, G, o, H, -h, false); H.forEach((q) => this.skirt(edge, G, q, -h, q, h, 50));
      const open = [[0, w0], [l, w0], [l, w1], [0, w1]];
      for (let k = 0; k < 4; k++) { if ((k === 1 && bend) || (k === 3 && i)) continue; const p = open[k], q = open[(k + 1) % 4], n = k === 0 ? mul(G.v, -1) : k === 1 ? G.u : k === 2 ? G.v : mul(G.u, -1); this.push(edge, [at(G, ...p, -h), at(G, ...q, -h), at(G, ...q, h), at(G, ...p, h)], [n, n, n, n], [[0, 1, 2], [0, 2, 3]]); }
      if (!bend) return;
      const { c, s, angle, from } = bend, P = [], Q = [], T = [];
      for (const [rad, sign] of [[r + h, 1], [r - h, -1]]) for (let k = 0; k <= bends; k++) {
        const g = from + s * angle * k / bends, d = [Math.cos(g), Math.sin(g)];
        for (const w of [w0, w1]) { P.push(at(F, c[0] + d[0] * rad, c[1] + d[1] * rad, w)); Q.push(along(F, d[0] * sign, d[1] * sign, 0)); }
      }
      const row = 2 * (bends + 1), face = (p, q, x, want) => { const n = cross(sub(P[q], P[p]), sub(P[x], P[p])); T.push(dot(n, want) > 0 ? [p, q, x] : [p, x, q]); };
      for (const b of [0, row]) for (let k = 0; k < bends; k++) { const v = b + 2 * k; face(v, v + 1, v + 2, Q[v]); face(v + 1, v + 3, v + 2, Q[v]); }
      this.push(slot, P, Q, T);
      for (const [j, n] of [[0, mul(F.w, -1)], [1, F.w]]) { const E = [], M = []; for (let k = 0; k <= bends; k++) E.push(P[2 * k + j], P[row + 2 * k + j]); for (let k = 0; k < bends; k++) for (const f of [[2 * k, 2 * k + 1, 2 * k + 2], [2 * k + 1, 2 * k + 3, 2 * k + 2]]) { const g = cross(sub(E[f[1]], E[f[0]]), sub(E[f[2]], E[f[0]])); M.push(dot(g, n) > 0 ? f : [f[0], f[2], f[1]]); } this.push(edge, E, E.map(() => n), M); }
    });
    return this;
  }
  // A curved face from a grid of points [rows][columns], smooth, facing the side of d(row) x d(column) (or the other: flip).
  grid(slot, G, flip = false) {
    const R = G.length, C = G[0].length, id = (i, j) => i * C + j, N = Array.from({ length: R * C }, () => [0, 0, 0]), T = [];
    for (let i = 0; i < R - 1; i++) for (let j = 0; j < C - 1; j++) for (const [a, b, c] of [[id(i, j), id(i + 1, j), id(i + 1, j + 1)], [id(i, j), id(i + 1, j + 1), id(i, j + 1)]]) {
      const p = G[Math.floor(a / C)][a % C], q = G[Math.floor(b / C)][b % C], r = G[Math.floor(c / C)][c % C], n = cross(sub(q, p), sub(r, p)); if (length(n) < 1e-9) continue;
      for (const v of [a, b, c]) N[v] = add(N[v], n); T.push(flip ? [a, c, b] : [a, b, c]);
    }
    return this.push(slot, G.flat(), N.map((n) => mul(unit(n), flip ? -1 : 1)), T);
  }
  // Another part's pieces, carried by a rigid move.
  join(part, move = (p) => p, turn = (n) => n, rename = (s) => s) {
    for (const [slot, s] of part.slots) {
      const P = [], N = [], T = []; for (let i = 0; i < s.position.length; i += 3) { P.push(move(s.position.slice(i, i + 3))); N.push(turn(s.normal.slice(i, i + 3))); }
      for (let i = 0; i < s.index.length; i += 3) T.push(s.index.slice(i, i + 3)); this.push(rename(slot), P, N, T);
    }
    return this;
  }
  get triangles() { return [...this.slots.values()].reduce((n, s) => n + s.index.length / 3, 0); }
}
// Places a part drawn about (a, b, h) = local axes into a frame.
export const into = (F) => [(p) => at(F, ...p), (n) => along(F, ...n)];

// A path of straight legs with rounded corners of radius r, as points no further apart than `step` degrees in the bends.
export function route(corners, r, step = 9) {
  const out = [corners[0]];
  for (let i = 1; i < corners.length - 1; i++) {
    const b = corners[i], u = unit(sub(corners[i - 1], b)), v = unit(sub(corners[i + 1], b)), open = Math.acos(dot(u, v)), trim = r / Math.tan(open / 2), angle = Math.PI - open;
    const start = add(b, mul(u, trim)), c = add(b, mul(unit(add(u, v)), r / Math.sin(open / 2))), x = unit(sub(start, c)), y = unit(mul(u, -1)), n = Math.max(2, Math.ceil(angle * 180 / Math.PI / step));
    for (let k = 0; k <= n; k++) { const t = angle * k / n; out.push(add(c, add(mul(x, r * Math.cos(t)), mul(y, r * Math.sin(t))))); }
  }
  out.push(corners.at(-1)); return out.filter((p, i) => !i || length(sub(p, out[i - 1])) > 1e-3); // (bends that meet share a point)
}
export const pathLength = (p) => p.slice(1).reduce((s, q, i) => s + length(sub(q, p[i])), 0);
// The part of a path between two distances from its start.
export function cut(path, from, to) {
  const out = []; let run = 0;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i], l = length(sub(b, a)); if (l < 1e-9) continue; const p = (s) => add(a, mul(sub(b, a), (s - run) / l));
    if (run + l > from && run < to) { if (!out.length) out.push(run >= from ? a : p(from)); out.push(run + l <= to ? b : p(to)); }
    run += l;
  }
  return out;
}
