// HOT SEAT's rules without a picture: the sheet, the orders that are possible, the cut, the press, the weld, the clock, and the players that measured how hard it is.
import assert from 'node:assert/strict'; import { test } from 'node:test'; import { readFileSync } from 'node:fs'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import * as C from '../../play/20270204/seat-core.js'; import { BRAKE, meets } from '../../play/20270204/seat-fold.js'; import { orders } from '../studio-play-20270119/seat-orders.mjs'; import { PEOPLE, play } from './seat-people.mjs';
const at = (path) => fileURLToPath(new URL(`../../${path}`, import.meta.url)), own = (key) => C.PARTS.find((one) => one.key === key), run = (state, hand, seconds = 60, until = () => false) => { const seen = []; for (let i = 0; i < seconds / C.STEP && !state.over && !until(state); i++) { C.step(state, hand(state)); seen.push(...state.events.map((e) => ({ ...e, time: state.time }))); } return seen; };
// to a part's press: every part before it by the rules' own player
const toPress = (level, seed = 3) => { const s = C.create({ seed }), hand = C.bot(1); run(s, hand, 200, (x) => x.level === level && x.stage === 'bend' && x.slide <= 0); assert.equal(s.stage, 'bend'); return s; };
const line = (s, kind, more) => (C.lineOf(s).kind !== kind ? { pick: kind } : s.face !== C.lineOf(s).way ? { flip: true } : { press: s.press.phase !== 'open' || s.slide <= 0 ? s.press.load < more : false });

test('the core stands alone: no picture, no clock of the page, no chance of its own; the same seed gives the same run', () => {
  for (const name of ['seat-core', 'seat-fold', 'seat-parts', 'seat-shape']) assert.doesNotMatch(readFileSync(at(`play/20270204/${name}.js`), 'utf8').replace(/\/\/.*$/gm, ''), /\b(?:THREE|document|window|Math\.random|Date\.now|performance)\b/, name);
  const [a, b] = [1, 1].map(() => { const s = C.create({ seed: 11 }); run(s, C.bot(0.7), 300); return JSON.stringify([C.result(s), s.time, s.clock]); }); assert.equal(a, b); const s = C.create({ seed: 1 }); C.step(s, { go: true }); assert.ok(Number.isInteger(s.score)); assert.equal(C.result(s), null);
});
test('the sheet is the published seat laid flat, the bead its published bead', () => { for (const name of ['seat-shape', 'seat-bead']) assert.equal(spawnSync(process.execPath, [at(`tools/studio-play-20270119/${name}.mjs`), '--check']).status, 0, name); });

test('some orders bend each part and many do not; the one in the list is one of them (worked out here, not the shop\'s)', () => {
  const found = Object.fromEntries(C.PARTS.map((part) => [part.key, orders(part, BRAKE)])); for (const part of C.PARTS) { const all = [...Array(part.lines.length)].reduce((n, _, i) => n * (i + 1), 1); assert.ok(found[part.key].count > 0 && found[part.key].count <= all, part.key); }
  assert.deepEqual(['bracket', 'channel', 'tray', 'seat'].map((key) => found[key].count), [2, 3, 3, 3402]);
  for (const part of C.PARTS) { const done = {}; for (const kind of part.order) { const l = part.lines.find((one) => one.kind === kind); for (const b of l.ride) done[b.name] = 1; for (const b of l.bends) { assert.equal(meets(part, done, b, b.way), null, `${part.key} ${kind}`); done[b.name] = 1; } } }
});
test('a good order stays good when each bend is up to 2.5 degrees off', () => {
  let seed = 5; const chance = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (const part of C.PARTS) for (let n = 0; n < (part.key === 'seat' ? 40 : 120); n++) { const done = {}; for (const kind of part.order) { const l = part.lines.find((one) => one.kind === kind), a = 1 + (chance() * 2 - 1) * C.BEND.fit / l.degrees; for (const b of l.ride) done[b.name] = 1; for (const b of l.bends) { assert.equal(meets(part, done, b, b.way), null, `${part.key} ${kind}`); done[b.name] = a; } } }
});

