// The layup with its patches, looked at every sixtieth of a second: is each patch outside the ply it goes on to, inside the plies that come over it, and out of the
// brush's way?   node tools/model-tour/carbon-tour/patches-clearance.mjs [--control]     (--control: things put wrong must be heard of)
//   Then the plies opened wide (`wideAt`): does a ply or a piece cross its neighbour on the way?
// All plies are one sheet moved along the release direction, so "how far outside" is measured along that direction: from a point to the sheet's triangle under it.
import { pathToFileURL } from 'node:url';
import { LAYUP, PATCHES, layupAt, patchPlace, wideAt } from '../../../project-model-tour-carbon-patches-20261224.js';
import { BRUSH, MM, PLACE, RIG } from '../../../project-model-tour-carbonSeat-rig-20261223.js';
import { named, state } from './stage.mjs';

const OUT = [0, Math.cos(20 * Math.PI / 180), -Math.sin(20 * Math.PI / 180)], ROUND = 34, CELL = 15;
const points = (part) => { const p = []; for (let i = 0; i < part.position.length; i += 3) p.push([part.position[i] / MM, part.position[i + 1] / MM, part.position[i + 2] / MM]); return p; };
const flat = ([x, y, z]) => [x, OUT[1] * z - OUT[2] * y, OUT[1] * y + OUT[2] * z]; // across, up the sheet, along the way out
// The sheet as a height over its shadow.
export function sheet(part) {
  const p = points(part).map(flat), cells = new Map(), key = (i, j) => i * 4096 + j;
  for (let t = 0; t < part.index.length; t += 3) {
    const q = [0, 1, 2].map((k) => p[part.index[t + k]]), lo = [0, 1].map((c) => Math.floor(Math.min(...q.map((v) => v[c])) / CELL) + 512), hi = [0, 1].map((c) => Math.floor(Math.max(...q.map((v) => v[c])) / CELL) + 512);
    for (let i = lo[0]; i <= hi[0]; i++) for (let j = lo[1]; j <= hi[1]; j++) { const k = key(i, j); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(q); }
  }
  // how far a point lies outside the sheet as it stands, or null beside it
  return (point) => { const [x, y, h] = flat(point); let best = null; for (const [a, b, c] of cells.get(key(Math.floor(x / CELL) + 512, Math.floor(y / CELL) + 512)) || []) {
    const d = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (Math.abs(d) < 1e-9) continue;
    const u = ((x - a[0]) * (c[1] - a[1]) - (y - a[1]) * (c[0] - a[0])) / d, v = ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / d; if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue;
    const off = h - (a[2] + u * (b[2] - a[2]) + v * (c[2] - a[2])); if (best === null || Math.abs(off) < Math.abs(best)) best = off; } return best; };
}
const rotated = ([x, y, z, w], [a, b, c]) => { const u = 2 * (y * c - z * b), v = 2 * (z * a - x * c), t = 2 * (x * b - y * a); return [a + w * u + y * t - z * v, b + w * v + z * u - x * t, c + w * t + x * v - y * u]; };
const ply = named('Laid layer 01 of 20'), over = sheet(ply), brush = points(named('Flat brush'));
const pieces = PATCHES.map((unused, k) => { const part = named(`Laid patch ${String(k + 1).padStart(2, '0')} of 10`); return { p: points(part), n: part.normal, uv: part.uv }; });
// A laid patch's corners at a moment (seat axes, mm): its own curve, its turn and its way.
export function cornersOf(patch, piece = pieces[patch.order - 1]) {
  const [x, y, at, steep] = patch.lay, { offset, quaternion } = patchPlace(patch);
  return piece.p.map((p, i) => { const past = Math.max(piece.uv[2 * i] * x + piece.uv[2 * i + 1] * y - at, 0), rise = steep * (Math.hypot(past, ROUND) - ROUND); return rotated(quaternion, p.map((v, c) => v - piece.n[3 * i + c] * rise)).map((v, c) => v + offset[c]); });
}
export function sweep({ step = 1 / 60, wrong = {} } = {}) {
  const found = [], least = { under: 1e9, over: 1e9, brush: 1e9 };
  for (let t = step; t < LAYUP.end; t += step) {
    const now = layupAt(t), { patch } = now; if (!patch) continue;
    const { after } = PATCHES[patch.order - 1], corners = cornersOf({ ...patch, away: patch.away + (wrong.away || 0) }), say = (what, deep) => found.push(`${what} ${deep.toFixed(2)} mm at ${t.toFixed(2)} s (patch ${patch.order})`);
    // outside the ply it goes on to, wherever that one still is; inside the next one (its place is 0.25 mm of the way out, half of which the patch already has)
    const [mine, next] = [after, after + 1].map((order) => ({ ...now.plies(order), at: 0.25 * (order - 1) }));
    const off = corners.map(over).filter((v) => v !== null);
    if (mine.shown > 0) { const gap = Math.min(...off) - (mine.at + mine.up); least.under = Math.min(least.under, gap); if (gap < 0.05) say('into the ply under it', gap); }
    if (next.shown > 0) { const gap = next.at + next.up + (wrong.next || 0) - Math.max(...off); least.over = Math.min(least.over, gap); if (gap < 0.05) say('through the ply over it', gap); }
    // the brush: outside the ply that sets out, and never deep in the cloth
    if (now.brush) {
      const place = RIG.transform(state, { work: [0, 0], wetting: { ...now.brush, point: now.brush.point.map((v, c) => v + now.brush.out[c] * (wrong.brush || 0)) } }, { name: 'Flat brush', group: 'brush', spec: {} });
      const at = brush.map((p) => rotated(place.quaternion, p).map((v, c) => v + place.position[c] / MM)).map(over).filter((v) => v !== null && Math.abs(v) < 400);
      const lowest = Math.min(...at) - 0.25 * after; if (now.brush.shown > 0.05) { least.brush = Math.min(least.brush, lowest); if (lowest < -6) say('the brush into the cloth', lowest); }
      if (next.shown > 0) { const gap = Math.min(...at) - (next.at + next.up); if (gap < 0) say('the ply on to the brush', gap); }
    }
  }
  return { found, least };
}
// Opened wide: corners of one body over the sheet of its neighbour, all on one side of it.
export function wide({ step = 1 / 60, by } = {}) {
  const found = [], trimmed = named('Layer 01 of 20'), own = points(trimmed), over = sheet(trimmed), place = (order) => OUT.map((v) => v * 0.25 * (order - 1)), near = PATCHES.slice(0, 2).map((unused, k) => { const part = named(`Patch ${String(k + 1).padStart(2, '0')} of 10`); return points(part).map((p) => p.map((v, c) => v + OUT[c] * 0.25 * (PATCHES[k].after - 0.5))); });
  // each pair: the inner body's corners (seat axes, at rest), its own offset, the outer ply's number
  const pairs = [[own, (u) => wideAt(1, u, false, by), 2, 'ply 1'], [own.map((p) => p.map((v, c) => v + place(3)[c])), (u) => wideAt(3, u, false, by), 4, 'ply 3'], [near[0], (u) => wideAt(1, u, true, by), 2, 'patch 1'], [near[1], (u) => wideAt(2, u, true, by), 4, 'patch 2']];
  for (let u = step; u <= 1 + 1e-9; u += step) {
    for (const [corners, way, outer, name] of pairs) { const a = way(u), b = wideAt(outer, u, false, by), d = a.map((v, c) => v - b[c] - place(outer)[c]); let most = -1e9; for (const p of corners) { const h = over([p[0], p[1] + d[1], p[2] + d[2]]); if (h !== null && h > most) most = h; } if (most > -0.02) found.push(`${name} through ply ${outer}: ${most.toFixed(2)} mm at ${u.toFixed(2)}`); }
    // the first ply over the piece under it: the piece is a part of that very ply, so its corners must stay outside the ply
    for (const k of [0, 1]) { const top = PATCHES[k].after, a = wideAt(k + 1, u, true, by), b = wideAt(top, u, false, by); let least = 1e9; for (const p of near[k]) { const h = over(p.map((v, c) => v + a[c] - b[c] - place(top)[c])); if (h !== null && h < least) least = h; } if (least < 0.02) found.push(`patch ${k + 1} through ply ${top}: ${least.toFixed(2)} mm at ${u.toFixed(2)}`); }
  }
  return found;
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const show = ({ found, least }) => `${found.length} contacts${found.length ? `, the first: ${found.slice(0, 5).join('; ')}` : ''} (least: ${Object.entries(least).map(([k, v]) => `${k} ${v.toFixed(2)}`).join(', ')} mm)`;
  if (process.argv.includes('--control')) { const tries = { 'patches 1 mm too low': { away: -1 }, 'the next ply 1 mm too low': { next: -1 }, 'the brush 15 mm too low': { brush: -15 } }; let deaf = 0; for (const [name, wrong] of Object.entries(tries)) { const result = sweep({ wrong, step: 1 / 20 }); if (!result.found.length) deaf++; console.log(`${name}: ${show(result)}`); } const loud = wide({ step: 1 / 10, by: (u) => [0, 0, 235 * u] }); if (!loud.length) deaf++; console.log(`opened wide, straight up from the start: ${loud.length} contacts, the first: ${loud[0]}`); process.exitCode = deaf; }
  else { const result = sweep(); console.log(show(result)); const apart = wide(); console.log(`opened wide: ${apart.length} contacts${apart.length ? `, the first: ${apart.slice(0, 6).join('; ')}` : ''}`); process.exitCode = result.found.length + apart.length ? 1 : 0; }
}
