// Triangle-level clearance gate for a model tour whose pose is the model's own published source motion
// (2026-12-05; vineRobot's growth), read-only on the model data. The steering rig has its own gate
// (clearance.cjs); this one checks a sampled motion as the site plays it.
//
//   node tools/model-tour/clearance-motion.cjs [--project vineRobot] [--out <dir>] [--steps N]
//   node tools/model-tour/clearance-motion.cjs --rig [--out <dir>] [--fps 30]
//   node tools/model-tour/clearance-motion.cjs --made [--out <dir>] [--fps 30]
//   node tools/model-tour/clearance-motion.cjs --beat <id> [--out <dir>] [--fps 30]
//   node tools/model-tour/clearance-motion.cjs --kits [--phone] [--beat <id>] [--out <dir>] [--fps 12]
//   node tools/model-tour/clearance-motion.cjs --vine [--beat <id>] [--out <dir>] [--fps 30]
//
// --vine (seven-tours-20261223): the vine robot's new tour (project-model-tour-vineRobot-20261223.js) on its new package, as
// the page poses it: the explode groups, the loaded machine, the bodies and tools it generates, every pair of shown parts, at
// --fps poses a second and at every key. It fails on a contact that is neither one of the whole robot's own at frame 0 nor
// a working one (VINE_WORK). Positive controls: VINE_CONTROLS, each a part moved into its neighbour.
// --kits (wow-20261222): the steering tour's Fabrication beats as a visitor sees them, with the loaded machines (TOUR.assets)
// in place of the parts the tour builds itself, each file's nodes posed as the renderer poses them (--phone: the phone's files
// and lanes). Every pair with a kit part in it is tested, by node; --made covers the rest. It fails on a contact that is not a
// machine's own joint or a working one (KIT_WORK). Positive control: the shaft's turning tool moved into its chuck.
// --beat (wow-20261221): one steering beat by its id, posed as --made poses them; explode groups (tour.explode) move
// their parts here as in the renderer. It fails on a contact that is neither seated at frame 0 nor a working one.
// --made (2026-12-15, the steering tour's "Fabrication" chapter, named "How it was made" until navigator-20261215): every part the chapter shows, as the
// tour poses it (STEERING_RIG of project-model-tour-steering-20261221.js: the source parts at the rig's pose,
// and the generated stock, chucks, tools, torch, arc and beads at the chapter's channels), over the chapter's
// time (--fps per second plus every channel and clear key; repeated poses skipped). A model part counts as shown
// while its clear value (the renderer's clearAt) is above 0; a generated part while its place is visible with
// opacity above 0. Every pair of shown parts is tested exactly (BVH + triangle-triangle, as below), each placed
// by its full posed transform. Pass: no pair touches that did not touch at frame 0 (the assembled CAD's seated
// contacts), except the listed working contacts (MADE_WORK below: a chuck's jaws on its bar, a tool on the
// bar it cuts, the cutter and drill on the shaft they machine, a bead on the parts it joins, the arc at the
// tungsten and the pool, the bar inside the shaft it becomes while one fades for the other); and a tool, a
// chuck or the torch never touches a part it does not work on. Positive controls: the torch moved so its
// tungsten tip sits on the last insert bead's crest half way along it, and the turning tool moved onto the first chuck's face, must
// each touch something not allowed.
// (machining-20261216, round 3, the shaft lathe's larger chuck) Also: each lathe chuck's swept envelope (its body and
// its stepped jaws turned through a full turn, so a jaw that would pass a part between two checked poses is caught) is
// tested against every other shown part but the work it grips; the chips (not solid, left out above) are tested
// against those envelopes at every checked pose; and the turning tools moved 2 mm into each of the shaft lathe's
// chucks at 40 mm from the axis (outside the 44 mm chuck first drawn) must touch them.
//
// --rig (2026-12-05, vineRobot tour v2): the tour's own rig instead of the published motion. Every part
// as the tour poses it (project-model-tour-vineRobot-20261221.js: the exploded view, the reinforcement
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
  const engine = await import(pathToFileURL(path.join(TREE, 'project-model-tour-20261221.js')).href);
  const vine = await import(pathToFileURL(path.join(TREE, 'project-model-tour-vineRobot-20261221.js')).href);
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

// ---------------------------------------------------------------- the steering making chapter (--made)
const MADE_WORK = [
  // the chucks' jaws on their bars; the bar and the shaft it becomes, while one fades for the other
  ['made-lathe-chuck', 'made-shaft-stock'], ['made-lathe-chuck-2', 'made-shaft-stock'], ['made-cage-chuck', 'made-cage-stock'], ['made-cage-chuck-2', 'made-cage-stock'],
  ['made-shaft-stock', 'mat_steel_part_11'], ['made-cage-stock', 'mat_steel_part_15'],
  // the tools on the bars they cut
  ['made-lathe-tool', 'made-shaft-stock'], ['made-lathe-tool-2', 'made-shaft-stock'], ['made-lathe-drill', 'made-shaft-stock'], ['made-lathe-drill-2', 'made-shaft-stock'],
  ['made-cage-tool', 'made-cage-stock'], ['made-cage-tool-2', 'made-cage-stock'], ['made-cage-drill', 'made-cage-stock'], ['made-cage-bar', 'made-cage-stock'], ['made-cage-bar-2', 'made-cage-stock'],
  // the mill: its caps and plugs are the shaft's own stock; the cutter and drill on them and on the shaft's faces
  ['made-mill-stock', 'mat_steel_part_11'], ['made-mill-cutter', 'made-mill-stock'], ['made-mill-drill', 'made-mill-stock'], ['made-mill-cutter', 'mat_steel_part_11'], ['made-mill-drill', 'mat_steel_part_11'],
  // (steering-wow-20261221: the shaft as it is milled, drawn whole: the tools that cut it, the V-blocks and screws that hold it)
  ...['made-mill-cutter', 'made-mill-drill', 'made-mill-vblock', 'made-mill-vblock-2', 'made-mill-screw', 'made-mill-screw-2'].map((name) => ['made-mill-body', name]),
  ...['mat_steel_part_15', 'jig-tube-right', 'jig-tube-left'].map((name) => ['jig-beads', name]),
  // the beads on the parts they join; the arc at the tungsten and the pool
  // (the two insert seams are both ends of the shaft between the U-joints: the shaft and its two inserts and yokes)
  ...['mat_steel_part_12', 'mat_steel_part_7', 'mat_steel_part_10'].map((name) => ['made-insert-beads', name]),
  ['made-mount-beads', 'mat_steel_part_16'],
  ['made-arc', 'made-torch'], ['made-arc', 'made-insert-beads'], ['made-arc', 'made-mount-beads'],
  ...['mat_steel_part_12', 'mat_steel_part_7', 'mat_steel_part_10', 'mat_steel_part_16'].map((name) => ['made-arc', name]),
  // (machining-20261216) the machines' own seats: each headstock stands on its bed
  ['made-lathe-bed', 'made-lathe-head'], ['made-lathe-bed', 'made-lathe-head-2'], ['made-cage-bed', 'made-cage-head'], ['made-cage-bed', 'made-cage-head-2'],
  // (machining-20261216, the owner: the long bar's far end supported) the shaft's tailstocks on the bed; the quills of
  // the tools they hold (the centre drill, the live centre, the drills) sliding in their barrels; the centre drill
  // cutting the centre and the live centre seated in it (cone on cone)
  ['made-lathe-bed', 'made-lathe-tail'], ['made-lathe-bed', 'made-lathe-tail-2'],
  // (round 3) the shaft lathe's saddles on the ways, and each turning tool's cross slide on its saddle
  ['made-lathe-bed', 'made-lathe-saddle'], ['made-lathe-bed', 'made-lathe-saddle-2'], ['made-lathe-saddle', 'made-lathe-tool'], ['made-lathe-saddle-2', 'made-lathe-tool-2'],
  ['made-lathe-tail', 'made-lathe-centre-drill'], ['made-lathe-tail', 'made-lathe-centre'], ['made-lathe-tail', 'made-lathe-drill'], ['made-lathe-tail-2', 'made-lathe-drill-2'],
  ['made-lathe-centre-drill', 'made-shaft-stock'], ['made-lathe-centre', 'made-shaft-stock'],
  // (steering-wow-20261221: and the cage lathe's drill, its quill's end inside its tailstock's barrel as it draws back)
  ['made-cage-drill', 'made-cage-tail'],
  // (machining-20261216) the mill: each turning spindle (tool, holder, quill nose) under its standing head; the V-blocks
  // on the table and the shaft in their V faces (line contact); each clamp's legs in its block's slots and its screw
  // through its bridge and down on the shaft (the screw lifts off the shaft before the shaft turns: no screw|shaft
  // contact while indexing, checked below)
  ['made-mill-cutter', 'made-mill-head'], ['made-mill-drill', 'made-mill-head-2'],
  ...['', '-2'].flatMap((n) => [['made-mill-vblock' + n, 'made-mill-table'], ['made-mill-vblock' + n, 'mat_steel_part_11'], ['made-mill-clamp' + n, 'made-mill-vblock' + n],
    ['made-mill-clamp' + n, 'made-mill-screw' + n], ['made-mill-screw' + n, 'mat_steel_part_11']]),
  // (machining-20261216) the weld: the pool on the parts it joins and on its bead, under the arc; the filler rod's tip
  // dabbing into the pool's leading edge (and so the bead it feeds and the joint's edge)
  ...['made-arc', 'made-filler-rod', 'made-insert-beads', 'made-mount-beads', 'mat_steel_part_12', 'mat_steel_part_7', 'mat_steel_part_10', 'mat_steel_part_16'].map((name) => ['made-weld-pool', name]),
  ...['made-insert-beads', 'made-mount-beads', 'mat_steel_part_12', 'mat_steel_part_7', 'mat_steel_part_10', 'mat_steel_part_16'].map((name) => ['made-filler-rod', name]),
  // (process-20261222) the rack mount's three plates, bodies of the published part 16: seated on the base, then welded to it
  ...['made-mount-upright-1', 'made-mount-upright-2'].map((name) => ['made-mount-base', name]),
  // the tungsten in its torch, both drawn small (KIT_BODY)
  ['made-mount-torch', 'made-mount-tungsten'],
  ...['made-mount-base', 'made-mount-upright-1', 'made-mount-upright-2'].flatMap((name) => [['made-mount-beads', name], ['made-filler-rod', name]]),
  // (correction round: no pool body (was made-mount-pool), the pool is the beads' own leading end; the filler rod's tip
  // dabbing into it is the made-filler-rod pairs above)
].map((pair) => pair.sort().join('|'));
// (machining-20261216) Parts the swept test leaves out, as not solid: the chips (thrown off the cut, through the tool's
// and the work's space by design, a few millimetres across), the arc's glow (a light), and the heat tint and the arc's
// light (colour laid 0.04 to 0.07 mm over the metal round each seam). The README's machining section.
// (realism-20261217: the mount's tint and light are on the plate's own surface now (no parts); its arc column, a glow
// from the tungsten's point into the pool, and its glare, a camera-facing glow, are lights, not solid)
// (steering-wow-20261221: and the long chip peeling off the shaft's second pass, made-coil)
const MADE_NOT_SOLID = new Set(['made-chips', 'made-coil', 'made-arc-glow', 'made-insert-tint', 'made-insert-light', 'made-mount-arc', 'made-mount-glare']);
// The fatigue beat (--fatigue, 2026-12-15): the two drawn cross screws sit in the lower shaft's cross holes, their
// heads and nuts on its flats (the shanks clear the hole walls); that seat is their working contact.
const FATIGUE_WORK = [...['fatigue-screw-upper', 'fatigue-screw-lower', 'fatigue-nut-upper', 'fatigue-nut-lower'].map((name) => [name, 'mat_steel_part_11']),
  ['fatigue-screw-upper', 'fatigue-nut-upper'], ['fatigue-screw-lower', 'fatigue-nut-lower']].map((pair) => pair.sort().join('|'));
