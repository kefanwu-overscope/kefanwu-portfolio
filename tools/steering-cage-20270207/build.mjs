// The steering model's package with the lower bearing cage as it is on the car: printed, black, its fork over the square tube, two cross screws with nuts.
//
//   node tools/steering-cage-20270207/build.mjs          write the package (never overwrites: an existing file must be identical)
//   node tools/steering-cage-20270207/build.mjs --check  write nothing; compare with the files in the tree
//
// Reads the package before it (steering-realism-20270118) and cage-mesh.json (cage.py), and writes, in assets/studio-motion/steering-cage-20270207/,
// geometry.<sha16>.bin.gz (the bytes before, then the new streams) and manifest.<sha16>.json. Four nodes get another mesh, in the same place in the list and with
// the same names, and one of them another slot; everything else keeps its shape, its place, its finish and its motion.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { gunzipSync, gzipSync } from 'node:zlib';
import { BEARINGS, UNITS_PER_MM } from '../steering-assembly-20261223/parts.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url)), STUDIO = path.resolve(HERE, '../../assets/studio-motion');
export const FOLDER = 'steering-cage-20270207', BASE = 'steering-realism-20270118/manifest.f74fe26697f0b007.json', BASE_SHA = 'f74fe26697f0b007b4d0ea74ee514fc126244e3734f1fd90ba0d8daaa59b2297';
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex'), must = (ok, message) => { if (!ok) throw new Error(message); };
const linear = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
// The cage's frame: its bearing's centre, x across the car, z along the lower shaft toward the joint.
const { centre: ORIGIN, lip } = BEARINGS[2], Z = lip.map((v) => v / Math.hypot(...lip)), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const Y = (() => { const y = cross(Z, [1, 0, 0]), l = Math.hypot(...y); return y.map((v) => v / l); })(), X = cross(Y, Z), turn = ([x, y, z]) => X.map((v, i) => v * x + Y[i] * y + Z[i] * z);
const place = (p) => turn(p).map((v, i) => ORIGIN[i] + v * UNITS_PER_MM), along = (mm) => ORIGIN.reduce((s, v, i) => s + v * Z[i], 0) + mm * UNITS_PER_MM;
export const FRAME = Object.freeze({ origin: ORIGIN, x: X, y: Y, z: Z });
// Which node shows which mesh; the cage alone changes its slot.
export const PARTS = Object.freeze({ mat_steel_part_14: 'cage', mat_steel_part_19: 'tube', mat_steel_part_30: 'screw_1', mat_steel_part_35: 'screw_2' });
// Matt black carbon-fibre nylon: a soft dark grey-black, so that its edges read on the white page; its layers lie square to the shaft (half a millimetre a pair, drawn).
export const SLOT = Object.freeze({ name: 'Printed carbon-fibre nylon', baseColor: [...linear('#38383a'), 1], metalness: 0, roughness: 0.78,
  finish: { print: { axis: Z, from: along(-30), to: along(12), pitch: 0.5 * UNITS_PER_MM, width: 0.42, line: '#2b2b2d' }, specular: 0.7 },
  surfaceDetail: { scale: 150, bumpStrength: 0.35, bumpDistance: 0.0012, roughnessVariation: 0.1 } });

