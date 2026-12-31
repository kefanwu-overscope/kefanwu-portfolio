// The rules of KEEP YOUR COOL: the climates come as agreed, every road can be ridden, the jacket answers late and its cooling side turns over like a real Peltier module,
// switching before the climate does is best, and no fixed lever and no simple habit wins.   node --test tools/play-tests/ride-core.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as core from '../../play/20270203/ride-core.js';
import * as course from '../../play/20270203/ride-course.js';
import * as heat from '../../play/20270203/ride-heat.js';
import { HABITS, PEOPLE, changes, many, mark, mean, quarters, ride } from './ride-search.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url)), text = (path) => readFileSync(root + path, 'utf8');
const { STEP } = core, { CLIMATES, road } = course, near = (a, b, by, what) => assert.ok(Math.abs(a - b) <= by, `${what ?? ''} ${a} is not ${b} by ${by}`);
const some = (n, of) => Array.from({ length: n }, (_, k) => of(k + 1)), score = (runs) => mean(runs, (run) => run.score);
const kinds = (way, kind) => way.things.filter((one) => one.kind === kind);
// A state put somewhere on its road, already riding, with an even body.
function at(seed, s, more = {}) { const state = core.create({ seed }), way = road(seed); Object.assign(state, { s, speed: core.FULL, leg: course.legAt(way, s), tick: 1200, called: 9, told: 99, ...more }); state.jacket.body = more.body ?? 0; delete state.body; return state; }
const go = (state, seconds, input = {}) => { const events = []; for (let i = 0; i < seconds / STEP; i++) { core.step(state, typeof input === 'function' ? input(state) : input); for (const one of state.events) events.push({ ...one, at: i * STEP }); } return events; };
// The body and the jacket alone, in one climate, with the lever held.
function held(name, lever, seconds, { body = 0, hot = CLIMATES[name].air } = {}) { const one = { ...heat.newJacket(hot), body, lever }, list = []; for (let t = 0; t < seconds; t += STEP) { heat.warm(one, CLIMATES[name], STEP); list.push({ body: one.body, hot: one.hot, blow: one.blow }); } return list; }

/* ---------- what it is ---------- */
test('the files are rules only: no screen, no clock, no chance of their own, plain English letters', () => {
  for (const name of ['ride-core.js', 'ride-course.js', 'ride-heat.js', 'ride-bot.js']) {
    const source = text(`play/20270203/${name}`), code = source.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, ''); assert.match(source, /^[\x00-\x7f]*$/, name);
    assert.doesNotMatch(code, /\b(?:document|window|performance|Date|THREE|globalThis|setTimeout|localStorage)\b|Math\.random/, name); for (const [, from] of code.matchAll(/from '([^']+)'/g)) assert.match(from, /^\.\//, name);
    assert.doesNotMatch(source, /\d\s*(?:degC|deg C|degrees C|K\b|W\b|watts?\b|Wh\b|mAh\b|CFM\b)/, `${name}: no figure of the project`);
  }
});
test('state, step, result: whole metres, plain data, the same again from the same seed', () => {
  const a = core.create({ seed: 7 }), b = core.create({ seed: 7 }), ma = core.bot(0.6), mb = core.bot(0.6); let c = null;
  for (let i = 0; i < 9000; i++) { const put = ma(a); assert.equal(core.step(a, put), undefined); core.step(b, mb(b)); if (c) core.step(c, put); else if (i === 4000) c = JSON.parse(JSON.stringify(a)); assert.equal(core.result(a), null); }
  const [ja, jb, jc] = [a, b, c].map((one) => JSON.stringify(one)); assert.equal(ja, jb); assert.equal(jc, ja, 'also when it goes on from a copy as text'); assert.doesNotMatch(ja, /NaN|Infinity/);
  const pick = ({ state, ...rest }) => rest, done = ride(core.bot(0.6), { seed: 7 }), again = ride(core.bot(0.6), { seed: 7 }); assert.deepEqual(pick(done), pick(again)); assert.ok(Number.isInteger(done.score) && done.score > 0); near(done.state.time, core.RUN, 2 * STEP); assert.equal(done.metres, done.score);
  assert.notDeepEqual(road(1).things, road(2).things); assert.ok(core.RUN >= 75 && core.RUN <= 90);
});
test('nothing breaks: big seeds, no input, wrong input, and riding on after the end', () => {
  for (const seed of [0, 1, 2 ** 31 - 1, 0x7fffffff - 1]) for (const input of [undefined, null, {}, { steer: NaN, lever: NaN }, { steer: 99, lever: -99 }, { key: -1, lever: 5 }]) {
    const state = core.create({ seed }); for (let i = 0; i < 1500; i++) { core.step(state, input); if (i % 100 === 0) { const { x, y, z, heading, lean, pitch } = core.pose(state); for (const v of [x, y, z, heading, lean, pitch, state.soon, state.jacket.body, state.jacket.hot, core.haze(state), core.frost(state)]) assert.ok(Number.isFinite(v)); assert.ok(Math.abs(lean) <= core.LEAN.most); } }
    assert.ok(state.across >= -course.BANK && state.across <= course.BANK); assert.ok(Math.abs(state.jacket.lever) <= 1);
  }
  const { state } = ride(core.bot(0.8), { seed: 5 }), last = core.result(state), s = state.s; go(state, 10, { steer: 1, lever: 1 }); assert.deepEqual(core.result(state), last); assert.ok(state.s > s && state.speed < 0.5, 'it rolls out'); assert.ok(Math.abs(state.across) <= course.BANK);
});

