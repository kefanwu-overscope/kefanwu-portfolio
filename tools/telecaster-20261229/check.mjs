// The guitar's tour and card, part against part: node tools/telecaster-20261229/check.mjs [--fps 15]
// Reads the published package itself. Every moment in which units of the finished guitar, the strips, the clamps or the template move against each
// other is walked; two parts of different units may meet only where they meet in the finished guitar (screws in their holes, the neck in its
// pocket). Left out: strings and wires (they are laid along their way), the cutter, the bits and the sanding block, which work in the wood, and
// the skins that stand for uncut wood. The control sets the pickguard 3 mm too low and has to be caught. Exit code 1 when anything else runs into something.
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { pairsOf, readPackage, watcher } from '../brake-front-20261223/check.mjs';
import { prepareTimeline } from './times.mjs';
import { UNIT } from '../../telecaster-frame-20261229.js';
import { TOUR } from '../../project-model-tour-telecaster-20261229.js';
import { RESTING, RIG } from '../../project-model-tour-tele-rig-20261229.js';
import { partsAt } from '../home-models-20261224/projects/telecaster/card.mjs';
const root = new URL('../../', import.meta.url), folder = 'assets/studio-motion/telecaster-20261229/', file = readdirSync(new URL(folder, root)).find((name) => name.startsWith('manifest.'));
const { manifest, parts } = readPackage(fileURLToPath(new URL(folder + file, root))), at = process.argv.indexOf('--fps'), fps = at > 0 ? Number(process.argv[at + 1]) : 15, state = RIG.prepare(manifest), nodes = new Map(manifest.nodes.map((n) => [n.name, n]));
const unit = (part) => nodes.get(part.name).group, OUT = /^(strings|wires|uncut|plug|layout|router|bit_|drill|sand|masks|can|glue|laser|scraper|hold|gantry|brush)/, bodies = parts.filter((p) => !OUT.test(unit(p)) && !/^layout/.test(p.name));
const pairs = pairsOf(bodies, (a, b) => unit(a) !== unit(b));
function walk(list, low = 0) {
  const look = watcher(bodies), seen = new Set();
  for (const { label, c, hidden, card } of list) {
    const pose = RIG.pose(state, { channels: c }), places = bodies.map((part) => { if (hidden.has(part.name)) return null; const p = RIG.transform(state, pose, { name: part.name }); if (p.visible === false) return null; const more = card ? card(unit(part)) : [0, 0, 0]; return { p: p.position.map((v, k) => v / UNIT + more[k] - (low && k === 2 && unit(part) === 'guard' ? low : 0)), q: p.quaternion }; });
    const key = JSON.stringify(places.map((p) => p && p.p.concat(p.q).map((v) => v.toFixed(3)))); if (seen.has(key)) continue; seen.add(key); look.look(places, label, pairs);
  }
  return { found: look.found, poses: seen.size };
}
const none = new Set(), seated = new Set(Object.keys(walk([{ label: 'rest', c: RESTING, hidden: none }]).found)), FLUSH = (pair) => /^(strip_\d+ \| strip_\d+|strip_01 \| clamp_screw_\d|strip_17 \| clamp_jaw_\d|clamp_pipe_(\d) \| clamp_jaw_\2)$/.test(pair); // (faces pressed together by the clamps, and a jaw on its own pipe)
const others = (found) => Object.entries(found).filter(([pair]) => !seated.has(pair) && !FLUSH(pair));
const timeline = prepareTimeline(TOUR, fps), tour = walk(timeline), extra = others(tour.found);
console.log(`tour: ${timeline.length} moments, ${tour.poses} poses, ${pairs.length} pairs, ${seated.size} seats: ${extra.length ? 'runs into something' : 'clear'}`); for (const [pair, { first, places, most }] of extra) console.log(`   ${pair}: first at ${first}, ${places} places, ${most} crossings`);
const card = others(walk(Array.from({ length: 151 }, (unused, i) => ({ label: (i / 150).toFixed(3), c: RESTING, hidden: none, card: partsAt(i / 150) }))).found); console.log(`card: ${card.length ? card.map(([pair, { first }]) => `${pair} at ${first}`).join('; ') : 'clear'}`);
const control = others(walk([{ label: 'control', c: RESTING, hidden: none }], 3).found); console.log(`control, the pickguard 3 mm too low: ${control.length ? `caught (${control.length} pairs)` : 'NOT caught'}`);
process.exitCode = extra.length || card.length || !control.length ? 1 : 0;
