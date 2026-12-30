// The rules of the TIG play (play/20270119/weld-core.js): its heat against the textbook, each way a weld goes wrong, and whether hands can do it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as W from '../../play/20270119/weld-core.js';
import { newcomer, run as runKeys } from './weld-keys.mjs';

const { STEP, NX, NY, NS, CV, K, ALPHA, THICK, PACE, SEAM, STATIONS, STATION, TACK, FAULT } = W;
const run = (input, { seed = 1, until = () => false } = {}) => {
  const s = W.create({ seed });
  while (!W.result(s) && !until(s)) W.step(s, input(s));
  return s;
};
// A steady machine instead of a hand: it waits a second for the pool, then goes at `pace` with a dab every `every` seconds.
const steady = ({ current = 0.55, pace = PACE, every = 0.75, y = 0, hold = false, rod = true, gap } = {}) => (s) => ({
  x: 2 + pace * Math.max(0, s.t - 1), y, current, arc: true, gap, rod: rod && s.t > 1 && (hold || s.t % every < 0.09),
});
const inside = (list) => list.slice(TACK / STATION, STATIONS - TACK / STATION);
const near = (v, wanted, off, what = '') => assert(Math.abs(v - wanted) <= off, `${what} ${v}, not ${wanted}`), clamp = (v) => Math.min(1, Math.max(0, v));
const mean = (list) => list.reduce((sum, v) => sum + v, 0) / list.length;
const between = (v, lo, hi, what = '') => assert(v >= lo && v <= hi, `${what} ${v} is not in ${lo} to ${hi}`);
const everyNumber = (value, path = '') => {
  if (typeof value === 'number') assert(Number.isFinite(value), `${path} is ${value}`);
  else if (value && typeof value === 'object') for (const [key, inner] of Object.entries(value)) everyNumber(inner, `${path}.${key}`);
};
const plate = () => ({ top: new Array(NX * NY).fill(0), root: new Array(NX * NY).fill(0) });
const whole = new Array(NX).fill(1);
const heatIn = ({ top, root }) => { let sum = 0; for (let c = 0; c < NX * NY; c++) sum += (top[c] + root[c]) * widths[c % NY]; return sum * W.DX * THICK / 2; };
const widths = [...W.CELLS].reverse().concat(W.CELLS);

