// The tour engine's opt-in features of 2026-12-21 (project-model-tour-20261221.js): a beat's own camera path and drift,
// the light track, the explode groups, and the loader of a tour's own models. All are functions of the
// tour's time alone, and a tour that uses none of them builds the timeline it built before. What they look like, and
// that the order of seeks does not matter, is checked in Chrome (tools/hero-tests/model-tour-engine.test.cjs).
//
//   node --test tools/room-tests/model-tour-engine.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { buildTimeline, cameraAt, holdEase, viewState, stateView, blendState, trackAt, driftState, cameraMoves, smoothSamples, sampleAt, lightAt, LIGHT_BASE, explodeAt, explodeOffset, memberOut, tourConflicts } from '../../project-model-tour-20261221.js';
import { TOUR as STEERING } from '../../project-model-tour-steering-20261221.js';
import { TOUR as VINE } from '../../project-model-tour-vineRobot-20261221.js';
import { fixtureGlb } from '../model-tour/fixture-glb.mjs';

const root = new URL('../../', import.meta.url), read = (name) => fs.readFile(new URL(name, root), 'utf8');
const near = (a, b, eps, message) => assert(Math.abs(a - b) <= eps, `${message}: ${a} vs ${b}`);
const len = (v) => Math.hypot(...v), unit = (v) => v.map((c) => c / len(v)), dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
// Steering's beats without its own moving views, light and explode keys (its opening, Design beats and finale have them).
const PLAIN = { ...STEERING, explode: undefined, beats: STEERING.beats.map(({ light, explode, ...beat }) => ({ ...beat, camera: (({ path, drift, glide, ...camera }) => camera)(beat.camera) })) };
// A tour with one beat changed (steering's, which has every kind of beat).
const changed = (changes, tour = {}) => buildTimeline({ ...PLAIN, ...tour, beats: PLAIN.beats.map((beat) => (changes[beat.id] ? { ...beat, ...changes[beat.id](beat) } : beat)) });
// A view looking along -z from the given side, framing `anchor` at the stage place (sx, sy).
const view = (z, anchor, viewHeight, [sx, sy] = [0, 0]) => {
  const Z = unit(z), up = [0, 1, 0], X = unit([up[1] * Z[2] - up[2] * Z[1], up[2] * Z[0] - up[0] * Z[2], up[0] * Z[1] - up[1] * Z[0]]), Y = [Z[1] * X[2] - Z[2] * X[1], Z[2] * X[0] - Z[0] * X[2], Z[0] * X[1] - Z[1] * X[0]];
  return viewState({ z: Z, up: Y, target: anchor.map((v, i) => v - (X[i] * sx + Y[i] * sy) * viewHeight), viewHeight }, anchor);
};
const place = (state, point) => { const v = stateView(state), d = point.map((c, i) => c - v.target[i]); return [dot(d, v.x) / v.viewHeight, dot(d, v.y) / v.viewHeight]; };

test('A tour that uses none of it has none of it; the released tours ask for nothing the page must not show', () => {
  for (const tour of [VINE, PLAIN]) {
    const timeline = buildTimeline(tour);
    for (const key of ['cameraTracks', 'light', 'explode']) assert(!(key in timeline), `${tour.key}: ${key}`);
    assert.equal(lightAt(timeline, 3), null); assert.equal(explodeAt(timeline, 3), null); assert.deepEqual(cameraMoves(timeline), []);
  }
  for (const tour of [STEERING, VINE]) assert.deepEqual(tourConflicts(buildTimeline(tour)), [], tour.key);
});

