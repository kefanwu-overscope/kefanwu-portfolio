// Pool Sniper, snooker: the rules, each foul and each case of a spotted ball. Run: node --test tools/play-tests/snooker-rules.test.mjs
// The numbers in brackets are sections and rules of the WPBSA's book, 2024-25.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { hidden, inTheD, missed, onBalls, onWord, open, price, reds, referee, remaining, RIVAL_NAME, short, snookered, spotting, targets, touching, TOUCHING, whyOf } from '../../play/20270203/snooker-rules.js';
import { ball, BALL, BLACK, BLUE, BROWN, COLOURS, GREEN, PINK, SPOTS, TABLE, YELLOW } from '../../play/20270203/snooker-table-data.js';

const R = BALL.radius, D = 2 * R, FAR = [[1.2, 0.7], [1.3, 0.7], [1.4, 0.7], [1.5, 0.7], [1.2, -0.7], [1.3, -0.7]];
const table = (n = 3, cue = [-1.4, 0.5], but = []) => [ball(0, ...cue), ...FAR.slice(0, n).map((p, i) => ball(i + 1, ...p)), ...COLOURS.filter((id) => !but.includes(id)).map((id) => ball(id, ...SPOTS[id]))];
const game = (on = 'red', more = {}) => ({ turn: 0, points: [0, 0], on, free: false, last: false, ...more });
const gone = (balls, ids) => { for (const b of balls) if (ids.includes(b.id)) b.mode = 6; return balls; };
const shot = (hit, more = {}) => ({ slipped: false, hit, rails: 0, after: 0, railed: [], crossed: false, potted: [], off: [], scratch: false, push: null, ...more });
const play = (g, hit, more = {}, named = null, n = 3, but = []) => referee(g, gone(table(n, undefined, but), [...(more.potted ?? []), ...(more.off ?? []), ...(more.scratch ? [0] : [])]), shot(hit, more), named);
const foul = (v, points, code) => { assert.equal(v.foul?.points, points); assert.equal(v.foul.code, code); assert.equal(v.made, 0); assert.equal(v.keep, false); };

