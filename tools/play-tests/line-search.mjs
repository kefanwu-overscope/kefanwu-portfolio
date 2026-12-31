// The simulated visitors of HOLD THE LINE, and the searches behind its numbers. The test file uses the people; the searches are run by hand, one at a time,
// about a minute each. Their results are written down in tools/studio-play-20270119/line.md.
//   node tools/play-tests/line-search.mjs people [seeds]     who wins what: visitors of different skill on all three courses
//   node tools/play-tests/line-search.mjs fixed [seeds]      brute force: the faders put somewhere once and left there
//   node tools/play-tests/line-search.mjs habits [seeds]     simple habits of a good driver: P alone, two places only, no I ...
//   node tools/play-tests/line-search.mjs rule               the rule of the game: from loose to tight, time and knocks, per kind of road
//   node tools/play-tests/line-search.mjs sets [seconds]     looks for better places for the faders than SETS
import * as core from '../../play/20270203/line-core.js';
import { ORDER, road, thingAt } from '../../play/20270203/line-course.js';
import { STEP, drive, heldBack, newCar } from '../../play/20270203/line-car.js';
import { chance } from '../../play/20270203/race-core.js';

export const mean = (list, of = (x) => x) => list.reduce((sum, one) => sum + of(one), 0) / list.length;
const { SETS } = core, FLAT = (name) => name === 'straight' || name === 'bridge', each = (of) => Object.fromEntries(Object.entries(SETS).map(([name, places]) => [name, of(name, places)]));

// ---- people ----
// They see the road 0.25 s late or later, use one hand or two, move at the wrong moment and to the wrong place, and sometimes not at all.
export const PEOPLE = {
  'does nothing': () => null,
  beginner: () => core.bot(0.2, { hands: 1, sets: each((name) => (FLAT(name) ? [0.3, 0.2, 0.75] : [0.75, 0.2, 0.75])), tune: { late: 0.45, slip: 0.3, dream: 0.3, aim: 0.2 } }), // moves P alone, and shyly
  reckless: () => core.bot(0.5, { sets: each((name, places) => places.map((x) => x * 0.55)), tune: { late: 0.3, slip: 0.25, dream: 0.15 } }), // everything loose, tightens late and too little
  average: () => core.bot(0.5, { tune: { late: 0.25 } }),
  good: () => core.bot(0.85, { tune: { late: 0.25 } }),
  best: () => core.bot(1),
};

// ---- races ----
// A whole race. alone: without the rivals, who do not care what the visitor does; four times as quick.
export function race(player, { seed = 1, course = ORDER[0], alone = false, watch } = {}) {
  const state = core.create({ seed, options: { course } }), count = { close: 0, place: 0, lost: 0, hit: 0 }, rows = []; if (alone) state.cars.length = 1;
  while (!core.result(state)) { core.step(state, player ? player(state) : {}); for (const event of state.events) if (event.type in count && !event.car) count[event.type] += 1; if (state.events.some((event) => event.type === 'straight' && event.quick)) rows.push(0); for (const event of state.events) if (event.type === 'bends' && event.row) rows.push(event.row); watch?.(state); }
  const others = state.cars.slice(1).map((car) => car.finish ?? state.time + (state.laps * state.length - car.s) / Math.max(1, car.s / state.time)); // those still on their way: at their pace so far
  return { ...core.result(state), swaps: count.place, close: count.close, quick: rows.filter((row) => !row).length, linked: rows.filter((row) => row).length, row: Math.max(0, ...rows), others, nearest: others.length ? Math.min(...others.map((time) => Math.abs(time - state.time))) : null, state };
}
const kept = new Map(); // when the rivals come in, per course and seed
export function rivals(course, seed) {
  const key = `${course} ${seed}`; if (!kept.has(key)) { const state = core.create({ seed, options: { course } }); while (state.cars.slice(1).some((car) => car.finish === null) && state.tick < 2e4) { state.done = false; state.ended = null; state.cars[0].finish = null; state.cars[0].lap = 0; core.step(state, {}); } kept.set(key, state.cars.slice(1).map((car) => car.finish ?? 99)); }
  return kept.get(key);
}
export function against(player, { seed, course }) { const run = race(player, { seed, course, alone: true }), place = 1 + rivals(course, seed).filter((time) => time < run.time).length; return { ...run, place, won: place === 1, ok: place <= 2, score: run.score - core.PLACES[0] + core.PLACES[place - 1] }; }

