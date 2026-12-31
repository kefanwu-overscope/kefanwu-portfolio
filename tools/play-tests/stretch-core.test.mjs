// The rules of STRETCH GOAL, without a browser: the crank, the samples, their signs, banking and breaking, and that somebody who reads the signs does best.
//   node --test tools/play-tests/stretch-core.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../../play/20270204/stretch-core.js';
import { PEOPLE, cross, habit, hand, mean, median, play, scoreOf, seeds } from './stretch-people.mjs';

const { STEP, PACE, MATERIALS } = S, near = (a, b, by) => assert.ok(Math.abs(a - b) <= by, `${a} is not ${b} (within ${by})`), index = (key) => MATERIALS.findIndex((one) => one.key === key);
const circle = (pace, from = 0) => { let angle = from; return () => { angle += 2 * Math.PI * PACE * pace * STEP; return angle; }; };
// One sample, pulled at a pace (or by an input function) until `until` is true or it is over.
function one(key, pace, { seed = 1, until = () => false, watch } = {}) {
  const state = S.create({ seed, options: { rounds: [index(key)] } }), turn = typeof pace === 'number' ? circle(pace) : null, all = [];
  for (let i = 0; i < 40 / STEP && !state.done; i++) { S.step(state, turn ? { grip: turn() } : pace(state)); all.push(...state.events); watch?.(state); if (until(state)) break; } return { state, events: all, sample: state.sample };
}
const strain = (state) => { const s = state.sample, m = MATERIALS.find((x) => x.key === s.material); return s.stretch / s.hidden.limit / S.strength(m, s.haste); };
const torn = (state) => state.phase === 'tear' || state.phase === 'broken';

// ---- the crank ----
test('crank: either way round pulls, at the pace of the finger; to and fro hardly does', () => {
  const after = (input) => { const state = S.create(); for (let i = 0; i < 4 / STEP; i++) S.step(state, input(i * STEP)); return state; };
  const right = after((t) => ({ grip: 2 * Math.PI * PACE * t })), left = after((t) => ({ grip: -2 * Math.PI * PACE * t })); near(right.crank.pace, 1, 0.02); near(left.sample.stretch, right.sample.stretch, 1e-6); near(right.sample.stretch, 4 * PACE / MATERIALS[0].turns, 0.03);
  const rub = after((t) => ({ grip: 0.5 * Math.sin(2 * Math.PI * 4 * t) })); assert.ok(rub.sample.stretch < 0.3 * right.sample.stretch, `${rub.sample.stretch}`);
  const across = after((t) => ({ grip: Math.floor(t * 20) % 2 ? Math.PI : 0 })); assert.equal(across.sample.stretch, 0, 'straight over the middle is no turn');
});
test('crank: a finger that is read 30 times a second pulls like one that is read at every step', () => {
  const run = (every) => { const state = S.create(); let grip = 0; for (let i = 0; i < 4 / STEP; i++) { if (i % every === 0) grip = Math.atan2(Math.sin(2 * Math.PI * PACE * i * STEP), Math.cos(2 * Math.PI * PACE * i * STEP)); S.step(state, { grip }); } return state.sample; };
  const fine = run(1), rough = run(4); near(rough.stretch, fine.stretch, 0.01); near(rough.times, fine.times, 0.12);
});
test('crank: the button starts gently and speeds up; let go, it stops at once; two hands are no faster than the crank', () => {
  const state = S.create(); const go = (seconds, input) => { for (let i = 0; i < seconds / STEP; i++) S.step(state, input); return state.crank.pace; };
  near(go(0.5, { hold: true }), 0.75, 0.08); near(go(2.6, { hold: true }), S.HOLD.to, 0.03); assert.ok(go(0.35, {}) < 0.03);
  const both = S.create(), turn = circle(4); for (let i = 0; i < 2 / STEP; i++) S.step(both, { grip: turn(), hold: true }); assert.ok(both.crank.pace <= S.PACE_MOST + 1e-9);
});

