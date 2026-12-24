// Build the steering model's package with the added parts (parts.mjs):
//
//   node tools/steering-assembly-20261223/build.mjs          write the package (never overwrites: an existing file must be identical)
//   node tools/steering-assembly-20261223/build.mjs --check  write nothing; compare with the files in the tree
//
// Reads the published package (steering-steel-20261216, whose buffers are steering/'s) and writes, in
// assets/studio-motion/steering-assembly-20261223/, geometry.<sha16>.bin.gz (the published geometry bytes, then the new streams)
// and manifest.<sha16>.json (the published manifest, then the new nodes, slots and their record). Published files are only read.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { gunzipSync, gzipSync } from 'node:zlib';
import { assemblyParts, BEARING_MM, SCREW_MM, SLOTS, UNITS_PER_MM } from './parts.mjs';

const STUDIO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../assets/studio-motion');
const FOLDER = 'steering-assembly-20261223';
const BASE = 'steering-steel-20261216/manifest.7c7af81339ed349c.json', BASE_SHA = '7c7af81339ed349c685c39eedccf8fd67f54d84d7d2922bae8e7921b6b52fc97';
const checkOnly = process.argv.includes('--check');
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');
const must = (ok, message) => { if (!ok) throw new Error(message); };

const baseBytes = fs.readFileSync(path.join(STUDIO, BASE));
must(sha(baseBytes) === BASE_SHA, 'published manifest hash');
const manifest = JSON.parse(baseBytes);
must(JSON.stringify(manifest) + '\n' === baseBytes.toString('utf8'), 'the published manifest does not survive a round trip');
const definition = manifest.buffers.geometry, published = fs.readFileSync(path.join(STUDIO, path.dirname(BASE), definition.url));
must(sha(published) === definition.sha256, 'published geometry hash');
const chunks = [gunzipSync(published)];
let offset = chunks[0].length;
must(offset === definition.byteLength && offset % 4 === 0, 'published geometry length');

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

// ---- slots ----
const linear = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
const like = manifest.materials[2];
must(manifest.materials.length === 4 && like.name === 'Satin machined steel', 'published slots');
for (const { name, srgb, metalness, roughness } of SLOTS) manifest.materials.push({ ...structuredClone(like), name, baseColor: [...linear(srgb), 1], metalness, roughness });

// ---- nodes ----
// A turning part carries the same motion tracks as every published part of its group; the page's own controller finds it by its name
// in the group list.
const { groups } = manifest.source.motionReport, parts = assemblyParts(), count = manifest.nodes.length;
for (const part of parts) {
  must(!manifest.nodes.some((node) => node.name === part.name) && part.position.length / 3 < 65536, part.name);
  const group = manifest.nodes.filter((node) => node.group === part.group && count > manifest.nodes.indexOf(node)), motion = group[0].tracks;
  must(group.every((node) => JSON.stringify(node.tracks) === JSON.stringify(motion)), `${part.group}: one motion`);
  manifest.nodes.push({
    name: part.name, group: part.group,
    geometry: { groups: [{ start: 0, count: part.index.length, materialIndex: 0 }], position: quantised(part.position), normal: quantised(part.normal), index: indices(part.index) },
    materialIndices: [manifest.materials.findIndex((slot) => slot.name === part.slot)],
    transform: { position: [0, 0, 0], quaternion: [0, 0, 0, 1], scale: [1, 1, 1] }, visible: true, tracks: structuredClone(motion), initialTracks: {},
  });
  groups[part.group].push(part.name);
}
manifest.source.addedParts = {
  date: '2026-12-23', label: FOLDER, supersedes: `assets/studio-motion/${BASE}`, supersedesSha256: BASE_SHA,
  request: 'In the full assembly the lower steering shaft is missing two screws, and there is no bearing in the bearing cage; fix this. (English rendering)',
  generator: 'tools/steering-assembly-20261223/parts.mjs (geometry), build.mjs (package); what is measured and what is schematic: README.md there',
  unitsPerMm: UNITS_PER_MM, nodes: parts.map((part) => part.name), triangles: parts.reduce((sum, part) => sum + part.index.length / 3, 0), bearingMm: BEARING_MM, screwMm: SCREW_MM,
  fromCad: 'The three bearings: places, axes, outside diameter, bore, width, ring thickness, corner chamfers and the two solid shields (8-CP01-P08, the three the CAD has). The balls behind the shields are not drawn.',
  schematic: 'The cross screws and lock nuts are not in the CAD. The hardware is the one the page\'s fatigue estimate names (two M4 class 12.9 screws right through the shaft, a nylon lock nut on the far side); which side the heads are on, the screws\' length, the head and nut sizes and every colour and finish of the added parts are schematic (the lock nuts are drawn as dark as the screws so that they show on the white page).',
  reliefs: 'Small hidden clearances (bearingMm: outerRelief, boreRelief, lipRelief, shieldGap) keep the drawn surfaces apart; the CAD\'s fits are line to line.',
  unchanged: 'The 52 published nodes, the four published slots, the camera, the bounds and the motion are the superseded manifest\'s; its geometry bytes are this buffer\'s first bytes. motionReport\'s part and triangle counts are the published source\'s.',
};

const raw = Buffer.concat(chunks), packed = gzipSync(raw, { level: 9, memLevel: 9 }), hash = sha(packed);
const url = (name) => `../${FOLDER}/${name}`; // (resolves from this folder and from steering/, where the older checks read)
manifest.buffers.geometry = { url: url(`geometry.${hash.slice(0, 16)}.bin.gz`), compression: 'gzip', byteLength: raw.length, compressedBytes: packed.length, sha256: hash };
const text = Buffer.from(JSON.stringify(manifest) + '\n'), manifestHash = sha(text);

for (const [name, bytes] of [[path.basename(manifest.buffers.geometry.url), packed], [`manifest.${manifestHash.slice(0, 16)}.json`, text]]) {
  const file = path.join(STUDIO, FOLDER, name);
  if (fs.existsSync(file)) must(fs.readFileSync(file).equals(bytes), `${name} exists and differs`);
  else { must(!checkOnly, `${name} is not in the tree`); fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, bytes, { flag: 'wx' }); }
}
console.log(JSON.stringify({ manifest: `${FOLDER}/manifest.${manifestHash.slice(0, 16)}.json`, sha256: manifestHash, manifestBytes: text.length, geometry: manifest.buffers.geometry, rawSha256: sha(raw), nodes: manifest.nodes.length, added: parts.length, addedTriangles: manifest.source.addedParts.triangles }, null, 1));
