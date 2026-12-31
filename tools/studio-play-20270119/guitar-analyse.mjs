// Proof without ears: plays the guitar's own sound code (play/20270203/guitar-dsp.js) in node and measures what comes out.
// `node guitar-analyse.mjs` prints the whole table (tuning of every fret, dying times, partials, levels, processor time);
// `node guitar-analyse.mjs --wav <folder>` writes the listening files. The tests use the functions.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GuitarVoice, OPEN_HZ, share, pickEdge, dying, SIDE, STRING } from '../../play/20270203/guitar-dsp.js';
import { GUITARS } from '../../play/20270203/guitar-map.js';

export const kind = (key) => ({ pickups: GUITARS[key].pickups, body: key === 'education' ? 'printed' : 'solid' });
// Plays events ({ at: seconds, ...event }) and returns the two channels. Blocks of 128, as the browser does it.
export function play(events, seconds, { rate = 48000, key = 'telecaster', block = 128, voice = new GuitarVoice(rate, kind(key)), tap = null } = {}) {
  const n = Math.round(seconds * rate), left = new Float32Array(n), right = new Float32Array(n), list = events.map((e) => ({ ...e })).sort((a, b) => (a.at || 0) - (b.at || 0));
  if (tap) { const own = voice.segment.bind(voice); voice.segment = (l, r, from, step) => { own(l, r, from, step); tap(voice, step); }; }
  for (const { at = 0, ...e } of list) voice.handle({ ...e, d: at + (e.d || 0) });
  for (let i = 0; i < n; i += block) voice.process(left.subarray(i, Math.min(n, i + block)), right.subarray(i, Math.min(n, i + block)));
  return { left, right, rate, voice };
}
// The same, heard at the pickups: before the wiring, the amplifier and the room (for comparing with the formula).
export function atPickups(events, seconds, options = {}) {
  const out = []; play(events, seconds, { ...options, tap: (voice, n) => { for (let i = 0; i < n; i++) out.push(voice.sum[i]); } }); return Float64Array.from(out);
}
// Strength of one frequency under a Hann window, from sample `from` over n samples.
export function tone(x, rate, hz, from, n) {
  const w = 2 * Math.PI * hz / rate, v = 2 * Math.PI / n; let re = 0, im = 0;
  for (let i = 0; i < n; i++) { const h = (1 - Math.cos(v * i)) * x[from + i]; re += h * Math.cos(w * i); im -= h * Math.sin(w * i); }
  return Math.hypot(re, im) / n; // (the amplitude of a steady tone, halved)
}
// The pitch in cents off `hz`: the top of the lowest partial's own peak in the spectrum (fine search, no counting of zeros, no autocorrelation).
export function cents(x, rate, hz, from, n, reach = 25) {
  const at = (c) => tone(x, rate, hz * 2 ** (c / 1200), from, n), step = reach / 4; let best = 0, top = -1;
  for (let c = -reach; c <= reach + 1e-9; c += step) { const v = at(c); if (v > top) { top = v; best = c; } }
  let a = best - step, b = best + step; const g = (Math.sqrt(5) - 1) / 2; let p = b - g * (b - a), q = a + g * (b - a), fp = at(p), fq = at(q);
  while (b - a > 0.02) { if (fp > fq) { b = q; q = p; fq = fp; p = b - g * (b - a); fp = at(p); } else { a = p; p = q; fp = fq; q = a + g * (b - a); fq = at(q); } }
  return (a + b) / 2;
}
export const hzOf = (string, fret) => OPEN_HZ[string] * 2 ** (fret / 12);
export const dB = (v) => 20 * Math.log10(Math.max(1e-12, v));
export const rms = (x, from = 0, to = x.length) => { let s = 0; for (let i = from; i < to; i++) s += x[i] * x[i]; return Math.sqrt(s / (to - from)); };
export const peak = (x) => { let p = 0; for (const v of x) if (Math.abs(v) > p) p = Math.abs(v); return p; };