test('A view and its blend: there and back, the shorter turn, and a zoom about a fixed place on the stage', () => {
  const a = view([0.3, 0.2, 1], [1, 2, 3], 4, [0.1, -0.05]), back = stateView(a);
  near(back.viewHeight, 4, 1e-9, 'height'); const again = place(a, [1, 2, 3]); near(again[0], 0.1, 1e-9, 'x'); near(again[1], -0.05, 1e-9, 'y');
  const wide = view([0, 0, 1], [0, 0, 0], 4), close = view([0, 0, 1], [1.2, 0.4, 0], 0.4);
  assert.deepEqual(blendState(wide, close, 0), wide); assert.deepEqual(blendState(wide, close, 1), close);
  // The close-up's subject goes straight to its place and never off the stage on the way (a plain mix takes it 1.5 stages out).
  let last = place(wide, [1.2, 0.4, 0])[0];
  for (let e = 0.05; e < 1; e += 0.05) { const x = place(blendState(wide, close, e), [1.2, 0.4, 0])[0]; assert(x <= last + 1e-9 && x >= -1e-9, `at ${e.toFixed(2)}: ${x}`); last = x; }
});

test('A path passes through its keys with one continuous velocity, stops only where it is told to, and never overshoots', () => {
  const states = [view([0, 0.3, 1], [0, 0, 0], 4), view([0.5, 0.3, 1], [0.6, 0.1, 0], 1), view([0.8, 0.2, 1], [0.9, 0.3, 0], 0.6), view([0.2, 0.6, 1], [0, 0, 0], 3)];
  const keys = [{ t: 1, leave: 1 }, { t: 2, leave: 2 }, { t: 3.2, leave: 3.2 }, { t: 5, leave: 5 }], state = (j) => states[j], at = (list, t) => trackAt(list, t, state);
  keys.forEach((key, j) => { const got = at(keys, key.t); got.q.forEach((v, i) => near(Math.abs(v), Math.abs(states[j].q[i]), 1e-9, `key ${j}`)); near(got.h, states[j].h, 1e-9, `key ${j}`); });
  const flat = (s) => [...stateView(s).z, ...stateView(s).target, s.h], h = 1e-4, rate = (list, t) => flat(at(list, t + h)).map((v, i) => (v - flat(at(list, t - h))[i]) / (2 * h));
  const speed = (list, t) => len(rate(list, t));
  let before = rate(keys, 0.8), largest = 0;
  for (let t = 0.8; t < 5.3; t += 0.005) { const now = rate(keys, t); largest = Math.max(largest, len(now.map((v, i) => v - before[i]))); before = now; }
  assert(largest < 0.12, `the velocity never jumps (${largest.toFixed(3)} in 5 ms)`);
  assert(speed(keys, 2) > 0.3 && speed(keys, 1) < 0.01 && speed(keys, 5) < 0.01, 'moving through a middle key, still at both ends');
  const stops = keys.map((key, j) => (j === 1 ? { ...key, leave: 2.4, stop: true } : key));
  assert(speed(stops, 2) < 0.01 && speed(stops, 2.2) < 1e-6 && speed(stops, 2.4) < 0.01, 'a held key');
  for (let t = 1; t <= 5; t += 0.01) { const s = at(keys, t).h; assert(s <= Math.log(4) + 1e-9 && s >= Math.log(0.6) - 1e-9, `no wider and no closer than its keys at ${t.toFixed(2)}`); }
});

