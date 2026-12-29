// The launcher's parts (parts.mjs) as a studio-motion-v1 manifest and its buffers. Used by build.mjs and check.mjs.
import { chainPins, IDLER, REST, turnOf, UNIT } from '../../pool-frame-20261229.js';
import { aboutY, RESTING, standing, writeChain, writeTube } from '../../pool-shapes-20261229.js';
import { writer } from '../seat-mk7-20261224/package.mjs';
import { parts } from './parts.mjs';
import { SLOTS, materialOf } from './slots.mjs';

const must = (ok, message) => { if (!ok) throw new Error(message); };
const FRAMED = new Set(['cue', 'side_plate', 'cover', 'laser_mount']); // (the page fits these; their materials are theirs alone, so that a page that joins parts by material fits the same)
const AZ = -46 * Math.PI / 180, EL = 24 * Math.PI / 180; // the cover's view: half from the clear wall's side, half from the cue's end, and from above (as large in the phone's square card as it can be)
const AXES = [[Math.cos(AZ), Math.sin(AZ), 0], [-Math.sin(AZ) * Math.sin(EL), Math.cos(AZ) * Math.sin(EL), Math.cos(EL)]]; // the picture's right and up
const turn = ([x, y, z, w], [a, b, c]) => { const u = 2 * (y * c - z * b), v = 2 * (z * a - x * c), t = 2 * (x * b - y * a); return [a + w * u + y * t - z * v, b + w * v + z * u - x * t, c + w * t + x * v - y * u]; };
const order = Object.keys(SLOTS), first = (slot) => order.indexOf(slot);

// Where a point lies on the flat sheet its part was cut from, millimetres: x along the rolling, y across. A bent cover is followed round its bends;
// on every other part each face takes the two axes it is not square to, its longer way first.
const LONG = 5; // (the cover is small beside the seat's sheets, for which the finish was made: lengthways it is given as if it were longer, and one sheen passes over it)
const flatOn = (part, mesh) => { if (!SLOTS[part.slot].finish?.rolled) return null; const out = [], top = part.slot === 'cover' ? Math.max(...mesh.position.filter((v, i) => i % 3 === 2)) : 0;
  let peak = Infinity; if (top) for (let i = 0; i < mesh.position.length; i += 3) if (mesh.position[i + 2] > top - 0.2) peak = Math.min(peak, mesh.position[i]);
  for (let i = 0; i < mesh.position.length; i += 3) { const [x, y, z] = mesh.position.slice(i, i + 3).map((v, k) => v + part.at[k]), [a, b, c] = mesh.normal.slice(i, i + 3).map(Math.abs);
    if (top) out.push(LONG * (x + (x < peak + 40 ? z : 2 * top - z)), 107.5 + y); else if (b >= a && b >= c) out.push(x, z + 300); else if (c >= a) out.push(x, y); else out.push(z, y + 600); }
  return out; };

