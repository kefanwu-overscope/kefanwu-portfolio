// Pool Sniper, snooker: the one across the table, and the autopilot for the visitor's side. It plays shots out on copies of the table, in the game's own physics,
// with spin and pace, looks at what each leaves for the ball after next, and plays safe when nothing is worth it. The search is a generator: it is taken on a
// little at a time (never more than BUDGET ms at once) and comes to the same shot however it is cut up; its luck comes from the state's seed. Then a hand sets the
// launcher over about a second, a little off. How far off is all that sets the players apart (HANDS). All numbers are chosen for play; see pool.md, "Snooker".
import { copy, inPlay, moving, REST } from './pool-physics.js';
import { TIMES } from './pool-core.js';
import { byEye, facts, gather, turnTo } from './pool-shots.js';
import { advance, BALL, ball, chances, clash, isColour, isRed, playOut, strike, TABLE } from './snooker-table-data.js';
import { hidden, onBalls, price, referee, remaining, snookered, spotting, targets } from './snooker-rules.js';

const R = BALL.radius, D = 2 * R, RAD = Math.PI / 180;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = (u) => { const t = clamp(u, 0, 1); return t * t * (3 - 2 * t); };

// ---- hands: how far off a shot ends up, and how much its owner thinks ----
// turn: the launcher's own error (radians). sight: how far off the hit ball's way is set by eye (radians) with a straight shot; the thinner the cut the more (byEye): a person sees only which way the cue ball leaves
// and has to find the place on the hit ball.
// tip, power: errors of these dials (tip in ball radii, power as a share). mind: 0 takes the easiest ball, 1 thinks of the next one, 2 of the one after it too. safe: plays safe when nothing is on.
const hand = (o) => Object.freeze({ turn: 0.0002, sight: 0, tip: 0.02, power: 0.03, mind: 2, safe: true, ...o });
// then: the hand he has once he has potted a ball in this visit. In Exhibition he comes to the table cold and is careful; a ball down and he is in: few breaks, but long ones.
export const LEVELS = Object.freeze({ // the one across the table
  exhibition: hand({ turn: 0.008, tip: 0.04, power: 0.07, mind: 1, then: hand({ turn: 0.0009, tip: 0.025, power: 0.035, mind: 1 }) }),
  final: hand({ turn: 0.0005, tip: 0.014, power: 0.022 }),
});
export const VISITORS = Object.freeze({ // people at the launcher, for trying out how hard the game is
  newcomer: hand({ sight: 3.5 * RAD, tip: 0.06, power: 0.25, mind: 0, safe: false }),
  middling: hand({ sight: 1.7 * RAD, tip: 0.05, power: 0.15, mind: 1, safe: false }),
  good: hand({ sight: 0.8 * RAD, tip: 0.04, power: 0.09, mind: 1 }),
  best: hand({ sight: 0.45 * RAD, tip: 0.025, power: 0.05 }),
});
export const inForm = (h, state) => (h.then && state.break > 0 ? h.then : h); // the hand of the one at the table, now
export const off = (h, c) => (c ? Math.hypot(h.turn, h.sight * byEye(c.cut) * D * Math.cos(c.cut) / c.far) : Math.hypot(h.turn, h.sight * 0.05)); // the usual error of the aim for this shot
const within = (z) => { const t = 1 / (1 + 0.3275911 * z / Math.SQRT2), x = z / Math.SQRT2; return 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); }; // the share of tries that end up less than z times the usual error off
export const likely = (c, h) => within(c.window / off(h, c));

export function dice(seed) { let a = seed | 0; const one = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; return { one, bell: () => (one() + one() + one() + one() - 2) * Math.sqrt(3) }; } // bell: spread 1 round 0

