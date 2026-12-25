// The seat's parts (parts.mjs) as a studio-motion-v1 manifest and its buffers. Used by build.mjs and check.mjs.
import { bounds, CAMERA, MOTION, PROVENANCE, SLOTS, parts } from './parts.mjs';

const linear = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
const must = (ok, message) => { if (!ok) throw new Error(message); };

// The site's published encoding: integers, each the difference from the one before (per component), low bytes first and then the
// higher ones, with an affine range per component.
export function writer() {
  const chunks = []; let offset = 0;
  const append = (integers, itemSize, wide) => {
    const n = integers.length, size = wide ? 4 : 2, bytes = Buffer.alloc(Math.ceil(size * n / 4) * 4), byteOffset = offset;
    for (let i = 0; i < n; i++) { const v = (integers[i] - (i >= itemSize ? integers[i - itemSize] : 0)) >>> 0; for (let b = 0; b < size; b++) bytes[b * n + i] = (v >>> (8 * b)) & 255; }
    chunks.push(bytes); offset += bytes.length;
    return byteOffset;
  };
  const PACKED = { predictor: 'delta-component', byteOrder: 'planar' };
  return {
    // (normals keep 12 bits a component: 0.03 degrees, and they pack to nearly half)
    vectors(values, steps = 65535) {
      const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
      values.forEach((v, i) => { low[i % 3] = Math.min(low[i % 3], v); high[i % 3] = Math.max(high[i % 3], v); });
      const step = low.map((v, k) => (high[k] - v) / steps), integers = values.map((v, i) => (step[i % 3] ? Math.round((v - low[i % 3]) / step[i % 3]) : 0));
      return { byteOffset: append(integers, 3), count: values.length / 3, itemSize: 3, componentType: 'uint16', decode: { offset: low, scale: step }, ...PACKED };
    },
    pairs(values, steps = 65535) { // a surface's own two coordinates
      const low = [Infinity, Infinity], high = [-Infinity, -Infinity]; values.forEach((v, i) => { low[i % 2] = Math.min(low[i % 2], v); high[i % 2] = Math.max(high[i % 2], v); });
      const step = low.map((v, k) => (high[k] - v) / steps), integers = values.map((v, i) => (step[i % 2] ? Math.round((v - low[i % 2]) / step[i % 2]) : 0));
      return { byteOffset: append(integers, 2), count: values.length / 2, itemSize: 2, componentType: 'uint16', decode: { offset: low, scale: step }, ...PACKED };
    },
    index(values, points) { const wide = points > 65535; return { byteOffset: append(values, 1, wide), count: values.length, itemSize: 1, componentType: wide ? 'uint32' : 'uint16', ...PACKED }; },
    floats(values, itemSize) { const bytes = Buffer.from(Float32Array.from(values).buffer), byteOffset = offset; chunks.push(bytes); offset += bytes.length; return { byteOffset, count: values.length / itemSize, itemSize, componentType: 'float32', valuesPerFrame: itemSize }; },
    bytes: () => { const all = Buffer.concat(chunks); return all.length ? all : Buffer.alloc(4); },
  };
}

export function manifestOf() {
  const geometry = writer(), motion = writer(), initial = writer(), list = parts(), shared = new Map(), nodes = [];
  const materials = SLOTS.map(({ name, srgb, metalness, roughness, procedural, ...more }) => ({ name, baseColor: [...linear(srgb), 1], metalness, roughness, opacity: 1, doubleSide: false, colorSpace: 'linear', emissive: [0, 0, 0], emissiveIntensity: 0,
    transmission: 0, ior: 1.5, clearcoat: 0, clearcoatRoughness: 0.03, ...(procedural ? { procedural: { ...procedural, ramp: procedural.ramp.map(({ position, color }) => ({ position, color: linear(color) })) } } : {}), ...more }));
  let triangles = 0, vertices = 0;
  for (const { name, group, slot, mesh, at = [0, 0, 0], turn = [0, 0, 0, 1], visible = true } of list) {
    const material = materials.findIndex((m) => m.name === slot);
    must(material >= 0 && !nodes.some((n) => n.name === name), `${name}: ${slot}`);
    must(mesh.index.length % 3 === 0 && mesh.position.every(Number.isFinite) && mesh.normal.every(Number.isFinite), `${name}: numbers`);
    if (!shared.has(mesh)) shared.set(mesh, { groups: [{ start: 0, count: mesh.index.length, materialIndex: 0 }], position: geometry.vectors(mesh.position), normal: geometry.vectors(mesh.normal, 4095), ...(mesh.uv ? { uv: geometry.pairs(mesh.uv) } : {}), index: geometry.index(mesh.index, mesh.position.length / 3) });
    triangles += mesh.index.length / 3; vertices += mesh.position.length / 3;
    nodes.push({ name, group, geometry: shared.get(mesh), materialIndices: [material], transform: { position: at, quaternion: turn, scale: [1, 1, 1] }, visible, tracks: {}, initialTracks: {} });
  }
  // the model's own movement: it opens along its real axes (parts.mjs: MOTION)
  for (const node of nodes) {
    const way = MOTION.places(node.group); if (!way) continue;
    const samples = Array.from({ length: MOTION.samples }, (unused, k) => way(k / (MOTION.samples - 1)).map((v, c) => v + node.transform.position[c]));
    node.tracks.position = motion.floats(samples.flat(), 3); node.initialTracks.position = initial.floats(samples[0], 3);
  }
  const manifest = { schema: 'studio-motion-v1', project: 'seat', coordinates: 'blender-z-up', quaternionOrder: 'xyzw', colorSpace: 'linear', sampleCount: MOTION.samples, duration: 8, buffers: {}, materials, nodes, bounds: bounds(list), camera: CAMERA, source: PROVENANCE,
    limitations: ['Sampled source poses; interpolation does not imply measured engineering time.'] };
  return { manifest, buffers: { geometry: geometry.bytes(), motion: motion.bytes(), initialMotion: initial.bytes() }, report: { nodes: nodes.length, triangles, vertices } };
}
