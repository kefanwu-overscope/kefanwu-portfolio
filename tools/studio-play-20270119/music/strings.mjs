// Played strings: the electric guitar and the bass. The strings, the pick, the pickups and the coil are the Telecaster game's own model (guitar-dsp.js, read only);
// what comes after the coil is ours here: the game's clean amplifier, its room and its limiter are left out, so that our gain stage gets the bare pickup.
import { GuitarVoice, WIRING } from '../../../play/20270204/guitar-dsp.js';
import { GUITARS } from '../../../play/20270204/guitar-map.js';
import { RATE, TAU, random, hash, shape, filter, eq, up, down, convolve, curveSound, pressed, ride, clamp, stereo, bend } from './dsp.mjs';

const OPEN = [40, 45, 50, 55, 59, 64];
const SWEET = [-5, -4, -3, -4, -2, 0]; // cents: a stiff string's partials run sharp, so the ear hears a thick string high; tuned down by half of that, as a guitar is by hand
export class BareGuitar extends GuitarVoice { // strings and coil, nothing else. octave 1: a bass (the same strings worked out at twice the rate and read at the usual one)
  constructor({ octave = 0, seed = 7, pickup = 0, tone = 1, pickups = GUITARS.telecaster.pickups } = {}) { super(RATE * 2 ** octave, { pickups, seed }); this.octave = octave; this.handle({ t: 'control', pickup, tone, volume: 1, level: 1 }); this.knobs(1); }
  wire() { const rate = this.rate; this.rate = RATE; super.wire(); this.rate = rate; } // (the coil and the cable hear the rate that is really played)
  segment(left, right, from, n) {
    const { sum, wood, coil } = this; sum.fill(0, 0, n); wood.fill(0, 0, n); let ringing = false;
    for (const s of this.strings) { for (const l of s.loops) if (l.awake) { ringing = true; this.ring(s, l, n); } const l = s.loops[s.on]; if (l.awake && l.mix >= 1) this.follow(s); if (s.scrape > 1e-4) { const k = 1 - 45 / this.rate; for (let i = 0; i < n; i++) { sum[i] += 0.025 * s.scrape * this.random(); s.scrape *= k; } } }
    const m = coil.m; for (let i = 0; i < n; i++) { const u = sum[i], uu = u + coil.last, a = coil.i, b = coil.v, c = coil.t; coil.last = u; coil.i = m[0] * a + m[1] * b + m[2] * c + m[3] * uu; coil.v = m[4] * a + m[5] * b + m[6] * c + m[7] * uu; coil.t = m[8] * a + m[9] * b + m[10] * c + m[11] * uu; left[from + i] = coil.v; }
    if (!ringing) this.quiet = true;
  }
}
// Where a hand would take these tones: one string each, frets close together, near `near`.
const HELD = new Map();
export function grip(midis, near = 3, strings = 6) {
  const list = [...midis].sort((a, b) => a - b), key = `${list}|${near}|${strings}`; if (HELD.has(key)) return HELD.get(key); let best = null, least = Infinity;
  const go = (k, from, got) => { if (k === list.length) { const held = got.map(([, f]) => f).filter((f) => f > 0), span = held.length ? Math.max(...held) - Math.min(...held) : 0, mean = held.length ? held.reduce((a, b) => a + b) / held.length : near, gaps = got.length > 1 ? got.at(-1)[0] - got[0][0] - (got.length - 1) : 0, cost = (span > 4 ? 30 * (span - 4) : span) + 0.7 * Math.abs(mean - near) + 2.2 * gaps + (list.length === 1 && got[0][1] === 0 ? 1 : 0); if (cost < least) { least = cost; best = got; } return; }
    for (let s = from; s < strings; s++) { const f = list[k] - OPEN[s]; if (f >= 0 && f <= 22) go(k + 1, s + 1, [...got, [s, f]]); } };
  go(0, 0, []); if (!best) throw new Error(`no hand can hold ${list}`); HELD.set(key, best); return best;
}
// notes: { at, long (samples), midi (one or a list), v, how: '' | 'mute' | 'slide' | 'hammer' | 'up' | 'dead', vib, bend, near }
// take: which time it is played (a second take is another hand: other moments, other strengths, the pick at another place)
export function strung(notes, n, { octave = 0, take = 0, pickup = 0, tone = 1, pick = 0.12, loose = 0.004, near = 3, spread = 0.0055, palm = 0.3, detune = 0, seed = 1, strings = 6, vib = 0.32, hold = 0.06, soft = 0, ring = 0 } = {}) { // ring: every tone rings on for so many samples, whatever is struck on the other strings (broken chords)
  const voice = new BareGuitar({ octave, pickup, tone, seed: hash(seed, take) }), x = new Float32Array(n), put = (at, e) => events.push([Math.max(0, at) / RATE, e]), events = [], c = random(hash(seed, take, 'hand')), busy = new Array(6).fill(null); let last = null;
  notes.forEach((one, i) => {
    const tones = (Array.isArray(one.midi) ? one.midi : [one.midi]).map((m) => m + 12 * octave), late = loose * RATE * clamp(c.gauss(), -2, 2), at = one.at + late, next = notes[i + 1], v = clamp(one.v * (1 + 0.07 * c.gauss()) - soft, 0.05, 1), place = grip(tones, one.near ?? near, strings), order = one.how === 'up' ? [...place].reverse() : place, gap = tones.length > 1 ? spread * RATE * (1.25 - 0.5 * v) * (1 + 0.15 * c()) : 0;
    const single = place.length === 1, [s0, f0] = place[0], tied = single && last && (one.how === 'hammer' || one.how === 'slide') && busy[last.s] !== null; const start = at - gap * (order.length - 1) * 0.5;
    if (tied) { const s = last.s, f = tones[0] - OPEN[s]; if (f >= 0 && f <= 24) { if (one.how === 'slide') { const far = f - last.f, steps = Math.abs(far); for (let k = 1; k <= steps; k++) put(at - RATE * 0.05 * (1 - k / steps), { t: 'fret', s, f: last.f + Math.sign(far) * k, how: 'slide', v }); } else put(at, { t: 'fret', s, f, how: f > last.f ? 'hammer' : 'pull', v }); last = { s, f }; tail(one, s, at); return; } }
    order.forEach(([s, f], k) => { const t = start + gap * k; put(t, { t: 'pluck', s, f, whose: one, v: v * (1 - 0.06 * k), p: clamp(pick * (1 + 0.12 * c()), 0.04, 0.4), mute: one.how === 'dead' }); put(t + 1, { t: 'bend', s, c: (detune + SWEET[s] + (one.sharp || 0)) / 100 }); if (one.how === 'mute') put(t + 40, { t: 'damp', s, q: palm * (0.85 + 0.3 * v) }); busy[s] = one; });
    if (!ring) for (let s = 0; s < 6; s++) if (busy[s] && busy[s] !== one) { put(start, { t: 'damp', s, q: hold }); busy[s] = null; }
    last = single ? { s: s0, f: f0 } : null; for (const [s] of place) tail(one, s, at);
    function tail(o, s, from) {
      const deep = o.vib ?? 0; if (deep || o.bend) { const rate = 5.3 + 0.4 * c(), b = o.bend || 0, rise = 0.085 * RATE; for (let t = 0; t < o.long - RATE * 0.01; t += RATE * 0.008) { const u = t / rise, up = b ? (o.how === 'fall' ? 0 : b * (u < 1 ? 0.5 - 0.5 * Math.cos(Math.PI * u) : 1)) : 0, since = t / RATE - 0.22, shake = deep && since > 0 ? vib * deep * Math.min(1, since / 0.3) * (0.5 - 0.5 * Math.cos(TAU * rate * since)) : 0; if (up + shake > 0.002) put(from + t, { t: 'bend', s, c: up + shake + (detune + SWEET[s]) / 100 }); } }
      const end = from + (ring || o.long); const over = !ring && next && next.at <= o.at + o.long + RATE * 0.012; if (!over || (next && next.how !== 'hammer' && next.how !== 'slide')) put(end - RATE * 0.004, { t: 'damp', s, q: ring ? 0.25 : hold, end: o });
    }
  });
  // (a hand is taken off a string only if that string still belongs to the note)
  const owner = []; events.map((e, k) => [...e, k]).sort((a, b) => a[0] - b[0] || a[2] - b[2]).forEach(([d, e]) => { if (e.whose) owner[e.s] = e.whose; if (e.end && owner[e.s] !== e.end && owner[e.s]?.how !== 'hammer') return; voice.queue.push({ at: Math.round(d * RATE), e }); });
  for (let i = 0; i < n; i += 4096) voice.process(x.subarray(i, Math.min(n, i + 4096))); return x;
}

