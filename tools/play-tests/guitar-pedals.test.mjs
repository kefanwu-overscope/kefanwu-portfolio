// The pedals, proved by measuring what the browser's own code plays (tools/studio-play-20270119/pedals-measure.mjs). In Chrome: pedals-browser.cjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Board, BOARDS, PEDALS, SONG_BOARD, CHAIN, Four, createRack, soft } from '../../play/20270204/guitar-pedals.js';
import { GuitarVoice } from '../../play/20270204/guitar-dsp.js';
import * as M from '../studio-play-20270119/pedals-measure.mjs';

const { R, play, pluck, strum, setOf, boardOf, at1, dB, rms, peak, clicks } = M, part = (x, a, b, rate = R) => x.subarray(Math.round(a * rate), Math.round(b * rate));
const GAIN = ['fuzz', 'overdrive', 'distortion'], every = Object.assign({}, ...PEDALS.map((p) => at1(p.key)));

test('the list: eight pedals in the order of a board, two knobs each, plain names; six boards', () => {
  assert.deepEqual(PEDALS.map((p) => p.key), ['wah', 'fuzz', 'overdrive', 'distortion', 'chorus', 'tremolo', 'echo', 'reverb']); assert.deepEqual(PEDALS.map((p) => p.key), Object.keys(CHAIN));
  for (const p of PEDALS) { assert.ok(p.knobs.length <= 2 && p.name.length <= 10 && p.line.length <= 26); for (const k of p.knobs) { assert.ok(k.rest >= 0 && k.rest <= 1 && k.name.length <= 6); for (const v of [0, 0.5, 1]) assert.match(k.say(v), /^[\d.]+( ms| s| Hz|%)?$/); } }
  assert.deepEqual(BOARDS.map((b) => b.name), ['Clean', 'Blues', 'Rock', 'Metal', 'Surf', 'Dream']); assert.deepEqual(BOARDS[0].on, {});
  for (const b of BOARDS) for (const [key, knobs] of Object.entries(b.on)) assert.deepEqual(Object.keys(knobs), PEDALS.find((p) => p.key === key).knobs.map((k) => k.key));
});

test('nothing on: bit for bit the sound of today, both guitars, any block, also after pedals were on', () => {
  for (const [key, rate, block] of [['telecaster', 48000, 128], ['education', 44100, 128], ['telecaster', 48000, 1024], ['telecaster', 48000, 100]]) { const x = play([...strum('E', 0.05), pluck(3, 7, 1)], 2, { key, rate, block, on: {} }); assert.deepEqual(x.left, x.clean[0]); assert.deepEqual(x.right, x.clean[1]); assert.ok(peak(x.left) > 0.1); }
  const x = play([...strum('E', 0.05), pluck(3, 7, 1.6)], 3, { on: boardOf('metal'), steps: [{ at: 0.6, t: 'pedals', set: setOf({}) }] }), y = play(strum('E', 0.05), 0.5, { on: boardOf('metal') });
  assert.deepEqual(part(x.left, 0.62, 3), part(x.clean[0], 0.62, 3)); assert.deepEqual(part(x.left, 0, 0.5), y.left); assert.ok(rms(part(y.left.map((v, i) => v - y.clean[0][i]), 0.1, 0.5)) > 0.01, 'and it was another sound before');
  const z = play(strum('E', 0.05), 2, { on: boardOf('dream'), steps: [{ at: 0.6, t: 'pedals', set: setOf({}) }] }); assert.deepEqual(part(z.left, 0.6 + 0.26, 2), part(z.clean[0], 0.6 + 0.26, 2), 'echo and room fall in a quarter of a second');
  // the way out for the pedals changes nothing in the voice itself
  const a = new GuitarVoice(R), b = new GuitarVoice(R), [l, r, m, n, lead] = [0, 1, 2, 3, 4].map(() => new Float32Array(R)); for (const v of [a, b]) for (const { at, ...e } of strum('G', 0)) v.handle({ ...e, d: at }); a.process(l, r); b.process(m, n, R, lead); assert.deepEqual(l, m); assert.deepEqual(r, n); assert.ok(peak(lead) > 0.5);
});

