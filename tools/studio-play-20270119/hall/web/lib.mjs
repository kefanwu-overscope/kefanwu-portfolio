// Shared by the steps of the hall's way to files: raw numbers from Blender, the palette, GLB with short attributes, the manifest.
// Axes in here are the hall's own (x across, y into the hall, z up); only writeGlb turns them to three's (x, z, -y).
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { fileURLToPath } from 'node:url';
export const HERE = path.dirname(fileURLToPath(import.meta.url)), REPO = path.resolve(HERE, '../../../..'), WORK = process.env.HALL_WORK || path.join(REPO, '../tmp/hallweb');
export const OUT = process.env.HALL_OUT || path.join(REPO, 'assets/play/20270203/hall'), RAW = path.join(WORK, 'raw');
export const ZONES = ['room', 'sign', 'entrance', 'racing', 'showpiece', 'center', 'music', 'workshop', 'pool', 'robots', 'sign-phone'];
export const layout = JSON.parse(fs.readFileSync(path.join(HERE, '../layout.json'), 'utf8'));
const TYPES = { f4: Float32Array, u4: Uint32Array, u2: Uint16Array, i4: Int32Array };

// The backpack's woven parts look lighter in the drawn hall than the colour written on them: measured there.
export const woven = (m) => (/^jk_.*(fabric|straps)$/.test(m.name) ? { ...m, color: m.color.map((x) => 1.4 * x) } : m);
// A button: a body one can see, lit by the lamps like any other, and a little light of its own (`glow`, added to what falls on it).
export const button = (m) => (m.kind === 'glow' && m.see < 1 && Math.max(...(m.body || [0])) >= .2 ? { ...m, kind: 'button', color: m.body, glow: m.color.map((c) => m.see * Math.max(...m.color) / Math.max(...m.body) * (c > .002 ? 1 : 0)) } : m);
export function readRaw(zone) {
  const j = JSON.parse(fs.readFileSync(path.join(RAW, zone + '.json'), 'utf8')), b = fs.readFileSync(path.join(RAW, zone + '.bin')), get = ([at, t, n]) => new TYPES[t](b.buffer.slice(b.byteOffset + at, b.byteOffset + at + n * TYPES[t].BYTES_PER_ELEMENT));
  for (const o of j.objects) for (const k of ['position', 'vertex', 'normal', 'material', 'uv']) if (o[k]) o[k] = get(o[k]);
  j.materials = j.materials?.map(woven); if (zone !== 'exhibits') { j.materials = j.materials?.map(button); for (const m of j.models || []) if (SEAT[m.item]) { m.matrix = seated(m); m.moved = true; } } if (zone === 'showpiece') hang(j); return j;
}
// The three lamps that light the hanging Javelin float half a metre under the ceiling in the scene: a stem and a plate for each, in the lamps' own finish.
const LAMPS = [[-1.51, 8.18], [1.51, 8.18], [0, 13.025]];
function hang(j) {
  const o = j.objects.find((x) => x.item === 'javelin-air' && x.name === 'air'), black = j.materials.findIndex((m) => /plain.*0\.012, 0\.012, 0\.013/.test(m.name)); if (!o || black < 0) throw new Error('the lamps of the Javelin are gone from the scene');
  const P = [...o.position], V = [...o.vertex], N = [...o.normal], M = [...o.material], box = (x, y, z, w, z1) => { const at = P.length / 3; for (const [i, k, h] of [[-1, -1, 0], [1, -1, 0], [1, 1, 0], [-1, 1, 0], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]]) P.push(x + i * w, y + k * w, h ? z1 : z);
    for (const [n, q] of [[[0, 0, -1], [0, 3, 2, 1]], [[0, 0, 1], [4, 5, 6, 7]], [[0, -1, 0], [0, 1, 5, 4]], [[1, 0, 0], [1, 2, 6, 5]], [[0, 1, 0], [2, 3, 7, 6]], [[-1, 0, 0], [3, 0, 4, 7]]]) for (const t of [[0, 1, 2], [0, 2, 3]]) { for (const c of t) { V.push(at + q[c]); N.push(...n); } M.push(black); } };
  for (const [x, y] of LAMPS) { box(x, y, 4.02, .009, 4.488); box(x, y, 4.486, .045, 4.5); }
  o.position = Float32Array.from(P); o.vertex = Uint32Array.from(V); o.normal = Float32Array.from(N); o.material = Uint16Array.from(M);
}
// In the scene three models reach through their display case (the robot's rollers and lift stand in the wall behind it, its tape and the seat's
// head in the front pane). They are turned about the case's middle until they fit, at their own size; AURA, as deep at every turn, is 6 % smaller.
// All three hung 2 to 6 cm over the plate of their stand: `down` sets them on it.
// turn in degrees, move along the case's depth and down in metres; the bake moves the scene's own models by the same (writeBake: `moved`)
const SEAT = { ftc: { turn: 38, move: -.08, down: .046 }, 'mk7-seat': { turn: -34, down: .024 }, aura: { scale: .935, move: -.022, down: .058 } };
function seated(m) {
  const { turn = 0, scale = 1, move = 0, down = 0 } = SEAT[m.item], L = layout.items.find((i) => i.id === m.item), [cx, cy] = L.box.center, a = turn * Math.PI / 180, b = L.turn * Math.PI / 180, c = scale * Math.cos(a), s = scale * Math.sin(a), z = m.matrix[14], [mx, my] = [-Math.sin(b) * move, Math.cos(b) * move];
  return columns(mul([[c, -s, 0, cx + mx - c * cx + s * cy], [s, c, 0, cy + my - s * cx - c * cy], [0, 0, scale, z - scale * z - down], [0, 0, 0, 1]], rows(m.matrix)));
}

