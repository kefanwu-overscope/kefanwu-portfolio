// The band of the solo game, and the solo itself: drums, bass, rhythm guitar, chords, worked out here and played on the audio clock; nothing is recorded or
// fetched. The solo comes from the Telecaster's own voice (guitar-voice.js, untouched), with a mild overdrive, an echo and a room put BEHIND it.
//
//   const band = createBand({ audio: ctx.audio, pickups: guitar.pickups }); await band.load(song); band.start(); ... band.now(), band.heard(list) ... band.dispose();
// What each call promises: tools/studio-play-20270119/solo-music.md, "The band's interface".
//
// The first half is numbers only and runs in node (the tests render from it); the second half is the browser's.
// Levels, colours and times were chosen by ear's rules and by measuring the mix, not taken from any recording.
import { GuitarVoice } from './guitar-dsp.js';
import { AMONG, guitarSound } from './guitar-voice.js';
import { SONG_BOARD } from './guitar-pedals.js';
import { PATTERNS, clockOf } from './solo-songs.js';

const OPEN = [40, 45, 50, 55, 59, 64], clamp = (v, a, b) => (v < a ? a : v > b ? b : v), TAU = 2 * Math.PI;

/* ========== the solo: from notes to what the strings are told ========== */

const STROKE = 0.0055, GLIDE = 0.055, BEND_STEP = 0.012, HAND_OFF = 0.05; // seconds: from string to string in a struck chord, a finger sliding in, one step of a bend, a string stopped by the hand
// how far the string is bent `t` seconds into a note, in semitones: the bend's own line, and the shake (always toward the open side: a finger can only pull a string aside)
export function bendAt(n, t) {
  let c = 0; if (n.bend) { const b = n.bend; if (t >= b.at(-1)[0]) c = b.at(-1)[1]; else for (let i = 1; i < b.length; i++) if (t < b[i][0]) { const u = clamp((t - b[i - 1][0]) / (b[i][0] - b[i - 1][0]), 0, 1); c = b[i - 1][1] + (b[i][1] - b[i - 1][1]) * (0.5 - 0.5 * Math.cos(Math.PI * u)); break; } }
  if (n.vib && t > n.vib.from) { const grow = Math.min(1, (t - n.vib.from) / 0.35); c += (n.bend ? -1 : 1) * n.vib.depth * grow * (0.5 - 0.5 * Math.cos(TAU * n.vib.rate * (t - n.vib.from))); }
  return clamp(c, 0, 2);
}
// One note as events for the guitar's voice, times in seconds from its beginning. `before`: the note that comes just before it, `after`: the next.
export function noteEvents(n, before = null, after = null) {
  const out = [], { string: s, fret: f, strength: v } = n, put = (at, e) => out.push({ at, e }), p = 0.19 - 0.06 * v;
  if (n.how === 'hammer' || n.how === 'pull') put(0, { t: 'fret', s, f, how: n.how, v: 0.55 + 0.45 * v });
  else if (n.how === 'slide' && before) { const far = f - before.fret, steps = Math.abs(far); for (let k = 1; k <= steps; k++) put(-0.045 * (1 - k / steps), { t: 'fret', s, f: before.fret + Math.sign(far) * k, how: 'slide' }); }
  else {
    (n.also || []).forEach(([string, fret], k) => put(-STROKE * (k + 1), { t: 'pluck', s: string, f: fret, v: v * 0.86, p })); // (from the thick strings to the leading one, which is on time)
    if (n.glide) { const far = f - n.glide, steps = Math.abs(far); put(0, { t: 'pluck', s, f: n.glide, v, p }); for (let k = 1; k <= steps; k++) put(0.012 + (GLIDE - 0.012) * k / steps, { t: 'fret', s, f: n.glide + Math.sign(far) * k, how: 'slide' }); } else put(0, { t: 'pluck', s, f, v, p });
  }
  if (n.bend || n.vib) { let was = 0; for (let t = 0.012; t < n.long - 0.004; t += BEND_STEP) { const c = Math.round(bendAt(n, t) * 1000) / 1000; if (c !== was) { put(t, { t: 'bend', s, c }); was = c; } } }
  const next = after && after.at - n.at < n.long + 0.004 ? [[after.string, after.fret], ...(after.also || [])].map((one) => one[0]) : []; // strings the next note takes over at once
  for (const string of [s, ...(n.also || []).map((one) => one[0])]) if (!next.includes(string)) put(n.long, { t: 'damp', s: string, q: HAND_OFF });
  return out;
}
export const soloEvents = (song) => song.notes.flatMap((n, i) => noteEvents(n, song.notes[i - 1], song.notes[i + 1]).map(({ at, e }) => ({ at: n.at + at, e, i }))).map((x, k) => ({ ...x, k })).sort((a, b) => a.at - b.at || (a.e.t === 'damp' ? -1 : b.e.t === 'damp' ? 1 : 0) || a.k - b.k);

/* ========== the band: from chords and patterns to strokes ========== */

