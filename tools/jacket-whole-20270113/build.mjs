// Builds the package of jA/Cket as a whole: the cooling module exactly as tools/jacket-model-20261223/ draws it, and round it the jacket, the
// bag, the hoses, the heater and the battery (parts.mjs; the two cloth shells: cloth.py).
//   node tools/jacket-whole-20270113/build.mjs             write the package (never overwrites: an existing file must be identical)
//   node tools/jacket-whole-20270113/build.mjs --check     write nothing; compare with the files in the tree
//   node tools/jacket-whole-20270113/build.mjs --out DIR   write it into DIR instead; CLOTH=DIR reads the shells cloth.py wrote there
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { wholeParts } from './parts.mjs';
import { moduleParts, modulePaths } from '../jacket-model-20261223/parts.mjs';
import { makePackage, toPackage, UNITS_PER_MM, SHIFT } from '../jacket-model-20261223/package.mjs';
import { BATTERY, HEATER } from '../../project-model-tour-jacket-whole-20270113.js';
import { cross, dot, sub } from '../jacket-model-20261223/solids.mjs';

const FOLDER = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../assets/model-tour/jacket-whole-20270118');
const option = (name) => { const i = process.argv.indexOf(name); return i < 0 ? null : process.argv[i + 1]; }, checkOnly = process.argv.includes('--check');
export const CAMERA = [-0.75, 0.60, 0.25]; // from the model towards the viewer, package axes: from the wearer's front, on the side of the cool hose
const TWO_SIDED = new Set(['shell', 'hood', 'heaterTube']);
// Every face of a one-sided part turned the way its corners' normals point.
export function outward(parts) {
  for (const { part } of parts) for (const [slot, m] of part.slots) {
    if (TWO_SIDED.has(slot)) continue; const at = (a, i) => a.slice(3 * i, 3 * i + 3);
    for (let i = 0; i < m.index.length; i += 3) { const [a, b, c] = m.index.slice(i, i + 3), p = at(m.position, a), n = cross(sub(at(m.position, b), p), sub(at(m.position, c), p)); if (dot(n, at(m.normal, a)) + dot(n, at(m.normal, b)) + dot(n, at(m.normal, c)) < 0) { m.index[i + 1] = c; m.index[i + 2] = b; } }
  }
  return parts;
}
const digits = (p) => p.map((v) => +v.toFixed(5)), lines = (o) => Array.isArray(o) ? (typeof o[0] === 'number' ? digits(toPackage(o)) : o.map(lines)) : Object.fromEntries(Object.entries(o).map(([k, v]) => [k, lines(v)]));
const source = {
  date: '2026-12-28', generator: 'tools/jacket-whole-20270113/ (parts.mjs, cloth.py) round tools/jacket-model-20261223/ (the cooling module, unchanged). What is recorded and what is placed by eye: README.md there',
  geometry: 'The module is redrawn from the team\'s cooling-module CAD. Jacket, backpack, hoses, clamps, heater and battery are our own drawing after the project\'s photographs and slides; no CAD mesh, pattern, photograph or bought model is included.',
  unitsPerMm: UNITS_PER_MM, cadToPackage: { note: 'x = (X + shift.x) * k, y = (shift.z - Z) * k, z = (Y + shift.y) * k + floor; X right, Y up, Z out of the board, millimetres', k: UNITS_PER_MM, shift: SHIFT },
  placedByEye: { battery: BATTERY, heater: HEATER },
};
const limitations = ['The shape of the jacket and the bag, the run of the two hoses and the places of the heater and the battery are drawn after photographs and the owner\'s words, not measured.', 'The jacket fills a little to show where the air goes; no pressure, flow, temperature or evenness is computed or shown.', 'Fans turn slowly so that the blades can be followed.'];
export const published = () => makePackage({ parts: [...moduleParts(), ...outward(wholeParts())], camera: CAMERA, source, limitations, extra: { paths: { note: 'Centre lines in package units, in the direction of the flow (closed pose).', ...lines(modulePaths()) } } });

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const main = published(), out = option('--out'), folder = out || FOLDER;
  for (const { name, bytes } of main.files) { const file = path.join(folder, name); if (fs.existsSync(file)) { if (!fs.readFileSync(file).equals(bytes)) throw new Error(`${name} exists and differs`); } else { if (checkOnly) throw new Error(`${name} is not in the tree`); fs.mkdirSync(folder, { recursive: true }); fs.writeFileSync(file, bytes, { flag: 'wx' }); } }
  if (!out) { const stray = fs.readdirSync(folder).filter((f) => !main.files.some((g) => g.name === f)); if (stray.length) throw new Error(`files of another build in the folder: ${stray.join(', ')}`); }
  console.log(JSON.stringify({ manifest: main.manifestName, manifestBytes: main.files.at(-1).bytes.length, geometryGzip: main.manifest.buffers.geometry.compressedBytes, motionGzip: main.manifest.buffers.motion.compressedBytes, nodes: main.manifest.nodes.length, materials: main.manifest.materials.length, triangles: main.triangles, bounds: main.manifest.bounds.initial, camera: main.manifest.camera }, null, 1));
}
