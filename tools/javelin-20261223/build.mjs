// Build the Javelin's package (parts.mjs):
//
//   node tools/javelin-20261223/build.mjs          write the package (never overwrites: an existing file must be identical)
//   node tools/javelin-20261223/build.mjs --check  write nothing; compare with the files in the tree
//   node tools/javelin-20261223/build.mjs --out <folder>   a trial package somewhere else, for looking at
//   each with --shells <file> (or JAVELIN_SHELLS): the owner's printed parts as meshes (shells.py), which are not in the repository
//
// Writes assets/studio-motion/javelin-20261223/: geometry.<sha16>.bin.gz, motion.<sha16>.bin.gz (the opening motion),
// initial-motion.<sha16>.bin.gz and manifest.<sha16>.json. From the published package only the cover's camera and the box it is
// framed by are taken, so the closed aircraft stands on the page as it did.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { AXIS_Z, COVER_SCREWS, NUT, PACK, parts, PROPELLER, ROTOR, shellsFile, SLOTS, STAND, TUBE, UNITS_PER_MM } from './parts.mjs';
import { createJavelinRig, openingChannels, TRAVEL } from '../../project-model-tour-javelin-rig-20261223.js';

const STUDIO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../assets/studio-motion');
const FOLDER = 'javelin-20261223', BASE = 'javelin/manifest.abd6d43cbbda460e.json', BASE_SHA = 'abd6d43cbbda460eebaeb9b71f78841d4c9a5f3848e267d817e7b7a5e802b3f3';
const checkOnly = process.argv.includes('--check'), out = process.argv.includes('--out') ? path.resolve(process.argv[process.argv.indexOf('--out') + 1]) : path.join(STUDIO, FOLDER);
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');
const must = (ok, message) => { if (!ok) throw new Error(message); };
const baseBytes = fs.readFileSync(path.join(STUDIO, BASE)); must(sha(baseBytes) === BASE_SHA, 'published manifest hash');
must(shellsFile(), 'The printed parts\' meshes are not in the repository: --shells <file>, or JAVELIN_SHELLS.');
const published = JSON.parse(baseBytes), list = parts();

// ---- geometry: 16 bit whole numbers over each mesh's own box, each the difference from the one before, low bytes then high bytes ----
const chunks = []; let offset = 0;
function append(integers, itemSize) {
  const n = integers.length, bytes = Buffer.alloc(Math.ceil(2 * n / 4) * 4), byteOffset = offset;
  for (let i = 0; i < n; i++) { const v = (integers[i] - (i >= itemSize ? integers[i - itemSize] : 0)) & 0xffff; bytes[i] = v & 255; bytes[n + i] = v >> 8; }
  chunks.push(bytes); offset += bytes.length; return byteOffset;
}
const PACKED = { predictor: 'delta-component', byteOrder: 'planar' };
function quantised(values, scale, finest) { // steps of `finest` (in the written unit), or the box over 65,535 where that is coarser
  const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < values.length; i++) { const v = values[i] * scale; low[i % 3] = Math.min(low[i % 3], v); high[i % 3] = Math.max(high[i % 3], v); }
  const step = low.map((v, k) => Math.max(finest, (high[k] - v) / 65535));
  return { byteOffset: append(Uint16Array.from(values, (v, i) => Math.round((v * scale - low[i % 3]) / step[i % 3])), 3), count: values.length / 3, itemSize: 3, componentType: 'uint16', decode: { offset: low, scale: step }, ...PACKED };
}
const geometry = new Map();
const streams = (mesh) => {
  if (!geometry.has(mesh.key)) {
    const count = mesh.position.length / 3; must(count < 65536 && mesh.index.length % 3 === 0, `${mesh.key} is out of range`);
    geometry.set(mesh.key, { groups: [{ start: 0, count: mesh.index.length, materialIndex: 0 }], position: quantised(mesh.position, UNITS_PER_MM, 0.002 * UNITS_PER_MM), normal: quantised(mesh.normal, 1, 1 / 1024),
      index: { byteOffset: append(Uint16Array.from(mesh.index), 1), count: mesh.index.length, itemSize: 1, componentType: 'uint16', ...PACKED } });
  }
  return geometry.get(mesh.key);
};

// ---- slots and nodes ----
const linear = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
const materials = SLOTS.map(({ name, srgb, metalness, roughness, clearcoat = 0, glow = 0, finish }) => ({ name, baseColor: [...linear(srgb), 1], metalness, roughness, opacity: 1, doubleSide: false, colorSpace: 'linear', emissive: [1, 1, 1], emissiveIntensity: glow, transmission: 0, ior: 1.46, clearcoat, clearcoatRoughness: 0.24, ...(finish ? { finish } : {}), tracks: {}, initialTracks: {} }));
const slot = (name) => { const at = SLOTS.findIndex((item) => item.name === name); must(at >= 0, name); return at; };
const nodes = list.map(({ name, group, slot: material, mesh, at, turn, visible }) => { const half = turn * Math.PI / 360; return { name, group, geometry: streams(mesh), materialIndices: [slot(material)],
  transform: { position: [at[0] * UNITS_PER_MM, at[1] * UNITS_PER_MM, AXIS_Z + at[2] * UNITS_PER_MM], quaternion: [Math.sin(half), 0, 0, Math.cos(half)], scale: [1, 1, 1] }, visible, tracks: {}, initialTracks: {} }; });
