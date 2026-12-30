// The studio's tools: filters, stages that bend, echoes, rooms, compressors, the limiter. Whole pieces of sound at a time, far slower than they play,
// every bent stage worked out at eight times the rate. A stereo sound is { l, r }, two Float32Arrays of the same length. Nothing here is recorded.
export const RATE = 48000, TAU = 2 * Math.PI;
export const dB = (x) => 20 * Math.log10(Math.max(x, 1e-9)), amp = (d) => 10 ** (d / 20), clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);
export const stereo = (n) => ({ l: new Float32Array(n), r: new Float32Array(n) });
export const both = (s, fn) => ({ l: fn(s.l, 0), r: fn(s.r, 1) });

// A chance that is the same every time: random(seed) gives a function for -1 to 1; .gauss() for a bell curve with a spread of 1.
export function random(seed = 1) {
  let x = (Math.imul(seed, 2654435761) ^ 0x9e3779b9) >>> 0 || 1; const next = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 2147483648 - 1; };
  for (let i = 0; i < 8; i++) next(); next.gauss = () => { let s = 0; for (let i = 0; i < 6; i++) s += next(); return s / Math.SQRT2; }; return next;
}
export const hash = (...parts) => { let h = 2166136261; for (const c of parts.join('|')) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };

/* ---- second-order filters ---- */
export function shape(kind, f, Q = 0.7071, gain = 0, rate = RATE) {
  const w = TAU * Math.min(f, rate * 0.49) / rate, c = Math.cos(w), s = Math.sin(w), a = s / (2 * Q), A = 10 ** (gain / 40), q = 2 * Math.sqrt(A) * a; let b0, b1, b2, a0, a1, a2;
  if (kind === 'low') { b1 = 1 - c; b0 = b2 = b1 / 2; a0 = 1 + a; a1 = -2 * c; a2 = 1 - a; } else if (kind === 'high') { b1 = -(1 + c); b0 = b2 = -b1 / 2; a0 = 1 + a; a1 = -2 * c; a2 = 1 - a; }
  else if (kind === 'band') { b0 = a; b1 = 0; b2 = -a; a0 = 1 + a; a1 = -2 * c; a2 = 1 - a; } else if (kind === 'peak') { b0 = 1 + a * A; b1 = -2 * c; b2 = 1 - a * A; a0 = 1 + a / A; a1 = -2 * c; a2 = 1 - a / A; }
  else if (kind === 'shelf-low') { b0 = A * (A + 1 - (A - 1) * c + q); b1 = 2 * A * (A - 1 - (A + 1) * c); b2 = A * (A + 1 - (A - 1) * c - q); a0 = A + 1 + (A - 1) * c + q; a1 = -2 * (A - 1 + (A + 1) * c); a2 = A + 1 + (A - 1) * c - q; }
  else if (kind === 'shelf-high') { b0 = A * (A + 1 + (A - 1) * c + q); b1 = -2 * A * (A - 1 + (A + 1) * c); b2 = A * (A + 1 + (A - 1) * c - q); a0 = A + 1 - (A - 1) * c + q; a1 = 2 * (A - 1 - (A + 1) * c); a2 = A + 1 - (A - 1) * c - q; } else throw new Error(`filter '${kind}'`);
  return [b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0];
}
export function filter(x, kind, f, Q, gain, rate = RATE) { // in place
  const [b0, b1, b2, a1, a2] = shape(kind, f, Q, gain, rate); let p = 0, q = 0;
  for (let i = 0; i < x.length; i++) { const v = x[i], y = b0 * v + p; p = b1 * v - a1 * y + q; q = b2 * v - a2 * y; x[i] = y; } return x;
}
// eq(sound, [['high', 90], ['peak', 300, 1, -3], ...]) in place, one side or two
export function eq(s, list, rate = RATE) { for (const one of list || []) { if (s.l) { filter(s.l, one[0], one[1], one[2], one[3], rate); filter(s.r, one[0], one[1], one[2], one[3], rate); } else filter(s, one[0], one[1], one[2], one[3], rate); } return s; }
// a filter whose place moves with every sample (trapezoid, two poles; twice for four): cut(i) in Hz, res 0 to 1
export class Moving {
  constructor(rate = RATE) { this.rate = rate; this.a = 0; this.b = 0; }
  low(x, f, res) { const g = Math.tan(Math.PI * Math.min(f, this.rate * 0.45) / this.rate), k = 2 - 1.96 * res, a1 = 1 / (1 + g * (g + k)), v3 = x - this.b, v1 = a1 * (this.a + g * v3), v2 = this.b + g * v1; this.a = 2 * v1 - this.a; this.b = 2 * v2 - this.b; this.band = v1; this.high = x - k * v1 - v2; return v2; }
}
export const onepole = (x, f, rate = RATE) => { const k = 1 - Math.exp(-TAU * f / rate); let y = 0; for (let i = 0; i < x.length; i++) { y += k * (x[i] - y); x[i] = y; } return x; };

