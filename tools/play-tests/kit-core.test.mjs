// The rules of the build of STRING THEORY: contract, order, screws, leads, strings, keys, the guitar that comes out, and the people it was tuned for.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as core from '../../play/20270204/kit-core.js';
import * as P from '../../play/20270204/kit-parts.js';
import { DEVICES, SKILLS, many, row, run } from './kit-people.mjs';

const hold = (s, input, seconds) => { const heard = []; for (let n = Math.round(seconds / core.STEP); n > 0; n--) { core.step(s, input); heard.push(...s.events.map((e) => ({ ...e }))); } return heard; };
const once = (s, input) => { core.step(s, input); const heard = s.events.map((e) => ({ ...e })); core.step(s, {}); heard.push(...s.events); return heard; };
const types = (heard) => heard.map((e) => e.type);
// carries something with the mouse: down on it, along, turned right, let go
const carry = (s, from, to, turn = 0) => { const heard = hold(s, { at: from }, 0.05); heard.push(...hold(s, { at: from, down: true }, 0.4)); for (let i = 1; i <= 40; i++) { core.step(s, { at: from.map((v, k) => v + (to[k] - v) * i / 40), down: true }); heard.push(...s.events); } for (; turn > 0; turn--) { core.step(s, { at: to, down: true, turn: 1 }); heard.push(...s.events); } heard.push(...hold(s, { at: to }, 0.02)); return heard; };
const quarters = (s, id) => { const goal = core.seatOf(s, id).turn; return (((goal - s.pieces[id].turn) % 4) + 4) % 4; };
const place = (s, id, more = 0) => carry(s, s.pieces[id].at, core.seatOf(s, id).at, quarters(s, id) + more), pour = (s, l) => carry(s, s.packets[l].at, core.seatOf(s, P.PACKETS[l].of).at);
// plays with the best bot until a moment
const until = (seed, done, options = {}) => { const s = core.create({ seed, options }), act = core.bot(1, { seed }); for (let n = 0; n < 40000 && !s.done; n++) { core.step(s, act(s)); if (done(s)) return s; } assert.fail('the moment never came'); };

