// The second producer's instruments: what the second look (second.py) found dead, thin or hissing, built again. The first ones stay as they were in drums.mjs, strings.mjs and synth.mjs;
// a score takes the new ones by name. Drums: kickOak, snareOak, ghostOak (a rock kit), kickTight, snareTight, ghostTight (the machine's). Players: twoFingers (bass), singing (lead guitar), talk (moving bass).
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { RATE, TAU, hz, random, hash, filter, eq, bend, clamp, stereo, Moving, pressed, ride, convolve, shape } from './dsp.mjs';
import { skin, burst, pair, norm, close } from './drums.mjs'; import { strung, amplifier, cab } from './strings.mjs'; import { wave } from './synth.mjs';
const secs = (s) => Math.round(s * RATE), noise = (n, c, list) => { const x = new Float32Array(n); for (let i = 0; i < n; i++) x[i] = c(); return eq(x, list); };

/* ---- drums: every stroke lands a little beside the last one (place on the skin, tuning, how long the wires go on) ---- */
const LIVE = {
  // a wooden shell: the skin's own tone rings for a tenth of a second and carries the drum; the wires are a part of it, not the whole
  snareOak(v, c) {
    const n = secs(0.75), x = new Float32Array(n), side = 0.5 + 0.5 * c(), tuned = 1 + 0.006 * c(), hard = v ** 0.8, long = 1 + 0.14 * c();
    skin(x, { f: 184 * tuned, sharp: 0.2 * v, falls: 0.014, rings: 0.062 * long, gain: 0.8, over: 0.42 + 0.35 * side, chance: c }); skin(x, { f: 322 * tuned, sharp: 0.05, falls: 0.01, rings: 0.04, gain: 0.36 + 0.16 * side, over: 0.45, chance: c, partials: [[1, 1, 1], [1.5, 0.5, 0.7], [1.98, 0.35, 0.5], [2.44, 0.2, 0.4]] });
    const wires = noise(n, c, [['high', 1100, 0.6], ['peak', 2300, 0.8, 3.5], ['shelf-high', 5200, 0.6, -5 - 2.5 * c()], ['low', 9500, 0.6]]), wood = noise(n, c, [['band', 620, 0.5]]);
    for (let i = 0; i < n; i++) { const t = i / RATE, push = 0.55 + 0.45 * Math.sin(TAU * 184 * tuned * t); x[i] += hard * (wires[i] * Math.min(1, t / 0.0012) * (2.2 * Math.exp(-t / 0.03) * push + 0.95 * Math.exp(-t / (0.09 * long))) + wood[i] * 5.5 * Math.exp(-t / 0.024) * push); }
    burst(x, c, { gain: 0.95 * v * v, tau: 0.0026, list: [['band', 1900 + 500 * side, 0.6], ['low', 8000]] });
    const y = bend(x, (s) => Math.tanh(1.5 * s + 0.07) - 0.0699, 4); eq(y, [['high', 95, 0.8], ['peak', 3300, 0.8, 1.5]]); return pair(y);
  },
  ghostOak(v, c) { const s = LIVE.snareOak(0.22 + 0.33 * v, c); return eq(s, [['low', 5200, 0.6], ['peak', 190, 1, -2]]); },
  kickOak(v, c) {
    const x = new Float32Array(secs(0.5)), t0 = 1 + 0.008 * c(); skin(x, { f: 59.6 * t0, sharp: 0.95 + 0.35 * v, falls: 0.024, rings: 0.074 * (1 + 0.1 * c()), gain: 1, over: 0.34 + 0.08 * c(), chance: c, partials: [[1, 1, 1], [1.594, 0.5, 0.6], [2.136, 0.3, 0.4], [2.653, 0.18, 0.3], [3.6, 0.1, 0.16]] });
    burst(x, c, { gain: 2.4 * v * v, tau: 0.0034, rise: 0.0004, list: [['band', 1900 + 1000 * v + 500 * c(), 0.7], ['low', 7500]] }); burst(x, c, { gain: 0.8, tau: 0.01, list: [['band', 900, 0.8]] }); burst(x, c, { gain: 0.45, tau: 0.026, rise: 0.002, list: [['low', 380]] });
    const y = bend(x, (s) => Math.tanh(1.8 * s + 0.12) - 0.1194, 4); eq(y, [['high', 42, 0.9], ['peak', 84, 0.9, 3], ['peak', 300, 0.8, -4.5], ['peak', 2900, 0.9, 3.5]]); return pair(y);
  },
  // the machine: tuned to the key (A, 55 Hz), short, its weight at 90 to 110 Hz, so that the sub has the cellar to itself
  kickTight(v, c) {
    const x = new Float32Array(secs(0.3)); let turn = 0; const up = 1 + 0.004 * c(); for (let i = 0; i < x.length; i++) { const t = i / RATE, f = 52.2 * up + 82 * Math.exp(-t / 0.026) + 300 * Math.exp(-t / 0.006); turn += TAU * f / RATE; x[i] = Math.sin(turn) * Math.min(1, t / 0.0007) * (t < 0.036 ? 1 : Math.exp(-(t - 0.036) / 0.043)); }
    burst(x, c, { gain: 0.85 * v, tau: 0.0018, rise: 0.0006, list: [['band', 3900 + 500 * c(), 0.6]] }); burst(x, c, { gain: 0.5, tau: 0.006, list: [['band', 1500, 0.8]] }); const y = bend(x, (s) => Math.tanh(2 * s) * 0.98, 4); eq(y, [['high', 36, 0.8], ['peak', 108, 1, 3], ['peak', 320, 1, -4]]); return pair(y);
  },
  // the same wires on both sides, only a thin part of them apart: a drum has a place
  snareTight(v, c) {
    const n = secs(0.46), x = new Float32Array(n), s = stereo(n), tuned = 1 + 0.005 * c(), side = 0.5 + 0.5 * c(); skin(x, { f: 208 * tuned, sharp: 0.5, falls: 0.0085, rings: 0.05, gain: 0.9, over: 0.35 + 0.3 * side, chance: c, partials: [[1, 1, 1], [1.594, 0.55, 0.62], [2.136, 0.32, 0.42], [2.653, 0.18, 0.3]] }); skin(x, { f: 416 * tuned, sharp: 0.12, falls: 0.006, rings: 0.034, gain: 0.32, over: 0.3, chance: c, partials: [[1, 1, 1], [1.5, 0.4, 0.6]] });
    const list = [['high', 1000, 0.7], ['peak', 2400, 0.8, 4], ['shelf-high', 5600, 0.7, -6], ['low', 11000, 0.7]], middle = noise(n, c, list), wood = noise(n, c, [['band', 780, 0.5]]), way = (t) => Math.min(1, t / 0.0005) * (1.5 * Math.exp(-t / 0.026) + 0.5 * Math.exp(-t / (0.07 * (1 + 0.1 * side)))); for (let i = 0; i < n; i++) { const t = i / RATE; x[i] += v * (middle[i] * way(t) + 3 * wood[i] * Math.exp(-t / 0.018)); } burst(x, c, { gain: 0.8 * v, tau: 0.002, list: [['band', 2600, 0.5]] });
    for (const y of [s.l, s.r]) { const apart = noise(n, c, list); for (let i = 0; i < n; i++) y[i] = x[i] + 0.3 * v * apart[i] * way(i / RATE); } for (const k of ['l', 'r']) { s[k] = bend(s[k], (q) => Math.tanh(1.7 * q), 4); eq(s[k], [['high', 125, 0.8], ['peak', 560, 1, -2.5]]); } return s;
  },
  ghostTight(v, c) { const s = LIVE.snareTight(0.25 + 0.4 * v, c); return eq(s, [['high', 170, 0.7], ['low', 6500, 0.7]]); },
};
const LEVELS = 10, TAKES = 9, made = new Map(), KEEP = process.env.TMP && path.join(process.env.TMP, 'strokes'), SELF = hash(...['live.mjs', 'drums.mjs', 'dsp.mjs'].map((f) => fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), f), 'utf8'))).toString(36);
export const isLive = (name) => !!LIVE[name];
export function liveDrum(name, v, take) { const step = clamp(Math.ceil(v * LEVELS), 1, LEVELS), turn = (take * 4 + (take / TAKES | 0)) % TAKES, key = `${name}-${step}-${turn}`; if (made.has(key)) return made.get(key); const file = KEEP && path.join(KEEP, `${key}-${SELF}.f32`); let s; if (file && fs.existsSync(file)) { const b = fs.readFileSync(file), f = new Float32Array(b.buffer, b.byteOffset, b.length / 4), n = f.length / 2; s = { l: f.slice(0, n), r: f.slice(n) }; } else { s = close(norm(LIVE[name](step / LEVELS, random(hash(name, step, turn)), turn), 1)); if (file) { fs.mkdirSync(KEEP, { recursive: true }); const n = s.l.length, f = new Float32Array(2 * n); f.set(s.l); f.set(s.r, n); fs.writeFileSync(file, Buffer.from(f.buffer)); } } made.set(key, s); return s; }