// (base, folder: the same step on another package, for the pictures ?story=classic keeps; onTheCar: with the square tube as long as the photograph shows it, for the homepage's film)
export function build({ base = BASE, baseSha = BASE_SHA, folder = FOLDER, onTheCar = false } = {}) {
  const published = path.join(STUDIO, base), baseBytes = fs.readFileSync(published); must(sha(baseBytes) === baseSha, 'published manifest hash');
  const manifest = JSON.parse(baseBytes), definition = manifest.buffers.geometry, packedBase = fs.readFileSync(path.join(path.dirname(published), definition.url)); must(sha(packedBase) === definition.sha256, 'published geometry hash');
  const chunks = [gunzipSync(packedBase)]; let offset = chunks[0].length; must(offset === definition.byteLength && offset % 4 === 0, 'published geometry length');
  // (the published streams' own encoding: tools/steering-assembly-20261223/build.mjs)
  const append = (integers, itemSize) => { const n = integers.length, bytes = Buffer.alloc(Math.ceil(2 * n / 4) * 4), byteOffset = offset; for (let i = 0; i < n; i++) { const v = (integers[i] - (i >= itemSize ? integers[i - itemSize] : 0)) & 0xffff; bytes[i] = v & 255; bytes[n + i] = v >> 8; } chunks.push(bytes); offset += bytes.length; return byteOffset; };
  const PACKED = { predictor: 'delta-component', byteOrder: 'planar' };
  const quantised = (values, itemSize = 3) => { const low = Array(itemSize).fill(Infinity), high = Array(itemSize).fill(-Infinity); values.forEach((v, i) => { must(Number.isFinite(v), 'a number'); low[i % itemSize] = Math.min(low[i % itemSize], v); high[i % itemSize] = Math.max(high[i % itemSize], v); });
    const step = low.map((v, k) => (high[k] - v) / 65535), integers = Uint16Array.from(values, (v, i) => (step[i % itemSize] ? Math.round((v - low[i % itemSize]) / step[i % itemSize]) : 0));
    return { byteOffset: append(integers, itemSize), count: values.length / itemSize, itemSize, componentType: 'uint16', decode: { offset: low, scale: step }, ...PACKED }; };
  const indices = (values) => ({ byteOffset: append(Uint16Array.from(values), 1), count: values.length, itemSize: 1, componentType: 'uint16', ...PACKED });

  const meshBytes = Buffer.from(fs.readFileSync(path.join(HERE, 'cage-mesh.json'), 'utf8').replaceAll('\r\n', '\n')), meshes = JSON.parse(meshBytes), changed = [], rows = (list, map) => { const out = []; for (let i = 0; i < list.length; i += 3) out.push(...map(list.slice(i, i + 3))); return out; };
  const slot = manifest.materials.push({ ...structuredClone(manifest.materials[3]), ...structuredClone(SLOT) }) - 1, { min, max } = manifest.bounds.initial;
  for (const [name, key] of Object.entries(PARTS)) {
    const node = manifest.nodes.find((n) => n.name === name), mesh = meshes[onTheCar && key === 'tube' ? 'tube_on_the_car' : key], position = rows(mesh.position, place); must(node && node.group === 'fixed_frame', name);
    if (!onTheCar) position.forEach((v, i) => must(v >= min[i % 3] && v <= max[i % 3], `${name} stands outside the published bounds`));
    node.geometry = { groups: [{ start: 0, count: mesh.index.length, materialIndex: 0 }], position: quantised(position), normal: quantised(rows(mesh.normal, turn)), index: indices(mesh.index) };
    if (key === 'cage') node.materialIndices = [slot];
    changed.push({ name, shows: key, triangles: mesh.index.length / 3 });
  }
  manifest.source.lowerCage = { date: '2027-01-02', label: FOLDER, supersedes: `assets/studio-motion/${base}`, supersedesSha256: baseSha, generator: 'tools/steering-cage-20270207/cage.py (cage-mesh.json), build.mjs; what is from the CAD and what is read off photographs: README.md there', meshSha256: sha(meshBytes), unitsPerMm: UNITS_PER_MM, nodes: changed,
    ownerSaid: ['The lower bearing cage is black; it is printed in PPA-CF (2027-01-02, in translation).'],
    fromPhotographs: 'The fork, the slope and both ends of the square tube, the two nuts and the screws\' threaded ends. The side that no photograph shows is plain.',
    unchanged: 'The ring, the bearing\'s seat and the three standoff holes are the CAD\'s, in their place on the shaft; every other part, the camera, the bounds and the motion are the package\'s before it.' };
  const raw = Buffer.concat(chunks), packed = gzipSync(raw, { level: 9, memLevel: 9 }), hash = sha(packed), file = `geometry.${hash.slice(0, 16)}.bin.gz`;
  manifest.buffers.geometry = { url: `../${folder}/${file}`, compression: 'gzip', byteLength: raw.length, compressedBytes: packed.length, sha256: hash };
  const text = Buffer.from(JSON.stringify(manifest) + '\n'), id = sha(text);
  return { manifest, files: { [file]: packed, [`manifest.${id.slice(0, 16)}.json`]: text }, entry: { manifest: `${folder}/manifest.${id.slice(0, 16)}.json`, sha256: id }, changed, grew: packed.length - packedBase.length };
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { files, entry, changed, grew } = build(), check = process.argv.includes('--check'), folder = path.join(STUDIO, FOLDER);
  for (const [name, bytes] of Object.entries(files)) { const file = path.join(folder, name);
    if (fs.existsSync(file)) must(fs.readFileSync(file).equals(bytes), `${name} exists and differs`); else { must(!check, `${name} is not in the tree`); fs.mkdirSync(folder, { recursive: true }); fs.writeFileSync(file, bytes, { flag: 'wx' }); } }
  console.log(JSON.stringify({ ...entry, changed, grew }));
}
