// A wide piece of tarmac round a course that turns and doubles back on it (an autocross ground): everything within `reach` metres of the course, its corners rounded, its narrow
// gaps filled. Plain numbers, like race-scenery-course.js: no THREE, no page, no chance. The landscape asks it two things: how far outside the tarmac a place lies, and where the
// tarmac's edge runs. tools/studio-play-20270119/race-scenery.md
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

// c: a finished course (race-scenery-course.js). reach: m of tarmac round the course's middle. close: gaps narrower than twice this are filled. arms: [[x0, z0, x1, z1]]: more
// lines that are tarmac round about, like the course itself. before, after: m the tarmac goes on straight before and after the course.
export function createApron(c, { reach = 16, close = 14, before = 30, after = 30, arms = [] } = {}) {
  const wide = reach + close, EDGE = wide + 6, line = [], skip = Math.max(1, Math.round(1 / c.step)), end = (i, more) => [c.x[i] + Math.sin(c.heading[i]) * more, c.z[i] + Math.cos(c.heading[i]) * more];
  line.push(end(0, -before)); for (let i = 0; i < c.n; i += skip) line.push([c.x[i], c.z[i]]); line.push([c.x[c.n], c.z[c.n]], end(c.n, after));
  const pieces = []; for (let k = 1; k < line.length; k++) pieces.push([...line[k - 1], ...line[k]]); const main = pieces.length; pieces.push(...arms);
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (const [a, b, d, e] of pieces) { x0 = Math.min(x0, a, d); x1 = Math.max(x1, a, d); z0 = Math.min(z0, b, e); z1 = Math.max(z1, b, e); }
  x0 = Math.floor(x0 - EDGE); z0 = Math.floor(z0 - EDGE); const w = Math.ceil(x1 + EDGE - x0) + 1, h = Math.ceil(z1 + EDGE - z0) + 1, far = new Float32Array(w * h).fill(1e3), out = new Float32Array(w * h);
  // metres from the lines, exact as far as they are needed
  const near = (list, most, tell) => { for (let k = 0; k < list.length; k++) { const [a, b, d, e] = list[k], lx = d - a, lz = e - b, l2 = lx * lx + lz * lz || 1e-9, i0 = Math.max(0, Math.floor(Math.min(a, d) - most - x0)), i1 = Math.min(w - 1, Math.ceil(Math.max(a, d) + most - x0)), j0 = Math.max(0, Math.floor(Math.min(b, e) - most - z0)), j1 = Math.min(h - 1, Math.ceil(Math.max(b, e) + most - z0)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const px = x0 + i - a, pz = z0 + j - b, t = clamp((px * lx + pz * lz) / l2), ex = px - lx * t, ez = pz - lz * t; tell(j * w + i, Math.sqrt(ex * ex + ez * ez), k, t, lz * px - lx * pz); } } }; // (the last: plus on the line's left, +x when it runs along +z)
  near(pieces, EDGE, (n, d) => { if (d < far[n]) far[n] = d; });
  // the same place grown by `close` and shrunk again: points on the grown edge, and how near the nearest of them is
  const rimOf = (list, level) => { const points = []; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const n = j * w + i, v = list[n] - level; if (i < w - 1) { const u = list[n + 1] - level; if (v < 0 !== u < 0) points.push([x0 + i + v / (v - u), z0 + j]); } if (j < h - 1) { const u = list[n + w] - level; if (v < 0 !== u < 0) points.push([x0 + i, z0 + j + v / (v - u)]); } } return points; };
  const grown = new Float32Array(w * h).fill(1e6), R = close + 12; for (const [px, pz] of rimOf(far, wide)) { const i0 = Math.max(0, Math.floor(px - x0 - R)), i1 = Math.min(w - 1, Math.ceil(px - x0 + R)), j0 = Math.max(0, Math.floor(pz - z0 - R)), j1 = Math.min(h - 1, Math.ceil(pz - z0 + R)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const dx = x0 + i - px, dz = z0 + j - pz, d = dx * dx + dz * dz, n = j * w + i; if (d < grown[n]) grown[n] = d; } }
  for (let n = 0; n < w * h; n++) out[n] = far[n] >= wide ? far[n] - reach : close - Math.min(close + 12, Math.sqrt(grown[n]));
  const read = (list, x, z) => { const u = clamp(x - x0, 0, w - 1.001), v = clamp(z - z0, 0, h - 1.001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, n = j * w + i; return (list[n] * (1 - a) + list[n + 1] * a) * (1 - b) + (list[n + w] * (1 - a) + list[n + w + 1] * a) * b; };
  // the edge as closed lines of points about a step apart, the tarmac on their left; the longest is the outer one, any other lies round a piece of grass
  const loops = trace(out, w, h, x0, z0).map((loop) => even(loop, 1.5)).filter((loop) => loop.length > 24).sort((a, b) => b.length - a.length), e = 0.7;
  for (const loop of loops) for (const p of loop) { let nx = read(out, p.x + e, p.z) - read(out, p.x - e, p.z), nz = read(out, p.x, p.z + e) - read(out, p.x, p.z - e); const l = Math.hypot(nx, nz) || 1; p.nx = nx / l; p.nz = nz / l; } // n looks away from the tarmac
  const box = { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity }; for (const p of loops[0]) { box.x0 = Math.min(box.x0, p.x); box.x1 = Math.max(box.x1, p.x); box.z0 = Math.min(box.z0, p.z); box.z1 = Math.max(box.z1, p.z); }
  return { ...box, reach, loops, grid: { x0, z0, w, h }, arms: [pieces[0], pieces[main - 1], ...arms],
    // metres outside the tarmac; less than nothing on it (no lower than -12); null beyond what is known
    out(x, z) { if (x < x0 || z < z0 || x > x0 + w - 1 || z > z0 + h - 1) return null; const v = read(out, x, z); return v > EDGE - reach - 1 ? null : v; },
    // what the tarmac's paint needs to know at every metre: how far the course's middle is; how far to the left of its driving line; how much rubber lies there; metres outside the tarmac
    plan(most = 9) {
      const middle = new Float32Array(w * h).fill(40), aside = new Float32Array(w * h).fill(most), rubber = new Float32Array(w * h), best = new Float32Array(w * h).fill(1e3), list = pieces.slice(0, main), at = (k) => clamp((k - 1) * skip, 0, c.n);
      near(list, 24, (n, d) => { if (d < middle[n]) middle[n] = d; });
      const drive = line.map(([x, z], k) => { const i = at(k), q = c.heading[i]; return [x + Math.cos(q) * c.line[i], z - Math.sin(q) * c.line[i]]; }), ways = []; for (let k = 1; k < drive.length; k++) ways.push([...drive[k - 1], ...drive[k]]);
      near(ways, 46, (n, d, k, t, left) => { if (d < best[n]) { best[n] = d; aside[n] = (left >= 0 ? 1 : -1) * Math.min(d, most); rubber[n] = k === 0 || k === main - 1 ? 0 : c.load[at(k)] * (1 - t) + c.load[at(k + 1)] * t; } });
      return { middle, aside, rubber, out };
    } };
}