// ---- what a table is worth to the one who has to play, in points ----
const GO = 0.3, SAFE = -1.5; // of the points left (up to 45) a good chance brings about this share; with nothing to pot one loses a little
export function leaf(balls, game, h) {
  const rem = remaining(game, balls), risk = GO * Math.min(45, rem); let best = SAFE;
  for (const c of chances(balls, targets(game, balls))) { const p = likely(c, h), pts = price(game, c.ball), w = p * (pts + GO * Math.min(45, rem - pts)) - (1 - p) * risk; if (w > best) best = w; }
  return best;
}
// Of two shots that leave nothing the better one leaves the cue ball far from the balls on and close to a cushion: up to a point more.
function awkward(balls, ids) { const c = balls[0]; let far = 9; for (const b of balls) if (ids.includes(b.id)) far = Math.min(far, Math.hypot(b.x - c.x, b.y - c.y)); return 0.25 * Math.min(2.8, far) + (Math.min(TABLE.halfLength - Math.abs(c.x), TABLE.halfWidth - Math.abs(c.y)) < R + 0.02 ? 0.3 : 0); }
const other = (game, on, points) => ({ turn: 1 - game.turn, points, on, free: false, last: game.last });
// A shot into fifteen reds is worked out in pieces, so that it holds nothing up.
function* cut(balls, shot) { const own = copy(balls), log = []; strike(own[0], shot.aim, shot.tip[0], shot.tip[1], shot.power); for (let t = 0; t < 30 && own.some(moving); t += t < 2.4 ? 0.06 : 0.2) { advance(own, t < 2.4 ? 0.06 : 0.2, log, false); if (t < 2.4) yield; } return { balls: own, log }; }
// What a finished stroke is worth: { value: without what comes after, next: the game if one goes on, balls } or, if the turn passes, the value after the other one's best.
function* judge(view, shot, named, them) {
  const { game } = view, out = view.balls.length > 14 ? yield* cut(view.balls, shot) : playOut(view.balls, shot, { slice: 0.2 }), f = { ...gather(facts(), out.log), push: null }; if (view.touching !== null) { const t = view.balls.find((b) => b.id === view.touching), c = view.balls[0], into = ((t.x - c.x) * Math.cos(shot.aim) + (t.y - c.y) * Math.sin(shot.aim)) / D; if (into > 0.02) f.push = t.id; else if (t.id === named || t.id === game.on || (game.on === 'red' && isRed(t.id))) f.hit = t.id; }
  const v = referee(game, out.balls, f, named); if (v.over) return { over: true, value: v.over.winner === game.turn ? 30 : -30 }; if (v.again) return { over: true, value: 0 };
  if (v.spot.length) for (const [id, at] of Object.entries(spotting(out.balls, v.spot))) { const b = out.balls.find((x) => x.id === +id); b.x = at[0]; b.y = at[1]; b.mode = REST; }
  if (v.pots) return { value: v.made, balls: out.balls, game: { ...game, on: v.on, free: false }, f };
  const next = other(game, v.on, game.points), foul = v.foul || hidden(game, out.balls, v, named, next, view.six); if (foul) return { foul: true, value: -foul.points - Math.max(3, f.scratch ? 6 : leaf(out.balls, next, them)), f };
  const ids = onBalls(next, out.balls); return { value: snookered(out.balls, ids) ? 3 : awkward(out.balls, ids) - leaf(out.balls, next, them), balls: out.balls, f };
}

// Turn the plain geometric aim until the hit ball really leaves for the pocket: the balls' rubbing throws it a little, side makes the cue ball squirt and drift.
const touched = (own, log) => log.some((e) => e.type === 'ball');
export function trueAim(balls, c, tip, power) {
  const two = [balls[0], balls.find((b) => b.id === c.ball)]; let aim = c.aim;
  for (let k = 0; k < 3; k++) { const o = playOut(two, { aim, tip, power }, { slice: 1 / 15, watch: touched, most: 6 }), b = o.balls[1], v = Math.hypot(b.vx, b.vy); if (v < 1e-6 || o.log.some((e) => e.type === 'cushion' && e.ball === 0)) return null; const miss = turnTo(c.to - Math.atan2(b.vy, b.vx)); if (Math.abs(miss) < 0.0004) break; aim -= miss * D * Math.cos(c.cut) / c.far; }
  return aim;
}

