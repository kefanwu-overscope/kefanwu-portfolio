// Checks of the steering package with the added parts, on the packages' own decoded bytes:
//
//   node tools/steering-assembly-20261223/check.mjs [report.json]
//
// 1. everything the superseded package held is unchanged;  2. each added mesh is what parts.mjs makes, closed, inside the published
// bounds;  3. seats: each ring, screw and nut against the published cage or shaft it sits in;  4. motion: the page's own controller
// at all 121 published samples;  5. contact between every added part and every other part, triangle by triangle, at those samples
// and through a full turn of each shaft. Exits 1 if anything differs from what is expected.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import { isDeepStrictEqual } from 'node:util';
import { createSteeringMotion } from '../../studio-steering-motion.js';
import { readBufferView } from '../../studio-motion-runtime.js';
import { assemblyParts, BEARINGS, BEARING_MM, CROSS_SCREWS, SCREW_MM, UNITS_PER_MM } from './parts.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), STUDIO = path.join(ROOT, 'assets/studio-motion');
const BASE = 'steering-steel-20261216/manifest.7c7af81339ed349c.json';
// The package these checks are about, by name: the live one is made from it since 2026-12-28 (tools/steering-realism-20270118/).
export const CURRENT = Object.freeze({ manifest: 'steering-assembly-20261223/manifest.c362f11984811a5b.json', sha256: 'c362f11984811a5b7d19aa815d2183df68d1989758658ccf95e7b76efa02123d' });
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => a.map((x) => x / Math.hypot(...a));
const mm = (x, digits = 4) => +(x / UNITS_PER_MM).toFixed(digits);

// ---- packages ----
export function readPackage(name) {
  const file = path.join(STUDIO, name), bytes = fs.readFileSync(file), manifest = JSON.parse(bytes), buffer = {};
  for (const [key, b] of Object.entries(manifest.buffers)) {
    const packed = fs.readFileSync(path.join(path.dirname(file), b.url)); buffer[key] = Buffer.from(new Uint8Array(gunzipSync(packed)).buffer); // (a buffer of its own, from byte 0)
    if (sha(packed) !== b.sha256 || packed.length !== b.compressedBytes || buffer[key].length !== b.byteLength) throw new Error(`${name}: ${key} bytes`);
  }
  return { name, sha256: sha(bytes), manifest, buffer };
}
// One stream, read by the page's own decoder.
export const decode = ({ buffer }, descriptor) => readBufferView(buffer.geometry.buffer, descriptor);
export const mesh = (pack, node) => ({ name: node.name, group: node.group, position: decode(pack, node.geometry.position), normal: decode(pack, node.geometry.normal), index: decode(pack, node.geometry.index) });

// Open or wrongly turned edges of a mesh whose corners are joined by place (0 for a closed solid), and its volume in mm3.
export function closed({ position, index }) {
  const key = new Map(), weld = [], edges = new Map(); let volume = 0;
  for (let i = 0; i < position.length; i += 3) { const k = [0, 1, 2].map((c) => Math.round(position[i + c] / UNITS_PER_MM * 500)).join(); if (!key.has(k)) key.set(k, key.size); weld.push(key.get(k)); }
  for (let i = 0; i < index.length; i += 3) {
    const t = [index[i], index[i + 1], index[i + 2]], p = t.map((v) => [position[3 * v], position[3 * v + 1], position[3 * v + 2]]);
    volume += dot(p[0], cross(p[1], p[2])) / 6;
    for (let k = 0; k < 3; k++) { const a = weld[t[k]], b = weld[t[(k + 1) % 3]]; if (a !== b) { const e = a < b ? `${a},${b}` : `${b},${a}`; edges.set(e, (edges.get(e) || 0) + (a < b ? 1 : -1)); } }
  }
  return { openEdges: [...edges.values()].filter(Boolean).length, volumeMm3: +(volume / UNITS_PER_MM ** 3).toFixed(2) };
}

