// The scene of FULL THROTTLE without a browser: its files, its cameras on the real circuit, hands, what one hears, the cars' lists, words, weight on the wire.
// node --test tools/play-tests/drive-scene.test.mjs      (in Chrome: drive-browser.cjs; the rules: drive-core.test.mjs)
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gunzipSync, gzipSync } from 'node:zlib';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..'), PLAY = join(ROOT, 'play', '20270204'), ASSETS = join(ROOT, 'assets', 'play', '20270122', 'drive'), NOTES = readFileSync(join(ROOT, 'tools', 'studio-play-20270119', 'drive.md'), 'utf8');
const base = join(ROOT, 'vendor', 'three', '0.185.0'), THREE_AT = pathToFileURL(join(base, existsSync(join(base, 'build')) ? 'build/three.module.js' : 'three.module.js')).href;
registerHooks({ resolve: (name, context, next) => (name === 'three' ? { url: THREE_AT, shortCircuit: true } : next(name, context)) });
const FILES = readdirSync(PLAY).filter((f) => /^drive.*\.(js|css)$/.test(f)), read = (f) => readFileSync(join(PLAY, f), 'utf8'), load = (f) => import(pathToFileURL(join(PLAY, f)).href);
const THREE = await import('three'), core = await load('drive-core.js'), track = await load('drive-track.js'), field = await load('drive-field.js'), { createEyes, CHASE, LEAVES, WATCH } = await load('drive-eyes.js'), { RUSH } = await load('race-rush.js'), { gripAt, figure } = await load('drive-dial.js'), { createHands } = await load('drive-hands.js'), { hearRivals, heard, pushOf } = await load('drive-sound.js'), { newCar, TOP, CAR } = await load('drive-car.js'), { RIVALS } = await load('drive-rivals.js'), { PEOPLE } = await import(pathToFileURL(join(ROOT, 'tools', 'play-tests', 'drive-people.mjs')).href);
const way = track.road(), roadAt = (s, across = 0) => { const p = track.placeAt(way, s, across); return { x: p.y, y: p.z, z: p.x, heading: p.heading, pitch: p.pitch, roll: p.roll }; }, ground = (x, z) => track.landAt ? roadAt(track.find(way, z, x).s).y : 0;

test('the notes name every file of the game', () => { for (const f of FILES) assert.ok(NOTES.includes(f), f); for (const f of ['race-hud.js', 'drive-film.cjs', 'drive-lists.mjs', 'drive-browser.cjs', 'drive-scene.test.mjs']) assert.ok(NOTES.includes(f), f); });

test('plain English, no real names, no diagonal arrows, no purple', () => {
  for (const f of FILES) { const text = read(f); assert.ok(!/[\u2196-\u2199\u3400-\u9fff]/.test(text), f); assert.ok(!/forza|horizon festival|formula student|fsae|playground games/i.test(text), f); assert.ok(!/purple|magenta|violet/i.test(text), f); }
});

test('one motor, one fixed ratio: nothing in the scene speaks of an engine, of gears or of anything a visitor is not told', () => {
  for (const f of FILES.filter((f) => !/^drive-(core|car|tyre|rivals|track|reference)/.test(f))) { const text = read(f).replace(/\.gear\b|\.revline\b|\.foot\b/g, ''); /* (drive.css takes the interface's own empty places away) */ assert.ok(!/\b(engine|revs?|rpm|shift(ed|ing|s)?|gears?|gearbox|clutch|exhaust|turbo)\b/i.test(text.replace(/shiftKey|ShiftLeft|ShiftRight/g, '')), `${f}: ${text.match(/.{30}\b(engine|revs?|rpm|shift(ed|ing|s)?|gears?|gearbox|clutch|exhaust|turbo)\b.{20}/i)?.[0]}`); }
});

