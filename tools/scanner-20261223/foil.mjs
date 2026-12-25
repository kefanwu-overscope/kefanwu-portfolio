// The copper foil round the electronics box: three sheets laid over the CAD box's outside and closed on each other: one over the
// front and the top, folded a finger's width round both front corners, and one over each side, folded over the top's long edges and
// lapped on to the first. The sheets are smooth; what makes them foil is read from photographs and drawn with a fixed seed: overlapped
// strips that each lie at a slightly different angle, long shallow waves, thin creases that crowd towards the edges, torn openings
// with small flaps turned out of them, dull streaks and a dark tarnished patch at the front's left edge. How many pieces the real wrap
// has, and where each crease runs, is not known (schematic). Every sheet has its own inner face, so it can be lifted off the box.
// Millimetres, CAD axes.
import { add, cross, random, scale, sub, unit } from './mesh.mjs';

export const BOX = Object.freeze({ x: [185, 345], y: [6.8, 146.8], z: [11.4, 71.4], corner: 3 });
export const GAP_MM = 0.3, LAP_MM = 0.85; // how far a sheet stands off the box, and off it where it lies over another sheet
export const VENTS = Object.freeze([36.2, 46.2, 56.2].flatMap((z) => Array.from({ length: 11 }, (unused, i) => Object.freeze([216.1 + 10 * i, z])))); // CAD: 33 of 6.4 mm
export const DRIVER_HOLES = Object.freeze([[195.9, 60.6], [334, 60.6]]); // CAD: 7.6 mm, over the box's two base screws
export const BUTTON = Object.freeze({ at: Object.freeze([198, 24]), radius: 5.6 }); // read from a photograph
// y, z and radius of the torn round openings in a side, over the CAD box's own: the lower one the sleeves go in by, and on the left one more.
export const SIDE_HOLES = Object.freeze({ left: [[30, 31.2, 10.2], [81, 32.4, 9.6]], right: [[30.6, 30.6, 7.7]] });

const smooth = (t) => t * t * (3 - 2 * t), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), step = (v, a, b) => smooth(clamp((v - a) / (b - a), 0, 1));
function noise(seed) {
  const r = random(seed), table = Array.from({ length: 1024 }, () => r()), at = (i, j) => table[((i * 73 + j * 151) % 1024 + 1024) % 1024];
  return (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = smooth(x - i), v = smooth(y - j); return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v; };
}
// Foil rubbed down on to a flat wall: soft folds of three sizes that run up the sheet, wide ones with narrow ones on them. They lean the
// face a little to the side and a little up and down, so its reflection breaks into streaks. `crisp`: how suddenly one fold turns into the
// next (0: softly; about 3: nearly flat faces that meet in a bend a millimetre or two wide).
function drape(seed, size, along, side, up, crisp = 0) {
  const n = Array.from({ length: 6 }, (unused, k) => noise(seed + k)), w = (k, u, v, share) => { const x = 2 * n[k](u / (size * share), v / (size * along * share)) - 1; return crisp ? 0.62 * Math.tanh(crisp * x) : x; };
  return (u, v) => [side * (w(0, u, v, 1) + 0.8 * w(1, u + 31, v, 0.42) + 0.6 * w(2, u, v + 17, 0.2)), up * (w(3, u, v, 1.2) + 0.9 * w(4, u + 11, v, 0.5) + 0.7 * w(5, u, v + 5, 0.22))];
}
// Foil that was pressed into a corner: flat facets of uneven size, each leaning its own way, that meet in short sharp creases. For a point
// of the sheet: which facet it is on, and that facet's lean as two small angles.
function crumple(seed, size, along, angle) {
  const r = random(seed), T = 1021, cell = Array.from({ length: T }, () => { const a = 2 * Math.PI * r(), k = 0.3 + 0.7 * r(); return [r(), r(), k * Math.cos(a), k * Math.sin(a)]; }), bend = noise(seed + 1), bend2 = noise(seed + 2);
  return (u, v) => {
    const x = u / size + 0.6 * bend(1.7 * u / size, 1.7 * v / size), y = v / (size * along) + 0.6 * bend2(1.7 * u / size, 1.7 * v / size), i0 = Math.floor(x), j0 = Math.floor(y); let near = 9, best = 0;
    for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) { const k = ((i * 137 + j * 311) % T + T) % T, d = Math.hypot(i + cell[k][0] - x, j + cell[k][1] - y); if (d < near) { near = d; best = k; } }
    return { id: 1 + best, lean: [angle * cell[best][2], angle * cell[best][3]] };
  };
}
const FLAT = () => ({ id: 0, lean: [0, 0] });
// A sheet is laid in strips: each seam `at` is a line across the sheet where the strip beyond lies over the one before.
const EDGE = [-0.5, -0.4, -0.06, 0, 0.35];
const seamLines = (at) => EDGE.map((d) => at + d);
const shadeOf = (seams, x, deep = 0.6) => { let k = 1; for (const s of seams) { const d = x - s; if (d > -0.5 && d < -0.03) k = Math.min(k, 1 - deep + deep * clamp((-0.4 - d) / 0.1, 0, 1)); else if (d >= -0.03 && d < 0.35) k = Math.max(k, 1.12); } return k; };
const stripOf = (seams, x) => seams.filter((s) => x >= s - 0.03).length;
// Evenly divided spans between the given lines, no span wider than `most`. (The net's corners stray from these lines: see `stray`.)
const divided = (lines, most) => lines.flatMap((a, i) => { if (i + 1 === lines.length) return [a]; const n = Math.max(1, Math.round((lines[i + 1] - a) / most)); return Array.from({ length: n }, (unused, k) => a + (lines[i + 1] - a) * k / n); });

