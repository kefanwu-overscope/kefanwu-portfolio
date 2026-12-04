// Triangle-level clearance gate for a model tour whose pose is the model's own published source motion
// (2026-12-05; vineRobot's growth), read-only on the model data. The steering rig has its own gate
// (clearance.cjs); this one checks a sampled motion as the site plays it.
//
//   node tools/model-tour/clearance-motion.cjs [--project vineRobot] [--out <dir>] [--steps N]
//   node tools/model-tour/clearance-motion.cjs --rig [--out <dir>] [--fps 30]
//
// --rig (2026-12-05, vineRobot tour v2): the tour's own rig instead of the published motion. Every part
// as the tour poses it (project-model-tour-vineRobot-20261205.js: the exploded view, the reinforcement
// taken off and put back, the converter swaps; the bodies and rods it generates at each growth), sampled
// over the whole timeline (--fps per second of tour time, plus every key time; poses that repeat an earlier
// one are skipped). Each pair of shown parts is tested exactly (BVH + triangle-triangle, as below), the
// parts placed by their rigid offsets. Pass: no pair touches that did not touch at frame 0 (the cover;
// the assembled CAD has seated contacts), except the listed attachments (a body leaving its own collar or
// coupler; the rods bonded on the stick-reinforced body); positive controls: the reinforcement shifted
// 0.06 units toward the pail, and the grown stick-reinforced body pushed 0.6 units back into the outlet,
// must touch something.
//
// Method (also written into the result's method field):
//  * Geometry and motion decoded with the site's own runtime (studio-motion-runtime.js readBufferView,
//    sampleSpan, sampleLinear): the same vertices the page draws at a given progress. Node transforms
//    must be identity (checked); coordinates are source space (Blender Z-up).
//  * The moving parts are the nodes with deformation or transform tracks; every other node is fixed.
//    The tour seeks the motion's progress over [0, 1]: it is checked at every source sample and at N
//    evenly spaced progresses between neighbouring samples (default 3), so interpolated poses are covered.
//  * Every moving part against every fixed part: BVHs (median split, <= 4 triangles per leaf; the moving
//    part's rebuilt at each pose), every overlapping leaf pair's triangle pairs tested exactly with the
//    triangle-triangle test of clearance.cjs (touching within 1e-10 units counts as contact).
//  * Pass condition: no moving part touches any fixed part at any checked pose, except where it touches
//    at the motion's first pose (the cover) and the same pair is listed as an attachment in the project's
//    spec below (vineRobot: the vine is clamped in the converter's round tube); such pairs are reported
//    with their contact counts at every pose, and a contact with any other part fails the gate.
//  * Positive control: the moving part shifted sideways by a fixed offset at its fully moved pose must
//    touch something (the test can see a collision).
'use strict';
const fs = require('fs'), zlib = require('zlib'), path = require('path'), { pathToFileURL } = require('url');
const TREE = path.resolve(__dirname, '..', '..');
const arg = (name, fallback) => { const k = process.argv.indexOf(name); return k > 0 && process.argv[k + 1] ? process.argv[k + 1] : fallback; };
const PROJECT = arg('--project', 'vineRobot');
const STEPS = Math.max(0, Number(arg('--steps', '3')));
let OUT = path.resolve(arg('--out', path.join(TREE, '..', 'clearance-motion')));
// Per project: attachments that are allowed to touch (both names must be listed), and the control offset.
const SPECS = {
  vineRobot: { attachments: [['Functional vine — growing outer wall, rolling tip, inner retu', 'mat_aero_part_5']], control: [0, 0.06, 0] },
};
const spec = SPECS[PROJECT];
if (!spec) { console.error(`no clearance spec for ${PROJECT}`); process.exit(2); }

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

