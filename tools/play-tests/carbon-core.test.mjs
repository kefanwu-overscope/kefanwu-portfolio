// The rules of the carbon seat's play: play/20270204/carbon-core.js. Run: node --test tools/play-tests/carbon-core.test.mjs
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import * as C from '../../play/20270204/carbon-core.js';
import { PEOPLE, round } from './carbon-players.mjs';

const { CELLS, GRID, STEP, CLOTH_TAKES: FULL } = C;
const clone = (s) => JSON.parse(JSON.stringify(s)), sum = (a) => a.reduce((n, v) => n + v, 0);
const resinIn = (s) => sum(s.film) + sum(s.under) + s.layers.reduce((n, l) => n + sum(l.resin), 0);
const cellAt = (x, v) => { const c = CELLS.of[Math.floor((v - GRID.v0) / GRID.cell) * GRID.columns + Math.floor((x - GRID.x0) / GRID.cell)]; assert.ok(c >= 0, `no cell at ${x}, ${v}`); return c; };
const play = (player, options = {}, seen = () => {}) => { const s = C.create(options); for (let n = 0; n < 60 * 400 && !s.over; n++) { const input = player(s); C.step(s, input); seen(s, input); } return s; };
const until = (s, player, done) => { for (let n = 0; n < 60 * 200 && !done(s) && !s.over; n++) C.step(s, player(s)); assert.ok(done(s), 'not reached'); return s; };
const lift = (s) => C.step(s, {});
// A run brought to the first step of a kind by the tidy player, the hand lifted.
const at = (kind, seed = 1, options = {}) => { const s = until(C.create({ seed, options }), C.bot(1), (t) => C.stepOf(t).kind === kind); lift(s); return s; };
const sound = (s) => {
  for (const [name, a, most] of [['film', s.film, 5], ['under', s.under, 5], ...s.layers.map((l, k) => [`layer ${k}`, l.resin, FULL + 1e-9])]) for (let c = 0; c < a.length; c++) if (!(a[c] >= -1e-9 && a[c] <= most)) assert.fail(`${name} ${c}: ${a[c]}`);
  for (const [name, v] of Object.entries({ share: s.share, puddles: s.puddles, age: s.pot.age, load: s.brush.load, pull: s.bag.pull, vacuum: s.bag.vacuum })) assert.ok(v >= 0 && v <= 1, `${name}: ${v}`);
  for (const w of s.wrinkles) assert.ok([w.x, w.v, w.high].every(Number.isFinite) && w.high <= 1);
  assert.ok(Number.isFinite(s.time) && s.pot.thickness >= 1);
};

test('the core is only rules: its contract, no page, no picture, no clock, no chance of its own', async () => {
  const source = (await readFile(new URL('../../play/20270204/carbon-core.js', import.meta.url), 'utf8')).replace(/\/\/.*$/gm, '');
  assert.doesNotMatch(source, /\bimport\b|\bdocument\b|\bwindow\b|Math\.random|\bDate\b|performance|setTimeout|requestAnimationFrame|\bfetch\b/);
  for (const name of ['create', 'step', 'result', 'bot']) assert.equal(typeof C[name], 'function', name);
  assert.equal(STEP, 1 / 60);
  const s = C.create({ seed: 4, options: {} }); assert.equal(C.step(s, {}), undefined); assert.equal(C.result(s), null);
  assert.deepEqual(clone(s), s); // plain, JSON-able
});

test('the words on the screen: short, plain letters, the site\'s spelling, no number of the resin', () => {
  for (const [kind, words] of Object.entries(C.SAY)) { assert.ok(words.split(' ').length <= 14, kind); assert.match(words, /^[\x20-\x7e]+$/); assert.doesNotMatch(words, /mould|grey|\d/); }
});

