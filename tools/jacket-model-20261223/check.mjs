// Checks the model's package on its own decoded bytes, with the page's own motion code:
//
//   node tools/jacket-model-20261223/check.mjs [--dir DIR | --earlier] [--report FILE] [--quick]
//
// 1. the files' hashes;  2. every part is closed solids (the clear hoses are bare tubes);  3. the motion: first pose = last pose =
// the drawn one, the second half mirrors the first, the rotors make whole turns;  4. no part passes through another: triangle
// against triangle, at every sample and half way between samples, and in the closed module no piece lies hidden inside another;
// 5. the test itself finds a crossing and a hidden piece when they are put there. Exits 1 if anything fails.
//
// Faces that lie on each other in the closed module are contact, not crossing: every surface is first drawn in by SKIN mm.
// --earlier: the same for the earlier layout, which only figure 8 shows; it stands still and is not in assets/, so it is built here.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import { createSampledMotion, readBufferView } from '../../studio-motion-runtime.js';
import { moduleParts } from './parts.mjs';
import { CAMERA } from './motion.mjs';
import { makePackage, UNITS_PER_MM } from './package.mjs';

const SKIN = 0.025, option = (name) => { const i = process.argv.indexOf(name); return i < 0 ? null : process.argv[i + 1]; };
const HOME = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../assets/studio-motion/jacket-20261223');
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex'), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const rotate = ([x, y, z, w], v) => { const t = cross([x, y, z], v).map((c) => 2 * c), u = cross([x, y, z], t); return [v[0] + w * t[0] + u[0], v[1] + w * t[1] + u[1], v[2] + w * t[2] + u[2]]; };

export function readPackage(dir = HOME) {
  const names = fs.readdirSync(dir).filter((f) => /^manifest\.[0-9a-f]{16}\.json$/.test(f)); if (names.length !== 1) throw new Error(`${names.length} manifests in ${dir}`);
  return unpack(names[0], (name) => fs.readFileSync(path.join(dir, name)));
}
function unpack(name, read) {
  const bytes = read(name), manifest = JSON.parse(bytes), buffer = {}, failures = sha(bytes).startsWith(name.split('.')[1]) ? [] : ['manifest name'];
  for (const [key, b] of Object.entries(manifest.buffers)) { const packed = read(b.url), raw = gunzipSync(packed); buffer[key] = new Uint8Array(raw).buffer; if (sha(packed) !== b.sha256 || !b.url.includes(b.sha256.slice(0, 16)) || packed.length !== b.compressedBytes || raw.length !== b.byteLength) failures.push(`${key}: bytes`); }
  return { name, manifest, buffer, failures };
}
export function earlierLayout() {
  const { files, manifestName } = makePackage({ parts: moduleParts('earlier'), camera: CAMERA, still: true, source: { unitsPerMm: UNITS_PER_MM }, limitations: [] });
  return unpack(manifestName, (name) => files.find((f) => f.name === name).bytes);
}
// The page's own controller, on stand-in objects: where each node is at a progress.
export function poser({ manifest, buffer }) {
  const vector = (values) => ({ values: [...values], fromArray(a) { this.values = [...a].slice(0, this.values.length); return this; } });
  const nodes = manifest.nodes.map((n) => ({ position: vector(n.transform.position), quaternion: vector(n.transform.quaternion), scale: vector(n.transform.scale), userData: {}, updateMatrix() {} }));
  const motion = createSampledMotion({ manifest, buffer: buffer.motion, nodes, materials: [] });
  return (p) => { motion.seek(p); return nodes.map((n) => ({ p: n.position.values, q: n.quaternion.values })); };
}

