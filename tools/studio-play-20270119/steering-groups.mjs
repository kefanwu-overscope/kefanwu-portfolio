// Which triangles of the room's steering model belong to which moving part. The room's model is merged by material, but its parts
// still follow one another; this finds where each one starts by comparing sizes with the full package, and writes the table
// play/20270204/race-steering-groups.js. Run from the repository's root: node tools/studio-play-20270119/steering-groups.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
const MODEL = 'models/room-current/steering.c18e59f203e23fd5.glb.gz', PACKAGE = 'assets/studio-motion/steering-realism-20270118/manifest.f74fe26697f0b007.json';
const bytes = gunzipSync(readFileSync(MODEL)), size = bytes.readUInt32LE(12), glb = JSON.parse(bytes.subarray(20, 20 + size)), bin = bytes.subarray(28 + size), manifest = JSON.parse(readFileSync(PACKAGE));
const TYPES = { 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, read = (k) => { const a = glb.accessors[k], v = glb.bufferViews[a.bufferView], T = TYPES[a.componentType], n = a.count * (a.type === 'VEC3' ? 3 : 1), at = (v.byteOffset || 0) + (a.byteOffset || 0); return new T(bin.buffer.slice(bin.byteOffset + at, bin.byteOffset + at + n * T.BYTES_PER_ELEMENT)); };
const groups = new Map(); for (const [g, names] of Object.entries(manifest.source.motionReport.groups)) for (const n of names) groups.set(n, g);
const boxOf = (name) => { const n = manifest.nodes.find((q) => q.name === name), d = n.geometry.position.decode, span = 65535, lo = d.offset, hi = d.offset.map((o, c) => o + d.scale[c] * span), p = n.transform.position; return { min: [lo[0] + p[0], lo[2] + p[2], -hi[1] - p[1]], max: [hi[0] + p[0], hi[2] + p[2], -lo[1] - p[1]] }; };
const NAMES = ['fixed_frame', 'wheel_and_upper_shaft', 'middle_shaft_and_yokes', 'lower_shaft_and_yoke', 'rack_and_tie_rod_ends'], table = []; let worst = 0;
glb.nodes.forEach((node, m) => glb.meshes[node.mesh].primitives.forEach((prim, p) => {
  const P = read(prim.attributes.POSITION), I = read(prim.indices), T = I.length / 3, names = node.extras.sourceNodes, low = new Float64Array(T + 1).fill(Infinity); for (let t = T - 1; t >= 0; t--) low[t] = Math.min(low[t + 1], I[3 * t], I[3 * t + 1], I[3 * t + 2]);
  const cuts = [0]; let high = -1; for (let t = 0; t < T; t++) { if (t && low[t] > high) cuts.push(t); high = Math.max(high, I[3 * t], I[3 * t + 1], I[3 * t + 2]); } cuts.push(T);
  const box = (a, b) => { const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity]; for (let k = 3 * a; k < 3 * b; k++) for (let c = 0; c < 3; c++) { const v = P[3 * I[k] + c]; min[c] = Math.min(min[c], v); max[c] = Math.max(max[c], v); } return { min, max }; }, pieces = cuts.slice(1).map((b, k) => box(cuts[k], b));
  // the best way to share the pieces out over the parts, in order: the boxes should agree
  const want = names.map(boxOf), K = pieces.length, N = names.length, join = (a, b) => ({ min: a.min.map((v, c) => Math.min(v, b.min[c])), max: a.max.map((v, c) => Math.max(v, b.max[c])) }), miss = (a, b) => { let s = 0; for (let c = 0; c < 3; c++) s += Math.abs(a.min[c] - b.min[c]) + Math.abs(a.max[c] - b.max[c]); return s; };
  const best = Array.from({ length: N + 1 }, () => new Float64Array(K + 1).fill(Infinity)), from = Array.from({ length: N + 1 }, () => new Int32Array(K + 1)); best[0][0] = 0;
  for (let n = 1; n <= N; n++) for (let e = 0; e <= K; e++) { if (best[n - 1][e] + 0.8 < best[n][e]) { best[n][e] = best[n - 1][e] + 0.8; from[n][e] = e; } let b = null; for (let s = e - 1; s >= Math.max(0, e - 260); s--) { b = b ? join(b, pieces[s]) : pieces[s]; const v = best[n - 1][s] + miss(b, want[n - 1]); if (v < best[n][e]) { best[n][e] = v; from[n][e] = s; } } }
  const ranges = []; for (let n = N, e = K; n > 0; n--) { const s = from[n][e]; if (s < e) ranges.unshift([cuts[s], cuts[e], names[n - 1]]); e = s; }
  worst = Math.max(worst, best[N][K] / Math.max(1, ranges.length)); console.log(`${m}.${p}`, node.name, `${K} pieces, ${names.length} parts, ${ranges.length} found, disagreement ${best[N][K].toFixed(3)}`);
  const row = []; for (const [a, b, name] of ranges) { const g = NAMES.indexOf(groups.get(name) || 'fixed_frame'), l = row.at(-1); if (l && l[2] === g) l[1] = b; else row.push([a, b, g]); } table.push([m, p, row]);
}));
const T = (r) => `[${r.map(([a, b, g]) => `[${a}, ${b}, ${g}]`).join(', ')}]`;
writeFileSync('play/20270204/race-steering-groups.js', `// Written by tools/studio-play-20270119/steering-groups.mjs. The room's steering model (${MODEL.split('/').pop()}): for every
// mesh and its primitive, the triangles [from, to) and the moving part they belong to (its place in PARTS).
export const MODEL = '${MODEL}';
export const PARTS = Object.freeze(${JSON.stringify(NAMES).replaceAll('"', "'").replaceAll(',', ', ')});
// The three shafts in the model's own frame (Y up): a point on each and its direction.
export const SHAFTS = Object.freeze(${JSON.stringify(manifest.source.motionReport.shaftAxes.map(({ point: [x, y, z], direction: [a, b, c] }) => ({ point: [x, z, -y], direction: [a, c, -b] }))).replaceAll('"', '')});
export const RANGES = Object.freeze([
${table.map(([m, p, row]) => `  [${m}, ${p}, ${T(row)}],`).join('\n')}
]);
`); console.log('worst disagreement for one part', worst.toFixed(3));
