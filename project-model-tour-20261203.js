// A self-running model tour for a detail page's stage (steering pilot, 2026-12-03).
//
// On arriving at the steering page, after the line-drawing arrival, the live model
// tells the project in nine shots: each is a camera move, then a hold; the one real
// gesture (the wheel turning the column, the rack sliding at the confirmed 4.0 in per
// pinion revolution) happens only while the camera stands still; captions land late in
// the move and leave before the next one. It ends exactly on frame 0 (the cover pose),
// does not loop, and offers Replay. Everything on screen is a pure function of the tour
// time t, so a seek is exact and any order of seeks gives the same picture.
//
// This file has no three.js and no DOM work at import beyond mounting the tour sections
// it finds: the data and the timeline are plain functions (tools/room-tests/
// model-tour.test.mjs runs them in Node). The renderer side (camera, pose, the context
// line drawing, projected overlays) is project-model-tour-render-20261203.js, loaded by
// project-case-3d.js only when the live model runs. Without it (Save-Data, no WebGL 2, a
// low-memory device, a model that fails to load) the section shows the cover and the
// same nine steps as a readable list.
//
// Text on stage is verbatim (or capitalised / end-punctuated) from the page's own data;
// each string names its source field, and the test checks every one. The FEA beat's numbers
// are the analysis result the owner chose for the page (FEA_RESULT), checked the same way. Eyebrows are UI
// section labels. Agent decisions are listed in steering/build/record.json and
// steering/fea/record.json.

export const TOUR_RELEASE = 'tour-20261203';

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

export const clamp01 = (value) => Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
export const smoothstep = (u) => { u = clamp01(u); return u * u * (3 - 2 * u); };
export const smootherstep = (u) => { u = clamp01(u); return u * u * u * (u * (u * 6 - 15) + 10); };
// Camera travel: an ease that starts and lands with no velocity and spends its middle
// at a confident pace (smootherstep).
export const travelEase = smootherstep;

// ---- The shaft FEA (2026-12-03) ----
// A linear static analysis of the lower steering shaft (8-CP01-P11): the owner's saved
// SolidWorks Simulation study, rerun on 2026-12-03 on the final shaft geometry at 100 N·m.
// These are the numbers the owner chose for the page: 100 N·m, a factor of safety of 2.1 on
// the shaft section, 0.0842 mm maximum displacement. The plot is that rerun's displacement
// field in the SolidWorks default rainbow (blue at 0, red at the maximum; the hue runs 240 to
// 0 degrees), with its legend 0 to 0.0842 mm (assets/model-tour/steering-fea-20261203/
// provenance.json). An analysis, not a test: nothing was loaded on the car to make it.
export const FEA_RESULT = Object.freeze({
  part: 'mat_steel_part_11', torqueNm: 100, factorOfSafety: 2.1, factorOfSafetyWhere: 'on the shaft section', maxDisplacementMm: 0.0842,
  quantity: 'resultant displacement', units: 'mm',
});
export const FEA_FIELD_URL = 'assets/model-tour/steering-fea-20261203/lower-shaft-field.bin.gz';
// Where the drafting sits on the analysed shaft, in source coordinates (from the field build,
// tools/model-tour/fea-field.py; the room test checks them against the asset's own header).
// The study loads the spline bore at the U-joint end (inferred) and holds the two cross holes
// of the pinion joint.
export const FEA_ANCHORS = Object.freeze({
  loadedEndCentre: [0.020606, -0.678134, 1.066717], loadedEndInner: [0.020608, -0.771204, 0.847450],
  axisDirection: [-0.000008, 0.390717, 0.920511], outerRadius: 0.058341,
  holeA: [0.020612, -0.946125, 0.435344], holeB: [0.020612, -0.960544, 0.401374], rackEndCentre: [0.020613, -0.989652, 0.332798],
});
// The plot's colour scale: SolidWorks' default rainbow, hue 240 (0) to 0 (maximum) at full saturation.
export function rainbow(u) {
  const h = 4 * (1 - clamp01(u)); // 0 red, 1 yellow, 2 green, 3 cyan, 4 blue
  const k = Math.floor(Math.min(3.999999, h)), f = h - k;
  return [[1, f, 0], [1 - f, 1, 0], [0, 1, f], [0, 1 - f, 1]][k];
}

