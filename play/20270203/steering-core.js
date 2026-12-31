// The rules of the steering project's game: three laps through cones without a stop. The car drives and brakes by itself, as fast as the line that is really driven
// allows, and faster from lap to lap; the visitor only steers. The hand wheel has free play, and it changes during the run, at places nobody can foresee, between the three
// settings the site publishes: about 1 deg now, 5 deg on Mk.7 when new, 10 deg on Mk.7 after approximately 40 km.
// Counted as in the real event: seconds on the course, 2 more for every cone knocked over, 10 more for a part of the course that was missed. Ours, for play: a cone passed
// within a hand or two and left standing gives a fifth of a second back, so that daring pays, as long as it goes well nine times out of ten.
// Rules only: no THREE, no DOM, no clock, no Math.random. A game: no number in here is a measurement or a result of the project.
// The model, its sources and what the scene needs: tools/studio-play-20270119/steering.md. PLAY: chosen for play; RULES: a public rule book; TEXTBOOK, TYPICAL: usual for the class of car.
import { STEP, CAR, DEG, FREE_PLAY, G, HAND_FASTEST, WHEEL_MOST, WHEEL_PER_ROAD, chance, clamp, lash, mix, newCar, roadAngle, scatter, smooth, towards } from './race-core.js';
import { FEEL, feelOf, keyed, reached, reaching } from './race-hand.js';
import { DRAWN, LAPS, PASS, course } from './steering-course.js';
export { STEP, FREE_PLAY, WHEEL_MOST, DRAWN, LAPS, PASS, course };

// ---- the numbers (all PLAY unless said) ----
export const SETTINGS = Object.freeze([FREE_PLAY.now, FREE_PLAY.mk7, FREE_PLAY.mk7Worn]); // deg of free play (PUBLISHED): 1, 5, 10
export const QUICK = 0.72;         // the front wheels turn this much more for the same rack travel than in race-core
export const CONE_COSTS = 2;       // s for a cone knocked over (RULES: Formula SAE and Formula Student, 2 s)
export const MISS_COSTS = 10;      // s for a part of the course missed or left, once a lap (RULES: Formula Student 2024, D 9.1.7: 10 s in autocross and endurance; Formula SAE: 20 s)
export const CLOSE_GIVES = 0.2, CLOSE_BY = 0.35; // s off for a cone passed so near, m between tyre and cone, that still stands
export const POINTS_FROM = 900;    // s: a run is worth 100 points for every second it stays under this, so that more is better and a hundredth counts
export const CONE = Object.freeze({ radius: 0.135, forgive: 0.05 }); // m: the foot of the drawn cone (0.29 m square), and how far a tyre may brush it
export const WIDE = 8.2;           // m from the road's middle: farther out, or facing backwards, the car is put back before the gate it was heading for
export const WALL = WIDE + 1.1;     // m from the middle: the face of the barrier. The car is put back at once when a corner of it comes there, or to a leg of a light frame across the road
const LEG = 8.1, LEGS = 1.05;      // m from the middle, the inner side of such a leg; m along the road to each side of it
export const FRAMES = Object.freeze(['sweeper', 'offset', 'run', 'hairpin']); export const FRAME_AT = 9; // the parts of the course that begin behind such a frame, and how many m before their first gate it stands
const BACK = 30, BACK_SPEED = 15.5; // m before that gate, m/s
const TOO_LONG = 300;              // s: nobody drives longer than this
// ---- the speed that is shown ----
// car.speed is m/s over the ground as it is drawn: the picture, the lens, the wind and the wheels go by it. The dial, the result and every word say the speed for the course at its true size,
// km/h, which is DRAWN times less; the seconds are the same either way. It never comes to more than SHOWN_MOST.
export const SHOWN_MOST = 110;     // km/h
export const shown = (speed) => 3.6 * speed / DRAWN;
// ---- the car: race-core's outline, weight and tyre curve, with grip, wings, push and brakes of its own. They are told in metres as drawn; at the true size of the course they are those of
// a formula student car on slicks and with wings (TYPICAL, the table in the notes; nothing of it is the project's car) ----
const GRIP = [2.1, 2.45];          // most side force over load, front and rear axle: the rear a little more, so that it runs wide and does not spin
const WING = 0.0004;               // what the wings press the car down with, as a share of its weight for every (m/s)^2
export const PUSHES = 13.9, BRAKES = 20; const POWER = 405, DRAG = 0.002; // m/s^2 at most, both; m^2/s^3 (push times speed); 1/m
// The driver of the pedals. It knows the road ahead and brakes for it, holds back when the gate ahead needs a sharp turn from where the car is (late), and opens the
// throttle only as far as the tyres are not already busy with turning (jerky, or tighter than needed). So a clean, wide, early line is the fast one.
export const PACE = Object.freeze([ // lap by lap: how much of the tyres' grip it plans the bends with, and m/s at most
  Object.freeze({ grip: 0.71, top: 38.4 }), Object.freeze({ grip: 0.83, top: 41.8 }), Object.freeze({ grip: 0.97, top: 45.2 })]);