test('the grid is the published outline: a mirror image, half a square metre, each cell known to its neighbours', () => {
  assert.equal(CELLS.on, 3498); assert.ok(Math.abs(CELLS.on * GRID.cell ** 2 / 1e6 - 0.504) < 0.002);
  let far = 0; for (let c = 0; c < CELLS.count; c++) {
    const m = cellAt(-CELLS.x[c], CELLS.v[c]); assert.equal(CELLS.scored[c], CELLS.scored[m]); if (CELLS.scored[c]) far = Math.max(far, CELLS.x[c]);
    if (CELLS.right[c] >= 0) assert.ok(Math.abs(CELLS.x[CELLS.right[c]] - CELLS.x[c] - 12) < 1e-9 && CELLS.v[CELLS.right[c]] === CELLS.v[c]);
    if (CELLS.up[c] >= 0) assert.ok(Math.abs(CELLS.v[CELLS.up[c]] - CELLS.v[c] - 12) < 1e-9 && CELLS.x[CELLS.up[c]] === CELLS.x[c]);
    assert.ok(Math.abs(C.unseen(C.seen(CELLS.x[c], CELLS.v[c]), CELLS.v[c]) - CELLS.x[c]) < 1e-9);
  }
  assert.equal(far, 438);
});

test('the clock waits for the first touch, then the resin thickens by its law and sets', () => {
  const s = C.create({ seed: 1 }); for (let n = 0; n < 60 * 120; n++) C.step(s, { x: n % 300, v: 400 });
  assert.equal(s.time, 0); assert.equal(s.left, C.SETS_AT); assert.equal(C.result(s), null);
  C.step(s, { x: 0, v: 400, down: true }); let before = 1, warned = null;
  while (!s.over) { C.step(s, {}); assert.ok(s.pot.thickness >= before); before = s.pot.thickness; if (Math.abs(s.pot.age - 0.5) < 1e-4) assert.ok(Math.abs(s.pot.thickness - 2 ** C.THICKENS) < 0.001); if (!warned && s.events.some((e) => e.kind === 'setting')) warned = s.pot.age; }
  assert.ok(Math.abs(s.time - C.SETS_AT) < 0.03); assert.ok(Math.abs(warned - C.SETTING) < 0.001);
  const r = C.result(s); assert.deepEqual([r.ok, r.why, r.wet, r.cloths], [false, 'set', 0, 0]); assert.equal(r.words, 'The resin set before the bag was on. No cloth was down yet.');
  const end = clone(s); C.step(s, { x: 1, v: 1, down: true }); assert.deepEqual(clone(s), end); // over is over
});

test('the resin is wet, tacky, hard: one word at a time, said once each', () => {
  const s = C.create({ seed: 1 }); C.step(s, { x: 0, v: 400, down: true }); const words = [C.resinOf(s)], told = []; let n = 0;
  while (!s.over) { C.step(s, {}); const word = C.resinOf(s); if (word !== words.at(-1)) { words.push(word); told.push(+(s.pot.age).toFixed(2)); } for (const e of s.events) if (e.n > n) { n = e.n; if (e.kind === 'tacky') { assert.equal(word, 'tacky'); assert.ok(s.sticks); told.push('tacky'); } } }
  assert.deepEqual(words, ['wet', 'tacky', 'hard']); assert.deepEqual(told, [C.TACKY_AT, 'tacky', 1]); assert.ok(C.TACKY_AT < C.SETTING);
  const bagged = play(C.bot(1), { seed: 3 }); assert.equal(bagged.why, 'sealed'); assert.notEqual(C.resinOf(bagged), 'hard'); // under the bag in time: it was never hard while one worked
});

test('one stroke leaves the film that the contact law gives', () => {
  // On the middle of the way a cell is under the brush for 2 R / speed; its film h follows h' = (leaves - h) (1 - (d/R)^4) / gives. Integrated here in fine steps, with the load the brush had there.
  const speed = 700, s = C.create({ seed: 1 }); let v = 150, load = 0; while (v < 750) { C.step(s, { x: 6, v, down: true }); v += speed * STEP; if (v < 450) load = s.brush.load; }
  const c = cellAt(6, 450), leaves = C.BRUSH_LEAVES * (0.15 + 0.85 * Math.sqrt(load)); let h = 0; const dt = 1e-5, R = C.BRUSH_REACH;
  for (let d = -R; d < R; d += speed * dt) h += (leaves - h) * (1 - (d / R) ** 4) * dt / C.BRUSH_GIVES;
  assert.ok(Math.abs(s.film[c] / h - 1) < 0.1, `${s.film[c]} against ${h}`);
  assert.ok(s.film[c] > 2 * C.FILM_WETS && s.film[c] < C.PUDDLE_AT, 'one stroke at a normal speed wets and leaves no puddle');
  const still = C.create({ seed: 1 }); for (let n = 0; n < 60; n++) C.step(still, { x: 6, v: 450, down: true });
  assert.ok(still.film[c] > C.PUDDLE_AT && still.film[c] < C.BRUSH_LEAVES, 'a full brush held still makes a puddle');
});

