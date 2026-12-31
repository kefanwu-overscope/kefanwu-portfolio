// Pool Sniper: the course of the play, without a picture. No THREE, no DOM, no clock, no Math.random: `create` makes a plain state, `step` takes it one STEP on.
// The balls are in pool-physics.js, the set shots and the aiming lines in pool-shots.js, the rules of 8-Ball and 9-Ball in pool-rules.js, the autopilot (which is
// also the computer one plays against) in pool-bot.js; what the scene needs is listed in tools/studio-play-20270119/pool.md. Three ways to play: 'eight', 'nine'
// (against the computer, or two players on one screen) and 'practice' (a first shot, then five that teach stop, follow, draw and side).
import { advance, ball, BALL, copy, CUE, DOWN, DROP, inPlay, moving, OFF, pullOf, REST, SPIN, strike, TABLE } from './pool-physics.js';
import { AIMS, chances, clash, facts, gather, judge, lay, LESSONS, place, sight as line, turnTo, within } from './pool-shots.js';
import { kind, left, referee, targets } from './pool-rules.js';
export { bot, rival } from './pool-bot.js';
export { BALL, CLOTH, CUE, CUSHION, CUSHIONS, POCKETS, TABLE, TIPS } from './pool-physics.js';
export { LESSONS } from './pool-shots.js';
export { kind, left } from './pool-rules.js';

export const STEP = 1 / 120; // seconds. The physics is exact between events, so this only sets how often the picture can change.

// ---- times, all chosen for play ----
export const TIMES = Object.freeze({
  set: 0.7, // s; the launcher goes to the cue ball's new place
  pull: 2.2, // full pulls a second while the power is being set, a brisk motor
  lift: 0.1, // s; the trigger lifts the hooks (the tour takes 0.1 too)
  fly: 0.05, // s; and the cue is at the ball
  away: 0.32, // s; how long it takes to lift the launcher off the table: when it is ready again, or before that if a ball comes back at it
  wait: 0.5, // s after the hit; the rack stays behind
  forward: 1.2, // s; the motor has driven it all the way forward
  hook: 1.4, // s; it has hooked the cue again
  ready: 1.65, // s; and stands ready
  hold: 0.55, // s; how long after the ball that ends a rack is down the result comes; the others may roll on
  read: 1.1, // s; how long a set shot's outcome stands before the next is laid out
});
// ---- how far the mechanism goes, in its own millimetres: copied from pool-frame-20261229.js (REST, FULL, HOOK, FRONT), which the published tour draws with ----
export const RIG = Object.freeze({ rest: -47.1, full: 19.5, hook: 4.6, front: -43.4, low: -49.3, axis: 0.0211 }); // rack latched and forward; rack fully back; the cue stands this much behind the rack's figure; cue at the ball; the rack's forward end; the cue's height over the cloth in metres

// ---- the rules, chosen for play (those of 8-Ball and 9-Ball are the book's: pool-rules.js) ----
export const RULES = Object.freeze({
  tries: 3, // at each set shot, then it goes on
  pass: 4, // this many of the six make a good round
  score: Object.freeze({ tries: Object.freeze([100, 60, 30]), ball: 100, row: 20, most: 100, win: 500, quick: 50, turns: 10 }), // points: a set shot at the first, second, third try; a ball of one's own, 20 more for each shot before it in the same turn (100 at most); a rack won, and 50 for each turn fewer than ten. A rack lost has no points at all
  rack: 0.0001, // m; the usual gap between racked balls; how it is spread is the seed's, so that no two breaks are alike
});
// Time is true: a second of the game is a second, from the stroke until the last ball lies still, whoever plays. Only whoever asks for it (Skip) goes on at once:
// that is offered `after` s after the hit, once nothing goes faster than `below` m/s; what still rolls is then played out in the same step, and the balls lie where they would have come to rest.
export const SKIP = Object.freeze({ after: 2.5, below: 0.9, slice: 1 / 30 });
const R = BALL.radius, HX = TABLE.halfLength;