const strong = (digit) => (digit / 9) ** 1.5, held = (digit) => (digit / 9) ** 0.9; // (a drum's strength; a held chord's, which must be heard at 2 already)
// the bass note of a chord, E1 to D sharp 2, and the partner that swings with it
const low = (pc) => 28 + ((pc - 4 + 12) % 12);
const partner = (c) => { const from = low(c.bass), apart = (c.root - c.bass + 12) % 12, pc = apart === 8 || apart === 9 ? c.root : (c.root + (c.tones.includes(6) ? 6 : 7)) % 12; let m = from + 1; while (m % 12 !== pc) m++; return m; }; // (its third in the bass: the root; otherwise the fifth)
// The rhythm guitar's places: a barre from the lowest root there is; [string, fret] from the thick string up.
const SHAPE = { major: [0, 7, 12, 16], minor: [0, 7, 12, 15], seven: [0, 7, 10, 16], minorseven: [0, 7, 10, 15], less: [0, 6, 9, 15] };
export function barre(c) {
  const kind = c.tones[2] === 6 ? 'less' : c.tones.length === 4 ? (c.tones[1] === 4 ? 'seven' : 'minorseven') : c.tones[1] === 3 ? 'minor' : 'major', e = (c.root - 4 + 12) % 12, a = (c.root - 9 + 12) % 12, base = kind === 'less' || a < e || e === 0 ? 1 : 0, root = OPEN[base] + (base ? a : e);
  return SHAPE[kind].map((up, k) => [base + k, root + up - OPEN[base + k]]).filter(([, f]) => f >= 0);
}
// the chords' own voices near the middle of the piano, each going to the nearest place of the next chord
function voices(chords) {
  let was = [55, 60, 64]; const mean = (l) => l.reduce((a, b) => a + b) / l.length;
  return chords.map((c) => {
    const pcs = c.tones.length > 3 ? [c.tones[1], c.tones[2], c.tones[3]] : c.tones, all = pcs.map((t) => (c.root + t) % 12); let best = null, least = Infinity;
    for (let from = 52; from < 64; from++) { const list = []; let m = from; while (list.length < 3 && m < from + 14) { if (all.includes(m % 12) && !list.some((x) => x % 12 === m % 12)) list.push(m); m++; } if (list.length < 3) continue; const far = list.reduce((sum, x, k) => sum + Math.abs(x - was[k]), 0) + 0.4 * Math.abs(mean(list) - 60); if (far < least) { least = far; best = list; } }
    was = best; return best;
  });
}

// Everything the band plays, in order: { at, long, what: 'drum' | 'bass' | 'chord' | 'pad', ... } with a gain from 0 to about 1.
export function bandEvents(song) {
  const { beatsInBar: inBar, band: { parts, chords } } = song, clock = clockOf(song.tempo), out = [], pads = voices(chords); let bar = 0, hash = 7;
  const uneven = () => { hash = (hash * 16807) % 2147483647; return 0.94 + 0.12 * (hash / 2147483647); }; // (no hand strikes twice the same)
  const chordAt = (beat) => { let k = 0; while (k + 1 < chords.length && chords[k + 1].beat <= beat + 1e-6) k++; return k; };
  for (const at of song.click) out.push({ at, long: 0.1, what: 'drum', lane: 'x', gain: 0.8 });
  const guitar = [], bass = [];
  for (const [bars, ...lists] of parts) {
    const names = lists.map((l) => l.split(' '));
    for (let k = 0; k < bars; k++, bar++) {
      const [drums, basses, guitars, pad] = names.map((l) => l[k % l.length]), from = bar * inBar, step = (row, i) => from + i * inBar / row.length;
      const look = (kind, name) => { const row = PATTERNS[kind][name]; if (row === undefined) throw new Error(`${song.key}, bar ${bar + 1}: no ${kind} '${name}'`); return row; };
      for (const lane of look('drums', drums).split(' ').filter(Boolean)) [...lane.slice(1)].forEach((x, i) => { if (x !== '.') out.push({ at: clock(step(lane.slice(1), i)), long: 0.3, what: 'drum', lane: lane[0], gain: strong(+x) * uneven() }); });
      [...look('bass', basses)].forEach((x, i, row) => { if (x === '.') return; const beat = step(row, i), c = chords[chordAt(beat)], root = low(c.bass), next = chords[Math.min(chords.length - 1, chordAt(beat) + 1)]; bass.push({ at: clock(beat), beat, what: 'bass', midi: x === 'p' ? partner(c) : x === 'L' ? low(next.bass) - 1 : root + ({ 1: 0, 3: c.tones[1], 5: c.tones[2], 6: 9, 7: 10, 8: 12 })[x], gain: (i % (row.length / inBar) === 0 ? 0.92 : 0.8) * uneven() }); });
      [...look('guitar', guitars)].forEach((x, i, row) => { if (x === '.') return; const beat = step(row, i), c = chords[chordAt(beat)]; guitar.push({ at: clock(beat), beat, what: 'chord', kind: x, places: barre(c), gain: ({ R: 0.9, C: 0.9, m: 0.95, a: 0.7, b: 0.7 }[x] ?? 0.6) * (i % (row.length / inBar) === 0 ? 1.06 : 0.94) * uneven() }); });
      const [, name, hard] = /^([a-z]+)(\d?)$/.exec(pad), row = look('pad', name);
      [...row].forEach((x, i) => { if (x === '.') return; const beat = step(row, i);
        if (x === 'S') out.push({ at: clock(beat), long: 0.17, what: 'pad', short: true, midi: pads[chordAt(beat)], gain: held(+hard) });
        else chords.forEach((c, j) => { const a = Math.max(c.beat, beat), b = Math.min(c.beat + c.beats, from + inBar); if (b > a + 1e-6) out.push({ at: clock(a), long: clock(b) - clock(a), what: 'pad', midi: pads[j], gain: held(+hard) }); }); }); // (held from here to the end of the bar, through every chord there is)
    }
  }
  const end = song.seconds, close = (list, most) => list.forEach((e, i) => { const next = list[i + 1]?.at ?? end; out.push({ ...e, long: Math.min(next - e.at, most(e)) }); });
  close(bass, () => 2.4); close(guitar, (e) => (e.kind === 'R' ? 2.6 : e.kind === 'C' ? 0.24 : e.kind === 'm' ? 0.3 : 1.2));
  return out.sort((a, b) => a.at - b.at);
}

