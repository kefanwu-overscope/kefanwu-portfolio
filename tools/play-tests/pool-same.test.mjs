// The table, the balls and the rules of 8-Ball and 9-Ball are what they were before the snooker table came (commit 034f91e9). Single shots: bit for bit. Whole games: the same shots put to both versions,
// shot by shot; every ball comes to rest at the same place and the rules say the same. Only how fast it was played back is another: since 2026-12-29 time is always true (the old one hurried the end of a long roll
// and slowed the last ball down), so the balls are moved in other slices of time. Not compared: the set shots of Practice, what is drawn while one aims and how well the computer plays; changed on purpose, with the single aiming line.
// The old files are read out of git into the temp folder; where that commit is not at hand, the marks below stand for it (they hold for this engine's sine only).
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as nowCore from '../../play/20270203/pool-core.js';
import * as nowShots from '../../play/20270203/pool-shots.js';
import * as nowPhysics from '../../play/20270203/pool-physics.js';

const BEFORE = '034f91e9', ENGINE = '24', MARKS = { games: 'd07047f82e24c950', shots: 'ce43b10bb2779266' };
const now = { core: nowCore, shots: nowShots, physics: nowPhysics }, root = fileURLToPath(new URL('../../', import.meta.url));
const old = await (async () => {
  const folder = mkdtempSync(join(tmpdir(), 'pool-before-'));
  try {
    for (const name of ['physics', 'shots', 'rules', 'bot', 'core']) writeFileSync(join(folder, `pool-${name}.js`), execFileSync('git', ['show', `${BEFORE}:play/20270119/pool-${name}.js`], { cwd: root, stdio: ['ignore', 'pipe', 'ignore'] }));
    writeFileSync(join(folder, 'package.json'), '{"type":"module"}'); const get = (name) => import(pathToFileURL(join(folder, `pool-${name}.js`)).href);
    return { core: await get('core'), shots: await get('shots'), physics: await get('physics') };
  } catch { return null; } finally { rmSync(folder, { recursive: true, force: true }); }
})();
const mark = (list) => createHash('sha256').update(list.join('\n')).digest('hex').slice(0, 16);

