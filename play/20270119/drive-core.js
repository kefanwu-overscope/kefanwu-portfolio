// FULL THROTTLE (drive): the visitor drives the whole car, with steering, throttle and brake. RACE: three laps against five rivals. TIME ATTACK: alone, against the
// ghost of the own best lap. Rules only: no THREE, no DOM, no clock, no Math.random. tools/studio-play-20270119/drive.md
// A game: the circuit, the car's figures, the times and the points are chosen for play; none of them is a result of the project.
//   drive-track.js  the circuit     drive-car.js, drive-tyre.js  the car     drive-touch.js  what it runs into     drive-rivals.js  the rivals and their driver     drive-skills.js  the chain of skills
import { chance, clamp, mix } from './race-core.js';
import { CAR, STEP, TOP, moveCar, newCar, paceOf, settle, stopAt } from './drive-car.js';
import { RIVALS, daily, form, newMind, pilot } from './drive-rivals.js';
import { SKILLS, SLIDES, bank, judge, lose, newSkills } from './drive-skills.js';
import { fence, touch } from './drive-touch.js';
import { HALF, headingAt, lead, placeAt, read, road, wrap } from './drive-track.js';

export { STEP, CAR, TOP, RIVALS, SKILLS };
export const LAPS = 3;
export const MODES = Object.freeze(['race', 'time']);
export const GRID = Object.freeze({ first: -6, gap: 7, aside: 1.9 }); // m: the front car's middle before the line, from one place to the next, left and right of the middle
export const PLACE_POINTS = Object.freeze([5000, 3800, 2900, 2200, 1600, 1100]); // PLAY
const AFTER = 90;           // s after the winner until the race is closed for everybody
const LONGEST = 330, IDLE = 20; // s: no race lasts longer; and nobody at the wheel at all
const HIT = 3.4, SIDE = 4.6; // m/s: a harder touch than this, nose to tail or side by side, is a hit and costs the chain; a softer one is only a rub
const STUCK = 3;            // s stuck, and the car stands on the road again; a rival gets twice as long, he backs out by himself first
const SEES = 60;            // m, how far away a driver looks at the other cars
const SPLITS = ['long', 'back']; // where the first two parts of a lap end, a third of it each; the line is the third
let ends = null; const splitAt = (way, i) => (ends ??= SPLITS.map((name) => way.things.find((one) => one.name === name).to))[i]; // m
const TAPE = 10;            // steps between two places a ghost remembers: 0.083 s
const PAR = 210, HUNDRED = 100000; // s: a race quicker than this is worth 30 points for each second (PLAY); ms: a lap is worth what it is under 100 s

// options: mode 'race' or 'time'; ghost: what an earlier run left in state.ghost (or result().ghost).
export function create({ seed = 1, options = {} } = {}) {
  const way = road(), mode = options.mode === 'time' ? 'time' : 'race', slot = (k) => [GRID.first - GRID.gap * k, k % 2 ? GRID.aside : -GRID.aside];
  const draw = RIVALS.map((_, k) => k).sort((a, b) => chance(seed, 700 + a) - chance(seed, 700 + b)); // the places on the grid are drawn by lot, the visitor's is the last one
  const cars = mode === 'race' ? [newCar(...slot(5), 0, way), ...RIVALS.map((_, k) => newCar(...slot(draw.indexOf(k)), 0, way))] : [newCar(-60, read(way, way.line, -60), 25, way)];
  if (mode === 'time') cars[0].throttle = 1;
  const ghost = mode === 'time' && options.ghost?.path?.length > 20 ? { time: options.ghost.time, splits: options.ghost.splits || [], path: options.ghost.path } : null;
  return {
    mode, seed, tick: 0, time: 0, laps: LAPS, length: way.length, cars, minds: mode === 'race' ? RIVALS.map((style) => newMind(style)) : [],
    runs: cars.map(() => ({ lap: 0, times: [], best: null, began: null, finish: null })), order: cars.map((_, k) => k), place: cars.length, passed: cars.map(() => 0), passedNow: [], behind: cars.map((_, k) => mode === 'race' && k > 0), // behind[k]: the visitor is behind rival k
    firstGas: null, rubbed: -9, idle: 0, stuck: 0, held: 0, wrong: 0, touched: 0, off: 0, ghost, first: ghost ? ghost.time : null, tape: [], splits: [], delta: null, next: null, now: { air: false, kerb: false, grass: false, lock: false, slide: false, spin: false, tow: false, wrong: false, stuck: false },
    skills: mode === 'race' ? newSkills() : null, score: 0, done: false, ended: null, after: 0, events: [],
  };
}

