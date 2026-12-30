// The studio's meters: loudness (ITU-R BS.1770, EBU R 128 with its range), peak between the samples, the long spectrum and its tilt, sides, clicks, the seam.
//   node measure.mjs <file.wav | file.m4a ...>        FFMPEG = path (m4a and mp4 are opened with it)
import fs from 'node:fs'; import { spawnSync } from 'node:child_process';
import { RATE, TAU, fft, filter, peaks, dB, readWav } from './dsp.mjs';

const weighted = (x) => { // the standard's two filters at 48 kHz
  const y = Float32Array.from(x); for (const [b0, b1, b2, a1, a2] of [[1.53512485958697, -2.69169618940638, 1.19839281085285, -1.69065929318241, 0.73248077421585], [1, -2, 1, -1.99004745483398, 0.99007225036621]]) { let p = 0, q = 0; for (let i = 0; i < y.length; i++) { const v = y[i], o = b0 * v + p; p = b1 * v - a1 * o + q; q = b2 * v - a2 * o; y[i] = o; } } return y;
};
const lufs = (z) => -0.691 + 10 * Math.log10(Math.max(z, 1e-12)), power = (l) => 10 ** ((l + 0.691) / 10);
export function loudness(s) {
  const a = weighted(s.l), b = weighted(s.r), hop = RATE / 10, n = Math.floor(a.length / hop), tenth = new Float64Array(n); for (let k = 0; k < n; k++) { let e = 0; for (let i = k * hop; i < (k + 1) * hop; i++) e += a[i] * a[i] + b[i] * b[i]; tenth[k] = e / hop; }
  const windows = (w, step = 1) => { const out = []; for (let k = 0; k + w <= n; k += step) { let e = 0; for (let j = 0; j < w; j++) e += tenth[k + j]; out.push(e / w); } return out; }, mean = (l) => l.reduce((x, y) => x + y, 0) / Math.max(1, l.length);
  const m = windows(4).filter((z) => lufs(z) > -70), gate = lufs(mean(m)) - 10, integrated = lufs(mean(m.filter((z) => lufs(z) > gate))), short = windows(30), kept = short.filter((z) => lufs(z) > -70), low = lufs(mean(kept)) - 20, order = kept.map(lufs).filter((v) => v > low).sort((x, y) => x - y), at = (p) => order[Math.round(p * (order.length - 1))] ?? NaN;
  return { integrated, range: at(0.95) - at(0.1), short: short.map(lufs), momentary: windows(4).map(lufs), shortMost: Math.max(...short.map(lufs)) };
}
export const truePeak = (s) => { let top = 0; for (const x of [s.l, s.r]) { const p = peaks(x); for (let i = 0; i < p.length; i++) if (p[i] > top) top = p[i]; } return dB(top); };
// the long spectrum: power for each Hz, mean over the piece, read in thirds of an octave: [[hz, dB], ...]
export function spectrum(x, size = 16384) {
  const win = new Float64Array(size), sum = new Float64Array(size / 2 + 1); for (let i = 0; i < size; i++) win[i] = 0.5 - 0.5 * Math.cos(TAU * i / size); let many = 0;
  for (let at = 0; at + size <= x.length; at += size) { const re = new Float64Array(size), im = new Float64Array(size), second = at + size + size / 2 <= x.length; for (let i = 0; i < size; i++) { re[i] = x[at + i] * win[i]; if (second) im[i] = x[at + size / 2 + i] * win[i]; } fft(re, im); for (let k = 0; k <= size / 2; k++) { const j = (size - k) % size; sum[k] += 0.5 * (re[k] ** 2 + im[k] ** 2 + re[j] ** 2 + im[j] ** 2) / 1; } many += second ? 2 : 1; }
  const out = []; for (let t = -14; t <= 13; t++) { const f = 1000 * 2 ** (t / 3), lo = Math.max(1, f * 2 ** (-1 / 6) * size / RATE), hi = Math.min(size / 2, f * 2 ** (1 / 6) * size / RATE); if (lo >= size / 2) break; let e = 0, w = 0; for (let k = Math.floor(lo); k <= Math.ceil(hi); k++) { const share = Math.max(0, Math.min(k + 0.5, hi) - Math.max(k - 0.5, lo)); e += share * sum[k]; w += share; } out.push([f, 10 * Math.log10(e / w / many / (size * size) * 4 + 1e-20)]); } return out;
}
export function tilt(list, from = 60, to = 12500) { // the straight line through the thirds: dB an octave, and how far each third stands from it
  const p = list.filter(([f]) => f >= from && f <= to).map(([f, v]) => [Math.log2(f / 1000), v]), n = p.length, mx = p.reduce((a, [x]) => a + x, 0) / n, my = p.reduce((a, [, y]) => a + y, 0) / n, slope = p.reduce((a, [x, y]) => a + (x - mx) * (y - my), 0) / p.reduce((a, [x]) => a + (x - mx) ** 2, 0); return { slope, off: list.map(([f, v]) => [Math.round(f), v - (my + slope * (Math.log2(f / 1000) - mx))]) };
}
export function image(s) { // correlation, of the whole and of its worst half second; what of the side lies under 120 Hz
  const n = s.l.length, step = RATE / 2; let a = 0, b = 0, c = 0, worst = 1; for (let at = 0; at + step <= n; at += step) { let p = 0, q = 0, r = 0; for (let i = at; i < at + step; i++) { p += s.l[i] ** 2; q += s.r[i] ** 2; r += s.l[i] * s.r[i]; } a += p; b += q; c += r; if (p + q > 1e-3) worst = Math.min(worst, r / Math.sqrt(p * q + 1e-12)); }
  const m = new Float32Array(n), d = new Float32Array(n); for (let i = 0; i < n; i++) { m[i] = 0.5 * (s.l[i] + s.r[i]); d[i] = 0.5 * (s.l[i] - s.r[i]); } const e = (x) => { let v = 0; for (const y of x) v += y * y; return v; }, wide = 10 * Math.log10(e(d) / e(m)); for (let k = 0; k < 2; k++) { filter(m, 'low', 120); filter(d, 'low', 120); }
  return { correlation: c / Math.sqrt(a * b), worst, side: wide, lowSide: 10 * Math.log10(e(d) / e(m) + 1e-12) };
}
// A click is a corner that nothing before it announces: how far each sample lies from what the ones around it say (a cubic), against the usual distance nearby.
export function clicks(x, limit = 40) { const n = x.length, out = [], err = (i) => Math.abs(x[i] - (4 * (x[i - 1] + x[i + 1]) - (x[i - 2] + x[i + 2])) / 6), wide = 480; let run = 0; const e = new Float32Array(n); for (let i = 2; i < n - 2; i++) e[i] = err(i); for (let i = 0; i < Math.min(n, 2 * wide); i++) run += e[i]; for (let i = wide; i < n - wide - 2; i++) { const usual = run / (2 * wide); run += e[i + wide] - e[i - wide]; if (e[i] > 0.004 && e[i] > limit * usual && (!out.length || i - out.at(-1).i > 480)) out.push({ i, at: i / RATE, size: e[i], times: e[i] / usual }); } return out; }
export const crest = (s) => { let e = 0, top = 0; for (const x of [s.l, s.r]) for (const v of x) { e += v * v; if (Math.abs(v) > top) top = Math.abs(v); } return dB(top) - 10 * Math.log10(e / (2 * s.l.length)); };
export const mono = (s) => { const x = new Float32Array(s.l.length); for (let i = 0; i < x.length; i++) x[i] = 0.5 * (s.l[i] + s.r[i]); return x; };
// the seam: what the piece is at `from` against one round later, in dB under the sound itself, over the half second around it
export function seam(s, from, round, wide = RATE / 4) { let d = 0, e = 0, most = 0; for (const x of [s.l, s.r]) for (let i = -wide; i < wide; i++) { const a = x[from + i], b = x[from + round + i]; if (a === undefined || b === undefined) continue; d += (a - b) ** 2; e += b * b; if (Math.abs(i) < 2) most = Math.max(most, Math.abs(a - b)); } return { under: 10 * Math.log10(d / e + 1e-15), step: dB(most) }; }
export function tell(s) { const l = loudness(s), sp = spectrum(mono(s)), t = tilt(sp), i = image(s); return { LUFS: +l.integrated.toFixed(1), LRA: +l.range.toFixed(1), shortMost: +l.shortMost.toFixed(1), truePeak: +truePeak(s).toFixed(2), crest: +crest(s).toFixed(1), tilt: +t.slope.toFixed(2), correlation: +i.correlation.toFixed(2), worstCorrelation: +i.worst.toFixed(2), sideUnderMid: +i.side.toFixed(1), lowSide: +i.lowSide.toFixed(0), clicks: clicks(s.l).length + clicks(s.r).length, off: t.off.map(([f, v]) => `${f}:${v.toFixed(0)}`).join(' ') }; }
export const FFMPEG = process.env.FFMPEG || 'ffmpeg';
export function open(file) { if (/\.wav$/i.test(file)) return readWav(fs.readFileSync(file)); const run = spawnSync(FFMPEG, ['-v', 'error', '-i', file, '-vn', '-f', 'wav', '-c:a', 'pcm_f32le', '-ar', String(RATE), '-ac', '2', '-'], { maxBuffer: 2 ** 30, windowsHide: true }); if (run.status) throw new Error(String(run.stderr)); return readWav(run.stdout); }
if (process.argv[1] && import.meta.url.endsWith('/measure.mjs') && process.argv[1].replace(/\\/g, '/').endsWith('/measure.mjs')) for (const f of process.argv.slice(2)) console.log(f, JSON.stringify(tell(open(f))));
