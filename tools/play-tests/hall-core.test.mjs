// The rules of the hall's picture that need no drawing: what is fetched when, near and far, the levels, the tone curve, the floor's eye.
// node --test tools/play-tests/hall-core.test.mjs
import '../studio-play-20270119/three-in-node.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
const HALL = '../../play/20270203/hall/', HERE = new URL('./', import.meta.url), json = (path) => JSON.parse(readFileSync(new URL(path, HERE), 'utf8'));
const { readManifest, standInManifest, zoneOrder, zonesInFull, piecesFor, lampsFor, tooHeavy, toThree } = await import(`${HALL}hall-manifest.js`), { LEVELS, createWatch, firstLevel, limitsOf, pixelRatio } = await import(`${HALL}hall-quality.js`);
const { TONE, TONE_GLSL, installTone, tone } = await import(`${HALL}hall-tone.js`), THREE = await import('three'), { mirrorCamera } = await import(`${HALL}hall-mirror.js`), { tubesOf, paletteTexture } = await import(`${HALL}hall-materials.js`), { createQueue, unpack } = await import(`${HALL}hall-files.js`);
const layout = json('../studio-play-20270119/hall/layout.json'), standIn = readManifest(standInManifest(layout)), at = (x, y) => toThree([x, y, 1.65]);

test('the stand-in holds every machine of the layout, in a zone that has a box', () => {
  const placed = standIn.zones.flatMap((zone) => zone.items); assert.deepEqual([...placed].sort(), layout.items.map((item) => item.id).sort());
  for (const zone of standIn.zones) { assert.ok(zone.always || zone.box, zone.id); assert.ok(zone.near); } assert.ok(standIn.palette.length <= 256);
  for (const zone of standIn.zones) for (const list of Object.values(zone.near.shapes)) for (const one of list) assert.ok(one.center.every(Number.isFinite) && one.size.every((v) => v > 0) && standIn.palette[one.row]);
});

test('zones come by nearness; room and sign first, what lies behind the back later', () => {
  const start = zoneOrder(standIn.zones, at(0, 0.8), [0, 0, -1]).map(({ zone }) => zone.id); assert.deepEqual(start.slice(0, 2).sort(), ['room', 'sign']); assert.equal(start.at(-1) === 'pool' || start.at(-1) === 'robots', true);
  const back = zoneOrder(standIn.zones, at(-4, 20), [0, 0, -1]).map(({ zone }) => zone.id); assert.equal(back[2], 'pool');
  const ahead = zoneOrder(standIn.zones, at(0, 14.2), [0, 0, 1]), behind = zoneOrder(standIn.zones, at(0, 14.2), [0, 0, -1]), place = (list, id) => list.findIndex(({ zone }) => zone.id === id); assert.ok(place(ahead, 'racing') < place(behind, 'racing'));
});

