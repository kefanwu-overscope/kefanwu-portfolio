import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as V from '../../play/20270204/vine-core.js';

const { STEP, BODIES, PLAYERS, SIZE, POINTS } = V, KINDS = Object.keys(BODIES), HAND = Math.ceil(0.8 / STEP) - 2; // steps in 0.8 s, two for rounding
const copy = (value) => JSON.parse(JSON.stringify(value)), mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
function run(seed, who, { body = 'three', watch = null, most = 100 } = {}) {
  const state = V.create({ seed, options: { body } }), hand = typeof who === 'function' ? who : V.player(who); let n = 0;
  while (!state.done && n * STEP < most) { V.step(state, hand(state)); n += 1; if (watch) watch(state); } return state;
}
const steps = (state, seconds, input) => { for (let i = 0; i < Math.round(seconds / STEP); i++) V.step(state, input); return state; };
const until = (state, input, stop, most = 20) => { for (let i = 0; i * STEP < most && !stop(state); i++) V.step(state, typeof input === 'function' ? input(state) : input); return state; };
const mash = (n) => (state) => { const roll = V.chance(n, Math.floor(state.tick / 40)); return { grow: roll < 0.6, reel: roll > 0.75 }; }; // a small child
const habit = { // hands that never look at the duct
  hold: () => ({ grow: true }), reel: () => ({ reel: true }), idle: () => ({}), both: () => ({ grow: true, reel: true }),
  holdThenReel: (state) => (state.phase === 'in' ? { grow: true } : { reel: true }),
  pulse: (state) => (state.phase === 'in' ? { grow: state.time % 1.8 < 1.2 } : { reel: state.time % 1.1 < 0.7, grow: state.time % 1.1 >= 0.7 }),
};
const breathe = () => { let rest = false; return (state) => { if (state.air > 0.8) rest = true; if (state.air < 0.65) rest = false; const off = state.time - state.beat.last < 0.6 || state.beat.at - state.time < 0.3; return state.phase === 'in' ? { grow: !rest } : { reel: !off, grow: off }; }; }; // watches the air and the beat, not the duct
const finite = (value, where = 'state') => { if (typeof value === 'number') assert.ok(Number.isFinite(value), `${where} is ${value}`); else if (value && typeof value === 'object') for (const key in value) finite(value[key], `${where}.${key}`); };

test('contract: a plain state, a whole score, a result only at the end', () => {
  assert.equal(STEP, 1 / 120); const state = V.create({ seed: 3, options: { body: 'plain' } });
  assert.deepEqual(copy(state), state); assert.equal(V.result(state), null); assert.equal(state.score, 0); assert.equal(state.body, 'plain'); assert.equal(V.create({ seed: 3, options: { body: 'rope' } }).body, 'three'); assert.equal(V.create().body, 'three');
  for (const who of [PLAYERS.good, PLAYERS.hesitant, mash(4)]) {
    const end = run(3, who, { watch: (s) => { if (s.tick % 200 === 0) finite(s); } }), done = V.result(end); assert.deepEqual(copy(end), end);
    assert.ok(Number.isInteger(done.score) && done.score >= 0 && done.score === end.score); assert.equal(done.ok, done.ended === 'out'); assert.ok(['out', 'time', 'roof'].includes(done.ended));
    const again = copy(done); steps(end, 1, { grow: true }); assert.deepEqual(V.result(end), again, 'nothing changes after the end'); assert.equal(end.events.length, 0);
  }
});

test('the same seed and the same inputs give the same run, also from a copy taken half way', () => {
  for (const body of KINDS) {
    const inputs = [], hand = V.player(PLAYERS.beginner), warm = run(12, hand, { body }), first = V.create({ seed: 11, options: { body } }); assert.ok(warm.done); while (!first.done) { const input = hand(first); inputs.push(input); V.step(first, input); }
    let second = V.create({ seed: 11, options: { body } }); inputs.forEach((input, i) => { if (i === 1500) second = copy(second); V.step(second, input); }); assert.deepEqual(second, first); assert.deepEqual(run(11, PLAYERS.beginner, { body }), first, 'hands that played before play the same');
  }
  assert.notDeepEqual(V.layout(1).pieces.map((one) => one.kind), V.layout(2).pieces.map((one) => one.kind)); assert.deepEqual(copy(V.layout(7)), copy((V.layout(8), V.layout(7))));
});