// The two shapes that move are written as they stand at rest, the launcher latched and forward.
export function atRest(part) {
  if (part.name === 'chain') { const position = [], normal = []; writeChain(position, normal, part.mesh, chainPins(IDLER.loose, 0), RESTING.idler, turnOf(REST.rack)); return { ...part.mesh, position: Array.from(position), normal: Array.from(normal) }; }
  if (part.group === 'tubes') { const position = [], normal = []; writeTube(position, normal, Number(part.name.at(-1)), REST.cue); return { ...part.mesh, position, normal }; }
  return part.mesh;
}
export function manifestOf() {
  const geometry = writer(), list = parts().filter((p) => p.mesh), used = order.filter((slot) => list.some((p) => p.slot === slot)), nodes = [];
  const seen = [[Infinity, -Infinity], [Infinity, -Infinity]]; void first;
  let triangles = 0, hidden = 0; const box = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] }, weight = {};
  for (const part of list) {
    const { name, group, slot, at, visible } = part, mesh = atRest(part);
    must(SLOTS[slot] && !nodes.some((n) => n.name === name), `${name}: ${slot}`); must(mesh.index.length && mesh.position.every(Number.isFinite) && mesh.normal.every(Number.isFinite), `${name}: numbers`);
    const { shift, turn: by } = standing(group, RESTING), position = at.map((v, k) => (v + shift[k]) * UNIT), quaternion = aboutY(by), points = mesh.position.map((v) => v * UNIT);
    if (FRAMED.has(name)) for (let i = 0; i < points.length; i += 3) turn(quaternion, points.slice(i, i + 3)).forEach((v, k) => { box.min[k] = Math.min(box.min[k], v + position[k]); box.max[k] = Math.max(box.max[k], v + position[k]); });
    if (visible) for (let i = 0; i < points.length; i += 3) { const p = turn(quaternion, points.slice(i, i + 3)).map((v, k) => v + position[k]); AXES.forEach((axis, k) => { const d = axis.reduce((s, v, j) => s + v * p[j], 0); seen[k][0] = Math.min(seen[k][0], d); seen[k][1] = Math.max(seen[k][1], d); }); }
    if (visible) triangles += mesh.index.length / 3; else hidden += mesh.index.length / 3; weight[name] = mesh.index.length / 3;
    nodes.push({ name, group, geometry: { groups: [{ start: 0, count: mesh.index.length, materialIndex: 0 }], position: geometry.vectors(points), normal: geometry.vectors(Array.from(mesh.normal), 4095), ...(flatOn(part, mesh) ? { uv: geometry.pairs(flatOn(part, mesh)) } : {}), ...(mesh.color ? { color: geometry.vectors(Array.from(mesh.color), 1023) } : {}), index: geometry.index(mesh.index, points.length / 3) },
      materialIndices: [used.indexOf(slot)], transform: { position, quaternion, scale: [1, 1, 1] }, visible, ...(FRAMED.has(name) ? {} : { framed: false }), tracks: {}, initialTracks: {} });
  }
  const size = box.min.map((v, k) => box.max[k] - v), center = box.min.map((v, k) => (v + box.max[k]) / 2), bounds = { ...box, center, size }, away = [Math.sin(AZ) * Math.cos(EL), -Math.cos(AZ) * Math.cos(EL), Math.sin(EL)];
  const off = AXES.map((axis, k) => (seen[k][0] + seen[k][1]) / 2 - axis.reduce((s, v, j) => s + v * center[j], 0)), target = center.map((v, k) => v + off[0] * AXES[0][k] + off[1] * AXES[1][k]);
  const wide = seen[0][1] - seen[0][0], tall = seen[1][1] - seen[1][0], camera = { type: 'orthographic', position: target.map((v, k) => v + 12 * away[k]), target, up: AXES[1], orthoScale: Math.max(wide, tall * 1.5) * 1.12, sensorFit: 'HORIZONTAL', fov: 39.597755335771296, aspect: 1.5, near: 0.1, far: 100 };
  const manifest = { schema: 'studio-motion-v1', project: 'pool', coordinates: 'blender-z-up', quaternionOrder: 'xyzw', colorSpace: 'linear', sampleCount: 1, duration: 8, buffers: {}, materials: used.map((slot) => materialOf(SLOTS[slot])), nodes, bounds: { initial: bounds, motion: bounds }, camera,
    source: { pipeline: 'tools/pool-20261229/build.mjs', made: '2026-12-30', what: 'The finished launcher, latched and forward; hidden: the ball, the tools of the making, for the tour alone.', unitsPerMm: UNIT,
      fromCad: ['housing plates, cover, spacers, trigger, latches, rack, pinion, large sprocket, mounts, motor\'s and idler\'s places, cue, cue base, battery box, laser mount'],
      fromFilms: ['every colour', 'the chain, the switch, the tubing\'s colour, the motor'], schematic: ['screws, bearings and collars', 'the chain\'s link size', 'the drawer slide under the rack', 'the tubing\'s way round the front plate', 'the laser\'s body', 'the motor\'s leads', 'the vise, the end mill, the chuck, the tailstock, the turning tool, the torch'] },
    limitations: ['The package holds one pose; the tour and the card move it.'] };
  return { manifest, buffers: { geometry: geometry.bytes(), motion: Buffer.alloc(4), initialMotion: Buffer.alloc(4) }, report: { nodes: nodes.length, triangles, hidden, weight } };
}
