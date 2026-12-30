// Players for POINT CLOUD NINE (play/20270119/scan-core.js): people who know a thing by the points on it, with a slow or a quick hand, a good or a bad
// memory, and habits that do not look at all. The tests use them; by itself this file prints the table:   node tools/play-tests/scan-people.mjs [rounds]
// A player is given what the picture shows: how much of each thing has points on it. Where an unseen thing stands is never asked.
import { pathToFileURL } from 'node:url';
import * as core from '../../play/20270119/scan-core.js';

export const PEOPLE = {
  newcomer: { quick: 42, share: 0.85, think: 2.2, shake: 1.5, remembers: 0.25, muddle: 0.35, lost: 0.6, pause: 1.2 },
  'second round': { quick: 52, share: 0.75, think: 1.6, shake: 1, remembers: 0.4, muddle: 0.2, lost: 0.4, pause: 0.9 },
  practised: { quick: 65, share: 0.65, think: 1.1, shake: 0.8, remembers: 0.6, muddle: 0.08, lost: 0.2, pause: 0.7 },
  good: { quick: 80, share: 0.55, think: 0.75, shake: 0.5, remembers: 0.85, muddle: 0.03, lost: 0, pause: 0.5 },
  'very good': { quick: 100, share: 0.5, think: 0.45, shake: 0.3, remembers: 1, muddle: 0, lost: 0, pause: 0.35 },
};
const pulse = (state, aim, scan, every = 0.5) => ({ aim, scan, mark: state.time % every < 0.05 });
export const HABITS = {
  'does nothing': () => () => ({}),
  'scans one place': () => () => ({ aim: [0, -10], scan: true }),
  'marks one place': () => (state) => pulse(state, [0, -10], true),
  'marks everywhere': (seed) => (state) => { const n = Math.floor(state.time / 0.5); return pulse(state, [-44 + 88 * core.chance(seed, n), -28 + 36 * core.chance(seed, n + 500)], true); },
  // knows all the places by heart and hardly scans
  'by heart, in the dark': () => (state) => { const t = core.wantedOf(state), n = Math.floor(state.time / 0.5) % 3; return t ? pulse(state, core.middle({ kind: t.kind, spot: n }), false) : {}; },
};
export function play(act, seed, watch) {
  const state = core.create({ seed }); let guard = 60000, first = null;
  while (!state.done && guard) { guard -= 1; core.step(state, act(state)); if (first === null && state.found) first = state.time; watch?.(state); }
  return { ...core.result(state), first: first ?? 99, used: state.used, state };
}
export const median = (list) => [...list].sort((a, b) => a - b)[list.length >> 1];
export function table(make, rounds = 60) {
  const all = Array.from({ length: rounds }, (unused, i) => play(make(i + 1), i + 1)), m = (f) => median(all.map(f));
  return { won: all.filter((r) => r.ok).length / rounds, found: m((r) => r.found), score: m((r) => r.score), seconds: m((r) => r.seconds), first: m((r) => r.first), chain: m((r) => r.chain), wrong: m((r) => r.wrong), used: m((r) => r.used), most: Math.max(...all.map((r) => r.found)), top: Math.max(...all.map((r) => r.score)) };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const rounds = Number(process.argv[2]) || 200, say = (name, t) => console.log(`${name.padEnd(22)} wins ${String(Math.round(100 * t.won)).padStart(3)} %   finds ${t.found}   points ${String(t.score).padStart(6)}   ${t.seconds.toFixed(0).padStart(2)} s   first after ${t.first.toFixed(1).padStart(4)} s   chain ${t.chain}   wrong ${t.wrong}   beam ${t.used.toFixed(0)} s`);
  for (const [name, traits] of Object.entries(PEOPLE)) say(name, table(core.player(traits), rounds)); for (const [name, make] of Object.entries(HABITS)) say(name, table(make, Math.min(60, rounds)));
}
