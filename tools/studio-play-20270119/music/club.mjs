// The instruments of a small band at night, worked out from what they are: an upright bass plucked with a finger, an old upright piano, vibraphone bars, a clarinet, a trumpet
// with a mute, wire brushes on a snare drum. No recording. (Clarinet and trumpet were measured and left out of the jazz: README.md.) Players take (notes, n, options) and give { l, r }, as those of synth.mjs; `strokes` are drums, as those of drums.mjs.
import { RATE, TAU, hz, random, hash, filter, eq, bend, clamp, stereo, amp, convolve, curveSound } from './dsp.mjs';

const S = (s) => Math.round(s * RATE), tones = (n) => (Array.isArray(n.midi) ? n.midi : [n.midi]);
// a line that is never quite even: what a body of wood does to each tone (dB over frequency), the same every time
const uneven = (seed, deep) => { const c = random(seed), w = [...Array(11)].map((_, k) => [1.7 * (k + 1) ** 1.05, c() * Math.PI, 1 / (k + 1) ** 0.35]); return (f) => deep * w.reduce((s, [r, p, g]) => s + g * Math.sin(r * Math.log2(Math.max(f, 20) / 40) + p), 0) / 2.2; };
// one partial: it comes within `up` seconds, dies with `tau`, a share of it (`rest`) with `slow`; glide: how far off it starts (a factor) and how fast that is gone
function ring(l, r, at, end, gate, { f, phase = 0, L, R, up = 0.001, tau, rest = 0, slow = tau, glide = 0, back = 0.03 }) {
  if (f > RATE * 0.42 || f < 15) return; const a = Math.exp(-1 / (tau * RATE)), b = Math.exp(-1 / (slow * RATE)), u = Math.exp(-1 / (up * RATE)); let one = 1 - rest, two = rest, open = 1, c = Math.sin(phase), d = Math.cos(phase), step = 48, cos = 0, sin = 0;
  for (let i = 0; i < end; i++) {
    if (i % step === 0) { const t = i / RATE, w = TAU * f * (glide && t < back * 8 ? 1 + glide * Math.exp(-t / back) : 1) / RATE; cos = Math.cos(w); sin = Math.sin(w); if (one + two < 2e-5) return; }
    one *= a; two *= b; open *= u; const s = c * (one + two) * (1 - open) * gate[i], n = c * cos + d * sin; d = d * cos - c * sin; c = n; l[at + i] += s * L; r[at + i] += s * R;
  }
}
const gateOf = (end, long, away) => { const g = new Float32Array(end), k = Math.exp(-1 / (away * RATE)); let v = 1; for (let i = 0; i < end; i++) { if (i > long) v *= k; g[i] = v * Math.min(1, (end - i) / 200); } return g; };
const hiss = (x, chance, at, { gain, tau, rise = 0.0005, list }) => { const n = Math.min(x.length - at, S(tau * 8 + rise)); if (n < 8) return; const y = new Float32Array(n); for (let i = 0; i < n; i++) y[i] = chance(); eq(y, list); for (let i = 0; i < n; i++) { const t = i / RATE; x[at + i] += gain * y[i] * Math.min(1, t / rise) * Math.exp(-t / tau) * Math.min(1, (n - i) / 100); } };

/* ---- the upright bass ----
   A heavy string of gut and steel, pulled aside by the flesh of a finger over the end of the fingerboard and let go. No frets: every tone is a few hundredths of a semitone off, and the
   finger that holds the string is soft, so it rings shorter than an electric bass; the four open strings ring longer. It swings in two planes: across the bridge (loud, short) and along it
   (softer, longer), a little apart in tune. In the first moments it touches the fingerboard: the middle partials come later and grow (the growl). Then the body, big and uneven. */