test('the dial: the speed alone, never above 110, and the point stands where the tyres push the car', () => {
  assert.equal(figure(0), 0); assert.equal(figure(TOP), 110); assert.equal(figure(60), 110, 'whatever the rules say'); assert.equal(figure(-5), 18, 'backwards it is a speed too'); assert.equal(figure(20), 72);
  const brake = gripAt([-0.8, 0]), pull = gripAt([0.5, 0]), left = gripAt([0, 0.6]), over = gripAt([-2, 2]); assert.ok(brake.y > 0.7 && Math.abs(brake.x) < 1e-9, 'braking: down'); assert.ok(pull.y < -0.4, 'pulling away: up'); assert.ok(left.x < -0.5 && Math.abs(left.y) < 1e-9, 'turning left: left'); assert.ok(Math.hypot(over.x, over.y) < 1 + 1e-9 && over.much === 1, 'it never leaves the circle');
});

test('the point agrees with the rules: a car that brakes, one that turns left, one that pulls away', () => {
  const { STEP } = core, run = (input, speed, seconds) => { const state = core.create({ seed: 3, options: { mode: 'race' } }); Object.assign(state.cars[0], newCar(470, 0, speed, way)); state.phase = 'running'; for (let t = 0; t < seconds; t += STEP) core.step(state, { throttle: 0, brake: 0, steer: 0, key: 0, ...input }); return state.cars[0]; };
  assert.ok(gripAt(run({ brake: 0.6 }, 28, 0.4).circle).y > 0.4); assert.ok(gripAt(run({ throttle: 1 }, 8, 0.4).circle).y < -0.3); assert.ok(gripAt(run({ key: -1, throttle: 0.3 }, 20, 0.5).circle).x < -0.3);
});

test('the voice gets what the wheels do: they stand, they spin, they sing before they slide', () => {
  const car = { ...newCar(470, 0, 20, way) }; Object.assign(car, { slips: [0, 0, 0, 0], under: ['road', 'road'], on: ['road', 'road', 'road', 'road'], light: 0, motor: 0.65, back: false, throttle: 1, brake: 0, torque: CAR.torque, spinning: [20, 20, 40, 40], ay: 0, tow: 0 });
  assert.equal(heard(car, { waiting: true, foot: 1 }).speed, 0, 'on the grid nothing turns'); assert.ok(heard(car, { waiting: true, foot: 1 }).push > 0.2, 'and the pedal is heard'); const free = heard(car); assert.equal(free.slip.front, 0); assert.ok(free.push > 0.6 && free.push <= 1); assert.ok(free.speed <= TOP && free.wheel <= TOP * 1.05);
  assert.ok(heard({ ...car, slips: [0.8, 0.5, 0, 0] }).slip.front > 0.2, 'at 0.8 of the most a tyre sings'); assert.equal(heard({ ...car, slips: [2, 2, 0, 0] }).slip.front, 1); assert.equal(pushOf({ ...car, throttle: 0 }), 0); assert.ok(pushOf({ ...car, motor: 0.999, torque: 5 }) > 0.9, 'at the end of its speed the foot counts'); assert.equal(heard({ ...car, speed: 60 }).speed, TOP);
});

test('five rivals, each with its name and a colour of its own', () => {
  assert.deepEqual(field.TEAMS.map((t) => t.name), RIVALS.map((r) => r.name)); const colors = [...field.TEAMS.map((t) => t.color), field.YOU].map((c) => new THREE.Color(c)); for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) assert.ok(Math.hypot(colors[i].r - colors[j].r, colors[i].g - colors[j].g, colors[i].b - colors[j].b) > 0.15, `${i} and ${j} look alike`);
});

test('the shorter lists of the cars are there and small', () => {
  const text = gunzipSync(readFileSync(join(ASSETS, 'car-lists.bin.gz'))); assert.ok(text.length > 1000 && statSync(join(ASSETS, 'car-lists.bin.gz')).size < 260000);
});

