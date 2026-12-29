// The seat's edging, straps, pads and hook-and-loop strips: shapes that follow a path or fill an outline. Millimetres in, plain meshes
// with surface coordinates (`uv`, millimetres) out; no file access.
import { ShapeUtils, Vector2 } from '../../vendor/three/0.185.0/build/three.core.js';
import { add, area, cross, dot, minus, scale, unit } from './solids.mjs';

const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };

// ---- a cross-section carried along a path ----
// rows: one a point of the path, { at, x, y }: where it is and the two ways of the section there (x, y, the path's own way: right-handed).
// section: a closed list of [x, y], anticlockwise. Its corners sharper than `crease` degrees stay sharp. Both ends are closed.
// shape(p, row): a section point as this row has it.
export function sweep(rows, section, { crease = 40, closed = false, along = null, shape = null } = {}) {
  const position = [], normal = [], uv = [], index = [], n = section.length, limit = Math.cos(crease * Math.PI / 180);
  const side = section.map((p, i) => { const q = section[(i + 1) % n]; return unit([q[1] - p[1], p[0] - q[0]]); });
  const corners = []; let round = 0;
  section.forEach((p, i) => { const a = side[(i + n - 1) % n], b = side[i], sharp = a[0] * b[0] + a[1] * b[1] < limit; if (i) round += Math.hypot(p[0] - section[i - 1][0], p[1] - section[i - 1][1]); corners.push(sharp ? [{ p, n: a, s: round }, { p, n: b, s: round }] : [{ p, n: unit([a[0] + b[0], a[1] + b[1]]), s: round }]); });
  const list = corners.flat(), first = corners.map((c, i) => corners.slice(0, i).reduce((s, x) => s + x.length, 0) + c.length - 1), last = corners.map((c, i) => corners.slice(0, i).reduce((s, x) => s + x.length, 0));
  let long = 0; const lengths = rows.map((row, i) => { if (along) return along[i]; if (i) long += Math.hypot(...minus(row.at, rows[i - 1].at)); return long; });
  const own = (p, row) => (shape ? shape(p, row) : p);
  rows.forEach((row, i) => { const { at, x, y } = row; for (const { p: q, n: m, s } of list) { const p = own(q, row); position.push(...add(at, add(scale(x, p[0]), scale(y, p[1])))); normal.push(...unit(add(scale(x, m[0]), scale(y, m[1])))); uv.push(s, lengths[i]); } });
  const size = list.length, turns = rows.length - (closed ? 0 : 1);
  for (let i = 0; i < turns; i++) for (let k = 0; k < n; k++) { const j = (i + 1) % rows.length, a = i * size + first[k], b = i * size + last[(k + 1) % n], c = j * size + last[(k + 1) % n], d = j * size + first[k]; index.push(a, b, c, a, c, d); }
  if (!closed) {
    const flat = ShapeUtils.triangulateShape(section.map((p) => new Vector2(...p)), []).map(([a, b, c]) => { const [p, q, r] = [section[a], section[b], section[c]]; return (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]) > 0 ? [a, b, c] : [a, c, b]; });
    for (const [i, way] of [[0, -1], [rows.length - 1, 1]]) {
      const { at, x, y } = rows[i], from = position.length / 3, m = scale(cross(x, y), way);
      for (const q of section) { const p = own(q, rows[i]); position.push(...add(at, add(scale(x, p[0]), scale(y, p[1])))); normal.push(...unit(m)); uv.push(p[0], p[1]); }
      for (const [a, b, c] of flat) index.push(...(way > 0 ? [from + a, from + b, from + c] : [from + a, from + c, from + b]));
    }
  }
  return { position, normal, uv, index };
}