/* ---- more samples for what bends ---- */
const bessel = (x) => { let s = 1, t = 1; for (let k = 1; k < 30; k++) { t *= (x / (2 * k)) ** 2; s += t; if (t < 1e-12 * s) break; } return s; };
const KERNEL = new Map();
function kernel(M, half = 24) { // a Kaiser window low-pass, `half` samples of the slow rate to each side
  const key = M * 100 + half; if (KERNEL.has(key)) return KERNEL.get(key); const n = half * M, h = new Float64Array(2 * n + 1), beta = 8.6, cut = 0.92; let sum = 0;
  for (let i = -n; i <= n; i++) { const t = i / M, v = (t === 0 ? cut : Math.sin(Math.PI * cut * t) / (Math.PI * t)) * bessel(beta * Math.sqrt(Math.max(0, 1 - (i / n) ** 2))) / bessel(beta); h[i + n] = v; sum += v; }
  for (let i = 0; i < h.length; i++) h[i] *= M / sum; KERNEL.set(key, h); return h;
}
export function up(x, M, half = 24) { // no delay
  const h = kernel(M, half), n = half * M, y = new Float32Array(x.length * M);
  for (let p = 0; p < M; p++) { const w = []; for (let k = -half; k <= half; k++) { const i = k * M + p; w.push(i >= -n && i <= n ? h[i + n] : 0); } // y[iM + p] = sum x[i - k] h[kM + p]
    const W = Float64Array.from(w), size = W.length; for (let i = 0; i < x.length; i++) { let s = 0; const from = Math.max(0, i + half - x.length + 1), to = Math.min(size, i + half + 1); for (let k = from; k < to; k++) s += W[k] * x[i + half - k]; y[i * M + p] = s; } }
  return y;
}
export function down(y, M, half = 24) {
  const h = kernel(M, half), n = half * M, x = new Float32Array(Math.floor(y.length / M));
  for (let i = 0; i < x.length; i++) { let s = 0; const at = i * M, from = Math.max(-n, -at), to = Math.min(n, y.length - 1 - at); for (let k = from; k <= to; k++) s += h[k + n] * y[at + k]; x[i] = s / M; } return x;
}
// bend(x, fn, M): fn is a curve, worked out between the samples too; pieces of ten seconds keep the memory small
export function bend(x, fn, M = 8) {
  const piece = 10 * RATE, edge = 64, out = new Float32Array(x.length);
  for (let at = 0; at < x.length; at += piece) { const from = Math.max(0, at - edge), to = Math.min(x.length, at + piece + edge), y = up(x.subarray(from, to), M); for (let i = 0; i < y.length; i++) y[i] = fn(y[i]); const z = down(y, M); out.set(z.subarray(at - from, Math.min(z.length, at - from + piece)), at); }
  return out;
}
// tape: a soft bend that rounds what is loud, a little more low end, a little less at the very top
export const tape = (s, push = 1.2, lean = 0.06) => { const zero = Math.tanh(lean), k = 1 / (push * (1 - zero * zero)), fn = (v) => (Math.tanh(push * v + lean) - zero) * k; const out = (x) => filter(bend(x, fn, 4), 'high', 18, 0.7); return s.l ? both(s, out) : out(s); };

