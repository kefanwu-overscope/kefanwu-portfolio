// The rules of Pool Sniper's play. Run: node --test tools/play-tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as core from '../../play/20270119/pool-core.js';
import { advance, BALL, CUSHIONS, inPlay, playOut, still } from '../../play/20270119/pool-physics.js';
import { chances, facts, gather, judge, lay, preview, sight } from '../../play/20270119/pool-shots.js';

const { STEP, create, step, result, bot, LESSONS, RULES, RIG, TIMES } = core, HERE = new URL('../../play/20270119/', import.meta.url), deg = Math.PI / 180;
const DONE = 120 * 1200; // no game may take twenty minutes
const play = (options, skill, seed) => { const state = create({ seed, options }), hand = bot(skill); let n = 0; while (!result(state) && n < DONE) { step(state, hand(state)); n++; } assert.ok(result(state), `no end: ${JSON.stringify(options)} skill ${skill} seed ${seed}`); return state; };
const until = (state, phase, input = {}, most = 3000) => { let n = 0; while (state.phase !== phase && n++ < most) step(state, typeof input === 'function' ? input(state) : input); assert.equal(state.phase, phase); return state; };
const made = (k, shot) => { const o = playOut(lay(k), shot); return judge(k, o.balls, { ...gather(facts(), o.log), slipped: Math.hypot(...shot.tip) > 0.5 }); };
const at = (key) => LESSONS.findIndex((l) => l.key === key);

test('the contract: a fixed step, a plain state that can be saved, result null while it runs', () => {
  assert.equal(STEP, 1 / 120); for (const mode of ['practice', 'eight', 'nine']) { const s = create({ seed: 5, options: { mode } }); assert.deepEqual(JSON.parse(JSON.stringify(s)), s); assert.equal(result(s), null); assert.equal(step(s, {}), undefined); assert.ok(Math.abs(s.time - STEP) < 1e-12); }
  assert.doesNotThrow(() => create()); assert.equal(create().mode, 'practice'); assert.equal(create({ options: { mode: 'eight' } }).score, 0); assert.equal(create({ options: { mode: 'eight', rival: 'two' } }).score, null);
});
test('no picture, page, clock or chance in the rules; only plain English on the screen, short', () => {
  for (const f of ['pool-core.js', 'pool-physics.js', 'pool-shots.js', 'pool-bot.js', 'pool-rules.js']) { const raw = readFileSync(new URL(f, HERE), 'utf8'), code = raw.replace(/\/\/.*$/gm, ''); assert.doesNotMatch(code, /\bTHREE\b|document|window\.|Math\.random|Date\b|performance|setTimeout|requestAnimationFrame|navigator|console/, f); assert.doesNotMatch(raw, /[\u2e80-\u9fff\uff00-\uffef]/, f); }
  for (const l of LESSONS) for (const t of [l.line, l.hint]) assert.ok(t.split(' ').length <= 14, t);
});
test('the same seed gives the same game, another seed another; saving, loading and looking ahead change nothing', () => {
  const run = (seed, odd) => { let s = create({ seed, options: { mode: 'eight' } }); const hand = bot(0.6); for (let n = 0; n < 9000 && !result(s); n++) { step(s, hand(s)); if (odd && n % 97 === 0) { const before = JSON.stringify(s); core.sight(s); core.aimGain(s); core.openShots(s); assert.equal(JSON.stringify(s), before); s = JSON.parse(before); } } return JSON.stringify(s); };
  const a = run(3, false); assert.equal(run(3, true), a); assert.notEqual(run(4, false), a);
});
test('odd input does no harm', () => {
  const odd = [undefined, null, 7, 'x', {}, { aim: NaN, tip: [NaN, 'a'], power: Infinity, place: [NaN, 1] }, { aim: 1e9, tip: [50, -50], power: -4, place: [99, 99], shoot: 1 }, { tip: 3, place: {}, power: null, aim: '2' }];
  for (const mode of ['practice', 'eight', 'nine']) { const s = create({ seed: 2, options: { mode, lesson: 'q' } }); for (let n = 0; n < 6000; n++) { step(s, odd[n % odd.length]); assert.ok(Math.abs(s.aim) <= Math.PI + 1e-9 && s.power >= 0 && s.power <= 1 && Math.hypot(...s.tip) < 0.63); for (const b of s.balls) assert.ok(Number.isFinite(b.x + b.y + b.z)); } assert.deepEqual(JSON.parse(JSON.stringify(s)), s); }
});

