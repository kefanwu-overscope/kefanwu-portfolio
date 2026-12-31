// Proof without ears for the pedals: plays the guitar's own sound code through the board's own sound code (play/20270203/guitar-pedals.js) in node and measures.
//   node pedals-measure.mjs              loudness of every board and pedal against Clean, sustain, false tones, what a step of the switch does, processor time
//   node pedals-measure.mjs even         the table EVEN of guitar-pedals.js, worked out anew
// The tests (tools/play-tests/guitar-pedals.test.mjs) and the pictures (pedals-pictures.cjs) use the functions.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GuitarVoice, OPEN_HZ } from '../../play/20270203/guitar-dsp.js';
import { Board, BOARDS, PEDALS, Four, soft, softSum, hard, hardSum } from '../../play/20270203/guitar-pedals.js';
import { CHORDS } from '../../play/20270203/guitar-core.js';
import { kind, tone, dB, rms, peak, clicks } from './guitar-analyse.mjs';
export { tone, dB, rms, peak, clicks };

export const R = 48000, LEVEL = 0.6; // (as the guitar plays into the frame)
// The whole state of the board for a list like { overdrive: { drive: 0.4 } }: what is named is on, the rest is off.
export const setOf = (on = {}) => Object.fromEntries(PEDALS.map((p) => [p.key, on[p.key] ? { on: true, ...on[p.key] } : { on: false }]));
export const boardOf = (key) => BOARDS.find((b) => b.key === key).on;
export const at1 = (pedal, knobs = {}) => ({ [pedal]: { ...Object.fromEntries(PEDALS.find((p) => p.key === pedal).knobs.map((k) => [k.key, k.rest])), ...knobs } });
// Events for the voice ({ at, t: 'pluck', ... }), events for the board ({ at, t: 'pedals', ... }), what is on from the start.
export function play(events, seconds, { on = null, steps = [], rate = R, key = 'telecaster', block = 128, level = LEVEL, thru = true } = {}) {
  const n = Math.round(seconds * rate), voice = new GuitarVoice(rate, kind(key)), board = new Board(rate, { level }), one = () => new Float32Array(n), cl = one(), cr = one(), lead = one(), left = one(), right = one();
  voice.handle({ t: 'control', level }); for (const { at = 0, ...e } of events) voice.handle({ ...e, d: at + (e.d || 0) });
  if (on) board.handle({ t: 'pedals', set: setOf(on) }); for (const { at = 0, ...e } of steps) board.handle({ ...e, d: at });
  for (let i = 0; i < n; i += block) { const to = Math.min(n, i + block), s = (x) => x.subarray(i, to); voice.process(s(cl), s(cr), to - i, s(lead)); if (thru) board.process(s(cl), s(cr), s(lead), s(left), s(right)); }
  return { left, right, clean: [cl, cr], lead, rate, board, voice };
}
export const pluck = (s, f, at, more = {}) => ({ t: 'pluck', s, f, v: 0.7, at, ...more });
export const strum = (name, at, more = {}) => CHORDS[name].map((f, s) => (f < 0 ? null : pluck(s, f, at + 0.014 * s, more))).filter(Boolean);
export const hands = (at) => [0, 1, 2, 3, 4, 5].map((s) => ({ t: 'damp', s, q: 0.05, at }));
// what a player does, so that loudness is measured on music: eight single notes all over the neck, a hand in between; four strummed chords
export const NOTES = [[0, 3], [1, 5], [2, 7], [3, 5], [4, 8], [5, 5], [3, 9], [5, 12]].flatMap(([s, f], i) => [pluck(s, f, 0.05 + 0.5 * i), { t: 'damp', s, q: 0.05, at: 0.53 + 0.5 * i }]);
export const STRUMS = ['E', 'G', 'C', 'Am'].flatMap((c, i) => [...(i ? hands(i - 0.02) : []), ...strum(c, 0.05 + i)]);

