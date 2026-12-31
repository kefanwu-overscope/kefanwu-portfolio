// What the car of the races does, written down for the ear: lists of what drive.set() gets, sixty a second, for motor-render.cjs.
//   node motor-runs.mjs <folder> [folder of FULL THROTTLE's modules, if not this checkout's]     -> hot-lap.json (a whole lap of HOT LAP by its own bot), race.json (a standing start among rivals in
//   FULL THROTTLE, heard from the camera behind the car), sweep.json, steady.json, moments.json (one thing at a time)
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { hearRivals } from '../../play/20270204/race-motor.js';
const [folder = 'runs', from = ''] = process.argv.slice(2), load = (file) => import(from && file.startsWith('drive') ? pathToFileURL(path.join(path.resolve(from), file)) : new URL(`../../play/20270204/${file}`, import.meta.url)), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), soft = (u) => { u = clamp(u); return u * u * (3 - 2 * u); };
fs.mkdirSync(folder, { recursive: true }); const write = (name, run) => { fs.writeFileSync(path.join(folder, `${name}.json`), JSON.stringify(run)); console.log(name, (run.frames.length / 60).toFixed(1), 's'); }, r3 = (o) => JSON.parse(JSON.stringify(o, (k, v) => (typeof v === 'number' ? +v.toFixed(5) : v)));
const COUNT = 3; // seconds before the lamps go out: the drive is switched on
const waiting = () => Array.from({ length: COUNT * 60 }, (_, k) => ({ speed: 0, push: 0, ready: soft((k / 60 - 0.45) / 1.4) }));

{ // ---- HOT LAP
  const core = await load('brake-core.js'), { G } = await load('race-core.js'), state = core.create({ seed: 3 }), bot = core.bot(1), frames = waiting(), cues = [[0.1, 'contactor']], top = 110 / 3.6 * 1.5;
  while (!state.done && frames.length < 60 * 120) { for (let i = 0; i < 2 && !state.done; i++) { core.step(state, bot(state)); for (const e of state.events) if (e.type === 'cone') cues.push([frames.length / 60, 'cone']); } frames.push(r3({ speed: state.car.speed, push: state.throttle, brake: state.braking / core.FULL, slip: { front: clamp(state.wide + 0.25 * soft((state.braking / core.FULL - 0.55) / 0.45)), rear: 0.85 * state.wide }, turn: clamp(-state.car.pull / (1.7 * G), -1, 1) })); }
  write('hot-lap', { top, fps: 60, frames, cues });
}
{ // ---- FULL THROTTLE
  const core = await load('drive-core.js'), people = await import(from ? pathToFileURL(path.join(path.resolve(from), '../../tools/play-tests/drive-people.mjs')) : '../play-tests/drive-people.mjs'), base = { react: 0.19, feel: 0.85, line: 1, firm: 2.5, bends: 0.03, nerve: 0.96, guess: 0.025, foot: 0.95, wander: 0.25, notch: 0.16, holds: 0.05, sees: 14, patient: true, rest: 0.1, catches: 2 };
  const state = core.create({ seed: 5 }), act = people.person(base)(5), frames = waiting(), cues = [[0.1, 'contactor']], top = core.TOP;
  while (!state.done && frames.length < 60 * 60) {
    for (let i = 0; i < 2 && !state.done; i++) { core.step(state, act(state)); for (const e of state.events) if (e.type === 'hit' || e.type === 'wall') cues.push([frames.length / 60, e.type === 'hit' ? 'knock' : 'scrape', { gain: 0.4 + 0.6 * (e.hard || 0.5) }]); }
    // three.js axes: x stays, z = -y; heading + 90 degrees; the camera 4.5 m behind and 1.7 m above
    const at = (c) => ({ x: c.x, y: c.z, z: -c.y, sin: Math.cos(c.heading), cos: -Math.sin(c.heading) }), c = state.cars[0], me = at(c), ear = { x: me.x - 4.5 * me.sin, y: me.y + 1.7, z: me.z - 4.5 * me.cos }, right = { x: -me.cos, z: me.sin };
    const rivals = hearRivals(state.cars.slice(1).map((o) => { const p = at(o); return { x: p.x, y: p.y, z: p.z, vx: p.sin * o.speed, vz: p.cos * o.speed, speed: o.speed, push: o.throttle }; }), ear, right, { x: me.sin * c.speed, z: me.cos * c.speed });
    frames.push(r3({ speed: c.speed, wheel: (c.motor ?? c.speed / core.TOP) * core.TOP, push: c.throttle, brake: c.brake, slip: { front: Math.max(c.lock, clamp((Math.abs(c.slipFront) - 0.11) * 6)), rear: Math.max(c.spin * 0.8, clamp((Math.abs(c.slipRear) - 0.10) * 5.5)) }, turn: clamp(c.ay / -20, -1, 1), kerb: c.under.filter((u) => u === 'kerb').length / 2, surface: { grass: c.under.filter((u) => u === 'grass').length / 2, gravel: c.under.filter((u) => u === 'gravel').length / 2 }, tow: c.tow, rivals }));
  }
  write('race', { top, fps: 60, frames, cues });
}
{ // ---- one thing at a time; top 1
  const run = (seconds, of) => Array.from({ length: Math.round(seconds * 60) }, (_, k) => r3(of(k / 60, k / 60 / seconds)));
  write('sweep', { top: 1, fps: 60, frames: [...run(14, (t, u) => ({ speed: u, push: 1 })), ...run(14, (t, u) => ({ speed: 1 - u, push: 0 }))], cues: [] });
  write('steady', { top: 1, fps: 60, frames: run(12, () => ({ speed: 1, push: 1 })), cues: [] });
  const two = (values) => run(2, () => values), list = { still: { speed: 0 }, launch: { speed: 0.12, push: 1 }, third: { speed: 0.33, push: 1 }, half: { speed: 0.55, push: 1 }, full: { speed: 1, push: 1 }, lifted: { speed: 0.6 }, liftedFast: { speed: 0.95 }, brakedFast: { speed: 0.9, brake: 1 }, brakedSlow: { speed: 0.35, brake: 0.8 }, slideFront: { speed: 0.55, push: 0.3, slip: { front: 1 } }, slideRear: { speed: 0.55, push: 0.8, slip: { rear: 1 } }, kerb: { speed: 0.7, push: 1, kerb: 1 }, grass: { speed: 0.5, push: 0.6, surface: 'grass' }, gravel: { speed: 0.4, push: 0.3, surface: 'gravel' }, air: { speed: 0.9, push: 1, air: true }, tow: { speed: 0.95, push: 1, tow: 1 }, all: { speed: 1, push: 1, brake: 1, slip: 1, kerb: 1, surface: 'gravel', rivals: [{ near: 1, side: -1, speed: 1 }, { near: 1, side: 1, speed: 1 }] } };
  const pass = run(4, (t) => { const d = 24 - 12 * t, far = Math.hypot(d, 2.5); return { speed: 0.7, push: 0.8, rivals: [{ near: 1 / (1 + (far / 5.5) ** 1.6), side: 2.5 / Math.max(2, far), speed: 0.85, push: 1, bend: d > 0 ? 1.015 : 0.985 }] }; });
  write('moments', { top: 1, fps: 60, names: [...Object.keys(list), 'pass'], frames: [...Object.values(list).flatMap(two), ...pass], cues: [] });
  const words = ['contactor', 'cone', 'stone', 'knock', 'scrape', 'pass']; write('words', { top: 1, fps: 60, names: words, frames: run(words.length * 1.5, () => ({ rest: true })), cues: words.map((word, k) => [k * 1.5 + 0.2, word]) });
}