let STACK = new Int32Array(1 << 16);
function boxesOverlap(a, oa, b, ob) {
  return a[oa] <= b[ob + 3] + EPS_D && b[ob] <= a[oa + 3] + EPS_D && a[oa + 1] <= b[ob + 4] + EPS_D && b[ob + 1] <= a[oa + 4] + EPS_D && a[oa + 2] <= b[ob + 5] + EPS_D && b[ob + 2] <= a[oa + 5] + EPS_D;
}
const BA = new Float64Array(6), BB = new Float64Array(6);
function triBox(T, out) { for (let c = 0; c < 3; c++) { out[c] = Math.min(T[c], T[3 + c], T[6 + c]); out[3 + c] = Math.max(T[c], T[3 + c], T[6 + c]); } }
function collide(A, B) {
  const a = A.bvh, b = B.bvh; const res = { triPairs: 0, coplanarPairs: 0, lengthUnits: 0 };
  if (!boxesOverlap(a.box, 0, b.box, 0)) return res;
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

// ---------------------------------------------------------------- the tour's rig (--rig)
// Pair test with B placed at offset d relative to A (both in their own source coordinates).
function collideAt(A, B, d) {
  const a = A.bvh, b = B.bvh; let tri = 0;
  const shifted = (box, o) => { BB[0] = box[o] + d[0]; BB[1] = box[o + 1] + d[1]; BB[2] = box[o + 2] + d[2]; BB[3] = box[o + 3] + d[0]; BB[4] = box[o + 4] + d[1]; BB[5] = box[o + 5] + d[2]; return BB; };
  if (!boxesOverlap(a.box, 0, shifted(b.box, 0), 0)) return 0;
  let sp = 0; STACK[sp++] = 0; STACK[sp++] = 0;
  const TBS = new Float64Array(9), BT = new Float64Array(6);
  while (sp > 0) {
    const nb = STACK[--sp], na = STACK[--sp];
    if (!boxesOverlap(a.box, 6 * na, shifted(b.box, 6 * nb), 0)) continue;
    const la = a.left[na] < 0, lb = b.left[nb] < 0;
    if (la && lb) {
      for (let i = a.start[na], ie = i + a.count[na]; i < ie; i++) { loadTri(A, a.order[i], TA); triBox(TA, BA);
        for (let j = b.start[nb], je = j + b.count[nb]; j < je; j++) { loadTri(B, b.order[j], TBS);
          for (let k = 0; k < 9; k++) TBS[k] += d[k % 3];
          triBox(TBS, BT); if (!boxesOverlap(BA, 0, BT, 0)) continue;
          if (triTri(TA, TBS) >= 0) tri++;
        } }
      continue;
    }
    if (sp + 4 > STACK.length) { const st = new Int32Array(STACK.length * 2); st.set(STACK); STACK = st; }
    const oa = 6 * na, ob = 6 * nb;
    const va = (a.box[oa + 3] - a.box[oa]) * (a.box[oa + 4] - a.box[oa + 1]) * (a.box[oa + 5] - a.box[oa + 2]);
    const vb = (b.box[ob + 3] - b.box[ob]) * (b.box[ob + 4] - b.box[ob + 1]) * (b.box[ob + 5] - b.box[ob + 2]);
    if (lb || (!la && va >= vb)) { STACK[sp++] = a.left[na]; STACK[sp++] = nb; STACK[sp++] = a.right[na]; STACK[sp++] = nb; }
    else { STACK[sp++] = na; STACK[sp++] = b.left[nb]; STACK[sp++] = na; STACK[sp++] = b.right[nb]; }
  }
  return tri;
}
async function rigMode() {
  const T0 = Date.now();
  const FPS = Math.max(1, Number(arg('--fps', '30')));
  OUT = path.resolve(arg('--out', path.join(TREE, '..', 'clearance-rig')));
  const runtime = await import(pathToFileURL(path.join(TREE, 'studio-motion-runtime.js')).href);
  const engine = await import(pathToFileURL(path.join(TREE, 'project-model-tour-20261205.js')).href);
  const vine = await import(pathToFileURL(path.join(TREE, 'project-model-tour-vineRobot-20261205.js')).href);
  const { TOUR, VINE_RIG } = vine;
  const catalog = JSON.parse(fs.readFileSync(path.join(TREE, 'assets', 'studio-motion', 'index.json'), 'utf8'));
  const manifestPath = path.join(TREE, 'assets', 'studio-motion', catalog.projects.vineRobot.manifest);
  const dir = path.dirname(manifestPath), m = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const unzip = (file) => { const raw = zlib.gunzipSync(fs.readFileSync(path.join(dir, file))); return raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength); };
  const geometry = unzip(m.buffers.geometry.url), initial = unzip(m.buffers.initialMotion.url);
  // Source parts at their first pose (the stub's first pose from the initial motion, as the page shows it).
  const parts = m.nodes.map((n) => {
    const pos = Float64Array.from(runtime.readBufferView(geometry, n.geometry.position)), idx = runtime.readBufferView(geometry, n.geometry.index);
    const track = n.initialTracks?.deformationPosition || null;
    if (track) {
      const values = runtime.sampleLinear({ array: runtime.readBufferView(initial, track), frameMap: track.frameMap ? runtime.readBufferView(initial, track.frameMap) : null,
        elementMap: track.elementMap ? runtime.readBufferView(initial, track.elementMap) : null, itemSize: track.itemSize || 3, valuesPerFrame: track.valuesPerFrame }, pos.length, runtime.sampleSpan(0, 1), new Float32Array(pos.length));
      for (let v = 0; v < pos.length; v++) pos[v] = values[v];
    }
    const p = { name: n.name, pos, idx, nT: idx.length / 3, wpos: pos };
    buildBVH(p); return p;
  });
  const state = VINE_RIG.prepare(m);
  for (const spec of VINE_RIG.procedural) {
    if (spec.build) { const g = spec.build(); const p = { name: spec.name, pos: Float64Array.from(g.position), idx: g.index, nT: g.index.length / 3 }; p.wpos = p.pos; buildBVH(p); parts.push(p); }
    else parts.push({ name: spec.name, spec, idx: spec.index(), nT: spec.index().length / 3, dynamic: true, signature: null });
  }
  const timeline = engine.buildTimeline(TOUR);
  const poseAt = (t) => VINE_RIG.pose(state, { wheel: 0, channels: Object.fromEntries(VINE_RIG.channels.map((name) => [name, engine.channelAt(timeline, t, name)])) });
  // Place every shown part at a pose (dynamic parts rebuilt in their own coordinates at that pose).
  const place = (pose) => {
    const shown = [];
    for (const p of parts) {
      if (!VINE_RIG.visibleOf(pose, p.name)) continue;
      const offset = VINE_RIG.offsetOf(pose, p.name);
      if (p.dynamic) {
        const signature = p.spec.changed(pose);
        if (signature !== p.signature) {
          p.signature = signature;
          p.pos = Float64Array.from(p.spec.positions(pose, new Float32Array(p.spec.vertices * 3))); p.wpos = p.pos; buildBVH(p);
        }
      }
      shown.push({ p, offset });
    }
    return shown;
  };
  const contactsAt = (pose, extra = null) => {
    const shown = place(pose), out = [];
    if (extra) for (const item of shown) if (extra.names.has(item.p.name)) item.offset = item.offset.map((v, c) => v + extra.shift[c]);
    for (let i = 0; i < shown.length; i++) for (let j = i + 1; j < shown.length; j++) {
      const A = shown[i], B = shown[j];
      const d = B.offset.map((v, c) => v - A.offset[c]);
      const tri = collideAt(A.p, B.p, d);
      if (tri) out.push({ pair: [A.p.name, B.p.name].sort().join('|'), triPairs: tri });
    }
    return out;
  };
  // Frame 0's contacts: the assembled CAD's seated contacts (allowed throughout).
  const rest = contactsAt(poseAt(0)), restPairs = new Set(rest.map((c) => c.pair));
  const ATTACH = [
    ['mat_aero_part_5', 'tour-vine-circular'], ['mat_printed_part_30', 'tour-vine-circular'],
    ['tour-converter-partitioned', 'tour-vine-partitioned'],
    ['tour-converter-stick', 'tour-vine-stick'], ['tour-converter-stick', 'tour-vine-stick-rods'], ['tour-vine-stick', 'tour-vine-stick-rods'],
  ].map((pair) => pair.sort().join('|'));
  const allowed = new Set([...restPairs, ...ATTACH]);
  // Sample times: every 1/FPS s and every key, skipping poses already checked.
  const times = new Set();
  for (let t = 0; t <= timeline.duration + 1e-9; t += 1 / FPS) times.add(+t.toFixed(4));
  for (const keys of Object.values(timeline.channels)) for (const [t] of keys) times.add(+t.toFixed(4));
  const seen = new Set(), rows = [], failures = [], touching = new Map();
  for (const t of [...times].sort((a, b) => a - b)) {
    const pose = poseAt(t);
    if (seen.has(pose.key)) continue;
    seen.add(pose.key);
    const contacts = contactsAt(pose);
    for (const c of contacts) touching.set(c.pair, (touching.get(c.pair) || 0) + 1);
    const bad = contacts.filter((c) => !allowed.has(c.pair));
    for (const c of bad) failures.push({ t, ...c });
    rows.push({ t, key: pose.key, contacts: contacts.length, failures: bad.length });
  }
  // Positive controls.
  const cage = new Set([...vine.REINFORCEMENT, ...vine.PARTS.feet]);
  const controlCage = contactsAt(poseAt(0), { names: cage, shift: [0, 0.06, 0] }).filter((c) => !restPairs.has(c.pair));
  const stickHold = timeline.beats.find((beat) => beat.id === 'bodies').holdTime;
  const controlStick = contactsAt(poseAt(stickHold), { names: new Set(['tour-vine-stick', 'tour-vine-stick-rods']), shift: [0.6, 0, 0] }).filter((c) => !allowed.has(c.pair));
  const result = {
    schema: 'model-tour-clearance-rig-v1', project: 'vineRobot', tour: TOUR.id, duration: timeline.duration,
    method: `The tour's rig (VINE_RIG) at every 1/${FPS} s of tour time and every channel key (repeated poses skipped); source parts at their first pose (geometry + initial motion), the tour's converters, bodies and rods from the module; every pair of shown parts, B placed by its rigid offset relative to A; BVH + exact triangle-triangle test (touching within 1e-10 units counts). Pass: no pair touches that did not touch at frame 0, except the listed attachments.`,
    parts: parts.length, poses: rows.length, restContacts: [...restPairs], attachments: ATTACH.map((pair) => ({ pair, posesTouching: touching.get(pair) || 0 })),
    newContactPairs: [...touching.keys()].filter((pair) => !restPairs.has(pair)),
    failures: failures.slice(0, 200), failureCount: failures.length,
    positiveControls: { cageTowardPail: { shift: [0, 0.06, 0], newContacts: controlCage.length, pairs: controlCage.slice(0, 10).map((c) => c.pair) },
      stickIntoOutlet: { at: stickHold, shift: [0.6, 0, 0], newContacts: controlStick.length, pairs: controlStick.slice(0, 10).map((c) => c.pair) } },
    pass: failures.length === 0 && controlCage.length > 0 && controlStick.length > 0,
    perPose: rows, seconds: (Date.now() - T0) / 1000,
  };
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, 'clearance-rig-vineRobot.json'), JSON.stringify(result, null, 1));
  console.log(JSON.stringify({ poses: result.poses, pass: result.pass, failureCount: failures.length, firstFailures: failures.slice(0, 8), newContactPairs: result.newContactPairs,
    attachments: result.attachments, positiveControls: result.positiveControls, seconds: result.seconds }, null, 1));
  process.exitCode = result.pass ? 0 : 1;
}