const LATE = 0.75, EASES = 7.8;      // of the grip: what it allows for reaching the next gate from where the car is; m/s^2 it counts on losing before it is there
// Small things a steady hand has to correct; they are the same for every setting of the free play.
export const UNEVEN = 1.65;        // m/s^2 the ground pushes the car about sideways at 5 deg of free play; with twice as much twice as far, with 1 deg hardly at all: wheels that nobody holds follow every groove
// Inside the free play the hand does not hold the rack. The tyres turn it to where the front wheels run by themselves (TEXTBOOK: trail): in a corner that presses the rack against the hand, so there the free
// play is taken up and the car answers as if there were none; near the middle nothing presses, and the road pushes the rack to and fro in the gap: that is what one feels of it.
const LOOSE = [1.0, 0.9];          // when the free play grows: so much more of the road's push at first, dying out in so many s: the car goes loose, and one catches it
const TRAIL = 22;                  // 1/s, how quickly the tyres turn it
export const RATTLE = 16;          // deg, told at the hand wheel: how far the road would push the rack, if the gap let it: at 1 deg one feels nothing of it, at 10 the car wanders and has to be held
const CLOSES = 45;                 // deg/s: how fast the free play goes from one setting to the next
// ---- when the free play changes ----
export const HOLDS = Object.freeze([7.2, 10.6]); // s a setting lasts at the pace of the pedals' driver; a slower car carries it a little longer (it goes by the way)
const COMMITTED = 0.5;             // s before a gate in which it never changes

export const gripAt = (speed) => GRIP[0] * G * (1 + WING * speed * speed); // m/s^2 of side pull the front tyres can give
// One step of a single-track car (TEXTBOOK), as moveCar() of race-core.js, with this car's grip and wings. steer: rad, plus to the LEFT; push: m/s^2 along; extra: m/s^2 to the left.
const REAR = CAR.wheelbase - CAR.front, HEAVY = [REAR / CAR.wheelbase, CAR.front / CAR.wheelbase], curveWith = (stiff) => (slip) => Math.sin(CAR.tyreShape * Math.atan(stiff * slip)), STIFFS = [CAR.tyreStiff, 20], curve = curveWith(STIFFS[0]), curveR = curveWith(STIFFS[1]), BESTS = STIFFS.map((stiff) => Math.tan(Math.PI / 2 / CAR.tyreShape) / stiff), BEST = BESTS[0]; // (the rear tyres stiffer: they answer before the car has turned too far, so it does not swing past)
export function roll(car, steer, push, dt = STEP, extra = 0) {
  const u = Math.max(car.speed, 2.5), real = smooth((car.speed - 2.5) / 2.5), slipF = steer - Math.atan2(car.side + CAR.front * car.turn, u), slipR = -Math.atan2(car.side - REAR * car.turn, u);
  const down = G * (1 + WING * car.speed * car.speed), along = clamp(0.6 * push / (down * GRIP[0]), -0.98, 0.98), left = Math.sqrt(1 - along * along); // (0.6: how much of the braking the play lets the bends feel)
  const sideF = curve(slipF) * GRIP[0] * HEAVY[0] * down * left, sideR = curveR(slipR) * GRIP[1] * HEAVY[1] * down * left, cos = Math.cos(steer), pull = sideF * cos + sideR;
  const side = car.side + (pull + extra - car.speed * car.turn) * dt, turn = car.turn + CAR.mass * (CAR.front * sideF * cos - REAR * sideR) / CAR.yaw * dt, rolling = car.speed * Math.tan(steer) / CAR.wheelbase;
  car.speed = Math.max(0, car.speed + (push + (car.side * car.turn - sideF * Math.sin(steer)) * real) * dt); car.turn = mix(rolling, turn, real); car.side = mix(rolling * REAR, side, real); car.heading += car.turn * dt;
  const c = Math.cos(car.heading), s = Math.sin(car.heading); car.x += (car.speed * c - car.side * s) * dt; car.y += (car.speed * s + car.side * c) * dt;
  car.slipFront = slipF * real; car.slipRear = slipR * real; car.pull = pull * real; car.gripUsed = Math.min(1.5, Math.max(Math.abs(slipF) / BESTS[0], Math.abs(slipR) / BESTS[1])) * real;
}

