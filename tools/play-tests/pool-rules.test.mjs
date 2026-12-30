// The rules of 8-Ball and 9-Ball in Pool Sniper's play: one test for each foul and each ending. Run: node --test tools/play-tests/pool-rules.test.mjs
// The book: WPA Rules of Play, effective 2025-09-15; the numbers in brackets are its paragraphs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { advance as core_advance, ball, OFF, DOWN, TABLE } from '../../play/20270119/pool-physics.js';
import { facts, gather } from '../../play/20270119/pool-shots.js';
import { foulOf, left, referee, targets } from '../../play/20270119/pool-rules.js';
import * as core from '../../play/20270119/pool-core.js';

const table = (...gone) => Array.from({ length: 16 }, (unused, i) => ({ ...ball(i, 0, i / 10), ...(gone.includes(i) ? { mode: DOWN } : null) }));
const nineTable = (...gone) => table(10, 11, 12, 13, 14, 15, ...gone);
const eight = (more = {}) => ({ mode: 'eight', turn: 0, groups: [null, null], fouls: [0, 0], breaking: false, kitchen: false, ...more }), nine = (more = {}) => eight({ mode: 'nine', ...more });
const shot = (more) => ({ ...facts(), after: 1, crossed: true, ...more });
const call = (game, before, f) => referee(game, before.map((b) => ({ ...b, mode: f.potted.includes(b.id) ? DOWN : f.off.includes(b.id) ? OFF : b.mode })), f, targets(game, before));
const SOLID = { groups: ['solids', 'stripes'] }, STRIPE = { groups: ['stripes', 'solids'] };

