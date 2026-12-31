// The sound of the electric race car, one voice for the three races: the drive's whine, tyres, wind, brakes, kerb, the cars beside; and short words for what happens.
// Everything is worked out here by Web Audio, no recording. How it is made and used: tools/studio-play-20270119/README.md, "The electric drive".
//
//   import { motor, CUES, hearRivals } from './race-motor.js';
//   audio.cues(CUES); const drive = audio.voice(motor({ top: TOP }));        // top: the game's own speed (m/s) at which its dial shows 110 km/h
//   drive.set({ speed, push, brake, slip, ... });                            // once a picture; every value may be left out
//
// One fixed reduction: the pitch belongs to the road speed and to nothing else, from standstill to the end, without a step. If set() is not called for most of a second
// (a hidden page, a play that is gone) the voice falls silent by itself, on the audio clock.

// ---- the drive (CHOSEN, typical of the class; no figure of the project). The brake disc's 24 openings, in ORDERS.disc, are chosen too ----
export const DRIVE = Object.freeze({
  top: 110 / 3.6,      // m/s on the dial at which everything is there
  tyre: 0.41,          // m, the driven wheel over its tread
  teeth: [15, 52],     // the small wheel on the motor, the large one on the axle
  pairs: 10,           // pairs of poles
  carrier: 8200,       // Hz, the inverter's own tone: it does not move with speed
  kerb: 0.46,          // m from one tooth of a kerb to the next
});
const [SMALL, LARGE] = DRIVE.teeth, RATIO = LARGE / SMALL, WHEEL = DRIVE.top / (Math.PI * DRIVE.tyre); // turns a second of the wheel at the top
export const turnsAt = (share) => share * WHEEL * RATIO; // the motor's turns a second, for a share (0 to 1) of the top speed

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, u) => a + (b - a) * u, soft = (u) => { u = clamp(u); return u * u * (3 - 2 * u); }, level = (dB) => 10 ** (dB / 20);
const random = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// ---- what turns, as levels (dB) of the orders: how often in one turn of the motor. 10: its poles, 15: the teeth, 20: the poles' pull; 14 and 16: the teeth of a wheel that is not quite round ----
const ORDERS = {
  // pushed: all of it. 10, 15, 20, 30 are 2 : 3 : 4 : 6, so the ear hears one strong note and not four
  push: { 5: -11, 9: -25, 10: -3, 11: -24, 14: -19, 15: 0, 16: -20, 19: -22, 20: 0, 21: -23, 25: -17, 29: -22, 30: -5, 31: -23, 35: -20, 40: -9, 45: -11, 50: -20, 60: -11, 75: -20 },
  // the pedal lifted: the teeth hardly touch, what is left is thin and hollow
  lift: { 9: -21, 10: 0, 11: -20, 15: -10, 20: -19, 30: -8, 31: -24, 50: -15, 70: -20 },
  // braked: the teeth lean on their other side, uneven and lower
  brake: { 5: -4, 10: -12, 14: -17, 15: 0, 16: -18, 20: -13, 25: -8, 30: -14, 35: -18 },
  // the second set of teeth, a hair slower: the two beat against each other
  other: { 10: -5, 15: 0, 20: -2, 30: -9, 45: -16 },
  // the weight below it: an octave and more under the poles. (Not the shaft's own first turns in a row: such a comb of low notes is what pistons sound like)
  low: { 2: -7, 5: 0, 10: -10 },
  // a quarter turn is one round of the chain: its links, and the one that is not like the others
  round: { 1: -11, 2: -17, 3: -20, 59: -16, 60: -9, 61: -16 },
  // openings of the brake disc in one turn of the wheel
  disc: { 23: -13, 24: 0, 25: -12, 48: -6, 47: -19, 72: -14 },
  wheel: { 1: 0, 2: -7, 3: -15 },
  // the cars beside, heard from outside: other teeth than ours
  rivalA: { 5: -9, 10: -4, 13: 0, 12: -20, 14: -20, 20: -3, 26: -9, 30: -14, 39: -16, 40: -14 }, rivalB: { 5: -9, 10: -3, 16: -20, 17: 0, 18: -19, 20: -2, 34: -10, 30: -14, 40: -15 },
};
function wave(context, orders, seed) {
  const next = random(seed), n = Math.max(...Object.keys(orders).map(Number)) + 1, re = new Float32Array(n), im = new Float32Array(n);
  for (const [k, dB] of Object.entries(orders)) { const a = 2 * Math.PI * next(); re[k] = level(dB) * Math.cos(a); im[k] = level(dB) * Math.sin(a); }
  return context.createPeriodicWave(re, im, { disableNormalization: true });
}

