// The pedals of the two guitars: eight effects between the guitar's voice (guitar-dsp.js) and the frame's way out, and six boards ready to choose.
// Made here, sample by sample; no recording, no file, no imitation of a pedal that can be bought. One file on purpose: the audio thread loads it as its
// worklet, the fallback and the tests import the same code, and the page takes the list of pedals and `createRack` from it.
//
//   strings, pickups, knobs ─┬─ the amplifier of today ───────────────────────────────┬─ chorus ─ tremolo ─ echo ─ reverb ─ out
//                            └─ auto-wah ─ fuzz ─ overdrive ─ distortion ─ amplifier ─┘
//
// Everything off: what comes in goes out, bit for bit. A pedal of the lower way takes the sound straight from the guitar's lead, as on a real board: before the
// amplifier, its loudspeaker and the room, which would otherwise be distorted with it.
// THE BENDING of a wave makes tones far above hearing, and what lies above half the sampling rate comes back as false tones. So the three gain pedals work at
// four times the rate (two half-band filters up, two down, together a tenth of a millisecond), and between two samples they take the mean of their curve,
// not its value (its antiderivative's step divided by the wave's step): even a square wave's false tones stay under hearing.
//   overdrive    soft and uneven, s = v / sqrt(1 + v^2) off its middle; the lows go round it (one string does not wobble the other), the highs are cut after it
//   distortion   a soft stage into a hard one, up to 72 dB; tight below, scooped in the middle: a held note sings
//   fuzz         nearly square; what is too weak does not get through, and that limit follows the note: it sputters as it dies
// After them an expander (silence between notes) and a guitar loudspeaker's curve, which lets nothing through above some 5 kHz.
//
// Every number marked `chosen` was set by calculation and by measuring, not by copying a circuit. Nobody who made this could hear it: guitar.md, "The pedals".
import { biquad, shape, pass } from './guitar-dsp.js';

/* ========== what there is to choose ========== */

const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), between = (a, b) => (v) => a * (b / a) ** v; // (a knob whose steps are equal shares)
const ten = (v) => String(Math.round(10 * v)), percent = (v) => `${Math.round(100 * v)}%`, seconds = (v) => `${v.toFixed(1)} s`, hertz = (v) => `${v.toFixed(1)} Hz`;
const knob = (key, name, rest, real = (v) => v, say = ten) => Object.freeze({ key, name, rest, real, say: (v) => say(real(v)) });
// In the order of the board. A knob runs from 0 to 1; `rest` is where it stands at first, `say(v)` what a label shows, `real(v)` what the sound takes from it.
export const PEDALS = Object.freeze([
  { key: 'wah', name: 'Auto-wah', line: 'Opens with each pluck', knobs: [knob('touch', 'Touch', 0.6), knob('range', 'Range', 0.6)] },
  { key: 'fuzz', name: 'Fuzz', line: 'Thick and torn', knobs: [knob('drive', 'Drive', 0.6), knob('tone', 'Tone', 0.45)] },
  { key: 'overdrive', name: 'Overdrive', line: 'Warm, a little rough', knobs: [knob('drive', 'Drive', 0.5), knob('tone', 'Tone', 0.5)] },
  { key: 'distortion', name: 'Distortion', line: 'Hard, notes sing on', knobs: [knob('drive', 'Drive', 0.6), knob('tone', 'Tone', 0.5)] },
  { key: 'chorus', name: 'Chorus', line: 'Like two guitars', knobs: [knob('rate', 'Rate', 0.45, between(0.15, 3), hertz), knob('depth', 'Depth', 0.55, undefined, percent)] },
  { key: 'tremolo', name: 'Tremolo', line: 'Loud and soft in waves', knobs: [knob('rate', 'Rate', 0.6, between(2, 9), hertz), knob('depth', 'Depth', 0.6, undefined, percent)] },
  { key: 'echo', name: 'Echo', line: 'Repeats, each one darker', knobs: [knob('time', 'Time', 0.72, between(0.08, 0.7), (v) => `${Math.round(1000 * v)} ms`), knob('mix', 'Mix', 0.4, undefined, percent)] },
  { key: 'reverb', name: 'Reverb', line: 'A large room', knobs: [knob('time', 'Time', 0.6, between(0.6, 5), seconds), knob('mix', 'Mix', 0.35, undefined, percent)] },
].map((p) => Object.freeze({ ...p, knobs: Object.freeze(p.knobs) })));
// Boards: one press, no knowledge needed. What stands under `on` is on, with its knobs; everything else is off.
export const BOARDS = Object.freeze([
  { key: 'clean', name: 'Clean', line: 'Just the guitar', on: {} },
  { key: 'blues', name: 'Blues', line: 'Warm overdrive', on: { overdrive: { drive: 0.42, tone: 0.45 }, reverb: { time: 0.35, mix: 0.2 } } },
  { key: 'rock', name: 'Rock', line: 'Distortion, a short echo', on: { distortion: { drive: 0.42, tone: 0.55 }, echo: { time: 0.62, mix: 0.16 } } },
  { key: 'metal', name: 'Metal', line: 'All the gain, tight', on: { overdrive: { drive: 0.12, tone: 0.8 }, distortion: { drive: 0.9, tone: 0.62 } } },
  { key: 'surf', name: 'Surf', line: 'Tremolo and a big room', on: { tremolo: { rate: 0.66, depth: 0.5 }, reverb: { time: 0.62, mix: 0.5 } } },
  { key: 'dream', name: 'Dream', line: 'Chorus, echo, long reverb', on: { chorus: { rate: 0.35, depth: 0.6 }, echo: { time: 0.78, mix: 0.42 }, reverb: { time: 0.86, mix: 0.45 } } },
].map(Object.freeze));
// The solo game's own: the sound its band puts behind the guitar by itself (solo-band.js), a drive, an echo and a room made for each song. No pedal is on.
export const SONG_BOARD = Object.freeze({ key: 'song', name: 'Song', line: 'The sound made for the song', on: Object.freeze({}) });
const PEDAL = Object.freeze(Object.fromEntries(PEDALS.map((p) => [p.key, p]))), real = (pedal, name, v) => PEDAL[pedal].knobs.find((k) => k.key === name).real(v);

/* ========== on the page: what is chosen, and what is remembered ========== */

