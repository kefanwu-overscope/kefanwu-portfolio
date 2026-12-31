// The car of FULL THROTTLE (drive): a body on four springs, four wheels that turn by themselves, one electric motor behind one fixed ratio, brakes, wings. The visitor and the five rivals drive this
// same car, through the same function. Nothing pushes or turns it but its tyres, the air, its weight and what it runs into, and nobody drives it but the one at its wheel: no
// help brakes, pushes or steers, for nobody. What a key gives is worked into the way of a hand and a foot (HANDS), at a person's pace: how fast and how far goes by the time it is held, the speed and the road's lean, and a hand that already steers into a slide reaches further. Rules only: no THREE, no DOM, no clock, no Math.random. tools/studio-play-20270119/drive.md
// A game: no force, speed or time in here is a measurement or a result of the project.
//   PUBLISHED  already on this site     TEXTBOOK  standard form or usual value     CLASS  typical for a small electric single-seater of this kind     PLAY  chosen for play
//
// Metres, seconds, radians, newtons; heading, turn, slip and `wheels` are plus to the LEFT (drive-track.js), what the hands do is plus to the RIGHT, as the driver sees it.
// Four of anything stand in this order: front left, front right, rear left, rear right.
import { feelOf, keyed, reached } from './race-hand.js';
import { DEG, G, WHEEL_PER_ROAD, clamp, mix, smooth, towards } from './race-core.js';
import { GROUND, STIFF, TYRE, curve, mostOf, slipFor, widen } from './drive-tyre.js';
import { groundAt, groundOf, headingAt, locate, placeAt, read, road } from './drive-track.js';

export const STEP = 1 / 120; // s
export const PARTS = 4;      // the car's sums are done this many times within a step: 1/480 s

// One electric motor, one fixed ratio (PLAY). It pulls from a standstill and never pauses: never more than the rear tyres can use on a straight, and turned down so far that something is left to hold the tail when the foot
// stays down in a corner. The team has set that before the start and for good: nothing sees a slip or a slide, and nothing takes the pull back. At 110 km/h the motor is at its highest speed: there it ends, on every straight, downhill and behind another car.
const MOTOR = Object.freeze({ torque: 100, fastest: 628, rotor: 0.028, ratio: 4.73, left: 0.87 }); // N m for some seconds, rad/s, kg m^2 (CLASS: one axial flux motor of the usual size gives 140 to 240 N m at 580 to 680 rad/s, and a team turns it down to what the tyres take), turns of the motor for one of the wheels (PLAY within the CLASS, 3 to 5), share of the power at the battery that reaches the wheels (CLASS 0.87 to 0.92)
const BATTERY = 52000; // W it may take (PLAY; the class's rules allow 80,000)
export const CAR = Object.freeze({
  mass: 295,                   // kg with the driver (PUBLISHED: the site's brake page works with it)
  wheelbase: 1.54, front: 0.785, wide: 1.49, long: 3.25, nose: 2.025, // the drawn car's sizes, rounded; front: middle of mass to the front axle
  track: 1.26,                 // m, left tyre to right tyre (the drawn car's)
  high: 0.28,                  // m, height of the middle of mass (CLASS 0.26 to 0.32)
  yaw: 125, roll: 32, pitch: 95, // kg m^2 about the three axes (CLASS)
  hub: 10,                     // kg that hang on each wheel and not on the springs (CLASS)
  spring: 32000, bump: 150000, // N/m at the wheel, and of the rubber at the end of the travel (CLASS: 3.6 Hz)
  damper: 1750,                // N s/m at the wheel (TEXTBOOK: 0.6 of what stops a swing at once)
  barFront: 28000, barRear: 4500, // N m/rad, the two anti-roll bars. Far more in front: the front gives up first, and the rear tyres share the work evenly, which they need when the motor pulls as well (PLAY within the CLASS)
  travel: [-0.004, 0.050],     // m, where the end stops begin, from the free spring. Standing the car sits at about 0.019
  down: 2.90, downFront: 0.410, drag: 1.02, // N per (m/s)^2 pressed down (PUBLISHED: the site's brake page works with 2,450 N at 65 mph), the front axle's share of it, and against the car: 4.7 and 1.67 m^2 (CLASS: 2 to 5.7 and 1.0 to 2.7 with wings). More of it behind than the weight has there: the faster, the calmer
  torque: MOTOR.torque * MOTOR.ratio, power: BATTERY * MOTOR.left, fastest: MOTOR.fastest * TYRE.radius / MOTOR.ratio, // N m at the rear axle (473), W at the wheels (45,200), m/s with the motor at its highest speed (30.5, 109.9 km/h)
  wheelFront: 0.22, wheelRear: 0.25, motor: MOTOR.rotor * MOTOR.ratio ** 2, // kg m^2 of one wheel, and of the motor seen from the rear axle (CLASS)
  tyreFront: 1, tyreRear: 1.10, // how well the tyres of an axle hold, against drive-tyre.js: a tenth more behind (PLAY: an inch more width would give 1 to 2 % by the load rule of that file)
  preload: 0, lock: 0,         // N m, and a share of the axle's: what a limited slip differential could hold between left and right. Here it is an open one (CLASS: both are driven): too much foot in a corner spins the light inner wheel first, and the outer one still holds the tail
  brake: 6600, bias: 0.79,     // N at the tyres with the pedal down: a little more than they hold, and the front axle's share (CLASS 0.65 to 0.80; the site's brake page works with 72/28 for the project's car). So far in front that the front wheels lock first and the car slides on straight, instead of turning round over a locked rear axle
});
const { mass: M, front: A, wheelbase: L, track: T, high: H } = CAR, B = L - A, R = TYRE.radius, SPRUNG = M - 4 * CAR.hub, X = [A, A, -B, -B], Y = [T / 2, -T / 2, T / 2, -T / 2], [DROOP, BUMP] = CAR.travel;
const TYRES = [CAR.tyreFront, CAR.tyreFront, CAR.tyreRear, CAR.tyreRear];
// N m at the rear axle with the foot down, by how fast the axle turns (rad/s). It knows nothing else
export const twistAt = (w) => Math.min(CAR.torque, CAR.power / Math.max(1, w));
export const pushAt = (v) => twistAt(v / R) / R; // N at the road, at v m/s
export const TOP = CAR.fastest; // m/s: no car is ever quicker (tested), so it also serves for shares (wind, picture)
export const REVERSE = 6;       // m/s, backwards at most: the motor turns the other way

