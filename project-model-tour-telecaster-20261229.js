// The guitar's model tour (2026-12-29), on the shared engine (project-model-tour-20261221.js) and renderer. Two chapters: Design (the parts and
// their places, the frets, the two pickups, the neck's joint, the wires' ways) and Fabrication (strips, the wires' holes, glue, router, template and hand drill,
// sanding, the coats, the hardware, the strings). The rig is project-model-tour-tele-rig-20261229.js, the live pictures
// project-model-tour-tele-live-20261229.js. Words on stage are the page's own, each with the field it is read from. What is recorded and what is
// schematic: tools/telecaster-20261229/README.md.
import { UNIT as U } from './telecaster-frame-20261229.js';
import { toolkit } from './project-model-tour-toolkit-20261223.js';
import { PARTS } from './project-model-tour-tele-data-20261229.js';
import { live, withLive } from './project-model-tour-tele-live-20261229.js';
import { FAR, GONE, PRE_END, RESTING, RIG, WAY_ROUND, spot } from './project-model-tour-tele-rig-20261229.js';

const DEG = Math.PI / 180, CUT = 0.001, PAGE = 'caseStudyData.telecaster.', MORE = 'caseStudySupplements.telecaster.sections';
const text = (value, source) => Object.freeze({ text: value, source }), item = (s, i, value) => ({ title: (label) => text(label, `${MORE}[${s}].items[${i}].label`), line: text(value, `${MORE}[${s}].items[${i}].value`) });
const says = (s, i, eyebrow, label, value) => { const own = item(s, i, value); return { eyebrow, title: own.title(label), line: own.line, leader: null }; };
// A view from az degrees round the guitar (0 from its thin strings' side, the neck to the right) and el degrees up; spans in millimetres.
const view = (az, el) => ({ dir: [Math.sin(az * DEG) * Math.cos(el * DEG), -Math.cos(az * DEG) * Math.cos(el * DEG), Math.sin(el * DEG)] });
const see = (az, el, at, wide, high, phone = null, more = {}) => ({ ...view(az, el), aim: spot(at), span: [wide * U, high * U], margin: 1, lens: 14, ...(phone ? { phoneSpan: [phone[0] * U, phone[1] * U] } : {}), ...more });

const of = (...groups) => groups.flatMap((group) => PARTS[group].slice(1));
const HARDWARE = Object.keys(PARTS).filter((group) => PARTS[group][0] && !['body', 'wires', 'strings'].includes(group)), UNITS = of(...HARDWARE), STRINGS = of('strings'), WIRES = of('wires'), FRETS = of('neck').filter((name) => name.startsWith('fret_')), ALL = [...of('body'), ...UNITS, ...STRINGS, ...WIRES];
const JOINED = of('neck', 'neckScrews'), SEEN = ['pots', 'jack_body'];
const grain = (parts, out, back) => ({ parts, ...(out ? { out } : { out: [-0.2, -0.1] }), ...(back ? { in: back } : {}), dissolve: true });

const now = { ...RESTING };
function run(duration, own = {}) { // each beat's channels start from what the one before it left
  const channels = {};
  for (const name of Object.keys(own)) if (!RIG.channels.includes(name)) throw new Error(`no channel ${name}`);
  for (const name of RIG.channels) {
    const keys = [...(own[name] || [])];
    if (!keys.length || keys[0][0] > 0) keys.unshift([0, now[name]]);
    if (keys.at(-1)[0] < duration) keys.push([duration, keys.at(-1)[1]]);
    channels[name] = keys; now[name] = keys.at(-1)[1];
  }
  return channels;
}
const at = (t, before, after) => [[0, before], [t, before], [+(t + CUT).toFixed(3), after]]; // changed at one moment, while nobody sees it
const settle = (from, to, turns, high) => { // a plucked string: it swings and comes to rest (its phase runs on)
  const keys = [[0, 0], [from - 0.12, 0], [from, high, 'start']]; for (let i = 1; i <= 8; i++) keys.push([from + (to - from) * i / 8, i === 8 ? 0 : high * Math.exp(-3.4 * i / 8), 'steady']);
  return { swing: keys, phase: [[0, 0], [from, 0], [to, 2 * Math.PI * turns, 'steady']] };
};

