// One zone: every solid thinned, what nobody sees taken out, a place in the light map for the large faces, sample points for all the others.
import { KIND, layout } from './lib.mjs'; import { solids, thinSolid, NEAR, WIDE, FAR, TUBE, LETTER, SOFT } from './thin.mjs'; import { Tree, eyesFor, visible, views } from './seen.mjs'; import { chartsOf, pack } from './charts.mjs';
const SMALL = { ...TUBE, tol: .002, row: .003 }, STAND = { jacket: { tol: .004, row: .008, least: 4, most: 28, plain: .01 } };      // light copies: letters of a few centimetres, and the round stand that shows as soon as one comes in
const CLOSE = { ...NEAR, tol: .0005, row: .0006 }, close = (id, b) => { const p = layout.items.find((i) => i.id === id)?.play; if (!p) return false; const e = [...p.stand, p.eye || 1.65], q = [0, 1, 2].map((k) => Math.max(b[k] - e[k], e[k] - b[k + 3], 0)); return Math.hypot(...q) < 1; };      // what stands before the player: dials, wheels, levers
// Away from the entrance there is room for rounder letters and edges of signs (the clock over the mould, the cloud): one stands a metre from them.
const ROUNDER = new Set(['workshop', 'robots', 'pool', 'music']), LETTER2 = { ...LETTER, tol: .0007, row: .0006, least: 8, most: 20 }, TUBE2 = { ...TUBE, row: .0014 };
export const LEVEL = { sign: WIDE, 'sign-phone': WIDE, 'room-ceiling': WIDE, 'room-walls': WIDE }, SHINE = new Set(['neon', 'glow', 'screen', 'glass', 'beam']);
const CEILING = { 'room-ceiling': .3, 'room-walls': .45, 'room-floor': 1 };

// edges longer than `step` are halved, the same way for both triangles at an edge: light that sits at the corners needs corners
export function divide(s, step) {
  for (let turn = 0; turn < 6; turn++) {
    const n = s.P.length / 9; let more = false; const P = [], N = [], uv = s.uv ? [] : undefined, src = [];
    for (let t = 0; t < n; t++) {
      const v = [0, 1, 2].map((c) => ({ p: s.P.slice(9 * t + 3 * c, 9 * t + 3 * c + 3), n: s.N.slice(9 * t + 3 * c, 9 * t + 3 * c + 3), u: s.uv && s.uv.slice(6 * t + 2 * c, 6 * t + 2 * c + 2) })), L = [0, 1, 2].map((c) => Math.hypot(...[0, 1, 2].map((k) => v[c].p[k] - v[(c + 1) % 3].p[k]))), long = L.map((x) => x > step);
      const mid = (a, b) => { const m = v[a].n.map((x, k) => x + v[b].n[k]), l = Math.hypot(...m) || 1; return { p: v[a].p.map((x, k) => (x + v[b].p[k]) / 2), n: m.map((x) => x / l), u: v[a].u && v[a].u.map((x, k) => (x + v[b].u[k]) / 2) }; }, put = (...q) => { for (const x of q) { P.push(...x.p); N.push(...x.n); if (uv) uv.push(...x.u); } src.push(s.src ? s.src[t] : t); };
      const k = long.filter(Boolean).length; if (!k) { put(...v); continue; } more = true;
      if (k === 3) { const a = mid(0, 1), b = mid(1, 2), c = mid(2, 0); put(v[0], a, c); put(a, v[1], b); put(c, b, v[2]); put(a, b, c); } else if (k === 1) { const i = long.indexOf(true), m = mid(i, (i + 1) % 3), o = v[(i + 2) % 3]; put(v[i], m, o); put(m, v[(i + 1) % 3], o); } else { const i = long.indexOf(false), a = v[i], b = v[(i + 1) % 3], c = v[(i + 2) % 3], m = mid((i + 1) % 3, (i + 2) % 3), q = mid((i + 2) % 3, i); put(c, q, m); put(a, b, m); put(a, m, q); }
    }
    s = { ...s, P, N, uv, src }; if (!more) break;
  }
  return s;
}
const extent = (o, s) => { const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (const t of s.tris) for (let c = 0; c < 3; c++) { const v = 3 * o.vertex[3 * t + c]; for (let k = 0; k < 3; k++) { const x = o.position[v + k]; if (x < b[k]) b[k] = x; if (x > b[k + 3]) b[k + 3] = x; } } return b; };
const boxOf = (list) => { const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (const P of list) for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) { if (P[i + k] < b[k]) b[k] = P[i + k]; if (P[i + k] > b[k + 3]) b[k + 3] = P[i + k]; } return b; };

