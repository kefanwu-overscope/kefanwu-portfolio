// Pool Sniper: the autopilot. `bot(skill)` gives a player for the tests and the films: it looks for a good shot by playing candidates out on copies of the table
// (the same physics the visitor gets), then sets the launcher over about a second and shoots. skill 0 is somebody's first try, 1 plays what the search found.
// It is also the computer one plays against (`rival`), at a skill that a visitor can beat.
// The search is spread over the steps and its luck comes from the state's seed, so the same seed gives the same game. All numbers are chosen for play.
import { copy, inPlay, playOut, REST, TABLE } from './pool-physics.js';
import { AIMS, byEye, chances, facts, free, gather, judge, LESSONS, place, preview, turnTo } from './pool-shots.js';
import { referee, targets } from './pool-rules.js';

export const RIVAL = 0.5; // the computer's skill [chosen for play: see pool.md for how often it wins]

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = (u) => { const t = clamp(u, 0, 1); return t * t * (3 - 2 * t); };
const HAND = 0.9, PAUSE = 0.25; // s; how long the hand takes to set the launcher, and a person's look before letting go (the reaction time, about a quarter second)
const WORK = 2; // table play-outs in one step while it thinks (a phone has to draw meanwhile)

function dice(seed) { let a = seed | 0; const one = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; return { one, bell: () => (one() + one() + one() + one() - 2) * Math.sqrt(3) }; } // bell: spread 1 round 0
// The usual error of the aim, in radians. A person sees the hit ball's first stretch on the cloth and sets it to the pocket by eye, some degrees off; the launcher
// has to turn much less than that, the more so the further the balls are apart. Without a ball picked out (the first set shot, the break) it is a plain angle.
// A visitor (eye) sees only which way the cue ball leaves and has to find the place on the hit ball: further off, the more so the thinner the cut.
const wobble = (miss, c = null, eye = false) => Math.PI / 180 * miss ** 1.7 * (c ? Math.min(1.2, 7 * 0.05715 * Math.cos(c.cut) / c.far) * (eye ? byEye(c.cut) : 1) : 0.9);
const lying = (balls) => { const own = copy(balls); for (const b of own) if (b.mode < REST + 2) { b.mode = REST; b.wz = 0; } return own; };
const seen = (balls, shot) => { const out = playOut(balls, shot, { slice: 1 / 40 }); return { balls: out.balls, f: gather(facts(), out.log) }; };

// Turn the plain geometric aim until the hit ball really leaves for the pocket: the balls' rubbing throws it a little, side makes the cue ball squirt.
function trueAim(balls, c, tip, power) {
  const two = balls.filter((b) => b.id === 0 || b.id === c.ball), [px, py] = AIMS[c.pocket]; let aim = c.aim;
  for (let k = 0; k < 4; k++) { const p = preview(two, { aim, tip, power }, { before: 4, after: 0, object: 0 }); if (!p.object || p.cushion) return aim; aim -= turnTo(Math.atan2(py - p.object.y, px - p.object.x) - Math.atan2(p.object.dy, p.object.dx)) * 0.05715 * Math.cos(c.cut) / c.far; }
  return aim;
}