// ---- The steering tour. Times are seconds from each beat's start. ----
// camera.dir points from the target to the camera, in source (Z-up) coordinates;
// 'source' keeps the cover's own direction. fit lists groups or part names framed in the
// beat's model zone (the stage less the caption column on wide screens).
const text = (value, source) => ({ text: value, source });
// A string from the shaft FEA (checked against FEA_RESULT, not the page's data files).
const fea = (value, key) => ({ text: value, source: `fea:${key}` });
export const STEERING_TOUR = Object.freeze({
  key: 'steering',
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
      // without crossing the quick release or the upper yoke (it used to cross them to the hub).
      leader: { name: 'mat_printed_part_10', point: [-0.6349, 1.2425, 2.2325] },
      duration: 5.1, travel: [0.6, 2.5], caption: [1.8, 4.85], hold: 3.6,
      camera: { dir: 'source', fit: ['wheel_and_upper_shaft', 'middle_shaft_and_yokes', 'lower_shaft_and_yoke'], margin: 1.12 },
      pose: [], lines: [],
    },
    {
      id: 'goal', eyebrow: 'Goal',
      // The deck is the page's subtitle, just above: the goal says it in the record's words.
      title: text('Improve steering reach and reduce column mass', 'caseStudyData.steering.engineering.goal'),
      line: text('A precise, serviceable path from wheel to rack.', 'caseStudyData.steering.engineering.goal'),
      leader: { name: 'mat_steel_part_12', point: [0.020633, -0.137973, 1.72755] },
      duration: 4.6, travel: [0, 1.5], fade: [0, 1.0], caption: [1.0, 4.3], hold: 2.95,
      camera: { dir: [0.78, -0.42, 0.46], fit: 'all', margin: 1.08 },
      pose: [[1.8, 0], [2.7, -45], [3.15, -45], [4.05, 0]],
      lines: [{ group: 'fixed_frame', except: HOUSINGS }],
    },
    {
      id: 'requirements', eyebrow: 'Requirements',
      title: text('Cockpit template, dashboard space, driver ingress, and chassis clearance', 'caseStudyData.steering.engineering.constraints[0]'),
      line: text('Minimal slop and backlash, a new bearing-cage mount, a column package under 50 mm wide.', 'caseStudyData.steering.engineering.constraints[0]'),
      phoneLine: text('A column package under 50 mm wide.', 'caseStudyData.steering.engineering.constraints[0]'),
      leader: { name: 'mat_steel_part_15', point: [0.0206, 0.6946, 2.1489] },
      duration: 4.6, travel: [0, 1.5], fade: [0, 1.0], caption: [1.0, 4.3], hold: 3.0,
      camera: { dir: [-0.7, -0.35, 0.62], fit: 'all', margin: 1.06 },
      pose: [],
      lines: [{ group: 'wheel_and_upper_shaft' }, { group: 'middle_shaft_and_yokes' }, { group: 'lower_shaft_and_yoke' }, { group: RACK_GROUP }],
    },
    {
      id: 'bends', eyebrow: 'Decisions',
      title: text('U-joint angles and phasing', 'caseStudyData.steering.chapters[1].title'),
      line: text('I set both bends to 27.5°, the smallest angle the physical constraints allowed.', 'caseStudyData.steering.chapters[1].paragraphs[0]'),
      leader: { name: 'mat_steel_part_4', point: [0.0206, -0.4388, 1.4757] },
      duration: 4.9, travel: [0, 1.5], fade: [0, 1.0], caption: [1.0, 4.6], hold: 3.7,
      // Side elevation, closer on the two joints and their centre lines (nothing turns here).
      camera: { dir: [1, 0, 0], fit: ['middle_shaft_and_yokes', 'lower_shaft_and_yoke', 'mat_steel_part_6', 'mat_steel_part_9', 'mat_steel_part_13'], margin: 1.12, extra: 'bends' },
      pose: [],
      lines: [{ group: 'fixed_frame', except: HOUSINGS }],
      overlays: [
        { kind: 'centerlines', draw: [1.55, 2.25], out: null },
        { kind: 'angle', at: 'joint1', label: text('27.5°', 'caseStudyData.steering.chapters[1].paragraphs[0]'), draw: [2.15, 2.75], out: [4.55, 4.8] },
        { kind: 'angle', at: 'joint2', label: text('27.5°', 'caseStudyData.steering.chapters[1].paragraphs[0]'), draw: [2.35, 2.95], out: [4.55, 4.8] },
        { kind: 'angle', at: 'apex', label: text('55°', 'caseStudyData.steering.chapters[1].paragraphs[0]'), draw: [2.85, 3.45], out: [4.55, 4.8] },
      ],
    },
    {
      id: 'phasing', eyebrow: 'Decisions',
      title: text('Smooth torque transmission', 'caseStudyData.steering.engineering.checks[1][0]'),
      line: text('Matched 27.5° bends cancel ideal speed variation.', 'caseStudyData.steering.engineering.checks[1][2]'),
      evidence: text('Calculated', 'caseStudyData.steering.engineering.checks[1][3]'),
      // The lower joint's output yoke, on the pinion's side.
      leader: { name: 'mat_steel_part_5', point: [0.0206, -0.638, 1.1460] },
      duration: 5.2, travel: [0, 1.0], caption: [0.6, 4.9], hold: 2.05,
      // Back out to the whole column before it turns: no joint close-up while turning.
      camera: { dir: [1, 0, 0], fit: 'all', margin: 1.06 },
      pose: [[1.1, 0], [1.9, 45], [2.2, 45], [3.5, -45], [3.8, -45], [4.6, 0]],
      lines: [{ group: 'fixed_frame', except: HOUSINGS }],
      // The bends' centre lines stay: the shafts turn about them.
      overlays: [{ kind: 'centerlines', draw: null, out: [4.75, 5.15] }],
    },
    {
      // The shaft FEA: the analysed shaft solid, everything else drawn; the torque and the fixture
      // drafted; the displacement field sweeps on from the fixed end in SolidWorks' rainbow, with its
      // legend. Nothing turns: the shaft stays at rest (no deformation shown). The safety factor is
      // the shaft section's, and the words say so (the fixed cross holes are not summarised).
      id: 'fea', eyebrow: 'Analysis',
      title: fea('Steering shaft in torsion', 'title'),
      line: fea('At 100 N·m: factor of safety 2.1 on the shaft section, maximum displacement 0.0842 mm.', 'result'),
      phoneLine: fea('At 100 N·m: factor of safety 2.1 on the shaft section.', 'result'),
      evidence: fea('FEA', 'kind'),
      // The loaded end's rim on the camera's side: the displacement maximum (it runs round the rim).
      leader: { name: 'mat_steel_part_11', point: [0.07636, -0.69761, 1.06484] },
      duration: 5.1, travel: [0, 1.5], fade: [0, 1.0], caption: [1.0, 4.8], hold: 3.6,
      camera: { dir: [1, -0.25, 0.2], fit: ['lower_shaft_and_yoke', 'mat_steel_part_14', 'mat_printed_part_2'], margin: 1.22, extra: 'fea' },
      pose: [],
      lines: [{ group: 'all', except: [FEA_RESULT.part, ...HOUSINGS] }],
      field: { part: FEA_RESULT.part, sweep: [1.55, 2.45], out: [4.75, 5.05] },
      overlays: [
        { kind: 'torque', label: fea('100 N·m', 'torque'), draw: [1.6, 2.25], out: [4.75, 5.05] },
        { kind: 'fixture', label: fea('Fixed', 'fixture'), draw: [1.7, 2.3], out: [4.75, 5.05] },
        { kind: 'legend', label: fea('Displacement (mm)', 'legend'), ticks: [fea('0', 'legendMin'), fea('0.0842', 'legendMax')], draw: [2.25, 2.7], out: [4.75, 5.05] },
      ],
    },
    {
      id: 'build', eyebrow: 'Build',
      title: text('Fabricated column and rack interfaces', 'caseStudyData.steering.chapters[2].title'),
      line: text('I fabricated every steering part, waterjet-cutting rack mounts, lathe-turning shafts, and TIG-welding the chassis integration.', 'caseStudyData.steering.chapters[2].paragraphs[0]'),
      phoneLine: text('I fabricated every steering part.', 'caseStudyData.steering.chapters[2].paragraphs[0]'),
      // A vertex on the mount's outer face (its middle is hidden behind the rack clamp in this view).
      leader: { name: 'mat_steel_part_17', point: [-1.1398, -1.3571, 0.1162] },
      duration: 4.6, travel: [0, 1.5], fade: [0, 1.0], caption: [1.0, 4.3], hold: 3.0,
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
      duration: 6.0, travel: [0, 1.8], fade: [0, 1.0], caption: [1.1, 5.7], hold: 4.2,
      camera: { dir: [0, 1, 0.12], fit: 'all', margin: 1.06, extra: 'rack' },
      pose: [[2.8, 0], [3.6, -45], [4.5, -45], [5.3, 0]],
      lines: [{ names: ['mat_steel_part_14', 'mat_steel_part_15', 'mat_steel_part_18', 'mat_steel_part_19', 'mat_printed_part_2', 'mat_printed_part_3',
        'mat_printed_part_4', 'mat_printed_part_5', 'mat_printed_part_6', 'mat_printed_part_7', 'mat_printed_part_8', 'mat_printed_part_9'] }],
      overlays: [
        { kind: 'dimension', label: text('17.4 in', 'caseStudySupplements.steering.sections[3].items[1].value'), draw: [1.9, 2.75], out: [5.45, 5.75] },
        // Derived from the confirmed rate (0.5 in = 45/360 x 4.0 in): shown only phrased so, and
        // listed for the owner (record.json flags).
        { kind: 'travel', label: { text: '0.5 in at 45° (4.0 in/rev)', derived: '45/360 x 4.0 in/rev', source: 'caseStudySupplements.steering.sections[3].items[2].value' }, draw: [3.6, 3.9], out: [4.5, 4.75] },
      ],
    },
    {
      id: 'validation', eyebrow: 'Validation',
      title: text('Installed system has run without reported issues.', 'caseStudyData.steering.engineering.checks[3][2]'),
      line: text('50 N·m calculated design load used to size and cross-check each shaft.', 'caseStudyData.steering.engineering.checks[2][2]'),
      phoneLine: text('50 N·m calculated design load.', 'caseStudyData.steering.engineering.checks[2][2]'),
      leader: { name: 'mat_steel_part_12', point: [0.020633, -0.137973, 1.72755] },
      duration: 4.9, travel: [0, 1.8], fade: [0, 1.0], caption: [1.15, 4.6], hold: 3.3,
      camera: { home: true },
      pose: [], lines: [],
    },
  ],
});

