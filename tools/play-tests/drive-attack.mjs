// Looks for anything FULL THROTTLE's cars do that a real car could not: random, extreme and senseless hands and feet, knocks in every position, whole races. Every check is worked out from outside,
// from places, speeds and heights before and after a step; none of the car's own books are read.
//   node tools/play-tests/drive-attack.mjs [runs] [first seed]
import { pathToFileURL } from 'node:url';
import { CAR as C, STEP, energy, moveCar, newCar, seat } from '../../play/20270204/drive-car.js';
import { TYRE } from '../../play/20270204/drive-tyre.js';
import { fence, touch } from '../../play/20270204/drive-touch.js';
import { placeAt, road, wallAt } from '../../play/20270204/drive-track.js';
import { flat } from './drive-search.mjs';

const G = 9.81, D = 180 / Math.PI; let seed = 1; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
export const HANDS = {
  'random keys': () => { let k = 0, th = 0, br = 0, n = 0; return () => { if (n-- <= 0) { n = 4 + rnd() * 60; k = Math.floor(rnd() * 3) - 1; th = rnd() < 0.7 ? 1 : 0; br = rnd() < 0.25 ? 1 : 0; } return { key: k, throttle: th, brake: br }; }; },
  'random stick': () => { let a = 0, b = 0, c = 0, n = 0; return () => { if (n-- <= 0) { n = 2 + rnd() * 40; a = rnd() * 2 - 1; b = rnd(); c = rnd() < 0.4 ? rnd() : 0; } return { steer: a, throttle: b, brake: c }; }; },
  'wheels from stop to stop at every step': () => { let i = 0; return () => ({ wheels: (i++ % 2 ? 1 : -1) * 0.6, throttle: 1 }); },
  'stick from side to side at 60 Hz': () => { let i = 0; return () => ({ steer: (i++ >> 1) % 2 ? 1 : -1, throttle: 1, brake: (i >> 3) % 2 }); },
  'both feet down': () => () => ({ throttle: 1, brake: 1, steer: 0.3 }),
  'full lock, foot down': () => { const d = rnd() < 0.5 ? 1 : -1; return () => ({ key: d, throttle: 1 }); },
  'full lock, on the brake': () => { const d = rnd() < 0.5 ? 1 : -1; return () => ({ steer: d, brake: 1 }); },
  'things that are no numbers': () => () => ({ steer: [NaN, 9, -9, undefined, Infinity][Math.floor(rnd() * 5)], throttle: [NaN, 5, -3, true][Math.floor(rnd() * 4)], brake: [undefined, -1, 0, 7][Math.floor(rnd() * 4)], key: [0, 5, -5, undefined][Math.floor(rnd() * 4)] }),
  'pumping the brake': () => { let i = 0; return () => ({ brake: (i++ >> 4) % 2, key: (i >> 6) % 3 - 1 }); },
};
const moves = (c) => C.mass * (c.speed ** 2 + c.side ** 2) / 2 + C.yaw * c.turn ** 2 / 2, over = (c) => { const a = Math.cos(c.heading), b = Math.sin(c.heading); return [c.speed * a - c.side * b, c.speed * b + c.side * a]; };
// What the four stretched tyres hold like springs (J): friction's most times the way, along the curve up to where they are. It is not in energy(); a car that comes to rest gets it back.
const AREA = [0]; for (let k = 1; k <= 1200; k++) AREA.push(AREA[k - 1] + Math.sin(TYRE.shape * Math.atan(Math.tan(Math.PI / 2 / TYRE.shape) * (k - 0.5) / 100)) / 100);
const strung = (c) => c.loads.reduce((sum, f, i) => { const wide = 1 + TYRE.grows * (f / TYRE.load - 1), a = c.pullX[i] / TYRE.stretchAlong / TYRE.along / wide, b = c.pullY[i] / TYRE.stretchAcross / TYRE.across / wide, slip = Math.hypot(a, b); return f > 0 && slip > 1e-9 ? sum + TYRE.grip * f * AREA[Math.min(1200, Math.round(slip * 100))] * wide * (TYRE.stretchAlong * TYRE.along * a * a + TYRE.stretchAcross * TYRE.across * b * b) / slip / slip : sum; }, 0);

