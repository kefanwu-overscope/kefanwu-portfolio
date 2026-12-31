// The rules of the steering project's game: play/20270203/steering-core.js, its course in steering-course.js, and what the picture is told (steering-look.js).
//   node --import ./tools/studio-play-20270119/three-in-node.mjs --test tools/play-tests/steering-core.test.mjs   (without the loader the last tests are left out)
// The players are the simulated ones of bot(); every run is worked out from its seed, so the same numbers come out every time and on every computer.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../../play/20270203/steering-core.js';
import { CAR, FREE_PLAY, STEER_ARM, roadAngle } from '../../play/20270203/race-core.js';
import { FEEL, reaching } from '../../play/20270203/race-hand.js';
import { GATES, LAPS, ROAD, lay } from '../../play/20270203/steering-course.js';
import { findPlay } from '../../play/20270203/shell.js';

const near = (a, b, most, text = '') => assert.ok(Math.abs(a - b) <= most, `${text} ${a} is not within ${most} of ${b}`), G = 9.81;
const { road, gates, cones, route, routeOf, length, start, finish, parts } = S.course(), WAY = LAPS * length;
function drive(seed, options, driver, each = null) { const state = S.create({ seed, options }); let n = 0; while (!S.result(state) && n++ < 40000) { S.step(state, driver(state)); each?.(state); } return { ...S.result(state), state }; }
// runs of one kind of player, worked out once: skill 0 newcomer, 0.4 middling, 0.75 good, 1 best; play: a setting that stays, or 'game', where it changes
const NEWCOMER = 0, MIDDLING = 0.4, GOOD = 0.75, BEST = 1, known = new Map(), COUNT = 30;
function runs(skill, { play = 'game', hand = 'mouse', tune, count = COUNT } = {}) {
  const name = JSON.stringify([skill, play, hand, tune, count]); if (known.has(name)) return known.get(name); const list = [];
  for (let seed = 1; seed <= count; seed++) { let top = 0, slow = Infinity; const pulls = [], changes = []; const run = drive(seed, play === 'game' ? {} : { play }, S.bot(skill, { hand, tune }), (state) => { if (state.running) { top = Math.max(top, state.car.speed); slow = Math.min(slow, state.time > 5 ? state.car.speed : Infinity); } if (state.tick % 12 === 0 && state.running) pulls.push(Math.abs(state.car.pull) / G); for (const one of state.events) if (one.type === 'play') changes.push(state.time); }); list.push({ ...run, fast: 3.6 * top, slow: 3.6 * slow, pulls, times: changes, mean: 3.6 * WAY / run.time }); // (fast, slow, mean: km/h over the ground as drawn; top is the run's own, as shown)
    }
  known.set(name, list); return list;
}
const mean = (list, of) => list.reduce((sum, one) => sum + of(one), 0) / list.length, spread = (list, of) => { const m = mean(list, of); return Math.sqrt(mean(list, (one) => (of(one) - m) ** 2)); };
const part = (list, p) => { const all = [...list].sort((a, b) => a - b); return all[Math.round(p * (all.length - 1))]; };

