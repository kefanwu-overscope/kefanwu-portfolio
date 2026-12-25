// The guitar's parts (parts.mjs) as a studio-motion-v1 manifest and its buffers. Used by build.mjs and check.mjs.
import { UNIT } from '../../telecaster-frame-20261229.js';
import { writer } from '../seat-mk7-20261224/package.mjs';
import { parts } from './parts.mjs';
import { SLOTS, materialOf } from './slots.mjs';
const must = (ok, message) => { if (!ok) throw new Error(message); };
const FRAMED = new Set(['body', 'neck', 'head', 'head_scarf', 'fingerboard']); // (what the page fits: the wood)
export const AZ = -118 * Math.PI / 180, EL = 62 * Math.PI / 180; // the cover's view: from above its front, the neck up to the right
const AXES = [[-Math.sin(AZ), Math.cos(AZ), 0], [-Math.cos(AZ) * Math.sin(EL), -Math.sin(AZ) * Math.sin(EL), Math.cos(EL)]], AWAY = [Math.cos(AZ) * Math.cos(EL), Math.sin(AZ) * Math.cos(EL), Math.sin(EL)];

export function manifestOf() {
  const geometry = writer(), list = parts(), used = Object.keys(SLOTS).filter((slot) => list.some((p) => p.slot === slot)), nodes = [], seen = [[Infinity, -Infinity], [Infinity, -Infinity]];
  let triangles = 0, hidden = 0; const box = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
  for (const { name, group, slot, mesh, at, visible } of list) {
    must(SLOTS[slot] && !nodes.some((n) => n.name === name), `${name}: ${slot}`); must(mesh.index.length && mesh.position.every(Number.isFinite) && mesh.normal.every(Number.isFinite), `${name}: numbers`);
    const position = at.map((v) => v * UNIT), points = mesh.position.map((v) => v * UNIT);
    for (let i = 0; i < points.length; i += 3) { const p = [0, 1, 2].map((k) => points[i + k] + position[k]); if (FRAMED.has(name)) p.forEach((v, k) => { box.min[k] = Math.min(box.min[k], v); box.max[k] = Math.max(box.max[k], v); }); if (visible) AXES.forEach((axis, k) => { const d = axis.reduce((s, v, j) => s + v * p[j], 0); seen[k][0] = Math.min(seen[k][0], d); seen[k][1] = Math.max(seen[k][1], d); }); }
    if (visible) triangles += mesh.index.length / 3; else hidden += mesh.index.length / 3;
    nodes.push({ name, group, geometry: { groups: [{ start: 0, count: mesh.index.length, materialIndex: 0 }], position: geometry.vectors(points), normal: geometry.vectors(mesh.normal, 4095), ...(mesh.uv ? { uv: geometry.pairs(mesh.uv, 1) } : {}), ...(mesh.color ? { color: geometry.vectors(mesh.color, 1023) } : {}), index: geometry.index(mesh.index, points.length / 3) },
      materialIndices: [used.indexOf(slot)], transform: { position, quaternion: [0, 0, 0, 1], scale: [1, 1, 1] }, visible, ...(FRAMED.has(name) ? {} : { framed: false }), tracks: {}, initialTracks: {} });
  }
  const size = box.min.map((v, k) => box.max[k] - v), center = box.min.map((v, k) => (v + box.max[k]) / 2), bounds = { ...box, center, size };
  const off = AXES.map((axis, k) => (seen[k][0] + seen[k][1]) / 2 - axis.reduce((s, v, j) => s + v * center[j], 0)), target = center.map((v, k) => v + off[0] * AXES[0][k] + off[1] * AXES[1][k]);
  const camera = { type: 'orthographic', position: target.map((v, k) => v + 12 * AWAY[k]), target, up: AXES[1], orthoScale: 3.5, sensorFit: 'HORIZONTAL', fov: 39.597755335771296, aspect: 1.5, near: 0.1, far: 100 };
  const manifest = { schema: 'studio-motion-v1', project: 'telecaster', coordinates: 'blender-z-up', quaternionOrder: 'xyzw', colorSpace: 'linear', sampleCount: 1, duration: 8, buffers: {}, materials: used.map((slot) => materialOf(SLOTS[slot])), nodes, bounds: { initial: bounds, motion: bounds }, camera,
    source: { pipeline: 'tools/telecaster-20261229/build.mjs', made: '2026-12-30', what: 'The finished guitar, built from numbers; hidden: the strips, the boards and the tools of its making, for the tour alone.', unitsPerMm: UNIT,
      fromPhotographs: ['the body\'s edge, pockets, slot and holes', 'the strips\' order and colours', 'the pickguard\'s edge, the bridge, pickups, control plate and their places', 'every colour'], standard: ['25.5 in scale', 'thicknesses and pocket depths'], schematic: ['the head and its keys', 'where each wire lies and its colour', 'pot and switch bodies'] },
    limitations: ['The model stands still; the tour and the card move it.'] };
  return { manifest, buffers: { geometry: geometry.bytes(), motion: Buffer.alloc(4), initialMotion: Buffer.alloc(4) }, report: { nodes: nodes.length, triangles, hidden, seen } };
}
