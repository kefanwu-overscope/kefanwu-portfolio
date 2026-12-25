// A plain white bar heat sealer for the vine robot's tour (seven-tours-20261223): a long low base, a hinged arm, a rubber
// jaw under the arm, and on the base the element under its cloth. It closes on the flat end of the three-chamber body and on the edge
// of the bamboo body's strips. Modelled after the general look of such a bench tool, of no make: no name, label, lettering
// or scale anywhere. Three-free plain arrays; nothing is downloaded. Which sealer was used is not recorded
// (tools/model-tour/VINE-BAMBOO-20261223.md).
//
// It is open at the end away from its hinge (the owner, 2026-12-24): work longer than its jaws sticks out there while one half of it is pressed.
// So past the jaws the base goes on as low as under them, and nothing stands on it; lamps and knobs are at the hinge's end, where no work comes.
//
// Sealer frame (millimetres): x along the jaws, + towards the knob, the open end; y up; z across the jaws, + towards the side the work
// comes in from. The origin is the middle of the element, on its cloth: the work lies at y 0 and up.
import { bodyFrame, drapeCurve, drapeOver, BAR, barDown } from './project-model-tour-vine-bodies-20261223.js';

const TAU = 2 * Math.PI, HALF = Math.PI / 2;
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : Number.isFinite(v) ? v : 0);
const smooth = (v) => { v = clamp01(v); return v * v * v * (v * (v * 6 - 15) + 10); };

// jaw: how long the element is, its width; open: how far the arm stands up (degrees); pivot: the hinge's axis (x, y).
export const SEALER = Object.freeze({ jaw: 400, element: 5, open: BAR.open, pivot: Object.freeze([BAR.hinge, BAR.up]), base: Object.freeze({ x: Object.freeze([-292, 246]), y: Object.freeze([-106, -8]), z: 46 }), arm: Object.freeze({ x: Object.freeze([-276, 262]), y: Object.freeze([11, 45]), z: 18 }), deck: -13 });

// finishes: colour (sRGB), roughness, metalness, and what the shader adds: 0 nothing, 1 the cloth's weave, 2 fine lines
// along x (drawn metal), 3 rubber
const F = Object.freeze({
  white: ['#dfdfdc', 0.26, 0, 0], panel: ['#d3d3cf', 0.42, 0, 0], cloth: ['#a87b4d', 0.5, 0, 1], element: ['#845c35', 0.34, 0, 1], clamp: ['#2b2a2a', 0.36, 0.55, 0], steel: ['#c9cacb', 0.24, 0.95, 0], drawn: ['#c4c6c8', 0.38, 0.9, 2],
  rubber: ['#e4dcc4', 0.72, 0, 3], black: ['#121213', 0.16, 0, 0], dull: ['#1b1b1c', 0.55, 0, 0], post: ['#efede6', 0.5, 0, 0], brass: ['#c79f55', 0.3, 0.9, 0], red: ['#8e1a17', 0.12, 0, 0], green: ['#1c6b3c', 0.12, 0, 0], cord: ['#a3a5a7', 0.6, 0, 0], foot: ['#232323', 0.8, 0, 0], slot: ['#3a3a3b', 0.5, 0.6, 0],
});
const linear = (hex) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);

