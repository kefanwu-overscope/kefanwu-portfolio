// Reads the published package of the kit guitar in node: every part with its points and triangles in the guitar's millimetres (kit-parts.js, FRAME).
import fs from 'node:fs';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import './three-in-node.mjs';
import { U } from '../../play/20270203/kit-parts.js';
const { readBufferView } = await import('../../studio-motion-runtime.js');
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
// (the address stands in models.js, which imports the site's modules with labels and a page: read, not imported)
export const PACKAGE = /education: '([^']+)'/.exec(fs.readFileSync(path.join(ROOT, 'play/20270203/models.js'), 'utf8'))[1];
export function readKit() {
  const file = path.join(ROOT, PACKAGE), manifest = JSON.parse(fs.readFileSync(file, 'utf8')); let data = fs.readFileSync(path.join(path.dirname(file), manifest.buffers.geometry.url));
  if (data[0] === 31 && data[1] === 139) data = gunzipSync(data); const buffer = data.buffer.slice(data.byteOffset, data.byteOffset + data.length), parts = new Map();
  for (const node of manifest.nodes) {
    const points = Float64Array.from(readBufferView(buffer, node.geometry.position), (v) => v / U), faces = readBufferView(buffer, node.geometry.index), low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < points.length; i++) { const k = i % 3; if (points[i] < low[k]) low[k] = points[i]; if (points[i] > high[k]) high[k] = points[i]; }
    parts.set(node.name, { name: node.name, group: node.group, hidden: node.visible === false, material: manifest.materials[node.materialIndices[0]].name, points, faces, low, high });
  }
  return { manifest, parts };
}
// the pieces of a mesh that hang together, in the order of their middle's x
export function apart(part) {
  const n = part.points.length / 3, first = new Map(), up = Int32Array.from({ length: n }, (unused, i) => i), key = (i) => `${part.points[3 * i].toFixed(2)},${part.points[3 * i + 1].toFixed(2)},${part.points[3 * i + 2].toFixed(2)}`;
  for (let i = 0; i < n; i++) { const id = key(i); if (!first.has(id)) first.set(id, i); up[i] = first.get(id); }
  const top = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  for (let i = 0; i < part.faces.length; i += 3) { const a = top(part.faces[i]); up[top(part.faces[i + 1])] = a; up[top(part.faces[i + 2])] = a; }
  const out = new Map(); for (let i = 0; i < n; i++) { const t = top(i); if (!out.has(t)) out.set(t, { low: [Infinity, Infinity, Infinity], high: [-Infinity, -Infinity, -Infinity], count: 0 }); const one = out.get(t); one.count++; for (let k = 0; k < 3; k++) { const v = part.points[3 * i + k]; one.low[k] = Math.min(one.low[k], v); one.high[k] = Math.max(one.high[k], v); } }
  return [...out.values()].map((one) => ({ ...one, middle: one.low.map((v, k) => (v + one.high[k]) / 2) })).sort((a, b) => a.middle[0] - b.middle[0]);
}
