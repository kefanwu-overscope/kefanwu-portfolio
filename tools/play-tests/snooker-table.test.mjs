// Pool Sniper, snooker: the table, its pockets, cushions and cloth. Run: node --test tools/play-tests/snooker-table.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { advance, ball, BALL, BLACK, BLUE, BROWN, CLOTH, COLOURS, CUSHIONS, GREEN, nameOf, PINK, POCKETS, SNOOKER, SPOTS, TABLE, TIPS, worth, YELLOW } from '../../play/20270119/snooker-table-data.js';

const R = BALL.radius, near = (a, b, most, text) => assert.ok(Math.abs(a - b) <= most, `${text ?? ''} ${a} is not ${b} within ${most}`);
// a rolling ball on its way to pocket k: `turn` off the straight way in, `off` beside the middle of the mouth; is it down in the end?
function goes(k, turn, v, off, from = 0.45) {
  const p = POCKETS[k], a = Math.atan2(p.oy, p.ox) + turn, c = Math.cos(a), s = Math.sin(a), b = ball(1, p.mouth[0] - c * from - s * off, p.mouth[1] - s * from + c * off);
  if (Math.abs(b.x) > TABLE.halfLength - R || Math.abs(b.y) > TABLE.halfWidth - R) return null; b.vx = c * v; b.vy = s * v; b.wx = -b.vy / R; b.wy = b.vx / R; b.mode = 2;
  for (let t = 0; t < 4 && b.mode < 5; t += 0.05) advance([b], 0.05); return b.mode === 5 || b.mode === 6;
}

