// Who drives a robot that nobody drives: the four programs of the first 30 seconds, the ally, the two rivals, and the visitor's stand-in for a demonstration. Each asks the rules only for what a driver could do: a way, and the button.
import * as core from './ftc-core.js';
import { LINES_OF, POLES, SOURCES, corners, lengthOf, standsFor, wayTo } from './ftc-field.js';

const hyp = Math.hypot, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
// The programs one starts with. A step is { do: 'place', pole }, { do: 'take', i } (a source) or { do: 'park', x } (which corner, -1 or 1).
const PROGRAMS = [
  [['place', 5], ['take', 0], ['place', 4], ['take', 0], ['place', 8], ['park', -1]],
  [['place', 2], ['take', 4], ['place', 7], ['take', 4], ['place', 3], ['take', 4], ['park', 1]],
  [['place', 10], ['take', 1], ['place', 11], ['take', 1], ['park', 1]], [['place', 13], ['take', 5], ['place', 12], ['take', 5], ['park', -1]],
];
const BETTER = { 0: [['place', 5], ['take', 0], ['place', 4], ['take', 0], ['place', 8], ['take', 0], ['place', 0], ['take', 2], ['place', 1], ['take', 2], ['park', -1]], 2: [['place', 10], ['take', 1], ['place', 11], ['take', 1], ['place', 15], ['take', 3], ['park', 1]], 3: [['place', 13], ['take', 5], ['place', 9], ['take', 5], ['place', 12], ['take', 5], ['park', -1]] };
export const steps = (list) => list.map(([what, n]) => (what === 'place' ? { do: what, pole: n } : what === 'take' ? { do: what, i: n } : { do: what, x: n }));
export const defaultProgram = (k, level = 0) => steps(level && BETTER[k] ? BETTER[k] : PROGRAMS[k]);

export function newMind(state, k, skill, program) { return { k, skill, program: program.map((one) => ({ ...one })), at: 0, plan: null, way: null, wait: 0, look: 0, stuck: 0, dodge: 0, side: 1, slip: 0, age: 0, shove: 0, yield: 0, not: {} }; }

// seconds a robot needs from here to there and for the work itself
const seconds = (from, way, pace) => lengthOf(from, way) / (1.15 * pace) + 0.35;
function worth(state, r, i, mind) { // what a cone on this pole would change, in points
  const p = POLES[i], have = state.poles[i], us = r.side, white = r.cone?.white; if (have.locked || have.owner === us && !white) return -1; let sum = (have.owner === us ? 0 : p.points * core.double(state)) + (white ? core.LOCK : 0); if (have.owner !== us) sum += core.POLE; if (have.owner === 1 - us) sum += core.POLE;
  const eyes = mix(0.25, 1, mind.skill); if (have.owner !== us) for (const l of LINES_OF[i]) { const line = core.LINES[l], ours = line.filter((q) => state.poles[q].owner === us).length, theirs = line.filter((q) => state.poles[q].owner === 1 - us).length; if (ours === 2) sum += core.LINE * eyes; else if (ours === 1 && !theirs) sum += 2.5 * eyes; if (theirs === 3) sum += core.LINE * eyes; else if (theirs === 2 && have.owner < 0) sum += 5 * eyes; } return sum;
}
const homes = (pole, lift) => [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([x, y]) => { const p = POLES[pole], d = hyp(core.behind(lift), core.BOT.side) * Math.SQRT1_2; return { x: p.x + x * d, y: p.y + y * d }; });
function best(list, from, blocked) { let one = null, least = Infinity, way = null; for (const spot of list) { const w = wayTo(from, spot, blocked), l = lengthOf(from, w); if (l < least) { least = l; one = spot; way = w; } } return one && { spot: one, way, long: least }; }
function sourceSpots(s) { return s.kind === 'loose' ? standsFor(s, core.BOT.reach) : [{ x: s.x - 0.80 * SOURCES[s.i].out[0], y: s.y - 0.80 * SOURCES[s.i].out[1] }]; }

