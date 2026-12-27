// The LiDAR scanner's model tour (seven-tours-20261223), on the shared engine (project-model-tour-20261221.js) and renderer.
// Two chapters: Design (what the scanner has to do, why a gantry, how it drives, homes and stops, its live calibration, its live scan) and
// Fabrication (the frame from its finished pieces, the electronics box and its copper wrap, the finished scanner).
//
// The rig is project-model-tour-scanner-rig-20261223.js; it poses the package assets/studio-motion/scanner-20261223/ and, after the first
// frame, a cardboard ring, a target, a rule and the electronics' boards with their wires (project-model-tour-scanner-circuit-20261224.js). Words on stage are the page's own, each with the field it is read from.
// What is recorded, what is read from photographs and what is schematic: tools/model-tour/scanner-tour/README.md.
import { toolkit } from './project-model-tour-toolkit-20261223.js'; // the beam and the wedge
import { OBJECT, PLOT_VIEW, RASTER, STOPS, errorPlot, rasterKeys, scanPicture, targetKeys, withLive } from './project-model-tour-scanner-live-20261224.js'; // the live calibration and the live scan
import { ASSETS, BACKDROP, BOX, BUILT, FRAME, FRAME_DONE, LEVEL, LENS, RESTING, RIG, RING, WOUND, beamFrom, cad, unitOf } from './project-model-tour-scanner-rig-20261223.js';
import { CIRCUIT_BEAT, CIRCUIT_CHANNELS } from './project-model-tour-scanner-circuit-beat-20261224.js'; // the electronics laid out flat, and the emergency stop
import { GROUP, PACKAGE } from './project-model-tour-scanner-parts-20261223.js'; // the package's parts and their groups (tools/model-tour/scanner-tour/parts.mjs)

const DEG = Math.PI / 180, S = 0.00564567;
const text = (value, source) => Object.freeze({ text: value, source });
// A view from az degrees round the scanner (0 from the front; negative from its left, so that what it scans is to the right in the picture) and el
// degrees up.
const view = (az, el) => ({ dir: [Math.sin(az * DEG) * Math.cos(el * DEG), -Math.cos(az * DEG) * Math.cos(el * DEG), Math.sin(el * DEG)] });
const mm = (...values) => (values.length > 1 ? values.map((n) => n * S) : values[0] * S);
const WORD = 'caseStudyData.scanner.';
// A way made in short jerks with a stop after each: from a place to another in so many of them, from the second t on.
function halting(t, from, to, steps) { return Array.from({ length: steps }, (unused, i) => { const at = t + 0.24 * i, x = from + (to - from) * (i + 1) / steps; return [[+(at + 0.13).toFixed(3), x], [+(at + 0.24).toFixed(3), x]]; }).flat(); }

// ---- parts, by the package's node names ----
const pair = (...names) => names.flatMap((name) => [`${name}_left`, `${name}_right`]);
const WIRES = Object.freeze(['across_wire_red', 'across_wire_brown', 'height_wire_teal', 'height_wire_black', 'fuse_holder', 'fuse_wire', 'stop_wire', 'box_wire_red', 'box_wire_white', 'box_wire_teal', 'box_wire_blue', 'box_wire_black']);
const SLEEVES = Object.freeze(['sleeve_motor', 'sleeve_sensor']);
const HEAD = ['head', 'tilt', 'carriage'], MOVES = ['gantry', 'pulley', 'idler', 'belt', ...HEAD];
const SCANNER = ['base', 'tower_left', 'tower_right', 'rods', 'screw_left', 'screw_right', 'top_left', 'top_right', 'side_left', 'side_right', 'truss', ...MOVES, 'supply', 'stop', 'stop_cap', 'box', 'box_back'];
const FRAME_GROUPS = ['base', 'tower_left', 'tower_right', 'rods', 'screw_left', 'screw_right', 'top_left', 'top_right', 'side_left', 'side_right', 'truss', ...MOVES];