// ---- a small mesh builder ----
// place(p) takes a solid's own millimetres to the sealer's; a place that mirrors turns the solid's triangles over. Rounded
// edges share their vertices, so the renderer's area-weighted normals keep the flats flat and the edges soft; hard edges
// have their vertices twice. Outlines are in (z, y), either way round.
const same = (p) => p;
const mirrors = (place, at) => {
  const o = place(at), e = [0, 1, 2].map((n) => { const p = [...at]; p[n] += 0.01; return place(p).map((v, i) => v - o[i]); });
  return e[0][0] * (e[1][1] * e[2][2] - e[1][2] * e[2][1]) - e[0][1] * (e[1][0] * e[2][2] - e[1][2] * e[2][0]) + e[0][2] * (e[1][0] * e[2][1] - e[1][1] * e[2][0]) < 0;
};
const turnedRight = (outline) => { let area = 0; outline.forEach((p, i) => { const q = outline[(i + 1) % outline.length]; area += p[0] * q[1] - q[0] * p[1]; }); return area > 0 ? outline : [...outline].reverse(); };
export function kit() {
  const P = [], C = [], K = [], I = [];
  const vertex = (p, finish, shade = 1) => { const [hex, rough, metal, kind] = F[finish], c = linear(hex); P.push(p[0], p[1], p[2]); C.push(c[0] * shade, c[1] * shade, c[2] * shade); K.push(rough, metal, kind); return P.length / 3 - 1; };
  const grid = (rows, finish, { closed = false, flip = false, shade } = {}) => {
    const at = rows.map((row, j) => row.map((p, i) => vertex(p, finish, shade ? shade(p, j, i) : 1)));
    for (let j = 0; j < at.length - 1; j++) for (let i = 0; i < at[j].length - (closed ? 0 : 1); i++) {
      const a = at[j][i], b = at[j][(i + 1) % at[j].length], c = at[j + 1][i], d = at[j + 1][(i + 1) % at[j].length];
      if (flip) I.push(a, c, b, b, c, d); else I.push(a, b, c, b, d, c);
    }
    return at;
  };
  const fan = (ring, finish, { flip = false, shade = 1, rim = null } = {}) => {
    const at = rim || ring.map((p) => vertex(p, finish, shade)), middle = vertex(ring.reduce((m, p) => m.map((v, n) => v + p[n] / ring.length), [0, 0, 0]), finish, shade);
    for (let i = 0; i < at.length; i++) { const a = at[i], b = at[(i + 1) % at.length]; if (flip) I.push(middle, b, a); else I.push(middle, a, b); }
  };
  return {
    // A convex outline drawn out along x from x0 to x1; `bevel` rounds the two ends' edges; ends: which ends are closed.
    prism(outline, x0, x1, finish, { bevel = 0, ends = [true, true], place = same, steps = 1, shade } = {}) {
      const shape = turnedRight(outline), low = [0, 1].map((n) => Math.min(...shape.map((p) => p[n]))), high = [0, 1].map((n) => Math.max(...shape.map((p) => p[n]))), middle = low.map((v, n) => (v + high[n]) / 2), half = low.map((v, n) => (high[n] - v) / 2), round = 4;
      const ring = (x, inset) => shape.map(([z, y]) => place([x, middle[1] + (y - middle[1]) * (1 - inset / half[1]), middle[0] + (z - middle[0]) * (1 - inset / half[0])]));
      const over = mirrors(place, [(x0 + x1) / 2, middle[1], middle[0]]), rows = [], from = ends[0] ? x0 + bevel : x0, to = ends[1] ? x1 - bevel : x1;
      const corner = (k) => { const a = (k / round) * HALF; return [bevel * (1 - Math.cos(a)), bevel * (1 - Math.sin(a))]; }; // (k 0: the cap's rim)
      if (ends[0] && bevel) for (let k = 0; k < round; k++) { const [on, inset] = corner(k); rows.push(ring(x0 + on, inset)); }
      for (let k = 0; k <= steps; k++) rows.push(ring(from + ((to - from) * k) / steps, 0));
      if (ends[1] && bevel) for (let k = round - 1; k >= 0; k--) { const [on, inset] = corner(k); rows.push(ring(x1 - on, inset)); }
      const at = grid(rows, finish, { closed: true, flip: !over, shade });
      if (ends[0]) fan(rows[0], finish, { flip: over, shade: shade ? shade(middleOf(rows[0])) : 1, rim: bevel ? at[0] : null });
      if (ends[1]) fan(rows[rows.length - 1], finish, { flip: !over, shade: shade ? shade(middleOf(rows[rows.length - 1])) : 1, rim: bevel ? at[at.length - 1] : null });
    },
    // A flat convex face at x, seen from +x (way 1) or from -x (way -1).
    face(outline, x, way, finish, { place = same, shade } = {}) { fan(turnedRight(outline).map(([z, y]) => place([x, y, z])), finish, { flip: (way > 0) !== mirrors(place, [x, 0, 0]), shade }); },
    // A profile of [radius, height], from its foot up, turned about its own y axis.
    turned(profile, finish, { place = same, sides = 32, shade } = {}) {
      grid(profile.map(([r, h]) => Array.from({ length: sides }, (unused, i) => { const t = (TAU * i) / sides; return place([r * Math.cos(t), h, r * Math.sin(t)]); })), finish, { closed: true, flip: !mirrors(place, [0.3, profile[0][1], 0.2]), shade });
    },
    // A round cord along a path of points.
    tube(path, radius, finish, { sides = 12 } = {}) {
      const rows = path.map((p, k) => {
        const a = path[Math.max(0, k - 1)], b = path[Math.min(path.length - 1, k + 1)], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, t = d.map((v) => v / l), u = Math.abs(t[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
        const s = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]], m = Math.hypot(...s) || 1, S = s.map((v) => v / m), N = [S[1] * t[2] - S[2] * t[1], S[2] * t[0] - S[0] * t[2], S[0] * t[1] - S[1] * t[0]];
        return Array.from({ length: sides }, (unused, i) => { const q = (TAU * i) / sides, c = Math.cos(q) * radius, w = Math.sin(q) * radius; return [0, 1, 2].map((n) => p[n] + c * S[n] + w * N[n]); });
      });
      grid(rows, finish, { closed: true, flip: true }); fan(rows[0], finish); fan(rows[rows.length - 1], finish, { flip: true });
    },
    // A pan-head screw with a cross in it: its own millimetres, y out of the surface.
    screw(place, r, finish, seed) {
      const turn = Math.abs(Math.sin(seed * 12.9898)) * HALF, c = Math.cos(turn), s = Math.sin(turn), h = 0.46 * r, spin = ([x, y, z]) => place([x * c - z * s, y, x * s + z * c]), over = mirrors(place, [0, 0, 0]);
      this.turned([[r, 0], [r, 0.25 * h], [0.93 * r, 0.62 * h], [0.72 * r, 0.9 * h], [0.4 * r, h], [0, h]], finish, { place: spin, sides: 20 });
      for (const q of [0, 1]) { const w = 0.13 * r, l = 0.62 * r, y = h + 0.02; fan([[-l, -w], [l, -w], [l, w], [-l, w]].map(([a, b]) => spin(q ? [-b, y, a] : [a, y, b])), 'slot', { flip: !over }); }
    },
    grid, fan,
    get vertices() { return P.length / 3; },
    // source: a point in the sealer's millimetres to the model's units; hand: -1 when that mirrors
    done(source = same, hand = 1) {
      const position = new Float32Array(P.length);
      for (let i = 0; i < P.length; i += 3) position.set(source([P[i], P[i + 1], P[i + 2]]), i);
      const index = Uint32Array.from(I); if (hand < 0) for (let i = 0; i < index.length; i += 3) { const a = index[i + 1]; index[i + 1] = index[i + 2]; index[i + 2] = a; }
      return { position, index, color: Float32Array.from(C), attributes: { tourKind: { array: Float32Array.from(K), size: 3 }, tourPlace: { array: Float32Array.from(P), size: 3 } } };
    },
  };
}
const middleOf = (ring) => ring.reduce((m, p) => m.map((v, n) => v + p[n] / ring.length), [0, 0, 0]);
// A polygon with its corners rounded: points in order, a radius each.
export function roundedOutline(points, radii, steps = 4) {
  const out = [], n = points.length;
  points.forEach((p, i) => {
    const a = points[(i + n - 1) % n], b = points[(i + 1) % n], r = Array.isArray(radii) ? radii[i] : radii, la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
    if (!(r > 0)) { out.push([...p]); return; }
    const u = [(a[0] - p[0]) / la, (a[1] - p[1]) / la], v = [(b[0] - p[0]) / lb, (b[1] - p[1]) / lb], half = Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1]))) / 2, t = Math.min(r / Math.tan(half), la * 0.49, lb * 0.49), R = t * Math.tan(half);
    const m = [u[0] + v[0], u[1] + v[1]], lm = Math.hypot(...m) || 1, c = [p[0] + (m[0] / lm) * (R / Math.sin(half)), p[1] + (m[1] / lm) * (R / Math.sin(half))], from = Math.atan2(p[1] + u[1] * t - c[1], p[0] + u[0] * t - c[0]);
    let sweep = Math.atan2(p[1] + v[1] * t - c[1], p[0] + v[0] * t - c[0]) - from; while (sweep > Math.PI) sweep -= TAU; while (sweep < -Math.PI) sweep += TAU;
    for (let k = 0; k <= steps; k++) { const q = from + (sweep * k) / steps; out.push([c[0] + R * Math.cos(q), c[1] + R * Math.sin(q)]); }
  });
  return out;
}
const box = (z0, z1, y0, y1, r, steps) => roundedOutline([[z1, y0], [z1, y1], [z0, y1], [z0, y0]], r, steps);

