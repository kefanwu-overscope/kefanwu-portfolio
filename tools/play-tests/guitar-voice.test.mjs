// The guitar's sound, proved by measuring what the browser's own code plays (tools/studio-play-20270119/guitar-analyse.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import { GuitarVoice, STRING, OPEN_HZ, dying, share } from '../../play/20270203/guitar-dsp.js';
import { MIDI, GUITARS, share as mapShare } from '../../play/20270203/guitar-map.js';
import * as A from '../studio-play-20270119/guitar-analyse.mjs';

const R = 48000, note = (s, f, at = 0.05, more = {}) => ({ t: 'pluck', s, f, v: 0.7, at, ...more });
const pitch = (x, s, f, from, seconds = 0.5, rate = R) => A.cents(x, rate, A.hzOf(s, f), Math.round(from * rate), Math.round(seconds * rate), 60);

test('the pitch meter itself is right to a hundredth of a semitone\'s hundredth', () => {
  for (const [hz, off] of [[82.4069, -3], [82.4069, 0.7], [440, 0], [1174.66, 1.5]]) {
    const x = Float64Array.from({ length: 1.5 * R }, (u, i) => { const t = i / R, w = 2 * Math.PI * t * hz; return Math.exp(-0.8 * t) * Math.sin(w * 2 ** (off / 1200)) + 0.7 * Math.exp(-t) * Math.sin(w * 2.004); }); // (its second partial 3.5 cents sharp)
    assert.ok(Math.abs(A.cents(x, R, hz, 7200, 57600) - off) < 0.02);
  }
});
test('the map and the voice speak of the same strings', () => {
  assert.equal(STRING.length, 6); MIDI.forEach((m, k) => assert.ok(Math.abs(OPEN_HZ[k] - 440 * 2 ** ((m - 69) / 12)) < 1e-9)); for (let f = 0; f <= 22; f++) assert.equal(share(f), mapShare(f));
});
for (const [key, rate] of [['telecaster', 48000], ['education', 44100]]) test(`${key} at ${rate}: every string at every fret is within half a cent of equal temperament`, () => {
  let worst = 0;
  for (let s = 0; s < 6; s++) for (let f = 0; f <= 22; f++) {
    const { left } = A.play([note(s, f, 0)], 1.4, { rate, key }), c = A.cents(left, rate, A.hzOf(s, f), Math.round(0.15 * rate), Math.round(1.2 * rate)); worst = Math.max(worst, Math.abs(c));
    assert.ok(Math.abs(c) < 0.5, `string ${s} fret ${f}: ${c.toFixed(2)} cents`);
  }
  assert.ok(worst > 0.01, 'the meter reads something');
});
test('at the other rates a loudspeaker or headset may ask for, at the two ends', () => { for (const rate of [16000, 22050, 96000, 192000]) for (const [s, f] of [[0, 0], [5, 22]]) { const { left } = A.play([note(s, f, 0)], 1.4, { rate }); assert.ok(Math.abs(A.cents(left, rate, A.hzOf(s, f), Math.round(0.15 * rate), Math.round(1.2 * rate))) < 0.5, `${rate}: string ${s} fret ${f}`); } });
test('random hands for half a minute: always finite, never too loud, no string that grows', () => {
  let seed = 5, top = 0, wave = 0; const chance = () => { seed = (seed * 1103515245 + 12345) >>> 0; return (seed >>> 8) / 16777216; }, voice = new GuitarVoice(R), l = new Float32Array(128), r = new Float32Array(128);
  for (let i = 0; i < 30 * R / 128; i++) {
    if (chance() < 0.08) { const s = Math.floor(chance() * 6), f = Math.floor(chance() * 23), k = chance(); voice.handle(k < 0.4 ? { t: 'pluck', s, f, v: chance(), p: 0.02 + chance() * 0.26, d: chance() < 0.3 ? chance() * 0.05 : 0 } : k < 0.75 ? { t: 'fret', s, f, how: ['hammer', 'pull', 'slide', 'set'][Math.floor(chance() * 4)], v: chance() } : k < 0.9 ? { t: 'bend', s, c: chance() } : k < 0.95 ? { t: 'damp', s: chance() < 0.2 ? -1 : s, q: chance() * 0.4 + 0.02 } : { t: 'control', pickup: Math.floor(chance() * 3), volume: chance(), tone: chance() }); }
    voice.process(l, r); for (const x of l) { assert.ok(Number.isFinite(x)); top = Math.max(top, Math.abs(x)); } for (const s of voice.strings) for (const o of s.loops) wave = Math.max(wave, o.peak);
  }
  assert.ok(top <= 0.8 && top > 0.2, `${top}`); assert.ok(wave < 2, `${wave}`);
});
test('partials stand as the formula of plucking place and pickup place says', () => {
  for (const o of [{ string: 0, pickup: 0 }, { string: 0, pickup: 2 }, { string: 0, pickup: 1 }, { string: 1, fret: 3, pickup: 0, p: 0.1 }, { string: 3, fret: 5, pickup: 2, p: 0.1 }, { string: 5, pickup: 0, p: 0.13 }, { string: 4, fret: 7, pickup: 2 }, { string: 2, pickup: 0, key: 'education' }]) {
    const list = A.partials(o).filter((q) => q.want > -24 && q.n <= 12), off = list.map((q) => q.got - q.want), mean = off.reduce((a, b) => a + b) / off.length;
    assert.ok(list.length >= 2); off.forEach((v, i) => assert.ok(Math.abs(v - mean) < 2.6, `${JSON.stringify(o)} partial ${list[i].n}: ${(v - mean).toFixed(1)} dB off`));
  }
});
test('notes die as set: slower open than fretted, high tones first, wound strings duller than plain', () => {
  for (const [s, f] of [[0, 0], [2, 0], [5, 0], [1, 7], [4, 12]]) {
    // (a quarter either way: the sideways swing beats slowly against it)
    const x = A.atPickups([note(s, f, 0, { p: 0.4 })], 1.6, {}), t = A.dies(x, R, A.hzOf(s, f), 0.1, 1.1), want = dying(s, f, A.hzOf(s, f)); assert.ok(Math.abs(t / want - 1) < 0.25, `string ${s} fret ${f}: ${t.toFixed(1)} s, set ${want.toFixed(1)} s`); }
  const x = A.atPickups([note(0, 0, 0)], 1.2, {}); assert.ok(A.dies(x, R, 10 * A.hzOf(0, 0) * 1.006, 0.05, 0.5, 9600) < 0.75 * A.dies(x, R, A.hzOf(0, 0), 0.05, 0.5, 9600));
  assert.ok(dying(0, 0, 3000) < dying(3, 0, 3000)); assert.ok(dying(0, 0, 82) > dying(0, 5, 110));
});
test('the neck pickup is warm, the bridge pickup bright; the tone knob takes the high tones away; the volume knob quietens', () => {
  const high = (set) => { const { left } = A.play([{ t: 'control', ...set }, note(2, 0, 0.3)], 1.3), at = (n) => A.tone(left, R, n * OPEN_HZ[2], 0.32 * R, 0.4 * R); return { bright: A.dB(Math.hypot(...[11, 12, 13, 14, 15, 16].map(at)) / Math.hypot(...[1, 2, 3].map(at))), loud: A.dB(A.rms(left, 0.3 * R, 0.8 * R)) }; };
  const bridge = high({ pickup: 0 }), both = high({ pickup: 1 }), neck = high({ pickup: 2 });
  assert.ok(bridge.bright > neck.bright + 4, JSON.stringify({ bridge, neck })); assert.ok(both.loud > -40);
  const dark = high({ pickup: 0, tone: 0 }); assert.ok(dark.bright < bridge.bright - 12, JSON.stringify(dark)); assert.ok(high({ pickup: 0, tone: 0.5 }).bright < bridge.bright - 0.5);
  assert.ok(high({ pickup: 0, volume: 0.5 }).loud < bridge.loud - 8); assert.ok(high({ pickup: 0, volume: 0 }).loud < bridge.loud - 25);
});
test('hammer-on, pull-off and slide change the ringing string to the right note, and a bend goes up by what it says', () => {
  for (const s of [0, 3, 5]) {
    const h = A.play([note(s, 5), { t: 'fret', s, f: 7, how: 'hammer', v: 0.7, at: 0.5 }], 1.4).left; assert.ok(Math.abs(pitch(h, s, 7, 0.6)) < 2);
    const p = A.play([note(s, 7), { t: 'fret', s, f: 5, how: 'pull', v: 0.7, at: 0.5 }], 1.4).left; assert.ok(Math.abs(pitch(p, s, 5, 0.6)) < 2);
    const l = A.play([note(s, 3), ...[4, 5, 6, 7, 8].map((f, i) => ({ t: 'fret', s, f, how: 'slide', at: 0.4 + 0.05 * i }))], 1.5).left; assert.ok(Math.abs(pitch(l, s, 8, 0.7)) < 2);
    const b = A.play([note(s, 5), ...Array.from({ length: 20 }, (u, i) => ({ t: 'bend', s, c: 0.5 * (i + 1) / 20, at: 0.4 + i / 60 }))], 1.6).left; assert.ok(Math.abs(pitch(b, s, 5.5, 0.85)) < 2, 'half a semitone');
    const back = A.play([note(s, 5), { t: 'bend', s, c: 1, at: 0.4 }, { t: 'bend', s, c: 0, at: 0.6 }], 1.5).left; assert.ok(Math.abs(pitch(back, s, 5, 0.75)) < 2);
    // a blow at a new fret is quieter than a pluck but is heard: louder than the string would have been by then
    const alone = A.play([note(s, 5)], 1.4).left, at = Math.round(0.52 * R), n = 0.25 * R; assert.ok(A.rms(h, at, at + n) > 0.8 * A.rms(alone, at, at + n)); assert.ok(A.rms(h, at, at + n) < 1.6 * A.rms(alone, 0.06 * R, 0.06 * R + n));
  }
  const quick = A.play([note(4, 2), ...Array.from({ length: 10 }, (u, i) => ({ t: 'fret', s: 4, f: 3 + i, how: 'slide', at: 0.3 + 0.002 * i }))], 1.2).left; assert.ok(Math.abs(pitch(quick, 4, 12, 0.45)) < 2, 'ten frets in a fiftieth of a second still land on the last');
});
test('a hand on the string stops it; a lifted finger lets it go a little slower; others ring on', () => {
  const x = A.play([note(1, 0), note(4, 0), { t: 'damp', s: 1, at: 0.6 }], 1.6).left, at = (hz, t) => A.dB(A.tone(x, R, hz, Math.round(t * R), 0.2 * R));
  assert.ok(at(OPEN_HZ[1], 0.4) - at(OPEN_HZ[1], 1) > 45); assert.ok(at(OPEN_HZ[4], 0.4) - at(OPEN_HZ[4], 1) < 12);
  const lift = A.play([note(1, 3), { t: 'damp', s: 1, q: 0.3, at: 0.6 }], 1.6).left; assert.ok(A.rms(lift, 0.65 * R, 0.7 * R) > 0.1 * A.rms(lift, 0.5 * R, 0.55 * R)); assert.ok(A.rms(lift, 1.2 * R, 1.3 * R) < 0.01 * A.rms(lift, 0.5 * R, 0.55 * R));
});
test('a loudness set while nothing sounds is there from the first note on, not glided to', () => {
  const quiet = A.play([{ t: 'control', level: 0.4, at: 0.01 }, note(5, 0, 0.3)], 0.5).left, full = A.play([note(5, 0, 0.3)], 0.5).left, from = Math.round(0.3 * R), part = (x, a, b) => A.peak(x.subarray(from + a * 48, from + b * 48));
  for (const [a, b] of [[0, 2], [2, 6], [6, 20], [20, 60]]) assert.ok(Math.abs(part(quiet, a, b) / part(full, a, b) - 0.4) < 0.02, `${a} ms: ${part(quiet, a, b) / part(full, a, b)}`);
  const shut = A.play([{ t: 'control', level: 0, at: 0.01 }, note(5, 0, 0.3)], 0.5).left; assert.ok(A.peak(shut) < 1e-6);
});
test('a hand laid on in the middle of a strum stops the strings still to come, but not a later note', () => {
  const x = A.play([...[0, 1, 2, 3, 4, 5].map((s) => note(s, 0, 0.1 + 0.02 * s)), { t: 'damp', s: -1, at: 0.15 }, note(3, 2, 0.6)], 1.2).left, at = (hz, t) => A.dB(A.tone(x, R, hz, Math.round(t * R), 0.15 * R));
  assert.ok(at(OPEN_HZ[5], 0.2) < -60, 'the thin string was never reached'); assert.ok(at(A.hzOf(3, 2), 0.65) > -40);
});
test('no clicks: every change of a ringing string is far below the attack of a pluck', () => {
  for (const [s, f] of [[0, 3], [2, 5], [5, 5]]) {
    const burst = (events, from = 0.59) => A.dB(A.clicks(A.play([note(s, f, 0.05, { v: 0.8 }), ...events], 1.1).left, R, from * R, 1.05 * R).level), attack = burst([], 0), alone = burst([]);
    const changes = { hammer: [{ t: 'fret', s, f: f + 2, how: 'hammer', v: 0.7 }], pull: [{ t: 'fret', s, f: f - 2, how: 'pull', v: 0.7 }], slide: [1, 2, 3, 4].map((i) => ({ t: 'fret', s, f: f + i, how: 'slide', d: 0.03 * i })), bend: [{ t: 'bend', s, c: 1 }], damp: [{ t: 'damp', s }], stop: [{ t: 'stop' }], switch: [{ t: 'control', pickup: 2 }], tone: [{ t: 'control', tone: 0 }], volume: [{ t: 'control', volume: 0 }], level: [{ t: 'control', level: 0 }] };
    for (const [name, list] of Object.entries(changes)) { const c = burst(list.map((e) => ({ ...e, at: 0.6 }))); assert.ok(c < Math.max(attack - 8, alone + 1, -85), `${name} on string ${s}: ${c.toFixed(0)} dB, a pluck ${attack.toFixed(0)} dB`); }
  }
});
test('loud playing never clips, carries no direct current, and one note is not drowned by six', () => {
  const chord = (v, at) => [0, 2, 2, 1, 0, 0].map((f, s) => note(s, f, at + 0.016 * s, { v })), hard = A.play([{ t: 'control', pickup: 2 }, ...Array.from({ length: 10 }, (u, i) => chord(1, 0.05 + 0.2 * i)).flat()], 3);
  for (const x of [hard.left, hard.right]) { assert.ok(A.peak(x) <= 0.8, `peak ${A.peak(x)}`); const still = Math.abs(x.reduce((a, b) => a + b, 0) / x.length); assert.ok(still < 1e-3, `mean ${still}`); assert.ok(x.every(Number.isFinite)); }
  const one = A.rms(A.play([note(2, 2)], 0.7).left, 0.05 * R, 0.55 * R), six = A.rms(A.play(chord(0.7, 0.05), 0.7).left, 0.05 * R, 0.55 * R); assert.ok(six > one && six < 4 * one, `${one} ${six}`);
  for (let s = 0; s < 6; s++) for (const f of [0, 7, 15]) { const l = A.dB(A.rms(A.play([note(s, f)], 0.6).left, 0.05 * R, 0.55 * R)); assert.ok(l > -29 && l < -15, `string ${s} fret ${f}: ${l.toFixed(1)} dB`); }
});
test('the sound does not depend on the size of the browser\'s blocks, and a strum\'s strings start when they should', () => {
  const list = [0, 2, 2, 1, 0, 0].map((f, s) => ({ t: 'pluck', s, f, v: 0.8, d: 0.02 * s })), a = A.play(list, 0.6).left; for (const block of [64, 100, 1024]) { const b = A.play(list, 0.6, { block }).left; let off = 0; for (let i = 0; i < a.length; i++) off = Math.max(off, Math.abs(a[i] - b[i])); assert.ok(off < 1e-4, `blocks of ${block}: ${off}`); }
  const voice = new GuitarVoice(R), out = new Float32Array(R); for (const e of list) voice.handle(e); const begun = [], own = voice.pluck.bind(voice); voice.pluck = (...x) => { begun.push(voice.frame); own(...x); }; voice.process(out); assert.deepEqual(begun, [960, 1920, 2880, 3840, 4800].map((v) => v)); assert.equal(voice.frame, R);
});
test('silence is silence: a note that is over leaves exact zeros and no crumbs that slow a processor down', () => {
  const { voice, left } = A.play([...[0, 1, 2, 3, 4, 5].map((s) => note(s, 0)), { t: 'damp', s: -1, at: 1 }], 6); assert.equal(voice.quiet, true); assert.ok(left.subarray(5.5 * R).every((v) => v === 0));
  for (const s of voice.strings) for (const l of s.loops) for (const line of [l.up, l.side, l.heard, l.passUp, l.passSide]) assert.ok(line.every((v) => v === 0)); assert.ok(voice.room.every((r) => r.line.every((v) => v === 0)));
  const long = A.play([note(5, 12), note(0, 0)], 45), tiny = (x) => x !== 0 && Math.abs(x) < 1e-30; assert.equal(long.voice.quiet, true, 'even an undamped low string comes to rest'); for (const q of long.voice.amp) assert.ok(!tiny(q.x) && !tiny(q.y));
});
test('six ringing strings take a small part of one processor', () => {
  const voice = new GuitarVoice(R), out = new Float32Array(128), right = new Float32Array(128); let best = Infinity;
  for (let round = 0; round < 6; round++) { for (let s = 0; s < 6; s++) voice.handle({ t: 'pluck', s, f: 0, v: 0.7 }); const t = performance.now(); for (let i = 0; i < R; i += 128) voice.process(out, right); best = Math.min(best, performance.now() - t); }
  assert.ok(best < 120, `${best.toFixed(0)} ms for a second of sound`); // (about 20 to 40 here; a phone a few times slower still has room)
});