// One sheet: `surface(u, v)` gives a point on the box and the way out of it; `lift(u, v)` how far the sheet stands off; `lie(u, v)` two
// small angles its face is turned by; `tone(u, v)` its colour, as a share of clean copper.
function sheet({ columns, rows, stray = () => 0, surface: plain, wander = () => 0, lift, tone, lie, facet = FLAT, drop = () => false, holes = [], flaps = [], creases = [] }) {
  const surface = (u, v) => plain(u, v + wander(u, v)); // (laid by hand: a seam and all beside it stray a little from the straight line)
  const position = [], normal = [], color = [], index = [], point = (u, v, down = 0) => { const { p, n } = surface(u, v); return add(p, scale(n, lift(u, v) - down)); };
  const face = (u, v, own = facet(u, v).lean) => { const e = 0.22, a = sub(point(u + e, v), point(u - e, v)), b = sub(point(u, v + e), point(u, v - e)), { n } = surface(u, v); let m = unit(cross(a, b)); if (m[0] * n[0] + m[1] * n[1] + m[2] * n[2] < 0) m = scale(m, -1); const [p, q] = lie(u, v).map((x, k) => x + own[k]); return { m: unit(add(m, add(scale(unit(a), p), scale(unit(b), q)))), a: unit(a), b: unit(b) }; };
  const push = (p, m, c) => { position.push(...p); normal.push(...m); color.push(...c.map((x) => clamp(x, 0, 1))); return position.length / 3 - 1; };
  const vertex = (u, v, down = 0, dark = 0, own = undefined) => { const { m } = face(u, v, own); return push(point(u, v, down), down ? unit(add(m, scale(surface(u, v).n, 0.4))) : m, scale(tone(u, v), 1 - dark)); };
  const triangle = (a, b, c) => { const P = [a, b, c].map((i) => position.slice(3 * i, 3 * i + 3)), n = cross(sub(P[1], P[0]), sub(P[2], P[0])); if (Math.hypot(...n) < 1e-7) return; const m = add(add(normal.slice(3 * a, 3 * a + 3), normal.slice(3 * b, 3 * b + 3)), normal.slice(3 * c, 3 * c + 3)); index.push(...(n[0] * m[0] + n[1] * m[1] + n[2] * m[2] >= 0 ? [a, b, c] : [a, c, b])); };
  // (a corner of the net: its lines stray a little, so nothing in the sheet is ruled; and it is one corner for every facet that meets there)
  const net = columns.map((u, i) => rows.map((v, j) => { const s = stray(u, v), r = random(7919 * i + j), a = [r() - 0.5, r() - 0.5], gap = (list, k) => (k && k + 1 < list.length ? Math.min(list[k] - list[k - 1], list[k + 1] - list[k]) : 0); return [u + s * a[0] * gap(columns, i), v + s * a[1] * gap(rows, j)]; }));
  const grid = new Map(), id = (i, j, own = facet(...net[i][j])) => { const key = `${i},${j},${own.id}`; if (!grid.has(key)) grid.set(key, vertex(...net[i][j], 0, 0, own.lean)); return grid.get(key); };
  const taken = new Set(), find = (list, v, up) => { let k = 0; if (up) { while (k < list.length - 1 && list[k] < v - 1e-6) k++; return k; } while (k + 1 < list.length && list[k + 1] <= v + 1e-6) k++; return k; };
  for (const hole of holes) {
    const { at: [cu, cv], reach, edge, sunk = 1.1 } = hole, i0 = find(columns, cu - reach[0], false), i1 = find(columns, cu + reach[0], true), j0 = find(rows, cv - reach[1], false), j1 = find(rows, cv + reach[1], true), rim = [];
    for (let i = i0; i < i1; i++) for (let j = j0; j < j1; j++) { const key = `${i},${j}`; if (taken.has(key)) throw new Error('two holes in the foil share a cell'); taken.add(key); }
    for (let i = i0; i < i1; i++) rim.push([i, j0]); for (let j = j0; j < j1; j++) rim.push([i1, j]); for (let i = i1; i > i0; i--) rim.push([i, j1]); for (let j = j1; j > j0; j--) rim.push([i0, j]);
    const outer = rim.map(([i, j]) => id(i, j)), uv = rim.map(([i, j]) => [columns[i], rows[j]]), inner = uv.map(([u, v]) => { const a = Math.atan2(v - cv, u - cu), r = edge(a); return [cu + r * Math.cos(a), cv + r * Math.sin(a)]; });
    const ring = (t, down, dark, s = 1) => uv.map(([u, v], k) => vertex(cu + s * (u + (inner[k][0] - u) * t - cu), cv + s * (v + (inner[k][1] - v) * t - cv), down, dark));
    const rings = [outer, ring(0.5, 0, 0), ring(1, 0.12, 0.25), ring(1, sunk, 0.5, 0.95)], n = rim.length;
    for (let r = 0; r + 1 < rings.length; r++) for (let k = 0; k < n; k++) { const q = (k + 1) % n; triangle(rings[r][k], rings[r][q], rings[r + 1][q]); triangle(rings[r][k], rings[r + 1][q], rings[r + 1][k]); }
  }
  for (let i = 0; i + 1 < columns.length; i++) for (let j = 0; j + 1 < rows.length; j++) {
    if (taken.has(`${i},${j}`) || drop((columns[i] + columns[i + 1]) / 2, (rows[j] + rows[j + 1]) / 2)) continue;
    const patch = (...at) => { const m = at.map(([k, l]) => net[k][l]), own = facet((m[0][0] + m[1][0] + m[2][0]) / 3, (m[0][1] + m[1][1] + m[2][1]) / 3); triangle(...at.map(([k, l]) => id(k, l, own))); }, a = [i, j], b = [i + 1, j], c = [i + 1, j + 1], d = [i, j + 1];
    if ((i * 7 + j * 5 + ((i * j) % 3)) % 2) { patch(a, b, c); patch(a, c, d); } else { patch(a, b, d); patch(b, c, d); }
  }
  // creases: thin roofs along a line, one side to the light and one from it
  for (const { line, wide, high } of creases) {
    const rows4 = line.map(([u, v], i) => {
      const [p, q] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]], d = [q[0] - p[0], q[1] - p[1]], l = Math.hypot(...d) || 1, off = [-d[1] / l, d[0] / l], t = i / (line.length - 1), k = Math.sqrt(Math.max(0, 4 * t * (1 - t))), { m, a, b } = face(u, v), side = add(scale(a, off[0]), scale(b, off[1])), c = tone(u, v);
      return [[-wide, 0, -0.2], [0, high * k, -0.2], [0, high * k, 0.15], [wide, 0, 0.15]].map(([w, h, lean], j) => push(point(u + off[0] * w, v + off[1] * w, 0.015 - h), unit(add(m, scale(side, lean * Math.min(1, 0.25 + k)))), scale(c, j < 2 ? 0.9 : 1.08)));
    });
    for (let i = 0; i + 1 < rows4.length; i++) for (const j of [0, 2]) { const [a, b, c, d] = [rows4[i][j], rows4[i][j + 1], rows4[i + 1][j + 1], rows4[i + 1][j]]; triangle(a, b, c); triangle(a, c, d); }
  }
  // shreds: what was torn out of an opening, still hanging from its rim: small leaves, each bent across its middle and lying back on the
  // foil or standing up from it. `out`: how far they lie outwards (below 0: in over the opening), `rise`: how high they stand.
  for (const { at: [cu, cv], leaves } of flaps) for (const { a, r, wide, long, out, rise, skew } of leaves) {
    const at = (radius, angle, high) => point(cu + radius * Math.cos(angle), cv + radius * Math.sin(angle), -high), w = wide / 2 / r, b = [at(r, a - w, 0.04), at(r, a + w, 0.04)], m = [at(r + 0.55 * out * long, a - 0.85 * w + 0.5 * skew, rise), at(r + 0.45 * out * long, a + w + 0.5 * skew, 0.8 * rise)], tip = at(r + out * long, a + skew, 0.55 * rise + 0.1), up = surface(cu, cv).n;
    for (const [T, k] of [[[b[0], b[1], m[1]], 0.86], [[b[0], m[1], m[0]], 0.95], [[m[0], m[1], tip], 1.08]]) {
      let n = unit(cross(sub(T[1], T[0]), sub(T[2], T[0]))); const back = n[0] * up[0] + n[1] * up[1] + n[2] * up[2] < 0; if (back) n = scale(n, -1);
      const q = T.map((p) => push(p, unit(add(n, scale(up, 0.25))), scale(CLEAN, k))); index.push(...(back ? [q[0], q[2], q[1]] : q));
    }
  }
  // the inner face: the same sheet seen from behind, a little duller
  const inner = { position: [], normal: normal.map((x) => -x), color: color.map((x) => 0.85 * x), index: index.map((x, i) => index[i % 3 ? i + (i % 3 === 1 ? 1 : -1) : i]) };
  for (let i = 0; i < position.length; i += 3) inner.position.push(...sub(position.slice(i, i + 3), scale(normal.slice(i, i + 3), 0.06)));
  return { position, normal, color, index, inner };
}
const torn = (radius, wild, seed) => { const r = random(seed), wave = Array.from({ length: 5 }, () => [r() - 0.5, r() * 6.28]); return (a) => radius * (1 - wild * Math.abs(wave.reduce((s, [k, p], i) => s + 2 * k * Math.sin((i + 2) * a + p), 0)) / 2.2); };
const oblong = (halfU, halfV, seed) => { const rag = torn(1, 0.12, seed); return (a) => rag(a) * Math.min(halfU / Math.max(1e-6, Math.abs(Math.cos(a))), halfV / Math.max(1e-6, Math.abs(Math.sin(a)))); };