// Caption motion (the reference's grammar): in over 420 ms with an 8 px rise, the
// eyebrow, title and line 70 ms apart; out over 220 ms. The leader draws from the caption
// once the camera has landed (200 ms) and retracts with the caption (120 ms).
export const CAPTION_IN = 0.42, CAPTION_OUT = 0.22, CAPTION_STAGGER = 0.07, CAPTION_RISE = 8;
export const LEADER_IN = 0.2, LEADER_OUT = 0.12;

// Absolute times for every beat, the camera segments and the pose keys.
export function buildTimeline(tour = STEERING_TOUR) {
  let start = 0;
  const beats = tour.beats.map((beat, index) => {
    const at = (value) => start + value;
    const travel = beat.travel ? beat.travel.map(at) : null;
    const caption = beat.caption.map(at);
    const settled = travel ? travel[1] : caption[0];
    const result = { ...beat, index, start, end: start + beat.duration, travel, caption,
      fade: beat.fade ? beat.fade.map(at) : null, holdTime: at(beat.hold),
      leaderIn: Math.max(settled, caption[0] + 0.12), leaderOut: caption[1] - LEADER_OUT,
      pose: (beat.pose || []).map(([time, deg]) => [at(time), deg]),
      field: beat.field ? { ...beat.field, sweep: beat.field.sweep.map(at), out: beat.field.out.map(at) } : null,
      overlays: (beat.overlays || []).map((overlay) => ({ ...overlay, draw: overlay.draw && overlay.draw.map(at), out: overlay.out && overlay.out.map(at) })) };
    start += beat.duration;
    return result;
  });
  const duration = start;
  // Camera keys: 0 is home (frame 0); beat i's key is i + 1; a beat that keeps the camera
  // reuses the previous key; the last beat returns to home.
  const keyOf = [];
  beats.forEach((beat, index) => { keyOf[index] = beat.camera.home ? 0 : beat.camera.same ? keyOf[index - 1] : index + 1; });
  const segments = [];
  let previous = 0;
  beats.forEach((beat, index) => {
    const key = keyOf[index];
    if (beat.travel && key !== previous) segments.push({ from: previous, to: key, t0: beat.travel[0], t1: beat.travel[1], beat: index });
    previous = key;
  });
  const pose = beats.flatMap((beat) => beat.pose);
  return { tour, beats, duration, keyOf, segments, pose };
}