// ---- a path as it is drawn in short straight pieces, its gentle corners rounded again ----
// Each corner of less than `sharp` degrees becomes a small curve between its two neighbours, no step of it turning more than `turn` degrees.
export function smoothed(points, { turn = 2.4, sharp = 24 } = {}) {
  const out = [points[0]], long = (a, b) => Math.hypot(...minus(b, a));
  for (let i = 1; i + 1 < points.length; i++) {
    const [a, p, b] = [points[i - 1], points[i], points[i + 1]], u = unit(minus(p, a)), v = unit(minus(b, p)), angle = Math.acos(Math.max(-1, Math.min(1, dot3(u, v)))) * 180 / Math.PI;
    if (angle < 0.05) continue;
    if (angle > sharp) { out.push(p); continue; }
    const d = Math.min(long(a, p), long(p, b)) / 2, n = Math.max(2, Math.ceil(angle / turn)), A = add(p, scale(u, -d)), B = add(p, scale(v, d));
    for (let k = 0; k <= n; k++) { const t = k / n, q = add(scale(A, (1 - t) ** 2), add(scale(p, 2 * t * (1 - t)), scale(B, t * t))); if (long(out.at(-1), q) > 0.02) out.push(q); }
  }
  out.push(points.at(-1)); return out;
}
const dot3 = (a, b) => a.reduce((sum, v, k) => sum + v * b[k], 0);

// ---- rubber edging pushed over a sheet's edge ----
// points: the edge, [u, v], the sheet at its left as it runs; face: half of what it has to clear; leg: how far it reaches over the sheet.
// It lies in the panel's own [u, v, w].
export function edging(points, options) {
  const n = points.length, way = points.slice(1).map((p, i) => unit([p[0] - points[i][0], p[1] - points[i][1]]));
  const rows = points.map(([u, v], i) => { const a = way[Math.max(0, i - 1)], b = way[Math.min(n - 2, i)], t = unit([a[0] + b[0], a[1] + b[1]]), k = 1 / Math.max(0.6, t[0] * b[0] + t[1] * b[1]); return { at: [u, v, 0], x: [-t[1] * k, t[0] * k, 0], y: [0, 0, 1] }; });
  // x × y must run along the path: (left) × (toward the driver) runs forward
  return edgingOver(dot(cross(rows[0].x, rows[0].y), [...way[0], 0]) < 0 ? rows.reverse() : rows, options);
}
// The same along any edge in space: rows { at, x, y }, x over the sheet and y toward the driver; `low`: how much deeper its under side is there
// (1: as everywhere), where something lies under the sheet.
// under: false where something lies against the sheet's other side: the channel is cut away there.
export function edgingOver(rows, { face, leg = 8.6, wall = 1.75, back = 2.3, under = true }) {
  const f = face + 0.06, o = f + wall, section = [];
  // x: over the sheet; y: toward the driver. The outside with a round back and soft lips, then the slot.
  const arc = (cx, cy, rx, ry, from, to, steps) => { for (let k = 0; k <= steps; k++) { const a = (from + (to - from) * k / steps) * Math.PI / 180; section.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]); } };
  if (under) { arc(0, 0, back, o, 90, 270, 10); arc(leg - 0.7, -o + 0.7, 0.7, 0.7, 270, 360, 3); section.push([leg, -f - 0.25], [leg - 0.5, -f], [-0.12, -f]); } else { arc(0, 0, back, o, 90, 180, 6); section.push([-back, -face + 0.6], [-back + 0.6, -face], [-0.12, -face]); }
  section.push([-0.12, f], [leg - 0.5, f], [leg, f + 0.25]); arc(leg - 0.7, o - 0.7, 0.7, 0.7, 0, 90, 3);
  return sweep(rows, section, { crease: 50, shape: ([x, y], { low = 1 }) => (y < 0 && low !== 1 ? [x, y * low] : [x, y]) });
}

