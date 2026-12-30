// The sound of the electric drive, what can be known without a browser: the chosen drive, the cars beside, and that a voice asks for nothing impossible and leaves nothing running.
// (How it sounds is measured in Chrome: motor-browser.cjs.)   node --test tools/play-tests/race-motor.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CUES, DRIVE, SURFACES, hearRivals, motor, turnsAt } from '../../play/20270119/race-motor.js';

const here = new URL('./', import.meta.url), text = (path) => readFileSync(new URL(path, here), 'utf8');

// a context that only writes down what is asked of it
function silent() {
  const log = { asked: 0, wrong: [], running: new Set() }, context = { currentTime: 0, sampleRate: 8000 };
  const param = (value = 0) => ({ value, setTargetAtTime(v, t, lag) { log.asked++; if (![v, t, lag].every(Number.isFinite) || lag <= 0) log.wrong.push([v, t, lag]); }, setValueAtTime(v) { if (!Number.isFinite(v)) log.wrong.push(v); }, exponentialRampToValueAtTime(v) { if (!(v > 0)) log.wrong.push(v); }, cancelScheduledValues() {} });
  const node = (more = {}) => ({ to: new Set(), connect(other) { this.to.add(other); return other; }, disconnect(other) { if (other) this.to.delete(other); else this.to.clear(); }, ...more }), source = (more) => { const s = node({ ...more, start() { log.running.add(s); }, stop() { log.running.delete(s); } }); return s; };
  Object.assign(context, { createBuffer: (channels, length, rate) => { const data = Array.from({ length: channels }, () => new Float32Array(length)); return { length, sampleRate: rate, getChannelData: (k) => data[k], copyToChannel: (from, k) => data[k].set(from) }; }, createPeriodicWave: (re, im) => { if (![...re, ...im].every(Number.isFinite)) log.wrong.push('wave'); return {}; }, createGain: () => node({ gain: param(1) }), createBiquadFilter: () => node({ frequency: param(350), Q: param(1), gain: param() }), createStereoPanner: () => node({ pan: param() }), createWaveShaper: () => node(), createConvolver: () => node(), createOscillator: () => source({ frequency: param(440), setPeriodicWave() {} }), createBufferSource: () => source({ playbackRate: param(1) }), createConstantSource: () => source({ offset: param(1) }) });
  return { context, log };
}

test('the chosen drive: one ratio, a top of 110 km/h, and the numbers the notes and the browser test use', () => {
  assert.ok(Math.abs(DRIVE.top * 3.6 - 110) < 1e-9); assert.ok(Math.abs(turnsAt(1) - 82.26) < 0.05, `${turnsAt(1)}`);
  for (const share of [0.1, 0.37, 0.5, 0.92]) assert.ok(Math.abs(turnsAt(share) / turnsAt(1) - share) < 1e-12); assert.equal(turnsAt(0), 0);
  const top = turnsAt(1); assert.ok(DRIVE.pairs * top < 1000 && DRIVE.teeth[0] * top < 2000, 'the strong notes stay under 2 kHz'); assert.ok(DRIVE.carrier > 6000);
});

test('nothing it is given makes it ask for a number that is none; what does not change is not asked again', () => {
  const { context, log } = silent(), voice = motor({ top: 30 })(context, { }), odd = [undefined, null, {}, { speed: 0 }, { speed: 30, push: 1 }, { speed: -4 }, { speed: 90, push: 3, brake: -1 }, { speed: 12, slip: { front: 0.4 } }, { speed: 12, slip: 2 }, { speed: 20, surface: 'moon' }, { speed: 20, surface: null }, { speed: 20, surface: { grass: 0.5, gravel: 0.5 } }, { speed: 20, kerb: 1, air: true, tow: 1, turn: -5 }, { speed: 20, rivals: [] }, { speed: 20, rivals: [{ near: 1 }, { near: 0.4, side: -3, speed: 9, push: 0, bend: 1.1 }, { near: 1 }] }, { rest: true }, { speed: 5, level: 0.4, ready: 0.5 }];
  for (const values of odd) { context.currentTime += 0.3; voice.set(values); } assert.deepEqual(log.wrong, []);
  voice.set({ speed: 21, push: 0.8 }); log.asked = 0; for (let i = 0; i < 10; i++) voice.set({ speed: 21, push: 0.8 }); assert.ok(log.asked <= 20, `${log.asked} requests for ten equal frames: only the hand that keeps it alive`); voice.stop();
});

