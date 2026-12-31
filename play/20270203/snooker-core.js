// Pool Sniper, snooker: the course of a frame, without a picture. No THREE, no DOM, no clock, no Math.random: `create` makes a plain state, `step` takes it one
// STEP on. The launcher, its times and the way of a stroke are those of pool-core.js, so the scene can draw both games alike; the table is in snooker-table-data.js,
// the rules in snooker-rules.js, the one across the table (and the autopilot) in snooker-bot.js. What the scene needs: tools/studio-play-20270119/pool.md, "Snooker".
import { copy, DOWN, DROP, inPlay, moving, OFF, pullOf, REST, SPIN } from './pool-physics.js';
import { facts as noFacts, gather, turnTo } from './pool-shots.js';
import { away, dials, mechanism, random, RIG, slow, STEP, TIMES, toNextShot, toRest } from './pool-core.js';
import { advance, ball, BALL, BLACK, chances, clash, COLOURS, isColour, isRed, nameOf, PINK, sight as line, SPOTS, strike, TABLE } from './snooker-table-data.js';
import * as mind from './snooker-bot.js';
import { hidden, inTheD, missed, onBalls, referee, remaining, short, snookered, spotting, targets, touching, whyOf } from './snooker-rules.js';
export { BALL, chances, CLOTH, COLOURS, CUE, CUSHION, CUSHIONS, isColour, isRed, nameOf, POCKETS, SPOTS, TABLE, TIPS, worth } from './snooker-table-data.js';
export { onWord, reds, remaining, RIVAL_NAME, short } from './snooker-rules.js';
export { pullAt, RIG, SKIP, slow, STEP, TIMES } from './pool-core.js'; // (slow: what still rolls may be skipped)

// ---- chosen for play ----
export const RULES = Object.freeze({
  rack: 0.0001, // m; the gap between racked balls; how it is spread is the seed's, so that no two break-offs are alike
  again: 2, // so often at most the balls are put back after a miss, then play goes on
  foul: 1.5, // s; how long a foul's words stand before the other one is at the table
  gives: 12, // points; the one across the table gives up at the start of his turn once he lacks more than this, or any at all with only the pink and the black left
});
export const FULL = Object.freeze({ six: 75, full: 147 }); // the highest break there is, without a free ball
// The dials for the break-off, found by trying several thousand (off the last red on the right, round the table and back behind the baulk-line). Left as they are, they leave the other one no easy red, on any of forty racks.
const breakOff = (y, aim, power) => Object.freeze({ place: Object.freeze([TABLE.baulk - 0.01, y]), aim, tip: Object.freeze([0, 0]), power });
export const BREAK = Object.freeze({ six: breakOff(-0.21, 0.0565, 0.66), full: breakOff(-0.07, -0.0377, 0.6) });
const R = BALL.radius, D = 2 * R;
const number = (v, fallback) => (Number.isFinite(v) ? v : fallback);