// whole games of today's version: every tenth step's state and every event, as text. hand: a player of this test's own, a little off, who reads only where the balls lie
const hand = (core, seed, miss) => {
  let r = seed, shot = -1, input = {}; const roll = () => { r = (Math.imul(r, 1664525) + 1013904223) >>> 0; return r / 4294967296 - 0.5; };
  return (s) => { if (s.phase !== 'set' && s.phase !== 'aim') return {}; if (s.shot !== shot) { shot = s.shot; const c = s.breaking ? null : core.openShots(s).find((x) => s.may.includes(x.ball)); input = { aim: c ? c.aim + 0.02 * miss * roll() : s.aim, tip: [0.5 * roll(), 0.6 * roll()], power: s.breaking ? 1 : 0.5 + 0.4 * roll() }; } return { ...input, shoot: s.phase === 'aim' }; };
};
function* games({ core }) {
  for (const mode of ['eight', 'nine']) for (const [seed, miss] of [[1, 3], [2, 1], [3, 0], [4, 0.6], [77, 2], [20939, 0.3]]) {
    const s = core.create({ seed, options: { mode } }), play = hand(core, seed, miss), sum = createHash('sha256'); let n = 0;
    while (!core.result(s) && n < 60000) { core.step(s, play(s)); if (n++ % 10 === 0) sum.update(JSON.stringify(s)); else if (s.events.length) sum.update(JSON.stringify(s.events)); }
    assert.ok(s.shot > 5, `${mode} ${seed}: ${s.shot} shots`); yield `${mode} ${seed} ${miss} ${n} ${sum.digest('hex')}`;
  }
}
// single shots out of a rack and out of what it leaves, at several step lengths, with the lines and the chances
function* shots({ core, shots: s, physics: p }) {
  let r = 5; const roll = () => { r = (Math.imul(r, 1664525) + 1013904223) >>> 0; return r / 4294967296; };
  for (let k = 0; k < 40; k++) {
    let { balls } = core.create({ seed: k + 1, options: { mode: k % 2 ? 'nine' : 'eight' } }); balls = p.playOut(balls, { aim: 0.02 * roll() - 0.3, tip: [0, 0], power: 1 }).balls; if (!p.inPlay(balls[0])) balls[0] = p.ball(0, -0.6, 0.1);
    const shot = { aim: roll() * 6.28, tip: [roll() * 0.8 - 0.4, roll() * 0.8 - 0.4], power: roll() }, own = p.copy(balls), log = []; p.strike(own[0], shot.aim, ...shot.tip, shot.power); for (let n = 0; n < 400; n++) p.advance(own, [1 / 120, 1 / 30, 0.13][k % 3], log);
    yield JSON.stringify([own, log, p.playOut(balls, shot, { slice: 1 / 40 }), s.preview(balls, shot, { before: 3, after: 1, object: 0.8, past: 0.35 }), s.chances(balls), s.place(balls, 0, balls[1].x, balls[1].y), s.free(balls, -1, 0, 1, 0, [0])]);
  }
}
// the old version and today's side by side, the same dials for both; after each shot the balls of the old one are put on today's table, so that a difference of a hair is not carried on into the next
const RULES = ['shot', 'turn', 'mode', 'may', 'breaking', 'inHand', 'kitchen', 'groups', 'made', 'run', 'score', 'fouls', 'turns', 'first'], WORST = 1e-6, { inPlay } = nowPhysics;
test('pool is what it was before snooker came: whole games, shot by shot', { skip: !old && `${BEFORE} is not at hand` }, (t) => {
  let shots = 0, worst = 0; for (const mode of ['eight', 'nine']) for (const [seed, miss] of [[1, 3], [2, 1], [3, 0], [4, 0.6], [77, 2], [20939, 0.3]]) {
    const pair = [now.core, old.core].map((core) => ({ core, s: core.create({ seed, options: { mode } }) })), play = hand(old.core, seed, miss), [mine, was] = pair.map((p) => p.s), rest = ({ core, s }, input) => { const from = s.shot; let n = 0; do core.step(s, s.phase === 'set' || s.phase === 'aim' ? (s.shot === from ? input : {}) : {}); while (n++ < 24000 && !core.result(s) && !(s.phase === 'aim' && s.shot !== from)); assert.ok(n < 24000); };
    for (const p of pair) while (p.s.phase !== 'aim') p.core.step(p.s, {}); for (let n = 0; n < 200 && !old.core.result(was); n++) {
      const at = `${mode} ${seed}, shot ${was.shot}`, input = play(was); for (const p of pair) rest(p, { ...input, shoot: p.s.phase === 'aim' }); shots++; const over = old.core.result(was); // (behind the result the others may still roll)
      if (!over) was.balls.forEach((b, i) => { const a = mine.balls[i]; assert.equal(a.id, b.id); assert.equal(inPlay(a), inPlay(b), `${at}: ball ${b.id}`); if (inPlay(b)) worst = Math.max(worst, Math.hypot(a.x - b.x, a.y - b.y)); }); assert.ok(worst < WORST, `${at}: ${worst} m apart`); for (const k of RULES) assert.deepEqual(mine[k], was[k], `${at}: ${k}`);
      const [a, b] = pair.map((p) => p.core.result(p.s)); assert.deepEqual([a?.winner, a?.why, a?.line], [b?.winner, b?.why, b?.line], at); mine.balls = structuredClone(was.balls);
    } assert.ok(old.core.result(was), 'played to its end');
  } t.diagnostic(`${shots} shots; no ball comes to rest more than ${worst.toExponential(1)} m from where it did`); assert.ok(shots > 100);
});
for (const [name, make] of [['games', games], ['shots', shots]]) test(`pool is what it was: ${name}`, (t) => {
  const mine = [...make(now)]; if (name === 'shots') { if (old) { let k = 0; for (const line of make(old)) assert.equal(mine[k], line, `${name} ${k++}`); assert.equal(mine.length, k); t.diagnostic(`${k} ${name} the same as at ${BEFORE}`); } else t.diagnostic(`${BEFORE} is not at hand`); }
  if (process.versions.node.split('.')[0] === ENGINE) assert.equal(mark(mine), MARKS[name]);
});
