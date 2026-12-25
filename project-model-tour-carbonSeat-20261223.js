// The carbon fiber seat's model tour (seven-tours-20261223), on the shared engine (project-model-tour-20261221.js) and renderer.
// Two chapters: Design (the shell opened into its twenty plies, where it supports, two of its local patches between the plies) and Fabrication
// (the printed mold, the cloth, the resin, the plies with their patches, the bag, the demolding, the trimming, the finished shell).
//
// The rig is project-model-tour-carbonSeat-rig-20261223.js: it poses the page's model and, once it has loaded, the package of the making.
// Words on stage are the page's own, each with the field it is read from. What is recorded, what is read from photographs and what is
// schematic: tools/model-tour/README.md, "Carbon seat tour", and tools/carbon-seat-20261223/README.md for the parts.
import { toolkit } from './project-model-tour-toolkit-20261223.js'; // the contour lines of the second beat
import { ASSETS, BRUSH, FALL, LEAVING, MM, PLACE, RIG, placed } from './project-model-tour-carbonSeat-rig-20261223.js';
import { LAYUP as PLIES } from './project-model-tour-carbon-patches-20261224.js'; // the clock of the plies and the patches between them

const DEG = Math.PI / 180;
const text = (value, source) => Object.freeze({ text: value, source });
// A view from az degrees round the seat (0 from the driver's side, positive from its left in the picture's sense: the cover stands at 30) and el up.
const view = (az, el) => ({ dir: [Math.sin(az * DEG) * Math.cos(el * DEG), -Math.cos(az * DEG) * Math.cos(el * DEG), Math.sin(el * DEG)] });
const mm = (...values) => (values.length > 1 ? values.map((n) => n * MM) : values[0] * MM);
const at = (x, y, z) => [x * MM, y * MM, z * MM];
const box = (x, [y0, y1], [z0, z1]) => [-x, x].flatMap((a) => [y0, y1].flatMap((b) => [z0, z1].map((c) => at(a, b, c))));
const PAGE = 'caseStudyData.carbonSeat', MADE = 'caseStudySupplements.carbonSeat.sections[1].items';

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

// ---- light: a strip of light that goes over the dark weave while the camera is slow; the page's own at both ends ----
const PAGE_LIGHT = { softbox: 0, sheen: 0, roll: 0, environment: 1, key: 1, fill: 1, sky: 1 };

// ---- lines on the driver's side (points of the shell's own surface, mm) ----
const SPINE = [[-215, 14], [-146, 11], [-110, 19], [-85, 31], [-64, 44], [-45, 59], [-27, 74], [-11, 89], [5, 105], [20, 120], [35, 136], [48, 153], [62, 169], [75, 186], [89, 202], [102, 218], [116, 234], [131, 250], [146, 266], [159, 283], [172, 299], [183, 316], [193, 334], [203, 352], [213, 370], [223, 387], [233, 405], [242, 423], [250, 441], [257, 460], [262, 479], [267, 499], [272, 518], [277, 538], [283, 557], [289, 576], [295, 595]].map(([y, z]) => at(0, y, z));
const HIP = [[0, 36, 138], [20, 35, 138], [40, 32, 139], [60, 30, 140], [80, 26, 142], [100, 22, 143], [120, 16, 145], [140, 8, 148], [150, 2, 151], [160, -7, 154], [170, -20, 158], [180, -48, 169]];
const SHOULDER = [[0, 263, 484], [30, 262, 485], [60, 260, 485], [90, 258, 486], [120, 257, 487], [140, 256, 487], [160, 253, 488], [180, 244, 491], [200, 231, 496], [210, 222, 499], [220, 212, 503], [230, 200, 507], [240, 185, 513], [250, 165, 520], [260, 134, 531], [270, 20, 573]];
const both = (points) => [1, -1].map((side) => ({ points: points.map(([x, y, z]) => at(side * x, y, z)) }));

