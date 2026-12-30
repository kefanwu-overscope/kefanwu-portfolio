// The mixer: from dry parts to a finished pair of layers. Each part is first brought to a loudness of its own (loud, in LUFS where it plays), so a balance is a list of numbers.
import { RATE, TAU, amp, dB, filter, eq, bend, tape, reverb, echo, chorus, pressed, ride, compress, limit, sides, add, stereo, both, Moving, clamp } from './dsp.mjs';
import { loudness, spectrum, mono } from './measure.mjs';

// What swings over a whole part, in whole turns per round so that the loop closes.
const INSERT = {
  chorus: (s, o, song) => chorus(s, { turns: Math.round((o.hz ?? 0.6) * song.round / RATE), length: song.round, ...o }),
  // left and right in turn, as the old electric pianos did
  sway: (s, o, song) => { const w = TAU * Math.round(o.hz * song.round / RATE) / song.round, d = o.deep; for (let i = 0; i < s.l.length; i++) { const k = Math.sin(w * i); s.l[i] *= 1 - d * (0.5 + 0.5 * k); s.r[i] *= 1 - d * (0.5 - 0.5 * k); } return s; },
  tremble: (s, o, song) => { const w = TAU * Math.round(o.hz * song.round / RATE) / song.round, d = o.deep; for (let i = 0; i < s.l.length; i++) { const k = 1 - d * (0.5 + 0.5 * Math.sin(w * i)); s.l[i] *= k; s.r[i] *= k; } return s; },
  // the turning loudspeaker: horn above, drum below, each nearer and farther, louder and softer, a little higher and lower
  leslie: (s, o, song) => { const n = s.l.length, low = Float32Array.from(s.l), high = Float32Array.from(s.l), out = stereo(n), turn = (h) => TAU * Math.round(h * song.round / RATE) / song.round, wh = turn(o.hz ?? 6.4), wl = turn((o.hz ?? 6.4) * 0.86); filter(low, 'low', 780, 0.6); filter(high, 'high', 780, 0.6); const at = (x, p) => { if (p < 1 || p > n - 2) return 0; const i = p | 0, f = p - i; return x[i] + f * (x[i + 1] - x[i]); };
    for (let i = 0; i < n; i++) { const a = Math.sin(wh * i), b = Math.cos(wh * i), c = Math.sin(wl * i); out.l[i] = at(high, i - 30 - 15 * a) * (0.78 + 0.22 * b) + at(low, i - 30 - 8 * c) * (0.88 + 0.12 * c); out.r[i] = at(high, i - 30 + 15 * a) * (0.78 - 0.22 * b) + at(low, i - 30 + 8 * c) * (0.88 - 0.12 * c); } return out; },
  // a filter that opens over a section: { section: [from Hz, to Hz] }
  open: (s, o, song) => { const cut = curve(song, Object.fromEntries(Object.entries(o.at).map(([k, v]) => [k, v.map((x) => Math.log(x))])), Math.log(o.rest ?? 19000)); for (const x of [s.l, s.r]) { const a = new Moving(), b = new Moving(); for (let i = 0; i < x.length; i++) { const f = Math.exp(cut[i]); x[i] = b.low(a.low(x[i], f, o.res ?? 0.1), f, 0); } } return s; },
  bent: (s, o) => both(s, (x) => bend(x, (v) => Math.tanh(o.push * v + (o.lean || 0)) / o.push - Math.tanh(o.lean || 0) / o.push, 4)),
  echo: (s, o, song) => { const e = echo(s, { left: Math.round(o.left * song.beat), right: Math.round(o.right * song.beat), again: o.again, low: o.low, high: o.high }); return add(add(stereo(s.l.length), s), e, amp(o.gain ?? -9)); },
};
// a line through the song's sections: { section: value | [from, to] }, small steps rounded over a tenth of a second
export function curve(song, at, rest = 0) { const n = song.length, long = (song.bar || 4) * song.beat, out = new Float32Array(n); for (let i = 0; i < n; i++) out[i] = rest; const put = (from, to, v) => { const [a, b] = Array.isArray(v) ? v : [v, v]; for (let i = Math.max(0, from); i < Math.min(n, to); i++) out[i] = a + (b - a) * (i - from) / (to - from); }; for (const turn of [0, song.round]) for (const s of song.sections) if (at[s.name] !== undefined) put(turn + s.bar * long, turn + (s.bar + s.bars) * long, at[s.name]); const w = Math.round(0.03 * RATE), y = Float32Array.from(out); let sum = 0; for (let i = -w; i < n; i++) { if (i + w < n) sum += out[Math.min(n - 1, i + w)]; if (i >= 0) { const wide = Math.min(n - 1, i + w) - Math.max(0, i - w) + 1; y[i] = sum / wide; if (i - w >= 0) sum -= out[i - w]; } } return y; }