// The screws beat (--beat shear, steering-goals-20261227) shows the joint whole: the same screws through the pinion's shank as well, whose cross
// holes are 3.175 mm in the CAD, so an M4 shank meets their edges, as the assembly's own cross screws do at rest. The room test of the
// fatigue beat checks that the pinion is home whenever a screw reaches it.
const SHEAR_WORK = ['fatigue-screw-upper', 'fatigue-screw-lower'].map((name) => [name, 'mat_steel_part_20'].sort().join('|'));
const rotQ = (q, x, y, z, out, o) => { const [qx, qy, qz, qw] = q; const tx = 2 * (qy * z - qz * y), ty = 2 * (qz * x - qx * z), tz = 2 * (qx * y - qy * x);
  out[o] = x + qw * tx + qy * tz - qz * ty; out[o + 1] = y + qw * ty + qz * tx - qx * tz; out[o + 2] = z + qw * tz + qx * ty - qy * tx; };
// (wow-20261222, --kits) The loaded machines' own joints (a table on its knee, a clamp on its screw, the hose on the torch) and
// their working contacts (jaws and V-blocks on the work, a tool where it cuts, the rod's tip at the pool), node by node.
const KIT_WORK = new Set([
  // the lathe: its headstock on its bed; the jaws on the bars; the centre in the bar's end; the drills in their holes
  ['kit-lathe-bed/lathe-bed', 'kit-lathe-head/lathe-head'], ['kit-lathe-centre/lathe-centre-point', 'made-shaft-stock'], ['kit-lathe-drill-2/lathe-drill-2-bit', 'made-shaft-stock'], ['kit-cage-drill/cage-drill', 'made-cage-stock'],
  // (steering-process-20261222: the top end's drill is in the picture now)
  ['kit-lathe-drill/lathe-drill-bit', 'made-shaft-stock'],
  ...[1, 2, 3].flatMap((k) => [[`kit-chuck/chuck-jaw-${k}`, 'made-shaft-stock'], [`kit-chuck/chuck-jaw-out-${k}`, 'made-cage-stock']]),
  // the mill, whole and close: its castings on each other, the V-blocks on the table, the clamps on their screws
  ...['mill-column/mill-column-body', 'mill-table/mill-table-body', 'mill-lite-table/mill-lite-table-body'].map((name) => [`kit-${name}`, 'kit-mill-knee/mill-knee-body']),
  ...['mill-table/mill-table-body', 'mill-lite-table/mill-lite-table-body'].map((name) => [`kit-${name}`, 'kit-mill-ends/mill-ends-body']),
  ...['mill-head/mill-housing', 'mill-lite-head/mill-lite-head-body'].flatMap((name) => ['mill-upper/mill-upper-body', 'mill-column/mill-column-body'].map((on) => [`kit-${name}`, `kit-${on}`])),
  ['kit-mill-column/mill-column-body', 'kit-mill-upper/mill-upper-body'], ['kit-mill-lite-cutter/mill-lite-cutter-body', 'kit-mill-lite-head/mill-lite-head-body'],
  ['kit-mill-lite-fixture/mill-lite-fixture-body', 'kit-mill-lite-table/mill-lite-table-body'], ['kit-mill-lite-fixture/mill-lite-fixture-body', 'made-mill-body'],
  ...['', '-2'].flatMap((n) => [[`kit-mill-clamp${n}/mill-clamp`, `kit-mill-screw${n}/mill-screw`], [`kit-mill-vblock${n}/mill-vblock`, 'kit-mill-table/mill-table-body'], [`kit-mill-vblock${n}/mill-vblock`, 'made-mill-body'], [`kit-mill-screw${n}/mill-screw`, 'made-mill-body']]),
  ['kit-mill-cutter/mill-cutter', 'made-mill-body'], ['kit-mill-drill/mill-drill', 'made-mill-body'],
  // the welding: the hose on the torch; the rod's tip in the joint's edge and its bead
  ['kit-torch-hose/torch-hose', 'kit-torch/torch'], ['kit-torch-tungsten/torch-tungsten', 'kit-torch/torch'], ['kit-filler-rod/filler-rod', 'made-insert-beads'], ['kit-filler-rod/filler-rod', 'made-mount-beads'],
  ...['mat_steel_part_12', 'mat_steel_part_7', 'mat_steel_part_10', 'mat_steel_part_16', 'made-mount-base', 'made-mount-upright-1', 'made-mount-upright-2'].map((name) => ['kit-filler-rod/filler-rod', name]),
  // (steering-mk7-20270110) the Mk.7 steering's shafts in each other, in their bearing block and in the rack's housing, and its wheel on its hub, as its CAD has
  // them; the joint's sheared screws: each piece on the next at the cut, and its head's and tail's stubs passing the shank's holes as the two parts slip
  ['mk7-fixed/fixed-steel', 'mk7-upper/upper-steel'], ['mk7-fixed/fixed-steel', 'mk7-middle/middle-steel'], ['mk7-upper/upper-dark', 'mk7-wheel/wheel-plate'], ['mk7-middle/middle-steel', 'mk7-upper/upper-steel'],
  ['mk7-lower/lower-steel', 'mk7-middle/middle-steel'], ['mk7-joint-pinion/pinion-screw', 'mk7-joint-screws/screws-screw'], ['mk7-joint-pinion/pinion-steel', 'mk7-joint-screws/screws-screw'],
  // (steering-jig-20270115) the jig on its two tubes, its clamps on them and on the bar, the cage in its half-round seat; the support tubes' ends at the hoop, 0.1 mm off it by
  // their cut, and the beads there; the rod's tip in each joint. While the bar slides on and off, only its own seats touch
  ...['jig-chassis/chassis', 'jig-clamp-right/clamp-right', 'jig-clamp-left/clamp-left', 'mat_steel_part_15'].map((name) => ['jig-bar/bar', name]),
  ...['jig-clamp-right/clamp-right', 'jig-clamp-left/clamp-left', 'jig-tube-right', 'jig-tube-left', 'jig-beads'].map((name) => ['jig-chassis/chassis', name]),
  ...['jig-tube-right', 'jig-tube-left', 'jig-beads'].map((name) => ['kit-filler-rod/filler-rod', name]),
].map((pair) => pair.sort().join('|')));
async function loadKits(steering) {
  const THREE = await import(pathToFileURL(path.join(TREE, 'vendor/three/0.185.0/build/three.module.js')).href);
  // (the module itself imports three by the page's import map: its unpack is taken from its text)
  const source = fs.readFileSync(path.join(TREE, 'project-model-tour-assets-20261221.js'), 'utf8'), { assets } = steering.TOUR;
  const unpack = new Function(`return (${/export (function unpack[\s\S]*?\n\})/.exec(source)[1]})`)();
  const TYPES = { 5120: ['getInt8', 1, 127], 5121: ['getUint8', 1, 255], 5122: ['getInt16', 2, 32767], 5123: ['getUint16', 2, 65535], 5125: ['getUint32', 4, 1], 5126: ['getFloat32', 4, 1] };
  const open = (spec) => {
    const packed = zlib.gunzipSync(fs.readFileSync(path.join(TREE, assets.base, spec.file))), glb = unpack(packed.buffer.slice(packed.byteOffset, packed.byteOffset + packed.byteLength));
    const view = new DataView(glb), length = view.getUint32(12, true), json = JSON.parse(new TextDecoder().decode(new Uint8Array(glb, 20, length))), bin = 28 + length;
    const read = (index) => {
      const accessor = json.accessors[index], buffer = json.bufferViews[accessor.bufferView], [get, bytes, whole] = TYPES[accessor.componentType], width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[accessor.type];
      const stride = buffer.byteStride || bytes * width, from = bin + (buffer.byteOffset || 0) + (accessor.byteOffset || 0), out = new Float64Array(accessor.count * width);
      for (let row = 0; row < accessor.count; row++) for (let c = 0; c < width; c++) out[row * width + c] = view[get](from + row * stride + c * bytes, true) / (accessor.normalized ? whole : 1);
      return out;
    };
    const make = (index) => {
      const node = json.nodes[index], object = new THREE.Object3D(); object.name = node.name || ''; object.userData.mesh = node.mesh;
      if (node.translation) object.position.fromArray(node.translation); if (node.rotation) object.quaternion.fromArray(node.rotation); if (node.scale) object.scale.fromArray(node.scale);
      for (const child of node.children || []) object.add(make(child));
      return object;
    };
    const scene = new THREE.Object3D(); for (const index of json.scenes[json.scene || 0].nodes) scene.add(make(index));
    const { scale = 1, turn = [0, 0, 0, 1], origin = [0, 0, 0] } = spec;
    return { json, read, scene, frame: new THREE.Matrix4().compose(new THREE.Vector3(...origin), new THREE.Quaternion(...turn), new THREE.Vector3(scale, scale, scale)) };
  };
  const files = Object.fromEntries(Object.entries(assets.files).map(([id, spec]) => [id, open(spec)])), hidden = new Set(), parts = [];
  for (const spec of assets.parts) {
    const file = files[spec.file]; for (const name of spec.replaces || []) hidden.add(name);
    let found = spec.node ? null : file.scene; if (spec.node) file.scene.traverse((object) => { if (!found && object.name === spec.node) found = object; });
    if (!found) throw new Error(`no node ${spec.node} in ${assets.files[spec.file].file}`);
    const root = found.clone(true), holder = new THREE.Object3D(); holder.add(root);
    if (spec.node) { root.position.set(0, 0, 0); root.quaternion.identity(); root.scale.setScalar(1); }
    const nodes = new Map(); root.traverse((object) => { if (object.name && !nodes.has(object.name)) nodes.set(object.name, { object, position: object.position.clone(), quaternion: object.quaternion.clone(), scale: object.scale.clone() }); });
    let touched = [];
    // (as the renderer moves a kit's nodes: project-model-tour-render-20261221.js)
    const set = (moves) => {
      for (const node of touched) { node.object.position.copy(node.position); node.object.quaternion.copy(node.quaternion); node.object.scale.copy(node.scale); node.object.visible = true; }
      touched = [];
      for (const [name, move] of Object.entries(moves || {})) {
        const node = nodes.get(name); if (!node) continue; touched.push(node);
        if (move.position) node.object.position.fromArray(move.position); if (move.quaternion) node.object.quaternion.fromArray(move.quaternion);
        if (move.turn) node.object.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(...move.turn[0]).normalize(), move.turn[1] * Math.PI / 180));
        if (move.scale) { if (typeof move.scale === 'number') node.object.scale.setScalar(move.scale); else node.object.scale.fromArray(move.scale); }
        if (move.visible !== undefined) node.object.visible = move.visible;
      }
      holder.updateMatrixWorld(true);
    };
    const kit = { set, pose: null };
    // (once at rest: a tour that never moves a file's own nodes would otherwise take its meshes without their nodes' scale, 16 to 64 times too large)
    set(null);
    root.traverse((object) => {
      if (object.userData.mesh === undefined) return;
      for (const primitive of file.json.meshes[object.userData.mesh].primitives) {
        const src = file.read(primitive.attributes.POSITION), idx = Uint32Array.from(file.read(primitive.indices));
        parts.push({ name: spec.name, label: `${spec.name}/${object.name.replace(':mesh', '')}`, kit, object, spec, frame: file.frame, group: spec.group || spec.name, src, idx, nT: idx.length / 3, wpos: new Float64Array(src.length), placed: '' });
      }
    });
  }
  return { parts, hidden, live: new Set(Object.keys(files)), matrix: (transform, part) => new THREE.Matrix4().compose(new THREE.Vector3(...transform.position), new THREE.Quaternion(...transform.quaternion), new THREE.Vector3(...(transform.scale || [1, 1, 1]))).multiply(part.frame).multiply(part.object.matrixWorld).elements };
}
async function madeMode() {
  const T0 = Date.now();
  const FPS = Math.max(1, Number(arg('--fps', '30')));
  OUT = path.resolve(arg('--out', path.join(TREE, '..', 'clearance-made')));
  const runtime = await import(pathToFileURL(path.join(TREE, 'studio-motion-runtime.js')).href);
  const engine = await import(pathToFileURL(path.join(TREE, 'project-model-tour-20261221.js')).href);
  const KITS = process.argv.includes('--kits');
  if (process.argv.includes('--phone')) globalThis.matchMedia = () => ({ matches: true }); // (the module picks the phone's files and lanes by it)
  const steering = await import(pathToFileURL(path.join(TREE, 'project-model-tour-steering-20261221.js')).href);
  const { TOUR: STEERING_TOUR, STEERING_RIG } = steering;
  const catalog = JSON.parse(fs.readFileSync(path.join(TREE, 'assets', 'studio-motion', 'index.json'), 'utf8'));
  const manifestPath = path.join(TREE, 'assets', 'studio-motion', catalog.projects.steering.manifest);
  const dir = path.dirname(manifestPath), m = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const raw = zlib.gunzipSync(fs.readFileSync(path.join(dir, m.buffers.geometry.url))), geometry = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
  const state = STEERING_RIG.prepare(m), groupOf = new Map(Object.entries(state.groups).flatMap(([group, names]) => names.map((name) => [name, group])));
  const parts = m.nodes.map((n) => {
    const t = n.transform || {};
    if (JSON.stringify(t.position || [0, 0, 0]) !== '[0,0,0]' || JSON.stringify(t.quaternion || [0, 0, 0, 1]) !== '[0,0,0,1]') throw new Error('non-identity transform ' + n.name);
    const pos = Float64Array.from(runtime.readBufferView(geometry, n.geometry.position)), idx = runtime.readBufferView(geometry, n.geometry.index);
    const p = { name: n.name, group: groupOf.get(n.name) || 'fixed_frame', position: [0, 0, 0], quaternion: [0, 0, 0, 1], local: pos, idx, nT: idx.length / 3, wpos: Float64Array.from(pos), placed: '' };
    p.pos = p.wpos; buildBVH(p); return p;
  });
  for (const spec of STEERING_RIG.procedural) {
    // (machining-20261216) The parts that are not solid are left out (MADE_NOT_SOLID).
    if (MADE_NOT_SOLID.has(spec.name)) continue;
    const base = { name: spec.name, spec, group: spec.group || null, placed: '' };
    // (process-20261222) A body of a published part (spec.body): the renderer's own split, on the part's own mesh.
    if (spec.body) {
      const of = parts.find((part) => part.name === spec.body.of), body = engine.bodyOf(of.local, of.idx, spec.body.near), pos = new Float64Array(3 * body.vertices.length);
      body.vertices.forEach((from, to) => { for (let c = 0; c < 3; c++) pos[3 * to + c] = of.local[3 * from + c]; });
      parts.push({ ...base, local: pos, idx: body.index, nT: body.index.length / 3, wpos: Float64Array.from(pos) }); parts.at(-1).pos = parts.at(-1).wpos; buildBVH(parts.at(-1)); continue;
    }
    if (spec.build) { const g = spec.build(); const pos = Float64Array.from(g.position); parts.push({ ...base, local: pos, idx: g.index, nT: g.index.length / 3, wpos: Float64Array.from(pos) }); parts.at(-1).pos = parts.at(-1).wpos; buildBVH(parts.at(-1)); }
    else parts.push({ ...base, dynamic: true, idx: spec.index(), nT: spec.index().length / 3, signature: null });
  }
  const kits = KITS ? await loadKits(steering) : null; if (kits) parts.push(...kits.parts);
  const timeline = engine.buildTimeline(STEERING_TOUR);
  // --made: the "Fabrication" chapter; --fatigue: the Design chapter's fatigue beat.
  const ONE = arg('--beat', null), FATIGUE = !ONE && process.argv.includes('--fatigue'), fatigueBeat = timeline.beats.find((beat) => beat.id === (ONE || 'fatigue'));
  if (!fatigueBeat) throw new Error(`no beat ${ONE || 'fatigue'}`);
  const chapter = timeline.chapters[1], from = FATIGUE || ONE ? fatigueBeat.start : timeline.beats[chapter.first].start, to = FATIGUE || ONE ? fatigueBeat.end : timeline.duration;
  const sweptBeats = FATIGUE || ONE ? [fatigueBeat] : timeline.beats.slice(chapter.first);
  const WORK = FATIGUE ? FATIGUE_WORK : ONE ? [...MADE_WORK, ...FATIGUE_WORK, ...(['shear', 'fatigue'].includes(ONE) ? SHEAR_WORK : [])] : MADE_WORK;
  // (machining-20261216: the pose takes the tour's time, for the turning cutter and drill and the dabbing rod)
  const channelsAt = (t) => Object.fromEntries(STEERING_RIG.channels.map((name) => [name, engine.channelAt(timeline, t, name)]));
  const poseAt = (t) => Object.assign(STEERING_RIG.pose(state, { wheel: engine.wheelAt(timeline, t), channels: channelsAt(t), t, channelsAt, ...(kits ? { assets: kits.live } : {}) }), kits ? { assets: kits.live } : {});
  // The renderer's clearAt (project-model-tour-render-20261221.js), for the model parts.
  const ease = (u) => { const v = Math.max(0, Math.min(1, u)); return v * v * (3 - 2 * v); };
  const shownOf = (t) => {
    const beat = timeline.beats[engine.beatIndexAt(timeline, t)], shown = new Map();
    if (!beat.clear || t < beat.start || t > beat.end) return shown;
    const local = t - beat.start, ramp = ([a, b]) => ease((local - a) / (b - a));
    for (const spec of beat.clear) {
      // (steering-mk7-20270110: an entry with `once` holds only with that file on the stage, --kits)
      if (spec.once && !kits?.live.has(spec.once)) continue;
      let value = spec.out ? 1 - ramp(spec.out) : 0;
      if (spec.floor) value = Math.max(value, spec.floor);
      if (spec.in) value = Math.max(value, ramp(spec.in));
      const names = spec.parts || parts.filter((part) => !part.spec && !spec.except.includes(part.name) && !spec.except.includes(part.group)).map((part) => part.name);
      for (const name of names) shown.set(name, Math.min(shown.get(name) ?? 1, value));
    }
    return shown;
  };
  // Place every shown part at a pose (its vertices in source coordinates, by its posed transform).
  const place = (t, pose, extra = null) => {
    const clear = shownOf(t), shown = [], exploded = engine.explodeAt(timeline, t);
    for (const p of parts) {
      let transform;
      if (kits?.hidden.has(p.name)) continue;
      if (p.kit) {
        transform = STEERING_RIG.transform(state, pose, p); if (!transform?.visible) continue; p.seen = transform.opacity ?? 1;
        if (p.kit.pose !== pose) { p.kit.pose = pose; p.kit.set(p.spec.nodes?.(pose.channels || {}, pose)); }
        let drawn = true; for (let object = p.object; object; object = object.parent) if (!object.visible) drawn = false;
        if (!drawn) continue;
        if (extra && extra.name === p.name) transform = { ...transform, ...extra.transform(transform.position, transform.quaternion) };
        const m = kits.matrix(transform, p), key = m.join(',');
        if (key !== p.placed) {
          for (let v = 0; v < p.src.length; v += 3) { const x = p.src[v], y = p.src[v + 1], z = p.src[v + 2]; for (let c = 0; c < 3; c++) p.wpos[v + c] = m[c] * x + m[4 + c] * y + m[8 + c] * z + m[12 + c]; }
          if (p.bvh) refit(p); else { p.pos = p.wpos; buildBVH(p); }
          p.placed = key;
        }
        shown.push(p); continue;
      }
      if (p.spec) { transform = STEERING_RIG.transform(state, pose, p); if (!transform.visible || !(transform.opacity > 0)) continue; p.seen = transform.opacity; }
      else { if (!((clear.get(p.name) ?? 1) > 0)) continue; p.seen = clear.get(p.name) ?? 1; transform = STEERING_RIG.transform(state, pose, p) || { position: [0, 0, 0], quaternion: [0, 0, 0, 1] }; }
      if (p.dynamic) {
        const signature = p.spec.changed(pose);
        if (signature !== p.signature) { p.signature = signature; p.local = Float64Array.from(p.spec.positions(pose, new Float32Array(p.spec.vertices * 3))); p.wpos = new Float64Array(p.local.length); p.bvh = null; p.placed = ''; }
      }
      let position = transform.position, quaternion = transform.quaternion;
      const moved = exploded && engine.explodeOffset(exploded, p.name, p.group);
      if (moved) position = position.map((v, c) => v + moved[c]);
      if (extra && extra.name === p.name) ({ position, quaternion } = extra.transform(position, quaternion));
      const [kx, ky, kz] = transform.scale || [1, 1, 1], key = `${p.signature ?? ''}|${position.join(',')}|${quaternion.join(',')}|${kx},${ky},${kz}`;
      if (key !== p.placed) {
        for (let v = 0; v < p.local.length; v += 3) { rotQ(quaternion, p.local[v] * kx, p.local[v + 1] * ky, p.local[v + 2] * kz, p.wpos, v); p.wpos[v] += position[0]; p.wpos[v + 1] += position[1]; p.wpos[v + 2] += position[2]; }
        if (p.bvh) refit(p); else { p.pos = p.wpos; buildBVH(p); }
        p.placed = key;
      }
      shown.push(p);
    }
    return shown;
  };
  const contactsAt = (t, extra) => {
    const shown = place(t, poseAt(t), extra), out = [];
    for (let i = 0; i < shown.length; i++) for (let j = i + 1; j < shown.length; j++) {
      const A = shown[i], B = shown[j];
      if (!A.spec && !B.spec && A.group === B.group && A.group !== 'fixed_frame' && !timeline.explode) continue; // rigid together
      if (kits && ((!A.kit && !B.kit) || (A.kit && A.name === B.name))) continue; // (--made has those; a kit part's own nodes move together)
      // (steering-mk7-20270110: the Mk.7 model takes Mk.8's place, so while the one comes out of the white and the other is all but gone they share it)
      if (/^mk7/.test(A.name) !== /^mk7/.test(B.name) && Math.min(A.seen, B.seen) < 0.12) continue;
      const hit = collide(A, B);
      if (hit.triPairs) out.push({ pair: [A.label || A.name, B.label || B.name].sort().join('|'), triPairs: hit.triPairs });
    }
    return out;
  };
  // Frame 0's contacts (every model part, the assembled CAD): the seated contacts, allowed throughout.
  const restPairs = new Map();
  { const all = place(0, poseAt(0)).filter((p) => !p.spec);
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) { const { triPairs } = collide(all[i], all[j]); if (triPairs) restPairs.set([all[i].name, all[j].name].sort().join('|'), triPairs); } }
  const allowed = new Set([...restPairs.keys(), ...WORK]);
  // (round 3) Each lathe chuck's swept envelope: its profile (s along its axis from its face, r) revolved through a full
  // turn: the body (with its key sockets, 0.05 mm proud) and its nose, and each jaw step out to its corners' radius
  // (a step's box reaches hypot(outer radius, half its width)); the face inside the grip radius closed. The envelope
  // holds the chuck at every angle, so a part clear of it is clear of the turning jaws between checked poses too.
  const sweptParts = [];
  for (const [name, lathe, end] of [['made-lathe-chuck', 'shaft', 'first'], ['made-lathe-chuck-2', 'shaft', 'second'], ['made-cage-chuck', 'cage', 'first'], ['made-cage-chuck-2', 'cage', 'second']]) {
    const g = steering.CHUCK_SIZES[lathe](end), { R, L, grip, gripLength: gl, jaw } = g, step = (R - 1 - grip) / 3, half = jaw / 2;
    const r0 = Math.hypot(grip + step, half), r1 = Math.hypot(grip + 2 * step, half), r2 = Math.hypot(R - 1, half), back = -L - 0.34 * R;
    // (steering-wow-20261221, the fix round: the cage's first chuck open to its hole, 13 mm out from the axis, as deep as the drill
    // comes through the bar: its built stand-in's recess is 29.7 mm out and 12 deep, the kit's hole goes right through)
    const hole = name === 'made-cage-chuck' ? [[0, 13], [-11, 13], [-11, 0]] : [[0, 0]];
    const profile = [[back, 0], [back, 0.6 * R], [-L, 0.6 * R], [-L, R + 0.05], [0, R + 0.05], [0, r2], [0.32 * gl, r2], [0.32 * gl, r1], [0.62 * gl, r1], [0.62 * gl, r0], [gl, r0], [gl, grip], [0, grip], ...hole];
    const SEG = 96, pos = [], idx = [];
    for (const [z, r] of profile) for (let k = 0; k < SEG; k++) { const a = 2 * Math.PI * k / SEG; pos.push(r * Math.cos(a) * 0.006125, r * Math.sin(a) * 0.006125, z * 0.006125); }
    for (let i = 0; i < profile.length; i++) {
      const j = (i + 1) % profile.length;
      if (profile[i][1] === 0 && profile[j][1] === 0) continue;
      for (let k = 0; k < SEG; k++) {
        const n = (k + 1) % SEG, a = i * SEG + k, b2 = i * SEG + n, c = j * SEG + n, d = j * SEG + k;
        if (profile[i][1] > 0) idx.push(a, b2, c); if (profile[j][1] > 0) idx.push(a, c, d);
      }
    }
    const local = Float64Array.from(pos), sp = { name: 'swept:' + name, chuck: name, local, idx: Uint32Array.from(idx), nT: idx.length / 3, wpos: Float64Array.from(local), placed: '' };
    sp.pos = sp.wpos; buildBVH(sp); sweptParts.push(sp);
  }
  // the work each chuck grips (and the shaft the bar becomes), which its envelope may touch
  const GRIPPED = new Set(['made-shaft-stock', 'made-cage-stock', 'mat_steel_part_11', 'mat_steel_part_15']);
  const swept = { poses: 0, pairs: new Map(), failures: [], chipPoses: 0, chipsChecked: 0, chipFailures: [] };
  const chipSpec = STEERING_RIG.procedural.find((spec) => spec.name === 'made-chips'), chipGeo = chipSpec.build(), chipLocal = Float64Array.from(chipGeo.position);
  const chipMatrices = new Float32Array(16 * steering.CHIPS.max);
  const sweptAt = (t, pose, extra = null) => {
    const shown = place(t, pose, extra), byName = new Map(shown.map((p) => [p.name, p])), hits = [];
    const rings = [];
    for (const sp of sweptParts) {
      const chuck = byName.get(sp.chuck);
      if (!chuck) continue;
      const transform = STEERING_RIG.transform(state, pose, chuck), key = `${transform.position.join(',')}|${transform.quaternion.join(',')}`;
      if (key !== sp.placed) {
        for (let v = 0; v < sp.local.length; v += 3) { rotQ(transform.quaternion, sp.local[v], sp.local[v + 1], sp.local[v + 2], sp.wpos, v); sp.wpos[v] += transform.position[0]; sp.wpos[v + 1] += transform.position[1]; sp.wpos[v + 2] += transform.position[2]; }
        refit(sp); sp.placed = key;
      }
      rings.push(sp);
    }
    if (!rings.length) return hits;
    for (const ring of rings) for (const other of shown) {
      if (other.name === ring.chuck || GRIPPED.has(other.name) || MADE_NOT_SOLID.has(other.name)) continue;
      const hit = collide(ring, other);
      if (hit.triPairs) hits.push({ pair: `${ring.name}|${other.name}`, triPairs: hit.triPairs });
    }
    if (extra) return hits;
    swept.poses++;
    for (const { pair, triPairs } of hits) {
      swept.pairs.set(pair, (swept.pairs.get(pair) || 0) + 1);
      if (swept.failures.length < 50) swept.failures.push({ t, pair, triPairs });
    }
    // the chips against the envelopes
    const count = steering.chipsAt(pose, chipMatrices);
    if (!count) return;
    swept.chipPoses++;
    for (let i = 0; i < count; i++) {
      const M = chipMatrices.subarray(16 * i, 16 * i + 16), wpos = new Float64Array(chipLocal.length);
      for (let v = 0; v < chipLocal.length; v += 3) {
        const x = chipLocal[v], y = chipLocal[v + 1], z = chipLocal[v + 2];
        wpos[v] = M[0] * x + M[4] * y + M[8] * z + M[12]; wpos[v + 1] = M[1] * x + M[5] * y + M[9] * z + M[13]; wpos[v + 2] = M[2] * x + M[6] * y + M[10] * z + M[14];
      }
      const chip = { name: 'chip', pos: wpos, wpos, idx: chipGeo.index, nT: chipGeo.index.length / 3 };
      buildBVH(chip); swept.chipsChecked++;
      for (const ring of rings) { const hit = collide(ring, chip); if (hit.triPairs && swept.chipFailures.length < 50) swept.chipFailures.push({ t, ring: ring.name, chip: i, triPairs: hit.triPairs }); }
    }
    return hits;
  };
  if (kits) {
    const beats = (ONE ? [fatigueBeat] : timeline.beats.slice(chapter.first)), touching = new Map(), fps = Number(arg('--fps', '12')); let poses = 0;
    const where = (t) => { const beat = timeline.beats[engine.beatIndexAt(timeline, t)]; return `${beat.id}+${(t - beat.start).toFixed(2)}`; };
    for (const beat of beats) for (let t = beat.start; t < beat.end; t += 1 / fps) {
      poses++;
      for (const { pair } of contactsAt(t)) { const e = touching.get(pair) || { poses: 0, first: t }; e.poses++; e.last = t; touching.set(pair, e); }
    }
    const rows = [...touching].map(([pair, e]) => ({ pair, poses: e.poses, first: where(e.first), last: where(e.last), status: KIT_WORK.has(pair) ? 'working' : 'NEW' }));
    // Positive control: the shaft's turning tool, at its first pass, moved 90 mm along the bar into the chuck's jaws.
    const lathe = timeline.beats.find((beat) => beat.id === 'made-lathe-shaft'), along = steering.MADE_FRAMES.shaft.u;
    const control = [-1, 1].flatMap((way) => contactsAt(lathe.holdTime, { name: 'kit-lathe-tool', transform: (position) => ({ position: position.map((v, c) => v + way * along[c] * 90 * 0.006125) }) })).filter(({ pair }) => pair.includes('kit-lathe-tool') && !KIT_WORK.has(pair));
    const failures = rows.filter((row) => row.status === 'NEW');
    const result = { schema: 'model-tour-clearance-kits-v1', tour: STEERING_TOUR.id, files: Object.values(STEERING_TOUR.assets.files).map((spec) => spec.file), beats: beats.map((beat) => beat.id), fps, poses, contacts: rows, failures: failures.length, control: control.length, pass: !failures.length && control.length > 0, seconds: (Date.now() - T0) / 1000 };
    fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, `clearance-kits${process.argv.includes('--phone') ? '-phone' : ''}${ONE ? `-${ONE}` : ''}.json`), JSON.stringify(result, null, 1));
    console.log(JSON.stringify({ ...result, contacts: rows.filter((row) => row.status !== 'working'), working: rows.length - failures.length }, null, 1));
    process.exitCode = result.pass ? 0 : 1;
    return;
  }
  const times = new Set();
  for (let t = from; t <= to + 1e-9; t += 1 / FPS) times.add(+t.toFixed(4));
  for (const keys of Object.values(timeline.channels)) for (const [t] of keys) if (t >= from) for (const d of [-1e-4, 0, 1e-4]) times.add(+(t + d).toFixed(4));
  for (const beat of sweptBeats) for (const spec of beat.clear || []) for (const r of [spec.out, spec.in]) if (r) for (const v of r) times.add(+(beat.start + v).toFixed(4));
  const seen = new Set(), rows = [], failures = [], touching = new Map();
  for (const t of [...times].filter((t) => t >= from && t <= to).sort((a, b) => a - b)) {
    const pose = poseAt(t), clear = shownOf(t), key = `${pose.key}|${pose.motionKey || ''}|${engine.wheelAt(timeline, t)}|${[...clear.values()].map((v) => v > 0 ? 1 : 0).join('')}|${engine.explodeAt(timeline, t)?.key || ''}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const contacts = contactsAt(t);
    for (const c of contacts) { const e = touching.get(c.pair) || { poses: 0, first: t, last: t }; e.poses++; e.last = t; if (!(e.most > c.triPairs)) { e.most = c.triPairs; e.mostAt = t; } touching.set(c.pair, e); }
    const bad = contacts.filter((c) => !allowed.has(c.pair));
    for (const c of bad) failures.push({ t, beat: timeline.beats[engine.beatIndexAt(timeline, t)].id, ...c });
    if (!FATIGUE && !ONE) sweptAt(t, pose);
    rows.push({ t, contacts: contacts.length, failures: bad.length });
  }
  if (ONE) {
    const unusual = [...touching.entries()].filter(([pair]) => !restPairs.has(pair)).map(([pair, e]) => ({ pair, working: allowed.has(pair), ...e }));
    if (OUT) { fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, `clearance-beat-${ONE}.json`), JSON.stringify({ beat: ONE, fps: FPS, poses: rows.length, contacts: unusual, failures: failures.slice(0, 200) }, null, 1)); }
    console.log(`${ONE}: ${rows.length} poses, ${failures.length} contacts that are neither seated at frame 0 nor working ones`);
    for (const row of unusual) console.log(`  ${row.working ? 'working' : 'NEW'}  ${row.pair}  ${row.poses} poses, ${(row.first - fatigueBeat.start).toFixed(2)} to ${(row.last - fatigueBeat.start).toFixed(2)} s into the beat`);
    // wow-20261221: a seated pair is allowed throughout, so one that slides through its seat the wrong way would not show
    // above: those whose surfaces cross in more places on the way than seated (half as many again, and 200 more) are listed.
    const through = [...touching.entries()].filter(([pair, e]) => restPairs.has(pair) && e.most > 1.5 * restPairs.get(pair) && e.most > restPairs.get(pair) + 200)
      .map(([pair, e]) => ({ pair, seated: restPairs.get(pair), most: e.most, at: e.mostAt - fatigueBeat.start })).sort((a, b) => b.most - a.most);
    if (timeline.explode) console.log(`  seated pairs that cross in more places on the way than seated: ${through.length}`);
    for (const row of through) console.log(`    ${row.pair}  ${row.seated} seated, ${row.most} at ${row.at.toFixed(2)} s`);
    if (failures.length) process.exitCode = 1;
    return;
  }
  if (FATIGUE) {
    // Positive control: the upper screw moved onto the lower one's centre at the beat's hold.
    const lower = steering.FATIGUE_SCREWS.find((screw) => screw.name === 'fatigue-screw-lower');
    const controlScrew = contactsAt(fatigueBeat.holdTime, { name: 'fatigue-screw-upper', transform: (position, quaternion) => ({ position: lower.centre, quaternion }) }).filter((c) => !allowed.has(c.pair));
    const shownAt = (t) => place(t, poseAt(t)).map((p) => p.name);
    const result = {
      schema: 'model-tour-clearance-fatigue-v1', project: 'steering', tour: STEERING_TOUR.id, beat: fatigueBeat.id, from, to,
      method: `The tour's rig (STEERING_RIG) and the renderer's clear rule over the fatigue beat, at every 1/${FPS} s and every channel and clear key (repeated poses skipped); source parts by their posed transforms, the drawn screws by their places; every pair of shown parts (but two model parts rigid in one moving group) by BVH + exact triangle-triangle test (touching within 1e-10 units counts). Pass: no pair touches that did not touch at frame 0, except the screws seated in the lower shaft (FATIGUE_WORK).`,
      parts: parts.length, poses: rows.length, restContacts: restPairs.size,
      working: FATIGUE_WORK.map((pair) => ({ pair, poses: touching.get(pair)?.poses || 0, first: touching.get(pair)?.first ?? null, last: touching.get(pair)?.last ?? null })),
      otherContacts: [...touching.entries()].filter(([pair]) => !FATIGUE_WORK.includes(pair)).map(([pair, e]) => ({ pair, seated: restPairs.has(pair), ...e })),
      failures: failures.slice(0, 200), failureCount: failures.length,
      shownAtHold: shownAt(fatigueBeat.holdTime),
      positiveControls: { screwOnScrew: { at: fatigueBeat.holdTime, newContacts: controlScrew.length, pairs: controlScrew.slice(0, 10).map((c) => c.pair) } },
      pass: failures.length === 0 && controlScrew.length > 0,
      perPose: rows, seconds: (Date.now() - T0) / 1000,
    };
    fs.mkdirSync(OUT, { recursive: true });
    fs.writeFileSync(path.join(OUT, 'clearance-fatigue-steering.json'), JSON.stringify(result, null, 1));
    console.log(JSON.stringify({ poses: result.poses, pass: result.pass, failureCount: failures.length, firstFailures: failures.slice(0, 12), working: result.working, otherContacts: result.otherContacts,
      shownAtHold: result.shownAtHold, positiveControls: result.positiveControls, seconds: result.seconds }, null, 1));
    process.exitCode = result.pass ? 0 : 1;
    return;
  }
  // Positive controls.
  // (half way along the second, last insert seam, while the torch is on it; the tip moved onto the laid stretch, a quarter
  // turn from where that bead starts)
  const weld = timeline.beats.find((beat) => beat.id === 'made-weld-inserts');
  let layTime = weld.start; while (engine.channelAt(timeline, layTime, 'weld') < 2.5 && layTime < weld.end) layTime += 0.001;
  const crest = steering.insertCrown(1, -Math.PI / 2);
  // (stage 2: the mount's torch, used for both welds; the shaft turns under it. On the convex shaft its cup clears the
  // crown when only its tip is there, so it is moved 6 mm further in along its own axis: its cup must touch the shaft,
  // the inserts or the beads)
  const controlTorch = contactsAt(layTime, { name: 'made-mount-torch', transform: (position, quaternion) => { const down = [0, 0, 0]; rotQ(quaternion, 0, 0, -6 * 0.006125, down, 0); return { position: crest.map((v, i) => v + down[i]), quaternion }; } })
    .filter((c) => !allowed.has(c.pair) && c.pair !== 'made-mount-torch|made-mount-tungsten');
  // (realism-20261217) the mount's own torch, half way along its second seam, moved onto the first seam's laid bead (process-20261222: the one laid first, by WELD_ORDER)
  const mountWeld = timeline.beats.find((beat) => beat.id === 'made-weld-mount');
  let mountTime = mountWeld.start; while (engine.channelAt(timeline, mountTime, 'mount') < 2.5 && mountTime < mountWeld.end) mountTime += 0.001;
  const controlMountTorch = contactsAt(mountTime, { name: 'made-mount-torch', transform: (position, quaternion) => ({ position: steering.mountCrown(steering.WELD_ORDER.mount[0], 0.5), quaternion }) }).filter((c) => !allowed.has(c.pair));
  const lathe = timeline.beats.find((beat) => beat.id === 'made-lathe-shaft');
  const controlChuck = contactsAt(lathe.holdTime, { name: 'made-lathe-tool', transform: (position, quaternion) => {
    const chuck = STEERING_RIG.transform(state, poseAt(lathe.holdTime), parts.find((p) => p.name === 'made-lathe-chuck'));
    // (machining-20261216: the chuck is bored through for its bar, so the tool goes onto its body, 1.4 bar radii out
    // from the axis, where it was onto the chuck's centre)
    const out = steering.MADE_FRAMES.shaft.e1.map((v) => v * 1.4 * 12.7 * 0.006125);
    return { position: chuck.position.map((v, i) => v + out[i]), quaternion }; } }).filter((c) => !allowed.has(c.pair));
  // (machining-20261216) The filler rod moved onto the torch's cup, at that same moment; and the drill, at the hold of
  // its first hole, moved down onto the nearer V-block's centre.
  // (the rod's vertices are placed where they are drawn, so the control moves its tip 10 mm up the torch's axis from
  // the tungsten's tip, into the cup)
  const controlRod = contactsAt(layTime, { name: 'made-filler-rod', transform: (position, quaternion) => {
    const torch = STEERING_RIG.transform(state, poseAt(layTime), parts.find((p) => p.name === 'made-mount-torch'));
    const rod = steering.fillerRodAt(channelsAt(layTime)), axis = [0, 0, 0]; rotQ(torch.quaternion, 0, 0, 10 * 0.006125, axis, 0);
    return { position: position.map((v, i) => v + torch.position[i] + axis[i] - rod.tip[i]), quaternion }; } }).filter((c) => !allowed.has(c.pair));
  const mill = timeline.beats.find((beat) => beat.id === 'made-mill-shaft');
  let drillTime = mill.start; while (engine.channelAt(timeline, drillTime, 'mill') < 6.5 && drillTime < mill.end) drillTime += 0.001;
  // (onto the block's V, its point 16 mm below the shaft's axis, past the V's apex)
  const controlDrill = contactsAt(drillTime, { name: 'made-mill-drill', transform: (position, quaternion) => {
    const block = STEERING_RIG.transform(state, poseAt(drillTime), parts.find((p) => p.name === 'made-mill-vblock'));
    const down = [0, 0, 0]; rotQ(quaternion, 0, 0, -16 * 0.006125, down, 0);
    const mid = steering.MADE_FRAMES.shaft.u.map((v) => v * 9 * 0.006125);
    return { position: block.position.map((v, i) => v + mid[i] + down[i]), quaternion }; } }).filter((c) => !allowed.has(c.pair));
  // (machining-20261216) The turning tool, at the lathe's hold (the live centre in), moved in onto the centre's nose:
  // its point 8 mm past the centre's tip and 3 mm off the axis (it must touch the centre).
  const controlCentre = contactsAt(lathe.holdTime, { name: 'made-lathe-tool', transform: (position, quaternion) => ({ position: steering.MADE_FRAMES.shaft.point(steering.CENTRE_HOLD.tip + 8, 3, 0), quaternion }) }).filter((c) => !allowed.has(c.pair));
  // (round 3) The turning tools moved 2 mm into the shaft lathe's chucks, 40 mm from the axis (beyond the 22.2 mm radius
  // of the chuck first drawn): the first tool at the hold (the first chuck in), the second half way through facing the
  // pinion end (the second chuck in, after the swap). Each must touch its chuck.
  const SHAFT = steering.MADE_FRAMES.shaft;
  const controlBig = contactsAt(lathe.holdTime, { name: 'made-lathe-tool', transform: (position, quaternion) => ({ position: SHAFT.point(steering.CHUCK_SIZES.shaft('first').front - steering.CHUCK_SIZES.shaft('first').gripLength - 2, 40, 0), quaternion }) })
    .filter((c) => !allowed.has(c.pair));
  // ... and the envelope test sees a part a turning jaw would pass: the first tool's tip moved to s -8 (behind the jaws'
  // face, beside their second step), 32 mm out, where the jaws sweep; the envelope must touch it.
  const controlSwept = sweptAt(lathe.holdTime, poseAt(lathe.holdTime), { name: 'made-lathe-tool', transform: (position, quaternion) => ({ position: SHAFT.point(-8, 32, 0), quaternion }) });
  let faceTime = lathe.start; while (engine.channelAt(timeline, faceTime, 'lathe') < 8.5 && faceTime < lathe.end) faceTime += 0.001; // (the second setup has closed on the shaft: its bore)
  // (steering-wow-20261221: the second is that setup's drill now, on the page's stage in place of its turning tool)
  // (steering-process-20261222: the one chuck keeps its place, the shaft is turned end for end to it: the first set-up's end of the axis)
  const controlBig2 = contactsAt(faceTime, { name: 'made-lathe-drill-2', transform: (position, quaternion) => ({ position: SHAFT.point(steering.CHUCK_SIZES.shaft('first').front - steering.CHUCK_SIZES.shaft('first').gripLength - 2, 40, 0), quaternion }) })
    .filter((c) => !allowed.has(c.pair));
  // While the shaft turns (each 90 degree index), every clamp is fully open and neither screw touches it; and while a
  // clamp is opening or closing at all, its screw is off the shaft.
  const indexing = [], shaftPart = parts.find((p) => p.name === 'mat_steel_part_11');
  const shaftAt = (t) => JSON.stringify(STEERING_RIG.transform(state, poseAt(t), shaftPart));
  let turning = 0, openChecked = 0;
  for (let t = mill.start; t <= mill.end; t += 1 / 120) {
    const v = engine.channelAt(timeline, t, 'mill'), open = steering.clampOpenAt(v), turns = shaftAt(t) !== shaftAt(t + 1 / 240);
    if (turns) turning++;
    if (!turns && !(open > 1e-3)) continue;
    openChecked++;
    // (steering-wow-20261221: and no cutter or drill on the shaft while it turns)
    const hits = contactsAt(t).filter((c) => (/made-mill-screw/.test(c.pair) || (turns && /made-mill-(cutter|drill)/.test(c.pair))) && /mat_steel_part_11|made-mill-stock|made-mill-body/.test(c.pair));
    if (hits.length || (turns && open < 1 - 1e-6)) indexing.push({ t: +t.toFixed(4), v: +v.toFixed(4), open: +open.toFixed(4), turns, pairs: hits.map((c) => c.pair) });
  }
  // (steering-wow-20261221, the fix round; the reviewer's blocker: the tool's way back went through the finished shaft, which the
  // check above could not see, a cutting tool on its work being a working contact at any time) Outside its cut a turning tool
  // touches its work nowhere: every 1/100 s of the outside passes while it comes in or draws back (a pass is a unit of its
  // channel: it cuts from 0.2 to 0.8), with the insert's own mesh.
  const cornerAt = (t, name, lathe) => { // the insert's corner: along the work's axis and out from it, mm
    const frame = steering.MADE_FRAMES[lathe], from = frame.point(0, 0, 0), at = STEERING_RIG.transform(state, poseAt(t), parts.find((p) => p.name === name)).position.map((v, i) => (v - from[i]) / 0.006125);
    const along = at.reduce((sum, v, i) => sum + v * frame.u[i], 0);
    return { s: +along.toFixed(2), r: +Math.sqrt(Math.max(0, at.reduce((sum, v) => sum + v * v, 0) - along * along)).toFixed(2) };
  };
  const offWork = { checked: 'every 1/100 s of the outside passes outside their cuts', samples: 0, onShoulder: 0, passes: [], failures: [] };
  const PASSES = { 'made-lathe-shaft': { 2: { to: 12, r: 11 }, 3: { to: 44.064, r: 11 } }, 'made-lathe-cage': { 1: { to: 12, r: 31 }, 2: { to: 12, r: 24.129 } } };
  for (const [beat, channel, first, last, pair] of [['made-lathe-shaft', 'lathe', 3, 5, 'made-lathe-tool|made-shaft-stock'], ['made-lathe-cage', 'cage', 2, 4, 'made-cage-stock|made-cage-tool']]) {
    const at = timeline.beats.find((item) => item.id === beat);
    for (let t = at.start; t <= at.end; t += 0.01) {
      const v = engine.channelAt(timeline, t, channel), p = v - Math.floor(v);
      if (!(v > first && v < last) || (p > 0.199 && p < 0.801)) continue;
      offWork.samples++;
      if (!offWork.passes.includes(`${beat} ${Math.floor(v) - 1}`)) offWork.passes.push(`${beat} ${Math.floor(v) - 1}`);
      const hit = contactsAt(t).find((c) => c.pair === pair);
      if (!hit) continue;
      const shaft = beat === 'made-lathe-shaft', corner = cornerAt(t, shaft ? 'made-lathe-tool' : 'made-cage-tool', shaft ? 'shaft' : 'cage'), pass = PASSES[beat][Math.floor(v) - 1], bar = shaft ? 12.7 : 38.1;
      // still against the shoulder it has just cut to: at the pass's end, between the cut's radius and the uncut bar's
      if (p > 0.8 && Math.abs(corner.s - pass.to) < 0.02 && corner.r > pass.r - 0.01 && corner.r < bar) { offWork.onShoulder++; continue; }
      offWork.failures.push({ t: +t.toFixed(3), v: +v.toFixed(4), pair, triPairs: hit.triPairs, corner });
    }
  }
  // ... and its control: the same tool at the end of the second pass, its corner 3 mm on and 3 mm into the finished shaft (it must touch it).
  let passEnd = lathe.start; while (engine.channelAt(timeline, passEnd, 'lathe') < 4.8 && passEnd < lathe.end) passEnd += 0.001;
  const controlBack = contactsAt(passEnd, { name: 'made-lathe-tool', transform: (position, quaternion) => ({ position: position.map((v, i) => { const axis = SHAFT.point(44.064, 0, 0)[i]; return axis + (v - axis) * 0.6 + SHAFT.u[i] * 3 * 0.006125; }), quaternion }) }).filter((c) => c.pair === 'made-lathe-tool|made-shaft-stock');
  offWork.control = controlBack.length;
  const result = {
    schema: 'model-tour-clearance-made-v1', project: 'steering', tour: STEERING_TOUR.id, chapter: chapter.label, from, to,
    method: `The tour's rig (STEERING_RIG) and the renderer's clear rule over the "Fabrication" chapter, at every 1/${FPS} s and every channel and clear key (repeated poses skipped); source parts by their posed transforms, the chapter's generated parts by their places; every pair of shown parts (but two model parts rigid in one moving group) by BVH + exact triangle-triangle test (touching within 1e-10 units counts). Pass: no pair touches that did not touch at frame 0, except the listed working contacts (MADE_WORK).`,
    parts: parts.length, poses: rows.length, restContacts: restPairs.size,
    working: MADE_WORK.map((pair) => ({ pair, poses: touching.get(pair)?.poses || 0, first: touching.get(pair)?.first ?? null, last: touching.get(pair)?.last ?? null })),
    otherContacts: [...touching.entries()].filter(([pair]) => !MADE_WORK.includes(pair)).map(([pair, e]) => ({ pair, seated: restPairs.has(pair), ...e })),
    failures: failures.slice(0, 200), failureCount: failures.length,
    positiveControls: {
      torchOnBead: { at: +layTime.toFixed(3), newContacts: controlTorch.length, pairs: controlTorch.slice(0, 10).map((c) => c.pair) },
      mountTorchOnBead: { at: +mountTime.toFixed(3), newContacts: controlMountTorch.length, pairs: controlMountTorch.slice(0, 10).map((c) => c.pair) },
      toolOnChuck: { at: lathe.holdTime, newContacts: controlChuck.length, pairs: controlChuck.slice(0, 10).map((c) => c.pair) },
      rodOnTorch: { at: +layTime.toFixed(3), newContacts: controlRod.length, pairs: controlRod.slice(0, 10).map((c) => c.pair) },
      drillOnVBlock: { at: +drillTime.toFixed(3), newContacts: controlDrill.length, pairs: controlDrill.slice(0, 10).map((c) => c.pair) },
      toolOnLiveCentre: { at: lathe.holdTime, newContacts: controlCentre.length, pairs: controlCentre.slice(0, 10).map((c) => c.pair) },
      toolIntoLargeChuck: { at: lathe.holdTime, newContacts: controlBig.length, pairs: controlBig.slice(0, 10).map((c) => c.pair), hitsChuck: controlBig.some((c) => c.pair === 'made-lathe-chuck|made-lathe-tool') },
      toolInJawSweep: { at: lathe.holdTime, pairs: controlSwept.map((c) => c.pair), hitsEnvelope: controlSwept.some((c) => c.pair === 'swept:made-lathe-chuck|made-lathe-tool') },
      toolIntoLargeChuck2: { at: +faceTime.toFixed(3), newContacts: controlBig2.length, pairs: controlBig2.slice(0, 10).map((c) => c.pair), hitsChuck: controlBig2.some((c) => c.pair === 'made-lathe-chuck-2|made-lathe-drill-2') },
    },
    sweptChucks: { method: 'each lathe chuck\'s envelope (body, nose and stepped jaws revolved through a full turn) against every other shown solid part but the work it grips, and against every chip (each copy as drawn), at every checked pose where the chuck is shown', posesWithAChuck: swept.poses,
      pairs: Object.fromEntries(swept.pairs), failures: swept.failures, chipPoses: swept.chipPoses, chipsChecked: swept.chipsChecked, chipFailures: swept.chipFailures },
    notSolid: [...MADE_NOT_SOLID],
    screwsOffWhileIndexing: { checked: 'every 1/120 s of the mill beat where the shaft turns or a clamp is open at all', samplesTurning: turning, samplesChecked: openChecked, failures: indexing.slice(0, 20), count: indexing.length },
    toolOffWork: { ...offWork, failures: offWork.failures.slice(0, 20), count: offWork.failures.length },
    pass: failures.length === 0 && offWork.failures.length === 0 && offWork.samples > 0 && offWork.control > 0 && controlTorch.length > 0 && controlMountTorch.length > 0 && controlChuck.length > 0 && controlRod.length > 0 && controlDrill.length > 0 && controlCentre.length > 0 && indexing.length === 0 && turning > 0
      && controlBig.some((c) => c.pair === 'made-lathe-chuck|made-lathe-tool') && controlBig2.some((c) => c.pair === 'made-lathe-chuck-2|made-lathe-drill-2')
      && controlSwept.some((c) => c.pair === 'swept:made-lathe-chuck|made-lathe-tool') && swept.poses > 0 && swept.pairs.size === 0 && swept.chipsChecked > 0 && swept.chipFailures.length === 0,
    perPose: rows, seconds: (Date.now() - T0) / 1000,
  };
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, 'clearance-made-steering.json'), JSON.stringify(result, null, 1));
  console.log(JSON.stringify({ poses: result.poses, pass: result.pass, failureCount: failures.length, firstFailures: failures.slice(0, 12), working: result.working, otherContacts: result.otherContacts,
    positiveControls: result.positiveControls, screwsOffWhileIndexing: result.screwsOffWhileIndexing, toolOffWork: result.toolOffWork, sweptChucks: result.sweptChucks, seconds: result.seconds }, null, 1));
  process.exitCode = result.pass ? 0 : 1;
}

