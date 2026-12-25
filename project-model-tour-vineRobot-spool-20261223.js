// Two sample beats of the vine robot's tour (seven-tours-20261223): the strip and the spool, and the three bodies changing places on the
// one outlet. Everything that moves is project-model-tour-vine-spool-20261223.js; this file only stages it, so that it can be judged
// by itself (tools/model-tour/vine-spool/serve.cjs). The whole tour (-vineRobot-20261223.js) takes its kit and its two beats from here.
import { vineSpoolKit } from './project-model-tour-vine-spool-20261223.js';

export const MM = 0.00661;
const DEG = Math.PI / 180, range = (prefix, from, to) => Array.from({ length: to - from + 1 }, (unused, i) => `${prefix}${from + i}`);
export const VINE = 'Functional vine — growing outer wall, rolling tip, inner retu';
export const PARTS = Object.freeze({
  stub: [VINE, 'outlet_tube_end'], converter: ['mat_printed_part_30', 'mat_aero_part_5', 'outlet_band'], screws: ['converter_screws'], spool: ['mat_printed_part_35', 'mat_steel_part_0'], wall: ['mat_glass_part_0'],
  // The reinforcement: its plates, the three C-shaped brackets with their screws, the connectors, the feet.
  frame: ['mat_aero_part_3', 'mat_aero_part_6', 'mat_aero_part_0', 'mat_aero_part_1', ...range('mat_printed_part_', 0, 29), ...range('bracket_screws_', 1, 3), 'mat_printed_part_33', 'mat_printed_part_34', 'mat_printed_part_37'],
});
const FRAME = new Set(PARTS.frame);
export const KIT = vineSpoolKit({ MM, nodes: { spool: PARTS.spool, round: PARTS.converter, stub: PARTS.stub, screws: PARTS.screws, wall: PARTS.wall }, state: ({ channels }) => ({ vine: Math.round(channels.vine ?? -1), home: (channels.vine ?? -1) < 0, paid: channels.paid ?? 0, off: channels.off ?? 0, screws: channels.screws ?? 0, see: channels.see ?? 1, clear: channels.clear ?? 0 }) });

export const RIG = Object.freeze({
  deferParts: true, precompile: true,
  // vine: -1 the robot as it stands on the cover, 0 the round body, 1 the three-chamber one, 2 the bamboo one; paid: how much of its tape is out (0 to 1);
  // off: how far it and its converter are drawn off; screws: 0 in, 1 out; see: 1 solid, less = the body's film is seen through; clear: the pail's wall, 0 as it is, 1 clear; frame: how far the reinforcement has slid back.
  channels: Object.freeze(['vine', 'paid', 'off', 'screws', 'see', 'clear', 'frame']),
  prepare(manifest) {
    if (manifest.project !== 'vineRobot') throw new Error('Vine spool tour: not the vine robot model.');
    const names = new Set(manifest.nodes.map((node) => node.name));
    for (const name of [...PARTS.spool, ...PARTS.screws, ...PARTS.frame, 'mat_printed_part_30', VINE]) if (!names.has(name)) throw new Error(`Vine spool tour: part ${name} missing.`);
    return { groups: {} };
  },
  pose: (state, { channels = {}, t = 0 } = {}) => ({ channels, t, wheel: 0, key: Object.values(channels).join() }),
  transform(state, pose, part) {
    if (KIT.has(part.name)) return KIT.place(part.name, pose);
    const own = KIT.hasNode(part.name) ? KIT.node(part, pose) : null; if (own) return own;
    // (down off the pail's own screws first, then back, all of it as one: its open side is to the outlet)
    const back = FRAME.has(part.name) ? pose.channels.frame || 0 : 0;
    return { position: [part.position[0] + Math.max(0, back - 0.02) * 1800 * MM, part.position[1], part.position[2] - Math.min(1, back / 0.02) * 6 * MM], quaternion: part.quaternion, visible: back < 0.999 };
  },
  points: {}, procedural: KIT.parts,
});

