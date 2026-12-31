// The simulated visitors of KEEP YOUR COOL, and the searches behind its numbers. The test file uses the people; the searches are run by hand, less than a minute each.
// Their results are written down in tools/studio-play-20270119/ride.md.
//   node tools/play-tests/ride-search.mjs people [seeds]    how far visitors of different skill get, and what happens to them
//   node tools/play-tests/ride-search.mjs fixed [seeds]     the lever put somewhere once and left there; a good driver steers
//   node tools/play-tests/ride-search.mjs habits [seeds]    simple habits with the lever; a good driver steers
//   node tools/play-tests/ride-search.mjs mark [seeds]      the faint second mark of the gauge followed all the time
//   node tools/play-tests/ride-search.mjs lead [seeds]      how early the lever should move
//   node tools/play-tests/ride-search.mjs calm [seeds]      how often one has to think of the lever
//   node tools/play-tests/ride-search.mjs change [seeds]    each kind of change of climate: what leaving the lever alone and being a second late costs
//   node tools/play-tests/ride-search.mjs parts [seeds]     what steering, the lever and the batteries are worth by themselves
//   node tools/play-tests/ride-search.mjs quarters [seeds]  the four quarters of the time, for a good player and a beginner: how much there is to do in each
import * as core from '../../play/20270203/ride-core.js';
import { CLIMATES, legAt, road } from '../../play/20270203/ride-course.js';
import { COMFORT } from '../../play/20270203/ride-heat.js';
import { clamp } from '../../play/20270203/race-core.js';

export const mean = (list, of = (x) => x) => list.reduce((sum, one) => sum + of(one), 0) / list.length;
export const spread = (list, of = (x) => x) => { const m = mean(list, of); return Math.sqrt(mean(list, (one) => (of(one) - m) ** 2)); };

// ---- people ----
export const PEOPLE = {
  'does nothing': () => () => ({}),
  beginner: () => core.bot(0.1, { style: 'react', tune: { cue: true } }),              // steers late and roughly; waits until it is too hot or too cold, then pushes the lever far over
  hesitant: () => { const hand = core.bot(0.3, { style: 'react', tune: { push: 0.3, starts: 6, eyes: 1.6 } }); return (state) => (state.time < 3 ? {} : hand(state)); }, // three seconds nothing, and then only a little
  'always full cold': () => core.bot(0.5, { style: -1 }),
  'always late': () => core.bot(0.5, { tune: { lead: -1.5 } }),                         // steers like the average one, and thinks of the lever 1.5 s after the change
  average: () => core.bot(0.5),
  good: () => core.bot(0.85, { tune: { late: 0.25 } }),
  best: () => core.bot(1),
};

// ---- rides ----
export function ride(player, { seed = 1, options = {}, watch } = {}) {
  const state = core.create({ seed, options }), told = {}, first = {}, log = { rough: 0, hot: 0, over: 0, quarter: 0, fell: [] };
  while (!core.result(state)) {
    core.step(state, player(state)); watch?.(state);
    for (const { type } of state.events) { told[type] = (told[type] ?? 0) + 1; first[type] ??= state.time; if (type === 'fall') log.fell.push(state.s); }
    if (state.rough) log.rough += core.STEP; if (state.jacket.hot > 0.7) log.hot += core.STEP; if (state.overheated) log.over += core.STEP; if (state.time > 0.75 * core.RUN && state.feels === 'good') log.quarter += core.STEP * 4 / core.RUN;
  }
  return { ...core.result(state), told, first, ...log, seed, state };
}
export const many = (make, seeds, more) => Array.from({ length: seeds }, (_, k) => ride(make(), { seed: k + 1, ...more }));
const line = (name, runs, good) => `${name.padEnd(28)} ${mean(runs, (run) => run.score).toFixed(0).padStart(5)} m ${good ? `${Math.round(100 * mean(runs, (run) => run.score) / good)}%`.padStart(5) : ''}  +-${spread(runs, (run) => run.score).toFixed(0).padStart(4)}  comfortable ${mean(runs, (run) => run.comfort).toFixed(2)}, last quarter ${mean(runs, (run) => run.quarter).toFixed(2)}  climates ${mean(runs, (run) => run.climates).toFixed(1)}  falls ${mean(runs, (run) => run.falls).toFixed(1)}  scorched ${mean(runs, (run) => run.scorched).toFixed(1)}  rough ${mean(runs, (run) => run.rough).toFixed(0)} s  batteries ${mean(runs, (run) => run.batteries).toFixed(1)}  clean ${mean(runs, (run) => run.clean).toFixed(1)}  jumps ${mean(runs, (run) => run.jumps).toFixed(1)}  hot side > .7 ${mean(runs, (run) => run.hot / core.RUN).toFixed(2)}`;