const KEPT = 'kw-arcade-pedals'; // localStorage: { telecaster: { board: 'rock' }, solo: { board: null, on: { fuzz: { drive: 0.6, tone: 0.4 } } } }. Nothing leaves this browser.
const storage = () => { try { return globalThis.localStorage || null; } catch { return null; } };
const kept = () => { try { const all = JSON.parse(storage()?.getItem(KEPT)); return all && typeof all === 'object' && !Array.isArray(all) ? all : {}; } catch { return {}; } };
// What stands before one guitar. `place` is the name it is remembered under (null: not at all), `first` a board more, before the six, and then the first choice.
//   rack.pedals, rack.boards       the lists above, in order
//   rack.choose('rock')            a board: its pedals on, every other off
//   rack.step('fuzz', on)          one pedal on or off (without `on`: the other way)
//   rack.set('fuzz', 'drive', 0.7) one knob, 0 to 1. Turning the knob of a pedal that is off is allowed and heard once it is on
//   rack.board, rack.name          the key of the board that stands so, or null and 'My board' once anything was changed
//   rack.is('fuzz'), rack.value('fuzz', 'drive'), rack.say('echo', 'time')       true or false, 0 to 1, '420 ms'
//   const off = rack.listen(fn)    fn(rack) after every change
export function createRack({ place = null, first = null, send = () => {} } = {}) {
  const boards = Object.freeze(first ? [first, ...BOARDS] : BOARDS), state = Object.fromEntries(PEDALS.map((p) => [p.key, { on: false, ...Object.fromEntries(p.knobs.map((k) => [k.key, k.rest])) }])), ears = new Set(); let board = boards[0].key, timer = 0;
  const knobs = (key) => PEDAL[key].knobs.map((k) => k.key), same = (b) => PEDALS.every((p) => state[p.key].on === Boolean(b.on[p.key]) && (!state[p.key].on || knobs(p.key).every((k) => Math.abs(state[p.key][k] - b.on[p.key][k]) < 0.005)));
  const write = () => { timer = 0; if (!place) return; const on = {}; for (const p of PEDALS) if (state[p.key].on) on[p.key] = Object.fromEntries(knobs(p.key).map((k) => [k, Math.round(1000 * state[p.key][k]) / 1000])); try { storage()?.setItem(KEPT, JSON.stringify({ ...kept(), [place]: board ? { board } : { board, on } })); } catch {} };
  const told = (set) => { if (!timer) timer = setTimeout(write, 250); send([{ t: 'pedals', set }]); for (const ear of ears) ear(rack); };
  const lay = (on) => { for (const p of PEDALS) { const given = on[p.key]; state[p.key].on = Boolean(given); if (given) for (const k of knobs(p.key)) if (Number.isFinite(given[k])) state[p.key][k] = clamp(given[k]); } };
  const own = () => { board = BOARDS.find(same)?.key || null; };
  const rack = {
    pedals: PEDALS, boards,
    get board() { return board; }, get name() { return boards.find((b) => b.key === board)?.name || 'My board'; },
    is: (key) => state[key].on, value: (key, name) => state[key][name], say: (key, name) => PEDAL[key].knobs.find((k) => k.key === name).say(state[key][name]),
    choose(key) { const b = boards.find((x) => x.key === key); if (!b) return false; board = key; lay(b.on); told(rack.all()); return true; },
    step(key, on = !state[key]?.on) { if (!state[key] || state[key].on === Boolean(on)) return; state[key].on = Boolean(on); own(); told({ [key]: { ...state[key] } }); },
    set(key, name, value) { if (!knobs(key).includes(name) || !Number.isFinite(value) || state[key][name] === clamp(value)) return; state[key][name] = clamp(value); if (state[key].on) own(); told({ [key]: { [name]: state[key][name] } }); },
    all: () => Object.fromEntries(PEDALS.map((p) => [p.key, { ...state[p.key] }])),
    listen(fn) { ears.add(fn); return () => ears.delete(fn); },
    dispose() { if (timer) { clearTimeout(timer); write(); } ears.clear(); },
  };
  const was = place ? kept()[place] : null; if (was && typeof was === 'object') { const b = boards.find((x) => x.key === was.board); if (b) { board = b.key; lay(b.on); } else if (was.on && typeof was.on === 'object') { lay(was.on); own(); } }
  return rack;
}

/* ========== the sound ========== */

const TAU = 2 * Math.PI, SEGMENT = 64, pole = (rate, hz) => 1 - Math.exp(-TAU * hz / rate), ratio = (dB) => 10 ** (dB / 20), swing = (m) => m * m * (3 - 2 * m);
const STEP = 0.014, TAIL = 0.25, TURN = 0.02, HUSH = 0.06; // seconds: a pedal stepped on or off, the repeats and the room of one stepped off, a knob on its way, everything silent (chosen)

// The curves, each with its antiderivative. `bent()` is the mean of a curve between two samples.
export const soft = (v) => v / Math.sqrt(1 + v * v), softSum = (v) => Math.sqrt(1 + v * v);
export const hard = (v) => (v > 1 ? 1 : v < -1 ? -1 : v), hardSum = (v) => (v > 1 ? v - 0.5 : v < -1 ? -v - 0.5 : v * v / 2);
export const torn = (v, up, down) => (v > up ? Math.min(1, v - up) : v < -down ? -Math.min(1, -v - down) : 0); // nothing below the two limits, soon full above them
export const tornSum = (v, up, down) => { const w = v > up ? v - up : v < -down ? -v - down : 0; return w > 1 ? w - 0.5 : w * w / 2; };
const FAINT = 1e-15; // 300 dB down, added where a sound may die away to nothing: numbers smaller than 1e-308 cost a processor twenty times the work
const NEAR = 1e-5; // two samples closer than this: the curve's own value there

