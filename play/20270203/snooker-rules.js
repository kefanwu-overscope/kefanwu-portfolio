// Pool Sniper: the rules of snooker. No THREE, no DOM, no clock, no Math.random; nothing here moves a ball.
// The book: WPBSA, Official Rules of the Games of Snooker and English Billiards, 2024-25 with the changes of August 2024; section and rule in brackets.
// What is left out or decided for play is listed in tools/studio-play-20270119/pool.md, "Snooker".
//
// A game, as these functions see it: { turn, points: [a, b], on, free, last }.
//   on    what the one at the table has to play at: 'red', 'colour' (any one, after a red) or a colour's own number (in order, when no red is left)
//   free  a free ball was given: any other ball may be named and then counts as the ball on [3.12]
//   last  the black was spotted again at equal scores: the first pot or foul ends the frame [3.4 b]
import { inPlay } from './pool-physics.js';
import { BALL, BLACK, clash, COLOURS, isColour, isRed, nameOf, SPOTS, TABLE, worth } from './snooker-table-data.js';

// The one across the table, in the words of the score line and of the result. Here and nowhere else.
export const RIVAL_NAME = 'R. O\'Sullivan';

const R = BALL.radius, D = 2 * R, LEAST = 4; // a foul never counts less than this [3.11]
export const reds = (balls) => balls.reduce((n, b) => n + (isRed(b.id) && inPlay(b) ? 1 : 0), 0);
const lowest = (balls) => COLOURS.find((id) => balls.some((b) => b.id === id && inPlay(b))) ?? null;

// ---- what may be played at ----
export function onBalls(game, balls) { // the balls on, without a free ball [2.11]
  const here = balls.filter((b) => b.id && inPlay(b)).map((b) => b.id);
  return game.on === 'red' ? here.filter(isRed) : game.on === 'colour' ? here.filter(isColour) : here.filter((id) => id === game.on);
}
export const targets = (game, balls) => (game.free ? balls.filter((b) => b.id && inPlay(b)).map((b) => b.id) : onBalls(game, balls)); // what may be hit first
export const price = (game, named = null) => (game.on === 'red' ? 1 : game.on === 'colour' ? worth(named) : worth(game.on)); // what the ball on is worth
export function remaining(game, balls) { // the points still on the table for the one who plays [3.1 b]
  const n = reds(balls); return (game.on === 'colour' ? 7 : 0) + 8 * n + (n || !isColour(game.on) ? 27 : COLOURS.reduce((sum, id) => sum + (id >= game.on ? worth(id) : 0), 0));
}
// How many points `who` lacks that cannot be had from the balls any more; above 0 he needs snookers.
export const short = (game, balls, who) => Math.max(0, game.points[1 - who] - game.points[who] - remaining(game, balls));

// ---- snookered [2.17] ----
// Is the way free along which the cue ball, at (x, y), would meet ball b `side` of its middle (-1 to 1: from one extreme edge to the other)? Balls in `but` do not count.
function way(balls, x, y, b, side, but) {
  const dx = b.x - x, dy = b.y - y, far = Math.hypot(dx, dy); if (far <= D + 1e-6) return true;
  const turn = Math.asin(side * 0.99999 * D / far), long = Math.sqrt(far * far - (D * side) ** 2) - D * Math.sqrt(1 - side * side), a = Math.atan2(dy, dx) + turn, ux = Math.cos(a), uy = Math.sin(a);
  for (const c of balls) { if (!c.id || c.id === b.id || !inPlay(c) || but.has(c.id)) continue; const u = Math.min(long, Math.max(0, (c.x - x) * ux + (c.y - y) * uy)); if (Math.hypot(c.x - x - u * ux, c.y - y - u * uy) < D - 1e-7) return false; }
  return true;
}
const wholly = (balls, x, y, ids, but) => ids.some((id) => { const b = balls.find((c) => c.id === id); return way(balls, x, y, b, -1, but) && way(balls, x, y, b, 1, but); });
export function inTheD(x, y) { const u = x - TABLE.baulk; return u <= 1e-9 && u * u + y * y <= TABLE.d * TABLE.d + 1e-9; }
const PLACES = (() => { const list = []; for (let i = 0; i <= 8; i++) for (let k = -8; k <= 8; k++) { const x = TABLE.baulk - i / 8 * TABLE.d, y = k / 8 * TABLE.d; if (inTheD(x, y)) list.push([x, y]); } return Object.freeze(list); })(); // the D, looked at every 36 mm
// The cue ball is snookered if no ball on can be hit at both its extreme edges. ids: the balls on; hand: it may be placed in the D.
export function snookered(balls, ids, hand = false) {
  if (!ids.length) return false; const but = new Set(ids), cue = balls[0];
  return hand ? !PLACES.some(([x, y]) => !clash(balls, x, y, 0) && wholly(balls, x, y, ids, but)) : !wholly(balls, cue.x, cue.y, ids, but);
}
// Could any part of a ball on have been hit in a straight line? [3.14 c]
export function open(balls, ids, x = balls[0].x, y = balls[0].y) { const but = new Set(ids); return ids.some((id) => { const b = balls.find((c) => c.id === id); for (let k = -8; k <= 8; k++) if (way(balls, x, y, b, k / 8, but)) return true; return false; }); }
// The object ball that the cue ball lies against, or null [3.8]. A gap nobody could see counts as touching.
export const TOUCHING = 0.00003; // m
export function touching(balls) { const cue = balls[0]; return inPlay(cue) ? balls.find((b) => b.id && inPlay(b) && Math.hypot(b.x - cue.x, b.y - cue.y) < D + TOUCHING)?.id ?? null : null; }