// ---- hands and feet ----
export const STEER_MOST = 30 * DEG;                      // rad at the road wheels, the end of the steering's way (CLASS)
export const HAND_TURN = STEER_MOST * WHEEL_PER_ROAD; // rad at the hand wheel there: 102 degrees, with the rack's published 4 inches a turn
const QUICKEST = 620 * DEG / WHEEL_PER_ROAD;             // rad/s at the road wheels: no hand turns the wheel faster than 620 degrees a second (TEXTBOOK)
// An arrow key knows only on and off. What stands between it and the wheel is a person: how far he turns at this speed, how quickly, and how he lets go.
export const HANDS = Object.freeze({
  // (how quickly a key turns the wheel, and how a thumb's way becomes the wheel's: race-hand.js, the same hand as in CONE RUSH)
  bold: 1.1,                   // all of it is this much of the angle the front tyres can use on a round bend (rangeAt): so one can turn too far, and then the car slides on over its front wheels
  into: 0.55,                  // who steers into a slide turns the wheel to where the front axle goes, and this share of the usual angle further: enough to bring the tail back, not enough to throw it over to the other side
  throttle: 5.5, lift: 9, brake: 5.5, letGo: 11, // 1/s, pedals down and up, with a trigger that says how far
  // A pedal that is a key, a mouse button or a place on the glass knows no weight (input.soft): the foot goes down to `first` at once and presses on from there, so a short press is a little and a long one is all of it (PLAY)
  keyGas: { first: 0.35, on: 0.5 }, keyBrake: { first: 0.55, on: 1.1 }, // share of the pedal, 1/s from there
});
const AIR = Object.freeze({ tow: 0, dirty: 0 });
export const WAKE = Object.freeze({ drag: 0.23, down: 0.36 }); // right behind another car: so much less air against it, and so much less that presses it down (PUBLISHED STUDIES of open-wheel cars, at most)

// ---- what the car can do on a round bend, worked out once from the same tyres, springs and wings: for whoever plans ahead (rivals, the line on the road, boards) ----
const share = (() => { const bar = (k) => 2 * CAR.spring * (T / 2) ** 2 + k, f = bar(CAR.barFront), r = bar(CAR.barRear); return f / (f + r); })(); // the front axle's share of the load that moves across
const LIMITS = Array.from({ length: 65 }, (_, v) => {
  const down = CAR.down * v * v, front = M * G * B / L + down * CAR.downFront, rear = M * G * A / L + down * (1 - CAR.downFront), against = CAR.drag * v * v + TYRE.rolling * (M * G + down); let ay = 14;
  const pair = (load, moved, by) => { const a = load / 2 + moved, b = Math.max(0, load / 2 - moved), wa = widen(a), wb = widen(b); let best = 0; for (let k = 0; k <= 6; k++) { const slip = wb + (wa - wb) * k / 6; best = Math.max(best, mostOf(a) * curve(slip / wa) + mostOf(b) * curve(slip / wb)); } return best * by; }; let holdF = 0, holdR = 0, slipR = 0; const u = Math.max(v, 6);
  for (let k = 0; k < 60; k++) { const move = M * ay * H / T; holdF = pair(front, Math.min(front / 2, move * share), CAR.tyreFront); holdR = Math.sqrt(Math.max(1, pair(rear, Math.min(rear / 2, move * (1 - share)), CAR.tyreRear) ** 2 - against ** 2));
    // what a tight bend costs the front axle: it pulls inwards at the angle of its wheels, and the differential pushes straight on (its inner wheel more, its outer one less)
    const round = ay / u / u, angle = Math.min(STEER_MOST, L * round + TYRE.across), slip = T / 2 * round / TYRE.along, both = Math.hypot(slip, 0.5), split = Math.min((CAR.preload + CAR.lock * R * (against + holdF * Math.sin(angle))) / R, mostOf(rear / 2, CAR.tyreRear) * curve(both) * slip / both);
    ay += (Math.min((holdF * Math.cos(angle) * L - split * T) / (M * B), holdR / (M * A / L)) - ay) * 0.4; }
  slipR = slipFor(Math.min(0.999, M * ay * A / L / holdR)) * TYRE.across * widen(rear / 2);
  let stop = 14; for (let k = 0; k < 60; k++) { const move = M * stop * H / L, f = mostOf((front + move) / 2, CAR.tyreFront) * 2, r = mostOf(Math.max(0, rear - move) / 2, CAR.tyreRear) * 2; stop += ((Math.min(f, CAR.brake * CAR.bias) + Math.min(r, CAR.brake * (1 - CAR.bias))) / M - stop) * 0.5; }
  let go = 9; for (let k = 0; k < 60; k++) go += (mostOf(Math.max(0, rear + M * go * H / L) / 2, CAR.tyreRear) * 2 / M - go) * 0.5;
  return Object.freeze({ ay, stop, holds: go, go: Math.min(go, pushAt(v) / M), load: G + down / M, steer: L * ay / Math.max(16, v * v) + Math.max(0.015, 0.72 * TYRE.across * widen(front / 2) - slipR) }); // (0.72: the angle that already gives 97 % of the most; the rest of the way would only scrub)
});
const limit = (v, what) => { const u = clamp(v, 0, 63.99), i = Math.floor(u), a = LIMITS[i][what]; return a + (LIMITS[i + 1][what] - a) * (u - i); };
// How much more or less the tyres hold than on a level road, because more or less stands on them: arch, 1/m, how the road curves up (a dip, plus) or down (a crest); lean, m/s^2, what a bend that leans presses into it.
export const pressAt = (v, arch = 0, lean = 0) => { const load = limit(v, 'load'), x = Math.max(0.25, 1 + (v * v * arch + lean) / load), fades = TYRE.fade * load * M / 4 / TYRE.load; return x * (1 + fades) / (1 + fades * x); };
// What the tyres have to give across (m/s^2, plus left) so that a car pulls `ay` on a road that leans: its weight does a part of it; `lean`: and what they give presses it into the road, or lifts it.
export const needAt = (ay, v, arch, bank) => { const t = Math.tan(bank); return (ay - (G + v * v * arch) * t) / (1 + t * t); };
export const pullAt = (v, { arch = 0, lean = 0, share = 1 } = {}) => share * limit(v, 'ay') * pressAt(v, arch, lean); // m/s^2 across, the most the tyres give
// The same for the whole car on a round bend that leans: lean, tan of the angle, plus when it leans into the bend.
export const roundAt = (v, lean = 0) => { const most = limit(v, 'ay'), gives = most / Math.max(0.4, 1 - most * lean / limit(v, 'load')); return gives * (1 + lean * lean) + G * lean; };
export const stopAt = (v) => limit(v, 'stop');  // m/s^2, the brakes at their best, without the air's help
export const goAt = (v) => limit(v, 'go');      // m/s^2, the motor or the rear tyres, whichever gives less
export const holdsAt = (v) => limit(v, 'holds'); // m/s^2, what the rear tyres could push on a straight
export const againstAt = (v) => (CAR.drag * v * v + TYRE.rolling * (M * G + CAR.down * v * v)) / M; // m/s^2, air and rolling
export const rangeAt = (v, lean = 0) => Math.min(STEER_MOST, limit(Math.max(v, 4), 'steer') + (lean > 0 ? L * (roundAt(v, lean) - limit(v, 'ay')) / Math.max(16, v * v) : 0)); // rad at the road wheels: as far as one turns at this speed, a wide angle when slow and a small one when fast, and further in a bend that leans, which can be driven tighter