// One part: { eq, press, bent, insert: [[name, options], ...], loud, rides: { section: dB }, pan, width, mono, duck, send: { plate, room, bar, hall, echo } }
export function strip(dry, m, song, keyed) {
  let s = { l: Float32Array.from(dry.l), r: Float32Array.from(dry.r) }; eq(s, m.eq); if (m.press) compress(s, m.press); for (const [name, o] of m.insert || []) s = INSERT[name](s, o, song);
  if (m.width !== undefined || m.mono) sides(s, { low: m.mono || 100, width: m.width ?? 1 }); let g = amp(m.gain || 0); if (m.loud !== undefined) g = amp(m.loud - loudness(s).integrated); s.gain = dB(g);
  const line = m.rides ? curve(song, m.rides) : null, pan = m.pan || 0, a = pan > 0 ? 1 - pan : 1, b = pan < 0 ? 1 + pan : 1; for (let i = 0; i < s.l.length; i++) { const k = g * (line ? amp(line[i]) : 1); s.l[i] *= k * a; s.r[i] *= k * b; }
  if (m.duck && keyed) for (let i = 0; i < s.l.length; i++) { const k = 1 - (1 - amp(-m.duck)) * keyed[i]; s.l[i] *= k; s.r[i] *= k; } return s;
}
// how far down the kick pushes what lies in its place: 0 to 1, open again after `back` seconds
export function pushed(kicks, n, back = 0.11) { const k = new Float32Array(n); for (const { at, v } of kicks) for (let i = Math.max(0, at - 96); i < Math.min(n, at + back * 6 * RATE); i++) { const t = (i - at) / RATE, e = v * (t < 0 ? 1 + t / 0.002 : t < 0.03 ? 1 : Math.exp(-(t - 0.03) / back)); if (e > k[i]) k[i] = e; } return k; }

// strips: [{ layer, bus: 'drums' | 'bass' | 'music', sound, send }]. Which layers go in, and one finished mix comes out (before the master).
export function mixdown(strips, song, layers, how) {
  const n = song.length, buses = { drums: stereo(n), bass: stereo(n), music: stereo(n) }, sends = {};
  for (const p of strips) { if (!layers.includes(p.layer)) continue; const t = layers.includes('drive') && p.trim ? amp(p.trim) : 1; add(buses[p.bus], p.sound, t); for (const [room, g] of Object.entries(p.send || {})) add(sends[room] ||= stereo(n), p.sound, amp(g) * t); }
  const d = how.drums || {}; if (d.crush) { const hard = compress({ l: Float32Array.from(buses.drums.l), r: Float32Array.from(buses.drums.r) }, { threshold: -30, ratio: 6, attack: 0.004, release: 0.09, knee: 6, make: 9 }); add(buses.drums, tape(hard, 1.6), amp(d.crush)); } if (d.press) compress(buses.drums, d.press); if (d.tape) buses.drums = tape(buses.drums, d.tape); eq(buses.drums, d.eq);
  const all = stereo(n); add(all, buses.drums); add(all, buses.bass); if (how.music?.press) compress(buses.music, how.music.press); eq(buses.music, how.music?.eq); add(all, buses.music);
  for (const [name, s] of Object.entries(sends)) { let wet; if (name === 'echo') { const e = how.echo; wet = echo(s, { left: Math.round(e.left * song.beat), right: Math.round(e.right * song.beat), again: e.again ?? 0.34, low: e.low, high: e.high }); if (e.room) { const r = reverb(wet, e.room); add(wet, r, 0.35); } } else wet = reverb(s, name); eq(wet, how.wet?.[name]); add(all, wet); }
  if (how.rides) { const line = curve(song, how.rides); for (const x of [all.l, all.r]) for (let i = 0; i < n; i++) x[i] *= amp(line[i]); }
  return all;
}
// The master: shape, glue, tape, low end to the middle, then up to the loudness wanted (found by trying) under the limiter.
export function master(s, how, { loud, gain = null }) {
  let x = { l: Float32Array.from(s.l), r: Float32Array.from(s.r) }; const start = amp(-18 - loudness(x).integrated); if (gain === null) for (const y of [x.l, x.r]) for (let i = 0; i < y.length; i++) y[i] *= start; else for (const y of [x.l, x.r]) for (let i = 0; i < y.length; i++) y[i] *= amp(gain.first);
  eq(x, how.eq); compress(x, { threshold: -17, ratio: 1.8, knee: 8, attack: 0.025, release: 0.22, low: 90, ...how.glue }); if (how.tape !== 0) x = tape(x, how.tape ?? 0.9, 0.04); sides(x, { low: how.low ?? 120, width: how.width ?? 1 });
  const clip = how.clip ?? 0; // what stands far above the rest (a stroke's first thousandths) is rounded, between the samples too: linear to 6 dB under the ceiling
  const round = (z, over) => { const t = amp(over), k = t * 0.55, w = t - k; return bend(z, (v) => { const a = v < 0 ? -v : v; if (a <= k) return v; const o = k + w * Math.tanh((a - k) / w); return v < 0 ? -o : o; }, 4); };
  let g = gain?.second ?? loud - loudness(x).integrated, out = null; for (let k = 0; k < (gain ? 1 : 4); k++) { const y = both(x, (z) => { const o = new Float32Array(z.length), a = amp(g); for (let i = 0; i < o.length; i++) o[i] = z[i] * a; return clip ? round(o, (how.ceiling ?? -1.8) + clip) : o; }); out = limit(y, { ceiling: how.ceiling ?? -1.8, release: 0.08 }); if (gain) break; const off = loud - loudness(out).integrated; if (Math.abs(off) < 0.05) break; g += off; }
  return { l: out.l, r: out.r, held: out.most, limiter: out.gain, gain: gain ?? { first: dB(start), second: g } };
}
export const under = (a, b, from, to) => { const p = (s) => { const x = mono(s); return spectrum(x).filter(([f]) => f >= from && f <= to).reduce((e, [f, v]) => e + 10 ** (v / 10) * f, 0); }; return 10 * Math.log10(p(a) / p(b)); };
void clamp; void ride; void pressed;
