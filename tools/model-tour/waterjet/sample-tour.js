// The sheet-cutting kit's own sample (seven-tours-20261223), through the page's real engine, renderer and lights: the waterjet beat of the
// vine robot's new tour alone, as it is (project-model-tour-vine-sheets-20261223.js). Two more pieces show the rest of the kit: `?bare`, a cut
// with no machine and a bright line, and `?disc`, another outline. It is not a page of the site: `node tools/model-tour/waterjet/shoot.cjs`
// serves it in place of the vine tour's data module. The words are the page's own.
import { createSheetCut, createCutParts, turnOf, circleRing, roundedRect, SHEETS } from '/project-model-tour-waterjet-20261223.js';
import { waterjetMachine, basinAt } from '/project-model-tour-waterjet-machine-20261223.js';
import { SHEET_BEAT, SHEET_LONG, SHEET_PARTS, SHEET_CHANNELS, MACHINE, KIT as PLATE, placeSheetPart } from '/project-model-tour-vine-sheets-20261223.js';
import { PLATE_OUTLINE, PLATE_WINDOWS, PLATE_HOLES, PLATE_THICKNESS } from '/project-model-tour-vine-plate-20261223.js';

const query = new URLSearchParams(location.search), bare = query.has('bare'), other = bare || query.has('disc');
const MM = 0.00661, LENGTH = other ? 9 : SHEET_LONG;
export const FRAME = Object.freeze({ origin: [0, 0, 1], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1], unit: MM });
const windows = [0, 1, 2, 3, 4, 5].map((k) => PLATE_HOLES.length + k);
const plate = () => createSheetCut({
  outline: PLATE_OUTLINE, openings: [...PLATE_HOLES, ...PLATE_WINDOWS], thickness: PLATE_THICKNESS, sheet: { margin: 26 },
  done: 'holes', order: () => [...PLATE_HOLES.keys(), ...[1, 0, 3, 2, 5, 4].map((k) => windows[k])],
  from: [-150, -60], startAt: [70, 90], clock: { from: 0.3, to: 6 },
  lift: { from: 6.12, to: 8.2, clear: 46, at: [0, 6, 96], turn: turnOf([1, 0, 0], 14) },
});
// Another outline through the same kit, to see that it takes any: a wavy steel disc with a big opening, 72 holes in rows, of
// which the first is cut by itself and the rest a row at a time, and slots. Not one of the site's parts.
const disc = () => {
  const row = (r, turn) => Array.from({ length: 24 }, (unused, i) => { const a = (i / 24) * 2 * Math.PI + turn; return { kind: 'hole', ring: circleRing([r * Math.cos(a), r * Math.sin(a)], 4) }; });
  const slot = (i) => { const a = (i / 6) * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a); return { kind: 'window', ring: roundedRect(-8, -4.5, 8, 4.5, 4.4).map(([x, y]) => [c * (x + 50) - s * y, s * (x + 50) + c * y]) }; };
  return createSheetCut({
    outline: Array.from({ length: 480 }, (unused, i) => { const a = (i / 480) * 2 * Math.PI, r = 93.5 + 1.5 * Math.cos(12 * a); return [r * Math.cos(a), r * Math.sin(a)]; }),
    openings: [...row(68, 0), ...row(76, 0.087), ...row(84, 0.174), ...[0, 1, 2, 3, 4, 5].map(slot), { kind: 'window', ring: circleRing([0, 0], 34) }],
    thickness: 5.08, sheet: { margin: 22 }, from: [-40, -30], order: (loops) => loops,
    stages: [{ loops: [0], from: 0.3, to: 0.75 }, { loops: Array.from({ length: 23 }, (unused, i) => 1 + i), from: 0.85, to: 1.35, together: true }, { loops: Array.from({ length: 24 }, (unused, i) => 24 + i), from: 1.4, to: 1.9, together: true },
      { loops: Array.from({ length: 24 }, (unused, i) => 48 + i), from: 1.95, to: 2.45, together: true }, { loops: [72, 73, 74, 75, 76, 77, 78], from: 2.5, to: 4.3 }, { loops: 'outline', from: 4.35, to: 6 }],
    lift: { from: 6.12, to: 8.2, clear: 46, at: [0, 6, 96], turn: turnOf([1, 0, 0], 14) },
  });
};
// The room round the sheet: the whole tank while the machine is shown, then only what stands about the cut.
const reach = ({ near }) => [2400 + (150 - 2400) * near ** 0.5, 3600 + (285 - 3600) * near ** 0.5];
export const CUT = !other ? PLATE.cut : bare ? plate() : disc();
// (the disc's sheet is held too: two clamps at its front edge and two at its back, over the slats to each side of its middle)
const held = other && !bare ? [-38.1, 38.1].flatMap((x) => [-1, 1].map((side) => ({ at: [x, side * (CUT.sheet.y[1] - 10)], out: [0, side] }))) : [];
export const KIT = !other ? PLATE : createCutParts(CUT, { name: 'cut', frame: FRAME, metal: SHEETS[bare ? 'aluminium' : 'steel'], clock: (pose) => pose.channels.cut, machine: !bare, water: bare ? false : basinAt([0, 0]), clamps: held, ...(bare ? { line: { color: '#2f7dff', wide: 2.6, tail: 90 } } : {}) });
const machine = !other ? MACHINE : bare ? null : waterjetMachine(KIT, { shown: ({ channels }) => ({ bed: channels.bed, bridge: channels.bridge, head: channels.head, fade: reach(channels) }) });
const RIG = Object.freeze({
  channels: SHEET_CHANNELS,
  prepare: () => ({ groups: {} }),
  pose: (state, { channels = {}, t = 0 } = {}) => ({ channels, t, wheel: 0, key: Object.values(channels).join() }),
  transform(state, pose, part) {
    const { channels } = pose;
    if (!other) return placeSheetPart(part.name, pose) || { position: part.position, quaternion: part.quaternion, visible: false };
    if (!KIT.has(part.name)) return machine?.has(part.name) ? machine.place(part.name, pose) : { position: part.position, quaternion: part.quaternion, visible: false };
    return KIT.place(part.name, channels.cut, { all: channels.bed, piece: channels.piece, fade: reach(channels), machine: !machine || machine.live(pose) });
  },
  carry: (state, pose, group, point) => point,
  points: {},
  procedural: other ? KIT.parts : SHEET_PARTS,
});
const text = (value, source) => ({ text: value, source });
const view = (az, el) => { const a = az * Math.PI / 180, e = el * Math.PI / 180; return { dir: [Math.sin(a) * Math.cos(e), -Math.cos(a) * Math.cos(e), Math.sin(e)] }; };
const at = (x, y, z) => KIT.point([x, y, z]), mm = (...v) => v.map((n) => n * MM);
const LIGHT = { softbox: [[0, 1]], environment: [[0, 1.1]], key: [[0, 1]], fill: [[0, 1]], sky: [[0, 1]] };