// ---- what pace does ----
test('the multiplier: up with pace and evenness, kept for a while when one eases off, gone in a rest', () => {
  const times = (pace) => one('film', pace, { until: (s) => s.sample.pot > 0 && s.since > 3.5 }).sample.times; assert.ok(times(0.6) < times(1) && times(1) < times(1.6) && times(1.7) > 2.3 && times(1.7) <= S.TIMES_MOST);
  const shaky = hand(3, { wobble: 0.7, drift: 0.4 }), uneven = one('film', () => ({ grip: shaky(1.3) }), { until: (s) => s.since > 3.5 && s.phase === 'pull' }).sample; assert.ok(uneven.times < times(1.3) - 0.15, `${uneven.times} ${times(1.3)}`);
  const then = (pace) => { const fast = circle(1.7), slow = circle(pace); return one('film', (s) => ({ grip: s.time < 3 ? fast() : pace ? slow() : undefined }), { until: (s) => s.time > 4.2 }).sample.times; }; assert.ok(then(0.6) > 1.95 && then(0) < 1.8, `${then(0.6)} ${then(0)}`);
});
test('haste: every sample breaks earlier when it is pulled fast, the film most of all fabrics and films', () => {
  const lost = {}; for (const { key } of MATERIALS) { const at = (pace) => mean(seeds(12).map((seed) => one(key, pace, { seed, until: torn }).sample.stretch)); lost[key] = 1 - at(1.9) / at(0.8); assert.ok(lost[key] > 0.07, `${key} ${lost[key]}`); } assert.ok(lost.film > lost.md && lost.film > lost.td && lost.film > lost.bias, JSON.stringify(lost));
});
test('a rest: the haste goes out of it, it creeps a little, the load eases; 45 degrees creeps most', () => {
  const crept = {}; for (const { key } of MATERIALS.filter((m) => m.kind !== 'rod')) {
    const turn = circle(1.8); let from = null, before, load; const { state } = one(key, (s) => { if (from === null && s.phase === 'pull' && strain(s) > 0.9) { from = s.time; before = [strain(s), s.sample.stretch]; load = s.sample.load; } return from === null ? { grip: turn() } : {}; }, { seed: 4, until: (s) => torn(s) || from !== null && s.time > from + 1.5 });
    assert.ok(!torn(state), key); assert.ok(strain(state) < before[0] - 0.01, `${key}: ${before[0]} to ${strain(state)}`); assert.ok(state.sample.load < load); crept[key] = state.sample.stretch - before[1]; assert.ok(crept[key] > 0.005 && crept[key] < 0.12);
  } assert.ok(crept.bias > crept.film && crept.film > crept.md, JSON.stringify(crept));
});
test('at the very edge a rest does not save it: it creeps on and goes by itself', () => { let gone = 0; for (const seed of seeds(20)) { const turn = circle(0.6); let stopped = false; const { state } = one('bias', (s) => { stopped ||= s.phase === 'pull' && strain(s) > 0.985; return stopped ? {} : { grip: turn() }; }, { seed, until: (s) => torn(s) || s.phase === 'reveal' }); gone += +(stopped && torn(state)); } assert.ok(gone >= 12, `${gone} of 20`); });