/* ---- the fast Fourier transform, and with it rooms ---- */
export function fft(re, im, back = false) {
  const n = re.length; for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let len = 2; len <= n; len <<= 1) { const half = len >> 1, step = (back ? TAU : -TAU) / len, cos = new Float64Array(half), sin = new Float64Array(half); for (let k = 0; k < half; k++) { cos[k] = Math.cos(step * k); sin[k] = Math.sin(step * k); }
    for (let i = 0; i < n; i += len) for (let k = 0; k < half; k++) { const a = i + k, b = a + half, x = re[b] * cos[k] - im[b] * sin[k], y = re[b] * sin[k] + im[b] * cos[k]; re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y; } }
  if (back) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
}
export function convolve(x, h) { // the whole of x through h, cut to x's length
  let size = 2; while (size < 4 * h.length) size <<= 1; size = Math.max(size, 32768); const step = size - h.length, hr = new Float64Array(size), hi = new Float64Array(size), y = new Float32Array(x.length); hr.set(h); fft(hr, hi);
  for (let at = 0; at < x.length; at += 2 * step) { // (two pieces at a time: one real, one imaginary)
    const re = new Float64Array(size), im = new Float64Array(size); re.set(x.subarray(at, Math.min(x.length, at + step))); if (at + step < x.length) im.set(x.subarray(at + step, Math.min(x.length, at + 2 * step))); fft(re, im);
    for (let k = 0; k < size; k++) { const a = re[k] * hr[k] - im[k] * hi[k], b = re[k] * hi[k] + im[k] * hr[k]; re[k] = a; im[k] = b; } fft(re, im, true);
    for (let k = 0; k < size; k++) { if (at + k < y.length) y[at + k] += re[k]; if (at + step + k < y.length) y[at + step + k] += im[k]; }
  } return y;
}
// a curve in dB over Hz as a short sound without delay: points [[hz, dB], ...] (the usual way over the cepstrum)
export function curveSound(points, long = 2048, ripple = null) {
  const n = 8192, re = new Float64Array(n), im = new Float64Array(n), at = (f) => { if (f <= points[0][0]) return points[0][1]; for (let i = 1; i < points.length; i++) if (f <= points[i][0]) { const [a, x] = points[i - 1], [b, y] = points[i], u = Math.log(f / a) / Math.log(b / a), v = 0.5 - 0.5 * Math.cos(Math.PI * u); return x + (y - x) * (0.5 * u + 0.5 * v); } return points.at(-1)[1]; };
  for (let k = 0; k <= n / 2; k++) { const f = Math.max(1, k * RATE / n); re[k] = re[(n - k) % n] = (at(f) + (ripple ? ripple(f) : 0)) * Math.LN10 / 20; }
  fft(re, im, true); im.fill(0); for (let k = 1; k < n / 2; k++) { re[k] *= 2; re[n - k] = 0; } fft(re, im);
  for (let k = 0; k < n; k++) { const m = Math.exp(re[k]), p = im[k]; re[k] = m * Math.cos(p); im[k] = m * Math.sin(p); } fft(re, im, true);
  const h = new Float32Array(long); for (let i = 0; i < long; i++) h[i] = re[i] * (i > long * 0.7 ? 0.5 + 0.5 * Math.cos(Math.PI * (i / long - 0.7) / 0.3) : 1); return h;
}
// A room or a plate as its answer to one short knock: noise that dies at its own pace in each band (seconds: [[hz, time to a thousandth], ...]), its beginning
// given by `early` ([ms, gain, side -1 to 1]) and by how fast it thickens. Late reverberation is just this: noise with a falling edge for each tone.
export function space({ seconds = 1.6, dies = [[200, 1.4], [1000, 1.5], [4000, 1.1], [9000, 0.6]], before = 0.012, thick = 0.02, early = [], low = 160, high = 9000, seed = 5, spread = 1 }) {
  const n = Math.round((seconds + before) * RATE), out = stereo(n), edges = [60, 150, 320, 640, 1200, 2300, 4200, 7000, 11000, 17000], at = (f) => { let v = dies[0][1]; if (f >= dies.at(-1)[0]) return dies.at(-1)[1]; for (let i = 1; i < dies.length; i++) if (f >= dies[i - 1][0] && f < dies[i][0]) { const u = Math.log(f / dies[i - 1][0]) / Math.log(dies[i][0] / dies[i - 1][0]); v = dies[i - 1][1] + u * (dies[i][1] - dies[i - 1][1]); } return v; };
  for (const [side, to] of [[0, out.l], [1, out.r]]) for (let b = 0; b + 1 < edges.length; b++) {
    const mid = Math.sqrt(edges[b] * edges[b + 1]), hiss = random(seed * 97 + b * 13 + side * 7), x = new Float32Array(n), k = Math.log(1000) / at(mid), skip = Math.round(before * RATE); for (let i = skip; i < n; i++) x[i] = hiss();
    filter(filter(x, 'high', edges[b], 0.7071), 'low', edges[b + 1], 0.7071); for (let i = skip; i < n; i++) { const t = (i - skip) / RATE; to[i] += x[i] * Math.exp(-k * t) * Math.min(1, 0.15 + t / thick); }
  }
  if (spread < 1) for (let i = 0; i < n; i++) { const m = 0.5 * (out.l[i] + out.r[i]), s = 0.5 * (out.l[i] - out.r[i]) * spread; out.l[i] = m + s; out.r[i] = m - s; }
  let e = 0; for (let i = 0; i < n; i++) e += out.l[i] ** 2 + out.r[i] ** 2; const g = Math.SQRT2 / Math.sqrt(e); for (let i = 0; i < n; i++) { out.l[i] *= g; out.r[i] *= g; }
  for (const [ms, gain, side = 0] of early) { const i = Math.round(ms / 1000 * RATE); for (const [x, share] of [[out.l, Math.sqrt(0.5 * (1 - side))], [out.r, Math.sqrt(0.5 * (1 + side))]]) { x[i] += gain * share * 0.62; x[i + 1] += gain * share * 0.3; x[i + 2] += gain * share * 0.08; } }
  return eq(eq(out, [['high', low, 0.7071], ['low', high, 0.7071]]), [['high', low, 0.5]]);
}
export const SPACES = {
  plate: { seconds: 2.3, dies: [[150, 1.5], [600, 1.9], [2000, 1.75], [5000, 1.15], [9000, 0.7]], before: 0.018, thick: 0.004, low: 260, high: 8200, seed: 11 },
  room: { seconds: 0.62, dies: [[120, 0.5], [500, 0.48], [2000, 0.42], [6000, 0.3], [12000, 0.18]], before: 0.004, thick: 0.012, early: [[5.1, 0.3, -0.5], [7.7, 0.26, 0.6], [11.3, 0.22, -0.2], [13.9, 0.2, 0.35], [18.7, 0.16, -0.7], [23.1, 0.13, 0.75], [31, 0.1, 0]], low: 110, high: 11000, seed: 23 },
  bar: { seconds: 0.95, dies: [[120, 0.7], [500, 0.8], [2000, 0.68], [6000, 0.4], [12000, 0.2]], before: 0.007, thick: 0.02, early: [[8.3, 0.2, 0.5], [12.9, 0.18, -0.6], [19.1, 0.14, 0.2], [27.7, 0.11, -0.3], [37, 0.08, 0.7]], low: 150, high: 8500, seed: 31 },
  hall: { seconds: 3.4, dies: [[150, 2.4], [600, 2.9], [2000, 2.5], [5000, 1.5], [9000, 0.8]], before: 0.026, thick: 0.06, low: 240, high: 7600, seed: 47 },
};
const MADE = new Map(); export const roomNamed = (name) => { if (!MADE.has(name)) MADE.set(name, space(SPACES[name])); return MADE.get(name); };
export function reverb(s, name) { const h = roomNamed(name), m = new Float32Array(s.l.length); for (let i = 0; i < m.length; i++) m[i] = 0.5 * (s.l[i] + s.r[i]); // each side hears mostly itself, and the other
  const side = (x) => { const y = new Float32Array(x.length); for (let i = 0; i < y.length; i++) y[i] = 0.65 * x[i] + 0.35 * (2 * m[i] - x[i]); return y; }; return { l: convolve(side(s.l), h.l), r: convolve(side(s.r), h.r) }; }

