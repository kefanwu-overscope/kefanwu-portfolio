// Pool Sniper, snooker: the course of a frame, the choices after a foul, naming a colour, Skip, and the one across the table. Run: node --test tools/play-tests/snooker-core.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { deepEqual as alike } from 'node:assert'; // (that takes 0 and -0 for the same)
import * as core from '../../play/20270203/snooker-core.js';
import { dice, inForm, LEVELS, likely, off, think, trueAim, VISITORS } from '../../play/20270203/snooker-bot.js';
import { ball, BALL, BLACK, BLUE, BROWN, chances, COLOURS, GREEN, opening, PINK, playOut, POCKETS, SPOTS, TABLE, TAKES, YELLOW } from '../../play/20270203/snooker-table-data.js';
import { frame } from './snooker-visitors.mjs';

const { create, step, STEP } = core, R = BALL.radius, D = 2 * R;
// A state to try something with: the balls where they are said to lie, the launcher standing ready.
function lay(balls, set = {}, options = {}) {
  const s = create({ seed: 5, options }); s.balls = balls.map((b) => ball(...b)); Object.assign(s, { inHand: false, breaking: false }, set); s.may = s.free ? s.balls.filter((b) => b.id).map((b) => b.id) : s.balls.filter((b) => b.id && (s.on === 'red' ? b.id < 16 : s.on === 'colour' ? b.id > 15 : b.id === s.on)).map((b) => b.id); return s;
}
const spots = (but = []) => COLOURS.filter((id) => !but.includes(id)).map((id) => [id, ...SPOTS[id]]);
const to = (s, phase, input = {}, most = 40) => { const events = []; for (let t = 0; t < most && s.phase !== phase && !s.over; t += STEP) { step(s, input); events.push(...s.events); } assert.ok(s.phase === phase || s.over, `${phase} was not reached, still ${s.phase}`); return events; };
const shoot = (s, dial = {}) => { to(s, 'aim', dial); const events = []; step(s, { ...dial, shoot: true }); events.push(...s.events); if (s.phase === 'aim' && s.ask) return events; let left = 60 / STEP; while (left-- > 0 && !s.over) { step(s, {}); events.push(...s.events); if (s.phase === 'set') break; } return events; };
const at = (from, b) => Math.atan2(b[1] - from[1], b[0] - from[0]), calls = (events, code) => events.filter((e) => e.type === 'call' && e.code === code);

