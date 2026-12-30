// Measures what solo-render.cjs wrote: levels of solo and band, what the frame's limiter does, the spectrum, when the first stroke comes, and every
// note of the solo by pitch detection that does not know which note to expect.   node solo-measure.mjs <folder> <folder with RAW=1> [song ...]
import fs from 'node:fs';
import path from 'node:path';
import { song, KEYS } from '../../play/20270119/solo-songs.js';
import { GuitarVoice } from '../../play/20270119/guitar-dsp.js';
import { GUITARS } from '../../play/20270119/guitar-map.js';
import { soloEvents, bendAt } from '../../play/20270119/solo-band.js';

// (the frame's limiter delays by 6 ms: 288 samples below)
export function readWav(file) { const b = fs.readFileSync(file), n = (b.length - 44) / 4, l = new Float32Array(n), r = new Float32Array(n); for (let i = 0; i < n; i++) { l[i] = b.readInt16LE(44 + 4 * i) / 32767; r[i] = b.readInt16LE(46 + 4 * i) / 32767; } return { l, r, rate: b.readUInt32LE(24), n }; }
const dB = (x) => 20 * Math.log10(Math.max(x, 1e-6)), rms = (x, a, b) => { let s = 0; for (let i = a; i < b; i++) s += x[i] * x[i]; return Math.sqrt(s / Math.max(1, b - a)); };
export const mono = (w) => { const x = new Float32Array(w.n ?? w.l.length); for (let i = 0; i < x.length; i++) x[i] = 0.5 * (w.l[i] + w.r[i]); return x; };
// The pitch of x between two samples in Hz (YIN: the first deep valley of the difference with itself, shifted), looked for between `low` and `high`.
export function pitchOf(x, rate, from, to, low = 78, high = 1300) {
  const most = Math.ceil(rate / low) + 2, least = Math.floor(rate / high) - 1, wide = Math.min(to - from - most, Math.round(rate * 0.06)); if (wide < rate / low * 0.6) return null;
  const d = new Float64Array(most + 1); let sum = 0; for (let t = 1; t <= most; t++) { let s = 0; for (let i = from; i < from + wide; i++) { const e = x[i] - x[i + t]; s += e * e; } sum += s; d[t] = sum ? s * t / sum : 1; }
  let floor = Infinity; for (let t = least; t < most; t++) floor = Math.min(floor, d[t]); let t = least; const limit = Math.max(0.12, floor * 1.6 + 0.02); while (t < most && !(d[t] < limit && d[t] <= d[t + 1] && d[t] <= d[t - 1])) t++; if (t >= most) return null;
  const a = d[t - 1], b = d[t], c = d[t + 1], u = a + c - 2 * b ? 0.5 * (a - c) / (a + c - 2 * b) : 0; return { hz: rate / (t + u), sure: 1 - b };
}
// each single note of a song against the sound: how many cents it is off its place (its bend and shake counted in). A window needs about three swings.
export function readNotes(s, x, rate, zero = 0) {
  const out = []; for (const n of s.notes) {
    if (n.also || n.long < 0.055) continue; const low = 440 * 2 ** ((n.midi - 69) / 12), from = n.at + (n.glide || n.how === 'slide' ? 0.07 : n.bend ? Math.min(n.long * 0.55, 0.22) : 0.016), to = Math.min(n.at + n.long - 0.002, from + 0.12); if (to - from < 0.035) continue;
    const least = clampHz(low), got = pitchOf(x, rate, Math.round((zero + from) * rate), Math.round((zero + to) * rate), Math.max(least, 2.05 / (to - from))), mid = from - n.at + 0.03, want = n.midi + bendAt(n, mid);
    out.push({ n, off: got ? 100 * (69 + 12 * Math.log2(got.hz / 440) - want) : null });
  } return out;
}
const clampHz = () => 78;
export function dry(s, rate = 48000) { // the solo alone, straight out of the guitar's voice
  const voice = new GuitarVoice(rate, { pickups: GUITARS.telecaster.pickups }), n = Math.round((s.seconds + 0.1) * rate), l = new Float32Array(n), r = new Float32Array(n), list = soloEvents(s); voice.handle({ t: 'control', pickup: 0, volume: 1, tone: 1, level: 0.6 });
  for (const { at, e } of list) voice.handle({ ...e, d: Math.max(1 / rate, at + 0.05) }); for (let i = 0; i < n; i += 128) voice.process(l.subarray(i, i + 128), r.subarray(i, i + 128)); return { l, r, rate, n };
}
const BANDS = [[30, 120], [120, 300], [300, 800], [800, 2000], [2000, 5000], [5000, 14000]];
function bands(x, rate) { // energy by pairs of simple filters: enough to see what covers what
  return BANDS.map(([lo, hi]) => { const a = Math.exp(-2 * Math.PI * lo / rate), b = 1 - Math.exp(-2 * Math.PI * hi / rate); let h1 = 0, p1 = 0, h2 = 0, p2 = 0, l1 = 0, l2 = 0, s = 0; for (let i = 0; i < x.length; i++) { h1 = a * (h1 + x[i] - p1); p1 = x[i]; h2 = a * (h2 + h1 - p2); p2 = h1; l1 += b * (h2 - l1); l2 += b * (l1 - l2); s += l2 * l2; } return dB(Math.sqrt(s / x.length)); });
}
if (process.argv[1] && import.meta.url.endsWith(path.basename(process.argv[1]))) {
  const [done, raw, ...keys] = process.argv.slice(2);
  for (const [i, key] of KEYS.entries()) {
    if (keys.length && !keys.includes(key)) continue; const s = song(key), file = (dir, stem = '') => path.join(dir, `${i + 1}-${key}${stem}.wav`), zero = 0.06 + s.lead, tell = [`\n== ${key}`];
    const mix = readWav(file(done)), solo = readWav(file(raw, '-solo')), band = readWav(file(raw, '-band')), rawmix = readWav(file(raw)), { rate } = mix, S = mono(solo), B = mono(band), M = mono(mix), R = mono(rawmix), at = (t) => Math.round((zero + t) * rate);
    const top = (w) => { let m = 0; for (let k = 0; k < w.n; k++) m = Math.max(m, Math.abs(w.l[k]), Math.abs(w.r[k])); return m; }; tell.push(`peaks: before the limiter solo ${top(solo).toFixed(2)} band ${top(band).toFixed(2)} together ${top(rawmix).toFixed(2)}, after it ${top(mix).toFixed(2)}`);
    for (const part of s.sections) { const a = at(part.at), b = at(s.bars[part.bar + part.bars]); tell.push(`  ${part.name.padEnd(20)} solo ${dB(rms(S, a, b)).toFixed(1)}  band ${dB(rms(B, a, b)).toFixed(1)}  mix ${dB(rms(M, a, b)).toFixed(1)}`); }
    const mid = (x) => { const y = new Float32Array(x.length), a = Math.exp(-2 * Math.PI * 400 / rate), b = 1 - Math.exp(-2 * Math.PI * 4000 / rate); let h = 0, p = 0, l = 0; for (let k = 0; k < x.length; k++) { h = a * (h + x[k] - p); p = x[k]; l += b * (h - l); y[k] = l; } return y; }, Sm = mid(S), Bm = mid(B), ahead = s.bars.slice(0, -1).map((t, k) => [dB(rms(Sm, at(t), at(s.bars[k + 1])) / rms(Bm, at(t), at(s.bars[k + 1]))), k + 1]).sort((a, b) => a[0] - b[0]);
    tell.push(`solo over band where both are heard best (400 to 4000 Hz), bar by bar: middle ${ahead[ahead.length >> 1][0].toFixed(1)} dB, least ${ahead.slice(0, 5).map(([v, k]) => `${v.toFixed(1)} (bar ${k})`).join(', ')}`);
    const gain = []; for (let t = at(0); t + 480 < at(s.bars.at(-1)); t += 480) { const r = rms(R, t, t + 480); if (r > 0.01) gain.push(dB(rms(M, t + 288, t + 768) / r)); } const order = [...gain].sort((a, b) => a - b), q = (p) => order[Math.floor(p * (order.length - 1))].toFixed(1);
    let jump = 0, jumps = 0; for (let k = 2; k < gain.length; k++) { const d = gain[k - 2] - gain[k]; jump = Math.max(jump, d); if (d > 2) jumps++; } tell.push(`limiter's gain in dB: least ${q(0)}, tenth ${q(0.1)}, middle ${q(0.5)}, most ${q(1)}; steepest drop in 20 ms ${jump.toFixed(1)}, drops over 2 dB: ${jumps}`);
    tell.push(`energy ${BANDS.map(([a, b]) => `${a}-${b}`).join(' | ')} Hz: solo ${bands(S, rate).map((v) => v.toFixed(0)).join(' ')}; band ${bands(B, rate).map((v) => v.toFixed(0)).join(' ')}`);
    for (const [name, list] of [['dry', (() => { const w = dry(s); return readNotes(s, mono(w), w.rate, 0.05); })()], ['through everything', readNotes(s, S, rate, zero)]]) { const good = list.filter((o) => o.off !== null && Math.abs(o.off) < 35), bad = list.filter((o) => !good.includes(o)); tell.push(`pitches, ${name}: ${good.length} of ${list.length} single notes within 35 cents; others: ${bad.slice(0, 14).map(({ n, off }) => `bar ${Math.floor(n.beat / s.beatsInBar) + 1} s${n.string}f${n.fret} ${off === null ? '?' : off.toFixed(0)}`).join(', ') || 'none'}`); }
    console.log(tell.join('\n'));
  }
}
