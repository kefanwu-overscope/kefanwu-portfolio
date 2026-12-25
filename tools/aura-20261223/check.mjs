// Checks the AURA package on its own decoded bytes. `check()` for the tests; run by hand it prints its report and exits 1 when something is wrong.
//
//   node tools/aura-20261223/check.mjs [--from <folder>]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import { links } from './kit.mjs';
import { FOLDER } from './build.mjs';

const STUDIO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../assets/studio-motion'), BASE = 'aura/manifest.04a5825a491acd77.json';
const TYPES = { float32: [Float32Array, 4], uint16: [Uint16Array, 2], uint8: [Uint8Array, 1] }, sha = (b) => createHash('sha256').update(b).digest('hex');
// the same steps as studio-motion-runtime.js, written again on purpose
export function decode(bytes, { byteOffset, count, itemSize = 1, componentType, decode: affine, predictor, byteOrder }) {
  const n = count * itemSize, [Type, wide] = TYPES[componentType], out = new Type(n);
  if (byteOrder === 'planar') for (let i = 0; i < n; i++) out[i] = bytes[byteOffset + i] | bytes[byteOffset + n + i] << 8; else out.set(new Type(bytes.buffer.slice(bytes.byteOffset + byteOffset, bytes.byteOffset + byteOffset + n * wide)));
  if (predictor === 'delta-component') for (let i = itemSize; i < n; i++) out[i] += out[i - itemSize];
  return affine ? Float64Array.from(out, (v, i) => affine.offset[i % itemSize] + v * affine.scale[i % itemSize]) : out;
}
// How wide the inspector's camera frames a model: its own rule (studio-inspector-camera.js), from the manifest's camera and motion bounds.
export function frameWidth({ camera: c, bounds }) {
  const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => a.map((v) => v / Math.hypot(...a));
  const look = unit(sub(c.target, c.position)), right = unit(cross(look, c.up)), up = cross(right, look), { min, max } = bounds.motion; let h = 0, v = 0;
  for (let k = 0; k < 8; k++) { const d = sub([k & 1 ? max[0] : min[0], k & 2 ? max[1] : min[1], k & 4 ? max[2] : min[2]], c.target); h = Math.max(h, Math.abs(dot(d, right))); v = Math.max(v, Math.abs(dot(d, up))); }
  return Math.max(c.orthoScale, h * 2 * 1.06, v * c.aspect * 2 * 1.06);
}
// Where the module's outline lies in its cover (3:2), as fractions from the left and from the top.
export function footprint({ camera: c }, meshes) {
  const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => a.map((v) => v / Math.hypot(...a));
  const look = unit(sub(c.target, c.position)), right = unit(cross(look, c.up)), up = cross(right, look), low = [9e9, 9e9], high = [-9e9, -9e9];
  for (const p of meshes) for (let i = 0; i < p.length; i += 3) { const d = [p[i] - c.target[0], p[i + 1] - c.target[1], p[i + 2] - c.target[2]], at = [0.5 + dot(d, right) / c.orthoScale, 0.5 - dot(d, up) / c.orthoScale * c.aspect]; for (let k = 0; k < 2; k++) { low[k] = Math.min(low[k], at[k]); high[k] = Math.max(high[k], at[k]); } }
  return { x0: low[0], x1: high[0], y0: low[1], y1: high[1] };
}
export function load(from = path.join(STUDIO, FOLDER)) {
  const files = fs.readdirSync(from), one = (start) => { const found = files.filter((f) => f.startsWith(start)); if (found.length !== 1) throw new Error(`${found.length} files start with ${start}`); return found[0]; };
  const read = (name) => fs.readFileSync(path.join(from, name)), names = { manifest: one('manifest.'), sets: one('sets-manifest.') };
  return { files, names, texts: { manifest: read(names.manifest), sets: read(names.sets) }, manifest: JSON.parse(read(names.manifest)), sets: JSON.parse(read(names.sets)), read };
}