/* ---- echo, chorus ---- */
export function echo(s, { left, right, again = 0.35, low = 350, high = 4200, cross = 1 }) { // times in samples; crossing over from side to side
  const n = s.l.length, out = stereo(n), kl = 1 - Math.exp(-TAU * high / RATE), kh = 1 - Math.exp(-TAU * low / RATE), a = new Float32Array(n), b = new Float32Array(n); let l1 = 0, h1 = 0, l2 = 0, h2 = 0;
  for (let i = 0; i < n; i++) {
    const x = i >= left ? a[i - left] : 0, y = i >= right ? b[i - right] : 0; l1 += kl * (x - l1); h1 += kh * (l1 - h1); l2 += kl * (y - l2); h2 += kh * (l2 - h2); const p = l1 - h1, q = l2 - h2; out.l[i] = p; out.r[i] = q;
    a[i] = cross ? 0.5 * (s.l[i] + s.r[i]) + again * q : s.l[i] + again * p; b[i] = cross ? again * p + 0.3 * s.r[i] : s.r[i] + again * q;
  } return out;
}
export function chorus(s, { turns, length, deep = 0.0022, base = 0.011, mix = 0.5 }) { // `turns`: how often it swings in `length` samples (a whole number, so that a loop closes)
  const n = s.l.length, out = stereo(n), read = (x, p) => { const i = Math.floor(p), f = p - i; if (i < 1 || i + 2 >= n) return i >= 0 && i < n ? x[i] : 0; const a = x[i - 1], b = x[i], c = x[i + 1], d = x[i + 2]; return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))); };
  for (let i = 0; i < n; i++) { const w = TAU * turns * i / length, d = (p) => i - RATE * (base + deep * Math.sin(w + p)); out.l[i] = s.l[i] * (1 - 0.4 * mix) + mix * 0.7 * (read(s.l, d(0)) + 0.6 * read(s.r, d(2.1))); out.r[i] = s.r[i] * (1 - 0.4 * mix) + mix * 0.7 * (read(s.r, d(1.6)) + 0.6 * read(s.l, d(3.7))); } return out;
}