test('the torch: the right pace cuts, too fast does not go through, beside the line the arc is lost, too slow burns wide', () => {
  const cut = (pace, steer = null) => { const s = C.create({ seed: 2 }), hand = C.bot(1), seen = run(s, (x) => { const a = hand(x); return { ...a, ...(pace !== null && { pace }), ...(steer !== null && { steer }) }; }, 34, (x) => x.stage !== 'cut'); return { s, seen, of: (type) => seen.filter((e) => e.type === type).length }; };
  const good = cut(null); assert.equal(good.of('bridge') + good.of('off'), 0); assert.ok(good.s.cutShare > 0.97); const fast = cut(1); assert.ok(fast.of('bridge') > 1, 'too fast'); const beside = cut(null, 1); assert.ok(beside.of('off') > 1, 'beside'); const slow = cut(0.05); assert.ok(slow.s.stage === 'cut' || slow.s.cutShare < 0.9, 'too slow');
});
test('nothing holds the torch on its line by itself: who does not steer leaves it in every part, and each time costs a second and leaves its mark; a mouse carries it one to one', () => {
  for (let level = 0; level < C.LEVELS.length; level++) {
    const cut = (more) => { const s = C.create({ seed: 5, options: { level } }), hand = C.bot(1); s.clock = 200; return { s, seen: run(s, (x) => { const a = hand(x); return { ...a, ...more(x, a) }; }, 90, (x) => x.stage !== 'cut') }; }, off = (one) => one.seen.filter((e) => e.type === 'off').length;
    const steered = cut(() => ({})), left = cut(() => ({ steer: 0 })), at = { x: 0 }, mouse = cut((x, a) => { at.x = x.run.on && !x.run.lost ? at.x + (a.steer || 0) * 30 * C.STEP : 0; return { steer: 0, reach: at.x }; });
    assert.equal(off(steered), 0, `${level} steered`); assert.ok(off(left) >= 1, `${level} left alone`); assert.ok(left.s.lost >= off(left) * (C.COST.off + C.CUT.back) - 1e-6); assert.ok(left.s.cutShare < 0.95); assert.equal(off(mouse), 0, `${level} mouse`); assert.equal(steered.seen.find((e) => e.type === 'cut').gain, C.GAIN.clean); assert.equal(left.seen.find((e) => e.type === 'cut').gain, 0);
  }
});
test('a mouse that lies still is thrown off as well: more than once in every part, and never a clean cut', () => {
  for (let level = 0; level < C.LEVELS.length; level++) { let off = 0; for (let seed = 1; seed <= 12; seed++) { const s = C.create({ seed, options: { level } }), late = []; s.clock = 300; const seen = run(s, (x) => { late.push(x.run.v / x.run.pace); if (late.length > 26) late.shift(); return { go: !x.run.on || late[0] < 1.05, reach: 0 }; }, 120, (x) => x.stage !== 'cut'); off += seen.filter((e) => e.type === 'off').length; assert.equal(seen.find((e) => e.type === 'cut').gain, 0); } assert.ok(off / 12 > 1, `${level}: ${off / 12}`); }
});
test('the chain: three good things in a row count twice, six three times; a perfect bend gives as many seconds; a slip ends it', () => {
  const s = C.create({ seed: 3 }), seen = run(s, C.bot(1), 60, (x) => x.level === 1 && x.stage === 'check'), made = seen.filter((e) => e.type === 'made'); assert.deepEqual(made.map((e) => e.times), [1, 1, 2, 2, 3]); for (const e of made) { assert.equal(e.gain, e.grade === 'perfect' ? e.times : 0); assert.equal(e.points, C.POINTS[e.grade] * e.times); } assert.ok(s.won > 0);
  run(s, C.bot(1), 60, (x) => x.level === 2 && x.stage === 'cut' && x.run.s > 100); assert.equal(C.timesOf(s), 3); run(s, () => ({ go: true, steer: 1 }), 3, (x) => x.events.some((e) => e.type === 'off')); assert.equal(C.timesOf(s), 1);
});
test('the press: short may be pressed again, too far and the wrong way cost seconds, the right angle holds', () => {
  let s = toPress(0); const l = s.part.lines[0], back = (deg) => deg / (1 - s.spring); let seen = run(s, (x) => line(x, l.kind, back(l.degrees - 6)), 6, (x) => x.press.phase === 'open' && x.events.some((e) => e.type === 'short')); assert.equal(seen.filter((e) => e.type === 'short').length, 1); assert.ok(!C.isMade(s, l));
  seen = run(s, (x) => line(x, l.kind, back(l.degrees)), 6, (x) => C.isMade(x, l)); assert.equal(seen.at(-1).grade, 'perfect');
  s = toPress(1); const tail = s.part.lines.find((one) => one.kind === 'tail'), before = s.clock; seen = run(s, (x) => (C.lineOf(x).kind !== 'tail' ? { pick: 'tail' } : { press: x.press.load < tail.degrees * 1.1 }), 5, (x) => x.events.some((e) => e.type === 'over' || e.type === 'wrong')); assert.ok(['over', 'wrong'].includes(seen.at(-1).type)); assert.ok(before - s.clock >= seen.at(-1).cost, 'it costs'); assert.ok(!C.isMade(s, tail));
});
test('a wrong order: the flange that is in the way is named, opened again at a cost, and becomes the pick', () => {
  const s = toPress(1); run(s, (x) => line(x, 'side', 90 / (1 - x.spring)), 12, (x) => x.made.side); assert.ok(s.made.side); const before = s.clock, seen = run(s, (x) => line(x, 'lip', 200), 12, (x) => x.events.some((e) => e.type === 'unbend')), hit = seen.find((e) => e.type === 'clash'); assert.ok(hit); assert.ok(['punch', 'ram', 'sheet', 'die', 'bed'].includes(hit.what));
  run(s, () => ({}), 3, (x) => x.press.phase === 'open'); assert.ok(!s.made.side); assert.equal(C.lineOf(s).kind, 'side'); assert.ok(before - s.clock >= C.COST.unbend); run(s, C.bot(1), 40, (x) => x.level > 1); assert.equal(s.level, 2, 'and it can still be made');
});

test('how hard it is, by players with a person\'s delay: the practised finish, the first timers see two parts, a key held down is not hopeless', () => {
  const many = (kind) => Array.from({ length: 24 }, (_, i) => play(kind, i + 1)), mean = (rows, f) => rows.reduce((sum, r) => sum + f(r), 0) / rows.length, log = (r) => r.s?.log.length ?? r.parts, won = (r) => (r.s ? r.s.over === 'won' : r.ok);
  const [good, middling, first] = Object.keys(PEOPLE).slice(0, 3).map(many); assert.ok(mean(good, (r) => +won(r)) > 0.8, 'good'); const m = mean(middling, (r) => +won(r)); assert.ok(m > 0.05 && m < 0.5, `middling ${m}`); assert.ok(mean(first, (r) => +won(r)) < 0.1, 'first'); assert.ok(mean(first, log) >= 1.5, 'first, parts');
  for (const held of [{ go: true, press: true }]) { const s = C.create({ seed: 4 }); run(s, () => held, 200); assert.ok(s.log.length >= 1, 'held down: at least the first part'); assert.notEqual(s.over, 'won'); }
});
