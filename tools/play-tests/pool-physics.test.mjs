// The balls against known answers. Run: node --test tools/play-tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import { advance, ball, BALL, CLOTH, collide, copy, CUE, CUSHION, CUSHIONS, energy, G, inPlay, playOut, POCKETS, pullOf, rebound, ROLL, rub, SLIDE, speedOf, still, strike, TABLE, TIPS } from '../../play/20270119/pool-physics.js';

const R = BALL.radius, M = BALL.mass, I = 0.4 * M * R * R, STEP = 1 / 120, deg = 180 / Math.PI;
const near = (a, b, tolerance, what = '') => assert.ok(Math.abs(a - b) <= tolerance, `${what} ${a} is not ${b} within ${tolerance}`);
const send = (b, vx, vy = 0, { roll = 0, wz = 0 } = {}) => { b.vx = vx; b.vy = vy; b.wx = -roll * vy / R; b.wy = roll * vx / R; b.wz = wz; b.mode = SLIDE; return b; }; // roll: 1 natural roll, 0 none, -1 as much back spin
const settle = (balls, dt = STEP, log = null, most = 60) => { let t = 0; do { advance(balls, dt, log); t += dt; } while (!still(balls) && t < most); return t; };
const seeded = (seed) => () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
const total = (balls) => balls.filter((b) => b.mode < 5).reduce((s, b) => s + energy(b), 0);
const rackOf = (random, loose = 0.0001) => { const out = [ball(0, TABLE.headString, 0.05)], far = 2 * R + loose; let id = 1; for (let r = 0; r < 5; r++) for (let i = 0; i <= r; i++) out.push(ball(id++, TABLE.footSpot + r * far * Math.sqrt(3) / 2 + (random() - 0.5) * loose / 2, (i - r / 2) * far + (random() - 0.5) * loose / 2)); return out; };

test('the table is a 9 ft one: 100 x 50 in, six pockets, mouths, cuts and nose height as set', () => {
  near(TABLE.halfLength * 2, 2.54, 1e-9); near(TABLE.halfWidth * 2, 1.27, 1e-9); assert.equal(POCKETS.length, 6); assert.equal(TIPS.length, 12); assert.equal(CUSHIONS.filter((c) => c.kind === 'nose').length, 6); assert.equal(CUSHIONS.filter((c) => c.kind === 'jaw').length, 12);
  const mouth = (p) => TIPS.map((t) => Math.hypot(t.x - p.mouth[0], t.y - p.mouth[1])).sort((a, b) => a - b).slice(0, 2).reduce((a, b) => a + b);
  for (const p of POCKETS) near(mouth(p), TABLE[p.kind].mouth, 1e-9, p.kind);
  near(CUSHION.height / (2 * R), 0.635, 1e-9);
  for (const c of CUSHIONS) assert.ok((0 - c.ax) * c.nx + (0 - c.ay) * c.ny > 0 || c.kind === 'jaw', 'a cushion faces the table');
});

test('a sliding ball ends up rolling at 5/7 of its speed, 12 v2 / (49 mu g) further on', () => {
  for (const v of [0.8, 2, 3]) { const b = send(ball(0, -1.2, 0.2), v); const t = 2 * v / (7 * CLOTH.slide * G); advance([b], t * (1 + 1e-9)); assert.equal(b.mode, ROLL); near(b.vx, 5 / 7 * v, 1e-6 * v); near(b.x + 1.2, 12 * v * v / (49 * CLOTH.slide * G), 1e-6); near(b.wy * R, b.vx, 1e-9); }
});
test('a rolling ball stops after v2 / (2 mu g)', () => { const b = send(ball(0, -1, 0), 0.5, 0, { roll: 1 }); settle([b]); near(b.x + 1, 0.25 / (2 * CLOTH.roll * G), 1e-6); });
test('a slide with side slip follows the same curve as a plain small-step sum', () => {
  const b = send(ball(0, -0.6, -0.2), 1.5, 0.4); b.wx = 60; b.wy = -50; const p = { x: b.x, y: b.y, vx: b.vx, vy: b.vy, wx: b.wx, wy: b.wy }; const h = 1e-6;
  for (let k = 0; k < 250000; k++) { const ux = p.vx - R * p.wy, uy = p.vy + R * p.wx, u = Math.hypot(ux, uy), fx = -CLOTH.slide * G * ux / u, fy = -CLOTH.slide * G * uy / u; p.vx += fx * h; p.vy += fy * h; p.wx += R * fy * M / I * h; p.wy -= R * fx * M / I * h; p.x += p.vx * h; p.y += p.vy * h; }
  advance([b], 0.25); assert.equal(b.mode, SLIDE); for (const k of ['x', 'y', 'vx', 'vy']) near(b[k], p[k], 2e-5, k); near(b.wx, p.wx, 1e-3); near(b.wy, p.wy, 1e-3);
});

