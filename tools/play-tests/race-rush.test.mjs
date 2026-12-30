// The feeling of speed the three races share: play/20270119/race-rush.js, and tyres that hold more than weight alone in race-core.js.
// node --test tools/play-tests/race-rush.test.mjs      (what it is for, and its numbers: tools/studio-play-20270119/race-rush.md)
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..'), PLAY = join(ROOT, 'play', '20270119'), base = join(ROOT, 'vendor', 'three', '0.185.0'), THREE_AT = pathToFileURL(join(base, existsSync(join(base, 'build')) ? 'build/three.module.js' : 'three.module.js')).href;
registerHooks({ resolve: (name, context, next) => (name === 'three' ? { url: THREE_AT, shortCircuit: true } : next(name, context)) });
const from = (name) => import(pathToFileURL(join(PLAY, name)).href), THREE = await import('three'), { RUSH, createLens, createPosts, createSweep, createWind, paintRoad } = await from('race-rush.js'), R = await from('race-core.js'), text = readFileSync(join(PLAY, 'race-rush.js'), 'utf8');
const run = (lens, car, seconds, more = {}) => { let o; for (let t = 0; t < seconds; t += 1 / 60) o = lens.step(car, 1 / 60, more); return { ...o }; }, near = (a, b, most, what = '') => assert.ok(Math.abs(a - b) <= most, `${what} ${a} is not within ${most} of ${b}`);

test('every race has its settings, whole and within what an eye bears', () => {
  assert.deepEqual(Object.keys(RUSH).sort(), ['brakeSim', 'drive', 'steering']);
  // FULL THROTTLE stands at its true size and tops out at 110 km/h: there the eye may stand a little lower and the lens open further
  for (const [name, s] of Object.entries(RUSH)) { const near = name === 'drive', low = near ? 1.4 : 1.5; for (const [at, most] of [[s.wide, near ? 82 : 74], [s.tall, near ? 90 : 82]]) { assert.ok(at.fov[1] > at.fov[0] && at.fov[1] - at.fov[0] <= 20 && at.fov[1] <= most, `${name}: the lens`); assert.ok(at.up >= low && at.up < 3.1 && at.back > 3.8 && at.back < 6.5, `${name}: over the wing, behind the car`); } assert.ok(s.shake <= 1.6 && s.sweep <= 1 && s.from >= 0.5 && s.lag.most < 0.7, name); assert.ok(s.paint.seam >= 4, `${name}: seams that do not flicker`); }
});

test('the lens opens with speed, comes nearer and lower, and gets there in its own time', () => {
  for (const [name, set] of Object.entries(RUSH)) { const lens = createLens(set), at = (v) => { lens.reset(); return { ...lens.step({ speed: v, ax: 0 }, 0) }; }, still = at(0), half = at(set.full / 2), full = at(set.full); assert.equal(still.fov, set.wide.fov[0]); near(full.fov, set.wide.fov[1], 1e-9, name); assert.ok(half.fov > still.fov + 4 && half.fov < full.fov - 4); assert.ok(full.back < still.back && full.up < still.up, name); near(still.quick, 0, 1e-9); near(full.quick, 1, 1e-9); }
  const lens = createLens(RUSH.brakeSim); lens.step({ speed: 0 }, 0); const soon = run(lens, { speed: 36, ax: 0 }, 0.1), later = run(lens, { speed: 36, ax: 0 }, 2); assert.ok(soon.fov < 58 && later.fov > 67, `${soon.fov} ${later.fov}`);
});

test('it is left behind under power and runs up under braking, softly and not far', () => {
  const lens = createLens(RUSH.brakeSim), plain = run(lens, { speed: 25, ax: 0 }, 3); lens.reset(); const power = run(lens, { speed: 25, ax: 10 }, 3); lens.reset(); const brake = run(lens, { speed: 25, ax: -14 }, 3);
  assert.ok(power.back > plain.back + 0.3 && brake.back < plain.back - 0.3, `${power.back} ${plain.back} ${brake.back}`); assert.ok(brake.aim < plain.aim - 0.1, 'its nose dips'); assert.ok(brake.back > 3.2, 'never into the car'); let most = 0, was = null; lens.reset(); for (let t = 0; t < 2; t += 1 / 60) { const o = lens.step({ speed: 25, ax: t < 1 ? 10 : -16 }, 1 / 60); if (was !== null) most = Math.max(most, Math.abs(o.back - was)); was = o.back; } assert.ok(most < 0.09, `${most} m in a frame`);
});

