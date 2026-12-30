// The rules of STRAIGHT UP: the course closes and fits, both ways of flying do what they should, whoever does nothing gets nowhere, a beginner is through the
// first ring at once and gets home, a good pilot clearly beats him, no fixed habit wins, the last third stays close, and the camera keeps the next gate in the picture.
//   node --test tools/play-tests/jet-core.test.mjs   (20 s to a minute, as busy as the computer is)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as core from '../../play/20270119/jet-core.js';
import * as air from '../../play/20270119/jet-flight.js';
import * as course from '../../play/20270119/jet-course.js';
import * as eye from '../../play/20270119/jet-camera.js';
import { HABITS, PEOPLE, many, mean, race, spread } from './jet-search.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url)), { STEP, create, step, result, bot } = core, { BODY, fly, hand, newFlyer } = air, { road, placeAt, gateAt, bendsAt } = course, way = road();
const near = (a, b, by, what = '') => assert.ok(Math.abs(a - b) <= by, `${what} ${a} is not ${b} by ${by}`), between = (a, low, high, what = '') => assert.ok(a >= low && a <= high, `${what} ${a} is not from ${low} to ${high}`);
const share = (runs, of) => mean(runs, (run) => +of(run)), time = (runs) => mean(runs, (run) => run.time), points = (runs) => mean(runs, (run) => run.score), slips = (run) => run.knocks + run.misses + run.crashes;
const SEEDS = 24, cache = new Map(), people = (name, seeds = SEEDS) => { if (!cache.has(name)) cache.set(name, many(PEOPLE[name], seeds)); return cache.get(name); };
const at = way.things.find((one) => one.name === 'sprint').from + 40; // on the long straight
function flying(more = {}, s = at) { return Object.assign(newFlyer(0), { s, v: 26, tilt: 1 }, more); }
function go(one, input, seconds, watch) { for (let i = 0; i < Math.round(seconds / STEP); i++) { hand(one, input); fly(one, way, { seed: 3 }); if (watch?.(one, (i + 1) * STEP)) return (i + 1) * STEP; } return null; }

/* ---------- what it is ---------- */
test('the files are rules only: no screen, no clock, no chance of their own', () => {
  for (const name of ['jet-core.js', 'jet-flight.js', 'jet-course.js', 'jet-camera.js']) {
    const source = readFileSync(`${root}play/20270119/${name}`, 'utf8'), code = source.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
    assert.doesNotMatch(code, /\b(?:document|window|performance|Date|THREE|globalThis|process)\b|Math\.random/, name); for (const [, from] of code.matchAll(/from '([^']+)'/g)) assert.match(from, /^\.\/[a-z-]+\.js$/);
    assert.doesNotMatch(source, /[\u3000-\u9fff]|https?:/, name); assert.doesNotMatch(code, /km\/h|\b300\b|\bmph\b/i, `${name} names a speed`);
  }
});
test('what the frame needs is there', () => {
  assert.equal(STEP, 1 / 120); const state = create({ seed: 5 }); assert.equal(result(state), null); assert.deepEqual(state.events, []); assert.equal(state.flyers.length, 4); assert.equal(state.flyers[0].about, 'You');
  step(state, {}); assert.deepEqual(state.events, [{ type: 'go' }]); step(state, undefined); step(state, { x: NaN, up: undefined }); assert.ok(Number.isFinite(state.flyers[0].x)); assert.equal(state.next.length, 3); assert.equal(state.cue.want, 'up');
});