test('two balls: momentum, angular momentum and energy, from any side and with any spin', () => {
  const r = seeded(4), spin = (b) => { b.wx = (r() - 0.5) * 300; b.wy = (r() - 0.5) * 300; b.wz = (r() - 0.5) * 300; b.vx = (r() - 0.5) * 8; b.vy = (r() - 0.5) * 8; b.vz = (r() - 0.5); return b; }; let hits = 0;
  for (let k = 0; k < 2000; k++) {
    const a = spin(ball(0, r(), r())), th = r() * 7, up = (r() - 0.5) * 0.3, b = spin(ball(1, a.x + 2 * R * Math.cos(th) * Math.cos(up), a.y + 2 * R * Math.sin(th) * Math.cos(up))); b.z = a.z + 2 * R * Math.sin(up);
    const sum = () => { const s = [0, 0, 0, 0, 0, 0]; for (const c of [a, b]) { s[0] += M * c.vx; s[1] += M * c.vy; s[2] += M * c.vz; s[3] += M * (c.y * c.vz - c.z * c.vy) + I * c.wx; s[4] += M * (c.z * c.vx - c.x * c.vz) + I * c.wy; s[5] += M * (c.x * c.vy - c.y * c.vx) + I * c.wz; } return s; };
    const before = sum(), e = energy(a) + energy(b); if (collide(a, b) > 0) hits++; sum().forEach((v, i) => near(v, before[i], 1e-10)); assert.ok(energy(a) + energy(b) <= e + 1e-10, 'energy grew');
  }
  assert.ok(hits > 800);
});
test('a full hit without spin passes on (1 + e)/2 of the speed', () => { const a = send(ball(0, 0, 0), 2), b = ball(1, 2 * R, 0); collide(a, b); near(b.vx, (1 + BALL.bounce), 1e-12); near(a.vx, 1 - BALL.bounce, 1e-12); });

// After a full hit the cue ball keeps (1 - e)/2 of its speed and nearly all of its spin; the cloth then turns 5/7 of the one plus 2/7 of the other into roll.
function afterFull(v, roll) {
  const cue = send(ball(0, -0.4, 0), v, 0, { roll }), one = ball(1, -0.4 + 2 * R + 1e-6, 0); let k = 0; while (one.vx === 0 && k++ < 100) advance([cue, one], 1e-6); one.mode = 6; settle([cue]);
  const left = v * (1 - BALL.bounce) / 2, slip = Math.abs(roll * v), rubbed = Math.min(rub(slip) * (1 + BALL.bounce) / 2 * v, slip / 7) * 2.5, spin = roll * v - Math.sign(roll) * rubbed, end = 5 / 7 * left + 2 / 7 * spin; // (speeds; spin as its surface speed)
  return { gone: cue.x + 0.4, want: Math.sign(end - left) * (end * end - left * left) / (2 * CLOTH.slide * G) * 1 + Math.sign(end) * end * end / (2 * CLOTH.roll * G) };
}
test('stop: no spin at the hit and the cue ball stays (it creeps on by a few centimetres, for e < 1)', () => { const { gone, want } = afterFull(2, 0); near(gone, want, 0.01); assert.ok(gone > 0 && gone < 0.03, `${gone}`); });
test('follow: rolling at the hit, it goes on by as much as the sums say', () => { const { gone, want } = afterFull(1.6, 1); near(gone, want, 0.03 * want); assert.ok(gone > 0.5, `${gone}`); });
test('draw: back spin at the hit, it comes back by as much as the sums say', () => { const { gone, want } = afterFull(1.6, -1); assert.ok(gone < -0.4, `${gone}`); near(gone, want, 0.05 * Math.abs(want)); });