// the same triangles from behind (k numbers a corner)
const back = (A, k) => { const r = A.slice(); for (let i = 0; i < A.length; i += 3 * k) for (let j = 0; j < k; j++) { r[i + j] = A[i + 2 * k + j]; r[i + 2 * k + j] = A[i + j]; } return r; };
// has it an edge with nothing beside it?
const open = (s) => { const by = new Map(), at = (i) => [0, 1, 2].map((k) => Math.round(2e4 * s.P[i + k])).join(); for (let t = 0; t < s.P.length; t += 9) { const v = [at(t), at(t + 3), at(t + 6)]; for (let c = 0; c < 3; c++) { const a = v[c], b = v[(c + 1) % 3]; if (a === b) continue; const k = a < b ? a + '|' + b : b + '|' + a; by.set(k, (by.get(k) || 0) + 1); } } for (const n of by.values()) if (n === 1) return true; return false; };
// one layer, all looking the same way, printed or not
const sheet = (s) => { let a = 0; const w = [0, 0, 0]; for (let i = 0; i < s.P.length; i += 9) { const P = s.P, u = [P[i + 3] - P[i], P[i + 4] - P[i + 1], P[i + 5] - P[i + 2]], v = [P[i + 6] - P[i], P[i + 7] - P[i + 1], P[i + 8] - P[i + 2]], c = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; a += Math.hypot(...c); c.forEach((x, k) => { w[k] += x; }); } return Math.hypot(...w) > .98 * a && a > 2e-4; };
// each corner goes out along the middle of the normals that meet there: a drawn tube has flat faces, and their own normals would part them
const grown = (s) => { const by = new Map(), id = (i) => [0, 1, 2].map((k) => Math.round(1e5 * s.P[i + k])).join(); for (let i = 0; i < s.P.length; i += 3) { const m = by.get(id(i)) || by.set(id(i), new Map()).get(id(i)); m.set([0, 1, 2].map((k) => Math.round(50 * s.N[i + k])).join(), [s.N[i], s.N[i + 1], s.N[i + 2]]); }
  const out = s.P.slice(), far = (1 / Math.cos(Math.PI / s.sides) - .9) * s.size; for (let i = 0; i < s.P.length; i += 3) { const m = [0, 0, 0]; for (const n of by.get(id(i)).values()) n.forEach((x, k) => { m[k] += x; }); const l = Math.hypot(...m) || 1; for (let k = 0; k < 3; k++) out[i + k] += far * m[k] / l; } return out; };