// ---- heat ----
test('One step of conduction stays inside its stability limit, also in stirred liquid', () => {
  between(W.CONDUCT_LIMIT, 0.1, 0.95);
});
test('Steel warms, holds its melting heat, then warms on', () => {
  assert.equal(W.temperatureOf(0), W.AMBIENT);
  const solid = CV * (W.T_SOLID - W.AMBIENT), liquid = solid + CV * (W.T_LIQUID - W.T_SOLID) + W.LATENT;
  assert(Math.abs(W.temperatureOf(solid) - W.T_SOLID) < 1e-9 && Math.abs(W.temperatureOf(liquid) - W.T_LIQUID) < 1e-9);
  for (let h = 0, last = -1; h < 16; h += 0.01) { const t = W.temperatureOf(h); assert(t > last); last = t; }
});
test('The arc lays exactly its heat on the sheet, and spreading it makes or loses none', () => {
  const p = plate();
  W.heatSpot(p.top, 500, 30, 1.2, 1.33);
  assert(Math.abs(heatIn(p) - 500) < 1, `${heatIn(p)} J of 500`);
  for (let k = 0; k < 600; k++) { W.conduct(p.top, p.root, whole, true); W.soak(p.top, p.root); }
  assert(Math.abs(heatIn(p) - 500) < 1);
});
test('A spot of heat spreads as the textbook says (thin plate, Gaussian spot: s2 grows by 2 a t)', () => {
  const p = plate(), spot = 1.5, joules = 200, middle = [Math.floor(NX / 2) * NY + NS - 1, Math.floor(NX / 2) * NY + NS];
  W.heatSpot(p.top, joules, W.PLATE_X[Math.floor(NX / 2)], 0, spot);
  for (let k = 1; k <= 120; k++) {
    W.conduct(p.top, p.root, whole, true);
    if (k !== 60 && k !== 120) continue;
    const wide = spot * spot + 2 * ALPHA * k * STEP, y = W.PLATE_Y[NS];
    const book = joules / (2 * Math.PI * wide * THICK * CV) * Math.exp(-y * y / (2 * wide));
    const here = mean(middle.map((c) => (p.top[c] + p.root[c]) / 2 / CV));
    between(here / book, 0.96, 1.04, `after ${k} steps, ours over the book's:`);
  }
});
test('A moving arc leaves the field of the moving line source in a thin plate (Rosenthal)', () => {
  const besselK0 = (x) => { // Abramowitz and Stegun 9.8.1, 9.8.5, 9.8.6
    if (x > 2) { const u = 2 / x; return Math.exp(-x) / Math.sqrt(x) * (1.25331414 + u * (-0.07832358 + u * (0.02189568 + u * (-0.01062446 + u * (0.00587872 + u * (-0.0025154 + u * 0.00053208)))))); }
    const q = (x / 3.75) ** 2, i0 = 1 + q * (3.5156229 + q * (3.0899424 + q * (1.2067492 + q * (0.2659732 + q * (0.0360768 + q * 0.0045813))))), u = (x / 2) ** 2;
    return -Math.log(x / 2) * i0 - 0.57721566 + u * (0.4227842 + u * (0.23069756 + u * (0.0348859 + u * (0.00262698 + u * (0.0001075 + u * 0.0000074)))));
  };
  const p = plate(), watts = 300, v = 3;
  let x = 0;
  for (let k = 0; k < 19 / STEP; k++) { x += v * STEP; W.heatSpot(p.top, watts * STEP, x, 0, 1); W.conduct(p.top, p.root, whole, true); }
  for (const [behind, j] of [[6, NS], [8, NS + 2], [10, NS + 3], [5, NS + 4]]) {
    const i = Math.round(x + W.MARGIN - 0.5 - behind), xi = W.PLATE_X[i] - x, y = W.PLATE_Y[j], r = Math.hypot(xi, y), c = i * NY + j;
    const book = watts / (2 * Math.PI * K * THICK) * Math.exp(-v * xi / (2 * ALPHA)) * besselK0(v * r / (2 * ALPHA)), ours = (p.top[c] + p.root[c]) / 2 / CV;
    between(ours / book, 0.9, 1.1, `${behind} mm behind, ${y} mm beside, ${ours.toFixed(0)} against ${book.toFixed(0)}:`);
  }
});
test('Heat crosses the joint only where metal joins it', () => {
  const other = (bridge) => { const p = plate(); W.heatSpot(p.top, 300, 30, 4, 1); for (let k = 0; k < 180; k++) W.conduct(p.top, p.root, bridge); return p.top[34 * NY + NS - 3]; };
  assert(other(new Array(NX).fill(0.03)) < 0.25 * other(whole));
});

// ---- the contract ----
test('The rules stand alone and the state is plain data', () => {
  const source = readFileSync(new URL('../../play/20270119/weld-core.js', import.meta.url), 'utf8').replace(/\/\/.*$/gm, '');
  assert.doesNotMatch(source, /\bimport\b|THREE|document|window|Math\.random|Date\b|performance|setTimeout|requestAnimationFrame/);
  for (const name of ['create', 'step', 'result', 'bot']) assert.equal(typeof W[name], 'function');
  assert.equal(typeof STEP, 'number');
  const s = W.create({ seed: 5 });
  assert.deepEqual(JSON.parse(JSON.stringify(s)), s);
  assert.equal(W.result(s), null);
});
test('The same seed gives the same run, another seed another one, and a run goes on from its JSON', () => {
  const a = run(W.bot(0.5), { seed: 7 }), b = run(W.bot(0.5), { seed: 7 }), c = run(W.bot(0.5), { seed: 8 });
  assert.deepEqual(a, b);
  assert.notDeepEqual(a.height, c.height);
  const input = steady({ current: 0.5, y: 0.4 }), first = run(input, { until: (s) => s.t > 9 }), kept = JSON.parse(JSON.stringify(first));
  for (const s of [first, kept]) while (!W.result(s)) W.step(s, input(s));
  assert.deepEqual(kept, first);
});
test('Any input ends in a result, junk does no harm, and ten minutes later nothing has gone wrong', () => {
  const limit = 200 / STEP;
  let seed = 1;
  const any = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const junk = [undefined, null, 3, {}, { x: NaN, y: Infinity, current: 'a', arc: 1, rod: -1, gap: null }, { x: 1e9, y: -1e9, current: 9, arc: true, rod: true, gap: -5 }];
  const inputs = { nothing: () => undefined, empty: () => ({}), junk: () => junk[Math.floor(any() * junk.length)],
    wild: () => ({ x: any() * 90 - 10, y: any() * 20 - 10, current: any(), arc: any() > 0.1, rod: any() > 0.5, gap: any() > 0.5 ? any() * 12 : null }),
    still: () => ({ arc: true, rod: true, current: 1 }), lifted: (s) => ({ arc: s.t < 2, x: 20 }) };
  for (const [name, input] of Object.entries(inputs)) {
    const s = W.create({ seed: 2 });
    let k = 0;
    while (!W.result(s) && k++ < limit) { W.step(s, input(s)); if (k % 300 === 0) everyNumber(s, name); }
    assert(W.result(s), `${name} never ends`);
    assert.equal(W.result(s).ok, false, name);
    everyNumber(s, name);
  }
  const s = run(steady()), kept = JSON.stringify(W.result(s));
  for (let k = 0; k < 600 / STEP; k++) W.step(s, junk[k % junk.length]);
  everyNumber(s);
  assert.equal(JSON.stringify(W.result(s)), kept);
  between(Math.max(...s.now), W.AMBIENT, 90, 'after ten minutes the hottest station, °C:');
});