test('somebody new: just pressing shoot makes the first shot, seen within two seconds', (t) => { const s = create({}); let n = 0; while (!s.note && n < 1200) step(s, { shoot: n++ === 0 }); assert.equal(s.note.code, 'made'); assert.ok(n * STEP < 2, `${n * STEP}`); t.diagnostic(`first ball down after ${(n * STEP).toFixed(1)} s`); });
test('the first shot forgives: at any middling or strong power, and with the aim a degree off to either side of straight', () => {
  const l = LESSONS[0], line = l.aim - 0.5 * deg; for (let p = 0.25; p <= 1; p += 0.05) assert.ok(made(0, { aim: l.aim, tip: [0, 0], power: p }).made, `power ${p}`);
  for (let a = -1.2; a <= 1.2; a += 0.1) assert.ok(made(0, { aim: line + a * deg, tip: [0, 0], power: l.power }).made, `aim ${a}`); assert.ok(!made(0, { aim: line + 3 * deg, tip: [0, 0], power: l.power }).made);
});
// The set shots, with the aim as it is laid out: how many of the 101 places of the power slider work for a tip.
const open = (key, tip) => { const k = at(key); let n = 0; for (let p = 0; p <= 100; p++) if (made(k, { aim: LESSONS[k].aim, tip, power: p / 100 }).made) n++; return n; };
test('each lesson is won by the stroke it teaches and not by a plain one', (t) => {
  const found = { stop: open('stop', [0, -0.15]), follow: open('follow', [0, 0.3]), draw: open('draw', [0, -0.35]), side: open('side', [0.4, 0]), both: open('both', [0.3, 0]) }; t.diagnostic(`percent of the power slider that works: ${JSON.stringify(found)}`);
  assert.ok(found.stop >= 15); assert.ok(found.follow >= 5); assert.ok(found.draw >= 5); assert.ok(found.side >= 50); assert.ok(found.both >= 20);
  assert.ok(open('stop', [0, 0.3]) <= 2 && open('stop', [0, 0]) <= 2 && open('draw', [0, 0]) === 0 && open('draw', [0, 0.3]) === 0 && open('side', [0, 0]) === 0 && open('side', [-0.4, 0]) === 0 && open('both', [0, 0]) === 0 && open('both', [-0.3, 0]) === 0); assert.ok(open('follow', [0, -0.3]) === 0 && open('follow', [0, 0]) <= 2);
});
test('Practice without lines: who does what the words say gets it; what is laid out is never enough by itself, but for the first shot', () => {
  const asks = { stop: [0, -0.2], follow: [0, 0.3], draw: [0, -0.4], side: [0.35, 0], both: [0.35, 0] }; for (const [key, tip] of Object.entries(asks)) { const l = LESSONS[at(key)], go = (tip, power = l.power) => made(at(key), { aim: l.aim, tip, power }).made; assert.ok(go(tip), `${key} as told`); assert.ok(go(tip.map((v) => v * 1.12)) && go(tip.map((v) => v * 0.9)), `${key}, a little off`); assert.ok(!go([...l.tip]), `${key} as laid out`); if (/power (is|are) right/.test(l.line)) assert.ok(l.power !== undefined); }
  for (const l of LESSONS) { assert.ok(l.line.length <= 64, l.line); assert.doesNotMatch(l.line, /dashed|green|dot/i); }
});
test('what is said after a miss points the right way', () => {
  const say = (key, tip, power) => made(at(key), { aim: LESSONS[at(key)].aim, tip, power }).code; assert.equal(say('stop', [0, 0.2], 0.4), 'long'); assert.equal(say('stop', [0, -0.45], 0.8), 'back'); assert.equal(say('follow', [0, 0.2], 0.29), 'short'); assert.equal(say('follow', [0, 0.4], 0.46), 'long');
  assert.equal(say('draw', [0, -0.2], 0.45), 'short'); assert.equal(say('draw', [0, -0.4], 0.9), 'long'); assert.equal(say('side', [0, 0], 0.45), 'wide'); assert.equal(say('draw', [0, 0.4], 0.6), 'scratch'); assert.equal(say('both', [0, 0], 0.5), 'missed');
  assert.equal(made(1, { aim: LESSONS[1].aim, tip: [0, -0.6], power: 0.6 }).code, 'slipped');
});

