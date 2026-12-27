// AURA's whole robot (project-model-tour-aura-robot-20270113.js): how it drives, against the plain geometry of it; its sizes; what is on the stage when it stands
// together. The sweep for parts that run into each other: tools/model-tour/aura-tour/clearance.mjs.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { buildTimeline, channelAt } from '../../project-model-tour-20261221.js';
import { AXLE, SECOND_MODULE_MM, UNITS_PER_MM as MM } from '../../project-model-tour-aura-kit-20261223.js';
import { anglesAt, BATTERY, bendAt, BOARD, CAR, centreAt, CLOSER, driveAt, DRIVEN_MM, FOOT, INNER, isRobot, REAR, robotAt, ROBOT_CHANNELS, ROBOT_PARTS, TRACK, TURN, TURNED, WHEELBASE } from '../../project-model-tour-aura-robot-20270113.js';
import { RIG, TOUR } from '../../project-model-tour-aura-20261223.js';

const root = new URL('../../', import.meta.url), PACKAGE = 'assets/studio-motion/aura-20261223/', DEG = Math.PI / 180, TAU = 2 * Math.PI;
const manifest = JSON.parse(readFileSync(new URL(PACKAGE + readdirSync(new URL(PACKAGE, root)).find((f) => f.startsWith('sets-manifest.')), root), 'utf8')), state = RIG.prepare(manifest), timeline = buildTimeline(TOUR);
const start = (id) => timeline.beats.find((beat) => beat.id === id).start, channelsAt = (t) => Object.fromEntries(RIG.channels.map((name) => [name, channelAt(timeline, t, name)])), poseAt = (t) => RIG.pose(state, { channels: channelsAt(t), t, channelsAt });
const place = (pose, name) => { const spec = ROBOT_PARTS.find((part) => part.name === name); return RIG.transform(state, pose, { spec, name, group: spec.group }); };
const along = (from = 0, to = DRIVEN_MM, step = 25) => Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, k) => from + k * step);

test('Sizes: the wheels stand as they were measured on the robot, the other front module with them, the board over all four', () => {
  assert.deepEqual([TRACK, WHEELBASE], [493, 492]); assert.ok(Math.abs(CLOSER / MM - (TRACK - SECOND_MODULE_MM)) < 1e-9);
  assert.deepEqual([BOARD.x[1] - BOARD.x[0], BOARD.v[1] - BOARD.v[0], BOARD.w[1] - BOARD.w[0]].map(Math.round), [765, 720, 44]);
  assert.ok(BOARD.v[0] < -WHEELBASE - AXLE && BOARD.v[1] > AXLE);
  const { position } = ROBOT_PARTS.find(({ name }) => name === 'Robot board').build(); for (const k of [0, 1, 2]) { let [low, high] = [Infinity, -Infinity]; for (let i = k; i < position.length; i += 3) { low = Math.min(low, position[i]); high = Math.max(high, position[i]); } const [a, b] = [[BOARD.x[0], BOARD.v[0], BOARD.w[0]], [BOARD.x[1], BOARD.v[1], BOARD.w[1]]].map((p) => robotAt(...p)[k]); assert.ok(Math.abs(low - a) < 1e-5 && Math.abs(high - b) < 1e-5); }
});

test('The turn: the inside wheel further round than the outside one, by the wheelbase and the track, both square to the one point on the rear axle\'s line', () => {
  const steady = bendAt((TURN[0] + TURN[1]) / 2), [inner, outer] = anglesAt(steady);
  assert.ok(Math.abs(inner - INNER) < 1e-9 && inner < 38 * DEG); assert.ok(outer > 21 * DEG && outer < 22 * DEG);
  for (const s of along(TURN[0] - 200, TURN[1] + 200)) {
    const [a, b] = anglesAt(bendAt(s)), c = centreAt(bendAt(s)); assert.ok(Math.abs(1 / Math.tan(b) - 1 / Math.tan(a) - TRACK / WHEELBASE) < 1e-9);
    for (const [angle, x] of [[a, -TRACK / 2], [b, TRACK / 2]]) assert.ok(Math.abs((x - c[0]) * -Math.sin(angle) + (0 - c[1]) * Math.cos(angle)) < 1e-6, 'its axle points at the centre');
  }
});