/* ---------- the road ---------- */
test('desert, blizzard, volcano, and then as the seed has it: never the same twice, never three hot ones in a row', () => {
  const orders = new Set(); let fresh = 0;
  for (let seed = 1; seed <= 200; seed++) {
    const legs = course.legsOf(seed), names = legs.map((leg) => leg.name); assert.deepEqual(names.slice(0, 3), ['desert', 'blizzard', 'volcano']); assert.deepEqual(legs.slice(0, 3).map((leg) => leg.long), [460, 440, 420]); orders.add(names.slice(3, 8).join()); fresh += names.slice(3, 11).filter((name) => name === 'blizzard').length;
    for (let i = 1; i < legs.length; i++) { assert.notEqual(names[i], names[i - 1]); assert.equal(legs[i].from, legs[i - 1].to); if (i > 1) assert.ok(names.slice(i - 2, i + 1).includes('blizzard'), names.join()); assert.ok(legs[i].long > 240, 'time for the lever'); }
    assert.ok(legs[8].long < legs[3].long && legs[3].long < legs[2].long, 'they come faster and faster'); assert.ok(legs.at(-1).to >= course.LONGEST);
  }
  assert.ok(orders.size > 12, `${orders.size} orders`); near(fresh / 200 / 8, 0.42, 0.1, 'share of blizzards');
});
test('the road bends one way and the other, never back onto itself, and is straight where the climate changes and round a jump', () => {
  for (const seed of some(40, (k) => k * 7919)) {
    const way = road(seed); assert.ok(way.things.length > 60); let most = 0; for (let i = 1; i < way.count; i++) { most = Math.max(most, Math.abs(way.heading[i])); near(Math.hypot(way.x[i] - way.x[i - 1], way.y[i] - way.y[i - 1]), course.NODE, 1e-6); assert.ok(Math.abs(way.z[i] - way.z[i - 1]) / course.NODE < 0.09, 'no steep hill'); assert.ok(Math.abs(way.bend[i]) <= 1 / 260); }
    assert.ok(most < 0.8 && most > 0.1, `points ${most} rad away`);
    for (const leg of way.legs.slice(1, -1)) for (let s = leg.from - 60; s < leg.from + 10; s += 5) near(course.bendAt(way, s), 0, 1e-4, 'a front stands across a straight road');
    for (const ramp of kinds(way, 'ramp')) for (let s = ramp.s - 5; s < ramp.s + 60; s += 5) near(course.bendAt(way, s), 0, 1e-4, 'a jump is straight');
  }
});
test('one can ride every road without touching anything, and land after every jump, with three quarters of the steering, at the highest speed', () => {
  const N = 121, place = (i) => -6 + i / 10, DS = 2, half = core.HALF, fast = core.FULL * (1 + core.LAST.speed), share = 0.75 * course.SIDE * DS / fast / 0.1;
  const up = fast * Math.sin(course.RAMP.angle), flight = (h) => fast * (up + Math.sqrt(up * up + 2 * 9.81 * (course.RAMP_HEIGHT - h))) / 9.81, lands = flight(0), low = flight(0.6); assert.ok(lands > 45 && lands < 60); // m behind the ramp's edge; in the air one goes straight on
  for (const seed of some(60, (k) => k)) {
    const way = road(seed), edges = kinds(way, 'ramp').map((one) => one.s + one.long); let open = some(N, (k) => Math.abs(place(k - 1)) < 0.5);
    for (let k = 1; k * DS < 3700; k++) {
      const s = k * DS, here = way.things.filter((one) => one.s < s + DS && one.s + one.long > s), [right, left] = course.banksAt(way, s), edge = edges.find((one) => s > one && s < one + lands), over = edge !== undefined && s < edge + low;
      if (edge === undefined) for (let q = Math.floor(k * share) - Math.floor((k - 1) * share); q > 0; q--) open = open.map((on, i) => on || open[i - 1] || open[i + 1] || false);
      open = open.map((on, i) => { const a = place(i); if (!on || Math.abs(a) > course.ROAD || a > left - half || a < right + half) return false; return here.every((one) => {
        if (one.kind === 'rock') return over || Math.abs(a - one.across) >= one.radius + half; if (one.kind === 'ice') return over || a <= one.from || a >= one.to; if (one.kind === 'ramp') return Math.abs(a - one.across) < one.half; if (over || one.kind !== 'crack') return true;
        const [c, d] = [s, s + DS].map((x) => one.from + (one.to - one.from) * Math.min(1, Math.max(0, (x - one.s) / one.long))); return a < Math.min(c, d) - 0.55 || a > Math.max(c, d) + 0.55; }); });
      assert.ok(open.some(Boolean), `seed ${seed}: no way through at ${s} m`);
    }
  }
});
test('what stands on it: a battery after a few seconds, nothing to steer round while a climate changes, more and more later', () => {
  for (const seed of some(40, (k) => k)) {
    const way = road(seed), first = way.things[0]; assert.equal(first.kind, 'battery'); assert.ok(first.s < 80); assert.ok(way.things[1].s > 180, 'the first rock comes later');
    for (const leg of way.legs.slice(1, -1)) for (const one of way.things) if (['rock', 'ice', 'crack', 'ramp'].includes(one.kind)) assert.ok(one.s + one.long < leg.from - 45 || one.s > leg.from + 30, `${one.kind} at ${one.s}, front at ${leg.from}`);
    const ramps = kinds(way, 'ramp'), third = way.legs[2]; assert.ok(ramps.some((one) => one.s > third.from && one.s < third.to), 'the jump over the lava'); assert.equal(ramps.length, kinds(way, 'rift').length); assert.ok(kinds(way, 'pass').length >= 2); assert.ok(kinds(way, 'battery').length > 8);
    for (const one of way.things) if (one.kind === 'battery') { const [right, left] = course.banksAt(way, one.s); assert.ok(one.across > right + 0.5 && one.across < left - 0.5, 'a battery one can reach'); }
    for (const one of kinds(way, 'pass')) { const [right, left] = course.banksAt(way, one.s + one.long / 2); near(left - right, 2 * one.half, 1e-9); assert.ok(left - right > 6 * core.HALF); }
  }
  const things = (from, to) => mean(some(60, (seed) => road(seed).things.filter((one) => !['battery', 'rift'].includes(one.kind) && one.s >= from && one.s < to).length / (to - from))); assert.ok(things(2700, 3500) > 1.25 * things(900, 1320) && things(2700, 3500) >= 0.95 * things(1320, 2700), 'more late than early');
});