// ---- small tools ----
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, u) => a + (b - a) * u, ease = (u) => { const t = clamp(u, 0, 1); return t * t * (3 - 2 * t); }, part = (t, a, b) => ease((t - a) / (b - a));
const number = (v, fallback) => (Number.isFinite(v) ? v : fallback);
export function random(state) { state.rng = (state.rng + 0x6D2B79F5) | 0; let t = state.rng; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; } // mulberry32, its memory in the state

// ---- laying out ----
const BREAK = Object.freeze([TABLE.headString - 0.005, 0.45]); // the cue ball for the break: near the side cushion, as many players do. Left as it is, it sinks a ball about every other time (tried over 60 racks)
function rackNine(state) { // a diamond, the 1 in front and the 9 in the middle, on the foot spot as the book has it, the rest as the seed has it
  const rest = [2, 3, 4, 5, 6, 7, 8]; for (let i = rest.length - 1; i > 0; i--) { const k = Math.floor(random(state) * (i + 1)); [rest[i], rest[k]] = [rest[k], rest[i]]; }
  const order = [1, rest[0], rest[1], rest[2], 9, rest[3], rest[4], rest[5], rest[6]], balls = [ball(0, ...BREAK)], loose = () => (random(state) - 0.5) * RULES.rack / 2, far = 2 * R + RULES.rack; let k = 0;
  for (const [row, count] of [1, 2, 3, 2, 1].entries()) for (let i = 0; i < count; i++) balls.push(ball(order[k++], TABLE.footSpot + (row - 2) * far * Math.sqrt(3) / 2 + loose(), (i - (count - 1) / 2) * far + loose()));
  return balls.sort((a, b) => a.id - b.id);
}
function rack(state) { // the 8 in the middle, a plain and a striped ball at the back corners, the rest as the seed has it
  const order = Array.from({ length: 15 }, (unused, i) => i + 1).filter((n) => n !== 8); for (let i = order.length - 1; i > 0; i--) { const k = Math.floor(random(state) * (i + 1)); [order[i], order[k]] = [order[k], order[i]]; }
  order.splice(4, 0, 8); if ((order[10] < 8) === (order[14] < 8)) { const want = order[10] < 8, k = order.findIndex((n, i) => i !== 4 && i !== 10 && i !== 14 && (n < 8) !== want); [order[14], order[k]] = [order[k], order[14]]; }
  const balls = [ball(0, ...BREAK)], loose = () => (random(state) - 0.5) * RULES.rack / 2, far = 2 * R + RULES.rack; let k = 0;
  for (let row = 0; row < 5; row++) for (let i = 0; i <= row; i++) balls.push(ball(order[k++], TABLE.footSpot + row * far * Math.sqrt(3) / 2 + loose(), (i - row / 2) * far + loose()));
  return balls;
}
function dial(state, aim, tip, power) { state.aim = turnTo(aim); state.tip = [tip[0], tip[1]]; state.power = power; }
function layLesson(state) { const l = LESSONS[state.lesson]; state.balls = lay(state.lesson); dial(state, l.aim, l.tip, l.power); state.line = l.line; }
function layRack(state) {
  state.balls = state.mode === 'nine' ? rackNine(state) : rack(state); state.breaking = state.inHand = state.kitchen = true; const one = state.balls.filter((b) => b.id).sort((a, b) => a.x - b.x)[0];
  dial(state, Math.atan2(one.y + 0.008 - BREAK[1], one.x - BREAK[0]), [0, 0], 1); state.may = targets(state, state.balls); state.line = 'Break.';
}
// The launcher is turned to the middle of the ball that is easiest to pot, of those that may be hit; the visitor does the rest.
export function towards(state) {
  const cue = state.balls[0], ok = (id) => state.may.includes(id), far = (x) => Math.hypot(x.x - cue.x, x.y - cue.y), best = chances(state.balls).find((c) => ok(c.ball)); let b = best && state.balls.find((x) => x.id === best.ball);
  if (!b) for (const x of state.balls) if (x.id && inPlay(x) && ok(x.id) && (!b || far(x) < far(b))) b = x;
  return b ? Math.atan2(b.y - cue.y, b.x - cue.x) : null;
}
function pointAtBest(state) { const aim = towards(state); if (aim !== null) dial(state, aim, [0, 0], 0.45); }