// ---- how a weld goes right and wrong ----
test('Two tacks are there at the start; without an arc the pieces stay two pieces', () => {
  const s = W.create();
  assert(s.fused[0] && s.fused[STATIONS - 1] && !inside(s.fused).includes(1));
  const r = W.result(run(() => ({})));
  assert.equal(r.fused, 0); assert.equal(r.joined, false); assert.equal(r.word, 'Still two pieces');
});
test('A right run makes one piece: fused all along, an even crown, no fault', () => {
  const s = run(steady({ current: 0.55 })), r = W.result(s);
  assert.equal(r.ok, true); assert.equal(r.word, 'Even bead'); assert(r.fused > 0.98 && r.even > 0.9);
  between(mean(inside(s.width)), W.GOOD_WIDTH[0], W.GOOD_WIDTH[1], 'width'); between(mean(inside(s.height)), 0.5, 1.5, 'height'); between(r.time, 20, 30, 'time');
});
test('Too little current, or too much haste, leaves two pieces', () => {
  const cold = W.result(run(steady({ current: 0.2 }))), fast = W.result(run(steady({ pace: 8, every: 0.3 })));
  assert(cold.fused < 0.3 && !cold.joined && !cold.ok); assert.equal(cold.word, 'Too cold');
  assert(fast.fused < 0.4 && !fast.ok); assert.equal(fast.word, 'Too fast');
});
test('Too much current, or too slow a hand, makes the bead wide and flat and then falls through', () => {
  const right = run(steady()), wide = run(steady({ current: 0.8 }), { until: (s) => s.t > 7 }), at = 24;
  assert(wide.width[at] > right.width[at] + 0.7 && wide.height[at] < right.height[at]);
  for (const input of [steady({ current: 0.8 }), steady({ current: 0.62, pace: 1.6, every: 1.4 })]) {
    const r = W.result(run(input)); assert.equal(r.word, 'Burned through'); assert(r.faults.hole > 0.2 && !r.ok);
  }
});
test('Without the rod the edges melt, the face sinks and is cut under, and the gap stays open', () => {
  const s = run(steady({ rod: false, current: 0.5 })), r = W.result(s);
  assert.equal(r.word, 'Too little rod'); assert(r.fused < 0.1); // (a little of the tack's own metal runs along)
  assert(mean(inside(s.height)) < 0 && inside(s.fault).some((f) => f & FAULT.UNDERCUT) && Math.min(...inside(s.penA)) > W.PEN_MIN);
});
test('A rod held in for good heaps the bead up; dabs do not', () => {
  const held = run(steady({ hold: true, current: 0.55 })), dabbed = run(steady({ current: 0.55 }));
  assert(mean(inside(held.height)) > mean(inside(dabbed.height)) + 0.4); assert.match(W.result(held).word, /Too much rod|The tip touched/); assert(!W.result(held).ok || W.result(held).code !== 'even'); assert(held.rod.dabs < 5);
});
test('A rod fed where there is no pool sticks as a cold lump, and melts in when the pool comes over it', () => {
  // after the easy seconds the torch jumps to cold metal, with little current and the rod pushed in at once; then the current comes up
  const input = (s) => ({ x: s.t < 7 ? 2 + 3 * Math.max(0, s.t - 1) : 45, y: 0, current: s.t < 7 ? 0.55 : s.t < 9 ? 0.1 : 0.65, arc: true, rod: s.t > 7.4 && s.t < 8 });
  const s = run(input, { until: (state) => state.t > 9 }), lying = Math.max(...s.lump);
  assert(s.rod.lumps > 0 && lying > 1);
  while (s.t < 12) W.step(s, input(s));
  assert(Math.max(...s.lump) < 0.4 * lying, `${Math.max(...s.lump)} of ${lying} is left`);
});
test('A torch held too close touches the metal: the arc goes out for a moment and the place is marked', () => {
  const s = run((state) => ({ ...steady()(state), gap: state.t > 7 && state.t < 7.1 ? 0.8 : 2.4 }), { until: (state) => state.torch.dips > 0 });
  assert.equal(s.torch.dips, 1); assert.equal(s.torch.on, false); assert(s.fault.some((f) => f & FAULT.DIP));
  const t = s.t;
  while (!s.torch.on) W.step(s, steady()(s));
  between(s.t - t, 0.3, 1, 'out for');
});
test('Beside the joint only one piece melts: the bead sits on that piece alone', () => {
  const s = run(steady({ y: 3, current: 0.5 })), r = W.result(s), k = STATIONS / 2;
  assert.equal(r.word, 'Missed the joint'); assert(r.fused < 0.1 && r.faults.side > 0.5);
  assert(s.penB[k] > W.PEN_MIN && s.penA[k] < W.PEN_MIN && s.mid[k] > 0.8 && s.peakB[k] > s.peakA[k] + 200);
});
test('The steel warms up: to hold one width of pool the current has to come down along the seam', () => {
  let c = 0.6;
  const early = [], late = [];
  run((s) => {
    c = Math.min(1, Math.max(0, c + (4.7 - s.pool.width) * 0.004 * (s.t > 1 ? 1 : 0)));
    if (s.torch.x > 12 && s.torch.x < 22) early.push(c); if (s.torch.x > 54 && s.torch.x < 64) late.push(c);
    return { ...steady()(s), current: c };
  });
  assert(mean(late) < mean(early) - 0.1, `${mean(early).toFixed(2)} early, ${mean(late).toFixed(2)} late`);
});
test('The ripples are the taps: one a dab, further apart when the taps are slower', () => {
  const pitch = (every) => { const s = run(steady({ every })), a = 40, b = 100; return (b - a) * STATION / (s.ripple[b] - s.ripple[a]); };
  between(pitch(0.6), 1.6, 2, 'pitch at 0.6 s, mm'); between(pitch(0.9), 2.5, 2.9, 'pitch at 0.9 s, mm');
  const s = run(steady());
  for (let i = 12; i < STATIONS - 12; i++) assert(s.ripple[i + 1] >= s.ripple[i], `the count runs back at ${i}`);
});
test('No metal is made or lost: what the rod gave lies in the seam', () => {
  const before = W.create(), s = run(steady({ current: 0.55 })), sum = (state) => (state.metal.reduce((a, b) => a + b, 0) + state.lump.reduce((a, b) => a + b, 0)) * STATION;
  assert(!s.hole.includes(1)); assert(Math.abs(sum(s) - sum(before) - s.rod.used) < 1e-6 * s.rod.used);
});
test('Heat colours run in their order out from the bead, on both pieces, without a black edge, and wider with more heat', () => {
  const s = run(steady()), i = 40, side = (way) => Array.from({ length: NS }, (unused, k) => s.plate.peak[i * NY + (way > 0 ? NS + k : NS - 1 - k)]);
  for (const way of [-1, 1]) { const peaks = side(way); for (let k = 1; k < NS; k++) assert(peaks[k] <= peaks[k - 1]); assert(peaks[0] > 1450 && peaks[NS - 1] < W.TINT[0][0], 'the far edge stays bare'); }
  assert(W.TINT.every(([t], k) => k === 0 || t > W.TINT[k - 1][0]));
  for (let t = 20; t < 1500; t += 5) assert(Math.min(...W.tintColour(t)) > 0.45, `dark at ${t}`);
  const [straw, blue] = [W.tintColour(450), W.tintColour(800)]; assert(straw[0] > straw[2] && blue[2] > blue[0]);
  assert.deepEqual(W.glowColour(300), [0, 0, 0]); assert(W.glowColour(1000)[0] > W.glowColour(700)[0]);
  const reach = (current) => { const state = run(steady({ current }), { until: (q) => q.t > 9 }); let k = 0; while (k < NS && state.plate.peak[24 * NY + NS + k] > 450) k++; return k; };
  assert(reach(0.8) > reach(0.4));
});
test('What the drawing reads is finite and has the size it says', () => {
  const s = run(W.bot(1), { until: (state) => state.t > 8 }), cells = W.fillPlate(s, new Float32Array(NX * NY * 2)), stations = W.fillStations(s, new Float32Array(STATIONS * W.STATION_STRIDE));
  assert(cells.every(Number.isFinite) && stations.every(Number.isFinite)); assert(Math.max(...cells) > W.T_LIQUID);
  assert(s.pool.on && s.pool.front > s.torch.x && s.pool.back < s.torch.x && s.pool.length > 3);
  assert.equal(W.PLATE_X.length, NX); assert.equal(W.PLATE_Y.length, NY); assert.equal(W.STATION_X.length, STATIONS);
});
test('The words are short, plain and claim nothing', () => {
  const words = new Set(Object.values(W.CUES));
  for (const input of [steady(), steady({ current: 0.2 }), steady({ current: 0.9 }), steady({ rod: false }), steady({ y: 2.8 }), steady({ hold: true }), steady({ pace: 8 }), () => ({})]) { const r = W.result(run(input)); words.add(r.word); words.add(r.tip); }
  for (const line of words) {
    assert(line.split(' ').length <= 14, line); assert.match(line, /^[\x20-\x7e]+$/);
    assert.doesNotMatch(line, /\d|amp|certif|pass(ed)?\b|qualif|4130|A36|chromoly|measured|strength/i, line);
  }
});

