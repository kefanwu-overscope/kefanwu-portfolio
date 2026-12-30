// Places in the light map. Large flat (or gently bent) faces get one, each as a rectangle of whole texels; everything small or round is
// lit at its points instead and costs no map at all.
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };

// shape: { P, N, keep: Uint8Array by triangle } -> charts [{ tris, u, v, at: [corner -> [x, y] in metres], size }] and which triangles they hold
export function chartsOf(shape, { least = .006, bend = 32, keep = null } = {}) {
  const { P, N } = shape, n = P.length / 9, key = (i) => `${Math.round(P[3 * i] * 5e3)},${Math.round(P[3 * i + 1] * 5e3)},${Math.round(P[3 * i + 2] * 5e3)}`, geo = [], area = [], by = new Map();
  for (let t = 0; t < n; t++) { const p = (c) => [P[9 * t + 3 * c], P[9 * t + 3 * c + 1], P[9 * t + 3 * c + 2]], g = cross(sub(p(1), p(0)), sub(p(2), p(0))); area.push(Math.hypot(...g) / 2); geo.push(unit(g)); }
  const edge = (t, a, b) => { const x = key(3 * t + a), y = key(3 * t + b); return x < y ? x + '|' + y : y + '|' + x; }; for (let t = 0; t < n; t++) if (!keep || keep[t]) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { const k = edge(t, a, b); (by.get(k) || by.set(k, []).get(k)).push(t); }
  const done = new Uint8Array(n), out = [], order = [...Array(n).keys()].filter((t) => !keep || keep[t]).sort((a, b) => area[b] - area[a]), soft = Math.cos(bend * Math.PI / 180), flat = shape.kind === 'flat' ? soft : .9998;
  for (const seed of order) {
    if (done[seed] || area[seed] < 1e-7) continue; const list = [seed], m = geo[seed], mine = new Set([seed]); done[seed] = 1;
    for (let i = 0; i < list.length; i++) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) for (const t of by.get(edge(list[i], a, b)) || []) if (!done[t] && dot(geo[t], m) > flat && (flat > .999 || smooth(shape, list[i], t))) { done[t] = 1; mine.add(t); list.push(t); }
    const sum = list.reduce((s, t) => s + area[t], 0); if (sum < least) { continue; }
    // the frame: the border edge whose rectangle around the chart is the smallest
    const count = new Map(); for (const t of list) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { const k = edge(t, a, b); count.set(k, [(count.get(k)?.[0] || 0) + 1, t, a, b]); }
    let U = null, V = null, best = 1e9; const tryU = (d) => { const h = dot(d, m), u = unit(d.map((x, k) => x - h * m[k])), v = cross(m, u); let u0 = 1e9, v0 = 1e9, u1 = -1e9, v1 = -1e9; for (const t of list) for (let c = 0; c < 9; c += 3) { const x = P[9 * t + c] * u[0] + P[9 * t + c + 1] * u[1] + P[9 * t + c + 2] * u[2], y = P[9 * t + c] * v[0] + P[9 * t + c + 1] * v[1] + P[9 * t + c + 2] * v[2]; u0 = Math.min(u0, x); u1 = Math.max(u1, x); v0 = Math.min(v0, y); v1 = Math.max(v1, y); } const s = (u1 - u0) * (v1 - v0); if (s < best * .995) { best = s; U = u; V = v; } };
    const edges = [...count.values()].filter((q) => q[0] === 1).map(([, t, a, b]) => [0, 1, 2].map((k) => P[9 * t + 3 * b + k] - P[9 * t + 3 * a + k])).sort((a, b) => Math.hypot(...b) - Math.hypot(...a)).slice(0, 24); for (const d of edges) tryU(d); if (Math.abs(m[2]) > .99) { tryU([1, 0, 0]); } else tryU(cross([0, 0, 1], m)); if (!U) tryU(Math.abs(m[0]) < .9 ? [1, 0, 0] : [0, 1, 0]);
    const at = new Float32Array(6 * list.length); let u0 = 1e9, v0 = 1e9, u1 = -1e9, v1 = -1e9;
    list.forEach((t, i) => { for (let c = 0; c < 3; c++) { const p = [P[9 * t + 3 * c], P[9 * t + 3 * c + 1], P[9 * t + 3 * c + 2]], u = dot(p, U), v = dot(p, V); at[6 * i + 2 * c] = u; at[6 * i + 2 * c + 1] = v; u0 = Math.min(u0, u); v0 = Math.min(v0, v); u1 = Math.max(u1, u); v1 = Math.max(v1, v); } }); for (let i = 0; i < at.length; i += 2) { at[i] -= u0; at[i + 1] -= v0; }
    if (Math.min(u1 - u0, v1 - v0) < .02) continue; const o = [P[9 * seed], P[9 * seed + 1], P[9 * seed + 2]], ou = dot(o, U) - u0, ov = dot(o, V) - v0; out.push({ shape, tris: list, at, w: u1 - u0, h: v1 - v0, area: sum, frame: { o: o.map((x, k) => x - ou * U[k] - ov * V[k]), U, V } });
  }
  return out;
}
function smooth({ P, N }, a, b) { for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const p = 9 * a + 3 * i, q = 9 * b + 3 * j; if (Math.abs(P[p] - P[q]) + Math.abs(P[p + 1] - P[q + 1]) + Math.abs(P[p + 2] - P[q + 2]) < 3e-4 && N[p] * N[q] + N[p + 1] * N[q + 1] + N[p + 2] * N[q + 2] > .985) return true; } return false; }