/* ========== the instruments, sample by sample ========== */

const noise = (seed = 1) => { let x = seed >>> 0 || 1; return () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 2147483648 - 1; }; };
function filter(kind, rate, hz, Q = 0.707) { // a second-order filter
  const w = TAU * Math.min(hz, rate * 0.45) / rate, c = Math.cos(w), s = Math.sin(w) / (2 * Q), a0 = 1 + s, b = kind === 'low' ? [(1 - c) / 2, 1 - c, (1 - c) / 2] : kind === 'high' ? [(1 + c) / 2, -(1 + c), (1 + c) / 2] : [s, 0, -s]; let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  return (x) => { const y = (b[0] * x + b[1] * x1 + b[2] * x2 + 2 * c * y1 - (1 - s) * y2) / a0; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; };
}
const worked = (seconds, rate, fill) => { const n = Math.round(seconds * rate), x = new Float32Array(n), out = fill(rate); let top = 0; for (let i = 0; i < n; i++) { x[i] = out(i / rate, i); top = Math.max(top, Math.abs(x[i])); } const ease = Math.round(0.012 * rate); for (let i = 0; i < n; i++) x[i] *= Math.min(1, (n - i) / ease) / (top || 1); return x; }; // (peak 1, its end eased out)
const swept = (from, to, fall, ring, click = 0) => (rate) => { let turn = 0; const hiss = noise(11), soft = filter('low', rate, 3200); return (t) => { turn += TAU * (to + (from - to) * Math.exp(-t / fall)) / rate; return Math.tanh(1.9 * Math.sin(turn) * Math.exp(-t / ring) * Math.min(1, t / 0.0006)) + click * soft(hiss()) * Math.exp(-t / 0.0035); }; };
const METAL = [205.3, 304.4, 369.6, 522.7, 800, 540.4]; // six square waves without a common tone, as cymbals in old drum machines are made
const metal = (up) => { const parts = METAL.map((hz) => hz * up); return (t) => { let sum = 0; for (const hz of parts) sum += (t * hz) % 1 < 0.5 ? 1 : -1; return sum / 6; }; };
export const DRUMS = {
  k: [0.42, swept(190, 47, 0.026, 0.15, 0.7)],
  s: [0.34, (rate) => { const hiss = noise(3), wire = filter('high', rate, 1700), top = filter('low', rate, 9200), turn = [0, 0]; return (t) => { turn[0] += TAU * (182 + 90 * Math.exp(-t / 0.012)) / rate; turn[1] += TAU * 329 / rate; const skin = 0.8 * Math.sin(turn[0]) * Math.exp(-t / 0.062) + 0.4 * Math.sin(turn[1]) * Math.exp(-t / 0.04); return Math.tanh(1.5 * (skin + top(wire(hiss())) * (1.15 * Math.exp(-t / 0.05) + 0.4 * Math.exp(-t / 0.12)) * Math.min(1, t / 0.0008))); }; }],
  r: [0.09, (rate) => { const hiss = noise(5), band = filter('band', rate, 1750, 3); return (t) => (Math.sin(TAU * 830 * t) + 0.7 * Math.sin(TAU * 1690 * t)) * Math.exp(-t / 0.011) + 1.6 * band(hiss()) * Math.exp(-t / 0.014); }],
  h: [0.11, (rate) => { const hiss = noise(7), ring = metal(1.53), top = filter('high', rate, 7400), again = filter('high', rate, 6200); return (t) => again(top(0.6 * ring(t) + 0.55 * hiss())) * Math.exp(-t / 0.021) * Math.min(1, t / 0.0004); }],
  o: [0.42, (rate) => { const hiss = noise(9), ring = metal(1.53), top = filter('high', rate, 6900); return (t) => top(0.6 * ring(t) + 0.5 * hiss()) * Math.exp(-t / 0.11); }],
  y: [0.9, (rate) => { const hiss = noise(13), ring = metal(1.31), top = filter('high', rate, 5200), ping = [3120, 4470, 5890]; return (t) => top(0.35 * ring(t) + 0.12 * hiss()) * Math.exp(-t / 0.26) + ping.reduce((sum, hz, k) => sum + 0.2 * Math.sin(TAU * hz * t) * Math.exp(-t / (0.09 - 0.02 * k)), 0); }],
  c: [2, (rate) => { const hiss = noise(17), ring = metal(1.19), top = filter('high', rate, 3600), dark = filter('low', rate, 9800); return (t) => dark(top(0.4 * ring(t) + 0.85 * hiss())) * (0.7 * Math.exp(-t / 0.14) + 0.5 * Math.exp(-t / 0.62)) * Math.min(1, t / 0.0015); }],
  t: [0.42, swept(270, 168, 0.05, 0.13, 0.35)], m: [0.48, swept(205, 122, 0.055, 0.16, 0.35)], f: [0.6, swept(160, 84, 0.06, 0.21, 0.4)],
  x: [0.07, (rate) => { const hiss = noise(19), band = filter('band', rate, 2600, 2); return (t) => (Math.sin(TAU * 1960 * t) + 0.8 * Math.sin(TAU * 2730 * t)) * Math.exp(-t / 0.009) + 1.2 * band(hiss()) * Math.exp(-t / 0.004); }],
};
export const drum = (lane, rate) => worked(DRUMS[lane][0], rate, DRUMS[lane][1]);

