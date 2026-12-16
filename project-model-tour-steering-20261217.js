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
import { clamp01, wheelAt, beatIndexAt } from './project-model-tour-20261217.js';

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
// Schematic tools, each built about its tip (the point that cuts or welds) and placed by the pose.
// A turning tool: its shank runs out radially (local +Y) and back from the tip (local +X); its tip leads (local -X).
// Its cutting end is drawn as a dark insert (the first 8 mm; schematic, the tooling is not recorded), the rest as
// the shank; coloured per vertex.
// (navigator-20261215: the insert near-black and the holder a lighter grey, so the cutting edge reads apart from its
// holder; they were #3d4248 on #7d858d)
const TOOL_COLOURS = Object.freeze({ shank: '#9aa1a8', insert: '#25282c' });
function painter(m, colour) {
  return (hex) => { const c = [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2); while (colour.length < m.count() * 3) colour.push(...c); };
}
function turningToolGeometry() {
  const m = meshBuilder(), colour = [], paint = painter(m, colour);
  addPrism(m, [[0, 0], [9, 2.5], [9, 8], [0, 8]], -4.5, 4.5); paint(TOOL_COLOURS.insert);
  addPrism(m, [[0, 8], [9, 8], [9, 46], [0, 46]], -4.5, 4.5); paint(TOOL_COLOURS.shank);
  return { ...m.done(), color: new Float32Array(colour) };
}
// A fluted cutter along local +Z from its tip (schematic): `flutes` helical flutes (30° helix) cut `depth` mm into the
// radius over fluteLength, running out into a plain shank; a 118° point (a twist drill) or a flat face (an end mill).
// The flutes only take material away, so the tool never reaches past the plain cylinder of its radius.
function flutedToolGeometry(radius, length, { flutes, fluteLength, depth, point }) {
  const m = meshBuilder(), segments = Math.max(48, flutes * 16);
  const lead = 2 * Math.PI * radius / Math.tan(30 * DEG), tip = point ? radius / Math.tan(59 * DEG) : 0, runout = Math.min(2.5, radius * 0.6);
  const zs = [], step = Math.min(1, (fluteLength - tip) / 24);
  for (let z = tip; z < fluteLength - 1e-6; z += step) zs.push(z);
  zs.push(fluteLength, fluteLength + runout, length);
  const rings = zs.map((z) => {
    const fade = z <= fluteLength ? 1 : Math.max(0, 1 - (z - fluteLength) / runout), twist = 2 * Math.PI * z / lead;
    return Array.from({ length: segments }, (unused, k) => {
      const a = 2 * Math.PI * k / segments, u = ((((a + twist) * flutes) / (2 * Math.PI)) % 1 + 1) % 1;
      const r = radius - depth * fade * Math.sin(Math.PI * Math.max(0, (u - 0.28) / 0.72)) ** 0.7;
      return [r * Math.cos(a), r * Math.sin(a), z];
    });
  });
  const ids = rings.map((ring) => ring.map(m.vertex));
  for (let i = 0; i + 1 < ids.length; i++) for (let k = 0; k < segments; k++) {
    const n = (k + 1) % segments; m.tri(ids[i][k], ids[i][n], ids[i + 1][n]); m.tri(ids[i][k], ids[i + 1][n], ids[i + 1][k]);
  }
  // the point or the face, and the shank's end, on vertices of their own (sharp edges)
  const first = rings[0].map(m.vertex), last = rings[rings.length - 1].map(m.vertex);
  for (let k = 0; k < segments; k++) {
    const n = (k + 1) % segments;
    m.tri(m.vertex([0, 0, 0]), first[n], first[k]);
    m.tri(m.vertex([0, 0, length]), last[k], last[n]);
  }
  return m.done();
}
// A twist drill along local +Z from its point.
function drillGeometry(radius, length) {
  return flutedToolGeometry(radius, length, { flutes: 2, fluteLength: length * 0.65, depth: radius * 0.42, point: true });
}
function boringBarGeometry(radius, length) {
  const m = meshBuilder(), colour = [], paint = painter(m, colour);
  // the bar sits inside the bore, its cutting tip (the dark insert) on the bore's wall (local +Y)
  addCylinder(m, radius, 0, length, { segments: 36, y: -radius - 0.6 }); paint(TOOL_COLOURS.shank);
  addBox(m, [-1.6, -radius - 0.6, 0], [1.6, 0, 3.2]); paint(TOOL_COLOURS.insert);
  return { ...m.done(), color: new Float32Array(colour) };
}
// A four-flute end mill along local +Z from its cutting face.
function endMillGeometry(radius, length) {
  return flutedToolGeometry(radius, length, { flutes: 4, fluteLength: length * 0.48, depth: radius * 0.3, point: false });
}
// A three-jaw chuck: its body behind its face (local -Z), three jaws gripping at gripRadius over gripLength (local +Z).
function chuckGeometry(bodyRadius, bodyLength, gripRadius, gripLength) {
  const m = meshBuilder();
  addCylinder(m, bodyRadius, -bodyLength, 0, { segments: 56 });
  for (let k = 0; k < 3; k++) {
    const a = (90 + 120 * k) * DEG, radial = [Math.cos(a), Math.sin(a)], tangent = [-Math.sin(a), Math.cos(a)];
    const w = Math.max(4, gripRadius * 0.42), depth = Math.max(7, gripRadius * 0.55);
    const corners = [[gripRadius, -w / 2], [gripRadius + depth, -w / 2], [gripRadius + depth, w / 2], [gripRadius, w / 2]]
      .map(([r, t]) => [radial[0] * r + tangent[0] * t, radial[1] * r + tangent[1] * t]);
    addPrism(m, corners, 0, gripLength);
  }
  return m.done();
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
function arcGeometry() {
  const m = meshBuilder();
  const rings = 6, segments = 12, r = 0.9, ids = [];
  for (let i = 0; i <= rings; i++) for (let k = 0; k < segments; k++) { const a = Math.PI * i / rings, b = 2 * Math.PI * k / segments; ids.push(m.vertex([r * Math.sin(a) * Math.cos(b), r * Math.sin(a) * Math.sin(b), r * Math.cos(a)])); }
  for (let i = 0; i < rings; i++) for (let k = 0; k < segments; k++) { const n = (k + 1) % segments, a = i * segments; m.tri(ids[a + k], ids[a + segments + k], ids[a + segments + n]); m.tri(ids[a + k], ids[a + segments + n], ids[a + n]); }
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
function turnedPositions(part, cuts, out) {
  const profile = turnedProfile(part, cuts), frame = part.frame, count = profile.length;
  const cos = Array.from({ length: RING }, (unused, k) => Math.cos(2 * Math.PI * k / RING)), sin = cos.map((unused, k) => Math.sin(2 * Math.PI * k / RING));
  let o = 0;
  for (let j = 0; j < count; j++) {
    for (const [s, r] of [profile[j], profile[(j + 1) % count]]) {
      const base = vAdd(frame.o, vScale(frame.u, s * MM));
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
const SHAFT_TURN = Object.freeze({
  frame: MADE_FRAMES.shaft, s0: -14, s1: 133, R0: 12.7,
  ops: [
    { kind: 'face', from: 130.167, to: 133, tool: 'turnTop', at: 130.167 },
    { kind: 'od', from: 130.167, to: -2, knots: [[-2, 11], [130.167, 11]], tool: 'turnTop' },
    { kind: 'od', from: 130.167, to: 44.064, knots: [[44.064, 11], [45.539, 9.525], [130.167, 9.525]], tool: 'turnTop' },
    { kind: 'bore', from: 134, to: 91.28, knots: [[91.28, 6.413], [133, 6.413]], tool: 'drillTop' },
    { kind: 'swap' },
    { kind: 'face', from: -14, to: 0, tool: 'turnEnd', at: 0 },
    { kind: 'bore', from: -2, to: 24.131, knots: [[0, 9.207], [1.271, 7.937], [24.131, 7.937]], tool: 'drillEnd' },
  ],
});
const LATHE_OPS = SHAFT_TURN.ops.length; // 7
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
    const park = pt(op.from + sideSign * 30, r), start = pt(op.from, r);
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
function insertBeadPositions(v, out) {
  let o = 0;
  INSERT_SEAMS.forEach((seam, k) => {
    const section = seam.out < 0 ? reversed(INSERT_BEAD) : INSERT_BEAD;
    o = sweep(out, o, section, layAt(v, k), insertAt(seam), { ...INSERT_RIPPLE, buried: buriedOf(section, [INSERT_BEAD[0], INSERT_BEAD[INSERT_BEAD.length - 1]]) });
  });
  return out;
}
const mirrored = (seam) => { const f = mountFrame(seam); return vDot(f.t, vCross(f.gap, f.down)) < 0; };
function mountBeadPositions(v, out) {
  let o = 0;
  MOUNT_SEAMS.forEach((seam, k) => {
    const section = mirrored(seam) ? reversed(MOUNT_BEAD) : MOUNT_BEAD;
    o = sweep(out, o, section, layAt(v, k), mountAt(seam), { ...MOUNT_RIPPLE, buried: buriedOf(section, [MOUNT_BEAD[0]]) });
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
  const opacity = first <= 0 || last >= 1 ? 0 : Math.min(smoothM(first / 0.1), smoothM((1 - last) / 0.08));
  const arc = p > 0.15 && p < 0.9 ? Math.min(smoothM((p - 0.15) / 0.03), smoothM((0.9 - p) / 0.03)) : 0;
  return { position, quaternion: basisZ(direction, [0, 0, 1]), opacity, arc, tip };
}
const insertLean = (seam, x) => { const phi = seam.start - 2 * Math.PI * x; return vNorm(vAdd(vScale(seam.frame.u, seam.out), vScale(seam.frame.radial(phi), 1.1))); };
// Out of the corner, leaning back from the direction of travel (a push angle of about 23 degrees).
const mountLean = (seam) => { const f = mountFrame(seam); return vNorm(vAdd(vAdd(vScale(f.gap, 1), vScale(f.down, 1.15)), vScale(f.t, -0.65))); };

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
// Chucks as placed: on the part's axis, facing the bar.
function chuckPose(part, end) {
  const frame = part.frame;
  if (end === 'first') return { position: frame.point(part.s0 + 2), flip: false };
  const grip = part === SHAFT_TURN ? 126 : 26.5;
  return { position: frame.point(grip + 1.5), flip: true };
}
const CHUCK_TURNS = 0.35; // turns of the chuck per unit of its channel (schematic; the stock is round, so only the jaws show it)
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
const arcPlace = (c) => {
  for (const kind of ['weld', 'mount']) {
    const v = c[kind] || 0;
    if (!(v > 0)) continue;
    const at = kind === 'weld' ? torchAt(v, INSERT_SEAMS, insertAt, insertLean, INSERT_TIP) : torchAt(v, MOUNT_SEAMS, mountAt, mountLean, MOUNT_TIP);
    if (at.arc > 0.02) return { visible: true, opacity: at.arc, position: at.tip, quaternion: [0, 0, 0, 1] };
  }
  return { visible: false };
};
// The beads stay once laid, while their parts are shown, and fade with them (their channel's last unit).
const beadPlace = (kind, seams) => (c) => {
  const v = c[kind] || 0;
  if (!(v > 1)) return { visible: false };
  const fade = 1 - smoothM(v - (1 + seams));
  return fade > 0 ? { visible: true, opacity: fade } : { visible: false };
};
// Materials: the stock as the shaft's own steel; the tools quiet greys (no brand, no colour coding); the arc a
// warm near-white point, never a glow.
const STEEL = Object.freeze({ like: 'mat_steel_part_11' });
const TOOL = Object.freeze({ color: '#7d858d', roughness: 0.55, metalness: 0.1 });
// The turning tools and boring bars: the same, their colours (shank and insert) per vertex.
const TIPPED = Object.freeze({ color: '#ffffff', roughness: 0.55, metalness: 0.1, vertexColors: true });
// (navigator-20261215: a darker grey, so the chuck no longer reads as near-white beside the bar; it was #a3aab1)
const CHUCK = Object.freeze({ color: '#646b72', roughness: 0.7, metalness: 0.05 });
const TORCH = Object.freeze({ color: '#ffffff', roughness: 0.6, metalness: 0, vertexColors: true });
// The beads: a warm grey a little darker than the machined steel, satin (as-welded, no heat tint drawn).
const BEAD = Object.freeze({ color: '#8a857c', roughness: 0.5, metalness: 0.55 });
const ARC = Object.freeze({ color: '#fbf5ea', roughness: 1, metalness: 0 });
export const MADE_PARTS = Object.freeze({
  stock: ['made-shaft-stock', 'made-mill-stock', 'made-cage-stock'],
  tools: ['made-lathe-chuck', 'made-lathe-chuck-2', 'made-lathe-tool', 'made-lathe-tool-2', 'made-lathe-drill', 'made-lathe-drill-2',
    'made-cage-chuck', 'made-cage-chuck-2', 'made-cage-tool', 'made-cage-tool-2', 'made-cage-drill', 'made-cage-bar', 'made-cage-bar-2',
    'made-mill-cutter', 'made-mill-drill', 'made-torch'],
  beads: ['made-insert-beads', 'made-mount-beads', 'made-arc'],
});
const latheParts = (prefix, part, channel, phi, drills) => [
  Object.freeze({ name: `${prefix}-chuck`, material: CHUCK, build: () => chuckGeometry(part.R0 * 1.75, 22, part.R0, 9), place: withPose(chuckPlace(part, channel, 'first'), chuckPose(part, 'first'), part, channel) }),
  Object.freeze({ name: `${prefix}-chuck-2`, material: CHUCK, build: () => chuckGeometry(part.R0 * 1.75, 22, part === SHAFT_TURN ? 9.525 : 24.129, 9), place: withPose(chuckPlace(part, channel, 'second'), chuckPose(part, 'second'), part, channel) }),
  Object.freeze({ name: `${prefix}-tool`, material: TIPPED, build: turningToolGeometry, place: latheToolPlace(part, channel, 'turnTop', phi) }),
  Object.freeze({ name: `${prefix}-tool-2`, material: TIPPED, build: turningToolGeometry, place: latheToolPlace(part, channel, 'turnEnd', phi) }),
  ...drills,
];
export const MADE_PROCEDURAL = Object.freeze([
  Object.freeze({ name: 'made-shaft-stock', group: 'lower_shaft_and_yoke', material: STEEL, vertices: turnedPoints(SHAFT_TURN) * 2 * RING, index: () => turnedIndex(SHAFT_TURN),
    positions: (pose, out) => turnedPositions(SHAFT_TURN, cutsOf(SHAFT_TURN, pose.channels?.lathe || 0), out), changed: (pose) => `${pose.channels?.lathe || 0}`, place: stockPlace('lathe') }),
  ...latheParts('made-lathe', SHAFT_TURN, 'lathe', SHAFT_TOOL_PHI, [
    Object.freeze({ name: 'made-lathe-drill', material: TOOL, build: () => drillGeometry(6.3, 70), place: latheToolPlace(SHAFT_TURN, 'lathe', 'drillTop', SHAFT_TOOL_PHI) }),
    Object.freeze({ name: 'made-lathe-drill-2', material: TOOL, build: () => drillGeometry(7.8, 60), place: latheToolPlace(SHAFT_TURN, 'lathe', 'drillEnd', SHAFT_TOOL_PHI) }),
  ]),
  Object.freeze({ name: 'made-mill-stock', group: 'lower_shaft_and_yoke', material: STEEL, vertices: MILL_VERTICES, index: millIndex,
    positions: (pose, out) => millPositions(pose.channels?.mill || 0, out), changed: (pose) => `${pose.channels?.mill || 0}`, place: (c) => ({ visible: (c.mill || 0) > 0 && (c.mill || 0) < 1 + MILL_OPS }) }),
  Object.freeze({ name: 'made-mill-cutter', material: TOOL, build: () => endMillGeometry(CUTTER_RADIUS, 46), place: millToolPlace('cutter') }),
  Object.freeze({ name: 'made-mill-drill', material: TOOL, build: () => drillGeometry(HOLE_RADIUS - 0.05, 46), place: millToolPlace('drill') }),
  Object.freeze({ name: 'made-cage-stock', material: STEEL, vertices: turnedPoints(CAGE_TURN) * 2 * RING, index: () => turnedIndex(CAGE_TURN),
    positions: (pose, out) => turnedPositions(CAGE_TURN, cutsOf(CAGE_TURN, pose.channels?.cage || 0), out), changed: (pose) => `${pose.channels?.cage || 0}`, place: cageTurned(stockPlace('cage')) }),
  // (every cage part but the first chuck turns round with the cage)
  ...latheParts('made-cage', CAGE_TURN, 'cage', CAGE_TOOL_PHI, [
    Object.freeze({ name: 'made-cage-drill', material: TOOL, build: () => drillGeometry(12.2, 80), place: latheToolPlace(CAGE_TURN, 'cage', 'drill', CAGE_TOOL_PHI) }),
    Object.freeze({ name: 'made-cage-bar', material: TIPPED, build: () => boringBarGeometry(6, 60), place: latheToolPlace(CAGE_TURN, 'cage', 'barTop', CAGE_TOOL_PHI) }),
    Object.freeze({ name: 'made-cage-bar-2', material: TIPPED, build: () => boringBarGeometry(6, 60), place: latheToolPlace(CAGE_TURN, 'cage', 'barEnd', CAGE_TOOL_PHI) }),
  ]).map((spec) => (spec.name === 'made-cage-chuck' ? spec : Object.freeze({ ...spec, place: cageTurned(spec.place) }))),
  Object.freeze({ name: 'made-insert-beads', material: BEAD, vertices: beadVertices(INSERT_BEAD, INSERT_SEAMS.length), index: () => beadIndex(INSERT_BEAD, INSERT_SEAMS.length),
    positions: (pose, out) => insertBeadPositions(pose.channels?.weld || 0, out), changed: (pose) => `${Math.min(1 + INSERT_SEAMS.length, pose.channels?.weld || 0)}`, place: beadPlace('weld', INSERT_SEAMS.length) }),
  Object.freeze({ name: 'made-mount-beads', material: BEAD, vertices: beadVertices(MOUNT_BEAD, MOUNT_SEAMS.length), index: () => beadIndex(MOUNT_BEAD, MOUNT_SEAMS.length),
    positions: (pose, out) => mountBeadPositions(pose.channels?.mount || 0, out), changed: (pose) => `${Math.min(1 + MOUNT_SEAMS.length, pose.channels?.mount || 0)}`, place: beadPlace('mount', MOUNT_SEAMS.length) }),
  Object.freeze({ name: 'made-torch', material: TORCH, build: torchGeometry, place: (c) => ((c.weld || 0) > 0 ? torchPlace('weld')(c) : torchPlace('mount')(c)) }),
  Object.freeze({ name: 'made-arc', material: ARC, build: arcGeometry, place: arcPlace }),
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
  const placed = part.spec.place ? part.spec.place(pose.channels || {}) : { visible: false };
  let position = placed.position || [0, 0, 0], quaternion = placed.quaternion || [0, 0, 0, 1];
  const index = groupAxis(part.group);
  if (pose.wheel !== 0 && index >= 0) {
    const axis = state.axes[index], rotation = pose.rotations[index];
    position = rotateByQuaternion(position.map((value, c) => value - axis.point[c]), rotation).map((value, c) => value + axis.point[c]);
    quaternion = multiplyQuaternions(rotation, quaternion);
  }
  return { position, quaternion, visible: Boolean(placed.visible), opacity: placed.opacity ?? 1 };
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
  pose(state, { wheel, channels }) {
    const pose = rigPose(state.axes, state.bend0, wheel * Math.PI / 180);
    if (channels) Object.assign(pose, { channels, key: madeKey(channels) });
    return pose;
  },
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
      const placed = spec.place(pose.channels || {});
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
      id: 'goal', eyebrow: 'Goal',
      // The deck is the page's subtitle, just above: the goal says it in the record's words.
      title: text('Improve steering reach and reduce column mass', 'caseStudyData.steering.engineering.goal'),
      line: text('A precise, serviceable path from wheel to rack.', 'caseStudyData.steering.engineering.goal'),
      leader: { phone: 'elbow-right', name: 'mat_steel_part_12', point: [0.020633, -0.137973, 1.72755] },
      duration: 5.5, travel: [0, 1.5], fade: [0, 1.0], caption: [0.85, 5.15], hold: 3.4, // (T2: from 1.0)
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
      duration: 5.5, travel: [0, 1.5], fade: [0, 1.0], caption: [0.8, 5.15], hold: 3.45, // (T2: from 1.0)
      camera: { dir: [-0.7, -0.35, 0.62], fit: 'all', margin: 1.06 },
      pose: [],
      lines: [{ group: 'wheel_and_upper_shaft' }, { group: 'middle_shaft_and_yokes' }, { group: 'lower_shaft_and_yoke' }, { group: RACK_GROUP }],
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
      leader: { phone: 'elbow-right', name: 'mat_steel_part_5', point: [0.0206, -0.638, 1.1460] },
      duration: 6.35, travel: [0, 1.0], caption: [0.6, 6.0], hold: 2.35,
      // Back out to the whole column before it turns: no joint close-up while turning.
      camera: { dir: [1, 0, 0], fit: 'all', margin: 1.12 }, // (2026-12-15, T6: 1.06 left the wheel at the stage's edge)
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
      id: 'build', eyebrow: 'Build',
      title: text('Fabricated column and rack interfaces', 'caseStudyData.steering.chapters[2].title'),
      line: text('I fabricated every steering part, waterjet-cutting rack mounts, lathe-turning shafts, and TIG-welding the chassis integration.', 'caseStudyData.steering.chapters[2].paragraphs[0]'),
      phoneLine: text('I fabricated every steering part.', 'caseStudyData.steering.chapters[2].paragraphs[0]'),
      // A vertex on the mount's outer face (its middle is hidden behind the rack clamp in this view).
      leader: { name: 'mat_steel_part_17', point: [-1.1398, -1.3571, 0.1162] },
      duration: 5.5, travel: [0, 1.5], fade: [0, 1.0], caption: [0.85, 5.15], hold: 3.45, // (T2: from 1.0)
      // (navigator-20261215: framed on the whole column, the wheel too, which the stage's top edge cut before)
      camera: { dir: [0.62, -0.55, 0.56], fit: 'all', margin: 1.1 },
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
      // Held while the tool turns the 19.05 mm section. Seen square to the axis, a little from below: the profile
      // reads as a silhouette, and the faces that look up (they mirror the room's ceiling light) stay out of view.
      duration: 11.2, travel: [0, 1.6], caption: [1.4, 10.75], hold: 3.15,
      camera: { dir: [0.951, -0.307, 0.043], up: [0, -0.9205, 0.3907], fit: ['made-shaft-stock', 'made-lathe-chuck', 'made-lathe-chuck-2'], at: [1.7, 9.1], margin: 1.1 },
      pose: [], lines: [],
      // Everything else leaves; the shaft gives way to its bar as the bar comes in.
      clear: [{ except: ['mat_steel_part_11'], out: [0, 0.8] }, { parts: ['mat_steel_part_11'], out: [0.9, 1.5] }],
      // The bar comes in; seven operations (a chuck change among them); the tools and the second chuck leave.
      channels: { lathe: [[0.9, 0], [1.5, 1], [2.55, 2], [3.6, 3], [4.65, 4], [5.75, 5], [6.55, 6], [7.6, 7], [8.65, 8], [9.4, 9], [11.2, 9], [11.2, 0]] },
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
      channels: { mill: [[0, 1], [1.1, 1], [2.3, 2], [2.8, 2], [4.0, 3], [4.5, 3], [5.7, 4], [6.2, 4], [7.4, 5], [8.4, 6], [8.9, 6], [9.9, 7], [11.0, 7], [11.0, 0]] },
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
      channels: { cage: [[0.8, 0], [1.5, 1], [2.45, 2], [3.4, 3], [4.35, 4], [5.3, 5], [6.3, 6], [7.15, 7], [8.0, 8], [8.85, 9], [9.95, 10], [10.4, 10], [10.4, 0]] },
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
  chapters: Object.freeze([Object.freeze({ id: 'design', label: 'Design', from: 0 }), Object.freeze({ id: 'made', label: 'Fabrication', from: 12 })]),
});


// The module's tour, as the engine loads it (TOUR_MODULES).
export const TOUR = STEERING_TOUR;