test('an emptier brush takes a puddle up again, and an empty one gives nothing', () => {
  const s = C.create({ seed: 1 }), c = cellAt(6, 450); for (let k = 0; k < CELLS.count; k++) if (Math.hypot(CELLS.x[k] - 6, CELLS.v[k] - 450) < 110) s.film[k] = 0.5; s.brush.load = 0.2; const had = s.film[c];
  for (let n = 0; n < 30; n++) C.step(s, { x: 6, v: 450, down: true }); assert.ok(s.film[c] < 0.7 * had); assert.ok(s.brush.load > 0.2);
  const dry = C.create({ seed: 1 }); dry.brush.load = 0; for (let n = 0; n < 60; n++) C.step(dry, { x: 6, v: 300 + 5 * n, down: true }); assert.equal(sum(dry.film.map(Math.abs)), 0);
});

test('thicker resin: the brush carries less, spreads worse, and the cloth drinks slower in proportion', () => {
  const stroke = (age) => { const s = C.create({ seed: 1 }); s.time = age * s.setsAt; s.brush.load = 0; for (let n = 0; n < 60; n++) C.step(s, { dip: true }); const load = s.brush.load; let v = 200; while (v < 700) { C.step(s, { x: 6, v, down: true }); v += 12; } return { load, film: s.film[cellAt(6, 450)] }; };
  const fresh = stroke(0), old = stroke(0.85); assert.ok(old.load < 0.65 * fresh.load && old.film < 0.65 * fresh.film, JSON.stringify({ fresh, old }));
  const drinks = (age) => { const s = at('wet', 2); s.wrinkles = []; s.under.fill(0); s.layers[0].resin.fill(0.5 * FULL); s.film.fill(0.2); s.time = age * s.setsAt; let n = 0; const c = cellAt(6, 450); while (s.layers[0].resin[c] < C.WET_AT * FULL) { C.step(s, {}); n++; } return { n, thickness: s.pot.thickness }; };
  const a = drinks(0), b = drinks(0.8); assert.ok(Math.abs((b.n / a.n) / (b.thickness / a.thickness) - 1) < 0.12, JSON.stringify({ a, b }));
});

test('no resin is made or lost on the way from the brush to the cloths', () => {
  for (const player of [C.BOTS.tidy(), C.BOTS.hasty(), C.bot(0)]) { const s = play(player, { seed: 3 }); const all = resinIn(s); assert.ok(all > 300 && Math.abs(all - s.brushed) < 1e-6 * all, `${all} against ${s.brushed}`); }
});

test('a hairline gap closes by itself while the resin is thin, a wide one stays gray', () => {
  const s = at('wet', 2); s.wrinkles = []; s.under.fill(0); s.film.fill(0); const r = s.layers[0].resin; for (let c = 0; c < CELLS.count; c++) r[c] = Math.abs(CELLS.x[c]) < 7 || Math.abs(CELLS.x[c] - 102) < 50 ? 0 : FULL;
  s.time = 5; for (let n = 0; n < 120; n++) C.step(s, {}); assert.ok(r[cellAt(6, 450)] > 0.5 * FULL); assert.ok(r[cellAt(102, 450)] < 0.2 * FULL);
});

test('a cloth lies gray first, whatever is under it', () => {
  const s = at('smooth', 5); s.wrinkles = []; for (let n = 0; n < 240; n++) C.step(s, {});
  const r = s.layers[0].resin; for (let c = 0; c < CELLS.count; c++) assert.ok(r[c] <= C.FROM_BELOW * FULL + 1e-9); assert.ok(r[cellAt(6, 450)] > 0.4 * FULL); assert.equal(s.share, 0);
  const second = until(s, C.bot(1), (t) => t.layers.length === 3); second.wrinkles = []; for (let n = 0; n < 240; n++) C.step(second, {}); for (const v of second.layers[2].resin) assert.ok(v < 0.55 * FULL, `${v / FULL}`); // the next one too, over wet cloth
});

test('the brush turns the gray cloth dark', () => {
  const s = at('smooth', 5); s.wrinkles = []; for (let n = 0; n < 60; n++) C.step(s, {}); const r = s.layers[0].resin;
  const c = cellAt(6, 450); for (let n = 0; n < 40; n++) C.step(s, { x: 6, v: 300 + 8 * n, down: true }); for (let n = 0; n < 30; n++) C.step(s, {}); assert.ok(r[c] > C.WET_AT * FULL);
});