const places = (runs) => [1, 2, 3, 4].map((place) => String(Math.round(100 * mean(runs, (run) => +(run.place === place)))).padStart(3)).join(' ');
const line = (name, runs) => `${name.padEnd(30)} ${mean(runs, (run) => run.time).toFixed(1)} s  knocks ${mean(runs, (run) => run.knocks).toFixed(1).padStart(4)}  near misses ${mean(runs, (run) => run.close).toFixed(1).padStart(4)}  quick straights ${mean(runs, (run) => run.quick).toFixed(1).padStart(4)}, in a row at most ${mean(runs, (run) => run.row).toFixed(1)}  place 1-4 % ${places(runs)}  points ${mean(runs, (run) => run.score).toFixed(0)}`;
const many = (make, seeds, course, how = against) => Array.from({ length: seeds }, (_, k) => how(make(), { seed: k + 1, course }));

const TASKS = {
  people(seeds = 60) { // places and points against the clock of the rivals; how close it is from whole races, a few
    for (const course of ORDER) { console.log(course); for (const [name, make] of Object.entries(PEOPLE)) { const runs = many(make, seeds, course), whole = many(make, Math.min(12, seeds), course, race); console.log(line(name, runs), ` within 1 s of another ${Math.round(100 * mean(whole, (run) => +(run.nearest < 1)))}%  place changes ${mean(whole, (run) => run.swaps).toFixed(1)}`); }
      const all = Array.from({ length: Math.min(40, seeds) }, (_, k) => race(null, { seed: k + 1, course })); core.RIVALS.forEach((one, k) => console.log(`  ${one.name.padEnd(8)} ${mean(all, (run) => run.others[k]).toFixed(1)} s, from ${Math.min(...all.map((run) => run.others[k])).toFixed(1)} to ${Math.max(...all.map((run) => run.others[k])).toFixed(1)}, knocks ${mean(all, (run) => run.state.cars[k + 1].knocks).toFixed(1)}`)); }
  },
  fixed(seeds = 24) {
    const grid = []; for (const p of [0, 0.2, 0.3, 0.4, 0.5, 0.6, 0.8, 1]) for (const i of [0, 0.15, 0.35, 0.7]) for (const d of [0, 0.25, 0.5, 0.7, 1]) grid.push({ p, i, d });
    const few = grid.map((put) => ({ put, by: ORDER.map((course) => mean([1, 2, 3], (seed) => against(() => put, { seed, course }).time)) })); console.log(`${grid.length} settings, 3 seeds on each course; the six quickest on each course and over all, ${seeds} seeds`);
    const pick = new Set(); for (let k = 0; k < 3; k++) for (const one of [...few].sort((a, b) => a.by[k] - b.by[k]).slice(0, 6)) pick.add(one); for (const one of [...few].sort((a, b) => mean(a.by) - mean(b.by)).slice(0, 6)) pick.add(one);
    const rows = [...pick].map((one) => ({ ...one, runs: ORDER.map((course) => many(() => () => one.put, seeds, course)) })).sort((a, b) => mean(b.runs.flat(), (run) => +run.won) - mean(a.runs.flat(), (run) => +run.won) || mean(a.runs.flat(), (run) => run.time) - mean(b.runs.flat(), (run) => run.time));
    for (const { put, runs } of rows) console.log(`P ${put.p} I ${put.i} D ${put.d}`.padEnd(20), ORDER.map((course, k) => `${course} ${mean(runs[k], (run) => run.time).toFixed(1)} s, ${mean(runs[k], (run) => run.knocks).toFixed(1)} knocks, wins ${Math.round(100 * mean(runs[k], (run) => +run.won))}%, points ${mean(runs[k], (run) => run.score).toFixed(0)}`).join('  |  '));
  },
  habits(seeds = 60) {
    const habits = {
      'all three, thing by thing': SETS, 'the same without I': each((name, w) => (name === 'sweeper' ? [0.42, 0, 0.55] : [w[0], 0, w[2]])), 'P alone, D stays at .5': each((name, w) => [name === 'sweeper' ? 0.42 : w[0], 0, 0.5]), 'P alone, D stays at .7': each((name, w) => [name === 'sweeper' ? 0.42 : w[0], 0, 0.7]),
      'D alone, P stays at .4': each((name, w) => [0.4, 0, w[2]]), 'two places: loose, .6 0 .8': each((name) => (FLAT(name) ? [0, 0, 0.25] : [0.6, 0, 0.8])), 'two places: loose, .6 .2 .8': each((name) => (FLAT(name) ? [0, 0.1, 0.25] : [0.6, 0.2, 0.8])),
      'two places: nothing, P and D full': each((name) => (FLAT(name) ? [0, 0, 0] : [1, 0, 1])), 'two places: nothing, all full': each((name) => (FLAT(name) ? [0, 0, 0] : [1, 1, 1])), 'two places: half, nearly full': each((name) => (FLAT(name) ? [0.3, 0.1, 0.4] : [0.9, 0.1, 0.9])),
    };
    for (const course of ORDER) { console.log(course); for (const [name, sets] of Object.entries(habits)) console.log(line(name, many(() => core.bot(0.85, { sets, tune: { late: 0.25 } }), seeds, course))); }
  },
  rule() {
    for (const x of [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1]) { const put = { p: x, i: x * 0.3, d: x }, out = {}; let time = 0, knocks = 0;
      for (const course of ORDER) for (const seed of [1, 2, 3, 4]) { let was = 0; const run = race(() => put, { seed, course, alone: true, watch(state) { const car = state.cars[0], name = thingAt(road(course), car.s).name, one = out[name] ??= { time: 0, long: 0, knocks: 0 }; if (car.lap > 0) { one.time += STEP; one.long += car.s - was; one.knocks += +(car.hit > 0); } was = car.s; } }); time += run.time / 12; knocks += run.knocks / 12; }
      console.log(`all at ${x.toFixed(1)}: drive ${(100 * (1 - heldBack(put))).toFixed(0)}%, race ${time.toFixed(1)} s, knocks ${knocks.toFixed(1)}; m/s and knocks per 100 m:`, Object.entries(out).map(([name, one]) => `${name} ${(one.long / one.time).toFixed(2)}, ${(100 * one.knocks / one.long).toFixed(1)}`).join('; ')); }
  },
  sets(seconds = 50) {
    const kinds = Object.keys(SETS), trial = (sets, late) => { let sum = 0; for (const course of ORDER) for (const pull of [-0.027, 0.027]) { const way = road(course), car = newCar(core.GRID, 1, 0); let tick = 0; car.quiet = 0; while (car.s < 2 * way.length && tick < 2e4) { const want = core.advice(car, way, sets, { tighten: core.LEAD.tighten - late, loosen: core.LEAD.loosen + late }), knobs = car.knobs ??= { p: 0.5, i: 0, d: 0.5 }; 'pid'.split('').forEach((key, j) => { knobs[key] += Math.max(-4.5 * STEP, Math.min(4.5 * STEP, want[j] - knobs[key])); }); drive(car, way, knobs, { seed: 5, pull }); tick += 1; } sum += tick * STEP; } return sum / 6; };
    const cost = (sets) => (trial(sets, 0) + trial(sets, 0.12) + trial(sets, -0.12)) / 3, begun = performance.now(); let best = structuredClone(SETS), least = cost(best), n = 0; console.log('SETS', least.toFixed(2), 's for two laps');
    while (performance.now() - begun < seconds * 1000) { const left = 1 - (performance.now() - begun) / (seconds * 1000), next = structuredClone(best), name = kinds[Math.floor(chance(9, n) * 6)], j = Math.floor(chance(10, n) * 3); next[name][j] = Math.max(0, Math.min(1, next[name][j] + (chance(11, n) - 0.5) * (0.1 + 0.6 * left))); const now = cost(next); if (now < least) { least = now; best = next; } n += 1; }
    console.log(n, 'tries', least.toFixed(2), JSON.stringify(best, (_, x) => (typeof x === 'number' ? +x.toFixed(2) : x)));
  },
};
if (process.argv[1]?.replaceAll('\\', '/').endsWith('line-search.mjs')) { const [, , task, n] = process.argv; if (!TASKS[task]) console.log('people, fixed, habits, rule or sets'); else TASKS[task](n ? Number(n) : undefined); }