test('the shake is fine, grows with speed and on rough ground, has no share at rest', () => {
  const shaken = (speed, rough) => { const lens = createLens(RUSH.brakeSim), camera = new THREE.PerspectiveCamera(60, 1.6, 0.1, 100); let most = 0; for (let k = 0; k < 600; k++) { lens.step({ speed, ax: 0 }, 1 / 60, { rough }); camera.quaternion.identity(); lens.shake(camera, 900); most = Math.max(most, 2 * Math.acos(Math.min(1, Math.abs(camera.quaternion.w))) / (60 * Math.PI / 180 / 900)); } return most; };
  assert.equal(shaken(0, 0), 0); const slow = shaken(14, 0), fast = shaken(36, 0), kerb = shaken(20, 1); assert.ok(slow < 0.5 && fast > 0.8 && fast < 2.2, `${slow} ${fast} px`); assert.ok(kerb > shaken(20, 0) * 2 && kerb < 3, `${kerb} px`);
});

test('reduced motion: the lens stands, nothing shakes, blurs or draws out', () => {
  const lens = createLens(RUSH.brakeSim, { calm: () => true }), a = run(lens, { speed: 0, ax: 0 }, 1), b = run(lens, { speed: 36, ax: 12 }, 2), c = run(lens, { speed: 36, ax: -18 }, 2, { rough: 1 }); for (const name of ['back', 'up', 'reach', 'aim', 'fov', 'quick']) { near(a[name], b[name], 1e-9, name); near(a[name], c[name], 1e-9, name); }
  const camera = new THREE.PerspectiveCamera(60, 1.6, 0.1, 100), was = camera.quaternion.clone(); lens.shake(camera, 900); assert.ok(camera.quaternion.equals(was)); const sweep = createSweep({ getDrawingBufferSize() { assert.fail('nothing is drawn'); } }, RUSH.brakeSim, { calm: () => true }); assert.equal(sweep.draw(camera, { x: 0, z: 0, heading: 0, speed: 36 }, { quick: 1 }), false); sweep.dispose();
  const land = { road: { uniforms: { uRush: { value: new THREE.Vector4() } } } }; paintRoad(land, RUSH.brakeSim, 36, { calm: true }); assert.deepEqual(land.road.uniforms.uRush.value.toArray(), [6, 1, 1, 0]); paintRoad(land, RUSH.brakeSim, 36); assert.ok(land.road.uniforms.uRush.value.w > 0.3); paintRoad(null, RUSH.brakeSim, 36); paintRoad({}, RUSH.brakeSim, 36);
});

test('soft edges: off for a weak device, off when frames come slowly and for good, on again for nobody', () => {
  const nobody = { getDrawingBufferSize() { assert.fail('nothing is drawn'); } }, camera = new THREE.PerspectiveCamera(), weak = createSweep(nobody, RUSH.brakeSim, { low: true }); assert.equal(weak.draw(camera, { speed: 36 }), false); weak.dispose();
  const s = createSweep(nobody, RUSH.brakeSim); for (let k = 0; k < 600; k++) s.pace(1 / 60); assert.equal(s.off, false); for (let k = 0; k < 20; k++) { s.pace(1 / 20); for (let n = 0; n < 5; n++) s.pace(1 / 60); } assert.equal(s.off, false, 'a slow frame now and then'); s.pace(3); assert.equal(s.off, false, 'back from another tab'); for (let k = 0; k < 40; k++) s.pace(1 / 25); assert.equal(s.off, true); for (let k = 0; k < 600; k++) s.pace(1 / 60); assert.equal(s.off, true); s.dispose();
  const slow = createSweep(nobody, RUSH.brakeSim); assert.equal(slow.draw(camera, { speed: 3 }, { quick: 1 }), false); assert.equal(slow.draw(camera, { speed: 36 }, { quick: 0.2 }), false, 'nothing at a slow pace'); slow.dispose();
});

