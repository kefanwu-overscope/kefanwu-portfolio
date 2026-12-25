// Does anything run into anything while the homepage card plays?
//
//   node tools/home-models-20261224/projects/seat/clearance.mjs [--steps 149]     exit code 1 when a part runs into another, or when a control finds nothing
//
// The states are the card's own (stateAt in card.mjs), the parts the package's, the sheet the site's fold, the test triangle against triangle
// (tools/seat-mk7-20261224/contact.mjs). A part counts for as long as it is seen at all. What parts may touch as they stand is the package's own
// business and checked there; here a pair fails when it goes deeper into each other than it stands. The sheet is held against itself too.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { foldSheet, seatSheet } from '../../../../seat-sheet-20261224.js';
import { readPackage } from '../../../seat-mk7-20261224/check.mjs';
import { crossing, selfCrossing } from '../../../seat-mk7-20261224/contact.mjs';
import { UNITS_PER_MM } from '../../../seat-mk7-20261224/parts.mjs';
import { join } from '../../../seat-mk7-20261224/solids.mjs';
import { OFF, stateAt } from './card.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const steps = Number(process.argv[process.argv.indexOf('--steps') + 1]) || 149, mm = (v) => v / UNITS_PER_MM, round = (v) => +v.toFixed(3);
const project = JSON.parse(fs.readFileSync(new URL('./project.json', import.meta.url)));
const { parts } = readPackage(path.join(root, project.package.manifest));
const seen = parts.filter((part) => part.visible && part.group !== 'seat'), off = new Set(OFF.flatMap(({ groups }) => groups));
for (const { name, group } of seen) if (!off.has(group)) throw new Error(`${name} never leaves`);
const groups = [...off].map((group) => {
  const own = seen.filter((part) => part.group === group); if (!own.length) throw new Error(`the package has no "${group}"`);
  return { group, mesh: join(...own.map(({ position, index }) => ({ position: [...position], normal: [...position], index: [...index] }))) };
});
// (rubber may brush the edge it is pulled off by as much as the package's own check allows; everything else by next to nothing)
const RUBBER = .6, OTHER = .1, SELF = .02;
const sheet = seatSheet({ round: 36, step: 8, across: 4 }), coarse = seatSheet({ round: 16, across: 4 });
const corners = Array.from({ length: coarse.count }, (unused, i) => `${Math.round(coarse.flat[2 * i] * 1e5)},${Math.round(coarse.flat[2 * i + 1] * 1e5)}`);
const foldOf = (which, state) => ({ position: Float64Array.from(foldSheet(which, state).position), index: which.index });

function walk(change = (state) => state, { self = true, only = () => true } = {}) {
  const found = new Map(), rest = new Map(); let pairs = 0, itself = 0;
  const note = (key, t, deep) => { const one = found.get(key) || { from: t, to: t, deep: 0 }; one.to = t; one.deep = Math.max(one.deep, deep); found.set(key, one); };
  for (let step = 0; step <= steps; step++) {
    const t = step / steps, state = change(stateAt(t), t), at = new Map(state.parts.map((part) => [part.group, part]));
    if (self) { itself = Math.max(itself, mm(selfCrossing(foldOf(coarse, state.sheet), corners).deep)); if (itself > SELF && !found.has('the sheet itself')) note('the sheet itself', t, itself); }
    const here = groups.filter(({ group }) => at.get(group).seen > 0 && only(group));
    if (!here.length) continue;
    const metal = foldOf(sheet, state.sheet);
    here.forEach((A, i) => {
      const a = at.get(A.group).by, look = (key, B, by, may) => { pairs++; const deep = mm(crossing(A.mesh, B, { by }).deep); if (!step) rest.set(key, deep); else if (deep - rest.get(key) > may) note(key, t, deep - rest.get(key)); };
      look(`${A.group} | sheet`, metal, a, A.group.startsWith('edging') ? RUBBER : OTHER);
      here.slice(i + 1).forEach((B) => look(`${A.group} | ${B.group}`, B.mesh, a.map((v, c) => v - at.get(B.group).by[c]), OTHER));
    });
  }
  return { found, pairs, itself };
}
const say = ({ found }) => { for (const [key, { from, to, deep }] of found) console.log(`   ${key}   from ${from.toFixed(3)} to ${to.toFixed(3)}, ${round(deep)} mm deeper than as it stands`); };

const card = walk();
console.log(`card: ${steps + 1} states, ${card.pairs} pairs tried, the sheet at most ${round(card.itself)} mm through itself: ${card.found.size ? 'runs into something' : 'clear'}`); say(card);
// Three things wrong, and each must be caught.
const stay = (names) => (state) => ({ ...state, parts: state.parts.map((part) => (names.includes(part.group) ? { ...part, by: [0, 0, 0], seen: 1 } : part)) });
const controls = [
  ['a side’s edging left on while the side opens', stay(['edging-wing-lip-left']), { self: false, only: (group) => group === 'edging-wing-lip-left' }, /edging-wing-lip-left \| sheet/],
  ['the upper tube left on while the back lies down', stay(['frame-upper']), { self: false, only: (group) => group === 'frame-upper' }, /frame-upper \| sheet/],
  ['the back folded a fifth further than it stands', (state) => ({ ...state, sheet: { ...state.sheet, bends: { ...state.sheet.bends, pan: 1.2 } } }), { only: () => false }, /sheet itself/],
];
let missed = 0;
for (const [name, change, options, expected] of controls) {
  const control = walk(change, options), caught = [...control.found.keys()].some((key) => expected.test(key));
  if (!caught) missed++;
  console.log(`control, ${name}: ${caught ? 'caught' : 'NOT caught'}`); say(control);
}
process.exitCode = card.found.size || missed ? 1 : 0;
