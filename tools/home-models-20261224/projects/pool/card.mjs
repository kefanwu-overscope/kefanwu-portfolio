import { during } from '../../page/motion.mjs';
import { FRONT, FULL, HOOK, MOTOR, PINION, PIVOT, REST, UNIT as U } from '../../../../pool-frame-20261229.js';
import { standing } from '../../../../pool-shapes-20261229.js';
import { mechanism, RESTING, RIG } from '../../../../project-model-tour-pool-rig-20261229.js';

// One shot: the motor pulls the cue back against the tubing, the trigger lifts the hook, the cue shoots forward; the motor brings the rack forward until
// the hook catches the cue again. The mechanism is the tour's own (the rig's), so that the hook rides over the cue's bar here as there.
const LET_GO = 0.47, HOME = 0.92, CAUGHT = 0.955, LOW = REST.rack - 2.2, UNDER = FRONT - HOOK; // UNDER: the rack where its hook's back lies on the bar of the cue standing right forward
const back = (v) => { const u = Math.min(1, Math.max(0, v)); return u < 0.4 ? 0.7 * during(u, 0, 0.4) : 0.7 + 0.3 * (1.5 * ((u - 0.4) / 0.6) - 0.5 * ((u - 0.4) / 0.6) ** 3); }; // quick to the cue's bar, slowly over it
const mix = (a, b, u) => a + (b - a) * u, clamp01 = (v) => Math.min(1, Math.max(0, v));
export const channelsAt = (t) => {
  const rack = t < 0.54 ? mix(REST.rack, FULL.rack, during(t, 0.03, 0.38)) : t < HOME ? mix(FULL.rack, LOW, back((t - 0.54) / (HOME - 0.54))) : t < CAUGHT ? mix(LOW, UNDER, during(t, HOME, CAUGHT)) : mix(UNDER, REST.rack, during(t, CAUGHT, 0.99));
  return { ...RESTING, rack, held: t <= LET_GO || t >= CAUGHT ? 1 : 0, cue: mix(FULL.rack + HOOK, FRONT, clamp01((t - LET_GO) / 0.04) ** 2), lift: during(t, 0.40, LET_GO) * (1 - during(t, 0.53, 0.6)) };
};
const RESTS = mechanism(RESTING);
export default {
  frames: 150, fps: 60, mode: 'assembly',
  what: 'One shot: the motor pulls the cue back, the trigger lets it go and it shoots forward; the rack comes forward and catches the cue again.',
  pose(t, { pick }) {
    if (t <= 0 || t >= 1) return;
    const m = mechanism(channelsAt(t)), by = (group) => { const a = standing(group, m), b = standing(group, RESTS); return { shift: a.shift.map((v, k) => (v - b.shift[k]) * U), turn: a.turn - b.turn }; };
    for (const group of ['rack', 'cue', 'trigger']) pick(`group:${group}`).move(by(group).shift);
    const latch = by('latches'); pick('group:latches').turn([0, 1, 0], latch.turn, [(PIVOT[0] + REST.rack) * U, 0, PIVOT[1] * U]).move(latch.shift);
    pick('group:pinion').turn([0, 1, 0], by('pinion').turn, [PINION.x * U, 0, PINION.z * U]);
    pick('group:motor_turns').turn([0, 1, 0], by('motor_turns').turn, [MOTOR.x * U, 0, MOTOR.z * U]);
    for (const name of ['chain', 'tube_0', 'tube_1']) pick(`name:${name}`).write((position, normal, rest) => { RIG.reshape[name].write({ state: m, channels: RESTING }, position, rest, normal); });
  },
};
