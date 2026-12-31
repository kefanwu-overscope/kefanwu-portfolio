// The rules of POINT CLOUD NINE: node --test tools/play-tests/scan-core.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as core from '../../play/20270204/scan-core.js';
import { PEOPLE, HABITS, each, onKeys, play, table } from './scan-people.mjs';

const { HALL, THINGS, ROUNDS, STEP, middle, shown, wantedOf, roundOf, fits } = core, root = new URL('../../', import.meta.url);
const begin = (from = 1, seed = 1) => { const state = core.create({ seed, options: { from } }); while (state.phase === 'sweep') core.step(state, {}); return state; };
const run = (state, seconds, input = {}) => { const events = []; for (let t = 0; t < seconds && !state.done; t += STEP) { core.step(state, typeof input === 'function' ? input(state) : input); events.push(...state.events); } return events; };
const see = (state, thing = wantedOf(state)) => run(state, 0.9, () => ({ aim: middle(thing), scan: true })), at = (thing) => ({ mark: { x: middle(thing)[0], y: middle(thing)[1] } });
const has = (events, type) => events.find((e) => e.type === type);
const good = core.player(PEOPLE.good);

test('nine things and nine rounds, their pictures and shapes are there, and nothing of the two games that are gone', () => {
  assert.equal(THINGS.length, 9); assert.equal(ROUNDS.length, 9); assert.equal(new Set([...THINGS, ...ROUNDS].map((t) => t.id)).size, 18);
  for (const file of Object.values(HALL.files)) assert.ok(fs.existsSync(new URL(file, root)), file);
  for (const t of THINGS) { assert.match(t.name, /^[A-Z0-9][A-Za-z0-9 -]{2,13}$/); assert.equal(t.views.length, 3); }
  for (const r of ROUNDS) assert.ok(r.name.length <= 18 && r.say.length <= 40, r.id);
  assert.match(fs.readFileSync(new URL('tools/studio-play-20270119/scan-bake.py', root), 'utf8'), /'cfd', 'smelly'/);
});

test('two hundred deals of each round: all in the picture, nothing covers what is wanted, copies clearly larger or smaller, reflections inside their glass', () => {
  for (const [i, r] of ROUNDS.entries()) for (let seed = 1; seed <= 200; seed += 1) {
    const { things, mirrors, rovers } = core.create({ seed, options: { from: i + 1 } }), say = `round ${i + 1} seed ${seed}`, wanted = things.slice(0, r.finds); assert.equal(rovers.length, r.rovers, say); assert.equal(mirrors.length, r.mirrors, say); assert.equal(new Set(wanted.map((t) => t.id)).size, r.finds, say);
    for (const t of things) { if (t.rider !== undefined) continue; assert.ok(t.box[0] >= HALL.yaw[0] && t.box[2] <= HALL.yaw[1] && t.box[1] >= HALL.pitch[0] && t.box[3] <= HALL.pitch[1], say); if (t.of !== undefined && t.ghost === undefined) { const q = fits(t) / fits(things[t.of]); assert.ok(Math.max(q, 1 / q) >= 1.3, `${say}: ${q}`); } if (t.ghost !== undefined) { const b = mirrors[t.ghost].box, [x, y] = middle(t); assert.ok(x > b[0] && x < b[2] && y > b[1] && y < b[3], say); } }
    for (const w of wanted) for (const t of things) { if (t === w || t.rider !== undefined || w.rider !== undefined) continue; const x = Math.min(w.box[2], t.box[2]) - Math.max(w.box[0], t.box[0]), y = Math.min(w.box[3], t.box[3]) - Math.max(w.box[1], t.box[1]); assert.ok(x <= 0 || y <= 0, `${say}: ${w.id} and ${t.id}`); }
  }
});

test('the light of a shot: strongest in the middle, nothing outside its reach', () => {
  const spot = { x: 20, y: -15, r: 7, power: 1 }; assert.equal(core.lightOf(spot, 20, -15), 1); assert.ok(core.lightOf(spot, 24.5, -15) < 0.9 && core.lightOf(spot, 24.5, -15) > 0.1);
  for (const shot of [spot, { x: -30, y: 20, from: 4, to: 9, power: 0.5 }]) { const [l, low, r, high] = core.reachOf(shot); for (let x = -56; x <= 56; x += 0.7) for (let y = -46; y <= 38; y += 0.7) { const light = core.lightOf(shot, x, y); assert.ok(light >= 0 && light <= shot.power + 1e-9); if (x < l || x > r || y < low || y > high) assert.equal(light, 0); } }
});

