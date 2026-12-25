// Checks of the Javelin's package on its own decoded bytes:
//
//   node tools/javelin-20261223/check.mjs [--quick] [--at <folder with a trial package>]
//
// 1. every mesh is closed, wound outward, and what parts.mjs makes;  2. the cover's camera and framing box are the published ones and
// the closed aircraft and the hidden bench are inside that box, and the opening stays in the cover's picture; what is on board lies inside the closed body;  3. every group swept through the range the rig gives it: no part cuts into
// another anywhere on its way (REST lists the few pairs that touch at rest, and why).  Exits 1 if anything is not as expected.
//
// --shift <part>:<x>,<y>,<z> puts one part of the package that many millimetres out of its place first: the check must then find it (the room test does so).
import fs from 'node:fs';
import path from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { gunzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { closed, decode, readPackage } from '../steering-assembly-20261223/check.mjs';
import { AXIS_Z, parts, UNITS_PER_MM } from './parts.mjs';
import { createJavelinRig, ON_STAND, openingChannels, QUARTERS } from '../../project-model-tour-javelin-rig-20261223.js';

const STUDIO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../assets/studio-motion'), FOLDER = 'javelin-20261223', BASE = 'javelin/manifest.abd6d43cbbda460e.json';
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// parts that touch or run into each other at rest on purpose: [one, the other, why]
export const REST = [];
export const HALVES = [['nose', 'nose_inside'], ['cover', 'cover_inside'], ['quarter', 'quarter_inside'], ['tail', 'tail_inside', 'tail_deep'], ['strap_hanging', 'strap_across']], SPLIT = HALVES.flat(); // one solid cut where its surface changes: its pieces together are closed

// ---- a tree of boxes over one mesh, and two placed meshes tried against each other ----
export function tree(position, index) {
  const n = index.length / 3, order = Array.from({ length: n }, (unused, i) => i), box = new Float64Array(6 * n), nodes = [];
  for (let f = 0; f < n; f++) for (let k = 0; k < 3; k++) { const v = [0, 1, 2].map((c) => position[3 * index[3 * f + c] + k]); box[6 * f + k] = Math.min(...v); box[6 * f + 3 + k] = Math.max(...v); }
  const build = (from, to) => {
    const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity], id = nodes.length;
    for (let i = from; i < to; i++) for (let k = 0; k < 3; k++) { low[k] = Math.min(low[k], box[6 * order[i] + k]); high[k] = Math.max(high[k], box[6 * order[i] + 3 + k]); }
    const node = { mid: low.map((v, k) => (v + high[k]) / 2), half: low.map((v, k) => (high[k] - v) / 2), from, to, left: 0, right: 0 }; nodes.push(node);
    if (to - from > 6) { const k = node.half.indexOf(Math.max(...node.half)), part = order.slice(from, to).sort((a, b) => box[6 * a + k] + box[6 * a + 3 + k] - box[6 * b + k] - box[6 * b + 3 + k]); part.forEach((f, i) => { order[from + i] = f; }); const cut = (from + to) >> 1; node.left = build(from, cut); node.right = build(cut, to); }
    return id;
  };
  build(0, n); return { position, index, order, nodes };
}
const corner = ({ position, index }, f, c) => { const v = 3 * index[3 * f + c]; return [position[v], position[v + 1], position[v + 2]]; };
function pierces(p, q, a, u, v, n) { // does the segment p-q go through the triangle a, a+u, a+v
  const d = sub(q, p), den = dot(d, n); if (Math.abs(den) < 1e-18) return false;
  const t = dot(sub(a, p), n) / den; if (t <= 1e-6 || t >= 1 - 1e-6) return false;
  const w = [p[0] + d[0] * t - a[0], p[1] + d[1] * t - a[1], p[2] + d[2] * t - a[2]], uu = dot(u, u), uv = dot(u, v), vv = dot(v, v), wu = dot(w, u), wv = dot(w, v), D = uu * vv - uv * uv, r = (vv * wu - uv * wv) / D, s = (uu * wv - uv * wu) / D;
  return r > 1e-6 && s > 1e-6 && r + s < 1 - 1e-6;
}
export const turn = ([x, y, z, w]) => [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)];
export function cuts(A, a, B, b, most = 1) { // pairs of triangles that cut each other, up to `most`; a, b: { position, matrix }
  const R = [], T = [0, 0, 0], d = sub(b.position, a.position); // B's frame into A's
  for (let i = 0; i < 3; i++) { T[i] = a.matrix[i] * d[0] + a.matrix[3 + i] * d[1] + a.matrix[6 + i] * d[2]; for (let j = 0; j < 3; j++) R[3 * i + j] = a.matrix[i] * b.matrix[j] + a.matrix[3 + i] * b.matrix[3 + j] + a.matrix[6 + i] * b.matrix[6 + j]; }
  const into = (q) => [R[0] * q[0] + R[1] * q[1] + R[2] * q[2] + T[0], R[3] * q[0] + R[4] * q[1] + R[5] * q[2] + T[1], R[6] * q[0] + R[7] * q[1] + R[8] * q[2] + T[2]], S = R.map(Math.abs), stack = [0, 0]; let found = 0;
  while (stack.length) {
    const j = stack.pop(), i = stack.pop(), m = A.nodes[i], n = B.nodes[j], c = into(n.mid); let apart = false;
    for (let k = 0; k < 3 && !apart; k++) apart = Math.abs(c[k] - m.mid[k]) > m.half[k] + S[3 * k] * n.half[0] + S[3 * k + 1] * n.half[1] + S[3 * k + 2] * n.half[2];
    if (apart) continue;
    if (m.left && (!n.left || m.half[0] + m.half[1] + m.half[2] > n.half[0] + n.half[1] + n.half[2])) stack.push(m.left, j, m.right, j);
    else if (n.left) stack.push(i, n.left, i, n.right);
    else for (let g = n.from; g < n.to; g++) {
      const Q = [0, 1, 2].map((k) => into(corner(B, B.order[g], k))), u2 = sub(Q[1], Q[0]), v2 = sub(Q[2], Q[0]), n2 = cross(u2, v2);
      for (let f = m.from; f < m.to; f++) {
        const P = [0, 1, 2].map((k) => corner(A, A.order[f], k)), u = sub(P[1], P[0]), v = sub(P[2], P[0]), n1 = cross(u, v), side = (o, w, list) => { const [x, y, z] = list.map((q) => dot(sub(q, o), w)); return (x > 0 && y > 0 && z > 0) || (x < 0 && y < 0 && z < 0); };
        if (side(P[0], n1, Q) || side(Q[0], n2, P)) continue;
        if ([0, 1, 2].some((k) => pierces(Q[k], Q[(k + 1) % 3], P[0], u, v, n1) || pierces(P[k], P[(k + 1) % 3], Q[0], u2, v2, n2)) && ++found >= most) return found;
      }
    }
  }
  return found;
}

