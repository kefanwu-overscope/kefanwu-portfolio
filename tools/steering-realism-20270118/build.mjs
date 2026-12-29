// Build the steering model's package with the wheel's grips, its twill, the black quick release, the neutral steel and the two finished welds (parts.mjs):
//
//   node tools/steering-realism-20270118/build.mjs          write the package (never overwrites: an existing file must be identical)
//   node tools/steering-realism-20270118/build.mjs --check  write nothing; compare with the files in the tree
//
// Reads the published package (steering-assembly-20261223) and writes, in assets/studio-motion/steering-realism-20270118/, geometry.<sha16>.bin.gz (the
// published bytes, then the new streams) and manifest.<sha16>.json. Every published part keeps its shape, its place and its motion.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { gunzipSync, gzipSync } from 'node:zlib';
import { readBufferView } from '../../studio-motion-runtime.js';
import { MADE_FRAMES } from '../../project-model-tour-steering-20261221.js';
import { grips, plateOf, weave, welds, UNITS_PER_MM } from './parts.mjs';

const STUDIO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../assets/studio-motion'), FOLDER = 'steering-realism-20270118';
export const BASE = 'steering-assembly-20261223/manifest.c362f11984811a5b.json', BASE_SHA = 'c362f11984811a5b7d19aa815d2183df68d1989758658ccf95e7b76efa02123d';
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex'), must = (ok, message) => { if (!ok) throw new Error(message); };
// The steels' colours (linear): each as light as it was, without its blue. The quick release and the grips from the photograph (sRGB).
export const STEELS = Object.freeze({ 'Satin machined steel': [0.4600, 0.4600, 0.4600], 'Matte machined steel': [0.2640, 0.2640, 0.2640], 'Ground bearing steel': null, 'Bearing shield steel': null, 'Graphite nonmetal structural parts': null, 'Black oxide steel': null });
const linear = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
const neutral = (c) => { const y = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; return [y, y, y].map((v) => +v.toFixed(4)); };
export const NEW_SLOTS = Object.freeze({
  twill: { name: 'Carbon twill wheel plate', baseColor: [...linear('#17181a'), 1], metalness: 0, roughness: 0.42, finish: { twill: { tow: 2, cure: 0 } } },
  edge: { name: 'Carbon wheel plate, cut edge', baseColor: [...linear('#19191a'), 1], metalness: 0, roughness: 0.7 },
  black: { name: 'Black anodised quick release', baseColor: [...linear('#1b1b1c'), 1], metalness: 0.35, roughness: 0.46, surfaceDetail: { scale: 240, bumpStrength: 0.05, bumpDistance: 0.0002, roughnessVariation: 0.05 } },
  grip: { name: 'Dark moulded wheel grip', baseColor: [...linear('#2f2e2f'), 1], metalness: 0, roughness: 0.78, surfaceDetail: { scale: 95, bumpStrength: 0.55, bumpDistance: 0.0022, roughnessVariation: 0.12 } },
  weld: { name: 'Cooled weld and tinted steel', baseColor: [...STEELS['Matte machined steel'], 1], metalness: 0.8, roughness: 0.55, vertexColors: true },
});

