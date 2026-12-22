// A tiny GLB for the tour's model loader's checks (wow-20261221): a base plate and an arm on a pivot node, in
// millimetres with quantised attributes, as the machines' exporter writes them. Not a site asset: it is written where
// asked (node tools/model-tour/fixture-glb.mjs <file.glb.gz>).
import { gzipSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

// A box as int16 positions (1/64 mm) and int8 normals, four vertices a face.
function box([x0, y0, z0], [x1, y1, z1]) {
  const lo = [x0, y0, z0], hi = [x1, y1, z1], position = [], normal = [], index = [];
  for (let c = 0; c < 3; c++) for (const side of [0, 1]) {
    const a = (c + 1) % 3, b = (c + 2) % 3, base = position.length / 4;
    for (const [u, v] of side ? [[0, 0], [1, 0], [1, 1], [0, 1]] : [[0, 0], [0, 1], [1, 1], [1, 0]]) {
      const p = [0, 0, 0]; p[c] = side ? hi[c] : lo[c]; p[a] = u ? hi[a] : lo[a]; p[b] = v ? hi[b] : lo[b];
      position.push(...p.map((value) => Math.round(value * 64)), 0);
      const n = [0, 0, 0, 0]; n[c] = side ? 127 : -127; normal.push(...n);
    }
    index.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  return { position: new Int16Array(position), normal: new Int8Array(normal), index: new Uint16Array(index) };
}
// The differences the exporter may store instead (asset.extras.packed): zigzag deltas down each column, in byte planes.
export function pack(bytes, size, width) {
  const count = bytes.byteLength / size, rows = count / width, out = new Uint8Array(bytes.byteLength), from = size === 2 ? new Uint16Array(bytes.buffer, bytes.byteOffset, count) : bytes, bits = size * 8, mask = size === 2 ? 0xffff : 0xff;
  for (let c = 0; c < width; c++) for (let r = 0, at = c * rows, last = 0; r < rows; r++, at++) {
    const value = from[r * width + c]; let d = (value - last) & mask; last = value;
    if (d >> (bits - 1)) d -= mask + 1;
    const z = ((d << 1) ^ (d >> 31)) & mask;
    out[at] = z & 0xff; if (size === 2) out[at + count] = z >> 8;
  }
  return out;
}
export function fixtureGlb({ packed = false } = {}) {
  const views = [], chunks = [], accessors = [], meshes = [], marks = [];
  let length = 0;
  const add = (array, target, stride) => {
    const raw = new Uint8Array(array.buffer.slice(0)), size = array.BYTES_PER_ELEMENT, width = stride ? stride / size : 1;
    const bytes = packed ? pack(raw, size, width) : raw, pad = (4 - (bytes.length % 4)) % 4;
    if (packed) marks.push([views.length, size, width]);
    views.push({ buffer: 0, byteOffset: length, byteLength: bytes.length, ...(stride ? { byteStride: stride } : {}), target });
    chunks.push(bytes, new Uint8Array(pad)); length += bytes.length + pad;
    return views.length - 1;
  };
  for (const [name, material, shape] of [['base:mesh', 0, box([-30, -20, -4], [30, 20, 0])], ['arm:mesh', 1, box([-3, -3, 0], [3, 3, 40])]]) {
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < shape.position.length; i += 4) for (let c = 0; c < 3; c++) { min[c] = Math.min(min[c], shape.position[i + c]); max[c] = Math.max(max[c], shape.position[i + c]); }
    const count = shape.position.length / 4, at = accessors.length;
    accessors.push({ bufferView: add(shape.position, 34962, 8), componentType: 5122, count, type: 'VEC3', min, max }, { bufferView: add(shape.normal, 34962, 4), componentType: 5120, normalized: true, count, type: 'VEC3' }, { bufferView: add(shape.index, 34963), componentType: 5123, count: shape.index.length, type: 'SCALAR' });
    meshes.push({ name, primitives: [{ attributes: { POSITION: at, NORMAL: at + 1 }, indices: at + 2, material }] });
  }
  const s = [1 / 64, 1 / 64, 1 / 64];
  const json = { asset: { version: '2.0', generator: 'fixture-glb.mjs', ...(packed ? { extras: { packed: marks } } : {}) }, extensionsUsed: ['KHR_mesh_quantization'], extensionsRequired: ['KHR_mesh_quantization'], scene: 0, scenes: [{ nodes: [0] }],
    nodes: [{ name: 'fixture', children: [1, 2] }, { name: 'base', children: [3] }, { name: 'arm', translation: [10, 0, 0], children: [4] }, { name: 'base:mesh', mesh: 0, scale: s }, { name: 'arm:mesh', mesh: 1, scale: s }],
    materials: [{ name: 'fixture-steel', pbrMetallicRoughness: { baseColorFactor: [0.4, 0.4, 0.39, 1], roughnessFactor: 0.45, metallicFactor: 0.9 } }, { name: 'fixture-red', pbrMetallicRoughness: { baseColorFactor: [0.5, 0.08, 0.05, 1], roughnessFactor: 0.5, metallicFactor: 0 } }],
    meshes, accessors, bufferViews: views, buffers: [{ byteLength: length }] };
  let text = new TextEncoder().encode(JSON.stringify(json)); const pad = (4 - (text.length % 4)) % 4;
  text = Buffer.concat([text, Buffer.alloc(pad, 0x20)]);
  const head = Buffer.alloc(20), mid = Buffer.alloc(8);
  head.write('glTF', 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(20 + text.length + 8 + length, 8); head.writeUInt32LE(text.length, 12); head.write('JSON', 16);
  mid.writeUInt32LE(length, 0); mid.writeUInt32LE(0x004e4942, 4);
  return Buffer.concat([head, text, mid, ...chunks]);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) writeFileSync(process.argv[2], gzipSync(fixtureGlb({ packed: process.argv[3] === 'packed' })));
