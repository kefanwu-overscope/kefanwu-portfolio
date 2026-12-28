// The upper bearing cage in its welding jig (steering-jig-20270115), the steering tour's beat made-weld-cage: the jig slides onto the two chassis tubes
// from the driver's side and its clamps close; the turned cage goes down into its half-round seat; the two support tubes come in between the cage and the
// front hoop and are TIG-welded at both ends; the clamps open and the jig slides off again. What is recorded and what is our reading:
// tools/steering-assembly-20261223/README.md, "The upper cage's jig". The jig, the chassis tubes and the hoop are a loaded file (JIG_KIT); the support
// tubes and their beads are drawn here, for their colour changes as they are welded. All of it is a function of one channel, `jig`: the beat's own seconds.
// Frame: mm, the tour's axes (x across the car, y toward the driver, z up), from the middle of the cage (JIG_AT).
const MM = 0.006125;
export const JIG_AT = Object.freeze([0.020633, 0.6946082, 2.1488928]);

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], scale = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => scale(a, 1 / Math.hypot(...a)), mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const clamp = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x), smooth = (x) => { const k = clamp(x); return k * k * (3 - 2 * k); }, during = (s, from, to) => smooth((s - from) / (to - from));
const world = (p) => add(JIG_AT, scale(p, MM));
function basis(Z, hint) {
  const z = unit(Z), x = unit(cross(hint, z)), y = cross(z, x), t = x[0] + y[1] + z[2];
  if (t > 0) { const s = 0.5 / Math.sqrt(t + 1); return [(y[2] - z[1]) * s, (z[0] - x[2]) * s, (x[1] - y[0]) * s, 0.25 / s]; }
  if (x[0] > y[1] && x[0] > z[2]) { const s = 2 * Math.sqrt(1 + x[0] - y[1] - z[2]); return [0.25 * s, (y[0] + x[1]) / s, (z[0] + x[2]) / s, (y[2] - z[1]) / s]; }
  if (y[1] > z[2]) { const s = 2 * Math.sqrt(1 + y[1] - x[0] - z[2]); return [(y[0] + x[1]) / s, 0.25 * s, (z[1] + y[2]) / s, (z[0] - x[2]) / s]; }
  const s = 2 * Math.sqrt(1 + z[2] - x[0] - y[1]); return [(z[0] + x[2]) / s, (z[1] + y[2]) / s, 0.25 * s, (x[1] - y[0]) / s];
}

