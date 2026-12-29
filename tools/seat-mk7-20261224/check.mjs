// Checks of the seat's package, its fold and its two kits, on their own decoded bytes:
//
//   node tools/seat-mk7-20261224/check.mjs [--in <a trial build's folder>] [report.json]
//
// 1. files: names, hashes, what the two modules ask for;  2. meshes: every part closed and the right way out;  3. the fold: flat at
// 0, the package's own sheet at 1, the same area all the way, nothing through itself, no memory;  4. contact, triangle by triangle:
// the parts as they stand, and the model opening;  5. the plasma cutter: the slot's lines cross nowhere, the torch clears the
// hold-downs and the slats on its whole way;  6. the sheet bender: the bends README.md names as free in it.
// Exits 1 if anything differs from what is expected.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { cutPlan, FILE as PLASMA_FILE, plasmaCutter, TABLE, torchAt } from '../../project-model-tour-plasma-cutter-20261224.js';
import { foldingSeat, UNIT } from '../../project-model-tour-seat-fold-20261224.js';
import { BENDER, FILE as BENDER_FILE, sheetBender, strokeAt } from '../../project-model-tour-sheet-bender-20261224.js';
import { BEND_ORDER, foldSheet, seatSheet, SHEET_BENDS } from '../../seat-sheet-20261224.js';
import { createSampledMotion, readBufferView } from '../../studio-motion-runtime.js';
import { crossing, selfCrossing } from './contact.mjs';
import { OPEN, placeAt, share, UNITS_PER_MM } from './parts.mjs';
import { join } from './solids.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), FOLDERS = { 'studio-motion': 'seat-mk7-20270118', 'model-tour': 'seat-mk7-20261224' };
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex'), own = (bytes) => new Uint8Array(bytes).buffer; // (a buffer of its own, from byte 0)
const round = (v, digits = 3) => +v.toFixed(digits), mm = (v) => v / UNITS_PER_MM;