const BODY = [[25, -22], [35, -11], [45, -4], [60, 2], [72, 0], [98, 4], [125, 1], [160, 2.5], [210, 0], [280, -2], [400, -1], [560, -3], [800, -2.5], [1150, -4], [1700, -7], [2500, -10], [3600, -18], [6000, -36], [12000, -60]];
let body = null;
export function upright(notes, n, { seed = 5, growl = 0.6, finger = 1, long = 1 } = {}) {
  const x = new Float32Array(n); body ||= curveSound(BODY, 4096, uneven(17, 2.2));
  notes.forEach((note, k) => {
    const m = tones(note)[0], c = random(hash(seed, k, m, 'bass')), next = notes[k + 1], at = Math.round(note.at), dead = note.how === 'dead', open = [28, 33, 38, 43].includes(m) && !dead, v = note.v * (dead ? 0.8 : 1), held = Math.min(note.long, next ? next.at - at + S(0.004) : Infinity), away = 0.02 + 0.012 * c() ** 2, end = Math.min(n - at, Math.round(held + S(away) * 7));
    const f = hz(m) * 2 ** ((open ? 0 : 3.5 * clamp(c.gauss(), -1.8, 1.8)) / 1200), gate = gateOf(end, held, away), place = 0.21 + 0.03 * c(), flesh = 460 + 1250 * v, base = (dead ? 0.035 : open ? 0.75 : 0.5) * long * (55 / f) ** 0.42, slides = note.how === 'slide';
    for (let p = 1; p <= 46 && p * f < 3600; p++) {
      const own = random(hash(m, p, 'string')), g = Math.abs(Math.sin(Math.PI * p * place)) / p * Math.exp(-p * f / flesh) * (1 + 0.1 * c.gauss()); if (g < 4e-5) continue; const fp = f * p * Math.sqrt(1 + 6e-5 * p * p), tau = base / (1 + 0.28 * (p - 1) ** 1.05) * (0.8 + 0.25 * (1 + own())), glide = slides ? -0.095 : 0.0045 * v * v, back = slides ? 0.032 : 0.05, mid = clamp((p * f - 180) / 260, 0, 1);
      ring(x, x, at, end, gate, { f: fp, phase: 0.4 * c(), L: 0.5 * g, R: 0.5 * g, up: 0.0022 + 0.004 * (1 - v), tau, glide, back });
      if (!dead) ring(x, x, at, end, gate, { f: fp * (1 + 0.0011 * own() + 0.0004), phase: 3 * own(), L: 0.5 * g * (0.3 + growl * 1.5 * mid * v), R: 0.5 * g * (0.3 + growl * 1.5 * mid * v), up: 0.012 + 0.07 * mid, tau: tau * 1.7, glide, back });
    }
    hiss(x, c, at, { gain: 0.16 * v * finger, tau: 0.007, rise: 0.0015, list: [['band', 420, 0.5]] }); hiss(x, c, Math.max(0, at - S(0.004)), { gain: 0.05 * v * finger, tau: 0.004, rise: 0.001, list: [['band', 1900, 0.6]] }); if (dead) hiss(x, c, at, { gain: 0.25 * v, tau: 0.018, list: [['band', 160, 0.7]] });
  });
  const y = convolve(x, body); return { l: y, r: Float32Array.from(y) };
}

/* ---- the piano ----
   Stiff strings (their partials run sharp, more so in the treble), three to a tone and not quite together: at first they push the soundboard as one and die fast, what is left between them
   goes on for long. The hammer strikes at an eighth of the string, its felt lets more of the high partials through the harder it falls. The board takes every partial differently. */
const board = uneven(29, 2.6), boardR = uneven(31, 2.2), stiff = (m) => Math.exp(0.0926 * m - 13.64) + Math.exp(-0.0847 * m - 5.82);
export function piano(notes, n, { seed = 9, old = 1, bright = 1, pedal = 0, wide = 0.6, knock = 1 } = {}) {
  const out = stereo(n), wood = new Float32Array(n);
  notes.forEach((note, k) => tones(note).forEach((m, j) => {
    const c = random(hash(seed, k, j, m, 'piano')), key = random(hash(seed, m, 'strings')), at = Math.max(0, Math.round(note.at) + Math.round(RATE * 0.0035 * (j * 0.7 + c()))), v = clamp(note.v * (1 + 0.06 * c.gauss()) * (j === tones(note).length - 1 ? 1.08 : 0.94), 0.05, 1), held = note.long + S(pedal), away = 0.035 + 0.05 * 2 ** (-(m - 48) / 14), end = Math.min(n - at, Math.round(held + S(away) * 7)); if (end < 10) return;
    const f0 = hz(m) * 2 ** (((m - 60) * 0.035 + old * 1.1 * key()) / 1200), B = stiff(m), gate = gateOf(end, held, away), first = 0.74 * 2 ** (-(m - 60) / 22), apart = old * (1.3 + 0.9 * key()), slope = (21 - 12 * v) / bright * (f0 > 262 ? (262 / f0) ** 0.42 : 1), side = clamp((m - 62) / 34, -1, 1) * wide, strike = 1 / (7.9 + 0.7 * key()), level = 0.3 * v ** 1.35;
    for (let p = 1; p <= 60; p++) {
      const f = f0 * p * Math.sqrt(1 + B * p * p); if (f > 9000) break; const own = random(hash(m, p, 'board')), low = f < 110 ? (f / 110) ** 1.6 : 1, g = level * low * (0.07 + Math.abs(Math.sin(Math.PI * p * strike))) * 10 ** (-(slope * f / 1000) / 20) * amp(1.2 * c.gauss()); if (g < 2e-5) continue;
      const tau = first / (1 + (f / 3000) ** 1.1 * 1.7) * (0.8 + 0.3 * own()), L = g * amp(board(f)) * Math.sqrt(0.5 * (1 - side)), R = g * amp(boardR(f)) * Math.sqrt(0.5 * (1 + side)), up = 0.0011 + 0.0016 * (1 - v);
      ring(out.l, out.r, at, end, gate, { f, phase: 0.6 * c(), L, R, up, tau, rest: 0.1, slow: tau * 4.2 }); if (m > 42) ring(out.l, out.r, at, end, gate, { f: f * 2 ** (apart * (0.7 + 0.3 * own()) / 1200), phase: 0.6 * c() + 0.5, L: L * 0.55, R: R * 0.62, up, tau: tau * 1.25, rest: 0.16, slow: tau * 4.8 });
    }
    hiss(wood, c, at, { gain: 0.05 * knock * v * v, tau: 0.011, rise: 0.0008, list: [['band', 330 + 60 * key(), 0.8]] }); hiss(wood, c, at, { gain: 0.016 * knock * v * v, tau: 0.004, list: [['band', 2100, 0.6]] });
  }));
  for (let i = 0; i < n; i++) { out.l[i] += wood[i]; out.r[i] += 0.8 * wood[i]; } return out;
}