// A support tube's centre line and its two cut ends, a row for each of 64 lines along it: where its outside meets the cage and the hoop, where its inside
// does (mm along the tube), and the hoop's own normal there. Written by tools/steering-assembly-20261223/jig.py; the end cuts are our reading.
// <cuts>
const TUBE = Object.freeze({ start: [0, 7.4086, 1.5751], way: [0.5608258, -0.5917047, 0.5791028], v: [-0.7257913, -0.6879149, 0], w: [0.3983734, -0.4203078, -0.8152545],
  rows: [[29.73, 226.351, 29.428, 226.876, -0.093, 0.621, -0.778], [30.119, 226.662, 29.737, 227.138, -0.093, 0.614, -0.784], [30.466, 227.002, 30.011, 227.425, -0.094, 0.607, -0.789], [30.763, 227.368, 30.246, 227.734, -0.094, 0.6, -0.794], [31.005, 227.775, 30.437, 228.062, -0.097, 0.559, -0.824], [31.186, 228.308, 30.58, 228.405, -0.107, 0.405, -0.908], [31.303, 228.834, 30.673, 228.761, -0.108, 0.401, -0.91], [31.354, 229.349, 30.713, 229.127, -0.108, 0.397, -0.911], [31.337, 229.847, 30.699, 229.501, -0.108, 0.394, -0.913], [31.253, 230.324, 30.633, 229.903, -0.108, 0.392, -0.913], [31.104, 230.775, 30.515, 230.284, -0.108, 0.392, -0.914], [30.892, 231.196, 30.348, 230.639, -0.108, 0.392, -0.914], [30.622, 231.583, 30.135, 230.965, -0.108, 0.394, -0.913], [30.3, 231.932, 29.88, 231.309, -0.108, 0.396, -0.912], [29.931, 232.239, 29.588, 231.638, -0.108, 0.4, -0.91], [29.523, 232.502, 29.264, 231.949, -0.108, 0.405, -0.908], [29.085, 232.718, 28.915, 232.238, -0.097, 0.578, -0.811], [28.624, 233.021, 28.546, 232.503, -0.096, 0.598, -0.796], [28.15, 233.272, 28.165, 232.741, -0.102, 0.602, -0.792], [27.671, 233.491, 27.778, 232.943, -0.109, 0.607, -0.787], [27.195, 233.676, 27.391, 233.099, -0.114, 0.612, -0.782], [26.73, 233.826, 27.011, 233.27, -0.11, 0.655, -0.748], [26.283, 234.037, 26.641, 233.545, -0.098, 0.776, -0.623], [25.86, 234.333, 26.288, 233.795, -0.101, 0.782, -0.615], [25.466, 234.597, 25.954, 234.017, -0.102, 0.791, -0.604], [25.104, 234.824, 25.644, 234.209, -0.091, 0.829, -0.552], [24.777, 235.065, 25.358, 234.402, -0.072, 0.91, -0.409], [24.485, 235.475, 25.1, 234.747, -0.072, 0.915, -0.398], [24.229, 235.839, 24.868, 235.054, -0.067, 0.926, -0.372], [24.008, 236.156, 24.663, 235.321, -0.053, 0.948, -0.312], [23.819, 236.516, 24.485, 235.545, -0.032, 0.986, -0.161], [23.661, 237.031, 24.331, 235.841, -0.03, 0.989, -0.147], [23.531, 237.473, 24.201, 236.214, -0.023, 0.993, -0.115], [23.426, 237.837, 24.093, 236.521, -0.01, 0.998, -0.057], [23.343, 238.308, 24.005, 236.761, 0.011, 0.995, 0.103], [23.279, 238.868, 23.935, 236.93, 0.012, 0.993, 0.117], [23.231, 239.299, 23.882, 237.117, 0.014, 0.991, 0.133], [23.198, 239.595, 23.845, 237.367, 0.024, 0.984, 0.178], [23.178, 239.876, 23.821, 237.502, 0.045, 0.933, 0.358], [23.169, 240.3, 23.811, 237.527, 0.045, 0.928, 0.37], [23.172, 240.456, 23.814, 237.437, 0.044, 0.924, 0.38], [23.186, 240.35, 23.831, 237.232, 0.043, 0.921, 0.387], [23.213, 240.032, 23.861, 236.914, 0.043, 0.92, 0.389], [23.253, 239.457, 23.907, 236.487, 0.043, 0.921, 0.387], [23.308, 238.632, 23.968, 235.953, 0.042, 0.923, 0.382], [23.382, 237.565, 24.047, 235.319, 0.041, 0.926, 0.375], [23.475, 236.28, 24.144, 234.591, 0.039, 0.935, 0.353], [23.593, 235.312, 24.263, 233.775, 0.015, 0.988, 0.152], [23.736, 234.25, 24.404, 232.88, 0.014, 0.99, 0.142], [23.909, 233.104, 24.57, 232.141, 0.012, 0.991, 0.13], [24.113, 231.885, 24.761, 231.425, 0.011, 0.993, 0.116], [24.352, 230.934, 24.98, 230.69, -0.015, 0.994, -0.106], [24.625, 230.047, 25.225, 229.942, -0.017, 0.993, -0.118], [24.935, 229.154, 25.497, 229.189, -0.018, 0.991, -0.131], [25.279, 228.263, 25.795, 228.632, -0.02, 0.989, -0.145], [25.658, 227.692, 26.117, 228.161, -0.045, 0.932, -0.36], [26.067, 227.162, 26.461, 227.715, -0.046, 0.927, -0.371], [26.502, 226.667, 26.823, 227.297, -0.047, 0.923, -0.383], [26.959, 226.221, 27.198, 226.921, -0.051, 0.907, -0.418], [27.43, 226.069, 27.583, 226.793, -0.071, 0.806, -0.587], [27.909, 225.962, 27.971, 226.703, -0.072, 0.799, -0.597], [28.387, 225.9, 28.356, 226.651, -0.073, 0.792, -0.606], [28.855, 225.884, 28.731, 226.637, -0.074, 0.785, -0.615], [29.306, 226.072, 29.091, 226.663, -0.092, 0.628, -0.773]] });// </cuts>
