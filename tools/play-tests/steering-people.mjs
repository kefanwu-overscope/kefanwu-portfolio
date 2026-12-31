// The table of simulated drivers in tools/studio-play-20270119/steering.md, worked out again: how CONE RUSH treats a newcomer, a middling, a good and the best player.
//   node tools/play-tests/steering-people.mjs [runs=100] [hands=mouse,keys,thumb] [plays=game,1,5,10] [skills=0,0.4,0.75,1] [tune={"wander":0}]
// play: game (the free play changes, as in the game) or degrees that stay for the whole run. total: seconds with what cones (2 s) and missed parts (10 s) cost. The same numbers come out on every computer.
import * as S from '../../play/20270204/steering-core.js';
const given = Object.fromEntries(process.argv.slice(2).map((one) => [one.slice(0, one.indexOf('=')), one.slice(one.indexOf('=') + 1)])), list = (name, usual) => (given[name] || usual).split(',');
const COUNT = Number(given.runs || 100), NAMES = { 0: 'newcomer', 0.4: 'middling', 0.75: 'good', 1: 'best' }, tune = given.tune ? JSON.parse(given.tune) : {};
const share = (all, p) => { const sorted = [...all].sort((a, b) => a - b); return sorted[Math.round(p * (sorted.length - 1))]; };
console.log('hand  | player   | play | at the end | driven, s | cones | missed | total, s | 10 % / middle / 90 % | spread | clean | laps, s | cones by lap | km/h, top');
for (const hand of list('hands', 'mouse')) for (const skill of list('skills', '0,0.4,0.75,1').map(Number)) for (const play of list('plays', 'game,1,5,10')) {
  const runs = Array.from({ length: COUNT }, (unused, k) => { const state = S.create({ seed: k + 1, options: play === 'game' ? {} : { play: Number(play) } }), driver = S.bot(skill, { hand, tune }); let top = 0; while (!S.result(state)) { S.step(state, driver(state)); top = Math.max(top, state.car.speed); } return { ...S.result(state), top }; });
  const mean = (of) => runs.reduce((sum, run) => sum + of(run), 0) / COUNT, total = mean((run) => run.total), all = runs.map((run) => run.total), done = runs.filter((run) => run.ok), lap = (of) => [0, 1, 2].map((k) => (done.reduce((sum, run) => sum + run.laps[k][of], 0) / Math.max(1, done.length)).toFixed(1)).join(' ');
  console.log([hand.padEnd(5), (NAMES[skill] || String(skill)).padEnd(8), play.padEnd(4), `${done.length} of ${COUNT}`, mean((run) => run.time).toFixed(1), mean((run) => run.cones).toFixed(1), mean((run) => run.missed).toFixed(2), total.toFixed(1), [0.1, 0.5, 0.9].map((p) => share(all, p).toFixed(1)).join(' / '),
    Math.sqrt(mean((run) => (run.total - total) ** 2)).toFixed(1), `${(100 * mean((run) => (run.clean ? 1 : 0))).toFixed(0)} %`, lap('time'), lap('cones'), `${(3.6 * S.LAPS * S.course().length / mean((run) => run.time)).toFixed(0)}, ${(3.6 * mean((run) => run.top)).toFixed(0)}`].join(' | '));
}