test('the contract of the frame: plain steps, whole points, the same go twice', () => {
  assert.ok(core.STEP > 0 && core.STEP <= 1 / 30); const a = run({ seed: 5, skill: 0.7 }), b = run({ seed: 5, skill: 0.7 }); assert.deepEqual(core.guitarOf(a.state), core.guitarOf(b.state)); assert.equal(a.total, b.total); assert.ok(Number.isInteger(a.score) && a.score > 0 && a.ok && a.finished);
  const s = core.create({ seed: 5 }); assert.equal(core.result(s), null); assert.ok(core.view(s).every(Number.isFinite)); assert.equal(core.view(s).length, core.VIEW.time + 1); assert.ok(core.view(a.state).every(Number.isFinite)); assert.equal(core.view(s)[core.VIEW.end], s.end); core.step(s, undefined); assert.equal(s.time, 0, 'the clock waits for the first touch');
  const bot = core.bot(0.85), t = core.create({ seed: 9 }); for (let n = 0; n < 20000 && !t.done; n++) core.step(t, bot(t)); assert.equal(t.done, 'built'); assert.equal(core.figure(a.score), core.figure(6000 - Math.round(10 * a.total))); assert.equal(core.figure(6000 - 837), '1:23.7'); assert.equal(core.figure(6000 - 600), '1:00.0');
});
test('a bench nobody works at closes by itself', () => { const s = core.create({ seed: 1 }); once(s, { take: true }); for (let n = 0; n < core.LIMIT / core.STEP + 5 && !s.done; n++) core.step(s, {}); assert.equal(s.done, 'closed'); const r = core.result(s); assert.equal(r.finished, false); assert.equal(r.score, 0); assert.equal(r.ok, false); });
test('a wrong grip costs seconds and says why; the right one does not', () => {
  for (const [id, why] of [['guard', 'Pickup first'], ['bridge', 'Pickup first'], ['controls', 'Pickguard first'], ['jack', 'Pickguard first'], ['shield', 'Bridge first']]) { const s = core.create({ seed: 3 }), heard = hold(s, { at: s.pieces[id].at, down: true }, 0.05).filter((e) => e.type === 'wrong'); assert.equal(heard.length, 1); assert.equal(heard[0].why, why); assert.equal(s.added, core.WRONG); assert.equal(s.hand, null); assert.ok(why.split(' ').length <= 4); }
  const s = core.create({ seed: 3 }), early = hold(s, { at: s.packets.A.at, down: true }, 0.02).find((e) => e.type === 'wrong'); assert.equal(early.why, 'Part first'); hold(s, {}, 0.6);
  assert.ok(types(place(s, 'front')).includes('seat')); assert.equal(s.added, core.WRONG); assert.ok(types(carry(s, s.packets['1'].at, core.seatOf(s, 'front').at)).includes('pour')); assert.equal(core.work(s), 'fasten');
});
test('a packet on the wrong part, a part on another\'s place', () => {
  const s = core.create({ seed: 4 }); place(s, 'front'); place(s, 'rear'); const heard = carry(s, s.packets['1'].at, core.seatOf(s, 'rear').at).filter((e) => e.type === 'wrong'); assert.deepEqual(heard.map((e) => e.why), ['Wrong packet']); assert.equal(s.packets['1'].open, false); hold(s, {}, 0.6);
  const t = core.create({ seed: 4 }), not = carry(t, t.pieces.neck.at, core.seatOf(t, 'rear').at).filter((e) => e.type === 'wrong'); assert.deepEqual(not.map((e) => e.why), ['Not there']);
});
test('a pickup the wrong way round does not seat; turned over its seat it does', () => {
  const s = core.create({ seed: 6 }), heard = place(s, 'rear', 2); assert.ok(types(heard).includes('turnit')); assert.equal(heard.find((e) => e.type === 'turnit').why, 'Wrong way round'); assert.equal(s.pieces.rear.on, false); assert.equal(s.added, 0, 'that costs no seconds, only the time it takes'); once(s, { turn: 1 }); assert.equal(s.pieces.rear.on, false); assert.ok(types(once(s, { turn: 1 })).includes('seat')); assert.equal(s.pieces.rear.on, true);
  const t = core.create({ seed: 6 }); assert.ok(types(place(t, 'front', 2)).includes('seat'), 'the neck pickup looks the same both ways round, so both ways are right');
});
test('a seat takes what comes near enough, more of it under a thumb', () => {
  const near = (reach, by) => { const s = core.create({ seed: 6 }), to = core.seatOf(s, 'neck').at, from = s.pieces.neck.at; for (const input of [{ at: from }, { at: from, down: true }]) hold(s, { ...input, reach }, 0.3); while (quarters(s, 'neck') !== 0 && s.hand.turn !== 0) core.step(s, { at: from, down: true, reach, turn: 1 }); hold(s, { at: [to[0] + by, to[1]], down: true, reach }, 0.1); hold(s, { at: [to[0] + by, to[1]], reach }, 0.02); return s.pieces.neck.on; };
  assert.equal(near(6, 9), true); assert.equal(near(6, 12), false); assert.equal(near(30, 20), true); assert.equal(near(30, 27), false);
});
test('a part goes in where its seat is seen, not where the bench under it lies', () => {
  const eye = [-60, -640, 420], far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]); // an eye in front of the bench, as low as a phone has it
  const put = (s, at) => { core.step(s, { eye }); const from = s.pieces.front.at, turn = quarters(s, 'front'), aim = at(s), path = (to, down) => { const heard = []; for (let i = 1; i <= 40; i++) { core.step(s, { eye, reach: 14, at: from.map((v, k) => v + (to[k] - v) * i / 40), down }); heard.push(...s.events.map((e) => ({ ...e }))); } return heard; };
    hold(s, { eye, at: from }, 0.05); hold(s, { eye, at: from, down: true }, 0.2); for (let i = 0; i < turn; i++) { hold(s, { eye, at: from, down: true, act: true }, 0.03); hold(s, { eye, at: from, down: true }, 0.03); } const heard = path(aim, true); const over = s.hand?.over; heard.push(...hold(s, { eye, at: aim }, 0.1)); return { heard: types(heard), over }; };
  const s = core.create({ seed: 5 }), seen = put(s, () => core.seatSeen(s, 'front')); assert(far(core.seatSeen(s, 'front'), core.seatOf(s, 'front').at) > 20, 'the two places lie well apart'); assert.equal(seen.over, true, 'it is known before one lets go'); assert(s.pieces.front.on, 'let go where the mark is seen'); assert(!seen.heard.includes('back'));
  const t = core.create({ seed: 5 }), under = put(t, () => { const [a, b] = [core.seatSeen(t, 'front'), core.seatOf(t, 'front').at]; return b.map((v, k) => v + (v - a[k]) * 2); }); assert(!under.over); assert(!t.pieces.front.on); assert(under.heard.includes('back') || t.hand?.loose, 'beside it, it does not go in');
  const u = core.create({ seed: 5 }); assert.deepEqual(core.seatSeen(u, 'front'), core.seatOf(u, 'front').at, 'without an eye it is the seat itself');
});
test('the first arrow marks what is asked for, the next one goes on from there', () => {
  const s = core.create({ seed: 4 }); once(s, { go: [1, 0] }); assert.equal(s.cursor.id, core.next(s).id); const first = JSON.stringify(s.cursor); once(s, { go: [1, 0] }); assert.notEqual(JSON.stringify(s.cursor), first);
});
test('screws: too soon is loose and can be tightened later, too far strips, right holds', () => {
  const s = until(2, (q) => q.letter === 'A'); hold(s, {}, core.STEP * 90); const one = s.packets.A.screws, rate = core.DRIVE.A; s.streak = 0;
  assert.ok(types([...hold(s, { act: true }, rate * 0.7 + 0.04), ...hold(s, {}, 0.02)]).includes('loose')); assert.equal(s.screw, 1, 'the next one by itself'); assert.ok(types([...hold(s, { act: true }, rate * 1.0 + 0.04), ...hold(s, {}, 0.02)]).includes('tight'));
  const heard = hold(s, { act: true }, rate * 1.4 + 0.1); assert.ok(types(heard).includes('strip')); assert.equal(one[2].p, 0); assert.equal(s.count.stripped, 1); hold(s, {}, core.NEW_SCREW); assert.equal(s.screw, 2);
  for (let k = 0; k < 3; k++) { hold(s, { act: true }, rate + 0.04); hold(s, {}, 0.05); } hold(s, {}, 1.2); assert.equal(s.packets.A.done, true); assert.equal(core.care(s).loose, 1); const loose = core.slack(s); assert.equal(loose.length, 1); const at = core.holeAt(s, 'A', 0); hold(s, { at }, 0.4); hold(s, { at, down: true }, rate * 0.28 + 0.05); hold(s, { at }, 0.05); assert.equal(core.care(s).loose, 0, `${one[0].p}`);
});
test('the four bridge screws are all started before one is tightened', () => {
  const s = until(2, (q) => q.letter === 'B'); hold(s, {}, 0.8); const added = s.added, heard = hold(s, { act: true }, 0.9); const shift = heard.find((e) => e.type === 'shift'); assert.ok(shift); assert.equal(s.added - added, core.SHIFT); assert.equal(s.packets.B.screws[0].p, 0); hold(s, {}, 0.05);
  for (let k = 0; k < 4; k++) { assert.equal(s.screw, k); hold(s, { act: true }, 0.32); hold(s, {}, 0.05); } assert.ok(s.packets.B.screws.every((one) => one.p >= core.STARTED && one.p < core.DRIVEN)); assert.equal(s.screw, 3, 'on from the last one'); const { p } = s.packets.B.screws[3]; hold(s, { act: true }, (1 - p) * core.DRIVE.B + 0.04); hold(s, {}, 0.02); assert.equal(s.packets.B.screws[3].word, 'tight'); assert.equal(s.screw, 0);
});
test('a spring screw is set to a height and can be turned back', () => { const s = until(2, (q) => q.letter === '1'); hold(s, {}, 0.8); hold(s, { act: true }, core.DRIVE[1] * 0.8 + 0.04); hold(s, {}, 0.02); assert.equal(s.packets['1'].screws[0].word, 'high'); const at = core.holeAt(s, '1', 0); hold(s, { at, down: true }, core.DRIVE[1] * (s.packets['1'].screws[0].p - core.LEVEL) + 0.04); hold(s, {}, 0.02); assert.equal(s.packets['1'].screws[0].word, 'level'); });
test('leads: white fits white only, two yellow ones can be swapped, half in stays silent, and nobody says so', () => {
  const plug = (s, id, socket, push) => { const p = s.plugs[id].at, m = P.mouthOf(socket), heard = []; heard.push(...hold(s, { at: p }, 0.02), ...hold(s, { at: p, down: true }, 0.03)); for (let i = 1; i <= 20; i++) heard.push(...hold(s, { at: [p[0] + (m[0] - 1 - p[0]) * i / 20, p[1] + (m[1] - p[1]) * i / 20], down: true }, core.STEP)); heard.push(...hold(s, { at: [m[0] + push, m[1]], down: true }, 0.05), ...hold(s, { at: [m[0] + push, m[1]] }, 0.02)); return heard; };
  const start = () => { const s = until(8, (q) => core.work(q) === 'leads'); hold(s, {}, 0.6); return s; };
  let s = start(); const added = s.added; assert.equal(plug(s, 'jack', 'rear', 9).find((e) => e.type === 'wrong')?.why, 'Wrong color'); assert.equal(s.added - added, core.WRONG); assert.equal(s.plugs.jack.socket, null); hold(s, {}, 0.6);
  assert.ok(types(plug(s, 'front', 'rear', 9)).includes('click')); assert.ok(types(plug(s, 'rear', 'front', 9)).includes('click')); const quiet = [...plug(s, 'jack', 'jack', 4), ...hold(s, {}, 1)]; assert.ok(!types(quiet).includes('click')); assert.ok(quiet.some((e) => e.type === 'step')); assert.ok(!quiet.some((e) => e.why));
  let g = core.guitarOf(s); assert.deepEqual(g.lever, { bridge: 'front', neck: 'rear' }); assert.equal(g.out, false); assert.equal(core.soundOfKit(g).silent, true); assert.equal(core.care(s).silent, 1);
  s = start(); plug(s, 'front', 'front', 4); plug(s, 'rear', 'rear', 9); plug(s, 'jack', 'jack', 9); hold(s, {}, 1); g = core.guitarOf(s); assert.deepEqual(core.soundOfKit(g).places, [['rear'], ['rear'], []]); assert.equal(g.out, true);
});
test('a plug let go on its socket stands at the mouth, and the button pushes it in; beside every socket it goes home', () => {
  const s = until(5, (q) => core.work(q) === 'leads'); hold(s, {}, 1); const free = P.mouthOf('jack'), drop = (id, to) => carry(s, s.plugs[id].at, to);
  drop('jack', [free[0] + 5, free[1] + 3]); assert.deepEqual([s.plugs.jack.socket, s.plugs.jack.depth < 1, s.pushing], ['jack', true, 'jack']); assert(types(hold(s, { act: true }, 1)).includes('click')); assert.equal(s.plugs.jack.depth, 1);
  const heard = drop('rear', [s.plugs.rear.home[0] - 4, P.SLOPE + 60]); assert.equal(s.plugs.rear.socket, null); assert(heard.some((e) => e.type === 'back' && e.missed), 'and one is told'); assert.deepEqual(s.plugs.rear.at, s.plugs.rear.home);
});
test('a string is taken at the bridge on a computer, anywhere on a phone', () => {
  const wide = until(6, (q) => core.work(q) === 'strings'); hold(wide, {}, 1); assert(types(hold(wide, { at: [420, 0], down: true }, 0.1)).includes('elsewhere')); assert.equal(wide.hand, null); hold(wide, { at: [420, 0] }, 0.05);
  hold(wide, { at: [40, 10] }, 0.05); hold(wide, { at: [40, 10], down: true }, 0.1); hold(wide, { at: [500, 0], down: true }, 0.1); assert.equal(Math.round(wide.end), 500, 'the end is where the pointer is'); const heard = hold(wide, { at: [500, 0] }, 0.05); assert(types(heard).includes('slipped'));
  const tall = until(6, (q) => core.work(q) === 'strings', { layout: 'tall' }); hold(tall, {}, 1); hold(tall, { at: [200, 0] }, 0.05); hold(tall, { at: [200, 0], down: true }, 0.1); assert.equal(tall.hand?.kind, 'string'); assert.equal(tall.end, 0); hold(tall, { at: [248, 0], down: true }, 0.1); assert(tall.end > 200, 'half the way of the thumb is half the way to the nut');
});
test('strings go to their own post, thick to thin', () => {
  const s = until(8, (q) => core.work(q) === 'strings'); hold(s, {}, 0.6); const draw = (k, to) => { const from = [2, P.SADDLE[k][1]]; hold(s, { at: from, down: true }, 0.03); const heard = [...hold(s, { at: [from[0] + to, 0], down: true }, 0.1), ...hold(s, { at: [from[0] + to, 0] }, 0.02)]; return heard; }, added = s.added;
  assert.ok(types(draw(0, 300)).includes('slipped')); assert.equal(s.added, added); assert.equal(draw(0, P.POSTS[2][0]).find((e) => e.type === 'wrong').why, 'Wrong post'); hold(s, {}, 0.6); for (let k = 0; k < 6; k++) assert.ok(types(draw(k, P.POSTS[k][0])).includes('string'), `string ${k}`); assert.equal(core.work(s), 'tune');
  for (const x of [0, 40, 96, 120, 200]) assert.ok(Math.abs(P.alongBack('tall', P.along('tall', x)) - x) < 1e-9); assert.equal(P.along('wide', 300), 300);
});
test('keys: only a string that sounds can be found right, the needle holds, far too high it breaks', () => {
  const s = until(8, (q) => core.work(q) === 'tune'); hold(s, {}, 0.6); assert.ok(s.strings.every((one) => one.cents < -80)); const one = s.strings[0]; let n = 0; while (one.cents < -2 && n++ < 4000) core.step(s, { wind: 1 }); hold(s, {}, 0.5); assert.equal(one.left, false, 'it does not sound: nobody can know'); assert.ok(types(hold(s, { act: true }, 0.3).concat(hold(s, {}, 0.1))).includes('tuned')); assert.equal(s.key, 1);
  const heard = hold(s, { wind: 1 }, 3); assert.ok(types(heard).includes('snap')); assert.equal(core.work(s), 'strings'); assert.equal(s.count.broken, 1); const from = [2, P.SADDLE[1][1]]; hold(s, {}, 0.5); hold(s, { at: from, down: true }, 0.03); hold(s, { at: [from[0] + P.POSTS[1][0], 0], down: true }, 0.05); hold(s, { at: [from[0] + P.POSTS[1][0], 0] }, 0.02); assert.equal(s.key, 1); assert.equal(core.work(s), 'tune'); hold(s, {}, 0.5);
  once(s, { take: true }); assert.equal(s.strings[1].left, true); assert.ok(core.care(s).tune > 3, 'left flat: it costs seconds and stays flat'); const before = s.strings[2].cents; hold(s, { twist: -20, at: [728, 30], down: true }, 0.1); hold(s, { twist: 10, at: [728, 30], down: true }, core.STEP); assert.ok(s.strings[2].cents < before);
});
test('the guitar that comes out can be kept, read again and put right; nonsense cannot', () => {
  const r = run({ seed: 12, skill: 0 }), g = r.guitar, back = core.readGuitar(JSON.stringify(g)); assert.deepEqual({ ...back, seconds: 0 }, { ...g, seconds: 0 }); assert.equal(back.seconds, g.seconds);
  for (const bad of [null, '', '{', '{}', { ...g, v: 2 }, { ...g, cents: [0, 0] }, { ...g, cents: [0, 0, 0, 0, 0, 9999] }, { ...g, plugs: { ...g.plugs, jack: ['front', 1] } }, { ...g, screws: { ...g.screws, A: [1] } }, { ...g, screws: { ...g.screws, B: [1, 1, 1, 'x'] } }]) assert.equal(core.readGuitar(bad), null);
  for (let seed = 1; seed < 9; seed++) for (const device of Object.keys(DEVICES)) { const one = run({ seed, skill: 0, device }), wrong = core.faults(one.guitar); const fixed = run({ seed, skill: 1, device, options: { guitar: one.guitar } }); assert.equal(fixed.mended, true, `${device} ${seed}: ${wrong}`); assert.equal(fixed.score, 0, 'putting it right is no build'); assert.equal(fixed.left.silent, 0); assert.ok(fixed.left.seconds <= 2, `${device} ${seed}: ${JSON.stringify(fixed.left)}`); }
  // Tune again: every string once more, in tune or not; one that is right needs a pluck, and what one leaves alone stays as it was
  const kept = run({ seed: 3, skill: 1 }).guitar, some = core.create({ seed: 4, options: { guitar: kept } }), all = core.create({ seed: 4, options: { guitar: kept, all: true } }); assert.notEqual(core.work(some), 'tune'); assert.equal(core.work(all), 'tune'); assert.equal(all.key, 0); assert.ok(all.strings.every((one) => !one.left)); hold(all, {}, 0.6); for (let k = 0; k < 6; k++) { assert.equal(all.key, k); once(all, { take: true }); hold(all, {}, 0.3); } assert.equal(core.work(all), 'ready'); assert.deepEqual(core.guitarOf(all).cents, kept.cents);
  const whole = until(3, (s) => s.done), sound = core.soundOfKit(core.guitarOf(whole)); assert.deepEqual(sound, { silent: false, places: [['rear'], ['rear', 'front'], ['front']] });
});
test('everybody finishes; a good player needs 75 to 100 s, a first visitor about three minutes, and the target asks for a good go', () => {
  const good = [];
  for (const device of Object.keys(DEVICES)) {
    const at = Object.fromEntries(Object.entries(SKILLS).map(([name, skill]) => [name, row(many(24, { skill, device }))])); for (const [name, r] of Object.entries(at)) assert.equal(r.finished, 1, `${name} ${device}`);
    assert.ok(at.newcomer.median > 150 && at.newcomer.median < 240, `newcomer ${device}: ${at.newcomer.median}`); assert.ok(at.good.median > 72 && at.good.median < 100, `good ${device}: ${at.good.median}`); assert.ok(at.best.median < at.good.median && at.good.median < at.middling.median && at.middling.median < at.newcomer.median); assert.equal(at.middling.beaten, 0, `middling ${device}`); assert.ok(at.best.beaten > 0.9, `best ${device}`); good.push(at.good.beaten);
  }
  const share = good.reduce((a, b) => a + b, 0) / good.length; assert.ok(share > 0.25 && share < 0.7, `good players under the target: ${share}`);
});