/* ---------- the course ---------- */
test('the course has no break, stands off the ground, and comes home over the pads', () => {
  for (let i = 1; i <= way.n; i++) { const long = Math.hypot(way.x[i] - way.x[i - 1], way.y[i] - way.y[i - 1], way.z[i] - way.z[i - 1]); near(long, way.step, 1e-6); assert.ok(way.z[i] - way.floor[i] >= course.PAD_HIGH - 1e-9, `s ${i * way.step} lies ${way.z[i] - way.floor[i]} m high`); }
  const start = placeAt(way, 0), home = placeAt(way, way.finish); assert.ok(Math.hypot(start.x - home.x, start.y - home.y) < 9, 'the line hangs over the pads'); between(home.z - start.z, 15, 30);
  between(way.finish, 1000, 1300); assert.ok(way.length > way.finish + 80, 'room to come to rest behind the line');
  let least = 99; for (let i = 0; i < way.n; i += 8) for (let k = i + 200; k < way.n; k += 8) { const flat = Math.hypot(way.x[i] - way.x[k], way.y[i] - way.y[k]); if (flat < 12) least = Math.min(least, Math.abs(way.z[i] - way.z[k])); } assert.ok(least > 7, `two parts only ${least.toFixed(1)} m over each other`);
});
test('the three directions at every place are square to each other, and to the line', () => {
  for (let s = 1; s < way.length - 1; s += 7.3) {
    const o = placeAt(way, s), l = placeAt(way, s, 1), u = placeAt(way, s, 0, 1), on = placeAt(way, s + 0.05), v = (p) => [p.x - o.x, p.y - o.y, p.z - o.z], dot = (a, b) => a.reduce((sum, x, i) => sum + x * b[i], 0), L = v(l), U = v(u), A = v(on).map((x) => x / 0.05);
    near(dot(L, L), 1, 1e-6); near(dot(U, U), 1, 1e-6); near(dot(L, U), 0, 1e-6); near(dot(L, A), 0, 0.03, `s ${s}`); near(dot(U, A), 0, 0.03, `s ${s}`); near(L[2], 0, 1e-9, 'left is level'); near(dot([A[1] * L[2] - A[2] * L[1], A[2] * L[0] - A[0] * L[2], A[0] * L[1] - A[1] * L[0]], U), 1, 0.03, 'ahead x left = up');
  }
});
test('every gate can be flown through, and lies where one can fly', () => {
  assert.equal(way.gates[0].kind, 'ring'); assert.equal(way.gates.at(-1).kind, 'line'); assert.ok(way.gates.every((gate, k) => gate.index === k && (!k || gate.s > way.gates[k - 1].s + 4)));
  for (const gate of way.gates.slice(0, -1)) for (let t = 0; t < 5; t += 0.4) { const { u, w } = gateAt(gate, t), wide = gate.r ?? gate.wide, high = gate.r ?? gate.high, rim = placeAt(way, gate.s, u, w - (gate.kind === 'shelf' ? 0 : high));
    assert.ok(wide - BODY > 0.9, `gate ${gate.index} leaves ${wide - BODY} m`); assert.ok(Math.abs(u) + wide < course.SIDE && Math.abs(w) + high < course.HIGH); if (!gate.on.match(/tower|step|pads/)) assert.ok(rim.z - bendsAt(way, gate.s).floor > 0.5, `gate ${gate.index} stands in the ground`); assert.ok(core.room(gate, u, w, t) > 0.9); }
  for (const tight of way.tights) { assert.ok(way.gates[tight.first].tight && tight.to > tight.from); assert.ok(tight.speed > air.HANG); } for (const gate of way.gates) assert.equal(gate.tight, way.tights.some((one) => gate.index >= one.first && gate.index <= one.last), `gate ${gate.index}`);
});