const HOME = see(-28, 62, [345, 0, 0], 1060, 640, [1040, 700]);
const JOIN = Object.freeze({
  home: HOME,
  apart: see(-24, 44, [350, 0, 60], 1150, 560, [1130, 700]),
  frets: see(0, 74, [345, 0, 20], 1040, 440, [930, 600]),
  swing: see(-6, 62, [190, 10, 30], 620, 360, [500, 520]),
  joint: see(18, 22, [76, -19, 4], 460, 230, [300, 300]),
  ways: see(-16, 62, [40, -22, 0], 500, 340, [380, 430]),
  board: see(-14, 58, [48, -8, 0], 740, 560, [540, 640]),
  boring: see(-24, 34, [62, -112, 0], 460, 280, [420, 380]),
  gluing: see(-14, 50, [28, -70, 0], 420, 290, [260, 320]),
  clamped: see(-30, 40, [45, 0, 0], 760, 540, [580, 680]),
  router: see(-34, 38, [48, 0, 70], 800, 560, [600, 700]),
  cutting: see(-12, 47, [-34, -34, 8], 345, 215, [230, 280]),
  outline: see(-20, 56, [48, 0, 0], 600, 430, [470, 560]),
  laser: see(-14, 50, [52, 0, 10], 520, 380, [420, 500]),
  drill: see(-20, 30, [-20, -120, 20], 430, 300, [330, 400]),
  holes: see(-24, 40, [-6, 0, 40], 330, 235, [260, 320]),
  sanding: see(-28, 42, [62, 0, 6], 500, 370, [430, 500]),
  coats: see(-24, 52, [80, 0, 40], 720, 480, [540, 640]),
  fitting: see(-26, 46, [90, -6, 30], 640, 440, [470, 580]),
});

