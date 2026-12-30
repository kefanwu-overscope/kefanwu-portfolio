// Players for the solo game (play/20270119/solo-core.js): people with a delay of their own, unsteady fingers, a limit to their speed, slips and wrong keys; and habits
// that look for a way round playing. The tests use them, and by itself this file prints what they make of every song:
//   node tools/play-tests/solo-people.mjs [table | habits | delay | endless] [song]
// The songs are the real ones as soon as solo-songs.js has them, and the stand-ins. A person sees the tiles, never what the rules have worked out about them (the
// measured delay, the windows). How steady people are is an assumption: tapping to a beat scatters by some 20 to 30 ms without training and by 10 to 15 with much of it; reading tiles adds to that.
import { existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import * as core from '../../play/20270119/solo-core.js';
import { STANDINS } from './solo-standins.mjs';

const { STEP } = core;
export function dice(seed) { let x = (seed * 2654435761) >>> 0 || 1; return () => { x = (x + 0x6d2b79f5) >>> 0; let t = Math.imul(x ^ (x >>> 15), 1 | x); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const gauss = (die) => { let sum = 0; for (let i = 0; i < 6; i++) sum += die(); return (sum - 3) * Math.SQRT2; };
export const mean = (list) => list.reduce((sum, v) => sum + v, 0) / Math.max(1, list.length);
export const seeds = (n, from = 1) => Array.from({ length: n }, (unused, i) => from + i);

// player(state, die) gives a list of presses worked out beforehand: { t, lane, at }; or a function (state) => presses for each step.
export function play(player, { song, songs, level = 'easy', seed = 1, watch, ...more } = {}) {
  const state = core.create({ seed, options: { mode: songs ? 'endless' : 'song', song, songs, level, ...more } }), plan = player(state, dice(seed)); let next = 0, guard = 200 / STEP;
  const list = typeof plan === 'function' ? null : plan.sort((a, b) => a.at - b.at || (a.t === 'up' ? -1 : 1));
  while (!core.result(state) && guard--) { let events = []; if (list) while (next < list.length && list[next].at <= state.at + STEP) events.push(list[next++]); else events = plan(state); core.step(state, { events }); core.take(state); watch?.(state); }
  return { ...core.result(state), state };
}

// lag: how late this person always is (ears, hand, wires); sd: scatter; cap: tiles a second that still go well; lapse: tiles simply missed; wrong: the key beside;
// slip: a long tile let go too soon (a newcomer does not know yet that it is held).
export const person = ({ lag = 0, sd = 0.03, cap = 6, lapse = 0.02, wrong = 0.02, slip = 0.05 } = {}) => (state, die) => {
  const plan = [], free = [-9, -9, -9, -9], down = (lane, at, until) => { if (at < free[lane]) at = free[lane]; plan.push({ t: 'down', lane, at }, { t: 'up', lane, at: Math.max(until, at + 0.05) }); free[lane] = Math.max(until, at + 0.05) + 0.03; };
  state.tiles.forEach((t, k) => {
    let load = 0; for (let j = k; j >= 0 && state.tiles[j].at > t.at - 1; j--) load += state.tiles[j].twin >= 0 ? 1.4 : 1; load /= cap;
    if (die() < lapse + Math.max(0, 1 - 1 / Math.max(1, load))) return; // too fast for this hand: the rest falls through
    const scatter = sd * (1 + 0.6 * Math.max(0, load - 0.6)), at = t.at + lag + scatter * gauss(die), until = t.end ? (die() < slip ? at + (t.end - t.at) * (0.2 + 0.5 * die()) : t.end + lag + 1.5 * sd * gauss(die)) : at + 0.08;
    const lane = die() < wrong * (0.6 + load) ? Math.min(3, Math.max(0, t.lane + (die() < 0.5 ? -1 : 1))) : t.lane; down(lane, at, until);
    if (t.twin >= 0 && die() > 1.5 * lapse) down(t.twin, at + 0.4 * sd * gauss(die), until);
  });
  return plan;
};
export const PEOPLE = Object.freeze({
  beginner: person({ lag: 0.045, sd: 0.06, cap: 2.6, lapse: 0.08, wrong: 0.07, slip: 0.25 }),
  casual: person({ lag: 0.03, sd: 0.042, cap: 4.4, lapse: 0.035, wrong: 0.03, slip: 0.1 }),
  good: person({ lag: 0.02, sd: 0.024, cap: 8.5, lapse: 0.01, wrong: 0.008, slip: 0.03 }),
  expert: person({ lag: 0.005, sd: 0.014, cap: 12, lapse: 0.002, wrong: 0.002, slip: 0.01 }),
});
const every = (seconds, keys, from = 0) => (state) => { const plan = []; let n = 0; for (let at = state.at + from; at < state.seconds; at += seconds, n++) for (const lane of keys(n)) plan.push({ t: 'down', lane, at }, { t: 'up', lane, at: at + Math.min(0.05, 0.6 * seconds) }); return plan; };
const onTiles = (keys) => (state, die) => state.tiles.flatMap((t, k) => keys(die, k, t).flatMap((lane) => [{ t: 'down', lane, at: t.at }, { t: 'up', lane, at: Math.max(t.end || 0, t.at + 0.07) }]));
// Habits: nobody here reads the tiles' lanes. The last group knows the exact time of every tile and still not its lane.
export const HABITS = Object.freeze({
  nothing: () => [],
  'all four, 4 a second': every(1 / 4, () => [0, 1, 2, 3]),
  'all four, 8 a second': every(1 / 8, () => [0, 1, 2, 3]),
  'all four, 14 a second': every(1 / 14, () => [0, 1, 2, 3]),
  'rolling 16 a second': every(1 / 16, (n) => [n % 4]),
  'rolling 30 a second': every(1 / 30, (n) => [n % 4]),
  'all four held': (state) => [0, 1, 2, 3].map((lane) => ({ t: 'down', lane, at: state.at + 0.1 })),
  'all four on time': onTiles(() => [0, 1, 2, 3]),
  'three on time': onTiles(() => [0, 1, 2]),
  'two on time': onTiles(() => [1, 2]),
  'one key on time': onTiles(() => [1]),
  'any key on time': onTiles((die) => [Math.floor(4 * die())]),
});
// The endless game: time to see the lane and to move the finger, its scatter, wrong keys. A finger goes on while the eye is already ahead, so it is quicker than a single choice.
export const walker = ({ each = 0.32, sd = 0.05, wrong = 0.01 } = {}) => (state, die) => { let wait = 0.6, held = -1; return () => { const events = []; if (held >= 0) { events.push({ t: 'up', lane: held }); held = -1; } wait -= STEP; if (wait > 0) return events; const t = state.tiles[state.n % state.tiles.length]; held = die() < wrong ? (t.lane + 1) % 4 : t.lane; wait = Math.max(0.09, each + sd * gauss(die)); events.push({ t: 'down', lane: held }); return events; }; };
export const WALKERS = Object.freeze({ beginner: walker({ each: 0.55, sd: 0.1, wrong: 0.02 }), casual: walker({ each: 0.38, sd: 0.07, wrong: 0.01 }), good: walker({ each: 0.24, sd: 0.04, wrong: 0.005 }), expert: walker({ each: 0.17, sd: 0.025, wrong: 0.002 }) });

export async function realSongs() {
  const file = new URL('../../play/20270119/solo-songs.js', import.meta.url); if (!existsSync(file)) return [];
  try { const { SONGS, song } = await import(file.href); return SONGS.filter((one) => one.key !== 'canon').map((one) => song(one.key)); } catch (error) { console.log(`(solo-songs.js cannot be read now: ${error.message})`); return []; }
}
const LEVEL = ['easy', 'normal', 'hard'], pc = (x) => `${Math.round(100 * x)}`.padStart(3), at = (list, f) => mean(list.map(f));

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [what = 'table', only] = process.argv.slice(2), real = await realSongs(), songs = [...real, ...STANDINS].filter((s) => !only || s.key === only), runs = seeds(24);
  if (what === 'table') for (const song of songs) for (const level of LEVEL) {
    const tiles = core.chart(song, level); console.log(`${song.key} ${level}: ${tiles.length} of ${song.notes.length} notes, ${(tiles.length / song.bars.at(-1)).toFixed(1)} a second`);
    for (const [name, one] of Object.entries(PEOPLE)) { const all = runs.map((seed) => play(one, { song, level, seed })); console.log(`   ${name.padEnd(9)} hits ${pc(at(all, (r) => (r.perfect + r.good + 0.5 * r.half) / r.of))} %  perfect ${pc(at(all, (r) => r.perfect / r.of))} %  strays ${at(all, (r) => r.stray).toFixed(0).padStart(3)}  score ${pc(at(all, (r) => r.score) / core.LEVELS[level].points)} %  to the end ${pc(at(all, (r) => r.why === 'end'))} %  (${at(all, (r) => r.seconds).toFixed(0)} s)  chain ${at(all, (r) => r.chain).toFixed(0).padStart(3)}  delay ${(1000 * at(all, (r) => r.own)).toFixed(0)} ms`); }
  }
  if (what === 'habits') for (const song of songs) for (const level of LEVEL) { console.log(`${song.key} ${level}`); for (const [name, one] of Object.entries(HABITS)) { const all = seeds(6).map((seed) => play(one, { song, level, seed })), r = all[0]; console.log(`   ${name.padEnd(24)} score ${Math.round(at(all, (x) => x.score)).toString().padStart(6)}  hits ${pc(at(all, (x) => (x.perfect + x.good) / x.of))} %  ok ${r.ok}  ${r.why} ${r.seconds.toFixed(0)} s  delay ${(1000 * r.own).toFixed(0)}  "${core.verdict(r).word}"`); } }
  if (what === 'delay') for (const [name, sd, level] of [['beginner', 0.06, 'easy'], ['casual', 0.042, 'normal'], ['good', 0.024, 'hard']]) {
    const song = songs.find((s) => s.key === 'creep') || songs[0]; console.log(`${name} on ${song.key} ${level}: hits and points without the measurement, with it, and in the run after it`);
    for (const lag of [-0.05, 0, 0.03, 0.06, 0.09, 0.12, 0.16, 0.2]) {
      const one = person({ ...({ beginner: { cap: 2.6, lapse: 0.08, wrong: 0.07, slip: 0.25 }, casual: { cap: 4.4, lapse: 0.035, wrong: 0.03, slip: 0.1 }, good: { cap: 8.5, lapse: 0.01, wrong: 0.008, slip: 0.03 } })[name], lag, sd }), off = (state, die) => { state.delay.known = true; return one(state, die); };
      const without = runs.map((seed) => play(off, { song, level, seed })), first = runs.map((seed) => play(one, { song, level, seed })), second = runs.map((seed, i) => play(one, { song, level, seed: seed + 100, own: first[i].own })), say = (all) => `${pc(at(all, (r) => (r.perfect + r.good) / r.of))} % ${pc(at(all, (r) => r.score) / core.LEVELS[level].points)}`;
      console.log(`   ${(1000 * lag).toFixed(0).padStart(4)} ms late   ${say(without)}   ${say(first)}   ${say(second)}   measured ${(1000 * at(first, (r) => r.own)).toFixed(0)}, then ${(1000 * at(second, (r) => r.own)).toFixed(0)}`);
    }
  }
  if (what === 'endless') for (const [name, one] of Object.entries(WALKERS)) { const all = seeds(40).map((seed) => play(one, { songs: real.length ? real : STANDINS, seed })); console.log(name.padEnd(9), 'notes', at(all, (r) => r.score).toFixed(0), 'seconds', at(all, (r) => r.seconds).toFixed(0), 'too slow', pc(at(all, (r) => r.why === 'slow')), '%'); }
}