// ---- the course ----
test('a closed lap of 800 to 950 m, driven three times, start and finish at one gate', () => {
  assert.equal(LAPS, 3); assert.ok(length > 800 && length < 950, `${length}`); assert.equal(start, finish); assert.equal(start, gates[0].s); assert.equal(gates[0].name, 'start');
  const { open, turned } = lay(ROAD); assert.ok(open < 0.02, `its end lies ${open.toFixed(3)} m from its beginning`); near(Math.abs(turned), 360, 1e-6);
  const a = road.at(length - 1e-6), b = road.at(0), c = road.at(length * 2 + 50), d = road.at(50); near(Math.hypot(a.x - b.x, a.y - b.y), 0, 1e-3); near(Math.cos(a.heading - b.heading), 1, 1e-4); near(c.x, d.x, 1e-6, 'laps go on counting'); near(c.y, d.y, 1e-6);
  for (let k = 0; k < road.points.length; k++) { const [p, q] = [road.points[k], road.points[(k + 1) % road.points.length]]; assert.ok(Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.6); } assert.ok(Math.max(...road.bends.map(Math.abs)) < 1 / 13, 'no bend tighter than 13 m');
});
test('a lap breathes: fast slalom, sweeper, offset gates, chicane, the run, a hairpin, and back', () => {
  const order = ['start', 'slalom', 'sweeper', 'offset', 'chicane', 'run', 'hairpin', 'last straight']; assert.deepEqual([...parts], order); assert.equal(gates.length, GATES.length);
  for (let k = 1; k < gates.length; k++) { assert.ok(gates[k].s > gates[k - 1].s + 10, `gate ${k}`); assert.ok(gates[k].part - gates[k - 1].part === 0 || gates[k].part - gates[k - 1].part === 1); } assert.ok(length - gates.at(-1).s > 15);
  assert.equal(gates.filter((gate) => gate.pass).length, 5); for (const [k, gate] of gates.filter((one) => one.pass).entries()) assert.equal(gate.pass, k % 2 ? -1 : 1);
  const at = (name) => gates.filter((gate) => gate.name === name).map((gate) => 3.6 * S.pace().at(3, routeOf(gate.s))); assert.ok(Math.max(...at('run')) > 152, 'the run'); const pin = Math.min(...at('hairpin')); assert.ok(pin > 55 && pin < 66, `the hairpin, ${pin}`); assert.ok(Math.min(...at('offset').slice(1)) > 115, 'offset gates at speed'); assert.ok(Math.min(...at('slalom')) > 100, 'a fast slalom'); assert.ok(Math.min(...at('chicane')) < 111, 'the chicane');
});
test('every gate is wide enough for the speed it is met with, and there is a moment to find it', () => {
  near(CAR.wide, 1.49, 1e-9); near(CAR.long, 3.25, 1e-9); near(CAR.nose, 1.24 + CAR.front, 0.02); near(CAR.wheelbase, 1.54, 1e-9);
  for (const gate of gates) {
    const speed = S.pace().at(LAPS, routeOf(gate.s)), bend = Math.abs(route.at(routeOf(gate.s)).bend), reach = Math.max(CAR.nose, CAR.long - CAR.nose), wider = bend * reach * reach / 2; // (turning, the car sweeps a wider path than its own width)
    if (gate.pass) { assert.ok(S.PASS - CAR.wide / 2 - S.CONE.radius > 0.6, 'beside a slalom cone, the other side is open'); assert.equal(gate.cones.length, 1); continue; }
    const free = gate.half - CAR.wide / 2 - S.CONE.radius - wider, needs = 0.35 + 0.02 * speed; assert.ok(free > needs, `gate ${gate.index} (${gate.name}) at ${(3.6 * speed).toFixed(0)} km/h leaves ${free.toFixed(2)} m to each side, wants ${needs.toFixed(2)}`);
    const [a, b] = gate.cones.map((k) => cones[k]); near(Math.hypot(a.x - b.x, a.y - b.y), 2 * gate.half, 1e-6);
    // and there is a moment to find it: at least 0.38 s after the gate before, at the fastest a car may come
    const before = gates[(gate.index || gates.length) - 1], gap = gate.index ? gate.s - before.s : gate.s + length - before.s; assert.ok(gap / speed > 0.38, `gate ${gate.index} comes ${(gap / speed).toFixed(2)} s after the one before`);
  }
});
test('the lanes never cross, there is room beside them, and no cone stands in another part of the course', () => {
  const { points } = road, n = points.length; let closest = Infinity; for (let i = 0; i < n; i += 2) for (let j = i + 60; j < n && j - i < n - 60; j += 2) closest = Math.min(closest, Math.hypot(points[i][0] - points[j][0], points[i][1] - points[j][1])); assert.ok(closest > 2 * S.WIDE + 3, `two lanes ${closest.toFixed(1)} m apart`);
  for (const cone of cones) { const own = gates[cone.gate].s; for (let s = 0; s < length; s += 0.5) { const way = Math.abs(s - own); if (Math.min(way, length - way) < 16) continue; const at = road.at(s); assert.ok(Math.hypot(at.x - cone.x, at.y - cone.y) > S.WIDE, `a cone of gate ${cone.gate} at ${s}`); } }
});
test('the easy line keeps clear of every cone, and turns no tighter than a radius of 11 m', () => {
  for (const cone of cones) { const [, off] = route.find(cone.x, cone.y, routeOf(gates[cone.gate].s)); assert.ok(Math.abs(off) - CAR.wide / 2 - S.CONE.radius > 0.45, `gate ${cone.gate}: ${off.toFixed(2)}`); } assert.ok(1 / Math.max(...route.bends.map(Math.abs)) > 11);
});
test('where a place lies along the road and beside it is found again, in every lap', () => {
  for (let s = 3; s < WAY; s += 17.3) for (const aside of [-3, 0, 2.4]) { const at = road.at(s, aside), [found, off] = road.find(at.x, at.y, s + 2.5); near(found, s, 0.12, 's'); near(off, aside, 0.05, 'aside'); }
});

