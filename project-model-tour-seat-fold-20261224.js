// The Mk.7 seat's sheet for a tour, flat or folded by any amount: two parts of a rig (rig.procedural) that move as one. No numbers in
// words, no caption. How to use it: tools/seat-mk7-20261224/README.md, "The fold". The sheet and the fold itself: seat-sheet-20261224.js.
//
// It wears the finishes of the package's own sheet and has the same points: at bends 1, rims 1 and no `place` it is that sheet, so
// a tour can change from one to the other between two pictures. No state is kept: a seek lands on the same picture from either side.
import { BACK_PLACE, foldSheet, ROLL, seatSheet, SHEET_BENDS } from './seat-sheet-20261224.js';

export const SHEET_OPTIONS = Object.freeze({ round: 72, step: 5, across: 8 }); // the package's own
export const UNIT = 0.00386066; // the model's units a millimetre
export const FACE = (ROLL[2] - ROLL[0]) / 2; // from the sheet's middle to either face, in the model's units
const uvOf = (sheet, edge) => (i) => (edge ? [(sheet.flat[2 * i] * 0.8 + sheet.flat[2 * i + 1] * 0.6 + (sheet.flat[2 * i] * 0.6 - sheet.flat[2 * i + 1] * 0.8) * 0.7) / UNIT, sheet.face[i]] : [sheet.flat[2 * i] / UNIT, sheet.flat[2 * i + 1] / UNIT]);

// A part of a mesh: the points its triangles use, in the order of their first use.
export function picked(sheet, from, to, edge) {
  const of = [], at = new Map(), index = [], uv = [];
  for (const i of sheet.index.subarray(from, to)) { let k = at.get(i); if (k === undefined) { at.set(i, k = of.length); of.push(i); uv.push(...uvOf(sheet, edge)(i)); } index.push(k); }
  return { of, index: (of.length > 65535 ? Uint32Array : Uint16Array).from(index), uv: Float32Array.from(uv) };
}

// options:
//   shown   (pose) => null, or { bends, rims = 1, held = 'back', place = null, opacity = 1 }: foldSheet's own options
//   likes   the package's parts whose finishes it wears
export function foldingSeat({ shown, name = 'fold', likes = ['Seat sheet', 'Seat cut edges'], sheet = seatSheet(SHEET_OPTIONS) } = {}) {
  if (typeof shown !== 'function') throw new Error('Folding seat: shown(pose) says how far it is folded.');
  const position = new Float32Array(3 * sheet.count), normal = new Float32Array(3 * sheet.count); let made = null;
  const key = ({ bends = 1, rims = 1, held = 'back', place = null }) => `${rims}|${held}|${place ? place.flat().map((v) => +v.toFixed(7)).join() : ''}|${typeof bends === 'number' ? bends : SHEET_BENDS.map((b) => bends[b.name] ?? bends[b.kind] ?? 0).join()}`;
  const fold = (state) => { const k = key(state); if (k !== made) { foldSheet(sheet, state, position, normal); made = k; } };
  const spec = (id, mesh, like) => Object.freeze({
    name: `${name}-${id}`, vertices: mesh.of.length, material: Object.freeze({ like }),
    build: () => { fold({ bends: 1, rims: 1 }); const at = new Float32Array(3 * mesh.of.length); mesh.of.forEach((i, k) => at.set(position.subarray(3 * i, 3 * i + 3), 3 * k)); return { position: at, index: mesh.index, attributes: { uv: { array: mesh.uv, size: 2 } } }; },
    changed: (pose) => key(shown(pose) || { bends: 1 }),
    positions: (pose, array) => { fold(shown(pose) || { bends: 1 }); for (let k = 0; k < mesh.of.length; k++) { const i = 3 * mesh.of[k]; array[3 * k] = position[i]; array[3 * k + 1] = position[i + 1]; array[3 * k + 2] = position[i + 2]; } return array; },
    normals: (array) => { for (let k = 0; k < mesh.of.length; k++) { const i = 3 * mesh.of[k]; array[3 * k] = normal[i]; array[3 * k + 1] = normal[i + 1]; array[3 * k + 2] = normal[i + 2]; } },
  });
  const procedural = Object.freeze([spec('faces', picked(sheet, 0, sheet.cut, false), likes[0]), spec('edges', picked(sheet, sheet.cut, sheet.index.length, true), likes[1])]);
  return { sheet, procedural, has: (part) => part === `${name}-faces` || part === `${name}-edges`,
    place: (part, pose) => { const s = shown(pose); return { position: [0, 0, 0], quaternion: [0, 0, 0, 1], scale: [1, 1, 1], visible: Boolean(s) && (s.opacity ?? 1) > 0.002, opacity: s?.opacity ?? 1 }; } };
}
export { BACK_PLACE };
