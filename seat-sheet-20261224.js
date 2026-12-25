// The Mk.7 seat as one sheet: its flat blank, and the one function that folds it. No file access, no drawing.
//
//   const sheet = seatSheet();                                 the blank's mesh, in its own flat coordinates
//   foldSheet(sheet, { bends: { ear: 0.4, pan: 1 } })          → { position, normal }: 0 flat, 1 as in the finished seat
//
// The blank was worked out from the seat's CAD solid: every bend unrolled about its own axis on the sheet's middle surface, whose
// length a bend does not change. So the fold is exact at any amount and in any order: a flat panel stays flat, a bend is always a
// piece of a round cylinder, its angle falls as its radius grows and its width along the sheet stays what it is. The same amounts give
// the same numbers whichever way they were reached. tools/seat-mk7-20261224/check.mjs measures all of that.
//
// Flat coordinates [u, v]: u across the seat, to the driver's left; v up the back; the driver's side faces up. Lengths are the model's
// own, as in the seat's package. Names of sides are the driver's: `earL` is the ear at the driver's left; `ear` means both.
import { ShapeUtils, Vector2 } from './vendor/three/0.185.0/build/three.core.js';

// The middle radius of every bend, from the CAD, and the two faces' beside it. How far the faces stand apart is chosen for showing: it is no
// measure of the real sheet, which the owner has not given.
const BEND = 0.0171605, DRAWN = 0.0022;
export const ROLL = Object.freeze([BEND - DRAWN, BEND, BEND + DRAWN]);
const FACE = (ROLL[2] - ROLL[0]) / 2;

// Where the flat coordinates of the back stand in the finished seat: origin, and the ways of u, v and the driver's side.
export const BACK_PLACE = Object.freeze([[0, -1, 0], [0.68748178, 0, 0.72620163], [-0.72620163, 0, 0.68748178], [-0.025582, 0, 0.240807]].map(Object.freeze));