test('the projects\' models come one by one: only those in view, and the better one of two', () => {
  const file = (name, more = {}) => ({ file: `${name}.glb.gz`, bytes: 1, ...more }), piece = (item, side) => ({ item, side, ...file(`loose/${item}.${side}`) });
  const source = { schema: 'hall-1', items: {}, zones: [{ id: 'middle', items: ['bike', 'pack', 'car'], ...file('middle', { bare: file('middle.bare') }), far: file('middle.far', { bare: file('middle.far.bare') }), loose: [piece('bike', 'near'), piece('bike', 'far'), piece('pack', 'near'), piece('pack', 'far'), piece('car', 'far')] }, { id: 'old', items: [], ...file('old'), far: file('old.far') }] };
  const { zones: [middle, old] } = readManifest(source, 'x/'), names = (full, shown) => piecesFor(middle, full, shown).map((p) => `${p.item}.${p.side}`);
  assert.deepEqual([middle.near.url, middle.far.url, old.near.url, old.far.url], ['x/middle.bare.glb.gz', 'x/middle.far.bare.glb.gz', 'x/old.glb.gz', 'x/old.far.glb.gz']); assert.deepEqual(old.loose, []);
  assert.deepEqual(names(true, (id) => id !== 'bike'), ['pack.near', 'car.far']); assert.deepEqual(names(false, () => true), ['bike.far', 'pack.far', 'car.far']); assert.deepEqual(names(true, () => false), []);
  assert.equal(piecesFor(middle, true, () => true)[0].url, 'x/loose/bike.near.glb.gz');
});
test('an exhibit gets the lamps that hang over it and look at it', async () => {
  const lamp = (x, z, down = -1, watts = 20) => [x, 3, z, 0, down, 0, 0.2, watts, 0.9, 1, 1, 1], rows = [lamp(0, 0), lamp(9, 0), lamp(0.5, 0, 1), lamp(0.2, 0, -1, 60)], got = lampsFor(rows, [0, 1, 0], 2);
  assert.deepEqual(got.map((l) => l.at[0]), [0.2, 0]); assert.deepEqual(lampsFor(rows, null), []); assert.ok(lampsFor(rows, [0, 1, 0], 9).every((l) => l.to[1] < 0));
  const { LAMPS } = await import(`${HALL}hall-lamps.js`); assert.ok(LAMPS.length > 20 && LAMPS.every((row) => row.length === 12 && row.every(Number.isFinite) && Math.abs(Math.hypot(...row.slice(3, 6)) - 1) < 0.02 && row[6] > 0 && row[7] > 0));
});
test('a zone stays in full a while longer than it took to come in, and as long as it is in the picture', () => {
  const zone = { id: 'a', box: [0, 0, 1, 1] }, full = (distance, held, seen) => zonesInFull([{ zone, distance }], { near: 6, held: new Set(held), seen: new Set(seen) }).has('a');
  assert.ok(full(5.9, [], [])); assert.ok(!full(6.1, [], [])); assert.ok(full(8.4, ['a'], [])); assert.ok(!full(8.6, ['a'], [])); assert.ok(full(30, ['a'], ['a'])); assert.ok(!full(30, [], ['a']));
  let held = new Set(), changes = 0; for (let i = 0; i < 200; i++) { const next = zonesInFull([{ zone, distance: 6 + 0.4 * Math.sin(i) }], { near: 6, held }); if (next.size !== held.size) changes++; held = next; } assert.equal(changes, 1);
});

test('levels: the first one follows the measured frame, a phone starts no higher than "light"', () => {
  assert.equal(firstLevel({ ms: 2 }), 3); assert.equal(firstLevel({ ms: 9 }), 2); assert.equal(firstLevel({ ms: 40 }), 0); assert.equal(firstLevel({ ms: 2, phone: true }), 1); assert.equal(firstLevel({ ms: 2, memory: 2 }), 0); assert.equal(firstLevel({ ms: NaN }), 2);
  for (let ms = 1, last = 9; ms < 60; ms++) { const level = firstLevel({ ms }); assert.ok(level <= last); last = level; }
});

test('levels: a phone that rises draws no more things than at level 1, only finer', () => {
  const [one, two] = [limitsOf(1, true), limitsOf(2, true)]; for (const what of ['near', 'guests', 'below', 'least', 'light', 'most', 'guest', 'load']) assert.equal(two[what], one[what], what); assert.ok(two.ratio > one.ratio);
  assert.equal(one.most, 200e3); for (let i = 0; i < 4; i++) { assert.equal(limitsOf(i).most, 350e3); assert.equal(limitsOf(i, true).mirror, LEVELS[i].mirror); } assert.equal(limitsOf(0, true).below, 0);
});
test('levels: slow frames lower it, and it never goes back to one that was too slow', () => {
  const watch = createWatch({ level: 3 }), seen = [3]; for (let i = 0; i < 6000; i++) { const level = watch.take(watch.level >= 2 ? 30 : 16.7); if (level !== seen.at(-1)) seen.push(level); } assert.deepEqual(seen, [3, 2, 1]);
});