test('Every wheel rolls: no foot slides sideways, and each goes round just as far as it travels', () => {
  for (const s of along(0, DRIVEN_MM - 1, 13)) {
    const a = driveAt(s), b = driveAt(s + 1), middle = driveAt(s + 0.5);
    for (let i = 0; i < 4; i++) {
      const heading = middle.turn + (i < 2 ? middle.angles[i] : 0), d = [b.feet[i][0] - a.feet[i][0], b.feet[i][1] - a.feet[i][1]], ahead = -d[0] * Math.sin(heading) + d[1] * Math.cos(heading), aside = d[0] * Math.cos(heading) + d[1] * Math.sin(heading);
      assert.ok(Math.abs(aside) < 0.01, `wheel ${i} slides ${aside} mm in 1 at ${s}`); assert.ok(Math.abs(ahead - (b.rolls[i] - a.rolls[i]) * AXLE) < 0.005, `wheel ${i} at ${s}`);
    }
  }
  const end = driveAt(DRIVEN_MM); assert.ok(TURNED > 45 * DEG && TURNED < 60 * DEG); assert.ok(Math.abs(end.rolls[0] / TAU - Math.round(end.rolls[0] / TAU)) < 1e-6, 'the left front wheel ends as it began'); assert.deepEqual(end.angles.map((v) => Math.abs(v)), [0, 0]);
});

test('On the stage: the modules take the drive\'s own angles and turns, the chains run with them, the rear wheels stand under their forks', () => {
  const t0 = start('turn'); let before = null;
  for (let t = t0; t < t0 + 9.6; t += 0.1) {
    const pose = poseAt(t), drive = driveAt(channelsAt(t).go); assert.deepEqual([pose.first.steer, pose.second.steer], drive.angles); assert.deepEqual([pose.first.wheel, pose.second.wheel], drive.rolls.slice(0, 2));
    if (before && drive.s > before.s + 1) assert.notEqual(pose.chains.drive.key, before.key); before = { s: drive.s, key: pose.chains.drive.key };
  }
  const pose = poseAt(t0 + 0.1), tyre = manifest.nodes.find(({ name }) => name === 'Tyre'), second = RIG.transform(state, pose, { name: 'Second module: Tyre', group: 'second:wheel' });
  for (const [side, name] of [[-1, 'Rear tyre, left'], [1, 'Rear tyre, right']]) { const at = place(pose, name), shift = at.position.map((v, k) => (v - tyre.transform.position[k]) / MM); assert.ok(at.visible); assert.ok(Math.abs(shift[0] - (TRACK / 2 + FOOT + side * REAR)) < 0.5, `${name} ${shift}`); assert.ok(Math.abs(shift[1] + WHEELBASE) < 0.5); }
  assert.ok(second.visible !== false);
});

test('It comes together once, part after part, and is gone before the module is alone again; from the start of a turn to its end nothing but the drive moves', () => {
  const t0 = start('robot'), t1 = start('turn'), solid = ROBOT_PARTS.filter(({ group }) => !['robot_floor', 'robot_car'].includes(group));
  assert.ok(solid.every(({ name }) => !place(poseAt(t0), name).visible)); assert.ok(solid.every(({ name }) => place(poseAt(t1), name).visible)); assert.ok(solid.every(({ name }) => !place(poseAt(start('result') + 0.01), name).visible));
  const arrives = (name) => TOUR.beats[0].channels[name].find(([, v]) => v === 1)[0], order = ['board', 'second', 'rear', 'electronics', 'battery', 'case0', 'case1', 'strap'].map(arrives); assert.deepEqual(order, [...order].sort((a, b) => a - b));
  for (const name of ROBOT_CHANNELS.filter((n) => !['go', 'floor', 'car', 'settle', 'over'].includes(n))) assert.deepEqual([channelsAt(t1)[name], channelsAt(t1 + 9)[name]], [1, 1]);
  // (the last picture of the drive is the first of the next beat: the module as it is stored, and the same view)
  const [a, b] = [TOUR.beats[1].camera.path.at(-1), TOUR.beats[2].camera.path[0]]; for (const key of ['dir', 'margin']) assert.deepEqual(a[key], b[key], key); assert.deepEqual(a.fit, TOUR.beats[2].camera.fit); assert.equal(a.aim, null);
});

