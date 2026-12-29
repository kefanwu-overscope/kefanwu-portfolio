// The waterjet beat of the vine robot's new tour (seven-tours-20261223): one side plate cut from its aluminium sheet and the three C-shaped
// brackets from a sheet of steel in its mill scale, one after the other under one head. The cuts, their parts and the machine
// (project-model-tour-waterjet-20261223.js), and the beat's own times, cameras and channels; the words are the tour's.
// Plate and brackets are the model's own parts; how the sheets were laid out and in what order they were cut is not recorded (schematic).
import { createSheetCut, createCutParts, turnOf, SHEETS } from './project-model-tour-waterjet-20261223.js';
import { waterjetMachine, basinAt } from './project-model-tour-waterjet-machine-20261223.js';
import { PLATE_OUTLINE, PLATE_WINDOWS, PLATE_HOLES, PLATE_THICKNESS } from './project-model-tour-vine-plate-20261223.js';
import { BRACKETS, BRACKET_THICKNESS, laidOut } from './project-model-tour-vine-brackets-20261223.js';

const MM = 0.00661, DEG = Math.PI / 180;
// (a phone or a tablet held upright: read once, when the page loads)
const UPRIGHT = typeof matchMedia === 'function' && matchMedia('(orientation: portrait), (max-width: 767px)').matches;
export const SHEET_LONG = 13.85;
export const SHEET_FRAME = Object.freeze({ origin: [0, 0, 1], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1], unit: MM });
const HOLES = PLATE_HOLES.length;
// The machine stands with a slat to each side of every window of the plate, so what the jet lets go falls between two of them.
const MIDDLE = [0, -230], STANDOFF = 4;

// The aluminium sheet, its plate's middle at 0, 0, two clamps on its front edge and two on its back one, each over a slat. The small holes
// are cut when the scene opens, the head standing up as such a machine's does between two cuts; it comes down on to the first window.
export const CUT = createSheetCut({
  outline: PLATE_OUTLINE, openings: [...PLATE_HOLES, ...PLATE_WINDOWS], thickness: PLATE_THICKNESS, sheet: { x: [-172, 172], y: [-131, 131] },
  done: 'holes', order: () => [...PLATE_HOLES.keys(), ...[1, 0, 3, 2, 5, 4].map((k) => HOLES + k)],
  from: [-150, -60], startAt: [147, -40], clock: { from: 1.02, to: 4.95 },
  // (up and back, clear of the head while that cuts the steel in front of it)
  lift: { from: 5.05, to: 6.4, clear: 60, at: [0, 44, 92], turn: turnOf([1, 0, 0], 6) },
});
const SLAT = 76.2, over = (x) => (Math.round(x / SLAT - 0.5) + 0.5) * SLAT;
export const CLAMPS = Object.freeze([-1, 1].flatMap((side) => [-1, 1].map((end) => Object.freeze({ at: [end * over(114), side * 121], out: [0, side] }))));
// The steel sheet in front of it, the brackets nested: one hooked into the other, the third beside them, all three cut round in the
// scene, their holes before it. Two clamps to its left and two to its right, on the slat just beyond the edge.
// (the head goes out of the picture to the right while the plate comes up, and begins the first bracket there, once the view is half way over)
const NEST = [-106.1, -406.3], [HIGH, MID, LOW] = BRACKETS, UP = 92;
// (hooked together they can only part one over the other: each comes up a little higher than the one it slides off)
const lift = (from, x, up) => ({ from, to: from + 1.6, clear: 60 + up, at: [x, -320, UP + up] });
const nested = [[MID, [204, 10], 0, { startAt: [290, -380], lift: lift(11.29, 288, 0) }], [LOW, [0, 0], 180, { startAt: [-26, -262], lift: lift(11.29, -296, 0) }], [HIGH, [-69, 48], 0, { startAt: [-24, -210], lift: lift(11.29, -4, 16) }]];
export const STEEL = createSheetCut({
  pieces: nested.map(([bracket, at, degrees, more]) => ({ ...laidOut(bracket, [NEST[0] + at[0], NEST[1] + at[1]], degrees), ...more })), thickness: BRACKET_THICKNESS,
  sheet: { x: [-333, 333], y: [-560, -200] }, kerf: 1.6, rim: 1.0, rapid: 1.8, done: 'holes', from: [298, -384], clock: { from: 6.5, to: 11.17 },
});
export const STEEL_CLAMPS = Object.freeze([-1, 1].flatMap((side) => [-300, -462].map((y) => Object.freeze({ at: [side * 319, y], out: [side, 0] }))));
const clock = (pose) => pose.channels.cut, jet = { standoff: STANDOFF, wide: 1.6 }, spray = { size: 2.2, splash: 2.4 };
// (its water is pale, not basinAt's dark grey, which going white round the plate looked like a ring of smoke)
export const KIT = createCutParts(CUT, { name: 'cut', frame: SHEET_FRAME, metal: SHEETS.aluminium, clock, water: { ...basinAt(MIDDLE), tone: '#8b9694', toward: [0, -1] }, jet, spray, clamps: CLAMPS });
export const STEEL_KIT = createCutParts(STEEL, { name: 'steel', frame: SHEET_FRAME, metal: SHEETS.scale, clock, water: false, jet, spray, clamps: STEEL_CLAMPS });
// (until then all of it comes up out of the page's white at once, seconds)
const ARRIVES = 1;
// What the machine is seen by: whole and to its ends at first (near 0), then only what stands about the plate (1), then about the steel (2). mm.
const ROOMS = [[2400, 3600], ...(UPRIGHT ? [[140, 245], [330, 470]] : [[140, 262], [330, 470]])], STEEL_AT = [0, -380];
const roomOf = (near = 0) => { const k = Math.min(1, Math.floor(near)), u = near - k; return { fade: ROOMS[k].map((v, i) => v + (ROOMS[k + 1][i] - v) * u), focus: k ? STEEL_AT.map((v) => v * u) : [0, 0] }; };
export const MACHINE = waterjetMachine([KIT, STEEL_KIT], { middle: MIDDLE, standoff: STANDOFF, head: { start: 100, down: 0.8, away: 160, over: 60, park: UPRIGHT ? [620, -60] : [300, 90], leave: 1.0 },
  shown: ({ channels }) => ({ bed: channels.bed || 0, bridge: channels.bridge || 0, head: channels.head || 0, plain: channels.cut < ARRIVES, ...roomOf(channels.near) }) });

