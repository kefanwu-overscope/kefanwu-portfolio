// The built guitar's sound and the bench's, proved by measuring (nobody has heard them): a string that is wound rises by itself in the guitar's own voice,
// what one left wrong is heard, and a guitar that is as it should be sounds as the voice did before there was a bench.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as A from '../studio-play-20270119/guitar-analyse.mjs';
import { setupOf, chord, CHORD, PLAIN, WORDS } from '../../play/20270119/kit-voice.js';
import * as core from '../../play/20270119/kit-core.js';
import { BOARDS, PEDALS } from '../../play/20270119/guitar-pedals.js';
import { play as pedals, strum, at1 } from '../studio-play-20270119/pedals-measure.mjs';
import { PACKETS, LETTERS, LEAD_IDS } from '../../play/20270119/kit-parts.js';

const R = 48000, key = 'education', near = (x, s, f, from, seconds = 0.4, span = 90) => A.cents(x, R, A.hzOf(s, f), Math.round(from * R), Math.round(seconds * R), span);
const screws = (change = {}) => ({ ...Object.fromEntries(LETTERS.map((l) => [l, PACKETS[l].at.map(() => (PACKETS[l].kind === 'spring' ? core.LEVEL : 1))])), ...change }), guitar = (change = {}) => core.readGuitar({ v: 1, cents: [0, 0, 0, 0, 0, 0], plugs: Object.fromEntries(LEAD_IDS.map((id) => [id, [id, 1]])), screws: screws(), seconds: 80, ...change });
const play = (g, events, seconds = 1.4) => A.play([setupOf(g), ...events], seconds, { rate: R, key }).left, loud = (x, a = 0.1, b = 0.9) => A.dB(A.rms(x, a * R, b * R));