// ---- noises, always the same ones: hiss (two sides), a slow wandering between -1 and 1, single grains ----
const kept = new WeakMap();
function noises(context) {
  if (kept.has(context)) return kept.get(context);
  const rate = context.sampleRate, hiss = context.createBuffer(2, 3 * rate, rate), plain = context.createBuffer(1, 3 * rate, rate), bumps = context.createBuffer(1, 9 * rate, rate), body = context.createBuffer(2, Math.round(0.043 * rate), rate), slow = context.createBuffer(1, 11 * rate, rate), grains = context.createBuffer(1, 4 * rate, rate);
  for (const k of [0, 1]) { const next = random(11 + k), d = hiss.getChannelData(k); for (let i = 0; i < d.length; i++) d[i] = 2 * next() - 1; }
  plain.copyToChannel(hiss.getChannelData(1), 0);
  { const next = random(29), d = slow.getChannelData(0), many = 22, points = Array.from({ length: many }, () => 2 * next() - 1); for (let i = 0; i < d.length; i++) { const at = i / d.length * many, k = Math.floor(at); d[i] = mix(points[k], points[(k + 1) % many], soft(at - k)); } } // (a new aim every half second at rate 1)
  { const next = random(53), d = grains.getChannelData(0); for (let n = 0; n < 420; n++) { const at = Math.floor(next() * d.length), size = 0.15 + 0.85 * next() ** 3, fall = rate * mix(0.0006, 0.003, next()), tone = 2 * Math.PI * mix(900, 3400, next()) / rate; for (let i = 0; i < fall * 6 && i < d.length; i++) d[(at + i) % d.length] += size * Math.exp(-i / fall) * Math.sin(tone * i); } }
  // joints and patches of the road: a dull knock of the front wheels, and a moment later the rear ones
  { const next = random(67), d = bumps.getChannelData(0); for (let n = 0; n < 13; n++) { const at = Math.floor((n + 0.8 * next()) / 13 * d.length), size = 0.35 + 0.65 * next() ** 2; for (const [wait, share] of [[0, 1], [0.058, 0.75]]) for (let i = 0; i < 0.12 * rate; i++) { const t = i / rate; d[(at + Math.round(wait * rate) + i) % d.length] += size * share * (Math.exp(-t / 0.020) * Math.sin(2 * Math.PI * 88 * t) + 0.55 * Math.exp(-t / 0.009) * Math.sin(2 * Math.PI * 176 * t)) * Math.min(1, t / 0.002); } } }
  // how the frame answers: the sound itself, and many places where tubes and panels ring with it or against it, other ones for each ear. A note that climbs through them is never level
  { const next = random(83), many = 28, places = Array.from({ length: many }, (_, k) => 150 * (2600 / 150) ** ((k + 0.7 * next()) / many)); for (const k of [0, 1]) { const d = body.getChannelData(k); d[0] = 1; for (const [n, f] of places.entries()) { const own = random(100 + 2 * n), sign = own() < 0.42 ? -1 : 1, size = sign * mix(0.3, sign < 0 ? 0.7 : 1.15, own()) * mix(0.55, 1, n / many) * (0.75 + 0.5 * random(500 + 7 * n + k)()), fall = mix(0.011, 0.0045, n / many), a = 2 * size / (fall * rate); for (let i = 1; i < d.length; i++) { const t = i / rate; d[i] += a * Math.exp(-t / fall) * Math.cos(2 * Math.PI * f * t) * Math.min(1, (d.length - i) / (0.2 * d.length)); } } } }
  const made = { hiss, plain, slow, grains, bumps, body }; kept.set(context, made); return made;
}

export const SURFACES = Object.freeze({ tarmac: { rough: 0, loose: 0 }, concrete: { rough: 0.3, loose: 0 }, grass: { rough: 1, loose: 0.12 }, gravel: { rough: 0.8, loose: 1 } });