// ---- a strap: a flat band along a path ----
// rows as in sweep: x across the band, y out of its face. half: half its width, thick: its thickness, rounded at both borders.
// A row's `wide`: the band gathered to that share of its width; what is too much then stands up in `folds` soft pleats, `pleat` mm high,
// to the side `out` (1 or -1) of its face.
export function strap(rows, { half = 25, thick = 1.6, folds = 0, pleat = 1.5, out = 1 } = {}) {
  const t = thick / 2, r = t, flat = folds ? 18 : 4, section = [[-half + r, t]], flats = Array.from({ length: flat - 1 }, (unused, k) => (2 * (k + 1) / flat - 1) * (half - r));
  for (let k = 1; k < 6; k++) { const a = (90 + 180 * k / 6) * Math.PI / 180; section.push([-half + r + r * Math.cos(a), t * Math.sin(a)]); }
  section.push([-half + r, -t], ...flats.map((x) => [x, -t]), [half - r, -t]);
  for (let k = 1; k < 6; k++) { const a = (270 + 180 * k / 6) * Math.PI / 180; section.push([half - r + r * Math.cos(a), t * Math.sin(a)]); }
  section.push([half - r, t], ...flats.map((x) => [-x, t]));
  const lift = (x, wide) => { const much = Math.min(1, Math.max(0, (1 - wide) / 0.27)), turn = Math.PI * folds * (x / half + 1); return folds ? [out * pleat * much * (0.5 - 0.5 * Math.cos(turn)), out * pleat * much * 0.5 * Math.sin(turn) * Math.PI * folds / half] : [0, 0]; };
  const mesh = sweep(rows, section, { crease: 80, shape: ([x, y], { wide = 1 }) => [x * wide, y + lift(x, wide)[0]] }), size = section.length;
  // surface coordinates of a band: across from its middle, and along; and the way a pleat leans
  rows.forEach(({ x, y, wide = 1 }, i) => { for (let k = 0; k < size; k++) { const at = i * size + k; mesh.uv[2 * at] = section[k][0]; if (folds && wide < 0.999 && Math.abs(section[k][1]) === t) { const lean = lift(section[k][0], wide)[1] / wide, up = Math.sign(section[k][1]), n = unit(add(scale(y, up), scale(x, -lean * up))); for (let c = 0; c < 3; c++) mesh.normal[3 * at + c] = n[c]; } } });
  return mesh;
}
// A belt's way through points, each { at, x, wide }: x, the way across it there, is given where something holds it. Between two such places
// the belt only bends; what twist is left is spread evenly over the way from the one to the other. Where x is not square to the way the belt
// goes over its bar aslant: it stays straight and as wide as it is, only its cross lines lean. `hold`: between two places that have it the belt
// lies round straight bars side by side: every one of its cross lines runs along them, `hold` times as long as the belt is wide. Gives rows for `strap`.
export function laid(points, step = 5) {
  const rows = [], n = points.length, P = (i) => points[Math.max(0, Math.min(n - 1, i))].at, pins = [];
  for (let i = 0; i + 1 < n; i++) {
    const b = P(i), c = P(i + 1), a = i ? P(i - 1) : minus(scale(b, 2), c), d = i + 2 < n ? P(i + 2) : minus(scale(c, 2), b), held = points[i].hold && points[i + 1].hold, pieces = Math.max(2, Math.ceil(Math.hypot(...minus(c, b)) / (held ? 1.3 : step)));
    for (let k = i ? 1 : 0; k <= pieces; k++) { const t = k / pieces, s = t * t * (3 - 2 * t); if (points[i].x && !k) pins.push([0, points[i].x]); rows.push({ at: spline(a, b, c, d, t), wide: (points[i].wide ?? 1) * (1 - s) + (points[i + 1].wide ?? 1) * s, bar: held ? scale(points[i].x, held) : null }); }
    if (points[i + 1].x) pins.push([rows.length - 1, points[i + 1].x]);
  }
  const way = rows.map((row, i) => unit(minus(rows[Math.min(rows.length - 1, i + 1)].at, rows[Math.max(0, i - 1)].at))), square = (x, t) => unit(minus(x, scale(t, dot(x, t)))), aslant = (x, t) => dot(x, t) / Math.hypot(...minus(x, scale(t, dot(x, t)))), long = [0]; for (let i = 1; i < rows.length; i++) long.push(long[i - 1] + Math.hypot(...minus(rows[i].at, rows[i - 1].at)));
  const put = (i, x, lean = 0) => { rows[i].x = lean ? add(x, scale(way[i], lean)) : x; rows[i].y = cross(way[i], x); };
  let x = square(pins[0][1], way[0]); const leans = pins.map(([i, p]) => aslant(p, way[i])); for (let i = 0; i <= pins[0][0]; i++) put(i, x = square(x, way[i]), leans[0] * Math.max(0, 1 - (long[pins[0][0]] - long[i]) / 40));
  for (let p = 0; p < pins.length; p++) {
    const [from] = pins[p], [to, want] = pins[p + 1] || [rows.length - 1, null]; let turn = 0;
    const carried = [x = square(rows[from].x, way[from])]; for (let i = from + 1; i <= to; i++) carried.push(x = square(x, way[i]));
    if (want) { let own = square(want, way[to]); if (dot(own, x) < 0) { own = scale(own, -1); leans[p + 1] *= -1; } turn = Math.atan2(dot(cross(x, own), way[to]), dot(x, own)); }
    for (let i = from + 1; i <= to; i++) { const s = (long[i] - long[from]) / (long[to] - long[from] || 1), e = s * s * (3 - 2 * s), a = turn * e, c = carried[i - from]; put(i, unit(add(scale(c, Math.cos(a)), scale(cross(way[i], c), Math.sin(a)))), want ? leans[p] * (1 - e) + leans[p + 1] * e : leans[p] * Math.max(0, 1 - (long[i] - long[from]) / 40)); }
  }
  rows.forEach((row, i) => { if (!row.bar) return; row.x = dot(row.bar, row.x) < 0 ? scale(row.bar, -1) : row.bar; row.y = unit(cross(way[i], row.x)); });
  return rows;
}
// (centripetal Catmull-Rom: no loops or overshoot between uneven points)
const spline = (a, b, c, d, t) => { const T = [0]; for (const [p, q] of [[a, b], [b, c], [c, d]]) T.push(T.at(-1) + Math.max(1e-6, Math.sqrt(Math.hypot(...minus(q, p))))); const s = T[1] + (T[2] - T[1]) * t, mix = (p, q, i, j) => add(scale(p, (T[j] - s) / (T[j] - T[i])), scale(q, (s - T[i]) / (T[j] - T[i]))); const A = mix(a, b, 0, 1), B = mix(b, c, 1, 2), C = mix(c, d, 2, 3); return mix(mix(A, B, 0, 2), mix(B, C, 1, 3), 1, 2); };

