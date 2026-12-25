// Build the vine robot's package with its new look (parts.mjs):
//
//   node tools/vine-robot-20261223/build.mjs          write the package (never overwrites: an existing file must be identical)
//   node tools/vine-robot-20261223/build.mjs --check  write nothing; compare with the files in the tree
//   node tools/vine-robot-20261223/build.mjs --out <folder>   a trial package somewhere else (same names, for looking at)
//
// Reads the published package (assets/studio-motion/vineRobot/) and writes, in assets/studio-motion/vine-robot-20261223/,
// geometry.<sha16>.bin.gz (the published geometry bytes, then the new streams) and manifest.<sha16>.json (the published manifest
// with the new slots, the re-assigned slots, the redrawn nodes and the added ones), and in this folder current.json: which of the
// packages there is this generator's (an earlier one stays where it is). Published files are only read; the two motion
// files are the published ones, by reference.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { gunzipSync, gzipSync } from 'node:zlib';
import { readBufferView } from '../../studio-motion-runtime.js';
import { addedParts, BASE_SCREWS, BRACKET_SCREWS, CASTING_RADIUS_MM, CONVERTER_SCREWS, innerFirst, LENGTH_MM, LID_SCREWS, MOUNT_STEP, PAIL_CENTRE, RECOLOURED, redrawnParts, SCREW_MM, SLOTS, UNITS_PER_MM, WASHER_MM, widened } from './parts.mjs';
import { OUTLET_MM, TUBE_WIDER } from './outlet.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url)), STUDIO = path.resolve(HERE, '../../assets/studio-motion');
const FOLDER = 'vine-robot-20261223';
const BASE = 'vineRobot/manifest.b9a288a0d3a38c69.json', BASE_SHA = 'b9a288a0d3a38c6943fa423f0d910e44f14ed9db958cfb00c63f13f6870ddbbd';
const checkOnly = process.argv.includes('--check'), out = process.argv.includes('--out') ? path.resolve(process.argv[process.argv.indexOf('--out') + 1]) : path.join(STUDIO, FOLDER);
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');
const must = (ok, message) => { if (!ok) throw new Error(message); };

const baseBytes = fs.readFileSync(path.join(STUDIO, BASE));
must(sha(baseBytes) === BASE_SHA, 'published manifest hash');
const manifest = JSON.parse(baseBytes);
const definition = manifest.buffers.geometry, published = fs.readFileSync(path.join(STUDIO, path.dirname(BASE), definition.url));
must(sha(published) === definition.sha256, 'published geometry hash');
const chunks = [gunzipSync(published)];
let offset = chunks[0].length;
must(offset === definition.byteLength && offset % 4 === 0, 'published geometry length');
const buffer = chunks[0].buffer.slice(chunks[0].byteOffset, chunks[0].byteOffset + offset);