// ---- the channels, beat after beat: each starts from what the one before it left ----
const now = { ...RESTING };
function run(duration, own = {}) {
  const channels = {};
  for (const name of RIG.channels) {
    const keys = [...(own[name] || [])];
    if (!keys.length || keys[0][0] > 0) keys.unshift([0, now[name]]);
    if (keys.at(-1)[0] < duration) keys.push([duration, keys.at(-1)[1]]); // (held to the very end: the next beat's first key stands at the same moment, a step and no ramp)
    channels[name] = keys;
    now[name] = keys.at(-1)[1];
  }
  return channels;
}
// A value set between two beats' pictures, where nobody sees it change.
const set = (value) => [[0, value]];
const CUT = 0.001;

// ---- what is drawn over the model (project-model-tour-toolkit-20261223.js) ----
// The beam: a thin plain line from the lens to what it meets. (The sensor's light cannot be seen; the line carries no value.)
const BEAM = { kind: 'mark', type: 'path', points: ['lens', 'spot'], hide: true, tone: 'blue', weight: 1.5 };
const beam = (draw, out) => ({ ...BEAM, draw, out });

// ---- where one beat's camera hands over to the next one's ----
const FIELD = [cad([RING.x - 60, 0, RING.z + 4]), cad([RING.x + 60, 170, RING.z + 4]), cad([LENS[0] + 106, LENS[1], BACKDROP])]; // the ring's corners, for framing before it is there
const SLEEVE = cad([-24, 47, -34]); // how far out the motor's cable sleeve hangs
// The calibration, square to the rule and without a lens, so that the plot's axis can lie along it: the scanner, the rule and the target's whole
// way to 165 cm (a phone starts nearer, with 65 cm of it). `wide` millimetres across; its lower edge is just under the floor.
const alongRule = (middle, wide, high) => ({ ...view(-97, 7), aim: cad([254.5, high / 2 - 65, middle]), span: mm(wide, high), margin: 1, lens: 0 });
const RULED = { ...alongRule(935, 2160, 1020), phone: alongRule(935, 2160, 2160 / PLOT_VIEW) }, NEAR = { ...alongRule(935, 2160, 1020), phone: alongRule(376, 1050, 1050 / PLOT_VIEW) };
// The live scan, seen from the scanner's own side of the object, so that left and right are the picture's, and far enough round it that the object and the
// beam's last part stay clear of the crossing motor all the way up; and the object as the sensor sees it, whole.
const SCANNED = { aim: cad([199.5, 151, 201]), span: mm(530, 490), margin: 1, lens: 14, phone: { ...view(-126, 11), aim: cad([204, 154, 204.5]), span: mm(530, 440) } };
const FACED = { ...view(-172, 5), aim: cad([OBJECT.x, 88, OBJECT.z]), span: mm(150, 208), margin: 1, lens: 10, phone: { aim: cad([OBJECT.x, 90, OBJECT.z]), span: mm(150, 212) } };
const JOIN = Object.freeze({
  goal: { ...view(-14, 18), fit: 'all', at: [0.1], margin: 1.06, lens: 12 },
  servo: { ...view(-62, 15), fit: SCANNER, at: [4], points: [...FIELD, SLEEVE], margin: 1.05, lens: 12, phone: { ...view(-76, 14) } },
  drive: { ...view(-30, 42), fit: [...SCANNER, 'target'], points: [SLEEVE], at: [2.4], margin: 1.04, lens: 12, phone: { ...view(-58, 34) } },
  homing: { ...view(-20, 15), fit: FRAME_GROUPS, points: [SLEEVE], at: [0.1], margin: 1.04, lens: 14 },
  stop: { ...view(-18, 17), aim: cad([80, 95, 150]), span: mm(290, 182), margin: 1.08, lens: 14, phoneSpan: mm(262, 230), phoneShift: mm(24, 0) },
  calibration: { ...view(-118, 46), aim: cad([240, 140, 95]), span: mm(660, 470), margin: 1.04, lens: 14, phoneSpan: mm(560, 560) }, // (all of the scanner)
  raster: { ...view(-126, 18), ...SCANNED },
  box: { ...view(48, 20), fit: SCANNER, at: [0.1], margin: 1.08, lens: 13 },
  status: { ...view(106, 23), fit: SCANNER, at: [0.1], margin: 1.08, lens: 13 },
});