test('levels: one rise at most, after a long calm; single slow frames, pauses and hidden tabs change nothing', () => {
  const watch = createWatch({ level: 1 }), seen = [1]; for (let i = 0; i < 9000; i++) { const level = watch.take(i % 97 === 0 ? 60 : 16.7); if (level !== seen.at(-1)) seen.push(level); } assert.deepEqual(seen, [1, 2]);
  const calm = createWatch({ level: 2 }); for (let i = 0; i < 4000; i++) { calm.take(i % 50 ? 0 : 5000, i % 50 === 0); } assert.equal(calm.level, 2);
  const border = createWatch({ level: 2, top: 3 }), path = [2]; for (let i = 0; i < 20000; i++) { const slow = border.level === 3 ? 26 : 16.7, level = border.take(slow); if (level !== path.at(-1)) path.push(level); } assert.deepEqual(path, [2, 3, 2]); // up once, too slow there, down for good
});

test('levels: a short burst from another program does not lower it on a fast screen; slow frames that last do, later while files come in', () => {
  const run = (watch, ms, seconds, busy) => { for (let t = 0; t < seconds * 1000; t += ms) watch.take(ms, true, busy); return watch.level; }, fresh = () => createWatch({ level: 2 });
  let watch = fresh(); run(watch, 7, 3); assert.equal(run(watch, 30, 0.7), 2); assert.equal(run(watch, 7, 3), 2); assert.equal(run(watch, 30, 0.7), 2); // two bursts apart from each other
  watch = fresh(); run(watch, 7, 3); assert.equal(run(watch, 30, 2.6), 1); watch = fresh(); run(watch, 7, 3); assert.equal(run(watch, 30, 2.6, true), 2); assert.ok(run(watch, 30, 3, true) < 2);
});
test('levels: a device that needs half a second for a frame goes to the plainest at once', () => {
  const watch = createWatch({ level: 2 }); for (let i = 0; i < 3; i++) assert.equal(watch.take(700), 2); assert.equal(watch.take(700), 0); for (let i = 0; i < 9000; i++) watch.take(16.7); assert.equal(watch.level, 0);
});

test('levels: no more points than the level allows, more than the screen has only at the top', () => {
  for (let level = 0; level < LEVELS.length; level++) for (const [w, h, d] of [[390, 844, 3], [1440, 900, 1], [2560, 1440, 2], [3840, 2160, 1]]) { const r = pixelRatio(level, w, h, d); assert.ok(r <= Math.max(d, LEVELS[level].finer || 0) + 1e-9 && r <= LEVELS[level].ratio); assert.ok(w * h * r * r <= LEVELS[level].pixels * 1.001 || r === 0.6, `${level} ${w}`); }
});

test('published models: too many triangles or too many bytes leave the light copy standing, a file used twice counts once', () => {
  const model = (src, triangles, bytes) => ({ src, triangles, bytes }), five = { models: Array(5).fill(model('a', 36e3, 425e3)) }, phone = limitsOf(1, true), computer = limitsOf(3);
  assert.ok(!tooHeavy(five, computer) && tooHeavy(five, phone)); assert.ok(tooHeavy({ models: [model('b', 9e3, 700e3)] }, computer)); assert.ok(tooHeavy({ models: [model('c', 15e3, 381e3)] }, phone)); assert.ok(!tooHeavy({ models: [model('d', 21e3, 116e3), model('e', 2e3, 10e3), model('f', 9e3, 123e3)] }, phone)); assert.ok(tooHeavy({ models: [model('g')] }, phone) && !tooHeavy({ models: [model('g')] }, computer));
});

test('tone curve: what Blender showed for the hall\'s colours, within a few of 255', () => {
  const known = [[[0.76, 0.014, 0.004], [214.3, 36.5, 0]], [[0, 0.4, 0.74], [73.8, 166, 201.2]], [[1, 0.53, 0.002], [216.8, 170.7, 74]], [[0.12, 0.6, 0.008], [109.9, 184.9, 17.3]], [[0.8, 0.81, 0.83], [199.1, 199.6, 200.5]], [[0.18, 0.18, 0.18], [117.6, 117.6, 117.6]], [[0.02, 0.02, 0.02], [22.9, 22.9, 22.9]], [[2, 2, 2], [228.6, 228.6, 228.6]], [[0, 0.16, 0.72], [15.2, 121.6, 202.6]]];
  for (const [color, want] of known) { const got = tone(color, { exposure: 1, saturation: 1, veil: 0 }).map((v) => v * 255); got.forEach((v, i) => assert.ok(Math.abs(v - want[i]) < 16, `${color}: ${got.map(Math.round)} for ${want}`)); assert.ok(got.reduce((s, v, i) => s + Math.abs(v - want[i]), 0) / 3 < 6, `${color}: ${got.map(Math.round)} for ${want}`); }
  for (let ev = -8, last = -1; ev < 7; ev += 0.25) { const [v] = tone([0.18 * 2 ** ev, 0.18 * 2 ** ev, 0.18 * 2 ** ev]); assert.ok(v >= last - 0.004, `${ev}`); last = v; } assert.ok(TONE_GLSL.includes('toneMappingExposure') && TONE.curve.length === 8);
});