const cutShot = (cut, v, roll, wz = 0) => { // the object ball's way is +x; the cue ball comes at `cut` degrees to it
  const a = cut / deg, d = 2 * R + 0.004, cue = send(ball(0, -2 * R - 0.004 * Math.cos(a), -0.004 * Math.sin(a)), v * Math.cos(a), v * Math.sin(a), { roll, wz }), one = ball(1, 0, 0), balls = [cue, one], log = [];
  while (!log.length && d) advance(balls, 1e-4, log); return { cue, one, balls, in: a };
};
test('stun: the two balls part at a right angle, less what a bounce of 0.95 and the rubbing take off', () => { for (const cut of [20, 30, 45, 60]) { const s = cutShot(cut, 3, 0), apart = Math.abs(Math.atan2(s.cue.vy, s.cue.vx) - Math.atan2(s.one.vy, s.one.vx)) * deg; assert.ok(apart > 82 && apart <= 90.5, `${cut}: ${apart}`); } });
test('the 30 degree rule: a rolling cue ball turns by about 30 to 34 degrees after a half-ball hit, and little less from a quarter to three quarters', () => {
  for (const [cut, low, high] of [[30, 30, 35], [Math.asin(0.25) * deg, 24, 32], [Math.asin(0.75) * deg, 26, 34]]) { const s = cutShot(cut, 2, 1); for (let k = 0; k < 4000 && (s.cue.mode !== ROLL || k < 50); k++) advance(s.balls, 1e-3); const turned = Math.abs(Math.atan2(s.cue.vy, s.cue.vx) - s.in) * deg; assert.ok(turned > low && turned < high, `cut ${cut.toFixed(0)}: ${turned}`); }
});
test('throw: a cut ball is dragged a little along with the cue ball, more when slow; outside side can cancel it', () => {
  const off = (v, wz) => { const s = cutShot(30, v, 0, wz); return Math.atan2(s.one.vy, s.one.vx) * deg; }; const slow = off(0.7, 0), fast = off(5, 0); assert.ok(slow > 2 && slow < 6.5, `${slow}`); assert.ok(fast > 0 && fast < slow, `${fast}`);
  const v = 1; near(off(v, -v * Math.sin(30 / deg) / R), 0, 0.2); near(off(v, v * Math.sin(30 / deg) / R), off(v, 0), 3); // the surfaces do not rub when the side's surface speed equals the cut's
});

const bank = (angle, v, wz, roll = 1) => { const b = send(ball(0, TABLE.halfLength - 0.1, 0), v * Math.cos(angle / deg), v * Math.sin(angle / deg), { roll, wz }), log = []; while (!log.length) advance([b], 1e-3, log); return b; };
test('a cushion: straight in comes straight back, slower; side turns it to its own side, both ways alike', () => {
  const plain = bank(0, 2, 0); near(plain.vy, 0, 1e-12); assert.ok(-plain.vx / 2 > 0.6 && -plain.vx / 2 < 0.9, `${plain.vx}`);
  const right = bank(0, 2, 60), left = bank(0, 2, -60); assert.ok(right.vy < -0.1, `${right.vy}`); near(left.vy, -right.vy, 1e-12); near(left.vx, right.vx, 1e-12); assert.ok(Math.abs(right.wz) < 60);
});
test('a cushion: running side opens the rebound, the other side closes it', () => {
  const out = (wz) => { const b = bank(45, 2, wz); return Math.atan2(b.vy, -b.vx) * deg; }; // from the cushion's square: 45 in
  assert.ok(out(-60) > out(0) + 5 && out(60) < out(0) - 1, `${out(-60)} ${out(0)} ${out(60)}`); assert.ok(out(0) > 30 && out(0) < 60);
});
test('a cushion: the nose above the middle keeps the ball down, energy never grows, and the sum of small pushes is fine enough', () => {
  const r = seeded(9), up = Math.sqrt(1 - 0.27 ** 2); for (let k = 0; k < 1500; k++) { const make = () => { const b = ball(0, 0, 0); return b; }, a = make(); Object.assign(a, { vx: r() * 6, vy: (r() - 0.5) * 6, wx: (r() - 0.5) * 300, wy: (r() - 0.5) * 300, wz: (r() - 0.5) * 300 }); const e = energy(a), b = { ...a }; rebound(a, -up, 0, -0.27); assert.ok(energy(a) <= e * (1 + 1e-9), `energy ${energy(a)} from ${e}`); assert.ok(a.vx <= 1e-9); if (k < 200) { rebound(b, -up, 0, -0.27, 1500); near(a.vx, b.vx, 0.03, 'vx'); near(a.vy, b.vy, 0.03, 'vy'); } }
});