// Which camera keys and how far between them (an eased fraction), at time t.
export function cameraAt(timeline, t) {
  let key = 0;
  for (const segment of timeline.segments) {
    if (t < segment.t0) return { from: key, to: key, u: 0 };
    if (t < segment.t1) return { from: segment.from, to: segment.to, u: travelEase((t - segment.t0) / (segment.t1 - segment.t0)) };
    key = segment.to;
  }
  return { from: key, to: key, u: 0 };
}

// The wheel angle in degrees: piecewise smootherstep between keys, 0 outside them.
export function wheelAt(timeline, t) {
  const keys = timeline.pose;
  if (!keys.length || t <= keys[0][0]) return keys.length && t === keys[0][0] ? keys[0][1] : 0;
  for (let i = 1; i < keys.length; i++) {
    const [t0, a] = keys[i - 1], [t1, b] = keys[i];
    if (t < t1) {
      if (t1 <= t0) return b;
      // Keys of different beats are joined at rest.
      return a + (b - a) * smootherstep((t - t0) / (t1 - t0));
    }
  }
  return keys[keys.length - 1][1];
}

// The beat whose span contains t (the last beat past the end).
export function beatIndexAt(timeline, t) {
  for (let i = timeline.beats.length - 1; i >= 0; i--) if (t >= timeline.beats[i].start) return i;
  return 0;
}

// A part's context weight (0 solid, 1 line drawing) for a beat's line spec.
export function inLines(spec, name, group) {
  return (spec || []).some((entry) => {
    if (entry.except?.includes(name)) return false;
    if (entry.names) return entry.names.includes(name);
    return entry.group === 'all' || entry.group === group;
  });
}
export function lineWeight(timeline, t, name, group) {
  const index = beatIndexAt(timeline, t), beat = timeline.beats[index];
  const now = inLines(beat.lines, name, group) ? 1 : 0;
  const before = index > 0 && inLines(timeline.beats[index - 1].lines, name, group) ? 1 : 0;
  if (!beat.fade || now === before) return now;
  const u = smoothstep((t - beat.fade[0]) / (beat.fade[1] - beat.fade[0]));
  return before + (now - before) * u;
}

// The caption on stage at t: which beat, each line's opacity and rise, the leader's draw.
export function captionAt(timeline, t, { still = false } = {}) {
  for (const beat of timeline.beats) {
    const [a, b] = beat.caption;
    if (t < a || t > b) continue;
    const parts = [0, 1, 2].map((k) => {
      if (still) return { opacity: 1, rise: 0 };
      const enter = smoothstep((t - a - k * CAPTION_STAGGER) / CAPTION_IN);
      const leave = 1 - smoothstep((t - (b - CAPTION_OUT)) / CAPTION_OUT);
      const opacity = Math.min(enter, leave);
      return { opacity, rise: (1 - enter) * CAPTION_RISE };
    });
    let leader = 0;
    if (still) leader = t >= beat.leaderIn ? 1 : 0;
    else if (t >= beat.leaderIn) leader = t < beat.leaderOut ? smoothstep((t - beat.leaderIn) / LEADER_IN) : 1 - smoothstep((t - beat.leaderOut) / LEADER_OUT);
    return { index: beat.index, parts, leader };
  }
  return { index: -1, parts: [], leader: 0 };
}