const RESULT = {
  id: 'result', eyebrow: 'Result',
  title: text('Cartesian scan coordinates', `${WORD}chapters[0].title`),
  line: text('2,206 paired readings captured over a 140 × 165 mm region.', `${WORD}engineering.checks[1][2]`),
  leader: null, duration: 9, travel: [0.2, 1.7], caption: [1.4, 8.1], hold: 4.2,
  camera: { early: true, ...view(6, 19), fit: 'all', at: [4], margin: 1.04, lens: 12,
    path: [
      { t: 1.7, ...view(18, 21), at: [3.6], margin: 1.05, lens: 8 },
      { t: 4.6, ...view(2, 19), at: [4], margin: 1.04 },
      { t: 9, ...JOIN.goal, at: [8.9] },
    ] },
  pose: [], lines: [], clear: [{ parts: [...WIRES, ...SLEEVES], out: [0.15, 0.5], in: [7.6, 8.1] }],
  channels: run(9, { open: [[0, 0], [0.5, 0], [2.9, 1, 'steady'], [5.0, 1], [7.6, 0, 'steady']] }),
};

const GOAL = {
  id: 'goal', eyebrow: 'Goal',
  title: text('Usable reconstruction', `${WORD}engineering.checks[2][0]`),
  line: text('Reconstruct an object’s geometry by pairing each LiDAR distance reading with a known scanner position.', `${WORD}engineering.goal`),
  leader: null, duration: 6.5, travel: [0, CUT], caption: [0.9, 5.7], hold: 3.3,
  camera: { ...JOIN.servo,
    path: [{ t: CUT, ...JOIN.goal }, { t: 1.7, ...JOIN.servo }, { t: 6.5, ...JOIN.servo, ...view(-57, 17), phone: { ...view(-73, 16) } }] },
  pose: [], lines: [],
  channels: run(6.5, { ring: set(1), ringIn: [[0, 0], [0.9, 0], [2.1, 1]], tilt: [[0, 0], [0.4, 0], [1.3, LEVEL]], lift: [[0, 0], [0.3, 0], [1.6, 4]],
    across: [[0, 0], [0.3, 0], [1.9, 106], [3.7, 106], [4.4, 84], [5.2, 84], [5.9, 106]] }),
  overlays: [beam([2.0, 2.6], [6.0, 6.4])],
};

const SERVO = {
  id: 'servo', eyebrow: 'Decision',
  title: text('Servo pan/tilt', 'caseStudySupplements.scanner.sections[2].items[1].value'),
  line: text('Replaced a less accurate servo pan/tilt concept with a gantry for repeatable scan coordinates.', 'projectData.scanner.highlights[4]'),
  leader: null, duration: 8, travel: [0, CUT], caption: [0.9, 6.9], hold: 3.0,
  camera: { ...JOIN.drive,
    path: [{ t: CUT, ...JOIN.servo, ...view(-57, 17), at: [0.1], phone: { ...view(-73, 16) } }, { t: 1.7, ...JOIN.drive }, { t: 8, ...JOIN.drive, ...view(-26, 40), phone: { ...view(-54, 32) } }] },
  pose: [], lines: [],
  // (the flat card takes the ring's place at the same distance; the separate pieces come and go with their own channel, which every surface
  // of theirs follows)
  channels: run(8, { ring: [[0, 1], [0.1, 1], [0.6, 0]], target: [[0, 0], [0.6, 0], [1.2, 1]], targetAt: set(300),
    across: [[0, 106], [0.1, 106], [1.4, 60], [4.7, 60], [5.3, 20], [7.3, 104, 'steady']], pan: [[0, 0], [1.9, 0], [2.6, 12], [4.0, 12], [4.6, 0]] }),
  overlays: [
    beam([1.3, 1.7], [7.4, 7.8]),
    // (how far the beam is off when the head turns by a little more than ten degrees)
    { kind: 'mark', type: 'wedge', at: 'lens', from: 'straight', to: 'spot', tone: 'blue', label: text('>10°', null), draw: [2.1, 2.6], out: [4.0, 4.4] },
    // (and moved sideways it stays parallel: the lines it leaves behind)
    { kind: 'mark', type: 'path', hide: true, tone: 'quiet', items: [[60, 5.0], [20, 5.4]].map(([across, at]) => ({ points: beamFrom(across, 4, 512), draw: [at, at + 0.3], out: [7.4, 7.8] })), draw: [5.0, 5.7], out: [7.4, 7.8] },
  ],
};