/* ---------- the jacket ---------- */
test('the cooling side is a Peltier module: it turns over at the most current and pumps less the hotter its hot side is', () => {
  const steps = some(100, (k) => k / 100), list = steps.map((lever) => heat.pumped(-lever, 0)); for (let i = 1; i < list.length; i++) assert.ok(list[i] >= list[i - 1]); assert.ok(list[99] - list[89] < 0.25 * (list[49] - list[39]), 'the end of the lever brings hardly anything more');
  for (const lever of [0.3, 0.6, 1]) { assert.ok(heat.pumped(-lever, 0.9) < 0.4 * heat.pumped(-lever, 0)); assert.equal(heat.pumped(lever, 0), 0); } assert.ok(heat.pumped(-1, 9) > 0, 'never nothing');
  for (const want of [-0.4, -0.1, 0, 0.1, 0.4]) for (const hot of [0, 0.5]) { const lever = heat.leverFor(want, hot), got = lever > 0 ? -heat.WARM * lever : heat.pumped(lever, hot); near(got, want, 1e-9); }
});
test('full cold in the volcano: strong for two seconds, then the hot side is too hot and a gentler lever cools more', () => {
  const full = held('volcano', -1, 20), gentle = held('volcano', -0.62, 20), when = (list, t) => list[Math.round(t / STEP) - 1];
  assert.ok(when(full, 1).blow < 1.15 * when(gentle, 1).blow, 'full cold is stronger at first'); assert.ok(when(full, 4).blow > 0.8 * when(gentle, 4).blow, 'and weaker after a few seconds'); assert.ok(when(full, 18).blow > 0.6 * when(gentle, 18).blow, 'much weaker in the end');
  assert.ok(when(full, 3).hot > heat.HOT_SIDE.warn, 'the hot side is over the mark'); assert.ok(when(gentle, 8).hot < heat.HOT_SIDE.warn, 'and is not with the gentler one');
  const best = some(20, (k) => k / 20).map((lever) => [lever, held('volcano', -lever, 25).at(-1).blow]).sort((a, b) => a[1] - b[1])[0][0]; assert.ok(best >= 0.35 && best <= 0.8, `the best steady lever is ${best}, not the end`);
});
test('the hot side gives its heat away quickly in the blizzard, slowly in the hot air', () => {
  const left = Object.keys(CLIMATES).map((name) => held(name, 0, 4, { hot: 0.9 }).at(-1).hot); assert.ok(left[1] < 0.25 && left[0] > 0.4 && left[2] > 0.5, left.join());
});
test('the lever is answered late, and the faint mark tells it', () => {
  const list = held('blizzard', 1, 4, { body: 0 }), low = list.indexOf(list.reduce((a, b) => (b.body < a.body ? b : a))) * STEP; assert.ok(low > 0.7 && low < 2.5, `the body goes on getting colder for ${low.toFixed(2)} s`);
  for (const [name, lever] of [['blizzard', 0.4], ['volcano', -0.7], ['desert', -0.2]]) { const one = { ...heat.newJacket(CLIMATES[name].air), lever }, told = heat.soon(one, CLIMATES[name], 2); near(held(name, lever, 2, { body: one.body }).at(-1).body, told, 0.03, name); }
  const state = at(3, 300); go(state, 0.2, { lever: -1 }); assert.ok(state.jacket.lever <= -0.95, 'the lever itself moves at once'); go(state, 0.1); assert.ok(state.jacket.lever <= -0.99, 'and stays where it was put');
});
test('who is too late gets out of it again: the jacket helps most at the ends of the scale, and only the way it should', () => {
  const { newJacket, warm, COMFORT, WORST } = heat, { climateAt } = course, clamp = (v, low, high) => Math.min(high, Math.max(low, v));
  // from the end of the scale, 40 m into a climate, with the lever where it belongs from now on, at the speed one has then
  const out = (name, side, lever) => { const times = []; let least = 0, legs = 0; for (let seed = 1; seed <= 20; seed++) { const way = road(seed); for (const leg of way.legs.slice(0, 11)) { if (leg.name !== name) continue; const end = way.legs[leg.index + 1].from - 5, one = { ...newJacket(0.2), body: side * WORST, hot: side > 0 ? 0.45 : 0.2, lever }; let s = leg.from + 40, t = 0, best = WORST; while (Math.abs(one.body) > COMFORT && t < 9) { warm(one, climateAt(way, Math.min(s, end)), 1 / 60); best = Math.min(best, Math.abs(one.body)); s += 42 * (0.9 - 0.52 * clamp((Math.abs(one.body) - COMFORT) / (1 - COMFORT), 0, 1)) / 60; t += 1 / 60; } times.push(t); least += best; legs += 1; } } return { most: Math.max(...times), best: least / legs }; };
  assert.ok(out('blizzard', -1, 1).most < 6.5, 'out of the cold'); assert.ok(out('desert', 1, -0.72).most < 6.5, 'out of the heat of the desert'); assert.ok(out('volcano', 1, -0.6).best < 0.65, 'in the volcano at least nearly');
  const far = { ...newJacket(0.2), body: -0.9 }, place = { load: -0.2, air: 0.2, shed: 0.3 }, still = { ...far }; for (let t = 0; t < 2; t += 1 / 60) warm(still, place, 1 / 60); assert.ok(still.body <= -WORST + 1e-9, 'nothing done is no help'); const wrong = { ...far, lever: -0.5 }; for (let t = 0; t < 2; t += 1 / 60) warm(wrong, place, 1 / 60); assert.ok(wrong.body <= still.body + 1e-9, 'and the wrong end of the lever none either');
});
test('comfortable is full speed; too hot and too cold are slow and can be seen', () => {
  const speed = (body) => { const state = at(3, 100, { body }); for (let i = 0; i < 480; i++) { state.jacket.body = body; core.step(state, { steer: 0 }); state.s = Math.min(state.s, 150); } return state; };
  near(speed(0).speed, core.FULL, 0.1); near(speed(0.37).speed, core.FULL, 0.1); assert.ok(speed(0.45).speed < 0.93 * core.FULL); assert.ok(speed(1).speed < 0.45 * core.FULL && speed(-1).speed < 0.45 * core.FULL); near(speed(0.7).speed, speed(-0.7).speed, 0.1);
  assert.equal(core.haze(speed(0)), 0); assert.ok(core.haze(speed(1)) > 0.95 && core.frost(speed(1)) === 0); assert.ok(core.frost(speed(-1)) > 0.95 && core.haze(speed(-1)) === 0); assert.ok(speed(1).feels === 'hot' && speed(-1).feels === 'cold');
});