test('every board is as loud as Clean within 1.5 dB: single notes and chords, three pickups, both guitars', () => {
  for (const key of ['telecaster', 'education']) for (const pickup of [0, 1, 2]) { const clean = M.loudness({}, { key, pickup }); for (const b of BOARDS.slice(1)) M.loudness(b.on, { key, pickup }).forEach((v, i) => assert.ok(Math.abs(v - clean[i]) < 1.5, `${b.name}, ${key}, pickup ${pickup}, ${i ? 'chords' : 'notes'}: ${(v - clean[i]).toFixed(2)} dB`)); }
});
test('so is every pedal, wherever its knobs stand (2 dB)', () => {
  const clean = M.loudness({}); for (const p of PEDALS) for (const [a, b] of [[0, 0], [0.12, 0.8], [0.35, 0.3], [0.6, 0.6], [0.85, 0.15], [1, 1]]) M.loudness({ [p.key]: { [p.knobs[0].key]: a, [p.knobs[1].key]: b } }).forEach((v, i) => assert.ok(Math.abs(v - clean[i]) < 2, `${p.name} ${a} ${b}, ${i ? 'chords' : 'notes'}: ${(v - clean[i]).toFixed(2)} dB`));
});

test('false tones stay 60 dB down, at full drive, from the 12th fret of the thickest string to the last fret of the thinnest', () => {
  for (const rate of [48000, 44100]) for (const on of [...GAIN.map((key) => ({ [key]: { drive: 1, tone: 1 } })), boardOf('metal'), Object.fromEntries(GAIN.map((key) => [key, { drive: 1, tone: 1 }]))]) for (const hz of [165, 659.3, 1174.7]) { const v = M.falseTone(M.sine(on, hz, { rate })); assert.ok(v < (Object.keys(on).length > 2 ? -56 : -60), // (all three at once, everything on ten: 56)
      `${Object.keys(on)} at ${hz} Hz, ${rate}: ${v.toFixed(1)} dB`); }
  assert.ok(M.falseTone(M.bend('hard', 1000, 659.3, { plainly: true })) > -45, 'the meter hears them where nothing is done against them');
});

test('the bent sine has the partials the textbook gives it: soft, hard, square', () => {
  const off = (got, want) => dB(got / want);
  for (const hz of [110, 659.3]) {
    for (const gain of [2, 10]) { const { k, list } = M.bend('hard', gain, hz); for (const n of [1, 3, 5, 7, 9]) if (n * hz < 6000 && M.cut(gain, n) > 0.01) assert.ok(Math.abs(off(list[n * k], M.cut(gain, n))) < 0.3, `hard, gain ${gain}, ${hz} Hz, partial ${n}: ${off(list[n * k], M.cut(gain, n)).toFixed(2)} dB`); for (const n of [2, 4, 6]) assert.ok(list[n * k] < 1e-4, 'and no even ones'); }
    { const { k, list } = M.bend('hard', 1000, hz); for (const n of [1, 3, 5, 7, 9, 11]) if (n * hz < 8000) assert.ok(Math.abs(off(list[n * k], M.square(n))) < 0.3, `square, partial ${n}`); }
    for (const gain of [1, 4]) { const { k, list } = M.bend('soft', gain, hz), want = (n) => M.fourier((s) => soft(gain * s), n); for (const n of [1, 3, 5, 7]) if (n * hz < 5000 && want(n) > 1e-3) assert.ok(Math.abs(off(list[n * k], want(n))) < 0.3, `soft, gain ${gain}, partial ${n}`); }
  }
  // the pedals: a fifth partial of a gentle overdrive is far below a hard one's; only the overdrive's and the fuzz's uneven curves give even partials
  const even = (on, hz = 165) => { const { k, list } = M.sine(on, hz); return dB(list[2 * k] / list[k]); }, fifth = (on) => { const { k, list } = M.sine(on, 165); return dB(list[5 * k] / list[k]); };
  assert.ok(fifth({ overdrive: { drive: 0.2, tone: 0.5 } }) < fifth({ distortion: { drive: 0.6, tone: 0.5 } }) - 12); assert.ok(even({ overdrive: { drive: 0.3, tone: 0.5 } }) > -35); assert.ok(even({ distortion: { drive: 0.8, tone: 0.5 } }) < -35);
});