// ---- where things are, for the picture ----
export const pose = (state, k = 0) => { const { x, y, z, heading, pitch, roll } = state.cars[k]; return { x, y, z, heading, pitch, roll }; };
// The ghost now, or null: the own best lap at this moment of the lap.
export function ghostAt(state) {
  const { ghost } = state, { began } = state.runs[0]; if (!ghost || began === null || state.done) return null; const u = (state.time - began) / (TAPE * STEP), i = Math.floor(u), { path } = ghost; if (i + 1 >= path.length) return null;
  const a = path[i], b = path[i + 1], f = u - i, at = (n) => a[n] + (b[n] - a[n]) * f, s = at(3); return { x: at(0), y: at(1), z: placeAt(road(), s, 0).z, heading: at(2), pitch: placeAt(road(), s, 0).pitch, roll: placeAt(road(), s, 0).roll, s };
}
// The driving line ahead, for a painted guide: { x, y, z, heading, tone }, tone 0 go, 1 lift, 2 brake.
export function guide(state, { count = 15, every = 5, from = 6 } = {}) {
  const way = road(), car = state.cars[0], pace = paceOf(way, 0.9, 0.9), can = stopAt(car.speed), out = [], begin = Math.ceil((car.s + from) / every) * every; // it lies still on the road
  for (let i = 0; i < count; i++) { const s = begin + i * every, d = s - car.s, v = read(way, pace, s), need = v < car.speed ? (car.speed ** 2 - v * v) / 2 / Math.max(3, d) / can : 0, p = placeAt(way, s, read(way, way.line, s)); out.push({ x: p.x, y: p.y, z: p.z, heading: p.heading, pitch: p.pitch, roll: p.roll, tone: need > 0.62 ? 2 : need > 0.28 ? 1 : 0 }); }
  return out;
}
// A flat list for the frame's `view`: PER numbers for each car, then PER for the ghost (far below the ground while there is none). x y z heading pitch roll: the plane under its tyres;
// wheels: rad, plus left; turned: front pair, rear pair; then how the body stands on that plane: heave (m), dive (rad, nose up), lean (rad, left side low); travel of the four springs (m); each wheel's own turning (rad).
export const PER = 20;
const seen = (car) => [car.x, car.y, car.z, car.heading, car.pitch, car.roll, car.wheels, ...car.rolled, car.heave, car.dive, car.lean, ...car.travel, ...car.turned], still = (x, y, z, heading, pitch, roll) => [x, y, z, heading, pitch, roll, ...new Array(PER - 6).fill(0)];
export const view = (state) => { const out = []; for (const car of state.cars) out.push(...seen(car)); if (state.mode === 'time') { const g = ghostAt(state); out.push(...(g ? still(g.x, g.y, g.z, g.heading, g.pitch, g.roll) : still(state.cars[0].x, state.cars[0].y, -50, state.cars[0].heading, 0, 0))); } return out; };
export const ANGLES = Object.freeze(Array.from({ length: 6 }, (_, k) => k * PER + 3)); // headings turn the short way; TIME ATTACK has two cars only and needs the first two

const say = (state, type, more) => state.events.push({ type, ...more });
// An event when something begins, not while it lasts.
const edge = (state, name, on, more) => { if (on && !state.now[name]) say(state, name, more?.()); state.now[name] = on; };

