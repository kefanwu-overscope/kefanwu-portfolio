// The team's own CAD of the two cars, read from STL files (one a part, millimetres, assembly position). The files are private: they are not in
// this repository. LINE_FOLLOWER_CAD names their folder: gen2/ (the finished car) and gen1/ (the first prototype's own parts).
import fs from 'node:fs';
import path from 'node:path';
import { bodies as split, tidy } from '../scanner-20261223/mesh.mjs';

export const HOME = process.env.LINE_FOLLOWER_CAD || '';
export const FOLDERS = { gen2: ['gen2-stl', 'gen2 - '], gen1: ['gen1-stl', 'Line_Follower_Assem - '] };
export const there = () => fs.existsSync(path.join(HOME, FOLDERS.gen2[0]));
export function stl(set, name) {
  const [folder, head] = FOLDERS[set], bytes = fs.readFileSync(path.join(HOME, folder, `${head}${name}.STL`)), n = bytes.readUInt32LE(80), position = [], index = [];
  for (let i = 0; i < n; i++) for (let v = 0; v < 3; v++) { for (let k = 0; k < 3; k++) position.push(bytes.readFloatLE(84 + 50 * i + 12 + 12 * v + 4 * k)); index.push(3 * i + v); }
  return tidy({ position, index }, 1e-4);
}
export const bodiesOf = (set, name) => split(stl(set, name));

// Which colour each triangle of a bought-in board has, from the package the site has published since September (its triangles are the same
// CAD exports' own): for every triangle of an STL of the first assembly the published material nearest to its middle.
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { readBufferView } from '../../studio-motion-runtime.js';
const OLD = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../assets/studio-motion/lineFollower');
export const UNIT = 2.100135326 / 144; // the published package's units to a millimetre, kept
let looks = null;
function published() {
  if (looks) return looks;
  const m = JSON.parse(fs.readFileSync(path.join(OLD, 'manifest.c524f1b5987f1c3e.json'))), raw = gunzipSync(fs.readFileSync(path.join(OLD, m.buffers.geometry.url))), buffer = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length);
  looks = new Map();
  for (const node of m.nodes) {
    const p = readBufferView(buffer, node.geometry.position), index = readBufferView(buffer, node.geometry.index), look = m.materials[node.materialIndices[0]].name;
    for (let i = 0; i < index.length; i += 3) {
      const mid = [0, 1, 2].map((k) => (p[3 * index[i] + k] + p[3 * index[i + 1] + k] + p[3 * index[i + 2] + k]) / 3 / UNIT), at = [mid[0] + 78.6, mid[2] + 6.8 - 0.025 / UNIT, -mid[1] + 98.5];
      const key = at.map((v) => Math.round(v)).join(); if (!looks.has(key)) looks.set(key, []); looks.get(key).push([...at, look]);
    }
  }
  return looks;
}
const rawTriangles = (set, name) => { const [folder, head] = FOLDERS[set], b = fs.readFileSync(path.join(HOME, folder, `${head}${name}.STL`)), n = b.readUInt32LE(80); return Array.from({ length: n }, (unused, i) => Array.from({ length: 9 }, (also, k) => b.readFloatLE(84 + 50 * i + 12 + 4 * k))); };
// { look: mesh } of a gen2 part, by the twin it has in the first assembly (the same part file: the same triangles in the same order).
export function byLook(name, twin, rule = null) {
  const all = published(), own = rawTriangles('gen2', name), other = rawTriangles('gen1', twin), out = {};
  if (own.length !== other.length) throw new Error(`${name}: ${own.length} triangles, ${twin}: ${other.length}`);
  let worst = 0;
  own.forEach((t, i) => {
    const o = other[i], mid = [0, 1, 2].map((k) => (o[k] + o[k + 3] + o[k + 6]) / 3); let best = null, near = Infinity;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) for (const p of all.get([mid[0] + a, mid[1] + b, mid[2] + c].map((v) => Math.round(v)).join()) || []) { const d = Math.hypot(p[0] - mid[0], p[1] - mid[1], p[2] - mid[2]); if (d < near) { near = d; best = p[3]; } }
    worst = Math.max(worst, near);
    const look = rule?.(t, best) || best, mesh = out[look] ||= { position: [], index: [] };
    for (let v = 0; v < 3; v++) { mesh.position.push(...t.slice(3 * v, 3 * v + 3)); mesh.index.push(mesh.position.length / 3 - 1); }
  });
  if (worst > 0.35) throw new Error(`${name}: a triangle is ${worst.toFixed(2)} mm from the published one`);
  return Object.fromEntries(Object.entries(out).map(([look, mesh]) => [look, tidy(mesh, 1e-4)]));
}
