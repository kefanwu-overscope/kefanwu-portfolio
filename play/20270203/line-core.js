// HOLD THE LINE (lineFollower): a race of four small line followers, three laps, each car on its own painted line between two walls. A real PID loop steers;
// the visitor drags its P, I and D while it drives. More correction holds the car steadier and makes it slower; less makes it faster, and it runs wide into
// the walls, and a wall costs speed. Loosen for the straight, tighten for the bend.
// What the car is and does: line-car.js. The courses: line-course.js. Model, notes for the scene, findings: tools/studio-play-20270119/line.md.
// Rules only: no THREE, no DOM, no clock, no Math.random. A game: no gain, time or speed in here is a result of the project.
import { chance, clamp, mix, scatter, towards } from './race-core.js';
import { ORDER, placeAt, road, thingAt, wrap } from './line-course.js';
import { STEP, WIND, drive, newCar } from './line-car.js';
export { STEP };

export const LAPS = 3;
export const TIME_MOST = 110;      // s, then the race is called off (PLAY)
export const GRID = -0.35;         // m: so far before the line the driven axles stand at the start (PLAY)
export const FADER = 6;            // 1/s, no fader moves faster than from end to end in a sixth of a second (PLAY)
export const START = Object.freeze({ p: 0.85, i: 0.2, d: 0.85 }); // the faders before anybody touches them: round without a knock, and slowly (PLAY)
export const PULL = Object.freeze([0.02, 0.032]); // m/s: every car has one wheel a little stronger than the other, another one in each race, as real motors do; I is what takes it out (PLAY)

// ---- points (PLAY) ----
export const PLACES = Object.freeze([5000, 3000, 1500, 500]);
export const PAR = 1.85, SECOND = 200; // m/s: a lap at this pace is worth nothing; every second under it so many points ...
export const KNOCK = 100, CLOSE = 20; // ... a knock, taken off, never below nothing; a near miss
// The art of it, counted: let go on a straight (quicker than QUICK over its length), then hold the bends behind it without a knock. That is one in a row; the next
// one is worth more, up to ROW_MOST, and all of them more the quicker the straight was; a knock ends the row.
export const QUICK = 2.2;          // m/s: tight all the way is 2.16, somebody who pulls P half way down after three seconds 2.24, a good driver 2.8
export const ROW = 60, ROW_MOST = 8, FLAT_OUT = 2.75; // points for the first in a row, after a straight at FLAT_OUT, m/s
export const NEAR = Object.freeze({ room: 0.024, clear: 0.04, every: 0.8, speed: 1.6 }); // m, m, s, m/s: a near miss comes nearer to a wall than `room` and away again to `clear` without a knock

// ---- tunings ----
// Good places for the faders [p, i, d], thing by thing: found by search (tools/play-tests/line-search.mjs) and rounded;
// the sweeper's then moved by hand to a place as quick with fewer knocks. The sharp rival, `advice` and the bot use them.
export const SETS = Object.freeze({
  straight: [0, 0.16, 0.27], bridge: [0.22, 0, 0.2], sweeper: [0.35, 0.25, 0.65], esses: [0.47, 0, 0.98], corner: [0.7, 0, 0.9], hairpin: [0.95, 0, 0.8],
});
export const LEAD = Object.freeze({ tighten: 0.14, loosen: 0.12 }); // s before a bend begins, and before it ends, that the faders should move
const BEND = (name) => name !== 'straight' && name !== 'bridge';
const tight = (one) => BEND(one.name) || one.long < WORTH; // what wants tight faders: a bend, and a straight too short to be worth loosening
// Where the faders should stand now, for a car that goes on as it does.
export function advice(car, way, sets = SETS, lead = LEAD) {
  const now = thingAt(way, car.s + car.speed * lead.loosen).name, soon = thingAt(way, car.s + car.speed * lead.tighten).name; return sets[!BEND(now) && BEND(soon) ? soon : now];
}
// The three rivals drive the same car by the same rules; only their tuning differs. late, off: s and share by which they miss the best moment and the best
// place; forgets: how often one leaves everything loose for a bend, until it knocks; pace: a share of the drive.
export const RIVALS = Object.freeze([
  { name: 'SHARP', about: 'Well tuned', late: 0.16, off: 0.25, forgets: 0, pace: 0.985 },
  { name: 'WILD', about: 'Loose and fast', late: 0.15, off: 0.2, forgets: 0.36, pace: 1.015 },
  { name: 'STEADY', about: 'Tight and slow', late: 0, off: 0, forgets: 0, pace: 0.985, sets: { straight: [0.7, 0.15, 0.7], bridge: [0.7, 0.15, 0.7], sweeper: [0.95, 0.2, 0.9], esses: [1, 0.1, 1], corner: [1, 0.15, 1], hairpin: [1, 0.15, 1] } },
]);
// On its last lap every rival drives a little faster and judges a little worse, wherever the visitor is. Nobody waits for the visitor and nobody is pulled along.
export const DARE = Object.freeze({ pace: 1.012, wide: 2.2 });
export const WORTH = 1.2;          // m: a straight shorter than this is not called out as one

