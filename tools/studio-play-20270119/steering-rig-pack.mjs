// Makes the lighter copy of the steering project's published package that Cone Rush shows: the same parts, places, finishes and pivots, with fewer
// triangles (no point of a surface moves by more than MOST of the package's units, about 0.8 mm on the real part) and about a third of the bytes.
//   node --import ./tools/studio-play-20270119/three-in-node.mjs tools/studio-play-20270119/steering-rig-pack.mjs
// It writes assets/play/20270119/steering/. The published package itself is only read.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { MeshoptSimplifier as Simplifier } from '../lod/vendor/meshopt_simplifier.mjs';
import { readBufferView } from '../../studio-motion-runtime.js';

const MOST = 0.0055, NORMAL = 0.6, ROOT = fileURLToPath(new URL('../../', import.meta.url)), FROM = 'assets/studio-motion/steering-realism-20270118/manifest.f74fe26697f0b007.json', TO = 'assets/play/20270119/steering/';
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, FROM), 'utf8')), folder = path.posix.dirname(FROM), packed = zlib.gunzipSync(fs.readFileSync(path.join(ROOT, folder, manifest.buffers.geometry.url)));
const buffer = packed.buffer.slice(packed.byteOffset, packed.byteOffset + packed.byteLength), pieces = []; let size = 0, before = 0, after = 0;
await Simplifier.ready;

// numbers as 16 bit steps between their smallest and largest value, differences, low bytes then high bytes: what gzip likes
function put(raw, itemSize, bits = 16) {
  if (size % 4) { const gap = 4 - size % 4; pieces.push(Buffer.alloc(gap)); size += gap; }
  const next = new Uint16Array(raw.length); for (let i = 0; i < raw.length; i++) next[i] = i < itemSize ? raw[i] : raw[i] - raw[i - itemSize];
  const bytes = Buffer.alloc(raw.length * 2); for (let i = 0; i < next.length; i++) { bytes[i] = next[i] & 255; bytes[next.length + i] = next[i] >> 8; } const byteOffset = size; pieces.push(bytes); size += bytes.length; return { byteOffset, componentType: 'uint16', predictor: 'delta-component', byteOrder: 'planar' };
}
function numbers(array, itemSize, steps, fixed = null) {
  const low = fixed ? fixed.low : Array(itemSize).fill(Infinity), high = fixed ? fixed.high : Array(itemSize).fill(-Infinity); if (!fixed) array.forEach((v, i) => { const c = i % itemSize; low[c] = Math.min(low[c], v); high[c] = Math.max(high[c], v); });
  const scale = low.map((v, c) => (high[c] - v) / steps || 1e-9), raw = new Uint16Array(array.length); for (let i = 0; i < raw.length; i++) raw[i] = Math.round((array[i] - low[i % itemSize]) / scale[i % itemSize]);
  return { ...put(raw, itemSize), count: raw.length / itemSize, itemSize, decode: { offset: low, scale } };
}
const seen = new Map();
function lighter(source) {
  const id = JSON.stringify(source); if (seen.has(id)) return seen.get(id);
  const position = Float32Array.from(readBufferView(buffer, source.position)), normal = Float32Array.from(readBufferView(buffer, source.normal)), others = ['uv', 'color'].filter((name) => source[name]).map((name) => [name, Float32Array.from(readBufferView(buffer, source[name])), source[name].itemSize]);
  const index = Uint32Array.from(readBufferView(buffer, source.index)), count = position.length / 3, wide = 3 + others.reduce((sum, [, , n]) => sum + n, 0), extra = new Float32Array(count * wide);
  for (let i = 0; i < count; i++) { extra.set(normal.subarray(3 * i, 3 * i + 3), i * wide); let at = 3; for (const [, array, n] of others) { extra.set(array.subarray(n * i, n * i + n), i * wide + at); at += n; } }
  const scale = Simplifier.getScale(position, 3), weights = [NORMAL, NORMAL, NORMAL, ...Array(wide - 3).fill(0.4)], groups = source.groups?.length ? source.groups : [{ start: 0, count: index.length, materialIndex: 0 }], kept = []; let start = 0; const made = [];
  for (const group of groups) { const own = index.slice(group.start, group.start + group.count), [less] = Simplifier.simplifyWithAttributes(own, position, 3, extra, wide, weights, null, 0, MOST / scale, ['Regularize']); before += own.length / 3; after += less.length / 3; made.push({ start, count: less.length, materialIndex: group.materialIndex }); start += less.length; kept.push(...less); }
  const order = Uint32Array.from(kept), [map, unique] = Simplifier.compactMesh(order), pick = (array, n) => { const out = new Float32Array(unique * n); for (let i = 0; i < count; i++) if (map[i] !== 0xffffffff) for (let c = 0; c < n; c++) out[map[i] * n + c] = array[i * n + c]; return out; };
  if (unique > 65535) throw new Error('too many points for 16 bits');
  const result = { groups: made, position: numbers(pick(position, 3), 3, 16383), normal: numbers(pick(normal, 3), 3, 1022, { low: [-1, -1, -1], high: [1, 1, 1] }) }; for (const [name, array, n] of others) result[name] = numbers(pick(array, n), n, 4095); result.index = { ...put(Uint16Array.from(order), 1), count: order.length, itemSize: 1 }; seen.set(id, result); return result;
}

const nodes = manifest.nodes.map((node) => ({ ...node, geometry: lighter(node.geometry) })), all = Buffer.concat(pieces), zipped = zlib.gzipSync(all, { level: 9 }), hash = (data) => createHash('sha256').update(data).digest('hex'), name = `rig.${hash(zipped).slice(0, 16)}.bin.gz`;
const back = path.posix.relative(TO, folder), move = (entry) => ({ ...entry, url: path.posix.join(back, entry.url) }), { sha256: unused, ...rest } = manifest.buffers.geometry;
// (of the published package's notes only the axes of the shafts go along: the rest names CAD parts and the game does not read it)
const lean = { ...manifest, buffers: { ...manifest.buffers, geometry: { ...rest, url: name, byteLength: all.length, compressedBytes: zipped.length, sha256: hash(zipped) }, motion: move(manifest.buffers.motion), ...(manifest.buffers.initialMotion ? { initialMotion: move(manifest.buffers.initialMotion) } : {}) }, nodes, source: { motionReport: manifest.source.motionReport }, encoding: { version: 1, from: FROM, topology: `simplified, at most ${MOST} units off`, triangles: [before, after] } };
const text = JSON.stringify(lean), called = `rig.${hash(text).slice(0, 16)}.json`; fs.mkdirSync(path.join(ROOT, TO), { recursive: true }); fs.writeFileSync(path.join(ROOT, TO, name), zipped); fs.writeFileSync(path.join(ROOT, TO, called), text);
console.log(`${before} triangles, now ${after}; ${manifest.buffers.geometry.compressedBytes} bytes, now ${zipped.length}; ${TO}${called}`);
