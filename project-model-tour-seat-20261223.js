// The Mk.7 driver seat's model tour (seven-tours-20261223), on the shared engine (project-model-tour-20261221.js) and renderer.
// Two chapters: Design (what the seat is, its pads, its side support, its analysis under two loads, its belt openings) and Fabrication (cut out with a plasma cutter,
// bent on a sheet metal bender, bolted in, finished).
//
// The rig is project-model-tour-seat-rig-20261223.js. Words on stage are the page's own, each with the field it is read from. What is
// recorded, what is read from photographs and what is schematic: tools/model-tour/README.md, "The Mk.7 driver seat's tour", and tools/seat-mk7-20261224/README.md.
import { toolkit } from './project-model-tour-toolkit-20261223.js'; // the lines along the hips and wings in the third beat
import { withLoad } from './project-model-tour-load-20270118.js'; // the two loads come on while they are watched
import { ASSETS, MM, onPanel, RIG, TABLE_AT } from './project-model-tour-seat-rig-20261223.js';
import { BACK_PLACE } from './project-model-tour-seat-fold-20261224.js';

const DEG = Math.PI / 180;
const text = (value, source) => Object.freeze({ text: value, source });
// A view from az degrees round the seat (180 from its front, -90 from its left as the driver sits; the cover stands at -144) and el up.
const view = (az, el) => ({ dir: [Math.cos(az * DEG) * Math.cos(el * DEG), Math.sin(az * DEG) * Math.cos(el * DEG), Math.sin(el * DEG)] });
const mm = (...values) => values.map((n) => n * MM);
const box = ([x0, x1], [y0, y1], [z0, z1]) => [x0, x1].flatMap((x) => [y0, y1].flatMap((y) => [z0, z1].map((z) => [x, y, z])));
const PAGE = 'caseStudyData.seat', MADE = 'caseStudySupplements.seat.sections[1].items';

// ---- the channels, beat after beat: each starts from what the one before it left ----
const now = Object.fromEntries(RIG.channels.map((name) => [name, 0]));
function run(duration, own = {}) {
  const channels = {};
  for (const name of RIG.channels) {
    const keys = [...(own[name] || [])];
    if (!keys.length || keys[0][0] > 0) keys.unshift([0, now[name]]);
    if (keys.at(-1)[0] < duration) keys.push([duration, keys.at(-1)[1]]);
    channels[name] = keys;
    now[name] = keys.at(-1)[1];
  }
  return channels;
}
const CUT = 0.001;
// A change nobody sees happen: two keys a thousandth of a second apart.
const step = (t, from, to) => [[t, from], [t + CUT, to]];

// ---- where one beat's camera hands over to the next one's ----
const SEAT = box([-1.45, 1.42], [-1.08, 1.08], [-0.08, 2.0]);
const OPENED = [...SEAT, ...box([-1.95, 1.75], [-1.3, 1.3], [-0.45, 2.35])];
const [TX] = TABLE_AT.origin, BLANK = box([TX - 2.0, TX + 2.0], [-1.55, 1.55], [0.6, 1.0]);
const WHOLE = [...box([TX - 2.47, TX + 2.47], [-2.05, 2.05], [0.6, 0.62]), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => [TX + 2.4 * a, 2 * b, -0.3]))]; // (the table's top, and as much of its legs as is not white)
const BENT = [...box([-1.6, 2.5], [-1.55, 1.55], [0.55, 1.5]), ...box([-1.15, -0.2], [-2.5, 2.5], [0.2, 1.7]), [-0.75, -1.5, -1.18], [-0.75, 1.5, -1.18]]; // (its handles whole)
const JOIN = Object.freeze({
  open: { ...view(-150, 22), points: OPENED, fit: [], margin: 1.02, lens: 16 },
  pads: { ...view(-128, 20), points: [...SEAT, ...box([-1.7, 0.9], [-1.2, 1.2], [0.3, 2.35])], fit: [], margin: 1.04, lens: 16 },
  front: { ...view(-166, 13), points: SEAT, fit: [], margin: 1.1, lens: 18 },
  above: { ...view(-172, 52), points: SEAT, fit: [], margin: 1.02, lens: 18 },
  below: { ...view(-166, -27), aim: onPanel('pan', [0, -150, 60]), span: mm(700, 440), phoneSpan: mm(620, 520), lens: 18 },
  tip: { ...view(-106, 34), aim: [TX - 1.41, -0.25, 0.6], span: mm(700, 390), phoneSpan: mm(560, 470), lens: 18 },
  table: { ...view(-112, 40), points: WHOLE, fit: [], margin: 1.02, lens: 16 },
  blank: { ...view(-134, 34), points: BLANK, fit: [], margin: 1.04, lens: 16 },
  bender: { ...view(-150, 24), points: BENT, fit: [], margin: 1.02, lens: 16 },
  folded: { ...view(-150, 20), points: SEAT, fit: [], margin: 1.12, lens: 16 },
  screws: { ...view(-160, 52), points: SEAT, fit: [], margin: 1.0, lens: 17 },
  mount: { ...view(-146, 34), points: [...SEAT, [0, 0, 2.4]], fit: [], margin: 1.06, lens: 16 },
});