const published = path.join(STUDIO, BASE);
export function build() {
  const baseBytes = fs.readFileSync(published); must(sha(baseBytes) === BASE_SHA, 'published manifest hash');
  const manifest = JSON.parse(baseBytes), definition = manifest.buffers.geometry, packedBase = fs.readFileSync(path.join(path.dirname(published), definition.url)); must(sha(packedBase) === definition.sha256, 'published geometry hash');
  const chunks = [gunzipSync(packedBase)], whole = new Uint8Array(chunks[0]).buffer; let offset = chunks[0].length; must(offset === definition.byteLength && offset % 4 === 0, 'published geometry length');
  // (the published streams' own encoding: tools/steering-assembly-20261223/build.mjs)
  const append = (integers, itemSize) => { const n = integers.length, bytes = Buffer.alloc(Math.ceil(2 * n / 4) * 4), byteOffset = offset; for (let i = 0; i < n; i++) { const v = (integers[i] - (i >= itemSize ? integers[i - itemSize] : 0)) & 0xffff; bytes[i] = v & 255; bytes[n + i] = v >> 8; } chunks.push(bytes); offset += bytes.length; return byteOffset; };
  const PACKED = { predictor: 'delta-component', byteOrder: 'planar' };
  const quantised = (values, itemSize = 3) => { const low = Array(itemSize).fill(Infinity), high = Array(itemSize).fill(-Infinity); values.forEach((v, i) => { must(Number.isFinite(v), 'a number'); low[i % itemSize] = Math.min(low[i % itemSize], v); high[i % itemSize] = Math.max(high[i % itemSize], v); });
    const step = low.map((v, k) => (high[k] - v) / 65535), integers = Uint16Array.from(values, (v, i) => (step[i % itemSize] ? Math.round((v - low[i % itemSize]) / step[i % itemSize]) : 0));
    return { byteOffset: append(integers, itemSize), count: values.length / itemSize, itemSize, componentType: 'uint16', decode: { offset: low, scale: step }, ...PACKED }; };
  const indices = (values) => ({ byteOffset: append(Uint16Array.from(values), 1), count: values.length, itemSize: 1, componentType: 'uint16', ...PACKED });
  const slot = (key) => manifest.materials.findIndex((m) => m.name === NEW_SLOTS[key].name), nodeOf = (name) => manifest.nodes.find((n) => n.name === name), view = (d) => Array.from(readBufferView(whole, d));

  // ---- slots ----
  const like = structuredClone(manifest.materials[3]);
  for (const material of manifest.materials) if (material.name in STEELS) material.baseColor = [...(STEELS[material.name] || neutral(material.baseColor)), 1];
  for (const spec of Object.values(NEW_SLOTS)) manifest.materials.push({ ...structuredClone(like), ...structuredClone(spec) });

  // ---- the plate's weave, on its two faces; its cut edge keeps the plain dark slot ----
  const wheel = nodeOf('mat_printed_part_10'), position = view(wheel.geometry.position), plate = plateOf({ position, index: view(wheel.geometry.index) }), dark = slot('edge');
  wheel.geometry.uv = quantised(weave(position), 2); wheel.geometry.index = indices([...plate.flat, ...plate.edge]);
  wheel.geometry.groups = [{ start: 0, count: plate.flat.length, materialIndex: 0 }, { start: plate.flat.length, count: plate.edge.length, materialIndex: 1 }]; wheel.materialIndices = [slot('twill'), dark];
  // ---- the quick release's body ----
  for (const name of ['mat_steel_part_0', 'mat_steel_part_1']) { const node = nodeOf(name); must(node.materialIndices.length === 1, name); node.materialIndices = [slot('black')]; }

  // ---- the new parts: each with the motion of the part it belongs to ----
  const { groups } = manifest.source.motionReport, made = grips(plate), added = [];
  const part = (name, host, key, mesh) => { const { group, tracks } = nodeOf(host); must(!nodeOf(name) && mesh.position.length / 3 < 65536, name);
    manifest.nodes.push({ name, group, geometry: { groups: [{ start: 0, count: mesh.index.length, materialIndex: 0 }], position: quantised(mesh.position), normal: quantised(mesh.normal), ...(mesh.color ? { color: quantised(mesh.color) } : {}), index: indices(mesh.index) },
      materialIndices: [typeof key === 'number' ? key : slot(key)], transform: { position: [0, 0, 0], quaternion: [0, 0, 0, 1], scale: [1, 1, 1] }, visible: true, tracks: structuredClone(tracks), initialTracks: {} }); groups[group].push(name); added.push({ name, triangles: mesh.index.length / 3 }); };
  part('wheel_grips', 'mat_printed_part_10', 'grip', made.grips);
  part('wheel_grip_screws', 'mat_printed_part_10', manifest.materials.findIndex((m) => m.name === 'Satin machined steel'), made.screws);
  part('middle_shaft_welds', 'mat_steel_part_12', 'weld', welds(MADE_FRAMES.middle));
  manifest.source.realism = { date: '2026-12-28', label: FOLDER, supersedes: `assets/studio-motion/${BASE}`, supersedesSha256: BASE_SHA, generator: 'tools/steering-realism-20270118/parts.mjs, build.mjs; what is measured and what is schematic: README.md there', unitsPerMm: UNITS_PER_MM, nodes: added,
    schematic: 'The grips\' outline follows the plate and the photographs, their height is estimated; the screws stand at the plate\'s own eight 3.1 mm holes, their heads\' kind is schematic; the welds\' tint is drawn, not measured. The quick release carries no label.',
    unchanged: 'Every published part\'s shape, place and motion, the camera and the bounds.' };
  const raw = Buffer.concat(chunks), packed = gzipSync(raw, { level: 9, memLevel: 9 }), hash = sha(packed), file = `geometry.${hash.slice(0, 16)}.bin.gz`;
  manifest.buffers.geometry = { url: `../${FOLDER}/${file}`, compression: 'gzip', byteLength: raw.length, compressedBytes: packed.length, sha256: hash };
  const text = Buffer.from(JSON.stringify(manifest) + '\n'), id = sha(text);
  return { manifest, files: { [file]: packed, [`manifest.${id.slice(0, 16)}.json`]: text }, entry: { manifest: `${FOLDER}/manifest.${id.slice(0, 16)}.json`, sha256: id }, added, grew: packed.length - packedBase.length };
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { files, entry, added, grew } = build(), check = process.argv.includes('--check'), folder = path.join(STUDIO, process.env.STEERING_OUT || FOLDER);
  for (const [name, bytes] of Object.entries(files)) { const file = path.join(folder, name);
    if (fs.existsSync(file)) must(fs.readFileSync(file).equals(bytes), `${name} exists and differs`); else { must(!check, `${name} is not in the tree`); fs.mkdirSync(folder, { recursive: true }); fs.writeFileSync(file, bytes, { flag: 'wx' }); } }
  console.log(JSON.stringify({ ...entry, added, grew }));
}