test('every run ends, whatever the hands do', () => {
  for (const [name, hand] of Object.entries(habit)) { const end = run(5, hand); assert.ok(end.done, name); assert.ok(end.time <= V.TIME + STEP); finite(end); }
  for (const junk of [null, undefined, {}, 7, 'grow', { grow: NaN }, { grow: 'yes', reel: 0 }]) { const end = run(6, () => junk); assert.ok(end.done); finite(end); }
  assert.equal(run(5, habit.idle).ended, 'time'); assert.equal(V.result(run(5, habit.idle)).score, 0); // doing nothing earns nothing
});

test('it moves as the project says: new body at the tip, the body behind lies still, the spool takes it back the same way', () => {
  const state = V.create({ seed: 1 }); steps(state, 0.7, { grow: true }); const tip = state.tip, turned = V.spool(state); assert.ok(tip > 1.2);
  const lying = V.bodyAt(state, 0.4), more = steps(copy(state), 0.4, { grow: true }), after = V.bodyAt(more, 0.4); assert.ok(more.tip > tip + 0.4); assert.ok(Math.abs(lying.y - after.y) < 0.02 && Math.abs(lying.wide - after.wide) < 0.02, 'only the air shows on it');
  steps(state, 0.25, {}); const rest = state.tip; steps(state, 1, {}); assert.ok(rest - tip < 0.2, 'letting go stops it within a hand'); assert.equal(state.tip, rest);
  const way = []; steps(state, 0.5, { grow: true }); until(state, (s) => { way.push([s.tip, V.spool(s)]); return { reel: true }; }, (s) => s.tip <= tip); assert.ok(way.every(([at], i) => !i || at <= way[i - 1][0] + 0.03)); assert.ok(Math.abs(V.spool(state) - turned) < 0.5, 'as far back on the spool');
  assert.ok(Math.abs(V.spool({ tip: 1 }) - 2 / V.SPOOL) < 1e-9, 'the tail runs twice as fast as the tip'); assert.equal(V.BODIES.three.reel > V.BODIES.three.grow, true);
});

test('what the tip has got past can still pinch the body; more air, or waiting, frees it', () => {
  const ready = () => { const state = V.create({ seed: 1 }), press = V.layout(1).gates[1]; state.tip = state.reach = press.b + 0.9; until(state, {}, (s) => s.gates[1].blocked && s.gates[1].toOpen > 0.6); return state; };
  const soft = ready(); soft.air = 0.35; V.step(soft, { grow: true }); assert.equal(soft.pinch, 1); assert.ok(soft.gates[1].pinched); const at = soft.tip; steps(soft, 0.2, { grow: true }); assert.ok(soft.tip - at < 0.05, 'pinched: no way on'); assert.equal(soft.stuck, 'pinch'); assert.ok(V.bodyAt(soft, V.layout(1).gates[1].a + 0.25).wide < 0.6 * SIZE.body);
  const reeled = ready(); reeled.air = 0.35; const from = reeled.tip; steps(reeled, 0.3, { reel: true }); assert.ok(from - reeled.tip < 0.05, 'nor back');
  const blown = ready(); blown.air = 0.4; let free = 0; until(blown, { grow: true }, (s) => { if (s.events.some((e) => e.type === 'free')) free = s.time; return free; }, 1); assert.ok(free && blown.gates[1].blocked, 'holding on blows it free while the jaws are still shut');
  const waited = ready(); waited.air = 0.35; until(waited, {}, (s) => !s.gates[1].blocked, 2); assert.equal(waited.pinch, -1); const firm = ready(); firm.air = 0.7; const there = firm.tip; steps(firm, 0.3, { grow: true }); assert.equal(firm.pinch, -1); assert.ok(firm.tip - there > 0.3, 'a firm body holds the jaws up');
  assert.ok(BODIES.bamboo.needs < BODIES.three.needs && BODIES.three.needs < BODIES.plain.needs);
});

