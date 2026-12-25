// Checks of the front brake's package and of its two kits, on their own decoded bytes:
//
//   node tools/brake-front-20261223/check.mjs [--in <a trial build's folder>] [report.json]
//
// 1. files: names, hashes, what the two modules ask for;  2. meshes: every part closed and the right way out;  3. the disc: its
// thickness, size, holes and waves, and the same in the package and in the versions' file;  4. the view: opened, every part stays
// inside the published camera's picture;  5. contact, triangle by triangle: as it stands, opening along the axle, the caliper lifted
// off the rim, the pads closing, a full turn of the disc between them, and the grinder through all of its passes. Exits 1 if anything
// differs from what is expected.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { FILE as VERSIONS_FILE, PACKAGE, ROTOR_VERSIONS } from '../../project-model-tour-brake-rotor-20261223.js';
import { contactAt, FILE as GRINDER_FILE, PASSES, surfaceGrinder } from '../../project-model-tour-surface-grinder-20261223.js';
import { createSampledMotion, readBufferView } from '../../studio-motion-runtime.js';
import { OUTSIDE, THICKNESS, VERSIONS } from './outlines.mjs';
import { CALIPER, CAMERA, CENTRE, OPEN, PAD, share, UNITS_PER_MM } from './parts.mjs';
import { cross, dot, minus, unit } from './solids.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex'), own = (bytes) => new Uint8Array(bytes).buffer; // (a buffer of its own, from byte 0)
const round = (v, digits = 4) => +v.toFixed(digits);

// ---- reading ----
// The package, its meshes in millimetres about the disc's middle, in the model's axes.
export function readPackage(file) {
  const bytes = fs.readFileSync(file), manifest = JSON.parse(bytes), buffer = {};
  for (const [key, b] of Object.entries(manifest.buffers)) {
    const packed = fs.readFileSync(path.join(path.dirname(file), b.url)); buffer[key] = own(gunzipSync(packed));
    if (sha(packed) !== b.sha256 || packed.length !== b.compressedBytes || buffer[key].byteLength !== b.byteLength || !b.url.includes(b.sha256.slice(0, 16))) throw new Error(`${key}: bytes`);
  }
  const parts = manifest.nodes.map((node) => {
    const read = (k) => readBufferView(buffer.geometry, node.geometry[k]), { position: at, quaternion } = node.transform, position = Float64Array.from(read('position'));
    for (let i = 0; i < position.length; i += 3) { const p = rotate(quaternion, position.subarray(i, i + 3)); for (let c = 0; c < 3; c++) position[i + c] = (p[c] + at[c] - CENTRE[c]) / UNITS_PER_MM; }
    return { name: node.name, group: node.group, position, index: read('index') };
  });
  return { manifest, buffer, sha256: sha(bytes), parts };
}
// How far each part has gone, mm, when the page's own player seeks to a place in the movement.
function playedBy({ manifest, buffer }, initial = false) {
  const vector = (values) => ({ values: [...values], fromArray(a) { this.values = [...a].slice(0, 3); return this; } }), nodes = manifest.nodes.map((n) => ({ position: vector(n.transform.position), userData: {}, updateMatrix() {} }));
  const motion = createSampledMotion({ manifest, buffer: initial ? buffer.initialMotion : buffer.motion, nodes, materials: [], initial });
  return (progress) => { motion.seek(progress); return nodes.map((n, i) => n.position.values.map((v, c) => (v - manifest.nodes[i].transform.position[c]) / UNITS_PER_MM)); };
}
// A kit's file, put back the way the tour's loader does it (project-model-tour-assets-20261221.js): { node: { position, index } }, mm.
export function readKit(file) {
  const raw = gunzipSync(fs.readFileSync(file)), length = raw.readUInt32LE(12), json = JSON.parse(raw.toString('latin1', 20, 20 + length)), body = raw.subarray(28 + length), views = [];
  for (const [v, size, width] of json.asset.extras.packed) {
    const { byteOffset, byteLength } = json.bufferViews[v], count = byteLength / size, rows = count / width, numbers = new Int32Array(count);
    for (let c = 0; c < width; c++) for (let r = 0, last = 0; r < rows; r++) { const at = byteOffset + c * rows + r, z = body[at] | (size === 2 ? body[at + count] << 8 : 0); last = (last + ((z >>> 1) ^ -(z & 1))) & 0xffff; numbers[r * width + c] = last; }
    views[v] = { numbers, width };
  }
  const out = {};
  // (a kit's parts are the scene's own nodes, or lie one deeper, under its name; a part's meshes may too)
  const meshesOf = (n, s = [1, 1, 1], t = [0, 0, 0]) => { const { mesh, scale = [1, 1, 1], translation = [0, 0, 0], rotation, children = [] } = json.nodes[n]; if (rotation) throw new Error(`${file}: a turned node`); const at = translation.map((v, c) => t[c] + v * s[c]), by = scale.map((v, c) => v * s[c]); return [...(mesh === undefined ? [] : [{ mesh, scale: by, translation: at }]), ...children.flatMap((child) => meshesOf(child, by, at))]; };
  let top = json.scenes[0].nodes; if (top.length === 1 && json.nodes[top[0]].children.every((n) => json.nodes[n].children)) top = json.nodes[top[0]].children;
  for (const n of top) {
    const { name } = json.nodes[n], position = [], index = [], materials = [];
    for (const { mesh, scale, translation } of meshesOf(n)) {
      const p = json.meshes[mesh].primitives[0], at = views[json.accessors[p.attributes.POSITION].bufferView], signed = json.accessors[p.attributes.POSITION].componentType === 5122, base = position.length / 3;
      for (let i = 0; i < at.numbers.length; i += 4) for (let c = 0; c < 3; c++) { const v = at.numbers[i + c]; position.push((signed && v > 32767 ? v - 65536 : v) * scale[c] + translation[c]); }
      for (const i of views[json.accessors[p.indices].bufferView].numbers) index.push(base + i);
      materials.push({ name: json.materials[p.material].name, triangles: json.accessors[p.indices].count / 3 });
    }
    out[name] = { name, position: Float64Array.from(position), index, materials };
  }
  return out;
}

