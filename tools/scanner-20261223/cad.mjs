// The scanner's own CAD shapes, read back out of the published package: its meshes are the CAD exports' triangles (fitted once
// against the exports: one scale, one offset, residual under 0.005 mm), so nothing private is needed to build this package.
// Meshes come out in the CAD assembly's own axes, in millimetres: X to the right, Y up, Z towards the viewer.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import { readBufferView } from '../../studio-motion-runtime.js';
import { add, area, bodies, bounds, compact, cross, dot, join, scale, sub, tidy, unit } from './mesh.mjs';

export const STUDIO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../assets/studio-motion');
export const BASE = 'scanner-color-20261024/manifest.a1cc555f640dade9.json';
export const UNITS_PER_MM = 0.00564567; // published units to a millimetre
const OFFSET = [-1.40612582, 0.64001712, 0.03256632];
export const toModel = ([x, y, z]) => [UNITS_PER_MM * x + OFFSET[0], -UNITS_PER_MM * z + OFFSET[1], UNITS_PER_MM * y + OFFSET[2]]; // a point
export const toCad = ([x, y, z]) => [(x - OFFSET[0]) / UNITS_PER_MM, (z - OFFSET[2]) / UNITS_PER_MM, -(y - OFFSET[1]) / UNITS_PER_MM];
export const turnToModel = ([x, y, z]) => [x, -z, y]; // a direction

const bytes = fs.readFileSync(path.join(STUDIO, BASE));
export const manifest = JSON.parse(bytes), manifestSha = createHash('sha256').update(bytes).digest('hex');
const definition = manifest.buffers.geometry, packed = fs.readFileSync(path.join(STUDIO, path.dirname(BASE), definition.url));
if (createHash('sha256').update(packed).digest('hex') !== definition.sha256) throw new Error('published geometry hash');
const raw = gunzipSync(packed), buffer = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length);

// (two published parts are a printed mount with its bought-in switch after it: `from` and `to` pick triangles)
function published(name, from = 0, to = undefined) {
  const node = manifest.nodes.find((item) => item.name === name), position = [];
  if (!node) throw new Error(name);
  const p = readBufferView(buffer, node.geometry.position);
  for (let i = 0; i < p.length; i += 3) position.push(...toCad([p[i], p[i + 1], p[i + 2]]));
  return compact(tidy({ position, index: Array.from(readBufferView(buffer, node.geometry.index)).slice(3 * from, to && 3 * to) }, 2e-3));
}
// The part of a mesh behind z (a mount without the switch screwed to its front face).
function behind({ position, index }, z) {
  const keep = [];
  for (let i = 0; i < index.length; i += 3) { const [A, B, C] = [0, 1, 2].map((k) => position.slice(3 * index[i + k], 3 * index[i + k] + 3)), front = Math.max(A[2], B[2], C[2]), back = Math.min(A[2], B[2], C[2]); if (front < z + 0.1 && !(back > z - 0.1 && cross(sub(B, A), sub(C, A))[2] < 0)) keep.push(...index.slice(i, i + 3)); }
  // (a few of the front face's slivers are missing from the published mesh: each gap is closed with a fan from its far corner)
  const next = new Map(), edges = new Set(); for (let i = 0; i < keep.length; i += 3) for (let k = 0; k < 3; k++) edges.add(`${keep[i + k]},${keep[i + (k + 1) % 3]}`);
  for (const edge of edges) { const [a, b] = edge.split(',').map(Number); if (!edges.has(`${b},${a}`)) next.set(b, [...(next.get(b) || []), a]); }
  const far = [...next.keys()].find((k) => next.get(k).length > 1);
  if (far !== undefined) for (const first of next.get(far)) for (let a = first; next.get(a)[0] !== far; a = next.get(a)[0]) keep.push(far, a, next.get(a)[0]);
  return compact({ position, index: keep });
}
const size = (mesh) => { const { low, high } = bounds(mesh); return sub(high, low); };
const biggest = (mesh) => bodies(mesh).sort((a, b) => { const s = size(a), t = size(b); return t[0] * t[1] * t[2] - s[0] * s[1] * s[2]; });

