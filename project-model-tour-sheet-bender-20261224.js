// A sheet metal bender for a tour (seven-tours-20261223): loaded parts (tour.assets) and their places, and where the seat's sheet
// lies in it for any of its bends. How to use it: tools/seat-mk7-20261224/README.md, "The sheet bender". Its model and generator:
// that folder. Schematic: which bender the seat was bent on, in what order and on which clamp bars is not recorded.
//
// `stroke` says how far one bend is: 0 flat and clamped, 1 bent and the leaf down again. The leaf goes a little past the angle and the
// sheet springs back as it lets go. No state is kept, so a seek lands on the same picture from either side.
import { FACE, UNIT } from './project-model-tour-seat-fold-20261224.js';
import { fileShader, slotFinishes } from './project-model-tour-seat-kits-20261224.js';
import { ROLL, SHEET_BENDS } from './seat-sheet-20261224.js';

export const FILE = 'sheet-bender.5770e225612f4ed5.glb.gz';
export const STEP = 1 / 24;
// mm, in the machine's axes: x along the bend, y away from the operator, z up from the bed's top, the leaf's hinge at y 0, z 0.
// long and short: the two clamp bars; nose: how far behind the bend's first line the bar's edge stands; spring: how much further the
// leaf goes than the bend (a share of it)
export const BENDER = Object.freeze({ long: 1290, short: 372, nose: 0.8, spring: 0.02, working: 930 });
export const SLOTS = Object.freeze({
  'Bed, dark slate paint': { color: '#3f4346', metalness: 0.05, roughness: 0.5 },
  'Bed top, ground steel': { color: '#a3a6a8', metalness: 0.92, roughness: 0.34 },
  'Bed slots, black resin': { color: '#1d1d1f', metalness: 0, roughness: 0.6 },
  'Clamp bar, steel': { color: '#716c65', metalness: 0.86, roughness: 0.44, finish: { spangle: { size: 40 } } },
  'Clamp bar, worn mustard': { color: '#6b5828', metalness: 0.08, roughness: 0.72, finish: { spangle: { size: 60 } } },
  'Leaf, dark steel': { color: '#45484c', metalness: 0.7, roughness: 0.46 },
  'Leaf front, cream paint': { color: '#8f8370', metalness: 0, roughness: 0.85 },
  'Leaf band, dark red paint': { color: '#4a1109', metalness: 0, roughness: 0.85 },
  'Leaf band, red paint': { color: '#821f0e', metalness: 0, roughness: 0.85 },
  'Handles, bright steel': { color: '#b4b7ba', metalness: 0.95, roughness: 0.24 },
  'Grips and knobs, black': { color: '#202022', metalness: 0, roughness: 0.5 },
});
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), smooth = (u) => { u = clamp(u); return u * u * (3 - 2 * u); };
const bendOf = (name) => { const bend = SHEET_BENDS.find((b) => b.name === name); if (!bend) throw new Error(`Sheet bender: no bend called ${name}`); return bend; };

// One bend's stroke: the leaf's angle (degrees) and the bend's own amount (1: as in the finished seat).
export function strokeAt(name, stroke) {
  const full = bendOf(name).angle * 180 / Math.PI, over = 1 + BENDER.spring, up = smooth(clamp(stroke) / 0.62), down = smooth((clamp(stroke) - 0.68) / 0.32);
  const amount = stroke <= 0.68 ? over * up : over - BENDER.spring * smooth((stroke - 0.68) / 0.06);
  return { leaf: full * over * up * (1 - down), amount };
}
// How far in front of the hinge... behind it (y, mm) the bend begins, so that the leaf lies on the sheet at the end of its way and never
// goes into it before.
export const lineOf = (name) => { const most = bendOf(name).angle * (1 + BENDER.spring); return ROLL[2] / UNIT * Math.tan(most / 2) + 0.03; };