test('a chord stays readable through the overdrive: less of what two strings make of each other than through distortion or fuzz', () => {
  // two strings a fifth apart (E and B, 82 and 123 Hz) and what is between their partials: difference tones at 41 Hz steps that neither string has
  const mud = (on) => { const n = Math.round(0.7 * R) + M.LONG, a = M.turnsOf(110), b = Math.round(a * 1.4983) | 1, board = new Board(R, { level: 0.6 }), none = new Float32Array(n), lead = Float32Array.from({ length: n }, (u, i) => 0.3 * (Math.sin(2 * Math.PI * a * i / M.LONG) + Math.sin(2 * Math.PI * b * i / M.LONG))), l = new Float32Array(n), r = new Float32Array(n); board.handle({ t: 'pedals', set: setOf(on) }); for (let i = 0; i < n; i += 128) { const s = (x) => x.subarray(i, Math.min(n, i + 128)); board.process(s(none), s(none), s(lead), s(l), s(r)); }
    const list = M.spectrum(l, n - M.LONG); let own = 0, other = 0; for (let i = 20; i < list.length; i++) { const near = (k) => Math.min(i % k, k - (i % k)) < 3; if (near(a) || near(b)) own += list[i] ** 2; else other += list[i] ** 2; } return 10 * Math.log10(other / own); };
  const over = mud(boardOf('blues').overdrive ? { overdrive: boardOf('blues').overdrive } : {}), dist = mud({ distortion: { drive: 0.6, tone: 0.5 } }), fuzz = mud(at1('fuzz')); assert.ok(over < -4 && over < dist - 3 && over < fuzz - 3, `${over.toFixed(1)} ${dist.toFixed(1)} ${fuzz.toFixed(1)}`);
});

test('a held note sings through the distortion, and falls away without it', () => {
  const fall = (on, s, f, a, b) => { const { left } = play([pluck(s, f, 0.05)], b + 0.2, { on }); return dB(rms(part(left, a, a + 0.15)) / rms(part(left, b, b + 0.15))); };
  assert.ok(fall({}, 3, 7, 0.4, 3) > 28); assert.ok(fall(boardOf('metal'), 3, 7, 0.4, 3) < 8); assert.ok(fall(at1('distortion'), 3, 7, 0.4, 2) < 8); assert.ok(fall({ overdrive: { drive: 0.8, tone: 0.5 } }, 3, 7, 0.4, 2) < fall({}, 3, 7, 0.4, 2) - 5);
});
test('the fuzz is nearly square while the note is strong and torn to pieces as it dies, then silent', () => {
  // the curve alone, before the loudspeaker: how much of the time nothing gets through
  const { lead } = play([pluck(3, 7, 0.05)], 5, { on: {} }), fuzz = new CHAIN.fuzz(R), four = new Four(), wide = new Float64Array(256), y = new Float32Array(5 * R); fuzz.on = true; fuzz.turn({ drive: 0.6, tone: 1 }); for (let i = 0; i + 64 <= y.length; i += 64) { four.up(lead.subarray(i, i + 64), wide, 64); fuzz.run(wide, 256); for (let k = 0; k < 64; k++) y[i + k] = wide[4 * k]; }
  const full = (a, b) => { const x = part(y, a, b), top = peak(x); return x.reduce((n, v) => n + (Math.abs(v) > 0.4 * top ? 1 : 0), 0) / x.length; }, crest = (a, b) => peak(part(y, a, b)) / rms(part(y, a, b)); assert.ok(full(0.3, 0.6) > 0.65, `${full(0.3, 0.6)}`); assert.ok(crest(0.3, 0.6) < 2 && crest(3, 3.4) > 1.5 * crest(0.3, 0.6), `${crest(0.3, 0.6)} ${crest(3, 3.4)}`); assert.ok(peak(part(y, 4.8, 5)) < 1e-3 * peak(y));
});
test('nothing hisses between notes: noise below the strings is not lifted, and a stopped note leaves silence, in the end exact zeros', () => {
  let seed = 9; const hiss = () => { seed = (Math.imul(seed, 1103515245) + 12345) >>> 0; return (seed / 2 ** 31 - 1); }, n = 2 * R, none = new Float32Array(n), lead = Float32Array.from({ length: n }, () => 1e-4 * hiss()); // -80 dB
  for (const on of [boardOf('metal'), at1('fuzz'), { overdrive: { drive: 1, tone: 1 }, distortion: { drive: 1, tone: 1 } }]) { const board = new Board(R, { level: 0.6 }), l = new Float32Array(n), r = new Float32Array(n); board.handle({ t: 'pedals', set: setOf(on) }); board.process(none, none, lead, l, r); assert.ok(dB(rms(part(l, 0.5, 2))) < -72, `${Object.keys(on)}: ${dB(rms(part(l, 0.5, 2))).toFixed(0)} dB`); }
  for (const b of BOARDS) { const { left, board } = play([pluck(1, 5, 0.05), { t: 'damp', s: 1, q: 0.12, at: 0.8 }], b.on.reverb ? 16 : 9, { on: b.on }), dry = !b.on.echo && !b.on.reverb; if (dry) assert.ok(dB(rms(part(left, 1.5, 1.6))) < -80, b.name); assert.ok(left.subarray(left.length - R / 5).every((v) => v === 0), `${b.name}: zeros at the end`); if (b.key !== 'clean') assert.equal(board.asleep, true); }
});