/* ---- the amplifier and its loudspeaker, ours ---- */
// A twelve inch loudspeaker in a closed box with a microphone before it, drawn by us: a bump where box and cone swing, a shallow valley, the cone's own rise, a steep end.
const uneven = (seed, deep) => { const c = random(seed), w = [...Array(9)].map((_, k) => [2.2 * (k + 1) ** 1.1, c() * Math.PI, 1 / Math.sqrt(k + 1)]); return (f) => (f < 200 ? 0 : deep * Math.min(1, f / 1200) * w.reduce((s, [r, p, g]) => s + g * Math.sin(r * Math.log2(f / 200) * 2 + p), 0) / 1.8); };
const CABS = {
  stack: (side) => curveSound([[40, -26], [70, -11], [95, -1], [125, 2.5], [180, 1], [300, -1.5], [520, -3.5], [800, -2], [1300, 0.5], [1900, 2.5], [2700, 4.5], [3500, 3.5], [4300, 1.5], [5000, -2.5], [6000, -8], [7500, -16], [10000, -28], [16000, -52]], 2048, uneven(side ? 71 : 67, 1.7)),
  open: (side) => curveSound([[40, -24], [80, -7], [120, 0], [220, 1], [450, -1.5], [900, -1], [1700, 1.5], [2800, 4], [4000, 2.5], [5200, -1.5], [6500, -7], [9000, -17], [13000, -30], [18000, -48]], 2048, uneven(side ? 83 : 79, 1.3)),
  bass: () => curveSound([[30, -9], [45, -1], [70, 1.5], [130, 0.5], [300, -1.5], [700, -1], [1500, 1], [2600, 1.5], [3600, -3], [5000, -13], [8000, -28], [14000, -50]], 2048, uneven(91, 1)),
};
const cabs = new Map(); const cab = (name, side) => { const key = name + side; if (!cabs.has(key)) cabs.set(key, CABS[name](side)); return cabs.get(key); };
// gain 1 (just warm) to about 60 (a wall). Everything that bends is worked out at eight times the rate.
export function amplifier(x, { gain = 14, tight = 120, bite = 5, second = 4.5, body = -3, cabinet = 'stack', side = 0, top = 7500, level = 1 } = {}) {
  const M = 8, R = RATE * M, y = up(x, M), f = (kind, hz, q, g) => { const [b0, b1, b2, a1, a2] = shape(kind, hz, q, g, R); let p = 0, r = 0; return (v) => { const o = b0 * v + p; p = b1 * v - a1 * o + r; r = b2 * v - a2 * o; return o; }; };
  const a = f('high', tight, 0.7), b = f('peak', 820, 0.55, bite), c = f('low', top, 0.6), couple = f('high', 85, 0.6), d = f('low', 6800, 0.6), e = f('peak', 480, 0.6, body), g = f('high', 40, 0.7), h = f('low', 9500, 0.7), valve = (u) => (u > 0 ? 1 - Math.exp(-u) : -(1 - Math.exp(0.72 * u)) / 0.72);
  for (let i = 0; i < y.length; i++) { let v = c(b(a(y[i]))) * gain; v = couple(valve(v)); v = d(v) * second; v = g(Math.tanh(v + 0.15) - 0.1489); v = h(e(v)); y[i] = Math.tanh(1.25 * v) / 1.25; }
  const z = convolve(down(y, M), cab(cabinet, side)); for (let i = 0; i < z.length; i++) z[i] *= level; return z;
}
// two takes, one to each side, each through its own loudspeaker
export function twoGuitars(notes, n, { play = {}, amp = {}, wide = 0.92, seed = 1 } = {}) { const one = amplifier(strung(notes, n, { ...play, seed, take: 1, detune: 0 }), { ...amp, side: 0 }), two = amplifier(strung(notes, n, { ...play, seed, take: 2, detune: 3, pick: (play.pick ?? 0.12) * 1.18 }), { ...amp, side: 1, gain: (amp.gain ?? 14) * 0.9 }), a = 0.5 * (1 + wide), b = 1 - a, out = stereo(n); for (let i = 0; i < n; i++) { out.l[i] = a * one[i] + b * two[i]; out.r[i] = b * one[i] + a * two[i]; } return out; }
export function oneGuitar(notes, n, { play = {}, amp = {}, seed = 1 } = {}) { return amplifier(strung(notes, n, { ...play, seed }), amp); }
// the bass: its low part goes past the bent stage, so that it stays round while the upper part growls
export function bassGuitar(notes, n, { play = {}, growl = 4, blend = 0.45, seed = 1, cabinet = 'bass', split = 210 } = {}) {
  const x = strung(notes, n, { octave: 1, pickup: 1, tone: 0.8, pick: 0.11, near: 3, strings: 4, loose: 0.003, hold: 0.07, ...play, seed }); eq(x, [['high', 32, 0.8]]); ride(x, pressed(x, { threshold: -20, ratio: 4, attack: 0.012, release: 0.14, knee: 8 }), 1);
  const low = Float32Array.from(x), high = Float32Array.from(x); filter(low, 'low', split, 0.5); filter(high, 'high', split, 0.5); const bent = bend(high, (v) => Math.tanh(growl * v + 0.1) - 0.0997, 4); for (let i = 0; i < n; i++) x[i] = low[i] + blend * bent[i] + (1 - blend) * high[i] * 0.5; return convolve(x, cab(cabinet, 0));
}
export { WIRING };
export { cab };