// ---- triangles over scattered points (Delaunay), keeping those inside the outline ----
// (rows of points at even steps lie on one circle by the four: each is moved by a hair while the triangles are chosen)
function net(given, inside) {
  const points = given.map(([x, y], i) => [x + 1e-5 * (hash(i, 3.7) - 0.5), y + 1e-5 * (hash(7.1, i) - 0.5)]), flat = ([a, b, c]) => { const [p, q, r] = [given[a], given[b], given[c]]; return Math.abs((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])) < 1e-3; };
  const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]), mx = (Math.min(...xs) + Math.max(...xs)) / 2, my = (Math.min(...ys) + Math.max(...ys)) / 2, w = 20 * Math.max(Math.max(...xs) - mx, Math.max(...ys) - my), all = [...points, [mx - w, my - w], [mx + w, my - w], [mx, my + w]], n = points.length;
  const ring = (a, b, c) => { const [p, q, r] = [all[a], all[b], all[c]], bx = q[0] - p[0], by = q[1] - p[1], cx = r[0] - p[0], cy = r[1] - p[1], d = 2 * (bx * cy - by * cx), x = (cy * (bx * bx + by * by) - by * (cx * cx + cy * cy)) / d, y = (bx * (cx * cx + cy * cy) - cx * (bx * bx + by * by)) / d; return { t: d > 0 ? [a, b, c] : [a, c, b], x: p[0] + x, y: p[1] + y, r: x * x + y * y }; };
  let open = [ring(n, n + 1, n + 2)]; const done = [], order = points.map((unused, i) => i).sort((a, b) => xs[a] - xs[b] || ys[a] - ys[b]);
  for (const i of order) {
    const [x, y] = all[i], edges = new Map(), keep = [];
    for (const c of open) { const dx = x - c.x; if (dx > 0 && dx * dx > c.r) { done.push(c); continue; } if (dx * dx + (y - c.y) ** 2 - c.r > 1e-9) { keep.push(c); continue; } for (const [a, b] of [[c.t[0], c.t[1]], [c.t[1], c.t[2]], [c.t[2], c.t[0]]]) { const k = a < b ? `${a},${b}` : `${b},${a}`; if (edges.has(k)) edges.delete(k); else edges.set(k, [a, b]); } }
    open = keep; for (const [a, b] of edges.values()) { const [p, q] = [all[a], all[b]]; if (Math.abs((q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0])) > 1e-9) open.push(ring(a, b, i)); }
  }
  return [...done, ...open].map((c) => c.t).filter((t) => t.every((k) => k < n) && !flat(t) && inside((all[t[0]][0] + all[t[1]][0] + all[t[2]][0]) / 3, (all[t[0]][1] + all[t[1]][1] + all[t[2]][1]) / 3));
}
const within = (ring, x, y) => { let odd = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) if ((ring[i][1] > y) !== (ring[j][1] > y) && x < (ring[j][0] - ring[i][0]) * (y - ring[i][1]) / (ring[j][1] - ring[i][1]) + ring[i][0]) odd = !odd; return odd; };
// how far a point is from the nearest of some rings, which ring that is, and where along it
const nearest = (rings, x, y) => { let best = [Infinity, 0, 0]; rings.forEach((ring, k) => { let run = 0; for (let i = 0, n = ring.length; i < n; i++) { const [ax, ay] = ring[i], q = ring[(i + 1) % n], bx = q[0] - ax, by = q[1] - ay, l = Math.hypot(bx, by), t = Math.max(0, Math.min(1, ((x - ax) * bx + (y - ay) * by) / (l * l || 1))), d = Math.hypot(x - ax - t * bx, y - ay - t * by); if (d < best[0]) best = [d, k, run + t * l]; run += l; } }); return best; };
const far = (rings, x, y) => nearest(rings, x, y)[0];
const even = (ring, step) => { const out = []; ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / step)); for (let k = 0; k < n; k++) out.push([p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]); }); return out; };