/* ---- loudness ridden by a hand ---- */
// The gain (a Float32Array) a compressor would put on `key`: threshold and knee in dB, ratio, attack and release in seconds. Then ride(s, gain).
export function pressed(key, { threshold = -18, ratio = 3, knee = 6, attack = 0.01, release = 0.15, low = 0, slow = 0 }) {
  const n = (key.l || key).length, gain = new Float32Array(n), one = key.l || key, two = key.r || key, hear = low ? [filter(Float32Array.from(one), 'high', low), filter(Float32Array.from(two), 'high', low)] : [one, two];
  const ka = Math.exp(-1 / (attack * RATE)), kr = Math.exp(-1 / (release * RATE)), ks = slow ? Math.exp(-1 / (slow * RATE)) : 0; let env = 0, lag = 0;
  for (let i = 0; i < n; i++) {
    const p = Math.max(Math.abs(hear[0][i]), Math.abs(hear[1][i])), x = p > 1e-6 ? 20 * Math.log10(p) : -120, over = x - threshold; let cut = 0; if (over > knee / 2) cut = over * (1 - 1 / ratio); else if (over > -knee / 2) cut = (1 - 1 / ratio) * (over + knee / 2) ** 2 / (2 * knee);
    if (cut > env) env = ka * env + (1 - ka) * cut; else { if (slow) { lag = ks * lag + (1 - ks) * env; env = Math.max(cut, kr * env + (1 - kr) * Math.min(lag, env)); } else env = kr * env + (1 - kr) * cut; } gain[i] = Math.exp(-env * Math.LN10 / 20);
  } return gain;
}
export const ride = (s, gain, make = 1) => { for (const x of s.l ? [s.l, s.r] : [s]) for (let i = 0; i < x.length; i++) x[i] *= gain[i] * make; return s; };
export const compress = (s, how) => ride(s, pressed(s, how), amp(how.make || 0));
// peak between the samples, four times as fine, for each sample
const FINE = (() => { const M = 4, half = 12, h = []; for (let p = 0; p < M; p++) { const w = []; let sum = 0; for (let k = -half + 1; k <= half; k++) { const t = k - p / M, v = Math.abs(t) < 1e-9 ? 1 : Math.sin(Math.PI * t) / (Math.PI * t), win = bessel(7 * Math.sqrt(Math.max(0, 1 - (t / half) ** 2))) / bessel(7); w.push(v * win); sum += v * win; } h.push(Float64Array.from(w.map((v) => v / sum))); } return h; })();
export function peaks(x) { const n = x.length, out = new Float32Array(n); for (let i = 0; i < n; i++) { let top = Math.abs(x[i]); for (let p = 1; p < 4; p++) { let s = 0; const w = FINE[p]; for (let k = 0; k < 24; k++) { const j = i + k - 11; if (j >= 0 && j < n) s += w[k] * x[j]; } s = Math.abs(s); if (s > top) top = s; } out[i] = top; } return out; }
// The limiter: looks `ahead` seconds ahead, closes and opens in curves, never lets a peak between the samples pass `ceiling` (dB).
export function limit(s, { ceiling = -1.3, ahead = 0.0025, release = 0.09 }) {
  const n = s.l.length, a = peaks(s.l), b = peaks(s.r), top = amp(ceiling), w = Math.round(ahead * RATE), need = new Float32Array(n), least = new Float32Array(n), gain = new Float32Array(n); for (let i = 0; i < n; i++) need[i] = Math.min(1, top / Math.max(a[i], b[i], 1e-9));
  const q = new Int32Array(n); let head = 0, tail = 0; for (let i = 0; i < n + w; i++) { if (i < n) { while (tail > head && need[q[tail - 1]] >= need[i]) tail--; q[tail++] = i; } const c = i - w; if (c >= 0) { while (q[head] < c - w) head++; least[c] = need[q[head]]; } } // the least of what comes and what was, w to each side
  const k = Math.exp(-1 / (release * RATE)); let g = 1; for (let i = 0; i < n; i++) { g = least[i] < g ? least[i] : 1 - (1 - g) * k; if (least[i] < g) g = least[i]; gain[i] = g; }
  const smooth = new Float32Array(n), win = []; let sum = 0; for (let j = -w; j <= w; j++) { const v = 0.5 + 0.5 * Math.cos(Math.PI * j / (w + 1)); win.push(v); sum += v; } for (let i = 0; i < n; i++) { let v = 0; for (let j = -w; j <= w; j++) v += win[j + w] * gain[clamp(i + j, 0, n - 1)]; smooth[i] = v / sum; }
  let most = 1; for (let i = 0; i < n; i++) if (smooth[i] < most) most = smooth[i]; return { ...ride({ l: Float32Array.from(s.l), r: Float32Array.from(s.r) }, smooth), gain: smooth, most: dB(most) };
}

