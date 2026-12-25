// Does anything run into anything while the homepage card plays?
//
//   node tools/home-models-20261224/projects/brakeSim/clearance.mjs [--steps 298]     exit code 1 when a part runs into another, or when a control finds nothing
//
// The poses are the card's own (card.mjs), here in millimetres about the disc's middle; the meshes and the test, triangle against triangle, are those of
// tools/brake-front-20261223/check.mjs. What touches as the brake stands is allowed. The controls play the card with one thing wrong and must be caught.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { joined, pairsOf, readPackage, watcher } from '../../../brake-front-20261223/check.mjs';
import { AIR, angleAt, DISC, FAR, GAP, NEAR, openAt, PRESS_FAR, PRESS_NEAR, pressAt } from './card.mjs';

const steps = Number(process.argv[process.argv.indexOf('--steps') + 1]) || 298, root = new URL('../../../../', import.meta.url);
const { package: { manifest } } = JSON.parse(readFileSync(new URL('project.json', import.meta.url), 'utf8'));
const { parts } = readPackage(fileURLToPath(new URL(manifest, root)));
const turns = (part) => DISC.includes(part.group), bodies = [joined('disc', 'rotor', parts.filter(({ group }) => group === 'rotor')), ...parts.filter(({ group }) => group !== 'rotor')];
for (const name of [...NEAR, ...FAR]) if (!bodies.some((body) => body.name === name)) throw new Error(`The card moves "${name}", which the brake does not have`);
for (const { name, group } of bodies) if (!turns({ group }) && !NEAR.includes(name) && !FAR.includes(name)) throw new Error(`"${name}" is left standing by the card`);
const pairs = pairsOf(bodies, (a, b) => !(turns(a) && turns(b)));   // (the disc's own go round as one)
const SEATED = ['pad_outboard_backing | pad_outboard_lining', 'pad_inboard_backing | pad_inboard_lining', 'caliper_outboard | caliper_inboard'];

function walk({ slip = 0, further = 0 } = {}) {
  const look = watcher(bodies);
  for (let step = 0; step <= steps; step++) {
    const t = step / steps, open = openAt(t), press = pressAt(t), half = -angleAt(t) * Math.PI / 360, way = (GAP + AIR * open + further) * press;
    look.look(bodies.map((body) => {
      if (turns(body)) return { p: [slip * open, 0, 0], q: [Math.sin(half), 0, 0, Math.cos(half)] };
      const near = NEAR.includes(body.name), out = (near ? 1 : -1) * AIR * open, squeeze = PRESS_NEAR.includes(body.name) ? -way : PRESS_FAR.includes(body.name) ? way : 0;
      return { p: [out + squeeze, 0, 0], q: [0, 0, 0, 1] };
    }), t.toFixed(3), pairs);
  }
  return Object.entries(look.found).filter(([pair]) => !SEATED.includes(pair)).map(([pair, { first, places }]) => `${pair}: first at ${first}, ${places} places`);
}
const card = walk(); console.log(`card: ${steps + 1} poses, ${pairs.length} pairs of parts: ${card.length ? 'runs into something' : 'clear'}`); card.forEach((line) => console.log(`   ${line}`));
let missed = 0;
for (const [name, wrong] of Object.entries({ 'the pads pressed 0.2 mm too far': { further: 0.2 }, 'the disc 2 mm along its axle': { slip: 2 } })) {
  const found = walk(wrong).filter((line) => /disc/.test(line) && /pad_/.test(line)); if (!found.length) missed++;
  console.log(`control, ${name}: ${found.length ? 'caught' : 'NOT caught'}`); found.forEach((line) => console.log(`   ${line}`));
}
process.exitCode = card.length || missed ? 1 : 0;