// ---- laying out ----
function rack(state) {
  const balls = [ball(0, ...BREAK[state.length].place)], loose = () => (random(state) - 0.5) * RULES.rack / 2, far = D + RULES.rack, n = state.length === 'six' ? 6 : 15; let id = 1;
  for (let row = 0; id <= n; row++) for (let i = 0; i <= row; i++) balls.push(ball(id++, SPOTS[PINK][0] + D + 0.001 + row * far * Math.sqrt(3) / 2 + loose(), (i - row / 2) * far + loose())); // the first red 1 mm behind the pink [3.2]
  for (const c of COLOURS) balls.push(ball(c, ...SPOTS[c])); return balls;
}
function dial(state, aim, tip, power) { state.aim = turnTo(aim); state.tip = [tip[0], tip[1]]; state.power = power; }
export const gameOf = (state) => ({ turn: state.turn, points: state.points, on: state.on, free: state.free, last: state.last });
// The launcher is turned to the middle of the ball that is easiest to pot, of those that may be hit; the visitor does the rest.
export function towards(state) {
  const cue = state.balls[0], far = (x) => Math.hypot(x.x - cue.x, x.y - cue.y), best = chances(state.balls, state.may)[0]; let b = best && state.balls.find((x) => x.id === best.ball);
  if (!b) for (const x of state.balls) if (state.may.includes(x.id) && inPlay(x) && (!b || far(x) < far(b))) b = x;
  return b ? Math.atan2(b.y - cue.y, b.x - cue.x) : null;
}
// options.length: 'six' (six reds, the first choice) or 'full' (fifteen); options.level: 'exhibition' (the first choice) or 'final'; options.first: who breaks, 0 the visitor.
export function create({ seed = 1, options = {} } = {}) {
  const o = options || {}, state = {
    seed: seed >>> 0, rng: seed | 0, mode: 'snooker', length: [o.length, o.mode].includes('full') ? 'full' : 'six', level: o.level === 'final' ? 'final' : 'exhibition', time: 0, phase: 'set', clock: 0, shot: 0,
    balls: [], aim: 0, tip: [0, 0], power: 0.62, inHand: true, breaking: true, pressed: false, waiting: false, spun: true, skip: false,
    turn: o.first === 1 ? 1 : 0, points: [0, 0], on: 'red', free: false, last: false, may: [], named: null, ask: false, offer: null, touching: null, // whose turn, the ball on, what may be hit first; named: the colour (or free ball) of the last stroke; ask: it was not clear which one; offer: what may be asked for after the other's foul
    break: 0, pots: 0, high: [0, 0], fouls: [0, 0], turns: [0, 0], back: 0, undo: null, // the running break and the highest ones
    note: null, events: [], facts: { ...noFacts(), push: null }, told: false, since: 0, score: 0, next: null, sunk: -1, launcher: null, over: null,
  };
  state.turns[state.turn] = 1; state.balls = rack(state); state.may = targets(state, state.balls); const b = BREAK[state.length]; dial(state, b.aim, b.tip, b.power);
  const c = state.balls[0]; state.launcher = { x: c.x, y: c.y, angle: state.aim, side: 0, up: 0, pull: 0, rack: RIG.rest, cue: RIG.rest + RIG.hook, lift: 0, held: 1, clear: 0, off: 0, going: false, from: [c.x, c.y, state.aim] };
  mechanism(state, R); return state;
}

// ---- the cue ball in hand: anywhere in the D ----
export function inD(x, y) { let u = Math.min(0, x - TABLE.baulk), v = y; const far = Math.hypot(u, v), most = TABLE.d - 1e-6; if (far > most) { u *= most / far; v *= most / far; } return [TABLE.baulk + u, v]; }
export function placeInD(balls, x, y) { // the nearest free place in it
  for (let r = 0; r < 0.6; r += 0.006) for (let k = 0, n = r === 0 ? 1 : 24; k < n; k++) { const [u, v] = inD(x + r * Math.cos(2 * Math.PI * k / n), y + r * Math.sin(2 * Math.PI * k / n)); if (inTheD(u, v) && !clash(balls, u, v, 0)) return [u, v]; }
  return null;
}
const HAND = Object.freeze([-0.16, 0.16, -0.24, 0.24, -0.08, 0.08]); // of these places on the baulk-line the one with the easiest shot is offered
function handAt(state) {
  let best = null, most = -1; const cue = state.balls[0]; for (const y of HAND) { const at = placeInD(state.balls, TABLE.baulk - 0.01, y); if (!at) continue; const w = chances(state.balls, state.may, { x: at[0], y: at[1] })[0]?.window ?? 0; if (w > most) { most = w; best = at; } }
  Object.assign(cue, ball(0, ...(best || [TABLE.baulk, 0])));
}