const ON_BOARD = /^(esc_|flight_controller|power_|pack_|capacitor|receiver|gnss|airspeed|nose_wiring|transmitter|remote_id|tail_wiring)/;

// ---- the ways parts move: channels at k from 0 to 1, and how many steps ----
const BARE = Object.fromEntries(QUARTERS.flatMap((q) => [[`propeller_${q}`, false], [`nut_${q}`, false]]));
// (the tubes go in from the ring's inside before the speed controllers, which then lie in front of their passages)
export const NO_CONTROLLERS = Object.fromEntries(QUARTERS.map((q) => [`esc_${q}`, false]));
const OPEN = { screws: 1, cover: 1 }, APART = { ...OPEN, nose: 1, tail_screws: 1, tail: 1 };
export const SWEEPS = {
  'cover screws out': [40, (k) => ({ screws: k })], 'cover up': [60, (k) => ({ screws: 1, cover: k })],
  'packs out through the open cover': [120, (k) => ({ ...OPEN, packs: k })],
  'nose forward': [80, (k) => ({ nose: k })], 'nose forward, packs out': [60, (k) => ({ ...OPEN, packs: 1, nose: k })],
  'tail screws out': [40, (k) => ({ tail_screws: k })], 'tail back': [60, (k) => ({ tail_screws: 1, tail: k })],
  'quarters out, nose and tail away': [80, (k) => ({ ...APART, quarters: k })], 'tubes out of the quarters': [80, (k) => ({ ...APART, packs: 1, quarters: 1, tubes: k, parts: NO_CONTROLLERS })],
  'nuts off': [40, (k) => ({ nuts: k })], 'propellers off': [40, (k) => ({ nuts: 1, propellers: k })],
  'motor screws back': [40, (k) => ({ motor_screws: k })], 'motors off, their screws back and leads away': [40, (k) => ({ motor_screws: 1, motors: k, parts: Object.fromEntries(QUARTERS.map((q) => [`leads_${q}`, false])) })],
  'motors turning': [180, (k) => ({ spin: 360 * k })], 'motors turning on the stand, propellers off': [72, (k) => ({ bench: true, spin: 360 * k, parts: BARE })],
  'on the stand, as photographed': [1, () => ON_STAND], 'stand away, strap and propellers off': [60, (k) => ({ bench: true, strap: false, stand: k, parts: BARE })],
  'long tube through the jig': [60, (k) => ({ jig: true, feed: k, parts: {} })], "the package's own opening": [120, (k) => openingChannels(k)],
};