test('A slow move goes one way, lands on the beat\'s own view, and keeps the framed point where it is on the stage', () => {
  let last = 0, rate = 0;
  for (let u = 0; u <= 1.0001; u += 0.01) { const v = holdEase(u); assert(v >= last - 1e-12); assert(u === 0 || Math.abs((v - last) / 0.01 - rate) < 0.15, 'its speed does not jump'); rate = u === 0 ? 0 : (v - last) / 0.01; last = v; }
  near(holdEase(0), 0, 1e-12, 'start'); near(holdEase(1), 1, 1e-9, 'end');
  const own = view([0.2, 0.3, 1], [1, 2, 3], 2, [0.12, 0.04]), drift = { t0: 2, t1: 8, push: 0.1, arc: 6, tilt: 2, ramp: 0.35, base: -1 };
  const landed = driftState(own, [drift], 8); landed.q.forEach((v, i) => near(Math.abs(v), Math.abs(own.q[i]), 1e-9, 'lands on its view')); near(landed.h, own.h, 1e-9, 'at its width');
  let wide = Infinity, turned = Infinity;
  for (let t = 2; t <= 8; t += 0.1) {
    const s = driftState(own, [drift], t), p = place(s, [1, 2, 3]); near(p[0], 0.12, 1e-9, 'x'); near(p[1], 0.04, 1e-9, 'y');
    const angle = Math.acos(Math.min(1, dot(stateView(s).z, stateView(own).z))); assert(s.h <= wide + 1e-12 && angle <= turned + 1e-9, 'one way'); wide = s.h; turned = angle;
  }
  near(Math.exp(driftState(own, [drift], 2).h) / 2, 1.1, 1e-9, 'from a tenth wider'); near(Math.acos(dot(stateView(driftState(own, [drift], 2)).z, stateView(own).z)) * 180 / Math.PI, Math.hypot(6, 2), 0.05, 'from 6 and 2 degrees round');
});

test('A path\'s and a drift\'s keys join the beat\'s own; the travels in and out are as they were', () => {
  const plain = buildTimeline(PLAIN), timeline = changed({
    'made-weld-mount': (beat) => { const { before, path, drift, ...camera } = beat.camera; return { camera: { ...camera, path: [{ t: 1.4, margin: 1.1 }, { t: 2.4, aim: 'pool', span: 0.1, follow: [1.5, 3.3] }, { t: 4, hold: 0.4 }, { t: 5.2 }], drift: { push: 0.05, from: 5.2, to: 8 } } }; },
    fea: (beat) => ({ field: null, overlays: [], camera: { ...beat.camera, drift: { push: 0.08, arc: 5 } } }) });
  const index = timeline.beats.findIndex((beat) => beat.id === 'made-weld-mount'), beat = timeline.beats[index], track = timeline.cameraTracks[timeline.keyOf[index]];
  assert.equal(track.keys.length, 4); assert.deepEqual(track.keys.map(({ t }) => +(t - beat.start).toFixed(6)), [1.4, 2.4, 4, 5.2]); assert(track.keys[2].stop && track.keys[2].leave - track.keys[2].t > 0.39);
  const extra = timeline.extraKeys.filter((entry) => track.keys.some(({ key }) => key === entry.key)); assert.equal(extra.length, 4, 'fitted like any other key');
  assert.deepEqual(extra[1].camera.at, [2.4], 'an aim is taken at its own time'); assert.deepEqual(extra[0].camera.fit, beat.camera.fit, 'a key keeps what it does not say');
  assert(!extra.some(({ camera }) => camera.path || camera.drift || camera.before));
  const hold = timeline.beats.find((item) => item.id === 'fea'), drift = timeline.cameraTracks[timeline.keyOf[timeline.beats.indexOf(hold)]].drifts[0];
  assert(drift.t0 < hold.travel[1] && drift.t0 > hold.travel[0] && drift.t1 === hold.caption[1], 'a drift starts under the travel in and lands as the words go');
  for (const t of [0, 5.5, 30, hold.travel[0] + 0.3]) { const { from, to, u } = cameraAt(timeline, t), was = cameraAt(plain, t); assert.deepEqual([from, to, u], [was.from, was.to, was.u], `the travel at ${t}`); }
  const mount = (camera) => () => changed({ 'made-weld-mount': (item) => ({ camera: { ...item.camera, ...camera } }) });
  assert.throws(() => changed({ 'made-weld-mount': (item) => ({ camera: { ...item.camera, before: { swing: [1, 2], dir: [0, 0, 1] }, path: [{ t: 1 }] } }) }), /camera\.before/); assert.throws(mount({ before: undefined, path: [{ t: 2 }, { t: 1 }] }), /time order/); assert.throws(mount({ before: undefined, path: [{ t: 2, follow: true }] }), /aim/);
  assert.throws(() => changed({ validation: () => ({ camera: { home: true, drift: { push: 0.1 } } }) }), /view of its own/);
});

