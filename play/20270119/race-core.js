// What the two driving plays share: a small car, its steering with free play, a fixed step, a seeded random source and the course helpers.
// Rules only: no THREE, no DOM, no clock, no Math.random. A game: nothing in here is a measurement or a result of the project.
// The model, and where each number comes from, is told in tools/studio-play-20270119/race.md. Each constant says it in short:
//   PUBLISHED  already on this site, with its place        RULES  the Formula SAE rules, a public document
//   TEXTBOOK   standard form or usual value                 PLAY   chosen for play
//
// Plane of the ground: metres, x and y, with y to the LEFT of x; heading in radians, counter-clockwise. (three.js: position (x, 0, -y), rotation.y = heading.)
// The hand wheel is told as the driver sees it: degrees, plus to the RIGHT (clockwise).

export const STEP = 1 / 120; // s, the fixed step of both plays (PLAY: twice a 60 Hz picture, so the scene can draw between two steps)

export const clamp = (value, low, high) => (value < low ? low : value > high ? high : value);
export const mix = (a, b, u) => a + (b - a) * u;
export const smooth = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
export const towards = (value, goal, most) => (Math.abs(goal - value) <= most ? goal : value + Math.sign(goal - value) * most);
export const DEG = Math.PI / 180;
export const G = 9.81; // m/s^2 (TEXTBOOK)