/* ---- the bass, played with two fingers: one plucks nearer the bridge and a little harder, the other nearer the neck. Its deepest octave goes round the loudspeaker, as by a cable to the desk ---- */
export function twoFingers(notes, n, { play = {}, bottom = 9, growl = 4, breath = 1, blend = 0.45, seed = 1, split = 230, under = 0.8 } = {}) {
  const c = random(hash(seed, 'fingers')), hands = [[], []]; let turn = 0, was = -1e9; for (const o of notes) { turn = o.at - was > RATE * 0.5 ? 0 : 1 - turn; was = o.at; hands[turn].push({ ...o, v: clamp(o.v * (turn ? 0.9 : 1) * (1 + 0.07 * c()), 0.05, 1) }); }
  const own = { octave: 1, pickup: 2, tone: 0.85, near: 3, strings: 4, loose: 0.0025, hold: 0.07, ...play }, x = strung(hands[0], n, { ...own, pick: 0.1, seed }), y = strung(hands[1], n, { ...own, pick: 0.17, seed: seed + 50 }); for (let i = 0; i < n; i++) x[i] += y[i];
  eq(x, [['high', 32, 0.8], ['shelf-low', 105, 0.7, bottom]]); ride(x, pressed(x, { threshold: -19, ratio: 4, attack: 0.02, release: 0.16, knee: 8 }), 1);
  const low = Float32Array.from(x), high = Float32Array.from(x); filter(low, 'low', split, 0.5); filter(high, 'high', split, 0.5); const bent = bend(high, (v) => Math.tanh(growl * v + 0.1) - 0.0997, 4), rest = new Float32Array(n); for (let i = 0; i < n; i++) rest[i] = (1 - under) * low[i] + blend * bent[i] + (1 - blend) * high[i] * 0.5; if (breath) { const m = new Moving(), h = random(hash(seed, 'breath')); let k = 0, f = 3000, way = 1; for (let i = 0; i < n; i++) { while (k + 1 < notes.length && notes[k + 1].at <= i) { k++; way = 1 + 0.35 * h(); } const t = Math.max(0, i - (notes[k]?.at ?? 0)) / RATE; f += 0.004 * ((700 + 3300 * (notes[k]?.v ?? 0.7) * way * Math.exp(-t / 0.35)) - f); rest[i] = m.low(rest[i], f, 0.12); } } const out = convolve(rest, cab('bass', 0)); for (let i = 0; i < n; i++) out[i] += under * low[i]; return { l: out, r: Float32Array.from(out) };
}
/* ---- a lead that sings: a long tone shakes, its colour opens and closes under the hand, and after a while the loudspeaker answers the string and the octave comes forward ---- */
export function singing(notes, n, { play = {}, amp = {}, seed = 1, shake = 0.6, colour = 1.1, answers = 1.4, double = 0.42 } = {}) {
  const c = random(hash(seed, 'sing')), list = notes.map((o) => ({ ...o, vib: o.how === 'mute' || o.long < 0.36 * RATE ? o.vib : Math.max(o.vib || 0, shake * (0.8 + 0.3 * c()) * clamp(o.long / RATE / 0.8, 0.5, 1.25)) }));
  const take = (k) => { const x = strung(list, n, { ...play, seed, take: k, detune: k ? 5 : 0, loose: k ? 0.007 : (play.loose ?? 0.004) }), y = new Float32Array(n), wah = new Moving(), h = random(hash(seed, k, 'hand')); let j = 0, slow = 0, aim = 0, goal = 1500, swell = 0; wah.g = 0;
    let p = 0, q = 0, b = [0, 0, 0, 0, 0]; for (let i = 0; i < n; i++) { while (j + 1 < list.length && list[j + 1].at <= i) { j++; aim = 0.35 * h(); } if (i % 32 === 0) { const o = list[j], t = Math.max(0, i - o.at) / RATE, f = hz([o.midi].flat().at(-1) + (o.bend || 0)); slow += 0.012 * (aim - slow); goal = clamp(1050 + 0.6 * f + 1500 * Math.exp(-t / 0.09) + 520 * Math.min(1.4, t / 0.9), 500, 3800) * 2 ** slow; if (i === 0) wah.f = goal; swell = answers * Math.min(1, Math.max(0, t - 0.28) / 0.9) * (i < o.at + o.long ? 1 : 0.4); b = shape('band', 2 * f, 9); }
      wah.f += 0.01 * (goal - wah.f); wah.g += 0.005 * (swell - wah.g); wah.low(x[i], wah.f, 0.55); const r = b[0] * x[i] + p; p = b[1] * x[i] - b[3] * r + q; q = b[2] * x[i] - b[4] * r; y[i] = 0.75 * x[i] + colour * wah.band * 0.9 + wah.g * 2.2 * r; } return amplifier(y, { ...amp, side: k }); };
  const one = take(0), two = double ? take(1) : null, out = stereo(n), late = secs(0.011); for (let i = 0; i < n; i++) { const d = two ? double * (i >= late ? two[i - late] : 0) : 0; out.l[i] = 0.94 * one[i] + 1.1 * d; out.r[i] = one[i] - 0.25 * d; } return out;
}
/* ---- the machine's bass that talks: saws and a bent sine through two moving mouths. How it moves lies in the note's mark:
   none  opens and shuts    ~ waves, `waves` to a beat    / opens slowly    ^ shuts slowly    m stays shut, short ---- */
