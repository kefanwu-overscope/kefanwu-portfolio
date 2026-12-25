// A sample to look at the seat's package, its fold and its two kits in the page's real engine, renderer and lights. It is not a page
// of the site: `node tools/seat-mk7-20261224/shoot.cjs` serves it, and the package, in place of the vine robot's. The words are that page's.
import { plasmaCutter } from '/project-model-tour-plasma-cutter-20261224.js';
import { foldingSeat, UNIT } from '/project-model-tour-seat-fold-20261224.js';
import { sheetBender, strokeAt } from '/project-model-tour-sheet-bender-20261224.js';
import { SHEET_BENDS } from '/seat-sheet-20261224.js';

const query = new URLSearchParams(location.search), number = (name, other) => Number(query.get(name) ?? other), BEND = query.get('bend') || 'earL', whole = query.has('whole');
const TABLE = { origin: [0, 0, 0.6], turn: number('turn', 0) }, BENCH = { origin: [0, 0, 1.0], turn: number('turn', 0) };
// `stage`: 1 the plasma cutter, 2 the bender, 3 the fold alone, 4 the package. `done`: how far that scene is, 0 to 1 (or the number given to shoot.cjs).
const doneOf = ({ channels }) => globalThis.__at ?? channels.done;
const before = (name) => { const order = ['wingLip', 'hipEnd', 'hipLip', 'archLip', 'ear', 'head', 'wing', 'hip', 'arch', 'pan'], k = order.indexOf(SHEET_BENDS.find((b) => b.name === name).kind); return query.has('flat') ? [] : SHEET_BENDS.filter((b) => order.indexOf(b.kind) < k).map((b) => b.name); };
// one bend: the bar comes down (to 0.2), the leaf swings and returns (to 0.8), the bar goes up
const bending = (p) => { const d = doneOf(p), stroke = Math.max(0, Math.min(1, (d - 0.2) / 0.6)); return { ...strokeAt(BEND, stroke), lift: 60 * (Math.max(0, 1 - d / 0.2) + Math.max(0, (d - 0.8) / 0.2)) }; };
const STAGES = ['wingLip', 'hipEnd', 'hipLip', 'archLip', 'ear', 'head', 'wing', 'hip', 'arch', 'pan'];
let cutter = null, bender = null;
const seat = foldingSeat({ shown: (pose) => {
  const s = pose.channels.stage;
  if (s === 1) return { bends: 0, rims: 0, place: cutter.place };
  if (s === 2) { const { amount } = bending(pose); return { bends: { ...Object.fromEntries(before(BEND).map((n) => [n, 1])), [BEND]: amount }, rims: 0, ...bender.sheetIn(BEND, { along: number('along', 0) }) }; }
  if (s === 3) { const d = doneOf(pose) * 4, groups = [['wingLip', 'hipEnd', 'hipLip', 'archLip'], ['ear', 'head'], ['wing', 'hip', 'arch'], ['pan']], bends = {}; groups.forEach((g, i) => g.forEach((kind) => { const u = Math.max(0, Math.min(1, d - i)); bends[kind] = u * u * (3 - 2 * u); })); return { bends, rims: 0 }; }
  return null;
} });
cutter = plasmaCutter({ sheet: seat.sheet, frame: TABLE, shown: (pose) => (pose.channels.stage === 1 ? { cut: doneOf(pose), waste: number('waste', 1), line: number('line', whole ? 2.4 : 0), ...(whole ? { fade: [3000, 5000] } : {}) } : null) });
bender = sheetBender({ frame: BENCH, shown: (pose) => { if (pose.channels.stage !== 2) return null; const { leaf, lift } = bending(pose); return { bend: BEND, leaf, lift, bar: query.get('bar') || 'long', ...(whole ? { fade: [3000, 5000] } : {}) }; } });

const ASSETS = Object.freeze({ ...cutter.assets, sets: [['plasma-cutter'], ['sheet-bender']], files: { ...cutter.files, ...bender.files }, parts: [...cutter.parts, ...bender.parts], finish: async (tools) => { const all = [await cutter.finish(tools), await bender.finish(tools)]; return { get: (name) => all[0].get(name) || all[1].get(name), dispose: () => all.forEach((f) => f.dispose()) }; } });
const RIG = Object.freeze({
  channels: Object.freeze(['stage', 'done']), prepare: () => ({ groups: {} }),
  pose: (state, { channels = {}, t = 0 } = {}) => { const stage = Math.round(channels.stage), pose = { ...channels, stage }; return { channels: pose, t, wheel: 0, key: `${stage}|${pose.done}|${globalThis.__at}` }; },
  transform(state, pose, part) {
    if (seat.has(part.name)) return seat.place(part.name, pose);
    if (cutter.has(part.name)) return cutter.placeOf(part.name, pose);
    if (bender.has(part.name)) return bender.placeOf(part.name, pose);
    return { position: part.position, quaternion: part.quaternion, visible: pose.channels.stage === 4 && (query.has('all') || !/^(Pad|Belt|Lap|Shoulder|Buckle|Latch|Seam|Slide|Adjuster|Side rail)/.test(part.name)) };
  },
  carry: (state, pose, group, point) => point, points: {}, procedural: [...seat.procedural, ...cutter.procedural],
});
const text = (value, source) => ({ text: value, source }), WORDS = text('Reinforced build', 'projectData.vineRobot.gallery[6].caption');
const LIGHT = { softbox: [[0, 1]], environment: [[0, 1.1]], key: [[0, 1]], fill: [[0, 1]], sky: [[0, 1]] };
const view = (aim, az, el, mm) => { const a = number('az', az) * Math.PI / 180, e = number('el', el) * Math.PI / 180, wide = number('mm', mm) * UNIT; return { dir: [Math.cos(a) * Math.cos(e), Math.sin(a) * Math.cos(e), Math.sin(e)], fit: [], aim: aim.map((v, k) => v + UNIT * number('xyz'[k], 0)), span: [wide, wide], margin: 1 }; };
const beat = (id, stage, duration, camera) => ({ eyebrow: 'Result', title: WORDS, line: WORDS, leader: null, travel: [0, 0.001], caption: [0.2, duration - 0.2], hold: duration / 2, pose: [], lines: [], light: LIGHT, id, duration, camera, channels: { stage: [[0, stage], [duration, stage]], done: [[0, 0], [duration, 1, 'steady']] } });
export const TOUR = Object.freeze({
  key: 'vineRobot', id: 'vineRobot-20261205', subject: 'vine robot', title: 'Vine everting robot', sourceMotion: false, rig: RIG, assets: ASSETS,
  footprint: Object.freeze({ x0: 0.333, x1: 0.667, y0: 0.194, y1: 0.806 }), parts: {},
  beats: [beat('whole', 4, 2, view([0.2, 0, 1], -145, 30, 700)), beat('cut', 1, 12, view(TABLE.origin, -60, 34, 700)), beat('bend', 2, 6, view(BENCH.origin, -60, 22, 700)), beat('fold', 3, 8, view([0.2, 0, 0.9], -145, 30, 900)), beat('end', 4, 2, view([0.2, 0, 1], -145, 30, 700))],
});