// Bass and rhythm guitar are the same physical string as the solo: the bass one octave down (worked out an octave up and played at half speed), the guitar through its own small amplifier.
function strings(rate, seconds, pickups, control, list, drive) {
  const voice = new GuitarVoice(rate, { pickups }), n = Math.round(seconds * rate), l = new Float32Array(n), r = new Float32Array(n), out = new Float32Array(n); voice.handle({ t: 'control', level: 1, volume: 1, ...control }); for (const e of list) voice.handle(e);
  for (let i = 0; i < n; i += 128) voice.process(l.subarray(i, i + 128), r.subarray(i, i + 128)); let top = 0; for (let i = 0; i < n; i++) { out[i] = Math.tanh(drive * 0.5 * (l[i] + r[i])); top = Math.max(top, Math.abs(out[i])); }
  const ease = Math.round(0.02 * rate); for (let i = 0; i < n; i++) out[i] *= Math.min(1, (n - i) / ease) / (top || 1); return out;
}
export const bassNote = (midi, rate, pickups) => { const m = midi + 12, s = m < 47 ? 0 : 1; return strings(rate, 1.25, pickups, { pickup: 2, tone: 0.62 }, [{ t: 'pluck', s, f: m - OPEN[s], v: 0.85, p: 0.14 }], 2.4); };
export function chordStroke(kind, places, rate, pickups) {
  const clean = { pickup: 1, tone: 0.8 };
  if (/\d/.test(kind)) { const [s, f] = places[Math.min(places.length - 1, kind - 1)]; return strings(rate, 1.3, pickups, { pickup: 2, tone: 0.7 }, [{ t: 'pluck', s, f, v: 0.5, p: 0.22 }], 1.4); }
  if (kind === 'a' || kind === 'b') { const [s, f] = places[0]; return strings(rate, 0.6, pickups, clean, [{ t: 'pluck', s, f, v: 0.75, p: 0.1 }, { t: 'pluck', s: s + 1, f: f + (kind === 'a' ? 2 : 4), v: 0.72, p: 0.1, d: 0.004 }, { t: 'damp', s, q: 0.12, d: 0.26 }, { t: 'damp', s: s + 1, q: 0.12, d: 0.26 }], 3); }
  const list = (kind === 'm' ? places.slice(0, 3) : places).map(([s, f], k) => ({ t: 'pluck', s, f, v: kind === 'm' ? 0.9 : 0.8, p: 0.1, d: 0.005 * k, mute: kind === 'm' })), cut = kind === 'C' ? list.map((e) => ({ t: 'damp', s: e.s, q: 0.05, d: 0.11 })) : [];
  return strings(rate, kind === 'm' ? 0.32 : kind === 'C' ? 0.3 : 2.7, pickups, clean, [...list, ...cut], kind === 'm' ? 5 : 3.4);
}
export const deadStroke = (rate, pickups) => strings(rate, 0.16, pickups, { pickup: 1, tone: 0.5 }, [1, 2, 3].map((s, k) => ({ t: 'pluck', s, f: 5, v: 0.6, p: 0.2, d: 0.003 * k, mute: true })).concat([1, 2, 3].map((s) => ({ t: 'damp', s, q: 0.03, d: 0.012 }))), 1.2);
// a room, two sides: early walls, then a tail that grows darker
export function roomOf(rate, seconds = 1.5) {
  return [23, 31].map((seed) => { const n = Math.round(seconds * rate), x = new Float32Array(n), hiss = noise(seed); let dark = 0; for (let i = 0; i < n; i++) { const t = i / rate; dark += (hiss() - dark) * (0.55 * Math.exp(-t / 0.35) + 0.1); x[i] = dark * Math.exp(-t / 0.27) * Math.min(1, t / 0.012); } for (const ms of seed === 23 ? [11, 19, 29, 43] : [13, 17, 31, 41]) x[Math.round(ms / 1000 * rate)] += 0.5 * Math.exp(-ms / 40); let sum = 0; for (const v of x) sum += v * v; const g = 1 / Math.sqrt(sum); return x.map((v) => v * g); });
}