// ---- poses, from the page's own controller ----
export function poses(manifest, samples = 121) {
  const vector = (values) => ({ values: [...values], fromArray(a) { this.values = [...a]; return this; } });
  const nodes = manifest.nodes.map((n) => ({ position: vector(n.transform.position), quaternion: vector(n.transform.quaternion), scale: vector(n.transform.scale), userData: {}, updateMatrix() {} }));
  const motion = createSteeringMotion({ manifest, nodes });
  return Array.from({ length: samples }, (unused, i) => { motion.seek(i / (samples - 1)); return { pose: { ...motion.pose }, nodes: nodes.map((n) => ({ p: n.position.values, q: n.quaternion.values })) }; });
}
const rotate = ([x, y, z, w], v) => { const t = cross([x, y, z], v).map((c) => 2 * c), u = cross([x, y, z], t); return [v[0] + w * t[0] + u[0], v[1] + w * t[1] + u[1], v[2] + w * t[2] + u[2]]; };
const place = ({ p, q }, v) => { const r = rotate(q, v); return [r[0] + p[0], r[1] + p[1], r[2] + p[2]]; };
const back = ({ p, q }, v) => rotate([-q[0], -q[1], -q[2], q[3]], sub(v, p));
// Points of a body placed by `by`, in the coordinates of a body placed by `into`.
function turned(position, by, into) {
  const o = back(into, place(by, [0, 0, 0])), [x, y, z] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((e) => sub(back(into, place(by, e)), o)), out = new Float64Array(position.length);
  for (let i = 0; i < position.length; i += 3) for (let c = 0; c < 3; c++) out[i + c] = o[c] + position[i] * x[c] + position[i + 1] * y[c] + position[i + 2] * z[c];
  return out;
}
const corners = (b) => Float64Array.from([0, 1, 2, 3, 4, 5, 6, 7].flatMap((k) => [b[k & 1 ? 3 : 0], b[k & 2 ? 4 : 1], b[k & 4 ? 5 : 2]]));
function boxOf(position) {
  const b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  for (let i = 0; i < position.length; i += 3) for (let c = 0; c < 3; c++) { const v = position[i + c]; if (v < b[c]) b[c] = v; if (v > b[3 + c]) b[3 + c] = v; }
  return b;
}

// ---- triangle against triangle: a box tree over one mesh, asked for each triangle of the other ----
function tree({ position, index }) {
  const n = index.length / 3, box = new Float64Array(6 * n), order = Array.from({ length: n }, (unused, i) => i);
  for (let t = 0; t < n; t++) for (let c = 0; c < 3; c++) { const v = [0, 1, 2].map((k) => position[3 * index[3 * t + k] + c]); box[6 * t + c] = Math.min(...v); box[6 * t + 3 + c] = Math.max(...v); }
  const build = (list) => {
    const b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    for (const t of list) for (let c = 0; c < 3; c++) { b[c] = Math.min(b[c], box[6 * t + c]); b[3 + c] = Math.max(b[3 + c], box[6 * t + 3 + c]); }
    if (list.length <= 6) return { b, list };
    const size = [0, 1, 2].map((c) => b[3 + c] - b[c]), axis = size.indexOf(Math.max(...size)), middle = list.length >> 1;
    list.sort((s, t) => box[6 * s + axis] + box[6 * s + 3 + axis] - box[6 * t + axis] - box[6 * t + 3 + axis]);
    return { b, kids: [build(list.slice(0, middle)), build(list.slice(middle))] };
  };
  return build(order);
}
const apart = (a, b) => a[0] > b[3] || b[0] > a[3] || a[1] > b[4] || b[1] > a[4] || a[2] > b[5] || b[2] > a[5];
const corner = (m, t, k) => { const v = 3 * m.index[3 * t + k]; return [m.position[v], m.position[v + 1], m.position[v + 2]]; };
// Does the segment p-q cross the triangle? Touching counts. (Two triangles in one plane never count: nothing passes through.)
function pierces(p, q, [a, b, c]) {
  const n = cross(sub(b, a), sub(c, a)), l = Math.hypot(...n); if (l < 1e-16) return false;
  const dp = dot(n, sub(p, a)) / l, dq = dot(n, sub(q, a)) / l; if (dp * dq > 0 || dp === dq) return false;
  const s = dp / (dp - dq), x = [0, 1, 2].map((k) => p[k] + s * (q[k] - p[k]));
  return [[a, b], [b, c], [c, a]].every(([u, v]) => dot(cross(sub(v, u), sub(x, u)), n) >= 0);
}
// A triangle lying wholly on one side of the other's plane cannot cross it: the quick way out for nearly every pair.
function clear(T, S) {
  const [a, b, c] = S, ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  const side = (p) => nx * (p[0] - a[0]) + ny * (p[1] - a[1]) + nz * (p[2] - a[2]), d0 = side(T[0]), d1 = side(T[1]), d2 = side(T[2]);
  return (d0 > 0 && d1 > 0 && d2 > 0) || (d0 < 0 && d1 < 0 && d2 < 0);
}
function crossing(m, position, target, root) {
  const moved = { position, index: m.index }; let pairs = 0;
  for (let t = 0; t < m.index.length / 3; t++) {
    const T = [0, 1, 2].map((k) => corner(moved, t, k)), b = boxOf(T.flat());
    if (apart(b, root.b)) continue;
    const stack = [root];
    while (stack.length) {
      const node = stack.pop(); if (apart(b, node.b)) continue;
      if (node.kids) { stack.push(...node.kids); continue; }
      for (const s of node.list) { const S = [corner(target, s, 0), corner(target, s, 1), corner(target, s, 2)]; if (!clear(T, S) && !clear(S, T) && [0, 1, 2].some((k) => pierces(T[k], T[(k + 1) % 3], S) || pierces(S[k], S[(k + 1) % 3], T))) pairs++; }
    }
  }
  return pairs;
}