// rectangles into a square: skyline from below, lowest place first; the density (texels a metre) is as high as still fits
export function pack(charts, size, { most = 260, gap = 2, corner = 16 } = {}) {
  const lay = (d) => {
    const rects = charts.map((c) => { const k = d * (c.weight || 1), w = Math.max(1, Math.ceil(c.w * k)) + 1 + gap, h = Math.max(1, Math.ceil(c.h * k)) + 1 + gap; return h > w ? { c, w: h, h: w, turn: true } : { c, w, h, turn: false }; }).sort((a, b) => b.h - a.h || b.w - a.w), sky = [[0, corner, corner], [corner, 0, size - corner]]; if (rects.some((r) => r.w > size || r.h > size)) return null;
    for (const r of rects) {
      let best = null; for (let i = 0; i < sky.length; i++) { const x = sky[i][0]; if (x + r.w > size) break; let y = 0, left = r.w; for (let j = i; left > 0 && j < sky.length; j++) { y = Math.max(y, sky[j][1]); left -= sky[j][2]; } if (y + r.h > size) continue; if (!best || y < best.y || y === best.y && sky[i][2] < best.fit) best = { i, x, y, fit: sky[i][2] }; }
      if (!best) return null; r.x = best.x; r.y = best.y; const next = [], end = best.x + r.w; for (const s of sky) { if (s[0] + s[2] <= best.x || s[0] >= end) { next.push(s); continue; } if (s[0] < best.x) next.push([s[0], s[1], best.x - s[0]]); if (s[0] + s[2] > end) next.push([end, s[1], s[0] + s[2] - end]); } next.push([best.x, best.y + r.h, r.w]); next.sort((a, b) => a[0] - b[0]); sky.length = 0; for (const s of next) { const l = sky.at(-1); if (l && l[1] === s[1]) l[2] += s[2]; else sky.push(s); }
    }
    return rects;
  };
  let lo = 4, hi = most, good = lay(lo), d = lo; if (!good) throw new Error('the charts do not fit'); const top = lay(hi); if (top) { good = top; d = hi; } else for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2, r = lay(m); if (r) { lo = d = m; good = r; } else hi = m; }
  // corners of a chart lie in the middle of texels, so that no reading at its edge reaches outside
  for (const r of good) { const c = r.c, iw = (r.turn ? r.h : r.w) - gap - 1, ih = (r.turn ? r.w : r.h) - gap - 1, a = new Float32Array(c.at.length); for (let i = 0; i < a.length; i += 2) { const u = c.at[i] / (c.w || 1) * iw, v = c.at[i + 1] / (c.h || 1) * ih; a[i] = (r.x + gap / 2 + .5 + (r.turn ? v : u)) / size; a[i + 1] = (r.y + gap / 2 + .5 + (r.turn ? u : v)) / size; } c.uv = a; c.rect = [r.x, r.y, r.w, r.h]; c.turn = r.turn; c.inner = [iw, ih]; }
  return { density: d, filled: good.reduce((s, r) => s + r.w * r.h, 0) / size / size, count: good.length };
}
