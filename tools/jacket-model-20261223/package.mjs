// Turns the parts into the site's own package form (studio-motion-v1, read by studio-inspector.js): bytes in, bytes out, no files.
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { SLOTS } from './materials.mjs';
import { SAMPLES, DURATION, offset, moves, rotorAngle } from './motion.mjs';
import { ROTOR_TURN } from './parts.mjs';
import { cross, dot, unit } from './solids.mjs';

// CAD millimetres -> package: X stays, the front (Z) comes towards the viewer (-y), Y is up (z). A turn, not a mirror.
export const UNITS_PER_MM = 0.008, SHIFT = { x: 15, z: 73, y: 140, floor: 0.03 };
export const toPackage = ([x, y, z]) => [(x + SHIFT.x) * UNITS_PER_MM, (SHIFT.z - z) * UNITS_PER_MM, (y + SHIFT.y) * UNITS_PER_MM + SHIFT.floor];
export const turn = ([x, y, z]) => [x, -z, y];
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');

// Corners that agree in place and direction become one.
function weld({ position, normal, index, uv }) {
  const seen = new Map(), P = [], N = [], U = [], map = [];
  for (let i = 0; i < position.length / 3; i++) {
    const p = position.slice(3 * i, 3 * i + 3), n = normal.slice(3 * i, 3 * i + 3), t = uv.length ? uv.slice(2 * i, 2 * i + 2) : [], key = [...p.map((v) => Math.round(v * 2000)), ...n.map((v) => Math.round(v * 200)), ...t.map((v) => Math.round(v * 500))].join();
    if (!seen.has(key)) { seen.set(key, P.length / 3); P.push(...p); N.push(...n); U.push(...t); }
    map.push(seen.get(key));
  }
  const I = []; for (let i = 0; i < index.length; i += 3) { const t = [map[index[i]], map[index[i + 1]], map[index[i + 2]]]; if (t[0] !== t[1] && t[1] !== t[2] && t[2] !== t[0]) I.push(...t); }
  // Corners in the order the triangles use them: neighbours in the stream are neighbours in space, which packs better.
  const order = new Map(), index2 = I.map((v) => { if (!order.has(v)) order.set(v, order.size); return order.get(v); }), pick = (a, k) => [...order.keys()].flatMap((v) => a.slice(k * v, k * v + k));
  return { position: pick(P, 3), normal: pick(N, 3), uv: uv.length ? pick(U, 2) : [], index: index2 };
}
function quaternion([x, y, z]) { // columns: where the local axes go
  const m = [[x[0], y[0], z[0]], [x[1], y[1], z[1]], [x[2], y[2], z[2]]], t = m[0][0] + m[1][1] + m[2][2]; let q;
  if (t > 0) { const s = Math.sqrt(t + 1) * 2; q = [(m[2][1] - m[1][2]) / s, (m[0][2] - m[2][0]) / s, (m[1][0] - m[0][1]) / s, s / 4]; }
  else { const i = m[0][0] > m[1][1] && m[0][0] > m[2][2] ? 0 : m[1][1] > m[2][2] ? 1 : 2, j = (i + 1) % 3, k = (i + 2) % 3, s = Math.sqrt(1 + m[i][i] - m[j][j] - m[k][k]) * 2; q = []; q[i] = s / 4; q[j] = (m[j][i] + m[i][j]) / s; q[k] = (m[k][i] + m[i][k]) / s; q[3] = (m[k][j] - m[j][k]) / s; }
  return q;
}
const times = ([ax, ay, az, aw], [bx, by, bz, bw]) => [aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz];