// ---- the panels of the left half (u > 0; the right half mirrors it). A point, or a curve [c1, c2, end] from the point before ----
const EDGE = 0.735456;
const HALF = {
  back: [[EDGE, -0.286471], [EDGE, 0.035742], [EDGE, 0.797648], [EDGE, 0.812912], [EDGE, 2.049769]],
  pan: [[EDGE, -1.469143], [EDGE, -0.921451], [EDGE, -0.301823]],
  head: [[EDGE, 2.062777], [EDGE, 2.06843], [0.714392, 2.081629], [0.255558, 2.08163], [0.252878, 2.087443, 0.250952, 2.093493, 0.249779, 2.099784], [0.221412, 2.242746], [0.210902, 2.280565, 0.187269, 2.299689, 0.150513, 2.300118]],
};
const SIDE = {
  wing: [[0.748934, 0.812912], [0.827332, 0.812912], [1.192713, 1.116676], [1.192713, 1.788914], [1.192713, 1.805716], [0.748934, 2.051934], [0.748934, 2.049769]],
  ear: [[1.209186, 1.116676], [1.391859, 1.116676], [1.461454, 1.129256, 1.4991, 1.171846, 1.504796, 1.244445], [1.504796, 1.48842], [1.503959, 1.572987, 1.474725, 1.63838, 1.417094, 1.684599], [1.314786, 1.738652], [1.209186, 1.785814]],
  wingLip: [[1.197799, 1.814882], [1.200301, 1.813494], [1.2095, 1.8084, 1.2205, 1.8311, 1.21, 1.836889], [0.757543, 2.087918], [0.745335, 2.065916], [0.754018, 2.0611]],
  hip: [[0.762412, 0.051877], [0.850987, 0.143695, 0.956376, 0.15855, 1.07858, 0.096442], [1.14008, 0.174292], [0.76306, 0.773254], [0.762412, 0.774282]],
  hipLip: [[1.156557, 0.184663], [1.178293, 0.198345], [1.20468, 0.214954], [0.833652, 0.804396], [0.780382, 0.782278]],
  hipEnd: [[1.181069, 0.195137], [1.21549, 0.16795], [1.228937, 0.176413], [1.206912, 0.211406]],
  arch: [[0.762412, -1.469143], [0.959903, -1.469143], [1.249927, -1.307, 1.396168, -1.055004, 1.356676, -0.691739], [1.356676, -0.313076], [1.356676, -0.310694], [1.259, -0.310694], [1.259, -0.313617], [1.274754, -0.681038, 1.110466, -0.884327, 0.762412, -0.920053]],
  archLip: [[1.373149, -0.680387], [1.394214, -0.648821, 1.413931, -0.616434, 1.432301, -0.583226], [1.432301, -0.327052], [1.373149, -0.314679]],
};
// The bends: the line where the parent panel ends, from a to b, and the way the bend goes on from there; its angle in degrees, and
// whether it closes toward the driver (1) or away (-1).
const BENDS = [
  { name: 'pan', of: 'back', a: [-EDGE, -0.286471], b: [EDGE, -0.286471], degrees: 51.255675, way: 1 },
  { name: 'head', of: 'back', a: [EDGE, 2.049769], b: [-EDGE, 2.049769], degrees: 43.431099, way: 1 },
  { name: 'wing', of: 'back', a: [EDGE, 2.049769], b: [EDGE, 0.812912], degrees: 45, way: 1 },
  { name: 'ear', of: 'wing', a: [1.192713, 1.788914], b: [1.192713, 1.116676], degrees: 55, way: 1, ends: [[1.209186, 1.785814], [1.209186, 1.116676]] },
  { name: 'wingLip', of: 'wing', a: [0.748934, 2.051934], b: [1.192713, 1.805716], degrees: 35, way: 1 },
  { name: 'hip', of: 'back', a: [EDGE, 0.797648], b: [EDGE, 0.035742], degrees: 90, way: 1, ends: [[0.762412, 0.774282], [0.762412, 0.051877]] },
  { name: 'hipLip', of: 'hip', a: [0.76306, 0.773254], b: [1.14008, 0.174292], degrees: 65, way: -1, ends: [[0.780382, 0.782278], [1.156557, 0.184663]] },
  { name: 'hipEnd', of: 'hipLip', a: [1.20468, 0.214954], b: [1.178293, 0.198345], degrees: 14, way: 1, ends: [[1.206912, 0.211406], [1.181069, 0.195137]] },
  { name: 'arch', of: 'pan', a: [EDGE, -0.921451], b: [EDGE, -1.469143], degrees: 90, way: 1, ends: [[0.762412, -0.920053], [0.762412, -1.469143]] },
  { name: 'archLip', of: 'arch', a: [1.356676, -0.313076], b: [1.356676, -0.691739], degrees: 55, way: -1, ends: [[1.373149, -0.314679], [1.373149, -0.680387]] },
];
// Round openings: [u, v] of their middles; `formed`: the fourteen whose rims stand away from the driver in the finished seat.
const ROUND = 0.058836, SCREW = 0.013787, rows = [0.048695, 0.352683, 0.656672, 0.960661, 1.264649, 1.568638, 1.872626];
const HOLES = {
  back: [...rows.flatMap((v) => [[0.536367, v, ROUND, true], [-0.542303, v, ROUND, true]]), ...[0.169569, 0.483361, 0.797154, 1.110946, 1.424739, 1.738531].map((v) => [0, v, ROUND])],
  pan: [[0, -0.427768, ROUND], [0.491006, -0.565858, ROUND], [-0.489358, -0.565858, ROUND], [0, -0.646661, SCREW], [0.173348, -0.820011, SCREW], [-0.173348, -0.820011, SCREW], [0, -0.993359, SCREW]],
  head: [[0.181451, 2.167761, SCREW], [-0.181451, 2.167761, SCREW]], // (read from photographs)
  wingL: [[0.960478, 1.232504, ROUND], [0.960995, 1.479814, ROUND], [0.961501, 1.718966, ROUND]],
  wingR: [[-0.983841, 1.187187, ROUND], [-0.988952, 1.458718, ROUND], [-0.994894, 1.725673, ROUND]],
  hipL: [[0.901796, 0.300999, ROUND]], hipR: [[-0.901796, 0.300999, ROUND]],
  archL: [[0.912147, -1.309262, ROUND], [0.911463, -1.04788, ROUND], [1.20463, -0.929191, ROUND], [1.107107, -1.162421, ROUND]],
  archR: [[-0.912147, -1.309262, ROUND], [-0.911463, -1.04788, ROUND], [-1.20463, -0.929191, ROUND], [-1.107107, -1.162421, ROUND]],
};
// The belt openings in the pan, the left one (the right one mirrors it).
const WINDOW = [[0.575663, -0.769469], [0.571775, -0.711949, 0.539316, -0.680802, 0.478283, -0.676029], [0.28387, -0.665714, 0.32548, -0.907063, 0.144585, -0.907938], [0.077417, -0.929142, 0.045892, -0.975581, 0.05001, -1.047253],
  [0.05001, -1.221138], [0.056926, -1.285258, 0.095709, -1.31842, 0.166359, -1.320623], [0.440429, -1.320623], [0.526385, -1.289441, 0.571463, -1.230039, 0.575663, -1.142416]];
