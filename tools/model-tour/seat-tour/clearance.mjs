// The Mk.7 seat's tour, part against part: at every tenth of a second in which something moves, nothing may run into anything else, but for what
// lies on something (FINE says what, how deep and why).
//   node tools/model-tour/seat-tour/clearance.mjs [--step 0.1] [--beats cutting,bending] [--control]
// Triangle against triangle, in millimetres: how far the one that goes less far through the other goes through it. The sheet, the straps and the
// waste are taken in the shape they have at that moment. A part that is fading in or out counts as long as it is more than a third there. What the
// finished seat's parts have in common while they stand still is tools/seat-mk7-20261224/check.mjs's; here a pair of them is looked at only
// while the way between the two changes.
// --control: puts things where they must be heard of (the clamp bar 6 mm lower, the torch 12 mm lower, the seat 9 mm lower, a strap
// 8 mm aside) and fails if they are not.
import { MM, parts, placeOf, poseAt, RIG, shape, timeline } from './stage.mjs';

const option = (name, other) => { const k = process.argv.indexOf(`--${name}`); return k > 0 ? process.argv[k + 1] : other; }, has = (name) => process.argv.includes(`--${name}`);
const STEP = Number(option('step', 0.1)), BEATS = option('beats', '').split(',').filter(Boolean), CONTROL = has('control');
// Touching on purpose: [group or name, group or name, deepest in mm, why]. Everything else: 0.35 mm.
export const LEAST = 0.35;
export const FINE = [
  ['tour-sparks', '*', 99, 'light'], ['tour-point', '*', 99, 'light'], ['tour-point-rim', '*', 99, 'light'], ['plasma-slot-dark', '*', 99, 'the dark of the slot, a strip in it'],
  ['plasma-sheet', 'plasma-sheet', 99, 'the waste and the metal still in the slot are one sheet'], ['plasma-sheet', 'fold', 99, 'the blank and the sheet it is cut from share the cut\'s edge'],
  ['plasma-sheet', 'plasma', 0.6, 'the sheet lies on the slats and under its hold-downs'], ['fold', 'plasma', 0.6, 'the same'], ['fold', 'fold', 99, 'one sheet'], ['fold', 'bender', 0.6, 'the sheet between bed, bar and leaf'],
  ['plasma', 'plasma', 99, 'one machine'], ['bender', 'bender', 99, 'one machine'],
  ['pads', 'strips', 3.5, 'a pad\'s back lies in the strips\' loops'], ['pads', 'pads', 3, 'two soft pads meet at a bend'], ['pads', 'seat', 1.6, 'a soft pad pressed on the sheet'], ['pads', 'edging', 4, 'a soft pad reaches over the edging'], ['pads', 'screws', 3.5, 'a pad lies on the screws\' heads'], ['pads', 'hip-bead', 3, 'a pad lies on the joint'],
  ['edging', 'seat', 2, 'the edging grips the sheet'], ['edging', 'edging', 2.5, 'two pieces of edging meet'], ['edging', 'hip-bead', 3, 'the edging runs over the joint'], ['strips', 'seat', 0.6, 'tape stuck on the sheet'],
  ['screws', 'seat', 0.6, 'a screw in its hole'], ['screws', 'frame', 99, 'a screw in its thread'], ['seat', 'frame', 0.5, 'the seat on its plate and tabs'], ['seat', 'hip-bead', 99, 'one piece'], ['frame', 'frame', 99, 'one frame'],
  ['straps', 'edging', 1.2, 'a strap lies on the edging of its opening'],
];
const FAMILY = (group = '') => group.replace(/^(pad)-.*/, 'pads').replace(/^(edging|strips|screws|frame)-.*/, '$1').replace(/^belt-.*|^buckle$/, 'harness');
const MOVES = new Set(['seat', 'hip-bead', 'pads', 'edging', 'strips', 'screws', 'frame']); // (the package's own families: a pair is looked at only while the way between them changes)
const fits = (pattern, part) => pattern === '*' || pattern === FAMILY(part.group) || pattern === part.name;
export const allowed = (a, b) => FINE.reduce((deep, [x, y, by]) => ((fits(x, a) && fits(y, b)) || (fits(x, b) && fits(y, a)) ? Math.max(deep, by) : deep), LEAST);