test('A followed point reaches the camera smoothed, and is read the same whatever was read before', () => {
  const step = 1 / 30, jerky = Array.from({ length: 121 }, (unused, i) => [i < 60 ? 0 : 1, 0, 0]), smooth = smoothSamples(jerky, step, 0.5);
  let largest = 0; for (let i = 1; i < smooth.length; i++) largest = Math.max(largest, smooth[i][0] - smooth[i - 1][0]);
  assert(largest < 0.15 && smooth[0][0] === 0 && smooth.at(-1)[0] === 1, `a step becomes a slope (${largest.toFixed(3)} a sample)`);
  const track = Array.from({ length: 40 }, (unused, i) => [Math.sin(i / 6), i / 10, 0]);
  near(sampleAt(track, step, 2, 2 + 7 * step)[0], track[7][0], 1e-12, 'its samples'); assert.deepEqual(sampleAt(track, step, 2, -5), track[0]); sampleAt(track, step, 2, 99).forEach((v, i) => near(v, track.at(-1)[i], 1e-9, 'its end'));
  const rate = (t) => (sampleAt(track, step, 2, t + 1e-5)[0] - sampleAt(track, step, 2, t - 1e-5)[0]) / 2e-5; near(rate(2 + 9 * step - 2e-5), rate(2 + 9 * step + 2e-5), 0.02, 'one rate across a sample');
});

test('The light is the page\'s own (null) until a key moves it, at the tour\'s ends, and over a coloured field', () => {
  const timeline = changed({ fea: () => ({ field: null, light: { softbox: [[1, 0], [2, 1], [5, 1], [6, 0]], turn: [[1, -60], [6, 60]], key: [[1, 1], [2, 0.5], [6, 1]] } }) }, {});
  const beat = timeline.beats.find((item) => item.id === 'fea'), at = (t) => lightAt(timeline, beat.start + t);
  for (const t of [0, 0.5, 1, 6, 7]) if (at(t)) assert.fail(`the page's own at ${t}`);
  assert.equal(lightAt(timeline, 0), null); assert.equal(lightAt(timeline, timeline.duration), null);
  assert.deepEqual([at(3).softbox, at(2).key, at(3).fill], [1, 0.5, 1]); near(at(3.5).turn, 0, 1e-9, 'half way round'); assert.deepEqual(Object.keys(at(3)), Object.keys(LIGHT_BASE));
  assert.deepEqual(tourConflicts(timeline), []);
  const over = changed({ fea: () => ({ light: { room: [[0, 0.5]] } }) }), fea = over.beats.find((item) => item.id === 'fea');
  assert.equal(lightAt(over, fea.holdTime), null, 'whatever its keys say'); assert(tourConflicts(over).some((line) => /fea.*coloured field/.test(line)) && tourConflicts(over).some((line) => /start or end/.test(line)));
  assert.throws(() => changed({ fea: () => ({ light: { rim: [[0, 1]] } }) }), /no light called rim/);
});

test('A camera that moves while a legend is read is reported', () => {
  const timeline = changed({ fea: (beat) => ({ camera: { ...beat.camera, drift: { push: 0.05 } } }) });
  assert(tourConflicts(timeline).some((line) => /legend/.test(line)));
});