// ---------------------------------------------------------------- palette: one row for each different finish of the whole hall
const r3 = (x, n = 1000) => Math.round(x * n) / n;
export const KIND = (m) => ({ printed: 'print', screen: 'screen', glass: 'glass', neon: 'neon', glow: 'glow', lit: 'lit', fan: 'beam', film: 'film', curtain: 'film', woven: 'cloth' })[m.kind] || 'paint';
export const CLOTH = 4.8, FILM = { film: { color: [.85, .88, .9], rough: .13, cover: .62 }, curtain: { color: [.80, .17, .01], rough: .16, cover: .62, flat: 1 } };      // the measure of a cloth lies in its file as a part of so many metres (its middle is 0); a clear sheet: its tint, and how much of it is milky (kept as `metal`)
const BLACKER = .6;      // black rubber: the scene's colour reads as dark grey under the hall's light
export function rowOf(m) {
  if (m.kind === 'fan') { const [, rgb, f] = /fan\(([^)]*)\)([\d.]+)/.exec(m.name); return { kind: 'neon', color: rgb.split(',').map(Number), rough: .3, metal: 0, coat: 0, see: r3(f), cast: 0 }; }      // a ray: strength and cover grow with f, it fades to its end
  if (FILM[m.kind]) { const { color, rough, cover, flat = 0 } = FILM[m.kind]; return { kind: 'paint', color, rough, metal: cover, coat: flat, see: 0 }; }
  const spec = m.kind === 'rubber' ? .2 : m.spec ?? .5, kind = KIND(m), plain = Array.isArray(m.color) ? m.color : [m.color ?? .5, m.color ?? .5, m.color ?? .5], color = m.kind === 'rubber' && Math.max(...plain) < .04 ? plain.map((x) => x * BLACKER) : plain;
  if (kind === 'neon' || kind === 'glow') return { kind, color: color.map((x) => r3(x)), rough: .3, metal: 0, coat: 0, see: r3(m.see, 100), cast: r3(kind === 'neon' ? m.cast : m.see, 100) };
  return { kind: 'paint', color: (kind === 'lit' ? m.col.map((x) => x * .5) : color).map((x) => r3(x, 2000)), rough: r3(m.rough ?? .5, 50), metal: r3(m.metal ?? 0, 10), coat: r3(m.coat ?? 0, 10), see: kind === 'lit' ? r3(m.see, 100) : 0, ...(kind === 'lit' ? { cast: r3(m.cast, 100) } : {}), ...(r3(spec, 10) !== .5 ? { spec: r3(spec, 10) } : {}) }; // spec: how much a finish that is no metal mirrors straight on, 0.5 = the usual 4 %; rubber is so finely rough that it mirrors less
}
// Finishes that get a real surface (surfaces.mjs, `touched()` in hall-materials.js): 1 the amplifiers' cloth, 2 their covering, 3 the bench's leather, 4 the black rubber of the decks.
const TOUCH = [["cloth()[('col', (0.095, 0.07, 0.045))", 1], ["rubber()[('col', (0.02, 0.019, 0.018))", 2], ["rubber()[('col', (0.012, 0.09, 0.028))", 3], ["rubber()[('rough'", 4], ['rubber()[]', 4]];
export function makePalette() {
  const rows = [], index = new Map(), key = (r) => JSON.stringify([r.kind, r.color, r.rough, r.metal, r.coat, r.see, r.cast, r.spec]);
  // HALL_ROWS=<manifest.json>: begin with its rows, so that the files of zones which are not made again keep their numbers
  if (process.env.HALL_ROWS) for (const row of JSON.parse(fs.readFileSync(process.env.HALL_ROWS, 'utf8')).palette) { index.set(key(row), rows.length); rows.push(row); }
  for (const z of ZONES) if (fs.existsSync(path.join(RAW, z + '.json'))) for (const m of JSON.parse(fs.readFileSync(path.join(RAW, z + '.json'), 'utf8')).materials.map(button)) { const k = KIND(m); if (k === 'print' || k === 'screen' || k === 'glass') continue; const r = rowOf(m), id = key(r); if (!index.has(id)) { index.set(id, rows.length); const touch = TOUCH.find(([name]) => m.name.startsWith(name))?.[1]; rows.push({ name: m.name.replace(/\.\d+$/, '').slice(0, 40), ...r, ...(touch ? { touch } : {}) }); } }
  // bike, jacket and the Javelin over the hall are drawn as the machines are: their finishes are rows too
  const x = JSON.parse(fs.readFileSync(path.join(RAW, 'exhibits.json'), 'utf8')), b = fs.readFileSync(path.join(RAW, 'exhibits.bin')); for (const o of x.objects) if (['bike', 'jacket', 'javelin'].includes(o.key)) { const [at, , n] = o.material, used = new Set(new Uint16Array(b.buffer.slice(b.byteOffset + at, b.byteOffset + at + 2 * n))); for (const i of [...used].sort((p, q) => p - q)) { const m = woven(x.materials[i]), r = rowOf(m), id = key(r); if (!index.has(id)) { index.set(id, rows.length); rows.push({ name: m.name.slice(0, 40), ...r }); } } }
  return { rows, find: (m) => index.get(key(rowOf(m))), add(row) { const id = key(row); if (!index.has(id)) { index.set(id, rows.length); rows.push(row); } return index.get(id); } };
}