// What each published part is. (The published names say what a part was drawn in, not what it is.)
const side = (name) => { const [plate, clamp] = biggest(published(name)); return { plate, clamp }; };
const right = side('mat_printed_part_0'), left = side('mat_printed_part_1');
export const CAD = {
  base: published('mat_wood_part_0'), topFrame: published('mat_aero_part_1'),
  sidePlateLeft: left.plate, sidePlateRight: right.plate, lowerClampLeft: left.clamp, lowerClampRight: right.clamp,
  upperClampRight: published('mat_printed_part_2'), upperClampLeft: published('mat_printed_part_3'),
  box: published('mat_printed_part_4'), boxBack: published('mat_aero_part_0'), fanMount: published('mat_printed_part_5'), stopBox: published('mat_dark_part_2'),
  hood: join(published('mat_printed_part_6'), published('mat_printed_part_7')), topClampRight: published('mat_printed_part_8'), topClampLeft: published('mat_printed_part_9'),
  carriage: published('mat_printed_part_10'), bracket: published('mat_dark_part_4'),
  motorMountLeft: biggest(published('mat_dark_part_0'))[0], motorMountRight: biggest(published('mat_dark_part_1'))[0],
  acrossSwitchMount: published('mat_dark_part_9', 0, 912), heightSwitchMount: behind(published('mat_dark_part_10'), 136.77),
  endBlockLeft: published('mat_steel_part_3'), endBlockRight: published('mat_steel_part_8'),
};
export const PUBLISHED_PARTS = Object.freeze({
  base: 'mat_wood_part_0', topFrame: 'mat_aero_part_1', sidePlateLeft: 'mat_printed_part_1', sidePlateRight: 'mat_printed_part_0', lowerClampLeft: 'mat_printed_part_1', lowerClampRight: 'mat_printed_part_0',
  upperClampRight: 'mat_printed_part_2', upperClampLeft: 'mat_printed_part_3', box: 'mat_printed_part_4', boxBack: 'mat_aero_part_0', fanMount: 'mat_printed_part_5', stopBox: 'mat_dark_part_2',
  hood: 'mat_printed_part_6, _7', topClampRight: 'mat_printed_part_8', topClampLeft: 'mat_printed_part_9', carriage: 'mat_printed_part_10', bracket: 'mat_dark_part_4',
  motorMountLeft: 'mat_dark_part_0', motorMountRight: 'mat_dark_part_1', acrossSwitchMount: 'mat_dark_part_9', heightSwitchMount: 'mat_dark_part_10', endBlockLeft: 'mat_steel_part_3', endBlockRight: 'mat_steel_part_8',
});

// A sheet part taken apart: the plane of its largest face, that face's outline and holes in the plane, and its thickness.
export function sheetOf(mesh) {
  const at = (i) => mesh.position.slice(3 * i, 3 * i + 3), all = [];
  for (let i = 0; i < mesh.index.length; i += 3) { const t = mesh.index.slice(i, i + 3), [A, B, C] = t.map(at), n = cross(sub(B, A), sub(C, A)), size = Math.hypot(...n); if (size > 1e-9) all.push({ t, size, n: unit(n), A }); }
  const main = all.reduce((a, b) => (b.size > a.size ? b : a)), { n } = main, next = new Map(), faces = all.filter((f) => dot(f.n, n) > 0.999 && Math.abs(dot(sub(f.A, main.A), n)) < 0.05).map((f) => f.t);
  const X = unit(Math.abs(n[0]) > 0.9 ? [0, 0, 1] : [1, 0, 0]), Y = cross(n, X), origin = at(faces[0][0]);
  const edges = new Set(faces.flatMap((t) => [`${t[0]},${t[1]}`, `${t[1]},${t[2]}`, `${t[2]},${t[0]}`]));
  for (const edge of edges) { const [a, b] = edge.split(','); if (!edges.has(`${b},${a}`)) next.set(Number(a), Number(b)); }
  const loops = [];
  while (next.size) { const start = next.keys().next().value, loop = []; let k = start; do { const p = sub(at(k), origin); loop.push([dot(p, X), dot(p, Y)]); const to = next.get(k); next.delete(k); k = to; } while (k !== start && next.has(k)); loops.push(loop); }
  loops.sort((a, b) => Math.abs(area(b)) - Math.abs(area(a)));
  let thickness = 0; for (let i = 0; i < mesh.position.length / 3; i++) thickness = Math.max(thickness, -dot(sub(at(i), origin), n));
  return { outline: loops[0], holes: loops.slice(1), axes: [X, Y, n], origin, thickness, point: ([u, v], w) => add(origin, add(add(scale(X, u), scale(Y, v)), scale(n, w))) };
}
