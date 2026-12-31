// Pool Sniper, snooker: whole frames without the launcher's times, to see how often each kind of visitor beats the one across the table, and with what breaks.
//   node snooker-visitors.mjs LENGTH LEVEL VISITOR FROM TO FILE   plays frames FROM to TO - 1 and adds one line of JSON for each to FILE; frames that are in it already are left out
//   RIVAL='{"turn":0.0015}' before it tries another hand for the one across the table.
//   node snooker-visitors.mjs sum FILE ...                        says what is in the files, with the usual error of the share won (Wilson, 95 %)
// The visitors are the hands in play/20270204/snooker-bot.js (VISITORS); nobody real was measured. Everything here is a try-out of the game, not of the launcher.
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import * as core from '../../play/20270204/snooker-core.js';
import { answer, dice, inForm, LEVELS, shake, think, VISITORS } from '../../play/20270204/snooker-bot.js';
import { ball, playOut } from '../../play/20270204/snooker-table-data.js';
import { gather } from '../../play/20270204/pool-shots.js';

const drain = (gen) => { for (;;) { const r = gen.next(); if (r.done) return r.value; } };
// One frame. hands: whoever sits on either side. Returns the last state and some counts. log: called after each shot.
export function frame(seed, options, hands, log = null, most = 500) {
  let s = core.create({ seed, options }), rolled = 0, thought = 0, longest = 0; const visits = [[], []], left = [0, 0]; // left: how often the one at the table found a pot better than even
  while (!s.over && s.shot < most) {
    const me = s.turn, h = inForm(hands[me], s), them = hands[1 - me], luck = dice(Math.imul(seed + 11, 7919) ^ Math.imul(s.shot + 1, 104729) ^ me), t0 = performance.now(), best = drain(think(s, h, me ? VISITORS.good : them, luck)), ask = drain(answer(s, h, me ? VISITORS.good : them, best.value)); const ms = performance.now() - t0; thought += ms; longest = Math.max(longest, ms);
    if (ask) { core.step(s, { [ask]: true }); continue; }
    const p = shake(best, h, luck, s.balls); if (p.place) { const at = core.placeInD(s.balls, ...p.place); Object.assign(s.balls[0], ball(0, ...at)); }
    s.aim = p.aim; s.tip = p.tip; s.power = p.power; s.named = core.meant(s, { name: p.name ?? undefined }) ?? null; s.undo = { balls: s.balls.map((b) => ({ ...b })), on: s.on, free: s.free, inHand: s.inHand };
    const o = playOut(s.balls, p, { slice: 0.1 }), f = { ...gather(s.facts, o.log), push: null }, was = s; rolled += o.time; if (s.break === 0) visits[me].push(0); if (p.c) left[me]++; s.inHand = s.breaking = false; s = core.foresee(s, o.balls, f); if (s.points[me] > was.points[me]) visits[me][visits[me].length - 1] += s.points[me] - was.points[me]; log?.(was, p, f, s, o, ms);
  }
  return { s, rolled, thought, longest, visits, left };
}
const wilson = (k, n) => { const z = 1.96, p = k / n, d = 1 + z * z / n, m = (p + z * z / (2 * n)) / d, w = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d; return [m - w, m + w]; };
const mid = (list) => { const l = [...list].sort((a, b) => a - b); return l.length ? l[Math.floor(l.length / 2)] : 0; }, mean = (list) => list.reduce((a, b) => a + b, 0) / (list.length || 1);
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [first, ...rest] = process.argv.slice(2);
  if (first === 'sum') {
    const all = {}; for (const f of rest) if (fs.existsSync(f)) for (const l of fs.readFileSync(f, 'utf8').split('\n')) if (l) { const r = JSON.parse(l); (all[`${r.length} ${r.level} ${r.who}`] ??= new Map()).set(r.seed, r); }
    for (const [key, map] of Object.entries(all).sort()) { const r = [...map.values()], n = r.length, won = r.filter((x) => x.won).length, [a, b] = wilson(won, n); console.log(`${key.padEnd(26)} ${n} frames, won ${(100 * won / n).toFixed(0)} % (${(100 * a).toFixed(0)} to ${(100 * b).toFixed(0)}), points ${mean(r.map((x) => x.points[0])).toFixed(0)} : ${mean(r.map((x) => x.points[1])).toFixed(0)}, highest break ${mid(r.map((x) => x.high[0]))} (most ${Math.max(...r.map((x) => x.high[0]))}) : ${mid(r.map((x) => x.high[1]))} (most ${Math.max(...r.map((x) => x.high[1]))}), visits ${mean(r.map((x) => x.turns[0])).toFixed(1)}, shots ${mean(r.map((x) => x.shots)).toFixed(0)}, fouls ${mean(r.map((x) => x.fouls[0])).toFixed(1)} : ${mean(r.map((x) => x.fouls[1])).toFixed(1)}, no point in ${r.filter((x) => x.points[0] === 0).length}, about ${mid(r.map((x) => x.minutes)).toFixed(1)} min, given up by the other ${r.filter((x) => x.why === 'conceded').length}`); }
  } else {
    const [length, level, who, from, to, file] = [first, ...rest], had = new Set(fs.existsSync(file) ? fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map((l) => { const r = JSON.parse(l); return `${r.length} ${r.level} ${r.who} ${r.seed}`; }) : []);
    for (let seed = +from; seed < +to; seed++) { if (had.has(`${length} ${level} ${who} ${seed}`)) continue; const { s, rolled, thought, longest, left } = frame(seed, { length, level }, [VISITORS[who], process.env.RIVAL ? { ...LEVELS[level], ...JSON.parse(process.env.RIVAL) } : LEVELS[level]]), r = s.over;
      // minutes: the rolling as the game shows it (about three quarters of the real time), 3.4 s for the rival's setting and the launcher's way, for the visitor 8 s
      fs.appendFileSync(file, `${JSON.stringify({ length, level, who, seed, won: r?.ok ?? null, why: r?.why ?? 'long', points: s.points, high: s.high, turns: s.turns, shots: s.shot, fouls: s.fouls, left, minutes: +((0.75 * rolled + s.shot * 3.4 + s.shot * 0.45 * 6) / 60).toFixed(1), thought: Math.round(thought / Math.max(1, s.shot)), longest: Math.round(longest) })}\n`); }
  }
}
