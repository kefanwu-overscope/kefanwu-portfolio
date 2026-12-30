// The car of HOLD THE LINE and the PID loop that keeps it on its line. The race's rules (line-core.js) and the tests drive it.
// The car is the project's second line follower: two driven wheels at the back, a ball at the front, fourteen light sensors in a row before it. It turns by
// driving one wheel slower than the other. Rules only: no THREE, no DOM, no clock, no Math.random. A game: no number in here is a result of the project.
//   PUBLISHED  already on this site, with its place     TEXTBOOK  standard form or usual value     PLAY  chosen for play
import { G, chance, clamp } from './race-core.js';
import { LEFT, LINE, RIGHT, archAt, bendAt, laneAt, slopeAt, wrap } from './line-course.js';

export const STEP = 1 / 240;     // s, the fixed step (PLAY: at full speed the car goes 13 mm in it, less than its line is wide)

// ---- the car ----
export const CAR = Object.freeze({
  track: 0.129,                  // m between the two tyres' middles (PUBLISHED: TRACK, line-follower-frame-20261227.js)
  wheel: 0.01697,                // m, a wheel's radius (PUBLISHED: RADIUS, the same place)
  reach: 0.1435,                 // m from the driven axle forward to the sensors (PUBLISHED: SENSORS, the same place)
  nose: 0.165, tail: 0.064,      // m from the axle forward to where the chassis is still as wide as the sensor boards, and back to the wing's edge (read off the published model, line-follower-20270118)
  half: 0.074,                   // m, half its width, at the tyres and at the sensor boards (the same)
  plug: Object.freeze([0.087, 0.094]), // m before the axle and to its right: the end of the power plug with its two wires (the same)
});
// ---- the sensors ----
export const SEES = Object.freeze([67.5, 59.5, 51.5, 43.5, 35.5, 27.5, 19.5, -19.5, -27.5, -35.5, -43.5, -51.5, -59.5, -67.5].map((mm) => mm / 1000)); // m to the car's left (PUBLISHED: SENSORS). None stands in the middle: a line that is well centred is seen by none
export const PITCH = 0.008;      // m between two sensors (PUBLISHED: 8 mm, case-study-data.js, lineFollower)
export const COUNT = Object.freeze([7, 6, 5, 4, 3, 2, 1, -1, -2, -3, -4, -5, -6, -7]); // what each one counts, in pitches from the middle (PUBLISHED sense: the car's own code, tools/line-follower-20261227/course.mjs)
export const LIT = LINE / 2;     // m: a sensor sees the line when its middle is no further away than half its width
export const LOST = 8;           // pitches: what is held while no sensor sees the line, after an outer one saw it last (PLAY)
export const FLICKER = 0.0012;   // m, how much a sensor's edge trembles (PLAY)
export const JOLT = Object.freeze({ steps: 5, wide: 0.035 }); // a joint between two sections troubles the reading for so many steps, by up to so many metres (PLAY)
export const LOOP = 2, LATE = 1; // steps between two readings (120 a second), and readings between seeing and doing (PLAY; the car's own rate is not published)
// ---- the motors ----
export const CAP = 3.05;         // m/s at the rim of a wheel at full command (PLAY). A command is cut there, as the car's own code cuts it at 255
export const BACK = -0.9;        // m/s, the inner wheel may turn backwards, but not fast (PLAY)
export const MOTOR = 0.08;       // s, how late a wheel follows its command (PLAY). This lag is what makes a high P weave
export const PUSH = 2.4, BRAKE = 5.0; // m/s^2, the most the motors speed the car up and slow it down (PLAY)
// ---- the floor ----
export const GRIP = 5.6;         // m/s^2, the most the two driven tyres hold sideways (PLAY)
export const SKATE = 0.09;       // s, how quickly a car that slides takes its new direction (PLAY)
export const RUB = 0.35;         // share of the grip that sliding takes from the speed (PLAY)
// ---- the walls (all PLAY) ----
export const HIT = Object.freeze({
  from: 0.12,                    // m/s into the wall; softer than this is no knock, only a scrape
  least: 0.22, share: 0.6, most: 0.75, // a knock takes `least` + `share` times that speed of the car's own speed, `most` at the most ...
  daze: 0.22,                    // ... and the motors stand still for so many seconds
  scrape: 2.6, bounce: 0.25,     // m/s^2 that leaning on the wall costs; how much of the sideways speed comes back
});

