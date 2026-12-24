// Triangle-level clearance gate for the animated steering model (read-only on the model data).
//
//   node tools/model-tour/clearance.cjs [--out <dir>]
//
// Default out: <tree>/../steering/build/clearance. Deterministic (no randomness except a fixed-seed
// LCG used for the triangle-test self-check). Plain Node, CommonJS, fs/zlib/path only.
//
// Method (also written into clearance.json -> method):
//  * Geometry decoded exactly as the site does (gzip, planar byte order, delta-component predictor,
//    affine decode). Node transforms are identity; coordinates are source space (Blender Z-up).
//  * Every part gets a BVH (median split, <= 4 triangles per leaf) built once in the rest pose. At each
//    pose the vertices of moving parts are transformed rigidly (Rodrigues about the normalized shaft
//    axis through its stored point, or +X translation for the rack group) and the BVH boxes refit.
//  * All cross-group part pairs with at least one moving part are tested (moving vs fixed, moving vs a
//    different moving group). Same-group pairs are rigid together and skipped. A pair is culled at a
//    pose only if its root boxes do not overlap; otherwise BVH-vs-BVH traversal reaches every
//    overlapping leaf pair and every triangle pair is tested exactly.
//  * Triangle-triangle test: signed plane distances of each triangle against the other's plane;
//    for the non-coplanar case both triangles' crossing intervals on the common line D = nA x nB are
//    computed and intersected (gives the intersection segment and its length); coplanar triangles use
//    a 2-D edge-crossing / containment test. Touching (distance 0 within 1e-10 units) counts as contact.
//  * Penetration depth of an intersecting part pair: every vertex and every triangle centroid of each
//    part that lies inside the other part's world box is tested for being inside the other's closed
//    mesh (ray parity, 2-of-3 rays along fixed irrational directions); for inside points the distance to
//    the nearest surface triangle of that mesh is taken. depth = max over both directions. It is a
//    lower bound of the true maximum penetration (sample-based) but covers whole parts, not only the
//    triangles that cross. Mesh closedness (open edges after welding equal positions) is recorded.
//  * Coaxial tolerance (0.05 mm): only for a rotating part vs a fixed part, and only if every
//    intersecting triangle pair at that pose is a pair of coaxial cylinder facets: both triangles have
//    normals perpendicular to the rotating part's axis (|n.a| <= 0.02) and radial (|n.u| >= 0.98), all
//    three vertices at the same radius about that axis within 0.1 mm, and the two radii equal within
//    0.1 mm. This is a pose-independent property of the triangles (radius about the axis is invariant
//    under rotation about it), so the onset of a real collision (end faces, shoulders, other radii)
//    cannot be excused. Depths above 0.05 mm are never ignored.

'use strict';
const fs = require('fs'), zlib = require('zlib'), path = require('path');
const T_START = Date.now();
const TREE = path.resolve(__dirname, '..', '..');
let OUT = path.resolve(TREE, '..', 'steering', 'build', 'clearance');
{ const k = process.argv.indexOf('--out'); if (k > 0 && process.argv[k + 1]) OUT = path.resolve(process.argv[k + 1]); }
const QUICK = process.argv.includes('--quick'); // coarse grids for a smoke run only; never the gate result
if (QUICK && process.argv.indexOf('--out') < 0) { console.error('--quick needs an explicit --out (it must not overwrite the gate result)'); process.exit(2); }
// The live model's package (steering-assembly-20261223: with its bearings, cross screws and nuts). It was pinned to the first published one.
const LIVE = path.join(TREE, 'assets', 'studio-motion', JSON.parse(fs.readFileSync(path.join(TREE, 'assets', 'studio-motion', 'index.json'), 'utf8')).projects.steering.manifest);
const DIR = path.dirname(LIVE), MANIFEST = path.basename(LIVE);
const m = JSON.parse(fs.readFileSync(path.join(DIR, MANIFEST), 'utf8'));
const raw = zlib.gunzipSync(fs.readFileSync(path.join(DIR, m.buffers.geometry.url)));
const buffer = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
const TYPES = { float32: Float32Array, uint32: Uint32Array, uint16: Uint16Array, uint8: Uint8Array };
function view(d) {
  const Type = TYPES[d.componentType || 'float32'], itemSize = d.itemSize || 1, length = d.count * itemSize;
  let a = new Type(buffer, d.byteOffset || 0, length);
  if (d.byteOrder === 'planar') { const b = new Uint8Array(buffer, d.byteOffset || 0, length * Type.BYTES_PER_ELEMENT); a = new Type(length);
    if (Type.BYTES_PER_ELEMENT === 2) for (let i = 0; i < length; i++) a[i] = b[i] | b[length + i] << 8; else if (Type.BYTES_PER_ELEMENT === 4) for (let i = 0; i < length; i++) a[i] = b[i] | b[length + i] << 8 | b[2 * length + i] << 16 | b[3 * length + i] << 24; else a.set(b); }
  if (d.predictor === 'delta-component') { if (!d.byteOrder) a = a.slice(); for (let i = itemSize; i < length; i++) a[i] += a[i - itemSize]; }
  if (d.decode) { const f = new Float64Array(length); for (let i = 0; i < length; i += itemSize) for (let c = 0; c < itemSize; c++) f[i + c] = d.decode.offset[c] + a[i + c] * d.decode.scale[c]; return f; }
  return a;
}

// ---------------------------------------------------------------- constants and rigs
const UNITS_PER_MM = 0.006125, UNITS_PER_IN = UNITS_PER_MM * 25.4;
const RACK_PER_RAD = 4 * 25.4 * UNITS_PER_MM / (2 * Math.PI);
const PHASE = 49.6 * Math.PI / 180;
const rep = m.source.motionReport;
const rawDirs = rep.shaftAxes.map((a) => a.direction);
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const B0 = dot3(rawDirs[0], rawDirs[1]), B1 = dot3(rawDirs[1], rawDirs[2]);
const AXES = rep.shaftAxes.map((a) => { const L = Math.hypot(...a.direction); return { p: a.point.slice(), d: a.direction.map((x) => x / L) }; });
const cardan = (x, b) => Math.atan2(Math.sin(x), b * Math.cos(x));
const wrap = (x) => Math.atan2(Math.sin(x), Math.cos(x));
const middleOf = (w) => (w === 0 ? 0 : wrap(cardan(w + PHASE, B0) - cardan(PHASE, B0)));
const RACK_AMP_R0 = Math.max(...(rep.rackRange || []).map(Math.abs));
const anglesR0 = (w) => { if (w === 0) return [0, 0, 0]; const mid = middleOf(w); return [w, mid, cardan(mid, B1)]; };
const LOWER_LIMIT_R0 = Math.max(...[-Math.PI / 2, Math.PI / 2].map((w) => Math.abs(anglesR0(w)[2])));
const poseR1 = (w) => ({ rot: [w, middleOf(w), w], rack: RACK_PER_RAD * w });
const poseR0 = (w) => { const a = anglesR0(w); return { rot: a, rack: RACK_AMP_R0 * a[2] / LOWER_LIMIT_R0 }; };
const NEUTRAL = { rot: [0, 0, 0], rack: 0 };
const GROUP_AXIS = { wheel_and_upper_shaft: 0, middle_shaft_and_yokes: 1, lower_shaft_and_yoke: 2 };
const RACK_GROUP = 'rack_and_tie_rod_ends', FIXED = 'fixed_frame';
const rad = (deg) => deg * Math.PI / 180, degOf = (r) => r * 180 / Math.PI;
const r6 = (x) => (x == null ? null : +x.toFixed(6)), r4 = (x) => (x == null ? null : +x.toFixed(4)), r3 = (x) => (x == null ? null : +x.toFixed(3));

