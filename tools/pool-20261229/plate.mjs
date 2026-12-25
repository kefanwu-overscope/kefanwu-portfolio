// The metal side plate as numbers for the cutting scenes: node tools/pool-20261229/plate.mjs > pool-plate-20261229.js (needs the CAD, cad.mjs).
// A section through its middle, x and z in the launcher's frame; round holes as middle and radius.
import { inPlace } from './cad.mjs';
const { position: p, index } = inPlace('HousingSide-2'), Y = 25 + 1e-4, segments = [];
for (let i = 0; i < index.length; i += 3) { const own = [0, 1, 2].map((k) => p.slice(3 * index[i + k], 3 * index[i + k] + 3)), cut = []; for (let k = 0; k < 3; k++) { const a = own[k], b = own[(k + 1) % 3]; if ((a[1] - Y) * (b[1] - Y) < 0) { const u = (Y - a[1]) / (b[1] - a[1]); cut.push([a[0] + (b[0] - a[0]) * u, a[2] + (b[2] - a[2]) * u]); } } if (cut.length === 2) segments.push(cut); }
const key = ([x, z]) => `${x.toFixed(2)},${z.toFixed(2)}`, ends = new Map(); segments.forEach((s, i) => s.forEach((q, k) => { const own = ends.get(key(q)) || []; own.push([i, k]); ends.set(key(q), own); }));
const used = new Set(), loops = []; for (let i = 0; i < segments.length; i++) { if (used.has(i)) continue; const loop = []; let at = i, k = 0; for (;;) { used.add(at); loop.push(segments[at][k]); const next = (ends.get(key(segments[at][1 - k])) || []).find(([n]) => !used.has(n)); if (!next) break; [at, k] = next; } if (loop.length > 2) loops.push(loop); }
const straight = (l) => { let out = l.filter((q, i) => { const b = l[(i + 1) % l.length]; return Math.hypot(q[0] - b[0], q[1] - b[1]) > 0.02; }); for (let n = 0; n < 3; n++) out = out.filter((q, i) => { const a = out[(i + out.length - 1) % out.length], b = out[(i + 1) % out.length], d = Math.hypot(b[0] - a[0], b[1] - a[1]); return Math.abs((q[0] - a[0]) * (b[1] - a[1]) - (q[1] - a[1]) * (b[0] - a[0])) / d > 0.004; }); return out; };
const area = (l) => l.reduce((s, q, i) => s + q[0] * l[(i + 1) % l.length][1] - q[1] * l[(i + 1) % l.length][0], 0) / 2, sorted = loops.map(straight).sort((a, b) => Math.abs(area(b)) - Math.abs(area(a))), turnTo = (l, sign) => (Math.sign(area(l)) === sign ? l : [...l].reverse());
const round = (v) => +v.toFixed(3), holes = [], windows = [];
for (const l of sorted.slice(1)) { const c = [0, 1].map((k) => l.reduce((s, q) => s + q[k], 0) / l.length), r = l.map((q) => Math.hypot(q[0] - c[0], q[1] - c[1])); if (l.length > 10 && Math.max(...r) - Math.min(...r) < 0.05) holes.push([round(c[0]), round(c[1]), round(Math.max(...r))]); else windows.push(turnTo(l, 1).map((q) => q.map(round))); }
console.log(`// The launcher's metal side plate for the cutting scenes (2026-12-29), written by tools/pool-20261229/plate.mjs from the team's CAD. Millimetres, x and z in the
// launcher's frame (pool-frame-20261229.js): the outline, the openings that are not round, the round holes as [x, z, radius].
export const THICK = 3.2;
export const OUTLINE = Object.freeze(${JSON.stringify(turnTo(sorted[0], 1).map((q) => q.map(round)))});
export const WINDOWS = Object.freeze(${JSON.stringify(windows)});
export const HOLES = Object.freeze(${JSON.stringify(holes)});`);