test('the game weighs less than 4 MB beyond the room', () => {
  const zipped = (f) => gzipSync(readFileSync(f)).length, scripts = readdirSync(PLAY).filter((f) => /^(drive|race-(scenery|car-real|material|hud|ground|core)).*\.(js|css)$/.test(f)).reduce((n, f) => n + zipped(join(PLAY, f)), 0), folder = (at) => readdirSync(at, { withFileTypes: true }).reduce((n, f) => n + (f.isDirectory() ? folder(join(at, f.name)) : statSync(join(at, f.name)).size), 0), pictures = folder(ASSETS) + folder(join(ROOT, 'assets', 'play', '20270121', 'scenery')), car = readdirSync(join(ROOT, 'assets', 'play', '20270119', 'race')).filter((f) => /^car-/.test(f)).reduce((n, f) => n + statSync(join(ROOT, 'assets', 'play', '20270119', 'race', f)).size, 0);
  assert.ok(scripts + pictures + car < 4 * 1024 * 1024, `${scripts} + ${pictures} + ${car}`);
});

test('the chase camera: never under the road, the car in the picture, the road ahead of it in the picture, in every place of the lap', () => {
  for (const [layout, aspect] of [['wide', 1.6], ['tall', 390 / 844], ['low', 844 / 390]]) {
    const camera = new THREE.PerspectiveCamera(50, aspect, 0.1, 2000), eyes = createEyes(camera, { ground, road: roadAt }), v = new THREE.Vector3(), speed = 26; let low = Infinity, seen = 0, all = 0;
    for (let s = 0; s < way.length * 1.1; s += speed / 60) {
      const me = roadAt(s), c = { s: s % way.length, speed, ax: 0, ay: 0, slide: 0, shake: 0, side: 0, throttle: 0.5, brake: 0, tow: 0, light: 0, across: 0, under: ['road', 'road'] }; eyes.chase(me, c, 1 / 60, { layout }); camera.updateMatrixWorld(true); camera.updateProjectionMatrix(); if (s < 60) continue;
      low = Math.min(low, camera.position.y - ground(camera.position.x, camera.position.z)); v.set(me.x, me.y + 0.5, me.z).project(camera); assert.ok(Math.abs(v.x) < 0.7 && v.y > -1 && v.y < 0.5 && v.z < 1, `${layout}: the car at ${s.toFixed(0)} m stands at ${v.x.toFixed(2)}, ${v.y.toFixed(2)}`);
      const p = roadAt(s + 22); v.set(p.x, p.y, p.z).project(camera); all++; if (Math.abs(v.x) < 1 && Math.abs(v.y) < 1 && v.z < 1) seen++;
    }
    assert.ok(low > 1.2, `${layout}: ${low.toFixed(2)} m above the road`); assert.ok(seen / all > (layout === 'tall' ? 0.86 : 0.95), `${layout}: the road 22 m ahead is in ${(100 * seen / all).toFixed(0)} % of the pictures`); 
  }
});

test('who watches from beside the road sees the car over every barrier, from each camera, all the way round', () => {
  const L = way.length, RAIL = 1.05, side = (f) => Math.sign(f.across) || 1, top = (f) => track.placeAt(way, f.s, side(f) * track.wallAt(way, f.s, side(f))).z + RAIL, within = (f) => Math.abs(f.across) <= track.wallAt(way, f.s, side(f)); let seen = 0;
  WATCH.forEach(([s, on, high], k) => { const p = track.placeAt(way, s, on * (track.wallAt(way, s, on) - 0.9)), before = WATCH[(k + WATCH.length - 1) % WATCH.length][0], from = before + LEAVES - (before > s ? L : 0); assert.ok(s - from < 100, `${k} is asked for ${s - from} m`);
    for (let q = from; q < s + LEAVES; q += 4) { const c = track.placeAt(way, q, track.read(way, way.line, q)), n = Math.max(4, Math.ceil(Math.hypot(c.x - p.x, c.y - p.y) / 1.5)); let was = true; seen++;
      for (let i = 1; i <= n; i++) { const t = i / n, f = track.find(way, p.x + (c.x - p.x) * t, p.y + (c.y - p.y) * t), now = within(f); if (now !== was) { assert.ok(p.z + high + (c.z + 0.35 - p.z - high) * t > top(f), `from ${s} m a barrier hides the car at ${q.toFixed(0)} m`); was = now; } } } });
  assert.ok(seen > 350, `${seen}`);
});

