// KEEP YOUR COOL (jacket): a ride against the clock through a desert, a blizzard and a volcano, and through all three again in another order, in a jacket that cools and warms.
// The visitor steers left and right and has one lever between cold and warm. The jacket answers late, so one switches before the next climate begins; too much cold
// overheats the hot side of the cooling module, and then it cools less. A comfortable body rides at full speed; too hot or too cold is slow. Who gets furthest wins.
// The road and the climates: ride-course.js. The body and the jacket: ride-heat.js. A player: ride-bot.js. Notes for the scene, findings: tools/studio-play-20270119/ride.md.
// Rules only: no THREE, no DOM, no clock, no Math.random. A game: no time, speed or warmth in it is a result of the project, and nobody rode with the real jacket.
import { G, STEP, clamp, mix, smooth, towards } from './race-core.js';
import { AHEAD, PUSH, RAMP, RAMP_HEIGHT, ROAD, SIDE, banksAt, bendAt, climateAt, legAt, placeAt, road } from './ride-course.js';
import { COMFORT, HOT_SIDE, FRESH, moveLever, newJacket, soon, warm } from './ride-heat.js';
import { LEAD, advice, bot } from './ride-bot.js';
export { STEP, LEAD, advice, bot };

// All of it chosen for play, unless it says TEXTBOOK.
export const RUN = 80;             // s
export const FULL = 42, EASY = 0.9, SLOW = 0.38; // m/s with a comfortable body; the share of it that is left as soon as it is not, and at the ends of the scale
export const GAIN = 9, LOSE = 7, SNAG = 42; // m/s2: getting faster, getting slower, held by something
export const LAST = Object.freeze({ from: 0.7, full: 0.78, speed: 0.1, load: 0.1 }); // the last quarter, by the clock and so for everybody: so much faster and so much more of every climate
export const BITES = 15, QUICK = 0.12; // m/s2 the bike may take to go to the side as fast as the steering wants (SIDE, ride-course.js); s
export const KEY = Object.freeze({ most: 0.5, on: 1.5, off: 9 }); // an arrow key instead of a thumb: it turns the steering so far, at so much a second, and lets it come back; so a tap is a small correction
export const ICE = Object.freeze({ bites: 1.2, quick: 1.5 }); // on ice: hardly any steering
export const HALF = 0.45;          // m, half the bike's width
export const ROUGH = 0.62, SCRAPE = 0.6; // share of the speed on the rough edge, and along a bank
export const LEAN = Object.freeze({ most: 0.75, lag: 0.13 }); // rad, s; the angle itself is TEXTBOOK: atan(side pull / g)
export const FALL = Object.freeze({ seconds: 1.2, back: 13, shield: 2 }); // s from the touch until one rides on; m/s then; s in which nothing can make one fall
export const HOT_CRACK = Object.freeze({ seconds: 0.35, speed: 22, body: 0.2 }); // a hot crack: held for so long, down to that speed, and so much warmer
export const RIFT = Object.freeze({ speed: 15, body: Object.freeze({ desert: 0, blizzard: -0.2, volcano: 0.25 }) }); // through a rift instead of over it
export const REACH = 1.35, CLOSE = 0.6; // m: a battery is taken from so far; a rock passed nearer than this is a near miss
export function callAt(to, body) { return clamp(CALL[to] + CALL.body * (to === 'cold' ? body : -body), CALL.least, CALL.most); }
export const CLEAN = Object.freeze({ seconds: 4, boost: 3, more: Object.freeze([0.1, 0.125, 0.15, 0.175, 0.2]) }); // comfortable all through a change of climate and for so long after it: a boost, s, and how much, the more the more of them in a row
export const BATTERY_BOOST = 1.5;  // s of the same boost, for a battery taken with a comfortable body: so it is worth steering for then too
export const CALL = Object.freeze({ warm: 2.4, cold: 2.1, body: 2, least: 1.2, most: 3.4 }); // s before the first two changes the game says aloud that it is time to switch; from the third on one has to see it. Later for who is still cool before the heat or warm before the cold (s for the whole way to 1): who obeys at once must not be punished for it
export const GOAL = 5;             // climates: who gets into the fifth has done it; somebody who does nothing does not

