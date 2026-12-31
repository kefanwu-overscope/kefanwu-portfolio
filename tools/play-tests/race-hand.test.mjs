// The hand on the wheel (play/20270203/race-hand.js) and what the two cars make of it: node --test tools/play-tests/race-hand.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as H from '../../play/20270203/race-hand.js';
import { CARS, measure, trace } from './steer-feel.mjs';
import { cone, full, versions } from './steer-hold.mjs';

const STEP = 1 / 120, mean = (l) => l.reduce((a, b) => a + b, 0) / l.length;
test('rules only: no picture, no clock, no chance, and no help in it', () => { const text = readFileSync(new URL('../../play/20270203/race-hand.js', import.meta.url), 'utf8').replace(/\/\/.*$/gm, ''); assert.ok(!/document|window|performance|Date|Math\.random|localStorage|from 'three'/.test(text)); assert.ok(!/slide|yaw|heading|across|brake|throttle/.test(text), 'it knows nothing of the car'); });
test('a key: moves in the step it is pressed, the same press gives the same, held it ends at all of it, let go it comes home, and the other way it is quicker than out', () => {
  for (const name of H.FEELS) {
    const feel = H.FEEL[name], go = (ask, key, seconds) => { for (let t = 0; t < seconds - 1e-9; t += STEP) ask = H.keyed(ask, key, feel, STEP); return ask; }, until = (ask, key, done) => { let t = 0; while (!done(ask) && t < 3) { ask = H.keyed(ask, key, feel, STEP); t += STEP; } return t; };
    assert.ok(H.keyed(0, 1, feel, STEP) > 0.02); assert.ok(Math.abs(go(0, 1, 2) - feel.most) < 1e-3); assert.equal(go(1, 0, 0.4), 0); assert.ok(until(1, 0, (a) => a < 0.1) < 0.25); assert.ok(until(-1, 1, (a) => a >= 0) < until(0, 1, (a) => a > 0.8 * feel.most)); assert.equal(go(0, -1, 0.1), -go(0, 1, 0.1));
  }
  assert.ok(H.FEEL.soft.out > H.FEEL.normal.out && H.FEEL.normal.out > H.FEEL.quick.out); assert.equal(H.feelOf('no such'), H.FEEL.normal); assert.equal(H.feelOf(undefined), H.FEEL.normal);
});
test('mouse, thumb, stick: one to one, fine in the middle, and back', () => { for (const name of H.FEELS) { const feel = H.FEEL[name]; assert.equal(H.reached(0, feel), 0); assert.equal(H.reached(3, feel), feel.most); for (const x of [-0.9, -0.3, 0.05, 0.5, 1]) assert.ok(Math.abs(H.reaching(H.reached(x, feel), feel) - x) < 1e-9); } assert.equal(H.landed(0.2, 0.2), 0); assert.equal(H.landed(1, 0.2), 1); assert.equal(H.landed(-1, 0.2), -1); assert.equal(H.landed(0.8, 0.8), 0.8, 'who comes down far aside means it'); });
test('a press counts as long as it was, whatever the pictures do: 60, 144 or 25 a second', () => { for (const rate of [25, 60, 144]) for (const ms of [30, 60, 100, 200]) for (let k = 0; k < 9; k++) { let sum = 0; trace((input) => { sum += input.key * STEP; return {}; }, (t) => (t >= 0 && t < ms / 1000 ? -1 : 0), 0.6, { rate, phase: k / 9 / rate }); assert.ok(Math.abs(sum + ms / 1000) < 3e-4, `${rate}: ${ms} ms counted ${-1000 * sum}`); } });
test('two keys: the later one counts, and the one that is still held after it; a key let go while nobody listened is not stuck', () => {
  const hear = {}, down = new Set(), keys = H.createKeys({ on: (what, f) => { hear[what] = f; return () => {}; }, axis: (_, [code]) => (down.has(code) ? 1 : 0) }, { L: -1, R: 1 }); let now = 0; const next = () => { now += 1000 * STEP; keys.frame(now, STEP); return keys.take(STEP).key; };
  next(); down.add('L'); hear.key('L', now); assert.equal(next(), -1); down.add('R'); hear.key('R', now); assert.equal(next(), 1); down.delete('R'); hear.keyup('R', now); assert.equal(next(), -1); keys.forget(); assert.equal(next(), -1, 'held through the count'); down.clear(); next(); assert.equal(next(), 0);
});
// ---- the two cars
const seen = [['FULL THROTTLE', 'full'], ['CONE RUSH, 1 deg', 'cone', 1], ['CONE RUSH, 5 deg', 'cone', 5], ['CONE RUSH, 10 deg', 'cone', 10]].flatMap(([name, car, ...more]) => [40, 70, 100].map((km) => ({ name: `${name}, ${km} km/h`, km, play: more[0] ?? 0, ...measure(() => CARS[car](km, ...more)) })));
test('at once: the car turns within 30 ms of the key and one picture, 63 % of it in 0.12 to 0.18 s, and hardly past it', () => { for (const m of seen) { assert.ok(m.first < 30 + 1000 / 60 / 2, `${m.name}: ${m.first}`); assert.ok(m.most63 > 110 && m.most63 < 185, `${m.name}: ${m.most63}`); assert.ok(m.over < 10, `${m.name}: ${m.over} %`); } });
test('equal presses turn it equally: 3 % apart at the most; a short one a little, a longer one more', () => { for (const m of seen) { for (const one of m.taps) assert.ok(one.apart < (m.play > 5 ? 10 : 3), `${m.name}, ${one.ms} ms: ${one.apart} %`); const [a, b, c] = m.taps.map((one) => one.turns); assert.ok(a > 0.7 && a < 2.7 && b > 1.6 * a && c > 2.3 * b, `${m.name}: ${a} ${b} ${c}`); } }); // (with ten degrees it matters where in the gap the rack lies)
test('straight again soon and without swinging; over to the other side in less than twice the time of going out', () => { for (const m of seen) { assert.ok(m.straight > 140 && m.straight < 300, `${m.name}: ${m.straight}`); assert.ok(m.swing < 13, `${m.name}: ${m.swing} %`); assert.ok(m.across < 2 * m.most90, `${m.name}: ${m.across}`); } });
test('one degree is as direct as no free play at all', () => { const of = (play) => measure(() => CARS.cone(70, play)); const [a, b] = [0, 1].map(of); assert.ok(Math.abs(a.most63 - b.most63) < 9 && Math.abs(a.first - b.first) < 9); });
test('a person with two arrow keys, 0.22 s late, keeps his lane in both games', async () => {
  const V = await versions(new URL('../../play/20270203/', import.meta.url).pathname.replace(/^\/([A-Z]:)/i, '$1')), seeds = [31, 32, 33, 34, 35, 36], cones = seeds.map((seed) => cone(V, seed, { look: 0.5, tau: 0.1, home: 0.07, exact: 0.2 })), rounds = seeds.map((seed) => full(V, seed, { look: 0.9, tau: 0.27, home: 0.14, exact: 0.1 }));
  assert.ok(cones.every((r) => r.ok) && mean(cones.map((r) => r.off)) < 0.75 && mean(cones.map((r) => r.missed)) < 0.5, JSON.stringify(cones)); assert.ok(rounds.filter((r) => r.ok).length >= 5 && mean(rounds.map((r) => r.off)) < 1.4, JSON.stringify(rounds)); // (the version before: 1.3 m and 0.7 parts missed; FULL THROTTLE never to the end)
});
