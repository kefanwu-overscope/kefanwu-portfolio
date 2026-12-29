// The car's parts (parts.mjs) as a studio-motion-v1 manifest and its buffers. Used by build.mjs and check.mjs.
import { LEAN, MIDDLE, RADIUS, UNIT } from '../../line-follower-frame-20261227.js';
import { writer } from '../seat-mk7-20261224/package.mjs';
import { parts } from './parts.mjs';
import { SLOTS, materialOf } from './slots.mjs';

const must = (ok, message) => { if (!ok) throw new Error(message); };
export const REST = [Math.sin(-LEAN / 2), 0, 0, Math.cos(LEAN / 2)]; // the finished car stands on its two wheels and its ball
const turn = ([x, y, z, w], [a, b, c]) => { const u = 2 * (y * c - z * b), v = 2 * (z * a - x * c), t = 2 * (x * b - y * a); return [a + w * u + y * t - z * v, b + w * v + z * u - x * t, c + w * t + x * v - y * u]; };
export const standing = (at) => { const p = turn(REST, at); return [p[0] * UNIT, (p[1] + MIDDLE) * UNIT, (p[2] + RADIUS) * UNIT]; };
const FRAMED = new Set(['tyre_left', 'tyre_right', 'hub_left', 'hub_right', 'controller_board', 'controller_solder', 'battery_pack', 'breadboard_holes', 'breadboard_red', 'breadboard_blue']); // (the page fits these, and the wing, the plug and the bar's ends stand a little further out; their materials are theirs alone, so that a page that joins parts by material fits the same)
const LOOSE = new Set(['scale']); // (it stands in the room and not in the car)
const AZ = -36 * Math.PI / 180, EL = 31 * Math.PI / 180; // the cover's view: from the car's front and its right, a little above

const AXES = [[Math.cos(AZ), Math.sin(AZ), 0], [-Math.sin(AZ) * Math.sin(EL), Math.cos(AZ) * Math.sin(EL), Math.cos(EL)]]; // the picture's right and up

export function manifestOf() {
  const geometry = writer(), list = parts(), used = Object.keys(SLOTS).filter((slot) => list.some((p) => p.slot === slot)), nodes = [];
  const seen = [[Infinity, -Infinity], [Infinity, -Infinity]];
  let triangles = 0, hidden = 0; const box = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
  for (const { name, group, slot, mesh, at, visible } of list) {
    must(SLOTS[slot] && !nodes.some((n) => n.name === name), `${name}: ${slot}`); must(mesh.index.length && mesh.position.every(Number.isFinite) && mesh.normal.every(Number.isFinite), `${name}: numbers`);
    const loose = LOOSE.has(group), position = loose ? at.map((v) => v * UNIT) : standing(at), quaternion = loose ? [0, 0, 0, 1] : REST, points = mesh.position.map((v) => v * UNIT);
    if (FRAMED.has(name)) for (let i = 0; i < points.length; i += 3) turn(quaternion, points.slice(i, i + 3)).forEach((v, k) => { box.min[k] = Math.min(box.min[k], v + position[k]); box.max[k] = Math.max(box.max[k], v + position[k]); });
    if (visible) for (let i = 0; i < points.length; i += 3) { const p = turn(quaternion, points.slice(i, i + 3)).map((v, k) => v + position[k]); AXES.forEach((axis, k) => { const d = axis.reduce((s, v, j) => s + v * p[j], 0); seen[k][0] = Math.min(seen[k][0], d); seen[k][1] = Math.max(seen[k][1], d); }); }
    if (visible) triangles += mesh.index.length / 3; else hidden += mesh.index.length / 3;
    nodes.push({ name, group, geometry: { groups: [{ start: 0, count: mesh.index.length, materialIndex: 0 }], position: geometry.vectors(points), normal: geometry.vectors(mesh.normal, 4095), ...(mesh.color ? { color: geometry.vectors(mesh.color, 1023) } : {}), index: geometry.index(mesh.index, points.length / 3) },
      materialIndices: [used.indexOf(slot)], transform: { position, quaternion, scale: [1, 1, 1] }, visible, ...(FRAMED.has(name) ? {} : { framed: false }), tracks: {}, initialTracks: {} });
  }
  const size = box.min.map((v, k) => box.max[k] - v), center = box.min.map((v, k) => (v + box.max[k]) / 2), bounds = { ...box, center, size }, away = [Math.sin(AZ) * Math.cos(EL), -Math.cos(AZ) * Math.cos(EL), Math.sin(EL)];
  // (the camera looks at the middle of what is seen, wing and plug included)
  const off = AXES.map((axis, k) => (seen[k][0] + seen[k][1]) / 2 - axis.reduce((s, v, j) => s + v * center[j], 0)), target = center.map((v, k) => v + off[0] * AXES[0][k] + off[1] * AXES[1][k]);
  const camera = { type: 'orthographic', position: target.map((v, k) => v + 12 * away[k]), target, up: AXES[1], orthoScale: 3.5, sensorFit: 'HORIZONTAL', fov: 39.597755335771296, aspect: 1.5, near: 0.1, far: 100 };
  const manifest = { schema: 'studio-motion-v1', project: 'lineFollower', coordinates: 'blender-z-up', quaternionOrder: 'xyzw', colorSpace: 'linear', sampleCount: 1, duration: 8, buffers: {}, materials: used.map((slot) => materialOf(SLOTS[slot])), nodes, bounds: { initial: bounds, motion: bounds }, camera,
    source: { pipeline: 'tools/line-follower-20261227/build.mjs', made: '2026-12-28', what: 'The finished second car, with its ballast wing; hidden: the first prototype\'s own parts, a plain scale, the 4 mm sensor boards, for the tour alone.', unitsPerMm: UNIT,
      fromCad: ['chassis, wing and its arms, wheels, hubs, motors, clamps, caster, sensor boards, drivers, controller', 'the first prototype\'s upper deck, battery, standoffs and driver mounts'],
      fromPhotographs: ['every colour', 'breadboard, jumper wires, cable ties, the battery\'s shape, plugs, switch, screws', 'the controller\'s white print, chip legs and socket', 'the scale\'s outline, colours, display and buttons'], schematic: ['where each wire runs and how many there are', 'the first prototype\'s lower plate and wires', 'the way of the controller\'s tracks', 'the scale\'s height', 'the 4 mm boards\' place', 'the print bed and nozzle'] },
    limitations: ['The model stands still; the tour and the card move it.'] };
  return { manifest, buffers: { geometry: geometry.bytes(), motion: Buffer.alloc(4), initialMotion: Buffer.alloc(4) }, report: { nodes: nodes.length, triangles, hidden } };
}