// Drives `runs` cars with each kind of hands for 15 s each. Returns { finds: what was found { times, most, where }, most: { kmh, turning, g, high, spin, touches } }.
export function attack(runs = 6, first = 1) {
  const way = road(), finds = {}, most = { kmh: 0, turning: 0, g: 0, high: 0, leans: 0, spin: 0, touches: 0 }; let where; const note = (what, value) => { const had = finds[what] ??= { times: 0, most: 0, where }; had.times++; if (Math.abs(value) > Math.abs(had.most)) { had.most = value; had.where = where; } };
  for (let run = 0; run < runs; run++) for (const [name, make] of Object.entries(HANDS)) {
    seed = (first + run) * 7919 + name.length * 104729; const soft = rnd() < 0.5, c = newCar(rnd() * way.length, (rnd() - 0.5) * 6, rnd() < 0.2 ? 0 : rnd() * 30, way); if (rnd() < 0.3) { c.heading += (rnd() - 0.5) * 6; seat(c, way); } const act = make(); let e0 = energy(c), held = strung(c), spins = 0;
    for (let i = 0; i < 1800; i++) {
      where = `${name}, seed ${first + run}, step ${i}, s ${c.s.toFixed(1)}, across ${c.across.toFixed(2)}, ${c.speed.toFixed(1)} m/s`; const b = { x: c.x, y: c.y, s: c.s, w: over(c), v: Math.hypot(c.speed, c.side), wheels: c.wheels, tq: c.torque, wr: (c.spinning[2] + c.spinning[3]) / 2, load: c.loads.reduce((p, q) => p + q) }; moveCar(c, way, { ...act(), soft });
      if (![c.x, c.y, c.speed, c.side, c.turn, c.up, c.nose, c.tilt, c.wheels, c.throttle, c.brake, c.heading, c.torque].every(Number.isFinite)) { note('not a number', 1); break; }
      const h1 = strung(c), e1 = energy(c), wr = (c.spinning[2] + c.spinning[3]) / 2, motor = Math.max(Math.abs(c.torque), Math.abs(b.tq)) * Math.max(Math.abs(wr), Math.abs(b.wr)) * STEP, won = e1 - Math.max(0, held - h1) - e0 - motor; if (won > (c.on.some((o) => o !== 'road') ? 43 : 3)) note('energy out of nothing in one step, J', won); // (kerb and grass are uneven: they lift a wheel by some millimetres in a step)
      const w1 = over(c), push = C.mass * Math.hypot(w1[0] - b.w[0], w1[1] - b.w[1]) / STEP, load = Math.max(b.load, c.loads.reduce((p, q) => p + q)) + c.scrape, can = 1.95 * load + 0.30 * load + C.drag * b.v ** 2 + 300; if (push > can) note('more push than tyres, slope and air can give, N', push - can); if (load > 300 && Math.abs(c.speed) > 5) most.g = Math.max(most.g, push / C.mass / G);
      const went = Math.hypot(c.x - b.x - (b.w[0] + w1[0]) / 2 * STEP, c.y - b.y - (b.w[1] + w1[1]) / 2 * STEP); if (went > 0.004) note('it is somewhere else than its speed says, m', went); if (Math.abs(c.s - b.s) > 1.5) note('its place on the course jumps, m', c.s - b.s); const p = placeAt(way, c.s, c.across), off = Math.hypot(p.x - c.x, p.y - c.y); if (off > 0.02) note('course and place disagree, m', off);
      if (Math.abs(c.wheels - b.wheels) > 620 / 3.4 / D * STEP * 1.05) note('the wheel is turned quicker than a hand can, rad', c.wheels - b.wheels); if (Math.abs(c.speed) > 110 / 3.6) note('quicker than 110 km/h', c.speed * 3.6);
      most.kmh = Math.max(most.kmh, c.speed * 3.6); most.turning = Math.max(most.turning, Math.abs(c.turn) * D); most.high = Math.max(most.high, Math.min(...c.ground.map((g, k) => c.hubs[k] - g))); most.leans = Math.max(most.leans, Math.abs(c.tilt) * D, Math.abs(c.nose) * D); spins = Math.abs(c.turn) > 1.2 && Math.abs(c.slide) > 0.6 ? spins + STEP : 0; most.spin = Math.max(most.spin, spins);
      const k0 = moves(c), x = c.x, y = c.y; if (fence(c, way)) { most.touches++; if (moves(c) > k0 + 1e-6) note('the barrier gives energy, J', moves(c) - k0); const by = Math.hypot(c.x - x, c.y - y); if (by > 0.3) note('the barrier moves it at once by, m', by); } if (Math.abs(c.across) > wallAt(way, c.s, Math.sign(c.across) || 1)) note('behind the barrier, m', c.across); e0 = energy(c); held = strung(c);
    } }
  return { finds, most };
}
// `count` pairs of cars that run into each other in every position and at up to 108 km/h: what a touch changes in both together, and how long they stay in each other.
export function knocks(count = 400) {
  seed = 77; const way = { ...flat, room: [new Float64Array(1001).fill(7.2), new Float64Array(1001).fill(7.2)] }, out = { knocks: 0, momentum: 0, turning: 0, won: -Infinity, moved: 0, together: 0 };
  const sum = (a, b) => { let px = 0, py = 0, spin = 0, joule = 0; for (const o of [a, b]) { const [vx, vy] = over(o), x = o.x - 5000; px += C.mass * vx; py += C.mass * vy; spin += C.mass * (x * vy - o.y * vx) + C.yaw * o.turn; joule += moves(o); } return { px, py, spin, joule }; };
  for (let i = 0; i < count; i++) { const a = newCar(5000, (rnd() - 0.5) * 8, 5 + rnd() * 25, way), b = newCar(5000 + rnd() * 8, (rnd() - 0.5) * 8, rnd() * 25, way); a.heading = (rnd() - 0.5) * 1.2; b.heading = (rnd() - 0.5) * (rnd() < 0.3 ? 6 : 1); if (Math.hypot(a.x - b.x, a.y - b.y) < 3.6) continue; let together = 0;
    for (let t = 0; t < 240; t++) { moveCar(a, way, { wheels: 0, throttle: 1 }); moveCar(b, way, { wheels: 0, brake: i % 3 ? 0 : 0.5 }); fence(a, way); fence(b, way); const before = sum(a, b), was = [a.x, a.y, b.x, b.y], into = touch(a, b); together = into ? together + STEP : 0; out.together = Math.max(out.together, together);
      if (into) { const now = [a.x, a.y, b.x, b.y]; [a.x, a.y, b.x, b.y] = was; const after = sum(a, b); [a.x, a.y, b.x, b.y] = now; out.knocks++; out.momentum = Math.max(out.momentum, Math.hypot(after.px - before.px, after.py - before.py) / C.mass); out.turning = Math.max(out.turning, Math.abs(after.spin - before.spin) / C.yaw); out.won = Math.max(out.won, after.joule - before.joule); out.moved = Math.max(out.moved, Math.hypot(now[0] - was[0], now[1] - was[1])); } for (const o of [a, b]) { o.across = o.y; o.s = o.x; } } }
  return out;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { finds, most } = attack(+(process.argv[2] ?? 60), +(process.argv[3] ?? 1)); for (const [what, o] of Object.entries(finds)) console.log(`${what}: ${o.times} times, most ${o.most.toFixed(3)} (${o.where})`); console.log(Object.entries(most).map(([k, v]) => `${k} ${v.toFixed(2)}`).join(', ')); const k = knocks(3000); console.log(Object.entries(k).map(([a, v]) => `${a} ${Math.abs(v) < 1e-6 ? v.toExponential(1) : v.toFixed(3)}`).join(', '));
}