// The published streams' own encoding: 16 bit integers, each the difference from the one before (per component), low bytes first
// and then the high bytes, with an affine range per component.
function append(integers, itemSize) {
  const n = integers.length, bytes = Buffer.alloc(Math.ceil(2 * n / 4) * 4), byteOffset = offset;
  for (let i = 0; i < n; i++) { const v = (integers[i] - (i >= itemSize ? integers[i - itemSize] : 0)) & 0xffff; bytes[i] = v & 255; bytes[n + i] = v >> 8; }
  chunks.push(bytes); offset += bytes.length;
  return byteOffset;
}
const PACKED = { predictor: 'delta-component', byteOrder: 'planar' };
function quantised(values) {
  const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
  values.forEach((v, i) => { low[i % 3] = Math.min(low[i % 3], v); high[i % 3] = Math.max(high[i % 3], v); });
  const step = low.map((v, k) => (high[k] - v) / 65535);
  const integers = Uint16Array.from(values, (v, i) => (step[i % 3] ? Math.round((v - low[i % 3]) / step[i % 3]) : 0));
  return { byteOffset: append(integers, 3), count: values.length / 3, itemSize: 3, componentType: 'uint16', decode: { offset: low, scale: step }, ...PACKED };
}
const indices = (values) => ({ byteOffset: append(Uint16Array.from(values), 1), count: values.length, itemSize: 1, componentType: 'uint16', ...PACKED });
const streams = (mesh) => {
  must(mesh.position.length / 3 < 65536 && mesh.index.length % 3 === 0 && mesh.position.every(Number.isFinite), 'a mesh is out of range');
  return { groups: [{ start: 0, count: mesh.index.length, materialIndex: 0 }], position: quantised(mesh.position), normal: quantised(mesh.normal), index: indices(mesh.index) };
};
const node = (name) => { const found = manifest.nodes.filter((item) => item.name === name || (name === 'Functional vine' && item.name.startsWith(name))); must(found.length === 1, name); return found[0]; };
const meshOf = ({ geometry }) => ({ position: Array.from(readBufferView(buffer, geometry.position)), normal: Array.from(readBufferView(buffer, geometry.normal)), index: Array.from(readBufferView(buffer, geometry.index)) });

// ---- slots ----
const linear = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
const like = manifest.materials[1];
must(manifest.materials.length === 8 && like.name === 'Cream white polymer structure', 'published slots');
// (one-sided, as every mesh that takes one is a closed solid: a two-sided slot also casts its lit faces' shadow on themselves, faint stripes across the lid)
for (const { name, srgb, metalness, roughness, finish } of SLOTS)
  manifest.materials.push({ ...structuredClone(like), name, baseColor: [...linear(srgb), 1], metalness, roughness, doubleSide: false, ...(finish ? { finish } : {}) });
const slot = (name) => { const at = manifest.materials.findIndex((item) => item.name === name); must(at >= 8, name); return at; };

