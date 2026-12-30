// The rules of HOLD THE LINE: the car keeps its published sizes, the courses close, each of the three knobs does what it does in a real PID loop,
// more correction is steadier and slower, and no way of playing wins always.   node --test tools/play-tests/line-core.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as core from '../../play/20270119/line-core.js';
import * as cars from '../../play/20270119/line-car.js';
import * as courses from '../../play/20270119/line-course.js';
import * as real from '../../line-follower-frame-20261227.js';
import { PEOPLE, against, mean, race, rivals } from './line-search.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url)), text = (path) => readFileSync(root + path, 'utf8');
const { CAR, STEP, drive, newCar } = cars, { ORDER, road } = courses, near = (a, b, by, what) => assert.ok(Math.abs(a - b) <= by, `${what ?? ''} ${a} is not ${b} by ${by}`);
const S = (long, name = 'straight', more) => ({ long, name, ...more }), T = (angle, radius, name) => ({ angle, radius, name });
const some = (n, of) => Array.from({ length: n }, (_, k) => of(k + 1)), rms = (list, of) => Math.sqrt(mean(list, (one) => of(one) ** 2));
// One car on a bare piece of road with its knobs held still.
function run(way, knobs, { off = 0, pull = 0, speed = 2.2, watch } = {}) {
  const car = newCar(0.3, 1, speed), list = []; car.off = off; while (car.s < way.length - 0.3 && list.length < 2e4) { drive(car, way, knobs, { seed: 3, pull }); list.push({ s: car.s, off: car.off, turn: car.turn, d: car.d, sum: car.sum, correction: car.correction, speed: car.speed, hit: car.hit }); watch?.(car); } return list;
}

/* ---------- what it is ---------- */
test('the files are rules only: no screen, no clock, no chance of their own', () => {
  for (const name of ['line-core.js', 'line-car.js', 'line-course.js']) { const source = text(`play/20270119/${name}`), code = source.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, ''); assert.doesNotMatch(code, /\b(?:document|window|performance|Date|THREE|globalThis|process)\b|Math\.random/, name); assert.doesNotMatch(source, /[^\x20-\x7e\n]/, name); for (const [, from] of code.matchAll(/from\s+'([^']+)'/g)) assert.match(from, /^\.\/(?:race|line)-[a-z]+\.js$/, name); }
});
test('the car has the sizes the site shows', () => {
  near(CAR.track * 1000, real.TRACK, 1e-9); near(CAR.wheel * 1000, real.RADIUS, 1e-9); near(courses.LINE * 1000, real.TAPE, 1e-9); near(CAR.reach * 1000, -real.SENSORS[0][1], 1e-9);
  assert.deepEqual(cars.SEES.map((x) => +(x * 1000).toFixed(6)), real.SENSORS.map(([x]) => x)); near(cars.PITCH, cars.SEES[0] - cars.SEES[1], 1e-9); assert.match(text('case-study-data.js'), /8 mm sensor pitch/);
  assert.ok(CAR.half * 2 < courses.INNER / 2, 'room to run wide'); assert.ok(CAR.nose > CAR.reach);
});
test('the courses close, fit under their bridges, and their four lanes are equally long', () => {
  assert.equal(ORDER.length, 3);
  for (const key of ORDER) {
    const way = road(key), { n, x, y, heading, z, step } = way; near(Math.hypot(x[n] - x[0], y[n] - y[0]), 0, 1e-6, key); near(heading[n], heading[0], 1e-9, key); near(z[0], z[n], 1e-9, key);
    const long = some(4, (k) => { let sum = 0, was = courses.placeAt(way, 0, courses.laneAt(k - 1)); for (let i = 1; i <= n; i++) { const now = courses.placeAt(way, i * step, courses.laneAt(k - 1)); sum += Math.hypot(now.x - was.x, now.y - was.y); was = now; } return sum; }); for (const one of long) near(one, way.length, 0.02, `${key}: a lane`);
    let least = Infinity, low = Infinity; for (let i = 0; i < n; i += 3) for (let k = i; k < n; k += 3) { const along = Math.min((k - i) * step, way.length - (k - i) * step); if (along < 3) continue; const apart = Math.hypot(x[i] - x[k], y[i] - y[k]), high = Math.abs(z[i] - z[k]); if (apart < courses.ROAD) low = Math.min(low, high); if (high < 0.15) least = Math.min(least, apart); }
    assert.ok(least > courses.ROAD + 0.3, `${key}: two parts of the road only ${least.toFixed(2)} m apart`); assert.ok(low > 0.21 && low < courses.DECK, `${key}: only ${low.toFixed(3)} m under the bridge`);
    const top = courses.placeAt(way, way.bridge.at), below = courses.placeAt(way, way.bridge.over); near(Math.hypot(top.x - below.x, top.y - below.y), 0, 0.02, key); near(top.z - below.z, courses.DECK, 0.002, key);
    assert.ok(way.length > 30 && way.length < 45, key); assert.ok(way.joints.length >= 5, key); const { min, max } = courses.bounds(way); assert.ok(max[0] - min[0] < 18 && max[1] - min[1] < 11, key);
    const names = way.things.map((one) => one.name); assert.ok(names.includes('straight') && names.includes('bridge') && names.includes('sweeper') | names.includes('hairpin'), key);
  }
  const loop = road('loop').things.map((one) => one.name); for (const name of ['straight', 'sweeper', 'esses', 'corner', 'bridge', 'hairpin']) assert.ok(loop.includes(name), name);
});
test('state, step, result: whole points, plain data, the same again from the same seed', () => {
  const a = core.create({ seed: 7 }), b = core.create({ seed: 7 }), ma = core.bot(0.6), mb = core.bot(0.6); let c = null;
  for (let i = 0; i < 6000; i++) { const put = ma(a); assert.equal(core.step(a, put), undefined); core.step(b, mb(b)); if (c) core.step(c, put); else if (i === 2500) c = JSON.parse(JSON.stringify(a)); assert.equal(core.result(a), null); }
  const [ja, jb, jc] = [a, b, c].map((one) => JSON.stringify(one)); assert.equal(ja, jb); assert.equal(jc, ja, 'also when it goes on from a copy as text'); assert.doesNotMatch(ja, /:null,"(?:s|off|speed|angle|turn)"|NaN/);
  const done = race(core.bot(0.6), { seed: 7 }), again = race(core.bot(0.6), { seed: 7 }); assert.deepEqual(done, again); assert.ok(Number.isInteger(done.score) && done.score > 0); assert.equal(done.laps.length, 3); near(done.laps.reduce((x, y) => x + y), done.time, 1e-9); assert.equal(done.order.length, 4);
  assert.notDeepEqual(core.create({ seed: 1 }).cars.map((car) => car.pull), core.create({ seed: 2 }).cars.map((car) => car.pull)); assert.equal(core.create({ options: { course: 'nowhere' } }).course, ORDER[0]);
});

