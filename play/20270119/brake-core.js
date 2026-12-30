// The brake play's rules (brake project): one lap of the published Michigan 2024 endurance course. Throttle and steering are automatic; the visitor only
// has the brake pedal. Too little or too late and the car leaves the road; too much and the disc overheats and brakes ever less. Arcade model: a lumped
// disc in textbook form with its time squeezed. Model, sources and what the scene needs: tools/studio-play-20270119/race.md.
// Rules only: no THREE, no DOM, no clock, no Math.random. A game: no number in here is a measurement, a result or a limit of the real disc.
import { STEP, CAR, G, chance, clamp, mix, moveCar, newCar, scatter, smooth, towards } from './race-core.js';
import { LARGER, ROAD, corners, course, placeOn, roadAt } from './race-course.js';
import { CAR_SIZE, CONE_FOOT, furniture, roomBeside } from './brake-course.js';
export { STEP, ROAD };

// ---- driving (all PLAY unless said) ----
// The course is drawn LARGER times its true size, and the car drives it as many times as fast: a lap takes as long as it would at true size, and more road goes by. Every length, speed and
// pull below is one of the drawing. What the dial and the words say, and what heats the disc, is reckoned at true size: divided by LARGER. There the car is what cars of this class are, with
// slick tyres and wings (TYPICAL: figures that are usual for the class, none of them the project's): 1.8 g round the slowest bend, 2 g round the fast ones, 1.8 g under the whole pedal.
export const DIAL_MOST = 110;          // km/h: the dial never shows more
export const dial = (speed) => 3.6 * speed / LARGER; // m/s of the drawing to km/h at true size, the only speed the screen may name
export const TOP = 45.7;               // m/s, the car does not go faster: 109.7 km/h on the dial
export const PULL = 15;                // m/s^2, the most the drive gives, at low speed ...
export const PULL_FADES = 26;          // m/s, ... and above this speed it falls as one over speed
export const ROLL = 0.35, AIR = 0.0020; // m/s^2 and 1/m, what slows the car when nothing pushes it (tyres; air on a car with wings, times speed squared)
export const WINGS = Object.freeze({ still: 2.55, press: 0.00015 }); // the tyres hold so much more than race-core.js' plain car, and more by this times speed squared: the wings
export const holdAt = (speed) => WINGS.still + WINGS.press * speed * speed;
export const SIDE = 1.03;              // g for each unit of that: the side grip the safe speeds are made for. The tyres give a fifth more, so a little too fast only runs wide
export const SLIDES = Object.freeze({ from: 1.15, over: 0.12, lost: 0.85 }); // from a seventh over a bend's safe speed the tyres let go, and at a quarter over most of the grip is gone: a bend after a long straight cannot be had without the pedal
export const LIFT = 0.6;               // s before a bend that is too slow for the present speed, the throttle closes by itself: the small kinks need no pedal
export const FULL = 27;                // m/s^2, the whole pedal with a disc in its band
export const FIRM = 0.62;               // share of the pedal the braking boards and `brakeIn` reckon with: it leaves a third in hand
export const WORTH = 6;                // m/s, bends that ask for less than this are not called out: the closing throttle, or a little sliding, does it
export const RIDES = [0.4, 0.62];      // up to the first share of the pedal the throttle keeps pushing against the brake, from the second it is closed
export const FOOT = Object.freeze({ press: 7, release: 10, keyPress: 3.2 }); // 1/s, how fast the pedal follows a thumb or pointer; a held key or button goes down slower, so a tap is a dab
export const FROM_SPEED = 0;           // m/s: it starts from rest on the timing line, so that nothing jumps when the lamps go out
export const HOLD = 0.72;              // share of the pedal a key, a button or a still thumb comes to; `pull` (-1 up .. 1 down) takes it from there to a dab or to the floor
export const PULLED = Object.freeze({ down: 0.28, up: 0.57 }); // of the pedal, for a full pull down and up
export const PACE = 26, SHOVE = 14;   // m/s, m/s^2: until the disc has reached its band once, the drive pushes on against the brake up to this pace: hold the pedal and the disc warms

