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
import { clamp01, wheelAt, beatIndexAt } from './project-model-tour-20261218.js';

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

// ---- The fatigue estimate (2026-12-15) ----
// The owner asked for a fatigue beat (a fatigue animation, 50 N·m, from the number of corners on the track, a minimum
// fatigue life contour plot),
// then set its case and its answer: 100 N·m, fully reversed once per corner, on the Michigan 2024 course of the brake
// simulation (a 1,260 m lap, 16 corners), over a 22 km endurance event (279 cycles); the two M4 class 12.9 cross screws,
// through-bolted with nylon lock nuts, by fastener fatigue data; the shaft's life written as predicted infinite; and,
// shown the estimate (about 4.7 and 6.0 endurance events), take 5 events for the fatigue animation and release it
// (English renderings of the owner's words; the originals are in AGENT_HANDOFF.md, 2026-12-15). The numbers below are that
// analysis' (assets/model-tour/steering-fatigue-20261215/provenance.json): an estimate, not a test. The colour on the
// screws is the static von Mises stress at 100 N·m (the amplitude of the reversed load) from the contact study, as a
// display (its peaks depend on the mesh); the life is the caption's number, not a colour (an agent decision: the owner
// asked for a minimum-life plot; the life rests on the screws' nominal section stress, which has no per-node map).
// The screws are not in the CAD: their heads, nuts and length are drawn schematic; their axes are the field's own.
export const FATIGUE_RESULT = Object.freeze({
  torqueNm: 100, cyclesPerEndurance: 279, lapM: 1260, corners: 16, enduranceKm: 22, enduranceEvents: 5, screwClass: '12.9', screwSize: 'M4',
  shaftAlternatingMPa: 127.6, legendMaxMPa: 1100, surfaceMaxMPa: 1170.064,
});
export const FATIGUE_FIELD_URL = 'assets/model-tour/steering-fatigue-20261215/cross-screws-field.bin.gz';
// The two screws as the field's surface has them (its header's anchors, fitted to each screw's surface nodes): the
// centre where the axis crosses the shaft's, the axis (head side to nut side: -t to +t), the shank's radius (mm) and
// its ends (mm along the axis; the shaft's two flats). Source coordinates.
export const FATIGUE_SCREWS = Object.freeze([
  Object.freeze({ name: 'fatigue-screw-upper', centre: [0.020525, -0.94623, 0.435289], axis: [-0.993912, -0.101426, 0.043036], radiusMm: 2, fromMm: -10.02, toMm: 9.98 }),
  Object.freeze({ name: 'fatigue-screw-lower', centre: [0.020594, -0.960463, 0.40124], axis: [-0.110179, 0.914905, -0.388342], radiusMm: 2, fromMm: -10.02, toMm: 9.98 }),
]);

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

// ---- "Fabrication" (2026-12-15; named "How it was made" until the navigator release): the second chapter's own parts ----
// The owner asked (2026-12-14) for the steering's making: TIG welds on the rack mount and between the steering
// shafts and their splined inserts, the upper bearing cage on the lathe, the lower steering shaft on the lathe
// and the mill. The parts below are built here and drawn as parts of the model: the stock, the tools, the chucks
// and the weld beads are schematic (tools/model-tour/README.md, "How it was made"); the geometry the stock is cut
// down to is the published model's own (its turned profiles were read off its meshes), so each process ends on
// the published part. The order of the operations, the tools and the work holding are inferred, not recorded.
// Every part here is hidden at rest (wheel 0, every chapter channel 0): the Design chapter, exploring and the
// tour's end show the model as published.
const MM = 0.006125; // source units per millimetre
const vAdd = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const vSub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const vScale = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const vDot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const vCross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const vNorm = (a) => vScale(a, 1 / Math.hypot(a[0], a[1], a[2]));
const vLerp = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const clampM = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x);
const smoothM = (x) => { const k = clampM(x); return k * k * (3 - 2 * k); };
const DEG = Math.PI / 180;

// A part's axis frame: s (mm) along the axis from the part's end, r (mm) out from it at the angle phi
// (from e1 toward e2 = axis x e1).
function axisFrame(origin, axis, sOffsetMm, e1) {
  const u = vNorm(axis), f1 = vNorm(e1), f2 = vCross(u, f1);
  const o = vAdd(origin, vScale(u, sOffsetMm * MM));
  const radial = (phi) => vAdd(vScale(f1, Math.cos(phi)), vScale(f2, Math.sin(phi)));
  return { o, u, e1: f1, e2: f2, radial, point: (s, r = 0, phi = 0) => vAdd(vAdd(o, vScale(u, s * MM)), vScale(radial(phi), r * MM)) };
}
// The lower steering shaft (mat_steel_part_11): s from its pinion end; the upper bearing cage (mat_steel_part_15):
// s from its lower face; the middle shaft (mat_steel_part_12): s from its middle. Fitted to the meshes' rings.
export const MADE_FRAMES = Object.freeze({
  shaft: axisFrame([0.020633, -0.912828, 0.513863], [0, 0.390731, 0.920505], -32.102, [0, 0.9205, -0.39073]),
  cage: axisFrame([0.020633, 0.695248, 2.149029], [0, 0.978148, 0.207912], -14.557, [0, -0.207912, 0.978148]),
  middle: axisFrame([0.0206328, -0.137973, 1.72755], [0, 0.771625, 0.636078], 0, [1, 0, 0]),
});

// A rotation taking the local axes X, Y, Z to the given unit vectors ([x, y, z, w]).
function quatFromBasis(X, Y, Z) {
  const m00 = X[0], m10 = X[1], m20 = X[2], m01 = Y[0], m11 = Y[1], m21 = Y[2], m02 = Z[0], m12 = Z[1], m22 = Z[2];
  const trace = m00 + m11 + m22;
  if (trace > 0) { const s = 0.5 / Math.sqrt(trace + 1); return [(m21 - m12) * s, (m02 - m20) * s, (m10 - m01) * s, 0.25 / s]; }
  if (m00 > m11 && m00 > m22) { const s = 2 * Math.sqrt(1 + m00 - m11 - m22); return [0.25 * s, (m01 + m10) / s, (m02 + m20) / s, (m21 - m12) / s]; }
  if (m11 > m22) { const s = 2 * Math.sqrt(1 + m11 - m00 - m22); return [(m01 + m10) / s, 0.25 * s, (m12 + m21) / s, (m02 - m20) / s]; }
  const s = 2 * Math.sqrt(1 + m22 - m00 - m11); return [(m02 + m20) / s, (m12 + m21) / s, 0.25 * s, (m10 - m01) / s];
}
const basisZ = (Z, hint) => { const z = vNorm(Z), x = vNorm(vCross(hint, z)); return quatFromBasis(x, vCross(z, x), z); };

// ---- plain meshes (local millimetres, scaled to source units) ----
function meshBuilder() {
  const position = [], index = [];
  const vertex = (p) => { position.push(p[0] * MM, p[1] * MM, p[2] * MM); return position.length / 3 - 1; };
  return {
    vertex, index,
    tri(a, b, c) { index.push(a, b, c); },
    // A quad of its own four vertices (a flat face).
    quad(a, b, c, d) { const i = [a, b, c, d].map(vertex); index.push(i[0], i[1], i[2], i[0], i[2], i[3]); },
    count: () => position.length / 3,
    // (machining-20261216) another built mesh, its positions already in source units
    append(built) { const base = position.length / 3; for (const v of built.position) position.push(v); for (const i of built.index) index.push(base + i); },
    done: () => ({ position: new Float32Array(position), index: new Uint32Array(index) }),
  };
}
// A cylinder along local Z from z0 to z1 (centre offset in X and Y), smooth side, flat ends; z1 may be a point (tip).
function addCylinder(m, radius, z0, z1, { segments = 32, x = 0, y = 0, tipRadius = radius, caps = true } = {}) {
  const ring = (r, z) => Array.from({ length: segments }, (unused, k) => { const a = 2 * Math.PI * k / segments; return [x + r * Math.cos(a), y + r * Math.sin(a), z]; });
  const lower = ring(radius, z0), upper = ring(tipRadius, z1);
  const li = lower.map(m.vertex), ui = upper.map(m.vertex);
  for (let k = 0; k < segments; k++) { const n = (k + 1) % segments; m.tri(li[k], li[n], ui[n]); m.tri(li[k], ui[n], ui[k]); }
  if (!caps) return;
  for (const [points, z, flip] of [[lower, z0, true], [upper, z1, false]]) {
    if (z === z1 && tipRadius === 0) continue;
    const r0 = z === z0 ? radius : tipRadius;
    if (r0 === 0) continue;
    const centre = m.vertex([x, y, z]), ids = points.map(m.vertex);
    for (let k = 0; k < segments; k++) { const n = (k + 1) % segments; if (flip) m.tri(centre, ids[n], ids[k]); else m.tri(centre, ids[k], ids[n]); }
  }
}
// A box from min to max (local mm).
function addBox(m, [x0, y0, z0], [x1, y1, z1]) {
  m.quad([x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [x1, y0, z0]); m.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]);
  m.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]); m.quad([x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0]);
  m.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]); m.quad([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]);
}
// A convex prism: a polygon in local X-Y ([x, y] mm, counter-clockwise), from z0 to z1.
function addPrism(m, polygon, z0, z1) {
  const n = polygon.length;
  for (let k = 0; k < n; k++) { const [a, b] = [polygon[k], polygon[(k + 1) % n]]; m.quad([a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1]); }
  const top = polygon.map(([x, y]) => m.vertex([x, y, z1])), bottom = polygon.map(([x, y]) => m.vertex([x, y, z0]));
  for (let k = 1; k < n - 1; k++) { m.tri(top[0], top[k], top[k + 1]); m.tri(bottom[0], bottom[k + 1], bottom[k]); }
}
// (machining-20261216) A flat face of a convex solid on vertices of its own (a crisp edge all round), wound to face
// away from the solid's centre.
function face(m, points, centre) {
  const n = vCross(vSub(points[1], points[0]), vSub(points[2], points[0]));
  const mid = vScale(points.reduce((sum, point) => vAdd(sum, point), [0, 0, 0]), 1 / points.length);
  const ordered = vDot(n, vSub(mid, centre)) < 0 ? [...points].reverse() : points;
  if (ordered.length === 4) { m.quad(...ordered); return; }
  const ids = ordered.map((point) => m.vertex(point));
  for (let k = 1; k + 1 < ids.length; k++) m.tri(ids[0], ids[k], ids[k + 1]);
}
// A box from lo to hi (local mm) with every edge bevelled by c: its 6 faces, 12 bevels and 8 corners.
function addChamferBox(m, lo, hi, c = 0) {
  const centre = [0, 1, 2].map((a) => (lo[a] + hi[a]) / 2);
  c = Math.max(0, Math.min(c, ...[0, 1, 2].map((a) => (hi[a] - lo[a]) / 2 - 1e-3)));
  const P = (ext, sg) => [0, 1, 2].map((a) => (a === ext ? (sg[a] > 0 ? hi[a] : lo[a]) : (sg[a] > 0 ? hi[a] - c : lo[a] + c)));
  const signs = (a, va, b, vb, d, vd) => { const sg = [0, 0, 0]; sg[a] = va; sg[b] = vb; sg[d] = vd; return sg; };
  for (let a = 0; a < 3; a++) {
    const b = (a + 1) % 3, d = (a + 2) % 3;
    for (const sa of [-1, 1]) face(m, [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sb, sd]) => P(a, signs(a, sa, b, sb, d, sd))), centre);
    if (c > 0) for (const sb of [-1, 1]) for (const sd of [-1, 1]) {
      face(m, [P(b, signs(a, -1, b, sb, d, sd)), P(b, signs(a, 1, b, sb, d, sd)), P(d, signs(a, 1, b, sb, d, sd)), P(d, signs(a, -1, b, sb, d, sd))], centre);
    }
  }
  if (c > 0) for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) face(m, [0, 1, 2].map((a) => P(a, [sx, sy, sz])), centre);
}
// A solid of revolution about local Z (centred at x, y): a profile of [z, r] points traced with the solid on its
// right (from the axis at the back, round the outside, back to the axis); each step a band of its own, so the edges
// between steps stay crisp.
function addTurned(m, profile, { segments = 48, x = 0, y = 0 } = {}) {
  for (let i = 0; i + 1 < profile.length; i++) {
    const [[z0, r0], [z1, r1]] = [profile[i], profile[i + 1]];
    if ((r0 === 0 && r1 === 0) || (z0 === z1 && r0 === r1)) continue;
    addCylinder(m, r0, z0, z1, { segments, x, y, tipRadius: r1, caps: false });
  }
}
// The same builder, every point first moved by f (a rotation, so faces keep their winding).
const mapped = (m, f) => ({ vertex: (point) => m.vertex(f(point)), tri: m.tri, quad: (a, b, c, d) => m.quad(f(a), f(b), f(c), f(d)), count: m.count });
const aboutZ = (angle) => ([x, y, z]) => [x * Math.cos(angle) - y * Math.sin(angle), x * Math.sin(angle) + y * Math.cos(angle), z];
// (local Z laid along local X: a turned solid along a machine's axis)
const alongX = ([x, y, z]) => [z, y, -x];
// Schematic tools, each built about its tip (the point that cuts or welds) and placed by the pose.
// A turning tool: its shank runs out radially (local +Y) and back from the tip (local +X); its tip leads (local -X).
// Its cutting end is drawn as a dark insert (the first 8 mm; schematic, the tooling is not recorded), the rest as
// the shank; coloured per vertex.
// (navigator-20261215: the insert near-black and the holder a lighter grey, so the cutting edge reads apart from its
// holder; they were #3d4248 on #7d858d)
// machining-20261216: the owner said the lathe's and the mill's material looked the same as the part's. The machines
// are now dark and neutral: the castings a dark warm grey (painted), the chucks, jaws, holders and slides dark steel,
// the inserts near-black carbide, the drills and cutters black oxide, the ways and quills a mid ground grey. No blue in
// any of them (each colour's blue at most its red); the part keeps the shaft's own bright steel.
export const MACHINE_COLOURS = Object.freeze({
  casting: '#3d3c39', ground: '#77756f', steel: '#4b4a47', jaw: '#5f5e5a', socket: '#1a1a19',
  holder: '#55534f', insert: '#1c1c1c', screw: '#2b2b2a', drill: '#2e2d2b', quill: '#85837e', knurl: '#363532',
  // (review fix: the V-blocks a lighter, satin ground finish, apart from the shaft's bright steel and the dark clamps)
  vblock: '#8f8b83', vface: '#625f59',
});
const TOOL_COLOURS = Object.freeze({ shank: MACHINE_COLOURS.holder, insert: MACHINE_COLOURS.insert });
function painter(m, colour) {
  return (hex) => { const c = [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2); while (colour.length < m.count() * 3) colour.push(...c); };
}
// A turning tool on its tool post (machining-20261216; schematic): an 80 degree rhombic insert, its cutting corner the
// tip and its top the rake face at the axis's height, with its clamp screw; the holder's head under it and its
// square shank out to the tool post (two clamp screws on top); the compound slide under the post. Local X back from the
// tip, Y radially out, Z = X x Y; up (+1 or -1) is the machine's up along local Z. Coloured per vertex.
// (machining-20261216, round 3: the compound starts 1 mm ahead of the insert's tip, was 6 mm, so it never reaches over
// a chuck's jaws as they turn, at the end of a pass that runs up to the chuck; with `slide`, the shaft's lathe, the
// cross slide under the compound, which moves in and out with the tool (its saddle is a part of its own:
// saddleGeometry))
function turningToolGeometry(up = 1, slide = false) {
  const m = meshBuilder(), colour = [], paint = painter(m, colour);
  const Z = (z0, z1) => (up > 0 ? [z0, z1] : [-z1, -z0]);
  const box = (x0, y0, z0, x1, y1, z1, c) => { const [a, b] = Z(z0, z1); addChamferBox(m, [x0, y0, a], [x1, y1, b], c); };
  addPrism(m, [[0, 0], [9.36, 1.65], [9.36, 11.15], [0, 9.5]], ...Z(-4.76, 0)); paint(TOOL_COLOURS.insert);
  const screw = (x, y, z0, z1, r) => { const [a, b] = Z(z0, z1); addTurned(m, [[a, 0], [a, r], [b, r], [b, 0]], { segments: 20, x, y }); };
  screw(4.68, 5.58, 0, 0.9, 1.9); paint(MACHINE_COLOURS.screw);
  box(0.8, 2.4, -12, 13, 16, -4.85, 0.5); box(1.5, 16, -12, 13, 58, -1.5, 0.6); paint(TOOL_COLOURS.shank);
  box(-2, 32, -16, 24, 56, 12, 1.2); paint(MACHINE_COLOURS.steel);
  screw(5, 38, 12, 16, 3.2); screw(17, 50, 12, 16, 3.2); paint(MACHINE_COLOURS.screw);
  box(-1, 26, -26, 30, 66, -16.4, 1); paint(MACHINE_COLOURS.casting);
  if (slide) { box(0, SADDLE.slide[0], -SADDLE.top, 32, SADDLE.slide[1], -26, 1); paint(MACHINE_COLOURS.steel); }
  return { ...m.done(), color: new Float32Array(colour) };
}
// A fluted cutter along local +Z from its tip (schematic): `flutes` helical flutes (30° helix) cut `depth` mm into the
// radius over fluteLength, running out into a plain shank; a 118° point (a twist drill) or a flat face (an end mill).
// The flutes only take material away, so the tool never reaches past the plain cylinder of its radius.
// machining-20261216 (the owner: the mill's tool must turn): right-hand flutes (a flute's angle grows with z, as a
// right-hand screw's thread), the hand of the usual drills and end mills, which turn clockwise seen from the spindle
// (above) and lift their chips up the flutes. They were left-hand (unseen while the tools stood still). With `lands`
// ([land, gullet] colours) the tool is coloured per vertex by how deep each point is in its flute: the lands (the
// outside, ground) light and the gullets dark, so the flutes read as they turn.
export const TOOL_HELIX = 'right';
function flutedToolGeometry(radius, length, { flutes, fluteLength, depth, point, lands = null }) {
  const m = meshBuilder(), segments = Math.max(48, flutes * 16), colour = [];
  const lead = 2 * Math.PI * radius / Math.tan(30 * DEG), tip = point ? radius / Math.tan(59 * DEG) : 0, runout = Math.min(2.5, radius * 0.6);
  const zs = [], step = Math.min(1, (fluteLength - tip) / 24);
  for (let z = tip; z < fluteLength - 1e-6; z += step) zs.push(z);
  zs.push(fluteLength, fluteLength + runout, length);
  const shade = lands ? lands.map((hex) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2)) : null;
  const tint = (r) => { if (!shade) return; const f = clampM((radius - r) / (0.55 * depth)); for (let c = 0; c < 3; c++) colour.push(shade[0][c] + (shade[1][c] - shade[0][c]) * f); };
  const rings = zs.map((z) => {
    const fade = z <= fluteLength ? 1 : Math.max(0, 1 - (z - fluteLength) / runout), twist = 2 * Math.PI * z / lead;
    return Array.from({ length: segments }, (unused, k) => {
      const a = 2 * Math.PI * k / segments, u = ((((a - twist) * flutes) / (2 * Math.PI)) % 1 + 1) % 1;
      const r = radius - depth * fade * Math.sin(Math.PI * Math.max(0, (u - 0.28) / 0.72)) ** 0.7;
      return [r * Math.cos(a), r * Math.sin(a), z];
    });
  });
  const ids = rings.map((ring) => ring.map((p) => { tint(Math.hypot(p[0], p[1])); return m.vertex(p); }));
  for (let i = 0; i + 1 < ids.length; i++) for (let k = 0; k < segments; k++) {
    const n = (k + 1) % segments; m.tri(ids[i][k], ids[i][n], ids[i + 1][n]); m.tri(ids[i][k], ids[i + 1][n], ids[i + 1][k]);
  }
  // the point or the face, and the shank's end, on vertices of their own (sharp edges)
  const first = rings[0].map((p) => { tint(Math.hypot(p[0], p[1])); return m.vertex(p); }), last = rings[rings.length - 1].map((p) => { tint(Math.hypot(p[0], p[1])); return m.vertex(p); });
  for (let k = 0; k < segments; k++) {
    const n = (k + 1) % segments;
    const centre = m.vertex([0, 0, 0]); tint(radius); m.tri(centre, first[n], first[k]);
    const end = m.vertex([0, 0, length]); tint(radius); m.tri(end, last[k], last[n]);
  }
  return shade ? { ...m.done(), color: new Float32Array(colour) } : m.done();
}
// A twist drill along local +Z from its point.
function drillGeometry(radius, length, lands = null) {
  return flutedToolGeometry(radius, length, { flutes: 2, fluteLength: length * 0.65, depth: radius * 0.42, point: true, lands });
}
// (machining-20261216: the bar dark steel, its insert carbide, its back end in a sleeve holder)
function boringBarGeometry(radius, length) {
  const m = meshBuilder(), colour = [], paint = painter(m, colour), y = -radius - 0.6;
  // the bar sits inside the bore, its cutting tip (the dark insert) on the bore's wall (local +Y)
  addCylinder(m, radius, 0, length, { segments: 36, y }); paint(TOOL_COLOURS.shank);
  addBox(m, [-1.6, -radius - 0.6, 0], [1.6, 0, 3.2]); paint(TOOL_COLOURS.insert);
  addTurned(m, [[length - 28, 0], [length - 28, radius + 4], [length - 27, radius + 5.5], [length + 2, radius + 5.5], [length + 2, 0]], { segments: 40, y });
  paint(MACHINE_COLOURS.steel);
  return { ...m.done(), color: new Float32Array(colour) };
}
// A four-flute end mill along local +Z from its cutting face.
function endMillGeometry(radius, length, lands = null) {
  return flutedToolGeometry(radius, length, { flutes: 4, fluteLength: length * 0.48, depth: radius * 0.3, point: false, lands });
}
// A three-jaw chuck (machining-20261216, in more detail; schematic): the spindle's nose and the body behind its face
// (local -Z), a groove round the body, a recess in the face; three stepped jaws gripping at gripRadius over gripLength
// (local +Z) and a key socket between each pair. Dark steel, the jaws a lighter ground steel, the sockets near-black;
// coloured per vertex. (Round 3: jawWidth, the shaft lathe's larger chuck; the jaws were, and the cage's are, 0.42 of
// the grip radius wide.)
function chuckGeometry(bodyRadius, bodyLength, gripRadius, gripLength, jawWidth = null) {
  const m = meshBuilder(), colour = [], paint = painter(m, colour), R = bodyRadius, L = bodyLength, c = Math.max(0.6, R * 0.04);
  const recess = gripRadius + 0.4, groove = -0.6 * L;
  addTurned(m, [[-L - 0.34 * R, 0], [-L - 0.34 * R, 0.6 * R], [-L, 0.6 * R], [-L, R - c], [-L + c, R], [groove, R], [groove, R - 0.5],
    [groove + 1, R - 0.5], [groove + 1, R], [-c, R], [0, R - c], [0, recess], [-3, recess], [-3, 0]], { segments: 64 });
  paint(MACHINE_COLOURS.steel);
  const step = (R - 1 - gripRadius) / 3, w = jawWidth ?? Math.max(4, gripRadius * 0.42), bevel = Math.min(0.5, step * 0.12);
  for (let k = 0; k < 3; k++) {
    const jaw = mapped(m, aboutZ((90 + 120 * k) * DEG));
    [[0, 1], [1, 0.62], [2, 0.32]].forEach(([n, high]) => addChamferBox(jaw, [gripRadius + n * step, -w / 2, 0], [gripRadius + (n + 1) * step, w / 2, gripLength * high], bevel));
  }
  paint(MACHINE_COLOURS.jaw);
  for (let k = 0; k < 3; k++) {
    const half = Math.max(1, 0.06 * R);
    addChamferBox(mapped(m, aboutZ((30 + 120 * k) * DEG)), [R - 0.35, -half, -0.3 * L - half], [R + 0.05, half, -0.3 * L + half], 0);
  }
  paint(MACHINE_COLOURS.socket);
  return { ...m.done(), color: new Float32Array(colour) };
}
// A drill held in the tailstock (machining-20261216; schematic): the drill (black oxide) along local +Z from its point,
// in a keyed drill chuck with its knurled sleeve (a drill above 16 mm: its taper shank straight in the quill), and the
// tailstock's quill behind it (ground). (The tailstock's body is its own part: tailstockGeometry; the owner asked for
// the long bar's far end to be supported, so the shaft's lathe shows its tailstock, and the quill is drawn long enough
// to reach into its barrel: QUILL_LENGTH.) Coloured per vertex.
const QUILL_LENGTH = 90;
function drillAssemblyGeometry(radius, length, quill = 16, quillLength = 46) {
  const m = meshBuilder(), colour = [], paint = painter(m, colour);
  m.append(drillGeometry(radius, length)); paint(MACHINE_COLOURS.drill);
  return chuckAndQuill(m, colour, paint, radius, length, quill, quillLength);
}
function chuckAndQuill(m, colour, paint, radius, length, quill, quillLength) {
  let back = length + 4;
  if (radius < 8) {
    const rc = Math.max(12, 2.2 * radius + 3);
    addTurned(m, [[length - 14, 0], [length - 14, radius + 1.4], [length - 6, 0.74 * rc], [length - 2, 0.84 * rc], [length - 2, rc], [length + 4, rc], [length + 4, 0]], { segments: 40 });
    paint(MACHINE_COLOURS.steel);
    addTurned(m, [[length + 4, 0], [length + 4, rc + 0.3], [length + 16, rc + 0.3], [length + 16, 0]], { segments: 40 }); paint(MACHINE_COLOURS.knurl);
    addTurned(m, [[length + 16, 0], [length + 16, 0.9 * rc], [length + 22, 0.9 * rc], [length + 22, 0]], { segments: 40 }); paint(MACHINE_COLOURS.steel);
    back = length + 22;
  } else {
    addTurned(m, [[length, 0], [length, 0.9 * radius], [length + 4, 0.8 * radius], [length + 4, 0]], { segments: 32 }); paint(MACHINE_COLOURS.drill);
  }
  addTurned(m, [[back, 0], [back, quill - 0.8], [back + 0.8, quill], [back + quillLength, quill], [back + quillLength, 0]], { segments: 40 }); paint(MACHINE_COLOURS.quill);
  return { ...m.done(), color: new Float32Array(colour) };
}
// A centre drill in the tailstock's drill chuck (machining-20261216; schematic, a size 2 combined drill and
// countersink): along local +Z from its point, a 1.6 mm pilot 2.02 mm long, the 60 degree countersink, the 5 mm body;
// the chuck and the quill behind it. The centre it cuts (CENTRE_HOLE) is the pilot and countersink's profile.
function centreDrillGeometry() {
  const m = meshBuilder(), colour = [], paint = painter(m, colour), pilot = 0.8, lip = 2.023, mouth = 4.967, body = 2.5;
  addTurned(m, [[0, 0], [0.25, 0.55], [0.4, pilot], [lip, pilot], [mouth, body], [28, body], [28, 0]], { segments: 32 }); paint(MACHINE_COLOURS.ground);
  return chuckAndQuill(m, colour, paint, body, 28, 16, QUILL_LENGTH);
}
// The live centre (machining-20261216; schematic): along local +Z from its point, the 60 degree point and nose
// (hardened, ground), the bearing housing that turns with the work (three dark flats so it is seen to turn), its taper
// shank and the tailstock's quill. The point seats in the bar's centre; the whole part turns with the bar (only the
// housing's flats show it: the quill is plain).
function liveCentreGeometry() {
  const m = meshBuilder(), colour = [], paint = painter(m, colour), nose = 6 / Math.tan(30 * DEG);
  addTurned(m, [[0, 0], [0.1, 0.06], [nose, 6], [15.5, 6], [15.5, 0]], { segments: 48 }); paint(MACHINE_COLOURS.ground);
  addTurned(m, [[15.5, 0], [15.5, 7.6], [16.3, 9], [27.4, 9], [28.2, 8.2], [28.2, 0]], { segments: 48 }); paint(MACHINE_COLOURS.steel);
  for (const a of [0, 2 * Math.PI / 3, 4 * Math.PI / 3]) addChamferBox(mapped(m, aboutZ(a)), [8.85, -1.4, 18], [9.25, 1.4, 25.6], 0);
  paint(MACHINE_COLOURS.socket);
  addTurned(m, [[28.2, 0], [28.2, 7.2], [33, 6.8], [33, 0]], { segments: 40 }); paint(MACHINE_COLOURS.steel);
  addTurned(m, [[33, 0], [33, 15.2], [33.8, 16], [33 + QUILL_LENGTH, 16], [33 + QUILL_LENGTH, 0]], { segments: 40 }); paint(MACHINE_COLOURS.quill);
  return { ...m.done(), color: new Float32Array(colour) };
}
// A mill's spindle with its tool (machining-20261216; schematic): the tool along local +Z from its cutting end, in a
// collet and its nut (the end mill) or a drill chuck (the drill), and the spindle's nose; all of it turns (the owner:
// the mill's tool must turn). The tool's lands are ground steel and its flutes dark (flutedToolGeometry's lands), so
// the flutes read as it turns; the collet nut has two spanner slots and the drill chuck its key holes and jaw marks, so
// the holder is seen to turn with it. The quill and the head (millHeadGeometry) stand still. Coloured per vertex.
const MILL_LANDS = Object.freeze(['#8b8983', '#242322']);
const millTop = (holderAt, chuck) => holderAt + (chuck ? 26 : 10);
function millSpindleGeometry(tool, holderAt, chuck) {
  const m = meshBuilder(), colour = [], paint = painter(m, colour), z = holderAt;
  m.append(tool); for (const value of tool.color) colour.push(value);
  if (!chuck) {
    addTurned(m, [[z - 3, 0], [z - 3, 8.5], [z, 12.5], [z, 15], [z + 0.8, 15.6], [z + 9.2, 15.6], [z + 10, 15], [z + 10, 0]], { segments: 48 });
    paint(MACHINE_COLOURS.steel);
    // the nut's spanner slots (dark, just proud of its face)
    for (const a of [0, Math.PI]) addChamferBox(mapped(m, aboutZ(a)), [14.2, -1.6, z + 2.2], [15.75, 1.6, z + 7.8], 0);
    paint(MACHINE_COLOURS.socket);
  } else {
    addTurned(m, [[z, 0], [z, 4.2], [z + 7, 9.2], [z + 9, 10.6], [z + 9, 13], [z + 26, 13], [z + 26, 0]], { segments: 40 });
    paint(MACHINE_COLOURS.steel);
    // its key holes, and a band of knurl
    for (const a of [0, 2 * Math.PI / 3, 4 * Math.PI / 3]) addChamferBox(mapped(m, aboutZ(a)), [12.6, -1.3, z + 11.5], [13.15, 1.3, z + 14.1], 0);
    paint(MACHINE_COLOURS.socket);
    addTurned(m, [[z + 17, 0], [z + 17, 13.25], [z + 24, 13.25], [z + 24, 0]], { segments: 40 }); paint(MACHINE_COLOURS.knurl);
  }
  const top = millTop(z, chuck);
  addTurned(m, [[top, 0], [top, 12.5], [top + 14, 12.5], [top + 14, 0]], { segments: 40 }); paint(MACHINE_COLOURS.quill);
  // a flat on the spindle's nose (its drive key)
  addChamferBox(m, [-3, 12.3, top + 2], [3, 12.8, top + 12], 0); paint(MACHINE_COLOURS.steel);
  // (frame: the camera frames the tool alone, its vertices first, as it did before the spindle; the spindle is cropped or fades)
  return { ...m.done(), color: new Float32Array(colour), frame: tool.position.length / 3 };
}
// The quill's sleeve and the head's casting above the turning spindle (they stand still). Coloured per vertex.
function millHeadGeometry(holderAt, chuck) {
  const m = meshBuilder(), colour = [], paint = painter(m, colour), top = millTop(holderAt, chuck);
  addTurned(m, [[top + 14, 0], [top + 14, 23], [top + 15.5, 24.5], [top + 70, 24.5], [top + 70, 0]], { segments: 48 });
  addChamferBox(m, [-38, -38, top + 70], [38, 52, top + 130], 3); paint(MACHINE_COLOURS.casting);
  return { ...m.done(), color: new Float32Array(colour) };
}
// A lathe's headstock (machining-20261216; schematic): a casting behind the chuck, local X along the spindle toward the
// work (its front at X = 0, running back to -length), Y the machine's up; from the ways' top (-H) to above the axis,
// with a bearing boss round the spindle. Coloured per vertex.
function headstockGeometry(k, H, length) {
  const m = meshBuilder(), colour = [], paint = painter(m, colour);
  addChamferBox(m, [-length, -H, -1.08 * k], [-4, 0.95 * k, 1.08 * k], 3);
  addTurned(mapped(m, alongX), [[-4, 0], [-4, 0.66 * k], [-1, 0.66 * k], [0, 0.66 * k - 1], [0, 0]], { segments: 48 });
  paint(MACHINE_COLOURS.casting);
  return { ...m.done(), color: new Float32Array(colour) };
}
// A lathe's tailstock (machining-20261216, the owner: the long bar's far end is supported; schematic): a casting on
// the ways facing the chuck, with its barrel round the quill and a handwheel at its back; local X toward the chuck
// (the barrel's front at X = 0, the casting back to -length), Y the machine's up, from the ways' top (-H). The quill
// (in each tool's own part) slides in the barrel. Coloured per vertex.
function tailstockGeometry(k, H, length = 90) {
  const m = meshBuilder(), colour = [], paint = painter(m, colour);
  addChamferBox(m, [-length, -H, -0.95 * k], [-6, 0.62 * k, 0.95 * k], 3);
  addTurned(mapped(m, alongX), [[-length + 6, 0], [-length + 6, 20.5], [-1, 20.5], [0, 19.5], [0, 0]], { segments: 48 });
  paint(MACHINE_COLOURS.casting);
  addTurned(mapped(m, alongX), [[-length - 9, 0], [-length - 9, 0.75 * k], [-length - 5, 0.75 * k], [-length - 5, 6], [-length, 6], [-length, 0]], { segments: 48 });
  paint(MACHINE_COLOURS.ground);
  return { ...m.done(), color: new Float32Array(colour) };
}
// A lathe's bed (machining-20261216; schematic): two ground ways on a cast bed, local X along the spindle, the ways'
// top at -H. Coloured per vertex.
function latheBedGeometry(k, H, from, to) {
  const m = meshBuilder(), colour = [], paint = painter(m, colour), w = 1.25 * k;
  addChamferBox(m, [from, -H - 0.55 * k, -w], [to, -H - 0.16 * k, w], 2.5); paint(MACHINE_COLOURS.casting);
  for (const zc of [-0.78 * k, 0.78 * k]) addChamferBox(m, [from + 2, -H - 0.16 * k - 0.5, zc - 0.2 * k], [to - 2, -H, zc + 0.2 * k], 1.2);
  paint(MACHINE_COLOURS.ground);
  return { ...m.done(), color: new Float32Array(colour) };
}
// The shaft lathe's saddle (round 3; schematic): a casting across the ways under the turning tool's cross slide, its
// top SADDLE.top mm below the axis; local X along the bed (from the tool's tip, back from the cut: dir +1 or -1), Y the
// machine's up, Z toward the tools (front), from behind the rear way to SADDLE.front. Coloured per vertex.
function saddleGeometry(k, H, dir) {
  const m = meshBuilder(), colour = [], paint = painter(m, colour), [x0, x1] = dir > 0 ? [0, SADDLE.length] : [-SADDLE.length, 0];
  addChamferBox(m, [x0, -H, -0.98 * k - 3], [x1, -SADDLE.top, SADDLE.front], 2); paint(MACHINE_COLOURS.casting);
  return { ...m.done(), color: new Float32Array(colour) };
}
// The mill's work holding (machining-20261216; schematic): a T-slot table (local X along the shaft from its pinion end,
// Y the mill's up, the axis at 0, the table's top at -T). Coloured per vertex.
function millTableGeometry(T) {
  const m = meshBuilder(), colour = [], paint = painter(m, colour);
  addChamferBox(m, [-90, -T - 26, -102], [240, -T - 9, 102], 2.5);
  for (const [z0, z1] of [[-102, -78], [-66, -12], [0, 54], [66, 102]]) addChamferBox(m, [-90, -T - 9.5, z0], [240, -T, z1], 0.8);
  paint(MACHINE_COLOURS.casting);
  return { ...m.done(), color: new Float32Array(colour) };
}
// ---- V-blocks (machining-20261216; the owner asked for the shaft to be held in V-blocks on the mill) ----
// A matched pair on the table under the shaft's 19.05 mm section, each a ground block with a 90 degree V along the
// shaft: the shaft lies in both V faces, a line of contact on each (each face 9.525 mm from the shaft's axis, the
// V's apex 9.525 * sqrt 2 below it), with a relief groove at the apex and a slot down each side for its clamp. (The
// shaft's mesh is a 36-sided prism there, its flats up to 0.036 mm inside the true radius; so that the faces touch the
// mesh as they touch the round shaft, at every index, they are drawn at `seat`, 0.02 mm in: just into the nearest
// edges, far below a pixel. Likewise the screw's pad at CLAMP.seat, the clamp's lips on the slots' roofs and the
// blocks on the table, each 0.003 mm in.) Each
// block's clamp (a stirrup) hooks into those slots and its screw comes down on the top of the shaft. Sizes schematic
// (not recorded): 24 mm long, 44 mm wide, 43.5 mm high, the V about 34 mm across. The shaft's flats and holes (s 0 to 26.9)
// overhang the near block, so neither block is under the cutter or the drill's exit. (Review fix: the blocks 24 mm
// long, was 18, and each clamp 8 mm wide at the block's end toward the pinion, was 10 mm in its middle, so the V and
// the shaft lying in it read over the block's far 14.5 mm and its end face, which faces the camera.)
// In the mill's frame: X along the shaft (s, mm), Y the mill's up, Z across; the table's top at -V_BLOCK.table.
export const V_BLOCK = Object.freeze({ length: 24, half: 22, table: 40, top: 3.5, apex: -9.505 * Math.SQRT2, relief: 1.5, reliefDepth: 3,
  slot: [-26, -22], slotDepth: 2, at: Object.freeze([50, 104]), radius: 9.525, seat: 9.505 });
