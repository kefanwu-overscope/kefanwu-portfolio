// The rules of LAST CONE STANDING.   node --test tools/play-tests/ftc-core.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import * as core from '../../play/20270204/ftc-core.js'; import { clear, wayTo } from '../../play/20270204/ftc-field.js'; import { defaultProgram, tryProgram } from '../../play/20270204/ftc-minds.js';
import * as page from '../../project-model-tour-ftc-rig-20270102.js'; import { PEOPLE, holding, match, person } from './ftc-people.mjs';

const near = (a, b, by, what) => assert.ok(Math.abs(a - b) <= by, `${what}: ${a} and ${b}`), idle = () => ({ go: true });
const until = (state, phase, input = { go: true }) => { let n = 0; while (state.phase !== phase && n++ < 60000) core.step(state, typeof input === 'function' ? input(state) : input); return state; };

test('the rules are rules only: no picture, page, clock or chance', () => { for (const name of ['core', 'field', 'minds']) { const text = fs.readFileSync(new URL(`../../play/20270204/ftc-${name}.js`, import.meta.url), 'utf8'); assert.doesNotMatch(text, /Math\.random|Date\.|performance\.|from 'three'|document\.|window\./, name); } });
test('the robot is as large as the one of its page, and its ring and claw go where that one\'s go', () => {
  const m = JSON.parse(fs.readFileSync(new URL('../../assets/studio-motion/ftc-20270118/manifest.2220b71e4cebb036.json', import.meta.url))); assert.ok(m.nodes.length > 100);
  for (const lift of [0, 0.5, 1]) { const j = page.joints({ ...page.rest, lift, turn: 1 }); near(-core.behind(lift), j.deposit[0] / 1000, 0.002, `ring behind the middle at lift ${lift}`); near(core.edge(lift), (j.deposit[2] - -page.seat - page.coneBase) / 1000, 0.012, `height of the cone at lift ${lift}`); }
  near(core.BOT.side, page.C / 1000, 1e-6, 'plane of the claw'); near(core.POLES[5].h, page.poleH / 1000, 1e-6, 'the tallest pole is the page\'s'); near(core.behind(1), -page.poleX / 1000, 0.002, 'where the page\'s pole stands'); near(core.NEST, page.nest / 1000, 1e-6, 'cones in each other');
  assert.ok(core.edge(core.LIFT[3]) > core.POLES[5].h + 0.005 && core.LIFT.every((l) => l > 0 && l <= 1));
});
test('the field: 16 poles of four heights, 24 lines of three, everything within the walls, a way from everywhere to everywhere', () => {
  assert.equal(core.POLES.length, 16); assert.equal(new Set(core.POLES.map((p) => p.h)).size, 4); assert.equal(core.LINES.length, 24); assert.ok(core.LINES.every((l) => new Set(l).size === 3)); assert.ok([...core.POLES, ...core.SOURCES].every((p) => Math.abs(p.x) < core.HALF && Math.abs(p.y) < core.HALF));
  assert.deepEqual(core.POLES.map((p) => p.h), [...core.POLES].reverse().map((p) => p.h), 'both sides see the same field'); for (const a of [[-1.5, -1.5], [0, 0], [1.5, 0.8]]) for (const b of [[1.5, 1.5], [-0.8, 0.8], [0, -0.8]]) { let from = { x: a[0], y: a[1] }; for (const p of wayTo(from, { x: b[0], y: b[1] })) { assert.ok(clear(from, p, 0.25), `${a} to ${b}`); from = p; } }
});
test('a match: plan as long as one likes, 30 s by itself at most, 120 s by hand, the last 30 s twice as much', () => {
  const s = core.create({ seed: 3 }); for (let i = 0; i < 1200; i++) core.step(s, {}); assert.equal(s.phase, 'plan'); const seen = {}; let last = 0; while (!core.result(s)) { core.step(s, idle()); seen[s.phase] = (seen[s.phase] || 0) + core.STEP; for (const e of s.events) { if (e.type === 'last') last = s.left; if (e.type === 'placed') assert.equal(e.double, s.phase === 'over' || s.phase === 'hand' && s.left <= core.LAST + 0.7 && e.double, 'double only at the end'); } }
  assert.ok(seen.own > 12 && seen.own < 30.02, `by itself ${seen.own}: it ends a second after the last robot has done its program`); near(seen.hand, 120, 0.02, 'by hand'); near(last, 30, 0.02, 'the last cones come'); assert.equal(core.double({ phase: 'hand', left: 29 }), 2); assert.equal(core.double({ phase: 'hand', left: 31 }), 1);
});
test('the program of the plan does what the plan says, and a better one brings more', () => {
  const plain = tryProgram(defaultProgram(0)), more = tryProgram(defaultProgram(0, 1)), none = tryProgram([]); assert.ok(plain.parked && plain.placed === 3, JSON.stringify(plain.placed)); assert.ok(more.score > plain.score && more.placed > plain.placed && more.parked); assert.equal(none.score, 0);
  assert.deepEqual(more.marks.filter((m) => m.type === 'placed').map((m) => m.pole), defaultProgram(0, 1).filter((o) => o.do === 'place').slice(0, more.placed).map((o) => o.pole)); assert.ok(more.marks.every((m, i, a) => !i || m.t >= a[i - 1].t - 0.8));
  const s = until(core.create({ seed: 1, options: { program: defaultProgram(0, 1) } }), 'switch'); assert.ok(s.tally.own >= 3, `in the match itself ${s.tally.own}`);
});
test('a cone turns a pole, three in a line count, the white one locks', () => {
  const s = core.create({ seed: 1, options: { plan: false } }); s.robots.forEach((r) => { r.out = r.k > 0; }); s.phase = 'hand'; s.left = 100; const put = (side, pole, white = false) => { s.falls.push({ k: side ? 2 : 0, side, white, pole, x: 0, y: 0, z: 1, vx: 0, vy: 0, ex: 0, ey: 0, miss: 0, t: 0, hit: 0.01, rest: 0, clean: true, double: core.double(s), n: 0 }); const seen = []; for (let i = 0; i < 90; i++) { core.step(s, {}); seen.push(...s.events.map((e) => e.type)); } return seen; };
  put(0, 0); assert.equal(s.scores[0], 2 + core.POLE); put(0, 1); assert.ok(put(0, 2).includes('line')); assert.equal(s.lines[0].length, 1); assert.equal(s.scores[0], 2 + 4 + 4 + 3 * core.POLE + core.LINE);
  assert.ok(put(1, 1).includes('broken')); assert.equal(s.poles[1].owner, 1); assert.equal(s.lines[0].length, 0); assert.equal(s.scores[1], 4 + core.POLE); s.left = 25; put(0, 1, true); assert.equal(s.poles[1].locked, true); assert.equal(s.lines[0].length, 1);
});
test('driving: the arrows go where they point, the robot turns itself, and no wall or pole lets it through', () => {
  const s = until(core.create({ seed: 2 }), 'hand'); s.robots.slice(1).forEach((r) => { r.out = true; }); const r = s.robots[0]; for (let i = 0; i < 1800; i++) { core.step(s, { x: Math.sin(i / 90), y: Math.cos(i / 130), act: i % 400 > 200 }); assert.ok(Math.abs(r.x) < core.HALF - 0.2 && Math.abs(r.y) < core.HALF - 0.2 && core.POLES.every((p) => Math.hypot(p.x - r.x, p.y - r.y) > 0.20), `${r.x} ${r.y}`); assert.ok(Math.hypot(r.vx, r.vy) <= core.DRIVE.top + 0.05); }
});
test('no pocket holds the robot: from between a corner pole, the slide and the wall a held arrow brings it out, however it is turned', () => {
  for (let turn = 0; turn < 24; turn++) for (const [x, y] of [[-1.09, -1.48], [-1.11, -1.50], [-1.13, -1.52]]) for (const arm of ['empty', 'loaded']) {
    const s = until(core.create({ seed: 2 }), 'hand'); s.robots.slice(1).forEach((r) => { r.out = true; }); const r = s.robots[0]; Object.assign(r, { x, y, a: turn * Math.PI / 12, vx: 0, vy: 0, w: 0, arm, cone: arm === 'loaded' ? { white: false } : null, pole: -1, lift: 0 }); for (let i = 0; i < 20; i++) core.step(s, {}); const from = r.x; for (let i = 0; i < 300; i++) core.step(s, { x: -1 }); assert.ok(from - r.x > 0.25, `${arm}, turned ${turn * 15} degrees at ${x} ${y}: ${(from - r.x).toFixed(3)} m`); }
  for (let seed = 1; seed <= 8; seed++) assert.ok(match(person(PEOPLE.good, seed), { seed }).placed >= 10, `seed ${seed}: somebody stood still`);
});
const alone = (x, y, a, cone = false) => { const s = until(core.create({ seed: 2 }), 'hand'); s.robots.slice(1).forEach((r) => { r.out = true; }); core.SOURCES.forEach((one, i) => { if (one.kind === 'chute') s.sources[i].count = 1; }); Object.assign(s.robots[0], { x, y, a, vx: 0, vy: 0, w: 0, arm: cone ? 'loaded' : 'empty', cone: cone ? { white: false } : null, lift: 0 }); return s; };
test('a pole in the way does not stop it: an arrow that is only held takes it round, wherever it comes from', () => {
  let stuck = 0, n = 0; for (let i = 0; i < 400; i++) { const q = (k) => { const v = Math.sin((i + 1) * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); }, x = -1.45 + 2.9 * q(1), y = -1.45 + 2.9 * q(2), way = Math.floor(8 * q(4)) * Math.PI / 4, go = { x: Math.round(Math.cos(way)), y: Math.round(Math.sin(way)) }; if (core.POLES.some((p) => Math.hypot(p.x - x, p.y - y) < 0.40)) continue; const s = alone(x, y, 2 * Math.PI * q(3), i % 2 > 0), r = s.robots[0]; let still = 0; n++;
    for (let t = 0; t < 3; t += core.STEP) { core.step(s, go); if (!(go.x * r.x > 1.32 || go.y * r.y > 1.32) && Math.hypot(r.vx, r.vy) < 0.1 && t > 0.3) still += core.STEP; } stuck += still > 1; } assert.ok(stuck / n < 0.03, `${stuck} of ${n}`);
});
test('the ring is green when a press takes the cone; with a pole before the claw one press is enough too, the robot steps aside', () => {
  let before = 0; for (const [x, y] of [[-0.16, -1.01], [0.16, -1.01], [0.29, -0.92], [-0.29, -0.92], [-0.80, -0.90]]) for (const held of [false, true]) {
    const goal = { x: x < 0 ? -0.8 : 0.8, y: -1.7 }, d = Math.hypot(goal.x - x, goal.y - y), s = alone(x, y, Math.atan2(goal.y - y, goal.x - x) - Math.asin(core.BOT.side / d)), r = s.robots[0]; for (let i = 0; i < 6; i++) core.step(s, {}); const far = Math.hypot(r.source.x - r.x, r.source.y - r.y), way = core.inWay(r, far); before += way !== 0; assert.equal(core.ready(r), way === 0, `${x} ${y}`);
    let took = false; for (let i = 0; i < 240 && !took; i++) { core.step(s, { act: held || i < 12 }); took = s.events.some((e) => e.type === 'take'); } assert.ok(took, `${x} ${y} ${held ? 'held' : 'tapped'}`); } assert.ok(before >= 4, `${before}`);
});
test('the automatic part can be watched faster: the same thing happens, in a quarter of the steps; no event carries a number the runner would take for its own', () => {
  const told = [false, true].map((fast) => { const s = core.create({ seed: 3 }); let n = 0; const all = []; while (s.phase !== 'switch') { core.step(s, { go: true, fast }); if (s.phase === 'own') n++; for (const e of s.events) { assert.equal(e.n, undefined); if (e.type === 'placed') all.push(`${e.k} ${e.pole}`); } } return { n, all, scores: [...s.scores], at: s.robots.map((r) => r.x.toFixed(6)) }; }); assert.deepEqual({ ...told[1], n: 0 }, { ...told[0], n: 0 }); assert.ok(told[1].n < told[0].n * 0.27, `${told[0].n} ${told[1].n}`);
  let lines = 0; const s = core.create({ seed: 3 }), who = core.bot(0.95); while (!core.result(s)) { core.step(s, who(s)); for (const e of s.events) { assert.equal(e.n, undefined, e.type); lines += e.type === 'line' && e.many > 0; } } assert.ok(lines > 3);
});
test('the same seed and the same hand: the same match', () => { const a = match(person(PEOPLE.average, 5), { seed: 5 }), b = match(person(PEOPLE.average, 5), { seed: 5 }); assert.deepEqual(a, b); });
test('who wins: an average hand on keys most of the first and fewer later, never everything; nobody by doing nothing or by leaning on the keys; who never lets go of Space still plays', () => {
  const won = (who, level, n = 24) => { let k = 0, placed = 0; for (let seed = 101; seed < 101 + n; seed++) { const r = match(typeof who === 'function' ? who : person(who, seed), { seed, level }); k += r.ok; placed += r.placed; } return { won: k / n, placed: placed / n }; };
  const first = won(PEOPLE.average, 0, 40), last = won(PEOPLE.average, 2), best = [0, 2].map((l) => { let k = 0; for (let seed = 1; seed <= 24; seed++) k += match(core.bot(0.95), { seed, level: l }).ok; return k / 24; }); console.log('average', first, last, 'best', best);
  assert.ok(first.won >= 0.45 && first.won <= 0.95, `first ${first.won}`); assert.ok(last.won < first.won && last.won > 0.03, `last ${last.won}`); assert.ok(best[0] > 0.65 && best[1] > 0.2 && best[1] < 0.85, `best ${best}`);
  assert.ok(won(idle, 0, 12).won <= 0.1); assert.ok(won(holding(1, 1), 0, 12).won <= 0.2); const grip = won(PEOPLE.gripper, 0, 12); console.log('never lets go of Space', grip); assert.ok(grip.placed > 9, `grip ${grip.placed}`);
});