test('one shot, phase by phase: press while it is still on its way, pull, stroke, roll, and the rack comes for the cue', () => {
  const s = create({ options: { lesson: 1 } }); step(s, { shoot: true, tip: [0, -0.2], power: 0.55 }); assert.equal(s.phase, 'set'); until(s, 'aim', { shoot: true }); until(s, 'pull', { shoot: true }); const aim = s.aim;
  until(s, 'stroke', { aim: 2, power: 0 }); assert.equal(s.aim, aim); assert.ok(Math.abs(s.launcher.rack - (RIG.rest + (RIG.full - RIG.rest) * core.pullAt(0.55))) < 1e-9); assert.equal(s.launcher.held, 1); assert.ok(s.launcher.cue > RIG.front);
  until(s, 'roll'); const back = s.launcher.rack, seen = []; assert.ok(s.events.some((e) => e.type === 'strike')); assert.ok(s.balls[0].vx !== 0); step(s, {}); assert.equal(s.launcher.held, 0); assert.ok(Math.abs(s.launcher.cue - RIG.front) < 1e-9);
  while (s.phase === 'roll') { step(s, {}); if (s.since < TIMES.wait) assert.equal(s.launcher.rack, back); if (s.since > TIMES.forward + 0.01 && s.since < TIMES.forward + 0.03) assert.ok(s.launcher.rack < RIG.rest); seen.push(...s.events.map((e) => e.type)); } assert.ok(seen.includes('motor') && seen.includes('hook')); assert.equal(s.launcher.held, 1); assert.ok(Math.abs(s.launcher.rack - RIG.rest) < 1e-6); let away = 0; while (s.phase === 'next') { away = s.launcher.clear; step(s, {}); } assert.equal(away, 1);
  until(s, 'set'); assert.equal(s.shot, 1); assert.equal(s.launcher.pull, 0);
});
test('a finger left on the button shoots once', () => { const s = create({}); let hits = 0; for (let n = 0; n < 2400; n++) { step(s, { shoot: true }); hits += s.events.some((e) => e.type === 'strike') ? 1 : 0; } assert.equal(hits, 1); });
test('a set shot may be tried three times, keeps what was dialled, then goes on; the round ends after the last', () => {
  const s = create({ options: { lesson: 4 } }); let shots = 0; while (!result(s) && shots < 50) { until(s, 'aim', { tip: [-0.3, 0.1], power: 0.4 }); if (s.lesson === 4 && s.tries) assert.deepEqual(s.tip.map((v) => +v.toFixed(3)), [-0.3, 0.1]); step(s, { shoot: true, tip: [-0.3, 0.1], power: 0.4 }); shots++; let n = 0; while (s.phase !== 'set' && !result(s) && n++ < 6000) step(s, {}); }
  assert.equal(shots, 2 * RULES.tries); const r = result(s); assert.deepEqual(r.tries, [0, 0]); assert.equal(r.ok, false); assert.equal(r.of, 2); assert.equal(r.made, 0); const was = s.time; step(s, { shoot: true }); assert.deepEqual(result(s), r); assert.ok(s.time > was);
});
test('points: a set shot counts most at the first try; in a game a ball of one\'s own counts, more the longer the run, and a rack won early the most; better players get more', () => {
  const s = create({}); until(s, 'aim'); step(s, { shoot: true }); let got = 0; while (s.phase !== 'set') { step(s, {}); for (const e of s.events) if (e.type === 'score') { got += e.add; assert.equal(e.total, s.score); } } assert.equal(got, 100); assert.equal(s.score, 100);
  assert.equal(result(play({}, 1, 2)).score, 600); for (const mode of ['eight', 'nine']) { const mean = (skill) => { let sum = 0; for (let k = 1; k <= 20; k++) { const r = result(play({ mode }, skill, k)); if (r.winner === 0) assert.ok(Number.isInteger(r.score) && r.score >= RULES.score.win); else assert.equal(r.score, undefined, 'a rack lost has no points'); sum += r.score ?? 0; } return sum / 20; }, m = [0.1, 0.55, 1].map(mean); assert.ok(m[0] < m[1] && m[1] < m[2], `${mode}: ${m}`); }
});
test('the aiming line keeps to the rules of the dials: a fixed aim stays, the tip goes no further out than allowed', () => { const s = create({ options: { lesson: 4 } }); assert.deepEqual(core.sight(s, { aim: 2 }), core.sight(s)); assert.deepEqual(core.sight(s, { tip: [5, 0] }), core.sight(s, { tip: [core.CUE.widest, 0] })); assert.doesNotThrow(() => core.sight(s, null)); });
test('in the side lesson the aim stays put', () => { const s = create({ options: { lesson: 4 } }); until(s, 'aim', { aim: 1 }); assert.equal(s.aim, LESSONS[4].aim); });