const DRIVE = {
  id: 'drive', eyebrow: 'Drive',
  title: text('Gantry transmission', 'caseStudySupplements.scanner.sections[0].items[0].label'),
  line: text('Dual lead screws drive Y; a belt-driven carriage controls X.', `${WORD}chapters[0].note`),
  leader: null, duration: 8, travel: [0, CUT], caption: [0.9, 7.0], hold: 3.4,
  camera: { ...view(-28, 13), aim: cad([62, 135, 155]), span: mm(300, 238), lens: 16,
    path: [
      { t: CUT, ...JOIN.drive, ...view(-26, 40), at: [0.1], phone: { ...view(-54, 32) } },
      { t: 1.7, ...view(-30, 13), aim: cad([62, 135, 155]), span: mm(300, 238), lens: 16, phoneSpan: mm(210, 260) },
      { t: 4.0, ...view(-25, 13), aim: cad([64, 150, 155]), span: mm(300, 240), lens: 16, phoneSpan: mm(210, 260) },
      { t: 5.8, ...view(-22, 15), fit: FRAME_GROUPS, points: [SLEEVE], at: [6], margin: 1.04, lens: 14 },
      { t: 8, ...JOIN.homing, at: [7.9] },
    ] },
  pose: [], lines: [],
  channels: run(8, { target: [[0, 1], [0.6, 0]], targetAt: set(300), lift: [[0, 4], [0.05, 4], [1.3, -34], [1.6, -34], [4.6, 22, 'steady']], across: [[0, 104], [0.1, 104], [1.4, 0], [4.7, 0], [6.6, 112]] }),
};

const axisMark = (name, from, to, side, at) => ({ kind: 'mark', type: 'path', points: [from, to], tone: 'leader', casing: 2, labelAt: 'end', label: text(name, `${WORD}chapters[2].paragraphs[0]`), side, draw: [at, at + 0.4], out: [6.8, 7.2] });
const HOMING = {
  id: 'homing', eyebrow: 'Homing',
  title: text('Repeatable scan coordinates', `${WORD}engineering.checks[1][0]`),
  line: text('At start-up, Y homes to its limit switch first, then X, which sets the scan origin.', 'caseStudySupplements.scanner.sections[1].items[2].value'),
  leader: null, duration: 7.5, travel: [0, CUT], caption: [0.7, 6.8], hold: 6.0,
  camera: { ...JOIN.stop,
    path: [{ t: CUT, ...JOIN.homing }, { t: 2.6, ...JOIN.stop, ...view(-25, 16) }, { t: 5.0, ...JOIN.stop, ...view(-20, 17) }, { t: 7.5, ...JOIN.stop }] },
  pose: [], lines: [],
  channels: run(7.5, { lift: [[0, 22], [0.2, 22], [3.1, -88]], across: [[0, 112], [3.4, 112], [5.2, 2.4]] }),
  overlays: [
    // (each switch by its axis, once it is reached)
    axisMark('Y', cad([24, 94, 143]), cad([-26, 94, 143]), 'left', 2.7), axisMark('X', cad([118, 76, 180]), cad([124, 32, 196]), 'below', 4.8),
    // (the origin: where the beam stands when both axes are home)
    { kind: 'mark', type: 'path', points: ['lens', 'origin'], hide: true, tone: 'blue', weight: 1.5, draw: [5.2, 5.5], out: [6.8, 7.2] },
    { kind: 'mark', type: 'point', at: 'origin', tone: 'blue', label: text('Origin', null), draw: [5.4, 5.8], out: [6.8, 7.2] },
  ],
};

