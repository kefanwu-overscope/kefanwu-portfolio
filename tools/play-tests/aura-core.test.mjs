// The rules of HEAVY DUTY: the works can be driven round, the robot does what two steered front wheel modules and two plain rear wheels can do and nothing else, every load is heavier than the one before and behaves by itself,
// a load that leans is caught by steering under it, no way of holding keys down is hopeless and none of them wins.   node --test tools/play-tests/aura-core.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as core from '../../play/20270204/aura-core.js';
import * as works from '../../play/20270204/aura-course.js';
import * as real from '../../project-model-tour-aura-robot-20270113.js';

const root = fileURLToPath(new URL('../../', import.meta.url)), text = (path) => readFileSync(root + path, 'utf8'), near = (a, b, by, what) => assert.ok(Math.abs(a - b) <= by, `${what ?? ''} ${a} is not ${b} by ${by}`), { STEP, LOADS } = core;
const steps = (state, seconds, input, each) => { for (let t = 0; t < seconds; t += STEP) { core.step(state, typeof input === 'function' ? input(state) : input); each?.(state); if (state.done) break; } return state; };
// a robot by itself in the open yard, with load k on its deck or none
const yard = (k = -1, more) => { const s = core.create({ seed: 3, options: { clock: 999 } }); Object.assign(s, { x: -2, z: 12, h: Math.PI / 2, ...more }); s.trucks.forEach((t) => { t.held = 1e9; t.v = 0; }); if (k >= 0) { s.leg = k; s.phase = 'haul'; s.carried = LOADS[k]; } return s; };
const speed = (s) => Math.hypot(s.vx, s.vz), ahead = (s) => s.vx * Math.sin(s.h) + s.vz * Math.cos(s.h);
// how hard it may be turned with load k before the load goes, held for two seconds (m/s^2)
function bears(k) { for (let push = 1; push < 14; push += 0.25) { const s = yard(k); let lost = false; for (let t = 0; t < 2.5 && !lost; t += STEP) { s.x = 0; s.z = 12; s.vx = s.vz = 0; const had = s.leg; core.step(s, {}); s.ax = push; lost = s.events.some((e) => e.type === 'spill') || had !== s.leg; } if (lost) return push; } return 99; }

test('the files are rules only: no screen, no clock, no chance of their own, plain letters', () => {
  for (const name of ['aura-core.js', 'aura-course.js', 'aura-bot.js']) { const source = text(`play/20270204/${name}`), code = source.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, ''); assert.doesNotMatch(code, /\b(?:document|window|performance|Date|THREE|globalThis|process)\b|Math\.random/, name); assert.doesNotMatch(source, /[^\x20-\x7e\n]/, name); }
});
test('the robot keeps the sizes the site shows, and its rear wheels do not steer', () => { near(core.LONG * 1000, real.WHEELBASE, 1e-9); near(core.HALF * 2000, real.TRACK, 1e-9); near((core.A * 1000 - 257), 0, 1e-9); });
test('nothing of the game says a speed, a weight or a distance of the project', () => { for (const l of LOADS) assert.doesNotMatch(`${l.name} ${l.hint}`, /\d|lb|kg|km|mph/); });

test('every errand can be driven: a way without a wall, no step up, and room for what is carried', () => {
  let from = works.START.slice(0, 2); for (const load of LOADS) for (const [name, full] of [[load.from, false], [load.to, true]]) { const way = works.wayTo(name, ...from, full); assert.ok(way.length > 12 && way.length < 200, `${name} ${way.length}`); way.forEach(([x, z], k) => { assert.ok(works.roomAt(x, z) > 0.45, `${name} at ${x.toFixed(1)} ${z.toFixed(1)}`); if (k) assert.ok(works.ground(x, z) - works.ground(...way[k - 1]) < 0.15, 'not up the dock'); }); from = works.STATIONS[name]; }
  for (const [name, [x, z]] of Object.entries(works.STATIONS)) assert.ok(works.roomAt(x, z) > 0.9, `${name} stands free`);
});
test('one of the two doors of the workshop is always open, and a lamp warns before a door moves', () => { let last = null; for (let t = 0; t < 40; t += 0.05) { const [a, b] = works.GATES.map((g) => works.gateAt(g, t)); assert.ok(Math.min(a.shut, b.shut) === 0, `at ${t}`); if (last && a.shut > 0 && last.shut === 0) assert.ok(last.warns); last = a; } });
test('the trucks go round for ever on the floor, and never through anything', () => { works.TRUCKS.forEach((t, k) => { let last = null; for (let s = 0; s < works.roundOf(k) * 1.2; s += 0.2) { const p = works.truckAt(k, s); assert.ok(works.roomAt(p.x, p.z) > 0.5, `truck ${k} at ${p.x.toFixed(1)} ${p.z.toFixed(1)}`); if (last) near(Math.hypot(p.x - last.x, p.z - last.z), 0.2, 0.03, 'an even way'); last = p; } }); });