function vBlockGeometry() {
  const m = meshBuilder(), colour = [], paint = painter(m, colour), B = V_BLOCK, L = B.length, W = B.half, bottom = -B.table;
  const floor = B.apex - B.reliefDepth, [slotLow, slotHigh] = B.slot;
  // below the slots (its top the slots' floor), the slots' web, the relief's floor between the wings
  addChamferBox(m, [0, bottom, -W], [L, slotLow, W], 0.8);
  addBox(m, [0.6, slotLow, -W + B.slotDepth], [L - 0.6, slotHigh, W - B.slotDepth]);
  addBox(m, [0, slotHigh, -B.relief], [L, floor, B.relief]);
  paint(MACHINE_COLOURS.vblock);
  // the two wings, each a convex prism along X from the slots up (its underside the slots' roof): the relief's wall,
  // its V face, its top with a bevel down to the outside. (Review fix: the V faces a darker ground grey than the rest
  // of the block, so the V reads beside the shaft lying in it and in the block's end faces.)
  for (const side of [-1, 1]) {
    const section = [[slotHigh, B.relief], [B.apex + B.relief, B.relief], [B.top, B.top - B.apex], [B.top, W - 1], [B.top - 1, W], [slotHigh, W]]
      .map(([y, z]) => [y, side * z]);
    const centre = [L / 2, section.reduce((sum, p) => sum + p[0], 0) / section.length, section.reduce((sum, p) => sum + p[1], 0) / section.length];
    const at = (x, [y, z]) => [x, y, z], n = section.length;
    for (let k = 0; k < n; k++) { if (k === 1) continue; const a = section[k], b = section[(k + 1) % n]; face(m, [at(0, a), at(0, b), at(L, b), at(L, a)], centre); }
    face(m, section.map((p) => at(0, p)), centre); face(m, section.map((p) => at(L, p)), centre);
    paint(MACHINE_COLOURS.vblock);
    face(m, [at(0, section[1]), at(0, section[2]), at(L, section[2]), at(L, section[1])], centre);
    paint(MACHINE_COLOURS.vface);
  }
  return { ...m.done(), color: new Float32Array(colour) };
}
// A V-block's clamp: a stirrup whose legs run down outside the block's sides and hook into its slots, a bar over the
// shaft, and a screw through the bar with a tommy bar through its head; the screw's pad comes down on the top of the
// shaft. The stirrup (vBlockClampGeometry) stays put; the screw (vBlockScrewGeometry, along local +Y from its pad)
// is turned up off the shaft while the shaft is turned to its next flat and down onto it again.
const CLAMP = Object.freeze({ x0: 1.5, x1: 9.5, bar: [17, 23], leg: [22.6, 26.2], lip: 20.6, screw: 3, pad: 3.6, pitch: 1.75, lift: 2.5, seat: 9.519 });
function vBlockClampGeometry() {
  const m = meshBuilder(), colour = [], paint = painter(m, colour), C = CLAMP, B = V_BLOCK, [slotLow, slotHigh] = B.slot;
  for (const side of [-1, 1]) {
    const [a, b] = side > 0 ? C.leg : [-C.leg[1], -C.leg[0]];
    addChamferBox(m, [C.x0, slotLow + 0.5, a], [C.x1, C.bar[1], b], 0.6);
    const [la, lb] = side > 0 ? [C.lip, C.leg[0] + 0.1] : [-C.leg[0] - 0.1, -C.lip];
    // (the lip bears up on the slot's roof)
    addChamferBox(m, [C.x0, slotLow + 0.5, la], [C.x1, slotHigh + 0.003, lb], 0.3);
  }
  // the bar, with a boss round the screw's hole
  addChamferBox(m, [C.x0, C.bar[0], -C.leg[1]], [C.x1, C.bar[1], C.leg[1]], 0.8);
  // (a turned solid about local Z, stood up along the mill's up: a rotation about X)
  addTurned(mapped(m, ([x, y, z]) => [x + (C.x0 + C.x1) / 2, z, -y]), [[C.bar[1], 0], [C.bar[1], 5.2], [C.bar[1] + 2.5, 5.2], [C.bar[1] + 2.5, 0]], { segments: 32 });
  paint(MACHINE_COLOURS.steel);
  return { ...m.done(), color: new Float32Array(colour) };
}
function vBlockScrewGeometry() {
  const m = meshBuilder(), colour = [], paint = painter(m, colour), C = CLAMP;
  // along local +Z from its pad: the pad, the threaded shank, the head; the tommy bar across the head (local X)
  addTurned(m, [[0, 0], [0, C.pad], [1.6, C.pad], [2.2, C.screw], [24, C.screw], [24, 5], [31, 5], [31.8, 4.4], [31.8, 0]], { segments: 28 });
  paint(MACHINE_COLOURS.screw);
  addCylinder(mapped(m, ([x, y, z]) => [z, y, 27.6 - x]), 1.4, -10, 10, { segments: 14 });
  paint(MACHINE_COLOURS.quill);
  return { ...m.done(), color: new Float32Array(colour) };
}
// A TIG torch, back from the tungsten's tip along local +Z: the tungsten, a ceramic cup, the dark head and its
// back cap (schematic proportions; no handle). Coloured per vertex.
const TORCH_COLOURS = Object.freeze({ tungsten: '#8e9399', cup: '#b9a796', head: '#34383d' });
function torchGeometry() {
  const m = meshBuilder(), colour = [];
  const paint = (hex) => { const c = [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2); while (colour.length < m.count() * 3) colour.push(...c); };
  addCylinder(m, 0.35, 0, 6, { segments: 12, tipRadius: 1.2 }); paint(TORCH_COLOURS.tungsten);
  addCylinder(m, 4.6, 3.5, 24, { segments: 32, tipRadius: 7.2 }); paint(TORCH_COLOURS.cup);
  addCylinder(m, 7.6, 24, 28, { segments: 32, tipRadius: 9.2 });
  addCylinder(m, 9.2, 28, 50, { segments: 32 });
  addCylinder(m, 6.4, 50, 64, { segments: 32, tipRadius: 5.8 }); paint(TORCH_COLOURS.head);
  return { ...m.done(), color: new Float32Array(colour) };
}
// The arc: a small bright point at the torch's tip, shown only while a bead is laid.
// A sphere of radius 1 mm about its own origin, squashed by `scale` ([x, y, z]); `heat` gives a vertex its heat.
function sphereGeometry({ rings = 10, segments = 20, scale = [1, 1, 1], heat = null } = {}) {
  const m = meshBuilder(), ids = [], heats = [];
  for (let i = 0; i <= rings; i++) for (let k = 0; k < segments; k++) {
    const a = Math.PI * i / rings, b = 2 * Math.PI * k / segments, p = [Math.sin(a) * Math.cos(b), Math.sin(a) * Math.sin(b), Math.cos(a)];
    ids.push(m.vertex([p[0] * scale[0], p[1] * scale[1], p[2] * scale[2]])); if (heat) heats.push(heat(p));
  }
  for (let i = 0; i < rings; i++) for (let k = 0; k < segments; k++) { const n = (k + 1) % segments, a = i * segments; m.tri(ids[a + k], ids[a + segments + k], ids[a + segments + n]); m.tri(ids[a + k], ids[a + segments + n], ids[a + n]); }
  return heat ? { ...m.done(), heat: new Float32Array(heats) } : m.done();
}
// The arc's bright core (machining-20261216; the owner asked for light and molten metal while welding): a short cone of
// light along local +Z from the pool (0.75 mm across at z 0.1) up to the tungsten's tip (0.22 mm at z 1.95), unlit.
function arcCoreGeometry() {
  const m = meshBuilder();
  addCylinder(m, 0.75, 0.1, 1.95, { segments: 16, tipRadius: 0.22 });
  return m.done();
}