// ---- Design ----
const RESULT = {
  id: 'result', eyebrow: 'Result', title: text('A finished, playable guitar', `${PAGE}chapters[3].title`), line: text('I built its walnut body from seventeen raw strips.', `${PAGE}chapters[3].paragraphs[0]`),
  leader: null, duration: 4.6, travel: [0.2, 1.2], caption: [0.8, 4.1], hold: 2.4,
  camera: { early: true, ...JOIN.home, path: [{ t: 2.0, ...JOIN.home }, { t: 4.6, ...JOIN.home, ...view(-22, 58) }] },
  pose: [], lines: [], channels: run(4.6),
};
const LAYOUT = {
  id: 'layout', ...says(1, 4, 'Layout', 'One routed body', 'Neck, bridge, pickups and controls all take their place from one routed body.'),
  duration: 7.4, travel: [0, CUT], caption: [0.7, 6.9], hold: 5.2,
  camera: { ...JOIN.apart, path: [{ t: CUT, ...JOIN.home, ...view(-22, 58) }, { t: 1.9, ...JOIN.apart }, { t: 6.0, ...JOIN.apart, ...view(-12, 44) }, { t: 7.4, ...JOIN.apart, ...view(-8, 50) }] },
  pose: [], lines: [], clear: [grain(STRINGS, [0, 0.5], [6.7, 7.2])],
  channels: run(7.4, Object.fromEntries([['guard', 0.9, 5.0], ['controls', 0.7, 5.6], ['front', 1.2, 4.7], ['rear', 1.05, 5.0], ['bridge', 0.95, 5.4], ['jack', 1.2, 5.3], ['neck', 0.4, 5.6], ['screws', 0.4, 5.8], ['ferrules', 1.1, 5.2]].map(([name, up, back]) => [name, [[0, 0], [up, 0], [up + 1.2, 1], [back, 1], [back + 1.2, 0]]]))),
};
const FRETTED = {
  id: 'frets', ...says(1, 0, 'Scale', 'Frets and bridge', 'Each fret shortens the string by the same ratio, and the 12th halves it. That fixes where the bridge must sit.'),
  duration: 9.2, travel: [0, CUT], caption: [0.6, 8.7], hold: 7.0,
  camera: { ...JOIN.frets, path: [{ t: CUT, ...JOIN.apart, ...view(-8, 50) }, { t: 1.4, ...JOIN.frets, stop: true }, { t: 9.2, ...JOIN.frets }] },
  pose: [], lines: [], clear: [grain(FRETS, [0, 0.4], [1.2, 1.3]), grain(STRINGS, [0, 0.4], [6.6, 7.2])],
  channels: run(9.2, { frets: [[0, 22], [0.5, 22], [0.501, 0], [1.4, 0], [4.2, 22, 'steady']], slide: [[0, 0], [0.4, 0], [1.3, -26], [5.7, -26], [6.6, 0]] }),
  overlays: [live(['halves'], [4.3, 4.7], [8.6, 9.0])],
};
const PICKUPS = {
  id: 'pickups', ...says(1, 1, 'Sound', 'Two pickup positions', 'The string swings far over the neck pickup and sounds warm there. Close to the bridge it moves little and sounds bright.'),
  duration: 10.2, travel: [0, CUT], caption: [0.6, 9.7], hold: 8.0,
  camera: { ...JOIN.swing, path: [{ t: CUT, ...JOIN.frets }, { t: 1.5, ...JOIN.swing, stop: true }, { t: 10.2, ...JOIN.swing }] },
  pose: [], lines: [], clear: [grain(STRINGS.filter((name) => name !== 'string_3'), [0, 0.5], [9.6, 10.1])],
  channels: run(10.2, { only: [[0, 0], [0.55, 0], [0.551, 3], [9.55, 3], [9.551, 0]], swing: [[0, 0], [1.2, 0], [2.0, 30], [8.6, 30], [9.4, 0]], phase: [[0, 0], [1.2, 0], [9.4, 2 * Math.PI * 5, 'steady'], [9.5, 0]], lever: [[0, 0], [5.0, 0], [5.4, 1], [9.3, 1], [9.6, 0]] }),
  overlays: [live(['swing'], [1.7, 2.2], [8.7, 9.2])],
};
const JOINT = {
  id: 'joint', ...says(1, 2, 'Neck joint', 'Neck joint', 'The neck was bought finished. A close pocket and four screws hold it against the pull of the strings.'),
  duration: 7.0, travel: [0, CUT], caption: [0.6, 6.5], hold: 5.2,
  camera: { ...JOIN.joint, path: [{ t: CUT, ...JOIN.swing }, { t: 1.7, ...JOIN.joint }, { t: 5.9, ...JOIN.joint, ...view(18, 24) }, { t: 7.0, ...JOIN.joint, ...view(8, 34) }] },
  pose: [], lines: [], clear: [grain([...STRINGS, ...WIRES, ...UNITS.filter((name) => !JOINED.includes(name))], [0, 0.6], null)],
  channels: run(7.0, { cutY: [[0, GONE], [0.6, GONE], [1.7, -19], [5.9, -19], [6.9, GONE]], neck: [[0, 0], [1.6, 0], [2.3, 1], [2.9, 1], [3.9, 0]], screws: [[0, 0], [1.6, 0], [2.3, 1], [3.8, 1], [4.8, 0]] }),
};
const WIRING = {
  id: 'wiring', ...says(1, 3, 'Wiring', 'Ways for the wires', 'Holes drilled before the glue-up, a slot cut from the front and a hole from the side carry the wires inside the body.'),
  duration: 7.2, travel: [0, CUT], caption: [0.7, 6.7], hold: 5.2,
  camera: { ...JOIN.ways, path: [{ t: CUT, ...JOIN.joint, ...view(8, 34) }, { t: 1.7, ...JOIN.ways }, { t: 7.2, ...JOIN.ways, ...view(-10, 58) }] },
  pose: [], lines: [], clear: [grain([...STRINGS, ...UNITS.filter((name) => !JOINED.includes(name) && !SEEN.includes(name))], null, null), grain(JOINED, [0, 0.6], null), grain(SEEN, null, [0.8, 1.4]), grain(WIRES, null, [0.8, 1.4])],
  channels: run(7.2, { strung: at(0.02, 1, 0), wired: [[0, 1]], cutZ: [[0, 40], [1.0, 24], [2.6, 5.4], [6.0, 5.4], [6.9, 24], [7.19, 24], [7.2, 400]] }),
  overlays: [live(['ways'], [2.6, 3.1], [5.9, 6.3])],
};
// ---- Fabrication ----
const STRIPS = {
  id: 'strips', ...says(2, 0, 'Stock', 'Walnut strips', 'Seventeen numbered walnut strips cost less than one large blank.'),
  duration: 6.0, travel: [0, CUT], caption: [0.7, 5.5], hold: 4.2,
  camera: { ...JOIN.board, path: [{ t: CUT, ...JOIN.ways, ...view(-10, 58) }, { t: 1.5, ...JOIN.board }, { t: 6.0, ...JOIN.board }] },
  pose: [], lines: [], clear: [grain(ALL, [0, 0.45], null)],
  channels: run(6.0, { board: at(0.5, 0, 1), kit: at(0.5, 1, 0), wired: at(0.5, 1, 0), layout: at(0.5, 0, 1), order: [[0, 0], [0.55, 0], [3.6, 1, 'steady']], gap: [[0, 14]], brown: at(0.5, FAR, GONE), primer: at(0.5, FAR, GONE), white: at(0.5, FAR, GONE), round: at(0.5, 1, 0), holes: at(0.5, 1, 0), ways: at(0.5, 1, 0), pre: at(0.5, 99, 0) }),
  overlays: [live(['numbers'], [0.6, 0.9], [5.6, 5.95])],
};
const LOW = of('strip_11', 'strip_12', 'strip_13'), HIGH = of('strip_8', 'strip_9'), REST = Array.from({ length: 17 }, (unused, i) => `strip_${i + 1}`).flatMap((group) => of(group)).filter((name) => !LOW.includes(name) && !HIGH.includes(name));
const PREDRILL = { // (the strips a way goes through stand alone, first the low three, then the high two; then all of them again, a gap between each)
  id: 'predrill', ...says(2, 1, 'Pre-drilling', 'Wire holes first', 'The inner wire holes were drilled in the strips first: once they are glued, a drill cannot reach them.'),
  duration: 7.4, travel: [0, CUT], caption: [0.6, 6.9], hold: 3.3,
  camera: { ...JOIN.boring, path: [{ t: CUT, ...JOIN.board }, { t: 1.1, ...JOIN.boring }, { t: 5.3, ...JOIN.boring, ...view(-20, 36) }, { t: 7.4, ...JOIN.board }] },
  pose: [], lines: [], clear: [grain(REST, [0, 0.45], [6.0, 6.5]), grain(HIGH, [0, 0.45], [4.05, 4.35]), grain(LOW, [3.85, 4.15], [5.8, 6.2]), grain(of('drill', 'bit_way'), [5.4, 5.7], [0.6, 1.0])],
  channels: run(7.4, { pre: [[0, 0], [PRE_END - CUT, PRE_END - CUT, 'steady'], [PRE_END, 99]], low: [[0, 0], [0.4, 0], [1.0, 1], [4.3, 1], [4.8, 0]], high: [[0, 0], [0.5, 0], [0.6, 1], [5.35, 1], [6.0, 0]] }),
};
const GLUE = {
  id: 'glue', ...says(2, 2, 'Glue-up', 'Glue-up', 'Titebond III and a night in the clamps make them one board.'),
  duration: 8.0, travel: [0, CUT], caption: [0.6, 7.5], hold: 6.0,
  camera: { ...JOIN.clamped, path: [{ t: CUT, ...JOIN.board }, { t: 0.9, ...JOIN.gluing }, { t: 1.8, ...JOIN.gluing }, { t: 3.4, ...JOIN.clamped }, { t: 8.0, ...JOIN.clamped, ...view(-34, 44) }] },
  pose: [], lines: [],
  channels: run(8.0, { glue: [[0, 0], [0.4, 0], [1.9, 1, 'steady']], clamps: [[0, 0], [1.8, 0], [3.0, 1], [5.5, 1], [6.5, 0]], grip: [[0, 0], [3.0, 0], [4.2, 1], [5.2, 1], [5.6, 0]], gap: [[0, 14], [2.0, 14], [3.0, 4], [4.2, 0]], squeeze: [[0, 0], [3.7, 0], [4.7, 1]], scrape: [[0, 0], [6.3, 0], [7.7, 1]] }),
};
const ROUTED = {
  id: 'router', ...says(2, 3, 'CNC routing', 'Routing', 'Screws at the four corners hold the board while a ShopBot CNC router cuts the pockets and the outline.'),
  duration: 11.4, travel: [0, CUT], caption: [0.7, 10.9], hold: 9.4,
  camera: { ...JOIN.cutting, path: [{ t: CUT, ...JOIN.clamped, ...view(-34, 44) }, { t: 1.3, ...JOIN.router, stop: true }, { t: 2.0, ...JOIN.router }, { t: 3.6, ...JOIN.cutting }, { t: 7.2, ...JOIN.cutting, ...view(-16, 50) }, { t: 8.4, ...JOIN.outline }, { t: 11.4, ...JOIN.outline, ...view(-16, 60) }] },
  pose: [], lines: [], clear: [grain(of('router', 'gantry', 'brush', 'bed', 'hold'), [-0.2, -0.1], [0.05, 0.7]), grain(['spindle', 'collet', 'carriage', ...of('gantry')], [2.6, 3.2], null), grain(['brush', 'brush_ring'], [2.2, 2.8], null), grain(['cutter'], [9.8, 10.3], null)],
  channels: run(11.4, { board: at(0.02, 1, 0), layout: at(0.02, 1, 0), glue: at(0.02, 1, 0), squeeze: at(0.02, 1, 0), scrape: at(0.02, 1, 0), mill: at(0.03, 0, 1), cut: [[0, 0], [0.9, 1.3], [WAY_ROUND[1] + 0.7, WAY_ROUND[1] + 0.1, 'steady']], lift: [[0, 60], [0.9, 0], [9.9, 0], [10.9, 170]] }),
};
const TEMPLATE = {
  id: 'template', ...says(2, 4, 'Template and drilling', 'Laser-cut template', 'I laser-cut a template to check the pockets and to place the jack hole drilled from the side.'),
  duration: 10.4, travel: [0, CUT], caption: [0.7, 9.9], hold: 8.4,
  camera: { ...JOIN.holes, path: [{ t: CUT, ...JOIN.outline, ...view(-16, 60) }, { t: 0.55, ...JOIN.outline, ...view(-16, 60) }, { t: 0.56, ...JOIN.laser, cut: true }, { t: 2.3, ...JOIN.laser }, { t: 3.6, ...JOIN.drill }, { t: 6.1, ...JOIN.drill }, { t: 7.2, ...JOIN.holes }, { t: 10.4, ...JOIN.holes }] },
  pose: [], lines: [], clear: [grain([...of('router', 'gantry', 'brush', 'bed', 'hold', 'offcut_head', 'offcut_tail'), 'body', ...of('plugs', 'plug_jack', 'plug_ways')], [0, 0.45], [2.5, 3.0]), grain(of('sheet', 'laser'), [1.9, 2.4], null)],
  channels: run(10.4, { mill: at(0.5, 1, 0), lift: at(0.5, 170, 0), cut: at(0.5, 9.4, 99), offcut: at(0.5, 0, 1), sheet: [[0, 0], [0.5, 0], [0.501, 1], [2.45, 1], [2.451, 0]], laser: [[0, 0], [0.6, 0], [1.8, 1, 'steady'], [2.4, 1.5]], template: [[0, 0], [2.451, 0], [2.6, 0.05], [3.6, 1], [9.0, 1], [9.9, 0]], ways: at(4.6, 0, 1), holes: at(6.9, 0, 1), drill: [[0, 0], [3.6, 0], [3.61, 0.01], [9.4, 6.2, 'steady'], [9.401, 0]] }),
};
const SANDED = {
  id: 'sanding', ...says(2, 5, 'Sanding', 'Sanding', 'Rounded edges and sanding prepare the walnut for its finish.'),
  duration: 5.0, travel: [0, CUT], caption: [0.5, 4.5], hold: 3.4,
  camera: { ...JOIN.sanding, path: [{ t: CUT, ...JOIN.holes }, { t: 1.0, ...JOIN.sanding }, { t: 5.0, ...JOIN.sanding, ...view(-36, 44) }] },
  pose: [], lines: [], channels: run(5.0, { sand: [[0, 0], [0.7, 0], [4.5, 1, 'steady'], [4.501, 0]], round: [[0, 0], [0.7, 0], [4.5, 1, 'steady']] }),
};
const COATS = {
  id: 'finish', ...says(2, 6, 'Finish', 'Finish coats', 'A brown sealer, primer, sanding and white coats from spray cans took more than a week.'),
  duration: 10.0, travel: [0, CUT], caption: [0.6, 9.5], hold: 7.8,
  camera: { ...JOIN.coats, path: [{ t: CUT, ...JOIN.sanding, ...view(-36, 44) }, { t: 1.2, ...JOIN.coats }, { t: 10.0, ...JOIN.coats, ...view(-18, 56) }] },
  pose: [], lines: [], clear: [grain(of('masks', 'handle'), [-0.2, -0.1], [0.1, 0.7]), grain(of('can'), null, [6.0, 6.4]), grain(of('masks', 'handle'), [9.3, 9.8], null)],
  channels: run(10.0, { masked: at(0.02, 0, 1), brown: [[0, GONE], [0.9, -190], [2.9, 380, 'steady'], [3.0, FAR]], primer: [[0, GONE], [3.0, -390], [4.9, 380, 'steady'], [5.0, FAR]], sand: [[0, 0], [4.9, 0], [4.901, 0.3], [6.0, 0.62, 'steady'], [6.001, 0]], white: [[0, GONE], [6.2, -190], [9.0, 380, 'steady'], [9.1, FAR]], can: [[0, 0], [6.0, 0], [6.001, 0.001], [6.2, 0.001], [9.0, 1, 'steady'], [9.3, 1], [9.301, 0]], spray: [[0, 0], [6.2, 0], [6.4, 1], [8.9, 1], [9.1, 0]] }),
};
const FIT = [['front', 'neckPickup', 0.4], ['rear', 'bridgePickup', 1.2], ['bridge', 'bridge', 1.5], ['guard', 'guard', 2.2], ['controls', 'controls', 3.5], ['neck', 'neck', 4.2], ['jack', 'jack', 4.9], ['screws', 'neckScrews', 5.4], ['ferrules', 'ferrules', 5.7]];
const FITTED = {
  id: 'fitting', ...says(2, 7, 'Assembly', 'Hardware and electronics', 'The bought neck, the Fender Deluxe Drive pickups and the controls go on after the finish.'),
  duration: 8.4, travel: [0, CUT], caption: [0.6, 7.9], hold: 6.4,
  camera: { ...JOIN.fitting, path: [{ t: CUT, ...JOIN.coats, ...view(-18, 56) }, { t: 1.4, ...JOIN.fitting }, { t: 8.4, ...JOIN.fitting, ...view(-16, 52) }] },
  pose: [], lines: [], clear: [...FIT.map(([, group, from]) => grain(of(group), null, [from, from + 0.4])), grain(of('straps'), null, [5.6, 6.0]), grain(WIRES, null, [0.6, 1.1])],
  channels: run(8.4, { masked: at(0.02, 1, 0), kit: at(0.02, 0, 1), wired: at(0.02, 0, 1), ...Object.fromEntries(FIT.map(([name, , from]) => [name, [[0, 1], [from + 0.1, 1], [from + 1.5, 0]]])) }),
};
const PLAYED = {
  id: 'strung', eyebrow: 'Strung', title: text('Strung and playable', `${PAGE}chapters[3].paragraphs[0]`), line: text('Completed guitar is playable with Fender Deluxe Drive pickups.', `${PAGE}engineering.checks[2][2]`),
  leader: null, duration: 7.6, travel: [0, CUT], caption: [0.6, 6.0], hold: 4.4,
  camera: { ...JOIN.home, path: [{ t: CUT, ...JOIN.fitting, ...view(-16, 52) }, { t: 2.4, ...JOIN.home, ...view(-22, 56) }, { t: 5.0, ...JOIN.home, ...view(-24, 58) }, { t: 7.4, ...JOIN.home }] },
  returnHome: [6.2, 7.5], pose: [], lines: [],
  channels: run(7.6, { strung: [[0, 0], [0.4, 0], [3.0, 1, 'steady']], ...settle(3.5, 6.0, 9, 5) }),
};
// The beats are written at an easy pace and shown a little quicker: every moment of a beat times one number.
function paced(beat, by) {
  const t = (v) => +(v * by).toFixed(4), window = (w) => (w ? w.map(t) : w), keys = (list) => list.map(([when, ...rest]) => [t(when), ...rest]);
  return { ...beat, duration: t(beat.duration), travel: window(beat.travel), caption: window(beat.caption), hold: t(beat.hold), ...(beat.returnHome ? { returnHome: window(beat.returnHome) } : {}),
    camera: { ...beat.camera, path: beat.camera.path.map((key) => ({ ...key, t: t(key.t) })) }, channels: Object.fromEntries(Object.entries(beat.channels).map(([name, list]) => [name, keys(list)])),
    ...(beat.clear ? { clear: beat.clear.map((own) => ({ ...own, out: window(own.out), ...(own.in ? { in: window(own.in) } : {}) })) } : {}),
    ...(beat.overlays ? { overlays: beat.overlays.map((own) => ({ ...own, draw: window(own.draw), out: window(own.out) })) } : {}) };
}
const DESIGN = [RESULT, LAYOUT, FRETTED, PICKUPS, JOINT, WIRING], FABRICATION = [STRIPS, PREDRILL, GLUE, ROUTED, TEMPLATE, SANDED, COATS, FITTED, PLAYED];
export const TOUR = Object.freeze({
  key: 'telecaster', id: 'telecaster-20261229', subject: 'electric guitar', title: 'Telecaster Guitar',
  sourceMotion: false, rig: RIG, toolkit: withLive(toolkit), parts: {},
  footprint: Object.freeze({ x0: 0.131, x1: 0.869, y0: 0.192, y1: 0.808 }),
  chapters: Object.freeze([{ id: 'design', label: 'Design', from: 0 }, { id: 'fabrication', label: 'Fabrication', from: DESIGN.length }]),
  beats: Object.freeze([...DESIGN, ...FABRICATION].map((beat) => paced(beat, 0.93))),
});
export default TOUR;