// options:
//   shown   (pose) => null, or { bend, leaf = 0, lift = 0, bar = 'long', machine = 1, fade = [240, 600] }: which bend is in it (a name in
//           SHEET_BENDS), the leaf's angle, how far the clamp bar is up (mm), which bar, the machine's presence (0 gone) and where it goes white
//           with its distance from the bend's middle, mm (gone before its two ends: a picture that shows the whole machine gives its own)
//   frame   where the hinge's middle stands in the model's units, and the machine's turn about the upright, degrees
export function sheetBender({ shown, name = 'bender', base = './assets/model-tour/seat-mk7-20261224/', wait = 4000, frame = { origin: [0, 0, 0], turn: 0 } } = {}) {
  if (typeof shown !== 'function') throw new Error('Sheet bender: shown(pose) says what is in it.');
  const a = (frame.turn || 0) * Math.PI / 180, c = Math.cos(a), n = Math.sin(a), o = frame.origin, turn = [0, 0, Math.sin(a / 2), Math.cos(a / 2)];
  const way = ([x, y, z]) => [c * x - n * y, n * x + c * y, z], point = (p) => way(p).map((v, k) => o[k] + UNIT * v);
  // The sheet in it, for foldingSeat: { held, place }. The parent panel lies on the bed, its bend's middle at x 0; `along` moves it along the bed, mm.
  const sheetIn = (bendName, { along = 0, up = 0 } = {}) => {
    const bend = bendOf(bendName), side = Math.sign(bend.along[0] * bend.on[1] - bend.along[1] * bend.on[0]) * bend.way, A = way([-side, 0, 0]), O = way([0, -1, 0]), W = way([0, 0, bend.way]);
    const axis = (k) => [0, 1, 2].map((i) => bend.along[k] * A[i] + bend.on[k] * O[i]), X = axis(0), Y = axis(1), middle = (bend.near[0] + bend.near[1]) / 2, f = [bend.at[0] + bend.along[0] * middle, bend.at[1] + bend.along[1] * middle], at = point([along, lineOf(bendName), FACE / UNIT + up]);
    return { held: bend.of, place: [X, Y, W, at.map((v, i) => v - X[i] * f[0] - Y[i] * f[1])] };
  };
  const state = (pose) => { const s = shown(pose); return s ? { leaf: 0, lift: 0, bar: 'long', machine: 1, fade: [240, 600], ...s } : null; };
  const top = 2 * FACE / UNIT, about = (degrees) => { const h = -degrees * Math.PI / 360, s = Math.sin(h), w = Math.cos(h); return [turn[3] * s, turn[2] * s, turn[2] * w, turn[3] * w]; }; // (the turn about the upright after the leaf's own)
  const PLACES = {
    bed: () => ({ position: o, quaternion: turn }), leaf: (s) => ({ position: o, quaternion: about(s.leaf) }),
    ...Object.fromEntries(['long', 'short'].map((bar) => [`bar-${bar}`, (s) => ({ position: point([0, lineOf(s.bend) + BENDER.nose, top + 0.02 + s.lift]), quaternion: turn, visible: s.bar === bar })])),
  };
  function at(id, pose) {
    const s = state(pose); if (!s) return { position: o, quaternion: turn, scale: [1, 1, 1], visible: false };
    const { visible = true, ...own } = PLACES[id](s);
    return { ...own, scale: [1, 1, 1], visible: visible && s.machine > 0.002, opacity: 1, fade: { focus: point([0, 0, 0]), near: s.fade[0] * UNIT, far: s.fade[1] * UNIT, presence: smooth(s.machine) } };
  }
  const plain = Object.freeze({ machine: true, shader: fileShader({ step: STEP }) });
  const parts = Object.freeze(Object.keys(PLACES).map((id) => Object.freeze({ name: `${name}-${id}`, file: 'sheet-bender', node: `bender-${id}`, material: plain, place: (channels, pose) => at(id, pose) })));
  const files = Object.freeze({ 'sheet-bender': Object.freeze({ file: FILE, scale: UNIT }) }), finish = async ({ THREE }) => slotFinishes({ THREE, slots: SLOTS });
  return { parts, files, finish, point, sheetIn, has: (part) => part.startsWith(`${name}-`), placeOf: (part, pose) => at(part.slice(name.length + 1), pose),
    assets: Object.freeze({ base, wait, sets: [['sheet-bender']], files, parts, finish }) };
}
