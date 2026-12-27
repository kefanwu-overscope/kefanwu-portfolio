// The material tests' model tour (new-tours-20261225), on the shared engine (project-model-tour-20261221.js) and renderer. Two chapters: Tension (the
// fabric's three directions, the cut, the gauge length, each strip and the film pulled beside its own measured curve) and Bending (the bamboo rods in
// three-point bending, past failure, and where the numbers go).
//
// The rig is project-model-tour-materialTest-rig-20261227.js, the live charts …-chart-20261227.js, the records …-data-20261227.js. A specimen's shape and
// its curve both read the crosshead's place (channel `lift`). Words on stage are the page's own, each with the field it is read from.
// What is recorded and what is reconstruction: tools/model-tour/material-tour/README.md.
import { toolkit } from './project-model-tour-toolkit-20261223.js';
import { POLAR, tests, withTests } from './project-model-tour-materialTest-chart-20261227.js';
import { ASSETS, BODY_PARTS, NOSE_DOWN, RESTING, RIG, S, TURN, toModel } from './project-model-tour-materialTest-rig-20261227.js';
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
const NODES = Object.freeze(['base', 'base: rubber', 'base: panel', 'base: yellow', 'base: red', 'base: green', 'column', 'column: bellows', 'column: aluminum', 'column: shade', 'column: yellow', 'column: rubber', 'bed', 'bed: steel', 'bed: shade', 'lower_adapter', 'lower_adapter: shade', 'lower_collar', 'lower_collar: blackSteel', 'lower_grip', 'lower_grip: nickelSide', 'lower_grip: steel', 'lower_grip: plate', 'lower_jaws', 'lower_jaws: steel', 'lower_jaws: spring', 'lower_jaws: shade', 'crosshead', 'crosshead: cable', 'crosshead: steel', 'load_cell', 'load_cell: black', 'upper_link', 'upper_link: steel', 'upper_link: blackSteel', 'upper_link: shade', 'upper_grip', 'upper_grip: nickelSide', 'upper_grip: steel', 'upper_grip: plate', 'upper_jaws', 'upper_jaws: steel', 'upper_jaws: spring', 'upper_jaws: shade', 'strip']);
const nodes = (...parts) => NODES.filter((name) => parts.includes(name.split(':')[0]));
const MACHINE = nodes(...GRIPS, ...REST), HELD = nodes(...GRIPS), GONE = [-0.2, -0.1], BEHIND = nodes('column', 'crosshead', 'base'), UNDER = nodes('bed', 'lower_adapter', 'lower_collar'); // (behind a chart the frame goes white: grips and specimen stand alone beside their curve)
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
const CUTTING = shot(-22, 38, [-6, TABLE + 14, -14], 400, 236, { az: -30, el: 40, at: [0, TABLE + 14, 0], w: 300, h: 250 });
const GAUGED = shot(58, 9, [6, 512, 22], 300, 292, { w: 236, h: 290 });
const PULL = shot(56, 8, [0, 492, 0], 210, 232, { at: [0, 460, 0], w: 214, h: 262 }), PULLED = shot(50, 8, [0, 494, 0], 206, 226, { at: [0, 463, 0], w: 210, h: 262 });
const FILM_NEAR = shot(62, 6, [0, 496, 0], 210, 236, { at: [0, 460, 0], w: 224, h: 262 }), FILM_FAR = shot(56, 6, [0, 586, 0], 330, 420, { at: [0, 552, 0], w: 420, h: 446 });
const FIXED = shot(30, 15, [0, 392, 0], 330, 262, { w: 236, h: 262 }), NEAR = shot(44, 11, [0, 356, 0], 222, 150, { w: 222, h: 130 }), BROKEN = shot(38, 4, [0, 368, 0], 214, 150, { w: 216, h: 130 }), WIDE = { panel: 'tests', panelShare: 0.44 };
const VINE = shot(-28, 16, [0, 470, 0], 420, 240, { w: 300, h: 220 });

