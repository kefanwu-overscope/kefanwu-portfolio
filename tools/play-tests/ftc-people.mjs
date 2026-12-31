// People made of numbers for LAST CONE STANDING: they have only four arrow keys and Space, on or off, look at what was there a moment ago, and never tap shorter than 60 ms.
//   node tools/play-tests/ftc-people.mjs [matches] [names,..] [level]      a table: who wins which match (a line each; several can run beside each other)
import * as core from '../../play/20270204/ftc-core.js';
import { defaultProgram, newMind, think } from '../../play/20270204/ftc-minds.js';

const dice = (seed) => () => { let t = (seed = (seed + 0x6d2b79f5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
// see: s behind what is there; hand: s between two changes of a key; eye: how well he chooses (0 to 1); idle: s he stands and thinks before each new thing
export const PEOPLE = {
  beginner: { see: 0.30, hand: 0.16, eye: 0.1, idle: 0.9, late: 0.30 }, average: { see: 0.22, hand: 0.11, eye: 0.45, idle: 0.35, late: 0.18 }, good: { see: 0.16, hand: 0.09, eye: 0.5, idle: 0.05, late: 0.10 },
  gripper: { see: 0.22, hand: 0.11, eye: 0.45, idle: 0.35, late: 0.18, grip: true }, // (an average one who never lets go of Space)
};
export function person({ see, hand, eye, idle, late, grip }, seed = 1) {
  const chance = dice(seed * 77 + 5), keys = { x: 0, y: 0 }, since = { x: 9, y: 9 }, past = []; let mind = null, press = 0, wait = 0, rest = 0, had = null, wants = 0;
  return (state) => {
    if (state.phase === 'plan') { mind = null; return { program: defaultProgram(0), go: true }; } if (state.phase !== 'hand') return {}; if (!mind) { mind = newMind(state, 0, eye, []); mind.calm = true; } const r = state.robots[0], dt = core.STEP; past.push([r.x, r.y]); if (past.length > see / dt) past.shift(); const want = think(state, 0, mind, dt), lag = past[0], still = (r.vx ** 2 + r.vy ** 2) ** 0.5;
    if ((r.cone === null) !== had) { had = r.cone === null; rest = idle * (0.5 + chance()); } rest -= dt;
    // the way, from what he saw: a key goes down when that way is clearly meant, and up again late
    const spot = mind.way?.[0]; let dx = 0, dy = 0; if (spot && (want.x || want.y)) { const guess = 0.6; dx = spot.x - (lag[0] + (r.x - lag[0]) * guess); dy = spot.y - (lag[1] + (r.y - lag[1]) * guess); }
    // (near enough he takes his hand off the keys: the robot finds the last bit itself)
    const goal = r.cone ? core.POLES[r.pole] : r.source, far = goal ? Math.hypot(goal.x - lag[0], goal.y - lag[1]) : 9, near = r.cone ? r.arm !== 'bring' && mind.plan?.pole === r.pole && far < 0.50 : mind.plan?.do === 'take' && (goal?.i === mind.plan.i || goal?.id === mind.plan.id) && far < 0.98 && far > 0.60 && core.POLES.every((p) => { const t = ((p.x - lag[0]) * (goal.x - lag[0]) + (p.y - lag[1]) * (goal.y - lag[1])) / far / far; return t < 0 || t > 1 || Math.hypot(p.x - lag[0] - t * (goal.x - lag[0]), p.y - lag[1] - t * (goal.y - lag[1])) > 0.09; }); if (near) dx = dy = 0;
    const d = Math.hypot(dx, dy) || 1; for (const [axis, v] of [['x', dx], ['y', dy]]) { since[axis] += dt; const next = rest > 0 || Math.abs(v) < 0.055 ? 0 : Math.abs(v) / d > 0.36 ? Math.sign(v) : 0; if (next !== keys[axis] && since[axis] > Math.max(0.06, hand * (0.7 + 0.6 * chance()))) { keys[axis] = next; since[axis] = 0; } }
    // the button: he sees that it fits, and presses so much later
    const now = r.cone ? near && (r.arm === 'loaded' || r.arm === 'up' && core.off(state, r) < 0.03) || want.act && (r.arm !== 'loaded' || far < 0.58) : near && r.arm === 'empty' && Math.abs(r.miss) < 0.12; if (now && press <= -0.1 && !wants) { wants = 1; wait = late * (0.5 + chance()); } if (wants) { if ((wait -= dt) <= 0) { wants = 0; press = 0.09; } } press -= dt; void still; void want;
    return { x: keys.x, y: keys.y, act: grip || press > 0 };
  };
}
// Somebody who never lets go: one arrow and the button, or everything at once.
export const holding = (x, y) => (state) => (state.phase === 'plan' ? { go: true } : { x, y, act: true });
const BEST = () => {}; // (the rules' own bot at its best)
export function match(player, { seed = 1, level = 0, watch } = {}) { const state = core.create({ seed, options: { level } }); let out = null, n = 0; while (!(out = core.result(state)) && n++ < 40000) { core.step(state, player(state)); watch?.(state); } return out; }
export function table(who, { level, matches, from = 1 }) { const all = Array.from({ length: matches }, (_, i) => match(typeof who !== 'function' ? person(who, from + i) : who === BEST ? core.bot(0.95) : who, { seed: from + i, level })), mean = (f) => all.reduce((sum, one) => sum + f(one), 0) / all.length; return { won: mean((r) => +r.ok), us: mean((r) => r.score), them: mean((r) => r.them), placed: mean((r) => r.placed), missed: mean((r) => r.missed), knocked: mean((r) => r.knocked), poles: mean((r) => r.poles), lines: mean((r) => r.lines) }; }
if (globalThis.process && globalThis.process?.argv[1]?.endsWith('ftc-people.mjs')) {
  const matches = +process.argv[2] || 12, only = process.argv[3], all = { ...PEOPLE, 'up and Space held': holding(0, 1), 'all held (up right wins)': holding(1, 1), 'left and Space held': holding(-1, 0), 'only Space held': holding(0, 0), nothing: () => ({ go: true }), best: BEST };
  for (const [name, who] of Object.entries(all)) if (!only || only.split(",").includes(name)) for (const level of process.argv[4] ? [+process.argv[4]] : [0, 1, 2]) { const t = table(who, { level, matches }); console.log(`${name.padEnd(25)} ${core.LEVELS[level].name.padEnd(8)} won ${(100 * t.won).toFixed(0).padStart(3)} %   ${t.us.toFixed(0)} : ${t.them.toFixed(0)}   placed ${t.placed.toFixed(1)} missed ${t.missed.toFixed(1)} knocked ${t.knocked.toFixed(1)} poles ${t.poles.toFixed(1)} lines ${t.lines.toFixed(1)}`); }
}