test('no click and no jump when a pedal is stepped on or off, a knob turned or a board chosen while a chord rings', () => {
  // against the same piece of the chord played as before and as after all the way: how much there is above 9 kHz in the loudest 2 ms, the steepest step between two samples, and any thump below 40 Hz
  const look = (x) => { const c = 1 - Math.exp(-2 * Math.PI * 40 / R); let a = 0, b = 0, low = 0, step = 0; for (let i = 1; i < x.length; i++) { a += c * (x[i] - a); b += c * (a - b); if (i > 2400) low = Math.max(low, Math.abs(b)); step = Math.max(step, Math.abs(x[i] - x[i - 1])); } return { high: clicks(x, R).level, step, low }; };
  const chord = strum('E', 0.05), attack = clicks(play(chord, 0.5, { on: {} }).left, R).level, at = 0.9;
  const merged = (from, set) => Object.fromEntries(PEDALS.map(({ key }) => [key, { ...at1(key)[key], ...from[key], ...set[key], on: set[key]?.on ?? Boolean(from[key]) }]).filter(([, v]) => v.on)), window = (x) => look(part(x, at - 0.05, at + 0.4));
  const change = (name, from, set) => { const x = play(chord, 1.4, { on: from, steps: [{ at, t: 'pedals', set }] }).left, during = window(x), around = [window(play(chord, 1.4, { on: from }).left), window(play(chord, 1.4, { on: merged(from, set) }).left)], most = (k) => Math.max(...around.map((v) => v[k]));
    assert.ok(during.high < Math.max(1.6 * most('high'), 0.35 * attack), `${name}: above 9 kHz ${dB(during.high).toFixed(0)} dB, before and after ${around.map((v) => dB(v.high).toFixed(0))}, a pluck ${dB(attack).toFixed(0)}`); assert.ok(during.step < 1.35 * most('step') + 0.002, `${name}: a step of ${during.step.toFixed(4)}, otherwise ${most('step').toFixed(4)}`); assert.ok(during.low < 2.2 * most('low') + 0.004, `${name}: ${during.low.toFixed(4)} below 40 Hz, otherwise ${most('low').toFixed(4)}`); };
  for (const p of PEDALS) { change(`${p.name} on`, {}, { [p.key]: { on: true } }); change(`${p.name} off`, at1(p.key), { [p.key]: { on: false } }); for (const k of p.knobs) { change(`${p.name}, ${k.name} up`, at1(p.key, { [k.key]: 0.1 }), { [p.key]: { [k.key]: 0.9 } }); change(`${p.name}, ${k.name} down`, at1(p.key, { [k.key]: 0.9 }), { [p.key]: { [k.key]: 0.1 } }); } }
  for (const a of BOARDS) for (const b of BOARDS) if (a !== b) change(`${a.name} to ${b.name}`, a.on, setOf(b.on));
});