const CIRCUIT = { ...CIRCUIT_BEAT, channels: run(CIRCUIT_BEAT.duration, CIRCUIT_CHANNELS) }; // (here and not further up: `run` starts from where the beat before ends)

// The target steps away from the sensor, to each distance of the published plot; the plot's marks come up over it, stop by stop.
const STANDS = [[0, 0], [0.5, 0], [1.2, 1], [10.8, 1], [11.4, 0]];
const CALIBRATION = {
  id: 'calibration', eyebrow: 'Calibration',
  title: text('Distance calibration and working range', `${WORD}chapters[1].title`),
  line: text('Calibration reduced percentage error across the measured range, most of all below 30 cm, and after calibration the error was below 3% beyond 30 cm.', 'caseStudySupplements.scanner.sections[2].items[2].value'),
  phoneLine: text('Below roughly 3% distance error in the stable range beyond about 30 cm.', `${WORD}engineering.checks[0][2]`),
  evidence: text('Measured calibration', `${WORD}engineering.checks[0][3]`),
  leader: null, duration: 11.5, travel: [0, CUT], fade: [0.7, 1.5], caption: [1.1, 10.9], hold: 10.2, // (the machine has just come back whole: it stands for a second before it goes pale)
  camera: { ...RULED, panel: 'errors',
    path: [{ t: CUT, ...JOIN.calibration, ...view(-126, 44), panel: null }, { t: 1.7, ...NEAR, stop: true }, { t: 5.5, ...NEAR, stop: true }, { t: 7.4, ...RULED, stop: true }, { t: 11.5, ...RULED }] },
  overlays: [beam([1.5, 1.9], [10.5, 10.9]), errorPlot([1.5, 2.3], [10.9, 11.4])],
  pose: [], lines: [{ names: PACKAGE.filter((name) => !HEAD.includes(GROUP[name])) }],
  channels: run(11.5, { press: [[0, 1], [0.4, 0]], lift: [[0, -14], [0.1, -14], [1.4, -30]], across: [[0, 100], [0.1, 100], [1.4, 60]], target: STANDS, rule: STANDS, targetAt: [[0, 10 * STOPS[0].distance], ...targetKeys()] }),
};

// The live scan and what is made of it are one scene in two beats: the scanner crosses, steps up and crosses back while the picture grows beside it;
// then the scanner goes, the view turns to the object as the sensor saw it, and the cells melt into the smoothed surface.
const ROWS = rasterKeys();
const RASTER_BEAT = {
  id: 'raster', eyebrow: 'Scan',
  title: text('Integrated scan', `${WORD}engineering.checks[1][3]`),
  line: text('Raster motion pairs each distance reading with carriage position to plot the object’s digital outline.', 'projectData.scanner.details[0].points[1]'),
  leader: null, duration: 11.5, travel: [0, CUT], fade: [0, 0.8], caption: [0.9, 10.8], hold: 10.3,
  camera: { ...JOIN.raster, panel: 'scan', path: [{ t: CUT, ...RULED, panel: 'errors' }, { t: 1.3, ...SCANNED, ...view(-129, 16) }, { t: 11.5, ...JOIN.raster }] },
  pose: [], lines: [],
  channels: run(11.5, { object: [[0, 0], [0.1, 0], [0.7, 1]], across: [[0, 60], [0.1, 60], [1.45, ROWS.across[0][1]], ...ROWS.across], lift: [[0, -30], [0.1, -30], [1.45, ROWS.lift[0][1]], ...ROWS.lift], scan: [[0, -0.04], ...ROWS.scan] }),
  overlays: [{ ...BEAM, points: ['lens', 'plane'], draw: [1.2, 1.6], out: [ROWS.end, ROWS.end + 0.4] }, scanPicture([0.5, 1.0], null)],
};