function decide(state, r, mind, blocked) {
  const pace = mix(0.55, 1, mind.skill), mate = state.robots[r.k ^ 1], { side } = r;
  if (state.phase === 'own') { const next = mind.program[mind.at]; if (!next) return { do: 'rest' }; return { ...next }; }
  const home = best(corners(side), r, blocked), back = seconds(r, home.way, pace) + 0.9; if (state.left < back + (r.cone ? 0 : 1.6) && state.left < 9) return { do: 'park', x: Math.sign(home.spot.x) };
  if (r.cone) {
    let plan = null, most = -Infinity; const taken = mate.pole; // (two of a side do not go to the same pole)
    POLES.forEach((p, i) => { const value = worth(state, r, i, mind); if (value < 0 || i === taken && mate.cone && !mate.out || mind.not[`p${i}`] > state.time) return; const go = best(homes(i, core.LIFT[p.size]), r, blocked), time = seconds(r, go.way, pace) + 1.5; if (time > state.left) return; const rate = value / (time + 1.0) * (1 + (core.random(state) - 0.5) * mix(0.9, 0.12, mind.skill)); if (rate > most) { most = rate; plan = { do: 'place', pole: i }; } });
    return plan ?? { do: 'park', x: Math.sign(home.spot.x) };
  }
  let plan = null, least = Infinity; const list = core.takes(state, side); SOURCES.forEach((s, i) => { if (s.side === side && s.kind === 'chute' && !state.sources[i].count) list.push({ kind: 'chute', i, x: s.x, y: s.y, wait: state.sources[i].wait }); });
  for (const s of list) { const spots = sourceSpots(s); if (!spots.length || mind.not[`s${s.i ?? s.id}`] > state.time) continue; const go = best(spots, r, blocked), busy = !mate.cone && !mate.out && mate.source && mate.source.i === s.i && mate.source.id === s.id && s.i !== undefined && state.sources[s.i].count < 2 ? 1.6 : 0, cost = Math.max(seconds(r, go.way, pace), s.wait ?? 0) + busy + (s.kind === 'last' ? -1.5 * mind.skill - 0.3 : 0) + core.random(state) * mix(0.8, 0.1, mind.skill); if (cost < least) { least = cost; plan = { do: 'take', i: s.i, id: s.id, kind: s.kind }; } }
  return plan ?? { do: 'rest' };
}