/* ---------- the two ways of flying ---------- */
test('standing up is the brake and throws it upwards', () => {
  const one = flying(), from = one.s, took = go(one, { up: true }, 3, (each) => each.v < 11); between(took, 0.5, 1.3, 'seconds from full speed'); between(one.s - from, 10, 22, 'metres'); assert.ok(one.w > 0.8, `thrown up ${one.w}`); go(one, { up: true }, 2); near(one.v, air.HANG, 0.6);
  const told = air.brake(26, 11); near(told.long, one.s && 16, 5); near(told.time, took, 0.35); let top = 0; const other = flying(); go(other, { up: true }, 1.5, (each) => { top = Math.max(top, each.w); }); between(top, 1.5, 4.5, 'the throw, m');
});
test('tipping over costs height until it has speed, and less the faster it is', () => {
  const low = (v) => { const one = flying({ v, tilt: 0 }); let least = 0; go(one, {}, 2, (each) => { least = Math.min(least, each.w); }); return { least, one }; }, slow = low(air.HANG), quick = low(15); between(slow.least, -4, -1.8, 'sinks'); assert.ok(quick.least > slow.least + 1); assert.ok(slow.one.v > 22, `after 2 s ${slow.one.v}`);
  const saved = flying({ v: air.HANG, tilt: 0 }); let least = 0; go(saved, { y: 1 }, 2, (each) => { least = Math.min(least, each.w); }); assert.ok(least > -0.5, 'a pilot who knows holds it with the stick');
});
test('laid over it is three times as fast, upright it is exact', () => {
  const fast = flying(); go(fast, {}, 1); const upright = flying({ v: 7, tilt: 0 }); go(upright, { up: true }, 1); assert.ok(fast.v > 3 * upright.v, `${fast.v} against ${upright.v}`);
  const s = way.things.find((one) => one.name === 'bend').from + 70, wide = flying({}, s), exact = flying({ v: 7, tilt: 0 }, s); go(wide, {}, 0.6); go(exact, { up: true }, 0.6); assert.ok(wide.u > 1.5, `a bend to the right carries it out to the left: ${wide.u}`); assert.ok(Math.abs(exact.u) < 0.8, `upright it stays: ${exact.u}`);
  const [low, middle, high] = [-1, 0, 1].map((y) => { const one = flying({ v: 7, tilt: 0 }, way.gates[8].s); go(one, { y, up: true }, 0.8); return one.v; }); assert.ok(low < 4 && Math.abs(middle - 7) < 1 && high > 9, `the climb: ${low} ${middle} ${high}`);
});
test('it answers at once: stick, keys and button', () => {
  for (const [up, v, s] of [[false, 26, at], [true, 7, at], [true, 7, way.gates[8].s]]) for (const [input, most] of [[{ x: 1 }, 0.17], [{ keyX: 1 }, 0.21]]) { const one = flying({ v, tilt: up ? 0 : 1 }, s), goal = 0.63 * (up ? air.LEVEL.up : air.LEVEL.over), from = one.du; let first = null; const took = go(one, { ...input, up }, 1, (each, t) => { if (first === null && from - each.du > 0.5) first = t; return from - each.du > goal; }); assert.ok(took !== null && took <= most, `${up ? 'upright' : 'laid over'} ${JSON.stringify(input)}: ${took}`); assert.ok(first <= 0.07, `moves after ${first}`); assert.ok(one.u < 0, 'plus is to the right'); }
  const one = flying(); near(go(one, { up: true }, 1, (each) => each.tilt === 0), 0.3, 0.02); near(go(one, {}, 1, (each) => each.tilt === 1), 0.3, 0.02);
});