/* ---------- on the road ---------- */
test('steering: right is right, a bend carries outwards, on ice nothing changes, a key is a gentle thumb', () => {
  const right = at(3, 100); go(right, 0.6, { steer: 1 }); assert.ok(right.across < -1.5, 'plus is to the right'); assert.ok(right.side < 0); const lean = at(3, 100); go(lean, 0.1, { steer: 1 }); assert.ok(lean.lean < -0.2, 'and it leans that way first');
  const way = road(3), i = way.bend.findIndex((bend) => Math.abs(bend) > 1 / 400), bend = at(3, i * course.NODE); go(bend, 1.2, { steer: 0 }); assert.ok(bend.across * way.bend[i] < 0, 'outwards'); assert.ok(bend.lean * way.bend[i] > 0, 'and it leans into the bend');
  const ice = kinds(way, 'ice')[0], middle = (ice.from + ice.to) / 2, slide = at(3, ice.s + 1, { across: middle }), dry = at(3, 100, { across: middle }); go(slide, 0.4, { steer: 1 }); go(dry, 0.4, { steer: 1 }); assert.ok(slide.ice); assert.ok(Math.abs(slide.across - middle) < 0.4 * Math.abs(dry.across - middle));
  const key = at(3, 100), thumb = at(3, 100); go(key, 0.3, { key: 1 }); go(thumb, 0.3, { steer: 1 }); assert.ok(key.across < 0 && key.across > thumb.across); go(key, 0.3, {}); assert.equal(key.steer, 0, 'and comes back');
});
test('a rock: a fall that costs a few seconds, and the rider is back on a free piece of road at once', () => {
  let cost = 0; for (const seed of some(12, (k) => k)) {
    const way = road(seed), rock = kinds(way, 'rock')[1], start = (more) => at(seed, rock.s - 60, { across: rock.across, ...more }), state = start(), free = start({ shield: 2 }), hold = (one) => { one.across = rock.across; one.side = 0; return {}; }, events = go(state, 1.6, hold); go(free, 1.6, hold);
    assert.equal(events.filter((one) => one.type === 'fall').length, 1); assert.ok(events.at(-1).type !== 'time'); const more = [...go(state, 2.6, core.bot(0.9))]; go(free, 2.6, core.bot(0.9)); const fall = events.find((one) => one.type === 'fall').at, up = [...events.map((one) => one), ...more.map((one) => ({ ...one, at: one.at + 1.6 }))].find((one) => one.type === 'up');
    near(up.at - fall, core.FALL.seconds, 0.05, 'back on the road'); assert.equal(state.count.falls, 1, 'and not over the next one'); assert.ok(Math.abs(state.across) <= course.ROAD); go(state, 3, core.bot(0.9)); go(free, 3, core.bot(0.9)); cost += (free.s - state.s) / core.FULL / 12; }
  assert.ok(cost > 1.5 && cost < 4.5, `a fall costs ${cost.toFixed(1)} s`);
});
test('a battery: the hot side cools at once and the body comes back to the middle, from either side', () => {
  for (const body of [0.8, -0.8]) { const way = road(4), one = kinds(way, 'battery')[1], state = at(4, one.s - 20, { across: one.across, body }), other = at(4, one.s - 20, { across: one.across > 0 ? -3 : 3, body }); for (const it of [state, other]) it.jacket.hot = 0.9; const events = go(state, 2.4), none = go(other, 2.4); assert.ok(events.some((e) => e.type === 'battery') && !none.some((e) => e.type === 'battery')); assert.ok(state.jacket.hot < other.jacket.hot - 0.35); assert.ok(Math.abs(state.jacket.body) < Math.abs(other.jacket.body) - 0.3); assert.equal(state.count.batteries, 1); }
});
test('the ramp: at speed one flies over the rift, slowly one lands in it, beside the ramp one rides through it', () => {
  const way = road(6), ramp = kinds(way, 'ramp')[0], jump = (speed, across = ramp.across) => { const state = at(6, ramp.s - 8, { across, speed }), events = []; let high = 0; for (let i = 0; i < 2.6 / STEP; i++) { state.across = state.s < ramp.s + 6 ? across : state.across; if (state.s < ramp.s + 6) { state.speed = speed; state.side = 0; } core.step(state, {}); high = Math.max(high, state.height); events.push(...state.events.map((e) => e.type)); } return { events, high, state }; };
  const fast = jump(core.FULL), slow = jump(18), beside = jump(core.FULL, ramp.across > 0 ? -2.6 : 2.6); assert.ok(fast.events.includes('jump') && fast.events.includes('over') && fast.events.includes('land') && !fast.events.includes('rift')); assert.ok(fast.high > 0.9 && fast.high < 2.5, `${fast.high} m high`);
  assert.ok(slow.events.includes('jump') && slow.events.includes('rift') && !slow.events.includes('over')); assert.ok(beside.events.includes('rift') && !beside.events.includes('jump')); assert.ok(beside.state.s < fast.state.s - 25, 'riding through it costs time'); assert.ok(beside.state.jacket.body > fast.state.jacket.body + 0.1, 'and it is hot down there');
});
test('a hot crack, the rough edge and a bank all cost speed, and none of them stops the ride', () => {
  const way = road(6), crack = kinds(way, 'crack')[0], over = at(6, crack.s - 5, { across: (crack.from + crack.to) / 2 }), events = go(over, 1.2, (one) => { one.side = 0; return {}; }); assert.ok(events.some((e) => e.type === 'scorch')); assert.ok(over.jacket.body > 0.15);
  const rough = at(3, 100, { across: 5.4 }), told = go(rough, 1.5, (one) => { one.across = 5.4; one.side = 0; return {}; }); assert.ok(told.some((e) => e.type === 'off')); near(rough.speed, core.FULL * core.ROUGH, 1); const bank = at(3, 100, { across: 6 }), hit = go(bank, 1.5, { steer: -1 }); assert.ok(hit.some((e) => e.type === 'scrape')); assert.ok(bank.speed > 12 && bank.speed < rough.speed); go(bank, 0.8, { steer: 1 }); assert.ok(bank.across < 4.5, 'one gets away from it');
});
test('a clean change of climate is a boost, and every one in a row is a stronger one', () => {
  const run = ride(PEOPLE.good(), { seed: 11 }), clean = []; const state = core.create({ seed: 11 }), hand = PEOPLE.good(); while (!core.result(state)) { core.step(state, hand(state)); for (const e of state.events) if (e.type === 'clean') clean.push({ row: e.row, boost: state.boost }); } assert.equal(clean.length, run.clean); assert.ok(clean.length >= 5); assert.ok(clean.every((one) => one.boost > 2.9)); assert.ok(Math.max(...clean.map((one) => one.row)) >= 4);
  const { more } = core.CLEAN; for (let i = 1; i < more.length; i++) assert.ok(more[i] > more[i - 1]); assert.ok(more.at(-1) <= 0.25);
});
test('what is told, and when: the next climate 280 m before, the switch aloud for the first two, the record, the last ten seconds', () => {
  const state = core.create({ seed: 8, options: { best: 1500 } }), hand = core.bot(0.8), told = []; while (!core.result(state)) { core.step(state, hand(state)); for (const e of state.events) told.push({ ...e, s: state.s, time: state.time, next: { ...state.next } }); }
  const of = (type) => told.filter((e) => e.type === type), way = road(8); assert.equal(of('go').length, 1); assert.equal(of('time').length, 1); assert.equal(of('ten').length, 1); near(of('ten')[0].time, core.RUN - 10, 0.02); assert.equal(of('last').length, 1); near(of('last')[0].time, 0.7 * core.RUN, 0.1); assert.equal(of('record').length, 1); near(of('record')[0].s, 1500, 1);
  for (const e of of('ahead')) { near(way.legs[e.next.index].from - e.s, course.AHEAD, 60); assert.equal(e.climate, way.legs[e.next.index].name); assert.ok(e.seconds > core.LEAD + 2, `${e.seconds} s to think`); } assert.ok(of('ahead').length >= of('front').length);
  assert.deepEqual(of('switch').map((e) => e.to), ['warm', 'cold']); for (const e of of('switch')) assert.ok(e.next.time > core.CALL.least - 0.1 && e.next.time < core.CALL.most, `${e.next.time}`); const plain = ride(core.bot(0.8), { seed: 8 }); assert.equal(plain.told.record, undefined);
});