// ---- how fast the road lets one go: for each lap a speed for every place on the easy line, and the time to get there ----
const pushAt = (speed) => Math.min(PUSHES, POWER / Math.max(4, speed)) - DRAG * speed * speed;
let paced = null;
export function pace() {
  if (paced) return paced; const { route } = course(), n = route.points.length, gap = route.length / n, bent = Float64Array.from({ length: n }, (_, k) => { let sum = 0; for (let j = -3; j <= 3; j++) sum += Math.abs(route.bends[(k + j + n) % n]) / 7; return sum; });
  const table = PACE.map(({ grip, top }) => {
    const most = grip * GRIP[0] * G, v = Float64Array.from(bent, (bend) => Math.min(top, bend > most * WING ? Math.sqrt(most / (bend - most * WING)) : top));
    for (let k = 2 * n - 1; k >= 0; k--) v[k % n] = Math.min(v[k % n], Math.sqrt(v[(k + 1) % n] ** 2 + 2 * BRAKES * 0.72 * gap)); return v; });
  const read = (list, s) => { const f = s / gap, k = Math.floor(f); return mix(list[((k % n) + n) % n], list[(((k + 1) % n) + n) % n], f - k); };
  // the seconds a car needs that is always as fast as it may be: from a standing start, over all laps, by the metre of the way since the car stood still
  const times = [0], long = course().finish + LAPS * route.length + 20; let speed = 0; for (let m = 0; m < long; m++) { const lap = clamp(Math.floor((m - course().start) / route.length), 0, LAPS - 1), to = Math.min(read(table[lap], m), Math.sqrt(speed * speed + 2 * pushAt(speed))); times.push(times[m] + 2 / Math.max(1, speed + to)); speed = to; }
  return paced = { at: (lap, s) => read(table[clamp(lap, 1, LAPS) - 1], s), seconds: (m) => { const k = clamp(Math.floor(m), 0, times.length - 2); return mix(times[k], times[k + 1], clamp(m - k, 0, 1)); } };
}

// ---- when the free play changes: a list made before the run, from its seed ----
// [{ way, play }]: from so many metres after the start line on, this many degrees. Three stretches for each of the three settings, never the same twice in a row, and as many metres
// of the whole way for each. Of many such lists the one is taken that also shares out the turning of the wheel best, so that two runs are as hard as each other.
let ground = null; // what the lists are made from, worked out once: the way, where the free play may change, the seconds to a place, how much the wheel has turned until there
function planned() {
  if (ground) return ground; const { gates, length, start, route, routeOf } = course(), way = LAPS * length, n = Math.ceil(length / 2), work = [0], spots = [];
  for (let k = 0; k < n; k++) work.push(work[k] + Math.abs(route.at(routeOf(start + (k + 1) * length / n)).bend - route.at(routeOf(start + k * length / n)).bend));
  // just behind a gate, where the next one is still well over COMMITTED away
  for (let lap = 0; lap < LAPS; lap++) gates.forEach((gate, i) => { const next = i + 1 < gates.length ? gates[i + 1].s : gates[0].s + length; for (const u of [0.06, 0.12, 0.18, 0.24, 0.3, 0.36]) { const at = gate.s + u * (next - gate.s); if (next - at > (COMMITTED + 0.1) * pace().at(lap + 1, routeOf(at))) spots.push(at - start + lap * length); } });
  return ground = { way, spots, seconds: (m) => pace().seconds(routeOf(start + m)), worked: (m) => { const lap = Math.floor(m / length); return lap * work[n] + work[Math.min(n, Math.round((m / length - lap) * n))]; } };
}
export function plan(seed, tries = 4000) {
  const { way, spots, seconds, worked } = planned(), own = way / 3, whole = worked(way); let draw = 0, best = null, good = 0; const next = () => chance(seed, 5000 + draw++), behind = (m) => { let a = 0, b = spots.length - 1; while (b - a > 1) { const c = (a + b) >> 1; if (spots[c] < m) a = c; else b = c; } return m - spots[a] < spots[b] - m ? spots[a] : spots[b]; };
  for (let round = 0; round < tries && good < 30; round++) {
    // which one when: it begins with the car as it is now, then by lot
    const left = [2, 3, 3], order = [0]; while (order.length < 9) { const can = [0, 1, 2].filter((k) => left[k] && k !== order.at(-1)); if (!can.length) break; const k = can[Math.floor(next() * can.length)]; left[k]--; order.push(k); } if (order.length < 9) continue;
    const cut = SETTINGS.map(() => { const a = 0.76 + 0.5 * next(), b = 0.76 + 0.5 * next(); return [a / 3, b / 3, 1 - (a + b) / 3]; }), taken = [0, 0, 0], list = []; let m = 0; for (const k of order) { list.push({ way: m ? behind(m) : 0, play: SETTINGS[k] }); m += own * cut[k][taken[k]++]; }
    const held = [0, 0, 0], turned = [0, 0, 0]; let fits = true; for (let i = 0; i < 9 && fits; i++) { const from = list[i].way, to = i < 8 ? list[i + 1].way : way, long = seconds(to) - seconds(from); if (long < HOLDS[0] || long > HOLDS[1]) fits = false; held[order[i]] += to - from; turned[order[i]] += worked(to) - worked(from); }
    if (!fits || held.some((one) => Math.abs(one / own - 1) > 0.04)) continue; good++; const uneven = Math.max(...turned.map((one) => Math.abs(3 * one / whole - 1))); if (!best || uneven < best.uneven) best = { uneven, list };
  }
  return best?.list ?? Array.from({ length: 9 }, (unused, k) => ({ way: k ? behind(k * way / 9) : 0, play: SETTINGS[[0, 2, 1][k % 3]] })); // (should no list fit, which no seed of many thousands has done: nine even stretches)
}

