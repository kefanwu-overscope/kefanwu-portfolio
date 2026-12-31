// What FULL THROTTLE (drive) sounds like. The car's own voice, tyres, wind, kerb and ground, and the two nearest rivals are the races' shared electric drive
// (race-motor.js, told by this car's own wheels, pedals and tyres); here are the words for what happens in a race. No recording. tools/studio-play-20270119/drive.md, "Sound"
import { CUES, hearRivals, motor } from './race-motor.js';
import { CAR, TOP } from './drive-car.js';

export { hearRivals };
const { contactor, cone, stone, knock, scrape, pass } = CUES, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), most = (list, from, to) => { let m = 0; for (let k = from; k < to; k++) m = Math.max(m, list[k]); return m; };
const LOOSE = { kerb: 0, grass: 1, gravel: 1 }; // (a kerb is told by itself)

// The car as the rules know it -> what the shared voice wants. foot: the pedal while the race still waits (the wheels do not turn, the drive hums); ready: 0 to 1, the drive is switched on.
export function heard(car, { waiting = false, foot = 0, ready = 1 } = {}) {
  const { slips, under, on } = car, surface = {}; for (const one of under) if (LOOSE[one]) surface[one] = (surface[one] || 0) + 0.5;
  // (a tyre begins to sing a little before it holds the most, so one hears the end coming: 0.8 of the most is where the voice's own cry begins)
  const sings = (s) => clamp((s - 0.45) / 0.75), flying = car.light > 0.9;
  return { speed: waiting ? 0 : Math.min(TOP, Math.abs(car.speed)), wheel: waiting ? 0 : car.motor * TOP, push: waiting ? 0.35 * foot : car.back ? 0.3 * car.throttle : pushOf(car), brake: waiting ? 0 : car.brake, slip: waiting ? 0 : { front: sings(most(slips, 0, 2)), rear: sings(most(slips, 2, 4)) }, turn: clamp(-car.ay / 20, -1, 1), surface, kerb: waiting ? 0 : on.filter((one) => one === 'kerb').length / 4, air: flying, tow: clamp(car.tow), ready };
}
// How hard the motor pushes, 0 to 1, of what it has to give at this speed: the foot, a moment late. (At the end of its speed it needs hardly any of it; there the foot counts, or full throttle would look like none.)
export function pushOf(car) {
  if (car.back || !(car.throttle > 0)) return 0; const turns = Math.abs(car.spinning[2] + car.spinning[3]) / 2, share = car.torque / Math.min(CAR.torque, CAR.power / Math.max(1, turns)), end = clamp((car.motor - 0.965) / 0.02); return clamp(share + (car.throttle - share) * end, 0, car.throttle);
}

export function createSound(audio) {
  const voice = audio.voice(motor({ top: TOP }));
  // short words: those of the shared drive, and the race's own. Names of the frame that sound like a machine in a hall ('clunk', 'bell', 'go', 'best', 'end') are given a racing voice here.
  const beep = (s, f, seconds, gain, delay, type = 'triangle') => { s.tone({ freq: f, seconds, gain, attack: 0.003, delay, type }); s.tone({ freq: f * 2, seconds: seconds * 0.7, gain: gain * 0.35, attack: 0.003, delay }); };
  audio.cues({
    contactor, cone, stone, knock, scrape, pass,
    bell(s, { gain, delay }) { beep(s, 440, 0.20, 0.42 * gain, delay); }, go(s, { gain, delay }) { beep(s, 880, 0.55, 0.46 * gain, delay); },
    clunk(s, { gain, delay }) { s.noise({ seconds: 0.10, gain: 0.30 * gain, freq: 700, q: 0.6, attack: 0.02, delay }); s.noise({ seconds: 0.30, gain: 0.22 * gain, freq: 2600, q: 0.5, attack: 0.12, delay: delay + 0.03 }); s.tone({ freq: 90, to: 150, seconds: 0.16, gain: 0.24 * gain, attack: 0.004, delay }); },
    best(s, { gain, delay }) { [523, 659, 784, 1047].forEach((f, k) => beep(s, f, k === 3 ? 0.8 : 0.16, 0.30 * gain, delay + 0.11 * k)); }, end(s, { gain, delay }) { [523, 784].forEach((f, k) => beep(s, f, 0.4 + 0.3 * k, 0.26 * gain, delay + 0.14 * k)); },
    hit(s, { gain, rate, delay }) { s.tone({ freq: 150 * rate, to: 48, seconds: 0.20, gain: 0.7 * gain, attack: 0.001, delay }); s.noise({ seconds: 0.09, gain: 0.65 * gain, freq: 1300 * rate, q: 0.6, attack: 0.001, delay }); s.noise({ seconds: 0.22, gain: 0.25 * gain, freq: 3300, q: 1.4, attack: 0.002, delay: delay + 0.015 }); },
    wall(s, { gain, delay }) { s.tone({ freq: 104, to: 36, seconds: 0.30, gain: 0.85 * gain, attack: 0.001, delay }); s.noise({ seconds: 0.5, gain: 0.42 * gain, freq: 1900, q: 0.8, attack: 0.004, delay }); s.noise({ seconds: 0.12, gain: 0.6 * gain, freq: 480, q: 0.6, attack: 0.001, delay }); },
    rub(s, { gain, delay }) { s.noise({ seconds: 0.18, gain: 0.26 * gain, freq: 640, q: 1.4, attack: 0.02, delay }); },
    skill(s, { gain, rate, delay }) { beep(s, 660 * rate, 0.09, 0.20 * gain, delay); beep(s, 990 * rate, 0.16, 0.20 * gain, delay + 0.06); },
    bank(s, { gain, delay }) { [784, 988, 1319].forEach((f, k) => beep(s, f, 0.14 + 0.08 * k, 0.20 * gain, delay + 0.065 * k)); },
    lost(s, { gain, delay }) { s.tone({ freq: 330, to: 150, seconds: 0.26, gain: 0.26 * gain, attack: 0.004, delay, type: 'triangle' }); },
    split(s, { gain, rate, delay }) { beep(s, 1175 * rate, 0.07, 0.14 * gain, delay); }, lap(s, { gain, rate, delay }) { beep(s, 784 * rate, 0.12, 0.24 * gain, delay); beep(s, 1175 * rate, 0.30, 0.24 * gain, delay + 0.10); },
    last(s, { gain, delay }) { for (const k of [0, 1]) beep(s, 988, 0.22, 0.28 * gain, delay + 0.24 * k); },
    whoosh(s, { gain, rate, delay }) { s.noise({ seconds: 0.42, gain: 0.44 * gain, freq: 700 * rate, q: 0.6, attack: 0.13, delay }); },
    wrong(s, { gain, delay }) { for (const k of [0, 1]) s.tone({ freq: 208, seconds: 0.16, gain: 0.30 * gain, attack: 0.003, delay: delay + 0.2 * k, type: 'triangle' }); },
    place(s, { gain, delay }) { beep(s, 523, 0.10, 0.22 * gain, delay); beep(s, 784, 0.22, 0.22 * gain, delay + 0.09); },
  });
  return voice;
}
