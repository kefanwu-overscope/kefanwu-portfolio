// How the module opens and closes, and how fast the fans turn. Offsets are millimetres in the CAD's axes. The second half is the
// first half run backwards, sample for sample, and the last pose is the first one: the page can scrub either way and loop.
export const CAMERA = [0.36, -0.84, 0.40]; // from the model towards the viewer, package axes: the cover's view
export const SAMPLES = 121, DURATION = 8, HOLD = [0.46, 0.54];
// Each step: when it runs (0 = closed, 1 = open) and how far it carries the group. Steps of a group add up.
const STEPS = {
  strapScrews: [{ at: [0, 0.14], by: [0, 0, 24] }],
  loop: [{ at: [0.08, 0.40], by: [0, 76, 0] }, { at: [0.12, 0.24], by: [-6, 0, 5] }, { at: [0.32, 0.70], by: [132, 0, 0] }],
  cover: [{ at: [0.38, 0.95], by: [0, 178, 0] }],
  ring: [{ at: [0.42, 0.97], by: [0, 160, 0] }],
  base: [{ at: [0.44, 0.98], by: [0, 123, 0] }],
  peltier: [{ at: [0.50, 1], by: [0, 75, 0] }],
  heatsink: [{ at: [0.54, 1], by: [0, 60, 0] }],
  outlet: [{ at: [0.20, 0.70], by: [-44, 0, 0] }],
  coldFan: [{ at: [0.24, 0.74], by: [0, -42, 0] }],
  radiatorFans: [{ at: [0.28, 0.80], by: [-26, 0, 0] }],
};
export const GROUPS = ['fixed', 'divider', ...Object.keys(STEPS)];
const ease = (t) => { const x = Math.min(1, Math.max(0, t)); return x * x * x * (x * (6 * x - 15) + 10); };
const opening = (p) => Math.min(1, Math.min(p, 1 - p) / HOLD[0]);
// Where a group is at progress p (0 to 1). The strap's screws, once out, go with the pump they held.
export function offset(group, p) {
  const q = opening(p), out = [0, 0, 0];
  for (const { at: [a, b], by } of [...(STEPS[group] || []), ...(group === 'strapScrews' ? STEPS.loop : [])]) { const k = ease((q - a) / (b - a)); for (let i = 0; i < 3; i++) out[i] += by[i] * k; }
  return out;
}
export const moves = (group) => !!STEPS[group];
// The rotors turn evenly, four whole turns in the eight seconds (12 degrees a sample): shown slowly, not at their real speed.
export const TURNS = 4;
export const rotorAngle = (p) => p * TURNS * 2 * Math.PI;