// ---- chance ----
// A number from 0 to 1 for a pair of whole numbers: the same pair always gives the same number, so a run can be told again from its seed.
export function chance(seed, n) {
  let h = (Math.imul(seed | 0, 0x9e3779b1) ^ Math.imul((n | 0) + 0x6d2b79f5, 0x85ebca6b)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}
// The same, spread like a hand's scatter: about 0, and nearly always within plus or minus 1.
export const scatter = (seed, n) => (chance(seed, 3 * n) + chance(seed, 3 * n + 1) + chance(seed, 3 * n + 2)) / 1.5 - 1;

// ---- the steering, from the hand wheel to the road wheels ----
export const RACK_TRAVEL = 0.1016; // m of rack for one turn of the pinion (PUBLISHED: 4.0 in/rev, project-data.js, steering, "Final hardware")
export const STEER_ARM = 0.055;    // m, rack travel to road-wheel angle, small angles (PLAY: 3.4 degrees at the hand for one at the road wheels, a quick but usual ratio)
export const WHEEL_MOST = 60;      // deg, how far the hand wheel goes each way in the plays (PLAY)
export const HAND_FASTEST = 620;   // deg/s, no hand turns the wheel faster (PLAY)
// Free play, deg of hand wheel. PUBLISHED (case-study-data.js, steering): "Mk.7 had 5 deg when new and 10 deg after approximately 40 km", now
// "about 1 deg". Our reading: the whole travel between the two sides that touch. Never say on the screen that it is the whole, or per side.
export const FREE_PLAY = Object.freeze({ now: 1, mk7: 5, mk7Worn: 10 });
// The far side of a joint with free play: it stands still until the near side has crossed the gap, and again at every reversal (TEXTBOOK: play operator).
export const lash = (far, near, play) => clamp(far, near - play / 2, near + play / 2);
export const roadAngle = (column) => (column / 360) * RACK_TRAVEL / STEER_ARM; // rad, plus to the right like the hand wheel
export const WHEEL_PER_ROAD = (360 * STEER_ARM) / RACK_TRAVEL * DEG; // degrees at the hand wheel for one at the road wheels
// The hand. input.steer, -1 to 1 (plus right): where the pointer or the thumb wants the wheel, as a share of WHEEL_MOST. input.key, -1, 0 or 1:
// an arrow key instead. A held key turns the wheel at KEY_TURN up to KEY_MOST; let go, it comes back at KEY_BACK; the other key brings it back
// faster (both rates together). So a tap is a small correction and a long press a full swing. Neither given (thumb lifted): the wheel comes back too.
export const KEY_MOST = 34, KEY_TURN = 150, KEY_BACK = 130; // deg, deg/s, deg/s (PLAY: tried with a bot that has only the two keys)
export function turnHand(wheel, input, dt = STEP) {
  const { steer, key } = input || {};
  if (Number.isFinite(steer) && !key) return towards(wheel, clamp(steer, -1, 1) * WHEEL_MOST, HAND_FASTEST * dt);
  if (!key) return towards(wheel, 0, KEY_BACK * dt);
  const way = Math.sign(key), back = wheel * way < 0 ? KEY_BACK : 0;
  return wheel * way > KEY_MOST ? towards(wheel, way * KEY_MOST, KEY_BACK * dt) : towards(wheel, way * KEY_MOST, (KEY_TURN + back) * dt);
}

// ---- the car ----
export const CAR = Object.freeze({
  mass: 295,          // kg with the driver (PUBLISHED: case-study-supplements.js, brakeSim, "Published plot inputs")
  wheelbase: 1.54,    // m (PLAY: the drawn car's, rounded)
  front: 0.785,       // m, centre of mass to the front axle (PLAY: 49% of the weight in front)
  yaw: 135,           // kg m^2 about the upright axis (TEXTBOOK estimate for a car of this size)
  gripFront: 1.24,    // most side force over weight, front axle (PLAY, dry slick tyres reach this) ...
  gripRear: 1.36,      // ... and rear: a little more, so the car runs wide before it turns round (PLAY)
  tyreStiff: 10.5, tyreShape: 1.45, // sin(shape * atan(stiff * slip)): most force near 10 deg of slip, then a little less (TEXTBOOK form, PLAY values)
  wide: 1.49, long: 3.25, nose: 2.025, // m, outline for touching: over the tyres, over all with its wings, and from the centre of mass to the tip of the nose (PLAY: the drawn car's, rounded)
});
const REAR = CAR.wheelbase - CAR.front, WEIGHT = CAR.mass * G;
const LOAD_FRONT = WEIGHT * REAR / CAR.wheelbase, LOAD_REAR = WEIGHT * CAR.front / CAR.wheelbase;
export const tyre = (slip) => Math.sin(CAR.tyreShape * Math.atan(CAR.tyreStiff * slip));
export const newCar = (x = 0, y = 0, heading = 0, speed = 0) => ({ x, y, heading, speed, side: 0, turn: 0, slipFront: 0, slipRear: 0, pull: 0, gripUsed: 0 });

// One step of a single-track car (TEXTBOOK). steer: road-wheel angle, rad, plus to the LEFT. drive: force along the car, N, minus brakes.
// extra: acceleration to the left from the ground, m/s^2. hold: how much more the tyres hold than the car's weight alone lets them, for softer tyres and for wings, which press
// with the square of the speed (1: as it stands in CAR). From 5 m/s down to 2.5 the tyre model gives way to plain rolling, so that a car that stops stays calm.
export function moveCar(car, steer, drive, dt = STEP, { extra = 0, share = 1, hold = 1 } = {}) {
  const u = Math.max(car.speed, 2.5), real = smooth((car.speed - 2.5) / 2.5);
  const slipF = steer - Math.atan2(car.side + CAR.front * car.turn, u), slipR = -Math.atan2(car.side - REAR * car.turn, u);
  // What braking or driving takes is missing across (friction circle, TEXTBOOK); `share` says how much of that the play lets the driver feel.
  const along = clamp(drive * share / (WEIGHT * CAR.gripFront * hold), -0.98, 0.98), left = Math.sqrt(1 - along * along) * hold;
  const sideF = tyre(slipF) * CAR.gripFront * LOAD_FRONT * left, sideR = tyre(slipR) * CAR.gripRear * LOAD_REAR * left;
  const cos = Math.cos(steer), sin = Math.sin(steer);
  const pull = (sideF * cos + sideR) / CAR.mass;
  const speedUp = drive / CAR.mass + (car.side * car.turn - sideF * sin / CAR.mass) * real;
  const side = car.side + (pull + extra - car.speed * car.turn) * dt, turn = car.turn + (CAR.front * sideF * cos - REAR * sideR) / CAR.yaw * dt;
  car.speed = Math.max(0, car.speed + speedUp * dt);
  const rolling = car.speed * Math.tan(steer) / CAR.wheelbase; // what it would do without slip
  car.turn = mix(rolling, turn, real); car.side = mix(rolling * REAR, side, real);
  car.heading += car.turn * dt;
  const c = Math.cos(car.heading), s = Math.sin(car.heading);
  car.x += (car.speed * c - car.side * s) * dt; car.y += (car.speed * s + car.side * c) * dt;
  car.slipFront = slipF * real; car.slipRear = slipR * real; car.pull = pull * real;
  car.gripUsed = Math.min(1.5, Math.max(Math.abs(slipF), Math.abs(slipR)) / SLIP_BEST) * real;
}
// The slip at which the tyre gives the most: 1 in car.gripUsed; above it the car slides.
export const SLIP_BEST = Math.tan(Math.PI / 2 / CAR.tyreShape) / CAR.tyreStiff;