// ---- the three knobs: from the fader, 0..1, to the gain (all PLAY) ----
export const GAINS = Object.freeze({
  p: (x) => 0.4 + 10 * x ** 2,   // m/s of wheel for each metre off the line; never quite nothing
  i: (x) => 14 * x ** 1.5,       // the same for each metre and second
  d: (x) => 0.5 * x ** 1.2,      // the same for each metre a second
});
export const WIND = 0.02;        // m s, where the I sum stops: it cannot wind up further (PLAY)
export const SMOOTH = 0.006;     // s, the filter before the D term: hardly any, so D feels every sensor's step and every joint (PLAY)
export const MOST = 1.5;         // m/s, the most correction a wheel gets (PLAY)
// Correcting costs drive, twice. A wheel at its cap cannot go faster, so what the controller wants for turning it can only take from the other wheel. And to have
// room for turning at all it holds some drive back, the more the higher the knobs stand: this is the rule of the game (PLAY). Shares of the drive for each
// knob near zero, and what they can come to together.
export const HOLD = Object.freeze({ p: 0.44, i: 0.05, d: 0.22, most: 0.37 });
export const heldBack = (knobs) => HOLD.most * (1 - Math.exp(-(HOLD.p * knobs.p + HOLD.i * knobs.i + HOLD.d * knobs.d) / HOLD.most));

export const newCar = (s = 0, lane = 0, speed = 0) => ({
  lane, s, off: 0, across: laneAt(lane),          // m along the road's middle, counted on over the laps; m to the left of its own line; m to the left of the road's middle (all at the driven axle)
  angle: 0, course: 0, speed, turn: 0, slide: 0,  // rad, where it points and where it goes, both against its lane, plus to the left; m/s; rad/s; 0..1 how much it slides
  left: speed, right: speed, spun: [0, 0],        // m/s of the two wheels, and rad each has turned
  drive: 0, cutLeft: 0, cutRight: 0,              // m/s: what both wheels would get without a correction, and the two commands as they are cut
  bits: 0, line: 0, seen: 0, last: 0, lost: false, jolt: 0, // the lit sensors (bit 0 the far left); m, where the line really is under them; the reading, in pitches; the last one that saw it; no sensor sees it; steps a joint still troubles them
  late: new Array(LATE).fill(0), sum: 0, was: 0, rate: 0,   // readings on their way; the I sum, m s; for D
  p: 0, i: 0, d: 0, correction: 0,                // m/s: the three terms, and what they make together. Plus turns left
  room: LEFT - CAR.half, wall: 0, press: 0, hit: 0, quiet: 9, // m to the nearer wall; the wall it touches, 1 left, -1 right; m/s into it; the strength of a new knock, in this step only; s since the last
  tick: 0,
});

// How far to the left of its line the car's point lies that is `along` metres before the axle and `aside` metres to its left; bend: of its lane.
const reachOf = (car, bend, along, aside) => car.off + along * Math.sin(car.angle) + aside * Math.cos(car.angle) - bend * along * along / 2;