const RECONSTRUCTION = {
  id: 'reconstruction', eyebrow: 'Result data',
  title: text('Measured samples and reconstruction', `${WORD}chapters[3].title`),
  line: text('The scan reconstructs the test object’s outline; the interpolated 300 × 300 grid does not increase the number of measurements.', 'caseStudySupplements.scanner.sections[2].items[5].value'),
  phoneLine: text('The scan reconstructs the test object’s outline.', `${WORD}engineering.checks[2][2]`),
  evidence: text('Processed measurement', `${WORD}engineering.checks[2][3]`),
  leader: null, duration: 8, travel: [0, CUT], caption: [0.8, 7.2], hold: 5.0,
  camera: { ...FACED, panel: 'picture', path: [{ t: CUT, ...JOIN.raster, panel: 'scan' }, { t: 2.0, ...FACED }, { t: 8, ...FACED }] },
  overlays: [scanPicture(null, [7.4, 7.98], { moves: [0.1, 1.9], melt: [1.9, 3.7] })],
  pose: [], lines: [], clear: [{ parts: PACKAGE, out: [0.05, 0.6], dissolve: true }],
  channels: run(8, { object: [[0, 1], [7.4, 1], [7.98, 0]], across: [[0, now.across], [6, now.across], [6.001, 0]], lift: [[0, now.lift], [6, now.lift], [6.001, 0]], scan: [[0, RASTER.rows], [7.9, RASTER.rows], [7.901, 0]] }),
};

// ---- Fabrication ----
// A making beat's pieces come in as a grain of their own solid material, within a quarter of a second, on their way: never see-through.
const unitParts = (unit) => PACKAGE.filter((name) => unitOf(name, GROUP[name]) === unit);
const appear = (table, offset, length = 0.25) => Object.entries(table).filter(([unit]) => unit !== 'base').map(([unit, { at }]) => ({ parts: unitParts(unit), out: [-0.2, -0.1], in: [at[0] + offset, at[0] + offset + length], dissolve: true }));
const FRAME_FROM = 0.3; // the beat's second at which the frame's clock is at 0
const ABOVE = [cad([244, 440, 150])]; // room over the frame for what comes down
const FRAME_BEAT = {
  id: 'frame', eyebrow: 'Frame',
  title: text('Dual M8 lead screws and guide rods', 'projectData.scanner.details[3].points[0]'),
  line: text('The side plates and the top frame are acrylic.', 'caseStudySupplements.scanner.sections[0].items[6].value'),
  leader: null, duration: 10.2, travel: [0, CUT], caption: [1.0, 9.6], hold: 6.7,
  camera: { ...view(8, 20), fit: FRAME_GROUPS, at: [9.6], margin: 1.02, lens: 14,
    path: [
      { t: CUT, ...view(26, 24), aim: cad([215, 70, 110]), span: mm(520, 230), margin: 1.03, lens: 14 },
      { t: 1.15, ...view(38, 20), aim: cad([96, 72, 135]), span: mm(300, 178), margin: 1, lens: 16, phoneSpan: mm(230, 260) }, // one tower, and its bolts
      { t: 1.9, ...view(41, 19), aim: cad([98, 80, 130]), span: mm(300, 200), margin: 1, lens: 16, phoneSpan: mm(230, 270) },
      { t: 2.7, ...view(60, 16), aim: cad([110, 170, 100]), span: mm(420, 360), margin: 1, lens: 15, phone: { aim: cad([110, 122, 100]), span: mm(290, 490) } }, // its side plate, from the inside, where its screws are
      { t: 4.7, ...view(20, 19), fit: FRAME_GROUPS, at: [9.6], points: ABOVE, margin: 1.02, lens: 14 },
      { t: 5.9, ...view(12, 14), aim: cad([200, 282, 150]), span: mm(430, 240), margin: 1, lens: 15, phone: { aim: cad([212, 200, 150]), span: mm(400, 480) } }, // the nuts on their lead screws
      { t: 7.1, ...view(13, 16), aim: cad([215, 250, 150]), span: mm(450, 260), margin: 1, lens: 15, phone: { aim: cad([215, 195, 150]), span: mm(420, 480) } },
      { t: 8.6, ...view(10, 20), fit: FRAME_GROUPS, at: [9.6], margin: 1.02, lens: 14 },
      { t: 10.2, ...view(6, 19), fit: FRAME_GROUPS, at: [9.6], margin: 1.02, lens: 14 },
    ] },
  pose: [], lines: [], clear: [...appear(FRAME, FRAME_FROM), { parts: unitParts('base'), out: [-0.2, -0.1], in: [0, 0.25], dissolve: true }],
  // (the gantry comes down on the ends of the lead screws, and they take it down as they turn)
  channels: run(10.2, { frame: [[0, -FRAME_FROM], [FRAME_DONE + FRAME_FROM, FRAME_DONE, 'steady'], [FRAME_DONE + FRAME_FROM + 0.0005, BUILT]], box: set(-1), wrap: set(0), tilt: set(0),
    lift: [[0, WOUND], [FRAME.gantry.at[1] + FRAME_FROM, WOUND], [FRAME.gantry.at[1] + FRAME_FROM + 0.4, WOUND - 8.4, 'start'], [8.2, 14.8, 'steady'], [9.38, -10, 'stop']], across: set(60) }),
};

