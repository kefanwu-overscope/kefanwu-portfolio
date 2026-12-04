// The steering model tour's data (2026-12-05): the Mk.8 steering project told in eleven shots on its
// two detail pages. The beats, the ideal paired-joint rig (R1), the shaft FEA's numbers and anchors,
// and the owner's U-joint ripple model (ported from MATLAB) are the 2026-12-04 tour's
// (project-model-tour-20261204.js, v2), moved here byte for byte where they are data, so the shared
// engine (project-model-tour-20261205.js) and renderer (project-model-tour-render-20261205.js) can
// tell other projects from their own data modules. tools/room-tests/model-tour.test.mjs checks that
// this tour's timeline, captions and every pose equal the 2026-12-04 module's.
//
// Text on stage is verbatim (or capitalised / end-punctuated) from the page's own data; each string
// names its source field, and the test checks every one. The FEA beats' numbers are the analysis
// result the owner chose for the page (FEA_RESULT) and the stress field's own legend; the ripple
// plots' labels are the script's own axes (RIPPLE). Eyebrows are UI section labels. Agent decisions
// are listed in the release records (releases/model-tour-v2-20261203/candidate-record.json and the
// 2026-12-03 records before it; releases/model-tours-all-20261204/engine/candidate-record.json for the move).
import { clamp01, wheelAt, beatIndexAt } from './project-model-tour-20261205.js';

// 0.155575 scene units per inch (16 source-STL matches, steering/_out/stl-match.json).
export const UNITS_PER_INCH = 0.006125 * 25.4;
// 4.0 in of rack travel per pinion revolution, in scene units per radian of pinion.
export const RACK_UNITS_PER_RADIAN = 4.0 * UNITS_PER_INCH / (2 * Math.PI);
// The live rig's nominal Cardan phase (studio-steering-motion.js), kept for the middle shaft.
export const CARDAN_PHASE = 49.6 * Math.PI / 180;
// A display range, not the steering lock.
export const DISPLAY_RANGE_DEG = 45;

const MOVING_GROUPS = ['wheel_and_upper_shaft', 'middle_shaft_and_yokes', 'lower_shaft_and_yoke'];
export const RACK_GROUP = 'rack_and_tie_rod_ends';
export const HOUSINGS = ['mat_steel_part_20', 'mat_steel_part_21', 'mat_steel_part_22'];

const cardan = (angle, bend) => Math.atan2(Math.sin(angle), bend * Math.cos(angle));
const wrap = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle));

// R1, the ideal paired-joint rig: the pinion turns with the wheel; the middle shaft keeps
// the live rig's first-joint relation; the rack moves 4.0 in per pinion revolution.
export function rigAngles(wheel, bend0) {
  if (wheel === 0) return { upper: 0, middle: 0, lower: 0 };
  return { upper: wheel, middle: wrap(cardan(wheel + CARDAN_PHASE, bend0) - cardan(CARDAN_PHASE, bend0)), lower: wheel };
}
export const rackUnits = (lower) => RACK_UNITS_PER_RADIAN * lower;
export const groupAxis = (group) => MOVING_GROUPS.indexOf(group);

// Quaternion helpers as in studio-steering-motion.js ([x, y, z, w]), so wheel 0 is the bind.
export function rotateByQuaternion(point, q) {
  const [x, y, z] = point, [qx, qy, qz, qw] = q;
  const tx = 2 * (qy * z - qz * y), ty = 2 * (qz * x - qx * z), tz = 2 * (qx * y - qy * x);
  return [x + qw * tx + qy * tz - qz * ty, y + qw * ty + qz * tx - qx * tz, z + qw * tz + qx * ty - qy * tx];
}
export function multiplyQuaternions(left, right) {
  const [x, y, z, w] = left, [a, b, c, d] = right;
  return [x * d + w * a + y * c - z * b, y * d + w * b + z * a - x * c, z * d + w * c + x * b - y * a, w * d - x * a - y * b - z * c];
}
// The pose of the rig at a wheel angle (radians): each shaft's rotation about its axis and the rack's travel.
export function rigPose(axes, bend0, wheel) {
  const angles = rigAngles(wheel, bend0);
  const rotations = [angles.upper, angles.middle, angles.lower].map((angle, index) => {
    const sine = Math.sin(angle / 2);
    return [...axes[index].direction.map((value) => value * sine), Math.cos(angle / 2)];
  });
  return { wheel, angles, rack: rackUnits(angles.lower), rotations };
}
// Where a source point of a part in a group is carried at that pose.
export function carryPoint(axes, pose, group, point) {
  if (pose.wheel === 0) return point;
  if (group === RACK_GROUP) return [point[0] + pose.rack, point[1], point[2]];
  const index = groupAxis(group);
  if (index < 0) return point;
  const axis = axes[index];
  const shifted = point.map((value, c) => value - axis.point[c]);
  return rotateByQuaternion(shifted, pose.rotations[index]).map((value, c) => value + axis.point[c]);
}

// ---- The shaft FEA (2026-12-03; von Mises 2026-12-04) ----
// A linear static analysis of the lower steering shaft (8-CP01-P11): the owner's saved
// SolidWorks Simulation study, rerun on 2026-12-03 on the final shaft geometry at 100 N·m.
// These are the numbers the owner chose for the page: 100 N·m, a factor of safety of 2.1 on
// the shaft section, 0.0842 mm maximum displacement. The plots are that rerun's displacement
// field (legend 0 to 0.0842 mm) and its von Mises stress (SolidWorks' element values averaged at
// each surface node; legend 0 to 272 MPa, the averaged field's own surface maximum, reached at a
// fixed cross-hole edge where the study holds the shaft), both in the SolidWorks default rainbow
// (blue at 0, red at the maximum; the hue runs 240 to 0 degrees)
// (assets/model-tour/steering-fea-20261204/provenance.json). An analysis, not a test: nothing
// was loaded on the car to make it.
export const FEA_RESULT = Object.freeze({
  part: 'mat_steel_part_11', torqueNm: 100, factorOfSafety: 2.1, factorOfSafetyWhere: 'on the shaft section', maxDisplacementMm: 0.0842,
  quantity: 'resultant displacement', units: 'mm',
  stress: Object.freeze({ quantity: 'von Mises stress', units: 'MPa', legendMaxMPa: 272, averaging: 'element values averaged at each surface node', peakAt: 'a fixed cross-hole edge' }),
});
export const FEA_FIELD_URL = 'assets/model-tour/steering-fea-20261204/lower-shaft-field.bin.gz';
// Where the drafting sits on the analysed shaft, in source coordinates (from the field build,
// tools/model-tour/fea-field.py; the room test checks them against the asset's own header).
// The study loads the spline bore at the U-joint end (inferred) and holds the two cross holes
// of the pinion joint.
export const FEA_ANCHORS = Object.freeze({
  loadedEndCentre: [0.020606, -0.678134, 1.066717], loadedEndInner: [0.020608, -0.771204, 0.847450],
  axisDirection: [-0.000008, 0.390717, 0.920511], outerRadius: 0.058341,
  holeA: [0.020612, -0.946125, 0.435344], holeB: [0.020612, -0.960544, 0.401374], rackEndCentre: [0.020613, -0.989652, 0.332798],
});