test('on the audio thread a note told by the context\'s clock sounds at its frame, whichever block its message meets', async () => {
  let Made = null; globalThis.sampleRate = R; globalThis.currentFrame = 0; globalThis.AudioWorkletProcessor = class { constructor() { this.port = { onmessage: null }; } }; globalThis.registerProcessor = (name, one) => { Made = one; };
  try {
    await import('../../play/20270203/guitar-dsp.js?thread'); assert.ok(Made);
    // blocks of 128 from frame 1280 on; the message comes before block `met`; `stale`: a block that is told the frame of the one before
    const run = (events, met, stale = -1) => { const one = new Made({ processorOptions: {} }), all = new Float32Array(128 * 60); for (let k = 0; k < 60; k++) { globalThis.currentFrame = 1280 + 128 * (k === stale ? k - 1 : k); if (k === met) one.port.onmessage({ data: events }); const out = [new Float32Array(128), new Float32Array(128)]; assert.equal(one.process([], [out]), true); all.set(out[0], 128 * k); } return all; };
    const first = (x) => x.findIndex((v) => Math.abs(v) > 1e-7), at = (1280 + 128 * 30 + 17) / R, told = [{ t: 'pluck', s: 2, f: 3, v: 0.7, at }], right = first(run(told, 1)); assert.ok(right >= 128 * 30 + 17 && right < 128 * 32, `${right}`);
    for (const [met, stale] of [[0], [2], [5], [20], [30], [9, 9], [9, 8], [12, 5]]) assert.equal(first(run(told, met, stale)), right, `met block ${met}, stale ${stale}`);
    const by = [2, 5].map((met) => first(run([{ t: 'pluck', s: 2, f: 3, v: 0.7, d: 0.05 }], met))); assert.equal(by[1] - by[0], 3 * 128, 'by `d` it counts from the block it meets, as a finger does');
  } finally { for (const name of ['sampleRate', 'currentFrame', 'AudioWorkletProcessor', 'registerProcessor']) delete globalThis[name]; }
});