test('the cue: 0.4 R above the middle the ball all but rolls at once; above and below, right and left spin the right way', () => {
  const hit = (side, up, power = 0.4, angle = 0) => { const b = ball(0, 0, 0); return { b, ...strike(b, angle, side, up, power) }; };
  const roll = hit(0, 0.4).b; near(roll.wy * R / roll.vx, 0.96, 0.04); // (1 by the textbook; the mass at the tip's end takes a few percent of the spin)
  assert.ok(hit(0, 0.5).b.wy * R > hit(0, 0.5).b.vx); assert.ok(hit(0, -0.4).b.wy < 0); assert.ok(hit(0.3, 0).b.wz > 0 && hit(-0.3, 0).b.wz < 0); near(hit(0, 0).b.wy, 0, 1e-12);
  near(hit(0, 0, 1).b.vx, CUE.fastest, 1e-9); assert.ok(hit(0, 0.5).b.vx < hit(0, 0).b.vx); // off the middle some of the push goes into spin
  const turned = hit(0.3, -0.2, 0.5, 1.1).b, flat = hit(0.3, -0.2, 0.5).b; near(turned.vx, flat.vx * Math.cos(1.1) - flat.vy * Math.sin(1.1), 1e-12); near(turned.wy, flat.wx * Math.sin(1.1) + flat.wy * Math.cos(1.1), 1e-9); near(turned.wz, flat.wz, 1e-12);
});
test('the cue: squirt is small and goes away from the side; past half a radius it slips off', () => {
  const b = ball(0, 0, 0); strike(b, 0, 0.5, 0, 0.5); const squirt = Math.atan2(b.vy, b.vx) * deg; assert.ok(squirt > 1.4 && squirt < 2.5, `${squirt}`); // (right side, off to the left)
  const c = ball(0, 0, 0), d = ball(0, 0, 0); assert.equal(strike(c, 0, 0, -0.5, 0.8).slipped, false); assert.equal(strike(d, 0, 0, -0.55, 0.8).slipped, true); assert.ok(d.vx < 0.5 * c.vx);
});
test('the power: straight with the pull, and the pull never shrinks as the power grows', () => { let last = -1; for (let p = 0; p <= 1.0001; p += 0.01) { assert.ok(pullOf(p) >= last); last = pullOf(p); near(speedOf(p), CUE.slowest + (CUE.fastest - CUE.slowest) * pullOf(p), 1e-12); } });
test('a level cue hardly lifts the ball', () => { let most = 0; for (let u = -0.5; u <= 0.5; u += 0.1) { const b = ball(0, -1, 0); strike(b, 0, 0, u, 1); for (let k = 0; k < 300; k++) { advance([b], 1 / 1000); most = Math.max(most, b.z - R); } } assert.ok(most > 0.0002 && most < 0.004, `${most}`); });

test('mirrored shots give mirrored results', () => {
  const r = seeded(21); for (let k = 0; k < 60; k++) {
    const one = [ball(0, -0.7 + 0.2 * r(), 0.3 * (r() - 0.5)), ball(1, 0.3 + 0.2 * r(), 0.4 * (r() - 0.5)), ball(2, 0.9, 0.7 * (r() - 0.5))], two = one.map((b) => ball(b.id, b.x, -b.y)), shot = { aim: 0.5 * (r() - 0.5), tip: [0.6 * (r() - 0.5), 0.6 * (r() - 0.5)], power: 0.2 + 0.3 * r() };
    const a = playOut(one, shot, { most: 3 }).balls, b = playOut(two, { ...shot, aim: -shot.aim, tip: [-shot.tip[0], shot.tip[1]] }, { most: 3 }).balls; a.forEach((p, i) => { assert.equal(p.mode, b[i].mode); near(p.x, b[i].x, 1e-6); near(p.y, -b[i].y, 1e-6); });
  }
});
test('the length of a step does not matter', () => { const make = () => [ball(0, -0.7, 0.1), ball(1, 0.4, 0.05), ball(2, 0.8, -0.3)], shot = { aim: -0.02, tip: [0.3, -0.2], power: 0.5 }, a = playOut(make(), shot, { slice: 1 / 120 }).balls, b = playOut(make(), shot, { slice: 1 / 17 }).balls; a.forEach((p, i) => { near(p.x, b[i].x, 1e-6); near(p.y, b[i].y, 1e-6); }); });
test('nothing passes through anything, even at 40 m/s in long steps', () => { for (let y = -0.02; y <= 0.021; y += 0.005) { const a = send(ball(0, -1, y), 40), b = ball(1, 0.2, 0), log = []; for (let k = 0; k < 4; k++) advance([a, b], 1 / 20, log); assert.ok(log.some((e) => e.type === 'ball')); for (const c of [a, b]) assert.ok(!inPlay(c) || Math.abs(c.x) <= TABLE.halfLength - R + 1e-6); } });