export function create({ seed = 1, options = {} } = {}) {
  const way = road(seed), state = {
    game: 'ride', seed, tick: 0, time: 0, left: options.seconds ?? RUN, run: options.seconds ?? RUN, best: Number.isFinite(options.best) ? options.best : null,
    s: 0, across: 0, side: 0, speed: 0, height: 0, climb: 0, flying: false, lean: 0, steer: 0, // where it is and how it goes
    jacket: newJacket(climateAt(way, 0).air), soon: 7, feels: 'good', overheated: false,        // body and hot side
    leg: 0, outside: climateAt(way, 0), last: 0, next: null, told: 0, called: 0,                // the climate
    banks: banksAt(way, 0), rough: false, scraping: false, ice: false, snag: 0, snagged: 0, down: 0, shield: 0, boost: 0, quiet: 0, // the road
    at: 0, taken: [], trial: null, row: 0, comfy: 0,
    count: { batteries: 0, falls: 0, clean: 0, jumps: 0, close: 0, scorched: 0 },
    score: 0, done: false, events: [],
  };
  state.next = nextOf(state, way); return state;
}
function nextOf(state, way) { const leg = way.legs[Math.min(way.legs.length - 1, state.leg + 1)], distance = Math.max(0, leg.from - state.s); return { index: leg.index, name: leg.name, hot: leg.name !== 'blizzard', strength: leg.strength, distance, time: distance / Math.max(12, state.speed), seen: distance < AHEAD }; }
const say = (state, type, more) => state.events.push({ type, ...more });
const hold = (state, seconds, speed) => { state.snag = Math.max(state.snag, seconds); state.snagged = speed; };

// What the bike meets between `from` and where it is now.
function meet(state, way, from) {
  const { things, legs } = way, { s, across, height, count, jacket } = state, climate = legs[state.leg].name; state.ice = false;
  while (state.at < things.length && things[state.at].s + things[state.at].long < s - 5) state.at += 1;
  for (let i = state.at; i < things.length && things[i].s <= s + 1; i++) {
    const one = things[i], end = one.s + one.long, off = Math.abs(across - one.across), over = from < one.s && s >= one.s, on = s >= one.s && s <= end;
    if (one.kind === 'rock') {
      const room = off - one.radius - HALF; if (on && height < 0.6 && room < -0.12 && !state.shield && !state.down) { count.falls += 1; state.down = FALL.seconds; state.shield = FALL.seconds + FALL.shield; state.trial = null; state.row = 0; say(state, 'fall', { climate, side: Math.sign(one.across - across) }); }
      else if (from < end && s >= end && room < CLOSE && height < 0.6 && !state.shield) { count.close += 1; say(state, 'close', { side: Math.sign(one.across - across), room }); }
    } else if (one.kind === 'ice') { if (on && !state.flying && across > one.from && across < one.to) state.ice = true; }
    else if (one.kind === 'crack') {
      if (on && !state.flying && !state.taken.includes(i) && Math.abs(across - mix(one.from, one.to, (s - one.s) / one.long)) < one.half + 0.1) { state.taken.push(i); count.scorched += 1; jacket.body += HOT_CRACK.body; hold(state, HOT_CRACK.seconds, HOT_CRACK.speed); say(state, 'scorch', { from: 'crack' }); }
    } else if (one.kind === 'ramp') {
      if (on && off < one.half && !state.flying) state.height = (s - one.s) * Math.tan(RAMP.angle);
      if (from < end && s >= end && state.height > 0 && !state.flying) { state.flying = true; state.height = RAMP_HEIGHT; state.climb = state.speed * Math.sin(RAMP.angle); count.jumps += 1; say(state, 'jump', { speed: state.speed }); }
    } else if (one.kind === 'rift') {
      if (on && !state.flying && !state.taken.includes(i)) { state.taken.push(i); if (climate === 'volcano') count.scorched += 1; jacket.body += RIFT.body[climate]; say(state, 'rift', { climate }); }
      if (on && !state.flying) hold(state, 0.05, RIFT.speed); if (from < end && s >= end && state.flying) say(state, 'over');
    } else if (one.kind === 'battery' && over && off < REACH && height < 1.7 && !state.down) { state.taken.push(i); count.batteries += 1; jacket.fresh = FRESH; if (state.feels === 'good') state.boost = Math.max(state.boost, BATTERY_BOOST); say(state, 'battery', { body: jacket.body, hot: jacket.hot }); }
  }
  if (state.taken.length > 8) state.taken = state.taken.filter((i) => i >= state.at);
}
// After a fall: the free place on the road that is nearest.
function freeAt(way, s, across) {
  const [right, left] = banksAt(way, s), near = way.things.filter((one) => (one.kind === 'rock' || one.kind === 'crack') && one.s > s - 4 && one.s < s + 60), room = (a) => Math.min(3, ...near.map((one) => (one.kind === 'rock' ? Math.abs(a - one.across) - one.radius : (a > Math.min(one.from, one.to) - 0.5 && a < Math.max(one.from, one.to) + 0.5 ? -1 : 2)) + (one.s - s) / 40));
  let best = clamp(across, right + 1, left - 1), most = -Infinity; for (let a = -3.6; a <= 3.61; a += 0.3) { if (a < right + 0.8 || a > left - 0.8) continue; const worth = Math.min(1.2, room(a)) - 0.12 * Math.abs(a - across); if (worth > most) { most = worth; best = a; } } return best;
}