/* ---------- as a game ---------- */
test('who does nothing, a beginner, an average and a good visitor are far apart, on (nearly) every road', () => {
  const [none, beginner, hesitant, average, good] = ['does nothing', 'beginner', 'hesitant', 'average', 'good'].map((name) => many(PEOPLE[name], 24)); const top = score(good);
  assert.ok(score(none) < 0.5 * top); assert.ok(score(beginner) > 0.62 * top && score(beginner) < 0.82 * top, `beginner ${score(beginner) / top}`); assert.ok(score(hesitant) < score(beginner)); assert.ok(score(average) > 1.15 * score(beginner) && score(average) < 0.98 * top);
  beginner.forEach((run, k) => assert.ok(good[k].score > 1.1 * run.score, `seed ${run.seed}`)); for (const run of beginner) { assert.ok(Math.min(run.first.battery ?? 99, run.first.comfort ?? 99) <= 5, `seed ${run.seed}: the first success at ${run.first.battery}`); assert.ok(run.climates >= 5 && run.ok); } for (const run of hesitant) assert.ok(run.climates >= 2);
  assert.ok(none.filter((run) => run.ok).length <= 3, 'nothing done is not done'); assert.ok(mean(good, (run) => run.falls) < 1); assert.ok(mean(good, (run) => run.comfort) > 0.9 && mean(beginner, (run) => run.comfort) < 0.5);
  const [a, b, c] = [0.2, 0.5, 1].map((skill) => score(many(() => core.bot(skill), 12))); assert.ok(a < b && b < c, `${a} ${b} ${c}`);
});
test('no place of the lever wins, and neither does a simple habit', () => {
  const good = score(many(PEOPLE.good, 12)); for (let lever = -1; lever <= 1.001; lever += 0.2) { const got = score(many(() => core.bot(0.85, { style: lever }), 6)); assert.ok(got < 0.72 * good, `lever ${lever.toFixed(1)} left there: ${(got / good).toFixed(2)}`); }
  for (const [name, habit] of Object.entries(HABITS)) { const got = score(many(() => core.bot(0.85, { style: habit }), 12)); assert.ok(got < 0.92 * good, `${name}: ${(got / good).toFixed(2)}`); }
  const aided = score(many(mark(2.5), 12)); assert.ok(aided < 0.98 * good, `the faint mark followed all the way: ${(aided / good).toFixed(2)}`);
});
test('two seconds before the climate changes is the time; at the border is late, later is worse, four seconds is too early', () => {
  const [late, border, right, early] = [-1.5, 0, 2, 4].map((lead) => score(many(() => core.bot(0.85, { tune: { late: 0.25, lead } }), 14))); assert.ok(right > 1.06 * border && border > 1.03 * late && right > 1.06 * early, [late, border, right, early].map(Math.round).join()); assert.ok(core.LEAD > 1.5 && core.LEAD < 2.6);
});
test('every kind of change asks for the lever', () => {
  const list = changes(14, { late: [3] }); assert.equal(Object.keys(list).length, 6); for (const [kind, one] of Object.entries(list)) assert.ok(one.alone > 12, `${kind}: leaving the lever alone costs ${one.alone.toFixed(0)} m`); assert.ok(mean(Object.values(list), (one) => one.alone) > 50); assert.ok(mean(Object.values(list), (one) => one.late[0]) > 15);
});
test('steering matters too, and the last quarter is the wildest', () => {
  const good = score(many(PEOPLE.good, 8)), straight = score(many(() => core.bot(0.85, { steers: false }), 8)), keys = score(many(() => core.bot(0.85, { keys: true }), 8)); assert.ok(straight < 0.82 * good, `hands off the bar: ${straight / good}`); assert.ok(keys > 0.95 * good, `with keys: ${keys / good}`);
  const four = quarters(PEOPLE.good, 14), last = four[3]; for (const key of ['speed', 'load', 'fronts', 'stretches', 'things', 'moves']) for (const other of four.slice(0, 3)) assert.ok(last[key] >= 0.97 * other[key], `${key}: ${other[key].toFixed(2)} and then ${last[key].toFixed(2)}`); assert.ok(last.comfort < four[1].comfort - 0.05, 'and the hardest');
});

