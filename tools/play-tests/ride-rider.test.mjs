// KEEP YOUR COOL, the rider and the bike: the files hold what the loader expects, the levels keep to their sizes, the pose never breaks.
import '../studio-play-20270119/three-in-node.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
const THREE = await import('three'), { readModel, turnBack, BONES, createSkins } = await import('../../play/20270119/ride-skin.js'), { BIKE, createRider, createParkedBike } = await import('../../play/20270119/ride-rider.js'), { STUFF, NAMES } = await import('../../play/20270119/ride-stuff.js');
const file = (n) => readFileSync(new URL(`../../assets/play/20270119/ride/${n}`, import.meta.url)), raw = (n) => { const b = gunzipSync(file(`${n}.glb.gz`)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
const LEVELS = { near: [45000, 66000], middle: [20000, 28000], far: [7000, 11000], parked: [18000, 40000] }, models = {}; for (const n of Object.keys(LEVELS)) models[n] = await readModel(raw(n));

test('the four levels and the picture of the folds stay small', () => {
  const sizes = Object.fromEntries([...Object.keys(LEVELS).map((n) => [n, file(`${n}.glb.gz`).length]), ['folds', file('folds.webp').length]]);
  assert.ok(Object.values(sizes).reduce((a, b) => a + b) < 1.62e6, JSON.stringify(sizes)); assert.ok(sizes.far + sizes.near + sizes.folds < 1.1e6, JSON.stringify(sizes));
});
for (const [n, [least, most]] of Object.entries(LEVELS)) test(`${n}: whole numbers in their places, triangles within the plan`, () => {
  const { sets, info } = models[n]; let triangles = 0; assert.equal(info.bones.length, BONES); assert.equal(info.level, n); assert.ok(sets.solid && sets.glass);
  for (const g of Object.values(sets)) {
    const p = g.attributes.position, i = g.index.array; triangles += i.length / 3; assert.ok(i.every((k) => k < p.count)); const box = new THREE.Box3().setFromBufferAttribute(p);
    assert.ok(box.min.y > -0.02 && box.max.y < BIKE.height + 0.02, `y ${box.min.y} ${box.max.y}`); assert.ok(Math.max(-box.min.x, box.max.x) <= BIKE.halfWidth + 0.01, `x ${box.min.x} ${box.max.x}`); assert.ok(box.max.z - box.min.z < BIKE.length + 0.05, `z ${box.min.z} ${box.max.z}`);
    const b = g.attributes.aBone.array; for (let k = 0; k < b.length; k += 4) assert.ok(b[k] < BONES && b[k + 1] < BONES); const N = g.attributes.normal; for (let k = 0; k < N.count; k += 97) assert.ok(Math.abs(Math.hypot(N.getX(k), N.getY(k), N.getZ(k)) - 1) < 0.01);
  }
  assert.ok(triangles >= least && triangles <= most, `${triangles} triangles`);
});
test('the table of stuffs: linear colours between 0 and 1, no purple', () => { for (const k of NAMES) { const { c, r } = STUFF[k]; assert.ok(c.every((x) => x >= 0 && x <= 1) && r > 0 && r <= 1, k); assert.ok(!(c[0] > 1.25 * c[1] && c[2] > 1.25 * c[1] && Math.min(c[0], c[2]) > 0.05), `${k} is purple`); } });

const bonesOf = (rider) => { const u = {}; const s = { uniforms: u, vertexShader: '', fragmentShader: '' }; rider.root.getObjectByName('rider-solid').material.onBeforeCompile(s); return u.uBones.value; }, at = (B, k, p) => { const v = new THREE.Vector4(...p, 1); return new THREE.Vector3(B[3 * k].dot(v), B[3 * k + 1].dot(v), B[3 * k + 2].dot(v)); };
test('hands stay on the bar, feet on the pegs, limbs keep their length, whatever the game asks for', () => {
  const rider = createRider({ files: { models }, level: 'near' }), B = bonesOf(rider), { bones, joints: j } = models.near.info, id = Object.fromEntries(bones.map((n, k) => [n, k])); let worst = 0;
  for (let i = 0; i < 400; i++) {
    const w = (k, a) => a * Math.sin(i * (0.7 + 0.31 * k) + k); rider.update({ speed: 20 + w(1, 20), distance: i * 0.7, lean: w(2, 0.75), steer: w(3, 0.30), ax: w(4, 9), bump: [w(5, 0.05), w(6, 0.05)], shiver: Math.abs(w(7, 1)), frost: 1, glow: 1 }, i % 3 ? 1 / 60 : 0.05);
    assert.ok(B.every((v) => Number.isFinite(v.x + v.y + v.z + v.w)), `step ${i}`);
    for (const s of ['R', 'L']) for (const [bone, other, joint] of [[`fore${s}`, `hand${s}`, `wrist${s}`], [`arm${s}`, `fore${s}`, `elbow${s}`], [`arm${s}`, 'chest', `shoulder${s}`], [`shin${s}`, `foot${s}`, `ankle${s}`], [`thigh${s}`, `shin${s}`, `knee${s}`], [`thigh${s}`, 'pelvis', `hips${s}`]]) worst = Math.max(worst, at(B, id[bone], j[joint]).distanceTo(at(B, id[other], j[joint])));
    for (const [wheel, r] of [['wheelF', 'axleF'], ['wheelR', 'axleR']]) { const h = at(B, id[wheel], j[r]).y; assert.ok(Math.abs(h - j[r][1]) < 0.056, `${wheel} ${h}`); }
  }
  assert.ok(worst < 0.004, `a joint opens by ${worst} m`); rider.dispose();
});
test('what is blown into the jacket shows: cold on one side, warm on the other, nothing without air', () => {
  const rider = createRider({ files: { models }, level: 'near' }), s = { uniforms: {}, vertexShader: '', fragmentShader: '' }; rider.root.getObjectByName('rider-solid').material.onBeforeCompile(s); const air = s.uniforms.uAir.value;
  rider.update({ air: -1 }, 1 / 60); assert.equal(air.x, -1); const was = air.y; rider.update({ air: 0.4 }, 0.05); assert.equal(air.x, 0.4); assert.ok(air.y > was, 'and it moves'); rider.update({}, 1 / 60); assert.equal(air.x, 0); rider.update({ air: 7 }, 1 / 60); assert.equal(air.x, 1); rider.dispose();
});
test('at rest every bone stands where the model was made: no limb is turned about its own length', () => {
  const rider = createRider({ files: { models }, level: 'near' }), B = bonesOf(rider); rider.update({ t: 0, speed: 0 }, 0); models.near.info.bones.forEach((n, k) => [0, 1, 2].forEach((r) => B[3 * k + r].toArray().forEach((x, c) => assert.ok(Math.abs(x - (r === c ? 1 : 0)) < 2e-3, `${n} ${r}${c} ${x}`)))); rider.dispose();
});
test('the same state gives the same picture; wheels turn forwards; the lean is about the line of the tyres', () => {
  const rider = createRider({ files: { models }, level: 'near' }), B = bonesOf(rider), s = { t: 2, x: 3, z: 40, heading: 0.3, lean: 0.4, steer: 0.05, speed: 25, distance: 12.3 }; rider.update(s, 0); const one = B.map((v) => v.toArray()); rider.update({ ...s, t: 9, distance: 50 }, 0); rider.update(s, 0); B.forEach((v, k) => v.toArray().forEach((x, c) => assert.ok(Math.abs(x - one[k][c]) < 1e-6)));
  const { bones, joints: j } = models.near.info, k = bones.indexOf('wheelR'), top = [0, j.axleR[1] + 0.3, j.axleR[2]]; rider.update({ t: 0, distance: 0 }, 0); const z = at(B, k, top).z; rider.update({ t: 0, distance: 0.03 }, 0); assert.ok(at(B, k, top).z > z);
  rider.update(s, 0); const [a, b] = rider.contacts(); assert.ok(Math.abs(a.y) < 1e-6 && Math.abs(b.y) < 1e-6 && Math.abs(a.distanceTo(b) - BIKE.wheelbase) < 1e-3); rider.update({ t: 0, lean: 0.5 }, 0); assert.ok(rider.place('head').x > 0.5, 'a positive lean goes to the left, +x'); rider.dispose(); const bike = createParkedBike({ files: { models: { parked: models.parked } } }); bike.update({ steer: 0.4 }); bike.dispose();
});
