// The cameras of CONE RUSH: one low and close behind the car, with the lens the three races share (race-rush.js); it turns towards the next gate, so that one always sees where to go, and keeps
// the car in the picture. What the player steers he sees at once: it goes round with the car without a lag one could take for the car's own, and its horizon lies still. And the still ones of race-camera.js for the start and the end. Moves the camera it is given, nothing else. tools/studio-play-20270119/steering.md
import * as THREE from 'three';
import { clamp, lerp, smooth } from './race-geometry.js';
import { createRaceCamera } from './race-camera.js';
import { RUSH, createLens } from './race-rush.js';
import { TOP } from './steering-sound.js';

export const LENS = Object.freeze({ ...RUSH.steering, full: TOP }); // (its full width belongs to this course's top speed)
const turn = (d) => Math.atan2(Math.sin(d), Math.cos(d));

export function createEye(camera, { calm = () => false } = {}) {
  const still = createRaceCamera(camera, { calm: calm() }), lens = createLens(LENS, { calm }), aim = new THREE.Vector3(), at = new THREE.Vector3(), from = { at: new THREE.Vector3(), aim: new THREE.Vector3(), fov: 45 };
  let name = null, yaw = null, sway = 0, left = 0, long = 1, quick = 0, kicked = 0, way = 1, clock = 0; still.flight = 1.5;
  return {
    get aim() { return name === 'chase' ? aim : still.aim; }, get quick() { return name === 'chase' && left <= 0 ? quick : 0; }, get name() { return name; },
    cut() { name = null; yaw = null; left = 0; kicked = 0; lens.reset(); still.cut(); },
    // a blow: the picture jolts, more for a larger one (0 to 1)
    kick(much = 1) { if (calm()) return; kicked = Math.max(kicked, much); way = -way; clock = 0; },
    near(car, how, dt) { name = 'near'; yaw = null; still.near(car, how, dt); },
    start(car) { name = 'near'; yaw = null; still.start(car); },
    // car: { x, z, heading, speed, ax, ay }; road(d): the way d metres further on, { x, z }; see: { x, z }, the middle of the next gate; within: how far from the picture's middle it may stand (1: at the side
    // edge); the car itself always stands in the middle; rough: 0 to 1; flight: seconds from where the camera was; drop: metres it looks higher or lower
    chase(car, road, dt, { see = null, within = 0.5, rough = 0, flight = 1.1, drop = 0 } = {}) {
      if (name !== 'chase') { if (name !== null && flight > 0 && !calm()) { from.at.copy(camera.position).sub(at.set(car.x, 0, car.z)); from.aim.copy(still.aim).sub(at); from.fov = camera.fov; left = long = flight; } else left = 0; name = 'chase'; yaw = null; }
      const p = smooth((1.35 - camera.aspect) / 0.8), v = car.speed || 0, near = road(8 + 0.32 * v), far = road(clamp(12 + 0.9 * v, 14, 50)), out = lens.step(car, dt, { tall: p, rough }); quick = out.quick;
      const a = clamp(turn(Math.atan2(near.x - car.x, near.z - car.z) - car.heading), -1.1, 1.1), b = clamp(turn(Math.atan2(far.x - car.x, far.z - car.z) - car.heading), -1.1, 1.1), half = Math.tan(out.fov * Math.PI / 360) * camera.aspect; let want = car.heading + 0.08 * a + lerp(0.16, 0.24, p) * b; // (it turns with the car, and looks a little into the corner)
      // round the car as far as it needs to have the next gate in the picture
      if (see) { const r = Math.hypot(see.x - car.x, see.z - car.z), to = Math.atan2(see.x - car.x, see.z - car.z), off = (y) => { const d = turn(to - y), deep = out.back + r * Math.cos(d); return deep > 0.5 ? r * Math.sin(d) / deep / half : 9 * Math.sign(d); }, first = off(want), side = Math.sign(first), least = clamp((r - 3) / 5); let more = 0; if (Math.abs(first) > within) while (more < 0.75 && off(want + side * more) * side > within) more += 0.02; want += side * more * least; }
      if (yaw === null || dt <= 0) { if (yaw === null) { yaw = want; sway = 0; } } else { yaw += turn(want - yaw) * (1 - Math.exp(-dt * 15)); sway += ((calm() ? 0 : clamp((car.ay || 0) * -0.0025, -0.06, 0.06)) - sway) * (1 - Math.exp(-dt * 8)); }
      const s = Math.sin(yaw), c = Math.cos(yaw); at.set(car.x - s * out.back + c * sway, out.up, car.z - c * out.back - s * sway); aim.set(car.x + s * out.reach, out.aim + drop, car.z + c * out.reach); let fov = out.fov;
      if (left > 0) { left = Math.max(0, left - dt); const k = smooth(1 - left / long), x = at.x - car.x, z = at.z - car.z, r0 = Math.hypot(from.at.x, from.at.z), r1 = Math.hypot(x, z), a0 = Math.atan2(from.at.x, from.at.z), a1 = a0 + k * turn(Math.atan2(x, z) - a0), r = lerp(r0, r1, k); at.set(car.x + Math.sin(a1) * r, lerp(from.at.y, at.y, k), car.z + Math.cos(a1) * r); aim.set(car.x + lerp(from.aim.x, aim.x - car.x, k), lerp(from.aim.y, aim.y, k), car.z + lerp(from.aim.z, aim.z - car.z, k)); fov = lerp(from.fov, fov, k); }
      clock += dt; kicked *= Math.exp(-4.2 * dt); if (kicked < 0.004) kicked = 0; const jolt = kicked * Math.cos(clock * 34) * way;
      camera.position.copy(at); camera.fov = fov + 5 * kicked; camera.lookAt(aim); if (!calm()) { camera.rotateZ(0.030 * jolt); camera.rotateX(0.008 * kicked * Math.sin(clock * 47)); } camera.updateProjectionMatrix(); camera.updateMatrixWorld(); if (left <= 0) lens.shake(camera, innerHeight);
    },
  };
}