// ---- the disc ----
export const AMBIENT = 23;             // deg C (PUBLISHED: the start of the tour's own curve, assets/model-tour/brake-heat-20270107/trace.js, 296.15 K)
export const BAND = Object.freeze([350, 450]); // deg C, the target (PUBLISHED: case-study-data.js, brakeSim, "Keep the front rotor at 350-450 deg C"); the only temperatures the screen may name
export const DISC = Object.freeze({
  mass: 0.494,       // kg (PUBLISHED: V3, 1.09 lb, case-study-supplements.js, brakeSim)
  share: 0.72 / 2,   // of the car's braking heat in one front disc (PUBLISHED: 72/28 front to rear, "Published plot inputs"; two front discs)
  glow: 0.32,        // emissivity (PUBLISHED: the same place)
  store: 540,        // J/(kg K), cast iron near the band (TEXTBOOK)
  area: 0.046,       // m^2, both faces, about (TEXTBOOK geometry of a 190.5 mm disc)
  still: 11, moving: 22.5, // W/(m^2 K) at rest, and per (m/s)^0.8 (TEXTBOOK form for forced flow, PLAY size)
  haste: 1.4,          // time runs a little faster for the disc (PLAY): the longest stop is then worth nearly the whole band, and the air on a long straight takes it out again
});
const SIGMA = 5.670374e-8, KELVIN = 273.15; // W/(m^2 K^4), and 0 deg C (TEXTBOOK)
export const COLD_BITE = 0.9, WARM_AT = 280;      // a cold disc brakes a little less, up to here deg C (PLAY)
export const FADE = Object.freeze({ from: 500, to: 700, least: 0.35 }); // deg C and share: a disc far above its band brakes less and less (PLAY; not the real disc's limit, never shown)
export const TOO_HOT = 565, HOT_TIME = 3.5;       // deg C and s: this long above it and the run is over (PLAY; the same)

export const GRAVEL = 40;                          // m/s^2, what grass and gravel take from a car that has left the road (PLAY: a run-off as short as this course leaves room for)
export const CRAWL = 5.5;                          // m/s: slower than any bend asks for
export const LAPS = 1, TIME_MOST = 90;            // a run: one lap, about 52 s; s after which it is given up
// ---- points (all PLAY): more is better, whole numbers ----
export const POINTS = Object.freeze({
  second: 60,          // for a second with the disc in its band
  first: 250,          // for bringing it there the first time
  perfect: 300, good: 150, slow: 40, // for a bend that needs the pedal, by the speed at its tightest point; one that slides through gets nothing
  streak: 50, streaks: 6, // more for each perfect one in a row, up to so many
  cone: 100,           // off for a cone
  lap: 1500, beat: 62, saved: 100, // for the lap, and for each second under so many
});
export const GRADE = Object.freeze({ slow: 0.80, fine: 0.94, fast: 1.06, wild: 1.17, // share of a bend's safe speed: from `fine` to `fast` it is perfect ...
  early: 0.020, more: 0.098 }); // s, and s more the larger the share of the speed that has to go before the bend (`spareAt`): ... if no more than this was given away on the way there by braking too early or too long (against a firm pedal at the last moment)

export const spareAt = (corner) => GRADE.early + GRADE.more * Math.max(0, corner.arrive / corner.safe - 1); // s: 0.04 before a fast bend, 0.13 before the hairpin
export const OUT = ROAD / 2;                // m from the middle of the road: here the middle of the car is on the edge, half of it over, and the run is over
export const GOOD_SHARE = 0.5;                    // of the time after the warm-up in the band, for result().ok