test('over a gap it hangs: more with length, with less air, with a softer body and with the little robot on it', () => {
  const duct = V.layout(1), hole = duct.holes.find((one) => !one.weak), hang = (body, air, out, carrying) => { const s = V.create({ seed: 1, options: { body } }); s.tip = s.reach = hole.a + out; s.carrying = !!carrying; for (let i = 0; i < 120; i++) { s.air = air; V.step(s, {}); s.tip = hole.a + out; s.speed = 0; if (s.back !== null) break; } return s.droop; };
  assert.ok(hang('three', 0.8, 1.3) > hang('three', 0.8, 0.8)); assert.ok(hang('three', 0.55, 1.2) > hang('three', 0.85, 1.2)); assert.ok(hang('plain', 0.8, 1.2) > hang('three', 0.8, 1.2)); assert.ok(hang('three', 0.8, 1.2) > hang('bamboo', 0.8, 1.2)); assert.ok(hang('three', 0.8, 1.2, true) > hang('three', 0.8, 1.2));
  for (const body of KINDS) for (const width of [1.5, 1.8, 2.2]) assert.ok(V.needFor(width, body, true) > V.needFor(width, body) && V.needFor(width, body) < (body === 'plain' && width > 2 ? 0.95 : V.CREAK + 0.05));
  let seed = 1, wide; while (!(wide = V.layout(seed).holes.find((one) => !one.weak && one.b - one.a > 2.05))) seed += 1; // who stops over a wide gap with a soft body falls into it
  const limp = V.create({ seed, options: { body: 'plain' } }); limp.tip = limp.reach = wide.a - 0.3; let hung = 0, fell = 0; until(limp, (s) => ({ grow: s.tip < wide.b - 0.25 }), (s) => { if (s.droop > 0.02 && !hung) hung = s.time; if (s.events.some((e) => e.type === 'hit' && e.by === 'fold')) fell = s.time; return fell; }, 6); assert.ok(fell && fell - hung > 0.8, `${fell - hung}`); assert.equal(limp.lost, V.COST.fold); assert.ok(limp.back < wide.a);
  const quick = V.create({ seed, options: { body: 'plain' } }); quick.tip = quick.reach = wide.a - 0.3; quick.air = 0.6; until(quick, { grow: true }, (s) => s.tip > wide.b, 3); assert.equal(quick.hits, 0, 'in one go it gets over');
});

test('too much air bursts it: back to the last safe place, seconds lost, never the end', () => {
  let seed = 1; while (V.layout(seed).pieces[1].kind !== 'gap') seed += 1; const state = V.create({ seed }), first = V.layout(seed).pieces[0]; state.air = 0.775; state.tip = state.reach = first.to + 0.1; state.check = first.to; state.pieceIn = 1; let heard = 0, burst = null, told = 0;
  until(state, { grow: true }, (s) => { for (const e of s.events) { if (e.type === 'creak' && !heard) heard = s.time; if (e.type === 'burst') burst = e; } if (!told && V.cue(s) === 'Let go') told = s.time; return burst; }, 6);
  assert.ok(told && told - heard < 0.02, 'it is said at the first creak');
  assert.ok(burst && burst.seconds === V.COST.burst && burst.to === first.to); assert.ok(state.time - heard > 0.8); assert.equal(state.many, 1); steps(state, V.PATCH + 0.1, {}); assert.equal(state.done, false); assert.ok(Math.abs(state.tip - first.to) < 0.05); until(state, { grow: true }, (s) => s.tip > first.to + 0.3, 2.5); assert.ok(state.tip > first.to + 0.3, 'and on it goes');
  const pumped = V.create({ seed: 2 }); let n = 0; until(pumped, { grow: true }, (s) => { n += s.events.filter((e) => e.type === 'burst').length; return s.done; }, 100); assert.ok(n > 1 && pumped.ended === 'time', 'holding for ever leads nowhere');
});