// The partials of a note at the pickups against sin(n pi p') sin(n pi d') / n, both shares of the swinging length, times the pick's rounding,
// the pickup's width and the dying over the window. Returns [{ n, hz, got, want }] in dB, both set to 0 for the mean of the strong ones.
export function partials({ string, fret = 0, p = 0.17, v = 0.7, pickup = 0, key = 'telecaster', rate = 48000, from = 0.03, seconds = 0.25, count = 24 }) {
  const x = atPickups([{ t: 'control', pickup }, { t: 'pluck', s: string, f: fret, v, p, at: 0.05 }], 0.05 + from + seconds + 0.05, { key, rate });
  const L = share(fret), hz = hzOf(string, fret), stiff = STRING[string].stiff / L ** 2, place = GUITARS[key].pickups, round = pickEdge(v), n0 = Math.round((0.05 + from) * rate), n = Math.round(seconds * rate), out = [];
  const wide = 0.02 / 2 / OPEN_HZ[string] * rate, soft = Math.exp(-2 * Math.PI * Math.min(0.45, 0.44 / Math.max(1, 2 * wide)));
  for (let k = 1; k <= count; k++) {
    const f = k * hz * Math.sqrt((1 + stiff * k * k) / (1 + stiff)); if (f > 7000) break;
    let got = 0; for (let c = -36; c <= 36; c += 3) got = Math.max(got, tone(x, rate, f * 2 ** (c / 1200), n0, n));
    const q = f * round, turned = Math.abs(1 - 4 * q * q) < 1e-6 ? Math.PI / 4 : Math.cos(Math.PI * q) / (1 - 4 * q * q); // the raised cosine edge's own spectrum
    const rateOf = 3 * Math.LN10 / dying(string, fret, f), times = (t) => Math.exp(-rateOf * t); let re = 0, im = 0; // (over the window, with the sideways swing beating slowly against it)
    for (let i = 0; i < 200; i++) { const t = (i + 0.5) / 200, at = from + seconds * t, h = (1 - Math.cos(2 * Math.PI * t)) / 200, side = 0.7 * SIDE.heard * Math.exp(-rateOf / SIDE.dies * at), turn = 2 * Math.PI * f * (2 ** (SIDE.cents / 1200) - 1) * at; re += h * (times(at) + side * Math.cos(turn)); im += h * side * Math.sin(turn); }
    const kept = Math.hypot(re, im);
    const w = 2 * Math.PI * f / rate, dull = (1 - soft) / Math.sqrt(1 + soft * soft - 2 * soft * Math.cos(w));
    const hears = (d) => 2 * Math.sin(Math.PI * k * d / L), d = pickup === 0 ? hears(place.bridge[string]) : pickup === 2 ? hears(place.neck[string]) : null;
    // both pickups: their waves reach them at different times, so they add as arrows: 1 - e^(-i 2 pi n d) each
    const both = () => { const arrow = (u) => [1 - Math.cos(2 * Math.PI * k * u / L), Math.sin(2 * Math.PI * k * u / L)], a = arrow(place.bridge[string]), b = arrow(place.neck[string]); return Math.hypot(a[0] + b[0], a[1] + b[1]) / 2; };
    out.push({ n: k, hz: f, got: dB(got), want: dB(Math.abs(Math.sin(Math.PI * k * p / L) / k * (d ?? both()) * turned) * kept * dull) });
  }
  const strong = Math.max(...out.map((o) => o.want)) - 30, used = out.filter((o) => o.want > strong), shift = used.reduce((s, o) => s + o.got - o.want, 0) / used.length, top = Math.max(...out.map((o) => o.want));
  return out.map((o) => ({ ...o, got: o.got - shift - top, want: o.want - top }));
}
// The time to a thousandth of one partial, from two windows.
export function dies(x, rate, hz, t1, t2, n = Math.round(0.4 * rate)) { const a = tone(x, rate, hz, Math.round(t1 * rate), n), b = tone(x, rate, hz, Math.round(t2 * rate), n); return 60 * (t2 - t1) / (dB(a) - dB(b)); }
// How much sound there is above 9 kHz in short pieces (a click is a burst up there): the loudest piece of 2 ms.
export function clicks(x, rate, from = 0, to = x.length) {
  let y = Float64Array.from(x); for (let k = 0; k < 3; k++) { const w = 2 * Math.PI * 9000 / rate, c = Math.cos(w), s = Math.sin(w) / 1.4, a0 = 1 + s, z = new Float64Array(y.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < y.length; i++) { const v = ((1 + c) / 2 * (y[i] + x2) - (1 + c) * x1 + 2 * c * y1 - (1 - s) * y2) / a0; x2 = x1; x1 = y[i]; y2 = y1; y1 = v; z[i] = v; } y = z; }
  const step = Math.round(0.002 * rate); let top = 0, at = 0; for (let i = Math.max(0, Math.round(from)); i + step <= Math.min(y.length, to); i += step >> 1) { const e = rms(y, i, i + step); if (e > top) { top = e; at = i / rate; } } return { level: top, at };
}
export function wav(file, left, right, rate) {
  const n = left.length, b = Buffer.alloc(44 + 4 * n); b.write('RIFF', 0); b.writeUInt32LE(36 + 4 * n, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(rate, 24); b.writeUInt32LE(4 * rate, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(4 * n, 40);
  for (let i = 0; i < n; i++) { b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, left[i])) * 32767), 44 + 4 * i); b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, right[i])) * 32767), 46 + 4 * i); }
  fs.writeFileSync(file, b);
}
// ---- the listening files: every one played by the rules and the sound together ----
export async function listening(folder) {
  const { ROW, CHORDS } = await import('../../play/20270203/guitar-core.js'); fs.mkdirSync(folder, { recursive: true });
  const pluck = (s, f, at, more = {}) => ({ t: 'pluck', s, f, v: 0.7, at, ...more }), strum = (shape, at, { v = 0.72, up = false, gap = 0.016 } = {}) => { const k = shape.map((f, s) => [s, f]).filter(([, f]) => f >= 0); if (up) k.reverse(); return k.map(([s, f], i) => pluck(s, f, at + i * gap, { v: v * (up ? 0.9 - 0.04 * i : 1) })); };
  const open = [0, 0, 0, 0, 0, 0], save = (name, events, seconds, options) => { const { left, right, rate } = play(events, seconds, options); wav(path.join(folder, `${name}.wav`), left, right, rate); return `${name}.wav ${seconds} s, peak ${dB(peak(left)).toFixed(1)} dBFS, ${dB(rms(left)).toFixed(1)} dBFS on average`; };
  const row = (at0, beat, more = {}) => ROW.flatMap(([s, f], i) => [pluck(s, f, at0 + i * beat, { v: i % 4 ? 0.62 : 0.76, ...more }), ...(f ? [{ t: 'damp', s, q: 0.3, at: at0 + (i + 0.94) * beat }] : [{ t: 'damp', s, q: 0.3, at: at0 + (i + 1.05) * beat }])]);
  return [
    save('1-single-notes', open.map((f, s) => pluck(s, 0, 0.1 + 1.6 * s)).concat([[0, 12], [2, 7], [4, 5], [5, 12], [5, 22]].flatMap(([s, f], i) => [{ t: 'damp', s: -1, at: 9.5 + 1.4 * i }, pluck(s, f, 9.7 + 1.4 * i)])), 17),
    save('2-open-strum', [...strum(open, 0.1), ...strum(open, 3, { v: 0.5, gap: 0.05 }), ...strum(open, 6, { up: true }), ...strum(open, 8, { v: 1, gap: 0.009 })], 13),
    save('3-chords-E-A-D-G-C-Em-Am', Object.values(CHORDS).flatMap((c, i) => [...c.map((f, s) => ({ t: 'damp', s, at: 0.08 + 2 * i })), ...strum(c, 0.1 + 2 * i), ...strum(c, 1.1 + 2 * i, { up: true, v: 0.55 })]), 17),
    save('4-scale-run', row(0.1, 0.31), 6.5),
    save('5-hammer-pull-slide-bend', [pluck(3, 5, 0.1), { t: 'fret', s: 3, f: 7, how: 'hammer', v: 0.7, at: 0.8 }, { t: 'fret', s: 3, f: 5, how: 'pull', v: 0.7, at: 1.4 }, { t: 'damp', s: 3, at: 2.2 }, pluck(2, 3, 2.5), ...[4, 5, 6, 7, 8, 9, 10].map((f, i) => ({ t: 'fret', s: 2, f, how: 'slide', at: 3 + 0.045 * i })), { t: 'damp', s: 2, at: 4.6 }, pluck(4, 8, 4.9), ...Array.from({ length: 24 }, (u, i) => ({ t: 'bend', s: 4, c: 0.5 - 0.5 * Math.cos(Math.PI * i / 23), at: 5.3 + i / 80 })), ...Array.from({ length: 24 }, (u, i) => ({ t: 'bend', s: 4, c: 0.5 + 0.5 * Math.cos(Math.PI * i / 23), at: 6.3 + i / 60 })), { t: 'damp', s: 4, q: 0.3, at: 8 }], 9),
    save('6-switch-bridge-both-neck-then-tone-down', [0, 1, 2].flatMap((p) => [{ t: 'control', pickup: p, at: 0.05 + 2.5 * p }, ...strum(CHORDS.Em, 0.1 + 2.5 * p)]).concat([{ t: 'control', pickup: 0, tone: 0, at: 7.55 }, ...strum(CHORDS.Em, 7.6)]), 11),
    save('7-education-kit-notes-and-strum', [...open.map((f, s) => pluck(s, 0, 0.1 + 0.8 * s)), { t: 'damp', s: -1, at: 4.9 }, ...strum(CHORDS.G, 5.2), ...strum(CHORDS.C, 7.2)], 11, { key: 'education' }),
  ];
}
const main = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url), folder = process.argv[process.argv.indexOf('--wav') + 1];
if (main && process.argv.includes('--wav')) console.log((await listening(folder)).join('\n'));
else if (main) {
  const F = (v, d = 2) => v.toFixed(d).padStart(d + 5);
  for (const [key, rate] of [['telecaster', 48000], ['education', 44100]]) {
    console.log(`Cents off equal temperament, ${key} at ${rate}, frets 0 to 22`);
    for (let s = 0; s < 6; s++) console.log(s, Array.from({ length: 23 }, (u, f) => F(cents(play([{ t: 'pluck', s, f, v: 0.7 }], 1.4, { rate, key }).left, rate, hzOf(s, f), Math.round(0.15 * rate), Math.round(1.2 * rate)))).join(''));
  }
  console.log('Seconds to a thousandth, lowest partial: measured / set');
  for (let s = 0; s < 6; s++) console.log(s, [0, 5, 12, 19].map((f) => { const x = atPickups([{ t: 'pluck', s, f, v: 0.7, p: 0.4 * share(f) }], 1.6); return `fret ${f}: ${dies(x, 48000, hzOf(s, f), 0.1, 1.1).toFixed(1)} / ${dying(s, f, hzOf(s, f)).toFixed(1)}`; }).join('   '));
  console.log('Partials at the pickup, dB, measured/formula');
  for (const o of [{ string: 0, pickup: 0 }, { string: 0, pickup: 2 }, { string: 3, fret: 5, pickup: 2, p: 0.1 }, { string: 5, pickup: 0, p: 0.13 }]) console.log(JSON.stringify(o), partials(o).filter((q) => q.want > -30).map((q) => `${q.n}:${q.got.toFixed(1)}/${q.want.toFixed(1)}`).join(' '));
  const blocks = (n) => { const voice = new GuitarVoice(48000), a = new Float32Array(128), b = new Float32Array(128); let best = Infinity; for (let r = 0; r < 12; r++) { for (let s = 0; s < n; s++) voice.handle({ t: 'pluck', s, f: 0, v: 0.7 }); const t = performance.now(); for (let i = 0; i < 48000; i += 128) voice.process(a, b); best = Math.min(best, performance.now() - t); } return best; };
  const one = blocks(1), six = blocks(6); console.log(`Processor: ${one.toFixed(1)} ms for a second of one string, ${six.toFixed(1)} ms for six (best of 12 on a busy computer), ${((six - one) / 5).toFixed(2)} ms a string`);
}