export const bite = (heat) => mix(COLD_BITE, 1, smooth(heat / WARM_AT)) * mix(1, FADE.least, smooth((heat - FADE.from) / (FADE.to - FADE.from)));
// Change of the disc's temperature, deg C a second: heat in from braking (W on the whole car), out by air that moves with the car, and by radiation (in kelvin).
export function warming(heat, braking, speed, disc = DISC) {
  const air = (disc.still + disc.moving * Math.max(0, speed) ** 0.8) * disc.area * (heat - AMBIENT);
  const rays = disc.glow * SIGMA * disc.area * ((heat + KELVIN) ** 4 - (AMBIENT + KELVIN) ** 4);
  return (disc.share * braking - air - rays) / (disc.mass * disc.store) * disc.haste;
}
export const pullAt = (speed) => PULL * Math.min(1, PULL_FADES / Math.max(1, speed));
export const dragAt = (speed) => (speed > 0.05 ? ROLL + AIR * speed * speed : 0);

// ---- the course as this car meets it ----
let plan = null;
// corners: s where the bend begins, safe speed, hand; `board`: s where a braking board stands, for the speed the car usually arrives with, `arrive`. safe: by node.
export function road() {
  if (plan) return plan;
  const { length, step } = course(), { safe, list } = corners((k) => Math.sqrt(SIDE * G * WINGS.still / Math.max(1e-6, k - SIDE * G * WINGS.press)), TOP), n = safe.length, slow = [...safe], v = new Array(n).fill(0);
  for (let i = 2 * n - 1; i >= 0; i--) { const k = i % n, next = slow[(k + 1) % n]; slow[k] = Math.min(slow[k], Math.sqrt(next * next + 2 * FIRM * FULL * step)); }
  const late = [...slow]; let u = FROM_SPEED; for (let i = 0; i < n; i++) { u = Math.min(slow[i], Math.sqrt(Math.max(1, u * u + 2 * (pullAt(u) - dragAt(u)) * step))); v[i] = u; }
  const used = []; // `pedal`: the bends that need it, and `board`: where that lap has to brake for them
  for (const corner of list) {
    let i = Math.round(corner.s / step), k = i; while (k > 1 && slow[k - 1] > slow[k] + 1e-9 && v[k - 1] >= slow[k - 1] - 0.05) k--;
    used.push(Object.freeze({ ...corner, board: k * step, arrive: v[k], pedal: v[k] - corner.safe > WORTH }));
  }
  return (plan = Object.freeze({ length, step, safe, corners: used, usual: v, late }));
}
// Cones, boards, chevrons, striped zones: what the picture shows and the car can touch.
export const field = () => furniture({ ...road(), slowing: (speed) => HOLD * FULL + dragAt(speed) });
let shelves = null; // the cones by every ten metres of road
const conesNear = (s) => { if (!shelves) { shelves = Array.from({ length: Math.ceil(road().length / 10) }, () => []); field().cones.forEach((cone, i) => shelves[Math.min(shelves.length - 1, Math.floor(cone.s / 10))].push(i)); } const k = Math.floor(s / 10), n = shelves.length; return [shelves[(k - 1 + n) % n], shelves[k % n], shelves[(k + 1) % n]]; };
const safeAt = (s) => { const { safe, step } = road(); return safe[((Math.round(s / step) % safe.length) + safe.length) % safe.length]; };