// The formed rim: how steep it is from the hole outward (a steep band, a shoulder, a slight dip beyond), read from the photographs.
const RIM = { steep: 0.95, dip: 0.03, from: 0.0652, to: 0.087, end: 0.108 };

const mirror = (ring) => ring.map((p) => p.map((x, k) => (k % 2 ? x : -x)));
const curve = (a, [b0, b1, c0, c1, d0, d1], n) => Array.from({ length: n }, (unused, k) => { const t = (k + 1) / n, s = 1 - t, w = [s * s * s, 3 * s * s * t, 3 * s * t * t, t * t * t]; return [w[0] * a[0] + w[1] * b0 + w[2] * c0 + w[3] * d0, w[0] * a[1] + w[1] * b1 + w[2] * c1 + w[3] * d1]; });
function drawn(path, step) { // points of a path, its curves cut into pieces of about `step` degrees of turning
  const out = [];
  for (const p of path) {
    if (p.length === 2) { out.push(p); continue; }
    const a = out.at(-1), turn = (from, to) => Math.abs(Math.atan2(from[0] * to[1] - from[1] * to[0], from[0] * to[0] + from[1] * to[1])), d = [[p[0] - a[0], p[1] - a[1]], [p[2] - p[0], p[3] - p[1]], [p[4] - p[2], p[5] - p[3]]];
    out.push(...curve(a, p, Math.max(4, Math.ceil((turn(d[0], d[1]) + turn(d[1], d[2])) * 180 / Math.PI / step))));
  }
  return out;
}
const area = (ring) => ring.reduce((sum, p, i) => { const q = ring[(i + 1) % ring.length]; return sum + (p[0] * q[1] - q[0] * p[1]) / 2; }, 0);
const counter = (ring) => (area(ring) < 0 ? [...ring].reverse() : ring);
const without = (ring) => ring.filter((p, i) => { const q = ring[(i + 1) % ring.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-6; });

// ---- triangles over rings, every one of their points used (three's own drops one in the middle of a straight side: put back) ----
export function triangles(outer, holes) {
  const all = [outer, ...holes], points = all.flat(), list = ShapeUtils.triangulateShape(outer.map((p) => new Vector2(...p)), holes.map((h) => h.map((p) => new Vector2(...p)))).map((t) => [...t]);
  for (const t of list) { const [a, b, c] = t.map((i) => points[i]); if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0) t.reverse(); }
  const has = new Set(list.flatMap(([a, b, c]) => [`${a},${b}`, `${b},${c}`, `${c},${a}`])), missing = new Map(); let at = 0;
  all.forEach((ring, k) => { const way = (area(ring) > 0) === (k === 0); ring.forEach((unused, i) => { const a = at + i, b = at + (i + 1) % ring.length, [p, q] = way ? [a, b] : [b, a]; if (!has.has(`${p},${q}`)) missing.set(p, q); }); at += ring.length; });
  const ends = new Set(missing.values());
  for (const a of missing.keys()) {
    if (ends.has(a)) continue;
    const chain = [a]; while (missing.has(chain.at(-1)) && chain.length <= missing.size) chain.push(missing.get(chain.at(-1)));
    const i = list.findIndex((t) => [0, 1, 2].some((k) => t[k] === a && t[(k + 1) % 3] === chain.at(-1)));
    if (i < 0) throw new Error('A flat shape could not be cut into triangles.');
    const apex = list[i].find((p) => p !== a && p !== chain.at(-1));
    list.splice(i, 1, ...chain.slice(1).map((p, k) => [chain[k], p, apex]));
  }
  return { points, triangles: list };
}

