// Players for STRETCH GOAL (play/20270204/stretch-core.js): people with a reaction time, unsteady hands and wrong guesses, and habits that never look. The
// tests use them, and by itself this file searches the habits by brute force:   node tools/play-tests/stretch-people.mjs [table | habits | signs | single]
// People and habits get what the scene shows (tells, the stretch on the curve, the points), never `hidden`.
import { pathToFileURL } from 'node:url';
import * as core from '../../play/20270204/stretch-core.js';

const { STEP, PACE, chance, clamp, mix, smooth, tells, reading } = core;
export function play(player, { seed = 1, options, watch } = {}) {
  const state = core.create({ seed, options }), act = player(seed); let guard = 60000, firstAt = 99;
  while (!state.done && guard--) { core.step(state, act(state)); if (firstAt === 99 && state.score) firstAt = state.time; watch?.(state); }
  return { ...core.result(state), state, firstAt };
}
export const mean = (list) => list.reduce((sum, v) => sum + v, 0) / Math.max(1, list.length);
export const median = (list) => { const s = [...list].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };
export const seeds = (n, from = 1) => Array.from({ length: n }, (unused, i) => from + i);
const live = (state) => state.phase === 'ready' || state.phase === 'pull' || state.phase === 'tear';

// A finger that goes round: never quite even within a turn, and its pace drifts.
export function hand(seed, { wobble = 0.15, drift = 0.1, quick = 0.18 } = {}) {
  let angle = 6 * chance(seed, 5), pace = 0, t = 0; const a = 6.28 * chance(seed, 6), b = 6.28 * chance(seed, 7);
  return (goal) => {
    t += STEP; pace += (goal - pace) * (1 - Math.exp(-STEP / quick)); if (goal === 0 && pace < 0.05) pace = 0;
    angle += 2 * Math.PI * PACE * pace * (1 + wobble * Math.sin(angle + a) + drift * Math.sin(1.7 * t + b)) * STEP; return Math.atan2(Math.sin(angle), Math.cos(angle));
  };
}
// Somebody who looks. react: s until what is seen moves the hand; blur: how far off the guess is, one for each sample; fast and slow: paces before and after the
// signs begin; ease: from which guess on; bank: at which guess; lapse: chance for each sample of not looking for 0.6 s at the wrong moment; button: uses the hold button.
export const person = ({ react = 0.25, blur = 0.04, fast = 1.4, slow = 0.65, ease = 0.62, dares = 0.92, lapse = 0.08, wobble = 0.15, button = false, gold = true, soothe = 0, nurse = 9, after = null, feel = null } = {}) => (seed) => {
  const wrist = hand(seed, { wobble }), past = [], late = Math.round(react / STEP); let round = -1, off = 0, blind = 0, dozes = false, pressed = 0, down = false, heard = 0, still = 0;
  return (state) => {
    if (round !== state.round) { round = state.round; past.length = 0; const n = 100 * round; off = blur * 1.6 * (chance(seed + 900, n) + chance(seed + 900, n + 1) - 1); dozes = chance(seed + 900, n + 2) < lapse; blind = 0; pressed = 0; heard = 0; still = 0; }
    if (!live(state)) return {};
    past.push(feel ? feel(state) : reading(state)); let seen = past[Math.max(0, past.length - 1 - late)] || 0; if (past.length <= late) seen = 0;
    if (dozes && seen > dares - 0.12 && blind < 0.6) { blind += STEP; seen = 0.5; }
    const thinks = seen ? seen + off : 0, s = state.sample, wantsGold = gold && s.gold && !s.past && state.score > 0, gone = tells(state).gone; if (gone > heard) { heard = gone; still = soothe ? react + soothe : 0; } still = Math.max(0, still - STEP);
    const goal = still > 0 && still < soothe ? 0 : Math.min(wantsGold ? nurse : 9, mix(fast, slow, smooth((thinks - ease) / 0.2)));
    const bank = !pressed && !wantsGold && thinks > (s.past ? after ?? dares - 0.05 : dares); if (bank) pressed = 1;
    if (!button) return { grip: wrist(goal), bank };
    down = goal >= 1 ? true : state.crank.pace < goal - 0.1 ? true : state.crank.pace > goal + 0.1 ? false : down; return { hold: down && !bank, bank };
  };
};
// What a newcomer goes by: something looks or sounds wrong. No idea yet how the signs run.
const alarm = (state) => { const t = tells(state); return Math.max(t.thin, t.sag, t.voice, t.gone / 6); };
// Stops and looks at the first sign, then goes on in small pulls, and banks when it gets worse.
export const hesitant = (seed) => {
  const past = [], wrist = hand(seed, { wobble: 0.28, drift: 0.2 }); let round = -1, rest = 0, nerve = 0, calm = 0;
  return (state) => {
    if (round !== state.round) { round = state.round; past.length = 0; rest = 0; calm = 0; nerve = mix(0.3, 0.62, chance(seed + 50, round)); } if (!live(state)) return {};
    past.push(alarm(state)); const seen = past[Math.max(0, past.length - 1 - Math.round(0.4 / STEP))] || 0;
    if (state.phase === 'ready' && state.since < mix(0.4, 1.4, chance(seed + 51, round))) return {};
    if (seen > 0.16 && calm <= 0 && rest <= 0) { rest = mix(0.5, 1, chance(seed + 52, 10 * round)); } if (rest > 0) { rest -= STEP; if (rest <= 0) calm = 1.3; return { grip: wrist(0), bank: seen > nerve }; } calm -= STEP;
    return { grip: wrist(0.85), bank: seen > nerve };
  };
};
// Turns as fast as it goes and looks up late.
export const reckless = (seed) => { const past = [], wrist = hand(seed, { wobble: 0.25 }); let round = -1, nerve = 0; return (state) => { if (round !== state.round) { round = state.round; past.length = 0; nerve = mix(0.5, 1.05, chance(seed + 60, round)); } if (!live(state)) return {}; past.push(alarm(state)); return { grip: wrist(1.85), bank: (past[Math.max(0, past.length - 1 - Math.round(0.3 / STEP))] || 0) > nerve }; }; };
export const PEOPLE = Object.freeze({
  hesitant, reckless,
  'first try, button': person({ react: 0.35, blur: 0.14, fast: 1, slow: 0.8, ease: 0.7, dares: 0.82, lapse: 0.2, button: true, wobble: 0 }),
  'third try': person({ react: 0.3, blur: 0.08, fast: 1.15, slow: 0.75, dares: 0.88, lapse: 0.14, wobble: 0.2, nurse: 1, after: 0.8 }),
  good: person({ blur: 0.05, nurse: 0.8, after: 0.75 }), 'good, button': person({ button: true, wobble: 0, blur: 0.05, nurse: 0.8, after: 0.75 }), expert: person({ react: 0.2, nurse: 0.7, after: 0.78, blur: 0.015, fast: 1.7, slow: 0.6, lapse: 0, wobble: 0.08, dares: 0.93 }),
});

