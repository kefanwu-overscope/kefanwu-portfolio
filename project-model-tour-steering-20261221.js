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
import { clamp01, wheelAt, beatIndexAt } from './project-model-tour-20261221.js';
import { toolkit, arcPoints } from './project-model-tour-toolkit-20261223.js';
import { paceBeats } from './project-model-tour-pace-20270111.js';
// realism-20261217: the machines as a shop shows them (the shaft's lathe so far; its parts, look and occlusion)
import { JIG_AT, JIG_KIT, JIG_PARTS, jigCage, jigTorch } from './project-model-tour-steering-jig-20270115.js';
import { shopChuck, shopTurningTool, shopHeadstock, shopBed, shopSaddle, shopTailstock, shopLiveCentre, shopWrap, SHOP_MATERIAL, SHOP_COLOURS, FINISH,
  shopChip, chipBounds, chipPoint, chipLength, chipTintIndex, CHIP_SHADER, CARRIAGE_TOPS, BED,
  shopMillTable, shopVBlock, shopStirrup, shopStirrupScrew, shopSpindle, shopMillHead, shopBoringBar, MILL_TABLE } from './project-model-tour-steering-machines-20261221.js';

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
  // (drawn from the angle the wheel comes to the beat at)
  const first = beat.pose[0]?.[1] ?? 0;
  let low = Math.min(first, wheel), high = Math.max(first, wheel);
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
// A V-block's clamp: a stirrup whose legs run down outside the block's sides and hook into its slots, a bar over the
// shaft, and a screw through the bar with a tommy bar through its head; the screw's pad comes down on the top of the
// shaft. The stirrup (vBlockClampGeometry) stays put; the screw (vBlockScrewGeometry, along local +Y from its pad)
// is turned up off the shaft while the shaft is turned to its next flat and down onto it again.
const CLAMP = Object.freeze({ x0: 1.5, x1: 9.5, bar: [17, 23], leg: [22.6, 26.2], lip: 20.6, screw: 3, pad: 3.6, pitch: 1.75, lift: 2.5, seat: 9.519 });
// realism-20261217: the rack mount's torch, an air-cooled TIG torch of the common SR-17 shape (schematic; no make, no
// marks; REFERENCE_NOTES.md): a #6 alumina cup (13 mm across at its mouth, its bore and the collet body's dark face
// inside it), a white gasket ring, a black head and a long tapered back cap, and the neck, the ribbed handle and the
// cable's cover out of the head's side, 70 degrees off its axis (local +Y, toward the side the place turns it to).
// Local Z from the tungsten's point back along the torch, mm; coloured per vertex. The tungsten is its own part
// (mountTungstenGeometry), 1/16 in, 5 mm out of the cup, ground to a point.
// (the alumina cup a pale greyed pink, darkened by heat toward its mouth; the collet body brass, dulled by the arc)
const MOUNT_TORCH_COLOURS = Object.freeze({ cup: '#c9a69c', cupMid: '#b48f84', lip: '#7e675d', bore: '#2c2522', collet: '#4a3f30', ring: '#e6e2da', head: '#242527', cap: '#1e1f21',
  neck: '#29292b', handle: '#2b2c2e', rib: '#1d1e20', cable: '#303133' });
export const MOUNT_TORCH = Object.freeze({ mouth: 6.5, handleAngle: 70 * DEG, neckAt: 37 });
function mountTorchGeometry() {
  const m = meshBuilder(), colour = [], paint = painter(m, colour);
  // (each turned outline traced with the solid on its right: a face toward the tungsten is traced from the axis out)
  addTurned(m, [[12.5, 0.85], [12.5, 4.75]], { segments: 32 }); paint(MOUNT_TORCH_COLOURS.collet);
  addTurned(m, [[12.5, 4.75], [7.1, 4.75]], { segments: 40 }); paint(MOUNT_TORCH_COLOURS.bore);
  addTurned(m, [[7.1, 4.75], [6.6, 5.05], [6.5, 5.55], [6.6, 6.05], [7.0, 6.4], [9, 6.75]], { segments: 48 }); paint(MOUNT_TORCH_COLOURS.lip);
  addTurned(m, [[9, 6.75], [13, 7.15]], { segments: 48 }); paint(MOUNT_TORCH_COLOURS.cupMid);
  addTurned(m, [[13, 7.15], [18, 7.6], [24, 7.95], [26.4, 8.05]], { segments: 48 }); paint(MOUNT_TORCH_COLOURS.cup);
  addTurned(m, [[26.4, 8.05], [26.4, 8.7], [26.7, 8.95], [28.3, 8.95], [28.6, 8.7], [28.6, 8.3]], { segments: 48 }); paint(MOUNT_TORCH_COLOURS.ring);
  addTurned(m, [[28.6, 8.3], [28.6, 9.2], [29.6, 9.75], [44, 9.75], [45.2, 9.3], [45.6, 6.6]], { segments: 48 }); paint(MOUNT_TORCH_COLOURS.head);
  // (a short back cap, as for a tight corner: a long one reached out toward the viewer)
  addTurned(m, [[45.6, 6.6], [47.5, 6.6], [52, 6.3], [55, 5.6], [56.6, 4.2], [57.4, 2.2], [57.6, 0]], { segments: 40 }); paint(MOUNT_TORCH_COLOURS.cap);
  // The neck, handle and cable along their own axis s, out of the head's side.
  const a = MOUNT_TORCH.handleAngle, c = Math.cos(a), s = Math.sin(a);
  const side = mapped(m, ([x, y, z]) => [x, y * c + z * s, MOUNT_TORCH.neckAt - y * s + z * c]);
  addTurned(side, [[0, 0], [0, 6.1], [20, 6.1], [27, 6.6], [31, 8.3]], { segments: 32 }); paint(MOUNT_TORCH_COLOURS.neck);
  const ribs = [[31, 8.3]];
  for (let z = 33; z < 118; z += 5) ribs.push([z, 8.7], [z + 2.4, 8.7], [z + 2.8, 8.3], [z + 4.6, 8.3], [z + 5, 8.7]);
  ribs.push([120, 8.5], [124, 7.0]);
  addTurned(side, ribs, { segments: 32 }); paint(MOUNT_TORCH_COLOURS.handle);
  addTurned(side, [[124, 7.0], [130, 6.4], [210, 6.4], [210, 0]], { segments: 28 }); paint(MOUNT_TORCH_COLOURS.cable);
  return { ...m.done(), color: new Float32Array(colour) };
}
// The tungsten: 1/16 in (1.6 mm) across, ground to a point over 2.2 mm (its very tip a little blunted), 12.5 mm long, into
// the collet body.
function mountTungstenGeometry() {
  const m = meshBuilder();
  addTurned(m, [[0, 0], [0.05, 0.1], [2.2, 0.8], [12.6, 0.8], [12.6, 0]], { segments: 18 });
  return m.done();
}
// The arc's column (realism-20261217): from inside the pool (its foot 1.6 mm across) narrowing to the tungsten's point
// 2 mm above the crown, a bell; along local +Z, drawn as an added glow brightest along its middle (beamFalloff).
// (steering-wow-20261221: a strip 3.6 mm to each side of the axis, which the renderer turns to the eye and draws the light on)
function mountArcGeometry() {
  const m = meshBuilder();
  m.quad([-3.6, 0, -0.6], [3.6, 0, -0.6], [3.6, 0, 2.5], [-3.6, 0, 2.5]);
  return m.done();
}
// (correction round: the mount's pool body, a lens laid over the bead's end, is gone: the pool is now the bead's own
// leading end, beadSection)
// A square, 2 mm across about its own origin in local X-Y (the soft glare, softBillboard, turns it to face the camera).
function glareGeometry() {
  const m = meshBuilder();
  m.quad([-1, -1, 0], [1, -1, 0], [1, 1, 0], [-1, 1, 0]);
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
// (steering-wow-20261221, the fix round: a whole cut ends exactly at `to`. The sum came out 44.06399999999999 for the shaft's
// second pass, just off its profile's end, so its insert dropped to the axis and left through the finished shaft.)
const frontOf = (op, cut) => (cut >= 1 ? op.to : op.from + (op.to - op.from) * cut);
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
  // (steering-process-20261222, its second round: the diameter a roughing pass leaves is a little duller than the finishing pass's beside it: FIRST_PASS of the
  // way from the bar's own look to a fresh cut's, so the step between two passes shows)
  const first = fresh && !radial && Math.abs(a[1] - part.rough) < 1e-3 && Math.abs(b[1] - part.rough) < 1e-3;
  return { fresh: first ? FIRST_PASS : fresh ? 1 : 0, across: radial ? 1 : 0 };
}
const FIRST_PASS = 0.62, MILLED = 1.35; // (and the milled flats brighter than either: millBody)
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
// (steering-wow-20261221, the fix round: a turning tool leaves its pass square to the work first, straight out to its
// parked radius, and only then runs back along it: LEAVE of its retreat out, the rest along. It was one blended line
// from the end of the pass to its park, which took the insert through the shoulder and the finished diameter.)
const LEAVE = 0.45;
function turnPath(p, park, start, along, end, out) {
  if (p <= 0.8) return toolPath(p, park, start, along, end);
  const back = (p - 0.8) / 0.2;
  return back < LEAVE ? vLerp(end, out, smoothM(back / LEAVE)) : vLerp(out, park, smoothM((back - LEAVE) / (1 - LEAVE)));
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
const SHAFT_COLLAR = 12;
const SHAFT_TURN = Object.freeze({
  // (steering-process-20261222: the bar as long as the shaft, held by a collar of itself, SHAFT_COLLAR mm long: the 22 mm pass stops short of
  // the jaws, and what they held is turned to size after the change of ends. It was 14 mm longer, a stub that was faced off out of
  // the picture; the change of ends is in the picture now.)
  frame: MADE_FRAMES.shaft, s0: 0, s1: 133, R0: 12.7, rough: 11,
  ops: [
    { kind: 'face', from: 130.167, to: 133, tool: 'turnTop', at: 130.167 },
    { kind: 'bore', from: 131, to: 125.2, knots: [[125.2, 0.8], [127.223, 0.8], [130.167, 2.5], [133, 2.5]], tool: 'centreTop', park: 8 },
    { kind: 'od', from: 130.167, to: SHAFT_COLLAR, knots: [[SHAFT_COLLAR, 11], [130.167, 11]], tool: 'turnTop' },
    { kind: 'od', from: 130.167, to: 44.064, knots: [[44.064, 11], [45.539, 9.525], [130.167, 9.525]], tool: 'turnTop' },
    { kind: 'bore', from: 134, to: 91.28, knots: [[91.28, 6.413], [133, 6.413]], tool: 'drillTop' },
    { kind: 'swap' },
    { kind: 'od', from: -1.5, to: SHAFT_COLLAR, knots: [[-1.5, 11], [SHAFT_COLLAR, 11]], tool: 'turnEnd' },
    { kind: 'bore', from: -2, to: 24.131, knots: [[0, 9.207], [1.271, 7.937], [24.131, 7.937]], tool: 'drillEnd' },
  ],
});
const cutsOf = (part, v) => part.ops.map((op, k) => (op.kind === 'swap' ? 0 : cutAt(opAt(v, k))));
// The tools' radial side: below the shaft on screen (the lathe beats' camera has e1 down).
const SHAFT_TILT = 30 * Math.PI / 180;
const SHAFT_TOOL_PHI = -SHAFT_TILT;

// ---- the upper bearing cage on the lathe ----
// A 76.2 mm bar (the order sheet's 3 in rod for the upper bearing cage; its length here is schematic), held by one
// end: face, turn the 48.26 mm outside with its chamfer, drill through, bore the top bearing seat; then held by
// its outside: face the other end to length, bore the other bearing seat and chamfer that end.
const CAGE_COLLAR = 12;
const CAGE_TURN = Object.freeze({
  // (steering-process-20261222: the blank as long as the cage and the 1 mm faced off its other end, held by a collar of itself, as the shaft's
  // bar is; the collar is turned off after the change of ends. It was 12 mm longer, a stub faced off out of the picture.)
  frame: MADE_FRAMES.cage, s0: -1, s1: 31, R0: 38.1, rough: 31,
  ops: [
    { kind: 'face', from: 28.892, to: 31, tool: 'turnTop', at: 28.892 },
    // (steering-wow-20261221: the pass stops 0.3 mm past the cage's end, 0.7 clear of the turning jaws; it was 1 and grazed them)
    // (the fix round: in two passes, so the 3 in bar is seen stepping down: the first to 62 mm, a schematic size)
    { kind: 'od', from: 28.892, to: CAGE_COLLAR, knots: [[CAGE_COLLAR, 31], [28.892, 31]], tool: 'turnTop' },
    { kind: 'od', from: 28.892, to: CAGE_COLLAR, knots: [[CAGE_COLLAR, 24.129], [27.622, 24.129], [28.892, 22.859]], tool: 'turnTop' },
    // (the fix round: right through the bar, into the chuck's own hole; it stopped inside it)
    { kind: 'bore', from: 32, to: -4, knots: [[-4, 12.278], [31, 12.278]], tool: 'drill' },
    { kind: 'bore', from: 31, to: 16.51, knots: [[16.51, 20.637], [27.622, 20.637], [28.892, 21.907]], tool: 'barTop' },
    { kind: 'swap' },
    { kind: 'face', from: -1, to: 0, tool: 'turnEnd', at: 0 },
    // (steering-wow-20261221: this end's chamfer before its bore; steering-process-20261222: in one pass with the collar)
    // (its second round: in two passes, as the first end's: in one, short, the wide rim was gone from one look to the next)
    { kind: 'od', from: -1.5, to: CAGE_COLLAR, knots: [[-1.5, 31], [CAGE_COLLAR, 31]], tool: 'turnEnd' },
    { kind: 'od', from: -1.5, to: CAGE_COLLAR, knots: [[0, 22.859], [1.27, 24.129], [CAGE_COLLAR, 24.129]], tool: 'turnEnd' },
    { kind: 'bore', from: -2, to: 11.43, knots: [[0, 21.907], [1.27, 20.637], [11.43, 20.637]], tool: 'barEnd' },
  ],
});
const CAGE_TOOL_PHI = Math.PI;
const CAGE_MIDDLE = 14.446; // the finished cage's middle along its axis (mm), which it is turned end for end about

// (guides-polish-20261222, an agent decision: from the end of one pass to the start of the next in one move, `w` 0 to 1 over the last fifth of
// the one and the first of the other: straight out, back along the bar once it is clear to 8 mm beyond its end, and in to the cut's start on a slant (straight
// down beside the end its nose touched the bar); from a facing cut to a pass, back over the face, 2 mm off it.
// It stopped half way, out at its park, and went there and back at 20 to 50 mm a frame: across the picture and back in four frames.)
// (And before the first of its profile's stations the corner is at that one's radius: the cage's last pass starts 1.5 mm off its face, where it had none, and
// the tool dropped to the axis there and jumped out again, 23 mm, from one frame to the next.)
const passTip = (part, op) => (op.kind === 'face' ? (cut) => [op.at, part.R0 * (1 - cut)]
  : (cut) => { const s = frontOf(op, cut); return [s, knotsAt(op.knots, Math.min(op.knots[op.knots.length - 1][0], Math.max(op.knots[0][0], s)))]; });
function passToPass(part, from, to, w, side) {
  const [s0, r0] = passTip(part, from)(1), [s1, r1] = passTip(part, to)(0), clear = part.R0 + 9, over = smoothM(w);
  if (from.kind === 'face') return [s0 + (s1 - s0) * over + side * 2 * smoothM(4 * w * (1 - w)), r0 + (r1 - r0) * over];
  return [s0 + (s1 + side * 8 - s0) * smoothM((w - 0.2) / 0.6) - side * 8 * (1 - smoothM((1 - w) / 0.3)), w < 0.5 ? r0 + (clear - r0) * smoothM(w / 0.3) : r1 + (clear - r1) * smoothM((1 - w) / 0.3)];
}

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
    const tip = passTip(part, op), beside = p > 0.8 ? ops[k + 1] : p < 0.2 ? ops[k - 1] : null;
    const [sStart, rStart] = tip(0), [sEnd, rEnd] = tip(1);
    const park = top ? pt(part.s1 + 10, part.R0 + 9) : pt(part.s0 - 10, part.R0 + 9);
    position = op.kind === 'face' ? toolPath(p, park, pt(sStart, rStart), (cut) => pt(...tip(cut)), pt(sEnd, rEnd))
      : turnPath(p, park, pt(sStart, rStart), (cut) => pt(...tip(cut)), pt(sEnd, rEnd), pt(sEnd, part.R0 + 9));
    if (beside?.tool === name) position = pt(...(p > 0.5 ? passToPass(part, op, beside, (p - 0.8) / 0.4, sideSign) : passToPass(part, beside, op, (p + 0.2) / 0.4, sideSign)));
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
// Each seam: its frame, the end face (s, mm), which way is out of the shaft, where the bead starts (toward the camera).
// Two seams: both ends of the shaft between the U-joints, the welds the published U-joint photo shows. The lower
// shaft's and the upper shaft's inserts are not shown welded (no as-built record shows those joints welded).
export const INSERT_SEAMS = Object.freeze([
  // (process-20261222, the second round: each begun at the foot of the shaft as the camera sees it, -88 degrees, the camera at -50: the torch and
  // the rod come from below, on the welder's side, and the shaft turning under them (insertRollAt) carries the new bead up the side in view)
  Object.freeze({ frame: MADE_FRAMES.middle, s: 25.72, out: 1, start: -88 * DEG, lean: 0.05 }),
  Object.freeze({ frame: MADE_FRAMES.middle, s: -25.72, out: -1, start: -88 * DEG, lean: 0.2 }),
]);
// (the fix round: each ends 1.2 mm inside the plate's own ends, MOUNT_ENDS, so its start and its crater close on the two plates)
export const MOUNT_SEAMS = Object.freeze([
  // (process-20261222, the second round: both welded from their far end toward the open end, where the camera is, so the open line shrinks toward the
  // eye and the bead grows behind it; the first of the two ran the other way, so its ripples bow the other way now)
  Object.freeze({ from: [1.0917, -0.9464, 0.1366], to: [0.9123, -0.9434, 0.1366], gap: 1 }),
  Object.freeze({ from: [1.0849, -1.3555, 0.1366], to: [0.9055, -1.3525, 0.1366], gap: -1 }),
]);
function beadIndex(section, seams, steps = BEAD_STEPS) {
  const index = [], K = section.length, per = steps * K + 2 * (K + 1);
  for (let j = 0; j < seams; j++) {
    const base = j * per;
    for (let i = 0; i < steps - 1; i++) for (let k = 0; k < K; k++) {
      const n = (k + 1) % K, a = base + i * K, b = a + K;
      index.push(a + k, a + n, b + k, a + n, b + n, b + k);
    }
    const capA = base + steps * K, capB = capA + K + 1;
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
const mountFrame = (seam) => { const t = vNorm(vSub(seam.to, seam.from)), gap = vScale(vNorm([-t[1], t[0], 0]), seam.gap); return { t, gap, down: [0, 0, -1] }; };
const mountAt = (seam) => { const f = mountFrame(seam), L = Math.hypot(...vSub(seam.to, seam.from)); return (x, [w, d]) => vAdd(vAdd(vAdd(seam.from, vScale(f.t, x * L)), vScale(f.gap, w * MM)), vScale(f.down, d * MM)); };
// The weld channels: 1 + k to 2 + k lays seam k (0.15 to 0.9 of that unit; the torch comes in and backs off).
const layAt = (v, k) => clampM((opAt(v, k) - 0.15) / 0.75);
// (realism-20261217: the mount's torch travels at a steady speed, as a welder's hand does, not easing in and out along
// the seam: its phase in a seam is the time through the channel's key, smootherstep's inverse of the channel's value)
const easeOf = (x) => x * x * x * (x * (x * 6 - 15) + 10);
function easeInverse(u) {
  if (!(u > 0)) return 0;
  if (u >= 1) return 1;
  let lo = 0, hi = 1;
  for (let i = 0; i < 40; i++) { const m = 0.5 * (lo + hi); if (easeOf(m) < u) lo = m; else hi = m; }
  return 0.5 * (lo + hi);
}
const steadyAt = (v, k) => easeInverse(opAt(v, k));
// ---- the pace of each weld (steering-wow-20261221) ----
// A seam's unit of its channel is the torch coming down (0 to `from` of its time), the bead (to `to`) and the torch
// lifting. The bead is not laid at one speed: `speed` is its rate through its own time (the share of it gone, a rate; straight
// between), so a seam can be watched ripple by ripple where the camera is close and run on, as a film sped up, where it is
// not. Whatever its rates, it is a function of the channel alone and always goes forward. (Schematic: a real pass is far slower.)
// (step: the torch moved on by hand between the rod's dabs, not steadily: it all but stops for each dab, `step` of its pace, and
// makes the ground up between; dabs(x): the dabs' count along the seam, one a ripple, dabCount)
const pace = ({ from = 0.15, to = 0.9, speed = [[0, 1], [1, 1]], step = 0, dabs = null, least = Math.min(...speed.map((key) => key[1])) }) => {
  const sums = [0];
  for (let i = 1; i < speed.length; i++) sums.push(sums[i - 1] + (speed[i][0] - speed[i - 1][0]) * (speed[i][1] + speed[i - 1][1]) / 2);
  const total = sums.at(-1);
  const stepped = (x) => { if (!step) return x; const n = dabs(1) - dabs(0), rest = smoothM(Math.min(x, 1 - x) * n); return x - rest * step * Math.sin(2 * Math.PI * dabs(x)) / (2 * Math.PI * n); };
  const at = (q) => {
    if (q <= 0) return 0;
    if (q >= 1) return 1;
    let i = 1; while (q > speed[i][0]) i++;
    const [q0, a] = speed[i - 1], [q1, b] = speed[i], h = q - q0;
    return stepped((sums[i - 1] + a * h + (b - a) * h * h / (2 * (q1 - q0))) / total);
  };
  // (its rate at q, over `least`: 1 where it can be watched dab by dab, the slowest key's unless given)
  const rateAt = (q) => { let i = 1; while (i < speed.length - 1 && q > speed[i][0]) i++; const [q0, a] = speed[i - 1], [q1, b] = speed[i]; return (a + (b - a) * clampM((q - q0) / (q1 - q0))) / least; };
  const of = (x) => { let lo = 0, hi = 1; for (let i = 0; i < 44; i++) { const m = (lo + hi) / 2; if (at(m) < x) lo = m; else hi = m; } return x <= 0 ? 0 : x >= 1 ? 1 : (lo + hi) / 2; };
  // x along the seam at p, the share of the channel's unit gone; the share gone when x is reached; whether the bead is being laid
  return Object.freeze({ from, to, x: (p) => at((p - from) / (to - from)), p: (x) => from + (to - from) * of(x), rate: (p) => rateAt((p - from) / (to - from)) });
};
// By seam, not by the order they are laid in (WELD_ORDER). (process-20261222: each starts gently and runs at one speed; the joint laid second
// takes less of its unit's time at the start, the torch swinging over from the first.)
export const WELD_PACE = Object.freeze({
  weld: Object.freeze([pace({ from: 0.2, to: 0.95, speed: [[0, 0.7], [0.12, 1], [1, 1]] }), pace({ from: 0.3, to: 0.93, speed: [[0, 0.7], [0.1, 1], [1, 1]] })]),
  mount: Object.freeze([pace({ from: 0.36, to: 0.93 }), pace({ from: 0.16, to: 0.92, speed: [[0, 0.8], [0.12, 1], [1, 1]], step: 0.4, dabs: (x) => dabCount('mount', 1, x) })]),
});
// How far seam k of a weld ('weld', the shaft's; 'mount') is laid at its channel's v (0 to 1).
// (process-20261222: the order a weld's seams are laid in, by seam: the one at the picture's left first, beside
// the words, on the shaft and on the mount. A channel's first unit lays WELD_ORDER[kind][0]; the seams themselves, their beads and their tint keep their places.)
export const WELD_ORDER = Object.freeze({ weld: Object.freeze([0, 1]), mount: Object.freeze([1, 0]) });
export const weldUnitOf = (kind, k) => WELD_ORDER[kind].indexOf(k);
const steadyOn = (kind, v, k) => steadyAt(v, weldUnitOf(kind, k));
export const weldLayAt = (kind, v, k) => WELD_PACE[kind][k].x(steadyOn(kind, v, k));
export const mountLayAt = (v, k) => weldLayAt('mount', v, k);
// The insert bead's corner is where the end face meets the neck; 28 ripples round a seam (about 2 mm apart).
const INSERT_RIPPLE_CORNER_R = 7.71;
// (realism-20261217: the mount's bead has 10 ripples a seam, about 3.2 mm apart, one per dab of the rod; it had 16)
const INSERT_RIPPLE = { corner: [0, INSERT_RIPPLE_CORNER_R], ripples: 28 }, MOUNT_RIPPLE = { corner: [0, 0], ripples: 10 };
// realism-20261217, stage 2: the mount's bead has fine ripples, MOUNT_FINE a seam (about 1.3 mm apart, as a TIG bead on
// 3/16 in plate shows them), drawn in its shader (the renderer's bead scale) over a gentle swell in its surface; the rod
// dabs MOUNT_DABS times a seam (a dab need not make one visible ripple).
// (correction round: their spacing varied along the seam, warp, rippleAt)
// (steering-wow-20261221: one ripple a dab, seen being made: 18 a seam, about 1.8 mm apart, deeper and bowed as the pool's round tail
// leaves them)
export const MOUNT_FINE = Object.freeze({ ripples: 17, bow: 0.9, depth: 0.075, swell: 0.1, warp: Object.freeze([0.16, 2, 0.1, 5]) }), MOUNT_DABS = MOUNT_FINE.ripples;
// (stage 2: on the shaft's longer seams, 14, about as often; steering-wow-20261221: one a ripple too, 34)
export const INSERT_DABS = 34;
// (steering-wow-20261221) How many dabs of the rod have gone in by x along seam k, one for each of the bead's own ripples
// (rippleAt's places, so each dab is the ripple that then freezes); a dab is at its deepest at a whole number.
const dabCount = (kind, k, x) => { const mount = kind === 'mount', fine = mount ? MOUNT_FINE : INSERT_FINE; return fine.ripples * warpOf(k + (mount ? 0 : 5), x, fine); };
// How deep the rod is in the pool (0 to 1): a quick dab in each ripple while the weld goes slowly enough to follow; run on
// fast, fed in steadily.
function dabAt(kind, k, x, p, late = 0) {
  const n = dabCount(kind, k, x) - late, away = Math.abs(n - Math.round(n)), steady = smoothM((WELD_PACE[kind][k].rate(p) - 1.8) / 1.4);
  return (away < 0.3 ? (1 - (away / 0.3) ** 2) ** 2 : 0) * (1 - steady) + 0.7 * steady;
}
export function beadHeatAt(v, k, x, cool) {
  const age = v - (1 + k + 0.15 + 0.75 * x);
  return age < -1e-9 ? 0 : (1 - clampM(age / cool)) ** 1.5;
}
const mirrored = (seam) => { const f = mountFrame(seam); return vDot(f.t, vCross(f.gap, f.down)) < 0; };
// A point on a mount bead's crown, `x` along its seam (a leader's end).
export const mountCrown = (k, x) => mountAt(MOUNT_SEAMS[k])(x, [1.825, 1.825]);
// A point on an insert bead's crown, at `phi` round its shaft (a leader's end).
// (stage 2: on the new bead's crown, INSERT_TIP)
// (stage 2: the crown of the shaft's beads, [a, r] mm (the arc's point, the leader's), was [1.26, 8.56])
// (correction round: the new, lower bead's middle, a = 1.475 mm, 0.05 mm under its surface there (insertProfileR, 8.87
// mm), so a leader's ray meets the bead; was [1.5, 9.33])
export const INSERT_CROWN_AR = Object.freeze([1.475, 8.82]);
export const insertCrown = (k, phi) => { const seam = INSERT_SEAMS[k]; return seam.frame.point(seam.s + seam.out * INSERT_CROWN_AR[0], INSERT_CROWN_AR[1], phi); };
// Where the torch is: on the seam it is laying, leaning into the corner; parked off it between seams.
// The arc's point (`corner`, in the bead's own section coordinates): 0.9 mm out of the joint's corner along both
// legs, inside the bead as it is laid; the tungsten's tip 2 mm back from it along the torch.
// (2026-12-15: the insert seams' point was the mount's numbers read as a radius, 0.9 mm from the shaft's axis,
// which put the tungsten inside the shaft; found by the making chapter's clearance check.)
// (realism-20261217: on the mount the arc's point is on the new bead's crown, 1.8 mm out along both legs, was 0.9: the
// arc burns from the tungsten to the top of the pool, about 1.6 mm, as a real arc does)
// (stage 2: on the shaft's seams too the arc's point is on the bead's crown, INSERT_CROWN, was [0.9, 8.61])
// (correction round: the arc's point is on the pool's surface under it, now lower than the bead's crown (the pool's
// dish, POOL_SHAPE): on the shaft [1.475, 8.8] mm (the surface about 8.75 mm), was the crown [1.5, 9.33]; on the mount
// [1.55, 1.55] (the pool's top about 1.5 mm out along both legs), was [1.8, 1.8])
export const INSERT_TIP = Object.freeze([1.475, 8.8]), MOUNT_TIP = Object.freeze([1.55, 1.55]);
// (stage 2) The two TIG welds as the torch, the rod, the arc and the pool read them: each weld's seams, the arc's point
// in its bead's section (corner), a point's place on a seam (at(seam, roll)(x, section point)), the torch's lean and the
// crown's normal x along a seam, the channel that brings its torch in and takes it out, and for the shaft its roll
// (rollOf: the shaft turns under the torch, below).
const TAU = 2 * Math.PI;
// (stage 2) A seam of the shaft's runs a little past a whole turn, INSERT_SPAN, so its end overlaps its start (a TIG
// weld round a tube is tied in over its start); x along it from 0 to 1.
export const INSERT_SPAN = 1.06;
const insertPhi = (seam, x, roll) => seam.start - TAU * INSERT_SPAN * x + roll;
// (stage 2) The shaft between the U-joints, with its inserts, turns about its axis as each of its seams is laid, one turn
// a seam, so the torch stays on the side the camera sees and the bead comes round from under it (as when the work is turned;
// schematic: the work holding is not recorded, and none is drawn); the torch drifts back over the seam's overlap. No
// turn at rest, before a seam or after it (a whole turn is none), so the shaft is as published there.
export const INSERT_ROLL_PARTS = Object.freeze(['mat_steel_part_12', 'mat_steel_part_7', 'mat_steel_part_10']);
const ROLLED = new Set([...INSERT_ROLL_PARTS, 'made-insert-beads']);
function rollOf(v, k) { const front = weldLayAt('weld', v, k); return front > 0 && front < 1 ? TAU * front : 0; }
export const insertRollAt = (c = {}) => { const v = c.weld || 0; return v > 1 && v < 1 + INSERT_SEAMS.length ? rollOf(v, WELD_ORDER.weld[Math.floor(v - 1)]) : 0; };
// A point, or a part's place, turned with the shaft (pose.roll, about the middle shaft's axis).
const rollQuaternion = (theta) => { const u = MADE_FRAMES.middle.u, h = theta / 2, k = Math.sin(h); return [u[0] * k, u[1] * k, u[2] * k, Math.cos(h)]; };
const rollPoint = (pose, point) => (pose.roll ? vAdd(MADE_FRAMES.middle.o, rotateByQuaternion(vSub(point, MADE_FRAMES.middle.o), pose.rollQuaternion)) : point);
const rollPlace = (pose, placed) => (pose.roll ? { ...placed, position: rollPoint(pose, placed.position), quaternion: multiplyQuaternions(pose.rollQuaternion, placed.quaternion) } : placed);
// ---- where the torch and the rod are held (process-20261222; agent decisions, schematic) ----
// Both are held so that they stay inside the picture or leave it by its right side or its foot, never across the words or under the page's head. On
// the shaft both come from below. On the mount the torch lies over the open middle between the uprights, never across a joint still to be laid, and
// swings from one side to the other pointing toward the eye half way (`swing`), so it stays under the picture's top; the rod runs from the pool
// toward the eye and down. The directions are the picture's: the shaft's [right, up, toward the eye] in the view SHAFT_FACE degrees round it,
// its axis level; the mount's [along the base from its open end, across it, up off it] (MOUNT_AXES).
const SHAFT_FACE = -50 * DEG;
const shaftWay = ([right, up, toward]) => { const f = MADE_FRAMES.middle; return vNorm(vAdd(vScale(f.u, -right), vAdd(vScale(f.radial(SHAFT_FACE + Math.PI / 2), up), vScale(f.radial(SHAFT_FACE), toward)))); };
const MOUNT_AXES = Object.freeze({ t: Object.freeze([0.9998645468238482, -0.016458675667882183, 0]), b: Object.freeze([0.016458675667882183, 0.9998645468238482, 0]), h: Object.freeze([0, 0, -1]) });
const mountWay = ([t, b, h]) => vNorm(vAdd(vScale(MOUNT_AXES.t, t), vAdd(vScale(MOUNT_AXES.b, b), vScale(MOUNT_AXES.h, h))));
// A point of the rack mount in its own millimetres: along the base (0 its middle, -16 its open end), across it, up off the face that is welded.
const MOUNT_ORIGIN = Object.freeze([1.0, -1.15, 0.1366]);
export const mountPoint = (t, b, h) => vAdd(MOUNT_ORIGIN, vAdd(vScale(MOUNT_AXES.t, t * MM), vAdd(vScale(MOUNT_AXES.b, b * MM), vScale(MOUNT_AXES.h, h * MM))));
// (on an upright stage the shaft lies nearer the diagonal, and both are held a little higher off it)
const HOLD_TALL = typeof matchMedia === 'function' && matchMedia('(orientation: portrait), (max-width: 767px)').matches;
const HOLD = Object.freeze({
  weld: INSERT_SEAMS.map(() => Object.freeze(HOLD_TALL ? { lean: shaftWay([0.08, -0.6, 0.79]), hand: shaftWay([0.4, -0.8, 0]), out: shaftWay([0.3, -0.95, 0.1]), rod: shaftWay([-0.45, -0.8, -0.25]) }
    : { lean: shaftWay([0.36, -0.55, 0.755]), hand: shaftWay([0.6, -0.8, 0]), out: shaftWay([0.35, -0.93, 0.1]), rod: shaftWay([-0.45, -0.8, -0.25]) })),
  mount: [Object.freeze({ lean: mountWay([0.15, -0.83, 0.52]), hand: mountWay([1, 0, -0.1]), out: mountWay([-1, 0, 0]), rod: mountWay([-0.93, -0.1, 0.3]) }),
    Object.freeze({ lean: mountWay([0.15, 0.83, 0.52]), hand: mountWay([1, 0, -0.1]), out: mountWay([0, 0.95, 0.28]), rod: mountWay([-0.8, 0.42, 0.3]) })],
  swing: mountWay([-0.85, 0, 0.3]),
});
const heldBy = (kind, seams) => (key) => (seam) => HOLD[kind][seams.indexOf(seam)][key];
const TIG = Object.freeze({
  weld: Object.freeze({ kind: 'weld', seams: INSERT_SEAMS, corner: INSERT_TIP, torch: 'weldTorch',
    at: (seam, roll = 0) => (x, [a, r]) => seam.frame.point(seam.s + seam.out * a, r, insertPhi(seam, x, roll)),
    // (out of the joint's corner, leaning back from the travel, a push angle of about 20 degrees)
    // (stage 2: 25 degrees off the radial toward the insert, was 42, so the torch stands up over the shaft in the picture)
    lean: heldBy('weld', INSERT_SEAMS)('lean'), hand: heldBy('weld', INSERT_SEAMS)('hand'), out: heldBy('weld', INSERT_SEAMS)('out'), rod: heldBy('weld', INSERT_SEAMS)('rod'),
    normal: (seam, x, roll = 0) => vNorm(vAdd(vScale(seam.frame.u, seam.out), seam.frame.radial(insertPhi(seam, x, roll)))),
    roll: (v, k) => rollOf(v, k), over: (seam, x) => seam.frame.radial(insertPhi(seam, x, 0)), arc: 24 }),
  mount: Object.freeze({ kind: 'mount', seams: MOUNT_SEAMS, corner: MOUNT_TIP, torch: 'mountTorch', at: (seam) => mountAt(seam), lean: heldBy('mount', MOUNT_SEAMS)('lean'), hand: heldBy('mount', MOUNT_SEAMS)('hand'), out: heldBy('mount', MOUNT_SEAMS)('out'), rod: heldBy('mount', MOUNT_SEAMS)('rod'), swing: HOLD.swing, arc: 14,
    normal: (seam) => vNorm(vAdd(mountFrame(seam).gap, mountFrame(seam).down)) }),
});
// realism-20261217: the mount's torch moves as a hand moves it, never fading. It comes in along its own axis from out of
// the picture (TORCH_FAR mm back) as mountTorch runs 0 to 1, slowing to a stop 11 mm off the first seam's start, then
// lowers to it; between the seams it lifts off the first one's end and swings across the U to the second one's start
// on one smooth curve (a cubic out along each seam's own lean, TORCH_ARC mm, turning from one lean to the other), taking
// 0.5 s; after the second it backs out along its axis, faster and faster, as mountTorch runs 1 to 2.
export const TORCH_FAR = 240, TORCH_ARC = 30, TORCH_STANDOFF = 9;
const cubic = (a, b, c, d, u) => { const w = 1 - u; return [0, 1, 2].map((i) => w * w * w * a[i] + 3 * w * w * u * b[i] + 3 * w * u * u * c[i] + u * u * u * d[i]); };
// (stage 2: out a little faster at first, (u - 1) ** 1.6, was ** 2.2, so the cable leaves the picture sooner)
export const torchOut = (u) => (u <= 0 ? 1 : u < 1 ? (1 - u) ** 3 : u < 2 ? (u - 1) ** 1.6 : 1);
// (stage 2: one torch for both welds, each weld's seams, their places, the torch's lean and the crown's normal in TIG
// below; the shaft's seams as the mount's, its torch coming in and going out along its axis, weldTorch)
const burnAt = (P, p) => (p > P.from && p < P.to ? Math.min(smoothM((p - P.from) / 0.02), smoothM((P.to - p) / 0.012)) : 0);
function mountTorchAt(v, reach, J = TIG.mount) {
  const seams = J.seams, corner = J.corner;
  // (n: the unit of the channel, k: the seam it lays, WELD_ORDER)
  const n = Math.min(seams.length - 1, Math.max(0, Math.floor(v - 1))), order = WELD_ORDER[J.kind], k = order[n];
  const P = WELD_PACE[J.kind][k], p = steadyAt(v, n), x = P.x(p);
  const arc = burnAt(P, p);
  const far = TORCH_FAR * torchOut(reach);
  const crossing = J.crosses !== false && ((n === 0 && p > P.to && v < 2) || (n === 1 && p < P.from && v >= 2));
  if (crossing) {
    // (0.2 s lifting off the first seam's end and 0.3 s down to the second's start: s from 0 to 1 over both)
    // (steering-wow-20261221: the first share J.split of it (the mount's beat gives it a tenth of a second of the 0.6), and J.clear mm back
    // along its axis on the way, out of the picture and back, so the view swings in past the empty joint, not past the handle)
    const split = J.split ?? 0.4, s = n === 0 ? split * (p - P.to) / (1 - P.to) : split + (1 - split) * p / P.from, e = smoothM(s);
    const back = J.clear ? J.clear * smoothM(Math.min(1, s / 0.42)) * (1 - smoothM(Math.max(0, s - 0.42) / 0.58)) : 0;
    const first = seams[order[0]], second = seams[order[1]], lean0 = J.lean(first, 1, 0), lean1 = J.lean(second, 0, 0);
    const p0 = vAdd(J.at(first, 0)(1, corner), vScale(lean0, 2 * MM)), p3 = vAdd(J.at(second, 0)(0, corner), vScale(lean1, 2 * MM));
    // (stage 2: over the shaft, J.over, it lifts straight off the shaft and comes straight down onto it, J.arc mm, so it
    // stays above the shaft as the view swings, not out along its leans)
    const up0 = J.over ? J.over(first, 1) : lean0, up1 = J.over ? J.over(second, 0) : lean1, lift = (J.arc || TORCH_ARC) * MM;
    const position = cubic(p0, vAdd(p0, vScale(up0, lift)), vAdd(p3, vScale(up1, lift)), p3, e);
    // (over: leaned toward `J.swing` half way, so it turns from one lean to the other through the picture, not up out of it)
    const direction = vNorm(vAdd(vAdd(vScale(lean0, 1 - e), vScale(lean1, e)), vScale(J.swing || [0, 0, 0], 4 * e * (1 - e))));
    const n0 = J.normal(first, 1, 0), n1 = J.normal(second, 0, 0);
    const normal = vNorm(vAdd(vScale(n0, 1 - e), vScale(n1, e)));
    const out0 = J.out ? J.out(first) : direction, out1 = J.out ? J.out(second) : direction, hand0 = J.hand ? J.hand(first) : null, hand1 = J.hand ? J.hand(second) : null;
    return { position: vAdd(position, vAdd(vScale(direction, back * MM), vScale(vLerp(out0, out1, e), far * MM))), quaternion: basisZ(direction, [0, 0, 1]), opacity: 1, arc: 0, tip: vSub(position, vScale(direction, 2 * MM)),
      direction, normal, ...(hand0 ? { hand: vLerp(hand0, hand1, e) } : {}), k: order[e < 0.5 ? 0 : 1], n, p, x: e < 0.5 ? 1 : 0, far, crossing: true, cross: e, roll: 0 };
  }
  // (stage 2: it stands TORCH_STANDOFF mm off before the arc strikes and after it stops, in the picture, was 26 mm; and
  // mid-seam the welder held the rod back and the arc a little longer for a moment; not since steering-wow-20261221)
  // (the shaft turns under the torch as its seam is laid, J.roll, so its torch stays where it is in the picture)
  const roll = J.roll ? J.roll(v, k) : 0, tip = J.at(seams[k], roll)(x, corner), direction = J.lean(seams[k], x, roll);
  const lift = p < P.from ? 1 - smoothM(p / P.from) : p > P.to ? smoothM((p - P.to) / (1 - P.to)) : 0;
  // (process-20261222: it comes and goes the way its handle lies, J.out, so it enters and leaves by the picture's side; `hand`, that way)
  const out = J.out ? J.out(seams[k]) : direction;
  const position = vAdd(tip, vAdd(vScale(direction, (2 + TORCH_STANDOFF * lift) * MM), vScale(out, far * MM)));
  return { position, quaternion: basisZ(direction, [0, 0, 1]), opacity: 1, arc, tip, direction, ...(J.hand ? { hand: J.hand(seams[k]) } : {}), k, n, p, x, far, lift: TORCH_STANDOFF * lift, lifted: (TORCH_STANDOFF * lift + far) * MM, roll,
    normal: J.normal(seams[k], x, roll) };
}

// ---- realism-20261217: the rack mount's TIG weld, closer to the real thing (agent decisions; schematic) ----
// The owner (2026-12-17): the welded parts change colour as they oxidise; the pool and the glow looked fake; the models
// should be as realistic as possible. The mount's bead, the heat tint on both of its members, the arc, the pool, the
// rod and the torch are redrawn after TIG references (releases/tour-realism-20261217/REFERENCE_NOTES.md); their sizes,
// colours and timings are illustrative, not recorded.
//
// The weld's clock: when the arc passed each of CLOCK_STATIONS + 1 stations along each seam, in the tour's time, read
// off the weld channel on a fixed grid of times (a pure function of the timeline, kept per laying), so the bead and the
// metal beside it cool by the time since the arc passed, as metal does, and go on cooling after the arc stops.
const CLOCK_STEP = 1 / 240, CLOCK_BACK = 20, CLOCK_STATIONS = 16, CLOCK_N = CLOCK_STATIONS + 1;
const clockCache = new WeakMap();
// The station n of seam k is passed when the mount's channel reaches this value (mountLayAt = n / CLOCK_STATIONS).
let PASS = null;
const passValue = (kind, k, n) => (PASS || (PASS = Object.fromEntries(Object.entries(WELD_PACE).map(([each, seams]) => [each, seams.map((P, j) => Array.from({ length: CLOCK_N }, (unused, i) => 1 + weldUnitOf(each, j) + easeOf(P.p(i / CLOCK_STATIONS))))]))))[kind][k][n];
function passTimes(pose, kind, seams) {
  const at = pose.channelsAt, t = pose.t;
  if (typeof at !== 'function' || !(t > 0)) return null;
  const read = (i) => at(i * CLOCK_STEP)?.[kind] || 0;
  let lo = Math.floor((t - CLOCK_BACK) / CLOCK_STEP), hi = Math.floor(t / CLOCK_STEP);
  if (!(read(hi) > 1) || read(lo) > 1) return null;
  // (the first grid time of this laying: the channel at most 1 before it, above 1 from it to t)
  while (hi - lo > 1) { const mid = Math.floor((lo + hi) / 2); if (read(mid) > 1) hi = mid; else lo = mid; }
  let laid = clockCache.get(at);
  if (!laid) clockCache.set(at, (laid = new Map()));
  const key = `${kind}:${hi}`;
  let times = laid.get(key);
  if (!times) {
    times = new Float64Array(seams * CLOCK_N).fill(Infinity);
    let previous = read(hi - 1);
    for (let j = hi, end = hi + Math.round(CLOCK_BACK / CLOCK_STEP); j <= end; j++) {
      const v = read(j);
      if (v < previous) break;
      for (let k = 0; k < seams; k++) for (let n = 0; n < CLOCK_N; n++) {
        const target = passValue(kind, k, n);
        // (fix round: a seam the channel jumps over whole, in one step of the clock, was laid long before: cold)
        if (previous < target && v >= target) times[k * CLOCK_N + n] = v - previous > 0.5 ? -COOLED : (j - 1 + (target - previous) / (v - previous)) * CLOCK_STEP;
      }
      previous = v;
      if (v >= 1 + seams) break;
    }
    laid.set(key, times);
    if (laid.size > 8) laid.delete(laid.keys().next().value);
  }
  return times;
}
// The age (seconds since the arc passed) of each station at a pose: -1 where it has not passed. A still picture (reduced
// motion, a held beat) shows every passed station cooled (COOLED); a pose without the timeline (framing) reads the age
// off the channel (a unit about 2 s).
export const COOLED = 99;
export function weldAges(pose, kind, seams) {
  const v = pose.channels?.[kind] || 0, ages = new Float32Array(seams * CLOCK_N).fill(-1);
  if (!(v > 1)) return ages;
  const times = pose.still ? null : passTimes(pose, kind, seams);
  for (let k = 0; k < seams; k++) for (let n = 0; n < CLOCK_N; n++) {
    const i = k * CLOCK_N + n, passed = v >= passValue(kind, k, n) - 1e-9;
    if (times) ages[i] = times[i] <= pose.t ? pose.t - times[i] : -1;
    else ages[i] = passed ? (pose.still ? COOLED : 2 * (steadyOn(kind, v, k) - steadyOn(kind, passValue(kind, k, n), k))) : -1;
  }
  return ages;
}
// The age at x along seam k (front: how far that seam is laid, layAt): between stations, and back to 0 at the front.
function ageAt(ages, k, x, front) {
  if (!(x <= front + 1e-9) || !(front > 0 || x <= 0)) return -1;
  const f = Math.min(CLOCK_STATIONS, Math.max(0, x * CLOCK_STATIONS)), n = Math.min(CLOCK_STATIONS - 1, Math.floor(f)), a = ages[k * CLOCK_N + n], b = ages[k * CLOCK_N + n + 1];
  if (a < 0) return front > 0 ? 0 : -1;
  if (b >= 0) return a + (b - a) * (f - n);
  const xn = n / CLOCK_STATIONS;
  return front > xn ? a * Math.max(0, front - x) / (front - xn) : 0;
}
// (one reading of the ages per pose: the bead, the plate's tint, the dip and the frame key all ask)
// (stage 2: for either weld, its kind's channel: weld, the shaft's, or mount)
const agesCache = new WeakMap();
function agesOf(pose, kind) {
  let ages = agesCache.get(pose);
  if (!ages) agesCache.set(pose, (ages = {}));
  return ages[kind] || (ages[kind] = weldAges(pose, kind, kind === 'mount' ? MOUNT_SEAMS.length : INSERT_SEAMS.length));
}
const mountAges = (pose) => agesOf(pose, 'mount');
// How long the weld goes on changing after the arc passes (s): the glow is gone by GLOW, the colours are formed by
// OXIDE[1]; the frames go on being drawn until then.
// (glow 0.8 s: at the tour's travel speed, about 22 mm/s, the red trail behind the pool is about 12 mm long, so it shows
// past the arc's glare)
// (correction round: 0.28 s, so behind the pool's frozen edge only a short dull orange zone shows, about 3 to 5 mm at the
// tour's 21 to 26 mm/s, the pool itself being silvery liquid; was 0.8 s, a long orange trail)
// (last look round: 0.6 s, so the hot metal reads again: at the tour's 26 mm/s on the shaft and 21 mm/s on the mount the
// bead is near white under the arc, yellow-orange just behind it, orange to about 4 mm, dull red (heat 0.3) at about 8 mm
// on the shaft and 6 mm on the mount, its last red (0.1) at about 10 and 8.6 mm, strongest at the pool and fading with no
// edge; the toes cool faster, beadHeatOf)
// (steering-wow-20261221: seen close to, metal cools at two rates: from white to a dull red in a few tenths of a second behind the pool,
// then the red goes slowly, over GLOW, a short red tail and the last crater dimming as the torch leaves; its colours come as the
// red goes, spreading out from the bead)
export const WELD_COOL = Object.freeze({ glow: 1.6, oxide: Object.freeze([0.5, 1.7]), tint: Object.freeze([0.3, 1.25, 0.05]), done: 1.95 });
const weldCooling = (ages) => ages.some((age) => age >= 0 && age < WELD_COOL.done);
// The bead's glow at an age: molten at 0, through yellow, orange and dull red to dark by WELD_COOL.glow.
// (last look round: its fall 1.4, was 1.35)
const glowOf = (age) => (age < 0 || age >= WELD_COOL.glow ? 0 : (0.52 * Math.exp(-age / 0.3) + 0.48 * (1 - age / WELD_COOL.glow)) * (1 - smoothM(age / WELD_COOL.glow)) ** 0.6);

// The mount's bead: a convex fillet in each inner corner, 3 mm legs, its toes wetting into the plate and the tab with no
// step, stacked-dime ripples (MOUNT_RIPPLE.ripples a seam, one per dab of the rod: each a crescent bowed back toward the
// weld's start, a steep rim and a long fall, each a little different in height), a little narrower where it starts and
// lower toward the pool. Its section is in the corner's diagonal frame (mm): m across (the plate's toe at -M, the tab's
// at +M), h out of the corner; the stations across are s = m / M, the toes at +-1, the skirts past them lying on the faces
// (the last point just inside the metal).
const MOUNT_LEG = 3;
export const MOUNT_STEPS = 240;
const BEAD_M = MOUNT_LEG / Math.SQRT2, BEAD_CROWN = 0.42, BEAD_SOFT = 0.45;
export const MOUNT_BEAD_S = Object.freeze([-1.5, -1.3, -1.15, -1.04, -0.94, -0.8, -0.62, -0.42, -0.21, 0, 0.21, 0.42, 0.62, 0.8, 0.94, 1.04, 1.15, 1.3, 1.5]);
const BEAD_J = MOUNT_BEAD_S.length, MOUNT_BEAD_PER = MOUNT_STEPS * BEAD_J + 2 * (BEAD_J + 1);
const MOUNT_BEAD_VERTICES = MOUNT_SEAMS.length * MOUNT_BEAD_PER;
const softMax = (a, b, k) => 0.5 * (a + b + Math.sqrt((a - b) ** 2 + k * k));
// A ripple's rise at x along seam k and s across: each ripple's rim bowed back at the crown; 0.09 to 0.16 mm high.
// (stage 2: MOUNT_FINE ripples, a gentle swell in the surface, 0.02 to 0.04 mm; their crisp rims and valleys are drawn
// by the bead's shader at the same places; was MOUNT_RIPPLE's 10, 0.09 to 0.16 mm high)
// (correction round: the ripples' spacing varies along a seam, warpOf: x warped by two slow sines (fine.warp: their sizes in
// ripples and their counts a seam, phases from the seam's seed), always increasing, so the pitch runs about 0.7 to 1.3 of
// its mean as a hand's dabs do; the shader is given the same warped place (tourBead.x); and each ripple's height varies
// more, 0.015 to 0.05 mm, was 0.02 to 0.04; fine.swell scales them, 0.5 on the shaft, whose ripples move past the eye as
// it turns)
const warpOf = (k, x, fine) => {
  const w = fine.warp;
  if (!w) return x;
  return x + (w[0] * Math.sin(2 * Math.PI * (w[1] * x + chipRandom(560 + 13 * k, 1))) + w[2] * Math.sin(2 * Math.PI * (w[3] * x + chipRandom(560 + 13 * k, 2)))) / fine.ripples;
};
// (the fix round, perf: `place`, the ripples' place at x, worked out once for all the points of a step)
function rippleAt(k, x, s, fine = MOUNT_FINE, place = fine.ripples * warpOf(k, x, fine)) {
  const p = place + fine.bow * (1 - s * s), i = Math.floor(p), f = p - i;
  const height = (0.015 + 0.035 * chipRandom(510 + 37 * k, i)) * (fine.swell ?? 1), rim = fine.rim || 0.2;
  return { i, f, rise: height * (f < rim ? smoothM(f / rim) : 1 - smoothM((f - rim) / (1 - rim))) };
}
// The section's point (w into the gap, d down the tab; mm) at s across, for a half-width M, crown and ripple rise.
// (stage 2: past the toes the surface runs on into both members, sinking BEAD_SINK mm below their faces by the skirt's
// edge, so the bead meets each face at a very shallow angle along the line where it goes under: it wets in, with no
// strip lying on the face, no slit of light under it and no step; was a skirt lying 0.06 mm above the face, ending
// 0.06 mm inside it)
const BEAD_SINK = 0.16;
function beadPoint(s, M, crown, rise) {
  const m = s * M, q = 1 - s * s, a = Math.abs(s);
  const h = softMax(Math.abs(m), M + crown * q + rise * Math.max(0, q) ** 0.7, BEAD_SOFT) - (a > 1 ? BEAD_SINK * smoothM((a - 1) / 0.3) : 0);
  return [(h - m) / Math.SQRT2, (h + m) / Math.SQRT2];
}
// The bead's oxide colours (linear, multiples of the steel's): fresh bright metal, straw, bronze, purple, blue, dull grey,
// at q from 0 to 1. Each point of the bead runs from fresh toward its own final q as it cools (WELD_COOL.oxide): the crown
// straw to bronze, bluer and greyer toward the toes, each ripple a little different.
// (stage 2: a thin film over bright metal, not paint: each colour about half as saturated and lighter, the dull grey
// lighter; was straw [1.34, 1.16, 0.74], bronze [1.2, 0.86, 0.55], purple [0.95, 0.74, 0.92], blue [0.68, 0.76, 1.06],
// grey 0.62)
// (steering-wow-20261221: brighter, a clean bright metal with the film thin over it: seen close to, the old set read as khaki)
// (the fix round, one weld metal for both beats: satin steel a little darker than the plate, its film thin: straw and blue near the toes)
export const OXIDE = Object.freeze([[0, [0.84, 0.84, 0.84]], [0.22, [0.94, 0.82, 0.62]], [0.42, [0.84, 0.65, 0.49]], [0.6, [0.65, 0.56, 0.69]],
  [0.77, [0.52, 0.66, 0.94]], [1, [0.72, 0.72, 0.73]]].map(([q, k]) => Object.freeze([q, Object.freeze(k)])));
// (stage 2: the plate's colour at the toe, MOUNT_TINT_STOPS' first stop at about its strength there; was [0.8, 0.76, 0.72])
const TOE_GREY = Object.freeze([0.87, 0.855, 0.84]);
// (written into `out`: the bead calls it for every vertex each frame while it cools)
function oxideInto(q, out) {
  const x = Math.max(0, Math.min(1, q));
  let i = 1;
  while (i < OXIDE.length - 1 && x > OXIDE[i][0]) i++;
  const [qa, a] = OXIDE[i - 1], [qb, b] = OXIDE[i], u = smoothM((x - qa) / (qb - qa));
  for (let c = 0; c < 3; c++) out[c] = (a[c] + (b[c] - a[c]) * u) * STEEL_RGB[c];
  return out;
}
export const oxideColour = (q) => oxideInto(q, [0, 0, 0]);
// (stage 2: the crown nearer bright metal, 0.12, was 0.24, its colour changing every four ripples or so, not each one)
// (correction round: per weld, O (the bead's `oxide`): its crown's q and the rise to the toes, and how much each ripple
// changes it; the shaft's beads further along, greyer (beadColourInto's grey) and their per-ripple change 0.3 of the
// mount's, since they turn past the eye; the mount's as before)
// (last look round: per weld also the bands' size in ripples (`band`, 4) and their change (`bands`, 0.12), and each
// crest's own lightening (`crest`, 0.03); the mount's as before)
// (last look round: its tints 1.5 times as strong, beadColourInto's chroma, with 0.08 of its own grey over them, its
// crown a little further on, 0.24, and wandering along the seam (wave, +-0.13 over 7 ripples), so it is bronze over grey
// steel, a little different from ripple to ripple, not one olive straw; at chroma 2 and no grey it read as brass)
// (the fix round: one set for both welds, its crown nearly bare)
const WELD_OXIDE = Object.freeze({ base: 0.07, across: 0.66, ripple: 1, grey: 0.1, chroma: 1.1, bands: 0.08, wave: Object.freeze([0.06, 7]) }), MOUNT_OXIDE = WELD_OXIDE;
// (last look round: and a slow change along the seam, `wave` [amount, period in ripples], so the crown runs from straw
// through bronze toward purple and back as the heat input wandered, each ripple a step along it; none before)
function oxideFinal(k, s, ripple, O = MOUNT_OXIDE) {
  const across = Math.min(1, s * s), crest = Math.cos(2 * Math.PI * ripple.f), band = Math.floor(ripple.i / (O.band ?? 4));
  const wave = O.wave ? O.wave[0] * Math.sin(2 * Math.PI * ripple.i / O.wave[1] + 1.9 * k) : 0;
  return Math.min(0.96, O.base + wave + O.across * across + (O.bands ?? 0.12) * (chipRandom(610 + 41 * k, band) - 0.5) + O.ripple * (0.04 * (chipRandom(640 + 41 * k, ripple.i) - 0.5) + (O.crest ?? 0.03) * crest) + (Math.abs(s) > 1 ? 0.25 : 0));
}
export const MOUNT_SEAM_MM = Math.hypot(...vSub(MOUNT_SEAMS[0].to, MOUNT_SEAMS[0].from)) / MM;
// The pool and how it freezes (correction round; the owner: the pool looked fake). The pool is the bead's own leading end,
// not a separate body: a low wet puddle in the joint as wide as the bead, following the joint (the corner, the shaft's
// curve), its front rounded `lead` mm ahead of the arc (a nose closing over `round` mm toward `sink`, a point inside the
// metal or deep in the shaft's groove, so ahead of it there is nothing to see), its top lower than the bead's (the mount's
// crown `crown`, the shaft's swell `hump` of its own), dished a little under the arc (`dish` mm, its middle 0.3 mm behind
// the arc), its trailing edge freezing into the bead `freeze` mm behind the arc (the toes first, the crown last: a curved
// freeze line, each point taking the bead's shape and ripples over 0.7 mm). Where a seam ends the pool's shape is left
// as it froze: the seam's end crater. Molten (the shader's liquid metal) while the arc is on it and 0.4 s after it stops.
// Everything MOUNT_POOL_MM or more behind the arc is set: the same points at every pose.
// (merge round, the mount: the nose closes over 3.0 mm, was 1.6, longer than the bead's half-width, so from above its
// front is a round tip running into the joint and not a square-cut end, and from the side a slope, not a wall; and
// `cool`: ahead of the arc the pool's own heat falls to (1 - cool) of it at the leading edge, so the front is a duller
// orange rim round the bright metal under the arc, not one flat pale block; the shaft's unchanged)
const POOL_SHAPE = Object.freeze({
  mount: Object.freeze({ lead: 1.6, round: 2.6, slope: true, full: 1, plan: 0, cool: 0.55, freeze: Object.freeze([1.6, 3.0]), crown: 0.34, swell: 0.3, dish: 0.12, sink: Object.freeze([-0.3, -0.3]) }),
  weld: Object.freeze({ lead: 1.7, round: 2.0, plan: 0.8, tie: 1.6, freeze: Object.freeze([1.5, 2.8]), hump: 1.6, swell: 1.6, dish: 0.1, sink: Object.freeze([0.5, 7.2]) }),
});
export const MOUNT_POOL_MM = 3.6;
// (last look round: the arc's spot a little larger, 0.9 mm to 1/e along (about 1.8 mm across), was 0.7)
const MOLTEN_AFTER = 0.6, POOL_SPOT = Object.freeze({ along: 0.9, across: 0.9, half: 1.8 });
// Writes both seams' beads (positions, and with `attributes` their heat and colours) at a pose.
// (stage 2: written for either weld from its bead's description B (MOUNT_BEAD_SPEC, INSERT_BEAD_SPEC): its channel and
// seams, a point's place on a seam in the corner's (w, d) frame, its stations across (B.order) and steps along, its
// length (mm), half-width, crown, fine ripples, a short taper at its start, and its seeds; the mount's is unchanged)
// (perf, stage 2) A point's heat and colour at its age, the same arithmetic wherever they are written: the bead's own
// pass, a settled step's colours from its memo, and the memo's final colours (cooled exactly 1).
// (last look round: the bead's own heat at most HOT_PEAK, a yellow orange; only the arc's spot on the pool, poolHeatOf,
// reaches 1, near white, so the pool shades from near white under the arc to yellow at its back and is not one flat
// white blob)
const HOT_PEAK = 0.66;
// (steering-wow-20261221: and by its distance behind the arc, `mm`: the red tail is a few millimetres long however fast the
// tour's compressed time lays the seam; by age alone a whole quick seam glowed at once, like a neon tube)
export const HOT_TAIL = Object.freeze({ from: 2.4, over: 2.3 });
const tailOf = (mm) => Math.exp(-Math.max(0, mm - HOT_TAIL.from) / HOT_TAIL.over), HOT_REACH = HOT_TAIL.from + 7 * HOT_TAIL.over;
const beadHeatOf = (age, s, mm = 0) => (age < 0 ? 0 : HOT_PEAK * tailOf(mm) * glowOf(age * (1 + 0.8 * Math.min(1, s * s))));
const beadCooledOf = (age) => smoothM(((age < 0 ? 0 : age) - WELD_COOL.oxide[0]) / (WELD_COOL.oxide[1] - WELD_COOL.oxide[0]));
// (correction round) A pool point's heat: the bead's own as it cools, and in the liquid (`liquid`, 0 to 1) the arc's hot
// spot, near white under the arc and falling off over about a millimetre (`arc`: the arc's strength on this seam; d mm
// behind the arc, s across).
// (last look round: never below the bead's own heat at its age, which is near 1 through the pool, so the heat falls
// steadily from the arc back along the trail; was the spot alone in the liquid, so the pool behind the arc was cold, a
// silvery mirror of the room, the grey blob under the light)
// (the fix round: once the arc is out, the last of it cools from its edge to its middle: `out`, how long it has been out; the middle holds its
// heat a little longer than the seam behind it, and has lost it by the same time)
const craterCools = (out, s, d) => 1 - 0.45 * Math.exp(-out / 0.45) + 1.1 * Math.min(1, out / 0.3) * Math.min(2.4, ((d - 0.5) / (d < 0.5 ? 0.95 : 2.2)) ** 2 + 1.2 * s * s);
const poolHeatOf = (age, s, d, liquid, arc, P = null, out = 0) => {
  if (out > 0) { age *= craterCools(out, s, d); arc = Math.max(arc, 0.95 * Math.exp(-out / 0.17)); }
  const solid = beadHeatOf(age, s, d) * (P?.cool && d < 0 ? 1 - P.cool * smoothM(-d / P.lead) : 1);
  if (!(liquid > 0)) return solid;
  const spot = arc * Math.exp(-((d / POOL_SPOT.along) ** 2) - ((s * POOL_SPOT.half) / POOL_SPOT.across) ** 2);
  return Math.max(solid, spot * liquid);
};
// (q: the point's final oxide, oxideFinal, times cooled; written at colour[c..c+2])
// (correction round: `grey`, the share of the colour taken toward its own grey, the shaft's beads; 0 the mount's)
// (last look round: `chroma`, how far the colour is pushed from its own grey: OXIDE's tints, over the steel's blue grey,
// came out nearly grey on the bead (its crown #9d9c92); the owner asked that the bead itself be seen to change colour,
// straw and bronze with some blue, so each weld's beads take OXIDE's tints `chroma` times as strong; fresh metal (q 0)
// is grey and stays so; toward the toes (|s| 0.7 to 1) back to OXIDE's own, so the bead's blue edge does not draw a dark
// line where it meets the part's light tint)
function beadColourInto(colour, c, q, s, cooled, grey = 0, chroma = 1) {
  // (the skirt past the toes, |s| > 1, takes the plate's own colour there, bare steel and then its light oxide grey
  // as the tint comes in, so the toe wets in with no line, light or dark; stage 2: bare steel before, was the bead's
  // fresh bright metal)
  // (steering-wow-20261221, perf: oxideInto and the steps after it written out in plain numbers, the same arithmetic)
  const x = Math.max(0, Math.min(1, q)), S0 = STEEL_RGB[0], S1 = STEEL_RGB[1], S2 = STEEL_RGB[2], across = Math.abs(s);
  let i = 1;
  while (i < OXIDE.length - 1 && x > OXIDE[i][0]) i++;
  const from = OXIDE[i - 1], to = OXIDE[i], A = from[1], Z = to[1], u = smoothM((x - from[0]) / (to[0] - from[0]));
  let r = (A[0] + (Z[0] - A[0]) * u) * S0, g = (A[1] + (Z[1] - A[1]) * u) * S1, b = (A[2] + (Z[2] - A[2]) * u) * S2;
  const skirt = Math.min(1, Math.max(0, (across - 0.9) / 0.25));
  if (chroma !== 1) {
    const l = (0.2126 * r + 0.7152 * g + 0.0722 * b) / (0.2126 * S0 + 0.7152 * S1 + 0.0722 * S2), k = 1 + (chroma - 1) * (1 - smoothM((across - 0.7) / 0.3));
    r = Math.max(0, l * S0 + (r - l * S0) * k); g = Math.max(0, l * S1 + (g - l * S1) * k); b = Math.max(0, l * S2 + (b - l * S2) * k);
  }
  if (grey > 0) {
    const w = grey * cooled, l = (0.2126 * r + 0.7152 * g + 0.0722 * b) * 0.78;
    r += (l * S0 / S1 - r) * w; g += (l * S1 / S1 - g) * w; b += (l * S2 / S1 - b) * w;
  }
  colour[c] = r + ((1 + (TOE_GREY[0] - 1) * cooled) * S0 - r) * skirt;
  colour[c + 1] = g + ((1 + (TOE_GREY[1] - 1) * cooled) * S1 - g) * skirt;
  colour[c + 2] = b + ((1 + (TOE_GREY[2] - 1) * cooled) * S2 - b) * skirt;
}
// (the arc's strength on seam k at the weld channel v: as the torch's, mountTorchAt; 0 on any other seam)
const arcOnSeam = (kind, v, k) => {
  const n = weldUnitOf(kind, k);
  if (Math.min(1, Math.max(0, Math.floor(v - 1))) !== n || !(v > 1 + n) || !(v < 2 + n)) return 0;
  return burnAt(WELD_PACE[kind][k], steadyOn(kind, v, k));
};
// (perf, stage 2: a step whose section is settled, its pool term exactly 1 (MOUNT_POOL_MM or more behind the front),
// has the same points, places and final oxide at any pose: they are kept per seam and step, written once by the same
// code as the bead's own pass with the front at the seam's end, and copied while the rest of the bead is written;
// its colours are copied too once it has cooled (cooled exactly 1, its glow 0), and worked from its kept final oxide
// while it cools. A cache of what the bead is at every pose, not state carried from frame to frame: the picture is the
// same whatever order the poses come in. Was every point of both seams worked out on every frame the bead changed.)
// (correction round: each point's place for the shader is four numbers, tourBead: mm along the seam (its ripples'
// warped place), s across, how frozen it is (0 in the pool, 1 set), and how liquid (the pool while it is molten))
const BEAD_COORDS = 4;
// (the fix round) The rows' places along a seam: even steps, but the first START_ROWS drawn in toward the start and the last ones before the
// pool's edge (NOSE_ROWS over NOSE_MM) toward it, so both roundings are drawn as curves; even steps cut them to flat facets.
const START_ROWS = 14, NOSE_ROWS = 34, NOSE_MM = 3.5;
const rowAt = (i, steps) => (i < START_ROWS ? (i * i) / START_ROWS : i) / (steps - 1);
function rowsTo(xf, steps, length) {
  const from = Math.max(0, xf - NOSE_MM / length); let first = 0;
  while (first < steps - 1 && rowAt(first, steps) < from) first++;
  const n = Math.min(NOSE_ROWS, steps - 1 - first);
  return (i) => (i < first ? rowAt(i, steps) : i >= first + n || !(n > 0) ? xf : xf - (xf - from) * (1 - (i - first) / n) ** 2);
}
const beadSurface = (B) => {
  const n = B.order(B.seams[0]).length, per = B.steps * n;
  let memo = null, fresh = null;
  // (steering-wow-20261221, perf: a step not yet oxidised, cooled exactly 0, has the fresh metal's colours, the same at
  // every step: kept per seam's order; and past HOT_REACH mm behind the arc the tail is under a thousandth: no heat)
  const freshOf = (k) => (fresh ||= B.seams.map((seam) => { const colour = new Float32Array(3 * n); B.order(seam).forEach((s, j) => beadColourInto(colour, 3 * j, 0, s, 0, B.oxide.grey, B.oxide.chroma)); return colour; }))[k];
  // (the settled step i of seam k: its points, places (tourBead), final oxide and final colours)
  const settled = (k, i) => {
    if (!memo) memo = B.seams.map(() => ({ has: new Uint8Array(B.steps), pos: new Float32Array(per * 3), coords: new Float32Array(per * BEAD_COORDS), q: new Float64Array(per), colour: new Float32Array(per * 3) }));
    const m = memo[k];
    if (m.has[i]) return m;
    const seam = B.seams[k], order = B.order(seam), x = rowAt(i, B.steps), sectionAt = beadSection(B, k, seam, 1)(x), along = warpOf(k + B.seed, x, B.fine) * B.length;
    order.forEach((s, j) => {
      const p = sectionAt(s), v = i * n + j, q = oxideFinal(k + B.seed, s, p.ripple, B.oxide);
      m.pos[3 * v] = p.point[0]; m.pos[3 * v + 1] = p.point[1]; m.pos[3 * v + 2] = p.point[2];
      m.coords[4 * v] = along; m.coords[4 * v + 1] = s; m.coords[4 * v + 2] = p.set; m.coords[4 * v + 3] = 0;
      m.q[v] = q; beadColourInto(m.colour, 3 * v, q * 1, s, 1, B.oxide.grey, B.oxide.chroma);
    });
    m.has[i] = 1;
    return m;
  };
  return function surface(pose, out, attributes = null) {
    const v = pose.channels?.[B.kind] || 0, ages = agesOf(pose, B.kind);
    const heat = attributes?.tourHeat?.array || null, colour = attributes?.color?.array || null;
    // (stage 2: and each point's place on the bead for its shader's ripples: mm along the seam, s across, and how set it
    // is (0 in the pool, 1 frozen); correction round: and how liquid, BEAD_COORDS)
    const coords = attributes?.tourBead?.array || null;
    let o = 0, h = 0, c = 0, b = 0;
    const put = (p) => { out[o++] = p[0]; out[o++] = p[1]; out[o++] = p[2]; };
    const mark = (along, s, p) => { if (coords) { coords[b++] = along; coords[b++] = s; coords[b++] = p.set; coords[b++] = p.liquid; } };
    const paint = (age, k, s, p, arc) => {
      if (heat) heat[h++] = poolHeatOf(age, s, p.d, p.liquid, arc, B.pool, arc > 0 || pose.still ? 0 : Math.max(0, frontAge_));
      if (colour) { const cooled = beadCooledOf(age); beadColourInto(colour, c, cooled > 0 ? oxideFinal(k + B.seed, s, p.ripple, B.oxide) * cooled : 0, s, cooled, B.oxide.grey, B.oxide.chroma); c += 3; }
    };
    let frontAge_ = 0;
    B.seams.forEach((seam, k) => {
      const amount = B.lay(v, k), order = B.order(seam);
      // (molten while the arc is on the seam's front and MOLTEN_AFTER s after: the front's own age; a still shows it set)
      const frontAge = ageAt(ages, k, B.ageX(amount), B.ageX(amount)), molten = pose.still || !(amount > 0) ? 0 : 1 - smoothM(Math.max(0, frontAge) / MOLTEN_AFTER);
      frontAge_ = frontAge;
      const arc = pose.still ? 0 : arcOnSeam(B.kind, v, k), sectionOf = beadSection(B, k, seam, amount, molten, arc > 0 ? arc * dabAt(B.kind, k, amount, steadyOn(B.kind, v, k), 0.16) : 0);
      // (the pool's leading edge, its nose `lead` mm ahead of the arc; every step past it is the leading edge's own
      // section, collapsed to the pool's sink point: written once, then copied)
      const xf = sectionOf.xf, rowOf = rowsTo(xf, B.steps, B.length);
      if (B.nose) B.nose[k] = xf >= 1 ? B.steps : Math.max(0, Math.floor((xf - 2.9 / B.length) * (B.steps - 1)));
      let front = -1;
      for (let i = 0; i < B.steps; i++) {
        const raw = rowOf(i);
        if (raw >= xf && front >= 0) {
          out.copyWithin(o, 3 * front, 3 * (front + n)); o += 3 * n;
          if (heat) { heat.copyWithin(h, front, front + n); h += n; }
          if (colour) { colour.copyWithin(c, 3 * front, 3 * (front + n)); c += 3 * n; }
          if (coords) { coords.copyWithin(b, BEAD_COORDS * front, BEAD_COORDS * (front + n)); b += BEAD_COORDS * n; }
          continue;
        }
        if (raw >= xf) front = o / 3;
        const x = Math.min(xf, raw), age = x > amount ? (amount > 0 ? Math.max(0, frontAge) : -1) : ageAt(ages, k, B.ageX(x), B.ageX(amount));
        if ((amount - x) * B.length >= MOUNT_POOL_MM) {
          // (a settled step: its points from the memo; its colours copied once cooled, else from its final oxide)
          const m = settled(k, i), from = i * n;
          out.set(m.pos.subarray(3 * from, 3 * (from + n)), o); o += 3 * n;
          if (coords) { coords.set(m.coords.subarray(BEAD_COORDS * from, BEAD_COORDS * (from + n)), b); b += BEAD_COORDS * n; }
          const cooled = beadCooledOf(age), mm = (amount - x) * B.length;
          if (heat) {
            if (age >= WELD_COOL.glow || mm > HOT_REACH) heat.fill(0, h, h + n);
            else for (let j = 0, out = arc > 0 || pose.still ? 0 : Math.max(0, frontAge); j < n; j++) heat[h + j] = beadHeatOf(out > 0 ? age * craterCools(out, order[j], mm) : age, order[j], mm);
            h += n;
          }
          if (colour) {
            if (cooled === 1) colour.set(m.colour.subarray(3 * from, 3 * (from + n)), c);
            else if (cooled === 0) colour.set(freshOf(k), c);
            else for (let j = 0; j < n; j++) beadColourInto(colour, c + 3 * j, m.q[from + j] * cooled, order[j], cooled, B.oxide.grey, B.oxide.chroma);
            c += 3 * n;
          }
          continue;
        }
        const at_ = sectionOf(x), along = warpOf(k + B.seed, x, B.fine) * B.length;
        for (const s of order) { const p = at_(s); put(p.point); paint(age, k, s, p, arc); mark(along, s, p); }
      }
      for (const x of [0, Math.min(xf, 1)]) {
        const age = x > amount ? (amount > 0 ? Math.max(0, frontAge) : -1) : ageAt(ages, k, B.ageX(x), B.ageX(amount)), at_ = sectionOf(x), ring = order.map((s) => at_(s)), along = warpOf(k + B.seed, x, B.fine) * B.length;
        const middle = ring[order.indexOf(0)];
        put(ring.reduce((sum, p) => vAdd(sum, vScale(p.point, 1 / order.length)), [0, 0, 0])); paint(age, k, 0, middle, arc); mark(along, 0, middle);
        ring.forEach((p, j) => { put(p.point); paint(age, k, 1, p, arc); mark(along, order[j], p); });
      }
    });
    return out;
  };
};
// (steering-wow-20261221) A bead's start, closed by a quarter circle over `round` mm; the callers draw its toes in behind its middle, so
// it is round from above as well.
const startCap = (mm, round) => Math.sqrt(Math.max(0, 1 - (1 - Math.min(1, Math.max(0, mm) / round)) ** 2));
// A seam's section at x with its front (the arc) at `amount`: its width, crown and pool once per step, then each point
// across it: its place, ripple, how frozen (`set`) and how liquid, and d, mm behind the arc. `xf`: the pool's leading
// edge (correction round: the pool is the section's own shape near the arc, POOL_SHAPE).
// (steering-wow-20261221: `swell`, 0 to 1, the drop a dab has just added: the pool stands a little higher and rounder until it runs back)
function beadSection(B, k, seam, amount, molten = 0, swell = 0) {
  const at = B.place(seam), P = B.pool, L = B.length;
  const lead = Math.min(P.lead, amount * L), xf = Math.min(1, amount + lead / L);
  const wave = (x) => 1 + 0.045 * Math.sin(2 * Math.PI * (1.3 * x + chipRandom(700 + k + B.seed, 1))) + 0.025 * Math.sin(2 * Math.PI * (3.7 * x + chipRandom(700 + k + B.seed, 2)));
  const section = (x) => {
    const d = (amount - x) * L, e = (xf - x) * L;
    // (the nose: the whole section drawn in toward the sink over the front `round` mm, by a quarter circle, so the
    // front is rounded across and in height, a dome closing into the joint; 1 well behind it)
    // (merge round, `slope` (the mount's): by a parabola instead, so the front runs down into the joint at about 45
    // degrees rather than standing as a wall: seen from ahead it was a pale square-cut block)
    // (weld kit's round: the parabola closed the end to a point from above, so `full` of the way to the quarter circle, a
    // small round puddle that still slopes; and the shaft's end, once under its own start, INSERT_TIE, closes in 0.4 mm)
    const round = P.round - (P.tie || 0) * (P.tie ? smoothM((amount - INSERT_TIE[0]) / (INSERT_TIE[1] - INSERT_TIE[0])) : 0);
    // (steering-wow-20261221: and round in plan, its toes `plan` mm behind its middle: the shaft's; in the mount's corner that drew the end
    // out to a point, so there its toes are level with it and it rounds over 2.6 mm)
    const noseAt = (s) => { const t = Math.min(1, Math.max(0, e - P.plan * Math.min(1, s * s)) / round), arc = Math.sqrt(Math.max(0, 1 - (1 - t) ** 2)); return P.slope ? 1 - (1 - t) ** 2 + (arc - 1 + (1 - t) ** 2) * P.full : arc; };
    const dish = P.dish * (1 - smoothM(Math.abs(d - 0.3) / 1.5)), w0 = wave(x);
    const shape = B.section(x, w0), place = B.fine.ripples * warpOf(k + B.seed, x, B.fine);
    return (s) => {
      const freeze = P.freeze[0] + (P.freeze[1] - P.freeze[0]) * Math.max(0, 1 - s * s);
      const set = smoothM((d - freeze) / 1.1 + 0.5);
      const ripple = rippleAt(k + B.seed, x, s, B.fine, place);
      // (the fix round, `ends`, the shaft's: its section closes itself at its two ends, insertToes; both at once just after the strike, a small round drop)
      let point = shape(s, set, dish * (1 - 0.8 * swell), ripple.rise * set, swell, B.ends ? B.startReach(x, s) * noseAt(s) : 1);
      const drawnIn = (w, to) => { if (w < 1) point = [to[0] + (point[0] - to[0]) * w, to[1] + (point[1] - to[1]) * w]; };
      if (!B.ends) {
        // (and its toes go under the faces first, 0.4 mm down where it has closed: lying almost flush there they cut the faces in thin dark spikes)
        if (B.startReach) {
          const w = B.startReach(x, s), under = 0.4 * (1 - w) * smoothM((Math.abs(s) - 0.62) / 0.38);
          drawnIn(w, P.sink); if (under) point = [point[0] - under, point[1] - under];
        }
        drawnIn(noseAt(s), P.sink);
      }
      // (and its start bulges back over the groove: the foot of its end face, down in the groove, stands `ends` mm in under it, so that seen at a slant
      // the end is the round of the metal, not a wedge running down to the groove's floor)
      const under = B.ends ? B.ends * Math.min(1, amount * L / 2) * (1 - B.startReach(x, s)) ** 2 / L : 0;
      return { point: at(x + under, point), ripple, set, liquid: (1 - set) * molten, d };
    };
  };
  section.xf = xf;
  return section;
}
// The mount's section at x (correction round: B.section): the fillet in the corner, its half-width at its start a little
// narrower (start), its crown the pool's lower one, POOL_SHAPE.mount.crown, where it is still liquid (set 0), the bead's
// where set, less the dish under the arc.
const mountSection = (x, w0) => {
  const start = 0.72 + 0.28 * smoothM((x * MOUNT_SEAM_MM) / 2.2), M = BEAD_M * w0 * start, P = POOL_SHAPE.mount;
  return (s, set, dish, rise, swell = 0) => beadPoint(s, M, start * (P.crown + P.swell * swell + (BEAD_CROWN - P.crown - P.swell * swell) * set) - dish, rise);
};
const MOUNT_BEAD_SPEC = Object.freeze({ kind: 'mount', seams: MOUNT_SEAMS, place: (seam) => mountAt(seam), lay: (v, k) => mountLayAt(v, k), ageX: (x) => x,
  order: (seam) => (mirrored(seam) ? [...MOUNT_BEAD_S].reverse() : MOUNT_BEAD_S), steps: MOUNT_STEPS, length: MOUNT_SEAM_MM, half: BEAD_M, crown: BEAD_CROWN,
  // (weld kit's round: its first 2.2 mm closed by a quarter circle, a small round puddle: it began as a flat cut face with a
  // sharp corner on each plate)
  startReach: (x, s) => startCap(x * MOUNT_SEAM_MM - 0.9 * Math.min(1, s * s), 2.0),
  fine: MOUNT_FINE, seed: 0, section: mountSection, pool: POOL_SHAPE.mount, oxide: MOUNT_OXIDE,
  // (last look round: the face past a toe, toeNormals: the plate's at the plate's toe, the tab's at the tab's)
  toeNormal: (seam, x, s) => (s < 0 ? mountFrame(seam).down : mountFrame(seam).gap) });
const mountBeadSurface = beadSurface(MOUNT_BEAD_SPEC);
// (last look round) The toes' normals. Past each toe (|s| >= 1) the bead's surface lies on its member's face and then
// sinks under it; the renderer works each vertex's normal out from the faces round it, so there the skirt's slope
// toward its sink tilted the toe's normal a few degrees off the face's and the bead met each part along a thin dark
// line (on the shaft's beads the skirt's normals were up to 27 degrees off, the toe's 6). Now, after the renderer's
// normals, every vertex on or past a toe (|s| >= 1) takes the face's own normal (B.toeNormal: the shaft's and the insert
// neck's radial, the mount's plate's and tab's), so the bead's shading runs into the part's; the bead's own stations
// inside its toes keep theirs (on the mount's convex fillet the last, |s| 0.94, is about 45 degrees off the face, its
// real slope). A blend weight per vertex (1 here). Fixed vertices and directions: worked out once per bead.
const TOE_BLEND = (a) => (a >= 1 ? 1 : 0);
function toeNormals(B) {
  let index = null, data = null, at = null;
  const build = () => {
    const n = B.order(B.seams[0]).length, per = B.steps * n + 2 * (n + 1), rows = [], where = [];
    B.seams.forEach((seam, k) => {
      const order = B.order(seam);
      for (let i = 0; i < B.steps; i++) {
        const x = rowAt(i, B.steps);
        order.forEach((s, j) => {
          const w = TOE_BLEND(Math.abs(s));
          // (the fix round: an end's hem is its wall, not lying on a face)
          if (!w || (B.ends && x * B.length < 2.9)) return;
          const v = B.toeNormal(seam, x, s), l = Math.hypot(v[0], v[1], v[2]);
          rows.push([k * per + i * n + j, w, v[0] / l, v[1] / l, v[2] / l]); where.push(k, i);
        });
      }
    });
    index = new Uint32Array(rows.map((r) => r[0])); data = new Float32Array(rows.flatMap((r) => r.slice(1))); at = new Uint16Array(where);
  };
  return (normal) => {
    if (!index) build();
    for (let r = 0; r < index.length; r++) {
      if (B.nose && at[2 * r + 1] >= B.nose[at[2 * r]]) continue;
      const o = 3 * index[r], q = 4 * r, w = data[q];
      if (w === 1) { normal[o] = data[q + 1]; normal[o + 1] = data[q + 2]; normal[o + 2] = data[q + 3]; continue; }
      const x = normal[o] + (data[q + 1] - normal[o]) * w, y = normal[o + 1] + (data[q + 2] - normal[o + 1]) * w, z = normal[o + 2] + (data[q + 3] - normal[o + 2]) * w;
      const scale = 1 / (Math.sqrt(x * x + y * y + z * z) || 1);
      normal[o] = x * scale; normal[o + 1] = y * scale; normal[o + 2] = z * scale;
    }
    return normal;
  };
}
export const mountBeadNormals = toeNormals(MOUNT_BEAD_SPEC);
// (stage 2) The shaft's beads drawn the same way.
// (correction round: the owner's photograph (assets/linkedin-u-joint.webp) shows each as a narrow, low, grey band sloping
// from the shaft's end down onto the insert's narrower neck, filling the step and blending into both; it had stood up as
// a convex ring round the joint (it read as a ring slipped on), its toe stopping on the insert's cone (a pale lip) below
// the shoulder's line. Now its section is a profile in the shaft's own (a, r): a mm along the axis from the shaft's end
// face toward the insert, r mm from the axis. Its toe on the shaft's outside (INSERT_PROFILE.toes[0], at INSERT_OD) wets
// in 0.5 mm before the end, its surface rolling a little (0.075 mm) over the shaft's edge (hump, so the edge stays under
// it), then sloping down, concave
// and flattening, onto the neck (INSERT_NECK) 0.7 mm past the shoulder's line at a = 2.75 (its toe toes[1]), so the line
// is under it, 0.035 mm, with no roll of its own (shoulder 0): 3.95 mm toe to toe, about as narrow as it can be and
// still cover the tube's end corner and the shoulder's line with some margin over the meshes' facets; past each toe a skirt sinks under the member's face. The pool's swell is POOL_SHAPE.weld.hump of
// the bead's. Measured: the shaft's outside 9.525 mm, its end face at a = 0 (r 7.71 to 9.53), the neck 8.34 mm past
// a = 2.75, the cone from (1.0, 6.74) to (2.75, 8.31).)
export const INSERT_OD = 9.52, INSERT_NECK = 8.34;
export const INSERT_PROFILE = Object.freeze({ toes: Object.freeze([-0.5, 3.45]), ramp: 0.05, edge: Object.freeze([0.075, 0.65]), shoulder: Object.freeze([0, 2.1]) });
const INSERT_SURFACE_R = INSERT_OD + 0.01;
// (the fix round: `ends`, its toes where the bead ends, insertToes; without it the section's own)
const INSERT_TOES = Object.freeze({ a: INSERT_PROFILE.toes, r: Object.freeze([INSERT_SURFACE_R, INSERT_NECK]) });
export function insertProfileR(a, hump = 1, ends = INSERT_TOES) {
  const P = INSERT_PROFILE, [aA, aB] = ends.a, [rA, rB] = ends.r, v = Math.max(0, Math.min(1, (a - P.ramp) / (aB - P.ramp)));
  const edge = a > aA && a < P.edge[1] ? Math.sin(Math.PI * (a - aA) / (P.edge[1] - aA)) ** 2 : 0;
  const shoulder = a > P.shoulder[1] && a < aB ? Math.sin(Math.PI * (a - P.shoulder[1]) / (aB - P.shoulder[1])) ** 2 : 0;
  return rB + (rA - rB) * (1 - v) ** 3 * (1 + 3 * v) + hump * P.edge[0] * edge + P.shoulder[0] * shoulder;
}
// (the fix round) The two ends of a shaft's bead, its start and its pool's front: the section hangs between the two lines where the metal meets the
// parts, and there these lines run down the groove. At w (0 at the end's tip, 1 the bead's own section) the tube's side has climbed its end
// face from the groove's root to the edge (w 0 to INSERT_WETS) and then run out over the outside to its toe; the insert's side the same, up its
// cone to the shoulder and out over the neck. So the end is a tongue that fills the groove first and then spreads, round from above, and its
// outline is where it wets the steel (its tip 0.24 mm under the groove's floor). (It was the whole section sunk into the groove: its edge was where that cut the tube, a jagged crown.)
const INSERT_ROOT = 6.5, INSERT_FLANK = Object.freeze([1.0, 2.75]), INSERT_WETS = 0.74;
function insertToes(w) {
  if (w >= 1) return INSERT_TOES;
  const up = Math.min(1, w / INSERT_WETS), out = Math.max(0, (w - INSERT_WETS) / (1 - INSERT_WETS)), [aA, aB] = INSERT_PROFILE.toes;
  return { a: [aA * out, INSERT_FLANK[0] + (INSERT_FLANK[1] - INSERT_FLANK[0]) * up + (aB - INSERT_FLANK[1]) * out], r: [INSERT_ROOT + (INSERT_SURFACE_R - INSERT_ROOT) * up, INSERT_ROOT + (INSERT_NECK - INSERT_ROOT) * up], out };
}
// (the seam's end runs on over its start, INSERT_SPAN: there it rides over the start's bead, lifted up to 0.2 mm, so the
// end's crater lies on top of it, as a weld tied in over its start does)
const INSERT_OVERLAP = 1 - (INSERT_SPAN - 1) / INSERT_SPAN;
// (weld kit's round: and over its last 2 mm it comes down through the start's surface to 0.12 mm under it, a soft edge)
const INSERT_TIE = Object.freeze([1 - 2.2 / 62.14, 1 - 0.4 / 62.14]);
const insertSection = (x, w0) => {
  const P = POOL_SHAPE.weld, lift = 0.14 * smoothM((x - INSERT_OVERLAP) / 0.03) - 0.26 * smoothM((x - INSERT_TIE[0]) / (INSERT_TIE[1] - INSERT_TIE[0]));
  return (s, set, dish, rise, swell = 0, w = 1) => {
    const ends = insertToes(w), [aA, aB] = ends.a, [rA, rB] = ends.r;
    const a = Math.abs(s), q = Math.max(0, 1 - s * s), up = lift * (a <= 1 ? 0.3 + 0.7 * Math.sqrt(q) : 0.3 * (1 - smoothM((a - 1) / 0.3)));
    if (a > 1) {
      const past = a - 1, sink = BEAD_SINK * smoothM(past / 0.3);
      return s < 0 ? [aA - 1.2 * past, rA - sink + up] : [aB + 1.2 * past, rB - sink + up];
    }
    const u = (s + 1) / 2, along = aA + (aB - aA) * u, hump = (P.hump + P.swell * swell * (1 - set) + (1 - P.hump) * set) * w0 * (w < 1 ? ends.out : 1);
    return [along, insertProfileR(along, hump, ends) + (rise * q ** 0.7 - dish * Math.exp(-((s / 0.55) ** 2))) * Math.min(1, w) + up];
  };
};
// (its start narrower, as a bead's start is: its toes drawn in toward the pool's sink over its first 3.4 mm)
// (steering-wow-20261221: closed by a quarter circle over its first 1.2 mm, as the mount's: a round puddle, not a point)
// (the fix round: over 1.5 mm, its toes 0.4 mm behind its middle: how far its section has closed there, insertToes)
const insertStartReach = (x, s = 0) => startCap(x * INSERT_SEAM_MM - 1.2 * Math.min(1, s * s), 2.2);
// (correction round: with points on the toes themselves, s = +-1, and just past them, +-1.02, so a toe's normal is the
// member's face within a few degrees, not tilted about 15 degrees by the skirt sinking beside it: no pale lip on the
// neck's side, no dark crease on the tube's)
export const INSERT_BEAD_S = Object.freeze([-1.5, -1.3, -1.15, -1.04, -1.02, -1, -0.94, -0.8, -0.62, -0.42, -0.21, 0, 0.21, 0.42, 0.62, 0.8, 0.94, 1, 1.02, 1.04, 1.15, 1.3, 1.5]);
// (the seam's length along its crown, kept at the stage 2 crown's radius, 9.33 mm, so the ripples' spacing is as it was)
const INSERT_SEAM_R = 9.33;
export const INSERT_SEAM_MM = 2 * Math.PI * INSERT_SEAM_R * INSERT_SPAN;
// (the ripples "stacked dimes", as the references show: crescents bowed well back toward the seam's start (0.7 of a
// ripple at the crown), each a rounded scale with a gentler rim (0.3 of a ripple, the mount's 0.2; the shader's 0.14; last
// look round 0.18, a crisper rim for the coarser ripples),
// so they read as scales with their crowns catching the light, not as grooves cut across a ring; was bow 0.34, depth
// 0.05, the mount's rim)
// (correction round: their spacing varied (warp), their swell half the mount's, since they turn past the eye)
// (correction round: and shallower in the shader, 0.006, was 0.06: at the owner's photograph's scale they hardly show)
// (last look round: coarser, 24 a seam (about 2.6 mm apart, was 44, 1.4 mm), their spacing varying +-16 % (warp, was
// +-28 %), so that while the shaft turns under the torch (26 mm/s at the crown) they move at most 0.39 of a ripple a
// frame at 30 frames a second (0.2 at 60) and are seen to move forward, with the shaft; at 44 they moved 0.62 of a ripple
// a frame at 30 and were seen running backward. Their relief in the shader half stage 2's in slope, the light and shade
// the crescents make: 0.055 mm over 2.6 mm (stage 2: 0.06 over 1.4; correction round 0.006); their crescents' bow 0.45 of
// a ripple, about 1.2 mm at the crown, near the 1 mm they had)
// (steering-wow-20261221: 34 a seam, about 1.8 mm apart, one a dab, bowed and as deep as the mount's: seen close to, slowly turning; their
// shading fades by how fast they pass, rippleCrawl)
export const INSERT_FINE = Object.freeze({ ripples: 34, bow: 0.9, depth: 0.075, warp: Object.freeze([0.16, 2, 0.08, 5]), swell: 0.1 }), INSERT_STEPS = 360;
// (correction round: further along the oxide scale and greyer, as the owner's photograph shows them; each ripple's own
// change 0.3 of the mount's)
// (last look round: the owner asked that the bead itself change colour as it cools: its crown straw, bronze and a
// little purple (0.4, wandering along the seam over 9 ripples, wave), blue toward the toes (0.8), over the grey
// steel past them (the skirt), each ripple a little different (+-0.06, and +-0.03 more), its tints 1.4 times as strong
// (chroma) with 0.16 of its own grey over them (grey), so straw and bronze over grey steel, not brass (at chroma 2
// and grey 0.06 the crown read as brass; at 1.3 and 0.22 nearly grey again), wandering +-0.16; the crests'
// own lightening faint (0.01) since the shaft turns them past the eye; was base 0.5, across 0.35, grey 0.6, a flat
// lavender grey)
const INSERT_OXIDE = WELD_OXIDE;
// (the fix round, perf: axisFrame's point, its direction out from the axis worked out once for the points of a step, which share x)
const insertBeadAt = (seam) => {
  const { o, u, radial } = seam.frame; let at = NaN, out = null;
  return (x, [a, r]) => {
    if (x !== at) { at = x; out = radial(insertPhi(seam, x, 0)); }
    const l = (seam.s + seam.out * a) * MM, h = r * MM;
    return [o[0] + u[0] * l + out[0] * h, o[1] + u[1] * l + out[1] * h, o[2] + u[2] * l + out[2] * h];
  };
};
const INSERT_BEAD_SPEC = Object.freeze({ kind: 'weld', seams: INSERT_SEAMS, place: insertBeadAt, lay: (v, k) => weldLayAt('weld', v, k), ageX: (x) => x,
  order: (seam) => (seam.out < 0 ? [...INSERT_BEAD_S].reverse() : INSERT_BEAD_S), steps: INSERT_STEPS, length: INSERT_SEAM_MM, half: BEAD_M,
  fine: INSERT_FINE, seed: 5, section: insertSection, startReach: insertStartReach, ends: 2.2, nose: [0, 0], pool: POOL_SHAPE.weld, oxide: INSERT_OXIDE,
  // (last look round: the shaft's outside and the insert's neck past the toes, both radial, toeNormals)
  toeNormal: (seam, x) => seam.frame.radial(insertPhi(seam, x, 0)) });
const insertBeadSurface = beadSurface(INSERT_BEAD_SPEC);
export const insertBeadNormals = toeNormals(INSERT_BEAD_SPEC);
const INSERT_BEAD_PER = INSERT_STEPS * INSERT_BEAD_S.length + 2 * (INSERT_BEAD_S.length + 1), INSERT_BEAD_VERTICES = INSERT_SEAMS.length * INSERT_BEAD_PER;
const insertBeadKey = (pose) => {
  const v = Math.min(1 + INSERT_SEAMS.length, pose.channels?.weld || 0);
  return v > 1 && !pose.still && weldCooling(agesOf(pose, 'weld')) ? `${v},${pose.t}` : `${v},${pose.still ? 's' : ''}`;
};
const mountBeadIndex = () => beadIndex(MOUNT_BEAD_S, MOUNT_SEAMS.length, MOUNT_STEPS);
// Its state: the channel, and the time while any of it is still cooling.
const mountBeadKey = (pose) => {
  const v = Math.min(1 + MOUNT_SEAMS.length, pose.channels?.mount || 0);
  return v > 1 && !pose.still && weldCooling(mountAges(pose)) ? `${v},${pose.t}` : `${v},${pose.still ? 's' : ''}`;
};

// (the fix round, perf) What a weld's beads' points depend on, for the renderer: how far each seam is laid and its drop's swell under the arc. While they
// only cool, their colours and heat change and their points do not, and the renderer keeps their normals and bounds.
const beadShape = (B) => (pose) => { const v = pose.channels?.[B.kind] || 0; return B.seams.map((seam, k) => { const amount = B.lay(v, k), arc = pose.still ? 0 : arcOnSeam(B.kind, v, k);
  return `${amount}:${arc > 0 ? arc * dabAt(B.kind, k, amount, steadyOn(B.kind, v, k), 0.16) : 0}`; }).join(); };
const insertBeadShape = beadShape(INSERT_BEAD_SPEC), mountBeadShape = beadShape(MOUNT_BEAD_SPEC);

// The tint and the arc's light on the mount's own plate and tabs (the renderer's weld surface, on the plate's look): each
// seam's corner line, its gap and down directions, the stations' ages and how far each seam is laid, the tint's colours
// (TINT_LUT: TINT_STOPS' multiples of the steel and strengths at 32 steps from the toe out) and its widths on the plate
// and the tab (mm), the bead's legs; `on` fades it in and out with the beat. Only while the mount's channel runs.
// (the mount's own stops, quieter than the shaft's ribbons: a dark oxide grey at the toe, a faint blue, a little purple,
// bronze and straw fading to bare steel, closer to what mild steel shows beside a TIG fillet (REFERENCE_NOTES.md); the
// shaft's beat keeps TINT_STOPS)
// (held to the second round's limits for a temper colour on steel: no channel above 1.2 times the steel's, none more than
// 2.7 times another, the blue at most 1.6 times the red or green)
// (stage 2: less of a rainbow, as the reviewer and the references ask: each colour about half as saturated, the blue
// and the purple narrow bands (about 0.07 of the width each, were 0.14), the bronze and the straw wide (0.32 to 0.86);
// was grey 0.6, bronze-grey, blue [0.55, 0.64, 1.02] 0.8, purple [0.85, 0.6, 1.0] 0.72, bronze 0.72, straw to 0.82)
export const MOUNT_TINT_STOPS = Object.freeze([[0, [0.9, 0.89, 0.87], 0.5], [0.1, [0.82, 0.74, 0.66], 0.66], [0.18, [0.72, 0.77, 0.98], 0.7],
  [0.25, [0.9, 0.76, 0.92], 0.62], [0.34, [1.1, 0.86, 0.62], 0.76], [0.52, [1.16, 1.04, 0.72], 0.76], [0.72, [1.12, 1.06, 0.86], 0.5], [0.88, [1.04, 1.03, 0.97], 0.2], [1, [1, 1, 1], 0]]
  .map(([f, k, a]) => Object.freeze([f, Object.freeze(k), a])));
let tintLut = null;
export const tintLutOf = () => tintLut || (tintLut = (() => {
  const xs = MOUNT_TINT_STOPS.map((stop) => stop[0]);
  const curves = [0, 1, 2].map((c) => monotoneCubic(xs, MOUNT_TINT_STOPS.map((stop) => stop[1][c]))).concat(monotoneCubic(xs, MOUNT_TINT_STOPS.map((stop) => stop[2])));
  return Object.freeze(Array.from({ length: 32 }, (u, i) => curves.map((curve) => Math.max(0, curve(i / 31)))).flat());
})());
// The tint's reach (mm) on the plate and up the tab's inner face: both 3/16 in, so the fillet's heat runs about as far
// into each (was 7 on the tab)
export const MOUNT_TINT_WIDTH = Object.freeze([10, 10]);
const MOUNT_FIELD_SEAMS = Object.freeze(MOUNT_SEAMS.map((seam) => { const f = mountFrame(seam); return Object.freeze({ from: seam.from, to: seam.to, gap: f.gap, down: f.down }); }));
// (the fix round: the plate and the tabs past the seams' ends, their thickness, and the softness of their edges in the light; mm)
const MOUNT_EDGES = Object.freeze([1.25, 4.7, 0.42]);
export function mountWeldField(pose) {
  const v = pose.channels?.mount || 0;
  const on = smoothM(v) * (1 - smoothM(v - (1 + MOUNT_SEAMS.length)));
  if (!(on > 0)) return null;
  return { kind: 'mount', on, seams: pose.mountBy ? MOUNT_FIELD_SEAMS.map((seam) => seamCarried(pose.mountBy, seam)) : MOUNT_FIELD_SEAMS, ages: mountAges(pose), front: MOUNT_SEAMS.map((seam, k) => mountLayAt(v, k)), stations: CLOCK_STATIONS, unit: MM,
    length: MOUNT_SEAM_MM, lut: tintLutOf(), width: MOUNT_TINT_WIDTH, legs: MOUNT_LEG, cool: WELD_COOL, edges: MOUNT_EDGES, seat: pose.mountBy ? carriedPlace(pose.mountBy, SEATED) : SEATED, own: mountOwn(pose.channels) };
}
// (stage 2) The shaft's weld field, for the same weld surface on the shaft and its inserts (their look): each seam a ring
// round the shaft's axis (from: its centre on the end face; to: out along the axis; gap and down: the directions of its
// start and a quarter turn on, turned with the shaft), the ring's sizes (the corner's radius, the toes, the shaft's
// outside radius; mm) and the seams' span; on from the torch's way in to the next beat's first 0.7 s.
export const INSERT_TINT_WIDTH = Object.freeze([10, 7]);
// (correction round: the new bead's toes, INSERT_PROFILE: 0.5 mm down the shaft's outside, 3.25 mm up the neck)
const INSERT_RING = Object.freeze([INSERT_RIPPLE_CORNER_R, -INSERT_PROFILE.toes[0], INSERT_PROFILE.toes[1], INSERT_OD]);
export function insertWeldField(pose) {
  const c = pose.channels || {}, v = c.weld || 0;
  const on = (v >= 1 ? 1 : smoothM(Math.max(v, c.weldTorch || 0))) * (1 - smoothM(v - (1 + INSERT_SEAMS.length)));
  if (!(on > 0)) return null;
  const roll = pose.roll || 0;
  const seams = INSERT_SEAMS.map((seam) => {
    const f = seam.frame, own = f.point(seam.s, 0, 0);
    return seamCarried(pose.shaftBy, { from: own, to: vAdd(own, vScale(f.u, seam.out * 10 * MM)), gap: f.radial(seam.start + roll), down: f.radial(seam.start + roll + Math.PI / 2) });
  });
  return { kind: 'weld', on, seams, ages: agesOf(pose, 'weld'), front: INSERT_SEAMS.map((seam, k) => weldLayAt('weld', v, k)), stations: CLOCK_STATIONS, unit: MM,
    length: INSERT_SEAM_MM, lut: tintLutOf(), width: INSERT_TINT_WIDTH, cool: WELD_COOL, ring: INSERT_RING, span: INSERT_SPAN, crawl: rippleCrawl(pose, 'weld', INSERT_SEAMS.length), seat: shaftSeat(pose), own: shaftOwn(c), spin: teethCalm(pose) };
}
// (correction round) The shaft's ripples while it turns under the torch: their fine shading (the bead's shader) moves
// past the eye at about 19 ripples a second, more than half a ripple a frame at 30 frames a second, so it would crawl and
// strobe. The shaft turns at a steady speed while each seam is laid (rollOf: from the arc's first station to its last)
// and not at all otherwise, so the ripples' contrast is faded to RIPPLE_CRAWL.keep of itself while it turns, in over the
// `before` s before a seam starts and back over the `after` s after it ends: a pure function of the tour's time (the
// weld's clock), full in a still and at the hold. 1 (no fade) when not turning; the mount does not turn.
// (last look round: 0.4 of itself while turning, was 0.08, so the bead is seen rippled as it is laid; INSERT_FINE's
// coarser spacing keeps it from running backward at 30 frames a second)
// (steering-wow-20261221: by how fast they pass, not by whether it turns: full up to `slow` ripples a second, faded to `keep` by `fast`, where
// a frame moves them a third of a ripple and more)
export const RIPPLE_CRAWL = Object.freeze({ keep: 0.3, slow: 8, fast: 16 });
function rippleCrawl(pose, kind, seams) {
  const at = pose.channelsAt, v = pose.channels?.[kind] || 0;
  if (pose.still || typeof at !== 'function' || !(v > 1) || !(v < 1 + seams)) return 1;
  const h = 1 / 60, k = WELD_ORDER[kind][Math.min(seams - 1, Math.floor(v - 1))], read = (t) => weldLayAt(kind, at(t)?.[kind] || 0, k);
  const rate = Math.abs(read(pose.t + h) - read(pose.t - h)) / (2 * h) * (kind === 'mount' ? MOUNT_FINE : INSERT_FINE).ripples;
  return 1 - (1 - RIPPLE_CRAWL.keep) * smoothM((rate - RIPPLE_CRAWL.slow) / (RIPPLE_CRAWL.fast - RIPPLE_CRAWL.slow));
}
// process-20261222: the splined ends' teeth as the shaft turns under the arc: near the eye their lit and shaded sides pass ten times a second and more,
// a flicker. While it turns their shading goes TEETH_CALM.most of the way to that of the round they stand on, by how fast it turns (turns a
// second), and comes back as it stops; a still shows them plain.
const TEETH_CALM = Object.freeze({ most: 0.68, slow: 0.1, fast: 0.42, over: 0.18 });
function teethCalm(pose) {
  const at = pose.channelsAt;
  if (pose.still || typeof at !== 'function' || !(pose.channels?.weldStand >= 2 && pose.channels.weldStand < 3)) return 0;
  // (turns laid by a moment, over both joints; its speed is taken over `over` s each way, so the shading comes and goes with no step)
  const laid = (t) => { const v = at(t)?.weld || 0; return WELD_ORDER.weld.reduce((sum, k) => sum + (v > 1 ? weldLayAt('weld', v, k) : 0), 0); };
  const h = TEETH_CALM.over / 3, L = Array.from({ length: 7 }, (unused, i) => laid(pose.t + (i - 3) * h));
  const calm = [1, 2, 3, 3, 2, 1].reduce((sum, w, i) => sum + w * smoothM((Math.abs(L[i + 1] - L[i]) / h - TEETH_CALM.slow) / (TEETH_CALM.fast - TEETH_CALM.slow)), 0) / 12;
  return TEETH_CALM.most * calm;
}
// The exposure's dip while the arc burns (the arc reads as bright on the white page): up to ARC_DIM, in over 0.35 s as it
// strikes and out over 0.4 s after it stops (two dips per beat, no flashes).
// (steering-wow-20261221: 0.2, was 0.34: the close view's dark steel is the contrast now)
// (the fix round: 0.1, so the steel round the weld keeps its sheen)
export const ARC_DIM = 0.1;
function arcDim(pose, kind, seams) {
  const times = pose.still ? null : passTimes(pose, kind, seams);
  if (!times) return 0;
  let dim = 0;
  for (let k = 0; k < seams; k++) {
    const t0 = times[k * CLOCK_N], t1 = times[k * CLOCK_N + CLOCK_STATIONS];
    if (!(t0 <= pose.t + 0.05)) continue;
    dim = Math.max(dim, smoothM((pose.t - t0 + 0.06) / 0.35) * (1 - smoothM((pose.t - (Number.isFinite(t1) ? t1 : Infinity)) / 0.4)));
  }
  return ARC_DIM * dim;
}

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
    // (realism-20261217: the mount's torch is on its way in before its channel starts, mountTorch; stage 2: and the
    // shaft's, weldTorch)
    if (!(v > 0) && !(kind === 'mount' && (c.mountTorch || 0) > 0 && !((c.weld || 0) > 0)) && !(kind === 'weld' && (c.weldTorch || 0) > 0)) continue;
    const J = TIG[kind], insert = kind === 'weld', seams = J.seams, along = J.at, corner = J.corner;
    const at = mountTorchAt(v, c[J.torch] ?? 1, J), seam = seams[at.k], place = along(seam, at.roll), e = 1e-3;
    const travel = vNorm(vSub(place(Math.min(1, at.x + e), corner), place(Math.max(0, at.x - e), corner)));
    const normal = at.normal;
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
// (realism-20261217: on the mount, the arc's light is a real light in the shaders of the plate, the tabs, the bead,
// the torch and the rod: a cool white, as an arc is (its colour and the pool's orange: REFERENCE_NOTES.md), bright
// within a few millimetres and reaching 30 mm, with the pool's own orange light beside it (ARC_POOL_LIGHT); the
// shaft's seams keep the machining-20261216 warm light and its overlay)
// (stage 2: the shaft's seams as the mount's, the same real light and the pool's; was warm, radius 4.5, reach 18)
export const ARC_LIGHT = Object.freeze({ color: Object.freeze([1.5, 1.08, 0.7]), weld: Object.freeze({ radius: 4, reach: 30, gain: 5, color: Object.freeze([1.08, 1.12, 1.24]) }),
  mount: Object.freeze({ radius: 4, reach: 30, gain: 5, color: Object.freeze([1.08, 1.12, 1.24]) }) });
// (correction round: the pool's light a warm white, gain 1.4, was orange [1, 0.42, 0.12] at 2.2, which ringed the pool
// with orange on the faces round it and on the mirror of the liquid)
export const ARC_POOL_LIGHT = Object.freeze({ color: Object.freeze([1, 0.8, 0.56]), gain: 1.7, radius: 2.4, reach: 12 });
export function arcOf(c, t = 0) {
  const weld = weldAt(c);
  if (!weld || !(weld.arc > 0.02)) return null;
  const light = ARC_LIGHT[weld.kind];
  // (on the mount the light is steady: its unsteadiness is in the arc's core alone, not over the whole plate)
  return { kind: weld.kind, position: vAdd(weld.tip, vScale(weld.direction, 0.7 * MM)), strength: weld.arc * (light.gain ? light.gain : arcFlicker(t)), unit: MM,
    radius: light.radius, reach: light.reach, color: light.color || ARC_LIGHT.color, level: weld.arc * arcFlicker(t),
    ...(weld.kind === 'mount' || weld.kind === 'weld' ? { pool: { position: vAdd(weld.tip, vScale(weld.normal, 0.3 * MM)), strength: weld.arc * ARC_POOL_LIGHT.gain, color: ARC_POOL_LIGHT.color,
      radius: ARC_POOL_LIGHT.radius, reach: ARC_POOL_LIGHT.reach } } : {}) };
}
// (steering-wow-20261221) The arc's two ends for the renderer (its mirror image in the pool, the tungsten's glow) and the filler rod in its light:
// with the tungsten's heat, `hot`, 1 while it burns and dying over half a second after it stops.
function arcEndsOf(pose) {
  const c = pose.channels || {}, weld = weldAt(c);
  if (!weld || !(weld.far < TORCH_FAR - 1e-6)) return null;
  let hot = weld.arc;
  if (!pose.still && hot < 1 && (weld.p > WELD_PACE[weld.kind][weld.k].to || weld.crossing)) {
    const ages = agesOf(pose, weld.kind), last = ages.filter((age, i) => i % CLOCK_N === CLOCK_STATIONS && age >= 0).reduce((least, age) => Math.min(least, age), Infinity);
    hot = Math.max(hot, Number.isFinite(last) ? Math.exp(-((last / 0.42) ** 1.4)) : 0);
  }
  const rod = kitRodPlace(c), out = rod.visible ? rotateByQuaternion([0, 0, 1], rod.quaternion) : null;
  // (the fix round: the pool's light on the plates warms and dies with the crater after the arc is out)
  const J = TIG[weld.kind], firstSeam = WELD_ORDER[weld.kind][0], at = weld.crossing ? J.at(J.seams[firstSeam], J.roll ? J.roll(weld.v, firstSeam) : 0)(1, J.corner) : weld.tip, glow = 0.9 * hot;
  const pool = hot > 0.01 ? { position: vAdd(at, vScale(weld.normal, 0.3 * MM)), strength: Math.max(weld.arc * ARC_POOL_LIGHT.gain, glow), color: vLerp([1, 0.36, 0.1], ARC_POOL_LIGHT.color, weld.arc), radius: ARC_POOL_LIGHT.radius, reach: ARC_POOL_LIGHT.reach } : null;
  return { foot: weld.tip, top: weld.position, hot, pool, unit: MM, rod: rod.visible ? { a: vAdd(rod.position, vScale(out, 0.8 * MM)), b: vAdd(rod.position, vScale(out, 40 * MM)), radius: ROD[weld.kind].radius } : null };
}
// realism-20261217: the rack mount's own torch, tungsten, arc, glare and pool (the shaft's seams keep the parts above).
// (stage 2: and the shaft's seams too, weld and weldTorch; the parts above are no longer drawn)
const onMount = (c) => (c.weld || 0) > 0 || (c.weldTorch || 0) > 0 || (c.mount || 0) > 0 || (c.mountTorch || 0) > 0;
// The torch turned so its handle runs back against the travel and a little out of the corner, away from the plate and
// the tab (the welder's hand behind the torch).
// (realism-20261217: always opaque; it is drawn while it is in the picture, mountTorchAt)
function mountTorchPlace(c) {
  const jig = c.jig > 0 ? jigTorch(c) : null;
  if (jig) return { visible: true, position: vAdd(jig.tip, vScale(jig.direction, 2 * MM)), quaternion: basisZ(jig.direction, jig.handle) };
  if (!onMount(c)) return { visible: false };
  const weld = weldAt(c);
  if (!weld || !(weld.far < TORCH_FAR - 1e-6)) return { visible: false };
  // (stage 2: on the shaft, turning under it, the handle runs away from the camera's side and out over the insert, so
  // the torch is seen side on and its hose leaves the picture behind it, not across the shaft)
  const handle = weld.hand ? weld.hand : weld.insert ? vAdd(weld.travel, [0, 0, 0.8]) : vAdd(vScale(weld.travel, -1), vScale(weld.normal, 0.35));
  return { visible: true, position: weld.position, quaternion: basisZ(weld.direction, handle) };
}
function mountArcPlace(c) {
  const jig = c.jig > 0 ? jigTorch(c) : null;
  if (jig) return jig.arc > 0.02 ? { visible: true, position: jig.tip, quaternion: jig.quaternion, scale: [Math.sqrt(jig.arc), Math.sqrt(jig.arc), 1] } : { visible: false };
  if (!onMount(c)) return { visible: false };
  const weld = weldAt(c);
  if (!weld || !(weld.arc > 0.02)) return { visible: false };
  const w = Math.sqrt(weld.arc);
  return { visible: true, position: weld.tip, quaternion: weld.quaternion, scale: [w, w, 1] };
}
// The glare's middle 1.5 mm up the arc, near the tungsten's point; its halo 8 mm round (it is faint past 4).
// (steering-wow-20261221: 3.4 mm, was 8, and faint: the light in the gas close round the arc, no glare over the picture)
export const GLARE_RADIUS = 3.4;
function mountGlarePlace(c) {
  const jig = c.jig > 0 ? jigTorch(c) : null;
  if (jig) { const r = GLARE_RADIUS * (0.55 + 0.45 * jig.arc); return jig.arc > 0.02 ? { visible: true, position: vAdd(jig.tip, vScale(jig.direction, 1.1 * MM)), quaternion: [0, 0, 0, 1], scale: [r, r, r] } : { visible: false }; }
  if (!onMount(c)) return { visible: false };
  const weld = weldAt(c);
  if (!weld || !(weld.arc > 0.02)) return { visible: false };
  const r = GLARE_RADIUS * (0.55 + 0.45 * weld.arc);
  return { visible: true, position: vAdd(weld.tip, vScale(weld.direction, 1.1 * MM)), quaternion: [0, 0, 0, 1], scale: [r, r, r] };
}
// The filler rod: fed from the leading side at a low angle (20 degrees off the joint, in the plane of the travel and
// the crown's normal), opposite the torch; its tip dabs into the pool's leading edge every fourth ripple and backs off
// between, and away while the arc is off and toward a seam's end; it gets shorter as the beads are laid (it is used
// up) and comes and goes with the torch. 1.6 mm across for the shaft's seams, 2.4 mm for the mount's.
// (realism-20261217: on the mount 1/16 in rod, 1.6 mm across, was 2.4, the size the references use with a 1/16 in
// tungsten; it dabs once for each ripple, the ripple it makes, and its tip balls a little as it melts; its rise above
// the crown is less, the arc's point now being on the crown)
// (stage 2: the shaft's seams as the mount's, its dabs INSERT_DABS a seam)
const ROD = Object.freeze({ weld: Object.freeze({ radius: 0.8, length: [46, 32], rise: 0.1, every: 1 }), mount: Object.freeze({ radius: 0.8, length: [50, 35], rise: -0.1, every: 1, away: 2.6 }),
  angle: 20 * DEG, lead: 1.15, rise: 0.6 });
// (the fix round: held where it is seen to feed the pool and leaves by the stage's top, clear of the words: on the mount ahead of the pool and up out
// of the corner between the two plates; on the shaft ahead of the pool and up along the tube)
// (process-20261222: HOLD's rod, by seam)
const rodAxisOf = (weld) => TIG[weld.kind].rod(weld.seam);
export function fillerRodAt(c = {}) {
  const weld = weldAt(c);
  if (!weld || !(weld.opacity > 0)) return null;
  if (!(weld.far < TORCH_FAR - 1e-6)) return null;
  // (realism-20261217: on the mount the rod dabs MOUNT_DABS times a seam, its own count, not the bead's fine ripples)
  const size = ROD[weld.kind];
  const axis = rodAxisOf(weld);
  // (steering-wow-20261221: one dab a ripple, dabAt: in to the pool's leading edge and 2.6 mm back out along itself)
  const dab = weld.crossing ? 0 : weld.arc * dabAt(weld.kind, weld.k, weld.x, weld.p);
  const end = weld.crossing ? 1 - weld.cross : smoothM((weld.x - 0.86) / 0.1), back = 2.6 * (1 - dab) + 8 * (1 - weld.arc) + 4 * end;
  let tip = vAdd(vAdd(vAdd(weld.tip, vScale(weld.travel, ROD.lead * MM)), vScale(weld.normal, ((size.rise ?? ROD.rise) + 1.5 * end) * MM)), vScale(axis, back * MM));
  // (realism-20261217: on the mount the rod goes with the torch, lifted and carried in and out by the same hand-like
  // moves, not faded: its tip moved as the torch is moved off its working place)
  // (stage 2: and on the way out it goes faster than the torch, 1.8 times as far, so it leaves the picture with it, not
  // after it)
  // (process-20261222: lifted off with the torch by its standoff, off the metal; and away along itself, as a hand draws it back; on the mount,
  // where it lies nearly along the line of sight, further, so the two come and go together in the picture)
  const off = weld.insert ? weld.seam.frame.radial(insertPhi(weld.seam, weld.x, weld.roll || 0)) : weld.normal;
  tip = vAdd(tip, vAdd(vScale(off, 0.5 * (weld.lift || 0) * MM), vScale(axis, (size.away ?? 1.3) * (weld.far || 0) * MM)));
  const used = weld.seams.reduce((sum, seam, k) => sum + weldLayAt(weld.kind, weld.v, k), 0) / weld.seams.length;
  return { kind: weld.kind, tip, axis, normal: weld.normal, length: size.length[0] + (size.length[1] - size.length[0]) * used, radius: size.radius,
    heat: weld.arc * (0.45 + 0.5 * dab), opacity: 1, dab, used };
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
  // (realism-20261217, stage 2: the cut end's cap faces out of the rod, so it is drawn: it was wound facing in, culled,
  // and the rod's end looked like a hollow tube's)
  const cap = ROD_RINGS.length * n, last = (ROD_RINGS.length - 1) * n;
  for (let k = 0; k < n; k++) index.push(cap, last + k, last + (k + 1) % n);
  return new Uint32Array(index);
}
function rodPositions(pose, out, attributes = null) {
  const rod = fillerRodAt(pose.channels || {}), heat = attributes?.tourHeat?.array;
  if (!rod) { out.fill(0); if (heat) heat.fill(0); return out; }
  const b1 = vNorm(vCross(rod.axis, rod.normal)), b2 = vCross(rod.axis, b1);
  // (realism-20261217: on the mount the melting tip swells into a small ball, up to a fifth wider, and the heat runs
  // 2.5 mm up the rod, was 1 mm)
  const mount = rod.kind === 'mount' || rod.kind === 'weld', ball = mount ? 0.2 * rod.heat : 0, warm = mount ? 2.5 : 1;
  let o = 0, h = 0;
  ROD_RINGS.forEach(([z0, f], i) => {
    const z = i >= ROD_RINGS.length - 2 ? rod.length + z0 : z0, r = rod.radius * f * (1 + (z < 1.2 ? ball * Math.sin(Math.PI * Math.min(1, z / 1.2)) * 1.6 : 0));
    const centre = vAdd(rod.tip, vScale(rod.axis, z * MM));
    for (let k = 0; k < ROD_SEGMENTS; k++) {
      const a = 2 * Math.PI * k / ROD_SEGMENTS, p = vAdd(centre, vAdd(vScale(b1, r * Math.cos(a) * MM), vScale(b2, r * Math.sin(a) * MM)));
      out[o++] = p[0]; out[o++] = p[1]; out[o++] = p[2];
      if (heat) heat[h++] = z < warm ? rod.heat * (1 - z / warm) ** (mount ? 1.6 : 1.2) : 0;
    }
  });
  const end = vAdd(rod.tip, vScale(rod.axis, rod.length * MM));
  out[o++] = end[0]; out[o++] = end[1]; out[o++] = end[2];
  if (heat) heat[h++] = 0;
  return out;
}
function rodPlace(c) {
  const rod = fillerRodAt(c);
  return rod ? { visible: true } : { visible: false };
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
// The arc's light on the faces round the joint (the model's own parts, which the renderer's arc light does not reach):
// added over them, each point's light from its distance to the arc and how squarely it faces it, warm, nothing past the
// light's reach (18 mm on the shaft; 6 mm on the mount, which keeps it off the plate's hole).
const INSERT_LIGHT = ribbonLayout(INSERT_SEAMS, insertFace, [[0, 0.5, 1, 1.5, 2, 3, 4, 5, 6.5, 8, 10, 12, 14, 16, 18, 20], [0, 0.4, 0.88, 1.5, 2.2, 3, 4, 5, 6.5, 8, 9]], 97, 0.07);
const MOUNT_LIGHT = ribbonLayout(MOUNT_SEAMS, mountFace, [[0, 0.4, 0.8, 1.3, 1.8, 2.3, 2.8], [0, 0.4, 0.8, 1.2, 1.6, 2, 2.3]], 49, 0.07);
export function arcLightAt(arc, point, normal) {
  const L = vSub(arc.position, point), length = Math.hypot(...L), mm = length / MM;
  if (!(length > 0) || mm >= arc.reach) return 0;
  const nl = Math.max(0, vDot(normal, L) / length);
  return arc.strength * nl / (1 + (mm / arc.radius) ** 2) * (1 - smoothM((mm - 0.6 * arc.reach) / (0.4 * arc.reach)));
}
// (for the tests: the ribbons)
export const WELD_RIBBONS = Object.freeze({ insertTint: INSERT_TINT, mountTint: MOUNT_TINT, insertLight: INSERT_LIGHT, mountLight: MOUNT_LIGHT });

// ---- the chapter's parts, as the renderer builds them ----
// Each part's place gives its pose from the chapter channels: visible, opacity, and for the tools where they are.
// (2026-12-15: and the fatigue beat's, which shows the two cross screws in the Design chapter)
// (realism-20261217, stage 2: and the TIG torches' way in and out, mountTorch and weldTorch)
const CHANNELS = Object.freeze(['lathe', 'mill', 'cage', 'weld', 'mount', 'fatigue', 'mountTorch', 'weldTorch', 'weldStand', 'mountStand',
  // (steering-wow-20261221: how each machine comes, holds the work and goes, and its spindle's turns: LATHE_STAGE below)
  'latheSet', 'latheBar', 'latheTurns', 'millSet', 'millTool', 'cageSet', 'cageTurns', 'cageChange',
  // (the fix round: the steering leaving the lower shaft, and where the finished shaft stands as the view leaves it for the next machine: HAND_OVERS)
  'apart', 'aside',
  // (steering-process-20261222: 1, the machine's castings are left out and only what holds and cuts the work is drawn: workOnly below)
  // (and the shaft's change of ends, in the picture: shaftChange below)
  // (its second round: how far what stands away from the cut has gone into the page's white: receding and castingFade below)
  'workOnly', 'latheChange', 'recede',
  // (guides-polish-20261222: how far off its work each of the lathes' tools is: OFF below)
  'toolOff', 'quillOff', 'barOff',
  // (steering-goals-20261227: the free play, half its range in degrees, that the wheel turns through before the rack moves: FREE_PLAY)
  'play',
  // (steering-mk7-20270110: how much of the Mk.7 steering, and of its lower joint, is in the picture; its shaft see-through; its screws sheared;
  // and how far the Mk.8 cross screws are kept out of the picture while that joint has it)
  'mk7', 'mk7Joint', 'mk7Clear', 'mk7Slip', 'mk7Stage',
  // (steering-jig-20270115: the upper cage in its welding jig: that beat's own seconds)
  'jig']);
// ---- the work leads (steering-process-20261222; agent decisions on the owner's words: show the process, not the machine) ----
// The machining beats open on a look at the machine and are then about the work: with the channel workOnly at 1 the lathe's headstock, bed,
// saddle and tailstock are not drawn, only the chuck and its jaws, the live centre, the tools in their holders and post. It changes to 1 at
// an instant in which all four have gone into the white (castingFade), so nothing is seen to go. (Between 0 and 1, the cage's beat: the
// castings stand round the work's own gear, cageRides.) The mill's table stays under its V-blocks.
const workOnly = (c) => (c.workOnly || 0) >= 1;
// (its third round, agent decisions on the owner's word that the lathe and the mill may be shown a little more: what holds and what cuts keeps its own
// colour, steel, black jaws, a dark post, grey V-blocks; it had gone near white. RECEDE, mm from its own place: only what lies beyond the first softens,
// and would be white at the second. It comes on while the view closes on the work, channel recede to 1.)
const RECEDE = Object.freeze({ chuck: Object.freeze([80, 210]), tool: Object.freeze([240, 420]), centre: Object.freeze([40, 160]), drill: Object.freeze([80, 220]), bar: Object.freeze([60, 200]),
  // (the cage's cuts are seen along the slide, not across it: there it softens sooner, so the work leads)
  cageTool: Object.freeze([160, 310]),
  // (the mill's: each V-block and clamp round the shaft where it holds it, its cutter and its drill round their own tips)
  hold: Object.freeze([40, 160]), cutter: Object.freeze([40, 130]), bit: Object.freeze([40, 130]) });
const receding = (c, focus, [near, far]) => { const k = 40 * (1 - smoothM(c.recede || 0)) + 1; return { focus, near: near * k * MM, far: far * k * MM, presence: 1 }; };
// (The castings round the work: whole and solid through the look at the machine; as the view closes in, their far ends go into the page's white first, before they
// would come under the words, and the white closes in on the work, `from` to `to`, mm from it; past recede 1, to 2, what is left of them goes. The lathe leaves nothing behind
// the chuck; the mill keeps the table under its V-blocks and its spindle over them.)
// (`cage`: the headstock's `from` in the cage's beat, whose words come up beside it from 0.9 s: its far end is the first to go)
// (the mill slides in out of the same white and has its colour as it stops: at full strength its cables, slots and handwheel, crossing the picture in under a second, flickered)
// (`gone`: it is not drawn from recede 1 on, all of it white by then: the headstock, whose chuck is smaller than its kit's and whose carriage comes up to it, and the mill's column)
const CASTINGS = Object.freeze({ lathe: Object.freeze({ from: Object.freeze([900, 1500]), to: Object.freeze([70, 190]) }), headstock: Object.freeze({ from: Object.freeze([900, 1500]), cage: Object.freeze([720, 1150]), to: Object.freeze([60, 160]), gone: true }),
  table: Object.freeze({ from: Object.freeze([1500, 2400]), to: Object.freeze([70, 200]) }), column: Object.freeze({ from: Object.freeze([1500, 2400]), to: Object.freeze([40, 150]), gone: true }), head: Object.freeze({ from: Object.freeze([1500, 2400]), to: Object.freeze([200, 420]) }) });
const castingFade = (c, focus, { from, to }) => { const on = smoothM(c.recede || 0), at = (k) => from[k] * (to[k] / from[k]) ** on * MM; return { focus, near: at(0), far: at(1), presence: (1 - smoothM((c.recede || 0) - 1)) * (c.millSet >= 1 && c.millSet < 2 ? smoothM((c.millSet - 1.45) / 0.5) : 1) }; };
// (where the work is, by the machine: the lathe's at the tool's end of the bar, so its headstock is the first to go)
// (the mill's table and column from the table's own top under the first V-block, so its slots' floors keep the tone of the table beside them)
const castingFocus = (stand) => (stand.startsWith('made-cage') ? MADE_FRAMES.cage.point(100) : !stand.startsWith('made-mill') ? MADE_FRAMES.shaft.point(112)
  : stand.startsWith('made-mill-head') ? MADE_FRAMES.shaft.point(14) : vAdd(MADE_FRAMES.shaft.point(14), vScale(MILL_UP, -V_BLOCK.table * MM)));
// ---- the shaft's lathe on the stage (steering-wow-20261221; agent decisions) ----
// latheSet: 0 away; 1 below the stage; 2 risen, LATHE_STAGE.back mm short of the bar with its jaws open; 3 on the bar, its
// jaws closed; 4 the second setup, the bar held by its other end (the change is made out of the picture, the camera on
// the shaft's shoulder), to 4.4 its jaws open and it backs off the shaft with its tailstock run back, to 5 it sinks away. latheBar: how far the bar is from its place (mm along its
// axis: it slides in over the finished shaft). latheTurns: the spindle's turns. A pose without them (a test's channel
// alone) keeps the machine as the channel `lathe` staged it before.
// (the fix round: and 3.5 to 4, the second setup reaches the shaft's turned end, LATHE_STAGE.reach mm short of it with its
// jaws open and its tailstock still run back; the jaws close at 4)
const LATHE_STAGE = Object.freeze({ drop: 1080, sink: 1000, back: 22, open: 7, clear: 52, reach: 74 });
// ---- the shaft's change of ends, in the picture (steering-process-20261222; agent decisions) ----
// latheChange: to 1 the jaws let the bar go (its live centre and its turning tool have left by the picture's right side before); to 2 it is drawn SHAFT_CHANGE.out mm off along the spindle's
// line; to 3 it is turned end for end in the picture's plane, in the clear; to 4 it goes back in, held by the end that was turned; to 5 the
// jaws close on it. So the chuck keeps its place and the free end is again the one to the right, where the tool, and then the drill,
// come to it (each end is drilled in its turn). To 6 the jaws open again; to 7 it is drawn off; to 8 it is turned on the same way, to the model's own place, while the chuck
// sinks out of the picture. Everything the second setup works with is told in the shaft's own frame and turned with it.
const SHAFT_CHANGE = Object.freeze({ centre: (2 + 126 + 1.5) / 2, out: 24, waits: 74, sink: 1000 });
const between = (x, a, b) => clampM((x - a) / (b - a));
// ---- the lathes' tools coming and going (guides-polish-20261222; agent decisions) ----
// Each crossed the picture in one to three frames. Now three channels say how far off its work a tool is, 0 at its cut to 1 out of the picture
// at every stage's size, each reached in 0.3 to 0.6 s: it slows onto the work ('stop') and gathers speed away from it ('start'). toolOff, the
// turning tool: the cross slide takes it straight out, OFF.shaft[1] or OFF.cage[1] mm, and clear of the bar the carriage runs back along the bed,
// to OFF's first number (mm along the work's axis). The cage's goes by the cross slide nearly all the way: its castings then slide along their
// own lines, and less of the picture flickers than when the carriage carries them across it. quillOff, what the tailstock holds (the live centre,
// then a drill), and barOff, a boring bar: along the spindle's line alone, OFF.line mm. No cut is shorter (the cage's seats are bored 0.07 s
// later, for the drill and the cross slide to be out first): a tool leaves as its cut ends and has come as the next one bites.
const OFF = Object.freeze({ shaft: Object.freeze([290, 60, 0.4]), cage: Object.freeze([40, 260, 1]), line: 170 });
const toolGoes = (off, s, [far, out, over]) => ({ s: s + (far - s) * clampM((off - 0.15) / 0.85) ** 1.5, out: out * smoothM(off / over) });
// (an operation's own path from its cut's start to its end, without its park)
const cutOnly = (v, k) => Math.min(1 + k + 0.8, Math.max(1 + k + 0.2, v));
function shaftChange(c) {
  const X = c.latheChange || 0;
  if (!(X > 0)) return null;
  return {
    setup: X < 2.5 ? 1 : 2, X,
    open: X < 5 ? smoothM(X) * (1 - smoothM(X - 4)) : smoothM(X - 5),
    out: X < 5 ? smoothM(between(X, 1, 2.1)) * (1 - smoothM(between(X, 2.9, 4))) : smoothM(between(X, 6, 7)) * (1 - smoothM(between(X, 7.1, 8))),
    turn: X < 5 ? smoothM(between(X, 1.75, 3.25)) : 1 + smoothM(between(X, 6.6, 8)),
    sink: clampM(between(X, 6.6, 7.8)) ** 2,
  };
}
// A thing of the shaft's own frame as the change has it: turned about the upright through the shaft's middle, and drawn off.
const shaftTurnedBy = (halfTurns, off) => {
  // (its second round: about the line from the front, so it swings round like a clock's hand, its length always seen; about the upright it pointed at the viewer)
  const frame = SHAFT_TURN.frame, front = vCross(frame.u, LATHE_UP.get(SHAFT_TURN)), centre = frame.point(SHAFT_CHANGE.centre), a = Math.PI * halfTurns / 2, sine = Math.sin(a), q = [front[0] * sine, front[1] * sine, front[2] * sine, Math.cos(a)];
  return { q, dir: (d) => rotateByQuaternion(d, q), point: (p) => vAdd(vAdd(rotateByQuaternion(vSub(p, centre), q), centre), vScale(frame.u, off * MM)) };
};
// The second setup's own turn (its works are told where the shaft stands in the model).
let secondSetup = null;
const SECOND_SETUP = () => (secondSetup ||= shaftTurnedBy(1, 0));
// A machine arriving: past its place by a little, then back onto it (its weight).
const arrive = (x, k = 0.55) => { const y = clampM(x) - 1; return 1 + (k + 1) * y * y * y + k * y * y; };
const stageAt = (value, stage) => {
  if (!(value >= 1) || value >= 5) return null;
  if (value >= 3.5 && value < 4) { const come = smoothM((value - 3.5) / 0.36); return { setup: 2, away: 0.62 * (1 - smoothM((value - 3.56) / 0.44)), up: 0, along: stage.reach * (1 - come), open: 1 - smoothM((value - 3.84) / 0.15) }; }
  return { setup: value < 3.5 ? 1 : 2, away: 1.12 * clampM((value - 4) / 0.9), up: -stage.drop * (1 - arrive(value - 1)) - stage.sink * clampM((value - 4.4) / 0.6) ** 2, along: -stage.back * (1 - clampM(value - 2)) + stage.back * smoothM((value - 4.1) / 0.35), open: 1 - smoothM((value - 2.45) / 0.55) + smoothM((value - 4) / 0.2) };
};
// The mill on the stage: millSet 0 away; 1 to 3 its table rises, MILL_STAGE.traverse mm along past the shaft's end, then
// traverses back, the shaft running in through the open stirrups into the V-blocks, as the head comes down and the screws close;
// 4 away (out of the picture). millTool: 0 the end mill; to 1 its head runs up out of the picture; to 2 the drill comes down; to 3 it goes up again.
// (the fix round: the machine is one object throughout: millSet 1 to 2 it slides in whole along its table's own axis, its stirrups
// passing along the shaft with their screws up; to 3 the screws come down; 4 to 4.25 they go up again, and to 5 it slides away
// as it came. Its tools change by the head's going up, millTool.)
// (guides-polish-20261222: 60 mm, not 95: past the stage's top at every size, 24 to 48 mm over the shaft then, so more of its way is seen; `away`, 110 mm,
// as the drill goes for good: the view draws back to the whole shaft meanwhile, and once up there it is not drawn, or a tall phone saw it again)
const MILL_STAGE = Object.freeze({ slide: 1700, change: 60, away: 110, up: 26 });
function millStage(c) {
  const S = c.millSet;
  if (S === undefined) return undefined;
  if (!(S >= 1) || S >= 5) return null;
  const T = c.millTool || 0, gone = clampM((S - 4.2) / 0.8);
  return { up: 0, along: MILL_STAGE.slide * (S < 2 ? 2 - S : gone * gone), open: S < 4 ? 1 - smoothM(S - 2) : smoothM((S - 4) / 0.25), head: 0,
    // (steering-process-20261222: it comes drawn up, clear of the shaft's end, and is brought down as the screws close)
    cutter: T < 1 ? MILL_STAGE.change * T * T + (S < 3 ? MILL_STAGE.up * (1 - smoothM(S - 2)) : 0) : null, drill: T >= 1 && T < 3 ? (T < 2 ? MILL_STAGE.change : MILL_STAGE.away) * (2 - T) * (2 - T) : null,
    // (guides-polish-20261222: as the table goes from under it, the spindle stays on its own line; the drill was carried off with the table)
    beside: S < 4 ? 1 : 0 };
}
// The cage's lathe on the stage: cageSet below 2 away; 2 on the blank, its jaws closed; to 2.9 its tailstock, the drill in it and
// its carriage run back along the bed; 3 the second setup, the cage held by its turned end; 4 to 4.25 its jaws open, and it draws
// back off the finished cage; to 5 the cage is lifted away from it (the cage keeps the model's place, the view stays with it, and
// the machine drops out of the picture, gathering speed to the last, so nothing of it is left standing there). cageTurns: the spindle's turns.
// cageChange (the integration round), the change of ends in the picture: to 1 the jaws open; to 2 the cage is drawn off along the
// spindle's line, out of the picture (where, unseen, the first seat is bored and the other end faced and chamfered); to 3 it comes
// back, is turned end for end in the clear and goes into the jaws; to 4 they close on it. The machine comes CAGE_STAGE.shift mm on
// meanwhile (the second setup holds the cage that much deeper; the view goes with it). The carriage is back with the boring bar at 5.
const CAGE_STAGE = Object.freeze({ drop: 1200, back: 46, open: 6, retract: 30, bar: 45, tail: 300, off: 330, clear: 64, carriage: 250, shift: 2 * CAGE_MIDDLE - 28 - (CAGE_TURN.s0 + 2) });
function cageStage(c) {
  const S = c.cageSet;
  if (S === undefined) return undefined;
  if (!(S >= 2) || S >= 5) return null;
  const off = smoothM((S - 4.2) / 0.4), fall = clampM((S - 4.35) / 0.65), X = c.cageChange || 0, setup = S < 3 ? 1 : 2, back = smoothM((S - 2) / 0.9);
  const on = CAGE_STAGE.shift * smoothM((X - 1) / 2);
  return { setup, up: -CAGE_STAGE.drop * fall * fall, along: -CAGE_STAGE.back * off, open: smoothM((S - 4) / 0.25) + smoothM(X) * (1 - smoothM(X - 3)), tail: CAGE_STAGE.tail * back,
    on, chuckOn: setup === 1 ? on : on - CAGE_STAGE.shift, carriage: CAGE_STAGE.carriage * (setup === 1 ? back : 1 - smoothM(X - 4)), grip: smoothM((X - 1.2) / 1.6) };
}
// The cage while its ends are changed: how far it is off along the spindle's line (mm), and how far it still has to turn (0 to 1).
function cageOff(c) {
  const X = c.cageChange || 0;
  if (!(X > 1) || X >= 3) return null;
  // (steering-process-20261222: only as far off as it needs to turn in the clear, so it never leaves the picture)
  if (workOnly(c)) return X < 2 ? { off: CAGE_STAGE.clear * smoothM(X - 1), turn: 0 } : { off: CAGE_STAGE.clear * (1 - smoothM(between(X - 2, 0.6, 1))), turn: 1 - smoothM(between(X - 2, 0, 0.72)) };
  if (X < 2) return { off: CAGE_STAGE.off * (X - 1) ** 2, turn: 0 };
  // (in to CAGE_STAGE.clear mm off the jaws, turned there in the clear, then home)
  // (publish round: it stands there a moment, 0.18 of the move, before it turns, so that its turning is seen)
  const x = X - 2, clear = CAGE_STAGE.clear;
  return { off: (CAGE_STAGE.off - clear) * (1 - clampM(x / 0.27)) ** 2 + clear * (1 - smoothM((x - 0.76) / 0.24)), turn: 1 - smoothM((x - 0.4) / 0.42) };
}
const latheStage = (c) => {
  if (c.latheSet === undefined) return undefined;
  const stage = stageAt(c.latheSet, LATHE_STAGE), change = stage && shaftChange(c);
  return change ? { ...stage, setup: change.setup, open: change.open, up: stage.up - SHAFT_CHANGE.sink * change.sink, change } : stage;
};
// (round 6, the coordinator: a dissolve of about 0.2 s, so no still sits in it) in over 0.45 to 0.73 of the first unit
// (the cage: about 1.12 to 1.31 s into its beat; the shaft lathe is staged on its own, SHAFT_STAGE)
const fadeIn = (v) => smoothM((v - 0.45) / 0.28);
const CAGE_END = 1 + CAGE_TURN.ops.length;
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
// degrees about its frame's e1 (the lathe beat's screen vertical) through the finished cage's middle (CAGE_MIDDLE), so its second
// side faces the camera while it is cut and the finished cage maps onto itself. The chucks are out meanwhile.
const CAGE_SWAP = CAGE_TURN.ops.findIndex((op) => op.kind === 'swap');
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
  const at = part === CAGE_TURN ? cageToolAt(name, v, phi) : latheToolAt(part, name, v, phi);
  return at && at.visible ? at : { visible: false };
};
// ---- the cage lathe's one carriage (steering-wow-20261221; schematic) ----
// Its turning tools and boring bars stand on one saddle (CAGE_STANDS): under a turning tool the saddle is where the tip is
// along the bed, under a boring bar CAGE_CARRIAGE.post mm behind its tip (that is where the bar's post stands). So the
// carriage has gone to the bar's place before the bar comes: in the last fifth of the operation before
// (CAGE_REACH_BACK mm), the turning tool aboard; and the first turning tool waits aboard, out of the work's way, while the drill works. The
// tailstock stands still at CAGE_CARRIAGE.tail (its front, mm along the axis): the drill's quill feeds out of it.
const CAGE_CARRIAGE = Object.freeze({ post: 30, tail: 158 });
// (from the turning tool's park, 10 mm off its end, to the bar's: its own park, 30 mm off the mouth, and the post)
const CAGE_REACH_BACK = Object.freeze({ first: 30 + CAGE_CARRIAGE.post - 10, second: 2 + 30 + CAGE_CARRIAGE.post - 12 - 10 });
const cageLast = (p) => smoothM((p - 0.8) / 0.2);
const cageOp = (tool, last = false) => { const k = CAGE_TURN.ops.map((op) => op.tool); return last ? k.lastIndexOf(tool) : k.indexOf(tool); };
function cageToolAt(name, v, phi) {
  const at = latheToolAt(CAGE_TURN, name, v, phi), drill = cageOp('drill'), end = cageOp('turnEnd', true), u = CAGE_TURN.frame.u;
  const along = (state, mm) => ({ ...state, position: vAdd(state.position, vScale(u, mm * MM)) });
  if (name === 'turnTop' && v > 1 + drill - 0.2) {
    if (v >= 2 + drill) return null;
    const aboard = latheToolAt(CAGE_TURN, name, Math.min(v, 1 + drill - 1e-3), phi), p = opAt(v, drill);
    return { ...along(aboard, CAGE_REACH_BACK.first * cageLast(p)), opacity: smoothM((1 - p) / 0.12) };
  }
  // (the second setup's s runs the other way until the cage is turned: cageTurned)
  if (name === 'turnEnd' && at?.visible) return along(at, -CAGE_REACH_BACK.second * cageLast(opAt(v, end)));
  return at;
}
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
      presence = Math.min(smoothM(v), 1 - smoothM((opAt(v, TAILSTOCK.drillOp) - 0.88) / 0.12));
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
    // (steering-wow-20261221: with millSet the tools are in their head from the machine's arrival, and change by its going up)
    const stage = millStage(c), [first, last] = kind === 'cutter' ? [0, 3] : [4, 5];
    if (stage === null || (stage && stage[kind] === null)) return { visible: false };
    const v = stage ? Math.min(2 + last - 1e-4, Math.max(1 + first + 1e-4, c.mill || 0)) : c.mill || 0;
    if (!(v > 0)) return { visible: false };
    const opacity = stage ? 1 : toolOpacity(v, first, last);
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
      // (guides-polish-20261222: from over the hole it has drilled: it was over the next one from one frame to the next)
      const from = k > first ? vAdd(frame.point(HOLES[k - 5].s), vScale(up, (FLAT.distance + 14) * MM)) : above;
      position = toolPath(p, p < 0.2 ? from : above, at(FLAT.distance + 1), (cut) => at(FLAT.distance + 1 - cut * (2 * FLAT.distance + 2.5)), at(-FLAT.distance - 1.5));
    }
    if (stage) position = vAdd(vAdd(position, vScale(up, (stage.head + stage[kind]) * MM)), vScale(along, stage.along * stage.beside * MM));
    return { visible: true, opacity, position, quaternion: basisZ(up, along) };
  };
}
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
// (realism-20261217: a chip may now live up to CHIP_LIFE: the shaft lathe's turning chips come to rest on its carriage
// or in its chip pan and stay until their machine goes, born on their own clock (SHAFT_CHIPS below); the others are as
// before, born CHIP_RATE a second and living at most CHIP_SHORT)
const CHIP_RATE = 150, CHIP_LIFE = 9.5, CHIP_SHORT = 0.95, CHIP_MAX = 160, CHIP_GRAVITY = 2200; // births a second, a chip's longest life (s), copies, mm/s^2
// (realism-20261217: the chip's curl is the machines module's, shopChip: a loose uneven ribbon helix, its radius about 1
// and 1.18 at most, 3.2 long along local Z; chipBounds holds it. Each chip stretches or squashes it along Z and across
// (chipState): long curls off a turning tool, short tight curls off the end mill.)
// (round 3) The radius (mm) of the sphere about its centre that holds a chip of unit size, stretched across and along,
// and the clearance kept from a chuck's jaws.
const chipBound = (across, along) => chipBounds(across, along);
const chipGeometry = shopChip;
const CHIP_CLEAR = 0.5;
// A number in [0, 1) from a birth's index and a stream (an integer hash; no Math.random).
function chipRandom(j, stream) {
  let h = Math.imul(j | 0, 374761393) ^ Math.imul(stream | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
// (steering-wow-20261221: bright, straw or bronze; the temper blue read as a blue light on the white stage)
const swarfTint = (x) => chipTintIndex(0.8 * x);
// Where chips come from at a channel state: each source its kind, origin and directions (source units), the
// machine's up, and its share of the births.
function chipSources(c) {
  const sources = [];
  for (const [part, channel, phi] of [[SHAFT_TURN, 'lathe', SHAFT_TOOL_PHI], [CAGE_TURN, 'cage', CAGE_TOOL_PHI]]) {
    const v = c[channel] || 0;
    if (!(v > 1)) continue;
    const staged = part === SHAFT_TURN && c.latheSet !== undefined, second = staged && (c.latheChange || 0) >= 2.5;
    const turn = part === CAGE_TURN ? cageTurnAt(v) : second ? { quaternion: SECOND_SETUP().q, centre: SHAFT_TURN.frame.point(SHAFT_CHANGE.centre) } : null, up = LATHE_UP.get(part), frame = part.frame;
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
        sources.push({ kind: 'bore', origin: moved(frame.point(faceS)), axis, e1: turned(frame.e1), e2: turned(frame.e2), radius, up, share: 0.3, keep: { point: jaws, axis }, floor: part === CAGE_TURN ? frame.o : null });
      } else {
        const q = at.quaternion, back = turned(rotateByQuaternion([1, 0, 0], q));
        // (steering-wow-20261221: the second pass, seen close, has one long chip instead: COIL; steering-process-20261222: both have, and the
        // collar's short pass)
        if (staged) return;
        // (realism-20261217: the shaft's, curled at the insert and carried on the carriage: SHAFT_CHIPS)
        const carrier = part === SHAFT_TURN ? (op.tool === 'turnTop' ? 'made-lathe-tool' : 'made-lathe-tool-2') : null;
        sources.push({ kind: 'turn', origin: moved(at.position), back, out: turned(rotateByQuaternion([0, 1, 0], q)), up, share: carrier ? SHAFT_CHIPS.share : 0.36, keep: { point: jaws, axis: back }, carrier, floor: carrier ? null : frame.o });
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
      if (at.visible) sources.push({ kind: 'mill', origin: at.position, along, side, up: MILL_UP, share: 0.6 });
    } else {
      const hole = HOLES[k - 4], mouth = vAdd(frame.point(hole.s), vScale(MILL_UP, FLAT.distance * MM)), at = millToolPlace('drill')(c);
      if (at.visible && vDot(vSub(mouth, at.position), MILL_UP) > 0.5 * MM) sources.push({ kind: 'drill', origin: mouth, along, side, up: MILL_UP, radius: HOLE_RADIUS, share: 0.7 });
    }
  }
  return sources;
}
// One chip: its place, turn and size (per axis: across its curl, along it) at its age. (Review fix: two throws off a
// turning tool, a slow dribble that falls by the tool and a fast one that flies off; launch speed, size, stretch,
// spin and life all vary per chip; longer curls off the lathe, short tight ones off the mill.)
function chipState(source, j, n, age, ctx) {
  if (source.carrier) return shaftChip(source, j, n, age, ctx);
  if (age > CHIP_SHORT) return null;
  const r = (k) => chipRandom(j, n * 16 + k), spread = (k) => r(k) - 0.5, mm = (vector, value) => vScale(vector, value * MM);
  // (the end mill's short chips live shorter: a tight stream off its edge, not a spray over the stage)
  const life = CHIP_SHORT * (source.kind === 'mill' ? 0.34 + 0.12 * r(1) : source.kind === 'drill' ? 0.36 + 0.16 * r(1) : source.kind === 'bore' ? 0.3 + 0.2 * r(1) : 0.5 + 0.5 * r(1));
  if (age > life) return null;
  // (round 6, the coordinator: rings floating in front of the work) how much of its ribbon a chip has: a turning or
  // boring chip a curl of one to two turns, a drill's a turn or less, an end mill's a short comma (under a turn)
  let origin = source.origin, velocity, size, across, along, reveal = 1;
  if (source.kind === 'turn') {
    const fast = r(13) < 0.45, side = vCross(source.back, source.out);
    velocity = vAdd(vAdd(mm(source.up, fast ? 130 + 150 * r(2) : 50 + 60 * r(2)), mm(source.out, fast ? 90 + 140 * r(3) : 25 + 45 * r(3))),
      vAdd(mm(source.back, 5 + 35 * r(4)), mm(side, (fast ? 120 : 50) * spread(5))));
    size = 1.05 + 1.1 * r(6); across = 0.8 + 0.4 * r(14); along = 1.3 + 2.2 * r(15); reveal = 0.45 + 0.4 * r(16);
  } else if (source.kind === 'bore' || source.kind === 'drill') {
    const a = 2 * Math.PI * r(2), [e1, e2] = source.kind === 'bore' ? [source.e1, source.e2] : [source.along, source.side];
    const radial = vAdd(vScale(e1, Math.cos(a)), vScale(e2, Math.sin(a))), axis = source.kind === 'bore' ? source.axis : source.up;
    origin = vAdd(origin, mm(radial, source.radius * (0.35 + 0.55 * r(3))));
    velocity = vAdd(vAdd(mm(axis, 90 + 150 * r(4)), mm(radial, 40 + 70 * r(5))), mm(source.up, 40 * r(6)));
    // (the fix round: a cross hole's, small, up its flutes and over the back of the work)
    if (source.kind === 'drill') velocity = vAdd(vAdd(mm(source.up, 80 + 90 * r(4)), mm(source.side, 90 + 110 * r(5))), mm(source.along, 60 * r(6) - 30));
    size = source.kind === 'drill' ? 0.45 + 0.35 * r(7) : 1.25 + 0.8 * r(7); across = 0.8 + 0.3 * r(14); along = 1.1 + 1.3 * r(15); reveal = source.kind === 'drill' ? 0.26 + 0.18 * r(16) : 0.4 + 0.35 * r(16);
  } else {
    // off the far stretch of the cutter's edge, all one way: over the back of the work and down behind it
    // (the fix round: small and many, never across the flats toward the viewer; they were few, large and every way)
    const a = 0.3 + 1.1 * r(2), radial = vAdd(vScale(source.along, Math.cos(a)), vScale(source.side, Math.sin(a)));
    origin = vAdd(origin, mm(radial, CUTTER_RADIUS));
    // (steering-process-20261222: and less far, so they fall by the work and not into the words' column)
    velocity = vAdd(vAdd(mm(source.side, 110 + 110 * r(3)), mm(source.up, 50 + 90 * r(4))), mm(source.along, 90 * r(5) - 70));
    size = 0.5 + 0.4 * r(6); across = 0.75 + 0.4 * r(14); along = 0.7 + 0.5 * r(15); reveal = 0.2 + 0.14 * r(16);
  }
  // (round 3: the chips never pass through the chuck. A lathe's chips move only away from the chuck holding the work
  // along its axis (their speed along it is the throw's back or out-of-the-bore part; the rest, the fall included, is
  // square to it), so a chip whose bounding sphere starts CHIP_CLEAR mm or more in front of the jaws' face never reaches
  // the chuck; one that would start nearer is never thrown, so none appears or vanishes in flight.)
  if (source.keep && vDot(vSub(origin, source.keep.point), source.keep.axis) / MM < size * chipBound(across, along) + CHIP_CLEAR) return null;
  const position = vAdd(vAdd(origin, vScale(velocity, age)), mm(source.up, -0.5 * CHIP_GRAVITY * age * age));
  const axis = vNorm([spread(8) + 1e-3, spread(9), spread(10)]), angle = 2 * Math.PI * r(11) + (10 + 45 * r(12)) * age, sine = Math.sin(angle / 2);
  let k = size * Math.min(1, 0.45 + age / 0.04) * (1 - smoothM((age / life - 0.7) / 0.3));
  // (steering-wow-20261221: the cage lathe's are gone before its ways, over its carriage)
  if (source.floor) k *= smoothM((vDot(vSub(position, source.floor), source.up) / MM + 95) / 30);
  return k > 1e-4 ? { position, quaternion: [axis[0] * sine, axis[1] * sine, axis[2] * sine, Math.cos(angle / 2)], scale: [k * across, k * across, k * along], reveal, seed: r(19), tint: swarfTint(r(20)) } : null;
}
// ---- the mill's chips that come to rest (realism-20261217, round 6; the coordinator: short chips land on the table) ----
// Off the cutter's edge (or out of a drilled hole) as the short ones are thrown, at MILL_CHIPS.rate: each falls to the
// table, tumbling, and lies there flat (its coil's axis up, at a turn of its own) until the table leaves (it
// goes as the table dithers out, shrinking over those 0.2 s). One whose fall would pass through the shaft, or that
// would land on a V-block or its strap clamps, over a T-slot or off the table, is never thrown (so none passes through
// anything). Its tumble ends exactly in its resting turn (no jump as it lands). A pure function of the pose.
export const MILL_CHIPS = Object.freeze({ rate: 12, life: 9.4 });
const millRestCache = new Map();
function millRestFlight(source, j, n) {
  const key = `${j}:${n}`;
  if (millRestCache.has(key)) return millRestCache.get(key);
  const r = (k) => chipRandom(j, n * 16 + 4096 + k), mm = (vector, value) => vScale(vector, value * MM);
  const frame = MADE_FRAMES.shaft, up = MILL_UP, along = frame.u, side = vCross(up, along), o = frame.point(0);
  let origin = source.origin, velocity;
  if (source.kind === 'mill') {
    // (the fix round: the same way as the short ones, over the back of the work)
    const a = 0.3 + 1.1 * r(2), radial = vAdd(vScale(source.along, Math.cos(a)), vScale(source.side, Math.sin(a)));
    origin = vAdd(origin, mm(radial, CUTTER_RADIUS));
    velocity = vAdd(vAdd(mm(side, 115 + 105 * r(3)), mm(up, 60 + 90 * r(4))), mm(along, 110 * r(5) - 90));
  } else {
    const a = 2 * Math.PI * r(2), radial = vAdd(vScale(along, Math.cos(a)), vScale(side, Math.sin(a)));
    origin = vAdd(origin, mm(radial, HOLE_RADIUS * 0.7));
    velocity = vAdd(vAdd(mm(up, 100 + 100 * r(4)), mm(side, 120 + 140 * r(5))), mm(along, 90 * r(7) - 60));
  }
  const size = 0.6 + 0.5 * r(6), across = 0.75 + 0.4 * r(14), long = 0.7 + 0.5 * r(15), lie = size * across * 1.18;
  const height = (p) => vDot(vSub(p, o), up) / MM, sAt = (p) => vDot(vSub(p, o), along) / MM, zAt = (p) => vDot(vSub(p, o), side) / MM;
  const h0 = height(origin), vu = vDot(velocity, up) / MM, rest = -V_BLOCK.table + 1.75 * size * long;
  const land = (vu + Math.sqrt(vu * vu + 2 * CHIP_GRAVITY * Math.max(0, h0 - rest))) / CHIP_GRAVITY;
  const at = (t) => vAdd(vAdd(origin, vScale(velocity, t)), mm(up, -0.5 * CHIP_GRAVITY * t * t));
  let ok = true;
  for (let k = 1; k <= 16 && ok; k++) {
    const p = at(land * k / 16), s = sAt(p);
    if (s > -3 && s < 160 && Math.hypot(height(p), zAt(p)) < FLAT.radius + 1.5 + lie) ok = false;
  }
  const end = at(land), s = sAt(end), z = zAt(end);
  if (Math.abs(z) > MILL_TABLE.half - 4 - lie || s < MILL_TABLE.x[0] + 4 || s > MILL_TABLE.x[1] - 4) ok = false;
  for (const b of V_BLOCK.at) if (s > b - 4 && s < b + V_BLOCK.length + 4 && (Math.abs(z) < V_BLOCK.half + 6 || (s > b + MILL_STRAPS.x[0] - 4 && s < b + MILL_STRAPS.x[1] + 4))) ok = false;
  for (const slot of MILL_TABLE.slots) if (Math.abs(z - slot) < MILL_TABLE.slot / 2 + lie) ok = false;
  let flight = null;
  if (ok) {
    const yaw = 2 * Math.PI * r(8), roll = 2 * Math.PI * r(9), lying = vAdd(vScale(along, Math.cos(yaw)), vScale(side, Math.sin(yaw)));
    // (lying flat: its coil's axis up, so the comma lies on the table on the edge of its ribbon; its lowest point, the
    // unit chip's -1.75 along its axis, on the table)
    const restQ = multiplyQuaternions(basisZ(up, lying), [0, 0, Math.sin(roll / 2), Math.cos(roll / 2)]);
    flight = { at, land, restQ, tumbleAxis: vNorm([r(10) - 0.5, r(11) - 0.5, r(12) - 0.5 + 1e-3]), tumble: 8 + 12 * r(13),
      scale: [size * across, size * across, size * long], seed: r(19), tint: swarfTint(r(20)), reveal: source.kind === 'drill' ? 0.26 + 0.18 * r(16) : 0.2 + 0.14 * r(16) };
  }
  millRestCache.set(key, flight);
  if (millRestCache.size > 1024) millRestCache.delete(millRestCache.keys().next().value);
  return flight;
}
function millRestChip(source, j, n, age, pose) {
  if (!(age >= 0) || age > MILL_CHIPS.life) return null;
  const flight = millRestFlight(source, j, n);
  if (!flight) return null;
  const stage = millStage(pose.channels || {}), k = Math.min(1, 0.45 + age / 0.04) * (stage === undefined ? smoothM((millPresence(pose.channels?.mill || 0) - 0.2) / 0.8) : stage ? 1 : 0);
  // (they lie on the table, and go with it as it goes into the page's white)
  const size = k * (1 - smoothM((age - flight.land) / 0.2) * smoothM((pose.channels?.recede || 0) - 1));
  if (!(size > 1e-4)) return null;
  const left = flight.land - Math.min(age, flight.land), half = -flight.tumble * left / 2, sine = Math.sin(half);
  const spin = [flight.tumbleAxis[0] * sine, flight.tumbleAxis[1] * sine, flight.tumbleAxis[2] * sine, Math.cos(half)];
  const lain = flight.at(Math.min(age, flight.land));
  return { position: stage ? vAdd(lain, vScale(MADE_FRAMES.shaft.u, stage.along * MM)) : lain, quaternion: multiplyQuaternions(flight.restQ, spin), scale: flight.scale.map((v) => v * size), reveal: flight.reveal, seed: flight.seed, tint: flight.tint };
}
// ---- the shaft lathe's turning chips (realism-20261217; schematic) ----
// The owner: chips must fly. Each is a length of continuous chip: it curls off the insert's rake face, riding on the
// insert as the tool feeds (grow s), and breaks away; it flies (up and out, back from the feed) and falls, turning, and
// comes to rest: on its tool's carriage (CARRIAGE_TOPS: the toolpost, compound, cross slide or saddle), where it rides
// with the carriage (and leaves with it at the change of ends), or else on the bed's ways or in its chip pan (BED); one
// that falls between the ways goes into the bed. A chip on the ways under a saddle is not drawn. It is drawn while its
// machine is (the lathe's dissolve takes the chips as it does the machine, a chip at a time). Some are heat tinted
// (chipTint). Each chip's flight is worked out once (a pure function of its birth; cached), its landing in closed form
// against each top face in turn, its carriage's motion through the fall taken as the carriage's speed at the break.
// Without the tour's channels at other times (ctx: a test calling state alone) a chip is placed as if its tool stood
// still. Not in the clearance check (tools/model-tour/README.md), except as the swept chucks' check draws them.
// (round 5, the coordinator: the chips read as clear glass rings, too many floating in front of the bar) One curl at a
// time grows on the insert (born SHAFT_CHIPS.rate a second, each taking grow s of the 1 / rate between births, so the
// next starts only after the last has broken away), each its own length of ribbon (chipLength) and tightness of curl.
export const SHAFT_CHIPS = Object.freeze({ rate: 4, share: 1, life: 9.4, grow: [0.17, 0.22], coil: [3.4, 5.2], along: [2.4, 3.8] });
// (steering-wow-20261221: the tops of the lathe kit's tool, toolpost, slides and saddle, as CARRIAGE_TOPS: x back along the
// work, y out from the cut, the top's height, mm from the cutting corner)
const KIT_CARRIAGE_TOPS = Object.freeze([
  [58.3, 66.3, 66, 74, 35], [53.3, 71.3, 61, 79, 32], [49.3, 75.3, 57, 83, 23], [42.3, 82.3, 50, 90, 13], [27.5, 97, 35.5, 104.5, 10],
  [0.5, 23.2, 39, 105, 6.6], [0, 9.3, 0, 11.1, 0], [1.4, 16.5, 11.2, 111, -1.5], [17.3, 53.9, 9.5, 204, -50], [70.7, 107.3, 9.5, 204, -50],
  [54.3, 70.3, 9.5, 204, -74], [8.3, 15.8, 44, 68, -112], [108.8, 116.3, 44, 68, -112], [-25.7, 150.3, -38, 148, -123],
].map((box) => Object.freeze(box)));
// (its bed's flat ways: their height from the work's axis, and where they lie toward the operator)
const KIT_WAYS = Object.freeze([[-200, [[-158, -109]]], [-209, [[78, 117]]]]);
// (and where its chips are thrown: the compound's open top, between the work and the toolpost)
const KIT_LAND = Object.freeze({ top: -50, back: [28, 51], out: [15, 25] });
const shaftChipCache = new Map();
const carrierAt = (ctx, name, t) => {
  if (!ctx) return null;
  const key = `${name}@${t.toFixed(5)}`;
  if (ctx.memo.has(key)) return ctx.memo.get(key);
  const at = SHAFT_STAGED[name](ctx.at(t));
  const value = at.visible ? { tip: at.position, presence: at.fade?.presence ?? 1, quaternion: at.quaternion } : null;
  ctx.memo.set(key, value);
  return value;
};
function shaftChipFlight(source, j, n, ctx) {
  const key = `${j}:${n}:${ctx ? 1 : 0}`;
  if (shaftChipCache.has(key)) return shaftChipCache.get(key);
  const r = (k) => chipRandom(j, n * 16 + k), spread = (k) => r(k) - 0.5, mm = (vector, value) => vScale(vector, value * MM);
  const C = SHAFT_CHIPS, birth = j / C.rate, up = source.up, back = source.back, out = source.out, side = vCross(back, out);
  const coil = C.coil[0] + (C.coil[1] - C.coil[0]) * r(6), along = C.along[0] + (C.along[1] - C.along[0]) * r(15);
  const bound = chipBound(coil, along);
  // its axis: up off the rake face, back from the feed and out from the cut (round 5: across the view, not toward
  // it, so the curl shows its length rather than a ring)
  const axis = vNorm(vAdd(vAdd(vScale(out, 0.45), vScale(up, 0.55 + 0.2 * r(2))), vAdd(vScale(back, 0.6 + 0.3 * spread(3)), vScale(side, 0.2 * spread(4)))));
  // where its root sits on the insert: on the rake face above the tip, its coil clear of the face
  const root = (tip) => vAdd(tip, vAdd(mm(up, coil + 0.4), mm(back, coil * 0.6)));
  const tipAt = (t) => carrierAt(ctx, source.carrier, t)?.tip ?? source.origin;
  // (round 3's rule kept: never near the jaws holding the work; the chip breaks away early rather than ride the insert
  // there)
  const clearOf = (point) => vDot(vSub(point, source.keep.point), source.keep.axis) / MM >= bound + CHIP_CLEAR + 1;
  // (round 5) its own length of ribbon (chipLength, by its seed) and how much of it came off before it broke (kEnd: all
  // of it, unless the jaws were near)
  const seed = r(19), length = chipLength(seed), full = C.grow[0] + (C.grow[1] - C.grow[0]) * r(1);
  // While it grows it screws out of the cut along its axis: the end it has come to (k of its length) held at the
  // insert's edge, the coil turned so that end faces the tip; so the newest ribbon is always at the cut and the curl
  // moves out as one piece (its frame: local Z back along its axis, local Y the machine's up across it).
  const frame = basisZ(vScale(axis, -1), up), X = rotateByQuaternion([1, 0, 0], frame), Y = rotateByQuaternion([0, 1, 0], frame);
  const growAt = (tip, k) => {
    const f = k * length, base = root(tip), towards = vSub(tip, base), at = chipPoint(f);
    const phi = Math.atan2(vDot(towards, Y), vDot(towards, X)) - Math.atan2(at[1], at[0]);
    return { position: vAdd(base, mm(axis, along * at[2])), quaternion: multiplyQuaternions(frame, [0, 0, Math.sin(phi / 2), Math.cos(phi / 2)]), reveal: f };
  };
  // (round 6: the curl itself kept clear as it grows, its centre where growAt puts it at each eighth, not only its root:
  // the larger curls reached the chuck's swept jaws)
  let grow = full;
  for (let k = 1; k <= 8; k++) { const t = birth + full * k / 8; if (!clearOf(root(tipAt(t))) || !clearOf(growAt(tipAt(t), k / 8).position)) { grow = full * (k - 1) / 8; break; } }
  const kEnd = grow / full;
  const p0 = growAt(tipAt(birth + grow), kEnd).position, q0 = growAt(tipAt(birth + grow), kEnd).quaternion;
  // (round 5, the coordinator: fewer chips floating in front of the bar) thrown low: a little up, out and back, so it
  // drops at once onto the cross slide and compound in front of the tool (as chips pile there) or the ways and pan
  // (and with its carriage's speed at the break: the tour's feed is far faster than a real one, which would leave the
  // chips behind the tool rather than on its slides)
  const vc = ctx ? vScale(vSub(tipAt(birth + grow + 1 / 120), tipAt(birth + grow - 1 / 120)), 60) : [0, 0, 0];
  // (round 6) but none of the carriage's speed toward the jaws: a curl that broke off as the tool fed up to the chuck
  // flew on into its jaws (the tour's feed being so fast); it drops where it broke instead
  const vcJaws = Math.min(0, vDot(vc, source.keep.axis)), vThrow = vSub(vc, vScale(source.keep.axis, vcJaws));
  let v0 = vAdd(vThrow, vAdd(vAdd(mm(axis, 20 + 30 * r(7)), mm(up, 15 + 35 * r(8))), vAdd(mm(out, 110 + 110 * r(9)), vAdd(mm(back, 15 + 40 * r(10)), mm(side, 30 * spread(11))))));
  // never past the chip pan: a chip that would fly beyond its lip (or behind the bed) is thrown less far
  {
    const { H } = latheSize(SHAFT_TURN), frameT = SHAFT_TURN.frame, h0 = vDot(vSub(p0, frameT.o), up) / MM, vh = vDot(v0, up) / MM;
    const a = -0.5 * CHIP_GRAVITY, c = h0 - (-H - BED.pan + coil * 1.18 + 0.1), tau = (-vh - Math.sqrt(vh * vh - 4 * a * c)) / (2 * a);
    const Y0 = vDot(vSub(p0, frameT.o), out) / MM, vY = vDot(v0, out) / MM, Yp = Y0 + vY * tau;
    const limit = Yp > 0 ? BED.panFront - 8 - coil : BED.panBack + 8 + coil;
    if ((Yp > 0 && Yp > limit) || (Yp < 0 && Yp < limit)) v0 = vAdd(v0, mm(out, (limit - Yp) / tau));
  }
  if (ctx && ctx.at(birth).latheSet !== undefined) {
    const from = vScale(vSub(p0, tipAt(birth + grow)), 1 / MM), lift = 80 + 60 * r(8), drop = vDot(from, up) - (KIT_LAND.top + coil * 1.18 + 0.1), fall = (lift + Math.sqrt(lift * lift + 2 * CHIP_GRAVITY * drop)) / CHIP_GRAVITY;
    const go = (axis, [a, b], k) => mm(axis, (a + (b - a) * r(k) - vDot(from, axis)) / fall);
    v0 = vAdd(vAdd(vc, mm(up, lift)), vAdd(go(back, KIT_LAND.back, 10), go(out, KIT_LAND.out, 9)));
  }
  const tumbleAxis = vNorm([spread(12) + 1e-3, spread(13), spread(14)]), tumble = 7 + 12 * r(16);
  // landing: on the carriage (in its frame, which moves at its speed at the break), else on the bed
  const G = CHIP_GRAVITY, rest = coil * 1.18 + 0.1, tipR = tipAt(birth + grow);
  let landing = null;
  const descend = (h0, vh, h) => { const a = -0.5 * G, b = vh, c = h0 - h, d = b * b - 4 * a * c; return d < 0 ? null : (-b - Math.sqrt(d)) / (2 * a); };
  if (ctx) {
    const rel0 = vScale(vSub(p0, tipR), 1 / MM), vr = vScale(vSub(v0, vc), 1 / MM);
    const [h0, vh] = [vDot(rel0, up), vDot(vr, up)];
    for (const [x0, x1, y0, y1, top] of ctx.at(birth).latheSet === undefined ? CARRIAGE_TOPS : KIT_CARRIAGE_TOPS) {
      const tau = descend(h0, vh, top + rest);
      if (!(tau > 0)) continue;
      const Xl = vDot(rel0, back) + vDot(vr, back) * tau, Yl = vDot(rel0, out) + vDot(vr, out) * tau;
      if (Xl > x0 + 1 && Xl < x1 - 1 && Yl > y0 + 1 && Yl < y1 - 1 && Xl >= bound + 1) {
        landing = { tau, on: 'carriage', local: [Xl, Yl, top + rest] };
        break;
      }
    }
  }
  if (!landing) {
    // the bed: its ways' tops and its chip pan (fixed; along the machine's up and front from the bar's axis)
    const { k, H } = latheSize(SHAFT_TURN), frameT = SHAFT_TURN.frame, front = out;
    const h0 = vDot(vSub(p0, frameT.o), up) / MM, vh = vDot(v0, up) / MM;
    const kit = Boolean(ctx) && ctx.at(birth).latheSet !== undefined;
    const planes = kit ? KIT_WAYS : [[-H, [[0.62 * k - BED.way, 0.62 * k + BED.way], [-0.62 * k - BED.vHalf, -0.62 * k + BED.vHalf]]], [-H - BED.pan, [[BED.panBack + 2, BED.panFront - 2]]]];
    for (const [height, bands] of planes) {
      const tau = descend(h0, vh, height + rest);
      if (!(tau > 0)) continue;
      const point = vAdd(vAdd(p0, vScale(v0, tau)), mm(up, -0.5 * G * tau * tau)), Yb = vDot(vSub(point, frameT.o), front) / MM;
      if (bands.some(([y0, y1]) => Yb > y0 && Yb < y1)) { landing = { tau, on: kit || height === -H ? 'ways' : 'pan', point }; break; }
      // between the ways (within the bed's walls): into the bed
      if (height === -H && Math.abs(Yb) < BED.wall[1]) { landing = { tau, on: 'bed' }; break; }
    }
  }
  // at rest: lying on its side, its axis level
  const lay = vNorm(vSub(axis, vScale(up, vDot(axis, up))));
  const restQ = multiplyQuaternions(basisZ(vDot(lay, lay) > 1e-6 ? lay : back, up), [0, 0, Math.sin(r(17) * Math.PI), Math.cos(r(17) * Math.PI)]);
  const flight = { birth, grow, kEnd, reveal: kEnd * length, coil, along, growAt, p0, v0, tumbleAxis, tumble, q0, landing, restQ, tint: swarfTint(r(20)), seed, cull: r(21) };
  shaftChipCache.set(key, flight);
  if (shaftChipCache.size > 4096) shaftChipCache.delete(shaftChipCache.keys().next().value);
  return flight;
}
function shaftChip(source, j, n, age, ctx) {
  if (age > SHAFT_CHIPS.life) return null;
  const f = shaftChipFlight(source, j, n, ctx), scale = [f.coil, f.coil, f.along];
  if (!(f.kEnd > 0.15)) return null;
  // gone with its machine (a chip at a time, as the machine dissolves)
  const now = f.birth + age;
  if (ctx) { const c = ctx.at(now), stage = latheStage(c); if (stage === undefined ? f.cull >= Math.min(1, stageIn(c.lathe || 0) * 1.02) : !stage) return null; }
  const chip = (position, quaternion, reveal = f.reveal) => ({ position, quaternion, scale, reveal, seed: f.seed, tint: f.tint });
  if (age < f.grow) {
    const tip = carrierAt(ctx, source.carrier, now)?.tip ?? source.origin, at = f.growAt(tip, f.kEnd * age / Math.max(f.grow, 1e-6));
    return chip(at.position, at.quaternion, at.reveal);
  }
  const tau = age - f.grow, L = f.landing;
  if (!L || tau < L.tau) {
    const position = vAdd(vAdd(f.p0, vScale(f.v0, tau)), vScale(source.up, -0.5 * CHIP_GRAVITY * tau * tau * MM));
    const angle = f.tumble * tau, sine = Math.sin(angle / 2), a = f.tumbleAxis;
    // (fallen past the ways' tops with nowhere to land, or into the bed: not drawn once below them)
    if (!L && vDot(vSub(position, SHAFT_TURN.frame.o), source.up) / MM < (ctx ? -700 : -latheSize(SHAFT_TURN).H - 150)) return null;
    return chip(position, multiplyQuaternions([a[0] * sine, a[1] * sine, a[2] * sine, Math.cos(angle / 2)], f.q0));
  }
  if (L.on === 'bed') return null;
  if (L.on === 'carriage') {
    const carrier = carrierAt(ctx, source.carrier, now);
    if (!carrier) return null;
    const position = vAdd(vAdd(carrier.tip, vScale(source.back, L.local[0] * MM)), vAdd(vScale(source.out, L.local[1] * MM), vScale(source.up, L.local[2] * MM)));
    return chip(position, f.restQ);
  }
  // on the ways: hidden while a saddle stands over it
  if (L.on === 'ways' && ctx) {
    const s = vDot(vSub(L.point, SHAFT_TURN.frame.o), SHAFT_TURN.frame.u) / MM;
    for (const name of ['made-lathe-tool', 'made-lathe-tool-2']) {
      const carrier = carrierAt(ctx, name, now);
      if (!carrier) continue;
      const tipS = vDot(vSub(carrier.tip, SHAFT_TURN.frame.o), SHAFT_TURN.frame.u) / MM, sign = name === 'made-lathe-tool' ? 1 : -1;
      const a = tipS + sign * -34, b = tipS + sign * 55;
      if (s > Math.min(a, b) && s < Math.max(a, b)) return null;
    }
  }
  return chip(L.point, f.restQ);
}
// (for the tests: the chips' constants, sources and one chip's state)
export const CHIPS = Object.freeze({ rate: CHIP_RATE, life: CHIP_LIFE, max: CHIP_MAX, sources: chipSources, state: chipState, bound: chipBound, clear: CHIP_CLEAR, flight: shaftChipFlight });
// Whether chips can be shown at a pose (and so whether they change with its time).
const chipsShown = (pose) => Boolean(pose.channelsAt && !pose.still && pose.t > 0 && ['lathe', 'mill', 'cage'].some((name) => (pose.channels?.[name] || 0) > 1));
const chipSignature = (pose) => (chipsShown(pose) ? pose.t.toFixed(4) : 'none');
// Where chips came from at each birth (a pure function of the birth's time, kept for the births still alive).
const chipSourceCache = new Map();
function chipSourcesAt(pose, j, rate = CHIP_RATE) {
  const key = rate === CHIP_RATE ? j : `${rate}:${j}`;
  if (chipSourceCache.has(key)) return chipSourceCache.get(key);
  const sources = chipSources(pose.channelsAt(j / rate));
  chipSourceCache.set(key, sources);
  if (chipSourceCache.size > 1536) chipSourceCache.delete(chipSourceCache.keys().next().value);
  return sources;
}
// The chips at a pose, written into out as matrices (column-major, source units); their count. Newest first, so were
// there ever more than CHIP_MAX the oldest (falling away) would be the ones left out, never those at the edge.
export function chipsAt(pose, out, colours) {
  if (!chipsShown(pose)) return 0;
  let count = 0;
  const ctx = pose.channelsAt ? { at: pose.channelsAt, memo: new Map() } : null;
  // (realism-20261217: two clocks: the short-lived chips at CHIP_RATE over CHIP_SHORT, then the shaft lathe's turning
  // chips, which come to rest and stay, at SHAFT_CHIPS.rate over their life)
  // (round 6: and a third, the mill's chips that land on its table and lie there, MILL_CHIPS)
  for (const [rate, life, clock] of [[CHIP_RATE, CHIP_SHORT, 'short'], [SHAFT_CHIPS.rate, SHAFT_CHIPS.life, 'carried'], [MILL_CHIPS.rate, MILL_CHIPS.life, 'rest']]) for (let j = Math.floor(pose.t * rate); j >= Math.ceil((pose.t - life) * rate) && count < CHIP_MAX; j--) {
    const birth = j / rate;
    if (!(birth > 0)) break;
    const sources = chipSourcesAt(pose, j, rate);
    sources.forEach((source, n) => {
      if (count >= CHIP_MAX) return;
      if (clock === 'rest' ? !(source.kind === 'mill' || source.kind === 'drill') : (source.carrier ? 'carried' : 'short') !== clock) return;
      if (clock !== 'rest' && chipRandom(j, 7 + n) >= source.share) return;
      const chip = clock === 'rest' ? millRestChip(source, j, n, pose.t - birth, pose) : chipState(source, j, n, pose.t - birth, ctx);
      if (!chip) return;
      // (round 5: the chip's numbers for its shader, CHIP_SHADER, in its colour: its tint, how much of its ribbon shows, its seed)
      if (colours) { const c = 3 * count; colours[c] = chip.tint ?? 0; colours[c + 1] = chip.reveal ?? 1; colours[c + 2] = chip.seed ?? 0.5; }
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
// and faced surfaces a little lighter and smoother with the marks of a fine feed (0.18 mm a turn; the fix round: they were even rings 1 mm
// apart, which read as corrugations in close): each groove as deep as chance has it, and the slow unevenness over them, at most 7 % darker;
// whatever would come closer than about 3 pixels fades out, so they never shimmer: offsets on TOUR_STEEL.
export const TOUR_STOCK = Object.freeze({ bar: Object.freeze({ tone: 0.5, roughness: 0.2 }), cut: Object.freeze({ tone: 1.27, roughness: -0.05 }),
  marks: Object.freeze({ pitch: 0.18, depth: 0.07 }),
  // (steering-process-20261222: how far the look has gone back to the plain steel: the cage's, while the chuck leaves it, so that the
  // model's own part takes its place in the same tone and with the same shadows on it; its walls darkened by about 11 levels of 255, and
  // by 33 where they lie in shadow, from one frame to the next)
  settle: (c) => smoothM(between(c.cageSet || 0, 4.1, 5)) });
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
// (realism-20261217, stage 2: fine, a fine irregular scale on every face while the mount is welded, the renderer's plateFinish)
export const TOUR_PLATE = Object.freeze({ unit: MM, size: 20, mottle: 0.13, roughness: 0.06, grain: 0.012, fine: true });
const PLATE_PARTS = Object.freeze(['mat_steel_part_16', 'mat_steel_part_17']);
export const WELDED_SHAFTS = Object.freeze(['mat_steel_part_7', 'mat_steel_part_8', 'mat_steel_part_10', 'mat_steel_part_11', 'mat_steel_part_12']);
// ==== process-20261222: the pieces that are welded (agent decisions; tools/model-tour/README.md, "the two TIG beats") ====
// The rack mount is three plates and the shaft between the U-joints three pieces, a tube and two splined ends. The shaft's are three parts
// of the model already. The mount is one part of the model, but its mesh is three closed bodies that only touch: a base plate and two
// uprights. The tour draws each body by itself (the renderer's `body`: bodyOf), so what is seen apart is the published mesh itself, and put
// together the three are the published part, corner for corner; that part takes their place again once they are one (mountStand 3).
// Each piece has its own finish while it is a piece, all the same steel (schematic): `tone` times the common steel's, its grain `depth`
// deep and lying along `run`; a plate's faces with the mill's skin on them and its cut edges (`cut`) bright; the tube drawn, its marks along
// it; the splined ends turned, theirs round them. It goes as the piece becomes part of the whole.
const SHAFT_AT = MADE_FRAMES.middle.o.map((v) => v / MM), SHAFT_RUN = MADE_FRAMES.middle.u;
const SHAFT_PIECES = Object.freeze({
  mat_steel_part_12: Object.freeze({ name: 'tube', finish: Object.freeze({ unit: MM, tone: 0.7, depth: 0.34, run: SHAFT_RUN, at: SHAFT_AT }) }),
  mat_steel_part_7: Object.freeze({ name: 'lower splined end', finish: Object.freeze({ unit: MM, tone: 1.16, depth: 0.16, run: SHAFT_RUN, at: SHAFT_AT, ring: true }) }),
  mat_steel_part_10: Object.freeze({ name: 'upper splined end', finish: Object.freeze({ unit: MM, tone: 1.16, depth: 0.16, run: SHAFT_RUN, at: SHAFT_AT, ring: true }) }),
});
// (near: the middle of the body's box; away: how far off its place an upright waits, mm out along the base and up off it; further up on a phone)
export const MOUNT_PIECES = Object.freeze([
  Object.freeze({ name: 'made-mount-base', near: mountPoint(-0.2, 0, -2.35), finish: Object.freeze({ unit: MM, tone: 0.74, cut: 1.18, depth: 0.2, run: MOUNT_AXES.b, face: MOUNT_AXES.h }) }),
  Object.freeze({ name: 'made-mount-upright-1', near: mountPoint(15.6, -35.65, 2.7), away: Object.freeze(HOLD_TALL ? [-8, 28] : [-18, 5]), finish: Object.freeze({ unit: MM, tone: 1.0, cut: 1.3, depth: 0.2, run: MOUNT_AXES.t, face: MOUNT_AXES.b }) }),
  Object.freeze({ name: 'made-mount-upright-2', near: mountPoint(15.6, 35.85, 2.7), away: Object.freeze(HOLD_TALL ? [7, 33] : [27, 5]), finish: Object.freeze({ unit: MM, tone: 1.0, cut: 1.3, depth: 0.2, run: MOUNT_AXES.t, face: MOUNT_AXES.b }) }),
]);
const STEEL_LOOKS = Object.freeze([
  // (the mill's stock is the shaft's own material: what is left over the flats is the turned shaft's surface)
  Object.freeze({ name: 'matte steel', parts: [...STEEL_PARTS.filter((name) => !PLATE_PARTS.includes(name) && !WELDED_SHAFTS.includes(name)), 'made-mill-stock'], ...TOUR_STEEL }),
  Object.freeze({ name: 'matte steel stock', parts: ['made-shaft-stock', 'made-cage-stock', 'made-mill-body'], ...TOUR_STEEL, stock: TOUR_STOCK }),
  // (realism-20261217: and while the rack mount is welded, its heat tint, glow, corners and the arc's light: the
  // renderer's weld surface, read off the pose's weld field; off otherwise)
  Object.freeze({ name: 'matte steel plate', parts: [...PLATE_PARTS], ...TOUR_STEEL, plate: TOUR_PLATE, weld: true }),
  // (stage 2: and the shafts on stage in the shaft's weld, the same steel with the weld surface: the heat tint, glow and
  // the arc's real light while the shaft's weld field is on (insertWeldField), off otherwise; last, so the other looks
  // keep their places)
  Object.freeze({ name: 'matte steel shaft', parts: WELDED_SHAFTS.filter((name) => !SHAFT_PIECES[name]), ...TOUR_STEEL, weld: 'weld' }),
  // (process-20261222: the pieces of the two welds, each the same steel with its own finish until it is part of the whole, PIECE_FINISH)
  ...Object.entries(SHAFT_PIECES).map(([name, own]) => Object.freeze({ name: `matte steel ${own.name}`, parts: [name], ...TOUR_STEEL, weld: 'weld', own: own.finish })),
  ...MOUNT_PIECES.map((piece) => Object.freeze({ name: `matte steel ${piece.name}`, parts: [piece.name], ...TOUR_STEEL, plate: TOUR_PLATE, weld: true, own: piece.finish })),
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
// The chips: fresh-cut steel (both sides drawn; a thin ribbon). (round 3: the matte steel's response, a little
// lighter, as the stock's cut faces are; nothing shiny)
// (round 5, the coordinator: they read as clear glass rings; CHIP_SHADER draws them as opaque ribbon: the outer face
// brighter, the inner dull, dark edges, torn ends, straw and blue heat tints)
const CHIP_MATERIAL = Object.freeze({ color: steelHex(1.215), roughness: 0.48, metalness: 0.85, side: 'double', shader: CHIP_SHADER });
const ROD_MATERIAL = Object.freeze({ color: '#b98d5f', roughness: 0.36, metalness: 0.85, heat: true, arcLit: true });
// (machining-20261216, round 4: the steel with its colour changed, see-through over it: the steel's roughness and
// metalness, lit and tone-mapped as the steel is, receiving its shadows; its colour per vertex, TINT_STOPS)
// (the tint fades where its face turns edge-on, |n.v| from 0.3 down to 0.08: the mount's tab, edge-on in its camera,
// otherwise drew its whole gradient as a one-pixel bluish line at the silhouette)
export const TINT_FACING = Object.freeze([0.08, 0.3]);
// realism-20261217: the rack mount's weld (REFERENCE_NOTES.md). The bead: the steel, a little smoother where it froze from
// liquid, its colour per vertex the oxide it took as it cooled (OXIDE), glowing while hot. The pool: liquid steel,
// glossy, glowing yellow-white in its middle to orange at its freezing rim, its surface moving (poolSurface), the arc's
// light glinting in it. The arc: its column a cool white added glow (beamFalloff), the glare round it a soft light seen
// face-on (softBillboard: a faint blue-white halo, a white-hot core at the tungsten's point). The torch: ceramic, rubber
// and plastic (no metal shine); the tungsten, ground metal. The arc's and the pool's own light on the torch, the bead,
// the rod and the plates is the renderer's real arc light (arcLit's mode 1, the plate look's weld surface).
// (stage 2: smoother than the plate, 0.3, was 0.4, as metal that froze from liquid is; its fine ripples, their crisp rims,
// a little smoother on their crowns and darker in the valleys between, from its shader: the renderer's bead scale,
// MOUNT_FINE)
const MOUNT_BEAD_MATERIAL = Object.freeze({ color: '#ffffff', vertexColors: true, roughness: 0.58, metalness: 0.85, heat: true, heatGain: 2.0, arcLit: true, receiveShadow: true,
  bead: Object.freeze({ ripples: MOUNT_FINE.ripples, length: MOUNT_SEAM_MM, bow: MOUNT_FINE.bow, depth: MOUNT_FINE.depth, fill: Object.freeze([0.34, 0.66]), unit: MM }) });
// (stage 2: more mirror, metalness 0.8, was 0.6)
// (stage 2) The shaft's beads: the mount's bead material with their own fine ripples (INSERT_FINE)
// (correction round: satin, roughness 0.5, was the mount's 0.3, and its ripples' shading 0.3 of the mount's, so the bead
// reads as the owner's grey welds, part of the shaft, not a bright ring slipped on; and lit by a duller fill (fill
// [0.3, 0.5], the mount's bead [0.1, 0.85]), so its slopes facing away are no darker than the shaft's and its crown
// does not shine like a polished ring)
const INSERT_BEAD_MATERIAL = Object.freeze({ ...MOUNT_BEAD_MATERIAL, bead: Object.freeze({ ripples: INSERT_FINE.ripples, length: INSERT_SEAM_MM, bow: INSERT_FINE.bow, depth: 1.3 * INSERT_FINE.depth, rim: INSERT_FINE.rim, shade: 1.2, fill: Object.freeze([0.16, 0.6]), unit: MM, field: 'weld' }) });
// (last look round: its foot fading in over its lowest 1 mm, beamFoot, so the pool's crown, which rises through it,
// shows no edge where it cuts the bell)
const MOUNT_ARC_MATERIAL = Object.freeze({ color: '#c9dcff', basic: true, additive: true, transparent: true, toneMapped: false, side: 'double', beam: 0.55, beamFoot: Object.freeze([-0.5 * MM, 0.35 * MM]), overlay: true });
// (display-space values over the quad's radius GLARE_RADIUS mm: a white-hot core about 1 mm across, and a faint cool
// skirt falling as 1 / (1 + halo d^2), gone well inside the quad's edge, so no disc and no over-exposure)
export const MOUNT_GLARE = Object.freeze({ halo: 9, core: 60, haloColour: Object.freeze([0.3, 0.32, 0.37]), coreColour: Object.freeze([0.2, 0.2, 0.21]) });
const MOUNT_GLARE_MATERIAL = Object.freeze({ color: '#ffffff', basic: true, additive: true, transparent: true, toneMapped: false, overlay: true, billboard: MOUNT_GLARE });
const MOUNT_TORCH_MATERIAL = Object.freeze({ color: '#ffffff', roughness: 0.48, metalness: 0, vertexColors: true, arcLit: true });
const TUNGSTEN_MATERIAL = Object.freeze({ color: '#a4a8ad', roughness: 0.32, metalness: 1, arcLit: true });
export const MADE_PARTS = Object.freeze({
  stock: ['made-shaft-stock', 'made-mill-stock', 'made-cage-stock'],
  tools: ['made-lathe-chuck', 'made-lathe-chuck-2', 'made-lathe-tool', 'made-lathe-tool-2', 'made-lathe-drill', 'made-lathe-drill-2', 'made-lathe-centre-drill', 'made-lathe-centre',
    'made-cage-chuck', 'made-cage-chuck-2', 'made-cage-tool', 'made-cage-tool-2', 'made-cage-drill', 'made-cage-bar', 'made-cage-bar-2',
    'made-mill-cutter', 'made-mill-drill', 'made-mount-torch', 'made-mount-tungsten'],
  // (stage 2: the shaft's seams use the mount's torch, tungsten, arc, glare and pool; made-torch, made-arc,
  // made-arc-glow, made-weld-pool and the shaft's tint and light overlays are gone: the shaft's own weld surface)
  beads: ['made-insert-beads', 'made-mount-beads'],
  // (machining-20261216) the machines' standing parts, and the chips
  machines: ['made-lathe-head', 'made-lathe-head-2', 'made-lathe-bed', 'made-lathe-tail', 'made-lathe-tail-2', 'made-lathe-saddle', 'made-lathe-saddle-2', 'made-cage-head', 'made-cage-head-2', 'made-cage-bed', 'made-mill-table', 'made-mill-head', 'made-mill-head-2'],
  chips: ['made-chips'],
  // (machining-20261216) the V-blocks, their clamps and the clamps' screws; and the weld's glow, pool, filler rod, heat
  // tint and light
  holding: ['made-mill-vblock', 'made-mill-clamp', 'made-mill-screw', 'made-mill-vblock-2', 'made-mill-clamp-2', 'made-mill-screw-2'],
  // (realism-20261217: the mount's tint and light are on its plate's own surface now; its arc, glare and pool its own)
  // (correction round: no pool body, the bead's leading end is the pool)
  weld: ['made-filler-rod', 'made-mount-arc', 'made-mount-glare'],
  // (process-20261222) the rack mount's three plates before they are one, bodies of the published part 16
  plates: MOUNT_PIECES.map((piece) => piece.name),
});
// ---- the machines round the work (machining-20261216; schematic, not recorded) ----
// Each lathe's up (the machine's vertical) is square to its axis and toward the camera of its beat, the tools in front
// (screen bottom) and the bed behind; the mill's up is the cutter's axis. A machine's standing parts are placed in a
// frame: X along the part's axis, Y the machine's up.
const LATHE_UP = new Map([[SHAFT_TURN, MADE_FRAMES.shaft.radial(-Math.PI / 2 - SHAFT_TILT)], [CAGE_TURN, MADE_FRAMES.cage.e2]]);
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
const LATHE_FOCUS = new Map([[SHAFT_TURN, { s: 60, near: 8000, far: 19000 }], [CAGE_TURN, { s: 10, near: 45, far: 125 }]]);
const MILL_FOCUS = { focus: vAdd(MADE_FRAMES.shaft.point(14), vScale(MILL_UP, FLAT.distance * MM)), near: 50 * MM, far: 150 * MM };
// The standing parts (headstocks, beds, the mill's table and head) at most this present: light grey forms behind the
// work, never a dark backdrop to it or to the caption.
const STAND = 1;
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
// The cage lathe's saddle and tailstock (steering-wow-20261221): parts the kit brings (its nodes cage-saddle and cage-tail),
// on the bed and there as long as it is. Neither turns round with the cage. Where the carriage is along the bed (s, mm):
// see CAGE_CARRIAGE; between the two setups it runs from the bar's place to the second turning tool's while the cage turns.
function cageCarriageAt(v) {
  const part = CAGE_TURN, frame = part.frame, clampTo = (name) => Math.min(1 + cageOp(name, true) + (name === 'turnTop' ? 2 : 1) - 1e-4, Math.max(1 + cageOp(name) + 1e-4, v));
  const s = (name) => vDot(vSub(cageToolAt(name, clampTo(name), CAGE_TOOL_PHI).position, frame.o), frame.u) / MM, turned = (at) => 2 * CAGE_MIDDLE - at;
  if (v < 1 + cageOp('barTop')) return s('turnTop');
  if (v < 1 + CAGE_SWAP) return s('barTop') + CAGE_CARRIAGE.post;
  if (v < 1 + cageOp('turnEnd')) return s('barTop') + CAGE_CARRIAGE.post + (turned(s('turnEnd')) - s('barTop') - CAGE_CARRIAGE.post) * smoothM((opAt(v, CAGE_SWAP) - 0.2) / 0.6);
  return v < 1 + cageOp('barEnd') ? turned(s('turnEnd')) : turned(s('barEnd')) + CAGE_CARRIAGE.post;
}
export const CAGE_STANDS = (() => {
  const { frame } = CAGE_TURN, bed = bedPlace(CAGE_TURN, 'cage'), up = LATHE_UP.get(CAGE_TURN), back = machineQuaternion(vScale(frame.u, -1), up);
  const stand = (place, name = 'made-cage-stand') => { const raw = (c) => { const at = bed(c); return at.visible ? { ...at, ...place(c.cage || 0) } : at; }; return (c, pose) => cageRides(name, raw)(c, pose); };
  return Object.freeze([
    Object.freeze({ name: 'made-cage-saddle', node: 'cage-saddle', place: stand((v) => ({ position: frame.point(cageCarriageAt(v)) }), 'made-cage-saddle') }),
    Object.freeze({ name: 'made-cage-tail', node: 'cage-tail', place: stand(() => ({ position: frame.point(CAGE_CARRIAGE.tail), quaternion: back }), 'made-cage-tail') }),
  ]);
})();
// The mill's table, V-blocks and clamps: in as the cutter comes in; they hold the finished shaft through the beat's
// dwell and leave after it (the mill channel's last unit, 7 to 8, after the last hole).
const MILL_DONE = 1 + MILL_OPS;
// (realism-20261217: in over 1.1 to 1.35 (about 1.39 to 1.60 s into the beat), out over 7.05 to 7.55 (about 10.33 to
// 10.58 s): about 0.2 s each, a dither of the whole machine (the shop look), nothing white)
// (round 6, the coordinator: a dissolve of about 0.2 s, so no still sits in it: in 0.17 of a unit (0.2 s), out in 0.29 (0.2 s))
const millPresence = (v) => (v > 1 ? Math.min(smoothM((v - 1.1) / 0.17), 1 - smoothM((v - MILL_DONE - 0.05) / 0.29)) : 0);
// (steering-wow-20261221: staged, the table, V-blocks and stirrups ride together, millStage)
const millRides = (place) => (c, pose) => {
  const stage = millStage(c);
  if (stage === undefined) return place(c, pose);
  if (!stage) return { visible: false };
  const at = place({ ...c, mill: Math.min(MILL_DONE, Math.max(1.4, c.mill || 0)) }, pose);
  return at.visible ? { ...at, position: vAdd(at.position, vAdd(vScale(MILL_UP, stage.up * MM), vScale(MADE_FRAMES.shaft.u, stage.along * MM))) } : at;
};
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
// (guides-polish-20261222: open sooner after a cut and closed later before the next, for the tool now goes and comes while the shaft turns)
export function clampOpenAt(v) {
  let open = 0;
  for (let k = 0; k + 1 < MILL_OPS; k++) {
    if (MILL_INDEX_DEG[k] === MILL_INDEX_DEG[k + 1]) continue;
    const a = opAt(v, k), b = opAt(v, k + 1);
    open = Math.max(open, Math.min(smoothM((a - 0.808) / 0.082), 1 - smoothM((b - 0.15) / 0.045)));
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
    const lift = CLAMP.lift * Math.max(clampOpenAt(v), millStage(c)?.open || 0), turn = 2 * Math.PI * lift / CLAMP.pitch;
    return { visible: true, opacity: 1, position: vAdd(frame.point(x), vScale(MILL_UP, (CLAMP.seat + lift) * MM)),
      quaternion: multiplyQuaternions(basisZ(MILL_UP, along), [0, 0, Math.sin(turn / 2), Math.cos(turn / 2)]), fade: { ...HOLDING_FADE, presence } };
  };
}
// The mill's spindle speed as drawn (machining-20261216; the owner: the mill's tool must turn): 0.9 of a turn a second,
// clockwise seen from above (from the spindle), the hand that lifts the right-hand flutes' chips. At 60 frames a second
// a turn of 5.4 degrees a frame (10.8 at 30): well under half the end mill's 90 degree flute spacing, so it never reads as
// standing still or turning backwards. (steering-process-20261222, an agent decision: it was 2; the view is on the cutter now, and its
// four flutes flickered across it eight times a second, over a third of a 341 x 256 px window.) A function of the tour's time (seeking shows the same angle); it keeps turning
// while the shaft is indexed, as a spindle would.
export const SPINDLE = Object.freeze({ turnsPerSecond: 0.9, direction: 'clockwise from above' });
const spinAt = (pose) => -2 * Math.PI * SPINDLE.turnsPerSecond * (pose?.t || 0);
// Both lathes' (release round, 2026-12-22): 0.45 of a turn a second, so one of the chuck's three dark jaws passes a point 1.35
// times a second, each with two or three edges. They passed 7 to 9 times a second, which strobed across the bright chuck face in
// the close views (more than three flashes a second over a quarter of a 341 x 256 px window is a risk for photosensitive viewers;
// at 0.75 the jaws' steps still flashed over 0.7 of it). latheTurns, cageTurns: at this speed while they run; half of it, on
// average, over each start and stop.
export const LATHE_SPINDLE = Object.freeze({ turnsPerSecond: 0.45, jaws: 3 });
const latheTurn = (steady, ramps = 0) => LATHE_SPINDLE.turnsPerSecond * (steady + ramps / 2); // turns after so many seconds at speed and of starting or stopping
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
    Object.freeze({ name: `${prefix}-head`, material: CASTING, build: () => headstockGeometry(k, H, head), place: headPlace(part, channel, 'first', headFront(part, 'first')) }),
    Object.freeze({ name: `${prefix}-head-2`, material: CASTING, build: () => headstockGeometry(k, H, head), place: headPlace(part, channel, 'second', headFront(part, 'second')) }),
    // (machining-20261216: the shaft's bed runs on under its tailstocks)
    Object.freeze({ name: `${prefix}-bed`, material: CASTING, build: () => latheBedGeometry(k, H, part.s0 - (part === SHAFT_TURN ? 210 : 150), part.s1 + (part === SHAFT_TURN ? 225 : 150)), place: bedPlace(part, channel) }),
    ...(part === SHAFT_TURN ? [
      Object.freeze({ name: `${prefix}-tail`, material: CASTING, build: () => tailstockGeometry(k, H), place: tailstockPlace('first') }),
      Object.freeze({ name: `${prefix}-tail-2`, material: CASTING, build: () => tailstockGeometry(k, H), place: tailstockPlace('second') }),
      // (round 3) each turning tool's saddle, on the ways under its cross slide
      Object.freeze({ name: `${prefix}-saddle`, material: CASTING, build: () => saddleGeometry(k, H, 1), place: saddlePlace('turnTop') }),
      Object.freeze({ name: `${prefix}-saddle-2`, material: CASTING, build: () => saddleGeometry(k, H, -1), place: saddlePlace('turnEnd') }),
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
// realism-20261217 (machines): the shaft's lathe as a shop shows it (project-model-tour-steering-machines-20261221.js:
// the parts in more detail, each with its finish per vertex and its own occlusion, and the shop look). The same frames,
// places and names; a part's opacity is its presence (the shop look shows a part coming or going as a fine dither of
// the part itself, lightened toward the page as it goes, never a see-through ghost over the work).
// realism-20261217 (faults 2 and the phone's dotted saddle): the shaft's lathe is staged as one machine. It comes in
// as a whole with the bar (a short dissolve early in the channel's first unit) and goes as a whole, as quickly, after
// the last operation; nothing of it comes or goes in between by fading. The turning tools stand parked on their saddles
// from the start (not in and out per cut); the tailstock slides back for the drill (as before). At the change of ends
// (the swap) the first setup (headstock, chuck, saddle and tool toward the head end; the tailstock, its drill parked
// in its quill, toward its end) slides apart along the bed, off the stage, over the first half; the second setup
// slides in over the second half, its headstock and chuck from beyond the bar's top end, its saddle, tool, tailstock
// and drill from beyond the pinion end. (Agent decisions: the slides are a stage device; a lathe's headstock does not
// travel.) A pure function of the channel.
// (realism-20261217, the coordinator: the dissolve showed as dots on the phone; about 0.2 s each way, on the steep
// part of the channel's ramps, so no hold, step or still lands in it: in over 0.2 to 0.8 of the first unit (about
// 1.10 to 1.30 s into the beat), out over 0.12 to 0.56 of the unit after the last operation (about 10.25 to 10.45 s))
export const SHAFT_STAGE = Object.freeze({ run: 300, swap: SHAFT_TURN.ops.findIndex((op) => op.kind === 'swap'), end: 1 + SHAFT_TURN.ops.length, enter: [0.2, 0.6], leave: [0.12, 0.44] });
const stageIn = (v) => (v > 0 ? Math.min(smoothM((v - SHAFT_STAGE.enter[0]) / SHAFT_STAGE.enter[1]), 1 - smoothM((v - SHAFT_STAGE.end - SHAFT_STAGE.leave[0]) / SHAFT_STAGE.leave[1])) : 0);
const stageOut1 = (v) => smoothM(opAt(v, SHAFT_STAGE.swap) / 0.5);
const stageOut2 = (v) => 1 - smoothM((opAt(v, SHAFT_STAGE.swap) - 0.5) / 0.5);
// A tool's place parked before its first use and after its last (the cut's own path in between).
function parkedTool(name, v) {
  const uses = SHAFT_TURN.ops.map((op, k) => (op.tool === name ? k : -1)).filter((k) => k >= 0);
  const a = 1 + uses[0] + 1e-4, b = 1 + uses[uses.length - 1] + 1 - 1e-4;
  return latheToolAt(SHAFT_TURN, name, Math.min(b, Math.max(a, v)), SHAFT_TOOL_PHI);
}
const SHAFT_STAGED = (() => {
  const part = SHAFT_TURN, frame = part.frame, u = frame.u, up = LATHE_UP.get(part), run = SHAFT_STAGE.run;
  // (steering-wow-20261221: with latheSet the setup, its rise and its closing onto the bar come from there (latheStage): the
  // machine comes and goes as one object along a path or out of the picture, never by a dither, and does not slide apart)
  const shown = (c, setup) => {
    const stage = latheStage(c);
    if (stage !== undefined) return stage && stage.setup === setup ? { presence: 1, off: 0, move: vAdd(vScale(up, stage.up * MM), vScale(u, stage.along * MM)), stage } : null;
    const v = c.lathe || 0, presence = stageIn(v);
    if (!(presence > 0)) return null;
    const off = setup === 1 ? stageOut1(v) : stageOut2(v);
    return off < 1 ? { presence, off, move: [0, 0, 0] } : null;
  };
  const pose = (position, quaternion, at) => ({ visible: true, opacity: 1, position: vAdd(position, at.move), quaternion, fade: { ...latheFade(part, 1), presence: at.presence } });
  const hidden = { visible: false }, along = (point, mm) => vAdd(point, vScale(u, mm * MM));
  const tailAway = (at) => 0.5 * (at.stage?.away || 0) + Math.max(0, -(at.stage?.along || 0)) / run; // (of `run`)
  // (staged, the carriage runs on after its last pass, behind its tailstock, out of the close view: mm)
  const runBack = (at, v) => (at.stage && at.stage.setup === 1 ? LATHE_STAGE.clear * smoothM((v - 4.94) / 0.055) : 0);
  // (steering-process-20261222: and it waits further out along the bed until its first pass, with its saddle, the tailstock and its live centre, all as far, so
  // that its post does not stand before the bar and none of them comes nearer to another)
  const waits = (at, v) => (at.stage && at.stage.setup === 1 && v < 3.2 ? SHAFT_CHANGE.waits * (1 - smoothM(between(v, 3, 3.17))) : 0);
  const spin = (c) => frame.radial(2 * Math.PI * (c.latheTurns === undefined ? CHUCK_TURNS * (c.lathe || 0) : c.latheTurns));
  const chuck = (which) => (c) => {
    const at = shown(c, which === 'first' ? 1 : 2);
    if (!at || at.stage?.change?.sink >= 1) return hidden;
    // (steering-process-20261222: one chuck, in one place, whichever end it holds)
    if (at.stage?.change) return pose(chuckPose(part, 'first').position, basisZ(u, spin(c)), at);
    const p = chuckPose(part, which), sign = which === 'first' ? -1 : 1;
    return pose(along(p.position, sign * run * at.off), basisZ(p.flip ? vScale(u, -1) : u, spin(c)), at);
  };
  const head = (which) => {
    const sign = which === 'first' ? -1 : 1, quaternion = machineQuaternion(vScale(u, -sign), up);
    return (c) => { const at = !workOnly(c) && shown(c, which === 'first' ? 1 : 2); return at ? pose(frame.point(headFront(part, which) + sign * run * at.off), quaternion, at) : hidden; };
  };
  // (steering-wow-20261221: the second setup's turning tool faces its end out of the picture, so staged it is not drawn: only
  // that end's drill is seen at work)
  const tool = (name, setup) => (c) => {
    // (steering-process-20261222: one turning tool: it waits out of the picture while the ends are changed, then turns the collar down)
    if (name === 'turnTop' && c.toolOff !== undefined && (c.toolOff > 0 || c.latheChange > 0)) {
      const at = shown(c, 1) || shown(c, 2), second = c.latheChange >= 2.5, k = second ? SHAFT_STAGE.swap + 1 : 3;
      const t = at && c.toolOff < 1 && parkedTool(second ? 'turnEnd' : 'turnTop', cutOnly(c.lathe || 0, k));
      if (!t) return hidden;
      const s = vDot(vSub(t.position, frame.o), u) / MM, r = Math.hypot(...vSub(t.position, frame.point(s))) / MM, gone = toolGoes(c.toolOff, second ? 2 * SHAFT_CHANGE.centre - s : s, OFF.shaft);
      return pose(frame.point(gone.s, r + gone.out, SHAFT_TOOL_PHI), parkedTool('turnTop', 3).quaternion, at);
    }
    const at = shown(c, setup), t = at && !(at.stage && setup === 2) && parkedTool(name, c.lathe || 0);
    if (!t?.visible) return hidden;
    return pose(along(t.position, runBack(at, c.lathe || 0) + waits(at, c.lathe || 0) - run * at.off), t.quaternion, at);
  };
  const saddle = (name, setup) => {
    const quaternion = machineQuaternion(u, up);
    return (c) => {
      const at = !workOnly(c) && shown(c, setup), t = at && !(at.stage && setup === 2) && parkedTool(name, c.lathe || 0);
      if (!t?.visible) return hidden;
      return pose(frame.point(vDot(vSub(t.position, frame.o), u) / MM + runBack(at, c.lathe || 0) + waits(at, c.lathe || 0) - run * at.off), quaternion, at);
    };
  };
  const tail = (which) => {
    const raw = tailstockPlace(which), sign = which === 'first' ? 1 : -1;
    return (c) => {
      const v = c.lathe || 0, at = !workOnly(c) && shown(c, which === 'first' ? 1 : 2);
      if (!at) return hidden;
      // (the raw place's s and turn, at a channel value where it stands)
      const r = raw({ lathe: which === 'first' ? Math.min(v, 1 + TAILSTOCK.drillOp + 0.85) : Math.min(SHAFT_STAGE.end - 0.01, Math.max(v, 1 + SHAFT_STAGE.swap + 0.99)) });
      return r.visible ? pose(along(r.position, sign * run * (at.off + tailAway(at)) + waits(at, v)), r.quaternion, at) : hidden;
    };
  };
  // The live centre (steering-wow-20261221: staged, it rides in its tailstock's quill from the machine's arrival and turns
  // with the bar once it is in it).
  const centre = (c) => {
    const at = shown(c, 1);
    if (!at?.stage) return liveCentrePlace(c);
    const v = c.lathe || 0, a = opAt(v, CENTRE_HOLD.first), b = opAt(v, CENTRE_HOLD.last);
    const off = c.quillOff;
    if (v >= 1 + CENTRE_HOLD.last + (off === undefined ? 0.995 : 1) || off >= 1) return hidden;
    const out = (1 - smoothM(a / 0.15)) + (off === undefined ? smoothM((b - 0.82) / 0.08) : 0), leave = OFF.line * (off || 0);
    return pose(frame.point(CENTRE_HOLD.tip + CENTRE_HOLD.back * out + Math.max(0, -at.stage.along) + waits(at, v) + leave), basisZ(u, spin(c)), at);
  };
  // The drills ride with their tailstocks while parked in the quill: the top end's from the end of its bore, the pinion
  // end's from its tailstock's arrival to its bore.
  const drill = (name, which) => {
    const k = SHAFT_TURN.ops.findIndex((op) => op.tool === name), raw = (v) => latheToolAt(part, name, v, SHAFT_TOOL_PHI), sign = which === 'first' ? 1 : -1;
    return (c) => {
      const v = c.lathe || 0, at = shown(c, which === 'first' ? 1 : 2);
      if (!at || (at.stage && which === 'first' && v < 1 + k)) return hidden;
      // (steering-process-20261222: the pinion end's drill comes along the spindle's line from out of the picture, and goes back there)
      if (at.stage && c.quillOff !== undefined) {
        if (c.quillOff >= 1 || (which === 'first') !== (c.latheChange || 0) < 2.5) return hidden;
        const t = raw(cutOnly(v, k)), [position, quaternion] = which === 'first' ? [t.position, t.quaternion] : [SECOND_SETUP().point(t.position), multiplyQuaternions(SECOND_SETUP().q, t.quaternion)];
        return pose(vAdd(position, vScale(u, OFF.line * c.quillOff * MM)), quaternion, at);
      }
      if (which === 'first' && v < 1 + k + 0.8) { const t = raw(v); return t?.visible ? { ...t, fade: { ...latheFade(part, 1), presence: Math.min(t.opacity, at.presence) }, opacity: 1 } : hidden; }
      const t = raw(Math.min(1 + k + 1 - 1e-4, Math.max(1 + k + 1e-4, v)));
      if (!t?.visible) return hidden;
      return pose(along(t.position, sign * run * (at.off + tailAway(at))), t.quaternion, at);
    };
  };
  const bed = (c) => { const at = !workOnly(c) && (shown(c, 1) || shown(c, 2)); return at ? pose(frame.point(0), machineQuaternion(u, up), at.stage ? at : { ...at, presence: stageIn(c.lathe || 0) }) : hidden; };
  return {
    'made-lathe-chuck': chuck('first'), 'made-lathe-chuck-2': chuck('second'), 'made-lathe-head': head('first'), 'made-lathe-head-2': head('second'),
    'made-lathe-tool': tool('turnTop', 1), 'made-lathe-tool-2': tool('turnEnd', 2), 'made-lathe-saddle': saddle('turnTop', 1), 'made-lathe-saddle-2': saddle('turnEnd', 2),
    'made-lathe-tail': tail('first'), 'made-lathe-tail-2': tail('second'), 'made-lathe-drill': drill('drillTop', 'first'), 'made-lathe-drill-2': drill('drillEnd', 'second'),
    'made-lathe-bed': bed, 'made-lathe-centre': centre,
    // (steering-wow-20261221: staged, the bar comes centred: its centre drill is not drawn)
    'made-lathe-centre-drill': (c) => (c.latheSet === undefined ? latheToolPlace(part, 'lathe', 'centreTop', SHAFT_TOOL_PHI)(c) : hidden),
  };
})();
const shopShown = (place) => (c, pose) => {
  const at = place(c, pose);
  if (!at.visible) return at;
  const presence = Math.min(at.opacity ?? 1, at.fade?.presence ?? 1);
  if (!(presence > 0)) return { visible: false };
  return { ...at, opacity: 1, fade: { focus: [0, 0, 0], near: 1e6, far: 2e6, ...at.fade, presence } };
};
// (stage 2) Parts built the same (the second setup's headstock and tailstock, the turning tools, the cage's boring bars, the
// mill's second V-block, clamp and screw) are built once and share their arrays: the tour's first frame builds every part.
// (Nothing writes into a built part's arrays but its occlusion bake, which is the same for both.)
const SHOP_BUILT = new Map();
const builtOnce = (key, build) => (o) => {
  const at = `${key}:${Boolean(o?.defer)}`;
  if (!SHOP_BUILT.has(at)) SHOP_BUILT.set(at, build(o));
  return SHOP_BUILT.get(at);
};
// The old builders' colours, read as the shop's finishes (the drills and the centre drill keep their geometry).
const SHOP_TOOL_FINISHES = [[MACHINE_COLOURS.drill, FINISH.dark], [MACHINE_COLOURS.steel, FINISH.dark], [MACHINE_COLOURS.knurl, FINISH.thread],
  [MACHINE_COLOURS.quill, FINISH.ground], [MACHINE_COLOURS.ground, FINISH.ground], [MACHINE_COLOURS.socket, FINISH.black]];
const SHOP_LATHE = (() => {
  const { k, H, body, jaw, head } = latheSize(SHAFT_TURN), part = SHAFT_TURN, chuck = (grip) => (o) => shopChuck({ R: k, L: body, grip, gripLength: CHUCK_GRIP, jaw }, o);
  const saddle = (dir) => (o) => shopSaddle({ k, H, dir, top: SADDLE.top, length: SADDLE.length, front: SADDLE.front }, o);
  return {
    'made-lathe-chuck': chuck(part.R0), 'made-lathe-chuck-2': chuck(secondGrip(part)),
    'made-lathe-head': builtOnce('lathe-head', (o) => shopHeadstock({ k, H, length: head }, o)), 'made-lathe-head-2': builtOnce('lathe-head', (o) => shopHeadstock({ k, H, length: head }, o)),
    // (the bed runs on under the tailstocks' way out)
    'made-lathe-bed': (o) => shopBed({ k, H, from: part.s0 - 210, to: part.s1 + 225 }, o),
    'made-lathe-tail': builtOnce('lathe-tail', (o) => shopTailstock({ k, H }, o)), 'made-lathe-tail-2': builtOnce('lathe-tail', (o) => shopTailstock({ k, H }, o)),
    'made-lathe-saddle': saddle(1), 'made-lathe-saddle-2': saddle(-1),
    'made-lathe-centre': (o) => shopLiveCentre({ quillLength: QUILL_LENGTH }, o),
  };
})();
// (steering-process-20261222, its last round: these headstocks, drawn when the machine's files did not come, go by `recede` 1 as the kit's does, by a
// dither of themselves: they had stayed behind the words)
const headGoes = (name, place) => (!/-head(-2)?$/.test(name) ? place : (c, pose) => { const at = place(c, pose), left = 1 - smoothM(((c.recede || 0) - 0.5) / 0.5); return at.visible && left < 1 ? { ...at, opacity: Math.min(at.opacity ?? 1, left) } : at; });
const shopLathe = (spec) => {
  if (!spec.name.startsWith('made-lathe-')) return spec;
  let build = SHOP_LATHE[spec.name];
  if (spec.up) { const sign = Math.sign(localUp(spec.place, 'lathe', LATHE_UP.get(SHAFT_TURN))[2]) || 1; build = builtOnce(`turning-tool:${sign}`, (o) => shopTurningTool({ up: sign, slide: true, saddleTop: SADDLE.top, slideY: SADDLE.slide }, o)); }
  if (!build && spec.build) { const old = spec.build; build = () => shopWrap(old(), SHOP_TOOL_FINISHES); }
  return Object.freeze({ ...spec, material: SHOP_MATERIAL, build, place: shopShown(headGoes(spec.name, SHAFT_STAGED[spec.name] || spec.place)), shadow: true });
};
// realism-20261217 (round 6, the coordinator: the mill and the cage to the shaft lathe's level): the cage's lathe as a
// shop shows it, as the shaft's (its chucks, headstocks, bed and turning tools the shaft lathe's parts in the cage's
// sizes; its drill and boring bars in the shop look, the bars with a carbide insert in a pocket), each coming and going
// as a short dither of itself. The drill's quill and the bars' sleeves run on back off the stage (an end the stage makes,
// not a fog). The cage's lathe has no tailstock or saddle (unchanged); its turning tools carry their cross slides.
const CAGE_REACH = 230;
const SHOP_CAGE = (() => {
  const part = CAGE_TURN, { k, H, body, jaw, head } = latheSize(part), chuck = (grip) => (o) => shopChuck({ R: k, L: body, grip, gripLength: CHUCK_GRIP, jaw }, o);
  return {
    'made-cage-chuck': chuck(part.R0), 'made-cage-chuck-2': chuck(secondGrip(part)),
    'made-cage-head': builtOnce('cage-head', (o) => shopHeadstock({ k, H, length: head }, o)), 'made-cage-head-2': builtOnce('cage-head', (o) => shopHeadstock({ k, H, length: head }, o)),
    'made-cage-bed': (o) => shopBed({ k, H, from: part.s0 - 150, to: part.s1 + 150 }, o),
    'made-cage-drill': () => shopWrap(drillAssemblyGeometry(12.2, 80, 22, CAGE_REACH), SHOP_TOOL_FINISHES),
    'made-cage-bar': builtOnce('cage-bar', (o) => shopBoringBar({ radius: 6, back: CAGE_REACH }, o)), 'made-cage-bar-2': builtOnce('cage-bar', (o) => shopBoringBar({ radius: 6, back: CAGE_REACH }, o)),
  };
})();
const shopCage = (spec) => {
  if (!spec.name.startsWith('made-cage-') || spec.name === 'made-cage-stock') return spec;
  let build = SHOP_CAGE[spec.name];
  if (spec.up) { const sign = Math.sign(localUp(spec.place, 'cage', LATHE_UP.get(CAGE_TURN))[2]) || 1; build = builtOnce(`turning-tool:${sign}`, (o) => shopTurningTool({ up: sign, slide: true, saddleTop: SADDLE.top, slideY: SADDLE.slide }, o)); }
  if (!build) return spec;
  return Object.freeze({ ...spec, material: SHOP_MATERIAL, build, place: shopShown(headGoes(spec.name, (c, pose) => cageRides(spec.name, spec.place)(c, pose))), shadow: true });
};
// The mill's tools' finishes (their lands ground, their flutes dark) and its V-blocks' strap clamps (mm, in the block's
// frame: along the block where the strap lies, clear of the stirrup at CLAMP.x0 to x1; the stud in the table's slot at
// MILL_TABLE.slots' +-60; the strap's nose on the wing's top, its heel on a step block near the table's edge).
// (steering-process-20261222: not drawn, here as in the kit, MILL_STRAPS_OFF: they stood behind the words; the chips still keep clear of where they were)
const MILL_TOOL_FINISHES = [[MILL_LANDS[0], FINISH.ground], [MILL_LANDS[1], FINISH.dark]];
const MILL_STRAPS = Object.freeze({ x: Object.freeze([11, 23]), thick: 6, nose: 17.6, stud: MILL_TABLE.slots[2], heel: Object.freeze([84, 100]) });
const CAGE_STOCK_PLACE = cageTurned(stockPlace('cage'));
export const MADE_PROCEDURAL = Object.freeze([
  // (realism-20261217: the bar comes in with its lathe, as a dither of itself (the renderer's `dissolve`), not a
  // see-through ghost round the finished shaft)
  Object.freeze({ name: 'made-shaft-stock', group: 'lower_shaft_and_yoke', material: STEEL, vertices: turnedPoints(SHAFT_TURN) * 2 * RING, index: () => turnedIndex(SHAFT_TURN), cutMarks: true, dissolve: true, receive: false,
    positions: (pose, out, attributes) => turnedPositions(SHAFT_TURN, cutsOf(SHAFT_TURN, pose.channels?.lathe || 0), out, attributes?.tourCut?.array), changed: (pose) => `${pose.channels?.lathe || 0}`,
    // (steering-wow-20261221: slid in along its axis over the finished shaft, latheBar)
    // (steering-process-20261222: and turned end for end in the picture, shaftChange)
    place: (c) => {
      const v = c.lathe || 0, change = c.latheSet === undefined ? null : shaftChange(c);
      if (!(v > 0)) return { visible: false };
      if (!change) return { visible: true, opacity: v < 1 ? stageIn(Math.min(v, 1)) : 1, position: vScale(SHAFT_TURN.frame.u, (c.latheBar || 0) * MM) };
      const by = shaftTurnedBy(change.turn, SHAFT_CHANGE.out * change.out);
      return { visible: true, opacity: 1, position: by.point([0, 0, 0]), quaternion: by.q };
    } }),
  ...latheParts('made-lathe', SHAFT_TURN, 'lathe', SHAFT_TOOL_PHI, [
    Object.freeze({ name: 'made-lathe-drill', material: TOOL, build: () => drillAssemblyGeometry(6.3, 70, 16, QUILL_LENGTH), place: latheToolPlace(SHAFT_TURN, 'lathe', 'drillTop', SHAFT_TOOL_PHI) }),
    Object.freeze({ name: 'made-lathe-drill-2', material: TOOL, build: () => drillAssemblyGeometry(7.8, 60, 16, QUILL_LENGTH), place: latheToolPlace(SHAFT_TURN, 'lathe', 'drillEnd', SHAFT_TOOL_PHI) }),
    // (machining-20261216, the owner: the long bar's far end supported) the centre drill and the live centre
    Object.freeze({ name: 'made-lathe-centre-drill', material: TOOL, build: centreDrillGeometry, place: latheToolPlace(SHAFT_TURN, 'lathe', 'centreTop', SHAFT_TOOL_PHI) }),
    Object.freeze({ name: 'made-lathe-centre', material: TOOL, build: liveCentreGeometry, place: liveCentrePlace }),
  ]).map((spec) => ({ ...spec, part: SHAFT_TURN })).map(finished('lathe', LATHE_UP.get(SHAFT_TURN))).map(shopLathe),
  ...latheStands('made-lathe', SHAFT_TURN, 'lathe').map(shopLathe),
  Object.freeze({ name: 'made-mill-stock', group: 'lower_shaft_and_yoke', material: STEEL, vertices: MILL_VERTICES, index: millIndex,
    positions: (pose, out) => millPositions(pose.channels?.mill || 0, out), changed: (pose) => `${pose.channels?.mill || 0}`, // (steering-wow-20261221: on the stage the shaft is drawn whole as it is cut, MILL_BODY; the caps and plugs are for its mesh)
    place: (c) => ({ visible: c.millSet === undefined && (c.mill || 0) > 0 && (c.mill || 0) < 1 + MILL_OPS }) }),
  // (machining-20261216: the cutter and the drill turn with their holders and the spindle's nose, the head stands still)
  // (realism-20261217, round 6: the mill as a shop shows it, project-model-tour-steering-machines-20261221.js: its
  // spindles, head, table, V-blocks (no strap clamps since 2026-12-22), stirrups and screws in the shop look; each comes and goes as a
  // short dither of itself (its presence, as the shaft's lathe), never a white shape over the shaft (fault 1))
  Object.freeze({ name: 'made-mill-cutter', material: SHOP_MATERIAL, shadow: true, spin: true, build: () => shopSpindle(shopWrap(endMillGeometry(CUTTER_RADIUS, 46, MILL_LANDS), MILL_TOOL_FINISHES), 30, false), place: shopShown(spun(toolFaded(millToolPlace('cutter'), 36, 120))) }),
  Object.freeze({ name: 'made-mill-head', material: SHOP_MATERIAL, shadow: true, build: (o) => shopMillHead({ top: millTop(30, false) }, o), place: shopShown(toolFaded(millToolPlace('cutter'), 36, 120)) }),
  Object.freeze({ name: 'made-mill-drill', material: SHOP_MATERIAL, shadow: true, spin: true, build: () => shopSpindle(shopWrap(drillGeometry(HOLE_RADIUS - 0.05, 46, MILL_LANDS), MILL_TOOL_FINISHES), 34, true), place: shopShown(spun(toolFaded(millToolPlace('drill'), 36, 120))) }),
  Object.freeze({ name: 'made-mill-head-2', material: SHOP_MATERIAL, shadow: true, build: (o) => shopMillHead({ top: millTop(34, true) }, o), place: shopShown(toolFaded(millToolPlace('drill'), 36, 120)) }),
  // (machining-20261216) the mill's table, and the V-blocks with their clamps (the owner: hold the shaft in V-blocks)
  Object.freeze({ name: 'made-mill-table', material: SHOP_MATERIAL, shadow: true, build: (o) => shopMillTable({ T: V_BLOCK.table - 0.003 }, o), place: shopShown(millRides(millStandPlace(STAND))) }),
  ...V_BLOCK.at.flatMap((at, i) => [
    Object.freeze({ name: `made-mill-vblock${i ? '-2' : ''}`, material: SHOP_MATERIAL, shadow: true, build: builtOnce('mill-vblock', (o) => shopVBlock(V_BLOCK, {}, o)), place: shopShown(millRides(vBlockPlace(at))) }),
    Object.freeze({ name: `made-mill-clamp${i ? '-2' : ''}`, material: SHOP_MATERIAL, shadow: true, build: builtOnce('mill-clamp', (o) => shopStirrup(CLAMP, V_BLOCK, o)), place: shopShown(millRides(vBlockPlace(at))) }),
    Object.freeze({ name: `made-mill-screw${i ? '-2' : ''}`, material: SHOP_MATERIAL, shadow: true, build: builtOnce('mill-screw', (o) => shopStirrupScrew(CLAMP, o)), place: shopShown(millRides(vScrewPlace(at))) }),
  ]),
  Object.freeze({ name: 'made-cage-stock', material: STEEL, vertices: turnedPoints(CAGE_TURN) * 2 * RING, index: () => turnedIndex(CAGE_TURN), cutMarks: true, dissolve: true, // (the shadows on it come up as its look settles: TOUR_STOCK.settle)
    positions: (pose, out, attributes) => turnedPositions(CAGE_TURN, cutsOf(CAGE_TURN, pose.channels?.cage || 0), out, attributes?.tourCut?.array), changed: (pose) => `${pose.channels?.cage || 0}`, place: (c, pose) => cageRides('made-cage-stock', CAGE_STOCK_PLACE)(c, pose) }),
  // (every cage part but the first chuck turns round with the cage)
  ...latheParts('made-cage', CAGE_TURN, 'cage', CAGE_TOOL_PHI, [
    Object.freeze({ name: 'made-cage-drill', material: TOOL, build: () => drillAssemblyGeometry(12.2, 80, 22), place: latheToolPlace(CAGE_TURN, 'cage', 'drill', CAGE_TOOL_PHI) }),
    Object.freeze({ name: 'made-cage-bar', material: TIPPED, build: () => boringBarGeometry(6, 60), place: latheToolPlace(CAGE_TURN, 'cage', 'barTop', CAGE_TOOL_PHI) }),
    Object.freeze({ name: 'made-cage-bar-2', material: TIPPED, build: () => boringBarGeometry(6, 60), place: latheToolPlace(CAGE_TURN, 'cage', 'barEnd', CAGE_TOOL_PHI) }),
  ]).map((spec) => (spec.name === 'made-cage-chuck' ? spec : Object.freeze({ ...spec, place: cageTurned(spec.place) })))
    .map((spec) => ({ ...spec, part: CAGE_TURN })).map(finished('cage', LATHE_UP.get(CAGE_TURN))).map(shopCage),
  ...latheStands('made-cage', CAGE_TURN, 'cage').map(shopCage),
  // (machining-20261216: and their heat, written with their surfaces)
  // (stage 2: the shaft's beads as the mount's, insertBeadSurface; they turn with the shaft, pose.roll)
  Object.freeze({ name: 'made-insert-beads', unlined: true, shadow: false, material: INSERT_BEAD_MATERIAL, vertices: INSERT_BEAD_VERTICES, index: () => beadIndex(INSERT_BEAD_S, INSERT_SEAMS.length, INSERT_STEPS),
    colors: () => new Float32Array(INSERT_BEAD_VERTICES * 3).fill(STEEL_RGB[1]), colorsMove: true, beadCoords: 4,
    positions: (pose, out, attributes) => insertBeadSurface(pose, out, attributes), normals: insertBeadNormals, changed: insertBeadKey, shape: insertBeadShape, place: beadPlace('weld', INSERT_SEAMS.length) }),
  // (realism-20261217: the mount's bead, its ripples and oxide colours: mountBeadSurface; its colours and heat change as it
  // cools, so its key carries the tour's time while any of it is cooling)
  // (process-20261222: the mount's three plates, each a closed body of the published part)
  ...MOUNT_PIECES.map((piece) => Object.freeze({ name: piece.name, group: 'fixed_frame', material: { like: 'mat_steel_part_16' }, body: Object.freeze({ of: 'mat_steel_part_16', near: piece.near }), place: (c) => piecePlace(piece, c) })),
  Object.freeze({ name: 'made-mount-beads', unlined: true, shadow: false, material: MOUNT_BEAD_MATERIAL, vertices: MOUNT_BEAD_VERTICES, index: mountBeadIndex,
    colors: () => new Float32Array(MOUNT_BEAD_VERTICES * 3).fill(STEEL_RGB[1]), colorsMove: true, beadCoords: 4,
    positions: (pose, out, attributes) => mountBeadSurface(pose, out, attributes), normals: mountBeadNormals, changed: mountBeadKey, shape: mountBeadShape, place: beadPlace('mount', MOUNT_SEAMS.length) }),
  // (realism-20261217) the mount's torch and tungsten, its arc, glare and pool (above)
  Object.freeze({ name: 'made-mount-torch', material: MOUNT_TORCH_MATERIAL, build: mountTorchGeometry, place: kitTorchPlace }),
  Object.freeze({ name: 'made-mount-tungsten', material: TUNGSTEN_MATERIAL, shadow: false, build: mountTungstenGeometry, place: mountTorchPlace }),
  Object.freeze({ name: 'made-mount-arc', material: MOUNT_ARC_MATERIAL, shadow: false, renderOrder: 6, build: mountArcGeometry, place: mountArcPlace }),
  Object.freeze({ name: 'made-mount-glare', material: MOUNT_GLARE_MATERIAL, shadow: false, renderOrder: 9, build: glareGeometry, place: mountGlarePlace }),
  // (machining-20261216) the arc's core and glow, the pool, the filler rod, the heat tint and the arc's light (above)
  // (realism-20261217: the core, glow and pool on the shaft's seams only)
  Object.freeze({ name: 'made-filler-rod', material: ROD_MATERIAL, shadow: false, vertices: ROD_VERTICES, index: rodIndex, positions: rodPositions,
    changed: (pose) => `${pose.channels?.weld || 0},${pose.channels?.mount || 0},${pose.channels?.mountTorch || 0},${pose.channels?.weldTorch || 0}`, place: rodPlace }),
  // (machining-20261216) the chips, many copies of one small curl placed by the pose (CHIPS below)
  Object.freeze({ name: 'made-chips', material: CHIP_MATERIAL, shadow: false, build: chipGeometry, instances: CHIP_MAX,
    instancesAt: (pose, out, colours) => chipsAt(pose, out, colours), instanceColours: true, changed: chipSignature, place: (c) => ({ visible: Boolean((c.lathe || 0) > 1 || (c.mill || 0) > 1 || (c.cage || 0) > 1) }) }),
]);
// ---- the fatigue beat's two cross screws (2026-12-15; Design chapter, after the von Mises stress) ----
// Not in the CAD. Each drawn on its field's fitted axis (FATIGUE_SCREWS), along local +Z from its head to its nut:
// a socket head (7 mm across, 4 mm high, a 3 mm hex socket), the shank (drawn 3.8 mm across, just inside the field's
// 4.0 mm surface, which colours it between the flats), and a nylon-insert lock nut (7 mm across flats, 5 mm high)
// on the far flat, the screw's end 5 mm past it (an M4 x 30). Head and nut sizes, the length, the finish (dark
// screws and nuts, white nylon: the model's own) and which side the heads are on are schematic (not recorded); the heads are on
// the camera's side of the fatigue beat. Shown only by the fatigue channel (0 everywhere else): each screw goes in along
// its own axis from beyond the stage and its nut runs onto it from the other side (wow-20261221; they faded in in place).
const SCREW_COLOURS = Object.freeze({ screw: '#34383c', socket: '#1d2023', nut: '#34383c', nylon: '#e0dcd2' });
function crossScrewGeometry(piece) {
  const m = meshBuilder(), colour = [], paint = painter(m, colour);
  const hex = (radius, phase = 0) => Array.from({ length: 6 }, (unused, k) => { const a = phase + k * Math.PI / 3; return [radius * Math.cos(a), radius * Math.sin(a)]; });
  if (piece === 'screw') {
  addCylinder(m, 3.5, -14.05, -10.05, { segments: 40 }); paint(SCREW_COLOURS.screw);
  addPrism(m, hex(1.5 / Math.cos(Math.PI / 6)), -14.11, -12.0); paint(SCREW_COLOURS.socket);
  addCylinder(m, 1.9, -10.05, 19.95, { segments: 32 }); paint(SCREW_COLOURS.screw);
  } else {
  addPrism(m, hex(3.5 / Math.cos(Math.PI / 6), Math.PI / 6), 10.0, 13.2); paint(SCREW_COLOURS.nut);
  addCylinder(m, 3.45, 13.2, 15.0, { segments: 40 }); paint(SCREW_COLOURS.nut);
  addCylinder(m, 2.9, 14.98, 15.05, { segments: 40 }); paint(SCREW_COLOURS.nylon);
  }
  return { ...m.done(), color: new Float32Array(colour) };
}
const SCREW_MATERIAL = Object.freeze({ color: '#ffffff', roughness: 0.45, metalness: 0.3, vertexColors: true });
// The shaft's axis, a roll hint for each screw's frame (it is square to both screws).
const SCREW_ROLL = [0, 0.390731, 0.920505];
// How far out along its axis a screw or a nut is at the channel's v (mm: off the stage at 0, home at 1), and the nut's turns.
const SCREW_OUT = 70, NUT_OUT = 62, settle = (x) => 1 - (1 - clampM(x)) ** 3;
export const FATIGUE_PROCEDURAL = Object.freeze([
  ...FATIGUE_SCREWS.map((screw, k) => Object.freeze({
    name: screw.name, group: 'lower_shaft_and_yoke', material: SCREW_MATERIAL, build: () => crossScrewGeometry('screw'),
    place: (c, pose) => { const v = c.fatigue || 0, shown = pose?.assets?.has('mk7Joint') ? 1 - (c.mk7Stage || 0) : 1; return v > 0 && shown > 0 ? { visible: true, opacity: shown, position: vAdd(screw.centre, vScale(screw.axis, -SCREW_OUT * (1 - settle((v - 0.08 * k) / 0.6)) * MM)), quaternion: basisZ(screw.axis, SCREW_ROLL) } : { visible: false }; },
  })),
  ...FATIGUE_SCREWS.map((screw, k) => Object.freeze({
    name: screw.name.replace('screw', 'nut'), group: 'lower_shaft_and_yoke', material: SCREW_MATERIAL, build: () => crossScrewGeometry('nut'),
    place: (c, pose) => {
      const v = c.fatigue || 0, shown = pose?.assets?.has('mk7Joint') ? 1 - (c.mk7Stage || 0) : 1;
      if (!(v > 0 && shown > 0)) return { visible: false };
      const left = 1 - settle((v - 0.3 - 0.08 * k) / 0.62), turn = -left * 5 * Math.PI;
      return { visible: true, opacity: shown, position: vAdd(screw.centre, vScale(screw.axis, NUT_OUT * left * MM)), quaternion: multiplyQuaternions(basisZ(screw.axis, SCREW_ROLL), [0, 0, Math.sin(turn / 2), Math.cos(turn / 2)]) };
    },
  })),
]);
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
  // (stage 2: the shaft's beads turn with the shaft, pose.roll)
  if (pose.roll && ROLLED.has(part.spec.name)) ({ position, quaternion } = rollPlace(pose, { position, quaternion }));
  const by = carriedBy(pose, part.spec.name);
  if (by) ({ position, quaternion } = carriedPlace(by, { position, quaternion }));
  return { position, quaternion, visible: Boolean(placed.visible), opacity: placed.opacity ?? 1, ...(placed.fade ? { fade: placed.fade } : {}), ...(placed.scale ? { scale: placed.scale } : {}) };
}
// ---- the weld kit (steering-wow-20261221; tour.assets; tools/model-tour/README.md, "the two TIG beats") ----
// The torch, its tungsten and the filler rod: a loaded file, each part in the frame of the page's own part it stands
// in for. Without the file the page's own torch, tungsten and rod weld on. Schematic: the shop's own torch and work holding are not
// recorded. (process-20261222: the file's V-block, table, clamps and hose are not drawn: they stood in front of the pieces being joined.)
// The rod held at one angle a seam while the shaft turns under it (its axis half way along the seam), and between the two seams drawn
// back along itself, ROD_OUT mm, out of the picture, and fed in again where the second begins.
const ROD_OUT = 240;
function kitRodPlace(c) {
  const jig = c.jig > 0 ? jigTorch(c) : null;
  if (jig) { const axis = jig.rod; return { visible: true, position: vAdd(jig.tip, vAdd(vScale(axis, (1.4 + 5 * (1 - jig.arc)) * MM), vScale(jig.rise, -0.4 * MM))), quaternion: basisZ(axis, [0.31, 0.2, 0.93]) }; }
  const rod = fillerRodAt(c), weld = weldAt(c);
  if (!rod) return { visible: false };
  let position = rod.tip, axis = rod.axis;
  if (weld.crossing) {
    const k = weld.k, J = TIG[weld.kind], start = weld.n > 0 && weld.cross >= 0.5, tip = J.at(J.seams[k], 0)(start ? 0 : 1, J.corner), out = ROD_OUT * smoothM(start ? (1 - weld.cross) / 0.14 : weld.cross / 0.2);
    if (out >= ROD_OUT) return { visible: false };
    position = vAdd(tip, vScale(axis, (3 + out) * MM));
  }
  return { visible: true, position, quaternion: basisZ(axis, [0.31, 0.2, 0.93]) };
}
// (the torch's body drawn at KIT_BODY.scale of its file's size and KIT_BODY.back mm up its axis: a small cup standing 8.5 mm off the
// tungsten's point, as for a corner, so the arc and the pool show under it; the page's own torch the same)
const KIT_BODY = Object.freeze({ scale: 0.45, back: 4.8 });
// (KIT_LOOK: the file's torch as a compact, pale one, in its shader only: the handle, which stood across the pieces, is folded onto the head's barrel,
// the long back cap is drawn in, and the black is a warm grey, so the steel stays the darkest thing in the picture. It casts no shadow, for the
// shadow map would have the handle's. Without the file the page's own torch is drawn as it was. Schematic.)
const KIT_LOOK = Object.freeze({ key: 'tour-torch-compact', vertex: [['#include <beginnormal_vertex>', `#include <beginnormal_vertex>
	vec3 torchAt = position / 64.0; float torchR = length(torchAt.xy);
	bool torchHandle = torchR > 11.1 && torchAt.z > 55.0 && torchAt.y > 6.0;
	if (torchHandle) objectNormal = vec3(torchAt.xy / torchR, 0.0);`], ['#include <begin_vertex>', `#include <begin_vertex>
	if (torchHandle) { transformed.xy = torchAt.xy / torchR * 11.0 * 64.0; transformed.z = 64.0 * (75.3 + (torchAt.z - 0.36 * (torchAt.y - 11.0) - 75.3) * 11.0 / torchR); }
	if (torchAt.z > 113.0 && !torchHandle) transformed.z = 64.0 * (113.0 + 0.14 * (torchAt.z - 113.0));`]],
  fragment: [['#include <color_fragment>', `#include <color_fragment>
	float torchL = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
	diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.4, 0.385, 0.36), 0.85 * (1.0 - smoothstep(0.03, 0.2, torchL)));`]] });
function kitTorchPlace(c) {
  const at = mountTorchPlace(c);
  if (!at.visible) return at;
  return { ...at, position: vAdd(at.position, rotateByQuaternion([0, 0, KIT_BODY.back * MM], at.quaternion)), scale: [KIT_BODY.scale, KIT_BODY.scale, KIT_BODY.scale] };
}
// ---- the hand-overs and the holders' moves (the fix round of steering-wow-20261221; agent decisions) ----
// From the lathe's cage to the shaft, and from the shaft to the rack mount, the view goes from one place and side to another, a turn of
// up to 150 degrees. Seen as it is that is a whip. So while the view travels, what leaves and what comes are carried with it: each keeps
// its own look to the eye, the one going off to the left as the other comes in from the right behind it, LANE mm apart, at one speed
// (closer on a phone, whose stage is narrow: the one is still going as the other comes, and the stage is never empty).
// handOver(from, to, a, b, lane) takes the two views (dir, up), the points they frame and how far apart the two groups ride (LANE, mm); at e, the travel's own ease (0 to 1: the channel has the
// travel's window and the same ease), it gives where each group is: a turn about its point and a shift, none at all where it is at rest.
// One device rule for the whole tour, read once: a phone's narrow stage has the lighter lathe and the closer hand-overs.
const SMALL_SCREEN = typeof matchMedia === 'function' && matchMedia('(max-width: 767px)').matches;
// (wow-20261222: any upright stage, a tablet's too, has the closer hand-overs. process-20261222: shorter on every stage, so the one is still going
// as the other comes in, and the stage is not left empty; the one that leaves is off the picture before it is put back in its place)
const UPRIGHT = SMALL_SCREEN || (typeof matchMedia === 'function' && matchMedia('(orientation: portrait)').matches);
// (longer on a window more than twice as wide as it is high, or the one that leaves has not left when it is put back)
const VERY_WIDE = typeof matchMedia === 'function' && matchMedia('(min-aspect-ratio: 41/20)').matches;
const LANE = Object.freeze(UPRIGHT ? { shaft: 132, mount: 132 } : VERY_WIDE ? { shaft: 350, mount: 330 } : { shaft: 255, mount: 238 });
// (the travel between two views as the renderer makes it for a beat's camera.handOver: the shortest single turn from one's axes to the other's)
const viewTurn = ({ dir, up }) => { const z = vNorm(dir), x = vNorm(vCross(up, z)); return quatFromBasis(x, vCross(z, x), z); };
function handOver(from, to, a, b, lane) {
  const qa = viewTurn(from), whole = multiplyQuaternions(viewTurn(to), [-qa[0], -qa[1], -qa[2], qa[3]]), q = whole[3] < 0 ? whole.map((v) => -v) : whole;
  const sine = Math.hypot(q[0], q[1], q[2]), axis = sine > 1e-9 ? [q[0] / sine, q[1] / sine, q[2] / sine] : [1, 0, 0], half = Math.atan2(sine, q[3]), right = rotateByQuaternion([1, 0, 0], qa);
  const part = (k) => { const s = Math.sin(half * k); return [axis[0] * s, axis[1] * s, axis[2] * s, Math.cos(half * k)]; };
  return (e) => {
    const x = rotateByQuaternion(right, part(e)), at = vLerp(a, b, e);
    return { leaves: { turn: part(e), about: a, shift: vAdd(vSub(at, a), vScale(x, -lane * e * MM)) }, comes: { turn: part(e - 1), about: b, shift: vAdd(vSub(at, b), vScale(x, lane * (1 - e) * MM)) } };
  };
}
const carriedPoint = (by, point) => vAdd(vAdd(by.about, rotateByQuaternion(vSub(point, by.about), by.turn)), by.shift);
const carriedPlace = (by, placed) => ({ ...placed, position: carriedPoint(by, placed.position), quaternion: multiplyQuaternions(by.turn, placed.quaternion) });
const seamCarried = (by, seam) => (by ? { from: carriedPoint(by, seam.from), to: carriedPoint(by, seam.to), gap: rotateByQuaternion(seam.gap, by.turn), down: rotateByQuaternion(seam.down, by.turn) } : seam);
const between01 = (v = 0) => v > 0 && v < 1;
// (process-20261222: neither weld has a stand in the picture any more, only its pieces; schematic)
// The shaft's pieces: weldStand 0 to 1 the hand-over; 1 to 2 the splined ends slide home into the tube along the shaft's own line (DOCK: how
// far off along it, mm, and the share of the time each takes); 2 to 3 their own finishes go, and it is one shaft.
// The rack mount's: mountStand 0 to 1 the hand-over; 1 to 2 the uprights, standing as they will, close in over the base's ends and settle on it; 2 to 3 their own
// finishes go; at 3 the published part takes their place, the same surface.
const DOCK = Object.freeze({ mat_steel_part_7: Object.freeze([20, 0, 1]), mat_steel_part_10: Object.freeze([-20, 0, 1]) });
const shareOf = (v, from, to) => clampM((easeInverse(clampM(v)) - from) / (to - from));
const dockAt = (name, v) => { const D = DOCK[name]; return D && v > 0 && v < 2 ? D[0] * (1 - smoothM(shareOf(v - 1, D[1], D[2]))) : 0; };
const SEATED = Object.freeze({ position: Object.freeze([0, 0, 0]), quaternion: Object.freeze([0, 0, 0, 1]) });
function piecePlace(piece, c) {
  const v = c.mountStand || 0;
  if (!(v > 0 && v < 3)) return { visible: false };
  if (!piece.away || v >= 2) return { visible: true, ...SEATED };
  const apart = 1 - smoothM(shareOf(v - 1, 0, 0.85)), down = 1 - smoothM(shareOf(v - 1, 0.15, 1));
  return { visible: true, position: vAdd(vScale(MOUNT_AXES.b, piece.away[0] * apart * MM), vScale(MOUNT_AXES.h, piece.away[1] * down * MM)), quaternion: SEATED.quaternion };
}
// (how much of their own finish the pieces show, how far their joints are shut, how plain the open joints' lines are)
const ownOf = (v, shut) => (v > 0 && v < 3 ? [1 - smoothM(v - 2), v >= 2 ? 1 : shut, v >= 2 ? 1 : smoothM((shut - 0.9) / 0.1)] : [0, 1, 0]);
const mountOwn = (c = {}) => ownOf(c.mountStand || 0, 1 - smoothM(1 - shareOf((c.mountStand || 0) - 1, 0.45, 1)));
const shaftOwn = (c = {}) => ownOf(c.weldStand || 0, 1 - smoothM(1 - shareOf((c.weldStand || 0) - 1, 0, 1)));
const shaftSeat = (pose) => { const own = pose.roll ? rollPlace(pose, SEATED) : SEATED; return pose.shaftBy ? carriedPlace(pose.shaftBy, own) : own; };
export const WELD_KIT = Object.freeze({
  files: Object.freeze({ weld: Object.freeze({ file: 'weld.glb.gz', scale: MM }) }),
  parts: Object.freeze([
    Object.freeze({ name: 'kit-torch', file: 'weld', node: 'torch', replaces: ['made-mount-torch'], place: kitTorchPlace, cast: false, material: { arcLit: true, shader: KIT_LOOK }, fades: false }),
    Object.freeze({ name: 'kit-torch-tungsten', file: 'weld', node: 'torch-tungsten', replaces: ['made-mount-tungsten'], place: mountTorchPlace, cast: false, material: { arcLit: true, arcHeated: { at: 'top', reach: 1.6, gain: 3.4 } }, fades: false }),
    Object.freeze({ name: 'kit-filler-rod', file: 'weld', node: 'filler-rod', replaces: ['made-filler-rod'], place: kitRodPlace, cast: false, material: { arcLit: true, arcHeated: { at: 'foot', reach: 1.9, gain: 2.6 } }, fades: false }),
  ]),
});
// Where the camera looks while a seam is welded: the arc's point on its seam (rig.points.pool).
const poolPoint = (state, pose) => weldAt(pose?.channels || {})?.tip || null;
// A view of the shaft between the U-joints: `phi` degrees round it, `tilt` degrees toward its upper end, its axis across the
// picture (its upper end to the right), rising `roll` degrees to the right.
const shaftView = (phi, tilt, roll = 0) => {
  const f = MADE_FRAMES.middle, r = f.radial(phi * DEG), up = f.radial((phi + 90) * DEG), right = vScale(f.u, -1), z = vAdd(vScale(r, Math.cos(tilt * DEG)), vScale(right, Math.sin(tilt * DEG)));
  return { dir: z, up: vAdd(vScale(up, Math.cos(roll * DEG)), vScale(right, Math.sin(roll * DEG))) };
};
// (process-20261222) The rack mount's pieces from their open end, `az` degrees round to the right and `el` degrees above, its uprights' way up.
const mountView = (az, el) => { const c = Math.cos(el * DEG), A = MOUNT_AXES; return { dir: vNorm(vAdd(vScale(A.t, -Math.cos(az * DEG) * c), vAdd(vScale(A.b, Math.sin(az * DEG) * c), vScale(A.h, Math.sin(el * DEG))))), up: A.h }; };
const MOUNT_SHOWN = Object.freeze({ dir: Object.freeze([0.62, 0.1, -0.78]), up: Object.freeze([0, 0, 1]) }); // the finished mount, the way up the car has it
// The three plates as they come in, apart.
const MOUNT_COMES = mountView(38, 27);
// A lathe or the mill seen from `az` degrees round toward its right-hand end from its front, `el` degrees above; and points
// about it, in mm along its bed, up and toward its front, to frame it by.
const shopView = (X, Y) => {
  const Z = vCross(X, Y), at = (x, y, z) => vAdd(vAdd(vScale(X, x), vScale(Y, y)), vScale(Z, z));
  return (az, el, roll = 0) => {
    const [sa, ca, se, ce, sr, cr] = [Math.sin(az * DEG), Math.cos(az * DEG), Math.sin(el * DEG), Math.cos(el * DEG), Math.sin(roll * DEG), Math.cos(roll * DEG)];
    // (roll: the picture's horizon tilted, degrees anticlockwise)
    const right = at(ca, 0, -sa), up = at(-se * sa, ce, -se * ca);
    return { dir: at(ce * sa, se, ce * ca), up: vAdd(vScale(up, cr), vScale(right, -sr)) };
  };
};
const cageView = shopView(MADE_FRAMES.cage.u, LATHE_UP.get(CAGE_TURN));
// The cage's last view in its own beat, which the weld's hand-over leaves from: one value for both.
const CAGE_LEFT = Object.freeze(cageView(88, 43));
// (steering-jig-20270115: the jig's beat comes between the two: the hand-over leaves from its last view, and the cage it carries has gone into the white by then)
const jigView = (az, el) => ({ dir: [Math.sin(az * DEG) * Math.cos(el * DEG), Math.cos(az * DEG) * Math.cos(el * DEG), Math.sin(el * DEG)], up: [0, 0, 1] });
const jigPoint = (x, y, z) => vAdd(JIG_AT, [x * MM, y * MM, z * MM]);
const JIG_LEFT = Object.freeze(jigView(20, 24));
// (process-20261222: how the shaft lies in the picture, its axis falling this many degrees to the right, as it comes in, close, drawn back and
// welded; on an upright stage nearer the picture's diagonal, so it is larger there: less so on a short one)
const SHORT = typeof matchMedia === 'function' && matchMedia('(max-height: 760px)').matches;
const SHAFT_LIES = Object.freeze(!UPRIGHT ? [9, 7, 8, 8] : SHORT ? [21, 11, 18, 18] : [44, 22, 38, 38]);
const SHAFT_SPANS = Object.freeze((SHORT ? [[166, 100], [162, 98], [68, 44], [66, 43], [126, 77], [124, 76], [122, 75]] : [[134, 146], [130, 142], [60, 64], [58, 62], [112, 121], [110, 119], [108, 117]]).map(([w, h]) => Object.freeze([w * MM, h * MM])));
// The shaft as it comes in and as it stands welded; and the lathe beat's last view, which the hand-over leaves from.
const SHAFT_COMES = shaftView(-52, 12, SHAFT_LIES[0]), SHAFT_STANDS = shaftView(-52, 8, SHAFT_LIES[3]);
const MOUNT_CENTRE = Object.freeze([1.0, -1.15, 0.1]);
// (a point on the shaft's line, `along` mm to the picture's left of its middle, `low` mm under it in the picture: room for the torch and the rod below)
// (on a short phone the picture's middle lies a little lower than the stage's, whose top is under the page's head: how far, mm)
const SHAFT_DOWN = SHORT ? 7 : 0, MOUNT_DOWN = SHORT ? 4 : 0;
const SHAFT_AIM = (along, low = 5) => MADE_FRAMES.middle.point(along, low, SHAFT_FACE - Math.PI / 2);
const SHAFT_LANE = Object.freeze([MADE_FRAMES.cage.point(14.4), MADE_FRAMES.middle.point(0)]), MOUNT_LANE = Object.freeze([MADE_FRAMES.middle.o, MOUNT_CENTRE]);
const SHAFT_HAND_OVER = handOver(JIG_LEFT, SHAFT_COMES, ...SHAFT_LANE, LANE.shaft), MOUNT_HAND_OVER = handOver(SHAFT_STANDS, MOUNT_COMES, ...MOUNT_LANE, LANE.mount);
// What a pose carries, by the part's name (null: nothing moved).
const carriedBy = (pose, name) => (ROLLED.has(name) ? pose.shaftBy : name === 'mat_steel_part_16' || name === 'made-mount-beads' || MOUNT_PIECES.some((piece) => piece.name === name) ? pose.mountBy : name === 'mat_steel_part_15' || (name?.startsWith('jig-') && pose.channels?.weldStand > 0) ? pose.cageBy : null) || null;
// The light on the parts through each weld (the page itself stays white): the tour's own strips while the view is close, so the metal has
// a bright side and a dark one for the arc to show against; back to the page's room by the beat's end.
// (publish round: across the two cuts between the machining beats the camera and the part turn together in one instant, so the picture is the
// same; the page's own lights are not carried, and the part's faces changed tone in that frame. They go down before the cut and come up
// after it, and the strips, which ride with the camera, light the part alone meanwhile, this much stronger.)
const HAND_LIGHT = 2.3;
const WELD_LIGHT = Object.freeze({
  // (process-20261222: the strips' roll is this chapter's own here, set and given back while they are dark. In the three beats before, the roll
  // now stands at 60 degrees, where it used to creep to 61.6 toward a later key)
  weld: { roll: [[0, 60], [0.001, 0], [8.3, 0]], softbox: [[0.5, 0], [1.6, 0.85], [8.3, 0.85]], environment: [[0.5, 1], [1.6, 0.95], [8.3, 1]], key: [[0.5, 1], [1.6, 0.2], [8.3, 0.2]], fill: [[0.5, 1], [1.6, 0.5], [5.6, 0.5], [8.3, 0.3]], sky: [[0.5, 1], [1.6, 0.55], [5.6, 0.55], [8.3, 0.5]] },
  // (the strips ride with the camera, the page's own lights stand still: while the mount and its table are carried in, turned as they come,
  // the strips light them, or their tops flash as they pass through the key light)
  // (its last keys half a second before its end, as they were, so the finale's own light runs on from them unchanged)
  mount: { roll: [[1.2, 0], [2.6, -40], [7.5, -40], [9, -80], [9.001, 62]], softbox: [[1.2, 0.85], [2.6, 0.9], [7.5, 0.9], [9, 0]], environment: [[1.2, 1], [2.6, 1], [7.3, 1], [9, 1]], key: [[1.2, 0.2], [2.6, 0.06], [7.8, 0.06], [9, 1]], fill: [[1.2, 0.3], [2.6, 0.5], [7.3, 0.5], [9, 0.7], [9.5, 0.668]], sky: [[1.2, 0.5], [2.6, 0.55], [7.3, 0.55], [9, 1]] },
});
// The shaft's axis beside the torch, a little to the torch's side: what the view rides along the shaft with.
const alongShaft = (state, pose) => { const c = pose?.channels || {}, weld = (c.weld || 0) > 0 || (c.weldTorch || 0) > 0 ? weldAt(c) : null, f = MADE_FRAMES.middle; return weld ? f.point(vDot(vSub(weld.tip, f.o), f.u) / MM, -1.4, -148 * DEG) : null; };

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
  // (steering-assembly-20261223: the bearings, screws and nuts sit inside or on parts that are framed already: the views leave them
  // out, and the camera is the one it was before the model had them)
  get unframed() { return [...[1, 2, 3].flatMap(BEARING), ...FASTENERS]; },
  // (and the fatigue beat's cross screws, 2026-12-15)
  // (steering-wow-20261221: and the machining beats' own, with their block below)
  get procedural() { return [...MADE_PROCEDURAL, ...MACHINING_PROCEDURAL, ...FATIGUE_PROCEDURAL, ...JIG_PARTS]; },
  // machining-20261216: and the tour's time, whether it is held still, and the channels at any time (the chips).
  pose(state, { wheel, channels, t = 0, still = false, channelsAt = null }) {
    const pose = rigPose(state.axes, state.bend0, wheel * Math.PI / 180);
    // (steering-goals-20261227: the rack follows only what the wheel turns past the free play)
    if (channels?.play > 0) pose.rack = rackUnits((wheel - Math.max(-channels.play, Math.min(channels.play, wheel))) * Math.PI / 180);
    if (channels) {
      Object.assign(pose, { channels, key: madeKey(channels), t, still, channelsAt });
      // (stage 2: the shaft between the U-joints turned under the torch while its seams are laid, insertRollAt)
      pose.roll = insertRollAt(channels);
      if (pose.roll) pose.rollQuaternion = rollQuaternion(pose.roll);
      // (the fix round: the hand-overs, and the shaft's own pieces sliding home)
      const comes = between01(channels.weldStand) ? SHAFT_HAND_OVER(channels.weldStand) : null, goes = between01(channels.mountStand) ? MOUNT_HAND_OVER(channels.mountStand) : null;
      pose.shaftBy = comes?.comes || goes?.leaves || null; pose.cageBy = comes?.leaves || (channels.weldStand >= 1 ? SHAFT_HAND_OVER(1).leaves : jigCage(channels, pose)); pose.mountBy = goes?.comes || null;
      // machining-20261216: the arc as a light (the renderer's arc light; null when the torch is not welding), and a key
      // that changes with the tour's time while something moves with it alone (the mill's spindle, chips in flight,
      // the arc's slight unsteadiness), so those frames are drawn
      pose.arc = arcOf(channels, still ? 0 : t);
      pose.arcEnds = still ? null : arcEndsOf(pose);
      const jig = channels.jig > 0 ? jigTorch(channels) : null;
      if (jig?.arc > 0.02) {
        const light = ARC_LIGHT.mount, pool = { position: vAdd(jig.tip, vScale(jig.rise, 0.3 * MM)), strength: jig.arc * ARC_POOL_LIGHT.gain, color: ARC_POOL_LIGHT.color, radius: ARC_POOL_LIGHT.radius, reach: ARC_POOL_LIGHT.reach };
        pose.arc = { kind: 'mount', position: vAdd(jig.tip, vScale(jig.direction, 0.7 * MM)), strength: jig.arc * light.gain, unit: MM, radius: light.radius, reach: light.reach, color: light.color, level: jig.arc * arcFlicker(still ? 0 : t), pool };
      }
      // realism-20261217: the mount's weld field (the heat tint, glow and the arc's light on its own plate and tabs) and
      // the exposure's dip while its arc burns; drawn on with the tour's time while the metal is still cooling
      // (stage 2: and the shaft's, insertWeldField; where both are on, in the mount beat's first 0.7 s, the stronger)
      const mountField = mountWeldField(pose), insertField = insertWeldField(pose);
      pose.weldField = mountField && insertField ? (mountField.on >= insertField.on ? mountField : insertField) : mountField || insertField;
      // (each on its own parts: the renderer gives each kind its own uniforms, so the stronger one above is only for the
      // exposure's dip and the drawing's key)
      pose.weldFields = [mountField, insertField].filter(Boolean);
      const field = pose.weldField;
      pose.arcDim = field ? arcDim(pose, field.kind, field.seams.length) : 0;
      const cooling = Boolean(field) && !still && weldCooling(agesOf(pose, field.kind));
      const mill = channels.mill || 0;
      pose.motionKey = !still && t > 0 && ((mill > 1 && mill < MILL_DONE + 0.6) || chipsShown(pose) || pose.arc || cooling) ? t.toFixed(4) : '';
    }
    return pose;
  },
  // machining-20261216: compile the chapter's materials (and their faded copies) when the model is first shown, so no
  // beat's start waits on a shader
  precompile: true,
  // (merge round) its own parts (the second chapter's machines, stock, tools, chips, beads, torches and the fatigue
  // beat's screws) built, framed and compiled after the tour's first frame, in slices (the renderer's deferredWork), so
  // the tour starts no later than it did before them; a pose that needs them first has them at once
  deferParts: true,
  // machining-20261216, round 3: the matte steel (STEEL_LOOKS), in both chapters, in place of the earlier highlight
  looks: STEEL_LOOKS,
  // (steering-wow-20261221) the named points a view follows: a tool's tip, the weld pool, along the shaft; read when the tour is running
  get points() { return VIEW_POINTS; },
  transform(state, pose, part) {
    if (part.spec) return madeTransform(state, pose, part);
    // (the fix round: the steering leaves its lower shaft along that shaft's axis; and the finished shaft over the next machine, on its way out)
    const handed = handedOver(pose, part);
    if (handed) return handed;
    if (part.group === 'fixed_frame') {
      // (the fix round: the bearing cage and the rack mount are fixed parts the hand-overs carry; at rest, their own place)
      const own = { position: part.position, quaternion: part.quaternion }, by = carriedBy(pose, part.name);
      // (process-20261222: not while its three plates stand in for it)
      if (part.name === 'mat_steel_part_16' && (pose.channels?.mountStand || 0) > 0) return { ...(by ? carriedPlace(by, own) : own), visible: pose.channels.mountStand >= 3 };
      return by ? carriedPlace(by, own) : pose.channels || part.name === 'mat_steel_part_16' || part.name === 'mat_steel_part_15' ? own : null;
    }
    // (stage 2: the shaft between the U-joints and its inserts turned under the torch, pose.roll; the wheel is at 0 there)
    if (pose.roll && ROLLED.has(part.name)) return rollPlace(pose, { position: part.position, quaternion: part.quaternion });
    // (steering-wow-20261221: and carried in and out by the hand-overs, its pieces sliding home, dockAt)
    const by = carriedBy(pose, part.name), dock = pose.channels ? dockAt(part.name, pose.channels.weldStand) : 0;
    if (by || dock) { const own = { position: dock ? vAdd(part.position, vScale(MADE_FRAMES.middle.u, -dock * MM)) : part.position, quaternion: part.quaternion }; return by ? carriedPlace(by, own) : own; }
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
    return pose.roll && ROLLED.has(name) ? rollPoint(pose, point) : carryPoint(state.axes, pose, group, point);
  },
});
const MADE_BY_NAME = new Map([...MADE_PROCEDURAL, ...FATIGUE_PROCEDURAL].map((spec) => [spec.name, spec]));
// ==== the shop's machines, loaded (steering-wow-20261221; the lathe's and the mill's kits) ====
// The benchmark chuck, the lathe and the mill (assets/model-tour/steering-machines-20261221/; made in Blender, schematic,
// no maker's: tools/model-tour/README.md) stand in for the parts built above once they have loaded; until then, and if
// they never do, the beats show those. One copy of each node serves every setup it stands in, for no two of them are on
// the stage together: `stands` lists [the part whose place it takes, the axis it is mirrored on, its scale, its offset in
// mm along its own axes].
const CAGE_LATHE = 1, CAGE_CHUCK_KIT = 0.55; // (steering-process-20261222: one chuck, of one size, in both beats)
// (steering-process-20261222, an agent decision: the kit's chuck is 200 mm across, and at a size at which the 25 mm bar reads it filled the
// stage from top to bottom and ran under the words; at 0.55 it is 110 mm, two and a half times the first tour's 44, and whole in the picture)
const SHAFT_TOOL_KIT = 0.8, SHAFT_CHUCK_KIT = 0.55, KIT_CHUCK_BACK = 154;
// (steering-process-20261222, its fourth round: the close mill from this release's own folder: the same points as before, its shade worked out without the strap clamps the page
// does not draw. They left soft black squares on the table with nothing standing on them.)
const MACHINING_BASE = Object.freeze({ chuck: Object.freeze({ file: 'lathe-chuck.glb.gz', scale: MM }), lathe: Object.freeze({ file: SMALL_SCREEN ? 'lathe-light.glb.gz' : 'lathe.glb.gz', scale: MM }), tools: Object.freeze({ file: 'lathe-tools.glb.gz', scale: MM }), mill: Object.freeze({ file: '../steering-process-20261222/mill.glb.gz', scale: MM }), millWide: Object.freeze({ file: 'mill-wide.glb.gz', scale: MM }) });
// A cage lathe part on its stage (cageStage): its place in the setup's own operations, moved with the machine; its tools
// aboard from the machine's arrival (the bar drawn back in its holder until the picture has it, and again before the machine backs off, CAGE_STAGE.bar); the spindle's
// own turns. The blank stands in its place from the start; the machine comes to it and leaves it behind, finished.
const CAGE_UP = LATHE_UP.get(CAGE_TURN);
const cageStageMove = (stage) => vAdd(vScale(CAGE_UP, stage.up * MM), vScale(CAGE_TURN.frame.u, stage.along * MM));
const cageSetup = (v, setup) => (setup === 1 ? Math.min(1 + cageOp('barTop') - 1e-4, Math.max(1 + 1e-4, v)) : Math.min(CAGE_END - 1e-4, Math.max(CAGE_END - 1 + 1e-4, v)));
const CAGE_SETUP_OF = Object.freeze({ 'made-cage-chuck': 1, 'made-cage-head': 1, 'made-cage-tool': 1, 'made-cage-drill': 1, 'made-cage-chuck-2': 2, 'made-cage-head-2': 2, 'made-cage-bar-2': 2, 'made-cage-tool-2': 0, 'made-cage-bar': 0 });
const CAGE_DRILLED = 1 + cageOp('drill');
// (publish round: one chuck in both setups: the second's jaws stand where the first's stopped, its own turned 36 degrees back; they jumped
// as the cage was out of the picture)
const CAGE_JAWS = -36.1131 / 360;
// (release round: the jaws turn with cageTurns alone, each setup's own angle held as it is at that change; they turned with the
// operations' channel as well, unevenly, up to half a turn a second more)
const CAGE_JAWS_AT = Object.freeze({ 1: cageOp('barTop') + 1 - 1e-3, 2: CAGE_END - 1 + 1e-4 });
// (steering-process-20261222) The cage's tools round the work: each comes in from beyond the picture's right side for its own
// operations and goes back there; one turning tool, on the operator's side, for both setups. (Its third round: in the look at the lathe
// it waits CAGE_FAR.waits mm along the bed in its post, on the carriage, the tailstock as far behind it, and comes up to the slug from there.)
const CAGE_WORK = Object.freeze({ 'made-cage-drill': 'drill', 'made-cage-bar': 'barTop', 'made-cage-bar-2': 'barEnd' });
const CAGE_FAR = Object.freeze({ waits: 190 });
const cageWaits = (c) => CAGE_FAR.waits * (1 - smoothM(between(c.cage || 0, 0.6 + cageOp('turnTop'), 1 + cageOp('turnTop'))));
function cageWork(name, place, c) {
  const v = c.cage || 0, frame = CAGE_TURN.frame, u = frame.u, op = CAGE_WORK[name], still = { visible: false };
  if (op) {
    // (guides-polish-20261222: OFF; in the picture from the cut before its own to the one after)
    const k = cageOp(op), off = op === 'drill' ? c.quillOff : c.barOff, at = off < 1 && v >= k + 0.8 && v <= k + 2.2 ? place({ ...c, cage: cutOnly(v, k) }) : null;
    return at?.visible ? { visible: true, opacity: 1, position: vAdd(at.position, vScale(u, OFF.line * off * MM)), quaternion: at.quaternion } : still;
  }
  if (name !== 'made-cage-tool') return still;
  const second = v >= 1 + CAGE_SWAP + 0.5, first = 1 + cageOp('turnTop'), last = 1 + cageOp('turnTop', true) + 1, first2 = 1 + cageOp('turnEnd'), last2 = 1 + cageOp('turnEnd', true) + 1;
  const off = c.toolOff || 0, waits = second ? 0 : cageWaits(c);
  if (off >= 1) return still;
  const t = latheToolAt(CAGE_TURN, second ? 'turnEnd' : 'turnTop', second ? Math.min(last2 - 0.2, Math.max(first2 + 0.2, v)) : Math.min(last - 0.2, Math.max(first + 1e-4, v)), CAGE_TOOL_PHI);
  const s = vDot(vSub(t.position, frame.o), u) / MM, r = Math.hypot(...vSub(t.position, frame.point(s))) / MM, Y = frame.radial(CAGE_TOOL_PHI);
  // (a degree round its tip, away from the face: square to it, the shank's front ran 0.3 mm into the raw face as the tip came to the middle)
  const back = vAdd(vScale(u, Math.cos(DEG)), vScale(Y, -Math.sin(DEG))), out = vAdd(vScale(Y, Math.cos(DEG)), vScale(u, Math.sin(DEG)));
  const gone = toolGoes(off, second ? 2 * CAGE_MIDDLE - s : s, OFF.cage);
  return { visible: true, opacity: 1, position: frame.point(gone.s + waits, r + gone.out, CAGE_TOOL_PHI), quaternion: quatFromBasis(back, out, vCross(back, out)) };
}
const cageRides = (name, place) => (c, pose) => {
  const stage = cageStage(c);
  if (stage === undefined) return place(c, pose);
  if (name === 'made-cage-stock') {
    const at = place(c, pose), v = c.cage || 0, change = cageOff(c);
    if (!(v > 0)) return { visible: false };
    if (!change) return { ...at, opacity: 1 };
    const u = CAGE_TURN.frame.u, centre = CAGE_TURN.frame.point(CAGE_MIDDLE), half = -Math.PI * change.turn / 2, e = CAGE_UP, sine = Math.sin(half); // (about the upright: a round part is the same either way)
    const turn = [e[0] * sine, e[1] * sine, e[2] * sine, Math.cos(half)], position = at.position || [0, 0, 0];
    return { ...at, opacity: 1, position: vAdd(vAdd(rotateByQuaternion(vSub(position, centre), turn), centre), vScale(u, change.off * MM)), quaternion: multiplyQuaternions(turn, at.quaternion || [0, 0, 0, 1]) };
  }
  const own = CAGE_SETUP_OF[name];
  if (stage && c.workOnly > 0 && !name.startsWith('made-cage-chuck')) {
    if (!/head|bed|tail|saddle/.test(name)) return cageWork(name, place, c);
    // (the castings, where the first setup has them; the carriage and the tailstock wait with the tool)
    const at = workOnly(c) || (own !== undefined && own !== stage.setup) ? null : place({ ...c, cage: 1 + 1e-4 }, pose);
    return at?.visible ? { ...at, opacity: 1, position: vAdd(at.position, vScale(CAGE_TURN.frame.u, (/tail|saddle/.test(name) ? cageWaits(c) : 0) * MM)) } : { visible: false };
  }
  if (!stage || (own !== undefined && own !== stage.setup)) return { visible: false };
  const v = cageSetup(c.cage || 0, stage.setup), at = place({ ...c, cage: name === 'made-cage-drill' ? Math.max(CAGE_DRILLED + 1e-4, v) : name.startsWith('made-cage-chuck') && c.cageTurns !== undefined ? CAGE_JAWS_AT[own] : v }, pose);
  if (!at?.visible) return { visible: false };
  let position = vAdd(at.position, cageStageMove(stage)), quaternion = at.quaternion;
  if (name === 'made-cage-drill') position = vAdd(position, vScale(CAGE_TURN.frame.u, (stage.tail + CAGE_STAGE.retract * (v < CAGE_DRILLED + 0.5 ? 1 - smoothM((v - CAGE_DRILLED) / 0.12) : smoothM((v - CAGE_DRILLED - 0.88) / 0.12))) * MM));
  if (name === 'made-cage-tail') position = vAdd(position, vScale(CAGE_TURN.frame.u, stage.tail * MM));
  // (the integration round: the carriage runs back out of the way and comes in again with the boring bar; the machine comes on)
  if (/saddle|tool|bar/.test(name)) position = vAdd(position, vScale(CAGE_TURN.frame.u, stage.carriage * MM));
  position = vAdd(position, vScale(CAGE_TURN.frame.u, (/chuck|head/.test(name) ? stage.chuckOn : /bed|tail|drill/.test(name) || stage.setup === 1 ? stage.on : 0) * MM));
  if (name.startsWith('made-cage-chuck') && c.cageTurns !== undefined) { const a = Math.PI * (c.cageTurns + (own === 2 ? CAGE_JAWS : 0)), u = CAGE_TURN.frame.u, sine = Math.sin(a); quaternion = multiplyQuaternions([u[0] * sine, u[1] * sine, u[2] * sine, Math.cos(a)], quaternion); }
  return { ...at, opacity: 1, position, quaternion };
};
const placeOfMade = (name) => CAGE_STANDS.find((stand) => stand.name === name)?.place || MADE_BY_NAME.get(name).place;
// (the headstock, white by then, draws this far back off the chuck before it is left out, mm: so the chuck's back flange comes out from behind it, and does not appear)
const HEADSTOCK_BACK = 70;
function standsPlace(stands, pale = null) {
  const list = stands.map(([name, mirror = '', scale = 1, offset = null]) => ({ name, offset, scale: ['x', 'y', 'z'].map((axis) => (axis === mirror ? -scale : scale)), place: null }));
  return (c, pose) => {
    if (pale?.gone && c.recede >= 1) return { visible: false };
    for (const stand of list) {
      if (!stand.place) stand.place = placeOfMade(stand.name);
      const at = stand.place(c, pose);
      if (!at?.visible) continue;
      const quaternion = at.quaternion || [0, 0, 0, 1];
      let position = stand.offset ? vAdd(at.position, rotateByQuaternion(vScale(stand.offset, MM), quaternion)) : at.position;
      if (pale?.gone) position = vAdd(position, vScale(stand.name.startsWith('made-cage') ? CAGE_TURN.frame.u : MADE_FRAMES.shaft.u, -HEADSTOCK_BACK * smoothM(((c.recede || 0) - 0.78) / 0.22) * MM));
      return { visible: true, position, quaternion, scale: stand.scale, stand: stand.name, ...(pale ? { fade: pale.to ? castingFade(c, castingFocus(stand.name), pale.cage && stand.name.startsWith('made-cage') ? { from: pale.cage, to: pale.to } : pale) : receding(c, position, pale === RECEDE.tool && stand.name.startsWith('made-cage') ? RECEDE.cageTool : pale) } : {}) };
    }
    return { visible: false };
  };
}
// The chuck's jaws (mm out from the axis, in the kit's own size), by the setup it stands in; the reversed set for the
// cage's large bar.
const JAW_GRIPS = Object.freeze({ 'made-lathe-chuck': [12.7 / SHAFT_CHUCK_KIT, false], 'made-lathe-chuck-2': [9.525 / SHAFT_CHUCK_KIT, false], 'made-cage-chuck': [38.1 / CAGE_CHUCK_KIT, true], 'made-cage-chuck-2': [24.129 / CAGE_CHUCK_KIT, true] });
const chuckStands = standsPlace([['made-lathe-chuck', '', SHAFT_CHUCK_KIT], ['made-lathe-chuck-2', '', SHAFT_CHUCK_KIT], ['made-cage-chuck', '', CAGE_CHUCK_KIT], ['made-cage-chuck-2', '', CAGE_CHUCK_KIT]], RECEDE.chuck);
function chuckNodes(c, pose) {
  const at = chuckStands(c, pose), [closed, outside] = JAW_GRIPS[at.stand] || [12.7, false], nodes = {};
  // (its jaws open before it comes onto the work, LATHE_STAGE)
  // (the integration round: the cage's reversed jaws stay in for its second setup and close further, from the bar's radius to the cage's)
  const shaft = String(at.stand).startsWith('made-lathe'), stage = shaft ? latheStage(c) : cageStage(c);
  // (steering-process-20261222: the shaft's close from the bar's radius to the turned end's as it is changed, open meanwhile)
  const held = shaft && stage?.change ? (JAW_GRIPS['made-lathe-chuck'][0] + (JAW_GRIPS['made-lathe-chuck-2'][0] - JAW_GRIPS['made-lathe-chuck'][0]) * smoothM(between(stage.change.X, 1.2, 3.8))) : shaft || !stage || !(c.cageChange > 0) ? closed : JAW_GRIPS['made-cage-chuck'][0] + (JAW_GRIPS['made-cage-chuck-2'][0] - JAW_GRIPS['made-cage-chuck'][0]) * stage.grip, grip = held + (stage ? (shaft ? LATHE_STAGE : CAGE_STAGE).open * stage.open : 0);
  for (const k of [1, 2, 3]) { nodes[`chuck-jaw-${k}`] = { position: [grip, 0, 0], visible: !outside }; nodes[`chuck-jaw-out-${k}`] = { position: [grip, 0, 0], visible: outside }; }
  return nodes;
}
// (`pale`: it softens away from the cut, receding, or as a casting, castingFade)
const PALE = Object.freeze({ machine: true });
const machinePart = (file, node, stands, { pale = null, ...extra } = {}) => Object.freeze({ name: `kit-${node}`, file, node: file === 'chuck' ? undefined : node, fades: false, replaces: stands.map(([name]) => name).filter((name) => MADE_BY_NAME.has(name)),
  place: file === 'chuck' ? chuckStands : standsPlace(stands, pale), ...(pale || file === 'chuck' ? { material: PALE } : {}), ...extra });
const KIT_CASTING = Object.freeze({ receive: false, pale: CASTINGS.lathe });
// (steering-process-20261222, its third round: the mill's column, knee, ram and motor, and its table's two ends, for the look at the whole machine: from the file the published tour
// had for it. The table's ends stay with the table, the rest with its spindle, whose place along the shaft gives theirs. They are away once the view is on the work, all of it white by then.)
const MILL_WHOLE = Object.freeze([['mill-ends', 'table'], ['mill-column', 'head'], ['mill-knee', 'head'], ['mill-upper', 'head']].map(Object.freeze));
const millWhole = (follows) => (c, pose) => {
  const at = c.millSet !== undefined && !(c.recede >= 1) ? placeOfMade('made-mill-table')(c, pose) : null;
  if (!at?.visible) return { visible: false };
  const u = MADE_FRAMES.shaft.u, head = follows === 'head' ? placeOfMade('made-mill-head')(c, pose) : null, along = head?.visible ? vDot(vSub(head.position, at.position), u) : 0;
  return { visible: true, position: vAdd(at.position, vScale(u, along)), quaternion: at.quaternion, fade: castingFade(c, castingFocus('made-mill'), CASTINGS.column) };
};
// (steering-process-20261222, an agent decision: the V-blocks stand without the strap clamps, step blocks and studs that hold them down on the
// table: dark, larger than the shaft, on both sides of it, they hid the work)
// (guides-polish-20261222: the V-blocks' baked shade is 0 in the slot at the foot of the V, and took all the light the ground steel reflects there: a flat
// black notch under the shaft. The deepest of its shade gets a faint even light now, the sixth power of it: the slots are dark grey, the faces and their shade at the table as they were.)
const VBLOCK_SHADE = 0.06;
const VBLOCK_LOOK = Object.freeze({ machine: true, shader: Object.freeze({ key: 'tour-vblock-shade', fragment: [['#include <aomap_fragment>',
  `#include <aomap_fragment>\n#ifdef USE_AOMAP\n\treflectedLight.indirectDiffuse += vec3(${VBLOCK_SHADE}) * pow(1.0 - ambientOcclusion, 6.0);\n#endif`]] }) });
const MILL_STRAPS_OFF = Object.freeze({ 'mill-vblock_2': Object.freeze({ visible: false }), 'mill-vblock_3': Object.freeze({ visible: false }) });
const MILL_PALE = Object.freeze({ cutter: RECEDE.cutter, drill: RECEDE.bit, table: CASTINGS.table, head: CASTINGS.head, 'head-2': CASTINGS.head });
const CAGE_HEAD = KIT_CHUCK_BACK * (1 - CAGE_CHUCK_KIT) - 13.35; // (its headstock, up to the back of the chuck at its size, mm)
const MACHINING_PARTS = () => [
  machinePart('chuck', 'chuck', [['made-lathe-chuck'], ['made-lathe-chuck-2'], ['made-cage-chuck'], ['made-cage-chuck-2']], { nodes: chuckNodes }),
  machinePart('lathe', 'lathe-head', [['made-lathe-head', '', 1, [KIT_CHUCK_BACK * (1 - SHAFT_CHUCK_KIT), 0, 0]], ['made-lathe-head-2', 'z'], ['made-cage-head', '', 1, [CAGE_HEAD, 0, 0]], ['made-cage-head-2', '', 1, [CAGE_HEAD, 0, 0]]], { ...KIT_CASTING, cast: false, pale: CASTINGS.headstock }),
  machinePart('lathe', 'lathe-bed', [['made-lathe-bed'], ['made-cage-bed', '', 1, [2, 0, 0]]], KIT_CASTING),
  machinePart('lathe', 'lathe-tail', [['made-lathe-tail'], ['made-lathe-tail-2', 'z'], ['made-cage-tail', '', CAGE_LATHE]], KIT_CASTING),
  machinePart('lathe', 'lathe-saddle', [['made-lathe-saddle'], ['made-lathe-saddle-2', 'x'], ['made-cage-saddle', '', CAGE_LATHE]], KIT_CASTING),
  machinePart('tools', 'lathe-tool', [['made-lathe-tool', '', SHAFT_TOOL_KIT], ['made-lathe-tool-2', 'z'], ['made-cage-tool', '', SHAFT_TOOL_KIT], ['made-cage-tool-2', '', SHAFT_TOOL_KIT]], { ...KIT_CASTING, pale: RECEDE.tool }),
  machinePart('tools', 'cage-bar', [['made-cage-bar'], ['made-cage-bar-2']], { pale: RECEDE.bar, nodes: (c) => (workOnly(c) ? { 'cage-bar-post': { visible: false } } : { 'cage-bar-holder': { position: [0, 0, c.cageSet === undefined ? 0 : CAGE_STAGE.bar * (1 - smoothM(((c.cage || 0) - CAGE_END + 1) / 0.12) + smoothM(((c.cage || 0) - CAGE_END + 0.12) / 0.11))] } }) }),
  machinePart('tools', 'cage-drill', [['made-cage-drill']], { pale: RECEDE.drill }),
  machinePart('tools', 'lathe-centre-drill', [['made-lathe-centre-drill']]),
  machinePart('tools', 'lathe-centre', [['made-lathe-centre']], { pale: RECEDE.centre }),
  machinePart('tools', 'lathe-drill', [['made-lathe-drill']], { pale: RECEDE.drill }),
  machinePart('tools', 'lathe-drill-2', [['made-lathe-drill-2']], { pale: RECEDE.drill }),
  ...['table', 'cutter', 'head', 'drill', 'head-2'].map((name) => machinePart('mill', `mill-${name}`, [[`made-mill-${name}`]], { ...(name === 'table' ? {} : { cast: false }), pale: MILL_PALE[name] })),
  ...['vblock', 'clamp', 'screw'].flatMap((name) => ['', '-2'].map((second) => machinePart('mill', `mill-${name}`, [[`made-mill-${name}${second}`]], { name: `kit-mill-${name}${second}`, pale: RECEDE.hold, ...(name === 'vblock' ? { material: VBLOCK_LOOK, nodes: () => MILL_STRAPS_OFF } : {}) }))),
  ...MILL_WHOLE.map(([node, follows]) => machinePart('millWide', node, [], { shadow: false, material: PALE, place: millWhole(follows) })),
];
// The kits' finishes (shop-materials.js, beside them), for every file of the tour's models.
const shopFinish = async ({ base }) => {
  const { shopMaterials } = await import(`${base}shop-materials.js`), library = shopMaterials({ base });
  return { get: (name, ao) => (name.startsWith('shop-') ? library.get(name, ao) : null), dispose: library.dispose };
};
// ---- the machining beats' views (steering-wow-20261221; agent decisions) ----
const boxPoints = (frame, up, [x0, x1], [y0, y1], [z0, z1]) => {
  const front = vCross(frame.u, up), points = [];
  for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [z0, z1]) points.push(vAdd(frame.point(x), vScale(vAdd(vScale(up, y), vScale(front, z)), MM)));
  return points;
};
const shaftPoint = (s, y = 0, z = 0) => boxPoints(MADE_FRAMES.shaft, LATHE_UP.get(SHAFT_TURN), [s, s], [y, y], [z, z])[0];
const latheView = shopView(MADE_FRAMES.shaft.u, LATHE_UP.get(SHAFT_TURN));
// The whole lathe on the stage (its castings' own corners, not its levers').
// (steering-wow-20261221, the shop's lathe: `w` mm across beside the words, the work right of the middle, the head's far end clear of the caption)
const SHAFT_WIDE = (w) => ({ aim: shaftPoint(70, -10, 78), span: [w * MM, 300 * MM], phoneSpan: [330 * MM, 360 * MM], margin: 1, lens: 40 });
const SHAFT_ALONE = boxPoints(MADE_FRAMES.shaft, LATHE_UP.get(SHAFT_TURN), [-4, 134], [-12, 12], [-12, 12]);
// The mill, its front on the caption's side of the pinion end: the whole machine, and the shaft's milled end.
const millView = shopView(MADE_FRAMES.shaft.u, MILL_UP);
const millPoint = (at, y = 0, z = 0) => boxPoints(MADE_FRAMES.shaft, MILL_UP, [at, at], [y, y], [z, z])[0];
const MILL_ALONE = boxPoints(MADE_FRAMES.shaft, MILL_UP, [-4, 134], [-12, 12], [-12, 12]);
// The cage on its lathe; the cage alone.
const cagePoint = (at, y = 0, z = 0) => boxPoints(MADE_FRAMES.cage, CAGE_UP, [at, at], [y, y], [z, z])[0];
const CAGE_ALONE = boxPoints(MADE_FRAMES.cage, CAGE_UP, [0, 28.9], [-24, 24], [-24, 24]);
// Points a view aims at or follows (the rig's points): the shaft's turning tool's tip along the bar.
const VIEW_POINTS = Object.freeze({
  pool: poolPoint, shaft: alongShaft,
  // (steering-opening-20270116: the two ends of Mk.7's 5 degrees, and of the free play the pose has; the rack's end where it stands and where it has gone)
  wasFrom: (state, pose) => dialEdge(pose, -FREE_PLAY.new / 2, PLAY_WAS), wasTo: (state, pose) => dialEdge(pose, FREE_PLAY.new / 2, PLAY_WAS),
  playFrom: (state, pose) => dialEdge(pose, -playOf(pose), PLAY_NOW), playTo: (state, pose) => dialEdge(pose, playOf(pose), PLAY_NOW),
  rackFrom: () => RACK_MARK, rackTo: (state, pose) => vAdd(RACK_MARK, [Math.abs(pose?.rack || 0) > 0.5 * MM ? pose.rack : 0.5 * MM, 0, 0]),
  latheTip: (state, pose) => { const v = pose.channels?.lathe || 0, at = v > 1 ? parkedTool('turnTop', v) : null; return at?.visible ? MADE_FRAMES.shaft.point(vDot(vSub(at.position, MADE_FRAMES.shaft.o), MADE_FRAMES.shaft.u) / MM, 9.5, SHAFT_TOOL_PHI) : null; },
});
// ==== the hand-overs into the machining beats (steering-wow-20261221, the fix round; agent decisions) ====
// The picture goes from one thing to the next in one level move, every part solid: the steering slides off its lower shaft both
// ways along that shaft's own axis; then the view travels from the finished part to the machine that made it, which stands
// ready with its work turning in it. The finished part has to stand somewhere for that, clear of the machine (the model's own
// place is the machine's work's place): `aside` puts it over the next machine, and the view goes with it in the same instant,
// so nothing on the stage moves: a view of a thing, and the same view of it turned and moved with it, are one picture.
const viewAxes = ({ dir, up }) => { const z = vNorm(dir), y = vNorm(vSub(up, vScale(z, vDot(up, z)))); return [vCross(y, z), y, z]; };
// How a thing is turned to look in view `to` as it does in view `from`.
const turnedFor = (from, to) => { const [x, y, z, w] = quatFromBasis(...viewAxes(from)); return multiplyQuaternions(quatFromBasis(...viewAxes(to)), [-x, -y, -z, w]); };
// A finished part's place over a machine: seen in `from` where it stands, about `centre`, and shown the same in `to` about `at`.
const handOverPlace = (from, to, centre, at) => {
  const turn = turnedFor(from, to);
  return Object.freeze({ turn, point: (p) => vAdd(rotateByQuaternion(vSub(p, centre), turn), at),
    place: (part) => ({ position: vAdd(rotateByQuaternion(vSub(part.position, centre), turn), at), quaternion: multiplyQuaternions(turn, part.quaternion) }) });
};
// Beside a point as a view shows it: mm to its right and above it on the stage.
const beside = (view, point, right, above) => { const [x, y] = viewAxes(view); return vAdd(point, vScale(vAdd(vScale(x, right), vScale(y, above)), MM)); };
const SHAFT_PART = 'mat_steel_part_11';
// The rack and what it carries goes off the shaft's pinion end, the rest off its other end (mm; with an ease, as solid pieces).
const APART_RACK = new Set([...[16, 17, 20, 21, 22, 23, 24, 25, 26, 27, 31, 32, 33, 34].map((k) => `mat_steel_part_${k}`), 'mat_printed_part_0', 'mat_printed_part_1']);
// (publish round: a little along the shaft first, clear of its two ends, then all of it off the stage's left side:
// off its two ends it was cut by the stage's top edge, under the page's words)
// (steering-assembly-20261223: that first move is over at 0.33 of the way, it was 0.4: the cage takes its bearing along, and the bearing's
// bore must be off the shaft's end before they go left. The cross screws and nuts are out of the shaft by then, below, and go with the rack)
const APART = Object.freeze({ clear: 90, left: 1750, on: Object.freeze({ lathe: Object.freeze([-60, -1400]), cage: Object.freeze([-40, -345]) }) });
// (guides-assembly-20261223: one workpiece in the picture. The finished shaft had come down with the view and lain over the raw bar it is cut from, and the finished cage had stood
// before its slug; the owner asked for the two shafts in one shot, and the two cages, to be put right. How is an agent decision: the finished shaft goes out by the stage's top
// as the view goes down to the lathe, before the bar comes into the picture; the milled one likewise over the cage's lathe; the finished cage is not drawn before the turned one
// takes its place; and what the stock is to become is only its outline, drawn on it: OUTLINES. So neither may stay a frame longer: tools/hero-tests/model-tour.test.cjs counts them.)
// A finished shaft going on by itself as its view leaves it (`v`, 0 to 1: `aside` less 1 over the shaft's lathe, less 2 over the cage's): so far, mm, to the stage's left and down (so up and
// to the right), out by the top at every size. (The milled one first went 40 mm down with the view, to fill the stage for longer: it dipped and then whipped up, a hook. It only ever rises now.)
const goingOn = (view, [left, down], v) => { const [x, y] = viewAxes(view); return vScale(vAdd(vScale(x, -left), vScale(y, -down)), v * MM); };
function handedOver(pose, part) {
  const { apart = 0, aside = 0 } = pose.channels || {};
  // (over the cage's lathe it is the shaft as the mill's beat drew it, made-mill-body: the model's mesh has softer flats and the
  // steering's shadows baked on, and the change showed)
  if (part.name === SHAFT_PART) return aside >= 1 && aside < 2 ? SHAFT_BY_LATHE.place({ position: vAdd(part.position, goingOn(SHAFT_LEFT, APART.on.lathe, aside - 1)), quaternion: part.quaternion }) : null;
  if (!(apart > 0)) return null;
  const along = (APART_RACK.has(part.name) || FASTENERS.includes(part.name) ? -1 : 1) * APART.clear * smoothM(apart / 0.33), left = APART.left * clampM((apart - 0.26) / 0.74) ** 2;
  return { position: vAdd(part.position, vAdd(vScale(MADE_FRAMES.shaft.u, along * MM), vScale(viewAxes(SHAFT_LEFT)[0], -left * MM))), quaternion: part.quaternion };
}
// The lower shaft as the steering has left it (upright, seen from the car's front right a little above level: about 20 degrees
// round from the cover's view, and from the rack's), and the lathe as the view comes to it from there.
// (release round, 2026-12-22: both finished shafts stand above the headstock and the view comes down onto the lathe. They stood 1.36 and
// 1.0 m to its left, and the view ran past the headstock's charts, rows of white strokes on black, which flickered over most of the
// picture. High enough that no layout has the machine in the picture at the cut; no higher, or the stage stands empty on the way.)
const SHAFT_LEFT = Object.freeze({ dir: [0.4028, -0.9047, 0.1392], up: [-0.0566, 0.1272, 0.9903] }), LATHE_FIRST = latheView(30, 18);
const SHAFT_BY_LATHE = handOverPlace(SHAFT_LEFT, LATHE_FIRST, shaftPoint(65), beside(LATHE_FIRST, shaftPoint(70, -10, 78), 250, 540));
// The milled shaft as its beat leaves it, and the cage's lathe as the view comes to it from there.
const MILL_FIRST = millView(-16, 18), MILLED_LEFT = millView(-28, 30), CAGE_FIRST = cageView(32, 22);
const SHAFT_BY_CAGE = handOverPlace(MILLED_LEFT, CAGE_FIRST, shaftPoint(65), beside(CAGE_FIRST, cagePoint(14), 250, 540));
// (for tools/room-tests/model-tour-shop.test.mjs: each hand-over's two views, and the place between them)
export const HAND_OVERS = Object.freeze([{ beat: 'made-lathe-shaft', from: SHAFT_LEFT, to: LATHE_FIRST, place: SHAFT_BY_LATHE }, { beat: 'made-lathe-cage', from: MILLED_LEFT, to: CAGE_FIRST, place: SHAFT_BY_CAGE }].map(Object.freeze));
export { SHAFT_TURN, CAGE_TURN };
// ---- the continuous chip off the shaft's second pass (steering-wow-20261221; schematic) ----
// One long ribbon that curls off the insert's nose, winds itself up as it goes, passes over the tool toward the stage's right and
// hangs, then breaks off and falls as the next begins: one long, two short. COIL.born: when each begins and breaks (s into the lathe
// beat). A ribbon wound about a curved axis that starts at the insert's tip: its shape in the tip's frame is a function of how much has
// come off, so it is a pure function of the tour's time, like every other part. Its radius, its pitch, its width and its heat tint
// (bright off the cut, then straw, bronze and blue in patches) belong to the ribbon itself and wander along it, so no two turns are
// alike and it is seen to turn as it comes. Not in the clearance check.
// (the fix round: 44 pieces a turn, was 14; an even spring before, which left toward the chuck across the view)
const COIL = Object.freeze({ beat: 'made-lathe-shaft', tool: 'turnTop', born: Object.freeze([[3.5, 4.2], [4.25, 4.9], [5.4, 6.0], [6.05, 6.53]]), turns: 12, turnsPerSecond: 8, around: 44,
  radius: 3.9, pitch: 3, width: 2.3, thick: 0.3, sag: 17, fall: 0.75 });
const COIL_STATIONS = COIL.turns * COIL.around + 1, COIL_VERTICES = COIL_STATIONS * 8;
// How far into its beat the tour is (s): the beats follow one another from 0.
let beatStarts = null;
const beatTime = (pose, id) => {
  if (!beatStarts) { let sum = 0; beatStarts = new Map(STEERING_TOUR.beats.map((beat) => { const at = [beat.id, sum]; sum += beat.duration; return at; })); }
  return (pose.t || 0) - beatStarts.get(id);
};
function coilIndex() {
  const index = [];
  for (const copy of [0, 1]) for (let i = 0; i + 1 < COIL_STATIONS; i++) for (let k = 0; k < 4; k++) {
    const a = (copy * COIL_STATIONS + i) * 8 + 2 * k, b = a + 1, c = a + 8, d = c + 1;
    index.push(a, b, c, b, d, c);
  }
  return new Uint32Array(index);
}
// (a smooth wander in [-1, 1] along the ribbon: x in turns, k which one)
const coilWander = (x, k) => 0.6 * Math.sin(x * (1.13 + 0.21 * k) + 2.4 * k) + 0.4 * Math.sin(x * (2.71 - 0.17 * k) + 4.1 * k + 1);
const COIL_TINTS = Object.freeze([[1, 1, 1], [1.12, 0.9, 0.5], [0.9, 0.56, 0.38], [0.3, 0.44, 0.78]]);
// Its points and colours, worked on the arrays directly (it is written every frame it is on the stage).
function coilWrite(out, colours, offset, tip, turns, chip, place) {
  const frame = SHAFT_TURN.frame, up = LATHE_UP.get(SHAFT_TURN), front = vCross(frame.u, up), C = COIL;
  // its axis: off the rake face, over the tool toward the machine's right and its front, bending down under its weight
  const d0 = vNorm(vAdd(vAdd(vScale(front, 0.66), vScale(up, 0.5)), vScale(frame.u, 0.56))), down = vNorm(vAdd(vScale(up, -1), vScale(frame.u, 0.22)));
  const B = vNorm(vCross(d0, down)), across = vCross(B, d0), bend = Math.acos(Math.max(-1, Math.min(1, vDot(d0, down)))) * 0.96;
  const step = 1 / C.around, count = Math.max(0, Math.min(COIL_STATIONS - 1, Math.floor(turns * C.around))), seed = 7.3 * chip;
  let cx = tip[0], cy = tip[1], cz = tip[2], o = offset, length = 0;
  for (let i = 0; i < COIL_STATIONS; i++) {
    const last = i > count, phi = last ? Math.min(turns, C.turns) : i * step, own = turns - phi + seed;
    if (i > 0 && i <= count + 1) {
      const dl = C.pitch * (1 + 0.42 * coilWander(own, 1)) * (0.7 + 0.5 * smoothM(phi / 5)) * Math.max(0, phi - (i - 1) * step), turn = bend * (1 - Math.exp(-(length + dl / 2) / C.sag)), c = Math.cos(turn) * dl * MM, d = Math.sin(turn) * dl * MM;
      cx += d0[0] * c + across[0] * d; cy += d0[1] * c + across[1] * d; cz += d0[2] * c + across[2] * d; length += dl;
    }
    const turn = bend * (1 - Math.exp(-length / C.sag)), ct = Math.cos(turn), st = Math.sin(turn);
    const Tx = d0[0] * ct + across[0] * st, Ty = d0[1] * ct + across[1] * st, Tz = d0[2] * ct + across[2] * st;
    const Nx = B[1] * Tz - B[2] * Ty, Ny = B[2] * Tx - B[0] * Tz, Nz = B[0] * Ty - B[1] * Tx;
    const a = 2 * Math.PI * phi + 2.1, ca = Math.cos(a), sa = Math.sin(a), Rx = Nx * ca + B[0] * sa, Ry = Ny * ca + B[1] * sa, Rz = Nz * ca + B[2] * sa;
    // (it opens out of the cut over its first turn, then tightens as it cools, and wanders)
    const r = C.radius * smoothM(phi / 0.9) * (1.12 - 0.3 * smoothM((phi - 1) / 4) + 0.2 * coilWander(own, 0));
    const edge = 0.5 + 0.5 * smoothM((turns - phi) / 0.35), w = C.width * edge * (1 + 0.14 * coilWander(own * 2.3, 2) + 0.05 * Math.sin(own * 71)) / 2, h = last ? 0 : C.thick / 2;
    // (the ribbon lies a little on edge, one side of it wider than the other, as a chip curls)
    const lean = 0.42 + 0.22 * coilWander(own, 3), cl = Math.cos(lean), sl = Math.sin(lean);
    const heat = smoothM((phi - 0.35) / 0.9) * (1.35 + 1.55 * coilWander(own * 0.62, 4)), k = Math.max(0, Math.min(2.999, heat)), t0 = COIL_TINTS[Math.floor(k)], t1 = COIL_TINTS[Math.floor(k) + 1], f = k - Math.floor(k);
    // (its outside, an edge, its inside, the other edge: each face its own pair, so its edges stay sharp)
    for (let j = 0; j < 8; j++) {
      const x = (j === 1 || j === 2 || j === 3 || j === 4 ? w : -w), y = (j === 0 || j === 1 || j === 2 || j === 7 ? h : -h), along = (x * cl - y * sl) * MM, off = (r + x * sl + y * cl) * MM;
      let px = cx + Tx * along + Rx * off, py = cy + Ty * along + Ry * off, pz = cz + Tz * along + Rz * off;
      if (place) { const p = place(px, py, pz); px = p[0]; py = p[1]; pz = p[2]; }
      if (colours) for (let c = 0; c < 3; c++) colours[o + c] = t0[c] + (t1[c] - t0[c]) * f;
      out[o] = px; out[o + 1] = py; out[o + 2] = pz; o += 3;
    }
  }
  return o;
}
const coilTip = (pose, tau) => {
  const c = pose.channelsAt ? pose.channelsAt(pose.t - beatTime(pose, COIL.beat) + tau) : pose.channels, at = latheToolAt(SHAFT_TURN, COIL.tool, c.lathe || 0, SHAFT_TOOL_PHI);
  return at?.visible ? at.position : null;
};
function coilPositions(pose, out, attributes) {
  const now = beatTime(pose, COIL.beat), up = LATHE_UP.get(SHAFT_TURN), frame = SHAFT_TURN.frame, colours = attributes?.color?.array;
  const k = COIL.born.findLastIndex(([start]) => now >= start), growing = k >= 0 && now < COIL.born[k][1] ? k : -1;
  const falling = COIL.born.findLastIndex(([, end]) => now >= end && now < end + COIL.fall);
  out.fill(1e4 * MM);
  if (growing >= 0) { const tip = coilTip(pose, now); if (tip) coilWrite(out, colours, 0, tip, (now - COIL.born[growing][0]) * COIL.turnsPerSecond, growing, null); }
  if (falling >= 0) {
    const [start, end] = COIL.born[falling], tip = coilTip(pose, end - 1e-4), age = now - end;
    if (!tip) return out;
    const turns = (end - start) * COIL.turnsPerSecond, front = vCross(frame.u, up), centre = vAdd(tip, vAdd(vAdd(vScale(front, 9 * MM), vScale(frame.u, 8 * MM)), vScale(up, -4 * MM)));
    const axis = vNorm(vAdd(vScale(frame.u, falling % 2 ? -0.9 : 0.8), vScale(front, 0.4))), angle = (3 + 4 * age) * age, sine = Math.sin(angle / 2), q = [axis[0] * sine, axis[1] * sine, axis[2] * sine, Math.cos(angle / 2)];
    const move = vAdd(vAdd(vScale(front, 60 * age * MM), vScale(frame.u, 45 * age * MM)), vScale(up, (20 * age - 0.5 * CHIP_GRAVITY * age * age) * MM));
    coilWrite(out, colours, COIL_VERTICES * 3, tip, turns, falling, (x, y, z) => vAdd(vAdd(rotateByQuaternion([x - centre[0], y - centre[1], z - centre[2]], q), centre), move));
  }
  return out;
}
// ---- the lower shaft while it is milled (steering-wow-20261221) ----
// The turned shaft with its four flats and two cross holes as they are cut, in place of the model's mesh and the caps and
// plugs drawn back onto it: the same numbers (SHAFT_TURN, FLAT, HOLES), each face with its own normals, so a flat reads as
// a flat with crisp edges. A flat ends in the end mill's own round (CUTTER_RADIUS) and carries its sweep as fine marks,
// as the turned faces carry theirs. A hole opens once the drill is in it. One run of `write` lays every face down in the
// same order whatever the cut, so its triangles never change.
const MILL_BODY = Object.freeze({ bore: 7.937, mouth: 9.207, chamfer: 1.271, depth: 24.131, step: 44.064, cone: 45.539, small: 9.525, end: 130.167, top: 6.413, topDepth: 91.28, half: 4.3, around: 8, holeRound: 32 });
function millBody(v, sink) {
  const B = MILL_BODY, frame = MADE_FRAMES.shaft, u = frame.u, R = FLAT.radius, zh = R * Math.sin(flatHalf), D = FLAT.distance;
  const sector = (angle) => { const n = frame.radial(angle), t = frame.radial(angle + Math.PI / 2); return { at: (q, x, z) => vAdd(frame.point(q), vScale(vAdd(vScale(n, x), vScale(t, z)), MM)), dir: (x, z, q = 0) => vAdd(vAdd(vScale(n, x), vScale(t, z)), vScale(u, q)) }; };
  // a face of rows x columns points: f(i, j) gives [point, normal, where it lies across its marks]
  const grid = (rows, cols, f) => {
    const base = sink.count;
    sink.start?.();
    for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) sink.point(...f(i, j));
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
      const a = base + i * (cols + 1) + j, b = a + 1, c = a + cols + 1, d = c + 1;
      sink.face(a, b, c); sink.face(b, d, c);
    }
  };
  const H = B.half;
  // A surface over (s, z) in a sector with a square of it round a hole: map(s, z) gives its point, normal and marks.
  const holed = (map, centre, radius) => {
    const n = B.holeRound, square = (k) => { const a = 2 * Math.PI * k / n, c = Math.cos(a), d = Math.sin(a), m = Math.max(Math.abs(c), Math.abs(d)); return [c / m * H, d / m * H, c, d]; };
    grid(1, n, (i, k) => { const [ds, dz, c, d] = square(k); return i ? map(centre + ds, dz) : map(centre + radius * c, radius * d); });
  };
  const drilled = HOLES.map((hole, h) => { const cut = cutAt(opAt(v, 4 + h)); return { tip: -D + cut * (2 * D + 1.5), started: opAt(v, 4 + h) > 0.2 }; });
  for (let k = 0; k < 4; k++) {
    const angle = FLAT.angles[k], S = sector(angle), order = MILL_ORDER.indexOf(k), front = millFront(v, order);
    const h = HOLES.findIndex((hole) => Math.abs(Math.cos(hole.angle - angle)) > 0.9), centre = HOLES[h].s, near = Math.cos(HOLES[h].angle - angle) < 0;
    // (the drill goes in from the side away from the hole's own angle)
    const open = drilled[h].started && (near ? true : drilled[h].tip > B.bore - 0.4), radius = open ? HOLE_RADIUS : 0;
    // where the flat ends across it: the end mill's round, its centre one radius behind its front
    const endAt = (z) => (front <= 0 ? 0 : Math.max(0, front - CUTTER_RADIUS + Math.sqrt(CUTTER_RADIUS ** 2 - z * z)));
    const flat = (q, z) => [S.at(Math.min(q, endAt(z)), D, z), S.dir(1, 0), Math.min(q, endAt(z)) - Math.sqrt(CUTTER_RADIUS ** 2 - z * z), MILLED];
    const across = (n) => (j) => -zh + 2 * zh * j / n, z12 = across(12);
    grid(1, 12, (i, j) => flat(i ? centre - H : 0, z12(j)));
    for (const side of [-1, 1]) grid(1, 2, (i, j) => flat(centre - H + 2 * H * i, side < 0 ? -zh + (zh - H) * j / 2 : H + (zh - H) * j / 2));
    holed(flat, centre, radius);
    grid(1, 12, (i, j) => flat(i ? 60 : centre + H, z12(j)));
    // its end: the round's wall, and the turned face beyond
    const round = (z) => Math.sqrt(R * R - z * z);
    grid(1, 12, (i, j) => { const z = z12(j), q = endAt(z), l = CUTTER_RADIUS; return [S.at(q, i ? (front > 0 ? round(z) : D) : D, z), S.dir(0, -z / l, -Math.sqrt(1 - (z / l) ** 2)), 0, MILLED]; });
    grid(1, 12, (i, j) => { const z = z12(j), x = round(z); const q = i ? B.step : endAt(z); return [S.at(q, x, z), S.dir(x / R, z / R), q, FIRST_PASS]; });
    // the turned face between this flat and the next
    const from = angle + flatHalf, sweep = Math.PI / 2 - 2 * flatHalf;
    grid(1, 10, (i, j) => { const a = from + sweep * j / 10; return [frame.point(i ? B.step : 0, R, a), frame.radial(a), i ? B.step : 0, FIRST_PASS]; });
    // the end face, from the bore's mouth out to whatever is there
    const cutOpen = front > 0;
    grid(1, 12, (i, j) => { const z = z12(j), x = cutOpen ? D : round(z), l = Math.hypot(x, z); return [i ? S.at(0, x, z) : S.at(0, x / l * B.mouth, z / l * B.mouth), vScale(u, -1), i ? l : B.mouth]; });
    grid(1, 10, (i, j) => { const a = from + sweep * j / 10; return [frame.point(0, i ? R : B.mouth, a), vScale(u, -1), i ? R : B.mouth]; });
    // the bore's wall in this sector: before the hole, about it, after it; and the sector between
    const wall = (q, z) => { const x = Math.sqrt(B.bore ** 2 - z * z); return [S.at(q, x, z), S.dir(-x / B.bore, -z / B.bore), q]; }, bh = (j) => -H + 2 * H * j / 10;
    grid(1, 10, (i, j) => wall(i ? centre - H : B.chamfer, bh(j)));
    holed(wall, centre, radius);
    grid(1, 10, (i, j) => wall(i ? B.depth : centre + H, bh(j)));
    const inner = Math.asin(H / B.bore), rest = Math.PI / 2 - 2 * inner;
    grid(1, 6, (i, j) => { const a = angle + inner + rest * j / 6; return [frame.point(i ? B.depth : B.chamfer, B.bore, a), vScale(frame.radial(a), -1), i ? B.depth : B.chamfer]; });
    // the hole's own wall, from the flat to the bore
    grid(1, B.holeRound, (i, j) => { const a = 2 * Math.PI * j / B.holeRound, ds = radius * Math.cos(a), z = radius * Math.sin(a); return [S.at(centre + ds, i ? Math.sqrt(B.bore ** 2 - z * z) : D, z), S.dir(0, -Math.sin(a), -Math.cos(a)), i ? 2 : 0]; });
  }
  // the rest of the turned shaft: rings of one profile segment each
  const ring = (a, b, nr, ns) => grid(1, 64, (i, j) => {
    const phi = 2 * Math.PI * j / 64, d = frame.radial(phi), [q, r] = i ? b : a;
    return [frame.point(q, r, phi), vAdd(vScale(d, nr), vScale(u, ns)), Math.abs(ns) > 0.9 ? r : q];
  });
  const slope = Math.SQRT1_2;
  ring([0, B.mouth], [B.chamfer, B.bore], -slope, -slope); ring([B.depth, B.bore], [B.depth, 0], 0, -1);
  ring([B.step, R], [B.cone, B.small], slope, slope); ring([B.cone, B.small], [B.end, B.small], 1, 0);
  ring([B.end, B.small], [B.end, B.top], 0, 1); ring([B.end, B.top], [B.topDepth, B.top], -1, 0); ring([B.topDepth, B.top], [B.topDepth, 0], 0, 1);
}
let millBodySize = null;
const millBodyShape = () => {
  if (!millBodySize) {
    // (its triangles face the way its normals do: read off the finished shaft, one face at a time)
    const P = [], N = [], faces = [], index = [], sink = { count: 0, start() { faces.push([]); }, point(p, d) { P.push(p); N.push(d); sink.count += 1; }, face(...list) { faces.at(-1).push(list); } };
    millBody(MILL_DONE, sink);
    for (const face of faces) {
      const toward = face.reduce((sum, [a, b, c]) => sum + Math.sign(vDot(vCross(vSub(P[b], P[a]), vSub(P[c], P[a])), vAdd(vAdd(N[a], N[b]), N[c]))), 0);
      for (const [a, b, c] of face) index.push(a, ...(toward < 0 ? [c, b] : [b, c]));
    }
    millBodySize = { vertices: sink.count, index: new Uint32Array(index) };
  }
  return millBodySize;
};
const MILL_NORMALS = { array: null };
// How far it is cut: as the mill has it, and all of it once it stands over the cage's lathe (aside 2), where it was handed.
const milledAt = (c = {}) => (c.aside >= 2 ? MILL_DONE : c.mill || 0);
const MILL_BODY_PART = Object.freeze({ name: 'made-mill-body', group: 'lower_shaft_and_yoke', material: Object.freeze({ like: 'mat_steel_part_11' }), get vertices() { return millBodyShape().vertices; }, index: () => millBodyShape().index, cutMarks: true, receive: false,
  positions(pose, out, attributes) {
    const cut = attributes?.tourCut?.array, normals = MILL_NORMALS.array || (MILL_NORMALS.array = new Float32Array(millBodyShape().vertices * 3));
    let n = 0;
    const sink = { count: 0, face() {}, point(p, d, across, finish = 1) {
      out[n] = p[0]; out[n + 1] = p[1]; out[n + 2] = p[2]; normals[n] = d[0]; normals[n + 1] = d[1]; normals[n + 2] = d[2];
      if (cut) { cut[2 * sink.count] = finish; cut[2 * sink.count + 1] = across; }
      n += 3; sink.count += 1;
    } };
    millBody(milledAt(pose.channels), sink);
    return out;
  },
  normals: (array) => array.set(MILL_NORMALS.array),
  changed: (pose) => `${milledAt(pose.channels)}`,
  place: (c) => (c.aside >= 2 ? { visible: true, ...SHAFT_BY_CAGE.place({ position: goingOn(MILLED_LEFT, APART.on.cage, c.aside - 2), quaternion: [0, 0, 0, 1] }) } : { visible: (c.mill || 0) > 0 && c.millSet !== undefined }) });
const MACHINING_PROCEDURAL = Object.freeze([
  MILL_BODY_PART,
  Object.freeze({ name: 'made-coil', material: Object.freeze({ color: steelHex(1.32), roughness: 0.36, metalness: 0.85, vertexColors: true }), colors: () => new Float32Array(2 * COIL_VERTICES * 3).fill(1), colorsMove: true, shadow: true, vertices: 2 * COIL_VERTICES, index: coilIndex, positions: coilPositions,
    changed: (pose) => pose.t.toFixed(4), place: (c, pose) => { const now = pose && c.latheSet > 0 ? beatTime(pose, COIL.beat) : -1; return { visible: now > COIL.born[0][0] && now < COIL.born.at(-1)[1] + COIL.fall }; } }),
]);
// ==== (the loaded machines end) ====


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
  // The travel mark rides the other eye from the leader's (both move with the rack; wow-20261221: seen from the front of the
  // car, so the leader's is the one at -x and the mark's the one at +x; it was the other way round).
  const neutral = [1.35345, -1.1393, 0.2626];
  return { L, R, extL: [down(L, 0.07), down(L, 0.44)], extR: [down(R, 0.07), down(R, 0.44)], dim: [down(L, 0.37), down(R, 0.37)],
    tickFixed: [[...neutral], [neutral[0], neutral[1], 0.49]], tickRiding: [[...R], [R[0], R[1], 0.49]],
    // Where the travel label leans: toward the column (the rack's middle, at the tick's height).
    inward: [0, -1.1393, 0.49],
    fitPoints: [down(L, 0.5), down(R, 0.5), [neutral[0], neutral[1], 0.62], [-neutral[0], neutral[1], 0.62]] };
}
// The FEA beats' drafting on the analysed shaft (source coordinates, FEA_ANCHORS): the torque
// as a circular arrow round the spline bore where it went in, the fixture at the pinion joint's
// cross holes.
// The turned parts' diameters as the lathe beats mark them (steering-process-20261222): where along the part (s, mm), and the radius that is
// cut there (each the turning's own, SHAFT_TURN and CAGE_TURN; the page's words give the same sizes). The slug's stands clear of the jaws, which
// turn past its other end.
const SIZE_MARKS = Object.freeze({ large: Object.freeze([SHAFT_TURN, 27, 11]), small: Object.freeze([SHAFT_TURN, 88, 9.525]),
  blank: Object.freeze([CAGE_TURN, 29, 38.1]), seat: Object.freeze([CAGE_TURN, 28.892, 20.637]) });
// The finished part drawn in its raw stock (its second round), as a drawing shows a hidden shape: its outline along its axis (s and radius, mm: the turning's own numbers)
// and its rings. (It was drawn as coming off the finished part, while that lay beside the stock.)
const OUTLINES = Object.freeze({
  // (`cut`: once its channel is past this it only goes, where it is)
  shaft: Object.freeze({ part: SHAFT_TURN, channel: 'lathe', cut: 3.2, profile: Object.freeze([[0, 11], [44.064, 11], [45.539, 9.525], [130.167, 9.525]].map(Object.freeze)), rings: Object.freeze([[130.167, 9.525, 1], [44.064, 11, 0.5], [0, 11, 0.5]].map(Object.freeze)) }),
  cage: Object.freeze({ part: CAGE_TURN, channel: 'cage', cut: 1.2, profile: Object.freeze([[0, 24.129], [28.892, 24.129]].map(Object.freeze)), rings: Object.freeze([[28.892, 24.129, 1], [28.892, 20.637, 1], [0, 24.129, 0.5]].map(Object.freeze)) }),
});
export function outlineGeometry(name, pose) {
  const { part, profile, rings, channel, cut } = OUTLINES[name], { frame } = part;
  const at = ([s, r]) => ({ centre: frame.point(s), radius: r * MM });
  return { e1: frame.e1, e2: frame.e2, front: vCross(frame.u, LATHE_UP.get(part)), stays: (pose?.channels?.[channel] || 0) > cut, profile: profile.map(at), rings: rings.map(([s, r, whole]) => ({ ...at([s, r]), whole })) };
}
export function sizeGeometry(name) {
  const [part, s, r] = SIZE_MARKS[name];
  return { centre: part.frame.point(s), e1: part.frame.e1, e2: part.frame.e2, radius: r * MM };
}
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
const FITS = 'caseStudySupplements.steering.sections[7].items[3].value';
export const MADE_TEXT = Object.freeze([
  Object.freeze({ label: 'Lower steering shaft, turned', value: 'Turned to 22 mm and 19.05 mm, the rack-end bore diameter to ±0.003 in.' }),
  Object.freeze({ label: 'Lower steering shaft, milled', value: 'Four flats and two 4.05 mm cross holes, machined on the mill.' }),
  Object.freeze({ label: 'Upper bearing cage, turned', value: 'Turned from 3 in rod, with both bearing seats bored to 1.625 in.' }),
  Object.freeze({ label: 'Upper cage, welded in its jig', value: 'Held on two chassis tubes while its two support tubes are welded.' }),
  Object.freeze({ label: 'Splined inserts, TIG-welded', value: 'Welded into both ends of the shaft between the U-joints.' }),
  Object.freeze({ label: 'Rack mounts, TIG-welded', value: 'Cut from 3/16 in plate, then TIG-welded.' }),
]);
// The insert leader's end on the second (last-laid) bead, at the lower end of the shaft between the U-joints: round its
// front on the caption's side
// (from this camera the bead is the first surface hit at every 5 degrees round it, both pages, 320 to 1440 px).
// (stage 2: on the bead's upper front in the second seam's view, toward the caption; was 195 deg, on the far side of
// the old view's shaft)
const INSERT_LEADER_PHI = -38 * DEG;
const WELDED_INSERTS = ['mat_steel_part_12', 'mat_steel_part_7', 'mat_steel_part_10', 'mat_steel_part_11', 'mat_steel_part_8'];
// ---- The opening, the shaft on its own and the finale (wow-20261221) ----
// How the assembly comes apart: along its own axes, one gap at a time. A gap moves every part outboard of it, so two
// neighbours only ever slide along the axis they share (a part taken out by its own whole distance would cross its
// neighbour sideways, as the three shafts are not in line). The middle shaft stays where it is; from the wheel down to
// it the parts go up their shafts, from it down to the rack they go down theirs. The gaps open from the wheel's end to
// the rack's, the order the column comes off the car, and close the other way round.
// (which part leaves its neighbour which way is the CAD's: what is inside what, and the shoulders in the way;
// tools/model-tour/clearance-motion.cjs --beat result checks every pair)
const S = (...list) => list.map((k) => `mat_steel_part_${k}`), P = (...list) => list.map((k) => `mat_printed_part_${k}`);
const AXES = Object.freeze({ upper: Object.freeze([0, 0.97815, 0.20791]), middle: Object.freeze([0, 0.77162, 0.63608]), lower: Object.freeze([0, 0.39073, 0.92050]) });
const JOINTS = Object.freeze({ upper: vNorm(vAdd(AXES.upper, AXES.middle)), lower: vNorm(vAdd(AXES.middle, AXES.lower)) });
// The bearings and the cross screws of the package (assets/studio-motion/steering-assembly-20261223/). Bearing 1 goes with the cage
// it sits in, 2 and 3 with their shafts; the screws and nuts are the lower shaft's until they leave it, across it (CROSS), and the
// rack's from there: they come to the shaft and go from it beside the pinion.
const BEARING = (k) => [`bearing_${k}_outer_ring`, `bearing_${k}_shields`, `bearing_${k}_inner_ring`];
const NUT = (end) => [`lock_nut_${end}`, `lock_nut_${end}_insert`], FASTENERS = ['cross_screw_upper', 'cross_screw_lower', ...NUT('upper'), ...NUT('lower')];
// The column's parts from the wheel to the middle shaft, and from the middle shaft to the rack, as they come apart.
const COLUMN_UP = [P(10), S(1), S(0), S(2), [...S(15), ...BEARING(1)], [...BEARING(2), ...S(13)], S(9), S(6), S(3), S(10)];
const RACK_PARTS = [...S(16, 17, 22, 23, 24, 25, 26, 27, 31, 32, 33, 34), ...P(0, 1)];
const COLLAR = [...S(18, 28, 29, 39, 40), ...P(2)], SENSOR = [...S(36, 37, 38), ...P(3, 4, 5, 6, 7, 8, 9)], CAGE = S(14, 19, 30, 35);
const COLUMN_DOWN = [S(7), S(4), S(5), S(8), COLLAR, SENSOR, CAGE, [...BEARING(3), ...S(11), ...FASTENERS], S(21), S(20), RACK_PARTS];
const outboard = (column, k, inward) => (inward ? column.slice(0, k + 1) : column.slice(k)).flat();
const gapUp = (k, axis, mm) => ({ parts: outboard(COLUMN_UP, k, true), axis, distance: mm * MM });
const gapDown = (k, axis, mm) => ({ parts: outboard(COLUMN_DOWN, k, false), axis: vScale(axis, -1), distance: mm * MM });
const OPENING_APART = Object.freeze([
  gapUp(0, AXES.upper, 34), gapUp(1, AXES.upper, 46), gapUp(2, AXES.upper, 62), gapUp(3, AXES.upper, 14), gapUp(4, AXES.upper, 55),
  gapUp(5, AXES.upper, 22), gapUp(6, AXES.upper, 34), gapUp(7, JOINTS.upper, 34), gapUp(8, AXES.middle, 34), gapUp(9, AXES.middle, 22),
  gapDown(0, AXES.middle, 22), gapDown(1, AXES.middle, 34), gapDown(2, JOINTS.lower, 34), gapDown(3, AXES.lower, 34), gapDown(4, AXES.lower, 24),
  gapDown(5, AXES.lower, 16), gapDown(6, AXES.lower, 18), gapDown(7, AXES.lower, 88), gapDown(8, AXES.lower, 18), gapDown(9, AXES.lower, 40), gapDown(10, AXES.lower, 46),
  { parts: S(24), axis: [1, 0, 0], distance: 34 * MM }, { parts: S(23, 26), axis: [-1, 0, 0], distance: 34 * MM },
  { parts: S(16, 17), axis: [0, 0, -1], distance: 46 * MM },
]);
// (steering-opening-20270116) The opening: the same gaps, wider, and all of them above the rack, which stays where it is: whatever is above a gap
// rises along the shaft the gap is in. It opens nearly at once (`open`) and goes together one part after another from the rack to the wheel (`rise`);
// both stand at the same offsets while it is open, so the one takes over from the other in an instant that does not show.
const RISE_ORDER = [RACK_PARTS, S(20), S(21), [...BEARING(3), ...S(11), ...FASTENERS], CAGE, SENSOR, COLLAR, S(8), S(5), S(4), S(7), S(12), ...[...COLUMN_UP].reverse()];
const RISE_GAPS = [[AXES.lower, 46], [AXES.lower, 40], [AXES.lower, 18], [AXES.lower, 88], [AXES.lower, 18], [AXES.lower, 16], [AXES.lower, 24], [AXES.lower, 34], [JOINTS.lower, 34], [AXES.middle, 34], [AXES.middle, 22],
  [AXES.middle, 22], [AXES.middle, 34], [JOINTS.upper, 34], [AXES.upper, 34], [AXES.upper, 22], [AXES.upper, 55], [AXES.upper, 14], [AXES.upper, 62], [AXES.upper, 46], [AXES.upper, 34]];
const RISE_WIDER = 1.4, OPENING_RISE = Object.freeze(RISE_GAPS.map(([axis, mm], k) => ({ parts: RISE_ORDER.slice(k + 1).flat(), axis, distance: mm * RISE_WIDER * MM })).reverse());
const OPENING_SIDES = Object.freeze(OPENING_APART.slice(-3));
// A view by where the eye stands: round the car from its right side (0: +x; 90: the driver's; -90: the front), how far above
// level, and how far the picture leans clockwise (degrees).
const orbit = (round, above, leans = 0) => {
  const c = Math.cos(above * DEG), dir = [Math.cos(round * DEG) * c, Math.sin(round * DEG) * c, Math.sin(above * DEG)];
  const right = [-Math.sin(round * DEG), Math.cos(round * DEG), 0], up = vCross(dir, right);
  return { dir, up: vAdd(vScale(up, Math.cos(leans * DEG)), vScale(right, -Math.sin(leans * DEG))) };
};
// A view's up that lays the lower shaft on the stage at an angle from level, its loaded end up and to the right.
const lean = (dir, degrees) => { const z = vNorm(dir), l = vNorm(vSub(AXES.lower, vScale(z, AXES.lower[0] * z[0] + AXES.lower[1] * z[1] + AXES.lower[2] * z[2]))), n = vCross(z, l); return vAdd(vScale(l, Math.sin(degrees * DEG)), vScale(n, Math.cos(degrees * DEG))); };
const SHAFT_LEAN = lean([1, -0.25, 0.2], 33), SCREWS_LEVEL = lean(FATIGUE_VIEW.dir, 6);
// The loaded end's rim (the displacement maximum runs round it) on its upper left as the FEA view shows it: `front` degrees
// round toward the eye from the outline, 0.3 mm in from the end (180 less the same degrees: its right side).
const rimPoint = (front) => {
  const { loadedEndCentre: end, axisDirection: axis, outerRadius } = FEA_ANCHORS, z = vNorm([1, -0.25, 0.2]);
  const side = vNorm(vCross(z, axis)), near = vCross(axis, side), sign = Math.sign(near[0] * z[0] + near[1] * z[1] + near[2] * z[2]) || 1;
  return vAdd(vAdd(end, vScale(axis, -0.3 * MM)), vAdd(vScale(side, outerRadius * Math.cos(front * DEG)), vScale(near, sign * outerRadius * Math.sin(front * DEG))));
};
const APART_STAGGER = 0.08;
// The Design beats strip the column down one step at a time, and each part leaves whole along its own shaft: for the bends
// the wheel's end and the rack's end slide off either way (ASIDE) and leave the two joints; for the ripple the wheel's end
// and the lower shaft come back, its cross screws still in it; for the FEA those come out and go off its pinion end, and
// everything above the shaft slides off the other way along it (BARE).
const ABOVE_SHAFT = [...COLUMN_UP.flat(), ...S(12, 7, 4, 5, 8)], ON_SHAFT = [...COLLAR, ...SENSOR, ...CAGE, ...BEARING(3)], RACK_END = [...S(21, 20), ...RACK_PARTS];
const WHEEL_END = [...P(10), ...S(1, 0, 2, 15, 13), ...BEARING(1), ...BEARING(2)];
const ASIDE = Object.freeze({ wheel: { parts: WHEEL_END, axis: AXES.upper, distance: 900 * MM }, rack: { parts: [...S(11), ...FASTENERS, ...ON_SHAFT, ...RACK_END], axis: vScale(AXES.lower, -1), distance: 620 * MM } });
const BARE = Object.freeze([{ parts: ABOVE_SHAFT, axis: AXES.lower, distance: 480 * MM }, { parts: FASTENERS, axis: vScale(AXES.lower, -1), distance: 480 * MM }]);
// Off the stage from there to the rack's own beat.
const OFF_STAGE = [...ON_SHAFT, ...RACK_END];
// The cross screws and their nuts leave the shaft across it, each along its own screw's axis: a nut off first and its screw out
// after it, the upper pair before the lower, and the other way round as they go in (a group's first member out is its last one
// home). Out, they stand beside the shaft, clear of it (a screw is out of the shaft at 31 mm), and that is how they come and go:
// solid, from outside the stage and back, with the rack whose pinion they hold (REBUILD, ARRIVALS, handedOver), or off that end alone (BARE).
const CROSS = Object.freeze({ stagger: 0.12, members: FATIGUE_SCREWS.flatMap(({ axis }, k) => {
  const end = ['upper', 'lower'][k];
  return [{ parts: NUT(end), axis, distance: 30 * MM }, { parts: [`cross_screw_${end}`], axis: vScale(axis, -1), distance: 44 * MM }];
}) });
// The finale: the rack mount just welded stays where it is and the car's steering is built up on it, from the rack to the
// wheel (staging, not a claim about the shop's order): each comes whole, along the axis it seats on (`axis`, the way it comes from; `far`,
// mm: from outside the stage at any width), and slows into its place as the next one sets out (`at`: seconds into the beat).
// The three parts made in this chapter, the lower shaft, the welded shaft and the bearing cage, come on their own (the cage with its
// two bearings in it). The two cross screws and their nuts come beside the pinion, and go in once the lower shaft is home on it (CROSS).
const MOUNT = 'mat_steel_part_16', WITH_RACK = [...RACK_PARTS.filter((name) => name !== MOUNT), ...S(20, 21), ...FASTENERS];
const ARRIVALS = Object.freeze({
  rack: { parts: WITH_RACK, axis: [-0.26, 0.96, 0], far: 1100, at: [0.1, 1.4] },
  seat: { parts: WITH_RACK, axis: [0, 0, 1], far: 110, at: [0.95, 1.75] },
  shaft: { parts: S(11), axis: AXES.lower, far: 640, at: [0.9, 2.15] },
  bearing: { parts: [...CAGE, ...SENSOR, ...COLLAR, ...BEARING(3)], axis: AXES.lower, far: 700, at: [1.4, 2.55] },
  joint: { parts: S(8, 5, 4), axis: AXES.lower, far: 760, at: [1.8, 2.9] },
  welded: { parts: S(7, 12, 10), axis: AXES.middle, far: 900, at: [2.15, 3.25] },
  column: { parts: S(3, 6, 9, 13), axis: AXES.middle, far: 1000, at: [2.5, 3.55] },
  cage: { parts: [...S(15), ...BEARING(1), ...BEARING(2)], axis: AXES.upper, far: 1100, at: [2.8, 3.85] },
  wheel: { parts: [...S(2, 0, 1), ...P(10)], axis: AXES.upper, far: 1100, at: [3.15, 4.25] },
});
// The rack's beat closes the same steering up round the lower shaft, which has been on the stage since the FEA, in three
// whole pieces along the shaft's axis: the rack onto its pinion end, and onto the other end the bearing cage with its bearing, then all
// that is above the shaft, from the lower joint to the wheel. The cross screws come beside the pinion and go in once it is home.
const REBUILD = Object.freeze({
  rack: { parts: [...RACK_END, ...FASTENERS], axis: vScale(AXES.lower, -1), far: 620, at: [0.1, 1.05] },
  bearing: { parts: ON_SHAFT, axis: AXES.lower, far: 700, at: [0.2, 1.25] },
  column: { parts: ABOVE_SHAFT, axis: AXES.lower, far: 1000, at: [0.3, 1.55] },
});
const arriving = (list, prefix, value) => Object.fromEntries(Object.entries(list).map(([name, spec]) => [`${prefix}-${name}`, value(spec)]));
const arrivalGroup = ({ parts, axis, far }) => Object.freeze({ stagger: 0, members: [{ parts, axis, distance: far * MM }] });
const arrivalKeys = ({ at }) => [[0, 0], [0, 1], [at[0], 1], [at[1], 0]];
// The finely tessellated parts (project-model-tour-steering-parts-20261221.js) are drawn in the opening, the Design
// beats and the finale, coming in and going as the camera and the parts move; the Fabrication beats keep the published
// meshes their cuts and beads were made on, and the rack mounts keep theirs throughout. [from, to], seconds into a beat.
const FINE_IN = 0.8;
function fineAt(t, timeline) {
  const of = (id) => timeline.beats.find((beat) => beat.id === id)?.start ?? Infinity;
  for (const [from, to] of [[of('result') + 0.12, of(FIRST_MADE) - 0.15], [of(FINALE) + 0.3, of(FINALE) + 9.35]]) {
    if (t <= from || t >= to) continue;
    const u = Math.min(1, (t - from) / FINE_IN, (to - t) / FINE_IN);
    return Math.round(8 * u * u * (3 - 2 * u)) / 8;
  }
  return null;
}
const FINE = Object.freeze({ url: 'assets/model-tour/steering-machines-20261221/steering-parts.glb.gz', module: './project-model-tour-steering-parts-20261221.js', at: fineAt,
  names: Object.freeze([...S(11, 12, 13, 14, 15, 7, 8, 9, 10, 3, 4, 5, 6, 27, 25, 26, 22, 28, 29, 30, 35, 31, 32, 33, 34, 36, 37, 38, 39, 40, 18, 19), ...P(10)]) });
const FINALE = 'validation', FIRST_MADE = 'made-lathe-shaft';
// ---- The Mk.7 steering (steering-mk7-20270110; the owner: the free-play beat's Mk.7 readings, and the sheared screws, on the Mk.7 model) ----
// Two loaded files made from the Mk.7 car's own CAD (assets/model-tour/steering-mk7-20270110/provenance.json; tools/model-tour/README.md, "The two
// goals"). The whole steering stands with its wheel's face where Mk.8's is. Its wheel and shafts turn by one angle, each about its own axis
// (points and directions in the file's frame: mm, the tour's axes, from the wheel's face), and all else stands still.
const MK7_AXES = Object.freeze({ upper: Object.freeze({ point: [0, 0, 0], u: vNorm([0, 0.8882, 0.4595]) }), middle: Object.freeze({ point: [0, -181.359, -113.011], u: vNorm([0, 0.6108, 0.7918]) }), lower: Object.freeze({ point: [0, -261.132, -283.592], u: vNorm([0, 0.21891, 0.97575]) }) });
const MK7_AT = Object.freeze([0.020633, 1.281242, 2.273585]); // (Mk.8's DIAL_AT)
const mk7Turned = (axis) => (c, pose) => {
  const { point, u } = MK7_AXES[axis] || MK7_AXES.upper, a = MK7_AXES[axis] ? (pose?.wheel || 0) / 2 : 0, q = [...u.map((v) => v * Math.sin(a)), Math.cos(a)], at = vAdd(MK7_AT, vScale(point, MM));
  return { visible: (c.mk7 || 0) > 0, opacity: c.mk7 || 0, position: vSub(at, rotateByQuaternion(at, q)), quaternion: q };
};
// The joint stands in the Mk.8 lower shaft's own frame, end on end and its two screws' heads to the same two sides, so one camera serves both. Its
// screws are cut where they pass from the shaft into the pinion's shank, and the two parts slip by SLIP degrees round their axis, half each way.
const MK7_SLIP = 16;
const MK7_HEADS = (() => { const { u } = MADE_FRAMES.shaft, x = vScale(FATIGUE_SCREWS[1].axis, -1), low = vNorm(vAdd(x, vScale(u, -vDot(x, u)))); return Object.freeze([low, vCross(u, low)]); })();
export const MK7_JOINT = Object.freeze({ slip: MK7_SLIP, bore: 7.95, holes: Object.freeze([Object.freeze({ s: 13.716, head: MK7_HEADS[0] }), Object.freeze({ s: 19.812, head: MK7_HEADS[1] })]) });
const mk7Slipped = (way, seen) => (c) => {
  const { o, u } = MADE_FRAMES.shaft, a = way * MK7_SLIP / 4 * DEG * (c.mk7Slip || 0), q = [...u.map((v) => v * Math.sin(a)), Math.cos(a)], at = o;
  return { visible: (c.mk7Joint || 0) > 0, opacity: (c.mk7Joint || 0) * (seen ? 1 - (1 - seen) * (c.mk7Clear || 0) : 1), position: vSub(at, rotateByQuaternion(at, q)), quaternion: q };
};
const mk7Part = (file, node, place, more = {}) => Object.freeze({ name: `${file === 'mk7' ? 'mk7' : 'mk7-joint'}-${node}`, file, node, place, ...more });
export const MK7_KIT = Object.freeze({
  files: Object.freeze({ mk7: Object.freeze({ file: '../steering-mk7-20270110/steering-mk7.glb.gz', scale: MM, origin: MK7_AT }),
    mk7Joint: Object.freeze({ file: '../steering-mk7-20270110/lower-joint-mk7.glb.gz', scale: MM, origin: MADE_FRAMES.shaft.o, turn: quatFromBasis(MK7_HEADS[0], MK7_HEADS[1], MADE_FRAMES.shaft.u) }) }),
  parts: Object.freeze([...[['fixed', ''], ['wheel', 'upper'], ['upper', 'upper'], ['middle', 'middle'], ['lower', 'lower']].map(([node, axis]) => mk7Part('mk7', node, mk7Turned(axis), { dissolve: true })),
    mk7Part('mk7Joint', 'pinion', mk7Slipped(-1), { dissolve: true }), mk7Part('mk7Joint', 'screws', mk7Slipped(1), { dissolve: true }), mk7Part('mk7Joint', 'shaft', mk7Slipped(1, 0.3))]),
});
// The Mk.8 steering, every part, which leaves the stage to it once it is there.
const MK8_PARTS = Object.freeze([...new Set([...COLUMN_UP, ...COLUMN_DOWN].flat().concat(S(12)))]);
// The tour's loaded models (steering-wow-20261221): one set of finishes, each kit its own files and parts, all in one folder but the close mill (steering-process-20261222).
const TOUR_ASSETS = Object.freeze({ base: './assets/model-tour/steering-machines-20261221/', wait: 4000, finish: shopFinish,
  // (the files each picture shows together: the lathe's, the mill's, the welding's)
  // (steering-mk7-20270110: the Mk.7 steering and its lower joint first: the tour meets them first)
  sets: Object.freeze([Object.freeze(['mk7']), Object.freeze(['mk7Joint']), Object.freeze(['chuck', 'lathe', 'tools']), Object.freeze(['mill', 'millWide']), Object.freeze(['jig', 'weld'])]),
  files: Object.freeze({ ...MK7_KIT.files, ...MACHINING_BASE, ...JIG_KIT.files, ...WELD_KIT.files }),
  parts: Object.freeze([...MK7_KIT.parts, ...MACHINING_PARTS(), ...JIG_KIT.parts, ...WELD_KIT.parts]) });
// ---- The two goals (steering-goals-20261227) ----
// Free play, in the owner's numbers: Mk.7 had 5 degrees when new and 10 after approximately 40 km; the goal for Mk.8 was within 2; about 1 is
// measured. They did not say whether that is the whole range or each way: it is drawn as the whole range. The two Mk.7 readings are on the
// Mk.7 model (MK7_KIT; until its file is in, and if it fails, the Mk.8 model stands in for it as before: `needs` and `without`), the goal and the
// measured value on Mk.8. Where in the column the play sits was not said either: the wheel and its shafts turn and the rack stands still
// (the difference is inside the rack's housing, out of sight). The angles are drawn at their true size.
export const FREE_PLAY = Object.freeze({ new: 5, driven: 10, goal: 2, measured: 1 });
const free = (value, key) => ({ text: value, source: `freeplay:${key}` });
// The dial, in the plane of the wheel's face toward the driver, round the upper shaft's axis: a mark each degree, longer ones at 0 and 5.
const DIAL_UP = Object.freeze([0, -0.20791, 0.97815]), DIAL_AT = Object.freeze([0.020633, 1.281242, 2.273585]);
export const DIAL = Object.freeze({ centre: DIAL_AT, axis: AXES.upper, up: DIAL_UP, arc: 0.93, reach: 6 });
// (Mk.7's, round its own upper shaft)
export const DIAL_MK7 = Object.freeze({ centre: DIAL_AT, axis: MK7_AXES.upper.u, up: vCross([1, 0, 0], MK7_AXES.upper.u), arc: 0.9, reach: 6 });
const dialPoint = (radius, degrees = 0, dial = DIAL) => { const a = degrees * DEG, side = vCross(dial.axis, dial.up); return vAdd(dial.centre, vAdd(vScale(dial.up, radius * Math.cos(a)), vScale(side, radius * Math.sin(a)))); };
const dialComb = (dial) => Object.freeze(Array.from({ length: 2 * dial.reach + 1 }, (unused, k) => k - dial.reach).flatMap((d) => [dialPoint(dial.arc, d, dial), dialPoint(dial.arc - (d % 5 ? 0.03 : 0.06), d, dial), dialPoint(dial.arc, d, dial)]));
const DIAL_COMB = dialComb(DIAL), DIAL_COMB_MK7 = dialComb(DIAL_MK7);
// The Mk.7 steering's corners, as its CAD has them, and room over it for its dial and label.
const MK7_BOX = Object.freeze([...[-129, 129].flatMap((x) => [[x, 40, -48], [x, -12, 66], [x, -34, 66]]), ...[-232, 225].flatMap((x) => [[x, -305, -300], [x, -290, -345]]), ...[-173, 173].flatMap((x) => [[x, -325, -367], [x, -297, -381]]), ...[-13, 13].flatMap((x) => [[x, -124, -410], [x, -150, -410]])]
  .map((p) => vAdd(DIAL_AT, vScale(p, MM))).concat([dialPoint(1.12, 0, DIAL_MK7)]));
// (steering-opening-20270116) A point of the dial, `degrees` round and `out` past its arc: of the car in the picture and, as one gives way to the
// other, between the two. Mk.7's range has its arc PLAY_WAS past the dial's, and the
// free play the pose has PLAY_NOW past it: beyond the wheel's corners, however far it turns.
const PLAY_WAS = 0.2, PLAY_NOW = 0.07, playOf = (pose) => pose?.channels?.play || 0.001;
function dialEdge(pose, degrees, out) {
  const k = pose?.assets?.has('mk7') ? pose.channels.mk7 || 0 : 0, [a, b] = [DIAL, DIAL_MK7].map((dial) => dialPoint(dial.arc + out, degrees, dial));
  return a.map((v, c) => v + (b[c] - v) * k);
}
// (over the outer tip of the rack's end toward the eye in the opening's last view, at rest: how far the rack has gone is drawn from there, at its true size)
const RACK_MARK = Object.freeze([1.4, -1.139, 0.46]), RACK_HOME = Object.freeze([[1.4, -1.139, 0.36], [1.4, -1.139, 0.56]]);
const playRange = (total, label, draw, out, more = {}, dial = DIAL) => ({ kind: 'mark', type: 'wedge', at: dial.centre, from: dialPoint(dial.arc + 0.045, 0, dial), axis: dial.axis, degrees: [-total / 2, total / 2], label, side: 'above', draw, out, ...more });
// The lower shaft's joint with the pinion, whose shank is inside it: the two cross screws are cut where they pass from the one
// into the other, at the bore (radius 7.94 mm). (steering-mk7-20270110: on the Mk.7 joint they part there, plain cuts, and the two parts slip a little;
// how the broken screws looked, and their size, was not said. Until its file is in, the Mk.8 joint stands in for it and nothing parts.) The four flats are the CAD's own (FLAT; the published and the fine mesh have them).
const JOINT = MADE_FRAMES.shaft, BORE = 7.937;
const joint = (value, key) => ({ text: value, source: `joint:${key}` });
// (marked where the two heads' ends of the screws cross it: a line along the shaft, tangent to the bore)
const SHEAR_PLANES = Object.freeze(FATIGUE_SCREWS.map(({ centre, axis }) => { const at = vAdd(centre, vScale(axis, -BORE * MM)); return { points: [vAdd(at, vScale(JOINT.u, 6 * MM)), vAdd(at, vScale(JOINT.u, -6 * MM))] }; }));
const SHEAR_PLANES_MK7 = Object.freeze(MK7_JOINT.holes.map(({ s, head }) => { const at = vAdd(JOINT.point(s), vScale(head, MK7_JOINT.bore * MM)); return { points: [vAdd(at, vScale(JOINT.u, 6 * MM)), vAdd(at, vScale(JOINT.u, -6 * MM))] }; }));
const seenFrom = (screw, along) => { const [a, b] = FATIGUE_SCREWS.map(({ axis }) => vScale(axis, -1)); return vNorm(vAdd(vAdd(vScale(a, Math.cos(screw * DEG)), vScale(b, Math.sin(screw * DEG))), vScale(JOINT.u, Math.tan(along * DEG)))); };
const SHEAR_VIEW = seenFrom(45, 24), FLAT_VIEW = seenFrom(24, 16);
// A torque's arrow round the shaft: over the side toward the eye, its head there (way: 1 or -1).
const roundJoint = (s, radius, way) => { const eye = Math.atan2(vDot(SHEAR_VIEW, JOINT.e2), vDot(SHEAR_VIEW, JOINT.e1)); return arcPoints(JOINT.point(s), JOINT.point(s, radius, eye - way * 150 * DEG), JOINT.u, way * 200, 60); };
// Which car's joint it is: its name over the joint, `up` mm above the shaft's axis (a line too short to be seen, which the name stands on).
const jointName = (view, s, up) => { const at = vAdd(JOINT.point(s), vScale(vNorm(lean(view, 6)), up * MM)), beside = vAdd(JOINT.point(s), vScale(vNorm(vCross(FATIGUE_VIEW.up, view)), up * MM));
  const dot = (p) => ({ points: [p, vAdd(p, vScale(JOINT.u, 0.01 * MM))] }); return { kind: 'mark', type: 'path', ...dot(at), weight: 0.01, casing: 0, side: 'above', phone: { ...dot(beside), side: 'right' } }; };
const boxAlong = (from, to, radius) => [from, to].flatMap((s) => [0, 90, 180, 270].map((a) => JOINT.point(s, radius, a * DEG)));
// The flat the upper screw's head sits on: its outline, a little off its face, from its lower long edge, near the shaft's end, round to there.
const FLAT_LOW = 1;
const FLAT_EDGE = (() => {
  const { axis } = FATIGUE_SCREWS[0], n = vScale(axis, -1), side = vNorm(vCross(JOINT.u, n)), half = Math.sqrt(FLAT.radius ** 2 - FLAT.distance ** 2);
  const at = (s, w) => vAdd(JOINT.point(s), vScale(vAdd(vScale(n, FLAT.distance + 0.03), vScale(side, w * half)), MM));
  return [at(4.5, FLAT_LOW), at(FLAT.length, FLAT_LOW), at(FLAT.length, -FLAT_LOW), at(0.4, -FLAT_LOW), at(0.4, FLAT_LOW), at(4.5, FLAT_LOW)];
})();
// (clear-order-20261228) The three fixes: a ring round each bearing cage, over its bearing's middle; the mouth of the bore at the shaft's pinion end, seen from
// there; and what is not on the stage yet as the Mk.8 column comes out of the white (the rack, whose pinion comes to the bore at the beat's end).
const ringAt = (frame, s, radius) => arcPoints(frame.point(s), frame.point(s, radius, 0), frame.u, 360, 72);
const CAGE_RINGS = Object.freeze([ringAt(MADE_FRAMES.cage, 14.5, 26), ringAt(MADE_FRAMES.shaft, 58.1, 26)]), BORE_RING = Object.freeze(ringAt(MADE_FRAMES.shaft, -0.15, 8.6));
const BORE_VIEW = seenFrom(45, -52), NOT_YET = [...RACK_END, ...FASTENERS];

// (steering-opening-20270116) The opening's own points: the pinion's middle, the lower shaft's and the welded shaft's; the wheel's line on the dial; a fan's name.
const OPEN_AT = Object.freeze({ pinion: MADE_FRAMES.shaft.point(-30), low: MADE_FRAMES.shaft.point(30), shaft: MADE_FRAMES.shaft.point(60), middle: MADE_FRAMES.middle.point(0) });
const WHOLE = MK8_PARTS.filter((name) => !/^(bearing|cross|lock)_/.test(name)), OVER_DIAL = [dialPoint(1.36)], RIM = [dialPoint(1.21, -17), dialPoint(1.21, 17), dialPoint(0.35)], RIM_PHONE = [dialPoint(1.21, -13), dialPoint(1.21, 13), dialPoint(0.35)];
const NEEDLE = [dialPoint(0.4), dialPoint(DIAL.arc + 0.045)], NEEDLE_MK7 = [[0, 0.40, 0], [0, 0.945, 0]].map(([, r]) => vScale(DIAL_MK7.up, r / MM));

export const STEERING_TOUR = Object.freeze({
  assets: TOUR_ASSETS,
  key: 'steering',
  // The section's data-tour value, the subject named in the instructions, and the pieces the shared
  // renderer reads from this module (the rig, the drafting geometry, the FEA field and the ripple plots).
  id: 'steering-20261203',
  subject: 'steering',
  rig: STEERING_RIG,
  explode: Object.freeze({ apart: Object.freeze({ stagger: APART_STAGGER, members: OPENING_APART }), bare: Object.freeze({ stagger: 0, members: BARE }), cross: CROSS,
    open: Object.freeze({ stagger: 0.06, members: OPENING_RISE }), rise: Object.freeze({ stagger: 0.3, members: OPENING_RISE }), sides: Object.freeze({ stagger: 0.2, members: OPENING_SIDES }),
    'aside-wheel': Object.freeze({ stagger: 0, members: [ASIDE.wheel] }), 'aside-rack': Object.freeze({ stagger: 0, members: [ASIDE.rack] }),
    // (steering-goals-20261227: the pinion on its own, into the lower shaft and out of it along the shaft)
    // (out again only a little way, going into the white as it leaves: farther, it would pass behind the words)
    pinion: Object.freeze({ stagger: 0, members: [{ parts: S(20), axis: vScale(AXES.lower, -1), distance: 260 * MM }] }),
    'pinion-off': Object.freeze({ stagger: 0, members: [{ parts: S(20), axis: vScale(AXES.lower, -1), distance: 20 * MM }] }),
    ...arriving(REBUILD, 'back', arrivalGroup), ...arriving(ARRIVALS, 'on', arrivalGroup) }),
  geometry: Object.freeze({ bends: bendGeometry, rack: rackGeometry, fea: feaGeometry, size: sizeGeometry, outline: outlineGeometry }),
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
  screwField: Object.freeze({ url: FATIGUE_FIELD_URL, part: FEA_RESULT.part, fields: ['vonMises'], axial: FATIGUE_SWEEP, lift: 0,
    // wow-20261221: drawn after the see-through shaft, so its colours are the legend's and not seen through grey.
    over: true }),
  toolkit,
  plots: Object.freeze({ ripple: Object.freeze({ RIPPLE, speedRatio, speedRatioAt, parula, thetas: RIPPLE_THETA_DEG, traceAt: rippleTraceAt }) }),
  fine: FINE, legendPicture: true,
  // (the lower shaft, from the moment the rest has left it to their return)
  unshadowed: { parts: [FEA_RESULT.part], at: (t, timeline) => { const of = (id) => timeline.beats.find((beat) => beat.id === id).start; return t > of('fatigue') + 1.56 && t < of('bends') + 0.1; } },
  // The lower shaft turns see-through in the fatigue beat, looked at from there.
  seeThrough: [{ part: FEA_RESULT.part, from: FATIGUE_VIEW.dir }],
  // wow-20261221: the highlight that travels along the steel once a beat (light.sheen): one strip reaching from behind the
  // eye over the top, so each length of the bent column takes it in turn as the strips roll, and a broad low one above.
  // (steady: the wheel's black plate keeps one dark grey under the strips, whichever way it faces; the other black printed
  // parts share its material and follow)
  light: { steady: { parts: P(10), reflect: 0.45, lift: 0.012 }, sheen: { surround: { low: 0.24, high: 0.52 }, strips: [
    { at: [0, 0.75, 0.66], long: [0, 0.66, -0.75], size: [12, 60], level: 7.5 }, { at: [-0.2, 0.95, 0.1], long: [1, 0, 0], size: [16, 75], level: 3.2 }] } },
  title: 'Mk.8 steering system',
  // Where the model sits in its 3:2 cover (measured on assets/editorial/white-20261011/
  // steering-wide-1800.webp, pixels darker than 245): case-study.js scales the cover and the
  // arrival drawing by the same transform the live camera reproduces, so the hand-off is exact.
  footprint: Object.freeze({ x0: 0.300, x1: 0.699, y0: 0.160, y1: 0.839 }),
  // (2026-12-15, T7: leader.phone, where a beat has it, routes the narrow-stage leader round the model; chosen per
  // beat as the route with the least of its length over the model at 320, 390 and 768x1024, build/_tools/routes.cjs)
  // (reading-pace-20261227, the owner: it played slightly too fast to read the words) Each beat below is written at the pace it had; `pace` is how it is
  // played, slow enough that its words stand in full for 1 s and a third of a second a word (project-model-tour-pace-20270111.js). In all: Design 87.84 s, was
  // 60.7. A long stretch falls where only the view and the light move (result) or where a finished picture is there to be read (stress, fatigue).
  beats: Object.freeze(paceBeats([
    {
      id: 'result', eyebrow: 'Result',
      title: text('Cut steering free play from 5° to about 1°', 'caseStudyData.steering.deck'),
      line: text('Mk.7 had 5° when new.', 'caseStudyData.steering.engineering.checks[0][2]'),
      evidence: text('Measured', 'caseStudyData.steering.engineering.checks[0][3]'),
      leader: null,
      // steering-opening-20270116 (the owner: the first step was very boring; agent decisions). From frame 0, the cover, the column springs apart along its
      // own bent line as the view dives to the rack; it goes together part by part from there up, the view riding with it and drawing back; whole,
      // it turns while the view goes round it to the driver's seat, and the rack runs. Then what the words say: the Mk.7 steering in its place rocks
      // through its 5 degrees and its rack stands still; back on Mk.8, close, the range closes to 1; and past that the rack goes with the wheel.
      // The angles are at their true size. The 5-degree range stays on to the end, for the next step grows it to 10.
      duration: 13, travel: [0.05, 0.7], caption: [4.15, 12.98], hold: 12.66,
      camera: { early: true, ...orbit(60, 24), fit: WHOLE, points: OVER_DIAL, margin: 1.06, lens: 14,
        path: [
          { t: 0.3, full: true, ...orbit(-57.5, 24.7, 6), points: [], margin: 1.02, at: [0], lens: 6, phone: orbit(-57.5, 24.7) },
          { t: 1.4, full: true, ...orbit(-58, 20, 50), aim: OPEN_AT.low, span: [900 * MM, 350 * MM], lens: 26, phone: { ...orbit(-66, 16), aim: OPEN_AT.pinion, span: [420 * MM, 240 * MM] } },
          { t: 2.4, full: true, ...orbit(-54, 19, 52), aim: OPEN_AT.shaft, span: [1000 * MM, 420 * MM], lens: 26, phone: { ...orbit(-60, 12), aim: OPEN_AT.shaft, span: [480 * MM, 300 * MM] } },
          { t: 3.2, full: true, ...orbit(-51, 17, 34), aim: OPEN_AT.middle, span: [1050 * MM, 570 * MM], lens: 24, phone: { ...orbit(-54, 11), aim: OPEN_AT.middle, span: [680 * MM, 460 * MM] } },
          { t: 4.2, ...orbit(-50, 14), points: [], margin: 1.28, lens: 20, phone: { ...orbit(-50, 14), points: [], margin: 1.16 } },
          { t: 5.1, ...orbit(-36, 16), points: [], margin: 1.28, lens: 20, phone: { ...orbit(-36, 16), points: [], margin: 1.2 } },
          { t: 6.05, ...orbit(14, 19), points: [], margin: 1.2, lens: 18, phoneMargin: 1.3 },
          { t: 6.95, hold: 0.65, fit: [], points: MK7_BOX.concat(OVER_DIAL), margin: 1.04 },
          { t: 8.5, hold: 2.25, ...orbit(86, 20), fit: [], points: RIM, margin: 1.02, phone: { ...orbit(86, 20), points: RIM_PHONE, margin: 1.02 } },
          { t: 11.8 },
        ] },
      light: { softbox: [[0.35, 0], [1.5, 1]], sheen: [[0.3, 1]], roll: [[0.3, 62], [1.3, 62], [4.2, 0], [6.9, 62], [13, -62]], key: [[0.35, 1], [1.5, 0.5]], fill: [[0.35, 1], [1.5, 0.65]], sky: [[0.35, 1], [1.5, 0.65]] },
      explode: { open: [[0, 0], [0.05, 0], [1.15, 1], [1.15, 0]], rise: [[0, 0], [1.15, 0], [1.15, 1], [3.8, 0]], sides: [[0.05, 0], [1.0, 1], [1.1, 1], [2.0, 0]], cross: [[0.05, 0], [0.6, 1], [1.85, 1], [2.8, 0]] },
      clear: [{ parts: MK8_PARTS, once: 'mk7', dissolve: true, out: [6.7, 7.02], in: [9.28, 9.6] }],
      channels: { mk7: [[6.76, 0], [7.08, 1], [9.3, 1], [9.62, 0]], play: [[6.9, 0], [7.1, 2.5], [9.4, 2.5], [10.0, 0.5], [12.7, 0.5], [12.95, 0]] },
      pose: [[3.85, 0], [4.55, -60], [5.6, 60], [6.6, 0], [7.15, 0], [7.4, -2.5], [7.9, 2.5], [8.35, -2.5], [8.8, 2.5], [9.2, 0], [10.0, 0], [10.15, -0.5], [10.4, 0.5], [10.65, -0.5], [10.9, 0.5], [11.9, 60], [11.98, 60], [12.64, 0]], lines: [],
      overlays: [
        { kind: 'mark', type: 'path', needs: 'mk7', points: DIAL_COMB_MK7, tone: 'ink', weight: 1, casing: 0, draw: [6.95, 7.25], out: [9.2, 9.4] },
        { kind: 'mark', type: 'path', needs: 'mk7', points: NEEDLE_MK7, on: 'mk7-wheel', tone: 'blue', weight: 1.6, casing: 0, draw: [7.0, 7.25], out: [9.2, 9.4] },
        { kind: 'mark', type: 'path', needs: 'mk7', points: DIAL_COMB, tone: 'ink', weight: 1, casing: 0, draw: [9.42, 9.62], out: [12.78, 12.98] },
        { kind: 'mark', type: 'path', needs: 'mk7', points: NEEDLE, on: 'mat_printed_part_10', tone: 'blue', weight: 1.6, casing: 0, draw: [9.42, 9.62], out: [12.78, 12.98] },
        { kind: 'mark', type: 'path', without: 'mk7', points: DIAL_COMB, tone: 'ink', weight: 1, casing: 0, draw: [6.95, 7.25], out: [12.78, 12.98] },
        { kind: 'mark', type: 'path', without: 'mk7', points: NEEDLE, on: 'mat_printed_part_10', tone: 'blue', weight: 1.6, casing: 0, draw: [7.0, 7.25], out: [12.78, 12.98] },
        { kind: 'mark', type: 'wedge', at: DIAL_AT, from: 'wasFrom', to: 'wasTo', label: free('Mk.7, 5°', 'was'), side: 'above', draw: [7.1, 7.35], out: [12.78, 12.98] },
        { kind: 'mark', type: 'wedge', at: DIAL_AT, from: 'playFrom', to: 'playTo', tone: 'blue', by: { channel: 'play', from: 0, to: 0.4 }, draw: [9.15, 9.4], out: [12.78, 12.98] },
        { kind: 'mark', type: 'path', points: [dialPoint(DIAL.arc + PLAY_NOW), dialPoint(DIAL.arc + PLAY_NOW + 1e-4)], weight: 0.01, casing: 0, label: free('Mk.8, about 1°', 'now'), side: 'right', draw: [9.9, 10.15], out: [12.78, 12.98] },
        { kind: 'mark', type: 'arrow', from: 'rackFrom', to: 'rackTo', tone: 'blue', weight: 2, draw: [11.0, 11.1], out: [12.05, 12.25] },
        { kind: 'mark', type: 'path', points: RACK_HOME, tone: 'ink', weight: 1, casing: 0, draw: [10.95, 11.15], out: [12.05, 12.25] },
      ],
    },
    {
      // clear-order-20261228: the first of the three goals, on the Mk.7 steering alone, which stays on for the next beat. From the driver's seat its
      // wheel rocks through the two ranges it had, at their true size, while the rack below it stands still; then the view closes in on the wheel's
      // top, the wheel stands still, and the goal is drawn inside the range it had grown to. (What Mk.8 measures is the finale's.)
      id: 'freeplay', eyebrow: 'Goal',
      title: text('The main goal: steering free play within 2°', 'caseStudyData.steering.engineering.goal'),
      phoneTitle: text('Steering free play within 2°', 'caseStudyData.steering.engineering.goal'),
      line: text('Mk.7 had 5° when new and 10° after approximately 40 km.', 'caseStudyData.steering.chapters[0].paragraphs[0]'),
      leader: null,
      // (each of the three values stands for 2 s or more, its label whole)
      duration: 9.1, travel: [0, 1.1], caption: [0.5, 9.0], hold: 8.2,
      camera: { glide: true, ...orbit(82, 18), fit: [], points: [dialPoint(1.1, -21, DIAL_MK7), dialPoint(1.1, 21, DIAL_MK7), dialPoint(0.33, 0, DIAL_MK7)], margin: 1.02, lens: 14,
        path: [
          { t: 1.1, hold: 3.9, ...orbit(58, 20), points: MK7_BOX, margin: 1.03 },
          { t: 6.1 },
        ] },
      light: { softbox: [[0, 1]], sheen: [[0, 1], [1, 0.6]], roll: [[0, -62], [9.1, 62]] },
      clear: [{ parts: MK8_PARTS, once: 'mk7', dissolve: true, out: [0.02, 0.36] }],
      channels: { play: [[0, 0], [1.1, 5], [5.0, 5], [5.1, 0]], mk7: [[0.08, 0], [0.42, 1], [9.1, 1]] },
      pose: [[1.12, 0], [1.6, 2.5], [2.2, -2.5], [2.9, -2.5], [3.45, 5], [4.1, -5], [4.65, 5], [5.0, 0]],
      lines: [],
      overlays: [
        // (Mk.7's own dial, on its model; Mk.8's in its place without the file)
        { kind: 'mark', type: 'path', needs: 'mk7', points: DIAL_COMB_MK7, tone: 'ink', weight: 1, casing: 0, draw: [0.4, 0.75], out: [8.75, 9.0] },
        { kind: 'mark', type: 'path', needs: 'mk7', points: [[0, 0.40, 0], [0, 0.945, 0]].map(([, r]) => vScale(DIAL_MK7.up, r / MM)), on: 'mk7-wheel', tone: 'blue', weight: 1.6, casing: 0, draw: [0.45, 0.75], out: [8.75, 9.0] },
        playRange(FREE_PLAY.new, free('Mk.7 new, 5°', 'new'), [0.55, 0.9], [3.2, 3.4], { needs: 'mk7' }, DIAL_MK7),
        playRange(FREE_PLAY.driven, free('Mk.7 after approximately 40 km, 10°', 'driven'), [3.45, 3.8], [8.75, 9.0], { needs: 'mk7' }, DIAL_MK7),
        playRange(FREE_PLAY.goal, free('Goal, 2°', 'goal'), [6.15, 6.5], [8.75, 9.0], { needs: 'mk7', from: dialPoint(0.72, 0, DIAL_MK7), side: 'right' }, DIAL_MK7),
        { kind: 'mark', type: 'path', without: 'mk7', points: DIAL_COMB, tone: 'ink', weight: 1, casing: 0, draw: [0.7, 1.1], out: [8.75, 9.0] },
        { kind: 'mark', type: 'path', without: 'mk7', points: [dialPoint(0.4), dialPoint(DIAL.arc + 0.045)], on: 'mat_printed_part_10', tone: 'blue', weight: 1.6, casing: 0, draw: [0.8, 1.1], out: [8.75, 9.0] },
        playRange(FREE_PLAY.new, free('Mk.7 new, 5°', 'new'), [0.55, 0.9], [3.2, 3.4], { without: 'mk7' }),
        playRange(FREE_PLAY.driven, free('Mk.7 after approximately 40 km, 10°', 'driven'), [3.45, 3.8], [8.75, 9.0], { without: 'mk7' }),
        playRange(FREE_PLAY.goal, free('Goal, 2°', 'goal'), [6.15, 6.5], [8.75, 9.0], { without: 'mk7', from: dialPoint(0.72), side: 'right' }),
      ],
    },
    {
      // steering-goals-20261227: the second goal, the two cross screws; clear-order-20261228: its Mk.7 half alone. The torque in the shaft and
      // against it in the pinion loads the screws across where they pass from the one into the other; there they part, and the two parts slip a little.
      // Without the file the Mk.8 joint stands in for it, pinion and all, and nothing parts (the entries with no `once`, and `without`).
      id: 'shear', eyebrow: 'Sheared screws',
      title: text('The two screws in its lower shaft also sheared.', 'caseStudyData.steering.chapters[0].paragraphs[0]'),
      line: text('Second goal: lower-shaft screws that do not shear.', 'caseStudyData.steering.engineering.goal'),
      leader: null,
      duration: 7.7, travel: [0, 1.0], caption: [0.25, 7.66], hold: 5.2,
      camera: { glide: true, dir: SHEAR_VIEW, up: lean(SHEAR_VIEW, 6), fit: [], points: boxAlong(-36, 40, 16), margin: 1.02, phone: { up: FATIGUE_VIEW.up, margin: 1.04 } },
      light: { softbox: [[0, 1], [0.9, 0]], sheen: [[0, 0.6]], key: [[0, 0.5], [0.9, 1]], fill: [[0, 0.65], [0.9, 1]], sky: [[0, 0.65], [0.9, 1]] },
      pose: [], lines: [],
      clear: [{ parts: MK8_PARTS.filter((name) => name !== FEA_RESULT.part && name !== S(20)[0]), once: 'mk7', dissolve: true, out: [-1, 0] }, { parts: [FEA_RESULT.part, ...S(20)], once: 'mk7Joint', out: [-1, 0] },
        { except: [FEA_RESULT.part, ...S(20)], out: [0, 0.4] }, { parts: [FEA_RESULT.part], out: [0.3, 0.95], floor: 0.3, in: [7.2, 7.65] }],
      channels: { mk7: [[0, 1], [0.4, 0]], fatigue: [[0.85, 0], [1.65, 1], [6.8, 1], [7.6, 0]],
        mk7Joint: [[0.4, 0], [0.9, 1], [7.7, 1]], mk7Clear: [[0.9, 0], [1.45, 1], [7.7, 1]], mk7Slip: [[3.1, 0], [3.65, 1], [7.7, 1]], mk7Stage: [[0, 1], [7.7, 1]] },
      overlays: [
        { kind: 'mark', type: 'path', points: roundJoint(33, 16, 1), heads: 'end', hide: true, draw: [1.5, 1.95], out: [7.2, 7.45] },
        { kind: 'mark', type: 'path', points: roundJoint(-21, 21, -1), heads: 'end', hide: true, draw: [1.5, 1.95], out: [7.2, 7.45] },
        { kind: 'mark', type: 'path', needs: 'mk7Joint', items: SHEAR_PLANES_MK7, tone: 'blue', weight: 1.8, casing: 1, label: joint('Shear plane', 'shearPlane'), labelOn: 1, side: 'left', phone: { labelOn: 0, side: 'right' }, draw: [1.6, 1.9], out: [3.15, 3.4] },
        { kind: 'mark', type: 'path', without: 'mk7Joint', items: SHEAR_PLANES, tone: 'blue', weight: 1.8, casing: 1, label: joint('Shear plane', 'shearPlane'), labelOn: 1, side: 'left', phone: { labelOn: 0, side: 'right' }, draw: [1.95, 2.35], out: [7.2, 7.45] },
        { ...jointName(SHEAR_VIEW, 1, 15), needs: 'mk7Joint', label: joint('Mk.7', 'mk7'), draw: [1.05, 1.35], out: [7.2, 7.45] },
      ],
    },
    {
      // clear-order-20261228, the owner's answer to what took the free play out: the screws seat on flats, there are two bearing cages, and the lower
      // shaft's bore for the rack was held to +-0.003 in. The three one after the other on the Mk.8 column without its rack: the two screws go in and
      // seat, the flat under the upper one's head outlined; the view draws back to the column, each cage ringed; and round to the shaft's end, its
      // screws out again, for the bore the pinion goes into, which it then does. What each of the three gave, what Mk.7 had and how the bore was
      // measured are not known: nothing here says so. The bore is the lengthwise one at the shaft's end, not the cross holes.
      id: 'fixes', eyebrow: 'Three fixes',
      title: text('What took the free play out', 'caseStudyData.steering.chapters[1].title'),
      line: text('The screws seat on flats, and there are two bearing cages.', 'caseStudyData.steering.chapters[1].paragraphs[0]'),
      again: { title: text('The lower shaft', 'caseStudyData.steering.chapters[1].paragraphs[0]'), line: text('Bore diameter held to ±0.003 in for the steering rack.', 'caseStudyData.steering.chapters[1].paragraphs[0]') },
      leader: null,
      duration: 14.5, travel: [0, 1.0], caption: [0.35, 7.85], captionAgain: [7.95, 14.4], hold: 10.4,
      camera: { glide: true, dir: BORE_VIEW, up: lean(BORE_VIEW, 6), fit: [], points: boxAlong(-72, 16, 20), margin: 1.03,
        path: [
          { t: 1.0, hold: 2.4, dir: FLAT_VIEW, up: lean(FLAT_VIEW, 6), points: boxAlong(-2, 40, 13), margin: 1.05, phone: { up: FATIGUE_VIEW.up } },
          { t: 4.7, hold: 2.75, ...orbit(-30, 12), fit: [...ABOVE_SHAFT, ...S(11)], points: [], margin: 1.05, phone: { ...orbit(-40, 8), margin: 1.08 } },
          { t: 8.7, hold: 2.6, points: boxAlong(-20, 26, 13), margin: 1.05 },
          { t: 12.4 },
        ] },
      pose: [], lines: [],
      clear: [{ parts: [...RACK_PARTS, ...S(21), ...FASTENERS], out: [-1, 0] }, { parts: MK8_PARTS.filter((name) => !NOT_YET.includes(name)), dissolve: true, out: [-1, 0], in: [0.3, 0.85] }, { parts: S(20), out: [-1, 0], in: [11.9, 12.4] }],
      explode: { pinion: [[0, 0.275], [12.2, 0.275], [13.8, 0]] },
      channels: { mk7Joint: [[0, 1], [0.42, 0]], mk7Clear: [[0, 1], [0.6, 1], [0.61, 0]], mk7Slip: [[0, 1], [0.6, 1], [0.61, 0]], mk7Stage: [[0, 1], [0.6, 1], [0.61, 0]],
        fatigue: [[1.1, 0], [2.3, 1], [7.45, 1], [8.3, 0]] },
      overlays: [
        { kind: 'mark', type: 'path', points: FLAT_EDGE, tone: 'blue', weight: 1.6, hide: true, lift: 0.01, label: joint('Flat', 'flat'), side: 'above', phone: { side: 'left' }, draw: [1.05, 1.45], out: [3.2, 3.4] },
        { ...jointName(FLAT_VIEW, 26, 13.5), label: joint('Mk.8', 'mk8'), draw: [0.9, 1.2], out: [3.2, 3.4] },
        ...CAGE_RINGS.map((points) => ({ kind: 'mark', type: 'path', points, tone: 'blue', weight: 2, label: joint('Bearing cage', 'cage'), side: 'left', draw: [4.7, 5.1], out: [7.3, 7.5] })),
        { kind: 'mark', type: 'path', points: BORE_RING, tone: 'blue', weight: 2, draw: [8.75, 9.15], out: [11.4, 11.65] },
        { ...jointName(BORE_VIEW, 0, 14), phone: { side: 'above' }, label: joint('Bore, ±0.003 in', 'bore'), draw: [8.75, 9.15], out: [11.4, 11.65] },
      ],
    },
    {
      // The screws on their flats and their fatigue estimate (2026-12-15; clear-order-20261228: joined to the Mk.8 half of the screws beat). The column
      // slides off the lower shaft along it; the two screws go in through shaft and pinion onto their flats; the pinion goes into the white, the shaft
      // turns see-through and the screws are coloured by their static von Mises stress at 100 N·m (the amplitude of the reversed load; a display, its
      // legend clipped at 1,100 MPa). The load case and the shaft's own estimate are the page's Fatigue estimate section. No leader: it would rank the two.
      id: 'fatigue', eyebrow: 'Screw life',
      title: text('M4 screws on machined flats', 'caseStudyData.steering.engineering.checks[4][2]'),
      line: estimate('About 5 endurance events for the two M4 class 12.9 cross screws', 1),
      evidence: estimate('Estimate', 4),
      leader: null,
      // (steering-jig-20270115: its finished picture stands 1.8 s less, still longer than its words need)
      duration: 10.6, pace: [[0, 0], [4.5, 4.5], [9.1, 7.3], [10.6, 8.8]], travel: [0, 1.0], caption: [0.5, 10.5], hold: 7.5,
      // Narrow stages: the upright shaft runs off the stage's top, so the legend takes a band at its foot ('bottom'),
      // under the shaft's pinion end, and stands clear of the model.
      camera: { glide: true, dir: FATIGUE_VIEW.dir, up: SCREWS_LEVEL, fit: [], points: FATIGUE_VIEW.points, margin: 1.02, legendBand: 'bottom', phone: { up: FATIGUE_VIEW.up, margin: 1.08 },
        path: [
          { t: 1.0, hold: 1.5, dir: FLAT_VIEW, up: lean(FLAT_VIEW, 6), points: boxAlong(-38, 40, 19), margin: 1.02, phone: { up: FATIGUE_VIEW.up, margin: 1.05 } },
          { t: 3.4, phone: { up: FATIGUE_VIEW.up, margin: 1.08 } },
        ] },
      pose: [],
      lines: [],
      // (the column first and the lower cage behind it, so that neither passes the other)
      clear: [{ parts: [...RACK_PARTS, ...S(21), ...FASTENERS], out: [-1, 0] }, { parts: ABOVE_SHAFT, out: [1.0, 1.01] }, { parts: ON_SHAFT, out: [1.55, 1.56] }, { parts: S(20), out: [2.55, 2.9] },
        { parts: [FEA_RESULT.part], out: [2.6, 3.3], floor: 0.3, in: [9.85, 10.35] }],
      explode: { bare: [[0, 0], [1.0, 1]], 'back-bearing': [[0.3, 0], [1.55, 1]] },
      channels: { fatigue: [[0.95, 0], [2.1, 1], [9.6, 1], [10.5, 0]] },
      screwField: { sweep: [3.4, 4.3], out: [9.3, 9.6] },
      overlays: [
        { kind: 'legend', key: 'fatigue', label: fatigue('Von Mises stress (MPa)', 'legend'), ticks: [fatigue('0', 'legendMin'), fatigue('1,100+', 'legendMax')], draw: [4.0, 4.5], out: [9.1, 9.4] },
      ],
    },
    {
      // The shaft FEA in one beat (clear-order-20261228; two until then): the analysed shaft alone, the torque and the fixture drafted; the displacement
      // sweeps on from the fixed end in SolidWorks' rainbow, with its legend; then the von Mises stress wipes over it the same way, with its own. Nothing
      // turns: the shaft stays at rest (no deformation shown). The stress legend is the averaged field's own range; its top is reached at a fixed cross-hole
      // edge, where the study holds the shaft (the page says so). The safety factor is the shaft section's.
      id: 'fea', eyebrow: 'Shaft strength',
      title: fea('Shaft FEA at 100 N·m', 'title'),
      line: text('Twice the calculated 50 N·m worst case: factor of safety 2.1 on the shaft section.', 'caseStudyData.steering.chapters[2].paragraphs[0]'),
      leader: null,
      // (steering-jig-20270115: its two finished pictures stand 2.35 s less, still longer than its words need)
      duration: 11.4, pace: [[0, 0], [2.4, 2.4], [5.4, 4.92], [6.4, 5.92], [10.95, 8.6], [11.4, 9.05]], travel: [0, 1.2], caption: [0.1, 11.3], hold: 9,
      // (navigator-20261215: framed on the analysed shaft and its drafting only)
      camera: { glide: true, dir: [1, -0.25, 0.2], up: SHAFT_LEAN, fit: ['mat_steel_part_11'], margin: 1.22, extra: 'fea', phone: { up: [0, 0, 1] } },
      clear: [{ except: [FEA_RESULT.part], out: [-1, 0] }],
      pose: [],
      lines: [],
      field: { part: FEA_RESULT.part, sweep: [1.25, 2.4], stress: [5.4, 6.4], out: [10.95, 11.2] },
      overlays: [
        { kind: 'torque', label: fea('100 N·m', 'torque'), draw: [1.25, 2.0], out: [10.95, 11.2] },
        { kind: 'fixture', label: fea('Fixed', 'fixture'), phoneSide: -1, draw: [1.35, 2.1], out: [10.95, 11.2] },
        { kind: 'legend', label: fea('Displacement (mm)', 'legend'), ticks: [fea('0', 'legendMin'), fea('0.0842', 'legendMax')], draw: [2.1, 2.6], out: [5.2, 5.45] },
        { kind: 'legend', label: fea('Von Mises stress (MPa)', 'stressLegend'), ticks: [fea('0', 'legendMin'), fea('272', 'stressLegendMax')], draw: [5.6, 6.15], out: [10.95, 11.2] },
      ],
    },
    {
      id: 'bends', eyebrow: 'Linear output',
      title: text('U-joint angles and phasing', 'caseStudyData.steering.chapters[3].title'),
      line: text('I set both bends to 27.5°, the smallest angle the physical constraints allowed.', 'caseStudyData.steering.chapters[3].paragraphs[1]'),
      leader: { phone: 'elbow-right', name: 'mat_steel_part_4', point: [0.0206, -0.4388, 1.4757] },
      duration: 5.75, pace: 1.32, travel: [0, 1.8], caption: [0.1, 5.7], hold: 4.35,
      // Side elevation, close on the two joints and their centre lines, which run across the stage (wow-20261221: it showed
      // the whole column, a third of this size); the camera comes round onto the exact elevation as the angles are drawn.
      camera: { glide: true, ...orbit(0, 0, 18), fit: S(9, 6, 3, 10, 12, 7, 4, 5, 8), margin: 1.06, extra: 'bends', drift: { arc: -8 }, phone: { ...orbit(0, 0), margin: 1.08 } },
      // (the strips softer and the room lower than the opening's, so the yokes' lightest faces stay off the page's white)
      light: { softbox: [[0, 0], [1.4, 1]], key: [[0, 1], [1.4, 0.5]], fill: [[0, 1], [1.4, 0.65]], sky: [[0, 1], [1.4, 0.65]], roll: [[0.6, -62], [5.6, 62]], sheen: [[0, 1], [1.6, 0.5]], environment: [[0, 1], [1.6, 0.82]] },
      // (clear-order-20261228: after the shaft's FEA. The joints come down along the shaft as it leaves by its other end; the wheel's end and the rack's
      // are out already)
      explode: { bare: [[0, 1], [1.15, 0]], 'back-bearing': [[0, 1], [0, 0]], 'aside-wheel': [[0, 1], [5.75, 1]], 'aside-rack': [[0.2, 0], [1.6, 1]] },
      clear: [{ parts: [...OFF_STAGE, ...WHEEL_END, ...FASTENERS], out: [-1, 0] }, { parts: S(11), out: [1.6, 1.61] }],
      pose: [[0, 0], [1.6, -45], [5.75, -45]],
      lines: [],
      overlays: [
        // (machining-20261216: out with the angles; they were carried into the phasing beat, which the tour no longer has)
        { kind: 'centerlines', draw: [1.85, 2.65], out: [5.35, 5.65] },
        { kind: 'angle', at: 'joint1', wedge: true, label: text('27.5°', 'caseStudyData.steering.chapters[3].paragraphs[1]'), draw: [2.4, 3.1], out: [5.35, 5.65] },
        { kind: 'angle', at: 'joint2', wedge: true, label: text('27.5°', 'caseStudyData.steering.chapters[3].paragraphs[1]'), draw: [2.6, 3.3], out: [5.35, 5.65] },
        { kind: 'angle', at: 'apex', wedge: true, label: text('55°', 'caseStudySupplements.steering.sections[6].items[3].value'), draw: [3.2, 3.9], out: [5.35, 5.65] },
      ],
    },
    {
      // The ripple analysis: the model steps aside for the script's two plots; the wheel turns to
      // -45 and +45 degrees and the speed-ratio trace follows it, point for point. The words are
      // about the plots, so no leader runs to a part. (machining-20261216: it follows the bends beat;
      // the phasing beat that turned the wheel before it is gone, so its first turn is the tour's first.)
      id: 'ripple', eyebrow: 'Linear output',
      title: text('U-joint angle and yoke-phasing model', 'caseStudyData.steering.engineering.checks[1][1]'),
      // Under a narrow stage the caption box holds four lines at 320 px: the supplement's own label.
      phoneTitle: text('Misalignment sensitivity', 'caseStudySupplements.steering.sections[1].items[1].label'),
      line: text('The 3° misalignment / 3° phasing case reaches a 1.032 maximum speed ratio.', 'caseStudyData.steering.engineering.checks[1][2]'),
      evidence: text('Calculated', 'caseStudyData.steering.engineering.checks[1][3]'),
      leader: null,
      duration: 6.3, pace: [[0, 0], [5.4, 8.316], [6.3, 9.216]], travel: [0, 1.6], caption: [0.1, 5.38], hold: 3.55,
      // A three-quarter view (the removed goal beat's), where the wheel's turn reads (the side elevation shows the plate edge-on).
      camera: { glide: true, dir: [0.80, -0.44, 0.36], fit: [...ABOVE_SHAFT, ...S(11)], margin: 1.04, panel: 'ripple', lens: 20, drift: { arc: -9 } },
      explode: { 'aside-wheel': [[0, 1], [1.25, 0]], 'aside-rack': [[0, 1], [1.25, 0]], 'back-rack': [[0, 1], [5.05, 1], [6.25, 0]], cross: [[0, 0], [0, 1], [6.3, 1]] },
      // (clear-order-20261228: the plots gone, the lower cage comes back out of the white where it sits and the rack, its screws beside the pinion, onto the shaft's end:
      // the whole steering, for the lathe's beat to take apart)
      clear: [{ parts: [...RACK_END, ...FASTENERS], out: [-1, 0], in: [5.05, 5.06] }, { parts: ON_SHAFT, dissolve: true, out: [-1, 0], in: [5.05, 5.7] }],
      light: { roll: [[0.8, 62], [4.6, -50], [6.22, -50], [6.24, 60]], environment: [[5.1, 0.82], [6.2, 1]], softbox: [[5.1, 1], [6.2, 0]], key: [[5.1, 0.5], [6.2, 1]], fill: [[5.1, 0.65], [6.2, 1]], sky: [[5.1, 0.65], [6.2, 1]] },
      pose: [[0, -45], [1.65, -45], [3.45, 45], [3.65, 45], [4.83, 0]],
      lines: [],
      overlays: [
        { kind: 'ripple', draw: [0.85, 1.65], out: [5.0, 5.35],
          labels: {
            surfaceTitle: plot('Ripple (peak-to-peak), γ = 3°', 'surfaceTitle'),
            beta1: plot('β_1 (deg)', 'beta1'), beta2: plot('β_2 (deg)', 'beta2'),
            traceTitle: plot('β_1 27.5°, β_2 30.5°, γ 3°', 'traceTitle'),
            traceY: plot('ω_out / ω_in', 'traceY'), traceX: plot('θ_in (deg)', 'traceX'),
            ideal: plot('Ideal pair', 'ideal'),
          } },
      ],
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
      // (steering-process-20261222, agent decisions, after the owner's words that the process counts, not the machine, which may be shown at the
      // start, and, of the second round, a little more: the steering slides off its lower shaft; one move goes down to the lathe, whole beside the words' place,
      // headstock, chuck, carriage and tailstock, stays on it for a second, all but still, and goes in to the raw bar between chuck and centre, the castings
      // softening into the page as it does. Then the work: the 22 mm
      // pass and the 19.05 mm pass from right to left, each with its one long chip and, once reached, its size; the top end drilled; the
      // shaft drawn off, turned end for end and put back; the raw collar the jaws held turned down; the pinion end bored, seen into its
      // mouth; and the finished shaft alone.)
      // Held in the first pass.
      duration: 13.5, travel: [0, 1.0], caption: [2.85, 13.4], phoneCaption: [1.6, 13.35], hold: 5.8,
      camera: { ...latheView(59, 25), lens: 20, fit: [], aim: shaftPoint(70, -10, 78), span: 750 * MM, margin: 1.04,
        path: [
          // (the whole steering kept in the picture until it has gone: closing on the shaft at once ran its wheel into the stage's top)
          { t: 0.6, ...SHAFT_LEFT, aim: vAdd(shaftPoint(65), vScale(SHAFT_LEFT.up, 190 * MM)), span: [860 * MM, 900 * MM], phoneSpan: [700 * MM, 640 * MM], margin: 1 },
          { t: 1.0, ...SHAFT_LEFT, aim: shaftPoint(65), span: [300 * MM, 184 * MM], phoneSpan: 236 * MM, margin: 1, stop: true },
          { t: 1.001, ...LATHE_FIRST, aim: SHAFT_BY_LATHE.point(shaftPoint(65)), span: [300 * MM, 184 * MM], phoneSpan: 236 * MM, margin: 1, stop: true },
          { t: 1.75, ...latheView(42, 18), aim: shaftPoint(40, -60, 60), span: [1000 * MM, 480 * MM], phoneSpan: [620 * MM, 600 * MM], lens: 30, phone: { aim: shaftPoint(100, -60, 60) } },
          { t: 2.65, ...latheView(38, 18), aim: shaftPoint(42, -52, 60), span: [930 * MM, 446 * MM], phoneSpan: [580 * MM, 560 * MM], lens: 30, phone: { aim: shaftPoint(98, -54, 60) } },
          // (from high enough that the tool's post, on the operator's side, stands below the bar. A wide stage aims nearer the chuck than the cut, here and in the
          // cage's beat, so that the whole chuck, which hangs out of the span toward the words, stands clear of them at every size; `slim` adds to it under 1280 px)
          { t: 3.65, ...latheView(11, 30), aim: shaftPoint(33, 0), span: [220 * MM, 117 * MM], phoneSpan: 176 * MM, lens: 20, phone: { aim: shaftPoint(62, 6) } },
          { t: 6.8, ...latheView(15, 31), aim: shaftPoint(31, -2), span: [220 * MM, 112 * MM], phoneSpan: 172 * MM, lens: 20, phone: { aim: shaftPoint(62) } },
          { t: 7.6, ...latheView(34, 19), aim: shaftPoint(45), span: [214 * MM, 115 * MM], phoneSpan: 166 * MM, lens: 24, phone: { aim: shaftPoint(64) } },
          { t: 8.6, ...latheView(24, 14), aim: shaftPoint(52), span: [232 * MM, 150 * MM], phoneSpan: 190 * MM, lens: 24, phone: { aim: shaftPoint(66) } },
          { t: 9.6, ...latheView(26, 28), aim: shaftPoint(41, 3), span: [218 * MM, 126 * MM], phoneSpan: 170 * MM, lens: 24, phone: { aim: shaftPoint(60) } },
          { t: 10.8, ...latheView(54, 25), aim: shaftPoint(60, 2), span: [200 * MM, 114 * MM], phoneSpan: 134 * MM, lens: 30, phone: { aim: shaftPoint(62) } },
          { t: 11.5, ...latheView(44, 18), aim: shaftPoint(60), span: [210 * MM, 130 * MM], phoneSpan: 176 * MM, lens: 30, phone: { aim: shaftPoint(74) } },
          { t: 12.15, ...latheView(8, 17), aim: shaftPoint(56), span: [230 * MM, 168 * MM], phoneSpan: 200 * MM, lens: 30, slim: 14, phone: { aim: shaftPoint(72) } },
          { t: 12.7, ...latheView(-20, 18), points: SHAFT_ALONE, margin: 1.13 },
          { t: 13.5, ...latheView(-16, 18), points: SHAFT_ALONE, margin: 1.06 },
        ] },
      light: { softbox: [[0.2, 0], [1.0, 1], [1.9, 0.65], [6.6, 0.65], [7.45, 0.3], [8.7, 0.3], [9.2, 0.4], [10.5, 0.4], [11.3, 0.3], [12.5, 1]], turn: [[6.7, 0], [8.6, -50], [10.5, 40], [12.7, 0]], environment: [[0.2, 1], [1.0, 1.2], [12.1, 1.2], [13.4, HAND_LIGHT]], key: [[0.2, 1], [1.0, 1.2], [12.1, 1.2], [13.4, 0]], fill: [[0.2, 1], [1.0, 1], [1.9, 1.5], [6.6, 1.5], [7.45, 1.15], [12.1, 1.15], [13.4, 0]], sky: [[0.2, 1], [1.0, 1], [1.9, 1.4], [6.6, 1.4], [7.45, 1.15], [12.1, 1.15], [13.4, 0]] },
      pose: [], lines: [],
      // (each diameter marked as it is reached, until the bar is let go)
      // (and the stage's top edge soft while the steering wheel, the machine or the chuck's jaws run out through it, here and in the next two beats)
      overlays: [
        { kind: 'edge', foot: true, draw: [0.55, 0.68], out: [12.1, 12.4] },
        { kind: 'outline', at: 'shaft', draw: [2.8, 3.35], out: [6.6, 6.8] },
        { kind: 'size', at: 'large', label: text('22 mm', 'caseStudySupplements.steering.sections[4].items[0].value'), draw: [4.95, 5.3], out: [7.45, 7.6] },
        { kind: 'size', at: 'small', label: text('19.05 mm', 'caseStudySupplements.steering.sections[4].items[0].value'), draw: [6.73, 7.03], out: [7.78, 7.93] },
      ],
      // (every other part has slid out of the picture by then, and so has the finished shaft: aside. The cross screws
      // are out of the shaft as the beat begins, so the rack can go; they go with it)
      explode: { cross: [[0, 1], [1, 1], [1, 0]] },
      clear: [{ except: ['mat_steel_part_11'], out: [0.995, 0.9955] }, { parts: ['mat_steel_part_11'], out: [1.45, 1.451] }],
      // The bar comes faced and centred (operations 0 and 1 are not shown); the two outside passes; the top end's bore; the change of
      // ends (latheChange, 7.8 to 9.3 s); the collar; the pinion end's bore; and the shaft out of the jaws and into its own place.
      channels: {
        apart: [[0.0, 0], [0.98, 1, 'steady'], [1.45, 1], [1.451, 0], [13.5, 0]],
        aside: [[1.0, 0], [1.001, 1], [1.05, 1], [1.45, 1.98, 'start'], [1.451, 0], [13.5, 0]],
        lathe: [[1.0, 0], [1.001, 3], [2.95, 3], [3.45, 3.2], [4.95, 3.8], [5.35, 4.2, 'steady'], [6.55, 4.8], [6.8, 5.0], [7, 5.2], [7.6, 5.8], [7.8, 6.0], [9.3, 7], [9.45, 7.2], [10.2, 7.8], [10.35, 8], [10.55, 8.2], [11.2, 8.8], [11.4, 9], [13.5, 9], [13.5, 0]],
        latheSet: [[1.0, 0], [1.001, 3], [13.5, 3], [13.5, 0]],
        // (the turning tool leaves the second pass, turns the collar and leaves it; the live centre leaves, the top end's drill comes and goes, and the pinion end's)
        toolOff: [[0, 0], [6.55, 0], [7.0, 1, 'start'], [9.0, 1], [9.47, 0, 'stop'], [10.2, 0], [10.62, 1, 'start'], [13.5, 1], [13.5, 0]],
        quillOff: [[0, 0], [6.48, 0], [6.8, 0.7, 'start'], [7.17, 0, 'stop'], [7.57, 0], [8.06, 1, 'start'], [10.3, 1], [10.301, 0.7], [10.72, 0, 'stop'], [11.17, 0], [11.66, 1, 'start'], [13.5, 1], [13.5, 0]],
        latheChange: [[0, 0], [7.8, 0], [7.95, 1, 'steady'], [8.15, 1.75, 'steady'], [8.95, 3.25, 'steady'], [9.15, 4, 'steady'], [9.3, 5, 'steady'], [11.35, 5], [11.5, 6, 'steady'], [12.7, 8, 'steady'], [13.5, 8], [13.5, 0]],
        // (the spindle stands still through the glimpse and starts once the view has settled, before the tool reaches the bar: turning while the view
        // came down to it, its jaws made a seventh light and dark change in one second at 2000 px wide)
        latheTurns: [[1.0, 0], [1.001, latheTurn(1.45)], [2.9, latheTurn(1.45)], [3.2, latheTurn(1.45, 0.3), 'start'], [7.55, latheTurn(5.95), 'steady'], [7.8, latheTurn(5.95, 0.25), 'stop'], [9.3, latheTurn(5.95, 0.25)], [9.5, latheTurn(5.95, 0.45), 'start'], [11.1, latheTurn(7.55, 0.45), 'steady'], [11.35, latheTurn(7.55, 0.7), 'stop'], [13.5, latheTurn(7.55, 0.7)], [13.5, 0]],
        // (the carriage and the ways under the tool stay, soft, to the end of the second pass)
        workOnly: [[0, 0], [6.5, 0], [6.501, 1], [13.5, 1], [13.5, 0]],
        recede: [[0, 0], [2.4, 0], [3.5, 1], [5.5, 1], [6.45, 2], [13.5, 2], [13.5, 0]],
      },
    },
    {
      id: 'made-mill-shaft', eyebrow: 'Mill',
      title: made(1, 'label'), line: made(1, 'value'),
      // (the fix round: no leader: the holes are seen being drilled, and it could only be drawn in the last half second)
      leader: null,
      // (steering-process-20261222, agent decisions: the turned shaft stays; the mill slides in to it, whole, out of the white, its column, its head and spindle over the
      // table, and stands for a second beside the words' place; the V-blocks take the shaft as the view goes in to it. Its castings soften into the page meanwhile, but
      // for the table round the V-blocks.
      // Then the work, large, beside the words: the first flat, at length; a quarter turn and the next, three times, while the view goes round to
      // the end, where the square is seen; the drill through one pair of flats, a quarter turn, and through the other; the table goes into the white and the V-blocks slide away; and
      // the finished shaft alone. The turns take 0.55 to 0.8 s.)
      duration: 12.55, travel: [0, 0.001], caption: [2.3, 12.45], phoneCaption: [0.2, 12.45], hold: 11.95,
      camera: { ...millView(-24, 24), lens: 16, fit: [], points: SHAFT_ALONE, margin: 1.1,
        path: [
          // (the shaft is a turned body here: the same picture as the lathe beat's last, seen from this machine's side)
          { t: 0.001, ...MILL_FIRST, points: MILL_ALONE, margin: 1.06, lens: 20, stop: true },
          { t: 0.95, ...millView(-30, 13), aim: millPoint(-20, 195), span: [880 * MM, 880 * MM], phoneSpan: [760 * MM, 760 * MM], margin: 1, lens: 30 },
          { t: 1.9, ...millView(-33, 15), aim: millPoint(-12, 170), span: [790 * MM, 790 * MM], phoneSpan: [690 * MM, 690 * MM], margin: 1, lens: 30 },
          { t: 3.15, ...millView(-42, 24), aim: millPoint(20, 5), span: [92 * MM, 64 * MM], phoneSpan: 84 * MM, lens: 24 },
          { t: 5.05, ...millView(-46, 25), aim: millPoint(19, 5), span: [88 * MM, 62 * MM], phoneSpan: 80 * MM, lens: 24 },
          { t: 6.55, ...millView(-56, 20), aim: millPoint(16, 5), span: [80 * MM, 58 * MM], phoneSpan: 74 * MM, lens: 24 },
          { t: 8, ...millView(-79, 9), aim: millPoint(8, 3), span: [68 * MM, 50 * MM], phoneSpan: 62 * MM, lens: 24 },
          { t: 8.45, ...millView(-77, 11), aim: millPoint(8, 3), span: [68 * MM, 50 * MM], phoneSpan: 62 * MM, lens: 24 },
          { t: 9.35, ...millView(-50, 28), aim: millPoint(16, 5), span: [76 * MM, 56 * MM], phoneSpan: 70 * MM, lens: 24, slim: 70 },
          { t: 10.55, ...millView(-46, 29), aim: millPoint(19, 4), span: [82 * MM, 58 * MM], phoneSpan: 76 * MM, lens: 24, slim: 70 },
          { t: 11.8, ...millView(-33, 29), points: SHAFT_ALONE, margin: 0.99 },
          { t: 12.55, ...millView(-28, 30), points: SHAFT_ALONE, margin: 0.96 },
        ] },
      light: { softbox: [[0.1, 1]], tilt: [[0.1, 0], [1.2, 35], [10.25, 35], [12.35, -30]], environment: [[0.15, HAND_LIGHT], [1.2, 1.2], [11.55, 1.2], [12.5, HAND_LIGHT]], key: [[0.15, 0], [1.2, 1.2], [11.55, 1.2], [12.5, 0]], fill: [[0.15, 0], [1.2, 1], [11.55, 1], [12.5, 0]], sky: [[0.15, 0], [1.2, 1], [11.55, 1], [12.5, 0]] },
      // The shaft turns a quarter at a time between cuts (each flat faces the cutter), then once more for the second hole.
      pose: [[0, 0], [4.2, 0], [5, 90], [5.7, 90], [6.45, 180], [7.1, 180], [7.8, 270], [9.5, 270], [10.05, 360], [12.55, 360], [12.55, 0]],
      lines: [],
      overlays: [{ kind: 'edge', foot: true, draw: [0.1, 0.35], out: [11.65, 11.95] }],
      // (the model's own shaft gives way to the same shaft as it is cut, MILL_BODY)
      clear: [{ except: [], out: [-1, 0] }],
      channels: {
        // (guides-polish-20261222: the cuts, x.2 to x.8, keep their times; between them the cutter draws back and comes on while the shaft is turned, 0.3 s
        // each, not 0.1 to 0.17, and the drill, its chuck with it, is drawn out of a hole in 0.23 and 0.3 s, not 0.13 and 0.15; at the end it goes on up out of
        // the picture, and the V-blocks take 0.57 s to slide out of it, not 0.23)
        mill: [[0, 1], [2.7, 1], [3.15, 1.2], [4.03, 1.8], [4.35, 2, 'steady'], [4.75, 2], [5.1, 2.2, 'steady'], [5.55, 2.8], [5.87, 3, 'steady'], [6.2, 3], [6.55, 3.2, 'steady'], [6.95, 3.8], [7.27, 4, 'steady'], [7.55, 4], [7.89, 4.2, 'steady'], [8.21, 4.8], [8.62, 5, 'steady'], [8.65, 5], [8.95, 5.2, 'steady'], [9.37, 5.8], [9.6, 6, 'steady'], [9.88, 6], [10.2, 6.2, 'steady'], [10.6, 6.8], [10.9, 7, 'steady'], [12.55, 7], [12.55, 0]],
        millSet: [[0, 0], [0.001, 1], [0.05, 1], [0.95, 2], [2.0, 2], [2.75, 3], [10.75, 3], [10.751, 4], [10.93, 4.2, 'steady'], [11.5, 4.5, 'steady'], [11.9, 5, 'steady'], [12.55, 5], [12.55, 0]],
        millTool: [[0, 0], [8.23, 0], [8.64, 1, 'steady'], [9.02, 2, 'steady'], [10.78, 2], [11.28, 3, 'steady'], [12.55, 3], [12.55, 0]],
        // (its fourth round: the table stands until the drill has left the second hole; it had begun to go while the drill was still in it)
        recede: [[0, 0], [1.75, 0], [2.8, 1], [10.6, 1], [11.15, 2], [12.55, 2], [12.55, 0]],
      },
    },
    {
      id: 'made-lathe-cage', eyebrow: 'Bearing cage',
      title: made(2, 'label'), line: made(2, 'value'),
      again: { title: text('Slip fits with green Loctite', FITS), line: text('Seats +0.003 in, shaft −0.003 in.', FITS) },
      leader: null,
      // (steering-process-20261222, agent decisions: the same lathe again, so a shorter look at it: one move from the milled shaft down to the lathe with the raw slug of
      // 3 in bar, dark, in its chuck, its carriage coming up with the tool, and on in to the slug; the cage's outline is drawn on it. The slug is faced, stepped down in two
      // passes, drilled through, and its first seat bored, seen into its mouth, with its size; it is drawn off, turned end for end and put back; the
      // end the jaws held is faced and its rim turned off in two passes to the cage's outside; the other seat is bored; the chuck draws back and goes
      // down, and the finished cage stands alone. (The other end is faced and turned in 2.04 s, not 1.64: its solid toolpost, going to and fro in 1.64, flickered on phones.) While the outside is cut it is seen more from the side and from above, over the tool's post.)
      duration: 14.1, travel: [0, 0.001], caption: [0.9, 8.3], captionAgain: [8.35, 14], hold: 4.4,
      camera: { ...cageView(60, 27), lens: 20, fit: [], aim: cagePoint(24, -14, 60), span: 770 * MM, margin: 1.04,
        path: [
          { t: 0.001, ...CAGE_FIRST, points: SHAFT_ALONE.map(SHAFT_BY_CAGE.point), margin: 0.96, lens: 16, stop: true },
          { t: 0.6, ...cageView(50, 22), aim: cagePoint(-8, -50, 60), span: [720 * MM, 420 * MM], phoneSpan: [500 * MM, 480 * MM], lens: 34, phone: { aim: cagePoint(36, -60, 60) } },
          { t: 1.25, ...cageView(47, 21), aim: cagePoint(-4, -42, 50), span: [650 * MM, 380 * MM], phoneSpan: [450 * MM, 420 * MM], lens: 33, phone: { aim: cagePoint(34, -52, 50) } },
          { t: 2.3, ...cageView(33, 31), aim: cagePoint(27, 0), span: [192 * MM, 126 * MM], phoneSpan: 184 * MM, lens: 26, phone: { aim: cagePoint(42, 0) } },
          { t: 3.1, ...cageView(34, 34), aim: cagePoint(2, 0), span: [150 * MM, 112 * MM], phoneSpan: 146 * MM, lens: 26, slim: 36, phone: { aim: cagePoint(14, 0) } },
          { t: 4.9, ...cageView(38, 35), aim: cagePoint(0, 0), span: [140 * MM, 104 * MM], phoneSpan: 136 * MM, lens: 26, slim: 36, phone: { aim: cagePoint(14, 0) } },
          { t: 6, ...cageView(54, 23), aim: cagePoint(6, 1), span: [134 * MM, 98 * MM], phoneSpan: 118 * MM, lens: 30, slim: 36, phone: { aim: cagePoint(15, 0) } },
          { t: 7.4, ...cageView(55, 24), aim: cagePoint(12, 1), span: [134 * MM, 96 * MM], phoneSpan: 114 * MM, lens: 30, slim: 36, phone: { aim: cagePoint(15, 0) } },
          { t: 8.2, ...cageView(48, 23), aim: cagePoint(30, 0), span: [178 * MM, 123 * MM], phoneSpan: 156 * MM, lens: 30, slim: 36, phone: { ...cageView(44, 22), aim: cagePoint(40, 0) } },
          { t: 9.2244, ...cageView(36, 33), aim: cagePoint(-1, 0), span: [142 * MM, 106 * MM], phoneSpan: 140 * MM, lens: 30, slim: 36, phone: { aim: cagePoint(14, 0) } },
          { t: 10.8415, ...cageView(42, 34), aim: cagePoint(-3, 0), span: [138 * MM, 100 * MM], phoneSpan: 128 * MM, lens: 30, slim: 36, phone: { aim: cagePoint(14, 0) } },
          { t: 11.8, ...cageView(59, 26), aim: cagePoint(6, 1), span: [132 * MM, 96 * MM], phoneSpan: 108 * MM, lens: 30, phone: { aim: cagePoint(14, 0) } },
          { t: 12.35, ...cageView(66, 30), aim: cagePoint(11, 0), span: [140 * MM, 106 * MM], phoneSpan: 122 * MM, lens: 26 },
          { t: 13.05, ...cageView(78, 37), points: CAGE_ALONE, margin: 1.12, lens: 16 },
          { t: 14.1, ...cageView(88, 43), points: CAGE_ALONE, margin: 1.24, lens: 16 },
        ] },
      light: { softbox: [[0.2, 1], [2, 0.8], [7, 0.8], [7.9, 1], [12, 1], [12.7, 0.3], [13.8, 0.3], [14.05, 0]], tilt: [[0.2, -30], [2, 0], [8.6, 0], [9.722, 30], [11.5, 0], [12.7, -35], [14.08, 0]], environment: [[0.15, HAND_LIGHT], [1.7, 1.2], [12, 1.2], [12.8, 1]], key: [[0.15, 0], [1.7, 1.2], [12, 1.2], [12.8, 1]], fill: [[0.15, 0], [1.8, 1]], sky: [[0.15, 0], [1.8, 1]] },
      pose: [], lines: [],
      // The cage comes back as itself once the machine has gone (the turned bar is its shape).
      overlays: [
        { kind: 'edge', foot: true, draw: [0.1, 0.3], out: [12.7, 13] },
        { kind: 'outline', at: 'cage', draw: [1.45, 2.05], out: [4.8, 5] },
        { kind: 'size', at: 'blank', label: text('3 in', 'caseStudySupplements.steering.sections[4].items[2].value'), draw: [1.45, 1.68], out: [2.02, 2.14] },
        { kind: 'size', at: 'seat', inside: true, label: text('1.625 in', 'caseStudySupplements.steering.sections[4].items[2].value'), draw: [7.04, 7.16], out: [7.54, 7.62] },
      ],
      // (the finished cage from 12.75 s, in the turned one's place; until then there is only the slug)
      clear: [{ except: ['mat_steel_part_15'], out: [-1, 0] }, { parts: ['mat_steel_part_15'], out: [-1, 0], in: [12.75, 12.7501] }],
      channels: {
        aside: [[0, 0], [0.001, 2], [0.18, 2], [0.36, 3, 'start'], [0.361, 0], [14.1, 0]],
        // (the raw blank faced; the two outside passes; the drill; the first seat; the change of ends; that end faced; the collar's two passes, the second with
        // its chamfer; the second seat)
        cage: [[0, 0], [0.001, 0.6], [1.2, 0.6], [2.4, 1, 'steady'], [2.68, 1.2], [3, 1.8], [3.1, 2, 'steady'], [3.2, 2.2, 'steady'], [3.95, 2.8], [4.05, 3, 'steady'], [4.15, 3.2, 'steady'], [4.9, 3.8], [5.02, 4], [5.2, 4.2], [5.8, 4.8], [5.95, 5], [6.2, 5.2], [6.92, 5.8], [7.08, 5.999], [7.92, 5.999], [7.921, 7], [8.78, 7], [9.1, 7.2], [9.4732, 7.8], [9.5727, 8, 'steady'], [9.6722, 8.2, 'steady'], [10.2444, 8.8], [10.3439, 9, 'steady'], [10.4434, 9.2, 'steady'], [11.0156, 9.8], [11.14, 10], [11.37, 10.2], [11.89, 10.8], [12.02, 10.999], [12.75, 10.999], [12.7501, 0], [14.1, 0]],
        // (the turning tool leaves the first end, comes back to the other and leaves it; the drill; the two boring bars)
        toolOff: [[0, 0], [4.86, 0], [5.31, 1, 'start'], [8.32, 1], [8.92, 0, 'stop'], [10.98, 0], [11.43, 1, 'start'], [14.1, 1], [14.1, 0]],
        quillOff: [[0, 0], [0.001, 1], [4.89, 1], [4.891, 0.75], [5.35, 0, 'stop'], [5.79, 0], [6.131, 0.85, 'start'], [6.132, 1], [14.1, 1], [14.1, 0]],
        barOff: [[0, 0], [0.001, 1], [6.132, 1], [6.133, 0.75], [6.46, 0, 'stop'], [6.89, 0], [7.27, 1, 'start'], [11.229, 1], [11.23, 0.75], [11.56, 0, 'stop'], [11.86, 0], [12.26, 1, 'start'], [14.1, 1], [14.1, 0]],
        cageSet: [[0, 0], [0.001, 2], [7.92, 2], [7.921, 3], [12.02, 3], [12.021, 4], [12.13, 4.25], [12.65, 5, 'start'], [14.1, 5], [14.1, 0]],
        // (its tool comes up as the cage goes back into the jaws, in toolOff: in 0.13 s it was a flicker)
        cageChange: [[0, 0], [7.5, 0], [7.62, 1, 'steady'], [7.92, 2, 'steady'], [8.67, 3, 'steady'], [8.77, 4, 'steady'], [9.07, 5, 'steady'], [14.1, 5], [14.1, 0]],
        cageTurns: [[0, 0], [6.9, latheTurn(6.9), 'steady'], [7.25, latheTurn(6.9, 0.35), 'stop'], [8.9, latheTurn(6.9, 0.35)], [9.1, latheTurn(6.9, 0.55), 'start'], [11.7, latheTurn(9.5, 0.55), 'steady'], [12.02, latheTurn(9.5, 0.87), 'stop'], [14.1, latheTurn(9.5, 0.87)], [14.1, 0]],
        // (between 0 and 1: the castings stand round the work's gear, cageRides)
        workOnly: [[0, 0], [0.001, 0.5], [2.6, 0.5], [2.601, 1], [14.1, 1], [14.1, 0]],
        recede: [[0, 0], [0.6, 0], [1.85, 1], [2.55, 2], [14.1, 2], [14.1, 0]],
      },
    },
    {
      // (steering-jig-20270115, the owner: "add this part") The turned upper cage in its welding jig (project-model-tour-steering-jig-20270115.js, JIG_TIMES): the
      // view draws back from the finished cage as it is lifted off; the two chassis tubes and the front hoop come out of the white round it; the jig slides
      // onto the two tubes and is clamped; the cage goes into its seat; its two support tubes come in and are welded at the cage, close, and at the hoop;
      // the clamps open and the jig slides off, and the cage stays on the chassis by its two tubes. From there it goes into the white as the shaft comes in.
      id: 'made-weld-cage', eyebrow: 'Welding jig',
      title: made(3, 'label'), line: made(3, 'value'),
      leader: null,
      duration: 9, travel: [0, 1.0], caption: [1.1, 8.9], hold: 8.3,
      camera: { ...JIG_LEFT, fit: [], aim: jigPoint(0, -60, 60), span: [640 * MM, 350 * MM], phoneSpan: [420 * MM, 420 * MM], margin: 1,
        path: [
          { t: 1.0, ...jigView(26, 26), aim: jigPoint(0, -20, 40), span: [660 * MM, 350 * MM], phoneSpan: [580 * MM, 420 * MM], margin: 1 },
          { t: 2.4, ...jigView(18, 28), aim: jigPoint(0, -10, 40), span: [600 * MM, 320 * MM], phoneSpan: [560 * MM, 400 * MM], margin: 1 },
          { t: 3.9, ...jigView(8, 34), aim: jigPoint(0, -10, 24), span: [190 * MM, 104 * MM], phoneSpan: [150 * MM, 130 * MM], margin: 1 },
          { t: 5.6, ...jigView(-6, 36), aim: jigPoint(0, -10, 24), span: [180 * MM, 98 * MM], phoneSpan: [144 * MM, 124 * MM], margin: 1 },
          { t: 6.4, ...jigView(-4, 22), aim: jigPoint(-14, -90, 110), span: [410 * MM, 225 * MM], phoneSpan: [330 * MM, 250 * MM], margin: 1 },
          { t: 7.3, ...jigView(4, 22), aim: jigPoint(0, -70, 90), span: [440 * MM, 250 * MM], phoneSpan: [370 * MM, 280 * MM], margin: 1 },
          { t: 9 },
        ] },
      light: { roll: [[0, 60]], softbox: [[0.2, 0], [1.2, 0.8], [8, 0.8], [9, 0]], environment: [[0.2, 1], [9, 1]], key: [[0.2, 1], [1.2, 0.5], [8, 0.5], [9, 1]], fill: [[0.2, 1], [1.2, 0.7], [8, 0.7], [9, 1]], sky: [[0.2, 1], [1.2, 0.8], [8, 0.8], [9, 1]] },
      pose: [], lines: [],
      overlays: [{ kind: 'edge', foot: true, draw: [0.2, 0.6], out: [8.75, 9] }],
      clear: [{ except: ['mat_steel_part_15'], out: [-1, 0] }],
      channels: { jig: [[0, 0], [9, 9, 'steady']] },
    },
    {
      // (process-20261222, the second round; agent decisions) Three pieces that become one: two splined ends and a tube on one line, apart
      // and all but still for 1.2 s; both ends slide home together and stop, an open dark groove at each; near, the groove at the left closes
      // under the arc, the teeth of its end on one side of it and the plain tube on the other; then the whole shaft in view for the
      // joint at the right, so it is plain that it is the other end's; the torch and the rod leave below, and the finished shaft stands alone.
      id: 'made-weld-inserts', eyebrow: 'TIG',
      title: made(4, 'label'), line: made(4, 'value'),
      // The first bead laid (the lower end of the shaft between the U-joints), on its crest at the side toward the caption,
      // once the torch has gone.
      leader: { phone: 'left', name: 'made-insert-beads', point: insertCrown(0, INSERT_LEADER_PHI) },
      // (drawn once both beads are laid and the torch has gone)
      leaderAt: 7.5,
      // (steering-process-20261222, its last round: the torch and the filler rod go soft over the timeline, where the stage ends)
      overlays: [{ kind: 'edge', top: false, foot: true, draw: [2.6, 2.85], out: [7.6, 7.85] }],
      duration: 8.8, travel: [0, 1.1], caption: [1.25, 8.45], hold: 8.0,
      camera: { ...SHAFT_STANDS, handOver: SHAFT_LANE, fit: ['mat_steel_part_12', 'mat_steel_part_7', 'mat_steel_part_10'], at: [8.0], margin: 1.02,
        path: [
          { t: 1.1, ...SHAFT_COMES, aim: SHAFT_AIM(0, 0), span: [178 * MM, 96 * MM], phoneSpan: SHAFT_SPANS[0], margin: 1, phone: { aim: SHAFT_AIM(0, -SHAFT_DOWN) } },
          { t: 2.45, ...shaftView(-51, 9, SHAFT_LIES[0]), aim: SHAFT_AIM(0, 0), span: [172 * MM, 93 * MM], phoneSpan: SHAFT_SPANS[1], margin: 1, phone: { aim: SHAFT_AIM(0, -SHAFT_DOWN) } },
          { t: 3.7, ...shaftView(-50, 5, SHAFT_LIES[1]), aim: SHAFT_AIM(20), span: [87 * MM, 46.5 * MM], phoneSpan: SHAFT_SPANS[2], margin: 1, phone: { aim: SHAFT_AIM(24, 2 - 0.4 * SHAFT_DOWN) } },
          { t: 5.3, ...shaftView(-50, 3, SHAFT_LIES[1]), aim: SHAFT_AIM(20), span: [84 * MM, 45 * MM], phoneSpan: SHAFT_SPANS[3], margin: 1, phone: { aim: SHAFT_AIM(24, 2 - 0.4 * SHAFT_DOWN) } },
          { t: 6.25, ...shaftView(-50, 0, SHAFT_LIES[2]), aim: SHAFT_AIM(1, 6), span: [132 * MM, 71 * MM], phoneSpan: SHAFT_SPANS[4], margin: 1, phone: { aim: SHAFT_AIM(0, 3 - SHAFT_DOWN) } },
          { t: 7.1, ...shaftView(-50, 2, SHAFT_LIES[2]), aim: SHAFT_AIM(1, 5), span: [130 * MM, 70 * MM], phoneSpan: SHAFT_SPANS[5], margin: 1, phone: { aim: SHAFT_AIM(0, 3 - SHAFT_DOWN) } },
          { t: 8.8, ...SHAFT_STANDS, aim: SHAFT_AIM(1, 2), span: [127 * MM, 68 * MM], phoneSpan: SHAFT_SPANS[6], margin: 1, phone: { aim: SHAFT_AIM(0, -SHAFT_DOWN) } },
        ] },
      light: WELD_LIGHT.weld,
      pose: [], lines: [],
      clear: [{ except: ['mat_steel_part_15', ...WELDED_INSERTS], out: [-1, 0] }, { parts: ['mat_steel_part_15'], out: [0, 0.55] },
        { parts: ['mat_steel_part_11', 'mat_steel_part_8'], out: [-1, 0] }],
      channels: { jig: [[0, 9], [1.1, 9], [1.1, 0]], weldStand: [[0, 0], [1.1, 1], [2.3, 1], [3.05, 2], [8.8, 2]], weld: [[0.1, 0], [0.7, 1], [3.35, 1], [5.3, 2], [7.15, 3], [8.8, 3]], weldTorch: [[2.9, 0], [3.55, 1], [7.05, 1], [7.55, 2], [8.8, 2], [8.8, 0]] },
    },
    {
      // (process-20261222, the second round; agent decisions) Three flat plates that become one bracket: a base and two uprights, apart and all but
      // still for 1.2 s, each with its whole outline and its 3/16 in edge in view; the uprights close in and settle, a dark open line along
      // each foot; from the open end, low, the arc runs the whole of the left joint toward the eye, both plates' ends in the picture; the view
      // goes round 38 degrees to the same picture of the right one; then the bracket is tipped up as one part into the pose the
      // finale takes over (MOUNT_SHOWN, unchanged). Half way up it is at its tallest: a key of its own there keeps it all in the picture.
      id: 'made-weld-mount', eyebrow: 'TIG',
      title: made(5, 'label'), line: made(5, 'value'),
      // The bead nearer the caption, half way along.
      leader: { phone: 'left', name: 'made-mount-beads', point: mountCrown(1, 0.5) },
      // (drawn once both beads are laid and the mount is turning)
      leaderAt: 8.0,
      // (the beat ends with the finished mount in view: from there the finale has the camera and the parts)
      // (steering-jig-20270115: 0.9 s less from the moment the plates close, its words still stand longer than they need)
      duration: 9.5, pace: [[0, 0], [2.3, 2.3], [9.5, 8.6]], travel: [0, 1.1], caption: [1.25, 9.2], hold: 8.3,
      camera: { ...MOUNT_SHOWN, handOver: MOUNT_LANE, fit: ['mat_steel_part_16'], at: [9.4], margin: 1.05, phoneMargin: 1.0,
        path: [
          { t: 1.1, ...MOUNT_COMES, aim: mountPoint(12, 3, 5), span: [152 * MM, 80 * MM], phoneSpan: [118 * MM, 106 * MM], margin: 1, phone: { aim: mountPoint(14, 0, 18 + 2.4 * MOUNT_DOWN) } },
          { t: 2.4, ...mountView(34, 27), aim: mountPoint(12, 3, 5), span: [148 * MM, 78 * MM], phoneSpan: [116 * MM, 104 * MM], margin: 1, phone: { aim: mountPoint(14, 0, 18 + 2.4 * MOUNT_DOWN) } },
          { t: 3.7, ...mountView(23, 28), aim: mountPoint(13, 0, 7), span: [114 * MM, 60 * MM], phoneSpan: [102 * MM, 78 * MM], margin: 1, phone: { aim: mountPoint(8, 2, 10 + MOUNT_DOWN) } },
          { t: 5.8, ...mountView(20, 29), aim: mountPoint(13, 0, 7), span: [112 * MM, 59 * MM], phoneSpan: [100 * MM, 76 * MM], margin: 1, phone: { aim: mountPoint(8, 2, 10 + MOUNT_DOWN) } },
          { t: 6.75, ...mountView(-18, 30), aim: mountPoint(13, 1, 7), span: [118 * MM, 62 * MM], phoneSpan: [101 * MM, 80 * MM], margin: 1, phone: { aim: mountPoint(8, -2, 11 + MOUNT_DOWN) } },
          { t: 7.7, ...mountView(-16, 33), aim: mountPoint(13, 1, 7), span: [118 * MM, 63 * MM], phoneSpan: [101 * MM, 80 * MM], margin: 1, phone: { aim: mountPoint(9, -2, 11 + MOUNT_DOWN) } },
          // (tipped up as one part: half way it is at its tallest)
          { t: 8.65, dir: mountWay([-0.149, -0.058, 0.987]), up: mountWay([0.963, 0.22, 0.158]), aim: mountPoint(20, 0, 2.5), span: [118 * MM, 88 * MM], phoneSpan: [103 * MM, 103 * MM], margin: 1 },
          { t: 9.5 },
        ] },
      light: WELD_LIGHT.mount,
      pose: [], lines: [],
      // (guides-polish-20261222: the rod's end and the leaving torch as in the beat before, over the last 22 px only: on wide stages the base plate's corner
      // comes to 23 px of the stage's end while the seams are laid. The torch is out of the picture by 8 s at the latest, on a tall phone)
      overlays: [{ kind: 'edge', top: false, foot: true, tall: 22, draw: [3.05, 3.2], out: [7.98, 8.1] }],
      clear: [{ except: ['mat_steel_part_16', ...INSERT_ROLL_PARTS], out: [-1, 0] }, { parts: INSERT_ROLL_PARTS, out: [1.09, 1.1] }, { parts: ['mat_steel_part_16'], out: [-1, 0], in: [9.25, 9.2501] }],
      // (realism-20261217: mountTorch brings the torch and the rod in from out of the picture, 0 to 1, and takes them out
      // again, 1 to 2; it was a fade in and out)
      channels: { weldStand: [[0, 2], [1.1, 2], [1.1, 0]], mountStand: [[0, 0], [1.1, 1], [2.3, 1], [3.3, 2], [7.9, 2], [9.25, 3], [9.5, 3], [9.5, 0]],
        weld: [[0, 3], [1.1, 3], [1.1, 0]], mount: [[0, 0], [1.1, 1], [3.6, 1], [5.9, 2], [7.6, 3], [9.5, 3], [9.5, 0]],
        mountTorch: [[3.1, 0], [3.8, 1], [7.5, 1], [8.2, 2], [9.5, 2], [9.5, 0]] },
    },
    {
      id: 'validation', eyebrow: 'Outcome',
      // clear-order-20261228: the three goals again, with what came of them: the free play and the screws, then the linear output, and the wheel
      // and the cages in a phrase. The steering is built up on the mount as before; then the view closes in on the wheel's top for the last degree.
      title: text('Mk.8 measures about 1°, within the goal.', 'caseStudyData.steering.chapters[1].paragraphs[0]'),
      line: text('M4 screws on machined flats, run without reported issues.', 'caseStudyData.steering.engineering.checks[4][2]'),
      again: { title: text('The linear steering output is calculated, not yet measured.', 'caseStudyData.steering.chapters[3].paragraphs[1]'), line: text('Wheel 3.5 in closer; bearing cages 0.9 kg lighter.', 'caseStudyData.steering.engineering.checks[5][2]') },
      leader: null,
      // wow-20261221: the tour's last beat (it closed the Design chapter). The mount just welded stays where it is; the view
      // draws back from it in one move as the steering is built up on it (ARRIVALS), the wheel turns once through its
      // range, and the view comes to rest on frame 0.
      duration: 16.6, travel: [0, 1.6], caption: [1.2, 8.5], captionAgain: [8.58, 16.35], hold: 7,
      camera: { glide: true, ...orbit(-34, 4), fit: 'all', margin: 1.1, lens: 22, phone: { ...orbit(-44, 0), margin: 1.1 },
        path: [
          { t: 1.2, full: true, ...orbit(-40, -9), fit: [MOUNT, RACK_GROUP, ...S(17, 11, 20, 21)], margin: 1.15, at: [6], lens: 24, phone: { ...orbit(-40, -12), margin: 1.12 } },
          { t: 2.3, full: true, ...orbit(-31, -4, 24), fit: 'all', at: [4.4], margin: 1.02, lens: 20, phone: { ...orbit(-38, -6), margin: 1.12 } },
          { t: 4.2 },
          { t: 5.7, hold: 2.9, ...orbit(82, 18), fit: [], points: [dialPoint(1.08, -21), dialPoint(1.08, 21), dialPoint(0.33)], margin: 1.02, lens: 14, phone: { ...orbit(82, 18), margin: 1.02 } },
          { t: 10.4 },
        ] },
      returnHome: [14.0, 16.4],
      light: { softbox: [[1.2, 1], [14.4, 1], [16.2, 0]], sheen: [[1.2, 1]], turn: [[1.2, 0]], tilt: [[1.2, 0]], roll: [[1.6, 62], [14.6, -62]], room: [[1.2, 0]], environment: [[1.2, 1]],
        key: [[1.2, 0.5], [14.4, 0.5], [16.2, 1]], fill: [[1.2, 0.65], [14.4, 0.65], [16.2, 1]], sky: [[1.2, 0.65], [14.4, 0.65], [16.2, 1]] },
      explode: { ...arriving(ARRIVALS, 'on', arrivalKeys), cross: [[0, 0], [0, 1], [2.05, 1], [3.0, 0]] },
      clear: [{ except: [MOUNT], out: [-1, 0], in: [0.02, 0.04] }],
      channels: { mount: [[0, 3], [2.4, 3], [3.2, 4], [16.6, 4], [16.6, 0]], play: [[5.6, 0], [5.8, 0.5], [8.4, 0.5], [8.7, 0]] },
      pose: [[5.75, 0], [6.05, 0.5], [6.45, -0.5], [6.9, 0.5], [7.35, -0.5], [7.8, 0.5], [8.4, 0.5], [8.7, 0], [10.4, 0], [11.5, -45], [11.6, -45], [13.3, 45], [13.4, 45], [14.8, 0]], lines: [],
      overlays: [
        { kind: 'mark', type: 'path', points: DIAL_COMB, tone: 'ink', weight: 1, casing: 0, draw: [5.4, 5.75], out: [8.35, 8.6] },
        { kind: 'mark', type: 'path', points: [dialPoint(0.4), dialPoint(DIAL.arc + 0.045)], on: 'mat_printed_part_10', tone: 'blue', weight: 1.6, casing: 0, draw: [5.5, 5.75], out: [8.35, 8.6] },
        playRange(FREE_PLAY.measured, free('Measured, about 1°', 'measured'), [5.75, 6.1], [8.35, 8.6]),
      ],
    },
  ])),
  // Two chapters on one stage: the design story, then how the parts were made.
  chapters: Object.freeze([Object.freeze({ id: 'design', label: 'Design', from: 0 }), Object.freeze({ id: 'made', label: 'Fabrication', from: 8 })]),
});


// The module's tour, as the engine loads it (TOUR_MODULES).
export const TOUR = STEERING_TOUR;