/* ========== in the browser ========== */

// How the solo sounds in each song: which pickup (0 bridge, 1 both, 2 neck), tone, how hard the overdrive is pushed.
// `past`: how much louder another board of the player's goes in, so that the solo stays as loud beside the band (measured).
export const LEAD = { clean: { pickup: 1, tone: 0.85, drive: 2.4, gain: 2.5, past: 8.5 }, low: { pickup: 2, tone: 0.85, drive: 7, gain: 1.05, past: 7.3 }, mid: { pickup: 1, tone: 0.9, drive: 6, gain: 1.35, past: 8.5 }, high: { pickup: 0, tone: 0.85, drive: 6, gain: 1, past: 6.3 } };
export const LEVEL = { lead: 0.142, band: 0.395, drum: 0.3, bass: 0.19, chord: 0.3, pad: 0.115, dead: 0.2 };
const DRUM = { k: 1, s: 0.72, r: 0.5, h: 0.24, o: 0.26, y: 0.26, c: 0.42, t: 0.62, m: 0.66, f: 0.72, x: 1.68 }, SIDE = { h: 0.3, o: 0.3, y: -0.35, c: -0.25, t: -0.2, f: 0.25 };
const AHEAD = 0.45, EVERY = 40, LIMITER = 0.006; // seconds written ahead, milliseconds between two looks, what the frame's limiter delays

