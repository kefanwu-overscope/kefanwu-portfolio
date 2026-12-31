// Players for POINT CLOUD NINE (play/20270204/scan-core.js): people who know a thing by the points on it, with a slow or a quick hand, a good or a bad
// memory, and habits that do not look at all. The tests use them; by itself this file prints the table:   node tools/play-tests/scan-people.mjs [rounds]
// A player is given what the picture shows: how much of each thing has points on it. Where an unseen thing stands is never asked.
import * as core from '../../play/20270204/scan-core.js';

export const PEOPLE = {
  newcomer: { quick: 42, share: 0.85, think: 1.9, shake: 1.4, remembers: 0.25, muddle: 0.4, lost: 0.55, pause: 1.1, react: 1.7, near: 5 },
  'second go': { quick: 55, share: 0.7, think: 1.3, shake: 0.9, remembers: 0.4, muddle: 0.24, lost: 0.35, pause: 0.8, react: 1.1, near: 6 },
  practised: { quick: 68, share: 0.62, think: 0.95, shake: 0.7, remembers: 0.6, muddle: 0.13, lost: 0.15, pause: 0.6, react: 0.8, near: 6.5 },
  good: { quick: 82, share: 0.55, think: 0.7, shake: 0.5, remembers: 0.8, muddle: 0.07, lost: 0.04, pause: 0.45, react: 0.55, near: 6.5 },
  // the good one's eye and memory at the pace of a person who plays it for the first time: 8 and 11 s to the first find
  'good, calm': { quick: 45, share: 0.55, think: 1.6, shake: 0.5, remembers: 0.8, muddle: 0.07, lost: 0.04, pause: 1.6, react: 0.9, near: 6.5 },
  'good, very calm': { quick: 34, share: 0.55, think: 2.4, shake: 0.5, remembers: 0.8, muddle: 0.07, lost: 0.04, pause: 2.6, react: 1.1, near: 6.5 },
  'very good': { quick: 105, share: 0.48, think: 0.4, shake: 0.3, remembers: 1, muddle: 0.02, lost: 0, pause: 0.3, react: 0.35, near: 7 },
};
// The same person with the keys of a computer: four directions at the keys' own pace, no tap shorter than 0.06 s, Enter where the ring is.
export const onKeys = (act) => { let held = [0, 0], left = 0, later = null; return (state) => {
  const stuck = core.roundOf(state).axis; if (later) { const near = Math.hypot(state.aim[0] - later.x, state.aim[1] - later.y) < 1.1; if (near || state.time > later.until || !stuck) later = null; else { const off = later.y - state.aim[1]; return { turn: [0, Math.abs(off) > 0.8 ? Math.sign(off) : 0], scan: false }; } if (near) return { mark: true }; } // (the head turns by itself: he waits until the ring is there)
  const { aim, scan, mark } = act(state); if (!aim) return {}; if (stuck && mark && mark.x !== undefined) later = { ...mark, until: state.time + 5 }; left -= core.STEP; const off = [stuck ? 0 : aim[0] - state.aim[0], aim[1] - state.aim[1]]; if (left <= 0) { const now = off.map((v) => (Math.abs(v) > (scan ? 2.5 : 0.8) ? Math.sign(v) : 0)); if (now[0] !== held[0] || now[1] !== held[1]) left = 0.06; held = now; } return { turn: held, scan, mark: !stuck && Boolean(mark) }; }; };