// ---------------------------------------------------------------- triangles with everything at their corners -> one indexed mesh
// soup: { P, N, uv?, uv1?, mat?, light?, tint? } per corner. Corners that agree in all of it become one vertex.
export function weld(soup) {
  const n = soup.P.length / 3, map = new Map(), index = new Uint32Array(n), keep = [];
  const q = (x, s) => Math.round(x * s);
  for (let i = 0; i < n; i++) {
    let k = `${q(soup.P[3 * i], 2e4)},${q(soup.P[3 * i + 1], 2e4)},${q(soup.P[3 * i + 2], 2e4)},${q(soup.N[3 * i], 120)},${q(soup.N[3 * i + 1], 120)},${q(soup.N[3 * i + 2], 120)}`;
    if (soup.uv) k += `,${q(soup.uv[2 * i], 8192)},${q(soup.uv[2 * i + 1], 8192)}`; if (soup.uv1) k += `,${q(soup.uv1[2 * i], 16384)},${q(soup.uv1[2 * i + 1], 16384)}`;
    if (soup.mat) k += ',' + soup.mat[i]; if (soup.light) k += `,${soup.light[4 * i]},${soup.light[4 * i + 1]},${soup.light[4 * i + 2]}`; if (soup.tint) k += `,${soup.tint[4 * i]},${soup.tint[4 * i + 1]},${soup.tint[4 * i + 2]},${soup.tint[4 * i + 3]}`;
    let v = map.get(k); if (v === undefined) { v = keep.length; map.set(k, v); keep.push(i); } index[i] = v;
  }
  const pick = (a, c) => { if (!a) return undefined; const r = new a.constructor(keep.length * c); keep.forEach((i, v) => { for (let j = 0; j < c; j++) r[v * c + j] = a[i * c + j]; }); return r; };
  const I = []; for (let t = 0; t < n; t += 3) { const [a, b, c] = [index[t], index[t + 1], index[t + 2]]; if (a !== b && b !== c && a !== c) I.push(a, b, c); }
  return { count: keep.length, P: pick(soup.P, 3), N: pick(soup.N, 3), uv: pick(soup.uv, 2), uv1: pick(soup.uv1, 2), mat: pick(soup.mat, 1), light: pick(soup.light, 4), tint: pick(soup.tint, 4), index: new Uint32Array(I) };
}