// ---------------------------------------------------------------- parts
const membership = {}; for (const [g, names] of Object.entries(rep.groups)) for (const n of names) membership[n] = g;
const parts = m.nodes.map((n, i) => {
  const pos = view(n.geometry.position), idx = view(n.geometry.index);
  const group = n.group || membership[n.name];
  if (membership[n.name] && membership[n.name] !== group) throw new Error('group mismatch ' + n.name);
  const t = n.transform || {};
  const identity = JSON.stringify(t.position || [0, 0, 0]) === '[0,0,0]' && JSON.stringify(t.quaternion || [0, 0, 0, 1]) === '[0,0,0,1]' && JSON.stringify(t.scale || [1, 1, 1]) === '[1,1,1]';
  if (!identity) throw new Error('non-identity transform ' + n.name);
  return { i, name: n.name, group, pos, idx, nT: idx.length / 3, moving: group !== FIXED, wpos: group === FIXED ? pos : new Float64Array(pos.length) };
});
const totalTris = parts.reduce((s, p) => s + p.nT, 0);
if (parts.length !== 67 || totalTris !== 175530) throw new Error(`inventory changed: ${parts.length} nodes, ${totalTris} triangles`);
const byName = Object.fromEntries(parts.map((p) => [p.name, p]));

// Mesh closedness: weld equal positions, count edges used by exactly one triangle / more than two.
for (const p of parts) {
  const key = new Map(), weld = new Int32Array(p.pos.length / 3);
  for (let v = 0; v < weld.length; v++) { const k = p.pos[3 * v] + ',' + p.pos[3 * v + 1] + ',' + p.pos[3 * v + 2]; if (!key.has(k)) key.set(k, key.size); weld[v] = key.get(k); }
  const edges = new Map(); let degenerate = 0;
  for (let t = 0; t < p.nT; t++) {
    const a = weld[p.idx[3 * t]], b = weld[p.idx[3 * t + 1]], c = weld[p.idx[3 * t + 2]];
    if (a === b || b === c || a === c) { degenerate++; continue; }
    for (const [u, v] of [[a, b], [b, c], [c, a]]) { const k = u < v ? u * 1e7 + v : v * 1e7 + u; edges.set(k, (edges.get(k) || 0) + 1); }
  }
  let open = 0, nonManifold = 0; for (const c of edges.values()) { if (c === 1) open++; else if (c > 2) nonManifold++; }
  p.mesh = { triangles: p.nT, weldedVertices: key.size, openEdges: open, nonManifoldEdges: nonManifold, degenerateTriangles: degenerate };
  p.closed = open === 0;
}

// ---------------------------------------------------------------- BVH
const LEAF = 4;
function buildBVH(p) {
  const P = p.pos, I = p.idx, nT = p.nT, cen = new Float64Array(3 * nT);
  for (let t = 0; t < nT; t++) for (let c = 0; c < 3; c++) cen[3 * t + c] = (P[3 * I[3 * t] + c] + P[3 * I[3 * t + 1] + c] + P[3 * I[3 * t + 2] + c]) / 3;
  const order = new Int32Array(nT); for (let t = 0; t < nT; t++) order[t] = t;
  const cap = 2 * nT + 1, left = new Int32Array(cap), right = new Int32Array(cap), start = new Int32Array(cap), count = new Int32Array(cap);
  let n = 0;
  function rec(s, e) {
    const id = n++;
    let mn0 = Infinity, mn1 = Infinity, mn2 = Infinity, mx0 = -Infinity, mx1 = -Infinity, mx2 = -Infinity;
    for (let k = s; k < e; k++) { const t = 3 * order[k]; mn0 = Math.min(mn0, cen[t]); mx0 = Math.max(mx0, cen[t]); mn1 = Math.min(mn1, cen[t + 1]); mx1 = Math.max(mx1, cen[t + 1]); mn2 = Math.min(mn2, cen[t + 2]); mx2 = Math.max(mx2, cen[t + 2]); }
    const ex = [mx0 - mn0, mx1 - mn1, mx2 - mn2], ax = ex[0] >= ex[1] && ex[0] >= ex[2] ? 0 : ex[1] >= ex[2] ? 1 : 2;
    if (e - s <= LEAF || ex[ax] === 0) { left[id] = -1; right[id] = -1; start[id] = s; count[id] = e - s; return id; }
    const sub = order.subarray(s, e); sub.sort((a, b) => cen[3 * a + ax] - cen[3 * b + ax] || a - b);
    const mid = (s + e) >> 1;
    left[id] = rec(s, mid); right[id] = rec(mid, e); start[id] = 0; count[id] = 0; return id;
  }
  rec(0, nT);
  p.bvh = { n, left: left.subarray(0, n), right: right.subarray(0, n), start: start.subarray(0, n), count: count.subarray(0, n), order, box: new Float64Array(6 * n) };
  refit(p);
}
function refit(p) {
  const { n, left, right, start, count, order, box } = p.bvh, W = p.wpos, I = p.idx;
  for (let id = n - 1; id >= 0; id--) {
    const o = 6 * id;
    if (left[id] < 0) {
      let a0 = Infinity, a1 = Infinity, a2 = Infinity, b0 = -Infinity, b1 = -Infinity, b2 = -Infinity;
      for (let k = start[id], e = start[id] + count[id]; k < e; k++) { const t = 3 * order[k];
        for (let j = 0; j < 3; j++) { const v = 3 * I[t + j]; const x = W[v], y = W[v + 1], z = W[v + 2];
          if (x < a0) a0 = x; if (x > b0) b0 = x; if (y < a1) a1 = y; if (y > b1) b1 = y; if (z < a2) a2 = z; if (z > b2) b2 = z; } }
      box[o] = a0; box[o + 1] = a1; box[o + 2] = a2; box[o + 3] = b0; box[o + 4] = b1; box[o + 5] = b2;
    } else {
      const l = 6 * left[id], r = 6 * right[id];
      for (let c = 0; c < 3; c++) { box[o + c] = Math.min(box[l + c], box[r + c]); box[o + 3 + c] = Math.max(box[l + 3 + c], box[r + 3 + c]); }
    }
  }
}
for (const p of parts) { if (p.moving) p.wpos.set(p.pos); buildBVH(p); }

// ---------------------------------------------------------------- pose application
function rotMatrix(d, t) { const c = Math.cos(t), s = Math.sin(t), k = 1 - c, [x, y, z] = d;
  return [c + x * x * k, x * y * k - z * s, x * z * k + y * s, y * x * k + z * s, c + y * y * k, y * z * k - x * s, z * x * k - y * s, z * y * k + x * s, c + z * z * k]; }
function placeGroup(group, pose) {
  for (const p of parts) {
    if (p.group !== group) continue;
    const P = p.pos, W = p.wpos;
    if (group === RACK_GROUP) { const dx = pose.rack; for (let v = 0; v < P.length; v += 3) { W[v] = P[v] + dx; W[v + 1] = P[v + 1]; W[v + 2] = P[v + 2]; } }
    else { const ax = AXES[GROUP_AXIS[group]], R = rotMatrix(ax.d, pose.rot[GROUP_AXIS[group]]), [px, py, pz] = ax.p;
      for (let v = 0; v < P.length; v += 3) { const x = P[v] - px, y = P[v + 1] - py, z = P[v + 2] - pz;
        W[v] = R[0] * x + R[1] * y + R[2] * z + px; W[v + 1] = R[3] * x + R[4] * y + R[5] * z + py; W[v + 2] = R[6] * x + R[7] * y + R[8] * z + pz; } }
    refit(p);
  }
}
const MOVING_GROUPS = [...Object.keys(GROUP_AXIS), RACK_GROUP];
function applyPose(pose, groups = MOVING_GROUPS) { for (const g of groups) placeGroup(g, pose); }

// ---------------------------------------------------------------- triangle-triangle test
const EPS_D = 1e-10; // units (about 1.6e-8 mm): touching within this counts as contact
let LAST_COPLANAR = false;
function orient2(ax, ay, bx, by, cx, cy) { return (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); }
function onSeg(ax, ay, bx, by, px, py) { return Math.min(ax, bx) <= px && px <= Math.max(ax, bx) && Math.min(ay, by) <= py && py <= Math.max(ay, by); }
function segX(ax, ay, bx, by, cx, cy, dx, dy) {
  const o1 = orient2(ax, ay, bx, by, cx, cy), o2 = orient2(ax, ay, bx, by, dx, dy), o3 = orient2(cx, cy, dx, dy, ax, ay), o4 = orient2(cx, cy, dx, dy, bx, by);
  if (((o1 > 0 && o2 < 0) || (o1 < 0 && o2 > 0)) && ((o3 > 0 && o4 < 0) || (o3 < 0 && o4 > 0))) return true;
  if (o1 === 0 && onSeg(ax, ay, bx, by, cx, cy)) return true; if (o2 === 0 && onSeg(ax, ay, bx, by, dx, dy)) return true;
  if (o3 === 0 && onSeg(cx, cy, dx, dy, ax, ay)) return true; if (o4 === 0 && onSeg(cx, cy, dx, dy, bx, by)) return true;
  return false;
}
function inTri2(px, py, ax, ay, bx, by, cx, cy) { const d1 = orient2(ax, ay, bx, by, px, py), d2 = orient2(bx, by, cx, cy, px, py), d3 = orient2(cx, cy, ax, ay, px, py);
  return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0)); }
