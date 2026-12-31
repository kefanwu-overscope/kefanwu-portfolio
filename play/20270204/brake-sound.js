// What one hears in HOT LAP: the voice the three races share (race-motor.js: the electric drive, tyres, wind, pads, kerb and ground), told what this lap does,
// and the few words this play needs. The pitch belongs to the speed at true size, the one the dial shows.
import { CUES as WORDS, motor } from './race-motor.js';
import { DIAL_MOST } from './brake-core.js';
import { HALF, KERB } from './brake-course.js';
import { LARGER } from './race-course.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), { contactor, cone, knock, pass } = WORDS;
export const CUES = {
  contactor, cone, knock, pass,
  // a soft hiss that dies away: the disc asks for a rest
  sizzle(s, { gain, delay }) { s.noise({ seconds: 0.9, gain: 0.12 * gain, filter: 'highpass', freq: 3200, q: 0.4, attack: 0.05, delay }); s.tone({ freq: 210, to: 150, seconds: 0.3, gain: 0.26 * gain, attack: 0.01, delay }); },
};
export const TOP = DIAL_MOST / 3.6 * LARGER; // m/s of the drawing at which the dial would show its end
export const driving = motor({ top: TOP, rivals: 0 });

// What the wheels stand on, for set(): s metres along the lap, across to the left of the middle. The outer wheels run WHEELS beside the car's middle.
const WHEELS = 0.62;
export function ground(field, s, across, to = { kerb: 0, surface: { grass: 0, gravel: 0 } }) {
  const side = Math.sign(across) || 1, on = (list) => list.some((one) => one.side === side && s > one.from && s < one.to), out = Math.abs(across) + WHEELS - HALF, kerbed = out > 0 && on(field.kerbs), over = out - (kerbed ? KERB : 0);
  to.kerb = kerbed ? clamp(out / 0.3) * clamp(1 - (out - KERB - 2 * WHEELS) / 0.3) : 0; const loose = clamp(over / (2 * WHEELS)), stones = loose && field.gravel.some((one) => one.side === side && s > one.from && s < one.to && Math.abs(across) + WHEELS > one.inner);
  to.surface.gravel = stones ? loose : 0; to.surface.grass = stones ? 0 : loose; return to;
}