test('the tail comes round and the road ahead stays in the picture, the car too; no hit, no kerb throws the eye far', () => {
  for (const [layout, aspect] of [['wide', 1.6], ['tall', 390 / 844], ['low', 844 / 390]]) for (const slide of [-1.2, -0.7, 0.7, 1.2]) for (const s of [100, 480, 700, 940]) {
    const camera = new THREE.PerspectiveCamera(50, aspect, 0.1, 2000), eyes = createEyes(camera, { ground, road: roadAt }), v = new THREE.Vector3(), on = roadAt(s), me = { ...on, heading: on.heading - slide }, c = { s, speed: 18, ax: 0, ay: 0, slide, shake: 0, side: 0, tow: 0, light: 0, across: 0 }; for (let k = 0; k < 90; k++) eyes.chase(me, c, 1 / 60, { layout }); camera.updateMatrixWorld(true);
    const p = roadAt(s + Math.max(RUSH.drive[layout === 'tall' ? 'tall' : 'wide'].reach, 18 * CHASE.ahead)); v.set(p.x, p.y, p.z).project(camera); assert.ok(Math.abs(v.x) < 0.9 && v.z < 1, `${layout} ${slide} at ${s}: the road ahead stands at ${v.x.toFixed(2)}`); v.set(me.x, me.y + 0.5, me.z).project(camera); assert.ok(Math.abs(v.x) < 0.9, `${layout} ${slide} at ${s}: the car stands at ${v.x.toFixed(2)}`);
    if (Math.abs(slide) < 1) continue; for (const turned of [-1.57, 1.57]) { const slow = createEyes(camera, { ground, road: roadAt }), across = { ...on, heading: on.heading + turned }; for (let k = 0; k < 120; k++) slow.chase(across, { ...c, speed: 1, slide: 0 }, 1 / 60, { layout }); camera.updateMatrixWorld(true); v.set(on.x, on.y + 0.5, on.z).project(camera); assert.ok(Math.abs(v.x) < (layout === 'tall' ? 0.24 : 0.4), `${layout} across the road at ${s}: the car stands at ${v.x.toFixed(2)}`); }
  }
});

test('hands: keys round, a thumb where it comes down, a gamepad, and nobody presses twice', () => {
  const on = {}, keys = new Set(), pointers = new Map(), input = { on: (name, f) => { on[name] = f; return () => { delete on[name]; }; }, axis: (a, b) => (b.some((k) => keys.has(k)) ? 1 : 0) - (a.some((k) => keys.has(k)) ? 1 : 0), pointers }, told = []; globalThis.innerWidth = 390; let pads = []; const nav = Object.getOwnPropertyDescriptor(globalThis, 'navigator'); Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { getGamepads: () => pads } });
  try {
    const hands = createHands({ input, thumbs: () => null, shown: () => {}, act: (name) => told.push(name), feel: () => 'soft' }), read = () => { hands.frame(now += 1000 / 120, 1 / 120); return hands.read(); }; let now = 0; keys.add('ArrowUp'); keys.add('ArrowLeft'); let out = read(); assert.equal(out.key, -1); assert.equal(out.feel, 'soft'); assert.equal(out.throttle, 1); assert.equal(out.steer, undefined, 'keys have no middle'); keys.clear(); assert.equal(read().steer, undefined, 'let go, the wheel comes back by itself'); assert.equal(read().key, 0);
    const thumb = { id: 4, type: 'touch', x: 90, y: 700 }; pointers.set(4, thumb); on.down(thumb); assert.equal(read().steer, 0, 'the zero is where it comes down'); thumb.x = 90 + 25; const a = read().steer; assert.ok(a > 0.2 && a < 0.8); thumb.x = 90 + 200; assert.equal(read().steer, 1); thumb.x -= 20; assert.ok(read().steer < 0.8, 'the way back begins at once'); on.up(thumb); pointers.delete(4); assert.equal(read().steer, undefined);
    const button = (value = 0) => ({ pressed: value > 0.5, value }), pad = { connected: true, axes: [0, 0], buttons: Array.from({ length: 17 }, () => button()) }; pads = [null, pad]; hands.poll('start'); pad.buttons[9] = button(1); hands.poll('start'); hands.poll('start'); assert.deepEqual(told, ['start'], 'once'); pad.buttons[9] = button(); pad.axes[0] = 0.05; pad.buttons[7] = button(0.7); hands.poll('running'); out = read(); assert.equal(out.steer, undefined, 'a dead zone'); assert.equal(out.throttle, 0.7); pad.axes[0] = -1; hands.poll('running'); assert.equal(read().steer, -1); pad.axes[0] = 0; assert.equal(read().steer, 0, 'a stick has a middle'); keys.add('ArrowLeft'); read(); keys.clear(); assert.equal(read().steer, undefined, 'the keys took over'); pad.buttons[1] = button(1); hands.poll('running'); assert.equal(read().reset, true); assert.equal(read().reset, false);
    pad.buttons[9] = button(1); hands.poll('running'); assert.equal(told.at(-1), 'pause'); pad.buttons[9] = button(); hands.poll('paused'); pad.buttons[9] = button(1); hands.poll('paused'); assert.equal(told.at(-1), 'resume'); hands.dispose();
  } finally { if (nav) Object.defineProperty(globalThis, 'navigator', nav); delete globalThis.innerWidth; }
});