// ---- boxes round triangles, in a part's own axes ----
function tree(position, index) {
  const n = index.length / 3, low = new Float32Array(3 * n), high = new Float32Array(3 * n), middle = new Float32Array(3 * n), order = new Uint32Array(n).map((_, i) => i), box = [], kids = [];
  for (let t = 0; t < n; t++) for (let c = 0; c < 3; c++) { const a = position[3 * index[3 * t] + c], b = position[3 * index[3 * t + 1] + c], d = position[3 * index[3 * t + 2] + c]; low[3 * t + c] = Math.min(a, b, d); high[3 * t + c] = Math.max(a, b, d); middle[3 * t + c] = low[3 * t + c] + high[3 * t + c]; }
  const build = (from, to) => {
    const id = kids.length / 2, b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; kids.push(0, 0);
    for (let i = from; i < to; i++) for (let c = 0; c < 3; c++) { b[c] = Math.min(b[c], low[3 * order[i] + c]); b[3 + c] = Math.max(b[3 + c], high[3 * order[i] + c]); }
    for (let c = 0; c < 6; c++) box[6 * id + c] = b[c];
    if (to - from <= 6) { kids[2 * id] = -1 - from; kids[2 * id + 1] = to; return id; }
    const size = [0, 1, 2].map((c) => b[3 + c] - b[c]), axis = size.indexOf(Math.max(...size)), half = (from + to) >> 1;
    order.subarray(from, to).sort((s, t) => middle[3 * s + axis] - middle[3 * t + axis]);
    kids[2 * id] = build(from, half); kids[2 * id + 1] = build(half, to); return id;
  };
  build(0, n); return { box: Float32Array.from(box), kids, order };
}
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const turn = ([x, y, z, w], [a, b, c]) => { const u = 2 * (y * c - z * b), v = 2 * (z * a - x * c), t = 2 * (x * b - y * a); return [a + w * u + y * t - z * v, b + w * v + z * u - x * t, c + w * t + x * v - y * u]; };
function crossed(T, S) {
  const plane = (A) => { const n = cross(sub(A[1], A[0]), sub(A[2], A[0])), l = Math.hypot(...n); return l < 1e-14 ? null : { n, l, a: A[0] }; }, s = plane(S), t = plane(T); if (!s || !t) return 0;
  const off = (P, { n, l, a }) => P.map((p) => dot(n, sub(p, a)) / l), dT = off(T, s), dS = off(S, t), deep = (d) => Math.min(Math.max(...d), -Math.min(...d)), reach = Math.min(deep(dT), deep(dS)); if (!(reach > 0)) return 0;
  const inside = (x, A, n) => [0, 1, 2].every((k) => dot(n, cross(sub(A[(k + 1) % 3], A[k]), sub(x, A[k]))) >= 0);
  const pierced = (P, d, A, { n }) => [0, 1, 2].some((k) => { const a = d[k], b = d[(k + 1) % 3]; if (a * b > 0 || a === b) return false; const w = a / (a - b), q = P[(k + 1) % 3]; return inside([0, 1, 2].map((c) => P[k][c] + w * (q[c] - P[k][c])), A, n); });
  return pierced(T, dT, S, s) || pierced(S, dS, T, t) ? reach : 0;
}
// The deepest crossing of two placed parts, mm.
export function crossing(A, B) {
  const back = [-B.quaternion[0], -B.quaternion[1], -B.quaternion[2], B.quaternion[3]], o = turn(back, sub(A.position, B.position)), axes = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((e) => turn(back, turn(A.quaternion, e)));
  const move = (x, y, z) => [0, 1, 2].map((c) => o[c] + axes[0][c] * x + axes[1][c] * y + axes[2][c] * z), boxes = new Map(), X = A.tree.box, Y = B.tree.box;
  const boxA = (i) => { let b = boxes.get(i); if (!b) { const k = 6 * i, m = move((X[k] + X[k + 3]) / 2, (X[k + 1] + X[k + 4]) / 2, (X[k + 2] + X[k + 5]) / 2), h = [0, 1, 2].map((c) => (Math.abs(axes[0][c]) * (X[k + 3] - X[k]) + Math.abs(axes[1][c]) * (X[k + 4] - X[k + 1]) + Math.abs(axes[2][c]) * (X[k + 5] - X[k + 2])) / 2); b = [m[0] - h[0], m[1] - h[1], m[2] - h[2], m[0] + h[0], m[1] + h[1], m[2] + h[2]]; boxes.set(i, b); } return b; };
  const corners = (P, t, moved) => [0, 1, 2].map((k) => { const v = 3 * P.part.index[3 * t + k], p = P.part.position; return moved ? move(p[v], p[v + 1], p[v + 2]) : [p[v], p[v + 1], p[v + 2]]; });
  const stack = [0, 0]; let deep = 0, where = null;
  while (stack.length) {
    const j = stack.pop(), i = stack.pop(), a = boxA(i), k = 6 * j;
    if (a[0] > Y[k + 3] || Y[k] > a[3] || a[1] > Y[k + 4] || Y[k + 1] > a[4] || a[2] > Y[k + 5] || Y[k + 2] > a[5]) continue;
    const ka = A.tree.kids[2 * i], kb = B.tree.kids[2 * j];
    if (ka >= 0 && (kb < 0 || a[3] - a[0] + a[4] - a[1] + a[5] - a[2] > Y[k + 3] - Y[k] + Y[k + 4] - Y[k + 1] + Y[k + 5] - Y[k + 2])) { stack.push(ka, j, A.tree.kids[2 * i + 1], j); continue; }
    if (kb >= 0) { stack.push(i, kb, i, B.tree.kids[2 * j + 1]); continue; }
    for (let s = -1 - ka; s < A.tree.kids[2 * i + 1]; s++) { const T = corners(A, A.tree.order[s], true); for (let t = -1 - kb; t < B.tree.kids[2 * j + 1]; t++) { const by = crossed(T, corners(B, B.tree.order[t], false)); if (by > deep) { deep = by; where = turn(B.quaternion, T[0]).map((v, c) => (v + B.position[c]) / MM); } } }
  }
  return { deep: deep / MM, where };
}
const trees = new Map();
export const treeOf = (part) => { if (!trees.has(part) || part.moved) { trees.set(part, tree(part.position, part.index)); part.moved = false; } return trees.get(part); };
// Everything that crosses at a time: [name, name, mm, where]. `change` puts a part somewhere else first.
export function contacts(t, change = null, { still = false } = {}) {
  const pose = poseAt(t), next = poseAt(t + STEP); shape(pose);
  const there = parts.flatMap((part) => {
    const at = placeOf(pose, part); if (!at || (at.opacity ?? 1) < 0.34 || (at.fade?.presence ?? 1) < 0.34 || FAMILY(part.group) === 'harness' || part.group === 'frame-sides') return [];
    const then = placeOf(next, part), way = then ? then.position.map((v, c) => v - at.position[c]) : [0, 0, 0], placed = { part, tree: treeOf(part), position: at.position, quaternion: at.quaternion, way };
    change?.(placed); return [placed];
  }), out = [];
  for (let i = 0; i < there.length; i++) for (let j = i + 1; j < there.length; j++) {
    const A = there[i], B = there[j], most = allowed(A.part, B.part); if (most >= 99) continue;
    if (!still && !change && MOVES.has(FAMILY(A.part.group)) && MOVES.has(FAMILY(B.part.group)) && Math.hypot(...A.way.map((v, c) => v - B.way[c])) < 1e-7) continue;
    const { deep, where } = crossing(A, B); if (deep > most) out.push([A.part.name, B.part.name, deep, where]);
  }
  return out;
}
if (process.argv[1]?.endsWith('clearance.mjs')) {
  if (CONTROL) {
    const moved = (by, ...names) => (at) => { if (names.some((name) => (typeof name === 'string' ? at.part.name === name : name(at.part)))) at.position = at.position.map((v, c) => v + by[c] * MM); }, mid = (id, at) => timeline.beats.find((b) => b.id === id).start + at;
    const cases = [['the clamp bar 6 mm lower', mid('bending', 5), moved([0, 0, -6], 'bender-bar-long'), 'bender-bar-long'], ['the torch 12 mm lower', mid('cutting', 3), moved([0, 0, -12], 'plasma-torch'), 'plasma-torch'],
      ['the seat 9 mm lower on its plate', mid('mounting', 5.3), moved([0, 0, -9], 'Seat sheet'), 'Seat sheet'], ['a strap 8 mm back', mid('belts', 8), moved([8, 0, 0], 'tour-strap-left'), 'tour-strap-left']];
    let silent = 0; for (const [what, t, change, name] of cases) { const before = new Set(contacts(t, () => {}).map(([a, b]) => `${a}|${b}`)), heard = contacts(t, change).filter(([a, b]) => (a === name || b === name) && !before.has(`${a}|${b}`)); console.log(heard.length ? 'heard' : 'NOT HEARD', what, heard.slice(0, 2).map(([a, b, d]) => `${a} / ${b} ${d.toFixed(1)} mm`).join('; ')); if (!heard.length) silent++; }
    process.exit(silent ? 1 : 0);
  }
  const worst = new Map(); let poses = 0, last = '';
  for (const beat of timeline.beats) { if (BEATS.length && !BEATS.includes(beat.id)) continue; for (let t = beat.start; t < beat.end - 1e-6; t += STEP) {
    const key = poseAt(t).key.split('|')[0]; if (key === last) continue; last = key; poses++; // (a pose looked at already)
    for (const [a, b, deep, where] of contacts(t)) { const pair = `${beat.id}: ${a} / ${b}`, was = worst.get(pair) || { deep: 0, from: t }; worst.set(pair, { ...was, to: t, ...(deep > was.deep ? { deep, where, at: t } : {}), from: was.from }); }
  } }
  for (const [key, w] of [...worst].sort((a, b) => b[1].deep - a[1].deep)) { const start = timeline.beats.find((b) => key.startsWith(`${b.id}:`)).start; console.log(`${w.deep.toFixed(2)} mm  ${key}  ${(w.from - start).toFixed(1)}..${(w.to - start).toFixed(1)} s, deepest ${(w.at - start).toFixed(1)} s at ${w.where.map((v) => v.toFixed(0))}`); }
  console.log(`${poses} poses, ${worst.size} pairs too deep`); process.exitCode = worst.size ? 1 : 0;
}
