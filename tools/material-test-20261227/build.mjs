// Builds the material tests' model and the kits its tour loads later:
//   node tools/material-test-20261227/build.mjs           write the files (never overwrites: an existing file must be identical) and pin their names
//   node tools/material-test-20261227/build.mjs --check   write nothing; compare with the files in the tree
// assets/studio-motion/material-test-20261227/  the machine with a clear film in its grips (and a fabric strip for the tour), in the site's studio-motion-v1 format
// assets/model-tour/material-test-20261227/     cutter, caliper and bending fixture
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { glb } from '../brake-front-20261223/glb.mjs';
import { writer } from '../brake-front-20261223/package.mjs';
import { S, GAUGE } from '../../project-model-tour-materialTest-setup-20261227.js';
import { SPECIMENS } from '../../project-model-tour-materialTest-data-20261227.js';
import { SLOTS } from './materials.mjs';
import { COVER, bending, caliper, cardGraph, machine, trimmer } from './parts.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), FOLDER = 'material-test-20261227', check = process.argv.includes('--check');
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex'), pack = (raw) => { const bytes = gzipSync(raw, { level: 9, memLevel: 9 }); bytes[9] = 255; return bytes; };
const linear = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
// Corners that agree in place and direction become one, in the order the triangles use them.
export function weld({ position, normal, index }) {
  const seen = new Map(), P = [], N = [], I = [];
  const corner = (v) => { const p = position.slice(3 * v, 3 * v + 3), n = normal.slice(3 * v, 3 * v + 3), key = [...p.map((x) => Math.round(x * 500)), ...n.map((x) => Math.round(x * 100))].join(); if (!seen.has(key)) { seen.set(key, P.length / 3); P.push(...p); N.push(...n); } return seen.get(key); };
  for (let i = 0; i < index.length; i += 3) { const t = [0, 1, 2].map((k) => corner(index[i + k])); if (t[0] !== t[1] && t[1] !== t[2] && t[2] !== t[0]) I.push(...t); }
  return { position: P, normal: N, index: I };
}
const turn = ([x, y, z]) => [x, -z, y], triples = (a, f) => { const out = []; for (let i = 0; i < a.length; i += 3) out.push(...f([a[i], a[i + 1], a[i + 2]])); return out; };

const geometry = writer(), motion = writer(), initial = writer(), used = [], nodes = [], all = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] }; let triangles = 0;
const RISE = 20, SAMPLES = 121;                                    // the stored movement: one fabric test, 20 mm up and back
const rise = Array.from({ length: SAMPLES }, (unused, k) => { const p = k / (SAMPLES - 1), u = p < 0.6 ? p / 0.6 : p < 0.7 ? 1 : 1 - (p - 0.7) / 0.3, v = Math.max(0, Math.min(1, u)); return RISE * S * v * v * (3 - 2 * v); });
const tracks = { position: motion.floats(rise.flatMap((z) => [0, 0, z]), 3) }, first = { position: initial.floats([0, 0, 0], 3) }, carried = new Set(['cross', 'grip_high', 'strip']);
function add(name, group, part, hidden = false) {
  [...part.slots].forEach(([slot, own], k) => {
    const w = weld(own); if (!used.includes(slot)) used.push(slot);
    const position = triples(w.position, (p) => turn(p).map((v) => v * S));
    if (!hidden) for (let i = 0; i < position.length; i++) { all.min[i % 3] = Math.min(all.min[i % 3], position[i]); all.max[i % 3] = Math.max(all.max[i % 3], position[i]); }
    const data = { groups: [{ start: 0, count: w.index.length, materialIndex: 0 }], position: geometry.vectors(position), normal: geometry.vectors(triples(w.normal, turn), 4095), index: geometry.index(w.index, w.position.length / 3) };
    nodes.push({ name: k ? `${name}: ${slot}` : name, group, geometry: data, materialIndices: [used.indexOf(slot)], transform: { position: [0, 0, 0], quaternion: [0, 0, 0, 1], scale: [1, 1, 1] }, visible: !hidden, ...(hidden ? { framed: false } : {}), tracks: carried.has(group) ? tracks : {}, initialTracks: carried.has(group) ? first : {} });
    if (!hidden) triangles += w.index.length / 3;
  });
}
for (const { name, group, part, hidden } of machine()) add(name, group, part, hidden);
const film = SPECIMENS['LDPE-1'].at, end = film.at(-2), most = Math.max(...film.filter((v, i) => i % 2)), card = []; for (let i = 0; i < film.length; i += 2) card.push([film[i] / end, film[i + 1] / most]);
const graph = cardGraph(card); add('graph_axes', 'graph', graph.axes, true); graph.pieces.forEach(({ part }, k) => add(`graph_${String(k).padStart(2, '0')}`, 'graph', part, true));
const REACH = graph.pieces.map(({ reach }) => +reach.toFixed(4));

