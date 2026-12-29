// The material tests' model tour (new-tours-20261225), on the shared engine (project-model-tour-20261221.js) and renderer. Two chapters: Tension (the
// fabric's three directions, the cut, the gauge length, each strip and the film pulled beside its own measured curve) and Bending (the bamboo rods in
// three-point bending, past failure, and where the numbers go).
//
// The rig is project-model-tour-materialTest-rig-20261227.js, the live charts …-chart-20261227.js, the records …-data-20261227.js. A specimen's shape and
// its curve both read the crosshead's place (channel `lift`). Words on stage are the page's own, each with the field it is read from.
// What is recorded and what is reconstruction: tools/model-tour/material-tour/README.md.
import { toolkit } from './project-model-tour-toolkit-20261223.js';
import { POLAR, tests, withTests } from './project-model-tour-materialTest-chart-20261227.js';
import { ASSETS, BODY_AT, BODY_PARTS, NOSE_DOWN, RESTING, RIG, S, TURN, toModel } from './project-model-tour-materialTest-rig-20261227.js';
import { CALIPER, FIXTURE, JAW, ROD, SPAN, TABLE } from './project-model-tour-materialTest-setup-20261227.js';
import { LEAD_ROD, TOUCH } from './project-model-tour-materialTest-shapes-20261227.js';
import { SPECIMENS } from './project-model-tour-materialTest-data-20261227.js';

const DEG = Math.PI / 180, CUT = 0.001, WORD = 'caseStudyData.materialTest.', EXTRA = 'caseStudySupplements.materialTest.sections';
const text = (value, source) => Object.freeze({ text: value, source });
const view = (az, el) => ({ dir: [Math.sin(az * DEG) * Math.cos(el * DEG), -Math.cos(az * DEG) * Math.cos(el * DEG), Math.sin(el * DEG)] });
const mm = (...values) => values.map((n) => n * S);
// A picture: from az and el degrees, about a point (mm), so wide and high (mm); a phone's own.
const shot = (az, el, at, w, h, phone = null, more = {}) => ({ ...view(az, el), aim: toModel(at), span: mm(w, h), margin: 1, lens: 14, ...more, ...(phone ? { phone: { ...(phone.az === undefined ? {} : view(phone.az, phone.el)), aim: toModel(phone.at || at), span: mm(phone.w, phone.h) } } : {}) });

// ---- the package's parts ----
const GRIPS = ['lower_collar', 'lower_grip', 'lower_jaws', 'upper_link', 'upper_grip', 'upper_jaws'], REST = ['base', 'column', 'crosshead', 'bed', 'lower_adapter', 'load_cell'];
// every node of the package: a part's further materials are nodes of their own, \"part: material\"
const NODES = Object.freeze(['base', 'base: rubber', 'base: panel', 'base: yellow', 'base: red', 'base: green', 'column', 'column: bellows', 'column: aluminum', 'column: shade', 'column: yellow', 'column: rubber', 'bed', 'bed: steel', 'bed: shade', 'lower_adapter', 'lower_adapter: shade', 'lower_collar', 'lower_collar: blackSteel', 'lower_collar: shade', 'lower_grip', 'lower_grip: nickelSide', 'lower_grip: steel', 'lower_grip: plate', 'lower_grip: blackSteel', 'lower_grip: shade', 'lower_jaws', 'lower_jaws: steel', 'lower_jaws: spring', 'lower_jaws: shade', 'crosshead', 'crosshead: cable', 'crosshead: steel', 'load_cell', 'load_cell: black', 'upper_link', 'upper_link: steel', 'upper_link: blackSteel', 'upper_link: shade', 'upper_grip', 'upper_grip: nickelSide', 'upper_grip: steel', 'upper_grip: plate', 'upper_grip: blackSteel', 'upper_grip: shade', 'upper_jaws', 'upper_jaws: steel', 'upper_jaws: spring', 'upper_jaws: shade', 'strip']);
const nodes = (...parts) => NODES.filter((name) => parts.includes(name.split(':')[0]));
const MACHINE = nodes(...GRIPS, ...REST), HELD = nodes(...GRIPS), GONE = [-0.2, -0.1], BEHIND = nodes('column', 'crosshead', 'base'), UNDER = nodes('bed', 'lower_adapter', 'lower_collar'), CELL = nodes('load_cell'); // (behind a chart the frame goes white: grips and specimen stand alone beside their curve)
const alone = (...also) => ({ parts: [...new Set([...BEHIND, ...UNDER, ...also])], out: GONE });