// ---- putting colours back [3.7] ----
// Where each colour of `ids` goes: { id: [x, y] }. Own spot; if that is taken the highest free one; if all are taken as near its own as it can lie towards the
// top cushion, or, where there is no room that way, towards the bottom one. Those whose own spot is free go first, of the others the highest.
export function spotting(balls, ids) {
  const lying = balls.filter((b) => inPlay(b) && !ids.includes(b.id)).map((b) => ({ ...b })), out = {}, room = D + 0.0005, free = (x, y) => !clash(lying, x, y, -1, room);
  const put = (id, x, y) => { out[id] = [x, y]; lying.push({ id, x, y, mode: 0 }); };
  const beside = (x, y, dir) => { for (let k = 0; k < 40; k++) { const c = clash(lying, x, y, -1, room); if (!c) return Math.abs(x) <= TABLE.halfLength - R ? x : null; x = c.x + dir * (Math.sqrt(room * room - (y - c.y) ** 2) + 1e-7); if (Math.abs(x) > TABLE.halfLength - R) return null; } return null; };
  const wait = [...ids].sort((a, b) => b - a).filter((id) => { const [x, y] = SPOTS[id]; if (!free(x, y)) return true; put(id, x, y); return false; });
  for (const id of wait) { const spot = [...COLOURS].reverse().find((k) => free(...SPOTS[k])); if (spot) { put(id, ...SPOTS[spot]); continue; } const [x, y] = SPOTS[id], to = beside(x, y, 1) ?? beside(x, y, -1) ?? x; put(id, to, y); }
  return out;
}