// ---------------------------------------------------------------- the vine robot's new tour (--vine)
// Working contacts: what a part does its work on, or is held by.
const VINE_WORK = new Set([
  // the sheets on their slats, the pieces in the sheet they are cut from (the brackets, nested, never touch each other)
  ['cut-machine-slats/wj-slats-body', 'cut-sheet'], ['cut-machine-slats/wj-slats-body', 'cut-piece'], ['cut-piece', 'cut-sheet'],
  ['cut-machine-slats/wj-slats-body', 'steel-sheet'], ...[1, 2, 3].flatMap((k) => [['cut-machine-slats/wj-slats-body', `steel-piece-${k}`], [`steel-piece-${k}`, 'steel-sheet']]),
  // the clamps on the margins of their sheets, each foot round the slat it stands on
  ...['cut', 'steel'].flatMap((name) => [[`${name}-clamps`, `${name}-sheet`], ['cut-machine-slats/wj-slats-body', `${name}-clamps`]]),
  // the inner sheets sealed to their loop; the bamboo on the tube, the strips over
  // the rods and sealed to the tube; both bodies on the sealer's cloth and over its edge, and its arm on them while it presses
  // (cloth against a tool, so contact is the work itself: how far it goes in, on its way there, pressed and on its way off, is measured by
  // model-tour-vine-bamboo.test.mjs: 0.35 mm at the most, and 1.2 mm beside the bar's edge for the instant in which it comes down)
  ['tour-chamber', 'tour-chamber-sheets'], ['tour-chamber', 'tour-sealer-base'],
  ['tour-bamboo', 'tour-bamboo-rods'], ['tour-bamboo-rods', 'tour-bamboo-strips'], ['tour-bamboo', 'tour-bamboo-strips'], ['tour-bamboo-strips', 'tour-sealer-base'],
  ['tour-bamboo', 'tour-sealer-base'], ['tour-bamboo-strips', 'tour-sealer-arm'], ['tour-chamber', 'tour-sealer-arm'], ['tour-chamber-sheets', 'tour-sealer-arm'],
].map((pair) => pair.sort().join('|')));
// And the robot's own beats: the bodies on the outlet with their strips and spool (each what holds it, what it is sewn to or lies in), the lid's
// joint cut open, the air line's ends on the lid and through the wall.
for (const pair of [
  // the bodies on what they are drawn over, the clear band that holds one, the screws in the two blue converters' flanges
  ['tour-reel-round', 'mat_aero_part_5'], ['tour-reel-round', 'outlet_band'], ['tour-reel-chamber', 'tour-reel-chamber-converter'], ['tour-reel-chamber', 'tour-reel-chamber-band'],
  ['converter_screws', 'tour-reel-chamber-converter'], ['converter_screws', 'tour-reel-bamboo-converter'],
  // one film drawn as two parts, where the second takes over from the first
  ['tour-reel-flat-round', 'tour-reel-round'], ['tour-reel-chamber', 'tour-reel-flat-chamber'], ['tour-reel-bamboo', 'tour-reel-bamboo-tape'],
  // the strip sewn to each body's inner end
  ['tour-reel-flat-round', 'tour-reel-strip-round'], ['tour-reel-round', 'tour-reel-strip-round'], ['tour-reel-flat-chamber', 'tour-reel-strip-chamber'], ['tour-reel-chamber', 'tour-reel-strip-chamber'], ['tour-reel-bamboo-tape', 'tour-reel-strip-bamboo'], ['tour-reel-bamboo', 'tour-reel-strip-bamboo'],
  // the rods on the tube under the cloth that holds them, on the body and folded into the tape
  ['tour-reel-bamboo', 'tour-reel-bamboo-rods'], ['tour-reel-bamboo-cloth', 'tour-reel-bamboo-rods'], ['tour-reel-bamboo', 'tour-reel-bamboo-cloth'], ['tour-reel-bamboo-tape', 'tour-reel-bamboo-rods'], ['tour-reel-bamboo-cloth', 'tour-reel-bamboo-tape'],
  // (the round body where it takes the cover's own short end's place, and gives it back: the one over the other)
  ['Functional vine — growing outer wall, rolling tip, inner retu', 'tour-reel-round'], ['outlet_tube_end', 'tour-reel-round'],
  // the joint: the threads in the mount, the pail's edge in its groove, the washers under the heads, the gasket in both parts' ridges
  ['joint-mount', 'joint-screw-1'], ['joint-mount', 'joint-rim'], ['joint-screw-1', 'joint-washers-1'], ['joint-screw-2', 'joint-washers-2'], ['joint-gasket', 'joint-lid'], ['joint-gasket', 'joint-mount'],
  ['joint-gasket', 'joint-rim'],
  // (the block is a slice of the robot's own lid edge and stays there: each of its parts lies in the robot's, which is not in the picture while the block is looked at)
  ...['joint-lid', 'joint-mount', 'joint-rim', 'joint-gasket', 'joint-screw-1', 'joint-screw-2', 'joint-washers-1', 'joint-washers-2'].flatMap((part) => ['mat_printed_part_36', 'mat_rubber_part_2', 'lid_screws', 'mat_aero_part_4', 'lid_mount_lower', 'mat_glass_part_0'].map((own) => [part, own])),
  // (the second screw stands whole in the block, behind the cut: its hole is not drawn, as none of it can be seen)
  ['joint-lid', 'joint-screw-2'], ['joint-mount', 'joint-screw-2'], ['joint-gasket', 'joint-screw-2'],
  // the plate that was cut, standing where the model's own stands, on the pail's wall, until that takes its place
  ['cut-piece', 'mat_glass_part_0'],
  // the air line: the readout's arch stands on the lid, the two ports go through the pail's wall
  ['air-robot-end', 'mat_printed_part_36'], ['air-robot-end', 'mat_glass_part_0'],
]) VINE_WORK.add(pair.sort().join('|'));
// Water, light and spray (not solid), and the slugs, which fall in the shader.
const VINE_NOT_SOLID = /^(cut|steel)-(film|line|water|jet|under|spray|splash|slugs)$/;
// The machine's own nodes stand on each other.
const VINE_TOGETHER = [/^cut-machine-/];
// { at (beat id and seconds), part (moved), shift (source units), hits (a part it must then touch) }
const VINE_CONTROLS = [
  { beat: 'result', time: 4.6, part: 'mat_printed_part_36', shift: [0, 0, 0.3], hits: 'mat_dark_part_0' },
  { beat: 'result', time: 4.6, part: 'mat_aero_part_3', shift: [0, 0.5, 0], hits: 'mat_glass_part_0' },
  { beat: 'waterjet', time: 4, part: 'cut-machine-head', shift: [0, 0, -0.03], hits: 'cut-sheet' },
  { beat: 'waterjet', time: 8.45, part: 'cut-machine-head', shift: [0, 0, -0.03], hits: 'steel-sheet' },
  { beat: 'waterjet', time: 12.4, part: 'steel-piece-3', shift: [0, 0, -0.106], hits: 'steel-piece-2' },
  // (a clamp moved in from the edge to where the head cuts: the head runs into it)
  { beat: 'waterjet', time: 4, part: 'cut-clamps', shift: [0.36, -0.17, 0], hits: 'cut-machine-head/wj-head-body' },
  { beat: 'three-chamber', time: 4.5, part: 'tour-chamber', shift: [0, 0, 0.02], hits: 'tour-sealer-arm' },
  { beat: 'bamboo', time: 4.4, part: 'tour-bamboo-rods', shift: [0, 0.2, 0], hits: 'tour-sealer-base' },
  { beat: 'spool', time: 0.6, part: 'tour-reel-strip-round', shift: [0, -0.05, 0], hits: 'mat_aero_part_2' },
  { beat: 'gasket', time: 4.7, part: 'joint-lid', shift: [0, 0, -0.03], hits: 'joint-mount' },
  { beat: 'air', time: 6, part: 'air-robot-end', shift: [0, 0.06, 0], hits: 'mat_dark_part_0' },
  { beat: 'bodies', time: 4.4, part: 'tour-reel-bamboo-tape', shift: [0, 0, 0.42], hits: 'mat_printed_part_35' },
  { beat: 'assembly', time: 4.0, part: 'mat_aero_part_3', shift: [0, 0.5, 0], hits: 'mat_glass_part_0' },
];
async function vineMode() {
  const T0 = Date.now(), FPS = Math.max(1, Number(arg('--fps', '30'))), ONE = arg('--beat', null);
  OUT = path.resolve(arg('--out', path.join(TREE, '..', 'clearance-vine')));
  if (process.argv.includes('--phone')) globalThis.matchMedia = () => ({ matches: true });
  const load = (file) => import(pathToFileURL(path.join(TREE, file)).href), runtime = await load('studio-motion-runtime.js'), engine = await load('project-model-tour-20261221.js');
  // (--tour <file>: another tour on the same package, a sample's, with its own working contacts and shifts, CLEARANCE = { work, controls })
  const { TOUR, CLEARANCE = null } = await load(arg('--tour', 'project-model-tour-vineRobot-20261223.js')), rig = TOUR.rig, timeline = engine.buildTimeline(TOUR);
  const dir = path.join(TREE, 'assets/studio-motion/vine-robot-20261223'), m = JSON.parse(fs.readFileSync(path.join(dir, '..', JSON.parse(fs.readFileSync(path.join(TREE, 'tools/vine-robot-20261223/current.json'), 'utf8')).manifest), 'utf8'));
  // (its buffers' addresses are from the manifest's own folder)
  const unzip = (file) => { const raw = zlib.gunzipSync(fs.readFileSync(path.join(dir, file))); return raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength); };
  const geometry = unzip(m.buffers.geometry.url), initial = m.buffers.initialMotion ? unzip(m.buffers.initialMotion.url) : null, parts = [];
  for (const n of m.nodes) {
    const local = Float64Array.from(runtime.readBufferView(geometry, n.geometry.position)), idx = runtime.readBufferView(geometry, n.geometry.index), track = n.initialTracks?.deformationPosition;
    if (track && initial) local.set(runtime.sampleLinear({ array: runtime.readBufferView(initial, track), frameMap: track.frameMap ? runtime.readBufferView(initial, track.frameMap) : null,
      elementMap: track.elementMap ? runtime.readBufferView(initial, track.elementMap) : null, itemSize: track.itemSize || 3, valuesPerFrame: track.valuesPerFrame }, local.length, runtime.sampleSpan(0, 1), new Float32Array(local.length)));
    parts.push({ name: n.name, position: [0, 0, 0], quaternion: [0, 0, 0, 1], local, idx, nT: idx.length / 3, wpos: new Float64Array(local.length), placed: '' });
  }
  for (const spec of rig.procedural) {
    if (VINE_NOT_SOLID.test(spec.name) || (spec.instances && !spec.instancesAt) || spec.solid === false) continue;
    // (many of one part, the bamboo's rods: one mesh of them all, each where the renderer's matrix puts it; those not out yet at a point)
    if (spec.instances) {
      const one = spec.build(), N = one.position.length / 3, idx = new Uint32Array(spec.instances * one.index.length), matrices = new Float32Array(16 * spec.instances);
      for (let k = 0; k < spec.instances; k++) for (let i = 0; i < one.index.length; i++) idx[k * one.index.length + i] = k * N + one.index[i];
      const positions = (pose, out) => { const count = spec.instancesAt(pose, matrices, null); out.fill(0); for (let k = 0; k < spec.instances; k++) { const m = 16 * Math.min(k, count - 1); if (count) for (let v = 0; v < N; v++) for (let c = 0; c < 3; c++) out[3 * (k * N + v) + c] = k < count ? matrices[m + c] * one.position[3 * v] + matrices[m + 4 + c] * one.position[3 * v + 1] + matrices[m + 8 + c] * one.position[3 * v + 2] + matrices[m + 12 + c] : matrices[m + 12 + c]; } return out; };
      parts.push({ name: spec.name, spec: { vertices: spec.instances * N, changed: spec.changed, positions }, idx, nT: idx.length / 3, local: null, dynamic: true, wpos: null, placed: '' });
      continue;
    }
    const built = spec.build?.(), idx = built ? built.index : spec.index(), local = built ? Float64Array.from(built.position) : null;
    parts.push({ name: spec.name, spec, idx, nT: idx.length / 3, local, dynamic: !built, wpos: local ? new Float64Array(local.length) : null, placed: '' });
  }
  const kits = TOUR.assets ? await loadKits({ TOUR }) : { parts: [], live: null }; parts.push(...kits.parts);
  const state = rig.prepare(m), channelsAt = (t) => Object.fromEntries(rig.channels.map((name) => [name, engine.channelAt(timeline, t, name)]));
  const setPoints = (p, key, write) => { if (key === p.placed) return; write(); if (p.bvh) refit(p); else { p.pos = p.wpos; buildBVH(p); } p.placed = key; p.stamp = (p.stamp || 0) + 1; };
  const place = (t, extra = null) => {
    const pose = Object.assign(rig.pose(state, { wheel: 0, channels: channelsAt(t), t, channelsAt, assets: kits.live }), { assets: kits.live }), exploded = engine.explodeAt(timeline, t), shown = [];
    for (const p of parts) {
      const at = rig.transform(state, pose, p);
      if (!at || at.visible === false || at.opacity <= 0.02 || at.fade?.presence <= 0.02) continue;
      let position = at.position;
      const moved = exploded && engine.explodeOffset(exploded, p.name);
      if (moved) position = position.map((v, c) => v + moved[c]);
      if (extra?.part === p.name) position = position.map((v, c) => v + extra.shift[c]);
      if (p.kit) {
        const w = kits.matrix({ ...at, position }, p);
        setPoints(p, w.join(), () => { for (let v = 0; v < p.src.length; v += 3) for (let c = 0; c < 3; c++) p.wpos[v + c] = w[c] * p.src[v] + w[4 + c] * p.src[v + 1] + w[8 + c] * p.src[v + 2] + w[12 + c]; });
      } else {
        if (p.dynamic) {
          const signature = `${p.spec.changed(pose)}`;
          if (signature !== p.signature) { p.signature = signature; p.local = Float64Array.from(p.spec.positions(pose, new Float32Array(p.spec.vertices * 3))); p.wpos ||= new Float64Array(p.local.length); p.bvh = null; p.placed = ''; }
        }
        const [kx, ky, kz] = at.scale || [1, 1, 1];
        setPoints(p, `${position}|${at.quaternion}|${kx},${ky},${kz}`, () => { for (let v = 0; v < p.local.length; v += 3) { rotQ(at.quaternion, p.local[v] * kx, p.local[v + 1] * ky, p.local[v + 2] * kz, p.wpos, v); for (let c = 0; c < 3; c++) p.wpos[v + c] += position[c]; } });
      }
      shown.push(p);
    }
    return shown;
  };
  const known = new Map(); // (a pair neither of whose parts has moved since is not tested again)
  const contactsAt = (t, extra) => {
    const shown = place(t, extra), out = [];
    for (let i = 0; i < shown.length; i++) for (let j = i + 1; j < shown.length; j++) {
      const A = shown[i], B = shown[j], a = A.label || A.name, b = B.label || B.name;
      if (A.name === B.name || VINE_TOGETHER.some((own) => own.test(A.name) && own.test(B.name))) continue;
      const pair = [a, b].sort().join('|'), stamp = `${A.stamp}|${B.stamp}`, last = known.get(pair);
      const tri = last?.stamp === stamp ? last.tri : collide(A, B).triPairs;
      known.set(pair, { stamp, tri });
      if (tri) out.push({ pair, triPairs: tri });
    }
    return out;
  };
  const rest = new Set(contactsAt(0).map((c) => c.pair)), working = new Set(CLEARANCE ? CLEARANCE.work.map((pair) => [...pair].sort().join('|')) : VINE_WORK), allowed = (pair) => rest.has(pair) || working.has(pair);
  const beats = timeline.beats.filter((beat) => !ONE || beat.id === ONE), times = new Set();
  for (const { start, end } of beats) { for (let t = start; t < end - 1e-9; t += 1 / FPS) times.add(+(t + 1e-6).toFixed(6)); for (const keys of [...Object.values(timeline.channels), ...Object.values(timeline.explode?.tracks || {})]) for (const [t] of keys) if (t >= start && t < end) times.add(+(t + 1e-6).toFixed(6)); }
  const failures = [], touching = new Map(); let poses = 0;
  for (const t of [...times].sort((a, b) => a - b)) {
    poses += 1;
    for (const c of contactsAt(engine.cutTime(timeline, t))) { touching.set(c.pair, (touching.get(c.pair) || 0) + 1); if (!allowed(c.pair)) failures.push({ beat: timeline.beats[engine.beatIndexAt(timeline, t)].id, time: +(t - timeline.beats[engine.beatIndexAt(timeline, t)].start).toFixed(3), ...c }); }
  }
  const controls = (CLEARANCE?.controls || VINE_CONTROLS).filter(({ beat }) => beats.some(({ id }) => id === beat)).map((control) => {
    const hits = contactsAt(timeline.beats.find(({ id }) => id === control.beat).start + control.time, control).filter((c) => !allowed(c.pair) || c.pair.includes(control.hits));
    return { ...control, seen: hits.some(({ pair }) => pair.includes(control.part) && pair.includes(control.hits)) };
  });
  const byPair = new Map(); for (const { pair, beat, time } of failures) { const key = `${beat}: ${pair}`, at = byPair.get(key) || { from: time, to: time, poses: 0 }; at.to = time; at.poses += 1; byPair.set(key, at); }
  const result = { schema: 'model-tour-clearance-vine-v1', tour: TOUR.id, beats: beats.map(({ id }) => id), poses, parts: parts.length, restContacts: rest.size, working: [...touching].filter(([pair]) => !rest.has(pair) && working.has(pair)).map(([pair, count]) => ({ pair, poses: count })),
    failureCount: failures.length, failures: Object.fromEntries(byPair), controls, pass: !failures.length && controls.length > 0 && controls.every(({ seen }) => seen), seconds: (Date.now() - T0) / 1000 };
  fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, 'clearance-vine.json'), JSON.stringify(result, null, 1));
  console.log(JSON.stringify(result, null, 1));
  process.exitCode = result.pass ? 0 : 1;
}

(async () => {
  if (process.argv.includes('--vine')) { await vineMode(); return; }
  if (process.argv.includes('--rig')) { await rigMode(); return; }
  if (process.argv.includes('--made') || process.argv.includes('--fatigue') || process.argv.includes('--beat') || process.argv.includes('--kits')) { await madeMode(); return; }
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