/* ---------- who may be touched first ---------- */
test('8-Ball, open table: any ball but the 8 [4.4]', () => assert.deepEqual(targets(eight(), table()), [1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15]));
test('8-Ball, open table with a whole group gone: the 8 too [4.4]', () => assert.ok(targets(eight(), table(1, 2, 3, 4, 5, 6, 7)).includes(8)));
test('8-Ball: one\'s own group, then the 8', () => { assert.deepEqual(targets(eight(SOLID), table(3)), [1, 2, 4, 5, 6, 7]); assert.deepEqual(targets(eight({ ...SOLID, turn: 1 }), table(9, 10)), [11, 12, 13, 14, 15]); assert.deepEqual(targets(eight(SOLID), table(1, 2, 3, 4, 5, 6, 7)), [8]); });
test('9-Ball: the lowest number on the table [5.7]', () => { assert.deepEqual(targets(nine(), nineTable()), [1]); assert.deepEqual(targets(nine(), nineTable(1, 2, 4)), [3]); assert.deepEqual(targets(nine(), nineTable(1, 2, 3, 4, 5, 6, 7, 8)), [9]); });
/* ---------- fouls ---------- */
const foul = (game, before, f, name) => { const v = call(game, before, f); assert.equal(v.foul, name); assert.equal(v.over, null); assert.equal(v.keep, false); assert.equal(v.hand, 'table', 'ball in hand anywhere'); return v; };
test('foul: scratch, and the turn passes even if a ball went in [3.1]', () => { foul(eight(SOLID), table(), shot({ hit: 1, potted: [1], scratch: true }), 'scratch'); foul(nine(), nineTable(), shot({ hit: 1, potted: [1], scratch: true }), 'scratch'); });
test('foul: no ball hit [3.3]', () => { foul(eight(), table(), shot({}), 'none'); foul(nine(), nineTable(), shot({}), 'none'); });
test('foul: wrong ball first [3.2]', () => { foul(eight(SOLID), table(), shot({ hit: 9, potted: [1] }), 'wrong'); foul(eight(SOLID), table(), shot({ hit: 8 }), 'wrong'); foul(eight(), table(), shot({ hit: 8 }), 'wrong'); foul(nine(), nineTable(1), shot({ hit: 3 }), 'wrong'); });
test('foul: nothing goes in and nothing reaches a cushion after the touch [3.3]', () => { foul(eight(SOLID), table(), shot({ hit: 1, after: 0, rails: 2 }), 'rail'); foul(nine(), nineTable(), shot({ hit: 1, after: 0 }), 'rail'); assert.equal(call(eight(SOLID), table(), shot({ hit: 1, after: 0, potted: [1] })).foul, null); });
test('foul: an object ball leaves the table; only the 9 comes back [3.5, 4.7, 5.6]', () => { assert.deepEqual(foul(eight(SOLID), table(), shot({ hit: 1, off: [9] }), 'off').spot, []); assert.deepEqual(foul(nine(), nineTable(), shot({ hit: 1, off: [4] }), 'off').spot, []); assert.deepEqual(foul(nine(), nineTable(), shot({ hit: 1, off: [9] }), 'off').spot, [9]); });
test('foul: from behind the head string without coming over it [3.11]', () => { foul(eight({ kitchen: true }), table(), shot({ hit: 1, crossed: false }), 'line'); assert.equal(call(eight({ kitchen: true }), table(), shot({ hit: 1 })).foul, null); });
/* ---------- the break ---------- */
test('8-Ball break: a ball in and the breaker goes on, the table stays open [4.3 c]', () => { const v = call(eight({ breaking: true, kitchen: true }), table(), shot({ hit: 3, potted: [3, 4] })); assert.deepEqual([v.foul, v.keep, v.groups, v.over], [null, true, null, null]); });
test('8-Ball break: nothing in passes the turn; fewer than four balls at a cushion is a soft break, played on from where it lies [4.3 d]', () => { const v = (n) => call(eight({ breaking: true, kitchen: true }), table(), shot({ hit: 3, railed: [1, 2, 3, 4].slice(0, n) })); assert.deepEqual([v(4).soft, v(4).keep, v(4).foul], [false, false, null]); assert.deepEqual([v(3).soft, v(3).keep, v(3).foul, v(3).hand], [true, false, null, null]); });
test('8-Ball break: the 8 in comes back and the breaker goes on [4.3 e]; with a foul it comes back too, and nobody has lost [4.3 f]', () => { const v = call(eight({ breaking: true, kitchen: true }), table(), shot({ hit: 3, potted: [8] })); assert.deepEqual([v.over, v.spot, v.keep], [null, [8], true]); const w = call(eight({ breaking: true, kitchen: true }), table(), shot({ hit: 3, potted: [8], scratch: true })); assert.deepEqual([w.over, w.spot, w.keep, w.hand], [null, [8], false, 'line']); });
test('8-Ball break: a scratch gives the ball in hand behind the head string only [4.3 h]', () => assert.equal(call(eight({ breaking: true, kitchen: true }), table(), shot({ hit: 3, potted: [2], scratch: true })).hand, 'line'));
test('9-Ball break: the 1 first; a ball in or four at a cushion, else a foul [5.3 b]', () => { const b = { breaking: true, kitchen: true }; assert.equal(call(nine(b), nineTable(), shot({ hit: 2, potted: [2] })).foul, 'wrong'); assert.equal(call(nine(b), nineTable(), shot({ hit: 1, railed: [1, 2, 3] })).foul, 'soft'); assert.equal(call(nine(b), nineTable(), shot({ hit: 1, railed: [1, 2, 3, 4] })).foul, null); assert.equal(call(nine(b), nineTable(), shot({ hit: 1, potted: [5] })).keep, true); });
/* ---------- whose turn, whose balls ---------- */
test('8-Ball: the first ball down on an open table decides the groups [4.4]', () => { const v = call(eight(), table(), shot({ hit: 9, potted: [9] })); assert.deepEqual([v.groups, v.keep], [['stripes', 'solids'], true]); const w = call(eight({ turn: 1 }), table(), shot({ hit: 9, potted: [9, 2] })); assert.deepEqual(w.groups, ['solids', 'stripes']); assert.equal(call(eight(), table(), shot({ hit: 9, potted: [9], scratch: true })).groups, null, 'not on a foul'); });
test('8-Ball: a ball of one\'s own keeps the turn, only one of the other\'s passes it [4.5]', () => { assert.equal(call(eight(SOLID), table(), shot({ hit: 1, potted: [10, 1] })).keep, true); const v = call(eight(SOLID), table(), shot({ hit: 1, potted: [10] })); assert.deepEqual([v.keep, v.foul, v.hand], [false, null, null]); });
test('9-Ball: any ball after the right first touch keeps the turn; a miss passes it without ball in hand [5.5]', () => { assert.equal(call(nine(), nineTable(), shot({ hit: 1, potted: [6] })).keep, true); const v = call(nine(), nineTable(), shot({ hit: 1 })); assert.deepEqual([v.keep, v.foul, v.hand], [false, null, null]); });
/* ---------- the end ---------- */
const ends = (v, winner, why) => assert.deepEqual(v.over, { winner, why });
test('8-Ball won: the 8 after one\'s own group', () => { ends(call(eight(SOLID), table(1, 2, 3, 4, 5, 6, 7), shot({ hit: 8, potted: [8] })), 0, 'eight'); ends(call(eight({ ...SOLID, turn: 1 }), table(9, 10, 11, 12, 13, 14, 15), shot({ hit: 8, potted: [8] })), 1, 'eight'); });
test('8-Ball won: on a table still open, after a whole group is gone [4.4]', () => ends(call(eight(), table(1, 2, 3, 4, 5, 6, 7), shot({ hit: 8, potted: [8] })), 0, 'eight'));
test('8-Ball lost: the 8 before one\'s own group is gone, with its last ball too [4.8 b]', () => { ends(call(eight(SOLID), table(1), shot({ hit: 2, potted: [8] })), 1, 'early'); ends(call(eight(STRIPE), table(9, 10, 11, 12, 13, 14), shot({ hit: 15, potted: [15, 8] })), 1, 'early'); ends(call(eight(), table(), shot({ hit: 1, potted: [1, 8] })), 1, 'early'); });
test('8-Ball lost: the 8 with a foul [4.8 a]; a foul at the 8 that leaves it on the table loses nothing', () => { const last = table(1, 2, 3, 4, 5, 6, 7); ends(call(eight(SOLID), last, shot({ hit: 8, potted: [8], scratch: true })), 1, 'foul'); foul(eight(SOLID), last, shot({ hit: 8, scratch: true }), 'scratch'); });
test('8-Ball lost: the 8 leaves the table [4.8 d]', () => ends(call(eight(SOLID), table(1, 2, 3, 4, 5, 6, 7), shot({ hit: 8, off: [8] })), 1, 'off'));
test('9-Ball won: the 9 last, early off another ball, or on the break [5.5]', () => { ends(call(nine(), nineTable(1, 2, 3, 4, 5, 6, 7, 8), shot({ hit: 9, potted: [9] })), 0, 'nine'); ends(call(nine({ turn: 1 }), nineTable(1), shot({ hit: 2, potted: [9] })), 1, 'nine'); ends(call(nine({ breaking: true, kitchen: true }), nineTable(), shot({ hit: 1, potted: [9] })), 0, 'nine'); });
test('9-Ball: the 9 on a foul comes back [5.6]', () => assert.deepEqual(foul(nine(), nineTable(), shot({ hit: 3, potted: [9] }), 'wrong').spot, [9]));
test('9-Ball lost: three fouls in a row [3.13]; 8-Ball knows no such rule', () => { ends(call(nine({ fouls: [2, 0] }), nineTable(), shot({ hit: 3 })), 1, 'fouls'); foul(nine({ fouls: [1, 2] }), nineTable(), shot({ hit: 3 }), 'wrong'); foul(eight({ fouls: [5, 0], ...SOLID }), table(), shot({ hit: 9 }), 'wrong'); });