const N = TUBE.rows.length, R = 7.9375, RI = 6.6929, AXIS = Object.freeze([0, 0.978148, 0.207912]), CAGE_R = 24.13, CAGE_HALF = 14.45;
// (the hoop's own line where a tube meets it, near enough for a 3 mm bead)
const HOOP_WAY = unit(cross(TUBE.rows[0].slice(4), TUBE.rows[Math.floor(N / 2)].slice(4)));
const flip = (p, side) => (side < 0 ? [-p[0], p[1], p[2]] : p);
const spoke = (i) => { const a = 2 * Math.PI * i / N; return add(scale(TUBE.v, Math.cos(a)), scale(TUBE.w, Math.sin(a))); };

// ---- when each thing happens, in the beat's seconds ----
export const JIG_TIMES = Object.freeze({ chassis: [0.2, 0.9], lift: [0.15, 1.0], bar: [0.95, 2.0], clamps: [1.9, 2.4], seat: [2.35, 3.05], tubes: [2.95, 3.7], torch: [3.65, 4.05], away: [7.15, 7.55], open: [7.4, 7.85], off: [7.75, 8.7] });
const T = JIG_TIMES;
// The four joints as they are welded: [the tube (1 to the picture's right), its end, from, to]. The torch lays the half in view; the half behind the tube closes after it.
const SEAMS = Object.freeze([[-1, 'cage', 4.05, 4.75], [1, 'cage', 4.95, 5.65], [1, 'hoop', 6.05, 6.55], [-1, 'hoop', 6.75, 7.2]]);
const EYE = unit([0, 0.8, 0.6]), HALF = 0.56 * Math.PI, BEHIND = 0.55, LEG = 3.1;
// The bar's saddles are half rounds facing out on two tubes that draw together toward the front: it goes on and comes off along this line only, toward the driver and a little down.
const OFF = Object.freeze([0, 0.98327, -0.18224]), OPENS = Object.freeze([0.896, -0.233, -0.377]);