const RESULT = {
  id: 'result', eyebrow: 'Result',
  title: text('5052-H32 aluminum', `${PAGE}.summary[1][1]`),
  line: text('Perforated 5052-H32 aluminum pan and back with folded side panels, made as the Mk.7 car’s seat.', `${PAGE}.summary[1][1]`),
  leader: null, duration: 8.5, travel: [0.2, 1.7], caption: [1.3, 7.7], hold: 3.9,
  camera: { early: true, ...JOIN.open, path: [{ t: 2.8, ...JOIN.open, ...view(-154, 21) }, { t: 5.2, ...JOIN.open }, { t: 8.5, ...JOIN.pads, ...view(-136, 21) }] },
  pose: [], lines: [],
  channels: run(8.5, { open: [[0, 0], [0.4, 0], [3.2, 1], [4.3, 1], [7.4, 0]], pads: [[0, 0], [1.5, 0], [3.2, 1]] }),
};

const PADS = {
  id: 'pads', eyebrow: 'Pads',
  title: text('Removable foam seat pads', 'caseStudySupplements.seat.sections[2].items[4].value'),
  line: text('Drivers of different heights can use the same seat.', 'caseStudySupplements.seat.sections[2].items[4].value'),
  leader: null, duration: 7.4, travel: [0, CUT], caption: [0.5, 6.6], hold: 3.5,
  camera: { ...JOIN.pads, path: [{ t: CUT, ...JOIN.pads, ...view(-136, 21) }, { t: 3.6, ...JOIN.pads }, { t: 7.4, ...JOIN.front, ...view(-150, 17) }] },
  pose: [], lines: [],
  channels: run(7.4, { peel: [[0, 0], [0.5, 0], [3.3, 1], [7.39, 1], [7.4, 0]], press: [[0, 0], [3.5, 0], [4.4, 1], [4.8, 1], [5.6, 0]], pads: [[0, 1], [5.4, 1], [7.2, 0]] }),
};

// The edges of the seat's left side (its right side is the same, mirrored): along the hip, and up the wing and the ear; and the lines beside them, 16 mm out.
const HIP = [[-0.575, -0.75, 0.669], [-0.538, -0.771, 0.691], [-0.463, -0.807, 0.709], [-0.208, -0.807, 0.689], [-0.206, -0.813, 0.679], [0.472, -0.813, 0.852]];
const WING = [[0.488, -0.801, 0.874], [0.509, -1.06, 1.272], [0.369, -1.032, 1.405], [0.343, -1.023, 1.458], [0.341, -1.017, 1.5], [0.376, -1.013, 1.574], [0.544, -1.013, 1.751], [0.594, -1.014, 1.794], [0.665, -1.019, 1.827], [0.742, -1.028, 1.834], [0.852, -1.046, 1.804], [0.96, -1.064, 1.767]];
const both = (points, turns) => [1, -1].map((side) => ({ points: points.map(([x, y, z], i) => { const a = turns * Math.PI / 2 * i / (points.length - 1); return [x, side * (y - 16 * MM * Math.cos(a)), z + 16 * MM * Math.sin(a)]; }) }));
const SUPPORT = {
  id: 'support', eyebrow: 'Side support',
  title: text('Stiffer side support', `${PAGE}.chapters[1].paragraphs[1]`),
  line: text('The seat also carries flanges along the hip area.', 'caseStudySupplements.seat.sections[2].items[3].value'),
  leader: { phone: 'left', name: 'Seat sheet', point: [0.1, 0.79, 0.752] }, duration: 7.8, travel: [0, CUT], caption: [0.4, 7.2], hold: 4.9,
  camera: { ...JOIN.front, path: [{ t: CUT, ...JOIN.front, ...view(-150, 17) }, { t: 2.6, ...JOIN.front }, { t: 7.8, ...JOIN.front, ...view(-160, 26), margin: 1.04 }] },
  pose: [], lines: [],
  channels: run(7.8),
  overlays: [
    { kind: 'mark', type: 'path', weight: 2, casing: 0, items: both(HIP, 0), draw: [1.2, 2.6], out: [6.9, 7.3] },
    { kind: 'mark', type: 'path', weight: 2, casing: 0, items: both(WING, 1), draw: [2.4, 4.0], out: [6.9, 7.3] },
  ],
};