// The angle of the front wheels (rad) for a share of all the front tyres give across at this speed: what the bend itself needs, which grows evenly, and the tyres' slip, which grows faster towards the end.
export const angleFor = (v, ask, lean = 0) => { const range = rangeAt(v, lean) * HANDS.bold, round = Math.min(range, L * limit(Math.max(v, 4), 'ay') / Math.max(16, v * v)); return Math.min(STEER_MOST, round * ask + (range - round) * slipFor(0.97 * ask) / slipFor(0.97)); };

// ---- a new car, sitting on its springs ----
const four = (value = 0) => [value, value, value, value], P = { z: 0, along: 0, left: 0 };
export const newCar = (s = 0, across = 0, speed = 0, way = road()) => {
  const at = placeAt(way, s, across), car = { x: at.x, y: at.y, heading: at.heading, speed, side: 0, turn: 0, s, across, z: at.z, pitch: at.pitch, roll: at.roll,
    // on its springs. up, nose, tilt: where the body stands (m, rad), and how quickly that changes; hubs: height of each wheel; ground: of what lies under it
    up: 0, nose: 0, tilt: 0, upRate: 0, noseRate: 0, tiltRate: 0, hubs: four(), hubRates: four(), ground: four(), spinning: four(speed / R), pullX: four(), pullY: four(),
    // what the driver does
    wheels: 0, hand: 0, ask: 0, asks: 0, throttle: 0, brake: 0, back: false, torque: 0,
    // what the car does, for the picture, the ear and the points
    heave: 0, dive: 0, lean: 0, travel: four(), loads: four(), slips: four(), slipping: four(), smoke: four(), rubbing: [0, 0], circle: [0, 0], ax: 0, ay: 0, slide: 0, slipFront: 0, slipRear: 0, lock: 0, spin: 0, light: 0, tow: 0, dirty: 0, motor: 0, drive: 0,
    on: ['road', 'road', 'road', 'road'], under: ['road', 'road'], bumps: four(), shake: 0, wall: 0, knock: 0, scrape: 0, rolled: [0, 0], turned: four(), ghost: 0 };
  seat(car, way); return car;
};
// Puts it down where it is, at rest on its springs and already climbing or falling with the road (a new car, or one that somebody has moved by hand).
export function seat(car, way) {
  look(car, way, 0); const { ground, hubs } = car, down = CAR.down * Math.max(0, car.speed) ** 2, carries = [M * G * B / L / 2 + down * CAR.downFront / 2, M * G * A / L / 2 + down * (1 - CAR.downFront) / 2], arm = [0, 0, 0, 0];
  for (let i = 0; i < 4; i++) { ground[i] = goal[i]; const load = carries[i >> 1]; hubs[i] = ground[i] - load / TYRE.upright; car.hubRates[i] = car.speed * climbX[i] + car.side * climbY[i]; arm[i] = hubs[i] - (load - CAR.hub * G) / CAR.spring; car.spinning[i] = car.speed / R; car.pullX[i] = car.pullY[i] = 0; car.loads[i] = load; car.slips[i] = 0; }
  car.nose = ((arm[0] + arm[1]) - (arm[2] + arm[3])) / 2 / L; car.tilt = -((arm[0] + arm[2]) - (arm[1] + arm[3])) / 2 / T; car.up = (arm[2] + arm[3]) / 2 + car.nose * B; const [a, b, c, d] = car.hubRates; car.noseRate = (a + b - c - d) / 2 / L; car.tiltRate = -(a + c - b - d) / 2 / T; car.upRate = (c + d) / 2 + car.noseRate * B; car.torque = 0;
}

// ---- the ground under the four tyres, looked at once in a step: where each will stand at its end, and how the ground climbs there ----
const goal = new Float64Array(4), rise = new Float64Array(4), climbX = new Float64Array(4), climbY = new Float64Array(4), grips = new Float64Array(4), ploughs = new Float64Array(4), stops = new Float64Array(4), feet = new Float64Array(4), rubs = new Float64Array(4), forces = new Float64Array(4), turnings = new Float64Array(4), held4 = new Float64Array(4), pushX = new Float64Array(4), pushY = new Float64Array(4);
const bumpAt = (ground, s, i) => (ground.bump ? ground.bump * (Math.sin(s * 3.1 + i * 1.7) + 0.7 * Math.sin(s * 7.7 + i * 2.9)) / 1.7 + (ground === GROUND.kerb ? 0.010 : 0) : 0);
function look(car, way, dt) {
  const rel = car.heading - headingAt(way, car.s), c = Math.cos(rel), n = Math.sin(rel), bend = read(way, way.bend, car.s), scale = 1 / Math.max(0.25, 1 - car.across * bend);
  for (let i = 0; i < 4; i++) {
    const px = X[i] + (car.speed - car.turn * Y[i]) * dt, py = Y[i] + (car.side + car.turn * X[i]) * dt, along = px * c - py * n, s = car.s + along * scale, across = car.across + px * n + py * c - bend * along * along / 2, on = car.on[i] = groundOf(way, s, across), ground = GROUND[on];
    groundAt(way, s, across, P); const bump = car.bumps[i] = bumpAt(ground, s, i); goal[i] = P.z + bump; climbX[i] = P.along * c + P.left * n; climbY[i] = -P.along * n + P.left * c; grips[i] = ground.grip * TYRES[i]; ploughs[i] = ground.plough;
  }
}

