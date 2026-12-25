// Build the AURA module's package (parts.mjs, sets.mjs):
//
//   node tools/aura-20261223/build.mjs                  write the package (never overwrites: an existing file must be identical)
//   node tools/aura-20261223/build.mjs --check          write nothing; compare with the files in the tree
//   node tools/aura-20261223/build.mjs --out <folder>   a trial package somewhere else, for looking at
//   node tools/aura-20261223/build.mjs --table          print README.md's table: every part and where its shape comes from
//
// One geometry file, one motion file and two manifests in assets/studio-motion/aura-20261223/:
//   manifest.<sha16>.json       the module as it stands (its camera is the cover's)
//   sets-manifest.<sha16>.json  the same nodes first, then the hidden sets a tour needs (second module, old steering layout, flat, bare and printed plates, deck)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { deckParts, fadeAt, GROUPS, oldSteering, OPENING, openingAt, ORIGIN, PROVENANCE, SECOND_MODULE_MM, SLOTS, UNITS_PER_MM } from './parts.mjs';
import { restNodes, setNodes, whole, withDeck } from './sets.mjs';

export const FOLDER = 'aura-20261223';
const STUDIO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../assets/studio-motion');
const BASE = 'aura/manifest.04a5825a491acd77.json', BASE_SHA = '04a5825a491acd77d00ae0caa78caf677b381ec310eab9881eada95d78203f3d';
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');
const must = (ok, message) => { if (!ok) throw new Error(message); };
const linear = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));

// ---- streams: 16 bit integers, each the difference from the one before (per component), low bytes first, then the high bytes ----
function writer() {
  const chunks = []; let offset = 0;
  const put = (bytes) => { const at = offset, pad = Buffer.alloc(Math.ceil(bytes.length / 4) * 4); bytes.copy(pad); chunks.push(pad); offset += pad.length; return at; };
  const planar = (integers, itemSize) => { const n = integers.length, bytes = Buffer.alloc(2 * n); for (let i = 0; i < n; i++) { const v = (integers[i] - (i >= itemSize ? integers[i - itemSize] : 0)) & 0xffff; bytes[i] = v & 255; bytes[n + i] = v >> 8; } return put(bytes); };
  const PACKED = { predictor: 'delta-component', byteOrder: 'planar' };
  // `step`: the grid the values are rounded to; it is widened where a part is too long for 65,535 of them
  const vectors = (values, step) => {
    const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
    values.forEach((v, i) => { low[i % 3] = Math.min(low[i % 3], v); high[i % 3] = Math.max(high[i % 3], v); });
    const scale = low.map((v, k) => Math.max(step, (high[k] - v) / 65535)), integers = Uint16Array.from(values, (v, i) => Math.round((v - low[i % 3]) / scale[i % 3]));
    return { byteOffset: planar(integers, 3), count: values.length / 3, itemSize: 3, componentType: 'uint16', decode: { offset: low, scale }, ...PACKED };
  };
  const indices = (values) => ({ byteOffset: planar(Uint16Array.from(values), 1), count: values.length, itemSize: 1, componentType: 'uint16', ...PACKED });
  return { put, vectors, indices, get bytes() { return Buffer.concat(chunks); }, get length() { return offset; } };
}

// ---- from millimetres in the module's frame to the package: mirrored, scaled, moved ----
export const placed = ([u, v, w]) => [ORIGIN[0] - u * UNITS_PER_MM, ORIGIN[1] + v * UNITS_PER_MM, ORIGIN[2] + w * UNITS_PER_MM];
export function mirrored(mesh) {
  const position = [], normal = [], index = [];
  for (let i = 0; i < mesh.position.length; i += 3) { position.push(...placed(mesh.position.slice(i, i + 3))); normal.push(-mesh.normal[i], mesh.normal[i + 1], mesh.normal[i + 2]); }
  for (let i = 0; i < mesh.index.length; i += 3) index.push(mesh.index[i], mesh.index[i + 2], mesh.index[i + 1]);
  return { position, normal, index, ...(mesh.color ? { color: mesh.color } : {}) };
}

