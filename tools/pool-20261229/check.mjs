// The launcher's tour and card, part against part: POOL_CAD=<the private meshes> node tools/pool-20261229/check.mjs [--fps 30] [--list]
// Every moment in which parts move against each other is walked, every pair of two units looked at triangle by triangle. Two parts may meet only
// where they meet in the launcher at rest (screws in holes, plates in slots); pairs that slide on each other are named below with their reason. The
// chain and the tubing change their shape: they are written afresh for a set of poses. Exit code 1 when anything else meets.
// Two controls have to be caught: the pinion half a tooth wrong, and the lathe's tool begun 14 mm past the bar's end, in the tailstock's centre.
import { readdirSync, readFileSync } from 'node:fs';
import { pairsOf, watcher } from '../brake-front-20261223/check.mjs';
import { atRest } from './package.mjs';
import { parts } from './parts.mjs';
import { prepareTimeline } from './times.mjs';
import { chainPins, IDLER, IDLER_SET, FULL, REST, turnOf, UNIT as U } from '../../pool-frame-20261229.js';
import { aboutY, writeChain, writeTube } from '../../pool-shapes-20261229.js';
import { TOUR } from '../../project-model-tour-pool-20261229.js';
import { channelsAt } from '../home-models-20261224/projects/pool/card.mjs';
import { RESTING, RIG, SCENE } from '../../project-model-tour-pool-rig-20261229.js';
const root = new URL('../../assets/studio-motion/pool-20261230/', import.meta.url), manifest = JSON.parse(readFileSync(new URL(readdirSync(root).find((name) => name.startsWith('manifest.')), root)));
const fps = Number(process.argv[process.argv.indexOf('--fps') + 1]) || 30, list = process.argv.includes('--list'), state = RIG.prepare(manifest);
const SOFT = new Set(['chain', 'tube_0', 'tube_1', 'clear_glint', 'clear_line', 'mark_motor', 'mark_rack', 'ball', 'test_bolt', 'epoxy', 'rocker_marks']);
const all = parts().filter((p) => p.mesh), bodies = all.filter((p) => !SOFT.has(p.name)).map((p) => ({ name: p.name, group: p.group, position: Float64Array.from(atRest(p).position), index: Array.from(p.mesh.index) }));
const LAUNCHER = new Set(['chuck', 'turning_tool', 'vise', 'vise_jaw', 'end_mill', 'plasma_table', 'torch', 'tailstock', 'live_centre']);
const pairs = pairsOf(bodies, (a, b) => a.group !== b.group && !LAUNCHER.has(a.group) && !LAUNCHER.has(b.group)), tools = pairsOf(bodies, (a, b) => a.group !== b.group && LAUNCHER.has(a.group) && LAUNCHER.has(b.group));
const placeAt = (c) => { const pose = RIG.pose(state, { channels: c }); return bodies.map((part) => RIG.transform(state, pose, { name: part.name })); };
const HIDES = ['solo', 'bare', 'open', 'near']; // (what a beat only hides is walked too)
function walk(moments, set, off = null, past = 0) {
  const look = watcher(bodies), seen = new Set();
  for (const { label, c: given, hidden } of moments) {
    const c = { ...given }; for (const name of HIDES) c[name] = 0;
    const key = JSON.stringify([c.scene, c.rack, c.cue, c.held, c.lift, c.idler, c.rocker, ...(set === tools ? [c.turn, c.back, c.mill, c.raise, c.grip, c.torch] : []), [...hidden].filter((n) => n.startsWith('trigger')).length]); if (seen.has(key)) continue; seen.add(key);
    look.look(placeAt(c).map((p, i) => { if (p.visible === false) return null; const q = off && bodies[i].group === 'pinion' ? off : p.quaternion; return { p: p.position.map((v, k) => v / U + (k === 0 && bodies[i].group === 'turning_tool' ? past : 0)), q }; }), label, set);
  }
  return { found: look.found, poses: seen.size };
}
// Pairs that slide on each other, by their own size: a boss in its slot, a bar along a wall, the cue in its holes; the rocker dips into its frame.
const SLIDES = ['latch_near | trigger_bar_1', 'latch_far | trigger_bar_2', 'switch_boot | rocker'];
const none = new Set(), rest = walk([{ label: 'rest', c: RESTING, hidden: none }], pairs), seated = new Set(Object.keys(rest.found));
if (list) console.log(`at rest: ${[...seated].join('; ')}`);
const timeline = prepareTimeline(TOUR, fps), launcher = timeline.filter(({ c }) => c.scene === SCENE.launcher), tour = walk(launcher, pairs), extra = Object.entries(tour.found).filter(([pair]) => !seated.has(pair) && !SLIDES.includes(pair));
console.log(`mechanism: ${launcher.length} moments, ${tour.poses} poses, ${pairs.length} pairs, ${seated.size} seated: ${extra.length ? 'runs into something' : 'clear'}`); for (const [pair, { first, places }] of extra) console.log(`   ${pair}: first at ${first}, ${places} places`);
const card = Object.keys(walk(Array.from({ length: 300 }, (unused, i) => ({ label: `card ${(i / 299).toFixed(3)}`, c: channelsAt(i / 299), hidden: none })), pairs).found).filter((pair) => !seated.has(pair) && !SLIDES.includes(pair)); console.log(`card: ${card.length ? card.join('; ') : 'clear'}`);
const making = timeline.filter(({ c }) => c.scene !== SCENE.launcher && c.scene !== SCENE.join), tool = walk(making, tools), odd = Object.keys(tool.found).filter((pair) => pair !== 'live_centre | tailstock'); // (the centre's shank sits in the tailstock's barrel)
 console.log(`machines: ${tool.poses} poses: ${odd.length ? odd.join('; ') : 'clear'}`);
