// The simulated visitors of STRAIGHT UP, and the searches behind its numbers. The test file uses the people; the searches are run by hand, a few seconds to a
// minute each. Their results are written down in tools/studio-play-20270119/jet.md.
//   node tools/play-tests/jet-search.mjs people [seeds]    who gets where: time, places, mishaps, points, how close it is
//   node tools/play-tests/jet-search.mjs habits [seeds]    fixed habits of an otherwise good pilot: never stands up, always stands up, always early ...
//   node tools/play-tests/jet-search.mjs button [seeds]    one habit at a time over a range: seconds too early or late with the button, metres too late off it
//   node tools/play-tests/jet-search.mjs tights [seeds]    the same for each tight place by itself
//   node tools/play-tests/jet-search.mjs parts [seeds]     where on the course time is won, lost and spent, and where mishaps happen
//   node tools/play-tests/jet-search.mjs rivals [seeds]    the three others by themselves
//   node tools/play-tests/jet-search.mjs order [seeds]     a visitor of every skill from 0 to 1: how often the four change places, whom he passes, how long he has company
import * as core from '../../play/20270204/jet-core.js';
import { road } from '../../play/20270204/jet-course.js';

export const mean = (list, of = (x) => x) => list.reduce((sum, one) => sum + of(one), 0) / Math.max(1, list.length);
export const spread = (list) => { const m = mean(list); return Math.sqrt(mean(list, (x) => (x - m) ** 2)); };
const way = road();

// ---- people ----
export const PEOPLE = {
  'does nothing': () => () => ({}),
  beginner: () => core.bot(0.1), // slow to see, misses the moment for the button in a quarter of the cases, thinks of no bend beforehand
  hesitant: () => core.bot(0.3, { tune: { react: 2.6, early: 1.3, slip: 0.4, leave: 14, forgets: 0, every: 0.3 } }), // waits, stands up long before, stays up long after
  reckless: () => core.bot(0.45, { tune: { early: -0.45, slip: 0.35, leave: -2.5, forgets: 0.35, aim: 1 } }), // too late on the button, too early off it
  average: () => core.bot(0.42),
  good: () => core.bot(0.7),
  best: () => core.bot(1),
};

// ---- races ----
export function race(player, { seed = 1, watch } = {}) {
  const state = core.create({ seed }), count = {}, gapAt = {}, passes = [], ring = { time: null }; let close = null, before = null, chase = 0, last = 0, near = 0, order = null; const swaps = { all: 0, others: 0, own: 0, gained: 0, lead: 0 };
  while (!core.result(state)) {
    core.step(state, player(state)); watch?.(state);
    for (const event of state.events) { if (event.car) continue; const name = event.how ?? event.type; count[name] = (count[name] ?? 0) + 1; if (event.type === 'gate' && event.gate === 0) ring.time = state.time; if (event.type === 'place') passes.push(state.share); }
    if (state.time > 4 && state.tick % 30 === 0 && !state.done) { const now = [0, 1, 2, 3].sort((a, b) => state.flyers[a].place - state.flyers[b].place).join(''); if (order && now !== order) { swaps.all++; swaps.others += +(now.replace('0', '') !== order.replace('0', '')); swaps.lead += +(now[0] !== order[0]); const by = order.indexOf('0') - now.indexOf('0'); swaps.own += +(by !== 0); swaps.gained += +(by > 0); } order = now; } // (looked at twice in a second: side by side for a moment is no change)
    if (state.share > 0.1) { chase += +state.flyers.slice(1).some((one) => one.gap > 0 && one.gap < 45); }
    if (state.share >= 2 / 3 && !state.done) { last++; near += +state.flyers.slice(1).some((one) => Math.abs(one.gap) < 40); } // 40 m: two seconds at the speed of the last third
    if (close === null && state.share >= 2 / 3) close = Math.min(...state.flyers.slice(1).map((one) => Math.abs(one.gap) / 18)), before = state.flyers[0].place; // s, at the speed one makes on average
  }
  const others = state.flyers.slice(1).map((one) => one.finish ?? state.time + Math.max(0, way.finish - one.s) / 20); // those still on their way
  return { ...core.result(state), count, ring: ring.time, close, before, company: near / Math.max(1, last), chase: chase / Math.max(1, state.tick * 0.9), near: Math.min(...others.map((time) => Math.abs(time - state.time))), late: passes.filter((share) => share > 2 / 3).length, passes: passes.length, swaps, others, state };
}
export const many = (make, seeds, from = 1) => Array.from({ length: seeds }, (_, k) => race(make(), { seed: from + k }));