// ---- The analysis: the bare sheet with the load on its back, and the simulated displacement on the sheet's own surface. The asset and what was
// analysed: assets/model-tour/seat-fea-20270116/provenance.json. Each legend's end is its field's own maximum. ----
const out = (axis) => axis.map((v) => -v), [, , BACK_UP] = BACK_PLACE, PAN_UP = onPanel('pan', [0, 0, 1 / MM]).map((v, i) => v - onPanel('pan', [0, 0, 0])[i]);
export const FEA = Object.freeze({
  provenanceUrl: 'assets/model-tour/seat-fea-20270116/provenance.json',
  field: Object.freeze({ url: 'assets/model-tour/seat-fea-20270116/load-fields.bin.gz', part: 'Seat sheet', fields: ['displacement', 'sideDisplacement'], // (the second in the place of the stress another tour's asset has)
    axial: Object.freeze({ from: [-1.4, 0, 0], to: [1.4, 0, 0], axis: [1, 0, 0] }), lift: 0.3 * MM }),
  legend: Object.freeze({ displacementMax: 14.3, sideMax: 9.0 }),
  strings: Object.freeze({ legend: 'Displacement (mm)', legendMin: '0', legendMax: '14.3', sideMax: '9.0', fixture: 'Fixed' }),
  // The load acts square to the whole back, away from the driver; the arrows end on the back between its openings.
  loads: Object.freeze([-75, 75].flatMap((u) => [110, 270, 430].map((v) => Object.freeze({ part: 'Seat sheet', at: onPanel('back', [u, v, 2]), dir: out(BACK_UP), onto: true })))),
  // The side load acts straight sideways, out of the car's middle, all of it on the flat of the wing on the driver's left; the arrows end on the wing's inner face.
  sideLoads: Object.freeze([[0.63, -1.03, 1.35], [0.84, -1.0, 1.53], [0.75, -0.85, 1.19], [0.94, -0.887, 1.47], [1.2, -0.88, 1.735], [1.0, -0.79, 1.375]].map((at) => Object.freeze({ part: 'Seat sheet', at, dir: [0, -1, 0], onto: true }))),
  // What the analysis held: three bolt holes in the pan, the top edge, an edge of each ear.
  fixtures: Object.freeze([
    ...[[0, -167.5], [44.9, -212.4], [-44.9, -212.4]].map(([u, v]) => Object.freeze({ part: 'Seat sheet', at: onPanel('pan', [u, v, 1]), normal: PAN_UP })),
    Object.freeze({ part: 'Seat sheet', at: [1.388, 0, 1.977], normal: [0, 0, 1] }),
    ...[-1, 1].map((side) => Object.freeze({ part: 'Seat sheet', at: [0.46, side * 1.02, 1.661], normal: [0, side, 0] })),
  ]),
});
const fea = (key) => Object.freeze({ text: FEA.strings[key], source: `fea:${key}` });
const LOADED = { ...view(-138, 26), points: SEAT, fit: [], margin: 1.12, lens: 18 };
const ANALYSIS = {
  id: 'analysis', eyebrow: 'Analysis',
  title: text('Straight-line acceleration', `${PAGE}.engineering.checks[2][0]`),
  line: text('Simulated at about 1 g of straight-line acceleration.', `${PAGE}.engineering.checks[2][2]`),
  leader: null, duration: 8.8, travel: [0, CUT], caption: [0.6, 7.4], hold: 5.6,
  camera: { ...LOADED, legendBand: true, path: [{ t: CUT, ...JOIN.front, ...view(-160, 26), margin: 1.04 }, { t: 1.8, hold: 5.8, ...LOADED }, { t: 8.8, ...LOADED, ...view(-168, 27) }] },
  pose: [], lines: [],
  channels: run(8.8, { bare: [[0, 0], [0.9, 1]], frame: [[0, 0], [0.9, 1]], screws: [[0, 0], [1.1, 2]] }), // (the sheet stays bare for the next load)
  field: { part: FEA.field.part, load: 'share', sweep: [2.4, 2.9], out: [7.0, 7.5], clear: { parts: ['Hip bead, left', 'Hip bead, right'], out: [0.0, 0.9], in: [7.7, 8.6] } }, // (this load's sheet has its hip joints open, the next one's are welded)
  overlays: [
    { kind: 'support', label: fea('fixture'), points: FEA.fixtures, draw: [1.8, 2.4], out: [7.0, 7.5] },
    { kind: 'loads', label: text('778 N on the back', `${PAGE}.engineering.checks[2][2]`), points: FEA.loads, draw: [2.4, 4.8], out: [7.0, 7.5], phoneBand: true },
    { kind: 'legend', label: fea('legend'), ticks: [fea('legendMin'), fea('legendMax')], draw: [2.6, 3.1], out: [7.0, 7.5] },
  ],
};