// The two horizontal rods, one of them out of parallel. The lines over them are exaggerated, their angle is no measured one; so is the carriage's
// halting way near both ends (README, "Schematic").
const RODS = { low: 211.7, high: 254.9, z: 146.5, from: 144, to: 386, out: 7 };
const skew = (x) => RODS.high + RODS.out * (1 - 2 * (x - RODS.from) / (RODS.to - RODS.from));
const rodLine = (y, more) => ({ kind: 'mark', type: 'path', on: 'cross_rod_low', points: [RODS.from, RODS.to].map((x) => cad([x, y(x), RODS.z])), ...more });
const rodGap = (x) => ({ from: cad([x, RODS.low, RODS.z]), to: cad([x, skew(x), RODS.z]) });
const TOLERANCE = {
  id: 'tolerance', eyebrow: 'Tolerance',
  title: text('X axis ran unevenly near both ends of travel', 'caseStudySupplements.scanner.sections[2].items[6].value'),
  line: text('The team traced it to the two horizontal M8 guide rods being slightly out of parallel because of 3D-printing tolerances.', 'caseStudySupplements.scanner.sections[2].items[6].value'),
  phoneLine: text('Guide rods being slightly out of parallel because of 3D-printing tolerances.', 'caseStudySupplements.scanner.sections[2].items[6].value'),
  leader: null, duration: 6.8, travel: [0, CUT], caption: [0.9, 6.3], hold: 3.6,
  camera: { ...view(1, 9), aim: cad([244, 222, 146]), span: mm(430, 190), margin: 1, lens: 14, phoneSpan: mm(400, 200),
    path: [
      { t: CUT, ...view(6, 19), fit: FRAME_GROUPS, at: [0.1], margin: 1.02, lens: 14 },
      { t: 1.4, ...view(2, 10), aim: cad([244, 222, 146]), span: mm(430, 190), margin: 1, lens: 14, phoneSpan: mm(400, 200) },
      { t: 5.5, ...view(0, 8), aim: cad([244, 222, 146]), span: mm(430, 190), margin: 1, lens: 14, phoneSpan: mm(400, 200) },
      { t: 6.8, ...JOIN.box, ...view(24, 21), at: [6.7] },
    ] },
  pose: [], lines: [],
  channels: run(6.8, { across: [[0, 60], [0.6, 60], [1.4, 24, 'start'], ...halting(1.4, 24, 0, 5), [3.8, 140], ...halting(3.8, 140, 166, 5)] }),
  overlays: [
    rodLine(() => RODS.low, { tone: 'quiet', draw: [1.5, 2.1], out: [5.5, 5.9] }), rodLine(skew, { tone: 'blue', weight: 2, draw: [1.8, 2.4], out: [5.5, 5.9] }),
    { kind: 'mark', type: 'length', on: 'cross_rod_low', items: [rodGap(RODS.from + 6), rodGap(RODS.to - 6)], tone: 'blue', draw: [2.3, 2.9], out: [5.5, 5.9] },
  ],
};