// ---- a turned part: stock cut down by its operations ----
// The workpiece is {s0 <= s <= s1, inner(s) <= r <= outer(s)}: outer starts at the stock's radius, inner at 0.
// 'od' cuts the outside to its knots' radius behind a front moving from `from` to `to`; 'bore' opens the inside
// to its knots' radius the same way; 'face' turns the outside of [from, to] down to nothing (a face or a cut-off).
function knotsAt(knots, s) {
  if (s < knots[0][0] || s > knots[knots.length - 1][0]) return null;
  for (let i = 1; i < knots.length; i++) {
    const [sa, ra] = knots[i - 1], [sb, rb] = knots[i];
    if (s <= sb) return sb > sa ? ra + (rb - ra) * (s - sa) / (sb - sa) : rb;
  }
  return knots[knots.length - 1][1];
}
const frontOf = (op, cut) => op.from + (op.to - op.from) * cut;
function radiiAt(part, cuts, s) {
  let outer = part.R0, inner = 0;
  part.ops.forEach((op, k) => {
    const cut = cuts[k];
    if (op.kind === 'swap') return;
    if (!(cut > 0) || !op.knots) {
      if (cut > 0 && op.kind === 'face' && s >= op.from && s <= op.to) outer = Math.min(outer, part.R0 * (1 - cut));
      return;
    }
    const f = frontOf(op, cut), lo = Math.min(op.from, f), hi = Math.max(op.from, f);
    if (s < lo || s > hi) return;
    const r = knotsAt(op.knots, s);
    if (r === null) return;
    if (op.kind === 'od') outer = Math.min(outer, r); else inner = Math.max(inner, r);
  });
  return [outer, Math.min(inner, outer)];
}
// The closed profile (s, r): up the outside, down the inside; a fixed number of points (vertical steps kept).
function turnedProfile(part, cuts) {
  const candidates = [part.s0, part.s1];
  part.ops.forEach((op, k) => { if (op.kind === 'swap') return; candidates.push(op.from, op.to, op.knots ? frontOf(op, cuts[k]) : op.from); for (const [s] of op.knots || []) candidates.push(s); });
  // Only the stretch that still has material: a faced-off end (outer 0) is not drawn as a disc over its bore.
  const eps = 1e-5, solid = (s) => { const [outer, inner] = radiiAt(part, cuts, s); return outer > inner + 1e-6; };
  const sorted = [...new Set(candidates.map((s) => Math.min(part.s1, Math.max(part.s0, s))))].sort((a, b) => a - b);
  let sA = part.s0, sB = part.s1;
  for (const s of sorted) if (s < part.s1 && solid(Math.min(part.s1 - eps, s + eps))) { sA = s; break; }
  for (const s of [...sorted].reverse()) if (s > part.s0 && solid(Math.max(part.s0 + eps, s - eps))) { sB = s; break; }
  const inside = (s) => Math.min(sB - eps, Math.max(sA + eps, s));
  const stations = candidates.map((s) => Math.min(sB, Math.max(sA, s))).sort((a, b) => a - b);
  const outer = [], inner = [];
  for (const s of stations) {
    const left = radiiAt(part, cuts, inside(s - eps)), right = radiiAt(part, cuts, inside(s + eps));
    outer.push([s, left[0]], [s, right[0]]);
    inner.push([s, left[1]], [s, right[1]]);
  }
  inner.reverse();
  return [...outer, ...inner];
}
// Revolved: each profile segment is its own pair of rings (a sharp shoulder between segments).
const RING = 72;
const turnedPoints = (part) => 4 * (2 + part.ops.reduce((n, op) => (op.kind === 'swap' ? n : n + 3 + (op.knots ? op.knots.length : 0)), 0));
function turnedIndex(part) {
  const segments = turnedPoints(part), index = new Uint32Array(segments * RING * 6);
  let o = 0;
  for (let j = 0; j < segments; j++) {
    const a = 2 * j * RING, b = a + RING;
    for (let k = 0; k < RING; k++) {
      const n = (k + 1) % RING;
      index[o++] = a + k; index[o++] = a + n; index[o++] = b + k;
      index[o++] = a + n; index[o++] = b + n; index[o++] = b + k;
    }
  }
  return index;
}
// (round 3: with `cut`, each vertex's surface as well: [1 if freshly cut (turned, faced, bored) else 0 (the bar's own
// outside and its sawn ends), and where it is across its feed marks (mm: along the axis on a turned face, out from it on
// a faced one)], the stock's look, stockTone in the renderer)
export function turnedSurface(part, a, b) {
  const radial = Math.abs(b[0] - a[0]) < Math.abs(b[1] - a[1]);
  const end = (s) => Math.abs(s - part.s0) < 1e-6 || Math.abs(s - part.s1) < 1e-6;
  const fresh = radial ? !end(a[0]) : Math.max(a[1], b[1]) < part.R0 - 1e-6;
  return { fresh: fresh ? 1 : 0, across: radial ? 1 : 0 };
}
function turnedPositions(part, cuts, out, cut = null) {
  const profile = turnedProfile(part, cuts), frame = part.frame, count = profile.length;
  const cos = Array.from({ length: RING }, (unused, k) => Math.cos(2 * Math.PI * k / RING)), sin = cos.map((unused, k) => Math.sin(2 * Math.PI * k / RING));
  let o = 0, c = 0;
  for (let j = 0; j < count; j++) {
    const surface = cut ? turnedSurface(part, profile[j], profile[(j + 1) % count]) : null;
    for (const [s, r] of [profile[j], profile[(j + 1) % count]]) {
      const base = vAdd(frame.o, vScale(frame.u, s * MM));
      if (cut) for (let k = 0; k < RING; k++) { cut[c++] = surface.fresh; cut[c++] = surface.across ? r : s; }
      for (let k = 0; k < RING; k++) {
        const c = cos[k] * r * MM, d = sin[k] * r * MM;
        out[o++] = base[0] + frame.e1[0] * c + frame.e2[0] * d; out[o++] = base[1] + frame.e1[1] * c + frame.e2[1] * d; out[o++] = base[2] + frame.e1[2] * c + frame.e2[2] * d;
      }
    }
  }
  return out;
}

// ---- the chapter's channels: each beat's progress, 0 at rest ----
// A lathe channel runs 0 to 1 while the bar fades in, then 1 + k to 2 + k through operation k, then one more
// unit while the tools and chuck leave; within an operation the tool comes in (to 0.2), cuts (to 0.8) and backs off.
const opAt = (v, k) => clampM(v - 1 - k);
const cutAt = (p) => clampM((p - 0.2) / 0.6);
// A tool's place within one operation: in from its park to the start, along the cut, back out to its park.
function toolPath(p, park, start, along, end) {
  if (p < 0.2) return vLerp(park, start, smoothM(p / 0.2));
  if (p <= 0.8) return along(cutAt(p));
  return vLerp(end, park, smoothM((p - 0.8) / 0.2));
}
// The opacity of a tool used by operations first..last: in over its first approach, out over its last retreat.
function toolOpacity(v, first, last) {
  const a = opAt(v, first), b = opAt(v, last);
  if (a <= 0 || b >= 1) return 0;
  return Math.min(smoothM(a / 0.12), smoothM((1 - b) / 0.12));
}

// ---- the lower steering shaft on the lathe (schematic order and work holding) ----
// A 25.4 mm bar (the order sheet's round bar for the steering shafts; that it was this bar is inferred), held by its
// pinion end: face the top end, turn the 22 mm outside, turn the 19.05 mm outside with its cone, drill the top bore;
// then held by the top end: face the pinion end to length and bore it, with its entry chamfer. The cut-to profile is
// the published shaft's.
// (machining-20261216, the owner: the bar is long, so its far end is supported too. After the top end is faced, a
// centre drill in the tailstock's quill cuts a 60 degree centre; the live centre then holds the bar's free end in it
// through both outside passes; the quill withdraws and the tailstock slides back for the drill, whose bore takes the
// centre away, so the finished part is still the published shaft. The pinion end is only faced and bored, held in
// the chuck, so it has no centre. The sizes of the centre, the centre drill and the tailstock are schematic.)
const SHAFT_TURN = Object.freeze({
  frame: MADE_FRAMES.shaft, s0: -14, s1: 133, R0: 12.7,
  ops: [
    { kind: 'face', from: 130.167, to: 133, tool: 'turnTop', at: 130.167 },
    { kind: 'bore', from: 131, to: 125.2, knots: [[125.2, 0.8], [127.223, 0.8], [130.167, 2.5], [133, 2.5]], tool: 'centreTop', park: 8 },
    { kind: 'od', from: 130.167, to: -2, knots: [[-2, 11], [130.167, 11]], tool: 'turnTop' },
    { kind: 'od', from: 130.167, to: 44.064, knots: [[44.064, 11], [45.539, 9.525], [130.167, 9.525]], tool: 'turnTop' },
    { kind: 'bore', from: 134, to: 91.28, knots: [[91.28, 6.413], [133, 6.413]], tool: 'drillTop' },
    { kind: 'swap' },
    { kind: 'face', from: -14, to: 0, tool: 'turnEnd', at: 0 },
    { kind: 'bore', from: -2, to: 24.131, knots: [[0, 9.207], [1.271, 7.937], [24.131, 7.937]], tool: 'drillEnd' },
  ],
});
const LATHE_OPS = SHAFT_TURN.ops.length; // 8
const cutsOf = (part, v) => part.ops.map((op, k) => (op.kind === 'swap' ? 0 : cutAt(opAt(v, k))));
// The tools' radial side: below the shaft on screen (the lathe beats' camera has e1 down).
const SHAFT_TOOL_PHI = 0;

// ---- the upper bearing cage on the lathe ----
// A 76.2 mm bar (the order sheet's 3 in rod for the upper bearing cage; its length here is schematic), held by one
// end: face, turn the 48.26 mm outside with its chamfer, drill through, bore the top bearing seat; then held by
// its outside: face the other end to length, bore the other bearing seat and chamfer that end.
const CAGE_TURN = Object.freeze({
  frame: MADE_FRAMES.cage, s0: -12, s1: 31, R0: 38.1,
  ops: [
    { kind: 'face', from: 28.892, to: 31, tool: 'turnTop', at: 28.892 },
    { kind: 'od', from: 28.892, to: -1, knots: [[-1, 24.129], [27.622, 24.129], [28.892, 22.859]], tool: 'turnTop' },
    { kind: 'bore', from: 32, to: -5, knots: [[-5, 12.278], [31, 12.278]], tool: 'drill' },
    { kind: 'bore', from: 31, to: 17.462, knots: [[17.462, 20.637], [27.622, 20.637], [28.892, 21.907]], tool: 'barTop' },
    { kind: 'swap' },
    { kind: 'face', from: -12, to: 0, tool: 'turnEnd', at: 0 },
    { kind: 'bore', from: -2, to: 12.382, knots: [[0, 21.907], [1.27, 20.637], [12.382, 20.637]], tool: 'barEnd' },
    { kind: 'od', from: -1, to: 1.27, knots: [[0, 22.859], [1.27, 24.129]], tool: 'turnEnd' },
  ],
});
const CAGE_TOOL_PHI = Math.PI;

// Where a lathe tool is at channel value v (null when it is not in use).
function latheToolAt(part, name, v, phi) {
  const frame = part.frame, ops = part.ops;
  const uses = ops.map((op, k) => (op.tool === name ? k : -1)).filter((k) => k >= 0);
  if (!uses.length) return null;
  const opacity = toolOpacity(v, uses[0], uses[uses.length - 1]);
  if (!(opacity > 0)) return { visible: false };
  // the operation in hand: the last one begun
  let k = uses[0];
  for (const use of uses) if (v - 1 >= use) k = use;
  const op = ops[k], p = opAt(v, k), top = op.from > 0 && name !== 'turnEnd' && name !== 'drillEnd' && name !== 'barEnd';
  const sideSign = top ? 1 : -1, pt = (s, r) => frame.point(s, r, phi);
  const outward = vScale(frame.u, sideSign);
  let position, quaternion;
  if (op.kind === 'face' || op.kind === 'od') {
    const tip = op.kind === 'face' ? (cut) => [op.at, part.R0 * (1 - cut)] : (cut) => { const s = frontOf(op, cut); return [s, knotsAt(op.knots, s)]; };
    const [sStart, rStart] = tip(0), [sEnd, rEnd] = tip(1);
    const park = top ? pt(part.s1 + 10, part.R0 + 9) : pt(part.s0 - 10, part.R0 + 9);
    position = toolPath(p, park, pt(sStart, rStart), (cut) => pt(...tip(cut)), pt(sEnd, rEnd + (op.kind === 'face' ? 0 : 2)));
    // local X back from the tip (away from the cut), local Y out along the radius
    const X = outward, Y = frame.radial(phi);
    quaternion = quatFromBasis(X, Y, vCross(X, Y));
  } else {
    // drills and boring bars come in along the axis from their end
    const r = op.tool.startsWith('bar') ? op.knots[op.knots.length - 2][1] : 0;
    const park = pt(op.from + sideSign * (op.park ?? 30), r), start = pt(op.from, r);
    position = toolPath(p, park, start, (cut) => pt(frontOf(op, cut), r), pt(op.to, r));
    quaternion = basisZ(outward, frame.radial(phi));
  }
  return { visible: true, opacity, position, quaternion };
}

// ---- the lower steering shaft on the mill: four flats, then two cross holes ----
// The shaft (as published) indexes about its axis (the wheel channel turns it) so each flat faces the cutter above it;
// the material the cutter takes is drawn back on as caps (the flats) and plugs (the holes) and removed as it cuts.
// Flats: normals at 5.5 + 90k degrees (from e1 toward e2), 9.995 mm from the axis, from the pinion end to
// 26.924 mm; cross holes 5.05 mm across through opposite flats, at 12.163 mm (along 5.5 degrees) and 18.19 mm
// (along 95.5 degrees). These are the CAD's numbers and the mesh follows the CAD; the real part's holes are 4.05 mm
// (the owner, 2026-12-15), which the page's caption states.
const FLAT = Object.freeze({ distance: 9.995, radius: 11, length: 26.924, angles: [5.5, 95.5, 185.5, 275.5].map((a) => a * DEG) });
const HOLES = Object.freeze([{ s: 18.19, angle: 95.5 * DEG }, { s: 12.163, angle: 5.5 * DEG }]);
const HOLE_RADIUS = 2.525, PLUG_RADIUS = 2.56; // the plugs sit just outside the hole's wall (no coincident faces)
// The cutter stays above the shaft as the camera sees it (the radial at 185.5 degrees); the shaft turns under it.
export const MILL_UP_ANGLE = 185.5 * DEG;
// The order: the flat at 185.5 degrees (shaft at 0), at 95.5 (shaft at 90), at 5.5 (180), at 275.5 (270), the hole
// along 95.5 (still 270), the hole along 5.5 (360, as 0).
const MILL_ORDER = Object.freeze([2, 1, 0, 3]);
export const MILL_INDEX_DEG = Object.freeze([0, 90, 180, 270, 270, 360]);
const MILL_OPS = 6;
const CUTTER_RADIUS = 6;
const capSegments = 14, capPoints = capSegments + 1;
const flatHalf = Math.acos(FLAT.distance / FLAT.radius);
// The caps: one prism per flat, from its front to the flat's end; the plugs: one cylinder per hole, from the far
// flat up to the drill's tip.
const CAP_VERTICES = 4 * (2 * capPoints + 2 * capPoints + 2 * capPoints), PLUG_SEGMENTS = 28, PLUG_VERTICES = 4 * (4 * PLUG_SEGMENTS + 2);
// The hole crosses the pinion bore (7.937 mm): material only between the bore and each flat.
const PLUG_INNER = 7.6;
export const MILL_VERTICES = CAP_VERTICES + PLUG_VERTICES;
function millIndex() {
  const index = [];
  let base = 0;
  for (let k = 0; k < 4; k++) {
    // the arc (smooth), the flat face, the front face (the cut), each with their own vertices
    const arc = base, flat = base + 2 * capPoints, front = base + 4 * capPoints;
    for (let i = 0; i < capSegments; i++) { const a = arc + 2 * i, b = a + 2; index.push(a, b, a + 1, b, b + 1, a + 1); }
    index.push(flat, flat + 1, flat + 3, flat, flat + 3, flat + 2);
    for (let i = 1; i < capPoints - 1; i++) index.push(front, front + i + 1, front + i);
    base += 6 * capPoints;
  }
  for (let h = 0; h < 4; h++) {
    const side = base, caps = base + 2 * PLUG_SEGMENTS;
    for (let i = 0; i < PLUG_SEGMENTS; i++) { const n = (i + 1) % PLUG_SEGMENTS, a = side + 2 * i, b = side + 2 * n; index.push(a, b, a + 1, b, b + 1, a + 1); }
    for (const [centre, flip] of [[caps, true], [caps + PLUG_SEGMENTS + 1, false]]) for (let i = 0; i < PLUG_SEGMENTS; i++) {
      const n = (i + 1) % PLUG_SEGMENTS;
      if (flip) index.push(centre, centre + 1 + n, centre + 1 + i); else index.push(centre, centre + 1 + i, centre + 1 + n);
    }
    base += 4 * PLUG_SEGMENTS + 2;
  }
  return new Uint32Array(index);
}
// The mill's progress: flats k = 0..3 are operations 0..3 (front 0 to the flat's end), holes 4 and 5 (the drill's
// depth through the shaft).
const millFront = (v, k) => (v <= 0 ? 0 : cutAt(opAt(v, k)) * FLAT.length);
function millPositions(v, out) {
  const frame = MADE_FRAMES.shaft;
  let o = 0;
  const put = (p) => { out[o++] = p[0]; out[o++] = p[1]; out[o++] = p[2]; };
  for (let k = 0; k < 4; k++) {
    const order = MILL_ORDER.indexOf(k), angle = FLAT.angles[k];
    const front = Math.min(FLAT.length, millFront(v, order)), end = FLAT.length;
    const arcAt = (i) => angle - flatHalf + 2 * flatHalf * i / capSegments;
    for (let i = 0; i < capPoints; i++) { put(frame.point(front, FLAT.radius, arcAt(i))); put(frame.point(end, FLAT.radius, arcAt(i))); }
    // the flat face (its four corners twice over, to keep the count)
    const chord = [arcAt(0), arcAt(capSegments)].map((a) => frame.point(0, FLAT.radius, a));
    const flatCorner = (s, i) => vAdd(chord[i], vScale(frame.u, s * MM));
    for (const p of [flatCorner(front, 1), flatCorner(front, 0), flatCorner(end, 1), flatCorner(end, 0)]) put(p);
    for (let i = 4; i < 2 * capPoints; i++) put(flatCorner(end, 0));
    // the front face: the segment's outline at the front
    // (cut through: the face folds to a point, so it never lies on the shaft's own step face)
    const done = front >= end;
    for (let i = 0; i < capPoints; i++) put(frame.point(front, FLAT.radius, done ? arcAt(0) : arcAt(i)));
    for (let i = capPoints; i < 2 * capPoints; i++) put(frame.point(front, FLAT.radius, arcAt(done ? 0 : capSegments)));
  }
  HOLES.forEach((hole, h) => {
    // The drill goes in from the flat facing the cutter (-n at its index) and out through the far one (+n):
    // its tip at x (mm along n), from -9.995 to past +9.995.
    const cut = cutAt(opAt(v, 4 + h)), tip = -FLAT.distance + cut * (2 * FLAT.distance + 1.5);
    const n = frame.radial(hole.angle), t = vNorm(vCross(frame.u, n)), centre = frame.point(hole.s);
    const along = (x) => vAdd(centre, vScale(n, x * MM));
    const ring = (x, i) => { const a = 2 * Math.PI * i / PLUG_SEGMENTS; return vAdd(along(x), vAdd(vScale(frame.u, PLUG_RADIUS * Math.cos(a) * MM), vScale(t, PLUG_RADIUS * Math.sin(a) * MM))); };
    // each plug: from the tip (or its inner end) to its outer end; gone (folded to a point) once drilled through
    for (const [inner, outer] of [[-PLUG_INNER, -FLAT.distance], [FLAT.distance, PLUG_INNER]]) {
      const lo = Math.min(inner, outer), hi = Math.max(inner, outer), a = Math.max(lo, tip), gone = tip >= hi;
      // a: the end toward -n (the drill's side), b: the end toward +n
      const [xa, xb] = gone ? [hi, hi] : [a, hi];
      const r = gone ? 0 : 1, pt = (x, i) => (r ? ring(x, i) : along(hi));
      for (let i = 0; i < PLUG_SEGMENTS; i++) { put(pt(xb, i)); put(pt(xa, i)); }
      put(along(xb)); for (let i = 0; i < PLUG_SEGMENTS; i++) put(pt(xb, i));
      put(along(xa)); for (let i = 0; i < PLUG_SEGMENTS; i++) put(pt(xa, i));
    }
  });
  return out;
}

// ---- TIG beads: a cross-section swept along a seam, laid from its start as the channel runs ----
const BEAD_STEPS = 160;
// The ripples of a TIG bead (schematic): the crown swells and narrows about the joint's corner, `count` per seam.
const ripple = (x, count) => 1 + 0.06 * Math.cos(2 * Math.PI * count * x);
// The splined inserts' seams: the shaft's end face meets the insert's neck; a fillet bead in that corner
// (cross-section in (out from the end face, radius), mm; its legs are schematic).
const INSERT_BEAD = (() => {
  const A = [0, 9.25], B = [2.25, 7.71], Q = [1.62, 9.3], points = [[0, 6.9], A];
  for (let i = 1; i < 6; i++) { const k = i / 6; points.push([(1 - k) ** 2 * A[0] + 2 * (1 - k) * k * Q[0] + k * k * B[0], (1 - k) ** 2 * A[1] + 2 * (1 - k) * k * Q[1] + k * k * B[1]]); }
  points.push(B, [1.27, 6.9]);
  return points;
})();
// Each seam: its frame, the end face (s, mm), which way is out of the shaft, where the bead starts (toward the camera).
// Two seams: both ends of the shaft between the U-joints, the welds the published U-joint photo shows. The lower
// shaft's and the upper shaft's inserts are not shown welded (no as-built record shows those joints welded).
export const INSERT_SEAMS = Object.freeze([
  Object.freeze({ frame: MADE_FRAMES.middle, s: 25.72, out: 1, start: 0 }),
  Object.freeze({ frame: MADE_FRAMES.middle, s: -25.72, out: -1, start: 0 }),
]);
// The rack mount's T-joints: under its top plate, where each side tab's inner face meets the plate (31.75 mm each);
// a fillet bead with 3 mm legs (schematic). Cross-section in (into the gap, down), mm.
const MOUNT_BEAD = (() => {
  const A = [3, 0], B = [0, 3], Q = [2.15, 2.15], points = [[0, 0], A];
  for (let i = 1; i < 6; i++) { const k = i / 6; points.push([(1 - k) ** 2 * A[0] + 2 * (1 - k) * k * Q[0] + k * k * B[0], (1 - k) ** 2 * A[1] + 2 * (1 - k) * k * Q[1] + k * k * B[1]]); }
  points.push(B);
  return points;
})();
export const MOUNT_SEAMS = Object.freeze([
  Object.freeze({ from: [0.9048, -0.9433, 0.1366], to: [1.0992, -0.9465, 0.1366], gap: -1 }),
  Object.freeze({ from: [0.8980, -1.3524, 0.1366], to: [1.0924, -1.3556, 0.1366], gap: 1 }),
]);
const beadVertices = (section, seams) => seams * (BEAD_STEPS * section.length + 2 * (section.length + 1));
function beadIndex(section, seams) {
  const index = [], K = section.length, per = BEAD_STEPS * K + 2 * (K + 1);
  for (let j = 0; j < seams; j++) {
    const base = j * per;
    for (let i = 0; i < BEAD_STEPS - 1; i++) for (let k = 0; k < K; k++) {
      const n = (k + 1) % K, a = base + i * K, b = a + K;
      index.push(a + k, a + n, b + k, a + n, b + n, b + k);
    }
    const capA = base + BEAD_STEPS * K, capB = capA + K + 1;
    for (let k = 0; k < K; k++) { const n = (k + 1) % K; index.push(capA, capA + 1 + n, capA + 1 + k); index.push(capB, capB + 1 + k, capB + 1 + n); }
  }
  return new Uint32Array(index);
}
// Lays out one seam's bead from 0 to `amount` (0..1) of its path; a seam not begun collapses to its start.
// Stations are fixed along the seam (those past the front wait at it), so a laid stretch never moves; the crown
// (every point but the buried ones, `buried`) ripples about the joint's corner `corner`.
function sweep(out, o, section, amount, at, { corner, buried, ripples }) {
  const put = (p) => { out[o++] = p[0]; out[o++] = p[1]; out[o++] = p[2]; };
  const K = section.length;
  for (let i = 0; i < BEAD_STEPS; i++) {
    const x = Math.min(amount, i / (BEAD_STEPS - 1)), k = ripple(x, ripples) - 1;
    for (let j = 0; j < K; j++) {
      const point = section[j];
      put(at(x, buried.has(j) ? point : [point[0] + (point[0] - corner[0]) * k, point[1] + (point[1] - corner[1]) * k]));
    }
  }
  for (const x of [0, amount]) {
    const ring = section.map((point) => at(x, point)), centre = ring.reduce((sum, p) => vAdd(sum, vScale(p, 1 / K)), [0, 0, 0]);
    put(centre); for (const p of ring) put(p);
  }
  return o;
}
const reversed = (section) => [...section].reverse();
const insertAt = (seam) => (x, [a, r]) => { const phi = seam.start - 2 * Math.PI * x; return seam.frame.point(seam.s + seam.out * a, r, phi); };
const mountFrame = (seam) => { const t = vNorm(vSub(seam.to, seam.from)), gap = vScale(vNorm([-t[1], t[0], 0]), seam.gap); return { t, gap, down: [0, 0, -1] }; };
const mountAt = (seam) => { const f = mountFrame(seam), L = Math.hypot(...vSub(seam.to, seam.from)); return (x, [w, d]) => vAdd(vAdd(vAdd(seam.from, vScale(f.t, x * L)), vScale(f.gap, w * MM)), vScale(f.down, d * MM)); };
// The weld channels: 1 + k to 2 + k lays seam k (0.15 to 0.9 of that unit; the torch comes in and backs off).
const layAt = (v, k) => clampM((opAt(v, k) - 0.15) / 0.75);
// The insert bead's corner is where the end face meets the neck; 28 ripples round a seam (about 2 mm apart).
const INSERT_RIPPLE_CORNER_R = 7.71;
const INSERT_RIPPLE = { corner: [0, INSERT_RIPPLE_CORNER_R], ripples: 28 }, MOUNT_RIPPLE = { corner: [0, 0], ripples: 16 };
const buriedOf = (section, ends) => new Set(ends.map((point) => section.indexOf(point)));
// machining-20261216 (the owner asked for molten metal): how hot the bead is where it was laid at x along seam k, at
// channel value v: molten (1) under the arc, cooling through orange and dull red to metal (0) over `cool` of the
// channel's unit after (BEAD_COOL, about 6 mm of bead on the shaft's seams; done before the unit ends, so no glow is
// held while the channel waits); 0 where it is not laid yet.
const BEAD_COOL = Object.freeze({ weld: 0.08, mount: 0.08 });
export function beadHeatAt(v, k, x, cool) {
  const age = v - (1 + k + 0.15 + 0.75 * x);
  return age < -1e-9 ? 0 : (1 - clampM(age / cool)) ** 1.5;
}
// Writes a seam's heat for the vertices sweep writes (the stations, then the two caps), from vertex `h`.
function beadHeat(heat, h, K, amount, warm) {
  for (let i = 0; i < BEAD_STEPS; i++) { const value = warm(Math.min(amount, i / (BEAD_STEPS - 1))); for (let j = 0; j < K; j++) heat[h++] = value; }
  for (const x of [0, amount]) { const value = warm(x); for (let j = 0; j <= K; j++) heat[h++] = value; }
  return h;
}
function insertBeadPositions(v, out, heat = null) {
  let o = 0;
  INSERT_SEAMS.forEach((seam, k) => {
    const section = seam.out < 0 ? reversed(INSERT_BEAD) : INSERT_BEAD, amount = layAt(v, k);
    if (heat) beadHeat(heat, o / 3, section.length, amount, (x) => beadHeatAt(v, k, x, BEAD_COOL.weld));
    o = sweep(out, o, section, amount, insertAt(seam), { ...INSERT_RIPPLE, buried: buriedOf(section, [INSERT_BEAD[0], INSERT_BEAD[INSERT_BEAD.length - 1]]) });
  });
  return out;
}
const mirrored = (seam) => { const f = mountFrame(seam); return vDot(f.t, vCross(f.gap, f.down)) < 0; };
function mountBeadPositions(v, out, heat = null) {
  let o = 0;
  MOUNT_SEAMS.forEach((seam, k) => {
    const section = mirrored(seam) ? reversed(MOUNT_BEAD) : MOUNT_BEAD, amount = layAt(v, k);
    if (heat) beadHeat(heat, o / 3, section.length, amount, (x) => beadHeatAt(v, k, x, BEAD_COOL.mount));
    o = sweep(out, o, section, amount, mountAt(seam), { ...MOUNT_RIPPLE, buried: buriedOf(section, [MOUNT_BEAD[0]]) });
  });
  return out;
}
// A point on a mount bead's crown, `x` along its seam (a leader's end).
export const mountCrown = (k, x) => mountAt(MOUNT_SEAMS[k])(x, [1.825, 1.825]);
// A point on an insert bead's crown, at `phi` round its shaft (a leader's end).
export const insertCrown = (k, phi) => { const seam = INSERT_SEAMS[k]; return seam.frame.point(seam.s + seam.out * 1.37, 8.89, phi); };
// Where the torch is: on the seam it is laying, leaning into the corner; parked off it between seams.
// The arc's point (`corner`, in the bead's own section coordinates): 0.9 mm out of the joint's corner along both
// legs, inside the bead as it is laid; the tungsten's tip 2 mm back from it along the torch.
// (2026-12-15: the insert seams' point was the mount's numbers read as a radius, 0.9 mm from the shaft's axis,
// which put the tungsten inside the shaft; found by the making chapter's clearance check.)
const INSERT_TIP = Object.freeze([0.9, INSERT_RIPPLE_CORNER_R + 0.9]), MOUNT_TIP = Object.freeze([0.9, 0.9]);
function torchAt(v, seams, at, lean, corner) {
  const k = Math.min(seams.length - 1, Math.max(0, Math.floor(v - 1)));
  const p = opAt(v, k), x = layAt(v, k);
  const tip = at(seams[k])(x, corner);
  const direction = lean(seams[k], x);
  const lift = p < 0.15 ? 1 - smoothM(p / 0.15) : p > 0.9 ? smoothM((p - 0.9) / 0.1) : 0;
  const position = vAdd(tip, vScale(direction, (2 + 26 * lift) * MM));
  const first = opAt(v, 0), last = opAt(v, seams.length - 1);
  // machining-20261216: and out between seams while it is lifted (it went from one seam's end to the next one's start,
  // 51 mm on the shaft and 67 mm on the mount, in one frame)
  const between = (k > 0 ? smoothM(p / 0.1) : 1) * (k < seams.length - 1 ? smoothM((1 - p) / 0.08) : 1);
  const opacity = first <= 0 || last >= 1 ? 0 : Math.min(smoothM(first / 0.1), smoothM((1 - last) / 0.08)) * between;
  const arc = p > 0.15 && p < 0.9 ? Math.min(smoothM((p - 0.15) / 0.03), smoothM((0.9 - p) / 0.03)) : 0;
  return { position, quaternion: basisZ(direction, [0, 0, 1]), opacity, arc, tip, direction, k, p, x };
}
const insertLean = (seam, x) => { const phi = seam.start - 2 * Math.PI * x; return vNorm(vAdd(vScale(seam.frame.u, seam.out), vScale(seam.frame.radial(phi), 1.1))); };
// Out of the corner, leaning back from the direction of travel (a push angle of about 23 degrees).
const mountLean = (seam) => { const f = mountFrame(seam); return vNorm(vAdd(vAdd(vScale(f.gap, 1), vScale(f.down, 1.15)), vScale(f.t, -0.65))); };

