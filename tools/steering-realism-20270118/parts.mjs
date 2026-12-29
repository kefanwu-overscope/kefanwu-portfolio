// The parts added to the steering model by realism-20270118: the wheel's two moulded grips with their screws, and the two finished
// welds of the middle shaft with the metal's heat tint beside them. What each is taken from, and what is estimated: README.md.
// Lengths in mm in the wheel's own frame (WHEEL: x to the driver's right, y up the wheel's face, w toward the driver), then model units.
export const UNITS_PER_MM = 0.006125;
const MM = UNITS_PER_MM, DEG = Math.PI / 180;
const add = (a, b) => a.map((v, i) => v + b[i]), sub = (a, b) => a.map((v, i) => v - b[i]), scale = (a, k) => a.map((v) => v * k), dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (x) => { const u = clamp(x); return u * u * (3 - 2 * u); };
// (the CAD holds the plate turned a little about its shaft: `turn`, from its own two rows of screw holes)
export const WHEEL = Object.freeze({ centre: [0.020633, 1.281242, 2.273585], x: [1, 0, 0], y: [0, -0.20791, 0.97815], w: [0, 0.97815, 0.20791], turn: 2.98 * DEG, faces: [-7.6, -0.6] });
const C = Math.cos(WHEEL.turn), S = Math.sin(WHEEL.turn);
export const toWheel = (p) => { const d = sub(p, WHEEL.centre), a = dot(d, WHEEL.x) / MM, b = dot(d, WHEEL.y) / MM; return [a * C + b * S, -a * S + b * C, dot(d, WHEEL.w) / MM]; };
const turnedIn = ([x, y, w]) => { const a = x * C - y * S, b = x * S + y * C; return [0, 1, 2].map((k) => WHEEL.x[k] * a + WHEEL.y[k] * b + WHEEL.w[k] * w); };
export const fromWheel = (q) => add(WHEEL.centre, scale(turnedIn(q), MM));

// ---- the plate as published: which corners are its two flat faces, its outline and its holes ----
export function plateOf({ position, index }) {
  const P = [], id = [], key = new Map();
  for (let i = 0; i < position.length; i += 3) { const q = toWheel([position[i], position[i + 1], position[i + 2]]), k = q.map((v) => Math.round(v * 50)).join(); if (!key.has(k)) { key.set(k, P.length); P.push(q); } id.push(key.get(k)); }
  const flat = [], edge = [], sides = new Map(), top = WHEEL.faces[1];
  for (let t = 0; t < index.length; t += 3) {
    const v = [index[t], index[t + 1], index[t + 2]], q = v.map((k) => P[id[k]]), level = WHEEL.faces.find((w) => q.every((p) => Math.abs(p[2] - w) < 0.05));
    (level === undefined ? edge : flat).push(...v);
    if (level === top) for (let k = 0; k < 3; k++) { const a = id[v[k]], b = id[v[(k + 1) % 3]]; if (!sides.delete(`${b},${a}`)) sides.set(`${a},${b}`, [a, b]); }
  }
  const next = new Map(sides.values()), loops = [];
  while (next.size) { const loop = []; let at = next.keys().next().value; while (next.has(at)) { loop.push(P[at].slice(0, 2)); const to = next.get(at); next.delete(at); at = to; } loops.push(loop); }
  const size = (loop, k) => Math.max(...loop.map((p) => p[k])) - Math.min(...loop.map((p) => p[k])), middle = (loop) => [0, 1].map((k) => (Math.max(...loop.map((p) => p[k])) + Math.min(...loop.map((p) => p[k]))) / 2);
  return { flat, edge, points: P, id, outline: loops.find((l) => size(l, 0) > 200), windows: loops.filter((l) => size(l, 0) > 40 && size(l, 0) < 200), screws: loops.filter((l) => size(l, 0) < 5).map(middle) };
}