// The voice, for audio.voice(). top: the game's speed at 110 km/h on its dial. rivals: how many cars beside it can be heard at once.
// set({ speed,            the game's speed, m/s
//       wheel,            speed of the driven wheels' tread, m/s, where the game knows it (wheelspin, locked wheels); else speed
//       push, brake,      the pedals, 0 to 1
//       slip,             how far the tyres slide, 0 to 1: one number, or { front, rear }
//       turn,             -1 to 1: how hard it corners, left negative (the axle's two sides then beat faster)
//       surface,          'tarmac', 'concrete', 'grass', 'gravel', or { grass: 0.5 } for two wheels on it
//       kerb,             0 to 1: how much of the car is on a kerb
//       air,              true while no tyre touches the road
//       tow,              0 to 1: how far another car takes the wind away
//       ready,            0 to 1: the drive is switched on (the hum rises with it); 1 if left out
//       level,            how loud in all, 0 to 1; 1 if left out
//       rest,             true: silent
//       rivals,           [{ near: 0 to 1, side: -1 to 1, speed, push, bend }], see hearRivals()
//       hold })           true: these values stand until the next call (tests; without it the voice ends most of a second after the last call)
export function motor({ top = DRIVE.top, rivals: many = 2 } = {}) {
  return (context, out) => {
    const { hiss, plain, slow, grains, bumps, body } = noises(context), running = [], last = new Map();
    const chain = (...all) => { all.reduce((a, b) => (a.connect(b), b)); return all.at(-1); }, gain = (value = 0) => { const g = context.createGain(); g.gain.value = value; return g; };
    const filter = (type, frequency, Q = 0.7, boost = 0) => { const f = context.createBiquadFilter(); f.type = type; f.frequency.automationRate = 'k-rate'; f.frequency.value = frequency; f.Q.value = Q; f.gain.value = boost; return f; };
    const run = (source, at) => { source.start(0, ...(at === undefined ? [] : [at])); running.push(source); return source; };
    const loop = (buffer, rate = 1, from = 0) => { const s = context.createBufferSource(); s.buffer = buffer; s.loop = true; s.playbackRate.value = rate; return run(s, from); };
    const squash = (k) => { const c = new Float32Array(1025), s = context.createWaveShaper(); for (let i = 0; i < 1025; i++) { const x = i / 512 - 1; c[i] = Math.tanh(k * x) / k; } s.curve = c; return s; };
    // a value on its way, only if it has changed
    const to = (param, value, lag = 0.05) => { const was = last.get(param); if (was !== undefined && Math.abs(value - was) <= 1e-4 * Math.abs(was) + 1e-7) return; last.set(param, value); param.setTargetAtTime(value, context.currentTime, lag); };
    const all = gain(0), alive = gain(1), bus = gain(0.33); chain(bus, filter('highpass', 42, 0.6), all, alive, out); let linked = true, resting = 0;
    const car = gain(1), frame = context.createConvolver(); frame.normalize = false; frame.buffer = body; chain(car, frame, bus); // all that reaches the ear through the frame

    // ---- one shaft: every note below is a whole number of times this one, so they can never drift apart or step
    const shaft = context.createConstantSource(); shaft.offset.value = 0; run(shaft);
    const sway = gain(0), quiver = gain(0); chain(loop(slow, 0.8), sway); chain(loop(slow, 9.7, 3), quiver); // (Hz: slow leaning of the load, and what the road does to the wheels)
    const turning = (orders, seed, off = 1) => { const o = context.createOscillator(); o.frequency.value = 0; o.frequency.automationRate = 'k-rate'; if (orders) o.setPeriodicWave(wave(context, orders, seed)); if (off === 1) { shaft.connect(o.frequency); sway.connect(o.frequency); quiver.connect(o.frequency); } else { const by = gain(off); shaft.connect(by); sway.connect(by); quiver.connect(by); by.connect(o.frequency); o.by = by; } return run(o); };

    // ---- the whine
    const pushed = gain(0), lifted = gain(0), braked = gain(0), second = gain(0), sum = gain(1), press = squash(1.6), open = filter('lowpass', 1400, 0.5), whine = gain(0), breathe = gain(1);
    chain(turning(ORDERS.push, 3), pushed, sum); chain(turning(ORDERS.lift, 5), lifted, sum); chain(turning(ORDERS.brake, 7), braked, sum);
    // (the range the ear bears worst, 2.5 to 5 kHz, is always held down)
    chain(sum, press, open, filter('peaking', 3500, 0.75, -13), whine, breathe, car);
    const twin = turning(ORDERS.other, 13, 0.9966); chain(twin, second, open);
    const lean = gain(0.17), drift = gain(0.0026); chain(loop(slow, 1.31, 5), lean, breathe.gain); chain(loop(slow, 0.61, 9), drift, twin.by.gain); // the level leans to and fro, and the beating of the two sets of teeth runs now faster, now slower: no tone stands still, not even at a steady speed
    const grain = gain(0); chain(loop(plain, 0.5, 1), filter('lowpass', 130, 0.5), grain, pushed.gain); // under push it is rough
    // ---- the weight below it
    const weight = gain(0), stand = gain(1), heave = gain(0.26), weightTone = filter('lowpass', 420, 0.6); chain(turning(ORDERS.low, 17), squash(1.3), weightTone, weight, stand, car); chain(loop(slow, 1.07, 8), heave, stand.gain);
    const shake = gain(0), shakeTone = filter('bandpass', 120, 0.55); chain(loop(plain, 0.41, 0.7), shakeTone, shake, car); // what the push does to the frame: a rumble, no note
    const jerk = gain(0), jerking = context.createOscillator(); jerking.frequency.value = 7.3; run(jerking); chain(jerking, jerk, shaft.offset); // the drive takes up its slack: for a moment it swings
    // ---- the teeth as fine grain, once more at every round of the chain
    const mesh = gain(0), meshOn = gain(0.5), meshTone = filter('bandpass', 1300, 0.7); chain(loop(plain, 0.93, 0.2), meshTone, meshOn, mesh, car); chain(turning(ORDERS.round, 43, 0.25), meshOn.gain);
    // ---- the inverter: its own steady tone, frayed, and split by the poles into two that part as the car gathers speed
    const carrier = context.createOscillator(), carried = gain(0), split = gain(0.55), fray = gain(70), inverter = gain(0); carrier.frequency.value = DRIVE.carrier; run(carrier); chain(loop(plain, 0.31, 1.4), filter('lowpass', 210, 0.5), fray, carrier.frequency); chain(carrier, carried, inverter, bus); carried.gain.value = 0.35; chain(turning(null, 0, 2 * DRIVE.pairs), split, carried.gain);
    // ---- at a standstill: a soft hum
    const hum = context.createOscillator(), hums = gain(0); hum.setPeriodicWave(wave(context, { 1: 0, 2: -5, 3: -13, 4: -16, 6: -24 }, 19)); hum.frequency.value = 40; run(hum); const settle = gain(1), unrest = gain(0.3); chain(hum, hums, settle, bus); chain(loop(slow, 1.9, 2), unrest, settle.gain);

    // ---- tyres: rolling, the hollow of the tyre, sliding (front and rear)
    const stir = gain(0.22), road = gain(0), roll = filter('lowpass', 300, 0.4), tread = filter('bandpass', 620, 0.7), treads = gain(0.5), hollow = filter('bandpass', 236, 4.5), hollows = gain(0.9), rolling = loop(hiss, 0.87, 0.5); chain(rolling, roll, road); chain(rolling, tread, treads, road); chain(rolling, hollow, hollows, road); const ground = gain(1); chain(road, ground, bus); chain(loop(slow, 5.3, 1), stir, ground.gain);
    const joints = gain(0); chain(loop(bumps, 1), joints, car);
    const loose = gain(0); chain(loop(grains, 1), filter('highpass', 700, 0.5), loose, bus);
    const slide = (base, seed, side) => {
      const scrub = gain(0), body = filter('bandpass', base, 2.2), low = filter('bandpass', base * 0.38, 1.1), lows = gain(0.9), sing = gain(0), voice = context.createOscillator(), stick = gain(base * 0.035), swing = gain(base * 0.02), ring = filter('bandpass', base * 1.1, 2.6), pan = context.createStereoPanner(), noise = loop(plain, 0.8 + 0.1 * seed, seed);
      voice.setPeriodicWave(wave(context, { 1: 0, 2: -7, 3: -13, 4: -20 }, 23 + seed)); voice.frequency.value = base; run(voice); pan.pan.value = side; chain(noise, body, scrub); chain(noise, low, lows, scrub); chain(scrub, pan, bus); chain(voice, ring, sing, pan); chain(loop(plain, 0.29, seed), filter('lowpass', 60, 0.5), stick, voice.frequency); chain(loop(slow, 7.1, seed), swing, voice.frequency);
      return { base, scrub, body, sing, voice, ring };
    }, front = slide(840, 1, -0.12), rear = slide(655, 2, 0.12);
    // ---- wind: grows with the square of the speed, and gusts
    const wind = gain(0), windTone = filter('lowpass', 300, 0.35), air = gain(0), airTone = filter('bandpass', 1300, 0.45), gust = gain(1), gusts = gain(0.2), blowing = loop(hiss, 1.04, 2); chain(blowing, windTone, wind, gust, bus); chain(blowing, airTone, air, gust); chain(loop(slow, 2.9, 7), gusts, gust.gain);
    // ---- brakes: pads on the disc, and the disc's openings that pass them, a note that sinks with the car
    const pads = gain(0), padTone = filter('bandpass', 1500, 0.8), disc = gain(0); chain(loop(plain, 0.77, 0.9), padTone, pads);  chain(turning(ORDERS.disc, 31, 1 / RATIO), filter('lowpass', 900, 0.6), disc);
    const judder = gain(0), rubbing = gain(1); pads.connect(rubbing); chain(disc, rubbing, bus); chain(turning(ORDERS.wheel, 47, 1 / RATIO), judder, breathe.gain); judder.connect(rubbing.gain); judder.connect(stand.gain); // no disc runs quite true: braking flutters once a turn of the wheel, slower and slower
    // ---- kerb: a knock for every tooth, body and frame rattle with it
    const kerbs = gain(0), kerbBody = gain(0), tooth = context.createOscillator(), rattle = gain(0), rattleTone = filter('bandpass', 1250, 1.1); tooth.setPeriodicWave(wave(context, { 1: 0, 2: -2, 3: -5, 4: -8, 5: -11, 6: -14, 8: -18 }, 37)); tooth.frequency.value = 8; run(tooth); chain(tooth, squash(1.5), filter('peaking', 150, 1.2, 6), kerbBody, car); const knocks = gain(0); chain(tooth, knocks, rattle.gain); chain(loop(plain, 0.66, 2.1), rattleTone, rattle, kerbs, car);

    // ---- the cars beside
    const beside = Array.from({ length: many }, (_, k) => { const o = context.createOscillator(), whine = gain(0.3), n = gain(1), tone = filter('lowpass', 600, 0.5), loud = gain(0), pan = context.createStereoPanner(), noise = filter('bandpass', 520, 0.5); o.setPeriodicWave(wave(context, k % 2 ? ORDERS.rivalB : ORDERS.rivalA, 41 + k)); o.frequency.value = 0; o.frequency.automationRate = 'k-rate'; run(o); quiver.connect(o.frequency); const swing = gain(0.05); chain(loop(slow, 2.3 + k, 2 * k), swing, whine.gain); chain(o, whine, tone); chain(loop(plain, 0.7 + 0.13 * k, k), noise, n, tone); chain(tone, filter('peaking', 3500, 0.75, -10), loud, pan, bus); return { o, whine, n, noise, tone, loud, pan }; });

    const NONE = {}, was = { push: 0, side: 0, at: -1 };
    // the teeth change sides: one soft, dull touch. (Kept small on purpose: a clear knock at every change of the foot would tell of a car of another kind)
    const slack = (t, size) => { const o = context.createOscillator(), g = gain(0); o.frequency.setValueAtTime(128, t); o.frequency.exponentialRampToValueAtTime(74, t + 0.08); g.gain.setTargetAtTime(0.10 * size, t, 0.006); g.gain.setTargetAtTime(0, t + 0.02, 0.03); chain(o, g, car); o.start(t); o.stop(t + 0.3); o.onended = () => g.disconnect(); };
    return {
      set(given) {
        const { speed = 0, wheel = speed, push: foot = 0, brake: stop = 0, slip = 0, turn = 0, surface = 'tarmac', kerb = 0, air: flying = false, tow = 0, ready = 1, level: loud = 1, rest = false, rivals = null, hold = false } = given || NONE, t = context.currentTime;
        const v = clamp(Math.abs(speed) / top, 0, 1.15), w = clamp(Math.abs(wheel) / top, 0, 1.3), push = clamp(foot) * clamp(ready), brake = clamp(stop), lift = (1 - push) * (1 - brake), going = soft(w / 0.06), quick = v * v;
        const f = turnsAt(w) * (given?.wheel === undefined ? 1 + 0.008 * push - 0.014 * brake * going : 1); // (a pushed tyre always slips a little, a braked one drags; a game that gives `wheel` has that in it)
        // it stands until somebody calls again; if nobody does, it ends
        alive.gain.cancelScheduledValues(t); alive.gain.setTargetAtTime(1, t, 0.04); if (!hold) alive.gain.setTargetAtTime(0, t + 0.7, 0.12);
        to(all.gain, rest ? 0 : clamp(loud), 0.06); if (!rest) { clearTimeout(resting); resting = 0; if (!linked) { linked = true; alive.connect(out); } } else if (linked && !resting) resting = setTimeout(() => { linked = false; resting = 0; alive.disconnect(); }, 700); // (what nobody hears is not worked out either)
        to(shaft.offset, f, 0.022); to(sway.gain, f * mix(0.0038, 0.0055, push), 0.1); to(quiver.gain, f * (0.0008 + 0.003 * clamp(kerb) + 0.0012 * push), 0.06);
        // the whine: which of the three colours, how open, how loud
        const rise = push > was.push ? 0.02 : 0.05, side = brake > 0.15 ? -1 : push > 0.25 ? 1 : push < 0.08 ? 0 : was.side; if (side !== was.side) { if (w > 0.03 && t - was.at > 0.25) { const fresh = clamp((t - was.at) / 1.2, 0.2); was.at = t; jerk.gain.cancelScheduledValues(t); jerk.gain.setTargetAtTime(f * 0.005 * fresh, t, 0.004); jerk.gain.setTargetAtTime(0, t + 0.025, 0.09); slack(t, fresh * (0.5 + 0.5 * Math.abs(side - was.side))); /* (a foot that taps does not rattle) */ } was.side = side; } was.push = push;
        to(pushed.gain, 0.62 * push, rise); to(lifted.gain, 0.20 * lift, 0.07); to(braked.gain, 0.42 * brake, 0.05); to(second.gain, 0.16 * push + 0.06 * lift + 0.04 * brake, 0.05); to(twin.by.gain, 0.9966 - 0.010 * Math.abs(clamp(turn, -1, 1)), 0.12);
        to(grain.gain, 3.2 * push * push, 0.05);
        to(open.frequency, brake > 0.05 ? mix(620, 1500, w) : mix(1500, 2400, w) + push * mix(300, 800, w), 0.06); to(whine.gain, going * (0.095 + 0.165 * Math.min(1, w) ** 0.8) * (flying ? 1.15 : 1), 0.05);
        to(weight.gain, going * (0.032 + 0.062 * push + 0.02 * brake) * mix(1, 0.8, v), rise); to(weightTone.frequency, 320 + 260 * w, 0.06); to(shake.gain, (0.24 * push + 0.20 * push * push * v) * soft(w / 0.2), 0.06); to(shakeTone.frequency, 95 + 75 * v, 0.1);
        const m = going * (0.012 + 0.05 * push + 0.022 * brake) * (0.4 + 0.6 * w); to(mesh.gain, m, 0.04); to(meshTone.frequency, 800 + 900 * w, 0.08);
        to(inverter.gain, 0.016 * clamp(ready) * push * (1 - soft(w / 0.62)), 0.05);
        to(hums.gain, 0.028 * (1 + 0.2 * push) * clamp(ready) * (1 - 0.85 * soft(v / 0.25)), 0.15); to(hum.frequency, 42 + 76 * clamp(ready), 0.12); // (the foot does not move this note: a hum that rises with every tap at a standstill would be an idling machine)
        // the ground
        const under = typeof surface === 'string' ? { [surface]: 1 } : surface || NONE; let rough = 0, gravel = 0; for (const k in under) { const s = SURFACES[k]; if (s) { rough += clamp(under[k]) * s.rough; gravel += clamp(under[k]) * s.loose; } } rough = clamp(rough); gravel = clamp(gravel);
        const touch = flying ? 0.06 : 1; to(road.gain, touch * (0.30 * v + 0.34 * rough * Math.min(1, 2.2 * v)), 0.05); to(roll.frequency, mix(180 + 620 * v, 240 + 420 * v, rough), 0.08); to(tread.frequency, mix(430 + 480 * v, 300 + 200 * v, rough), 0.08); to(stir.gain, 0.16 + 0.5 * rough, 0.08); to(joints.gain, touch * 0.28 * v * (0.6 + 0.4 * v) * (1 + rough), 0.06); to(loose.gain, touch * (0.02 * v + 0.55 * gravel * Math.min(1, 2.5 * v)), 0.05);
        const slips = typeof slip === 'number' ? [slip, slip] : [slip?.front || 0, slip?.rear || 0];
        for (const [k, one] of [front, rear].entries()) { const s = flying ? 0 : clamp(slips[k]) * (1 - 0.8 * rough) * soft(Math.max(v, k ? w : 0) / 0.1), cry = soft((s - 0.3) / 0.6), h = one.base * (0.84 + 0.13 * v + 0.12 * s); to(one.scrub.gain, 0.42 * s ** 1.4, 0.035); to(one.body.frequency, h, 0.05); to(one.sing.gain, 0.13 * cry, 0.045); to(one.voice.frequency, h, 0.05); to(one.ring.frequency, 1.1 * h, 0.05); }
        // the wind, the brakes, the kerb
        const calm = 1 - 0.45 * clamp(tow); to(wind.gain, 0.34 * quick * calm, 0.09); to(windTone.frequency, 170 + 560 * v, 0.1); to(air.gain, 0.13 * quick * v * calm, 0.09); to(airTone.frequency, 750 + 950 * v, 0.1);
        const rub = brake * soft(v / 0.12); to(pads.gain, 0.085 * rub, 0.04); to(judder.gain, 0.17 * rub, 0.06); to(padTone.frequency, 620 + 1250 * v, 0.05); to(disc.gain, 0.06 * rub * (0.35 + 0.65 * v), 0.045);
        const k = flying ? 0 : clamp(kerb) * soft(v / 0.08); to(tooth.frequency, Math.max(2, v * DRIVE.top / DRIVE.kerb), 0.03); to(kerbBody.gain, 0.13 * k, 0.012); to(kerbs.gain, 0.9 * k, 0.012); to(knocks.gain, 0.16 * k, 0.012);
        for (const [i, one] of beside.entries()) {
          const r = rivals?.[i]; if (!r || !(r.near > 0.004)) { to(one.loud.gain, 0, 0.09); continue; }
          const rv = clamp(Math.abs(r.speed ?? speed) / top, 0, 1.15), near = clamp(r.near), p = clamp(r.push ?? 0.7); to(one.o.frequency, turnsAt(rv) * (r.bend || 1) * (i % 2 ? 1.013 : 0.989), 0.03); to(one.whine.gain, (0.10 + 0.24 * p) * (0.35 + 0.65 * rv), 0.05); to(one.n.gain, 1.5 * rv ** 1.3, 0.06); to(one.noise.frequency, 330 + 520 * rv * (r.bend || 1), 0.06); to(one.tone.frequency, 420 + 2100 * near ** 0.8, 0.05); to(one.loud.gain, 0.75 * near, 0.05); to(one.pan.pan, clamp(r.side || 0, -1, 1) * 0.85, 0.04);
        }
      },
      stop() { clearTimeout(resting); for (const s of running) { try { s.stop(); } catch { /* it had not begun */ } s.disconnect(); } alive.disconnect(); },
    };
  };
}