/* ---- vibraphone: bars of metal, tuned 1 : 4 : 10, each mode a pair a little apart; a mallet wound with yarn; the tube below strengthens the lowest one ---- */
export function bars(notes, n, { seed = 3, hard = 0.5, long = 1 } = {}) {
  const out = stereo(n);
  notes.forEach((note, k) => tones(note).forEach((m, j) => {
    const c = random(hash(seed, k, j, m, 'bars')), own = random(hash(seed, m, 'bar')), at = Math.round(note.at + 90 * j), v = note.v, away = 0.09, end = Math.min(n - at, Math.round(note.long + S(away) * 7)); if (end < 10) return; const f = hz(m) * 2 ** (1.5 * own() / 1200), gate = gateOf(end, note.long, away), side = clamp((m - 72) / 26, -0.6, 0.6), L = Math.sqrt(0.5 * (1 - side)), R = Math.sqrt(0.5 * (1 + side)), tau = 1.9 * long * 2 ** (-(m - 65) / 18), hit = 0.5 + 0.5 * c();
    const one = (ratio, g, t, up) => { const e = 0.3 * v ** 1.2 * g; ring(out.l, out.r, at, end, gate, { f: f * ratio, phase: 0.3 * c(), L: e * L, R: e * R, up, tau: t, rest: 0.15, slow: t * 1.8 }); ring(out.l, out.r, at, end, gate, { f: f * ratio + 0.35 + 0.25 * own(), phase: 1 + own(), L: e * 0.28 * R, R: e * 0.28 * L, up, tau: t * 1.1 }); };
    one(1, 1, tau, 0.0014); one(3.984 + 0.012 * own(), hard * (0.1 + 0.42 * v) * (0.55 + 0.9 * hit), tau * 0.2, 0.0008); one(9.9 + 0.12 * own(), hard * 0.17 * v * v * (1.4 - hit), 0.045, 0.0005); if (f < 700) one(18.1, hard * 0.05 * v * v, 0.02, 0.0004);
    hiss(out.l, c, at, { gain: 0.05 * v * L, tau: 0.006, rise: 0.001, list: [['band', 520, 0.6]] }); hiss(out.r, c, at, { gain: 0.05 * v * R, tau: 0.006, rise: 0.001, list: [['band', 560, 0.6]] });
  }));
  return out;
}

/* ---- clarinet: a reed that opens and shuts on a tube closed at the reed. The air column is a delay line, so what one hears is the oscillation itself: it starts, overshoots, settles.
   Above about 1500 Hz the open holes let the sound out instead of sending it back. Twice the rate, for the reed bends hard ---- */