// ---- the grips ----
// Side by side with the plate's outer edge, over the band between it and the two windows, with a rest for the thumb between the windows (LIMIT: the
// inner line, for the driver's left; the right is its mirror image). A soft pillow, `high` mm at most, on each side of the plate.
export const GRIP = Object.freeze({ inset: -0.12, round: 7, reach: 10.5, sunk: 0.35, column: 10, driver: 7.5, levels: [0, 0.2, 0.7, 1.7, 3.2],
  limit: [[-150, 90], [-98, 90], [-99, 58], [-94, 41], [-90, 26], [-86, 9], [-62, -11], [-68, -28], [-79, -55], [-82, -64], [-81, -100], [-150, -100]] });
const signed = (loop, [x, y]) => { let best = Infinity, inside = false;
  for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) { const [ax, ay] = loop[j], [bx, by] = loop[i], dx = bx - ax, dy = by - ay, u = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1));
    best = Math.min(best, (x - ax - u * dx) ** 2 + (y - ay - u * dy) ** 2); if ((ay > y) !== (by > y) && x < ax + (y - ay) * dx / dy) inside = !inside; } return Math.sqrt(best) * (inside ? 1 : -1); };
const soft = (a, b, k) => { const h = Math.max(0, k - Math.abs(a - b)) / k; return Math.min(a, b) - h * h * k / 4; };
// Delaunay triangles of points in a plane (Bowyer and Watson).
function delaunay(points) {
  const n = points.length, P = [...points, [-1e4, -1e4], [1e4, -1e4], [0, 1e4]], circle = (t) => { const [a, b, c] = t.map((k) => P[k]), d = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1])), s = [a, b, c].map((p) => p[0] ** 2 + p[1] ** 2);
    const x = (s[0] * (b[1] - c[1]) + s[1] * (c[1] - a[1]) + s[2] * (a[1] - b[1])) / d, y = (s[0] * (c[0] - b[0]) + s[1] * (a[0] - c[0]) + s[2] * (b[0] - a[0])) / d; return { t, x, y, r: (a[0] - x) ** 2 + (a[1] - y) ** 2 }; };
  let list = [circle([n, n + 1, n + 2])];
  for (let i = 0; i < n; i++) { const sides = new Map(), kept = [];
    for (const c of list) { if ((P[i][0] - c.x) ** 2 + (P[i][1] - c.y) ** 2 >= c.r) { kept.push(c); continue; } for (let k = 0; k < 3; k++) { const a = c.t[k], b = c.t[(k + 1) % 3]; if (!sides.delete(`${b},${a}`)) sides.set(`${a},${b}`, [a, b]); } }
    for (const [a, b] of sides.values()) kept.push(circle([a, b, i])); list = kept; }
  return list.map((c) => c.t).filter((t) => t.every((k) => k < n));
}
function gripField(plate) {
  const { outline, windows } = plate, near = windows.filter((w) => w.every((p) => p[0] < 0)); // (the left side's two)
  const d = (p) => soft(soft(soft(signed(outline, p), -signed(near[0], p), 4), -signed(near[1], p), 4) - GRIP.inset, signed(GRIP.limit, p), GRIP.round);
  const slope = (p, e = 0.05) => unit([d([p[0] + e, p[1]]) - d([p[0] - e, p[1]]), d([p[0], p[1] + e]) - d([p[0], p[1] - e])]);
  return { d, slope };
}
export function grips(plate) {
  const { d, slope } = gripField(plate), holes = plate.screws.filter((p) => p[0] < 0);
  const rise = (p) => Math.sqrt(1 - (1 - clamp(d(p) / GRIP.reach)) ** 2);
  // the grip's outline: walked round, a point every 3 mm
  let at = [-121, 0]; for (let k = 0; k < 60; k++) { const n = slope(at), v = d(at); at = [at[0] - n[0] * v, at[1] - n[1] * v]; }
  const walk = [at]; for (;;) { const n = slope(at); at = [at[0] - n[1] * 0.25, at[1] + n[0] * 0.25]; const m = slope(at), v = d(at); at = [at[0] - m[0] * v, at[1] - m[1] * v]; if (walk.length > 60 && Math.hypot(at[0] - walk[0][0], at[1] - walk[0][1]) < 0.3) break; if (walk.length > 6000) throw new Error('the grip has no closed outline'); walk.push(at); }
  const N = Math.round(walk.length / 12), rings = [Array.from({ length: N }, (unused, i) => walk[Math.floor(i * walk.length / N)])];
  for (let r = 1; r < GRIP.levels.length; r++) rings.push(rings[r - 1].map((p) => { let q = p; for (let k = 0; k < 8; k++) { const n = slope(q), v = GRIP.levels[r] - d(q); q = [q[0] + n[0] * v, q[1] + n[1] * v]; } return q; }));
  // inside the last ring: its points, a honeycomb, and round each screw a shallow seat for its head
  const inner = [...rings.at(-1)], seat = [2.95, 3.45], seats = new Map();
  for (const hole of holes) for (const radius of [0, ...seat, 5]) for (let i = 0; i < (radius ? 16 : 1); i++) { const p = [hole[0] + radius * Math.cos(i * Math.PI / 8), hole[1] + radius * Math.sin(i * Math.PI / 8)]; if (radius < 5 || d(p) > GRIP.levels.at(-1) + 1) { if (radius < 3) seats.set(inner.length, hole); inner.push(p); } }
  for (let j = -30; j < 30; j++) for (let i = -40; i < 5; i++) { const p = [(i + (j & 1) / 2) * 3.9, j * 3.38]; if (d(p) > GRIP.levels.at(-1) + 1.4 && holes.every((h) => Math.hypot(h[0] - p[0], h[1] - p[1]) > 6)) inner.push(p); }
  const cells = delaunay(inner).filter((t) => { const m = [0, 1].map((k) => t.reduce((s, i) => s + inner[i][k], 0) / 3); return d(m) > GRIP.levels.at(-1) - 0.02; });
  const position = [], normal = [], index = [];
  const half = (mirror, side) => {
    const high = side < 0 ? GRIP.column : GRIP.driver, base = WHEEL.faces[side < 0 ? 0 : 1] - side * GRIP.sunk, first = position.length / 3, out = [];
    const height = (p) => high * rise(p), place = (p, h) => fromWheel([mirror * p[0], p[1], base + side * h]);
    const put = (p, h, flat) => { const e = 0.08, tilt = flat ? [0, 0] : [0, 1].map((k) => { const q = [...p], r = [...p]; q[k] += e; r[k] -= e; return (height(q) - height(r)) / (2 * e); }); position.push(...place(p, h)); normal.push(...turnedIn(unit([-tilt[0] * mirror, -tilt[1], side]))); };
    // (at its foot it stands square on the plate)
    for (const [r, ring] of rings.entries()) for (const p of ring) { put(p, height(p)); if (r === 0) { const n = slope(p), k = normal.length - 3; normal.splice(k, 3, ...turnedIn([-n[0] * mirror, -n[1], 0])); } }
    const more = first + rings.length * N, column = side < 0; inner.forEach((p, i) => (seats.has(i) && column ? put(p, height(seats.get(i)) - 1.1, true) : put(p, height(p))));
    for (let r = 0; r + 1 < rings.length; r++) for (let i = 0; i < N; i++) { const a = first + r * N + i, b = first + r * N + (i + 1) % N; out.push([a, b, b + N], [a, b + N, a + N]); }
    for (const t of cells) out.push(t.map((k) => k + more));
    for (const t of out) { const p = t.map((k) => position.slice(3 * k, 3 * k + 3)), n = t.reduce((s, k) => add(s, normal.slice(3 * k, 3 * k + 3)), [0, 0, 0]); index.push(...(dot(cross(sub(p[1], p[0]), sub(p[2], p[0])), n) < 0 ? [t[0], t[2], t[1]] : t)); }
  };
  for (const mirror of [1, -1]) for (const side of [-1, 1]) half(mirror, side);
  // the heads: low, round, with a hexagon socket (their size from the plate's own 3.1 mm holes: M3; the kind of head is schematic)
  const heads = { position: [], normal: [], index: [] }, M = 24;
  for (const mirror of [1, -1]) for (const hole of holes) {
    const seatAt = GRIP.column * rise(hole) - 1.1, profile = [[2.85, -0.2, 1, 0], [2.85, 0.35, 1, 0], [2.85, 0.35, 0.9, 0.45], [2.45, 1.0, 0.62, 0.78], [1.75, 1.42, 0.3, 0.95], [1.2, 1.55, 0.1, 1]], hex = (a, r) => r / Math.cos(((a / DEG) % 60 + 60) % 60 * DEG - 30 * DEG);
    const row = (fn) => { const from = heads.position.length / 3; for (let i = 0; i < M; i++) { const a = 2 * Math.PI * i / M, [r, h, nr, nh] = fn(a), dir = [Math.cos(a), Math.sin(a)]; heads.position.push(...fromWheel([mirror * (hole[0] + dir[0] * r), hole[1] + dir[1] * r, WHEEL.faces[0] + GRIP.sunk - seatAt - h])); heads.normal.push(...turnedIn(unit([mirror * dir[0] * nr, dir[1] * nr, -nh]))); } return from; };
    const rows = [...profile.map(([r, h, nr, nh]) => row(() => [r, h, nr, nh])), row((a) => [hex(a, 1), 1.55, 0, 1]), row((a) => [hex(a, 1), 1.55, -1, 0]), row((a) => [hex(a, 1), 0.6, -1, 0]), row((a) => [hex(a, 1), 0.6, 0, 1]), row(() => [0, 0.6, 0, 1])];
    for (const [k, l] of [[0, 1], [2, 3], [3, 4], [4, 5], [5, 6], [7, 8], [9, 10]]) for (let i = 0; i < M; i++) for (const t of [[rows[k] + i, rows[k] + (i + 1) % M, rows[l] + (i + 1) % M], [rows[k] + i, rows[l] + (i + 1) % M, rows[l] + i]]) {
      const p = t.map((v) => heads.position.slice(3 * v, 3 * v + 3)), face = cross(sub(p[1], p[0]), sub(p[2], p[0])); if (Math.hypot(...face) < 1e-9) continue;
      const n = t.reduce((s, v) => add(s, heads.normal.slice(3 * v, 3 * v + 3)), [0, 0, 0]); heads.index.push(...(dot(face, n) < 0 ? [t[0], t[2], t[1]] : t)); }
  }
  return { grips: { position, normal, index }, screws: heads };
}
// The plate's weave coordinates: mm along the wheel's own two directions.
export const weave = (position) => { const uv = []; for (let i = 0; i < position.length; i += 3) uv.push(...toWheel([position[i], position[i + 1], position[i + 2]]).slice(0, 2)); return uv; };

