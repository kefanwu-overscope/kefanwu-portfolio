import { degrees, during } from '../../page/motion.mjs';

// One braking. The disc turns; the caliper's near half goes pale so that its pad is seen; the pads squeeze, the disc slows and warms in colour;
// they let go, it cools and comes to a stand. No numbers: the colours are the tour's own scale (project-model-tour-brake-heat-20261223.js), how warm
// and how fast is schematic. clearance.mjs beside this file reads the same poses.
export const MM = 0.0146981627, MIDDLE = [0, 0, 1.425];         // units a millimetre, and the middle of the disc on its axle (x)
export const AIR = 6, GAP = 0.865;                               // mm: how far each half of the caliper stands out, and the pad's own way to the face
export const NEAR = ['caliper_outboard', 'pad_outboard_backing', 'pad_outboard_lining', 'piston_outboard'], FAR = ['caliper_inboard', 'bleed_screw', 'caliper_screws', 'pad_pins', 'pad_inboard_backing', 'pad_inboard_lining', 'piston_inboard'];
export const PRESS_NEAR = NEAR.slice(1), PRESS_FAR = FAR.slice(4), PALE = ['caliper_outboard', 'caliper_screws'];
export const DISC = ['rotor', 'hub', 'pins', 'clips'];           // groups that turn together

const clamp = (v) => Math.max(0, Math.min(1, v)), soft = (t, a, b) => { const u = clamp((t - a) / (b - a)); return u * u * (3 - 2 * u); };
// The disc's pace, as a share of its quickest: up to speed, slowed by the pads, then out. Its angle is the area under it.
const pace = (t) => soft(t, 0, .16) * (1 - .62 * soft(t, .30, .58)) * (1 - soft(t, .70, .97));
const N = 600, area = [0]; for (let i = 0; i < N; i++) area.push(area[i] + (pace(i / N) + pace((i + 1) / N)) / 2 / N);
const TURN = 60;                                                 // degrees, a sixth of a turn: it rests as it began
export const angleAt = (t) => { const x = clamp(t) * N, i = Math.min(N - 1, Math.floor(x)); return TURN * (area[i] + (area[i + 1] - area[i]) * (x - i)) / area[N]; };
export const openAt = (t) => during(t, .03, .24) - during(t, .74, .96);
export const pressAt = (t) => during(t, .26, .36) - during(t, .60, .70);
const warmAt = (t) => soft(t, .32, .60) * (1 - soft(t, .64, .97));
// (cool metal is bare; warm goes through pale rose to crimson, the tour's colours of the working range)
const RAMP = ['#cbd6d9', '#e6d7d2', '#e6b1a9', '#da7b7a', '#c54c60'], colour = (u) => { const x = clamp(u) * (RAMP.length - 1), i = Math.min(RAMP.length - 2, Math.floor(x)), at = (hex, k) => parseInt(hex.slice(k, k + 2), 16); return `#${[1, 3, 5].map((k) => Math.round(at(RAMP[i], k) + (at(RAMP[i + 1], k) - at(RAMP[i], k)) * (x - i)).toString(16).padStart(2, '0')).join('')}`; };
const LIGHT = { rotor_face_outboard: .74, rotor_face_inboard: .74, rotor_cut_edge: .5, rotor_hole_walls: .5 };

const names = (list) => list.map((name) => `name:${name}`);
export default {
  frames: 150, fps: 60, mode: 'assembly',
  what: 'One braking: the disc turns, the pads squeeze it, it slows and warms in colour; they let go and it cools and comes to rest.',
  pose(t, { pick }) {
    if (t <= 0) return;
    const open = openAt(t), press = pressAt(t), warm = warmAt(t), out = AIR * open * MM, way = (GAP + AIR * open) * press * MM;
    pick(DISC.map((group) => `group:${group}`)).turn([1, 0, 0], -degrees(angleAt(t)), MIDDLE);
    pick(names(NEAR)).move([out, 0, 0]); pick(names(FAR)).move([-out, 0, 0]);
    pick(names(PRESS_NEAR)).move([-way, 0, 0]); pick(names(PRESS_FAR)).move([way, 0, 0]);
    if (open > 0 && open < 1.001) pick(names(PALE)).fade(1 - .74 * open);
    if (warm > 0) for (const [name, light] of Object.entries(LIGHT)) pick(`name:${name}`).tint(colour(warm), Math.min(1, 1.6 * warm), light);
  },
};