test('a guitar without a fault sounds, sample for sample, as the voice does by itself', () => {
  const events = chord().map((e, i) => ({ ...e, at: 0.05 + 0.4 * i })), a = A.play(events, 2, { rate: R, key }).left, b = play(guitar(), events, 2); assert.equal(a.length, b.length); let most = 0; a.forEach((v, i) => { most = Math.max(most, Math.abs(v - b[i])); }); assert.equal(most, 0);
});
test('every string is off by what it was left at, open and fretted', () => {
  for (const cents of [-35, -8, 6, 22]) for (const [s, f] of [[0, 0], [2, 7], [5, 0], [5, 12]]) { const list = [0, 0, 0, 0, 0, 0]; list[s] = cents; const got = near(play(guitar({ cents: list }), [{ t: 'pluck', s, f, v: 0.7, at: 0.05 }]), s, f, 0.3, 0.8); assert.ok(Math.abs(got - cents) < 1, `string ${s} fret ${f}: ${got.toFixed(1)} for ${cents}`); }
});
test('a ringing string rises while it is wound, step by step, and stands in tune at the end', () => {
  for (const s of [0, 3, 5]) { // from 60 cents flat to pitch in 0.8 s, sixty setups a second, as the bench sends them
    const wind = Array.from({ length: 49 }, (u, i) => ({ t: 'setup', cents: Array.from({ length: 6 }, (v, k) => (k === s ? Math.min(0, -60 + 60 * i / 48) : 0)), at: 0.3 + i / 60 })), x = A.play([{ ...PLAIN, cents: Array.from({ length: 6 }, (v, k) => (k === s ? -60 : 0)) }, { t: 'pluck', s, f: 0, v: 0.72, p: 0.19, at: 0.02 }, ...wind], 2.4, { rate: R, key }).left;
    const flat = near(x, s, 0, 0.1, 0.16), middle = near(x, s, 0, 0.62, 0.16), end = near(x, s, 0, 1.3, 0.8); assert.ok(Math.abs(flat + 60) < 9, `begins at ${flat}`); assert.ok(middle > -45 && middle < -12, `on its way at ${middle}`); assert.ok(Math.abs(end) < 1, `ends at ${end}`);
    // no click on the way: from one sample to the next never a larger step than the string itself makes at its start
    let step = 0, first = 0; for (let i = 1; i < x.length; i++) { const d = Math.abs(x[i] - x[i - 1]); if (i < 0.28 * R) first = Math.max(first, d); else step = Math.max(step, d); } assert.ok(step <= first, `${step} ${first}`);
  }
});
test('the chord at the end has all six strings, each at its note', () => {
  const x = play(guitar(), chord().map((e) => ({ ...e, at: 0.05 })), 2.5); CHORD.forEach((f, s) => { const hz = A.hzOf(s, f), here = A.tone(x, R, hz, 0.4 * R, 1.2 * R), beside = Math.max(A.tone(x, R, hz * 1.03, 0.4 * R, 1.2 * R), A.tone(x, R, hz * 0.97, 0.4 * R, 1.2 * R)); assert.ok(A.dB(here / beside) > 12, `string ${s}: ${A.dB(here / beside).toFixed(1)} dB over what lies beside it`); });
});
test('what was left wrong is heard: a silent lead, no lead to the jack, swapped leads, a low pickup, loose bridge screws', () => {
  const one = [{ t: 'pluck', s: 3, f: 2, v: 0.7, at: 0.05 }], at = (pickup, g) => play(g, [{ t: 'control', pickup, volume: 1, tone: 1 }, ...one]), plugs = (change) => ({ plugs: { ...guitar().plugs, ...change } }), right = guitar();
  const halfRear = guitar(plugs({ rear: ['rear', 0] })); assert.ok(loud(at(0, halfRear)) < loud(at(0, right)) - 15, 'the bridge pickup is silent'); assert.ok(Math.abs(loud(at(2, halfRear)) - loud(at(2, right))) < 0.5, 'the neck pickup is not'); assert.ok(loud(at(1, halfRear)) > loud(at(0, halfRear)) + 10, 'both: one of them carries');
  const mute = guitar(plugs({ jack: ['jack', 0] })); for (const place of [0, 1, 2]) assert.ok(loud(at(place, mute)) < loud(at(place, right)) - 12, `nothing through the pickups at ${place}`); assert.ok(loud(at(1, mute)) > -70, 'but the strings themselves');
  const crossed = guitar(plugs({ rear: ['front', 1], front: ['rear', 1] })), same = (a, b) => { let d = 0, n = 0; for (let i = 0.1 * R; i < R; i++) { d += (a[i] - b[i]) ** 2; n += b[i] ** 2; } return A.dB(Math.sqrt(d / n)); }; assert.ok(same(at(0, crossed), at(2, right)) < -40, 'the lever works the other way round'); assert.ok(same(at(0, crossed), at(0, right)) > -20);
  const low = guitar({ screws: screws({ 2: [0.3, 0.3, 0.3] }) }), quieter = loud(at(0, right)) - loud(at(0, low)); assert.ok(quieter > 2.5 && quieter < 12, `a low pickup: ${quieter.toFixed(1)} dB quieter`);
  const loose = guitar({ screws: screws({ B: [0.5, 0.5, 1, 1] }) }), x = play(loose, [{ t: 'pluck', s: 1, f: 0, v: 0.9, at: 0.05 }]), sinks = near(x, 1, 0, 0.5, 0.6); assert.ok(sinks < -7 && sinks > -14, `a loose bridge sinks: ${sinks.toFixed(1)} cents`);
});
test('the built guitar through every board and every pedal: finite, under its level, and what is silent stays silent', () => {
  const set = [...BOARDS.map((b) => [b.name, b.on]), ...PEDALS.map((p) => [p.key, at1(p.key)])], sound = (g, on, pickup = 0) => pedals([{ ...setupOf(g), at: 0 }, { t: 'control', pickup, volume: 1, tone: 1, at: 0 }, ...strum('E', 0.3)], 1.6, { key, on }), size = (x) => A.dB(A.rms(x, 0, x.length)), top = (x) => x.reduce((m, v) => Math.max(m, Math.abs(v)), 0), plugs = { ...guitar().plugs };
  for (const [name, on] of set) {
    const right = sound(guitar(), on), clean = size(sound(guitar(), {}).left); assert.ok(right.left.every(Number.isFinite) && right.right.every(Number.isFinite), name); assert.ok(top(right.left) < 0.6, `${name}: ${top(right.left)}`); assert.ok(Math.abs(size(right.left) - clean) < 3, `${name}: ${(size(right.left) - clean).toFixed(1)} dB beside Clean`);
    for (const [what, change] of [['the jack\'s lead is out', { jack: ['jack', 0] }], ['the bridge pickup\'s lead is out', { rear: ['rear', 0] }]]) { const x = sound(guitar({ plugs: { ...plugs, ...change } }), on).left; assert.ok(size(x) < clean - 20 && top(x) < 0.05, `${name}, ${what}: ${size(x).toFixed(1)} dB, ${top(x).toFixed(3)} at most`); }
  }
});
test('every sound of the bench: finite, under its level, over in a moment, and a loose screw does not sound like a tight one', () => {
  const peak = {}; for (const [name, make] of Object.entries(WORDS)) { let sum = 0, end = 0, loudest = 0; const s = { noise: (o) => { loudest = Math.max(loudest, o.gain); sum += o.gain * 0.6; end = Math.max(end, (o.delay || 0) + o.seconds); }, tone: (o) => { loudest = Math.max(loudest, o.gain); sum += o.gain * 0.35; end = Math.max(end, (o.delay || 0) + o.seconds); } }; make(s, { gain: 1, rate: 1, delay: 0 }); assert.ok(Number.isFinite(sum) && sum > 0, name); assert.ok(loudest <= 0.55, `${name}: one voice at ${loudest}`); assert.ok(end < 1, `${name}: ${end} s`); peak[name] = loudest; }
  assert.ok(peak.tight > 2 * peak.loose); assert.ok(peak.click > 2 * peak.mouth);
});
