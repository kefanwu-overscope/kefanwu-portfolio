// The scanner tour's separate pieces (the cardboard ring, the flat target with the rule, the circuit's boards, the live scan's ring) as GLB files for the tour's
// loader (project-model-tour-assets-20261221.js), from the props package that tools/scanner-20261223/ makes:
//   node tools/model-tour/scanner-tour/kits.mjs [out dir]
// Each piece is one node in its own millimetres, axes as the CAD's (x right, y up, z towards the viewer), its origin where the package
// has it. Numbers are small whole ones, kept as differences in byte planes so that they zip well (asset.extras.packed). It prints the
// files' names (their hashes) and the finishes, which project-model-tour-scanner-rig-20261223.js holds.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { decode, readPackage } from '../../steering-assembly-20261223/check.mjs';
import { UNITS_PER_MM } from '../../../studio-scanner-motion-20261223.js';
import { OBJECT } from '../../../project-model-tour-scanner-rig-20261223.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..'), OUT = path.resolve(process.argv[2] || path.join(ROOT, 'assets/model-tour/scanner-20261223'));
export const PROPS = 'scanner-20261223/props-manifest.64fb1cb15d6b99c9.json';
export const FILES = Object.freeze({ targets: ['ring', 'target', 'rule'], circuit: ['driver', 'driver_links', 'driver_links_fine', 'controller', 'converter', 'terminals', 'fuse'], object: ['ring'] });
// The live scan's ring (OBJECT in the rig): the same ring on a stem drawn longer below its first 50 mm, straight up.
export const taller = (position) => Float64Array.from(position, (v, i) => { const y = v / UNITS_PER_MM; return i % 3 === 1 ? UNITS_PER_MM * (y + OBJECT.stem * Math.min(1, Math.max(0, y / 50))) : v; });
const STEP = 0.02, OFFSET = 32768; // a position is (number - OFFSET) * STEP millimetres: 655 mm either way

function glb(nodes) {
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
    for (const { material, position: P, normal: N, color: C, index } of children) {
      const n = P.length / 3, position = [], normal = [], color = [], low = [65535, 65535, 65535], high = [0, 0, 0];
      if (n > 65535) throw new Error(`${name}: ${n} points in one mesh`);
      for (let i = 0; i < n; i++) {
        for (let k = 0; k < 3; k++) {
          const v = Math.round(P[3 * i + k] / UNITS_PER_MM / STEP) + OFFSET;
          if (v < 0 || v > 65535) throw new Error(`${name}: a point outside the file's reach`);
          position.push(v); low[k] = Math.min(low[k], v); high[k] = Math.max(high[k], v); normal.push(Math.round(N[3 * i + k] * 1023) * 32);
          if (C) color.push(Math.round(Math.min(1, C[3 * i + k]) * 65535));
        }
        position.push(0); normal.push(0); if (C) color.push(65535);
      }
      let m = materials.findIndex((x) => x.name === material); if (m < 0) m = materials.push({ name: material, pbrMetallicRoughness: { baseColorFactor: [0.5, 0.5, 0.5, 1], metallicFactor: 0, roughnessFactor: 0.6 } }) - 1;
      const at = accessors.length;
      accessors.push({ bufferView: view(position, 2, 4, 34962), componentType: 5123, count: n, type: 'VEC3', min: low, max: high }, { bufferView: view(normal, 2, 4, 34962), componentType: 5122, normalized: true, count: n, type: 'VEC3' },
        { bufferView: view(index, 2, 1, 34963), componentType: 5123, count: index.length, type: 'SCALAR' });
      if (C) accessors.push({ bufferView: view(color, 2, 4, 34962), componentType: 5123, normalized: true, count: n, type: 'VEC4' });
      meshes.push({ primitives: [{ attributes: { POSITION: at, NORMAL: at + 1, ...(C ? { COLOR_0: at + 3 } : {}) }, indices: at + 2, material: m }] });
      own.push(out.push({ mesh: meshes.length - 1, translation: [-OFFSET * STEP, -OFFSET * STEP, -OFFSET * STEP], scale: [STEP, STEP, STEP] }) - 1);
    }
    scene.push(out.push({ name, children: own }) - 1);
  }
  const json = { asset: { version: '2.0', extras: { packed } }, extensionsUsed: ['KHR_mesh_quantization'], extensionsRequired: ['KHR_mesh_quantization'], scene: 0, scenes: [{ nodes: scene }], nodes: out, meshes, materials, accessors, bufferViews: views, buffers: [{ byteLength: offset }] };
  let text = JSON.stringify(json); while (text.length % 4) text += ' ';
  const head = Buffer.alloc(20), mid = Buffer.alloc(8); head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(20 + text.length + 8 + offset, 8); head.writeUInt32LE(text.length, 12); head.writeUInt32LE(0x4e4f534a, 16);
  mid.writeUInt32LE(offset, 0); mid.writeUInt32LE(0x004e4942, 4);
  return Buffer.concat([head, Buffer.from(text, 'latin1'), mid, ...chunks]);
}

export function kits() {
  const pack = readPackage(PROPS), slots = pack.manifest.materials;
  const nodes = (group, file) => ({ name: file === 'object' ? file : group, children: pack.manifest.nodes.filter((node) => node.group === group).map(({ geometry: g, materialIndices: [m] }) => ({ material: slots[m].name, position: file === 'object' ? taller(decode(pack, g.position)) : decode(pack, g.position), normal: decode(pack, g.normal), index: Array.from(decode(pack, g.index)), color: g.color ? decode(pack, g.color) : null })) });
  return Object.fromEntries(Object.entries(FILES).map(([name, groups]) => { const file = gzipSync(glb(groups.map((group) => nodes(group, name))), { level: 9 }); file[9] = 255; return [`${name}.${createHash('sha256').update(file).digest('hex').slice(0, 16)}.glb.gz`, file]; }));
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  fs.mkdirSync(OUT, { recursive: true });
  for (const [name, file] of Object.entries(kits())) { fs.writeFileSync(path.join(OUT, name), file); console.log(name, file.length); }
  for (const { name, baseColor, roughness, metalness, vertexColors, procedural } of readPackage(PROPS).manifest.materials) console.log(JSON.stringify([name, baseColor.slice(0, 3).map((v) => +v.toFixed(4)), roughness, metalness, vertexColors, procedural]));
}