function ride(state, input, way) {
  const bend = bendAt(way, state.s), { jacket } = state, from = state.s, was = state.side;
  const key = Math.sign(input?.key || 0); if (state.down) state.steer = 0; else if (key) state.steer = towards(state.steer * key < 0 ? 0 : state.steer, key * KEY.most, KEY.on * STEP);
  else state.steer = Number.isFinite(input?.steer) ? clamp(input.steer, -1, 1) : towards(state.steer, 0, KEY.off * STEP);
  // how fast
  const over = clamp((Math.abs(jacket.body) - COMFORT) / (1 - COMFORT), 0, 1), full = FULL * (1 + LAST.speed * state.last) * (state.boost ? 1 + CLEAN.more[clamp(state.row - 1, 0, CLEAN.more.length - 1)] : 1);
  let goal = full * (over ? mix(EASY, SLOW, over) : 1) * (state.rough ? ROUGH : 1) * (state.scraping ? SCRAPE : 1), slower = state.rough || state.scraping ? 2 * LOSE : LOSE;
  if (state.done) { goal = 0; slower = 9; } if (state.down) { goal = 0; slower = SNAG; } else if (state.snag && state.snagged < goal) { goal = state.snagged; slower = SNAG; } if (state.flying) goal = state.speed;
  state.speed = towards(state.speed, goal, (goal > state.speed ? GAIN : slower) * STEP); state.snag = Math.max(0, state.snag - STEP);
  // to the side: the steering wants a speed across the road, a bend carries outwards, and the tyres bite only so hard; in the air nothing changes
  if (!state.flying) { const want = -state.steer * SIDE * clamp(state.speed / 14, 0, 1) - PUSH * bend * state.speed ** 2, { bites, quick } = state.ice ? ICE : { bites: BITES, quick: QUICK }; state.side += clamp((want - state.side) / quick, -bites, bites) * STEP; }
  if (state.down) state.side *= 1 - 5 * STEP;
  state.s = Math.min(way.length - 20, state.s + state.speed * STEP); state.across += state.side * STEP;
  if (state.flying) { state.climb -= G * STEP; state.height += state.climb * STEP; if (state.height <= 0) { state.height = 0; state.flying = false; const deep = way.things.some((one) => one.kind === 'rift' && state.s >= one.s && state.s < one.s + one.long); if (!deep) say(state, 'land', { speed: -state.climb }); state.climb = 0; } }
  else if (state.height) { const on = way.things.some((one) => one.kind === 'ramp' && state.s >= one.s && state.s < one.s + one.long && Math.abs(state.across - one.across) < one.half); if (!on) state.height = Math.max(0, state.height - 4 * STEP); }
  // the banks and the rough edge
  state.banks = banksAt(way, state.s); const [right, left] = state.banks, low = right + HALF, high = left - HALF, touch = state.across > high ? 1 : state.across < low ? -1 : 0; state.quiet = Math.max(0, state.quiet - STEP);
  if (touch && !state.flying) { if (!state.quiet && !state.down) say(state, 'scrape', { side: touch, hard: Math.min(1, Math.abs(state.side) / 6) }); state.quiet = 0.8; state.side = 0; } state.scraping = !!touch && !state.flying; state.across = clamp(state.across, low, high);
  const rough = Math.abs(state.across) > ROAD && !state.flying; if (rough !== state.rough) say(state, rough ? 'off' : 'on', { side: Math.sign(state.across) }); state.rough = rough;
  // how it leans: the pull of the bend and of the steering against gravity
  const pull = state.flying ? 0 : bend * state.speed ** 2 + (state.side - was) / STEP; state.lean += (clamp(Math.atan(pull / G), -LEAN.most, LEAN.most) - state.lean) * STEP / LEAN.lag;
  if (!state.done) meet(state, way, from);
  if (state.down) { state.down = Math.max(0, state.down - STEP); if (!state.down) { state.across = freeAt(way, state.s, state.across); state.side = 0; state.speed = FALL.back; say(state, 'up'); } }
  state.shield = Math.max(0, state.shield - STEP); state.boost = Math.max(0, state.boost - STEP);
}