// ---- nodes ----
const mount = meshOf(node('mat_aero_part_4')), added = addedParts(mount), redrawn = redrawnParts(mount);
for (const [name, nodes] of Object.entries(RECOLOURED)) for (const item of nodes) node(item).materialIndices = [slot(name)];
for (const { name, slot: name2, mesh } of redrawn) { const item = node(name); item.geometry = streams(mesh); item.materialIndices = [slot(name2)]; }
const pail = node('mat_glass_part_0'), order = innerFirst(meshOf(pail), PAIL_CENTRE);
must(order.index.length === pail.geometry.index.count, 'the pail keeps every triangle');
pail.geometry.index = indices(order.index);
{ const tube = node('Functional vine'), wide = widened(tube); for (const key of ['geometry', 'tracks', 'initialTracks']) tube[key] = wide[key]; }
for (const { name, group, ridesWith, slot: name2, mesh } of added) {
  must(!manifest.nodes.some((item) => item.name === name), name);
  const host = node(ridesWith);
  must(host.group === group && !Object.keys(host.tracks).length, `${name} rides with ${ridesWith}`);
  manifest.nodes.push({ name, group, geometry: streams(mesh), materialIndices: [slot(name2)],
    transform: { position: [0, 0, 0], quaternion: [0, 0, 0, 1], scale: [1, 1, 1] }, visible: true, tracks: {}, initialTracks: {} });
}
manifest.source.look = {
  date: '2026-12-24', label: FOLDER, supersedes: `assets/studio-motion/${BASE}`, supersedesSha256: BASE_SHA,
  generator: 'tools/vine-robot-20261223/parts.mjs (geometry, colours), build.mjs (package); README.md there says what is from the CAD, what a photograph shows and what is schematic',
  unitsPerMm: UNITS_PER_MM, addedNodes: Object.fromEntries(added.map(({ name, ridesWith }) => [name, { ridesWith }])), redrawnNodes: redrawn.map(({ name }) => name), widenedNodes: [node('Functional vine').name],
  screws: { lid: LID_SCREWS.length, converter: CONVERTER_SCREWS.length, brackets: BRACKET_SCREWS.reduce((sum, { at }) => sum + at.length, 0), spoolMount: BASE_SCREWS.length, millimetres: SCREW_MM, washer: WASHER_MM, lengths: LENGTH_MM },
  fromCad: 'Every lid, converter and spool mount screw\'s place, axis and head (the CAD assembly\'s own socket head screws), the bracket holes, the gear motor\'s box, can and shaft, the height at which the lid mount changes colour (the part\'s own step), and the colours of the spool, the fixed outlet and the round converter.',
  fromOwner: 'The round outlet has no blue ring (the CAD draws one, which may be a mark).',
  fromPhotographs: 'The see-through pail, bare aluminium plates, black screw heads (also under the brackets, where the CAD has none), white round converter, white over black at the lid mount\'s edge, the pale lines in the lid\'s and the gasket\'s edge, the washers under the lid screws, the silver gearbox with its hub, pads and collar, the black motor, and the round outlet: the black tube over the collar, held by close turns of clear line, a creased clear wrap at their foot, the film that goes back through the middle.',
  schematic: 'Bracket screw length, how each screw head is turned, the exact size of the gearbox\'s pads and collar and the washers (by eye), the motor can\'s end, the outlet\'s collar under the tube (white is a choice: no photograph shows it), the size and number of the line\'s turns (counted on a photograph, about two dozen), its folds, and every finish value.',
  unchanged: 'Every published node keeps its name, group, place and motion. All meshes keep their published bytes except the gear motor and the lid mount (redrawn) and the order of the pail\'s triangles. The short tube keeps its published bytes and motion file; only the range they stand for is wider about the outlet\'s axis, so that it runs over the collar. The plates, brackets, connectors and feet, which the FEA field is registered to, change colour only.',
  outlet: { millimetres: OUTLET_MM, tubeWider: TUBE_WIDER },
  pail: { triangles: order.index.length / 3, innerFirst: order.inner }, mountStep: MOUNT_STEP, castingRadiusMm: CASTING_RADIUS_MM,
};

const raw = Buffer.concat(chunks), packed = gzipSync(raw, { level: 9, memLevel: 9 }), hash = sha(packed);
for (const name of ['motion', 'initialMotion']) manifest.buffers[name].url = `../vineRobot/${manifest.buffers[name].url}`;
manifest.buffers.geometry = { url: `geometry.${hash.slice(0, 16)}.bin.gz`, compression: 'gzip', byteLength: raw.length, compressedBytes: packed.length, sha256: hash };
const text = Buffer.from(JSON.stringify(manifest) + '\n'), manifestHash = sha(text);
for (const [name, bytes] of [[manifest.buffers.geometry.url, packed], [`manifest.${manifestHash.slice(0, 16)}.json`, text]]) {
  const file = path.join(out, name);
  if (fs.existsSync(file)) must(fs.readFileSync(file).equals(bytes), `${name} exists and differs`);
  else { must(!checkOnly, `${name} is not in the tree`); fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, bytes, { flag: 'wx' }); }
}
{ const file = path.join(out === path.join(STUDIO, FOLDER) ? HERE : out, 'current.json'), entry = JSON.stringify({ manifest: `${FOLDER}/manifest.${manifestHash.slice(0, 16)}.json`, sha256: manifestHash }) + '\n';
  if (checkOnly) must(fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n') === entry, 'current.json names another package'); else fs.writeFileSync(file, entry); }
console.log(JSON.stringify({ manifest: `${FOLDER}/manifest.${manifestHash.slice(0, 16)}.json`, sha256: manifestHash, manifestBytes: text.length, geometry: manifest.buffers.geometry, nodes: manifest.nodes.length,
  added: Object.fromEntries(added.map(({ name, mesh }) => [name, mesh.index.length / 3])), pail: manifest.source.look.pail }, null, 1));