// ---- the car ----
test('fast over the ground as it is drawn: 160 to 165 km/h at the run, 112 to 120 on average, about 55 to 65 at the hairpin, a good lap in 24 to 30 s', () => {
  for (const skill of [GOOD, BEST]) { const list = runs(skill); for (const run of list) { assert.ok(run.ok); assert.ok(run.fast > 158 && run.fast < 165, `top ${run.fast}`); assert.ok(run.slow > 49 && run.slow < 68, `least ${run.slow}`); for (const lap of run.laps) assert.ok(lap.time > 24 && lap.time < 30, `lap ${lap.time}`); } const average = mean(list, (run) => run.mean); assert.ok(average > 113 && average < 122, `average ${average}`); }
});
test('the speed that is shown is that of the course at its true size: 105 to 110 km/h at the top, and never more, whoever drives and whatever he does', () => {
  assert.equal(S.SHOWN_MOST, 110); assert.ok(S.DRAWN === 1.5); near(S.shown(S.DRAWN * 100 / 3.6), 100, 1e-9, 'drawn speed over the scale of the drawing'); assert.equal(S.shown(0), 0);
  for (const skill of [NEWCOMER, MIDDLING, GOOD, BEST]) for (const run of runs(skill)) { near(run.top, run.fast / S.DRAWN, 0.3, 'the result says the same as the dial'); assert.ok(run.top <= 110, `${run.top}`); } assert.ok(mean(runs(GOOD), (run) => run.top) > 105);
  for (const input of [{}, { key: 1 }, { steer: -1 }, { steer: 0.05 }]) drive(2, {}, () => input, (state) => assert.ok(S.shown(state.car.speed) <= 110)); for (const { top } of S.PACE) assert.ok(S.shown(top) <= 110);
  // and rolling out after the finish
  const { state } = drive(3, {}, S.bot(BEST)); for (let n = 0; n < 600; n++) { S.step(state, {}); assert.ok(S.shown(state.car.speed) <= 110); }
});
test('at its true size the car is one of its class: the bends press with 1 to 2 times the weight, hardly ever more', () => {
  for (const skill of [GOOD, BEST]) { const all = runs(skill).flatMap((run) => run.pulls.map((pull) => pull / S.DRAWN)), high = part(all, 0.9); assert.ok(high > 1.5 && high < 2, `${high}`); assert.ok(part(all, 0.99) < 2.2, `${part(all, 0.99)}`); assert.ok(part(all, 0.6) > 1.1); }
  assert.ok(S.PUSHES / S.DRAWN < 10 && S.BRAKES / S.DRAWN < 16); for (const [kmh, low, high] of [[36, 1.3, 1.7], [72, 1.6, 2.1]]) { const g = S.gripAt(kmh / 3.6 * S.DRAWN) / S.DRAWN / G; assert.ok(g > low && g < high, `${g} at ${kmh} km/h`); }
});
test('harder with every lap: the car is driven faster, and whoever is not good yet knocks more cones over', () => {
  const { at } = S.pace(); for (let s = 0; s < route.length; s += 5) assert.ok(at(2, s) >= at(1, s) && at(3, s) >= at(2, s)); for (let k = 1; k < LAPS; k++) { assert.ok(S.PACE[k].grip > S.PACE[k - 1].grip + 0.05); assert.ok(S.PACE[k].top > S.PACE[k - 1].top + 1); } assert.ok(S.PACE.at(-1).grip > 0.94 && S.PACE.at(-1).grip < 1, 'the last lap at the limit');
  for (const skill of [MIDDLING, GOOD, BEST]) { const lap = (k, of) => mean(runs(skill), (run) => run.laps[k][of]); assert.ok(lap(0, 'time') > lap(1, 'time') + 1 && lap(1, 'time') > lap(2, 'time') + 0.2, `${skill}: ${[0, 1, 2].map((k) => lap(k, 'time').toFixed(1))}`); if (skill === MIDDLING) assert.ok(lap(2, 'cones') > lap(0, 'cones') + 0.4, `${skill}: ${[0, 1, 2].map((k) => lap(k, 'cones').toFixed(1))}`); } // (the good ones have learned the course by then)
  const [a, , c] = [0, 1, 2].map((k) => mean(runs(NEWCOMER), (run) => run.laps[k].cones)); assert.ok(c > 1.15 * a, `the first lap lets one learn: ${a} and ${c} cones`);
});
test('one only steers, and the line decides: jerky costs time, late costs time and cones', () => {
  const same = (make) => Array.from({ length: 12 }, (unused, k) => drive(k + 1, { play: 1 }, make())), clean = same(() => S.bot(BEST)), jerky = same(() => { const good = S.bot(BEST); return (state) => ({ steer: good(state).steer + 0.15 * Math.sign(Math.sin(state.time * 11)) }); }), late = same(() => { const good = S.bot(BEST), waits = []; return (state) => { waits.push(good(state)); return waits.length > 15 ? waits.shift() : { steer: 0 }; }; });
  const time = (list) => mean(list, (run) => run.time), total = (list) => mean(list, (run) => run.total); assert.ok(time(jerky) > time(clean) + 0.8, `jerky ${time(jerky)} against ${time(clean)}`); assert.ok(time(late) > time(clean) + 0.5, `late ${time(late)} against ${time(clean)}`); assert.ok(total(late) > total(clean) + 5);
});