// ---- one run ----
export function create({ seed = 1, options = {} } = {}) {
  const { length } = road(), start = roadAt(0), car = newCar(start.lineX, start.lineY, start.heading, FROM_SPEED);
  return {
    game: 'brake', seed, laps: options.laps ?? LAPS, tick: 0, time: 0,
    car, s: 0, lap: 0, distance: 0, length, across: 0, // metres along the road in this lap, laps done, metres in all; metres to the left of the middle
    steer: 0, throttle: 0, pedal: 0, braking: 0,       // road wheels rad (plus left); 0..1; 0..1; m/s^2 the brakes give now
    heat: options.heat ?? AMBIENT, bite: COLD_BITE, inBand: false, where: 'cold', // deg C; 0..1; 'cold', 'band', 'warm' above it, 'hot' fading
    hot: 0,                                            // 0..1: how near the end the overheating is
    counting: false, counted: 0, good: 0, share: 0,    // time share in the band, counted once the disc has first reached it
    out: 0,                                            // once it has left the road: 1 to the left, -1 to the right
    wide: 0,                                           // 0..1: tyres sliding, for sound and smoke
    next: null, done: false, ended: null,
    score: 0, points: 0, events: [],                   // whole points; the same with its fractions; what happened in this step
    from: { bends: 0, lap: 0, cones: 0 },              // where they came from; the rest is for the disc in its band
    press: null,                                       // what the pedal is lit for: 'warm' (the disc wants heat), 'bend' (brake now), or null
    early: 0, came: 0,                                 // s given away before the next bend so far; the most speed it had since the last
    crawl: false, grades: [], soon: 0, streak: 0, passed: -1, fallen: [], hits: 0, // the bends so far, how many of them were braked for too early, perfect ones in a row, the last bend judged (its index + 100 a lap), cones down, of them during the lap
    distanceMost: (options.laps ?? LAPS) * length, stood: 0,
  };
}

// The next bend that needs the pedal: distance m, safe speed m/s, hand; `need` 0..: the share of the braking there is now that would just do;
// `brakeIn`: metres until a firm pedal (FIRM) has to go down, below 0 when that point is passed. A later, much slower bend that already wants more goes first.
function lookAhead(state) {
  const { corners: list, length } = road(), v = state.car.speed, can = FULL * state.bite + dragAt(v), last = state.lap + 1 >= state.laps; let next = null;
  for (let turn = 0; turn < (last ? 1 : 2); turn++) for (let k = 0; k < list.length; k++) {
    const c = list[k], distance = c.s + turn * length - state.s; if (!c.pedal || distance < 0 || distance > 390) continue;
    const spare = Math.max(0, v * v - c.safe * c.safe) / 2, need = spare / Math.max(1.5, distance) / can;
    if (!next || (need > 0.3 && need > 1.25 * next.need)) next = { index: k, distance, safe: c.safe, hand: c.hand, need, brakeIn: distance - spare / (FIRM * can) };
  }
  return next;
}