// ---- what a finished stroke means ----
// facts: see `facts` in pool-shots.js (hit: the ball met first; potted, off, scratch), and `push`: the ball that lay against the cue ball was moved.
// named: the ball that was named, by aiming at it or by saying so: the colour after a red, or the free ball; null: none.
// Returns { foul: null | { code, points, ball }, made, pots, keep, on, spot: [ids], over: null | { winner, why } , again: 'black' } with
//   made  the points of this stroke; pots: how many balls gave them; on: what the next one plays at; spot: the colours to be put back
//   again true: only the black is left and the scores are equal, so it is spotted once more
const WORST = (a, b) => (b.points > (a?.points ?? 0) ? b : a);
export function referee(game, balls, facts, named = null) {
  const me = game.turn, { on } = game, own = price(game, named), free = game.free && named !== null && !onBalls(game, balls).includes(named) && !(on === 'red' && isRed(named)) && named !== on ? named : null;
  const right = (id) => id === free || (on === 'red' ? isRed(id) : on === 'colour' ? id === named : id === on); // (the ball on has gone from the table if it was potted, so this asks the game and not the table)
  let foul = null; const call = (code, value, ball = null) => { foul = WORST(foul, { code, points: Math.max(LEAST, value), ball }); };
  if (facts.hit < 0) call('none', own); else if (free !== null ? facts.hit !== free : !right(facts.hit)) call('wrong', Math.max(own, worth(facts.hit)), facts.hit); // [3.11 a vi, b iv]
  if (facts.push) call('push', Math.max(own, worth(facts.push)), facts.push); // [3.11 b v]
  if (facts.scratch) call('scratch', own); // [3.11 a vii]
  for (const id of facts.potted) if (!right(id)) call('potted', Math.max(own, worth(id)), id); // [3.11 b iii]
  for (const id of facts.off) call('off', Math.max(own, worth(id)), id); // [3.11 b x]
  if (foul && on === 'colour' && named === null) foul.points = 7; // [3.11 d vi]
  const taken = !foul && facts.potted.includes(on), spot = [...facts.potted, ...facts.off].filter((id) => isColour(id) && !(taken && id === on)); // a colour potted in its order stays down [3.3 h iii]
  let made = 0, pots = 0; if (!foul) { const n = facts.potted.filter(isRed).length, one = free !== null && facts.potted.includes(free) ? 1 : 0; if (on === 'red') { made = pots = n + one; } else if (on === 'colour') { pots = facts.potted.includes(named) ? 1 : 0; made = pots * own; } else { pots = taken || one ? 1 : 0; made = pots * own; } } // [3.12 c to e]
  const after = balls.filter((b) => inPlay(b)).map((b) => b.id).concat(spot), left = after.filter(isRed).length, low = COLOURS.find((id) => after.includes(id)) ?? null;
  const out = { foul, made, pots, free, keep: pots > 0, on: pots && on === 'red' ? 'colour' : left ? 'red' : pots && !taken && on !== 'colour' ? on : low, spot, over: null, again: false };
  const points = game.points.slice(); points[me] += made; if (foul) points[1 - me] += foul.points;
  const only = on === BLACK && (foul || taken); // the black was alone: the first pot or foul ends it [3.4 a]
  if (only) { if (points[0] === points[1]) { out.again = true; out.on = BLACK; out.spot = [BLACK]; out.keep = false; } else out.over = { winner: points[0] > points[1] ? 0 : 1, why: foul ? 'foul' : 'black' }; }
  return out;
}
// Two fouls that can only be seen once the colours are back on their spots: the next one is snookered behind the free ball that was named and not potted
// [3.12 b ii], or, with six reds, behind the colour that was named after a red [3.19 d]. balls: as they lie now. next: the game as the other finds it.
export function hidden(game, balls, verdict, named, next, six = false) {
  const { free } = verdict, behind = free ?? (six && game.on === 'colour' ? named : null); if (verdict.foul || verdict.pots || behind === null || !balls.some((b) => b.id === behind && inPlay(b)) || !inPlay(balls[0])) return null;
  if (free !== null && balls.filter((b) => b.id && inPlay(b)).length <= 2) return null; // (with only two balls left it is allowed: August 2024)
  const ids = onBalls(next, balls); return !ids.includes(behind) && snookered(balls, ids) && !snookered(balls.filter((b) => b.id !== behind), ids) ? { code: 'behind', points: Math.max(LEAST, price(game, named)), ball: behind } : null;
}

// ---- a miss [3.14] ----
// before: the balls as they lay. Called only where a part of a ball on could have been hit straight and the ball met first was a wrong one or none, and nobody needs
// snookers, before or after. From behind another ball every honest try counts: no miss (decided for play).
export const missed = (game, before, foul, after) => !!foul && (foul.code === 'none' || foul.code === 'wrong') && !game.last && ![0, 1].some((k) => short(game, before, k) > 0 || short(after.game, after.balls, k) > 0) && open(before, onBalls(game, before));

// ---- the referee's words ----
const WHY = Object.freeze({ none: 'Hit nothing', push: 'Push stroke', scratch: 'Cue ball went in', behind: 'Snookered behind it' });
export const whyOf = (foul) => WHY[foul.code] || (foul.code === 'wrong' ? `Hit the ${nameOf(foul.ball).toLowerCase()} first` : foul.code === 'potted' ? `${nameOf(foul.ball)} went in` : `${nameOf(foul.ball)} off the table`);
export const onWord = (on) => (on === 'red' ? 'Red' : on === 'colour' ? 'Any colour' : nameOf(on));