test('who drives with keys through the hands drives the very race the rules were tried with', () => { // (a steer of 0 beside the keys once threw the wheel straight each time a key was let go: 5th instead of 2nd, along the barrier)
  const keys = new Set(), input = { on: () => () => {}, axis: (a, b) => (b.some((k) => keys.has(k)) ? 1 : 0) - (a.some((k) => keys.has(k)) ? 1 : 0), pointers: new Map() }, nav = Object.getOwnPropertyDescriptor(globalThis, 'navigator'); Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { getGamepads: () => [] } });
  try {
    const ends = [false, true].map((through) => { const [player, more] = PEOPLE.good, state = core.create({ seed: 4, options: { ...more, mode: 'race' } }), act = player(4), hands = createHands({ input }); while (!state.done && state.time < 75) { const want = act(state); keys.clear(); if (want.key) keys.add(want.key < 0 ? 'ArrowLeft' : 'ArrowRight'); if (want.throttle) keys.add('ArrowUp'); if (want.brake) keys.add('ArrowDown'); hands.frame(1000 * (state.tick + 1) / 120, 1 / 120); core.step(state, through ? hands.read() : want); } const c = state.cars[0]; return [c.s, c.across, c.speed]; });
    assert.deepEqual(ends[1], ends[0]); assert.ok(ends[0][0] > 1100, `${ends[0][0].toFixed(0)} m in 75 s`);
  } finally { if (nav) Object.defineProperty(globalThis, 'navigator', nav); else delete globalThis.navigator; }
});

test('one hears the two nearest rivals, from their side, higher when they come', () => {
  const eye = { x: 0, y: 1, z: 0 }, right = { x: -1, y: 0, z: 0 }, car = (x, z, vz) => ({ x, y: 0, z, vx: 0, vz, speed: vz, push: 1 }), near = hearRivals([car(-4, 3, 30), car(5, 30, 20), car(3, -80, 30), car(2, 12, 10)], eye, right, { x: 0, z: 30 });
  assert.equal(near.length, 2); assert.ok(near[0].d < near[1].d); assert.ok(near[0].side > 0, 'on the right'); assert.ok(near[1].side < 0); assert.ok(near[1].bend > 1, 'one drives up to it'); assert.ok(near[0].near > near[1].near);
});

test('what the frame calls is there: two games, the picture, the words', () => {
  const text = read('drive.js'); for (const word of ["value: 'race'", "value: 'time'", 'demo:', 'outcome', 'press:', 'screen', 'draw', 'again()', 'leave()', 'dispose: leave', 'compileUntil(renderer, signal, scene, camera)']) assert.ok(text.includes(word), word); assert.ok(read('drive-warm.js').includes("export { compileUntil } from './stage.js'") && read('stage.js').includes('renderer.compileAsync(scene, camera, target)'), 'its shaders are built in the background'); assert.ok(!text.includes('Math.random'), 'the same seed, the same race'); for (const f of FILES) assert.ok(!/\bconsole\.|debugger/.test(read(f)), f); assert.equal(core.LAPS, 3);
});
