// The rules of POINT CLOUD NINE: node --test tools/play-tests/scan-core.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as core from '../../play/20270119/scan-core.js';
import { PEOPLE, HABITS, play, table } from './scan-people.mjs';

const { HALL, THINGS, STEP, spotOf, middle, shown, wantedOf } = core;
const begin = (seed = 1) => { const state = core.create({ seed }); while (state.phase === 'sweep') core.step(state, {}); return state; };
const run = (state, seconds, input = {}) => { const events = []; for (let t = 0; t < seconds && !state.done; t += STEP) { core.step(state, typeof input === 'function' ? input(state) : input); events.push(...state.events); } return events; };
const see = (state) => run(state, 1.2, { aim: middle(wantedOf(state)), scan: true });
const find = (state) => { see(state); return run(state, 0.5, { mark: { x: middle(wantedOf(state))[0], y: middle(wantedOf(state))[1] } }).find((e) => e.type === 'find'); };

test('nine things, three places each, all inside the picture and each with an outline', () => {
  assert.equal(THINGS.length, 9); assert.equal(new Set(THINGS.map((t) => t.id)).size, 9);
  for (const t of THINGS) {
    assert.equal(t.spots.length, 3, t.id); assert.match(t.name, /^[A-Z0-9][A-Za-z0-9 -]{2,13}$/);
    for (const s of t.spots) {
      const [w, h] = s.cells; let n = 0; for (let i = 0; i < w * h; i += 1) n += (parseInt(s.bits.substr(2 * (i >> 3), 2), 16) >> (i & 7)) & 1; assert.equal(n, s.count, t.id); assert.ok(s.count >= 20, `${t.id}: only ${s.count} cells are seen`);
      assert.ok(s.box[0] >= HALL.yaw[0] && s.box[2] <= HALL.yaw[1] && s.box[1] >= HALL.pitch[0] && s.box[3] <= HALL.pitch[1]);
      const [x, y, pw, ph] = s.piece; assert.ok([x, y, pw, ph].every(Number.isInteger) && x >= 0 && y >= 0 && x + pw <= HALL.size[0] && y + ph <= HALL.size[1]);
      const l = HALL.yaw[0] + x / HALL.deep, top = HALL.pitch[1] - y / HALL.deep; assert.ok(l <= s.box[0] && l + pw / HALL.deep >= s.box[2] && top >= s.box[3] && top - ph / HALL.deep <= s.box[1], `${t.id}: its piece of the picture is too small`);
    }
  }
});

test('every round: nine different things, their pieces of the picture never overlap, the first one large and in the middle', () => {
  const orders = new Set();
  for (let seed = 1; seed <= 300; seed += 1) {
    const { things } = core.create({ seed }), p = things.map((t) => spotOf(t).piece); orders.add(things.map((t) => t.id + t.spot).join()); assert.equal(new Set(things.map((t) => t.id)).size, 9);
    p.forEach((a, i) => p.slice(i + 1).forEach((b) => assert.ok(a[0] + a[2] <= b[0] || b[0] + b[2] <= a[0] || a[1] + a[3] <= b[1] || b[1] + b[3] <= a[1], `seed ${seed}`)));
    assert.ok(Math.abs(middle(things[0])[0]) <= 22 && spotOf(things[0]).count >= 150, `seed ${seed}`); assert.ok(things.some((t) => t.spot === 2), `seed ${seed}`);
  }
  assert.ok(orders.size > 295);
});

test('the light of a shot: strongest in the middle, nothing outside its reach, and rings and lines leave no gap', () => {
  const spot = { x: 20, y: -15, r: 7, power: 1 }; assert.equal(core.lightOf(spot, 20, -15), 1); assert.ok(core.lightOf(spot, 24.5, -15) < 0.9 && core.lightOf(spot, 24.5, -15) > 0.1); let most = 0;
  for (const shot of [spot, { x: -30, y: 20, from: 4, to: 9, power: 0.5 }]) { const [l, low, r, high] = core.reachOf(shot); for (let x = -56; x <= 56; x += 0.7) for (let y = -46; y <= 38; y += 0.7) { const light = core.lightOf(shot, x, y); assert.ok(light >= 0 && light <= shot.power); most = Math.max(most, light); if (light) assert.ok(x >= l && x <= r && y >= low && y <= high, `${x} ${y}`); } } assert.ok(most > 0.9);
  const state = core.create({ seed: 3 }); while (state.phase === 'sweep') core.step(state, {}); state.things.forEach((t) => assert.ok(Math.abs(shown(t) - core.SWEEP.light) < 1e-9, 'the free look touches everything once'));
});

