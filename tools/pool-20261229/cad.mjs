// The team's own CAD of the launcher, read from STL files (one a part, millimetres). The files are private: they are not in this repository.
// POOL_CAD names their folder: assembly/ (the export of the assembly, every part in its place), parts/ (the newest single parts, each in its own
// axes) and prints/ (the files of the two test-fit print sets). The function gives a part in the launcher's frame (pool-frame-20261229.js).
import fs from 'node:fs';
import path from 'node:path';
import { map, tidy } from '../scanner-20261223/mesh.mjs';
import { fromCad } from '../../pool-frame-20261229.js';
export const HOME = process.env.POOL_CAD || '';
const read = (file) => {
  const bytes = fs.readFileSync(path.join(HOME, file)), n = bytes.readUInt32LE(80), position = [], index = [];
  for (let i = 0; i < n; i++) for (let v = 0; v < 3; v++) { for (let k = 0; k < 3; k++) position.push(bytes.readFloatLE(84 + 50 * i + 12 + 12 * v + 4 * k)); index.push(3 * i + v); }
  return tidy({ position, index }, 1e-4);
};
export const inPlace = (name) => map(read(`assembly/ReleaseMechanism - ${name}.STL`), fromCad);
export const single = (name, to) => map(read(`parts/${name}.STL`), (p) => fromCad(to(p)));
export const printed = (name, to) => map(read(`prints/${name}.STL`), to);
