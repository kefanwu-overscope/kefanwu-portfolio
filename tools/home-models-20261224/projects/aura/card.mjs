import { during } from '../../page/motion.mjs';

// The module comes apart round its housing, which never moves. Lengths are the module's own millimetres: u outboard, v to the robot's front, w up
// (tools/aura-20261223/README.md). clearance.mjs beside this file reads MOVES and CHAIN_GONE and walks the same poses.
const MM = 1 / 120, by = ([u, v, w], share) => [-u * MM * share, v * MM * share, w * MM * share];
export const STEERING_DRIVE = ['steering_sprocket', 'steering_chain', 'stepper', 'stepper_sprocket', 'idlers'];
export const MOTOR = ['motor_mount', 'drive_motor', 'motor_sprocket', 'slot_bolts'];
export const WHEEL = ['wheel', 'wheel_studs', 'wheel_nuts', 'drive_sprocket'];
// The drive chain joins the motor to the wheel and cannot leave along a line, so it fades first and nothing it runs on moves before it is gone.
// The steering chain stays on its sprockets: that whole drive lifts off as one.
export const CHAIN_GONE = [.02, .12];
export const MOVES = [
  [['axle'], [102, 0, 0], .06, .48],
  [MOTOR, [-82, 0, 0], .12, .68],
  [['top_mount'], [0, 0, 100], .13, .74],
  [['turntable'], [0, 0, 75], .155, .80],
  [STEERING_DRIVE, [0, 0, 50], .18, .86],
  [WHEEL, [0, 0, -62], .47, .93],
];
export default {
  frames: 150, fps: 60, mode: 'assembly',
  what: 'The module comes apart round its housing: the drive chain is taken off, the axle slides out, the motor leaves on its mount and the wheel drops; above, the steering drive lifts off with its chain and the turntable bearing opens over it.',
  pose(t, { pick }) {
    const gone = during(t, ...CHAIN_GONE);
    if (gone > 0) pick('group:drive_chain').fade(1 - gone);
    for (const [groups, way, from, to] of MOVES) { const share = during(t, from, to); if (share > 0) pick(groups.map((name) => `group:${name}`)).move(by(way, share)); }
  },
};