// ---- meshes ----
// Open or wrongly turned sides of a mesh whose points are joined where they stand within `near` mm (0: a closed solid), its volume in mm3.
export function closed({ position, index }, near = 0.006) {
  const cells = new Map(), weld = [], seen = [], edges = new Map(), cell = (v) => Math.floor(v / (4 * near)); let volume = 0;
  for (let i = 0; i < position.length; i += 3) {
    const p = [position[i], position[i + 1], position[i + 2]], at = p.map(cell); let found = -1;
    for (let k = 0; k < 27 && found < 0; k++) for (const j of cells.get(`${at[0] + k % 3 - 1},${at[1] + Math.floor(k / 3) % 3 - 1},${at[2] + Math.floor(k / 9) - 1}`) || []) if (Math.hypot(...minus(seen[j], p)) <= near) { found = j; break; }
    if (found < 0) { found = seen.push(p) - 1; const key = at.join(); if (!cells.has(key)) cells.set(key, []); cells.get(key).push(found); }
    weld.push(found);
  }
  for (let i = 0; i < index.length; i += 3) {
    const t = [index[i], index[i + 1], index[i + 2]], p = t.map((v) => [position[3 * v], position[3 * v + 1], position[3 * v + 2]]);
    volume += dot(p[0], cross(p[1], p[2])) / 6;
    for (let k = 0; k < 3; k++) { const a = weld[t[k]], b = weld[t[(k + 1) % 3]]; if (a !== b) { const e = a < b ? `${a},${b}` : `${b},${a}`; edges.set(e, (edges.get(e) || 0) + (a < b ? 1 : -1)); } }
  }
  return { openSides: [...edges.values()].filter(Boolean).length, volumeMm3: round(volume, 1) };
}
export const joined = (name, group, list) => { const position = [], index = []; for (const m of list) { const base = position.length / 3; for (const v of m.position) position.push(v); for (const i of m.index) index.push(base + i); } return { name, group, position: Float64Array.from(position), index }; };
function boxOf(position) {
  const b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  for (let i = 0; i < position.length; i += 3) for (let c = 0; c < 3; c++) { const v = position[i + c]; if (v < b[c]) b[c] = v; if (v > b[3 + c]) b[3 + c] = v; }
  return b;
}