function coplanar(n, A, B) { // A, B: arrays of 9 numbers
  const ax = Math.abs(n[0]), ay = Math.abs(n[1]), az = Math.abs(n[2]);
  const i0 = ax >= ay && ax >= az ? 1 : 0, i1 = ax >= ay && ax >= az ? 2 : ay >= az ? 2 : 1;
  const a = [A[i0], A[i1], A[3 + i0], A[3 + i1], A[6 + i0], A[6 + i1]], b = [B[i0], B[i1], B[3 + i0], B[3 + i1], B[6 + i0], B[6 + i1]];
  for (let i = 0; i < 3; i++) { const j = (i + 1) % 3; for (let k = 0; k < 3; k++) { const l = (k + 1) % 3;
    if (segX(a[2 * i], a[2 * i + 1], a[2 * j], a[2 * j + 1], b[2 * k], b[2 * k + 1], b[2 * l], b[2 * l + 1])) return true; } }
  return inTri2(a[0], a[1], b[0], b[1], b[2], b[3], b[4], b[5]) || inTri2(b[0], b[1], a[0], a[1], a[2], a[3], a[4], a[5]);
}
function interval(t0, t1, t2, d0, d1, d2, out) {
  let lo = Infinity, hi = -Infinity; const ts = [t0, t1, t2], ds = [d0, d1, d2];
  for (let i = 0; i < 3; i++) { if (ds[i] === 0) { lo = Math.min(lo, ts[i]); hi = Math.max(hi, ts[i]); }
    const j = (i + 1) % 3; if ((ds[i] > 0 && ds[j] < 0) || (ds[i] < 0 && ds[j] > 0)) { const t = ts[i] + (ts[j] - ts[i]) * ds[i] / (ds[i] - ds[j]); lo = Math.min(lo, t); hi = Math.max(hi, t); } }
  out[0] = lo; out[1] = hi;
}
const IA = new Float64Array(2), IB = new Float64Array(2), TA = new Float64Array(9), TB = new Float64Array(9);
// Returns -1 when disjoint, else the intersection segment length (0 for a coplanar or single-point contact).
function triTri(A, B) {
  const e1x = B[3] - B[0], e1y = B[4] - B[1], e1z = B[5] - B[2], e2x = B[6] - B[0], e2y = B[7] - B[1], e2z = B[8] - B[2];
  const nBx = e1y * e2z - e1z * e2y, nBy = e1z * e2x - e1x * e2z, nBz = e1x * e2y - e1y * e2x, nBl = Math.hypot(nBx, nBy, nBz);
  const f1x = A[3] - A[0], f1y = A[4] - A[1], f1z = A[5] - A[2], f2x = A[6] - A[0], f2y = A[7] - A[1], f2z = A[8] - A[2];
  const nAx = f1y * f2z - f1z * f2y, nAy = f1z * f2x - f1x * f2z, nAz = f1x * f2y - f1y * f2x, nAl = Math.hypot(nAx, nAy, nAz);
  if (!(nBl > 1e-14) || !(nAl > 1e-14)) return -1; // degenerate (counted separately)
  const eb = nBl * EPS_D, ea = nAl * EPS_D;
  let da0 = nBx * (A[0] - B[0]) + nBy * (A[1] - B[1]) + nBz * (A[2] - B[2]);
  let da1 = nBx * (A[3] - B[0]) + nBy * (A[4] - B[1]) + nBz * (A[5] - B[2]);
  let da2 = nBx * (A[6] - B[0]) + nBy * (A[7] - B[1]) + nBz * (A[8] - B[2]);
  if (Math.abs(da0) < eb) da0 = 0; if (Math.abs(da1) < eb) da1 = 0; if (Math.abs(da2) < eb) da2 = 0;
  if ((da0 > 0 && da1 > 0 && da2 > 0) || (da0 < 0 && da1 < 0 && da2 < 0)) return -1;
  let db0 = nAx * (B[0] - A[0]) + nAy * (B[1] - A[1]) + nAz * (B[2] - A[2]);
  let db1 = nAx * (B[3] - A[0]) + nAy * (B[4] - A[1]) + nAz * (B[5] - A[2]);
  let db2 = nAx * (B[6] - A[0]) + nAy * (B[7] - A[1]) + nAz * (B[8] - A[2]);
  if (Math.abs(db0) < ea) db0 = 0; if (Math.abs(db1) < ea) db1 = 0; if (Math.abs(db2) < ea) db2 = 0;
  if ((db0 > 0 && db1 > 0 && db2 > 0) || (db0 < 0 && db1 < 0 && db2 < 0)) return -1;
  const Dx = nAy * nBz - nAz * nBy, Dy = nAz * nBx - nAx * nBz, Dz = nAx * nBy - nAy * nBx, Dl = Math.hypot(Dx, Dy, Dz);
  if ((da0 === 0 && da1 === 0 && da2 === 0) || (db0 === 0 && db1 === 0 && db2 === 0) || Dl < 1e-12 * nAl * nBl) {
    LAST_COPLANAR = true; return coplanar([nAx, nAy, nAz], A, B) ? 0 : -1;
  }
  LAST_COPLANAR = false;
  interval(Dx * A[0] + Dy * A[1] + Dz * A[2], Dx * A[3] + Dy * A[4] + Dz * A[5], Dx * A[6] + Dy * A[7] + Dz * A[8], da0, da1, da2, IA);
  interval(Dx * B[0] + Dy * B[1] + Dz * B[2], Dx * B[3] + Dy * B[4] + Dz * B[5], Dx * B[6] + Dy * B[7] + Dz * B[8], db0, db1, db2, IB);
  const lo = Math.max(IA[0], IB[0]), hi = Math.min(IA[1], IB[1]);
  if (lo > hi + Dl * EPS_D) return -1;
  return Math.max(0, hi - lo) / Dl;
}
function loadTri(p, t, out) { const W = p.wpos, I = p.idx; for (let j = 0; j < 3; j++) { const v = 3 * I[3 * t + j]; out[3 * j] = W[v]; out[3 * j + 1] = W[v + 1]; out[3 * j + 2] = W[v + 2]; } }

// ---------------------------------------------------------------- coaxial cylinder facets
const COAX_TOL = 0.1 * UNITS_PER_MM;
function coaxTable(p, axisIndex) {
  p.coax = p.coax || [];
  if (p.coax[axisIndex]) return p.coax[axisIndex];
  const { p: o, d } = AXES[axisIndex], P = p.pos, I = p.idx, r = new Float64Array(p.nT).fill(-1);
  for (let t = 0; t < p.nT; t++) {
    const v = [0, 1, 2].map((j) => [P[3 * I[3 * t + j]], P[3 * I[3 * t + j] + 1], P[3 * I[3 * t + j] + 2]]);
    const e1 = v[1].map((x, c) => x - v[0][c]), e2 = v[2].map((x, c) => x - v[0][c]);
    const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], nl = Math.hypot(...n);
    if (!(nl > 1e-14)) continue;
    const nu = n.map((x) => x / nl); if (Math.abs(dot3(nu, d)) > 0.02) continue;
    const radii = v.map((q) => { const w = q.map((x, c) => x - o[c]), a = dot3(w, d); return Math.hypot(w[0] - a * d[0], w[1] - a * d[1], w[2] - a * d[2]); });
    if (Math.max(...radii) - Math.min(...radii) > COAX_TOL) continue;
    const g = [0, 1, 2].map((c) => (v[0][c] + v[1][c] + v[2][c]) / 3), w = g.map((x, c) => x - o[c]), a = dot3(w, d), u = [w[0] - a * d[0], w[1] - a * d[1], w[2] - a * d[2]], ul = Math.hypot(...u);
    if (!(ul > 1e-9) || Math.abs(dot3(nu, u) / ul) < 0.98) continue;
    r[t] = (radii[0] + radii[1] + radii[2]) / 3;
  }
  return (p.coax[axisIndex] = r);
}