test('the hall mirrors its left wall on the left: the six sides of the cube stand as three.js\' own cube camera has them', async () => {
  const { SIDES } = await import(`${HALL}hall-sky.js`), eye = new THREE.PerspectiveCamera(), own = new THREE.CubeCamera(0.1, 10, new THREE.WebGLCubeRenderTarget(4)); own.coordinateSystem = THREE.WebGLCoordinateSystem; own.updateCoordinateSystem();
  SIDES.forEach(([x, y, z, a, b, c], i) => { eye.up.set(a, b, c); eye.lookAt(x, y, z); assert.ok(eye.quaternion.angleTo(own.children[i].quaternion) < 1e-6, `side ${i}`); });
});

test('no violet leaves the tone curve, and red, orange, blue and green stay as they are', () => {
  for (const color of [[0.05, 0.02, 0.07], [0.3, 0.05, 0.6], [0.6, 0.1, 0.9], [0.02, 0.012, 0.025]]) { const [r, g, b] = tone(color); assert.ok((Math.max(r, b) - g) / Math.max(r, b) < 0.36, `${color}: ${[r, g, b].map((v) => Math.round(v * 255))}`); }
  assert.ok(tone([0.76, 0.014, 0.004])[1] < 0.3 && tone([0, 0.16, 0.72])[2] > 0.7); const [r, g, b] = tone([1, 0.13, 0.001]); assert.ok(r > g && g > b);
});
test('blue paint with red light on it stays blue: no strong colour past a hue of 236 degrees', () => {
  for (let r = 0; r <= 1.2; r += 0.1) for (let g = 0; g <= 1.2; g += 0.1) for (let b = 0; b <= 1.2; b += 0.1) { const [x, y, z] = tone([r, g, b]), high = Math.max(x, y, z), low = Math.min(x, y, z); if (z < high || high < 0.2 || (high - low) / high < 0.35) continue; const hue = 60 * ((x - y) / (high - low) + 4); assert.ok(hue < 236, `${[r, g, b].map((v) => v.toFixed(1))}: ${hue.toFixed(0)}`); }
});

test('the tone curve leaves three.js as it was, however often a hall is opened', () => {
  const before = THREE.ShaderChunk.tonemapping_pars_fragment, a = installTone(), b = installTone(); assert.ok(THREE.ShaderChunk.tonemapping_pars_fragment.includes('hallTone')); a(); a(); assert.ok(THREE.ShaderChunk.tonemapping_pars_fragment.includes('hallTone')); b(); assert.equal(THREE.ShaderChunk.tonemapping_pars_fragment, before);
});

test('the floor\'s eye sees a thing where its mirror image is, upside down, and turns nothing inside out', () => {
  const camera = new THREE.PerspectiveCamera(46, 1.6, 0.1, 50), eye = new THREE.PerspectiveCamera(); camera.position.set(0.3, 1.65, -0.8); camera.rotation.set(-0.12, 0.3, 0, 'YXZ'); camera.updateMatrixWorld(); mirrorCamera(camera, eye); assert.ok(eye.matrixWorld.determinant() > 0);
  for (const p of [[-1, 1.2, -7], [2, 0.3, -5], [0, 3.4, -9]]) { const seen = new THREE.Vector3(...p).applyMatrix4(eye.matrixWorldInverse).applyMatrix4(eye.projectionMatrix), image = new THREE.Vector3(p[0], -p[1], p[2]).project(camera); assert.ok(Math.abs(seen.x - image.x) < 1e-6 && Math.abs(seen.y + image.y) < 1e-6 && Math.abs(seen.z - image.z) < 1e-6); }
});