test('a red counts one and brings a colour, a colour its worth and a red again, and it is spotted [3.3]', () => {
  let v = play(game('red'), 1, { potted: [1] }); assert.deepEqual([v.foul, v.made, v.keep, v.on, v.spot], [null, 1, true, 'colour', []]);
  v = play(game('colour'), BLACK, { potted: [BLACK] }, BLACK); assert.deepEqual([v.foul, v.made, v.keep, v.on, v.spot], [null, 7, true, 'red', [BLACK]]);
  v = play(game('red'), 1, { potted: [1, 2] }); assert.deepEqual([v.foul, v.made, v.on], [null, 2, 'colour']); // two reds in one stroke both count [3.3 e]
  v = play(game('red'), 1); assert.deepEqual([v.foul, v.made, v.keep, v.on], [null, 0, false, 'red']);
  v = play(game('colour'), BLUE, {}, BLUE); assert.deepEqual([v.foul, v.made, v.keep, v.on], [null, 0, false, 'red']);
});
test('the last red still brings any colour, that colour comes back, then the colours go in order [3.3 g, h]', () => {
  let v = play(game('red'), 1, { potted: [1] }, null, 1); assert.equal(v.on, 'colour'); v = play(game('colour'), PINK, { potted: [PINK] }, PINK, 0); assert.deepEqual([v.made, v.on, v.spot], [6, YELLOW, [PINK]]);
  v = play(game('colour'), PINK, {}, PINK, 0); assert.deepEqual([v.keep, v.on], [false, YELLOW]);
  let but = []; for (const [k, id] of COLOURS.entries()) { v = play(game(id), id, { potted: [id] }, null, 0, but); assert.equal(v.foul, null); assert.equal(v.made, k + 2); assert.deepEqual(v.spot, []); if (id < BLACK) assert.equal(v.on, id + 1); but = [...but, id]; }
  assert.deepEqual(v.over, { winner: 0, why: 'black' });
});
test('fouls count 4 to 7: the ball on or the ball concerned, whichever is worth more, and only the dearest one [3.10, 3.11]', () => {
  foul(play(game('red'), -1), 4, 'none'); foul(play(game('red'), YELLOW), 4, 'wrong'); foul(play(game('red'), BLUE), 5, 'wrong'); foul(play(game('red'), BLACK), 7, 'wrong');
  foul(play(game('red'), 1, { scratch: true }), 4, 'scratch'); foul(play(game('red'), 1, { potted: [PINK] }), 6, 'potted'); foul(play(game('red'), 1, { potted: [1, PINK] }), 6, 'potted'); // (the red does not count [3.10 c])
  foul(play(game('colour'), -1, {}, BLACK), 7, 'none'); foul(play(game('colour'), YELLOW, {}, BLUE), 5, 'wrong'); foul(play(game('colour'), 1, {}, YELLOW), 4, 'wrong'); foul(play(game('colour'), BLACK, {}, YELLOW), 7, 'wrong'); foul(play(game('colour'), BLUE, { potted: [1] }, BLUE), 5, 'potted');
  foul(play(game('red'), 1, { off: [BLUE] }), 5, 'off'); foul(play(game('red'), 1, { off: [1] }), 4, 'off'); foul(play(game('red'), 1, { push: PINK }), 6, 'push');
  foul(play(game(YELLOW), GREEN, {}, null, 0), 4, 'wrong'); foul(play(game(PINK), BLACK, {}, null, 0, [YELLOW, GREEN, BROWN, BLUE]), 7, 'wrong'); foul(play(game(PINK), PINK, { scratch: true, potted: [PINK] }, null, 0, [YELLOW, GREEN, BROWN, BLUE]), 6, 'scratch');
  foul(play(game('red'), BLUE, { potted: [BLACK], scratch: true }), 7, 'potted'); foul(play(game('colour'), YELLOW, {}, null), 7, 'wrong'); // no colour named: 7 [3.11 d vi]
});
test('after a foul the right ball is on, reds stay down and colours come back [3.3, 3.10]', () => {
  let v = play(game('red'), 1, { potted: [1, BLUE] }); assert.deepEqual([v.on, v.spot], ['red', [BLUE]]); v = play(game('red'), 1, { potted: [1], scratch: true }, null, 1); assert.deepEqual([v.on, v.spot], [YELLOW, []]);
  v = play(game(GREEN), GREEN, { potted: [GREEN], scratch: true }, null, 0, [YELLOW]); assert.deepEqual([v.on, v.spot], [GREEN, [GREEN]]); v = play(game(YELLOW), YELLOW, { potted: [YELLOW, BLUE] }, null, 0); assert.deepEqual([v.on, v.spot.sort()], [YELLOW, [YELLOW, BLUE]]);
});
test('a free ball counts as the ball on, comes back, and the ball on may go in with it [3.12]', () => {
  const free = (on, more) => game(on, { free: true, ...more }); assert.equal(targets(free('red'), table(3)).length, 9); assert.equal(targets(game('red'), table(3)).length, 3);
  let v = play(free('red'), BLUE, { potted: [BLUE] }, BLUE); assert.deepEqual([v.foul, v.made, v.on, v.spot, v.free], [null, 1, 'colour', [BLUE], BLUE]);
  v = play(free('red'), BLUE, { potted: [1] }, BLUE); assert.deepEqual([v.foul, v.made, v.on, v.spot], [null, 1, 'colour', []]); v = play(free('red'), BLUE, { potted: [1, BLUE] }, BLUE); assert.deepEqual([v.foul, v.made, v.spot], [null, 2, [BLUE]]);
  v = play(free(YELLOW), GREEN, { potted: [GREEN] }, GREEN, 0); assert.deepEqual([v.foul, v.made, v.on, v.spot], [null, 2, YELLOW, [GREEN]]); v = play(free(YELLOW), GREEN, { potted: [GREEN, YELLOW] }, GREEN, 0); assert.deepEqual([v.foul, v.made, v.on, v.spot], [null, 2, GREEN, [GREEN]]);
  foul(play(free('red'), 1, {}, BLUE), 4, 'wrong'); foul(play(free('red'), -1, {}, BLUE), 4, 'none'); foul(play(free('red'), BLUE, { potted: [PINK] }, BLUE), 6, 'potted'); // the named ball has to be met first [3.12 b i]
  v = play(free('red'), 1, { potted: [1] }, 1); assert.deepEqual([v.foul, v.made, v.free, v.spot], [null, 1, null, []]); // the ball on may be played all the same
});
test('the points still on the table, and when one needs snookers', () => {
  const all = [...table(0), ...Array.from({ length: 15 }, (u, i) => ball(i + 1, 1, 0.01 * i))]; assert.equal(reds(all), 15); assert.equal(remaining(game('red'), all), 147); assert.equal(remaining(game('red'), table(6)), 75); assert.equal(remaining(game('colour'), table(2)), 7 + 16 + 27); assert.equal(remaining(game('colour'), table(0)), 34);
  assert.equal(remaining(game(YELLOW), table(0)), 27); assert.equal(remaining(game(PINK), table(0)), 13); assert.equal(remaining(game(BLACK), table(0)), 7);
  const g = game(PINK, { points: [20, 40] }); assert.equal(short(g, table(0), 0), 7); assert.equal(short(g, table(0), 1), 0); assert.deepEqual([price(game('red')), price(game('colour'), BLUE), price(game(BLACK))], [1, 5, 7]);
});
test('the black ends the frame; at equal scores it is spotted once more [3.4]', () => {
  const but = [YELLOW, GREEN, BROWN, BLUE, PINK], end = (points, hit, more, set = {}) => play(game(BLACK, { points, ...set }), hit, more, null, 0, but);
  assert.deepEqual(end([30, 36], BLACK, { potted: [BLACK] }).over, { winner: 0, why: 'black' }); assert.deepEqual(end([30, 40], BLACK, { potted: [BLACK] }).over, { winner: 1, why: 'black' }); assert.deepEqual(end([30, 25], -1, {}).over, { winner: 1, why: 'foul' }); assert.deepEqual(end([40, 25], -1, {}).over, { winner: 0, why: 'foul' });
  let v = end([30, 37], BLACK, { potted: [BLACK] }); assert.deepEqual([v.over, v.again, v.spot, v.on], [null, true, [BLACK], BLACK]); v = end([37, 30], BLACK, { scratch: true }); assert.equal(v.again, true); assert.equal(end([30, 36], BLACK, {}).over, null);
  assert.deepEqual(end([37, 37], BLACK, { potted: [BLACK] }, { last: true }).over, { winner: 0, why: 'black' }); assert.deepEqual(end([37, 37], BLACK, { potted: [BLACK], scratch: true }, { last: true }).over, { winner: 1, why: 'foul' });
});