// The lever by habit: the hand that steers is the good one's.
export const climate = (state, seen, lead) => { const way = road(state.seed), s = seen.s + seen.speed * lead; return way.legs[legAt(way, Math.max(0, s), state.leg)].name; };
export const habit = (style) => () => core.bot(0.85, { style, tune: { late: 0.25 } });
export const HABITS = {
  'full cold, full warm, early': habit((state, seen) => (CLIMATES[climate(state, seen, 2)].load > 0 ? -1 : 1)),
  'full cold, full warm, late': habit((state, seen) => (CLIMATES[climate(state, seen, -1)].load > 0 ? -1 : 1)),
  'half cold, half warm, early': habit((state, seen) => (CLIMATES[climate(state, seen, 2)].load > 0 ? -0.5 : 0.5)),
  'half cold, half warm, at it': habit((state, seen) => (CLIMATES[climate(state, seen, 0)].load > 0 ? -0.5 : 0.5)),
  'three places by heart, early': habit((state, seen) => ({ desert: -0.32, volcano: -0.52, blizzard: 0.45 })[climate(state, seen, 2)]),
  'three places by heart, at it': habit((state, seen) => ({ desert: -0.32, volcano: -0.52, blizzard: 0.45 })[climate(state, seen, 0)]),
  'against the gauge, gently': habit((state, { body }) => clamp(-1.2 * body / COMFORT * 0.38, -1, 1)),
  'against the gauge, hard': habit((state, { body }) => clamp(-3 * body, -1, 1)),
  'the faint mark until the first front, then the gauge': habit((state, { body }) => clamp(-2.5 * (state.leg ? body : state.soon), -1, 1)), // as ride.md asks the scene to show it
  'waits, then half over': () => core.bot(0.85, { style: 'react', tune: { late: 0.25, push: 0.5 } }),
  'waits, then far over': () => core.bot(0.85, { style: 'react', tune: { late: 0.25, push: 0.85 } }),
};

// The faint mark (state.soon, the body in two seconds) kept in the middle all the time: it takes the jacket's lateness away, and that is nearly as good as thinking.
// So the scene shows it only until the first front (ride.md).
export const mark = (much) => habit((state) => clamp(-much * state.soon, -1, 1));

// One kind of change of climate at a time. A good player rides up to it; from LEAD s before it three hands go on from the same place for `seconds`: the good one, one that does not
// touch the lever, and some that are so many seconds late. Nobody falls in this one. Gives how many metres behind the good one the others are.
export function changes(seeds = 30, { late = [1, 2, 3], seconds = 9 } = {}) {
  const kinds = {}, copy = (state) => JSON.parse(JSON.stringify(state));
  for (let seed = 1; seed <= seeds; seed++) {
    const state = core.create({ seed }), hand = PEOPLE.good(); let told = 0;
    while (!core.result(state)) {
      core.step(state, hand(state)); state.shield = 1; if (state.next.index <= told || state.next.time > core.LEAD || state.left < seconds + 0.5) continue; told = state.next.index;
      const way = road(seed), kind = `${way.legs[state.leg].name} to ${state.next.name}`, go = (make, wait) => { const one = copy(state), other = make(), until = one.time + wait; while (one.time < state.time + seconds) { const put = other(one); if (one.time < until) delete put.lever; core.step(one, put); one.shield = 1; } return one.s; };
      const make = () => core.bot(0.85, { tune: { late: 0.25, starts: 0 } }), best = go(make, 0); (kinds[kind] ??= []).push({ alone: best - go(make, 99), late: late.map((wait) => best - go(make, wait)) });
    }
  }
  return Object.fromEntries(Object.entries(kinds).sort().map(([kind, list]) => [kind, { times: list.length, alone: mean(list, (one) => one.alone), late: late.map((_, k) => mean(list, (one) => one.late[k])) }]));
}
// What there is in each quarter of the time.
export function quarters(make, seeds) {
  const list = Array.from({ length: 4 }, () => ({ fronts: 0, stretches: 0, things: 0, moves: 0, falls: 0, speed: 0, load: 0, comfort: 0 })), ticks = core.RUN / 4 / core.STEP;
  for (let seed = 1; seed <= seeds; seed++) { const way = road(seed); let was = 0, stood = 0; ride(make(), { seed, watch(state) {
    const one = list[Math.min(3, Math.floor(4 * (state.tick - 1) * core.STEP / core.RUN))], on = (s) => +(was < s && state.s >= s); one.speed += state.speed / ticks / seeds; one.load += Math.abs(state.outside.load) / ticks / seeds; if (state.feels === 'good') one.comfort += 1 / ticks / seeds;
    if (state.tick % 30 === 0) { if (Math.abs(state.jacket.lever - stood) > 0.12) one.moves += 1 / seeds; stood = state.jacket.lever; } for (const event of state.events) { if (event.type === 'front') one.fronts += 1 / seeds; if (event.type === 'fall') one.falls += 1 / seeds; }
    for (const leg of way.legs) if (leg.burst) one.stretches += on(leg.burst.from) / seeds; for (const thing of way.things) if (!['battery', 'rift'].includes(thing.kind)) one.things += on(thing.s) / seeds; was = state.s; } }); }
  return list;
}