// ---- the joints ----
const JOINTS = SEAMS.map(([side, end, from, to]) => {
  const near = Math.atan2(dot(EYE, TUBE.w), dot(EYE, TUBE.v)), rows = [];
  for (let i = 0; i < N; i++) {
    const out = spoke(i), k = TUBE.rows[i][end === 'cage' ? 0 : 1], corner = add(add(TUBE.start, scale(out, R)), scale(TUBE.way, k)), back = end === 'cage' ? TUBE.way : scale(TUBE.way, -1);
    let normal, onBase;
    if (end === 'cage') {
      const along = dot(corner, AXIS), from0 = sub(corner, scale(AXIS, along)); normal = unit(from0);
      const w = unit(sub(out, scale(normal, dot(out, normal)))), p = add(corner, scale(w, LEG)), a = Math.max(-CAGE_HALF + 0.3, Math.min(CAGE_HALF - 0.3, dot(p, AXIS))), r = sub(p, scale(AXIS, dot(p, AXIS)));
      onBase = add(scale(AXIS, a), scale(unit(r), CAGE_R + 0.03));
    } else {
      normal = TUBE.rows[i].slice(4);
      const w = unit(sub(out, scale(normal, dot(out, normal)))), p = add(corner, scale(w, LEG));
      // (the hoop falls away from its tangent plane: 25.4 mm round, bent only slightly here)
      const across = unit(cross(normal, HOOP_WAY)), c = dot(w, across) * LEG; onBase = sub(p, scale(normal, 12.7 - Math.sqrt(12.7 * 12.7 - c * c)));
    }
    const onTube = add(add(add(TUBE.start, scale(out, R + 0.03)), scale(TUBE.way, k)), scale(back, LEG)), middle = scale(add(onTube, onBase), 0.5), rise = unit(add(out, normal));
    let turn = 2 * Math.PI * i / N - near; turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    // (seconds of the beat at which the torch passes, or the far half closes)
    const at = Math.abs(turn) <= HALF ? from + (to - from) * (turn + HALF) / (2 * HALF) : to + BEHIND * (Math.abs(turn) - HALF) / (Math.PI - HALF);
    rows.push({ corner: flip(sub(corner, scale(rise, 0.6)), side), onTube: flip(onTube, side), onBase: flip(onBase, side), crown: flip(add(middle, scale(rise, 1.5 * (0.9 + 0.1 * Math.cos(i * 2.4)))), side), rise: flip(rise, side), out: flip(out, side), at });
  }
  return { side, end, from, to, near, rows };
});
const POINTS = 9, SPREAD = Array.from({ length: POINTS }, (unused, j) => { const t = j / (POINTS - 1); return [(1 - t) ** 2, 2 * t * (1 - t), t ** 2, 2 * t - 1]; });
const seconds = (c) => c.jig || 0;
// Colours of the metal beside and on a bead once it has cooled (linear, times the steel's own): schematic, as the tour's other welds.
const lerpStops = (stops, x) => { let k = 1; while (k < stops.length - 1 && x > stops[k][0]) k += 1; const [a, A] = stops[k - 1], [b, B] = stops[k]; return mix(A, B, clamp((x - a) / (b - a))); };
const STEEL = [0.2462, 0.26636, 0.29177], BEAD_TINT = [[0, [1.35, 1.12, 0.78]], [0.55, [1.25, 0.95, 0.72]], [0.85, [0.8, 0.72, 0.98]], [1, [0.72, 0.84, 1.12]]];
const TUBE_TINT = [[0, [0.86, 0.9, 1.0]], [3.5, [0.62, 0.78, 1.16]], [5.5, [0.82, 0.66, 0.98]], [7.5, [1.22, 0.84, 0.52]], [10, [1.24, 1.1, 0.78]], [14, [1, 1, 1]]];
function beads(pose, out, attributes) {
  const s = seconds(pose.channels), colour = attributes?.color?.array, heat = attributes?.tourHeat?.array; let v = 0;
  for (const { rows } of JOINTS) for (const row of rows) {
    const age = s - row.at, grown = smooth(age / 0.07 + 0.5), cool = smooth(age / 1.1);
    for (const [a, b, c, across] of SPREAD) {
      const p = world([0, 1, 2].map((d) => row.corner[d] + grown * (a * row.onTube[d] + b * (2 * row.crown[d] - (row.onTube[d] + row.onBase[d]) / 2) + c * row.onBase[d] - row.corner[d])));
      out[3 * v] = p[0]; out[3 * v + 1] = p[1]; out[3 * v + 2] = p[2];
      if (colour) { const tint = mix([1.5, 1.45, 1.4], lerpStops(BEAD_TINT, Math.abs(across)), cool); for (let d = 0; d < 3; d++) colour[3 * v + d] = STEEL[d] * tint[d]; }
      if (heat) heat[v] = age < -0.04 ? 0 : Math.exp(-Math.max(0, age) / 0.2) * (1 - 0.25 * across * across);
      v += 1;
    }
  }
  return out;
}
function beadIndex() {
  const index = [];
  JOINTS.forEach(({ side, end }, k) => { for (let i = 0; i < N; i++) for (let j = 0; j + 1 < POINTS; j++) { const a = (k * N + i) * POINTS + j, b = (k * N + (i + 1) % N) * POINTS + j, turned = (side > 0) !== (end === 'cage'); index.push(...(turned ? [a, b, b + 1, a, b + 1, a + 1] : [a, b + 1, b, a, a + 1, b + 1])); } });
  return Uint32Array.from(index);
}
// ---- a support tube: its outside in rows close together near each end, for the colours there, its two cut faces and a little of its bore ----
const FAR = [0, 1.5, 3, 4.5, 6, 7.5, 9, 11, 14, 20], ROWS = 2 * FAR.length + 4;
const tubeRow = (r, i) => { const [k0, k1, c0, c1] = TUBE.rows[i], n = FAR.length; return r < 2 ? [RI, r ? c0 : c0 + 20, -1, 0] : r < 2 + n ? [R, k0 + FAR[r - 2], 0, FAR[r - 2]] : r < 2 + 2 * n ? [R, k1 - FAR[2 * n + 1 - r], 1, FAR[2 * n + 1 - r]] : [RI, r === ROWS - 2 ? c1 : c1 - 20, -1, 0]; };
const tubeSeam = (side, end) => JOINTS.find((joint) => joint.side === side && joint.end === (end ? 'hoop' : 'cage')).rows;
const tubeSurface = (side) => (pose, out, attributes) => {
  const s = seconds(pose.channels), colour = attributes?.color?.array;
  for (let r = 0; r < ROWS; r++) for (let i = 0; i < N; i++) {
    const [radius, k, end, off] = tubeRow(r, i), v = r * N + i, p = flip(add(add(TUBE.start, scale(spoke(i), radius)), scale(TUBE.way, k)), side);
    out[3 * v] = p[0] * MM; out[3 * v + 1] = p[1] * MM; out[3 * v + 2] = p[2] * MM;
    if (colour) { const tint = end < 0 ? [0.7, 0.7, 0.7] : mix([1, 1, 1], lerpStops(TUBE_TINT, Math.max(0, off - LEG)), smooth((s - tubeSeam(side, end)[i].at - 0.05 * off) / 0.8)); for (let d = 0; d < 3; d++) colour[3 * v + d] = STEEL[d] * tint[d]; }
  }
  return out;
};
const tubeIndex = (side) => () => { const index = []; for (let r = 0; r + 1 < ROWS; r++) for (let i = 0; i < N; i++) { const a = r * N + i, b = r * N + (i + 1) % N; index.push(...(side > 0 ? [a, b, b + N, a, b + N, a + N] : [a, b + N, b, a, a + N, b + N])); } return Uint32Array.from(index); };