// ---- spotting [3.7] ----
const lie = (...list) => list.map(([id, x, y]) => ball(id, x, y)), at = (out, id, [x, y]) => { assert.ok(Math.abs(out[id][0] - x) < 1e-9 && Math.abs(out[id][1] - y) < 1e-9, `${id} went to ${out[id]}`); };
const apart = (balls, out) => { const all = [...balls.map((b) => [b.x, b.y]), ...Object.values(out)]; for (let i = 0; i < all.length; i++) for (let k = 0; k < i; k++) assert.ok(Math.hypot(all[i][0] - all[k][0], all[i][1] - all[k][1]) > D, 'two balls touch'); };
test('a colour goes to its own spot; if that is taken to the highest free one, the dearest colour first', () => {
  at(spotting(lie([0, -1, 0]), [BLUE]), BLUE, SPOTS[BLUE]); let balls = lie([0, ...SPOTS[BLUE]]); at(spotting(balls, [BLUE]), BLUE, SPOTS[BLACK]); balls = lie([1, ...SPOTS[BLUE]], [BLACK, ...SPOTS[BLACK]]); at(spotting(balls, [BLUE]), BLUE, SPOTS[PINK]);
  balls = lie([1, SPOTS[BLUE][0] + 0.02, 0.02], [2, ...SPOTS[GREEN]]); let out = spotting(balls, [GREEN, BLUE]); at(out, BLUE, SPOTS[BLACK]); at(out, GREEN, SPOTS[PINK]); apart(balls, out);
  balls = lie([1, ...SPOTS[BLUE]]); out = spotting(balls, [BLUE, PINK]); at(out, PINK, SPOTS[PINK]); at(out, BLUE, SPOTS[BLACK]); // a colour whose own spot is free is not pushed off it by another
});
test('with every spot taken a colour lies as near its own as it can, towards the top cushion, or the other way where there is no room', () => {
  const all = COLOURS.map((id, i) => [i + 1, ...SPOTS[id]]), balls = lie(...all); let out = spotting(balls, [YELLOW]); assert.equal(out[YELLOW][1], SPOTS[YELLOW][1]); assert.ok(out[YELLOW][0] - SPOTS[YELLOW][0] > D && out[YELLOW][0] - SPOTS[YELLOW][0] < D + 0.001); apart(balls, out);
  out = spotting(balls, [BLACK, PINK]); for (const id of [BLACK, PINK]) { assert.equal(out[id][1], 0); assert.ok(out[id][0] > SPOTS[id][0] && out[id][0] < SPOTS[id][0] + D + 0.001); } apart(balls, out);
  const full = lie(...all, ...[1, 2, 3, 4, 5].map((k) => [k + 6, SPOTS[BLACK][0] + k * (D + 0.001), 0])); out = spotting(full, [BLACK]); assert.ok(out[BLACK][0] < SPOTS[BLACK][0] && out[BLACK][0] > SPOTS[BLACK][0] - D - 0.001 && out[BLACK][1] === 0); apart(full, out); // no room behind the black: before it, on the middle line
  const beside = lie(...all, [9, SPOTS[YELLOW][0] + D + 0.02, SPOTS[YELLOW][1] + 0.03]); out = spotting(beside, [YELLOW]); assert.equal(out[YELLOW][1], SPOTS[YELLOW][1]); assert.ok(out[YELLOW][0] > SPOTS[YELLOW][0] + D); apart(beside, out);
});