test('the same thing once more costs less: nobody loses a whole round to one fan', () => {
  const seed = 3, g = V.layout(seed).gates.find((one) => one.kind === 'fan'), cost = [];
  for (let round = 0, state = V.create({ seed }); cost.length < 3 && round < 40; round++) { state.tip = state.reach = g.a - 0.1; state.air = 0.6; state.stun = 0; state.back = null; state.events = []; until(state, { grow: true }, (s) => { for (const e of s.events) if (e.type === 'hit') cost.push(e.seconds); return s.events.some((e) => e.type === 'hit') || s.tip > g.b + 0.3; }, 3); }
  assert.deepEqual(cost, [V.COST.fan, V.AGAIN, V.AGAIN]); assert.ok(V.AGAIN < V.COST.steam);
});

test('reeling lets the air out; too little folds the body and the spool waits', () => {
  const state = V.create({ seed: 1 }); state.tip = state.length; state.phase = 'touch'; until(state, { reel: true }, (s) => s.phase === 'out'); assert.equal(state.carrying, true); assert.equal(state.score, POINTS.grab);
  until(state, { reel: true }, (s) => s.kinked || s.events.some((e) => e.type === 'hit')); assert.ok(state.kinked && state.air < 0.21); const at = state.tip; steps(state, 0.4, { reel: true }); assert.ok(at - state.tip < 0.1); until(state, { grow: true }, (s) => !s.kinked, 2); assert.equal(state.kinked, false); assert.ok(state.tip <= at, 'folded in round the little robot the tip does not grow: the air only straightens the body');
});

// Every danger is on the screen 0.8 s before it bites: checked at every step of many runs with all kinds of hands.
test('every danger is announced at least 0.8 s before, in every run of every kind of hand', () => {
  const hands = [...Object.values(PLAYERS), mash(1), mash(2), habit.hold, habit.holdThenReel, habit.pulse, 'breathe'], seen = {}; let closings = 0;
  for (const body of KINDS) hands.forEach((who, h) => { for (let seed = 1 + 5 * h; seed <= 5 + 5 * h; seed++) {
    const duct = V.layout(seed), warned = duct.gates.map(() => 0), shut = V.create({ seed }).gates.map((live) => live.blocked), marks = []; let creak = 0, hung = 0, slack = 0, next = 0, kept = 0, crack = 0;
    run(seed, who === 'breathe' ? breathe() : who, { body, watch: (s) => {
      s.gates.forEach((live, i) => { const known = warned[i]; if (live.blocked && !shut[i] && duct.gates[i].kind !== 'shutter') { closings += 1; assert.ok(known >= Math.min(HAND, s.tick - 1), `${body} ${seed} ${duct.gates[i].kind} shut after ${(known * STEP).toFixed(2)} s`); } shut[i] = live.blocked; warned[i] = live.warn > 0 || live.blocked ? known + 1 : 0; });
      if (s.events.some((e) => e.type === 'shut' && e.gate === 0)) assert.ok(warned[0] >= HAND);
      for (const e of s.events) { seen[e.type + (e.by || '')] = (seen[e.type + (e.by || '')] || 0) + 1;
        if (e.type === 'burst') assert.ok(creak >= HAND, `${body} ${seed} burst ${(creak * STEP).toFixed(2)} s after the creak`);
        if (e.type === 'hit' && e.by === 'fold') assert.ok(hung >= HAND, `${body} ${seed} folded ${(hung * STEP).toFixed(2)} s after it began to hang`);
        if (e.type === 'kink') assert.ok(slack >= HAND, `${body} ${seed} kinked ${(slack * STEP).toFixed(2)} s after it went slack`);
        if (e.type === 'floor') assert.ok(crack >= HAND); if (e.type === 'beat' && s.beat.n > 0) { assert.equal(e.to, marks[0], 'the roof falls to the marked line'); assert.ok(kept >= HAND, `marked for ${(kept * STEP).toFixed(2)} s`); } }
      creak = s.creak > 0 ? creak + 1 : 0; hung = s.droop > 0.02 ? hung + 1 : 0; slack = s.slack > 0 ? slack + 1 : 0; crack = s.holes.some((one) => one.crack >= 0) ? crack + 1 : 0; kept = s.roof.next === next ? kept + 1 : 0; next = s.roof.next; marks[0] = next;
    } });
  } });
  assert.ok(closings > 3000); for (const one of ['hitpress', 'hitfan', 'hitsteam', 'burst', 'kink', 'floor', 'beat', 'lostroof', 'homeout', 'closepress', 'closefan', 'closesteam', 'closeroof', 'closeshutter']) assert.ok(seen[one] > 0, `${one} never happened`);
});