test('no delay worth a word: the pedals that change the wave give it back within a millisecond', () => {
  for (const on of [...GAIN.map((k) => at1(k)), at1('wah'), boardOf('metal'), at1('chorus'), at1('echo'), at1('reverb')]) {
    const { left, clean } = play([pluck(3, 7, 0.05)], 0.2, { on }), first = (x) => x.findIndex((v) => Math.abs(v) > 0.05 * peak(x)); assert.ok(Math.abs(first(left) - first(clean[0])) < 0.001 * R, `${Object.keys(on)}: ${first(left) - first(clean[0])} samples`);
  }
  // the filters by themselves: where the middle of a narrow burst at 500 Hz comes out
  const n = 9600, x = Float64Array.from({ length: n }, (u, i) => Math.exp(-(((i - 4800) / 700) ** 2)) * Math.sin(2 * Math.PI * 500 * i / R)), y = new Float64Array(n), wide = new Float64Array(4 * n), four = new Four(); four.up(x, wide, n); four.down(wide, y, n);
  const lag = (d) => { let s = 0; for (let i = 100; i < n - 100; i++) s += x[i] * y[i + d]; return s; }; let best = 0; for (let d = 0; d < 40; d++) if (lag(d) > lag(best)) best = d; assert.ok(best >= 3 && best <= 7, `${best} samples`); assert.ok(Math.abs(peak(y) / peak(x) - 1) < 0.002);
});