// ---- places: { p, q, s } ----
function rotate([x, y, z, w], v) { const t = cross([x, y, z], v).map((c) => 2 * c), u = cross([x, y, z], t); return [v[0] + w * t[0] + u[0], v[1] + w * t[1] + u[1], v[2] + w * t[2] + u[2]]; }
const HERE = { p: [0, 0, 0], q: [0, 0, 0, 1] };
const put = ({ p, q, s = [1, 1, 1] }, v) => { const r = rotate(q, v.map((x, c) => x * s[c])); return [r[0] + p[0], r[1] + p[1], r[2] + p[2]]; };
const back = ({ p, q, s = [1, 1, 1] }, v) => rotate([-q[0], -q[1], -q[2], q[3]], minus(v, p)).map((x, c) => x / s[c]);
function carried(position, by, into) {
  const o = back(into, put(by, [0, 0, 0])), [x, y, z] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((e) => minus(back(into, put(by, e)), o)), out = new Float64Array(position.length);
  for (let i = 0; i < position.length; i += 3) for (let c = 0; c < 3; c++) out[i + c] = o[c] + position[i] * x[c] + position[i + 1] * y[c] + position[i + 2] * z[c];
  return out;
}
const corners = (b) => Float64Array.from([0, 1, 2, 3, 4, 5, 6, 7].flatMap((k) => [b[k & 1 ? 3 : 0], b[k & 2 ? 4 : 1], b[k & 4 ? 5 : 2]]));

