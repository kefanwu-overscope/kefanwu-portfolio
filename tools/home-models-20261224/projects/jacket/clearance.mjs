// Does anything run into anything while the homepage card plays?
//
//   node tools/home-models-20261224/projects/jacket/clearance.mjs [--steps 149]     exit code 1 when a part runs into another, or when a control finds nothing
//
// The card's own pose is played with the pipeline's own page/parts.js (the cut pack included), in Node; then triangle against triangle, every pair of
// parts of two bodies that have moved against each other. A pair counts from 1 mm of shared line. What is less than half there is left out (the hoses,
// which go before the pack opens). What meets as the product stands may go on meeting while it comes apart, within MEANT. The controls play the card with
// one thing wrong and must be caught.
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { gunzipSync } from 'node:zlib';
const root = new URL('../../../../', import.meta.url), three = new URL('vendor/three/0.185.0/build/three.module.js', root).href;
registerHooks({ resolve: (name, context, next) => (name === 'three' ? { url: three, format: 'module', shortCircuit: true } : next(name, context)) });
const THREE = await import(three), { createParts } = await import('../../page/parts.js'), { readBufferView } = await import(new URL('studio-motion-runtime.js', root));
const { default: card, BATTERY, HEATER, COOLING, DOOR, WORN, by } = await import('./card.mjs'), { matches } = await import('../../page/select.mjs'), { during } = await import('../../page/motion.mjs');
const steps = Number(process.argv[process.argv.indexOf('--steps') + 1]) || 149, MM = .008, LEAST = 1;
const { package: { manifest: file } } = JSON.parse(readFileSync(new URL('project.json', import.meta.url), 'utf8')), folder = new URL('.', new URL(file, root)), manifest = JSON.parse(readFileSync(new URL(file, root)));
const packed = gunzipSync(readFileSync(new URL(manifest.buffers.geometry.url, folder))), buffer = packed.buffer.slice(packed.byteOffset, packed.byteOffset + packed.byteLength);
const home = new THREE.Group(), nodes = manifest.nodes.map((node) => {
  const geometry = new THREE.BufferGeometry(); for (const name of ['position', 'normal']) geometry.setAttribute(name, new THREE.Float32BufferAttribute(readBufferView(buffer, node.geometry[name]), 3));
  geometry.setIndex([...readBufferView(buffer, node.geometry.index)]);
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial()); mesh.name = node.name; mesh.userData.group = node.group; mesh.matrixAutoUpdate = false;
  mesh.position.fromArray(node.transform.position); mesh.quaternion.fromArray(node.transform.quaternion); mesh.updateMatrix(); home.add(mesh); return mesh;
});
const parts = createParts(nodes, manifest, card.cut), seen = home.children.map((mesh, i) => { const name = i < nodes.length ? mesh.name : `${mesh.name}: door`; return { mesh, part: { name, group: mesh.userData.group, materials: [] } }; });
const BODIES = { door: DOOR, battery: BATTERY, heater: HEATER, module: COOLING, worn: WORN };
for (const one of seen) one.body = Object.keys(BODIES).find((name) => matches(BODIES[name], one.part)) || one.part.name.replace(/^(Hose|Clamp), (cool|warm).*/, '$2 hose');
// The hose lies over its outlet and collar and through the pack's and jacket's openings; the round outlets fill the pack's rims.
const MEANT = [[/^Hose, |^Clamp, /, /^Jacket trim|^Round air outlet|^Heater funnels|^Backpack/], [/^Backpack/, /^Backpack/]];