// ---- the samples ----
test('no fabric breaks before 20 mm: the project\'s specimens all still carried their load there', () => {
  for (const m of MATERIALS.filter((one) => one.kind === 'fabric')) assert.ok(m.top * m.low * S.strength(m, 1) > 20, m.key); for (const key of ['md', 'td', 'bias']) for (const seed of seeds(40)) assert.ok(S.pose(one(key, 2, { seed, until: torn }).state).travel > 20);
});
test('where it breaks is spread evenly and differs from round to round and seed to seed', () => {
  for (const m of MATERIALS) { const list = seeds(400).map((seed) => S.create({ seed, options: { rounds: [index(m.key)] } }).sample.hidden.limit); assert.ok(Math.min(...list) >= m.low && Math.max(...list) <= 1); near(mean(list), (1 + m.low) / 2, 0.02); near(list.filter((v) => v < (1 + m.low) / 2).length / 400, 0.5, 0.08); }
});
test('each curve is of its own kind: film gives way and runs level, 45 degrees is softest, along the weave it climbs, the rod falls in steps', () => {
  const load = (key, at) => { let seen = 0; one(key, 1, { seed: key === 'rod' ? 3 : 6, until: (s) => { seen = s.sample.load; return s.sample.stretch >= at || torn(s); } }); return seen; };
  const film = [0.05, 0.2, 0.4].map((at) => load('film', at)); assert.ok(film[0] > 0.45 && Math.max(...film) - Math.min(...film) < 0.14, `${film}`); assert.ok(load('bias', 0.4) < 0.75 * load('md', 0.4)); assert.ok(load('td', 0.4) < load('md', 0.4) && load('md', 0.5) > 1.25 * load('md', 0.3));
  let falls = 0, was = 0, most = 0; const rod = one('rod', 1, { seed: 3, until: torn, watch: (s) => { if (s.sample.load < was - 0.04) falls++; was = s.sample.load; most = Math.max(most, was); } }); assert.ok(falls >= 4 && most > 0.7 && most < 1.15 && rod.sample.load < 0.75 * most, `${falls} ${most} ${rod.sample.load}`);
});
test('signs: something is seen or heard in good time before every break, and none of them tells exactly when', () => {
  for (const m of MATERIALS) {
    const early = [], levels = { thin: [], sag: [], voice: [] };
    for (const seed of seeds(120)) { let first = null; const { state } = one(m.key, 1, { seed, until: (s) => { const t = S.tells(s); if (first === null && (t.thin > 0.12 || t.sag > 0.12 || t.voice > 0.2 || t.gone > 1)) first = s.time; return torn(s); } }); assert.ok(first !== null, `${m.key} ${seed}: no sign`); early.push(state.time - first); const t = S.tells(state); for (const key in levels) levels[key].push(t[key]); }
    early.sort((a, b) => a - b); assert.ok(early[0] > 0.45 && early[6] > 0.8, `${m.key}: ${early[0]} s at least, ${early[6]} s nearly always`);
    for (const key in levels) if (key !== 'thin' || m.thin[0] < 1) assert.ok(Math.max(...levels[key]) - Math.min(...levels[key]) > 0.3, `${m.key} ${key} gives it away`);
  }
});
test('threads: fabric loses single ones, faster towards the end, a few too early; film has none; a crack jolts the rod', () => {
  const share = []; for (const seed of seeds(60)) { const { sample, events } = one('md', 1, { seed, until: torn }); const gone = events.filter((e) => e.type === 'thread'); assert.ok(gone.length >= 3); share.push(...sample.hidden.goes); } assert.ok(share.filter((v) => v > 0.8).length > 1.3 * share.filter((v) => v > 0.55 && v <= 0.8).length * 0.8); assert.ok(share.some((v) => v < 0.5));
  assert.equal(one('film', 1, { until: torn }).events.filter((e) => e.type === 'thread').length, 0); assert.equal(one('film', 1, { until: torn }).events.filter((e) => e.type === 'neck').length, 1);
  let jolt = 0, was = 0; one('rod', 0.7, { until: torn, watch: (s) => { if (s.events.some((e) => e.type === 'crack')) jolt = Math.max(jolt, s.sample.haste - was); was = s.sample.haste; } }); assert.ok(jolt > 0.08);
});