// All of a part's pieces, in millimetres about its own origin, with each corner drawn in along the faces that meet there.
function partsOf({ manifest, buffer }) {
  const k = manifest.source.unitsPerMm || 0.008, parts = new Map();
  manifest.nodes.forEach((node, i) => { const g = node.geometry, read = (d) => readBufferView(buffer.geometry, d); if (!parts.has(node.part)) parts.set(node.part, { name: node.part, group: node.group, node: i, position: [], normal: [], index: [] }); const part = parts.get(node.part), base = part.position.length / 3; for (const v of read(g.position)) part.position.push(v / k); part.normal.push(...read(g.normal)); for (const v of read(g.index)) part.index.push(base + v); });
  return [...parts.values()].map((part) => {
    const { position, normal, index } = part, weld = [], ids = new Map(), faces = []; let volume = 0; const edges = new Map();
    // Corners nearer than 0.012 mm are one corner (the package stores places to about 0.005 mm).
    const at = []; for (let i = 0; i < position.length; i += 3) {
      const p = position.slice(i, i + 3), cell = p.map((v) => Math.floor(v / 0.05)); let id = -1;
      for (let c = 0; c < 27 && id < 0; c++) for (const other of ids.get([cell[0] + c % 3 - 1, cell[1] + Math.floor(c / 3) % 3 - 1, cell[2] + Math.floor(c / 9) - 1].join()) || []) if (Math.hypot(...sub(at[other], p)) < 0.012) { id = other; break; }
      if (id < 0) { id = at.length; at.push(p); faces.push([]); const key = cell.join(); if (!ids.has(key)) ids.set(key, []); ids.get(key).push(id); } weld.push(id);
    }
    for (let i = 0; i < index.length; i += 3) {
      const t = [index[i], index[i + 1], index[i + 2]], p = t.map((v) => position.slice(3 * v, 3 * v + 3)), n = cross(sub(p[1], p[0]), sub(p[2], p[0])), l = Math.hypot(...n); volume += dot(p[0], cross(p[1], p[2])) / 6;
      if (l > 1e-9) for (const v of t) { const u = n.map((c) => c / l), list = faces[weld[v]]; if (!list.some((m) => dot(m, u) > 0.9995)) list.push(u); }
      for (let c = 0; c < 3; c++) { const a = weld[t[c]], b = weld[t[(c + 1) % 3]]; if (a !== b) { const e = a < b ? `${a},${b}` : `${b},${a}`; edges.set(e, (edges.get(e) || 0) + (a < b ? 1 : -1)); } }
    }
    const inward = faces.map((list) => { const m = [0, 1, 2].map((c) => list.reduce((s, n) => s + n[c], 0)), l = Math.hypot(...m) || 1, u = m.map((c) => c / l), least = Math.max(0.3, Math.min(...list.map((n) => dot(n, u)))); return u.map((c) => -c * SKIN / least); });
    const parent = at.map((unused, i) => i), root = (i) => { while (parent[i] !== i) i = parent[i] = parent[parent[i]]; return i; }; for (let i = 0; i < index.length; i += 3) for (let c = 1; c < 3; c++) parent[root(weld[index[i + c]])] = root(weld[index[i]]);
    const pieces = [...new Set(weld.map((v) => root(v)))].map((v) => weld.indexOf(v));
    return { ...part, pieces, position: Float64Array.from(position), skin: Float64Array.from(position, (v, i) => v + inward[weld[Math.floor(i / 3)]][i % 3]), index: Uint32Array.from(index), openEdges: [...edges.values()].filter(Boolean).length, volume };
  });
}

// ---- triangles against triangles, through two trees of boxes ----
export function tree(position, index) {
  const n = index.length / 3, box = new Float64Array(6 * n);
  for (let t = 0; t < n; t++) for (let c = 0; c < 3; c++) { const a = position[3 * index[3 * t] + c], b = position[3 * index[3 * t + 1] + c], d = position[3 * index[3 * t + 2] + c]; box[6 * t + c] = Math.min(a, b, d); box[6 * t + 3 + c] = Math.max(a, b, d); }
  const build = (list) => {
    const b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]; for (const t of list) for (let c = 0; c < 3; c++) { b[c] = Math.min(b[c], box[6 * t + c]); b[3 + c] = Math.max(b[3 + c], box[6 * t + 3 + c]); }
    if (list.length <= 6) return { b, list }; const size = [0, 1, 2].map((c) => b[3 + c] - b[c]), axis = size.indexOf(Math.max(...size)), middle = list.length >> 1;
    list.sort((s, t) => box[6 * s + axis] + box[6 * s + 3 + axis] - box[6 * t + axis] - box[6 * t + 3 + axis]); return { b, kids: [build(list.slice(0, middle)), build(list.slice(middle))] };
  };
  return { root: build(Array.from({ length: n }, (unused, i) => i)), position, index };
}
function pierces(p, q, [a, b, c]) {
  const n = cross(sub(b, a), sub(c, a)), l = Math.hypot(...n); if (l < 1e-12) return false; const dp = dot(n, sub(p, a)) / l, dq = dot(n, sub(q, a)) / l; if (dp * dq > 0 || dp === dq) return false;
  const s = dp / (dp - dq), x = [0, 1, 2].map((k) => p[k] + s * (q[k] - p[k])); return [[a, b], [b, c], [c, a]].every(([u, v]) => dot(cross(sub(v, u), sub(x, u)), n) >= 0);
}
const triangle = (m, t, d) => [0, 1, 2].map((k) => { const v = 3 * m.index[3 * t + k]; return [m.position[v] + d[0], m.position[v + 1] + d[1], m.position[v + 2] + d[2]]; });
const oneSide = (T, [a, b, c]) => { const n = cross(sub(b, a), sub(c, a)), d = T.map((p) => dot(n, sub(p, a))); return (d[0] > 0 && d[1] > 0 && d[2] > 0) || (d[0] < 0 && d[1] < 0 && d[2] < 0); };
// Mesh A moved by d against mesh B: how many pairs of triangles cross, and a point where one does.
export function crossings(A, B, d) {
  const stack = [[A.root, B.root]]; let count = 0, where = null; const none = [0, 0, 0];
  while (stack.length) {
    const [a, b] = stack.pop(); let apart = false; for (let c = 0; c < 3; c++) if (a.b[c] + d[c] > b.b[3 + c] || b.b[c] > a.b[3 + c] + d[c]) { apart = true; break; } if (apart) continue;
    if (a.kids && (!b.kids || a.b[3] - a.b[0] + a.b[4] - a.b[1] + a.b[5] - a.b[2] > b.b[3] - b.b[0] + b.b[4] - b.b[1] + b.b[5] - b.b[2])) { stack.push([a.kids[0], b], [a.kids[1], b]); continue; } if (b.kids) { stack.push([a, b.kids[0]], [a, b.kids[1]]); continue; }
    for (const t of a.list) { const T = triangle(A, t, d); for (const s of b.list) { const S = triangle(B, s, none); if (!oneSide(T, S) && !oneSide(S, T) && [0, 1, 2].some((k) => pierces(T[k], T[(k + 1) % 3], S) || pierces(S[k], S[(k + 1) % 3], T))) { count++; where ||= S[0]; } } }
  }
  return { count, where };
}

