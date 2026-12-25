// Does anything run into anything while the homepage card plays?
//
//   node tools/home-models-20261224/projects/scanner/clearance.mjs [--steps 90]     exit code 1 when a part runs into another, or when the control finds nothing
//
// The poses are the card's own (card.mjs) in the package's stored movement (cardPose), the meshes and the test those of tools/scanner-20261223:
// triangle against triangle, in millimetres, belt and sleeves bent as they are drawn. What touches at rest or is meant to touch is listed there
// (check.mjs, TOUCHING and PRESSED). The control plays the same card with the carriage sent 60 mm too far, into the block at the end of its rods.
import { readFileSync } from 'node:fs';
import { cardPose, REST } from '../../../../studio-scanner-motion-20261223.js';
import { PRESSED, TOUCHING } from '../../../scanner-20261223/check.mjs';
import { bodies, contacts } from '../../../scanner-20261223/contact.mjs';
import { readPackage } from '../../../steering-assembly-20261223/check.mjs';
import card from './card.mjs';

const steps = Number(process.argv[process.argv.indexOf('--steps') + 1]) || 90, { manifest } = JSON.parse(readFileSync(new URL('./project.json', import.meta.url), 'utf8')).package;
const list = bodies(readPackage(manifest.replace('assets/studio-motion/', ''))), rest = contacts(list, REST), moving = (a, b) => a.ride !== b.ride || a.deforms || b.deforms;
const like = (pattern, name) => new RegExp(`^${pattern.replace('*', '.*')}$`).test(name);
const meant = (pair, deep) => { const [x, y] = pair.split(' + '); return [...TOUCHING, ...PRESSED].some(({ a, b, deepest }) => deep <= deepest && ((like(a, x) && like(b, y)) || (like(a, y) && like(b, x)))); };

function walk(change = (pose) => pose) {
  const found = new Map(), seen = new Set();
  for (let step = 0; step <= steps; step++) {
    const pose = change(cardPose(card.progress(step / steps)), step / steps), key = [pose.lift.toFixed(3), pose.across.toFixed(3)].join();   // (the way back is the way out)
    if (seen.has(key)) continue; seen.add(key);
    for (const [pair, deep] of contacts(list, pose, { only: moving })) {
      if (deep <= Math.max(.03, (rest.get(pair) || 0) + .03) || meant(pair, deep)) continue;
      if (!(found.get(pair)?.deep > deep)) found.set(pair, { deep, at: +(step / steps).toFixed(3) });
    }
  }
  return { found, poses: seen.size };
}
const say = ({ found }) => { for (const [pair, { deep, at }] of found) console.log(`   ${pair}   ${deep} mm, worst at ${at}`); };
const played = walk(), control = walk((pose) => ({ ...pose, across: Math.min(200, pose.across * 1.6) }));
console.log(`card: ${played.poses} poses, ${list.length} parts: ${played.found.size ? 'runs into something' : 'clear'}`); say(played);
const caught = [...control.found.keys()].some((pair) => pair.includes('end_block_right'));
console.log(`control, the carriage sent too far: ${caught ? 'caught' : 'NOT caught'} (${control.found.size} pairs)`);
process.exitCode = played.found.size || !caught ? 1 : 0;