test('halos: only the round tubes of a machine, not its lit letters', () => {
  const rows = [{ color: [1, 1, 1], kind: 'paint' }, { color: [0, 0.5, 1], kind: 'neon', see: 2 }], painted = (g, row) => g.setAttribute('_mat', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(row), 1));
  const ring = painted(new THREE.TorusGeometry(1, 0.02, 6, 24), 1), tubes = tubesOf(ring, rows); assert.equal(tubes.index.count, ring.index.count); assert.equal(tubes.attributes.position.count, 6 * 24); assert.ok(tubes.attributes.position.count < ring.attributes.position.count);
  const cut = painted(new THREE.TorusGeometry(1, 0.02, 6, 24).toNonIndexed(), 1); cut.computeVertexNormals(); cut.setIndex([...Array(cut.attributes.position.count).keys()]); assert.equal(tubesOf(cut, rows).attributes.position.count, 6 * 24); // flat sides, no corner shared: still one closed tube
  assert.equal(tubesOf(painted(new THREE.TorusGeometry(1, 0.02, 6, 24), 0), rows), null); assert.equal(tubesOf(painted(new THREE.PlaneGeometry(1, 1), 1), rows), null); assert.equal(tubesOf(painted(new THREE.BoxGeometry(1, 1, 0.01), 1), rows), null); assert.equal(paletteTexture(rows).image.data[7], 2);
});

test('the queue takes the nearest first and lets go when the hall is left', async () => {
  const ended = new AbortController(), queue = createQueue({ signal: ended.signal, atOnce: 1 }), done = [], job = (name, rank) => queue.add(() => rank, async () => { await null; done.push(name); }); await Promise.all([job('far', 9), job('near', 1), job('middle', 4)]); assert.deepEqual(done, ['near', 'middle', 'far']);
  const slow = queue.add(() => 0, () => new Promise((yes) => setTimeout(yes, 20))), left = queue.add(() => 1, async () => {}); await Promise.resolve(); await Promise.resolve(); ended.abort(); await assert.rejects(left, { name: 'AbortError' }); await slow;
});

const folder = new URL('../../assets/play/20270203/hall/', import.meta.url);
test('the export: every file the manifest names is there, every paint and picture it uses is listed', { skip: !existsSync(new URL('manifest.json', folder)) }, async () => {
  const { gunzipSync } = await import('node:zlib'), source = JSON.parse(readFileSync(new URL('manifest.json', folder), 'utf8')), data = readManifest(source, ''), names = new Set();
  for (const zone of data.zones) for (const entry of [zone.near, zone.far]) {
    if (!entry) continue; const file = new URL(entry.url, folder); assert.ok(existsSync(file), entry.url); const zipped = readFileSync(file); if (entry.bytes) assert.equal(zipped.length, entry.bytes, entry.url); const raw = gunzipSync(zipped), buffer = unpack(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)), length = new DataView(buffer).getUint32(12, true), gltf = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 20, length)));
    for (const node of gltf.nodes) { if (node.mesh === undefined) continue; const [item, kind = ''] = node.name.split(':'); assert.ok(data.items[item], node.name); assert.ok(['', 'paint', 'print', 'screen', 'glass', 'floor', 'model', 'beam', 'film', 'cloth'].includes(kind), node.name); if (kind === 'print' || kind === 'screen') names.add(gltf.materials[gltf.meshes[node.mesh].primitives[0].material].name); }
  }
  for (const name of names) { assert.ok(data.pictures[name], name); assert.ok(existsSync(new URL(data.pictures[name].url, folder)), name); } for (const row of data.palette) assert.ok(row.color.every((c) => c >= 0 && c < 60));
  for (const zone of data.zones) if (zone.light) for (const url of [zone.light.url, zone.light.small]) if (url) assert.ok(existsSync(new URL(url, folder)), url);
});