// ---- The U-joint ripple model (the owner's MATLAB live scripts, ported exactly) ----
// Steering_Model.mlx sweeps both bend angles beta1 and beta2 over 0:2:40 degrees with a yoke
// phasing gamma of 3 degrees and plots the peak-to-peak speed-ratio ripple as a 3D surface
// (surf(BB2, BB1, ripple_pp), view(135, 25)); Current_Steer.mlx traces the speed ratio
// w_out / w_in against the input angle for the 3 degree misalignment / 3 degree phasing case
// (beta1 27.5, beta2 30.5, gamma 3). The math below is theirs, line for line: the input sweep
// linspace(-170, 170, 3001), atan2 for each joint, MATLAB's unwrap and gradient. Checked against
// MATLAB R2025b running a copy of the scripts (tools/model-tour/ripple-reference.json; the room
// test). RIPPLE.grid holds the 3D surface to 1e-6 (rows beta2, columns beta1; the test recomputes it).
const D2R = Math.PI / 180;
function linspace(a, b, n) { const out = new Float64Array(n), n1 = n - 1; for (let i = 0; i < n; i++) out[i] = a + i * (b - a) / n1; out[0] = a; out[n1] = b; return out; }
const mmod = (x, y) => x - Math.floor(x / y) * y;
// MATLAB unwrap (tolerance pi): corrections integrate where a step exceeds pi.
export function unwrap(p) {
  const q = Float64Array.from(p); let sum = 0;
  for (let i = 1; i < p.length; i++) {
    const dp = p[i] - p[i - 1];
    let dps = mmod(dp + Math.PI, 2 * Math.PI) - Math.PI;
    if (dps === -Math.PI && dp > 0) dps = Math.PI;
    if (Math.abs(dp) >= Math.PI) sum += dps - dp;
    q[i] = p[i] + sum;
  }
  return q;
}
// MATLAB gradient with unit spacing: one-sided at the ends, central inside.
export function gradient(f) {
  const n = f.length, g = new Float64Array(n);
  g[0] = f[1] - f[0]; g[n - 1] = f[n - 1] - f[n - 2];
  for (let i = 1; i < n - 1; i++) g[i] = (f[i + 1] - f[i - 1]) / 2;
  return g;
}
export const RIPPLE_THETA_DEG = linspace(-170, 170, 3001);
// The instantaneous speed ratio w_out / w_in over the script's input sweep, for bends beta1,
// beta2 and phasing gamma (degrees).
export function speedRatio(beta1Deg, beta2Deg, gammaDeg, thetaDeg = RIPPLE_THETA_DEG) {
  const b1 = beta1Deg * D2R, b2 = beta2Deg * D2R, gamma = gammaDeg * D2R;
  const theta = Float64Array.from(thetaDeg, (v) => v * D2R);
  const phi1 = unwrap(theta.map((t) => Math.atan2(Math.sin(t) * Math.cos(b1), Math.cos(t))));
  const out = unwrap(phi1.map((p) => Math.atan2(Math.sin(p + gamma), Math.cos(p + gamma) * Math.cos(b2))));
  const dOut = gradient(out), dIn = gradient(theta);
  return dOut.map((v, i) => v / dIn[i]);
}
export function ripplePeakToPeak(beta1Deg, beta2Deg, gammaDeg) {
  let max = -Infinity, min = Infinity;
  for (const v of speedRatio(beta1Deg, beta2Deg, gammaDeg)) { if (v > max) max = v; if (v < min) min = v; }
  return max - min;
}
// The speed ratio at an input angle inside the sweep: the script's samples, linearly between them.
export function speedRatioAt(curve, thetaDeg) {
  const x = (Math.max(-170, Math.min(170, thetaDeg)) + 170) / 340 * (curve.length - 1);
  const i = Math.min(curve.length - 2, Math.floor(x)), u = x - i;
  return curve[i] + (curve[i + 1] - curve[i]) * u;
}
export const RIPPLE = Object.freeze({
  source: 'Steering_Model.mlx (3D surface) and Current_Steer.mlx (speed-ratio trace), the owner\'s MATLAB live scripts',
  gammaDeg: 3, bvals: Object.freeze(Array.from({ length: 21 }, (unused, i) => 2 * i)),
  // The 3 degree misalignment / 3 degree phasing case (the page's sensitivity case).
  sensitivity: Object.freeze({ beta1: 27.5, beta2: 30.5, gamma: 3 }),
  // MATLAB's view(135, 25) and its plot box (PlotBoxAspectRatio [1 1 0.8757], axis tight).
  view: Object.freeze({ azimuth: 135, elevation: 25, box: [1, 1, 0.8757] }),
  // The input angle on the trace is the wheel angle (a display convention: the CAD's yoke phase is
  // not measured, so theta_in = 0, the script's joint reference, is put at the wheel's straight-ahead).
  thetaFromWheel: (wheelDeg) => wheelDeg,
  grid: Object.freeze([
  [0, 0.001219, 0.004878, 0.010986, 0.019559, 0.030619, 0.044193, 0.060318, 0.079038, 0.100405, 0.124485, 0.15135, 0.18109, 0.213807, 0.249622, 0.288674, 0.331129, 0.377179, 0.42705, 0.481006, 0.539361],
  [0.001219, 0.000128, 0.003668, 0.009775, 0.018348, 0.029407, 0.042981, 0.059105, 0.077825, 0.099192, 0.12327, 0.150135, 0.179873, 0.212588, 0.2484, 0.28745, 0.329901, 0.375946, 0.42581, 0.47976, 0.538106],
  [0.004878, 0.003668, 0.000511, 0.006156, 0.014717, 0.025772, 0.039344, 0.055467, 0.074185, 0.09555, 0.119626, 0.146487, 0.176221, 0.20893, 0.244734, 0.283774, 0.326213, 0.372244, 0.422091, 0.476018, 0.534339],
  [0.010986, 0.009775, 0.006156, 0.00115, 0.008709, 0.019725, 0.033285, 0.049401, 0.068114, 0.089474, 0.113545, 0.1404, 0.170126, 0.202825, 0.238617, 0.277642, 0.320062, 0.366068, 0.415885, 0.469777, 0.528053],
  [0.019559, 0.018348, 0.014717, 0.008709, 0.002047, 0.011351, 0.024822, 0.040911, 0.059609, 0.080959, 0.105021, 0.131866, 0.16158, 0.194265, 0.23004, 0.269042, 0.311435, 0.357408, 0.407184, 0.461027, 0.519244],
  [0.030619, 0.029407, 0.025772, 0.019725, 0.011351, 0.003205, 0.014107, 0.030031, 0.048677, 0.070001, 0.094044, 0.120872, 0.15057, 0.183236, 0.218987, 0.257961, 0.30032, 0.34625, 0.395975, 0.449754, 0.507895],
  [0.044193, 0.042981, 0.039344, 0.033285, 0.024822, 0.014107, 0.004626, 0.017001, 0.035375, 0.056613, 0.080612, 0.10741, 0.137082, 0.169721, 0.205443, 0.244382, 0.286698, 0.332577, 0.38224, 0.435944, 0.493993],
  [0.060318, 0.059105, 0.055467, 0.049401, 0.040911, 0.030031, 0.017001, 0.006314, 0.020056, 0.040877, 0.064746, 0.091478, 0.121104, 0.153705, 0.189387, 0.228284, 0.270549, 0.316369, 0.365958, 0.419574, 0.477517],
  [0.079037, 0.077825, 0.074185, 0.068114, 0.059609, 0.048677, 0.035375, 0.020056, 0.008273, 0.023295, 0.046564, 0.073108, 0.102639, 0.135174, 0.170802, 0.209643, 0.251849, 0.297598, 0.347105, 0.400621, 0.458443],
  [0.100405, 0.099192, 0.09555, 0.089474, 0.080959, 0.070001, 0.056613, 0.040877, 0.023295, 0.01051, 0.026739, 0.052461, 0.081731, 0.114136, 0.149674, 0.18844, 0.23057, 0.276238, 0.32565, 0.379054, 0.436744],
  [0.124485, 0.12327, 0.119626, 0.113545, 0.105021, 0.094044, 0.080612, 0.064746, 0.046564, 0.026739, 0.01303, 0.030411, 0.058594, 0.090651, 0.126015, 0.164662, 0.206692, 0.25226, 0.301563, 0.354842, 0.412385],
  [0.15135, 0.150135, 0.146487, 0.1404, 0.131866, 0.120872, 0.10741, 0.091478, 0.073108, 0.052461, 0.030411, 0.015842, 0.034333, 0.064994, 0.099907, 0.138326, 0.180202, 0.225638, 0.274812, 0.32795, 0.385329],
  [0.18109, 0.179873, 0.176221, 0.170126, 0.16158, 0.15057, 0.137082, 0.121104, 0.102639, 0.081731, 0.058595, 0.034333, 0.018955, 0.038528, 0.071691, 0.109539, 0.151124, 0.196364, 0.24537, 0.298341, 0.355539],
  [0.213807, 0.212588, 0.20893, 0.202825, 0.194265, 0.183236, 0.169721, 0.153705, 0.135174, 0.114136, 0.090652, 0.064995, 0.038528, 0.02238, 0.043019, 0.078719, 0.119592, 0.164469, 0.213228, 0.265988, 0.322976],
  [0.249621, 0.2484, 0.244734, 0.238617, 0.230039, 0.218987, 0.205443, 0.189388, 0.170802, 0.149674, 0.126015, 0.099907, 0.071691, 0.043019, 0.026129, 0.047831, 0.086113, 0.130118, 0.178431, 0.230884, 0.287609],
  [0.288674, 0.287449, 0.283774, 0.277641, 0.269042, 0.257961, 0.244382, 0.228283, 0.209643, 0.18844, 0.164662, 0.138326, 0.109538, 0.078719, 0.047831, 0.030217, 0.05299, 0.093914, 0.141173, 0.193084, 0.249433],
  [0.331129, 0.329901, 0.326214, 0.320061, 0.311435, 0.30032, 0.286698, 0.270549, 0.251849, 0.230571, 0.206692, 0.180202, 0.151124, 0.119592, 0.086113, 0.05299, 0.034661, 0.058526, 0.102166, 0.15282, 0.208516],
  [0.377179, 0.375945, 0.372244, 0.366068, 0.357408, 0.34625, 0.332578, 0.316369, 0.297598, 0.276238, 0.25226, 0.225638, 0.196364, 0.16447, 0.130118, 0.093914, 0.058526, 0.039482, 0.064469, 0.110919, 0.16513],
  [0.427049, 0.42581, 0.422091, 0.415885, 0.407184, 0.395975, 0.38224, 0.365959, 0.347105, 0.32565, 0.301563, 0.274812, 0.24537, 0.213228, 0.178431, 0.141173, 0.102166, 0.064469, 0.044703, 0.070857, 0.12023],
  [0.481005, 0.479759, 0.476018, 0.469777, 0.461026, 0.449754, 0.435944, 0.419574, 0.400621, 0.379054, 0.354843, 0.32795, 0.298341, 0.265988, 0.230884, 0.193084, 0.15282, 0.110919, 0.070857, 0.050352, 0.077731],
  [0.53936, 0.538105, 0.534338, 0.528054, 0.519243, 0.507896, 0.493994, 0.477518, 0.458444, 0.436744, 0.412384, 0.38533, 0.355539, 0.322976, 0.287609, 0.249433, 0.208516, 0.16513, 0.12023, 0.077731, 0.056462],
  ].map(Object.freeze)),
});
// MATLAB's parula (64 colours), the colour map of the script's surf.
export const PARULA = Object.freeze([
  [0.2422, 0.1504, 0.6603],
  [0.2504, 0.165, 0.7076],
  [0.2578, 0.1818, 0.7511],
  [0.2647, 0.1978, 0.7952],
  [0.2706, 0.2147, 0.8364],
  [0.2751, 0.2342, 0.871],
  [0.2783, 0.2559, 0.8991],
  [0.2803, 0.2782, 0.9221],
  [0.2813, 0.3006, 0.9414],
  [0.281, 0.3228, 0.9579],
  [0.2795, 0.3447, 0.9717],
  [0.276, 0.3667, 0.9829],
  [0.2699, 0.3892, 0.9906],
  [0.2602, 0.4123, 0.9952],
  [0.244, 0.4358, 0.9988],
  [0.2206, 0.4603, 0.9973],
  [0.1963, 0.4847, 0.9892],
  [0.1834, 0.5074, 0.9798],
  [0.1786, 0.5289, 0.9682],
  [0.1764, 0.5499, 0.952],
  [0.1687, 0.5703, 0.9359],
  [0.154, 0.5902, 0.9218],
  [0.146, 0.6091, 0.9079],
  [0.138, 0.6276, 0.8973],
  [0.1248, 0.6459, 0.8883],
  [0.1113, 0.6635, 0.8763],
  [0.0952, 0.6798, 0.8598],
  [0.0689, 0.6948, 0.8394],
  [0.0297, 0.7082, 0.8163],
  [0.0036, 0.7203, 0.7917],
  [0.0067, 0.7312, 0.766],
  [0.0433, 0.7411, 0.7394],
  [0.0964, 0.75, 0.712],
  [0.1408, 0.7584, 0.6842],
  [0.1717, 0.767, 0.6554],
  [0.1938, 0.7758, 0.6251],
  [0.2161, 0.7843, 0.5923],
  [0.247, 0.7918, 0.5567],
  [0.2906, 0.7973, 0.5188],
  [0.3406, 0.8008, 0.4789],
  [0.3909, 0.8029, 0.4354],
  [0.4456, 0.8024, 0.3909],
  [0.5044, 0.7993, 0.348],
  [0.5616, 0.7942, 0.3045],
  [0.6174, 0.7876, 0.2612],
  [0.672, 0.7793, 0.2227],
  [0.7242, 0.7698, 0.191],
  [0.7738, 0.7598, 0.1646],
  [0.8203, 0.7498, 0.1535],
  [0.8634, 0.7406, 0.1596],
  [0.9035, 0.733, 0.1774],
  [0.9393, 0.7288, 0.21],
  [0.9728, 0.7298, 0.2394],
  [0.9956, 0.7434, 0.2371],
  [0.997, 0.7659, 0.2199],
  [0.9952, 0.7893, 0.2028],
  [0.9892, 0.8136, 0.1885],
  [0.9786, 0.8386, 0.1766],
  [0.9676, 0.8639, 0.1643],
  [0.961, 0.889, 0.1537],
  [0.9597, 0.9135, 0.1423],
  [0.9628, 0.9373, 0.1265],
  [0.9691, 0.9606, 0.1064],
  [0.9769, 0.9839, 0.0805]
]);
export function parula(u) {
  const x = clamp01(u) * (PARULA.length - 1), i = Math.min(PARULA.length - 2, Math.floor(x)), f = x - i;
  return PARULA[i].map((v, c) => v + (PARULA[i + 1][c] - v) * f);
}