test('six reds or fifteen, the visitor breaks, the cue ball in the D', () => {
  for (const [length, n, all] of [['six', 6, 75], ['full', 15, 147]]) { const s = create({ seed: 3, options: { length } }); assert.equal(s.balls.length, n + 7); assert.equal(core.reds(s.balls), n); assert.equal(core.left(s), all); assert.equal(s.turn, 0); assert.equal(s.level, 'exhibition'); assert.deepEqual(core.inD(s.balls[0].x, s.balls[0].y), [s.balls[0].x, s.balls[0].y]);
    for (const a of s.balls) for (const b of s.balls) if (a.id < b.id) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > D, `${a.id} and ${b.id} touch`); assert.deepEqual(JSON.parse(JSON.stringify(s)), s); }
});
test('the dials one finds at the start make a sound break: a red is met first, no foul, no easy red left', () => {
  for (const length of ['six', 'full']) for (let seed = 1; seed <= 12; seed++) { const s = create({ seed, options: { length } }); shoot(s); for (const c of chances(s.balls, s.may)) assert.ok(likely(c, LEVELS.final) < 0.6, `${length} ${seed}: an easy red`); assert.deepEqual(s.points, [0, 0], `${length} ${seed}`); assert.equal(s.turn, 1); assert.ok(s.balls[0].x < -0.6, `the cue ball stays at ${s.balls[0].x.toFixed(2)}`); }
});
test('red, colour, red: points, the running break, the colour on its spot again', () => {
  const y = 0.6, s = lay([[0, 1.2, 0.3], [1, 1.5, 0.6044], [2, -0.4, -0.5], ...spots()]); const pot = (id) => { const c = chances(s.balls, [id])[0]; return { aim: trueAim(s.balls, c, [0, -0.3], 0.4), tip: [0, -0.3], power: 0.4 }; }; let e = shoot(s, pot(1));
  assert.deepEqual(s.points, [1, 0]); assert.equal(s.on, 'colour'); assert.equal(s.turn, 0); assert.equal(calls(e, 'break')[0].text, '1'); const c = chances(s.balls, s.may)[0]; assert.ok(c, 'no colour to pot'); e = shoot(s, { aim: trueAim(s.balls, c, [0, 0], 0.5), tip: [0, 0], power: 0.5 });
  assert.equal(calls(e, 'named').length, 1); assert.equal(s.points[0], 1 + core.worth(c.ball)); assert.equal(s.on, 'red'); assert.equal(s.break, 1 + core.worth(c.ball)); assert.equal(s.score, s.break); const b = s.balls.find((x) => x.id === c.ball); assert.deepEqual([b.x, b.y], [...SPOTS[c.ball]]); assert.ok(y);
});
test('the aimed ball is the named one; with nothing or a red in the way one is asked, and may say it', () => {
  const s = lay([[0, 0.5, 0], [1, 0.5, 0.6], ...spots()], { on: 'colour' }); assert.equal(core.meant(s, { aim: 0 }), PINK); assert.equal(core.meant(s, { aim: Math.PI }), BLUE); assert.equal(core.meant(s, { aim: Math.PI / 2 }), undefined); to(s, 'aim');
  step(s, { aim: Math.PI / 2, shoot: true }); assert.equal(s.ask, true); assert.equal(s.phase, 'aim'); assert.equal(s.events[0].type, 'ask'); step(s, { name: YELLOW }); assert.equal(s.ask, false); step(s, { aim: Math.PI / 2, name: YELLOW, shoot: true }); assert.equal(s.named, YELLOW); assert.equal(s.phase, 'pull');
});
test('a foul: the words and why, the points to the other one, and what he may ask for', () => {
  const s = lay([[0, 0.3, 0], [1, 1.5, 0.8], ...spots()]), e = shoot(s, { aim: Math.PI, power: 0.3 }), foul = calls(e, 'foul')[0]; assert.equal(foul.text, 'Foul, 5'); assert.equal(foul.why, 'Hit the blue first'); assert.deepEqual(s.points, [0, 5]); assert.equal(s.turn, 1); assert.deepEqual(s.offer, { back: false });
  const t = lay([[0, 0.3, 0.3], [1, 1.5, 0.8], ...spots()], {}, { level: 'final' }), m = shoot(t, { aim: Math.PI / 2, power: 0.2 }); assert.equal(calls(m, 'miss')[0].text, 'Foul and a miss, 4'); assert.deepEqual(t.offer, { back: true });
  const before = t.undo.balls.map((b) => [b.x, b.y]); step(t, { back: true }); assert.equal(t.turn, 0); assert.equal(t.offer, null); assert.deepEqual(t.balls.map((b) => [b.x, b.y]), before); assert.deepEqual(t.points, [0, 4]); // the balls are put back, the points stay
  const u = lay([[0, 0.3, 0.3], [1, 1.5, 0.8], ...spots()], { turn: 1 }); shoot(u, { aim: Math.PI / 2, power: 0.2 }); assert.equal(u.turn, 0); assert.deepEqual(u.offer, { back: true }); const lies = u.balls.map((b) => [b.x, b.y]); step(u, { again: true }); assert.equal(u.turn, 1); assert.deepEqual(u.balls.map((b) => [b.x, b.y]), lies); // the visitor's own choice is the same
});
test('balls put back: those that were down before stay down, in the pocket they went into', () => {
  let n = 0; for (let seed = 1; seed <= 24 && n < 3; seed++) { const s = create({ seed, options: { length: 'six' } }), me = core.bot(0.5, { budget: 1e9 }); let was = null; for (let i = 0; i < 160000 && !s.over; i++) { if (s.phase === 'stroke' && !was) was = s.balls.filter((b) => b.mode === 6).map((b) => [b.id, b.pocket, b.z]); step(s, me(s)); if (s.events.some((e) => e.code === 'back') && was?.length) { assert.deepEqual(s.balls.filter((b) => b.mode === 6).map((b) => [b.id, b.pocket, b.z]), was); n++; } if (s.phase === 'aim') was = null; assert.ok(s.balls.every((b) => b.mode !== 6 || b.pocket >= 0), `seed ${seed}`); } } assert.ok(n > 0, 'it came up');
});
test('no more than twice in a row are the balls put back', () => {
  const s = lay([[0, 0.3, 0.3], [1, 1.5, 0.8], ...spots()], {}, { level: 'final' }); let n = 0; for (let k = 0; k < 5; k++) { shoot(s, { aim: Math.PI / 2, power: 0.2 }); if (!s.offer?.back) break; step(s, { back: true }); n++; } assert.equal(n, 2);
});
test('the cue ball down: in hand, and it can be laid in the D and nowhere else', () => {
  const s = lay([[0, 1.5, -0.6], [1, 1.68, -0.79], [2, 0.9, 0.7], ...spots()]); shoot(s, { aim: at([1.5, -0.6], [1.68, -0.79]), tip: [0, 0.4], power: 0.6 }); assert.equal(s.facts.scratch, false); assert.equal(s.turn, 1); assert.equal(s.inHand, true); assert.equal(s.points[1], 4);
  step(s, { place: [1, 1] }); let c = s.balls[0]; assert.ok(c.x <= TABLE.baulk + 1e-9 && Math.hypot(c.x - TABLE.baulk, c.y) <= TABLE.d + 1e-9); step(s, { place: [...SPOTS[BROWN]] }); c = s.balls[0]; assert.ok(Math.hypot(c.x - SPOTS[BROWN][0], c.y) > D); step(s, { place: [TABLE.baulk - 0.1, 0.1] }); c = s.balls[0]; assert.ok(Math.hypot(c.x - TABLE.baulk + 0.1, c.y - 0.1) < 1e-9);
});
test('snookered after a foul: a free ball, any may be hit, and it counts one', () => {
  const s = lay([[0, 0.9, -0.5], [1, 1.5, 0.3], [BLUE, 1.2, 0.0], ...spots([BLUE, BLACK]), [BLACK, 1.44, 0.35]]); s.facts.push = null; const f = { ...s.facts, hit: BLUE }; s.balls[0] = ball(0, 0.9, -0.3); const n = core.foresee(s, s.balls, f); assert.equal(n.turn, 1); assert.equal(n.free, true); assert.equal(n.may.length, 7); assert.ok(n.events.some((e) => e.code === 'free' && e.text === 'Free ball'));
});
test('a ball that lies against the cue ball: away from it is a fair shot, into it a push', () => {
  const s = lay([[0, 0.3, 0.4], [1, 0.3 + D + 1e-5, 0.4], ...spots()], { touching: 1 }); assert.deepEqual(s.points, [0, 0]); shoot(s, { aim: Math.PI * 0.8, power: 0.2 }); assert.deepEqual(s.points, [0, 0]); const t = lay([[0, 0.3, 0.4], [1, 0.3 + D + 1e-5, 0.4], ...spots()], { touching: 1 }), e = shoot(t, { aim: 0, power: 0.2 }); assert.equal(calls(e, 'foul')[0]?.why ?? calls(e, 'miss')[0]?.why, 'Push stroke'); assert.deepEqual(t.points, [0, 4]);
});
test('the last black: result and points; at equal scores it is spotted once more', () => {
  const end = (points, more = {}) => { const s = lay([[0, 1.2, 0.2], [BLACK, 1.5, 0.6044]], { on: BLACK, points, ...more }), c = chances(s.balls, [BLACK])[0]; const e = shoot(s, { aim: trueAim(s.balls, c, [0, -0.3], 0.4), tip: [0, -0.3], power: 0.4 }); return [s, e]; };
  let [s, e] = end([30, 33]); assert.equal(s.over.winner, 0); assert.equal(s.over.ok, true); assert.deepEqual(s.over.points, [37, 33]); assert.equal(s.over.finished, true); assert.equal(core.result(s), s.over); [s, e] = end([20, 33]); assert.equal(s.over.ok, false); assert.equal(s.over.score, 7); // a lost frame still counts for the highest break
  [s, e] = end([26, 33]); assert.equal(s.over, null); assert.equal(s.last, true); assert.equal(s.inHand, true); assert.equal(calls(e, 'black').length, 1); assert.deepEqual([s.balls[1].x, s.balls[1].y], [...SPOTS[BLACK]]); [s] = end([33, 33], { last: true }); assert.equal(s.over.winner, 0);
});
test('giving up: the visitor may once he lacks more than lies there, the other one does it by himself', () => {
  const s = lay([[0, 0.3, 0.4], ...spots([YELLOW, GREEN, BROWN])], { on: BLUE, points: [0, 30] }); step(s, { concede: true }); assert.equal(s.over.winner, 1); assert.equal(s.over.why, 'conceded'); const t = lay([[0, 0.3, 0.4], ...spots([YELLOW, GREEN, BROWN])], { on: BLUE, points: [15, 30] }); step(t, { concede: true }); assert.equal(t.over, null);
  const u = lay([[0, 0.3, 0.4], ...spots([YELLOW, GREEN, BROWN])], { on: BLUE, points: [60, 10] }); shoot(u, { aim: Math.atan2(-0.4, -0.3), power: 0.25 }); assert.equal(u.over?.winner, 0); assert.equal(u.over.why, 'conceded');
});
test('century and maximum are called', () => {
  const s = lay([[0, 1.2, 0.2], [BLACK, 1.5, 0.6044]], { on: BLACK, points: [140, 0], break: 140 }, { length: 'full' }), c = chances(s.balls, [BLACK])[0], e = shoot(s, { aim: trueAim(s.balls, c, [0, -0.3], 0.4), tip: [0, -0.3], power: 0.4 }); assert.equal(calls(e, 'maximum').length, 1); assert.equal(s.over.maximum, true); assert.equal(s.over.score, 147);
  const t = lay([[0, 1.2, 0.2], [BLACK, 1.5, 0.6044]], { on: BLACK, points: [95, 0], break: 95 }, { length: 'full' }), f = shoot(t, { aim: trueAim(t.balls, c, [0, -0.3], 0.4), tip: [0, -0.3], power: 0.4 }); assert.equal(calls(f, 'century').length, 1); assert.equal(t.over.century, true);
});