// The second load: the same sheet and fixings, its hip joints welded as on the real seat (their beads wear the field's colours with it).
const SIDEWAYS = { ...view(-206, 27), points: SEAT, fit: [], margin: 1.12, lens: 18 };
const CORNERING = {
  id: 'cornering', eyebrow: 'Side load',
  title: text('Cornering at 1.2 g', `${PAGE}.engineering.checks[3][0]`),
  line: text('Simulated with 934 N, all on one side wing: 9.0 mm at most.', `${PAGE}.engineering.checks[3][2]`),
  leader: null, duration: 10.0, travel: [0, CUT], caption: [0.6, 8.6], hold: 6.2,
  camera: { ...SIDEWAYS, legendBand: true, path: [{ t: CUT, ...LOADED, ...view(-168, 27) }, { t: 1.8, hold: 7.0, ...SIDEWAYS }, { t: 10.0, ...JOIN.front, ...view(-160, 26), margin: 1.04 }] },
  pose: [], lines: [],
  channels: run(10.0, { bare: [[0, 1], [8.9, 1], [9.8, 0]], frame: [[0, 1], [8.9, 1], [9.8, 0]], screws: [[0, 2], [8.8, 2], [9.9, 0]] }),
  field: { part: FEA.field.part, load: 'share', sweep: [2.4, 2.9], stress: [-1, -0.5], out: [8.2, 8.7] }, // (the second field from its first moment on)
  overlays: [
    { kind: 'support', label: fea('fixture'), points: FEA.fixtures, draw: [1.8, 2.4], out: [8.2, 8.7] },
    { kind: 'loads', label: text('934 N', `${PAGE}.engineering.checks[3][2]`), points: FEA.sideLoads, tip: true, draw: [2.4, 5.0], out: [8.2, 8.7], phoneBand: true },
    { kind: 'legend', label: fea('legend'), ticks: [fea('legendMin'), fea('sideMax')], draw: [2.6, 3.1], out: [8.2, 8.7] },
  ],
};

const BELTS = {
  id: 'belts', eyebrow: 'Belts',
  title: text('Anti-submarine belts', 'caseStudyData.seat.chapters[0].paragraphs[0]'),
  line: text('The Mk.7 seat pan has an opening for them.', 'caseStudySupplements.seat.sections[2].items[4].value'),
  leader: { phone: 'left', name: 'Cross tube, under', point: onPanel('pan', [-141, -240, -30]) }, duration: 9.6, travel: [0, CUT], caption: [0.4, 8.7], hold: 7.4,
  camera: { ...JOIN.below, path: [{ t: CUT, ...JOIN.front, ...view(-160, 26), margin: 1.04 }, { t: 2.5, ...JOIN.above }, { t: 4.0, ...JOIN.above, ...view(-169, 44) }, { t: 5.9, ...JOIN.below, ...view(-169, -25) }, { t: 9.6, ...JOIN.below, ...view(-161, -29) }] },
  pose: [], lines: [],
  channels: run(9.6, { fed: [[0, 0], [1.3, 0], [6.4, 1, 'steady']], away: [[0, 0], [9.0, 0], [9.55, 0.6, 'start'], [9.6, 1, 'steady']], inside: [[0, 0], [5.3, 0], [5.5, 1]] }), // (the screws when the view has gone past the pan's edge, their heads behind it and their ends dark before the dark plate)
};