// ---- one car, one step. input: { steer: -1 to 1 (thumb, stick; plus right) or key: -1, 0, 1 (arrow keys) or wheels: rad at the road wheels, plus left (rivals, bots), throttle, brake: 0 to 1 or true, soft: the pedals are keys or places on the glass }
// air: what a car ahead leaves of it, 0 to 1 (`tow`: how much of WAKE.drag, `dirty`: of WAKE.down). parts: how finely the step is cut (tests).
export function moveCar(car, way, input, air = AIR, parts = PARTS) {
  const dt = STEP, turns = handsAndFeet(car, way, input); look(car, way, dt);
  let far = 0; for (let i = 0; i < 4; i++) far = Math.max(far, Math.abs(goal[i] - car.ground[i])); if (far > 0.2) { seat(car, way); look(car, way, dt); } for (let i = 0; i < 4; i++) {
    rise[i] = (goal[i] - car.ground[i]) / dt; // what lifts a wheel is taken from its way: the ground under it climbs exactly as much as it rises, also where a lean ends and on a kerb
    const px = car.speed - car.turn * Y[i], py = car.side + car.turn * X[i], way2 = px * px + py * py; if (way2 > 1) { const more = clamp((rise[i] - climbX[i] * px - climbY[i] * py) / way2, -0.5, 0.5); climbX[i] += more * px; climbY[i] += more * py; }
  }
  const k = 1 - Math.exp(-dt / 0.25); car.tow += ((air.tow || 0) - car.tow) * k; car.dirty += ((air.dirty || 0) - car.dirty) * k;
  const was = car.speed, wasSide = car.side, wasHeading = car.heading; advance(car, turns, parts); tell(car, was, wasSide, car.heading - wasHeading); settle(car, way); car.ghost = Math.max(0, car.ghost - dt);
}

// What hands and feet do in this step: where the pedals go, and how quickly the road wheels turn (rad/s, given back).
function handsAndFeet(car, way, input) {
  const dt = STEP, hands = HANDS, v = Math.max(0, car.speed), u = Math.max(v, 3.5), key = Math.sign(input.key || 0);
  // ---- the steering wheel. front, rear: where the two axles go, against where the car points; loose: how far the tail is out. Whoever steers into the slide may turn the wheel as much further as the front axle goes sideways (his arms are free to); nobody does it for him: a wheel that is let go comes back to the middle
  const front = Math.atan2(car.side + A * car.turn, u), rear = Math.atan2(car.side - B * car.turn, u), loose = car.back ? 0 : smooth((Math.abs(rear) - 0.12) / 0.10) * smooth((v - 3) / 4), tan = Math.tan(read(way, way.bank, car.s)), range = angleFor(v, 1, tan * Math.sign(car.wheels)); let want, rate;
  if (Number.isFinite(input.wheels)) { want = input.wheels; rate = QUICKEST; }
  else {
    const feel = feelOf(input.feel), analog = !key && Number.isFinite(input.steer), ask = car.ask = analog ? reached(input.steer, feel) : keyed(car.ask, clamp(+input.key || 0, -1, 1), feel, dt, input.late, 0.7 + 0.033 * v), side = -Math.sign(ask), into = car.back || side * front <= 0 ? 0 : loose, most = car.back ? STEER_MOST * Math.abs(ask) : angleFor(v, Math.abs(ask), tan * side);
    want = side * mix(most, Math.abs(ask) * Math.abs(front) + hands.into * most, into); rate = QUICKEST; // (into a slide his own hand goes further, as he asks; a key that is held the other way, or none, changes nothing)
  }
  want = clamp(want, -STEER_MOST, STEER_MOST); const turn = clamp(want - car.wheels, -rate * dt, rate * dt) / dt; car.asks = clamp(-(car.wheels + turn * dt) / range, -1, 1);
  // ---- the pedals
  const gas = clamp(+input.throttle || 0, 0, 1), foot = clamp(+input.brake || 0, 0, 1);
  if (car.back) { if (gas > 0.05 && car.speed > -0.4) car.back = false; } else if (foot > 0.3 && gas < 0.05 && Math.abs(car.speed) + Math.abs(car.side) < 0.35 && car.brake > 0.9) car.back = true; // the brake held at a standstill: backwards; the throttle brings it back
  const throttle = car.back ? foot : gas, brake = car.back ? gas : foot;
  const down = (now, first, on, quick) => (input.soft && now >= first ? on : quick); car.throttle = towards(car.throttle, throttle, (throttle > car.throttle ? down(car.throttle, hands.keyGas.first, hands.keyGas.on, hands.throttle) : hands.lift) * dt); car.brake = towards(car.brake, brake, (brake > car.brake ? down(car.brake, hands.keyBrake.first, hands.keyBrake.on, hands.brake) : hands.letGo) * dt); return turn;
}