// The view of the other two: the machine whole, in to the sheet, a slow drift while it is cut, and up with the piece.
const WAY = [
  { t: 0.001, ...view(-23, 18), aim: at(200, 140, 235), span: mm(3000, 2840), phoneSpan: mm(2900, 3000), lens: 28, phone: { ...view(-24, 20) } },
  { t: 1.0, ...view(-20, 19), aim: at(200, 140, 235), span: mm(2900, 2780), phoneSpan: mm(2800, 2900), lens: 28, phone: { ...view(-28, 22) } },
  { t: 2.5, ...view(-17, 44), aim: at(0, 0, 0), span: mm(410, 280), phoneSpan: mm(262, 400), phone: { ...view(-76, 46) } },
  { t: 6.05, ...view(-10, 47), aim: at(0, 2, 0), span: mm(394, 268), phoneSpan: mm(252, 384), phone: { ...view(-82, 49) } },
  { t: 8.2, ...view(-9, 57), aim: at(0, 6, 92), span: mm(400, 280), phoneSpan: mm(240, 360), phone: { ...view(-81, 60) } },
  { t: 9, ...view(-8, 58), aim: at(0, 6, 92), span: mm(394, 276), phoneSpan: mm(236, 354), phone: { ...view(-80, 61) } },
];
const PATH = bare ? [{ ...WAY[2], t: 0.001 }, ...WAY.slice(3)] : WAY;

const OTHER = {
  duration: LENGTH, travel: [0, 0.001], caption: [2.0, 7.6], hold: 5,
  camera: { ...view(-16, 46), lens: 17, fit: [], aim: at(0, 0, 0), span: mm(350, 240), margin: 1, path: PATH },
  overlays: [{ kind: 'edge', foot: true, draw: [0.05, 0.2], out: [7.6, 7.9] }],
  channels: { cut: [[0, 0], [LENGTH, LENGTH, 'steady']], bed: [[0, 1], [6.9, 1], [7.7, 0]], bridge: [[0, 1], [LENGTH, 1]], head: [[0, 1], [7.4, 1], [7.7, 0]], piece: [[0, 1], [LENGTH, 1]], near: [[0, 0], [1.1, 0], [2.4, 1], [LENGTH, 1]] },
};

export const TOUR = Object.freeze({
  key: 'vineRobot', id: 'vineRobot-20261205', subject: 'vine robot', title: 'Vine everting robot', sourceMotion: false,
  rig: RIG, ...(machine ? { assets: machine.assets } : {}),
  footprint: Object.freeze({ x0: 0.333, x1: 0.667, y0: 0.194, y1: 0.806 }), parts: {},
  beats: [
    { id: 'before', eyebrow: 'Result', title: text('Reinforced build', 'projectData.vineRobot.gallery[6].caption'), line: text('Reinforced build', 'projectData.vineRobot.gallery[6].caption'), leader: null, duration: 1, travel: [0, 0.4], caption: [0.2, 0.9], hold: 0.5,
      camera: { ...view(-24, 24), fit: [], aim: at(0, -40, 200), span: mm(3000, 2840), margin: 1 }, pose: [], channels: { cut: [[0, 0]], bed: [[0, 0]], bridge: [[0, 0]], head: [[0, 0]], piece: [[0, 0]], near: [[0, 0]] }, lines: [], light: LIGHT },
    {
      id: 'sheet', eyebrow: 'Waterjet',
      title: text('Aluminum + A36 fabrication', 'projectData.vineRobot.tools[5]'),
      line: text('Most of the reinforcement parts were waterjet-cut. Open cutouts preserved debugging visibility.', 'projectData.vineRobot.details[3].points[2]'),
      leader: null, ...(other ? OTHER : SHEET_BEAT), pose: [], lines: [], light: LIGHT,
    },
    { id: 'after', eyebrow: 'Status', title: text('Reinforced build', 'projectData.vineRobot.gallery[6].caption'), line: text('Reinforced build', 'projectData.vineRobot.gallery[6].caption'), leader: null, duration: 1.2, travel: [0.1, 1], caption: [0.3, 1.1], hold: 0.8, camera: { home: true }, pose: [], channels: { cut: [[0, LENGTH]], bed: [[0, 0]], bridge: [[0, 0]], head: [[0, 0]], piece: [[0, 0]], near: [[0, 0]] }, lines: [], light: LIGHT },
  ],
});