/* ---- sides ---- */
// below `low` Hz both sides are the same (what is different there is taken away without a turn in phase elsewhere); width: how wide the rest stands
export function sides(s, { low = 130, width = 1 }) { const n = s.l.length, d = new Float32Array(n); for (let i = 0; i < n; i++) d[i] = 0.5 * (s.l[i] - s.r[i]) * width; filter(filter(d, 'high', low, 0.7071), 'high', low, 0.7071); for (let i = 0; i < n; i++) { const m = 0.5 * (s.l[i] + s.r[i]); s.l[i] = m + d[i]; s.r[i] = m - d[i]; } return s; }
export function add(to, from, gain = 1, pan = 0, at = 0) { // pan -1 to 1, equal power for one-sided sounds, a balance for two-sided ones
  const x = from.l || from, y = from.r || from, one = !from.l, a = one ? Math.cos((pan + 1) * Math.PI / 4) * Math.SQRT2 : Math.min(1, 1 - pan), b = one ? Math.sin((pan + 1) * Math.PI / 4) * Math.SQRT2 : Math.min(1, 1 + pan), n = Math.min(x.length, to.l.length - at); for (let i = Math.max(0, -at); i < n; i++) { to.l[at + i] += gain * a * x[i]; to.r[at + i] += gain * b * y[i]; } return to;
}

/* ---- files ---- */
export function wav(s, bits = 16) {
  const n = s.l.length, bytes = bits / 8, b = Buffer.alloc(44 + n * 2 * bytes); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2 * bytes, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(bits === 32 ? 3 : 1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(RATE, 24); b.writeUInt32LE(RATE * 2 * bytes, 28); b.writeUInt16LE(2 * bytes, 32); b.writeUInt16LE(bits, 34); b.write('data', 36); b.writeUInt32LE(n * 2 * bytes, 40);
  const hiss = random(3); for (let i = 0; i < n; i++) for (const [c, x] of [[0, s.l], [1, s.r]]) { const at = 44 + (2 * i + c) * bytes; if (bits === 32) b.writeFloatLE(x[i], at); else b.writeInt16LE(clamp(Math.round(x[i] * 32767 + 0.5 * (hiss() + hiss())), -32768, 32767), at); } return b;
}
export function readWav(b) { let at = 12, kind = 1, bits = 16, sides = 2, rate = RATE; while (at + 8 <= b.length) { const id = b.toString('latin1', at, at + 4), size = b.readUInt32LE(at + 4); if (id === 'fmt ') { kind = b.readUInt16LE(at + 8); sides = b.readUInt16LE(at + 10); rate = b.readUInt32LE(at + 12); bits = b.readUInt16LE(at + 22); if (kind === 65534) kind = b.readUInt16LE(at + 32); } if (id === 'data') { at += 8; const step = bits / 8, n = Math.floor(Math.min(size, b.length - at) / step / sides), s = stereo(n); for (let i = 0; i < n; i++) for (let c = 0; c < 2; c++) { const p = at + (i * sides + Math.min(c, sides - 1)) * step; (c ? s.r : s.l)[i] = kind === 3 ? b.readFloatLE(p) : bits === 16 ? b.readInt16LE(p) / 32768 : b.readInt32LE(p) / 2147483648; } return { ...s, rate }; } at += 8 + size + (size & 1); } throw new Error('no data in this WAV'); }
