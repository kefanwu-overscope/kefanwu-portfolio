// POINT CLOUD NINE, the scanner's rules (project scanner): the arcade's lights go out and only what the beam touches can be seen, as points that stay.
// Nine things stand about in the dark, one is asked for at a time: scan for it, mark it. The battery is the clock, scanning empties it faster, a find
// charges it. Everything already scanned stays, so who remembers where the guitar was finds it at once when it is asked for, and quick finds chain.
// Rules only: no THREE, no DOM, no clock, no Math.random. A game: every number in here is chosen for play and none is a figure of the project's scanner;
// the hall and the places are calculated from the hall's model (scan-hall.js), not measured. Players it was tuned with: tools/studio-play-20270119/scan.md.
import { HALL, THINGS, CELL } from './scan-hall.js';

export { HALL, THINGS, CELL };
export const STEP = 1 / 120; // s

const clamp = (value, low = 0, high = 1) => (value < low ? low : value > high ? high : value);
const mix = (a, b, u) => a + (b - a) * u;
// A number from 0 to 1 for a pair of whole numbers, always the same one. (The same function as in race-core.js.)
export function chance(seed, n) {
  let h = (Math.imul(seed | 0, 0x9e3779b1) ^ Math.imul((n | 0) + 0x6d2b79f5, 0x85ebca6b)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

// ---- light: how much of the cloud shows in a direction, from 0 (dark) to 1 (every point there is). All PLAY, chosen so that one easy sweep shows a thing ----
export const BEAM = Object.freeze({ r: 7, power: 8 });     // degrees, soft towards the edge; light a second in the middle of it
export const HAND = Object.freeze({ most: 420, follow: 0.045, keys: 74, grow: 0.22, slow: 0.7 }); // the head follows a finger: degrees a second at most, s; keys: degrees a second, s to full speed, share of it while scanning
export const SWEEP = Object.freeze({ seconds: 1.7, light: 0.16 }); // the one free look round at the start
export const RING = Object.freeze({ seconds: 0.8, reach: 11, more: 5, light: 0.42 }); // a find sends a ring of light through the hall: degrees, and so many more for each step of the chain

// ---- the battery, 1 is full (PLAY) ----
export const DRAIN = Object.freeze({ wait: 1 / 50, scan: 1 / 36 });  // a second; the second one is added while the beam is on
export const CHARGE = Object.freeze({ first: 0.22, last: 0.12 });    // for a find; less and less, so that the end is tight
export const WRONG = 0.08;                                           // a wrong mark costs so much
export const LOW = 0.22;                                             // from here on it beats

// ---- marking and points (PLAY) ----
export const REACH = Object.freeze({ least: 1, most: 2.4, usual: 1.2 }); // degrees beside a thing that still count: more for a finger than for a mouse
const AGAIN = 0.25;                                         // s between two marks
export const DARK = 0.25;                                   // a thing of which less than this shows cannot be marked yet: nobody wins by heart
export const CHAIN = Object.freeze({ within: 6, most: 5 });  // a find so soon after the one before raises the factor by one; a later one, or a wrong mark, sets it back
export const POINTS = Object.freeze({ find: 500, quick: 500, over: 10, all: 1500, left: 3000 }); // a find, more for a quick one, none of that after `over` seconds; all nine; the battery that is left
export const HINTS = Object.freeze([{ after: 5, r: 13 }, { after: 9, r: 7 }]); // s without a find: a ring round the place, then a smaller one
export const FIRST = Object.freeze({ drain: 0.5, hints: [0.5, 5] }); // until the first find the battery lasts longer and the rings come at once: the first one shows how it goes

// ---- the hall in the dark ----
const LEVELS = Object.freeze([[0, 0], [0, 0], [0, 1], [0, 1], [1, 1], [1, 2], [1, 2], [2, 2], [2, 2]].map(Object.freeze)); // the first finds stand near and large, the last ones far or high; from, to
const PLACES = Object.freeze({ eight: 2 });                  // how many of its places a thing uses: at the third one the ball stands half behind a sign and in so bright a light that it is white
const inside = (b, x, y, m = 0) => x >= b[0] - m && x <= b[2] + m && y >= b[1] - m && y <= b[3] + m;
const apart = (a, b) => a.piece[0] + a.piece[2] <= b.piece[0] || b.piece[0] + b.piece[2] <= a.piece[0] || a.piece[1] + a.piece[3] <= b.piece[1] || b.piece[1] + b.piece[3] <= a.piece[1];
export const spotOf = (thing) => THINGS[thing.kind].spots[thing.spot];
export const middle = (thing) => { const b = spotOf(thing).box; return [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; };
const GRIDS = new Map(); // the outlines, read once: spot -> Uint8Array of cells
function grid(spot) {
  let g = GRIDS.get(spot); if (g) return g; const [w, h] = spot.cells; g = new Uint8Array(w * h);
  for (let i = 0; i < g.length; i += 1) g[i] = (parseInt(spot.bits.substr(2 * (i >> 3), 2), 16) >> (i & 7)) & 1;
  GRIDS.set(spot, g); return g;
}
// Which nine places this round has, and the order in which they are asked for.
function deal(seed) {
  for (let go = 0; go < 400; go += 1) {
    const order = THINGS.map((unused, i) => [chance(seed, 100 * go + i), i]).sort((a, b) => a[0] - b[0]).map((pair) => pair[1]);
    const list = order.map((kind, at) => ({ kind, spot: Math.min(LEVELS[at][0] + Math.floor((1 + LEVELS[at][1] - LEVELS[at][0]) * chance(seed, 100 * go + 50 + at)), (PLACES[THINGS[kind].id] ?? THINGS[kind].spots.length) - 1) })), first = spotOf(list[0]);
    if (first.count < 150 || Math.abs(first.box[0] + first.box[2]) > 44) continue; // the first one: large, and near the middle of the picture
    if (list.every((a, i) => list.every((b, j) => j <= i || apart(spotOf(a), spotOf(b))))) return list;
  }
  return THINGS.map((unused, kind) => ({ kind, spot: 0 }));
}

export function create({ seed = 1 } = {}) {
  const things = deal(seed).map((one) => ({ ...one, id: THINGS[one.kind].id, found: false, seen: 0, light: new Array(spotOf(one).cells[0] * spotOf(one).cells[1]).fill(0) }));
  return {
    seed, time: 0, phase: 'sweep', aim: [0, -9], speed: 0, way: [0, 0], scanning: false, battery: 1, rings: [], map: new Array(MAP[0] * MAP[1]).fill(0),
    things, wanted: 0, since: 0, found: 0, chain: 1, best: 1, wrong: 0, hints: 0, hint: null, rest: 0, down: false, score: 0, used: 0, slowest: 0, done: false, events: [],
  };
}
export const wantedOf = (state) => state.things[state.wanted] ?? null;
// What share of a thing shows: what a player goes by.
export const shown = (thing) => thing.seen / spotOf(thing).count;

// The light one beat of the scanner leaves in a direction; the same for the rules and for the picture. A shot (an event of type 'shot') is a round spot { x, y, r }, a ring
// { x, y, from, to } (degrees from its middle) or an upright line { line: true, from, to } (yaw), each with its `power`.
const soft = (q) => { const u = clamp((1 - q) / 0.6); return u * u * (3 - 2 * u); };
export function lightOf(shot, x, y) {
  if (shot.line) return x > shot.from && x <= shot.to ? shot.power : 0;
  const d = Math.hypot((x - shot.x) * Math.cos(y * Math.PI / 180), y - shot.y); if (shot.to !== undefined) return d > shot.from && d <= shot.to ? shot.power : 0;
  return d < shot.r ? shot.power * soft(d / shot.r) : 0;
}
// How far a shot can reach: [left, low, right, high].
export function reachOf(shot) {
  if (shot.line) return [shot.from, HALL.pitch[0], shot.to, HALL.pitch[1]]; const r = shot.to ?? shot.r, wide = r / Math.cos(clamp(Math.abs(shot.y) + r, 0, 60) * Math.PI / 180); return [shot.x - wide, shot.y - r, shot.x + wide, shot.y + r];
}
function shoot(state, shot) {
  shot.type = 'shot'; state.events.push(shot); const [l, low, r, high] = reachOf(shot);
  for (const t of state.things) {
    const s = spotOf(t), b = s.box; if (t.found || b[2] < l || b[0] > r || b[3] < low || b[1] > high) continue; const g = grid(s), [w, h] = s.cells;
    for (let j = 0, at = 0; j < h; j += 1) for (let i = 0; i < w; i += 1, at += 1) { if (!g[at]) continue; const more = lightOf(shot, b[0] + CELL * (i + 0.5), b[1] + CELL * (j + 0.5)); if (more > 0) { const was = t.light[at], now = Math.min(1, was + more); t.light[at] = now; t.seen += now - was; } }
  }
  if (!shot.line) for (let j = Math.max(0, Math.floor((low - HALL.pitch[0]) / 2)); j <= Math.min(MAP[1] - 1, (high - HALL.pitch[0]) / 2); j += 1) for (let i = Math.max(0, Math.floor((l - HALL.yaw[0]) / 2)); i <= Math.min(MAP[0] - 1, (r - HALL.yaw[0]) / 2); i += 1) if (!state.map[j * MAP[0] + i] && lightOf(shot, HALL.yaw[0] + 2 * i + 1, HALL.pitch[0] + 2 * j + 1) > 0) state.map[j * MAP[0] + i] = 1;
}
const MAP = [Math.ceil((HALL.yaw[1] - HALL.yaw[0]) / 2), Math.ceil((HALL.pitch[1] - HALL.pitch[0]) / 2)]; // where the beam or a ring has been, in squares of two degrees
const beenAt = (state, x, y) => Boolean(state.map[clamp(Math.floor((y - HALL.pitch[0]) / 2), 0, MAP[1] - 1) * MAP[0] + clamp(Math.floor((x - HALL.yaw[0]) / 2), 0, MAP[0] - 1)]);

function mark(state, [x, y], reach) {
  const wide = clamp(reach || REACH.usual, REACH.least, REACH.most), thing = wantedOf(state); state.rest = AGAIN;
  if (inside(spotOf(thing).box, x, y, wide)) {
    if (shown(thing) < DARK) { state.events.push({ type: 'dark', x, y }); return; }
    const since = state.since; state.chain = state.found && since < CHAIN.within ? Math.min(CHAIN.most, state.chain + 1) : 1; state.best = Math.max(state.best, state.chain);
    const points = Math.round((POINTS.find + POINTS.quick * clamp(1 - since / POINTS.over)) / 10) * 10 * state.chain, narrow = state.battery < 0.12;
    thing.found = true; state.found += 1; state.score += points; state.slowest = Math.max(state.slowest, since); state.battery = Math.min(1, state.battery + mix(CHARGE.first, CHARGE.last, (state.found - 1) / (state.things.length - 1)));
    state.events.push({ type: 'find', thing: state.wanted, id: thing.id, x, y, points, chain: state.chain, since, narrow, last: state.found === state.things.length });
    state.rings.push({ x: middle(thing)[0], y: middle(thing)[1], t: 0, reach: RING.reach + RING.more * state.chain }); state.wanted += 1; state.since = 0; state.hints = 0; state.hint = null; return;
  }
  if (!beenAt(state, x, y)) { state.events.push({ type: 'dark', x, y }); return; } // (nobody can know anything there yet)
  if (thing.id === 'aircraft' && HALL.home.some((b) => inside(b, x, y, wide))) { state.events.push({ type: 'home', x, y }); return; } // the one that belongs there: right idea, wrong one
  const other = state.things.findIndex((t) => !t.found && inside(spotOf(t).box, x, y, 0.3 * wide)); state.wrong += 1; state.chain = 1; state.battery -= WRONG;
  state.events.push({ type: 'wrong', x, y, other, id: other < 0 ? null : state.things[other].id });
}

// input: aim [yaw, pitch] where a finger or the mouse points, or turn [-1..1, -1..1] from the keys; scan: the beam is on; mark: true (where the beam is) or
// { x, y, reach }.
export function step(state, input = {}) {
  state.events.length = 0; if (state.done) return state; state.time += STEP; state.rest = Math.max(0, state.rest - STEP);
  // the head
  const [ax, ay] = state.aim; let nx = ax, ny = ay;
  if (input.turn && (input.turn[0] || input.turn[1])) {
    const full = HAND.keys * (input.scan ? HAND.slow : 1), k = 1 - Math.exp(-STEP / (HAND.grow / 2)); state.way = [0, 1].map((i) => state.way[i] + (clamp(input.turn[i], -1, 1) * full - state.way[i]) * k); nx += state.way[0] * STEP; ny += state.way[1] * STEP;
  } else {
    state.way = [0, 0]; if (input.aim) {
      const k = 1 - Math.exp(-STEP / HAND.follow), dx = (input.aim[0] - ax) * k, dy = (input.aim[1] - ay) * k, far = Math.hypot(dx, dy), most = HAND.most * STEP, share = far > most ? most / far : 1; nx += dx * share; ny += dy * share;
    }
  }
  nx = clamp(nx, HALL.yaw[0], HALL.yaw[1]); ny = clamp(ny, HALL.pitch[0], HALL.pitch[1]); state.speed = Math.hypot(nx - ax, ny - ay) / STEP; state.aim = [nx, ny];
  // the light
  if (state.phase === 'sweep') {
    const u = (t) => clamp(t / SWEEP.seconds), a = u(state.time - STEP), b = u(state.time), [l, r] = HALL.yaw;
    if (b > a) shoot(state, { line: true, from: mix(l, r, a), to: mix(l, r, b), power: SWEEP.light });
    if (b >= 1) { state.phase = 'hunt'; state.events.push({ type: 'hunt' }); }
  }
  state.scanning = Boolean(input.scan);
  if (state.scanning) shoot(state, { x: nx, y: ny, r: BEAM.r, power: BEAM.power * STEP });
  for (const ring of state.rings) { const wide = (t) => ring.reach * (1 - (1 - clamp(t / RING.seconds)) ** 1.7), from = wide(ring.t), to = wide(ring.t += STEP); if (to > from) shoot(state, { x: ring.x, y: ring.y, from: from || -1, to, power: RING.light * (1 - 0.6 * to / ring.reach) }); }
  if (state.rings.length && state.rings[0].t >= RING.seconds) state.rings.shift();
  if (state.phase === 'sweep') return state;
  // the clock
  const before = state.battery; state.since += STEP; state.battery -= STEP * (state.found ? 1 : FIRST.drain) * (DRAIN.wait + (state.scanning ? DRAIN.scan : 0)); if (state.scanning) state.used += STEP;
  const pressed = Boolean(input.mark); if (pressed && !state.down && !state.rest) mark(state, typeof input.mark === 'object' ? [input.mark.x, input.mark.y] : state.aim, typeof input.mark === 'object' ? input.mark.reach : 0); state.down = pressed;
  if (state.found === state.things.length) return finish(state, 'all');
  if (before >= LOW && state.battery < LOW) state.events.push({ type: 'low' });
  if (state.battery <= 0) { state.battery = 0; return finish(state, 'empty'); }
  const hint = HINTS[state.hints];
  if (hint && state.since >= (state.found ? hint.after : FIRST.hints[state.hints])) {
    const [x, y] = middle(wantedOf(state)), a = 6.283 * chance(state.seed + 5, 10 * state.wanted + state.hints), d = 0.45 * hint.r; state.hints += 1; state.hint = { x: x + d * Math.cos(a), y: y + d * Math.sin(a), r: hint.r }; state.events.push({ type: 'hint', ...state.hint });
  }
  return state;
}
function finish(state, why) {
  state.done = true; state.phase = 'over'; state.why = why; if (why === 'all') state.score += POINTS.all + 10 * Math.round(POINTS.left * state.battery / 10);
  state.events.push({ type: 'over', why, thing: state.wanted }); return state;
}
export const result = (state) => (state.done ? { ok: state.why === 'all', finished: true, score: state.score, found: state.found, chain: state.best, wrong: state.wrong, seconds: state.time, missed: state.why === 'all' ? null : wantedOf(state).id } : null); // (finished: a round counts to its last bit of battery, with the nine or without)

// ---- a player who sees what the screen shows: the points on each thing (`shown`), never where an unseen one stands ----
// quick: degrees a second of the hand in a sweep; share: how much of a thing has to show until it can be known; think: s from then until the hand goes there;
// shake: degrees beside it; remembers: how likely a thing seen on the way is known again when it is asked for; muddle: chance of marking another thing; lost: sweeps without a plan.
export const player = ({ quick = 95, share = 0.5, think = 0.3, shake = 0.4, remembers = 1, muddle = 0, lost = 0, pause = 0.3 } = {}) => (seed = 1) => {
  const seenAt = new Map(), known = new Map(), rows = [-11, -20, 2, -28, -6, -15, 9]; let goal = null, wanted = -1, wait = pause, count = 0, done = 0, side = -1, at = [0, -9], press = 0, fooled = false; const roll = () => chance(seed + 31, count += 1);
  const next = () => { // the next place to sweep to: along rows, or anywhere for one without a plan
    if (roll() < lost) return [mix(-46, 46, roll()), mix(-28, 8, roll())]; const y = rows[Math.floor(done / 2) % rows.length], end = 44 * side; done += 1; if (done % 2) return [clamp(-end, -44, 44), y]; side = -side; return [end, y]; // (to the near end, then across)
  };
  return (state) => {
    if (state.done) return {}; if (press > 0) { press -= 1; return { aim: at, scan: false, mark: press > 6 }; }
    state.things.forEach((t, i) => { if (t.found) { known.delete(i); return; } if (shown(t) >= share && !seenAt.has(i)) { seenAt.set(i, state.time); if (i === state.wanted || roll() < remembers) known.set(i, true); } });
    if (wanted !== state.wanted) { wanted = state.wanted; wait = pause; fooled = roll() < muddle; goal = null; }
    if (state.phase !== 'sweep' && wait > 0) { wait -= STEP; if (!goal) return { aim: at, scan: false }; }
    if (known.has(wanted) && state.time - seenAt.get(wanted) > think) {
      const [x, y] = middle(state.things[wanted]); goal = null; const dx = x - at[0], dy = y - at[1], d = Math.hypot(dx, dy); if (d < 1) { at = [x + shake * (2 * roll() - 1), y + shake * (2 * roll() - 1)]; if (Math.hypot(state.aim[0] - x, state.aim[1] - y) < 1.2) { press = 12; if (shown(state.things[wanted]) < DARK) known.delete(wanted); return { aim: at, scan: false, mark: true }; } return { aim: at, scan: false }; }
      const go = Math.min(d, 2.4 * quick * STEP); at = [at[0] + dx / d * go, at[1] + dy / d * go]; return { aim: at, scan: false };
    }
    if (fooled) { const other = [...known.keys()].find((i) => i !== wanted); if (other !== undefined && state.since > 1.5) { fooled = false; at = middle(state.things[other]); wait = pause; press = 40; return { aim: at, scan: false }; } }
    if (known.size && !known.has(wanted) && seenAt.has(wanted)) { if (roll() < 0.4 * STEP) known.set(wanted, true); } // (forgotten, and seen again)
    if (!goal || Math.hypot(goal[0] - at[0], goal[1] - at[1]) < 1) goal = state.hint && roll() < 0.85 ? [state.hint.x + state.hint.r * (1.2 * roll() - 0.6), state.hint.y + state.hint.r * (1.2 * roll() - 0.6)] : next();
    const dx = goal[0] - at[0], dy = goal[1] - at[1], d = Math.hypot(dx, dy), go = Math.min(d, quick * (state.since > 6 ? 0.6 : 1) * STEP); at = [at[0] + dx / (d || 1) * go, at[1] + dy / (d || 1) * go]; return { aim: at, scan: true };
  };
};
export const bot = (skill = 1) => player({ quick: mix(40, 105, skill), share: mix(0.9, 0.45, skill), think: mix(2, 0.3, skill), shake: mix(1.6, 0.3, skill), remembers: mix(0.3, 1, skill), muddle: mix(0.4, 0, skill), lost: mix(0.9, 0, skill), pause: mix(0.9, 0.2, skill) })(11);
