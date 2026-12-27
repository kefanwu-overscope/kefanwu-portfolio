// The V3 rotor's three maps for the model tour (rotor-v3-20270108): the factor of safety on the front of the disc, based on test-day results and based on
// the worst case (perfect driving conditions, 2,450 N of downforce), and the worst-case fatigue life. From the analysis' web data (field.bin and field.json: nodes, triangles, values;
// life_worst.bin and life_worst.json: the life with the harshest mean stress rule) to the tours' field format (loadField in
// project-model-tour-render-20261221.js), as two files, one a beat:
//   node tools/brake-v3-20270107/fields.mjs <web folder> <out folder>
// In the strength file slot 'displacement' is the test-day result and slot 'vonMises' the worst case (the format's own names; the beat wipes the second
// over the first); the life file has the one slot 'vonMises'. The renderer's ramp is
// red at 1, so a value is stored as its distance below the scale's safe end: red = low factor, short life. One scale for both factors.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
export const MAPS = Object.freeze({
  strength: { slots: { displacement: ['c1_fos', 'based on test-day results'], vonMises: ['c2_fos', 'based on the worst case: perfect driving conditions, 2,450 N of downforce'] }, safe: 6, low: 1, unit: 'factor of safety on tensile strength' },
  life: { slots: { vonMises: ['worst_life', 'worst case: perfect driving conditions, 2,450 N of downforce'] }, safe: 8, low: Math.log10(15), unit: 'log10 of 22 km endurance events to the first crack' },
});
export function readWeb(folder) {
  const bin = readFileSync(`${folder}/field.bin`), head = JSON.parse(readFileSync(`${folder}/field.json`, 'utf8')), Types = { int16: Int16Array, uint16: Uint16Array, uint8: Uint8Array }, out = { head };
  for (const { name, type, count, byteOffset, min, max, scale } of head.arrays) { const raw = new Types[type](bin.buffer.slice(bin.byteOffset + byteOffset, bin.byteOffset + byteOffset + count * Types[type].BYTES_PER_ELEMENT)); out[name] = max !== undefined ? Float64Array.from(raw, (v) => min + v / 65535 * (max - min)) : scale ? Float64Array.from(raw, (v) => v * scale) : raw; }
  const life = JSON.parse(readFileSync(`${folder}/life_worst.json`, 'utf8')), own = readFileSync(`${folder}/life_worst.bin`);
  out.worst_life = Float64Array.from({ length: life.count }, (unused, i) => life.min + own.readUInt16LE(2 * i) / 65535 * (life.max - life.min));
  return out;
}
export const share = ({ safe, low }, value) => Math.min(1, Math.max(0, (safe - value) / (safe - low)));
const MM = 0.0146981627, MID = 1.425, FACE = 4.7498 / 2;
if (process.argv[1]?.endsWith('fields.mjs')) {
  const [, , from, to] = process.argv, web = readWeb(from), n = web.xy.length / 2; mkdirSync(to, { recursive: true });
  // (the analysis' x is the model's up and its y the model's right, seen from outboard: model [face, Y, X]; that turns the triangles over)
  const lowY = -96, step = 192 / 65535, position = new Uint16Array(3 * n), normal = Buffer.alloc(Math.ceil(3 * n / 4) * 4), index = new Uint16Array(web.triangles.length), files = {};
  for (let i = 0; i < n; i++) { position[3 * i] = 0; position[3 * i + 1] = Math.round((web.xy[2 * i + 1] - lowY) / step); position[3 * i + 2] = Math.round((web.xy[2 * i] - lowY) / step); normal.writeInt8(127, 3 * i); }
  for (let t = 0; t < index.length; t += 3) index.set([web.triangles[t], web.triangles[t + 2], web.triangles[t + 1]], t);
  for (const [id, map] of Object.entries(MAPS)) {
    // (steps of 1/1023: finer than the eye reads the colours, and half the file)
    const slots = Object.entries(map.slots), slot = (name) => Uint16Array.from(web[name], (value) => Math.round(Math.round(share(map, value) * 1023) / 1023 * 65535));
    let header = JSON.stringify({ vertexCount: n, triangleCount: index.length / 3, indexType: 'uint16', position: { offset: [FACE * MM, lowY * MM, MID + lowY * MM], scale: [step * MM, step * MM, step * MM] }, fields: slots.map(([name, [, is]]) => ({ name, is: `${map.unit}, ${is}`, safe: map.safe, low: map.low })) });
    header = header.padEnd(Math.ceil(header.length / 4) * 4); const length = Buffer.alloc(4); length.writeUInt32LE(header.length);
    const bytes = (array) => Buffer.from(array.buffer, array.byteOffset, array.byteLength), file = gzipSync(Buffer.concat([Buffer.from('FEA1'), length, Buffer.from(header), bytes(position), normal, ...slots.map(([, [name]]) => bytes(slot(name))), bytes(index)]), { level: 9 });
    writeFileSync(`${to}/${id}.bin.gz`, file);
    files[`${id}.bin.gz`] = { bytes: file.length, sha256: createHash('sha256').update(file).digest('hex'), scale: { blue: map.safe, red: map.low, unit: map.unit }, lowest: Object.fromEntries(slots.map(([, [name, is]]) => [is, +Math.min(...web[name]).toFixed(4)])) };
  }
  console.log(JSON.stringify(files, null, 1));
}
