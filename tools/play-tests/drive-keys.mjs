// Strangers with four arrow keys for FULL THROTTLE: a key is down or up, nothing between. They see the picture 0.22 s late, look at the road ahead, guess how fast the corner goes and are wrong about it,
// and hold the up arrow as people do. The same code drives the rules (this file by itself, drive-core.test.mjs) and the real page with real key events (drive-keys.cjs). They are no persons.
//   node tools/play-tests/drive-keys.mjs [race | time] [runs] [names]
import { create, result, step } from '../../play/20270203/drive-core.js';
import { paceOf, pullAt } from '../../play/20270203/drive-car.js';
import { HALF, headingAt, placeAt, read, road, thingAt } from '../../play/20270203/drive-track.js';

const turned = (a) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const rng = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
// looks: s ahead; beat: s between two decisions of the steering hand; gain: from, to, how wrong the feeling for the car is; noise: from press to press; swing: how much of the coming turn is felt in time; line: 0 the road's middle, 1 the driving line
// foot: 'held' the up arrow never comes up and nothing else is pressed, 'drives' lifts and brakes for corners, up again as soon as the car is slow enough, whatever the wheels do; 'waits': the same, but not while the hand steers hard for longer than 0.35 s
// fears: s ahead in which he sees himself off the road and lifts
// nerve, stops: share of the car's grip he goes for in a corner and under the brake; late: s, how early or late he is at each corner, at random; guess: share, how wrong about its speed; sees: rad of slide at which he lifts; behind: m at which he lifts for a car in front of him
export const KEYS = Object.freeze({
  heldFirst: { who: 'never lifts, first time', looks: 1.0, beat: 0.30, gain: [0.7, 1.4], noise: 0.25, swing: 0, line: 0, foot: 'held' },
  held: { who: 'never lifts', looks: 0.95, beat: 0.26, gain: [0.8, 1.25], noise: 0.15, swing: 0.10, line: 0.5, foot: 'held' },
  first: { who: 'beginner', react: 0.28, looks: 1.0, beat: 0.30, gain: [0.7, 1.4], noise: 0.25, swing: 0, line: 0.2, foot: 'drives', nerve: 0.62, stops: 0.42, late: 0.30, guess: 0.14, early: [0.36], fears: 0.15, sees: 0.45 },
  some: { who: 'average, foot down again at once', looks: 0.95, beat: 0.26, gain: [0.8, 1.25], noise: 0.15, swing: 0.10, line: 0.6, foot: 'drives', nerve: 0.72, stops: 0.55, late: 0.20, guess: 0.08, early: [0.28], fears: 0.35, sees: 0.3 },
  waits: { who: 'average, waits in the corner', looks: 0.95, beat: 0.26, gain: [0.8, 1.25], noise: 0.15, swing: 0.10, line: 0.6, foot: 'waits', nerve: 0.72, stops: 0.55, late: 0.20, guess: 0.08, early: [0.28], fears: 0.35, sees: 0.3 },
  good: { who: 'good', react: 0.20, looks: 0.80, beat: 0.18, gain: [0.92, 1.12], noise: 0.08, swing: 0.20, line: 0.75, foot: 'drives', nerve: 0.80, stops: 0.65, late: 0.05, guess: 0.025, early: [0.28], fears: 0.2, sees: 0.3, behind: 5 },
});
export function keysOf(name, seed = 1) {
  const k = { react: 0.22, ...(typeof name === 'string' ? KEYS[name] : name) }, luck = rng(seed * 517 + 3), feet = rng(seed * 91 + 1), delay = k.react * (0.9 + 0.2 * luck()), gain = k.gain[0] + (k.gain[1] - k.gain[0]) * luck(), way = road(), errs = new Map(), past = []; const pace = k.nerve ? paceOf(way, k.nerve, k.stops) : null;
  let key = 0, off = 0, next = 0, last = null, foot = 1, step = 0, held = 0, was = 0, aside = 0;
  // t: s; car: { x, y, heading, speed, slide, s, across }; others: the same of the cars near by. Gives back { key: -1 left, 0, 1 right; up, down }
  return (t, car, others = []) => {
    past.push([t, car.x, car.y, car.heading, car.speed, car.slide || 0, car.s, car.across]); while (past.length > 1 && past[1][0] <= t - delay) past.shift(); const [pt, x, y, h, v, slide, s, side] = past[0], dt = t - was; was = t;
    // ---- the steering hand: how far beside the road ahead he points, and a press as long as he thinks it takes
    if (t >= next) {
      const far = Math.max(7, v * k.looks), at = car.s + far; /* (he knows how far he will have come) */ let place = read(way, way.line, at) * k.line, want = 0;
      for (const o of others) { const d = o.s - s, slower = v - o.speed; if (d > 2 && d < 9 + 1.6 * Math.max(0, slower) && Math.abs(o.across - car.across) < 2 && slower > -1) { want = (o.across > 0 ? -1 : 1) * 2.4 + o.across - place; } else if (d > -4.5 && d <= 2 && Math.abs(o.across - place) < 2.2) want = Math.sign(car.across - o.across) * 2.4 + o.across - place; }
      aside += (want - aside) * 0.5; place = clamp(place + aside, -3.1, 3.1);
      const p = placeAt(way, at, place), to = turned(Math.atan2(p.y - y, p.x - x) - h); let b = to; if (k.swing && last) b += clamp((to - last[0]) / Math.max(0.05, pt - last[1]), -1, 1) * k.swing; last = [to, pt];
      const u = Math.max(5, v), d = gain * (2 * u * Math.sin(clamp(b, -1.2, 1.2)) / far) / (pullAt(u) / u) * (1 + k.noise * (luck() * 2 - 1)), a = Math.abs(d);
      if (a * k.beat < 0.045) { key = 0; off = t; next = t + 0.06; } else { key = d > 0 ? -1 : 1; const beat = k.beat * (0.9 + 0.2 * luck()); off = a > 0.85 ? t + beat + 0.02 : t + Math.max(0.06, a * beat); next = t + beat; }
    }
    const steers = t < off ? key : 0; held = steers ? Math.min(1.2, held + dt) : Math.max(0, held - dt * 2.5);
    // ---- the foot
    if (k.foot === 'held') return { key: steers, up: true, down: false };
    if (t >= step) {
      step = t + 0.10 + 0.05 * feet(); const id = Math.floor(s / way.length) * 100 + thingAt(way, s + v * 0.8).index; if (!errs.has(id)) errs.set(id, [feet() * 2 - 1, feet() * 2 - 1]); const [late, wrong] = errs.get(id);
      let goal = Infinity; for (const d of k.early) goal = Math.min(goal, read(way, pace, s + v * Math.max(0, delay + d - k.late * late)) * (1 + k.guess * wrong)); for (const o of others) { const d = o.s - s; if (d > 3 && d < (k.behind ?? 7) + Math.max(0, v - o.speed) * (k.behind ?? 7) * 0.12 && Math.abs(o.across - car.across) < 1.7) goal = Math.min(goal, o.speed + 0.8); }
      const slides = Math.abs(slide), wide = v > 6 && Math.abs(side + k.fears * v * Math.sin(h - headingAt(way, s))) > HALF + 0.3; foot = v > goal + (foot < 0 ? 0.2 : 1.2) ? -1 : slides > k.sees || wide ? 0 : v < goal - 0.4 ? 1 : foot > 0 && v < goal + 0.6 ? 1 : 0;
    }
    const up = foot > 0 && !(k.foot === 'waits' && held > 0.35); return { key: steers, up, down: foot < 0 };
  };
}
// Counts what the car does under somebody's keys, the same way for the rules and for the page: see(state) after every step (or picture). turned: how often it came to stand more than a quarter turn against the road, or slid sideways at speed,
// by where that began: on the road, on the grass, after the barrier, after a car; off: s with the car's middle on the grass
export function count() {
  const got = { turned: 0, road: 0, grass: 0, barrier: 0, car: 0, off: 0, walls: 0, back: 0 }, way = road(); let was = 0, wall = -9, touch = -9, green = -9, round = false;
  return { got, see(state) {
    const c = state.cars[0], t = state.time, dt = t - was; was = t; for (const e of state.events) { if (e.type === 'wall') { wall = t; got.walls++; } if (e.type === 'hit') touch = t; if (e.type === 'back') got.back++; } if (t <= 2) return; if (c.knock > 2) wall = t; if (Math.abs(c.across) > HALF + 0.75) { got.off += dt; green = t; }
    const off = Math.abs(turned(c.heading - headingAt(way, c.s))); if (!(round ? off < 0.7 : off > 1.57 || (Math.abs(c.slide) > 0.9 && Math.hypot(c.speed, c.side) > 6 && t - wall > 1.5))) return;
    round = !round; if (round) { got.turned++; got[t - wall < 1.5 ? 'barrier' : t - touch < 1.2 ? 'car' : t - green < 1 ? 'grass' : 'road']++; }
  } };
}
// A race (or three laps alone) in the rules, with nobody's screen
export function race(name, seed = 1, mode = 'race') {
  const state = create({ seed, options: { mode } }), keys = keysOf(name, seed), tally = count(); while (!state.done) { const k = keys(state.time, state.cars[0], state.cars.slice(1).filter((o) => !(o.ghost > 0))); step(state, { key: k.key, throttle: k.up ? 1 : 0, brake: k.down ? 1 : 0, soft: true }); tally.see(state); }
  const r = result(state); return { ...tally.got, home: r.finished, place: r.place, best: r.best, time: state.time, laps: state.cars[0].s / road().length };
}
export function line(name, runs) { const mean = (k) => (runs.reduce((sum, r) => sum + r[k], 0) / runs.length).toFixed(1); return `${name.padEnd(10)} home ${runs.filter((r) => r.home).length}/${runs.length}  places ${runs.map((r) => (r.home ? r.place ?? '-' : 'x')).join('')}  turned round ${mean('turned')} (road ${mean('road')}, grass ${mean('grass')}, barrier ${mean('barrier')}, car ${mean('car')})  on the grass ${mean('off')} s  barrier ${mean('walls')}  ${mean('time')} s  best lap ${Math.min(...runs.map((r) => r.best ?? 999)).toFixed(1)}`; }
if (globalThis.process?.argv?.[1]?.replace(/\\/g, '/').endsWith('/drive-keys.mjs')) { // (by itself, and not in a page)
  const [, , mode = 'race', runs = 8, ...names] = process.argv; for (const name of names.length ? names : Object.keys(KEYS)) console.log(line(name, Array.from({ length: +runs }, (_, i) => race(name, i + 1, mode))));
}