/* ---------- on the real table ---------- */
test('what the physics reports becomes the facts: first touch, cushions before and after, who reached one, the head string', () => {
  const f = gather(facts(), [{ type: 'cushion', ball: 0 }, { type: 'ball', a: 0, b: 4, x: TABLE.headString + 0.2 }, { type: 'ball', a: 4, b: 5, x: 0 }, { type: 'cushion', ball: 5 }, { type: 'cushion', ball: 5 }, { type: 'cushion', ball: 0 }, { type: 'pot', ball: 4 }]);
  assert.deepEqual([f.hit, f.rails, f.after, f.railed, f.crossed, f.potted, f.scratch], [4, 1, 3, [5], true, [4], false]); assert.equal(foulOf(eight(), f, [4]), null);
});
const until = (s, phase, input = {}) => { for (let n = 0; s.phase !== phase && !core.result(s) && n < 6000; n++) core.step(s, typeof input === 'function' ? input(s) : input); return s; };
const lay = (mode, places, more = {}) => { const s = core.create({ seed: 4, options: { mode, rival: 'two' } }); until(s, 'aim'); for (const b of s.balls) { const at = places[b.id]; if (at) [b.x, b.y] = at; else b.mode = DOWN; } Object.assign(s, { breaking: false, kitchen: false, inHand: false }, more); s.may = targets(s, s.balls); return s; };
const fire = (s, at, power = 0.45, tip = [0, 0]) => { const c = s.balls[0], heard = [], aim = typeof at === 'number' ? at : Math.atan2(at[1] - c.y, at[0] - c.x); until(s, 'set', (x) => { heard.push(...x.events); return { aim, power, tip, shoot: x.phase === 'aim' }; }); heard.push(...s.events); return heard; };
test('played: a solid down on an open table gives solids and another shot; the next miss passes the turn', () => {
  const s = lay('eight', { 0: [0.7, 0.1], 1: [0.95, 0.335], 2: [-0.5, 0.2], 9: [-0.8, -0.3], 8: [0, -0.4] }), heard = fire(s, [0.95, 0.335]); assert.deepEqual(s.groups, ['solids', 'stripes']); assert.equal(s.turn, 0); assert.deepEqual(s.may, [2]); assert.ok(heard.some((e) => e.type === 'groups' && e.own === 'solids') && heard.some((e) => e.type === 'turn' && e.keep));
  assert.ok(Math.abs(Math.atan2(0.2 - s.balls[0].y, -0.5 - s.balls[0].x) - s.aim) < 1e-9, 'the launcher stands ready toward a ball that may be hit'); until(s, 'aim'); fire(s, s.aim + 0.03, 0.7); assert.equal(s.turn, 1); assert.deepEqual(s.turns, [1, 1]);
});
test('played: the wrong ball first, and the other places the cue ball where they like', () => {
  const s = lay('eight', { 0: [0, 0], 9: [0.3, 0], 1: [-0.5, 0.2], 8: [0, -0.4] }, SOLID), heard = fire(s, [0.3, 0]); assert.ok(heard.some((e) => e.type === 'note' && e.code === 'wrong')); assert.equal(s.turn, 1); assert.ok(s.inHand && !s.kitchen); core.step(s, { place: [0.9, 0.3] }); assert.deepEqual([s.balls[0].x, s.balls[0].y], [0.9, 0.3]); assert.deepEqual(s.may, [9]);
});
test('played: a scratch brings the cue ball back, in hand for the other', () => { const s = lay('nine', { 0: [1.0, 0.4], 1: [-0.5, 0], 9: [0, 0.2] }); fire(s, Math.atan2(TABLE.halfWidth - 0.4, TABLE.halfLength - 1.0), 0.4); assert.equal(s.turn, 1); assert.ok(s.inHand); assert.equal(s.balls[0].mode < 2, true); assert.deepEqual(s.fouls, [1, 0]); });
test('played: the 9 off the 1 wins at once', () => { const s = lay('nine', { 0: [0.55, -0.03], 1: [0.8, 0.205], 5: [-1, 0], 9: [0.95, 0.346] }); fire(s, [0.8, 0.205], 0.5); const r = core.result(s); assert.ok(r, s.note?.code); assert.deepEqual([r.winner, r.why], [0, 'nine']); assert.equal(r.score, undefined, 'two players keep no best'); });
test('played: hidden from the lowest ball the autopilot looks for a way over a cushion', () => {
  let fair = 0; for (let k = 0; k < 6; k++) { const s = lay('nine', { 0: [0, 0.05 * k - 0.1], 1: [0.5, 0.05 * k - 0.1], 5: [0.2, 0.05 * k - 0.1], 6: [0.2, 0.05 * k - 0.042], 7: [0.2, 0.05 * k - 0.158], 9: [-0.9, 0.4] }), hand = core.bot(1); s.seed = k; let hit = -2; for (let n = 0; n < 6000 && s.phase !== 'set' && !core.result(s); n++) { core.step(s, hand(s)); hit = s.facts.hit; if (hit > 0) break; } fair += hit === 1 ? 1 : 0; } assert.ok(fair >= 5, `${fair} of 6`);
});
test('a rack comes to an end, whoever plays, and the count of what is left is right', () => { assert.equal(left(table(1, 2, 9), 'solids'), 5); for (const mode of ['eight', 'nine']) for (const rival of ['computer', 'two']) { const s = core.create({ seed: 31, options: { mode, rival } }), hand = core.bot(0.5); for (let n = 0; n < 120 * 900 && !core.result(s); n++) core.step(s, hand(s)); const r = core.result(s); assert.ok(r); assert.equal(r.ok, rival === 'two' || r.winner === 0); } });
test('a ball that hops over a pocket\'s hole does not stop the clock (it once took 20,000 rounds a step)', () => { const b = { ...ball(9, 1.2367, 0.6251), mode: 4, z: 0.0634, vx: 0.05, vy: 0.02, vz: 0.39 }; const own = [b], t = performance.now(); for (let k = 0; k < 60; k++) core_advance(own, 1 / 40); assert.ok(performance.now() - t < 50); });