// ---- the TIG arc's light, the molten pool, the filler rod and the heat tint (machining-20261216; schematic) ----
// The owner asked for light and molten metal while welding, a filler rod, and the oxidation colours. All of it is a
// pure function of the weld channels (and, for the arc's slight unsteadiness, of the tour's time), shown only while
// those channels run (the Fabrication chapter's two TIG beats), and illustrative: the rod's size and finish, the
// pool's size, the light's colour and reach and the tint's widths are not recorded (tools/model-tour/README.md).
// The weld under way at a channel state: which, its seam, how far along, the torch (torchAt), the direction of travel
// and the bead's crown normal (out of the joint's corner).
export function weldAt(c = {}) {
  for (const kind of ['weld', 'mount']) {
    const v = c[kind] || 0;
    if (!(v > 0)) continue;
    const insert = kind === 'weld', seams = insert ? INSERT_SEAMS : MOUNT_SEAMS, along = insert ? insertAt : mountAt, corner = insert ? INSERT_TIP : MOUNT_TIP;
    const at = torchAt(v, seams, along, insert ? insertLean : mountLean, corner), seam = seams[at.k], place = along(seam), e = 1e-3;
    const travel = vNorm(vSub(place(Math.min(1, at.x + e), corner), place(Math.max(0, at.x - e), corner)));
    const normal = insert ? insertLean(seam, at.x) : vNorm(vAdd(mountFrame(seam).gap, mountFrame(seam).down));
    return { ...at, kind, insert, v, seams, seam, travel, normal };
  }
  return null;
}
// The arc's slight unsteadiness (at most 6 per cent, two slow sines of the tour's time; no strobe, no flash).
export const arcFlicker = (t = 0) => 1 + 0.035 * Math.sin(2 * Math.PI * 7.3 * t) + 0.025 * Math.sin(2 * Math.PI * 12.7 * t + 1.3);
// The arc as a light on the parts near it (the renderer's arc light on the torch's cup, the bead, the pool, the rod and
// the tint, and the light the rig paints on the faces round the joint): warm, from 0.7 mm above the arc's point, its
// strength the arc's (0 whenever the torch is not welding), falling off over `radius` and gone by `reach` (mm).
// (review fix: the light wider, 4.5 mm and 18 mm on the shaft, was 3 and 12; 3.2 mm on the mount, was 2.2, its reach
// 6 mm, was 5.5, still short of the plate's hole)
export const ARC_LIGHT = Object.freeze({ color: Object.freeze([1.5, 1.08, 0.7]), weld: Object.freeze({ radius: 4.5, reach: 18 }), mount: Object.freeze({ radius: 3.2, reach: 6 }) });
export function arcOf(c, t = 0) {
  const weld = weldAt(c);
  if (!weld || !(weld.arc > 0.02)) return null;
  return { kind: weld.kind, position: vAdd(weld.tip, vScale(weld.direction, 0.7 * MM)), strength: weld.arc * arcFlicker(t), unit: MM, color: ARC_LIGHT.color, ...ARC_LIGHT[weld.kind] };
}
// The pool: a small glossy dome at the bead's leading end under the arc (local X across the joint, Y along the
// travel, Z out of it; mm), growing as the arc starts and shrinking as it stops (the pool freezes into the bead).
// (review fix: a little larger, 1.8 x 2.3 x 0.65 mm, was 1.5 x 1.9 x 0.6, and 1.0 mm ahead of the tungsten, was 0.6, so it
// shows beside the arc's core, not under it)
const POOL_SIZE = Object.freeze([1.8, 2.3, 0.65]);
function poolPlace(c) {
  const weld = weldAt(c);
  if (!weld || !(weld.arc > 0.02)) return { visible: false };
  const s = Math.sqrt(weld.arc);
  return { visible: true, opacity: 1, position: vAdd(vAdd(weld.tip, vScale(weld.travel, 1.0 * MM)), vScale(weld.normal, 0.15 * MM)), quaternion: basisZ(weld.normal, weld.travel), scale: [s, s, s] };
}
// The arc's bright core, from the pool to the tungsten (its width follows the arc's strength).
function arcCorePlace(c, pose) {
  const weld = weldAt(c);
  if (!weld || !(weld.arc > 0.02)) return { visible: false };
  const w = weld.arc * arcFlicker(pose?.t || 0);
  return { visible: true, opacity: 1, position: weld.tip, quaternion: weld.quaternion, scale: [w, w, Math.min(1, weld.arc)] };
}
// The glow round it: a soft sphere seen brightest at its middle (the renderer's glow), hidden where the metal is in front.
// (Review fix: twice as wide, 5 mm on the shaft and 3.6 on the mount, were 2.6 and 2.0, and steady in size: the arc's
// unsteadiness is in its light and its core, not in the glow's reach. The pool is drawn after it, so the glow never
// whitens the pool.)
const GLOW_RADIUS = Object.freeze({ weld: 5, mount: 3.6 });
function arcGlowPlace(c) {
  const weld = weldAt(c);
  if (!weld || !(weld.arc > 0.02)) return { visible: false };
  const g = GLOW_RADIUS[weld.kind] * weld.arc;
  return { visible: true, opacity: 1, position: vAdd(weld.tip, vScale(weld.direction, 0.7 * MM)), quaternion: [0, 0, 0, 1], scale: [g, g, g] };
}
// The filler rod: fed from the leading side at a low angle (20 degrees off the joint, in the plane of the travel and
// the crown's normal), opposite the torch; its tip dabs into the pool's leading edge every fourth ripple and backs off
// between, and away while the arc is off and toward a seam's end; it gets shorter as the beads are laid (it is used
// up) and comes and goes with the torch. 1.6 mm across for the shaft's seams, 2.4 mm for the mount's.
const ROD = Object.freeze({ weld: Object.freeze({ radius: 0.8, length: [46, 32] }), mount: Object.freeze({ radius: 1.2, length: [50, 35] }), angle: 20 * DEG, lead: 1.7, rise: 0.6 });
export function fillerRodAt(c = {}) {
  const weld = weldAt(c);
  if (!weld || !(weld.opacity > 0)) return null;
  const size = ROD[weld.kind], ripples = weld.insert ? INSERT_RIPPLE.ripples : MOUNT_RIPPLE.ripples;
  const axis = vNorm(vAdd(vScale(weld.travel, Math.cos(ROD.angle)), vScale(weld.normal, Math.sin(ROD.angle))));
  const phase = ((weld.x * ripples) / 4) % 1, dab = weld.arc * (phase < 0.4 ? Math.sin(Math.PI * phase / 0.4) : 0);
  const end = smoothM((weld.x - 0.86) / 0.1), back = 1.1 * (1 - dab) + 8 * (1 - weld.arc) + 4 * end;
  const tip = vAdd(vAdd(vAdd(weld.tip, vScale(weld.travel, ROD.lead * MM)), vScale(weld.normal, (ROD.rise + 1.5 * end) * MM)), vScale(axis, back * MM));
  const used = weld.seams.reduce((sum, seam, k) => sum + layAt(weld.v, k), 0) / weld.seams.length;
  return { kind: weld.kind, tip, axis, normal: weld.normal, length: size.length[0] + (size.length[1] - size.length[0]) * used, radius: size.radius,
    heat: weld.arc * (0.45 + 0.5 * dab), opacity: weld.opacity, dab, used };
}
// The rod's surface: rings along its axis from its tip (a rounded end, the end that melts) to its cut end.
const ROD_SEGMENTS = 12, ROD_RINGS = Object.freeze([[0, 0], [0.12, 0.5], [0.32, 0.82], [0.6, 0.97], [0.9, 1], [1.6, 1], [3, 1], [-0.3, 1], [0, 0.85]]);
const ROD_VERTICES = ROD_RINGS.length * ROD_SEGMENTS + 1;
function rodIndex() {
  const index = [], n = ROD_SEGMENTS;
  for (let i = 0; i + 1 < ROD_RINGS.length; i++) for (let k = 0; k < n; k++) {
    const a = i * n + k, b = i * n + (k + 1) % n;
    index.push(a, b, b + n, a, b + n, a + n);
  }
  const cap = ROD_RINGS.length * n, last = (ROD_RINGS.length - 1) * n;
  for (let k = 0; k < n; k++) index.push(cap, last + (k + 1) % n, last + k);
  return new Uint32Array(index);
}
function rodPositions(pose, out, attributes = null) {
  const rod = fillerRodAt(pose.channels || {}), heat = attributes?.tourHeat?.array;
  if (!rod) { out.fill(0); if (heat) heat.fill(0); return out; }
  const b1 = vNorm(vCross(rod.axis, rod.normal)), b2 = vCross(rod.axis, b1);
  let o = 0, h = 0;
  ROD_RINGS.forEach(([z0, f], i) => {
    const z = i >= ROD_RINGS.length - 2 ? rod.length + z0 : z0, r = rod.radius * f, centre = vAdd(rod.tip, vScale(rod.axis, z * MM));
    for (let k = 0; k < ROD_SEGMENTS; k++) {
      const a = 2 * Math.PI * k / ROD_SEGMENTS, p = vAdd(centre, vAdd(vScale(b1, r * Math.cos(a) * MM), vScale(b2, r * Math.sin(a) * MM)));
      out[o++] = p[0]; out[o++] = p[1]; out[o++] = p[2];
      if (heat) heat[h++] = z < 1 ? rod.heat * (1 - z) ** 1.2 : 0;
    }
  });
  const end = vAdd(rod.tip, vScale(rod.axis, rod.length * MM));
  out[o++] = end[0]; out[o++] = end[1]; out[o++] = end[2];
  if (heat) heat[h++] = 0;
  return out;
}
function rodPlace(c) {
  const rod = fillerRodAt(c);
  return rod ? { visible: true, opacity: rod.opacity } : { visible: false };
}
// ---- the faces beside the beads: the heat tint, and the arc's light ----
// A point and its outward normal `d` mm from a bead's toe on the face beside it, `lift` mm off the face, at x along the
// seam: side 0 the shaft's outer surface (from its end face) or the mount's plate (its underside), side 1 the insert's
// cone and neck or the mount's tab (its inner face). (Sizes from the CAD: the shaft 19.04 mm across, the insert's cone
// from the bead's toe at 15.42 mm to its neck, 16.66 mm across; the mount's 3 mm bead legs.)
const TUBE_R = 9.52, INSERT_CONE = Object.freeze({ a0: 2.25, r0: 7.71, a1: 2.87, r1: 8.33 }), CONE_LEN = 0.62 * Math.SQRT2, MOUNT_TOE = 3;
function insertFace(seam, side, x, d, lift) {
  const phi = seam.start - 2 * Math.PI * x, radial = seam.frame.radial(phi);
  if (side === 0) return { point: seam.frame.point(seam.s - seam.out * d, TUBE_R + lift, phi), normal: radial };
  if (d <= CONE_LEN) {
    const a = INSERT_CONE.a0 + d * Math.SQRT1_2, r = INSERT_CONE.r0 + d * Math.SQRT1_2;
    return { point: seam.frame.point(seam.s + seam.out * (a - lift * Math.SQRT1_2), r + lift * Math.SQRT1_2, phi), normal: vNorm(vAdd(vScale(seam.frame.u, -seam.out), radial)) };
  }
  return { point: seam.frame.point(seam.s + seam.out * (INSERT_CONE.a1 + d - CONE_LEN), INSERT_CONE.r1 + lift, phi), normal: radial };
}
function mountFace(seam, side, x, d, lift) {
  const f = mountFrame(seam), at = mountAt(seam);
  return side === 0 ? { point: at(x, [MOUNT_TOE + d, lift]), normal: f.down } : { point: at(x, [lift, MOUNT_TOE + d]), normal: f.gap };
}
// A ribbon on both faces beside each seam's bead: `stations` along the seam by `rows` (mm from the toe, per side);
// each vertex's seam, place along it, its distance across (0 at the toe, 1 at the far edge) and its normal.
// (machining-20261216: `scale`, if given, widens or narrows the ribbon at each station: the heat tint's width; and
// `mask`, if given, how much of it shows at each vertex (0 to 1; below 0, none, and no triangle touching it): the
// mount plate's holes.)
function ribbonLayout(seams, face, rows, stations, lift, scale = null, mask = null) {
  const position = [], normal = [], index = [], seam = [], xs = [], fs = [], masks = [];
  seams.forEach((each, k) => [0, 1].forEach((side) => {
    const ds = rows[side], width = ds[ds.length - 1], n = ds.length, base = position.length / 3;
    for (let i = 0; i < stations; i++) {
      const x = i / (stations - 1), w = scale ? scale(k, side, x) : 1;
      for (const d of ds) {
        const at = face(each, side, x, d * w, lift); position.push(...at.point); normal.push(...at.normal); seam.push(k); xs.push(x); fs.push(d / width);
        masks.push(mask ? mask(k, side, x, d * w) : 1);
      }
    }
    const kept = (...ns) => ns.every((m) => masks[m] >= 0);
    for (let i = 0; i + 1 < stations; i++) for (let j = 0; j + 1 < n; j++) {
      const a = base + i * n + j, b = a + n;
      if (kept(a, b, a + 1)) index.push(a, b, a + 1);
      if (kept(a + 1, b, b + 1)) index.push(a + 1, b, b + 1);
    }
  }));
  return { position: new Float32Array(position), normal: new Float32Array(normal), index: new Uint32Array(index), seam, x: xs, f: fs, mask: masks.map((m) => Math.max(0, m)), count: position.length / 3 };
}
const spread = (width, fractions) => fractions.map((f) => +(width * f).toFixed(4));
// The heat tint: temper colours beside each bead (the owner asked for the oxidation colours; then, 2026-12-16, that
// its gradient looked unnatural: it read as thin parallel stripes with hard edges). From the toe out, one continuous
// gradient (machining-20261216, the second round; agent decisions): dull grey beside the bead, blue, purple, bronze,
// straw, then fading to bare metal with no outer edge; the colours (TINT_STOPS: where, each colour as a multiple of the
// steel's own colour, and how strongly it shows) eased into each other by a monotone cubic (no band edges, no
// overshoot), the cooler outer colours wider and fainter. (Round 4: drawn multiplied over the matte steel it could only
// darken, and on the rack mount's darker plate it read as a faint dark smear; now it is the steel itself with its
// colour changed: a see-through, lit copy of the steel's finish (same roughness and metalness, lit and tone-mapped as
// the steel is) with the temper colour as its colour, so the straw and bronze can be a little warmer and lighter than
// the bare steel, the blue and purple a little darker, the highlights pass across it tinted, and nothing shows where
// it is zero. Each colour is a multiple of the steel's (TOUR_STEEL), so it follows the steel; none is brighter than
// 1.2 times the steel in any channel.) Its width varies gently
// along each seam (two slow waves with seeded phases, whole cycles round the shaft's closed seams, and the bead's
// ripples a little), rounds off at the mount's weld starts and stops (inside the plate, which ends where the seam
// does), and is wider than before: 11 mm on the shaft's tube and 7 mm on the insert's neck each side (4.2 mm), 10 mm
// on the mount's plate (round 4; 6 mm before), stopping at its holes (MOUNT_HOLES), and 6 mm on its tab (3 and 2.3 mm).
// Each station's
// tint comes in behind the torch as the metal there cools (as its glow fades, BEAD_COOL), the outer colours a little
// later, all of it before the channel's unit ends (so the held pose after a seam shows it finished), and stays for
// the rest of the beat; it leaves with its beads (the channel's unit after its last seam).
export const TINT_STOPS = Object.freeze([
  ['grey', 0, [0.62, 0.61, 0.6], 0.9], ['grey', 0.1, [0.66, 0.65, 0.64], 0.9], ['blue', 0.22, [0.58, 0.69, 1], 0.86],
  ['purple', 0.34, [0.86, 0.65, 0.95], 0.84], ['bronze', 0.5, [1.2, 0.79, 0.45], 0.84], ['straw', 0.68, [1.2, 1.08, 0.6], 0.78],
  ['straw', 0.86, [1.1, 1.05, 0.86], 0.4], ['bare', 1, [1, 1, 1], 0],
].map((stop) => Object.freeze([stop[0], stop[1], Object.freeze(stop[2]), stop[3]])));
const TINT_ROWS = Object.freeze([...Array.from({ length: 17 }, (u, i) => i * 0.025), ...Array.from({ length: 12 }, (u, i) => 0.45 + i * 0.05)].map((f) => +f.toFixed(4)));
// A monotone cubic (Fritsch-Carlson) through points (xs, ys): smooth, and never past its neighbouring values.
function monotoneCubic(xs, ys) {
  const n = xs.length, h = [], delta = [], m = new Array(n).fill(0);
  for (let i = 0; i + 1 < n; i++) { h.push(xs[i + 1] - xs[i]); delta.push((ys[i + 1] - ys[i]) / h[i]); }
  m[0] = delta[0]; m[n - 1] = delta[n - 2];
  for (let i = 1; i + 1 < n; i++) m[i] = delta[i - 1] * delta[i] <= 0 ? 0 : (3 * (h[i - 1] + h[i])) / ((2 * h[i] + h[i - 1]) / delta[i - 1] + (h[i] + 2 * h[i - 1]) / delta[i]);
  for (let i = 0; i + 1 < n; i++) if (delta[i] === 0) { m[i] = 0; m[i + 1] = 0; }
  return (x) => {
    const i = Math.max(0, Math.min(n - 2, xs.findIndex((value, j) => j + 1 < n && x <= xs[j + 1] + 1e-12)));
    const t = Math.max(0, Math.min(1, (x - xs[i]) / h[i])), t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h[i] * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h[i] * m[i + 1];
  };
}
const TINT_CURVES = (() => {
  const xs = TINT_STOPS.map((stop) => stop[1]);
  return [0, 1, 2].map((c) => monotoneCubic(xs, TINT_STOPS.map((stop) => stop[2][c]))).concat(monotoneCubic(xs, TINT_STOPS.map((stop) => stop[3])));
})();
// The tint's colour (linear: its multiple of the steel's colour times that colour) and strength at `f` across its
// ribbon (0 at the toe, 1 at the far edge).
export function tintColour(f) {
  const x = Math.max(0, Math.min(1, f)), [r, g, b, a] = TINT_CURVES.map((curve) => curve(x));
  return [r, g, b].map((k, c) => Math.max(0, Math.min(1, k * STEEL_RGB[c]))).concat(Math.max(0, Math.min(1, a)));
}
// The tint's width at x along seam k, side `side`, over its base width (`closed`: a seam round the shaft, x 0 and 1
// the same point; else, `length` mm long, its ends rounded over the side's width `round`).
const tintWidth = ({ closed, ripples, length = 0, round = [0, 0], seed }) => (k, side, x) => {
  const phase = (i) => chipRandom(seed + 31 * k + 7 * side, 900 + i);
  const [a, b] = closed ? [2, 5] : [1.3, 2.7];
  let w = 1 + 0.08 * Math.sin(2 * Math.PI * (a * x + phase(0))) + 0.04 * Math.sin(2 * Math.PI * (b * x + phase(1))) + 0.03 * Math.cos(2 * Math.PI * ripples * x);
  if (!closed) { const e = Math.min(1, (Math.min(x, 1 - x) * length) / round[side]); w *= 0.3 + 0.7 * Math.sqrt(Math.max(0, 1 - (1 - e) ** 2)); }
  return w;
};
export const TINT_WIDTH = Object.freeze({ insert: [11, 7], mount: [10, 6] });
// How strongly each joint's tint shows (times TINT_STOPS' strength): the shaft's tube, lighter and catching more of the
// room, shows the same colours more strongly than the mount's darker flat plate, so its tint is drawn a little fainter.
export const TINT_STRENGTH = Object.freeze({ weld: 0.8, mount: 1 });
// The mount plate's holes beside the seams (the published part's rims, mm: along seam k from its start, and across
// the plate from the corner; radius): the plate's tint stops at them, fading out over the last 0.5 mm.
export const MOUNT_HOLES = Object.freeze([Object.freeze({ a: 11.73, w: 9.58, r: 3.24 }), Object.freeze({ a: 12.47, w: 12.78, r: 3.24 })]);
const MOUNT_LENGTH = Math.hypot(...vSub(MOUNT_SEAMS[0].to, MOUNT_SEAMS[0].from)) / MM;
const mountHoleMask = (k, side, x, d) => {
  if (side !== 0) return 1;
  const hole = MOUNT_HOLES[k], gap = Math.hypot(x * MOUNT_LENGTH - hole.a, MOUNT_TOE + d - hole.w) - hole.r;
  return gap < 0 ? -1 : smoothM(gap / 0.5);
};
const INSERT_TINT = ribbonLayout(INSERT_SEAMS, insertFace, TINT_WIDTH.insert.map((width) => spread(width, TINT_ROWS)), 145, 0.04,
  tintWidth({ closed: true, ripples: INSERT_RIPPLE.ripples, seed: 11 }));