// ---- the sums: PARTS times a step. Each part takes forces from where things are, speeds from the forces, and places from the new speeds (TEXTBOOK: semi-implicit). ----
const SPRING = (x) => CAR.spring * Math.max(0, x) + (x > BUMP ? CAR.bump * (x - BUMP) : x < DROOP ? CAR.bump * (x - DROOP) : 0); // N for m of travel: the spring only pushes; at both ends stands rubber
const BARF = CAR.barFront / T / T, BARR = CAR.barRear / T / T, INERTIA = [CAR.wheelFront, CAR.wheelFront, CAR.wheelRear, CAR.wheelRear], LONG = TYRE.stretchAlong * TYRE.along, ACROSS = TYRE.stretchAcross * TYRE.across, FADE = TYRE.fade / TYRE.load, FULL = TYRE.grip * (1 + TYRE.fade), WIDER = TYRE.grows / TYRE.load;
const CREEPS = 1.5, GRIPS = slipFor(Math.sin(TYRE.shape * Math.PI / 2)); // m/s, slower than this a sliding tyre takes hold again; and the slip that gives as much as sliding does, before the most
const OWN = (CAR.wheelRear + CAR.motor / 4) / CAR.wheelRear / (CAR.wheelRear + CAR.motor / 2), OTHER = -CAR.motor / 4 / CAR.wheelRear / (CAR.wheelRear + CAR.motor / 2); // how a moment on one rear wheel turns itself and the other one, over motor and differential
// The floor: when the body dips or leans farther than its springs let it, its four corners scrape. (CLASS: 7 cm of air under it, bodywork on asphalt rubs at 0.35. PLAY: how stiff it is.) It never does in ordinary driving
const FLOOR = { clear: 0.07, x: 1.35, y: 0.55, stiff: 9e4, damper: 5e3, rubs: 0.35 }, FX = [FLOOR.x, FLOOR.x, -FLOOR.x, -FLOOR.x], FY = [FLOOR.y, -FLOOR.y, FLOOR.y, -FLOOR.y];
const dips = (g, up, nose, tilt, i) => (g[0] + g[1] + g[2] + g[3]) / 4 + (FX[i] - (A - B) / 2) * (g[0] + g[1] - g[2] - g[3]) / 2 / L + FY[i] * (g[0] + g[2] - g[1] - g[3]) / 2 / T - (up + REST + FLOOR.clear + FX[i] * nose - FY[i] * tilt); // how deep a corner would stand in the road, m
function advance(car, turning, parts) {
  const dt = STEP / parts, { hubs, hubRates, ground, spinning: w, pullX, pullY, loads, slips, travel, books } = car, back = car.back ? -1 : 1, wakeD = CAR.drag * (1 - WAKE.drag * car.tow), downF = CAR.down * CAR.downFront * (1 - WAKE.down * 1.1 * car.dirty), downR = CAR.down * (1 - CAR.downFront) * (1 - WAKE.down * 0.917 * car.dirty); // the front wing loses a little more than the rear one (PUBLISHED STUDIES)
  const askF = car.brake * CAR.brake * CAR.bias / 2 * R, askR = car.brake * CAR.brake * (1 - CAR.bias) / 2 * R; let { speed: vx, side: vy, turn: r, up, nose, tilt, upRate, noseRate, tiltRate, wheels: steer, torque } = car, angle = 0, gx = 0, gy = 0, held = 0, tx = 0, ty = 0; const c0 = Math.cos(car.heading), n0 = Math.sin(car.heading); let c = c0, n = n0;
  for (let i = 0; i < 4; i++) rubs[i] = 0; car.scrape = 0;
  for (let part = 0; part < parts; part++) {
    steer += turning * dt; const cos = Math.cos(steer), sin = Math.sin(steer), ahead = vx > 0 ? vx * vx : 0, v = Math.sqrt(vx * vx + vy * vy), pressF = downF * ahead, pressR = downR * ahead;
    // the springs, with their dampers and the two bars
    let lift = 0, pitch = 0, roll = 0;
    for (let i = 0; i < 4; i++) { travel[i] = hubs[i] - up - X[i] * nose + Y[i] * tilt; const rate = hubRates[i] - upRate - X[i] * noseRate + Y[i] * tiltRate; feet[i] = SPRING(travel[i]) + CAR.damper * rate; if (books) books.dampers += CAR.damper * rate * rate * dt; }
    const barF = BARF * (travel[0] - travel[1]), barR = BARR * (travel[2] - travel[3]); feet[0] += barF; feet[1] -= barF; feet[2] += barR; feet[3] -= barR;
    for (let i = 0; i < 4; i++) { lift += feet[i]; pitch += feet[i] * X[i]; roll -= feet[i] * Y[i]; }
    // the tyres. Where they touch, H below the body's middle, they also feel how it nods and leans
    let along = 0, across = 0, byX = 0, byY = 0, byZ = 0, moment = 0, most = 0; held = 0;
    for (let i = 0; i < 4; i++) {
      const load = ground[i] > hubs[i] ? TYRE.upright * (ground[i] - hubs[i]) : 0, px = vx - r * Y[i] + H * noseRate, py = vy + r * X[i] - H * tiltRate, lx = i < 2 ? px * cos + py * sin : px, ly = i < 2 ? py * cos - px * sin : py, laid = w[i] * R, sx = lx - laid; loads[i] = load; let fx = 0, fy = 0;
      if (load <= 0) { pullX[i] = pullY[i] = 0; slips[i] = 0; } else {
        const over = Math.max(Math.sqrt(lx * lx + ly * ly), Math.abs(laid)), wide = 1 + WIDER * (load - TYRE.load), slow = over < 3 ? 1 - over / 3 : 0; // (slow: a creeping tyre rubs a little inside, so that a standing car comes to rest)
        let ux = (pullX[i] - sx * dt) / (1 + over * dt / TYRE.stretchAlong), uy = (pullY[i] - ly * dt) / (1 + over * dt / TYRE.stretchAcross);
        // A tyre that slides is not stretched as far as it slides, only as far as its friction holds it (at slip GRIPS, on the way up). As the sliding ends it takes hold there: else a car that brakes to a stop would be thrown back
        if (over < CREEPS) { const far = Math.sqrt((ux / LONG) ** 2 + (uy / ACROSS) ** 2) / wide; if (far > GRIPS) { const k = 1 - (1 - GRIPS / far) * (1 - over / CREEPS) * (1 - Math.exp(-dt / 0.003)); ux *= k; uy *= k; } }
        pullX[i] = ux; pullY[i] = uy;
        const a = (ux - slow * 0.008 * sx) / (LONG * wide), b = (uy - slow * 0.03 * ly) / (ACROSS * wide), slip = Math.sqrt(a * a + b * b), can = grips[i] * FULL * load / (1 + FADE * load), f = slip > 1e-9 ? can * Math.sin(TYRE.shape * Math.atan(STIFF * slip)) / slip : 0;
        fx = f * a; fy = f * b; slips[i] = slip; car.slipping[i] = a; most += can; if (books && slip > 0) books.over = Math.max(books.over, Math.sqrt(fx * fx + fy * fy) / can); rubs[i] += Math.max(0, -(fx * sx + fy * ly)) * dt;
      }
      forces[i] = fx; const X_ = i < 2 ? fx * cos - fy * sin : fx, Y_ = i < 2 ? fx * sin + fy * cos : fy; let ex = -load * climbX[i], ey = -load * climbY[i]; // the slope's own push, by what stands on this wheel: weight, wings, the road that comes up at it
      let inX = X_, inY = Y_; if (ploughs[i]) { const p = Math.sqrt(px * px + py * py), f = ploughs[i] * load / (p + 0.4); ex -= f * px; ey -= f * py; inX -= f * px; inY -= f * py; if (books) books.rolling += f * (p * p + (px * climbX[i] + py * climbY[i]) * upRate) * dt; }
      byZ += inX * climbX[i] + inY * climbY[i]; // (these forces lie in the road: where it climbs or leans, a part of them lifts the car or presses it down. Braking downhill lifts it, a bend that leans presses it into the road)
      if (books) { pushX[i] = X_; pushY[i] = Y_; }
      along += X_; across += Y_; byX += ex; byY += ey; moment += X[i] * (Y_ + ey) - Y[i] * (X_ + ex);
    }
    // the floor's corners, where they touch
    let pressed = 0, scrapeX = 0, scrapeY = 0; for (let i = 0; i < 4; i++) { const deep = dips(ground, up, nose, tilt, i); if (deep <= 0) continue; const rate = dips(rise, upRate, noseRate, tiltRate, i) + REST + FLOOR.clear, f = Math.max(0, FLOOR.stiff * deep + FLOOR.damper * rate); if (f <= 0) continue;
      const px = vx - r * FY[i], py = vy + r * FX[i], p = f * FLOOR.rubs / (Math.sqrt(px * px + py * py) + 0.1), cx = (climbX[0] + climbX[1] + climbX[2] + climbX[3]) / 4, cy = (climbY[0] + climbY[1] + climbY[2] + climbY[3]) / 4, fx = -p * px - f * cx, fy = -p * py - f * cy; pressed += f; lift += f; pitch += f * FX[i]; roll -= f * FY[i]; scrapeX += fx; scrapeY += fy; moment += FX[i] * fy - FY[i] * fx;
      if (books) { books.bumps -= (fx * px + fy * py) * dt; books.dampers += (f - FLOOR.stiff * deep) * rate * dt; books.bumps -= f * (rate + upRate + FX[i] * noseRate - FY[i] * tiltRate) * dt; } }
    if (pressed) { along += scrapeX; across += scrapeY; car.scrape += pressed / parts; }
    // the motor: as much torque as it has, or as its power leaves at this speed; none beyond its highest speed. Nothing takes it back when the rear tyres let go: that is the driver's own foot
    const axle = (w[2] + w[3]) / 2, ask = back * car.throttle * (back < 0 ? clamp((REVERSE * car.throttle + vx) * 1.5, 0, 0.5) : clamp((CAR.fastest / R - axle) / 2, 0, 1)); let give = ask * twistAt(Math.abs(axle));
    torque += (give - torque) * (1 - Math.exp(-dt / 0.02));
    const differ = w[2] - w[3], hold = CAR.preload + CAR.lock * Math.abs(torque), /* (dry friction: as much as it takes to turn both together, what the road does to them included, and no more than it has) */ between = clamp(differ * INERTIA[2] / 2 / dt - (forces[2] - forces[3]) * R / 2, -hold, hold); const old2 = w[2], old3 = w[3], old0 = w[0], old1 = w[1];
    // each wheel by its own balance: what drives it, what the road holds against it, and what rubs (brake and rolling), which can stop it and never turn it round
    let left = torque / 2 - between - forces[2] * R, right = torque / 2 + between - forces[3] * R; const sum = (left + right) / (INERTIA[2] + CAR.motor / 2), split = (left - right) / INERTIA[2];
    turnings[0] = -forces[0] * R / INERTIA[0]; turnings[1] = -forces[1] * R / INERTIA[1]; turnings[2] = (sum + split) / 2; turnings[3] = (sum - split) / 2;
    for (let i = 0; i < 4; i++) { w[i] += turnings[i] * dt; stops[i] = i < 2 ? askF : askR; held4[i] = 0; }
    for (let round = 0; round < 2; round++) for (let i = 0; i < 4; i++) { // (the rear wheels share the motor's inertia: what stops one is felt by the other, so they are asked twice)
      const most = (stops[i] + TYRE.rolling * loads[i] * R) * dt, easy = i < 2 ? 1 / INERTIA[i] : OWN, was = w[i], before = held4[i]; held4[i] = clamp(before - was / easy, -most, most); const by = held4[i] - before; w[i] = was + easy * by; if (i > 1) w[5 - i] += OTHER * by;
      if (books && by) { const lost = -by * (was + w[i]) / 2, part = stops[i] * dt / most; books.brakes += lost * part; books.rolling += lost * (1 - part); }
    }
    for (let i = 0; i < 4; i++) car.turned[i] += w[i] * dt;
    // the body: over the ground ...
    const airX = (pressF * (climbX[0] + climbX[1]) + pressR * (climbX[2] + climbX[3])) / 2, airY = (pressF * (climbY[0] + climbY[1]) + pressR * (climbY[2] + climbY[3])) / 2, /* (the wings press square to the road, not to the horizon) */ airZ = -wakeD * v * (vx * (climbX[0] + climbX[1] + climbX[2] + climbX[3]) + vy * (climbY[0] + climbY[1] + climbY[2] + climbY[3])) / 4, ax = (along + byX + airX - wakeD * v * vx) / M, ay = (across + byY + airY - wakeD * v * vy) / M, ux = vx + ax * dt, uy = vy + ay * dt, was = r; r += moment / CAR.yaw * dt; if (books) { // (everything with the speed in the middle of the part)
      const mx = (vx + ux) / 2, my = (vy + uy) / 2, mr = (was + r) / 2, nods = H * noseRate, leans = H * tiltRate, mean = [(old0 + w[0]) / 2, (old1 + w[1]) / 2, (old2 + w[2]) / 2, (old3 + w[3]) / 2]; books.air += (wakeD * v * (vx * mx + vy * my) - airZ * upRate - airX * mx - airY * my + pressF * (upRate + A * noseRate) + pressR * (upRate - B * noseRate)) * dt; books.motor += torque * (mean[2] + mean[3]) / 2 * dt; books.between += between * (mean[2] - mean[3]) * dt;
      for (let i = 0; i < 4; i++) { const px = mx - mr * Y[i] + nods, py = my + mr * X[i] - leans; books.tyres -= (pushX[i] * px + pushY[i] * py + (pushX[i] * climbX[i] + pushY[i] * climbY[i]) * upRate - forces[i] * R * mean[i]) * dt; books.bumps -= loads[i] * (rise[i] - climbX[i] * px - climbY[i] * py) * dt; }
    }
    vx = ux; vy = uy; car.x += (vx * c - vy * n) * dt; car.y += (vx * n + vy * c) * dt; const by = r * dt, cb = Math.cos(by), nb = Math.sin(by), old = vx; vx = old * cb + vy * nb; vy = vy * cb - old * nb; const oc = c; c = c * cb - n * nb; n = n * cb + oc * nb; angle += by;
    // ... and on its springs: what the tyres push sideways and along acts H below its middle, so load moves to the outer wheels, forward under the brake and back under the motor
    upRate += ((lift + byZ + airZ - pressF - pressR) / SPRUNG - G) * dt; noseRate += (pitch - pressF * A + pressR * B + H * along) / CAR.pitch * dt; tiltRate += (roll - H * across) / CAR.roll * dt; up += upRate * dt; nose += noseRate * dt; tilt += tiltRate * dt;
    for (let i = 0; i < 4; i++) { hubRates[i] += ((loads[i] - feet[i]) / CAR.hub - G) * dt; hubs[i] += hubRates[i] * dt; ground[i] += rise[i] * dt; }
    gx += ax - (byX + airX) / M; gy += ay - (byY + airY) / M; tx += along - scrapeX; ty += across - scrapeY; held += most;
  }
  car.heading += angle; car.speed = vx; car.side = vy; car.turn = r; car.up = up; car.nose = nose; car.tilt = tilt; car.upRate = upRate; car.noseRate = noseRate; car.tiltRate = tiltRate; car.wheels = clamp(steer, -STEER_MOST, STEER_MOST); car.torque = torque;
  felt.ax = gx / parts; felt.ay = gy / parts; felt.along = tx / parts; felt.across = ty / parts; felt.most = held;
}
const felt = { ax: 0, ay: 0, along: 0, across: 0, most: 0 };