test('pockets: a ball rolled at the middle of a mouth drops, one that is too slow stays on the lip, one along the cushion drops in the corner', () => {
  for (const [k, p] of POCKETS.entries()) { const x = p.mouth[0] - p.ox * 0.4, y = p.mouth[1] - p.oy * 0.4, go = (v) => { const b = send(ball(0, x, y), p.ox * v, p.oy * v, { roll: 1 }); settle([b]); return b; }; for (const v of [0.6, 2, 5]) { const b = go(v); assert.equal(b.pocket, k, `${p.kind} at ${v}`); assert.equal(b.mode, 6); } assert.ok(inPlay(go(0.15))); }
  const b = send(ball(0, 0.4, TABLE.halfWidth - R - 0.002), 1.5, 0, { roll: 1 }); settle([b]); assert.equal(b.pocket, 2);
  const c = send(ball(0, 0, 0), 1.5, 0.35, { roll: 1 }); settle([c]); assert.ok(inPlay(c));
});
test('a hard shot at the jaw rattles or drops but never leaves the table', () => { for (let a = 0.3; a < 0.62; a += 0.004) for (const v of [1, 4, 9]) { const b = send(ball(0, 0.2, 0.1), v * Math.cos(a), v * Math.sin(a)); settle([b]); assert.notEqual(b.mode, 7); assert.ok(b.mode === 6 || (Math.abs(b.x) < TABLE.halfLength + 0.03 && Math.abs(b.y) < TABLE.halfWidth + 0.03)); } });