const text = (value, source) => ({ text: value, source }), mm = (...values) => values.map((n) => n * MM);
// A view from az degrees round the robot (0 from its near side, -90 from its outlet, 180 from its far side: there the bodies grow to the reader's right) and el degrees up.
const view = (az, el) => ({ dir: [Math.sin(az * DEG) * Math.cos(el * DEG), -Math.cos(az * DEG) * Math.cos(el * DEG), Math.sin(el * DEG)] });
const place = (x, y, z) => [x * MM, y * MM, z * MM];
const kept = (duration, channels) => Object.fromEntries(Object.entries(channels).map(([name, keys]) => [name, keys.at(-1)[0] < duration - 0.001 ? [...keys, [duration - 0.0005, keys.at(-1)[1]]] : keys]));
const ROBOT_LIGHT = { softbox: [[0, 0.8]], sheen: [[0, 1]], roll: [[0, 30]], environment: [[0, 0.85]], key: [[0, 0.95]], fill: [[0, 0.6]], sky: [[0, 0.55]] };

// (the sample begins and ends in the page's own light)
const FROM_PAGE = { softbox: [[0, 0], [0.9, 0.8]], sheen: [[0, 0], [0.9, 1]], roll: [[0, 30]], environment: [[0, 1], [0.9, 0.85]], key: [[0, 1], [0.9, 0.95]], fill: [[0, 1], [0.9, 0.6]], sky: [[0, 1], [0.9, 0.55]] };