test('echo: its repeats come at its time, each one softer and darker, from side to side; in a song on the beat', () => {
  const burst = (on, steps = []) => play([pluck(3, 12, 0.05, { v: 1 }), { t: 'damp', s: 3, q: 0.03, at: 0.09 }], 2.4, { on, steps }), time = 0.42, v = Math.log(time / 0.08) / Math.log(0.7 / 0.08), a = burst({ echo: { time: v, mix: 1 } }), rest = a.left.map((x, i) => x - a.clean[0][i]), right = a.right.map((x, i) => x - a.clean[1][i]);
  const loud = (x, t) => rms(part(x, 0.05 + t, 0.05 + t + 0.08)), thin = (x, t) => { const p = part(x, 0.05 + t, 0.05 + t + 0.08); let h = 0, last = p[0]; for (const s of p) { h += (s - last) ** 2; last = s; } return Math.sqrt(h / p.length) / rms(p); };
  for (const t of [0.2, 0.3]) assert.ok(loud(rest, t) < 0.2 * loud(rest, time), 'nothing between them'); assert.ok(loud(rest, time) > 1.5 * loud(right, time)); assert.ok(loud(right, 2 * time) > 1.5 * loud(rest, 2 * time)); assert.ok(loud(rest, 3 * time) < 0.6 * loud(rest, time)); assert.ok(thin(right, 2 * time) < 0.92 * thin(rest, time) && thin(rest, 3 * time) < 0.92 * thin(right, 2 * time), 'each one darker');
  const board = new Board(R); board.handle({ t: 'beat', v: 60 / 112 }); board.handle({ t: 'pedals', set: { echo: { on: true, time: v } } }); assert.ok(Math.abs(board.pedals.echo.time() - 0.75 * 60 / 112) < 1e-9); board.handle({ t: 'beat', v: 0 }); assert.ok(Math.abs(board.pedals.echo.time() - time) < 1e-9);
});
test('reverb: dies in the time its knob says, both sides different, no pipe that rings out', () => {
  for (const v of [0.2, 0.6, 1]) { const p = new CHAIN.reverb(R), want = PEDALS[7].knobs[0].real(v), n = Math.round((want + 1) * R), l = new Float64Array(n), r = new Float64Array(n); l[0] = r[0] = 1; p.on = true; p.m = 1; p.turn({ time: v, mix: 1 }); Object.assign(p.now, p.aim); for (let i = 0; i < n; i += 64) p.run(l.subarray(i, i + 64), r.subarray(i, i + 64), Math.min(64, n - i));
    const e = (a, b) => rms(l, Math.round(a * R), Math.round(b * R)), a = 0.15, b = 0.15 + 0.5 * want, fall = 60 * (b - a) / dB(e(a, a + 0.1) / e(b, b + 0.1)); assert.ok(Math.abs(fall / want - 1) < 0.3, `${want.toFixed(1)} s asked, ${fall.toFixed(1)} s measured`);
    let same = 0, x = 0, y = 0; for (let i = R / 10; i < R / 2; i++) { same += l[i] * r[i]; x += l[i] ** 2; y += r[i] ** 2; } assert.ok(Math.abs(same / Math.sqrt(x * y)) < 0.35); }
});
test('chorus moves the two sides apart; tremolo waves at its rate, both sides together', () => {
  const c = play([pluck(3, 7, 0.05)], 2, { on: at1('chorus') }), side = rms(part(c.left.map((x, i) => x - c.right[i]), 0.2, 1.5)) / rms(part(c.left, 0.2, 1.5)), was = rms(part(c.clean[0].map((x, i) => x - c.clean[1][i]), 0.2, 1.5)) / rms(part(c.clean[0], 0.2, 1.5)); assert.ok(side > 0.3 && side > 2 * was, `${side.toFixed(2)} ${was.toFixed(2)}`);
  const on = at1('tremolo'), rate = PEDALS[5].knobs[0].real(on.tremolo.rate), t = play([pluck(0, 0, 0.05)], 3, { on }), size = Array.from({ length: 280 }, (u, i) => rms(part(t.left, 0.1 + 0.01 * i, 0.11 + 0.01 * i)) / rms(part(t.clean[0], 0.1 + 0.01 * i, 0.11 + 0.01 * i))); let ups = 0; for (let i = 1; i < size.length; i++) if (size[i - 1] < 1 && size[i] >= 1) ups++; assert.ok(Math.abs(ups / 2.8 - rate) < 0.5, `${ups / 2.8} ${rate}`); assert.ok(Math.min(...size) < 0.7 && Math.max(...size) < 1.6);
});
test('auto-wah: a hard pluck opens it, and it closes as the note dies', () => {
  const bright = (v, a) => { const { left } = play([pluck(1, 7, 0.05, { v })], 2.5, { on: at1('wah') }), x = part(left, a, a + 0.1); let h = 0, last = x[0]; for (const s of x) { h += (s - last) ** 2; last = s; } return Math.sqrt(h / x.length) / rms(x); }; assert.ok(bright(0.9, 0.08) > 1.8 * bright(0.9, 1.5)); assert.ok(bright(0.9, 0.08) > 1.15 * bright(0.25, 0.08));
});

