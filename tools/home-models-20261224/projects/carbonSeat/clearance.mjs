// Does any ply or patch run into another while the homepage card plays?
//
//   node tools/home-models-20261224/projects/carbonSeat/clearance.mjs [--steps 298]     exit code 1 when one does, or when a control finds nothing
//
// The poses are the card's own (card.mjs), the meshes and the measure the tour's (tools/model-tour/carbon-tour/patches-clearance.mjs): all plies are one
// sheet, so the corners of the inner piece are held against the outer ply along the release direction, and have to stay on its inner side. Patches are
// held against every ply in the picture, plies against each other. Two controls play the same card with one thing wrong and must be caught.
import { PATCHES } from '../../../../project-model-tour-carbon-patches-20261224.js';
import { MM } from '../../../../project-model-tour-carbonSeat-rig-20261223.js';
import { sheet } from '../../../model-tour/carbon-tour/patches-clearance.mjs';
import { named, seat } from '../../../model-tour/carbon-tour/stage.mjs';
import { LAID, placesAt } from './card.mjs';

const steps = Number(process.argv[process.argv.indexOf('--steps') + 1]) || 298, two = (n) => String(n).padStart(2, '0');
const rest = (name) => seat.nodes.find((node) => node.name === name).transform.position.map((v) => v / MM);
const load = (name) => { const { position } = named(name), at = rest(name), list = []; for (let i = 0; i < position.length; i += 3) list.push([0, 1, 2].map((c) => position[i + c] / MM + at[c])); return list; };
const plies = Array.from({ length: 20 }, (_, i) => load(`Layer ${two(i + 1)} of 20`)), patches = Array.from({ length: 10 }, (_, i) => load(`Patch ${two(i + 1)} of 10`)), over = sheet(named('Layer 01 of 20'));
const TOUCH = -.02;   // mm; at rest a ply stands .25 mm off the next, a patch half of that
function walk(options) {
  const found = new Map(); let pairs = 0, least = 1e9;
  for (let step = 0; step <= steps; step++) {
    const frame = 149 * step / steps, now = placesAt(frame, options); if (!now) continue;
    const all = [...Object.entries(now.plies).map(([n, p]) => ({ name: `ply ${n}`, rank: +n, points: plies[n - 1], own: rest(`Layer ${two(n)} of 20`), ...p })),
      ...Object.entries(now.patches).map(([n, p]) => ({ name: `patch ${n}`, rank: PATCHES[n - 1].after + .5, points: patches[n - 1], ...p }))].filter(({ shown }) => shown > 0);
    for (const a of all) for (const b of all) {
      const outer = b.own ? b : null; if (!outer || a === b || (a.own && a.rank > b.rank)) continue;       // each pair of plies once: the inner one's corners over the outer one
      if (a.by.every((v, c) => v === b.by[c])) continue;                                              // they stand to each other as at rest
      const side = a.rank < b.rank ? -1 : 1, d = a.by.map((v, c) => v - b.by[c] - b.own[c]); let most = -1e9; pairs++;
      for (const p of a.points) { const h = over([p[0] + d[0], p[1] + d[1], p[2] + d[2]]); if (h !== null && -h * side > most) most = -h * side; }
      least = Math.min(least, -most);
      if (most > TOUCH) { const key = `${a.name} | ${b.name}`, one = found.get(key) || { from: frame, deep: 0 }; one.to = frame; one.deep = Math.max(one.deep, most); found.set(key, one); }
    }
  }
  return { found, pairs, least };
}
const say = ({ found }) => { for (const [key, { from, to, deep }] of [...found].slice(0, 12)) console.log(`   ${key}   frames ${from.toFixed(1)} to ${to.toFixed(1)}, ${deep.toFixed(2)} mm`); if (found.size > 12) console.log(`   and ${found.size - 12} more`); };
const card = walk({});
console.log(`card: ${steps + 1} poses, ${card.pairs} pairs, least gap ${card.least.toFixed(2)} mm: ${card.found.size ? 'runs into something' : 'clear'}`); say(card);
const wrong = {
  'patch 9 laid before the plies under it': [LAID.map((one) => (one[0] === 'patch' && one[1] === 9 ? ['patch', 9, 39, 5, 1] : one)), (key) => /patch 9 /.test(key)],
  'ply 18 laid before ply 19': [LAID.map((one) => (one[0] === 'ply' && one[1] === 18 ? ['ply', 18, 36, 8, .58] : one)), (key) => /ply 18 \| ply 19/.test(key)],
};
let missed = 0;
for (const [name, [laid, expected]] of Object.entries(wrong)) { const control = walk({ laid }), caught = [...control.found.keys()].some(expected); if (!caught) missed++; console.log(`control, ${name}: ${caught ? 'caught' : 'NOT caught'}`); say(control); }
process.exitCode = card.found.size || missed ? 1 : 0;