// Shares of the torch's whole way (cutMarks in the rig says the same; a room test compares them).
export const SHARE = Object.freeze({ start: 0.54179, open: 0.58649, turn: 0.59205, end: 1 });
const CUTTING = {
  id: 'cutting', eyebrow: 'Cutting',
  title: text('Plasma cutter', `${MADE}[0].value`),
  line: text('Cut out of 5052-H32 aluminum sheet with a plasma cutter.', `${MADE}[0].value`),
  leader: null, duration: 11.6, travel: [0, CUT], caption: [1.0, 10.4], hold: 4.0,
  camera: { ...JOIN.tip, path: [{ t: CUT, ...JOIN.tip, ...view(-102, 31) }, { t: 4.9, ...JOIN.tip }, { t: 6.6, ...JOIN.table }, { t: 9.5, ...JOIN.table, ...view(-118, 39) }, { t: 11.6, ...JOIN.blank }] },
  pose: [], lines: [],
  channels: run(11.6, {
    gone: step(0, 0, 1), frame: step(0, 0, 1), away: step(0.01, 1, 0), fed: step(0.01, 1, 0), inside: step(0.01, 1, 0),
    table: [[0, 0.2], [0.45, 1, 'steady'], [9.5, 1], [10.5, 0]], blank: [[0, 0.2], [0.45, 1, 'steady']], torch: [[0, 0.2], [0.45, 1, 'steady'], [10.2, 1], [10.45, 0]], clear: [[0, 0], [9.3, 0], [10.2, 1]],
    cut: [[0, SHARE.start - 0.004], [1.0, SHARE.start - 0.004], [1.2, SHARE.start], [4.9, SHARE.open, 'steady'], [5.6, SHARE.turn], [9.2, SHARE.end]],
    line: [[0, 0], [5.0, 0], [6.2, 2.6], [11.5, 2.6]], wide: [[0, 0], [5.2, 0], [7.25, 1]], rise: [[0, 0], [9.5, 0], [11.2, 1]], waste: [[0, 0], [9.9, 0], [10.7, 1]],
  }),
};

const BENDING = {
  id: 'bending', eyebrow: 'Bending',
  title: text('Folded side panels', 'caseStudyData.seat.engineering.checks[0][2]'),
  line: text('Then bent on a sheet metal bender.', `${MADE}[1].value`),
  leader: null, duration: 13.4, travel: [0, CUT], caption: [0.8, 11.6], hold: 5.6,
  camera: { ...JOIN.bender, path: [{ t: CUT, ...JOIN.blank }, { t: 1.6, ...JOIN.bender }, { t: 7.7, ...JOIN.bender, ...view(-156, 20) }, { t: 9.7, ...JOIN.folded, ...view(-158, 18) }, { t: 13.4, ...JOIN.folded, ...view(-146, 22) }] },
  pose: [], lines: [],
  channels: run(13.4, {
    cut: step(0.01, 1, 0), line: step(0.01, 2.6, 0), waste: step(0.01, 1, 0), wide: step(0.01, 1, 0), clear: step(0.01, 1, 0),
    machine: [[0, 0], [0.75, 0], [1.6, 1], [7.5, 1], [8.3, 0]], lift: [[0, 1], [2.5, 1], [3.1, 0], [6.8, 0], [7.4, 1]], enter: [[0, 0], [0.3, 0], [2.2, 1]], down: [[0, 0], [2.1, 0], [2.5, 1], [7.3, 1], [7.8, 0]],
    stroke: [[0, 0], [3.2, 0], [6.7, 1, 'steady']], seat: [[0, 0], [7.9, 0], [9.6, 1]], lips: [[0, 0], [8.4, 0], [9.4, 1]], arches: [[0, 0], [9.2, 0], [10.2, 1]], sides: [[0, 0], [10.0, 0], [11.2, 1]],
    off: [[0, 0], [12.58, 0], [13.4, 1]], frame: [[0, 1], [12.7, 1], [13.3, 0]], // (what the seat is bolted to is there before the sheet has left)
  }),
};