// ---- what can be potted, and how sure it is ----
test('the pockets take a ball as the table in the data says', () => {
  const goes = (k, turn, off) => { const p = POCKETS[k], a = Math.atan2(p.oy, p.ox) + turn, c = Math.cos(a), s = Math.sin(a), b = ball(1, p.mouth[0] - c * 0.45 - s * off, p.mouth[1] - s * 0.45 + c * off); if (Math.abs(b.x) > TABLE.halfLength - R || Math.abs(b.y) > TABLE.halfWidth - R) return false; b.vx = c * 2; b.vy = s * 2; b.wx = -b.vy / R; b.wy = b.vx / R; b.mode = 2; return playOut([ball(0, 0, 0), b], { aim: 0, tip: [0, 0], power: 0 }, { most: 3 }).balls[1].mode >= 5; };
  for (const [kind, k] of [['corner', 2], ['side', 5]]) for (let i = 0; i < TAKES[kind].mid.length - 1; i++) { const turn = i * 5 * Math.PI / 180, mid = TAKES[kind].mid[i], half = TAKES[kind].half[i]; assert.ok(goes(k, turn, mid), `${kind} ${i * 5} in the middle`); for (const s of [-1, 1]) { assert.ok(goes(k, turn, mid + s * (half - 0.002)) , `${kind} ${i * 5}, ${s} inside`); if (i * 5 <= 40) assert.ok(!goes(k, turn, mid + s * (half + 0.004)), `${kind} ${i * 5}, ${s} outside`); } // (flatter than that a ball may still fall in off the far jaw)
    }
  assert.equal(opening(5, 1.7, 0.86), null); // along the cushion nothing goes into the middle pocket
});
test('how often a shot is made is about how often it is said to be', () => {
  const luck = dice(9), sums = [0, 0, 0]; for (let seed = 1; seed <= 25; seed++) { const s = create({ seed }), o = playOut(s.balls, { aim: -0.06 + 0.12 * luck.one(), tip: [0, 0], power: 0.7 }, { slice: 0.1 }); if (o.balls[0].mode >= 5) continue; const balls = o.balls.map((b) => ({ ...ball(b.id, b.x, b.y), mode: b.mode >= 5 ? b.mode : 0 }));
    for (const c of chances(balls)) { const aim = trueAim(balls, c, [0, 0], 0.5), down = (a) => playOut(balls, { aim: a, tip: [0, 0], power: 0.5 }, { slice: 0.1 }).balls.find((b) => b.id === c.ball).mode >= 5; if (aim === null || !down(aim)) continue; for (let k = 0; k < 4; k++) { sums[0]++; sums[1] += likely(c, VISITORS.good); sums[2] += down(aim + luck.bell() * off(VISITORS.good, c)) ? 1 : 0; } } }
  assert.ok(sums[0] > 300 && Math.abs(sums[1] - sums[2]) / sums[0] < 0.08, /* (a wide miss off a jaw still drops now and then) */ `said ${(sums[1] / sums[0]).toFixed(2)}, made ${(sums[2] / sums[0]).toFixed(2)} of ${sums[0]}`);
});

