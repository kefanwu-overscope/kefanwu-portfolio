// Build the scanner's package with its new look (parts.mjs), and the separate pieces for later scenes (props.mjs):
//
//   node tools/scanner-20261223/build.mjs          write the packages (never overwrites: an existing file must be identical)
//   node tools/scanner-20261223/build.mjs --check  write nothing; compare with the files in the tree
//   node tools/scanner-20261223/build.mjs --out <folder>   a trial package somewhere else (same names, for looking at)
//
// Everything is made from the published package's own CAD meshes and from code; nothing else is read. It writes, in
// assets/studio-motion/scanner-20261223/: geometry, motion and initial-motion under hashed names, and manifest.<sha16>.json; and the
// same for the pieces under props-*.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { BENDING, CARD, LEAD_MM, TRAVEL, cardPose, deform, placeOf, toModel, REST, UNITS_PER_MM } from '../../studio-scanner-motion-20261223.js';
import { BASE, manifest as published, manifestSha, STUDIO, PUBLISHED_PARTS, turnToModel } from './cad.mjs';
import { beltMesh, GROUPS, parts, skinMesh } from './parts.mjs';
import { crease } from './mesh.mjs';
import { PLACES, PROP_GROUPS, props } from './props.mjs';
import { materialOf, SLOTS } from './slots.mjs';

export const FOLDER = 'scanner-20261223';
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');
const must = (ok, message) => { if (!ok) throw new Error(message); };

// A growing buffer of streams. Integers are stored as the published packages store them: each the difference from the one before (per
// component), low bytes first and then the high bytes, with an affine range per component.
function store() {
  const chunks = [], made = new Map(); let offset = 0;
  const push = (bytes) => { const key = sha(bytes); if (made.has(key)) return made.get(key); const at = offset, size = Math.ceil(bytes.length / 4) * 4; chunks.push(Buffer.concat([bytes, Buffer.alloc(size - bytes.length)])); offset += size; made.set(key, at); return at; };
  const integers = (values, itemSize) => { const n = values.length, bytes = Buffer.alloc(2 * n); for (let i = 0; i < n; i++) { const v = (values[i] - (i >= itemSize ? values[i - itemSize] : 0)) & 0xffff; bytes[i] = v & 255; bytes[n + i] = v >> 8; } return push(bytes); };
  const PACKED = { predictor: 'delta-component', byteOrder: 'planar' };
  return {
    // `grid`: the smallest step worth keeping (0: the finest that 16 bits give)
    vectors(values, grid = 0) {
      const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < values.length; i++) { low[i % 3] = Math.min(low[i % 3], values[i]); high[i % 3] = Math.max(high[i % 3], values[i]); }
      const step = low.map((v, k) => Math.max(grid, (high[k] - v) / 65535)), out = Uint16Array.from(values, (v, i) => (step[i % 3] ? Math.round((v - low[i % 3]) / step[i % 3]) : 0));
      return { byteOffset: integers(out, 3), count: values.length / 3, itemSize: 3, componentType: 'uint16', decode: { offset: low, scale: step }, ...PACKED };
    },
    indices(values) { return { byteOffset: integers(Uint16Array.from(values), 1), count: values.length, itemSize: 1, componentType: 'uint16', ...PACKED }; },
    floats(values, itemSize) { return { byteOffset: push(Buffer.from(Float32Array.from(values).buffer)), count: values.length / itemSize, itemSize, componentType: 'float32' }; },
    bytes(values) { return { byteOffset: push(Buffer.from(Uint8Array.from(values))), count: values.length, itemSize: 1, componentType: 'uint8' }; },
    whole: () => Buffer.concat(chunks),
  };
}
// The turn that takes a part's own axes to the model's.
function quaternionOf(axes) {
  const [X, Y, Z] = axes.map(turnToModel), m = [[X[0], Y[0], Z[0]], [X[1], Y[1], Z[1]], [X[2], Y[2], Z[2]]], t = m[0][0] + m[1][1] + m[2][2];
  let q;
  if (t > 0) { const s = 2 * Math.sqrt(t + 1); q = [(m[2][1] - m[1][2]) / s, (m[0][2] - m[2][0]) / s, (m[1][0] - m[0][1]) / s, s / 4]; }
  else { const i = m[0][0] > m[1][1] && m[0][0] > m[2][2] ? 0 : m[1][1] > m[2][2] ? 1 : 2, j = (i + 1) % 3, k = (i + 2) % 3, s = 2 * Math.sqrt(1 + m[i][i] - m[j][j] - m[k][k]); q = []; q[i] = s / 4; q[j] = (m[j][i] + m[i][j]) / s; q[k] = (m[k][i] + m[i][k]) / s; q[3] = (m[k][j] - m[j][k]) / s; }
  const l = Math.hypot(...q); return q.map((v) => v / l);
}
const WORLD = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], still = ({ at, axes }) => at.every((v) => v === 0) && axes.every((a, i) => a.every((v, k) => v === WORLD[i][k]));
const rotate = ([x, y, z, w], [a, b, c]) => { const u = 2 * (y * c - z * b), v = 2 * (z * a - x * c), t = 2 * (x * b - y * a); return [a + w * u + y * t - z * v, b + w * v + z * u - x * t, c + w * t + x * v - y * u]; };