// An overlay's drawn fraction (0 to 1). Overlays without a draw window carry over drawn
// from the previous beat (the bends' centre lines through the phasing beat).
export function overlayDraw(overlay, t, beat, { still = false } = {}) {
  if (t < beat.start || t > beat.end) return 0;
  let drawn = overlay.draw ? smoothstep((t - overlay.draw[0]) / (overlay.draw[1] - overlay.draw[0])) : 1;
  if (still && overlay.draw && t >= overlay.draw[0]) drawn = 1;
  if (overlay.out) drawn = Math.min(drawn, 1 - smoothstep((t - overlay.out[0]) / (overlay.out[1] - overlay.out[0])));
  return drawn;
}

// The FEA field on stage at t: how far the colour has swept along the shaft from its fixed end
// (0 to 1) and how strongly it shows (1 while it holds, easing to 0 before the beat ends).
// Outside a beat with a field both are 0: the shaft is its plain solid self.
export function fieldAt(timeline, t, { still = false } = {}) {
  const beat = timeline.beats[beatIndexAt(timeline, t)];
  const field = beat?.field;
  if (!field || t < beat.start || t > beat.end) return { index: -1, sweep: 0, mix: 0 };
  let sweep = smoothstep((t - field.sweep[0]) / (field.sweep[1] - field.sweep[0]));
  if (still && t >= field.sweep[0]) sweep = 1;
  const mix = 1 - smoothstep((t - field.out[0]) / (field.out[1] - field.out[0]));
  return sweep > 0 && mix > 0 ? { index: beat.index, sweep, mix } : { index: -1, sweep: 0, mix: 0 };
}

// Every string shown on stage, with its source field (the test checks them verbatim).
export function stageStrings(tour = STEERING_TOUR) {
  const list = [];
  for (const beat of tour.beats) {
    for (const name of ['title', 'line', 'phoneLine', 'evidence']) if (beat[name]) list.push({ beat: beat.id, field: name, ...beat[name] });
    for (const overlay of beat.overlays || []) {
      if (overlay.label) list.push({ beat: beat.id, field: `overlay:${overlay.kind}`, ...overlay.label });
      for (const tick of overlay.ticks || []) list.push({ beat: beat.id, field: `overlay:${overlay.kind}:tick`, ...tick });
    }
  }
  return list;
}

// ---- Layout: the stage's home framing (frame 0) and its caption zone ----
// The cover and the arrival drawing are contained in the stage (3:2) and then scaled and
// moved so the model's footprint fills the stage calmly; the live camera reproduces the
// same transform at frame 0. Returns { s, tx, ty } for transform-origin 0 0.
export function homeFit(width, height, footprint = STEERING_TOUR.footprint, { fill = 0.86, maxScale = 1.6, aspect = 1.5 } = {}) {
  if (!(width > 0) || !(height > 0)) return { s: 1, tx: 0, ty: 0 };
  const frameHeight = Math.min(width / aspect, height), frameWidth = frameHeight * aspect;
  const left = (width - frameWidth) / 2, top = (height - frameHeight) / 2;
  const boxW = (footprint.x1 - footprint.x0) * frameWidth, boxH = (footprint.y1 - footprint.y0) * frameHeight;
  const s = Math.max(1, Math.min(maxScale, fill * height / boxH, 0.9 * width / boxW));
  const cx = left + (footprint.x0 + footprint.x1) / 2 * frameWidth, cy = top + (footprint.y0 + footprint.y1) / 2 * frameHeight;
  const round = (value) => Math.round(value * 100) / 100;
  return { s: Math.round(s * 1e4) / 1e4, tx: round(width / 2 - s * cx), ty: round(height / 2 - s * cy) };
}

// ---- The section controller: clock, controls, caption and the static list ----
const tours = new WeakMap();
const reducedQuery = () => (typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false, addEventListener() {} });
const escapeHTML = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const two = (value) => String(value).padStart(2, '0');
// A number keeps its unit, and a short parenthesis stays whole, when a caption wraps.
export const keepTogether = (value) => String(value).replace(/(\d) (in|kg|mm|N·m)\b/g, '$1 $2').replace(/\(([^)]{1,16})\)/g, (match) => match.replace(/ /g, ' '));
const ICONS = {
  pause: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3.5v9M11 3.5v9"/></svg>',
  play: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5.5 3.2 12.3 8l-6.8 4.8z"/></svg>',
  replay: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.4 8a4.6 4.6 0 1 0 1.5-3.4"/><path d="M4.6 2.2v2.7h2.7"/></svg>',
};

export function tourFor(section) {
  if (!section) return null;
  return tours.get(section) || mountTour(section);
}