const taken = (one) => {
  const { mesh } = one, p = mesh.geometry.getAttribute('position'), w = new Float32Array(3 * p.count), v = new THREE.Vector3(), box = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(mesh.matrix); [v.x, -v.z, v.y].forEach((c, k) => { const mm = (k === 1 ? v.z : k === 2 ? -v.y : v.x) / MM; w[3 * i + k] = mm; box[k] = Math.min(box[k], mm); box[k + 3] = Math.max(box[k + 3], mm); }); }
  return { ...one, w, box, index: mesh.geometry.index.array, there: mesh.visible && (mesh.material.opacity ?? 1) > .5 };
};
const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// The line two triangles share, mm.
function shared(P, T) {
  const found = [], cut = (A, B) => {
    const e = minus(B[1], B[0]), f = minus(B[2], B[0]), n = cross(e, f), l = Math.hypot(...n); if (l < 1e-9) return;
    const d = A.map((p) => dot(n, minus(p, B[0])) / l);
    for (let k = 0; k < 3; k++) {
      const a = d[k], b = d[(k + 1) % 3]; if (a * b >= 0 || Math.abs(a) < .02 || Math.abs(b) < .02) continue;
      const q = A[k].map((v, c) => v + (A[(k + 1) % 3][c] - v) * a / (a - b)), g = minus(q, B[0]), ee = dot(e, e), ef = dot(e, f), ff = dot(f, f), ge = dot(g, e), gf = dot(g, f), m = ee * ff - ef * ef, s = (ff * ge - ef * gf) / m, t = (ee * gf - ef * ge) / m;
      if (s >= 0 && t >= 0 && s + t <= 1) found.push(q);
    }
  };
  cut(P, T); cut(T, P); return found.length > 1 ? Math.hypot(...minus(found[0], found[1])) : 0;
}
function crossing(a, b) {
  const lo = [0, 1, 2].map((k) => Math.max(a.box[k], b.box[k])), hi = [0, 1, 2].map((k) => Math.min(a.box[k + 3], b.box[k + 3])); if (lo.some((v, k) => v > hi[k])) return 0;
  const CELL = 8, near = ({ index, w }) => { const list = []; for (let i = 0; i < index.length; i += 3) { const t = [0, 1, 2].map((k) => [w[3 * index[i + k]], w[3 * index[i + k] + 1], w[3 * index[i + k] + 2]]), from = [0, 1, 2].map((k) => Math.min(t[0][k], t[1][k], t[2][k])), to = [0, 1, 2].map((k) => Math.max(t[0][k], t[1][k], t[2][k])); if (from.every((v, k) => v <= hi[k]) && to.every((v, k) => v >= lo[k])) list.push({ t, from, to }); } return list; };
  const A = near(a), B = A.length ? near(b) : []; if (!B.length) return 0;
  const grid = new Map(), cells = ({ from, to }, use) => { const f = from.map((v, k) => Math.floor(Math.max(v, lo[k]) / CELL)), t = to.map((v, k) => Math.floor(Math.min(v, hi[k]) / CELL)); for (let x = f[0]; x <= t[0]; x++) for (let y = f[1]; y <= t[1]; y++) for (let z = f[2]; z <= t[2]; z++) use(x * 4194304 + y * 2048 + z); };
  B.forEach((one, i) => cells(one, (key) => { if (!grid.has(key)) grid.set(key, []); grid.get(key).push(i); }));
  let sum = 0;
  for (const one of A) { const tried = new Set(); cells(one, (key) => { for (const i of grid.get(key) || []) { if (tried.has(i)) continue; tried.add(i); const other = B[i]; if (one.from.every((v, k) => v <= other.to[k]) && one.to.every((v, k) => v >= other.from[k])) sum += shared(one.t, other.t); } }); }
  return sum;
}
const isMeant = (a, b) => MEANT.some(([p, q]) => (p.test(a) && q.test(b)) || (p.test(b) && q.test(a)));

function walk(pose, count = steps) {
  const found = new Map(); let pairs = 0;
  parts.undo(); const first = new Map(seen.map((one) => [one.mesh, one.mesh.matrix.clone()]));
  for (let step = 1; step <= count; step++) {
    const t = step / count; parts.pose({ pose }, t);
    const moved = new Map(); for (const { mesh, body } of seen) if (!moved.has(body)) moved.set(body, mesh.matrix.clone().multiply(first.get(mesh).clone().invert()).elements.map((v) => v.toFixed(5)).join() + (/hose/.test(body) ? t : ''));
    const now = seen.map(taken).filter(({ there }) => there);
    for (let i = 0; i < now.length; i++) for (let j = i + 1; j < now.length; j++) {
      const a = now[i], b = now[j]; if (a.body === b.body || moved.get(a.body) === moved.get(b.body) || isMeant(a.part.name, b.part.name)) continue;
      if ([0, 1, 2].some((k) => a.box[k] > b.box[k + 3] || b.box[k] > a.box[k + 3])) continue;
      pairs++; const mm = crossing(a, b); if (mm < LEAST) continue;
      const key = `${a.part.name} | ${b.part.name}`, one = found.get(key) || { from: t, mm: 0 }; one.to = t; one.mm = Math.max(one.mm, mm); found.set(key, one);
    }
  }
  parts.undo(); return { found, pairs };
}
const say = ({ found }) => { for (const [key, { from, to, mm }] of found) console.log(`   ${key}   from ${from.toFixed(3)} to ${to.toFixed(3)}, ${mm.toFixed(1)} mm`); };
const played = walk(card.pose); console.log(`card: ${steps} poses, ${played.pairs} pairs of parts tried: ${played.found.size ? 'runs into something' : 'clear'}`); say(played);
// Two things wrong: the pack stays shut, and the battery is let down before it is out.
const without = (selectors) => (t, { pick }) => card.pose(t, { pick: (...chosen) => (chosen.flat() === selectors || JSON.stringify(chosen.flat()) === JSON.stringify(selectors.flat()) ? new Proxy({}, { get: (_, name, self) => () => self }) : pick(...chosen)) });
const wrong = { 'the pack kept shut': [without(DOOR), /^Backpack.*: door/], 'the battery let down in the pack': [(t, tools) => { tools.pick(BATTERY).move(by([0, -165 * during(t, 0, .2), 0])); card.pose(t, tools); }, /^Battery/] };
let missed = 0;
for (const [name, [pose, who]] of Object.entries(wrong)) { const { found } = walk(pose, 30), hit = [...found].find(([pair]) => pair.split(' | ').some((one) => who.test(one))); if (!hit) missed++; console.log(`control, ${name}: ${hit ? `caught, ${hit[0]}, ${hit[1].mm.toFixed(0)} mm` : 'NOT caught'}`); }
process.exitCode = played.found.size || missed ? 1 : 0;