// ---- the search ----
const TIPS = Object.freeze([[[0, 0]], [[0, 0], [0, 0.35], [0, -0.35]], [[0, 0], [0, 0.35], [0, -0.2], [0, -0.4], [0.3, 0], [-0.3, 0], [0.25, 0.25], [-0.25, 0.25], [0.25, -0.3], [-0.25, -0.3]]]);
const POWERS = Object.freeze([[0.42, 0.52], [0.3, 0.4, 0.5, 0.65], [0.2, 0.27, 0.34, 0.42, 0.5, 0.6, 0.74]]);
// The shots that pot something from here, each played out once with a steady hand: { shot, c, named, p, value, out }.
function* pots(view, h, them, { most, tips, powers }) {
  const { balls, game } = view, rem = remaining(game, balls), risk = GO * Math.min(45, rem), found = [], then = h.then || h;
  const list = chances(balls, view.may).map((c) => ({ c, p: likely(c, h), pts: price(game, c.ball) })).sort((a, b) => b.p * (b.pts + 8) - a.p * (a.pts + 8)).slice(0, most);
  for (const { c, p } of list) {
    if (p < 0.12) continue; const named = isRed(c.ball) && game.on === 'red' ? null : c.ball;
    for (const tip of tips) { let aim = null; for (const power of powers) {
      aim = trueAim(balls, c, tip, power); if (aim === null) continue; const shot = { aim, tip, power }, out = yield* judge(view, shot, named, them); yield; if (out.over ? out.value < 0 : out.foul || !out.game) continue;
      found.push({ shot, c, named, p, risk, out, value: p * (out.value + (out.over ? 0 : leaf(out.balls, out.game, then))) - (1 - p) * risk });
    } }
  }
  return found.sort((a, b) => b.value - a.value);
}
const FEW = Object.freeze({ most: 3, tips: [[0, 0], [0, 0.35], [0, -0.35]], powers: [0.3, 0.42, 0.56] });
// The most promising ones again, with a look at the ball after the next, and with the hand's usual errors.
function* deeper(view, list, h, them, count) {
  const best = [], then = h.then || h; for (const one of list.slice(0, count)) {
    let after = 0, n = 0, lost = 0; const err = Math.min(off(h, one.c), one.c.window * 0.7);
    for (const k of [0, -1, 1]) { const out = k ? yield* judge(view, { ...one.shot, aim: one.shot.aim + k * err }, one.named, them) : one.out; if (k) yield; n++; if (out.over || out.foul || !out.game) { after += out.over && out.value > 0 ? out.value : -one.risk; continue; }
      let w = leaf(out.balls, out.game, then); if (!k && h.mind > 1) { const deep = yield* pots({ ...view, balls: out.balls, game: out.game, may: targets(out.game, out.balls), touching: null }, then, them, FEW); if (deep.length) w = Math.max(SAFE, (w + deep[0].value) / 2); } after += out.value + w; }
    for (const k of [-1.5, 1.5]) { const out = yield* judge(view, { ...one.shot, aim: one.shot.aim + k * one.c.window }, one.named, them); yield; lost += out.game ? out.value : Math.min(0, out.value); }
    best.push({ ...one, value: one.p * after / n + (1 - one.p) * lost / 2 });
  }
  return best.sort((a, b) => b.value - a.value);
}
// Nothing to pot: what may be hit is hit, thick or thin, soft or hard, straight or over cushions, so that the other one is left with as little as possible.
function* safeties(view, h, them, rich) {
  const { balls, game } = view, cue = balls[0], ids = view.may, found = [], seen = function* (shot, named) { const out = yield* judge(view, shot, named, them); if (!out.foul && !out.game) found.push({ shot, named, c: null, value: out.value }); else if (out.game) found.push({ shot, named, c: null, value: out.value }); else if (rich < 1) found.push({ shot, named, c: null, value: out.value }); };
  const name = (id) => (game.on === 'colour' || (view.free && !onBalls(game, balls).includes(id)) ? id : null);
  const near = balls.filter((b) => ids.includes(b.id) && inPlay(b)).map((b) => ({ b, far: Math.hypot(b.x - cue.x, b.y - cue.y) })).sort((p, q) => p.far - q.far).slice(0, rich > 1 ? 7 : 4);
  const sides = rich > 1 ? [0, -0.35, 0.35, -0.65, 0.65, -0.88, 0.88, -0.96, 0.96] : [0, -0.5, 0.5, -0.85, 0.85], powers = rich > 1 ? [0.14, 0.2, 0.28, 0.36, 0.46, 0.58, 0.72] : [0.25, 0.4, 0.58];
  for (const { b, far } of near) for (const side of sides) { if (far <= D * 1.001) continue; const aim = Math.atan2(b.y - cue.y, b.x - cue.x) + Math.asin(side * D / far); let open = null; for (const power of powers) { if (open === false) break; for (const tip of rich > 1 && Math.abs(side) > 0.5 && power > 0.4 ? [[0, 0], [0.3, 0], [-0.3, 0]] : [[0, 0]]) { const shot = { aim, tip, power }; if (open === null) { const o = playOut(balls, { aim, tip: [0, 0], power: 0.6 }, { slice: 1 / 15, watch: touched, most: 6 }), e = o.log.find((x) => x.type === 'ball'); open = !!e && ids.includes(e.a === 0 ? e.b : e.a); if (!open) break; } yield* seen(shot, name(b.id)); yield; } } }
  if (!found.some((s) => s.value > -2)) { // hidden, or nothing good straight: round the cushions
    const n = rich > 1 ? 240 : 120, ways = []; for (const power of rich > 1 ? [0.36, 0.56] : [0.5]) for (let k = 0; k < n; k++) { const shot = { aim: 2 * Math.PI * k / n - Math.PI, tip: [0, 0], power }, o = playOut(balls, shot, { slice: 1 / 12, watch: touched, most: 9 }), e = o.log.find((x) => x.type === 'ball'); yield; if (!e) continue; const hit = e.a === 0 ? e.b : e.a; if (ids.includes(hit)) ways.push({ shot, hit }); }
    // the ones in the middle of a run of neighbours are the safest to hit
    const good = ways.map((w, i) => ({ ...w, room: [1, 2, 3].reduce((s, d) => s + [ways[i - d], ways[i + d]].filter((x) => x && x.hit === w.hit && Math.abs(turnTo(x.shot.aim - w.shot.aim)) < 0.09).length, 0) })).sort((a, b) => b.room - a.room).slice(0, rich > 1 ? 36 : 10);
    for (const w of good) { yield* seen(w.shot, name(w.hit)); yield; }
  }
  found.sort((a, b) => b.value - a.value); const best = []; for (const one of found.slice(0, rich > 1 ? 8 : 3)) { let sum = one.value, n = 1; for (const [k, q] of rich > 1 ? [[-1, 0], [1, 0], [0, 0.06], [0, -0.06]] : [[-1, 0], [1, 0]]) { const o = yield* judge(view, { ...one.shot, aim: one.shot.aim + k * Math.max(0.001, off(h, null)), power: one.shot.power * (1 + q) }, one.named, them); yield; sum += o.value; n++; } best.push({ ...one, value: sum / n }); }
  return best.sort((a, b) => b.value - a.value);
}