export function talk(notes, n, { beat = 17000, waves = 3, apart = 9, push = 2.4, low = 95, high = 5200, wide = 0.5, vowel = 1, seed = 1, away = 0.018 } = {}) {
  const out = stereo(n), c = random(hash(seed, 'talk')), look = (t, p) => { const x = (p - Math.floor(p)) * 4096, i = x | 0; return t[i & 4095] + (x - i) * (t[(i + 1) & 4095] - t[i & 4095]); }; let was = null;
  notes.forEach((o, k) => { const f = hz(o.midi), t0 = wave('saw', o.midi), end = Math.min(n - o.at, Math.round(o.long + away * 7 * RATE)), turns = [0, 1, 2, 3].map(() => 0.5 + 0.5 * c()), start = 0.12 * c(), rate = waves * (1 + 0), from = was && (o.how === 'slide') ? was / f : 1, deep = 0.75 + 0.25 * c(); was = f; const M = [0, 1].map(() => [new Moving(), new Moving(), new Moving()]); let m = 0, aim = 0;
    for (let i = 0; i < end; i++) { const t = i / RATE, u = i / o.long, glide = from === 1 ? 1 : from ** Math.exp(-t / 0.035), step = f * glide / RATE; if (i % 16 === 0) aim = o.vib ? 0.5 - 0.5 * Math.cos(TAU * (rate * i / beat + start)) : o.how === 'slide' ? Math.min(1, u) ** 1.4 : o.bend ? 1 - Math.min(1, u) ** 0.7 : o.how === 'mute' ? 0.12 + 0.35 * Math.exp(-t / 0.03) : Math.sin(Math.PI * clamp(0.08 + 0.95 * Math.min(1, t / 0.3), 0, 1)) ** 0.8; aim = Math.max(aim, 0.62 * Math.exp(-t / 0.022)); if (i === 0) m = aim; m += 0.03 * (aim - m); const move = clamp(m * deep * (0.6 + 0.5 * o.v), 0, 1.1);
      const fm = Math.sin(TAU * turns[3] + 2.6 * move * Math.sin(TAU * 2 * turns[3])); turns[3] += step; const amp = Math.min(1, t / 0.003) * (i > o.long ? Math.exp(-(i - o.long) / (away * RATE)) : 1) * (0.4 + 0.6 * o.v);
      for (const s of [0, 1]) { const d = (s ? 1 : -1) * wide * 0.5; const a = look(t0, turns[0]), b = look(t0, turns[s ? 1 : 2]), x = 0.5 * a + 0.5 * b + 0.55 * fm, [A, B, C] = M[s], f1 = (210 + 620 * move) * (1 + 0.05 * d) * vowel, f2 = (620 + 2100 * move ** 1.3) * (1 - 0.1 * d) * vowel; A.low(x, f1, 0.55); B.low(x, f2, 0.62); C.low(x, 170, 0.1); const y = 0.95 * A.band + 0.8 * B.band + 0.7 * C.b; (s ? out.r : out.l)[o.at + i] += amp * y; }
      turns[0] += step; turns[1] += step * 2 ** (apart / 1200); turns[2] += step * 2 ** (-apart / 1200); } });
  for (const k of ['l', 'r']) out[k] = bend(out[k], (v) => { const a = Math.tanh(push * v); return Math.tanh(1.6 * a + 0.25 * a * a); }, 4); return eq(out, [['high', low, 0.7], ['high', low, 0.7], ['low', high, 0.7]]);
}