export function clarinet(notes, n, { seed = 11, breath = 0.045, vib = 0.6 } = {}) {
  const M = 2, R = RATE * M, N = n * M, y = new Float32Array(n), c = random(seed), line = new Float32Array(4096); let w = 0, lost = 0, puff = 0, air = 0, slow = 0, f = 300, hp = 0, hp1 = 0; const list = notes.map((o) => ({ ...o, m: tones(o)[0] })); let k = -1;
  let soft = 0; for (let i = 0; i < N; i++) {
    const t = i / M; while (k + 1 < list.length && list[k + 1].at <= t) k++; const o = k >= 0 ? list[k] : null, since = o ? (t - o.at) / RATE : 0, sounding = o && t < o.at + o.long, joined = o && k > 0 && o.at - (list[k - 1].at + list[k - 1].long) < S(0.03) && o.hard !== 1;
    const goal = o ? hz(o.m) * 2 ** ((vib * 7 * Math.min(1, Math.max(0, since - 0.25) / 0.3) * Math.sin(TAU * 5.1 * since)) / 1200 - 0.02 * Math.exp(-since / 0.03)) : f; f += (goal - f) * 0.0016;
    const want = sounding ? (0.66 + 0.24 * o.v) * (joined ? 1 : 1 + 0.12 * Math.exp(-since / 0.04)) : 0; puff += (want - puff) * (want > puff ? 0.0007 : 0.0004); slow += (c() - slow) * 0.0004; const noise = c(); air = puff * (1 + 0.9 * slow) + breath * puff * noise;
    const d = R / f / 2 - 1.1, j = Math.floor(d), g = d - j, a = line[(w - j) & 4095], b = line[(w - j - 1) & 4095], back0 = a + g * (b - a); lost += (back0 - lost) * 0.42; const diff = -0.95 * lost - air, reed = clamp(0.7 - 0.3 * diff, -1, 1); line[w = (w + 1) & 4095] = air + diff * reed;
    const s = line[w]; hp = 0.82 * (hp + s - hp1); hp1 = s; const v = 0.55 * s + 0.75 * hp; soft += (v - soft) * 0.5; if (i % M === 1) y[(i / M) | 0] = soft;
  }
  eq(y, [['high', 120, 0.7], ['peak', 1500, 0.8, 2], ['low', 6500, 0.6]]); return { l: y, r: Float32Array.from(y) };
}

/* ---- trumpet with a straight mute: lips that buzz (all partials, more of the high ones with more breath, each entering a little after the one below), the mute's own hollow places ---- */
export function muted(notes, n, { seed = 13, vib = 1 } = {}) {
  const out = new Float32Array(n), mute = curveSound([[80, -40], [200, -22], [400, -13], [700, -8], [1100, -3], [1700, 2], [2300, 3], [3000, 0], [4000, -4], [5500, -7], [8000, -14], [12000, -26]], 2048, uneven(41, 3));
  notes.forEach((note, k) => { const m = tones(note)[0], c = random(hash(seed, k, m)), at = Math.round(note.at), v = note.v, end = Math.min(n - at, Math.round(note.long + S(0.045) * 6)); if (end < 10) return; const many = Math.min(30, Math.floor(9500 / hz(m))), own = [...Array(many)].map(() => ({ x: 0, y: 0 })); let turn = 0, drift = 0;
    for (let i = 0; i < end; i++) { const t = i / RATE, up = 1 - Math.exp(-t / 0.016), gone = i > note.long ? Math.exp(-(i - note.long) / S(0.03)) : 1, b = v * up * gone * (1 + 0.18 * Math.exp(-t / 0.05)); drift += (c() - drift) * 0.0006; const f = hz(m) * 2 ** ((vib * 16 * clamp((t - 0.22) / 0.25, 0, 1) * Math.sin(TAU * 5.4 * t) - 55 * Math.exp(-t / 0.018) + 60 * drift) / 1200); turn += TAU * f / RATE; let s = 0;
      for (let p = 0; p < many; p++) { const q = own[p]; q.x += (c() - q.x) * 0.0009; const late = clamp((t - 0.0022 * p) / 0.02, 0, 1); s += Math.sin((p + 1) * turn) * late * (1 + 3.5 * q.x) * Math.exp(-(p + 1) * (0.34 - 0.24 * b)); } out[at + i] += 0.25 * b * s + 0.012 * b * c(); } });
  const y = convolve(out, mute); return { l: y, r: Float32Array.from(y) };
}

