// HEAVY DUTY's robot, cut from the project's own published model: the package assets/studio-motion/aura-20261223 (one front module, and its mirror image on the other side, as the tour has it) and the parts project-model-tour-aura-robot-20270113.js
// builds round it. Every visible part keeps its place, colour and finish; only triangles too small to be seen in the game go.
//   node tools/studio-play-20270119/aura-robot-bake.mjs [out folder] [report]
// Axes: x to the robot's LEFT, y up from the floor, z forward, the zero under the middle of the board; metres. Read by play/20270204/aura-robot.js.
import './three-in-node.mjs';
import fs from 'node:fs';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { MeshoptSimplifier as simplify } from '../lod/vendor/meshopt_simplifier.mjs';
const { readBufferView } = await import('../../studio-motion-runtime.js'), { place, ORIGIN, UNITS_PER_MM: MM, AXLE } = await import('../../project-model-tour-aura-kit-20261223.js'), R = await import('../../project-model-tour-aura-robot-20270113.js');
const ROOT = fileURLToPath(new URL('../../', import.meta.url)), FROM = `${ROOT}assets/studio-motion/aura-20261223/`, out = process.argv[2] || `${ROOT}assets/play/20270204/aura/`, HALF = R.TRACK / 2, MIDDLE = (R.BOARD.v[0] + R.BOARD.v[1]) / 2;
const manifest = JSON.parse(fs.readFileSync(`${FROM}manifest.e708de0bc746e3b1.json`)), raw = zlib.gunzipSync(fs.readFileSync(FROM + manifest.buffers.geometry.url)), buffer = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
// package units -> metres of the game
export const toGame = ([x, y, z]) => [-((x - ORIGIN[0]) / MM - HALF) / 1000, (z - ORIGIN[2]) / MM / 1000, ((y - ORIGIN[1]) / MM - MIDDLE) / 1000];
const turnGame = ([x, y, z]) => [-x, z, y];
// which part of the robot a thing goes with: 0 the board and all that is fast to it; 1, 2 what turns about the front left, front right steering axis; 3, 4 the wheels there; 5, 6 the rear wheels left, right
const FIXED = new Set(['top_mount', 'stepper', 'stepper_sprocket', 'idlers', 'steering_chain']), WHEEL = new Set(['wheel', 'wheel_studs', 'wheel_nuts', 'axle', 'drive_sprocket']);
const TINY = /pin ends|set screw|recesses|hole floors|Bearing seal|bearing seal|Sleeve screw|Collar set|Slot bolt nuts|Mount bolt nuts|Turntable screw nuts|Bracket inserts|Idler bearing|coupling screws|Cradle screws|Gear case screws|Stepper cover screw|Base screws|Hub set/, MOST = { 'Drive chain links': 0.003, 'Steering chain links': 0.003, 'Dish hub': 0.0011, Tyre: 0.0011, 'Wheel studs': 0.0016, 'Wheel nuts': 0.0016, 'Motor mount beads': 0.0016, 'Housing beads, motor side': 0.0016, 'Housing beads, outer side': 0.0016, '80-tooth steering sprocket': 0.0011, 'Robot board': 0.0003 };
await simplify.ready;
const P = [], N = [], C = [], I = [], report = [];
function put(name, position, index, color, material, part) {
  const count = position.length / 3, off = MOST[name] ?? 0.0015, places = new Map(), first = [], one = Uint32Array.from({ length: count }, (_, i) => { const key = [0, 1, 2].map((k) => Math.round(position[3 * i + k] * 2e5)).join(); if (!places.has(key)) { places.set(key, first.length); first.push(i); } return places.get(key); });
  const spot = Float32Array.from({ length: 3 * first.length }, (_, i) => position[3 * first[Math.floor(i / 3)] + i % 3]), faces = []; for (let i = 0; i < index.length; i += 3) { const f = [one[index[i]], one[index[i + 1]], one[index[i + 2]]]; if (f[0] !== f[1] && f[1] !== f[2] && f[2] !== f[0]) faces.push(...f); }
  const [kept] = simplify.simplify(Uint32Array.from(faces), spot, 3, 3, off, ['ErrorAbsolute', 'Prune']); report.push(`${name} ${index.length / 3}>${kept.length / 3}`);
  const flat = [], around = new Map(); for (let i = 0; i < kept.length; i += 3) { const [a, b, c] = [0, 1, 2].map((k) => spot.subarray(3 * kept[i + k], 3 * kept[i + k] + 3)), u = [0, 1, 2].map((k) => b[k] - a[k]), v = [0, 1, 2].map((k) => c[k] - a[k]); flat.push([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]); for (let k = 0; k < 3; k++) { const at = kept[i + k]; if (!around.has(at)) around.set(at, []); around.get(at).push(i / 3); } }
  const long = flat.map((f) => Math.hypot(...f) || 1e-20), near = Math.cos(36 * Math.PI / 180), now = new Map();
  for (let i = 0; i < kept.length; i++) {
    const at = kept[i], me = Math.floor(i / 3), sum = [0, 0, 0]; for (const f of around.get(at)) if (flat[f].reduce((d, x, k) => d + x * flat[me][k], 0) >= near * long[f] * long[me]) for (let k = 0; k < 3; k++) sum[k] += flat[f][k];
    const size = Math.hypot(...sum) || 1, dir = sum.map((x) => Math.round(127 * x / size)), key = `${at} ${dir.map((v) => Math.round(v / 14))}`; let to = now.get(key);
    if (to === undefined) { to = P.length / 4; now.set(key, to); P.push(spot[3 * at], spot[3 * at + 1], spot[3 * at + 2], part); N.push(...dir, Math.round(127 * material.metal)); const own = color ? [0, 1, 2].map((k) => color[3 * first[at] + k]) : [1, 1, 1]; C.push(...[0, 1, 2].map((k) => Math.round(255 * Math.sqrt(Math.min(1, material.base[k] * own[k])))), Math.round(255 * material.rough)); }
    I.push(to);
  }
}
const linear = (hex) => [1, 3, 5].map((k) => { const v = parseInt(hex.slice(k, k + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }), materialOf = (node) => { const m = manifest.materials[node.materialIndices[0]]; return { base: m.baseColor, rough: m.roughness, metal: m.metalness }; };
const still = { steer: 0, wheel: 0, slid: 0 };
for (const second of [false, true]) for (const node of manifest.nodes) {
  if (!node.visible || TINY.test(node.name)) continue; const at = readBufferView(buffer, node.geometry.position), tint = node.geometry.color && readBufferView(buffer, node.geometry.color), index = Uint32Array.from(readBufferView(buffer, node.geometry.index)), m = place(node.group, still), q = node.transform.position; if (second) for (let i = 0; i < index.length; i += 3) [index[i], index[i + 1]] = [index[i + 1], index[i]]; // (the right module is the left one's mirror image, as the tour has it)
  const points = new Float32Array(at.length); for (let i = 0; i < at.length; i += 3) { const p = [at[i] + q[0], at[i + 1] + q[1], at[i + 2] + q[2]], w = toGame(apply(m, p)); if (second) w[0] = -w[0]; points.set(w, i); }
  put(node.name, points, index, tint && tint.length === at.length ? tint : tint ? Float32Array.from({ length: at.length }, (_, i) => tint[4 * Math.floor(i / 3) + i % 3]) : null, materialOf(node), FIXED.has(node.group) ? 0 : (WHEEL.has(node.group) ? 3 : 1) + (second ? 1 : 0));
}
// the kit's own kind of move: whatever it is, it is asked for three points and the zero
function apply(m, p) { if (m.elements) { const e = m.elements; return [0, 1, 2].map((k) => e[k] * p[0] + e[4 + k] * p[1] + e[8 + k] * p[2] + e[12 + k]); } const { q = m.quaternion || [0, 0, 0, 1], p: t = m.position || [0, 0, 0] } = m, [x, y, z, w] = q, c = [y * p[2] - z * p[1] + w * p[0], z * p[0] - x * p[2] + w * p[1], x * p[1] - y * p[0] + w * p[2]]; return [p[0] + 2 * (y * c[2] - z * c[1]) + t[0], p[1] + 2 * (z * c[0] - x * c[2]) + t[1], p[2] + 2 * (x * c[1] - y * c[0]) + t[2]]; }
const nodeOf = (name) => manifest.nodes.find((n) => n.name === name);
for (const part of R.ROBOT_PARTS) {
  if (['case0', 'case1', 'strap', 'car', 'floor'].includes(part.rides)) continue; // (what the game puts on the board itself)
  const like = part.material?.like && nodeOf(part.material.like), material = like ? materialOf(like) : { base: linear(part.material.color), rough: part.material.roughness ?? 0.6, metal: part.material.metalness ?? 0 };
  if (part.of) { const node = nodeOf(part.of), at = readBufferView(buffer, node.geometry.position), points = new Float32Array(at.length), hub = R.robotAt(part.side * R.REAR, -R.WHEELBASE, AXLE), front = [ORIGIN[0] - R.FOOT * MM, ORIGIN[1], ORIGIN[2] + AXLE * MM]; for (let i = 0; i < at.length; i += 3) points.set(toGame([0, 1, 2].map((k) => at[i + k] - front[k] + hub[k])), i); put(part.of, points, Uint32Array.from(readBufferView(buffer, node.geometry.index)), null, materialOf(node), part.side < 0 ? 5 : 6); continue; }
  const { position, index, color } = part.build(), points = new Float32Array(position.length); for (let i = 0; i < position.length; i += 3) points.set(toGame([position[i], position[i + 1], position[i + 2]]), i); put(part.name, points, index, color || null, material, 0);
}
const vertices = P.length / 4, reach = P.reduce((most, x, i) => (i % 4 === 3 ? most : Math.max(most, Math.abs(x))), 0), chunks = []; let end = 0; if (vertices > 65535) throw new Error(`too many corners for 16 bits: ${vertices}`);
const lay = (array) => { const bytes = Buffer.from(array.buffer, array.byteOffset, array.byteLength), gap = (4 - end % 4) % 4; chunks.push(Buffer.alloc(gap), bytes); end += gap; const at = end; end += bytes.length; return at; };
// each number of a corner by itself, one after the other, as the step from the last: packs far smaller
const strands = (list, wide) => { const n = list.length / wide, out = []; for (let k = 0; k < wide; k++) for (let i = 0; i < n; i++) out.push(list[wide * i + k] - (i ? list[wide * (i - 1) + k] : 0)); return out; };
const box = [0, 1, 2].map((k) => { let a = 9, b = -9; for (let i = k; i < P.length; i += 4) { a = Math.min(a, P[i]); b = Math.max(b, P[i]); } return [a, b]; });
const head = Buffer.from(JSON.stringify({ vertices, triangles: I.length / 3, scale: reach / 32767, axles: { front: [HALF / 1000, AXLE / 1000, -MIDDLE / 1000], rear: [R.REAR / 1000, AXLE / 1000, (-R.WHEELBASE - MIDDLE) / 1000] }, box, position: lay(Int16Array.from(strands(P.map((x, i) => (i % 4 === 3 ? x : Math.round(32767 * x / reach))), 4))), normal: lay(Int8Array.from(strands(N, 4))), color: lay(Uint8Array.from(strands(C, 4))), index: lay(Int16Array.from(strands(I, 1))), from: manifest.buffers.geometry.sha256 }));
const pad = Buffer.alloc((4 - (4 + head.length) % 4) % 4, 32), size = Buffer.alloc(4); size.writeUInt32LE(head.length + pad.length); const packed = zlib.gzipSync(Buffer.concat([size, head, pad, ...chunks]), { level: 9 }), name = `robot.${crypto.createHash('sha256').update(packed).digest('hex').slice(0, 16)}.bin.gz`;
fs.mkdirSync(out, { recursive: true }); for (const old of fs.readdirSync(out)) if (/^robot\..*\.bin\.gz$/.test(old)) fs.unlinkSync(out + old); fs.writeFileSync(out + name, packed);
console.log(name, packed.length, 'bytes', I.length / 3, 'triangles', vertices, 'corners', JSON.stringify(box)); if (process.argv[3]) console.log(report.join('\n'));