export function create({ seed = 1, options = {} } = {}) {
  const o = options || {}, state = {
    seed: seed >>> 0, rng: seed | 0, mode: ['eight', 'nine'].includes(o.mode) ? o.mode : 'practice', time: 0, phase: 'set', clock: 0, shot: 0,
    balls: [], aim: 0, tip: [0, 0], power: 0.45, inHand: false, breaking: false, pressed: false, waiting: false, spun: true,
    line: '', note: null, events: [], facts: facts(), told: false, since: 0,
    lesson: clamp(Math.floor(number(o.lesson, 0)), 0, LESSONS.length - 1), tries: 0, made: [], score: 0, run: 0,
    rival: o.rival === 'two' ? 'two' : 'computer', turn: 0, groups: [null, null], fouls: [0, 0], turns: [1, 0], kitchen: false, may: [], // the two at the table: 0 the visitor, 1 the computer or the second player
    sunk: -1, launcher: null, over: null,
  };
  state.first = state.lesson; if (state.mode === 'practice') layLesson(state); else layRack(state); if (state.mode !== 'practice' && state.rival === 'two') state.score = null; // (two players have no best score to beat)
  const c = state.balls[0]; state.launcher = { x: c.x, y: c.y, angle: state.aim, side: 0, up: 0, pull: 0, rack: RIG.rest, cue: RIG.rest + RIG.hook, lift: 0, held: 1, clear: 0, off: 0, going: false, from: [c.x, c.y, state.aim] };
  mechanism(state); return state;
}

// ---- the launcher: where it stands and what its parts do, for the picture; nothing here moves a ball ----
const rackAt = (pull) => mix(RIG.rest, RIG.full, pull);
export function mechanism(state, R = BALL.radius) { // (R: the snooker balls are smaller)
  const l = state.launcher, c = state.balls[0], t = state.clock, T = TIMES;
  if (state.phase === 'set' || state.phase === 'aim' || state.phase === 'pull') {
    const u = state.phase === 'set' ? ease(t / T.set) : 1; l.x = mix(l.from[0], c.x, u); l.y = mix(l.from[1], c.y, u); l.angle = turnTo(l.from[2] + turnTo(state.aim - l.from[2]) * u);
    l.clear = state.shot ? 1 - part(state.phase === 'set' ? t : T.set, T.set * 0.45, T.set) : 0; /* (before the first shot it stands there already) */ l.side = state.tip[0] * R * u; l.up = state.tip[1] * R * u; l.lift = 0; l.held = 1; l.rack = rackAt(l.pull); l.cue = l.rack + RIG.hook;
  } else if (state.phase === 'stroke') {
    l.lift = clamp(t / T.lift, 0, 1); l.rack = rackAt(l.pull); const u = clamp((t - T.lift) / T.fly, 0, 1), back = l.rack + RIG.hook; l.held = u > 0 ? 0 : 1; l.cue = mix(back, RIG.front, 1 - Math.cos(u * Math.PI / 2)); // the tubes' quarter swing
  } else if (state.phase === 'roll' || state.phase === 'next' || state.phase === 'over') {
    const s = state.since, back = rackAt(l.pull); l.lift = 1 - part(s, 0.25, T.wait); l.clear = ease(l.off);
    l.held = s >= T.hook ? 1 : 0; l.rack = s < T.wait ? back : s < T.forward ? mix(back, RIG.low, part(s, T.wait, T.forward)) : s < T.hook ? mix(RIG.low, RIG.front - RIG.hook, part(s, T.forward, T.hook)) : mix(RIG.front - RIG.hook, RIG.rest, part(s, T.hook, T.ready));
    l.cue = l.held ? l.rack + RIG.hook : RIG.front;
  }
}