/* ---------- the loop ---------- */
test('the sensors: none in the middle, steps in the reading, and the car acts on the one before', () => {
  const way = road([S(8)]), car = newCar(0.5, 1, 1.5), put = { p: 0.4, i: 0, d: 0 }; for (let i = 0; i < 20; i++) drive(car, way, put); assert.equal(car.bits, 0); assert.equal(car.seen, 0); assert.equal(car.lost, false);
  const seen = new Set(); for (let mm = -80; mm <= 80; mm += 2) { const one = newCar(0.5, 1, 1.5); one.off = -mm / 1000; drive(one, way, put); drive(one, way, put); seen.add(one.seen); if (Math.abs(mm) < 8) assert.equal(one.seen, 0, `${mm}`); if (one.seen) assert.equal(Math.sign(one.seen), Math.sign(mm), `${mm}`); assert.equal(one.correction, 0, 'not yet'); }
  assert.ok(seen.size >= 14 && seen.size < 40, `${seen.size} steps`); const gone = newCar(0.5, 1, 1.5); gone.off = -0.067; for (let i = 0; i < 4; i++) drive(gone, way, put); assert.ok(gone.seen >= 6); gone.off = -0.12; drive(gone, way, put); drive(gone, way, put); assert.ok(gone.lost); assert.equal(gone.seen, cars.LOST);
});
test('u = P e + I sum(e) + D de/dt, and it turns the car by the difference of its wheels', () => {
  const way = road([S(8)]), car = newCar(0.5, 1, 2); car.off = -0.04; for (let i = 0; i < 24; i++) { drive(car, way, { p: 0.5, i: 0.3, d: 0.3 }); near(car.correction, cars.GAINS.p(0.5) * (car.p / cars.GAINS.p(0.5)) + car.i + car.d, 1e-12); near((car.right - car.left) / CAR.track, car.turn, 1e-9); near((car.right + car.left) / 2, car.speed, 1e-9); }
  assert.ok(car.p > 0 && car.i > 0 && car.off > -0.04, 'it turns to the left, back to its line'); assert.ok(car.cutLeft < car.drive && car.cutRight <= cars.CAP);
});
test('P: too little lets the car wander, too much makes it weave', () => {
  const way = road([S(16)]), late = (put) => run(way, put, { off: 0.03, pull: 0.026 }).filter((one) => one.s > 4), swing = [0, 0.4, 0.6, 0.8, 1].map((p) => rms(late({ p, i: 0, d: 0.3 }), (one) => one.turn));
  for (let k = 1; k < swing.length; k++) assert.ok(swing[k] > swing[k - 1], `turning ${swing.map((x) => x.toFixed(2))}`); assert.ok(swing[4] > 15 * swing[1]);
  const wide = [0, 0.2, 0.4, 0.6].map((p) => rms(late({ p, i: 0, d: 0.3 }), (one) => one.off)); for (let k = 1; k < wide.length; k++) assert.ok(wide[k] < wide[k - 1], `off the line ${wide.map((x) => x.toFixed(3))}`);
});
test('D: calms the weaving, and twitches at every joint', () => {
  const way = road([S(16)]), seams = road([S(16, 'straight', { joints: true })]), swing = [0, 0.3, 0.7].map((d) => rms(run(way, { p: 0.8, i: 0, d }, { off: 0.03 }).filter((one) => one.s > 4), (one) => one.turn)); assert.ok(swing[1] < swing[0] / 2 && swing[2] < swing[1] / 2, `${swing}`);
  const twitch = [0.2, 0.6, 1].map((d) => rms(run(seams, { p: 0.3, i: 0, d }), (one) => one.d)); assert.ok(twitch[1] > 2 * twitch[0] && twitch[2] > 1.5 * twitch[1], `${twitch}`); assert.ok(rms(run(way, { p: 0.3, i: 0, d: 1 }), (one) => one.d) < twitch[2] / 10, 'and not between them');
});
test('I: pulls the car back to its line in a long bend, winds up, and swings out behind it', () => {
  const way = road([S(3), T(270, 1.95, 'sweeper'), S(5)]), bend = way.things[1], out = [0, 0.3, 0.45].map((i) => { const list = run(way, { p: 0.3, i, d: 0.6 }); return { bend: mean(list.filter((one) => one.s > bend.to - bend.long / 3 && one.s < bend.to - 0.2), (one) => one.off), after: Math.max(...list.filter((one) => one.s > bend.to && one.s < bend.to + 2.5).map((one) => one.off)), sum: Math.max(...list.map((one) => one.sum)) }; });
  assert.ok(out[0].bend < -0.08, `without it ${out[0].bend}`); assert.ok(Math.abs(out[1].bend) < 0.5 * Math.abs(out[0].bend) && Math.abs(out[2].bend) < 0.015); assert.ok(out[1].after > 2.5 * out[0].after && out[2].after > 0.06, `behind the bend ${out.map((one) => one.after)}`); assert.ok(out.every((one) => one.sum <= cars.WIND + 1e-12));
  const straight = road([S(16)]), lean = (i) => Math.abs(mean(run(straight, { p: 0.05, i, d: 0.3 }, { pull: 0.026 }).filter((one) => one.s > 8), (one) => one.off)); assert.ok(lean(0.3) < lean(0) / 5, 'and takes out the pull of an uneven motor');
});