export function step(state, input) {
  state.tick += 1; state.events.length = 0; if (!state.done) state.time = state.tick * STEP;
  const { car } = state, { length } = road(), v = car.speed;
  // The pedal. input.hold true while a key, a button or a finger is held, with input.pull -1..1 for a finger moved up or down; or input.pedal 0..1 as it is.
  const key = Boolean(input && (input.hold || input.key)), pull = clamp(Number(input && input.pull) || 0, -1, 1);
  const wish = state.done ? 0.7 : key ? HOLD + pull * (pull > 0 ? PULLED.down : PULLED.up) : clamp(Number(input && input.pedal) || 0, 0, 1);
  state.pedal = towards(state.pedal, wish, (wish > state.pedal ? (key ? FOOT.keyPress : FOOT.press) : FOOT.release) * STEP);
  state.bite = bite(state.heat);
  state.braking = v > 0.05 ? state.pedal * FULL * state.bite : 0;
  // The throttle: open while the road here and a moment ahead allows more speed; closed by itself for a bend; it pushes against a light pedal.
  let allowed = TOP; for (let ahead = 0; ahead <= v * LIFT; ahead += 2) allowed = Math.min(allowed, safeAt(state.s + ahead));
  const open = state.done ? 0 : clamp((allowed - v) / 0.6, 0, 1) * (1 - smooth((state.pedal - RIDES[0]) / (RIDES[1] - RIDES[0])));
  state.throttle += (open - state.throttle) * (1 - Math.exp(-STEP / 0.08));
  // The steering: towards the driving line a moment ahead, plus the bend itself.
  const reach = 2.2 + (state.out ? 0.22 : 0.32) * v, goal = state.out ? outside(state.s + reach, state.out) : roadAt(state.s + reach), dx = goal.lineX - car.x, dy = goal.lineY - car.y, turn = Math.atan2(dy, dx) - car.heading;
  const wheel = Math.atan(2 * CAR.wheelbase * Math.sin(turn) / Math.max(2, Math.hypot(dx, dy))) * (1 + 0.0011 * v * v);
  state.steer = towards(state.steer, clamp(wheel, -0.45, 0.45), 3.2 * STEP);
  // Until the disc is warm the drive works against the brake: the car goes on, up to a pace, whatever the pedal does.
  let push = state.throttle * pullAt(v) - dragAt(v) - state.braking;
  if (!state.counting && !state.done) { const pace = Math.min(PACE, allowed); if (v < pace) push = Math.max(push, SHOVE * smooth((pace - v) / 2.5)); }
  // Off the road, when the run is over: grass and gravel hold the car, so that it comes to rest in front of the barrier.
  if (state.ended === 'off') push -= GRAVEL * smooth((Math.abs(state.across) - OUT - 0.2) / 0.7) * smooth(v / 1.5);
  moveCar(car, state.steer, push * CAR.mass, STEP, { share: 0.55, hold: holdAt(v) * (1 - SLIDES.lost * smooth((v / safeAt(state.s) - SLIDES.from) / SLIDES.over) * (state.out ? 0 : 1)) });
  state.wide += (smooth((car.gripUsed - 0.8) / 0.5) - state.wide) * (1 - Math.exp(-STEP / 0.06));
  // The disc.
  state.heat = Math.max(AMBIENT, state.heat + warming(state.heat, state.braking * CAR.mass * v / LARGER ** 2, v / LARGER) * STEP); // (at true size: less pull and less speed)
  const was = state.where;
  state.where = state.heat < BAND[0] ? 'cold' : state.heat <= BAND[1] ? 'band' : state.heat < FADE.from ? 'warm' : 'hot';
  state.inBand = state.where === 'band';
  // Where it is now.
  const place = placeOn(car.x, car.y, state.s); let moved = place.s - state.s; state.s = place.s; state.across = place.across;
  if (state.s >= length) { state.s -= length; state.lap += 1; } else if (state.s < 0) state.s += length;
  touchCones(state);
  if (!state.done) {
    state.distance += moved;
    if (state.inBand && !state.counting) { state.counting = true; state.points += POINTS.first; state.events.push({ type: 'band' }); }
    if (state.counting) { state.counted += STEP; if (state.inBand) { state.good += STEP; state.points += POINTS.second * STEP; } state.share = state.good / state.counted; }
    if (state.where !== was) { if (state.where === 'hot') state.events.push({ type: 'hot' }); else if (state.where === 'cold' && state.counting) state.events.push({ type: 'cold' }); else if (state.where === 'band' && was !== 'cold') state.events.push({ type: 'cooled' }); }
    judge(state);
    state.hot = clamp(state.hot + (state.heat > TOO_HOT ? STEP : -0.7 * STEP) / HOT_TIME, 0, 1);
    state.stood = v < 2.5 ? state.stood + STEP : 0;
    if (state.distance >= state.distanceMost) end(state, 'finished'); else if (Math.abs(state.across) > OUT) end(state, 'off');
    else if (state.hot >= 1) end(state, 'overheated'); else if (state.stood > 3) end(state, 'stopped'); else if (state.time > TIME_MOST * state.laps) end(state, 'slow');
  }
  state.next = lookAhead(state);
  state.press = lit(state);
  // Held on long after it has done its work: the car crawls.
  const crawl = !state.done && state.counting && state.pedal > 0.4 && v < CRAWL && !state.press; if (crawl && !state.crawl) state.events.push({ type: 'crawl' }); if (crawl || v > CRAWL + 1.5) state.crawl = crawl;
  state.score = Math.max(0, Math.round(state.points));
}
// Where a car goes that has left the road: along beside it, on the grass, not across it to the other side.
const outside = (s, side) => { const { length } = road(), at = roadAt(s), w = side * Math.min(OUT + 2.4, roomBeside(((s % length) + length) % length, side) - 1.2); return { lineX: at.x - w * Math.sin(at.heading), lineY: at.y + w * Math.cos(at.heading) }; };
const end = (state, how) => {
  if (how === 'off') { field(); state.out = Math.sign(state.across) || 1; }
  state.done = true; state.ended = how; if (how === 'finished') { state.from.lap = Math.round(POINTS.lap + Math.max(0, POINTS.beat * state.laps - state.time) * POINTS.saved); state.points += state.from.lap; }
  state.events.push({ type: how });
};