// ---- for the tour's rig ----
export const SHEET_PARTS = Object.freeze([...KIT.parts, ...STEEL_KIT.parts]);
export const SHEET_CHANNELS = Object.freeze(['cut', 'bed', 'bridge', 'head', 'piece', 'near', 'plate', 'rest', 'steel']);
const AWAY = Object.freeze({ position: [0, 0, 0], quaternion: [0, 0, 0, 1], visible: false });
// The cut plate, and what is left of its sheet with its clamps, are drawn off along the slats, away from the steel, as the view goes over to that
// (upright, to the reader's left; else up out of the picture): up first, as the tank's rim stands 119 mm over the sheets, then over that; the plate comes back the
// same way. How far and how high, mm.
const OFF = 720, OVER = 190, soft = (u) => { const v = Math.min(1, Math.max(0, u)); return v * v * (3 - 2 * v); };
const drawnOff = (at, there) => {
  if (there >= 1) return at;
  const gone = 1 - there, out = OFF * MM * Math.max(0, gone - 0.09) / 0.91, up = OVER * MM * soft(gone / 0.18);
  return { ...at, visible: at.visible && there > 0.002, position: at.position.map((v, k) => v + out * SHEET_FRAME.y[k] + up * SHEET_FRAME.z[k]) };
};
export const isSheetPart = (name) => KIT.has(name) || STEEL_KIT.has(name) || MACHINE.has(name);
export function placeSheetPart(name, pose) {
  const { channels } = pose, { bed = 0, piece = 0, plate = 1, rest = 1, steel = 1 } = channels;
  if (!(bed > 0) && (MACHINE.has(name) || !(piece > 0))) return AWAY;
  if (MACHINE.has(name)) return MACHINE.place(name, pose);
  // (its file never came: no sheet is cut by nothing. The four finished parts stand there from the first)
  if (!MACHINE.live(pose)) { const own = (KIT.has(name) ? KIT : STEEL_KIT).place(name, SHEET_LONG, { all: 1, piece }); return own && /-piece/.test(name) ? own : AWAY; }
  const room = roomOf(channels.near), kit = KIT.has(name) ? KIT : STEEL_KIT;
  const at = kit.place(name, channels.cut, { all: bed, piece, fade: room.fade, middle: room.focus, under: MACHINE.jetAt(channels.cut), machine: MACHINE.live(pose) });
  // `plate`: the cut plate; `rest`: what is left of its sheet; `steel`: the steel sheet and its brackets, a plain fade beyond the picture's edge
  if (!at || name === 'cut-water') return at; // (null: no part of this beat)
  if (kit === KIT) { const out = drawnOff(at, name === 'cut-piece' ? plate : rest); return bed < 1 && channels.cut < ARRIVES ? { ...out, opacity: bed * bed * (3 - 2 * bed) * (out.opacity ?? 1) } : out; }
  return steel < 1 ? { ...at, visible: at.visible && steel > 0.004, opacity: steel * (at.opacity ?? 1) } : at;
}