test('the gate of the solo game: silent in time, open again to the moment, and the echo rings on softly behind it', () => {
  const x = play(strum('E', 0.05), 2, { on: { overdrive: { drive: 0.4, tone: 0.5 } }, steps: [{ at: 0.8, t: 'gate', to: 0 }, { at: 1.2, t: 'gate', to: 1 }] }).left; assert.ok(rms(part(x, 0.9, 1.19)) < 0.01 * rms(part(x, 0.5, 0.8))); assert.ok(rms(part(x, 1.206, 1.3)) > 0.4 * rms(part(x, 0.5, 0.8)));
  const y = play(strum('E', 0.05), 1.6, { on: boardOf('dream'), steps: [{ at: 0.8, t: 'gate', to: 0 }] }).left; const rest = rms(part(y, 1, 1.3)) / rms(part(y, 0.5, 0.8)); assert.ok(rest > 0.03 && rest < 0.25, `${rest}`);
  const u = play([...strum('E', 0.05), pluck(3, 7, 1.2)], 2, { on: {}, steps: [{ at: 0.8, t: 'gate', to: 0 }, { at: 1.2, t: 'gate', to: 1 }] }); assert.deepEqual(part(u.left, 1.4, 2), part(u.clean[0], 1.4, 2), 'and Clean is the copy again');
  const board = new Board(R); board.handle({ t: 'gate', to: 0, d: 0.1 }); board.handle({ t: 'gate', to: 1, d: 0.3 }); board.handle({ t: 'gate', to: 1, d: 0.05 }); assert.deepEqual(board.queue.map((q) => q.at), [2400], 'a later word takes back what was to come');
});
test('stop: echo and room are silent in a tenth of a second and do not come back', () => {
  const { left: x, clean: [c] } = play([...strum('E', 0.05), { t: 'stop', at: 1 }, pluck(5, 5, 1.6)], 2.2, { on: boardOf('dream'), steps: [{ at: 1, t: 'stop' }] }); assert.ok(peak(part(x, 1.1, 1.59)) < 1.5 * peak(part(c, 1.07, 1.59)), `${peak(part(x, 1.1, 1.59))}`); // (what is left is the small room of today)
  assert.ok(peak(part(x, 1.6, 2)) > 0.6 * peak(part(c, 1.6, 2)), `${peak(part(x, 1.6, 2))} ${peak(part(c, 1.6, 2))}`);
});
test('random hands and feet for twenty seconds: finite, never above 0.8, at every rate a loudspeaker may ask for', () => {
  for (const rate of [48000, 44100, 96000, 22050]) { let seed = 11; const chance = () => { seed = (Math.imul(seed, 1103515245) + 12345) >>> 0; return (seed >>> 8) / 16777216; }, events = [], steps = [], long = rate === 48000 ? 20 : 4;
    for (let t = 0; t < long; t += 0.06) { const s = Math.floor(6 * chance()), f = Math.floor(23 * chance()); events.push(chance() < 0.7 ? pluck(s, f, t, { v: chance(), p: 0.02 + 0.26 * chance() }) : { t: 'fret', s, f, how: 'slide', at: t }); if (chance() < 0.4) { const p = PEDALS[Math.floor(8 * chance())]; steps.push({ at: t, t: 'pedals', set: { [p.key]: { on: chance() < 0.6, [p.knobs[0].key]: chance(), [p.knobs[1].key]: chance() } } }); } }
    const { left, right } = play(events, long, { on: {}, steps, rate }); for (const x of [left, right]) { assert.ok(x.every(Number.isFinite)); assert.ok(peak(x) <= 0.8 && peak(x) > 0.1, `${rate}: ${peak(x)}`); } }
});
test('the sound does not depend on the browser\'s blocks', () => { const a = play(strum('G', 0.05), 1, { on: every }).left; for (const block of [64, 256, 1024]) { const b = play(strum('G', 0.05), 1, { on: every, block }).left; let off = 0; for (let i = 0; i < a.length; i++) off = Math.max(off, Math.abs(a[i] - b[i])); assert.ok(off < 1e-6, `${block}: ${off}`); } });
test('all eight at once take a small part of one processor', () => {
  const { clean, lead } = play(strum('E', 0), 1, { on: {} }), board = new Board(R), l = new Float32Array(128), r = new Float32Array(128); board.handle({ t: 'pedals', set: setOf(every) }); let best = Infinity; for (let k = 0; k < 8; k++) { const t = performance.now(); for (let i = 0; i + 128 <= R; i += 128) board.process(clean[0].subarray(i, i + 128), clean[1].subarray(i, i + 128), lead.subarray(i, i + 128), l, r); best = Math.min(best, performance.now() - t); }
  assert.ok(best < 60, `${best.toFixed(1)} ms for a second of sound`); // (about 13 here, on a busy computer)
});

test('a sound that dies away does not cost more and more: no numbers too small for the processor, also behind a shut gate', () => {
  // (found by measuring: without FAINT the fuzz cost twenty times as much from the tenth second on)
  const events = [...strum('E', 0.05), pluck(3, 7, 1.2)], long = 24, { clean, lead } = play(events, long, { on: {} });
  for (const [name, on, shut] of [['fuzz', at1('fuzz')], ['all', every], ['all, gate shut', every, true], ['Dream, gate shut', boardOf('dream'), true]]) { const each = Array(long).fill(Infinity); for (let round = 0; round < 3; round++) { const board = new Board(R), l = new Float32Array(128), r = new Float32Array(128); board.handle({ t: 'pedals', set: setOf(on) }); if (shut) board.handle({ t: 'gate', to: 0, d: 1.5 }); for (let k = 0; k < long; k++) { const t = performance.now(); for (let i = k * R; i + 128 <= (k + 1) * R; i += 128) board.process(clean[0].subarray(i, i + 128), clean[1].subarray(i, i + 128), lead.subarray(i, i + 128), l, r); each[k] = Math.min(each[k], performance.now() - t); } }
    const middle = (list) => [...list].sort((a, b) => a - b)[list.length >> 1], early = middle(each.slice(2, 8)), late = middle(each.slice(12)); assert.ok(late < 2.5 * early + 3, `${name}: ${early.toFixed(1)} ms for a second at first, ${late.toFixed(1)} later`); }
});

