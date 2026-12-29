// The guitar's tour and card, part against part: node tools/telecaster-20261229/check.mjs [--fps 15]
// Reads the published package itself. Every moment in which units of the finished guitar, the strips, the clamps or the template move against each
// other is walked; two parts of different units may meet only where they meet in the finished guitar (screws in their holes, the neck in its
// pocket). Left out: strings and wires (they are laid along their way), the cutter, the bits and the sanding block, which work in the wood, and
// the skins that stand for uncut wood. The control sets the pickguard 3 mm too low and has to be caught.
// The wires' ways are walked on their own: the long bit, its chuck and the drill against the drilled strips; there the bit 1 mm aside has to be caught.
// The pickguard's own triangles are laid against the body's edge, its drawing, its screws and the parts beside it (guard.mjs); there the package of 2027-01-18, whose waist was filled, has to be caught. Exit code 1 when anything else runs into something.
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { pairsOf, readPackage, watcher } from '../brake-front-20261223/check.mjs';
import { CENTRE, UNITS_PER_MM } from '../brake-front-20261223/parts.mjs';
import { guardFaults } from './guard.mjs';
import { prepareTimeline } from './times.mjs';
import { UNIT } from '../../telecaster-frame-20261229.js';
import { TOUR } from '../../project-model-tour-telecaster-20270119.js';
import { PRE_END, RESTING, RIG } from '../../project-model-tour-tele-rig-20270119.js';
import { partsAt } from '../home-models-20261224/projects/telecaster/card.mjs';
const root = new URL('../../', import.meta.url), folder = 'assets/studio-motion/telecaster-20270120/', file = readdirSync(new URL(folder, root)).find((name) => name.startsWith('manifest.'));
const { manifest, parts } = readPackage(fileURLToPath(new URL(folder + file, root))), at = process.argv.indexOf('--fps'), fps = at > 0 ? Number(process.argv[at + 1]) : 15, state = RIG.prepare(manifest), nodes = new Map(manifest.nodes.map((n) => [n.name, n]));
// The reader gives the brake's millimetres about the brake's middle: back to this package's own (every part here is stored in its place in the finished guitar).
const ownPlaces = ({ manifest: { nodes: list }, parts: all }) => { const own = new Map(list.map((n) => [n.name, n])); for (const part of all) { const { position, quaternion } = own.get(part.name).transform; if ([...position, ...quaternion.slice(0, 3)].some((v) => Math.abs(v) > 1e-9)) throw new Error(`${part.name}: stored out of its place`); part.position = part.position.map((v, i) => (v * UNITS_PER_MM + CENTRE[i % 3]) / UNIT); } return all; };
ownPlaces({ manifest, parts });
const unit = (part) => nodes.get(part.name).group, OUT = /^(strings|wires|uncut|plug|layout|router|bit_|drill|sand|masks|can|glue|laser|scraper|hold|gantry|brush)/, bodies = parts.filter((p) => !OUT.test(unit(p)) && !/^(layout|whole_)/.test(p.name));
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
const tools = parts.filter((p) => ['drill', 'bit_way'].includes(unit(p))), strips = bodies.filter((p) => /^strip_/.test(p.name)), work = [...tools, ...strips], meeting = pairsOf(work, (a, b) => tools.includes(a) !== tools.includes(b));
// (the drill comes on stage from 0.6 of its clock, when the strips that stay out have gone)
const boring = (aside = 0) => { const look = watcher(work); let poses = 0; for (const { label, c, hidden } of prepareTimeline(TOUR, 60)) { if (!(c.pre > 0.55 && c.pre < PRE_END)) continue; poses++; const pose = RIG.pose(state, { channels: c }); look.look(work.map((part) => { if (hidden.has(part.name)) return null; const p = RIG.transform(state, pose, { name: part.name }); return p.visible === false ? null : { p: p.position.map((v, k) => v / UNIT + (k === 2 && tools.includes(part) ? aside : 0)), q: p.quaternion }; }), label, meeting); } return { poses, found: Object.entries(look.found) }; };
const drilled = boring(), wrong = boring(1).found; console.log(`the ways in the strips: ${drilled.poses} moments, ${meeting.length} pairs: ${drilled.found.length ? drilled.found.map(([pair, { first }]) => `${pair} at ${first}`).join('; ') : 'clear'}`); console.log(`control, the bit 1 mm aside: ${wrong.length ? `caught (${wrong.map(([pair]) => pair).join('; ')})` : 'NOT caught'}`);
const sheet = guardFaults(parts), { gaps, screws } = sheet.figures, filled = guardFaults(ownPlaces(readPackage(fileURLToPath(new URL('assets/studio-motion/telecaster-20270118/manifest.459e9e074678c6c3.json', root))))).wrong.filter((line) => / out over | faces cover /.test(line));
console.log(`the pickguard: ${sheet.wrong.length ? sheet.wrong.join('; ') : `inside the body's edge by ${sheet.figures.guard_white.inside} mm or more, faces ${Object.keys(sheet.figures).filter((k) => sheet.figures[k].faces).map((k) => `${sheet.figures[k].faces[0]} of ${sheet.figures[k].want}`).join(', ')} mm2, screws ${Math.min(...screws)} mm or more inside the red, gaps ${Object.entries(gaps).map(([k, v]) => `${k} ${v}`).join(', ')}`}`);
console.log(`control, the pickguard of 2027-01-18: ${filled.length ? `caught (${filled.join('; ')})` : 'NOT caught'}`);
process.exitCode = sheet.wrong.length || !filled.length || drilled.found.length || !wrong.length || extra.length || card.length || !control.length ? 1 : 0;