// still: no motion. apart: how far to move a group for a still picture (mm). flat: slots drawn without light or shadow, with
// the change to their material; tone: a change to a slot's material alone. sky: the direction that is up in the picture.
// frameWidth: the least width the camera shows (package units).
export function makePackage({ parts, camera, sky = [0, 0, 1], still = false, flat = {}, tone = {}, apart = {}, frameWidth = 1, source, limitations, extra = {}, label = 'jacket' }) {
  // ---- the camera's own axes ----
  const back = unit(camera), right = unit(cross(sky, back)), upward = cross(back, right), along = dot;
  // ---- geometry: 16 bit integers, each the difference from the one before, low bytes first, a range per component and part ----
  const chunks = []; let offsetBytes = 0;
  const append = (integers, itemSize) => {
    const n = integers.length, bytes = Buffer.alloc(Math.ceil(2 * n / 4) * 4), byteOffset = offsetBytes;
    for (let i = 0; i < n; i++) { const v = (integers[i] - (i >= itemSize ? integers[i - itemSize] : 0)) & 0xffff; bytes[i] = v & 255; bytes[n + i] = v >> 8; }
    chunks.push(bytes); offsetBytes += bytes.length; return byteOffset;
  };
  const PACKED = { predictor: 'delta-component', byteOrder: 'planar' };
  const quantised = (values, size, steps = 65535) => {
    const low = Array(size).fill(Infinity), high = Array(size).fill(-Infinity); values.forEach((v, i) => { low[i % size] = Math.min(low[i % size], v); high[i % size] = Math.max(high[i % size], v); });
    const step = low.map((v, k) => (high[k] - v) / steps), integers = Uint16Array.from(values, (v, i) => (step[i % size] ? Math.round((v - low[i % size]) / step[i % size]) : 0));
    return { byteOffset: append(integers, size), count: values.length / size, itemSize: size, componentType: 'uint16', decode: { offset: low, scale: step }, ...PACKED };
  };
  // ---- motion: 32 bit numbers, one track per group, shared by every part of the group ----
  const motionChunks = []; let motionBytes = 0;
  const track = (frames) => {
    const unique = new Map(), map = frames.map((f) => { const k = f.map((v) => Math.fround(v)).join(); if (!unique.has(k)) unique.set(k, unique.size); return unique.get(k); }), values = Float32Array.from([...new Set(frames.map((f) => f.map((v) => Math.fround(v)).join()))].flatMap((k) => k.split(',').map(Number)));
    const size = frames[0].length, put = (bytes) => { const at = motionBytes, pad = Buffer.alloc(Math.ceil(bytes.length / 4) * 4); bytes.copy(pad); motionChunks.push(pad); motionBytes += pad.length; return at; };
    const byteOffset = put(Buffer.from(values.buffer)), frameMap = { byteOffset: put(Buffer.from(Uint8Array.from(map))), count: map.length, itemSize: 1, componentType: 'uint8' };
    return { byteOffset, count: unique.size, itemSize: size, componentType: 'float32', valuesPerFrame: size, frameMap };
  };
  const progress = Array.from({ length: SAMPLES }, (unused, i) => i / (SAMPLES - 1)), tracks = new Map(), once = (key, make) => { if (!tracks.has(key)) tracks.set(key, make()); return structuredClone(tracks.get(key)); };
  const shift = (group, p) => turn(offset(group, p)).map((v) => v * UNITS_PER_MM), mirrored = (i) => progress[Math.min(i, SAMPLES - 1 - i)];

  const used = [...new Set(parts.flatMap((p) => [...p.part.slots.keys()]))], materials = used.map((k) => { if (!SLOTS[k]) throw new Error(`no slot ${k}`); return { ...structuredClone(SLOTS[k].material), ...structuredClone(tone[k] || {}), ...(flat[k] ? { ...flat[k], unlit: true } : {}) }; });
  const nodes = [], shared = new Map(), box = () => ({ min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] }), initial = box(), motion = box(), seen = [Infinity, -Infinity, Infinity, -Infinity]; let triangles = 0;
  const grow = (b, p) => p.forEach((v, i) => { b.min[i] = Math.min(b.min[i], v); b.max[i] = Math.max(b.max[i], v); });
  for (const { name, group, part, pivot, rotor } of parts) {
    let first = true;
    for (const [slot, mesh] of part.slots) {
      const moved = apart[group] || [0, 0, 0], place = pivot ? (p) => p.map((v) => v * UNITS_PER_MM) : (p) => toPackage(p.map((v, i) => v + moved[i])), aim = pivot ? (n) => n : turn, P = [], N = [];
      for (let i = 0; i < mesh.position.length; i += 3) { P.push(...mesh.position.slice(i, i + 3)); N.push(...mesh.normal.slice(i, i + 3)); }
      const w = weld({ position: P, normal: N, index: mesh.index, uv: mesh.uv }), position = [], normal = [];
      if (w.position.length / 3 > 65535) throw new Error(`${name}: too many corners`);
      for (let i = 0; i < w.position.length; i += 3) { position.push(...place(w.position.slice(i, i + 3))); normal.push(...aim(w.normal.slice(i, i + 3))); }
      const key = rotor && `${rotor}:${slot}`; let geometry = key && shared.get(key);
      if (!geometry) {
        geometry = { groups: [{ start: 0, count: w.index.length, materialIndex: 0 }], position: quantised(position, 3), normal: quantised(normal, 3, 4095), index: { byteOffset: append(Uint16Array.from(w.index), 1), count: w.index.length, itemSize: 1, componentType: 'uint16', ...PACKED } };
        if (w.uv.length) geometry.uv = quantised(w.uv, 2);
        if (SLOTS[slot].material.procedural) geometry.objectCoordinates = structuredClone(geometry.position);
        if (key) shared.set(key, geometry);
      }
      const base = pivot ? toPackage(pivot.o) : [0, 0, 0], rest = pivot ? quaternion([pivot.u, pivot.v, pivot.w].map(turn)) : [0, 0, 0, 1];
      const node = { name: first ? name : `${name}: ${SLOTS[slot].label}`, part: name, group, geometry: structuredClone(geometry), materialIndices: [used.indexOf(slot)], transform: { position: base, quaternion: rest, scale: [1, 1, 1] }, visible: true, tracks: {}, initialTracks: {} };
      if (!still) {
        if (moves(group)) node.tracks.position = once(`${group}:${base.join()}`, () => track(progress.map((unused, i) => shift(group, mirrored(i)).map((v, k) => v + base[k]))));
        if (rotor) node.tracks.quaternion = once(`${rest.join()}`, () => track(progress.map((p) => { const a = ROTOR_TURN * rotorAngle(p) / 2; return times(rest, [0, 0, Math.sin(a), Math.cos(a)]); })));
      }
      nodes.push(node); triangles += w.index.length / 3; first = false;
      const reach = still || !moves(group) ? [[0, 0, 0]] : progress.map((unused, i) => shift(group, mirrored(i))), low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
      for (let i = 0; i < position.length; i += 3) { let p = position.slice(i, i + 3); if (pivot) p = toPackage([0, 1, 2].map((k) => pivot.o[k] + (position[i] * pivot.u[k] + position[i + 1] * pivot.v[k] + position[i + 2] * pivot.w[k]) / UNITS_PER_MM)); p.forEach((v, k) => { low[k] = Math.min(low[k], v); high[k] = Math.max(high[k], v); }); const r = along(p, right), u = along(p, upward); seen[0] = Math.min(seen[0], r); seen[1] = Math.max(seen[1], r); seen[2] = Math.min(seen[2], u); seen[3] = Math.max(seen[3], u); }
      grow(initial, low); grow(initial, high); for (const s of reach) { grow(motion, low.map((v, k) => v + s[k])); grow(motion, high.map((v, k) => v + s[k])); }
    }
  }
  const finish = ({ min, max }) => ({ min, max, center: min.map((v, i) => (v + max[i]) / 2), size: min.map((v, i) => max[i] - v) });
  const pack = (raw, stem) => { const packed = gzipSync(raw, { level: 9, memLevel: 9 }), hash = sha(packed); return { file: { name: `${stem}.${hash.slice(0, 16)}.bin.gz`, bytes: packed }, entry: { url: `${stem}.${hash.slice(0, 16)}.bin.gz`, compression: 'gzip', byteLength: raw.length, compressedBytes: packed.length, sha256: hash } }; };
  if (!motionBytes) { motionChunks.push(Buffer.alloc(12)); }
  const G = pack(Buffer.concat(chunks), 'geometry'), M = pack(Buffer.concat(motionChunks), 'motion'), I = pack(Buffer.alloc(12), 'initial-motion');
  // The page fits the whole motion round the camera's target. Aimed at the middle of the motion, the closed module would stand low
  // in the picture, because it opens upwards; so the target is the middle of the closed module as the camera sees it.
  const middle = finish(motion).center, x = (seen[0] + seen[1]) / 2 - along(middle, right), y = (seen[2] + seen[3]) / 2 - along(middle, upward), target = middle.map((v, i) => v + x * right[i] + y * upward[i]);
  const manifest = {
    schema: 'studio-motion-v1', project: label, coordinates: 'blender-z-up', quaternionOrder: 'xyzw', colorSpace: 'linear', sampleCount: SAMPLES, duration: DURATION,
    buffers: { geometry: G.entry, motion: M.entry, initialMotion: I.entry }, materials, nodes, bounds: { initial: finish(initial), motion: finish(motion) },
    camera: { type: 'orthographic', position: target.map((v, i) => v + back[i] * 12), target, up: upward, orthoScale: frameWidth, sensorFit: 'HORIZONTAL', fov: 39.597755335771296, aspect: 1.4988290398126465 },
    source, limitations, encoding: { quantization: 'uint16-per-component-affine (normals 12 bit)', integerStorage: 'component-delta-and-little-endian-byte-planes' }, ...extra,
  };
  const text = Buffer.from(JSON.stringify(manifest) + '\n'), hash = sha(text);
  return { manifest, triangles, files: [G.file, M.file, I.file, { name: `manifest.${hash.slice(0, 16)}.json`, bytes: text }], manifestName: `manifest.${hash.slice(0, 16)}.json`, manifestSha256: hash };
}