/* ---------- the race ---------- */
test('whoever does nothing stays on the pad, and that is no win', () => { const [run] = many(PEOPLE['does nothing'], 1); assert.equal(run.ok, false); assert.equal(run.finished, false); assert.equal(run.ended, 'late'); assert.equal(run.score, 0); near(run.time, core.TIME_MOST, 0.1); assert.equal(run.ring, null); });
test('one press takes it off and through the first ring', () => {
  for (const seed of [1, 2, 3, 4, 5, 6]) { const run = race((state) => ({ up: state.time > 1 && state.time < 1.1 }), { seed, watch(state) { if (state.time > 4) state.done = true; } }); between(run.ring, 1.5, 3.5, `seed ${seed}`); }
});
test('a beginner is through the first ring within 5 s and gets home, whatever the race', () => {
  const runs = people('beginner'); assert.ok(runs.every((run) => run.ring < 5)); assert.ok(runs.every((run) => run.finished)); between(time(runs), 64, 82); assert.ok(runs.every((run) => run.time < 95)); assert.ok(many(PEOPLE.hesitant, 12).every((run) => run.finished && run.ring < 5));
});
test('better pilots are faster and score more; a reckless one does not beat a good one', () => {
  const [beginner, average, good, best, reckless] = ['beginner', 'average', 'good', 'best', 'reckless'].map((name) => people(name)); assert.ok(time(average) < time(beginner) - 6 && time(good) < time(average) - 4 && time(best) < time(good) - 1.5, [beginner, average, good, best].map(time).join(' ')); between(time(good), 54, 62);
  assert.ok(points(beginner) > 1500 && points(average) > points(beginner) + 1000 && points(good) > points(average) + 1500 && points(best) > points(good) + 500, [beginner, average, good, best].map(points).join(' ')); assert.ok(points(reckless) < points(good) - 1500);
  assert.ok(good.filter((run, k) => run.time < beginner[k].time - 5).length >= SEEDS * 0.95); assert.ok([...beginner, ...average, ...good, ...best, ...reckless].every((run) => Number.isInteger(run.score) && run.score > 0));
});
test('who wins is open for a good pilot; beginners have company', () => {
  between(share(people('good'), (run) => run.won), 0.25, 0.75, 'good wins'); assert.ok(share(people('best'), (run) => run.won) > 0.85); assert.ok(share(people('average'), (run) => run.won) < 0.2); between(share(people('average'), (run) => run.place <= 2), 0.25, 0.85, 'average first or second'); assert.ok(share(people('beginner'), (run) => run.place < 4) > 0.25);
});
test('places change several times in every race, and even a beginner passes somebody', () => {
  for (const name of ['beginner', 'average', 'good', 'best']) { const runs = people(name); assert.ok(mean(runs, (run) => run.swaps.all) > 8, `${name}: the order changes ${mean(runs, (run) => run.swaps.all)} times`); assert.ok(share(runs, (run) => run.swaps.all >= 4) >= 0.9, `${name}: hardly any change in some races`); }
  assert.ok(share(people('beginner'), (run) => run.swaps.gained > 0) >= 0.8, `a beginner passes somebody in ${share(people('beginner'), (run) => run.swaps.gained > 0)}`); assert.ok(people('average').every((run) => run.swaps.gained > 0));
});
test('in most races somebody is near at two thirds, and for most of the last third', () => {
  for (const [name, least] of [['beginner', 0.45], ['average', 0.5], ['good', 0.6], ['best', 0.45]]) assert.ok(share(people(name), (run) => run.close < 1) >= least, `${name}: within a second at two thirds in ${share(people(name), (run) => run.close < 1)}`);
  for (const name of ['beginner', 'average', 'good', 'best']) assert.ok(share(people(name), (run) => run.company > 0.5) >= 0.4, `${name}: within 2 s for over half of the last third in ${share(people(name), (run) => run.company > 0.5)}`);
  assert.ok(mean(people('good'), (run) => run.passes) > 2, 'places change');
});
test('no fixed habit wins', () => {
  const own = time(people('good')); for (const [name, make] of Object.entries(HABITS)) { if (name === 'as he should') continue; const never = /never|always|every|each|steer|full/.test(name), runs = many(make, never ? 4 : 24), won = share(runs, (run) => run.won); assert.ok(won <= (/steer|full|always|second each|every/.test(name) ? 0 : /never/.test(name) ? 0.05 : 0.6), `${name} wins ${won}`); assert.ok(time(runs) > own + (never ? 8 : -0.3), `${name} ${time(runs).toFixed(1)} against ${own.toFixed(1)}`); if (name !== 'does what the lamp says') assert.ok(points(runs) < points(people('good')) - 400, `${name} ${points(runs)}`); }
});
test('the lamp helps a beginner, and brings a good pilot through clean but not faster', () => { const lamp = (skill) => () => { const own = bot(skill), seen = []; return (state) => { if (!state.tick) seen.length = 0; seen.push(state.cue.want === 'up'); return { ...own(state), up: seen.at(-31) ?? true }; }; }; assert.ok(time(many(lamp(0.1), 12)) < time(people('beginner')) - 2); const good = many(lamp(0.7), 12); assert.ok(mean(good, slips) < 0.4 && time(good) > time(people('good')) - 0.2, `${mean(good, slips)} ${time(good)}`); });
test('the four arrow keys and one button are enough', () => { const runs = many(() => bot(0.7, { keys: true }), 12), some = many(() => bot(0.42, { keys: true }), 8); assert.ok([...runs, ...some].every((run) => run.finished)); assert.ok(time(runs) < time(people('good')) + 2.5, `${time(runs)}`); assert.ok(runs.some((run) => run.place <= 2)); });

