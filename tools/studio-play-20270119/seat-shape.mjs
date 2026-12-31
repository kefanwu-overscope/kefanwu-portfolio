// HOT SEAT: writes play/20270204/seat-shape.js, the seat's flat blank in millimetres, out of the published folding sheet (seat-sheet-20261224.js at the site's root). Nothing is measured or changed here: the same outlines,
// openings and bends, only read out of that module's own mesh and its list of bends. `--check` writes nothing and says whether the file is as it would be made. Its test: tools/play-tests/seat-core.test.mjs.
import { readFileSync, writeFileSync } from 'node:fs';
import { PANELS, SHEET_BENDS, seatSheet } from '../../seat-sheet-20261224.js';

const UNIT = 0.00386066, mm = (v) => +(v / UNIT).toFixed(3), OUT = new URL('../../play/20270204/seat-shape.js', import.meta.url);
const sheet = seatSheet({ round: 12, step: 14, across: 1, formed: false }), rings = {};
// the free border of each panel's own triangles
PANELS.forEach((name, zone) => {
  const sides = new Map(), key = (i) => `${mm(sheet.flat[2 * i])},${mm(sheet.flat[2 * i + 1])}`;
  for (let t = 0; t < sheet.cut / 2; t += 3) {
    const c = [0, 1, 2].map((k) => sheet.index[t + k]), [a, b, d] = c.map((i) => [sheet.flat[2 * i], sheet.flat[2 * i + 1]]);
    if (zoneAt(c) !== zone) continue;
    for (const [p, q] of [[c[0], c[1]], [c[1], c[2]], [c[2], c[0]]]) { const back = `${key(q)}|${key(p)}`; if (sides.has(back)) sides.delete(back); else sides.set(`${key(p)}|${key(q)}`, [key(p), key(q)]); }
  }
  const next = new Map([...sides.values()].map(([p, q]) => [p, q])), loops = [];
  while (next.size) { const [first] = next.keys(), loop = [first]; for (let q = next.get(first); q && q !== first; q = next.get(q)) { loop.push(q); if (loop.length > 9999) throw new Error(name); } for (const p of loop) next.delete(p); loops.push(loop.map((p) => p.split(',').map(Number))); }
  const size = (loop) => Math.abs(loop.reduce((sum, p, i) => { const q = loop[(i + 1) % loop.length]; return sum + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2; loops.sort((a, b) => size(b) - size(a)); rings[name] = loops;
});
// (a triangle belongs to the panel all its points know, or, where a bend's end point is shared, to the one of the three that is a panel)
function zoneAt(c) { const z = c.map((i) => sheet.zone[i]), panels = z.filter((v) => v < PANELS.length); return tri(c) ? panels[0] : -1; }
function tri(c) { // inside no bend: a bend's strip lies between its two lines
  const u = c.reduce((s, i) => s + sheet.flat[2 * i], 0) / 3, v = c.reduce((s, i) => s + sheet.flat[2 * i + 1], 0) / 3;
  return !SHEET_BENDS.some((b) => { const du = u - b.at[0], dv = v - b.at[1], s = du * b.on[0] + dv * b.on[1], l = du * b.along[0] + dv * b.along[1]; return s > 1e-6 && s < b.width - 1e-6 && l > Math.min(b.near[0], b.far[0]) - 1e-3 && l < Math.max(b.near[1], b.far[1]) + 1e-3; });
}
const circle = (loop) => { const n = loop.length, c = [0, 1].map((k) => loop.reduce((s, p) => s + p[k], 0) / n), r = loop.map((p) => Math.hypot(p[0] - c[0], p[1] - c[1])), mean = r.reduce((a, b) => a + b) / n; return n >= 10 && Math.max(...r) - Math.min(...r) < 0.05 ? [+c[0].toFixed(2), +c[1].toFixed(2), +mean.toFixed(2)] : null; };
const panels = Object.fromEntries(PANELS.map((name) => { const [ring, ...inner] = rings[name], holes = inner.map(circle); return [name, { ring, holes: holes.filter(Boolean), windows: inner.filter((loop, i) => !holes[i]) }]; }));
const bends = SHEET_BENDS.map((b) => ({ name: b.name, kind: b.kind, of: b.of, at: b.at.map(mm), along: b.along.map((v) => +v.toFixed(7)), on: b.on.map((v) => +v.toFixed(7)), long: mm(b.near[1]), far: b.far.map(mm), degrees: +(b.angle * 180 / Math.PI).toFixed(5), way: b.way, width: mm(b.width) }));
const outline = sheet.loops[0].map(([u, v]) => [mm(u), mm(v)]);
const line = (o) => JSON.stringify(o), text = `// Made by tools/studio-play-20270119/seat-shape.mjs from the published folding sheet (seat-sheet-20261224.js). Not to be changed by hand. Millimetres in the flat blank: u across the seat, v up its back.
export const PANELS = {
${Object.entries(panels).map(([name, p]) => `  ${name}: ${line(p)},`).join('\n')}
};
export const BENDS = [
${bends.map((b) => `  ${line(b)},`).join('\n')}
];
export const OUTLINE = ${line(outline)};
`;
if (process.argv.includes('--check')) { const same = readFileSync(OUT, 'utf8').replaceAll('\r\n', '\n') === text; console.log(same ? 'as made' : 'OLD'); process.exitCode = same ? 0 : 1; } else { writeFileSync(OUT, text); console.log(text.length, Object.entries(panels).map(([n, p]) => `${n} ${p.ring.length}/${p.holes.length}/${p.windows.length}`).join(' '), 'outline', outline.length); }