// Creases for a sheet of width x height: `count` lines, thrown by `where` (a density from 0 to 1), each a slightly bent stroke.
const UPRIGHT = { spread: 0.16, long: [3, 9], wide: [0.14, 0.16], high: [0.02, 0.035] }, FINE = { long: [4, 13], wide: [0.16, 0.16], high: [0.03, 0.05] };
function creased(seed, [u0, u1, v0, v1], count, where, clear = () => true, { spread = 1.1, long: far = [5, 15], wide: across = [0.2, 0.2], high: up = [0.05, 0.06] } = {}) {
  const r = random(seed), out = [];
  for (let tries = 0; out.length < count && tries < 60 * count; tries++) {
    const u = u0 + (u1 - u0) * r(), v = v0 + (v1 - v0) * r(), keep = r(), turn = (0.5 + spread * (r() + r() + r() - 1.5)) * Math.PI, long = far[0] + far[1] * r() ** 2, bend = (r() - 0.5) * 0.8, wide = across[0] + across[1] * r(), high = up[0] + up[1] * r();
    if (keep > where(u, v)) continue; const n = Math.max(3, Math.round(long / 2)), line = []; let [x, y, a] = [u, v, turn];
    for (let i = 0; i <= n; i++) { line.push([x, y]); a += bend / n + (r() - 0.5) * 0.35; x += Math.cos(a) * long / n; y += Math.sin(a) * long / n; }
    if (line.every(([x, y]) => x > u0 && x < u1 && y > v0 && y < v1 && clear(x, y))) out.push({ line, wide, high });
  }
  return out;
}
const away = (holes, more = 0.8) => (u, v) => holes.every(({ at: [a, b], reach: [p, q] }) => Math.abs(u - a) > p + more || Math.abs(v - b) > q + more);
const mix = (a, b, t) => a.map((x, k) => x + (b[k] - x) * t), CLEAN = [0.94, 0.94, 0.94], DULL = [0.5, 0.55, 0.57], TARNISH = [0.16, 0.13, 0.22], DEEP = [0.86, 0.68, 0.56];