/* ---------- mishaps, chain, rivals ---------- */
test('a mishap costs seconds, never the race: nobody gets stuck', () => {
  const aimless = () => { const own = bot(0.7); return (state) => ({ ...own(state), x: 0, y: state.time % 3 < 1.5 ? 1 : -1 }); };
  for (const seed of [1, 2, 3]) { let since = 0, gate = -1, most = 0; const run = race(aimless(), { seed, watch(state) { const [mine] = state.flyers; if (mine.gate !== gate || !mine.off) { gate = mine.gate; since = state.time; } most = Math.max(most, state.time - since); } }); assert.ok(most < 20, `${most} s at one gate`); assert.ok(run.state.flyers[0].s > way.finish / 3); }
  const state = create({ seed: 2 }), own = bot(1); let from = null, back = null; while (!result(state)) { const input = own(state), hold = state.flyers[0].gate === 3 && !state.flyers[0].crashes; step(state, hold ? { x: -1, y: 0, up: false } : input); for (const event of state.events) { if (event.car) continue; if (['crash', 'miss'].includes(event.type) && from === null) from = state.time; if (event.type === 'back' && back === null) back = state.time; } }
  for (const [u, w, type] of [[0, 6, 'crash'], [-8, 0, 'crash'], [-9.5, 0, 'miss'], [0, 8, 'miss']]) { const one = create({ seed: 2 }), [mine] = one.flyers, gate = way.gates[3]; Object.assign(mine, { off: true, gate: 3, s: gate.s - 0.1, u, w, v: 26, tilt: 1 }); const heard = []; for (let i = 0; i < 3; i++) { step(one, {}); heard.push(...one.events.filter((event) => !event.car).map((event) => event.type)); } assert.ok(heard.includes(type), `${u} ${w}: ${heard}`); }
  assert.ok(from !== null, 'full speed past the door goes wrong'); near(back - from, core.OUT.crash, 0.7); assert.ok(result(state).finished); assert.ok(state.time < 65, `lost ${state.time}`);
});
test('the chain grows by late brakes, early starts, close rims and slipstreams, and a touch ends it', () => {
  const how = new Set(); let longest = 0, broken = 0, full = 0, burnt = 0; for (let seed = 1; seed <= 12; seed++) for (const [skill, tune] of [[0.45, {}], [0.7, {}], [1, {}], [0.86, { aim: 1.6 }]]) { let links = 0, run = 0, won = 0; const end = race(bot(skill, { tune }), { seed, watch(state) { for (const event of state.events) { if (event.car) continue; if (event.type === 'link') { how.add(event.how); assert.equal(event.links, Math.min(core.CHAIN, links + 1)); assert.equal(event.points, core.POINTS); assert.equal(event.run, ++run); links = event.links; } if (event.type === 'bank') { assert.equal(event.run, run); assert.equal(event.points, core.POINTS * run * run); won += event.points; run === core.CHAIN ? full++ : burnt++; run = 0; } if (event.type === 'broken') { broken++; links = run = 0; } if (['miss', 'crash', 'scrape'].includes(event.type)) links = run = 0; } assert.equal(state.flyers[0].links, links); assert.equal(state.run.n, run); longest = Math.max(longest, links); } }); const { place, finish } = { place: end.state.flyers[0].place, finish: end.state.flyers[0].finish }; assert.equal(end.score, won + core.PLACES[place - 1] + Math.round(Math.max(0, core.PAR - finish) * core.SECOND)); }
  assert.deepEqual([...how].sort(), ['close', 'early', 'late', 'slip']); assert.equal(longest, core.CHAIN); assert.ok(broken > 5); assert.ok(full > 0 && burnt > 20, `${full} full, ${burnt} let burn down`);
  const plain = flying(), linked = flying({ links: 6 }), towed = flying({ draft: 1 }); for (const one of [plain, linked, towed]) go(one, {}, 1.5); assert.ok(linked.v > plain.v + 1.5 && towed.v > plain.v + 1.5);
});
test('the three others never look at the visitor, and each has its own way', () => {
  const alone = create({ seed: 9 }), other = create({ seed: 9 }), own = bot(0.7); for (let i = 0; i < 6600; i++) { step(alone, {}); step(other, own(other)); if (other.done) break; if (i % 300 === 0) for (const k of [1, 2, 3]) { near(alone.flyers[k].s, other.flyers[k].s, 1e-9, core.RIVALS[k - 1].name); near(alone.flyers[k].u, other.flyers[k].u, 1e-9); } }
  const runs = Array.from({ length: 48 }, (_, k) => { const state = create({ seed: 50 + k }); while (state.flyers.slice(1).some((one) => one.finish === null) && state.tick < 14000) step(state, {}); return state; }), home = runs.map((state) => state.flyers.slice(1).map((one) => one.finish)); assert.ok(home.flat().every(Number.isFinite), 'all three always arrive');
  for (const k of [0, 1, 2]) between(share(home, (times) => times[k] === Math.min(...times)), 0.15, 0.55, `${core.RIVALS[k].name} is the first of the three`); assert.ok(new Set(home.map((times) => [0, 1, 2].sort((a, b) => times[a] - times[b]).join(''))).size === 6, 'they come home in every order');
  const [first, second, last] = [0, 1, 2].map((n) => mean(home, (times) => [...times].sort((a, b) => a - b)[n])); between(first, 55, 59.5, 'the first of them'); between(second, 60, 66, 'the second'); between(last, 69, 76, 'the last'); // (one for a good, one for an average pilot, one for a beginner)
  between(mean(runs, (state) => mean(state.flyers.slice(1), (one) => one.misses)), 0.5, 1.4, 'gates missed by each'); assert.equal(runs.flatMap((state) => state.flyers.slice(1)).filter((one) => one.misses > 5).length, 0);
  for (const { days } of runs) assert.deepEqual(days.map((day) => day.kind).sort(), [0, 1, 2]);
});
test('one of the three that goes wide of a gate comes back to it through the air, without a jump', () => {
  let seen = 0; for (let seed = 1; seed <= 8; seed++) { const state = create({ seed }), was = [null, null, null]; for (let i = 0; i < 9000; i++) { step(state, {}); state.flyers.slice(1).forEach((one, k) => { const old = was[k]; if (old && (one.out || old.out)) { seen++; assert.ok(Math.abs(one.s - old.s) < 0.6 && Math.abs(one.u - old.u) < 0.5 && Math.abs(one.w - old.w) < 0.5, `seed ${seed}: ${one.s - old.s} ${one.u - old.u} ${one.w - old.w}`); } was[k] = { s: one.s, u: one.u, w: one.w, out: !!one.out }; }); } } assert.ok(seen > 1000);
});
test('the words that tell the scene what happened are the ones in the notes', () => {
  const notes = readFileSync(`${root}tools/studio-play-20270119/jet.md`, 'utf8'), seen = new Set(); for (const name of ['beginner', 'reckless', 'good']) for (let seed = 1; seed <= 10; seed++) race(PEOPLE[name](), { seed, watch(state) { for (const { type } of state.events) seen.add(type); } });
  for (const type of ['go', 'lift', 'gate', 'link', 'broken', 'miss', 'crash', 'back', 'knock', 'scrape', 'stall', 'touch', 'place', 'finish']) assert.ok(seen.has(type), `${type} never happens`); for (const type of seen) assert.match(notes, new RegExp(`\`${type}\``), `${type} is not in jet.md`);
});