// ---- one step ----
export function dials(state, input) { // what the visitor has set; anything that is no number is left as it was
  const fixed = state.mode === 'practice' && LESSONS[state.lesson].fixed, tip = Array.isArray(input.tip) ? input.tip : state.tip, x = number(tip[0], state.tip[0]), y = number(tip[1], state.tip[1]), k = Math.min(1, CUE.widest / (Math.hypot(x, y) || 1)); // the dot goes a little past the miscue ring and no further
  return { aim: fixed ? state.aim : turnTo(number(input.aim, state.aim)), tip: [x * k, y * k], power: clamp(number(input.power, state.power), 0, 1) };
}
function read(state, input) {
  Object.assign(state, dials(state, input));
  if (state.inHand && Array.isArray(input.place) && Number.isFinite(input.place[0]) && Number.isFinite(input.place[1])) {
    const c = state.balls[0], most = state.kitchen ? TABLE.headString - 1e-6 : undefined, [x, y] = within(input.place[0], input.place[1], most), spot = clash(state.balls, x, y, 0) ? place(state.balls, 0, x, y, most) : [x, y]; if (spot) [c.x, c.y] = spot;
  }
}
const add = (state, points) => { if (!points) return; state.score += points; state.events.push({ type: 'score', add: points, total: state.score }); };
const say = (state, code, text, good = false) => { state.note = { code, text, good }; state.events.push({ type: 'note', code, good }); };
function enter(state, phase) { state.phase = phase; state.clock = 0; }
// May what still rolls be skipped?
export const slow = (state) => state.phase === 'roll' && state.since >= SKIP.after && state.balls.some(moving) && !state.balls.some((b) => b.mode === DROP || (b.mode > SPIN && b.mode < DOWN && Math.hypot(b.vx, b.vy) > SKIP.below));
// The rest of a shot at once, by the same physics; what happens in it counts and is not heard. (advance: the table's own)
export function toRest(state, advance) { for (let t = 0; t < 60 && state.balls.some(moving); t += SKIP.slice) { const log = []; advance(state.balls, SKIP.slice, log); gather(state.facts, log); } state.since = Math.max(state.since, TIMES.ready); state.launcher.going = true; state.launcher.off = 1; }
// Does a ball come back to where the launcher lies (a strip behind the cue ball's old place)? Then it is taken away before that.
const LAUNCHER = Object.freeze({ from: 0.03, to: 0.5, wide: 0.08 });
function comesBack(state) {
  const l = state.launcher, c = Math.cos(l.angle), s = Math.sin(l.angle), far = (x, y) => { const u = -((x - l.x) * c + (y - l.y) * s), v = (x - l.x) * s - (y - l.y) * c; return Math.hypot(u - clamp(u, LAUNCHER.from, LAUNCHER.to), v); };
  return state.balls.some((b) => b.mode > SPIN && b.mode < DROP && [0.12, 0.24, 0.36, 0.5].some((t) => { const d = far(b.x + b.vx * t, b.y + b.vy * t); return d < LAUNCHER.wide && d < far(b.x, b.y) - 1e-4; }));
}
export function toNextShot(state) { const l = state.launcher; l.from = [l.x, l.y, l.angle]; l.pull = 0; l.off = 0; l.going = false; state.shot++; state.facts = facts(); state.told = false; state.since = 0; state.spun = true; state.sunk = -1; enter(state, 'set'); }

