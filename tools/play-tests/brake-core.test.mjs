// The brake play's rules: play/20270204/brake-core.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as B from '../../play/20270204/brake-core.js';
import { CAR, G } from '../../play/20270204/race-core.js';
import { LARGER } from '../../play/20270204/race-course.js';
import { crowd } from './brake-people.mjs';

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');
const near = (a, b, most, text = '') => assert.ok(Math.abs(a - b) <= most, `${text} ${a} is not within ${most} of ${b}`);
function drive(player, { seed = 1, options } = {}, watch) {
  const state = B.create({ seed, options }); let most = 0, n = 0; while (!state.done) { B.step(state, player(state)); most = Math.max(most, state.heat); watch?.(state); assert.ok(++n < 40000); } return { ...B.result(state), most, state };
}
const pedal = (value) => () => ({ pedal: value });
const many = (count, skill, options) => Array.from({ length: count }, (_, i) => drive(B.bot(skill, options), { seed: i + 1 }));
const mean = (list, key) => list.reduce((sum, one) => sum + one[key], 0) / list.length;

test('contract: a plain state, one step, no result while running', () => {
  assert.equal(B.STEP, 1 / 120); const state = B.create({ seed: 4 }); assert.equal(B.result(state), null); assert.equal(B.step(state, { pedal: 0 }), undefined);
  assert.equal(JSON.stringify(JSON.parse(JSON.stringify(state))), JSON.stringify(state)); near(state.heat, B.AMBIENT, 1e-9); assert.equal(state.where, 'cold');
});
test('the published numbers are still what the site says', () => {
  const extra = read('case-study-supplements.js'), cases = read('case-study-data.js');
  assert.match(cases, /Keep the front rotor at 350–450°C|keeping the front rotor at 350–450°C/i); assert.deepEqual([...B.BAND], [350, 450]);
  assert.match(extra, /V3: mass 1\.39 → 1\.09 lb/); near(B.DISC.mass, 1.09 * 0.45359237, 0.001);
  assert.match(extra, /72\/28 front\/rear brake heat, rotor emissivity 0\.32/); assert.equal(B.DISC.share, 0.36); assert.equal(B.DISC.glow, 0.32);
  const [first] = read('assets/model-tour/brake-heat-20270107/trace.js').match(/ROTOR = \[0,(\d+)/).slice(1).map(Number); assert.equal(first / 10, B.AMBIENT); // the start of the tour's curve; used nowhere else
});

// ---- the disc against known answers ----
const only = (change) => ({ ...B.DISC, still: 0, moving: 0, glow: 0, haste: 1, ...change });
const cool = (heat, speed, disc, seconds, dt = B.STEP) => { for (let i = 0; i < Math.round(seconds / dt); i++) heat += B.warming(heat, 0, speed, disc) * dt; return heat; };
test('disc: one stop without cooling warms it by its share of the car\'s energy', () => {
  const disc = only(); let v = 25, heat = 100; const force = 9 * CAR.mass; while (v > 0) { const next = Math.max(0, v - 9 * B.STEP); heat += B.warming(heat, force * (v + next) / 2, v, disc) * (v - next) / 9; v = next; }
  near(heat - 100, 0.36 * 0.5 * CAR.mass * 25 ** 2 / (disc.mass * disc.store), 1e-6);
});
test('disc: with air alone it cools as one over e in m c / h A', () => {
  const disc = only({ still: 10, moving: 12 }), h = 10 + 12 * 15 ** 0.8, tau = disc.mass * disc.store / (h * disc.area); near(cool(500, 15, disc, tau), B.AMBIENT + (500 - B.AMBIENT) / Math.E, 0.2);
  assert.ok(B.warming(400, 0, 20) < B.warming(400, 0, 5), 'faster air cools more');
});
test('disc: radiation goes with the fourth power of kelvin, and with nothing else it is slow', () => {
  const disc = only({ glow: 0.32 }), rate = (deg) => B.warming(deg, 0, 0, disc); near(rate(B.AMBIENT), 0, 1e-12);
  near(rate(600), -0.32 * 5.670374e-8 * disc.area * (873.15 ** 4 - 296.15 ** 4) / (disc.mass * disc.store), 1e-9); near(cool(700, 0, disc, 20), cool(700, 0, disc, 20, B.STEP / 20), 0.02);
});
test('disc: held power ends at the temperature where heat in is heat out; the step is fine at any temperature', () => {
  let heat = B.AMBIENT; for (let i = 0; i < 900 / B.STEP; i++) heat += B.warming(heat, 9000, 18) * B.STEP; near(B.warming(heat, 9000, 18), 0, 1e-6); assert.ok(heat > 200 && heat < 900);
  near(cool(1200, 26, B.DISC, 5), cool(1200, 26, B.DISC, 5, B.STEP / 20), 0.5);
});
test('bite: full in the band, a little less when cold, less and less far above, never none', () => {
  for (const heat of [350, 400, 450]) near(B.bite(heat), 1, 1e-9); near(B.bite(B.AMBIENT), B.COLD_BITE, 0.01); assert.ok(B.bite(600) < 0.9 && B.bite(700) < B.bite(600)); near(B.bite(2000), B.FADE.least, 1e-9);
});

// ---- the course as the car meets it ----
test('corners: 8 to 14 ask for the pedal, with a board before each, and time to look before the first', () => {
  const { corners, length, usual, step } = B.road(), real = corners.filter((corner) => corner.pedal); assert.ok(real.length >= 8 && real.length <= 14, `${real.length}`);
  for (const corner of real) { assert.ok(corner.board <= corner.s && corner.s < length); assert.ok(corner.safe > 6 && corner.safe < B.TOP); }
  const big = real.filter((corner) => corner.s > 100 && usual[Math.round(corner.board / step)] - corner.safe > 6); assert.ok(big.length >= 4, `${big.length} hard ones`); assert.ok(real[0].board > 180, 'the warm-up is not disturbed');
});
// Follows the safe speeds times k, with a perfect foot.
const follow = (k) => { const { safe, step } = B.road(), n = safe.length, slow = safe.map((v) => v * k); for (let i = 2 * n - 1; i >= 0; i--) slow[i % n] = Math.min(slow[i % n], Math.sqrt(slow[(i + 1) % n] ** 2 + 18 * step)); return (s) => { const over = s.car.speed - slow[Math.round((s.s + s.car.speed * 0.06) / step) % n]; return { pedal: over > 0 ? Math.min(1, 0.35 + over * 1.2) : 0 }; }; };
test('safe speeds are fair: at them the car keeps its line, a fifth over still holds, a third over leaves the road', () => {
  let slip = 0; const calm = drive(follow(1), {}, (s) => { slip = Math.max(slip, s.car.gripUsed); assert.ok(Math.abs(s.across) < B.OUT - 0.75); }); assert.ok(calm.finished && slip < 0.9, `${slip}`);
  assert.ok(drive(follow(1.1)).finished && drive(follow(1.2)).finished); const fast = drive(follow(1.33)); assert.equal(fast.ended, 'off'); assert.equal(fast.ok, false);
});

// ---- how fast it is (typical of the class of car, brakeSim.md) ----
test('speed: the course is drawn half as large again and driven as much faster; the dial goes by its true size: 105 to 110 km/h on the longest straight, 30 to 45 round the hairpin, 75 to 90 on the whole lap', () => {
  assert.equal(LARGER, 1.5); near(B.dial(30), 72, 1e-9); const speeds = []; const run = drive(B.bot(1), {}, (s) => { if (!s.done) speeds.push([s.s / s.length, B.dial(s.car.speed), 3.6 * s.car.speed]); }), top = speeds.reduce((a, b) => (b[1] > a[1] ? b : a)); assert.ok(run.finished);
  assert.ok(top[1] > 105 && top[1] < 110, `${top}`); assert.ok(top[2] > 155 && top[2] < 166, `${top}`); assert.ok(top[0] > 0.36 && top[0] < 0.80, `at ${top[0]}`); const slow = Math.min(...speeds.filter(([s]) => s > 0.47 && s < 0.51).map(([, v]) => v)); assert.ok(slow > 28 && slow < 45, `${slow}`); const mean_ = B.dial(run.distance / run.time); assert.ok(mean_ > 75 && mean_ < 90, `${mean_}`);
});
test('the dial never shows more than 110, whoever drives and whatever they do', () => {
  assert.equal(B.DIAL_MOST, 110); assert.ok(B.dial(B.TOP) < B.DIAL_MOST); let most = 0; const watch = (s) => { most = Math.max(most, B.dial(s.car.speed)); };
  for (let seed = 1; seed < 7; seed++) for (const skill of [0, 0.5, 1]) drive(B.bot(skill), { seed, options: { laps: 2 } }, watch); drive(pedal(0), {}, watch); drive((s) => ({ hold: s.tick % 40 < 3, pull: 1 }), {}, watch); assert.ok(most > 105 && most < B.DIAL_MOST, `${most}`);
});
test('grip at true size: 1.7 to 1.9 g asked of the slowest bend, not much more of the fast ones; a fifth more is there, and gone from a third over; the drive gives a g at first and two thirds of it at the end of a straight', () => {
  const asks = (speed) => B.SIDE * B.holdAt(speed) / LARGER; assert.ok(asks(16) > 1.6 && asks(16) < 1.9, `${asks(16)}`); assert.ok(asks(35) > 1.75 && asks(35) < 2, `${asks(35)}`); near(B.holdAt(0), B.WINGS.still, 1e-12);
  const pull = (speed) => B.pullAt(speed) / G / LARGER; assert.ok(pull(5) > 0.9 && pull(5) < 1.1 && pull(42) < 0.7 * pull(5)); let most = 0; drive(B.bot(1), {}, (s) => { most = Math.max(most, Math.abs(s.car.pull) / G / LARGER); }); assert.ok(most > 1.6 && most < 2.2, `${most}`);
});
test('the brakes throw the driver forward: the whole pedal is 1.8 g at true size, a key gives 1.3', () => { const full = B.FULL / G / LARGER; assert.ok(full > 1.7 && full < 2); assert.ok(B.HOLD * full > 1.2 && B.HOLD * full < 1.45); });
test('the disc has to be worked for: braking for the bends alone is not enough, a foot always on it is too much, and the hardest stop alone moves it by more than 80 degrees', () => {
  assert.ok(drive(B.bot(1, { tune: { warm: -99 } })).band < 0.5); const { zones } = B.field(), { corners } = B.road(), hard = (z) => corners[z.corner].arrive ** 2 - corners[z.corner].safe ** 2, long = zones.reduce((a, b) => (hard(b) > hard(a) ? b : a)), end = corners[long.corner].tip; let before = Infinity, after = 0;
  drive(B.bot(1), {}, (s) => { if (s.s > long.from - 20 && s.s < end && !s.done) { before = Math.min(before, s.heat); if (s.s > long.to - 30) after = Math.max(after, s.heat); } }); assert.ok(after - before > 80 && after - before < 160, `${before} ${after}`);
});
test('people: a newcomer gets round, hardly ever with a clean sheet; who brakes later and lets the disc rest scores more; a perfect lap is rare even for the good one', () => {
  const [newcomer, middling, good, best] = ['newcomer', 'middling', 'good', 'best'].map((who) => crowd(B, who, 16)); assert.ok(newcomer.round > 0.7 && newcomer.perfect < 5, `${newcomer.round} ${newcomer.perfect}`);
  assert.ok(newcomer.perfect + 1 < middling.perfect && middling.perfect + 1 < good.perfect && good.perfect <= best.perfect, `${[newcomer, middling, good, best].map((c) => c.perfect)}`); assert.ok(newcomer.band < middling.band && middling.band < good.band, `${[newcomer, middling, good, best].map((c) => c.band)}`);
  assert.ok(newcomer.score < middling.score && middling.score < good.score && good.score < best.score, `${[newcomer, middling, good, best].map((c) => c.score)}`); assert.ok(good.all < 0.05 && best.all < 0.4, `${good.all} ${best.all}`); assert.ok(crowd(B, 'best', 60).all > 0, 'and yet it can be done');
});
test('a bend is perfect only if hardly any time was given away on the way there: who brakes well before the bars is told so', () => {
  const { zones } = B.field(), run = (shift) => { const grades = []; const state = B.create({ options: { heat: 400 } }); while (!state.done) { const z = zones.find((q) => state.s > q.from + shift && state.s < q.bend); B.step(state, { pedal: z && state.car.speed > B.road().corners[z.corner].safe * 1.02 ? 0.72 : 0 }); for (const e of state.events) if (e.type === 'bend') grades.push(e); } return grades; };
  const soon = run(-12), later = run(16); assert.ok(soon.filter((e) => e.early).length >= 5, JSON.stringify(soon.map((e) => [e.grade, e.early]))); assert.ok(later.filter((e) => e.grade === 'perfect').length > soon.filter((e) => e.grade === 'perfect').length + 2);
});

// ---- the play ----
test('never braking: the first two bends are a warning and no more, the first one at the end of a long straight throws the car out', () => {
  const real = B.road().corners.filter((corner) => corner.pedal), first = real.find((corner) => corner.arrive - corner.safe > 14), run = drive(pedal(0)); assert.equal(real.indexOf(first), 2);
  assert.equal(run.ended, 'off'); assert.ok(run.distance > first.s && run.distance < first.s + 40, `${run.distance} for the corner at ${first.s}`); assert.ok(run.time > 15 && run.time < 24); near(run.most, B.AMBIENT, 1e-9); assert.ok(run.state.grades.length === 3 && run.state.grades[0] === 'wild' && !run.state.grades.includes('perfect'), run.state.grades.join());
});
test('a bend missed altogether: at the three with a long straight before them, and at the hairpin, the car goes out; nowhere if the key goes down within 0.9 s of the bars', () => {
  const { zones } = B.field(), { corners } = B.road(), good = B.bot(1); const from = (zone, late) => { const { tip, safe } = corners[zone.corner], s = B.create({ options: { heat: 400 } }); let seen = null; while (!s.done && s.s < tip + 60) { if (seen === null && s.s >= zone.from) seen = s.time; B.step(s, seen === null || (late < 9 && s.s > tip) ? good(s) : { hold: s.time - seen >= late && s.car.speed > safe }); } return s.ended; };
  const out = zones.map((zone, i) => (from(zone, 99) === 'off' ? i + 1 : 0)).filter(Boolean); assert.ok(out.length >= 3 && [3, 4, 7].every((i) => out.includes(i)), out.join()); for (const late of [0.3, 0.6, 0.9]) for (const zone of zones) assert.notEqual(from(zone, late), 'off', `${late} s late at ${zone.from}`);
});
test('no pedal held all the time wins: it leaves the road, overheats, or stands still', () => {
  const ends = new Set(); for (let p = 0; p <= 1.0001; p += 0.01) { const run = drive(pedal(p)); assert.equal(run.ok, false, `pedal ${p.toFixed(2)}: ${run.ended}, ${run.band}`); assert.ok(!run.finished || run.band < 0.3); ends.add(run.ended); }
  for (const how of ['off', 'overheated', 'stopped']) assert.ok(ends.has(how), how);
});
test('the good player finishes with the disc in its band; average and bad ones do worse; a lap takes 50 to 55 seconds', () => {
  const good = many(30, 1), average = many(40, 0.5), bad = many(40, 0); assert.ok(good.every((run) => run.ok && run.band > 0.8 && run.time > 50 && run.time < 55), JSON.stringify(good.map((run) => run.band)));
  const done = (list) => list.filter((run) => run.finished).length / list.length; assert.ok(done(average) > 0.35 && done(average) < 1, `${done(average)}`); assert.ok(done(bad) <= done(average) && done(bad) > 0.05, `${done(bad)} ${done(average)}`);
  assert.ok(mean(average, 'band') < mean(good, 'band')); assert.ok(bad.filter((run) => run.ok).length < average.filter((run) => run.ok).length);
  for (const run of [...average, ...bad]) assert.ok(['finished', 'off', 'overheated', 'stopped', 'slow'].includes(run.ended));
});
test('one button is enough', () => { const good = many(20, 1, { key: true }); assert.ok(good.every((run) => run.ok && run.band > 0.8), JSON.stringify(good.map((run) => run.band))); });
// A first visitor: presses when `brakeIn` runs out, lets go when under the safe speed, both late; rides the brake a little while the disc is cold.
const visitor = (late, press = 0.85) => { const seen = []; return (s) => { seen.push([s.next && s.next.brakeIn < 0, s.next?.safe ?? 99, s.car.speed, s.where === 'cold']); const [go, safe, v, cold] = seen[Math.max(0, seen.length - 1 - Math.round(late / B.STEP))]; return { pedal: go && v > safe ? press : cold ? 0.33 : 0 }; }; };
test('fair warning: who only follows the last warning gets round, 0.25 to 0.35 seconds late', () => { for (const [late, press] of [[0.25, 0.7], [0.25, 0.85], [0.25, 1], [0.35, 1]]) { const run = drive(visitor(late, press)); assert.ok(run.ok && run.band > 0.6, `${late} s late, pedal ${press}: ${run.ended} at ${run.distance}, band ${run.band}`); } });
test('too much braking overheats: a foot left resting on the pedal, and a nervous driver who holds it down long before every bend', () => {
  const good = B.bot(1, { tune: { warm: -99 } }), resting = (least) => drive((s) => ({ pedal: Math.max(least, good(s).pedal) })); // brakes well for the bends, but never lets go
  for (const least of [0.25, 0.3]) { const run = resting(least); assert.equal(run.ended, 'overheated', `${least}: ${run.ended}`); }
  assert.equal(resting(0.2).ok, false); assert.equal(resting(0).finished, true);
  const nervous = (from, press) => { let weakest = 1; const run = drive((s) => ({ pedal: s.next && s.next.distance < from && s.car.speed > s.next.safe * 0.7 ? press : 0 }), {}, (s) => { if (s.counting) weakest = Math.min(weakest, s.bite); }); return { ...run, weakest }; };
  for (const [from, press] of [[100, 0.4], [90, 0.72], [60, 0.72], [60, 0.5]]) { const run = nervous(from, press); assert.equal(run.ok, false, `${from} m, ${press}`); assert.ok(run.most > 520 && run.weakest < 0.97, `${from} m, ${press}: ${run.most} ${run.weakest}`); }
  assert.equal(nervous(90, 0.72).ended, 'overheated');
});
// Knows only the boards beside the road: firm from the board until the safe speed.
test('fair warning: the boards alone are enough to get round, also 0.4 s late; the disc asks for more', () => {
  const list = B.road().corners.filter((corner) => corner.pedal);
  for (const late of [0, 0.25, 0.4]) for (const press of [0.62, 0.85]) { const seen = []; const run = drive((s) => { seen.push([s.s, s.car.speed]); const [at, v] = seen[Math.max(0, seen.length - 1 - Math.round(late / B.STEP))], bend = list.find((corner) => at >= corner.board && at < corner.s + 4); return { pedal: bend && v > bend.safe ? press : s.counting ? 0 : 0.33 }; }); assert.ok(run.finished && run.band > 0.1 && run.band < 0.6, `${late} ${press}: ${run.ended} at ${run.distance}, ${run.band}`); }
});
test('braking for the bends alone, never warming the disc: round, but not half the time in the band', () => { const run = drive(B.bot(1, { tune: { warm: -99 } })); assert.ok(run.finished && !run.ok && run.band > 0.05); });
test('fair warning: `need` rises steadily towards a bend, and `brakeIn` runs out while there is still a third in hand', () => {
  const state = B.create({}); let last = null, hit = null; while (!hit && !state.done) { B.step(state, { pedal: 0 }); const { next } = state; if (next && last && next.index === last.index && state.s > 130) { assert.ok(next.distance < last.distance + 1e-9); if (last.brakeIn >= 0 && next.brakeIn < 0) hit = next; } last = next; }
  near(hit.need, 0.62, 0.05); assert.ok(hit.distance > 8);
});
test('the first ten seconds: a light pedal takes the disc from ambient into its band', () => {
  for (const p of [0.35, 0.4, B.HOLD]) { const state = B.create({}); while (!state.counting && !state.done) B.step(state, { pedal: p }); assert.ok(state.time < 10 && state.inBand, `${p}: ${state.time}`); }
  const slow = B.create({}); while (slow.time < 5) B.step(slow, { pedal: 0.35 }); assert.ok(slow.heat > 140, 'and it can be seen coming');
});
test('riding the brake against the throttle heats the disc while the car still drives', () => {
  const state = B.create({ options: { heat: 300 } }), other = B.create({ options: { heat: 300 } }); while (state.time < 8) { B.step(state, { pedal: 0.3 }); B.step(other, { pedal: 0 }); } assert.ok(state.throttle > 0.9 && state.car.speed > 12); assert.ok(state.heat > 380 && other.heat < 270, `${state.heat} ${other.heat}`);
});
test('overheating: the pedal gets weaker, the warning fills, then the run ends; cooling in time saves it', () => {
  const state = B.create({ options: { heat: 620 } }), whole = B.bite(400); B.step(state, { pedal: 0 }); assert.equal(state.where, 'hot'); assert.ok(state.bite < 0.8 * whole);
  const hot = drive(pedal(0.36), { options: { heat: 560 } }); assert.equal(hot.ended, 'overheated'); near(hot.state.hot, 1, 1e-9);
  const saved = B.create({ options: { heat: 600 } }); let most = 0; while (saved.time < 9 && !saved.done) { B.step(saved, { pedal: 0 }); most = Math.max(most, saved.hot); } assert.ok(most > 0.05 && most < 1 && saved.hot < most && !saved.done);
});
test('share in the band is counted from the first moment in it, and is a share', () => {
  const run = drive(B.bot(0.6), { seed: 3 }), { counted, good } = run.state; assert.equal(run.laps, run.finished ? 1 : 0); near(run.band, good / counted, 1e-12); assert.ok(counted < run.time && counted > run.time - 20); assert.equal(drive(pedal(0)).band, 0);
});
test('two laps work: the timing line is crossed and the second lap is driven', () => { const run = drive(B.bot(1), { options: { laps: 2 } }); assert.equal(run.ended, 'finished'); assert.equal(run.laps, 2); assert.equal(run.state.lap, 2); near(run.distance, 2 * run.state.length, 1); assert.ok(run.band > 0.8 && run.time > 95 && run.time < 112); });
test('after the end the car comes to rest and nothing is counted any more', () => { for (const p of [0, 0.36]) { const { state } = drive(pedal(p)), before = JSON.stringify([state.time, state.distance, state.share, state.ended]); for (let i = 0; i < 8 / B.STEP; i++) B.step(state, { pedal: 0 }); assert.equal(JSON.stringify([state.time, state.distance, state.share, state.ended]), before); near(state.car.speed, 0, 0.05); assert.ok(state.heat < 700); } });
test('the same seed and player give the same run; a player may be used again; a state may be stored and taken up', () => {
  const run = (player) => JSON.stringify(drive(player, { seed: 7 }).state), player = B.bot(0.5), a = run(player); assert.equal(run(player), a); assert.equal(run(B.bot(0.5)), a);
  let state = B.create({ seed: 7 }); const other = B.bot(0.5); while (!state.done) { B.step(state, other(state)); if (state.tick % 700 === 0) state = JSON.parse(JSON.stringify(state)); } assert.equal(JSON.stringify(state), a);
});
test('any input at all: finite numbers, an end, the disc never under ambient', () => {
  const odd = [null, undefined, {}, { pedal: NaN }, { pedal: 1e9 }, { pedal: -3 }, { key: true }, { pedal: 0.3 }, { pedal: Infinity }, { key: false, pedal: 1 }];
  for (let seed = 1; seed <= 30; seed++) { const state = B.create({ seed, options: { laps: 3 } }); for (let i = 0; i < 20000; i++) { B.step(state, odd[((i >> 4) * 7 + (i >> 6) * seed) % odd.length]); assert.ok(state.heat >= B.AMBIENT); } (function all(v) { if (typeof v === 'number') assert.ok(Number.isFinite(v)); else if (v && typeof v === 'object') Object.values(v).forEach(all); })(state); }
});
test('pace: far more than 100 times real time', () => { B.road(); let ticks = 0; const t = performance.now(); for (let seed = 1; seed < 11; seed++) ticks += drive(B.bot(1), { seed }).state.tick; const rate = ticks / (performance.now() - t) * 1000; console.log(`brake: ${Math.round(rate / 1000)} thousand steps a second, player included; real time needs 120`); assert.ok(rate > 12000); });
