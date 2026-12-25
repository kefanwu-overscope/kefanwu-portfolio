// The round body's own sample (seven-tours-20261223): it grows out and closes, alone, through the page's real engine, renderer and
// lights. It is not a page of the site: tools/model-tour/vine-bamboo/shoot.cjs serves it in place of the vine tour's data module.
// (The three-chamber body and the bamboo one are in the tour's own sample, tools/model-tour/vine-sample.)
import { bodyFrame, roundBodyParts } from '/project-model-tour-vine-bodies-20261223.js';

const MM = 0.00661;
// It lies flat, its mouth to the right and its closed end to the left.
const LYING = { x: [-1, 0, 0], y: [0, 0, 1], z: [0, 1, 0], unit: MM };
const round = roundBodyParts({ name: 'sample-round', frame: bodyFrame({ ...LYING, origin: [260 * MM, 0, 1] }), progress: (pose) => pose.channels.round });
const NAMES = new Set(round.parts.map((p) => p.name));
const RIG = Object.freeze({
  deferParts: true, precompile: true,
  channels: Object.freeze(['round', 'grow']),
  prepare: () => ({ groups: {} }),
  pose: (state, { channels = {}, t = 0 } = {}) => ({ channels, t, wheel: 0, key: Object.values(channels).join() }),
  transform(state, pose, part) {
    const c = pose.channels, still = [0, 0, 0, 1];
    if (NAMES.has(part.name)) return { position: [(1 - c.grow) * 9, 0, 0], quaternion: still, visible: c.grow > 0 };
    return { position: part.position, quaternion: part.quaternion, visible: false };
  },
  carry: (state, pose, group, point) => point,
  points: {},
  procedural: [...round.parts],
});
const text = (value, source) => ({ text: value, source });
const view = (az, el) => { const a = az * Math.PI / 180, e = el * Math.PI / 180; return { dir: [Math.sin(a) * Math.cos(e), -Math.cos(a) * Math.cos(e), Math.sin(e)] }; };
const mm = (...v) => v.map((n) => n * MM), at = (x, y = 0, z = 0) => [x * MM, y * MM, 1 + z * MM];
const LIGHT = { softbox: [[0, 1]], environment: [[0, 1.05]], key: [[0, 1]], fill: [[0, 1]], sky: [[0, 1]] };
const REST = { round: [[0, 0]], grow: [[0, 0]] };
const say = { title: text('Interchangeable vine bodies', 'caseStudyData.vineRobot.chapters[0].title'), line: text('The three bodies were made from single-side TPU-coated fabric joined with heat-sealed seams.', 'projectData.vineRobot.details[4].points[1]') };

// (t in the beat; the body's middle is x 0, its mouth at x 235, its flat end at x -235)
const ROUND_WAY = [
  { t: 0.001, ...view(-34, 26), aim: at(-20), span: mm(640, 330), phoneSpan: mm(300, 560), phone: { ...view(-60, 34) } },
  { t: 8, ...view(-40, 24), aim: at(-60), span: mm(600, 320), phoneSpan: mm(280, 540), phone: { ...view(-62, 32) } },
];
const NOSE_WAY = [
  { t: 0.001, ...view(-46, 24), aim: at(-215), span: mm(250, 160), phoneSpan: mm(220, 240) },
  { t: 8, ...view(-46, 24), aim: at(-215), span: mm(250, 160), phoneSpan: mm(220, 240) },
];
const beat = (id, duration, way, channels) => ({ id, eyebrow: 'Fabrication', ...say, leader: null, duration, travel: [0, 0.001], caption: [0.4, duration - 0.4], hold: duration - 1, camera: { ...view(20, 40), fit: [], aim: at(0), span: mm(500, 300), margin: 1, path: way }, pose: [], lines: [], light: LIGHT, channels: Object.fromEntries(Object.entries({ ...REST, ...channels }).map(([name, keys]) => [name, keys.length > 1 ? keys : [...keys, [duration, keys[0][1]]]])) }); // (held to its end: the next beat's first value is not drifted to)
export const TOUR = Object.freeze({
  key: 'vineRobot', id: 'vineRobot-20261205', subject: 'vine robot', title: 'Vine everting robot', sourceMotion: false, rig: RIG,
  footprint: Object.freeze({ x0: 0.333, x1: 0.667, y0: 0.194, y1: 0.806 }), parts: {},
  beats: [
    { ...beat('before', 1, undefined, {}), eyebrow: 'Result', caption: [0.2, 0.9], hold: 0.5, camera: { ...view(12, 52), fit: [], aim: at(0), span: mm(700, 400), margin: 1 } },
    beat('round', 8, ROUND_WAY, { grow: [[0, 1], [8, 1]], round: [[0.6, 0], [6.0, 1, 'steady'], [8, 1]] }),
    beat('nose', 8, NOSE_WAY, { grow: [[0, 1], [8, 1]], round: [[0.6, 0], [6.0, 1, 'steady'], [8, 1]] }),
    { ...beat('after', 1.2, undefined, { grow: [[0, 1], [1, 0]], round: [[0, 1]] }), eyebrow: 'Status', caption: [0.3, 1.1], hold: 0.8, camera: { home: true } },
  ],
});
export { round };