// ---- what the picture, the ear and the points are told ----
function tell(car) {
  const { speed: vx, side: vy, loads, slips, spinning, ground, smoke, turned } = car, v = Math.sqrt(vx * vx + vy * vy), real = smooth((v - 1.5) / 3) * (car.back ? 0 : 1), u = Math.max(Math.abs(vx), 3.5), k = 1 - Math.exp(-STEP / 0.05);
  car.hand = -car.wheels / STEER_MOST; car.slide = Math.atan2(vy, Math.max(Math.abs(vx), 1)) * real; car.slipFront = (car.wheels - Math.atan2(vy + A * car.turn, u)) * real; car.slipRear = -Math.atan2(vy - B * car.turn, u) * real;
  car.ax += (felt.ax - car.ax) * k; car.ay += (felt.ay - car.ay) * k; const all = loads[0] + loads[1] + loads[2] + loads[3], full = M * G + CAR.down * Math.max(0, vx) ** 2; car.light = clamp((1 - all / full) * 2, 0, 1);
  let lock = 0, spin = 0; for (let i = 0; i < 4; i++) { const roll = spinning[i] * R, over = Math.max(v, Math.abs(roll)), gap = over > 1.5 && loads[i] > 0 ? (roll - vx) / over : 0; if (i < 2) lock = Math.max(lock, clamp((-gap - 0.2) / 0.6, 0, 1) * real); else spin = Math.max(spin, clamp((gap - 0.16) / 0.4, 0, 1)); // a wheel that hangs in the air does not count
    const heat = car.on[i] === 'road' || car.on[i] === 'kerb' ? clamp((rubs[i] / STEP - 6000) / 16000, 0, 1) : 0; smoke[i] += (heat - smoke[i]) * (heat > smoke[i] ? k : 1 - Math.exp(-STEP / 0.15)); }
  car.lock += (lock - car.lock) * k; car.spin = car.back ? 0 : car.spin + (spin - car.spin) * k;
  car.circle[0] += (clamp(felt.along / Math.max(1, felt.most), -1, 1) - car.circle[0]) * k; car.circle[1] += (clamp(felt.across / Math.max(1, felt.most), -1, 1) - car.circle[1]) * k; car.rubbing[0] = Math.min(2, Math.max(slips[0], slips[1])); car.rubbing[1] = Math.min(2, Math.max(slips[2], slips[3]));
  const axle = (spinning[2] + spinning[3]) / 2; car.motor = clamp(Math.abs(axle) * R / CAR.fastest, 0, 1); car.drive = clamp(car.torque * axle / CAR.power, -1, 1); car.rolled[0] = (turned[0] + turned[1]) / 2; car.rolled[1] = (turned[2] + turned[3]) / 2;
  // the plane under the four tyres, and how the body stands on it: heave (m, plus up), dive (rad, plus nose up), lean (rad, plus left side low)
  const [a, b, d, e] = ground, { bumps } = car, flat = [a - bumps[0], b - bumps[1], d - bumps[2], e - bumps[3]], pitch = (flat[0] + flat[1] - flat[2] - flat[3]) / 2 / L, roll = -(flat[0] + flat[2] - flat[1] - flat[3]) / 2 / T, mid = (flat[2] + flat[3]) / 2 + pitch * B; car.z = mid; car.pitch = Math.atan(pitch); car.roll = Math.atan(roll);
  car.heave = car.up - mid + REST; car.dive = car.nose - pitch; car.lean = car.tilt - roll; let shake = 0; for (let i = 0; i < 4; i++) shake += car.on[i] === 'road' || !loads[i] ? 0 : car.on[i] === 'kerb' ? 0.25 : 0.18; car.shake = shake * clamp(v / 14, 0, 1); const { on, under } = car, worse = { road: 0, kerb: 1, grass: 2, gravel: 3 }; under[0] = worse[on[0]] >= worse[on[2]] ? on[0] : on[2]; under[1] = worse[on[1]] >= worse[on[3]] ? on[1] : on[3];
}
const REST = (() => { const f = (load) => load / 2 / TYRE.upright + (load / 2 - CAR.hub * G) / CAR.spring, front = f(M * G * B / L), rear = f(M * G * A / L); return rear + (front - rear) * B / L; })(); // how deep it sits standing
// Everything that moves or is stretched, in joules (tests): what it has must change by what the motor gives less what is rubbed away.
export function energy(car) {
  let sum = M * (car.speed ** 2 + car.side ** 2) / 2 + CAR.yaw * car.turn ** 2 / 2 + SPRUNG * (car.upRate ** 2 / 2 + G * car.up) + CAR.pitch * car.noseRate ** 2 / 2 + CAR.roll * car.tiltRate ** 2 / 2 + CAR.motor * ((car.spinning[2] + car.spinning[3]) / 2) ** 2 / 2; const dip = (i) => car.hubs[i] - car.up - X[i] * car.nose + Y[i] * car.tilt;
  for (let i = 0; i < 4; i++) { const x = dip(i), d = Math.max(0, car.ground[i] - car.hubs[i]); sum += CAR.hub * (car.hubRates[i] ** 2 / 2 + G * car.hubs[i]) + INERTIA[i] * car.spinning[i] ** 2 / 2 + TYRE.upright * d * d / 2 + CAR.spring * Math.max(0, x) ** 2 / 2 + CAR.bump * (Math.max(0, x - BUMP) ** 2 + Math.max(0, DROOP - x) ** 2) / 2; }
  for (let i = 0; i < 4; i++) { const deep = Math.max(0, dips(car.ground, car.up, car.nose, car.tilt, i)); sum += FLOOR.stiff * deep * deep / 2; }
  return sum + BARF * (dip(0) - dip(1)) ** 2 / 2 + BARR * (dip(2) - dip(3)) ** 2 / 2;
}
export const newBooks = () => ({ motor: 0, air: 0, tyres: 0, brakes: 0, rolling: 0, dampers: 0, between: 0, bumps: 0, over: 0 }); // put it into car.books and it is kept
// Where it is on the course (drive-touch.js keeps it on this side of the barrier).
export function settle(car, way) { const at = locate(way, car.x, car.y, car.s); car.s = at.s; car.across = at.across; }