/* ---------- the owner's rule ---------- */
test('more correction: steadier and slower. Less: faster on the straight, and into the walls in the bends', () => {
  const straight = road([S(16)]), pace = [0, 0.25, 0.5, 0.75, 1].map((x) => mean(run(straight, { p: x, i: 0.3 * x, d: x }).filter((one) => one.s > 6), (one) => one.speed)); for (let k = 1; k < pace.length; k++) assert.ok(pace[k] < pace[k - 1] - 0.03, `speed on the straight ${pace.map((v) => v.toFixed(2))}`); assert.ok(pace[0] > 1.25 * pace[4]);
  for (const key of ['p', 'i', 'd']) assert.ok(cars.heldBack({ p: 0, i: 0, d: 0, [key]: 0.5 }) > 0 && cars.heldBack({ p: 0.5, i: 0.5, d: 0.5, [key]: 1 }) > cars.heldBack({ p: 0.5, i: 0.5, d: 0.5 }), key);
  for (const course of ORDER) {
    const at = (x) => { const runs = some(3, (seed) => race(() => ({ p: x, i: 0.3 * x, d: x }), { seed, course, alone: true })); return { knocks: mean(runs, (one) => one.knocks), time: mean(runs, (one) => one.time) }; }, [loose, less, more, tight] = [0.1, 0.35, 0.65, 1].map(at);
    assert.ok(loose.knocks > less.knocks && less.knocks > more.knocks && loose.knocks > 15 && more.knocks < 1 && tight.knocks < 1, `${course}: knocks ${[loose, less, more, tight].map((one) => one.knocks.toFixed(1))}`); assert.ok(tight.time > more.time + 2, `${course}: too much is slow`); if (course !== 'ribbon') assert.ok(loose.time > more.time + 2, `${course}: and so is too little`); // (the Ribbon has few bends, and forgives it sooner)
  }
});
test('a knock costs speed, and a harder one more', () => {
  const way = road([S(8)]), after = (course) => { const car = newCar(1, 1, 2.4); car.off = 0.09; car.course = car.angle = course; for (let i = 0; i < 40 && !car.hit; i++) drive(car, way, { p: 0, i: 0, d: 0 }); assert.ok(car.hit > 0); assert.equal(car.wall, 1); return { hit: car.hit, speed: car.speed }; }, soft = after(0.12), hard = after(0.4);
  assert.ok(hard.hit > soft.hit && hard.speed < soft.speed && soft.speed < 0.8 * 2.4, JSON.stringify([soft, hard]));
  for (const seed of [1, 2]) race(() => ({ p: 0, i: 0, d: 0 }), { seed, alone: true, watch({ cars: [car] }) { assert.ok(Math.abs(car.off) < courses.INNER / 2 - CAR.half + 0.002, 'never through a wall'); assert.ok(car.speed > 0 && car.speed < 4); } });
});

