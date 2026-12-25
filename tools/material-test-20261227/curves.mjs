// Writes project-model-tour-materialTest-data-20261227.js from the tests' own records (private: not in this repository):
//   node tools/material-test-20261227/curves.mjs <raw.json> [--check]
// raw.json: { specimens: { 'MD-1': { width, thickness, gauge, raw: [[crosshead mm, N], ...] } }, rods: { 1: [[mm, N], ...] } }: every point the machine
// wrote, and the data sheet's width, thickness and gauge length. Points are left out only where the straight line between their neighbours passes within
// a set distance of them, in newtons (NEAR); nothing is smoothed. check.mjs beside this file holds the module against the machine's files.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../project-model-tour-materialTest-data-20261227.js');
const { specimens, rods } = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const LEAD = ['MD-1', 'TD-1', '45-1', 'LDPE-1'], NEAR = { lead: 0.2, other: 0.8, leadRod: 1, rod: 4 };
const n = (v, d) => String(+v.toFixed(d)).replace(/^0\./, '.').replace(/^-0\./, '-.');
const flat = (points) => `[${points.map(([x, y]) => `${n(x, 2)},${n(y, 1)}`).join()}]`;
// Every end, and between two kept points the one furthest from their line, until none is further than `near`.
function fewer(raw, near) {
  const points = []; for (const [x, y] of raw) if (!points.length || +x.toFixed(2) > +points.at(-1)[0].toFixed(2)) points.push([x, y]); else if (x >= points.at(-1)[0] && Math.abs(y - points.at(-1)[1]) > near) points.push([points.at(-1)[0], y]);
  const kept = new Set([0, points.length - 1]), open = [[0, points.length - 1]];
  while (open.length) { const [a, b] = open.pop(), [p, q] = [points[a], points[b]]; let at = 0, most = near; for (let i = a + 1; i < b; i++) { const d = Math.abs(p[1] + (q[1] - p[1]) * (points[i][0] - p[0]) / ((q[0] - p[0]) || 1) - points[i][1]); if (d > most) { most = d; at = i; } } if (at) { kept.add(at); open.push([a, at], [at, b]); } }
  return points.filter((p, i) => kept.has(i));
}
const line = ([name, s]) => `  '${name}': { width: ${s.width}, thickness: ${s.thickness}, gauge: ${s.gauge}, at: ${flat(fewer(s.raw, LEAD.includes(name) ? NEAR.lead : NEAR.other))} },`;
const rod = ([k, points]) => `  ${k}: ${flat(fewer(points, k === '4' ? NEAR.leadRod : NEAR.rod))},`;
const text = `// The measured curves behind the material tests' tour, as [crosshead mm, load N, crosshead mm, load N, ...]. Made by
// tools/material-test-20261227/curves.mjs from the machine's files; not edited by hand. Width, thickness and gauge length (mm) are the ones measured on
// each specimen: stress is load / (width x thickness), strain is crosshead travel / gauge length.
export const SPECIMENS = Object.freeze({
${Object.entries(specimens).map(line).join('\n')}
});
// The eleven bamboo rods: nose travel mm, load N (the nose starts a little above the rod).
export const RODS = Object.freeze({
${Object.entries(rods).map(rod).join('\n')}
});
`;
if (process.argv.includes('--check')) { if (fs.readFileSync(OUT, 'utf8') !== text) throw new Error('The data module is not this one.'); } else fs.writeFileSync(OUT, text);
console.log(text.length);