// A list of parts as nodes and streams.
export function pack(list, { moving = true } = {}) {
  const geometry = store(), motion = store(), slots = [...new Set(list.map((p) => p.slot))], nodes = [], shapes = new Map(), last = CARD.samples - 1, unique = last / 2 + 1, frames = Array.from({ length: unique }, (unused, k) => cardPose(k / last));
  const frameMap = moving ? motion.bytes(Array.from({ length: CARD.samples }, (unused, k) => Math.min(k, last - k))) : null;
  const initial = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] }, whole = structuredClone(initial), grow = (box, p) => { for (let k = 0; k < 3; k++) { box.min[k] = Math.min(box.min[k], p[k]); box.max[k] = Math.max(box.max[k], p[k]); } };
  for (const part of list) {
    must(SLOTS[part.slot], part.slot); must(!part.bends || BENDING.includes(part.name), part.name);
    let shape = part.like ? shapes.get(part.like) : null, tracks = {};
    if (part.bends) {
      // a part that bends: its points stand for many corners each (elementMap), and its path is baked for the published movement
      const mesh = part.name === 'belt' ? beltMesh() : skinMesh(part.name), at = deform(part.name, REST), smooth = part.name !== 'belt', paths = moving && !/_servo_/.test(part.name);
      let corners, normal, index, coords = null;
      if (smooth) { corners = Array.from({ length: at.length / 3 }, (unused, i) => i); index = mesh.index; coords = mesh.coords; const flat = crease({ position: at.map((v) => v), index }, 180, 1e-7); normal = new Array(at.length).fill(0); const key = (p, i) => `${p[i].toFixed(6)},${p[i + 1].toFixed(6)},${p[i + 2].toFixed(6)}`, by = new Map(); for (let i = 0; i < flat.position.length; i += 3) by.set(key(flat.position, i), flat.normal.slice(i, i + 3)); for (let i = 0; i < at.length; i += 3) (by.get(key(at, i)) || [0, 0, 1]).forEach((v, k) => { normal[i + k] = v; }); }
      else { corners = []; normal = []; index = []; for (let i = 0; i < mesh.index.length; i += 3) { const t = mesh.index.slice(i, i + 3), P = t.map((v) => at.slice(3 * v, 3 * v + 3)), a = P[1].map((v, k) => v - P[0][k]), b = P[2].map((v, k) => v - P[0][k]), n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(...n) || 1; for (const v of t) { index.push(corners.length); corners.push(v); normal.push(...n.map((x) => x / l)); } } ({ corners, normal, index } = weld(corners, normal, index)); }
      const position = corners.flatMap((v) => at.slice(3 * v, 3 * v + 3)); must(corners.length < 65536, part.name);
      shape = { geometry: { groups: [{ start: 0, count: index.length, materialIndex: 0 }], position: geometry.vectors(position), normal: geometry.vectors(normal), index: geometry.indices(index), ...(coords ? { objectCoordinates: geometry.vectors(coords.map((v) => v * UNITS_PER_MM)) } : {}) }, position };
      const baked = paths ? frames.flatMap((pose) => deform(part.name, pose)) : frames.flatMap(() => at), stream = paths && motion.vectors(baked, 0.02 * UNITS_PER_MM);
      if (paths) tracks.deformationPosition = { ...stream, valuesPerFrame: at.length, frameMap, ...(smooth ? {} : { elementMap: motion.indices(corners) }) };
      if (part.rides !== 'fixed') tracks.position = { ...motion.floats(frames.flatMap((pose) => placeOf(part.rides, pose).position), 3), valuesPerFrame: 3, frameMap };
      for (let i = 0; i < at.length; i += 3) grow(initial, at.slice(i, i + 3));
      for (let i = 0; i < baked.length; i += 3) grow(whole, baked.slice(i, i + 3).map((v, k) => v + (part.rides === 'fixed' ? 0 : placeOf(part.rides, frames[Math.floor(i / at.length)]).position[k])));
      nodes.push({ name: part.name, group: part.group, geometry: shape.geometry, materialIndices: [slots.indexOf(part.slot)], transform: { position: [0, 0, 0], quaternion: [0, 0, 0, 1], scale: [1, 1, 1] }, visible: true, tracks, initialTracks: {} });
      continue;
    }
    const plain = still(part), position = plain ? [0, 0, 0] : toModel(part.at), quaternion = plain ? [0, 0, 0, 1] : quaternionOf(part.axes);
    if (!shape) {
      const { mesh } = part, points = []; must(mesh.position.length / 3 < 65536 && mesh.position.every(Number.isFinite) && mesh.normal.every(Number.isFinite), `${part.name} is out of range`);
      for (let i = 0; i < mesh.position.length; i += 3) { const p = mesh.position.slice(i, i + 3); points.push(...(plain ? toModel(p) : p.map((v) => v * UNITS_PER_MM))); }
      const normals = plain ? mesh.normal.flatMap((v, i, all) => (i % 3 ? [] : turnToModel(all.slice(i, i + 3)))) : mesh.normal;
      shape = { position: points, geometry: { groups: [{ start: 0, count: mesh.index.length, materialIndex: 0 }], position: geometry.vectors(points), normal: geometry.vectors(normals, 1 / 4096), index: geometry.indices(mesh.index), ...(mesh.color ? { color: geometry.vectors(mesh.color, 1 / 512) } : {}), ...(part.coords ? { objectCoordinates: geometry.vectors(mesh.position.flatMap((v, i, all) => (i % 3 ? [] : part.coords(all.slice(i, i + 3)).map((x) => x * UNITS_PER_MM)))) } : {}) } };
      shapes.set(part.name, shape);
    }
    must(!part.like || !plain, `${part.name} stands where ${part.like} is`);
    const at = moving ? frames.map((pose) => placeOf(part.rides, pose, position, quaternion)) : [];
    if (at.some(({ position: p }) => p.some((v, k) => Math.abs(v - position[k]) > 1e-7))) tracks.position = { ...motion.floats(at.flatMap((v) => v.position), 3), valuesPerFrame: 3, frameMap };
    if (at.some(({ quaternion: q }) => Math.abs(q.reduce((s, v, k) => s + v * quaternion[k], 0)) < 1 - 1e-9)) tracks.quaternion = { ...motion.floats(at.flatMap((v) => v.quaternion), 4), valuesPerFrame: 4, frameMap };
    for (let i = 0; i < shape.position.length; i += 3) { const p = shape.position.slice(i, i + 3), q = rotate(quaternion, p).map((v, k) => v + position[k]); grow(initial, q); grow(whole, q); if (tracks.position) for (const v of [at[30], at[60]]) grow(whole, rotate(v.quaternion, p).map((x, k) => x + v.position[k])); }
    nodes.push({ name: part.name, group: part.group, geometry: shape.geometry, materialIndices: [slots.indexOf(part.slot)], transform: { position, quaternion, scale: [1, 1, 1] }, visible: true, tracks, initialTracks: {} });
  }
  const bounds = ({ min, max }) => ({ min, max, center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v) });
  return { nodes, materials: slots.map((slot) => materialOf(SLOTS[slot])), geometry: geometry.whole(), motion: motion.whole(), bounds: { initial: bounds(initial), motion: bounds(whole) } };
}
// Corners with the same point and the same direction are one corner.
function weld(corners, normal, index) {
  const seen = new Map(), out = { corners: [], normal: [], index: [] };
  for (const i of index) { const n = normal.slice(3 * i, 3 * i + 3), key = `${corners[i]}|${n.map((v) => v.toFixed(3)).join()}`; if (!seen.has(key)) { seen.set(key, out.corners.length); out.corners.push(corners[i]); out.normal.push(...n); } out.index.push(seen.get(key)); }
  return out;
}

