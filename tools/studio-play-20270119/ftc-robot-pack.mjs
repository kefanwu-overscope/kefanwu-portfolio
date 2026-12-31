// node tools/studio-play-20270119/ftc-robot-pack.mjs
// A light copy of the project page's robot for LAST CONE STANDING: the same parts, colours and finishes with fewer triangles, twice (near: a computer; far: phones and the shadow), and few drawings:
// what does not move against each other is one mesh; colour, roughness, metal and gloss travel with the corners. The page's cone goes along. The published package is only read.
// Writes assets/play/20270204/ftc/robot-<level>.<hash>.bin.gz and the names into play/20270204/ftc-robot-file.js.
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { createHash } from 'node:crypto'; import { fileURLToPath } from 'node:url';
import { readBufferView } from '../../studio-motion-runtime.js';
import { MeshoptSimplifier as opt } from '../lod/vendor/meshopt_simplifier.mjs';
await opt.ready;
const SITE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), PACKAGE = path.join(SITE, 'assets/studio-motion/ftc-20270118'), OUT = path.join(SITE, 'assets/play/20270204/ftc'), U = 0.0031; // units of the package in a millimetre
const LEVELS = [{ name: 'near', most: 1.6 * U }, { name: 'far', most: 3 * U }]; // so far a surface may move
const manifest = JSON.parse(fs.readFileSync(path.join(PACKAGE, 'manifest.2220b71e4cebb036.json'))), file = zlib.gunzipSync(fs.readFileSync(path.join(PACKAGE, manifest.buffers.geometry.url))), buffer = file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength);
const BODY = /^(frame|motors|belts|panels|track|guard|mast|electronics|loom)$/, SKIP = /^(cone[1-5]|pole)$/;
const chunks = []; let before = 0; const after = {}, families = new Map(), GRID = 0.05 * U;
// A plate and the bevel round its holes are two parts there. Here they are joined at their corners and thinned out together, so that both give way at once.
for (const node of manifest.nodes) {
  if (SKIP.test(node.group)) continue; const ride = BODY.test(node.group) ? 'body' : node.group, kind = node.name.replace(/_edge$/, '_alloy'), pos = readBufferView(buffer, node.geometry.position), index = readBufferView(buffer, node.geometry.index);
  const f = families.get(kind) || families.set(kind, { ride, kind, m: node.materialIndices[0], pos: [], index: [], at: new Map() }).get(kind); if (!/_edge$/.test(node.name)) f.m = node.materialIndices[0]; before += index.length / 3;
  const mine = Array.from({ length: pos.length / 3 }, (_, v) => { const q = [0, 1, 2].map((k) => Math.round(pos[3 * v + k] / GRID)), key = q.join(); let at = f.at.get(key); if (at === undefined) { at = f.at.size; f.at.set(key, at); f.pos.push(...q.map((x) => x * GRID)); } return at; });
  for (let i = 0; i < index.length; i += 3) { const t = [mine[index[i]], mine[index[i + 1]], mine[index[i + 2]]]; if (t[0] !== t[1] && t[1] !== t[2] && t[2] !== t[0]) f.index.push(...t); }
}
const CREASE = Math.cos(38 * Math.PI / 180), unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
for (const level of LEVELS) {
  const rides = new Map(); after[level.name] = 0;
  for (const f of families.values()) {
    const { ride } = f, most = level.most * (ride === 'cone0' ? 0.5 : /panels|rope|label|wheel/.test(f.kind) ? 0.6 : 1), pos = Float32Array.from(f.pos), index = opt.simplify(Uint32Array.from(f.index), pos, 3, 0, most, ['ErrorAbsolute', 'Prune'])[0];
    if (!index.length) continue; after[level.name] += index.length / 3; const c = rides.get(ride) || rides.set(ride, { level: level.name, ride, pos: [], nor: [], index: [], ranges: [] }).get(ride), base = c.pos.length / 3;
    // (new normals: soft across a small angle, a sharp edge across a large one)
    const faces = [], round = new Map(); for (let i = 0; i < index.length; i += 3) { const [p, q, r] = [0, 1, 2].map((k) => [0, 1, 2].map((a) => pos[3 * index[i + k] + a])), u = q.map((x, a) => x - p[a]), v = r.map((x, a) => x - p[a]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; faces.push({ n, d: unit(n) }); for (let k = 0; k < 3; k += 1) (round.get(index[i + k]) || round.set(index[i + k], []).get(index[i + k])).push(i / 3); }
    const same = new Map(); let made = 0; index.forEach((v, i) => { const own = faces[Math.floor(i / 3)], sum = [0, 0, 0]; for (const other of round.get(v)) { const o = faces[other]; if (o.d[0] * own.d[0] + o.d[1] * own.d[1] + o.d[2] * own.d[2] > CREASE) for (let k = 0; k < 3; k += 1) sum[k] += o.n[k]; } const n = unit(sum), key = `${v} ${n.map((x) => Math.round(x * 40))}`; let at = same.get(key); if (at === undefined) { at = base + made++; same.set(key, at); c.pos.push(pos[3 * v], pos[3 * v + 1], pos[3 * v + 2]); c.nor.push(...n); } c.index.push(at); });
    const last = c.ranges.at(-1); if (last && last[0] === f.m) last[1] += made; else c.ranges.push([f.m, made]);
  }
  chunks.push(...rides.values());
}
fs.mkdirSync(OUT, { recursive: true }); for (const f of fs.readdirSync(OUT)) if (/^robot-/.test(f)) fs.rmSync(path.join(OUT, f));
const names = {}; for (const level of LEVELS) {
  const mine = chunks.filter((c) => c.level === level.name), bytes = [], low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity]; for (const c of mine) c.pos.forEach((v, i) => { low[i % 3] = Math.min(low[i % 3], v); high[i % 3] = Math.max(high[i % 3], v); });
  const size = Math.max(...high.map((v, i) => v - low[i])), head = { low, size, chunks: [], materials: {} }; let at = 0;
  const put16 = (list) => { const n = list.length, out = new Uint8Array(2 * n); let p = 0; list.forEach((v, i) => { const d = (v - p) & 65535; p = v; out[i] = d & 255; out[n + i] = d >> 8; }); bytes.push(out); at += out.length; }, put8 = (list) => { const out = new Uint8Array(list.length); let p = 0; list.forEach((v, i) => { out[i] = (v - p) & 255; p = v; }); bytes.push(out); at += out.length; };
  for (const c of mine) {
    const n = c.pos.length / 3; if (n > 65535) throw new Error(`too many corners: ${c.ride} ${n}`); head.chunks.push({ ride: c.ride, corners: n, count: c.index.length, at, ranges: c.ranges });
    for (let k = 0; k < 3; k += 1) put16(Array.from({ length: n }, (_, i) => Math.round(65535 * (c.pos[3 * i + k] - low[k]) / size))); for (let k = 0; k < 3; k += 1) put8(Array.from({ length: n }, (_, i) => Math.round(127 * Math.max(-1, Math.min(1, c.nor[3 * i + k]))) & 255)); put16(c.index);
    for (const [m] of c.ranges) { const q = manifest.materials[m]; head.materials[m] = [...q.baseColor.slice(0, 3).map((v) => +v.toFixed(4)), q.roughness, q.metalness, q.finish?.specular ?? 1]; }
  }
  const text = Buffer.from(JSON.stringify(head)), start = Buffer.alloc(4); start.writeUInt32LE(text.length); const data = zlib.gzipSync(Buffer.concat([start, text, ...bytes]), { level: 9, mtime: 0 }), name = names[level.name] = `robot-${level.name}.${createHash('sha256').update(data).digest('hex').slice(0, 16)}.bin.gz`; fs.writeFileSync(path.join(OUT, name), data);
  console.log(`${level.name}: ${before} triangles -> ${after[level.name]}, ${mine.length} chunks, ${data.length} bytes, ${name}`);
}
fs.writeFileSync(path.join(SITE, 'play/20270204/ftc-robot-file.js'), `// Made by tools/studio-play-20270119/ftc-robot-pack.mjs: the light copies of the robot's page model.\nexport const ROBOT = { near: 'assets/play/20270204/ftc/${names.near}', far: 'assets/play/20270204/ftc/${names.far}' };\n`);