// The pieces a decoded mesh falls into, with their volume (positive when the triangles face outward) and whether an edge of theirs is left open.
export function pieces(p, index, grid = 0.012 / 120) {
  const n = p.length / 3, up = Int32Array.from({ length: n }, (_, i) => i), root = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, seen = new Map(), out = new Map();
  for (let i = 0; i < n; i++) { const key = [0, 1, 2].map((k) => Math.round(p[3 * i + k] / grid)).join(); if (seen.has(key)) up[root(i)] = root(seen.get(key)); else seen.set(key, i); }
  const spot = Int32Array.from({ length: n }, (_, i) => root(i)); for (let t = 0; t < index.length; t += 3) for (let k = 0; k < 2; k++) up[root(index[t + k])] = root(index[t + k + 1]);
  for (let t = 0; t < index.length; t += 3) {
    const r = root(index[t]); if (!out.has(r)) out.set(r, { volume: 0, edges: new Map(), o: [0, 1, 2].map((k) => p[3 * index[t] + k]), size: 0 }); const at = out.get(r), [a, b, c] = [0, 1, 2].map((j) => [0, 1, 2].map((k) => p[3 * index[t + j] + k] - at.o[k]));
    at.volume += (a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6; at.size = Math.max(at.size, Math.hypot(...a));
    const s = [0, 1, 2].map((j) => spot[index[t + j]]); for (let j = 0; j < 3; j++) { const x = s[j], y = s[(j + 1) % 3]; if (x === y) continue; const key = x < y ? `${x},${y}` : `${y},${x}`; at.edges.set(key, (at.edges.get(key) || 0) + (x < y ? 1 : -1)); }
  }
  return [...out.values()].map(({ volume, edges, size }) => ({ volume, size, open: [...edges.values()].filter(Boolean).length > 2 }));
}

export function check(from) {
  const faults = [], need = (ok, what) => { if (!ok) faults.push(what); }, { files, names, texts, manifest, sets, read } = load(from), base = JSON.parse(fs.readFileSync(path.join(STUDIO, BASE)));
  need(files.length === 5, `${files.length} files in the folder`);
  for (const [key, text] of Object.entries(texts)) need(names[key].endsWith(`manifest.${sha(text).slice(0, 16)}.json`), `${names[key]} is not named after its bytes`);
  const buffers = {};
  for (const [key, b] of Object.entries(manifest.buffers)) { const packed = read(b.url); need(sha(packed) === b.sha256 && b.url.includes(b.sha256.slice(0, 16)) && packed.length === b.compressedBytes, `${b.url}: hash or length`); buffers[key] = gunzipSync(packed); need(buffers[key].length === b.byteLength, `${b.url}: length`); }
  need(JSON.stringify(sets.buffers) === JSON.stringify(manifest.buffers) && JSON.stringify(sets.nodes.slice(0, manifest.nodes.length)) === JSON.stringify(manifest.nodes), 'the sets manifest does not begin with the module itself');
  const seen = new Map(), mesh = (node) => { const key = node.geometry.position.byteOffset; if (!seen.has(key)) seen.set(key, { position: decode(buffers.geometry, node.geometry.position), normal: decode(buffers.geometry, node.geometry.normal), index: decode(buffers.geometry, node.geometry.index), color: node.geometry.color && decode(buffers.geometry, node.geometry.color) }); return seen.get(key); };
  let triangles = 0, all = 0, slivers = 0; const looked = new Set(), inside = [], opened = new Set(), low = [9e9, 9e9, 9e9], high = [-9e9, -9e9, -9e9], against = [];
  for (const node of sets.nodes) {
    const { position: p, normal: n, index } = mesh(node), rest = manifest.nodes.some((item) => item.name === node.name), mirroredNode = node.transform.scale.reduce((a, b) => a * b, 1) < 0;
    all += index.length / 3; if (rest) { triangles += index.length / 3; p.forEach((v, i) => { low[i % 3] = Math.min(low[i % 3], v); high[i % 3] = Math.max(high[i % 3], v); }); }
    need(p.length === n.length && index.every((i) => i < p.length / 3), `${node.name}: streams do not fit each other`);
    // (a sliver thinner than 0.02 mm can fold over when its corners are rounded to the grid: it is not looked at)
    let wrong = 0, flat = 0; for (let i = 0; i < index.length; i += 3) { const [a, b, c] = [0, 1, 2].map((k) => 3 * index[i + k]), e = [0, 1, 2].map((k) => p[b + k] - p[a + k]), f = [0, 1, 2].map((k) => p[c + k] - p[a + k]), g = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], size = Math.hypot(...g); if (size / Math.max(Math.hypot(...e), Math.hypot(...f), 1e-9) < 0.02 / 120) { flat++; continue; } const m = [0, 1, 2].map((k) => n[a + k] + n[b + k] + n[c + k]); if (g[0] * m[0] + g[1] * m[1] + g[2] * m[2] < 0) wrong++; }
    if (wrong > 0.002 * index.length / 3) against.push(`${node.name}: ${wrong} triangles face against their normals`); slivers += flat;
    // a closed piece holds its volume on the inside: turned inside out, one sees its back walls instead of its front
    if (!looked.has(node.geometry.position.byteOffset)) { looked.add(node.geometry.position.byteOffset); for (const { volume, open, size } of pieces(p, index)) { if (!open && volume < 0) inside.push(`${node.name}: a piece of ${(size * 120).toFixed(1)} mm is inside out`); if (open) opened.add(node.name); } }
    need((node.group.startsWith('second:') || node.name.startsWith('Second module: ')) === mirroredNode, `${node.name}: mirrored`);
    need(rest ? node.visible && node.framed === undefined : !node.visible && node.framed === false, `${node.name}: seen or framed at the wrong time`);
  }
  faults.push(...against, ...inside);
  need(low.every((v, k) => Math.abs(v - manifest.bounds.initial.min[k]) < 2e-4) && high.every((v, k) => Math.abs(v - manifest.bounds.initial.max[k]) < 2e-4), 'the bounds are not the meshes\'');
  // the cover: the inspector frames it exactly as wide as the camera says, and the module's outline stands in the middle, as large as the footprint the page is told (case-study.js)
  const wide = frameWidth(manifest); need(Math.abs(wide / manifest.camera.orthoScale - 1) < 1e-9, `the camera would frame it ${wide} wide`);
  const place = footprint(manifest, manifest.nodes.map((node) => mesh(node).position)); need(Math.abs(place.x0 + place.x1 - 1) < 0.004 && Math.abs(place.y0 + place.y1 - 1) < 0.004 && place.y1 - place.y0 > 0.6, `the module stands at ${JSON.stringify(place)} of its cover`);
  // motion: closed at the start, and every track as long as it says
  for (const node of manifest.nodes) for (const track of Object.values(node.tracks)) { const v = decode(buffers.motion, track); need(v.length === manifest.sampleCount * 3 && v.slice(0, 3).every((x) => x === 0), `${node.name}: its motion does not start closed`); }
  // the chains drawn whole are the chains the kit makes link by link
  const chains = {};
  for (const [kind, part, whole] of [['drive', 'inner', 'Drive chain links'], ['drive', 'outer', 'Drive chain links'], ['drive', 'pins', 'Drive chain pin ends'], ['steering', 'inner', 'Steering chain links'], ['steering', 'outer', 'Steering chain links'], ['steering', 'pins', 'Steering chain pin ends']]) {
    const loose = mesh(sets.nodes.find((x) => x.name === `Link: ${kind} chain, ${part}`)).position, drawn = mesh(manifest.nodes.find((x) => x.name === whole)).position, cell = 4e-4, grid = new Map(), at = (x, y, z) => `${x},${y},${z}`; let far = 0;
    for (let i = 0; i < drawn.length; i += 3) { const key = at(...[0, 1, 2].map((k) => Math.floor(drawn[i + k] / cell))); if (!grid.has(key)) grid.set(key, []); grid.get(key).push(i); }
    for (const m of links(kind)[part === 'inner' ? 'inner' : 'outer']) for (let i = 0; i < loose.length; i += 3) { const q = [0, 1, 2].map((k) => m[k] * loose[i] + m[4 + k] * loose[i + 1] + m[8 + k] * loose[i + 2] + m[12 + k]), c = q.map((v) => Math.floor(v / cell)); let near = cell;
      for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) for (const j of grid.get(at(c[0] + x, c[1] + y, c[2] + z)) || []) near = Math.min(near, Math.hypot(drawn[j] - q[0], drawn[j + 1] - q[1], drawn[j + 2] - q[2])); far = Math.max(far, near); }
    chains[`${kind} ${part}`] = Math.round(far * 120 * 1e4) / 1e4; need(far * 120 < 0.02, `${kind} chain, ${part}: ${(far * 120).toFixed(3)} mm from where it is drawn`);
  }
  return { faults, report: { package: `${FOLDER}/${names.manifest}`, sets: `${FOLDER}/${names.sets}`, nodes: [manifest.nodes.length, sets.nodes.length], triangles: [triangles, all], slivers, openShells: [...opened], download: Object.fromEntries(Object.entries(manifest.buffers).map(([k, b]) => [k, b.compressedBytes])), manifestBytes: [texts.manifest.length, texts.sets.length], frameWidth: Math.round(wide * 1e4) / 1e4, footprint: Object.fromEntries(Object.entries(place).map(([k, v]) => [k, Math.round(v * 1e3) / 1e3])), chainsOffMm: chains } };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { faults, report } = check(process.argv.includes('--from') ? path.resolve(process.argv[process.argv.indexOf('--from') + 1]) : undefined);
  console.log(JSON.stringify(report, null, 1)); for (const fault of faults) console.log(`WRONG  ${fault}`); process.exitCode = faults.length ? 1 : 0;
}
