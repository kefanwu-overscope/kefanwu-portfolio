// The body: one closed skin with its pockets, slot, drilled ways and string holes. Each piece is { position, normal, uv, index }; uv.x is 1 on
// what the masks kept bare (pockets and holes), 0 where the coats lie. Normals are exact (flat faces, the edge's own round).
import { ShapeUtils, Vector2 } from '../../vendor/three/0.185.0/build/three.module.js';
import { BACK, BORES, BRIDGE_SCREWS, EDGE, NECK_SCREWS, POCKETS, POCKET_END, POCKET_FLOOR, ROUND, STRING_HOLES, TONGUE, TOP, pocketHalf as half } from '../../telecaster-frame-20261229.js';
import { circle } from '../scanner-20261223/mesh.mjs';

const area = (loop) => loop.reduce((s, p, i) => { const q = loop[(i + 1) % loop.length]; return s + (p[0] * q[1] - q[0] * p[1]) / 2; }, 0);
const wound = (loop, sense) => (Math.sign(area(loop)) === sense ? loop : loop.slice().reverse());
const triangulate = (outline, holes) => { const v = (l) => l.map(([x, y]) => new Vector2(x, y)); return { points: [outline, ...holes].flat(), triangles: ShapeUtils.triangulateShape(v(outline), holes.map(v)) }; };
export class Skin {
  constructor() { this.position = []; this.normal = []; this.uv = []; this.index = []; }
  point(p, n, bare) { this.position.push(...p); this.normal.push(...n); this.uv.push(bare, 0); return this.position.length / 3 - 1; }
  flat(outline, holes, z, up, bare = 0) { // a level face with holes, looking up (1) or down (-1)
    const { points, triangles } = triangulate(outline, holes), base = points.map(([x, y]) => this.point([x, y, z], [0, 0, up], bare));
    for (const t of triangles) { const P = t.map((i) => points[i]); this.index.push(...(Math.sign(area(P)) === up ? t : [t[0], t[2], t[1]]).map((i) => base[i])); }
  }
  grid(rows, closed) { // rows of [point, normal, bare]; faces look along their normals
    const id = rows.map((row) => row.map(([p, n, b]) => this.point(p, n, b)));
    for (let r = 0; r + 1 < rows.length; r++) for (let i = 0; i < rows[r].length - (closed ? 0 : 1); i++) { const j = (i + 1) % rows[r].length; this.face([id[r][i], id[r][j], id[r + 1][j]]); this.face([id[r][i], id[r + 1][j], id[r + 1][i]]); }
  }
  face(t) { // turned so that it looks along its corners' normals; dropped when it has closed up
    const P = t.map((i) => this.position.slice(3 * i, 3 * i + 3)), u = P[1].map((v, k) => v - P[0][k]), w = P[2].map((v, k) => v - P[0][k]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    if (Math.hypot(...n) < 1e-7) return;
    const m = t.reduce((s, i) => s + n[0] * this.normal[3 * i] + n[1] * this.normal[3 * i + 1] + n[2] * this.normal[3 * i + 2], 0); this.index.push(...(m >= 0 ? t : [t[0], t[2], t[1]]));
  }
  // An upright wall along a line of points between two heights, with holes given as loops of [s along the line, z]. side: 1 looks to the line's right.
  wall(line, z0, z1, { side = 1, bare = 0, holes = [], normals = null } = {}) {
    const s = [0]; for (let i = 1; i < line.length; i++) s.push(s[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
    const own = normals || line.map((p, i) => normalAt(line, i, side)), at = (d) => { let i = s.findIndex((v) => v >= d - 1e-9); i = Math.max(1, i < 0 ? s.length - 1 : i); const f = (d - s[i - 1]) / (s[i] - s[i - 1] || 1), mix = (a, b) => a + (b - a) * f; return { p: [mix(line[i - 1][0], line[i][0]), mix(line[i - 1][1], line[i][1])], n: (() => { const m = [mix(own[i - 1][0], own[i][0]), mix(own[i - 1][1], own[i][1])], l = Math.hypot(...m) || 1; return [m[0] / l, m[1] / l, 0]; })() }; };
    let i = 0;
    const strip = (a, b) => { if (b > a) this.grid([z0, z1].map((z) => line.slice(a, b + 1).map((p, k) => [[p[0], p[1], z], [own[a + k][0], own[a + k][1], 0], bare]))); };
    const spans = []; // the pieces of the wall round each hole; holes that share a piece are cut out of it together
    for (const hole of holes.slice().sort((a, b) => Math.min(...a.map((p) => p[0])) - Math.min(...b.map((p) => p[0])))) {
      const from = Math.min(...hole.map((p) => p[0])) - 0.4, to = Math.max(...hole.map((p) => p[0])) + 0.4; let a = s.findLastIndex((v) => v <= from), b = s.findIndex((v) => v >= to);
      a = Math.max(0, a); if (b < 0) b = s.length - 1;
      const before = spans.at(-1); if (before && a < before.b) { before.b = Math.max(before.b, b); before.own.push(hole); } else spans.push({ a, b, own: [hole] });
    }
    for (const { a, b, own: cut } of spans) {
      strip(i, a); i = b;
      const span = s.slice(a, b + 1), outline = [...span.map((v) => [v, z0]), ...span.slice().reverse().map((v) => [v, z1])], { points, triangles } = triangulate(outline, cut), base = points.map(([d, z]) => { const { p, n } = at(d); return this.point([p[0], p[1], z], n, bare); });
      for (const t of triangles) this.face(t.map((k) => base[k]));
    }
    strip(i, line.length - 1);
  }
}
const normalAt = (line, i, side) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [side * (b[1] - a[1]) / d, -side * (b[0] - a[0]) / d, 0]; };
// Where a drilled way meets an upright wall: a loop of [s, z] on the wall, and the same points in space.
export function meets(line, { from, to, z, r }, last, n = 28) {
  const d = [to[0] - from[0], to[1] - from[1]], L = Math.hypot(...d), u = [d[0] / L, d[1] / L], v = [-u[1], u[0]], loop = [], points = [];
  const s = [0]; for (let i = 1; i < line.length; i++) s.push(s[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  for (let k = 0; k < n; k++) {
    const a = 2 * Math.PI * k / n, side = r * Math.cos(a), h = z + r * Math.sin(a); let best = null;
    for (let i = 1; i < line.length; i++) { // the ray p = from + v side + u t against each piece of the line
      const [ax, ay] = line[i - 1], e = [line[i][0] - ax, line[i][1] - ay], o = [from[0] + v[0] * side - ax, from[1] + v[1] * side - ay], det = u[0] * -e[1] + u[1] * e[0]; if (Math.abs(det) < 1e-9) continue;
      const t = (-o[0] * -e[1] + -o[1] * e[0]) / det, f = (u[0] * -o[1] - u[1] * -o[0]) / det; if (t < 0 || f < -1e-6 || f > 1 + 1e-6) continue;
      if (best === null || (last ? t > best.t : t < best.t)) best = { t, s: s[i - 1] + f * (s[i] - s[i - 1]) };
    }
    if (!best) throw new Error('a drilled way misses its wall');
    loop.push([best.s, h]); points.push([from[0] + v[0] * side + u[0] * best.t, from[1] + v[1] * side + u[1] * best.t, h]);
  }
  return { loop, points, inward: points.map((unused, k) => { const a = 2 * Math.PI * k / n; return [-v[0] * Math.cos(a), -v[1] * Math.cos(a), -Math.sin(a)]; }) };
}
const closed = (loop) => [...loop, loop[0]];
export function body({ round = ROUND, steps = 5 } = {}) {
  const skin = new Skin(), line = EDGE, n = line.length;
  // how round the edge is along the way: it runs out toward the pocket's high side, where the wood ends in a thin tip
  const along = [0]; for (let i = 1; i < n; i++) along.push(along[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const r = along.map((s) => round * Math.min(1, Math.max(0, (along[n - 1] - s) / 24))), normals = line.map((p, i) => normalAt(line, i, 1)), inside = normals.map((v, i) => (i === 0 ? [1, 0, 0] : v));
  const rows = (top, list, R, N, IN) => Array.from({ length: steps + 1 }, (unused, k) => { const a = Math.PI / 2 * k / steps; return list.map((p, i) => [[p[0] - IN[i][0] * R[i] * (1 - Math.cos(a)), p[1] - IN[i][1] * R[i] * (1 - Math.cos(a)), top * (TOP - R[i] * (1 - Math.sin(a)))], [N[i][0] * Math.cos(a), N[i][1] * Math.cos(a), top * Math.sin(a)], 0]); });
  const jack = meets(line, BORES.jack, false), cavityNear = meets(closed(POCKETS.controls.loop), BORES.jack, false);
  skin.grid(rows(1, line, r, normals, inside));
  // the upper half of the edge's wall and the lower are one: from the lower round to the upper one
  const low = BACK + round, high = TOP - round;
  skin.wall(line, low, high, { holes: [jack.loop], normals });
  // (where the edge is less round its wall is taller: thin strips above it)
  skin.grid([high, null].map((z) => line.map((p, i) => [[p[0], p[1], z ?? TOP - r[i]], normals[i], 0])));
  // the tongue under the neck pocket, and the lower round all the way about
  const about = [...line, ...TONGUE], R2 = about.map(() => round), N2 = about.map((p, i) => { const a = about[(i + about.length - 1) % about.length], b = about[(i + 1) % about.length], d = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / d, -(b[0] - a[0]) / d, 0]; });
  const ring = rows(-1, about, R2, N2, N2); skin.grid(ring.map((row) => [...row, row[0]]));
  const tongue = [line[n - 1], ...TONGUE, line[0]]; skin.wall(tongue, low, POCKET_FLOOR, { normals: [N2[n - 1], ...TONGUE.map((p, k) => N2[n + k]), N2[0]] });
  // the back
  const holes = [...STRING_HOLES.map(([x, y]) => circle(x, y, 4.2, 20)), ...NECK_SCREWS.map(([x, y]) => circle(x, y, 2.4, 14))];
  skin.flat(ring.at(-1).map(([p]) => p.slice(0, 2)), holes, BACK, -1);
  // the front, round its pockets
  const top = rows(1, line, r, normals, inside).at(-1).map(([p]) => p.slice(0, 2));
  const front = [...top, [line[n - 1][0], -half(line[n - 1][0])], [POCKET_END, -half(POCKET_END)], [POCKET_END, half(POCKET_END)]], loops = Object.values(POCKETS).map((p) => p.loop), small = [...STRING_HOLES.map(([x, y]) => circle(x, y, 1.7, 14)), ...BRIDGE_SCREWS.map(([x, y]) => circle(x, y, 1.3, 10))];
  skin.flat(wound(front, 1), [...loops, ...small], TOP, 1);
  // the neck pocket: its walls look into it, its floor runs out on the tongue
  const walls = [[line[0][0], half(line[0][0])], [POCKET_END, half(POCKET_END)], [POCKET_END, -half(POCKET_END)], [line[n - 1][0], -half(line[n - 1][0])], line[n - 1]];
  // (the low side's wall ends in the edge's own round)
  const bend = rows(1, line, r, normals, inside).map((row) => row[0][0]).map(([x, , z]) => [x, z]), side = triangulate([[POCKET_END, POCKET_FLOOR], [line[0][0], POCKET_FLOOR], ...bend, [POCKET_END, TOP]], []), foot = side.points.map(([x, z]) => skin.point([x, half(x), z], [0, -1, 0], 1));
  for (const t of side.triangles) skin.face(t.map((k) => foot[k]));
  for (let i = 2; i < walls.length; i++) { const [a, b] = [walls[i - 1], walls[i]], d = Math.hypot(b[0] - a[0], b[1] - a[1]), N = [-(b[1] - a[1]) / d, (b[0] - a[0]) / d, 0]; skin.wall([a, b], POCKET_FLOOR, TOP, { bare: 1, normals: [N, N] }); }
  const corner = [line[n - 1][0], -half(line[n - 1][0])]; // (beside the neck the floor runs out to the edge: a small corner of it is seen, and has the coats)
  skin.flat(wound([...TONGUE, line[0], [POCKET_END, half(POCKET_END)], [POCKET_END, -half(POCKET_END)], corner], 1), NECK_SCREWS.map(([x, y]) => circle(x, y, 2.4, 14)), POCKET_FLOOR, 1, 1);
  skin.flat(wound([line[n - 1], TONGUE[0], corner], 1), [], POCKET_FLOOR, 1);
  // pockets
  const drilled = Object.fromEntries(Object.keys(POCKETS).map((k) => [k, []]));
  for (const bore of Object.values(BORES)) {
    const a = bore.between[0] === 'edge' ? jack : meets(closed(wound(POCKETS[bore.between[0]].loop, 1)), bore, false), b = bore.between[1] === 'controls' ? cavityNear : meets(closed(wound(POCKETS[bore.between[1]].loop, 1)), bore, false);
    if (bore.between[0] !== 'edge') drilled[bore.between[0]].push(a.loop); drilled[bore.between[1]].push(b.loop);
    skin.grid([a, b].map((end) => [...end.points.map((p, k) => [p, end.inward[k], 1]), [end.points[0], end.inward[0], 1]]));
  }
  for (const [name, { loop, floor }] of Object.entries(POCKETS)) { const line2 = closed(wound(loop, 1)), m = line2.length - 1, N = line2.map((unused, i) => { const a = line2[(i + m - 1) % m], b = line2[(i + 1) % m], d = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / d, (b[0] - a[0]) / d, 0]; }); skin.wall(line2, floor, TOP, { bare: 1, normals: N, holes: drilled[name] }); skin.flat(wound(loop, 1), [], floor, 1, 1); }
  // small holes, right through (the strings') or down into the wood
  const tube = (x, y, r1, z0, z1, m) => { const c = circle(x, y, r1, m); skin.grid([z0, z1].map((z) => [...c, c[0]].map((p) => [[p[0], p[1], z], [(x - p[0]) / r1, (y - p[1]) / r1, 0], 1]))); };
  for (const [x, y] of STRING_HOLES) { tube(x, y, 1.7, 0, TOP, 14); tube(x, y, 4.2, BACK, 0, 20); skin.flat(circle(x, y, 4.2, 20), [circle(x, y, 1.7, 14)], 0, -1, 1); }
  for (const [x, y] of BRIDGE_SCREWS) { tube(x, y, 1.3, TOP - 14, TOP, 10); skin.flat(circle(x, y, 1.3, 10), [], TOP - 14, 1, 1); }
  for (const [x, y] of NECK_SCREWS) tube(x, y, 2.4, BACK, POCKET_FLOOR, 14);
  return skin;
}