test('one mistake is one mistake: a knock lands on clear ground, and the gauge asks for what the body really needs', () => {
  for (const body of KINDS) { let hits = 0, again = 0, wrong = 0, moving = 0; for (const who of ['beginner', 'hesitant', 'reckless']) for (let seed = 1; seed <= 25; seed++) { const duct = V.layout(seed); let last = -9; run(seed, PLAYERS[who], { body, watch: (s) => {
    for (const e of s.events) if (e.type === 'hit') { hits += 1; if (s.time - last < V.JOLT + 1) again += 1; last = s.time; for (const g of duct.gates) assert.ok(e.to < g.a || e.to >= g.b + SIZE.nose || !g.index || (s.phase === 'out' && s.roof.s < g.b + SIZE.nose + 0.2), `${body} ${seed} ${e.by}: back to ${e.to.toFixed(2)} in the ${g.kind}`); for (const h of duct.holes) assert.ok(e.to <= h.a || e.to >= h.b, `${body} ${seed} ${e.by}: back over a hole`); assert.ok(s.phase !== 'out' || e.to <= s.roof.s); }
    if (s.act === 'grow' || (s.phase === 'out' && s.act === 'reel')) { moving += 1; const must = s.stuck === 'lip' || (s.stuck === 'pinch' && (s.phase === 'in' || s.pinch === 0)); if (must && s.air > s.want[0] + 0.01 && s.air < s.want[1]) wrong += 1; }
  } }); } assert.ok(hits > 60 && again < 0.2 * hits, `${body}: ${again} of ${hits} knocks right after another`); assert.ok(wrong < 0.004 * moving, `${body}: stuck with good air ${(wrong * STEP).toFixed(1)} s of ${(moving * STEP).toFixed(0)}`); }
});

test('the duct: easy first, one new thing at a time, room to stand between the things', () => {
  const kinds = new Set(); for (let seed = 1; seed <= 400; seed++) {
    const duct = V.layout(seed), things = [...duct.gates.slice(1), ...duct.holes].sort((a, b) => a.a - b.a); assert.ok(duct.length > 29 && duct.length < 42, `${seed}: ${duct.length}`); assert.equal(duct.pieces[0].kind, 'press'); assert.equal(duct.gates[0].kind, 'shutter');
    things.forEach((one, i) => { assert.ok(one.b > one.a); if (i) assert.ok(one.a - things[i - 1].b >= 0.59, `${seed}: ${one.a - things[i - 1].b}`); }); assert.ok(duct.length - things.at(-1).b >= 1.8); duct.gates.forEach((one, i) => { assert.equal(one.index, i); if (i) assert.ok(duct.pieces[one.piece].gates.includes(i)); });
    duct.pieces.forEach((one, i) => { assert.equal(one.index, i); if (i) assert.equal(one.from, duct.pieces[i - 1].to); kinds.add(one.kind); }); assert.equal(duct.pieces.filter((one) => one.kind === 'door').length, 1); assert.ok(duct.holes.length >= 2 && duct.holes.some((one) => one.weak)); assert.ok(Object.isFrozen(duct) && Object.isFrozen(duct.gates[1]));
  }
  assert.deepEqual([...kinds].sort(), ['door', 'fan', 'fans', 'floor', 'gap', 'press', 'row', 'steam']);
});

