// TIG Master: where the rules' numbers stand in the picture. Plain numbers, no three.js, so a test can read it.
//
// The rules know a seam 72 mm long and a way out along either piece. The picture sets the two together as the joint is: flat, as an outside corner, one on the other, one standing on the other, a tube on a
// plate. Drawn: +x to the right, +y up, +z toward the visitor. One unit is ten drawn millimetres, and every millimetre of the rules is drawn SCALE of them, along the seam, across it and in thickness
// alike: what is long, wide or thick in the picture is so in the rules.
// The torch travels from right to left: a right hand holds it, the rod comes from the left, and the finished bead lies on the right, behind the torch.
import { SEAM, MARGIN } from './weld-core.js';

export const UNIT = 0.1;                       // units a drawn millimetre
export const SCALE = 1.8;                      // drawn millimetres for one of the rules'
export const MM = UNIT * SCALE;                // units for a millimetre of the rules
export const ROUND = 32;                       // mm, outer radius of the tube
const H = Math.SQRT1_2;
// Of every joint, in the plane across the seam as [toward the visitor, up]: which way piece A and piece B run away from it, and which way into their steel; wide: how far either is drawn, mm.
// out: the open side. fold: the piece turns back at its edge (the upper sheet of a lap). bend: which way the inspection folds B (radians a degree), and how far it can go in the picture.
export const JOINTS = Object.freeze({
  butt: { a: [1, 0], aIn: [0, -1], b: [-1, 0], bIn: [0, -1], out: [0, 1], wide: [24, 24], bend: [-1, 62] },
  corner: { a: [H, -H], aIn: [-H, -H], b: [-H, -H], bIn: [H, -H], out: [0, 1], wide: [24, 24], bend: [-1, 40] },
  lap: { a: [1, 0], aIn: [0, -1], b: [0, 1], bIn: [-1, 0], out: [H, H], wide: [24, 26], fold: true, behind: 22, bend: [1, 48] },
  tee: { a: [1, 0], aIn: [0, -1], b: [0, 1], bIn: [-1, 0], out: [H, H], wide: [24, 27], behind: 20, bend: [1, 52] },
  tube: { a: [1, 0], aIn: [0, -1], b: [0, 1], bIn: [-1, 0], out: [H, H], wide: [22, 30], behind: 0, round: true, bend: [0, 0] },
});

export const alongX = (x) => (SEAM / 2 - x) * MM;
export const atX = (X) => SEAM / 2 - X / MM;
export const ENDS = Object.freeze([-MARGIN, SEAM + MARGIN]);

// Everything one asks about one piece's place. p: a piece of the rules.
export function placeOf(p) {
  const j = JOINTS[p.joint], R = j.round ? ROUND * MM : 0;
  const turnAt = (x) => (R ? alongX(x) / R : 0); // how far round the tube this place lies, radians
  // a point straight across the seam ([z, y] in units) at x along it, bent round the tube where there is one
  const put = (x, z, y, to = [0, 0, 0]) => { if (R) { const t = turnAt(x); to[0] = (R + z) * Math.sin(t); to[1] = y; to[2] = (R + z) * Math.cos(t) - R; } else { to[0] = alongX(x); to[1] = y; to[2] = z; } return to; };
  // a point at `y` (rules' mm: below 0 on A, above 0 on B) and `out` drawn millimetres off the joint on its open side
  const corner = (x, y, out = 0, to = [0, 0, 0]) => {
    const way = y < 0 ? j.a : j.b, d = Math.abs(y) * MM; let z = way[0] * d + j.out[0] * out * UNIT, up = way[1] * d + j.out[1] * out * UNIT;
    if (j.fold && y > p.thick[1]) { z = -(y - p.thick[1]) * MM + j.out[0] * out * UNIT; up = p.thick[1] * MM + j.out[1] * out * UNIT; }
    return put(x, z, up, to);
  };
  return { piece: p, joint: j, R, turnAt, put, corner };
}