const KNOBS = ['p', 'i', 'd'];
export function create({ seed = 1, options = {} } = {}) {
  // The visitor's lane is always 1: lane 2 is a tenth to a third of a second slower over a race, and a best score should not hang on a draw.
  const course = ORDER.includes(options.course) ? options.course : ORDER[0], way = road(course), lanes = [1, 2, ...(chance(seed, 2) < 0.5 ? [0, 3] : [3, 0])];
  const cars = lanes.map((lane, k) => ({
    ...newCar(GRID, lane, 0), name: k ? RIVALS[k - 1].name : 'YOU', about: k ? RIVALS[k - 1].about : '', knobs: { ...START }, // where its faders stand, 0..1
    pull: (chance(seed, 10 + k) < 0.5 ? -1 : 1) * mix(PULL[0], PULL[1], chance(seed, 20 + k)), // plus: it pulls to the left
    place: k + 1, gap: 0, lap: 0, times: [], best: null, began: 0, finish: null, knocks: 0, clean: true, // 1..4; m it is ahead of the visitor; laps done, their times; s when this lap began; s at the end; in this lap no knock
    weave: 0, twitch: 0, wound: 0, // 0..1, what each knob does wrong just now: P weaves, D twitches, I has wound up
    swing: 0, low: 1, since: 9,    // for these, and for near misses
  }));
  return {
    game: 'line', seed, course, length: way.length, laps: options.laps ?? LAPS, tick: 0, time: 0, cars, // cars[0] is the visitor's
    held: { p: false, i: false, d: false }, next: ahead(cars[0], way), cue: coach(cars[0], way), advice: [...SETS.straight],
    leg: { tight: false, sum: 0, steps: 0, knocked: false }, quick: false, free: 0, row: 0, // the straight or the bends it is in; whether the last straight was quick, and how much, 0..1; how many in a row
    score: 0, done: false, ended: null, events: [],
  };
}
// What lies before the car, nearest first: the thing it is on (distance 0) and the three after it. `left` metres of it are still to go.
function ahead(car, way) {
  const s = wrap(way, car.s), here = thingAt(way, s), out = [];
  for (let k = 0; k < 4; k++) { const one = way.things[(here.index + k) % way.things.length], distance = k ? (one.from - s + way.length) % way.length : 0; out.push({ index: one.index, name: one.name, bend: BEND(one.name), hand: one.hand, radius: one.radius, long: one.long, distance, time: distance / Math.max(0.6, car.speed), left: k ? one.long : one.to - s }); }
  return out;
}
// What the coach says: the faders want to be loose or tight now, and in so many seconds the other way round, when the thing `index` begins.
function coach(car, way) {
  const s = wrap(way, car.s), { things } = way, here = thingAt(way, s).index, at = (k) => things[(here + k) % things.length];
  for (let k = 0, now = tight(at(0)); ; now = !now) { do k += 1; while (tight(at(k)) === now); const wait = ((at(k).from - s + way.length) % way.length) / Math.max(0.6, car.speed) - (now ? LEAD.loosen : LEAD.tighten); if (wait > 0) return { want: now ? 'tight' : 'loose', in: wait, index: at(k).index }; }
}
const say = (state, type, more) => state.events.push({ type, ...more });
const points = (state, n) => { state.score = Math.max(0, state.score + n); };

