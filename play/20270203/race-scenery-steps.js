// The landscape of a race put together step by step, so that the page goes on breathing while it is made (race-scenery.js makes it in one go). The parts, their order and what
// update() does are those of createScenery() there; when that changes, this follows. tools/studio-play-20270119/race-scenery.md
import * as THREE from 'three';
import { LOOKS, createLand } from './race-scenery.js';
import { createAir } from './race-scenery-air.js';
import { bakeSoft, createGround, createLandMap, createRoad } from './race-scenery-ground.js';
import { createField, createGrass } from './race-scenery-grass.js';
import { plantCourse } from './race-scenery-plants.js';
import { createTrees } from './race-trees-cards.js';
import { createProps, planProps } from './race-scenery-props.js';
import { bakeShade } from './race-scenery-shade.js';
import { bakeGround } from './race-ground.js';
import { warm } from './drive-warm.js';

// What waits for no picture: the shape of the land, the map of its fields and woods, the grain of road and verge. A race begins it with its first request, before it waits for its files, and gives it to buildWorld() as `begun`.
// Belongs to whoever began it (dispose()). ready: the parts; it fails with an AbortError when the visitor has left.
export function beginWorld({ renderer, course: own, look = 'golden', simple = false, signal = null, hurry = () => true }) { // (hurry(): somebody waits for it; before that it takes only a few thousandths of a second at a time)
  const times = {}, owned = [], L = typeof look === 'string' ? LOOKS[look] : look; let gone = false;
  const keep = (o) => { if (gone) { o.dispose(); throw new DOMException('left', 'AbortError'); } owned.push(o); return o; }, rest = async () => { await new Promise((yes) => setTimeout(yes)); if (gone || signal?.aborted) throw new DOMException('left', 'AbortError'); };
  const painted = async (name, make) => { const from = performance.now(), forget = await warm(renderer, make); times[`${name}, shaders`] = Math.round(performance.now() - from); try { await rest(); return keep(make(renderer)); } finally { forget(); } }; // (painted with a shader: the shader is built first, while the page goes on)
  const ready = (async () => {
    const soft = painted('soft', (gl) => bakeSoft(gl, simple)), stones = painted('stones', (gl) => bakeGround(gl, simple ? 1024 : 2048)); for (const one of [soft, stones]) one.catch(() => {});
    await rest(); const course = own(); await rest(); const land = createLand(course, { hills: L.hills }); await rest(); const landMap = keep(createLandMap(course, land, L.land, { size: simple ? 256 : 512, later: true })), from = performance.now(); let longest = 0;
    for (let row = 0, rows = 8; row < landMap.size;) { const at = performance.now(); landMap.fill(row, row + rows); row += rows; const took = performance.now() - at; longest = Math.max(longest, took); rows = Math.max(1, Math.min(64, Math.round(rows * (hurry() ? 32 : 5) / Math.max(1, took)))); await rest(); } times.fields = Math.round(longest); times['fields, all'] = Math.round(performance.now() - from);
    const [softly, maps] = await Promise.all([soft, stones]); return { course, land, landMap, softly, maps };
  })(); ready.catch(() => {});
  return { ready, times, simple, dispose() { gone = true; for (const o of owned.splice(0)) o.dispose(); } };
}