const MOUNT_TINT = ribbonLayout(MOUNT_SEAMS, mountFace, TINT_WIDTH.mount.map((width) => spread(width, TINT_ROWS)), 81, 0.04,
  tintWidth({ closed: false, ripples: MOUNT_RIPPLE.ripples, length: MOUNT_LENGTH, round: TINT_WIDTH.mount, seed: 23 }), mountHoleMask);
// How much of the tint shows at x along seam k, `f` across it, at channel value v (0 to 1, before the bead's fade).
export function tintAt(v, k, x, f, cool) {
  if (x > layAt(v, k) + 1e-9) return 0;
  const age = v - (1 + k + 0.15 + 0.75 * x);
  return smoothM((age - 0.375 * cool - 0.025 * f) / 0.04);
}
function tintPaint(layout, kind, seams) {
  const colours = layout.f.map(tintColour);
  return (pose, attributes) => {
    const v = pose.channels?.[kind] || 0, fade = 1 - smoothM(v - (1 + seams.length)), out = attributes.color.array;
    for (let n = 0; n < layout.count; n++) {
      const c = colours[n], shown = fade > 0 ? tintAt(v, layout.seam[n], layout.x[n], layout.f[n], BEAD_COOL[kind]) * fade * layout.mask[n] : 0;
      out[4 * n] = c[0]; out[4 * n + 1] = c[1]; out[4 * n + 2] = c[2]; out[4 * n + 3] = c[3] * TINT_STRENGTH[kind] * shown;
    }
  };
}
const tintPlace = (kind, seams) => (c) => { const v = c[kind] || 0; return v > 1 && v < 2 + seams.length ? { visible: true } : { visible: false }; };
const tintKey = (kind, seams) => (pose) => `${Math.min(2 + seams.length, pose.channels?.[kind] || 0)}`;
// The arc's light on the faces round the joint (the model's own parts, which the renderer's arc light does not reach):
// added over them, each point's light from its distance to the arc and how squarely it faces it, warm, nothing past the
// light's reach (18 mm on the shaft; 6 mm on the mount, which keeps it off the plate's hole).
const INSERT_LIGHT = ribbonLayout(INSERT_SEAMS, insertFace, [[0, 0.5, 1, 1.5, 2, 3, 4, 5, 6.5, 8, 10, 12, 14, 16, 18, 20], [0, 0.4, 0.88, 1.5, 2.2, 3, 4, 5, 6.5, 8, 9]], 97, 0.07);
const MOUNT_LIGHT = ribbonLayout(MOUNT_SEAMS, mountFace, [[0, 0.4, 0.8, 1.3, 1.8, 2.3, 2.8], [0, 0.4, 0.8, 1.2, 1.6, 2, 2.3]], 49, 0.07);
const LIGHT_TINT = Object.freeze([0.75, 0.5, 0.28]);
export function arcLightAt(arc, point, normal) {
  const L = vSub(arc.position, point), length = Math.hypot(...L), mm = length / MM;
  if (!(length > 0) || mm >= arc.reach) return 0;
  const nl = Math.max(0, vDot(normal, L) / length);
  return arc.strength * nl / (1 + (mm / arc.radius) ** 2) * (1 - smoothM((mm - 0.6 * arc.reach) / (0.4 * arc.reach)));
}
function lightPaint(layout, kind) {
  return (pose, attributes) => {
    const out = attributes.color.array, arc = pose.arc;
    if (!arc || arc.kind !== kind) { out.fill(0); return; }
    const p = layout.position, nm = layout.normal;
    for (let n = 0; n < layout.count; n++) {
      const e = arcLightAt(arc, [p[3 * n], p[3 * n + 1], p[3 * n + 2]], [nm[3 * n], nm[3 * n + 1], nm[3 * n + 2]]);
      out[3 * n] = LIGHT_TINT[0] * e; out[3 * n + 1] = LIGHT_TINT[1] * e; out[3 * n + 2] = LIGHT_TINT[2] * e;
    }
  };
}
const lightPlace = (kind) => (c, pose) => ({ visible: pose?.arc?.kind === kind });
const lightKey = (kind) => (pose) => (pose.arc?.kind === kind ? `${pose.arc.strength.toFixed(5)},${pose.channels?.[kind] || 0}` : 'off');
const ribbonGeometry = (layout, colorSize) => ({ position: layout.position, index: layout.index, color: new Float32Array(layout.count * colorSize), colorSize });
// (for the tests: the ribbons)
export const WELD_RIBBONS = Object.freeze({ insertTint: INSERT_TINT, mountTint: MOUNT_TINT, insertLight: INSERT_LIGHT, mountLight: MOUNT_LIGHT });

