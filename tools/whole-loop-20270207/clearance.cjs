'use strict';
// Do the parts pass through each other? Every pair of parts that moves against each other, at every frame of the closing (60 a second) and half way between
// frames, by the site's own exact triangle test (tools/model-tour/clearance-motion.cjs, its functions taken over as they are).
//   node clearance.cjs          Pass: no pair touches that does not touch in the assembled model.
const fs = require('fs'), path = require('path'), R = require('./rig.cjs');
const text = fs.readFileSync(path.join(__dirname, '../render/site/tools/model-tour/clearance-motion.cjs'), 'utf8').replace(/\r\n/g, '\n'), a = text.indexOf('const LEAF = 4;'), b = text.indexOf('async function rigMode()');
const { buildBVH, collideAt } = new Function(`${text.slice(a, b)}; return { buildBVH, collideAt };`)();
const dir = path.join(__dirname, 'pkg/steered'), table = JSON.parse(fs.readFileSync(dir + '/model.json')), file = fs.readFileSync(dir + '/model.glb'), head = file.readUInt32LE(12), J = JSON.parse(file.subarray(20, 20 + head)), bin = 28 + head;
const read = (k) => { const c = J.accessors[k], v = J.bufferViews[c.bufferView], n = c.count * (c.type === 'VEC3' ? 3 : 1), at = bin + (v.byteOffset || 0), buf = file.buffer.slice(file.byteOffset + at, file.byteOffset + at + n * 4); return c.componentType === 5126 ? new Float32Array(buf) : new Uint32Array(buf); };
const parts = table.frames[0].parts.map((p) => { const P = J.meshes[p.mesh].primitives, q = read(P[0].attributes.POSITION), m = p.matrix, pos = new Float64Array(q.length), idx = Uint32Array.from(P.flatMap((x) => [...read(x.indices)]));
  for (let i = 0; i < q.length; i += 3) for (let c = 0; c < 3; c++) pos[i + c] = m[c] * q[i] + m[4 + c] * q[i + 1] + m[8 + c] * q[i + 2] + m[12 + c]; const out = { name: p.name, pos, wpos: pos, idx, nT: idx.length / 3 }; buildBVH(out); return out; });
const pairs = []; for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) pairs.push([parts[i], parts[j]]);
const rest = new Map(pairs.map((p) => [p, collideAt(p[0], p[1], [0, 0, 0])]));
function look(offs) { const hits = []; for (const p of pairs) { const o = offs[p[0].name], q = offs[p[1].name], d = [0, 1, 2].map((i) => q[i] - o[i]); if (Math.hypot(...d) < 1e-9) continue; const n = collideAt(p[0], p[1], d); if (n) hits.push([p, n, Math.hypot(...d) / R.MM]); } return hits; }
const N = Math.round(R.SECONDS * 120), bad = new Map(), seated = new Map(); let least = Infinity;
for (let k = 0; k <= N; k++) for (const [p, n, mm] of look(R.closing(k / N))) { const key = `${p[0].name} + ${p[1].name}`; if (!rest.get(p)) { const e = bad.get(key) || [k / N, k / N, 0, mm, 0]; e[1] = k / N; e[2] = Math.max(e[2], n); e[4] = Math.max(e[4], mm); bad.set(key, e); } else seated.set(key, Math.max(seated.get(key) || 0, n)); }
// controls: the same test must see a part that is pushed into its neighbour
const control = (name, move) => { const o = R.closing(0), back = Object.fromEntries(Object.entries(o)); for (const n of R.G[name]) back[n] = o[n].map((v, i) => v + move[i]); return look(back).filter(([p]) => !rest.get(p)).length; };
const c1 = control('s4', R.AXIS.lower.map((v) => -v * 40 * R.MM)), c2 = control('wheel', R.AXIS.upper.map((v) => -v * 90 * R.MM));
console.log(`${parts.length} parts, ${pairs.length} pairs, ${N + 1} moments; touching when assembled: ${[...rest.values()].filter(Boolean).length} pairs; of these ${seated.size} slide on each other on the way`);
console.log('controls (must be over 0):', c1, c2); console.log(bad.size ? 'NEW CONTACTS' : 'PASS: no new contact'); for (const [k, e] of bad) console.log(' ', k, `u ${e[0].toFixed(3)} to ${e[1].toFixed(3)}, ${e[2]} triangle pairs, apart by ${e[3].toFixed(2)} to ${e[4].toFixed(2)} mm`);
fs.writeFileSync(path.join(__dirname, 'out/clearance.json'), JSON.stringify({ moments: N + 1, pairs: pairs.length, controls: [c1, c2], newContacts: [...bad].map(([k, e]) => ({ pair: k, from: e[0], to: e[1], triangles: e[2] })), slidingSeats: [...seated] }, null, 1));
process.exitCode = bad.size ? 1 : 0;
// The pairs that touch when assembled are allowed to touch on the way: is one of them deeper in the other than it is at rest?
const key = (p) => `${p[0].name} + ${p[1].name}`; console.log('slide on each other: most triangle pairs on the way, against the assembled model');
for (const [k, n] of seated) { const p = pairs.find((q) => key(q) === k); console.log(`  ${n} (${rest.get(p)})  ${k}`); }
const S = pairs.filter((p) => /cross_screw|lock_nut/.test(key(p)) && /part_11|part_2[0-9]/.test(key(p)) && !/part_2[1-9].*part_2[1-9]/.test(key(p))); for (const p of S) if (rest.get(p)) console.log('touches when assembled:', key(p), rest.get(p));
// when does each screw reach the shaft, and how far is the shaft from its seat then?
const shaft = parts.find((p) => p.name === 'mat_steel_part_11'), seat = R.AXIS.lower; for (const s of ['cross_screw_upper', 'cross_screw_lower']) { const a = parts.find((p) => p.name === s), axis = R.SCREW[/upper/.test(s) ? 'upper' : 'lower'], along = (p) => { let lo = Infinity, hi = -Infinity; for (let i = 0; i < p.pos.length; i += 3) { const v = axis.reduce((t, w, c) => t + w * p.pos[i + c], 0); lo = Math.min(lo, v); hi = Math.max(hi, v); } return [lo, hi]; };
  const [lo] = along(shaft), tip = along(a)[1], deep = (tip - lo) / R.MM; for (let k = 0; k <= N; k++) { const o = R.closing(k / N), d = o[s].map((v, i) => v - o.mat_steel_part_11[i]), out = Math.hypot(...d) / R.MM; if (out < deep) { console.log(`${s}: its tip reaches the shaft's side at u ${(k / N).toFixed(3)}; the shaft is ${(Math.hypot(...o.mat_steel_part_11) / R.MM).toFixed(2)} mm from its seat then`); break; } } }