// ---- the bends of both sides, each after its parent ----
export const SHEET_BENDS = Object.freeze(BENDS.flatMap((bend) => {
  const { name, of, a, b, degrees, way, ends = null } = bend, angle = degrees * Math.PI / 180, width = angle * ROLL[1];
  const make = (suffix, side, turn) => {
    // `along` runs from a to b; `on` is the way the sheet goes on, square to it
    const p = [a[0] * side, a[1]], q = [b[0] * side, b[1]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), along = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], on = [-along[1] * turn, along[0] * turn];
    const far = ends ? ends.map((e) => (e[0] * side - p[0]) * along[0] + (e[1] - p[1]) * along[1]) : [0, l];
    return Object.freeze({ name: name + suffix, kind: name, of: of === 'back' || of === 'pan' ? of : of + suffix, at: p, along, on, near: [0, l], far, angle, way, width });
  };
  if (name === 'pan' || name === 'head') return [make('', 1, name === 'pan' ? -1 : -1)];
  return [make('L', 1, 1), make('R', -1, -1)];
}));
export const PANELS = Object.freeze(['back', ...SHEET_BENDS.map((b) => b.name)]);
// A bending order in which nothing meets anything (checked): the lips first, then ears and head tab, the sides, and the pan last. It is
// for showing; in which order the seat was bent is not known.
export const BEND_ORDER = Object.freeze([['wingLip', 'hipEnd', 'hipLip', 'archLip'], ['ear', 'head'], ['wing', 'hip', 'arch'], ['pan']].map(Object.freeze));

const rings = (step) => {
  const both = (half) => { const right = drawn(half, step); return without([...right, ...mirror(right).reverse()]); }, out = {};
  for (const [name, half] of Object.entries(HALF)) out[name] = counter(both(half));
  for (const [name, path] of Object.entries(SIDE)) { const ring = without(drawn(path, step)); out[`${name}L`] = counter(ring); out[`${name}R`] = counter(mirror(ring)); }
  return out;
};
const slope = (r) => { const fall = (from, to) => (r <= from ? 1 : r >= to ? 0 : 0.5 + 0.5 * Math.cos(Math.PI * (r - from) / (to - from))); return RIM.steep * fall(RIM.from, RIM.to) + RIM.dip * fall(RIM.to, RIM.end); };
const depth = (r) => { let sum = 0; const n = 64, d = (RIM.end - r) / n; for (let i = 0; i < n; i++) sum += slope(r + (i + 0.5) * d) * d; return sum; };

