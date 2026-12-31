// The brake play's cameras: one that follows the car and looks into the bend that comes, low ones for the start and the end, one beside the road
// for the replay. A change of camera is a short flight round the car, never over it, or a cut under reduced motion.
import * as THREE from 'three';
import { clamp, lerp, smooth } from './race-geometry.js';
import { RUSH, createLens } from './race-rush.js';

const turn = (d) => Math.atan2(Math.sin(d), Math.cos(d));

export function createEye(camera, { calm = () => false } = {}) {
  const shot = { at: new THREE.Vector3(), aim: new THREE.Vector3(), fov: 45 }, from = { at: new THREE.Vector3(), aim: new THREE.Vector3(), fov: 45 }, aim = new THREE.Vector3();
  let name = null, left = 0, long = 1, yaw = null, sway = 0; const lens = createLens(RUSH.brakeSim, { calm }), shut = { quick: 0 }; // (how fast the picture is, for what is drawn after it)
  camera.near = 0.08; camera.far = 9000; // (the hills stand up to 6 km away)
  // how tall the free picture is: 0 for a wide one, 1 for a phone held upright
  let shape = 1.6, frame = { width: 1440, height: 560, canvas: 900 }; const tall = () => smooth((1.45 - shape) / 0.75);
  // the angle at which a piece of the world, wide by high metres, this far away, fills the free picture
  const angle = (far, wide, high) => 2 * Math.atan(frame.canvas / 2 / (far * Math.min(frame.width / wide, frame.height / high))) * 180 / Math.PI;
  // a flight is kept as the way round the car and out from it, so that it may drive on meanwhile
  const round = { a: 0, r: 0 };
  function go(next, seconds, car) { if (name === next) return; if (name !== null && seconds > 0 && !calm()) { const x = camera.position.x - car.x, z = camera.position.z - car.z; round.a = Math.atan2(x, z); round.r = Math.hypot(x, z); from.at.copy(camera.position); from.aim.set(aim.x - car.x, aim.y, aim.z - car.z); from.fov = camera.fov; left = long = seconds; } else left = 0; name = next; yaw = null; }
  function put(dt, car) {
    left = Math.max(0, left - dt);
    if (left > 0) {
      const k = smooth(1 - left / long), on = 1 - 0.92 * Math.sin(Math.PI * k) /* half way round it looks at the car itself */, x = shot.at.x - car.x, z = shot.at.z - car.z, a = round.a + k * turn(Math.atan2(x, z) - round.a), r = lerp(round.r, Math.hypot(x, z), k);
      camera.position.set(car.x + Math.sin(a) * r, lerp(from.at.y, shot.at.y, k), car.z + Math.cos(a) * r); aim.set(car.x + on * lerp(from.aim.x, shot.aim.x - car.x, k), lerp(0.5, lerp(from.aim.y, shot.aim.y, k), on), car.z + on * lerp(from.aim.z, shot.aim.z - car.z, k)); camera.fov = lerp(from.fov, shot.fov, k);
    } else { camera.position.copy(shot.at); aim.copy(shot.aim); camera.fov = shot.fov; }
    camera.lookAt(aim); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  }
  return {
    get aim() { return aim; }, get name() { return name; }, cut() { left = 0; name = null; yaw = null; lens.reset(); }, get quick() { return name === 'chase' && left <= 0 ? shut.quick : 0; },
    // the free part of the picture and the whole canvas's height, in css pixels
    set frame(value) { frame = value; shape = value.width / Math.max(1, value.height); }, get shape() { return shape; },
    // car: { x, z, heading, speed, ay }. road(d): the middle of the road d metres further on, { x, z }, or null once the car has left it.
    // drop: metres it looks higher, so that the car stands lower in the picture
    chase(car, road, dt, { seconds = 1.5, drop = 0 } = {}) {
      go('chase', seconds, car); const p = smooth((1.35 - camera.aspect) / 0.8), v = car.speed || 0, near = road?.(8 + v * 0.35), far = road?.(clamp(12 + v * 1.0, 14, 58));
      let want = yaw ?? car.heading;
      if (road) { const a = clamp(turn(Math.atan2(near.x - car.x, near.z - car.z) - car.heading), -1.2, 1.2), b = clamp(turn(Math.atan2(far.x - car.x, far.z - car.z) - car.heading), -1.2, 1.2); want = car.heading + 0.25 * a + lerp(0.44, 0.52, p) * b; }
      if (yaw === null || dt <= 0) { if (yaw === null) { yaw = want; sway = 0; } } else { yaw += turn(want - yaw) * (1 - Math.exp(-dt * (road ? 4.2 : 1.4))); sway += ((calm() ? 0 : clamp((car.ay || 0) * -0.014, -0.2, 0.2)) - sway) * (1 - Math.exp(-dt * 3)); }
      const { back, up, reach, aim: high, fov, quick } = lens.step(car, dt, { tall: p, rough: car.rough }); shut.quick = quick; const aside = 0.42 * p /* the car a little to the left: the pedal stands on the right */, s = Math.sin(yaw), c = Math.cos(yaw);
      shot.at.set(car.x - s * back + c * (sway - aside), up, car.z - c * back - s * (sway - aside)); shot.aim.set(car.x + s * reach - c * aside, high + drop, car.z + c * reach + s * aside); shot.fov = fov; put(dt, car); if (left <= 0) lens.shake(camera, frame.canvas);
    },
    // low beside the car: round (radians from its nose, plus to its left), out and up in metres, along: what it looks at, metres before the car's
    // middle; wide and high: how many metres must fit into the free picture there
    near(car, { called = 'near', round = 0.72, out = 4.0, up = 0.55, on = 0.45, along = 0.1, wide = 3.1, high = 1.5, drift = 0, seconds = 1.2, time = 0 } = {}, dt = 0) {
      go(called, seconds, car); const a = car.heading + round + (calm() ? 0 : drift * Math.sin(time * 0.24)), o = out, s = Math.sin(car.heading), c = Math.cos(car.heading);
      shot.at.set(car.x + Math.sin(a) * o, up, car.z + Math.cos(a) * o); shot.aim.set(car.x + s * along, on, car.z + c * along); shot.fov = angle(Math.hypot(o, up - on), wide, high); put(dt, car);
    },
    // standing beside the road, turning with the car
    beside(spot, car, dt) { go('beside', 0, car); const d = Math.hypot(spot.x - car.x, spot.z - car.z); shot.at.set(spot.x, spot.y, spot.z); shot.aim.set(car.x, 0.5, car.z); shot.fov = clamp(angle(Math.max(3, d), 4.7, 2.5), 14, 62); put(dt, car); },
  };
}