test('the order of the work holds: no cloth before the mold is wet, no early step before enough is wet', () => {
  assert.deepEqual(C.create().plan.map((p) => p.kind), ['resin', 'cloth', 'smooth', 'wet', 'patch', 'patch', 'patches', 'cloth', 'smooth', 'wet', 'bag']);
  assert.deepEqual(C.create({ options: { cloths: 1 } }).plan.map((p) => p.kind), ['resin', 'cloth', 'smooth', 'wet', 'bag']);
  const s = C.create({ seed: 1 }); for (let n = 0; n < 60; n++) C.step(s, { x: 0, v: 300 + 6 * n, down: true, next: true }); assert.equal(s.at, 0); assert.equal(s.ready, false);
  const b = C.bot(1); let last = 0; while (s.at === 0) { last = s.share; C.step(s, { ...b(s), next: true }); } assert.ok(last > C.ENOUGH - 0.05 && last < C.ENOUGH, `${last}`); assert.equal(C.stepOf(s).kind, 'cloth');
});

test('a hand that is still down when a step changes has to be lifted first', () => {
  const s = until(C.create({ seed: 1 }), C.bot(1), (t) => t.at === 1), before = clone(s.sheet); for (let n = 0; n < 30; n++) C.step(s, { x: 300 - 10 * n, v: 300, down: true }); assert.deepEqual([s.sheet.x, s.sheet.v], [before.x, before.v]);
  lift(s); C.step(s, { x: 0, v: 0, down: true }); C.step(s, { x: 30, v: 10, down: true }); assert.ok(Math.abs(s.sheet.x - before.x - 30) < 1e-9 && Math.abs(s.sheet.v - before.v - 10) < 1e-9);
});

// Takes the piece, moves it to `left` from its place in `for` steps, waits, lets go.
const put = (s, left, { moves = 20, waits = 0 } = {}) => { const x = 0, v = 0, dx = left[0] - s.sheet.x, dv = left[1] - s.sheet.v; const turns = []; C.step(s, { x, v, down: true }); for (let n = 1; n <= moves + waits; n++) { const u = Math.min(1, n / moves); C.step(s, { x: x + u * dx, v: v + u * dv, down: true }); turns.push(s.sheet.turn); } C.step(s, { x: x + dx, v: v + dv }); return turns; };

test('the cloth never springs: carried, it only turns true; let go, it only goes down; let go too far away, it waits', () => {
  const s = at('cloth', 7), first = s.sheet.turn, turns = put(s, [20, 10], { waits: 30 }); let before = first;
  for (const t of turns) { assert.ok(Math.sign(t) === Math.sign(first) && Math.abs(t) <= Math.abs(before) + 1e-12); before = t; } assert.ok(Math.abs(before) < 0.3 * Math.abs(first));
  const place = [s.sheet.x, s.sheet.v, s.sheet.turn]; let low = 0; assert.equal(s.sheet.let, true); while (s.sheet) { assert.deepEqual([s.sheet.x, s.sheet.v, s.sheet.turn], place); assert.ok(s.sheet.lowered >= low); low = s.sheet.lowered; C.step(s, { x: 500, v: 500, down: true }); }
  assert.equal(s.layers.length, 1); assert.ok(Math.hypot(s.layers[0].x, s.layers[0].v) < 6); assert.equal(C.stepOf(s).kind, 'smooth');
  const far = at('cloth', 7); put(far, [C.SNAP.cloth + 40, 0]); assert.equal(far.sheet.let, false); assert.equal(far.events.at(-1).kind, 'missed'); assert.equal(far.layers.length, 0); put(far, [0, 0]); assert.equal(far.sheet.let, true);
});

test('the worse a cloth is put down, the more wrinkles', () => {
  let neat = 0, crooked = 0; for (let seed = 1; seed <= 20; seed++) for (const good of [true, false]) { const s = at('cloth', seed); put(s, good ? [0, 0] : [85, 80], good ? { waits: 40 } : { moves: 4 }); while (s.sheet) C.step(s, {}); if (good) neat += s.wrinkles.length; else crooked += s.wrinkles.length; }
  assert.ok(neat / 20 >= 3 && neat / 20 < 3.6 && crooked / 20 > 5, `${neat / 20}, ${crooked / 20}`);
  const one = (deep) => { const t = at('cloth', 3); for (let c = 0; c < CELLS.count; c++) if (deep && CELLS.v[c] < 300) t.film[c] = 0.5; put(t, [0, 0], { waits: 40 }); while (t.sheet) C.step(t, {}); return t.wrinkles.length; }; assert.equal(one(true), one(false) + 1); // it floats on puddles
});