test('a find: scan it, mark it; a mark in the dark finds nothing and says the same whether something stands there or not', () => {
  const state = begin(), t = wantedOf(state); for (const one of state.things) one.seen = 0; const here = run(state, 0.1, at(t)), charge = state.battery; run(state, 0.7); const there = run(state, 0.1, { mark: { x: -50, y: 30 } });
  assert.ok(has(here, 'nothing') && has(there, 'nothing') && !state.found); assert.ok(charge < 1); see(state); run(state, 0.3); const found = has(run(state, 0.2, at(t)), 'find'); assert.ok(found && state.wanted === 1 && t.found); const left = state.battery; run(state, 0.7); assert.ok(!has(run(state, 0.05, at(t)), 'nothing') && left - state.battery < 0.02, 'a second click costs nothing');
});

test('the wrong size costs charge and says which way it is wrong; so does a reflection', () => {
  for (const [round, want] of [[2, ['large', 'small']], [5, ['mirror']]]) { let done = 0; for (let seed = 1; seed < 40 && !done; seed += 1) { const state = begin(round, seed), copy = state.things.find((t) => t.of !== undefined && (t.ghost !== undefined) === (round === 5)); if (!copy) continue; state.wanted = copy.of; see(state, copy); run(state, 0.3); if (shown(copy) < core.DARK) continue; const was = state.battery, wrong = has(run(state, 0.05, at(copy)), 'wrong'); if (!wrong) continue; assert.ok(want.includes(wrong.how), wrong.how); assert.ok(was - state.battery > core.WRONG - 0.01); done = 1; } assert.ok(done, `round ${round}`); }
});

test('points fade in the rounds that say so, and stay in the others', () => {
  for (const [round, stays] of [[1, true], [4, false]]) { const state = begin(round); see(state); const t = wantedOf(state), was = shown(t); run(state, 6); assert.equal(shown(t) > 0.9 * was, stays, `round ${round}: ${was} ${shown(t)}`); }
});

test('the chain grows with finds that cost little beam, and only then', () => {
  const state = begin(3); state.rovers.length = 0; const next = () => { see(state); run(state, 0.2); return has(run(state, 0.2, at(wantedOf(state))), 'find'); }; assert.equal(next().chain, 1); assert.equal(next().chain, 2); run(state, core.CHAIN.within + 0.5, { aim: [-50, 30], scan: true }); assert.equal(next().chain, 1);
});

test('a robot left alone runs into the scanner; one that is held in the beam turns away and does not', () => {
  const alone = begin(3); let hit = null; for (let t = 0; t < 40 && !hit; t += 1) { alone.battery = 1; hit = has(run(alone, 1), 'bump'); } assert.ok(hit && alone.bumps === 1);
  const held = begin(3); let turned = 0; for (let t = 0; t < 60 / STEP; t += 1) { held.battery = 1; const r = held.rovers[0]; core.step(held, { aim: [r.yaw, r.pitch], scan: r.mood === 'come' }); turned += held.events.filter((e) => e.type === 'turned').length; assert.ok(r.d > 2.2, `it drives into the scanner: ${r.d}`); } assert.ok(turned >= 2 && !held.bumps, `${turned} ${held.bumps}`);
});

test('a robot is never walled in before the scanner: from one hit to the next it takes its time', () => {
  for (const from of [3, 6, 8, 9]) for (let seed = 1; seed <= 25; seed += 1) { const state = begin(from, seed), last = [-99, -99]; for (let t = 0; t < 30 / STEP; t += 1) { state.battery = 1; core.step(state, {}); for (const e of state.events) if (e.type === 'bump') { assert.ok(state.time - last[e.rover] > 5, `round ${from} seed ${seed}: ${(state.time - last[e.rover]).toFixed(1)} s`); last[e.rover] = state.time; } } }
});