const lift = (car, way) => { const { rolled, turned } = car; Object.assign(car, newCar(car.s, clamp(car.across, -2, 2), 9, way), { rolled, turned, ghost: 2 }); };
function backOnTrack(state, way) { // on the road again, rolling, and for two seconds nobody can touch it
  lift(state.cars[0], way); state.stuck = 0; if (state.skills) lose(state.skills, state.events, 'back'); say(state, 'back');
}
function sortCars(state) {
  const far = (k) => (state.runs[k].finish !== null ? 1e6 - state.runs[k].finish : state.cars[k].s); state.order.sort((a, b) => far(b) - far(a)); const place = state.order.indexOf(0) + 1; state.passedNow = [];
  if (state.time > 0.5) for (let k = 1; k < state.cars.length; k++) { // overtaken for good: ahead by a car's length for a moment
    const ahead = state.cars[0].s - state.cars[k].s, now = state.behind[k] ? ahead > 1.5 : ahead < -1.5; state.passed[k] = now ? state.passed[k] + STEP : 0;
    if (state.passed[k] > 0.45 && state.runs[k].finish === null && !state.done) { state.behind[k] = !state.behind[k]; state.passed[k] = 0; if (!state.behind[k]) { state.passedNow.push(k); say(state, 'pass', { who: RIVALS[k - 1].name, car: k, place }); } else say(state, 'passed', { who: RIVALS[k - 1].name, car: k, place }); }
  }
  state.place = place;
}
function count(state, way, k, was) { // laps, times, splits
  const car = state.cars[k], run = state.runs[k], { length } = way, at = (s) => state.time - (car.s - s) / Math.max(1, car.speed); if (run.finish !== null) return;
  if (run.began === null) { if (was < 0 && car.s >= 0) { run.began = k === 0 && state.mode === 'race' ? 0 : at(0); run.lap = 1; if (k === 0) { state.tape = []; state.splits = []; } } return; }
  const mine = k === 0, line = run.lap * length;
  if (mine) for (let i = state.splits.length; i < SPLITS.length; i++) { const s = (run.lap - 1) * length + splitAt(way, i); if (was < s && car.s >= s) { const time = at(s) - run.began, best = state.mode === 'time' ? state.ghost?.splits?.[i] : run.splits?.[i]; state.splits.push(time); say(state, 'split', { index: i, time, delta: best ? time - best : null }); } }
  if (car.s < line) return;
  const now = at(line), time = now - run.began, old = run.best; run.times.push(time); run.began = now; const best = old === null || time < old; if (best) { run.best = time; if (mine) run.splits = [...state.splits, time]; }
  if (mine) {
    const first = state.ghost?.time ?? null, delta = state.mode === 'time' ? (first === null ? null : time - first) : old === null ? null : time - old;
    if (state.mode === 'time' && state.tape.length > 20 && (first === null || time < first)) state.ghost = { time, splits: [...state.splits, time], path: state.tape };
    state.tape = []; state.splits = []; say(state, 'lap', { lap: run.lap, time, best: state.mode === 'time' ? first === null || time < first : best, delta, left: LAPS - run.lap }); if (LAPS - run.lap === 1) say(state, 'last');
  }
  if (run.lap >= LAPS) { run.finish = now; if (!mine && !state.done) say(state, 'home', { who: RIVALS[k - 1].name, car: k }); } else run.lap += 1;
}
function finish(state, how) {
  if (state.skills) bank(state.skills, state.events); state.done = true; state.ended = how; sortCars(state); say(state, 'finish', { how, place: state.place }); state.score = points(state);
}
function points(state) {
  if (state.mode === 'time') { const { best } = state.runs[0]; return best === null ? 0 : Math.max(1, Math.round(HUNDRED - best * 1000)); }
  const banked = state.skills.banked; if (!state.done) return banked; const { finish: at } = state.runs[0]; return banked + (at === null ? 0 : PLACE_POINTS[state.place - 1] + Math.max(0, Math.round((PAR - at) * 30)));
}

