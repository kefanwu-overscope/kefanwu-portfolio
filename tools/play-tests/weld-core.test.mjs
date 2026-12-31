// The rules of TIG Master. node --test tools/play-tests/weld-core.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as W from '../../play/20270204/weld-core.js';
import { onKeys } from './weld-keys.mjs';

const { STEP, PIECES, SEAM, STATIONS, STATION, FAULT } = W, piece = (key) => W.pieceOf(key), between = (v, lo, hi, what = '') => assert(v >= lo && v <= hi, `${what} ${v} is not in ${lo} to ${hi}`);
// How a practised hand goes along each piece, mm/s, and where it holds the arc (mm to the thicker side): the hand of these tests, not of the game.
const PACE = { corner: 2.6, butt: 2.2, lap: 2.4, thick: 1.5, tube: 2.0, uneven: 2.2, thin: 3.0 }, AIM = { uneven: -0.9, tube: -0.5 };
// A machine's hand: one current (or a rule for it), one pace, a dab every so often; it waits for the first puddle.
function weld(key, amps, { pace = PACE[key], y = AIM[key] ?? 0, rod = true, tempo = null, seed = 3, each = null, scrap = false } = {}) {
  const p = piece(key), s = W.create({ seed, options: { piece: key, scrap } }), every = tempo ?? W.PITCH * p.wide / pace; let x = 2, go = false, tap = 0.2, down = 0, formed = null; const rows = [];
  for (let n = 0; n < 60 * 120 && !s.end; n++) {
    if (formed === null && s.pool.width > 0.8 * p.wide) formed = s.t; if (!go && (s.pool.width > 0.85 * p.wide || s.t > 3)) go = true; if (go) { x = Math.min(SEAM, x + pace * STEP); if ((tap -= STEP) <= 0) { tap += every; down = 5; } }
    W.step(s, { x, y, arc: true, rod: rod && down-- > 0, current: W.placeOf(typeof amps === 'function' ? amps(s) : amps) }); each?.(s); if (s.pool.on && s.torch.x > 20 && s.torch.x < 60) rows.push([s.pool.a + s.pool.b, s.pool.length, s.pool.height, s.pool.sag]);
  }
  const mean = (k) => rows.reduce((q, r) => q + r[k], 0) / Math.max(1, rows.length); return { s, r: s.end, formed, width: mean(0), long: mean(1), high: mean(2), sag: mean(3), slim: mean(1) / mean(0) };
}
// The current that holds the right width of puddle, from one end of the seam to the other.
const found = new Map(); function best(key) { if (!found.has(key)) { const p = piece(key), list = []; let I = 60; const o = weld(key, (s) => { I = Math.min(300, Math.max(10, I * (1 + 0.9 * STEP * (s.pool.on ? (p.wide - s.pool.width) / p.wide : 0.9)))); list.push([s.torch.x, I]); return I; }); const at = (a, b) => { const l = list.filter(([x]) => x > a && x < b); return l.reduce((q, [, i]) => q + i, 0) / l.length; }; found.set(key, { near: at(12, 20), mid: at(30, 42), far: at(56, 64), run: o }); } return found.get(key); }