test('a wrinkle goes outward under the hand, not back to the middle, and one that stays keeps the cloth off what is under it', () => {
  const stroke = (s, w, a, b) => { C.step(s, {}); for (let n = 0; n <= 20; n++) { const u = a + ((b - a) * n) / 20; C.step(s, { x: w.x + u * w.dx, v: w.v + u * w.dv, down: true }); } };
  const s = at('smooth', 9), n = s.wrinkles.length, w = { ...s.wrinkles[0] }; stroke(s, w, -40, 220); assert.ok(s.wrinkles.length < n && !s.wrinkles.some((k) => k.dx === w.dx && k.dv === w.dv));
  const t = at('smooth', 9), q = { ...t.wrinkles[0] }; stroke(t, q, 40, -200); const left = t.wrinkles.find((k) => k.dx === q.dx && k.dv === q.dv); assert.ok(left && left.high === q.high);
  const dry = at('wet', 9); dry.wrinkles = [60, -60].flatMap((x) => [210, 330, 450, 570, 690, 810].map((v) => ({ x, v, dx: Math.sign(x), dv: 0, long: 70, high: 1 }))); for (const l of dry.layers) l.resin.fill(FULL); C.step(dry, {}); assert.ok(dry.share < C.DONE && dry.share > 0.85, `${dry.share}`); assert.equal(C.stepOf(dry).kind, 'wet');
  const skip = at('smooth', 9); C.step(skip, { dip: true }); assert.equal(C.stepOf(skip).kind, 'wet'); assert.ok(skip.wrinkles.length >= 2); // whoever takes the brush first may
});

test('a patch lies at each hip, a mirror pair in size, and has to be wetted too', () => {
  const s = at('patches', 3), layer = s.layers.at(-1); assert.deepEqual(layer.pieces.map((p) => p.side), [-1, 1]); const left = sum(layer.covers.filter((v, c) => CELLS.x[c] < 0)), right = sum(layer.covers.filter((v, c) => CELLS.x[c] > 0));
  assert.ok(left > 120 && left < 190 && Math.abs(left - right) < 14, `${left}, ${right}`); assert.ok(s.share < 0.3); assert.equal(C.stepOf(s).kind, 'patches');
  for (const p of layer.pieces) for (const [x, v] of C.patchCorners(p)) assert.ok(x * p.side > -10 && x * p.side < 230 && v > 60 && v < 270);
});

test('the bag is pulled on in one go or several, only forward; then the clock stands and the run ends', () => {
  const s = at('bag', 1); for (let k = 0; k < 3; k++) { for (let n = 0; n <= 10; n++) C.step(s, { x: 0, v: 200 + 25 * n, down: true }); C.step(s, { x: 0, v: 450 }); } assert.equal(s.bag.pull, 1); const left = s.left;
  for (let n = 0; n < 100 && !s.over; n++) { assert.equal(C.result(s), null); C.step(s, {}); } assert.equal(s.left, left); const r = C.result(s); assert.ok(r.ok && r.why === 'sealed' && r.wet >= C.SOUND && r.left === left); assert.match(r.words, /^Sealed with \d+ seconds to spare\. \d+% of the cloth is wet through\./);
  const back = at('bag', 1); for (let n = 0; n <= 10; n++) C.step(back, { x: 0, v: 800 - 60 * n, down: true }); assert.equal(back.bag.pull, 0);
});

test('dry spots under the bag: the run ends badly and says how much', () => {
  const s = at('bag', 1); for (let c = 0; c < CELLS.count; c++) if (CELLS.v[c] > 700) { s.layers.at(-1).resin[c] = 0; s.film[c] = s.under[c] = 0; } for (let n = 0; n < 200 && !s.over; n++) C.step(s, { x: 0, v: 10 * n, down: true });
  const r = C.result(s); assert.equal(r.ok, false); assert.equal(r.why, 'dry'); assert.ok(r.dry > 0.2); assert.match(r.words, /^Sealed, but \d+% of the cloth stayed dry\.$/);
});