export function step(state, input) {
  state.events = []; state.time += STEP; state.clock += STEP; if (state.over) { goOn(state); return; }
  const ask = input && typeof input === 'object' ? input : {}, press = !!ask.shoot && !state.pressed; state.pressed = !!ask.shoot; const l = state.launcher;
  if (state.phase === 'set' || state.phase === 'aim') {
    read(state, ask); if (press) state.waiting = true; // (a press that comes while the launcher is on its way counts as soon as it stands)
    if (state.phase === 'set') {
      if (state.spun) { advance(state.balls, STEP); let any = false; for (const b of state.balls) if (b.mode === SPIN) { b.wz *= 0.94; any = true; } state.spun = any; } // balls turning on their spot come to rest
      if (state.clock >= TIMES.set) { for (const b of state.balls) if (b.mode === SPIN) { b.wz = 0; b.mode = REST; } state.spun = false; enter(state, 'aim'); }
    } else {
      const want = pullOf(state.power), go = TIMES.pull * STEP; l.pull = Math.abs(want - l.pull) <= go ? want : l.pull + Math.sign(want - l.pull) * go;
      if (state.waiting) { state.waiting = false; state.note = null; enter(state, 'pull'); }
    }
  } else if (state.phase === 'pull') { // the cue is still on its way back to where the power wants it
    const want = pullOf(state.power), go = TIMES.pull * STEP; if (Math.abs(want - l.pull) <= go) { l.pull = want; enter(state, 'stroke'); state.events.push({ type: 'release' }); } else l.pull += Math.sign(want - l.pull) * go;
  } else if (state.phase === 'stroke') {
    if (state.clock >= TIMES.lift + TIMES.fly - 1e-9) {
      const hit = strike(state.balls[0], state.aim, state.tip[0], state.tip[1], state.power); state.facts.slipped = hit.slipped; state.events.push({ type: 'strike', power: state.power, slipped: hit.slipped }); state.inHand = false; state.since = 0; enter(state, 'roll');
    }
  } else if (state.phase === 'roll') {
    const before = state.since; state.since += STEP; if (state.facts.hit < 0 && state.balls[0].x > TABLE.headString) state.facts.crossed = true; advance(state.balls, STEP, state.events); gather(state.facts, state.events); away(state); if (ask.skip && slow(state)) toRest(state, advance);
    if (before < TIMES.wait && state.since >= TIMES.wait) state.events.push({ type: 'motor' }); if (before < TIMES.hook && state.since >= TIMES.hook) state.events.push({ type: 'hook' });
    if (state.mode === 'practice') rollLesson(state); else { soon(state); if (!state.over && !(state.sunk >= 0 && state.sunk < TIMES.hold)) rollGame(state); }
  } else if (state.phase === 'next') {
    state.since += STEP; if (state.balls.some(moving)) advance(state.balls, STEP, state.events); away(state);
    if (state.clock >= TIMES.read && state.launcher.off >= 1) { if (state.mode === 'practice') nextLesson(state); else nextTurn(state); }
  }
  mechanism(state);
}

export function away(state) { const l = state.launcher; if (!l.going && (state.since >= TIMES.ready || comesBack(state))) l.going = true; if (l.going) l.off = Math.min(1, l.off + STEP / TIMES.away); }
function rollLesson(state) {
  const l = LESSONS[state.lesson], quiet = !state.balls.some(moving);
  if (!state.told && !quiet && !l.ring && (l.easy || l.touch)) { const j = judge(state.lesson, state.balls, state.facts); if (j.made) { state.told = true; say(state, j.code, j.text, true); } } // what cannot be undone is said at once
  if (!(state.told || quiet) || state.since < TIMES.ready) return;
  const j = judge(state.lesson, state.balls, state.facts); if (!state.told) say(state, j.code, j.text, j.made); state.told = true; state.tries++; if (j.made) add(state, RULES.score.tries[state.tries - 1]);
  if (j.made || state.tries >= RULES.tries) state.made.push(j.made ? state.tries : 0); enter(state, 'next');
}
function nextLesson(state) {
  const done = state.made.length > state.lesson - state.first; // (this shot is settled: made, or tried often enough)
  if (done) {
    if (state.lesson + 1 >= LESSONS.length) { const made = state.made.filter((n) => n > 0).length, of = state.made.length; state.shot++; state.over = { ok: made >= Math.min(RULES.pass, of), finished: true, mode: 'practice', made, of, score: state.score, tries: state.made.slice(), shots: state.shot, seconds: state.time, line: `${made} of ${of} shots made.` }; state.phase = 'over'; return; }
    state.lesson++; state.tries = 0; layLesson(state); state.note = null;
  } else { const { aim, tip, power } = state; layLesson(state); dial(state, LESSONS[state.lesson].fixed ? LESSONS[state.lesson].aim : aim, tip, power); } // again, with the launcher as the visitor left it
  toNextShot(state); state.events.push({ type: 'lay', lesson: state.lesson });
}

