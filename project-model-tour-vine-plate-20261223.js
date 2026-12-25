// The far side plate of the vine robot's reinforcement as a flat outline, millimetres (seven-tours-20261223): the model's
// own mat_aero_part_6, cut at half its thickness (every point of that section is within 0.03 mm of these shapes). x runs up
// the pail, y across it, z out of the pail; the middle of the plate is 0, 0. All six of its openings are closed; the near
// plate's (mat_aero_part_3) lowest one is open at its side.
import { circleRing, roundedRect } from './project-model-tour-waterjet-20261223.js';

const X = 189.9145, Y = 18.5485, R = 7.67;
const rect = (x0, x1, y0, y1, r = R) => roundedRect(x0 - X, y0 - Y, x1 - X, y1 - Y, r, 12);
export const PLATE_THICKNESS = 6.35;
export const PLATE_OUTLINE = rect(43.882, 335.947, -70.341, 107.438);
export const PLATE_WINDOWS = [[99.84, 125.792, 32.932, 93.955], [99.84, 125.792, -56.859, 4.164], [163.753, 217.044, -56.043, 4.98], [163.753, 217.044, 32.116, 93.139],
  [255.861, 295.035, 32.116, 93.139], [255.861, 295.035, -56.043, 4.98]].map(([x0, x1, y0, y1]) => rect(x0, x1, y0, y1));
export const PLATE_HOLES = [[80.639, -39.432], [80.639, -9.424], [80.639, 46.52], [80.639, 76.529], [146.59, 82.06], [146.59, 18.568], [146.59, -44.926],
  [243.13, -44.926], [243.13, 18.568], [243.13, 82.06], [324.429, 82.06], [324.429, 18.568], [324.429, -44.926]].map(([x, y]) => circleRing([x - X, y - Y], 2.1, 28));
// Where that flat frame lies in the model (source units: 0.00661 a millimetre): the piece placed so is the part itself.
export const PLATE_IN_MODEL = Object.freeze({ part: 'mat_aero_part_6', unit: 0.00661,
  x: Object.freeze([0, 0.0260434598, 0.9996608116]), y: Object.freeze([1, 0, 0]), z: Object.freeze([0, 0.9996608116, -0.0260434598]),
  // (the middle of its outer face: x X + y Y + z 112.4178 mm)
  origin: Object.freeze([Y * 0.00661, (X * 0.0260434598 + 112.4178 * 0.9996608116) * 0.00661, (X * 0.9996608116 - 112.4178 * 0.0260434598) * 0.00661]) });