test('every seed can be done with every body by hands that need a quarter of a second', () => {
  const hands = []; for (const margin of [0.1, 0.02, 0.2, -0.04]) for (const letGo of [0.88, 0.8, 0.94]) for (const low of [0.26, 0.33]) hands.push({ late: 0.25, judge: 0, dream: 0, gap: 0, nerve: 0, puff: 1, beat: 1, start: 0.25, margin, letGo, low });
  for (const body of KINDS) for (let seed = 1; seed <= 60; seed++) assert.ok(hands.some((hand) => run(seed, hand, { body }).ended === 'out'), `${body} ${seed}`);
});

const table = {}; const people = (who, body, seeds = 40) => (table[`${who} ${body}`] ||= Array.from({ length: seeds }, (_, i) => { let first = 99; const end = run(i + 1, typeof who === 'number' ? V.bot(who) : PLAYERS[who], { body, watch: (s) => { if (first > 90 && s.events.some((e) => e.type === 'piece')) first = s.time; } }); return { ...V.result(end), first }; }));
const share = (list, test_) => list.filter(test_).length / list.length;
test('somebody who has never played gets something right within seconds, takes the little robot and has a full round', () => {
  for (const body of KINDS) for (const who of ['beginner', 'hesitant']) {
    const list = people(who, body); assert.ok(share(list, (one) => one.first < 7.5) >= 0.85, `${who} ${body}: first piece`); assert.ok(share(list, (one) => one.grabbed) >= (who === 'beginner' ? 0.9 : 0.55), `${who} ${body}: grabs`); const time = mean(list.map((one) => one.seconds)); assert.ok(time > 40 && time < 90, `${who} ${body}: ${time} s`);
    assert.ok(mean(list.map((one) => one.near)) > 1.5, 'near misses'); assert.ok(share(list, (one) => one.score > 0) === 1);
  }
});

test('skill shows, and a steady hand beats a wild one', () => {
  for (const body of KINDS) {
    const score = (who) => mean(people(who, body).map((one) => one.score)), out = (who) => share(people(who, body), (one) => one.ok);
    assert.ok(score('hesitant') < score('beginner') && score('beginner') < 0.75 * score('good') && score('reckless') < 0.75 * score('good'), `${body}: ${['hesitant', 'beginner', 'reckless', 'good'].map((who) => score(who).toFixed(0))}`); assert.ok(out('beginner') > 0.3 && out('beginner') < 0.8); assert.ok(out('good') > 0.85); assert.ok(score(0.5) > score(0) && score(1) > score(0.5));
  }
});

test('each body has its duct: none is always the best', () => {
  for (const who of ['beginner', 'good']) { const best = { plain: 0, three: 0, bamboo: 0 }; for (let i = 0; i < 40; i++) { const list = KINDS.map((body) => [people(who, body)[i].score, body]).sort((a, b) => b[0] - a[0]); best[list[0][1]] += 1; } assert.ok(Math.max(...Object.values(best)) < 28 && Math.min(...Object.values(best)) > 3, `${who}: ${JSON.stringify(best)}`); }
});

test('no habit wins: hands that do not look at the duct', () => {
  for (const body of KINDS) for (const [name, make] of [['hold, then reel', () => habit.holdThenReel], ['a fixed pulse', () => habit.pulse], ['watching only air and beat', breathe]]) {
    const list = Array.from({ length: 24 }, (_, i) => V.result(run(i + 1, make(), { body }))); assert.ok(share(list, (one) => one.ok) <= 0.5, `${body}, ${name}: ${share(list, (one) => one.ok)}`); assert.ok(mean(list.map((one) => one.score)) < 0.55 * mean(people('good', body).map((one) => one.score)), `${body}, ${name}`);
  }
});