// Least-squares circle of points about an axis: the distance of its centre from the axis, and its radius (mm).
function circle(points, centre, axis) {
  const X = unit(cross(axis, Math.abs(axis[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0])), Y = cross(axis, X), P = points.map((p) => { const v = sub(p, centre); return [dot(v, X) / UNITS_PER_MM, dot(v, Y) / UNITS_PER_MM]; });
  const N = P.length, m = P.reduce((s, [x, y]) => { const r = x * x + y * y; return s.map((v, i) => v + [x, y, x * x, x * y, y * y, r * x, r * y, r][i]); }, Array(8).fill(0)).map((v) => v / N), [mx, my, xx, xy, yy, rx, ry, r2] = m;
  const A = xx - mx * mx, B = xy - mx * my, C = yy - my * my, D = (rx - mx * r2) / 2, E = (ry - my * r2) / 2, det = A * C - B * B, cx = (D * C - E * B) / det, cy = (A * E - B * D) / det;
  return { offset: Math.hypot(cx, cy), radius: Math.sqrt(r2 - 2 * cx * mx - 2 * cy * my + cx * cx + cy * cy) };
}

// samples: how many of the cycle's poses to look at for contact (121 are published); turnStep: degrees between the looks through a
// full turn of each shaft (0: none). The room test asks for fewer; motion is always checked at all 121.
export function check({ samples = 121, turnStep = 2 } = {}) {
  const failures = [], ok = (value, message) => { if (!value) failures.push(message); };
  const report = {}, index = CURRENT;
  const base = readPackage(BASE), next = readPackage(index.manifest), A = base.manifest, B = next.manifest, kept = A.nodes.length;
  // 1. unchanged
  ok(next.sha256 === index.sha256, 'index hash');
  const same = {
    nodes: isDeepStrictEqual(B.nodes.slice(0, kept), A.nodes), materials: isDeepStrictEqual(B.materials.slice(0, A.materials.length), A.materials),
    geometryBytes: next.buffer.geometry.subarray(0, base.buffer.geometry.length).equals(base.buffer.geometry),
    motion: ['motion', 'initialMotion'].every((k) => A.buffers[k].sha256 === B.buffers[k].sha256 && next.buffer[k].equals(base.buffer[k])),
    decoded: A.nodes.every((node, i) => ['position', 'normal', 'index'].every((k) => isDeepStrictEqual(decode(base, node.geometry[k]), decode(next, B.nodes[i].geometry[k])))),
    otherFields: isDeepStrictEqual(Object.fromEntries(Object.entries(B).filter(([k]) => !['nodes', 'materials', 'buffers', 'source'].includes(k))), Object.fromEntries(Object.entries(A).filter(([k]) => !['nodes', 'materials', 'buffers', 'source'].includes(k)))),
    source: Object.keys(A.source).every((k) => k === 'motionReport' ? Object.keys(A.source[k]).every((j) => j === 'groups' ? Object.entries(A.source[k].groups).every(([g, names]) => isDeepStrictEqual(B.source[k].groups[g].slice(0, names.length), names)) : isDeepStrictEqual(A.source[k][j], B.source[k][j])) : isDeepStrictEqual(A.source[k], B.source[k])),
  };
  for (const [k, v] of Object.entries(same)) ok(v, `the published ${k} changed`);
  report.package = { superseded: BASE, current: index.manifest, publishedNodes: kept, addedNodes: B.nodes.length - kept, publishedGeometryBytes: base.buffer.geometry.length, unchanged: same };

  // 2. the added meshes
  const all = B.nodes.map((node) => mesh(next, node)), added = all.slice(kept), made = assemblyParts(), byName = Object.fromEntries(all.map((m) => [m.name, m]));
  ok(added.length === made.length, 'number of added parts');
  report.parts = added.map((m, i) => {
    const error = m.position.reduce((worst, v, k) => Math.max(worst, Math.abs(v - made[i].position[k])), 0), solid = closed(m), low = [0, 1, 2].map((c) => m.position.reduce((v, x, k) => (k % 3 === c ? Math.min(v, x) : v), Infinity)), high = [0, 1, 2].map((c) => m.position.reduce((v, x, k) => (k % 3 === c ? Math.max(v, x) : v), -Infinity));
    ok(m.name === made[i].name && m.group === made[i].group && error / UNITS_PER_MM < 0.002, `${m.name}: not what parts.mjs makes`);
    ok(solid.openEdges === 0 && solid.volumeMm3 > 0, `${m.name}: open or inside out`);
    ok(low.every((v, c) => v >= A.bounds.initial.min[c]) && high.every((v, c) => v <= A.bounds.initial.max[c]), `${m.name}: outside the published bounds`);
    return { name: m.name, group: m.group, slot: B.materials[B.nodes[kept + i].materialIndices[0]].name, triangles: m.index.length / 3, packingErrorMm: mm(error), ...solid };
  });
  const triangles = (prefix) => report.parts.filter((p) => p.name.startsWith(prefix)).reduce((s, p) => s + p.triangles, 0);
  report.trianglesPerBearing = BEARINGS.map((b) => triangles(b.id)); ok(BEARINGS.length === 3 && report.trianglesPerBearing.every((n) => n < 6000), 'bearing triangles');

  // 3. seats: circles fitted to the published cage bore and shaft, and to the added rings, all about the published shaft axis
  const axes = B.source.motionReport.shaftAxes.map(({ point, direction }) => ({ point, direction: unit(direction) }));
  const ring = (m, centre, axis, radius, z0, z1) => { const out = []; for (let i = 0; i < m.position.length; i += 3) { const v = sub([m.position[i], m.position[i + 1], m.position[i + 2]], centre), z = dot(v, axis), r = Math.hypot(...sub(v, axis.map((a) => a * z))); if (Math.abs(r / UNITS_PER_MM - radius) < 0.03 && z / UNITS_PER_MM > z0 && z / UNITS_PER_MM < z1) out.push([m.position[i], m.position[i + 1], m.position[i + 2]]); } return out; };
  const CAGE = ['mat_steel_part_15', 'mat_steel_part_15', 'mat_steel_part_14'], SHAFT = ['mat_steel_part_13', 'mat_steel_part_13', 'mat_steel_part_11'];
  report.seats = BEARINGS.map((b, i) => {
    const { point, direction } = axes[i < 2 ? 0 : 2], m = BEARING_MM, centre = b.centre, off = sub(centre, point), along = dot(off, direction);
    const cage = circle(ring(byName[CAGE[i]], centre, direction, m.outerRadius, -5.7, 5.7), centre, direction), shaft = circle(ring(byName[SHAFT[i]], centre, direction, m.boreRadius, -30, 30), centre, direction);
    const outer = circle(ring(byName[`${b.id}_outer_ring`], centre, direction, m.outerRadius - m.outerRelief, -5, 5), centre, direction), inner = circle(ring(byName[`${b.id}_inner_ring`], centre, direction, m.boreRadius + m.boreRelief, -5, 5), centre, direction);
    const row = { bearing: b.id, cage: CAGE[i], shaft: SHAFT[i], centreOffShaftAxisMm: mm(Math.hypot(...sub(off, direction.map((d) => d * along))), 5), outerRingToCageBoreMm: +(outer.offset + cage.offset).toFixed(5), innerRingToShaftMm: +(inner.offset + shaft.offset).toFixed(5), cageBoreRadiusMm: +cage.radius.toFixed(4), outerRingRadiusMm: +outer.radius.toFixed(4), shaftRadiusMm: +shaft.radius.toFixed(4), innerRingBoreMm: +inner.radius.toFixed(4) };
    ok([row.centreOffShaftAxisMm, row.outerRingToCageBoreMm, row.innerRingToShaftMm].every((v) => v <= 0.05), `${b.id}: not concentric`);
    return row;
  });
  report.screws = CROSS_SCREWS.map((s) => {
    const { point, direction } = axes[2], a = unit(s.axis), v = sub(s.centre, point), n = cross(a, direction);
    const row = { screw: s.id, axisOffShaftAxisMm: mm(Math.abs(dot(v, n)) / Math.hypot(...n)), squareToShaftDeg: +(Math.acos(Math.abs(dot(a, direction))) * 180 / Math.PI).toFixed(3) };
    ok(row.axisOffShaftAxisMm <= 0.05 && Math.abs(row.squareToShaftDeg - 90) < 0.05, `screw ${s.id}`); return row;
  });

  // 4. motion at the published samples
  const at = poses(B), leader = { fixed_frame: null, wheel_and_upper_shaft: 'mat_steel_part_13', lower_shaft_and_yoke: 'mat_steel_part_11' }, number = (name) => B.nodes.findIndex((n) => n.name === name);
  for (const m of added) {
    const lead = leader[m.group], i = number(m.name), j = lead ? number(lead) : i, still = { p: [0, 0, 0], q: [0, 0, 0, 1] };
    ok(at.every(({ nodes }) => isDeepStrictEqual(nodes[i], lead ? nodes[j] : still)), `${m.name}: does not move with ${lead || 'the frame'}`);
  }
  report.motion = { samples: at.length, wheelDegrees: [Math.min(...at.map((s) => s.pose.wheelRadians)), Math.max(...at.map((s) => s.pose.wheelRadians))].map((v) => +(v * 180 / Math.PI).toFixed(3)), lowerShaftDegrees: [Math.min(...at.map((s) => s.pose.lowerRadians)), Math.max(...at.map((s) => s.pose.lowerRadians))].map((v) => +(v * 180 / Math.PI).toFixed(3)), withTheirShaft: added.filter((m) => leader[m.group]).map((m) => m.name), still: added.filter((m) => !leader[m.group]).map((m) => m.name) };

  // 5. contact. Bodies that keep their places to each other are looked at once; a full turn of a shaft is looked at against the frame.
  const trees = new Map(all.map((m) => [m.name, tree(m)])), contact = {}, looked = new Map();
  const look = (m, other, by, into, where) => {
    const root = trees.get(other.name), rigid = m.group === other.group;
    if (apart(rigid ? trees.get(m.name).b : boxOf(turned(corners(trees.get(m.name).b), by, into)), root.b)) return;
    const key = `${m.name}|${other.name}`, state = rigid ? 0 : JSON.stringify([by, into]);
    if (!looked.has(key)) looked.set(key, new Map()); const known = looked.get(key);
    if (!known.has(state)) known.set(state, crossing(m, rigid ? m.position : turned(m.position, by, into), other, root));
    if (known.get(state)) { const c = contact[key] ??= { places: 0, first: where }; c.places++; }
  };
  const pairs = added.flatMap((m, i) => all.filter((o, j) => j < kept || j > kept + i).map((o) => [m, o]));
  const looks = Array.from({ length: samples }, (unused, i) => Math.round(i * (at.length - 1) / (samples - 1)));
  for (const s of looks) { const { nodes } = at[s]; for (const [m, o] of pairs) look(m, o, nodes[number(m.name)], nodes[number(o.name)], `sample ${s}`); }
  let turns = 0;
  for (const [group, { point, direction }] of [['wheel_and_upper_shaft', axes[0]], ['lower_shaft_and_yoke', axes[2]]]) for (let degree = 0; turnStep && degree < 360; degree += turnStep) {
    const h = degree * Math.PI / 360, q = [...direction.map((d) => d * Math.sin(h)), Math.cos(h)], r = rotate(q, point), turn = { p: sub(point, r), q }, still = { p: [0, 0, 0], q: [0, 0, 0, 1] }; turns++;
    for (const [m, o] of pairs) if (m.group === group && o.group === 'fixed_frame') look(m, o, turn, still, `${group} at ${degree} degrees`); else if (o.group === group && m.group === 'fixed_frame') look(m, o, still, turn, `${group} at ${degree} degrees`);
  }
  // Expected: a shield is pressed into its own outer ring; a head or nut sits on the shaft's flat; the screws pass through the pinion's
  // hollow shank (mat_steel_part_20), inside the shaft and out of sight.
  const expected = (key) => /^(bearing_\d)_outer_ring\|\1_shields$/.test(key) || /^(cross_screw|lock_nut)_(upper|lower)\|mat_steel_part_11$/.test(key) || /^cross_screw_(upper|lower)\|mat_steel_part_20$/.test(key);
  report.contact = { samples, fullTurnPositions: turns, pairs: pairs.length, seated: Object.fromEntries(Object.entries(contact).filter(([k]) => expected(k))), unexpected: Object.fromEntries(Object.entries(contact).filter(([k]) => !expected(k))) };
  ok(Object.keys(report.contact.unexpected).length === 0, `contact: ${Object.keys(report.contact.unexpected).join(', ')}`);
  report.failures = failures;
  return report;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const report = check(), text = JSON.stringify(report, null, 1);
  if (process.argv[2]) fs.writeFileSync(process.argv[2], text + '\n');
  console.log(text); process.exitCode = report.failures.length ? 1 : 0;
}