// ---- the searches: generators that stop after every play-out ----
function* forLesson(state, skill, luck) {
  const l = LESSONS[state.lesson], balls = lying(state.balls), found = [], tips = l.key === 'first' ? [[0, 0]] : l.key === 'side' || l.key === 'both' ? [[0, 0], [0.2, 0], [0.3, 0], [0.4, 0], [0.3, 0.2], [-0.3, 0]] : [[0, 0], [0, -0.1], [0, -0.2], [0, -0.3], [0, -0.4], [0, 0.2], [0, 0.3], [0, 0.4]];
  const aim = l.key === 'first' ? trueAim(balls, chances(balls)[0], [0, 0], 0.45) : l.aim;
  for (const tip of tips) { const row = []; for (let k = 8; k <= 36; k++) { const shot = { aim, tip, power: k / 40 }, s = seen(balls, shot); row.push(judge(state.lesson, s.balls, s.f).made ? 1 : 0); yield; } let from = -1; for (let i = 0; i <= row.length; i++) { if (row[i]) { if (from < 0) from = i; } else if (from >= 0) { found.push({ aim, tip, power: (8 + (from + i - 1) / 2) / 40, wide: i - from }); from = -1; } } }
  const best = found.sort((a, b) => b.wide - a.wide)[0] || { aim, tip: [0, 0], power: 0.45 }, knows = clamp(0.25 + skill * 1.5, 0, 1); // a beginner has not taken in the line on the screen
  return { ...best, tip: best.tip.map((v) => v * knows), power: best.power * knows + (0.35 + 0.35 * luck.one()) * (1 - knows) };
}
// What a shot is worth to the one who plays it, by the rules of the game that is on.
function worthOf(g, may, s, skill, c) {
  const v = referee(g, s.balls, s.f, may); if (v.over) return v.over.winner === g.turn ? 6 : -6; if (v.foul) return -1.5;
  const turn = v.keep ? g.turn : 1 - g.turn, after = { ...g, turn, breaking: false, groups: v.groups || g.groups }, open = targets(after, s.balls), next = chances(s.balls).find((x) => open.includes(x.ball)), easy = next ? Math.min(1, next.window / 0.012) : 0;
  return v.keep ? 1 + 0.1 * s.f.potted.length + (c ? Math.min(1, c.window / 0.012) * 0.5 : 0) + easy * (0.2 + 0.6 * skill) : 0.3 - easy * 0.25 * skill; // where the cue ball ends counts too: the next shot should be easy, or hard for the other
}
function* forGame(state, skill, luck, eye) {
  const balls = lying(state.balls), cue = balls[0], { may } = state, g = { mode: state.mode, turn: state.turn, groups: state.groups, fouls: state.fouls, breaking: state.breaking, kitchen: state.kitchen }; let at = null;
  if (state.breaking) return { aim: state.aim, tip: [0, 0], power: 1, place: null };
  const over = (b) => !state.kitchen || b.x > TABLE.headString, fair = () => chances(balls).filter((c) => may.includes(c.ball) && over(balls.find((b) => b.id === c.ball)));
  if (state.inHand) { // try some places and take the one with the easiest shot
    let most = -1; for (let k = 0, n = 6 + Math.round(60 * skill); k < n; k++) { const x = (luck.one() - 0.5) * 2.4, spot = place(balls, 0, state.kitchen ? TABLE.headString - Math.abs(x) / 2 : x, (luck.one() - 0.5) * 1.1, state.kitchen ? TABLE.headString - 1e-6 : undefined); if (!spot) continue; [cue.x, cue.y] = spot; const w = fair()[0]; if (w && w.window > most && w.far > 0.15) { most = w.window; at = spot; } if (k % 8 === 7) yield; }
    if (at) [cue.x, cue.y] = at; else { cue.x = state.balls[0].x; cue.y = state.balls[0].y; }
  }
  const list = fair().slice(0, 2 + Math.round(6 * skill)); let best = null;
  const take = (shot, worth, c) => { if (!best || worth > best.worth) best = { ...shot, worth, c }; };
  if (skill < 0.35 && list.length) { const c = list[0]; return { aim: trueAim(balls, c, [0, 0], 0.5), tip: [0, 0], power: 0.4 + 0.25 * luck.one(), place: at, c }; } // the easiest ball, the middle of the cue ball, any power
  const tips = skill > 0.7 ? [[0, 0], [0, 0.35], [0, -0.35], [0.3, 0], [-0.3, 0]] : [[0, 0], [0, 0.3], [0, -0.3]], powers = skill > 0.7 ? [0.35, 0.45, 0.55, 0.68] : [0.42, 0.58];
  // it knows how steady its own hand is, and leaves the shots alone that it would only make by luck
  for (const c of list) for (const tip of tips) for (const power of powers) {
    const aim = trueAim(balls, c, tip, power), hand = wobble(1 - skill, c, eye); let worth = 0;
    for (const off of skill > 0.95 ? [0] : [0, -hand, hand]) { const s = seen(balls, { aim: aim + off, tip, power }); yield; const w = worthOf(g, may, s, skill, c); if (off === 0 && w < 0.5) { worth = w; break; } worth += w / (skill > 0.95 ? 1 : 3); }
    take({ aim, tip, power }, worth, c);
  }
  if (best && best.worth > 0.35) return { ...best, place: at };
  // nothing to pot: touch a ball that may be touched, and send something to a cushion
  const direct = balls.filter((b) => may.includes(b.id) && inPlay(b) && over(b)).map((b) => ({ b, far: Math.hypot(b.x - cue.x, b.y - cue.y) })).sort((p, q) => p.far - q.far).slice(0, 4);
  for (const { b, far } of direct) for (const off of [0, -0.7, 0.7, -0.35, 0.35]) { const aim = Math.atan2(b.y - cue.y, b.x - cue.x) + off * 0.05 / far, x = b.x - Math.cos(aim) * 0.057, y = b.y - Math.sin(aim) * 0.057; if (!free(balls, cue.x, cue.y, x, y, [0, b.id])) continue; for (const power of [0.4, 0.6]) { const shot = { aim, tip: [0, 0], power }, s = seen(balls, shot); yield; take(shot, worthOf(g, may, s, skill, null)); } }
  if (best && best.worth > 0) return { ...best, place: at };
  // hidden behind other balls: over a cushion. Look round for a way that meets the right ball first, then play the best few out
  const ways = [], touch = (own, log) => log.some((e) => e.type === 'ball' && (e.a === 0 || e.b === 0)); for (let k = 0, n = 60 + Math.round(120 * skill); k < n; k++) { const shot = { aim: 2 * Math.PI * k / n - Math.PI, tip: [0, 0], power: 0.55 }, o = playOut(balls, shot, { slice: 1 / 30, watch: touch, most: 3 }), f = gather(facts(), o.log); if (k % 3 === 2) yield; if (may.includes(f.hit)) ways.push(shot); }
  for (const shot of ways.filter((unused, i) => i % Math.ceil(ways.length / 12) === 0)) { const s = seen(balls, shot); yield; take(shot, worthOf(g, may, s, skill, null)); }
  if (!best) { const b = balls.find((x) => may.includes(x.id) && inPlay(x)); best = { aim: b ? Math.atan2(b.y - cue.y, b.x - cue.x) : state.aim, tip: [0, 0], power: 0.5 }; }
  return { ...best, place: at };
}