test('stop() leaves nothing running; at rest it hangs on nothing', async () => {
  const { context, log } = silent(), out = { }, voice = motor({ top: 30 })(context, out); voice.set({ speed: 20, push: 1 }); assert.ok(log.running.size > 15); voice.set({ rest: true }); await new Promise((go) => setTimeout(go, 800)); voice.set({ speed: 20 }); voice.set({ rest: true }); voice.stop(); assert.equal(log.running.size, 0);
});

test('the cars beside: the nearest two, left and right, higher as they come and lower as they go', () => {
  const ear = { x: 0, y: 1, z: 0 }, right = { x: 1, z: 0 }, moving = { x: 0, z: 0 }, car = (x, z, vz) => ({ x, y: 1, z, vx: 0, vz, push: 1 });
  const [one, two] = hearRivals([car(40, 40, 0), car(-6, 0, 20), car(3, 10, -20), car(300, 0, 0)], ear, right, moving); assert.ok(one.d < two.d); assert.ok(one.side < -0.9 && two.side > 0); assert.ok(two.bend > 1.05 && Math.abs(one.bend - 1) < 0.01); assert.equal(one.speed, 20);
  assert.equal(hearRivals([car(300, 0, 0)], ear, right, moving).length, 0); assert.ok(hearRivals([car(3, -10, -20)], ear, right, moving)[0].bend < 0.95);
  const same = hearRivals([car(3, 10, -20)], ear, right, { x: 0, z: -20 })[0]; assert.ok(Math.abs(same.bend - 1) < 1e-6, 'one that drives as I do keeps its note');
  const near = [1, 5, 15, 40, 69].map((z) => hearRivals([car(0.1, z, 0)], ear, right, moving)[0].near); near.forEach((v, i) => assert.ok(v > 0 && v <= 1 && (i === 0 || v < near[i - 1])));
  const list = []; assert.equal(hearRivals([car(1, 1, 1)], ear, right, moving, { list }), list, 'the same list again, nothing new every frame');
});

test('the words: every cue asks for finite numbers, and none takes a name of the frame', () => {
  const taken = [...text('../../play/20270119/audio.js').matchAll(/^\s{2,}(\w+)\(s[,)]/gm)].map((m) => m[1]); assert.deepEqual(Object.keys(CUES).sort(), ['cone', 'contactor', 'knock', 'pass', 'scrape', 'stone']); for (const name of Object.keys(CUES)) assert.ok(!taken.includes(name), name);
  for (const make of Object.values(CUES)) { const parts = [], s = { tone: (o) => parts.push(o), noise: (o) => parts.push(o) }; make(s, { gain: 1, rate: 1, delay: 0 }); assert.ok(parts.length); for (const p of parts) for (const v of Object.values(p)) assert.ok(typeof v !== 'number' || Number.isFinite(v)); }
  assert.deepEqual(Object.keys(SURFACES), ['tarmac', 'concrete', 'grass', 'gravel']);
});

test('an electric car: no word of another kind of car in the file, its tools or its chapter', () => {
  const chapter = text('../studio-play-20270119/README.md').split(/^## The electric drive$/m)[1]?.split(/^## /m)[0]; assert.ok(chapter, 'the README has its chapter');
  for (const [name, words] of [['race-motor.js', text('../../play/20270119/race-motor.js')], ['motor-render.cjs', text('../studio-play-20270119/motor-render.cjs')], ['motor-look.py', text('../studio-play-20270119/motor-look.py')], ['the chapter', chapter]]) { const found = words.match(/\b(engines?|gears?|gearbox|revs?|rpm|shift(s|ed|ing)?|regen\w*|recuperat\w*|recovers? (braking )?energy)\b/i); assert.equal(found, null, `${name}: ${found?.[0]}`); }
  assert.ok(!/Math\.random/.test(text('../../play/20270119/race-motor.js')));
});