// ---- the base ----
function buildBase(set) {
  const m = kit(), { base, deck } = set, [x0, x1] = base.x, [y0, y1] = base.y, Z = base.z, j0 = -set.jaw / 2 - 9, j1 = set.jaw / 2 + 9;
  // (its sides lean out a little towards the foot, and the open end slopes)
  const lean = ([x, y, z]) => { const low = (y1 - y) / (y1 - y0), end = clamp01((x - (j1 + 10)) / (x1 - j1 - 10)); return [x + end * low * 9, y, z * (1 + 0.05 * low)]; };
  const foot = ([, y]) => 0.86 + 0.14 * clamp01((y - y0) / 30);
  const full = box(-Z, Z, y0, y1, [3, 7, 7, 3], 5), middle = roundedOutline([[Z, y0], [Z, deck - 27], [13, deck], [-Z, deck], [-Z, y0]], [3, 4, 2, 6, 3], 4);
  m.prism(full, x0, j0, 'white', { bevel: 6, ends: [true, false], place: lean, steps: 4, shade: foot });
  m.prism(middle, j0, x1, 'white', { bevel: 6, ends: [false, true], place: lean, steps: 12, shade: foot });
  // (the step up to the hinge's end)
  m.face(full, j0, 1, 'white', { place: lean, shade: 0.9 });
  // The jaw: a narrow raised bed with the element on it and the cloth stretched over both.
  const bed = roundedOutline([[10.5, deck - 0.2], [6.2, -0.35], [-6.2, -0.35], [-9, deck - 0.2]], [0, 2.6, 2.6, 0], 4);
  m.prism(bed, j0 + 1, j1 - 1, 'post', { steps: 1 });
  // (over the bed's own outline a third of a millimetre out: from under the clamp plate, over the top, down behind; the
  // element's own strip shows through along the middle as a slightly raised, darker band)
  const over = [[21.4, deck - 9.6], [11.6, deck + 1.5], [9.2, -6.2], [7.6, -1.6], [6.2, -0.5], [4.6, -0.18], [set.element / 2 + 0.25, -0.12], [set.element / 2 - 0.1, 0], [0, 0], [-set.element / 2 + 0.1, 0], [-set.element / 2 - 0.25, -0.12], [-4.6, -0.18], [-6.3, -0.6], [-7.6, -2.2], [-8.9, -7], [-9.8, deck + 0.5], [-16, deck + 0.35]];
  const long = 24, c0 = -set.jaw / 2 - 3, c1 = set.jaw / 2 + 3;
  m.grid(over.map(([z, y]) => Array.from({ length: long + 1 }, (unused, k) => { const x = c0 + ((c1 - c0) * k) / long; return [x, y, z]; })), 'cloth', { flip: false });
  m.grid([[set.element / 2, 0.06], [-set.element / 2, 0.06]].map(([z, y]) => Array.from({ length: 2 }, (unused, k) => [k ? c1 : c0, y, z])), 'element', { flip: false });
  // The clamp plate that holds the cloth, on the slope, with three screws.
  const down = [13 - Z, 27], ld = Math.hypot(...down), along = [-down[0] / ld, -down[1] / ld], out = [27 / ld, (Z - 13) / ld]; // (z, y): down the slope, off it
  const onSlope = ([x, h, d]) => [x, deck + along[1] * d + out[1] * h, 13 + along[0] * d + out[0] * h], plate = box(1.5, 33.5, 0, 1.5, 0.4, 2);
  const slab = (x, h, d) => onSlope([x, h, d]);
  m.prism(plate, c0 + 7, c1 - 7, 'clamp', { bevel: 0.4, steps: 1, place: ([x, y, z]) => slab(x, y, z) });
  for (const x of [-140, 3, 146]) m.screw(([a, h, b]) => slab(x + a, 1.5 + h, 18 + b), 3.4, 'steel', x);
  // At each end the element comes out from under the cloth and down to its post.
  for (const s of [-1, 1]) {
    const e = (set.jaw / 2 + 2) * s, near = (x, y, z) => [e + s * x, y, z];
    m.prism(box(-6.5, 6.5, deck, -3.2, 1, 2), Math.min(e + s * 1.5, e + s * 7), Math.max(e + s * 1.5, e + s * 7), 'post', { bevel: 0.6 });
    m.grid([-set.element / 2, set.element / 2].map((z) => [[-1.5, 0.02], [0.8, -0.1], [2.2, -1.6], [2.6, -2.9], [6, -3.05]].map(([x, y]) => near(x, y, z))), 'brass', { flip: s > 0 });
    m.screw(([x, y, z]) => [e + s * 4.4 + x, -3.1 + y, z], 2.1, 'brass', s);
  }
  // On the front of the hinge's end: a plate with four screws, two lamps (unlit) and two knobs. No lettering.
  const face = ([h, up, across]) => { const y = (y0 + y1) / 2 - 1 + up; return [(x0 + j0) / 2 + 1 + across, y, Z * (1 + 0.05 * (y1 - y) / (y1 - y0)) + h]; };
  m.prism(box(-35, 35, -40, 38, 4, 4), 0, 1.2, 'panel', { bevel: 0.4, ends: [false, true], place: ([h, up, z]) => face([h, up, z]) });
  const onFace = (up, z) => ([a, h, b]) => face([1.2 + h, up + a, z + b]);
  for (const [up, z] of [[33, -30], [33, 30], [-35, -30], [-35, 30]]) m.screw(onFace(up, z), 2.4, 'dull', up + z);
  for (const [z, lamp] of [[-17, 'red'], [17, 'green']]) {
    m.turned([[6, 0], [6, 1.6], [5.4, 2.2], [4.2, 2.2]], 'steel', { place: onFace(18, z), sides: 24 });
    m.turned([[4.2, 2], [4.1, 3.4], [3.2, 4.8], [1.7, 5.6], [0, 5.9]], lamp, { place: onFace(18, z), sides: 20 });
    m.turned([[13.5, 0], [13.5, 0.7], [13.2, 0.9], [0, 0.9]], 'dull', { place: onFace(-14, z), sides: 40 });
    const ribs = 18, ribbed = (r) => ([a, h, b]) => { const t = Math.atan2(b, a), l = Math.max(Math.hypot(a, b), 1e-6), grow = l > 1 ? r * 0.5 * (0.5 + 0.5 * Math.cos(t * ribs)) : 0; return onFace(-14, z)([a * (1 + grow / l), h, b * (1 + grow / l)]); };
    m.turned([[8.4, 0.9], [8.3, 6], [7.6, 14], [7.2, 14.8]], 'dull', { place: ribbed(1), sides: 108 });
    m.turned([[7.2, 14.8], [6.6, 15.2], [0, 15.2]], 'black', { place: ribbed(0.4), sides: 36 });
    m.prism(box(-0.55, 0.55, 0, 7.4, 0, 1), 0, 0.35, 'post', { ends: [false, true], place: ([h, a, b]) => { const q = z < 0 ? 2.3 : 0.9; return onFace(-14, z)([a * Math.cos(q) - b * Math.sin(q), 15.2 + h, a * Math.sin(q) + b * Math.cos(q)]); } });
  }
  // The hinge's bracket: a plate on the base and two ears.
  const [px, py] = set.pivot, ear = roundedOutline([[py + 9, px + 9], [y1 + 1, px + 24], [y1 + 1, px - 17], [py + 9, px - 9]].map(([y, x]) => [x, y]), [7, 1, 1, 7], 5);
  m.prism(box(-24, 24, y1, y1 + 2, 0.8, 2), px - 17, px + 26, 'drawn', { bevel: 0.6 });
  for (const s of [-1, 1]) {
    m.prism(ear, 0, 2.4, 'drawn', { bevel: 0.5, place: ([h, y, x]) => [x, y, s * (21.6 + h)] });
    m.turned([[7.2, 0], [7.2, 0.8], [6.6, 1.4], [5.6, 1.4], [5.6, 4.2], [4.9, 4.9], [0, 4.9]], 'steel', { place: ([a, h, b]) => [px + a, py + b, s * (24 + h)], sides: 28 });
  }
  for (const z of [-15, 15]) m.screw(([x, y, w]) => [px + 19 + x, y1 + 2 + y, z + w], 3, 'steel', z);
  for (const x of [x0 + 26, x1 - 20]) for (const z of [-34, 34]) m.turned([[9, y0 + 1], [8.2, y0 - 7], [7.4, y0 - 8], [0, y0 - 8]].reverse(), 'foot', { place: ([a, h, b]) => [x + a, h, z + b], sides: 24 });
  // The cord, leaving at the hinge's end.
  const cord = Array.from({ length: 26 }, (unused, k) => { const t = k / 25; return [x0 - 2 - 96 * t - 26 * Math.sin(t * 2.4), y0 + 30 - 34 * smooth(t * 1.25), 8 - 62 * t * t]; });
  m.turned([[7, 0], [6.6, 9], [5, 16], [4.4, 18]], 'dull', { place: ([a, h, b]) => [x0 - h + 1, y0 + 30 + a, 8 + b], sides: 20 });
  m.tube(cord, 3.7, 'cord');
  return m;
}
// ---- the arm (as it lies closed) ----
function buildArm(set) {
  const m = kit(), { arm } = set, [x0, x1] = arm.x, [y0, y1] = arm.y, Z = arm.z, half = set.jaw / 2 + 3;
  m.prism(box(-Z, Z, y0, y1, [2.5, 5, 5, 2.5], 5), x0, x1, 'white', { bevel: 5, steps: 8, shade: ([, y]) => 0.93 + 0.07 * clamp01((y - y0) / 10) });
  // The rubber jaw in its aluminium holder.
  m.prism(roundedOutline([[8, 3.4], [8, y0 + 0.4], [-8, y0 + 0.4], [-8, 3.4]], [0.8, 0, 0, 0.8], 2), -half, half, 'drawn', { bevel: 0.4 });
  m.prism(roundedOutline([[4.4, 0], [4.9, 3.6], [-4.9, 3.6], [-4.4, 0]], [1.1, 0, 0, 1.1], 3), -half + 1.5, half - 1.5, 'rubber', { bevel: 0.3 });
  // The knob.
  const kx = 232;
  m.turned([[13, y1 - 0.4], [13, y1 + 1.6], [12.2, y1 + 2.4], [10.8, y1 + 3], [10.3, y1 + 12], [10.8, y1 + 19], [13.5, y1 + 22.5], [21, y1 + 24.4], [26.4, y1 + 26.4], [28, y1 + 29], [27.2, y1 + 31.6], [23, y1 + 35.4], [15.5, y1 + 38.4], [7.5, y1 + 39.8], [0, y1 + 40.1]], 'black', { place: ([a, h, b]) => [kx + a, h, b], sides: 48 });
  // (the pin's sleeve in the hinge)
  m.turned([[6, -20.9], [6, 20.9]], 'drawn', { place: ([a, h, b]) => [set.pivot[0] + a, set.pivot[1] - b, h], sides: 24 });
  return m;
}

