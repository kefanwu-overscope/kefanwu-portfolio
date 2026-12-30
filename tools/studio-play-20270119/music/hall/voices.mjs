// What the hall has and no other piece: a lead of breath and a few partials, and a small dry kit whose every stroke is made anew. Worked out, nothing recorded.
import { RATE, TAU, hz, random, hash, shape, eq, bend, clamp, stereo } from '../dsp.mjs';
import { drum, skin, burst, pair, norm, close } from '../drums.mjs';

const secs = (s) => Math.round(s * RATE), smooth = (u) => { const v = clamp(u, 0, 1); return v * v * (3 - 2 * v); };

/* ---- the lead: one voice between a wooden flute and a soft horn. One breath carries a phrase: tones that touch glide into each other, the first is reached for from below.
   A long tone swells, its colour opens with it, and only then it begins to shake. Two of them, a little apart, and a stream of air that follows the tone ---- */
const BODY = [1, 0.4, 0.3, 0.13, 0.085, 0.045, 0.026, 0.014]; // partials of a loud tone; softer, the upper ones go first
const formant = (f) => 1 + 0.35 * Math.exp(-((Math.log2(f / 880)) ** 2) / 0.35) - 0.35 * smooth((f - 2100) / 2000);
export function flue(notes, n, { seed = 1, bright = 1, breath = 1, shake = 1, wide = 0.3, apart = 6 } = {}) {
  const out = stereo(n), phrases = []; for (const o of notes) { const last = phrases.at(-1)?.at(-1); if (last && o.at - (last.at + last.long) < 0.05 * RATE) phrases.at(-1).push(o); else phrases.push([o]); }
  phrases.forEach((list, number) => {
    const c = random(hash(seed, number, 'flue')), from = Math.max(0, list[0].at - 400), stop = list.at(-1).at + list.at(-1).long, end = Math.min(n, stop + secs(0.5)), drift = [0, 1].map(() => ({ rate: 0.23 + 0.12 * Math.abs(c()), p: Math.PI * c() })), turn = [0.5 + 0.5 * c(), 0.5 + 0.5 * c()], sway = 4.8 + 0.35 * c();
    const L = [0.5 * (1 + wide), 0.5 * (1 - wide)], R = [L[1], L[0]], reach = -0.55 - 0.25 * Math.abs(c()); let k = 0, at = list[0].at, pitch = list[0].midi + reach, target = list[0].midi, tau = 0.03, amp = 0, colour = 0.3, shaking = 0, wave = Math.abs(c()), hiss = [0, 0, 0, 0], b = shape('band', 2 * hz(target), 2.2), own = 1 + 0.2 * c(), before = 0;
    for (let i = from; i < end; i++) {
      while (k + 1 < list.length && i >= list[k + 1].at) { k++; at = list[k].at; before = target; target = list[k].midi; tau = 0.013 + 0.0016 * Math.min(7, Math.abs(target - before)); b = shape('band', 2 * hz(target), 2.2); own = 1 + 0.25 * c(); }
      const o = list[k], t = (i - at) / RATE, long = o.long / RATE, u = clamp(t / long, 0, 1), first = k === 0, v = o.v; if (i % 8 === 0) {
        const lies = long > 0.55 ? 0.86 + 0.2 * Math.sin(Math.PI * Math.min(1, 0.12 + 0.8 * u)) : 0.97, dip = first || t < 0 ? 0 : (target === before ? 0.6 : 0.26) * Math.exp(-(((t - 0.012) / 0.02) ** 2)), goal = i >= stop ? 0 : t < 0 ? 0 : (0.3 + 0.7 * v) * lies * (1 - dip) * 2 ** (-(target - 78) / 40);
        const quick = i >= stop ? 0.075 : first && t < 0.12 ? 0.03 : 0.012; amp += (1 - Math.exp(-8 / (quick * RATE))) * (goal - amp); const open = 0.25 + 0.62 * v * bright * (lies + 0.1 * shaking * Math.sin(TAU * wave)); colour += (1 - Math.exp(-8 / (0.03 * RATE))) * (open - colour); shaking += (1 - Math.exp(-8 / (0.18 * RATE))) * ((long > 0.5 && t > 0.26 * own ? shake * Math.min(1, long / 1.1) : 0) - shaking); }
      wave += sway * (0.96 + 0.06 * own) / RATE; pitch += (1 - Math.exp(-1 / (tau * RATE))) * (target - pitch); const sh = 0.17 * shaking * Math.sin(TAU * wave); let l = 0, r = 0;
      for (const s of [0, 1]) { const f = hz(pitch + sh * (s ? 0.9 : 1) + (s ? 1 : -1) * apart / 200 + 0.035 * Math.sin(TAU * drift[s].rate * i / RATE + drift[s].p)); turn[s] += f / RATE; if (turn[s] > 1) turn[s] -= 1; const w = TAU * turn[s], dark = (1 - colour) * 1.5; let y = 0; for (let h = 1; h <= 8; h++) { if (f * h > 9000) break; y += BODY[h - 1] * Math.exp(-(h - 1) * dark) * formant(f * h) * Math.sin(h * w + 0.7 * (h - 1) * (s + 0.3)); } l += y * L[s]; r += y * R[s]; }
      const air = c(), q = b[0] * air + hiss[0]; hiss[0] = b[1] * air - b[3] * q + hiss[1]; hiss[1] = b[2] * air - b[4] * q; const puff = first ? 0.5 * Math.exp(-(((t - 0.02) / 0.028) ** 2)) : 0.12 * Math.exp(-(((t - 0.01) / 0.02) ** 2)), wind = breath * q * (0.16 + puff) * amp;
      out.l[i] += 0.42 * (amp * l + wind); out.r[i] += 0.42 * (amp * r + wind);
    }
  });
  return eq(out, [['low', 10000, 0.6]]);
}

