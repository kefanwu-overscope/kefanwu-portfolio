// Build the launcher's package: node tools/pool-20261229/build.mjs [--check | --out <folder>]
// Writes assets/studio-motion/pool-20261229/: manifest.<sha16>.json and its streams (an existing file must be identical). It reads the
// team's CAD exports, which are private (cad.mjs, POOL_CAD); without them nothing can be built, and check.mjs reads the package itself.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { manifestOf } from './package.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), FOLDER = 'pool-20261229', checkOnly = process.argv.includes('--check'), i = process.argv.indexOf('--out');
const out = i > 0 ? path.resolve(process.argv[i + 1]) : path.join(ROOT, 'assets/studio-motion', FOLDER), sha = (bytes) => createHash('sha256').update(bytes).digest('hex'), pack = (raw) => { const bytes = gzipSync(raw, { level: 9, memLevel: 9 }); bytes[9] = 255; return bytes; };
const { manifest, buffers, report } = manifestOf(), files = [];
for (const [key, name] of [['geometry', 'geometry'], ['motion', 'motion'], ['initialMotion', 'initial-motion']]) { const bytes = pack(buffers[key]), hash = sha(bytes), url = `${name}.${hash.slice(0, 16)}.bin.gz`; manifest.buffers[key] = { url, compression: 'gzip', byteLength: buffers[key].length, compressedBytes: bytes.length, sha256: hash }; files.push([url, bytes]); }
const text = Buffer.from(JSON.stringify(manifest) + '\n'), name = `manifest.${sha(text).slice(0, 16)}.json`; files.push([name, text]);
for (const [file, bytes] of files) { const to = path.join(out, file); if (fs.existsSync(to)) { if (!fs.readFileSync(to).equals(bytes)) throw new Error(`${file} exists and differs`); } else { if (checkOnly) throw new Error(`${file} is not in the tree`); fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(to, bytes); } }
console.log(JSON.stringify({ manifest: `assets/studio-motion/${FOLDER}/${name}`, bytes: files.map(([f, b]) => [f, b.length]), ...report, weight: undefined, heavy: Object.entries(report.weight).sort((a, b) => b[1] - a[1]).slice(0, 26).map(([n, t]) => `${n} ${t}`).join(", "), bounds: manifest.bounds.initial }));
