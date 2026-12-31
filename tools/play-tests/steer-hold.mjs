// A player made of numbers with two arrow keys, to try how well a car can be held in its lane: the same person for CONE RUSH and FULL THROTTLE and for any version of them. He sees everything 0.22 s late (10 % to
// and fro), presses no key for less than 60 ms, and every press is 10 % longer or shorter than he means. He turns as his line bends and so that he is back on it in `look` seconds, and knows about how quickly
// the wheel answers his keys (tau) and comes back (home). These, and how exact he is, are what one learns by practice: tried on some runs, then told on others.
//   node tools/play-tests/steer-hold.mjs [cone|full|both] [folder with the modules, for another version] [live: keys read once a picture; or a feel: soft, quick, {"home":0.2}]
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const STEP = 1 / 120, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), turned = (d) => Math.atan2(Math.sin(d), Math.cos(d)), mean = (l) => l.reduce((a, b) => a + b, 0) / l.length;
const chance = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// at(x, y, heading, ahead): how he stands to his line there: { off (m, plus left), wrong (rad), bend (1/m, `ahead` metres on) }; most: m/s^2 the car turns with at its limit. Turning is plus to the left; a key is plus to the right.
export function fingers(seed, { look, tau, home, exact }) {
  const luck = chance(seed * 7919 + 13), late = Math.round(0.22 * (0.9 + 0.2 * luck()) / STEP), past = []; let key = 0, wait = 0, w = 0, slip = 1; const were = [];
  return (car, at, most) => {
    past.push([car.x, car.y, car.heading, car.turn, car.speed]); were.push(w); if (past.length > late + 1) { past.shift(); were.shift(); }
    const [x, y, heading, turn, speed] = past[0], v = Math.max(4, speed), full = most(v) / v, off = clamp(turn / full - were[0], -0.5, 0.5) * 0.5; let X = x, Y = y, H = heading; for (let i = 0; i < were.length; i += 3) { H += clamp(were[i] + off, -1, 1) * full * STEP * 3; X += Math.cos(H) * v * STEP * 3; Y += Math.sin(H) * v * STEP * 3; }
    const { off: aside, wrong, bend } = at(X, Y, H, 0.10 * v), far = Math.max(5, v * look), wants = clamp((bend - 2 * clamp(aside, -3, 3) / far / far - 2 * clamp(wrong, -0.6, 0.6) / far) * v / full, -1, 1), now = w + off;
    wait -= STEP; if (wait <= 0) { const need = wants - now, next = Math.abs(wants) < exact && Math.abs(now) < exact ? 0 : Math.abs(need) <= exact ? key : need > 0 ? (wants > 0 ? 1 : 0) : wants < 0 ? -1 : 0; if (next !== key) { key = next; slip = 1 + 0.2 * (luck() - 0.5); wait = 0.06 * (1 + 0.2 * luck()) + (key ? 0 : -0.02); } }
    w += (key - w) * (1 - Math.exp(-STEP / (key ? tau : home) * slip)); return -key;
  };
}
const pictures = (coarse) => { let kept = 0, n = 0; return (key) => (coarse ? (n++ % 2 === 0 ? (kept = key) : kept) : key); };
export async function versions(folder) { const get = (name) => import(pathToFileURL(resolve(folder, name)).href), [S, D, T, C] = await Promise.all(['steering-core.js', 'drive-core.js', 'drive-track.js', 'drive-car.js'].map(get)); return { S, D, T, C }; }
export function cone({ S }, seed, habit, { play, coarse, feel } = {}) {
  const { route } = S.course(), state = S.create({ seed, options: play ? { play } : {} }), hand = fingers(seed, habit), seen = pictures(coarse); let s0 = null, sum = 0, n = 0;
  while (!S.result(state)) { const { car } = state, key = seen(hand(car, (x, y, h, ahead) => { const [s, off] = route.find(x, y, s0, 14); return { off, wrong: turned(h - route.at(s).heading), bend: route.at(s + ahead).bend }; }, (v) => S.gripAt(v))), [s, off] = route.find(car.x, car.y, s0, 14); s0 = s; S.step(state, { key, feel }); if (state.time > 2) { sum += off * off; n++; } }
  const r = S.result(state); return { off: Math.sqrt(sum / n), cones: r.cones, missed: r.missed, time: r.total, ok: r.ok };
}
export function full({ D, T, C }, seed, habit, { coarse, feel, nerve = 0.86 } = {}) {
  const way = T.road(), state = D.create({ seed, options: { mode: 'time' } }), hand = fingers(seed, habit), seen = pictures(coarse), pace = C.paceOf(way, nerve, 0.6), HALF = T.HALF; let sum = 0, n = 0, grass = 0, slid = 0, foot = 1;
  while (!state.done && state.time < 200) {
    const car = state.cars[0], line = (s) => T.read(way, way.line, s) * 0.8, key = seen(hand({ x: car.x, y: car.y, heading: car.heading, turn: car.turn, speed: car.speed }, (x, y, h, ahead) => { let s = car.s; for (let k = 0; k < 3; k++) { const p = T.placeAt(way, s, line(s)), a = T.headingAt(way, s); s += (x - p.x) * Math.cos(a) + (y - p.y) * Math.sin(a); } const p = T.placeAt(way, s, line(s)), a = T.headingAt(way, s); return { off: (y - p.y) * Math.cos(a) - (x - p.x) * Math.sin(a), wrong: turned(h - a) - (line(s + 1) - line(s - 1)) / 2, bend: T.read(way, way.lineBend, s + ahead) }; }, (v) => C.pullAt(v))), v = car.speed, goal = T.read(way, pace, car.s + v * 0.45); if (state.tick % 14 === 0) foot = v > goal + 1.2 ? -1 : v < goal - 0.4 && Math.abs(car.slide) < 0.18 ? 1 : 0;
    D.step(state, { key, feel, throttle: foot > 0 ? 1 : 0, brake: foot < 0 ? 1 : 0, soft: true }); if (state.time > 3) { const off = car.across - line(car.s); sum += Math.min(36, off * off); n++; if (Math.abs(car.across) > HALF + 0.75) grass += STEP; slid = Math.max(slid, Math.abs(car.slide)); }
  }
  const r = D.result(state); return { off: Math.sqrt(sum / n), grass, slid, time: state.time, best: r?.best ?? NaN, ok: !!r?.finished };
}
export const HABITS = []; for (const look of [0.5, 0.7, 0.9, 1.2]) for (const tau of [0.10, 0.17, 0.27]) for (const home of [0.07, 0.14, 0.25]) for (const exact of [0.10, 0.20]) HABITS.push({ look, tau, home, exact });
const seeds = (from, many) => Array.from({ length: many }, (_, k) => from + k), show = (runs) => Object.keys(runs[0]).map((k) => `${k} ${typeof runs[0][k] === 'boolean' ? `${runs.filter((r) => r[k]).length}/${runs.length}` : mean(runs.map((r) => r[k] ?? NaN)).toFixed(2)}`).join('  ');
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , what = 'both', folder = 'play/20270204', live] = process.argv, V = await versions(folder), coarse = live === 'live', feel = live?.startsWith('{') ? { out: 0.20, ease: 0.12, home: 0.12, over: 0.10, most: 1, curve: 1.2, ...JSON.parse(live) } : live;
  const learn = (run, cost) => { const tried = HABITS.map((habit) => ({ habit, at: mean(seeds(1, 3).map((s) => cost(run(V, s, habit, { coarse, feel })))) })).sort((a, b) => a.at - b.at); return { best: tried[0].habit, middle: tried[Math.floor(tried.length / 2)].at, quarter: tried[Math.floor(tried.length / 4)].at, at: tried[0].at }; };
  if (what !== 'full') { const how = learn(cone, (r) => r.time); console.log('CONE RUSH, the best practice', JSON.stringify(how)); for (const play of [undefined, 1, 5, 10]) console.log(`  free play ${play ?? 'as in the game'}:`, show(seeds(11, 20).map((s) => cone(V, s, how.best, { play, coarse, feel })))); }
  if (what !== 'cone') { const how = learn(full, (r) => (r.ok ? 0 : 200) + r.time + 3 * r.grass + 20 * r.off); console.log('FULL THROTTLE, the best practice', JSON.stringify(how)); for (const nerve of [0.75, 0.86, 0.95]) console.log(`  corners at ${nerve}:`, show(seeds(11, 20).map((s) => full(V, s, how.best, { coarse, feel, nerve })))); }
}