// Triangles that share corners stand near each other, and vertices in the order of their use: better for the graphics card and for gzip.
export function order(m) {
  const nt = m.index.length / 3, first = new Uint32Array(m.count + 1); for (const v of m.index) first[v + 1]++; for (let v = 0; v < m.count; v++) first[v + 1] += first[v]; const fill = first.slice(), of = new Uint32Array(m.index.length); m.index.forEach((v, i) => { of[fill[v]++] = (i / 3) | 0; });
  const done = new Uint8Array(nt), out = [], queue = []; let seed = 0;
  while (out.length < nt * 3) { let t = -1; while (queue.length) { const x = queue.pop(); if (!done[x]) { t = x; break; } } if (t < 0) { while (done[seed]) seed++; t = seed; } done[t] = 1; const a = m.index.subarray(3 * t, 3 * t + 3); out.push(a[0], a[1], a[2]); for (const v of [a[0], a[1], a[2]]) for (let i = first[v]; i < first[v + 1]; i++) if (!done[of[i]]) queue.push(of[i]); if (queue.length > 4096) queue.splice(0, 2048); }
  const at = new Int32Array(m.count).fill(-1), back = []; const index = new Uint32Array(out.length); out.forEach((v, i) => { if (at[v] < 0) { at[v] = back.length; back.push(v); } index[i] = at[v]; });
  const pick = (a, c) => { if (!a) return undefined; const r = new a.constructor(back.length * c); back.forEach((v, k) => { for (let j = 0; j < c; j++) r[k * c + j] = a[v * c + j]; }); return r; };
  return { count: back.length, index, P: pick(m.P, 3), N: pick(m.N, 3), uv: pick(m.uv, 2), uv1: pick(m.uv1, 2), mat: pick(m.mat, 1), light: pick(m.light, 4), tint: pick(m.tint, 4) };
}