// ---- the free play ----
test('three settings, all of them published: about 1, 5 and 10 degrees', () => {
  assert.deepEqual([...S.SETTINGS], [1, 5, 10]); assert.deepEqual([...S.SETTINGS], [FREE_PLAY.now, FREE_PLAY.mk7, FREE_PLAY.mk7Worn]); assert.deepEqual([S.degrees('mk7'), S.degrees('now'), S.degrees('mk7Worn'), S.degrees(undefined), S.degrees(3)], [5, 1, 10, 1, 3]);
});
test('when it changes: by the seed, never twice the same, 7 to 12 s each, as much of the way for each, never right before a gate', () => {
  const holds = [], followed = {}, firsts = new Set(), whole = new Set(), marks = S.pace(), at = (way) => marks.seconds(routeOf(start + way));
  for (let seed = 1; seed <= 400; seed++) {
    const list = S.plan(seed), held = [0, 0, 0]; assert.equal(list[0].way, 0); assert.equal(list.length, 9); whole.add(JSON.stringify(list)); firsts.add(Math.round(list[1].way)); if (seed < 6) assert.deepEqual(S.plan(seed), list);
    list.forEach(({ way, play }, k) => {
      const to = list[k + 1]?.way ?? WAY; held[S.SETTINGS.indexOf(play)] += to - way; holds.push(at(to) - at(way)); if (!k) return; assert.notEqual(play, list[k - 1].play); (followed[list[k - 1].play] ??= {})[play] = (followed[list[k - 1].play][play] || 0) + 1;
      const s = start + way, lap = Math.floor((s - start) / length), here = s - lap * length, next = gates.find((gate) => gate.s > here + 1e-9)?.s ?? length + start; assert.ok(next - here > 0.5 * marks.at(lap + 1, routeOf(s)), `seed ${seed}: ${(next - here).toFixed(1)} m before a gate`);
    });
    for (const one of held) near(one / WAY, 1 / 3, 0.015, `seed ${seed}`);
  }
  assert.ok(Math.min(...holds) > 7 && Math.max(...holds) < 12, `${Math.min(...holds)} to ${Math.max(...holds)}`);
  // nobody can foresee it: hardly two runs alike, the first change at many places, holds of every length, and either of the other two settings may follow
  assert.ok(whole.size > 395); assert.ok(firsts.size >= 4); assert.ok(part(holds, 0.9) - part(holds, 0.1) > 2.4); for (const next of Object.values(followed)) { const [a, b] = Object.values(next); assert.ok(a / (a + b) > 0.35 && a / (a + b) < 0.65, JSON.stringify(followed)); }
});
test('every seed has a list, also an odd one, and should none fit there is an even one', () => {
  for (const seed of [0, -1, -(2 ** 31), 2 ** 31, 2 ** 32 + 5, 1e12, 0.5, ...Array.from({ length: 300 }, (unused, k) => (k * 2654435761) >>> 0)]) assert.equal(S.plan(seed).length, 9);
  const even = S.plan(1, 0), held = [0, 0, 0]; assert.equal(even.length, 9); even.forEach(({ way, play }, k) => { const to = even[k + 1]?.way ?? WAY; held[S.SETTINGS.indexOf(play)] += to - way; assert.ok(to - way > 130); if (k) assert.notEqual(play, even[k - 1].play); }); for (const one of held) near(one / WAY, 1 / 3, 0.03);
});
test('in a real run too: the same shares for every player, 7 to 12 s between two changes for whoever keeps up', () => {
  for (const skill of [NEWCOMER, MIDDLING, GOOD, BEST]) for (const run of runs(skill)) { for (const one of run.held) near(one, 1 / 3, 0.025, `skill ${skill}`); assert.equal(run.changes, 8); }
  for (const skill of [GOOD, BEST]) for (const run of runs(skill)) { const all = [0, ...run.times, run.time], gaps = all.slice(1).map((t, k) => t - all[k]); assert.ok(Math.min(...gaps) > 6.9 && Math.max(...gaps) < 12, `${gaps.map((g) => g.toFixed(1))}`); }
  for (const run of runs(NEWCOMER)) { const all = [0, ...run.times, run.time]; for (let k = 1; k < all.length; k++) assert.ok(all[k] - all[k - 1] < 15); }
});
test('a change is told at its instant, with a clear knock, and not in the last half second before a gate', () => {
  for (const [skill, seed] of [[BEST, 3], [GOOD, 4], [NEWCOMER, 5], [NEWCOMER, 6]]) {
    let was = null, since = 0, told = 0; drive(seed, {}, S.bot(skill), (state) => {
      const change = state.events.find((one) => one.type === 'play'); if (was !== null && state.play !== was) assert.ok(change, 'a change without its event');
      if (change) { told += 1; assert.equal(change.from, was); assert.equal(change.to, state.play); assert.notEqual(change.from, change.to); assert.equal(change.count, told); near(state.playSince, state.time, 2 * S.STEP); assert.ok(state.events.some((one) => one.type === 'knock' && one.change && one.speed === 1 && one.size >= 0.5)); since = state.time;
        const next = S.nextGates(state, 1)[0], to = gates[next.gate].s + (next.lap - 1) * length - state.s; assert.ok(to > 0.49 * state.car.speed, `${to.toFixed(1)} m before a gate at ${state.car.speed.toFixed(1)} m/s`); }
      if (state.running && state.time - since > 0.25) near(state.width, state.play, 1e-9, 'the gap has its new width'); was = state.play;
    }); assert.equal(told, 8);
  }
});
test('a setting can be held for a whole run, for tests and tables', () => { for (const play of [1, 5, 10, 'mk7']) { const run = drive(2, { play }, S.bot(BEST)); assert.equal(run.changes, 0); near(run.held[S.SETTINGS.indexOf(S.degrees(play))], 1, 1e-9); } for (const options of [undefined, {}, { play: undefined }, { play: 'run' }]) assert.deepEqual(S.create({ seed: 2, options }).changes, S.plan(2)); });
test('the rack stands still while the hand crosses the free play, and never strays from the hand by more than half of it', () => {
  // the hand asks for an angle of the rack and itself crosses the gap to get it there (at a stand nothing rattles)
  const state = S.create({ seed: 1, options: { play: 'mk7' } }), turn = (ask, steps = 60) => { for (let n = 0; n < steps; n++) { state.car.speed = 0; S.step(state, { steer: reaching(ask, FEEL.normal) }); } }, rack = (ask) => S.angleFor(0, ask); state.width = state.play;
  turn(0.10); near(state.column, rack(0.10), 1e-6); near(state.wheel, rack(0.10) + 2.5, 1e-6); const held = state.column; turn(0.09, 1); near(state.column, held, 1e-9, 'it waits'); turn(0.09); near(state.column, rack(0.09), 1.01, 'back to about there; once it rolls, the tyres press the rest of the way'); assert.ok(state.column < held); near(state.road, roadAngle(state.column) * S.QUICK, 1e-9); assert.ok(STEER_ARM > 0);
  drive(1, {}, S.bot(GOOD), (one) => { assert.ok(Math.abs(one.wheel - one.column) <= one.width / 2 + 1e-9); assert.ok(Math.abs(one.gap) <= 1); });
});
test('a knock tells that the hand has crossed the whole gap and the rack follows: from side to side, never twice on the same one', () => {
  for (const [skill, options] of [[NEWCOMER, {}], [GOOD, {}], [BEST, { play: 1 }], [BEST, { play: 10 }]]) {
    let side = 0, knocks = 0; const run = drive(5, options, S.bot(skill), (state) => { const { gap, side: pushed } = state; assert.ok(Math.abs(gap) === 1 || Math.abs(gap) < 1 - 1e-7, `${gap}: it pushes or it does not`); if (Math.abs(gap) === 1) assert.equal(pushed, gap); for (const one of state.events) if (one.type === 'knock' && !one.change) { knocks += 1; assert.equal(Math.abs(gap), 1); assert.notEqual(gap, side); near(one.size, state.play / 10, 1e-12); assert.ok(one.speed > 0 && one.speed <= 1); } if (Math.abs(gap) === 1) side = gap; });
    assert.ok(knocks > 10 && knocks < run.time * 1.2, `${knocks} knocks in ${run.time.toFixed(0)} s`);
  }
});
test('by hand: the same three settings, one after the other; the rack waits for the whole gap and a knock tells when it is crossed', () => {
  assert.deepEqual([...S.BY_HAND.order].map(S.degrees), [1, 5, 10]); assert.ok(S.BY_HAND.order.includes(S.BY_HAND.first)); let name = S.BY_HAND.first; const seen = new Set(); for (let k = 0; k < 3; k++) { seen.add(name); name = S.nextByHand(name); } assert.equal(name, S.BY_HAND.first); assert.equal(seen.size, 3);
  for (const play of S.BY_HAND.order) {
    const wide = S.degrees(play), hand = S.newHand(), told = []; const to = (goal) => { while (hand.wheel !== goal) { const knock = S.turnByHand(hand, hand.wheel + Math.sign(goal - hand.wheel) * 0.25, play, 1 / 60); if (knock) told.push([hand.wheel, knock]); } };
    to(40); near(hand.column, 40 - wide / 2, 1e-9); to(40 - wide + 0.25); near(hand.column, 40 - wide / 2, 1e-9, 'it waits'); assert.equal(told.length, 1); to(10); near(hand.column, 10 + wide / 2, 1e-9); to(30); assert.equal(told.length, 3); near(told[1][0], 40 - wide, 0.26, 'the other side'); near(told[2][0], 10 + wide, 0.26); for (const [, knock] of told) { assert.equal(knock.type, 'knock'); near(knock.size, wide / 10, 1e-12); assert.ok(knock.speed > 0 && knock.speed <= 1); }
  }
});
test('ten degrees are clearly felt, and can be mastered by steering early', () => {
  const of = (run) => run.total; for (const skill of [NEWCOMER, MIDDLING, GOOD, BEST]) { const [one, five, ten] = [1, 5, 10].map((play) => runs(skill, { play })); assert.ok(mean(ten, of) > mean(one, of) + 2, `skill ${skill}: ${mean(ten, of)} against ${mean(one, of)}`); assert.ok(mean(ten, (run) => run.cones) > Math.max(mean(five, (run) => run.cones), mean(one, (run) => run.cones)), `skill ${skill}`); }
  // hard, never hopeless, and that with the keys too: whoever is good loses some seconds with ten degrees and still comes home
  for (const hand of ['mouse', 'keys']) { const [one, ten] = [1, 10].map((play) => runs(GOOD, { play, hand, count: 16 })); assert.ok(mean(ten, of) > mean(one, of) + 2 && mean(ten, of) < mean(one, of) + 25, `${hand}: ${mean(ten, of)} against ${mean(one, of)}`); assert.ok(ten.every((run) => run.ok)); }
});