// The ripple beat's trace at t: the input angle now (the wheel's) and the span of input angles the
// wheel has swept so far in this beat (the trace is drawn over that span). Seek-exact: the span is
// read from the beat's own pose keys.
export function rippleTraceAt(timeline, t) {
  const index = beatIndexAt(timeline, t), beat = timeline.beats[index];
  if (!beat?.overlays?.some((overlay) => overlay.kind === 'ripple') || t < beat.start || t > beat.end) return null;
  const wheel = wheelAt(timeline, t);
  let low = Math.min(0, wheel), high = Math.max(0, wheel);
  for (const [time, deg] of beat.pose) if (time <= t) { low = Math.min(low, deg); high = Math.max(high, deg); }
  const theta = RIPPLE.thetaFromWheel(wheel);
  return { index, wheel, theta, from: RIPPLE.thetaFromWheel(low), to: RIPPLE.thetaFromWheel(high) };
}

// ---- The rig as the shared renderer drives it ----
// prepare reads the source package's shaft axes and joints once per loaded model; pose gives the rig
// at a wheel angle (degrees, the timeline's pose channel); transform gives a part's posed transform
// (null keeps its source transform: the fixed frame); carry moves a source point of a part's group.
// The arithmetic is the 2026-12-04 renderer's, unchanged.
export const STEERING_RIG = Object.freeze({
  prepare(manifest) {
    const report = manifest.source?.motionReport;
    if (manifest.project !== 'steering' || report?.shaftAxes?.length !== 3 || !report.groups) throw new Error('Steering tour: source axes unavailable.');
    const axes = report.shaftAxes.map(({ point, direction }) => { const length = Math.hypot(...direction); return { point, direction: direction.map((v) => v / length) }; });
    const raw = report.shaftAxes.map((axis) => axis.direction);
    const bend0 = raw[0][0] * raw[1][0] + raw[0][1] * raw[1][1] + raw[0][2] * raw[1][2];
    return { axes, bend0, groups: report.groups, joints: (report.universalJoints || []).map((joint) => joint.center) };
  },
  pose: (state, { wheel }) => rigPose(state.axes, state.bend0, wheel * Math.PI / 180),
  transform(state, pose, part) {
    if (part.group === 'fixed_frame') return null;
    if (pose.wheel === 0) return { position: part.position, quaternion: part.quaternion };
    if (part.group === RACK_GROUP) return { position: [part.position[0] + pose.rack, part.position[1], part.position[2]], quaternion: part.quaternion };
    const index = groupAxis(part.group), axis = state.axes[index], rotation = pose.rotations[index];
    const shifted = part.position.map((value, c) => value - axis.point[c]);
    return { position: rotateByQuaternion(shifted, rotation).map((value, c) => value + axis.point[c]), quaternion: multiplyQuaternions(rotation, part.quaternion) };
  },
  carry: (state, pose, group, point) => carryPoint(state.axes, pose, group, point),
});