const pulse = (state, aim, scan, every = 0.5) => ({ aim, scan, mark: state.time % every < 0.05 });
export const HABITS = {
  'does nothing': () => () => ({}),
  'scans one place': () => () => ({ aim: [0, -10], scan: true }),
  'marks one place': () => (state) => pulse(state, [0, -10], true),
  'marks everywhere': (seed) => (state) => { const n = Math.floor(state.time / 0.5); return pulse(state, [-44 + 88 * core.chance(seed, n), -26 + 30 * core.chance(seed, n + 500)], true); },
  // knows all the places by heart and does not scan
  'by heart, in the dark': () => (state) => { const t = core.wantedOf(state); return t ? pulse(state, core.middle(t), false) : {}; },
};
// from: the round it begins with; only: it ends with that round
export function play(act, seed, { watch, from = 1, only = false } = {}) {
  const state = core.create({ seed, options: { from } }), rounds = []; let guard = 120 * 900, first = null, begun = 0;
  while (!state.done && guard) { guard -= 1; core.step(state, act(state)); if (first === null && state.found) first = state.time; if (state.events.some((e) => e.type === 'clear' || e.type === 'over')) { rounds.push(state.time - begun); begun = state.time; } watch?.(state); if (only && state.cleared >= from) break; }
  return { ...core.result(state), cleared: state.cleared, first: first ?? 99, used: state.used, seconds: state.time, bumps: state.bumps, wrong: state.wrong, rounds, state };
}
export const median = (list) => [...list].sort((a, b) => a - b)[list.length >> 1];
export function table(make, rounds = 60, options) {
  const all = Array.from({ length: rounds }, (unused, i) => play(make(i + 1), i + 1, options)), m = (f) => median(all.map(f)), reach = Array.from({ length: 9 }, (unused, i) => all.filter((r) => r.cleared > i).length / rounds);
  return { won: reach[8], reach, cleared: m((r) => r.cleared), found: m((r) => r.found), score: m((r) => r.score), seconds: m((r) => r.seconds), first: m((r) => r.first), chain: m((r) => r.chain), wrong: m((r) => r.wrong), bumps: m((r) => r.bumps), used: m((r) => r.used), long: median(all.flatMap((r) => r.rounds)), most: Math.max(...all.map((r) => r.found)), top: Math.max(...all.map((r) => r.score)) };
}
// How each round goes by itself: the share of people who get through it, and how long it takes.
export const each = (make, rounds = 60) => core.ROUNDS.map((unused, i) => { const all = Array.from({ length: rounds }, (none, k) => play(make(k + 1), k + 1, { from: i + 1, only: true })), won = all.filter((r) => r.cleared > i); return { won: won.length / rounds, seconds: won.length ? median(won.map((r) => r.seconds)) : 0, bumps: all.reduce((s, r) => s + r.bumps, 0) / rounds, wrong: all.reduce((s, r) => s + r.wrong, 0) / rounds }; });
if (globalThis.process?.argv?.[1]?.replaceAll('\\', '/').endsWith('/scan-people.mjs')) {
  const rounds = Number(process.argv[2]) || 200, say = (name, t) => console.log(`${name.padEnd(22)} rounds ${t.cleared}  got through each: ${t.reach.map((v) => `${Math.round(100 * v)}`.padStart(3)).join(' ')} %   finds ${t.found}   score ${String(t.score).padStart(6)}   ${t.seconds.toFixed(0).padStart(3)} s, a round ${t.long.toFixed(0)}   first after ${t.first.toFixed(1)}   chain ${t.chain}   wrong ${t.wrong}   bumps ${t.bumps}`);
  if (process.argv[3] !== 'each') { for (const [name, traits] of Object.entries(PEOPLE)) say(name, table(core.player(traits), rounds)); say('good, on keys', table((seed) => onKeys(core.player(PEOPLE.good)(seed)), rounds)); for (const [name, make] of Object.entries(HABITS)) say(name, table(make, Math.min(40, rounds))); }
  for (const name of ['newcomer', 'good, very calm', 'good, calm', 'good', 'very good']) console.log(name.padEnd(16), each(core.player(PEOPLE[name]), rounds).map((r) => `${Math.round(100 * r.won)}% ${r.seconds.toFixed(0)}s b${r.bumps.toFixed(1)} w${r.wrong.toFixed(1)}`).join('  '));
  console.log('good on keys', each((seed) => onKeys(core.player(PEOPLE.good)(seed)), rounds).map((r) => `${Math.round(100 * r.won)}% ${r.seconds.toFixed(0)}s b${r.bumps.toFixed(1)}`).join('  '));
}