// ---------------------------------------------------------------- pair collision
let STACK = new Int32Array(1 << 16);
function boxesOverlap(a, oa, b, ob) {
  return a[oa] <= b[ob + 3] + EPS_D && b[ob] <= a[oa + 3] + EPS_D && a[oa + 1] <= b[ob + 4] + EPS_D && b[ob + 1] <= a[oa + 4] + EPS_D && a[oa + 2] <= b[ob + 5] + EPS_D && b[ob + 2] <= a[oa + 5] + EPS_D;
}
const BA = new Float64Array(6), BB = new Float64Array(6);
function triBox(T, out) { for (let c = 0; c < 3; c++) { out[c] = Math.min(T[c], T[3 + c], T[6 + c]); out[3 + c] = Math.max(T[c], T[3 + c], T[6 + c]); } }
let ROOT_FLAG = null;
function collide(A, B, pair) {
  const a = A.bvh, b = B.bvh; const res = { triPairs: 0, coplanarPairs: 0, lengthUnits: 0, nonCoaxPairs: 0 };
  if (!boxesOverlap(a.box, 0, b.box, 0)) return res;
  if (ROOT_FLAG) pair[ROOT_FLAG] = true;
  const cA = pair.coaxAxis >= 0 ? coaxTable(A, pair.coaxAxis) : null, cB = pair.coaxAxis >= 0 ? coaxTable(B, pair.coaxAxis) : null;
  let sp = 0; STACK[sp++] = 0; STACK[sp++] = 0;
  while (sp > 0) {
    const nb = STACK[--sp], na = STACK[--sp];
    if (!boxesOverlap(a.box, 6 * na, b.box, 6 * nb)) continue;
    const la = a.left[na] < 0, lb = b.left[nb] < 0;
    if (la && lb) {
      for (let i = a.start[na], ie = i + a.count[na]; i < ie; i++) { const ta = a.order[i]; loadTri(A, ta, TA); triBox(TA, BA);
        for (let j = b.start[nb], je = j + b.count[nb]; j < je; j++) { const tb = b.order[j]; loadTri(B, tb, TB); triBox(TB, BB);
          if (!boxesOverlap(BA, 0, BB, 0)) continue;
          const L = triTri(TA, TB); if (L < 0) continue;
          res.triPairs++; if (LAST_COPLANAR) res.coplanarPairs++; else res.lengthUnits += L;
          if (!(cA && cA[ta] > 0 && cB[tb] > 0 && Math.abs(cA[ta] - cB[tb]) <= COAX_TOL)) { res.nonCoaxPairs++; if (pair.diag) pair.diag.push(ta, tb); }
        } }
      continue;
    }
    if (sp + 4 > STACK.length) { const s = new Int32Array(STACK.length * 2); s.set(STACK); STACK = s; }
    const oa = 6 * na, ob = 6 * nb;
    const va = (a.box[oa + 3] - a.box[oa]) * (a.box[oa + 4] - a.box[oa + 1]) * (a.box[oa + 5] - a.box[oa + 2]);
    const vb = (b.box[ob + 3] - b.box[ob]) * (b.box[ob + 4] - b.box[ob + 1]) * (b.box[ob + 5] - b.box[ob + 2]);
    if (lb || (!la && va >= vb)) { STACK[sp++] = a.left[na]; STACK[sp++] = nb; STACK[sp++] = a.right[na]; STACK[sp++] = nb; }
    else { STACK[sp++] = na; STACK[sp++] = b.left[nb]; STACK[sp++] = na; STACK[sp++] = b.right[nb]; }
  }
  return res;
}

// ---------------------------------------------------------------- inside test and distance
const RAYS = [[0.5773, 0.4142, 0.7071], [-0.3183, 0.8660, 0.3010], [0.7071, -0.6180, 0.2588]].map((d) => { const L = Math.hypot(...d); return d.map((x) => x / L); });
let RSTACK = new Int32Array(4096);
function rayParity(p, ox, oy, oz, d) {
  const { left, right, start, count, order, box } = p.bvh, W = p.wpos, I = p.idx;
  const ix = 1 / d[0], iy = 1 / d[1], iz = 1 / d[2]; let hits = 0, sp = 0; RSTACK[sp++] = 0;
  while (sp > 0) {
    const id = RSTACK[--sp], o = 6 * id;
    let t1 = (box[o] - ox) * ix, t2 = (box[o + 3] - ox) * ix, tmin = Math.min(t1, t2), tmax = Math.max(t1, t2);
    t1 = (box[o + 1] - oy) * iy; t2 = (box[o + 4] - oy) * iy; tmin = Math.max(tmin, Math.min(t1, t2)); tmax = Math.min(tmax, Math.max(t1, t2));
    t1 = (box[o + 2] - oz) * iz; t2 = (box[o + 5] - oz) * iz; tmin = Math.max(tmin, Math.min(t1, t2)); tmax = Math.min(tmax, Math.max(t1, t2));
    if (tmax < Math.max(tmin, 0)) continue;
    if (left[id] >= 0) { if (sp + 2 > RSTACK.length) { const s = new Int32Array(RSTACK.length * 2); s.set(RSTACK); RSTACK = s; } RSTACK[sp++] = left[id]; RSTACK[sp++] = right[id]; continue; }
    for (let k = start[id], e = k + count[id]; k < e; k++) {
      const t = 3 * order[k], a = 3 * I[t], b = 3 * I[t + 1], c = 3 * I[t + 2];
      const e1x = W[b] - W[a], e1y = W[b + 1] - W[a + 1], e1z = W[b + 2] - W[a + 2], e2x = W[c] - W[a], e2y = W[c + 1] - W[a + 1], e2z = W[c + 2] - W[a + 2];
      const hx = d[1] * e2z - d[2] * e2y, hy = d[2] * e2x - d[0] * e2z, hz = d[0] * e2y - d[1] * e2x, det = e1x * hx + e1y * hy + e1z * hz;
      if (Math.abs(det) < 1e-18) continue; const f = 1 / det, sx = ox - W[a], sy = oy - W[a + 1], sz = oz - W[a + 2], u = f * (sx * hx + sy * hy + sz * hz);
      if (u < 0 || u > 1) continue; const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, v = f * (d[0] * qx + d[1] * qy + d[2] * qz);
      if (v < 0 || u + v > 1) continue; if (f * (e2x * qx + e2y * qy + e2z * qz) > 1e-12) hits++;
    }
  }
  return hits & 1;
}
function inside(p, x, y, z) { const a = rayParity(p, x, y, z, RAYS[0]), b = rayParity(p, x, y, z, RAYS[1]); if (a === b) return a === 1; return rayParity(p, x, y, z, RAYS[2]) === 1; }
function ptTri2(px, py, pz, ax, ay, az, bx, by, bz, cx, cy, cz) { // Ericson, squared distance
  const abx = bx - ax, aby = by - ay, abz = bz - az, acx = cx - ax, acy = cy - ay, acz = cz - az, apx = px - ax, apy = py - ay, apz = pz - az;
  const d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz; let qx, qy, qz;
  if (d1 <= 0 && d2 <= 0) { qx = ax; qy = ay; qz = az; }
  else { const bpx = px - bx, bpy = py - by, bpz = pz - bz, d3 = abx * bpx + aby * bpy + abz * bpz, d4 = acx * bpx + acy * bpy + acz * bpz;
    if (d3 >= 0 && d4 <= d3) { qx = bx; qy = by; qz = bz; }
    else { const vc = d1 * d4 - d3 * d2;
      if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3); qx = ax + v * abx; qy = ay + v * aby; qz = az + v * abz; }
      else { const cpx = px - cx, cpy = py - cy, cpz = pz - cz, d5 = abx * cpx + aby * cpy + abz * cpz, d6 = acx * cpx + acy * cpy + acz * cpz;
        if (d6 >= 0 && d5 <= d6) { qx = cx; qy = cy; qz = cz; }
        else { const vb = d5 * d2 - d1 * d6;
          if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); qx = ax + w * acx; qy = ay + w * acy; qz = az + w * acz; }
          else { const va = d3 * d6 - d5 * d4;
            if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / ((d4 - d3) + (d5 - d6)); qx = bx + w * (cx - bx); qy = by + w * (cy - by); qz = bz + w * (cz - bz); }
            else { const den = 1 / (va + vb + vc), v = vb * den, w = vc * den; qx = ax + abx * v + acx * w; qy = ay + aby * v + acy * w; qz = az + abz * v + acz * w; } } } } } }
  return (px - qx) ** 2 + (py - qy) ** 2 + (pz - qz) ** 2;
}
function nearest(p, x, y, z) {
  const { left, right, start, count, order, box } = p.bvh, W = p.wpos, I = p.idx; let best = Infinity, sp = 0; RSTACK[sp++] = 0;
  while (sp > 0) {
    const id = RSTACK[--sp], o = 6 * id;
    const dx = Math.max(box[o] - x, 0, x - box[o + 3]), dy = Math.max(box[o + 1] - y, 0, y - box[o + 4]), dz = Math.max(box[o + 2] - z, 0, z - box[o + 5]);
    if (dx * dx + dy * dy + dz * dz >= best) continue;
    if (left[id] >= 0) { if (sp + 2 > RSTACK.length) { const s = new Int32Array(RSTACK.length * 2); s.set(RSTACK); RSTACK = s; } RSTACK[sp++] = left[id]; RSTACK[sp++] = right[id]; continue; }
    for (let k = start[id], e = k + count[id]; k < e; k++) { const t = 3 * order[k], a = 3 * I[t], b = 3 * I[t + 1], c = 3 * I[t + 2];
      const d2 = ptTri2(x, y, z, W[a], W[a + 1], W[a + 2], W[b], W[b + 1], W[b + 2], W[c], W[c + 1], W[c + 2]); if (d2 < best) best = d2; }
  }
  return Math.sqrt(best);
}
function depthOneWay(A, B) { // max distance-to-surface of A's sample points that lie inside B
  const bx = B.bvh.box, W = A.wpos, I = A.idx; let best = 0, insideCount = 0;
  const test = (x, y, z) => { if (x < bx[0] || y < bx[1] || z < bx[2] || x > bx[3] || y > bx[4] || z > bx[5]) return;
    if (!inside(B, x, y, z)) return; insideCount++; const d = nearest(B, x, y, z); if (d > best) best = d; };
  for (let v = 0; v < W.length; v += 3) test(W[v], W[v + 1], W[v + 2]);
  for (let t = 0; t < A.nT; t++) { const a = 3 * I[3 * t], b = 3 * I[3 * t + 1], c = 3 * I[3 * t + 2]; test((W[a] + W[b] + W[c]) / 3, (W[a + 1] + W[b + 1] + W[c + 1]) / 3, (W[a + 2] + W[b + 2] + W[c + 2]) / 3); }
  return { best, insideCount };
}
function depth(A, B) { const x = depthOneWay(A, B), y = depthOneWay(B, A); return { mm: Math.max(x.best, y.best) / UNITS_PER_MM, insidePoints: x.insideCount + y.insideCount, reliable: A.closed && B.closed }; }