export { BESTS };
// The hand (race-hand.js, the same as in FULL THROTTLE). What it does is told where the rack is: state.ask, the share of the corner it asks for, and angleFor(), deg, how far the rack has to go for that. The free play lies between that and the wheel: whichever way
// the rack is to go, the hand first has to be at that side of the gap. It crosses it as fast as a hand does, with a knock, and from there on the car answers at once.
const CROSSES = 240;               // deg/s, how fast a hand crosses the free play: 0.04 s for ten degrees
const LAST = 2.5;                  // deg of asking within which the hand comes to rest in the middle of the gap
// How far the rack is turned (deg at the hand wheel) so that the front tyres hold best on a round bend at this speed: what the bend itself needs, and the slip the front tyres have more than the rear ones.
const HOLDS_BEST = (() => { let rear = 0, step = BESTS[1] / 400; while (curveR(rear) * GRIP[1] < curve(BEST) * GRIP[0] && rear < BESTS[1]) rear += step; return BEST - rear; })();
const ROUND = (speed) => CAR.wheelbase * gripAt(speed) / Math.max(64, speed * speed), HAND = WHEEL_PER_ROAD / DEG / QUICK, slipFor = (share) => Math.tan(Math.asin(Math.min(1, share)) / CAR.tyreShape) / Math.tan(Math.PI / 2 / CAR.tyreShape);
export const angleFor = (speed, ask) => Math.sign(ask) * Math.min(WHEEL_MOST - 6, (ROUND(speed) * Math.abs(ask) + HOLDS_BEST * slipFor(0.985 * Math.abs(ask))) * HAND);
function handOf(state, input) {
  const { car: { speed } } = state, feel = feelOf(input?.feel), analog = Number.isFinite(input?.steer) && !input.key;
  state.ask = analog ? reached(input.steer, feel) : keyed(state.ask, clamp(+input?.key || 0, -1, 1), feel, STEP, input?.late); const to = angleFor(speed, state.ask);
  // which side of the gap: the one from which the rack is pushed to where it is to go
  const off = to - state.column; if (Math.abs(off) > 0.05) state.pushes = Math.sign(off) === Math.sign(to) || Math.abs(off) > 1 ? Math.sign(off) : Math.sign(to);
  const gap = state.crossing = towards(state.crossing, state.pushes * state.width / 2 * smooth(Math.abs(to) / LAST), CROSSES * STEP); return towards(state.wheel, to + gap, 2 * HAND_FASTEST * STEP);
}
// Where the hand is in the gap: 0 in its middle, 1 or -1 exactly when it pushes the rack to the right or to the left.
const gapAt = (wheel, column, width) => { const gap = width > 0 ? (wheel - column) / (width / 2) : 0; return Math.abs(gap) > 1 - 1e-6 ? Math.sign(gap) : gap; };
const waves = (phases, s, a, b, c) => (Math.sin(s / a + phases[0]) + Math.sin(s / b + phases[1]) + Math.sin(s / c + phases[2])) / 2;

// ---- one run ----
export const degrees = (play) => (typeof play === 'number' ? play : FREE_PLAY[play] ?? FREE_PLAY.now);
// options.play: a setting that stays the whole run ('now', 'mk7', 'mk7Worn' or degrees), for the tests and the table in the notes. Without it, or with any other word (the name of a
// mode), the free play changes, as in the game.
export function create({ seed = 1, options = {} } = {}) {
  const { gates, cones } = course(), stays = typeof options.play === 'number' || options.play in FREE_PLAY, changes = stays ? [{ way: 0, play: degrees(options.play) }] : plan(seed), { play } = changes[0];
  return {
    game: 'cones', seed, tick: 0, time: 0, score: 0, share: 0, events: [],
    car: newCar(0, 0, 0, 0), s: 0, aside: 0, // metres along the road since the car stood still, laps go on counting; metres to the left of its middle
    wild: 1, lap: 0, laps: [], lapTime: 0, best: -1, // the lap one is in, 1 to LAPS (0 before the start); the finished ones { lap, time, cones, missed, total }; seconds in this one; which of the finished ones was the best
    play, playSince: 0, width: play, changes, changed: 1, held: SETTINGS.map(() => 0), // free play now, deg, and since what time; as wide as it is at this instant; the list, the next in it; metres driven with each setting
    wheel: 0, ask: 0, column: 0, gap: 0, side: 0, pushes: 0, crossing: 0, road: 0, // hand wheel deg; what the hand asks for, -1 to 1; the rack's side of the free play, deg; -1..1 where the hand is in the gap (1 or -1: it pushes), and the side it pushed last; the side it goes to, and where it is on its way there, deg; front wheels rad, plus right
    drive: 0, pace: PACE[0].grip, // -1..1: brakes or throttle, as the pedals are told; how much of the grip they plan with in this lap
    at: 0, passed: 0, streak: 0, // the next gate (its index in the lap); gates gone by since the beginning, of all laps; clean ones in a row
    down: cones.map(() => 0), fell: cones.map(() => 0), // 1 for a cone that lies; where along the way it fell
    brush: cones.map(() => Infinity), near: 0, cost: SETTINGS.map(() => 0), // how near the car came to each cone while beside it, m; cones passed close; seconds lost under each setting
    hits: 0, missed: 0, parts: [], backs: 0, back: -1, lost: 0, gates: LAPS * gates.length + 1, top: 0, running: false, done: false, ended: null, lapFrom: { time: 0, hits: 0, missed: 0, near: 0 },
    phases: [1, 2, 3, 4, 5, 6].map((k) => chance(seed, k) * 2 * Math.PI),
  };
}
const total = (state) => state.time + CONE_COSTS * state.hits + MISS_COSTS * state.missed - CLOSE_GIVES * state.near, pays = (state, seconds) => { state.cost[SETTINGS.indexOf(state.play)] += seconds; };
export const scoreOf = (seconds) => Math.max(1, Math.round((POINTS_FROM - seconds) * 100));
export const secondsOf = (score) => POINTS_FROM - score / 100;
// The next gates, in the order they come: [{ gate, lap }]; after the finish there are none.
export const nextGates = (state, count = 3) => { const n = course().gates.length, list = []; for (let k = state.passed; k < state.gates && list.length < count && !state.done; k++) list.push({ gate: k % n, lap: Math.floor(k / n) + 1 }); return list; };