// ---- 8-Ball and 9-Ball ----
// What a finished shot says, in as few words as can stand over the picture. The scene names the player.
export const WORDS = Object.freeze({ scratch: 'Scratch', none: 'It hit no ball', wrong: 'Wrong ball first', line: 'Play over the line', off: 'Ball off the table', soft: 'Break too soft', rail: 'No cushion hit' });
export const WHY = Object.freeze({ eight: 'The 8 is down.', nine: 'The 9 is down.', early: 'The 8 went in too early.', foul: 'The 8 went in on a foul.', off: 'The 8 left the table.', fouls: 'Three fouls in a row.' });
// The ball that ends a rack is down. What the others still do is known: they are played out ahead, and if that ends the rack the result stands `hold` s after the fall while they roll on (they decide nothing any more).
const endOf = (state) => state.balls.find((b) => b.id === (state.mode === 'nine' ? 9 : 8)), restOf = (state) => { const balls = copy(state.balls), f = structuredClone(state.facts); for (let t = 0; t < 30 && balls.some(moving); t += 1 / 30) { const log = []; advance(balls, 1 / 30, log, false); gather(f, log); } return [balls, f]; };
function soon(state) {
  if (endOf(state)?.mode !== DOWN) return; if (state.sunk < 0) state.sunk = 0; const before = state.sunk; state.sunk += STEP; if (before >= TIMES.hold || state.sunk < TIMES.hold) return;
  const [balls, f] = restOf(state); if (referee(state, balls, f, state.may).over) { state.facts = f; rollGame(state, balls); }
}
// after the result: the balls that still roll come to rest, the launcher is made ready and lifted off
function goOn(state) { if (state.mode === 'practice') return; state.since += STEP; if (state.balls.some(moving)) advance(state.balls, STEP, state.events); away(state); mechanism(state); }
// What the shot that has just been let go will do to the rack, for the camera: null, or which ball ends it, in which pocket, in how many seconds it begins to fall and is down, and its way there [[s, x, y] ...]
export function ahead(state) {
  if (state.mode === 'practice' || state.over) return null; const s = structuredClone(state), way = []; let drop = 0, down = 0, t = 0;
  while (t < 30 && !s.over && s.phase !== 'next') { step(s, {}); t += STEP; const b = endOf(s); if (!b || b.mode === OFF) return null; if (b.mode < DROP) way.push([t, b.x, b.y]); else if (!drop) drop = t; if (b.mode === DOWN && !down) down = t; }
  const b = endOf(s); return s.over && down ? { ball: b.id, pocket: b.pocket, drop, down, way, winner: s.over.winner } : null;
}
function rollGame(state, balls = state.balls) {
  if (balls.some(moving) || (balls === state.balls && state.since < TIMES.ready)) return;
  const f = state.facts, me = state.turn, v = referee(state, balls, f, state.may), mine = f.potted.filter((id) => (state.mode === 'nine' || !(v.groups || state.groups)[me] ? id !== 8 || state.mode === 'nine' : kind(id) === (v.groups || state.groups)[me] || (id === 8 && v.over?.winner === me)));
  for (const id of v.spot) respot(state, state.balls.find((b) => b.id === id)); if (v.groups) { state.groups = v.groups; state.events.push({ type: 'groups', own: v.groups[me] }); }
  state.fouls[me] = v.foul ? state.fouls[me] + 1 : 0; if (f.slipped) state.events.push({ type: 'slipped' });
  if (state.score !== null) { if (me === 0 && !v.foul) add(state, mine.length * (RULES.score.ball + Math.min(RULES.score.most, RULES.score.row * state.run))); if (v.over?.winner === 0) add(state, RULES.score.win + RULES.score.quick * Math.max(0, RULES.score.turns - state.turns[0])); }
  if (v.over) { state.shot++; if (state.rival !== 'two' && v.over.winner !== 0) state.score = null; /* (points are for a rack won: nobody's best is a loss) */ state.over = { ok: state.rival === 'two' || v.over.winner === 0, mode: state.mode, winner: v.over.winner, why: v.over.why, line: WHY[v.over.why], ...(state.score === null ? null : { score: state.score }), turns: state.turns.slice(), shots: state.shot, seconds: state.time }; state.phase = 'over'; state.events.push({ type: 'over', winner: v.over.winner, why: v.over.why }); return; }
  if (v.foul) say(state, v.foul, WORDS[v.foul]); else if (v.keep) say(state, v.spot.length ? 'spotted' : 'made', v.spot.length ? 'The 8 comes back' : mine.length > 1 ? `${mine.length} at once` : 'In', true); else if (state.breaking) say(state, 'broke', ''); else say(state, f.potted.length ? 'theirs' : 'missed', '');
  state.next = { keep: v.keep, hand: v.hand }; enter(state, 'next'); state.clock = TIMES.read - (v.foul ? 0.6 : 0.25);
}
function nextTurn(state) {
  const { keep, hand } = state.next, f = state.facts, cue = state.balls[0]; state.next = null; state.breaking = false; state.note = null;
  if (keep) state.run++; else { state.run = 0; state.turn = 1 - state.turn; state.turns[state.turn]++; }
  state.inHand = !!hand; state.kitchen = hand === 'line';
  if (f.scratch || state.kitchen) { cue.mode = OFF; const at = place(state.balls, 0, TABLE.headSpot, 0, state.kitchen ? TABLE.headString - 1e-6 : undefined); state.balls[0] = ball(0, ...(at || [TABLE.headSpot, 0])); }
  state.may = targets(state, state.balls); pointAtBest(state); toNextShot(state); state.events.push({ type: 'turn', turn: state.turn, keep, hand, fouls: state.fouls[state.turn] });
}
function respot(state, b) { const at = place(state.balls, b.id, TABLE.footSpot, 0) || [TABLE.footSpot, 0]; Object.assign(b, ball(b.id, at[0], at[1])); state.events.push({ type: 'spot', ball: b.id }); }

export const result = (state) => state.over;

// ---- for the scene; none of these changes the state ----
// The one line shown while aiming, for the launcher as it is set (or as `input` would set it): see sight in pool-shots.js.
export const sight = (state, input = {}) => line(state.balls, dials(state, input || {}));
// How far one pixel of a thumb's drag should turn the launcher (radians), so that the shot nearest to the present aim is about 24 pixels wide.
export function aimGain(state) {
  let best = null, off = Infinity; for (const c of chances(state.balls)) { const d = Math.abs(turnTo(c.aim - state.aim)); if (d < off) { off = d; best = c; } }
  return best ? clamp(2 * best.window / 24, 0.0002, 0.0025) : 0.0015;
}
// The pocket the ball would go for, and which balls can be potted from here (the bot and a hint can use it).
export const openShots = (state) => chances(state.balls);
export { pullOf as pullAt }; // the share of the full pull for a power
export { AIMS, HX as HALF_LENGTH };