const [X0, X1] = BOX.x, [Y0, Y1] = BOX.y, [Z0, Z1] = BOX.z, BEND = 0.6, ARC = BEND * Math.PI / 2;
// Front and top: u across the front from its left edge (below 0 and beyond the width it has turned the corner on to a side), v up
// the front from the bottom and on across the top towards the back.
function frontAndTop() {
  const W = X1 - X0, H = Y1 - Y0, D = Z1 - Z0, R = BOX.corner, flap = 8.5, patina = noise(77), fine = noise(78), streak = noise(79), wide = noise(80);
  // (the box's two long top edges are rounded: how far the top has come down at u)
  const fall = (u) => { const d = Math.min(u, W - u); return d >= R ? 0 : R - Math.sqrt(Math.max(0, R * R - (R - Math.max(0, d)) ** 2)); };
  const surface = (u, v) => {
    const over = v - (H - BEND), side = u < BEND ? -1 : u > W - BEND ? 1 : 0, down = fall(u), dip = down * step(v, H - 9, H - BEND);
    if (over > 0) { // the bend over the front's top edge, the top
      const x = X0 + u, a = clamp(over / BEND, 0, Math.PI / 2), d = Math.min(u, W - u), lean = d < R ? -Math.sign(W / 2 - u) * (R - Math.max(0, d)) / R : 0, up = unit([lean, Math.sqrt(1 - lean * lean) + 1e-6, 0]);
      if (over < ARC) return { p: [x, Y1 - down - BEND + BEND * Math.sin(a), Z1 - BEND + BEND * Math.cos(a)], n: unit(add(scale(up, Math.sin(a)), [0, 0, Math.cos(a)])) };
      return { p: [x, Y1 - down, Z1 - BEND - (over - ARC)], n: up };
    }
    if (!side) return { p: [X0 + u, Y0 + v - dip, Z1], n: [0, 0, 1] };
    const past = side < 0 ? BEND - u : u - (W - BEND), a = clamp(past / BEND, 0, Math.PI / 2), corner = side < 0 ? X0 + BEND : X1 - BEND;
    if (past < ARC) return { p: [corner + side * BEND * Math.sin(a), Y0 + v - dip, Z1 - BEND + BEND * Math.cos(a)], n: [side * Math.sin(a), 0, Math.cos(a)] };
    return { p: [side < 0 ? X0 : X1, Y0 + v - dip, Z1 - BEND - (past - ARC)], n: [side, 0, 0] };
  };
  const top = H - BEND + ARC + BEND, V = (z) => top + (Z1 - BEND - z) - BEND, lap = (u) => smooth(clamp((Math.max(-u, u - W) + 0.6) / 1.6, 0, 1));
  const across = [H - 15.5, V(63.4)], up = [21]; // the seams: two across the sheet, one up its top
  const columns = divided([-flap, -0.45, 0.1, BEND, 1.2, 2, R, 10.9 - 5.2, 10.9 + 5.2, ...seamLines(up[0]), 26.1, ...Array.from({ length: 11 }, (unused, i) => 36.1 + 10 * i), 149 - 5.2, 149 + 5.2, W - R, W - 2, W - 1.2, W - BEND, W - 0.1, W + 0.45, W + flap], 1.75);
  const rows = [...divided([0, 92, 94, ...seamLines(across[0]), H - 2.2, H - BEND], 2.75), H - BEND + ARC / 2, ...divided([H - BEND + ARC, V(66), ...seamLines(across[1]), V(61.2), V(51.2), V(41.2), V(31.2), V(24.2), V(16.6), V(Z0 + 0.25)], 2.55)];
  const holes = [
    ...VENTS.map(([x, z], k) => ({ at: [x - X0, V(z)], reach: [4.9, 4.9], edge: torn(3.4, 0.2, 300 + k), sunk: 0.28 })),
    ...DRIVER_HOLES.map(([x, z], k) => ({ at: [x - X0, V(z)], reach: [5.1, 4.1], edge: torn(3.65, 0.12, 400 + k) })),
    { at: [BUTTON.at[0] - X0, V(BUTTON.at[1])], reach: [6.4, 6.4], edge: torn(4.8, 0.03, 500), sunk: 0.28 },
    { at: [244.65 - X0, V(18.6)], reach: [5.4, 5.6], edge: oblong(4.2, 4.6, 510) }, { at: [285.45 - X0, V(18.6)], reach: [8.2, 5.6], edge: oblong(6.9, 4.6, 511) },
  ];
  const flaps = VENTS.map(([x, z], k) => { const r = random(700 + k), n = 2 + Math.floor(2.4 * r()), turn = 6.28 * r(); return { at: [x - X0, V(z)], leaves: Array.from({ length: n }, (unused, i) => ({ a: turn + 6.28 * (i + 0.5 * r()) / n, r: 3.25, wide: 1.3 + 1.5 * r(), long: 1.2 + 1.1 * r(), out: r() < 0.7 ? 0.35 + 0.6 * r() : -0.55, rise: 0.35 + 0.9 * r(), skew: 0.5 * (r() - 0.5) })) }; });
  const tabs = [[220, 230], [260, 270], [300, 310]], front = drape(41, 15, 2.8, 0.09, 0.08, 2.6), flat = drape(45, 17, 1.2, 0.07, 0.07, 3), small = crumple(52, 3.6, 1.1, 0.13), tilts = [[0, 0], [0.012, 0.05], [-0.01, -0.02]], ragged = (v, k) => 2.2 * (fine(v / 2.3, k) - 0.5) + 3 * (patina(v / 9, k) - 0.5);
  return sheet({ columns, rows, surface, holes, flaps,
    lift: (u, v) => GAP_MM + (LAP_MM - GAP_MM) * lap(u) + 0.1 * stripOf(across, v) + (v > H - 3 ? 0.06 * stripOf(up, u) : 0),
    lie: (u, v) => { const onTop = step(v, H - 1, H + 1), a = front(u, v), b = flat(u, v), t = tilts[stripOf(across, v)], k = v > H ? stripOf(up, u) : 0; return [a[0] * (1 - onTop) + b[0] * onTop + t[0] + 0.02 * k, a[1] * (1 - onTop) + b[1] * onTop + t[1]]; },
    facet: (u, v) => (v < H - 1 && u > 0.5 && u + ragged(v, 1.7) < 17 ? small(u, v) : FLAT()),
    stray: (u, v) => (v > V(20.5) || u < 1 || u > W - 1 || Math.abs(v - H) < 3 ? 0 : [...across, up[0]].some((s, k) => (k === 2 ? v > H && Math.abs(u - s) < 0.6 : Math.abs(v - s) < 0.6)) ? 0 : 0.55),
    wander: (u, v) => 1.1 * (fine(u / 9, 5.5) - 0.5) * Math.max(0, 1 - Math.abs(v - across[0]) / 9) + 0.5 * (fine(u / 7, 8.5) - 0.5) * Math.max(0, 1 - Math.abs(v - across[1]) / 2.2),
    tone: (u, v) => {
      const onTop = v > H - 0.2, seam = shadeOf(across, v, 0.12 + 0.4 * fine(u / 4, 20.5)) * (onTop ? shadeOf(up, u, 0.1 + 0.25 * fine(v / 4, 24.5)) : 1), n = patina(u / 26, v / 26), f = fine(u / 6, v / 6), rim = Math.min(Math.abs(u), Math.abs(W - u), Math.abs(v - H));
      let c = mix(CLEAN, DEEP, 0.55 * step(n, 0.4, 0.85));
      if (onTop) c = mix(c, DULL, 0.14 * step(f, 0.55, 0.9));
      else { // the front: dull grey-bronze patches with uneven borders in its middle, redder low down behind the supply, a tarnished patch at the left
        const x = u + 5 * (fine(v / 5, u / 9) - 0.5), y = v + 9 * (fine(u / 3.1, v / 14) - 0.5), s = 0.62 * streak(x / 15, y / 24) + 0.38 * streak(x / 4.2 + 40, y / 17), zone = step(x, 13, 20) * step(y, 88, 100) * (1 - step(y, H - 18, H - 14));
        c = mix(c, DULL, 0.62 * zone * step(s, 0.4, 0.62)); c = mix(c, DULL, 0.12 + 0.2 * step(wide(u / 40, v / 18), 0.4, 0.8)); c = mix(c, DEEP, 0.8 * (1 - step(v + 4 * (fine(u / 14, 2.2) - 0.5), 98, 108)));
        c = mix(c, TARNISH, (0.7 + 0.3 * fine(u / 1.9, v / 1.9)) * (1 - step(u + 1.6 * ragged(v, 3.3) + 0.16 * (v - 108), 12.6, 13.8)) * step(v + ragged(u, 7.7), 98, 100) * (1 - step(v + 1.8 * ragged(u, 12.1), 119.4, 121)));
      }
      return scale(c, seam * (0.96 + 0.08 * f) * (1 - 0.22 * Math.max(0, 1 - rim / 1.4)));
    },
    // (short upright wrinkles under the top edge and in the middle, longer ones any way at the left; fine ones on the top)
    creases: [...creased(811, [0.8, W - 0.8, 84, H - 2], 34, (u) => (u < 24 ? 1 : 0.12)), ...creased(813, [16, W - 1, across[0] + 0.8, H - 1.5], 70, () => 1, () => true, UPRIGHT), ...creased(814, [16, W - 1, 88, across[0] - 0.8], 64, (u, v) => 0.3 + 0.7 * step(v, 100, 116), () => true, UPRIGHT), ...creased(812, [R + 0.6, W - R - 0.6, H + 2.5, V(17.6)], 80, () => 1, away(holes), FINE)],
    drop: (u, v) => (v > H - BEND && (u < 0 || u > W)) || tabs.some(([a, b]) => u + X0 > a - 0.6 && u + X0 < b + 0.6 && v > V(16.9)) });
}
// A side: u from the back edge to the front, v up the side, over the box's rounded top edge and on to the top sheet.
function sideSheet(side) {
  const H = Y1 - Y0 - BOX.corner, turn = BOX.corner * Math.PI / 2, D = Z1 - Z0, wall = side < 0 ? X0 : X1, patina = noise(90 + side), fine = noise(95 + side), over = 5, openings = SIDE_HOLES[side < 0 ? 'left' : 'right'], reach = side < 0 ? 11.4 : 8.6, mid = openings[0][1] - Z0;
  const surface = (u, v) => {
    const z = Z0 + u, past = v - H, a = clamp(past / BOX.corner, 0, Math.PI / 2);
    if (past <= 0) return { p: [wall, Y0 + v, z], n: [side, 0, 0] };
    if (past < turn) return { p: [wall - side * BOX.corner * (1 - Math.cos(a)), Y1 - BOX.corner + BOX.corner * Math.sin(a), z], n: [side * Math.cos(a), Math.sin(a), 0] };
    return { p: [wall - side * (BOX.corner + past - turn), Y1, z], n: [0, 1, 0] };
  };
  const seam = [96], bends = drape(60 + side, 13, 1.5, 0.13, 0.13, 3), holes = openings.map(([y, z, r], k) => ({ at: [z - Z0, y - Y0], reach: [reach - 0.6, reach - 0.6], edge: torn(r, side > 0 ? 0.06 : k ? 0.16 : 0.04, 600 + side + 7 * k), sunk: 1.6 }));
  const flaps = side < 0 ? holes.map(({ at }, k) => { const r = random(720 + k), n = k ? 5 : 3; return { at, leaves: Array.from({ length: n }, (unused, i) => ({ a: (k ? 1.25 : 0.85) * i - (k ? 0 : 1.4) + r() * 0.5, r: openings[k][2] - 0.1, wide: 2 + 2.4 * r(), long: 1.6 + 1.8 * r(), out: r() < 0.6 ? 0.7 : -0.3, rise: 0.5 + 1.1 * r(), skew: 0.2 * (r() - 0.5) })) }; }) : [];
  const clear = (u, v) => away(holes)(u, v) && !(u < 20.4 && v > 103 && v < 118);
  return sheet({ surface, holes, flaps,
    columns: divided([0.25, mid - reach, ...(side < 0 ? [19.4] : [19.4]), mid + reach, D - 9, D - 0.55].sort((a, b) => a - b), 2.7),
    rows: [...divided([0, ...openings.flatMap(([y]) => [y - Y0 - reach, y - Y0 + reach]), ...seamLines(seam[0]), 104, 116.7, H], 2.75), H + turn * 0.33, H + turn * 0.66, ...divided([H + turn, H + turn + over], 2.4)],
    lift: (u, v) => GAP_MM + (LAP_MM - GAP_MM) * smooth(clamp((v - H - 1) / 3, 0, 1)) + 0.1 * stripOf(seam, v) * (v > H ? 0 : 1),
    lie: (u, v) => { const w = bends(u, v), k = stripOf(seam, v); return [w[0] + 0.02 * k, w[1] + 0.03 * k]; },
    stray: (u, v) => (u < 1 || u > D - 1.2 || v < 1 || v > H - 1 || Math.abs(v - seam[0]) < 0.6 || (u < 20 && v > 103 && v < 118) ? 0 : 0.55),
    wander: (u, v) => 1.4 * (fine(u / 8, 5.5) - 0.5) * Math.max(0, 1 - Math.abs(v - seam[0]) / 7),
    tone: (u, v) => { const n = patina(u / 24, v / 30), f = fine(u / 5, v / 5), c = mix(mix(CLEAN, DEEP, 0.7 * step(n, 0.35, 0.8)), TARNISH, 0.35 * step(f * 0.5 + n * 0.5, 0.66, 0.84) + (side < 0 ? 0.5 * (1 - step(Math.hypot((u - D) / 9, (v - 108) / 22) + 0.5 * (f - 0.5), 0.55, 1)) : 0)); return scale(c, shadeOf(seam, v, 0.15 + 0.4 * fine(u / 4, 20.5)) * (0.95 + 0.1 * f) * (1 - 0.25 * Math.max(0, 1 - Math.abs(v - H - turn - over) / 1.4) - 0.2 * Math.max(0, 1 - Math.abs(u - D) / 1.2))); },
    creases: [...creased(830 + side, [1, D - 1.2, 1, H - 1], 20, (u) => 0.25 + 0.75 * step(u, 30, 56), clear, { long: [3, 9], wide: [0.16, 0.16], high: [0.035, 0.045] }), ...creased(840 + side, [1, D - 1.2, 1, H - 1], 120, () => 1, clear, { ...FINE, spread: 0.6 })],
    drop: (u, v) => u < 19.4 && v > 104 && v < 116.7 });
}
// A sheet in two pieces: its faces that look up, from half way round the box's edges, and the rest. They take two finishes, because a low
// bright panel in the site's surroundings stands straight mirrored in a flat top, seen from behind.
function parted(sheet) {
  const pick = (keep) => {
    const out = { position: [], normal: [], color: [], index: [] }, of = new Map();
    for (let i = 0; i < sheet.index.length; i += 3) {
      const face = sheet.index.slice(i, i + 3), [x, y, z] = [0, 1, 2].map((c) => face.reduce((s, k) => s + sheet.position[3 * k + c], 0) / 3);
      const inside = x > X0 + 3 && x < X1 - 3 && z < Z1 - 1.5, up = z < Z1 - 0.3 && y > Y1 - (inside ? 3 : 0.29 * BOX.corner); if (up !== keep) continue;
      for (const k of face) { if (!of.has(k)) { of.set(k, of.size); for (const key of ['position', 'normal', 'color']) out[key].push(...sheet[key].slice(3 * k, 3 * k + 3)); } out.index.push(of.get(k)); }
    }
    return out;
  };
  return { ...pick(false), top: pick(true), inner: sheet.inner };
}
export const foil = () => ({ front: parted(frontAndTop()), left: parted(sideSheet(-1)), right: parted(sideSheet(1)) });