function miss(state, gate, why) {
  const counts = !state.parts.includes(gate.part); if (counts) { state.parts.push(gate.part); state.missed += 1; pays(state, MISS_COSTS); }
  state.streak = 0; state.events.push({ type: 'miss', gate: gate.index, lap: state.lap, counts, why });
}
function touch(state) {
  const { car, down, brush } = state, { cones, length, gates } = course(), c = Math.cos(car.heading), s = Math.sin(car.heading), half = CAR.wide / 2 + CONE.radius - CONE.forgive, front = CAR.nose + CONE.radius - CONE.forgive, back = CAR.nose - CAR.long - CONE.radius + CONE.forgive;
  for (let k = 0; k < cones.length; k++) {
    const dx = cones[k].x - car.x, dy = cones[k].y - car.y;
    if (down[k]) { // it stands again once the car is well past it and looks the other way, or else before it comes round again; when the run is over it stays down
      if (state.done) continue; const gone = state.s - state.fell[k], along = dx * c + dy * s; if (gone > 40 && ((along < -16 && Math.hypot(dx, dy) > 40) || gone > length - 120)) { down[k] = 0; state.events.push({ type: 'stand', cone: k }); } continue;
    }
    if (dx * dx + dy * dy > 6) continue;
    const along = dx * c + dy * s, across = dy * c - dx * s; if (along > front) continue;
    if (along < back) { // gone by: how near was it, and did the car go through where it should
      const by = brush[k], { low, high } = gates[cones[k].gate]; brush[k] = Infinity; if (by < CLOSE_BY && state.running && state.aside > low && state.aside < high) { state.near += 1; state.events.push({ type: 'close', cone: k, gate: cones[k].gate, lap: state.lap, gap: Math.max(0, by), left: across > 0 }); } continue;
    }
    brush[k] = Math.min(brush[k], Math.abs(across) - CAR.wide / 2 - CONE.radius); if (Math.abs(across) > half) continue;
    down[k] = 1; brush[k] = Infinity; state.fell[k] = state.s; if (!state.done) { state.hits += 1; state.streak = 0; pays(state, CONE_COSTS); }
    const way = across < 0 ? -1 : 1, nose = front - along < half - Math.abs(across), luck = chance(state.seed, 900 + k), out = (car.side + car.turn * along) * 0.6 + way * (1.1 + 1.5 * luck), on = car.speed * (nose ? 1.05 : 0.5);
    state.events.push({ type: 'cone', cone: k, gate: gates[cones[k].gate].index, lap: state.lap, x: cones[k].x, y: cones[k].y, vx: on * c - out * s, vy: on * s + out * c, counts: !state.done });
  }
}
function lapOver(state) { // the car goes through the start and finish gate
  const { lapFrom: from, time, hits, missed, near } = state; if (state.lap > 0) {
    const one = { lap: state.lap, time: time - from.time, cones: hits - from.hits, missed: missed - from.missed, close: near - from.near }; one.total = one.time + CONE_COSTS * one.cones + MISS_COSTS * one.missed - CLOSE_GIVES * one.close; state.laps.push(one);
    const best = state.best < 0 || one.total < state.laps[state.best].total; if (best) state.best = state.laps.length - 1; state.events.push({ type: 'lap', ...one, best });
  }
  state.lapFrom = { time, hits, missed, near }; state.parts = []; state.back = -1;
}

// The hand, the free play, the rack. wild: how loose the car still is from its free play having grown.
export function steerBy(state, input) {
  const { car, phases } = state, hand = state.wheel; state.width = towards(state.width, state.play, CLOSES * STEP); state.wheel = state.done ? homeward(state) : handOf(state, input);
  const wild = state.wild = 1 + (state.changed > 1 && state.play > state.changes[state.changed - 2].play ? LOOSE[0] * state.play / 10 * smooth(1 - (state.time - state.playSince) / LOOSE[1]) : 0), quiet = smooth(car.speed / 8), free = -Math.atan2(car.side + CAR.front * car.turn, Math.max(2.5, car.speed)) / DEG * WHEEL_PER_ROAD / QUICK;
  const loose = state.column + (free + RATTLE * wild * waves(phases.slice(3), state.s, 7, 13, 23) - state.column) * quiet * (1 - Math.exp(-TRAIL * STEP));
  state.column = lash(loose, state.wheel, state.width); state.road = roadAngle(state.column) * QUICK;
  // a knock when the hand has crossed the whole gap and the rack begins to follow
  state.gap = gapAt(state.wheel, state.column, state.width); if (Math.abs(state.gap) === 1 && state.gap !== state.side) { state.side = state.gap; const fast = Math.abs(state.wheel - hand) / STEP; if (fast > 20 && state.width === state.play) state.events.push({ type: 'knock', size: state.play / 10, speed: Math.min(1, fast / 300) }); }
}