test('the first ten seconds: whoever only holds GO gets the first load, and without a knock', () => { for (let seed = 1; seed < 9; seed++) { const s = core.create({ seed }); steps(s, 5, { go: 1, keys: true }, (q) => { if (q.phase === 'haul') q.done = true; }); assert.equal(s.phase, 'haul', `seed ${seed}`); assert.equal(s.bumps, 0); assert.ok(s.time < 4.5, `${s.time}`); } });
test('held against a wall, GO and a key to one side bring the robot off to that side, with every load; and backwards it stands when the key is up', () => {
  for (const k of [-1, 0, 1, 2, 3, 4, 5]) for (const side of [1, -1]) for (const stop of [0, 1]) { const s = yard(k, { x: -11.5, z: 14.4, h: Math.PI / 2 }); steps(s, 1.2, { go: 0.6 }); let turned = 0, last = s.h; steps(s, 1.3, { go: 1, stop, steer: side, keys: true }, (q) => { turned -= side * Math.atan2(Math.sin(q.h - last), Math.cos(q.h - last)); last = q.h; }); assert.ok(turned > 0.7, `load ${k}, side ${side}, brake ${stop}: ${turned.toFixed(2)}`); }
  const s = yard(-1, { x: 2, z: 14.4 }); steps(s, 1, { stop: 1 }); assert.ok(ahead(s) < -1.2); steps(s, 0.5, {}); assert.ok(speed(s) < 0.25, `${speed(s)}`); const h = s.h; steps(s, 0.4, { steer: 1, keys: true }); assert.ok(s.h < h, 'right is right again');
});
test('a save counts when a hand has done it, and the arrows ask for the key that does it', () => {
  const saves = (input) => { const s = yard(1, { x: -8, z: 12.6, vx: 3 }); Object.assign(s.sway, { x: 1.06, vx: -1.8, out: 1.06 }); let n = 0; steps(s, 1.2, input, (q) => { n += q.events.filter((e) => e.type === 'link' && e.how === 'caught').length; }); return [n, s.lost]; }; assert.deepEqual(saves({ go: 0.4 }), [0, 0], 'it came back by itself'); assert.deepEqual(saves({ go: 0.4, steer: -0.6 }), [1, 0]);
  const asks = (x, z) => { const s = yard(3); Object.assign(s.sway, { x, z, out: Math.hypot(x, z) }); const r = core.rescue(s); return r && [r.side, r.way]; }; assert.deepEqual(asks(0.8, 0), [-1, 0]); assert.deepEqual(asks(-0.8, 0), [1, 0]); assert.deepEqual(asks(0, 0.8), [0, 1]); assert.deepEqual(asks(0, -0.8), [0, -1]); assert.equal(asks(0.3, 0.1), null); assert.equal(core.rescue(yard(-1)), null);
});

test('it goes, it stops, and a load makes both longer', () => {
  const run = (k) => { const s = yard(k, { x: -8, z: 12.6 }); let went = 0; steps(s, 1.2, { go: 1 }); const v = speed(s); const x = s.x; steps(s, 3, () => ({ stop: speed(s) > 0.15 ? 1 : 0 }), (q) => { went = q.x - x; }); return { v, stop: went / (v * v) }; }, list = [-1, 0, 2, 5].map(run); for (let i = 1; i < list.length; i++) { assert.ok(list[i].v < list[i - 1].v, `slower off: ${list.map((l) => l.v.toFixed(2))}`); assert.ok(list[i].stop > list[i - 1].stop * 1.02, `longer to stop: ${list.map((l) => l.stop.toFixed(3))}`); }
});
test('on the spot it turns about its rear axle: the rear wheels never go sideways', () => {
  for (const side of [1, -1]) { const s = yard(-1), h = s.h, rear = [s.x - Math.sin(h) * core.B, s.z - Math.cos(h) * core.B]; let turned = 0, last = h; steps(s, 1.5, { steer: side, keys: true }, (q) => { turned += Math.atan2(Math.sin(q.h - last), Math.cos(q.h - last)); last = q.h; }); assert.ok(-turned * side > 2, `it turns round: ${turned}`); near(s.x - Math.sin(s.h) * core.B, rear[0], 0.25); near(s.z - Math.cos(s.h) * core.B, rear[1], 0.25); }
});
test('steering right goes right; the brakes let the tail come round further', () => {
  const s = yard(-1, { x: -6, z: 12.6 }); steps(s, 0.8, { go: 1 }); const h = s.h; steps(s, 0.3, { go: 1, steer: 1, keys: true }); assert.ok(s.h < h - 0.2 && s.h > h - 1.6, `right: ${s.h - h}`);
  const turn = (input) => { const q = yard(-1, { x: -8, z: 12.6, vx: 5.4 }); let most = 0; steps(q, 0.7, { steer: 1, keys: true, ...input }, () => { const f = ahead(q) / Math.max(0.1, speed(q)); if (speed(q) > 1.5) most = Math.max(most, Math.acos(Math.min(1, f))); }); return most; }; assert.ok(turn({ stop: 1 }) > turn({ go: 1 }) + 0.03 && turn({ go: 1, stop: 1 }) > 0.6, `${turn({ stop: 1 })} ${turn({ go: 1 })}`);
});
test('a wet floor holds less', () => { const slip = (x, z) => { const s = yard(-1, { x, z, vx: 5, h: Math.PI / 2 }); steps(s, 0.25, { stop: 1 }); return speed(s); }; assert.ok(slip(-6.6, 11.2) > slip(-1.2, 15.4) + 0.5); });
test('backing works with the wheel turned', () => { const s = yard(-1), [x, z] = [s.x, s.z]; steps(s, 1.4, { stop: 1, steer: 1, keys: true }); assert.ok(Math.hypot(s.x - x, s.z - z) > 0.5 && ahead(s) < -0.4); });