// ---- cloth over it ----
// How cloth lies over the base from the jaw to the bench it stands on: in front down over the clamp's slope, off its edge and level
// again on the bench; behind level over the deck and down its back; and past the base's open end down to the bench as well: what sticks out
// there lies on the bench beside the tool. (Checked against the base's own solid by a test.)
export const FLOOR = SEALER.base.y[0] - 8;
export const OVER = drapeOver(drapeCurve([[-280, 0], [-192, 0], [-160, 60], [-92, 72], [-50, 30], [-30, 4], [-7, 0], [7, 0], [17, -37], [46, -42], [66, -72], [126, -66], [172, 0], [280, 0]]),
  [[204, 0], [216, -7], [236, -9], [264, -40], [380, -40], [450, 0]]);
// ---- its pose ----
// press: 0 the arm up, 1 closed on work `gap` millimetres thick. The jaw is level when it is closed.
export function armAngle(press, set = SEALER) { return ((set.open * Math.PI) / 180) * (1 - clamp01(press)); }
// A press, hold and lift over a clock of 0 to 1: down, a hold, up again.
// (the bodies' own numbers, BAR: what is pressed and what presses it cannot part)
export const PRESS = Object.freeze({ down: BAR.down, up: BAR.lift });
export const pressAt = barDown;
// A point of the arm (mm, as it lies closed) at a press.
export function armPoint([x, y, z], press, gap = 0, set = SEALER) {
  const a = armAngle(press, set), c = Math.cos(a), s = Math.sin(a), [px, py] = set.pivot, dx = x - px, dy = y - py;
  return [px + dx * c - dy * s, py + dx * s + dy * c + gap, z];
}