export function step(state, input) {
  state.events.length = 0; state.tick += 1;
  const { car, phases } = state, { road, route, routeOf, gates, start, length } = course();
  // the free play: another setting where the list says so, but never on the last metres before a gate
  const change = state.changes[state.changed]; if (change && !state.done && state.s - start >= change.way && gapTo(state) > COMMITTED * car.speed) { const from = state.play; state.play = change.play; state.playSince = state.time; state.changed += 1; state.events.push({ type: 'play', from, to: state.play, count: state.changed - 1 }, { type: 'knock', size: Math.max(from, state.play) / 10, speed: 1, change: true }); }
  steerBy(state, input);
  const { wild } = state;
  // the pedals
  let push; if (state.done) push = car.speed > 0.4 ? -0.85 * BRAKES : -car.speed * 4; else {
    const gate = gates[state.at], lap = Math.max(1, state.lap), able = gripAt(car.speed); let goal = pace().at(lap, routeOf(state.s) + car.speed * 0.10); state.pace = PACE[lap - 1].grip;
    // where the car goes through the next gate if the wheel stays as it is; when that is not between its cones, how sharp a turn it still takes to get there
    const cos = Math.cos(car.heading), sin = Math.sin(car.heading), dx = gate.x - car.x, dy = gate.y - car.y, ahead = dx * cos + dy * sin, curl = car.turn / Math.max(5, car.speed) * ahead * ahead / 2, across = -Math.sin(gate.heading), over = Math.cos(gate.heading), wayOut = (ahead * cos - curl * sin - dx) * across + (ahead * sin + curl * cos - dy) * over;
    const aim = clamp(wayOut, Math.min(gate.to, gate.low + 1.1), Math.max(gate.to, gate.high - 1.1)), tx = dx + across * aim, ty = dy + over * aim, far = Math.max(1, Math.hypot(tx, ty)), sharp = 2 * Math.abs(ty * cos - tx * sin) / (far * far);
    if (aim !== wayOut && far > 4) goal = Math.min(goal, Math.sqrt(LATE * able / Math.max(sharp, 1e-6) + 2 * EASES * Math.max(0, far - 15.5))); goal = ahead < 0 ? 11 : Math.max(goal, 11);
    const busy = Math.min(1, Math.abs(car.pull) / able), rest = Math.sqrt(1 - busy * busy); push = clamp((goal - car.speed) * 5, -BRAKES * Math.sqrt(1 - 0.6 * busy * busy), Math.max(0, pushAt(car.speed)) * rest);
  }
  state.drive += (clamp(push / (push < 0 ? BRAKES : PUSHES), -1, 1) - state.drive) * 0.12;
  roll(car, -state.road, push, STEP, car.speed > 3 && !state.done ? UNEVEN * state.width / 5 * wild * waves(phases, state.s, 7.5, 12.2, 19.6) : 0);
  // where it is
  const was = state.s; [state.s, state.aside] = road.find(car.x, car.y, state.s); state.share = clamp((state.s - start) / (LAPS * length), 0, 1); if (state.running) { state.top = Math.max(state.top, car.speed); state.held[SETTINGS.indexOf(state.play)] += Math.max(0, state.s - was); }
  touch(state);
  while (state.passed < state.gates && !state.done && gateWay(state, gates[state.at]) <= 0) {
    const one = gates[state.at], through = state.aside > one.low && state.aside < one.high, first = state.passed === 0; state.passed += 1; state.at = state.passed % gates.length;
    if (!first) { if (!through) miss(state, one, 'gate'); else { const clean = !one.cones.some((k) => state.down[k]); state.streak = clean ? state.streak + 1 : 0; state.events.push({ type: 'gate', gate: one.index, lap: state.lap, clean, streak: state.streak }); } }
    if (one.index) continue; lapOver(state); // (what was hit or missed at the line counts for the lap that ends there)
    if (first) { state.running = true; state.events.push({ type: 'start' }); } if (state.passed < state.gates) { state.lap += 1; continue; }
    state.done = true; state.ended = 'finished'; state.running = false; state.score = scoreOf(total(state)); state.events.push({ type: 'finish' });
  }
  if (state.done) return;
  if (state.running) { state.time += STEP; state.lapTime = state.time - state.lapFrom.time; }
  state.score = scoreOf(total(state));
  // off the course: the car is put back before the gate it was heading for
  const lost = Math.abs(state.aside) > WIDE || Math.cos(car.heading - road.at(state.s).heading) < -0.25, struck = touches(state); state.lost = lost ? state.lost + STEP : 0;
  if ((struck || state.lost > 0.25) && state.passed > 0) {
    const to = gates[state.at], again = state.back === to.index, final = to.index === 0, base = state.s + gateWay(state, to); miss(state, to, 'off'); state.back = to.index; state.backs += 1; state.lost = 0; // the second time it goes on behind that gate, or right before the line
    if (again && !final) { state.passed += 1; state.at = state.passed % gates.length; } const s = again ? base + (final ? -1.5 : 1) : Math.max(start + 0.5, base - BACK), place = route.at(routeOf(s));
    Object.assign(car, newCar(place.x, place.y, place.heading, BACK_SPEED)); state.wheel = state.ask = state.crossing = state.column = state.road = 0; [state.s, state.aside] = road.find(car.x, car.y, s, 4); state.events.push({ type: 'back', gate: to.index, struck });
  }
  if (state.time > TOO_LONG) { state.done = true; state.ended = 'too long'; state.running = false; state.score = 1; }
}
// Whether the car's outline is at the barrier's face or at a leg of a frame (its corners, and the middle of its sides: a leg is thinner than the car is long).
let legs = null;
function touches({ car, s, aside }) {
  if (Math.abs(aside) < WIDE - 3) return false; const { road, gates, length } = course(), c = Math.cos(car.heading), d = Math.sin(car.heading); legs ||= FRAMES.map((name) => gates.find((gate) => gate.name === name).s - FRAME_AT);
  return [CAR.nose, CAR.nose - CAR.long / 2, CAR.nose - CAR.long].some((far) => [CAR.wide / 2, -CAR.wide / 2].some((out) => { const [at, off] = road.find(car.x + far * c - out * d, car.y + far * d + out * c, s, 4), from = Math.abs(off); if (from > WALL) return true; return from > LEG && legs.some((leg) => { const gap = Math.abs(at - leg) % length; return Math.min(gap, length - gap) < LEGS; }); }));
}
// metres along the road to a gate that lies ahead (less than nothing: just gone by)
function gateWay(state, gate) { const { length, gates } = course(); return gate.s + Math.floor(state.passed / gates.length) * length - state.s; }
const gapTo = (state) => (state.passed < state.gates ? gateWay(state, course().gates[state.at]) : Infinity);
// After the finish it steers itself along the easy line while it brakes.
function homeward(state) { const { car } = state, { route, routeOf } = course(), line = route.at(routeOf(state.s) + 4 + 0.4 * car.speed), dx = line.x - car.x, dy = line.y - car.y, left = dy * Math.cos(car.heading) - dx * Math.sin(car.heading), far = Math.max(4, dx * dx + dy * dy); return towards(state.wheel, clamp(-2 * left / far * CAR.wheelbase * 1.5 / DEG * WHEEL_PER_ROAD / QUICK, -30, 30), 160 * STEP); }