test('posts stand at their places, fall once when the car meets them, stand again for the next run', () => {
  const posts = createPosts([{ x: 0, y: 0, z: 10, heading: 0 }, { x: 3, y: 0, z: 10, heading: 0 }]), size = { half: 0.7, nose: 1.8, tail: 1.2 }, camera = new THREE.PerspectiveCamera(); camera.position.set(0, 1.5, 0); camera.lookAt(0, 1, 20); camera.updateMatrixWorld(); posts.pack(camera); assert.equal(posts.root.count, 2);
  const car = { x: 0, z: 8.4, heading: 0, speed: 20 }; assert.equal(posts.touch({ ...car, speed: 0 }, size), 0); assert.equal(posts.touch(car, size), 1); assert.equal(posts.touch(car, size), 0); for (let k = 0; k < 60; k++) posts.update(1 / 60); assert.ok(posts.posts[0].fall > 1.4 && posts.posts[0].fall < 1.6); assert.equal(posts.posts[1].fall, 0); posts.reset(); assert.equal(posts.posts[0].fall, 0); assert.equal(posts.touch(car, size), 1);
  assert.ok(posts.root.geometry.attributes.position.count / 3 <= 20, 'a post costs next to nothing'); camera.position.z = 200; camera.updateMatrixWorld(); posts.pack(camera); assert.equal(posts.root.count, 0, 'none behind the camera'); posts.dispose();
});

test('wind and tyres rise with speed, are silent at rest, and stop', () => {
  const made = []; const param = (value = 0) => ({ value, setTargetAtTime(v) { this.value = v; } }), node = (more) => { const n = { connect() {}, ...more }; made.push(n); return n; }, context = { currentTime: 0, sampleRate: 800, createGain: () => node({ gain: param(), kind: 'gain' }), createBiquadFilter: () => node({ frequency: param(), Q: param() }), createBuffer: (n, length) => ({ getChannelData: () => new Float32Array(length) }), createBufferSource: () => node({ playbackRate: param(1), start() { this.on = true; }, stop() { this.on = false; } }) };
  const voice = createWind({ full: 36 })(context, {}), gains = () => made.filter((n) => n.kind === 'gain').map((n) => n.gain.value), at = (set) => { voice.set(set); return gains(); }, slow = at({ speed: 10 }), fast = at({ speed: 36 }), rough = at({ speed: 20, rough: 1 }), plain = at({ speed: 20 }), rest = at({ speed: 36, rest: true }); for (let k = 1; k < slow.length; k++) assert.ok(fast[k] > slow[k], `voice ${k}`); assert.ok(rough.some((v, k) => v > plain[k] * 1.5)); assert.equal(rest[0], 0); voice.stop(); assert.ok(made.filter((n) => 'on' in n).every((n) => !n.on));
});

test('nothing of it is on by itself: the road has no beat, the other two races do not ask for it yet', () => {
  assert.match(readFileSync(join(PLAY, 'race-scenery-ground.js'), 'utf8'), /uRush: \{ value: new THREE\.Vector4\(\) \}/); assert.doesNotMatch(text, /[\u4e00-\u9fff]/); assert.doesNotMatch(text, /\u2197/); assert.match(readFileSync(join(ROOT, 'tools', 'studio-play-20270119', 'race-rush.md'), 'utf8'), /createLens[\s\S]*createSweep[\s\S]*createPosts[\s\S]*createWind/);
});

test('race-core: tyres that hold more: a faster bend for the same slide; without it nothing has changed', () => {
  // the same wheel, the same speed: with more hold the car turns in harder and its tyres are used less
  const go = (options) => { const car = R.newCar(0, 0, 0, 24); let peak = 0; for (let t = 0; t < 1.2; t += R.STEP) { R.moveCar(car, 0.09, 0, R.STEP, options); peak = Math.max(peak, Math.abs(car.pull)); } return { peak, used: car.gripUsed, heading: car.heading }; };
  const plain = go(), same = go({ hold: 1 }), more = go({ hold: 1.8 }); assert.deepEqual(plain, same); assert.ok(more.peak > plain.peak * 1.15, `${more.peak} ${plain.peak}`); assert.ok(more.used < plain.used, `${more.used} ${plain.used}`);
});