test('Explode groups: members leave in order, each with its own ease, come back the last first, and add up', () => {
  const explode = { column: { stagger: 0.5, members: [{ parts: ['a', 'g'], by: [0, 0, 2] }, { parts: ['b'], axis: [3, 0, 0], distance: 1 }, { parts: ['c'], by: [0, 1, 0] }] }, all: { members: [{ parts: ['g'], by: [1, 0, 0] }] } };
  const timeline = changed({ bends: () => ({ explode: { column: [[1, 0], [2, 1], [3, 1], [4, 0]], all: [[2.5, 0], [2.6, 1], [3.9, 1], [4, 0]] } }) }, { explode }), beat = timeline.beats.find((item) => item.id === 'bends'), at = (t) => explodeAt(timeline, beat.start + t);
  assert.equal(at(1), null); assert.equal(at(4.01), null); assert.equal(explodeAt(timeline, 0), null); assert.equal(explodeAt(timeline, timeline.duration), null);
  assert.deepEqual(at(3).offsets.get('b'), [1, 0, 0]); assert.deepEqual(at(3).offsets.get('a'), [0, 0, 2]);
  const part = (t) => ['a', 'b', 'c'].map((name) => len(at(t)?.offsets.get(name) || [0, 0, 0]));
  assert(part(1.3)[0] > 0 && part(1.3)[1] < 0.2 && part(1.3)[2] === 0, 'one after another'); part(1.3).forEach((v, i) => near(v, part(3.7)[i], 1e-9, 'and back the same way'));
  assert.deepEqual(explodeOffset(at(3), 'a', 'g'), [1, 0, 4], 'a part\'s own and its group\'s'); assert.deepEqual(explodeOffset(at(3), 'z', 'g'), [1, 0, 2]); assert.equal(explodeOffset(at(3), 'z', 'y'), null); assert.equal(explodeOffset(null, 'a', 'g'), null);
  assert.notEqual(at(1.3).key, at(1.4).key); for (let i = 0; i < 3; i++) { near(memberOut(0, i, 3, 0.5), 0, 0, 'together'); near(memberOut(1, i, 3, 0.5), 1, 1e-12, 'apart'); }
  assert.deepEqual(tourConflicts(timeline), []); assert(tourConflicts(changed({ bends: () => ({ explode: { all: [[1, 0], [2, 1]] } }) }, { explode })).some((line) => /not together/.test(line)));
  assert.throws(() => changed({ bends: () => ({ explode: { other: [[0, 1]] } }) }, { explode }), /no explode group/);
});

test('The loader puts a packed file back to plain glTF, and is only asked for after the first frame', async () => {
  const source = (await read('project-model-tour-assets-20261221.js')).replace(/^import .*$/gm, '').replace(/^const V = .*$/m, '');
  const { unpack } = await import(`data:text/javascript,${encodeURIComponent(source)}`);
  const plain = fixtureGlb(), packed = fixtureGlb({ packed: true }), bin = (buffer) => { const n = buffer.readUInt32LE(12); return buffer.subarray(20 + n + 8); };
  assert.notDeepEqual(bin(packed), bin(plain)); const copy = packed.buffer.slice(packed.byteOffset, packed.byteOffset + packed.length);
  assert.deepEqual(Buffer.from(bin(Buffer.from(unpack(copy)))), Buffer.from(bin(plain)));
  assert.throws(() => unpack(new ArrayBuffer(32)), /GLB/);
  const render = await read('project-model-tour-render-20261221.js');
  assert.doesNotMatch(render, /^import .*(assets-20261221|GLTFLoader)/m, 'never with the renderer');
  const after = render.slice(render.indexOf('    afterRender({')); assert.match(after.slice(0, after.indexOf('attach(next)')), /if \(assets && !assets\.asked && !lastState\?\.still\) idleCall\(/, 'asked for in idle time once a frame is drawn, but for a visitor who has asked for less motion (wow-20261222: with their first step that shows one)');
  assert.equal(render.match(/project-model-tour-assets-20261221\.js'\)/g).length, 1);
});

test('playback slips on a missed frame and starts fresh after a stall', async () => {
  const { playbackStep } = await import('../../project-model-tour-20261221.js');
  assert.equal(playbackStep(0, 4600), 0);
  assert.equal(playbackStep(4600, 4616), 0.016);
  assert.equal(playbackStep(4616, 4780), 1 / 30);
  assert.equal(playbackStep(4780, 4796), 0.016);
  assert.equal(playbackStep(4796, 4780), 0);
});