test('the rack: boards, pedals and knobs, what it tells the sound, what it remembers', async () => {
  const kept = new Map(); globalThis.localStorage = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v) };
  try {
    const told = [], rack = createRack({ place: 'telecaster', send: (list) => told.push(...list) }); let heard = 0; const off = rack.listen(() => heard++);
    assert.equal(rack.board, 'clean'); assert.equal(rack.name, 'Clean'); assert.equal(rack.boards.length, 6); assert.ok(rack.choose('rock')); assert.equal(rack.name, 'Rock'); assert.ok(rack.is('distortion') && rack.is('echo') && !rack.is('fuzz')); assert.equal(told.at(-1).set.distortion.on, true); assert.equal(told.at(-1).set.fuzz.on, false);
    rack.set('distortion', 'drive', 0.9); assert.equal(rack.board, null); assert.equal(rack.name, 'My board'); assert.deepEqual(told.at(-1), { t: 'pedals', set: { distortion: { drive: 0.9 } } }); rack.set('distortion', 'drive', boardOf('rock').distortion.drive); assert.equal(rack.board, 'rock', 'turned back it is the board again'); rack.step('echo'); assert.equal(rack.board, null); rack.step('echo', true); assert.equal(rack.board, 'rock');
    rack.set('fuzz', 'tone', 0.8); assert.equal(rack.board, 'rock', 'a pedal that is off may be set'); rack.step('fuzz'); assert.equal(rack.value('fuzz', 'tone'), 0.8); assert.match(rack.say('echo', 'time'), /^\d+ ms$/); assert.equal(rack.choose('nothing'), false); rack.set('fuzz', 'nothing', 1); rack.set('fuzz', 'drive', NaN); assert.equal(heard, 7);
    off(); rack.step('wah'); assert.equal(heard, 7); rack.dispose(); const again = createRack({ place: 'telecaster' }); assert.equal(again.board, null); assert.ok(again.is('fuzz') && again.is('wah') && again.is('distortion')); assert.equal(again.value('fuzz', 'tone'), 0.8); assert.equal(createRack({ place: 'education' }).board, 'clean', 'each guitar its own');
    const solo = createRack({ place: 'solo', first: SONG_BOARD }); assert.equal(solo.board, 'song'); assert.equal(solo.boards.length, 7); assert.ok(PEDALS.every((p) => !solo.is(p.key))); solo.step('chorus'); assert.equal(solo.board, null); solo.step('chorus'); assert.equal(solo.board, 'clean'); solo.choose('song'); assert.equal(solo.board, 'song'); solo.dispose(); assert.deepEqual(Object.keys(JSON.parse(kept.get('kw-arcade-pedals'))), ['telecaster', 'solo']);
    for (const bad of ['{', '[]', '{"telecaster":5}', '{"telecaster":{"board":"x","on":{"fuzz":{"drive":"a","tone":9}}}}']) { kept.set('kw-arcade-pedals', bad); const r = createRack({ place: 'telecaster' }); assert.ok(r.value('fuzz', 'tone') <= 1 && Number.isFinite(r.value('fuzz', 'drive'))); r.dispose(); }
    globalThis.localStorage = { getItem() { throw new Error('shut'); }, setItem() { throw new Error('shut'); } }; const r = createRack({ place: 'telecaster' }); r.choose('surf'); r.dispose(); assert.equal(r.board, 'surf');
  } finally { delete globalThis.localStorage; }
});