test('the same seed plays the same run, another seed another one, a saved run goes on as before, and two runs side by side do not touch', () => {
  const a = play(C.bot(0.5), { seed: 11 }), b = play(C.bot(0.5), { seed: 11 }), c = play(C.bot(0.5), { seed: 12 }); assert.deepEqual(clone(a), clone(b)); assert.notEqual(a.tick, c.tick);
  const s = C.create({ seed: 5 }), p = C.bot(0.75), kept = []; for (let n = 0; n < 1400; n++) { const i = p(s); if (n >= 700) kept.push(i); if (n === 700) var saved = clone(s); C.step(s, i); }
  for (const i of kept) C.step(saved, i); assert.deepEqual(clone(saved), clone(s));
  const x = C.create({ seed: 11 }), y = C.create({ seed: 12 }), px = C.bot(0.5), py = C.bot(0.5); while (!x.over || !y.over) { if (!x.over) C.step(x, px(x)); if (!y.over) C.step(y, py(y)); } assert.deepEqual(clone(x), clone(a)); assert.deepEqual(clone(y), clone(c));
});

test('players: a bad one fails, an average one gets there, a good one has time over; tidy, hasty and slow end as they should', () => {
  const runs = (make) => Array.from({ length: 16 }, (unused, k) => C.result(play(make(), { seed: 100 + k }))), wins = (rs) => rs.filter((r) => r.ok).length, left = (rs) => sum(rs.map((r) => r.left)) / rs.length;
  const bad = runs(() => C.bot(0)), some = runs(() => C.bot(0.5)), good = runs(() => C.bot(1)), hasty = runs(C.BOTS.hasty), slow = runs(C.BOTS.slow), tidy = runs(C.BOTS.tidy);
  assert.ok(wins(bad) <= 2, `bad ${wins(bad)}`); assert.ok(wins(some) >= 13, `average ${wins(some)}`); assert.equal(wins(good), 16); assert.equal(wins(tidy), 16); assert.ok(left(good) > left(some) + 6 && left(some) > 5 && left(some) < 20, `${left(some)}, ${left(good)}`);
  assert.ok(wins(hasty) <= 2 && hasty.every((r) => r.why !== 'set' && r.left > 20), `hasty ${wins(hasty)}`); assert.ok(slow.every((r) => !r.ok && r.why === 'set'));
  const time = good.concat(some).map((r) => r.time); const mean = (rs) => sum(rs.map((r) => r.score)) / rs.length; assert.ok(mean(good) > mean(some) + 300 && mean(some) > 2 * Math.max(mean(bad), mean(slow), mean(hasty)), `scores ${[good, some, bad, slow, hasty].map((rs) => Math.round(mean(rs)))}`);
  assert.ok(Math.min(...time) > 34 && Math.max(...time) < C.SETS_AT + 0.05);
});

// The owner's game: the resin must get hard while one still works. Two people made of numbers (carbon-players.mjs), one who meets it for the first time and is 0.4 s late, one who knows it.
test('the clock bites: somebody new has 6 to 15 s left with the slow resin and sees it turn, a practised hand 2 to 8 s with the fast one', () => {
  const runs = (who, resin, n = 24) => Array.from({ length: n }, (unused, k) => round(C, PEOPLE[who], { seed: 200 + k, options: { setsAt: C.RESINS[resin] } })), within = (rs, a, b) => rs.filter((r) => r.ok && r.left >= a && r.left <= b).length / rs.length, told = (rs) => rs.map((r) => (r.why === 'set' ? 'set' : r.left.toFixed(1))).join(' ');
  const fresh = runs('newcomer', 'slow'), quick = runs('practised', 'fast'), over = runs('newcomer', 'fast', 8);
  assert.ok(within(fresh, 6, 15) >= 0.7, told(fresh)); assert.ok(fresh.every((r) => r.tacky > 15), 'the resin turned while they worked'); assert.ok(within(quick, 2, 8) >= 0.9, told(quick)); assert.ok(over.every((r) => !r.ok), 'the fast one is not for the first round');
  for (const r of [...fresh, ...quick, ...over]) assert.ok(r.ticks * STEP < 70, 'a round stays under 70 s');
});
test('the autopilot of the start screen hurries with the fast resin, and seals the seat with either', () => {
  for (const setsAt of Object.values(C.RESINS)) for (let seed = 1; seed <= 6; seed++) assert.ok(C.result(play(C.bot(0.8), { seed, options: { setsAt } })).ok, `${setsAt} s, seed ${seed}`);
});
test('a hand that lets go and presses again gets its cloth down: free for one step is enough', () => {
  const t = at('cloth', 7); while (!t.sheet || t.sheet.let) C.step(t, {}); const [x, v] = [0, 640], by = [-t.sheet.x, -t.sheet.v]; C.step(t, { x, v, down: false }); C.step(t, { x, v, down: true }); for (let n = 1; n <= 40; n++) C.step(t, { x: x + (by[0] * n) / 80, v: v + (by[1] * n) / 80, down: true });
  C.step(t, { x: x + by[0] / 2, v: v + by[1] / 2, down: false }); C.step(t, { x, v, down: true }); for (let n = 1; n <= 40 && t.sheet && !t.sheet.let; n++) C.step(t, { x: x + (t.sheet.held ? (by[0] * n) / 80 : 0), v: v + (t.sheet.held ? (by[1] * n) / 80 : 0), down: true }); C.step(t, {}); let n = 0; while (t.sheet && n++ < 200) C.step(t, {}); assert.ok(!t.sheet, 'it lies');
});