test('near misses pay once for each thing and direction, more in a row, and nothing for going back and forth', () => {
  let many = 0; for (let seed = 1; seed <= 12; seed++) { const paid = new Map(); const end = run(seed, { ...PLAYERS.good, margin: -0.1 }, { watch: (s) => { for (const e of s.events) if (e.type === 'close') { const key = `${e.by} ${e.s} ${s.carrying}`; paid.set(key, (paid.get(key) || 0) + 1); assert.ok(e.points <= POINTS.dash * POINTS.most); } } }); many += end.near; for (const [key, n] of paid) if (!key.startsWith('roof')) assert.equal(n, 1, key); assert.ok([...paid].filter(([key]) => key.startsWith('roof')).reduce((sum, [, n]) => sum + n, 0) <= V.ROOF.dares); } assert.ok(many > 24);
  const state = V.create({ seed: 1 }), first = V.layout(1).pieces[0]; state.tip = state.reach = first.to + 0.3; state.pieceIn = 1; state.check = first.to; const before = state.score; for (let i = 0; i < 12; i++) { steps(state, 0.4, { reel: true }); steps(state, 0.5, { grow: state.air < 0.75 }); if (state.pieceIn > 1) break; } assert.ok(state.score - before <= POINTS.piece + 2 * POINTS.close * POINTS.most);
});

test('the cameras: the tip and the next thing are in the picture, on a wide screen and on a phone', () => {
  const place = (c, aspect, x, y, s) => { const d = [c.tx - c.x, c.ty - c.y, c.s - c.ts], n = Math.hypot(...d), D = d.map((v) => v / n), rn = Math.hypot(D[0], D[2]), R = [-D[2] / rn, 0, D[0] / rn], U = [R[1] * D[2] - R[2] * D[1], R[2] * D[0] - R[0] * D[2], R[0] * D[1] - R[1] * D[0]], p = [x - c.x, y - c.y, c.s - s], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], z = dot(p, D), t = Math.tan(c.fov * Math.PI / 360); return { x: dot(p, R) / z / t / aspect, y: dot(p, U) / z / t, z }; };
  for (const aspect of [1.9, 1.5, 1, 0.75, 0.6]) for (const body of ['three']) run(4, PLAYERS.beginner, { body, watch: (s) => {
    if (s.tick % 30 || s.done || (s.phase !== 'in' && s.turn < 1)) return; const c = V.camera(s, aspect), tip = place(c, aspect, 0, SIZE.body, s.tip), way = s.phase === 'in' ? 1 : -1; assert.ok(c.x > -0.75 && c.x < 0.75 && c.y < SIZE.high && c.y > SIZE.low + 0.1);
    assert.ok(tip.z > 0.4 && Math.abs(tip.x) < 0.05 && tip.y < -0.3 && tip.y > -0.6, `${aspect} tip ${tip.y.toFixed(2)}`); if (s.phase === 'out') for (let at = s.roof.s; at < c.s; at += 0.1) assert.ok(V.rubble(s, at) < SIZE.body + (c.y - SIZE.body) * (at - s.tip) / (c.s - s.tip), 'the rubble does not hide the tip');
    const duct = V.layout(s.seed), gate = way > 0 ? duct.gates.find((g) => g.index && g.a > s.tip + 0.2) : [...duct.gates].reverse().find((g) => g.b < s.tip - 0.2); if (!gate) return; const seenAt = place(c, aspect, 0, 0.5, way > 0 ? gate.a : gate.b); assert.ok(seenAt.y > -0.7 && seenAt.y < 0.95 && Math.abs(seenAt.x) < 0.2, `${aspect} ${gate.kind} at ${seenAt.y.toFixed(2)}`);
  } });
  const s = V.create({ seed: 1 }); assert.equal(V.inset(s), null); s.look = { kind: 'pinch', gate: 2, since: 0 }; const pose = V.inset(s); assert.ok(pose.s > V.layout(1).gates[2].b && Math.abs(pose.x) < 0.7); s.look = { kind: 'roof', gate: -1, since: 0 }; assert.equal(V.inset(s).kind, 'roof');
});

