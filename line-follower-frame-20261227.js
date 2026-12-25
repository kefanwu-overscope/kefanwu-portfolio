// The line follower's own frame and sizes (2026-12-27), shared by the package's builder (tools/line-follower-20261227/), the tour's rig and
// its live pictures. Lengths are millimetres. The car's frame: origin on the rear axle, between the wheels; x to the car's left (to the right
// in a picture taken from its front), y backwards, z up. The model stands with its front towards the viewer.
export const UNIT = 2.100135326 / 144; // model units to a millimetre
export const RADIUS = 16.97; // a wheel's
export const CASTER = Object.freeze([0, -107.3, -19]); // where the ball touches the floor
export const LEAN = Math.asin((19 - RADIUS) / 107.3); // the CAD leans the car by this much; on its floor it stands level on wheels and ball
export const MIDDLE = 52.7; // how far the axle stands behind the model's middle
export const TRACK = 129; // between the two tyres' middles
// The fourteen sensors, from the car's far left (0) to its far right (13): two boards of seven, 8 mm apart.
export const PITCH = 8;
export const SENSORS = Object.freeze([...Array.from({ length: 7 }, (unused, i) => 67.5 - PITCH * i), ...Array.from({ length: 7 }, (unused, i) => -19.5 - PITCH * i)].map((x) => Object.freeze([x, -143.5, -13])));
export const TAPE = 20; // the tape's width beside the car in the film of the lap
// The switch: where the arch's round hole begins behind it (its axis runs forwards), what the lever turns about, how far it leans up (on) or down (off), and
// the lead from its upper contact to the breadboard.
export const SWITCH = Object.freeze({ hole: [-0.5, -110.3, 2.2], pivot: [-0.5, -117, 2.2], tilt: 13 * Math.PI / 180, lead: [[-0.5, -98.6, 6.6], [1.5, -99.2, 10.6], [6.5, -102.5, 11], [9, -110, 6], [9.5, -122, 2.6], [9, -136, 3.4], [9.4, -144.6, 9.4], [9.3, -149.9, 8.2], [9.3, -150.4, 3]] });
// Every jumper is a tube of the same number of rings and sides, so that it can be laid from its start to its end.
export const WIRE = Object.freeze({ rings: 26, sides: 6, corners: 26 * 6 + 12 });
// The seven bars of the scale's digits, as lit for each figure: top, upper right, lower right, bottom, lower left, upper left, middle.
export const SEGMENTS = Object.freeze(['1111110', '0110000', '1101101', '1111001', '0110011', '1011011', '1011111', '1110000', '1111111', '1111011']);
export const SCALE_TOP = 22; // the scale's plate over the floor
// Printing: how far above its bed each printed part begins and ends, in the part's own numbers.
export const WING = Object.freeze({ from: -47, to: 47, foot: -41, head: 41, middle: [0, 43.4, 19.5] });
export const PLATE = Object.freeze({ low: -10, high: 7 });
