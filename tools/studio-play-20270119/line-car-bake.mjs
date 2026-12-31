// HOLD THE LINE's cars, cut from the project's own published model: near (the visitor's), far (the three others) and shade (what throws the shadow).
//   node tools/studio-play-20270119/line-car-bake.mjs <out folder>
// Every visible part keeps its place, colour and finish; only triangles too small to be seen on the track go. One file, one drawing per car: what a part is made
// of travels with its corners. Axes: x forward from the axle, y up from the floor, z to the right; metres. Read by play/20270204/line-model.js.
import fs from 'node:fs';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { readBufferView } from '../../studio-motion-runtime.js';
import { MeshoptSimplifier as simplify } from '../lod/vendor/meshopt_simplifier.mjs';
const ROOT = fileURLToPath(new URL('../../', import.meta.url)), FROM = ROOT + 'assets/studio-motion/line-follower-20270118/', out = process.argv[2] || ROOT + 'assets/play/20270119/line/';
const manifest = JSON.parse(fs.readFileSync(FROM + 'manifest.545fdff8dc612203.json')), raw = zlib.gunzipSync(fs.readFileSync(FROM + manifest.buffers.geometry.url)), buffer = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
const K = 0.144 / 2.100135, AXLE = 0.7686; // the package's units in metres, and where its rear axle is
const FINISH = { 'Black printed chassis': 1, 'Black printed ballast wing': 2, 'Silver foil battery': 3, 'Nickel hub': 4, 'Motor can': 4, 'Bright steel': 4, 'Orange printed tyre': 5, 'Breadboard holes': 6 };
const PART = (name) => (/^(tyre|hub|wheel_screws)_left/.test(name) ? 1 : /^(tyre|hub|wheel_screws)_right/.test(name) ? 2 : name === 'wing_blade' ? 3 : 0);
// what each level may lose: metres off the true surface and the parts it leaves out
const TINY = /_print|_small|holes|_marks|_red$|_blue$|usb|solder|pads|tie_|_pins|tracks|legs/;
const LEVELS = {
  near: { off: 0.00020, skip: /usb_tongue|small_ends/, extra: { wing_blade: 0.00004, tyre: 0.00010, chassis: 0.00007, battery_pack: 0.00012, motor_brass: 0.0003, signals: 0.0003, drive_right: 0.0003, drive_left: 0.0003 } },
  far: { off: 0.00095, skip: TINY, extra: { wing_blade: 0.00025, tyre: 0.0005, array: 0.0014, driver: 0.0014, motor_brass: 0.0014, wing_screws: 0.002 } },
  shade: { off: 0.0036, skip: new RegExp(`${TINY.source}|screws|brass|terminal|switch_|battery_tape|battery_label|signals|power_|drive_|links|wires|plug_tip`), extra: {} },
};
await simplify.ready;
const meshes = [], chunks = []; let end = 0;
const put = (array) => { const bytes = Buffer.from(array.buffer, array.byteOffset, array.byteLength), gap = (4 - end % 4) % 4; chunks.push(Buffer.alloc(gap), bytes); end += gap; const at = end; end += bytes.length; return at; };
for (const [level, how] of Object.entries(LEVELS)) {
  const P = [], N = [], C = [], L = [], I = []; const report = [];
  for (const node of manifest.nodes) {
    if (node.visible === false || how.skip?.test(node.name)) continue;
    const at = readBufferView(buffer, node.geometry.position), tint = node.geometry.color && readBufferView(buffer, node.geometry.color), move = node.transform?.position || [0, 0, 0], count = at.length / 3, wide = tint ? tint.length / count : 0;
    const position = new Float32Array(3 * count), index = node.geometry.index ? Uint32Array.from(readBufferView(buffer, node.geometry.index)) : Uint32Array.from({ length: count }, (_, i) => i);
    for (let i = 0; i < count; i++) { const [x, y, z] = [0, 1, 2].map((k) => at[3 * i + k] + move[k]); position.set([-(y - AXLE) * K, z * K, -x * K], 3 * i); }
    const off = Object.entries(how.extra || {}).find(([name]) => node.name.startsWith(name))?.[1] ?? how.off;
    // Corners in one place become one, so that a hard edge does not hold the shape; the edges come back from the angle between the faces.
    const places = new Map(), first = [], one = Uint32Array.from({ length: count }, (_, i) => { const key = [0, 1, 2].map((k) => Math.round(position[3 * i + k] * 4e5)).join(); if (!places.has(key)) { places.set(key, first.length); first.push(i); } return places.get(key); });
    const spot = Float32Array.from({ length: 3 * first.length }, (_, i) => position[3 * first[Math.floor(i / 3)] + i % 3]), faces = []; for (let i = 0; i < index.length; i += 3) { const f = [one[index[i]], one[index[i + 1]], one[index[i + 2]]]; if (f[0] !== f[1] && f[1] !== f[2] && f[2] !== f[0]) faces.push(...f); }
    const [kept] = simplify.simplify(Uint32Array.from(faces), spot, 3, 3, off, ['ErrorAbsolute', ...(level === 'near' ? [] : ['Prune'])]);
    report.push(`${node.name} ${index.length / 3}>${kept.length / 3}`);
    const material = manifest.materials[(node.materialIndices || [0])[0]], base = material.baseColor, code = PART(node.name) * 16 + (FINISH[material.name] || 0), look = [material.roughness, material.metalness, material.finish?.specular ?? 1].map((x) => Math.round(255 * x));
    const flat = [], around = new Map(); // each face's direction (as long as its area), and the faces at each corner
    for (let i = 0; i < kept.length; i += 3) { const [a, b, c] = [0, 1, 2].map((k) => spot.subarray(3 * kept[i + k], 3 * kept[i + k] + 3)), u = [0, 1, 2].map((k) => b[k] - a[k]), v = [0, 1, 2].map((k) => c[k] - a[k]); flat.push([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]); for (let k = 0; k < 3; k++) { const at = kept[i + k]; if (!around.has(at)) around.set(at, []); around.get(at).push(i / 3); } }
    const long = flat.map((f) => Math.hypot(...f) || 1e-20), near = Math.cos((how.crease ?? 38) * Math.PI / 180), now = new Map();
    for (let i = 0; i < kept.length; i++) {
      const at = kept[i], me = Math.floor(i / 3), sum = [0, 0, 0]; for (const f of around.get(at)) if (flat[f].reduce((d, x, k) => d + x * flat[me][k], 0) >= near * long[f] * long[me]) for (let k = 0; k < 3; k++) sum[k] += flat[f][k];
      const size = Math.hypot(...sum) || 1, dir = sum.map((x) => Math.round(127 * x / size)), key = `${at} ${dir}`; let to = now.get(key);
      if (to === undefined) { to = P.length / 4; now.set(key, to); P.push(spot[3 * at], spot[3 * at + 1], spot[3 * at + 2], 0); N.push(...dir, 0); const own = tint ? [0, 1, 2].map((k) => tint[wide * first[at] + k]) : [1, 1, 1]; C.push(...[0, 1, 2].map((k) => Math.round(255 * Math.sqrt(Math.min(1, base[k] * own[k])))), 255); L.push(...look, code); }
      I.push(to);
    }
  }
  const vertices = P.length / 4, reach = P.reduce((most, x) => Math.max(most, Math.abs(x)), 0); if (vertices > 65535) throw new Error('too many corners for 16 bits');
  const position = Int16Array.from(P, (x) => Math.round(32767 * x / reach));
  meshes.push({ name: level, vertices, triangles: I.length / 3, scale: reach / 32767, position: put(position), normal: put(Int8Array.from(N)), color: put(Uint8Array.from(C)), look: put(Uint8Array.from(L)), index: put(Uint16Array.from(I)) });
  console.log(level, I.length / 3, 'triangles', vertices, 'corners;', process.argv[3] ? report.join(', ') : '');
}
const head = Buffer.from(JSON.stringify({ meshes, from: manifest.buffers.geometry.sha256 })), pad = Buffer.alloc((4 - (4 + head.length) % 4) % 4, 32), size = Buffer.alloc(4); size.writeUInt32LE(head.length + pad.length);
const whole = Buffer.concat([size, head, pad, ...chunks]), packed = zlib.gzipSync(whole, { level: 9 }), name = `cars.${crypto.createHash('sha256').update(packed).digest('hex').slice(0, 16)}.bin.gz`;
fs.mkdirSync(out, { recursive: true }); for (const old of fs.readdirSync(out)) if (/^cars\..*\.bin\.gz$/.test(old)) fs.unlinkSync(out + old); fs.writeFileSync(out + name, packed); console.log(name, packed.length, 'bytes');
