// The front end of the two racing cockpits (frame, suspension, steering, brakes): drawn elsewhere as two glTF files with moving parts, one
// near and one far. In the hall nothing of it moves, so the parts are put together by finish. The right wheel stays by itself: HOT LAP has none.
//   parts('near' | 'far') -> { 'front-end': object, 'front-end-wheel': object } in the drawn axes (x to the driver's right, y forward, z up)
//   write() -> assets/play/20270122/hall/models/front-end.glb.gz and front-end-wheel.glb.gz; { key: { triangles, bytes } }
import fs from 'node:fs'; import path from 'node:path'; import { OUT, REPO, weld, order, writeGlb } from './lib.mjs';
const FROM = process.env.FRONT || path.join(REPO, '../tmp/mk8/web'), SIZE = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 }, READ = { 5120: 'readInt8', 5121: 'readUInt8', 5122: 'readInt16LE', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }, FULL = { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 };
export const KEYS = ['front-end', 'front-end-wheel'], there = () => fs.existsSync(path.join(FROM, 'front-end-far.glb'));
export function parts(side) {
  const b = fs.readFileSync(path.join(FROM, `front-end-${side}.glb`)), n = b.readUInt32LE(12), j = JSON.parse(b.toString('utf8', 20, 20 + n)), data = b.subarray(28 + n);
  const read = (i) => { const a = j.accessors[i], v = j.bufferViews[a.bufferView], wide = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type], step = v.byteStride || wide * SIZE[a.componentType], at = (v.byteOffset || 0) + (a.byteOffset || 0), out = []; for (let k = 0; k < a.count; k++) for (let c = 0; c < wide; c++) { const x = data[READ[a.componentType]](at + k * step + c * SIZE[a.componentType]); out.push(a.normalized ? Math.max(-1, x / FULL[a.componentType]) : x); } return out; };
  const materials = j.materials.map((m) => { const p = m.pbrMetallicRoughness; return { name: 'front-end ' + m.name, kind: 'plain', color: p.baseColorFactor.slice(0, 3), rough: p.roughnessFactor ?? 1, metal: p.metallicFactor ?? 1, coat: 0 }; }), made = Object.fromEntries(KEYS.map((key) => [key, { key, P: [], N: [], m: [] }]));
  const walk = (i, shift, wheel) => { const o = j.nodes[i]; if (o.rotation || o.matrix) throw new Error('A turned part: ' + o.name); const at = shift.map((x, k) => x + (o.translation?.[k] || 0)), s = o.scale || [1, 1, 1], mine = wheel || o.name === 'wheel-right';
    if (o.mesh !== undefined) for (const p of j.meshes[o.mesh].primitives) { const P = read(p.attributes.POSITION), N = read(p.attributes.NORMAL), out = made[mine ? KEYS[1] : KEYS[0]], idx = read(p.indices); for (const v of idx) { const [x, y, z] = [0, 1, 2].map((k) => P[3 * v + k] * s[k] + at[k]), l = Math.hypot(N[3 * v], N[3 * v + 1], N[3 * v + 2]) || 1; out.P.push(-x, z, y); out.N.push(-N[3 * v] / l, N[3 * v + 2] / l, N[3 * v + 1] / l); } for (let t = 0; t < idx.length / 3; t++) out.m.push(p.material); }
    for (const c of o.children || []) walk(c, at, mine); };
  for (const i of j.scenes[j.scene || 0].nodes) walk(i, [0, 0, 0], false); return { materials, made: Object.values(made) };
}
// the far file as two more models beside the drawn ones
export function join(exhibits) {
  if (!there()) return; const { materials, made } = parts('far'), at = exhibits.materials.length; exhibits.materials.push(...materials.map((m) => m.metal > .5 ? { ...m, color: m.color.map((x) => .55 * x), bright: m.color } : m));      // bright metal mirrors mostly the dark machine; a light copy has no mirror
  for (const o of made) exhibits.objects.push({ key: o.key, name: o.key, position: Float32Array.from(o.P), vertex: Uint32Array.from(o.m.flatMap((_, t) => [3 * t, 3 * t + 1, 3 * t + 2])), normal: Float32Array.from(o.N), material: Uint16Array.from(o.m, (m) => at + m) });
}
export function write() {
  const { materials, made } = parts('near'), out = {}, r4 = (x) => Math.round(x * 1e4) / 1e4; for (const o of made) { const finishes = {}, meshes = []; for (const m of new Set(o.m)) { const P = [], N = [], name = materials[m].name.replace('front-end ', ''); o.m.forEach((q, t) => { if (q === m) { P.push(...o.P.slice(9 * t, 9 * t + 9)); N.push(...o.N.slice(9 * t, 9 * t + 9)); } }); finishes[name] = { pbrMetallicRoughness: { baseColorFactor: [...materials[m].color.map(r4), 1], metallicFactor: materials[m].metal, roughnessFactor: materials[m].rough } }; meshes.push({ name, material: name, mesh: order(weld({ P: Float32Array.from(P), N: Float32Array.from(N) })) }); }
    out[o.key] = { triangles: o.m.length, bytes: writeGlb(path.join(OUT, 'models', o.key + '.glb.gz'), meshes, finishes, .0001), meshes: meshes.length }; } return out;
}
