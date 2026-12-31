// How the walking feels, in numbers: node tools/studio-play-20270119/walk-measure.mjs [layout.json]
// The visitors walk by hand through the hall with a pair of human flaws each: they see everything late and aim badly. Nothing here is measured on people.
import { readFileSync } from 'node:fs';
import * as W from '../../play/20270203/walk/walk-core.js';
import { readHall } from '../../play/20270203/walk/walk-hall.js';
const hall = readHall(JSON.parse(readFileSync(process.argv[2] || new URL('./hall/layout.json', import.meta.url), 'utf8'))), { STEP } = W;
let seed = 1; const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647, at = (list, p) => [...list].sort((a, b) => a - b)[Math.floor(p * (list.length - 1))], row = (name, list, unit = '') => console.log(`  ${name.padEnd(34)} least ${at(list, 0).toFixed(2)}  middle ${at(list, 0.5).toFixed(2)}  nine of ten under ${at(list, 0.9).toFixed(2)}  most ${at(list, 1).toFixed(2)} ${unit}`);

console.log('Going by itself, from 2,000 places with any view, to all machines'); const times = [], long = [], speed = [], turning = [], think = [];
for (let n = 0; n < 2000; n++) { const s = W.create({ hall }), { x0, x1, y0, y1 } = hall.box; let x, y; do { x = x0 + chance() * (x1 - x0); y = y0 + chance() * (y1 - y0); } while (!W.isFree(hall, x, y)); Object.assign(s, { x, y, yaw: 6.283 * chance() - 3.14 }); const from = performance.now(); if (!W.go(s, hall, hall.places[n % hall.places.length].id) || !s.trip) continue; think.push(performance.now() - from); const f = s.trip.frames; let v = 0, w = 0; for (let i = 1; i < f.length; i++) { v = Math.max(v, Math.hypot(f[i][0] - f[i - 1][0], f[i][1] - f[i - 1][1]) / STEP); w = Math.max(w, Math.abs(f[i][3] - f[i - 1][3]) / STEP * 57.3); } times.push(s.trip.seconds); long.push(s.trip.long); speed.push(v); turning.push(w); }
row('time', times, 's'); row('way', long, 'm'); row('fastest on it', speed, 'm/s'); row('fastest turn', turning, 'degrees/s'); row('to work it out', think, 'ms');

// A visitor by hand: looks at a point of the way 1.6 m ahead as it was `late` seconds ago, off by up to `aim`, turns at most `quick`, runs or not, and lets go of the key while the turn is large.
function byHand({ late, aim, quick, run, brave }, place) {
  const s = W.create({ hall }), spot = W.spotOf(hall, place), seen = []; let touched = 0, off = 0;
  for (let i = 0; i < 60 / STEP; i++) {
    if (Math.hypot(s.x - spot.x, s.y - spot.y) < 0.5) return { seconds: i * STEP, touched: touched * STEP };
    if (i % 12 === 0) { const way = W.findPath(hall, s.x, s.y, spot.x, spot.y); let left = 1.6, p = way[0]; for (const q of way.slice(1)) { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d >= left) { p = [p[0] + (q[0] - p[0]) * left / d, p[1] + (q[1] - p[1]) * left / d]; break; } left -= d; p = q; } if (i % 60 === 0) off = (chance() * 2 - 1) * aim; seen.push([i, p]); }
    const goal = seen.filter(([k]) => k <= i - late / STEP).at(-1)?.[1]; if (!goal) { W.step(s, null, hall); continue; }
    const need = W.wrap(W.heading(goal[0] - s.x, goal[1] - s.y) + off - s.yaw); W.look(s, Math.sign(need) * Math.min(Math.abs(need) * 0.12, quick * STEP), 0); W.step(s, { forward: Math.abs(need) < brave ? 1 : 0, fast: run ? 1 : 0 }, hall); if (W.room(hall, s.x, s.y) < W.BODY + 0.002) touched++;
  }
  return { seconds: 60, touched: touched * STEP };
}
const people = { 'plays games, runs': { late: 0.2, aim: 0.05, quick: 4.5, run: true, brave: 1.4 }, 'plays games, walks': { late: 0.2, aim: 0.05, quick: 4.5, run: false, brave: 1.4 }, 'now and then': { late: 0.35, aim: 0.18, quick: 2.4, run: false, brave: 0.8 }, 'never did': { late: 0.6, aim: 0.35, quick: 1.4, run: false, brave: 0.45 } };
console.log('\nBy hand, from the entrance to every machine, five times each'); for (const [name, flaws] of Object.entries(people)) { const all = hall.places.flatMap((place) => Array.from({ length: 5 }, () => byHand(flaws, place))); row(name, all.map((r) => r.seconds), 's'); console.log(`  ${''.padEnd(34)} ${(all.filter((r) => r.seconds < 60).length / all.length * 100).toFixed(0)} % arrive, touching something ${(all.reduce((t, r) => t + r.touched, 0) / all.reduce((t, r) => t + r.seconds, 0) * 100).toFixed(1)} % of the time`); }
const s = W.create({ hall }), ground = { ...hall, solids: [], steps: [] }; let up = 0; while (Math.hypot(s.vx, s.vy) < 0.9 * W.WALK) { W.step(s, { forward: 1 }, ground); up++; } for (let i = 0; i < 120; i++) W.step(s, { forward: 1 }, ground); const y = s.y; let down = 0; do { W.step(s, null, ground); down++; } while (s.vy); console.log(`\nStart: nine tenths of ${W.WALK} m/s after ${(up * STEP).toFixed(2)} s. Stop: ${(s.y - y).toFixed(2)} m, ${(down * STEP).toFixed(2)} s. Looking: in the next picture.`);
const t0 = performance.now(); for (let i = 0; i < 120000; i++) W.step(s, { forward: 1, side: Math.sin(i / 90), fast: 1 }, hall); console.log(`A step takes ${((performance.now() - t0) / 120).toFixed(1)} microseconds here.`);