test('sizes from the book: 11 ft 8 1/2 in by 5 ft 10 in, 52.5 mm balls, the baulk-line at 29 in, the D of 11 1/2 in', () => {
  near(2 * TABLE.halfLength, 3.569, 1e-9); near(2 * TABLE.halfWidth, 1.778, 1e-9); near(2 * R, 0.0525, 1e-9); near(TABLE.baulk + TABLE.halfLength, 0.737, 1e-9); near(TABLE.d, 0.292, 1e-9);
});
test('the colours stand where the book puts them; seen from the baulk end the yellow is on the right', () => {
  assert.deepEqual([YELLOW, GREEN, BROWN, BLUE, PINK, BLACK].map(worth), [2, 3, 4, 5, 6, 7]); assert.deepEqual(COLOURS.map(nameOf), ['Yellow', 'Green', 'Brown', 'Blue', 'Pink', 'Black']); assert.equal(worth(3), 1); assert.equal(nameOf(15), 'Red');
  assert.deepEqual([...SPOTS[BLUE]], [0, 0]); near(SPOTS[YELLOW][1], -0.292, 1e-9); near(SPOTS[GREEN][1], 0.292, 1e-9); near(SPOTS[BROWN][1], 0, 1e-9); for (const id of [YELLOW, GREEN, BROWN]) near(SPOTS[id][0], TABLE.baulk, 1e-9);
  near(SPOTS[PINK][0], TABLE.halfLength / 2, 1e-9); near(TABLE.halfLength - SPOTS[BLACK][0], 0.324, 1e-9);
});
test('the table is closed: every cushion ends in a round corner, every corner in a jaw', () => {
  assert.equal(TIPS.length, 12); assert.equal(CUSHIONS.filter((c) => c.kind === 'jaw').length, 12); assert.equal(CUSHIONS.filter((c) => c.kind === 'nose').length, 6);
  for (const c of CUSHIONS) for (const [x, y] of c.kind === 'nose' ? [[c.ax, c.ay], [c.bx, c.by]] : [[c.ax, c.ay]]) assert.ok(TIPS.some((t) => Math.abs(Math.hypot(t.x - x, t.y - y) - t.round) < 1e-9), `an end of a ${c.kind} hangs in the air`);
});
test('a ball that rolls straight in drops, and one far beside does not', () => { for (let k = 0; k < 6; k++) for (const v of [0.8, 2.5, 5]) { assert.ok(goes(k, 0, v, 0), `pocket ${k} at ${v}`); assert.ok(!goes(k, 0, v, 0.055), `pocket ${k} at ${v}, 55 mm beside`); } });
test('a ball that touches the jaw rattles out at pace and drops when it is slow', () => {
  const n = (v) => { let down = 0; for (let o = -60; o <= 60; o += 1) down += goes(2, 35 * Math.PI / 180, v, o / 1000) ? 1 : 0; return down; }, slow = n(0.8), fast = n(2.5); assert.ok(fast <= slow - 3, `slow ${slow} mm, fast ${fast} mm`);
  assert.ok(goes(2, 0, 3, 0.024) && !goes(2, 0, 3, 0.030)); // straight in: a touch of the jaw at 24 mm still goes, 30 mm does not
});
test('along the cushion: tight to it a ball runs into the corner, 15 mm off it does not', () => {
  const run = (gap, v) => { const b = ball(1, 1.0, TABLE.halfWidth - R - gap); b.vx = v; b.wy = v / R; b.mode = 2; for (let t = 0; t < 4 && b.mode < 5; t += 0.05) advance([b], 0.05); return b.mode >= 5; };
  for (const v of [1, 2, 4]) { assert.ok(run(0.0005, v), `tight, ${v}`); assert.ok(!run(0.015, v), `15 mm off, ${v}`); }
});
test('the cushion gives a rolling ball back what was measured on a snooker table', () => { // Mathavan, Jackson and Parkin 2009, fig. 8: y = -0.0877 x2 + 1.131 x - 0.0953
  for (const v of [1, 1.5, 2, 2.5, 3, 3.5]) { const b = ball(1, TABLE.halfLength - R - 0.0001, 0.4); b.vx = v; b.wy = v / R; b.mode = 2; let back = 0; for (let t = 0; t < 1 && !back; t += 1e-4) { advance([b], 1e-4); if (b.vx < 0) back = -b.vx; } near(back / v, (-0.0877 * v * v + 1.131 * v - 0.0953) / v, 0.025, `${v} m/s:`); }
});
test('the cloth: a slow ball rolls out as far, and as long, as the measured drag says', () => {
  assert.ok(CLOTH.roll >= 0.0127 && CLOTH.roll <= 0.0129); const b = ball(1, -1.6, 0.3); b.vx = 0.8; b.wy = 0.8 / R; b.mode = 2; let t = 0; while (b.mode === 2 && t < 20) { advance([b], 0.05); t += 0.05; } near(b.x + 1.6, 0.64 / (2 * CLOTH.roll * 9.81), 0.02); near(t, 0.8 / (CLOTH.roll * 9.81), 0.1);
});
test('no energy comes from nowhere: a hard shot into six reds and the colours', () => {
  const balls = [ball(0, TABLE.baulk, 0.15), ...COLOURS.map((id) => ball(id, ...SPOTS[id]))]; let id = 1; for (let row = 0; row < 3; row++) for (let i = 0; i <= row; i++) balls.push(ball(id++, SPOTS[PINK][0] + 2 * R + 0.001 + row * R * 1.74, (i - row / 2) * (2 * R + 1e-4)));
  SNOOKER.strike(balls[0], -0.07, 0.2, 0.3, 1); const all = () => balls.reduce((sum, b) => sum + (b.mode < 5 ? SNOOKER.energy(b) : 0), 0); let last = all(); for (let t = 0; t < 12; t += 1 / 60) { advance(balls, 1 / 60); const e = all(); assert.ok(e <= last + 1e-6, `${e} after ${last} at ${t}`); last = e; }
  assert.ok(balls.every((b) => b.mode >= 5 || (Math.abs(b.x) < TABLE.halfLength + 0.1 && Math.abs(b.y) < TABLE.halfWidth + 0.1)));
});
