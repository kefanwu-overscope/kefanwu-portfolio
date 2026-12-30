// Faces in one plane, one over the other: drawn by a graphics card they flicker when somebody walks. A drawn hall does not mind, and places kept to a millimetre
// bring more of them together. overlaps() finds them, apart() lifts the upper one off the lower.
const cell = .12, key = (a, b, c) => `${a},${b},${c}`;
// T: [{ v: [a, b, c], n, area, id }]; hit(t, o, d): t lies over o there, d metres higher along its normal (negative: lower), on `m2` square metres around `at`
export function overlaps(T, gap, hit, mind = () => true) {
  const map = new Map(); T.forEach((t, i) => { const lo = [0, 1, 2].map((k) => Math.floor((Math.min(...t.v.map((v) => v[k])) - .003) / cell)), hi = [0, 1, 2].map((k) => Math.floor((Math.max(...t.v.map((v) => v[k])) + .003) / cell));
    for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) { const m = [x, y, z].map((q) => (q + .5) * cell), d = Math.abs(t.n.reduce((s, q, k) => s + q * (m[k] - t.v[0][k]), 0)); if (d > cell) continue; const k = key(x, y, z); (map.get(k) || map.set(k, []).get(k)).push(i); } });
  const inside = (t, p) => { for (let c = 0; c < 3; c++) { const a = t.v[c], b = t.v[(c + 1) % 3], e = b.map((x, k) => x - a[k]), q = p.map((x, k) => x - a[k]); if ((e[1] * q[2] - e[2] * q[1]) * t.n[0] + (e[2] * q[0] - e[0] * q[2]) * t.n[1] + (e[0] * q[1] - e[1] * q[0]) * t.n[2] < 1e-9) return false; } return true; };
  T.forEach((t, i) => { const side = Math.ceil(Math.sqrt(Math.min(400, Math.max(1, Math.round(t.area / 2e-4))))); for (let a = 0; a < side; a++) for (let b = 0; b < side; b++) { let u = (a + .37) / side, w = (b + .61) / side; if (u + w > 1) { u = 1 - u; w = 1 - w; } const p = [0, 1, 2].map((k) => t.v[0][k] + u * (t.v[1][k] - t.v[0][k]) + w * (t.v[2][k] - t.v[0][k])), seen = new Set();
    for (const j of map.get(key(...p.map((x) => Math.floor(x / cell)))) || []) { const o = T[j]; if (j === i || o.id === t.id || seen.has(o.id) || !mind(t, o) || o.n.reduce((s, x, k) => s + x * t.n[k], 0) < .995) continue; const d = o.n.reduce((s, x, k) => s + x * (p[k] - o.v[0][k]), 0); if (Math.abs(d) > gap || !inside(o, p)) continue; seen.add(o.id); hit(t, o, d, t.area / side / side, p); } } });
}
export function faces(P, id, T = [], more = {}) { for (let i = 0; i < P.length; i += 9) { const v = [0, 3, 6].map((c) => [P[i + c], P[i + c + 1], P[i + c + 2]]), u = v[1].map((x, k) => x - v[0][k]), w = v[2].map((x, k) => x - v[0][k]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n); if (l > 2e-6) T.push({ id, v, n: n.map((x) => x / l), area: l / 2, i, ...more }); } return T; }
// parts: [{ P, item, m, draw }] with three corners a triangle. What lies nearer than `gap` over something else goes to `gap` + `clear` above it, or that something
// down under it: the smaller of the two moves, and only its faces in that plane.
export function apart(parts, gap, clear, { least = 1e-4, of = (p) => p.item } = {}) {
  const total = new Set(), far = 3 * (gap + clear); for (let turn = 0; turn < 3; turn++) {
    const T = [], planes = [], own = new Map(); parts.forEach((p, id) => { if (p.item !== 'room-floor' && !['glass', 'beam'].includes(p.draw)) faces(p.P, id, T); });
    for (const t of T) { const d = t.n.reduce((s, x, k) => s + x * t.v[0][k], 0), list = own.get(t.id) || own.set(t.id, []).get(t.id); let q = list.find((x) => Math.abs(x.d - d) < 3e-4 && x.n[0] * t.n[0] + x.n[1] * t.n[1] + x.n[2] * t.n[2] > .9995); if (!q) { q = { d, n: t.n, area: 0, id: planes.length, h: 0 }; list.push(q); planes.push(q); } q.area += t.area; t.plane = q; }
    const rank = (t) => (parts[t.id].draw === 'print' || parts[t.id].draw === 'screen' ? 1 : 0), pairs = new Map(); // of two at the same height the picture lies on top, or the smaller one
    overlaps(T, gap, (t, o, d, m2) => { const a = t.plane, b = o.plane, over = Math.abs(d) > 2e-5 ? d > 0 : rank(t) !== rank(o) ? rank(t) > rank(o) : a.area !== b.area ? a.area < b.area : a.id > b.id; if (!over) return; const k = a.id + '>' + b.id, e = pairs.get(k) || pairs.set(k, { a, b, m2: 0, d }).get(k); e.m2 += m2; e.d = Math.min(e.d, d); }, (t, o) => { const a = parts[t.id], b = parts[o.id]; return of(a) === of(b) && (a.m !== b.m || rank(t) === 1); });      // two bars of one paint may share a plane: nobody sees which is drawn
    const list = [...pairs.values()].filter((e) => e.m2 >= least); if (!list.length) break;
    for (let round = 0, more = true; more && round < 40; round++) { more = false; for (const { a, b, d } of list) { const need = gap + clear - d - a.h + b.h; if (need < 1e-6) continue; const up = a.area <= b.area, q = up ? a : b, h = Math.max(-far, Math.min(far, q.h + (up ? need : -need))); if (h !== q.h) { q.h = h; more = true; } else { const w = up ? b : a, g = Math.max(-far, Math.min(far, w.h + (up ? -need : need))); if (g !== w.h) { w.h = g; more = true; } } } }
    for (const t of T) { const { h } = t.plane; if (!h) continue; const { P } = parts[t.id]; for (let c = 0; c < 9; c++) P[t.i + c] += t.n[c % 3] * h; total.add(t.id + ':' + t.i); }
  }
  return total.size;
}
