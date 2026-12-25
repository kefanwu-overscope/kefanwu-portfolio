// A small solid modeller for the parts a tour builds in the page (jacket-20261224): plates with holes, turned shapes, round bars
// along a path, curved faces. It is the kernel the jacket's package is made with (tools/jacket-model-20261223/solids.mjs) with its own
// triangulation in place of three.js's, so a tour's data module stays free of three.js and its shapes can be tested in Node.
// Lengths and axes are the caller's own. A Part collects closed pieces; pieces of one part may touch or overlap, which stays inside
// the material and is never seen. Each piece's faces go to a slot by name; `mesh` gives a slot as the plain arrays a rig part takes.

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
// `c` may be a list, one for each side (the side from a point to the next).
export function inset(p, c) {
  const n = p.length, by = Array.isArray(c) ? c : p.map(() => c), side = p.map((a, i) => { const b = p[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; });
  return p.map((a, i) => {
    const m = side[(i + n - 1) % n], k = side[i], cm = by[(i + n - 1) % n], ck = by[i], mk = m[0] * k[0] + m[1] * k[1];
    if (cm === ck || Math.abs(mk) > 0.999) { const d = 1 + mk; return [a[0] - ck * (m[0] + k[0]) / d, a[1] - ck * (m[1] + k[1]) / d]; }
    const q = (ck - cm * mk) / (1 - mk * mk), r = cm - q * mk; return [a[0] - r * m[0] - q * k[0], a[1] - r * m[1] - q * k[1]];
  });
}

// A flat outline with holes as triangles (indices into [outline, ...holes].flat()): the holes are joined to the outline by bridges, then
// ears are cut, the shortest first among those found, so long thin slivers are few.
export function triangulate(outline, holes = []) {
  const P = [outline, ...holes].flat(), turn = (a, b, c) => (P[b][0] - P[a][0]) * (P[c][1] - P[a][1]) - (P[b][1] - P[a][1]) * (P[c][0] - P[a][0]);
  const ids = (from, n) => Array.from({ length: n }, (unused, i) => from + i), way = (list) => list.reduce((sum, v, i) => { const w = list[(i + 1) % list.length]; return sum + P[v][0] * P[w][1] - P[v][1] * P[w][0]; }, 0);
  let ring = ids(0, outline.length), from = outline.length;
  if (way(ring) < 0) ring.reverse();
  const loops = holes.map((hole) => { const list = ids(from, hole.length); from += hole.length; if (way(list) > 0) list.reverse(); return list; });
  // Each hole, from the one furthest right: from its rightmost point straight to the right, to the outline met first.
  loops.sort((a, b) => Math.max(...b.map((v) => P[v][0])) - Math.max(...a.map((v) => P[v][0])));
  for (const loop of loops) {
    const start = loop.reduce((best, v, i) => (P[v][0] > P[loop[best]][0] ? i : best), 0), h = loop[start], [hx, hy] = P[h];
    let best = null;
    ring.forEach((v, i) => {
      const w = ring[(i + 1) % ring.length], [ax, ay] = P[v], [bx, by] = P[w];
      if ((ay > hy) === (by > hy) && ay !== hy && by !== hy) return;
      if (ay === by) return;
      const x = ax + (hy - ay) * (bx - ax) / (by - ay);
      if (Math.min(ay, by) > hy || Math.max(ay, by) < hy || x < hx - 1e-9) return;
      if (!best || x < best.x - 1e-12) best = { x, i: P[v][0] > P[w][0] ? i : (i + 1) % ring.length };
    });
    if (!best) throw new Error('Solids: a hole lies outside its outline.');
    // (the corner to join: of that edge's right end and any corner inside the triangle before it, the one seen at the smallest angle)
    let join = best.i; const [jx, jy] = P[ring[join]];
    const inside = (p) => { const side = (a, b) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]), A = [hx, hy], B = [best.x, hy], C = [jx, jy], s = [side(A, B), side(B, C), side(C, A)]; return s.every((v) => v >= -1e-12) || s.every((v) => v <= 1e-12); };
    let angle = Math.abs(Math.atan2(jy - hy, jx - hx)), far = Math.hypot(jx - hx, jy - hy);
    ring.forEach((v, i) => {
      const p = P[v]; if (v === ring[join] || p[0] < hx || !inside(p)) return;
      const before = ring[(i + ring.length - 1) % ring.length], after = ring[(i + 1) % ring.length];
      if (turn(before, v, after) > 0) return;
      const own = Math.abs(Math.atan2(p[1] - hy, p[0] - hx)), d = Math.hypot(p[0] - hx, p[1] - hy);
      if (own < angle - 1e-12 || (Math.abs(own - angle) <= 1e-12 && d < far)) { angle = own; far = d; join = i; }
    });
    // (a corner that already carries a bridge stands in the ring more than once: the copy whose own angle opens towards the hole)
    const opens = (i) => { const v = ring[i], before = ring[(i + ring.length - 1) % ring.length], after = ring[(i + 1) % ring.length]; return turn(before, v, after) > 0 ? turn(before, v, h) >= 0 && turn(v, after, h) >= 0 : turn(before, v, h) >= 0 || turn(v, after, h) >= 0; };
    const copies = ring.map((v, i) => i).filter((i) => ring[i] === ring[join]);
    if (copies.length > 1) join = copies.find(opens) ?? join;
    ring = [...ring.slice(0, join + 1), ...loop.slice(start), ...loop.slice(0, start + 1), ...ring.slice(join)];
  }
  const out = [], n = ring.length, next = ring.map((unused, i) => (i + 1) % n), last = ring.map((unused, i) => (i + n - 1) % n);
  const bent = (i) => turn(ring[last[i]], ring[i], ring[next[i]]), hollow = new Set(ring.map((unused, i) => i).filter((i) => bent(i) <= 0));
  const ear = (i) => {
    const a = ring[last[i]], b = ring[i], c = ring[next[i]];
    if (turn(a, b, c) <= 0) return false;
    for (const j of hollow) {
      const p = ring[j]; if (p === a || p === b || p === c || j === i) continue;
      const q = P[p]; if ([a, b, c].some((v) => P[v][0] === q[0] && P[v][1] === q[1])) continue;
      if (turn(a, b, p) >= 0 && turn(b, c, p) >= 0 && turn(c, a, p) >= 0) return false;
    }
    return true;
  };
  let left = n, i = 0, tried = 0;
  while (left > 3 && tried <= 2 * left) {
    if (ear(i)) {
      out.push([ring[last[i]], ring[i], ring[next[i]]]);
      const a = last[i], b = next[i]; next[a] = b; last[b] = a; hollow.delete(i); left -= 1; tried = 0;
      for (const j of [a, b]) if (bent(j) > 0) hollow.delete(j); else hollow.add(j);
      i = next[b];
    } else { i = next[i]; tried += 1; }
    // (nothing but flat corners left at a place: take one away)
    if (tried > left) { let j = i, k = 0; while (k < left && Math.abs(bent(j)) > 1e-12) { j = next[j]; k += 1; } if (k === left) throw new Error('Solids: no ear left.'); const a = last[j], b = next[j]; next[a] = b; last[b] = a; hollow.delete(j); left -= 1; tried = 0; i = b; for (const m of [a, b]) if (bent(m) > 0) hollow.delete(m); else hollow.add(m); }
  }
  if (left === 3 && bent(i) !== 0) out.push([ring[last[i]], ring[i], ring[next[i]]]);
  return out;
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
    const flat = [outline, ...holes].flat();
    const faces = triangulate(outline, holes).map(([a, b, c]) => {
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
  // `rim`, (a, b) => whether the outline's side from a to b has them (default all). `hole` may be a list, one slot for each hole. layers: the outline's side in bands of equal height, one slot each, from h0 up.
  plate(faces, F, outline, holes, h0, h1, { breakTop = 0, breakBottom = 0, holeBreak = 0, rim = null, crease, layers } = {}) {
    const s = typeof faces === 'string' ? { top: faces, bottom: faces, side: faces, hole: faces } : { hole: faces.side, bottom: faces.top, ...faces };
    const o = ccw(outline), H = holes.map(cw), size = (c) => (rim ? o.map((a, i) => (rim(a, o[(i + 1) % o.length]) ? c : 0)) : c), t = breakTop ? inset(o, size(breakTop)) : o, b = breakBottom ? inset(o, size(breakBottom)) : o, K = holeBreak ? H.map((q) => inset(q, holeBreak)) : H;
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

// One slot of a part as a rig part's arrays, moved by `move` (into the model's own units). Corners in one place whose faces are smooth
// into each other become one, so the normals the renderer works out are the ones drawn here; hard edges keep a corner a side.
export function mesh(part, slot, move = (p) => p) {
  const s = part.slots.get(slot), position = [], places = new Map(), normals = [], to = [];
  if (!s) throw new Error(`Solids: no slot ${slot}.`);
  for (let i = 0; i < s.position.length; i += 3) {
    const p = [s.position[i], s.position[i + 1], s.position[i + 2]], n = [s.normal[i], s.normal[i + 1], s.normal[i + 2]], key = p.map((v) => Math.round(v * 1e4)).join();
    const own = places.get(key) || []; let found = own.find((id) => dot(normals[id], n) > 0.9995);
    if (found === undefined) { found = normals.length; normals.push(n); position.push(...move(p)); own.push(found); places.set(key, own); }
    to.push(found);
  }
  const index = [];
  for (let i = 0; i < s.index.length; i += 3) { const [a, b, c] = [to[s.index[i]], to[s.index[i + 1]], to[s.index[i + 2]]]; if (a !== b && b !== c && c !== a) index.push(a, b, c); }
  return { position: Float32Array.from(position), index: Uint32Array.from(index) };
}
