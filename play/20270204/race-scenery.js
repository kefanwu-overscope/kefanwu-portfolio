// A bright, wide landscape round any racing course: sky, sun, air, road, verge, meadows, woods, hills and the things that stand beside a
// race. State in, picture out. It holds no rules, no score, no text. How to use it: tools/studio-play-20270119/race-scenery.md
import * as THREE from 'three';
import { createAir } from './race-scenery-air.js';
import { bakeSoft, createGround, createLandMap, createRoad } from './race-scenery-ground.js';
import { createLand } from './race-scenery-course.js';
import { createField, createGrass } from './race-scenery-grass.js';
import { plantCourse } from './race-scenery-plants.js';
import { createTrees } from './race-trees-cards.js';
import { createProps, planProps } from './race-scenery-props.js';
import { bakeShade } from './race-scenery-shade.js';
import { bakeGround } from './race-ground.js';

export { at, createLand, fromLine, fromTrack, openGround, roomAt, testCourse } from './race-scenery-course.js';
const HOME = new URL('../../assets/play/20270121/scenery/', import.meta.url).href, REAL = '../../20270129/'; // (pictures of real plants and grass, shared by the games)

/* ---------- the look: everything that makes the mood stands here ---------- */
export const LOOKS = Object.freeze({
  // late afternoon in early summer, the sun low on the left of the start
  golden: { sun: { elevation: 21, azimuth: 78, tint: [1.06, 0.99, 0.88], strength: 1 }, sky: { power: 13, mie: 3.4e-6, tint: [1.0, 0.93, 1.05] }, deep: [0.82, 1.0, 1.18], fill: 1.35, ground: [0.075, 0.095, 0.045], clouds: 1.0, air: [0.00016, 0.004, 0.024, 0.80],
    road: [1.05, 0.95, 0.52, 0.42], kerb: [[0.50, 0.018, 0.014], [0.62, 0.62, 0.60]], mown: [0.056, 0.106, 0.030], leaf: [1.0, 1.0, 1.0],
    film: { white: 1.31, warm: 0.05, contrast: 0.05, colour: 1.0, noViolet: true }, // what the picture is made on (light-film.js); every race gives it to the frame
    land: { fields: [[0.082, 0.132, 0.034], [0.112, 0.158, 0.040], [0.068, 0.118, 0.030], [0.230, 0.200, 0.078], [0.095, 0.148, 0.036], [0.150, 0.172, 0.052], [0.076, 0.126, 0.036]], meadow: [0.084, 0.138, 0.034], forest: [0.026, 0.050, 0.017] }, hills: { near: 8, middle: 150, far: 470 } },
});