// What the cars ahead leave of the air for car k: tow, how much less stands against it, and dirty, how much less presses it down; 1 is all of WAKE (drive-car.js). Right behind it is the
// most, a car's length further back two thirds of it, five lengths a third, ten nothing. Half a car's width beside the other's track the wings have their air back, a whole width beside it the tow is gone too.
const air = { tow: 0, dirty: 0 };
function airOf(cars, k, way = road()) {
  air.tow = air.dirty = 0; const me = cars[k]; for (let i = 0; i < cars.length; i++) {
    const other = cars[i], d = lead(way, me, other); if (i === k || d < 2.5 || d > 36 || other.speed < 8 || other.ghost > 0) continue; const lengths = Math.max(1, d / CAR.long - 1), aside = Math.abs(other.across - me.across), left = clamp((10 - lengths) / 3, 0, 1) / (1 + 0.45 * (lengths - 1));
    air.tow = Math.max(air.tow, left * clamp((1.5 - aside) / 1.1, 0, 1)); air.dirty = Math.max(air.dirty, left * clamp((0.8 - aside) / 0.6, 0, 1));
  } return air;
}
const REST = Object.freeze({ corner: 0.5, brake: 0.5, errs: 0, blocks: 0 });
export function step(state, input) {
  input ||= {}; const way = road(), { cars, runs, minds, events } = state, car = cars[0]; events.length = 0; state.tick += 1; state.time = state.tick * STEP; const { time } = state;
  const was = cars.map((one) => one.s), touching = !!(input.key || input.steer || input.throttle || input.brake);
  // ---- the visitor
  let own = input;
  state.held = !car.back && input.brake > 0.3 && !(own.throttle > 0.05) && Math.abs(car.speed) + Math.abs(car.side) < 0.35 ? state.held + STEP : 0; if (state.held > 0.35) own = { ...own, brake: 1 }; // (half a thumb on the brake holds the car, the car's own rule; held on, it wants to go backwards like a whole one)
  if (state.done) { state.after += STEP; state.rest ||= newMind(REST); own = pilot(car, way, state.rest, REST, []); }
  if (!state.done) { state.idle = touching || car.speed > 1 ? 0 : state.idle + STEP; if (state.firstGas === null && own.throttle > 0.5) state.firstGas = time; if (input.reset && car.ghost <= 0) backOnTrack(state, way); }
  moveCar(car, way, own, airOf(cars, 0)); fence(car, way);
  if (car.ghost > 0 && car.ghost < 0.1 && cars.some((one) => one !== car && Math.hypot(one.x - car.x, one.y - car.y) < CAR.long + 0.3)) car.ghost = 0.1; // (it can be touched again only when it stands in nobody)
  // ---- the rivals
  const winner = Math.min(...runs.map((one) => one.finish ?? Infinity));
  for (let k = 1; k < cars.length; k++) {
    const style = RIVALS[k - 1], mind = minds[k - 1], other = cars[k]; if (runs[k].finish !== null) { mind.corner = mind.brake = 0.5; other.ghost = 1; } else daily(mind, style, form(state.seed, k, runs[k].lap));
    const put = pilot(other, way, mind, runs[k].finish !== null ? REST : style, cars.filter((one) => one !== other && Math.abs(lead(way, other, one)) < SEES), { seed: state.seed * 7 + k * 101 });
    if (time < mind.ready) put.throttle = 0; else if (time < 3) put.throttle = Math.min(put.throttle, style.launch[1]); moveCar(other, way, put, airOf(cars, k)); fence(other, way); mind.hung = time > 3 && Math.abs(other.speed) < 1.2 ? mind.hung + STEP : 0; if (mind.hung > STUCK * 2) { lift(other, way); mind.hung = mind.lost = mind.out = 0; } if (mind.wrong && mind.wrongAt !== mind.told && Math.abs(other.across) > HALF - 0.4) { mind.told = mind.wrongAt; say(state, 'slip', { who: style.name, car: k }); }
  }
  // ---- touching
  state.touched = 0; for (let a = 0; a < cars.length; a++) for (let b = a + 1; b < cars.length; b++) {
    const into = touch(cars[a], cars[b]); if (!into) continue; settle(cars[a], way); settle(cars[b], way); if (a) continue;
    state.touched = Math.max(state.touched, into); if (into <= (Math.abs((cars[b].x - car.x) * Math.cos(car.heading) + (cars[b].y - car.y) * Math.sin(car.heading)) < 2.4 ? SIDE : HIT)) { if (into > 0.3 && state.time - state.rubbed > 0.5 && !state.done) { state.rubbed = state.time; say(state, 'rub', { car: b, who: RIVALS[b - 1].name }); } } else if (!state.done) { say(state, 'hit', { hard: clamp(into / 8, 0, 1), car: b, who: RIVALS[b - 1].name }); if (state.skills) lose(state.skills, events, 'hit'); }
  }
  if (car.knock > 1.2 && !state.done) { say(state, 'wall', { hard: clamp(car.knock / 14, 0, 1), side: car.wall }); if (state.skills) lose(state.skills, events, 'wall'); }
  for (let k = 0; k < cars.length; k++) count(state, way, k, was[k]);
  sortCars(state);
  // ---- the lap that is being driven, for the ghost
  const run = runs[0]; if (state.mode === 'time' && run.began !== null && !state.done) { const due = (time - run.began) / (TAPE * STEP); while (state.tape.length <= due) state.tape.push([+car.x.toFixed(3), +car.y.toFixed(3), +car.heading.toFixed(4), +car.s.toFixed(2)]); }
  if (state.mode === 'time' && state.ghost && run.began !== null) state.delta = behindGhost(state, way);
  // ---- what the visitor hears, sees and is told
  if (!state.done) {
    const all = Math.abs(car.across) > HALF + 0.75; state.off = all ? state.off + STEP : 0;
    edge(state, 'air', car.light > (state.now.air ? 0.30 : 0.50) && car.speed > 20); edge(state, 'kerb', car.under.includes('kerb') && car.speed > 6, () => ({ side: car.across > 0 ? 1 : -1 })); edge(state, 'grass', all, () => ({ ground: car.under.includes('gravel') ? 'gravel' : 'grass' })); edge(state, 'lock', car.lock > (state.now.lock ? 0.2 : 0.6)); edge(state, 'slide', Math.abs(car.slide) > (state.now.slide ? 0.10 : SLIDES) && car.speed > (state.now.slide ? 5 : 9)); edge(state, 'spin', Math.abs(car.slide) > (state.now.spin ? 0.5 : 1.05)); edge(state, 'tow', car.tow > (state.now.tow ? 0.2 : 0.5) && car.speed > (state.now.tow ? 11 : 17));
    const facing = Math.cos(car.heading - headingAt(way, car.s)); state.wrong = facing < -0.2 && car.speed > 2 ? state.wrong + STEP : 0; edge(state, 'wrong', state.wrong > 0.8);
    // Stuck: wanting to drive and getting nowhere, or standing on the grass or the wrong way round. Whoever backs out by himself is not stuck.
    const nowhere = Math.abs(car.speed) < 1.6 || (facing < 0 && car.speed < 6) || (all && car.speed < 3); state.stuck = touching && nowhere && car.speed > -1 && time > 1.5 ? state.stuck + STEP : Math.max(0, state.stuck - 4 * STEP); if (state.stuck > STUCK || state.wrong > STUCK) backOnTrack(state, way);
    const here = wrap(way, car.s), next = way.things.find((one) => one.hand && one.from > here - 1) ?? way.things.find((one) => one.hand), far = (next.from - here + way.length) % way.length, slow = Math.min(...[0.3, 0.5, 0.7].map((u) => read(way, paceOf(way, 0.9, 0.9), mix(next.from, next.to, u)))); state.next = { name: next.name, hand: next.hand, distance: far, time: far / Math.max(4, car.speed), pace: slow, hard: slow < 18 ? 2 : slow < 27 ? 1 : 0 };
    if (state.skills) judge(state, way, own); state.score = points(state);
    if (run.finish !== null) finish(state, 'finished'); else if (time > winner + AFTER || time > LONGEST) finish(state, 'late'); else if (state.idle > IDLE) finish(state, 'idle');
  }
}
// s behind (plus) or ahead of the own best lap at this place of the course
function behindGhost(state, way) { const { path } = state.ghost, s = state.cars[0].s - (state.runs[0].lap - 1) * way.length, base = Math.floor(path[1][3] / way.length) * way.length; let a = 0, b = path.length - 1; if (s >= path[b][3] - base) return state.delta; while (b - a > 1) { const m = (a + b) >> 1; if (path[m][3] - base <= s) a = m; else b = m; } const u = (s - path[a][3] + base) / Math.max(0.01, path[b][3] - path[a][3]); return state.time - state.runs[0].began - (a + u) * TAPE * STEP; }