test('wide lamps as a mirror sees them: one-sided panes in the hall, one drawing with the box round them', async () => {
  const { PANES } = await import(`${HALL}hall-lamps.js`), { panesGeometry } = await import(`${HALL}hall-panes.js`); assert.ok(PANES.length > 10);
  for (const p of PANES) { assert.equal(p.length, 13); assert.ok(p.every(Number.isFinite)); const [x, y, z, , , , , , , r, g, b, spread] = p; assert.ok(Math.abs(x) < 9 && y > 0 && y < 5 && z < 1.5 && z > -23, p.join()); assert.ok(Math.min(r, g, b) >= 0 && spread > 0 && spread <= Math.PI + 1e-3); }
  const box = new THREE.BoxGeometry(2, 2, 2), g = panesGeometry([[0, 3, 0, 1, 0, 0, 0, 0, 0.5, 1, 1, 1, 1]], { box }), n = g.attributes.normal, last = n.count - 1; assert.equal(g.index.count, 36 + 6); assert.equal(g.attributes.pane.getW(0), 0);
  assert.ok(g.attributes.pane.getW(last) > 0 && Math.abs(Math.hypot(n.getX(last), n.getY(last), n.getZ(last)) - 1) < 1e-6);
});

test('the floor\'s picture has smooth edges: a line of light thinner than its points must not come and go', async () => {
  const { createMirror } = await import(`${HALL}hall-mirror.js`), shared = Object.fromEntries(['mirror', 'canvasSize', 'mirrorSize', 'mirrorLens', 'mirrorOn'].map((k) => [k, { value: k.endsWith('Size') ? new THREE.Vector2() : null }]));
  const mirror = createMirror({ shared }); mirror.resize(800, 600, 0.5); assert.ok(mirror.target.samples >= 4); assert.deepEqual([mirror.target.width, mirror.target.height], [400, 300]); mirror.resize(800, 600, 0); assert.equal(mirror.target, null);
});

test('a new picture of the surroundings takes the old one\'s place slowly, and the old one is free before the next begins', async () => {
  const { createSky } = await import(`${HALL}hall-sky.js`), { createMaterials } = await import(`${HALL}hall-materials.js`), kit = createMaterials({ palette: standIn.palette }), { shared } = kit, blank = shared.skyWas.value, sky = createSky(kit);
  const renderer = { getRenderTarget: () => null, setRenderTarget() {}, clear() {}, render() { assert.equal(shared.skyWas.value, blank); } }, all = (softly) => { while (sky.busy) sky.step(renderer, null, softly); };
  sky.begin({ size: 16 }); all(true); assert.equal(sky.fading, false); const first = shared.sky.value; // the first one has nothing to replace
  sky.begin({ size: 16 }); all(true); assert.ok(sky.fading); assert.equal(shared.skyWas.value, first); assert.equal(shared.skyMix.value, 0); assert.equal(sky.fade(0.1), true); assert.ok(shared.skyMix.value > 0 && shared.skyMix.value < 1);
  sky.fade(9); assert.equal(sky.fading, false); assert.equal(shared.skyWas.value, blank); assert.equal(sky.fade(1), false); sky.begin({ size: 16 }); all(false); assert.equal(sky.fading, false); sky.dispose();
});

test('no frame waits for the shaders of the soft mirror: one size for all levels, and nobody asks for it while it is being built', async () => {
  const { createSky } = await import(`${HALL}hall-sky.js`), { createMaterials } = await import(`${HALL}hall-materials.js`), { LEVELS } = await import(`${HALL}hall-quality.js`), sky = createSky(createMaterials({ palette: standIn.palette }), 'sky', { softSize: 128 });
  const renderer = { getRenderTarget: () => null, setRenderTarget() {}, clear() {}, render() {}, compile() {} }, take = (size) => { sky.begin({ size }); while (sky.busy) sky.step(renderer, null, false); }, built = [];
  assert.ok(new Set(LEVELS.map((level) => level.sky)).size > 1, 'the levels differ in the cube, so the size has to be held');
  take(LEVELS[1].sky); let done; const wait = sky.prepare(renderer, (both) => { built.push(...both.children.map((mesh) => mesh.material)); return new Promise((yes) => { done = yes; }); });
  assert.equal(built.length, 2); assert.equal(built[1].defines.CUBEUV_MAX_MIP, '7.0'); take(LEVELS[2].sky); assert.equal(sky.soft(renderer), null, 'still being built: nothing yet, and no waiting'); done(); await wait; sky.dispose();
});