test('the sign at the lever helps who follows it late, and hardly speaks to who rides well', () => {
  // a visitor who knows nothing: holds the key the sign shows 0.6 s after it comes and lets go 0.2 s after it is gone; follows: false: leaves the lever where it stands
  const visit = (seed, { follows = true, skill = 0 } = {}) => {
    const state = core.create({ seed }), hands = core.bot(skill || 0.7), note = { called: '', asked: '', side: 0, leg: 0, why: '' }; let was = '', since = 0, push = '', good = 0, asks = 0, turned = 0, steps = 0, last = '', leg = -1;
    while (!state.done) {
      const input = hands(state), ask = heat.help(state, note); for (const e of state.events) if (e.type === 'switch') note.called = e.to;
      if (ask !== was) { if (note.why === 'out') { if (leg === state.leg && last && last !== ask) turned += 1; last = ask; leg = state.leg; } was = ask; since = state.time; } if (ask) asks += 1; if (ask && state.time - since > 0.6) push = ask; else if (!ask && state.time - since > 0.2) push = '';
      if (!skill) input.lever = follows ? Math.min(1, Math.max(-1, state.jacket.lever + (push ? (push === 'cold' ? -1 : 1) * 2 / 0.8 * STEP : 0))) : state.jacket.lever; core.step(state, input); steps += 1; if (state.feels === 'good') good += 1;
    } return { score: state.score, good: good / steps, asks: asks / steps, turned };
  };
  const taught = some(20, (seed) => visit(seed)), alone = some(20, (seed) => visit(seed, { follows: false })), able = some(20, (seed) => visit(seed, { skill: 1 })), of = (runs, k) => mean(runs, (run) => run[k]);
  assert.ok(of(taught, 'good') > 0.48 && of(taught, 'good') > of(alone, 'good') + 0.2, `${of(taught, 'good')} against ${of(alone, 'good')}`); assert.ok(of(taught, 'score') > 1.2 * of(alone, 'score')); assert.ok(of(taught, 'good') < 0.8, 'it does not play for him');
  assert.ok(of(able, 'asks') < 0.12, `who rides well hears it ${of(able, 'asks')} of the time`);
  const at = (over) => { const note = { called: '', asked: '', side: 0, leg: 2, why: '' }, state = { leg: 2, feels: 'good', overheated: false, soon: 0, outside: { load: 0.27 }, jacket: { lever: 0, body: 0, hot: 0.3 }, ...over, ...(over.jacket ? { jacket: { lever: 0, body: 0, hot: 0.3, ...over.jacket } } : {}) }; return [heat.help(state, note), note.why]; };
  assert.deepEqual(at({}), ['', '']); assert.deepEqual(at({ feels: 'hot', soon: 0.9, jacket: { body: 0.6 } }), ['cold', 'out']); assert.deepEqual(at({ feels: 'hot', soon: 0.9, overheated: true, jacket: { body: 0.6, lever: -1, hot: 1 } }), ['ease', 'side']);
  // what it says never sends anybody the wrong way for the climate that is at hand, and it says how far
  const late = { seen: true, name: 'volcano', hot: true, strength: 1, time: 1 }; assert.deepEqual(at({ outside: { load: -0.25 }, feels: 'cold', soon: -0.6, jacket: { body: -0.5 }, next: late }), ['', ''], 'no word to heat right before the volcano'); assert.deepEqual(at({ outside: { load: -0.25 }, feels: 'cold', soon: -0.6, jacket: { body: -0.5 }, next: { ...late, time: 6 } }), ['warm', 'out']);
  assert.deepEqual(at({ overheated: true, jacket: { lever: -0.95, hot: 0.95 } }), ['ease', 'side'], 'comfortable, but the hot side boils');
  const follow = (seed) => { const state = core.create({ seed }), hands = core.bot(0.6), note = { called: '', asked: '', side: 0, leg: 0, why: '' }; let was = '', since = 0, push = false, aim = 0, good = 0, wrong = 0; while (state.time < 32) { const input = hands(state), ask = heat.help(state, note); for (const e of state.events) if (e.type === 'switch') note.called = e.to; if (ask !== was) { was = ask; since = state.time; } if (ask) aim = note.goal; if (ask && state.time - since > 0.6) push = true; else if (!ask && state.time - since > 0.2) push = false; const { lever } = state.jacket, to = push ? aim : lever; input.lever = lever + Math.sign(to - lever) * Math.min(Math.abs(to - lever), 2.5 * STEP); if (['warm', 'cold'].includes(ask) && state.next.time < 1.2 && (ask === 'warm') === state.next.hot) wrong += STEP; core.step(state, input); if (state.feels === 'good') good += STEP; } return { good: good / 32, wrong }; };
  const led = some(20, follow); assert.ok(mean(led, (run) => run.good) > 0.72, `the first three climates of somebody who only does what the slot on the lever shows: ${mean(led, (run) => run.good)}`); assert.ok(mean(led, (run) => run.wrong) < 0.1, `${mean(led, (run) => run.wrong)}`);
  assert.deepEqual(at({ feels: 'cold', soon: -0.1, jacket: { body: -0.46, lever: -0.5 } }), ['', ''], 'too cold in the volcano, but on the way back by itself: nobody is told to heat there');
});