// Does the straight line from p to q meet a mesh?
export function reaches(m, p, q) {
  const low = [0, 1, 2].map((c) => Math.min(p[c], q[c])), high = [0, 1, 2].map((c) => Math.max(p[c], q[c])), stack = [m.root];
  while (stack.length) { const n = stack.pop(); if ([0, 1, 2].some((c) => low[c] > n.b[3 + c] || high[c] < n.b[c])) continue; if (n.kids) stack.push(...n.kids); else for (const t of n.list) if (pierces(p, q, triangle(m, t, [0, 0, 0]))) return true; }
  return false;
}
// Is a point inside a closed mesh? Counts the faces a slanted line from it goes through.
export function inside(m, p) {
  const far = [p[0] + 913.7, p[1] + 377.3, p[2] + 211.9], stack = [m.root]; let count = 0;
  while (stack.length) { const n = stack.pop(); if (p[0] > n.b[3] || p[1] > n.b[4] || p[2] > n.b[5] || far[0] < n.b[0] || far[1] < n.b[1] || far[2] < n.b[2]) continue; if (n.kids) stack.push(...n.kids); else for (const t of n.list) if (pierces(p, far, triangle(m, t, [0, 0, 0]))) count++; }
  return count % 2 === 1;
}

// poses: how many moments of the motion to look at (the default: every sample and half way between them).
export function check({ dir = HOME, pack = readPackage(dir), quick = false, poses: wanted = 0 } = {}) {
  const failures = [...pack.failures], ok = (value, message) => { if (!value) failures.push(message); }, { manifest } = pack, k = manifest.source.unitsPerMm || 0.008, count = manifest.sampleCount, report = { package: pack.name };
  const parts = partsOf(pack), pose = poser(pack), closed = pose(0).map((n) => ({ p: [...n.p], q: [...n.q] }));
  // 2. closed solids
  for (const part of parts) if (!part.name.startsWith('Hose, ')) { ok(part.openEdges === 0, `${part.name}: ${part.openEdges} open edges`); ok(part.volume > 0, `${part.name}: inside out`); }
  report.parts = parts.length; report.triangles = parts.reduce((s, p) => s + p.index.length / 3, 0);
  // 3. motion
  const frames = Array.from({ length: count }, (unused, i) => pose(i / (count - 1)).map((n) => ({ p: [...n.p], q: [...n.q] }))), far = (a, b) => Math.hypot(...sub(a, b)) / k;
  manifest.nodes.forEach((node, i) => {
    ok(far(frames[0][i].p, node.transform.position) < 1e-3 && far(frames[count - 1][i].p, frames[0][i].p) < 1e-6, `${node.name}: first or last pose`); ok(Math.abs(Math.abs(frames[count - 1][i].q.reduce((s, v, c) => s + v * frames[0][i].q[c], 0)) - 1) < 1e-6, `${node.name}: not a whole turn`);
    for (let f = 0; f < count; f++) ok(far(frames[f][i].p, frames[count - 1 - f][i].p) < 1e-6, `${node.name}: sample ${f} is not mirrored`);
  });
  const travel = {}; parts.forEach((part) => { travel[part.group] = Math.max(travel[part.group] || 0, ...frames.map((f) => +far(f[part.node].p, frames[0][part.node].p).toFixed(1))); }); report.travelMm = travel;
  report.largestStepMm = +Math.max(...parts.flatMap((part) => frames.slice(1).map((f, i) => far(f[part.node].p, frames[i][part.node].p)))).toFixed(2);
  // 4. crossings. Everything slides without turning except the rotors, so each pair is asked once for each different offset.
  const last = wanted ? wanted - 1 : (count - 1) * (quick ? 1 : 2), looks = Array.from({ length: last + 1 }, (unused, i) => i / last), poses = looks.map((p) => pose(p).map((n) => ({ p: [...n.p], q: [...n.q] })));
  const spins = (part) => !!manifest.nodes[part.node].tracks.quaternion, place = (part, at) => { const out = new Float64Array(part.skin.length); for (let i = 0; i < out.length; i += 3) { const r = rotate(at.q, [part.skin[i], part.skin[i + 1], part.skin[i + 2]]); for (let c = 0; c < 3; c++) out[i + c] = r[c] + at.p[c] / k; } return out; };
  for (const part of parts) if (!spins(part)) part.tree = tree(place(part, closed[part.node]), part.index);
  const shift = (part, at) => sub(at[part.node].p, closed[part.node].p).map((v) => v / k), hits = [], hit = (a, b, look, r) => hits.push({ a: a.name, b: b.name, progress: +looks[look].toFixed(4), pairs: r.count, near: r.where.map((v) => +v.toFixed(1)) }); let asked = 0;
  for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) {
    const A = parts[i], B = parts[j]; if (spins(A) || spins(B)) continue; const seen = new Set();
    for (let look = 0; look < looks.length; look++) { const d = sub(shift(A, poses[look]), shift(B, poses[look])), key = d.map((v) => v.toFixed(4)).join(); if (seen.has(key)) continue; seen.add(key); asked++; const r = crossings(A.tree, B.tree, d); if (r.count) { hit(A, B, look, r); break; } }
  }
  for (const A of parts.filter(spins)) for (let look = 0; look < looks.length; look++) { const T = tree(place(A, poses[look][A.node]), A.index); for (const B of parts) { if (B === A || (spins(B) && parts.indexOf(B) < parts.indexOf(A))) continue; const S = spins(B) ? tree(place(B, poses[look][B.node]), B.index) : B.tree; asked++; const r = crossings(T, S, spins(B) ? [0, 0, 0] : shift(B, poses[look]).map((v) => -v)); if (r.count) { if (!hits.some((h) => h.a === A.name && h.b === B.name)) hit(A, B, look, r); } } }
  // One corner of every separate piece, asked against every other part (the open hoses hold their water on purpose).
  const still = parts.map((part) => part.tree || tree(place(part, closed[part.node]), part.index)), hidden = [];
  parts.forEach((A, i) => { for (const v of A.pieces) { const p = [...still[i].position.slice(3 * v, 3 * v + 3)]; parts.forEach((B, j) => { if (j !== i && !B.name.startsWith('Hose, ') && inside(still[j], p) && !hidden.some((h) => h[0] === A.name && h[1] === B.name)) hidden.push([A.name, B.name]); }); } });
  for (const [a, b] of hidden) failures.push(`${a}: a piece of it lies inside ${b}`);
  const named = (n) => parts.findIndex((p) => p.name === n), base = named('Waterblock base'), lid = named('Waterblock cover');
  if (base >= 0 && lid >= 0) { ok(crossings(still[lid], still[base], [0, 0, -0.2]).count > 0 && crossings(still[lid], still[base], [0, 0, 0]).count === 0, 'the crossing test does not work'); const c = still[base].position, i0 = still[base].index, q = [0, 1, 2].map((a) => (c[3 * i0[0] + a] + c[3 * i0[1] + a] + c[3 * i0[2] + a]) / 3); ok([-1, 1].some((s) => inside(still[base], [q[0], q[1], q[2] + s * 0.5])) && !inside(still[base], [q[0], q[1], q[2] + 400]), 'the inside test does not work'); }
  for (const h of hits) failures.push(`${h.a} crosses ${h.b} at ${h.progress} (${h.pairs} triangle pairs near ${h.near.join(', ')} mm)`);
  Object.assign(report, { looks: looks.length, pairsAsked: asked, skinMm: SKIN, crossings: hits.length, hidden: hidden.length }); return { ok: !failures.length, failures, report };
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const started = Date.now(), result = check(process.argv.includes('--earlier') ? { pack: earlierLayout(), poses: 2 } : { dir: option('--dir') || HOME, quick: process.argv.includes('--quick') }); result.report.seconds = Math.round((Date.now() - started) / 1000);
  if (option('--report')) fs.writeFileSync(option('--report'), JSON.stringify(result, null, 1) + '\n'); console.log(JSON.stringify(result, null, 1)); process.exit(result.ok ? 0 : 1);
}
