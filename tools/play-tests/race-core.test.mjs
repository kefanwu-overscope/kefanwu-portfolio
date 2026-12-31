// The shared car, steering, chance and course of the two driving plays: play/20270204/race-core.js, race-course.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as R from '../../play/20270204/race-core.js';
import * as C from '../../play/20270204/race-course.js';
import { LINE } from '../../assets/model-tour/brake-track-20261227/track.js';

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');
const near = (a, b, most, text = '') => assert.ok(Math.abs(a - b) <= most, `${text} ${a} is not within ${most} of ${b}`);
const cores = ['race-core.js', 'race-course.js', 'steering-core.js', 'steering-course.js', 'brake-core.js'];

test('the rules use no clock, no chance of their own, no page and no three.js; and no power figure', () => {
  for (const name of cores) {
    const all = read(`play/20270204/${name}`), code = all.replace(/\/\/.*$/gm, '');
    for (const word of [/Math\.random/, /\bDate\b/, /performance/, /setTimeout|requestAnimationFrame/, /\bdocument\b|\bwindow\b/, /three/i, /\bfetch\b/]) assert.doesNotMatch(code, word, `${name} ${word}`);
    assert.doesNotMatch(all, /\bk\s?W\b/, name);
    assert.doesNotMatch(all, /trace\.js['"]/, name); // the project's own simulated run does not drive a game
  }
  assert.doesNotMatch(read('tools/studio-play-20270119/race.md'), /\bk\s?W\b/);
});

test('the published numbers are still what the site says', () => {
  const cases = read('case-study-data.js'), extra = read('case-study-supplements.js'), data = read('project-data.js');
  assert.match(cases, /Mk\.7 had 5° when new and 10° after approximately 40 km/); assert.match(cases, /About 1°\. Mk\.7 had 5° when new/);
  assert.deepEqual({ ...R.FREE_PLAY }, { now: 1, mk7: 5, mk7Worn: 10 });
  assert.match(data, /4\.0 in\/rev rack speed/); near(R.RACK_TRAVEL, 4 * 0.0254, 1e-9);
  assert.match(extra, /295 kg including driver/); assert.equal(R.CAR.mass, 295);
});

test('free play: the far side waits for the whole gap, at the start and at every reversal', () => {
  for (const play of [0, 1, 5, 10]) {
    let far = -play / 2, moved = null; // the hand has just pushed left: the gap is closed on that side
    for (let near = 0; near <= 20; near += 0.01) { const next = R.lash(far, near, play); if (next > far + 1e-12 && moved === null) moved = near; far = next; }
    near(moved ?? 0, 0, 0.011); near(far, 20 - play / 2, 0.011);
  }
  let far = 0; for (let n = 0; n <= 30; n += 0.01) far = R.lash(far, n, 5); far = R.lash(far, 30, 5); // now back
  const held = far; let back = 30; while (R.lash(far, back, 5) === held) { back -= 0.01; } near(30 - back, 5, 0.02, 'dead travel at a reversal');
  // A swing of 20 degrees each way arrives as 20 minus half the gap.
  let most = 0; far = 0; for (let i = 0; i < 4000; i++) { far = R.lash(far, 20 * Math.sin(i / 100), 5); if (i > 700) most = Math.max(most, Math.abs(far)); } near(most, 17.5, 0.01);
});

test('rack: one turn of the hand wheel is 4.0 inches of rack', () => {
  near(R.roadAngle(360) * R.STEER_ARM, 0.1016, 1e-12); near(R.WHEEL_PER_ROAD, 360 / (R.roadAngle(360) / R.DEG), 1e-9);
  assert.ok(R.WHEEL_PER_ROAD > 3 && R.WHEEL_PER_ROAD < 6);
});

const round = (steer, speed, seconds = 6, dt = R.STEP) => { const car = R.newCar(0, 0, 0, speed); for (let i = 0; i < seconds / dt; i++) R.moveCar(car, steer, R.CAR.mass * 3 * (speed - car.speed), dt); return car; };
test('car: slow, it rolls round the circle of its wheelbase', () => { for (const deg of [3, 8, 15]) { const car = round(deg * R.DEG, 3); near(car.speed / car.turn, R.CAR.wheelbase / Math.tan(deg * R.DEG), 0.05 * R.CAR.wheelbase / Math.tan(deg * R.DEG)); } });
test('car: in a steady bend the side pull is speed times turning, the axles share it by their loads, and it stays under the grip', () => {
  const car = round(5 * R.DEG, 12); near(car.pull, car.turn * car.speed, 0.02);
  const most = Math.max(...[8, 12, 16, 20, 25].map((deg) => round(deg * R.DEG, 14).pull)); assert.ok(most < R.CAR.gripRear * R.G && most > 1.1 * R.G, `${most / R.G}`);
  const far = round(20 * R.DEG, 14), edge = round(11 * R.DEG, 14); assert.ok(far.speed / far.turn > 0.97 * edge.speed / edge.turn, 'more steering than the tyres can use does not turn it tighter');
  assert.ok(Math.abs(far.slipFront) > Math.abs(far.slipRear), 'it runs wide, it does not spin'); assert.ok(far.gripUsed > 1);
});
test('car: left and right are mirror images; straight stays straight', () => {
  const a = round(6 * R.DEG, 11, 3), b = round(-6 * R.DEG, 11, 3); near(a.x, b.x, 1e-9); near(a.y, -b.y, 1e-9);
  const car = round(0, 12, 10); near(car.y, 0, 1e-12); near(car.x, 120, 1e-6);
});
test('car: free rolling to a stop, and braking distance', () => {
  const car = R.newCar(0, 0, 0, 20); let ticks = 0; while (car.speed > 0 && ticks < 5000) { R.moveCar(car, 0, -10 * R.CAR.mass); ticks++; } near(car.x, 20 * 20 / 20, 0.15); assert.equal(car.speed, 0);
  for (let i = 0; i < 1200; i++) R.moveCar(car, 0.4, 0); assert.ok(Number.isFinite(car.x) && Math.abs(car.turn) < 1e-9);
});
test('car: the step is small enough: a quarter of it gives the same path', () => {
  const run = (dt) => { const car = R.newCar(0, 0, 0, 12); for (let i = 0; i * dt < 6 - 1e-9; i++) R.moveCar(car, 7 * R.DEG * Math.sin(i * dt * 2.6), 0, dt); return car; };
  const a = run(R.STEP), b = run(R.STEP / 4); near(a.x, b.x, 0.12); near(a.y, b.y, 0.25); near(a.heading, b.heading, 0.02);
});
test('car: violent steering never breaks it', () => {
  for (let seed = 1; seed <= 40; seed++) { const car = R.newCar(0, 0, 0, 25 * R.chance(seed, 0)); for (let i = 0; i < 6000; i++) { R.moveCar(car, (R.chance(seed, i >> 4) - 0.5) * 1.2, (R.chance(seed + 50, i >> 5) - 0.6) * 4000); } for (const [k, v] of Object.entries(car)) assert.ok(Number.isFinite(v), k); assert.ok(Math.abs(car.turn) < 12 && Math.abs(car.side) < 40); }
});

test('hand: pointer, key, tap and letting go', () => {
  const turn = (input, seconds, from = 0) => { let w = from; for (let i = 0; i < Math.round(seconds / R.STEP); i++) w = R.turnHand(w, input); return w; };
  near(turn({ steer: 0.5 }, 0.5), R.WHEEL_MOST / 2, 1e-9); near(turn({ steer: 9 }, 1), R.WHEEL_MOST, 1e-9);
  assert.ok(turn({ steer: 1 }, 0.02) < 14, 'no hand jumps');
  near(turn({ key: 1 }, 1), R.KEY_MOST, 1e-9); near(turn({ key: -1 }, 1), -R.KEY_MOST, 1e-9);
  const tap = turn({ key: 1 }, 0.06); assert.ok(tap > 5 && tap < 12, `a tap is a small correction: ${tap}`);
  near(turn({}, 1, 30), 0, 1e-9); near(turn(null, 1, 30), 0, 1e-9); near(turn({ steer: NaN }, 1, 30), 0, 1e-9);
  assert.ok(30 - turn({ key: -1 }, 0.05, 30) > 1.9 * (30 - turn({}, 0.05, 30)), 'the other key brings it back faster');
});
test('chance: the same pair gives the same number, spread evenly', () => {
  assert.equal(R.chance(3, 9), R.chance(3, 9)); assert.notEqual(R.chance(3, 9), R.chance(4, 9));
  const bins = new Array(10).fill(0); let sum = 0; for (let i = 0; i < 20000; i++) { const v = R.chance(i % 100, i); assert.ok(v >= 0 && v < 1); bins[Math.floor(v * 10)]++; sum += R.scatter(7, i); }
  for (const n of bins) near(n, 2000, 250); near(sum / 20000, 0, 0.02);
});

// ---- the course ----
const points = []; for (let i = 0, x = 0, y = 0; i < LINE.length; i += 2) { x += LINE[i]; y += LINE[i + 1]; points.push([x / 10, -y / 10]); }
test('course: the road follows the published line, closed, evenly divided, as long as it but for the rounded bends; drawn larger by one number', () => {
  const { middle, step, length } = C.course(); assert.equal(middle.length, C.NODES); assert.ok(length / C.LARGER > 1217.6 * 0.96 && length / C.LARGER < 1217.6, `${length}`);
  let worst = 0; for (const [x, y] of middle.map((p) => p.map((v) => v / C.LARGER))) { let best = 1e9; for (let i = 1; i < points.length; i++) { const [a, b] = points[i - 1], [c, d] = points[i], l = (c - a) ** 2 + (d - b) ** 2 || 1, u = R.clamp(((x - a) * (c - a) + (y - b) * (d - b)) / l, 0, 1); best = Math.min(best, Math.hypot(x - a - (c - a) * u, y - b - (d - b) * u)); } worst = Math.max(worst, best); }
  assert.ok(worst < 2.2, `farthest from the published line, at its true size: ${worst}`);
  for (let i = 0; i < C.NODES; i++) near(Math.hypot(middle[(i + 1) % C.NODES][0] - middle[i][0], middle[(i + 1) % C.NODES][1] - middle[i][1]), step, 0.12);
  assert.equal(C.ROAD >= 4.5, true); // Formula SAE rules, endurance: at least 4.5 m
});
test('course: it never touches itself, and the driving line stays on the road', () => {
  const { middle, step, aside } = C.course(); let least = 1e9; for (let i = 0; i < C.NODES; i++) for (let j = i + 20; j < C.NODES; j++) if (C.NODES - j + i > 20) least = Math.min(least, Math.hypot(middle[i][0] - middle[j][0], middle[i][1] - middle[j][1]));
  assert.ok(least > C.ROAD * 2, `${least}`); assert.ok(aside.every((v) => Math.abs(v) <= C.ROAD / 2 - R.CAR.wide / 2)); assert.ok(step < 2.1);
});
test('course: placeOn finds a point back from a hint, across the timing line too', () => {
  const { length, normal, step, middle } = C.course();
  for (let i = 0; i < C.NODES; i += 7) for (const off of [-2.5, 0, 2.5]) { const at = C.placeOn(middle[i][0] + normal[i][0] * off, middle[i][1] + normal[i][1] * off, i * step - 3); near(at.across, off, 0.3); near(((at.s - i * step + length * 1.5) % length) - length / 2, 0, 1.6); }
  const a = C.roadAt(0), b = C.roadAt(length); near(a.x, b.x, 1e-6); near(a.lineY, b.lineY, 1e-6);
});