// ---------------------------------------------------------------- pair list
const PAIRS = [];
for (const a of parts) for (const b of parts) {
  if (a.i >= b.i || a.group === b.group) continue;
  if (!a.moving && !b.moving) continue;
  const rotA = GROUP_AXIS[a.group], rotB = GROUP_AXIS[b.group];
  // coaxial tolerance is eligible only for a rotating part against a fixed part (about the rotating axis)
  const coaxAxis = rotA !== undefined && !b.moving ? rotA : rotB !== undefined && !a.moving ? rotB : -1;
  PAIRS.push({ k: PAIRS.length, a, b, key: `${a.name}~${b.name}`, groups: [a.group, b.group], coaxAxis });
}
const J1 = PAIRS.find((p) => (p.a.name === 'mat_steel_part_3' && p.b.name === 'mat_steel_part_6') || (p.a.name === 'mat_steel_part_6' && p.b.name === 'mat_steel_part_3'));

function evalPose(pose, pairList) {
  applyPose(pose); // every moving group is always placed from the full pose (controls set unused groups to 0)
  const hits = [];
  for (const pr of pairList) {
    const r = collide(pr.a, pr.b, pr); if (r.triPairs === 0) continue;
    const d = depth(pr.a, pr.b);
    hits.push({ pair: pr, triPairs: r.triPairs, coplanarPairs: r.coplanarPairs, nonCoaxPairs: r.nonCoaxPairs, curveMm: r.lengthUnits / UNITS_PER_MM, depthMm: d.mm, insidePoints: d.insidePoints, depthReliable: d.reliable });
  }
  return hits;
}
const hitOut = (h) => ({ pair: h.pair.key, triPairs: h.triPairs, coplanarPairs: h.coplanarPairs, nonCoaxPairs: h.nonCoaxPairs, curveMm: r4(h.curveMm), depthMm: r4(h.depthMm), insidePoints: h.insidePoints, depthReliable: h.depthReliable });

// ---------------------------------------------------------------- self-test of triTri (edge-vs-triangle cross-check)
function selfTest() {
  let s = 12345; const rnd = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
  const segTri = (p, q, T) => { const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], e1 = [T[3] - T[0], T[4] - T[1], T[5] - T[2]], e2 = [T[6] - T[0], T[7] - T[1], T[8] - T[2]];
    const h = [d[1] * e2[2] - d[2] * e2[1], d[2] * e2[0] - d[0] * e2[2], d[0] * e2[1] - d[1] * e2[0]], det = dot3(e1, h); if (Math.abs(det) < 1e-15) return false;
    const f = 1 / det, sv = [p[0] - T[0], p[1] - T[1], p[2] - T[2]], u = f * dot3(sv, h); if (u < 0 || u > 1) return false;
    const qv = [sv[1] * e1[2] - sv[2] * e1[1], sv[2] * e1[0] - sv[0] * e1[2], sv[0] * e1[1] - sv[1] * e1[0]], v = f * dot3(d, qv); if (v < 0 || u + v > 1) return false;
    const t = f * dot3(e2, qv); return t >= 0 && t <= 1; };
  const edgesCross = (X, Y) => { for (let i = 0; i < 3; i++) { const j = (i + 1) % 3; if (segTri([X[3 * i], X[3 * i + 1], X[3 * i + 2]], [X[3 * j], X[3 * j + 1], X[3 * j + 2]], Y)) return true; } return false; };
  let n = 0, agree = 0, hitsN = 0; const mism = [];
  for (let k = 0; k < 200000; k++) { const A = new Float64Array(9), B = new Float64Array(9); for (let i = 0; i < 9; i++) { A[i] = rnd(); B[i] = rnd() * 0.8 + 0.1; }
    const a = triTri(A, B) >= 0, b = edgesCross(A, B) || edgesCross(B, A); n++; if (a === b) agree++; else if (mism.length < 5) mism.push(k); if (a) hitsN++; }
  // coplanar touching and separated
  const C1 = new Float64Array([0, 0, 0, 1, 0, 0, 0, 1, 0]), C2 = new Float64Array([0.2, 0.2, 0, 1.2, 0.2, 0, 0.2, 1.2, 0]), C3 = new Float64Array([2, 2, 0, 3, 2, 0, 2, 3, 0]);
  // known segment length: unit square-ish crossing; A in z=0 plane, B vertical plane x=0.25 spanning
  const S1 = new Float64Array([0, 0, 0, 1, 0, 0, 0, 1, 0]), S2 = new Float64Array([0.25, -1, -1, 0.25, 2, -1, 0.25, -1, 2]);
  return { randomPairs: n, agreeWithEdgeCrossing: agree, mismatches: n - agree, firstMismatchIdx: mism, intersecting: hitsN,
    coplanarOverlap: triTri(C1, C2) >= 0, coplanarSeparate: triTri(C1, C3) >= 0, knownSegmentLength: r6(triTri(S1, S2)), expectedSegmentLength: 0.75 };
}

