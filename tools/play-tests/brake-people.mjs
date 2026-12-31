// People at the brake play, made up for the tests and for the table in tools/studio-play-20270119/brakeSim.md: they see the striped bars and the gauge, late, and hold a key or a finger.
// late: s from seeing to doing, spread: by how much that changes from bend to bend; slack: s they leave in hand before the last moment to brake (null: they go by the bars), judge: how wrong they are about the way it takes; miss: how often they dream for `dream` s more;
// feel: they let go by the car's speed (share of the bend's, give or take), or else where the bars end; warm: they ride the brake below this many degrees over the band's lower edge, if at all; plan: the same after so many bends, for who knows the course: warmer before the first one, cool before the four that follow each other.
import { chance, scatter } from '../../play/20270204/race-core.js';

export const PEOPLE = Object.freeze({
  newcomer: { late: 0.30, spread: 0.20, slack: null, judge: 0, miss: 0.14, dream: 0.55, feel: null, warm: -25, room: 40, light: false },
  middling: { late: 0.30, spread: 0.10, slack: 0.14, judge: 0.12, miss: 0.04, dream: 0.35, feel: 0.07, warm: -12, room: 34, light: false },
  good: { late: 0.24, spread: 0.07, slack: 0.12, judge: 0.10, miss: 0, dream: 0, feel: 0.04, warm: 6, room: 26, light: true },
  best: { late: 0.18, spread: 0.035, slack: 0.06, judge: 0.05, miss: 0, dream: 0, feel: 0.02, warm: 4, room: 26, light: true, plan: { 0: 22, 7: -30, 8: -30 } },
});
// light: they have found out that a finger moved up brakes lightly, with the drive still pushing; the others warm the disc by short taps.
export function person(core, who, seed = 1) {
  const slow = core.HOLD * core.FULL + 2, p = typeof who === 'string' ? PEOPLE[who] : who, { zones } = core.field(), { corners, length } = core.road(), { STEP } = core; let on = false, wait = 0, want = false, off = null, riding = false, tap = 0, soft = false;
  return (s) => {
    const v = s.car.speed, zone = zones.findIndex((z) => s.s >= z.from - 1 && s.s < corners[z.corner].tip), z = zones[zone], mark = zone + 40 * (seed * 7 + s.lap); let wish = false; tap = Math.max(0, tap - STEP);
    if (s.done) return { hold: false };
    if (!s.counting) wish = true;
    else if (z) {
      riding = false; const c = corners[z.corner], dream = chance(mark, 3) < p.miss ? p.dream : 0, begin = p.slack === null ? z.from + dream * v : c.s - Math.max(0, v * v - c.safe * c.safe) / 2 / slow * (1 + p.judge * scatter(mark, 7)) - v * (p.late + 0.12 + p.slack - dream); soft = false;
      const enough = p.feel === null ? s.s > z.to : v - (s.braking + 2) * (p.late + 0.04) < c.safe * (1 + p.feel * scatter(mark, 5)); if (off !== mark && s.s >= begin && enough && on) off = mark; wish = s.s >= begin && off !== mark && v > c.safe;
    } else {
      let d = Infinity; for (const next of zones) { let far = next.from - s.s; if (far < 0) far += length; d = Math.min(d, far); }
      const cool = s.heat < core.BAND[0] + (p.plan ? p.plan[corners.filter((c) => c.pedal && c.tip < s.s).length] ?? p.warm : p.warm) + (riding ? 14 : 0) && d > p.room && v > 13; if (p.light) { riding = cool; wish = cool; soft = true; } else { if (cool && tap <= 0) tap = 1.2; wish = cool && tap > 0.65; soft = false; }
    }
    if (wish !== want) { want = wish; wait = Math.max(0, p.late + p.spread * scatter(mark, want ? 1 : 2)); } wait -= STEP; if (wait <= 0) on = want;
    return { hold: on, pull: soft && s.counting ? -0.72 : 0 };
  };
}
// n runs of one of them: means of what the table shows
export function crowd(core, who, n = 24, first = 1) {
  const runs = Array.from({ length: n }, (_, k) => { const s = core.create({ seed: first + k }), play = person(core, who, first + k); let hot = 0, top = 0; while (!s.done && s.tick < 30000) { core.step(s, play(s)); hot = Math.max(hot, s.heat); top = Math.max(top, s.car.speed); } return { ...core.result(s), hot, top, grades: s.grades.slice() }; });
  const round = runs.filter((r) => r.finished), mean = (list, f) => (list.length ? list.reduce((sum, r) => sum + f(r), 0) / list.length : NaN), ends = {}; for (const r of runs) ends[r.ended] = (ends[r.ended] || 0) + 1;
  return { runs, ends, round: round.length / n, off: (ends.off || 0) / n, time: mean(round, (r) => r.time), best: Math.min(...round.map((r) => r.time)), perfect: mean(round, (r) => r.perfect), most: Math.max(0, ...round.map((r) => r.perfect)), all: runs.filter((r) => r.finished && r.perfect === r.bends && r.band >= 0.9).length / n, band: mean(round, (r) => r.band), score: mean(round, (r) => r.score), hot: mean(runs, (r) => r.hot), top: Math.max(...runs.map((r) => r.top)) };
}
export const row = (name, c) => `${name.padEnd(9)} round ${(100 * c.round).toFixed(0).padStart(3)} %  off ${(100 * c.off).toFixed(0).padStart(3)} %  lap ${c.time.toFixed(1)} s (best ${c.best.toFixed(1)})  perfect ${c.perfect.toFixed(1)} (most ${c.most})  disc ${(100 * c.band).toFixed(0)} %  hottest ${c.hot.toFixed(0)}  score ${c.score.toFixed(0)}  perfect laps ${(100 * c.all).toFixed(0)} %`;