/* ---- the kit: felt on skin, a short snare with little wire, a stick on the rim, a cymbal hardly opened, a shaker, two hand drums. hit(name, strength, which stroke) ---- */
const noise = (n, c, list) => { const x = new Float32Array(n); for (let i = 0; i < n; i++) x[i] = c(); return eq(x, list); };
const FEW = [[1, 1, 1], [1.594, 0.5, 0.6], [2.136, 0.3, 0.4], [2.653, 0.18, 0.3]];
const KIT = {
  kick(v, c) { const x = new Float32Array(secs(0.42)), tuned = 1 + 0.007 * c(); skin(x, { f: 54.2 * tuned, sharp: 0.75 + 0.25 * v, falls: 0.021, rings: 0.082 * (1 + 0.1 * c()), gain: 1, over: 0.3 + 0.06 * c(), chance: c, partials: FEW }); burst(x, c, { gain: 0.9 * v * v, tau: 0.005, rise: 0.0009, list: [['band', 1250 + 250 * c(), 0.7], ['low', 3200]] }); burst(x, c, { gain: 0.6, tau: 0.02, rise: 0.0018, list: [['low', 460]] });
    const y = bend(x, (s) => Math.tanh(1.5 * s + 0.1) - 0.0997, 4); return pair(eq(y, [['high', 40, 0.85], ['peak', 88, 0.9, 2.5], ['peak', 290, 0.8, -4]])); },
  snare(v, c) { const n = secs(0.42), x = new Float32Array(n), side = 0.5 + 0.5 * c(), tuned = 1 + 0.006 * c(); skin(x, { f: 192 * tuned, sharp: 0.16 * v, falls: 0.013, rings: 0.05 * (1 + 0.15 * c()), gain: 0.85, over: 0.4 + 0.3 * side, chance: c, partials: FEW }); skin(x, { f: 341 * tuned, sharp: 0.05, falls: 0.01, rings: 0.03, gain: 0.3, over: 0.3, chance: c, partials: FEW.slice(0, 2) });
    const wire = noise(n, c, [['high', 900, 0.6], ['peak', 1700, 0.8, 3], ['peak', 3300, 0.8, -2], ['low', 6800 - 1800 * (1 - v), 0.6]]), wood = noise(n, c, [['band', 560, 0.6]]), long = 0.055 * (1 + 0.2 * c()); for (let i = 0; i < n; i++) { const t = i / RATE; x[i] += v ** 0.8 * (wire[i] * Math.min(1, t / 0.0014) * (1.05 * Math.exp(-t / 0.021) + 0.42 * Math.exp(-t / long)) + 3 * wood[i] * Math.exp(-t / 0.02)); }
    const y = bend(x, (s) => Math.tanh(1.35 * s + 0.05) - 0.05, 4); return pair(eq(y, [['high', 110, 0.8], ['peak', 3000, 0.9, -2.5]])); },
  ghost(v, c) { return eq(KIT.snare(0.2 + 0.4 * v, c), [['low', 3400, 0.6]]); },
  tick(v, c) { const x = new Float32Array(secs(0.14)), place = 1 + 0.012 * c(); for (const [f, g, t] of [[402, 0.65, 0.017], [806, 0.9, 0.013], [1377, 0.55 + 0.15 * c(), 0.009], [2150, 0.16, 0.005]]) { const w = TAU * f * place * (1 + 0.004 * c()) / RATE, g1 = g * (1 + 0.2 * c()); for (let i = 0; i < x.length; i++) x[i] += g1 * Math.sin(w * i) * Math.exp(-i / RATE / t) * Math.min(1, i / 24); } burst(x, c, { gain: 0.4 * v, tau: 0.004, rise: 0.0006, list: [['band', 1300, 0.7]] }); skin(x, { f: 188, sharp: 0.05, rings: 0.03, gain: 0.4, over: 0.3, chance: c, partials: FEW }); return pair(eq(x, [['low', 4200, 0.6]])); },
  hat(v, c, take) { const s0 = drum('hat', clamp(0.35 + 0.5 * v, 0.1, 1), take % 5), n = secs(0.2), s = stereo(n), t0 = (0.014 + 0.026 * v) * (1 + 0.3 * c()), metal = 0.5 + 0.2 * c(), f = 7200 + 900 * c(), mid = noise(n, c, [['high', f, 0.8], ['low', 12500, 0.7]]); for (const [x, y] of [[s.l, s0.l], [s.r, s0.r]]) { const own = noise(n, c, [['high', f, 0.8], ['low', 12500, 0.7]]); for (let i = 0; i < n; i++) { const t = i / RATE; x[i] = metal * (y[i] || 0) + (0.8 * mid[i] + 0.3 * own[i]) * Math.min(1, t / 0.0008) * Math.exp(-t / t0); } } return eq(s, [['high', 5600, 0.8], ['shelf-high', 9000, 0.7, -1 + 2 * c()]]); },
  shaker(v, c) { const n = secs(0.15), s = stereo(n), rise = 0.03 + 0.012 * (1 - v) + 0.005 * c(), away = 0.02 * (1 + 0.25 * c()), list = [['high', 5200, 0.8], ['peak', 7400 + 700 * c(), 1.1, 5], ['low', 11500, 0.7]], mid = noise(n, c, list); for (const x of [s.l, s.r]) { const own = noise(n, c, list); for (let i = 0; i < n; i++) { const t = i / RATE; x[i] = (0.85 * mid[i] + 0.35 * own[i]) * (t < rise ? (t / rise) ** 2.2 : Math.exp(-(t - rise) / away)); } } return s; },
  ...Object.fromEntries([['conga', 220, 0.13], ['tumba', 147, 0.18]].map(([name, f, ring]) => [name, (v, c) => { const x = new Float32Array(secs(ring * 4.5)), side = 0.5 + 0.5 * c(); skin(x, { f: f * (1 + 0.008 * c()), sharp: 0.06, falls: 0.02, rings: ring * (1 + 0.15 * c()), gain: 1, over: 0.3 + 0.5 * v * side, chance: c }); burst(x, c, { gain: 0.45 * v, tau: 0.005, rise: 0.0005, list: [['band', 1100 + 300 * side, 0.8]] }); return pair(eq(x, [['high', 110], ['peak', 420, 1, -3], ['low', 4500, 0.6]])); }])),
};
export const hit = (name, v, take) => close(norm(KIT[name](clamp(v, 0.1, 1), random(hash('hall kit', name, take)), take), 1));
// how they stand in the picture: loudness where they play, place, room; lean: ms behind the beat (a shaker's swell begins before it)
export const STAND = {
  kick: { loud: -24.6, send: { room: -22 }, loose: 1.8, lean: 1 }, snare: { loud: -26, pan: 0.03, send: { room: -11, plate: -20 }, loose: 2.6, lean: 7 }, ghost: { loud: -34, pan: 0.03, send: { room: -12 }, loose: 4, lean: 6 }, tick: { loud: -28.8, pan: 0.14, send: { room: -11, plate: -17 }, loose: 2.8, lean: 6 },
  hat: { loud: -35.5, pan: -0.28, send: { room: -17 }, loose: 2.8, lean: 2 }, shaker: { loud: -36.5, pan: 0.34, send: { room: -16 }, loose: 3.5, lean: -26 }, conga: { loud: -31, pan: -0.36, send: { room: -11 }, loose: 4.5, lean: 4 }, tumba: { loud: -31.5, pan: 0.3, send: { room: -11 }, loose: 4.5, lean: 4 },
};