const pct = (runs, of) => `${String(Math.round(100 * mean(runs, (run) => +of(run)))).padStart(3)}%`;
const line = (name, runs) => `${name.padEnd(26)} ${mean(runs, (run) => run.time).toFixed(1).padStart(5)} s +-${spread(runs.map((run) => run.time)).toFixed(1)}  ring ${(mean(runs, (run) => run.ring ?? 99)).toFixed(1)} s  knock ${mean(runs, (run) => run.knocks).toFixed(1)} miss ${mean(runs, (run) => run.misses).toFixed(1)} crash ${mean(runs, (run) => run.crashes).toFixed(1)}  1st ${pct(runs, (run) => run.finished && run.place === 1)} 2nd ${pct(runs, (run) => run.finished && run.place === 2)} 3rd ${pct(runs, (run) => run.finished && run.place === 3)} done ${pct(runs, (run) => run.finished)}  points ${mean(runs, (run) => run.score).toFixed(0).padStart(5)}  chain ${mean(runs, (run) => run.chain).toFixed(1)}  at 2/3 within 1 s ${pct(runs, (run) => run.close < 1)}, at the line ${pct(runs, (run) => run.near < 1)}, places changed ${mean(runs, (run) => run.passes).toFixed(1)}, in the last third ${mean(runs, (run) => run.late).toFixed(1)}, better there than at 2/3 ${pct(runs, (run) => run.place < run.before)} worse ${pct(runs, (run) => run.place > run.before)}, somebody ahead in sight ${pct(runs, (run) => run.chase)}, within 2 s of one for over half of the last third ${pct(runs, (run) => run.company > 0.5)}`;