// Loudness after ITU-R BS.1770: the two filters (worked out for any rate), blocks of 0.4 s, both gates.
export function weighted(x, rate = R) {
  const pass2 = (y, f0, Q, high) => { const K = Math.tan(Math.PI * f0 / rate); let b, a0; if (high) { const Vh = 10 ** (3.999843853973347 / 20), Vb = Vh ** 0.4996667741545416; a0 = 1 + K / Q + K * K; b = [(Vh + Vb * K / Q + K * K) / a0, 2 * (K * K - Vh) / a0, (Vh - Vb * K / Q + K * K) / a0]; } else { a0 = 1 + K / Q + K * K; b = [1, -2, 1]; } const a1 = 2 * (K * K - 1) / a0, a2 = (1 - K / Q + K * K) / a0, out = new Float64Array(y.length); let p = 0, q = 0; for (let i = 0; i < y.length; i++) { const v = b[0] * y[i] + p; p = b[1] * y[i] - a1 * v + q; q = b[2] * y[i] - a2 * v; out[i] = v; } return out; };
  return pass2(pass2(x, 1681.974450955533, 0.7071752369554196, true), 38.13547087602444, 0.5003270373238773, false);
}
export function lufs(l, r, rate = R) {
  const a = weighted(l, rate), b = weighted(r, rate), wide = Math.round(0.4 * rate), z = []; for (let i = 0; i + wide <= a.length; i += Math.round(0.1 * rate)) { let s = 0; for (let k = i; k < i + wide; k++) s += a[k] * a[k] + b[k] * b[k]; z.push(s / wide); }
  const as = (m) => -0.691 + 10 * Math.log10(m || 1e-12), mean = (list) => list.reduce((p, c) => p + c, 0) / (list.length || 1), loud = z.filter((m) => as(m) > -70), gate = as(mean(loud)) - 10; return as(mean(loud.filter((m) => as(m) > gate)));
}
export const loudness = (on, options = {}) => [NOTES, STRUMS].map((list) => { const { left, right, rate } = play([{ t: 'control', pickup: options.pickup || 0 }, ...list], 4.2, { on, ...options }); return lufs(left, right, rate); }); // [single notes, chords]

// ---- the wave's shape ----
export const LONG = 65536; // samples of a window; a tone at whole `turns` of it needs no window function
export function transform(re, im) { // Fourier's, in place, any power of two
  const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let l = 2; l <= n; l <<= 1) { const a = -2 * Math.PI / l, h = l >> 1; for (let k = 0; k < h; k++) { const c = Math.cos(a * k), s = Math.sin(a * k); for (let i = k; i < n; i += l) { const u = i + h, p = re[u] * c - im[u] * s, q = re[u] * s + im[u] * c; re[u] = re[i] - p; im[u] = im[i] - q; re[i] += p; im[i] += q; } } }
}
export function spectrum(x, from = 0, n = LONG) { // the strength of every whole turn of the window: 2 / n times the transform, so a sine of 1 gives 1
  const re = Float64Array.from({ length: n }, (u, i) => x[from + i]), im = new Float64Array(n); transform(re, im); return Float64Array.from({ length: n / 2 }, (u, i) => 2 * Math.hypot(re[i], im[i]) / n);
}
// The same sound with `times` as many samples, nothing added (one closed window; its ends must be quiet)
export function finer(x, times) { const n = x.length, m = n * times, re = Float64Array.from(x), im = new Float64Array(n); transform(re, im); const a = new Float64Array(m), b = new Float64Array(m); for (let i = 0; i < n / 2; i++) { a[i] = re[i]; b[i] = -im[i]; if (i) { a[m - i] = re[n - i]; b[m - i] = -im[n - i]; } } transform(a, b); return a.map((v) => v / n); }
export const turnsOf = (hz, rate = R) => Math.round(hz * LONG / rate) | 1; // (an odd number: no false tone can fall on a true one)
// A steady sine into the guitar's lead, the board's sound out, as strengths by whole turns. `hz` is the nearest place that fits.
export function sine(on, hz, { size = 0.35, rate = R } = {}) {
  const k = turnsOf(hz, rate), n = Math.round(0.7 * rate) + LONG, board = new Board(rate, { level: LEVEL }), none = new Float32Array(n), lead = Float32Array.from({ length: n }, (u, i) => size * Math.sin(2 * Math.PI * k * i / LONG)), l = new Float32Array(n), r = new Float32Array(n); board.handle({ t: 'pedals', set: setOf(on) });
  for (let i = 0; i < n; i += 128) { const s = (x) => x.subarray(i, Math.min(n, i + 128)); board.process(s(none), s(none), s(lead), s(l), s(r)); } return { k, list: spectrum(l, n - LONG) };
}
// the strongest tone that is no multiple of the sine's, against the strongest that is, in dB
export function falseTone({ k, list }) { let bad = 0, good = 0; for (let i = 20; i < list.length; i++) { const off = i % k; if (off < 3 || k - off < 3) good = Math.max(good, list[i]); else bad = Math.max(bad, list[i]); } return dB(bad / good); }
// One curve alone at four times the rate, by the same means as in the pedals (mean between two samples), or `plainly`: at the browser's own rate, sample by sample.
export function bend(curve, gain, hz, { plainly = false, rate = R } = {}) {
  const k = turnsOf(hz, rate), n = 4096 + LONG, x = Float64Array.from({ length: n }, (u, i) => gain * Math.sin(2 * Math.PI * k * i / LONG)), f = curve === 'soft' ? soft : hard; if (plainly) return { k, list: spectrum(x.map(f), 4096) };
  return { k, list: spectrum(through(curve, x), 4096) };
}
export function through(curve, x) { // any sound through one curve alone, four times as fine and with the mean between two samples, as in the pedals
  const n = x.length, [f, F] = curve === 'soft' ? [soft, softSum] : [hard, hardSum], four = new Four(), wide = new Float64Array(4 * n), y = new Float64Array(n); four.up(x, wide, n); let was = 0, sum = F(0); for (let i = 0; i < 4 * n; i++) { const v = wide[i], d = v - was, now = F(v); wide[i] = Math.abs(d) > 1e-5 ? (now - sum) / d : f(v); was = v; sum = now; } four.down(wide, y, n); return y;
}
// What the textbook says of a sine of size `gain` cut at 1, partial n (odd): the Fourier integral in closed form; `square`: 4 / (pi n)
export const cut = (gain, n) => { if (n % 2 === 0) return 0; const a = Math.asin(Math.min(1, 1 / gain)); return Math.abs(4 / Math.PI * (gain * ((n === 1 ? a : Math.sin((n - 1) * a) / (n - 1)) - Math.sin((n + 1) * a) / (n + 1)) / 2 + Math.cos(n * a) / n)); };
export const square = (n) => (n % 2 ? 4 / Math.PI / n : 0);
// the same for any curve, by adding up one swing of it (4096 places: exact enough for a smooth curve)
export const fourier = (f, n) => { let a = 0, b = 0; for (let i = 0; i < 4096; i++) { const t = 2 * Math.PI * (i + 0.5) / 4096, y = f(Math.sin(t)); a += y * Math.sin(n * t); b += y * Math.cos(n * t); } return Math.hypot(a, b) / 2048; };

