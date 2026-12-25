// Meshes as a GLB file for the tour's loader (project-model-tour-assets-20261221.js): small whole numbers, kept as differences in
// byte planes so that they zip well (asset.extras.packed; the loader puts them back).
//
// nodes: [{ name, children: [{ material, mesh }] }], every mesh in the file's own millimetres. A node's own frame is the file's, so
// a tour's place for it says where the file's origin goes; its meshes carry the step that brings their numbers back to millimetres.
import { Buffer } from 'node:buffer';

export const STEP = 1 / 128, OFFSET = 32768; // a position is (number - OFFSET) * STEP millimetres: 256 mm either way of the origin
export function glb(nodes, { step = STEP } = {}) {
  const views = [], accessors = [], chunks = [], packed = [], materials = [], meshes = [], scene = [], out = []; let offset = 0;
  // numbers: whole numbers; size: bytes each; width: numbers a row
  const view = (numbers, size, width, target) => {
    const count = numbers.length, rows = count / width, bytes = Buffer.alloc(Math.ceil(count * size / 4) * 4), mask = size === 2 ? 0xffff : 0xff, top = size === 2 ? 15 : 7;
    for (let c = 0; c < width; c++) for (let r = 0, last = 0; r < rows; r++) {
      const v = numbers[r * width + c] & mask, d = ((v - last) << (31 - top)) >> (31 - top), z = ((d << 1) ^ (d >> top)) & mask, at = c * rows + r; last = v;
      bytes[at] = z & 255; if (size === 2) bytes[at + count] = z >> 8;
    }
    packed.push([views.length, size, width]);
    views.push({ buffer: 0, byteOffset: offset, byteLength: count * size, ...(width === 4 ? { byteStride: 4 * size } : {}), target }); chunks.push(bytes); offset += bytes.length;
    return views.length - 1;
  };
  for (const { name, children } of nodes) {
    const own = [];
    for (const { material, mesh } of children) {
      const n = mesh.position.length / 3, position = [], normal = [], low = [65535, 65535, 65535], high = [0, 0, 0];
      if (n > 65535) throw new Error(`${name}: ${n} points in one mesh`);
      for (let i = 0; i < n; i++) {
        for (let k = 0; k < 3; k++) { const v = Math.round(mesh.position[3 * i + k] / step) + OFFSET; if (v < 0 || v > 65535) throw new Error(`${name}: a point outside the file's reach`); position.push(v); low[k] = Math.min(low[k], v); high[k] = Math.max(high[k], v); normal.push(Math.round(mesh.normal[3 * i + k] * 1023) * 32); }
        position.push(0); normal.push(0);
      }
      let m = materials.findIndex((x) => x.name === material); if (m < 0) m = materials.push({ name: material, pbrMetallicRoughness: { baseColorFactor: [0.5, 0.5, 0.5, 1], metallicFactor: 0.5, roughnessFactor: 0.5 } }) - 1;
      const at = accessors.length;
      accessors.push({ bufferView: view(position, 2, 4, 34962), componentType: 5123, count: n, type: 'VEC3', min: low, max: high }, { bufferView: view(normal, 2, 4, 34962), componentType: 5122, normalized: true, count: n, type: 'VEC3' },
        { bufferView: view(mesh.index, 2, 1, 34963), componentType: 5123, count: mesh.index.length, type: 'SCALAR' });
      meshes.push({ primitives: [{ attributes: { POSITION: at, NORMAL: at + 1 }, indices: at + 2, material: m }] });
      own.push(out.push({ mesh: meshes.length - 1, translation: [-OFFSET * step, -OFFSET * step, -OFFSET * step], scale: [step, step, step] }) - 1);
    }
    scene.push(out.push({ name, children: own }) - 1);
  }
  const json = { asset: { version: '2.0', extras: { packed } }, extensionsUsed: ['KHR_mesh_quantization'], extensionsRequired: ['KHR_mesh_quantization'], scene: 0, scenes: [{ nodes: scene }], nodes: out, meshes, materials, accessors, bufferViews: views, buffers: [{ byteLength: offset }] };
  let text = JSON.stringify(json); while (text.length % 4) text += ' ';
  const head = Buffer.alloc(20), mid = Buffer.alloc(8); head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(20 + text.length + 8 + offset, 8); head.writeUInt32LE(text.length, 12); head.writeUInt32LE(0x4e4f534a, 16);
  mid.writeUInt32LE(offset, 0); mid.writeUInt32LE(0x004e4942, 4);
  return Buffer.concat([head, Buffer.from(text, 'latin1'), mid, ...chunks]);
}
