// Does anything run into anything while the homepage card plays?
//
//   node tools/home-models-20261224/projects/aura/clearance.mjs [--steps 298]     exit code 1 when a part runs into another, or when a control finds nothing
//
// The poses are the card's own (card.mjs), the meshes and the test those of tools/aura-20261223: triangle against triangle, every part drawn in by
// 0.05 mm, in millimetres. Both chains count for as long as they are seen. The controls play the same card with one thing wrong and must be caught.
import { crossing, module_, seated, shift, still } from '../../../aura-20261223/clearance.mjs';
import { during } from '../../page/motion.mjs';
import { CHAIN_GONE, MOTOR, MOVES, WHEEL } from './card.mjs';

const steps = Number(process.argv[process.argv.indexOf('--steps') + 1]) || 298;
const list = module_(-1).filter((part) => part.group !== 'deck_screws');   // the deck is not in the picture, nor are its screws
const moving = new Set(MOVES.flatMap(([groups]) => groups)), known = new Set(list.map((part) => part.group));
for (const group of moving) if (!known.has(group)) throw new Error(`the card moves "${group}", which the module does not have`);

function walk(moves) {
  const found = new Map(), groupOf = new Map(moves.flatMap((move, i) => move[0].map((name) => [name, i]))); let pairs = 0;
  for (let step = 0; step <= steps; step++) {
    const t = step / steps, share = moves.map(([, , from, to]) => during(t, from, to)), at = moves.map(([, way], i) => shift(way.map((v) => v * share[i])));
    const place = (part) => (groupOf.has(part.group) ? at[groupOf.get(part.group)] : still), chain = during(t, ...CHAIN_GONE) < 1;
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const a = list[i], b = list[j], ga = groupOf.get(a.group) ?? -1, gb = groupOf.get(b.group) ?? -1;
      if (ga === gb || (!share[ga] && !share[gb])) continue;                                    // they stand to each other as at rest
      if (!chain && (a.group === 'drive_chain' || b.group === 'drive_chain')) continue;
      if (seated(a.name, b.name)) continue;
      pairs++;
      const point = crossing(a.solid, place(a), b.solid, place(b));
      if (!point) continue;
      const key = `${a.name} | ${b.name}`, one = found.get(key) || { from: t, to: t, point: point.map((v) => +v.toFixed(1)) };
      one.to = t; found.set(key, one);
    }
  }
  return { found, pairs };
}
const say = ({ found }) => { for (const [key, { from, to, point }] of found) console.log(`   ${key}   from ${from.toFixed(3)} to ${to.toFixed(3)}, first at ${point}`); };

const card = walk(MOVES);
console.log(`card: ${steps + 1} poses, ${card.pairs} pairs of parts tried: ${card.found.size ? 'runs into something' : 'clear'}`); say(card);
// Two things wrong: the axle left in, so that the wheel has to drop through it, and the motor off before its chain is gone.
const wrong = {
  'the axle left in': [MOVES.filter(([groups]) => !groups.includes('axle')), (a, b) => a.group === 'axle' && WHEEL.includes(b.group)],
  'the motor off with its chain still on': [MOVES.map((move) => (move[0] === MOTOR ? [MOTOR, move[1], 0, .4] : move)), (a, b) => a.group === 'motor_sprocket' && b.group === 'drive_chain'],
};
let missed = 0;
for (const [name, [moves, expected]] of Object.entries(wrong)) {
  const control = walk(moves), part = (title) => list.find((one) => one.name === title), pairs = [...control.found.keys()].map((key) => key.split(' | ').map(part));
  const caught = pairs.some(([a, b]) => expected(a, b) || expected(b, a));
  if (!caught) missed++;
  console.log(`control, ${name}: ${caught ? 'caught' : 'NOT caught'}`); say(control);
}
process.exitCode = card.found.size || missed ? 1 : 0;