test('Built on its back: what is fixed under the board comes while the board lies upside down, and all of it turns as one piece, never through the floor', () => {
  const t0 = start('robot'), own = TOUR.beats[0].channels, over = (t) => channelsAt(t0 + t).over, seen = (t) => ROBOT_PARTS.filter(({ group, build }) => build && group !== 'robot_floor').filter(({ name }) => place(poseAt(t0 + t), name).visible);
  for (const name of ['second', 'rear', 'electronics']) { const from = own[name].findLast(([, v]) => v === 0)[0], to = own[name].find(([, v]) => v === 1)[0]; for (const t of [from + 0.01, to]) assert.ok(over(t) > 0.97, `${name} at ${t}`); }
  for (const name of ['battery', 'case0', 'case1']) assert.ok(over(own[name].findLast(([, v]) => v === 0)[0]) < 0.01, name);
  const bodies = new Map(ROBOT_PARTS.filter((p) => p.build).map((p) => [p.name, p.build().position])), floor = robotAt(0, 0, 0)[2], q = ([x, y, z, w], [a, b, c]) => { const [i, j, k] = [2 * (y * c - z * b), 2 * (z * a - x * c), 2 * (x * b - y * a)]; return [a + w * i + y * k - z * j, b + w * j + z * i - x * k, c + w * k + x * j - y * i]; };
  for (let t = 0.2; t < 6.8; t += 0.1) for (const { name } of seen(t)) { const at = place(poseAt(t0 + t), name), p = bodies.get(name); let low = Infinity; for (let i = 0; i < p.length; i += 3) low = Math.min(low, q(at.quaternion, [p[i], p[i + 1], p[i + 2]])[2] + at.position[2]); assert.ok(low > floor - 0.5 * MM, `${name} is ${(low - floor) / MM} mm off the floor at ${t}`); }
});

test('The battery stands behind the rear edge, clear of the board and the floor; the race car stands on the board, its wheels in the air, its driver in it; it is set down on a standing robot, and rides straight ahead on it', () => {
  assert.ok(BATTERY.v + BATTERY.long / 2 < BOARD.v[0] && BATTERY.foot > 60 && BATTERY.foot < BOARD.w[0] && BATTERY.foot + BATTERY.high > BOARD.w[1]);
  const t0 = start('load-test'), lowest = (name) => { const p = ROBOT_PARTS.find((part) => part.name === name).build().position; let low = Infinity; for (let i = 2; i < p.length; i += 3) low = Math.min(low, p[i]); return low; }, height = (w) => robotAt(0, 0, w)[2];
  const frame = lowest('Race car'), wheels = lowest('Race car wheels'); assert.ok(frame >= height(BOARD.w[1]) - 1e-6 && frame < height(BOARD.w[1] + 2.5)); assert.ok(Math.abs(wheels - height(CAR.rest + CAR.hub - CAR.tyre)) < 0.5 * MM && wheels > height(90));
  let last = null; for (let t = 4.2; t < 10.05; t += 0.1) { const c = channelsAt(t0 + t), pose = poseAt(t0 + t); assert.deepEqual([c.go, c.wheel, c.steer, c.steer2, c.over, c.battery, c.case0, c.strap], [0, 0, 0, 0, 0, 1, 0, 0]); const z = place(pose, 'Race car').position[2]; if (last !== null) assert.ok(z <= last + 1e-9, 'it only comes down'); last = z; }
  assert.equal(last, 0);
  // (the drive: straight on, forward only, from rest to rest; the car and its driver ride with the robot, and the car's own wheels do not turn)
  let gone = 0; for (let t = 10.05; t < 14.4; t += 0.05) { const c = channelsAt(t0 + t), pose = poseAt(t0 + t); assert.ok(c.go >= gone && c.go - gone < 24, `${c.go - gone} mm`); gone = c.go; assert.equal(pose.robot.drive.turn, 0); assert.ok(pose.robot.drive.angles.every((v) => Math.abs(v) < 1e-9)); for (const name of ['Race car', 'Race car wheels', 'Driver']) { const at = place(pose, name); assert.ok(at.visible && Math.hypot(...at.position) < 1e-9); assert.deepEqual([...at.quaternion], [0, 0, 0, 1]); } }
  const turns = driveAt(gone).rolls.map((v) => v / TAU); assert.ok(turns.every((v) => Math.abs(v - 2) < 1e-9), `${turns}`); assert.equal(channelsAt(t0 + 16.4).go, 0);
  assert.ok(TOUR.beats.filter(({ channels }) => channels.car.some(([, v]) => v > 0)).every(({ id }) => id === 'load-test'));
});

test('Plain and nameless: no brand, no name, no size said for the luggage, nothing fetched', () => {
  const source = readFileSync(new URL('project-model-tour-aura-robot-20270113.js', root), 'utf8'); assert.doesNotMatch(source, /fetch\(|https?:|Dakota|Arduino|Raspberry|Jetson|Samsonite|drive\.google|[A-Za-z]:[\\/]/i);
  assert.ok(ROBOT_PARTS.every(({ name }) => isRobot(name))); assert.ok(TOUR.beats.slice(0, 2).every(({ lines, overlays }) => !(overlays || []).length && !lines.length));
  for (const part of ROBOT_PARTS.filter((p) => p.build)) { const { position, index } = part.build(); assert.ok(position.every(Number.isFinite) && index.every((i) => i < position.length / 3), part.name); }
});