/* ---------- the same run again ---------- */
test('same seed, same run; learnt by heart it is worth nothing in another race; and a copy goes on alike', () => {
  const log = [], first = create({ seed: 1 }), own = bot(1); while (!result(first)) { const input = own(first); log.push({ ...input }); step(first, input); } assert.equal(result(first).won, true);
  const again = (seed) => { const state = create({ seed }); let i = 0; while (!result(state)) step(state, log[i++] ?? {}); return result(state); }; assert.deepEqual(again(1), result(first)); for (const seed of [2, 11, 21, 31]) assert.equal(again(seed).ok, false, `seed ${seed}`);
  let state = create({ seed: 7 }), i = 0; const straight = create({ seed: 7 }); while (i < 5200) { if (i % 900 === 450) state = JSON.parse(JSON.stringify(state)); const input = log[i]; step(state, input); step(straight, input); i++; } assert.deepEqual(state, JSON.parse(JSON.stringify(straight)));
});
test('every number stays a number, and nobody leaves the course', () => {
  const wild = (seed) => (state) => { const r = Math.sin(seed * 91 + Math.floor(state.time * 3) * 12.9) * 43758.5, a = r - Math.floor(r), b = a * 97 - Math.floor(a * 97); return { x: 2 * a - 1, y: 2 * b - 1, up: b > 0.55 }; };
  for (const seed of [1, 2, 3]) race(wild(seed), { seed, watch(state) { if (state.tick % 20) return; for (const one of state.flyers) { for (const key of ['s', 'u', 'w', 'v', 'du', 'dw', 'tilt', 'bank', 'x', 'y']) assert.ok(Number.isFinite(one[key]), key); between(one.tilt, 0, 1); between(one.v, -10, 45); between(one.u, -16, 16); between(one.w, -40, 14); } for (const value of Object.values(core.pose(state, 0))) assert.ok(Number.isFinite(value)); between(core.effort(state.flyers[0]), 0, 1); assert.ok(Number.isFinite(state.score)); } });
});