// ---- the counting ----
test('counted as in the real event: seconds, 2 for a cone, 10 for a part of the course missed, and each part only once a lap', () => {
  assert.equal(S.CONE_COSTS, 2); assert.equal(S.MISS_COSTS, 10);
  for (const [seed, driver] of [[5, () => ({ steer: 0.02 })], [7, S.bot(NEWCOMER)], [8, S.bot(NEWCOMER, { tune: { judge: 2 } })]]) {
    const seen = { cone: 0, close: 0, miss: 0, counts: 0, gate: 0, start: 0, lap: 0, finish: 0 }, parted = new Set(), run = drive(seed, {}, driver, (state) => { for (const one of state.events) { if (one.type in seen) seen[one.type] += 1; if (one.type === 'miss' && one.counts) { seen.counts += 1; const name = `${one.lap}:${gates[one.gate].part}`; assert.ok(!parted.has(name), name); parted.add(name); } } });
    assert.equal(run.missed, seen.counts); assert.equal(run.cones, seen.cone); assert.ok(seen.miss >= seen.counts); assert.deepEqual([seen.start, seen.lap, seen.finish], [1, 3, 1]); assert.ok(run.missed <= LAPS * parts.length); assert.equal(run.close, seen.close); near(run.total, run.time + 2 * run.cones + 10 * run.missed - 0.2 * run.close, 1e-9); near(run.cost.reduce((a, b) => a + b), 2 * run.cones + 10 * run.missed, 1e-9, 'shared out over the three settings'); assert.equal(run.score, Math.round((S.POINTS_FROM - run.total) * 100));
  }
  for (const seconds of [80.44, 101.07, 288.8]) near(S.secondsOf(S.scoreOf(seconds)), seconds, 0.00501);
});
test('no run is so bad that it counts nothing, and the points still tell two bad runs apart', () => {
  const worst = 300 + S.CONE_COSTS * LAPS * cones.length + S.MISS_COSTS * LAPS * parts.length; assert.ok(worst < S.POINTS_FROM, `${worst}`); assert.ok(S.scoreOf(worst) > 1);
});
test('a cone passed closely and left standing gives a fifth of a second: once each, never one that falls, never outside its gate, and never worth a fallen one', () => {
  assert.equal(S.CLOSE_GIVES, 0.2); assert.ok(9 * S.CLOSE_GIVES < S.CONE_COSTS); let many = 0;
  for (const [skill, seed] of [[NEWCOMER, 3], [MIDDLING, 4], [GOOD, 5], [BEST, 6]]) { const told = new Set(); drive(seed, {}, S.bot(skill), (state) => { for (const one of state.events) if (one.type === 'close') {
    many += 1; const cone = cones[one.cone], { car } = state, dx = cone.x - car.x, dy = cone.y - car.y, side = dy * Math.cos(car.heading) - dx * Math.sin(car.heading), name = `${one.lap}:${one.cone}`; assert.equal(state.down[one.cone], 0); assert.ok(one.gap >= 0 && one.gap < S.CLOSE_BY); assert.equal(one.left, side > 0); assert.ok(Math.hypot(dx, dy) < 2.6); assert.ok(!told.has(name), name); told.add(name); assert.ok(state.aside > gates[one.gate].low && state.aside < gates[one.gate].high); } }); }
  assert.ok(many > 8, `${many}`);
});
test('laps: three of them, each with its own time, cones and missed parts; the best is known', () => {
  for (const run of [...runs(GOOD), ...runs(NEWCOMER)]) {
    assert.deepEqual(run.laps.map((one) => one.lap), [1, 2, 3]); near(run.laps.reduce((sum, one) => sum + one.time, 0), run.time, 0.02); for (const of of ['cones', 'missed', 'close']) assert.equal(run.laps.reduce((sum, one) => sum + one[of], 0), run[of]);
    for (const one of run.laps) near(one.total, one.time + 2 * one.cones + 10 * one.missed - 0.2 * one.close, 1e-9); assert.equal(run.laps[run.best].total, Math.min(...run.laps.map((one) => one.total)));
  }
  const told = []; drive(4, {}, S.bot(GOOD), (state) => { for (const one of state.events) if (one.type === 'lap') { told.push(one.lap); assert.equal(state.laps.at(-1).time, one.time); assert.equal(one.best, state.best === state.laps.length - 1); } if (state.running) { assert.ok(state.lap >= 1 && state.lap <= 3); near(state.lapTime, state.time - state.laps.reduce((sum, one) => sum + one.time, 0), 0.02); } }); assert.deepEqual(told, [1, 2, 3]);
});
test('a cone that fell stands again when the car is out of sight, so every lap counts its own', () => {
  let again = 0, later = 0; for (let seed = 1; seed <= 6; seed++) {
    const fell = new Map(); drive(seed, {}, S.bot(NEWCOMER), (state) => {
      const { car } = state; for (const one of state.events) {
        if (one.type === 'cone') { assert.ok([one.x, one.y, one.vx, one.vy].every(Number.isFinite)); assert.equal(state.down[one.cone], 1); if (fell.has(one.cone)) { assert.ok(one.lap > fell.get(one.cone), 'twice in one lap'); later += 1; } fell.set(one.cone, one.lap); }
        if (one.type === 'stand') { again += 1; const c = cones[one.cone], dx = c.x - car.x, dy = c.y - car.y, along = dx * Math.cos(car.heading) + dy * Math.sin(car.heading); assert.equal(state.down[one.cone], 0); assert.ok((along < -10 && Math.hypot(dx, dy) > 28) || Math.hypot(dx, dy) > 60, `${Math.hypot(dx, dy).toFixed(0)} m away, ${along.toFixed(0)} ahead`); }
      }
      if (state.running) for (const { gate } of S.nextGates(state, 1)) for (const k of gates[gate].cones) if (state.down[k]) assert.equal(fell.get(k), state.lap, 'an old one still lies at the next gate');
    });
  } assert.ok(again > 60 && later > 5, `${again} ${later}`); assert.equal(S.create({ seed: 2 }).down.some(Boolean), false);
});
test('the gates come in their order, lap after lap, and the next ones are known', () => {
  const met = []; const run = drive(3, {}, S.bot(BEST), (state) => { for (const one of state.events) if (one.type === 'gate' || one.type === 'miss') met.push([one.lap, one.gate]); if (state.running && state.tick % 40 === 0) { const next = S.nextGates(state, 3); assert.equal(next[0].gate, state.at); for (let k = 1; k < next.length; k++) assert.equal(next[k].gate, (next[k - 1].gate + 1) % gates.length); } });
  assert.equal(met.length, LAPS * gates.length); assert.deepEqual(met.map(([, gate]) => gate), Array.from({ length: met.length }, (unused, k) => (k + 1) % gates.length)); assert.deepEqual(S.nextGates(run.state), []);
  const fresh = S.create({ seed: 1 }); assert.deepEqual(S.nextGates(fresh, 2), [{ gate: 0, lap: 1 }, { gate: 1, lap: 1 }]);
});
test('off the course the car is put back before the gate, and the second time behind it', () => {
  const state = S.create({ seed: 4 }), backs = []; for (let n = 0; n < 40000 && backs.length < 6; n++) { S.step(state, { key: -1 }); for (const one of state.events) if (one.type === 'back') { backs.push([one.gate, state.at, state.s]); assert.ok(Math.abs(state.aside) < 2.6); assert.ok(state.car.speed > 3); } }
  const twice = backs.findIndex(([gate], k) => k && backs[k - 1][0] === gate); assert.ok(twice > 0, JSON.stringify(backs)); const [first, second] = [backs[twice - 1], backs[twice]]; assert.ok(first[2] < gates[first[0]].s); assert.ok(second[2] > gates[second[0]].s); assert.equal(second[1], (second[0] + 1) % gates.length);
});
test('no corner of the car ever goes through the barrier, however badly it is driven', () => {
  // somebody who sees the next gate late and only holds an arrow key towards it
  const { road } = S.course(), hand = (late) => { const seen = []; let key = 0; return (state) => { const gate = gates[state.at], to = road.at(gate.s, gate.to, {}), { car } = state, off = Math.atan2(to.y - car.y, to.x - car.x) - car.heading; seen.push(Math.atan2(Math.sin(off), Math.cos(off))); const then = seen[Math.max(0, seen.length - Math.round(late / S.STEP))]; key = Math.abs(then) < 0.04 ? 0 : then > 0 ? -1 : 1; return { key }; }; };
  let struck = 0, most = 0; for (const [seed, late] of [[1, 0.25], [2, 0.35], [3, 0.3]]) { const state = S.create({ seed }), him = hand(late); for (let n = 0; n < 40000 && !state.done; n++) {
    S.step(state, him(state)); for (const one of state.events) if (one.type === 'back' && one.struck) struck += 1; const { car } = state, c = Math.cos(car.heading), d = Math.sin(car.heading); if (Math.abs(state.aside) < 6) continue;
    for (const far of [CAR.nose, CAR.nose - CAR.long]) for (const out of [CAR.wide / 2, -CAR.wide / 2]) most = Math.max(most, Math.abs(road.find(car.x + far * c - out * d, car.y + far * d + out * c, state.s, 6)[1])); } }
  assert.ok(struck > 10, `${struck}`); assert.ok(most <= S.WALL && most > S.WALL - 0.5, `${most}`);
});
test('a leg of a light frame across the road stops the car as the barrier does, and only there', () => {
  for (const [past, side, hit] of [[0, 1, true], [0, -1, true], [12, 1, false]]) {
    const leg = gates.find((gate) => gate.name === S.FRAMES[0]).s - S.FRAME_AT, state = S.create({ seed: 6 }), him = S.bot(GOOD); for (let n = 0; n < 20000 && state.s < leg + past; n++) S.step(state, him(state));
    const place = road.at(state.s, side * 7.6, {}); Object.assign(state.car, { x: place.x, y: place.y, heading: place.heading }); state.aside = side * 7.6; S.step(state, { key: 0 }); assert.equal(state.events.some((one) => one.type === 'back' && one.struck), hit, `${past} m past it, side ${side}`); }
});
test('doing nothing ends too, with much less; so does holding one key; and nobody drives for ever', () => {
  const good = runs(GOOD)[0].score; for (const input of [{}, null, { key: 1 }, { key: -1 }, { steer: 1 }]) { const run = drive(3, {}, () => input); assert.ok(run.time <= 300.01); assert.ok(run.missed > 12, `${JSON.stringify(input)} missed ${run.missed}`); assert.ok(run.score < good - 25000); assert.ok(Number.isInteger(run.score) && run.score > 0); }
  const state = S.create({ seed: 1 }), driver = S.bot(GOOD); while (state.time < 5) S.step(state, driver(state)); state.time = 299.995; S.step(state, {}); S.step(state, {}); assert.equal(S.result(state)?.ended, 'too long'); assert.equal(S.result(state).ok, false); assert.equal(S.result(state).score, 1);
});
test('after the finish the car rolls out by itself and stands, and nothing counts any more', () => {
  for (const seed of [1, 2, 3]) { const { state, ...run } = drive(seed, {}, S.bot(GOOD)); for (let n = 0; n < 900; n++) { S.step(state, { steer: 1 }); assert.ok(state.events.every((one) => one.type === 'knock' || (one.type === 'cone' && !one.counts)), JSON.stringify(state.events)); } assert.ok(state.car.speed < 0.3, `${state.car.speed}`); assert.ok(Math.abs(state.aside) < 3); assert.equal(S.result(state).score, run.score); assert.equal(S.result(state).cones, run.cones); assert.equal(S.result(state).time, run.time); }
});