// ---- the one across the table ----
const play = (seed, options, skill, skip, most = 1800, settings) => { const s = create({ seed, options }), hands = core.bot(skill, settings), waits = []; let last = 0, by = 0, skipped = 0; while (!s.over && s.time < most) { const input = hands(s); if (skip) input.skip = true; step(s, input); for (const e of s.events) if (e.type === 'strike') { if (s.turn === 1 && by === 1) waits.push(s.time - last); last = s.time; by = s.turn; } if (s.skip) skipped++; } return { s, waits, skipped }; };
test('a whole frame in the game\'s own steps: it ends, the same seed gives the same frame, however the thinking is cut up', () => {
  const a = play(4, { length: 'six' }, 0.6, false), b = play(4, { length: 'six' }, 0.6, false, 1800, { budget: 0.4 }); assert.ok(a.s.over); assert.deepEqual([a.s.over.points, a.s.over.shots, a.s.over.high], [b.s.over.points, b.s.over.shots, b.s.over.high]);
  const w = a.waits.sort((x, y) => x - y); assert.ok(w[0] > 4 && w[w.length - 1] < 12, `his strokes come every ${w.map((x) => x.toFixed(1))} s`); console.log(`his strokes come every ${w[Math.floor(w.length / 2)].toFixed(1)} s in the middle, ${w[w.length - 1].toFixed(1)} at most`);
});
test('Skip: his whole visit happens at once and stops when the visitor is at the table; what it leaves is what it would have left', () => {
  const b = play(4, { length: 'six' }, 0.6, true); assert.ok(b.s.over && b.skipped > 0 && !b.s.skip); for (let seed = 5; seed < 12 && b.waits.length < 6; seed++) b.waits.push(...play(seed, { length: 'six' }, 0.6, true).waits); /* (a single frame may hold too few of his strokes) */ const w = b.waits.sort((x, y) => x - y)[Math.floor(b.waits.length / 2)]; assert.ok(w < 0.1, `${w} s a stroke`);
  let visits = 0; for (let seed = 1; seed <= 6; seed++) { const s = create({ seed, options: { length: 'six' } }), me = core.bot(0.4, { budget: 1e9 }); for (let n = 0; n < 60000 && !s.over && !(s.turn === 1 && s.phase !== 'next'); n++) step(s, me(s)); if (s.over) continue; const [slow, fast] = [structuredClone(s), structuredClone(s)].map((one, i) => { const foe = core.rival({ budget: 1e9 }); let n = 0; while (one.turn === 1 && !one.over && n++ < 90000) step(one, { ...foe(one), skip: !!i }); return one; });
    visits++; assert.deepEqual([fast.points, fast.turn, fast.on, fast.shot], [slow.points, slow.turn, slow.on, slow.shot], `seed ${seed}`); slow.balls.forEach((b, i) => { if (b.mode < 5) assert.ok(Math.hypot(b.x - fast.balls[i].x, b.y - fast.balls[i].y) < 1e-3, `seed ${seed}, ball ${b.id}`); }); assert.ok(slow.time - s.time > 6 && fast.time - s.time < 1, 'and takes no time'); } assert.ok(visits > 3);
});
test('he builds breaks, plays safe when nothing is on, and a beginner still gets to the table', () => {
  let high = 0, visits = 0, own = 0; for (let seed = 50; seed < 58; seed++) { const { s } = frame(seed, { length: 'six', level: 'exhibition' }, [VISITORS.newcomer, LEVELS.exhibition]); assert.ok(s.over, `frame ${seed} did not end`); high = Math.max(high, s.high[1]); visits += s.turns[0]; own += s.points[0]; } assert.ok(high >= 15, `his best break ${high}`); let top = 0; for (let seed = 50; seed < 54; seed++) top = Math.max(top, frame(seed, { length: 'six', level: 'final' }, [VISITORS.newcomer, LEVELS.final]).s.high[1]); assert.ok(top >= 40 && top > high, `in the Final ${top}`); assert.ok(visits / 8 >= 4, `${visits / 8} visits`); assert.ok(own > 0);
  const s = lay([[0, -1.5, 0.7], [1, 1.6, 0.05], [2, 1.6, -0.05], ...spots()]); const gen = think(s, LEVELS.final, VISITORS.good, dice(1)); let r; do r = gen.next(); while (!r.done); assert.ok(['safe', 'pot'].includes(r.value.kind)); const o = playOut(s.balls, r.value, { slice: 0.1 }); assert.ok([1, 2].includes(o.log.find((e) => e.type === 'ball').b));
});
test('hidden behind other balls he finds a way round', () => {
  let found = 0; for (const [x, y] of [[-1.2, 0.3], [-1.3, -0.2], [0.4, 0.5], [0.2, -0.6]]) { const s = lay([[0, x, y], [1, 1.2, 0.2], ...[[BLUE, 0.16, 0], [PINK, 0.16, D * 1.05], [BLACK, 0.16, -D * 1.05]].map(([id, u, v]) => { const a = Math.atan2(0.2 - y, 1.2 - x); return [id, x + u * Math.cos(a) - v * Math.sin(a), y + u * Math.sin(a) + v * Math.cos(a)]; }), ...spots([BLUE, PINK, BLACK])]); const gen = think(s, LEVELS.final, VISITORS.good, dice(2)); let r; do r = gen.next(); while (!r.done); const e = playOut(s.balls, r.value, { slice: 0.1 }).log.find((q) => q.type === 'ball'); if (e?.b === 1) found++; } assert.ok(found >= 3, `${found} of 4`);
});
test('Exhibition: cold when he comes to the table, sure once he is in; the Final knows no such thing', () => {
  const h = LEVELS.exhibition; assert.equal(inForm(h, { break: 0 }), h); assert.equal(inForm(h, { break: 1 }), h.then); assert.ok(h.then.turn < h.turn / 4); assert.equal(inForm(LEVELS.final, { break: 40 }), LEVELS.final);
  const n = { first: [0, 0], next: [0, 0] }; for (let seed = 70; seed < 100; seed++) frame(seed, { length: 'six', level: 'exhibition' }, [VISITORS.middling, h], (was, p, f) => { if (was.turn !== 1 || p.kind !== 'pot') return; const one = n[was.break ? 'next' : 'first']; one[1]++; if (f.potted.includes(p.c.ball)) one[0]++; });
  const [a, b] = [n.first, n.next].map(([k, m]) => k / m); assert.ok(n.first[1] > 25 && n.next[1] > 40); assert.ok(a > 0.3 && a < 0.65 && b > 0.8, `${a.toFixed(2)} ${b.toFixed(2)}`); console.log(`his first pot goes in ${Math.round(100 * a)} times in a hundred, the next ones ${Math.round(100 * b)}`);
});
test('no single piece of thinking or playing holds the picture up', () => {
  const s = create({ seed: 2, options: { length: 'full', level: 'final' } }), hands = core.rival({ budget: 0 }), t = []; let k = 0; while (k < 5000 && !s.over) { const a = performance.now(), i = hands(s); if (s.turn === 0) i.shoot = s.phase === 'aim'; step(s, i); t.push(performance.now() - a); k++; } t.sort((a, b) => b - a); const p = t[Math.floor(t.length / 1000)]; assert.ok(p < 4, `one step in a thousand takes ${p.toFixed(1)} ms`); console.log(`one step in a thousand takes more than ${p.toFixed(2)} ms, the longest ${t[0].toFixed(1)}`);
});
test('for the scene: one aiming line, straight to the first ball or cushion and the same in both levels, a fine turn for a thumb, the last black\'s way for the camera', () => {
  const s = lay([[0, 0.3, 0.4], [1, 1.2, 0.5], ...spots()]), a = core.sight(s, { aim: at([0.3, 0.4], [1.2, 0.51]) }); assert.equal(a.ball, 1); assert.deepEqual(Object.keys(a).sort(), ['aim', 'ball', 'cover', 'from', 'to']); assert.deepEqual(a.cover.id, 1); assert.ok(a.cover.off > 0 && a.cover.off < 0.5, 'aimed a little to the left of it, it peeps out to the right'); assert.ok(Math.abs(Math.hypot(a.to[0] - 1.2, a.to[1] - 0.5) - R) < 1e-9); s.level = 'final'; assert.deepEqual(core.sight(s, { aim: at([0.3, 0.4], [1.2, 0.51]) }), a); const w0 = core.sight(s, { aim: Math.PI / 2 }); assert.equal(w0.ball, null); assert.ok(Math.abs(w0.to[1] - TABLE.halfWidth) < 1e-9); const g = core.aimGain(s); assert.ok(g >= 0.00006 && g <= 0.0025);
  const t = lay([[0, 1.2, 0.2], [BLACK, 1.5, 0.6044]], { on: BLACK, points: [10, 0] }), c = chances(t.balls, [BLACK])[0], dial = { aim: trueAim(t.balls, c, [0, -0.3], 0.4), tip: [0, -0.3], power: 0.4 }; to(t, 'aim', dial); step(t, { ...dial, shoot: true }); to(t, 'roll', dial); const w = core.ahead(t); assert.equal(w.ball, BLACK); assert.equal(w.winner, 0); assert.ok(w.down > w.drop && w.way.length > 5);
});
test('wild inputs at any moment break nothing: the balls stay on the table or are down, the points only grow, the state stays plain', () => {
  const luck = dice(77), any = (...l) => l[Math.floor(luck.one() * l.length)]; for (let seed = 1; seed <= 4; seed++) {
    const s = create({ seed, options: { length: any('six', 'full', 'x'), level: any('final', 'exhibition', null), first: seed % 2 } }), foe = core.rival(); let last = [0, 0]; for (let k = 0; k < 5000 && !s.over; k++) {
      const wild = { aim: any(luck.one() * 7, NaN, 'a', undefined, s.aim), tip: any([luck.bell(), luck.bell()], [NaN, 0], null, 3), power: any(luck.one(), 5, -1, null), place: any([luck.bell(), luck.bell()], [NaN, 1], undefined), name: any(undefined, undefined, undefined, 19, 99, 'red'), shoot: luck.one() < 0.3, again: luck.one() < 0.01, back: luck.one() < 0.01, skip: luck.one() < 0.02, concede: luck.one() < 0.001 }, foeSays = foe(s);
      step(s, s.turn === 1 && luck.one() < 0.98 ? { ...foeSays, skip: wild.skip } : any(wild, wild, wild, null, 7)); assert.ok(s.points[0] >= last[0] && s.points[1] >= last[1]); last = s.points.slice();
      if (k % 400 === 0) { alike(JSON.parse(JSON.stringify(s)), s); for (const b of s.balls) { assert.ok([b.x, b.y, b.z, b.vx, b.vy, b.wz].every(Number.isFinite)); if (b.mode < 5) assert.ok(Math.abs(b.x) < TABLE.halfLength + 0.16 && Math.abs(b.y) < TABLE.halfWidth + 0.16, `ball ${b.id} at ${b.x}, ${b.y}`); } }
    } }
});