(async () => {
  if (process.argv.includes('--rig')) { await rigMode(); return; }
  const T0 = Date.now();
  const runtime = await import(pathToFileURL(path.join(TREE, 'studio-motion-runtime.js')).href);
  const catalog = JSON.parse(fs.readFileSync(path.join(TREE, 'assets', 'studio-motion', 'index.json'), 'utf8'));
  const manifestPath = path.join(TREE, 'assets', 'studio-motion', catalog.projects[PROJECT].manifest);
  const dir = path.dirname(manifestPath), m = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const unzip = (file) => { const raw = zlib.gunzipSync(fs.readFileSync(path.join(dir, file))); return raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength); };
  const geometry = unzip(m.buffers.geometry.url), motion = unzip(m.buffers.motion.url);
  const parts = m.nodes.map((n, i) => {
    const t = n.transform || {};
    const identity = JSON.stringify(t.position || [0, 0, 0]) === '[0,0,0]' && JSON.stringify(t.quaternion || [0, 0, 0, 1]) === '[0,0,0,1]' && JSON.stringify(t.scale || [1, 1, 1]) === '[1,1,1]';
    if (!identity) throw new Error('non-identity transform ' + n.name);
    const pos = Float64Array.from(runtime.readBufferView(geometry, n.geometry.position)), idx = runtime.readBufferView(geometry, n.geometry.index);
    const tracks = Object.keys(n.tracks || {});
    if (tracks.some((name) => !['deformationPosition', 'deformationNormal'].includes(name))) throw new Error(`${n.name}: tracks ${tracks} (only deformation is supported)`);
    return { i, name: n.name, group: n.group, pos, idx, nT: idx.length / 3, moving: tracks.includes('deformationPosition'), track: n.tracks?.deformationPosition, wpos: Float64Array.from(pos) };
  });
  const moving = parts.filter((p) => p.moving), fixed = parts.filter((p) => !p.moving);
  if (!moving.length) throw new Error('nothing moves');
  for (const p of fixed) buildBVH(p);
  const bound = moving.map((p) => ({ part: p, track: { array: runtime.readBufferView(motion, p.track), frameMap: p.track.frameMap ? runtime.readBufferView(motion, p.track.frameMap) : null,
    elementMap: p.track.elementMap ? runtime.readBufferView(motion, p.track.elementMap) : null, itemSize: p.track.itemSize || 3, valuesPerFrame: p.track.valuesPerFrame } }));
  const samples = m.sampleCount, out32 = new Float32Array(Math.max(...moving.map((p) => p.pos.length)));
  const allowed = new Set(spec.attachments.map(([a, b]) => `${a}|${b}`));
  const pose = (progress, shift = [0, 0, 0]) => {
    const span = runtime.sampleSpan(progress, samples);
    for (const { part, track } of bound) {
      const values = runtime.sampleLinear(track, part.pos.length, span, out32);
      for (let v = 0; v < part.pos.length; v += 3) { part.wpos[v] = values[v] + shift[0]; part.wpos[v + 1] = values[v + 1] + shift[1]; part.wpos[v + 2] = values[v + 2] + shift[2]; }
      if (part.bvh) refit(part); else buildBVH(part);
    }
    const contacts = [];
    for (const { part } of bound) for (const other of fixed) {
      const hit = collide(part, other);
      if (hit.triPairs) contacts.push({ pair: `${part.name}|${other.name}`, triPairs: hit.triPairs, coplanarPairs: hit.coplanarPairs, lengthMm: +(hit.lengthUnits / 0.006125).toFixed(4) });
    }
    return contacts;
  };
  const progresses = [];
  for (let s = 0; s < samples; s++) { progresses.push(s / (samples - 1)); if (s < samples - 1) for (let k = 1; k <= STEPS; k++) progresses.push((s + k / (STEPS + 1)) / (samples - 1)); }
  const rows = progresses.map((p) => ({ progress: +p.toFixed(6), contacts: pose(p) }));
  const first = new Set(rows[0].contacts.map((c) => c.pair));
  const failures = rows.flatMap((row) => row.contacts.filter((c) => !(allowed.has(c.pair) && first.has(c.pair))).map((c) => ({ progress: row.progress, ...c })));
  const control = pose(1, spec.control);
  const attachments = [...allowed].map((pair) => ({ pair, posesTouching: rows.filter((row) => row.contacts.some((c) => c.pair === pair)).length, atCover: first.has(pair),
    maxTriPairs: Math.max(0, ...rows.map((row) => row.contacts.find((c) => c.pair === pair)?.triPairs || 0)) }));
  const result = {
    schema: 'model-tour-clearance-motion-v1', project: PROJECT, manifest: path.relative(TREE, manifestPath).replace(/\\/g, '/'),
    method: 'Site runtime decode (readBufferView/sampleSpan/sampleLinear); moving = nodes with deformation tracks; every source sample plus ' + STEPS + ' interpolated progresses between neighbours; BVH + exact triangle-triangle test (clearance.cjs) of each moving part against every fixed part; pass = no contact except a listed attachment that already touches at the cover pose; positive control = the moving part shifted by ' + JSON.stringify(spec.control) + ' source units at progress 1.',
    moving: moving.map((p) => ({ name: p.name, triangles: p.nT })), fixedParts: fixed.length, fixedTriangles: fixed.reduce((s, p) => s + p.nT, 0),
    poses: rows.length, sampleCount: samples, attachments, failures, pass: failures.length === 0 && control.length > 0,
    positiveControl: { shift: spec.control, contacts: control.length, pairs: control.map((c) => c.pair) },
    perPose: rows.map((row) => ({ progress: row.progress, contacts: row.contacts.map((c) => `${c.pair.split('|')[1]}:${c.triPairs}`) })),
    seconds: (Date.now() - T0) / 1000,
  };
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, `clearance-motion-${PROJECT}.json`), JSON.stringify(result, null, 1));
  console.log(JSON.stringify({ project: PROJECT, poses: result.poses, pass: result.pass, failures: failures.length, attachments, positiveControl: result.positiveControl, seconds: result.seconds }));
  process.exitCode = result.pass ? 0 : 1;
})().catch((e) => { console.error(e); process.exit(1); });