// ---- places ----
const HOME = Object.freeze([0, 0, 0, 1]);
const here = (c, pose) => seconds(c) > 0 && (pose?.assets === undefined || pose.assets === null || pose.assets.has('jig'));
// (as the next beat brings its shaft, all of this goes into the white)
const leaving = (c) => 1 - smooth((c.weldStand || 0) / 0.5);
// (while the view is close on the cage, the jig's two ends and the chassis go into the white before they would come under the words)
const closeUp = (s) => { const k = during(s, 2.7, 3.25) * (1 - during(s, 5.7, 6.3)); return { focus: JIG_AT, near: 900 * (62 / 900) ** k * MM, far: 1400 * (118 / 1400) ** k * MM, presence: 1 }; };
const loaded = (window, move) => (c, pose) => { const s = seconds(c), seen = here(c, pose) ? window(s) * leaving(c) : 0; return seen > 0 ? { visible: true, opacity: seen, position: move ? scale(move(s), MM) : [0, 0, 0], quaternion: HOME, fade: closeUp(s) } : { visible: false }; };
const barAt = (s) => 1 - during(s, ...T.bar) + during(s, ...T.off), barSeen = (s) => during(s, T.bar[0], T.bar[0] + 0.45) * (1 - during(s, T.off[1] - 0.4, T.off[1])), barMove = (s) => scale(OFF, 185 * barAt(s));
const clampMove = (side) => (s) => add(barMove(s), scale(flip(OPENS, side), 34 * (1 - during(s, ...T.clamps) + during(s, ...T.open))));
const clampSeen = (s) => during(s, T.clamps[0], T.clamps[0] + 0.25) * (1 - during(s, T.off[1] - 0.4, T.off[1]));
export const JIG_KIT = Object.freeze({
  files: Object.freeze({ jig: Object.freeze({ file: '../steering-jig-20270115/steering-jig.glb.gz', scale: MM, origin: JIG_AT }) }),
  parts: Object.freeze([['chassis', loaded((s) => during(s, ...T.chassis))], ['bar', loaded(barSeen, barMove)], ['clamp-right', loaded(clampSeen, clampMove(1))], ['clamp-left', loaded(clampSeen, clampMove(-1))]]
    .map(([node, place]) => Object.freeze({ name: `jig-${node}`, file: 'jig', node, place, dissolve: true, material: { arcLit: true, machine: true } }))),
});
const tubeSlide = (s) => scale(AXIS, 120 * (1 - during(s, ...T.tubes)));
const TUBE_MATERIAL = Object.freeze({ color: '#ffffff', vertexColors: true, roughness: 0.55, metalness: 0.85, arcLit: true });
export const JIG_PARTS = Object.freeze([
  ...[1, -1].map((side) => Object.freeze({ name: side > 0 ? 'jig-tube-right' : 'jig-tube-left', dissolve: true, material: TUBE_MATERIAL, vertices: ROWS * N, index: tubeIndex(side), colors: () => new Float32Array(ROWS * N * 3).fill(0.26), colorsMove: true,
    positions: tubeSurface(side), changed: (pose) => { const s = seconds(pose.channels); return s > SEAMS[0][2] ? Math.min(s, 9.2).toFixed(3) : 'bare'; },
    place: (c, pose) => { const s = seconds(c), seen = here(c, pose) ? during(s, T.tubes[0], T.tubes[0] + 0.35) * leaving(c) : 0; return seen > 0 ? { visible: true, opacity: seen, position: add(JIG_AT, scale(tubeSlide(s), MM)), quaternion: HOME } : { visible: false }; } })),
  Object.freeze({ name: 'jig-beads', dissolve: true, unlined: true, shadow: false, material: Object.freeze({ color: '#ffffff', vertexColors: true, roughness: 0.55, metalness: 0.8, heat: true, heatGain: 2, arcLit: true }), vertices: JOINTS.length * N * POINTS, index: beadIndex,
    colors: () => new Float32Array(JOINTS.length * N * POINTS * 3).fill(0.26), colorsMove: true, positions: beads, changed: (pose) => Math.min(seconds(pose.channels), 9.2).toFixed(3),
    place: (c, pose) => (here(c, pose) && seconds(c) > SEAMS[0][2] - 0.02 && leaving(c) > 0 ? { visible: true, opacity: leaving(c), position: [0, 0, 0], quaternion: HOME } : { visible: false }) }),
]);
// How far the cage stands off its seat: up, out of the half round, until the jig is on its tubes.
export function jigCage(c = {}, pose) {
  const s = seconds(c); if (!here(c, pose)) return null;
  const up = 92 * during(s, ...T.lift) * (1 - during(s, ...T.seat));
  return up > 0 ? { turn: HOME, about: JIG_AT, shift: scale([0, -0.207912, 0.978148], up * MM) } : null;
}
// ---- the torch: over the joint's half in view, from one joint to the next in a low arc, and in and out from the driver's side ----
const seamPoint = (joint, share) => { const turn = joint.near + HALF * (2 * share - 1), x = ((turn / (2 * Math.PI)) % 1 + 1) % 1 * N, i = Math.floor(x) % N, j = (i + 1) % N, k = x - Math.floor(x), a = joint.rows[i], b = joint.rows[j]; return { tip: add(mix(a.crown, b.crown, k), scale(mix(a.rise, b.rise, k), 0.2)), rise: unit(mix(a.rise, b.rise, k)) }; };
// (at the hoop the torch comes from the driver's side, under the rod, which comes down from above)
const torchWay = (at, { side, end }) => unit(add(scale(at.rise, end === 'cage' ? 1 : 1.3), end === 'cage' ? add(scale(EYE, 1.1), [side * 0.35, 0, 0.25]) : [side * 0.2, 0.85, 0]));
export function jigTorch(c = {}) {
  const s = seconds(c); if (!(s > T.torch[0] && s < T.away[1]) || (c.weldStand || 0) > 0) return null;
  let k = SEAMS.findIndex(([, , , to]) => s <= to); if (k < 0) k = SEAMS.length - 1;
  const joint = JOINTS[k], [side, , from, to] = SEAMS[k], share = clamp((s - from) / (to - from)), at = seamPoint(joint, share);
  let { tip } = at, way = torchWay(at, joint), arc = s >= from && s <= to ? Math.min(1, (s - from) / 0.05, (to - s) / 0.05) : 0;
  if (s < from) {
    if (k === 0) { const off = 1 - during(s, T.torch[0], from); tip = add(tip, scale(way, 150 * off)); }
    else { const was = JOINTS[k - 1], b = seamPoint(was, 1), e = during(s, was.to, from); way = unit(mix(torchWay(b, was), way, smooth(1.6 * e))); tip = add(mix(b.tip, tip, smooth((e - 0.1) / 0.6)), scale(way, 38 * Math.sin(Math.PI * e) ** 0.7)); }
  } else if (s > to) tip = add(tip, scale(way, 190 * during(s, ...T.away) ** 1));
  return { tip: world(tip), direction: way, handle: [side * 0.5, 0.4, 0.8], rod: unit([-side * 0.3, joint.end === 'cage' ? 0.5 : 0.42, joint.end === 'cage' ? 0.75 : 0.86]), rise: at.rise, arc: clamp(arc), quaternion: basis(way, [0.2, 0.1, 0.95]) };
}