// ---- a soft pad: foam under a cloth, an outline (with openings), flat below, its sides upright, its top full and creased ----
// base: the height it lies at; under(u, v): how much higher its under side is where something stands there; high: its own height; wall: how high
// its sides stand before the top rounds in; round: how far that rounding reaches; crown: how much fuller the middle is than the rounding's end, reached
// over `reach` mm; creases: how deep the cloth's folds are; corners: the places [u, v] where the cloth is folded round a corner; folds: the long soft
// folds across it, [[u, v], [u, v], depth, width] each; press(u, v): how far something pushes it down there; lean(u, v): [du, dv], how far the pad leans
// there, a millimetre of its height; seed: which folds.
// (2027-01-18: thick, with a crown and puffed edges, as in the photographs. Before, it was a flat plate with a small rounding.)
export function pad(outline, openings, { base, under = () => 0, bumps = [], high, wall = high / 2, round = 20, crown = 0, reach = 45, creases = 1, corners = [], folds = [], press = () => 0, lean = null, seed = 0, step = 8 }) {
  const ccw = (r) => (area(r) < 0 ? [...r].reverse() : r), border = [ccw(even(outline, 4)), ...openings.map((r) => ccw(even(r, 3.2)).reverse())], inside = (x, y) => within(border[0], x, y) && !border.slice(1).some((r) => within(r, x, y));
  const points = border.flat(), rim = points.length, shoulders = [0.02, 0.08, 0.18, 0.32, 0.5, 0.72, 1].map((k) => k * round), band = 14; for (let d = round + 6; d < 40; d += 6.5) shoulders.push(d);
  for (const d of shoulders) for (const ring of border) ring.forEach((p, i) => { const a = ring[(i + ring.length - 1) % ring.length], b = ring[(i + 1) % ring.length], t = unit([b[0] - a[0], b[1] - a[1]]), q = [p[0] - t[1] * d, p[1] + t[0] * d]; if (inside(...q) && far(border, ...q) > d * 0.97) points.push(q); });
  const xs = border[0].map((p) => p[0]), ys = border[0].map((p) => p[1]), low = [Math.min(...xs), Math.min(...ys)], top_ = [Math.max(...xs), Math.max(...ys)];
  const scatter = (all, gap, border_, keep) => { for (let y = low[1], row = 0; y < top_[1]; y += gap * 0.87, row++) for (let x = low[0] + (row % 2) * gap / 2; x < top_[0]; x += gap) if (inside(x, y) && far(border, x, y) > border_ && keep(x, y)) all.push([x + 0.1 * gap * (hash(x, y) - 0.5), y + 0.1 * gap * (hash(y, x) - 0.5)]); };
  scatter(points, step, Math.max(shoulders.at(-1), round) + band / 3, () => true);
  // (a point too near a side of the border would take that side out of the net: none inside the circle over it; and at a round corner the rows run together)
  const sides = border.flatMap((ring) => ring.map((p, i) => { const q = ring[(i + 1) % ring.length]; return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, ((q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2) / 4 * 1.0001]; })), clear = (all) => { for (let i = all.length - 1; i >= rim; i--) if (sides.some(([x, y, r]) => (all[i][0] - x) ** 2 + (all[i][1] - y) ** 2 < r)) all.splice(i, 1); const seen = new Set(); for (let i = 0; i < all.length; i++) { const [a, b] = all[i].map((x) => Math.floor(x / 0.5)); if (i >= rim && [0, 1, 2, 3, 4, 5, 6, 7, 8].some((k) => seen.has(`${a + k % 3 - 1},${b + Math.floor(k / 3) - 1}`) )) { all.splice(i--, 1); continue; } seen.add(`${a},${b}`); } return all; };
  clear(points);
  // How far in a place is, without the mitre lines the plain distance has at corners: every piece of the border counts, the near ones most
  // (beside a straight edge it is the distance itself).
  const pieces = border.flatMap((ring) => ring.map((p, i) => { const q = ring[(i + 1) % ring.length]; return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.hypot(q[0] - p[0], q[1] - p[1])]; }));
  const soften = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const inward = (u, v, d) => { if (d < 3) return d; let sum = 0; for (const [x, y, l] of pieces) sum += l / ((u - x) ** 2 + (v - y) ** 2) ** 2; const own = (sum * 2 / Math.PI) ** (-1 / 3); return d + (Math.min(own, d) - d) * soften(3, 8, d); };
  // the folds that run in from the sides: where along the border, how deep, wide and long, and which way each leans
  const runs = border.map((ring, k) => { const long = ring.reduce((sum, p, i) => sum + Math.hypot(ring[(i + 1) % ring.length][0] - p[0], ring[(i + 1) % ring.length][1] - p[1]), 0), list = []; for (let at = 9, i = 0; at < long - 9; i++) { const h = (n) => hash(i * 1.7 + 31 * k + n, seed * 3.1 + n); list.push([at, 0.35 + 1.15 * h(1) ** 1.6, 5.5 + 5.5 * h(2), 13 + 30 * h(3), 0.9 * (h(4) - 0.5)]); at += 17 + 44 * h(5); } return { long, list }; });
  // across a fold: a soft hollow with the cloth a little full on both its sides
  const hollow = (x) => 0.42 * Math.exp(-(((Math.abs(x) - 1.75) / 0.85) ** 2)) - Math.exp(-x * x);
  const height = (u, v) => {
    const [d, ring, along] = nearest(border, u, v), own = inward(u, v, d), s = Math.min(1, own / round), shoulder = (1 - (1 - s) ** 2.3) ** 0.55, full = 1 - Math.exp(-Math.max(0, own - 0.45 * round) / reach), x = u + 31 * seed, y = v - 17 * seed;
    const swell = 1.3 * (noise(x * 0.0125, y * 0.0155) - 0.5) + 0.7 * (noise(x * 0.027 + 9, y * 0.03) - 0.5);
    let fold = 0;
    if (d < 75) { const { long, list } = runs[ring], calm = soften(0.55, 0.9, own / Math.max(d, 0.1)); for (const [at, deep, wide, far_, way] of list) { let off = along - at - way * d - 2.5 * (noise(d * 0.09, at) - 0.5); off -= long * Math.round(off / long); const w = wide * (1 + 0.012 * d); if (Math.abs(off) < 4 * w) fold += calm * deep * hollow(off / w) * soften(-2, 7, d) * Math.exp(-((d / far_) ** 2)); } }
    for (const [cu, cv, on] of corners) { const r = Math.hypot(u - cu, v - cv); if (r > 75) continue; const a = Math.atan2(v - cv, u - cu) - on; for (const [way, deep] of [[-0.42, 1.5], [0.1, 1], [0.5, 1.7]]) { const off = r * Math.sin(a - way - 0.12 * Math.sin(seed + 3 * way)); if (Math.cos(a - way) > 0) fold += deep * hollow(off / (4 + 0.13 * r)) * soften(4, 16, r) * Math.exp(-((r / 38) ** 2)); } }
    for (const [[au, av], [bu, bv], deep, wide] of folds) { const lu = bu - au, lv = bv - av, l = Math.hypot(lu, lv), t = ((u - au) * lu + (v - av) * lv) / (l * l), off = ((u - au) * lv - (v - av) * lu) / l + 0.09 * l * Math.sin(2.6 * t + deep) + 7 * (noise(t * 3.1, seed + deep) - 0.5); if (t > 0 && t < 1) fold += deep * hollow(off / wide) * soften(0, 0.35, t) * soften(0, 0.45, 1 - t); }
    return Math.max(wall * 0.6, wall + (high - wall) * shoulder + crown * full + creases * (shoulder * swell * soften(0, 1, s) + (0.3 + 0.7 * shoulder) * fold) - press(u, v) * shoulder);
  };
  const position = [], normal = [], uv = [], index = [], tops = points.map(([u, v], i) => (i < rim ? wall : height(u, v)));
  const leant = (u, v, h) => { const [a, b] = lean ? lean(u, v) : [0, 0]; return [u + a * h, v + b * h, base + h]; };
  const outward = []; { let at = 0; for (const ring of border) { ring.forEach((p, i) => { const a = ring[(i + ring.length - 1) % ring.length], b = ring[(i + 1) % ring.length], t = unit([b[0] - a[0], b[1] - a[1]]); outward[at + i] = [t[1], -t[0], 0]; }); at += ring.length; } }
  const triangles = net(points, inside), P = points.map(([u, v], i) => leant(u, v, tops[i])), sum = points.map(() => [0, 0, 0]);
  for (const [a, b, c] of triangles) { const m = cross(minus(P[b], P[a]), minus(P[c], P[a])); for (const i of [a, b, c]) sum[i] = add(sum[i], m); }
  // (a point's normal is its height's own slope, not that of the triangles round it: light runs over the cloth without their pattern)
  const slope = ([u, v]) => { const e = 1.2, by = (a, b) => (inside(u + a, v + b) ? height(u + a, v + b) : null), one = (p, q) => { const h = p !== null && q !== null ? 0 : height(u, v); return p === null && q === null ? 0 : p === null ? (h - q) / e : q === null ? (p - h) / e : (p - q) / (2 * e); }; return unit([-one(by(e, 0), by(-e, 0)), -one(by(0, e), by(0, -e)), 1]); };
  P.forEach((p, i) => { position.push(...p); normal.push(...(i < rim ? unit(add(unit(sum[i]), scale(outward[i], 1.6))) : slope(points[i]))); uv.push(...points[i]); });
  for (const t of triangles) index.push(...t);
  // below: flat but for what stands under it, on fewer points
  const floor = points.slice(0, rim); scatter(floor, 26, 8, (x, y) => !bumps.some(([a, b, r]) => Math.hypot(x - a, y - b) < r + 6)); for (const [a, b, r] of bumps) for (const k of [0, 0.35, 0.6, 0.8, 1]) for (let i = 0; i < (k ? 14 : 1); i++) { const t = 2 * Math.PI * (i + 3 * k) / 14, q = [a + k * r * Math.cos(t), b + k * r * Math.sin(t)]; if (inside(...q)) floor.push(q); }
  clear(floor); const from = position.length / 3; for (const [u, v] of floor) { const h = under(u, v); position.push(...leant(u, v, h)); normal.push(0, 0, -1); uv.push(u, v); } for (const [a, b, c] of net(floor, inside)) index.push(from + a, from + c, from + b);
  // the sides: two bands, so that they too are a little full; the cloth's pattern runs on over the edge
  let at = 0; for (const ring of border) { const start = position.length / 3, share = [0, 0.4, 1]; ring.forEach((p, i) => { const o = outward[at + i], h1 = tops[at + i], h0 = under(...p); share.forEach((k, r) => { const h = h0 + k * (h1 - h0), q = leant(...p, h), full = r === 1 ? 1.1 : 0; position.push(q[0] + o[0] * full, q[1] + o[1] * full, q[2]); normal.push(...unit(add(o, [0, 0, (k - 0.5) * 0.9]))); uv.push(p[0] + o[0] * (h1 - h), p[1] + o[1] * (h1 - h)); }); });
    ring.forEach((unused, i) => { const j = (i + 1) % ring.length; for (let r = 0; r < 2; r++) { const [a, b, c, d] = [start + 3 * i + r, start + 3 * j + r, start + 3 * j + r + 1, start + 3 * i + r + 1]; index.push(a, b, c, a, c, d); } }); at += ring.length; }
  return { position, normal, uv, index };
}