test('a pack is hit as a pack: a pair with a third ball touching gives the right momentum and never more energy', () => {
  const line = [ball(0, -0.3, 0), ball(1, 0, 0), ball(2, 2 * R + 1e-6, 0), ball(3, 4 * R + 2e-6, 0)]; send(line[0], 3); const log = []; while (!log.length) advance(line, 1e-3, log); const p = line.reduce((s, b) => s + b.vx, 0); assert.ok(p > 2.7 && p <= 3, `${p}`); assert.ok(line[3].vx > line[2].vx && line[2].vx > line[1].vx && line[3].vx > 1.8, line.map((b) => b.vx).join()); // like a row of hanging balls: most of it goes to the last, some stays with those between
  const r = seeded(31); for (let k = 0; k < 60; k++) { const pack = rackOf(r).slice(1), cue = ball(0, TABLE.footSpot - 0.1, (r() - 0.5) * 0.12), all = [cue, ...pack]; strike(cue, (r() - 0.5) * 0.3, r() - 0.5, (r() - 0.5) * 0.6, r()); let e = total(all); for (let n = 0; n < 60; n++) { advance(all, STEP); const now = total(all); assert.ok(now <= e * (1 + 1e-6) + 1e-9, `energy ${e} to ${now}`); e = now; } }
});
// Every ball lies on the table, apart from the others and no deeper in a cushion than it touches it (its middle R cos of the nose's height away).
function lies(balls) {
  const least = Math.sqrt(R * R - (CUSHION.height - R) ** 2), on = balls.filter(inPlay); let worst = 0;
  on.forEach((p, i) => { for (const q of on.slice(i + 1)) worst = Math.max(worst, 2 * R - Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z)); for (const c of CUSHIONS) { const s = (p.x - c.ax) * c.nx + (p.y - c.ay) * c.ny, u = (p.x - c.ax) * c.tx + (p.y - c.ay) * c.ty; if (u > 0 && u < c.length && s > -2 * R) worst = Math.max(worst, least - s); } }); return worst;
}
test('a pack frozen on a cushion, and one in a corner, hit hard: nothing ends up in the rubber or in another ball', () => {
  const edge = TABLE.halfLength - Math.sqrt(R * R - (CUSHION.height - R) ** 2) - 1e-6, side = TABLE.halfWidth - (TABLE.halfLength - edge); let worst = 0, off = 0;
  for (let k = 0; k < 400; k++) {
    const a = (k % 41 - 20) * 0.03, v = 1 + (k % 9), three = k % 2 ? [[edge, 0], [edge, 2 * R + 1e-6], [edge - 2 * R * Math.cos(Math.PI / 6) - 1e-6, R]] : [[0.6, side], [0.6 + 2 * R + 1e-6, side], [0.6 + R, side - 2 * R * Math.cos(Math.PI / 6) - 1e-6]], [tx, ty] = three[2], way = (k % 2 ? 0 : Math.PI / 2) + a;
    const balls = [ball(0, tx - 0.2 * Math.cos(way), ty - 0.2 * Math.sin(way)), ...three.map(([x, y], i) => ball(i + 1, x, y))]; send(balls[0], v * Math.cos(way), v * Math.sin(way), { roll: (k % 3) - 1 }); let e = total(balls); for (let n = 0; n < 2400 && !(n && still(balls)); n++) { advance(balls, STEP); const now = total(balls); assert.ok(now <= e * (1 + 1e-6) + 1e-9, `energy ${e} to ${now}`); e = now; } worst = Math.max(worst, lies(balls)); off += balls.filter((b) => b.mode === 7).length;
  }
  assert.ok(worst < 1e-4, `${worst}`); assert.equal(off, 0);
});
test('breaks: 150 of them stay on the table, lie apart, never gain energy, and come out the same twice', (t) => {
  let pots = 0, time = 0, ms = 0, hop = 0, went = 0;
  for (let k = 0; k < 150; k++) {
    const start = rackOf(seeded(k + 1)), aim = Math.atan2(-0.05, TABLE.footSpot - TABLE.headString) + (k % 11 - 5) * 0.003, tip = [((k % 7) - 3) * 0.1, ((k % 5) - 2) * 0.1], run = (watch) => { const own = copy(start), log = []; strike(own[0], aim, tip[0], tip[1], 1); let e = total(own), n = 0; const t0 = performance.now(); while (!(n && still(own)) && n < 6000) { advance(own, STEP, log); n++; if (watch) { const now = total(own); assert.ok(now <= e + 1e-9, `energy ${e} to ${now}`); e = now; for (const b of own) { assert.ok(Number.isFinite(b.x + b.y + b.z + b.vx + b.vy + b.vz + b.wx + b.wy + b.wz + b.q[0] + b.q[3])); if (inPlay(b)) hop = Math.max(hop, b.z - R); } } } return { own, log, n, ms: performance.now() - t0 }; };
    const a = run(true), b = run(false); assert.deepEqual(a.own, b.own); assert.equal(a.log.length, b.log.length); assert.ok(a.n < 6000, 'it comes to rest'); ms += b.ms; time += b.n * STEP; pots += a.log.filter((e) => e.type === 'pot' && e.ball).length;
    went += a.own.filter((p, i) => i && (!inPlay(p) || Math.hypot(p.x - start[i].x, p.y - start[i].y) > 0.3)).length;
    for (const [i, p] of a.own.entries()) { assert.notEqual(p.mode, 7, 'off the table'); if (!inPlay(p)) continue; assert.ok(Math.abs(p.x) < TABLE.halfLength + 0.03 && Math.abs(p.y) < TABLE.halfWidth + 0.04); near(Math.hypot(...p.q), 1, 1e-9); for (const q of a.own.slice(i + 1)) if (inPlay(q)) assert.ok(Math.hypot(p.x - q.x, p.y - q.y) > 2 * R - 1e-4, 'two balls in one place'); }
  }
  assert.ok(hop < 0.04, `${hop}`); assert.ok(went / 150 > 8.5, `only ${went / 150} balls went anywhere`); assert.ok(ms / 150 < 200); t.diagnostic(`a break: ${(ms / 150).toFixed(1)} ms for ${(time / 150).toFixed(1)} s of play, ${(pots / 150).toFixed(2)} balls down, ${(went / 150).toFixed(1)} of 15 go further than 0.3 m, highest hop ${(hop * 1000).toFixed(0)} mm`);
});