// ---- where one beat's camera hands over to the next one's ----
const UPRIGHT = box(275, [-300, 300], [5, 612]);
const ON_STAND = [...box(275, [-385, 395], [150, 612]), ...box(165, [-330, 170], [0, 20])];
const FALLING = [...ON_STAND, ...box(345, [-470, 400], [70, 612])], SHEETED = [...ON_STAND, ...box(335, [-488, 650], [736, 790])];
const BAGGED = [...box(522, [-627, 657], [0, 24]), ...box(300, [-440, 440], [300, 480])];
const FILM = [...BAGGED, ...box(540, [-650, 700], [150, 600])], SPREAD = [...BAGGED, ...box(612, [-660, 760], [130, 400])];
const OVER = [...box(302, [-430, 380], [30, 1040])];
const ON_BACK = [...box(300, [-500, 490], [30, 400])];
// (the three stacks of plies opened wide, one above the other)
const WIDE = [...box(262, [-300, 262], [5, 612]), ...box(262, [-300, 262], [480, 1080])];
const LIFTED = [...ON_BACK, ...box(270, [-640, 240], [560, 830])];
const JOIN = Object.freeze({
  open: { ...view(46, 31), fit: ['layers'], at: [4.6], margin: 1.04, lens: 14 },
  goal: { ...view(-24, 13), points: UPRIGHT, fit: [], margin: 1.1, lens: 14 },
  wide: { ...view(24, 33), points: WIDE, fit: [], margin: 1.03, lens: 14 },
  between: { ...view(16, 31), aim: at(-10, -70, 246), span: mm(1060, 606), phoneSpan: mm(560, 760), lens: 14 },
  mold: { ...view(30, 20), points: [...box(290, [-330, 330], [0, 690])], fit: [], margin: 1.06, lens: 16 },
  stand: { ...view(24, 34), points: ON_STAND, fit: [], margin: 1.06, lens: 16 },
  cloth: { ...view(24, 38), points: FALLING, fit: [], margin: 1.04, lens: 16 },
  brush: { ...view(20, 40), aim: at(-10, -225, 612), span: mm(700, 455), phoneSpan: mm(560, 540), lens: 18 },
  round: { ...view(100, 34), points: box(285, [-430, 430], [70, 700]), fit: [], margin: 1.04, lens: 16 },
  // (from behind the pan, the side its bottom looks to while the mold lies on its face: only from there are pan and patch seen whole)
  pan: { ...view(164, 30), aim: placed([14, -118, 14], PLACE.stand).map((v, i) => (v - (i === 2 ? 32 : 0)) * MM), span: mm(720, 488), phoneSpan: mm(450, 575), lens: 18 },
  plies: { ...view(112, 34), points: [...box(300, [-440, 440], [70, 780])], fit: [], margin: 1.04, lens: 16 },
  bag: { ...view(20, 38), points: BAGGED, fit: [], margin: 1.03, lens: 16 },
  demold: { ...view(26, 26), points: LIFTED, fit: [], margin: 1.03, lens: 16 },
  trim: { ...view(30, 40), points: ON_BACK, fit: [], margin: 1.05, lens: 16 },
  status: { ...view(54, 31), points: UPRIGHT, fit: [], margin: 1.1, lens: 14 },
});

const RESULT = {
  id: 'result', eyebrow: 'Result',
  title: text('20 main plies of 3K twill', `${PAGE}.summary[1][1]`),
  line: text('Cured, demolded, and trimmed Mk.8 shell: EL2 resin, 20 main plies of 3K twill, plus 5–10 local patch plies.', `${PAGE}.summary[1][1]`),
  phoneLine: text('EL2 resin, 20 main plies of 3K twill, plus 5–10 local patch plies.', `${PAGE}.summary[1][1]`),
  leader: null, duration: 10, travel: [0.2, 1.7], caption: [1.4, 9.0], hold: 4.6,
  camera: { early: true, ...JOIN.open,
    path: [{ t: 2.6, ...view(42, 30), fit: ['layers'], at: [4.6], margin: 1.04, lens: 14 }, { t: 6.4, ...view(49, 32), fit: ['layers'], at: [4.6], margin: 1.04, lens: 14 }, { t: 10, ...JOIN.goal, ...view(-12, 14) }] },
  pose: [], lines: [],
  light: { softbox: [[0.35, 0], [1.7, 0.8]], roll: [[0.35, 0], [1.4, -62], [8.6, -28]], environment: [[0.35, 1], [1.7, 1.25], [7.8, 1.25], [9.4, 1]] },
  channels: run(10, { open: [[0, 0], [0.5, 0], [3.4, 1], [5.9, 1], [8.9, 0]] }),
};