// ---- snookered, touching, in the D ----
test('snookered means that no ball on can be hit at both its edges in a straight line [2.17]', () => {
  const wall = (x) => [ball(0, 0, 0), ball(1, 1, 0), ball(BLUE, 0.5, x)]; assert.equal(snookered(wall(0), [1]), true); assert.equal(snookered(wall(D * 0.6), [1]), true); assert.equal(snookered(wall(-D * 1.4), [1]), true); assert.equal(snookered(wall(D * 1.6), [1]), false); assert.equal(snookered(wall(0.3), [1]), false);
  const two = [ball(0, 0, 0), ball(1, 1, 0), ball(2, 0, 0.6), ball(BLUE, 0.5, 0)]; assert.equal(snookered(two, [1, 2]), false); // the other red is free
  const own = [ball(0, 0, 0), ball(1, 1, 0), ball(2, 0.5, 0.01)]; assert.equal(snookered(own, [1, 2]), false); // a ball on is no hindrance
  const behind = [ball(0, 0, 0), ball(1, 1, 0), ball(BLUE, 1 + D + 0.001, 0)]; assert.equal(snookered(behind, [1]), false); // a ball behind it does not count
});
test('from the D one is snookered only if one is from every place in it [2.17 e]', () => {
  const balls = [ball(0, 0, 0), ball(1, 1, 0), ball(BLUE, -0.2, 0)]; balls[0].mode = 7; assert.equal(snookered(balls, [1], true), false); const ring = [ball(0, 0, 0), ball(1, 1.6, 0.8), ...[-2, -1, 0, 1, 2].map((k, i) => ball(16 + i, 1.6 - 0.09 + Math.abs(k) * 0.004, 0.8 - 0.05 + k * 0.05))]; ring[0].mode = 7; assert.equal(snookered(ring, [1], true), true);
  assert.ok(inTheD(TABLE.baulk, 0.29) && inTheD(TABLE.baulk - 0.29, 0) && !inTheD(TABLE.baulk + 0.01, 0) && !inTheD(TABLE.baulk - 0.25, 0.2));
});
test('a ball that lies against the cue ball is found', () => { assert.equal(touching([ball(0, 0, 0), ball(3, D + TOUCHING / 2, 0)]), 3); assert.equal(touching([ball(0, 0, 0), ball(3, D + 2 * TOUCHING, 0)]), null); });
test('after a free ball the other one may not be snookered behind it, but for the last two balls [3.12 b ii]', () => {
  const next = { ...game('red'), turn: 1 }, balls = [ball(0, 0, 0), ball(1, 1, 0), ball(BLUE, 0.5, 0), ball(PINK, 0, 0.5)], v = { foul: null, pots: 0, free: BLUE };
  assert.deepEqual(hidden(game('red', { free: true }), balls, v, BLUE, next), { code: 'behind', points: 4, ball: BLUE }); assert.equal(hidden(game('red', { free: true }), balls, { ...v, pots: 1 }, BLUE, next), null);
  const last = [ball(0, 0, 0), ball(PINK, 1, 0), ball(BLACK, 0.5, 0)]; assert.equal(hidden(game(PINK, { free: true }), last, { ...v, free: BLACK }, BLACK, { ...game(PINK), turn: 1 }), null);
  const other = [ball(0, 0, 0), ball(1, 1, 0), ball(BLUE, 0.5, 0), ball(PINK, 0.8, 0)]; assert.equal(hidden(game('red', { free: true }), other, v, BLUE, next), null); // the pink alone hides it too
});
test('with six reds nor behind the colour that was named after a red [3.19 d]', () => {
  const next = { ...game('red'), turn: 1 }, balls = [ball(0, 0, 0), ball(1, 1, 0), ball(BLUE, 0.5, 0)], v = { foul: null, pots: 0, free: null }; assert.deepEqual(hidden(game('colour'), balls, v, BLUE, next, true), { code: 'behind', points: 5, ball: BLUE }); assert.equal(hidden(game('colour'), balls, v, BLUE, next, false), null);
});
test('a miss: a part of a ball on lay open and was not hit first, and nobody needs snookers [3.14]', () => {
  const before = table(3, [0.6, 0.7]), g = game('red'), after = { game: g, balls: before }; assert.equal(open(before, [1, 2, 3]), true); assert.equal(missed(g, before, { code: 'none' }, after), true); assert.equal(missed(g, before, { code: 'scratch' }, after), false);
  const lost = { ...g, points: [0, 90] }; assert.equal(missed(lost, before, { code: 'none' }, { game: lost, balls: before }), false);
  const hid = [ball(0, 0, 0), ball(1, 1, 0), ball(BLUE, 0.15, 0), ball(PINK, 0.15, D * 1.02), ball(BROWN, 0.15, -D * 1.02)]; assert.equal(open(hid, [1]), false); assert.equal(missed(g, hid, { code: 'none' }, { game: g, balls: hid }), false);
});
test('the words: short, English, and the name of the one across the table stands in one place', () => {
  assert.equal(whyOf({ code: 'wrong', ball: BLUE }), 'Hit the blue first'); assert.equal(whyOf({ code: 'potted', ball: BLACK }), 'Black went in'); assert.equal(whyOf({ code: 'none' }), 'Hit nothing'); assert.deepEqual(['red', 'colour', BROWN].map(onWord), ['Red', 'Any colour', 'Brown']); assert.deepEqual(onBalls(game(GREEN), table(0)), [GREEN]);
  const dir = new URL('../../play/20270203/', import.meta.url), last = RIVAL_NAME.split(' ').at(-1).split('\'').at(-1); let count = 0; for (const f of fs.readdirSync(dir)) if (/\.(js|css|json|html)$/.test(f)) count += fs.readFileSync(new URL(f, dir), 'utf8').split(last).length - 1; assert.equal(count, 1);
});