// Tension
const WHOLE = shot(44, 11, [0, 690, 0], 660, 1520, { w: 760, h: 1500 }), CLOSE = shot(52, 9, [0, 490, 0], 250, 236, { w: 200, h: 262 });
const FILMS = ['film', 'film: filmEdge'];
const RESULT = {
  id: 'result', eyebrow: 'Result',
  title: text('Material inputs for deformation modeling', `${WORD}chapters[0].title`),
  line: text('30 membrane specimens and 11 bamboo rods: directional fabric stiffness and rod EI = 0.672 ± 0.063 N·m².', `${WORD}summary[1][1]`),
  leader: null, duration: 7.5, travel: [0.2, 1.6], caption: [1.2, 6.9], hold: 6.0,
  camera: { early: true, ...CLOSE, path: [{ t: 1.4, ...WHOLE }, { t: 2.2, ...WHOLE }, { t: 3.9, ...CLOSE }, { t: 7.5, ...CLOSE, ...view(47, 9) }] },
  // (the cover's film goes, the first fabric strip comes in, and the frame leaves as the strip comes near)
  pose: [], lines: [], clear: [{ parts: FILMS, out: [0.7, 1.2] }, { parts: ['strip'], in: [1.3, 1.9] }, { parts: BEHIND, out: [2.8, 3.6] }],
  channels: run(7.5, { cover: at(1.25, 1, 0), strip: at(1.26, 0, 1), named: from(1.5, 0, 2.2, 1), lift: steady(3.7, 0, 6.4, 20) }),
};
const DIRECTIONS = {
  id: 'directions', eyebrow: 'Requirements',
  title: text('Fabric directionality', 'caseStudySupplements.materialTest.sections[4].items[0].value'),
  line: text('TPU-coated woven fabric required MD, TD, and 45° specimens.', 'caseStudySupplements.materialTest.sections[4].items[1].value'),
  leader: null, duration: 6, travel: [0, CUT], fade: [0, 0.8], caption: [0.9, 5.4], hold: 4.8,
  camera: { ...BENCH, path: [{ t: CUT, ...BENCH }, { t: 6, ...BENCH, ...view(-4, 60) }] },
  pose: [], lines: [], clear: [{ parts: [...MACHINE, 'strip'], out: GONE }],
  channels: run(6, { lift: set(0), strip: set(0), sheet: set(1), drawn: [[0, 0], [1.2, 0], [1.9, 1], [2.5, 1], [3.2, 2], [3.8, 2], [4.5, 3]] }),
};
const CUTTER = {
  id: 'cut', eyebrow: 'Method',
  title: text('Specimen preparation', `${WORD}summary[0][1]`),
  line: text('The fabric strips were cut on a large rolling paper trimmer, each along its own direction.', `${EXTRA}[3].items[0].value`),
  leader: null, duration: 7.5, travel: [0, 1.6], caption: [0.9, 6.9], hold: 6.6,
  camera: { ...CUTTING, path: [{ t: CUT, ...BENCH, ...view(-4, 60) }, { t: 1.6, ...CUTTING }, { t: 7.5, ...CUTTING, ...view(-19, 40), phone: { ...CUTTING.phone, ...view(-27, 42) } }] },
  pose: [], lines: [], clear: [{ parts: [...MACHINE, 'strip'], out: GONE }],
  channels: run(7.5, { table: from(0.4, 0, 1.2, 1), press: from(1.7, 0, 2.4, 1), head: from(2.7, -126, 5.1, 126), free: from(5.4, 0, 6.5, 1) }),
};
const LENGTH = SPECIMENS['MD-1'].gauge;
const GAUGE = {
  id: 'gauge', eyebrow: 'Method',
  title: text('Tensile procedure and modulus fitting', `${WORD}chapters[1].title`),
  line: text('Before each tensile test, the initial jaw-to-jaw separation was measured with a digital caliper', 'caseStudySupplements.materialTest.sections[4].items[2].value'),
  leader: null, duration: 6.5, travel: [0, CUT], fade: [0, 0.8], caption: [0.9, 5.8], hold: 4.8,
  camera: { ...GAUGED, path: [{ t: CUT, ...GAUGED, ...view(54, 10) }, { t: 6.5, ...GAUGED, ...view(62, 9) }] },
  pose: [], lines: [],
  channels: run(6.5, { machine: set(0), sheet: set(0), table: set(0), press: set(0), drawn: set(0), strip: set(1), caliper: [[0, 0], [0.9, 0], [2.0, 1], [5.4, 1], [6.3, 0]], gap: [[0, CALIPER.open], [2.2, CALIPER.open], [3.9, LENGTH], [5.3, LENGTH], [6.0, LENGTH - 12]] }),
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
  title: text('Directional stiffness and fit limits', `${WORD}chapters[2].title`),
  line: text('Fabric stiffness measured 76.30 MPa in MD, 69.89 MPa in TD, and 41.78 MPa at 45°, supporting an orthotropic description.', 'caseStudySupplements.materialTest.sections[4].items[3].value'),
  leader: null, duration: 10, travel: [0, CUT], caption: [0.7, 9.6], hold: 9.3,
  camera: { panel: 'tests', ...PULLED, path: [{ t: CUT, ...PULLED }, { t: 10, ...PULL }] },
  pose: [], lines: [], clear: [alone(), { parts: ['strip'], out: [0.1, 0.5], in: [1.2, 1.6] }, { parts: ['strip'], out: [4.8, 5.2], in: [5.9, 6.3] }],
  channels: run(10, { there: [[0, 1], [0.1, 1], [0.5, 0], [1.2, 0], [1.6, 1], [4.8, 1], [5.2, 0], [5.9, 0], [6.3, 1]],
    lift: [[0, 20], [0.5, 20], [1.1, 0], [1.7, 0], [4.5, 20, 'steady'], [5.2, 20], [5.8, 0], [6.4, 0], [9.0, 20, 'steady']],
    strip: [[0, 1], [0.8, 1], [0.81, 2, 'steady'], [5.5, 2], [5.51, 3, 'steady']], tested: [[0, 1], [4.55, 1], [4.56, 2, 'steady'], [9.05, 2], [9.06, 3, 'steady']] }),
  overlays: [tests('fabric', null, null, { others: { TD: [4.6, 5.1], 45: [9.1, 9.5] }, fits: { TD: [4.7, 5.3], 45: [9.2, 9.8] } })],
};
const ANGLE = {
  id: 'angle', eyebrow: 'Validation',
  title: text('Measured inputs and fitted model', `${WORD}chapters[2].evidence`),
  line: text('Directional modulus inferred from the three measured fabric directions.', `${WORD}chapters[2].note`),
  leader: null, duration: 9, travel: [0, CUT], fade: [0, 0.8], caption: [0.9, 8.4], hold: 8.1,
  // (the owner's polar figure, drawn live about the middle of the cloth: seen from straight above, so that an angle on the cloth is the figure's angle)
  camera: shot(0, 89, [TURN.x, TABLE, TURN.z], 2 * POLAR.reach * POLAR.mmPerMpa, 2 * 90 * POLAR.mmPerMpa, null, { lens: 5 }),
  pose: [], lines: [], clear: [{ parts: [...MACHINE, 'strip'], out: GONE }],
  channels: run(9, { strip: set(0), lift: set(0), sheet: set(1), frame: set(1), free: set(1), angle: [[0, 0], [1.4, 0], [7.4, 360]] }),
  overlays: [tests('polar', [0.4, 1.2], null)],
};
const FILM = {
  id: 'film', eyebrow: 'Test',
  title: text('LDPE film', `${WORD}chapters[0].paragraphs[1]`),
  line: text('Seven of the eight LDPE specimens stretched 200 mm, to three times their starting length; one lost its load at 78 mm.', `${EXTRA}[3].items[2].value`),
  leader: null, duration: 11, travel: [0, CUT], fade: [0, 0.8], caption: [0.9, 10.5], hold: 10.1,
  camera: { panel: 'tests', ...FILM_FAR, path: [{ t: CUT, ...FILM_NEAR }, { t: 4.0, ...FILM_NEAR, ...view(60, 6) }, { t: 9.0, ...FILM_FAR }, { t: 11, ...FILM_FAR, ...view(53, 6) }] },
  pose: [], lines: [], clear: [alone('strip')],
  channels: run(11, { sheet: set(0), frame: set(0), film: set(1), there: set(1), lift: [[0, 0], [1.4, 0], [2.8, 12, 'steady'], [5.0, 45, 'steady'], [9.2, 200, 'steady']], tested: at(9.25, 3, 4) }),
  overlays: [tests('film', [0.4, 1.2], null, { fit: [9.9, 10.4], others: { LDPE: [9.3, 9.8] }, fits: { LDPE: [10.0, 10.8] } }),
    { kind: 'mark', type: 'path', points: ['neck', 'neckOut'], tone: 'ink', weight: 1.2, label: text('Neck', `${EXTRA}[3].items[2].label`), draw: [4.0, 4.6], out: [8.4, 8.9] }],
};
// Bending
const FAR_DOWN = NOSE_DOWN + 34, BEND = 1.55, LAST = +(LEAD_ROD.at(-2) - TOUCH[4]).toFixed(3);
const SETUP = {
  id: 'setup', eyebrow: 'Method',
  title: text('Rod bending input', `${WORD}engineering.checks[2][0]`),
  line: text('11 rods in three-point bending over a 73.37 mm span', `${WORD}engineering.checks[2][1]`),
  leader: null, duration: 7, travel: [0, CUT], fade: [0, 0.8], caption: [0.9, 6.4], hold: 5.8,
  camera: { ...FIXED, path: [{ t: CUT, ...FIXED, ...view(30, 18) }, { t: 7, ...FIXED }] },
  pose: [], lines: [], clear: [{ parts: [...HELD, 'strip'], out: GONE }],
  channels: run(7, { machine: set(1), film: set(0), tools: set(1), rod: [[0, 0], [0.95, 0], [0.96, 1, 'steady']], there: [[0, 0], [1.0, 0], [1.6, 1]], rodIn: [[0, 0], [1.1, 0], [2.4, 1]], lift: [[0, FAR_DOWN], [3.0, FAR_DOWN], [4.6, NOSE_DOWN]] }),
};
const STIFFNESS = {
  id: 'stiffness', eyebrow: 'Result',
  title: text('Bamboo bending stiffness', `${WORD}chapters[3].title`),
  line: text('Eleven rods tested over a 73.37 mm span gave 81.7 ± 7.7 N/mm stiffness and EI = 0.672 ± 0.063 N·m²', 'caseStudySupplements.materialTest.sections[4].items[4].value'),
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
  overlays: [tests('rod', null, null, { wide: [0.2, 1.1], others: [-1, -0.5] })],
};
const INPUTS = {
  id: 'inputs', eyebrow: 'Outcome',
  title: text('Material measurements.', `${WORD}title`),
  line: text('Separate tensile and bending tests supplied the membrane and bamboo stiffness inputs used directly by the vine cross-section model', 'caseStudySupplements.materialTest.sections[4].items[1].value'),
  leader: null, duration: 7, travel: [0, CUT], fade: [0, 0.8], caption: [0.9, 6.1], hold: 4.0,
  camera: { ...VINE, path: [{ t: CUT, ...VINE }, { t: 4.6, ...VINE, ...view(-20, 17) }] },
  returnHome: [4.7, 6.8],
  pose: [], lines: [], clear: [{ parts: [...MACHINE, ...FILMS], out: GONE, in: [5.5, 6.3] }],
  channels: run(7, { cover: set(1), machine: set(1), named: set(0), tools: set(0), rod: set(0), body: [[0, 1], [4.6, 1], [5.3, 0]], lift: set(0), strip: set(0), tested: set(0), there: set(1), rodIn: set(1), free: set(0), angle: set(0), head: at(6.4, now.head, RESTING.head) }), // (the cutter's head, off the stage, goes home once the machine is whole again: a change of pose is what has the shadows drawn anew)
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