export function player(skill, eye = true) {
  const s = clamp(Number.isFinite(skill) ? skill : 1, 0, 1), miss = 1 - s; let key = null, search = null, plan = null, from = null, start = 0;
  return (state) => {
    if (state.over || (state.phase !== 'aim' && state.phase !== 'set')) return { shoot: false };
    const now = `${state.seed}/${state.mode}/${state.shot}`;
    if (now !== key) { key = now; plan = null; const luck = dice(Math.imul(state.seed + 11, 7919) ^ Math.imul(state.shot + 1, 104729) ^ Math.round(s * 1000)); search = { luck, run: state.mode === 'practice' ? forLesson(state, s, luck) : forGame(state, s, luck, eye) }; }
    if (!plan) {
      for (let k = 0; k < WORK && !plan; k++) { const r = search.run.next(); if (r.done) plan = { ...r.value }; } if (!plan) return { shoot: false };
      const { bell } = search.luck, broke = state.breaking ? 0.4 : 1; // the hand: how far off the aim, the tip and the power end up
      plan.aim += bell() * wobble(miss, plan.c, eye) * broke; plan.tip = [plan.tip[0] + bell() * 0.16 * miss, plan.tip[1] + bell() * 0.16 * miss]; plan.power = clamp(plan.power * (1 + bell() * 0.25 * miss), 0.05, 1);
      const out = Math.hypot(...plan.tip), most = 0.46 + 0.1 * miss; if (out > most) plan.tip = plan.tip.map((v) => v * most / out);
      from = { aim: state.aim, tip: state.tip.slice(), power: state.power }; start = state.time;
    }
    const u = ease((state.time - start) / HAND), way = turnTo(plan.aim - from.aim);
    return { ...(plan.place ? { place: plan.place } : null), aim: from.aim + way * u, tip: [0, 1].map((i) => from.tip[i] + (plan.tip[i] - from.tip[i]) * u), power: from.power + (plan.power - from.power) * u, shoot: state.phase === 'aim' && state.time - start > HAND + PAUSE };
  };
}
// Who plays: `skill` for the visitor's side (and for both, with two players), the computer's own for the computer's.
export function rival() { return player(RIVAL, false); }
export function bot(skill = 1) { const own = player(skill), computer = rival(); return (state) => (state.mode !== 'practice' && state.rival === 'computer' && state.turn === 1 ? computer : own)(state); }