// ---- the cover's camera ----
// From behind the motor's side and a little above, so that both drives are seen: the wheel with its housing in front, the drive chain to the motor's sprocket, and
// over them the steering chain from the stepper's sprocket past the two idlers to the 80. Level, the module's outline in the middle, as large as the inspector's own rule
// (studio-inspector-camera.js: the corners of the bounds, and 6 per cent) lets it be.
export const COVER = { azimuth: -140, elevation: 20, away: 12 };
export function coverCamera(points, { min, max }, base) {
  const D = Math.PI / 180, [ca, sa, ce, se] = [Math.cos(COVER.azimuth * D), Math.sin(COVER.azimuth * D), Math.cos(COVER.elevation * D), Math.sin(COVER.elevation * D)], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const to = [ce * ca, ce * sa, se], right = [-sa, ca, 0], up = [-se * ca, -se * sa, ce], middle = (axis) => { let low = 9e9, high = -9e9; for (const p of points) { const v = dot(p, axis); low = Math.min(low, v); high = Math.max(high, v); } return (low + high) / 2; };
  const at = [right, up, to].map(middle), target = [0, 1, 2].map((k) => at[0] * right[k] + at[1] * up[k] + at[2] * to[k]); let h = 0, v = 0;
  for (let k = 0; k < 8; k++) { const d = [k & 1 ? max[0] : min[0], k & 2 ? max[1] : min[1], k & 4 ? max[2] : min[2]].map((x, i) => x - target[i]); h = Math.max(h, Math.abs(dot(d, right))); v = Math.max(v, Math.abs(dot(d, up))); }
  return { ...base, position: target.map((x, k) => x + COVER.away * to[k]), target, up, orthoScale: Math.max(h, v * base.aspect) * 2 * 1.06 };
}

export function assemble() {
  const geometry = writer(), motion = writer(), seen = new Map(), baseBytes = fs.readFileSync(path.join(STUDIO, BASE)), base = JSON.parse(baseBytes);
  must(sha(baseBytes) === BASE_SHA, 'published manifest hash');
  // `loose`: a chain link in its own frame (kit.mjs places it): only scaled
  const own = (mesh, loose) => (loose ? { ...mesh, position: mesh.position.map((v) => v * UNITS_PER_MM) } : mirrored(mesh));
  const stream = (mesh, loose) => {
    if (!seen.has(mesh)) {
      const m = own(mesh, loose); must(m.position.length / 3 < 65536 && m.position.every(Number.isFinite) && m.normal.every(Number.isFinite), 'a mesh is out of range');
      seen.set(mesh, Object.defineProperty({ groups: [{ start: 0, count: m.index.length, materialIndex: 0 }], position: geometry.vectors(m.position, 0.004 * UNITS_PER_MM), normal: geometry.vectors(m.normal, 1 / 1000), ...(m.color ? { color: geometry.vectors(m.color, 1 / 255) } : {}), index: geometry.indices(m.index) }, 'high', { enumerable: false, value: [0, 1, 2].map((k) => m.position.reduce((h, v, i) => (i % 3 === k ? Math.max(h, v) : h), -9e9)) }));
    }
    return seen.get(mesh);
  };
  // ---- motion ----
  const samples = Array.from({ length: OPENING.samples }, (_, i) => i / (OPENING.samples - 1)), floats = (values) => motion.put(Buffer.from(Float32Array.from(values).buffer)), tracks = {};
  for (const group of new Set(OPENING.moves.map(([name]) => name))) {
    const values = samples.flatMap((t) => { const [u, v, w] = openingAt(group, t); return [-u * UNITS_PER_MM, v * UNITS_PER_MM, w * UNITS_PER_MM].map((q) => q || 0); });
    tracks[group] = { position: { byteOffset: floats(values), count: samples.length, itemSize: 3, componentType: 'float32', valuesPerFrame: 3 } };
  }
  const fade = { opacity: { byteOffset: floats(samples.map(fadeAt)), count: samples.length, itemSize: 1, componentType: 'float32', valuesPerFrame: 1 } };
  // ---- slots ----
  const materials = SLOTS.map(({ name, srgb, metalness, roughness, finish, vertexColors, clearcoat = 0, clearcoatRoughness = 0.24, opacity = 1, fill = 0 }) => ({
    name, baseColor: [...linear(srgb), opacity], metalness, roughness, opacity, doubleSide: false, colorSpace: 'linear', emissive: [1, 1, 1], emissiveIntensity: fill, transmission: 0, ior: 1.46,
    clearcoat, clearcoatRoughness, ...(vertexColors ? { vertexColors } : {}), ...(finish ? { finish } : {}), tracks: OPENING.fade.slots.includes(name) ? fade : {}, initialTracks: {} }));
  const slot = (name) => { const at = materials.findIndex((item) => item.name === name); must(at >= 0, `no slot ${name}`); return at; };
  const still = { position: [0, 0, 0], quaternion: [0, 0, 0, 1], scale: [1, 1, 1] };
  const node = ({ name, group, slot: material, mesh, transform = still, hidden = false, loose = false }) => ({ name, group, geometry: stream(mesh, loose), materialIndices: [slot(material)], transform, visible: !hidden, ...(hidden ? { framed: false } : {}), tracks: hidden ? {} : tracks[group] || {}, initialTracks: {} });
  const rest = restNodes(), main = rest.map(node);
  const box = (nodes, at) => { const low = [9e9, 9e9, 9e9], high = [-9e9, -9e9, -9e9]; for (const { geometry: g, group } of nodes) { const { offset } = g.position.decode, [u, v, w] = at ? openingAt(group, at) : [0, 0, 0], by = [-u, v, w]; for (let k = 0; k < 3; k++) { low[k] = Math.min(low[k], offset[k] + by[k] * UNITS_PER_MM); high[k] = Math.max(high[k], g.high[k] + by[k] * UNITS_PER_MM); } } return { min: low, max: high }; };
  const whole = ({ min, max }) => ({ min, max, center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v) });
  const initial = whole(box(main)), swept = samples.map((t) => box(main, t)).reduce((a, b) => ({ min: a.min.map((v, k) => Math.min(v, b.min[k])), max: a.max.map((v, k) => Math.max(v, b.max[k])) }));
  const points = rest.flatMap(({ mesh }) => Array.from({ length: Math.ceil(mesh.position.length / 9) }, (_, i) => placed(mesh.position.slice(9 * i, 9 * i + 3)))), camera = coverCamera(points, initial, base.camera);
  const shared = (extra) => ({
    schema: 'studio-motion-v1', project: 'aura', coordinates: 'blender-z-up', quaternionOrder: 'xyzw', colorSpace: 'linear', sampleCount: OPENING.samples, duration: OPENING.seconds,
    buffers: {}, materials, nodes: [], bounds: { initial, motion: initial, opening: whole(swept) }, camera,
    source: { date: '2026-12-23', label: FOLDER, supersedes: `assets/studio-motion/${BASE}`, supersedesSha256: BASE_SHA, generator: 'tools/aura-20261223/ (parts.mjs, chains.mjs, sets.mjs, build.mjs); its README.md says part by part what is from the CAD, what was read from photographs and what is schematic',
      unitsPerMm: UNITS_PER_MM, originUnits: ORIGIN, secondModuleMm: SECOND_MODULE_MM, frame: 'package x = -u, y = v, z = w of the module frame (u outboard, v to the robot\'s front, w up, millimetres), then scaled and moved', groups: GROUPS, provenance: PROVENANCE, ...extra },
  });
  const manifest = shared({}); manifest.nodes = main;
  const sets = shared({ sets: 'Nodes with "visible": false are the sets a tour brings in. They are marked "framed": false: whoever frames the module leaves them out of its bounds.' }); sets.nodes = [...main, ...setNodes(rest).map((item) => node({ ...item, hidden: true }))];
  must(new Set(sets.nodes.map((n) => n.name)).size === sets.nodes.length, 'two nodes share a name');
  return { manifest, sets, geometry: geometry.bytes, motion: motion.bytes };
}