function rival(state, car, k, way) { // its own tuning, at its own moment, a little wrong each time
  const { sets = SETS, late, off, forgets, pace } = RIVALS[k - 1], mark = 100 * car.lap + thingAt(way, car.s + car.speed * 0.4).index, last = car.lap === state.laps - 1, wide = last ? DARE.wide : 1;
  const slip = late * wide * scatter(state.seed + 7 * k, mark), aim = 1 + off * wide * scatter(state.seed + 13 * k, mark), asleep = chance(state.seed + 19 * k, mark) < forgets && car.quiet > 3;
  const places = asleep ? sets.straight : advice(car, way, sets, { tighten: LEAD.tighten - slip, loosen: LEAD.loosen + slip }); KNOBS.forEach((key, j) => { car.knobs[key] = towards(car.knobs[key], clamp(places[j] * aim, 0, 1), FADER * STEP); });
  return pace * (last ? DARE.pace : 1);
}
// What each knob does wrong, for its lamp: the turning changes its side again and again (P); the D term is large; the I sum is full.
function faults(car, turned) {
  car.swing = Math.max(Math.abs(car.turn), car.swing * Math.exp(-STEP / 0.4)); if (turned * car.turn < 0 && car.swing > 1.1) car.weave = Math.min(1, car.weave + 0.3 * Math.min(1, car.swing / 2.5)); car.weave *= Math.exp(-STEP / 0.7);
  car.twitch = Math.max(clamp((Math.abs(car.d) - 0.08) / 0.8, 0, 1), car.twitch * Math.exp(-STEP / 0.3)); car.wound = Math.abs(car.sum) / WIND * Math.min(1, 2 * car.knobs.i);
}
function nearMiss(state, car) {
  car.since += STEP; if (car.wall || car.hit) { car.low = 1; return; }
  if (car.room < NEAR.room && car.speed > NEAR.speed && car.quiet > 0.4) car.low = Math.min(car.low, car.room);
  if (car.low < 1 && car.room > NEAR.clear) { if (car.since > NEAR.every) { car.since = 0; points(state, CLOSE); say(state, 'close', { room: car.low }); } car.low = 1; }
}

function legs(state, car, way) { // the straight, or the bends in a row, that the visitor is in; and what it was worth when it ends
  const now = tight(thingAt(way, car.s)), { leg } = state; if (car.hit) { leg.knocked = true; if (state.row) say(state, 'broken', { row: state.row }); state.row = 0; }
  if (now !== leg.tight) {
    if (!leg.tight) { const speed = leg.sum / Math.max(1, leg.steps); state.quick = !leg.knocked && speed > QUICK; state.free = state.quick ? clamp((speed - QUICK) / (FLAT_OUT - QUICK), 0.1, 1) : 0; say(state, 'straight', { quick: state.quick, free: state.free, speed }); }
    else { const good = state.quick && !leg.knocked; const worth = good ? Math.round(ROW * Math.min(++state.row, ROW_MOST) * state.free) : 0; points(state, worth); say(state, 'bends', { held: !leg.knocked, row: good ? state.row : 0, points: worth }); }
    state.leg = { tight: now, sum: 0, steps: 0, knocked: false };
  }
  if (state.time > 1.5) { state.leg.sum += car.speed; state.leg.steps += 1; } // (not while it gets away from the start)
}

// input: { p, i, d } where a finger or a key wants each fader, 0..1; one that is missing stays where it stands.
export function step(state, input) {
  const way = road(state.course), { cars } = state, mine = cars[0]; state.events.length = 0; state.tick += 1; const time = state.tick * STEP, running = !state.done; if (running) state.time = time; if (state.tick === 1) say(state, 'go');
  for (const key of KNOBS) { const wish = input ? input[key] : null; state.held[key] = Number.isFinite(wish); if (state.held[key]) mine.knobs[key] = towards(mine.knobs[key], clamp(wish, 0, 1), FADER * STEP); }
  cars.forEach((car, k) => {
    const { jolt, lost, turn, wall } = car, pace = k ? rival(state, car, k, way) : 1;
    drive(car, way, car.knobs, { seed: state.seed + 101 * k, pull: car.pull, pace: car.finish === null ? pace : 0.55 }); faults(car, turn);
    if (car.hit) { if (car.finish === null) { car.knocks += 1; car.clean = false; if (!k) points(state, -KNOCK); } say(state, 'hit', { car: k, strength: Math.min(1, car.hit / 1.2), side: car.wall }); } else if (car.wall && !wall) say(state, 'scrape', { car: k, side: car.wall });
    if (!k && running) { legs(state, car, way); nearMiss(state, car); if (car.jolt > jolt) say(state, 'joint', { speed: car.speed }); if (car.lost !== lost) say(state, car.lost ? 'lost' : 'found'); }
    const laps = Math.floor(car.s / way.length); if (laps > car.lap && car.finish === null) {
      const took = time - car.began, best = car.best === null || took < car.best; car.lap = laps; car.began = time; car.times.push(took); if (best) car.best = took;
      if (!k) points(state, Math.max(0, Math.round((way.length / PAR - took) * SECOND)));
      say(state, 'lap', { car: k, lap: laps, time: took, best, clean: car.clean }); car.clean = true; if (!k && laps === state.laps - 1) say(state, 'lastLap');
      if (laps >= state.laps) { car.finish = time; say(state, 'finish', { car: k, place: cars.filter((one) => one.finish !== null).length }); }
    }
  });
  // Places: those who are done, in the order of their finish; then who has come furthest. All four lanes are equally long, so metres along the road count.
  if (running) { const was = mine.place; cars.map((_, k) => k).sort((a, b) => (cars[a].finish ?? 1e9) - (cars[b].finish ?? 1e9) || cars[b].s - cars[a].s || a - b).forEach((k, n) => { cars[k].place = n + 1; }); if (mine.place !== was && time > 1.5) say(state, 'place', { place: mine.place, up: mine.place < was }); }
  for (const car of cars) car.gap = car.s - mine.s; state.next = ahead(mine, way); state.cue = coach(mine, way); state.advice = [...advice(mine, way)];
  if (running && (mine.finish !== null || time > TIME_MOST)) { state.done = true; state.ended = mine.finish !== null ? 'finished' : 'late'; if (mine.finish !== null) points(state, PLACES[mine.place - 1]); }
}