// ---- Drafting geometry (source coordinates; the 2026-12-04 renderer's, moved) ----
// The bends' centre lines and their angle arcs, from the fitted shaft axes and the joint centres.
export function bendGeometry(state) {
  const [a0, a1, a2] = state.axes, d0 = a0.direction, d1 = a1.direction, d2 = a2.direction;
  const add = (p, d, s) => p.map((v, c) => v + d[c] * s);
  const joints = state.joints;
  const J1 = joints[0], J2 = joints[1];
  // Where the input and output centre lines meet (they are coplanar): the 55 degree apex.
  const r = a2.point.map((v, c) => v - a0.point[c]);
  const dd = d0[0] * d2[0] + d0[1] * d2[1] + d0[2] * d2[2];
  const rd0 = r[0] * d0[0] + r[1] * d0[1] + r[2] * d0[2], rd2 = r[0] * d2[0] + r[1] * d2[1] + r[2] * d2[2];
  const s = (rd0 - dd * rd2) / (1 - dd * dd);
  const X = add(a0.point, d0, s);
  const upper = [add(X, d0, -0.08), add(J1, d0, 0.6)];
  const middle = [add(J2, d1, -0.12), add(J1, d1, 0.42)];
  const lower = [add(J2, d2, -0.5), add(X, d2, 0.1)];
  const arc = (centre, from, to, radius) => {
    const cosine = from[0] * to[0] + from[1] * to[1] + from[2] * to[2], angle = Math.acos(Math.min(1, cosine));
    const e = to.map((v, c) => v - cosine * from[c]), length = Math.hypot(...e), en = e.map((v) => v / length);
    return Array.from({ length: 25 }, (unused, i) => { const phi = angle * i / 24; return centre.map((v, c) => v + radius * (Math.cos(phi) * from[c] + Math.sin(phi) * en[c])); });
  };
  // Radii put each arc in the open wedge beside its joint, clear of the yokes.
  const arcs = { joint1: arc(J1, d1, d0, 0.42), joint2: arc(J2, d2, d1, 0.42), apex: arc(X, d2, d0, 0.32) };
  const fitPoints = [...upper, ...middle, ...lower, ...Object.values(arcs).flatMap((points) => [points[0], points[12], points[24]])];
  return { lines: [upper, middle, lower], arcs, centres: { joint1: J1, joint2: J2, apex: X }, fitPoints };
}
// The rack's clevis eyes (17.4 in apart), its dimension and the travel mark, at a rack offset.
export function rackGeometry(rack) {
  const eye = (sign) => [sign * 1.35345 + rack, -1.1393, 0.2626];
  const L = eye(-1), R = eye(1), down = (p, s) => [p[0], p[1], p[2] - s];
  // The travel mark rides the other eye from the leader's (both move with the rack).
  const neutral = [-1.35345, -1.1393, 0.2626];
  return { L, R, extL: [down(L, 0.07), down(L, 0.44)], extR: [down(R, 0.07), down(R, 0.44)], dim: [down(L, 0.37), down(R, 0.37)],
    tickFixed: [[neutral[0], neutral[1], 0.40], [neutral[0], neutral[1], 0.49]], tickRiding: [[L[0], L[1], 0.40], [L[0], L[1], 0.49]],
    // Where the travel label leans: toward the column (the rack's middle, at the tick's height).
    inward: [0, -1.1393, 0.49],
    fitPoints: [down(L, 0.5), down(R, 0.5), [neutral[0], neutral[1], 0.62], [-neutral[0], neutral[1], 0.62]] };
}
// The FEA beats' drafting on the analysed shaft (source coordinates, FEA_ANCHORS): the torque
// as a circular arrow round the spline bore where it went in, the fixture at the pinion joint's
// cross holes.
export function feaGeometry() {
  const { loadedEndCentre: end, loadedEndInner: inner, axisDirection: axis, outerRadius, holeA, holeB } = FEA_ANCHORS;
  const add = (p, d, k) => p.map((v, c) => v + d[c] * k);
  const centre = end.map((v, c) => (v + inner[c]) / 2);
  // Two directions across the shaft: e1 in the source X-free plane, e2 = axis x e1.
  let e1 = [1, 0, 0].map((v, c) => v - axis[0] * axis[c]);
  const l1 = Math.hypot(...e1); e1 = e1.map((v) => v / l1);
  const e2 = [axis[1] * e1[2] - axis[2] * e1[1], axis[2] * e1[0] - axis[0] * e1[2], axis[0] * e1[1] - axis[1] * e1[0]];
  // e1 faces the camera in this beat, so the 290 degree arc wraps the front of the shaft and its
  // gap falls behind it; its two ends stand just clear of the shaft's outline.
  const radius = 2 * outerRadius;
  const arc = Array.from({ length: 49 }, (unused, i) => { const phi = (-145 + 290 * i / 48) * Math.PI / 180; return add(add(centre, e1, radius * Math.cos(phi)), e2, radius * Math.sin(phi)); });
  const fixture = holeA.map((v, c) => (v + holeB[c]) / 2);
  return { centre, arc, axis, e1, e2, radius, end, fixture, holes: [holeA, holeB], far: FEA_ANCHORS.rackEndCentre, outerRadius,
    // The fixture symbol stands off the shaft's surface at the cross holes (11 mm in source units).
    fixtureRadius: 11.0 * 0.006125,
    fitPoints: [...arc.filter((unused, i) => i % 6 === 0), add(fixture, e1, 2.2 * outerRadius), add(fixture, e1, -2.2 * outerRadius)] };
}