// Four times the rate and back: polyphase half-band filters from allpasses, 95 dB and 84 dB down where they must be.
function halfband(count, transition) {
  const k = Math.tan((1 - 2 * transition) * Math.PI / 4) ** 2, kk = (1 - k * k) ** 0.25, e = 0.5 * (1 - kk) / (1 + kk), e4 = e ** 4, q = e * (1 + e4 * (2 + e4 * (15 + 150 * e4))), order = 2 * count + 1;
  return Array.from({ length: count }, (u, i) => {
    let num = 0, den = 0.5; for (let j = 0; j < 12; j++) num += (-1) ** j * q ** (j * (j + 1)) * Math.sin((2 * j + 1) * (i + 1) * Math.PI / order); for (let j = 1; j < 12; j++) den += (-1) ** j * q ** (j * j) * Math.cos(2 * j * (i + 1) * Math.PI / order);
    const w = (num * q ** 0.25 / den) ** 2, x = Math.sqrt((1 - w * k) * (1 - w / k)) / (1 + w); return (1 - x) / (1 + x);
  });
}
const [A0, B0, A1, B1, A2, B2] = halfband(6, 0.08), [C0, D0, C1, D1] = halfband(4, 0.146);
export class Four {
  constructor() { this.u = new Float64Array(8); this.v = new Float64Array(6); this.p = new Float64Array(6); this.q = new Float64Array(8); }
  clear() { this.u.fill(0); this.v.fill(0); this.p.fill(0); this.q.fill(0); }
  up(from, to, n) {
    const { u, v } = this; let [u0, u1, u2, u3, u4, u5, u6, u7] = u, [v0, v1, v2, v3, v4, v5] = v, k = 0;
    for (let i = 0; i < n; i++) {
      const x = from[i], a0 = A0 * (x - u1) + u0, a1 = A1 * (a0 - u2) + u1, a = A2 * (a1 - u3) + u2, b0 = B0 * (x - u5) + u4, b1 = B1 * (b0 - u6) + u5, b = B2 * (b1 - u7) + u6;
      u0 = x; u1 = a0; u2 = a1; u3 = a; u4 = x; u5 = b0; u6 = b1; u7 = b;
      for (let half = 0; half < 2; half++) { const y = half ? b : a, c0 = C0 * (y - v1) + v0, c = C1 * (c0 - v2) + v1, d0 = D0 * (y - v4) + v3, d = D1 * (d0 - v5) + v4; v0 = y; v1 = c0; v2 = c; v3 = y; v4 = d0; v5 = d; to[k++] = c; to[k++] = d; }
    }
    u[0] = u0; u[1] = u1; u[2] = u2; u[3] = u3; u[4] = u4; u[5] = u5; u[6] = u6; u[7] = u7; v[0] = v0; v[1] = v1; v[2] = v2; v[3] = v3; v[4] = v4; v[5] = v5;
  }
  down(from, to, n) {
    const { p, q } = this; let [p0, p1, p2, p3, p4, p5] = p, [q0, q1, q2, q3, q4, q5, q6, q7] = q, k = 0;
    for (let i = 0; i < n; i++) {
      let first = 0, second = 0;
      for (let half = 0; half < 2; half++) { const d = from[k++], c = from[k++], c0 = C0 * (c - p1) + p0, c1 = C1 * (c0 - p2) + p1, d0 = D0 * (d - p4) + p3, d1 = D1 * (d0 - p5) + p4; p0 = c; p1 = c0; p2 = c1; p3 = d; p4 = d0; p5 = d1; const y = 0.5 * (c1 + d1); if (half) second = y; else first = y; }
      const a0 = A0 * (second - q1) + q0, a1 = A1 * (a0 - q2) + q1, a = A2 * (a1 - q3) + q2, b0 = B0 * (first - q5) + q4, b1 = B1 * (b0 - q6) + q5, b = B2 * (b1 - q7) + q6;
      q0 = second; q1 = a0; q2 = a1; q3 = a; q4 = first; q5 = b0; q6 = b1; q7 = b; to[i] = 0.5 * (a + b);
    }
    p[0] = p0; p[1] = p1; p[2] = p2; p[3] = p3; p[4] = p4; p[5] = p5; q[0] = q0; q[1] = q1; q[2] = q2; q[3] = q3; q[4] = q4; q[5] = q5; q[6] = q6; q[7] = q7;
  }
}

// What every pedal has: a foot switch that takes a hundredth of a second, and knobs that glide. `m` is how far it is on.
class Pedal {
  constructor(rate, key, tail = 0) { this.rate = rate; this.key = key; this.on = false; this.m = 0; this.in = 1 / (STEP * rate); this.out = 1 / ((tail || STEP) * rate); this.now = {}; this.aim = {}; for (const k of PEDAL[key].knobs) this.now[k.key] = this.aim[k.key] = k.rest; this.still = false; }
  get active() { return this.on || this.m > 0; }
  // the knobs' way for n samples; true if anything the filters depend on has moved
  glide(n) { if (this.still) return false; const part = 1 - Math.exp(-n / (TURN * this.rate)); let all = true; for (const k in this.aim) { const off = this.aim[k] - this.now[k]; if (Math.abs(off) < 5e-4) this.now[k] = this.aim[k]; else { this.now[k] += off * part; all = false; } } this.still = all; return true; }
  turn(knobs) { for (const k in this.aim) if (Number.isFinite(knobs[k])) { this.aim[k] = clamp(knobs[k]); this.still = false; if (!this.active) this.now[k] = this.aim[k]; } }
  value(k) { return real(this.key, k, this.now[k]); }
  begin(n) { if (this.fresh !== true) { this.fresh = true; this.still = false; } if (this.glide(n)) this.set(); const from = this.m, step = this.on ? this.in : -this.out; this.m = clamp(from + step * n); return swing(from); } // (how much of it is heard at the beginning of these n samples; at their end swing(m))
  rest() { this.m = 0; this.fresh = false; this.clear(); }
}

// Loudness of the gain pedals over their two knobs, dB to add: measured, so that every place of the knobs is as loud as the guitar alone (pedals-measure.mjs, `even`).
const EVEN = { // [drive 0, 2.5, 5, 7.5, 10][tone 0, 5, 10]
  fuzz: [[2.5, 0.2, -1], [2.3, 0, -1.3], [2.2, -0.1, -1.5], [2.2, -0.2, -1.5], [2.2, -0.2, -1.6]],
  overdrive: [[5.4, 3.9, 3.1], [1.6, -0.2, -1], [-1.1, -3, -4], [-2.4, -4.5, -5.6], [-2.9, -5.1, -6.3]],
  distortion: [[-0.9, -2.4, -3.3], [-0.8, -2.6, -3.7], [-0.3, -2.3, -3.5], [0.2, -1.9, -3.2], [0.7, -1.5, -2.8]],
};
const even = (key, a, b) => { const t = EVEN[key], i = Math.min(3, Math.floor(4 * a)), j = Math.min(1, Math.floor(2 * b)), u = 4 * a - i, v = 2 * b - j; return ratio((t[i][j] * (1 - v) + t[i][j + 1] * v) * (1 - u) + (t[i + 1][j] * (1 - v) + t[i + 1][j + 1] * v) * u); };

