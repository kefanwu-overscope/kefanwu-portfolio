// Does anything run into anything while the homepage card plays?
//
//   node tools/home-models-20261224/projects/javelin/clearance.mjs [--steps 298]     exit code 1 when a part runs into another, or when a control finds nothing
//
// The poses are the card's own: its pose() is called as the page calls it, with a pick() that only keeps the placements. The meshes and the test, triangle against
// triangle, are those of tools/javelin-20261223/check.mjs. Parts of one group are one assembly; what does not move against each other is as at rest. The
// controls play the same card with one thing wrong and must be caught.
import fs from 'node:fs';
import { decode, readPackage } from '../../../steering-assembly-20261223/check.mjs';
import { cuts, tree, turn } from '../../../javelin-20261223/check.mjs';
import { matches } from '../../page/select.mjs';
import card from './card.mjs';

const steps = Number(process.argv[process.argv.indexOf('--steps') + 1]) || 298, MM = 2.8 / 543.7;
const project = JSON.parse(fs.readFileSync(new URL('./project.json', import.meta.url), 'utf8'));
const pack = readPackage(project.package.manifest.replace(/^.*studio-motion\//, '')), trees = new Map();
const list = pack.manifest.nodes.map((node) => {
  const key = JSON.stringify(node.geometry);
  if (!trees.has(key)) trees.set(key, tree(decode(pack, node.geometry.position), decode(pack, node.geometry.index)));
  return { name: node.name, group: node.group, hidden: node.visible === false, materials: (node.materialIndices || [0]).map((slot) => pack.manifest.materials[slot]?.name || ''), mesh: trees.get(key), position: node.transform.position, matrix: turn(node.transform.quaternion) };
});
const times = (a, b) => [0, 1, 2].flatMap((i) => [0, 1, 2].map((j) => a[3 * i] * b[j] + a[3 * i + 1] * b[3 + j] + a[3 * i + 2] * b[6 + j]));
const carry = (m, v) => [0, 1, 2].map((i) => m[3 * i] * v[0] + m[3 * i + 1] * v[1] + m[3 * i + 2] * v[2]);

function placed(t, wrong) {
  const by = new Map();                                                                           // name -> { matrix, move, key, fade }
  const state = (part) => { if (!by.has(part.name)) by.set(part.name, { matrix: [1, 0, 0, 0, 1, 0, 0, 0, 1], move: [0, 0, 0], fade: 1, shown: !part.hidden }); return by.get(part.name); };
  const pick = (...selectors) => {
    const chosen = list.filter((part) => matches(selectors.flat(), part));
    if (!chosen.length) throw new Error(`the card moves ${JSON.stringify(selectors)}, which the aircraft does not have`);
    const handle = {
      move(v) { for (const part of chosen) { const s = state(part); s.move = s.move.map((x, k) => x + v[k]); } return handle; },
      turn(axis, radians, centre = [0, 0, 0]) {
        const half = radians / 2, m = turn([...axis.map((x) => x / Math.hypot(...axis) * Math.sin(half)), Math.cos(half)]);
        for (const part of chosen) { const s = state(part), from = carry(m, s.move.map((x, k) => x - centre[k])); s.matrix = times(m, s.matrix); s.move = from.map((x, k) => x + centre[k]); }
        return handle;
      },
      show(value) { for (const part of chosen) state(part).shown = value; return handle; },
      fade(value) { for (const part of chosen) state(part).fade *= value; return handle; },
    };
    return handle;
  };
  card.pose(t, { pick }); wrong?.(pick);
  return list.flatMap((part) => {
    const s = by.get(part.name); if (s ? !s.shown || s.fade <= 0 : part.hidden) return [];
    const matrix = s ? times(s.matrix, part.matrix) : part.matrix, position = s ? carry(s.matrix, part.position).map((x, k) => x + s.move[k]) : part.position, { mid, half } = part.mesh.nodes[0];
    return [{ ...part, matrix, position, key: s ? [...s.matrix, ...s.move].map((x) => x.toFixed(7)).join() : '', mid: carry(matrix, mid).map((x, k) => x + position[k]), half: carry(matrix.map(Math.abs), half) }];
  });
}
function walk(wrong) {
  const found = new Map(); let looks = 0;
  for (let step = 0; step <= steps; step++) {
    const now = placed(step / steps, wrong);
    for (let i = 0; i < now.length; i++) for (let j = i + 1; j < now.length; j++) {
      const a = now[i], b = now[j];
      if (a.key === b.key || a.group === b.group || [0, 1, 2].some((k) => Math.abs(a.mid[k] - b.mid[k]) > a.half[k] + b.half[k])) continue;
      looks++;
      if (!cuts(a.mesh, a, b.mesh, b)) continue;
      const pair = `${a.name} | ${b.name}`, one = found.get(pair) || { from: step / steps }; one.to = step / steps; found.set(pair, one);
    }
  }
  return { found, looks };
}
const say = (found) => { for (const [pair, { from, to }] of [...found].slice(0, 12)) console.log(`   ${pair}   from ${from.toFixed(3)} to ${to.toFixed(3)}`); };
const own = walk(); console.log(`card: ${steps + 1} poses, ${own.looks} pairs of parts tried: ${own.found.size ? 'runs into something' : 'clear'}`); say(own.found);
const controls = {
  'the cover 4 mm to the side': [(pick) => pick('group:cover').move([0, 4 * MM, 0]), /^cover|\| cover/],
  'a propeller 60 mm further in': [(pick) => pick('group:propeller_top_left').move([60 * MM, 0, 0]), /propeller_top_left/],
};
let missed = 0;
for (const [name, [wrong, expected]] of Object.entries(controls)) { const { found } = walk(wrong), caught = [...found.keys()].some((pair) => expected.test(pair)); if (!caught) missed++; console.log(`control, ${name}: ${caught ? 'caught' : 'NOT caught'}`); say(new Map([...found].slice(0, 3))); }
process.exitCode = own.found.size || missed ? 1 : 0;