const GOAL = {
  id: 'goal', eyebrow: 'Goal',
  title: text('Torso support and cockpit access', `${PAGE}.chapters[0].title`),
  line: text('Add shoulder and hip support above the seat pan while preserving cockpit access and practical composite fabrication.', `${PAGE}.engineering.goal`),
  phoneLine: text('Add shoulder and hip support above the seat pan', `${PAGE}.engineering.goal`),
  leader: null, duration: 7.5, travel: [0, CUT], caption: [0.8, 6.8], hold: 4.4,
  camera: { ...JOIN.goal, path: [{ t: CUT, ...JOIN.goal, ...view(-12, 14) }, { t: 5.0, ...JOIN.goal }, { t: 7.5, ...JOIN.goal, ...view(-20, 11) }] },
  pose: [], lines: [], light: { roll: [[0, -28], [6.8, 30]] },
  channels: run(7.5),
  overlays: [
    { kind: 'mark', type: 'path', points: SPINE, hide: true, lift: mm(2), tone: '#eef2f5', weight: 2, draw: [1.0, 3.4], out: [6.4, 6.9] },
    { kind: 'mark', type: 'path', hide: true, lift: mm(2), tone: '#eef2f5', weight: 2, items: both(HIP), draw: [1.7, 2.7], out: [6.4, 6.9] },
    { kind: 'mark', type: 'path', hide: true, lift: mm(2), tone: '#eef2f5', weight: 2, items: both(SHOULDER), draw: [2.7, 3.9], out: [6.4, 6.9] },
    { kind: 'mark', type: 'point', at: at(180, -48, 169), side: 'right', label: text('Hip', `${PAGE}.engineering.goal`), draw: [2.6, 2.9], out: [6.4, 6.9] },
    { kind: 'mark', type: 'point', at: at(270, 20, 573), side: 'right', label: text('Shoulder', `${PAGE}.engineering.goal`), draw: [3.8, 4.1], out: [6.4, 6.9] },
  ],
};

// (where the work or the brush goes on above the stage, its last px fade to the page's white instead of ending in a line under the page's title)
const TOP_EDGE = { kind: 'edge', draw: [0.02, 0.2] };
// Opened wide: ply 1, plies 2 and 3, and the rest, with the first two patches between them (opened evenly, the plies hide every patch from every side).
const TRADEOFF = {
  id: 'plies', eyebrow: 'Tradeoff',
  title: text('Full-shell plies and local patches', `${PAGE}.chapters[1].title`),
  line: text('Full-shell carbon plies provide the main support, with small patches adding material only in selected regions.', `${PAGE}.chapters[1].paragraphs[0]`),
  phoneLine: text('Local patches reinforce selected areas; they are not additional full-shell plies.', 'projectData.carbonSeat.details[1].points[2]'),
  leader: null, duration: 7.5, travel: [0, CUT], caption: [0.9, 6.0], hold: 3.4,
  camera: { ...JOIN.wide, path: [{ t: CUT, ...JOIN.goal, ...view(-20, 11) }, { t: 1.8, ...JOIN.wide }, { t: 2.9, ...JOIN.between }, { t: 4.5, ...JOIN.between, ...view(10, 30), aim: at(-10, -70, 214) }, { t: 6.0, ...view(18, 24), points: [...box(275, [-300, 420], [5, 660])], fit: [], margin: 1.08, lens: 14 }, { t: 7.4, ...JOIN.mold }] },
  pose: [], lines: [], // (the key light is low while the plies stand apart: at full strength each one throws a hard edge across the patch under it, which reads as one piece more)
  light: { roll: [[0, 30], [2, -30], [4.4, 0]], key: [[0.35, 1], [1.45, 0.12], [4.5, 0.12], [5.7, 1]], environment: [[0, 1], [1.6, 1.25], [4.5, 1.25], [5.8, 1]] }, overlays: [{ ...TOP_EDGE, draw: [0.9, 1.2], out: [5.4, 5.7] }],
  channels: run(7.5, { wide: [[0, 0], [0.35, 0], [1.9, 1], [4.4, 1], [5.8, 0]] }),
};