test('8-Ball: fifteen balls racked by the book, the cue ball free behind the head string for the break', () => {
  for (let seed = 1; seed < 30; seed++) { const s = create({ seed, options: { mode: 'eight' } }), b = s.balls; assert.equal(b.length, 16); assert.deepEqual(b.map((x) => x.id).sort((x, y) => x - y), Array.from({ length: 16 }, (unused, i) => i)); assert.equal(b[5].id, 8); assert.notEqual(b[11].id < 8, b[15].id < 8); for (let i = 0; i < 16; i++) for (let k = i + 1; k < 16; k++) assert.ok(Math.hypot(b[i].x - b[k].x, b[i].y - b[k].y) >= 2 * core.BALL.radius); }
  const s = create({ options: { mode: 'eight' } }); step(s, { place: [0.9, 5] }); assert.ok(s.balls[0].x < core.TABLE.headString && s.balls[0].y < core.TABLE.halfWidth); assert.ok(s.inHand && s.kitchen);
});
test('9-Ball: a diamond with the 1 in front and the 9 in the middle, on the foot spot', () => {
  for (let seed = 1; seed < 30; seed++) { const { balls: b } = create({ seed, options: { mode: 'nine' } }); assert.deepEqual(b.map((x) => x.id), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]); assert.ok(Math.hypot(b[9].x - core.TABLE.footSpot, b[9].y) < 1e-3); for (const x of b.slice(2)) assert.ok(x.x > b[1].x + 0.02); for (let i = 0; i < 10; i++) for (let k = i + 1; k < 10; k++) assert.ok(Math.hypot(b[i].x - b[k].x, b[i].y - b[k].y) >= 2 * core.BALL.radius); }
});
test('the launcher is taken away once it has the cue again, or before that if a ball comes back at it', () => {
  const lifted = (tip, power) => { const s = create({ options: { lesson: 3 } }); until(s, 'aim', { tip, power }); step(s, { shoot: true }); until(s, 'roll'); let t = 0; while (s.launcher.clear < 1) { step(s, {}); t = s.since; if (s.launcher.clear < 0.6) { const l = s.launcher, b = s.balls[0], u = -((b.x - l.x) * Math.cos(l.angle) + (b.y - l.y) * Math.sin(l.angle)); assert.ok(u < 0.02, 'the cue ball rolls under the launcher'); } } return t; };
  assert.ok(lifted([0, 0], 0.4) > TIMES.ready); assert.ok(lifted([0, -0.45], 0.85) < TIMES.ready - 0.2);
});
test('time is always true: a step is a step of the balls, at the ball that ends the rack and at the end of a long roll as anywhere else', () => {
  assert.equal(core.PACE, undefined); const s = create({ options: { mode: 'nine' } }); until(s, 'aim'); s.breaking = false; s.balls.forEach((b) => { if (b.id && b.id !== 9) b.mode = 6; }); Object.assign(s.balls[0], { x: 0.7, y: 0.1 }); Object.assign(s.balls[9], { x: 0.95, y: 0.335 }); s.may = [9]; s.kitchen = s.inHand = false; const aim = Math.atan2(s.balls[9].y - 0.1, 0.25); until(s, 'aim'); step(s, { aim, power: 0.45, shoot: true }); until(s, 'roll', { aim, power: 0.45 }); alone(s, (x) => !result(x)); assert.equal(result(s).why, 'nine');
  const q = create({ options: { mode: 'eight', rival: 'two' } }); until(q, 'aim'); step(q, { shoot: true }); until(q, 'roll'); const seconds = alone(q, (x) => x.phase === 'roll'); assert.ok(seconds > 4, `the break rolls for ${seconds.toFixed(1)} s`);
});
// steps a game while it says so, with a copy of its balls that only the physics moves, by the same slices of time: both must lie alike all the way
function alone(s, on) { const own = structuredClone(s.balls); let n = 0; while (on(s) && n++ < 12000) { const time = s.time; step(s, {}); if (!on(s) && s.phase !== 'over') break; advance(own, STEP, []); assert.ok(Math.abs(s.time - time - STEP) < 1e-9); own.forEach((b, i) => assert.ok(Math.hypot(b.x - s.balls[i].x, b.y - s.balls[i].y) < 1e-12, `ball ${b.id} after ${n} steps`)); } return n * STEP; }
test('Skip: offered after two and a half seconds and only when the balls are slow; it ends exactly where they would have come to rest; nothing happens without being asked', () => {
  let offered = 0; for (let seed = 1; seed <= 12; seed++) { const s = create({ seed, options: { mode: seed % 2 ? 'nine' : 'eight', rival: 'two' } }); until(s, 'aim'); step(s, { shoot: true }); while (s.phase !== 'next' && !core.slow(s) && !result(s)) { const fast = Math.max(...s.balls.filter(inPlay).map((b) => Math.hypot(b.vx, b.vy))); step(s, { skip: s.since < core.SKIP.after - 2 * STEP }); /* (asked too early it does nothing) */ if (s.phase === 'roll') assert.ok(Math.max(...s.balls.filter(inPlay).map((b) => Math.hypot(b.vx, b.vy))) > 0.2 * fast); } if (!core.slow(s)) continue;
    offered++; assert.ok(s.since >= core.SKIP.after); assert.ok(Math.max(...s.balls.filter(inPlay).map((b) => Math.hypot(b.vx, b.vy))) <= core.SKIP.below); const cut = structuredClone(s); step(cut, { skip: true }); assert.ok(still(cut.balls)); while (s.phase === 'roll') step(s, {}); while (cut.phase === 'roll') step(cut, {}); s.balls.forEach((b, i) => { if (inPlay(b)) assert.ok(Math.hypot(b.x - cut.balls[i].x, b.y - cut.balls[i].y) < 1e-6, `seed ${seed}, ball ${b.id}`); assert.equal(inPlay(b), inPlay(cut.balls[i])); }); assert.deepEqual([cut.turn, cut.may, cut.next, result(cut)], [s.turn, s.may, s.next, result(s)], 'the rules say the same');
  } assert.ok(offered >= 8, `offered ${offered} times`);
});