// A bend is judged once, at its tightest point: by the speed there, and by how much the tyres slide.
function judge(state) {
  const { corners: list, late, step: gap } = road(), v = state.car.speed, to = state.next && list[state.next.index];
  if (state.counting) state.came = Math.max(state.came, v); // (from where the warning boards stand, a second before the last moment)
  if (to && state.s > to.board - state.came - 4 && state.s < to.tip) { state.early += Math.max(0, 1 - v / Math.min(state.came, late[Math.round(state.s / gap) % late.length])) * STEP; }
  for (let k = 0; k < list.length; k++) {
    const mark = k + 100 * state.lap, c = list[k]; if (!c.pedal || mark <= state.passed || state.s < c.tip || state.s > c.tip + 12) continue;
    state.passed = mark; const share = v / c.safe, grade = share > GRADE.wild ? 'wild' : share < GRADE.slow ? 'slow' : share >= GRADE.fine && share <= GRADE.fast && state.early <= spareAt(c) ? 'perfect' : 'good', early = state.early; state.early = 0; state.came = v;
    const given = grade === 'good' && early > spareAt(c); if (given) state.soon += 1; state.streak = grade === 'perfect' ? state.streak + 1 : 0; state.grades.push(grade);
    const worth = grade === 'wild' ? 0 : POINTS[grade] + (grade === 'perfect' ? POINTS.streak * Math.min(POINTS.streaks, state.streak - 1) : 0); state.points += worth; state.from.bends += worth;
    state.events.push({ type: 'bend', grade, streak: state.streak, index: k, early: given });
  }
}
// The car's outline over a cone's foot: it goes down once, and stays down.
function touchCones(state) {
  const { cones } = field(), { car } = state, c = Math.cos(car.heading), s = Math.sin(car.heading);
  if (car.speed < 0.2) return;
  for (const shelf of conesNear(state.s)) for (const i of shelf) {
    const dx = cones[i].x - car.x, dy = -cones[i].z - car.y, along = dx * c + dy * s, aside = dy * c - dx * s;
    if (along > CAR_SIZE.nose + CONE_FOOT || along < -CAR_SIZE.tail - CONE_FOOT || Math.abs(aside) > CAR_SIZE.half + CONE_FOOT * 0.7 || state.fallen.includes(i)) continue;
    state.fallen.push(i); if (!state.done) { state.hits += 1; const cost = Math.min(state.points, POINTS.cone); state.points -= cost; state.from.cones += cost; }
    state.events.push({ type: 'cone', index: i, vx: car.speed * c - car.side * s, vy: car.speed * s + car.side * c, aside });
  }
}
// What the pedal's lamp says. Bend: on the striped zone, as long as the car is too fast; and behind it, if the bend still asks for more than the last third
// of the brake. Warm: while the disc is under its band, up to a good way into it, and no bend is near.
function lit(state) {
  if (state.done) return null;
  const { next, press, heat, s } = state, v = state.car.speed, { zones } = field(); let near = false;
  for (const zone of zones) { if (s > zone.from - v * 0.9 && s < zone.bend) near = true; if (s >= zone.from && s <= zone.to && v > road().corners[zone.corner].safe) return 'bend'; }
  if (next && v > next.safe * 1.06 && next.need > (press === 'bend' ? 0.5 : 0.95)) return 'bend';
  if (near && state.counting) return null;
  return heat < BAND[0] + (press === 'warm' ? (state.counting ? 18 : 25) : -8) ? 'warm' : null;
}