test('points: for each step and each wrinkle smoothed, more for a cloth put down true; what is wrong with the part costs some, and a part that set unsealed keeps half', () => {
  const s = C.create({ seed: 3 }), b = C.bot(0.75); let before = 0, falls = 0; while (!s.over) { C.step(s, b(s)); if (s.score < before && !s.over && C.toolOf(s) !== 'brush') falls++; before = s.score; } assert.equal(falls, 0); assert.equal(C.result(s).score, s.score);
  const cloth = (off, waits) => { const t = at('cloth', 7), had = t.points; put(t, off, { waits }); while (t.sheet) C.step(t, {}); return t.points - had; }; assert.ok(cloth([0, 0], 40) > cloth([80, 80], 0) + 30);
  const end = (spoil) => { const t = at('bag', 1); t.wrinkles = []; spoil(t); while (!t.over) C.step(t, { x: 0, v: 12 * (t.tick % 60), down: t.tick % 60 > 1 }); return C.result(t); }, fine = end(() => {}), folded = end((t) => { t.wrinkles = [{ x: 60, v: 450, dx: 1, dv: 0, long: 90, high: 0.9, hollow: false }, { x: C.HOLLOW.x, v: C.HOLLOW.v, dx: 1, dv: 0, long: C.HOLLOW.long, high: C.HOLLOW.high, hollow: true }]; });
  assert.deepEqual([fine.faults.wrinkles, fine.faults.hollows, folded.faults.wrinkles, folded.faults.hollows], [0, 0, 1, 1]); assert.ok(fine.score >= folded.score + 2 * C.POINTS.fault);
  const late = C.create({ seed: 1 }); C.step(late, { x: 0, v: 400, down: true }); late.points = 1000; late.time = late.setsAt; C.step(late, {}); assert.equal(C.result(late).score, 500);
});

test('a hollow under the cloth stays until it is pressed in, whichever way the hand goes', () => {
  const s = at('smooth', 9), h = s.wrinkles.find((w) => w.hollow); assert.ok(h && Math.abs(h.x) === C.HOLLOW.x); const x = h.x, v = h.v; s.wrinkles = [h]; for (let n = 0; n < 60 && s.wrinkles.length; n++) C.step(s, { x: x + 30 * Math.sin(n / 2), v: v + 30 * Math.cos(n / 2), down: true }); assert.equal(s.wrinkles.length, 0);
});

test('the patches lie ready from the start, and each is taken from where it lay', () => {
  const s = C.create({ seed: 6 }); assert.deepEqual(s.offcuts.map((p) => p.side), [-1, 1]); const lay = clone(s.offcuts); until(s, C.bot(1), (t) => C.stepOf(t).kind === 'patch'); assert.deepEqual([s.sheet.side, s.sheet.x, s.sheet.v, s.sheet.turn], [-1, lay[0].x, lay[0].v, lay[0].turn]); assert.ok(Math.abs(s.sheet.x) > C.SNAP.patch);
});