// ---- the look: one material for the whole machine, each vertex with its finish ----
const LOOK = Object.freeze({ color: '#ffffff', vertexColors: true, roughness: 0.5, metalness: 0, machine: true, shader: Object.freeze({ key: 'tour-heat-sealer', uniforms: {},
  vertexHead: 'attribute vec3 tourKind;\nattribute vec3 tourPlace;\nvarying vec3 vKind;\nvarying vec3 vPlace;', vertex: [['#include <begin_vertex>', '#include <begin_vertex>\n\tvKind = tourKind; vPlace = tourPlace;']],
  fragmentHead: `varying vec3 vKind;
varying vec3 vPlace;
float sealerHash(vec2 p) { vec3 q = fract(p.xyx * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }`,
  fragment: [['#include <color_fragment>', `#include <color_fragment>
	float sealerPx = max(length(vec2(dFdx(vPlace.x), dFdy(vPlace.x))), 1e-4), sealerZ = max(length(vec2(dFdx(vPlace.z), dFdy(vPlace.z))), 1e-4), clothOn = step(0.5, vKind.z) * step(vKind.z, 1.5), drawnOn = step(1.5, vKind.z) * step(vKind.z, 2.5);
	{
		// (the cloth's plain weave, half a millimetre, gone before the screen is too coarse for it)
		vec2 k = vec2(vPlace.x, vPlace.z - vPlace.y) / 0.55, f = abs(fract(k) - 0.5), cell = floor(k); float seen = 1.0 - smoothstep(0.2, 0.5, max(sealerPx, sealerZ) / 0.55), over = mod(cell.x + cell.y, 2.0);
		diffuseColor.rgb *= 1.0 + clothOn * (seen * (0.12 * (over - 0.5) - 0.22 * smoothstep(0.36, 0.5, max(f.x, f.y))) + 0.03 * (sealerHash(floor(vPlace.xz / vec2(14.0, 0.55))) - 0.5));
	}`],
  ['#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
	roughnessFactor = vKind.x + drawnOn * 0.08 * (sealerHash(vec2(floor(vPlace.z * 6.0), floor(vPlace.y * 6.0))) - 0.5) * (1.0 - smoothstep(0.1, 0.4, sealerZ));`],
  ['#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n\tmetalnessFactor = vKind.y;']] }) });
export const SEALER_LOOK = LOOK;

// ===================================================================================================================
// The parts, for a rig's `procedural` list: the base and the arm. `place(name, press, more)` gives a rig's transform.
// ===================================================================================================================
const handOf = ({ x, y, z }) => Math.sign(x[0] * (y[1] * z[2] - y[2] * z[1]) - x[1] * (y[0] * z[2] - y[2] * z[0]) + x[2] * (y[0] * z[1] - y[1] * z[0])) || 1;
export function heatSealerParts({ name = 'tour-heat-sealer', frame = bodyFrame(), gap = 1, options } = {}) {
  const set = { ...SEALER, ...options }, hand = handOf(frame), { origin: o, x, y, z, unit } = frame;
  const point = ([a, b, c]) => [0, 1, 2].map((n) => o[n] + unit * (a * x[n] + b * y[n] + c * z[n])), way = ([a, b, c]) => [0, 1, 2].map((n) => unit * (a * x[n] + b * y[n] + c * z[n]));
  const names = [`${name}-base`, `${name}-arm`], [px, py] = set.pivot;
  const part = (spec) => Object.freeze({ cast: true, receive: true, material: LOOK, ...spec });
  return Object.freeze({
    set, frame, names, point, has: (part_) => names.includes(part_),
    parts: Object.freeze([part({ name: names[0], build: () => buildBase(set).done(point, hand) }), part({ name: names[1], build: () => buildArm(set).done(point, hand) })]),
    // press: 0 up, 1 closed; shown: 0 to 1, how far it has come out of the white; away: how far it stands off from its place (mm, in its own axes);
    // near, far: how far from the middle of the jaw it is drawn before it melts into the white (mm).
    place(part_, press, { shown = 1, away = [0, 0, 0], near = 1e4, far = 2e4, focus = [0, 0, 0] } = {}) {
      const move = way(away), fade = { focus: point(focus).map((v, n) => v + move[n]), near: near * unit, far: far * unit, presence: shown }, visible = shown > 0;
      if (part_ === names[0]) return { position: move, quaternion: [0, 0, 0, 1], visible, fade };
      // (a turn about the hinge: +z of the sealer lifts the knob's end; in a mirrored frame the turn is the other way)
      const a = armAngle(press, set), k = Math.sin(a / 2), q = [z[0] * k * hand, z[1] * k * hand, z[2] * k * hand, Math.cos(a / 2)], p = point([px, py, 0]), turned = rotate(q, p), lift = way([0, gap, 0]);
      return { position: p.map((v, n) => v - turned[n] + move[n] + lift[n]), quaternion: q, visible, fade };
    },
  });
}
function rotate([x, y, z, w], [a, b, c]) {
  const tx = 2 * (y * c - z * b), ty = 2 * (z * a - x * c), tz = 2 * (x * b - y * a);
  return [a + w * tx + y * tz - z * ty, b + w * ty + z * tx - x * tz, c + w * tz + x * ty - y * tx];
}
// The solids themselves (mm, closed), for the clearance test.
export const sealerSolids = (options) => { const set = { ...SEALER, ...options }; return { base: buildBase(set).done(), arm: buildArm(set).done() }; };