/* ---------- the pictures ---------- */
export async function loadScenery({ signal, simple = false } = {}) {
  const loader = new THREE.ImageBitmapLoader(); loader.setOptions({ imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  const one = async (name, { color = true, repeat = false, sharp = 4 } = {}) => { const image = await loader.loadAsync(HOME + name), t = new THREE.Texture(image); t.flipY = false; t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = sharp; t.needsUpdate = true; return t; };
  const [clouds, plants, plantsFacing, meadow, tufts, turf, people, peopleFacing] = await Promise.all([one('clouds.webp', { sharp: 1 }), one(`${REAL}plants/plants${simple ? '-half' : ''}.webp`, { sharp: 1 }), one(`${REAL}plants/plants-facing.webp`, { color: false, sharp: 1 }), one(`${REAL}surfaces/grass-meadow${simple ? '-half' : ''}.webp`, { repeat: true, sharp: simple ? 4 : 8 }), one('tufts.webp'), one(`${REAL}surfaces/grass-mown${simple ? '-half' : ''}.webp`, { repeat: true, sharp: simple ? 4 : 8 }), one('people.webp'), one('people-facing.webp', { color: false })]); clouds.wrapS = THREE.RepeatWrapping; if (signal?.aborted) throw new DOMException('left', 'AbortError');
  const all = { clouds, plants, plantsFacing, meadow, tufts, turf, people, peopleFacing }; return { ...all, dispose() { for (const t of Object.values(all)) { t.dispose(); t.image?.close?.(); } } };
}

// HOT LAP and CONE RUSH keep what moves in race-world.js: the cones with their shadows, smoke and tyre marks. Build that world with a scene of its own
// (scene: new THREE.Scene(), course: { ...course, rubber: false }), call borrow(night) and add the group it returns to the landscape's scene; its night stays
// behind: ground, sky, lamps and their light. Go on calling night.update(state, camera, dt), night.hitCone, night.mark and night.smokeAt as before.
export function borrow(night, { smoke = [0.62, 0.61, 0.60] } = {}) {
  const all = [...night.scene.children], glow = all.findIndex((o) => o.material?.blending === THREE.AdditiveBlending); let from = glow; all.forEach((o, k) => { if (o.isLight) from = Math.max(from, k + 1); });
  if (glow < 0) throw new Error('borrow: race-world.js has changed, its lamps were not found'); // (cones, marks and smoke are what it adds after the lamps' glow and their lights)
  const group = new THREE.Group(); group.name = 'scenery-borrowed'; group.add(...all.slice(from + 1));
  group.traverse((o) => { const m = o.material; if (m?.isShaderMaterial && m.fragmentShader.includes('gl_FragColor = vec4(lit, a);')) { m.fragmentShader = m.fragmentShader.replace('gl_FragColor = vec4(lit, a);', `gl_FragColor = vec4(lit * vec3(${smoke.map((v) => (v / 0.21).toFixed(3)).join(', ')}), a * 0.8);`); m.needsUpdate = true; } });
  return group;
}

/* ---------- the whole of it ---------- */
// textures: createTextures() of race-material.js. pictures: loadScenery(). course: see race-scenery-course.js. extra: a course's own paint
// (createGround's `extra` in race-ground.js; HOT LAP's roadPaint fits). scene: one to build in.
export function createScenery({ renderer, textures, pictures, course, look = 'golden', simple = false, scene = new THREE.Scene(), extra = null, plain = true, props: plan = {} } = {}) {
  const began = performance.now(), times = {}, clock = (name, make) => { const t = performance.now(), o = make(); times[name] = Math.round(performance.now() - t); return o; }, owned = [], keep = (o) => { owned.push(o); return o; }, L = typeof look === 'string' ? LOOKS[look] : look, group = new THREE.Group(); group.name = 'scenery'; scene.add(group);
  const blank = keep(new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1)); blank.needsUpdate = true;
  const air = keep(clock('air', () => createAir({ renderer, look: L, clouds: pictures.clouds, blank, simple }))); group.add(air.sky, air.key, air.key.target); scene.environment = air.environment.texture; scene.environmentIntensity = 1; const hazeAt = new THREE.Color(...air.fill[0].toArray().map((v) => v * 0.9)); scene.fog = new THREE.FogExp2(hazeAt, L.air[0]);
  const softly = keep(clock('soft', () => bakeSoft(renderer, simple))), maps = keep(clock('stones', () => bakeGround(renderer, simple ? 1024 : 2048))), land = clock('land', () => createLand(course, { hills: L.hills })), landMap = keep(clock('fields', () => createLandMap(course, land, L.land, { size: simple ? 256 : 512 })));
  const road = keep(clock('road', () => createRoad({ course, land, air, maps, soft: softly, noise: textures.noise, simple, extra, look: L, plain }))), ground = keep(clock('ground', () => createGround({ course, land, air, softly, turf: pictures.turf, meadow: pictures.meadow, turfMean: new THREE.Vector3(0.2, 0.2, 0.2), landMap, wall: road.wall, look: L, simple }))); group.add(road.group, ground.group);
  const planned = clock('plan', () => planProps({ course, land, way: air.way, plan, simple })), { keepOut } = planned, field = keep(clock('field', () => createField(course, land, keepOut))), props = keep(clock('props', () => createProps({ planned, air, pictures, field }))), trees = keep(clock('trees', () => createTrees({ renderer, air, pictures, simple, look: L }))); clock('plant', () => trees.add(plantCourse({ course, land, landMap, keepOut, way: air.way, simple }))); group.add(trees.group, props.group);
  const grass = keep(createGrass({ air, softly, pictures, landMap, field, look: L, simple })); group.add(grass.mesh);
  const shade = keep(clock('shade', () => { const casters = new THREE.Group(), lists = trees.kinds.map(() => []); for (const t of trees.all) if (t.kind < 5 && t.x > course.box.x0 - 90 && t.x < course.box.x1 + 90 && t.z > course.box.z0 - 90 && t.z < course.box.z1 + 90) lists[t.kind].push(t); const made = lists.map((list, k) => { const m = trees.crowd(trees.kinds[k].geometry, trees.kinds[k].photo, Math.max(1, list.length)); m.fill(list); casters.add(m); return m; }); const built = props.caster(); casters.add(built); const map = bakeShade({ renderer, casters, course, way: air.way, field, simple }); for (const m of [...made, built]) m.geometry.dispose(); return map; })); air.uniforms.uShade.value = shade.texture; air.uniforms.uShadeBox.value.copy(shade.box); let sunny = 1;
  const parts = [...props.parts, ...road.parts, ...ground.parts], frustum = new THREE.Frustum(), M = new THREE.Matrix4(), cars = air.uniforms.uCars.value, tyres = air.uniforms.uTyres.value; let time = 0; times.all = Math.round(performance.now() - began);

  // state: { x, z, heading, height, contacts } of the visitor's car; others: the same (without contacts) for up to five more cars.
  function update(state, camera, dt = 0, others = []) {
    time += dt; const { x = 0, z = 0, heading = 0, height = 0 } = state; camera.updateMatrixWorld(); frustum.setFromProjectionMatrix(M.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); for (const p of parts) p.cull(frustum, camera.position); trees.cull(frustum, camera.position, camera); trees.tick(dt); props.tick(dt); grass.update(camera, dt, camera.position.y - land.height(camera.position.x, camera.position.z));
    const f = Math.sin(heading), g = Math.cos(heading), now = (shade.read(x, z) + shade.read(x + f, z + g) + shade.read(x - f, z - g)) / 3; sunny = dt ? sunny + (now - sunny) * Math.min(1, dt * 16) : now; air.key.intensity = 0.06 + 0.94 * sunny;
    cars[0].set(x, z, Math.sin(heading), Math.cos(heading)); if (state.hidden) cars[0].x = 1e6; others.slice(0, 5).forEach((o, k) => cars[k + 1].set(o.x, o.z, Math.sin(o.heading), Math.cos(o.heading))); air.uniforms.uCarsMany.value.x = 1 + Math.min(5, others.length); if (state.contacts) state.contacts.forEach((p, k) => tyres[k].set(p.x, p.z, 0, 0));
    const ahead = others.length ? air.reach * 0.35 : 0.6; air.follow(x + Math.sin(heading) * ahead, height, z + Math.cos(heading) * ahead); air.sky.position.copy(camera.position);
  }
  air.sky.onBeforeRender = () => air.link(); // (drawn first, right after the shadow)
  return { group, scene, sun: air.key, key: air.key, sky: air.sky, environment: air.environment, fog: scene.fog, exposure: 1.05, land, course, air, road, ground, trees, grass, props, shade, times, look: L, update, heightAt: land.height, normalAt: land.normal,
    dispose() { for (const o of owned) o.dispose(); group.removeFromParent(); if (scene.environment === air.environment.texture) scene.environment = null; } };
}
