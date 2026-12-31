// The landscape of the racing games (play/20270203/race-scenery*.js): the courses it takes, the ground under the car, what stands beside the road.
// node --test tools/play-tests/race-scenery.test.mjs
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..'), PLAY = join(ROOT, 'play', '20270203'), ASSETS = join(ROOT, 'assets', 'play', '20270121', 'scenery'), FILES = readdirSync(PLAY).filter((f) => /^race-scenery.*\.js$/.test(f));
const THREE_AT = pathToFileURL(join(ROOT, 'vendor', 'three', '0.185.0', existsSync(join(ROOT, 'vendor', 'three', '0.185.0', 'build')) ? 'build/three.module.js' : 'three.module.js')).href;
registerHooks({ resolve: (name, context, next) => name === 'three' ? { url: THREE_AT, shortCircuit: true } : next(name, context) });
const from = (name) => import(pathToFileURL(join(PLAY, name)).href), C = await from('race-scenery-course.js'), G = await from('race-scenery-ground.js'), P = await from('race-scenery-props.js'), T = await from('race-scenery-plants.js'), S = await from('race-scenery.js');
const track = await from('drive-track.js'), brake = await from('brake-course.js'), lap = (await from('brake-core.js')).field(), cone = await from('steering-course.js'), LOOK = S.LOOKS.golden, el = LOOK.sun?.elevation ?? 0.42, WAY = { x: Math.cos(el) * 0.6, y: Math.sin(el), z: Math.cos(el) * 0.8 };
// CONE RUSH: its real course, on wide tarmac that follows it
const coneGround = (await from('steering-look.js')).groundCourse(), autocross = cone.course();
const COURSES = { 'FULL THROTTLE': C.fromTrack(track), 'HOT LAP': Object.assign(C.fromLine(brake.line(), { half: brake.HALF, kerbs: lap.kerbs, kerb: brake.KERB, room: lap.rooms, gravel: lap.gravel, cones: lap.cones }), { walls: lap.walls }), 'a bare lap': C.fromLine(brake.line(), { half: brake.HALF }), 'CONE RUSH': coneGround, 'open ground': C.openGround({ length: 230 }), test: C.testCourse() };
const worlds = Object.fromEntries(Object.entries(COURSES).map(([name, course]) => { const land = C.createLand(course, { hills: LOOK.hills }); return [name, { course, land }]; }));
const each = (run) => { for (const [name, w] of Object.entries(worlds)) run(w, name); };

test('every course is complete: no gaps in its numbers, and a closed one meets itself', () => each(({ course: c }, name) => {
  for (const key of ['x', 'z', 'y', 'heading', 'bend', 'bank']) { assert.ok(c[key].length >= c.n, `${name} ${key}`); for (let i = 0; i < c.n; i++) assert.ok(Number.isFinite(c[key][i]), `${name} ${key} ${i}`); }
  const a = {}, b = {}; if (c.closed) { C.at(c, 0, 0, a); C.at(c, c.length - 1e-4, 0, b); assert.ok(Math.hypot(a.x - b.x, a.z - b.z, a.y - b.y) < 0.05, `${name} does not close`); }
  let was = null; for (let s = 0; s < c.length; s += 1) { const p = C.at(c, s, 0, {}); if (was) assert.ok(Math.hypot(p.x - was.x, p.z - was.z) < 1.3, `${name} jumps at ${s}`); was = p; }
}));

test('the ground under the car is the height the course says, everywhere on the road', () => each(({ course: c, land }, name) => {
  let worst = 0; const q = {}, side = c.half + c.kerb; for (let s = 1; s < c.length - 1; s += 2.7) for (const a of [-side, -side / 2, 0, side / 2, side]) { C.at(c, s, a, q); worst = Math.max(worst, Math.abs(land.height(q.x, q.z) - q.y)); } assert.ok(worst < 0.02, `${name}: ${worst.toFixed(4)} m`);
}));