// ---- triangle against triangle: a box tree over one mesh, asked for each triangle of the other ----
function tree({ position, index }) {
  const n = index.length / 3, box = new Float64Array(6 * n);
  for (let t = 0; t < n; t++) for (let c = 0; c < 3; c++) { const v = [0, 1, 2].map((k) => position[3 * index[3 * t + k] + c]); box[6 * t + c] = Math.min(...v); box[6 * t + 3 + c] = Math.max(...v); }
  const build = (list) => {
    const b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    for (const t of list) for (let c = 0; c < 3; c++) { b[c] = Math.min(b[c], box[6 * t + c]); b[3 + c] = Math.max(b[3 + c], box[6 * t + 3 + c]); }
    if (list.length <= 6) return { b, list };
    const size = [0, 1, 2].map((c) => b[3 + c] - b[c]), axis = size.indexOf(Math.max(...size)), middle = list.length >> 1;
    list.sort((s, t) => box[6 * s + axis] + box[6 * s + 3 + axis] - box[6 * t + axis] - box[6 * t + 3 + axis]);
    return { b, kids: [build(list.slice(0, middle)), build(list.slice(middle))] };
  };
  return build(Array.from({ length: n }, (unused, i) => i));
}
const apart = (a, b) => a[0] > b[3] || b[0] > a[3] || a[1] > b[4] || b[1] > a[4] || a[2] > b[5] || b[2] > a[5];
// Does the segment p-q cross the triangle? Touching counts. (Two triangles in one plane never count: nothing passes through.)
function pierces(p, q, [a, b, c]) {
  const n = cross(minus(b, a), minus(c, a)), l = Math.hypot(...n); if (l < 1e-12) return false;
  const dp = dot(n, minus(p, a)) / l, dq = dot(n, minus(q, a)) / l; if (dp * dq > 0 || dp === dq) return false;
  const s = dp / (dp - dq), x = [0, 1, 2].map((k) => p[k] + s * (q[k] - p[k]));
  return [[a, b], [b, c], [c, a]].every(([u, v]) => dot(cross(minus(v, u), minus(x, u)), n) >= 0);
}
function crossing(index, position, target, root) {
  let pairs = 0; const at = (P, I, t) => [0, 1, 2].map((k) => { const v = 3 * I[3 * t + k]; return [P[v], P[v + 1], P[v + 2]]; });
  for (let t = 0; t < index.length / 3; t++) {
    const T = at(position, index, t), b = [0, 1, 2].map((c) => Math.min(T[0][c], T[1][c], T[2][c])).concat([0, 1, 2].map((c) => Math.max(T[0][c], T[1][c], T[2][c])));
    const stack = [root];
    while (stack.length) {
      const node = stack.pop(); if (apart(b, node.b)) continue;
      if (node.kids) { stack.push(...node.kids); continue; }
      for (const s of node.list) { const S = at(target.position, target.index, s); if ([0, 1, 2].some((k) => pierces(T[k], T[(k + 1) % 3], S) || pierces(S[k], S[(k + 1) % 3], T))) pairs++; }
    }
  }
  return pairs;
}
// Bodies in their places, one picture after another; each pair is looked at again only when it has moved. shapes: [{ name, position, index }]
export function watcher(shapes) {
  const trees = new Map(), root = (m) => { if (!trees.has(m)) trees.set(m, tree(m)); return trees.get(m); }, seen = new Map(), found = {}; let looks = 0;
  return {
    found, looks: () => looks,
    look(places, where, pairs) {
      for (const [i, j] of pairs) {
        const [a, b] = shapes[i].index.length <= shapes[j].index.length ? [i, j] : [j, i], by = places[a], into = places[b]; if (!by || !into) continue;
        const key = `${shapes[i].name} | ${shapes[j].name}`, state = [...back(into, put(by, [0, 0, 0])), ...back(into, put(by, [1, 0, 0])), ...back(into, put(by, [0, 1, 0]))].map((v) => v.toFixed(5)).join();
        let known = seen.get(key); if (!known) seen.set(key, known = new Map());
        if (!known.has(state)) { looks++; known.set(state, apart(boxOf(carried(corners(root(shapes[a]).b), by, into)), root(shapes[b]).b) ? 0 : crossing(shapes[a].index, carried(shapes[a].position, by, into), shapes[b], root(shapes[b]))); }
        if (known.get(state)) { const f = found[key] ??= { places: 0, first: where, most: 0 }; f.places++; f.most = Math.max(f.most, known.get(state)); }
      }
    },
  };
}
export const pairsOf = (list, want) => list.flatMap((a, i) => list.slice(i + 1).map((b, k) => [i, i + 1 + k]).filter(([, j]) => want(a, list[j])));