// time: seconds on the course; total: with what cones and missed parts cost and close ones give. cost: seconds that cones and missed parts cost under each setting (as SETTINGS). laps: each with its own; best: which of them. held: the share of the way driven with each setting (as SETTINGS).
// top: the highest speed, km/h as the dial shows it.
// (After the end, step() lets the car roll out.)
export function result(state) {
  if (!state.done) return null;
  const { time, hits, missed, near, cost, score, ended, laps, best, held } = state, way = Math.max(1e-6, held.reduce((a, b) => a + b));
  return { ok: ended === 'finished', ended, time, cones: hits, missed, close: near, cost: [...cost], total: total(state), clean: !hits && !missed, laps: laps.map((one) => ({ ...one })), best, held: held.map((one) => one / way), changes: state.changed - 1, top: shown(state.top), score };
}

// ---- by hand ----
// The machine's other game: the steering alone, to turn as slowly as one likes, with whichever of the three settings one chooses. No car, no time, no points.
export const BY_HAND = Object.freeze({ first: 'mk7', order: Object.freeze(['now', 'mk7', 'mk7Worn']) }); // (names of FREE_PLAY: about 1, 5, 10 deg)
export const nextByHand = (name) => BY_HAND.order[(BY_HAND.order.indexOf(name) + 1) % BY_HAND.order.length];
export const newHand = () => ({ wheel: 0, column: 0, gap: 0, side: 0 });
// Turns the wheel to `wheel` degrees within dt seconds; the rack waits until the gap is crossed. Gives the knock back when it is, or null.
export function turnByHand(hand, wheel, play, dt) {
  const wide = degrees(play), fast = Math.abs(wheel - hand.wheel) / Math.max(dt, 1e-3); hand.wheel = wheel; hand.column = lash(hand.column, wheel, wide); hand.gap = gapAt(wheel, hand.column, wide);
  if (Math.abs(hand.gap) !== 1 || hand.gap === hand.side) return null; hand.side = hand.gap; return fast > 0 ? { type: 'knock', size: wide / 10, speed: Math.min(1, fast / 300) } : null;
}