// ---------------------------------------------------------------- run
const t0 = Date.now(); const self = selfTest(); const tSelf = (Date.now() - t0) / 1000;
console.log('self-test', JSON.stringify(self));

// neutral baseline
let t1 = Date.now();
const neutralHits = evalPose(NEUTRAL, PAIRS);
const baseline = new Map(neutralHits.map((h) => [h.pair.key, h]));
const tNeutral = (Date.now() - t1) / 1000;
console.log('neutral baseline', neutralHits.map((h) => `${h.pair.key} tri=${h.triPairs} depth=${h.depthMm.toFixed(4)}mm`).join(' | '));
const sanity = { has3_6: baseline.has(J1.key), has11_20: baseline.has('mat_steel_part_11~mat_steel_part_20') };
// Diagnostic: why intersecting triangle pairs of coaxial-eligible baseline pairs are not coaxial-facet pairs.
function triInfo(p, t, axisIndex) {
  const { p: o, d } = AXES[axisIndex], P = p.pos, I = p.idx, v = [0, 1, 2].map((j) => [P[3 * I[3 * t + j]], P[3 * I[3 * t + j] + 1], P[3 * I[3 * t + j] + 2]]);
  const e1 = v[1].map((x, c) => x - v[0][c]), e2 = v[2].map((x, c) => x - v[0][c]), n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], nl = Math.hypot(...n);
  const radii = v.map((q) => { const w = q.map((x, c) => x - o[c]), a = dot3(w, d); return Math.hypot(w[0] - a * d[0], w[1] - a * d[1], w[2] - a * d[2]); });
  return { nDotAxis: nl > 0 ? Math.abs(dot3(n, d)) / nl : null, radiusSpreadMm: (Math.max(...radii) - Math.min(...radii)) / UNITS_PER_MM, meanRadiusMm: (radii[0] + radii[1] + radii[2]) / 3 / UNITS_PER_MM };
}
const coaxDiagnostics = [];
for (const h of neutralHits) {
  const pr = h.pair; if (pr.coaxAxis < 0) continue;
  pr.diag = []; collide(pr.a, pr.b, pr); const ids = pr.diag; pr.diag = null;
  const cA = coaxTable(pr.a, pr.coaxAxis), cB = coaxTable(pr.b, pr.coaxAxis);
  let aNot = 0, bNot = 0, mismatch = 0; const aInfo = [], bInfo = [];
  for (let k = 0; k < ids.length; k += 2) { const ta = ids[k], tb = ids[k + 1];
    if (!(cA[ta] > 0)) { aNot++; if (aInfo.length < 400) aInfo.push(triInfo(pr.a, ta, pr.coaxAxis)); }
    if (!(cB[tb] > 0)) { bNot++; if (bInfo.length < 400) bInfo.push(triInfo(pr.b, tb, pr.coaxAxis)); }
    if (cA[ta] > 0 && cB[tb] > 0) mismatch++; }
  const summ = (arr) => arr.length ? { n: arr.length, nDotAxisMax: r4(Math.max(...arr.map((x) => x.nDotAxis))), nDotAxisMin: r4(Math.min(...arr.map((x) => x.nDotAxis))), radiusSpreadMmMax: r4(Math.max(...arr.map((x) => x.radiusSpreadMm))), meanRadiusMmRange: [r4(Math.min(...arr.map((x) => x.meanRadiusMm))), r4(Math.max(...arr.map((x) => x.meanRadiusMm)))] } : null;
  coaxDiagnostics.push({ pair: pr.key, intersectingTrianglePairs: h.triPairs, nonCoaxPairs: ids.length / 2, firstPartTriangleNotCoaxialFacet: aNot, secondPartTriangleNotCoaxialFacet: bNot, bothFacetsButRadiusMismatch: mismatch, firstPartFailing: summ(aInfo), secondPartFailing: summ(bInfo) });
}
console.log('coax diagnostics', JSON.stringify(coaxDiagnostics));
if (!sanity.has3_6 || !sanity.has11_20) console.log('WARNING: expected baseline pairs missing', sanity);

const COAX_DEPTH_MM = 0.05;
function classify(h) {
  const base = baseline.get(h.pair.key);
  const coaxOnly = h.pair.coaxAxis >= 0 && h.nonCoaxPairs === 0;
  if (base) return { kind: 'baseline', coaxOnly, deeperMm: h.depthMm - base.depthMm };
  const tolerated = coaxOnly && h.depthReliable && h.depthMm <= COAX_DEPTH_MM;
  return { kind: tolerated ? 'newTolerated' : 'newContact', coaxOnly };
}

function sweep(label, poseFn, degList, pairList = PAIRS, keepAll = false) {
  const t = Date.now(), poses = [], stats = new Map(), j1 = [];
  let newContactPoses = 0;
  for (const deg of degList) {
    const pose = poseFn(deg);
    const hits = evalPose(pose, pairList);
    const rec = { deg, newContacts: [], tolerated: [], coaxBaselineOver: [] };
    let j1h = null;
    for (const h of hits) {
      const c = classify(h), key = h.pair.key;
      let s = stats.get(key); if (!s) stats.set(key, (s = { pair: key, kind: c.kind === 'baseline' ? 'baseline' : 'new', poses: 0, maxDepthMm: 0, atDeg: null, minDepthMm: Infinity, maxTriPairs: 0, minTriPairs: Infinity, maxCurveMm: 0, minCurveMm: Infinity, firstDeg: deg, lastDeg: deg, tolerantPoses: 0, nonCoaxPoses: 0 }));
      s.minDepthMm = Math.min(s.minDepthMm, h.depthMm); s.minTriPairs = Math.min(s.minTriPairs, h.triPairs); s.minCurveMm = Math.min(s.minCurveMm, h.curveMm);
      s.poses++; s.lastDeg = deg; if (h.depthMm > s.maxDepthMm) { s.maxDepthMm = h.depthMm; s.atDeg = deg; }
      s.maxTriPairs = Math.max(s.maxTriPairs, h.triPairs); s.maxCurveMm = Math.max(s.maxCurveMm, h.curveMm); if (h.nonCoaxPairs) s.nonCoaxPoses++;
      if (c.kind === 'newContact') rec.newContacts.push(hitOut(h));
      else if (c.kind === 'newTolerated') { rec.tolerated.push(hitOut(h)); s.tolerantPoses++; }
      else if (h.pair.coaxAxis >= 0 && h.depthMm > COAX_DEPTH_MM && h.depthMm > baseline.get(key).depthMm) rec.coaxBaselineOver.push(hitOut(h));
      if (h.pair === J1) j1h = h;
    }
    j1.push({ deg, depthMm: j1h ? j1h.depthMm : 0, curveMm: j1h ? j1h.curveMm : 0, triPairs: j1h ? j1h.triPairs : 0 });
    if (rec.newContacts.length) newContactPoses++;
    if (keepAll || rec.newContacts.length || rec.tolerated.length || rec.coaxBaselineOver.length) poses.push({ ...rec, pose: { rotDeg: pose.rot.map((x) => r4(degOf(x))), rackUnits: r6(pose.rack), rackIn: r4(pose.rack / UNITS_PER_IN) } });
  }
  const seconds = (Date.now() - t) / 1000;
  console.log(`${label}: ${degList.length} poses, ${newContactPoses} with new contacts, ${seconds.toFixed(1)} s`);
  return { label, poseCount: degList.length, newContactPoses, poses, stats: [...stats.values()].map((s) => ({ ...s, maxDepthMm: r4(s.maxDepthMm), minDepthMm: r4(s.minDepthMm), maxCurveMm: r4(s.maxCurveMm), minCurveMm: r4(s.minCurveMm) })), j1, seconds };
}

// R1 sweep: w = (k - 900) / 20 degrees, k = 0..1800 (integer-generated so shared poses with R0 are bit-identical)
const R1_DEGS = []; for (let k = 0; k <= 1800; k += QUICK ? 20 : 1) R1_DEGS.push((k - 900) / 20);
ROOT_FLAG = 'rootOverlapR1';
const r1 = sweep('R1 tour rig', (deg) => poseR1(rad(deg)), R1_DEGS);
ROOT_FLAG = null;