// ---- the chapter's parts, as the renderer builds them ----
// Each part's place gives its pose from the chapter channels: visible, opacity, and for the tools where they are.
// (2026-12-15: and the fatigue beat's, which shows the two cross screws in the Design chapter)
const CHANNELS = Object.freeze(['lathe', 'mill', 'cage', 'weld', 'mount', 'fatigue']);
const fadeIn = (v) => smoothM(v);
const LATHE_END = 1 + LATHE_OPS, CAGE_END = 1 + CAGE_TURN.ops.length;
// The stock: in over the first unit; cut; it stays (the turned part) to the beat's end.
const stockPlace = (channel) => (c) => { const v = c[channel] || 0; return v > 0 ? { visible: true, opacity: fadeIn(v) } : { visible: false }; };
// A chuck: in with the bar, out at the swap (the part turned end for end), the other one in for the rest. The cage's
// chucks are out while the part turns round (CAGE_TURNED below): the first leaves by 0.2 of the swap, the second
// comes in from 0.8 and leaves in the first 0.2 of the unit after the last operation.
function chuckPlace(part, channel, which) {
  const swap = part.ops.findIndex((op) => op.kind === 'swap'), end = 1 + part.ops.length, quick = part === CAGE_TURN;
  return (c) => {
    const v = c[channel] || 0;
    if (!(v > 0)) return { visible: false };
    const s = opAt(v, swap);
    const opacity = which === 'first' ? Math.min(fadeIn(v), 1 - smoothM(s / (quick ? 0.2 : 0.5)))
      : quick ? Math.min(smoothM((s - 0.8) / 0.2), 1 - smoothM((v - end) / 0.2)) : Math.min(smoothM((s - 0.5) / 0.5), 1 - smoothM(v - end));
    return opacity > 0 ? { visible: true, opacity } : { visible: false };
  };
}
// The cage is turned round between its setups, and back after the last operation (the unit from CAGE_END): 180
// degrees about its frame's e1 (the lathe beat's screen vertical) through the finished cage's middle, so its second
// side faces the camera while it is cut and the finished cage maps onto itself. The chucks are out meanwhile.
const CAGE_SWAP = CAGE_TURN.ops.findIndex((op) => op.kind === 'swap'), CAGE_MIDDLE = 14.446;
function cageTurnAt(v) {
  const angle = Math.PI * (smoothM((opAt(v, CAGE_SWAP) - 0.2) / 0.6) - smoothM((v - (1 + CAGE_TURN.ops.length) - 0.2) / 0.6));
  if (!(angle > 1e-9)) return null;
  const e = CAGE_TURN.frame.e1, sine = Math.sin(angle / 2);
  return { quaternion: [e[0] * sine, e[1] * sine, e[2] * sine, Math.cos(angle / 2)], centre: CAGE_TURN.frame.point(CAGE_MIDDLE) };
}
const cageTurned = (place) => (c) => {
  const at = place(c), turn = at.visible ? cageTurnAt(c.cage || 0) : null;
  if (!turn) return at;
  const position = at.position || [0, 0, 0], quaternion = at.quaternion || [0, 0, 0, 1];
  return { ...at, position: vAdd(rotateByQuaternion(vSub(position, turn.centre), turn.quaternion), turn.centre), quaternion: multiplyQuaternions(turn.quaternion, quaternion) };
};
const latheToolPlace = (part, channel, name, phi) => (c) => {
  const v = c[channel] || 0;
  if (!(v > 0)) return { visible: false };
  const at = latheToolAt(part, name, v, phi);
  return at && at.visible ? at : { visible: false };
};
// Chucks as placed: on the part's axis, facing the bar. Each grips its bar over CHUCK_GRIP mm from its face.
const CHUCK_GRIP = 9;
function chuckPose(part, end) {
  const frame = part.frame;
  if (end === 'first') return { position: frame.point(part.s0 + 2), flip: false };
  const grip = part === SHAFT_TURN ? 126 : 26.5;
  return { position: frame.point(grip + 1.5), flip: true };
}
// (round 3) Where the jaws of the chuck holding the work end, along the part's axis (s, mm): the first chuck's toward
// +s, the second's (turned end for end) toward -s. No chip is thrown from behind this face (chipState).
export const jawFront = (part, end) => (end === 'first' ? part.s0 + 2 + CHUCK_GRIP : (part === SHAFT_TURN ? 126 : 26.5) + 1.5 - CHUCK_GRIP);
const CHUCK_TURNS = 0.35; // turns of the chuck per unit of its channel (schematic; the stock is round, so only the jaws show it)
// The shaft's live centre (machining-20261216): seated in the centre (its point where the countersink's cone would
// close, so the two cones lie together), fed in over the first 0.15 of the first outside pass (as the tool comes in)
// and turning with the bar; held through the second pass and withdrawn 15.2 mm over 0.82 to 0.9 of it (as the tool runs
// back), gone by 0.9. Then the tailstock slides back (TAILSTOCK) for the drill.
export const CENTRE_HOLD = Object.freeze({ first: 2, last: 3, tip: 130.167 - 2.5 / Math.tan(30 * DEG), back: 15.2 });
function liveCentrePlace(c) {
  const v = c.lathe || 0, a = opAt(v, CENTRE_HOLD.first), b = opAt(v, CENTRE_HOLD.last);
  if (!(a > 0) || b >= 1) return { visible: false };
  const opacity = Math.min(smoothM(a / 0.05), 1 - smoothM((b - 0.86) / 0.04));
  if (!(opacity > 0)) return { visible: false };
  const out = (1 - smoothM(a / 0.15)) + smoothM((b - 0.82) / 0.08), frame = SHAFT_TURN.frame, phi = 2 * Math.PI * CHUCK_TURNS * v;
  return { visible: true, opacity, position: frame.point(CENTRE_HOLD.tip + CENTRE_HOLD.back * out), quaternion: basisZ(frame.u, frame.radial(phi)) };
}
// The shaft's tailstocks (machining-20261216): the first stands 62 mm off the faced end for the centre drill and the
// live centre (its barrel's front at s 192), slides back 66 mm over the last 0.08 of the second outside pass (the
// centre already out) for the drill (whose chuck must clear its barrel when parked), and leaves with the drill; the
// second stands off the pinion end (its barrel's front at s -120) for that end's drill, in and out with the second
// chuck. Like the headstocks, standing parts: light grey, whitening with their distance from the work.
export const TAILSTOCK = Object.freeze({ front: 192, back: 258, slide: [0.92, 1], second: -120, drillOp: 4 });
function tailstockPlace(which) {
  const frame = SHAFT_TURN.frame, second = chuckPlace(SHAFT_TURN, 'lathe', 'second');
  return (c) => {
    const v = c.lathe || 0;
    if (!(v > 0)) return { visible: false };
    let presence, s, X;
    if (which === 'first') {
      presence = Math.min(fadeIn(v), 1 - smoothM((opAt(v, TAILSTOCK.drillOp) - 0.88) / 0.12));
      s = TAILSTOCK.front + (TAILSTOCK.back - TAILSTOCK.front) * smoothM((opAt(v, CENTRE_HOLD.last) - TAILSTOCK.slide[0]) / (TAILSTOCK.slide[1] - TAILSTOCK.slide[0]));
      X = vScale(frame.u, -1);
    } else {
      const at = second(c);
      presence = at.visible ? at.opacity : 0; s = TAILSTOCK.second; X = frame.u;
    }
    return presence > 0 ? { visible: true, opacity: 1, position: frame.point(s), quaternion: machineQuaternion(X, LATHE_UP.get(SHAFT_TURN)), fade: latheFade(SHAFT_TURN, STAND * presence) } : { visible: false };
  };
}
const withPose = (place, pose, part, channel) => (c) => {
  const at = place(c);
  if (!at.visible) return at;
  const frame = part.frame, phi = 2 * Math.PI * CHUCK_TURNS * (c[channel] || 0);
  const z = pose.flip ? vScale(frame.u, -1) : frame.u, hint = frame.radial(phi);
  return { ...at, position: pose.position, quaternion: basisZ(z, hint) };
};
// The mill's tools: the cutter sweeps each flat from beyond the pinion end; the drill goes down through each hole.
function millToolPlace(kind) {
  const frame = MADE_FRAMES.shaft, up = frame.radial(MILL_UP_ANGLE), along = frame.u;
  const park = vAdd(frame.point(-16), vScale(up, (FLAT.distance + 16) * MM));
  return (c) => {
    const v = c.mill || 0;
    if (!(v > 0)) return { visible: false };
    const [first, last] = kind === 'cutter' ? [0, 3] : [4, 5];
    const opacity = toolOpacity(v, first, last);
    if (!(opacity > 0)) return { visible: false };
    let k = first;
    for (let j = first; j <= last; j++) if (v - 1 >= j) k = j;
    const p = opAt(v, k);
    let position;
    if (kind === 'cutter') {
      // its side leads: its centre one radius behind the front, its face on the flat's plane
      const at = (front) => vAdd(frame.point(front - CUTTER_RADIUS), vScale(up, FLAT.distance * MM));
      position = toolPath(p, park, at(-1), (cut) => at(-1 + cut * (FLAT.length + 1)), at(FLAT.length));
    } else {
      const hole = HOLES[k - 4], above = vAdd(frame.point(hole.s), vScale(up, (FLAT.distance + 14) * MM));
      const at = (h) => vAdd(frame.point(hole.s), vScale(up, h * MM));
      position = toolPath(p, above, at(FLAT.distance + 1), (cut) => at(FLAT.distance + 1 - cut * (2 * FLAT.distance + 2.5)), at(-FLAT.distance - 1.5));
    }
    return { visible: true, opacity, position, quaternion: basisZ(up, along) };
  };
}
const torchPlace = (kind) => (c) => {
  const v = c[kind] || 0;
  if (!(v > 0)) return { visible: false };
  const at = kind === 'weld' ? torchAt(v, INSERT_SEAMS, insertAt, insertLean, INSERT_TIP) : torchAt(v, MOUNT_SEAMS, mountAt, mountLean, MOUNT_TIP);
  if (!(at.opacity > 0)) return { visible: false };
  return { visible: true, opacity: at.opacity, position: at.position, quaternion: at.quaternion };
};
// The beads stay once laid, while their parts are shown, and fade with them (their channel's last unit).
const beadPlace = (kind, seams) => (c) => {
  const v = c[kind] || 0;
  if (!(v > 1)) return { visible: false };
  const fade = 1 - smoothM(v - (1 + seams));
  return fade > 0 ? { visible: true, opacity: fade } : { visible: false };
};
// ---- chips (machining-20261216; schematic) ----
// Thrown where a tool is cutting: curled ribbons off a turning tool's rake face (up and out, back from the feed),
// chips out of a hole being drilled or bored (along the axis, out of the mouth), short chips thrown off the end mill's
// leading edge along its turn. Each falls under its machine's gravity (the machine's down), turning, and shrinks away
// before it lands. A pure function of the tour's time: births on a fixed grid (CHIP_RATE a second), each chip's
// randomness hashed from its birth's index, its place from where the tool was at its birth and its age now; so seeking,
// scrubbing and playing backwards show exactly the chips playing forwards shows. None when the tour is held at a beat's
// dwell (a step chosen), as a still (reduced motion), at rest or at its first frame. Not in the clearance check
// (tools/model-tour/README.md).
const CHIP_RATE = 150, CHIP_LIFE = 0.95, CHIP_MAX = 160, CHIP_GRAVITY = 2200; // births a second, a chip's longest life (s), copies, mm/s^2
function chipGeometry() {
  // a ribbon 0.55 mm wide wound 3 turns round a curl that opens from 0.7 to 1.25 mm, 3 mm long along local Z; each chip
  // stretches or squashes it along Z and across (chipState, review fix): long springs off a turning tool, short
  // tight curls off the end mill
  const m = meshBuilder(), segments = 42, rows = [];
  for (let k = 0; k <= segments; k++) {
    const f = k / segments, a = f * 3 * 2 * Math.PI, rho = 0.7 + 0.55 * f, z = 3 * f - 1.5;
    rows.push([m.vertex([rho * Math.cos(a), rho * Math.sin(a), z - 0.275]), m.vertex([rho * Math.cos(a), rho * Math.sin(a), z + 0.275])]);
  }
  for (let k = 0; k < segments; k++) { const [a, b] = rows[k], [c, d] = rows[k + 1]; m.tri(a, c, d); m.tri(a, d, b); }
  return m.done();
}
// (round 3) The radius (mm) of the sphere about its centre that holds a chip of unit size, stretched across and along
// (the curl's 1.25 mm radius across, its 1.775 mm half-length along), and the clearance kept from a chuck's jaws.
const chipBound = (across, along) => Math.hypot(1.25 * across, 1.775 * along);
const CHIP_CLEAR = 0.5;
// A number in [0, 1) from a birth's index and a stream (an integer hash; no Math.random).
function chipRandom(j, stream) {
  let h = Math.imul(j | 0, 374761393) ^ Math.imul(stream | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
// Where chips come from at a channel state: each source its kind, origin and directions (source units), the
// machine's up, and its share of the births.
function chipSources(c) {
  const sources = [];
  for (const [part, channel, phi] of [[SHAFT_TURN, 'lathe', SHAFT_TOOL_PHI], [CAGE_TURN, 'cage', CAGE_TOOL_PHI]]) {
    const v = c[channel] || 0;
    if (!(v > 1)) continue;
    const turn = part === CAGE_TURN ? cageTurnAt(v) : null, up = LATHE_UP.get(part), frame = part.frame;
    const moved = (point) => (turn ? vAdd(rotateByQuaternion(vSub(point, turn.centre), turn.quaternion), turn.centre) : point);
    const turned = (dir) => (turn ? rotateByQuaternion(dir, turn.quaternion) : dir);
    // (round 3) the face of the jaws holding the work: the first chuck's before the part is turned end for end, the
    // second's after
    const swap = part.ops.findIndex((op) => op.kind === 'swap');
    part.ops.forEach((op, k) => {
      const p = opAt(v, k);
      if (op.kind === 'swap' || !(p > 0.2 && p < 0.8)) return;
      const at = latheToolAt(part, op.tool, v, phi);
      if (!at?.visible) return;
      const top = op.from > 0 && !['turnEnd', 'drillEnd', 'barEnd'].includes(op.tool);
      const jaws = moved(frame.point(jawFront(part, k < swap ? 'first' : 'second')));
      if (op.kind === 'bore') {
        // out of the mouth (the faced end), once the tool is in
        const faceS = top ? part.ops[0].at : 0, tipS = frontOf(op, cutAt(p));
        if (top ? tipS > faceS - 0.5 : tipS < faceS + 0.5) return;
        const radius = op.knots[op.knots.length - 1][1];
        const axis = turned(vScale(frame.u, top ? 1 : -1));
        sources.push({ kind: 'bore', origin: moved(frame.point(faceS)), axis, e1: turned(frame.e1), e2: turned(frame.e2), radius, up, share: 0.65, keep: { point: jaws, axis } });
      } else {
        const q = at.quaternion, back = turned(rotateByQuaternion([1, 0, 0], q));
        sources.push({ kind: 'turn', origin: moved(at.position), back, out: turned(rotateByQuaternion([0, 1, 0], q)), up, share: 0.8, keep: { point: jaws, axis: back } });
      }
    });
  }
  const v = c.mill || 0;
  if (v > 1) for (let k = 0; k < MILL_OPS; k++) {
    const p = opAt(v, k);
    if (!(p > 0.2 && p < 0.8)) continue;
    const frame = MADE_FRAMES.shaft, along = frame.u, side = vCross(MILL_UP, along);
    if (k < 4) {
      const at = millToolPlace('cutter')(c);
      if (at.visible) sources.push({ kind: 'mill', origin: at.position, along, side, up: MILL_UP, share: 1 });
    } else {
      const hole = HOLES[k - 4], mouth = vAdd(frame.point(hole.s), vScale(MILL_UP, FLAT.distance * MM)), at = millToolPlace('drill')(c);
      if (at.visible && vDot(vSub(mouth, at.position), MILL_UP) > 0.5 * MM) sources.push({ kind: 'drill', origin: mouth, along, side, up: MILL_UP, radius: HOLE_RADIUS, share: 0.65 });
    }
  }
  return sources;
}
// One chip: its place, turn and size (per axis: across its curl, along it) at its age. (Review fix: two throws off a
// turning tool, a slow dribble that falls by the tool and a fast one that flies off; launch speed, size, stretch,
// spin and life all vary per chip; longer curls off the lathe, short tight ones off the mill.)
function chipState(source, j, n, age) {
  const r = (k) => chipRandom(j, n * 16 + k), spread = (k) => r(k) - 0.5, mm = (vector, value) => vScale(vector, value * MM);
  // (the end mill's short chips live shorter: a tight stream off its edge, not a spray over the stage)
  const life = CHIP_LIFE * (source.kind === 'mill' ? 0.4 + 0.3 * r(1) : 0.5 + 0.5 * r(1));
  if (age > life) return null;
  let origin = source.origin, velocity, size, across, along;
  if (source.kind === 'turn') {
    const fast = r(13) < 0.45, side = vCross(source.back, source.out);
    velocity = vAdd(vAdd(mm(source.up, fast ? 130 + 150 * r(2) : 50 + 60 * r(2)), mm(source.out, fast ? 90 + 140 * r(3) : 25 + 45 * r(3))),
      vAdd(mm(source.back, 5 + 35 * r(4)), mm(side, (fast ? 120 : 50) * spread(5))));
    size = 1.05 + 1.1 * r(6); across = 0.8 + 0.4 * r(14); along = 1.3 + 2.2 * r(15);
  } else if (source.kind === 'bore' || source.kind === 'drill') {
    const a = 2 * Math.PI * r(2), [e1, e2] = source.kind === 'bore' ? [source.e1, source.e2] : [source.along, source.side];
    const radial = vAdd(vScale(e1, Math.cos(a)), vScale(e2, Math.sin(a))), axis = source.kind === 'bore' ? source.axis : source.up;
    origin = vAdd(origin, mm(radial, source.radius * (0.35 + 0.55 * r(3))));
    velocity = vAdd(vAdd(mm(axis, 90 + 150 * r(4)), mm(radial, 40 + 70 * r(5))), mm(source.up, 40 * r(6)));
    size = 0.9 + 0.7 * r(7); across = 0.8 + 0.3 * r(14); along = 0.9 + 1.1 * r(15);
  } else {
    // off the cutting stretch of the cutter's edge (about 70 degrees of it), flung along its turn (clockwise seen from above)
    const a = (r(2) - 0.5) * 1.2, radial = vAdd(vScale(source.along, Math.cos(a)), vScale(source.side, Math.sin(a)));
    origin = vAdd(origin, mm(radial, CUTTER_RADIUS));
    velocity = vAdd(vAdd(mm(vCross(radial, source.up), 110 + 150 * r(3)), mm(source.up, 40 + 70 * r(4))), mm(radial, 15 + 30 * r(5)));
    size = 1.0 + 0.8 * r(6); across = 0.75 + 0.4 * r(14); along = 0.35 + 0.35 * r(15);
  }
  // (round 3: the chips never pass through the chuck. A lathe's chips move only away from the chuck holding the work
  // along its axis (their speed along it is the throw's back or out-of-the-bore part; the rest, the fall included, is
  // square to it), so a chip whose bounding sphere starts CHIP_CLEAR mm or more in front of the jaws' face never reaches
  // the chuck; one that would start nearer is never thrown, so none appears or vanishes in flight.)
  if (source.keep && vDot(vSub(origin, source.keep.point), source.keep.axis) / MM < size * chipBound(across, along) + CHIP_CLEAR) return null;
  const position = vAdd(vAdd(origin, vScale(velocity, age)), mm(source.up, -0.5 * CHIP_GRAVITY * age * age));
  const axis = vNorm([spread(8) + 1e-3, spread(9), spread(10)]), angle = 2 * Math.PI * r(11) + (10 + 45 * r(12)) * age, sine = Math.sin(angle / 2);
  const k = size * Math.min(1, 0.45 + age / 0.04) * (1 - smoothM((age / life - 0.7) / 0.3));
  return k > 1e-4 ? { position, quaternion: [axis[0] * sine, axis[1] * sine, axis[2] * sine, Math.cos(angle / 2)], scale: [k * across, k * across, k * along] } : null;
}
// (for the tests: the chips' constants, sources and one chip's state)
export const CHIPS = Object.freeze({ rate: CHIP_RATE, life: CHIP_LIFE, max: CHIP_MAX, sources: chipSources, state: chipState, bound: chipBound, clear: CHIP_CLEAR });
// Whether chips can be shown at a pose (and so whether they change with its time).
const chipsShown = (pose) => Boolean(pose.channelsAt && !pose.still && pose.t > 0 && ['lathe', 'mill', 'cage'].some((name) => (pose.channels?.[name] || 0) > 1));
const chipSignature = (pose) => (chipsShown(pose) ? pose.t.toFixed(4) : 'none');
// Where chips came from at each birth (a pure function of the birth's time, kept for the births still alive).
const chipSourceCache = new Map();
function chipSourcesAt(pose, j) {
  if (chipSourceCache.has(j)) return chipSourceCache.get(j);
  const sources = chipSources(pose.channelsAt(j / CHIP_RATE));
  chipSourceCache.set(j, sources);
  if (chipSourceCache.size > 512) chipSourceCache.delete(chipSourceCache.keys().next().value);
  return sources;
}
// The chips at a pose, written into out as matrices (column-major, source units); their count. Newest first, so were
// there ever more than CHIP_MAX the oldest (falling away) would be the ones left out, never those at the edge.
export function chipsAt(pose, out) {
  if (!chipsShown(pose)) return 0;
  let count = 0;
  for (let j = Math.floor(pose.t * CHIP_RATE); j >= Math.ceil((pose.t - CHIP_LIFE) * CHIP_RATE) && count < CHIP_MAX; j--) {
    const birth = j / CHIP_RATE;
    if (!(birth > 0)) break;
    const sources = chipSourcesAt(pose, j);
    sources.forEach((source, n) => {
      if (count >= CHIP_MAX || chipRandom(j, 7 + n) >= source.share) return;
      const chip = chipState(source, j, n, pose.t - birth);
      if (!chip) return;
      const [x, y, z, w] = chip.quaternion, [sx, sy, sz] = chip.scale, o = 16 * count++;
      const x2 = x + x, y2 = y + y, z2 = z + z, xx = x * x2, xy = x * y2, xz = x * z2, yy = y * y2, yz = y * z2, zz = z * z2, wx = w * x2, wy = w * y2, wz = w * z2;
      out[o] = (1 - (yy + zz)) * sx; out[o + 1] = (xy + wz) * sx; out[o + 2] = (xz - wy) * sx; out[o + 3] = 0;
      out[o + 4] = (xy - wz) * sy; out[o + 5] = (1 - (xx + zz)) * sy; out[o + 6] = (yz + wx) * sy; out[o + 7] = 0;
      out[o + 8] = (xz + wy) * sz; out[o + 9] = (yz - wx) * sz; out[o + 10] = (1 - (xx + yy)) * sz; out[o + 11] = 0;
      out[o + 12] = chip.position[0]; out[o + 13] = chip.position[1]; out[o + 14] = chip.position[2]; out[o + 15] = 1;
    });
  }
  return count;
}
// Materials: the stock as the shaft's own steel (its look, STEEL_LOOKS); the tools quiet greys (no brand, no colour
// coding); the arc a warm near-white point, never a glow.
const STEEL = Object.freeze({ like: 'mat_steel_part_11' });

// ---- the steel (machining-20261216, round 3) ----
// The owner: the steering rods, the bearing cage, the splined joint and the welded mount are steel, not aluminium, and
// the metal was rather matte when machined. In the tour (both chapters, so a part never changes its look between
// beats) those parts and their stock are a plain matte steel: a mid grey with a slight cool bias, a broad soft
// highlight, no mirror glint. TOUR_STEEL is the site's shared steel ("Matte machined steel", settled 2026-12-16 for the
// covers, frames, live model and studio as well, revision 2: a neutral grey first, it read beige beside the bluish
// bought parts, so it was made slightly cooler at the same lightness; its values are agent decisions), set outright on
// a copy of the model's material, not scaled from its values, so the look is the same whether the loaded model already
// carries that steel or the earlier satin one; the model's own material is not touched (the tour's copy is dropped
// when the tour lets the model go).
// (the colour is linear, per channel: sRGB #888d93; clearcoat, sheen and glow are cleared on the copy)
export const TOUR_STEEL = Object.freeze({ color: Object.freeze([0.24620132670783548, 0.26635560480286247, 0.29177064981753587]), roughness: 0.55, metalness: 0.85, envMapIntensity: 1 });
// (its colour as a linear triple: the heat tint's, the chips' and the beads' colours are multiples of it)
const STEEL_RGB = Object.freeze(Array.isArray(TOUR_STEEL.color) ? [...TOUR_STEEL.color] : [TOUR_STEEL.color, TOUR_STEEL.color, TOUR_STEEL.color]);
// A colour (CSS hex, sRGB) as a multiple of the steel's: one factor, or one per channel (linear).
const steelHex = (k) => `#${STEEL_RGB.map((v, c) => {
  const x = Math.max(0, Math.min(1, v * (Array.isArray(k) ? k[c] : k)));
  return Math.round(255 * (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055)).toString(16).padStart(2, '0');
}).join('')}`;
// The lathe's stock (the shaft's and the cage's bar): the bar as bought a little darker and duller, its freshly turned
// and faced surfaces a little lighter and smoother with fine feed marks (rings 1 mm apart, at most 6 % darker, faded
// out where they would be closer than about 4 pixels, so they never shimmer): offsets on TOUR_STEEL.
export const TOUR_STOCK = Object.freeze({ bar: Object.freeze({ tone: 0.84, roughness: 0.1 }), cut: Object.freeze({ tone: 1.05, roughness: -0.02 }),
  marks: Object.freeze({ pitch: 1, depth: 0.06 }) });
// The parts read as that steel: the splined inserts (the owner's "splined joint"; the U-joint yokes, bought, are not),
// the lower, middle and upper shafts, the lower and upper bearing cages, and the two welded rack mounts (one per side).
export const STEEL_PARTS = Object.freeze(['mat_steel_part_7', 'mat_steel_part_8', 'mat_steel_part_9', 'mat_steel_part_10', 'mat_steel_part_11',
  'mat_steel_part_12', 'mat_steel_part_13', 'mat_steel_part_14', 'mat_steel_part_15', 'mat_steel_part_16', 'mat_steel_part_17']);
// Round 4: the rack mounts' plate (cut from 3/16 in plate) is a large flat face, and a flat face of even steel shows one
// patch of the room around it, so in the TIG beat it read as flat dark paper. Its steel (the same TOUR_STEEL) gets the
// low, uneven sheen of rolled plate: a broad soft mottling of its tone and roughness (patches about `size` mm across, at
// most `mottle` lighter or darker and `roughness` smoother or rougher, the lighter patches the smoother) and faint
// streaks along the plate (at most `grain`, faded out where they would come closer than a few pixels, so they never
// shimmer); its mean tone is the steel's, and it is the same in every beat (agent decisions; the published model, the
// covers, frames and room have the plain steel). Laid out from the part's own position (`unit` model units per mm).
export const TOUR_PLATE = Object.freeze({ unit: MM, size: 20, mottle: 0.13, roughness: 0.06, grain: 0.012 });
const PLATE_PARTS = Object.freeze(['mat_steel_part_16', 'mat_steel_part_17']);
const STEEL_LOOKS = Object.freeze([
  // (the mill's stock is the shaft's own material: what is left over the flats is the turned shaft's surface)
  Object.freeze({ name: 'matte steel', parts: [...STEEL_PARTS.filter((name) => !PLATE_PARTS.includes(name)), 'made-mill-stock'], ...TOUR_STEEL }),
  Object.freeze({ name: 'matte steel stock', parts: ['made-shaft-stock', 'made-cage-stock'], ...TOUR_STEEL, stock: TOUR_STOCK }),
  Object.freeze({ name: 'matte steel plate', parts: [...PLATE_PARTS], ...TOUR_STEEL, plate: TOUR_PLATE }),
]);
// machining-20261216: the machines' parts, their colours per vertex (MACHINE_COLOURS): the tools and chucks dark
// steel (a little metallic, satin), the castings painted (matte). Each whitens with its distance from the work and as a
// whole by its presence (machine: the renderer's machine fade), so the machine develops out of the white stage round
// the cut and the cut stays the subject. (They were #7d858d tools, #9aa1a8 / #25282c turning tools and a #646b72
// chuck, greys close to the bar's own steel, with a little blue.)
const TOOLING = Object.freeze({ color: '#ffffff', roughness: 0.42, metalness: 0.45, vertexColors: true, machine: true });
const TIPPED = TOOLING, TOOL = TOOLING;
const CHUCK = Object.freeze({ color: '#ffffff', roughness: 0.4, metalness: 0.5, vertexColors: true, machine: true });
const CASTING = Object.freeze({ color: '#ffffff', roughness: 0.82, metalness: 0, vertexColors: true, machine: true });
// (review fix: the V-blocks' own satin ground finish, less of a mirror than the chucks' steel, so the blocks read apart
// from the shaft lying in them)
const BLOCK = Object.freeze({ color: '#ffffff', roughness: 0.5, metalness: 0.3, vertexColors: true, machine: true });
// The chips: fresh-cut steel (both sides drawn; a thin ribbon). (round 3: the matte steel's response, a little
// lighter, as the stock's cut faces are; nothing shiny)
const CHIP_MATERIAL = Object.freeze({ color: steelHex(1.215), roughness: 0.48, metalness: 0.85, side: 'double', clear: true });
// (machining-20261216: the torch's cup, the beads, the pool, the rod and the tint are lit by the arc, arcLit)
const TORCH = Object.freeze({ color: '#ffffff', roughness: 0.6, metalness: 0, vertexColors: true, arcLit: true });
// The beads: a warm grey a little darker than the machined steel, satin; molten under the arc and glowing as they cool
// (heat; machining-20261216). (round 3: the matte steel's response, so a bead stays a little darker than its plate)
const BEAD = Object.freeze({ color: steelHex([0.896, 0.837, 0.745]), roughness: 0.6, metalness: 0.85, heat: true, arcLit: true });
// machining-20261216: the arc's core (unlit, a warm near-white), its glow (added light, seen brightest at its middle),
// the pool (glossy, molten), the rod (copper-coated filler, schematic), the tint (see-through colour over the steel) and
// the arc's light on the faces round the joint (added light). Never blue, never a flash: the glow and the light are
// small and local, and off whenever the torch is not welding.
const ARC = Object.freeze({ color: '#fff3e2', basic: true, toneMapped: false, overlay: true });
const ARC_GLOW = Object.freeze({ color: '#ffae66', basic: true, additive: true, transparent: true, toneMapped: false, glow: 2.4, overlay: true });
// (review fix: the pool its own molten orange-yellow beside the arc's warm white: not lit by the arc's light, its glow
// gain lower, its heat 0.78 at the middle to 0.66 at its rim (orange, short of the yellow white), and drawn after the
// arc's glow, writing depth, so the glow does not whiten it)
const POOL = Object.freeze({ color: '#d9a066', roughness: 0.14, metalness: 0.25, heat: true, heatGain: 1.5, transparent: true, depthWrite: true });
const ROD_MATERIAL = Object.freeze({ color: '#b98d5f', roughness: 0.36, metalness: 0.85, heat: true, arcLit: true });
// (machining-20261216, round 4: the steel with its colour changed, see-through over it: the steel's roughness and
// metalness, lit and tone-mapped as the steel is, receiving its shadows; its colour per vertex, TINT_STOPS)
// (the tint fades where its face turns edge-on, |n.v| from 0.3 down to 0.08: the mount's tab, edge-on in its camera,
// otherwise drew its whole gradient as a one-pixel bluish line at the silhouette)
export const TINT_FACING = Object.freeze([0.08, 0.3]);
const TINT = Object.freeze({ color: '#ffffff', vertexColors: true, transparent: true, side: 'double', offset: 2, roughness: TOUR_STEEL.roughness, metalness: TOUR_STEEL.metalness,
  receiveShadow: true, facing: TINT_FACING });
const LIGHT = Object.freeze({ color: '#ffffff', vertexColors: true, basic: true, additive: true, transparent: true, side: 'double', toneMapped: false, offset: 3, overlay: true });
export const MADE_PARTS = Object.freeze({
  stock: ['made-shaft-stock', 'made-mill-stock', 'made-cage-stock'],
  tools: ['made-lathe-chuck', 'made-lathe-chuck-2', 'made-lathe-tool', 'made-lathe-tool-2', 'made-lathe-drill', 'made-lathe-drill-2', 'made-lathe-centre-drill', 'made-lathe-centre',
    'made-cage-chuck', 'made-cage-chuck-2', 'made-cage-tool', 'made-cage-tool-2', 'made-cage-drill', 'made-cage-bar', 'made-cage-bar-2',
    'made-mill-cutter', 'made-mill-drill', 'made-torch'],
  beads: ['made-insert-beads', 'made-mount-beads', 'made-arc'],
  // (machining-20261216) the machines' standing parts, and the chips
  machines: ['made-lathe-head', 'made-lathe-head-2', 'made-lathe-bed', 'made-lathe-tail', 'made-lathe-tail-2', 'made-lathe-saddle', 'made-lathe-saddle-2', 'made-cage-head', 'made-cage-head-2', 'made-cage-bed', 'made-mill-table', 'made-mill-head', 'made-mill-head-2'],
  chips: ['made-chips'],
  // (machining-20261216) the V-blocks, their clamps and the clamps' screws; and the weld's glow, pool, filler rod, heat
  // tint and light
  holding: ['made-mill-vblock', 'made-mill-clamp', 'made-mill-screw', 'made-mill-vblock-2', 'made-mill-clamp-2', 'made-mill-screw-2'],
  weld: ['made-arc-glow', 'made-weld-pool', 'made-filler-rod', 'made-insert-tint', 'made-mount-tint', 'made-insert-light', 'made-mount-light'],
});
// ---- the machines round the work (machining-20261216; schematic, not recorded) ----
// Each lathe's up (the machine's vertical) is square to its axis and toward the camera of its beat, the tools in front
// (screen bottom) and the bed behind; the mill's up is the cutter's axis. A machine's standing parts are placed in a
// frame: X along the part's axis, Y the machine's up.
const LATHE_UP = new Map([[SHAFT_TURN, vScale(MADE_FRAMES.shaft.e2, -1)], [CAGE_TURN, MADE_FRAMES.cage.e2]]);
const MILL_UP = MADE_FRAMES.shaft.radial(MILL_UP_ANGLE);
const machineQuaternion = (X, Y) => quatFromBasis(X, Y, vCross(X, Y));
// A lathe's sizes (mm): the chuck's radius k, the axis's height H over the ways, the chuck's body length, its jaws'
// width (null: the default) and the headstock's length.
// (machining-20261216, round 3, the owner: the lathe's chuck was more than twice as large as drawn. The shaft's lathe
// now has a 106 mm chuck (SHAFT_CHUCK; it was 44 mm, 1.75 bar radii; the exact size is schematic): a 40 mm body, jaws
// 12.7 mm wide, the same 9 mm grip on the bar and on its turned end; its headstock, bed, tailstocks and saddle follow
// that chuck as the cage's lathe follows its own (the axis 1.6 chuck radii over the ways, so the chuck clears them).
// The cage's lathe is unchanged: its chuck was already 133 mm on the 76.2 mm bar.)
export const SHAFT_CHUCK = Object.freeze({ radius: 53, length: 40, jaw: 12.7, grip: 9 });
const latheSize = (part) => {
  if (part === SHAFT_TURN) { const k = SHAFT_CHUCK.radius; return { k, H: 1.6 * k, body: SHAFT_CHUCK.length, jaw: SHAFT_CHUCK.jaw, head: 56 }; }
  const k = part.R0 * 1.75; return { k, H: 1.6 * k, body: 22, jaw: null, head: 56 };
};
// (round 3) The shaft's lathe beat is framed on the bar, its cut, the live centre and the envelope its chucks had when
// they were 44 mm across (each body's ends and its nose, all round), not on the chucks: the 106 mm chuck is cropped by
// the stage or stands behind, and the work is drawn as large as before.
const SHAFT_LATHE_FRAME = [[-41.56, 13.34], [-34, 22.225], [-12, 22.225], [127.5, 22.225], [149.5, 22.225], [157.06, 13.34]]
  .flatMap(([s, r]) => Array.from({ length: 12 }, (unused, k) => MADE_FRAMES.shaft.point(s, r, k * Math.PI / 6)));
// The radius a lathe's second chuck grips (the part's turned end, after it is turned end for end).
const secondGrip = (part) => (part === SHAFT_TURN ? 9.525 : 24.129);
// (for the tests, round 3) each lathe chuck's sizes (mm) as built: its body's radius and length, the radius and length
// of its grip, its jaws' width, and where its jaws end along the part's axis (jawFront)
export const CHUCK_SIZES = Object.freeze(Object.fromEntries([['shaft', SHAFT_TURN], ['cage', CAGE_TURN]].map(([key, part]) => [key, (end) => {
  const { k, body, jaw } = latheSize(part), grip = end === 'first' ? part.R0 : secondGrip(part);
  return { R: k, L: body, grip, gripLength: CHUCK_GRIP, jaw: jaw ?? Math.max(4, grip * 0.42), front: jawFront(part, end) };
}])));
// The shaft lathe's saddle (round 3; schematic): on the ways under the turning tool's cross slide, it runs along the bed
// with the tool (not in and out). Its top (and the cross slide's underside) SADDLE.top mm below the axis; the cross
// slide SADDLE.slide mm out from the insert's tip; the saddle SADDLE.length mm along the bed, back from the tip.
const SADDLE = Object.freeze({ top: 36, slide: [12, 96], length: 40, front: 64 });
// Where each lathe's work is (the machine fades with its distance from it; near and far in mm).
const LATHE_FOCUS = new Map([[SHAFT_TURN, { s: 60, near: 80, far: 190 }], [CAGE_TURN, { s: 10, near: 45, far: 125 }]]);
const MILL_FOCUS = { focus: vAdd(MADE_FRAMES.shaft.point(14), vScale(MILL_UP, FLAT.distance * MM)), near: 50 * MM, far: 150 * MM };
// The standing parts (headstocks, beds, the mill's table and head) at most this present: light grey forms behind the
// work, never a dark backdrop to it or to the caption.
const STAND = 0.4;
const latheFade = (part, presence) => { const f = LATHE_FOCUS.get(part); return { focus: part.frame.point(f.s), near: f.near * MM, far: f.far * MM, presence }; };
// The machine's up in a part's own frame, where the part is first shown (a tool's post sits below it).
function localUp(place, channel, up) {
  for (let v = 0.02; v < 14; v += 0.02) {
    const at = place({ [channel]: v });
    if (at.visible && at.quaternion) { const q = at.quaternion; return rotateByQuaternion(up, [-q[0], -q[1], -q[2], q[3]]); }
  }
  return [0, 0, 1];
}
// A tool's fade: about its own tip (its slides and quill whiten away from the cut).
const toolFaded = (place, near, far) => (c) => { const at = place(c); return at.visible ? { ...at, fade: { focus: at.position, near: near * MM, far: far * MM, presence: 1 } } : at; };
// A chuck's headstock, in with its chuck and out with it (white, not see-through: it stands behind the work).
function headPlace(part, channel, which, s) {
  const chuck = chuckPlace(part, channel, which), X = vScale(part.frame.u, which === 'first' || part === CAGE_TURN ? 1 : -1);
  const quaternion = machineQuaternion(X, LATHE_UP.get(part)), position = part.frame.point(s);
  return (c) => { const at = chuck(c), presence = at.visible ? at.opacity : 0; return presence > 0 ? { visible: true, opacity: 1, position, quaternion, fade: latheFade(part, STAND * presence) } : { visible: false }; };
}
// A lathe's bed: in with the bar, out with the last chuck.
function bedPlace(part, channel) {
  const end = 1 + part.ops.length, out = part === CAGE_TURN ? 0.2 : 1;
  const quaternion = machineQuaternion(part.frame.u, LATHE_UP.get(part)), position = part.frame.point(0);
  return (c) => {
    const v = c[channel] || 0, presence = v > 0 ? Math.min(fadeIn(v), 1 - smoothM((v - end) / out)) : 0;
    return presence > 0 ? { visible: true, opacity: 1, position, quaternion, fade: latheFade(part, STAND * presence) } : { visible: false };
  };
}
// A turning tool's saddle (round 3, the shaft's lathe): under the tool where it is along the bed (not where it is in
// or out: that is its cross slide's), in and out with the tool; like the stands, a light form behind the work.
function saddlePlace(name) {
  const part = SHAFT_TURN, frame = part.frame, quaternion = machineQuaternion(frame.u, LATHE_UP.get(part));
  return (c) => {
    const v = c.lathe || 0, at = v > 0 ? latheToolAt(part, name, v, SHAFT_TOOL_PHI) : null;
    if (!at?.visible) return { visible: false };
    const s = vDot(vSub(at.position, frame.o), frame.u) / MM;
    return { visible: true, opacity: 1, position: frame.point(s), quaternion, fade: latheFade(part, STAND * at.opacity) };
  };
}
// The mill's table, V-blocks and clamps: in as the cutter comes in; they hold the finished shaft through the beat's
// dwell and leave after it (the mill channel's last unit, 7 to 8, after the last hole).
const MILL_DONE = 1 + MILL_OPS;
const millPresence = (v) => (v > 1 ? Math.min(smoothM((v - 1) / 0.3), 1 - smoothM((v - MILL_DONE - 0.05) / 0.5)) : 0);
function millStandPlace(most = 1) {
  const frame = MADE_FRAMES.shaft, quaternion = machineQuaternion(frame.u, MILL_UP), position = frame.point(0);
  return (c) => { const presence = millPresence(c.mill || 0); return presence > 0 ? { visible: true, opacity: 1, position, quaternion, fade: { ...MILL_FOCUS, presence: most * presence } } : { visible: false }; };
}
// The work holding fades about the shaft between its blocks (the blocks are part of the subject; the table, behind,
// whitens about the cut as the machines do).
const HOLDING_FADE = Object.freeze({ focus: MADE_FRAMES.shaft.point(70), near: 75 * MM, far: 170 * MM });
// How far each clamp's screw is turned up off the shaft (0 down on it, 1 up by CLAMP.lift): up after a cut, while the
// tool backs off, through the index (the shaft is turned only while every screw is up), and down again as the tool
// comes in, before it cuts. Only where the shaft is turned to another flat (MILL_INDEX_DEG changes).
export function clampOpenAt(v) {
  let open = 0;
  for (let k = 0; k + 1 < MILL_OPS; k++) {
    if (MILL_INDEX_DEG[k] === MILL_INDEX_DEG[k + 1]) continue;
    const a = opAt(v, k), b = opAt(v, k + 1);
    open = Math.max(open, Math.min(smoothM((a - 0.84) / 0.12), 1 - smoothM((b - 0.04) / 0.12)));
  }
  return open;
}
function vBlockPlace(at) {
  const frame = MADE_FRAMES.shaft, quaternion = machineQuaternion(frame.u, MILL_UP), position = frame.point(at);
  return (c) => { const presence = millPresence(c.mill || 0); return presence > 0 ? { visible: true, opacity: 1, position, quaternion, fade: { ...HOLDING_FADE, presence } } : { visible: false }; };
}
// A clamp's screw: over the shaft's top, turned by the thread's pitch as it goes up and down.
function vScrewPlace(at) {
  const frame = MADE_FRAMES.shaft, along = frame.u, x = at + (CLAMP.x0 + CLAMP.x1) / 2;
  return (c) => {
    const v = c.mill || 0, presence = millPresence(v);
    if (!(presence > 0)) return { visible: false };
    // (a right-hand thread: up is anticlockwise seen from above)
    const lift = CLAMP.lift * clampOpenAt(v), turn = 2 * Math.PI * lift / CLAMP.pitch;
    return { visible: true, opacity: 1, position: vAdd(frame.point(x), vScale(MILL_UP, (CLAMP.seat + lift) * MM)),
      quaternion: multiplyQuaternions(basisZ(MILL_UP, along), [0, 0, Math.sin(turn / 2), Math.cos(turn / 2)]), fade: { ...HOLDING_FADE, presence } };
  };
}
// The mill's spindle speed as drawn (machining-20261216; the owner: the mill's tool must turn): 2 turns a second,
// clockwise seen from above (from the spindle), the hand that lifts the right-hand flutes' chips. At 60 frames a second
// a turn of 12 degrees a frame (24 at 30): well under half the end mill's 90 degree flute spacing, so it never reads as
// standing still or turning backwards. A function of the tour's time (seeking shows the same angle); it keeps turning
// while the shaft is indexed, as a spindle would.
export const SPINDLE = Object.freeze({ turnsPerSecond: 2, direction: 'clockwise from above' });
const spinAt = (pose) => -2 * Math.PI * SPINDLE.turnsPerSecond * (pose?.t || 0);
const spun = (place) => (c, pose) => {
  const at = place(c);
  if (!at.visible) return at;
  const angle = spinAt(pose);
  return { ...at, quaternion: multiplyQuaternions(at.quaternion, [0, 0, Math.sin(angle / 2), Math.cos(angle / 2)]) };
};
// The chuck's head end: where its spindle nose ends (the chuck's body runs back its length, 22 mm or the shaft's 40, and
// its nose 0.34 of its radius).
const headFront = (part, which) => {
  const { k, body } = latheSize(part), back = body + 0.34 * k + 1;
  if (which === 'first') return part.s0 + 2 - back;
  // the second chuck: the shaft's faces the other way; the cage's is turned round with the cage (its head stays put)
  return part === SHAFT_TURN ? 126 + 1.5 + back : 2 * CAGE_MIDDLE - (26.5 + 1.5) - back;
};
const latheParts = (prefix, part, channel, phi, drills) => [
  Object.freeze({ name: `${prefix}-chuck`, material: CHUCK, build: () => { const { k, body, jaw } = latheSize(part); return chuckGeometry(k, body, part.R0, CHUCK_GRIP, jaw); },
    place: withPose(chuckPlace(part, channel, 'first'), chuckPose(part, 'first'), part, channel) }),
  Object.freeze({ name: `${prefix}-chuck-2`, material: CHUCK, build: () => { const { k, body, jaw } = latheSize(part); return chuckGeometry(k, body, secondGrip(part), CHUCK_GRIP, jaw); },
    place: withPose(chuckPlace(part, channel, 'second'), chuckPose(part, 'second'), part, channel) }),
  Object.freeze({ name: `${prefix}-tool`, material: TIPPED, place: latheToolPlace(part, channel, 'turnTop', phi), up: true }),
  Object.freeze({ name: `${prefix}-tool-2`, material: TIPPED, place: latheToolPlace(part, channel, 'turnEnd', phi), up: true }),
  ...drills,
];
// The lathe's standing parts (machining-20261216): a headstock behind each chuck, and the bed.
const latheStands = (prefix, part, channel) => {
  const { k, H, head } = latheSize(part);
  return [
    Object.freeze({ name: `${prefix}-head`, material: CASTING, shadow: false, build: () => headstockGeometry(k, H, head), place: headPlace(part, channel, 'first', headFront(part, 'first')) }),
    Object.freeze({ name: `${prefix}-head-2`, material: CASTING, shadow: false, build: () => headstockGeometry(k, H, head), place: headPlace(part, channel, 'second', headFront(part, 'second')) }),
    // (machining-20261216: the shaft's bed runs on under its tailstocks)
    Object.freeze({ name: `${prefix}-bed`, material: CASTING, shadow: false, build: () => latheBedGeometry(k, H, part.s0 - (part === SHAFT_TURN ? 210 : 150), part.s1 + (part === SHAFT_TURN ? 225 : 150)), place: bedPlace(part, channel) }),
    ...(part === SHAFT_TURN ? [
      Object.freeze({ name: `${prefix}-tail`, material: CASTING, shadow: false, build: () => tailstockGeometry(k, H), place: tailstockPlace('first') }),
      Object.freeze({ name: `${prefix}-tail-2`, material: CASTING, shadow: false, build: () => tailstockGeometry(k, H), place: tailstockPlace('second') }),
      // (round 3) each turning tool's saddle, on the ways under its cross slide
      Object.freeze({ name: `${prefix}-saddle`, material: CASTING, shadow: false, build: () => saddleGeometry(k, H, 1), place: saddlePlace('turnTop') }),
      Object.freeze({ name: `${prefix}-saddle-2`, material: CASTING, shadow: false, build: () => saddleGeometry(k, H, -1), place: saddlePlace('turnEnd') }),
    ] : []),
  ];
};
// The machine-side parts built once their place is known (a turning tool's post sits below its insert, the machine's
// up); every tool and chuck fades about the work (or its own tip).
const finished = (channel, up) => (spec) => {
  if (spec.up) { const place = toolFaded(spec.place, 30, 95); return Object.freeze({ ...spec, place, build: () => turningToolGeometry(Math.sign(localUp(spec.place, channel, up)[2]) || 1, spec.part === SHAFT_TURN) }); }
  if (spec.material === CHUCK) return Object.freeze({ ...spec, place: (c) => { const at = spec.place(c); return at.visible ? { ...at, fade: { ...latheFade(spec.part, 1) } } : at; } });
  if (spec.material === TOOLING && spec.build) return Object.freeze({ ...spec, place: toolFaded(spec.place, 40, 120) });
  return spec;
};
export const MADE_PROCEDURAL = Object.freeze([
  Object.freeze({ name: 'made-shaft-stock', group: 'lower_shaft_and_yoke', material: STEEL, vertices: turnedPoints(SHAFT_TURN) * 2 * RING, index: () => turnedIndex(SHAFT_TURN), cutMarks: true,
    positions: (pose, out, attributes) => turnedPositions(SHAFT_TURN, cutsOf(SHAFT_TURN, pose.channels?.lathe || 0), out, attributes?.tourCut?.array), changed: (pose) => `${pose.channels?.lathe || 0}`, place: stockPlace('lathe') }),
  ...latheParts('made-lathe', SHAFT_TURN, 'lathe', SHAFT_TOOL_PHI, [
    Object.freeze({ name: 'made-lathe-drill', material: TOOL, build: () => drillAssemblyGeometry(6.3, 70, 16, QUILL_LENGTH), place: latheToolPlace(SHAFT_TURN, 'lathe', 'drillTop', SHAFT_TOOL_PHI) }),
    Object.freeze({ name: 'made-lathe-drill-2', material: TOOL, build: () => drillAssemblyGeometry(7.8, 60, 16, QUILL_LENGTH), place: latheToolPlace(SHAFT_TURN, 'lathe', 'drillEnd', SHAFT_TOOL_PHI) }),
    // (machining-20261216, the owner: the long bar's far end supported) the centre drill and the live centre
    Object.freeze({ name: 'made-lathe-centre-drill', material: TOOL, build: centreDrillGeometry, place: latheToolPlace(SHAFT_TURN, 'lathe', 'centreTop', SHAFT_TOOL_PHI) }),
    Object.freeze({ name: 'made-lathe-centre', material: TOOL, build: liveCentreGeometry, place: liveCentrePlace }),
  ]).map((spec) => ({ ...spec, part: SHAFT_TURN })).map(finished('lathe', LATHE_UP.get(SHAFT_TURN))),
  ...latheStands('made-lathe', SHAFT_TURN, 'lathe'),
  Object.freeze({ name: 'made-mill-stock', group: 'lower_shaft_and_yoke', material: STEEL, vertices: MILL_VERTICES, index: millIndex,
    positions: (pose, out) => millPositions(pose.channels?.mill || 0, out), changed: (pose) => `${pose.channels?.mill || 0}`, place: (c) => ({ visible: (c.mill || 0) > 0 && (c.mill || 0) < 1 + MILL_OPS }) }),
  // (machining-20261216: the cutter and the drill turn with their holders and the spindle's nose, the head stands still)
  Object.freeze({ name: 'made-mill-cutter', material: TOOL, spin: true, build: () => millSpindleGeometry(endMillGeometry(CUTTER_RADIUS, 46, MILL_LANDS), 30, false), place: spun(toolFaded(millToolPlace('cutter'), 36, 120)) }),
  Object.freeze({ name: 'made-mill-head', material: TOOL, build: () => millHeadGeometry(30, false), place: toolFaded(millToolPlace('cutter'), 36, 120) }),
  Object.freeze({ name: 'made-mill-drill', material: TOOL, spin: true, build: () => millSpindleGeometry(drillGeometry(HOLE_RADIUS - 0.05, 46, MILL_LANDS), 34, true), place: spun(toolFaded(millToolPlace('drill'), 36, 120)) }),
  Object.freeze({ name: 'made-mill-head-2', material: TOOL, build: () => millHeadGeometry(34, true), place: toolFaded(millToolPlace('drill'), 36, 120) }),
  // (machining-20261216) the mill's table, and the V-blocks with their clamps (the owner: hold the shaft in V-blocks)
  Object.freeze({ name: 'made-mill-table', material: CASTING, shadow: false, build: () => millTableGeometry(V_BLOCK.table - 0.003), place: millStandPlace(STAND) }),
  ...V_BLOCK.at.flatMap((at, i) => [
    Object.freeze({ name: `made-mill-vblock${i ? '-2' : ''}`, material: BLOCK, build: vBlockGeometry, place: vBlockPlace(at) }),
    Object.freeze({ name: `made-mill-clamp${i ? '-2' : ''}`, material: CHUCK, build: vBlockClampGeometry, place: vBlockPlace(at) }),
    Object.freeze({ name: `made-mill-screw${i ? '-2' : ''}`, material: CHUCK, build: vBlockScrewGeometry, place: vScrewPlace(at) }),
  ]),
  Object.freeze({ name: 'made-cage-stock', material: STEEL, vertices: turnedPoints(CAGE_TURN) * 2 * RING, index: () => turnedIndex(CAGE_TURN), cutMarks: true,
    positions: (pose, out, attributes) => turnedPositions(CAGE_TURN, cutsOf(CAGE_TURN, pose.channels?.cage || 0), out, attributes?.tourCut?.array), changed: (pose) => `${pose.channels?.cage || 0}`, place: cageTurned(stockPlace('cage')) }),
  // (every cage part but the first chuck turns round with the cage)
  ...latheParts('made-cage', CAGE_TURN, 'cage', CAGE_TOOL_PHI, [
    Object.freeze({ name: 'made-cage-drill', material: TOOL, build: () => drillAssemblyGeometry(12.2, 80, 22), place: latheToolPlace(CAGE_TURN, 'cage', 'drill', CAGE_TOOL_PHI) }),
    Object.freeze({ name: 'made-cage-bar', material: TIPPED, build: () => boringBarGeometry(6, 60), place: latheToolPlace(CAGE_TURN, 'cage', 'barTop', CAGE_TOOL_PHI) }),
    Object.freeze({ name: 'made-cage-bar-2', material: TIPPED, build: () => boringBarGeometry(6, 60), place: latheToolPlace(CAGE_TURN, 'cage', 'barEnd', CAGE_TOOL_PHI) }),
  ]).map((spec) => (spec.name === 'made-cage-chuck' ? spec : Object.freeze({ ...spec, place: cageTurned(spec.place) })))
    .map((spec) => ({ ...spec, part: CAGE_TURN })).map(finished('cage', LATHE_UP.get(CAGE_TURN))),
  ...latheStands('made-cage', CAGE_TURN, 'cage'),
  // (machining-20261216: and their heat, written with their surfaces)
  Object.freeze({ name: 'made-insert-beads', material: BEAD, vertices: beadVertices(INSERT_BEAD, INSERT_SEAMS.length), index: () => beadIndex(INSERT_BEAD, INSERT_SEAMS.length),
    positions: (pose, out, attributes) => insertBeadPositions(pose.channels?.weld || 0, out, attributes?.tourHeat?.array), changed: (pose) => `${Math.min(1 + INSERT_SEAMS.length, pose.channels?.weld || 0)}`, place: beadPlace('weld', INSERT_SEAMS.length) }),
  Object.freeze({ name: 'made-mount-beads', material: BEAD, vertices: beadVertices(MOUNT_BEAD, MOUNT_SEAMS.length), index: () => beadIndex(MOUNT_BEAD, MOUNT_SEAMS.length),
    positions: (pose, out, attributes) => mountBeadPositions(pose.channels?.mount || 0, out, attributes?.tourHeat?.array), changed: (pose) => `${Math.min(1 + MOUNT_SEAMS.length, pose.channels?.mount || 0)}`, place: beadPlace('mount', MOUNT_SEAMS.length) }),
  Object.freeze({ name: 'made-torch', material: TORCH, build: torchGeometry, place: (c) => ((c.weld || 0) > 0 ? torchPlace('weld')(c) : torchPlace('mount')(c)) }),
  // (machining-20261216) the arc's core and glow, the pool, the filler rod, the heat tint and the arc's light (above)
  Object.freeze({ name: 'made-arc', material: ARC, shadow: false, build: arcCoreGeometry, place: arcCorePlace }),
  Object.freeze({ name: 'made-arc-glow', material: ARC_GLOW, shadow: false, renderOrder: 6, build: () => sphereGeometry({ rings: 12, segments: 24 }), place: arcGlowPlace }),
  Object.freeze({ name: 'made-weld-pool', material: POOL, shadow: false, renderOrder: 7, build: () => sphereGeometry({ rings: 10, segments: 20, scale: POOL_SIZE, heat: ([x, y]) => 0.78 - 0.12 * (x * x + y * y) }), place: poolPlace }),
  Object.freeze({ name: 'made-filler-rod', material: ROD_MATERIAL, shadow: false, vertices: ROD_VERTICES, index: rodIndex, positions: rodPositions,
    changed: (pose) => `${pose.channels?.weld || 0},${pose.channels?.mount || 0}`, place: rodPlace }),
  Object.freeze({ name: 'made-insert-tint', material: TINT, shadow: false, renderOrder: 4, build: () => ribbonGeometry(INSERT_TINT, 4), paint: tintPaint(INSERT_TINT, 'weld', INSERT_SEAMS), changed: tintKey('weld', INSERT_SEAMS), place: tintPlace('weld', INSERT_SEAMS) }),
  Object.freeze({ name: 'made-mount-tint', material: TINT, shadow: false, renderOrder: 4, build: () => ribbonGeometry(MOUNT_TINT, 4), paint: tintPaint(MOUNT_TINT, 'mount', MOUNT_SEAMS), changed: tintKey('mount', MOUNT_SEAMS), place: tintPlace('mount', MOUNT_SEAMS) }),
  Object.freeze({ name: 'made-insert-light', material: LIGHT, shadow: false, renderOrder: 5, build: () => ribbonGeometry(INSERT_LIGHT, 3), paint: lightPaint(INSERT_LIGHT, 'weld'), changed: lightKey('weld'), place: lightPlace('weld') }),
  Object.freeze({ name: 'made-mount-light', material: LIGHT, shadow: false, renderOrder: 5, build: () => ribbonGeometry(MOUNT_LIGHT, 3), paint: lightPaint(MOUNT_LIGHT, 'mount'), changed: lightKey('mount'), place: lightPlace('mount') }),
  // (machining-20261216) the chips, many copies of one small curl placed by the pose (CHIPS below)
  Object.freeze({ name: 'made-chips', material: CHIP_MATERIAL, shadow: false, build: chipGeometry, instances: CHIP_MAX,
    instancesAt: (pose, out) => chipsAt(pose, out), changed: chipSignature, place: (c) => ({ visible: Boolean((c.lathe || 0) > 1 || (c.mill || 0) > 1 || (c.cage || 0) > 1) }) }),
]);
// ---- the fatigue beat's two cross screws (2026-12-15; Design chapter, after the von Mises stress) ----
// Not in the CAD. Each drawn on its field's fitted axis (FATIGUE_SCREWS), along local +Z from its head to its nut:
// a socket head (7 mm across, 4 mm high, a 3 mm hex socket), the shank (drawn 3.8 mm across, just inside the field's
// 4.0 mm surface, which colours it between the flats), and a nylon-insert lock nut (7 mm across flats, 5 mm high)
// on the far flat, the screw's end 5 mm past it (an M4 x 30). Head and nut sizes, the length, the finish (black
// oxide screws, zinc nuts, white nylon) and which side the heads are on are schematic (not recorded); the heads are on
// the camera's side of the fatigue beat. Shown only by the fatigue channel (0 everywhere else).
const SCREW_COLOURS = Object.freeze({ screw: '#34383c', socket: '#1d2023', nut: '#a9aeb3', nylon: '#e9e5dc' });
function crossScrewGeometry() {
  const m = meshBuilder(), colour = [], paint = painter(m, colour);
  const hex = (radius, phase = 0) => Array.from({ length: 6 }, (unused, k) => { const a = phase + k * Math.PI / 3; return [radius * Math.cos(a), radius * Math.sin(a)]; });
  addCylinder(m, 3.5, -14.05, -10.05, { segments: 40 }); paint(SCREW_COLOURS.screw);
  addPrism(m, hex(1.5 / Math.cos(Math.PI / 6)), -14.11, -12.0); paint(SCREW_COLOURS.socket);
  addCylinder(m, 1.9, -10.05, 19.95, { segments: 32 }); paint(SCREW_COLOURS.screw);
  addPrism(m, hex(3.5 / Math.cos(Math.PI / 6), Math.PI / 6), 10.0, 13.2); paint(SCREW_COLOURS.nut);
  addCylinder(m, 3.45, 13.2, 15.0, { segments: 40 }); paint(SCREW_COLOURS.nut);
  addCylinder(m, 2.9, 14.98, 15.05, { segments: 40 }); paint(SCREW_COLOURS.nylon);
  return { ...m.done(), color: new Float32Array(colour) };
}
const SCREW_MATERIAL = Object.freeze({ color: '#ffffff', roughness: 0.45, metalness: 0.3, vertexColors: true });
// The shaft's axis, a roll hint for each screw's frame (it is square to both screws).
const SCREW_ROLL = [0, 0.390731, 0.920505];
export const FATIGUE_PROCEDURAL = Object.freeze(FATIGUE_SCREWS.map((screw) => Object.freeze({
  name: screw.name, group: 'lower_shaft_and_yoke', material: SCREW_MATERIAL, build: crossScrewGeometry,
  place: (c) => { const v = c.fatigue || 0; return v > 0 ? { visible: true, opacity: smoothM(v), position: screw.centre, quaternion: basisZ(screw.axis, SCREW_ROLL) } : { visible: false }; },
})));
// The fatigue beat's view and its field's sweep. The two screws cross the shaft at right angles to each other, 6 mm
// apart along it: seen along the bisector of their head directions (each screw at 45 degrees to the view, both heads
// toward the camera) with the shaft upright, they draw as two level bars one above the other, each with its head at
// one end and its nut at the other. The field sweeps on across the screen (along w, square to the view and to the
// shaft), so both screws colour together, the one from its head and the other from its nut: neither comes first.
const FATIGUE_MID = vLerp(FATIGUE_SCREWS[0].centre, FATIGUE_SCREWS[1].centre, 0.5);
const FATIGUE_BISECTOR = vNorm(vScale(vAdd(FATIGUE_SCREWS[0].axis, FATIGUE_SCREWS[1].axis), -1));
const FATIGUE_ACROSS = vNorm(vSub(FATIGUE_SCREWS[0].axis, FATIGUE_SCREWS[1].axis));
export const FATIGUE_VIEW = Object.freeze({
  dir: FATIGUE_BISECTOR, up: SCREW_ROLL,
  // Framed on both screws end to end (head to the screw's end past its nut) and the shaft from its pinion end to
  // 40 mm above the upper screw (navigator-20261215: past the shaft's step to 19.05 mm, so the shaft runs on off the
  // stage; at 22 mm the stage's edge cut it at the step, as if it ended there flat).
  points: Object.freeze([
    ...FATIGUE_SCREWS.flatMap((screw) => [-14.05, 19.95].flatMap((t) => [-4, 4].map((r) => vAdd(vAdd(screw.centre, vScale(screw.axis, t * MM)), vScale(SCREW_ROLL, r * MM))))),
    FEA_ANCHORS.rackEndCentre, vAdd(FATIGUE_SCREWS[0].centre, vScale(SCREW_ROLL, 40 * MM)),
  ]),
});
const FATIGUE_SWEEP = Object.freeze({ from: vAdd(FATIGUE_MID, vScale(FATIGUE_ACROSS, -9 * MM)), to: vAdd(FATIGUE_MID, vScale(FATIGUE_ACROSS, 9 * MM)), axis: FATIGUE_ACROSS });
// A chapter part's pose: its place from the channels, carried with its rig group (the mill's caps turn with the shaft).
function madeTransform(state, pose, part) {
  // (machining-20261216: and the pose, for what turns with the tour's time: the mill's spindle)
  const placed = part.spec.place ? part.spec.place(pose.channels || {}, pose) : { visible: false };
  let position = placed.position || [0, 0, 0], quaternion = placed.quaternion || [0, 0, 0, 1];
  const index = groupAxis(part.group);
  if (pose.wheel !== 0 && index >= 0) {
    const axis = state.axes[index], rotation = pose.rotations[index];
    position = rotateByQuaternion(position.map((value, c) => value - axis.point[c]), rotation).map((value, c) => value + axis.point[c]);
    quaternion = multiplyQuaternions(rotation, quaternion);
  }
  return { position, quaternion, visible: Boolean(placed.visible), opacity: placed.opacity ?? 1, ...(placed.fade ? { fade: placed.fade } : {}), ...(placed.scale ? { scale: placed.scale } : {}) };
}
// The chapter's pose key: '' at rest (the Design chapter's poses are the 2026-12-05 ones; its fatigue beat's screws
// are the one exception, 2026-12-15).
const madeKey = (channels = {}) => (CHANNELS.some((name) => channels[name]) ? CHANNELS.map((name) => +(channels[name] || 0).toFixed(5)).join(',') : '');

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
  // The Fabrication chapter's channels (2026-12-15): 0 everywhere in the Design chapter, so its poses
  // are the 2026-12-05 ones; those beats keep their wheel-angle framing (wheelFraming), a making beat lists
  // the times it is framed at (camera.at).
  channels: CHANNELS,
  wheelFraming: true,
  // (and the fatigue beat's cross screws, 2026-12-15)
  procedural: [...MADE_PROCEDURAL, ...FATIGUE_PROCEDURAL],
  // machining-20261216: and the tour's time, whether it is held still, and the channels at any time (the chips).
  pose(state, { wheel, channels, t = 0, still = false, channelsAt = null }) {
    const pose = rigPose(state.axes, state.bend0, wheel * Math.PI / 180);
    if (channels) {
      Object.assign(pose, { channels, key: madeKey(channels), t, still, channelsAt });
      // machining-20261216: the arc as a light (the renderer's arc light; null when the torch is not welding), and a key
      // that changes with the tour's time while something moves with it alone (the mill's spindle, chips in flight,
      // the arc's slight unsteadiness), so those frames are drawn
      pose.arc = arcOf(channels, still ? 0 : t);
      const mill = channels.mill || 0;
      pose.motionKey = !still && t > 0 && ((mill > 1 && mill < MILL_DONE + 0.6) || chipsShown(pose) || pose.arc) ? t.toFixed(4) : '';
    }
    return pose;
  },
  // machining-20261216: compile the chapter's materials (and their faded copies) when the model is first shown, so no
  // beat's start waits on a shader
  precompile: true,
  // machining-20261216, round 3: the matte steel (STEEL_LOOKS), in both chapters, in place of the earlier highlight
  looks: STEEL_LOOKS,
  transform(state, pose, part) {
    if (part.spec) return madeTransform(state, pose, part);
    if (part.group === 'fixed_frame') return null;
    if (pose.wheel === 0) return { position: part.position, quaternion: part.quaternion };
    if (part.group === RACK_GROUP) return { position: [part.position[0] + pose.rack, part.position[1], part.position[2]], quaternion: part.quaternion };
    const index = groupAxis(part.group), axis = state.axes[index], rotation = pose.rotations[index];
    const shifted = part.position.map((value, c) => value - axis.point[c]);
    return { position: rotateByQuaternion(shifted, rotation).map((value, c) => value + axis.point[c]), quaternion: multiplyQuaternions(rotation, part.quaternion) };
  },
  // A chapter part built about its own origin (a tool, a chuck) carries its points by its place.
  carry(state, pose, group, point, name) {
    const spec = name && MADE_BY_NAME.get(name);
    if (spec?.build) {
      const placed = spec.place(pose.channels || {}, pose);
      if (!placed.visible) return point;
      return vAdd(rotateByQuaternion(point, placed.quaternion || [0, 0, 0, 1]), placed.position || [0, 0, 0]);
    }
    return carryPoint(state.axes, pose, group, point);
  },
});
const MADE_BY_NAME = new Map([...MADE_PROCEDURAL, ...FATIGUE_PROCEDURAL].map((spec) => [spec.name, spec]));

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
// A legend string of the fatigue beat (checked against FATIGUE_RESULT, not the page's data files).
const fatigue = (value, key) => ({ text: value, source: `fatigue:${key}` });
// A line of the page's "Fatigue estimate" supplement (caseStudySupplements.steering.sections[5]).
const estimate = (value, k) => text(value, `caseStudySupplements.steering.sections[5].items[${k}].value`);
// A line of the page's "Fabrication" supplement (caseStudySupplements.steering.sections[4]; titled "How it was made" until the navigator release).
const made = (k, field) => text(MADE_TEXT[k][field], `caseStudySupplements.steering.sections[4].items[${k}].${field}`);
export const MADE_TEXT = Object.freeze([
  Object.freeze({ label: 'Lower steering shaft, turned', value: 'Turned to its 22 mm and 19.05 mm diameters and bored at both ends.' }),
  Object.freeze({ label: 'Lower steering shaft, milled', value: 'Four flats and two 4.05 mm cross holes, machined on the mill.' }),
  Object.freeze({ label: 'Upper bearing cage, turned', value: 'Turned from 3 in rod, with both bearing seats bored to 1.625 in.' }),
  Object.freeze({ label: 'Splined inserts, TIG-welded', value: 'Welded into both ends of the shaft between the U-joints.' }),
  Object.freeze({ label: 'Rack mounts, TIG-welded', value: 'Cut from 3/16 in plate, then TIG-welded.' }),
]);
// The insert leader's end on the second (last-laid) bead, at the lower end of the shaft between the U-joints: round its
// front on the caption's side
// (from this camera the bead is the first surface hit at every 5 degrees round it, both pages, 320 to 1440 px).
const INSERT_LEADER_PHI = 195 * DEG;
// The shafts and splined inserts on stage in the insert beat: the shaft between the U-joints with its two welded inserts,
// and the lower shaft with its insert as context (not shown welded). The upper shaft's insert, 9, is not shown.
const WELDED_INSERTS = ['mat_steel_part_12', 'mat_steel_part_7', 'mat_steel_part_10', 'mat_steel_part_11', 'mat_steel_part_8'];
const CONTEXT_ALL_BUT_SHAFT = [{ group: 'all', except: [FEA_RESULT.part, ...HOUSINGS] }];
// fix2/c (the owner reported grey patches over the FEA field): the parts that stand in front of the
// analysed shaft in the FEA view (found by casting rays through the shaft at every stage width; the magnet mount
// and the magnet round the shaft among them) leave the stage while the field is shown, so nothing grey lies
// over it; the study analysed the shaft alone.
// They fade out as the camera lands in the displacement beat and come back as the field fades in the stress
// beat. Two of the three housings stay at full shade, as in every beat (the third, see below).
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
  // 2026-12-15 (T3): what the first list left floating once the upper yoke had gone: the lower joint's yoke (5) and
  // the middle shaft with its yokes and inserts (3, 4, 7, 10, 12) over the loaded end, and the support arm (19) with
  // its two screws (30, 35) beside the shaft; and the housing seen through the shaft's upper cross hole (20: the
  // grey dot in the hole).
  'mat_steel_part_5', 'mat_steel_part_3', 'mat_steel_part_4', 'mat_steel_part_7', 'mat_steel_part_10', 'mat_steel_part_12', 'mat_steel_part_19',
  'mat_steel_part_30', 'mat_steel_part_35',
  'mat_steel_part_20',
]);
// The housing behind the upper cross hole leaves with them (T3); the other two stay.
export const FEA_KEEPS = Object.freeze(HOUSINGS.filter((name) => !FEA_CLEAR.includes(name)));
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
  // The fatigue beat's field (2026-12-15): the two cross screws' static von Mises stress at 100 N·m, drawn on the
  // screws' FE surface (their shanks between the shaft's flats), in the shaft's frame (part); its sweep runs across
  // the screen (FATIGUE_SWEEP). The asset carries the stress only.
  screwField: Object.freeze({ url: FATIGUE_FIELD_URL, part: FEA_RESULT.part, fields: ['vonMises'], axial: FATIGUE_SWEEP, lift: 0 }),
  plots: Object.freeze({ ripple: Object.freeze({ RIPPLE, speedRatio, speedRatioAt, parula, thetas: RIPPLE_THETA_DEG, traceAt: rippleTraceAt }) }),
  title: 'Mk.8 steering system',
  // Where the model sits in its 3:2 cover (measured on assets/editorial/white-20261011/
  // steering-wide-1800.webp, pixels darker than 245): case-study.js scales the cover and the
  // arrival drawing by the same transform the live camera reproduces, so the hand-off is exact.
  footprint: Object.freeze({ x0: 0.300, x1: 0.699, y0: 0.160, y1: 0.839 }),
  // (2026-12-15, T7: leader.phone, where a beat has it, routes the narrow-stage leader round the model; chosen per
  // beat as the route with the least of its length over the model at 320, 390 and 768x1024, build/_tools/routes.cjs)
  beats: [
    {
      id: 'result', eyebrow: 'Result',
      title: text('Wheel 3.5 in closer to the driver', 'caseStudyData.steering.summary[1][1]'),
      line: text('Reduced bearing-cage mass by 0.9 kg relative to Mk.7.', 'caseStudyData.steering.chapters[0].paragraphs[0]'),
      // The plate's left lobe, between its holes: the leader comes in from the caption's side
      // without crossing the quick release or the upper yoke.
      leader: { phone: 'left', name: 'mat_printed_part_10', point: [-0.6349, 1.2425, 2.2325] },
      // (2026-12-15, T2: every caption on screen at least 4.3 s and 0.18 s a word: 0.25 s longer, its line from 1.55)
      duration: 6.2, travel: [0.6, 2.5], caption: [1.55, 5.85], hold: 3.95,
      // (2026-12-15, T6: the rack in the frame too; it ran off the stage's edge)
      camera: { dir: 'source', fit: ['wheel_and_upper_shaft', 'middle_shaft_and_yokes', 'lower_shaft_and_yoke', RACK_GROUP], margin: 1.12 },
      pose: [], lines: [],
    },
    {
      id: 'bends', eyebrow: 'Decisions',
      title: text('U-joint angles and phasing', 'caseStudyData.steering.chapters[1].title'),
      line: text('I set both bends to 27.5°, the smallest angle the physical constraints allowed.', 'caseStudyData.steering.chapters[1].paragraphs[0]'),
      leader: { phone: 'elbow-right', name: 'mat_steel_part_4', point: [0.0206, -0.4388, 1.4757] },
      duration: 5.9, travel: [0, 1.5], fade: [0, 1.0], caption: [1.0, 5.5], hold: 4.35,
      // Side elevation, closer on the two joints and their centre lines (nothing turns here).
      // (2026-12-15, T6: the wheel's plate in the frame too; its top ran off the stage)
      camera: { dir: [1, 0, 0], fit: ['middle_shaft_and_yokes', 'lower_shaft_and_yoke', 'mat_steel_part_6', 'mat_steel_part_9', 'mat_steel_part_13', 'mat_printed_part_10'], margin: 1.12, extra: 'bends' },
      pose: [],
      lines: [{ group: 'fixed_frame', except: HOUSINGS }],
      overlays: [
        // (machining-20261216: out with the angles; they were carried into the phasing beat, which the tour no longer has)
        { kind: 'centerlines', draw: [1.55, 2.45], out: [5.45, 5.75] },
        { kind: 'angle', at: 'joint1', label: text('27.5°', 'caseStudyData.steering.chapters[1].paragraphs[0]'), draw: [2.35, 3.1], out: [5.45, 5.75] },
        { kind: 'angle', at: 'joint2', label: text('27.5°', 'caseStudyData.steering.chapters[1].paragraphs[0]'), draw: [2.6, 3.35], out: [5.45, 5.75] },
        { kind: 'angle', at: 'apex', label: text('55°', 'caseStudyData.steering.chapters[1].paragraphs[0]'), draw: [3.25, 4.0], out: [5.45, 5.75] },
      ],
    },
    {
      // The ripple analysis: the model steps aside for the script's two plots; the wheel turns to
      // -45 and +45 degrees and the speed-ratio trace follows it, point for point. The words are
      // about the plots, so no leader runs to a part. (machining-20261216: it follows the bends beat;
      // the phasing beat that turned the wheel before it is gone, so its first turn is the tour's first.)
      id: 'ripple', eyebrow: 'Analysis',
      title: text('U-joint angle and yoke-phasing model', 'caseStudyData.steering.engineering.checks[1][1]'),
      // Under a narrow stage the caption box holds four lines at 320 px: the supplement's own label.
      phoneTitle: text('Misalignment sensitivity', 'caseStudySupplements.steering.sections[1].items[1].label'),
      line: text('The 3° misalignment / 3° phasing case reaches a 1.032 maximum speed ratio.', 'caseStudyData.steering.engineering.checks[1][2]'),
      evidence: text('Calculated', 'caseStudyData.steering.engineering.checks[1][3]'),
      leader: null,
      duration: 7.6, travel: [0, 1.2], fade: [0, 1.0], caption: [0.75, 7.0], hold: 5.8,
      // A three-quarter view (the removed goal beat's), where the wheel's turn reads (the side elevation shows the plate edge-on).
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
      leader: { phone: 'right', name: 'mat_steel_part_11', point: [0.07636, -0.69761, 1.06484] },
      duration: 6.15, travel: [0, 1.5], fade: [0, 1.0], caption: [1.0, 5.75], hold: 4.2,
      // (navigator-20261215: framed on the analysed shaft and its drafting only, not on the lower yoke and the two
      // housings it framed before; the yoke leaves in this beat, so the shaft sat low and small under an empty band)
      camera: { dir: [1, -0.25, 0.2], fit: ['mat_steel_part_11'], margin: 1.22, extra: 'fea' },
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
      leader: { phone: 'elbow-right', name: 'mat_steel_part_11', point: [0.08126, -0.93205, 0.44605] },
      // (T2: 0.3 s longer, its caption to 5.4 and the fade out after it, from 5.75 s)
      duration: 6.05, travel: null, caption: [0.35, 5.4], hold: 3.3,
      camera: { same: true },
      pose: [],
      lines: CONTEXT_ALL_BUT_SHAFT,
      // (2026-12-15: the cleared parts stay off the stage into the fatigue beat, which brings everything back at its end)
      field: { part: FEA_RESULT.part, stress: [0.25, 1.15], out: [5.6, 5.95], clear: { parts: FEA_CLEAR } },
      overlays: [
        { kind: 'torque', label: fea('100 N·m', 'torque'), draw: null, out: [5.6, 5.95] },
        { kind: 'fixture', label: fea('Fixed', 'fixture'), draw: null, out: [5.6, 5.95] },
        { kind: 'legend', label: fea('Von Mises stress (MPa)', 'stressLegend'), ticks: [fea('0', 'legendMin'), fea('272', 'stressLegendMax')], draw: [0.3, 0.85], out: [5.6, 5.95] },
      ],
    },
    {
      // The fatigue estimate (2026-12-15): closer in on the pinion end, everything else off the stage and the shaft
      // see-through, the two cross screws in their holes, coloured by their static von Mises stress at 100 N·m (the
      // amplitude of the reversed load; a display, its legend clipped at 1,100 MPa). The words give the load case and
      // the estimated lives from the page's Fatigue estimate section. No leader: a line to one screw would rank them.
      id: 'fatigue', eyebrow: 'Fatigue',
      title: estimate('±100 N·m, fully reversed once per corner', 0),
      phoneTitle: estimate('±100 N·m, fully reversed', 0),
      line: estimate('About 5 endurance events for the two M4 class 12.9 cross screws, from fastener fatigue data; infinite life predicted in the plain shaft section.', 1),
      // Under a narrow stage the caption box holds three lines of words: the screws' estimate (the shaft's is on wide stages).
      phoneLine: estimate('About 5 endurance events for the two M4 class 12.9 cross screws', 1),
      evidence: estimate('Estimate', 4),
      leader: null,
      duration: 10.2, travel: [0, 1.6], fade: [0, 1.0], caption: [1.2, 8.6], hold: 6.0,
      // Narrow stages: the upright shaft runs off the stage's top, so the legend takes a band at its foot ('bottom'),
      // under the shaft's pinion end, and stands clear of the model.
      camera: { dir: FATIGUE_VIEW.dir, up: FATIGUE_VIEW.up, fit: [], points: FATIGUE_VIEW.points, margin: 1.12, legendBand: 'bottom' },
      pose: [],
      lines: [{ group: 'all', except: [FEA_RESULT.part, ...HOUSINGS, ...FATIGUE_SCREWS.map((screw) => screw.name)] }],
      // Everything but the shaft leaves; the shaft turns see-through (0.3) as the screws come in; all back at the end,
      // once the screws have gone (the drawn screws would pass through the pinion's hollow shank inside the shaft,
      // part 20, whose holes are 3.175 mm: it and the rest come back only after them; clearance-motion.cjs --fatigue).
      clear: [{ parts: FEA_CLEAR, in: [9.4, 9.9] }, { except: [FEA_RESULT.part], out: [0.1, 0.9], in: [9.4, 9.9] },
        { parts: [FEA_RESULT.part], out: [0.6, 1.4], floor: 0.3, in: [9.2, 9.7] }],
      channels: { fatigue: [[1.0, 0], [1.8, 1], [9.0, 1], [9.4, 0]] },
      screwField: { sweep: [1.9, 3.0], out: [8.7, 9.0] },
      overlays: [
        { kind: 'legend', key: 'fatigue', label: fatigue('Von Mises stress (MPa)', 'legend'), ticks: [fatigue('0', 'legendMin'), fatigue('1,100+', 'legendMax')], draw: [2.7, 3.3], out: [8.4, 8.8] },
      ],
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
      leader: { phone: 'elbow-right', name: 'mat_steel_part_12', point: [0.020633, -0.137973, 1.72755] },
      duration: 5.85, travel: [0, 1.8], fade: [0, 1.0], caption: [1.15, 5.45], hold: 3.75,
      camera: { home: true },
      pose: [], lines: [],
    },
    // ---- Fabrication (2026-12-15; named How it was made until the navigator release) ----
    // The owner asked for the making of the steering: the lower shaft on the lathe and the mill, the upper bearing
    // cage on the lathe, the TIG welds of the splined inserts and of the rack mount. Each beat shows the part where
    // it sits in the model with the rest of the model cleared away; the stock, tools, chucks and beads are
    // schematic (MADE_PROCEDURAL above; tools/model-tour/README.md); the cut-to shape is the published part's.
    {
      id: 'made-lathe-shaft', eyebrow: 'Lathe',
      title: made(0, 'label'), line: made(0, 'value'),
      // No leader: the bar is the only thing on the stage, and a line to it would cross the chuck.
      leader: null,
      // Held while the tool turns the 19.05 mm section (machining-20261216: with the live centre in the bar's far end).
      // Seen square to the axis, from above the lathe and a little in front of it (machining-20261216: from the tool's
      // side, so the bed is below the bar and chips fall down the screen; it was as far behind, [0.951, -0.307, 0.043]).
      // (machining-20261216: 12.6 s, was 11.2: the centre drill, the live centre fed in and withdrawn, the tailstock
      // slid back)
      duration: 12.6, travel: [0, 1.6], caption: [1.4, 12.15], hold: 5.1,
      camera: { dir: [0.951, 0.2442, -0.191], up: [0, -0.9205, 0.3907], fit: ['made-shaft-stock'], at: [1.7, 9.1], margin: 1.1,
        // (machining-20261216: and the live centre's nose and housing, out to s 168, so the support is on the stage)
        // (round 3: and SHAFT_LATHE_FRAME, in place of the chucks, so the larger chuck does not shrink the work)
        points: [MADE_FRAMES.shaft.point(168, 12, 0), MADE_FRAMES.shaft.point(168, 12, Math.PI), ...SHAFT_LATHE_FRAME] },
      pose: [], lines: [],
      // Everything else leaves; the shaft gives way to its bar as the bar comes in.
      clear: [{ except: ['mat_steel_part_11'], out: [0, 0.8] }, { parts: ['mat_steel_part_11'], out: [0.9, 1.5] }],
      // The bar comes in; eight operations (a chuck change among them); the tools and the second chuck leave.
      // (machining-20261216: the centre drill 2.55-3.3 s; the live centre in as the first outside pass's tool comes in,
      // 3.3-3.75 s, that pass to 4.65 s; the second pass to 5.4 s, the tool back and the centre out to 5.75 s, the
      // tailstock back to 6.1 s; then the drill.)
      channels: { lathe: [[0.9, 0], [1.5, 1], [2.55, 2], [3.3, 3], [3.75, 3.2], [4.65, 4], [5.4, 4.8], [5.75, 4.9], [6.1, 5], [7.15, 6], [7.95, 7], [9.0, 8], [10.05, 9], [10.8, 10], [12.6, 10], [12.6, 0]],
      },
    },
    {
      id: 'made-mill-shaft', eyebrow: 'Mill',
      title: made(1, 'label'), line: made(1, 'value'),
      // Beside the first cross hole, on the flat that faces the cutter at the end.
      leader: { phone: 'left', name: 'mat_steel_part_11', point: MADE_FRAMES.shaft.point(6.5, 9.99, MILL_UP_ANGLE) },
      duration: 11.0, travel: [0, 1.0], caption: [0.8, 10.55], hold: 9.95,
      camera: { dir: [0.798, -0.408, 0.444], up: [0, -0.916, 0.389], fit: ['mat_steel_part_11', 'made-mill-cutter'], at: [1.6, 3.2], margin: 1.12,
        // the pinion end, where the flats and holes are, framed close (the rest of the shaft runs off the stage)
        points: [MADE_FRAMES.shaft.point(-4, 16, MILL_UP_ANGLE), MADE_FRAMES.shaft.point(40, 16, MILL_UP_ANGLE), MADE_FRAMES.shaft.point(-4, 14, 5.5 * DEG), MADE_FRAMES.shaft.point(40, 14, 5.5 * DEG)] },
      // The shaft turns a quarter at a time between cuts (each flat faces the cutter), then once more for the second hole.
      pose: [[0, 0], [2.3, 0], [2.8, 90], [4.0, 90], [4.5, 180], [5.7, 180], [6.2, 270], [8.4, 270], [8.9, 360], [11.0, 360], [11.0, 0]],
      lines: [],
      clear: [{ except: ['mat_steel_part_11'], out: [-1, 0] }],
      // (machining-20261216: one more unit after the dwell, 7 to 8: the V-blocks, their clamps and the table leave)
      channels: { mill: [[0, 1], [1.1, 1], [2.3, 2], [2.8, 2], [4.0, 3], [4.5, 3], [5.7, 4], [6.2, 4], [7.4, 5], [8.4, 6], [8.9, 6], [9.9, 7], [10.2, 7], [10.9, 8], [11.0, 8], [11.0, 0]],
      },
    },
    {
      id: 'made-lathe-cage', eyebrow: 'Lathe',
      title: made(2, 'label'), line: made(2, 'value'),
      leader: null,
      // Held while the boring bar opens the first bearing seat; seen into the bore, from a little above (level, the
      // faces mirror the room's wall lights; from higher, its floor).
      duration: 11.4, travel: [0, 1.6], caption: [1.4, 10.95], hold: 4.9,
      camera: { dir: [0.78, 0.62, 0.26], up: [0, -0.208, 0.978], fit: ['made-cage-stock', 'made-cage-chuck', 'made-cage-chuck-2'], at: [1.7, 9.2], margin: 1.1 },
      pose: [], lines: [],
      // The cage comes back as itself once the chucks have gone (the turned bar is its shape).
      clear: [{ except: ['mat_steel_part_11', 'mat_steel_part_15'], out: [-1, 0] }, { parts: ['mat_steel_part_11'], out: [0, 0.7] },
        { parts: ['mat_steel_part_15'], out: [-1, 0], in: [10.399, 10.4] }],
      // (the fifth unit is the turn round, the last the turn back)
      channels: { cage: [[0.8, 0], [1.5, 1], [2.45, 2], [3.4, 3], [4.35, 4], [5.3, 5], [6.3, 6], [7.15, 7], [8.0, 8], [8.85, 9], [9.95, 10], [10.4, 10], [10.4, 0]],
      },
    },
    {
      id: 'made-weld-inserts', eyebrow: 'TIG',
      title: made(3, 'label'), line: made(3, 'value'),
      // The last bead (the lower end of the shaft between the U-joints), on its crest at the side toward the caption,
      // once the torch has gone.
      leader: { phone: 'left', name: 'made-insert-beads', point: insertCrown(1, INSERT_LEADER_PHI) },
      // (drawn once that bead is laid and the torch has backed off)
      leaderAt: 7.85,
      duration: 10.2, travel: [0, 1.4], caption: [1.2, 9.75], hold: 9.1,
      camera: { dir: [0.92, -0.2, 0.33], fit: ['mat_steel_part_12', 'mat_steel_part_7', 'mat_steel_part_10', 'mat_steel_part_8'], at: [6.9], margin: 1.12 },
      pose: [], lines: [],
      clear: [{ except: ['mat_steel_part_15', ...WELDED_INSERTS], out: [-1, 0] }, { parts: ['mat_steel_part_15'], out: [0, 0.6] },
        { parts: WELDED_INSERTS, out: [-1, 0], in: [0.4, 1.2] }],
      // (two seams, 3.15 s each; the torch has gone by 7.8 s, as before)
      channels: { weld: [[1.3, 0], [1.5, 1], [4.65, 2], [7.8, 3], [10.2, 3]] },
    },
    {
      id: 'made-weld-mount', eyebrow: 'TIG',
      title: made(4, 'label'), line: made(4, 'value'),
      // The bead nearer the caption, half way along.
      leader: { phone: 'left', name: 'made-mount-beads', point: mountCrown(1, 0.5) },
      // (drawn once that bead is laid)
      leaderAt: 5.45,
      duration: 10.0, travel: [0, 1.4], caption: [1.2, 7.9], hold: 6.2,
      camera: { dir: [0.35, 0, -0.94], up: [1, 0, 0], fit: ['mat_steel_part_16'], at: [6.2], margin: 1.15 },
      // Then back to the assembled model, as the tour began.
      returnHome: [8.1, 9.8],
      pose: [], lines: [],
      clear: [{ except: ['mat_steel_part_16', ...WELDED_INSERTS], out: [-1, 0], in: [8.2, 9.2] }, { parts: WELDED_INSERTS, out: [0, 0.7], in: [8.2, 9.2] },
        { parts: ['mat_steel_part_16'], out: [-1, 0], in: [0.3, 1.0] }],
      channels: { weld: [[0, 3], [0.7, 4], [0.7, 0]], mount: [[1.3, 0], [1.5, 1], [3.5, 2], [5.5, 3], [7.6, 3], [8.4, 4], [10.0, 4], [10.0, 0]] },
    },
  ],
  // Two chapters on one stage: the design story, then how the parts were made.
  chapters: Object.freeze([Object.freeze({ id: 'design', label: 'Design', from: 0 }), Object.freeze({ id: 'made', label: 'Fabrication', from: 8 })]),
});


// The module's tour, as the engine loads it (TOUR_MODULES).
export const TOUR = STEERING_TOUR;