const [UP0, UP1] = PLACE.cradle, [BACK0, BACK1] = PLACE.stand;
const MOLD = {
  id: 'mold', eyebrow: 'Mold',
  title: text('Male mold', `${PAGE}.engineering.checks[0][1]`),
  line: text('The male mold was built from 3D-printed blocks joined together, with putty filling the gaps.', `${MADE}[0].value`),
  leader: null, duration: 12, travel: [0, CUT], caption: [1.2, 10.9], hold: 5.0,
  camera: { ...JOIN.mold, path: [{ t: CUT, ...JOIN.mold }, { t: 4.9, ...JOIN.mold, ...view(24, 18) }, { t: 6.2, ...view(20, 26), points: box(300, [-400, 400], [60, 800]), fit: [], margin: 1.04, lens: 16 }, { t: 7.6, ...JOIN.stand, ...view(14, 36) }, { t: 12, ...JOIN.stand }] },
  pose: [], lines: [], clear: [{ parts: LEAVING, out: [0.2, 0.8], once: 'making' }], light: { roll: [[0, 0], [10, 20]] },
  channels: run(12, {
    gone: [[0, 0], [0.05, 0], [0.9, 1]], cradle: [[0, 0], [0.45, 0], [0.95, 1], [5.5, 1], [6.1, 0]],
    lift: [...step(0.9, 0, UP1), [5.35, UP1], [6.3, 190], [6.6, 190], [7.3, BACK1]], turn: [[0, UP0], [5.6, UP0], [7.0, BACK0]],
    close: [[0, 0], [0.92, 0], [5.1, 1, 'steady']], stand: [[0, 0], [6.3, 0], [7.0, 1]], filled: [[0, 0], [7.3, 0], [10.6, 16, 'steady']],
  }),
};

const CLOTH = {
  id: 'cloth', eyebrow: 'Cloth',
  title: text('Twill cloth', `${MADE}[1].value`),
  line: text('Twill cloth was draped over the back of the mold in separate pieces, left long past every edge.', `${MADE}[1].value`),
  leader: null, duration: 10.5, travel: [0, CUT], caption: [0.8, 9.6], hold: 9.0,
  camera: { ...JOIN.stand, path: [{ t: CUT, ...JOIN.stand }, { t: 1.0, ...JOIN.cloth }, { t: 2.0, ...JOIN.cloth }, { t: 3.4, ...JOIN.cloth, points: SHEETED }, { t: 4.4, ...JOIN.cloth, points: SHEETED }, { t: 7.0, ...JOIN.stand, ...view(23, 38), margin: 1.01 }, { t: 10.5, ...JOIN.stand, ...view(22, 38), margin: 1.01 }] },
  pose: [], lines: [], light: { roll: [[0, 20], [10.4, -30]], environment: [[0, 1], [0.6, 1.25], [9.6, 1.25], [10.4, 1]] },
  channels: run(10.5, { sides: [[0, 0], [0.5, 0], [1.2, 1], [4.4, 1 + FALL.sides, 'steady']], main: [[0, 0], [3.3, 0], [4.1, 1], [8.0, 1 + FALL.main, 'steady']] }),
};

const T1 = 0.2, BRUSHED = 5.0;
const RESIN = {
  id: 'resin', eyebrow: 'Resin',
  title: text('EL2 resin', `${PAGE}.summary[1][1]`),
  line: text('Resin was brushed on by hand.', `${MADE}[2].value`),
  leader: null, duration: 5.6, travel: [0, CUT], caption: [0.55, 5.05], hold: 2.4,
  camera: { ...JOIN.brush, path: [{ t: CUT, ...JOIN.stand, ...view(22, 38), margin: 1.01 }, { t: 1.35, ...JOIN.brush }, { t: 3.5, ...JOIN.brush, ...view(24, 38) }, { t: 5.6, ...JOIN.round }] },
  pose: [], lines: [], light: { roll: [[0, -30], [5.4, 0]], softbox: [[0, 0.8], [1.5, 0]] }, overlays: [{ ...TOP_EDGE, out: [5.3, 5.5] }],
  channels: run(5.6, { brush: [[0, 0], [T1, 0], [BRUSHED, BRUSH.end, 'steady']] }),
};