// ---- easy to understand, hard to win ----
test('a newcomer comes to the end nearly always, with many cones', () => { const list = runs(NEWCOMER); assert.ok(mean(list, (run) => (run.ok ? 1 : 0)) >= 0.95); assert.ok(mean(list, (run) => run.cones) > 12); assert.ok(mean(list, (run) => run.time) < 110); });
test('practice pays: newcomer, middling, good and best lie well apart, with every kind of hand', () => {
  for (const hand of ['mouse', 'keys', 'thumb']) { const [a, b, c, d] = [NEWCOMER, MIDDLING, GOOD, BEST].map((skill) => mean(runs(skill, { hand, count: hand === 'mouse' ? COUNT : 16 }), (run) => run.total)); assert.ok(a > b + 20 && b > c + 8 && c > d + 2, `${hand}: ${[a, b, c, d].map((x) => x.toFixed(1))}`); }
});
test('one good driver has good runs and bad ones: 2.5 s apart and more', () => { const list = runs(GOOD), of = (run) => run.total, all = list.map(of); assert.ok(spread(list, of) > 2.5, `${spread(list, of)}`); assert.ok(part(all, 0.9) - part(all, 0.1) > 5); let sum = 0, n = 0; for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) { sum += Math.abs(all[i] - all[j]); n++; } assert.ok(sum / n > 2.4, `two runs lie ${(sum / n).toFixed(1)} s apart`); });
test('a clean run is rare: at most one in five for the good one, and possible for the best', () => { const clean = (skill) => mean(runs(skill), (run) => (run.clean ? 1 : 0)); assert.ok(clean(GOOD) <= 0.2, `${clean(GOOD)}`); assert.ok(clean(BEST) > 0.05 && clean(BEST) < 0.6, `${clean(BEST)}`); assert.equal(clean(MIDDLING), 0); });
test('mouse, thumb or two arrow keys: each is enough alone', () => { for (const hand of ['mouse', 'keys', 'thumb']) for (const run of runs(GOOD, { hand, count: hand === 'mouse' ? COUNT : 16 })) { assert.ok(run.ok); assert.ok(run.cones <= 14 && run.missed <= 2, `${hand}: ${run.cones} cones, ${run.missed} missed`); } });