// ---- which ball is meant ----
// The ball that the shot would meet first, played out in the table's own physics; null: none.
export function aimedAt(state, input = {}) {
  const own = copy(state.balls).filter(inPlay), s = dials(state, input || {}), log = []; if (own[0]?.id !== 0) return null; for (const b of own) { b.mode = REST; b.vx = b.vy = b.vz = b.wx = b.wy = b.wz = 0; }
  strike(own[0], s.aim, s.tip[0], s.tip[1], s.power); for (let t = 0; t < 12; t += 1 / 20) { log.length = 0; advance(own, 1 / 20, log, false); const e = log.find((x) => x.type === 'ball' && (x.a === 0 || x.b === 0)); if (e) return e.a === 0 ? e.b : e.a; if (own[0].mode < 2 || own[0].mode > 4) return null; }
  return null;
}
// The ball that is named, if it is clear: the aimed one counts [2.12]. undefined: it is not clear, one has to say which. null: nothing need be named.
export function meant(state, input = {}) {
  const may = (id) => (state.on === 'colour' ? isColour(id) : true) && state.balls.some((b) => b.id === id && b.id && inPlay(b));
  if (state.on !== 'colour' && !state.free) return null; if (Number.isFinite(input.name) && may(input.name)) return input.name;
  const hit = aimedAt(state, input) ?? state.touching; if (state.on === 'colour') return hit !== null && isColour(hit) ? hit : undefined;
  return hit;
}

// ---- one step ----
const say = (state, code, text, why = '', good = false) => { state.note = { code, text, why, good }; state.events.push({ type: 'note', code, text, why, good }); };
const call = (state, code, text, more) => state.events.push({ type: 'call', code, text, ...more }); // the referee's words
function enter(state, phase) { state.phase = phase; state.clock = 0; }
function read(state, input) {
  Object.assign(state, dials(state, input));
  if (state.inHand && Array.isArray(input.place) && Number.isFinite(input.place[0]) && Number.isFinite(input.place[1])) { const c = state.balls[0], at = placeInD(state.balls, input.place[0], input.place[1]); if (at) [c.x, c.y] = at; }
}
const lastBall = (state, balls = state.balls) => (state.on === BLACK ? balls.find((b) => b.id === BLACK) : null); // the ball whose fall ends the frame
export function step(state, input) {
  const ask = input && typeof input === 'object' ? input : {}; state.events = []; state.time += STEP; if (ask.skip && state.turn === 1 && !state.over) state.skip = true; // (his visit is skipped: everything up to where he has to think again happens in this one step)
  const { shot } = state; for (let k = 0; k < 4000; k++) { once(state, ask); if (!state.skip || state.over || (state.phase === 'aim' && (state.shot !== shot || !(ask.shoot || state.waiting)))) break; } if (state.skip && state.shot !== shot) state.pressed = false; // (the next press is a new one)
}
function once(state, ask) {
  state.clock += STEP; if (state.over) { state.since += STEP; if (state.balls.some(moving)) advance(state.balls, STEP, state.events); away(state); mechanism(state, R); return; }
  const press = !!ask.shoot && !state.pressed, l = state.launcher; state.pressed = !!ask.shoot;
  if (state.phase === 'set' || state.phase === 'aim') {
    if (state.offer && (ask.again || (ask.back && state.offer.back)) && !state.waiting) { playAgain(state, !!ask.back && state.offer.back); mechanism(state, R); return; }
    if (ask.concede && state.turn === 0 && short(gameOf(state), state.balls, 0) > 0) { end(state, 1, 'conceded'); return; } // only once one lacks more than is left on the table [4.2]
    read(state, ask); if (Number.isFinite(ask.name)) state.ask = false; if (press) state.waiting = true;
    if (state.phase === 'set') {
      if (state.spun) { advance(state.balls, STEP); let any = false; for (const b of state.balls) if (b.mode === SPIN) { b.wz *= 0.94; any = true; } state.spun = any; }
      if (state.clock >= TIMES.set) { for (const b of state.balls) if (b.mode === SPIN) { b.wz = 0; b.mode = REST; } state.spun = false; enter(state, 'aim'); }
    } else {
      const want = pullOf(state.power), go = TIMES.pull * STEP; l.pull = Math.abs(want - l.pull) <= go ? want : l.pull + Math.sign(want - l.pull) * go;
      if (state.waiting) { state.waiting = false; const named = meant(state, ask); if (named === undefined) { state.ask = true; state.events.push({ type: 'ask' }); } else { state.named = named; state.ask = false; state.note = null; state.offer = null; enter(state, 'pull'); if (state.on === 'colour') call(state, 'named', nameOf(named), { ball: named }); } }
    }
  } else if (state.phase === 'pull') {
    const want = pullOf(state.power), go = TIMES.pull * STEP; if (Math.abs(want - l.pull) <= go) { l.pull = want; enter(state, 'stroke'); state.events.push({ type: 'release' }); } else l.pull += Math.sign(want - l.pull) * go;
  } else if (state.phase === 'stroke') { if (state.clock >= TIMES.lift + TIMES.fly - 1e-9) letGo(state); } else if (state.phase === 'roll') {
    const before = state.since, from = state.events.length; state.since += STEP; if (state.skip) toRest(state, advance); else { advance(state.balls, STEP, state.events); gather(state.facts, state.events, from); away(state); if (ask.skip && slow(state)) toRest(state, advance); }
    if (before < TIMES.wait && state.since >= TIMES.wait) state.events.push({ type: 'motor' }); if (before < TIMES.hook && state.since >= TIMES.hook) state.events.push({ type: 'hook' });
    soon(state); if (!state.over && !(state.sunk >= 0 && state.sunk < TIMES.hold && !state.skip) && !state.balls.some(moving) && state.since >= TIMES.ready) settle(state);
  } else if (state.phase === 'next') {
    state.since += STEP; if (state.balls.some(moving)) advance(state.balls, STEP, state.events); away(state); if (state.clock >= state.next.wait && state.launcher.off >= 1) nextTurn(state);
  }
  mechanism(state, R);
}
function letGo(state) {
  state.undo = { balls: copy(state.balls).map((b) => ball(b.id, b.x, b.y)).map((b, i) => Object.assign(b, { mode: inPlay(state.balls[i]) ? REST : state.balls[i].mode, pocket: state.balls[i].pocket })), on: state.on, free: state.free, inHand: state.inHand, last: state.last };
  const cue = state.balls[0], t = state.touching === null ? null : state.balls.find((b) => b.id === state.touching);
  if (t) { const far = Math.hypot(t.x - cue.x, t.y - cue.y) || 1, into = ((t.x - cue.x) * Math.cos(state.aim) + (t.y - cue.y) * Math.sin(state.aim)) / far; if (into > 0.02) state.facts.push = t.id; else if (t.id === state.named || t.id === state.on || (state.on === 'red' && isRed(t.id))) state.facts.hit = t.id; } // away from a ball that lies against it: that one counts as hit [3.8]
  const hit = strike(cue, state.aim, state.tip[0], state.tip[1], state.power); state.facts.slipped = hit.slipped; state.events.push({ type: 'strike', power: state.power, slipped: hit.slipped }); state.inHand = false; state.breaking = false; state.since = 0; enter(state, 'roll');
}