/* ---------- the picture ---------- */
test('the camera: the horizon stays level, it never whirls, and the next gate is in the picture, on a computer and on a phone', () => {
  for (const aspect of [2.32, 2.16, 1.96, 1.6, 1.33, 1.07, 0.82, 0.7]) for (const [skill, most, longest] of [[0.7, 0.01, 0.3], [0.2, 0.02, 1.1]]) {
    let n = 0, out = 0, run = 0, long = 0, off = 0; for (const seed of [1, 2, 3]) { const camera = eye.createCamera(); let was = null; race(bot(skill), { seed, watch(state) {
      if (state.events.some((event) => event.type === 'back' && !event.car)) { camera.cut(); was = null; } if (state.tick % 2) return; const shot = camera.update(state, 1 / 60, aspect), [mine] = state.flyers; assert.ok(!('roll' in shot)); between(shot.pitch, eye.LIMITS.down - 1e-9, eye.LIMITS.up + 1e-9); assert.ok(shot.z > 0.3, 'over the ground');
      if (was) { assert.ok(Math.abs(shot.yaw - was.yaw) * 60 <= eye.LIMITS.yaw + 1e-6 && Math.abs(shot.pitch - was.pitch) * 60 <= eye.LIMITS.pitch + 1e-6); } was = { ...shot }; if (mine.out || state.done) return; n++;
      const me = eye.project(shot, aspect, placeAt(way, mine.s, mine.u, mine.w)); if (Math.abs(me.x) > 0.8 || Math.abs(me.y) > 0.85) off++; let gate = way.gates[mine.gate]; if (gate && gate.s - mine.s < 2) gate = way.gates[mine.gate + 1]; if (!gate) return; const { u, w } = gateAt(gate, state.time), p = eye.project(shot, aspect, placeAt(way, gate.s, u, w)); if (p.far > 0 && Math.abs(p.x) < 1 && Math.abs(p.y) < 1) run = 0; else { out++; run++; long = Math.max(long, run / 60); }
    } }); }
    assert.ok(out / n < most && long < longest, `${aspect}, skill ${skill}: gate out of the picture ${(100 * out / n).toFixed(1)} %, ${long.toFixed(2)} s at the longest`); assert.ok(off / n < 0.01, `aircraft at the edge ${(100 * off / n).toFixed(1)} %`);
  }
  near(eye.wholeFov(52, 621, 900), 70.5, 0.6); assert.equal(Math.round(eye.wholeFov(60, 500, 500)), 60);
});
test('a late brake is praised only when nothing went wrong before it', () => {
  let praised = 0, brought = 0; for (let seed = 1; seed <= 30; seed++) { let lost = false; race(PEOPLE.reckless(), { seed, watch(state) { for (const e of state.events) { if (e.car) continue; if (e.type === 'miss' || e.type === 'crash') lost = true; if (e.type === 'link' && e.how === 'late') { assert.ok(!lost, `seed ${seed}: praised at ${state.time.toFixed(1)} s after a mishap`); praised += 1; } if (e.type === 'gate') { brought += +(lost && e.tight); lost = false; } } } }); }
  assert.ok(praised >= 3 && brought > 15, `${praised} praised, ${brought} passed after a mishap`);
});
test('the camera: after a mishap the whole aircraft stands in the middle of the picture until it goes on', () => {
  for (const aspect of [1.6, 0.66]) { let seen = 0; for (const seed of [1, 2, 3, 4, 5, 6]) { const camera = eye.createCamera(); race(PEOPLE.reckless(), { seed, watch(state) {
    const [mine] = state.flyers; if (state.events.some((e) => e.type === 'back' && !e.car)) camera.cut(); if (state.tick % 2) return; const shot = camera.update(state, 1 / 60, aspect); if (!mine.out || mine.out.left > core.OUT[mine.out.why] - 0.9) return; // (it needs most of a second to stand up and to swing there)
    const p = core.pose(state, 0); for (const up of [-1, 1]) { const { x, y } = eye.project(shot, aspect, { ...p, z: p.z + up }); assert.ok(Math.abs(x) < 0.45 && y > -0.35 && y < 0.6, `${aspect}, seed ${seed}, ${state.time.toFixed(1)} s: ${x.toFixed(2)} ${y.toFixed(2)}`); } seen += 1; } }); } assert.ok(seen > 200, `${seen} pictures`); }
});
test('the camera: what the hand does is seen as the aircraft moving in the picture, a little; the button is felt as distance; and calm it is calmer', () => {
  const lively = eye.createCamera(), calm = eye.createCamera({ calm: true }); let side = 0, least = 9, most = -9, wide = 0; race(bot(0.7), { seed: 4, watch(state) {
    if (state.events.some((event) => event.type === 'back' && !event.car)) { lively.cut(); calm.cut(); } if (state.tick % 2) return; const a = { ...lively.update(state, 1 / 60, 1.6) }, b = { ...calm.update(state, 1 / 60, 1.6) }, [mine] = state.flyers, at = placeAt(way, mine.s, mine.u, mine.w); if (mine.out || state.done || state.time < 3) return;
    const long = (shot) => (at.x - shot.x) * Math.cos(shot.yaw) + (at.y - shot.y) * Math.sin(shot.yaw); side = Math.max(side, Math.abs((at.y - a.y) * Math.cos(a.yaw) - (at.x - a.x) * Math.sin(a.yaw))); least = Math.min(least, long(a) - long(b)); most = Math.max(most, long(a) - long(b)); wide = Math.max(wide, a.fov - b.fov); } });
  between(side, 0.6, eye.SLACK.side + 0.6); assert.ok(most > 0.9 && most < 2 && least < -0.6 && least > -1.9, `${least} to ${most}`); between(wide, 5, 13);
});