test('FULL THROTTLE: the ground is the height its own rules use, from barrier to barrier', () => {
  const way = track.road(), { land } = worlds['FULL THROTTLE']; let worst = 0; for (let s = 0; s < way.length; s += 3.1) for (const a of [-10, -7, -4.5, 0, 4.5, 7, 10]) { if (Math.abs(a) > track.wallAt(way, s, a)) continue; const p = track.placeAt(way, s, a); worst = Math.max(worst, Math.abs(land.height(p.y, p.x) - track.heightAt(way, s, a))); } assert.ok(worst < 0.03, `${worst.toFixed(4)} m`);
});

test('the land has a height everywhere, without steps, and hills round about', () => each(({ course: c, land }, name) => {
  let high = 0; for (let a = 0; a < 6.28; a += 0.21) { let was = null; for (let r = 0; r < 1500; r += 4) { const x = c.box.x + r * Math.sin(a), z = c.box.z + r * Math.cos(a), y = land.height(x, z); assert.ok(Number.isFinite(y), `${name} at ${x} ${z}`); if (was !== null) assert.ok(Math.abs(y - was) < 5, `${name}: a step of ${(y - was).toFixed(1)} m at ${x.toFixed(0)} ${z.toFixed(0)}`); was = y; high = Math.max(high, y); } } assert.ok(high > 25, `${name}: ${high}`);
}));

test('nothing stands on the road or in the way: barriers, tents, stand, flags and trees keep clear; only the arch is overhead', () => each(({ course: c, land }, name) => {
  const planned = P.planProps({ course: c, land, way: WAY }), at = planned.yard.data.position, side = c.paved && !c.apron ? 12 : c.half + c.kerb, out = {}; assert.ok(at.length > 3000, `${name}: hardly anything beside the road`); let low = Infinity;
  for (let i = 0; i < at.length; i += 3) { assert.ok(Number.isFinite(at[i] + at[i + 1] + at[i + 2])); if (c.apron) { if (c.apron.out(at[i], at[i + 2]) > -0.2 || land.distance(at[i], at[i + 2]) > side + 0.6) continue; } else if (c.paved ? at[i + 2] < 0 || at[i + 2] > c.length || Math.abs(at[i]) > side : land.distance(at[i], at[i + 2]) > side - 0.4) continue; const p = land.place(at[i], at[i + 2], out); if (!c.paved && p.far > side - 0.05) continue; low = Math.min(low, at[i + 1] - land.height(at[i], at[i + 2])); }
  assert.ok(low > 3.8, `${name}: something hangs ${low.toFixed(2)} m above the road`); assert.ok(planned.people.length > 5);
  const landMap = G.createLandMap(c, land, LOOK.land, { size: 128 });
  for (const simple of [false, true]) { const trees = T.plantCourse({ course: c, land, landMap, keepOut: planned.keepOut, way: WAY, simple }); assert.ok(trees.length > 300, `${name}: ${trees.length} trees`); for (const t of trees) { if (c.apron) assert.ok(land.beside(t.x, t.z) > 6, `${name}: a tree on the tarmac at ${t.x} ${t.z}`); else if (c.paved) assert.ok(!(Math.abs(t.x) < 15.5 && t.z > -20 && t.z < c.length + 20), `${name}: a tree on the paved ground at ${t.x} ${t.z}`); else if (land.distance(t.x, t.z) < 30) assert.ok(land.place(t.x, t.z, out).far > side + 2, `${name}: a tree on the road at ${t.x} ${t.z}`); for (const k of c.cones) assert.ok(Math.hypot(k.x - t.x, k.z - t.z) > 9); } }
}));