// ---- the channels, beat after beat: each starts from what the one before it left ----
const now = { ...RESTING };
function run(duration, own = {}) {
  const channels = {};
  for (const name of RIG.channels) {
    const keys = [...(own[name] || [])];
    if (!keys.length || keys[0][0] > 0) keys.unshift([0, now[name]]);
    if (keys.at(-1)[0] < duration) keys.push([duration, keys.at(-1)[1]]);
    channels[name] = keys; now[name] = keys.at(-1)[1];
  }
  return channels;
}
const set = (value) => [[0, value]], from = (t, a, u, b) => [[0, a], [t, a], [u, b]], steady = (t, a, u, b) => [[0, a], [t, a], [u, b, 'steady']];
// A change nobody sees: at the moment t, in a hundredth of a second.
const at = (t, a, b) => [[0, a], [t, a], [t + 0.01, b, 'steady']];

// ---- the pictures ----
const BENCH = shot(0, 62, [0, TABLE, -62], 300, 252, { at: [0, TABLE, -62], w: 214, h: 252 }, { lens: 7 });
const CUTTING = shot(-22, 36, [-4, TABLE + 10, -30], 566, 270, { az: -34, el: 38, at: [-12, TABLE + 10, -24], w: 526, h: 300 });
const GAUGED = shot(58, 9, [6, 512, 22], 300, 292, { w: 236, h: 290 });
const PULL = shot(56, 8, [0, 492, 0], 210, 232, { at: [0, 460, 0], w: 214, h: 262 }), PULLED = shot(50, 8, [0, 494, 0], 206, 226, { at: [0, 463, 0], w: 210, h: 262 });
const FILM_NEAR = shot(62, 6, [0, 496, 0], 210, 236, { at: [0, 460, 0], w: 224, h: 262 }), FILM_FAR = shot(56, 6, [0, 586, 0], 330, 420, { at: [0, 552, 0], w: 420, h: 446 });
const FIXED = shot(30, 15, [0, 392, 0], 330, 262, { w: 236, h: 262 }), NEAR = shot(44, 11, [0, 356, 0], 222, 150, { w: 222, h: 130 }), BROKEN = shot(38, 4, [0, 368, 0], 214, 150, { w: 216, h: 130 }), WIDE = { panel: 'tests', panelShare: 0.44 };
const VINE = shot(-28, 16, [0, BODY_AT, 0], 420, 240, { w: 300, h: 220 });

