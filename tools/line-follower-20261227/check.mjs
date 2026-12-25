// The line follower's tour and card, part against part: node tools/line-follower-20261227/check.mjs [--fps 30]
// Reads the published package itself. Every moment in which parts move against each other is walked; two parts of different units may meet only
// where they meet in the finished car (screws in their holes, boards on their pins, wires in their headers). Exit code 1 when anything else does.
// The control sets the wing 6 mm too low and has to be caught.
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { pairsOf, readPackage, watcher } from '../brake-front-20261223/check.mjs';
import { prepareTimeline, channelAt } from './times.mjs';
import { TOUR } from '../../project-model-tour-lineFollower-20261227.js';
import { liftAt } from '../home-models-20261224/projects/lineFollower/card.mjs';
import { RESTING, RIG, unitOf } from '../../project-model-tour-line-rig-20261227.js';
const root = new URL('../../', import.meta.url), folder = 'assets/studio-motion/line-follower-20261227/', file = readdirSync(new URL(folder, root)).find((name) => name.startsWith('manifest.'));
const { manifest, parts } = readPackage(fileURLToPath(new URL(folder + file, root))), fps = Number(process.argv[process.argv.indexOf('--fps') + 1]) || 30, state = RIG.prepare(manifest);
const unit = (part) => unitOf(part.group) || part.group, bodies = parts, byName = new Map(manifest.nodes.map((node) => [node.name, node]));
const placeAt = (c) => { const pose = RIG.pose(state, { channels: c }); return bodies.map((part) => { const own = byName.get(part.name).transform, next = RIG.transform(state, pose, { name: part.name, position: own.position, quaternion: own.quaternion }); return { ...next, name: part.name }; }); };
const loom = (part) => part.slot === 'Jumper wire' || /^(signals|power|drive|links|switch_leads|battery_wires|plug_wires|first_wires|tie_)/.test(part.name);
const pairs = pairsOf(bodies, (a, b) => unit(a) !== unit(b) && !(loom(a) && loom(b)));
const MM = 144 / 2.100135326;
// Faces that lie on each other in the CAD, and so meet by rounding alone while the part comes to its seat or the whole car moves.
const FLUSH = [/^chassis$/, /^(motor_(brass|can)|clamp|array)_/], flush = (pair) => { const [a, b] = pair.split(' | '); return (FLUSH[0].test(a) && FLUSH[1].test(b)) || (FLUSH[0].test(b) && FLUSH[1].test(a)) || pair === 'breadboard | first_plate'; };
function walk(list, low = 0) {
  const look = watcher(bodies), seen = new Set();
  for (const { label, c, hidden } of list) {
    const key = JSON.stringify([c.first, c.wing, c.wingUp, c.up > 25 ? 0 : c.up, c.scale, c.build, c.wires, c.lever, c.bare, c.narrow, (c.spin / 5) | 0, [...hidden].join()]); if (seen.has(key)) continue; seen.add(key);
    look.look(placeAt(c).map((p, i) => { const off = p.visible === false || hidden.has(p.name) || (loom(bodies[i]) && c.wires < 1); if (off) return null; const at = p.position; return { p: [at[0] * MM, at[1] * MM, (at[2] - (low && unit(bodies[i]) === 'wing' ? low / MM : 0)) * MM], q: p.quaternion }; }), label, pairs);
  }
  return { found: look.found, poses: seen.size };
}
const rest = Object.keys(walk([{ label: 'rest', c: RESTING, hidden: new Set() }]).found), seated = new Set(rest);
// (the first car stands on the shared parts as its own CAD has them; its own seats are read from it standing)
for (const pair of Object.keys(walk([{ label: 'first', c: { ...RESTING, first: 1, wing: 0, scale: 1, up: 22 }, hidden: new Set() }]).found)) seated.add(pair);
const timeline = prepareTimeline(TOUR, fps), tour = walk(timeline), extra = Object.entries(tour.found).filter(([pair]) => !seated.has(pair) && !flush(pair));
console.log(`tour: ${timeline.length} moments, ${tour.poses} poses, ${pairs.length} pairs: ${extra.length ? 'runs into something' : 'clear'}`); for (const [pair, { first, places }] of extra) console.log(`   ${pair}: first at ${first}, ${places} places`);
const steps = Array.from({ length: 151 }, (unused, i) => ({ label: (i / 150).toFixed(3), c: { ...RESTING, wingUp: liftAt(i / 150) < 1e-6 ? 0 : liftAt(i / 150), spin: i * 1.4 }, hidden: new Set() })), card = Object.keys(walk(steps).found).filter((pair) => !seated.has(pair) && !flush(pair));
console.log(`card: ${card.length ? card.join('; ') : 'clear'}`);
const control = Object.keys(walk([{ label: 'control', c: RESTING, hidden: new Set() }], 6).found).filter((pair) => !seated.has(pair)); console.log(`control, the wing 6 mm too low: ${control.length ? `caught (${control.length} pairs)` : 'NOT caught'}`);
void channelAt; process.exitCode = extra.length || card.length || !control.length ? 1 : 0;