// What the cars beside sound like from where one listens. cars: [{ x, y, z, vx, vz, speed, push }] without one's own; ear: { x, y, z }; right: { x, z } the way to the right (length 1);
// moving: { x, z } the ear's own speed. The nearest `most` of them, as set() wants them. bend: the pitch rises while they come nearer and falls as they pass (sound at 343 m/s).
export function hearRivals(cars, ear, right, moving, { most = 2, far = 70, size = 5.5, list = [] } = {}) {
  list.length = 0;
  for (const c of cars) { const dx = c.x - ear.x, dy = (c.y || 0) - (ear.y || 0), dz = c.z - ear.z, d = Math.hypot(dx, dy, dz); if (d > far) continue; const u = 1 / Math.max(1, d), closing = (moving.x * dx + moving.z * dz) * u, leaving = ((c.vx || 0) * dx + (c.vz || 0) * dz) * u; list.push({ d, near: 1 / (1 + (d / size) ** 1.6) * (1 - soft((d - 0.75 * far) / (0.25 * far))), side: clamp((dx * right.x + dz * right.z) / Math.max(2, d), -1, 1), speed: c.speed ?? Math.hypot(c.vx || 0, c.vz || 0), push: c.push ?? 0.7, bend: clamp((343 + closing) / (343 + leaving), 0.75, 1.33) }); }
  list.sort((a, b) => a.d - b.d); list.length = Math.min(most, list.length); return list;
}