// ---- what came of it ----
const raise = (state) => { const best = state.high[0]; if (best > state.score) { state.events.push({ type: 'score', add: best - state.score, total: best }); state.score = best; } };
function settle(state, balls = state.balls) {
  const f = state.facts, me = state.turn, other = 1 - me, g = { ...gameOf(state), points: state.points.slice() }, v = referee(g, balls, f, state.named); let { foul } = v;
  if (balls === state.balls && !v.over) for (const [id, at] of Object.entries(spotting(balls, v.spot))) { Object.assign(balls.find((b) => b.id === +id), ball(+id, at[0], at[1])); state.events.push({ type: 'spot', ball: +id }); }
  if (!foul && !v.over && !v.again) foul = hidden(g, balls, v, state.named, { ...g, turn: other, on: v.on, free: false }, state.length === 'six');
  if (foul) { state.points[other] += foul.points; state.fouls[me]++; } else if (v.made) {
    const was = state.break; state.points[me] += v.made; state.break += v.made; state.pots += v.pots; state.high[me] = Math.max(state.high[me], state.break); state.events.push({ type: 'break', who: me, total: state.break, add: v.made, pots: state.pots }); if (me === 0) raise(state);
    if (was < 100 && state.break >= 100) call(state, 'century', 'Century', { who: me }); if (state.break === FULL[state.length]) call(state, 'maximum', 'Maximum break', { who: me });
  }
  if (f.slipped) state.events.push({ type: 'slipped' }); if (v.over) { end(state, v.over.winner, v.over.why); return; }
  const now = { ...g, points: state.points, on: v.on, free: false }, back = !!foul && !v.again && state.undo && missed(g, state.undo.balls, foul, { game: now, balls }) && state.back < RULES.again && !(me === 0 && state.level === 'exhibition');
  if (foul) { say(state, 'foul', `Foul${back ? ' and a miss' : ''}, ${foul.points}`, whyOf(foul)); call(state, back ? 'miss' : 'foul', state.note.text, { points: foul.points, why: state.note.why, who: me }); }
  else if (v.pots) { say(state, 'break', String(state.break), '', true); call(state, 'break', String(state.break), { who: me }); } else say(state, 'missed', '');
  state.next = { keep: v.keep && !foul, hand: f.scratch, foul: !!foul && !v.again, back, on: v.on, again: v.again, wait: foul ? RULES.foul : v.again ? 1 : v.pots ? 0.3 : 0.25 }; enter(state, 'next');
}
function nextTurn(state) {
  const n = state.next, cue = state.balls[0]; state.next = null; state.note = null; state.on = n.on; state.named = null; state.ask = false; state.offer = null; state.free = false;
  if (n.again) { // the black alone at equal scores: spotted once more, lots for who plays it, the cue ball in hand [3.4 b]
    state.last = true; state.turn = random(state) < 0.5 ? 0 : 1; state.turns[state.turn]++; state.break = state.pots = 0; n.hand = true; Object.assign(state.balls.find((b) => b.id === BLACK), ball(BLACK, ...SPOTS[BLACK])); call(state, 'black', 'Black again');
  } else if (!n.keep) { state.break = state.pots = 0; state.turn = 1 - state.turn; state.turns[state.turn]++; state.skip = false; }
  if (!n.foul) state.back = 0;
  if (n.hand) cue.mode = OFF; state.may = targets(gameOf(state), state.balls);
  if (n.foul && snookered(state.balls, onBalls(gameOf(state), state.balls), !!n.hand)) { state.free = true; state.may = targets(gameOf(state), state.balls); call(state, 'free', 'Free ball'); } // [3.12]
  if (n.foul) state.offer = { back: n.back };
  if (state.turn === 1 && givesUp(state)) { end(state, 0, 'conceded'); return; }
  ready(state, !!n.hand); state.events.push({ type: 'turn', turn: state.turn, keep: n.keep, hand: !!n.hand, on: state.on, free: state.free, offer: state.offer });
}
function ready(state, hand) { // the launcher goes to the cue ball
  state.inHand = hand; if (hand && !inPlay(state.balls[0])) handAt(state); state.touching = hand ? null : touching(state.balls); const aim = towards(state); if (aim !== null) dial(state, aim, [0, 0], 0.45); toNextShot(state); state.facts.push = null;
}
const givesUp = (state) => { const lacks = short(gameOf(state), state.balls, 1); return lacks > RULES.gives || (lacks > 0 && state.on !== 'red' && state.on !== 'colour' && state.on >= PINK); };
// After a foul the other one may have to play again from where the balls lie [3.13], or after a miss from where they lay [3.14].
function playAgain(state, back) {
  state.turns[state.turn]--; state.turn = 1 - state.turn; state.turns[state.turn]++; state.offer = null; state.free = false; let hand = state.inHand;
  if (back) { const u = state.undo; state.back++; state.balls = u.balls.map((b) => ({ ...ball(b.id, b.x, b.y), z: b.mode < 5 ? BALL.radius : -TABLE.depth, mode: b.mode, pocket: b.pocket })); state.on = u.on; state.free = u.free; hand = u.inHand; }
  state.may = targets(gameOf(state), state.balls); call(state, back ? 'back' : 'again', back ? 'Balls replaced' : 'Play again', { who: state.turn }); ready(state, hand);
  state.events.push({ type: 'turn', turn: state.turn, keep: false, hand, on: state.on, free: state.free, offer: null });
}