must(new Set(nodes.map(({ name }) => name)).size === nodes.length, 'names');

// ---- motion: the opening, sampled; a node that stays still has no track ----
const SAMPLES = 121, rig = createJavelinRig(nodes), motionChunks = [], held = new Map(); let motionOffset = 0;
for (const node of nodes) {
  const values = Float32Array.from(Array.from({ length: SAMPLES }, (unused, i) => rig.pose(node.name, openingChannels(i / (SAMPLES - 1))).position).flat());
  if (values.every((v, i) => v === values[i % 3])) continue;
  const bytes = Buffer.from(values.buffer), key = sha(bytes);
  if (!held.has(key)) { held.set(key, motionOffset); motionChunks.push(bytes); motionOffset += bytes.length; }
  node.tracks.position = { byteOffset: held.get(key), count: SAMPLES, itemSize: 3, componentType: 'float32', valuesPerFrame: 3 };
}

const pack = (raw) => gzipSync(raw, { level: 9, memLevel: 9 }), files = [];
const buffer = (name, raw) => { const packed = pack(raw), hash = sha(packed), url = `${name}.${hash.slice(0, 16)}.bin.gz`; files.push([url, packed]); return { url, compression: 'gzip', byteLength: raw.length, compressedBytes: packed.length, sha256: hash }; };
const drawn = nodes.filter((node) => node.visible).reduce((sum, node) => sum + node.geometry.index.count / 3, 0);
const manifest = { schema: 'studio-motion-v1', project: 'javelin', coordinates: 'blender-z-up', quaternionOrder: 'xyzw', colorSpace: 'linear', sampleCount: SAMPLES, duration: 8,
  buffers: { geometry: buffer('geometry', Buffer.concat(chunks)), motion: buffer('motion', Buffer.concat(motionChunks)), initialMotion: buffer('initial-motion', Buffer.alloc(12)) },
  bounds: published.bounds, camera: published.camera,
  source: { look: { date: '2026-12-23', label: FOLDER, supersedes: `assets/studio-motion/${BASE}`, supersedesSha256: BASE_SHA,
    generator: 'tools/javelin-20261223: shells.py (the printed parts from the CAD), parts.mjs (every other part, colours), build.mjs (package); README.md there says what is from the CAD, measured, read from a photograph or schematic',
    unitsPerMm: UNITS_PER_MM, nodes: nodes.length, meshes: geometry.size, trianglesDrawnClosed: drawn, travelMm: TRAVEL,
    fromCad: 'Nose, cover, tail, wing quarters, battery base and retainer (the owner\'s printed parts); every place and outer size of the motors, boards, camera, pitot tube, antenna, transmitter and packs; screw holes and tube passages.',
    fromPhotographs: 'Colours and surface, the rows of dark marks in the prints, the propeller\'s outline, twist and hub (measured on two photographs; 5 in, read off the blade), nut with its cross hole, the motors\' dark face with its bright corners, copper coils, leads with sleeve and cable tie, white antenna head, the stand\'s scale and place, the strap and its ring.',
    schematic: 'What the boards carry, the packs\' wrap, winding turns, screw lengths, the jig\'s size, print line pitch and every finish value; the black shades behind the nose\'s vents and the dark strips in the joints are drawing aids.',
    millimetres: { rotor: ROTOR, propeller: PROPELLER, nut: NUT.length, tube: TUBE, pack: PACK.size, stand: STAND, coverScrews: COVER_SCREWS.length } } },
  materials, nodes };
const text = Buffer.from(JSON.stringify(manifest) + '\n'), manifestHash = sha(text); files.push([`manifest.${manifestHash.slice(0, 16)}.json`, text]);
for (const [name, bytes] of files) {
  const file = path.join(out, name);
  if (fs.existsSync(file)) must(fs.readFileSync(file).equals(bytes), `${name} exists and differs`);
  else { must(!checkOnly, `${name} is not in the tree`); fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, bytes, { flag: 'wx' }); }
}
console.log(JSON.stringify({ manifest: `${FOLDER}/manifest.${manifestHash.slice(0, 16)}.json`, sha256: manifestHash, manifestBytes: text.length, manifestGzip: pack(text).length, buffers: manifest.buffers, nodes: nodes.length, meshes: geometry.size, slots: SLOTS.length, trianglesDrawnClosed: drawn }, null, 1));