export function createBand({ audio, pickups, body = 'solid', level = LEVEL, every = EVERY } = {}) { // (every 0: whoever renders calls pump() himself)
  let context = null, nodes = null, voice = null, song = null, parts = null, timer = 0, over = false;
  let playing = false, zero = null, held = 0, page = 0, open = true, auto = false, next = 0, line = 0, sticks = [], sounding = new Set(), delay = 0, last = null, seen = -1, lost = false, patience = 0; // (patience: until when a start waits for a sound that has only just been switched on)
  const kept = new Map(), shared = {}, perf = () => performance.now() / 1000;
  // the guitar's voice believes it plays into the frame; it plays into our overdrive
  const way = { whole: true, get out() { return nodes.lead; }, ready: (build) => audio.ready((given) => { if (over) return; context = given.context; nodes = wire(context, given.out); if (song) dress(); build({ context }); }) };

  function wire(c, out) {
    const gain = (v, to) => { const g = c.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }, tone = (type, hz, Q, dB, to) => { const f = c.createBiquadFilter(); f.type = type; f.frequency.value = hz; f.Q.value = Q; f.gain.value = dB; f.connect(to); return f; };
    const all = gain(1, gain(AMONG, out)), bus = gain(level.band, all), solo = gain(level.lead, all);
    // the room, for the solo and a little for the band
    const room = c.createConvolver(); room.normalize = false; const buffer = c.createBuffer(2, Math.round(1.5 * c.sampleRate), c.sampleRate); roomOf(c.sampleRate).forEach((x, k) => buffer.copyToChannel(x, k)); room.buffer = buffer; const wet = gain(1, all); room.connect(wet);
    // the echo: once over the bar's grain, darker each time
    const echo = c.createDelay(1), dark = tone('lowpass', 2400, 0.5, 0, echo), again = gain(0.27, dark); echo.connect(again); const far = gain(0.16, all); echo.connect(far);
    // behind the voice: gate, a little less boom, the overdrive, the end of its harshness
    const curve = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = (i - 1024) / 1024 * 8; curve[i] = (Math.tanh(x * 0.9 + 0.18) - Math.tanh(0.18)) / 1.0; }
    const last = gain(1, solo), end = tone('lowpass', 4600, 0.6, 0, last), sing = tone('peaking', 1150, 0.8, 2.5, end), bent = c.createWaveShaper(); bent.curve = curve; bent.oversample = '2x'; bent.connect(sing);
    const push = gain(0.5, bent), less = tone('highpass', 150, 0.6, 0, push), gate = gain(1, less), mine = gain(1, gate), lead = gain(1, mine), other = gain(0, solo); lead.connect(other); // (two ways: through the song's own sound, or past it when the player has chosen another board)
    last.connect(gain(0.2 * level.lead, dark)); last.connect(gain(0.17 * level.lead, room)); const air = gain(0.05, room); bus.connect(air);
    const pan = (v, to) => { if (!c.createStereoPanner) return to; const p = c.createStereoPanner(); p.pan.value = v; p.connect(to); return p; }, sides = {}; for (const [k, v] of Object.entries(SIDE)) sides[k] = pan(v, bus);
    const wave = c.createPeriodicWave(new Float32Array(11), Float32Array.of(0, 1, 0.55, 0.34, 0.2, 0.1, 0.12, 0.03, 0.08, 0, 0.03)), pads = tone('lowpass', 1900, 0.4, 0, pan(0.22, bus));
    return { all, bus, solo, lead, mine, other, gate, push, end: last, echo, wave, pads, sides, guitar: pan(-0.34, bus), hard: tone('highpass', 160, 0.6, 0, pan(-0.34, bus)) };
  }

  // ---- working a song's sounds out, in slices so that no picture waits ----
  const rateOf = () => context?.sampleRate || 48000, wrap = (x, rate) => { const b = new AudioBuffer({ length: x.length, sampleRate: rate, numberOfChannels: 1 }); b.copyToChannel(x, 0); return b; };
  async function load(given, tell = () => {}) {
    let made = kept.get(given.key);
    if (!made) {
      const events = bandEvents(given), rate = rateOf(), sounds = new Map(), jobs = new Map();
      for (const e of events) { const key = soundOf(e); if (!key || jobs.has(key) || shared[key]) continue; jobs.set(key, e.what === 'drum' ? () => drum(e.lane, rate) : e.what === 'bass' ? () => bassNote(e.midi, rate, pickups) : () => chordStroke(e.kind, e.places, rate, pickups)); }
      if (!shared.dead) jobs.set('dead', () => deadStroke(rate, pickups));
      let done = 0, slice = perf(); for (const [key, job] of jobs) { const b = wrap(job(), rate); if (key.length < 3 || key === 'dead') shared[key] = b; else sounds.set(key, b); tell(++done / jobs.size); if (perf() - slice > 0.012) { await new Promise((go) => setTimeout(go, 0)); slice = perf(); if (over) return; } }
      made = { events, sounds, solo: soloEvents(given) };
    }
    kept.delete(given.key); kept.set(given.key, made); while (kept.size > 2) kept.delete(kept.keys().next().value);
    if (song && song !== given) stop(); song = given; parts = made; if (nodes) dress(); tell(1);
  }
  const soundOf = (e) => (e.what === 'drum' ? e.lane : e.what === 'bass' ? `bass${e.midi}` : e.what === 'chord' ? `chord${e.kind}${/[ab]/.test(e.kind) ? e.places[0] : /\d/.test(e.kind) ? e.places[Math.min(e.places.length - 1, e.kind - 1)] : e.places}` : null);
  function dress() { const how = LEAD[song.band.voice] || LEAD.high, beat = 60 / song.bpm; nodes.push.gain.value = how.drive / 8; nodes.end.gain.value = how.gain; nodes.echo.delayTime.value = clamp(0.75 * beat, 0.24, 0.42); voice?.send([{ t: 'control', pickup: how.pickup, volume: 1, tone: how.tone }]); voice?.beat(beat); route(0); }
  // Which way the solo goes: 'Song' is the drive, echo and room above; any other board of the player's comes ready from the pedals, past them, as loud.
  const own = () => !voice || voice.pedals.board === SONG_BOARD.key;
  function route(ease = 0.005) { if (!nodes) return; const t = context.currentTime, to = (g, v) => { g.cancelScheduledValues(0); if (ease) g.setTargetAtTime(v, t, ease); else g.setValueAtTime(v, t); }, how = LEAD[song?.band.voice] || LEAD.high; to(nodes.mine.gain, own() ? 1 : 0); to(nodes.other.gain, own() ? 0 : how.past); if (own()) voice?.gate(1, t); gate(open || auto ? 1 : 0, t); } // (one gate at a time: the band's own, or the pedals', which stands before their echo and room)

  // ---- one stroke of the band ----
  function strike(e, when) {
    const c = context, now = c.currentTime; let from = when, skip = 0; if (when < now) { skip = now - when; if (skip > e.long - 0.05 || (e.what !== 'pad' && skip > 0.03)) return; from = now; } // (what has begun already: only what is held long, from here on)
    if (e.what === 'pad') {
      const g = c.createGain(), attack = e.short ? 0.012 : 0.09, off = when + e.long, fall = e.short ? 0.06 : 0.12; g.gain.setValueAtTime(0, from); g.gain.linearRampToValueAtTime(e.gain * level.pad, from + attack); g.gain.setTargetAtTime(0, Math.max(off, from + attack), fall); g.connect(nodes.pads);
      const list = e.midi.flatMap((m) => [-5, 6].map((cents) => { const o = c.createOscillator(); o.setPeriodicWave(nodes.wave); o.frequency.value = 440 * 2 ** ((m - 69) / 12 + cents / 1200); o.connect(g); o.start(from); o.stop(off + 6 * fall); return o; })), one = { stop() { g.gain.cancelScheduledValues(0); g.gain.setTargetAtTime(0, c.currentTime, 0.015); list.forEach((o) => o.stop(c.currentTime + 0.1)); } };
      sounding.add(one); list[0].onended = () => { sounding.delete(one); g.disconnect(); }; return;
    }
    const s = c.createBufferSource(), g = c.createGain(), key = soundOf(e), size = level[e.what] * e.gain * (e.what === 'drum' ? DRUM[e.lane] : 1); s.buffer = shared[key] || parts.sounds.get(key); if (e.what === 'bass') s.playbackRate.value = 0.5;
    g.gain.setValueAtTime(size, from); if (e.what !== 'drum') g.gain.setTargetAtTime(0, when + e.long - 0.012, 0.01);
    s.connect(g).connect(e.what === 'drum' ? nodes.sides[e.lane] || nodes.bus : e.what === 'bass' ? nodes.bus : /[mCRab]/.test(e.kind) ? nodes.hard : nodes.guitar); s.start(from, skip); if (e.what !== 'drum') s.stop(when + e.long + 0.06);
    const one = { stop() { g.gain.cancelScheduledValues(0); g.gain.setTargetAtTime(0, c.currentTime, 0.012); s.stop(c.currentTime + 0.08); } }; sounding.add(one); s.onended = () => { sounding.delete(one); g.disconnect(); };
  }

  // ---- the clock ----
  const live = () => context && context.state === 'running' && nodes, latency = () => clamp((context.baseLatency || 0) + (context.outputLatency || 0), 0, 0.35) + LIMITER;
  // a sound that was only just switched on says it runs while its clock still stands, and does not know its delay yet: until then the page's clock goes on
  const settled = () => !every || (context.currentTime > 0 && (context.outputLatency > 0 || context.currentTime > 0.4));
  const inside = () => context.currentTime - zero; // the song time that is being written now, `delay` ahead of what is heard
  function pump() { // writes what comes within the next half second
    if (!playing) return; if (patience && (!live() || perf() > patience)) { patience = 0; page = perf() - held; } if (!live()) return;
    if (zero === null) { const stood = context.currentTime === seen; seen = context.currentTime; if (every && (stood || !settled())) return; if (patience) { const t = held; patience = 0; begin(t + 0.16); last = { p: perf(), t }; } else { if (lost) { silence(); place(heardNow()); } delay = latency(); zero = context.currentTime - delay - heardNow(); last = { p: perf(), t: heardNow() }; } lost = false; } // (the sound has only just come: the page's clock hands over)
    const at = inside(), to = at + AHEAD; delay += 0.1 * (latency() - delay);
    while (sticks.length && sticks[0].at < to) { const e = sticks.shift(); strike(e, zero + e.at); }
    while (next < parts.events.length && parts.events[next].at < to) { const e = parts.events[next++]; strike(e, zero + e.at); }
    if (voice.state === 'running' && line < parts.solo.length) { voice.send([{ t: 'control' }]); const here = inside(), list = []; // (the empty word first clears what may still wait in the voice: its list keeps only 200)
      for (; line < parts.solo.length; line++) { const { at: when, e } = parts.solo[line]; if (when - here > -0.02) list.push({ ...e, at: zero + when }); } voice.send(list); } // (the whole solo at once, by the context's clock: no message is late)
    if (at > song.seconds + 0.3) quiet();
  }
  const heardNow = () => perf() - page;
  function now() {
    if (!playing) return held; const p = perf();
    if (zero !== null && !live()) { if (last) page = last.p - last.t; zero = null; lost = true; } // (the sound was taken away in the middle, by a call or a headset pulled out: the page's clock goes on)
    if (zero === null) return patience ? held : (held = heardNow());
    const raw = inside() - delay; if (!last) last = { p, t: raw }; else { let t = last.t + (p - last.p); const off = raw - t; t = Math.abs(off) > 0.08 ? raw : t + 0.06 * off; last = { p, t: Math.max(last.t, t) }; } // (the audio clock moves in steps; between them the page's runs)
    page = p - last.t; return (held = last.t);
  }
  function silence() { for (const one of [...sounding]) one.stop(); sounding.clear(); voice?.send([{ t: 'stop' }]); }
  function begin(from) { delay = latency(); zero = context.currentTime + 0.06 - from; page = perf() + 0.06 + delay - from; nodes.all.gain.cancelScheduledValues(0); nodes.all.gain.setValueAtTime(1, context.currentTime); gate(1, context.currentTime); dress(); }
  function place(at) { next = 0; while (next < parts.events.length && parts.events[next].at + (parts.events[next].what === 'pad' ? parts.events[next].long : 0) < at - 1e-6) next++; line = 0; while (line < parts.solo.length && (parts.solo[line].at < at - 0.05 || song.notes[parts.solo[line].i].at < at - 1e-6)) line++; } // the first strokes and notes from there on
  function start(at = -song.lead, { click = false } = {}) {
    if (over || !parts) return; silence(); const c = clockOf(song.tempo); let from = at; sticks = [];
    if (click) { let a = 0, b = song.beatsInBar * (song.bars.length - 1); for (let k = 0; k < 40; k++) { const m = (a + b) / 2; if (c(m) < at) a = m; else b = m; } const beat = c(a + 1) - c(a) || 60 / song.bpm; const step = beat < 0.36 ? 2 * beat : beat, count = song.click.length; from = at - count * step; sticks = Array.from({ length: count }, (none, k) => ({ at: at - (count - k) * step, long: 0.1, what: 'drum', lane: 'x', gain: 0.8 })); }
    place(at);
    playing = true; open = true; last = null; lost = false; held = from; page = perf() - from;
    if (live() && settled()) begin(from); else { zero = null; seen = -1; if (live()) { patience = perf() + 1; held = from - 0.16; } }
    clearInterval(timer); timer = every ? setInterval(pump, every) : 0; pump();
  }
  function quiet() { clearInterval(timer); timer = 0; patience = 0; playing = false; zero = null; last = null; }
  function pause() { if (!playing) return; now(); quiet(); silence(); }
  function stop() { const was = playing; quiet(); held = 0; if (was || sounding.size) silence(); }

  // ---- what the rules say ----
  const gate = (to, when) => { if (!own()) return voice.gate(to, when); const g = nodes.gate.gain; g.cancelScheduledValues(when); g.setTargetAtTime(to, when, to ? 0.0015 : 0.016); };
  function dull(size) { if (!live() || !shared.dead) return; const s = context.createBufferSource(), g = context.createGain(); s.buffer = shared.dead; g.gain.value = size * level.dead; s.connect(g).connect(nodes.bus); s.start(); s.onended = () => g.disconnect(); }
  const again = (n) => noteEvents(n, null, null).filter(({ at, e }) => at <= 0 && e.t !== 'damp').map(({ e }) => (e.t === 'fret' ? { t: 'pluck', s: n.string, f: n.fret, v: n.strength } : e)); // the note's own stroke, now
  function heard(list) {
    if (!parts || !list?.length) return;
    for (const what of list) {
      const n = song.notes[what.i], sound = live() && zero !== null && nodes, at = sound ? inside() : 0;
      if (what.t === 'play') { if (what.note || n) play(what.note || n); continue; }
      if (what.t === 'stray') { dull(0.45); continue; }
      if (what.t === 'end') { if (sound) { nodes.all.gain.cancelScheduledValues(0); nodes.all.gain.setTargetAtTime(0, context.currentTime, 0.11); setTimeout(() => { if (playing) { now(); quiet(); silence(); } }, 480); } else quiet(); continue; }
      if (auto) continue;
      if (what.t === 'miss') { if (open) { open = false; if (sound) { gate(0, context.currentTime); dull(1); } } }
      else if (what.t === 'let') { if (sound && n && at < n.at + n.long) voice.send([n.string, ...(n.also || []).map((one) => one[0])].map((s) => ({ t: 'damp', s, q: 0.09 }))); }
      else if ((what.t === 'hit' || what.t === 'open') && !open) {
        open = true; if (!sound) continue;
        const m = what.t === 'hit' && n && at >= n.at - 0.003 ? song.notes.findLast((one) => one.at <= at + 0.003) : null; // late: the note that runs now is struck, the hit one or, if that was a short one, what follows it. So a late key is heard at once, in a note's last 30 ms with the next note
        if (m && at < m.at + m.long - 0.03) { const list = again(m), bent = bendAt(m, at - m.at); if (bent) list.push({ t: 'bend', s: m.string, c: bent }); voice.send(list); gate(1, context.currentTime); }
        else { const from = what.t === 'hit' && n && at < n.at ? n : song.notes.find((one) => one.at > at - 0.002); if (from) gate(1, Math.max(context.currentTime, zero + from.at - 0.004)); }
      }
    }
  }
  let mine = null; // the note that play() let sound last
  function play(n) {
    if (over || !n || !voice) return; if (nodes && live()) { open = true; gate(1, context.currentTime); nodes.all.gain.setValueAtTime(1, context.currentTime); }
    const list = noteEvents(n, null, null), first = Math.min(...list.map((x) => x.at)), taken = [n.string, ...(n.also || []).map((one) => one[0])], off = mine ? mine.filter((s) => !taken.includes(s)).map((s) => ({ t: 'damp', s, q: HAND_OFF })) : []; mine = taken;
    voice.send([...off, ...list.map(({ at, e }) => ({ ...(e.t === 'fret' && e.how !== 'slide' ? { t: 'pluck', s: e.s, f: e.f, v: n.strength } : e), d: at - first }))]);
  }

  voice = guitarSound({ pickups, body, audio: way, pedals: 'solo', first: SONG_BOARD }); voice.pedals.listen(() => route()); route(0);
  return {
    load, start, pause, stop, now, heard, play, pump, pedals: voice.pedals, // (the board behind the solo: 'song' first, then the six)
    time: (ms) => now() - (performance.now() - ms) / 1000,
    get playing() { return playing; }, get open() { return open || auto; }, get auto() { return auto; }, set auto(on) { auto = !!on; if (auto) { open = true; if (live()) gate(1, context.currentTime); } },
    get ready() { return Boolean(parts) && (!context || voice.state === 'running'); }, get delay() { return delay; }, get nodes() { return nodes; }, get zero() { return zero; },
    dispose() { if (over) return; stop(); over = true; voice.dispose(); kept.clear(); parts = null; const n = nodes; setTimeout(() => n?.all.disconnect(), 90); },
  };
}