// ---- the end ----
export const WHY = Object.freeze({ black: 'The black is down.', foul: 'A foul on the black.', conceded: 'Conceded.' });
function end(state, winner, why) {
  const high = state.high[0]; state.shot++; state.skip = false; state.phase = 'over'; state.offer = null; state.note = null;
  state.over = { ok: winner === 0, finished: true, mode: 'snooker', length: state.length, level: state.level, winner, why, line: WHY[why], points: state.points.slice(), score: high, high: state.high.slice(), century: high >= 100, maximum: high === FULL[state.length], fouls: state.fouls.slice(), shots: state.shot, seconds: state.time };
  state.events.push({ type: 'over', winner, why });
}
// The last black is down: what the others still do is known, so the result stands `hold` s later while they roll on.
const restOf = (state) => { const balls = copy(state.balls), f = structuredClone(state.facts); for (let t = 0; t < 30 && balls.some(moving); t += 1 / 30) { const log = []; advance(balls, 1 / 30, log, false); gather(f, log); } return [balls, f]; };
function soon(state) {
  if (lastBall(state)?.mode !== DOWN) return; if (state.sunk < 0) state.sunk = 0; const before = state.sunk; state.sunk += STEP; if (before >= TIMES.hold || state.sunk < TIMES.hold) return;
  const [balls, f] = restOf(state); if (referee(gameOf(state), balls, f, state.named).over) { state.facts = f; settle(state, balls); }
}
// What the shot that has just been let go will do, for the camera: null, or the black that ends the frame, in which pocket, when it begins to fall and is down, and its way there [[s, x, y] ...]
export function ahead(state) {
  if (state.over || state.on !== BLACK) return null; const s = structuredClone(state), way = []; let drop = 0, down = 0, t = 0;
  while (t < 30 && !s.over && s.phase !== 'next') { step(s, {}); t += STEP; const b = lastBall(s); if (!b || b.mode === OFF) return null; if (b.mode < DROP) way.push([t, b.x, b.y]); else if (!drop) drop = t; if (b.mode === DOWN && !down) down = t; }
  const b = lastBall(s); return s.over && down ? { ball: b.id, pocket: b.pocket, drop, down, way, winner: s.over.winner } : null;
}
export const result = (state) => state.over;
// The state in which the next shot is played (or the frame is over), once the balls have come to rest as in `balls` with the facts `f` of the shot; the state itself is left as it is.
export function foresee(state, balls = state.balls, f = state.facts) { const s = structuredClone({ ...state, events: [] }); s.balls = balls.map((b) => ({ ...b })); s.facts = structuredClone(f); settle(s); if (!s.over) nextTurn(s); return s; }
// Who plays the launcher: `rival` the one across the table, `bot` the visitor's side at a skill from 0 to 1 (and the rival's side as the rival does); both are functions from the state to the input of a step.
export const rival = (options) => mind.rival({ foresee, ...options });
export const bot = (skill = 1, options) => mind.bot(skill, { foresee, ...options });

// ---- for the scene; none of these changes the state ----
// The one line shown while aiming, for the launcher as it is set (or as `input` would set it): see sight in pool-shots.js. The same in both levels.
export const sight = (state, input = {}) => line(state.balls, dials(state, input || {}));
// How far one pixel of a thumb's drag should turn the launcher (radians), so that the shot nearest to the present aim is about 24 pixels wide; no finer than 0.00006, a quarter of a millimetre at the far end of the table.
export function aimGain(state) {
  let best = null, off = Infinity; for (const c of chances(state.balls, state.may)) { const d = Math.abs(turnTo(c.aim - state.aim)); if (d < off) { off = d; best = c; } }
  return best ? Math.min(0.0025, Math.max(0.00006, 2 * best.window / 24)) : 0.001;
}
export const openShots = (state) => chances(state.balls, state.may);
export const left = (state) => remaining(gameOf(state), state.balls); // the points still on the table