const az = COVER.az / 180 * Math.PI, el = COVER.el / 180 * Math.PI, back = [Math.sin(az) * Math.cos(el), -Math.cos(az) * Math.cos(el), Math.sin(el)], right = [Math.cos(az), Math.sin(az), 0], upward = [-Math.sin(az) * Math.sin(el), Math.cos(az) * Math.sin(el), Math.cos(el)];
const middle = all.min.map((v, i) => (v + all.max[i]) / 2), size = all.min.map((v, i) => all.max[i] - v), corners = [0, 1].flatMap((a) => [0, 1].flatMap((b) => [0, 1].map((c) => [a ? all.max[0] : all.min[0], b ? all.max[1] : all.min[1], c ? all.max[2] : all.min[2]])));
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], high = Math.max(...corners.map((p) => dot(p, upward))) - Math.min(...corners.map((p) => dot(p, upward)));
const bounds = { min: all.min, max: all.max, center: middle, size };
const material = ({ name, srgb, metalness, roughness, ...more }) => ({ name, baseColor: [...linear(srgb), 1], metalness, roughness, opacity: 1, doubleSide: false, colorSpace: 'linear', emissive: [0, 0, 0], emissiveIntensity: 0, transmission: 0, ior: 1.5, clearcoat: 0, clearcoatRoughness: 0.03, ...more });
const manifest = { schema: 'studio-motion-v1', project: 'materialTest', coordinates: 'blender-z-up', quaternionOrder: 'xyzw', colorSpace: 'linear', sampleCount: SAMPLES, duration: 8, buffers: {}, materials: used.map((slot) => material(SLOTS[slot])), nodes,
  bounds: { initial: bounds, motion: bounds }, camera: { type: 'orthographic', position: middle.map((v, i) => v + 12 * back[i]), target: middle, up: upward, orthoScale: high * 1.5 / 0.84, sensorFit: 'HORIZONTAL', fov: 39.597755335771296, aspect: 1.4988290398126465 },
  source: { pipeline: 'tools/material-test-20261227/build.mjs', unitsPerMm: S, gaugeMm: GAUGE, cardGraph: REACH, look: 'Drawn after the lab\'s photographs at the frame\'s published overall size; no maker\'s CAD, name or logo. README.md there says what is measured, scaled and plain.' },
  limitations: ['A drawing of the test set-up, not a survey of it: sizes scaled from photographs are within about 5 to 10 percent.'] };

const files = [], studio = path.join(ROOT, 'assets/studio-motion', FOLDER), tour = path.join(ROOT, 'assets/model-tour', FOLDER);
for (const [key, name, own] of [['geometry', 'geometry', geometry], ['motion', 'motion', motion], ['initialMotion', 'initial-motion', initial]]) {
  const raw = own.bytes(), bytes = pack(raw), hash = sha(bytes), url = `${name}.${hash.slice(0, 16)}.bin.gz`; manifest.buffers[key] = { url, compression: 'gzip', byteLength: raw.length, compressedBytes: bytes.length, sha256: hash }; files.push([path.join(studio, url), bytes]);
}
const text = Buffer.from(JSON.stringify(manifest) + '\n'), manifestHash = sha(text), manifestName = `manifest.${manifestHash.slice(0, 16)}.json`; files.push([path.join(studio, manifestName), text]);
const kits = { cutter: trimmer(), caliper: caliper(), bending: bending() }, names = {}, report = {};
for (const [kit, parts] of Object.entries(kits)) {
  const list = Object.entries(parts).map(([name, part]) => ({ name, children: [...part.slots].map(([slot, own]) => ({ material: SLOTS[slot].name, mesh: weld(own) })) }));
  const bytes = pack(glb(list, { step: 1 / 100 })), url = `${kit}.${sha(bytes).slice(0, 16)}.glb.gz`; files.push([path.join(tour, url), bytes]); names[kit] = url;
  report[kit] = { bytes: bytes.length, triangles: Object.values(parts).reduce((n, p) => n + p.triangles, 0) };
}
const keep = new Set(files.map(([file]) => file));
for (const folder of [studio, tour]) if (fs.existsSync(folder)) for (const f of fs.readdirSync(folder)) if (!keep.has(path.join(folder, f))) { if (check) throw new Error(`${f} is of another build`); fs.unlinkSync(path.join(folder, f)); }
for (const [file, bytes] of files) { if (fs.existsSync(file) && fs.readFileSync(file).equals(bytes)) continue; if (check) throw new Error(`${path.basename(file)} is not in the tree`); fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, bytes); }
// The pages' listing and the tour's rig name these files: kept in step here.
const swap = (file, pairs) => { const at = path.join(ROOT, file), now = fs.readFileSync(at, 'utf8'), next = pairs.reduce((t, [a, b]) => t.replace(a, b), now); if (next !== now) { if (check) throw new Error(`${file} names other files`); fs.writeFileSync(at, next); } };
if (fs.existsSync(path.join(ROOT, 'project-model-tour-materialTest-rig-20261227.js'))) swap('project-model-tour-materialTest-rig-20261227.js', Object.entries(names).map(([kit, url]) => [new RegExp(`${kit}\\.[0-9a-f]+\\.glb\\.gz`), url]));
swap('assets/studio-motion/index.json', [[/("materialTest": \{\s*"manifest": ")[^"]+(",\s*"sha256": ")[^"]+/, `$1${FOLDER}/${manifestName}$2${manifestHash}`]]);
console.log(JSON.stringify({ manifest: `${FOLDER}/${manifestName}`, bytes: { manifest: text.length, geometry: manifest.buffers.geometry.compressedBytes }, nodes: nodes.length, triangles, size, kits: report }));