const SPOOL_LONG = 8.4;
const SPOOL_BEAT = {
  // The pail without its reinforcement, as it was first built, and its wall clear. The spool winds the strip and then the body on, stops, and lets them out again
  // the other way about; the view goes in to the spool as the body comes in, and back out with it.
  id: 'spool', eyebrow: 'Spool',
  title: text('Outlet and drivetrain', 'projectData.vineRobot.details[2].title'),
  line: text('Uneverted bodies wind onto an internal spool on two flanged ball bearings', 'projectData.vineRobot.details[2].points[2]'),
  leader: null, duration: SPOOL_LONG, travel: [0, 0.001], caption: [1.2, 8.0], hold: 4,
  camera: { ...view(-154, 18), lens: 18, fit: [], aim: place(-240, 0, 205), span: mm(900, 420), margin: 1,
    path: [
      { t: 0.001, ...view(-150, 17), aim: place(-265, 0, 212), span: mm(920, 555), phoneSpan: mm(850, 560), phone: { ...view(-146, 19), aim: place(-262, 0, 212) } },
      { t: 1.0, ...view(-153, 18), aim: place(-265, 0, 212), span: mm(920, 555), phoneSpan: mm(850, 560), phone: { ...view(-150, 20), aim: place(-262, 0, 212) } },
      { t: 4.2, ...view(-158, 22), aim: place(-98, 0, 217), span: mm(650, 456), phoneSpan: mm(560, 520), phone: { ...view(-156, 23), aim: place(-98, 0, 214) } },
      { t: SPOOL_LONG, ...view(-152, 18), aim: place(-265, 0, 212), span: mm(920, 555), phoneSpan: mm(850, 560), phone: { ...view(-146, 20), aim: place(-262, 0, 212) } },
    ] },
  light: FROM_PAGE, pose: [], lines: [],
  channels: kept(SPOOL_LONG, { vine: [[0, 0]], paid: [[0, 0.62], [1.0, 0.62], [4.0, 0.21], [4.5, 0.21], [7.7, 0.62]], off: [[0, 0]], screws: [[0, 0]], see: [[0, 1], [0.3, 1], [1.1, 0.26], [7.5, 0.26], [8.3, 1]], clear: [[0, 0], [0.4, 0], [1.2, 1]], frame: [[0, 0], [0.05, 0], [1.25, 1, 'start']] }),
};
const BODIES_LONG = 17.6;
const BODIES_BEAT = {
  // Each body goes in on the spool; the screws come out; the converter comes off and draws its body and strip out behind it; the next goes on the other way about.
  // The reinforcement stays off, so that all three are seen on the one spool, and comes back when the last of them is out.
  id: 'three-bodies', eyebrow: 'Bodies',
  title: text('Interchangeable vine bodies', 'caseStudyData.vineRobot.chapters[0].title'),
  line: text('Circular, three-partition, and stick-reinforced bodies', 'caseStudyData.vineRobot.engineering.checks[1][2]'),
  leader: null, duration: BODIES_LONG, travel: [0, 0.001], caption: [0.6, 15.8], hold: 6,
  camera: { ...view(-150, 18), lens: 16, fit: [], aim: place(-330, 0, 200), span: mm(1150, 520), margin: 1,
    path: [
      { t: 0.001, ...view(-152, 18), aim: place(-265, 0, 212), span: mm(920, 555), phoneSpan: mm(850, 560), phone: { ...view(-146, 20), aim: place(-262, 0, 212) } },
      { t: 2.2, ...view(-152, 19), aim: place(-330, 0, 206), span: mm(1000, 600), phoneSpan: mm(835, 600), phone: { ...view(-142, 21), aim: place(-268, 0, 200) } },
      { t: BODIES_LONG, ...view(-145, 20), aim: place(-335, 0, 206), span: mm(1000, 600), phoneSpan: mm(835, 600), phone: { ...view(-139, 21), aim: place(-275, 0, 198) } },
    ] },
  light: ROBOT_LIGHT, pose: [], lines: [],
  channels: kept(BODIES_LONG, {
    vine: [[0, 0], [4.2, 0], [4.201, 1], [12.3, 1], [12.301, 2]],
    paid: [[0, 0.62], [0.2, 0.62], [2.2, 0], [6.35, 0], [8.55, 1], [9.4, 1], [11.2, 0], [13.8, 0], [15.8, 1]],
    off: [[0, 0], [2.65, 0], [4.2, 1, 'start'], [4.201, 1], [5.8, 0, 'stop'], [11.45, 0], [12.3, 1, 'start'], [12.301, 1], [13.4, 0, 'stop']],
    screws: [[0, 0], [2.2, 0], [2.65, 1], [5.8, 1], [6.3, 0], [11.15, 0], [11.45, 1], [13.4, 1], [13.8, 0]], see: [[0, 1]], clear: [[0, 1], [16.1, 1], [17.1, 0]], frame: [[0, 1], [16.0, 1], [17.2, 0, 'stop']] }),
};
// (not a beat of the tour: frame 0, still, so that the page can stop on it)
const END = {
  id: 'end', eyebrow: 'Status', title: text('45 runs across three body types.', 'caseStudyData.vineRobot.summary[1][1]'), line: text('Completed experiment', 'caseStudyData.vineRobot.engineering.checks[3][3]'),
  leader: null, duration: 1.5, travel: [0, 0.001], caption: [1.3, 1.4], hold: 1, camera: { home: true }, pose: [], lines: [],
  light: { softbox: [[0, 0]], sheen: [[0, 0]], roll: [[0, 0]], environment: [[0, 1]], key: [[0, 1]], fill: [[0, 1]], sky: [[0, 1]] },
  channels: { vine: [[0, -1]], paid: [[0, 0]], off: [[0, 0]], screws: [[0, 0]], see: [[0, 1]], clear: [[0, 0]], frame: [[0, 0]] },
};

export const TOUR = Object.freeze({
  key: 'vineRobot', id: 'vineRobot-spool-20261223', subject: 'vine robot', title: 'Vine everting robot', sourceMotion: false, rig: RIG,
  light: { sheen: { surround: { low: 0.3, high: 0.6 }, strips: [{ at: [0, 0.75, 0.66], long: [0, 0.66, -0.75], size: [12, 60], level: 5 }, { at: [-0.2, 0.95, 0.1], long: [1, 0, 0], size: [16, 75], level: 2.6 }] } },
  footprint: Object.freeze({ x0: 0.333, x1: 0.667, y0: 0.194, y1: 0.806 }), parts: PARTS,
  chapters: Object.freeze([{ id: 'design', label: 'Design', from: 0 }]), beats: Object.freeze([SPOOL_BEAT, BODIES_BEAT, END]),
});