export function mountTour(section) {
  if (!section || tours.has(section)) return tours.get(section) || null;
  const tour = STEERING_TOUR;
  const timeline = buildTimeline(tour);
  const reduced = reducedQuery();
  const events = new AbortController();
  const listen = (node, type, fn, options = {}) => node.addEventListener(type, fn, { ...options, signal: events.signal });
  const stage = section.querySelector('.tour-stage');
  const media = section.querySelector('.card-media');
  const host = section.querySelector('.case-animation-host');
  const caption = section.querySelector('.tour-caption');
  const controls = section.querySelector('.tour-controls');
  const list = section.querySelector('.tour-beats');
  const live = host?.dataset.tourMode !== 'static';
  // Wide stages carry the caption over their left side; narrow and portrait ones put it
  // under the stage (project-model-tour-20261203.css decides; this reads the result).
  let stacked = null;
  const phone = () => {
    if (stacked === null) stacked = !caption || typeof getComputedStyle !== 'function' || getComputedStyle(caption).position !== 'absolute';
    return stacked;
  };

  // The beats as a list: the accessible text of the tour, and the whole story without it.
  if (list) list.innerHTML = timeline.beats.map((beat) => `<li><p class="eyebrow">${two(beat.index + 1)} <span aria-hidden="true">/</span> ${escapeHTML(beat.eyebrow)}</p>` +
    `<h3>${escapeHTML(beat.title.text)}</h3><p>${escapeHTML(beat.line.text)}${beat.evidence ? ` <span class="tour-evidence">${escapeHTML(beat.evidence.text)}</span>` : ''}</p></li>`).join('');
  if (caption) caption.innerHTML = '<p class="tour-eyebrow eyebrow"></p><p class="tour-title"></p><p class="tour-line"><span class="tour-line-text"></span><span class="tour-evidence"></span></p>';
  const captionParts = caption ? [caption.querySelector('.tour-eyebrow'), caption.querySelector('.tour-title'), caption.querySelector('.tour-line')] : [];
  if (controls) {
    controls.innerHTML = `<button type="button" class="tour-toggle" aria-label="Pause the tour" disabled>${ICONS.pause}</button>` +
      `<ol class="tour-markers">${timeline.beats.map((beat) => `<li><button type="button" class="tour-marker" data-beat="${beat.index}" disabled ` +
        `aria-label="Step ${beat.index + 1} of ${timeline.beats.length}: ${escapeHTML(beat.eyebrow)}. ${escapeHTML(beat.title.text)}">${two(beat.index + 1)}</button></li>`).join('')}</ol>` +
      '<button type="button" class="tour-explore" aria-pressed="false" disabled>Explore freely</button>';
  }
  const toggle = controls?.querySelector('.tour-toggle');
  const markers = controls ? [...controls.querySelectorAll('.tour-marker')] : [];
  const explore = controls?.querySelector('.tour-explore');
  const instructions = section.querySelector('#tour-instructions');
  const steps = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][timeline.beats.length] || String(timeline.beats.length);
  const seconds = Math.round(timeline.duration / 5) * 5;

  // ---- clock and state ----
  let t = 0, playing = false, ended = false, ready = false, free = false, disposed = false, failed = !live, lastNow = 0;
  const holds = new Set(); // why the clock is stopped: user, offscreen, hidden, free, waiting
  holds.add('waiting');
  if (reduced.matches) holds.add('user');
  let director = null, startTimer = 0, visible = false, marked = -1, painted = { caption: -2, phone: null };
  section.dataset.tour = 'steering-20261203';
  section.dataset.tourState = failed ? 'static' : 'waiting';

  function setState() {
    const state = failed ? 'static' : !ready ? 'waiting' : free ? 'free' : ended ? 'ended' : playing ? 'playing' : 'paused';
    section.dataset.tourState = state;
    section.classList.toggle('is-free', free);
    section.classList.toggle('is-still', reduced.matches);
    if (toggle) {
      const icon = playing ? 'pause' : ended ? 'replay' : 'play';
      if (toggle.dataset.icon !== icon) { toggle.innerHTML = ICONS[icon]; toggle.dataset.icon = icon; }
      toggle.setAttribute('aria-label', playing ? 'Pause the tour' : ended ? 'Replay the tour' : 'Play the tour');
      toggle.disabled = !ready || free;
      toggle.hidden = reduced.matches;
    }
    markers.forEach((button) => { button.disabled = !ready; });
    if (explore) {
      explore.disabled = !ready;
      explore.setAttribute('aria-pressed', String(free));
      explore.textContent = free ? 'Back to the tour' : 'Explore freely';
    }
    if (instructions) instructions.textContent = failed
      ? `The ${steps} steps of the steering model are listed below.`
      : reduced.matches ? `A guided look at the steering model in ${steps} steps. Choose a numbered step to see each one.`
        : `A self-running tour of the steering model in ${steps} steps, about ${seconds} seconds. Pause, replay, or choose a numbered step; the steps are also listed as text.`;
  }
  function current() { return ended ? -1 : beatIndexAt(timeline, t); }
  function markCurrent() {
    const index = ready ? current() : -1;
    if (index === marked) return;
    marked = index;
    markers.forEach((button, i) => { if (i === index) button.setAttribute('aria-current', 'step'); else button.removeAttribute('aria-current'); });
  }
  function invalidate() { director?.invalidate(); }
  function run() {
    const can = ready && !failed && !holds.size && !ended;
    if (can && !playing) { playing = true; lastNow = 0; invalidate(); }
    else if (!can && playing) { playing = false; lastNow = 0; invalidate(); }
    setState();
  }
  function hold(reason) { holds.add(reason); run(); }
  function release(reason) { holds.delete(reason); run(); }
  function play() {
    if (!ready || failed) return;
    if (ended) { ended = false; t = 0; marked = -1; }
    if (free) setFree(false);
    holds.delete('user');
    run(); invalidate();
  }
  function pause() { hold('user'); }
  function seekBeat(index) {
    const beat = timeline.beats[index];
    if (!beat || !ready) return;
    if (free) setFree(false);
    ended = false;
    t = beat.holdTime;
    holds.add('user');
    marked = -2; markCurrent();
    run(); invalidate();
  }
  function setFree(value) {
    if (!ready || failed || free === Boolean(value)) return;
    free = Boolean(value);
    if (free) holds.add('free'); else holds.delete('free');
    // Back from exploring, the tour waits where it was.
    if (!free) holds.add('user');
    director?.setFree(free);
    run(); invalidate();
  }

  // Advances the clock for a frame the renderer is about to draw. Returns the frame state.
  function frame(now) {
    if (playing) {
      const dt = lastNow ? Math.min(0.1, Math.max(0, (now - lastNow) / 1000)) : 0;
      lastNow = now;
      t = Math.min(timeline.duration, t + dt);
      if (t >= timeline.duration) { t = timeline.duration; ended = true; playing = false; lastNow = 0; setState(); }
    }
    markCurrent();
    // The current step's mark draws out as its beat runs: a quiet clock.
    if (marked >= 0) {
      const beat = timeline.beats[marked];
      markers[marked]?.style.setProperty('--beat', clamp01((t - beat.start) / beat.duration).toFixed(3));
    }
    return { t, playing, ended, free, still: reduced.matches };
  }

  // The caption for t: text set once per beat, opacity and rise every frame.
  function paintCaption(state, anchor) {
    if (!caption) return null;
    const now = captionAt(timeline, state.ended ? -1 : state.t, { still: state.still });
    const narrow = phone();
    if (now.index !== painted.caption || narrow !== painted.phone) {
      painted.caption = now.index; painted.phone = narrow;
      const beat = timeline.beats[now.index];
      captionParts[0].textContent = beat ? `${two(beat.index + 1)} / ${beat.eyebrow}` : '';
      captionParts[1].textContent = beat ? keepTogether(beat.title.text) : '';
      caption.querySelector('.tour-line-text').textContent = beat ? keepTogether((narrow && beat.phoneLine ? beat.phoneLine : beat.line).text) : '';
      caption.querySelector('.tour-evidence').textContent = beat?.evidence ? beat.evidence.text : '';
      caption.dataset.beat = beat ? beat.id : '';
    }
    captionParts.forEach((node, k) => {
      const part = now.parts[k] || { opacity: 0, rise: 0 };
      node.style.opacity = part.opacity.toFixed(3);
      node.style.transform = part.rise ? `translateY(${part.rise.toFixed(2)}px)` : '';
    });
    caption.dataset.visible = String(now.index >= 0 && Math.max(...now.parts.map((part) => part.opacity)) > 0.01);
    return now;
  }

  // ---- inputs: any press or key on the stage pauses; scrolling never does ----
  if (stage) {
    let tap = null;
    listen(stage, 'pointerdown', (event) => {
      if (free) return;
      if (!event.pointerType || event.pointerType === 'mouse') { if (playing) pause(); return; }
      tap = event.isPrimary ? { id: event.pointerId, x: event.clientX, y: event.clientY, at: event.timeStamp } : null;
    }, { passive: true });
    listen(stage, 'pointermove', (event) => { if (tap?.id === event.pointerId && Math.hypot(event.clientX - tap.x, event.clientY - tap.y) > 10) tap = null; }, { passive: true });
    listen(stage, 'pointercancel', () => { tap = null; }, { passive: true });
    listen(stage, 'pointerup', (event) => {
      if (tap?.id !== event.pointerId) return;
      const moved = Math.hypot(event.clientX - tap.x, event.clientY - tap.y) > 10;
      tap = null;
      if (!moved && playing) pause();
    }, { passive: true });
  }
  listen(section, 'keydown', (event) => {
    if (event.key === 'Tab' || event.key === 'Shift' || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.target?.closest?.('.tour-controls')) return;
    if (playing) pause();
  });
  toggle && listen(toggle, 'click', () => { if (playing) pause(); else play(); });
  markers.forEach((button) => listen(button, 'click', () => seekBeat(Number(button.dataset.beat))));
  explore && listen(explore, 'click', () => setFree(!free));

  // Less than half the stage on screen pauses; it resumes from the same time when it is
  // back (unless the visitor paused it). A hidden tab does the same.
  if (stage && typeof IntersectionObserver === 'function') {
    const observer = new IntersectionObserver((entries) => {
      const entry = entries[entries.length - 1];
      visible = entry.isIntersecting && entry.intersectionRatio >= 0.5 - 1e-3;
      if (visible) release('offscreen'); else hold('offscreen');
    }, { threshold: [0, 0.5] });
    observer.observe(stage);
    events.signal.addEventListener('abort', () => observer.disconnect());
  } else visible = true;
  if (!visible) holds.add('offscreen');
  if (stage && typeof ResizeObserver === 'function') {
    const resized = new ResizeObserver(() => { stacked = null; painted.phone = null; invalidate(); });
    resized.observe(stage);
    events.signal.addEventListener('abort', () => resized.disconnect());
  }
  listen(document, 'visibilitychange', () => { if (document.hidden) hold('hidden'); else release('hidden'); });
  listen(window, 'pagehide', () => hold('hidden'));
  listen(window, 'pageshow', (event) => { if (event.persisted) { delete media?.dataset.tourPoster; release('hidden'); } });
  listen(reduced, 'change', () => { if (reduced.matches) { holds.add('user'); if (playing) pause(); } setState(); invalidate(); });

  // Leaving for the homepage: the morph's snapshot of the stage must be the card's own frame
  // (page-transitions-20261027.js names the stage and fits the two snapshots on the plain 3:2
  // cover). Whatever the tour shows, the cover takes the stage unscaled for that snapshot.
  listen(window, 'pageswap', (event) => {
    let to = null;
    try { to = event.activation?.entry?.url ? new URL(event.activation.entry.url, location.href) : null; } catch { to = null; }
    if (!media || !to || to.origin !== location.origin || !/^\/(index\.html)?$/.test(to.pathname)) return;
    media.dataset.tourPoster = '';
  });
  // Arriving by that morph: the cover is its far end, unscaled (CSS, html[data-vt-morph=to-stage]).
  // Until the morph has finished and the cover has eased into the stage's framing (0.7 s), the
  // live canvas stays hidden and the clock waits, so the two framings are never on screen together.
  const root = typeof document === 'object' ? document.documentElement : null;
  if (media && root?.dataset?.vtMorph === 'to-stage' && typeof MutationObserver === 'function') {
    media.dataset.tourSettle = '';
    holds.add('settle');
    let timer = 0;
    const settle = () => { if (!holds.has('settle')) return; clearTimeout(timer); watch.disconnect(); delete media.dataset.tourSettle; release('settle'); };
    const watch = new MutationObserver(() => {
      if (root.dataset.vtMorph === 'to-stage') return;
      watch.disconnect();
      clearTimeout(timer); timer = setTimeout(settle, 8000);
      // The cover's ease is a CSS transition: wait for it to finish (its own clock), if it runs.
      requestAnimationFrame(() => {
        const cover = media.querySelector(':scope > img');
        const ease = cover?.getAnimations?.().find((animation) => animation.transitionProperty === 'transform');
        if (!ease) { settle(); return; }
        ease.finished.then(settle, settle);
      });
    });
    watch.observe(root, { attributes: true, attributeFilter: ['data-vt-morph'] });
    // Whatever happens to the transition, never longer than this (6 s, then 8 s once the morph is over; the ease itself is 0.7 s).
    timer = setTimeout(settle, 6000);
    events.signal.addEventListener('abort', () => { clearTimeout(timer); watch.disconnect(); });
  }
  listen(window, 'studio-project-dispose', () => dispose());
  if (host) listen(host, 'case-tour-fail', () => controller.fail('model'));

  function dispose() {
    if (disposed) return;
    disposed = true;
    clearTimeout(startTimer);
    events.abort();
    director = null;
    playing = false;
  }

  // ---- the renderer's side ----
  const controller = {
    timeline, tour, section, stage, media, host, caption, overlay: section.querySelector('.tour-overlay'),
    get t() { return t; }, get playing() { return playing; }, get ended() { return ended; }, get free() { return free; },
    get still() { return reduced.matches; }, get ready() { return ready; }, phone,
    frame, paintCaption,
    connect(next) { director = next; invalidate(); },
    disconnect(next) { if (director === next) director = null; },
    // The model is on screen (the arrival has ended and the first pose is drawn).
    revealed() {
      if (ready || disposed) return;
      ready = true;
      failed = false;
      delete section.dataset.tourFailure;
      section.dataset.tourReady = 'true';
      // A short look at the whole object before the first move.
      clearTimeout(startTimer);
      startTimer = setTimeout(() => release('waiting'), 350);
      setState(); invalidate();
    },
    fail(reason) {
      if (disposed) return;
      failed = true; ready = false; playing = false;
      section.dataset.tourFailure = reason || 'unavailable';
      setState();
    },
    play, pause, seekBeat, setFree, dispose,
    getState: () => ({ t, duration: timeline.duration, playing, ended, ready, free, failed, still: reduced.matches, visible,
      holds: [...holds], beat: ended ? -1 : beatIndexAt(timeline, t), caption: captionAt(timeline, ended ? -1 : t, { still: reduced.matches }).index }),
  };
  tours.set(section, controller);
  setState();
  // From here on the cover eases into a new framing (the end of a card morph, a resize).
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => requestAnimationFrame(() => { section.dataset.tourEase = ''; }));
  // QA handle (Chrome tests and films).
  if (typeof window === 'object') window.__caseTour = { getState: controller.getState, seekBeat, play, pause, timeline };
  return controller;
}

function mountAll() {
  if (typeof document !== 'object' || !document.querySelectorAll) return;
  document.querySelectorAll('.case-tour[data-tour]').forEach((section) => tourFor(section));
}
if (typeof window === 'object' && typeof document === 'object') {
  window.addEventListener('project-previews-ready', mountAll);
  mountAll();
}