// Where a field of numbers passes through nothing: closed lines, found cell by cell.
function trace(v, w, h, x0, z0) {
  const next = new Map(), cut = (n, m, i, j, di, dj) => { const a = v[n], b = v[m], t = a / (a - b); return [x0 + i + di * t, z0 + j + dj * t]; }, id = (i, j, side) => (side === 0 ? 2 * (j * w + i) : side === 2 ? 2 * ((j + 1) * w + i) : side === 3 ? 2 * (j * w + i) + 1 : 2 * (j * w + i + 1) + 1), at = new Map();
  for (let j = 0; j < h - 1; j++) for (let i = 0; i < w - 1; i++) {
    const n = j * w + i, a = v[n] < 0, b = v[n + 1] < 0, c = v[n + w + 1] < 0, d = v[n + w] < 0; if (a === b && b === c && c === d) continue; const ends = [];
    const side = [[a, b, 0], [b, c, 1], [d, c, 2], [a, d, 3]]; for (const [p, q, s] of side) if (p !== q) { const k = id(i, j, s); if (!at.has(k)) at.set(k, s === 0 ? cut(n, n + 1, i, j, 1, 0) : s === 1 ? cut(n + 1, n + w + 1, i + 1, j, 0, 1) : s === 2 ? cut(n + w, n + w + 1, i, j + 1, 1, 0) : cut(n, n + w, i, j, 0, 1)); ends.push(k); }
    for (let k = 0; k + 1 < ends.length; k += 2) for (const [p, q] of [[ends[k], ends[k + 1]], [ends[k + 1], ends[k]]]) { if (!next.has(p)) next.set(p, []); next.get(p).push(q); }
  }
  const loops = [], used = new Set(); for (const first of next.keys()) { if (used.has(first)) continue; const loop = []; let k = first; while (k !== undefined && !used.has(k)) { used.add(k); loop.push(at.get(k)); k = next.get(k).find((one) => !used.has(one)); } loops.push(loop); }
  return loops;
}
// The same closed line with its points evenly spread, running so that the inside of a round one lies to its left when z is up and x is right.
function even(loop, step) {
  const n = loop.length, long = [0]; for (let k = 1; k <= n; k++) long.push(long[k - 1] + Math.hypot(loop[k % n][0] - loop[k - 1][0], loop[k % n][1] - loop[k - 1][1])); const all = long[n], many = Math.max(3, Math.round(all / step)), list = []; let j = 0, area = 0;
  for (let k = 0; k < many; k++) { const s = k * all / many; while (long[j + 1] < s) j++; const t = (s - long[j]) / (long[j + 1] - long[j] || 1), a = loop[j % n], b = loop[(j + 1) % n]; list.push({ x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t }); }
  for (let k = 0; k < many; k++) { const a = list[k], b = list[(k + 1) % many]; area += a.x * b.z - b.x * a.z; } if (area < 0) list.reverse(); list.forEach((p, k) => { p.u = k * all / many; }); list.long = all; return list;
}