export const HABITS = { // a good pilot but for one thing
  'as he should': () => core.bot(0.7),
  'never stands up': () => { const fly = core.bot(0.7); return (state) => ({ ...fly(state), up: !state.flyers[0].off }); },
  'always upright': () => { const fly = core.bot(0.7); return (state) => ({ ...fly(state), up: true }); },
  'up before every gate': () => { const fly = core.bot(0.7); return (state) => { const [next] = state.next; return { ...fly(state), up: !!next && next.kind !== 'line' && next.distance < 18 }; }; },
  'up and down, a second each': () => { const fly = core.bot(0.7); return (state) => ({ ...fly(state), up: state.time < 2 || state.time % 2 < 1 }); },
  'does not steer': () => { const fly = core.bot(0.7); return (state) => ({ x: 0, y: 0, up: fly(state).up }); },
  'full up all the time': () => { const fly = core.bot(0.7); return (state) => ({ ...fly(state), y: 1 }); },
  'does what the lamp says': () => { const fly = core.bot(0.7), seen = []; return (state) => { if (!state.tick) seen.length = 0; seen.push(state.cue.want === 'up'); return { ...fly(state), up: seen.length > 30 ? seen.at(-30) : true }; }; }, // a quarter of a second late
  'half a second too early': () => core.bot(0.7, { tune: { early: 0.55, slip: 0 } }),
  'a third of a second too late': () => core.bot(0.7, { tune: { early: -0.33, slip: 0 } }),
  'stays up 8 m too long': () => core.bot(0.7, { tune: { leave: 8 } }),
  'lies down 5 m too soon': () => core.bot(0.7, { tune: { leave: -5 } }),
};
const TASKS = {
  people(seeds = 60) { for (const [name, make] of Object.entries(PEOPLE)) console.log(line(name, many(make, name === 'does nothing' ? 3 : seeds))); console.log(line('keys only, average', many(() => core.bot(0.42, { keys: true }), seeds))); console.log(line('keys only, good', many(() => core.bot(0.7, { keys: true }), seeds))); },
  habits(seeds = 40) { for (const [name, make] of Object.entries(HABITS)) console.log(line(name, many(make, seeds))); },
  button(seeds = 40) {
    for (const early of [-0.4, -0.3, -0.2, -0.1, 0, 0.1, 0.2, 0.3, 0.5, 0.8, 1.2]) console.log(line(`button ${early.toFixed(1)} s early`, many(() => core.bot(0.7, { tune: { early, slip: 0 } }), seeds)));
    for (const leave of [-6, -4, -3, -2, -1, 0, 1, 2, 4, 8, 12]) console.log(line(`off it ${leave} m behind`, many(() => core.bot(0.7, { tune: { leave } }), seeds)));
  },
  tights(seeds = 30) { // each tight place by itself: how many seconds before or after the button should go down, and where it should come up
    for (const skill of [1, 0.7]) for (const tight of way.tights) {
      const some = (tune) => { const runs = many(() => core.bot(skill, { tune: { ...tune, slip: 0 } }), seeds); return `${mean(runs, (run) => run.time).toFixed(2)}/${mean(runs, (run) => run.knocks + run.misses + run.crashes).toFixed(1)}`; };
      console.log(`${skill} ${tight.name}`.padEnd(12), [0.6, 0.3, 0.15, 0, -0.1, -0.2, -0.3, -0.4, -0.6].map((early) => `${early}: ${some({ at: { [tight.index]: early } })}`).join('  ')); console.log('      off   ', [8, 4, 0, -2, -4, -7].map((off) => `${off}: ${some({ off: { [tight.index]: off } })}`).join('  '));
    }
  },
  parts(seeds = 40) {
    for (const [name, make] of Object.entries(PEOPLE)) { if (name === 'does nothing') continue; const spent = {}, wrong = {}; many(make, 0); for (let k = 1; k <= seeds; k++) race(make(), { seed: k, watch(state) { const [mine] = state.flyers, part = way.things.find((one) => mine.s < one.to)?.name ?? 'over'; spent[part] = (spent[part] ?? 0) + core.STEP / seeds; for (const event of state.events) if (!event.car && ['knock', 'miss', 'crash', 'scrape', 'stall'].includes(event.type)) { const key = `${event.type} ${mine.gate} ${way.gates[mine.gate]?.on}`; wrong[key] = (wrong[key] ?? 0) + 1 / seeds; } } });
      console.log(name.padEnd(10), Object.entries(spent).map(([part, s]) => `${part} ${s.toFixed(1)}`).join('  ')); console.log('          ', Object.entries(wrong).sort((a, b) => b[1] - a[1]).slice(0, 9).map(([key, n]) => `${key}: ${n.toFixed(2)}`).join(', ')); }
  },
  rivals(seeds = 60) {
    const all = Array.from({ length: seeds }, (_, k) => { const state = core.create({ seed: k + 1 }); while (state.flyers.slice(1).some((one) => one.finish === null) && state.tick < 2e4) core.step(state, {}); return state.flyers; });
    core.RIVALS.forEach((one, k) => { const times = all.map((list) => list[k + 1].finish ?? 130); console.log(`${one.name.padEnd(8)} ${mean(times).toFixed(1)} s +-${spread(times).toFixed(1)}, ${Math.min(...times).toFixed(1)} to ${Math.max(...times).toFixed(1)}, first of three ${Math.round(100 * mean(times, (t, i) => 0) + 100 * mean(all.map((list) => +(list[k + 1].finish === Math.min(...list.slice(1).map((f) => f.finish ?? 999))))))}%, knocks ${mean(all, (list) => list[k + 1].knocks).toFixed(1)} misses ${mean(all, (list) => list[k + 1].misses).toFixed(1)} crashes ${mean(all, (list) => list[k + 1].crashes).toFixed(1)}`); });
    const home = all.map((list) => list.slice(1).map((one, k) => [one.finish ?? 130, core.RIVALS[k].name]).sort((a, b) => a[0] - b[0])), order = {}; for (const one of home) { const key = one.map(([, name]) => name[0]).join(''); order[key] = (order[key] ?? 0) + 1; } console.log(`home after ${[0, 1, 2].map((n) => mean(home, (one) => one[n][0]).toFixed(1)).join(', ')} s; orders ${JSON.stringify(order)}`);
  },
  order(seeds = 24) {
    for (const skill of [0.05, 0.15, 0.25, 0.35, 0.45, 0.55, 0.65, 0.75, 0.85, 0.95]) { const runs = many(() => core.bot(skill), seeds, 301), at = (n) => pct(runs, (run) => run.place === n); console.log(`skill ${skill.toFixed(2)} ${mean(runs, (run) => run.time).toFixed(1)} s  1st ${at(1)} 2nd ${at(2)} 3rd ${at(3)} 4th ${at(4)}  changes: all ${mean(runs, (run) => run.swaps.all).toFixed(1)} (${Math.min(...runs.map((run) => run.swaps.all))} at least), the three ${mean(runs, (run) => run.swaps.others).toFixed(1)}, own ${mean(runs, (run) => run.swaps.own).toFixed(1)}, first ${mean(runs, (run) => run.swaps.lead).toFixed(1)}  passes somebody ${pct(runs, (run) => run.swaps.gained > 0)}  within 2 s in the last third ${Math.round(100 * mean(runs, (run) => run.company))}%, at the line within 1 s ${pct(runs, (run) => run.near < 1)}`); }
  },
};
if (process.argv[1]?.replaceAll('\\', '/').endsWith('jet-search.mjs')) { const [, , task, n] = process.argv; if (!TASKS[task]) console.log(Object.keys(TASKS).join(', ')); else TASKS[task](n ? Number(n) : undefined); }