// ---- banking and breaking ----
const until = (level, pace = 1) => { const turn = circle(pace); let pressed = false; return (s) => { const bank = !pressed && s.phase === 'pull' && strain(s) >= level; pressed ||= bank; return { grip: turn(), bank }; }; };
test('bank: at any time, once; the machine then pulls on and shows where it would have gone', () => {
  const { events, state } = one('md', until(0.6), { seed: 2 }), types = events.map((e) => e.type); assert.equal(types.filter((t) => t === 'bank').length, 1); assert.ok(types.indexOf('bank') < types.indexOf('snap')); assert.equal(events.find((e) => e.type === 'snap').banked, true);
  const [round] = state.results; assert.ok(round.points > 0 && round.spare > 0); near(round.used, 0.6, 0.01); near(state.sample.stretch, state.sample.hidden.end, 0.01); assert.equal(state.score, round.points); assert.ok(Number.isInteger(state.score)); near(round.spare, (state.sample.hidden.end - round.stretch) * MATERIALS[0].turns / PACE, 1e-6);
});
test('bank: a button still held from before does nothing, nor does one with nothing pulled yet', () => {
  const state = S.create(), turn = circle(1); for (let i = 0; i < 3 / STEP; i++) S.step(state, { grip: turn(), bank: true }); assert.equal(state.phase, 'pull'); assert.equal(state.results.length, 0);
  const still = S.create(); for (let i = 0; i < 2 / STEP; i++) S.step(still, { bank: i % 20 === 0 }); assert.equal(still.phase, 'ready');
});
test('bank: pressed with nothing pulled yet it says so, once for each press', () => {
  const state = S.create(); let early = 0; for (let i = 0; i < 60; i++) { S.step(state, { bank: i % 20 >= 10 }); early += state.events.filter((e) => e.type === 'early').length; } assert.equal(early, 3); assert.equal(state.phase, 'ready'); assert.equal(state.results.length, 0);
  const turn = circle(1); let said = 0; for (let i = 0; i < 1.5 / STEP; i++) { S.step(state, { grip: turn(), bank: i === Math.round(1.4 / STEP) }); said += state.events.filter((e) => e.type === 'early').length; } assert.equal(said, 0); assert.equal(state.results.length, 1);
});
test('the scale of light: climbs with the pull, comes down in a rest, is red in good time before a break, and never knows more than the signs', () => {
  for (const m of MATERIALS) { const ahead = [], last = []; for (const seed of seeds(60)) { let red = null; const { state } = one(m.key, 1, { seed, until: (s) => { const v = S.strained(s); assert.ok(v >= 0 && v <= 1); if (red === null && v >= S.RED) red = s.time; return torn(s); } }); ahead.push(red === null ? 0 : state.time - red); last.push(S.strained(state)); }
    ahead.sort((x, y) => x - y); assert.ok(ahead[30] > 0.35, `${m.key}: red ${ahead[30]} s before`); assert.ok(Math.min(...last) > 0.6, `${m.key}: ${Math.min(...last)}`); }
  const seen = (hidden) => { const s = one('md', 1, { until: (q) => strain(q) >= 0.7 }).state; if (hidden) Object.assign(s.sample.hidden, { limit: 9, at: 0.1 }); return S.strained(s); }; assert.equal(seen(true), seen(false));
  const { state } = one('md', 1, { until: (q) => strain(q) >= 0.8 }), before = S.strained(state); for (let i = 0; i < 0.8 / STEP; i++) S.step(state, {}); assert.ok(S.strained(state) < before, 'a rest'); assert.equal(S.strained(S.create()), 0);
});
test('somebody who only watches the scale, and is slow, banks nearly all; waiting for more red pays more and loses more', () => {
  const run = (want) => { const runs = seeds(80).map((seed) => play(() => { const seen = []; return (s) => { seen.push(s.phase === 'pull' ? S.strained(s) : 0); if (seen.length > 0.4 / STEP) seen.shift(); return { hold: true, bank: seen[0] >= want && s.phase === 'pull' }; }; }, { seed }).state); return { points: mean(runs.map((s) => s.score)), snaps: mean(runs.map((s) => s.results.filter((r) => r.snapped).length)), first: mean(runs.map((s) => +s.results[0].snapped)) }; };
  const safe = run(0.70), red = run(0.84), late = run(0.93); assert.ok(safe.snaps < 0.3 && red.snaps < 0.8 && red.first < 0.12, JSON.stringify({ safe, red })); assert.ok(red.points > 1.1 * safe.points, JSON.stringify({ safe, red })); assert.ok(late.snaps > red.snaps + 0.5, JSON.stringify({ red, late }));
});
test('daring: the nearer to the break, the higher the factor, and the first 0.16 s of the tear still count', () => {
  const factor = (level) => one('md', until(level), { seed: 2 }).state.results[0]; assert.deepEqual([0.5, 0.82, 0.92, 0.97].map((v) => factor(v).dare), [1, 1.3, 1.6, 2]);
  const late = (wait) => { const turn = circle(1); return one('md', (s) => ({ grip: turn(), bank: s.phase === 'tear' && s.since >= wait }), { seed: 2 }).state.results[0]; }; assert.equal(late(0.1).word, 'Last thread'); assert.equal(late(0.1).snapped, false); assert.equal(late(0.2).snapped, true); assert.equal(late(0.2).points, 0);
});
const whole = (levels, seed = 1, pace = 0.9) => { const turn = circle(pace); let round = -1, pressed = false; return play(() => (s) => { if (round !== s.round) { round = s.round; pressed = false; } const level = levels[round], bank = !pressed && (s.phase === 'pull') && (level === 'gold' ? s.sample.past : strain(s) >= level); pressed ||= bank; return { grip: turn(), bank }; }, { seed }); };
test('streak: daring banks in a row are worth more, a safe one adds nothing, a snap ends it and loses only its own round', () => {
  assert.deepEqual(whole([0.9, 0.9, 0.9, 0.9, 0.5]).rounds.map((r) => r.series), [1, 1.25, 1.5, 1.75, 2]); assert.deepEqual(whole([0.9, 0.5, 0.9, 0.9, 0.5]).rounds.map((r) => r.series), [1, 1.25, 1.25, 1.5, 1.75]);
  const run = whole([0.9, 0.9, 2, 0.9, 0.5]); assert.deepEqual(run.rounds.map((r) => r.series), [1, 1.25, 1, 1, 1.25]); assert.equal(run.snapped, 1); assert.equal(run.rounds[2].points, 0); assert.equal(run.score, run.rounds.reduce((sum, r) => sum + r.points, 0));
});
test('the gold line: only the last sample has it; banked beyond it the whole score doubles, before it or snapped it does not', () => {
  const seed = seeds(50).find((n) => whole([0.8, 0.8, 0.8, 0.8, 'gold'], n).doubled), gold = whole([0.8, 0.8, 0.8, 0.8, 'gold'], seed), sum = (run) => run.rounds.reduce((total, r) => total + r.points, 0); assert.equal(gold.score, 2 * sum(gold)); assert.equal(gold.rounds[4].doubled, true);
  const short = whole([0.8, 0.8, 0.8, 0.8, 0.6], seed); assert.equal(short.score, sum(short)); assert.equal(short.doubled, false); const lost = whole([0.8, 0.8, 0.8, 0.8, 2], seed); assert.equal(lost.score, sum(lost)); assert.equal(lost.snapped, 1);
  const seen = []; play(() => { const turn = circle(1); return () => ({ grip: turn() }); }, { seed, watch: (s) => { if (s.phase === 'ready') seen[s.round] = s.sample.gold; } }); assert.deepEqual(seen, [null, null, null, null, S.GOLD]);
});
test('the gold line is a matter of patience: slow reaches it far more often than fast', () => { const reach = (pace) => mean(seeds(80).map((seed) => +whole([0.8, 0.8, 0.8, 0.8, 'gold'], seed, pace).doubled)); const slow = reach(0.7), fast = reach(1.6); console.log(`gold line: ${Math.round(100 * slow)} % slow, ${Math.round(100 * fast)} % fast`); assert.ok(slow > 0.55 && fast < 0.35, `${slow} ${fast}`); });
test('the clock: a bell for the last three seconds, then it is banked as it is; untouched samples end the run too', () => {
  const { events, state } = one('film', 0.3); assert.equal(events.filter((e) => e.type === 'bell').length, 3); assert.equal(events.filter((e) => e.type === 'time').length, 1); assert.ok(state.results[0].points > 0 && state.results[0].bell);
  const idle = play(() => () => ({})); assert.equal(idle.ok, false); assert.equal(idle.score, 0); assert.ok(idle.seconds < 135); assert.equal(S.words(idle), 'Nothing banked. Press Bank before it goes.');
});