const PLACES = [-0.26, -0.17, -0.08, 0, 0.08, 0.17, 0.26];
// The view of one who has to play. state: a state of snooker-core.js.
export function viewOf(state) { return { balls: state.balls.map((b) => ({ ...ball(b.id, b.x, b.y), mode: b.mode < 5 ? REST : b.mode })), game: { turn: state.turn, points: state.points.slice(), on: state.on, free: state.free, last: state.last }, may: state.may.slice(), free: state.free, touching: state.touching, inHand: state.inHand, six: state.length === 'six' }; }
// The whole thought: returns { aim, tip, power, place, name, c, value, kind }.
export function* think(state, h, them = VISITORS.good, luck = dice(1)) {
  const view = viewOf(state), cue = view.balls[0]; let list = [], place = null; const m = h.mind, plain = m < 1;
  if (state.breaking) return { aim: state.aim, tip: state.tip.slice(), power: state.power, place: null, c: null, kind: 'break', value: 0 };
  const from = [view]; if (state.inHand) { // a few places in the D: the two with the best shots
    const all = []; for (const y of PLACES) { const x = TABLE.baulk - 0.005 - Math.max(0, 0.02 * (Math.abs(y) > 0.2)); if (clash(view.balls, x, y, 0)) continue; const balls = view.balls.map((b) => (b.id ? b : { ...b, x, y, mode: REST })); all.push({ ...view, balls, place: [x, y], w: leaf(balls, view.game, h) }); yield; } if (all.length) from.splice(0, 1, ...all.sort((a, b) => b.w - a.w).slice(0, m > 1 ? 2 : 1)); }
  if (plain) { // the easiest ball, the middle of the cue ball, any power
    const v = from[0], c = chances(v.balls, v.may).sort((a, b) => likely(b, h) - likely(a, h))[0], power = 0.36 + 0.24 * luck.one(); if (c) return { aim: trueAim(v.balls, c, [0, 0], power) ?? c.aim, tip: [0, 0], power, place: v.place ?? null, c, kind: 'pot', value: 0, name: isRed(c.ball) ? null : c.ball };
    const s = (yield* safeties(v, h, them, 0))[0]; if (s) return { ...s.shot, place: v.place ?? null, c: null, kind: 'touch', value: s.value, name: s.named };
  }
  for (const v of from) { const some = yield* pots(v, h, them, { most: m > 1 ? (from.length > 1 ? 4 : 7) : 4, tips: TIPS[m > 1 ? 2 : 1], powers: POWERS[m > 1 ? 2 : 1] }); for (const s of some.slice(0, 12)) list.push({ ...s, view: v }); }
  list.sort((a, b) => b.value - a.value); const kinds = new Set(), few = list.filter((s) => { const key = `${s.c.ball}/${s.c.pocket}/${s.shot.tip}`; if (kinds.has(key)) return false; kinds.add(key); return true; }); let best = null; // (not eight times the same shot)
  const checked = []; for (const v of from) checked.push(...(yield* deeper(v, few.filter((s) => s.view === v), h, them, m > 1 ? 7 : 3))); checked.sort((a, b) => b.value - a.value); best = checked[0] ?? null;
  if (!best || best.value < (h.safe ? 1.5 : -8)) { const v = from[0], s = (yield* safeties(v, h, them, m > 1 ? 2 : 1))[0]; if (s && (!best || s.value > best.value)) best = { ...s, view: v }; }
  if (!best) { const v = from[0], b = v.balls.filter((x) => v.may.includes(x.id) && inPlay(x)).sort((p, q) => Math.hypot(p.x - v.balls[0].x, p.y - v.balls[0].y) - Math.hypot(q.x - v.balls[0].x, q.y - v.balls[0].y))[0]; return { aim: b ? Math.atan2(b.y - v.balls[0].y, b.x - v.balls[0].x) : state.aim, tip: [0, 0], power: 0.4, place: v.place ?? null, c: null, kind: 'hope', value: -5, name: b && isColour(b.id) ? b.id : null }; }
  place = best.view.place ?? null; return { ...best.shot, place, c: best.c, kind: best.c ? 'pot' : 'safe', value: best.value, name: best.named };
}
// After the other's foul: play on, or have him play again, or have the balls put back after a miss? null, 'again' or 'back'. own: what one's own best shot is worth.
export function* answer(state, h, them, own) {
  if (!state.offer || state.free) return null; const view = viewOf(state), theirs = { ...view.game, turn: 1 - state.turn }; const again = state.inHand ? -9 : -leaf(view.balls, theirs, them); yield;
  let back = -99; if (state.offer.back && state.undo) { const u = state.undo; back = 2 - leaf(u.balls, { ...theirs, on: u.on, free: u.free }, them); }
  const best = Math.max(again, back); return best > own + 1.5 ? (back >= again ? 'back' : 'again') : null;
}