test('every load is heavier in the hand than the crate, and what tips tips sooner', () => {
  const list = LOADS.map((l, k) => bears(k)); assert.ok(list[0] > list[1] && list[1] > list[5], `${list}`); for (const v of list.slice(1)) assert.ok(v > 3 && v < 12, `${list}`); assert.ok(LOADS[5].m === Math.max(...LOADS.map((l) => l.m)));
});
test('a load that leans too far is lost if nothing is done, and stays if one steers under it', () => {
  const lean = (k, input) => { const s = yard(k, { x: -8, z: 12.6, vx: 4 }); Object.assign(s.sway, { x: 0.95, vx: 0.5 }); let spilt = false; steps(s, 2.6, input, (q) => { spilt ||= q.events.some((e) => e.type === 'spill'); }); return spilt; };
  for (const k of [1, 3, 5]) { assert.equal(lean(k, { go: 0.6 }), true, `load ${k} falls`); let t = 0; assert.equal(lean(k, () => { t += STEP; return { go: 0.6, keys: true, steer: t > 0.22 && t < 0.9 ? -1 : 0 }; }), false, `load ${k} is caught after 0.22 s`); }
});
test('the steel tubes creep and stay where they crept', () => { const s = yard(2, { vx: 5, x: -8, z: 12.6 }); steps(s, 0.5, { steer: 1, keys: true, go: 1 }); const out = Math.abs(s.sway.x); assert.ok(out > 0.02, `${out}`); Object.assign(s, { vx: 0, vz: 0, w: 0, ax: 0, az: 0 }); s.sway.vx = s.sway.vz = 0; steps(s, 1, {}); assert.ok(Math.abs(s.sway.x) > out - 0.1); });
test('a lost load costs seconds and the chain, and is on the deck again', () => { const s = yard(1); s.clock = 50; s.chain = { sum: 100, n: 2, left: 3 }; s.sway.x = 1.6; core.step(s, {}); assert.equal(s.phase, 'spill'); near(s.clock, 50 - core.LOST, 0.1); assert.equal(s.chain.n, 0); steps(s, core.DOWN + 0.1, { go: 1 }); assert.equal(s.phase, 'haul'); assert.equal(s.carried.key, 'motor'); });

test('a run: the same twice, the score only grows, six loads in their order, and the best player with a wheel gets there', () => {
  const one = (seed) => { const s = core.create({ seed }), think = core.bot(1), brought = []; let last = 0; while (!core.result(s)) { core.step(s, think(s)); assert.ok(s.exact >= last - 1e-9 && Number.isFinite(s.x + s.z + s.h + s.sway.x)); last = s.exact; for (const e of s.events) if (e.type === 'delivered') brought.push(e.load); assert.ok(s.time < 400); } return { r: core.result(s), brought }; };
  const a = one(3), b = one(3); assert.deepEqual(a, b); assert.deepEqual(a.brought, LOADS.map((l) => l.key).slice(0, a.brought.length)); let home = 0; for (let k = 1; k <= 12; k++) home += one(k).r.ok; assert.ok(home >= 8, `${home} of 12`); assert.equal(a.r.score, Math.round(a.r.score));
});
test('people with keys: careful hands bring it home now and then, nobody always, and whoever never lets go of a key still brings a load', () => {
  const table = (options) => Array.from({ length: 14 }, (unused, k) => { const s = core.create({ seed: k + 1 }), think = core.person({ seed: k + 1, ...options }); while (!core.result(s)) core.step(s, think(s)); return core.result(s); }), made = (list) => list.reduce((a, r) => a + r.made, 0) / list.length, home = (list) => list.filter((r) => r.ok).length;
  const good = table({ skill: 0.75 }), all = table({ skill: 0.6, hold: 'all' }), go = table({ skill: 0.6, hold: 'go' }); assert.ok(home(good) > 1 && home(good) < 14, `${home(good)} home`); assert.ok(made(all) >= 0.8, `all keys: ${made(all)}`); assert.ok(made(go) >= 0.4, `never off the arrow: ${made(go)}`); assert.ok(home(all) + home(go) <= 3);
});