// R0 joint-1 only at 0.25 deg over +-90: w = j / 4, j = -360..360
const R0_DEGS = []; for (let j = -360; j <= 360; j += QUICK ? 4 : 1) R0_DEGS.push(j / 4);
const r0j1 = sweep('R0 joint-1 (0.25 deg)', (deg) => poseR0(rad(deg)), R0_DEGS, [J1]);
// R0 full-pair sweep at 1 deg for context (not gating)
const R0_FULL = []; for (let j = -90; j <= 90; j += QUICK ? 10 : 1) R0_FULL.push(j);
const r0full = sweep('R0 all pairs (1 deg, context)', (deg) => poseR0(rad(deg)), R0_FULL);

const maxOf = (arr, f) => arr.reduce((b, x) => (f(x) > f(b) ? x : b), arr[0]);
const r1j1Max = maxOf(r1.j1, (x) => x.depthMm), r0j1Max = maxOf(r0j1.j1, (x) => x.depthMm);
const r1j1CurveMax = maxOf(r1.j1, (x) => x.curveMm), r0j1CurveMax = maxOf(r0j1.j1, (x) => x.curveMm);
const r1j1TriMax = maxOf(r1.j1, (x) => x.triPairs), r0j1TriMax = maxOf(r0j1.j1, (x) => x.triPairs);
// Primary joint-1 measure (fixed before any run): penetration depth. Curve length and triangle pairs: reported verdicts.
const j1Pass = r1j1Max.depthMm <= r0j1Max.depthMm;
// Diagnostic, always run: R0 joint 1 on the same 0.05 deg grid as R1 over +-90 deg.
const R0_FINE = []; for (let k = -1800; k <= 1800; k += QUICK ? 20 : 1) R0_FINE.push(k / 20);
const r0j1Fine = sweep('R0 joint-1 (0.05 deg, diagnostic)', (deg) => poseR0(rad(deg)), R0_FINE, [J1]);
// Upper and middle angles are the same function of w in R0 and R1, so joint 1 must match exactly at shared poses.
const sharedCheck = (other) => { const m0 = new Map(other.j1.map((x) => [x.deg, x])); let n = 0, diff = 0; const ex = [];
  for (const x of r1.j1) { const y = m0.get(x.deg); if (!y) continue; n++; if (x.depthMm !== y.depthMm || x.curveMm !== y.curveMm || x.triPairs !== y.triPairs) { diff++; if (ex.length < 5) ex.push(x.deg); } }
  return { sharedPoses: n, differing: diff, examples: ex }; };
const shared025 = sharedCheck(r0j1), shared005 = sharedCheck(r0j1Fine);
if (shared025.differing || shared005.differing) console.log('WARNING: joint-1 differs between R1 and R0 at shared poses', shared025, shared005);
const r0FineMax = (f) => maxOf(r0j1Fine.j1, f);
const verdict = (f) => ({ r1Max: r4(f(maxOf(r1.j1, f))), r1AtDeg: maxOf(r1.j1, f).deg, r0Max025: r4(f(maxOf(r0j1.j1, f))), r0AtDeg025: maxOf(r0j1.j1, f).deg, passVs025: f(maxOf(r1.j1, f)) <= f(maxOf(r0j1.j1, f)),
  r0Max005: r4(f(r0FineMax(f))), r0AtDeg005: r0FineMax(f).deg, passVs005: f(maxOf(r1.j1, f)) <= f(r0FineMax(f)) });
const j1Verdicts = { depthMm_primary: verdict((x) => x.depthMm), curveMm: verdict((x) => x.curveMm), triPairs: verdict((x) => x.triPairs) };

// Positive control 1: rack only, x from 0 to -1.30 in in 0.005 in steps
const RACK_IN = []; for (let j = 0; j <= 260; j++) RACK_IN.push(-j / 200);
const rackPairs = PAIRS.filter((p) => p.a.group === RACK_GROUP || p.b.group === RACK_GROUP);
const ctl1 = sweep('control: rack only', (xin) => ({ rot: [0, 0, 0], rack: xin * UNITS_PER_IN }), RACK_IN, rackPairs);
const ctl1First = ctl1.poses.find((p) => p.newContacts.length);
const ctl1Depth = ctl1.poses.filter((p) => p.newContacts.length).map((p) => ({ rackIn: p.deg, depthMm: Math.max(...p.newContacts.map((c) => c.depthMm)), pairs: p.newContacts.map((c) => c.pair) }));
// Positive control 2: middle group only, rotated 0..180 deg in 0.5 deg steps
const MID_DEG = []; for (let j = 0; j <= 360; j++) MID_DEG.push(j / 2);
const midPairs = PAIRS.filter((p) => p.a.group === 'middle_shaft_and_yokes' || p.b.group === 'middle_shaft_and_yokes');
const ctl2 = sweep('control: middle group only', (deg) => ({ rot: [0, rad(deg), 0], rack: 0 }), MID_DEG, midPairs);
const ctl2First = ctl2.poses.find((p) => p.newContacts.length);

// Range that passes: largest whole-degree W with every |w| <= W pose free of new contacts and joint-1 within R0 max
const badDegs = r1.poses.filter((p) => p.newContacts.length).map((p) => Math.abs(p.deg));
const firstBad = badDegs.length ? Math.min(...badDegs) : Infinity;
let passW = null;
for (let W = 45; W >= 0; W--) {
  const j1ok = r1.j1.filter((x) => Math.abs(x.deg) <= W).every((x) => x.depthMm <= r0j1Max.depthMm);
  if (firstBad > W && j1ok) { passW = W; break; }
}
const newContactTotal = r1.poses.reduce((s, p) => s + p.newContacts.length, 0);
const pass = QUICK ? null : newContactTotal === 0 && j1Pass;

// Baseline growth summary (reported, not part of the pass condition)
const baselineGrowth = [...baseline.values()].map((b) => {
  const s = r1.stats.find((x) => x.pair === b.pair.key);
  return { pair: b.pair.key, coaxEligible: b.pair.coaxAxis >= 0, neutral: hitOut(b), r1MaxDepthMm: s ? s.maxDepthMm : 0, r1MaxAtDeg: s ? s.atDeg : null, deeperByMm: r4((s ? s.maxDepthMm : 0) - b.depthMm), r1MinDepthMm: s ? s.minDepthMm : null, r1TriPairsRange: s ? [s.minTriPairs, s.maxTriPairs] : null, r1CurveMmRange: s ? [s.minCurveMm, s.maxCurveMm] : null, r1MaxTriPairs: s ? s.maxTriPairs : 0, r1MaxCurveMm: s ? s.maxCurveMm : 0, posesInContact: s ? s.poses : 0, posesWithNonCoaxialTrianglePairs: s ? s.nonCoaxPoses : 0 };
});
const toleranceApplications = r1.stats.filter((s) => s.tolerantPoses > 0).map((s) => ({ pair: s.pair, poses: s.tolerantPoses, maxDepthMm: s.maxDepthMm, atDeg: s.atDeg }));
const coaxBaselineOver = r1.poses.filter((p) => p.coaxBaselineOver.length).map((p) => ({ deg: p.deg, pairs: p.coaxBaselineOver }));