test('who obeys the words before the first two borders is comfortable over both, quick or slow, whether he was cool or warm when they came', () => {
  assert.ok(core.callAt('cold', -0.3) < core.callAt('cold', 0) && core.callAt('cold', 0) < core.callAt('cold', 0.3) && core.callAt('warm', 0.3) < core.callAt('warm', -0.3));
  const over = (seed, lag, keep) => { const state = core.create({ seed }), hands = core.bot(0.6), note = { called: '', asked: '', side: 0, leg: 0, why: '' }; let since = -1, aim = null, entered = -9, leg = 0, round = 0, bad = 0;
    while (state.leg < 2 || state.time - entered < 3) { const input = hands(state), ask = heat.help(state, note); for (const e of state.events) if (e.type === 'switch') note.called = e.to; if (state.leg !== leg) { leg = state.leg; entered = state.time; }
      if (!ask) since = -1; else { if (since < 0) since = state.time; if (state.time - since > lag) aim = note.goal; } const { lever } = state.jacket; if (keep !== undefined && !note.called && !ask && state.called < state.next.index && state.next.index <= 2 && (!state.leg || state.time - entered > 4)) aim = Math.max(-0.8, Math.min(0.95, heat.leverFor(state.outside.load, state.jacket.hot) + 1.6 * (keep - state.jacket.body))); const to = aim ?? lever; input.lever = lever + Math.sign(to - lever) * Math.min(Math.abs(to - lever), 2.5 * STEP); core.step(state, input);
      if (note.called || state.time - entered < 3) { round += 1; if (state.feels !== 'good') bad += 1; } } return bad / round; };
  for (const keep of [undefined, -0.25, 0, 0.25]) for (const lag of [0.4, 0.6, 0.9, 1.2]) { const bad = mean(some(8, (seed) => ({ bad: over(seed, lag, keep) })), (run) => run.bad); assert.ok(bad < 0.08, `kept at ${keep}, a hand that takes ${lag} s: ${bad.toFixed(2)} of the time too hot or too cold`); }
});