/* ---------- the race ---------- */
test('a race is 40 to 90 s, and skill shows', () => {
  for (const course of ORDER) {
    const by = Object.fromEntries(Object.entries(PEOPLE).map(([name, make]) => [name, some(name === 'does nothing' ? 4 : 12, (seed) => against(make(), { seed, course }))])), won = (name) => mean(by[name], (one) => +one.won), points = (name) => mean(by[name], (one) => one.score), time = (name) => mean(by[name], (one) => one.time);
    for (const [name, runs] of Object.entries(by)) for (const one of runs) assert.ok(one.finished && one.time > 40 && one.time < 90, `${course}, ${name}: ${one.time}`);
    assert.ok(won('best') >= 0.6 && won('good') >= 0.5 && won('average') <= 0.5 && won('beginner') === 0 && won('does nothing') === 0, `${course}: ${Object.keys(by).map((name) => `${name} ${won(name)}`)}`);
    assert.ok(points('best') > points('average') && points('good') > points('average') + 500 && points('average') > points('beginner') && points('average') > points('reckless') && points('beginner') > points('does nothing'), course); assert.ok(time('good') < time('average') && time('average') < time('beginner') && time('beginner') < time('does nothing'), course);
    assert.ok(mean(by.average, (one) => one.close) > 1.5 && mean(by.good, (one) => one.close) > 1.5, `${course}: near misses`); assert.ok(mean(by.reckless, (one) => one.knocks) > 8 && mean(by.beginner, (one) => one.knocks) < 3, course);
  }
});
test('a beginner gets something right within ten seconds, somebody who does nothing does not', () => {
  const first = (make, seed, course) => { const state = core.create({ seed, options: { course } }), player = make(); while (state.tick < 10 / STEP) { core.step(state, player ? player(state) : {}); if (state.events.some((event) => event.type === 'straight' && event.quick)) return state.time; } return null; };
  let early = 0, n = 0; for (const course of ORDER) for (const seed of some(10, (k) => k)) { n++; early += +(first(PEOPLE.beginner, seed, course) !== null); assert.equal(first(PEOPLE['does nothing'], seed, course), null); } assert.ok(early / n > 0.7, `${early} of ${n} have a quick first straight`);
  // P alone, pulled down once, not far and not soon, is enough for it.
  for (const course of ORDER) for (const p of [0.3, 0.45, 0.6]) for (const at of [1.2, 2, 3]) assert.ok(first(() => (state) => (state.time > at ? { p } : {}), 3, course) < 7, `${course}: P to ${p} at ${at} s`);
});
test('let go, then hold: one more in a row, worth more each time, until a knock', () => {
  let row = 0, sum = 0, broken = 0; race(core.bot(0.6), { seed: 2, course: 'switchback', watch(state) { let was = sum; for (const event of state.events) { if (event.type === 'broken') { assert.equal(event.row, row); assert.ok(row > 0); row = 0; broken++; } if (event.type === 'bends' && event.row) { assert.ok(event.held && state.quick); assert.equal(event.row, row + 1); row = event.row; sum += event.points; assert.ok(event.points > 0 && event.points <= core.ROW * Math.min(row, core.ROW_MOST)); } } if (!state.done) assert.equal(state.row, row); if (sum > was && !state.events.some((event) => ['hit', 'lap', 'close'].includes(event.type))) assert.ok(state.score >= sum - was); } }); assert.ok(sum > 0);
  for (const course of ORDER) { const nothing = race(null, { seed: 1, course, alone: true }), good = race(PEOPLE.good(), { seed: 1, course, alone: true }); assert.equal(nothing.quick, 0); assert.equal(nothing.row, 0); assert.ok(good.quick >= 7 && good.row >= 2, course); }
});
test('no place where the faders are left wins always, nor does a simple habit', () => {
  const puts = [[0, 0.15, 0.7], [0, 0.15, 0.5], [0, 0.35, 1], [0.2, 0, 0.5], [0.4, 0, 0.5], [0.4, 0.15, 0.7], [0.5, 0, 0.7], [0.6, 0.2, 0.6], [1, 0.3, 1], [0, 0, 0]].map(([p, i, d]) => () => () => ({ p, i, d })), { SETS } = core, flat = (name) => name === 'straight' || name === 'bridge', two = (loose, tight) => () => core.bot(0.85, { sets: Object.fromEntries(Object.keys(SETS).map((name) => [name, flat(name) ? loose : tight])), tune: { late: 0.25 } });
  const wins = (make) => ORDER.map((course) => mean(some(8, (seed) => +against(make(), { seed, course }).won)));
  for (const make of puts) { const rate = wins(make); assert.ok(Math.max(...rate) <= 0.3 && mean(rate) <= 0.12, `left at ${JSON.stringify(make()())}: ${rate}`); }
  const rates = [two([0, 0, 0.25], [0.6, 0, 0.8]), two([0, 0.1, 0.25], [0.6, 0.2, 0.8]), two([0, 0, 0], [1, 0, 1]), two([0.3, 0.1, 0.4], [0.9, 0.1, 0.9])].map(wins), best = wins(PEOPLE.good); for (const rate of rates) assert.ok(mean(rate) < mean(best) - 0.15 && Math.min(...rate) < 0.4, `two places only: ${rate}, good: ${best}`);
});
test('the rivals: the sharp one is quickest, the wild one knocks most, the steady one hardly, and none looks at the visitor', () => {
  for (const course of ORDER) {
    const runs = some(6, (seed) => race(null, { seed, course })), time = [0, 1, 2].map((k) => mean(runs, (one) => one.others[k])), knocks = [1, 2, 3].map((k) => mean(runs, (one) => one.state.cars[k].knocks)); assert.ok(time[0] < time[1] && time[1] < time[2] - 1, `${course}: ${time}`); assert.ok(knocks[1] > 2 * knocks[0] && knocks[1] > 5 && knocks[2] < 3.5, `${course}: ${knocks}`);
    const straight = (k) => { let sum = 0, n = 0; race(null, { seed: 2, course, watch(state) { const car = state.cars[k]; if (car.lap === 1 && courses.thingAt(road(course), car.s).index === 0 && car.quiet > 1) { sum += car.speed; n++; } } }); return sum / n; }; assert.ok(straight(2) > straight(3) + 0.25, `${course}: loose is faster on the straight than tight`);
  }
  const a = core.create({ seed: 5 }), b = core.create({ seed: 5 }), good = core.bot(1); for (let i = 0; i < 9000; i++) { core.step(a, good(a)); core.step(b, { p: 0, i: 1, d: 0 }); } for (const k of [1, 2, 3]) for (const key of ['s', 'off', 'speed', 'knocks']) assert.equal(a.cars[k][key], b.cars[k][key], `${core.RIVALS[k - 1].name} ${key}`);
  assert.deepEqual(rivals('loop', 5).map((t) => t < 90), [true, true, true]); const whole = race(PEOPLE.good(), { seed: 4 }), alone = against(PEOPLE.good(), { seed: 4, course: 'loop' }); assert.equal(whole.time, alone.time); assert.equal(whole.place, alone.place);
});
test('the race stays close: at the last lap somebody is usually within a second, and places change', () => {
  let close = 0, n = 0, swaps = 0; for (const course of ORDER) for (const name of ['average', 'good']) for (const seed of [1, 2, 3, 4, 5]) { let gap = null; const one = race(PEOPLE[name](), { seed, course, watch(state) { if (state.events.some((event) => event.type === 'lastLap')) gap = Math.min(...state.cars.slice(1).map((car) => Math.abs(car.gap))); } }); n++; close += +(gap < 2.5); swaps += one.swaps; } assert.ok(close / n > 0.7, `${close} of ${n}`); assert.ok(swaps / n > 4, `${swaps / n} changes of place`);
});
test('what is told to the picture: the road ahead, the coach, the lamps, the places', () => {
  let tight = 0, n = 0, wound = 0, twitch = 0, weave = 0, lights = 0; const seen = new Set(), changes = [];
  race(core.bot(1), { seed: 3, watch(state) {
    const mine = state.cars[0], { next, cue } = state; assert.equal(next.length, 4); assert.equal(next[0].distance, 0); assert.ok(next[0].left >= 0 && next[1].distance <= next[2].distance && next[1].distance < next[0].left + 1e-6 && Math.abs(next[1].distance - next[0].left) < 1e-6);
    assert.ok(cue.in > 0 && ['loose', 'tight'].includes(cue.want)); if (changes.at(-1) !== cue.want) changes.push(cue.want); n++; tight += +(cue.want === 'tight'); state.events.forEach((event) => seen.add(event.type));
    for (const car of state.cars) { assert.ok(car.weave >= 0 && car.weave <= 1 && car.twitch >= 0 && car.twitch <= 1 && car.wound >= 0 && car.wound <= 1 && car.room >= 0); assert.ok(car.gap === car.s - mine.s); } assert.deepEqual([...state.cars.map((car) => car.place)].sort(), [1, 2, 3, 4]); lights |= mine.bits; wound = Math.max(wound, mine.wound); twitch = Math.max(twitch, mine.twitch);
  } });
  race(() => ({ p: 1, i: 0, d: 0 }), { seed: 3, alone: true, watch(state) { weave = Math.max(weave, state.cars[0].weave); } }); assert.ok(weave > 0.6 && wound > 0.3 && twitch > 0.3, `${weave} ${wound} ${twitch}`); assert.equal(lights, 2 ** 14 - 1, 'every sensor lights at some time');
  assert.ok(tight / n > 0.3 && tight / n < 0.8); assert.ok(changes.length >= 12 && changes.length <= 30, `${changes.length} changes of the coach's word`); for (const type of ['go', 'joint', 'straight', 'bends', 'lap', 'lastLap', 'finish', 'place', 'close']) assert.ok(seen.has(type), type);
  const state = core.create({ seed: 1 }), at = core.pose(state, 0), way = road('loop'); near(at.x, way.length ? courses.placeAt(way, core.GRID, state.cars[0].across).x : 0, 1e-12); near(at.heading, 0, 1e-6); assert.equal(state.cue.want, 'loose', 'the first word');
});
test('any input at all: the race goes on, stays finite and ends', () => {
  const wild = [() => ({ p: NaN, i: undefined, d: 'x' }), () => ({ p: 9, i: -4, d: Infinity }), () => undefined, (state) => ({ p: state.tick % 60 < 30 ? 0 : 1, i: 1, d: state.tick % 14 < 7 ? 1 : 0 }), () => ({ p: 1, i: 1, d: 0 }), () => ({ p: 0, i: 1, d: 0 })];
  wild.forEach((put, k) => { for (const course of ORDER) { const one = race(put, { seed: k + 1, course, alone: true, watch({ cars: [car] }) { if (!Number.isFinite(car.s + car.off + car.speed + car.turn + car.angle + car.correction)) assert.fail(`${k} ${course}`); } }); assert.ok(['finished', 'late'].includes(one.ended) && one.time <= core.TIME_MOST + 1 && one.score >= 0, `${k} ${course}: ${one.time}`); } });
});
test('after the end nothing counts any more, and the others drive on', () => {
  const state = core.create({ seed: 2 }), player = core.bot(1); while (!core.result(state)) core.step(state, player(state)); const end = JSON.stringify(core.result(state)), s = state.cars[3].s; for (let i = 0; i < 2400; i++) { core.step(state, { p: 0, i: 0, d: 0 }); assert.ok(!state.events.some((event) => event.type === 'close' || event.type === 'place')); } assert.equal(JSON.stringify(core.result(state)), end); assert.ok(state.cars[3].s > s + 5); assert.ok(state.cars.every((car) => car.finish !== null));
});