// ok: first or second. Nobody has to wait for the others: the race is over when the visitor is through, and the rest are placed as they stand.
export function result(state) {
  if (!state.done) return null; const mine = state.cars[0], finished = state.ended === 'finished';
  return { ok: finished && mine.place <= 2, won: finished && mine.place === 1, finished, ended: state.ended, place: mine.place, time: state.time, laps: [...mine.times], best: mine.best, knocks: mine.knocks, order: [...state.cars].sort((a, b) => a.place - b.place).map((car) => car.name), score: Math.round(state.score) };
}

// ---- for the picture ----
// Where car k stands: the middle of its driven axle on the road, metres; where it points and where it goes, rad; how the road rises there.
export function pose(state, k = 0) { const car = state.cars[k], at = placeAt(road(state.course), car.s, car.across); return { x: at.x, y: at.y, z: at.z, heading: at.heading + car.angle, course: at.heading + car.course, pitch: at.pitch }; }

// ---- a player ----
// A person with two hands (or one) on three faders. It sees the road `late` s late and allows for that; for each bend and each straight it makes up its mind once, `slip`
// s early or late and with its `aim` off by a share, sometimes not at all (`dream`); a hand needs `reach` s to get to another fader and moves it at `speed` 1/s.
export function bot(skill = 1, { hands = 2, sets = SETS, tune = {} } = {}) {
  const h = { late: mix(0.4, 0.2, skill), slip: mix(0.3, 0.05, skill), early: mix(0.12, 0.02, skill), aim: mix(0.4, 0.07, skill), reach: mix(0.35, 0.16, skill), speed: mix(2.2, 4.5, skill), dream: mix(0.35, 0, Math.min(1, 1.3 * skill)), fear: mix(0.3, 0, skill), ...tune };
  const late = Math.round(h.late / STEP); let busy, wish, mark, last, n, seen; const fresh = () => { busy = Array.from({ length: hands }, () => ({ on: null, from: 0 })); wish = { ...START }; mark = ''; last = -1; n = 0; seen = []; };
  return (state) => {
    if (!seen || state.tick < last || state.tick === 0) fresh(); last = state.tick; const mine = state.cars[0], way = road(state.course), time = state.tick * STEP, out = {};
    seen.push([mine.s, mine.speed]); if (seen.length > late + 1) seen.shift(); const [s, speed] = seen[0], car = { s: s + speed * h.late, speed }; // where it takes the car to be
    const at = 100 * Math.floor(car.s / way.length) + thingAt(way, car.s + speed * 0.5).index, slip = h.slip * scatter(state.seed + 501, at) + h.early, places = advice(car, way, sets, { tighten: LEAD.tighten + slip + 0.1, loosen: LEAD.loosen - slip }), key = `${at}:${places}`;
    if (key !== mark) { mark = key; n += 1; if (chance(state.seed + 77, n) >= h.dream) wish = Object.fromEntries(KNOBS.map((k, j) => [k, clamp(places[j] * (1 + h.aim * scatter(state.seed + 900 + j, n)) + h.fear * chance(state.seed + 88, n) * 0.6, 0, 1)])); }
    for (const hand of busy) {
      const need = (k) => Math.abs(wish[k] - mine.knobs[k]) * (k === 'i' ? 0.6 : 1); if (!hand.on || need(hand.on) < 0.03) { const [next] = KNOBS.filter((k) => !busy.some((other) => other !== hand && other.on === k)).sort((a, b) => need(b) - need(a)); if (need(next) > 0.05 && next !== hand.on) { hand.on = next; hand.from = time + h.reach; } }
      if (hand.on && time >= hand.from) out[hand.on] = towards(mine.knobs[hand.on], wish[hand.on], h.speed * STEP);
    }
    return out;
  };
}