// ---- reading ----
const turned = ([x, y, z, w], [a, b, c]) => { const t = [2 * (y * c - z * b), 2 * (z * a - x * c), 2 * (x * b - y * a)]; return [a + w * t[0] + y * t[2] - z * t[1], b + w * t[1] + z * t[0] - x * t[2], c + w * t[2] + x * t[1] - y * t[0]]; };
export function readPackage(file) { // its meshes where they stand, in the model's units
  const bytes = fs.readFileSync(file), manifest = JSON.parse(bytes), buffer = {}; let packedBytes = 0;
  for (const [key, b] of Object.entries(manifest.buffers)) {
    const packed = fs.readFileSync(path.join(path.dirname(file), b.url)); buffer[key] = own(gunzipSync(packed)); packedBytes += packed.length;
    if (sha(packed) !== b.sha256 || packed.length !== b.compressedBytes || buffer[key].byteLength !== b.byteLength || !b.url.includes(b.sha256.slice(0, 16))) throw new Error(`${key}: bytes`);
  }
  const parts = manifest.nodes.map((node) => {
    const { position: at, quaternion } = node.transform, position = Float64Array.from(readBufferView(buffer.geometry, node.geometry.position));
    for (let i = 0; i < position.length; i += 3) { const p = turned(quaternion, [position[i], position[i + 1], position[i + 2]]); for (let c = 0; c < 3; c++) position[i + c] = p[c] + at[c]; }
    return { name: node.name, group: node.group, visible: node.visible, position, index: readBufferView(buffer.geometry, node.geometry.index) };
  });
  return { manifest, buffer, sha256: sha(bytes), parts, bytes: packedBytes };
}
// How far each part has gone when the page's own player seeks to a place in the movement.
function playedBy({ manifest, buffer }) {
  const vector = (values) => ({ values: [...values], fromArray(a) { this.values = [...a].slice(0, 3); return this; } }), nodes = manifest.nodes.map((n) => ({ position: vector(n.transform.position), userData: {}, updateMatrix() {} }));
  const motion = createSampledMotion({ manifest, buffer: buffer.motion, nodes, materials: [], initial: false });
  return (progress) => { motion.seek(progress); return nodes.map((n, i) => n.position.values.map((v, c) => v - manifest.nodes[i].transform.position[c])); };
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
  for (const n of json.scenes[0].nodes) {
    const { name, children } = json.nodes[n], meshes = [];
    for (const child of children) {
      const { mesh, scale, translation } = json.nodes[child], p = json.meshes[mesh].primitives[0], at = views[json.accessors[p.attributes.POSITION].bufferView], position = [];
      for (let i = 0; i < at.numbers.length; i += 4) for (let c = 0; c < 3; c++) position.push(at.numbers[i + c] * scale[c] + translation[c]);
      meshes.push({ name: `${name}: ${json.materials[p.material].name}`, material: json.materials[p.material].name, position, index: [...views[json.accessors[p.indices].bufferView].numbers] });
    }
    out[name] = meshes;
  }
  return out;
}
// Open or wrongly turned sides of a mesh whose points are joined where they stand within `near` (0: a closed solid), and its volume.
export function closed({ position, index }, near) {
  const cells = new Map(), weld = [], seen = [], edges = new Map(), cell = (v) => Math.floor(v / (4 * near)); let volume = 0;
  for (let i = 0; i < position.length; i += 3) {
    const p = [position[i], position[i + 1], position[i + 2]], at = p.map(cell); let found = -1;
    for (let k = 0; k < 27 && found < 0; k++) for (const j of cells.get(`${at[0] + k % 3 - 1},${at[1] + Math.floor(k / 3) % 3 - 1},${at[2] + Math.floor(k / 9) - 1}`) || []) if (Math.hypot(seen[j][0] - p[0], seen[j][1] - p[1], seen[j][2] - p[2]) <= near) { found = j; break; }
    if (found < 0) { found = seen.length; seen.push(p); const key = at.join(); cells.set(key, [...(cells.get(key) || []), found]); }
    weld.push(found);
  }
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => seen[weld[index[i + k]]]); volume += (a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6;
    for (let k = 0; k < 3; k++) { const s = weld[index[i + k]], t = weld[index[i + (k + 1) % 3]]; if (s !== t) { const e = s < t ? `${s},${t}` : `${t},${s}`; edges.set(e, (edges.get(e) || 0) + (s < t ? 1 : -1)); } }
  }
  return { open: [...edges.values()].filter(Boolean).length, volume };
}
const moved = (mesh, { position: [x, y, z], quaternion }) => { const out = new Float64Array(mesh.position.length); for (let i = 0; i < out.length; i += 3) { const p = turned(quaternion, [mesh.position[i], mesh.position[i + 1], mesh.position[i + 2]].map((v) => v * UNIT)); out[i] = p[0] + x; out[i + 1] = p[1] + y; out[i + 2] = p[2] + z; } return { position: out, index: mesh.index }; };
// (two things that lie on each other are looked at this far apart, mm)
const CLEAR = 0.06;
const crossings = (ring) => { let n = 0; const side = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), N = ring.length; for (let i = 0; i < N; i++) for (let j = i + 2; j < N; j++) { if (!i && j === N - 1) continue; const [a, b, c, d] = [ring[i], ring[i + 1], ring[j], ring[(j + 1) % N]]; if (side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0) n++; } return n; };

// Parts that are joined, embedded or squeezed against each other as they stand: how deep one may go into the other, mm.
export const SOFT = 1.7; // cloth, webbing and rubber lying on or in something
// (edging is pulled off in the panel's plane; along a curved cut edge its rubber lips brush the metal by this much, mm)
const RUBBER = 0.6;
// (a seam is sewn through its belt; a latch plate's tongue is inside the buckle)
const JOINED = [/Side rail.*Lap lug/, /(Shoulder belt, lower|Lap belt|Belt under the driver), (left|right) \| Seam/, /^Buckle \| Latch plate/, /Cross tube, under.*Slanting tube/, /Round plate.*(Slanting tube|Cross tube)/, /(Cross|Slanting|Side|Upper).*(tube|rail).*(tube|rail|Tube end|tab)/i, /Seat (sheet|cut edges).*Hip bead/];
const IS_SOFT = /^(Pad|Belt|Shoulder belt|Lap belt|Seam|Edging|Hook)/;