// A filter between low and band that a pluck opens: the wave's own size moves its frequency.
class Wah extends Pedal {
  constructor(rate) { super(rate, 'wah'); this.clear(); }
  clear() { this.a = 0; this.b = 0; this.size = 0; this.g = 0; }
  set() { this.gain = 2.4 + 5 * this.now.touch ** 1.5; this.top = 1.2 + 2 * this.now.range; }
  run(x, n) {
    const from = this.begin(n), { rate, gain, top } = this, up = pole(rate, 45), fall = 1 - Math.exp(-1 / (0.16 * rate)), k = 1 / 3.6; let { a, b, size, g } = this, m = from; const dm = (swing(this.m) - from) / n;
    for (let i = 0; i < n; i += 8) {
      const to = Math.min(n, i + 8); for (let j = i; j < to; j++) { const s = Math.abs(x[j]); size += (s - size) * (s > size ? up : fall); }
      const open = 1 - Math.exp(-gain * size), goal = Math.tan(Math.PI * Math.min(0.3, 360 * 2 ** (top * open) / rate)), dg = ((g ? goal - g : 0)) / (to - i); if (!g) g = goal;
      for (let j = i; j < to; j++) { g += dg; const s = x[j], h = (s - (g + k) * a - b) / (1 + g * (g + k)), band = g * h + a, low = g * band + b; a = g * h + band; b = g * band + low; m += dm; x[j] = s + m * (1.07 * (0.62 * band + 0.3 * low + 0.06 * s) - s); }
    }
    this.a = a; this.b = b; this.size = size; this.g = g;
  }
}
class Fuzz extends Pedal {
  constructor(rate) { super(rate, 'fuzz'); this.clear(); }
  clear() { this.low = 0; this.last = 0; this.size = 0; this.dark = 0; this.dark2 = 0; this.still0 = 0; }
  set() { const r = 4 * this.rate; this.g = ratio(32 + 26 * this.now.drive); this.k = pole(r, 1100 * 6 ** this.now.tone); this.level = 0.2 * even('fuzz', this.now.drive, this.now.tone); }
  run(x, n4) { // (n4 samples at four times the rate)
    const n = n4 / 4, from = this.begin(n), r = 4 * this.rate, { g, k, level } = this, cut = pole(r, 45), rise = pole(r, 90), fall = 1 - Math.exp(-1 / (0.13 * r)), dc = pole(r, 55); let { low, last, size, dark, dark2, still0 } = this, m = from; const dm = (swing(this.m) - from) / n4;
    for (let i = 0; i < n4; i++) {
      const s = x[i]; low += cut * (s - low); const h = s - low, abs = h < 0 ? -h : h; size += (abs - size) * (abs > size ? rise : fall);
      const v = g * h, limit = g * (0.0035 + 0.11 * size), up = limit, down = 0.45 * limit, step = v - last; // (its bias moves with the note: a tenth of the wave's size does not get through)
      const y = step > NEAR || step < -NEAR ? (tornSum(v, up, down) - tornSum(last, up, down)) / step : torn(v, up, down); last = v;
      dark += k * (y + FAINT - dark); dark2 += k * (dark - dark2); still0 += dc * (dark2 - still0); m += dm; x[i] = s + m * (level * (dark2 - still0) - s) + FAINT;
    }
    this.low = low; this.last = last; this.size = size; this.dark = dark; this.dark2 = dark2; this.still0 = still0;
  }
}
const OFF = 0.38, MID = soft(OFF); // the overdrive's curve stands a little beside its middle: one side bends sooner
class Overdrive extends Pedal {
  constructor(rate) { super(rate, 'overdrive'); this.clear(); }
  clear() { this.low = 0; this.last = 0; this.sum = softSum(OFF); this.dark = 0; this.dc = 0; }
  set() { const r = 4 * this.rate; this.g = ratio(12 + 28 * this.now.drive); this.k = pole(r, 1000 * 5 ** this.now.tone); this.level = 0.3 * even('overdrive', this.now.drive, this.now.tone); }
  run(x, n4) {
    const n = n4 / 4, from = this.begin(n), r = 4 * this.rate, { g, k, level } = this, held = pole(r, 620), slow = pole(r, 40); let { low, last, sum, dark, dc } = this, m = from; const dm = (swing(this.m) - from) / n4;
    for (let i = 0; i < n4; i++) {
      const s = x[i]; low += held * (s - low); const v = g * (s - low) + OFF, step = v - last, now = Math.sqrt(1 + v * v);
      const y = (step > NEAR || step < -NEAR ? (now - sum) / step : v / now) - MID; last = v; sum = now;
      dark += k * (y + 1.5 * low - dark); dc += slow * (dark - dc); m += dm; x[i] = s + m * (level * (dark - dc) - s) + FAINT; // (the lows held back before the curve go round it, clean)
    }
    this.low = low; this.last = last; this.sum = sum; this.dark = dark; this.dc = dc;
  }
}
class Distortion extends Pedal {
  constructor(rate) { super(rate, 'distortion'); this.scoop = biquad(); this.clear(); }
  clear() { this.low = 0; this.last = 0; this.sum = softSum(0.2); this.low2 = 0; this.fizz = 0; this.last2 = 0; this.sum2 = 0; this.dark = 0; this.dark2 = 0; this.scoop.x = this.scoop.y = 0; }
  set() { const r = 4 * this.rate; this.g = ratio(16 + 20 * this.now.drive); this.g2 = ratio(12 + 24 * this.now.drive); this.k = pole(r, 1900 * 3.6 ** this.now.tone); shape(this.scoop, 'peak', r, 520, 0.6, -2 - 5 * this.now.drive); this.level = 0.26 * even('distortion', this.now.drive, this.now.tone); }
  run(x, n4) {
    const n = n4 / 4, from = this.begin(n), r = 4 * this.rate, { g, g2, k, level, scoop } = this, tight = pole(r, 150), again = pole(r, 95), end = pole(r, 6500), mid = soft(0.2); let { low, last, sum, low2, fizz, last2, sum2, dark, dark2 } = this, m = from; const dm = (swing(this.m) - from) / n4;
    for (let i = 0; i < n4; i++) {
      const s = x[i]; low += tight * (s - low); const v = g * (s - low) + 0.2, step = v - last, now = Math.sqrt(1 + v * v), y = (step > NEAR || step < -NEAR ? (now - sum) / step : v / now) - mid; last = v; sum = now;
      fizz += end * (y + FAINT - fizz); low2 += again * (fizz - low2); const w = g2 * (fizz - low2), step2 = w - last2, now2 = w > 1 ? w - 0.5 : w < -1 ? -w - 0.5 : w * w / 2, z = step2 > NEAR || step2 < -NEAR ? (now2 - sum2) / step2 : hard(w); last2 = w; sum2 = now2;
      dark += k * (z + FAINT - dark); dark2 += k * (dark - dark2); const t = scoop.b0 * dark2 + scoop.x; scoop.x = scoop.b1 * dark2 - scoop.a1 * t + scoop.y; scoop.y = scoop.b2 * dark2 - scoop.a2 * t; m += dm; x[i] = s + m * (level * t - s) + FAINT;
    }
    this.low = low; this.last = last; this.sum = sum; this.low2 = low2; this.fizz = fizz; this.last2 = last2; this.sum2 = sum2; this.dark = dark; this.dark2 = dark2;
  }
}

