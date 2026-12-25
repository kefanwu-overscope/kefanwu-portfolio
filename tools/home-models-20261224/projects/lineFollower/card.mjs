import { degrees, during } from '../../page/motion.mjs';

// The car's ballast wing comes off and the light car's wheels race; it goes back on, and they roll on and come to rest. Everything else stands
// still. Schematic: how much the wheels slipped was never measured. Lengths are the package's own; its axle is at AXLE, square to the car's side.
export const MM = 2.100135326 / 144, AXLE = [0, 52.7 * MM, 16.97 * MM], LIFT = 15;
export const liftAt = (t) => LIFT * (during(t, 0.04, 0.3) - during(t, 0.56, 0.82));
export const angleAt = (t) => 720 * during(t, 0.12, 0.98);
export default {
  frames: 150, fps: 60, mode: 'assembly',
  what: 'The ballast wing lifts off and the wheels race; it comes back down and they roll to rest.',
  pose(t, { pick }) {
    if (t <= 0) return;
    pick('group:wing').move([0, Math.min(0.3, liftAt(t)) * MM, liftAt(t) * MM]);
    pick(['group:wheel_left', 'group:wheel_right']).turn([1, 0, 0], degrees(angleAt(t)), AXLE);
  },
};
