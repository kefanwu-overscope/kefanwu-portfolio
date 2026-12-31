// What one hears in CONE RUSH: the voice the three races share (race-motor.js: the electric drive, tyres, wind, pads, kerb and ground) and the few words of this game: the free play's steel on
// steel, a gate, a cone passed closely. The drive's pitch belongs to the speed at the course's true size, the one the dial shows. tools/studio-play-20270119/steering.md
import { CUES as WORDS, motor } from './race-motor.js';
import { DRAWN, SHOWN_MOST } from './steering-core.js';

const { contactor, cone, pass } = WORDS;
export const TOP = SHOWN_MOST / 3.6 * DRAWN; // m/s of the drawing at which the dial shows its end
export const driving = motor({ top: TOP, rivals: 0 });
export const CUES = {
  contactor, cone, pass,
  // the gap closes: steel on steel, small for 1 degree, a clack for 10
  gap(sound, { gain = 1, rate = 1, delay = 0 } = {}) { sound.noise({ seconds: 0.03, gain: 0.30 * gain, filter: 'bandpass', freq: 2300 * rate, q: 1.1, delay }); sound.tone({ freq: 410 * rate, to: 300 * rate, seconds: 0.05, gain: 0.20 * gain, type: 'triangle', delay }); },
  // the free play changes. It opens: two heavy blows, the second one lower, and the joint rattles on; it closes: a rattle that ends in one tight, high blow
  opens(sound, { gain = 1, rate = 1, delay = 0 } = {}) {
    for (const [at, low, much] of [[0, 1, 1], [0.085, 0.72, 0.9], [0.20, 0.86, 0.34], [0.29, 0.8, 0.24], [0.37, 0.84, 0.15]]) { sound.noise({ seconds: 0.05, gain: 0.46 * gain * much, filter: 'bandpass', freq: 1750 * rate * low, q: 1.3, delay: delay + at }); sound.tone({ freq: 330 * rate * low, to: 190 * rate * low, seconds: 0.10, gain: 0.34 * gain * much, type: 'triangle', delay: delay + at }); sound.tone({ freq: 1270 * rate * low, to: 1180 * rate * low, seconds: 0.16, gain: 0.07 * gain * much, type: 'sine', delay: delay + at }); }
    sound.tone({ freq: 96 * rate, to: 52 * rate, seconds: 0.26, gain: 0.42 * gain, type: 'sine', attack: 0.004, delay });
  },
  closes(sound, { gain = 1, rate = 1, delay = 0 } = {}) {
    for (const [at, much] of [[0, 0.22], [0.06, 0.34]]) sound.noise({ seconds: 0.03, gain: 0.4 * gain * much, filter: 'bandpass', freq: 2500 * rate, q: 1.2, delay: delay + at });
    sound.noise({ seconds: 0.045, gain: 0.44 * gain, filter: 'bandpass', freq: 2900 * rate, q: 1.5, delay: delay + 0.12 }); sound.tone({ freq: 620 * rate, to: 540 * rate, seconds: 0.09, gain: 0.30 * gain, type: 'triangle', delay: delay + 0.12 }); sound.tone({ freq: 1860 * rate, seconds: 0.22, gain: 0.08 * gain, type: 'sine', delay: delay + 0.12 }); sound.tone({ freq: 130 * rate, to: 80 * rate, seconds: 0.14, gain: 0.34 * gain, type: 'sine', attack: 0.004, delay: delay + 0.12 });
  },
  gate(sound, { gain = 1, rate = 1, delay = 0 } = {}) { sound.tone({ freq: 523 * rate, seconds: 0.10, gain: 0.13 * gain, type: 'sine', attack: 0.004, delay }); sound.tone({ freq: 1046 * rate, seconds: 0.06, gain: 0.035 * gain, type: 'sine', attack: 0.003, delay }); },
  // a cone passed closely: the air between, and two quick bright notes
  close(sound, { gain = 1, rate = 1, delay = 0 } = {}) { sound.noise({ seconds: 0.12, gain: 0.20 * gain, filter: 'bandpass', freq: 1300 * rate, q: 0.7, attack: 0.02, delay }); for (const [at, freq] of [[0.02, 1318], [0.09, 1976]]) sound.tone({ freq: freq * rate, seconds: 0.09, gain: 0.10 * gain, type: 'triangle', attack: 0.003, delay: delay + at }); },
  // a lap is over: three rising notes
  line(sound, { gain = 1, rate = 1, delay = 0 } = {}) { for (const [k, freq] of [523, 784, 1046].entries()) { sound.tone({ freq: freq * rate, seconds: 0.16, gain: 0.15 * gain, type: 'triangle', attack: 0.004, delay: delay + 0.085 * k }); sound.tone({ freq: 2 * freq * rate, seconds: 0.10, gain: 0.04 * gain, type: 'sine', attack: 0.004, delay: delay + 0.085 * k }); } },
};