const out = {
  tool: 'tools/model-tour/clearance.cjs', generatedBy: 'node ' + process.version, source: { manifest: MANIFEST, geometry: m.buffers.geometry.url, nodes: parts.length, triangles: totalTris },
  method: {
    summary: 'Exact triangle-triangle intersection (plane-distance / common-line interval method, coplanar 2-D test, touching counts) between all cross-group part pairs with at least one moving part, BVH per part refit per pose, root-box culling only.',
    depth: 'Penetration depth = max over both directions of the distance to the other mesh surface of every vertex and triangle centroid lying inside the other closed mesh (ray parity, 2 of 3 fixed rays). Sample-based lower bound of the deepest point; covers whole parts, not only crossing triangles. Marked unreliable if either mesh has open edges.',
    newContact: 'A part pair that intersects at a pose and does not intersect at the neutral pose (w = 0, all groups at their source pose).',
    coaxialTolerance: `Depth <= ${COAX_DEPTH_MM} mm ignored only for a rotating part vs a fixed part when every intersecting triangle pair is a pair of coaxial cylinder facets about the rotating part's axis (normal perpendicular to axis |n.a| <= 0.02 and radial |n.u| >= 0.98, vertex radii within 0.1 mm, radii of the two facets equal within 0.1 mm). Pose-independent triangle property.`,
    baselineGrowth: 'Reported per baseline pair (max depth over the sweep vs neutral depth); not part of the pass condition except joint 1.',
    passCondition: 'Zero new contacts over the R1 sweep (after the stated coaxial tolerance) AND joint-1 (steel_3 ~ steel_6) max depth over R1 <= its max over the R0 sweep (w in [-90, 90] deg, 0.25 deg steps).',
    passRangeReading: 'passRangeDeg = the largest whole-degree W such that every R1 pose with |w| <= W has no new contact and joint-1 depth <= the R0 maximum.',
    jointOverlapMeasure: 'Primary: penetration depth (mm). Also reported: intersection-curve length (mm) and intersecting triangle-pair count.',
    poseGrid: 'R1: w = (k - 900)/20 deg, k = 0..1800. R0 joint 1: w = j/4 deg, j = -360..360. Generated from integers so shared poses are bit-identical.',
    epsilon: { touchingUnits: EPS_D, touchingMm: EPS_D / UNITS_PER_MM },
    bvhLeafTriangles: LEAF,
  },
  constants: { unitsPerMm: UNITS_PER_MM, unitsPerIn: UNITS_PER_IN, rackUnitsPerRadianR1: RACK_PER_RAD, rackUnitsPerRadianR1Formula: '4*25.4*0.006125/(2*pi)', rackInPerRevR1: 4, cardanPhaseDeg: 49.6, b0: B0, b1: B1, r0LowerLimitRad: LOWER_LIMIT_R0, r0LowerLimitDeg: degOf(LOWER_LIMIT_R0), r0RackAmplitudeUnits: RACK_AMP_R0, axes: AXES, rigR1: 'upper = w; middle = wrap(cardan(w+phi,b0) - cardan(phi,b0)); lower = w; rack x += 0.099042*w', rigR0: 'upper = w; middle as R1; lower = cardan(middle,b1); rack x += 0.1*lower/lowerLimit' },
  meshes: parts.map((p) => ({ name: p.name, group: p.group, ...p.mesh })),
  openMeshes: parts.filter((p) => !p.closed).map((p) => p.name),
  selfTest: self,
  pairs: { tested: PAIRS.length, movingVsFixed: PAIRS.filter((p) => !p.a.moving || !p.b.moving).length, movingVsMoving: PAIRS.filter((p) => p.a.moving && p.b.moving).length, coaxEligible: PAIRS.filter((p) => p.coaxAxis >= 0).length,
    rootBoxOverlapAtSomeR1Pose: PAIRS.filter((p) => p.rootOverlapR1).length, triangleContactAtSomeR1Pose: r1.stats.length },
  quick: QUICK,
  neutralBaseline: { sanity, pairs: neutralHits.map(hitOut) },
  r1: { poseCount: r1.poseCount, rangeDeg: [-45, 45], stepDeg: 0.05, newContactTotal, newContactPoses: r1.newContactPoses, firstNewContactAbsDeg: Number.isFinite(firstBad) ? firstBad : null, posesWithFindings: r1.poses, pairStats: r1.stats, seconds: r1.seconds },
  baselineGrowth, toleranceApplications, coaxialBaselineOverTolerance: coaxBaselineOver, coaxDiagnosticsAtNeutral: coaxDiagnostics,
  joint1: { pair: J1.key, measure: 'penetration depth mm (primary); curve length and triangle pairs reported',
    neutral: baseline.has(J1.key) ? hitOut(baseline.get(J1.key)) : null,
    r1Max: { depthMm: r4(r1j1Max.depthMm), atDeg: r1j1Max.deg }, r0Max: { depthMm: r4(r0j1Max.depthMm), atDeg: r0j1Max.deg },
    r1MaxCurve: { curveMm: r4(r1j1CurveMax.curveMm), atDeg: r1j1CurveMax.deg }, r0MaxCurve: { curveMm: r4(r0j1CurveMax.curveMm), atDeg: r0j1CurveMax.deg },
    r1MaxTriPairs: { triPairs: r1j1TriMax.triPairs, atDeg: r1j1TriMax.deg }, r0MaxTriPairs: { triPairs: r0j1TriMax.triPairs, atDeg: r0j1TriMax.deg },
    pass: j1Pass, passBasis: 'depth (primary measure chosen in the script before any run); the literal spec comparison is R1 (0.05 deg) vs R0 (0.25 deg)',
    verdictsPerMeasure: j1Verdicts, sharedPoseIdentity: { vsR0_025: shared025, vsR0_005: shared005 },
    note: 'Upper and middle shaft angles are the same function of w in R0 and R1, so joint-1 overlap is identical at the same w; any R1 > R0(0.25 deg) excess on a measure comes only from the finer R1 grid catching a peak between 0.25 deg samples (see passVs005).',
    r1Series: { deg0: -45, stepDeg: 0.05, depthMm: r1.j1.map((x) => r4(x.depthMm)), curveMm: r1.j1.map((x) => r3(x.curveMm)) },
    r0Series: { deg0: -90, stepDeg: 0.25, depthMm: r0j1.j1.map((x) => r4(x.depthMm)), curveMm: r0j1.j1.map((x) => r3(x.curveMm)) } },
  r0Context: { poseCount: r0full.poseCount, stepDeg: 1, newContactPoses: r0full.newContactPoses, posesWithFindings: r0full.poses, pairStats: r0full.stats },
  positiveControls: {
    rackOnly: { description: 'all rotations 0, rack x from 0 to -1.30 in, 0.005 in steps (261 poses), rack pairs only', expectation: 'new contact near -1.157 in (between -1.093 and -1.157 in on the earlier 0.064 in grid), steel_25 ~ steel_22',
      firstNewContactIn: ctl1First ? ctl1First.deg : null, firstPairs: ctl1First ? ctl1First.newContacts : null, depthVsTravel: ctl1Depth, detected: !!ctl1First, seconds: ctl1.seconds },
    middleOnly: { description: 'only the middle shaft group rotated, 0..180 deg in 0.5 deg steps, middle-group pairs only', firstNewContactDeg: ctl2First ? ctl2First.deg : null, firstPairs: ctl2First ? ctl2First.newContacts : null, posesWithNewContact: ctl2.newContactPoses, detected: !!ctl2First,
      pairStats: ctl2.stats.filter((s) => s.kind === 'new'), seconds: ctl2.seconds } },
  pass, passRangeDeg: passW,
  runtime: { selfTestSeconds: tSelf, neutralSeconds: tNeutral, r1Seconds: r1.seconds, r0Joint1Seconds: r0j1.seconds, r0Joint1FineSeconds: r0j1Fine.seconds, r0ContextSeconds: r0full.seconds, controlsSeconds: ctl1.seconds + ctl2.seconds, totalSeconds: (Date.now() - T_START) / 1000 },
};
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'clearance.json'), JSON.stringify(out, null, 1));
console.log('baseline growth', JSON.stringify(baselineGrowth.map((b) => [b.pair, b.neutral.depthMm, b.r1MaxDepthMm, b.r1MaxAtDeg, b.neutral.curveMm, b.r1MaxCurveMm])));
console.log('joint1 verdicts', JSON.stringify(j1Verdicts), JSON.stringify([shared025, shared005]));
console.log('joint1 curve', JSON.stringify([out.joint1.r1MaxCurve, out.joint1.r0MaxCurve, out.joint1.r1MaxTriPairs, out.joint1.r0MaxTriPairs]));
console.log('rack control depth', JSON.stringify(ctl1Depth.slice(0, 12)));
console.log('middle control first', JSON.stringify(out.positiveControls.middleOnly.firstPairs));
console.log(JSON.stringify({ pass, passRangeDeg: passW, newContactTotal, firstBadAbsDeg: out.r1.firstNewContactAbsDeg, joint1: { r1: out.joint1.r1Max, r0: out.joint1.r0Max, pass: j1Pass }, toleranceApplications, coaxBaselineOver: coaxBaselineOver.length, ctl1: out.positiveControls.rackOnly.firstNewContactIn, ctl2: out.positiveControls.middleOnly.firstNewContactDeg, openMeshes: out.openMeshes, seconds: out.runtime.totalSeconds }, null, 1));
