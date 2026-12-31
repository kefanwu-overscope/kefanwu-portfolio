// What one hears in HEAVY DUTY (aura): the electric drive the arcade's races share (race-motor.js), quieter and lower, and this game's own words: a load set down, wood and steel that knock, a load that goes, the roller door's
// motor, the horn of a truck without a driver, a near miss. All of it is made on the spot; nothing is recorded, nothing measured on the real robot.
import { CUES as WORDS, motor } from './race-motor.js';

export const TOP = 9.5; // m/s at which the shared drive would sing at its highest: the robot never gets there, so it stays low
export const driving = motor({ top: TOP, rivals: 0 });
const { contactor, cone, pass } = WORDS;
export const CUES = {
  contactor, cone, pass,
  // a load comes down on the deck: a heavy, dull blow and a short rattle of the chain
  down(sound, { gain = 1, rate = 1, delay = 0 } = {}) { sound.tone({ freq: 92 * rate, to: 46 * rate, seconds: 0.24, gain: 0.42 * gain, type: 'sine', attack: 0.003, delay }); sound.noise({ seconds: 0.07, gain: 0.30 * gain, filter: 'lowpass', freq: 900 * rate, q: 0.7, delay }); for (let k = 0; k < 5; k++) sound.noise({ seconds: 0.025, gain: 0.07 * gain, filter: 'bandpass', freq: 3100 + 400 * (k % 3), q: 4, delay: delay + 0.05 + 0.045 * k }); },
  // the hoist's motor while it lowers or lifts
  hoist(sound, { gain = 1, rate = 1, delay = 0 } = {}) { sound.tone({ freq: 196 * rate, to: 233 * rate, seconds: 0.62, gain: 0.05 * gain, type: 'sawtooth', attack: 0.05, delay }); sound.noise({ seconds: 0.62, gain: 0.05 * gain, filter: 'bandpass', freq: 1500 * rate, q: 1.2, attack: 0.05, delay }); },
  // run into something: a dull knock, harder with the pace
  knock(sound, { gain = 1, rate = 1, delay = 0 } = {}) { sound.noise({ seconds: 0.06, gain: 0.42 * gain, filter: 'lowpass', freq: 1500 * rate, q: 0.8, delay }); sound.tone({ freq: 150 * rate, to: 64 * rate, seconds: 0.16, gain: 0.40 * gain, type: 'triangle', attack: 0.002, delay }); },
  // it goes: three blows that end on the floor
  spill(sound, { gain = 1, rate = 1, delay = 0 } = {}) { for (const [at, much, low] of [[0.30, 0.6, 1.2], [0.52, 1, 1], [0.70, 0.45, 1.3], [0.86, 0.22, 1.5]]) { sound.noise({ seconds: 0.10, gain: 0.44 * gain * much, filter: 'lowpass', freq: 1700 * rate * low, q: 0.7, delay: delay + at }); sound.tone({ freq: 130 * rate * low, to: 48 * rate, seconds: 0.22, gain: 0.40 * gain * much, type: 'triangle', attack: 0.002, delay: delay + at }); } },
  // set down where it belongs: three rising notes and the last one stays
  brought(sound, { gain = 1, rate = 1, delay = 0 } = {}) { for (const [k, freq] of [392, 523, 659, 784].entries()) { sound.tone({ freq: freq * rate, seconds: k === 3 ? 0.34 : 0.13, gain: 0.15 * gain, type: 'triangle', attack: 0.004, delay: delay + 0.08 * k }); sound.tone({ freq: 2 * freq * rate, seconds: 0.10, gain: 0.035 * gain, type: 'sine', attack: 0.004, delay: delay + 0.08 * k }); } },
  // a trick: two quick notes, higher with every one in the chain
  trick(sound, { gain = 1, rate = 1, delay = 0 } = {}) { sound.noise({ seconds: 0.10, gain: 0.12 * gain, filter: 'bandpass', freq: 1500 * rate, q: 0.8, attack: 0.02, delay }); for (const [at, freq] of [[0, 659], [0.07, 988]]) sound.tone({ freq: freq * rate, seconds: 0.10, gain: 0.12 * gain, type: 'triangle', attack: 0.003, delay: delay + at }); },
  caught(sound, { gain = 1, rate = 1, delay = 0 } = {}) { for (const [at, freq] of [[0, 440], [0.06, 659], [0.12, 880], [0.18, 1318]]) sound.tone({ freq: freq * rate, seconds: 0.12, gain: 0.13 * gain, type: 'triangle', attack: 0.003, delay: delay + at }); },
  // two horns of a truck without a driver
  horn(sound, { gain = 1, rate = 1, delay = 0 } = {}) { for (const at of [0, 0.17]) for (const freq of [622, 740]) sound.tone({ freq: freq * rate, seconds: 0.10, gain: 0.07 * gain, type: 'square', attack: 0.004, delay: delay + at }); },
  // steel tubes that creep, a tall load that works on its feet
  creak(sound, { gain = 1, rate = 1, delay = 0 } = {}) { sound.noise({ seconds: 0.16, gain: 0.16 * gain, filter: 'bandpass', freq: 640 * rate, q: 7, attack: 0.03, delay }); sound.tone({ freq: 210 * rate, to: 172 * rate, seconds: 0.18, gain: 0.05 * gain, type: 'sawtooth', attack: 0.03, delay }); },
  land(sound, { gain = 1, rate = 1, delay = 0 } = {}) { sound.tone({ freq: 118 * rate, to: 50 * rate, seconds: 0.2, gain: 0.42 * gain, type: 'sine', attack: 0.002, delay }); sound.noise({ seconds: 0.09, gain: 0.30 * gain, filter: 'lowpass', freq: 1100 * rate, q: 0.7, delay }); },
  tick(sound, { gain = 1, rate = 1, delay = 0 } = {}) { sound.tone({ freq: 1245 * rate, seconds: 0.05, gain: 0.10 * gain, type: 'square', attack: 0.002, delay }); },
  late(sound, { gain = 1, rate = 1, delay = 0 } = {}) { for (const [k, freq] of [392, 330, 262].entries()) sound.tone({ freq: freq * rate, seconds: 0.26, gain: 0.15 * gain, type: 'triangle', attack: 0.006, delay: delay + 0.17 * k }); },
};