// the chain on its wheels and past everything else, the tubing through its holes
const hard = ['sprocket_rack', 'sprocket_motor', 'idler_wheel', 'side_plate', 'cover', 'motor_mount', 'motor_screws', 'motor_hub', 'pinion', 'sprocket_mount', 'pinion_screws', 'idler_bolt', 'idler_spacer', 'rack', 'spacers', 'spacer_screws', 'cue_base', 'cue', 'front_plate', 'offset_plate', 'front_standoffs', 'latch_near', 'latch_far', 'trigger_bar_1', 'trigger_bar_2', 'floor', 'shaft_collars', 'battery_box'], soft = {};
const still = bodies.filter((b) => hard.includes(b.name)), source = Object.fromEntries(all.filter((p) => SOFT.has(p.name)).map((p) => [p.name, p]));
for (let k = 0; k <= 24; k++) {
  const rack = REST.rack + (FULL.rack - REST.rack) * k / 24, cue = rack + 4.6, idler = k < 4 ? IDLER.loose + (IDLER_SET - IDLER.loose) * k / 4 : IDLER_SET, c = { ...RESTING, rack, cue, idler }, pose = RIG.pose(state, { channels: c });
  const shapes = [['chain', (p, n, m) => writeChain(p, n, m, chainPins(IDLER.loose, 0), idler, turnOf(rack))], ['tube_0', (p, n) => writeTube(p, n, 0, cue)], ['tube_1', (p, n) => writeTube(p, n, 1, cue)]].map(([name, write]) => { const m = source[name].mesh, position = [], normal = []; write(position, normal, m); return { name, group: name, position: Float64Array.from(position), index: Array.from(m.index) }; });
  const now = [...shapes, ...still], look = watcher(now); look.look(now.map((b, i) => (i < 3 ? { p: [0, 0, 0], q: [0, 0, 0, 1] } : (() => { const p = RIG.transform(state, pose, { name: b.name }); return { p: p.position.map((v) => v / U), q: p.quaternion }; })())), `pull ${k}/24`, pairsOf(now, (a, b) => a.name === 'chain' || (a.name.startsWith('tube') && !b.name.startsWith('tube'))).filter(([i, j]) => !(i > 2 && j > 2)));
  for (const [pair, unused] of Object.entries(look.found)) { soft[pair] ||= { count: 0, places: 0 }; soft[pair].count += 1; soft[pair].places = Math.max(soft[pair].places, look.found[pair].most); }
}
console.log(`chain and tubing, 25 poses: ${Object.entries(soft).map(([pair, { count, places }]) => `${pair} (${count} poses, ${places})`).join('; ') || 'clear'}`);
const wrong = Object.keys(walk([{ label: 'control', c: RESTING, hidden: none }], pairs, aboutY(turnOf(REST.rack) + Math.PI / 20)).found).filter((pair) => !seated.has(pair)); console.log(`control, the pinion half a tooth wrong: ${wrong.length ? `caught (${wrong.join('; ')})` : 'NOT caught'}`);
const late = Object.keys(walk([{ label: 'control', c: { ...RESTING, scene: SCENE.lathe, turn: 0.0001, back: 0 }, hidden: none }], tools, null, 14).found).filter((pair) => /turning_tool/.test(pair)); console.log(`control, the lathe's tool 14 mm further back: ${late.length ? `caught (${late.join('; ')})` : 'NOT caught'}`);
process.exitCode = extra.length || card.length || odd.length || Object.keys(soft).length || !wrong.length || !late.length ? 1 : 0;