test('same seed, same run; and no number that is none', () => {
  const trace = () => { const list = []; const run = drive(9, {}, S.bot(MIDDLING), (state) => { if (state.tick % 60 === 0) list.push(state.car.x, state.car.y, state.wheel, state.column, state.play, state.score); }); return [list, run.score]; }; const a = trace(), b = trace(); assert.deepEqual(a, b); assert.ok(a[0].every(Number.isFinite));
  drive(6, {}, S.bot(NEWCOMER), (state) => { for (const value of [state.car.x, state.car.speed, state.column, state.road, state.gap, state.width, state.share, state.time, state.lapTime, state.drive]) assert.ok(Number.isFinite(value)); assert.ok(Math.abs(state.gap) <= 1 && state.share >= 0 && state.share <= 1); assert.ok(Number.isInteger(state.score) && state.score > 0); });
});
test('its words stand in the one table of the plays', () => {
  const play = findPlay('steering'); assert.ok(play.sign && play.line && play.games.hand.sign && play.games.hand.line); for (const line of [play.line, play.games.hand.line]) assert.ok(line.split(/\s+/).length <= 14, line);
  for (const words of [play.line, play.sign, play.title, ...Object.values(play.games).flatMap((game) => Object.values(game))]) assert.doesNotMatch(words, /slalom|total|per side|plus|minus|±/i);
});