// ---- people ----
const table = Object.fromEntries(Object.entries(PEOPLE).map(([name, player]) => [name, seeds(100).map((seed) => play(player, { seed }))])), points = (name) => mean(table[name].map((run) => run.score)), part = (name, is) => mean(table[name].map((run) => +is(run)));
test('skill shows: reckless and hesitant behind, then the first, the third, a good and the best try', () => {
  const order = ['reckless', 'hesitant', 'first try, button', 'third try', 'good', 'expert'].map(points); console.log('people:', order.map(Math.round).join(' ')); for (let i = 1; i < order.length; i++) assert.ok(order[i] > 1.1 * order[i - 1], `${order}`); assert.ok(order.at(-1) > 2.5 * order[1]); near(points('good, button') / points('good'), 1, 0.12);
});
test('a beginner banks something, soon, and is through in 40 to 90 seconds', () => {
  for (const name of ['hesitant', 'first try, button']) { assert.ok(part(name, (run) => run.rounds[0].points > 0) > 0.85, name); assert.ok(part(name, (run) => run.ok) > 0.9, name); assert.ok(median(table[name].map((run) => run.firstAt)) < 10); const time = table[name].map((run) => run.seconds).sort((a, b) => a - b); assert.ok(time[5] > 35 && time[95] < 95, `${name} ${time[5]} to ${time[95]}`); }
  const calls = []; for (const seed of seeds(20)) { let first = null; play(PEOPLE.hesitant, { seed, watch: (s) => { if (first === null && s.events.some((e) => e.type === 'hotter' || e.type === 'steady')) first = s.time; } }); calls.push(first ?? 99); } assert.ok(median(calls) < 6, `first good word after ${median(calls)} s`);
});
test('near misses happen often, and nobody is safe', () => {
  for (const name of ['third try', 'good', 'expert']) { assert.ok(part(name, (run) => run.rounds.some((r) => r.points && r.used >= 0.9)) > 0.9, name); const snaps = mean(table[name].map((run) => run.snapped)); assert.ok(snaps > 0.25 && snaps < 1.5, `${name} ${snaps}`); } assert.ok(median(table.good.flatMap((run) => run.rounds.filter((r) => r.points).map((r) => r.spare))) < 0.8);
});
test('no habit wins: every fixed pace and length, by brute force, stays far behind somebody who looks', () => {
  const list = seeds(30); let best = { score: 0 }; for (const g of cross({ pace: [0.6, 0.8, 1, 1.3, 1.7], at: [0.4, 0.5, 0.58, 0.65, 0.72, 0.85], golden: [true] })) { const score = scoreOf(habit(g), list); if (score > best.score) best = { ...g, score }; }
  const good = scoreOf(PEOPLE.good, list), learner = scoreOf(PEOPLE['third try'], list); console.log(`best habit: pace ${best.pace}, length ${best.at}: ${Math.round(best.score)}; third try ${Math.round(learner)}, good ${Math.round(good)}`); assert.ok(good > 1.6 * best.score && learner > 1.3 * best.score, `${best.score} ${learner} ${good}`);
  for (const at of [0.3, 0.9]) assert.ok(scoreOf(habit({ pace: 1, at }), list) < 0.35 * good, `always at ${at}`); assert.ok(scoreOf(habit({ pace: 1, at: 0.65, thread: 1 }), list) < 0.6 * good);
});
test('by the signs: fast first and easing off beats any one pace', () => { const list = seeds(60), one = Math.max(...[0.7, 0.9, 1.2, 1.5].flatMap((pace) => [0.88, 0.93].map((guess) => scoreOf(habit({ pace, guess, at: 9, golden: true }), list)))), two = scoreOf(habit({ pace: 1.5, slow: 0.7, guess: 0.92, at: 9, golden: true }), list); assert.ok(two > 1.05 * one, `${two} ${one}`); });
test('the autopilot: better with more skill, solves it, and never looks at what is hidden', () => {
  const by = [0, 0.4, 0.75].map((skill) => mean(seeds(100).map((seed) => play(() => S.bot(skill), { seed }).score))); assert.ok(by[1] > 1.1 * by[0] && by[2] > 1.1 * by[1], `${by}`); assert.ok(seeds(40).filter((seed) => play(() => S.bot(1), { seed }).ok).length >= 37);
  const state = S.create({ seed: 5 }), act = S.bot(1), blind = () => new Proxy(state.sample, { get: (target, key) => { assert.notEqual(key, 'hidden'); return target[key]; } }); for (let i = 0; i < 3000; i++) S.step(state, act({ ...state, sample: blind() }));
});