// The blank's mesh. Every point: flat u, v; which face (1 the driver's, -1 the other); its zone (a panel's number, or PANELS.length + a
// bend's); for a cut edge the way out of the material; how deep it lies in a formed rim, and how steeply.
// index: first the two faces, then (from `cut` on) the cut edges.
export function seatSheet({ round = 48, step = 5, across = 6, formed = true } = {}) {
  const points = [], cells = new Map(), list = [];
  // (one point a place: the panels' numbers and the bends' ends agree to a hundred thousandth, not to the last digit)
  const point = (u, v, zone, extra = null) => {
    const x = Math.round(u * 1e4), y = Math.round(v * 1e4);
    for (let i = x - 1; i <= x + 1; i++) for (let j = y - 1; j <= y + 1; j++) for (const at of cells.get(i * 1e6 + j) || []) if (Math.abs(points[at].u - u) + Math.abs(points[at].v - v) < 2e-5) return at;
    points.push({ u, v, zone, sink: 0, slope: [0, 0], ...extra });
    const cell = x * 1e6 + y; if (!cells.has(cell)) cells.set(cell, []); cells.get(cell).push(points.length - 1);
    return points.length - 1;
  };
  const outlines = rings(step), openings = { ...HOLES }, window = without(drawn(WINDOW, step));
  PANELS.forEach((name, zone) => {
    const holes = [], tris = (outer, inner) => { const { points: at, triangles: t } = triangles(outer, inner), ids = at.map(([u, v]) => point(u, v, zone)); for (const [a, b, c] of t) list.push([ids[a], ids[b], ids[c]]); };
    const plain = []; if (name === 'pan') plain.push(counter(window).reverse(), counter(mirror(window)).reverse());
    for (const [u, v, r, rim] of openings[name] || []) {
      const n = r < 0.03 ? Math.max(16, Math.round(round / 2)) : round, at = (radius) => Array.from({ length: n }, (unused, k) => { const a = 2 * Math.PI * (k + 0.5) / n; return [u + radius * Math.cos(a), v + radius * Math.sin(a)]; });
      if (!rim || !formed) { plain.push(at(r).reverse()); continue; }
      const radii = [r, 0.0622, RIM.from, 0.0684, 0.0716, 0.0747, 0.0778, 0.081, 0.084, RIM.to, 0.0945, RIM.end];
      const loops = radii.map((radius) => at(radius).map(([x, y], k) => { const a = 2 * Math.PI * (k + 0.5) / n, s = slope(radius); return point(x, y, zone, { sink: depth(radius), slope: [s * Math.cos(a), s * Math.sin(a)] }); }));
      for (let i = 0; i + 1 < loops.length; i++) for (let k = 0; k < n; k++) { const l = (k + 1) % n, [a, b, c, d] = [loops[i][k], loops[i + 1][k], loops[i + 1][l], loops[i][l]]; list.push([a, b, c], [a, c, d]); }
      plain.push(at(RIM.end).reverse());
    }
    holes.push(...plain); tris(outlines[name], holes);
  });
  SHEET_BENDS.forEach((bend, k) => {
    const zone = PANELS.length + k, on = (l, s) => point(bend.at[0] + bend.along[0] * l + bend.on[0] * s, bend.at[1] + bend.along[1] * l + bend.on[1] * s, zone);
    const count = Math.max(2, Math.ceil(across * bend.angle / (Math.PI / 2))), row = (i) => { const t = i / count, mix = (e) => bend.near[e] + (bend.far[e] - bend.near[e]) * t; return [on(mix(0), t * bend.width), on(mix(1), t * bend.width)]; };
    const flip = bend.along[0] * bend.on[1] - bend.along[1] * bend.on[0] < 0;
    for (let i = 0; i < count; i++) { const [a, b] = row(i), [d, c] = row(i + 1); for (const t of [[a, b, c], [a, c, d]]) list.push(flip ? [t[0], t[2], t[1]] : t); }
  });
  // the free sides: each once only, the material at their left
  const sides = new Map(); for (const [a, b, c] of list) for (const [p, q] of [[a, b], [b, c], [c, a]]) sides.set(p * 1e6 + q, [p, q]);
  const next = new Map(); for (const [p, q] of sides.values()) if (!sides.has(q * 1e6 + p)) { if (next.has(p)) throw new Error('The blank touches itself.'); next.set(p, q); }
  const loops = []; while (next.size) { const [first] = next.keys(), loop = [first]; for (let q = next.get(first); q !== first; q = next.get(loop.at(-1))) loop.push(q); for (const p of loop) next.delete(p); loops.push(loop); }
  loops.sort((a, b) => b.length && Math.abs(area(b.map((i) => [points[i].u, points[i].v]))) - Math.abs(area(a.map((i) => [points[i].u, points[i].v]))));

  const flat = [], face = [], zone = [], out = [], sink = [], tilt = [], index = [];
  const add = (p, side, e) => { flat.push(p.u, p.v); face.push(side); zone.push(p.zone); out.push(...e); sink.push(p.sink); tilt.push(...p.slope); return face.length - 1; };
  const top = points.map((p) => add(p, 1, [0, 0])), under = points.map((p) => add(p, -1, [0, 0]));
  for (const [a, b, c] of list) index.push(top[a], top[b], top[c]); for (const [a, b, c] of list) index.push(under[a], under[c], under[b]);
  const cut = index.length;
  for (const loop of loops) {
    const n = loop.length, way = loop.map((i, k) => { const p = points[i], q = points[loop[(k + 1) % n]], l = Math.hypot(q.u - p.u, q.v - p.v); return [(q.v - p.v) / l, -(q.u - p.u) / l]; });
    const pair = (k, e) => { const p = points[loop[k]]; return [add(p, 1, e), add(p, -1, e)]; };
    const ends = loop.map((unused, k) => { const a = way[(k + n - 1) % n], b = way[k]; if (a[0] * b[0] + a[1] * b[1] < 0.88) return [pair(k, a), pair(k, b)]; const l = Math.hypot(a[0] + b[0], a[1] + b[1]), both = pair(k, [(a[0] + b[0]) / l, (a[1] + b[1]) / l]); return [both, both]; });
    for (let k = 0; k < n; k++) { const [a, d] = ends[k][1], [b, c] = ends[(k + 1) % n][0]; index.push(a, c, b, a, d, c); }
  }
  return { count: face.length, flat: Float32Array.from(flat), face: Int8Array.from(face), zone: Uint8Array.from(zone), out: Float32Array.from(out), sink: Float32Array.from(sink), tilt: Float32Array.from(tilt), index: (face.length > 65535 ? Uint32Array : Uint16Array).from(index), cut,
    loops: loops.map((loop) => loop.map((i) => [points[i].u, points[i].v])) };
}