// Bends that can be made in the drawn bender without the rest of the sheet meeting it: the bend, the sheet before it (`made`: every
// other bend done; `flat`: none), the bar, and how far the sheet is moved along the bed, mm.
export const FREE = [['pan', 'made', 'short', 0], ['pan', 'flat', 'long', 0], ['wingL', 'flat', 'long', -540], ['wingR', 'flat', 'long', 540], ['archLipL', 'flat', 'long', -400], ['archLipR', 'flat', 'long', 400], ['archL', 'flat', 'long', 460], ['archR', 'flat', 'long', -460]];

export function check({ folder = null, opening = 40, folds = 10, torch = 420, stroke = 24 } = {}) {
  const failures = [], fail = (ok, text) => { if (!ok) failures.push(text); return ok; }, out = {};
  const dir = (kind) => folder || path.join(ROOT, 'assets', kind, FOLDERS[kind]), one = (kind, test) => { const all = fs.readdirSync(dir(kind)).filter((f) => test.test(f)); fail(all.length === 1, `${kind}: ${all.length} files of a kind`); return path.join(dir(kind), all[0]); };

  // 1. files
  const pack = readPackage(one('studio-motion', /^manifest\./)), kits = { plasma: one('model-tour', /^plasma-cutter\./), bender: one('model-tour', /^sheet-bender\./) };
  fail(path.basename(one('studio-motion', /^manifest\./)) === `manifest.${pack.sha256.slice(0, 16)}.json`, 'manifest: name');
  for (const [name, file] of Object.entries(kits)) fail(path.basename(file).split('.')[1] === sha(fs.readFileSync(file)).slice(0, 16), `${name}: name`);
  if (!folder) { fail(path.basename(kits.plasma) === PLASMA_FILE, 'the plasma cutter’s module asks for another file'); fail(path.basename(kits.bender) === BENDER_FILE, 'the bender’s module asks for another file'); }
  const plasma = readKit(kits.plasma), bender = readKit(kits.bender), size = (f) => fs.statSync(f).size;
  out.files = { parts: pack.parts.length, groups: new Set(pack.parts.map((p) => p.group)).size, package: pack.bytes, plasma: size(kits.plasma), bender: size(kits.bender) };
  fail(pack.parts.length <= 220, `${pack.parts.length} parts`); fail(out.files.package + out.files.plasma + out.files.bender < 2.5e6, 'over 2.5 MB');

  // 2. meshes
  let least = Infinity; const sheetParts = pack.parts.filter((p) => p.group === 'seat'), looked = [...pack.parts.filter((p) => p.group !== 'seat'), { name: 'Seat sheet and its edges', ...join(...sheetParts.map(({ position, index }) => ({ position: [...position], normal: [...position], index: [...index] }))) }];
  for (const p of looked) { const { open, volume } = closed(p, 2.5e-4); least = Math.min(least, volume); fail(open === 0 && volume > 0, `${p.name}: ${open} open sides, volume ${volume}`); }
  for (const p of [...Object.values(plasma), ...Object.values(bender)].flat()) { const { open, volume } = closed(p, 0.045); fail(open === 0 && volume > 0, `${p.name}: ${open} open sides, volume ${volume}`); }

  // 3. the fold
  const fine = seatSheet({ round: 72, step: 5, across: 8 }), sheet = seatSheet({ round: 16, across: 4 }), flat = foldSheet(fine, { bends: 0, rims: 0, place: [[1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, 0]] }), high = [...Array(fine.count).keys()].map((i) => Math.abs(flat.position[3 * i + 2])), heights = new Set(high.map((v) => Math.round(v * 1e6)));
  fail(heights.size === 1, `the blank is not flat: ${heights.size} heights`);
  let off = 0; for (let i = 0; i < fine.count; i++) off = Math.max(off, Math.hypot(flat.position[3 * i] - fine.flat[2 * i], flat.position[3 * i + 1] - fine.flat[2 * i + 1])); fail(off < 1e-6, `the blank's points moved: ${off}`);
  const area = (P, s) => { let a = 0; for (let i = 0; i < s.cut; i += 3) { const [p, q, r] = [0, 1, 2].map((k) => { const v = 3 * s.index[i + k]; return [P[v], P[v + 1], P[v + 2]]; }), u = q.map((v, k) => v - p[k]), w = r.map((v, k) => v - p[k]); a += Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) / 2; } return a; };
  const whole = area(flat.position, fine), areas = [0.1, 0.25, 0.5, 0.75, 1].map((bends) => area(foldSheet(fine, { bends, rims: 0 }).position, fine) / whole - 1); out.area = areas.map((v) => round(100 * v, 4)); fail(areas.every((v) => Math.abs(v) < 2e-4), `the area changes by ${out.area.join()} %`);
  const again = foldSheet(fine, { bends: 0.37, rims: 0.4 }).position.slice(); foldSheet(fine, { bends: 1 }); fail(foldSheet(fine, { bends: 0.37, rims: 0.4 }).position.every((v, i) => v === again[i]), 'the fold remembers');
  { // the package's own sheet, and the tour's folding one at 1, are the same
    const f = foldingSeat({ shown: () => ({ bends: 1 }) }); let far = 0;
    f.procedural.forEach((spec, k) => { const { position } = spec.build(), own = sheetParts[k]; fail(own.position.length === position.length, 'the folding sheet has other points'); for (let i = 0; i < position.length; i++) far = Math.max(far, Math.abs(position[i] - own.position[i])); }); out.sheetApartMm = round(mm(far), 4); fail(mm(far) < 0.02, `the folding sheet stands ${mm(far)} mm from the package's`);
  }
  const names = Array.from({ length: sheet.count }, (unused, i) => `${Math.round(sheet.flat[2 * i] * 1e5)},${Math.round(sheet.flat[2 * i + 1] * 1e5)}`); let worst = 0;
  const through = (bends, rims) => { const { deep } = selfCrossing({ position: foldSheet(sheet, { bends, rims }).position, index: sheet.index }, names); worst = Math.max(worst, mm(deep)); fail(mm(deep) < 0.02, `the sheet goes ${mm(deep)} mm through itself at ${JSON.stringify(bends)}`); };
  const now = {}; for (const group of BEND_ORDER) for (let k = 0; k <= folds; k++) { for (const g of group) now[g] = k / folds; through({ ...now }, 0); } for (let k = 0; k <= folds; k++) { through(k / folds, 0); through(1, k / folds); }
  out.sheetThroughItselfMm = round(worst);

  // 4. contact
  const named = (a, b) => `${a} | ${b}`, may = (a, b) => (JOINED.some((r) => r.test(named(a, b)) || r.test(named(b, a))) ? 14 : IS_SOFT.test(a) || IS_SOFT.test(b) ? SOFT : 0.6), rest = []; let deepest = 0;
  pack.parts.forEach((A, i) => pack.parts.slice(i + 1).forEach((B) => { if (A.group === 'seat' && B.group === 'seat') return; const deep = mm(crossing(A, B).deep); if (deep > 0.05) rest.push([round(deep, 2), named(A.name, B.name)]); if (may(A.name, B.name) < 14) deepest = Math.max(deepest, deep); fail(deep <= may(A.name, B.name), `${named(A.name, B.name)}: ${round(deep, 2)} mm in each other`); }));
  out.standing = { pairs: rest.length, deepestMm: round(deepest, 2) };
  const played = playedBy(pack), byGroup = {}; pack.parts.forEach((p, i) => { if (p.visible || OPEN[p.group]) (byGroup[p.group] ??= []).push([p, i]); });
  const groups = Object.entries(byGroup).map(([group, list]) => ({ group, first: list[0][1], mesh: join(...list.map(([{ position, index }]) => ({ position: [...position], normal: [...position], index: [...index] }))) }));
  fail(share(0) === 0 && share(1) === 0 && share(0.5) === 1, 'the movement does not start or end shut'); for (const group of Object.keys(OPEN)) fail(byGroup[group], `${group}: moves and is not there`);
  const still = new Map(), swept = { places: 0, deepestMm: 0 };
  for (let k = 0; k <= opening; k++) {
    const t = k / opening / 2, at = played(t); swept.places++;
    for (const g of groups) { const want = placeAt(g.group, share(t)) || [0, 0, 0]; fail(want.every((v, c) => Math.abs(v - at[g.first][c]) < 0.004), `${g.group}: the player puts it elsewhere at ${t}`); }
    groups.forEach((A, i) => groups.slice(i + 1).forEach((B) => { const by = at[A.first].map((v, c) => v - at[B.first][c]), key = named(A.group, B.group); if (k && !by.some((v) => Math.abs(v) > 1e-9)) return; const deep = mm(crossing(A.mesh, B.mesh, { by }).deep); if (!k) { still.set(key, deep); return; } const more = deep - still.get(key); swept.deepestMm = Math.max(swept.deepestMm, round(more, 2)); fail(more < (/^seat \| edging-/.test(key) ? RUBBER : 0.35), `opening, at ${round(t)}: ${key}, ${round(more, 2)} mm more than as it stands`); }));
  }
  for (let k = 0; k <= 60; k++) { const a = played(k / 120), b = played(1 - k / 120); fail(a.every((v, i) => v.every((x, c) => Math.abs(x - b[i][c]) < 0.004)), `it does not close as it opens, at ${k / 120}`); }
  { // opened, it stays inside the picture the published camera frames
    const { position: eye, target, up } = pack.manifest.camera.initial || pack.manifest.camera, { min, max } = pack.manifest.bounds.motion, sub = (a, b) => a.map((v, k) => v - b[k]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const z = unit(sub(eye, target)), x = unit(cross(up, z)), y = cross(z, x), frame = [Infinity, Infinity, -Infinity, -Infinity], seen = [...frame], grow = (f, p) => { const a = dot(p, x), b = dot(p, y); f[0] = Math.min(f[0], a); f[1] = Math.min(f[1], b); f[2] = Math.max(f[2], a); f[3] = Math.max(f[3], b); };
    for (let k = 0; k < 8; k++) grow(frame, [k & 1 ? max[0] : min[0], k & 2 ? max[1] : min[1], k & 4 ? max[2] : min[2]]);
    const at = played(0.5); for (const g of groups) for (let i = 0; i < g.mesh.position.length; i += 3) grow(seen, [0, 1, 2].map((c) => g.mesh.position[i + c] + at[g.first][c]));
    swept.roomLeft = [seen[0] - frame[0], seen[1] - frame[1], frame[2] - seen[2], frame[3] - seen[3]].map((v) => round(v, 2)); fail(swept.roomLeft.every((v) => v > 0), `opened, it leaves the picture: ${swept.roomLeft.join()}`);
  }
  out.opening = swept;

  // 5. the plasma cutter
  const plan = cutPlan(fine), rings = plan.loops.map((l) => [crossings(l.way), crossings(l.waste)]); fail(rings.flat().every((n) => n === 0), `the slot's lines cross: ${rings.flat().filter(Boolean).length}`);
  fail(plan.loops.at(-1).outline && plan.loops.length === fine.loops.length, 'the outline is not the last cut');
  { let edge = Infinity; for (const l of plan.loops) for (const [x, y] of l.waste) edge = Math.min(edge, TABLE.half[0] - Math.abs(x), TABLE.half[1] - Math.abs(y)); out.plasma = { cuts: plan.loops.length, metres: round(plan.loops.reduce((s, l) => s + l.long.at(-1), 0) / 1000, 2), leastFrameMm: round(edge, 1) }; fail(edge > 20, 'the blank is too near the raw sheet’s edge');
    const kit = plasmaCutter({ sheet: fine, shown: () => ({ cut: 0 }) }), TOP = mm(foldSheet(fine, { bends: 0, rims: 0, place: kit.place }).position.reduce((m, v, i) => (i % 3 === 2 ? Math.max(m, v) : m), -1)), head = join(...plasma['plasma-torch'].filter((m) => !/lead/.test(m.material)).map(({ position, index }) => ({ position, normal: position, index }))), fixed = [...plasma['plasma-holds'], ...plasma['plasma-table']]; let deep = 0, tip = Infinity;
    for (let k = 0; k <= torch; k++) { const p = torchAt(plan, k / torch), by = [p.x, p.y, TOP + p.height]; tip = Math.min(tip, p.height); for (const m of fixed) deep = Math.max(deep, crossing(head, m, { by }).deep); }
    out.plasma.torchThroughMm = round(deep); out.plasma.leastTipMm = tip; fail(deep === 0 && tip >= TABLE.standoff - 1e-9, `the torch goes through something: ${deep} mm`);
    const flatOnIt = foldSheet(fine, { bends: 0, rims: 0, place: kit.place }), blank = { position: Array.from(flatOnIt.position, (v) => v / UNIT), index: fine.index }; let into = 0; for (const m of fixed) into = Math.max(into, crossing(blank, m, { by: [0, 0, CLEAR] }).deep); out.plasma.blankIntoTableMm = round(into); fail(into < 0.05, `the blank is ${into} mm in the table`);
    const own = (id) => kit.procedural.find((p) => p.name === `plasma-${id}`).build(), raw = own('raw'), walls = own('raw-edges'), solid = closed(join(...[raw, walls].map(({ position, index }) => ({ position: [...position], normal: [...position], index: [...index] }))), 1e-5); fail(solid.open === 0 && solid.volume > 0, `the raw sheet: ${solid.open} open sides`);
  }

  // 6. the sheet bender: the bends README.md names as free in it
  out.bender = {};
  const parts = Object.fromEntries(Object.entries(bender).map(([node, list]) => [node, join(...list.map(({ position, index }) => ({ position, normal: position, index })))]));
  const trial = (name, before, bar, along) => {
    let state = null; const kit = sheetBender({ shown: () => state }), { held, place } = kit.sheetIn(name, { along }), worst = { bed: 0, leaf: 0, bar: 0 }, standing = {};
    state = { bend: name, bar }; for (const id of ['bed', `bar-${bar}`]) standing[id] = moved(parts[`bender-${id}`], kit.placeOf(`bender-${id}`));
    for (let k = 0; k <= stroke; k++) {
      const { leaf, amount } = strokeAt(name, k / stroke); state = { bend: name, bar, leaf }; const s = { position: foldSheet(sheet, { bends: { ...before, [name]: amount }, rims: 0, held, place }).position, index: sheet.index };
      const off = CLEAR * UNIT, a = leaf * Math.PI / 180; worst.bed = Math.max(worst.bed, mm(crossing(s, standing.bed, { by: [0, 0, off] }).deep)); worst.bar = Math.max(worst.bar, mm(crossing(s, standing[`bar-${bar}`]).deep)); worst.leaf = Math.max(worst.leaf, mm(crossing(s, moved(parts['bender-leaf'], kit.placeOf('bender-leaf')), { by: [0, off * Math.sin(a), off * Math.cos(a)] }).deep));
    }
    return worst;
  };
  { let state = null; const kit = sheetBender({ shown: () => state }); state = { bend: 'earL' }; const leafBed = [0, 30, 60, 95].map((leaf) => { state = { bend: 'earL', leaf }; return mm(crossing(moved(parts['bender-leaf'], kit.placeOf('bender-leaf')), moved(parts['bender-bed'], kit.placeOf('bender-bed'))).deep); }); fail(Math.max(...leafBed) < 0.05, `the leaf goes through the bed: ${leafBed.join()}`); }
  const made = Object.fromEntries(SHEET_BENDS.filter((b) => b.kind !== 'pan').map((b) => [b.name, 1]));
  for (const [name, before, bar, along] of FREE) { const w = trial(name, before === 'made' ? made : {}, bar, along), text = Object.values(w).map((v) => round(v, 2)).join('/'); out.bender[`${name}, ${before}, ${bar} bar`] = text; fail(Math.max(...Object.values(w)) < 0.12, `bending ${name}: bed/leaf/bar ${text} mm in the sheet`); }
  out.longestBendMm = Math.max(...SHEET_BENDS.map((b) => round(mm(Math.abs(b.near[1] - b.near[0])), 0))); fail(out.longestBendMm < BENDER.long, 'a bend is longer than the bar');
  return { failures, ...out, rest };
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const from = process.argv.indexOf('--in'), result = check({ folder: from > 0 ? path.resolve(process.argv[from + 1]) : null }), text = JSON.stringify(result, null, 1), to = process.argv.slice(2).find((a, i, all) => a.endsWith('.json') && all[i - 1] !== '--in');
  if (to) fs.writeFileSync(to, text); console.log(text); process.exitCode = result.failures.length ? 1 : 0;
}