// a beam's upper edge lies in the ceiling: there it looks as its side does, not up through the roof, or it glitters in single dots
const against = (s) => { for (let i = 0; i < s.P.length; i += 9) { const q = [0, 3, 6]; if (q.some((c) => s.P[i + c + 2] < 4.49)) continue; const side = q.find((c) => Math.abs(s.N[i + c + 2]) < .5); if (side !== undefined) for (const c of q) if (s.N[i + c + 2] > .5) for (let k = 0; k < 3; k++) s.N[i + c + k] = s.N[i + side + k]; } return s; };
// Flat lettering and tapes are drawn as loose pieces, one for each short way of a stroke; round a bend their ends gape like a comb. Neighbours get
// a common end on the half of the angle between them.
export function mend(raw) {
  let n = 0; for (const o of raw.objects) { const S = solids(o).filter((s) => s.count === 4 && s.tris.length === 2), P = o.position, at = (v) => [P[3 * v], P[3 * v + 1], P[3 * v + 2]], sub = (a, b) => a.map((x, k) => x - b[k]), long = (a) => Math.hypot(...a);
    for (let i = 1; i < S.length; i++) { const a = S[i - 1].lo, b = S[i].lo; if (a + 4 !== b || S[i].material !== S[i - 1].material) continue;
      const e = [at(a + 3), at(a + 2)], f = [at(b), at(b + 1)], me = e[0].map((x, k) => (x + e[1][k]) / 2), mf = f[0].map((x, k) => (x + f[1][k]) / 2), u = sub(e[0], e[1]), v = sub(f[0], f[1]), w = long(u); if (long(sub(me, mf)) > 3e-4 || Math.abs(w - long(v)) > .02 * w) continue;
      const side = u.map((x, k) => (x + v[k]) / w), l = long(side), across = side.map((x) => x / l), cos = across.reduce((sum, x, k) => sum + x * u[k] / w, 0); if (cos < .6) continue;
      for (const v0 of [[a + 3, a + 2], [b, b + 1]]) for (const [j, sign] of [[0, 1], [1, -1]]) for (let k = 0; k < 3; k++) P[3 * v0[j] + k] = me[k] + sign * across[k] * w / 2 / cos; n++; } }
  return n;
}
export function shapeZone(raw, { far = false, step = .28, size = 1024 } = {}) {
  const all = []; let mended = 0; mend(raw);
  for (const o of raw.objects) for (const s of solids(o)) {
    const m = raw.materials[s.material], kind = KIND(m), b = extent(o, s), across = Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]), sign = b[2] > 1.9 && across < .3;      // letters over the machines are read from two metres and more
    if (far && across < (kind === 'neon' || sign ? .022 : .045)) continue; const level = far ? kind === 'neon' && across < .15 && !raw.zone.startsWith('sign') ? SMALL : sign ? TUBE : STAND[o.item] || FAR : LEVEL[raw.zone] || LEVEL[o.item] || (sign ? s.tris.length === s.count - 2 ? CLOSE : WIDE : close(o.item, b) ? CLOSE : NEAR), q = thinSolid(m.picture || !far && (kind === 'cloth' || kind === 'beam') ? o : { ...o, uv: undefined }, s, kind === 'neon' && !far ? across < .95 ? raw.zone === 'sign-phone' ? SOFT : ROUNDER.has(raw.zone) ? LETTER2 : LETTER : ROUNDER.has(raw.zone) ? TUBE2 : TUBE : level);
    all.push({ item: o.item, o, m: s.material, kind, ...q });
  }
  // seen from somewhere?
  const tree = new Tree(Float32Array.from(all.filter((s) => !['glass', 'beam', 'film'].includes(KIND(raw.materials[s.m]))).flatMap((s) => s.P))), items = new Map(); for (const s of all) (items.get(s.item) || items.set(s.item, []).get(s.item)).push(s);
  for (const [id, list] of items) { const P = Float32Array.from(list.flatMap((s) => s.P)), box = boxOf([P]), seen = visible(tree, P, eyesFor(box, id)); let t = 0; for (const s of list) { const n = s.P.length / 9; s.seen = seen.slice(t, t + n); t += n; }
    const some = eyesFor(box, id).filter((_, i) => i % 3 === 0 || i < 12); for (const s of list) if (KIND(raw.materials[s.m]) === 'film') { const other = visible(tree, Float32Array.from(back(s.P, 3)), eyesFor(box, id)); s.seen = s.seen.map((x, i) => x || other[i]); } else if (open(s)) { const P = back(s.P, 3), here = views(tree, s.P, some), there = views(tree, P, some); if (there > here) { const v = visible(tree, Float32Array.from(P), eyesFor(box, id)); s.P = P; s.N = back(s.N, 3).map((x) => -x); if (s.uv) s.uv = back(s.uv, 2); s.seen = v; } } }      // an open sheet, a print or a strip, whose front looks into the machine (the drawn hall shows both sides): turned over
  if (!far) for (const list of items.values()) { const key = (P, a, b) => [a, b].map((v) => [0, 1, 2].map((k) => Math.round(P[v + k] * 2e4)).join()).sort().join('|'), on = new Set(), small = []; for (const s of list) for (let t = 0; t < s.seen.length; t++) { const P = s.P, i = 9 * t; if (s.seen[t]) for (const [a, b] of [[0, 3], [3, 6], [6, 0]]) on.add(key(P, i + a, i + b)); else { const u = [0, 1, 2].map((k) => P[i + 3 + k] - P[i + k]), v = [0, 1, 2].map((k) => P[i + 6 + k] - P[i + k]); if (Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) < 6e-5) small.push([s, t]); } }
    for (const [s, t] of small) { const i = 9 * t; let n = 0; for (const [a, b] of [[0, 3], [3, 6], [6, 0]]) if (on.has(key(s.P, i + a, i + b))) n++; if (n > 1) { s.seen[t] = 1; mended++; } } }      // a sliver between two faces one sees is no longer a hole because the one place asked for in it was hidden
  // large faces -> the map; everything else -> light at its points
  const charts = [], out = [], hidden = [], flat = []; let floor = null;
  for (const s of all) {
    const k = KIND(raw.materials[s.m]), n = s.P.length / 9; s.draw = k; const gone = []; for (let t = 0; t < n; t++) if (!s.seen[t] && !SHINE.has(k)) gone.push(t); if (gone.length) hidden.push({ m: s.m, P: gone.flatMap((t) => s.P.slice(9 * t, 9 * t + 9)), N: gone.flatMap((t) => s.N.slice(9 * t, 9 * t + 9)) });
    if (SHINE.has(k)) { const on = [...s.seen.keys()].filter((t) => s.seen[t]); if (k === 'neon' && s.closed && raw.zone !== 'room') s.P = grown(s);      // the flat sides of a thinned tube stand inside the round one: put out to its skin, or a gap opens between a sign and the tube around it
      if (on.length) out.push({ ...take(s, on), way: 'own' }); continue; }
    if (s.item === 'room-floor' && !far) { const on = []; for (let t = 0; t < n; t++) if (s.seen[t] && s.N[9 * t + 2] > .99) on.push(t); if (on.length) { flat.push(s); s.up = on; } for (const t of on) s.seen[t] = 0; if (on.length) s.seen.fill(0); }      // the millimetre at the edge of a drawing would only be a dark hair
    const mine = far || k === 'cloth' ? [] : chartsOf(s, { keep: s.seen }), on = new Uint8Array(n);
    for (const c of mine) { c.weight = CEILING[s.item] || 1; for (const t of c.tris) on[t] = 1; const part = { ...take(s, c.tris), way: 'map', chart: c }; charts.push(c); out.push(part); c.owner = part; }
    const rest = []; for (let t = 0; t < n; t++) if (s.seen[t] && !on[t]) rest.push(t); if (!rest.length) continue;
    // the narrow faces along a box's edges read the light at the rim of the large face beside them: all corners in one place of the map (`one`). The thin sides of the wall panels had two corners in
    // the place of one bevel and two in that of the other, and drew what happens to lie between the two: rows of black dashes
    if (s.cid && mine.length) { const rim = [], left = []; s.at = new Map(); for (const c of mine) c.tris.forEach((t, i) => { for (let q = 0; q < 3; q++) { const id = s.cid[3 * t + q]; (s.at.get(id) || s.at.set(id, []).get(id)).push([c, i, q]); } }); const one = (ids) => { const lists = ids.map((x) => s.at.get(x)); if (lists.some((l) => !l)) return null; const c = lists[0].map((r) => r[0]).findLast((c) => lists.every((l) => l.some((r) => r[0] === c))); return c ? lists.map((l) => l.findLast((r) => r[0] === c)) : null; }; for (const t of rest) { const refs = [0, 1, 2].map((q) => s.cid[3 * t + q]), place = [...new Set(refs.map((x) => x >> 3))].map((f) => one(refs.map((x) => 8 * f + (x & 7)))).find(Boolean); if (!place) left.push(t); else rim.push([t, place]); } if (rim.length) out.push({ ...against(take(s, rim.map((r) => r[0]))), way: 'map', rim: rim.map((r) => r[1]) }); if (left.length) out.push({ ...divide(take(s, left), step), way: 'point' }); }
    else out.push({ ...divide(take(s, rest), far ? step * 2.5 : raw.zone === 'room' ? 1.2 : step), way: 'point' });
  }
  if (flat.length) {      // the drawings lie on the floor and take their light from the same place in the map as the floor under them
    const b = boxOf(flat.map((s) => s.up.flatMap((t) => s.P.slice(9 * t, 9 * t + 9)))), z = b[2], P = [b[0], b[1], z, b[3], b[1], z, b[3], b[4], z, b[0], b[1], z, b[3], b[4], z, b[0], b[4], z], at = Float32Array.from([0, 0, b[3] - b[0], 0, b[3] - b[0], b[4] - b[1], 0, 0, b[3] - b[0], b[4] - b[1], 0, b[4] - b[1]]);
    floor = { tris: [0, 1], at, w: b[3] - b[0], h: b[4] - b[1], area: (b[3] - b[0]) * (b[4] - b[1]), weight: 1, frame: { o: [b[0], b[1], z], U: [1, 0, 0], V: [0, 1, 0] }, P, N: P.map((_, i) => i % 3 === 2 ? 1 : 0) }; charts.push(floor); for (const s of flat) { const p = { ...take(s, s.up), way: 'map', floor }; out.push(p); floor.owner ||= p; }
  }
  const packed = far ? null : pack(charts, size); const onFloor = (p) => { const [a, b, , , c, d] = floor.uv, turn = floor.turn, r = [], o = floor.frame.o; for (let i = 0; i < p.P.length; i += 3) { const u = (p.P[i] - o[0]) / floor.w, v = (p.P[i + 1] - o[1]) / floor.h; r.push(a + (c - a) * (turn ? v : u), b + (d - b) * (turn ? u : v)); } return r; };
  for (const p of out) if (p.way === 'map') p.uv1 = p.floor ? onFloor(p) : p.rim ? p.rim.flatMap((r) => r.flatMap(([c, i, q]) => [c.uv[6 * i + 2 * q], c.uv[6 * i + 2 * q + 1]])) : [...p.chart.uv];
  return { parts: out, hidden, charts, packed, size, floor, mended };
}
function take(s, tris) { const pick = (a, w) => a && tris.flatMap((t) => Array.from(a.slice(w * t, w * t + w))); return { item: s.item, o: s.o, m: s.m, draw: s.draw, kind: s.kind, size: s.size, P: pick(s.P, 9), N: pick(s.N, 9), uv: pick(s.uv, 6) }; }