const BOX_FROM = 0.9;
const BOX_PARTS = ['box', 'foil_front', 'foil_left', 'foil_right', 'box_back', 'sleeve_sensor'];
const BOX_BEAT = {
  id: 'box', eyebrow: 'Electronics',
  title: text('Electrical and EMI control', 'projectData.scanner.details[2].title'),
  line: text('Wrapped the PETG enclosure in copper foil as shielding, and shielded the LiDAR wiring, to reduce power-supply and motor noise.', 'projectData.scanner.details[2].points[2]'),
  leader: null, duration: 9.5, travel: [0, CUT], fade: [0, 0.8], caption: [1.0, 8.7], hold: 7.6,
  camera: { ...view(128, 30), aim: cad([300, 100, -15]), span: mm(560, 300), lens: 13,
    path: [
      { t: CUT, ...JOIN.box, ...view(24, 21) },
      { t: 2.0, ...view(134, 30), aim: cad([300, 100, -15]), span: mm(560, 300), phone: { aim: cad([246, 85, -120]), span: mm(420, 380) } }, // (the boards come in from the side; a phone goes near them)
      { t: 6.6, ...view(124, 32), aim: cad([300, 100, -10]), span: mm(560, 300), phone: { aim: cad([262, 90, -95]), span: mm(440, 380) } },
      { t: 9.5, ...JOIN.status, at: [9.4] },
    ] },
  pose: [], lines: [{ names: PACKAGE.filter((name) => !BOX_PARTS.includes(GROUP[name])) }], clear: appear(BOX, BOX_FROM, 0.35), // (a sheet of foil and the inner face it is seen from come together)
  channels: run(9.5, { box: [[0, -BOX_FROM], [9.2, 9.2 - BOX_FROM, 'steady']], board: set(1), across: [[0, 166], [0.2, 166], [1.8, 96]], lift: [[0, -10], [0.2, -10], [1.8, 30]], wrap: [[0, 0], [8.3, 0], [9.4, 1]] }),
};

const STATUS = {
  id: 'status', eyebrow: 'Status',
  title: text('Built and demonstrated end to end in two weeks', `${WORD}summary[2][1]`),
  line: text('Full point-cloud accuracy has not been independently checked.', `${WORD}summary[2][1]`),
  leader: null, duration: 8.5, travel: [0, CUT], fade: [0, 0.8], caption: [1.5, 7.4], hold: 5.0,
  camera: { ...view(40, 22), fit: 'all', at: [4], margin: 1.1, lens: 10,
    path: [{ t: CUT, ...JOIN.status }, { t: 3.0, ...view(48, 23), fit: 'all', at: [4], margin: 1.12, lens: 11 }, { t: 6.4, ...view(33, 23), fit: 'all', at: [4], margin: 1.12, lens: 8 }] },
  returnHome: [6.2, 8.2],
  pose: [], lines: [], clear: [{ parts: [...WIRES, 'sleeve_motor'], out: [-0.2, -0.1], in: [0.3, 1.2] }],
  channels: run(8.5, { board: set(0), box: set(BUILT), lift: [[0, 30], [0.8, 30], [3.5, -88], [5.0, -88], [7.0, 0]], across: [[0, 96], [3.6, 96], [4.9, 2.4], [5.2, 2.4], [6.2, 60], [7.2, 0]] }),
};

const DESIGN = [RESULT, GOAL, SERVO, DRIVE, HOMING, CIRCUIT, CALIBRATION, RASTER_BEAT, RECONSTRUCTION], FABRICATION = [FRAME_BEAT, TOLERANCE, BOX_BEAT, STATUS];
export const TOUR = Object.freeze({
  key: 'scanner', id: 'scanner-20261223', subject: 'LiDAR scanner', title: 'LiDAR Scanner',
  sourceMotion: false, rig: RIG, toolkit: withLive(toolkit), assets: ASSETS, parts: {},
  footprint: Object.freeze({ x0: 0.2272, x1: 0.7717, y0: 0.1283, y1: 0.8758 }),
  chapters: Object.freeze([{ id: 'design', label: 'Design', from: 0 }, { id: 'fabrication', label: 'Fabrication', from: DESIGN.length }]),
  beats: Object.freeze([...DESIGN, ...FABRICATION]),
});