// ---------------------------------------------------------------- GLB: meshes = [{ name, material, mesh (from weld), axes: 'hall' | 'three' }]
// Differences in byte planes, as the site's tours keep them: project-model-tour-assets-20261221.js, unpack(), puts them back.
export function planes(a, width) {
  const n = a.length, rows = n / width, wide = a.BYTES_PER_ELEMENT === 2, out = Buffer.alloc(a.byteLength), mask = wide ? 0xffff : 0xff, half = wide ? 0x8000 : 0x80;
  for (let c = 0, at = 0; c < width; c++) for (let r = 0, last = 0; r < rows; r++, at++) { const v = a[r * width + c] & mask; let d = (v - last) & mask; if (d >= half) d -= mask + 1; last = v; const z = (d >= 0 ? 2 * d : -2 * d - 1) & mask; out[at] = z & 255; if (wide) out[at + n] = z >> 8; }
  return out;
}
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
// step: places are rounded to this many metres (a third of a millimetre near, one far): the smaller the numbers, the smaller the packed file
export function writeGlb(file, meshes, finishes = {}, step = .0003, coarse = false) {
  const g = { asset: { version: '2.0', generator: 'Project Arcade hall', extras: { packed: [] } }, extensionsUsed: ['KHR_mesh_quantization'], extensionsRequired: ['KHR_mesh_quantization'], scene: 0, scenes: [{ nodes: [] }], nodes: [], meshes: [], materials: [], accessors: [], bufferViews: [], buffers: [] }, blobs = [], packed = g.asset.extras.packed; let at = 0; const mats = new Map();
  const view = (array, type, componentType, count, normalized, extra = {}, target = 34962) => { const wide = array.BYTES_PER_ELEMENT, b = wide === 4 ? Buffer.from(array.buffer, array.byteOffset, array.byteLength) : planes(array, array.length / count), pad = (4 - b.length % 4) % 4; if (wide < 4) packed.push([g.bufferViews.length, wide, array.length / count]); g.bufferViews.push({ buffer: 0, byteOffset: at, byteLength: b.length, target }); blobs.push(b, Buffer.alloc(pad)); at += b.length + pad; g.accessors.push({ bufferView: g.bufferViews.length - 1, componentType, count, type, ...(normalized ? { normalized: true } : {}), ...extra }); return g.accessors.length - 1; };
  for (const { name, material = 'paint', mesh, axes = 'hall' } of meshes) {
    if (!mesh.index.length) continue; const n = mesh.count, turn = (a, i) => axes === 'hall' ? [a[3 * i], a[3 * i + 2], -a[3 * i + 1]] : [a[3 * i], a[3 * i + 1], a[3 * i + 2]], lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (let i = 0; i < n; i++) turn(mesh.P, i).forEach((x, k) => { lo[k] = Math.min(lo[k], x); hi[k] = Math.max(hi[k], x); });
    const s = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2], step * 65535), pos = new Uint16Array(4 * n), nor = new Int8Array(4 * n);
    for (let i = 0; i < n; i++) { turn(mesh.P, i).forEach((x, k) => { pos[4 * i + k] = Math.round((x - lo[k]) / s * 65535); }); const q = turn(mesh.N, i), l = Math.hypot(...q) || 1; q.forEach((x, k) => { nor[4 * i + k] = clamp(coarse ? Math.round(x / l * 15.875) * 8 : Math.round(x / l * 63.5) * 2, -127, 127); }); }
    const bounds = [0, 1, 2].map((k) => { let a = 65535, b = 0; for (let i = 0; i < n; i++) { a = Math.min(a, pos[4 * i + k]); b = Math.max(b, pos[4 * i + k]); } return [a, b]; }), attributes = {};
    attributes.POSITION = view(pos, 'VEC3', 5123, n, true, { min: bounds.map((b) => b[0]), max: bounds.map((b) => b[1]) }); g.bufferViews[g.accessors.at(-1).bufferView].byteStride = 8;
    attributes.NORMAL = view(nor, 'VEC3', 5120, n, true); g.bufferViews[g.accessors.at(-1).bufferView].byteStride = 4;
    // a print may be larger than its picture, which then repeats, as in the scene: such places are kept as they are (floats)
    const uv = (a) => { if (a.some((x) => x < -1e-4 || x > 1.0001)) return view(Float32Array.from(a), 'VEC2', 5126, n, false); const r = new Uint16Array(2 * n); for (let i = 0; i < 2 * n; i++) r[i] = Math.round(clamp(a[i], 0, 1) * 65535); return view(r, 'VEC2', 5123, n, true); };
    if (mesh.uv) attributes.TEXCOORD_0 = uv(mesh.uv); if (mesh.uv1) attributes.TEXCOORD_1 = uv(mesh.uv1);
    if (mesh.mat) { const r = new Uint16Array(2 * n); for (let i = 0; i < n; i++) r[2 * i] = mesh.mat[i]; attributes._MAT = view(r, 'VEC2', 5123, n, false); }
    if (mesh.light) attributes._LIGHT = view(Uint8Array.from(mesh.light), 'VEC4', 5121, n, true); if (mesh.tint) attributes.COLOR_0 = view(mesh.tint instanceof Uint16Array ? mesh.tint : Uint8Array.from(mesh.tint, (x, i) => coarse && i % 4 < 3 ? Math.min(255, (x + 1) & ~1) : x), 'VEC4', mesh.tint instanceof Uint16Array ? 5123 : 5121, n, true);
    const small = n < 65536, index = view(small ? Uint16Array.from(mesh.index) : mesh.index, 'SCALAR', small ? 5123 : 5125, mesh.index.length, false, {}, 34963);
    if (!mats.has(material)) { mats.set(material, g.materials.length); g.materials.push({ name: material, ...finishes[material] }); if (finishes[material]?.extensions) for (const x of Object.keys(finishes[material].extensions)) if (!g.extensionsUsed.includes(x)) g.extensionsUsed.push(x); }
    g.meshes.push({ name, primitives: [{ attributes, indices: index, material: mats.get(material) }] }); g.nodes.push({ name, mesh: g.meshes.length - 1, translation: lo, scale: [s, s, s] }); g.scenes[0].nodes.push(g.nodes.length - 1);
  }
  g.buffers.push({ byteLength: at }); let j = Buffer.from(JSON.stringify(g)); j = Buffer.concat([j, Buffer.alloc((4 - j.length % 4) % 4, 32)]); const head = Buffer.alloc(20), mid = Buffer.alloc(8); head.write('glTF', 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + j.length + 8 + at, 8); head.writeUInt32LE(j.length, 12); head.writeUInt32LE(0x4E4F534A, 16); mid.writeUInt32LE(at, 0); mid.writeUInt32LE(0x004E4942, 4);
  const gz = zlib.gzipSync(Buffer.concat([head, j, mid, ...blobs]), { level: 9 }); save(file, gz); return gz.length;
}
export function save(file, data) { fs.mkdirSync(path.dirname(file), { recursive: true }); const t = file + '.part'; fs.writeFileSync(t, data); for (let k = 0; ; k++) try { fs.renameSync(t, file); return; } catch (e) { if (k > 20) throw e; Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 100); } }

// ---------------------------------------------------------------- 4 x 4 matrices, rows
export const mul = (a, b) => a.map((r, i) => r.map((_, j) => r.reduce((s, _x, k) => s + a[i][k] * b[k][j], 0)));
export const rows = (colMajor) => [0, 1, 2, 3].map((i) => [0, 1, 2, 3].map((j) => colMajor[4 * j + i]));
export const columns = (m) => [0, 1, 2, 3].flatMap((j) => [0, 1, 2, 3].map((i) => m[i][j]));
export const TO_THREE = [[1, 0, 0, 0], [0, 0, 1, 0], [0, -1, 0, 0], [0, 0, 0, 1]], FROM_THREE = [[1, 0, 0, 0], [0, 0, -1, 0], [0, 1, 0, 0], [0, 0, 0, 1]];
