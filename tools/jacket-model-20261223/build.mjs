// Builds the model's packages from parts.mjs:
//
//   node tools/jacket-model-20261223/build.mjs                 write the package (never overwrites: an existing file must be identical)
//   node tools/jacket-model-20261223/build.mjs --check         write nothing; compare with the files in the tree
//   node tools/jacket-model-20261223/build.mjs --out DIR       write the package into DIR instead (for trying things out)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { moduleParts, modulePaths, BLOCK, BOARD, HOSE, PELTIER } from './parts.mjs';
import { CAMERA } from './motion.mjs';
import { makePackage, toPackage, UNITS_PER_MM, SHIFT } from './package.mjs';

const FOLDER = 'jacket-20261223', STUDIO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../assets/studio-motion');
const option = (name) => { const i = process.argv.indexOf(name); return i < 0 ? null : process.argv[i + 1]; }, checkOnly = process.argv.includes('--check');

const digits = (p) => p.map((v) => +v.toFixed(5)), lines = (o) => Array.isArray(o) ? (typeof o[0] === 'number' ? digits(toPackage(o)) : o.map(lines)) : Object.fromEntries(Object.entries(o).map(([k, v]) => [k, lines(v)]));
const source = {
  date: '2026-12-23', generator: 'tools/jacket-model-20261223/ (parts.mjs: shapes; motion.mjs: motion; materials.mjs: finishes; package.mjs: encoding). What is from the CAD, simplified or schematic: README.md there',
  geometry: 'Redrawn from the numbers of the team\'s cooling-module CAD (final compact layout); no CAD mesh or file is included. Pump, fans, hose fittings and clamps are plain shapes of our own at the CAD\'s sizes and places.',
  unitsPerMm: UNITS_PER_MM, cadToPackage: { note: 'x = (X + shift.x) * k, y = (shift.z - Z) * k, z = (Y + shift.y) * k + floor; X right, Y up, Z out of the board, millimetres', k: UNITS_PER_MM, shift: SHIFT },
  sizesMm: { board: [BOARD.x[1] - BOARD.x[0], BOARD.y[1] - BOARD.y[0]], waterblockSide: BLOCK.x[1] - BLOCK.x[0], channels: 16, hoseOutside: 2 * HOSE.outside, hoseInside: 2 * HOSE.bore, peltierSide: PELTIER.size },
};
const limitations = ['The module as drawn in its CAD, which the built one does not match in every part.', 'The water and air lines show direction only; they are not a computed flow, and no level, speed or temperature is shown.', 'The fans turn slowly so that the blades can be followed; it is not their real speed.'];

// The published package, also for pictures.mjs when it tries something out.
export const published = () => makePackage({ parts: moduleParts(), camera: CAMERA, source, limitations, extra: { paths: { note: 'Centre lines in package units, in the direction of the flow (closed pose).', ...lines(modulePaths()) } } });

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const main = published();
  const write = (dir, { files }, strict) => { for (const { name, bytes } of files) { const file = path.join(dir, name); if (fs.existsSync(file)) { if (!fs.readFileSync(file).equals(bytes)) throw new Error(`${name} exists and differs`); } else { if (strict) throw new Error(`${name} is not in the tree`); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(file, bytes, { flag: 'wx' }); } } };
  const report = (p) => ({ manifest: p.manifestName, sha256: p.manifestSha256, manifestBytes: p.files.at(-1).bytes.length, geometryGzip: p.manifest.buffers.geometry.compressedBytes, motionGzip: p.manifest.buffers.motion.compressedBytes, nodes: p.manifest.nodes.length, materials: p.manifest.materials.length, triangles: p.triangles, boundsMotion: p.manifest.bounds.motion.size.map((v) => +v.toFixed(3)) });
  const out = option('--out'), folder = out || path.join(STUDIO, FOLDER), result = { package: report(main) };
  write(folder, main, checkOnly);
  if (!out && fs.existsSync(folder)) { const stray = fs.readdirSync(folder).filter((f) => !main.files.some((g) => g.name === f)); if (stray.length) throw new Error(`files of another build in the folder: ${stray.join(', ')}`); }
  console.log(JSON.stringify(result, null, 1));
}