test('The score is a whole number that grows with the seam and leaves room at the top', () => {
  const live = [], s = run((state) => { live.push(state.score); return steady()(state); }), top = W.result(s).score;
  assert(live.every((v, k) => Number.isInteger(v) && v >= 0 && (k === 0 || v >= live[k - 1]))); assert(live.at(-1) > 4000 && top > live.at(-1) && top < 10000 && s.score === top);
  const quick = W.result(run(steady({ pace: 4.4, every: 0.5, current: 0.8 })));
  assert(quick.ok && quick.score > top, `a quick right seam ${quick.score}, a steady one ${top}`);
  assert.equal(W.result(run(() => ({}))).score, 0); assert(W.result(run(steady({ rod: false }))).score < 1500);
});
test('Every moment is told once, in the step in which it happens', () => {
  const told = [], hot = steady({ current: 0.85 });
  const s = run((state) => { for (const e of state.events) told.push({ ...e, t: state.t }); return hot(state); });
  told.push(...s.events);
  const count = (type) => told.filter((e) => e.type === type).length;
  assert(told.every((e) => e.type in W.EVENTS && Number.isFinite(e.x)));
  for (const type of ['strike', 'first', 'end', 'out', 'done']) assert.equal(count(type), 1, type);
  assert.equal(count('dab'), s.rod.dabs); assert(count('hole') >= 1 && count('warn') >= 1);
  assert(told.find((e) => e.type === 'warn').t < told.find((e) => e.type === 'hole').t);
  W.step(s, {}); assert.equal(s.events.length, 0);
  assert(run(steady(), { until: (state) => state.events.some((e) => e.type === 'streak' && e.count === 3) }).good >= 3 * W.STREAK - 1e-6);
});