function climates(state, way) {
  const leg = legAt(way, state.s, state.leg); if (leg !== state.leg) { const was = way.legs[state.leg].name; state.leg = leg; state.trial = state.feels === 'good' && !state.down ? { left: CLEAN.seconds } : null; if (!state.trial) state.row = 0; say(state, 'front', { climate: way.legs[leg].name, from: was, index: leg, good: state.feels === 'good' }); }
  state.outside = climateAt(way, state.s, state.leg); state.outside.load *= 1 + LAST.load * state.last; state.next = nextOf(state, way);
  if (state.next.seen && state.told < state.next.index) { state.told = state.next.index; say(state, 'ahead', { climate: state.next.name, from: way.legs[state.leg].name, seconds: state.next.time }); }
  const to = state.next.hot ? 'cold' : 'warm'; if (state.next.index <= 2 && state.next.time < callAt(to, state.jacket.body) && state.called < state.next.index) { state.called = state.next.index; say(state, 'switch', { to }); } // said aloud for the first two changes only
}
function body(state, input) {
  // state.soon is for a mark that is shown until the first front only: whoever may follow it all the way needs to think of nothing else (ride.md)
  const { jacket } = state; moveLever(jacket, input?.lever, STEP); warm(jacket, state.outside, STEP); if (state.tick % 12 === 1) state.soon = soon(jacket, state.outside);
  const edge = state.feels === 'good' ? COMFORT : COMFORT - 0.04, feels = jacket.body > edge ? 'hot' : jacket.body < -edge ? 'cold' : 'good';
  if (feels !== state.feels) { say(state, feels === 'good' ? 'comfort' : feels, { from: state.feels }); state.feels = feels; if (feels !== 'good') { state.trial = null; state.row = 0; } }
  if (!state.overheated && jacket.hot > HOT_SIDE.warn) { state.overheated = true; say(state, 'overheat'); } else if (state.overheated && jacket.hot < HOT_SIDE.over) { state.overheated = false; say(state, 'eased'); }
  if (feels === 'good') state.comfy += STEP;
  if (state.trial) { state.trial.left -= STEP; if (state.trial.left <= 0) { state.trial = null; state.row += 1; state.count.clean += 1; state.boost = CLEAN.boost; say(state, 'clean', { row: state.row }); } }
}

// input: { steer or key, lever }. steer, -1 to 1, plus to the RIGHT; key, -1, 0 or 1, an arrow key instead; neither: hands off, it comes back to the middle. lever, -1 cold to 1 warm: where a finger or a key wants it; a missing one leaves it where it stands.
export function step(state, input) {
  const way = road(state.seed); state.events.length = 0; state.tick += 1; if (state.tick === 1) say(state, 'go');
  if (state.done) { ride(state, null, way); return; }
  const before = state.left; state.time = state.tick * STEP; state.left = Math.max(0, state.run - state.time); const last = smooth((state.time / state.run - LAST.from) / (LAST.full - LAST.from)); if (last > 0 && !state.last) say(state, 'last'); state.last = last;
  const metres = state.s; ride(state, input, way); climates(state, way); body(state, input); state.score = Math.floor(state.s);
  if (state.best !== null && metres <= state.best && state.s > state.best && state.best > 50) say(state, 'record', { metres: state.best });
  if (state.left <= 10 && before > 10) say(state, 'ten'); if (state.left <= 1e-9) { state.done = true; say(state, 'time', { metres: state.score }); }
}
// ok: got into climate number GOAL.
export function result(state) {
  if (!state.done) return null; const { batteries, falls, clean, jumps, close, scorched } = state.count;
  return { ok: state.leg + 1 >= GOAL, score: Math.round(state.score), metres: state.score, climates: state.leg + 1, batteries, falls, clean, jumps, close, scorched, comfort: state.comfy / state.run };
}

// ---- for the picture ----
// Where the bike is: the middle of its tyres' line on the road, metres, z with what it is above the road; where it points, how it leans (both plus to the left), how the road rises.
export function pose(state) { const at = placeAt(road(state.seed), state.s, state.across); return { x: at.x, y: at.y, z: at.z + state.height, heading: at.heading + Math.atan2(state.side, Math.max(8, state.speed)), lean: state.lean, pitch: at.pitch }; }
export const haze = (state) => clamp((state.jacket.body - COMFORT) / (1 - COMFORT), 0, 1); // too hot: the blur, 0..1
export const frost = (state) => clamp((-state.jacket.body - COMFORT) / (1 - COMFORT), 0, 1); // too cold: the ice at the edges, 0..1