// ended: 'finished', 'off' (left the road), 'overheated', 'stopped' (stood still), 'slow' (time up). band: share of the time in the band since the disc first
// reached it. ok: the lap is done and the disc was in its band at least half of that time.
export function result(state) {
  if (!state.done) return null;
  const { ended, time, distance, length, share } = state, finished = ended === 'finished';
  const { bends, lap, cones } = state.from; // (the four lines of the result: they add up to the score)
  return { ok: finished && share >= GOOD_SHARE, score: state.score, points: { bends, disc: state.score - bends - lap + Math.round(cones), lap, cones: Math.round(cones) }, perfect: state.grades.filter((grade) => grade === 'perfect').length, bends: state.grades.length, soon: state.soon, cones: state.hits, finished, ended, time, laps: Math.floor(distance / length + 1e-6), distance, course: Math.min(1, distance / state.distanceMost), band: share };
}

// ---- a player ----
// It sees the car, the next bend and the disc, late, and judges the braking point more or less well. On the straights it rides the brake when the disc
// looks cold. The good one keeps the disc near the lower edge before a bend, because the bend will heat it. skill 0 to 1: how late (0.4 to 0.14 s), how
// often it dreams before a bend (up to `dream` s), how far too slow it brakes the car (`fear`), which temperature it is after and how closely, how well it lets go in time (`sense`). key: only a button to hold.
export function bot(skill = 1, { key = false, tune = {} } = {}) {
  const h = { late: mix(0.4, 0.14, skill), dream: mix(2.2, 0, Math.min(1, skill * 1.6)), judge: mix(0.45, 0.03, skill), firm: mix(0.78, 0.8, skill), sense: mix(0.3, 1, skill), fear: mix(0.3, 0, skill), ride: 0.3, warm: mix(500, 362, Math.sqrt(skill)), loose: mix(50, 8, skill), ...tune }; if (key) h.firm = Math.min(h.firm, 0.6); // (a button gives no more than HOLD: it has to go down earlier)
  const late = Math.round(h.late / STEP); let seen = [], riding = false, on = false, bend = -1;
  return (state) => {
    if (state.tick === 0 || seen.length > state.tick) { seen = []; riding = false; on = false; }
    seen.push([state.next, state.car.speed, state.heat]);
    const [next, speed, heat] = seen[Math.max(0, seen.length - 1 - late)]; let need = 0;
    if (next) {
      const mark = next.index + 50 * state.lap, dream = h.dream * smooth(3 * chance(state.seed + 77, mark) - 1.6); // most bends are seen in time
      const real = Math.max(4, next.distance - speed * h.late); need = next.need * Math.max(1.5, next.distance) / (on ? real : real + speed * dream) * (1 + h.judge * scatter(state.seed + 31, mark));
    }
    if (on && (!next || next.index !== bend || speed - h.sense * state.braking * (h.late + 0.06) < next.safe * (1.01 - h.fear))) on = false;
    if (need > h.firm && speed > next.safe) { on = true; bend = next.index; }
    if (heat < h.warm - h.loose) riding = true; if (heat > h.warm + h.loose * 0.6) riding = false;
    const pedal = Math.round((on ? clamp(need * 1.12, 0.45, 1) : !state.counting && need < 0.45 ? HOLD : riding && need < 0.45 ? h.ride : 0) * 20) / 20; // (a cold disc: the pedal down until it is warm)
    return key ? { key: state.pedal < pedal - 0.03 } : { pedal };
  };
}