const main = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url), F = (v, d = 1) => (v >= 0 ? ' ' : '') + v.toFixed(d);
if (main && process.argv[2] === 'even') {
  const far = (on) => [0, 2].flatMap((pickup) => loudness(on, { pickup })), clean = far({}); // (the bright pickup and the warm one: the middle between them)
  for (const key of ['fuzz', 'overdrive', 'distortion']) console.log(`  ${key}: [${[0, 0.25, 0.5, 0.75, 1].map((drive) => `[${[0, 0.5, 1].map((t) => (-far({ [key]: { drive, tone: t } }).reduce((sum, v, i) => sum + v - clean[i], 0) / 4).toFixed(2)).join(', ')}]`).join(', ')}],  // to add to what stands there`);
} else if (main) {
  const [n0, c0] = loudness({}); console.log(`Clean: single notes ${F(n0)} LUFS, chords ${F(c0)} LUFS (at ${LEVEL})`);
  for (const b of BOARDS) { const [n, c] = loudness(b.on), s = play(STRUMS, 4.2, { on: b.on }); console.log(`${b.name.padEnd(11)} notes ${F(n - n0)} dB   chords ${F(c - c0)} dB   peak ${Math.max(peak(s.left), peak(s.right)).toFixed(2)}`); }
  for (const p of PEDALS) { const show = [0, null, 1].map((v) => { const k = Object.fromEntries(p.knobs.map((x) => [x.key, v ?? x.rest])), [n, c] = loudness({ [p.key]: k }); return `${F(n - n0)} ${F(c - c0)}`; }); console.log(`${p.name.padEnd(11)} notes, chords at 0 | rest | 10:  ${show.join('  |  ')}`); }
  for (const on of [{}, ...PEDALS.map((p) => at1(p.key)), boardOf('blues'), boardOf('metal'), boardOf('dream'), Object.assign({}, ...PEDALS.map((p) => at1(p.key)))]) {
    const voice = new GuitarVoice(R), n = R, a = [0, 1, 2, 3, 4].map(() => new Float32Array(n)); for (let s = 0; s < 6; s++) voice.handle({ t: 'pluck', s, f: 0, v: 0.7 }); for (let i = 0; i < n; i += 128) voice.process(a[0].subarray(i, i + 128), a[1].subarray(i, i + 128), 128, a[2].subarray(i, i + 128));
    const board = new Board(R, { level: LEVEL }); board.handle({ t: 'pedals', set: setOf(on) }); let best = Infinity; for (let round = 0; round < 10; round++) { const t = performance.now(); for (let i = 0; i < n; i += 128) { const s = (x) => x.subarray(i, i + 128); board.process(s(a[0]), s(a[1]), s(a[2]), s(a[3]), s(a[4])); } best = Math.min(best, performance.now() - t); }
    console.log(`${best.toFixed(2).padStart(6)} ms for a second of ${Object.keys(on).join(' + ') || 'nothing on'}`);
  }
}
export { OPEN_HZ };
