// The waterjet beat of the AURA module's tour (seven-tours-20261223): the housing's three plates cut round in one sheet of steel, on the sheet-cutting kit
// (project-model-tour-waterjet-20261223.js) and its machine. The plates lie in the sheet as they lie at the start of the weld beat, a hand's breadth lower: they come
// straight up out of it, and what is left of the sheet and the machine go. Their outlines are the model's own; how the sheet was laid out, held and cut is schematic.
import { createCutParts, createSheetCut } from './project-model-tour-waterjet-20261223.js';
import { basinAt, waterjetMachine } from './project-model-tour-waterjet-machine-20261223.js';
import { HOUSING_PLATES, PLATE_THICKNESS } from './project-model-tour-aura-plates-20261223.js';
import { flatPoint, LEVEL, ORIGIN, UNITS_PER_MM as MM } from './project-model-tour-aura-kit-20261223.js';

const UPRIGHT = typeof matchMedia === 'function' && matchMedia('(orientation: portrait), (max-width: 767px)').matches;
export const RISE = 70, JET_LONG = 12;
// The sheet's axes on the module lying upside down: x toward the robot's front, y to its inboard side, so that the machine is seen from its front where the weld is seen from outboard;
// its top is `RISE` lower than the plates' at the weld (`top`, in the module's height).
export const sheetFrame = (top) => Object.freeze({ origin: [ORIGIN[0], ORIGIN[1], ORIGIN[2] + (top - RISE) * MM], x: [0, -1, 0], y: [1, 0, 0], z: [0, 0, 1], unit: MM });
const lay = (name, points) => points.map((p) => { const [u, v] = flatPoint(name, p); return [v, -u]; });
const MIDDLE = [-12, 0], STANDOFF = 4, SLAT = 76.2, over = (x) => MIDDLE[0] + (Math.round((x - MIDDLE[0]) / SLAT - 0.5) + 0.5) * SLAT;
const [SIDE, BASE, OUTER] = HOUSING_PLATES, openings = HOUSING_PLATES.reduce((n, p) => n + p.openings.length, 0);
const lift = { from: 8.55, to: 10.35, clear: RISE };
const piece = ({ name, outline, window, openings }, startAt) => ({ outline: lay(name, outline), startAt, lift, openings: openings.map((ring, k) => ({ ring: lay(name, ring), kind: window && !k ? 'window' : 'hole' })) });
// The holes and windows are cut when the scene opens. One side is cut round at the pace of a close view, then the base and the other side at twice that.
export const CUT = createSheetCut({
  pieces: [piece(OUTER, [60, -120]), piece(BASE, [70, 0]), piece(SIDE, [60, 120])], thickness: PLATE_THICKNESS, sheet: { x: [-160, 136], y: [-262, 246] }, kerf: 1.6, rim: 1, done: openings, from: [96, -60],
  stages: [{ loops: [openings], from: 1.5, to: 5.5 }, { loops: [openings + 1, openings + 2], from: 5.6, to: 8.4 }],
});
export const CLAMPS = Object.freeze([-1, 1].flatMap((side) => [-100, 90].map((x) => Object.freeze({ at: [over(x), side > 0 ? 236 : -252], out: [0, side] }))));
// Pale, dull plate without scale, as the page's photograph of the three cut plates has it (tools/aura-20261223/parts.mjs, bare steel); a cut is a dark slot with one bright edge.
const PLATE_METAL = Object.freeze({ color: '#848481', roughness: 0.6, metalness: 0.5, grain: [60, 3, 0.012, 0.06], cloud: 0.16, knee: 0.6, edge: '#979794', rim: 0.7, toward: Object.freeze([-0.6, 0.8]) });
const clock = (pose) => pose.channels.cut, jet = { standoff: STANDOFF, wide: 1.6 }, spray = { size: 2.2, splash: 2.4 };

export function sheetKit(top) {
  const kit = createCutParts(CUT, { name: 'cut', frame: sheetFrame(top), metal: PLATE_METAL, clock, water: { ...basinAt(MIDDLE), toward: [0, -1] }, jet, spray, clamps: CLAMPS });
  // What the machine is seen by: whole and to its ends at first (near 0), then only what stands about the first plate (1), then about all three (2). mm.
  const rooms = [[2400, 3600], UPRIGHT ? [140, 245] : [130, 212], UPRIGHT ? [240, 380] : [215, 350]];
  const room = ({ near = 0 }) => { const k = Math.min(1, Math.floor(near)), u = near - k; return rooms[k].map((v, i) => v + (rooms[k + 1][i] - v) * (k ? u : u ** 0.5)); };
  const about = ({ near = 0 }) => [-20, -110 * Math.min(1, near) * (2 - Math.max(1, near))];
  const machine = waterjetMachine(kit, { middle: MIDDLE, standoff: STANDOFF, file: '../waterjet-20261223/waterjet.glb.gz', head: { start: 100, down: 0.9, away: 170, park: UPRIGHT ? [520, 120] : [460, 200], leave: 1.0 },
    shown: ({ channels: c }) => ({ bed: c.bed || 0, bridge: c.bridge || 0, head: c.head || 0, fade: room(c), focus: about(c) }) });
  return {
    kit, machine, parts: Object.freeze(kit.parts.map((part) => (/^cut-(sheet|piece|clamps|slugs)/.test(part.name) ? { ...part, dissolve: true } : part))),
    has: (name) => kit.has(name) || machine.has(name),
    // `plates`: the cut plates themselves; `rest`: what is left of the sheet, with its clamps.
    place(name, pose) {
      const c = pose.channels, { bed = 0, blanks = 0, rest = 0 } = c;
      if (!(bed > 0 || blanks > 0 || rest > 0)) return null;
      if (machine.has(name)) return bed > 0 ? machine.place(name, pose) : null;
      const at = kit.place(name, c.cut, { all: bed, sheet: bed, piece: c.cut < 5 ? bed : +(blanks > 0.004), fade: room(c), middle: about(c), under: machine.jetAt(c.cut), machine: machine.live(pose) }), there = name === 'cut-water' ? 1 : /piece/.test(name) ? Math.min(blanks, c.cut < 5 ? rest : 1) : rest;
      // (a cut plate goes over into the weld's own, which lies in it: a hair above it, as a finer and finer grain)
      return there < 1 ? { ...at, ...(/piece/.test(name) ? { position: [at.position[0], at.position[1], at.position[2] + 0.25 * MM] } : {}), visible: at.visible && there > 0.004, opacity: there * (at.opacity ?? 1) } : at;
    },
  };
}
export const SHEET_CHANNELS = Object.freeze(['cut', 'bed', 'bridge', 'head', 'near', 'rest', 'blanks']);
export const LEVEL_AT_WELD = (bench) => bench + LEVEL.base[1] - LEVEL.base[0];