// ---- README.md's table ----
export function table() {
  const old = oldSteering().parts, rows = [...restNodes(), ...whole().filter(withDeck), ...old.filter((part) => part.group !== 'steering_chain').map((part) => ({ ...part, name: `Old layout: ${part.name}` })), ...deckParts().map((part) => ({ ...part, group: 'deck' }))], columns = Object.keys(PROVENANCE);
  return [`| Part | Group | ${Object.values(PROVENANCE).join(' | ')} |`, `|---|---|${columns.map(() => '---|').join('')}`, ...rows.map(({ name, group, from }) => `| ${name} | \`${group}\` | ${columns.map((c) => from[c] || '').join(' | ')} |`)].join('\n');
}

export function pack({ manifest, sets, geometry, motion }) {
  const files = [], file = (kind, raw) => { const packed = gzipSync(raw, { level: 9, memLevel: 9 }), hash = sha(packed), url = `${kind}.${hash.slice(0, 16)}.bin.gz`; files.push([url, packed]); return { url, compression: 'gzip', byteLength: raw.length, compressedBytes: packed.length, sha256: hash }; };
  const buffers = { geometry: file('geometry', geometry), motion: file('motion', motion), initialMotion: file('initial-motion', Buffer.alloc(12)) }, names = {};
  for (const [key, item] of [['manifest', manifest], ['sets-manifest', sets]]) { item.buffers = buffers; const text = Buffer.from(JSON.stringify(item) + '\n'), hash = sha(text), name = `${key}.${hash.slice(0, 16)}.json`; files.push([name, text]); names[key] = { file: `${FOLDER}/${name}`, sha256: hash, bytes: text.length, nodes: item.nodes.length }; }
  return { files, names, buffers };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href && process.argv.includes('--table')) console.log(table());
else if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const checkOnly = process.argv.includes('--check'), out = process.argv.includes('--out') ? path.resolve(process.argv[process.argv.indexOf('--out') + 1]) : path.join(STUDIO, FOLDER);
  const { files, names, buffers } = pack(assemble());
  for (const [name, bytes] of files) {
    const target = path.join(out, name);
    if (fs.existsSync(target)) must(fs.readFileSync(target).equals(bytes), `${name} exists and differs`);
    else { must(!checkOnly, `${name} is not in the tree`); fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(target, bytes, { flag: 'wx' }); }
  }
  console.log(JSON.stringify({ ...names, geometry: [buffers.geometry.byteLength, buffers.geometry.compressedBytes], motion: buffers.motion.compressedBytes }, null, 1));
}
