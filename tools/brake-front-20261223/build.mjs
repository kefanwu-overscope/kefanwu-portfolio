// Build the front brake's package (parts.mjs) and its two kits that load later (kits.mjs):
//
//   node tools/brake-front-20261223/build.mjs          write the files (never overwrites: an existing file must be identical)
//   node tools/brake-front-20261223/build.mjs --check  write nothing; compare with the files in the tree
//   node tools/brake-front-20261223/build.mjs --out <folder>   a trial copy somewhere else (same names, for looking at)
//
// assets/studio-motion/brake-front-20261223/   manifest.<sha16>.json, geometry.<sha16>.bin.gz, motion.<sha16>.bin.gz,
//                                              initial-motion.<sha16>.bin.gz: the model, in the site's studio-motion-v1 format
// assets/model-tour/brake-front-20261223/      rotor-versions.<sha16>.glb.gz, surface-grinder.<sha16>.glb.gz: loaded by a tour
//                                              when it needs them
// Everything is made from the numbers in this folder; nothing else is read but the site's own three.js.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { kitFiles } from './kits.mjs';
import { manifestOf } from './package.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), FOLDER = 'brake-front-20261223';
const checkOnly = process.argv.includes('--check'), trial = process.argv.includes('--out') ? path.resolve(process.argv[process.argv.indexOf('--out') + 1]) : null;
const studio = trial || path.join(ROOT, 'assets/studio-motion', FOLDER), tour = trial || path.join(ROOT, 'assets/model-tour', FOLDER);
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');
const pack = (raw) => { const bytes = gzipSync(raw, { level: 9, memLevel: 9 }); bytes[9] = 255; return bytes; }; // (the zip's own system byte says nothing, so that it is the same everywhere)

const { manifest, buffers, report } = manifestOf(), files = [];
for (const [key, name] of [['geometry', 'geometry'], ['motion', 'motion'], ['initialMotion', 'initial-motion']]) {
  const bytes = pack(buffers[key]), hash = sha(bytes), url = `${name}.${hash.slice(0, 16)}.bin.gz`;
  manifest.buffers[key] = { url, compression: 'gzip', byteLength: buffers[key].length, compressedBytes: bytes.length, sha256: hash };
  files.push([path.join(studio, url), bytes]);
}
const text = Buffer.from(JSON.stringify(manifest) + '\n'), manifestHash = sha(text), manifestName = `manifest.${manifestHash.slice(0, 16)}.json`;
files.push([path.join(studio, manifestName), text]);
const kits = {}, pins = { 'project-model-tour-brake-rotor-20261223.js': [[/(PACKAGE = 'brake-front-20261223\/)[^']+/, manifestName]], 'project-model-tour-surface-grinder-20261223.js': [] };
for (const { name, raw, about } of kitFiles()) {
  const bytes = pack(raw), url = `${name}.${sha(bytes).slice(0, 16)}.glb.gz`; files.push([path.join(tour, url), bytes]); kits[name] = { file: url, bytes: bytes.length, ...about };
  pins[name === 'rotor-versions' ? 'project-model-tour-brake-rotor-20261223.js' : 'project-model-tour-surface-grinder-20261223.js'].push([/( FILE = ')[^']+/, url]);
}
for (const [file, bytes] of files) {
  if (fs.existsSync(file)) { if (!fs.readFileSync(file).equals(bytes)) throw new Error(`${path.basename(file)} exists and differs`); } else {
    if (checkOnly) throw new Error(`${path.basename(file)} is not in the tree`);
    fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, bytes, { flag: 'wx' });
  }
}
// The two modules that show the kits name the files they load: kept in step here.
if (!trial) for (const [module, names] of Object.entries(pins)) {
  const file = path.join(ROOT, module), now = fs.readFileSync(file, 'utf8'), next = names.reduce((code, [where, name]) => code.replace(where, (unused, head) => head + name), now);
  if (next !== now) { if (checkOnly) throw new Error(`${module} names other files`); fs.writeFileSync(file, next); }
}
console.log(JSON.stringify({ manifest: `${FOLDER}/${manifestName}`, sha256: manifestHash, manifestBytes: text.length, buffers: manifest.buffers, ...report, kits }, null, 1));
