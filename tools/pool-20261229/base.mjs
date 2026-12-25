// The cue base seen from the mill's spindle, as heights on a grid: node tools/pool-20261229/base.mjs > pool-base-20261229.js (needs the CAD, cad.mjs).
import { single } from './cad.mjs';
const { position: p, index } = single('Cue_Base', ([X, Y, Z]) => [X + 21.1, Y + 2, Z + 51.7]), MIDDLE = [-46, 19.85], x0 = -23, y0 = -19, step = 0.5, nx = 93, ny = 81, low = -17.6, F = 5, LEVELS = [17, 10, 5, low];
const tris = []; for (let i = 0; i < index.length; i += 3) tris.push([0, 1, 2].map((k) => { const [x, y, z] = p.slice(3 * index[i + k], 3 * index[i + k] + 3); return [x - MIDDLE[0], z - MIDDLE[1], -y]; }));
const N = (nx - 1) * F + 1, M = (ny - 1) * F + 1, fine = new Float32Array(N * M).fill(low), s = step / F;
for (const [a, b, c] of tris) { const d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); if (Math.abs(d) < 1e-9) continue; const lo = [0, 1].map((k) => Math.min(a[k], b[k], c[k])), hi = [0, 1].map((k) => Math.max(a[k], b[k], c[k]));
  for (let j = Math.max(0, Math.ceil((lo[1] - y0) / s)); j <= Math.min(M - 1, (hi[1] - y0) / s); j++) for (let i = Math.max(0, Math.ceil((lo[0] - x0) / s)); i <= Math.min(N - 1, (hi[0] - x0) / s); i++) { const x = x0 + i * s, y = y0 + j * s, u = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / d, v = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / d; if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue; const h = a[2] + u * (b[2] - a[2]) + v * (c[2] - a[2]); if (h > fine[j * N + i]) fine[j * N + i] = h; } }
const level = (h) => LEVELS.reduce((best, l) => (Math.abs(l - h) < Math.abs(best - h) ? l : best), 17), seen = {}; for (const h of fine) { const l = level(h); seen[l] = seen[l] || [Infinity, -Infinity]; seen[l] = [Math.min(seen[l][0], h), Math.max(seen[l][1], h)]; }
const own = Int8Array.from(fine, (h) => LEVELS.indexOf(level(h))), final = [], moved = [];
for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
  const ci = i * F, cj = j * F, here = own[cj * N + ci]; let best = null, high = here;
  for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) { const u = ci + a, v = cj + b; if (u < 0 || v < 0 || u >= N || v >= M) continue; const l = own[v * N + u]; if (l !== here) { const d = Math.hypot(a, b); if (d <= 3 && (!best || d < best[2])) best = [a, b, d]; if (d <= 3) high = Math.min(high, l); } }
  if (best) { const f = (best[2] - 0.5) / best[2]; moved.push([j * nx + i, Math.round(best[0] * f * s * 100), Math.round(best[1] * f * s * 100)]); } final.push(high);
}
let runs = ''; for (let i = 0; i < final.length;) { let n = 1; while (final[i + n] === final[i]) n++; runs += `${'ABCD'[final[i]]}${n}`; i += n; }
process.stderr.write(JSON.stringify(seen) + ` moved ${moved.length}\n`);
console.log(`// The cue base as the mill's cutter finds it (2026-12-29), written by tools/pool-20261229/base.mjs from the team's CAD: a height at each point of a grid
// (millimetres; x along the cue, y up the launcher, both from the block's middle), and how far a point near an edge is moved on to it.
export const GRID = Object.freeze({ nx: ${nx}, ny: ${ny}, x0: ${x0}, y0: ${y0}, step: ${step}, low: ${low} });
const LEVELS = ${JSON.stringify(LEVELS)}, RUNS = '${runs}', MOVED = [${moved.map((m) => m.join()).join(',')}];
export const FINAL = Float32Array.from([...RUNS.matchAll(/([A-D])(\\d+)/g)].flatMap(([, k, n]) => Array(Number(n)).fill(LEVELS['ABCD'.indexOf(k)])));
export const CELLS = (() => { const out = new Int8Array(2 * GRID.nx * GRID.ny); for (let i = 0; i < MOVED.length; i += 3) { out[2 * MOVED[i]] = MOVED[i + 1]; out[2 * MOVED[i] + 1] = MOVED[i + 2]; } return out; })();`);