// ---- players ----
// They see what a person sees, late: the car and the gates; never the rack or where in the gap it stands. They turn the wheel for the bend of the
// easy line a moment ahead, and correct where they are. skill: 0 a newcomer, 0.4 middling, 0.75 good, 1 the best. hand: 'mouse' (default), 'thumb' (a pad: slower, less exact) or 'keys' (two arrow keys, no
// faster than fingers are).
//   late     s until the hand does what the eye has seen          wander  how far the hand is off, slowly to and fro, a share of what the front tyres give      notch  finer than this it does not move
//   judge    m it is wrong about where it is on the way through   every   s between two decisions                     lead   s it looks ahead along the line
//   bend     how much of the line's bend it turns for             insist  1/s: how soon it turns farther when the car does not come
//   reach    s: over which way it means to be back on the line
export const LEVELS = Object.freeze([0, 0.4, 0.75, 1]);
const HABITS = {
  late: [0.34, 0.27, 0.22, 0.17], wander: [0.080, 0.045, 0.025, 0.012], notch: [0.050, 0.030, 0.020, 0.010], judge: [0.60, 0.42, 0.28, 0.14], every: [0.13, 0.10, 0.08, 0.05], lead: [0.02, 0.06, 0.08, 0.09],
  bend: [0.88, 0.93, 0.97, 1.0], reach: [1.15, 1.00, 0.88, 0.75], insist: [0.5, 0.8, 1.0, 1.2], hand: [0.12, 0.09, 0.07, 0.05] };
const HANDS = { mouse: { wander: 1, notch: 1, hand: 0, late: 0, lead: -0.10 }, thumb: { wander: 1.5, notch: 1.6, hand: 0.03, late: 0.02, lead: -0.08 }, keys: { wander: 0.6, notch: 1, hand: 0, late: 0.01, lead: 0 } }; // (lead: a key takes 0.1 s longer than a hand on a mouse)
const between = (table, skill) => { let i = 0; while (i < 2 && skill > LEVELS[i + 1]) i++; return mix(table[i], table[i + 1], clamp((skill - LEVELS[i]) / (LEVELS[i + 1] - LEVELS[i]), 0, 1)); };
export function bot(skill = 1, { hand: with_ = 'mouse', keys = false, tune = {} } = {}) {
  const kind = keys ? 'keys' : with_, how = HANDS[kind], h = Object.fromEntries(Object.entries(HABITS).map(([name, table]) => [name, between(table, skill)])); h.wander *= how.wander; h.notch *= how.notch; h.hand += how.hand; h.late += how.late; h.lead += how.lead; Object.assign(h, tune);
  const late = Math.round(h.late / STEP), every = Math.max(1, Math.round(h.every / STEP)), PRESS = mix(0.10, 0.06, skill) / STEP; let seen = [], want = 0, hand = 0, at = null, last = 0, planned = 0, key = 0, more = 0, since = 0;
  const slow = (seed, t) => { const k = Math.floor(t), u = smooth(t - k); return mix(scatter(seed, k), scatter(seed, k + 1), u); }; // a wandering, not a tremble
  return (state) => {
    // (it goes by the run's own time, so it may also be asked less often than every step: by a scripted hand in a browser)
    const { car, seed, tick } = state, { route } = course(); if (tick === 0 || tick < last) { seen = []; want = hand = key = more = 0; at = null; last = tick; planned = -1e9; since = -1e9; }
    const gone = tick - last; last = tick; seen.push([car.x, car.y, car.heading, car.turn, car.speed, car.side, state.backs, tick]); while (seen.length > 1 && seen[1][7] <= tick - late) seen.shift();
    if (tick - planned >= every) {
      planned = tick; let [x, y, heading, turn, speed, side, backs] = seen[0]; if (backs !== state.backs) { [x, y, heading, turn, speed, side] = [car.x, car.y, car.heading, 0, car.speed, 0]; at = null; }
      const T = h.late, X = x + (speed * Math.cos(heading + turn * T / 2) - side * Math.sin(heading)) * T, Y = y + (speed * Math.sin(heading + turn * T / 2) + side * Math.cos(heading)) * T, H = heading + turn * T;
      const [s, off] = route.find(X, Y, at, 14); at = s; const here = route.at(s).heading - H, line = route.at(s + speed * h.lead), wrong = Math.atan2(Math.sin(here), Math.cos(here)), judged = h.judge * slow(seed + 71, s / 13);
      const far = Math.max(7, speed * h.reach), mend = 2 * (judged - off) / far ** 2 + 2 * wrong / far; more = clamp(more + (mend * h.insist - 0.4 * more) * h.every, -0.04, 0.04); const curve = line.bend * h.bend + mend + more;
      want = -curve * speed * speed / gripAt(speed) + slow(seed + 99, tick * STEP / 0.4) * h.wander; want = clamp(Math.round(want / h.notch) * h.notch, -1, 1); // (plus: to the right)
    }
    if (kind === 'keys') { const now = state.ask * Math.sign(want || 1), far = Math.abs(want), next = far < 0.06 || now > far + 0.05 ? 0 : now < far - 0.05 ? Math.sign(want) : key; if (next !== key && tick - since >= PRESS) { key = next; since = tick; } return { key }; }
    hand += (want - hand) * (1 - Math.exp(-Math.max(1, gone) * STEP / h.hand)); return { steer: reaching(hand, FEEL.normal) };
  };
}