// One step. knobs: { p, i, d } faders, 0..1. more: seed for the sensors' trembling; pull, m/s by which its right wheel is stronger than its left; pace, a share of the drive.
export function drive(car, way, knobs, { seed = 1, pull = 0, pace = 1 } = {}) {
  const dt = STEP; car.tick += 1; car.hit = 0; car.quiet += dt;
  const mine = laneAt(car.lane), here = bendAt(way, car.s), bend = here / (1 - mine * here), soon = bendAt(way, car.s + CAR.reach * 0.6);
  // Which of the fourteen see the line.
  car.line = -reachOf(car, soon / (1 - mine * soon), CAR.reach, 0) / Math.max(0.3, Math.cos(car.angle));
  if (car.tick % LOOP === 0) {
    const trouble = car.jolt > 0 ? (chance(seed + 7, Math.floor(car.s * 2) + 97 * car.lane) - 0.5) * 2 * JOLT.wide : 0; let sum = 0, lit = 0; car.bits = 0;
    for (let i = 0; i < SEES.length; i++) if (Math.abs(SEES[i] - car.line - trouble) < LIT + (chance(seed + 31 * car.lane, car.tick * 14 + i) - 0.5) * 2 * FLICKER) { car.bits |= 1 << i; sum += COUNT[i]; lit++; }
    car.lost = !lit && Math.abs(car.last) >= 6; car.seen = lit ? sum / lit : car.lost ? Math.sign(car.last) * LOST : 0; if (lit) car.last = car.seen;
    // The controller, on the reading of a moment ago: u = P e + I sum(e) + D de/dt.
    car.late.push(car.seen * PITCH); const e = car.late.shift(), each = LOOP * dt;
    car.sum = clamp(car.sum + e * each, -WIND, WIND); car.rate += ((e - car.was) / each - car.rate) * each / (SMOOTH + each); car.was = e;
    car.p = GAINS.p(knobs.p) * e; car.i = GAINS.i(knobs.i) * car.sum; car.d = GAINS.d(knobs.d) * car.rate; car.correction = clamp(car.p + car.i + car.d, -MOST, MOST);
    car.drive = CAP * pace * (1 - heldBack(knobs)); car.cutLeft = clamp(car.drive - car.correction, BACK, CAP); car.cutRight = clamp(car.drive + car.correction, BACK, CAP);
  }
  if (car.jolt > 0) car.jolt -= 1;
  // The motors: both wheels together move the car, their difference turns it. The bridge's ramps push and pull.
  const middle = (car.cutLeft + car.cutRight) / 2, spin = (car.cutRight - car.cutLeft + 2 * pull) / CAR.track;
  const push = car.quiet < HIT.daze ? -0.5 : clamp((middle - car.speed) / MOTOR, -BRAKE, PUSH * Math.min(1, 1.15 - 0.25 * car.speed / CAP));
  car.speed = Math.max(0.05, car.speed + (push - G * slopeAt(way, car.s)) * dt); car.turn += (spin - car.turn) * dt / MOTOR;
  // The tyres: the car goes where it points, but its way can only bend as fast as they hold. What is missing is a slide, and it costs speed. Over a crest they hold less.
  const hold = GRIP * clamp(1 + archAt(way, car.s) * car.speed * car.speed / G, 0.3, 1.5), most = hold / Math.max(0.3, car.speed), slip = car.angle - car.course, bent = clamp(car.turn + slip / SKATE, -most, most);
  car.slide += (clamp((Math.abs(slip) - 0.05) / 0.25, 0, 1) - car.slide) * dt / 0.05; car.speed = Math.max(0.05, car.speed - RUB * hold * Math.abs(Math.sin(slip)) * dt);
  // On along the road: the lane turns under the car.
  const along = car.speed * Math.cos(car.course) * dt, ds = along / (1 - (mine + car.off) * here), turned = bend * along / (1 - car.off * bend);
  car.angle += car.turn * dt - turned; car.course += bent * dt - turned; if (Math.abs(car.angle - car.course) > 0.7) car.angle = car.course + Math.sign(car.angle - car.course) * 0.7;
  const from = (way.closed ? wrap(way, car.s) : car.s) + CAR.reach; for (const joint of way.joints) if (from < joint && from + ds >= joint) car.jolt = JOLT.steps;
  car.s += ds; car.off += car.speed * Math.sin(car.course) * dt;
  // The walls: the car's four corners and its plug against both of them.
  let deep = 0, side = 0, arm = 0; car.room = LEFT;
  for (const [ahead, aside] of OUTLINE) { const to = Math.sign(aside), over = to * reachOf(car, bend, ahead, aside) - (to > 0 ? LEFT : RIGHT); car.room = Math.min(car.room, -over); if (over > deep) { deep = over; side = to; arm = ahead; } }
  car.room = Math.max(0, car.room); car.press = 0;
  if (deep > 0) {
    const into = car.press = Math.max(0, side * (car.speed * Math.sin(car.course) + arm * car.turn / 2));
    if (into > HIT.from && (car.wall !== side || car.quiet > 0.35) && car.quiet > 0.12) { car.hit = into; car.quiet = 0; car.speed *= 1 - Math.min(HIT.most, HIT.least + HIT.share * into); }
    car.off -= side * deep; car.speed = Math.max(0.25, car.speed - HIT.scrape * dt); car.wall = side;
    if (side * car.course > 0) car.course *= -HIT.bounce; if (side * car.angle > 0) { car.angle -= side * Math.min(Math.abs(car.angle), (arm ? 9 : 3) * dt + (car.hit ? 0.25 * into : 0)); if (side * car.turn > 0) car.turn *= 0.8; }
  } else if (car.room > 0.004) car.wall = 0;
  car.angle = clamp(car.angle, -1.2, 1.2); car.course = clamp(car.course, -1.2, 1.2); car.across = mine + car.off;
  car.left = car.speed - car.turn * CAR.track / 2; car.right = car.speed + car.turn * CAR.track / 2; car.spun[0] += car.left / CAR.wheel * dt; car.spun[1] += car.right / CAR.wheel * dt;
}
const OUTLINE = [[CAR.nose, CAR.half], [CAR.nose, -CAR.half], [0, CAR.half], [0, -CAR.half], [CAR.plug[0], -CAR.plug[1]]];