test('what a robot carries can be had from it, and the head of round seven turns by itself', () => {
  const state = begin(6), chase = () => { state.battery = 1; const [x, y] = middle(wantedOf(state)); return { aim: [x, y], scan: true, mark: Math.round(state.time / STEP) % 80 === 0 ? { x, y } : false }; }; let first = null, second = null; for (let t = 0; t < 60 && !second; t += 1) for (const e of run(state, 1, chase).map((e) => ({ ...e }))) if (e.type === 'find') { if (e.thing === 0) first = e; if (e.thing === 1) second = e; } assert.ok(first && second); assert.equal(state.things[1].rider, 0);
  const stuck = begin(7), seen = new Set(); run(stuck, 8, (s) => { seen.add(Math.round(s.aim[0] / 20)); return { aim: [0, -10] }; }); assert.ok(seen.size >= 4, [...seen].join());
});

test('the charge is all there is: held down it is gone in the time the round gives, doing nothing it goes slowly', () => {
  for (const from of [1, 5, 9]) { const state = begin(from); run(state, 200, (s) => { s.rovers.length = 0; return { aim: [0, 30], scan: true }; }); assert.ok(state.done && state.why === 'empty'); const { beam, last } = roundOf(state), goes = (from === 1 ? 2 : 1) / (1 / last + 1 / beam); assert.ok(Math.abs(state.time - core.LOOK - goes) < 1.5, `${from}: ${state.time}, not ${goes}`); assert.equal(core.result(state).ok, false); }
});

test('from a later round; the same seed and hand give the same go; the state is plain data', () => {
  const late = core.create({ seed: 4, options: { from: 5 } }); assert.equal(late.round, 5); assert.equal(late.cleared, 4);
  const a = play(good(3), 3), b = play(good(3), 3); assert.deepEqual(core.result(a.state), core.result(b.state));
  const one = begin(6, 5); run(one, 3, { aim: [10, -12], scan: true }); const two = JSON.parse(JSON.stringify(one)); for (const s of [one, two]) run(s, 4, { aim: [-14, -9], scan: true }); assert.equal(JSON.stringify(one), JSON.stringify(two));
});

test('at the pace of a person every round can be won and takes its time, and a first go ends in the middle', () => {
  const calm = core.player(PEOPLE['good, calm']), slow = core.player(PEOPLE['good, very calm']), a = table(calm, 40), b = table(slow, 40); assert.ok(a.reach[3] >= 0.5 && a.reach[7] <= 0.5, `calm ${a.reach}`); assert.ok(b.reach[2] >= 0.5 && b.reach[5] <= 0.5, `very calm ${b.reach}`);
  each(calm, 24).forEach((r, i) => assert.ok(r.won >= 0.35 && r.seconds > 18 && r.seconds < 60, `calm, round ${i + 1}: ${r.won} in ${r.seconds} s`)); each(slow, 24).forEach((r, i) => assert.ok(r.won > 0 && (!i || r.seconds > 28) && r.seconds < 90, `very calm, round ${i + 1}: ${r.won} in ${r.seconds} s`));
});

test('hard, but fair: people who look come this far the first time, habits come nowhere, and the keys of a computer will do', () => {
  const who = (name) => table(core.player(PEOPLE[name]), 60).reach, first = who('newcomer'), well = who('good'), best = who('very good'), keys = table((seed) => onKeys(good(seed)), 60).reach, at5 = well[4], at8 = well[7];
  assert.ok(first[0] >= 0.85 && first[3] <= 0.2, `newcomer ${first}`); assert.ok(well[1] >= 0.7 && at5 <= 0.8 && at5 >= 0.35 && at8 <= 0.5, `good ${well}`); /* (round 8: 0.42 of 300 goes in the hall of 2026-12-30, 0.43 in this one) */ assert.ok(best[8] >= 0.1 && best[8] <= 0.8, `very good ${best}`); /* (a hand nobody has on a first go: less charge would only cost the calm ones their last rounds) */ assert.ok(keys[1] >= 0.6 && keys[4] >= 0.12, `keys ${keys}`);
  for (const [name, make] of Object.entries(HABITS)) assert.equal(table(make, 12).reach[0], 0, name);
});