// The files of one package: its streams under hashed names and its manifest.
function filesOf(made, prefix, source, extra) {
  const files = [], put = (kind, bytes) => { const packed = gzipSync(bytes, { level: 9, memLevel: 9 }), hash = sha(packed), url = `${prefix}${kind}.${hash.slice(0, 16)}.bin.gz`; files.push([url, packed]); return { url, compression: 'gzip', byteLength: bytes.length, compressedBytes: packed.length, sha256: hash }; };
  const { schema, project, coordinates, quaternionOrder, colorSpace } = published, none = Buffer.alloc(12);
  const manifest = {
    schema, project, coordinates, quaternionOrder, colorSpace, sampleCount: CARD.samples, duration: CARD.seconds,
    buffers: { geometry: put('geometry', made.geometry), motion: put('motion', made.motion.length ? made.motion : none), initialMotion: put('initial-motion', none) },
    materials: made.materials, nodes: made.nodes, bounds: made.bounds, ...extra, source: { look: source },
    encoding: { integerStorage: 'component-delta-and-little-endian-byte-planes', quantization: 'uint16-per-component-affine', initialPose: 'the nodes\' own transforms and positions' },
  };
  const text = Buffer.from(JSON.stringify(manifest) + '\n'), name = `${prefix}manifest.${sha(text).slice(0, 16)}.json`; files.push([name, text]);
  return { files, manifest, name, sha256: sha(text) };
}
const GENERATOR = 'tools/scanner-20261223/ (parts.mjs, kit.mjs, foil.mjs, props.mjs: shapes; slots.mjs: materials; build.mjs: package); README.md there says what is from the CAD, what is read from photographs and what is schematic';
const namesBy = (list, of) => Object.fromEntries([...new Set(list.map(of))].map((key) => [key, list.filter((p) => of(p) === key).map((p) => p.name)]));