test('one easy sweep shows a thing, half a second on it shows all of it', () => {
  const a = begin(2), [x, y] = middle(wantedOf(a)); run(a, 0.3, { aim: [x - 12, y] }); let at = x - 12; run(a, 24 / 90, () => ({ aim: [at += 90 * STEP, y], scan: true })); run(a, 0.1); assert.ok(shown(wantedOf(a)) > 0.45, String(shown(wantedOf(a)))); see(a); assert.ok(shown(wantedOf(a)) > 0.95);
});

test('a find sends a ring of light round it, wider in a chain', () => {
  const state = begin(4); find(state); const events = run(state, 1).filter((e) => e.type === 'shot'); const first = Math.max(...events.map((e) => e.to)); assert.ok(first > 14 && first < 18, String(first)); assert.equal(state.rings.length, 0); find(state); assert.ok(Math.max(...run(state, 1).filter((e) => e.type === 'shot').map((e) => e.to)) > first + 3);
});

test('the same seed and hands give the same run, and a state can be stored and gone on with', () => {
  const one = play(core.player(PEOPLE.good)(5), 5), two = play(core.player(PEOPLE.good)(5), 5); assert.deepEqual(one.state, two.state);
  const state = begin(3); run(state, 4, { aim: [10, -12], scan: true }); const copy = JSON.parse(JSON.stringify(state)); run(state, 3, { aim: [-20, -20], scan: true }); run(copy, 3, { aim: [-20, -20], scan: true }); assert.deepEqual(JSON.parse(JSON.stringify(state)), JSON.parse(JSON.stringify(copy)));
});

test('the hand has a top speed, and keys go slower while the beam is on', () => {
  const state = begin(), from = state.aim[0]; core.step(state, { aim: [-50, 0] }); assert.ok(Math.abs(state.aim[0] - from) <= core.HAND.most * STEP + 1e-9);
  const keys = begin(); run(keys, 0.6, { turn: [1, 0] }); const fast = keys.speed; run(keys, 0.6, { turn: [1, 0], scan: true }); assert.ok(keys.speed < 0.8 * fast && fast > 40); run(keys, 5, { turn: [1, 1] }); assert.deepEqual(keys.aim, [HALL.yaw[1], HALL.pitch[1]]);
});

test('scanning empties the battery faster, a find charges it, and the first find is given more time', () => {
  const a = begin(), b = begin(); run(a, 4); run(b, 4, { scan: true }); assert.ok(1 - b.battery > 2.2 * (1 - a.battery)); const before = b.battery; assert.ok(find(b)); assert.ok(b.battery > before);
  const early = begin(); run(early, 2); const late = begin(); find(late); const at = late.battery; run(late, 2); assert.ok(at - late.battery > 1.8 * (1 - early.battery));
});

test('finds in quick succession chain, a slow one and a wrong mark set the chain back', () => {
  const state = begin(4); find(state); assert.equal(state.chain, 1); find(state); assert.equal(state.chain, 2); find(state); assert.equal(state.chain, 3);
  run(state, 0.4, { aim: [0, 36] }); run(state, 0.2, { aim: [0, 36], scan: true }); const cost = state.battery, events = run(state, 0.1, { mark: { x: 0, y: 36 } }), wrong = events.find((e) => e.type === 'wrong'); assert.ok(wrong && wrong.other === -1); assert.equal(state.chain, 1); assert.ok(cost - state.battery > core.WRONG);
  find(state); assert.equal(state.chain, 2); run(state, core.CHAIN.within); find(state); assert.equal(state.chain, 1);
});