test('the aiming line is true and says no more: straight, the way the cue ball leaves, to the first ball or cushion, whatever the power, and nothing of what comes after', () => {
  let balls = 0, rails = 0, beside = 0; for (let k = 0; k < 120; k++) {
    const s = create({ seed: k + 1, options: { mode: k % 2 ? 'nine' : 'eight' } }); until(s, 'aim'); step(s, { shoot: true }); while (s.phase !== 'aim' && !result(s)) step(s, {}); if (result(s)) continue; const both = k % 3 === 2, shot = { aim: -3 + k * 0.05, tip: both ? [0.3 * Math.sin(k), 0.3 * Math.cos(k)] : k % 3 ? [0.4 * Math.sin(k), 0] : [0, 0.4 * Math.sin(k)], power: 0.6 }, p = sight(s.balls, shot);
    assert.deepEqual(Object.keys(p).sort(), ['aim', 'ball', 'cover', 'from', 'to']); for (const power of [0, 0.3, 1]) assert.deepEqual(sight(s.balls, { ...shot, power }).to.map((v) => v.toFixed(9)), p.to.map((v) => v.toFixed(9)), 'the power does not show in it');
    const real = preview(s.balls, shot, { before: 9 }), [x, y] = real.cushion ?? real.ghost ?? real.path.at(-1), off = (x, y) => Math.abs((y - p.from[1]) * Math.cos(p.aim) - (x - p.from[0]) * Math.sin(p.aim)); assert.ok(off(x, y) < (both ? 0.03 : 0.0005), /* (side together with top or back bends the way, as at a real table: the line stays the way it leaves) */ `the cue ball runs along it (${off(x, y).toFixed(4)} m beside)`);
    if (p.ball !== null) { const b = s.balls.find((x) => x.id === p.ball), d = off(b.x, b.y), far = Math.hypot(b.x - p.to[0], b.y - p.to[1]); if (d < BALL.radius) assert.ok(Math.abs(far - BALL.radius) < 1e-9, 'it ends on the ball'); else { beside++; assert.ok(Math.abs(far - d) < 1e-9, 'or beside it, where only the edge is touched'); } } else assert.ok(Math.abs(Math.abs(p.to[0]) - core.TABLE.halfLength) < 1e-9 || Math.abs(Math.abs(p.to[1]) - core.TABLE.halfWidth) < 1e-9, 'or on the cushion');
    if (both) continue; if (real.cushion) { if (p.ball === null) rails++; } else if (real.object) { assert.equal(p.ball, real.object.ball); balls++; }
  } assert.ok(balls > 15 && rails > 25 && beside > 5, `${balls} ${rails} ${beside}`);
  const s = create({ options: { lesson: 1 } }), a = core.sight(s, { tip: [0.4, 0] }), b = core.sight(s, { tip: [0.6, 0.1] }); assert.ok(a.aim > s.aim + 0.01, 'side sends the cue ball off to the other side'); assert.ok(Math.abs(b.aim - a.aim) < 0.01, 'a tip too far out does not tell in the line that it will slip');
});
test('the overlap shown in the sight is the one the balls then have when they touch, on the side where it is seen; a ball in between is seen in between', () => {
  // by hand: a ball straight ahead is covered whole, one a quarter of its width further to the player's right peeps out there by a quarter
  const s = create({ options: { mode: 'nine' } }); until(s, 'aim'); s.balls.forEach((b) => { if (b.id > 2) b.mode = 6; }); Object.assign(s.balls[0], { x: -0.5, y: 0 }); const put = (x, y, aim = 0) => { Object.assign(s.balls[1], { x, y }); return sight(s.balls, { aim, tip: [0, 0], power: 0.5 }).cover; }, W = 2 * BALL.radius; Object.assign(s.balls[2], { x: -0.9, y: 0.4 });
  assert.deepEqual([put(0.5, 0).id, +put(0.5, 0).off.toFixed(9)], [1, 0]); assert.ok(Math.abs(put(0.5, -0.25 * W).off - 0.25) < 1e-9, 'looking along x, a smaller y is to the right'); assert.ok(Math.abs(put(0.5, 0.5 * W).off + 0.5) < 1e-9, 'and a larger one to the left'); assert.ok(Math.abs(put(-0.5 - 0.3 * W, 0.4, Math.PI / 2).off + 0.3) < 1e-9, 'looking along y, a smaller x is to the left');
  const near = put(0.5, 1.2 * W); assert.ok(Math.abs(near.off + 1.2) < 1e-9, 'missed by a little it is still seen, not covered'); assert.equal(sight(s.balls, { aim: 0, tip: [0, 0], power: 0.5 }).ball, null); assert.equal(put(0.5, 2 * W), null);
  Object.assign(s.balls[2], { x: 0.2, y: 1.02 * W }); const b = put(0.5, 0.6 * W); assert.deepEqual([b.id, b.before.map(([id]) => id)], [1, [2]]); assert.ok(Math.abs(b.before[0][1] + 1.02) < 1e-9, 'a ball in between, passed closely, stands before it');
  // and against the physics, straight out of the middle of the cue ball
  let touched = 0, r = 5; const roll = () => { r = (Math.imul(r, 1664525) + 1013904223) >>> 0; return r / 4294967296; }; for (let k = 0; k < 40; k++) { const t = create({ seed: k + 1, options: { mode: k % 2 ? 'nine' : 'eight' } }), balls = playOut(t.balls, { aim: t.aim, tip: [0, 0], power: 1 }).balls; if (!inPlay(balls[0])) continue;
    for (let j = 0; j < 24; j++) { const shot = { aim: 6.283 * roll(), tip: [0, 0], power: 0.6 }, l = sight(balls, shot), o = playOut(balls, shot, { slice: 1 / 500, watch: (b, log) => log.some((e) => e.type === 'ball' || e.type === 'cushion' || e.type === 'pot') }), e = o.log.find((x) => x.type === 'ball' || x.type === 'cushion' || x.type === 'pot'); if (e?.type !== 'ball' || l.ball === null) continue; const id = e.a === 0 ? e.b : e.a, b = balls.find((x) => x.id === id), side = ((e.x - b.x) * Math.sin(l.aim) - (e.y - b.y) * Math.cos(l.aim)) / BALL.radius; assert.equal(l.ball, id); assert.equal(l.cover.id, id); assert.ok(Math.abs(-side - l.cover.off) < 0.004, `${-side} ${l.cover.off}`); touched++; }
  } assert.ok(touched > 200, `${touched}`);
});
test('what the made-up players look ahead with is true: the first touch and the ball\'s way are what then happens', () => {
  let seen = 0; for (let k = 0; k < 40; k++) {
    const s = create({ seed: k + 1, options: { mode: 'eight' } }); until(s, 'aim'); step(s, { shoot: true }); until(s, 'aim'); if (result(s)) continue; const shot = { aim: -3 + k * 0.15, tip: [0.3 * Math.sin(k), 0.3 * Math.cos(k)], power: 0.3 + (k % 5) * 0.1 }, p = preview(s.balls, shot, { before: 20, after: 0.3, object: 0.3 }), o = playOut(s.balls, shot, { slice: 1 / 500, watch: (b, log) => log.some((e) => e.type === 'ball') }); const e = o.log.find((x) => x.type === 'ball'); if (!e) { assert.equal(p.object, null); continue; }
    seen++; assert.equal(p.object.ball, e.a === 0 ? e.b : e.a); const c = o.balls[0]; assert.ok(Math.hypot(c.x - p.ghost[0], c.y - p.ghost[1]) < 0.02); assert.ok(p.path.length >= 2 && p.after.length >= 1); for (const line of [p.path, p.after, p.object.path]) for (const [x, y] of line) assert.ok(Number.isFinite(x + y) && Math.abs(x) < 1.4 && Math.abs(y) < 0.8);
  } assert.ok(seen > 20);
  const l = LESSONS[at('draw')], q = preview(lay(at('draw')), { aim: l.aim, tip: [0, -0.35], power: 0.6 }, { before: 3, after: 0.75, object: 0.5 }), d = (v) => (v[0] - q.ghost[0]) * Math.cos(l.aim) + (v[1] - q.ghost[1]) * Math.sin(l.aim); assert.ok(d(q.after.at(-1)) < -0.2, 'draw is seen in the line');
});
test('the likeliest shots come first and can be made', () => { const s = create({ seed: 2, options: { mode: 'eight' } }); until(s, 'aim'); step(s, { shoot: true }); until(s, 'aim'); const list = chances(s.balls); for (let i = 1; i < list.length; i++) assert.ok(list[i].window <= list[i - 1].window); assert.ok(core.aimGain(s) >= 0.0002 && core.aimGain(s) <= 0.0025); });