// ---- shapes ----
test('strip and film: from jaw to jaw exactly, never wider than cut, thinnest where it will go', () => {
  for (const key of ['md', 'film', 'bias', 'td']) one(key, 1, { seed: 3, until: torn, watch: (s) => { if (s.tick % 40) return; const rows = S.outline(s), n = rows.length / 2, { length, at } = S.pose(s); assert.equal(n, 161); near(rows[0], 0, 1e-6); near(rows[2 * (n - 1)], length, 0.01); let slim = 0; for (let i = 0; i < n; i++) { assert.ok(rows[2 * i + 1] > 0.15 && rows[2 * i + 1] <= 1 + 1e-6); if (i) assert.ok(rows[2 * i] > rows[2 * i - 2]); if (rows[2 * i + 1] < rows[2 * slim + 1]) slim = i; } if (s.sample.thin > 0.3 && key !== 'md' && key !== 'td') near(slim / (n - 1), at, 0.05); } });
  const drawn = (travel) => S.neckAt(1 + travel / 100); assert.equal(drawn(5).share, 0); assert.ok(drawn(60).share > drawn(35).share); for (let t = 0; t <= 260; t += 5) { const { outside, neck, share } = drawn(t); near(outside * (1 - share) + neck * share, 1 + t / 100, 1e-9); }
});
test('the pose: finite in every phase; the ends fly apart, the next sample comes in, the rod folds and parts', () => {
  const phases = new Set(); play(() => S.bot(0.8), { seed: 4, watch: (s) => { phases.add(s.phase); if (s.tick % 7) return; const p = S.pose(s); for (const [key, v] of Object.entries(p)) if (typeof v === 'number') assert.ok(Number.isFinite(v), `${s.phase} ${key}`); assert.ok(p.fold >= -1e-9 && p.crack <= 1); if (s.phase === 'broken' && p.kind !== 'rod') assert.ok(p.upper > p.lower - 1e-9); if (s.phase === 'swap') { assert.ok(p.next); if (s.since > S.SWAP - 0.02) { near(p.lift, 0, 1e-9); near(p.coming, 1, 0.01); near(p.there, 0, 1e-9); } } } }); for (const phase of ['ready', 'pull', 'reveal', 'broken', 'swap']) assert.ok(phases.has(phase), phase);
  const rod = one('rod', 0.7, { seed: 3 }).state, p = S.pose(rod); assert.equal(p.crack, 1); assert.ok(p.fold > 0.05 && p.lift < 0);
});