// ---- the middle shaft's two finished welds ----
// The section is the tour's own finished bead (project-model-tour-steering-20261221.js, 'made-insert-beads'), along the shaft from the seam (mm
// outward) and out from its axis; to either side a skin of the tube's and the neck's own surface, 0.07 mm proud, carries the tint and ends under it.
export const WELD = Object.freeze({ centre: null, seam: 25.72, around: 112,
  section: [[-6.2, 9.46, 0], [-5.4, 9.585, 0], [-4.2, 9.595, 0.18], [-3.1, 9.595, 0.42], [-2.1, 9.595, 0.66], [-1.3, 9.595, 0.86], [-0.75, 9.56, 1], [-0.45, 9.6, 1], [0.1, 9.66, 1], [0.65, 9.42, 1], [1.25, 9.0, 1], [1.9, 8.66, 1], [2.5, 8.46, 1], [3.1, 8.4, 1], [3.5, 8.375, 1], [4.0, 8.365, 0.86], [4.7, 8.365, 0.62], [5.5, 8.365, 0.38], [6.4, 8.365, 0.16], [7.3, 8.355, 0], [8.0, 8.24, 0]] });
// Mild tint on grey steel (multiples of the steel's colour): bare, straw, brown, a little purple, blue, then the grey of the bead.
const TINT = [[0, [1, 1, 1]], [0.2, [0.97, 0.9, 0.76]], [0.42, [0.8, 0.66, 0.53]], [0.62, [0.62, 0.56, 0.62]], [0.82, [0.5, 0.58, 0.72]], [1, [0.62, 0.62, 0.63]]];
const tint = (q) => { let i = 1; while (i < TINT.length - 1 && q > TINT[i][0]) i++; const [a, A] = TINT[i - 1], [b, B] = TINT[i], u = smooth((q - a) / (b - a)); return A.map((v, k) => v + (B[k] - v) * u); };
const chance = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const wander = (a, seed) => 0.55 * Math.sin(3 * a + seed) + 0.3 * Math.sin(7 * a + 2.1 * seed) + 0.25 * Math.sin(13 * a + 3.7 * seed);
export function welds({ o, u }) {
  const e1 = unit(cross(u, [1, 0, 0])), e2 = cross(u, e1), position = [], normal = [], color = [], index = [], rows = WELD.section.length, N = WELD.around;
  for (const [k, way] of [[0, 1], [1, -1]]) {
    const first = position.length / 3, point = [];
    for (let j = 0; j < N; j++) for (const [r, [along, radius, bead]] of WELD.section.entries()) {
      const a = 2 * Math.PI * j / N, ripple = 32 * a / (2 * Math.PI) + 0.35 * wander(a, 5 + k), on = bead === 1 && along > -0.5 && along < 3.3 ? Math.sin(Math.PI * clamp((along + 0.7) / 4.2)) : 0;
      const bow = ripple - 0.9 * ((along - 1.4) / 2) ** 2, dab = Math.floor(bow), f = bow - dab, high = on * (0.1 * (0.5 - Math.abs(f - 0.55)) * 2 + 0.07 * wander(a, 9 + 2 * k) + 0.09 * (chance(dab + 57 * k) - 0.5));
      const s = way * (WELD.seam + along + (bead > 0 ? 0.22 * wander(a, 2 + k + (along > 1 ? 3 : 0)) : 0)), h = radius + high;
      point.push(add(o, add(scale(u, s * MM), scale(add(scale(e1, Math.cos(a)), scale(e2, Math.sin(a))), h * MM))));
      // (the tint reaches a little farther here, a little less there; on the bead it is grey with a breath of straw and blue from dab to dab)
      const q = bead === 1 ? 1 : clamp(bead * (1 + 0.16 * wander(a, 21 + k))), c = tint(q), warm = on ? 0.5 + 0.5 * wander(a, 33 + k) : 0, dark = on ? 1 - 0.2 * (f < 0.16 ? 1 - f / 0.16 : 0) - 0.1 * chance(dab + 91) : 1;
      color.push(...c.map((v, i) => clamp((v + (on ? 0.1 * (warm * [1, 0.72, 0.4][i] + (1 - warm) * [0.35, 0.55, 0.95][i] - 0.6) : 0)) * dark)));
      void r;
    }
    point.forEach((p) => position.push(...p));
    for (let j = 0; j < N; j++) for (let r = 0; r < rows; r++) {
      const at = (i, q) => point[((i + N) % N) * rows + clamp(q, 0, rows - 1)], n = unit(cross(sub(at(j + 1, r), at(j - 1, r)), sub(at(j, r + 1), at(j, r - 1)))), out = sub(at(j, r), add(o, scale(u, dot(sub(at(j, r), o), u)))); normal.push(...(dot(n, out) < 0 ? scale(n, -1) : n));
      if (r + 1 < rows) { const a = first + j * rows + r, b = first + ((j + 1) % N) * rows + r; for (const t of [[a, b, b + 1], [a, b + 1, a + 1]]) index.push(...(way > 0 ? t : [t[0], t[2], t[1]])); }
    }
  }
  const p = (i) => position.slice(3 * i, 3 * i + 3), t = index.slice(0, 3), n = cross(sub(p(t[1]), p(t[0])), sub(p(t[2]), p(t[0])));
  if (dot(n, normal.slice(3 * t[0], 3 * t[0] + 3)) < 0) for (let i = 0; i < index.length; i += 3) [index[i + 1], index[i + 2]] = [index[i + 2], index[i + 1]];
  return { position, normal, color, index };
}