test('the first ten seconds: the first stroke shows at once, and most of the mold is wet by then', () => {
  for (let seed = 1; seed <= 8; seed++) { const s = C.create({ seed }), b = C.bot(0.5); let touched = null; while (s.time < 10) { C.step(s, b(s)); if (s.brush.wet && touched === null) touched = s.time; if (touched !== null && Math.abs(s.time - touched - 0.5) < 0.01) assert.ok(s.share > 0.02, `${s.share}`); if (s.at > 0) break; } assert.ok(s.at > 0 || s.share > 0.75, `${s.share}`); }
});

test('it can be played with fifteen touches a second and with the arrow keys', () => {
  let coarse = 0, keys = 0; for (let seed = 1; seed <= 8; seed++) {
    const b = C.bot(0.5); let held = {}, n = 0; coarse += C.result(play((s) => { const i = b(s); if (n++ % 4 === 0 || i.down !== held.down || i.dip !== held.dip) held = i; return held; }, { seed })).ok;
    keys += C.result(play(C.bot(0.5, { keys: true, speed: 900, pull: 1e5 }), { seed })).ok;
  } assert.ok(coarse >= 7 && keys >= 6, `${coarse}, ${keys}`);
});

test('a finger that jumps far and any nonsense in the input leave sound numbers, also in a run of twenty minutes', () => {
  let r = 7; const chance = () => ((r = (r * 48271) % 2147483647) / 2147483647), odd = [NaN, Infinity, -Infinity, undefined, null, '12', 1e9];
  const wild = () => { const u = chance(); return u < 0.02 ? undefined : { x: u < 0.06 ? odd[Math.floor(chance() * 7)] : 1400 * chance() - 700, v: u < 0.04 ? odd[Math.floor(chance() * 7)] : 1300 * chance() - 200, down: chance() < 0.8, dip: chance() < 0.1, turn: chance() < 0.1 ? odd[Math.floor(chance() * 7)] : chance() - 0.5, next: chance() < 0.05 }; };
  const s = C.create({ seed: 1, options: { setsAt: 1200, cloths: 4 } }); let n = 0, steps = 0; while (!s.over) { C.step(s, wild()); if (n++ % 400 === 0) sound(s); steps = Math.max(steps, s.at); } sound(s); assert.ok(C.result(s).words); assert.ok(steps > 3, `${steps}`);
  for (const make of [C.BOTS.tidy, C.BOTS.hasty, C.BOTS.slow, () => C.bot(0.5)]) play(make(), { seed: 21 }, (t) => { if (t.tick % 200 === 0) sound(t); });
  const calm = C.create({ seed: 1, options: { setsAt: 1200 } }); C.step(calm, { x: 6, v: 450, down: true }); while (!calm.over) C.step(calm, {}); sound(calm);
});

test('what a picture reads: four bytes a cell, dark only where all that lies there is wet, no dark rim', () => {
  const s = at('patches', 3), b = C.fields(s), n = GRID.columns * GRID.rows, byte = (x, v, k) => b[4 * (Math.floor((v - GRID.v0) / GRID.cell) * GRID.columns + Math.floor((x - GRID.x0) / GRID.cell)) + k]; assert.equal(b.length, 4 * n); assert.equal(C.fields(s, b), b);
  assert.ok(byte(6, 450, 1) > 0.85 * 255 - 1); assert.ok(byte(100, 172, 1) < 0.6 * 255); assert.equal(byte(6, 450, 3), 255); assert.equal(byte(280, 540, 3), 128); assert.equal(byte(480, 300, 3), 0); assert.ok(byte(480, 300, 1) > 100);
  const d = C.driest(s); assert.ok(d && Math.abs(Math.abs(d.x) - 100) < 90 && Math.abs(d.v - 172) < 90); assert.equal(C.driest(at('cloth', 3)), null);
  assert.equal(C.line(s), C.SAY.patches); s.brush.load = 0; assert.equal(C.line(s), C.SAY.dip);
});

test('a step takes a small part of a picture\'s time', () => {
  const s = C.create({ seed: 1 }), b = C.bot(1), inputs = []; while (!s.over) { const i = b(s); inputs.push(i); C.step(s, i); }
  const t = C.create({ seed: 1 }), from = process.hrtime.bigint(); for (const i of inputs) C.step(t, i); const ms = Number(process.hrtime.bigint() - from) / 1e6; console.log(`steps a second: ${Math.round((inputs.length / ms) * 1000)} (${(ms / inputs.length).toFixed(3)} ms each)`); assert.ok(ms / inputs.length < 2);
});