test('marking another thing says which one it is; a thing that has not been scanned cannot be marked', () => {
  const state = begin(6), other = state.things.at(-1), at = middle(other); run(state, 0.8, { aim: at, scan: true }); const wrong = run(state, 0.1, { mark: { x: at[0], y: at[1], reach: 1 } }).find((e) => e.type === 'wrong'); assert.equal(wrong.id, other.id);
  run(state, 0.4, { aim: [-50, 30] }); assert.equal(run(state, 0.1, { mark: { x: -50, y: 30 } })[0].type, 'dark'); assert.equal(state.wrong, 1); // (where nothing was scanned a mark costs nothing)
  const blind = begin(6), p = middle(wantedOf(blind)), b = blind.battery, dark = run(blind, 0.1, { mark: { x: p[0], y: p[1] } }); assert.equal(dark[0].type, 'dark'); assert.equal(blind.found, 0); assert.ok(b - blind.battery < 0.01);
});

test('one press marks once', () => { const state = begin(); run(state, 0.6, { aim: [0, 36] }); run(state, 0.3, { aim: [0, 36], scan: true }); assert.equal(run(state, 1, { mark: { x: 0, y: 36 } }).filter((e) => e.type === 'wrong').length, 1); });

test('whoever is stuck gets a ring, then a smaller one, and the thing is inside', () => {
  const early = begin(9), ring = run(early, 0.6).find((e) => e.type === 'hint'); assert.ok(ring, 'the first thing of a round gets its ring at once');
  for (let seed = 1; seed < 20; seed += 1) {
    const state = begin(seed), rings = run(state, 16).filter((e) => e.type === 'hint'), [x, y] = middle(wantedOf(state)); assert.equal(rings.length, 2); assert.ok(rings[1].r < rings[0].r); for (const ring of rings) assert.ok(Math.hypot(ring.x - x, ring.y - y) < 0.5 * ring.r);
  }
});

test('all nine: won, with points for the battery that is left; an empty battery: lost, and it says what was missed', () => {
  const state = begin(2); while (!state.done) find(state); const won = core.result(state); assert.ok(won.ok && won.found === 9 && won.missed === null && won.score > core.POINTS.all); assert.equal(won.score, state.score); const frozen = JSON.stringify(state); core.step(state, { scan: true }); assert.equal(JSON.stringify({ ...state, events: JSON.parse(frozen).events }), frozen);
  const lost = begin(2); run(lost, 200, { scan: true, aim: [50, 36] }); const r = core.result(lost); assert.ok(!r.ok && r.finished && r.found === 0 && r.missed === lost.things[0].id && lost.battery === 0);
});

test('better players do better, a newcomer finds something, and a round takes about a minute or less', () => {
  const t = Object.fromEntries(Object.entries(PEOPLE).map(([k, v]) => [k, table(core.player(v), 80)])), list = Object.values(t); list.slice(1).forEach((b, i) => { assert.ok(b.score > list[i].score); assert.ok(b.won >= list[i].won); });
  assert.ok(t.newcomer.found >= 4 && t.newcomer.won < 0.25, JSON.stringify(t.newcomer)); assert.ok(t.newcomer.first < 7.9 && t['second round'].first < 6, 'with the countdown the first find comes within ten seconds'); assert.ok(t.good.won > 0.6 && t['very good'].won > 0.9); list.forEach((q) => assert.ok(q.seconds > 11 && q.seconds < 60));
});

test('who does not look gets nowhere, and neither does who knows the places by heart and does not scan', () => { for (const [name, make] of Object.entries(HABITS)) { const t = table(make, 40); assert.ok(t.found <= 2 && t.most <= 5, `${name}: ${t.most}`); assert.equal(t.won, 0); } });

test('the bot plays well, badly if asked to, and nothing is ever not a number', () => {
  const score = (skill) => { let sum = 0, finds = 0; for (let seed = 1; seed <= 30; seed += 1) { const r = play(core.bot(skill), seed, (s) => { if (![...s.aim, s.battery, s.speed, s.score, ...s.things.map((t) => t.seen)].every(Number.isFinite)) throw new Error('not a number'); }); assert.ok(Number.isInteger(r.score)); sum += r.score / 30; finds += r.found / 30; } if (skill === 1) assert.ok(finds > 8.4, String(finds)); return sum; };
  const best = score(1), half = score(0.5), none = score(0); assert.ok(best > half && half > none, `${best} ${half} ${none}`);
});