export function check({ quick = false, at = null, shift = {}, sweeps = SWEEPS } = {}) {
  let pack, name;
  if (at) { const file = fs.readdirSync(at).find((f) => f.startsWith('manifest.')), manifest = JSON.parse(fs.readFileSync(path.join(at, file))), raw = gunzipSync(fs.readFileSync(path.join(at, manifest.buffers.geometry.url))); name = file; pack = { manifest, buffer: { geometry: raw } }; }
  else { name = `${FOLDER}/${fs.readdirSync(path.join(STUDIO, FOLDER)).find((file) => /^manifest\.[0-9a-f]{16}\.json$/.test(file))}`; pack = readPackage(name); }
  const { manifest } = pack, published = JSON.parse(fs.readFileSync(path.join(STUDIO, BASE))), report = { package: name, nodes: manifest.nodes.length }, faults = [], expect = (ok, text) => { if (!ok) faults.push(text); };
  for (const [part, by] of Object.entries(shift)) { const node = manifest.nodes.find((n) => n.name === part); node.transform.position = node.transform.position.map((v, k) => v + by[k] * UNITS_PER_MM); }
  const meshes = new Map(), key = (node) => JSON.stringify(node.geometry), read = (node) => { const k = key(node); if (!meshes.has(k)) { const [position, normal, index] = ['position', 'normal', 'index'].map((s) => decode(pack, node.geometry[s])); meshes.set(k, { position, normal, index, tree: tree(position, index) }); } return meshes.get(k); };

  // 1. meshes
  // (the printed parts are compared with their source meshes only where those are given, parts.mjs' shellsFile: they are not in the repository)
  const list = parts(), drawn = new Map(); let off = 0, open = 0, turned = 0, compared = 0;
  expect(isDeepStrictEqual(list.map((p) => p.name), manifest.nodes.map((n) => n.name)), 'the nodes are the parts of parts.mjs, in their order');
  manifest.nodes.forEach((node, i) => {
    if (drawn.has(key(node))) return; drawn.set(key(node), list[i].mesh.key);
    const { position, normal, index } = read(node), made = list[i].mesh;
    if (!made.absent) {
      compared += 1; expect(index.length === made.index.length && index.every((v, k) => v === made.index[k]), `${node.name}: the triangles parts.mjs makes`);
      for (let k = 0; k < position.length; k++) off = Math.max(off, Math.abs(position[k] / UNITS_PER_MM - made.position[k]));
    }
    const solid = closed({ position, index }), split = SPLIT.includes(made.key);
    if (!split && (solid.openEdges || solid.volumeMm3 <= 0)) { open += 1; expect(false, `${node.name}: closed (${solid.openEdges} open edges)`); }
    const at3 = (a, v) => [a[3 * v], a[3 * v + 1], a[3 * v + 2]]; let wrong = 0;
    for (let f = 0; f < index.length; f += 3) { const [a, b, c] = [0, 1, 2].map((k) => at3(position, index[f + k])), own = [0, 1, 2].map((k) => normal[3 * index[f] + k] + normal[3 * index[f + 1] + k] + normal[3 * index[f + 2] + k]), face = cross(sub(b, a), sub(c, a)); if (dot(face, own) < -0.2 * Math.hypot(...face) && Math.hypot(...face) > 1e-9) wrong += Math.hypot(...face) / 2 / UNITS_PER_MM ** 2; }
    // (by area: the CAD exports carry slivers with next to none, which turn over when a corner is rounded by 0.002 mm)
    turned += wrong; expect(wrong < 2, `${node.name}: ${wrong.toFixed(2)} mm2 of faces turned against their normals`);
  });
  for (const names of HALVES) {
    const pieces = names.map((k) => list.find((p) => p.mesh.key === k).mesh); if (pieces.some((m) => m.absent)) continue;
    const position = pieces.flatMap((m) => Array.from(m.position, (v) => v * UNITS_PER_MM)); let first = 0;
    const solid = closed({ position, index: pieces.flatMap((m) => { const own = Array.from(m.index, (v) => v + first); first += m.position.length / 3; return own; }) });
    if (solid.openEdges || solid.volumeMm3 <= 0) { open += 1; expect(false, `${names.join(' and ')}: closed together (${solid.openEdges} open edges)`); }
  }
  report.meshes = { count: drawn.size, compared, offMm: +off.toFixed(4), open, turnedMm2: +turned.toFixed(2) }; expect(off < 0.004, `${off} mm off`);

  // 2. framing
  expect(isDeepStrictEqual(manifest.camera, published.camera) && isDeepStrictEqual(manifest.bounds, published.bounds), "the published cover's camera and framing box");
  const rig = createJavelinRig(manifest.nodes), { min, max } = manifest.bounds.motion, low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
  const { position: eye, target, up, orthoScale, aspect } = manifest.camera, unit = (a) => a.map((v) => v / Math.hypot(...a)), away = unit(sub(target, eye)), right = unit(cross(away, up)), top = cross(right, away); let widest = 0;
  for (let s = 0; s <= 24; s++) for (const node of manifest.nodes) {
    const { position } = read(node), q = rig.pose(node.name, openingChannels(s / 24)), m = turn(q.quaternion);
    for (let i = 0; i < position.length; i += 3) {
      const p = [0, 1, 2].map((k) => m[3 * k] * position[i] + m[3 * k + 1] * position[i + 1] + m[3 * k + 2] * position[i + 2] + q.position[k]);
      if (!s) p.forEach((v, k) => { low[k] = Math.min(low[k], v); high[k] = Math.max(high[k], v); }); // (closed: every node, the hidden bench too)
      if (node.visible) { const d = sub(p, eye); widest = Math.max(widest, Math.abs(dot(d, right)) / (orthoScale / 2), Math.abs(dot(d, top)) / (orthoScale / aspect / 2)); }
    }
  }
  report.box = { low: low.map((v) => +v.toFixed(3)), high: high.map((v) => +v.toFixed(3)), published: { min, max } }; report.widestInCover = +widest.toFixed(3);
  expect(low.every((v, k) => v >= min[k] - 5e-3) && high.every((v, k) => v <= max[k] + 5e-3), 'closed, everything and the hidden bench too is inside the published framing box');
  expect(widest < 0.97, `the opening stays inside the cover's own picture (${widest.toFixed(3)} of it)`);

  // what is on board lies inside the closed body: its radius against that of the outside at the same place along it (the outside pieces' own corners)
  const hull = new Map(), slot = (x) => Math.round(x / 3), corners = (node, visit) => { const { position } = read(node), q = rig.pose(node.name, {}), m = turn(q.quaternion); for (let i = 0; i < position.length; i += 3) { const p = [0, 1, 2].map((k) => (m[3 * k] * position[i] + m[3 * k + 1] * position[i + 1] + m[3 * k + 2] * position[i + 2] + q.position[k] - (k === 2 ? AXIS_Z : 0)) / UNITS_PER_MM); visit(p[0], Math.hypot(p[1], p[2])); } };
  for (const node of manifest.nodes) if (/^(nose|cover|wing_(top|bottom)_(left|right)|tail)$/.test(node.name)) corners(node, (x, r) => { if (r < (hull.get(slot(x)) ?? Infinity)) hull.set(slot(x), r); });
  let least = Infinity, tightest = null; for (const node of manifest.nodes) if (ON_BOARD.test(node.group) && !/^esc_leads/.test(node.name)) corners(node, (x, r) => { const d = Math.min(...[-1, 0, 1].map((k) => hull.get(slot(x) + k) ?? Infinity)) - r; if (d < least) { least = d; tightest = node.name; } });
  report.inside = { leastMm: +least.toFixed(2), part: tightest }; expect(least > 1.5, `${tightest} is ${least.toFixed(2)} mm inside the closed body's outside`);

  // 3. sweeps
  const allowed = new Set(REST.map(([a, b]) => `${a}|${b}`)), kind = (n) => n.replace(/_(top|bottom)_(left|right)/, '').replace(/_\d$/, ''), ok = (a, b) => allowed.has(`${a}|${b}`) || allowed.has(`${b}|${a}`) || allowed.has(`${kind(a)}|${kind(b)}`) || allowed.has(`${kind(b)}|${kind(a)}`);
  // (two parts standing to each other as they already did in some other pose need no second look)
  const seen = new Map(), cut = (a, b) => {
    for (let k = 0; k < 3; k++) if (Math.abs(a.mid[k] - b.mid[k]) > a.half[k] + b.half[k]) return false;
    const place = `${a.node.name}|${b.node.name}|${sub(b.position, a.position).map((v) => v.toFixed(6))}|${a.quaternion.map((v) => v.toFixed(6))}|${b.quaternion.map((v) => v.toFixed(6))}`;
    if (!seen.has(place)) seen.set(place, cuts(a.mesh, a, b.mesh, b) > 0); return seen.get(place);
  };
  const boxed = (p) => { const { mid, half } = p.mesh.nodes[0], m = p.matrix; return { ...p, mid: [0, 1, 2].map((k) => m[3 * k] * mid[0] + m[3 * k + 1] * mid[1] + m[3 * k + 2] * mid[2] + p.position[k]), half: [0, 1, 2].map((k) => Math.abs(m[3 * k]) * half[0] + Math.abs(m[3 * k + 1]) * half[1] + Math.abs(m[3 * k + 2]) * half[2]) }; };
  const pose = (channels) => manifest.nodes.map((node) => { const q = rig.pose(node.name, channels); return boxed({ node, mesh: read(node).tree, ...q, matrix: turn(q.quaternion) }); });
  // (parts of one group are one assembly, bonded or pressed together: they never move against each other)
  const together = (a, b) => a.node.group === b.node.group && !['cover_screws', 'tail_screws'].includes(a.node.group), touching = (now, moved) => {
    const out = []; for (let i = 0; i < now.length; i++) if (now[i].visible) for (let j = i + 1; j < now.length; j++) if (now[j].visible && !together(now[i], now[j]) && (!moved || moved.has(i) || moved.has(j))) { if (cut(now[i], now[j])) out.push([now[i].node.name, now[j].node.name]); } return out;
  };
  const rest = touching(pose({})); report.rest = rest.map((p) => p.join(' x ')); for (const [a, b] of rest) expect(ok(a, b), `at rest: ${a} cuts ${b}`);
  report.sweeps = {};
  for (const [way, [steps, at2]] of Object.entries(sweeps)) {
    const many = quick ? Math.max(1, Math.round(steps / 10)) : steps, first = pose(at2(0)), found = new Map();
    for (let s = 0; s <= many; s++) {
      const k = s / many, now = pose(at2(k)), moved = s ? new Set(now.flatMap((p, i) => (p.visible && (!isDeepStrictEqual(p.position, first[i].position) || p.quaternion.some((v, c) => Math.abs(v - first[i].quaternion[c]) > 1e-9)) ? [i] : []))) : null;
      if (s && !moved.size) continue;
      for (const [a, b] of touching(now, moved)) if (!ok(a, b)) { const p = `${a} x ${b}`; if (!found.has(p)) found.set(p, [+k.toFixed(3), +k.toFixed(3)]); else found.get(p)[1] = +k.toFixed(3); }
    }
    report.sweeps[way] = { poses: many + 1, contacts: found.size }; for (const [p, range] of found) faults.push(`${way}: ${p} from ${range[0]} to ${range[1]}`);
  }
  report.poses = Object.values(report.sweeps).reduce((n, s) => n + s.poses, 1);
  return { report, faults };
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { report, faults } = check({ quick: process.argv.includes('--quick'), at: process.argv.includes('--at') ? process.argv[process.argv.indexOf('--at') + 1] : null, shift: process.argv.includes('--shift') ? Object.fromEntries([process.argv[process.argv.indexOf('--shift') + 1].split(':')].map(([part, by]) => [part, by.split(',').map(Number)])) : {} });
  console.log(JSON.stringify(report, null, 1)); for (const fault of faults) console.log('FAULT', fault);
  process.exitCode = faults.length ? 1 : 0;
}