test('A set station is joined or has the fault that says why not, never both', () => {
  for (const [k, input] of [steady(), steady({ current: 0.4 }), steady({ pace: 6 }), steady({ every: 1.6 }), steady({ y: 2 }), steady({ current: 0.8 })].entries()) {
    const s = run(input);
    inside(s.fused).forEach((joined, i) => assert.equal(!joined, !!(inside(s.fault)[i] & (FAULT.COLD | FAULT.SIDE | FAULT.BARE | FAULT.HOLE)), `run ${k}, station ${i}`));
  }
});

// ---- hands ----
const seeds = Array.from({ length: 24 }, (unused, k) => k + 1);
const play = (make) => { const runs = seeds.map((seed) => run(make(), { seed })), ends = runs.map(W.result);
  return { runs, ok: mean(ends.map((r) => (r.ok ? 1 : 0))), fused: mean(ends.map((r) => r.fused)), even: mean(ends.map((r) => r.even)), score: mean(ends.map((r) => r.score)), time: mean(ends.map((r) => r.time)), soon: mean(runs.map((s) => (s.firstGood > 0 && s.firstGood < 10 ? 1 : 0))) }; };
const say = (t, name, p) => t.diagnostic(`${name}: joined well ${(p.ok * 100).toFixed(0)}%, fused ${(p.fused * 100).toFixed(0)}%, even ${p.even.toFixed(2)}, score ${p.score.toFixed(0)}, ${p.time.toFixed(1)} s, a good stretch within 10 s ${(p.soon * 100).toFixed(0)}%`);
test('A bad, an average and a good player do badly, fairly and well', (t) => {
  const [poor, middling, good] = [0, 0.5, 1].map((skill) => play(() => W.bot(skill)));
  say(t, 'skill 0', poor); say(t, 'skill 0.5', middling); say(t, 'skill 1', good);
  assert(poor.ok < 0.15 && poor.fused < 0.5); between(middling.ok, 0.5, 0.97, 'average'); assert(good.ok > 0.95 && good.fused > 0.98);
  assert(poor.even < middling.even && middling.even < good.even && poor.score + 2000 < middling.score && middling.score + 300 < good.score); between(good.time, 20, 30, 'time');
});
test('A first visit gets something right within ten seconds, and a full seam in some of its tries', (t) => {
  const visit = play(() => W.player(W.PLAYERS.visitor));
  say(t, 'first visit', visit);
  assert(visit.soon >= 0.9); between(visit.ok, 0.3, 0.8, 'first visit');
});
test('Three controls at once are possible for thumbs: twice the usual miss, a slow reaction, one thumb for slider and rod', (t) => {
  const thumbs = play(() => W.player({ ...W.PLAYERS.good, shake: 2, react: 0.35 }));
  say(t, '8 px thumbs, 0.35 s', thumbs);
  assert(thumbs.ok >= 0.75 && thumbs.fused > 0.95);
});
test('None of the three can be left alone', (t) => {
  const good = () => W.bot(1), less = (change) => () => { const b = good(); return (s) => ({ ...b(s), ...change(s) }); };
  const cases = { 'slider left where it stood': play(() => W.player({ ...W.PLAYERS.good, start: null, adjust: 0 })), 'no rod': play(less(() => ({ rod: false }))), 'rod held for good': play(less((s) => ({ rod: s.t > 1.2 }))), 'torch left standing': play(less(() => ({ x: 2 }))) };
  for (const [name, p] of Object.entries(cases)) { say(t, name, p); assert(p.ok <= 0.5, `${name} still does it ${p.ok}`); }
});
test('The warning comes in time: "Less current" or "Move on" stands at least a reaction before any hole', (t) => {
  const leads = [];
  for (const make of [() => W.bot(0.5), () => W.player(W.PLAYERS.visitor)]) for (const seed of seeds) {
    const b = make(); let since = -1, done = false;
    run((s) => { if (['hot', 'slow'].includes(s.cue)) { if (since < 0) since = s.t; } else if (s.pool.sag === 0) since = -1; if (!done && s.hole.includes(1)) { done = true; leads.push(since < 0 ? 0 : s.t - since); } return b(s); }, { seed });
  }
  leads.sort((a, b) => a - b); t.diagnostic(`${leads.length} first holes, warned ${leads.map((v) => v.toFixed(1)).join(' ')} s before`);
  assert(leads.length > 0 && leads[0] >= 0.5 && leads[Math.floor(leads.length / 2)] >= 1);
});
test('Reading first does no harm: 30 s before the first strike', () => {
  const ends = [];
  for (let seed = 1; seed <= 12; seed++) {
    const s = W.create({ seed }), hand = W.bot(1);
    for (let k = 0; k < 30 / W.STEP; k++) W.step(s, {});
    assert.equal(s.phase, 'ready');
    while (!W.result(s)) W.step(s, hand(s));
    ends.push(s.end.ok && s.firstGood > 0 && s.firstGood < 10);
  }
  assert(ends.every(Boolean));
});
// The hand on the keys (weld-core.js, byKeys, greenOf) with people who are about 0.35 s late (weld-keys.mjs). Before it was helped, those who do one thing at a time burned through in 13 of 15 runs.
const onKeys = (manner, n = 30) => { const all = Array.from({ length: n }, (unused, i) => runKeys(W, newcomer({ seed: 101 + i, ...manner }), { seed: 101 + i })), scores = all.map((r) => r.score).sort((a, b) => a - b); return { ok: all.filter((r) => r.ok).length / n, middle: scores[n >> 1], least: scores[Math.floor(n / 5)], burned: all.filter((r) => r.code === 'burned').length / n }; };
test('Somebody new to it who has only the keys joins it in four of five runs, whichever way they press them', () => {
  for (const way of ['one', 'two', 'holds']) { const r = onKeys({ way }); assert(r.ok >= 0.8 && r.burned === 0 && r.least > 5000 && r.middle > 5500 && r.middle < 8500, `${way} ${JSON.stringify(r)}`); }
});
test('The help for keys is a little one: with the current never turned most runs fail, slow hands burn through', () => {
  const one = onKeys({ way: 'one', heeds: false }), two = onKeys({ way: 'two', heeds: false }), late = onKeys({ way: 'one', heeds: false, late: 0.5 }, 10); assert(one.ok <= 0.55 && two.ok <= 0.65 && late.ok <= 0.1 && late.burned >= 0.5, JSON.stringify([one, two, late]));
});
test('The keys: a press goes to the ring and rests there, held it goes on slowly, the current eases only when no key is down', () => {
  const fresh = () => { const s = W.create({ seed: 1 }); for (let i = 0; i < 90; i++) W.step(s, { x: 2, y: 0, current: 0.6, arc: true, rod: false }); s.ring.x = 4.25; return [s, { x: 2, y: 0, current: 0.6, to: 0, rests: 0 }]; };
  { const [s, h] = fresh(); W.byKeys(h, s, { along: 1 }); for (let i = 0; i < 120; i++) W.byKeys(h, s, {}); assert.equal(h.x, 4.25); s.ring.x = 6.5; for (let i = 0; i < 60; i++) W.byKeys(h, s, {}); assert.equal(h.x, 4.25, 'the next ring needs a press of its own'); }
  { const [s, h] = fresh(); for (let i = 0; i < 60; i++) W.byKeys(h, s, { along: 1 }); near(h.x, 4.25 + 0.2 + W.KEYS.past * (1 - 2.45 / W.DESK.keyAlong), 0.08); W.byKeys(h, s, { along: -1 }); const x = h.x; for (let i = 0; i < 30; i++) W.byKeys(h, s, {}); assert.equal(h.x, x, 'back is only back'); }
  { const [s, h] = fresh(); s.t = 9; const moved = (keys, n = 60) => { const was = h.current; for (let i = 0; i < n; i++) W.byKeys(h, s, { best: 0.3, ...keys }); return h.current - was; }; near(moved({}), -W.KEYS.ease, 1e-6); near(moved({ turn: -1 }), -W.KEYS.turn, 1e-6); near(moved({}, 18), 0, 1e-6); h.current = 0.3; near(moved({}), 0, 1e-9); h.current = 0.2; near(moved({ turn: -1 }), -W.KEYS.beyond, 1e-6); near(moved({ turn: 1 }, 6), W.KEYS.turn / 10, 1e-6); }
});
test('Mouse and glass are not helped: the green range follows the pool alone, as before', () => {
  const s = W.create({ seed: 4 }), bot = W.bot(0.7); let best = 0.6, was = 0.6; const clampTo = (v, a, b) => Math.min(b, Math.max(a, v));
  while (!W.result(s) && s.t < 20) { W.step(s, bot(s)); best = W.greenOf(best, s, W.STEP); if (s.torch.on && s.pool.on && s.t >= 2.5) { const c = s.torch.current; let aim = clampTo(c + 0.16 * (4.7 - s.pool.width) - (s.pool.sag > 0.15 ? 0.08 : 0), 0.15, 0.85); if (s.cue === 'hot') aim = Math.min(aim, c - 0.12); else if (s.cue === 'cold') aim = Math.max(aim, c + 0.12); was += (aim - was) * (1 - Math.exp(-W.STEP / (s.cue === 'hot' || s.cue === 'cold' ? 0.25 : 0.6))); } assert.equal(best, was); }
});
test('The current for a pace (suits) stays with what the model needs', () => {
  for (const pace of [1.6, 2.2, 3]) { const s = W.create({ seed: 3 }); let x = 2, sum = 0; const need = {}; while (!W.result(s) && s.x !== null && x < 66) { if (s.t > 1) x += pace * W.STEP; const e = 4.7 - s.pool.width; if (s.pool.on && s.t > 1.5) sum += e * W.STEP * 0.12; const c = clamp(0.5 + 0.12 * e + sum - (s.pool.root > 4.2 ? 0.05 : 0)); (need[Math.round(x / 10) * 10] ||= []).push(c); W.step(s, { x, y: 0, current: Math.max(0.05, c), arc: true, rod: s.pool.width > 3.6 && (x - 2) % 2.25 < 0.073 * pace && x > 2.05 }); }
    for (const at of [10, 20, 30, 40, 50, 60]) { const mean = need[at].reduce((a, b) => a + b, 0) / need[at].length, off = W.suits(pace, at) - mean; assert(off < 0.05 && off > -0.15, `${pace} mm/s at ${at} mm: ${mean.toFixed(2)}, ${off.toFixed(2)}`); } }
});
// ---- the ring ----
// Somebody who only does what the picture says: brings the torch to the ring, taps when it is lit, turns the current when told, all of it late and a little beside.
const follower = ({ seed, react = 0.3, miss = 0.35, heeds = 1 }) => {
  let r = seed * 7919 + 13, x = W.RING_FROM, c = W.DEFAULT_CURRENT, target = x, off = 0, tapAt = -1, tapTo = -1, said = '', since = 0; const seen = [], next = () => (r = (r * 16807) % 2147483647) / 2147483647, spread = () => (next() + next() + next() - 1.5) * 2;
  return (s) => {
    seen.push([s.ring.x, s.ring.lit, s.cue]); if (seen.length > react / W.STEP) seen.shift(); const [at, lit, cue] = seen[0];
    if (at !== target) { target = at; off = miss * spread(); } x += Math.max(-8 * W.STEP, Math.min(8 * W.STEP, (target + off - x) * 0.12));
    if (lit && tapAt === -1) tapAt = s.t + 0.05 + 0.1 * next(); if (tapAt >= 0 && s.t > tapAt) { tapTo = s.t + 0.08; tapAt = -2; } if (!lit) tapAt = -1;
    if (cue !== said) { said = cue; since = s.t; } if (heeds && (cue === 'hot' || cue === 'cold') && s.t - since > heeds) { c += cue === 'hot' ? -0.09 : 0.09; since = s.t - heeds * 0.4; }
    return { x, y: 0, current: c, arc: true, rod: s.t < tapTo };
  };
};
test('The ring teaches it: who only follows ring and words makes the seam, who never turns the current burns through', (t) => {
  const seeds = Array.from({ length: 10 }, (u, i) => i + 1), played = (more) => seeds.map((seed) => W.result(run(follower({ seed, ...more }), { seed })));
  const follows = played({}), stuck = played({ heeds: 0 }); t.diagnostic(`follows: ${follows.map((r) => r.score).join(' ')}; never turns the current: ${stuck.map((r) => r.score).join(' ')}`);
  assert(follows.filter((r) => r.ok).length >= 9 && mean(follows.map((r) => r.row)) > 15); assert(stuck.filter((r) => r.ok).length <= 3); assert(mean(follows.map((r) => r.score)) > mean(stuck.map((r) => r.score)) + 1500);
});
test('Coins go from ring to ring; a skipped ring ends the row, a coin beside it does not count', () => {
  const s = W.create({ seed: 4 }), me = follower({ seed: 4, miss: 0 }), places = []; let was = s.ring.x;
  while (s.t < 9) { W.step(s, me(s)); for (const e of s.events) if (e.type === 'dab') { assert(e.grade > 0 && e.row === s.ring.row); places.push(s.ring.x - was); was = s.ring.x; } }
  assert(places.length > 6 && places.every((d) => Math.abs(d - W.PITCH) < 1e-9)); const row = s.ring.row; assert(row > 6);
  const x = s.torch.x; for (let i = 0; i < 60; i++) W.step(s, { x: x + 5 * i / 60, y: 0, current: 0.5, arc: true, rod: false }); assert.equal(s.ring.row, 0); assert.equal(s.ring.best, row); assert(s.ring.x >= s.torch.x - 1.8, 'the ring stays behind');
});
test('The ring never waits on a hole, and a nervous double click is not two coins', () => {
  const s = W.create({ seed: 2 }); while (!s.hole.includes(1) && s.t < 40) W.step(s, { x: 8, y: 0, current: 0.8, arc: true, rod: false }); assert(s.hole.includes(1));
  for (let i = 0; i < 20; i++) W.step(s, { x: 9, y: 0, current: 0.5, arc: true, rod: false }); assert(!s.hole[Math.round(s.ring.x / STATION - 0.5)], 'the ring stands on a hole');
  const taps = (gap) => { const q = W.create({ seed: 3 }); while (q.t < 2.4) W.step(q, { x: W.RING_FROM, y: 0, current: 0.6, arc: true, rod: (q.t > 1.5 && q.t < 1.56) || (gap && q.t > 1.5 + gap && q.t < 1.56 + gap) }); return q; };
  const one = taps(0), two = taps(0.16); assert.equal(one.rod.dabs, 1); assert.equal(two.rod.dabs, 1); assert(two.rod.used < 1.6 * one.rod.used);
});
test('A step is cheap', (t) => {
  const inputs = [], s = run((state) => { inputs.push(steady()(state)); return inputs.at(-1); });
  const again = W.create({ seed: 1 }), from = process.hrtime.bigint();
  for (const input of inputs) W.step(again, input);
  const rate = inputs.length / (Number(process.hrtime.bigint() - from) / 1e9);
  t.diagnostic(`${Math.round(rate)} steps a second (60 are needed)`); assert(rate > 1200); assert.deepEqual(again.height, s.height);
});