// ---- short words, for audio.cues(CUES); none of them takes the place of one of the frame's ----
export const CUES = {
  // the drive is switched on: a small relay, then the two large ones. (The hum that rises after it is the voice's own: `ready` from 0 to 1)
  contactor(s, { gain, delay }) { s.noise({ seconds: 0.008, gain: 0.16 * gain, freq: 3000, q: 1.2, attack: 0.0006, delay }); for (const [at, f, g] of [[0.17, 118, 1], [0.31, 104, 0.9]]) { s.noise({ seconds: 0.014, gain: 0.30 * g * gain, freq: 1900, q: 0.9, attack: 0.0007, delay: delay + at }); s.tone({ freq: f * 1.5, to: f * 0.8, seconds: 0.09, gain: 0.26 * g * gain, attack: 0.0015, delay: delay + at }); s.tone({ freq: f * 5.3, to: f * 4.6, seconds: 0.05, gain: 0.06 * g * gain, attack: 0.001, delay: delay + at }); } },
  // a cone: hollow plastic, then it tumbles
  cone(s, { gain, rate, delay }) { s.noise({ seconds: 0.035, gain: 0.28 * gain, freq: 1100 * rate, q: 0.8, attack: 0.0008, delay }); s.tone({ freq: 245 * rate, to: 128 * rate, seconds: 0.12, gain: 0.26 * gain, attack: 0.0015, delay }); s.tone({ freq: 520 * rate, to: 350 * rate, seconds: 0.05, gain: 0.10 * gain, attack: 0.001, delay }); for (const [at, g, r] of [[0.15, 0.42, 1.18], [0.27, 0.24, 1.32], [0.36, 0.13, 1.45]]) { s.noise({ seconds: 0.022, gain: 0.30 * g * gain, freq: 1300 * rate * r, q: 0.9, attack: 0.001, delay: delay + at }); s.tone({ freq: 230 * rate * r, to: 160 * rate * r, seconds: 0.05, gain: 0.26 * g * gain, attack: 0.0015, delay: delay + at }); } },
  // a stone against the floor
  stone(s, { gain, rate, delay }) { s.noise({ seconds: 0.010, gain: 0.30 * gain, freq: 2100 * rate, q: 1.4, attack: 0.0005, delay }); s.tone({ freq: 760 * rate, to: 590 * rate, seconds: 0.045, gain: 0.11 * gain, attack: 0.0007, delay }); s.tone({ freq: 215 * rate, to: 170 * rate, seconds: 0.06, gain: 0.14 * gain, attack: 0.001, delay }); },
  // the frame takes a blow: a bump, a landing, a wheel against a wheel
  knock(s, { gain, rate, delay }) { s.tone({ freq: 132 * rate, to: 58, seconds: 0.17, gain: 0.31 * gain, attack: 0.0015, delay }); s.tone({ freq: 410 * rate, to: 330 * rate, seconds: 0.07, gain: 0.10 * gain, attack: 0.001, delay }); s.noise({ seconds: 0.045, gain: 0.23 * gain, freq: 780 * rate, q: 0.7, attack: 0.001, delay }); s.noise({ seconds: 0.09, gain: 0.08 * gain, freq: 1900, q: 1.1, attack: 0.002, delay: delay + 0.035 }); },
  // along a wall or a rail
  scrape(s, { gain, rate, delay }) { s.tone({ freq: 96, to: 42, seconds: 0.24, gain: 0.27 * gain, attack: 0.0015, delay }); s.noise({ seconds: 0.10, gain: 0.25 * gain, freq: 520 * rate, q: 0.6, attack: 0.001, delay }); s.noise({ seconds: 0.42, gain: 0.18 * gain, freq: 1650 * rate, q: 1.3, attack: 0.012, delay }); s.noise({ seconds: 0.30, gain: 0.14 * gain, freq: 830 * rate, q: 2.4, attack: 0.02, delay }); },
  // something close goes by: a post, a gate, a car one overtakes
  pass(s, { gain, rate, delay }) { s.noise({ seconds: 0.26, gain: 0.26 * gain, freq: 620 * rate, q: 0.7, attack: 0.07, delay }); s.noise({ seconds: 0.16, gain: 0.10 * gain, freq: 1700 * rate, q: 0.8, attack: 0.05, delay }); },
};