// ---- a hook-and-loop strip lying on a face: middle, half length and half width, its way, from height w0 to w1 ----
export function strip([u, v], halfLong, halfWide, degrees, w0, w1) {
  const c = Math.cos(degrees * Math.PI / 180), s = Math.sin(degrees * Math.PI / 180), rows = [];
  const pieces = 8; for (let k = 0; k <= pieces; k++) { const t = -halfLong + 2 * halfLong * k / pieces; rows.push({ at: [u + c * t, v + s * t, (w0 + w1) / 2], x: [-s, c, 0], y: [0, 0, 1] }); }
  const h = (w1 - w0) / 2, r = Math.min(0.5, h), section = [[-halfWide, -h], [halfWide, -h], [halfWide, h - r], [halfWide - r, h], [-halfWide + r, h], [-halfWide, h - r]], mesh = sweep(dot(cross(rows[0].x, rows[0].y), [c, s, 0]) < 0 ? rows.reverse() : rows, section, { crease: 30 });
  for (let i = 0; i < mesh.position.length / 3; i++) { const du = mesh.position[3 * i] - u, dv = mesh.position[3 * i + 1] - v; mesh.uv[2 * i] = c * du + s * dv; mesh.uv[2 * i + 1] = -s * du + c * dv; }
  return mesh;
}
