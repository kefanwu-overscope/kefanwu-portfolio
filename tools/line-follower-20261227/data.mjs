// The numbers the tour's pictures are drawn from: node tools/line-follower-20261227/data.mjs [--check]
// Writes project-model-tour-line-data-20261227.js: five seconds of the team's recorded test run (sensors seen, both wheels' commands; its file is
// private, LINE_FOLLOWER_LOG), the course read off the team's photograph, the illustrated corner (course.mjs), the chassis' printed outline and the
// wing's section (from the CAD).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { COURSE, drive } from './course.mjs';
import { parts } from './parts.mjs';
const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../project-model-tour-line-data-20261227.js'), FROM = 13500, TO = 18500;
if (!process.env.LINE_FOLLOWER_LOG) throw new Error('LINE_FOLLOWER_LOG: the recorded test run (not in the repository)');
const rows = fs.readFileSync(process.env.LINE_FOLLOWER_LOG, 'utf8').split(/\r?\n/).map((line) => line.split(',').map(Number)).filter((r) => r.length === 17 && r.every(Number.isFinite)), log = []; let last = '';
const bits = (list) => list.reduce((n, v, i) => n | (v ? 1 << i : 0), 0), clip = (v) => Math.max(-255, Math.min(255, v));
for (const r of rows) { if (r[0] < FROM || r[0] > TO) continue; const now = [bits(r.slice(1, 15)), clip(r[15]), clip(r[16])]; if (now.join() !== last) log.push([log.length ? r[0] - FROM : 0, ...now]); last = now.join(); }
const { log: run } = drive(3.45, { lag: 0.06 }), corner = [], seen = []; last = '';
for (const q of run) { if (q.t > 2.44) break; const now = [bits([...q.bits].map(Number)), q.l, q.r]; if (now.join() !== last) seen.push([Math.round(q.t * 1000), ...now, q.phase]); last = now.join(); }
for (let t = 0; t <= 2.4401; t += 0.02) { const q = run[Math.round(t / 0.002)]; corner.push([+(q.x).toFixed(1), +(q.y - 60).toFixed(1), +q.h.toFixed(4)]); }
// (fewer points: only those a line misses by more than `by`)
const list = parts();
const table = Object.fromEntries(list.map(({ name, group }) => [name, group]));
const text = `// Written by tools/line-follower-20261227/data.mjs: what each number is, its README says.
// Recorded test run: [milliseconds, the sensors that see the tape (bit 0 the far left), left and right wheel command], each change of it.
export const LOG = Object.freeze(${JSON.stringify(log)});
// The course's middle line, millimetres in the car's frame at the start (closed), read off the team's photograph.
export const COURSE = Object.freeze(${JSON.stringify(COURSE.map(([x, y]) => [x, +(y - 60).toFixed(1)]))});
// The first sharp corner, simulated with the team's control law: the axle's place and heading every 20 ms, and [ms, sensors, left, right, step].
export const CORNER = Object.freeze(${JSON.stringify(corner)});
export const CORNER_SEEN = Object.freeze(${JSON.stringify(seen)});
export const GROUP = Object.freeze(${JSON.stringify(table)}); // the package's parts and their groups
`;
if (process.argv.includes('--check')) { if (fs.readFileSync(OUT, 'utf8').replace(/\r\n/g, '\n') !== text) throw new Error('the data differ'); } else fs.writeFileSync(OUT, text);
console.log({ log: log.length, corner: corner.length, seen: seen.length, bytes: text.length });