// ---- the beat ----
const view = (az, el) => ({ dir: [Math.sin(az * DEG) * Math.cos(el * DEG), -Math.cos(az * DEG) * Math.cos(el * DEG), Math.sin(el * DEG)] });
const on = (x, y, z) => KIT.point([x, y, z]), mm = (...values) => values.map((n) => n * MM), T = SHEET_LONG;
export const SHEET_BEAT = Object.freeze({
  duration: T, travel: [0, 0.001], caption: [2.5, 12.35], hold: 5,
  // The machine whole for a second and a half, its head coming down; in to the aluminium while its windows and outline are cut, the machine
  // going but for its head, and up with the plate; along to the steel, where the three brackets are cut round and come up; back, to all
  // four parts as they left it. The plate and what is left of its sheet are drawn off out of the picture while the steel is cut.
  camera: { ...view(-16, 46), lens: 17, fit: [], aim: on(0, 0, 0), span: mm(350, 240), margin: 1,
    path: [
      { t: 0.001, ...view(-23, 18), aim: on(-40, -60, 235), span: mm(3000, 2840), phoneSpan: mm(2900, 3000), lens: 28, phone: { ...view(-24, 20) } },
      { t: 1.4, ...view(-20, 19), aim: on(-40, -60, 235), span: mm(2900, 2780), phoneSpan: mm(2800, 2900), lens: 28, phone: { ...view(-28, 22) } },
      { t: 3.05, ...view(-15, 43), aim: on(0, -4, 0), span: mm(420, 292), phoneSpan: mm(296, 420), phone: { ...view(-76, 46) } },
      { t: 5.0, ...view(-10, 46), aim: on(0, 0, 0), span: mm(404, 280), phoneSpan: mm(286, 404), phone: { ...view(-81, 48) } },
      { t: 5.95, ...view(-8, 47), aim: on(0, 0, 60), span: mm(410, 288), phoneSpan: mm(284, 400), phone: { ...view(-82, 50) } },
      { t: 7.05, ...view(-6, 47), aim: on(UPRIGHT ? 0 : -22, -380, 0), span: mm(756, 424), phoneSpan: mm(412, 706), phone: { ...view(-83, 51) } },
      { t: 11.2, ...view(-3, 49), aim: on(UPRIGHT ? 0 : -22, -380, 0), span: mm(736, 412), phoneSpan: mm(402, 690), phone: { ...view(-85, 53) } },
      { t: 12.95, ...view(0, 52), aim: on(0, -182, 92), span: mm(930, 520), phoneSpan: mm(560, 860), phone: { ...view(-88, 58) } },
      { t: T, ...view(1, 53), aim: on(0, -182, 92), span: mm(912, 508), phoneSpan: mm(550, 845), phone: { ...view(-89, 59) } },
    ] },
  overlays: [{ kind: 'edge', foot: true, draw: [0.05, 0.2], out: [12.05, 12.35] }],
  channels: { cut: [[0, 0], [T, T, 'steady']], bed: [[0, 1], [11.75, 1], [12.65, 0]], bridge: [[0, 1], [1.5, 1], [2.1, 0]], head: [[0, 1], [12.05, 1], [12.45, 0]],
    piece: [[0, 1], [T - 0.0005, 1]], near: [[0, 0], [1.45, 0], [2.7, 1], [5.9, 1], [6.9, 2], [T, 2]], steel: [[0, 1], [1.7, 1], [2.2, 0], [5.4, 0], [5.9, 1], [T, 1]],
    plate: [[0, 1], [5.95, 1], [6.85, 0], [11.75, 0], [12.9, 1, 'stop'], [T, 1]], rest: [[0, 1], [5.95, 1], [6.95, 0]] },
});