// ---- folding ----
// A place: [x, y, z, origin], the ways of a panel's u, v and driver's side and where its flat origin lies.
const put = ([x, y, z, o], a, b, c) => [0, 1, 2].map((k) => o[k] + x[k] * a + y[k] * b + z[k] * c);
const turn = ([x, y, z], a, b, c) => [0, 1, 2].map((k) => x[k] * a + y[k] * b + z[k] * c);
const amountOf = (bends, bend) => (typeof bends === 'number' ? bends : bends?.[bend.name] ?? bends?.[bend.kind] ?? 0);
// Inside a bend, `s` of its width along, folded by `amount`: how far on and how far up its middle surface is there, and its tilt.
function rolled(bend, amount, s) {
  const tilt = amount * bend.angle * s, long = bend.width * s;
  if (Math.abs(tilt) < 1e-7) return [long, 0.5 * long * tilt, tilt];
  return [long * Math.sin(tilt) / tilt, long * (1 - Math.cos(tilt)) / tilt, tilt];
}
// Every panel's place. bends: { name or kind: amount }, or one number for all. held: the panel that stays, at `place`.
export function panelPlaces({ bends = 1, held = 'back', place = null } = {}) {
  const chain = new Map([['back', [[1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, 0]]]]);
  for (const bend of SHEET_BENDS) {
    const from = chain.get(bend.of), [along, on, up] = [turn(from, ...bend.along, 0), turn(from, ...bend.on, 0), from[2].map((v) => v * bend.way)];
    const [far, high, tilt] = rolled(bend, amountOf(bends, bend), 1), c = Math.cos(tilt), s = Math.sin(tilt), start = put(from, ...bend.at, 0);
    const on2 = on.map((v, k) => v * c + up[k] * s), up2 = up.map((v, k) => v * c - on[k] * s);       // the ways after the bend
    const x = along.map((v, k) => v * bend.along[0] + on2[k] * bend.on[0]), y = along.map((v, k) => v * bend.along[1] + on2[k] * bend.on[1]), z = up2.map((v) => v * bend.way);
    const end = start.map((v, k) => v + on[k] * far + up[k] * high), flat = [bend.at[0] + bend.on[0] * bend.width, bend.at[1] + bend.on[1] * bend.width];
    chain.set(bend.name, [x, y, z, end.map((v, k) => v - x[k] * flat[0] - y[k] * flat[1])]);
  }
  const base = place || BACK_PLACE, [hx, hy, hz, ho] = chain.get(held);
  // move everything so that the held panel is at its place
  const undo = (v) => [0, 1, 2].map((k) => (k === 0 ? hx : k === 1 ? hy : hz).reduce((sum, w, i) => sum + w * v[i], 0));
  for (const [name, [x, y, z, o]] of chain) chain.set(name, [...[x, y, z].map((v) => turn(base, ...undo(v))), put(base, ...undo(o.map((v, k) => v - ho[k])))]);
  return chain;
}
// The whole mesh folded: fills (or makes) position and normal. rims: how much of the fourteen formed rims is there, 0 to 1.
export function foldSheet(sheet, { bends = 1, rims = 1, held = 'back', place = null } = {}, position = new Float32Array(3 * sheet.count), normal = new Float32Array(3 * sheet.count)) {
  const chain = panelPlaces({ bends, held, place }), places = PANELS.map((name) => chain.get(name)), { flat, face, zone, out, sink, tilt, count } = sheet;
  const amounts = SHEET_BENDS.map((bend) => amountOf(bends, bend)), parents = SHEET_BENDS.map((bend) => places[PANELS.indexOf(bend.of)]);
  for (let i = 0; i < count; i++) {
    const u = flat[2 * i], v = flat[2 * i + 1], eu = out[2 * i], ev = out[2 * i + 1], side = face[i], isCut = eu !== 0 || ev !== 0; let z = zone[i], X, Y, Z, O, a = u, b = v;
    if (z < places.length) [X, Y, Z, O] = places[z];
    else { // inside a bend: the flat place that touches the middle surface here
      const bend = SHEET_BENDS[z - places.length], from = parents[z - places.length], du = u - bend.at[0], dv = v - bend.at[1], s = (du * bend.on[0] + dv * bend.on[1]) / bend.width;
      const [far, high, angle] = rolled(bend, amounts[z - places.length], s), c = Math.cos(angle), n = Math.sin(angle), l = du * bend.along[0] + dv * bend.along[1];
      X = [0, 0, 0]; Y = [0, 0, 0]; Z = [0, 0, 0]; O = [0, 0, 0];
      for (let k = 0; k < 3; k++) {
        const along = from[0][k] * bend.along[0] + from[1][k] * bend.along[1], on = from[0][k] * bend.on[0] + from[1][k] * bend.on[1], up = from[2][k] * bend.way, on2 = on * c + up * n, up2 = up * c - on * n;
        X[k] = along * bend.along[0] + on2 * bend.on[0]; Y[k] = along * bend.along[1] + on2 * bend.on[1]; Z[k] = up2 * bend.way;
        O[k] = from[3][k] + from[0][k] * bend.at[0] + from[1][k] * bend.at[1] + along * l + on * far + up * high;
      }
      a = 0; b = 0;
    }
    // a formed rim: the middle surface sinks away from the driver and leans
    const deep = -sink[i] * rims, gu = tilt[2 * i] * rims, gv = tilt[2 * i + 1] * rims, size = 1 / Math.hypot(gu, gv, 1), n0 = -gu * size, n1 = -gv * size, n2 = size, h = side * FACE;
    let m0 = n0 * side, m1 = n1 * side, m2 = n2 * side;
    if (isCut) { const rise = gu * eu + gv * ev, l = 1 / Math.hypot(1, rise); m0 = eu * l; m1 = ev * l; m2 = rise * l; }
    const p0 = a + n0 * h, p1 = b + n1 * h, p2 = deep + n2 * h;
    for (let k = 0; k < 3; k++) { position[3 * i + k] = O[k] + X[k] * p0 + Y[k] * p1 + Z[k] * p2; normal[3 * i + k] = X[k] * m0 + Y[k] * m1 + Z[k] * m2; }
  }
  return { position, normal };
}