// Patch 1, plies 2 and 3, patch 2, plies 4 and 5, ... patch 10, ply 20: the first slowly, by the brush, the rest faster and faster. The camera stays behind the pan until
// the last patch is there and then goes back round the work, on the bag's side of it at the end.
const L0 = 0.9, L1 = L0 + PLIES.end, LAID = +(L1 + 0.9).toFixed(1);
const LAYUP = {
  id: 'layup', eyebrow: 'Layup',
  title: text('20 plies of 3K, 200\u00a0g/m² twill carbon cloth', 'caseStudySupplements.carbonSeat.sections[0].items[1].value'),
  line: text('Reinforcement patches cut from offcuts of the cloth were laid where the driver sits, about one every other ply.', `${MADE}[3].value`),
  // (narrow stages have room for three rows: the one sentence over the title and the line, short enough to stay whole at 368 px, where the caption is lowest)
  phoneTitle: text('Patches cut from offcuts', `${MADE}[3].value`), phoneLine: text('Laid where the driver sits, about one every other ply.', `${MADE}[3].value`),
  leader: null, duration: LAID, travel: [0, CUT], caption: [0.9, LAID - 0.9], hold: L0 + 1.7,
  camera: { ...JOIN.pan, path: [{ t: CUT, ...JOIN.round }, { t: 1.6, ...JOIN.pan }, { t: L0 + PLIES.patches[9].start, ...JOIN.pan, ...view(158, 32) }, { t: LAID, ...JOIN.plies }] },
  pose: [], lines: [], light: { roll: [[0, 0], [2, 24], [LAID, 30]] }, overlays: [{ ...TOP_EDGE, out: [LAID - 0.3, LAID - 0.1] }],
  channels: run(LAID, { lay: [[0, 0], [L0, 0], [L1, PLIES.end, 'steady']] }),
};

const [BAG0, BAG1] = PLACE.bag, B1 = 1.9, B2 = B1 + 4.4;
const BAG = {
  id: 'bag', eyebrow: 'Bag',
  title: text('Vacuum bag', `${MADE}[4].label`),
  line: text('The layup then went under a vacuum bag.', `${MADE}[4].value`),
  leader: null, duration: 10.5, travel: [0, CUT], caption: [0.9, 9.3], hold: 7.0,
  camera: { ...JOIN.bag, path: [{ t: CUT, ...JOIN.plies }, { t: 1.1, ...JOIN.bag, ...view(84, 39), points: FILM }, { t: 2.5, ...JOIN.bag, ...view(50, 40), points: SPREAD }, { t: 4.6, ...JOIN.bag, ...view(28, 39) }, { t: 8.2, ...JOIN.bag }, { t: 10.5, ...JOIN.bag, ...view(23, 36), points: FILM }] },
  pose: [], lines: [], light: { roll: [[0, 30], [10, -20]] },
  channels: run(10.5, {
    body: [[0, 0], ...step(0.5, 0, 1)], // (the 20 layers become the one laminate while the work is on the move)
    stand: [[0, 1], [0.3, 1], [0.8, 0]], lift: [[0, BACK1], [0.7, 160], [1.9, BAG1]], turn: [[0, BACK0], [0.3, BACK0], [1.6, BAG0]], hold: [[0, 0], [0.7, 0], [1.9, 1]],
    board: [[0, 0], [0.55, 0], [1.1, 1]], sheet: [[0, 0], [0.85, 0], [1.4, 1]], bag: [[0, 0], [1.0, 0], [B1, 1, 'steady'], [B2, 1 + FALL.bag, 'steady'], [8.5, 1 + FALL.bag], [10.0, 1], [10.5, 0]],
    cure: [[0, 0], [B2 + 0.3, 0], [8.3, 1]],
  }),
};

const [OVER0, OVER1] = PLACE.back;
const DEMOLD = {
  id: 'demold', eyebrow: 'Demold',
  title: text('Demolding', `${MADE}[5].label`),
  line: text('Demolded with the cloth overhang still attached.', `${MADE}[5].value`),
  leader: null, duration: 10, travel: [0, CUT], caption: [1.3, 9.1], hold: 7.6,
  camera: { ...JOIN.demold, path: [{ t: CUT, ...JOIN.bag, ...view(23, 36), points: FILM }, { t: 1.15, ...view(22, 30), points: OVER, fit: [], margin: 1.02, lens: 16 }, { t: 2.9, ...JOIN.demold, ...view(20, 28) }, { t: 7.0, ...JOIN.demold }, { t: 10, ...JOIN.trim, ...view(28, 38) }] },
  pose: [], lines: [], light: { roll: [[0, -20], [9.6, 40]], softbox: [[0, 0], [0.4, 0], [2.0, 0.8]], key: [[4.8, 1], [6.3, 0.12], [6.8, 0.12], [8.4, 1]] }, // (the key light is low while the mold goes, so its shadow does not leave the shell in one picture)
  channels: run(10, {
    sheet: [[0, 1], [0.5, 0]], hold: [[0, 1], [1.2, 0]], turn: [[0, BAG0], [0.1, BAG0], [2.4, OVER0]], lift: [[0, BAG1], [1.0, 250], [1.4, 250], [2.8, OVER1]], near: [[0, 0], [0.05, 0], [1.1, 1]],
    draw: [[0, 0], [3.4, 0], [6.6, 1]],
  }),
};

