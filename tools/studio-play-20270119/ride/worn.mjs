// Reads the published jacket (assets/model-tour/jacket-whole-20270118, the project page's own model) and writes its parts as plain
// arrays for Blender: millimetres in the module's axes -> metres, X right, Y forward (towards the wearer), Z up.
//   node tools/studio-play-20270119/ride/worn.mjs <work folder>
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { readBufferView } from '../../../studio-motion-runtime.js';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..'), FROM = path.join(ROOT, 'assets/model-tour/jacket-whole-20270118'), OUT = process.argv[2];
const manifest = JSON.parse(fs.readFileSync(path.join(FROM, fs.readdirSync(FROM).find((f) => f.startsWith('manifest.'))), 'utf8')), raw = zlib.gunzipSync(fs.readFileSync(path.join(FROM, manifest.buffers.geometry.url)));
const buffer = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength), { k, shift } = manifest.source.cadToPackage, list = [], bytes = []; let at = 0;
const put = (a) => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength); bytes.push(b); const o = at; at += b.length; return o; };
for (const n of manifest.nodes) {
  const g = n.geometry, p = readBufferView(buffer, g.position), m = readBufferView(buffer, g.normal), x = readBufferView(buffer, g.index), move = n.transform.position, P = new Float32Array(p.length), N = new Float32Array(p.length);
  for (let i = 0; i < p.length; i += 3) {
    const a = p[i] + move[0], b = p[i + 1] + move[1], c = p[i + 2] + move[2];
    P[i] = (a / k - shift.x) / 1000; P[i + 1] = -(shift.z - b / k) / 1000; P[i + 2] = ((c - shift.floor) / k - shift.y) / 1000; N[i] = m[i]; N[i + 1] = m[i + 1]; N[i + 2] = m[i + 2];
  }
  list.push({ name: n.name, group: n.group, points: p.length / 3, position: put(P), normal: put(N), index: put(Uint32Array.from(x)), count: x.length, pieces: g.groups.map((q) => ({ start: q.start, count: q.count, stuff: manifest.materials[n.materialIndices[q.materialIndex]].name })) });
}
fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, 'worn.json'), JSON.stringify({ list, colours: Object.fromEntries(manifest.materials.map((m) => [m.name, [m.baseColor, m.metalness, m.roughness]])) })); fs.writeFileSync(path.join(OUT, 'worn.bin'), Buffer.concat(bytes));
console.log(list.length, 'parts,', at, 'bytes');
// the two hoses' middle lines, as the page lays them (project-model-tour-jacket-whole-20270113.js)
const { hoseCurve, HOSE, BATTERY, HEATER } = await import('../../../project-model-tour-jacket-whole-20270113.js'), turn = ([a, b, c], d = 1) => [a / d, -c / d, b / d];
fs.writeFileSync(path.join(OUT, 'hoses.json'), JSON.stringify({ hose: HOSE, battery: BATTERY, heater: HEATER, ...Object.fromEntries(['cold', 'hot'].map((s) => { const c = hoseCurve(s); return [s, { length: c.length / 1000, frames: c.frames.map((f) => [turn(f.o, 1000), turn(f.t), turn(f.u), turn(f.v)]) }]; })) }));