// A line of sound that lies behind us: written once a sample, read where one likes, also between two samples.
const line = (rate, longest) => { const size = 2 ** Math.ceil(Math.log2(rate * longest + 8)); return { data: new Float32Array(size), mask: size - 1, i: 0 }; };
const behind = (d, mask, i, back) => { const whole = Math.floor(back), f = back - whole, a = d[(i - whole + 1) & mask], b = d[(i - whole) & mask], c = d[(i - whole - 1) & mask], e = d[(i - whole - 2) & mask]; return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - e + f * (3 * (b - c) + e - a))); };

class Chorus extends Pedal { // each side beside a copy that runs a few thousandths of a second late, now more, now less; the two sides a quarter turn apart
  constructor(rate) { super(rate, 'chorus'); this.l = line(rate, 0.03); this.r = line(rate, 0.03); this.phase = 0; }
  clear() { this.l.data.fill(0); this.r.data.fill(0); }
  set() { this.speed = this.value('rate') / this.rate; this.deep = this.now.depth; }
  run(L, R, n) {
    const from = this.begin(n), { l, r, rate } = this, a = l.data, b = r.data, mask = l.mask, wide = 0.0032 * this.deep * rate, mean = 0.0075 * rate, at = (p) => mean + wide * Math.sin(TAU * p); // (0.15 to 3 swings a second over up to 3 ms either way, chosen)
    const p0 = this.phase; this.phase = (p0 + this.speed * n) % 1; let d = at(p0), e = at(p0 + 0.25), m = from, i = l.i; const dd = (at(p0 + this.speed * n) - d) / n, de = (at(p0 + 0.25 + this.speed * n) - e) / n, dm = (swing(this.m) - from) / n;
    for (let k = 0; k < n; k++) { a[i & mask] = L[k]; b[i & mask] = R[k]; d += dd; e += de; m += dm; L[k] += m * (0.78 * (L[k] + 0.82 * behind(a, mask, i, d)) - L[k]); R[k] += m * (0.78 * (R[k] + 0.82 * behind(b, mask, i, e)) - R[k]); i++; }
    l.i = i & mask;
  }
}
class Tremolo extends Pedal { // the loudness in waves, a little rounder than a sine at the top
  constructor(rate) { super(rate, 'tremolo'); this.phase = 0; this.g = 1; }
  clear() { this.phase = 0; this.g = 1; }
  set() { this.speed = this.value('rate') / this.rate; const d = 0.92 * this.now.depth; this.deep = d; this.level = 1 / Math.sqrt((1 - d / 2) ** 2 + d * d / 8); }
  run(L, R, n) {
    const from = this.begin(n); this.phase = (this.phase + this.speed * n) % 1; const goal = this.level * (1 - this.deep * (0.5 - 0.5 * Math.cos(TAU * this.phase))), dg = (goal - this.g) / n, dm = (swing(this.m) - from) / n; let { g } = this, m = from;
    for (let k = 0; k < n; k++) { g += dg; m += dm; const w = 1 + m * (g - 1); L[k] *= w; R[k] *= w; } this.g = g;
  }
}
class Echo extends Pedal { // repeats that go from side to side, each one darker and thinner
  constructor(rate) { super(rate, 'echo', TAIL); this.l = line(rate, 0.75); this.r = line(rate, 0.75); this.beat = 0; this.clear(); }
  clear() { this.l.data.fill(0); this.r.data.fill(0); this.a = this.b = this.c = this.d = this.e = this.f = 0; this.t = 0; this.was = 0; this.part = 1; this.wet = 0; }
  // in a song the repeats fall on its beat: the nearest of a half, three quarters, one and one and a half
  time() { const t = real('echo', 'time', this.aim.time); return this.beat ? [0.5, 0.75, 1, 1.5].map((x) => x * this.beat).filter((x) => x < 0.74).reduce((a, x) => (Math.abs(Math.log(x / t)) < Math.abs(Math.log(a / t)) ? x : a), 0.5 * this.beat) : t; }
  set() { this.goal = this.now.mix; this.thinner = 1 - 1 / Math.sqrt(1 + 0.3 * this.goal ** 2); } // (as loud as without)
  run(L, R, n) {
    const from = this.begin(n), { l, r, rate, thinner } = this, x = l.data, y = r.data, mask = l.mask, dark = pole(rate, 2300), thin = pole(rate, 150), again = 0.3 + 0.22 * this.goal, dp = 1 / (0.05 * rate);
    const goal = this.on ? Math.round(this.time() * rate) : this.t || 1; if (!this.t) this.t = goal; else if (goal !== this.t && this.part >= 1) { this.was = this.t; this.t = goal; this.part = 0; } // (another time: the old place and the new one side by side for a moment, no siren)
    let { a, b, c, d, e, f, part, wet } = this, m = from, i = l.i; const { t, was } = this, dm = (swing(this.m) - from) / n, dw = (0.95 * this.goal - wet) / n, send = this.on ? 1 : 0;
    for (let k = 0; k < n; k++) {
      let p = x[(i - t) & mask], q = y[(i - t) & mask]; if (part < 1) { const w = swing(part); p = w * p + (1 - w) * x[(i - was) & mask]; q = w * q + (1 - w) * y[(i - was) & mask]; part += dp; }
      a += dark * (p - a); b += dark * (a - b); c += thin * (b - c); p = b - c; d += dark * (q - d); e += dark * (d - e); f += thin * (e - f); q = e - f;
      m += dm; wet += dw; const w = wet * m; x[i & mask] = send * 0.5 * (L[k] + R[k]) + again * q; y[i & mask] = p; i++; // (left first; right is the same once more, a time later)
      const s = m * thinner; L[k] += w * (p + 0.35 * again * q) - s * L[k]; R[k] += w * (again * q + 0.35 * p) - s * R[k];
    }
    Object.assign(this, { a, b, c, d, e, f, wet, part: Math.min(1, part) }); l.i = i & mask;
  }
}
const ROOMS = [0.0297, 0.0371, 0.0411, 0.0437, 0.0533, 0.0617, 0.0689, 0.0771]; // seconds: eight ways through the room, none a multiple of another (chosen)
class Reverb extends Pedal {
  constructor(rate) {
    super(rate, 'reverb', TAIL); this.lines = ROOMS.map((s) => ({ ...line(rate, s * 1.02 + 0.001), d: Math.round(s * rate), low: 0, g: 0, thin: 0 })); this.before = line(rate, 0.03); this.wait = Math.round(0.014 * rate);
    this.spread = [0.0047, 0.0036, 0.0127, 0.0093].map((s) => ({ data: new Float32Array(Math.round(s * rate)), i: 0 })); this.phase = 0; this.wet = 0;
  }
  clear() { for (const l of this.lines) { l.data.fill(0); l.low = l.thin = 0; } this.before.data.fill(0); for (const s of this.spread) s.data.fill(0); this.wet = 0; }
  set() { const t = this.value('time'); for (const l of this.lines) l.g = 10 ** (-3 * l.d / this.rate / t); this.dark = pole(this.rate, 5200 - 2600 * this.now.time); const x = this.now.mix, less = 1 / Math.sqrt((1 - 0.28 * x) ** 2 + 2.4 * x * x); this.goal = 1.05 * x * less / Math.sqrt(t); this.dry = 1 - (1 - 0.28 * x) * less; } // (as loud as without)
  run(L, R, n) {
    const from = this.begin(n), { lines, before, spread, rate, dark, wait } = this, thin = pole(rate, 130), e = before.data, em = before.mask, [s0, s1, s2, s3] = spread, dm = (swing(this.m) - from) / n, dw = (this.goal - this.wet) / n, send = this.on ? 1 : 0;
    const [l0, l1, l2, l3, l4, l5, l6, l7] = lines, d0 = l0.data, d1 = l1.data, d2 = l2.data, d3 = l3.data, d4 = l4.data, d5 = l5.data, d6 = l6.data, d7 = l7.data; let m = from, { wet } = this, i = before.i; const { dry } = this;
    // four of the ways breathe a little (0.2 ms, slowly): no pipe rings
    this.phase = (this.phase + 0.31 * n / rate) % 1; const sway = (k) => 0.0001 * rate * (1 + Math.sin(TAU * (this.phase + k / 4))), w1 = sway(0), w3 = sway(1), w5 = sway(2), w7 = sway(3), o = this.sway || [w1, w3, w5, w7]; let q1 = o[0], q3 = o[1], q5 = o[2], q7 = o[3]; const p1 = (w1 - q1) / n, p3 = (w3 - q3) / n, p5 = (w5 - q5) / n, p7 = (w7 - q7) / n; this.sway = [w1, w3, w5, w7];
    const over = (s, x) => { const old = s.data[s.i], v = x + 0.62 * old; s.data[s.i] = v; if (++s.i >= s.data.length) s.i = 0; return old - 0.62 * v; };
    const read = (d, mask, at, back) => { const whole = Math.floor(back), f = back - whole; return d[(at - whole) & mask] * (1 - f) + d[(at - whole - 1) & mask] * f; };
    for (let k = 0; k < n; k++, i++) {
      e[i & em] = send * 0.5 * (L[k] + R[k]); const x = e[(i - wait) & em], a = over(s2, over(s0, x)), b = over(s3, over(s1, x)); q1 += p1; q3 += p3; q5 += p5; q7 += p7;
      let v0 = d0[(i - l0.d) & l0.mask], v1 = read(d1, l1.mask, i, l1.d - q1), v2 = d2[(i - l2.d) & l2.mask], v3 = read(d3, l3.mask, i, l3.d - q3), v4 = d4[(i - l4.d) & l4.mask], v5 = read(d5, l5.mask, i, l5.d - q5), v6 = d6[(i - l6.d) & l6.mask], v7 = read(d7, l7.mask, i, l7.d - q7);
      l0.low += dark * (v0 * l0.g - l0.low); l1.low += dark * (v1 * l1.g - l1.low); l2.low += dark * (v2 * l2.g - l2.low); l3.low += dark * (v3 * l3.g - l3.low); l4.low += dark * (v4 * l4.g - l4.low); l5.low += dark * (v5 * l5.g - l5.low); l6.low += dark * (v6 * l6.g - l6.low); l7.low += dark * (v7 * l7.g - l7.low);
      v0 = l0.low; v1 = l1.low; v2 = l2.low; v3 = l3.low; v4 = l4.low; v5 = l5.low; v6 = l6.low; v7 = l7.low;
      // every way feeds every other (a Hadamard matrix of eight, by halves)
      let a0 = v0 + v1, a1 = v0 - v1, a2 = v2 + v3, a3 = v2 - v3, a4 = v4 + v5, a5 = v4 - v5, a6 = v6 + v7, a7 = v6 - v7; let b0 = a0 + a2, b1 = a1 + a3, b2 = a0 - a2, b3 = a1 - a3, b4 = a4 + a6, b5 = a5 + a7, b6 = a4 - a6, b7 = a5 - a7;
      d0[i & l0.mask] = a + 0.35355339 * (b0 + b4); d1[i & l1.mask] = b + 0.35355339 * (b1 + b5); d2[i & l2.mask] = 0.35355339 * (b2 + b6) - a; d3[i & l3.mask] = 0.35355339 * (b3 + b7) - b; d4[i & l4.mask] = a + 0.35355339 * (b0 - b4); d5[i & l5.mask] = b + 0.35355339 * (b1 - b5); d6[i & l6.mask] = 0.35355339 * (b2 - b6) + a; d7[i & l7.mask] = 0.35355339 * (b3 - b7) + b;
      let y = v0 + v2 - v4 + v6, z = v1 - v3 + v5 + v7; l0.thin += thin * (y - l0.thin); l1.thin += thin * (z - l1.thin); y -= l0.thin; z -= l1.thin;
      m += dm; wet += dw; const w = swing(m); L[k] += m * (wet * y - dry * L[k]); R[k] += m * (wet * z - dry * R[k]);
    }
    this.wet = wet; before.i = i;
  }
}