// ---- habits: the same thing every time, with a perfect hand and no delay ----
export const habit = ({ pace = 1, slow = null, at = 0.5, pot = Infinity, thread = Infinity, sign = null, level = 1, rest = 0, every = 1, guess = Infinity, golden = false }) => () => {
  let angle = 0, t = 0, round = -1; return (state) => {
    if (round !== state.round) { round = state.round; t = 0; } if (!live(state)) return {}; t += STEP; const s = state.sample, go = !rest || t % (every + rest) < every; if (go) angle += 2 * Math.PI * PACE * (slow === null ? pace : mix(pace, slow, smooth((reading(state) - 0.62) / 0.2))) * STEP;
    const told = tells(state), hot = s.stretch >= (Array.isArray(at) ? at[state.round] : at) || s.pot >= pot || told.gone >= thread || sign && told[sign] >= level || reading(state) >= guess;
    return { grip: angle, bank: hot && !(golden && s.gold && !s.past) && Math.round(t / STEP) % 2 === 0 };
  };
};
const over = (player, list, options) => list.map((seed) => play(player, { seed, options }));
export const scoreOf = (player, list, options) => mean(over(player, list, options).map((run) => run.score));
export function best(make, grid, list, options) { let top = null; const all = grid.map((g) => ({ ...g, score: scoreOf(habit(make(g)), list, options) })); for (const one of all) if (!top || one.score > top.score) top = one; return { top, all }; }
export const cross = (axes) => Object.entries(axes).reduce((list, [key, values]) => list.flatMap((one) => values.map((value) => ({ ...one, [key]: value }))), [{}]);

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const what = process.argv[2] || 'table', n = Number(process.argv[3]) || 40, list = seeds(n), show = (one) => Object.entries(one).map(([k, v]) => `${k} ${typeof v === 'number' ? Math.round(v * 100) / 100 : v}`).join('  ');
  if (what === 'table') for (const [name, player] of [...Object.entries(PEOPLE), ...[0, 0.25, 0.5, 0.75, 1].map((skill) => [`bot ${skill}`, () => core.bot(skill)])]) {
    const runs = over(player, seeds(n * 3)), rounds = runs.flatMap((run) => run.rounds), kept = rounds.filter((r) => r.points > 0), scores = runs.map((run) => run.score).sort((a, b) => a - b), first = median(runs.map((run) => run.rounds[0].points));
    console.log(name.padEnd(18), 'median', String(median(scores)).padStart(6), 'mean', String(Math.round(mean(scores))).padStart(6), '10%', scores[Math.floor(runs.length * 0.1)], '90%', scores[Math.floor(runs.length * 0.9)], '| snaps', mean(runs.map((run) => run.snapped)).toFixed(2), 'ok', mean(runs.map((run) => +run.ok)).toFixed(2), 'doubled', mean(runs.map((run) => +run.doubled)).toFixed(2), 's', median(runs.map((run) => run.seconds)).toFixed(0),
      '| used', mean(kept.map((r) => r.used)).toFixed(2), 'near', mean(runs.map((run) => +run.rounds.some((r) => r.points && r.used >= 0.9))).toFixed(2), 'spare', median(kept.map((r) => r.spare)).toFixed(2), 'first', first, 'at', median(runs.map((run) => run.firstAt)).toFixed(1), '| snap by sample', core.MATERIALS.map((m) => mean(rounds.filter((r) => r.material === m.key).map((r) => +r.snapped)).toFixed(2)).join(' '));
  }
  if (what === 'habits') {
    for (const golden of [false, true]) { const { top, all } = best(({ pace, at }) => ({ pace, at, golden }), cross({ pace: [0.5, 0.8, 1.1, 1.4, 1.7, 2], at: [0.3, 0.4, 0.5, 0.55, 0.6, 0.65, 0.7, 0.8, 0.9] }), list); console.log(golden ? 'one length, but always to the gold line:' : 'one pace, one length:', show(top)); if (!golden) for (const pace of [0.5, 0.8, 1.1, 1.4, 1.7, 2]) console.log('   pace', pace, all.filter((one) => one.pace === pace).map((one) => Math.round(one.score)).join(' ')); }
    console.log('with rests:', show(best(({ rest, every, at, pace }) => ({ pace, at, rest, every, golden: true }), cross({ pace: [1.1, 1.7], rest: [0.4, 0.8], every: [0.6, 1.5], at: [0.5, 0.6, 0.7] }), list).top));
    console.log('at so many points:', show(best(({ pace, pot }) => ({ pace, pot, at: 9, golden: true }), cross({ pace: [0.8, 1.2, 1.7], pot: [300, 500, 700, 900, 1100, 1400, 1800] }), list).top));
    console.log('its own length learnt for each sample:', show(best(({ pace, first, others, soft }) => ({ pace, at: [first, others, soft, others, 0.645], golden: true }), cross({ pace: [0.8, 1.1, 1.4, 1.7], first: [0.6, 0.65, 0.7], others: [0.5, 0.55, 0.6, 0.65, 0.7], soft: [0.5, 0.6, 0.7] }), list).top));
    console.log('never, the clock banks:', show(best(({ pace }) => ({ pace, at: 9 }), cross({ pace: [0.3, 0.4, 0.5, 0.6, 0.7, 0.8] }), list).top));
  }
  if (what === 'signs') {
    for (const sign of ['thin', 'sag', 'voice']) console.log(`${sign} only:`, show(best(({ pace, level }) => ({ pace, sign, level, at: 9, golden: true }), cross({ pace: [0.8, 1.2, 1.7], level: [0.1, 0.25, 0.4, 0.5, 0.6, 0.7] }), list).top));
    console.log('threads only:', show(best(({ pace, thread }) => ({ pace, thread, at: 0.65, golden: true }), cross({ pace: [0.8, 1.2, 1.7], thread: [1, 2, 3, 4, 5, 6] }), list).top));
    console.log('all signs, fast then slow, no delay:', show(best(({ pace, slow, guess }) => ({ pace, slow, guess, at: 9, golden: true }), cross({ pace: [1.2, 1.5, 1.8], slow: [0.4, 0.6, 0.8], guess: [0.88, 0.92, 0.96] }), list).top));
    const all = best(({ pace, guess }) => ({ pace, guess, at: 9, golden: true }), cross({ pace: [0.6, 0.9, 1.2, 1.5, 1.8], guess: [0.75, 0.8, 0.85, 0.9, 0.94, 0.98] }), list); console.log('all signs, one pace, no delay:', show(all.top)); for (const pace of [0.6, 0.9, 1.2, 1.5, 1.8]) console.log('   pace', pace, all.all.filter((one) => one.pace === pace).map((one) => Math.round(one.score)).join(' '));
  }
  if (what === 'duel') { // the same samples for both: how often a habit beats somebody who looks
    const many = seeds(n * 5), mine = Object.fromEntries(['first try, button', 'third try', 'good', 'expert'].map((name) => [name, over(PEOPLE[name], many)]));
    for (const [name, h] of Object.entries({ 'best single length': { pace: 0.8, at: 0.65 }, 'best length for each': { pace: 0.8, at: [0.65, 0.65, 0.6, 0.65, 0.645], golden: true }, 'always early': { pace: 1.1, at: 0.4 }, 'always late': { pace: 1.1, at: 0.85 }, 'first thread': { pace: 1.1, thread: 1, at: 0.65 } })) { const runs = over(habit(h), many); console.log(name.padEnd(22), 'mean', Math.round(mean(runs.map((run) => run.score))), 'ahead of', Object.entries(mine).map(([who, list]) => `${who} ${Math.round(100 * mean(list.map((run, i) => +(runs[i].score > run.score))))} %`).join(', ')); }
  }
  if (what === 'single') for (let k = 0; k < 5; k++) { const options = { rounds: [k] }, m = core.MATERIALS[k], blind = best((g) => g, cross({ pace: [0.6, 0.9, 1.2, 1.5, 1.8], at: [0.4, 0.5, 0.55, 0.6, 0.65, 0.7, 0.8] }), list, options).top, told = best((g) => ({ ...g, at: 9 }), cross({ pace: [0.6, 0.9, 1.2, 1.5, 1.8], guess: [0.8, 0.85, 0.9, 0.94] }), list, options).top; console.log(m.key.padEnd(5), 'blind', show(blind), '| by the signs, one pace', show(told), '| good', Math.round(scoreOf(PEOPLE.good, list, options)), 'expert', Math.round(scoreOf(PEOPLE.expert, list, options))); }
}