test('Conduction stays inside its stability limit on every piece, and makes or loses no heat', () => {
  assert(W.CONDUCT_LIMIT < 1);
  for (const p of PIECES) { const top = new Array(W.NX * W.NY).fill(0), root = [...top], { face, root: low } = W.gridOf(p), D = [...W.CELLS].reverse().concat(W.CELLS), { many } = W.gridOf(p), sum = () => { let q = 0; for (let c = 0; c < top.length; c++) q += many[c % W.NY] * (top[c] * face[c % W.NY] + root[c] * low[c % W.NY]) * D[c % W.NY] * W.DX; return q; };
    const middle = (W.NX >> 1) * W.NY + W.NS; top[middle] = 14; top[middle - 1] = 12; root[middle + 1] = 9; const was = sum(), bridge = new Array(W.NX).fill(1); for (let i = 0; i < 600; i++) { W.conduct(top, root, bridge, p, true); assert(Math.min(...top, ...root) > -1e-9, `${p.key}: a cell went under the room's heat`); } assert(Math.abs(sum() / was - 1) < 1e-6, `${p.key}: ${sum()} of ${was}`); }
});
test('At least six pieces of clearly different thickness and joint, each written as a drawing writes it', () => {
  assert(PIECES.length >= 6); assert(new Set(PIECES.map((p) => p.joint)).size >= 5); assert(new Set(PIECES.map((p) => W.written(p))).size >= 6); for (const p of PIECES) assert.match(W.written(p), /^\d(\.\d)? mm to \d(\.\d)? mm$/); assert.equal(PIECES[0].rod, false, 'the first one is heat and speed alone');
});
test('The best current of a piece is one steady figure: the same at both ends within a tenth, near a textbook\'s ampere for a thousandth of an inch on plain butt joints', (t) => {
  for (const p of PIECES) { const b = best(p.key), rule = p.thick[1] / 0.0254; t.diagnostic(`${p.key} ${W.written(p)}: ${b.near.toFixed(0)}, ${b.mid.toFixed(0)}, ${b.far.toFixed(0)} A`); for (const v of [b.near, b.far]) between(v / b.mid, 0.9, 1.11, `${p.key}: drift`); if (p.joint === 'butt' || p.joint === 'corner') between(b.mid / rule, 0.85, 1.25, p.key); assert(b.run.r.ok, `${p.key} ${b.run.r.worst}`); }
  assert(best('thin').mid < best('corner').mid && best('corner').mid < best('butt').mid && best('butt').mid < best('thick').mid, 'thicker wants more');
});
test('One current held still from end to end passes, a sixth less or more does not pass everywhere, a third off never', () => {
  for (const p of PIECES) { const I = best(p.key).mid; assert(weld(p.key, I).r.ok, `${p.key} at ${I}`); assert(!weld(p.key, 0.66 * I).r.ok, `${p.key} too cold`); assert(!weld(p.key, 1.34 * I).r.ok, `${p.key} too hot`); }
});
test('Five puddles that look different: on every piece each two of them differ in at least two things one can see, or in width by a third', (t) => {
  for (const p of PIECES) { const I = best(p.key).mid, v = PACE[p.key], tempo = W.PITCH * p.wide / v, all = { cold: weld(p.key, 0.74 * I, { tempo }), right: weld(p.key, I, { tempo }), hot: weld(p.key, 1.32 * I, { tempo }), fast: weld(p.key, I, { tempo, pace: 1.8 * v }), slow: weld(p.key, I, { tempo, pace: 0.5 * v }) };
    // width by a sixth; slimness by a seventh; crown by a twelfth of the bead; hanging or a hole; the arc's own size by a tenth (weld.js draws it with the amperes to the power of 0.45)
    const look = (o, name) => ({ arc: ({ cold: 0.74, hot: 1.32 }[name] ?? 1) ** 0.45, width: o.width / p.wide, slim: o.slim, high: o.high / p.wide, hangs: Math.max(o.sag, o.s.hole.includes(1) ? 1 : 0) }), D = (a, b) => [Math.abs(Math.log(a.width / b.width)) > 0.15, Math.abs(Math.log(a.slim / b.slim)) > 0.13, Math.abs(a.high - b.high) > 0.08, Math.abs(a.hangs - b.hangs) > 0.25, Math.abs(Math.log(a.arc / b.arc)) > 0.1].filter(Boolean).length + (Math.abs(Math.log(a.width / b.width)) > 0.29 ? 1 : 0);
    const names = Object.keys(all), seen = Object.fromEntries(names.map((n) => [n, look(all[n], n)])), weak = []; for (let i = 0; i < 5; i++) for (let k = i + 1; k < 5; k++) if (D(seen[names[i]], seen[names[k]]) < 2) weak.push(`${names[i]}/${names[k]}`);
    t.diagnostic(`${p.key}: ${names.map((n) => `${n} ${Object.values(seen[n]).map((q) => q.toFixed(2)).join(' ')}`).join(' | ')}${weak.length ? ` WEAK ${weak}` : ''}`); assert.deepEqual(weak, [], p.key); }
});
test('What goes wrong is what a shop would find', () => {
  const I = (key) => best(key).mid, has = (o, ...names) => assert(names.some((n) => o.r.worst.includes(n)), `${o.r.piece}: ${o.r.worst}, not ${names}`);
  has(weld('uneven', 0.6 * I('uneven')), 'cold', 'lump', 'side'); has(weld('butt', I('butt'), { pace: 0.5 * PACE.butt }), 'hole'); has(weld('thin', 1.5 * I('thin')), 'hole', 'wide'); has(weld('butt', I('butt'), { rod: false }), 'bare', 'undercut'); has(weld('lap', I('lap'), { y: -3.4 }), 'side', 'off', 'hole'); has(weld('thick', I('thick'), { tempo: 0.4 }), 'tall');
  const cold = weld('tube', 0.6 * I('tube')); assert(!cold.r.passes.bend && cold.r.angle < 45); const good = best('tube').run.r; assert(good.passes.bend && good.angle === 90);
});
test('A scrap can be tried as long as one likes and never counts; the piece itself gets one run', () => {
  const s = W.create({ seed: 5, options: { piece: 'lap' } }); const hands = (x, more) => ({ x, y: 0, current: 0.7, arc: true, rod: false, ...more }); assert(s.scrap);
  for (let round = 0; round < 3; round++) { for (let i = 0; i < 240; i++) W.step(s, hands(2 + i / 40)); assert(s.torch.on && s.seen.some((v, i) => v && i > 12)); for (let i = 0; i < 400; i++) W.step(s, hands(5, { arc: false })); assert.equal(s.phase, 'done'); assert.equal(W.result(s), null); W.step(s, hands(2)); assert.equal(s.scraps, round + 1); assert.equal(s.phase === 'done', false); }
  W.step(s, hands(2, { fresh: true })); assert.equal(s.scraps, 4); W.step(s, hands(2, { arc: false })); W.step(s, hands(2, { arc: false, next: true })); assert.equal(s.scrap, false); assert(!s.seen.some((v, i) => v && i > 12 && i < STATIONS - 12), 'a clean piece'); const at = s.torch.current; W.step(s, { arc: false }); assert.equal(s.torch.current, at, 'the machine stays as it was set');
  let n = 0; while (!s.end && n++ < 60 * 200) W.step(s, hands(Math.min(SEAM, 2 + n / 25), { rod: n % 45 < 5 })); assert(s.end && s.end.scraps === 5, `${s.end?.scraps}`); const score = s.end.score; for (let i = 0; i < 300; i++) W.step(s, hands(2, { next: true, fresh: true })); assert.equal(s.end.score, score);
});
test('Nothing in the rules names the current that would be right, or a way to turn it', () => {
  const s = W.create({ seed: 1 }), words = [...Object.values(W.FOUND), ...Object.values(W.EVENTS), ...PIECES.map((p) => p.name)].join(' | '); assert(!/current|amp|more|less|too |hot\b|cold|slower|faster|best|right|raise|lower/i.test(words), words); assert(!/best|ideal|wanted|target|green|ring|cue|advice/i.test(JSON.stringify(Object.keys(s))), Object.keys(s).join());
  assert(!Object.keys(W.EVENTS).some((k) => /warn|good|hot|cold/.test(k))); for (const p of PIECES) assert(!('amps' in p) && !('current' in p), 'no piece carries its current'); assert(!/[^\x20-\x7e]/.test(words)); assert.equal(new Set(PIECES.map((p) => W.create({ seed: 1, options: { piece: p.key } }).torch.current)).size, 1, 'every piece opens at the same place of the dial');
});
test('The players see the puddle and nothing else, and see it late', () => {
  const FACE = ['seed', 'tick', 'phase', 'scrap', 'piece', 'torch', 'pool', 'hole', 'metal'], PART = { torch: ['current', 'amps', 'on', 'burn', 'x', 'y'], pool: ['on', 'a', 'b', 'length', 'height', 'sag', 'joined'] }, only = (o, keys, name) => new Proxy(o, { get(target, key) { assert(typeof key === 'symbol' || keys.includes(key), `a player looked at ${name}.${String(key)}`); return PART[key] ? only(target[key], PART[key], key) : target[key]; } });
  for (const skill of [0, 1]) { const s = W.create({ seed: 4, options: { piece: 'butt' } }), play = W.bot(skill); for (let i = 0; i < 60 * 30 && !s.end; i++) W.step(s, play(only(s, FACE, 'state'))); assert(s.t > 5); }
  for (const [name, p] of Object.entries(W.PLAYERS)) { assert(p.react >= 0.25, `${name} is quicker than a person`); const a = W.create({ seed: 9, options: { piece: 'corner' } }), b = W.create({ seed: 9, options: { piece: 'corner' } }), one = W.player(p), two = W.player(p); for (let i = 0; i < 300; i++) { W.step(a, one(a)); W.step(b, two(b)); } let late = 0; for (let i = 0; i < 90; i++) { const x = one(a), other = { ...b, pool: { ...b.pool, a: b.pool.a * 3, b: b.pool.b * 3, sag: 0.9, length: 1 } }, y = two(other); if (JSON.stringify(x) !== JSON.stringify(y)) break; late++; W.step(a, x); W.step(b, x); } assert(late * STEP >= p.react - 2 * STEP, `${name} answers after ${(late * STEP).toFixed(2)} s`); }
});
test('Who looks finds the current of every piece, from the same opening place and whatever the dial says; who hardly looks does not', (t) => {
  const many = 5; for (const p of PIECES) { const by = [0, 0.5, 1].map((skill) => { let ok = 0, score = 0; for (let seed = 1; seed <= many; seed++) { const s = W.create({ seed, options: { piece: p.key } }), play = W.bot(skill); for (let i = 0; i < 60 * 300 && !s.end; i++) W.step(s, play(s)); ok += s.end?.ok ? 1 : 0; score += (s.end?.score ?? 0) / many; } return { ok, score: Math.round(score) }; }); t.diagnostic(`${p.key}: poor ${by[0].ok}/${many} ${by[0].score}, middling ${by[1].ok}/${many} ${by[1].score}, good ${by[2].ok}/${many} ${by[2].score}`); assert(by[2].ok >= many - 1, p.key); assert(by[0].score < by[2].score); }
  // the same player at a machine whose figures lie: it does not go by them
  for (const lie of [0.6, 1.5]) { const s = W.create({ seed: 2, options: { piece: 'lap' } }), play = W.bot(1); for (let i = 0; i < 60 * 300 && !s.end; i++) { const a = play(s); W.step(s, { ...a, current: W.placeOf(W.ampsOf(a.current) * lie) }); s.torch.current = a.current; } assert(s.end?.ok, `with ${lie} of what the dial says`); }
});
test('With keys alone the same players get there', (t) => { for (const p of PIECES) { const all = [1, 2, 3].map((seed) => onKeys(W, 1, { seed, piece: p.key }).end), mid = [1, 2, 3].map((seed) => onKeys(W, 0.5, { seed, piece: p.key }).end); t.diagnostic(`${p.key}: good ${all.map((r) => r?.score)}, middling ${mid.map((r) => r?.score)}`); assert(all.filter((r) => r?.ok).length >= 2, `${p.key} ${all.map((r) => r?.worst)}`); } });
test('A key is a small step: a touch of an arrow half a millimetre at most, of W or S under four per cent, and nothing moves by itself', () => {
  const touch = (o, n = 3) => { const hand = { x: 20, y: 0, current: 0.6 }, k = W.keyHand(); for (let i = 0; i < 120; i++) W.byKeys(hand, k, i < n ? o : {}); return hand; }; between(touch({ along: 1 }).x - 20, 0.12, 0.6, 'a touch'); between(20 - touch({ along: -1 }).x, 0.12, 0.6, 'a touch back'); between(W.ampsOf(touch({ turn: 1 }).current) / W.ampsOf(0.6), 1.01, 1.04, 'W'); assert.deepEqual(touch({}), { x: 20, y: 0, current: 0.6 });
  const run = (n) => { const hand = { x: 5, y: 0, current: 0.6 }, k = W.keyHand(); for (let i = 0; i < n; i++) W.byKeys(hand, k, { along: 1 }); return hand.x - 5; }; between(run(60), 1.4, 3, 'one second held'); assert(run(240) > 3 * run(60));
  for (const p of PIECES) { const I = best(p.key).mid; between(Math.log(1.08 / 0.92) / Math.log(W.ampsOf(0.5 + W.KEYS.tooth) / W.ampsOf(0.5)), 4, 12, 'teeth in the window'); assert(I > W.AMPS[0] * 2 && I < W.AMPS[1] / 1.2, `${p.key} lies inside the dial`); }
});
test('The same seed gives the same run, and a run goes on from its JSON', () => {
  const go = (seed) => { const s = W.create({ seed, options: { piece: 'tube' } }), play = W.bot(0.5); for (let i = 0; i < 1500; i++) W.step(s, play(s)); return JSON.stringify(s); }; assert.equal(go(4), go(4)); assert.notEqual(go(4), go(5));
  const a = W.create({ seed: 8, options: { piece: 'butt', scrap: false } }), hands = (s) => ({ x: s.tick / 25, y: 0, current: 0.75, arc: true, rod: s.tick % 45 < 5 }); for (let i = 0; i < 700; i++) W.step(a, hands(a)); const b = JSON.parse(JSON.stringify(a)); for (let i = 0; i < 700; i++) { W.step(a, hands(a)); W.step(b, hands(b)); } assert.equal(JSON.stringify(a), JSON.stringify(b));
});
test('Junk does no harm and every piece ends', () => {
  const junk = [null, undefined, {}, { x: NaN, y: Infinity, current: 'x', rod: 'yes', arc: 1 }, { x: -1e9, y: 1e9, current: 9, arc: true, rod: true, gap: NaN }, { x: 1e9, current: -3, arc: true, gap: 0 }], finite = (v) => (typeof v === 'number' ? Number.isFinite(v) : v && typeof v === 'object' ? Object.values(v).every(finite) : true);
  for (const p of [...PIECES, { key: 'nonsense' }]) { const s = W.create({ seed: 6, options: { piece: p.key, scrap: false, current: NaN } }); for (let i = 0; i < 60 * 200 && !s.end; i++) W.step(s, i % 7 ? { x: (i / 60) * 2, y: 0, current: 0.9, arc: true, rod: i % 30 < 9 } : junk[(i / 7) % junk.length | 0]); assert(finite(s), p.key); assert(s.end && Number.isInteger(s.end.score) && s.end.score >= 0 && s.end.score <= 10000, p.key); }
  const idle = W.create({ seed: 1, options: { scrap: false } }); let n = 0; while (!idle.end && n++ < 60 * 700) W.step(idle, {}); assert(idle.end && !idle.end.ok);
});
test('Heat colours run in their order out from the bead, and wider with more heat', () => { const band = (o) => { const row = Math.round(36 + W.MARGIN) * W.NY; let far = 0; for (let j = 0; j < W.NS; j++) if (o.s.plate.peak[row + W.NS - 1 - j] > 380) far = -W.PLATE_Y[W.NS - 1 - j]; return far; }, I = best('butt').mid; assert(band(weld('butt', 1.2 * I)) > band(weld('butt', 0.8 * I))); for (let i = 1; i < W.TINT.length; i++) assert(W.TINT[i][0] > W.TINT[i - 1][0]); });
test('Every moment is told once and only moments that have a name', () => { const seen = {}; for (const [key, amps] of [['butt', 60], ['thin', 90], ['thick', 300]]) weld(key, amps, { each: (s) => { for (const e of s.events) { assert(W.EVENTS[e.type], e.type); assert(Number.isFinite(e.x)); seen[e.type] = (seen[e.type] ?? 0) + 1; } } }); assert.equal(seen.done, 3); assert(seen.strike >= 3 && seen.lump && seen.hole); });
test('The rules stand alone: no three.js, no page, no clock, no chance', () => { const text = readFileSync(new URL('../../play/20270204/weld-core.js', import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, ''); assert(!/\bimport\b|document|window|Date|performance|Math\.random/.test(text)); });
test('A step is cheap', (t) => { const s = W.create({ seed: 1, options: { piece: 'thick', scrap: false } }), play = W.bot(1); for (let i = 0; i < 600; i++) W.step(s, play(s)); const from = process.cpuUsage().user; for (let i = 0; i < 600; i++) W.step(s, play(s)); const ms = (process.cpuUsage().user - from) / 1000 / 600; t.diagnostic(`${ms.toFixed(3)} ms`); assert(ms < 1.2); });