export const CHAIN = { wah: Wah, fuzz: Fuzz, overdrive: Overdrive, distortion: Distortion, chorus: Chorus, tremolo: Tremolo, echo: Echo, reverb: Reverb }, DIRT = ['fuzz', 'overdrive', 'distortion'], AFTER = ['chorus', 'tremolo', 'echo', 'reverb'];
export class Board {
  constructor(rate, { level = 1 } = {}) {
    this.rate = rate; this.frame = 0; this.queue = []; this.level = this.loudness = level; this.pedals = {}; for (const key in CHAIN) this.pedals[key] = new CHAIN[key](rate); this.dirt = DIRT.map((k) => this.pedals[k]); this.after = AFTER.map((k) => this.pedals[k]);
    this.low = 0; this.dirty = 0; // how far the sound goes the lower way, and how far through the gain pedals
    this.pre = new Float64Array(SEGMENT); this.bent = new Float64Array(SEGMENT); this.gates = new Float64Array(SEGMENT); this.four = new Float64Array(4 * SEGMENT); this.L = new Float64Array(SEGMENT); this.R = new Float64Array(SEGMENT); this.times = new Four();
    const f = (kind, hz, Q, dB) => shape(biquad(), kind, rate, hz, Q, dB);
    // the amplifier of guitar-dsp.js once more, and for the gain pedals the rest of a guitar loudspeaker: a thump at 105 Hz, a little voice at 3 kHz, then a steep end
    this.amp = [f('high', 78, 0.85), f('peak', 430, 0.7, -4.5), f('peak', 2600, 0.9, 4), f('low', Math.min(5200, rate * 0.4), 0.54), f('low', Math.min(5200, rate * 0.4), 1.31)];
    this.speaker = [f('peak', 105, 1.1, 2.5), f('peak', 3100, 1.4, 0.5), f('low', Math.min(4700, rate * 0.4), 0.8)];
    this.room = [1013, 1301, 1559, 1901].map((n) => { const len = Math.round(n * rate / 48000); return { data: new Float32Array(len), i: 0, low: 0, g: 10 ** (-3 * len / rate / 0.55) }; }); this.ahead = { data: new Float32Array(Math.round(0.009 * rate)), i: 0 };
    this.held = 0; this.size = 0; this.shut = 1; this.power = 0; this.grip = 0; this.force = 1; this.gate = 1; this.gateTo = 1; this.duck = 1; this.hush = 0; this.asleep = true; this.still = 0;
  }
  // { t: 'pedals', set: { overdrive: { on, drive, tone }, ... } } what is not named stays        { t: 'gate', to } 1 or 0: the guitar before echo and room, which then ring on softly
  // { t: 'level', v }   { t: 'beat', v } seconds of a beat, 0 none   { t: 'stop' } everything silent, the room too.   Each may wait `d` seconds.
  handle(e) { const at = this.frame + Math.max(0, Math.round((e.d || 0) * this.rate)); if (e.t === 'gate') this.queue = this.queue.filter((q) => q.e.t !== 'gate' || q.at < at); if (at > this.frame) { let i = this.queue.length; while (i && this.queue[i - 1].at > at) i--; this.queue.splice(i, 0, { at, e }); } else this.act(e); }
  act(e) {
    if (e.t === 'pedals') for (const key in e.set) { const p = this.pedals[key], to = e.set[key]; if (!p) continue; if (to.on && !p.active) { p.rest(); p.turn(to); } if (to.on !== undefined) p.on = Boolean(to.on); p.turn(to); }
    else if (e.t === 'gate') this.gateTo = e.to ? 1 : 0; else if (e.t === 'level') this.level = e.v; else if (e.t === 'beat') this.pedals.echo.beat = e.v || 0; else if (e.t === 'stop') { if (!this.asleep && this.after.some((p) => p.active)) { this.hush = 1; this.swept = false; } }
  }
  get off() { if (this.low > 0 || this.duck !== 1 || this.gate !== 1 || this.gateTo !== 1 || this.hush) return false; for (const key in this.pedals) if (this.pedals[key].active) return false; return true; }
  // The two sides as they sound today, and the guitar's lead (one side, before the amplifier) in; two sides out. All of one length.
  process(left, right, lead, outL, outR, n = outL.length) {
    for (let done = 0; done < n;) {
      while (this.queue.length && this.queue[0].at <= this.frame) this.act(this.queue.shift().e);
      let step = Math.min(SEGMENT, n - done); if (this.queue.length) step = Math.min(step, Math.max(1, this.queue[0].at - this.frame));
      if (this.off) for (let i = done; i < done + step; i++) { outL[i] = left[i]; outR[i] = right[i]; } else this.segment(left, right, lead, outL, outR, done, step); // (nothing on: not a sum, not a factor, the same samples)
      this.frame += step; done += step;
    }
  }
  segment(left, right, lead, outL, outR, at, n) {
    const { L, R, pre, pedals, rate } = this; let loud = 0; for (let i = 0; i < n; i++) { L[i] = left[at + i]; R[i] = right[at + i]; pre[i] = lead[at + i]; loud = Math.max(loud, Math.abs(L[i]), Math.abs(R[i]), Math.abs(pre[i])); }
    if (this.asleep) { if (!loud) { for (let i = 0; i < n; i++) outL[at + i] = outR[at + i] = 0; this.settle(n); return; } this.asleep = false; this.still = 0; }
    const lower = pedals.wah.on || this.dirt.some((p) => p.on), b0 = this.low, b1 = this.low = clamp(b0 + (lower ? 1 : -1) * n / (STEP * rate));
    if (b0 > 0 || b1 > 0) this.under(n, b0, b1); // (into L and R)
    if (this.gate !== this.gateTo || this.gate !== 1) { const k = 1 - Math.exp(-1 / ((this.gateTo ? 0.0015 : 0.016) * rate)); let g = this.gate; for (let i = 0; i < n; i++) { g += k * (this.gateTo - g); L[i] *= g; R[i] *= g; } this.gate = Math.abs(this.gateTo - g) < 1e-5 ? this.gateTo : g; }
    if (this.after.some((p) => p.active)) for (let i = 0; i < n; i++) { L[i] += FAINT; R[i] += FAINT; }
    for (const p of this.after) if (p.active) { p.run(L, R, n); if (!p.on && p.m === 0) p.rest(); }
    if (this.gate !== 1 || this.duck !== 1) { const to = this.gateTo ? 1 : 0.35, k = 1 - Math.exp(-1 / ((this.gateTo ? 0.006 : 0.05) * rate)); let g = this.duck; for (let i = 0; i < n; i++) { g += k * (to - g); L[i] *= g; R[i] *= g; } this.duck = Math.abs(to - g) < 1e-5 ? to : g; } // (a wrong note must be heard as one: behind a shut gate echo and room ring on, but softly)
    let most = 0, h = this.hush; const dh = h > 0 ? 1 / (HUSH * rate) : 0;
    for (let i = 0; i < n; i++) { let l = L[i], r = R[i]; if (dh) { const w = swing(Math.min(1, Math.abs(h - 0.1) / (h > 0.1 ? 0.9 : 0.1))); h = Math.max(0, h - dh); l *= w; r *= w; if (!this.swept && h <= 0.1) this.sweep(); } l = outL[at + i] = round(l); r = outR[at + i] = round(r); const s = Math.max(Math.abs(l), Math.abs(r)); if (s > most) most = s; }
    this.hush = h;
    if (loud === 0 && most < 1e-7) { this.still += n; if (this.still > 0.8 * rate && !this.hush) this.sleep(); } else this.still = 0;
  }
  // the lower way: auto-wah, the gain pedals at four times the rate, expander, loudspeaker, amplifier, the same small room as today
  under(n, b0, b1) {
    const { pre, bent, four, pedals, rate, L, R, amp, speaker, room, ahead } = this, dirty = this.dirt.some((p) => p.on), d0 = this.dirty, d1 = this.dirty = clamp(d0 + (dirty ? 1 : -1) * n / (STEP * rate));
    // how loud the lead is, before anything lifts it: under this the expander shuts (more gain, sooner)
    const limit = 0.0007 + 0.0011 * Math.max(pedals.distortion.on ? pedals.distortion.now.drive : 0, pedals.fuzz.on ? 0.6 : 0), fall = Math.exp(-1 / (0.035 * rate)), ease = 1 - Math.exp(-1 / (0.012 * rate)), quick = 1 - Math.exp(-1 / (0.0008 * rate));
    // a wave bent flat is as loud from one string as from six: how hard one strikes is given back in part, so that a chord stays the bigger of the two
    const p = pedals, part = p.distortion.on ? 0.36 : Math.max(p.fuzz.on ? 0.33 : 0, p.overdrive.on ? 0.3 * Math.min(1, 1.8 * p.overdrive.now.drive) : 0), hold = Math.exp(-1 / (0.9 * rate)), near = 1 - Math.exp(-1 / (0.003 * rate)), mean = 1 - Math.exp(-1 / (0.012 * rate));
    let { size, shut, held, grip, force, power } = this; const { gates } = this; let dumb = size === 0; for (let i = 0; i < n && dumb; i++) dumb = pre[i] === 0; if (dumb) shut = 0; // (nothing has come down the lead yet, as from a kit guitar whose plug is out: the pedals do not even click as they wake)
    for (let i = 0; i < n; i++) { const s = Math.abs(pre[i]); size = s > size ? s : size * fall; power += (s * s - power) * mean; grip = power > grip ? power : grip * hold; const open = size > limit ? 1 : (size / limit) ** 2; shut += (open - shut) * (open > shut ? quick : ease); gates[i] = shut; }
    const goal = clamp(grip / 0.045, 0.2, 6) ** part; for (let i = 0; i < n; i++) { force += (goal - force) * near; gates[i] *= force; pre[i] += FAINT; } this.size = size; this.shut = shut; this.power = power; this.grip = grip; this.force = force;
    if (pedals.wah.active) { pedals.wah.run(pre, n); if (!pedals.wah.active) pedals.wah.rest(); }
    if (d0 > 0 || d1 > 0) { this.times.up(pre, four, n); for (const p of this.dirt) if (p.active) { p.run(four, 4 * n); if (!p.active) p.rest(); } this.times.down(four, bent, n); for (let i = 0; i < n; i++) bent[i] = gates[i] * pass(speaker[2], pass(speaker[1], pass(speaker[0], bent[i] + FAINT))); }
    const level = this.level, turn = 1 - Math.exp(-1 / (0.012 * rate)), release = 1 - Math.exp(-1 / (0.16 * rate)), attack = 1 - Math.exp(-1 / (0.0008 * rate)), [r0, r1, r2, r3] = room, [a0, a1, a2, a3, a4] = amp, db = (swing(b1) - swing(b0)) / n, dd = (swing(d1) - swing(d0)) / n; let c = swing(b0), w = swing(d0);
    for (let i = 0; i < n; i++) {
      c += db; w += dd; let x = w < 1 ? (Math.tanh(0.55 * pre[i] * (1 - w) + 0.12) - 0.119427) * 1.8445 : 0; if (w > 0) x += w * bent[i];
      x = pass(a4, pass(a3, pass(a2, pass(a1, pass(a0, x)))));
      const wet = ahead.data[ahead.i]; ahead.data[ahead.i] = x; if (++ahead.i >= ahead.data.length) ahead.i = 0; const o0 = r0.data[r0.i], o1 = r1.data[r1.i], o2 = r2.data[r2.i], o3 = r3.data[r3.i], half = 0.5 * (o0 + o1 + o2 + o3);
      into(r0, wet + o0 - half); into(r1, wet + o1 - half); into(r2, wet + o2 - half); into(r3, wet + o3 - half); let l = 0.8 * x + 0.095 * (o0 + o2), r = 0.8 * x + 0.095 * (o1 + o3);
      const big = Math.max(Math.abs(l), Math.abs(r)); held += (big - held) * (big > held ? attack : release); this.loudness += (level - this.loudness) * turn; const g = this.loudness * (held > 0.42 ? (0.42 / held) ** 0.75 : 1);
      L[i] += c * (g * l - L[i]); R[i] += c * (g * r - R[i]);
    }
    this.held = held; if (b1 === 0 && b0 > 0) this.lie();
  }
  sweep() { this.swept = true; for (const p of this.after) p.clear(); } // (at the one moment when nothing is let out)
  settle(n) { this.low = pedalsOn(this) ? 1 : 0; this.dirty = this.dirt.some((p) => p.on) ? 1 : 0; for (const key in this.pedals) { const p = this.pedals[key]; p.m = p.on ? 1 : 0; for (const k in p.aim) p.now[k] = p.aim[k]; p.still = false; } this.gate = this.gateTo; this.duck = this.gateTo ? 1 : 0.35; this.hush = 0; this.loudness = this.level; } // (asleep: whatever is set is there at once)
  lie() { this.held = 0; this.size = 0; this.shut = 1; this.power = 0; this.grip = 0; this.dirty = 0; for (const q of [...this.amp, ...this.speaker]) q.x = q.y = 0; for (const r of this.room) { r.data.fill(0); r.low = 0; } this.ahead.data.fill(0); this.times.clear(); for (const p of this.dirt) p.rest(); this.pedals.wah.rest(); }
  sleep() { this.lie(); for (const p of this.after) p.rest(); this.asleep = true; this.settle(0); }
}
const pedalsOn = (board) => board.pedals.wah.on || board.dirt.some((p) => p.on);
const into = (r, x) => { r.low += (x * r.g - r.low) * 0.62; r.data[r.i] = r.low; if (++r.i >= r.data.length) r.i = 0; };
const round = (x) => { const size = x < 0 ? -x : x; if (size < 0.6) return x; const y = 0.6 + 0.2 * Math.tanh((size - 0.6) / 0.2); return x < 0 ? -y : y; }; // (no sample ever passes 0.8)

/* ========== on the audio thread ========== */
/* global AudioWorkletProcessor, registerProcessor, sampleRate, currentFrame */
if (typeof registerProcessor === 'function' && typeof AudioWorkletProcessor === 'function') {
  const none = new Float32Array(4096);
  registerProcessor('studio-pedals', class extends AudioWorkletProcessor {
    constructor(options) {
      super(); this.board = new Board(sampleRate, options.processorOptions || {}); this.alive = true; this.lead = -Infinity;
      this.port.onmessage = ({ data }) => { if (data === 'end') { this.alive = false; return; } const here = (this.lead > -Infinity ? this.lead + this.board.frame : currentFrame) / sampleRate; for (const e of data) this.board.handle(e.at === undefined ? e : { ...e, d: Math.max(0, e.at - here) }); };
    }
    process([both, lead], [out]) { this.lead = Math.max(this.lead, currentFrame - this.board.frame); const l = both?.[0] || none, r = both?.[1] || l; this.board.process(l, r, lead?.[0] || none, out[0], out[1] || new Float32Array(out[0].length), out[0].length); return this.alive; }
  });
}