const TRIM = {
  id: 'trim', eyebrow: 'Trim',
  title: text('Trimming', `${MADE}[6].label`),
  line: text('Cut back to the final outline, with the side openings and edge notches.', `${MADE}[6].value`),
  leader: null, duration: 10, travel: [0, CUT], caption: [0.9, 9.1], hold: 8.7,
  camera: { ...JOIN.trim, path: [{ t: CUT, ...JOIN.trim, ...view(28, 38) }, { t: 5.0, ...JOIN.trim, ...view(34, 40) }, { t: 10, ...JOIN.trim, ...view(40, 32) }] },
  pose: [], lines: [], light: { roll: [[0, 40], [9.6, -40]] },
  channels: run(10, { close: step(0.1, 1, 0), filled: step(0.1, 16, 0), trim: [[0, 0], [0.5, 0], [1.2, 0.36, 'steady'], [3.8, 1, 'steady'], [4.4, 1], [6.2, 3, 'steady']], off: [[0, 0], [3.9, 0], [8.4, 6.7, 'steady']] }),
};

const STATUS = {
  id: 'status', eyebrow: 'Status',
  title: text('Complete', `${PAGE}.summary[2][1]`),
  line: text('Load and driver-fit results are not reported.', `${PAGE}.summary[2][1]`),
  leader: null, duration: 8.5, travel: [0, CUT], caption: [1.4, 7.0], hold: 3.4,
  camera: { ...JOIN.status, path: [{ t: CUT, ...JOIN.trim, ...view(40, 32) }, { t: 1.3, ...view(58, 28), points: [...box(276, [-430, 430], [40, 660])], fit: [], margin: 1.06, lens: 15 }, { t: 2.8, ...JOIN.status, ...view(58, 32) }, { t: 5.2, ...JOIN.status, ...view(48, 30) }] },
  returnHome: [5.2, 7.6],
  pose: [], lines: [], light: { roll: [[0, -40], [5.4, -26], [7.4, 0]], environment: [[0, 1], [2.6, 1.25], [5.2, 1.25], [7.2, 1]], softbox: [[0, 0.8], [5.4, 0.8], [7.4, 0]] },
  channels: run(8.5, {
    ...Object.fromEntries(['sides', 'main', 'brush', 'lay', 'body', 'cure', 'trim', 'off', 'draw', 'bag', 'gone'].map((name) => [name, step(0.01, now[name], 0)])),
    board: [[0, 1], [0.5, 1], [1.4, 0]], near: [[0, 1], [1.6, 1], [1.601, 0]], lift: [[0, OVER1], [1.1, 90], [2.5, 0]], turn: [[0, OVER0], [0.2, OVER0], [2.4, 0]],
  }),
};

export const TOUR = Object.freeze({
  key: 'carbonSeat', id: 'carbonSeat-20261223', subject: 'seat shell', title: 'Carbon fiber seat',
  sourceMotion: false, rig: RIG, assets: ASSETS, toolkit,
  parts: Object.freeze({}),
  // Where the shell stands in its 3:2 cover (measured on assets/editorial/carbon-seat-20261223/carbonSeat-wide-1800.webp, pixels darker than 245).
  footprint: Object.freeze({ x0: 0.333, x1: 0.667, y0: 0.182, y1: 0.818 }),
  // Long, narrow strips over the dark shell: they run along its bends and show them without a white patch anywhere.
  light: Object.freeze({
    surround: Object.freeze({ low: 0.46, high: 0.92 }),
    strips: Object.freeze([{ at: [-0.3, 0.92, 0.3], long: [1, 0.1, 0.1], size: [7, 62], level: 3.4 }, { at: [0.95, 0.2, 0.3], long: [0.1, 1, 0], size: [6, 52], level: 3 }, { at: [-0.92, 0.1, 0.4], long: [0, 1, 0.1], size: [6, 48], level: 2.4 }]),
  }),
  chapters: Object.freeze([{ id: 'design', label: 'Design', from: 0 }, { id: 'fabrication', label: 'Fabrication', from: 3 }]),
  beats: Object.freeze([RESULT, GOAL, TRADEOFF, MOLD, CLOTH, RESIN, LAYUP, BAG, DEMOLD, TRIM, STATUS]),
});
export { placed };
export default TOUR;