const TASKS = {
  mark(seeds = 30) { const good = mean(many(PEOPLE.good, seeds), (run) => run.score); for (const much of [0.6, 1.2, 1.6, 2, 2.5, 3.5, 5]) console.log(line(`against the faint mark x ${much}`, many(mark(much), seeds), good)); },
  change(seeds = 30) { for (const [kind, one] of Object.entries(changes(seeds))) console.log(kind.padEnd(22), String(one.times).padStart(4), `times; leaves the lever alone: ${one.alone.toFixed(0)} m behind after 9 s; one, two, three seconds late: ${one.late.map((x) => x.toFixed(0)).join(', ')} m`); },
  quarters(seeds = 30) { for (const name of ['good', 'beginner']) { console.log(name); quarters(PEOPLE[name], seeds).forEach((one, k) => console.log(` ${k + 1}:`, Object.entries(one).map(([key, x]) => `${key} ${x.toFixed(2)}`).join('  '))); } },
  calm(seeds = 30) { for (const eyes of [0.4, 0.7, 1, 1.5, 2, 2.5, 3]) console.log(line(`looks every ${eyes} s`, many(() => core.bot(0.85, { tune: { late: 0.25, eyes } }), seeds))); },
  people(seeds = 60) { const good = mean(many(PEOPLE.good, seeds), (run) => run.score); for (const [name, make] of Object.entries(PEOPLE)) { const runs = many(make, seeds); console.log(line(name, runs, good)); const early = runs.map((run) => Math.min(run.first.battery ?? 99, run.first.comfort ?? 99)); console.log(`${''.padEnd(28)} first success ${mean(early, (x) => Math.min(x, 20)).toFixed(1)} s, within 5 s ${Math.round(100 * mean(early, (x) => +(x <= 5)))}%; did it ${Math.round(100 * mean(runs, (run) => +run.ok))}%; from ${Math.min(...runs.map((run) => run.score))} to ${Math.max(...runs.map((run) => run.score))} m`); } },
  fixed(seeds = 24) { const good = mean(many(PEOPLE.good, seeds), (run) => run.score); console.log(`good ${good.toFixed(0)} m`); for (let k = -10; k <= 10; k++) console.log(line(`lever ${(k / 10).toFixed(1)}`, many(habit(k / 10), seeds), good)); },
  habits(seeds = 60) { const good = mean(many(PEOPLE.good, seeds), (run) => run.score); console.log(`good ${good.toFixed(0)} m`); for (const [name, make] of Object.entries(HABITS)) console.log(line(name, many(make, seeds), good)); },
  lead(seeds = 40) { for (const lead of [-1.5, -1, -0.5, 0, 0.5, 1, 1.5, 2, 2.5, 3, 4]) console.log(line(`${lead} s before`, many(() => core.bot(0.85, { tune: { late: 0.25, lead } }), seeds))); },
  parts(seeds = 40) {
    const good = mean(many(PEOPLE.good, seeds), (run) => run.score);
    console.log(line('good', many(PEOPLE.good, seeds), good)); console.log(line('goes for no battery', many(() => core.bot(0.85, { tune: { late: 0.25, prize: 0 } }), seeds), good)); console.log(line('goes for every battery', many(() => core.bot(0.85, { tune: { late: 0.25, prize: 2.5 } }), seeds), good));
    console.log(line('steers well, no lever', many(habit(0), seeds), good)); console.log(line('good lever, no steering', many(() => core.bot(0.85, { steers: false }), seeds), good)); console.log(line('good lever, poor steering', many(() => core.bot(0.85, { tune: { late: 0.42, look: 0.4, hand: 0.22, margin: 0.25, far: 1.5 } }), seeds), good));
  },
};
if (process.argv[1]?.replaceAll('\\', '/').endsWith('ride-search.mjs')) { const [, , task, n] = process.argv; if (!TASKS[task]) console.log(Object.keys(TASKS).join(', ')); else TASKS[task](n ? Number(n) : undefined); }