// ---- The steering tour. Times are seconds from each beat's start. ----
// camera.dir points from the target to the camera, in source (Z-up) coordinates;
// 'source' keeps the cover's own direction. fit lists groups or part names framed in the
// beat's model zone (the stage less the caption column, and the plot panel, on wide screens).
// lines lists the parts dimmed under the veil (context); the rest are the subject, at full shade.
// v2 timing: after each camera lands, every beat runs about 1.3 times as long as on 2026-12-03,
// so each caption stays 1.25 times as long (camera moves are unchanged).
const text = (value, source) => ({ text: value, source });
// A string from the shaft FEA (checked against FEA_RESULT, not the page's data files).
const fea = (value, key) => ({ text: value, source: `fea:${key}` });
// A label of the ripple plots (the scripts' own axes and cases; checked against RIPPLE).
const plot = (value, key) => ({ text: value, source: `ripple:${key}` });
const CONTEXT_ALL_BUT_SHAFT = [{ group: 'all', except: [FEA_RESULT.part, ...HOUSINGS] }];
// fix2/c (the owner reported grey patches over the FEA field): the parts that stand in front of the
// analysed shaft in the FEA view (found by casting rays through the shaft at every stage width; the magnet mount
// and the magnet round the shaft among them) leave the stage while the field is shown, so nothing grey lies
// over it; the study analysed the shaft alone.
// They fade out as the camera lands in the displacement beat and come back as the field fades in the stress
// beat. The pinion and rack housings stay at full shade, as in every beat.
export const FEA_CLEAR = Object.freeze([
  // the upper yoke over the shaft's loaded end
  'mat_steel_part_8',
  // round the shaft: the clamp collar (14) with its two screws (39, 40), the magnet (18), and the small steel
  // parts whose screen boxes sit on the collar and the cage (28, 29, 36-38; identified only by where they sit,
  // left behind they would float beside the shaft)
  'mat_steel_part_14', 'mat_steel_part_18', 'mat_steel_part_28', 'mat_steel_part_29', 'mat_steel_part_36', 'mat_steel_part_37', 'mat_steel_part_38',
  'mat_steel_part_39', 'mat_steel_part_40',
  // the magnet mount (printed 2) and the bearing cage's other printed parts (3-9)
  'mat_printed_part_2', 'mat_printed_part_3', 'mat_printed_part_4', 'mat_printed_part_5', 'mat_printed_part_6', 'mat_printed_part_7', 'mat_printed_part_8', 'mat_printed_part_9',
]);
export const STEERING_TOUR = Object.freeze({
  key: 'steering',
  // The section's data-tour value, the subject named in the instructions, and the pieces the shared
  // renderer reads from this module (the rig, the drafting geometry, the FEA field and the ripple plots).
  id: 'steering-20261203',
  subject: 'steering',
  rig: STEERING_RIG,
  geometry: Object.freeze({ bends: bendGeometry, rack: rackGeometry, fea: feaGeometry }),
  // Camera fit extras (camera.extra): the drafting's own points.
  fit: Object.freeze({ bends: (state) => bendGeometry(state).fitPoints, rack: () => rackGeometry(0).fitPoints, fea: () => feaGeometry().fitPoints }),
  field: Object.freeze({ url: FEA_FIELD_URL, part: FEA_RESULT.part, fields: ['displacement', 'vonMises'],
    // The sweep runs along the shaft from the fixed (rack) end to the loaded end.
    axial: Object.freeze({ from: FEA_ANCHORS.rackEndCentre, to: FEA_ANCHORS.loadedEndCentre, axis: FEA_ANCHORS.axisDirection }),
    // fix2/c: the FE surface is drawn 0.4 mm nearer the camera in depth than it sits (source units; the
    // registration's largest gap to the shaft's STL is 0.30 mm), so the shaft's own facets never cut through it.
    lift: 0.4 * 0.006125 }),
  plots: Object.freeze({ ripple: Object.freeze({ RIPPLE, speedRatio, speedRatioAt, parula, thetas: RIPPLE_THETA_DEG, traceAt: rippleTraceAt }) }),
  title: 'Mk.8 steering system',
  // Where the model sits in its 3:2 cover (measured on assets/editorial/white-20261011/
  // steering-wide-1800.webp, pixels darker than 245): case-study.js scales the cover and the
  // arrival drawing by the same transform the live camera reproduces, so the hand-off is exact.
  footprint: Object.freeze({ x0: 0.300, x1: 0.699, y0: 0.160, y1: 0.839 }),
  beats: [
    {
      id: 'result', eyebrow: 'Result',
      title: text('Wheel 3.5 in closer to the driver', 'caseStudyData.steering.summary[1][1]'),
      line: text('Reduced bearing-cage mass by 0.9 kg relative to Mk.7.', 'caseStudyData.steering.chapters[0].paragraphs[0]'),
      // The plate's left lobe, between its holes: the leader comes in from the caption's side
      // without crossing the quick release or the upper yoke.
      leader: { name: 'mat_printed_part_10', point: [-0.6349, 1.2425, 2.2325] },
      duration: 5.95, travel: [0.6, 2.5], caption: [1.8, 5.6], hold: 3.95,
      camera: { dir: 'source', fit: ['wheel_and_upper_shaft', 'middle_shaft_and_yokes', 'lower_shaft_and_yoke'], margin: 1.12 },
      pose: [], lines: [],
    },
    {
      id: 'goal', eyebrow: 'Goal',
      // The deck is the page's subtitle, just above: the goal says it in the record's words.
      title: text('Improve steering reach and reduce column mass', 'caseStudyData.steering.engineering.goal'),
      line: text('A precise, serviceable path from wheel to rack.', 'caseStudyData.steering.engineering.goal'),
      leader: { name: 'mat_steel_part_12', point: [0.020633, -0.137973, 1.72755] },
      duration: 5.5, travel: [0, 1.5], fade: [0, 1.0], caption: [1.0, 5.15], hold: 3.4,
      camera: { dir: [0.78, -0.42, 0.46], fit: 'all', margin: 1.08 },
      pose: [[1.9, 0], [3.05, -45], [3.65, -45], [4.8, 0]],
      lines: [{ group: 'fixed_frame', except: HOUSINGS }],
    },
    {
      id: 'requirements', eyebrow: 'Requirements',
      title: text('Cockpit template, dashboard space, driver ingress, and chassis clearance', 'caseStudyData.steering.engineering.constraints[0]'),
      line: text('Minimal slop and backlash, a new bearing-cage mount, a column package under 50 mm wide.', 'caseStudyData.steering.engineering.constraints[0]'),
      phoneLine: text('A column package under 50 mm wide.', 'caseStudyData.steering.engineering.constraints[0]'),
      leader: { name: 'mat_steel_part_15', point: [0.0206, 0.6946, 2.1489] },
      duration: 5.5, travel: [0, 1.5], fade: [0, 1.0], caption: [1.0, 5.15], hold: 3.45,
      camera: { dir: [-0.7, -0.35, 0.62], fit: 'all', margin: 1.06 },
      pose: [],
      lines: [{ group: 'wheel_and_upper_shaft' }, { group: 'middle_shaft_and_yokes' }, { group: 'lower_shaft_and_yoke' }, { group: RACK_GROUP }],
    },
    {
      id: 'bends', eyebrow: 'Decisions',
      title: text('U-joint angles and phasing', 'caseStudyData.steering.chapters[1].title'),
      line: text('I set both bends to 27.5°, the smallest angle the physical constraints allowed.', 'caseStudyData.steering.chapters[1].paragraphs[0]'),
      leader: { name: 'mat_steel_part_4', point: [0.0206, -0.4388, 1.4757] },
      duration: 5.9, travel: [0, 1.5], fade: [0, 1.0], caption: [1.0, 5.5], hold: 4.35,
      // Side elevation, closer on the two joints and their centre lines (nothing turns here).
      camera: { dir: [1, 0, 0], fit: ['middle_shaft_and_yokes', 'lower_shaft_and_yoke', 'mat_steel_part_6', 'mat_steel_part_9', 'mat_steel_part_13'], margin: 1.12, extra: 'bends' },
      pose: [],
      lines: [{ group: 'fixed_frame', except: HOUSINGS }],
      overlays: [
        { kind: 'centerlines', draw: [1.55, 2.45], out: null },
        { kind: 'angle', at: 'joint1', label: text('27.5°', 'caseStudyData.steering.chapters[1].paragraphs[0]'), draw: [2.35, 3.1], out: [5.45, 5.75] },
        { kind: 'angle', at: 'joint2', label: text('27.5°', 'caseStudyData.steering.chapters[1].paragraphs[0]'), draw: [2.6, 3.35], out: [5.45, 5.75] },
        { kind: 'angle', at: 'apex', label: text('55°', 'caseStudyData.steering.chapters[1].paragraphs[0]'), draw: [3.25, 4.0], out: [5.45, 5.75] },
      ],
    },
    {
      id: 'phasing', eyebrow: 'Decisions',
      title: text('Smooth torque transmission', 'caseStudyData.steering.engineering.checks[1][0]'),
      line: text('Matched 27.5° bends cancel ideal speed variation.', 'caseStudyData.steering.engineering.checks[1][2]'),
      evidence: text('Calculated', 'caseStudyData.steering.engineering.checks[1][3]'),
      // The lower joint's output yoke, on the pinion's side.
      leader: { name: 'mat_steel_part_5', point: [0.0206, -0.638, 1.1460] },
      duration: 6.35, travel: [0, 1.0], caption: [0.6, 6.0], hold: 2.35,
      // Back out to the whole column before it turns: no joint close-up while turning.
      camera: { dir: [1, 0, 0], fit: 'all', margin: 1.06 },
      pose: [[1.15, 0], [2.15, 45], [2.55, 45], [4.2, -45], [4.55, -45], [5.6, 0]],
      lines: [{ group: 'fixed_frame', except: HOUSINGS }],
      // The bends' centre lines stay: the shafts turn about them.
      overlays: [{ kind: 'centerlines', draw: null, out: [5.8, 6.3] }],
    },
    {
      // The ripple analysis: the model steps aside for the script's two plots; the wheel turns as
      // in the phasing beat and the speed-ratio trace follows it, point for point. The words are
      // about the plots, so no leader runs to a part.
      id: 'ripple', eyebrow: 'Analysis',
      title: text('U-joint angle and yoke-phasing model', 'caseStudyData.steering.engineering.checks[1][1]'),
      // Under a narrow stage the caption box holds four lines at 320 px: the supplement's own label.
      phoneTitle: text('Misalignment sensitivity', 'caseStudySupplements.steering.sections[1].items[1].label'),
      line: text('The 3° misalignment / 3° phasing case reaches a 1.032 maximum speed ratio.', 'caseStudyData.steering.engineering.checks[1][2]'),
      evidence: text('Calculated', 'caseStudyData.steering.engineering.checks[1][3]'),
      leader: null,
      duration: 7.6, travel: [0, 1.2], fade: [0, 1.0], caption: [0.75, 7.0], hold: 5.8,
      // The goal beat's three-quarter view, where the wheel's turn reads (the side elevation shows the plate edge-on).
      camera: { dir: [0.78, -0.42, 0.46], fit: 'all', margin: 1.04, panel: 'ripple' },
      pose: [[2.0, 0], [3.3, -45], [3.7, -45], [5.6, 45], [6.0, 45], [7.0, 0]],
      lines: [{ group: 'fixed_frame', except: HOUSINGS }],
      overlays: [
        { kind: 'ripple', draw: [0.9, 1.9], out: [7.05, 7.45],
          labels: {
            surfaceTitle: plot('Ripple (peak-to-peak), γ = 3°', 'surfaceTitle'),
            beta1: plot('β_1 (deg)', 'beta1'), beta2: plot('β_2 (deg)', 'beta2'),
            traceTitle: plot('β_1 27.5°, β_2 30.5°, γ 3°', 'traceTitle'),
            traceY: plot('ω_out / ω_in', 'traceY'), traceX: plot('θ_in (deg)', 'traceX'),
            ideal: plot('Ideal pair', 'ideal'),
          } },
      ],
    },
    {
      // The shaft FEA, first its displacement: the analysed shaft at full shade, everything else
      // dimmed; the torque and the fixture drafted; the field sweeps on from the fixed end in
      // SolidWorks' rainbow, with its legend. Nothing turns: the shaft stays at rest (no
      // deformation shown). The field and the drafting carry on into the stress beat.
      id: 'fea', eyebrow: 'Analysis',
      title: fea('Steering shaft in torsion', 'title'),
      line: fea('At 100 N·m: maximum displacement 0.0842 mm.', 'displacement'),
      evidence: fea('FEA', 'kind'),
      // The loaded end's rim on the camera's side: the displacement maximum (it runs round the rim).
      leader: { name: 'mat_steel_part_11', point: [0.07636, -0.69761, 1.06484] },
      duration: 6.15, travel: [0, 1.5], fade: [0, 1.0], caption: [1.0, 5.75], hold: 4.2,
      camera: { dir: [1, -0.25, 0.2], fit: ['lower_shaft_and_yoke', 'mat_steel_part_14', 'mat_printed_part_2'], margin: 1.22, extra: 'fea' },
      pose: [],
      lines: CONTEXT_ALL_BUT_SHAFT,
      field: { part: FEA_RESULT.part, sweep: [1.55, 2.7], clear: { parts: FEA_CLEAR, out: [0.5, 1.3] } },
      overlays: [
        { kind: 'torque', label: fea('100 N·m', 'torque'), draw: [1.65, 2.45], out: null },
        { kind: 'fixture', label: fea('Fixed', 'fixture'), draw: [1.75, 2.55], out: null },
        { kind: 'legend', label: fea('Displacement (mm)', 'legend'), ticks: [fea('0', 'legendMin'), fea('0.0842', 'legendMax')], draw: [2.45, 3.05], out: [5.7, 6.05] },
      ],
    },
    {
      // Then its von Mises stress, in the same view: the stress wipes over the displacement from the
      // fixed end. The legend is the averaged field's own range; its top is reached at a fixed
      // cross-hole edge, where the study holds the shaft, and the words say so. The safety factor
      // is the shaft section's.
      id: 'stress', eyebrow: 'Analysis',
      title: fea('Von Mises stress at 100 N·m', 'stressTitle'),
      line: fea('Factor of safety 2.1 on the shaft section; the peak is at the fixed cross holes, where the model is held.', 'stress'),
      phoneLine: fea('Factor of safety 2.1 on the shaft section.', 'stress'),
      evidence: fea('FEA', 'kind'),
      // The hottest node on the camera's side: the edge of the upper fixed cross hole.
      leader: { name: 'mat_steel_part_11', point: [0.08126, -0.93205, 0.44605] },
      duration: 5.75, travel: null, caption: [0.35, 5.1], hold: 3.3,
      camera: { same: true },
      pose: [],
      lines: CONTEXT_ALL_BUT_SHAFT,
      field: { part: FEA_RESULT.part, stress: [0.25, 1.15], out: [5.3, 5.65], clear: { parts: FEA_CLEAR, in: [5.3, 5.65] } },
      overlays: [
        { kind: 'torque', label: fea('100 N·m', 'torque'), draw: null, out: [5.3, 5.65] },
        { kind: 'fixture', label: fea('Fixed', 'fixture'), draw: null, out: [5.3, 5.65] },
        { kind: 'legend', label: fea('Von Mises stress (MPa)', 'stressLegend'), ticks: [fea('0', 'legendMin'), fea('272', 'stressLegendMax')], draw: [0.3, 0.85], out: [5.3, 5.65] },
      ],
    },
    {
      id: 'build', eyebrow: 'Build',
      title: text('Fabricated column and rack interfaces', 'caseStudyData.steering.chapters[2].title'),
      line: text('I fabricated every steering part, waterjet-cutting rack mounts, lathe-turning shafts, and TIG-welding the chassis integration.', 'caseStudyData.steering.chapters[2].paragraphs[0]'),
      phoneLine: text('I fabricated every steering part.', 'caseStudyData.steering.chapters[2].paragraphs[0]'),
      // A vertex on the mount's outer face (its middle is hidden behind the rack clamp in this view).
      leader: { name: 'mat_steel_part_17', point: [-1.1398, -1.3571, 0.1162] },
      duration: 5.5, travel: [0, 1.5], fade: [0, 1.0], caption: [1.0, 5.15], hold: 3.45,
      camera: { dir: [0.62, -0.55, 0.56], fit: ['fixed_frame', 'lower_shaft_and_yoke', RACK_GROUP], margin: 1.1 },
      pose: [],
      lines: [{ group: 'all', except: ['mat_steel_part_11', 'mat_steel_part_12', 'mat_steel_part_13', 'mat_steel_part_14', 'mat_steel_part_15',
        'mat_steel_part_16', 'mat_steel_part_17', 'mat_steel_part_19', ...HOUSINGS] }],
    },
    {
      id: 'hardware', eyebrow: 'Final hardware',
      title: text('NARRco rack', 'projectData.steering.details[4].points[1]'),
      line: text('4.0 in of rack travel per pinion revolution (4.0 in/rev).', 'caseStudySupplements.steering.sections[3].items[2].value'),
      leader: { name: 'mat_steel_part_24', point: [1.2579, -1.1424, 0.2652] },
      duration: 7.25, travel: [0, 1.8], fade: [0, 1.0], caption: [1.1, 6.85], hold: 4.9,
      camera: { dir: [0, 1, 0.12], fit: 'all', margin: 1.06, extra: 'rack' },
      pose: [[3.1, 0], [4.15, -45], [5.3, -45], [6.35, 0]],
      lines: [{ names: ['mat_steel_part_14', 'mat_steel_part_15', 'mat_steel_part_18', 'mat_steel_part_19', 'mat_printed_part_2', 'mat_printed_part_3',
        'mat_printed_part_4', 'mat_printed_part_5', 'mat_printed_part_6', 'mat_printed_part_7', 'mat_printed_part_8', 'mat_printed_part_9'] }],
      overlays: [
        { kind: 'dimension', label: text('17.4 in', 'caseStudySupplements.steering.sections[3].items[1].value'), draw: [1.95, 3.05], out: [6.55, 6.9] },
        // Derived from the confirmed rate (0.5 in = 45/360 x 4.0 in): shown only phrased so, and
        // listed for the owner (record.json flags).
        { kind: 'travel', label: { text: '0.5 in at 45° (4.0 in/rev)', derived: '45/360 x 4.0 in/rev', source: 'caseStudySupplements.steering.sections[3].items[2].value' }, draw: [4.15, 4.5], out: [5.3, 5.6] },
      ],
    },
    {
      id: 'validation', eyebrow: 'Validation',
      title: text('Installed system has run without reported issues.', 'caseStudyData.steering.engineering.checks[3][2]'),
      line: text('50 N·m calculated design load used to size and cross-check each shaft.', 'caseStudyData.steering.engineering.checks[2][2]'),
      phoneLine: text('50 N·m calculated design load.', 'caseStudyData.steering.engineering.checks[2][2]'),
      leader: { name: 'mat_steel_part_12', point: [0.020633, -0.137973, 1.72755] },
      duration: 5.85, travel: [0, 1.8], fade: [0, 1.0], caption: [1.15, 5.45], hold: 3.75,
      camera: { home: true },
      pose: [], lines: [],
    },
  ],
});

// The module's tour, as the engine loads it (TOUR_MODULES).
export const TOUR = STEERING_TOUR;
