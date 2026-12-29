// Parts of jA/Cket's tour that run into each other: every pair of parts, at every step in which one moves against the other.
//   node tools/model-tour/jacket-tour/clearance.mjs [steps a second, default 12] [beat]
//   node tools/model-tour/jacket-tour/clearance.mjs --control: four parts moved a few millimetres on purpose, the loaded waterjet's head
//   and slats among them, and the contacts that are meant looked for; exit code 1 if the sweep misses any of them.
// Two parts that already touch or cross in the cover's pose (the CAD's own contacts: screws in their holes, hoses on their fittings) are
// left out while they stand as they do there. What is left is printed by pair, with its times and the longest line two surfaces share,
// mm. Exit code 1 if a pair is not in MEANT below. The waterjet's machine is read from its file, its joints with itself are left out; drawn
// water, air, current and chips are not solid, and what is less than half there at a moment (a part a beat has made see-through, such as the earlier air
// duct, or one that is fading) is left out for that moment.
import { gunzipSync } from 'node:zlib';
import { readdirSync, readFileSync } from 'node:fs';
const root = new URL('../../../', import.meta.url), CONTROL = process.argv.includes('--control'), [FPS = '12', ONE] = process.argv.slice(2).filter((v) => v !== '--control');
const { TOUR, RIG } = await import(new URL('project-model-tour-jacket-20270113.js', root)), { buildTimeline, channelAt } = await import(new URL('project-model-tour-20261221.js', root)), { readBufferView } = await import(new URL('studio-motion-runtime.js', root)), { U, shift } = await import(new URL('project-model-tour-jacket-kit-20261224.js', root));
const folder = new URL('assets/model-tour/jacket-whole-20270118/', root), file = (start) => readFileSync(new URL(readdirSync(folder).find((name) => name.startsWith(start)), folder));
const manifest = JSON.parse(file('manifest')), bytes = gunzipSync(file('geometry')), buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), timeline = buildTimeline(TOUR);
// What is meant to run into what: a cutter into its metal, a ring pressed into its groove, a screw's thread into its hole; the metal still to cut stands in the finished base,
// the turning spindle in its nose and head, the head on its column, and the vise's fixed jaw on its body.
const MEANT = [
  [/^(End mill|Tool holder)/, /^(Waterblock base|Base,)/], [/^Base, (still|groove)/, /^Waterblock base/], [/^Spindle sleeve/, /^Spindle/], [/^Spindle head/, /^Mill frame/], [/^Vise/, /^Vise/], [/^Seal ring/, /^(Base|Section|Waterblock)/], [/^Seal ring/, /^Seal ring/], [/^Cover screw/, /^(Cover, threaded|Section|Waterblock|Base|O-ring|Seal ring)/], [/^Section/, /^Section|^Base|^Cover, threaded/],
  // (between the two layouts the screws of what slides stand in the board, and the hoses in their grips)
  // (the plain PC cooler's hoses on its two stubs; the machine's own joints; the sheet's clamps hook under the slats they stand on)
  [/^PC cold plate/, /^PC cooler hoses/], [/^sheet-machine/, /^sheet-machine/], [/^sheet-clamps/, /^sheet-machine-slats/],
  // (the open Peltier module's inside takes the place of the package's plain filling behind a fade; its wires go on from the ends of the package's leads)
  [/^Open Peltier module/, /^Peltier module 3: (core|pellets)/],
  [/^Open Peltier module: (red|black) wire/, /^Peltier module 3 (red|black) lead/],
  // (the shank stands in its holder all the time, the two turn and move as one; their walls lie on each other, so a line is found or not by the angle it is first looked at)
  [/^End mill: shank/, /^Tool holder/],
  // (the product round the module: cloth against cloth, a hose over its outlet, its collar and under its clamps, the heater's own joints, the straps sewn to the bag)
  [/^(Jacket|Backpack|Light strips)/, /^(Jacket|Backpack|Light strips)/], [/^Hose, (cool|warm) side$/, /^(Clamp, (cool|warm) side|Jacket trim|Round air outlet|Heater funnels)/], [/^Clamp, (cool|warm) side/, /^(Jacket trim|Round air outlet|Heater funnels)/], [/^Heater/, /^Heater/],
  [/screws/, /^Backboard/], [/^Hose between layouts/, /clamps|fitting/i], [/^Backboard/, /^Backboard, wider/],
];
// --control: what is moved, by how much (mm: right, up, forward), and what it must then be found in; and pairs that meet on purpose and must be seen to.
const NUDGED = [[/^Vise jaw, moving$/, [0, 0, -9], /^(Waterblock base|Base,)/], [/^Cover, threaded/, [0, -3, 0], /^Waterblock base/], [/^sheet-machine-head$/, [0, -14, 0], /^sheet-(sheet|piece|clamps)$/], [/^sheet-machine-slats$/, [0, 6, 0], /^sheet-(sheet|piece)$/]];
const SEEN = [[/^Seal ring$/, /^Waterblock base: groove|^Base, groove/], [/^End mill$/, /^Base, still to cut/], [/^Spindle sleeve/, /^Spindle/]];
const LOOSE = /, (blue|red|hot)$|^(Air|Water|Chips|Current)\b|^sheet-(film|water|jet|under|spray|splash)/i, WATER = /^Water\b/; // (the water itself: not the waterblock, nor a hose whose name says where it leads)
// The waterjet's machine: a node of its file is a part of the tour, its points in the file's own steps (16 to 64 a millimetre: the mesh's scale).
function machine() {
  const { base, files, parts: specs } = TOUR.assets, text = readFileSync(new URL('project-model-tour-assets-20261221.js', root), 'utf8'), unpack = new Function(`return (${/export (function unpack[\s\S]*?\n\})/.exec(text)[1]})`)(); // (that module takes three from the page's import map)
  const packed = gunzipSync(readFileSync(new URL(base + files.waterjet.file, root))), glb = unpack(packed.buffer.slice(packed.byteOffset, packed.byteOffset + packed.byteLength)), view = new DataView(glb), length = view.getUint32(12, true), json = JSON.parse(new TextDecoder().decode(new Uint8Array(glb, 20, length)));
  const read = (index, width) => { const { componentType, count, bufferView, byteOffset = 0 } = json.accessors[index], from = json.bufferViews[bufferView], [get, size] = { 5122: ['getInt16', 2], 5123: ['getUint16', 2], 5125: ['getUint32', 4], 5126: ['getFloat32', 4] }[componentType], step = from.byteStride || size * width; return Float64Array.from({ length: count * width }, (unused, k) => view[get](28 + length + (from.byteOffset || 0) + byteOffset + Math.floor(k / width) * step + (k % width) * size, true)); };
  return specs.map(({ name, node }) => {
    const p = [], i = [], walk = (index, scale) => { const own = json.nodes[index]; if (own.translation || own.rotation) throw new Error(`${own.name} is moved in its file: not read here.`); const now = scale * (own.scale?.[0] || 1);
      for (const primitive of json.meshes[own.mesh]?.primitives || []) { const first = p.length / 3; for (const v of read(primitive.attributes.POSITION, 3)) p.push(v * now); for (const v of read(primitive.indices, 1)) i.push(v + first); }
      for (const child of own.children || []) walk(child, now); };
    walk(json.nodes.findIndex((item) => item.name === node), files.waterjet.scale); return { name, quaternion: [0, 0, 0, 1], p: Float32Array.from(p), i };
  });
}
// (the strips of metal over the sheet's cut are in its mesh and are drawn away behind the jet: they are not there for what comes out)
const { BRIDGE } = await import(new URL('project-model-tour-waterjet-20261223.js', root));
function whole(made) { const kind = made.attributes?.wjA; if (!kind) return made; const index = []; for (let k = 0; k < made.index.length; k += 3) if (![0, 1, 2].every((c) => kind.array[kind.size * made.index[k + c] + 2] === BRIDGE)) index.push(made.index[k], made.index[k + 1], made.index[k + 2]); return { ...made, index }; }
const parts = [
  ...manifest.nodes.map((node) => ({ name: node.name, group: node.group, position: node.transform.position, quaternion: node.transform.quaternion, p: Float32Array.from(readBufferView(buffer, node.geometry.position)), n: Float32Array.from(readBufferView(buffer, node.geometry.normal)), i: readBufferView(buffer, node.geometry.index) })),
  ...RIG.procedural.filter((spec) => !spec.instances && !LOOSE.test(spec.name)).map((spec) => { const made = spec.build ? whole(spec.build()) : null; return { name: spec.name, group: spec.group, position: [0, 0, 0], quaternion: [0, 0, 0, 1], spec, p: made?.position || new Float32Array(3 * spec.vertices), i: made?.index || spec.index() }; }),
  ...machine(),
].filter(({ name }) => !WATER.test(name));
const poseAt = (t) => RIG.pose({}, { channels: Object.fromEntries(RIG.channels.map((name) => [name, channelAt(timeline, t, name)])), t, assets: new Set(['waterjet']) });
const turned = ([x, y, z, w], a, b, c) => { const tx = 2 * (y * c - z * b), ty = 2 * (z * a - x * c), tz = 2 * (x * b - y * a); return [a + w * tx + y * tz - z * ty, b + w * ty + z * tx - x * tz, c + w * tz + x * ty - y * tx]; };
const times = ([ax, ay, az, aw], [bx, by, bz, bw]) => [aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz];
// One part's triangles in the stage's axes at a time.
// (what a beat clears is not there: a see-through part may stand in another's way)
const clearedAt = (beat, name, t) => Math.min(1, ...(beat.clear || []).filter((spec) => (spec.parts ? spec.parts.includes(name) : !spec.except?.includes(name))).map(({ out, in: back, floor = 0 }) => { const u = (w) => Math.min(1, Math.max(0, (t - w[0]) / (w[1] - w[0]))); return Math.max(floor, out ? 1 - u(out) : 0, back ? u(back) : 0); }));
function put(part, pose, beat = null, t = 0) {
  const own = RIG.transform({}, pose, part), nudge = CONTROL && NUDGED.find(([name]) => name.test(part.name)), at = own && nudge ? { ...own, position: own.position.map((v, k) => v + shift(nudge[1])[k]) } : own; part.on = Boolean(at) && at.visible !== false && (at.opacity ?? at.fade?.presence ?? 1) > 0.5 && !(beat && clearedAt(beat, part.name, t) < 0.5); if (!part.on) return;
  if (part.spec?.positions) part.spec.positions(pose, part.p, {});
  const shape = !part.spec && RIG.reshape?.[part.name], bent = shape ? shape.changed(pose) : ''; // (a hose on its way, the jacket filling)
  if (shape && bent !== part.bent) { part.bent = bent; part.rest ||= { position: Float32Array.from(part.p), normal: part.n }; if (shape.write(pose, part.p, part.rest, part.n.slice()) === false) part.p.set(part.rest.position); part.key = null; }
  const key = [...at.position, ...at.quaternion || part.quaternion].map((v) => v.toFixed(6)).join() + (at.scale || '') + (part.spec?.changed?.(pose) ?? '') + bent; part.at = at; if (part.key === key) return; part.key = key;
  const w = part.w ||= new Float32Array(part.p.length), q = at.quaternion || part.quaternion, [sx, sy, sz] = at.scale || [1, 1, 1]; part.box = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
  for (let k = 0; k < w.length; k += 3) { const v = turned(q, part.p[k] * sx, part.p[k + 1] * sy, part.p[k + 2] * sz); for (let c = 0; c < 3; c++) { const x = v[c] + at.position[c]; w[k + c] = x; if (x < part.box[c]) part.box[c] = x; if (x > part.box[c + 3]) part.box[c + 3] = x; } }
}
const relative = (a, b) => { const inverse = ([x, y, z, w]) => [-x, -y, -z, w], qa = inverse(a.at.quaternion || a.quaternion), d = turned(qa, ...b.at.position.map((v, k) => v - a.at.position[k])); return [...d, ...times(qa, b.at.quaternion || b.quaternion)].map((v) => (Math.abs(v) < 5e-6 ? 0 : v).toFixed(5)).join() + (a.spec?.positions || a.at.scale || a.bent ? a.key : '') + (b.spec?.positions || b.at.scale || b.bent ? b.key : ''); };
// The line two triangles share, in the units given; 0 when they only touch.
function shared(a, i, b, j) {
  const A = [0, 1, 2].map((k) => { const v = 3 * a.i[i + k]; return [a.w[v], a.w[v + 1], a.w[v + 2]]; }), B = [0, 1, 2].map((k) => { const v = 3 * b.i[j + k]; return [b.w[v], b.w[v + 1], b.w[v + 2]]; }), found = [];
  const cut = (P, T) => { const e = [0, 1, 2].map((c) => T[1][c] - T[0][c]), f = [0, 1, 2].map((c) => T[2][c] - T[0][c]), n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...n); if (l < 1e-14) return;
    for (let k = 0; k < 3; k++) { const p = P[k], q = P[(k + 1) % 3], dp = n.reduce((s, v, c) => s + v * (p[c] - T[0][c]), 0) / l, dq = n.reduce((s, v, c) => s + v * (q[c] - T[0][c]), 0) / l; if (dp * dq >= 0 || Math.abs(dp) < 2e-4 || Math.abs(dq) < 2e-4) continue; const u = dp / (dp - dq), x = p.map((v, c) => v + (q[c] - v) * u);
      const g = x.map((v, c) => v - T[0][c]), ee = e[0] * e[0] + e[1] * e[1] + e[2] * e[2], ef = e[0] * f[0] + e[1] * f[1] + e[2] * f[2], ff = f[0] * f[0] + f[1] * f[1] + f[2] * f[2], ge = g[0] * e[0] + g[1] * e[1] + g[2] * e[2], gf = g[0] * f[0] + g[1] * f[1] + g[2] * f[2], d = ee * ff - ef * ef, s = (ff * ge - ef * gf) / d, t = (ee * gf - ef * ge) / d; if (s >= 0 && t >= 0 && s + t <= 1) found.push(x); } };
  cut(A, B); cut(B, A); return found.length > 1 ? Math.hypot(...found[0].map((v, c) => v - found[1][c])) : 0;
}
function crossing(a, b) {
  const lo = [0, 1, 2].map((c) => Math.max(a.box[c], b.box[c])), hi = [0, 1, 2].map((c) => Math.min(a.box[c + 3], b.box[c + 3])); if (lo.some((v, c) => v > hi[c] - 1e-4)) return 0;
  const cell = 0.05, near = (part) => { const out = []; for (let i = 0; i < part.i.length; i += 3) { const box = [0, 1, 2].map((c) => { const v = [0, 1, 2].map((k) => part.w[3 * part.i[i + k] + c]); return [Math.min(...v), Math.max(...v)]; }); if (box.every(([p, q], c) => q >= lo[c] && p <= hi[c])) out.push([i, box]); } return out; };
  const A = near(a); if (!A.length) return 0; const grid = new Map();
  for (const [j, box] of near(b)) { const r = box.map(([p, q], c) => [Math.floor(Math.max(p, lo[c]) / cell), Math.floor(Math.min(q, hi[c]) / cell)]); for (let x = r[0][0]; x <= r[0][1]; x++) for (let y = r[1][0]; y <= r[1][1]; y++) for (let z = r[2][0]; z <= r[2][1]; z++) { const key = (x * 73856093) ^ (y * 19349663) ^ (z * 83492791); if (!grid.has(key)) grid.set(key, []); grid.get(key).push([j, box]); } }
  let sum = 0; for (const [i, box] of A) { const seen = new Set(), r = box.map(([p, q], c) => [Math.floor(Math.max(p, lo[c]) / cell), Math.floor(Math.min(q, hi[c]) / cell)]); for (let x = r[0][0]; x <= r[0][1]; x++) for (let y = r[1][0]; y <= r[1][1]; y++) for (let z = r[2][0]; z <= r[2][1]; z++) for (const [j, other] of grid.get((x * 73856093) ^ (y * 19349663) ^ (z * 83492791)) || []) { if (seen.has(j)) continue; seen.add(j); if (box.every(([p, q], c) => p <= other[c][1] && q >= other[c][0])) sum += shared(a, i, b, j); } }
  return sum / U;
}
const first = poseAt(0); for (const part of parts) put(part, first);
const home = new Map(), memory = new Map(), found = new Map(); let tested = 0;
for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) if (parts[i].on && parts[j].on) home.set(`${i},${j}`, relative(parts[i], parts[j]));
for (const beat of timeline.beats) { if (ONE && beat.id !== ONE) continue; for (let t = beat.start; t < beat.end; t += 1 / Number(FPS)) {
  const pose = poseAt(t); for (const part of parts) put(part, pose, beat, t - beat.start);
  for (let i = 0; i < parts.length; i++) { const a = parts[i]; if (!a.on) continue; for (let j = i + 1; j < parts.length; j++) { const b = parts[j]; if (!b.on || (a.group && a.group === b.group) || [0, 1, 2].some((c) => a.box[c] > b.box[c + 3] || b.box[c] > a.box[c + 3])) continue;
    const key = `${i},${j}`, how = relative(a, b); if (how === home.get(key)) continue; const last = memory.get(key); let mm; if (last?.how === how) mm = last.mm; else { mm = crossing(a, b); tested += 1; memory.set(key, { how, mm }); }
    if (mm < 0.4) continue; const pair = `${a.name} | ${b.name}`, entry = found.get(pair) || found.set(pair, { from: t, to: t, mm: 0, beats: new Set() }).get(pair); entry.to = t; entry.mm = Math.max(entry.mm, mm); entry.beats.add(`${beat.id} ${(t - beat.start).toFixed(1)}`); } }
} }
const isPair = (pair, p, q) => { const [a, b] = pair.split(' | '); return (p.test(a) && q.test(b)) || (p.test(b) && q.test(a)); };
if (CONTROL) {
  let missed = 0; for (const [p, q] of [...NUDGED.map(([name, , other]) => [name, other]), ...SEEN]) { const hit = [...found].find(([pair]) => isPair(pair, p, q)); if (!hit) missed += 1; console.log(hit ? `found: ${hit[0]}, ${hit[1].mm.toFixed(1)} mm, ${[...hit[1].beats][0]}` : `MISSED: ${p} in ${q}`); }
  console.log(`${NUDGED.length + SEEN.length} to be found, ${missed} missed`); process.exit(missed ? 1 : 0);
}
let bad = 0;
for (const [pair, { mm, beats }] of [...found].sort((a, b) => b[1].mm - a[1].mm)) { const meant = MEANT.some(([p, q]) => isPair(pair, p, q)); if (!meant) { bad += 1; const list = [...beats]; console.log(`${pair}: ${mm.toFixed(1)} mm, ${list[0]} to ${list.at(-1)} (${list.length} steps)`); } }
console.log(`${parts.length} parts, ${tested} poses of pairs, ${found.size} pairs meet, ${bad} not meant to`); process.exitCode = bad ? 1 : 0;
