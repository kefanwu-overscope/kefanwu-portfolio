// node tools/studio-play-20270119/scan-rig.mjs [error]
// A light copy of the project page's LiDAR scanner for POINT CLOUD NINE: the same parts in the same finishes, fewer triangles, and few draw calls, but
// with what moves kept apart (gantry, carriage, tilt, head, lead screws, pulleys, stop cap). Belt and sleeves are left out: the scene draws them from the
// package's own motion module. Writes assets/play/20270119/scanner/rig.<hash>.bin.gz and its name into play/20270203/scan-rig-file.js.
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { createHash } from 'node:crypto'; import { fileURLToPath } from 'node:url';
import { readBufferView } from '../../studio-motion-runtime.js';
import { MeshoptSimplifier as opt } from '../lod/vendor/meshopt_simplifier.mjs';
await opt.ready;
const SITE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), PACKAGE = path.join(SITE, 'assets/studio-motion/scanner-20261223'), OUT = path.join(SITE, 'assets/play/20270119/scanner'), ERROR = Number(process.argv[2]) || 0.0075;
const manifest = JSON.parse(fs.readFileSync(path.join(PACKAGE, 'manifest.2e67cf2ce1a9782d.json'))), file = zlib.gunzipSync(fs.readFileSync(path.join(PACKAGE, manifest.buffers.geometry.url))), buffer = file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength);
const RIDES = { gantry: 'gantry', carriage: 'carriage', tilt: 'tilt', head: 'pan', screw_left: 'screw_left', screw_right: 'screw_right', pulley: 'motor_pulley', idler: 'idler', stop_cap: 'stop' };
const SKIP = /^(belt|sleeve_|back_plate_holes|stop_box_holes|supply_shade|supply_label|back_fan_ring|front_fan_ring|.*grubs)/;
const OWN = (m) => Boolean(m.finish?.film) || /^(Blue printed part|Birch plywood, face|Black printed hood)/.test(m.name); // these keep a material of their own; the rest share one that reads colour, roughness and metal from the vertices
const turned = ([x, y, z, w], [a, b, c]) => { const u = 2 * (y * c - z * b), v = 2 * (z * a - x * c), t = 2 * (x * b - y * a); return [a + w * u + y * t - z * v, b + w * v + z * u - x * t, c + w * t + x * v - y * u]; };
const fine = (name, film) => (/^foil.*_top$|^foil_[a-z]+$|^box_shell$/.test(name) ? 0.08 : /^foil.*inner/.test(name) ? 0.5 : film ? 0.25 : 1); // (the copper foil lies close on its box: a coarser copy would let the blue through)
const chunks = new Map(); let before = 0, after = 0;
for (const node of manifest.nodes) {
  if (SKIP.test(node.name)) continue;
  const pos = new Float32Array(readBufferView(buffer, node.geometry.position)), nor = new Float32Array(readBufferView(buffer, node.geometry.normal)), all = new Uint32Array(readBufferView(buffer, node.geometry.index)), t = node.transform || {}, move = t.position || [0, 0, 0], q = t.quaternion || [0, 0, 0, 1];
  if ((t.scale || [1, 1, 1]).some((v) => Math.abs(v - 1) > 1e-6)) throw new Error(`${node.name} is scaled`);
  for (let i = 0; i < pos.length; i += 3) { const p = turned(q, pos.subarray(i, i + 3)), n = turned(q, nor.subarray(i, i + 3)); for (let k = 0; k < 3; k += 1) { pos[i + k] = p[k] + move[k]; nor[i + k] = n[k]; } }
  before += all.length / 3; let index = all; const film = manifest.materials[node.materialIndices[0]].finish?.film;
  if (all.length > 90) index = opt.simplifyWithAttributes(all, pos, 3, nor, 3, [0.4, 0.4, 0.4].map((w) => w * ERROR * 6), null, 0, ERROR * fine(node.name, film), ['ErrorAbsolute'])[0];
  if (!index.length) continue; after += index.length / 3;
  const m = node.materialIndices[0], own = OWN(manifest.materials[m]), key = `${RIDES[node.group] || 'fixed'}|${own ? m : 'shared'}`, c = chunks.get(key) || chunks.set(key, { rides: RIDES[node.group] || 'fixed', own: own ? m : -1, pos: [], nor: [], index: [], ranges: [] }).get(key), map = new Map(), base = c.pos.length / 3;
  for (const v of index) { let at = map.get(v); if (at === undefined) { at = base + map.size; map.set(v, at); c.pos.push(pos[3 * v], pos[3 * v + 1], pos[3 * v + 2]); c.nor.push(nor[3 * v], nor[3 * v + 1], nor[3 * v + 2]); } c.index.push(at); }
  const last = c.ranges.at(-1); if (last && last[0] === m) last[1] += map.size; else c.ranges.push([m, map.size]);
}
// positions in 16 bits over the whole, normals in 8, indices in 16; every row is stored as differences, one channel after the other
const bytes = [], low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity]; for (const c of chunks.values()) c.pos.forEach((v, i) => { low[i % 3] = Math.min(low[i % 3], v); high[i % 3] = Math.max(high[i % 3], v); });
const size = Math.max(...high.map((v, i) => v - low[i])), head = { low, size, chunks: [], materials: {} }; let at = 0;
const put16 = (list) => { const n = list.length, out = new Uint8Array(2 * n); let p = 0; list.forEach((v, i) => { const d = (v - p) & 65535; p = v; out[i] = d & 255; out[n + i] = d >> 8; }); bytes.push(out); at += out.length; }, put8 = (list) => { const out = new Uint8Array(list.length); let p = 0; list.forEach((v, i) => { out[i] = (v - p) & 255; p = v; }); bytes.push(out); at += out.length; };
for (const c of chunks.values()) {
  const n = c.pos.length / 3; if (n > 65535) throw new Error('too many corners in one chunk'); head.chunks.push({ rides: c.rides, own: c.own, corners: n, count: c.index.length, at, ranges: c.ranges });
  for (let k = 0; k < 3; k += 1) put16(Array.from({ length: n }, (unused, i) => Math.round(65535 * (c.pos[3 * i + k] - low[k]) / size))); for (let k = 0; k < 3; k += 1) put8(Array.from({ length: n }, (unused, i) => Math.round(127 * Math.max(-1, Math.min(1, c.nor[3 * i + k]))) & 255)); put16(c.index);
  for (const [m] of c.ranges) head.materials[m] = manifest.materials[m];
}
for (const name of ['belt', 'sleeve_motor', 'sleeve_sensor']) { const m = manifest.nodes.find((n) => n.name === name).materialIndices[0]; head.materials[m] = manifest.materials[m]; head[name] = m; }
const text = Buffer.from(JSON.stringify(head)), start = Buffer.alloc(4); start.writeUInt32LE(text.length); const data = zlib.gzipSync(Buffer.concat([start, text, ...bytes]), { level: 9, mtime: 0 }), name = `rig.${createHash('sha256').update(data).digest('hex').slice(0, 16)}.bin.gz`;
fs.mkdirSync(OUT, { recursive: true }); for (const f of fs.readdirSync(OUT)) if (/^rig\./.test(f)) fs.rmSync(path.join(OUT, f)); fs.writeFileSync(path.join(OUT, name), data);
fs.writeFileSync(path.join(SITE, 'play/20270203/scan-rig-file.js'), `// Made by tools/studio-play-20270119/scan-rig.mjs: the light copy of the scanner's page model.\nexport const RIG = 'assets/play/20270119/scanner/${name}';\n`);
console.log(`${before} -> ${after} triangles, ${chunks.size} chunks, ${data.length} bytes, ${name}`); console.log([...chunks.values()].map((c) => `${c.rides}/${c.own}:${c.index.length / 3}`).join(' '));