// ---- the hand that sets the launcher ----
export const HAND = 0.9, PAUSE = 0.3, LOOK = 2.6; // s; to set the dials, to let go, and the least time one has to see where the balls lie
export const EVERY = 6, IN = 0.8; // s; the one across the table never hits sooner than this after his last hit; in a break it is that share of it, he goes round the table quickly then
export const BUDGET = 2.5; // ms of thinking in one step at most
// What the hand makes of it. The aim is set last, by the lines one sees, so an odd tip or pace does not spoil a pot, it only sends the cue ball elsewhere.
export function shake(plan, h, luck, balls) {
  const { bell } = luck, raw = [plan.tip[0] + bell() * h.tip, plan.tip[1] + bell() * h.tip], out = Math.hypot(...raw), tip = out > 0.47 ? raw.map((v) => v * 0.47 / out) : raw, power = clamp(plan.power * (1 + bell() * h.power), 0.02, 1);
  if (plan.c && plan.place) balls = balls.map((b) => (b.id ? b : ball(0, ...plan.place))); const aim = (plan.c && trueAim(balls, plan.c, tip, power)) ?? plan.aim;
  return { ...plan, aim: aim + bell() * (plan.kind === 'break' ? 0.0008 : off(h, plan.c)), tip, power };
}
const clock = typeof performance === 'object' && performance.now ? () => performance.now() : null;
// side: 0 or 1, whose shots it plays; hand: one of the above, or a function from the state to one; foresee: of snooker-core.js; budget: ms in one step.
export function player(side, hand, { foresee = null, them = VISITORS.good, budget = BUDGET, every = 0 } = {}) {
  let key = null, run = null, plan = null, from = null, start = 0, early = null, hit = null, hurry = false; const handOf = (state) => inForm(typeof hand === 'function' ? hand(state) : hand, state);
  const same = (a, b) => a.length === b.length && a.every((p, i) => (p.mode >= 5 ? b[i].mode >= 5 : b[i].mode < 5 && Math.hypot(p.x - b[i].x, p.y - b[i].y) < 2e-6));
  function* whole(state) { const h = handOf(state), luck = dice(Math.imul(state.seed + 11, 7919) ^ Math.imul(state.shot + 1, 104729) ^ side), best = yield* think(state, h, them, luck), ask = yield* answer(state, h, them, best.value); return { ...shake(best, h, luck, state.balls), ask }; }
  function work(gen) { const t = clock ? clock() : 0; for (let n = 0; ; n++) { const r = gen.next(); if (r.done) return r.value; if (clock ? clock() - t > (hurry ? 1e9 : budget) : !hurry && n >= 12) return null; } }
  // while the balls still roll: play them out, see who is at the table then, and begin to think
  function* before(state) {
    const balls = state.balls.map((b) => ({ ...b, q: b.q.slice() })), f = structuredClone(state.facts), kept = { ...state, points: state.points.slice(), high: state.high.slice(), fouls: state.fouls.slice(), turns: state.turns.slice(), launcher: { ...state.launcher }, balls: [], facts: null, events: [] };
    for (let t = 0; t < 40 && balls.some(moving); t += 0.1) { const log = []; advance(balls, 0.1, log, false); gather(f, log); yield; }
    const next = foresee(kept, balls, f); yield; return next.over || next.turn !== side ? { next, plan: null } : { next, plan: yield* whole(next) };
  }
  return (state) => {
    hurry = !!state.skip; if (state.phase === 'stroke' && state.turn === side) hit = state.time; if (hit !== null && hit > state.time) hit = null; // (a new frame)
    if (state.over) return { shoot: false }; const now = `${state.seed}/${state.shot}`;
    if (state.phase === 'roll' || state.phase === 'next') { if (foresee && state.phase === 'roll' && early?.key !== now) early = { key: now, gen: before(state), done: null }; if (early?.key === now && !early.done) early.done = work(early.gen); return { shoot: false }; }
    if (state.turn !== side || (state.phase !== 'aim' && state.phase !== 'set')) return { shoot: false };
    if (now !== key) { key = now; from = null; start = state.time; plan = null; run = null; const e = early; early = null; if (e?.done?.plan && e.done.next.shot === state.shot && same(e.done.next.balls, state.balls)) plan = e.done.plan; else run = whole(state); }
    if (!plan) { plan = work(run); if (!plan) return { shoot: false }; }
    if (plan.ask) return { shoot: false, [plan.ask]: true };
    const name = Number.isFinite(plan.name) ? { name: plan.name } : null, place = plan.place ? { place: plan.place } : null; if (state.skip) return { ...place, ...name, aim: plan.aim, tip: plan.tip, power: plan.power, shoot: state.phase === 'aim' };
    if (!from) from = { aim: state.aim, tip: state.tip.slice(), power: state.power, t: state.time }; const u = ease((state.time - from.t) / HAND), way = turnTo(plan.aim - from.aim);
    return { ...place, ...name, aim: from.aim + way * u, tip: [0, 1].map((i) => from.tip[i] + (plan.tip[i] - from.tip[i]) * u), power: from.power + (plan.power - from.power) * u, shoot: state.phase === 'aim' && state.time - from.t > HAND + PAUSE && state.time - start > LOOK && (hit === null || state.time - hit > every * (state.break ? IN : 1) - TIMES.lift - TIMES.fly) };
  };
}
export const rival = (options) => player(1, (state) => LEVELS[state.level], { every: EVERY, ...options }); // the one across the table
// The autopilot for the tests and the films: the visitor's side at a skill from 0 (somebody's first try) to 1, the other side as the rival plays it.
export function bot(skill = 1, options) {
  const s = clamp(Number.isFinite(skill) ? skill : 1, 0, 1), miss = (1 - s) ** 1.5, own = player(0, hand({ sight: 3.5 * RAD * miss, tip: 0.05 * miss, power: 0.2 * miss, mind: s < 0.35 ? 0 : s < 0.8 ? 1 : 2, safe: s >= 0.6 }), options), computer = rival(options);
  return (state) => { const a = own(state), b = computer(state); return state.turn === 1 ? b : a; };
}