const SPRUNG_OFF = 2.2; // mm between a clip and its pin
// steps: the looks along each movement (the room test asks for fewer)
export function check({ folder, fine = 60, open = 48, turn = 180, passes = 12 } = {}) {
  const failures = [], ok = (value, message) => { if (!value) failures.push(message); }, report = {};
  const where = (kind, name) => (folder ? path.join(folder, fs.readdirSync(folder).find((f) => f.startsWith(kind))) : path.join(ROOT, name));
  // 1. files
  const files = { package: where('manifest', `assets/studio-motion/${PACKAGE}`), versions: where('rotor-versions', `assets/model-tour/brake-front-20261223/${VERSIONS_FILE}`), grinder: where('surface-grinder', `assets/model-tour/brake-front-20261223/${GRINDER_FILE}`) };
  for (const [kind, file] of Object.entries(files)) ok(path.basename(file).includes(sha(fs.readFileSync(file)).slice(0, 16)), `${kind}: its name is not its hash`);
  const brake = readPackage(files.package), versions = readKit(files.versions), machine = readKit(files.grinder), { manifest, parts } = brake;
  report.package = { file: path.basename(files.package), nodes: parts.length, groups: [...new Set(parts.map((p) => p.group))], triangles: parts.reduce((s, p) => s + p.index.length / 3, 0), bytes: Object.values(manifest.buffers).reduce((s, b) => s + b.compressedBytes, 0) };
  report.kits = Object.fromEntries([['versions', versions], ['grinder', machine]].map(([kind, nodes]) => [kind, { file: path.basename(files[kind]), bytes: fs.statSync(files[kind]).size, nodes: Object.fromEntries(Object.values(nodes).map((n) => [n.name, n.index.length / 3])) }]));

  // 2. meshes
  const disc = joined('disc', 'rotor', parts.filter((p) => p.group === 'rotor')), solids = [disc, ...parts.filter((p) => p.group !== 'rotor')];
  report.solids = {};
  for (const m of [...solids, ...Object.values(versions), ...Object.values(machine)]) { const c = closed(m); report.solids[m.name] = c.volumeMm3; ok(c.openSides === 0 && c.volumeMm3 > 0, `${m.name}: ${c.openSides} open sides, ${c.volumeMm3} mm3`); }

  // 3. the disc
  const measure = ({ position }) => { const b = boxOf(position); let r = 0; for (let i = 0; i < position.length; i += 3) r = Math.max(r, Math.hypot(position[i + 1], position[i + 2])); return { thicknessMm: round(b[3] - b[0], 3), outsideRadiusMm: round(r, 3) }; };
  report.disc = { package: measure(disc), versions: Object.fromEntries(ROTOR_VERSIONS.map((id) => [id, measure(versions[`rotor-${id}`])])), samePackageAndFile: round(Math.abs(report.solids.disc - report.solids['rotor-design-review']), 2) };
  for (const [id, m] of Object.entries({ package: report.disc.package, ...report.disc.versions })) ok(Math.abs(m.thicknessMm - THICKNESS) < 0.012 && Math.abs(m.outsideRadiusMm - OUTSIDE) < 0.02, `${id}: ${JSON.stringify(m)}`);
  ok(report.disc.samePackageAndFile < 5, 'the package and the versions file hold different discs');
  ok(VERSIONS.map((v) => v.id).join() === ROTOR_VERSIONS.join(), 'the versions and their order');

  // 4. the view, opened (the published camera: parallel, orthoScale wide)
  const forward = unit(minus(CAMERA.target, CAMERA.position)), right = unit(cross(forward, CAMERA.up)), above = cross(right, forward), half = [CAMERA.orthoScale / 2, CAMERA.orthoScale / CAMERA.aspect / 2], reach = [0, 0];
  for (const m of parts) for (let i = 0; i < m.position.length; i += 3) for (const away of [0, OPEN[m.group] || 0]) {
    const p = [m.position[i] + away, m.position[i + 1], m.position[i + 2]].map((v, c) => v * UNITS_PER_MM + CENTRE[c] - CAMERA.target[c]);
    reach[0] = Math.max(reach[0], Math.abs(dot(p, right)) / half[0]); reach[1] = Math.max(reach[1], Math.abs(dot(p, above)) / half[1]);
  }
  report.openedShareOfTheView = reach.map((v) => round(v, 3)); ok(reach.every((v) => v <= 1), `opened, the model leaves the view: ${reach.map((v) => v.toFixed(3))}`);
  ok(manifest.nodes.every((n) => (OPEN[n.group] ? n.tracks.position?.count === 121 : !n.tracks.position)), 'the movement and its table');
  const played = playedBy(brake), least = (progress) => { let worst = 0; played(progress).forEach((went, i) => { const due = [(OPEN[manifest.nodes[i].group] || 0) * share(progress), 0, 0]; worst = Math.max(worst, ...went.map((v, c) => Math.abs(v - due[c]))); }); return worst; };
  report.movement = { openedMm: Object.fromEntries(played(0.5).map((went, i) => [manifest.nodes[i].group, round(went[0], 2)])), furthestFromTheTableMm: round(Math.max(...Array.from({ length: 121 }, (unused, k) => least(k / 120))), 4) };
  ok(report.movement.furthestFromTheTableMm < 0.001, 'the page plays another movement than the table'); ok([...played(0), ...played(1), ...playedBy(brake, true)(0)].flat().every((v) => Math.abs(v) < 1e-4), 'the first frame, the last and the first picture are not the brake as it stands');
  ok([0, 1].every((t) => share(t) === 0) && share(0.5) === 1, 'the movement starts and ends shut');

  // 5. contact. (Parts that belong together and touch as made: a screw's shank in its hole has air, a cap sits on its seat in one plane.)
  const look = watcher(solids), away = (mm) => ({ p: [mm, 0, 0], q: HERE.q }), halves = (a, b) => a.group.startsWith('caliper_') && b.group.startsWith('caliper_') && a.group !== 'caliper_screws' && b.group !== 'caliper_screws', others = pairsOf(solids, (a, b) => a.group !== b.group), apartNow = pairsOf(solids, (a, b) => a.group !== b.group && !halves(a, b)), TURNING = ['rotor', 'hub', 'pins', 'clips'];
  look.look(solids.map(() => HERE), 'as it stands', pairsOf(solids, () => true)); const still = Object.keys(look.found);
  // (first in steps of a third of a millimetre, where things leave their seats, then in even ones)
  const shares = [...Array.from({ length: fine }, (unused, k) => (k + 1) * 0.002), ...Array.from({ length: open }, (unused, k) => (k + 1) / open)].sort((a, b) => a - b);
  // (a clip is a snap ring: it springs over the pin's end as it comes off, which a rigid part cannot show. Its own pin is the one pair
  // that may meet, and only there; it is counted by itself, and looked at like the rest from SPRUNG_OFF mm on.)
  const ring = watcher(solids), own = pairsOf(solids, (a, b) => a.name.replace('brake_pin', 'pin_clip') === b.name && a.group === 'pins'), free = others.filter(([i, j]) => !own.some(([a, b]) => a === i && b === j)), apartMm = OPEN.pins - OPEN.clips; let last = 0;
  for (const at of shares) {
    const places = solids.map((m) => away((OPEN[m.group] || 0) * at)), springing = at * apartMm <= SPRUNG_OFF;
    look.look(places, `open by ${round(at, 3)}`, springing ? free : others);
    if (springing) { const before = Object.values(ring.found).reduce((sum, f) => sum + f.places, 0); ring.look(places, `open by ${round(at, 3)}`, own); if (Object.values(ring.found).reduce((sum, f) => sum + f.places, 0) > before) last = at; }
  }
  ok(own.length === 6, 'six clips on six pins'); report.clipsSpringOffWithinMm = round(last * apartMm, 2);
  const closing = PAD.face - THICKNESS / 2, near = (m) => (/^(pad|piston)_(out|in)board/.test(m.group) ? (m.group.endsWith('outboard') ? -1 : 1) * (closing - 0.02) : 0);
  for (let k = 1; k <= 8; k++) look.look(solids.map((m) => away(near(m) * k / 8)), `pads closing ${k}/8`, apartNow);
  // the whole caliper, with its pads, lifted off the rim: straight away from the axle
  const c = CALIPER.angle * Math.PI / 180, CALIPERS = /^(caliper|pad|piston)_/, lifting = pairsOf(solids, (a, b) => CALIPERS.test(a.group) !== CALIPERS.test(b.group));
  for (let k = 1; k <= open; k++) { const d = 150 * k / open; look.look(solids.map((m) => (CALIPERS.test(m.group) ? { p: [0, d * Math.cos(c), d * Math.sin(c)], q: HERE.q } : HERE)), `caliper ${round(d, 1)} mm off the rim`, lifting); }
  const turning = pairsOf(solids, (a, b) => TURNING.includes(a.group) !== TURNING.includes(b.group));
  for (let k = 0; k < turn; k++) { const h = Math.PI * k / turn, q = [Math.sin(h), 0, 0, Math.cos(h)]; look.look(solids.map((m) => (TURNING.includes(m.group) ? { p: [0, 0, 0], q } : away(near(m)))), `turned ${round(360 * k / turn, 1)} degrees, pads closed`, turning); }
  // Expected, as they stand and nowhere else: one part drawn in two finishes, a lining bonded to its plate, and the caliper's two halves at their joint.
  const seated = ['hub_body | hub_ends', 'pad_outboard_backing | pad_outboard_lining', 'caliper_outboard | caliper_inboard', 'pad_inboard_backing | pad_inboard_lining'], wrong = Object.entries(look.found).filter(([k, f]) => !seated.includes(k) || f.first !== 'as it stands');
  report.contact = { seated: still, unexpected: Object.fromEntries(wrong), looks: look.looks() };
  ok(still.join() === seated.join(), `seated: ${still}`); ok(wrong.length === 0, `contact: ${wrong.map(([k, f]) => `${k} (${f.first})`).join('; ')}`);

  // the grinder, through its own places (in millimetres: its frame is 1 to 1 here), the wheel 0.05 mm clear of the disc's face
  const kit = surfaceGrinder({ shown: (s) => s, frame: { origin: [0, 0, 0], unit: 1 } }), bodies = kit.parts.map((part) => ({ name: part.name.replace('grinder-', ''), part: part.name, ...(part.file === 'surface-grinder' ? machine : versions)[part.node], ...(part.name === 'grinder-disc' ? { name: 'disc' } : {}) })).map((b, i) => ({ ...b, name: kit.parts[i].name }));
  const grind = watcher(bodies), all = pairsOf(bodies, () => true), stand = (s) => bodies.map((b) => { const { position: p, quaternion: q, scale } = kit.place(b.part, s); return { p, q, s: scale }; });
  for (const lift of [60, 30, 10, 0.05]) grind.look(stand({ pass: 0, lift, spin: lift }), `head up ${lift} mm`, all);
  for (let k = 0; k <= PASSES * passes; k++) grind.look(stand({ pass: k / passes, lift: 0.05, spin: 7 * k }), `pass ${round(k / passes, 2)}`, all);
  report.grinder = { found: grind.found, looks: grind.looks(), lowestWheelMm: round(boxOf(machine['grinder-wheel'].position)[2] + kit.place('grinder-wheel', { pass: 0 }).position[2] - THICKNESS, 3) };
  ok(Object.keys(grind.found).length === 0, `grinder: ${Object.entries(grind.found).map(([k, f]) => `${k} (${f.first})`).join('; ')}`);
  // every point of the disc's face has the wheel over it at some time, and none is reached before the first pass or missed by the last
  const reachY = Array.from({ length: PASSES }, (unused, k) => contactAt(k + 0.4).y), gaps = reachY.slice(1).map((y, k) => y - reachY[k]);
  ok(reachY[0] - 8 <= -OUTSIDE && reachY.at(-1) + 8 >= OUTSIDE && gaps.every((g) => g < 16), 'the passes leave a strip');
  report.failures = failures;
  return report;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), at = args.indexOf('--in'), folder = at >= 0 ? path.resolve(args.splice(at, 2)[1]) : undefined, report = check({ folder }), text = JSON.stringify(report, null, 1);
  if (args[0]) fs.writeFileSync(args[0], text + '\n');
  console.log(text); process.exitCode = report.failures.length ? 1 : 0;
}