// begun: beginWorld()'s, if it was called before. course(): the course (race-scenery-course.js). extra: a course's own paint, as for createScenery(). shine: how much of the sun's shine on the road is left
// breathe(share): waits for the next picture of the page; share: how much of the work is done (0 to 1)
export async function buildWorld({ renderer, textures, pictures, course: own, extra = null, shine = 0.28, simple = false, scene, breathe = async () => {}, look = 'golden', plan = {}, begun = null }) {
  const times = begun?.times || {}, began = performance.now(), owned = [], keep = (o) => { owned.push(o); return o; }, L = typeof look === 'string' ? LOOKS[look] : look, group = new THREE.Group(); group.name = 'scenery'; let done = 0, rested = performance.now();
  const step = async (name, share, make) => { const from = performance.now(), o = make(); times[name] = Math.round(performance.now() - from); done += share; if (performance.now() - rested > 20) { try { await breathe(done); } catch (error) { o?.dispose?.(); throw error; } rested = performance.now(); } return o; }; // (shares: about what each step costs; small steps go together, or the page's own pictures cost more time than they do)
  // a step that paints with a shader: the shader is built first, while the page goes on
  const painted = async (name, share, make) => { const from = performance.now(), forget = await warm(renderer, make); times[`${name}, shaders`] = Math.round(performance.now() - from); try { await breathe(done + share * 0.7); return await step(name, share, () => make(renderer)); } finally { forget(); } }; // (breathe() throws when the visitor has left: what this step had made goes then too)
  try {
    begun ||= keep(beginWorld({ renderer, course: own, look, simple })); const blank = keep(new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1)); blank.needsUpdate = true;
    const air = keep(await painted('air', 0.14, (gl) => createAir({ renderer: gl, look: L, clouds: pictures.clouds, blank, simple }))); group.add(air.sky, air.key, air.key.target); const haze = new THREE.Color(...air.fill[0].toArray().map((v) => v * 0.9));
    const { course, land, landMap, softly, maps } = await begun.ready; done += 0.39; await breathe(done);
    const road = keep(await step('road', 0.02, () => createRoad({ course, land, air, maps, soft: softly, noise: textures.noise, simple, extra, look: L, plain: true }))); road.uniforms.uRoadLook.value.z *= shine; // (less of the sun's shine than in the landscape's own pictures: a racer must see the line and the bend when he drives into it)
    const ground = keep(await step('ground', 0.07, () => createGround({ course, land, air, softly, turf: pictures.turf, meadow: pictures.meadow, turfMean: new THREE.Vector3(0.2, 0.2, 0.2), landMap, wall: road.wall, look: L, simple }))); group.add(road.group, ground.group);
    const planned = await step('plan', 0.02, () => planProps({ course, land, way: air.way, plan, simple })), { keepOut } = planned, field = keep(await step('field', 0.06, () => createField(course, land, keepOut))), props = keep(await step('props', 0.03, () => createProps({ planned, air, pictures, field }))), trees = keep(await step('trees', 0.08, () => createTrees({ renderer, air, pictures, simple, look: L }))); await step('plant', 0.08, () => trees.add(plantCourse({ course, land, landMap, keepOut, way: air.way, simple }))); group.add(trees.group, props.group);
    const grass = keep(await step('grass', 0.02, () => createGrass({ air, softly, pictures, landMap, field, look: L, simple }))); group.add(grass.mesh);
    const shade = keep(await step('shade', 0.04, () => { const casters = new THREE.Group(), lists = trees.kinds.map(() => []); for (const t of trees.all) if (t.kind < 5 && t.x > course.box.x0 - 90 && t.x < course.box.x1 + 90 && t.z > course.box.z0 - 90 && t.z < course.box.z1 + 90) lists[t.kind].push(t); const made = lists.map((list, k) => { const m = trees.crowd(trees.kinds[k].geometry, trees.kinds[k].photo, Math.max(1, list.length)); m.fill(list); casters.add(m); return m; }), built = props.caster(); casters.add(built); const map = bakeShade({ renderer, casters, course, way: air.way, field, simple }); for (const m of [...made, built]) m.geometry.dispose(); return map; })); air.uniforms.uShade.value = shade.texture; air.uniforms.uShadeBox.value.copy(shade.box);
    scene.add(group); scene.background = null; scene.environment = air.environment.texture; scene.environmentIntensity = 1; scene.fog = new THREE.FogExp2(haze, L.air[0]); times.all = Math.round(performance.now() - began);

    let sunny = 1; const parts = [...props.parts, ...road.parts, ...ground.parts], frustum = new THREE.Frustum(), M = new THREE.Matrix4(), cars = air.uniforms.uCars.value, tyres = air.uniforms.uTyres.value;
    // state: { x, z, heading, height, contacts, hidden } of the visitor's car; others: { x, z, heading } of up to five more. focus: where the live shadow lies, if not round the car
    function update(state, camera, dt = 0, others = []) {
      const { x, z, heading, height } = state; camera.updateMatrixWorld(); frustum.setFromProjectionMatrix(M.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); for (const p of parts) p.cull(frustum, camera.position); trees.cull(frustum, camera.position, camera); trees.tick(dt); props.tick(dt); grass.update(camera, dt, camera.position.y - land.height(camera.position.x, camera.position.z));
      const f = Math.sin(heading), g = Math.cos(heading), now = (shade.read(x, z) + shade.read(x + f, z + g) + shade.read(x - f, z - g)) / 3; sunny = dt ? sunny + (now - sunny) * Math.min(1, dt * 16) : now; air.key.intensity = 0.06 + 0.94 * sunny;
      cars[0].set(state.hidden ? 1e6 : x, z, f, g); let n = 1; for (const o of others) if (n < 6) cars[n++].set(o.x, o.z, Math.sin(o.heading), Math.cos(o.heading)); air.uniforms.uCarsMany.value.x = n; state.contacts?.forEach((p, k) => tyres[k].set(p.x, p.z, 0, 0)); const ahead = others.length ? air.reach * 0.35 : 0.6; air.follow(x + f * ahead, height, z + g * ahead); air.sky.position.copy(camera.position);
    }
    air.sky.onBeforeRender = () => air.link();
    return { group, course, air, road, key: air.key, environment: air.environment, trees, props, shade, times, update, heightAt: land.height, get sun() { return air.key.intensity; }, sunAt: shade.read, dispose() { for (const o of owned) o.dispose(); group.removeFromParent(); scene.environment = scene.fog = null; } };
  } catch (error) { for (const o of owned) o.dispose(); throw error; }
}