// The scanner.
export function scanner() {
  const list = parts(), look = {
    date: '2026-12-23', label: FOLDER, supersedes: `assets/studio-motion/${BASE}`, supersedesSha256: manifestSha, generator: GENERATOR,
    motion: 'studio-scanner-motion-20261223.js: every part\'s place (placeOf) for a pose { lift, across, tilt, pan, press } in millimetres and radians, and the points of the parts that bend (deform)', unitsPerMm: UNITS_PER_MM, bends: BENDING,
    groups: GROUPS, rides: namesBy(list, (p) => p.rides), knownFrom: namesBy(list, (p) => p.from), publishedParts: PUBLISHED_PARTS,
    cardMovement: { liftMm: +CARD.lift.toFixed(2), acrossMm: +CARD.across.toFixed(2), seconds: CARD.seconds }, travelMm: TRAVEL, screwLeadMm: { value: LEAD_MM, known: false },
  };
  return { list, ...filesOf(pack(list), '', look, { camera: published.camera, limitations: ['Screw and pulley turns follow an assumed 8 mm lead and the belt\'s pitch line; how the two sleeves hang is schematic.', 'The card movement is a demonstration stroke within the modelled travel, not a programmed scan.'] }) };
}
// The separate pieces for later scenes. The camera looks from the published side, at all of them.
export function pieces() {
  const list = props(), made = pack(list, { moving: false }), { center, size } = made.bounds.initial, from = published.camera, shift = center.map((v, k) => v - from.target[k]);
  const camera = { ...from, position: from.position.map((v, k) => v + shift[k]), target: center, frameWidth: 1.1 * size[0] };
  return { list, ...filesOf(made, 'props-', { date: '2026-12-23', label: `${FOLDER}/props`, generator: GENERATOR, unitsPerMm: UNITS_PER_MM, groups: PROP_GROUPS, places: Object.fromEntries(Object.entries(PLACES).map(([name, at]) => [name, toModel(at)])), knownFrom: namesBy(list, (p) => p.from) }, { camera, limitations: ['The groups stand side by side only to be looked at; each is about its own origin (source.look.places).'] }) };
}
// Everything this folder writes.
export const packages = () => ({ scanner: scanner(), props: pieces() });

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const checkOnly = process.argv.includes('--check'), out = process.argv.includes('--out') ? path.resolve(process.argv[process.argv.indexOf('--out') + 1]) : path.join(STUDIO, FOLDER);
  for (const { files, manifest, name, sha256 } of Object.values(packages())) {
    for (const [file, bytes] of files) {
      const to = path.join(out, file);
      if (fs.existsSync(to)) must(fs.readFileSync(to).equals(bytes), `${file} exists and differs`);
      else { must(!checkOnly, `${file} is not in the tree`); fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(to, bytes, { flag: 'wx' }); }
    }
    const unique = new Map(manifest.nodes.map((n) => [JSON.stringify(n.geometry), n.geometry.index.count / 3]));
    console.log(JSON.stringify({ manifest: `${FOLDER}/${name}`, sha256, bytes: Object.fromEntries(files.map(([f, b]) => [f, b.length])), total: files.reduce((s, [, b]) => s + b.length, 0), nodes: manifest.nodes.length, slots: manifest.materials.length,
      triangles: { stored: [...unique.values()].reduce((a, b) => a + b, 0), drawn: manifest.nodes.reduce((s, n) => s + n.geometry.index.count / 3, 0) }, bounds: manifest.bounds }, null, 1));
  }
}