// ---- what the picture is told ----
let look = null; try { look = await import('../../play/20270203/steering-look.js'); } catch {}
test('the picture: x and y change places, headings stay, right is minus', { skip: !look && 'needs three-in-node.mjs' }, () => {
  const state = S.create({ seed: 1 }), good = S.bot(BEST); while (state.time < 9) S.step(state, good(state)); const view = look.viewOf(state), car = look.carOf(view); assert.equal(view.length, look.VIEW.length); assert.ok(view.every(Number.isFinite));
  near(car.x, state.car.y, 1e-12); near(car.z, state.car.x, 1e-12); near(car.heading, state.car.heading, 1e-12); near(car.handWheel, -state.wheel * Math.PI / 180, 1e-12); near(car.steer, -state.road, 1e-12);
  assert.deepEqual([8, 9, 10, 12, 16, 17].map((k) => look.VIEW[k]), ['wheel', 'column', 's', 'drive', 'width', 'gap'], 'the scene reads these by their place'); assert.equal(view[16], state.width); assert.equal(view[17], state.gap);
  // the way it drives in the picture is the way it points there: ahead is (sin, cos)
  const before = { ...car }; for (let n = 0; n < 12; n++) S.step(state, good(state)); const after = look.carOf(look.viewOf(state)); near(Math.atan2(after.x - before.x, after.z - before.z), (before.heading + after.heading) / 2, 0.08); near((after.x - before.x) / 0.1, (before.vx + after.vx) / 2, 0.4);
});
test('the picture: the drawn course is the course of the rules, closed, cone for cone', { skip: !look && 'needs three-in-node.mjs' }, () => {
  const drawn = look.raceCourse(); assert.equal(drawn.line.closed, true); assert.ok(drawn.cones.length > 3 * cones.length); cones.forEach((cone, k) => { near(drawn.cones[k].x, cone.y, 1e-12); near(drawn.cones[k].z, cone.x, 1e-12); });
  for (const s of [10, 120, 260, 500, length + 40]) { const a = drawn.line.sample(s, 1.5), b = road.at(s, 1.5); near(a.x, b.y, 1e-12); near(a.z, b.x, 1e-12); near(a.x - drawn.line.sample(s, 0).x, Math.cos(a.heading) * 1.5, 1e-6); }
  const land = look.groundCourse(); assert.equal(land.closed, true); near(land.start, start, 1e-9); // (every lap ends where it began: there is no finish of its own)
  near(land.x[land.n], land.x[0], 1e-9);
});
test('the picture: the road is narrow, its barrier stands just behind the place where the car is put back, and nobody who goes through a gate touches the rows beside it', { skip: !look && 'needs three-in-node.mjs' }, () => {
  assert.ok(look.ROOM > S.WIDE + 0.75 && look.ROOM < S.WIDE + 1.5); assert.ok(look.HALF < 6);
  const list = look.rows(); assert.ok(list.length > 90 && list.length < 180, `${list.length}`);
  for (const one of list) { const gate = gates[one.row], [s, aside] = road.find(one.z, one.x, gate.s); near(s, gate.s, 0.3); assert.ok(Math.abs(aside) < look.HALF, 'on the tarmac'); assert.ok(aside > gate.high + 0.8 || aside < gate.low - 0.8, 'outside the way through and its cones'); }
  // what stands beside the road leaves the car its room; the gantries stand between two gates
  const { posts, folk, gantries, kerbs } = look.beside(); assert.ok(posts.length > 100 && kerbs.length > 6 && folk.length > 200); for (const post of posts) { const [, aside] = road.find(post.z, post.x, post.s); assert.ok(Math.abs(aside) > look.HALF + 0.3); } for (const one of folk) { const [, aside] = road.find(one.z, one.x); assert.ok(Math.abs(aside) > look.ROOM + 0.5, 'people stand behind the barrier'); } for (const { s } of gantries) assert.ok(gates.every((gate) => Math.abs(gate.s - s) > 4));
  const wheels = look.ground(gates[3].s, 0); assert.deepEqual([wheels.kerb, wheels.grass], [0, 0]); assert.equal(look.ground(gates[3].s, look.HALF + 3).grass, 1); const kerb = kerbs[0]; assert.ok(look.ground((kerb.from + kerb.to) / 2, kerb.side * look.HALF).kerb > 0.9);
});