test('at the little robot nobody loses for holding on, and no word sends one into what is shut', () => {
  const state = V.create({ seed: 4 }); state.tip = state.reach = state.length - 0.2; state.air = 0.9; for (const g of state.gates) g.timer = 0; until(state, { grow: true }, (s) => s.phase === 'touch', 3); assert.equal(state.phase, 'touch'); const { bursts, lost } = state;
  steps(state, 3, { grow: true }); assert.equal(state.bursts, bursts); assert.equal(state.lost, lost); assert.ok(state.air < V.CREAK); assert.equal(V.cue(state), 'Now reel');
  for (let seed = 1; seed <= 40; seed++) run(seed, seed % 2 ? PLAYERS.beginner : PLAYERS.reckless, { watch: (s) => { if (V.cue(s) !== 'Keep holding') return; V.layout(s.seed).gates.forEach((g, i) => assert.ok(!(s.gates[i].blocked && g.a >= s.tip && g.a - s.tip < 1.5), `seed ${seed}: "Keep holding" ${(g.a - s.tip).toFixed(2)} before a shut ${g.kind}`)); } });
  for (const ended of ['roof', 'time', 'out']) { const end = V.create({ seed: 1 }); end.done = true; end.ended = ended; assert.equal(V.result(end).finished, true, 'a round that went wrong is a score all the same'); }
});

test('what the scene reads fits together: view(), bodyAt(), cue()', () => {
  const cues = new Set(); run(9, PLAYERS.beginner, { watch: (s) => { const list = V.view(s); if (s.tick % 60 === 0) { assert.equal(list.length, V.VIEW.gates + 2 * s.gates.length); const drawn = V.between(s, list); assert.deepEqual(V.view(drawn), list); assert.deepEqual(V.camera(drawn), V.camera(s)); assert.notEqual(drawn.gates[0], s.gates[0]); finite(list, 'view'); for (let at = 0; at <= s.tip; at += 0.37) { const b = V.bodyAt(s, at); finite(b, 'body'); assert.ok(b.wide > 0.02 && b.wide < 0.25 && b.tall > 0.02 && b.tall < 0.25); } } assert.equal(list[V.VIEW.tip], s.tip); cues.add(V.cue(s)); } });
  assert.ok(cues.has('Hold to grow') && cues.has('Now reel')); for (const cue of cues) assert.ok(cue.split(' ').length <= 4);
  run(9, PLAYERS.good, { watch: (s) => { for (let i = 0; i < s.gates.length; i++) { const live = s.gates[i]; assert.ok(live.shut >= 0 && live.shut <= 1 && live.warn >= 0 && live.warn <= 1); const open = V.openAt(s, i), g = V.layout(9).gates[i]; assert.ok(Number.isFinite(open)); if (g.kind === 'press' && live.blocked && !live.onBody && s.tip < g.a && live.toOpen < 0.5 && s.phase === 'in') assert.ok(open < 0.1, `jaws ${open}`); if (g.kind === 'press' && live.onBody) assert.ok(open >= V.bodyAt(s, (g.a + g.b) / 2).wide - 1e-9); } assert.ok(s.want[0] < s.want[1] && s.air >= 0 && s.air <= 1); } });
});

test('the project page still says what this play is built on, and the play claims nothing about the robot', () => {
  const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8'), data = read('project-data.js'), study = read('case-study-data.js'), core = read('play/20270204/vine-core.js');
  assert.ok(data.includes("A black fabric strip ties each body's inner end to the internal spool") || data.includes("A black fabric strip ties each body\\'s inner end to the internal spool")); assert.ok(data.includes('three body types (circular, 3-partition, stick-reinforced)')); assert.ok(study.includes('A vine robot grows by turning itself inside out under air pressure.'));
  assert.ok(!/\bpsi\b|kPa|\bbar\b/i.test(core)); assert.ok(!/[^\x00-\x7F]/.test(core), 'plain ASCII');
});
