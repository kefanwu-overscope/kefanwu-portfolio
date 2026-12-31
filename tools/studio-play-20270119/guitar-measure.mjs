// Measures the two guitars from the published files: the room's models (models/room-current, found through index.json) and the named packages
// (assets/studio-motion, found through the same index). Node only. `node guitar-measure.mjs` prints what play/20270204/guitar-map.js holds.
import fs from 'node:fs';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const index = JSON.parse(fs.readFileSync(path.join(ROOT, 'models/room-current/index.json')));
const strings = (value) => (typeof value === 'string' ? [value] : value && typeof value === 'object' ? Object.values(value).flatMap(strings) : []);
const entry = (key) => (Array.isArray(index.projects) ? index.projects.find((p) => strings(p).includes(key)) : index.projects[key]);
export const files = (key) => {
  const all = strings(entry(key));
  return { room: all.find((s) => /models\/room-current\/.*\.glb\.gz$/.test(s)), manifest: all.find((s) => /assets\/studio-motion\/.*manifest.*\.json$/.test(s)) };
};
export const box = (points) => [0, 1, 2].map((k) => [Math.min(...points.map((p) => p[k])), Math.max(...points.map((p) => p[k]))]);
const middle = (points) => box(points).map(([a, b]) => (a + b) / 2);

// ---- the room's model: parts of one material are one mesh there, so each is taken apart again into its connected pieces ----
export function room(key) {
  const file = gunzipSync(fs.readFileSync(path.join(ROOT, files(key).room))), length = file.readUInt32LE(12);
  const json = JSON.parse(file.subarray(20, 20 + length)), bin = file.subarray(28 + length);
  const read = (i) => {
    const a = json.accessors[i], v = json.bufferViews[a.bufferView], size = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const [wide, how] = { 5126: [4, 'readFloatLE'], 5125: [4, 'readUInt32LE'], 5123: [2, 'readUInt16LE'], 5121: [1, 'readUInt8'] }[a.componentType];
    const from = (v.byteOffset || 0) + (a.byteOffset || 0), step = v.byteStride || size * wide;
    return Array.from({ length: a.count }, (unused, n) => Array.from({ length: size }, (none, k) => bin[how](from + n * step + k * wide)));
  };
  const pieces = (name) => {
    const node = json.nodes.find((n) => n.name === name), mesh = json.meshes[node.mesh].primitives[0], points = read(mesh.attributes.POSITION), faces = read(mesh.indices).flat();
    const first = new Map(), up = points.map((p, i) => { const id = p.map((v) => v.toFixed(5)).join(); if (!first.has(id)) first.set(id, i); return first.get(id); });
    const top = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
    for (let i = 0; i < faces.length; i += 3) { const a = top(faces[i]); up[top(faces[i + 1])] = a; up[top(faces[i + 2])] = a; }
    const out = new Map();
    points.forEach((p, i) => { const id = top(i); if (!out.has(id)) out.set(id, []); out.get(id).push(p); });
    return { pieces: [...out.values()], triangles: faces.length / 3 };
  };
  return { nodes: json.nodes.map((n) => n.name), pieces };
}

// ---- the named package: every part by itself, z out of the front, the saddles' line at x = 0 ----
export function named(key) {
  const at = path.join(ROOT, files(key).manifest), manifest = JSON.parse(fs.readFileSync(at));
  const bytes = gunzipSync(fs.readFileSync(path.join(path.dirname(at), manifest.buffers.geometry.url)));
  return (name) => {
    const node = manifest.nodes.find((n) => n.name === name), d = node?.geometry.position;
    if (!node) return null;
    const n = d.count * d.itemSize, out = new Uint16Array(n);
    if (d.componentType !== 'uint16' || d.byteOrder !== 'planar') throw new Error('another way of packing than this reads');
    for (let i = 0; i < n; i++) out[i] = bytes[d.byteOffset + i] | bytes[d.byteOffset + n + i] << 8;
    for (let i = d.itemSize; i < n; i++) out[i] += out[i - d.itemSize];
    const move = node.transform.position;
    return Array.from({ length: d.count }, (unused, i) => [0, 1, 2].map((k) => d.decode.offset[k] + out[3 * i + k] * d.decode.scale[k] + move[k]));
  };
}

// The line x = saddle + span * 2^(-n / 12) that fits the frets best, and how far (in cents) the worst fret is from it.
export function fitFrets(xs) {
  const u = xs.map((unused, i) => 2 ** (-(i + 1) / 12)), n = xs.length, sum = (f) => xs.reduce((s, x, i) => s + f(x, u[i]), 0);
  const span = (n * sum((x, v) => x * v) - sum((x) => x) * sum((x, v) => v)) / (n * sum((x, v) => v * v) - sum((x, v) => v) ** 2), saddle = (sum((x) => x) - span * sum((x, v) => v)) / n;
  return { saddle, span, cents: Math.max(...xs.map((x, i) => Math.abs(1200 * Math.log2((x - saddle) / span) + 100 * (i + 1)))) };
}
const rings = (points, near) => { const at = points.filter((p) => Math.abs(p[0] - near) < 0.003); return at.length ? middle(at) : null; };

export function measure(key) {
  const model = room(key), pack = named(key);
  const wires = model.pieces('Fret wire').pieces.map((p) => ({ x: middle(p)[0], top: box(p)[1][1], z: box(p)[2] })).sort((a, b) => b.x - a.x);
  const line = fitFrets(wires.map((f) => f.x)), nut = line.saddle + line.span;
  const strung = model.pieces('Strings'), lines = strung.pieces.map((p) => ({ saddle: rings(p, line.saddle), nut: rings(p, nut), points: p.length, radius: (box(p.filter((q) => Math.abs(q[0] - nut) < 0.003))[2].reduce((a, b) => b - a)) / 2 })).sort((a, b) => a.nut[2] - b.nut[2]);
  const poles = model.pieces('Pole pieces').pieces.map(middle).sort((a, b) => a[2] - b[2]);
  const frets = Array.from({ length: wires.length }, (unused, i) => middle(pack(`fret_${String(i + 1).padStart(2, '0')}`))[0]), own = fitFrets(frets);
  const cover = middle(pack('neck_pickup')), part = (name) => { const p = pack(name); return p && { at: middle(p), box: box(p) }; };
  return { key, files: files(key), wires, line, nut, lines, stringTriangles: strung.triangles, poles, cover, named: own,
    parts: Object.fromEntries(['lever', 'lever_tip', 'knob_volume', 'knob_tone', 'nut', 'string_1', 'string_6', 'fret_01', 'fret_22', 'saddles', 'barrels'].map((n) => [n, part(n)])), points: { string_1: pack('string_1').length } };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const r = (v) => (typeof v === 'number' ? +v.toFixed(4) : Array.isArray(v) ? v.map(r) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, w]) => [k, r(w)])) : v);
  for (const key of ['telecaster', 'education']) console.log(JSON.stringify(r(measure(key)), null, 1).replace(/\[\s+([^[\]]+?)\s+\]/g, (all, s) => `[${s.replace(/\s+/g, ' ')}]`));
}