// Tension
const WHOLE = shot(44, 11, [0, 690, 0], 660, 1520, { w: 760, h: 1500 }), CLOSE = shot(52, 9, [0, 490, 0], 250, 236, { w: 200, h: 262 });
const FILMS = ['film', 'film: filmEdge'];
const RESULT = {
  id: 'result', eyebrow: 'Result',
  title: text('Material inputs for deformation modeling', `${WORD}chapters[0].title`),
  line: text('30 membrane specimens and 11 bamboo rods.', `${WORD}summary[1][1]`),
  leader: null, duration: 7.5, travel: [0.2, 1.6], caption: [1.2, 6.9], hold: 6.0,
  camera: { early: true, ...CLOSE, path: [{ t: 1.4, ...WHOLE }, { t: 2.2, ...WHOLE }, { t: 3.9, ...CLOSE }, { t: 7.5, ...CLOSE, ...view(47, 9) }] },
  // (the cover's film goes, the first fabric strip comes in, and the frame leaves as the strip comes near)
  pose: [], lines: [], clear: [{ parts: FILMS, out: [0.5, 1.1] }, { parts: ['strip'], in: [1.15, 1.8] }, { parts: BEHIND, out: [2.8, 3.6] }],
  channels: run(7.5, { cover: from(0.5, 1, 1.15, 0), strip: at(1.13, 0, 1), there: [[0, 1], [1.11, 1], [1.12, 0, 'steady'], [1.15, 0], [1.8, 1]], named: from(1.5, 0, 2.2, 1), lift: steady(3.7, 0, 6.4, 20) }),
};
const DIRECTIONS = {
  id: 'directions', eyebrow: 'Requirements',
  title: text('Fabric directionality', 'caseStudySupplements.materialTest.sections[4].items[0].value'),
  line: text('TPU-coated woven fabric required MD, TD, and 45° specimens.', 'caseStudySupplements.materialTest.sections[4].items[1].value'),
  leader: null, duration: 6, travel: [0, 1.7], caption: [0.9, 5.4], hold: 4.8,
  // (the strip just pulled slides out of the jaws and lies down where it was cut from; the cloth comes in under it)
  camera: { ...BENCH, path: [{ t: 1.2, ...BENCH }, { t: 6, ...BENCH, ...view(-4, 60) }] },
  pose: [], lines: [], clear: [{ parts: BEHIND, out: GONE }, { parts: [...HELD, ...UNDER, ...CELL], out: [0.05, 0.55] }, { parts: ['strip'], out: [1.75, 2.1] }],
  channels: run(6, { lay: steady(0.05, 0, 1.4, 1), lift: at(2.12, 20, 0), strip: at(2.11, 1, 0), sheet: from(1.25, 0, 1.75, 1), drawn: [[0, 0], [1.6, 0], [2.1, 1], [2.6, 1], [3.2, 2], [3.8, 2], [4.5, 3]] }),
};
const CUTTER = {
  id: 'cut', eyebrow: 'Method',
  title: text('Specimen preparation', `${WORD}summary[0][1]`),
  line: text('The fabric strips were cut on a large rolling paper trimmer, each along its own direction.', `${EXTRA}[3].items[0].value`),
  leader: null, duration: 7.5, travel: [0, 1.6], caption: [0.9, 6.9], hold: 6.6,
  camera: { ...CUTTING, path: [{ t: CUT, ...BENCH, ...view(-4, 60) }, { t: 1.6, ...CUTTING }, { t: 7.5, ...CUTTING, ...view(-19, 40), phone: { ...CUTTING.phone, ...view(-27, 42) } }] },
  pose: [], lines: [], clear: [{ parts: [...MACHINE, 'strip'], out: GONE }],
  channels: run(7.5, { piece: at(7.4, 0, 1), table: from(0.4, 0, 1.2, 1), press: from(1.7, 0, 2.4, 1), head: from(2.7, -126, 5.1, 126), free: from(5.4, 0, 6.5, 1) }),
};
const LENGTH = SPECIMENS['MD-1'].gauge;
const GAUGE = {
  id: 'gauge', eyebrow: 'Method',
  title: text('Tensile procedure and modulus fitting', `${WORD}chapters[1].title`),
  line: text('Before each tensile test, the initial jaw-to-jaw separation was measured with a digital caliper', 'caseStudySupplements.materialTest.sections[4].items[2].value'),
  leader: null, duration: 7.2, travel: [0, 1.8], caption: [0.9, 6.3], hold: 5.0,
  // (the strip just cut stands up from the table and slides into the grips as they come in)
  camera: { ...GAUGED, path: [{ t: 1.2, ...GAUGED, ...view(54, 10) }, { t: 7.2, ...GAUGED, ...view(62, 9) }] },
  pose: [], lines: [], clear: [{ parts: MACHINE, out: GONE, in: [1.0, 1.65] }, { parts: ['strip'], out: GONE, in: [1.6, 1.85] }],
  channels: run(7.2, { table: from(0, 1, 0.52, 0), sheet: from(0.4, 1, 0.85, 0), drawn: [[0, 3], [0.01, 1, 'steady'], [0.05, 1], [0.48, 0]], press: at(0.56, 1, 0), named: [[0, 0], [1.7, 0], [2.0, 1]], lay: steady(0.52, 1, 1.65, 0), piece: from(1.7, 1, 1.95, 0), free: at(1.97, 1, 0), strip: at(1.58, 0, 1),
    caliper: [[0, 0], [1.9, 0], [2.8, 1], [6.1, 1], [7.0, 0]], gap: [[0, CALIPER.open], [2.9, CALIPER.open], [4.4, LENGTH], [6.0, LENGTH], [6.7, LENGTH - 12]] }),
};
const MD = {
  id: 'md', eyebrow: 'Test',
  title: text('Measured tensile curves', `${WORD}chapters[0].evidence`),
  line: text('All 22 fabric specimens were still carrying load when the test stopped at 20 mm.', `${EXTRA}[3].items[1].value`),
  leader: null, duration: 8.5, travel: [0, 1.3], caption: [0.9, 8.0], hold: 7.7,
  camera: { panel: 'tests', ...PULLED, path: [{ t: CUT, ...GAUGED, ...view(62, 9) }, { t: 1.3, ...PULL }, { t: 8.5, ...PULLED }] },
  pose: [], lines: [], clear: [{ parts: [...BEHIND, ...UNDER], out: [0.1, 0.9] }],
  channels: run(8.5, { gap: set(CALIPER.open), lift: steady(1.6, 0, 6.6, 20), tested: at(6.7, 0, 1) }),
  overlays: [tests('fabric', [0.5, 1.3], null, { others: { MD: [6.8, 7.4] }, fits: { MD: [7.4, 8.3] } })],
};
const THREE = {
  id: 'three', eyebrow: 'Result',
  title: text('Directional stiffness', `${WORD}chapters[2].title`),
  line: text('Fabric stiffness measured 76.30 MPa in MD, 69.89 MPa in TD, and 41.78 MPa at 45°.', 'caseStudySupplements.materialTest.sections[4].items[3].value'),
  leader: null, duration: 10.6, travel: [0, CUT], caption: [0.7, 10.0], hold: 9.7,
  camera: { panel: 'tests', ...PULLED, path: [{ t: CUT, ...PULLED }, { t: 10.6, ...PULL }] },
  pose: [], lines: [], clear: [alone(), { parts: ['strip'], out: [0.05, 0.55], in: [1.05, 1.6] }, { parts: ['strip'], out: [4.75, 5.25], in: [5.75, 6.3] }],
  // (a strip slides out at the front, the empty crosshead comes back, the next one slides in; only then does the chart turn to it)
  channels: run(10.6, { there: [[0, 1], [0.05, 1], [0.55, 0], [1.05, 0], [1.6, 1], [4.75, 1], [5.25, 0], [5.75, 0], [6.3, 1]],
    lift: [[0, 20], [0.55, 20], [1.0, 0], [1.65, 0], [4.25, 20, 'steady'], [5.25, 20], [5.7, 0], [6.35, 0], [8.9, 20, 'steady']],
    strip: [[0, 1], [1.02, 1], [1.03, 2, 'steady'], [5.72, 2], [5.73, 3, 'steady']], tested: [[0, 1], [4.3, 1], [4.31, 2, 'steady'], [8.95, 2], [8.96, 3, 'steady']] }),
  overlays: [tests('fabric', null, [10.05, 10.55], { others: { TD: [4.35, 4.8], 45: [9.0, 9.4] }, fits: { TD: [4.4, 4.95], 45: [9.1, 9.6] } })],
};
const ANGLE = {
  id: 'angle', eyebrow: 'Validation',
  title: text('Measured inputs and fitted model', `${WORD}chapters[2].evidence`),
  line: text('Directional modulus inferred from the three measured fabric directions.', `${WORD}chapters[2].note`),
  leader: null, duration: 9.6, travel: [0, 1.9], caption: [0.9, 8.9], hold: 8.6,
  // (the owner's polar figure, drawn live about the middle of the cloth: seen from straight above, so that an angle on the cloth is the figure's angle)
  camera: shot(0, 89, [TURN.x, TABLE, TURN.z], 2 * POLAR.reach * POLAR.mmPerMpa, 2 * 90 * POLAR.mmPerMpa, null, { lens: 5 }),
  // (the 45 degree strip lies down on the cloth at its own angle and leaves its outline there; the outline turns back to zero and goes round)
  pose: [], lines: [], clear: [{ parts: [...BEHIND, ...UNDER], out: GONE }, { parts: [...HELD, ...CELL], out: [0.05, 0.55] }, { parts: ['strip'], out: [1.65, 2.0] }],
  channels: run(9.6, { lay: steady(0.05, 0, 1.4, 1), strip: at(2.01, 3, 0), lift: at(2.02, 20, 0), rest: set(1), sheet: from(1.25, 0, 1.75, 1), frame: from(1.45, 0, 1.8, 1), swing: from(1.9, 45, 2.6, 0), angle: [[0, 0], [2.7, 0], [8.4, 360]] }),
  overlays: [tests('polar', [2.0, 2.6], [9.0, 9.5])],
};
const FILM = {
  id: 'film', eyebrow: 'Test',
  title: text('LDPE film', `${WORD}chapters[0].paragraphs[1]`),
  line: text('Seven of the eight LDPE specimens stretched 200 mm, to three times their starting length.', `${EXTRA}[3].items[2].value`),
  leader: null, duration: 12, travel: [0, 1.9], caption: [0.9, 11.4], hold: 11.0,
  camera: { panel: 'tests', ...FILM_FAR, path: [{ t: 1.2, ...FILM_NEAR }, { t: 4.6, ...FILM_NEAR, ...view(60, 6) }, { t: 9.6, ...FILM_FAR }, { t: 12, ...FILM_FAR, ...view(53, 6) }] },
  pose: [], lines: [], // (the outline stands up from the cloth, the grips come in round it once the camera is nearly level, and the film slides into it)
  clear: [alone('strip'), { parts: [...HELD, ...CELL], out: GONE, in: [1.3, 1.85] }],
  channels: run(12, { sheet: from(0.2, 1, 0.9, 0), lay: steady(0.45, 1, 1.5, 0), frame: from(1.75, 1, 2.2, 0), film: set(1), there: from(1.7, 0, 2.2, 1), lift: [[0, 0], [2.2, 0], [3.5, 12, 'steady'], [5.6, 45, 'steady'], [9.8, 200, 'steady']], tested: at(9.85, 3, 4) }),
  overlays: [tests('film', [1.3, 2.0], [11.45, 11.95], { fit: [10.3, 10.7], others: { LDPE: [9.9, 10.3] }, fits: { LDPE: [10.3, 10.9] } }),
    { kind: 'mark', type: 'path', points: ['neck', 'neckOut'], tone: 'ink', weight: 1.2, label: text('Neck', `${EXTRA}[3].items[2].label`), draw: [4.6, 5.2], out: [9.0, 9.5] }],
};
// Bending
const FAR_DOWN = NOSE_DOWN + 34, BEND = 1.55, LAST = +(LEAD_ROD.at(-2) - TOUCH[4]).toFixed(3);
const SETUP = {
  id: 'setup', eyebrow: 'Method',
  title: text('Rod bending input', `${WORD}engineering.checks[2][0]`),
  line: text('11 rods in three-point bending over a 73.37 mm span', `${WORD}engineering.checks[2][1]`),
  leader: null, duration: 7.4, travel: [0, 2.0], caption: [0.9, 6.4], hold: 6.0,
  // (the film leaves, the frame comes back behind the grips, then the grips go and the crosshead drives down from where the film left it, now with the nose on it)
  camera: { ...FIXED, path: [{ t: 1.4, ...FIXED, ...view(30, 18) }, { t: 7.4, ...FIXED }] },
  pose: [], lines: [], clear: [{ parts: ['strip', ...nodes('lower_collar')], out: GONE }, { parts: HELD, out: [0.65, 1.15] }, { parts: [...BEHIND, ...nodes('bed', 'lower_adapter')], out: GONE, in: [0.1, 0.8] }],
  channels: run(7.4, { film: at(0.62, 1, 0), tools: from(1.15, 0, 1.65, 1), rod: at(2.4, 0, 1), there: [[0, 1], [0.6, 0], [2.42, 0], [3.0, 1]], rodIn: [[0, 1], [0.7, 1], [0.71, 0, 'steady'], [2.45, 0], [3.7, 1]], lift: [[0, 200], [1.1, 200], [2.9, FAR_DOWN], [3.8, FAR_DOWN], [5.2, NOSE_DOWN]] }),
};
const STIFFNESS = {
  id: 'stiffness', eyebrow: 'Result',
  title: text('Bamboo bending stiffness', `${WORD}chapters[3].title`),
  line: text('81.7 ± 7.7 N/mm stiffness and EI = 0.672 ± 0.063 N·m²', 'caseStudySupplements.materialTest.sections[4].items[4].value'),
  leader: null, duration: 8, travel: [0, 1.3], caption: [0.9, 7.5], hold: 7.2,
  camera: { ...WIDE, ...NEAR, path: [{ t: CUT, ...FIXED }, { t: 1.3, ...NEAR }, { t: 8, ...NEAR }] },
  pose: [], lines: [], clear: [{ parts: [...HELD, 'strip'], out: GONE }, { parts: [...BEHIND, ...UNDER], out: [0.1, 0.9] }],
  channels: run(8, { lift: steady(1.6, NOSE_DOWN, 5.0, NOSE_DOWN - BEND) }),
  overlays: [tests('rod', [0.5, 1.3], null, { others: [5.1, 5.7], fit: [5.7, 6.7] }),
    { kind: 'mark', type: 'length', from: toModel([-SPAN / 2, FIXTURE.pin, 21]), to: toModel([SPAN / 2, FIXTURE.pin, 21]), off: [0, 0, -72 * S], label: text('73.37 mm', `${WORD}engineering.checks[2][1]`), draw: [1.5, 2.1], out: [4.6, 5.0] }],
};
const FAILURE = {
  id: 'failure', eyebrow: 'Test',
  title: text('Measured bending curves', `${WORD}chapters[3].evidence`),
  line: text('All eleven rods were loaded past failure, with peak loads of 167–254 N.', `${EXTRA}[3].items[3].value`),
  leader: null, duration: 8.5, travel: [0, CUT], caption: [0.7, 8.0], hold: 7.7,
  camera: { ...WIDE, ...BROKEN, path: [{ t: CUT, ...NEAR }, { t: 2, ...BROKEN }, { t: 8.5, ...BROKEN }] },
  pose: [], lines: [], clear: [alone(...HELD, 'strip')],
  channels: run(8.5, { lift: [[0, NOSE_DOWN - BEND], [1.2, NOSE_DOWN - BEND], [4.4, NOSE_DOWN - 8, 'steady'], [7.2, NOSE_DOWN - LAST, 'steady']] }),
  overlays: [tests('rod', null, [8.0, 8.45], { wide: [0.2, 1.1], others: [-1, -0.5] })],
};
const INPUTS = {
  id: 'inputs', eyebrow: 'Outcome',
  title: text('Material measurements.', `${WORD}title`),
  line: text('Separate tensile and bending tests supplied the membrane and bamboo stiffness inputs used directly by the vine cross-section model', 'caseStudySupplements.materialTest.sections[4].items[1].value'),
  leader: null, duration: 7.6, travel: [0, 1.7], caption: [0.9, 6.1], hold: 4.2,
  // (the broken rod leaves; whole rods come in from the side, the vine's tube closes round them, and the machine comes back as the vine goes on)
  camera: { ...VINE, path: [{ t: 1.2, ...VINE }, { t: 5.1, ...VINE, ...view(-20, 17) }] },
  returnHome: [5.0, 7.3],
  pose: [], lines: [], clear: [{ parts: nodes(...GRIPS, 'base', 'column', 'crosshead', 'bed', 'lower_adapter').concat(FILMS), out: GONE, in: [5.5, 6.25] }, { parts: CELL, out: [0.05, 0.6], in: [5.5, 6.25] }],
  channels: run(7.6, { cover: at(0.7, 0, 1), named: set(0), tools: from(0.05, 1, 0.6, 0), there: [[0, 1], [0.05, 1], [0.6, 0], [0.66, 0], [0.67, 1, 'steady']], rod: at(0.62, 1, 0), lift: at(0.64, now.lift, 0), body: [[0, 0], [0.25, 0], [1.6, 1, 'steady'], [4.75, 1], [5.75, 2, 'steady'], [5.8, 2], [5.800001, 0]], tested: set(0), free: set(0), angle: set(0), swing: set(0), rest: set(0), head: at(6.6, now.head, RESTING.head) }), // (the cutter's head, off the stage, goes home once the machine is whole again: a change of pose is what has the shadows drawn anew)
};

const TENSION = [RESULT, DIRECTIONS, CUTTER, GAUGE, MD, THREE, ANGLE, FILM], BENDING = [SETUP, STIFFNESS, FAILURE, INPUTS];
export const TOUR = Object.freeze({
  key: 'materialTest', id: 'materialTest-20261227', subject: 'testing machine', title: 'Material Property Testing',
  sourceMotion: false, rig: RIG, toolkit: withTests(toolkit), assets: ASSETS, parts: {},
  footprint: Object.freeze({ x0: 0.383, x1: 0.617, y0: 0.091, y1: 0.916 }),
  chapters: Object.freeze([{ id: 'tension', label: 'Tension', from: 0 }, { id: 'bending', label: 'Bending', from: TENSION.length }]),
  beats: Object.freeze([...TENSION, ...BENDING]),
});
export { BODY_PARTS, JAW, ROD };