test('CONE RUSH: a narrow road, closed, with its cones and its line on it; barriers and people stand clear of it', () => { // (since its three laps it no longer lies on one large piece of tarmac)
  const { course: c, land } = worlds['CONE RUSH'], { road, start } = autocross, q = {}, off = (x, z) => { let d = Infinity; for (let i = 0; i < c.n; i++) d = Math.min(d, Math.hypot(c.x[i] - x, c.z[i] - z)); return d; }; assert.equal(c.apron, null); assert.ok(c.closed && Math.abs(c.length - road.length) < 1e-6 && Math.abs(c.start - start) < 1e-9);
  for (let s = 0; s < road.length; s += 1.7) for (const aside of [-0.9, 0, 0.9]) { road.at(s, aside * c.half, q); assert.ok(Math.abs(off(q.y, q.x) - Math.abs(aside) * c.half) < 0.25, `${aside} of its half width at ${s}: ${off(q.y, q.x)}`); }
  assert.ok(c.cones.length > 40); let most = -9; for (const o of c.cones) most = Math.max(most, off(o.x, o.z) - c.half); assert.ok(most < 1, `a cone ${most.toFixed(2)} m beside the tarmac`);
  for (let i = 0; i < c.n; i++) assert.ok(Math.abs(c.line[i]) < c.half, `the rubber leaves the road at ${i}`);
  const planned = P.planProps({ course: c, land, way: WAY }); assert.ok(planned.people.length > 20); for (const [x, , z] of planned.people) assert.ok(off(x, z) > c.half + 1, 'somebody stands on the road');
});

test('switches take away what a game does not want', () => { const { course, land } = worlds['FULL THROTTLE'], bare = P.planProps({ course, land, way: WAY, plan: Object.fromEntries(['barrier', 'arch', 'stand', 'tents', 'flags', 'banners', 'boards', 'village', 'balloons'].map((k) => [k, false])) }); assert.equal(bare.yard.n, 0); assert.equal(bare.balloons.length, 0); assert.equal(bare.people.length, 0); });

test('the same world every time: no chance of its own, no network but its own pictures', () => {
  for (const f of FILES) { const code = readFileSync(join(PLAY, f), 'utf8').replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, ''); for (const word of [/Math\.random/, /Date\.now/, /https?:/, /localStorage/, /fillText|strokeText/]) assert.doesNotMatch(code, word, `${f} ${word}`); }
  const { course, land } = worlds['HOT LAP'], one = P.planProps({ course, land, way: WAY }), two = P.planProps({ course, land, way: WAY }); assert.deepEqual(one.yard.data.position.slice(0, 900), two.yard.data.position.slice(0, 900));
});

test('the pictures are all there, small, and named in the loader', () => {
  const code = readFileSync(join(PLAY, 'race-scenery.js'), 'utf8'), named = [...code.matchAll(/one\('([\w-]+\.webp)'/g)].map((m) => m[1]), have = readdirSync(ASSETS); assert.deepEqual([...named].sort(), [...have].sort()); const sum = have.reduce((n, f) => n + statSync(join(ASSETS, f)).size, 0); assert.ok(sum < 1.6e6, `${sum} bytes`);
  for (const half of ['', '-half']) { const real = ['plants/plants', 'surfaces/grass-meadow', 'surfaces/grass-mown'].map((f) => join(ASSETS, '../../20270129', `${f}${half}.webp`)); assert.ok(real.every(existsSync), `the shared pictures of plants and grass${half}`); assert.ok(sum + real.reduce((n, f) => n + statSync(f).size, 0) < (half ? 0.75e6 : 1.6e6)); }
});

test('borrow takes what moves out of race-world.js and leaves its night', () => {
  const THREE = S.LOOKS && worlds; assert.ok(THREE); const code = readFileSync(join(PLAY, 'race-world.js'), 'utf8'), order = ['scene.add(sky)', 'scene.add(ground.mesh)', 'scene.add(pole, heads)', 'const halos', 'scene.add(l, l.target)', 'for (const o of coneSets) { o.frustumCulled', 'scene.add(shades)', 'const feet' , 'scene.add(own)', 'scene.add(smoke)'].map((w) => w === 'const feet' ? code.indexOf('feet = new THREE.InstancedMesh') : code.indexOf(w)); assert.ok(order.every((v) => v > 0), `race-world.js reads differently now: ${order}`); assert.deepEqual([...order], [...order].sort((a, b) => a - b), 'race-world.js adds its things in another order now'); assert.ok(code.includes('gl_FragColor = vec4(lit, a);'), 'the smoke has another shader now');
});