/* ---- brushes: a fan of thirty wires. Stirred over the rough head it hisses, brighter the faster it goes; laid on it, the wires land one after the other within a few thousandths of a second ---- */
const pairOf = (n, c, same = 0.55) => { const s = stereo(n); for (let i = 0; i < n; i++) { const m = c(), d = c(); s.l[i] = same * m + (1 - same) * d; s.r[i] = same * m - (1 - same) * d; } return s; };
const top = (s, to = 1) => { let t = 0; for (const x of [s.l, s.r]) for (const v of x) t = Math.max(t, Math.abs(v)); for (const x of [s.l, s.r]) for (let i = 0; i < x.length; i++) x[i] *= to / t; return s; };
const head = (s, c, { f, gain, tau }) => { for (const [ratio, g, t] of [[1, 1, 1], [1.59, 0.5, 0.6], [2.14, 0.35, 0.45], [2.65, 0.2, 0.3]]) { const w = TAU * f * ratio * (1 + 0.01 * c()) / RATE, a = gain * g * (1 + 0.3 * c()); for (let i = 0, n = Math.min(s.l.length, S(tau * t * 7)); i < n; i++) { const u = i / RATE, y = a * Math.sin(w * i * (1 + 0.03 * Math.exp(-u / 0.012))) * Math.exp(-u / (tau * t)) * Math.min(1, u / 0.0015); s.l[i] += y; s.r[i] += y; } } return s; };
export const STROKES = {
  // one half turn of the hand, a beat long; it swells in the middle and the next one takes over
  stir(v, c, take) { const n = S(0.72), low = pairOf(n, c), high = pairOf(n, c, 0.4), s = stereo(n), late = 0.36 + 0.07 * c(), from = take % 2 ? 1 : -1; eq(low, [['high', 650, 0.6], ['low', 2600, 0.6]]); eq(high, [['high', 2400, 0.6], ['peak', 4200, 0.7, 2], ['low', 8200, 0.6]]); let rough = 0;
    for (let i = 0; i < n; i++) { const u = i / n, speed = u < late ? Math.sin(0.5 * Math.PI * u / late) ** 1.5 : Math.cos(0.5 * Math.PI * (u - late) / (1 - late)) ** 1.7; rough += (c() - rough) * 0.012; const k = speed * (1 + 3 * rough), side = 0.28 * from * Math.cos(Math.PI * u); s.l[i] = (0.75 * low.l[i] * k + 0.95 * high.l[i] * k * speed) * (1 - side); s.r[i] = (0.75 * low.r[i] * k + 0.95 * high.r[i] * k * speed) * (1 + side); } return s; },
  // the wires laid on the head: soft, with the skin under them and the snares that answer
  tap(v, c) { const n = S(0.26), s = pairOf(n, c), wires = stereo(n); eq(s, [['high', 500, 0.6], ['peak', 2400, 0.7, 2], ['low', 6200 + 2600 * v, 0.6]]); for (let k = 0; k < 28; k++) { const at = S(0.0085 * Math.abs(c.gauss()) * (1.3 - 0.6 * v)), g = 0.5 + 0.5 * c(), L = 0.5 + 0.35 * c(); for (let i = at; i < Math.min(n, at + 700); i++) { const e = g * Math.exp(-(i - at) / S(0.0022)); wires.l[i] += s.l[i] * e * L; wires.r[i] += s.r[i] * e * (1 - L); } }
    for (let i = 0; i < n; i++) { const t = i / RATE, e = 0.16 * v * Math.min(1, t / 0.004) * Math.exp(-t / 0.055); s.l[i] = wires.l[i] + s.l[i] * e; s.r[i] = wires.r[i] + s.r[i] * e; } return head(s, c, { f: 188, gain: 0.07 + 0.09 * v, tau: 0.045 }); },
  // an accent: a tap that is drawn away over the head
  flick(v, c, take) { const a = STROKES.tap(v, c), b = STROKES.stir(v, c, take), n = S(0.42), s = stereo(n); for (const [x, y, z] of [[s.l, a.l, b.l], [s.r, a.r, b.r]]) for (let i = 0; i < n; i++) x[i] = (y[i] || 0) + 0.8 * z[Math.min(z.length - 1, S(0.1) + i)] * Math.min(1, i / S(0.01)) * Math.exp(-i / S(0.11)) * Math.min(1, (n - i) / 300); return s; },
};
const made = new Map();
export const strokes = Object.fromEntries(Object.keys(STROKES).map((name) => [name, (v, take, many = 9) => { const step = clamp(Math.ceil(v * 8), 1, 8), turn = take % many, key = `${name} ${step} ${turn}`; if (!made.has(key)) made.set(key, top(STROKES[name](step / 8, random(hash(name, step, turn)), turn))); return made.get(key); }]));
void bend; void filter;