// place, time s, laps: each lap's time, best s, gap: s behind the winner, or ahead of the second (reckoned while that one is still on its way), order: names, YOU for the visitor.
// time attack: best, first: the lap one had to beat (or null), beat, ghost: keep it and hand it to the next create().
export function result(state) {
  if (!state.done) return null; const { runs, mode, ended, score, place, order, skills } = state, run = runs[0], finished = mode === 'time' ? run.best !== null : ended === 'finished';
  if (mode === 'time') return { ok: finished, finished, ended, mode, score, best: run.best, laps: [...run.times], first: state.first, beat: finished && (state.first === null || run.best < state.first), ghost: state.ghost };
  const names = order.map((k) => (k ? RIVALS[k - 1].name : 'YOU')), other = runs[order[place === 1 ? 1 : 0]], chaser = state.cars[order[1]],
    gap = !finished ? null : place > 1 ? run.finish - other.finish : other.finish !== null ? other.finish - run.finish : (LAPS * state.length - chaser.s) / Math.max(8, chaser.speed) + state.time - run.finish;
  return { ok: finished && place <= 3, finished, ended, mode, score, place, time: run.finish, laps: [...run.times], best: run.best, gap, order: names, rival: names[place === 1 ? 1 : 0], skills: skills.banked, chain: skills.best, count: skills.count, points: { place: finished ? PLACE_POINTS[place - 1] : 0, skills: skills.banked, time: finished ? score - skills.banked - PLACE_POINTS[place - 1] : 0 } };
}

// The autopilot for the start screen, tests and films: the same driver as the rivals', at the visitor's wheel. skill 0 to 1.
export function bot(skill = 1) {
  const u = clamp(skill, 0, 1), share = mix(0.445, 0.96, u), style = { corner: share, brake: mix(0.45, 0.95, u), errs: mix(0.2, 0, u), blocks: 0, shaky: mix(0.35, 0, u) }; let mind = newMind(style);
  return (state) => { if (state.tick === 0) mind = newMind(style); mind.eager = mix(0.3, 1.3, u); return pilot(state.cars[0], road(), mind, style, state.cars.slice(1).filter((one) => Math.abs(lead(road(), state.cars[0], one)) < SEES), { seed: state.seed + 5000 }); };
}
