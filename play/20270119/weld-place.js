// TIG Master: where the rules' numbers stand in the picture. Plain numbers, no three.js, so a test can read it.
//
// The rules know a seam 72 mm long and two flat pieces beside it. The picture shows the steering rack's mount: a plate that lies and a tab that stands on it,
// and the seam in the corner between them. Drawn: +x to the right, +y up, +z toward the visitor. One unit is ten of the rules' millimetres.
// The torch travels from right to left: a right hand holds it, the rod comes from the left, and the finished bead lies on the right, behind the torch.
import { SEAM, MARGIN } from './weld-core.js';

export const UNIT = 0.1;                       // units a drawn millimetre
export const MOUNT = 2.457;                    // drawn millimetres a millimetre of the part: its corner then holds the whole seam
export const ACROSS = 1.8;                     // drawn millimetres across the seam for one of the rules': the bead gets the legs it has on the project's page
export const OPEN = 0.95;                      // the gap under the tab, drawn millimetres
// The corner in the part's own millimetres (along, across, up; the tour's frame of the rack mount): the plate's top is 0, the tab's inner face stands at INNER.
export const PART = Object.freeze({ from: -16.1, to: 15.6, inner: 33.35, outer: 38.2, thick: 4.75, middle: -0.24 });

export const across = (y) => y * ACROSS;       // rules' mm from the corner to drawn mm along a piece
export const alongX = (x) => (SEAM / 2 - x) * UNIT;
export const atX = (X) => SEAM / 2 - X / UNIT;
// The part's own point to the picture.
export const partX = (t) => (t - PART.middle) * MOUNT * UNIT, partY = (h) => h * MOUNT * UNIT, partZ = (b) => (PART.inner - b) * MOUNT * UNIT;
// A point at `y` (rules' mm; below 0 on the plate, above 0 up the tab) and `out` drawn millimetres off the corner on the line between the two.
const HALF = Math.SQRT1_2;
export function corner(x, y, out = 0, to = [0, 0, 0]) {
  to[0] = alongX(x); to[1] = (Math.max(0, y) * ACROSS + out * HALF) * UNIT; to[2] = (Math.max(0, -y) * ACROSS + out * HALF) * UNIT; return to;
}
// Where a ray (origin, way) points on the seam: the plane that faces the open side of the corner, through the seam's line.
export function onSeam(origin, way, out = 0) {
  const d = (way[1] + way[2]) * HALF; if (Math.abs(d) < 1e-6) return null;
  const s = (out * UNIT - (origin[1] + origin[2]) * HALF) / d; if (s <= 0) return null;
  const X = origin[0] + s * way[0], Y = origin[1] + s * way[1], Z = origin[2] + s * way[2];
  return { x: atX(X), y: (Y - Z) * HALF / (UNIT * ACROSS * HALF) };
}
export const ENDS = Object.freeze([-MARGIN, SEAM + MARGIN]);

// The rack mount's tab, seen from its side: along the seam, up. The outline of the published part (steering-parts.glb, mat_steel_part_16) above the plate, with the
// foot that reaches down beside the plate's end. The straight foot of it stands on the plate, open by the gap.
export const TAB = Object.freeze([[-16.1, 5.25], [-16.1, 0], [15.75, 0], [15.75, -4.7], [19.9, -4.7], [21.53, -5.1], [24.14, -5.95], [29.38, -7.88], [32.97, -9.17], [35.39, -9.93], [37.59, -10.5], [39.66, -10.88], [41.63, -11.1], [43.55, -11.18],
  [45.44, -11.09], [47.39, -10.85], [47.39, 0.05], [46.73, -0.36], [45.94, -0.76], [45.12, -1.11], [44.28, -1.39], [43.42, -1.63], [42.55, -1.8], [41.67, -1.91], [40.78, -1.97], [39.89, -1.96], [39.01, -1.89], [38.13, -1.77], [37.26, -1.58], [36.4, -1.34],
  [35.57, -1.04], [34.75, -0.68], [33.96, -0.27], [33.21, 0.19], [32.48, 0.71], [31.79, 1.27], [31.14, 1.87], [30.53, 2.52], [29.97, 3.21], [29.45, 3.93], [28.99, 4.69], [28.58, 5.48], [28.22, 6.29], [27.92, 7.13], [27.67, 7.99], [27.49, 8.85],
  [27.36, 9.73], [27.29, 10.62], [27.28, 11.51], [27.33, 12.4], [27.45, 13.28], [27.61, 14.15], [27.85, 15.01], [28.13, 15.85], [28.4, 16.5]].map(Object.freeze));
export const HOLES = Object.freeze([[-3.64, -20.53, 3.24], [-4.37, 23.91, 3.24]].map(Object.freeze)); // along, across, radius