const MOUNTING = {
  id: 'mounting', eyebrow: 'Mounting',
  title: text('Seat and vehicle interfaces', `${PAGE}.chapters[2].title`),
  line: text('The seat bolts to the chassis at multiple points through weld nuts.', 'caseStudySupplements.seat.sections[2].items[4].value'),
  leader: null, duration: 10.8, travel: [0, CUT], caption: [0.9, 9.9], hold: 5.0,
  camera: { ...JOIN.mount, path: [{ t: CUT, ...JOIN.folded, ...view(-146, 22) }, { t: 2.2, ...JOIN.mount, ...view(-146, 34) }, { t: 3.6, ...JOIN.screws }, { t: 5.3, ...JOIN.screws, ...view(-162, 46) }, { t: 6.7, ...JOIN.mount, ...view(-150, 34) }, { t: 10.8, ...JOIN.mount, ...view(-152, 34) }] },
  pose: [], lines: [],
  channels: run(10.8, {
    ...Object.fromEntries(['blank', 'rise', 'enter', 'down', 'stroke', 'seat', 'lips', 'arches', 'sides', 'off', 'lift'].map((name) => [name, step(0.01, now[name], 0)])),
    bare: step(0.01, 0, 1), screws: [[0, 0], [0.01, 2], [3.0, 2], [3.7, 1], [5.0, 0], [5.5, 0], [6.4, 1], [6.85, 2], [8.05, 2], [8.45, 1], [9.7, 0]],
    gone: [[0, 1], [0.2, 1], [0.6, 0]], raise: [[0, 0], [0.01, 420], [0.3, 420], [3.0, 0], [6.7, 0], [7.3, 110], [7.5, 110], [8.1, 0]],
  }),
};

const STATUS = {
  id: 'status', eyebrow: 'Status',
  title: text('Built for Mk.7', `${PAGE}.summary[2][1]`),
  line: text('In use for two years without a failure.', `${PAGE}.summary[2][1]`),
  leader: null, duration: 9.4, travel: [0, CUT], caption: [1.2, 7.4], hold: 5.0,
  camera: { ...JOIN.front, path: [{ t: CUT, ...JOIN.mount, ...view(-152, 34) }, { t: 3.0, ...JOIN.pads, ...view(-176, 30) }, { t: 6.2, ...JOIN.pads, ...view(-168, 34) }] },
  returnHome: [6.4, 8.8],
  pose: [], lines: [],
  channels: run(9.4, { bare: step(0.01, 1, 0), trim: [[0, 0], [0.01, 1], [0.2, 1], [2.0, 0]], peel: [[0, 0], [0.01, 1], [1.6, 1], [3.5, 0], [6.8, 0], [8.0, 1], [9.39, 1], [9.4, 0]], pads: [[0, 0], [1.4, 0], [2.4, 1], [7.4, 1], [8.8, 0]], harness: [[0, 0], [3.3, 0], [4.1, 1], [6.2, 1], [6.9, 0]] }),
};

export const TOUR = Object.freeze({
  key: 'seat', id: 'seat-20261223', subject: 'driver seat', title: 'Mk.7 driver seat',
  sourceMotion: false, rig: RIG, assets: ASSETS, toolkit: withLoad(toolkit),
  parts: Object.freeze({}),
  // Where the seat stands in its 3:2 cover (measured on assets/editorial/seat-mk7-20261224/seat-wide-1800.webp, pixels darker than 245).
  footprint: Object.freeze({ x0: 0.303, x1: 0.697, y0: 0.183, y1: 0.808 }),
  chapters: Object.freeze([{ id: 'design', label: 'Design', from: 0 }, { id: 'fabrication', label: 'Fabrication', from: 6 }]),
  field: FEA.field, legendPicture: true,
  beats: Object.freeze([RESULT, PADS, SUPPORT, ANALYSIS, CORNERING, BELTS, CUTTING, BENDING, MOUNTING, STATUS]),
});
export default TOUR;