export function think(state, k, mind, dt) {
  const r = state.robots[k], { skill } = mind, own = state.phase === 'own', pace = own ? 0.52 : mix(0.55, 1, skill), blocked = state.robots.filter((o) => o !== r && !o.out).map((o) => ({ x: o.x, y: o.y })); mind.wait -= dt; mind.look -= dt; let plan = mind.plan;
  // ---- done, or no longer possible: the next thing, after a moment's thought ----
  const over = !plan || plan.do === 'place' && !r.cone || plan.do === 'take' && r.cone && r.arm !== 'bring' || plan.do === 'place' && r.arm !== 'turn' && (state.poles[plan.pole].locked || state.poles[plan.pole].owner === r.side && !r.cone.white) || plan.do === 'rest' && mind.look <= 0;
  if (over) { if (plan && state.phase === 'own' && plan.do !== 'rest' && (plan.do !== 'take' || r.cone)) mind.at++; mind.plan = plan = decide(state, r, mind, blocked); mind.way = null; if (plan.do === 'rest') mind.look = 0.4; else mind.wait = own ? 0.4 : mix(1.5, 0.04, skill) * (0.5 + core.random(state)); }
  else if (state.phase === 'hand' && mind.look <= 0 && ['empty', 'lower', 'loaded'].includes(r.arm)) { mind.look = mix(1.6, 0.5, skill); const other = decide(state, r, mind, blocked); if (other.do !== plan.do || other.do === 'park') { mind.plan = plan = other; mind.way = null; } else if (skill > 0.5 && !mind.calm && other.do === 'place' && other.pole !== plan.pole && worth(state, r, other.pole, mind) > 1.4 * worth(state, r, plan.pole, mind)) { mind.plan = plan = other; mind.way = null; } }
  if (plan.do === 'rest') return {};
  // (somebody stands in the way for good: something else then)
  if (over) mind.age = 0; else if ((mind.age += dt) > (own ? 9 : 3.2 + (mind.long ?? 2) / (0.75 * pace)) && ['empty', 'loaded'].includes(r.arm)) { mind.not[plan.do === 'place' ? `p${plan.pole}` : `s${plan.i ?? plan.id}`] = state.time + 7; mind.plan = null; if (own) mind.at++; return {}; }
  // Pushing against the visitor's robot leads nowhere: after a second the ally and the rivals let go, back off and look for something else. (The visitor may push as long as he likes.)
  if (k && state.phase === 'hand') { const you = state.robots[0], ox = r.x - you.x, oy = r.y - you.y, far = hyp(ox, oy) || 1; mind.shove = far < 0.64 && hyp(r.vx, r.vy) < 0.45 && ['empty', 'loaded', 'lower'].includes(r.arm) ? mind.shove + dt : Math.max(0, mind.shove - 2 * dt); if (mind.shove > 1) { mind.shove = 0; mind.yield = 0.7; mind.not[plan.do === 'place' ? `p${plan.pole}` : `s${plan.i ?? plan.id}`] = state.time + 4; mind.plan = null; mind.way = null; } if (mind.yield > 0) { mind.yield -= dt; mind.plan = null; return { x: ox / far, y: oy / far }; } }
  // ---- where to stand for it ----
  let spot = null, source = null;
  if (plan.do === 'place') { const go = mind.way ? null : best(homes(plan.pole, core.LIFT[POLES[plan.pole].size]), r, blocked); if (go) { mind.spot = go.spot; mind.way = go.way; mind.again = 0.5; mind.long = go.long; } spot = mind.spot; }
  else if (plan.do === 'take') { const list = core.takes(state, r.side); source = list.find((s) => (plan.id !== undefined ? s.id === plan.id : s.i === plan.i)); if (!source && !r.cone) { const s = SOURCES[plan.i]; if (plan.id !== undefined || s?.kind !== 'chute') { mind.plan = null; if (state.phase === 'own') mind.at++; return {}; } source = { kind: 'chute', i: plan.i, x: s.x, y: s.y }; } if (!mind.way && source) { const go = best(sourceSpots(source), r, blocked); if (!go) { mind.plan = null; return {}; } mind.spot = go.spot; mind.way = go.way; mind.again = 0.5; } spot = mind.spot; }
  else if (plan.do === 'park') { spot = corners(r.side).find((c) => c.x * plan.x > 0); if (!mind.way) { mind.way = wayTo(r, spot, blocked); mind.again = 0.5; } }
  const here = hyp(spot.x - r.x, spot.y - r.y); if ((mind.again -= dt) <= 0) { mind.way = here < 0.45 ? [spot] : wayTo(r, spot, blocked); mind.again = 0.5; }
  mind.way ??= [spot]; while (mind.way.length > 1 && hyp(mind.way[0].x - r.x, mind.way[0].y - r.y) < 0.20) mind.way.shift();
  const next = mind.way[0], dx = next.x - r.x, dy = next.y - r.y, d = hyp(dx, dy), left = lengthOf(r, mind.way);
  let much = Math.min(pace, Math.sqrt(2 * 3.2 * Math.max(0, left)) / core.DRIVE.top + 0.02); if (mind.wait > 0) much *= 0.25; let x = dx / (d || 1) * much, y = dy / (d || 1) * much;
  // ---- another robot in the way ----
  for (const o of blocked) { const ox = o.x - r.x, oy = o.y - r.y, far = hyp(ox, oy); if (far < 0.85 && far < left + 0.3) { const ahead = (ox * dx + oy * dy) / (far * (d || 1)); if (ahead > 0.3) { const aside = Math.sign(ox * dy - oy * dx) || 1, push = (0.85 - far) * 1.5 * ahead; x += aside * -dy / (d || 1) * -push; y += aside * dx / (d || 1) * -push; } } }
  if (k === 1 && state.phase === 'hand' && ['empty', 'loaded', 'lower'].includes(r.arm)) { const you = state.robots[0], ox = r.x - you.x, oy = r.y - you.y, far = hyp(ox, oy) || 1; if (far < 0.95) { const push = (0.95 - far) * 3.2; x = x * 0.4 + ox / far * push; y = y * 0.4 + oy / far * push; } } // (the ally makes room for the visitor)
  if (mind.dodge > 0) { mind.dodge -= dt; [x, y] = [-dy / (d || 1) * mind.side * 0.8, dx / (d || 1) * mind.side * 0.8]; } else if (much > 0.3 && hyp(r.vx, r.vy) < 0.12) { if ((mind.stuck += dt) > 0.45) { mind.stuck = 0; mind.dodge = 0.35; mind.side = core.random(state) < 0.5 ? -1 : 1; mind.way = null; } } else mind.stuck = 0;
  // ---- the button ----
  let act = false; const input = { x, y };
  if (plan.do === 'place') {
    input.pole = plan.pole; const { arm } = r;
    if (arm === 'loaded') act = left < (own ? 0.12 : mix(0.15, 0.75, skill)) && !r.pushed; // (the good ones raise the lift on the way)
    else if (arm === 'up') { if (here < 0.30) { input.x = input.y = 0; } const miss = core.off(state, r), still = hyp(r.vx, r.vy); if (mind.slip === 0) mind.slip = mix(0.050, 0.024, skill) * (0.5 + 0.8 * core.random(state)) + (core.random(state) < mix(0.12, 0.015, skill) && state.phase !== 'own' ? 0.022 : 0); if (own) mind.slip = 0.014; if (miss < mind.slip && still < (own ? 0.05 : mix(0.08, 0.35, skill)) && !r.pushed) { act = true; mind.slip = 0; } }
    else if (arm === 'turn' || arm === 'raise' && here < 0.30) input.x = input.y = 0; 
  } else if (plan.do === 'take') { input.source = source; if (here < 0.12 || r.arm === 'reach') { input.x = input.y = 0; act = r.arm === 'empty' && !r.pushed; } if (r.arm === 'bring' && r.cone) { input.x = input.y = 0; } if (r.arm === 'bring' && r.t > 0.12) mind.plan = null, state.phase === 'own' && mind.at++; }
  input.act = act; return input;
}
// What a program does, tried on an empty field: its steps with their times, and the way it takes. (0 to 30 s; what comes too late is not done.)
export function tryProgram(program, { seed = 1 } = {}) {
  const state = core.create({ seed, options: { solo: true, program } }), r = state.robots[0], path = [[r.x, r.y, r.a]], marks = []; let n = 0; const start = marks.length; void start;
  while (state.phase === 'own') { core.step(state, {}); if (++n % 6 === 0) path.push([r.x, r.y, r.a, r.lift]); for (const one of state.events) if (['reach', 'take', 'lift', 'turn', 'drop', 'placed', 'park'].includes(one.type)) marks.push({ type: one.type, t: state.time, pole: one.pole, step: state.minds[0].at }); }
  for (let t = 0; t < 1.2; t += core.STEP) { core.step(state, {}); for (const one of state.events) if (one.type === 'placed') marks.push({ type: 'placed', t: core.OWN, pole: one.pole }); }
  return { path, marks, score: state.scores[0], done: state.minds[0].at, placed: state.tally.placed, parked: state.parks[0] > 0, each: 6 * core.STEP };
}