// ---- how fast each place of the course can be taken on the driving line with a share of the car's grip: m/s for each node (worked out once for each pair of shares) ----
const paces = new WeakMap(), TURNS = 75, SWING = 5; // m/s^3, how quickly the side pull can go from one side to the other; nodes over which that is looked at
export function paceOf(way, corner = 1, brake = corner) {
  let mine = paces.get(way); if (!mine) paces.set(way, mine = new Map()); const key = Math.round(corner * 1000) * 4096 + Math.round(brake * 1000), bends = way.lineBend, arch = way.lineArch ?? way.arch; if (mine.has(key)) return mine.get(key);
  const { n, step } = way, v = new Float64Array(n + 1), FAST = CAR.fastest, needs = (i, u) => needAt(u * u * bends[i], u, arch[i], way.bank[i]), leans = (i, u) => needs(i, u) * Math.tan(way.bank[i]), side = (i, u) => Math.abs(needs(i, u)), can = (i, u) => pullAt(u, { arch: arch[i], lean: leans(i, u) }) * corner, swing = Float64Array.from({ length: n + 1 }, (_, i) => Math.abs(bends[(i + SWING) % n] - bends[(i - SWING + n) % n]) / (2 * SWING * step)), flick = (i) => Math.cbrt(TURNS * corner / Math.max(1e-6, swing[i])); // (from one bend into the other a car has to lean over: that takes its time, so the change of side pull is limited too)
  for (let i = 0; i <= n; i++) { let low = 3, high = Math.max(4, Math.min(FAST, flick(i))); if (side(i, high) <= can(i, high)) low = high; else for (let k = 0; k < 24; k++) { const u = (low + high) / 2; if (side(i, u) <= can(i, u)) low = u; else high = u; } v[i] = low; }
  const left = (i, u) => Math.sqrt(Math.max(0.03, 1 - Math.min(1, side(i, u) / Math.max(1, can(i, u))) ** 2)), against = (i, u) => againstAt(u) + G * way.slope[i];
  for (let round = 0; round < 2; round++) for (let i = n; i > 0; i--) { const u = v[i], stop = stopAt(u) * pressAt(u, arch[i], leans(i, u)) * brake * left(i, u) + against(i, u); v[i - 1] = Math.min(v[i - 1], Math.sqrt(u * u + 2 * Math.max(0, stop) * step)); if (i === 1) v[n] = Math.min(v[n], v[0]); }
  for (let round = 0; round < 2; round++) for (let i = 0; i < n; i++) { const u = v[i], go = Math.min(goAt(u), holdsAt(0) * 0.9 * pressAt(u, arch[i], leans(i, u)) * left(i, u)) - against(i, u); v[i + 1] = Math.min(v[i + 1], Math.sqrt(Math.max(4, u * u + 2 * go * step))); if (i === n - 1) v[0] = Math.min(v[0], v[n]); }
  mine.set(key, v); return v;
}
// How hard one would have to brake now (m/s^2) to come through everything ahead at `pace`; 0 when nothing asks for it. late: s until the brake bites.
export function askedStop(way, pace, s, speed, late = 0.12, far = 24 + 2.8 * speed) { // (far: m looked ahead, 170 at full speed: twice what the brakes need)
  let most = 0; for (let d = 4; d <= far; d += 3 + d * 0.02) { const v = read(way, pace, s + d); if (v < speed) most = Math.max(most, (speed * speed - v * v) / 2 / Math.max(1.5, d - speed * late)); } return most;
}
export { curve };