// ---- the contract ----
test('the same seed and player give the same run; the state may be stored and taken up; a player may be used again', () => {
  const run = (act, seed = 7) => JSON.stringify(play(() => act, { seed }).state), act = S.bot(0.6), a = run(act); assert.equal(run(act), a); assert.equal(run(S.bot(0.6)), a); assert.notEqual(run(act, 8), a);
  let state = S.create({ seed: 7 }); const other = S.bot(0.6); while (!state.done) { S.step(state, other(state)); if (state.tick % 500 === 0) state = JSON.parse(JSON.stringify(state)); } assert.equal(JSON.stringify(state), a);
});
test('any input at all: finite numbers, a whole score that never falls, an end', () => {
  const odd = [null, undefined, {}, { grip: NaN }, { grip: 1e9 }, { grip: -3, bank: true }, { hold: true }, { hold: 'yes', bank: 1 }, { grip: Infinity, hold: true }, { hold: true, bank: true }, { grip: 2 }];
  for (const seed of seeds(20)) { const state = S.create({ seed }); let was = 0; for (let i = 0; i < 30000 && !state.done; i++) { S.step(state, odd[((i >> 4) * 7 + (i >> 6) * seed) % odd.length]); assert.ok(state.score >= was && Number.isInteger(state.score)); was = state.score; } assert.ok(state.done); (function all(v) { if (typeof v === 'number') assert.ok(Number.isFinite(v)); else if (v && typeof v === 'object') Object.values(v).forEach(all); })(state); const end = S.result(state); assert.equal(end.score, state.score); assert.ok(S.words(end).length < 80); S.step(state, {}); assert.equal(state.score, was); }
});
test('words: short, plain, without a unit or a measured value', () => { for (const m of MATERIALS) { assert.ok(m.name.length <= 12 && m.hint.split(' ').length <= 9); assert.doesNotMatch(m.name + m.hint, /\bmm\b|MPa|\bN\b|%/); } for (const { word } of S.DARE) assert.ok(word.split(' ').length <= 3); });
test('pace: far more than 100 times real time', () => { let ticks = 0; const t = performance.now(); for (const seed of seeds(20)) ticks += play(() => S.bot(1), { seed }).state.tick; const rate = ticks / (performance.now() - t) * 1000; console.log(`stretch: ${Math.round(rate / 1000)} thousand steps a second, player included; real time needs 120`); assert.ok(rate > 12000); });