test('players: poor, average and good, on the average of many games', (t) => {
  const mean = (options, skill, games, of) => { let sum = 0, time = 0; for (let k = 1; k <= games; k++) { const r = result(play(options, skill, 100 + k)); sum += of(r); time += r.seconds; } return [sum / games, time / games]; };
  const set = [0, 0.5, 1].map((s) => mean({ mode: 'practice' }, s, 25, (r) => r.made)); t.diagnostic(`set shots made of 6: ${set.map((v) => v[0].toFixed(1)).join(' / ')} in ${set.map((v) => v[1].toFixed(0)).join(' / ')} s`);
  assert.ok(set[0][0] < 3.6 && set[1][0] > 3.8 && set[1][0] < 5.8 && set[2][0] === 6); assert.ok(set[2][1] < 45);
  for (const mode of ['eight', 'nine']) { const won = [0.2, 0.5, 0.75, 1].map((s) => mean({ mode }, s, 30, (r) => r.winner === 0)); t.diagnostic(`${mode}: racks won against the computer ${won.map((v) => (100 * v[0]).toFixed(0)).join(' / ')} % in ${won.map((v) => v[1].toFixed(0)).join(' / ')} s`); assert.ok(won[0][0] > 0.05 && won[0][0] < 0.5 && won[1][0] > 0.2 && won[1][0] < 0.7 && won[2][0] > 0.5 && won[3][0] > 0.9); }
});
// How far the worst ball is inside another ball or inside a cushion, on a table that lies still.
const pressed = (balls) => { const R = BALL.radius, least = Math.sqrt(R * R - (core.CUSHION.height - R) ** 2), on = balls.filter(inPlay); let worst = 0; on.forEach((p, i) => { for (const q of on.slice(i + 1)) worst = Math.max(worst, 2 * R - Math.hypot(p.x - q.x, p.y - q.y)); for (const c of CUSHIONS) { const s = (p.x - c.ax) * c.nx + (p.y - c.ay) * c.ny, u = (p.x - c.ax) * c.tx + (p.y - c.ay) * c.ty; if (u > 0 && u < c.length && s > -2 * R) worst = Math.max(worst, least - s); } }); return worst; };
test('long, careless play: nothing breaks and nothing is lost', (t) => {
  let r = 77; const roll = () => { r = (Math.imul(r, 1664525) + 1013904223) >>> 0; return r / 4294967296; }; let shots = 0, deep = 0;
  for (let game = 0; game < 60; game++) { const s = create({ seed: game, options: { mode: game % 2 ? 'nine' : 'eight', rival: 'two' } }); let n = 0, input = {}; while (!result(s) && n++ < 24000) { if (n % 20 === 0) input = { aim: roll() * 7, tip: [roll() - 0.5, roll() - 0.5], power: roll(), shoot: roll() < 0.4, place: [roll() * 3 - 1.5, roll() * 2 - 1] }; const before = s.shot; step(s, input); if (s.shot !== before) { shots += s.shot - before; deep = Math.max(deep, pressed(s.balls)); } if (n % 50 === 0) for (const b of s.balls) { assert.ok(Number.isFinite(b.x + b.y + b.z + b.vx + b.vy + b.vz + b.wx + b.wy + b.wz)); if (inPlay(b)) assert.ok(Math.abs(b.x) < 1.35 && Math.abs(b.y) < 0.72); } } assert.equal(s.balls.length, game % 2 ? 10 : 16); if (result(s)) { const said = JSON.stringify(result(s)); for (let k = 0; k < 4800 && !still(s.balls); k++) step(s, {}); assert.ok(still(s.balls), 'the others come to rest behind the result'); assert.equal(JSON.stringify(result(s)), said); } } assert.ok(shots > 150); t.diagnostic(`${shots} shots; deepest anything ends up in anything: ${(deep * 1000).toFixed(3)} mm`); assert.ok(deep < 1e-4, `${deep}`);
});
test('the ball that ends a rack: the camera knows it at the stroke, it falls in true time, the result stands half a second later and nothing that still rolls changes it', (t) => {
  let ends = 0, rolling = 0, taps = 0; const falls = [], waits = [];
  for (const mode of ['nine', 'eight']) for (let seed = 1; seed <= 14; seed++) {
    const s = create({ seed, options: { mode } }), me = core.bot(0.95), you = core.rival(); let seen = null, n = 0; while (!result(s) && n++ < 400000) { step(s, s.turn ? you(s) : me(s)); if (s.events.some((e) => e.type === 'release')) { const before = JSON.stringify(s); seen = core.ahead(s); assert.equal(JSON.stringify(s), before, 'looking ahead changes nothing'); if (seen) { seen.at = s.time; seen.cue = [s.balls[0].x, s.balls[0].y]; } } }
    const r = result(s); if (!['eight', 'nine', 'early', 'foul'].includes(r.why)) { assert.equal(seen, null, `${mode} ${seed}: ${r.why}`); continue; } ends++; assert.equal(seen.winner, r.winner); assert.equal(seen.ball, mode === 'nine' ? 9 : 8); assert.ok(Math.abs(r.seconds - seen.at - seen.down - TIMES.hold) < 0.03, `${mode} ${seed}: ${r.seconds - seen.at - seen.down}`); if (r.why === 'eight' || r.why === 'nine') { falls.push(seen.down - seen.drop); const [, x, y] = seen.way[0], p = core.POCKETS[seen.pocket]; if (Math.hypot(x - p.x, y - p.y) < 0.25 && Math.hypot(x - seen.cue[0], y - seen.cue[1]) < 0.4) { taps++; } else waits.push(seen.drop); } // (a tap-in, the ball at the pocket and the cue ball beside it: the picture shows them all while one aims)
    if (!still(s.balls)) rolling++; const said = JSON.stringify(r); for (let k = 0; k < 4800 && !still(s.balls); k++) step(s, {}); assert.equal(JSON.stringify(result(s)), said); if (r.why === 'eight' || r.why === 'nine') assert.ok(inPlay(s.balls[0]), `${mode} ${seed}: the cue ball stays on the table after a rack is won`); assert.equal(core.ahead(s), null);
  }
  falls.sort((a, b) => a - b); waits.sort((a, b) => a - b); t.diagnostic(`it begins to fall ${waits[0].toFixed(2)} s after the press at the soonest, ${waits[waits.length >> 1].toFixed(2)} in the middle (${taps} tapped in from beside the pocket); ${ends} racks ended by a ball, in ${rolling} others still rolled behind the result; the fall takes ${falls[0].toFixed(2)} to ${falls.at(-1).toFixed(2)} s, ${falls[falls.length >> 1].toFixed(2)} in the middle`); assert.ok(ends > 20 && rolling > 5); assert.ok(falls.at(-1) < 0.6, 'as fast as a ball falls');
});
test('speed: steps, the break and the aiming line', (t) => {
  let n = 0, busy = 0, worst = 0, s; for (let seed = 1; seed <= 12; seed++) { s = create({ seed, options: { mode: 'eight' } }); until(s, 'aim'); step(s, { shoot: true }); until(s, 'roll'); while (s.phase === 'roll') { const a = performance.now(); step(s, {}); const d = performance.now() - a; n++; busy += d; if (seed > 2) worst = Math.max(worst, d); } } const rate = n / busy * 1000; let t0; s = create({ seed: 3, options: { mode: 'eight' } }); until(s, 'aim'); for (let k = 0; k < 50; k++) core.sight(s, { power: 1 }); t0 = performance.now(); for (let k = 0; k < 400; k++) core.sight(s, { aim: k * 0.02, tip: [0.2, 0.2], power: 0.3 + (k % 7) * 0.1 }); const one = (performance.now() - t0) / 400;
  t.diagnostic(`${Math.round(rate)} steps a second while a break rolls (120 are needed), the longest step ${worst.toFixed(1)} ms; the aiming line ${one.toFixed(3)} ms`); assert.ok(rate > 5000); assert.ok(one < 0.5);
});
test('a cue ball put somewhere else: the launcher is turned to a ball that may be hit, from every place', () => {
  const s = create({ options: { mode: 'nine', rival: 'two' } }); until(s, 'aim'); for (const [x, y] of [[-1.1, 0.4], [0.2, -0.5], [1.1, 0.5]]) { s.balls[0].x = x; s.balls[0].y = y; const one = s.balls.find((b) => b.id === 1); assert.ok(Math.abs(core.towards(s) - Math.atan2(one.y - y, one.x - x)) < 1e-9); }
});

test('looking ahead knows when the cue ball goes down a pocket, and when it only stops', () => {
  const [c] = lay(0), hole = core.POCKETS.find((p) => p.kind === 'corner' && p.x > 0 && p.y > 0), to = (p, power) => preview([{ ...c }], { aim: Math.atan2(p.y - c.y, p.x - c.x), tip: [0, 0], power }, { before: 3 });
  assert.equal(to(hole, 0.5).falls, true); assert.equal(to({ x: -c.x + 0.4, y: c.y }, 0.5).falls, false); const soft = to({ x: c.x - 1, y: c.y + 0.01 }, 0); assert.equal(soft.falls, false); assert.equal(soft.ghost, null);
});
test('six set shots played out are a whole round, also when few were made', () => {
  const s = create({ options: { mode: 'practice' } }); for (let n = 0; n < DONE && !result(s); n++) step(s, { aim: 0, tip: [0, 0], power: 0.1, shoot: s.phase === 'aim' }); const r = result(s); assert.ok(r, 'it ends'); assert.equal(r.finished, true); assert.equal(r.of, 6); assert.equal(r.ok, false);
});
