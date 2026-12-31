// How the steering of CONE RUSH and FULL THROTTLE answers, in numbers: a car on a flat straight at a held speed, a true key pressed somewhere between two pictures. The table in tools/studio-play-20270119/race-hand.md.
//   node tools/play-tests/steer-feel.mjs [soft | normal | quick]
import { pathToFileURL } from 'node:url';
import * as S from '../../play/20270204/steering-core.js';
import { STEP } from '../../play/20270204/race-core.js';
import { moveCar, newCar } from '../../play/20270204/drive-car.js';
import { createKeys } from '../../play/20270204/race-hand.js';

const DEG = Math.PI / 180, n = 2000, zero = new Float64Array(n + 1), FLAT = { n, step: 1, length: n, x: Float64Array.from(zero, (_, i) => i), y: zero, z: zero, heading: zero, bend: zero, slope: zero, arch: zero, bank: zero, room: [zero, zero], kerbs: [], beds: [], line: zero, lineBend: zero };
const mean = (l) => l.reduce((a, b) => a + b, 0) / l.length, last = (l) => l.at(-1);
// The two cars: step(input) gives { h: heading, r: how fast it turns, w: the front wheels }, all plus to the right. km: what the dial says (CONE RUSH is drawn 1.5 times its size).
export const CARS = {
  full: (km) => { const v = km / 3.6, car = newCar(1000, 0, v, FLAT); return (input) => { moveCar(car, FLAT, { ...input, throttle: 0, brake: 0 }); car.speed = v; car.x = car.s = 1000; car.y = car.across = 0; return { h: -car.heading, r: -car.turn, w: -car.wheels }; }; },
  cone: (km, play = 1) => { const v = 1.5 * km / 3.6, state = S.create({ seed: 1, options: { play } }), { car } = state, from = car.heading; state.phases = state.phases.map(() => 0); state.s = 0; car.speed = v; return (input) => { S.steerBy(state, input); S.roll(car, -state.road, 0, STEP, 0); car.speed = v; return { h: from - car.heading, r: -car.turn, w: state.road }; }; },
};
// held(t): -1, 0 or 1, the key at the time t (s). The clock of the pictures starts at `phase`; a second has `rate` of them.
export function trace(step, held, seconds, { phase = 0, rate = 60, feel } = {}) {
  const hear = {}, down = new Set(), keys = createKeys({ on: (what, f) => { hear[what] = f; return () => {}; }, axis: (_, [code]) => (down.has(code) ? 1 : 0) }, { L: -1, R: 1 }), name = (way) => (way > 0 ? 'R' : 'L'), out = []; let was = 0, left = 0, seen = phase - 1 / rate;
  for (let f = 0; f / rate < seconds; f++) {
    const now = f / rate + phase; for (let u = seen; u < now; u += 1e-4) { const way = held(u); if (way !== was) { if (was) { down.delete(name(was)); hear.keyup(name(was), u * 1000); } if (way) { down.add(name(way)); hear.key(name(way), u * 1000); } was = way; } } seen = now;
    keys.frame(now * 1000, 1 / rate); for (left += 1 / rate; left > STEP - 1e-9; left -= STEP) out.push({ t: now, ...step({ ...keys.take(STEP), feel }) });
  }
  return out;
}
const PHASES = [0.1, 0.3, 0.5, 0.7, 0.9].map((p) => p / 60);
export function measure(make, { feel, rate = 60 } = {}) {
  const at = (list, of) => (list.find(of)?.t ?? NaN) * 1000, each = (held, seconds, of) => PHASES.map((phase) => of(trace(make(), held, seconds, { phase, rate, feel }))), got = {}, put = (name, list) => { got[name] = mean(list); };
  const steady = last(trace(make(), (t) => (t >= 0 ? 1 : 0), 2, { feel })).r, on = (t) => (t >= 0 ? 1 : 0); got.steady = steady / DEG;
  put('first', each(on, 0.5, (l) => at(l, (o) => o.r > DEG))); put('most63', each(on, 2, (l) => at(l, (o) => o.r > 0.63 * steady))); put('most90', each(on, 2, (l) => at(l, (o) => o.r > 0.9 * steady))); put('over', each(on, 2, (l) => 100 * (Math.max(...l.map((o) => o.r)) / steady - 1)));
  // taps: a hand's own 10 % to and fro is not in it, only what the machine adds
  got.taps = [60, 100, 200].map((ms) => { const all = [...PHASES, 0.2 / 60, 0.6 / 60].map((phase) => last(trace(make(), (t) => (t >= 0 && t < ms / 1000 ? 1 : 0), 1.6, { phase, rate, feel })).h / DEG); return { ms, turns: mean(all), apart: 100 * (Math.max(...all) - Math.min(...all)) / 2 / mean(all) }; });
  put('across', each((t) => (t < 0 ? 0 : t < 1 ? -1 : 1), 2.2, (l) => at(l, (o) => o.t > 1 && o.r > 0.9 * steady) - 1000)); put('straight', each((t) => (t >= 0 && t < 1 ? 1 : 0), 2.2, (l) => (l.findLast((o) => o.t > 1 && Math.abs(o.r) > 0.1 * steady)?.t - 1) * 1000)); put('swing', each((t) => (t >= 0 && t < 1 ? 1 : 0), 2.2, (l) => 100 * -Math.min(0, ...l.filter((o) => o.t > 1).map((o) => o.r)) / steady)); return got;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const feel = process.argv[2] || 'normal', f = (x, d = 0) => x.toFixed(d); console.log(`${feel} | km/h | first turn, ms | 63 % | 90 % | past it | held, deg/s | taps of 60 / 100 / 200 ms, deg | apart | from left to right, ms | straight again | swing`);
  for (const [name, car, ...more] of [['FULL THROTTLE', 'full'], ['CONE RUSH, 1 deg', 'cone', 1], ['CONE RUSH, 5 deg', 'cone', 5], ['CONE RUSH, 10 deg', 'cone', 10]]) for (const km of [40, 70, 100]) { const m = measure(() => CARS[car](km, ...more), { feel }); console.log([name, km, f(m.first), f(m.most63), f(m.most90), `${f(m.over)} %`, f(m.steady), m.taps.map((one) => f(one.turns, 1)).join(' / '), m.taps.map((one) => f(one.apart, 1)).join(' / ') + ' %', f(m.across), f(m.straight), `${f(m.swing)} %`].join(' | ')); }
}
