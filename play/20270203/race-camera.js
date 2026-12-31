// The race pair's cameras: one that follows the car and turns towards the coming corner, and low ones for the start and the finish.
// They only move the camera they are given. How to use it: tools/studio-play-20270119/race-look.md
import * as THREE from 'three';
import { clamp, lerp, smooth } from './race-geometry.js';

const angle = (d) => { while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };

export function createRaceCamera(camera, { calm = false } = {}) {
  const aim = new THREE.Vector3(), from = { at: new THREE.Vector3(), aim: new THREE.Vector3(), fov: 45 }, shot = { at: new THREE.Vector3(), aim: new THREE.Vector3(), fov: 45 }; let yaw = null, sway = 0, mixLeft = 0, mixLong = 1, last = null;
  camera.near = 0.08; camera.far = 1200;
  const put = (s) => { if (mixLeft > 0) { const k = smooth(1 - mixLeft / mixLong); camera.position.lerpVectors(from.at, s.at, k); aim.lerpVectors(from.aim, s.aim, k); camera.fov = lerp(from.fov, s.fov, k); } else { camera.position.copy(s.at); aim.copy(s.aim); camera.fov = s.fov; } camera.lookAt(aim); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); };
  // how tall the picture is: 0 for a wide screen, 1 for a phone held upright
  const tall = () => smooth((1.35 - camera.aspect) / 0.8);
  const change = (name) => { if (last !== null && last !== name && !calm) { from.at.copy(camera.position); from.aim.copy(aim); from.fov = camera.fov; mixLeft = mixLong; } last = name; };

  // car: { x, z, heading, speed, ay }; road(d): where the road is d metres further on, { x, z } (leave it out on open ground). lower: metres it looks further down, so that the car stands higher in the picture
  // see: a place { x, z } the player has to find: the camera goes round the car as far as it needs to have it within `within` of the picture's middle (1: at its side edge). hold: the same for the car itself, whatever the camera looks at.
  function chase(car, road = null, dt = 0, { close = 1, lower = 0, see = null, within = 1, hold = 0 } = {}) {
    change('chase'); if (mixLeft > 0) mixLeft = Math.max(0, mixLeft - dt); const p = tall(), far = clamp(7 + (car.speed || 0) * 0.85, 9, 26), c = road ? road(far) : null, bend = c ? clamp(angle(Math.atan2(c.x - car.x, c.z - car.z) - car.heading), -1.1, 1.1) : 0, back = lerp(4.7, 5.9, p) * close, half = Math.tan(lerp(43, 60, p) * Math.PI / 360) * camera.aspect; let want = car.heading + bend * lerp(0.42, 0.52, p);
    if (see) { const r = Math.hypot(see.x - car.x, see.z - car.z), way = Math.atan2(see.x - car.x, see.z - car.z), off = (turn) => { const d = angle(way - turn), deep = back + r * Math.cos(d); return deep > 0.5 ? r * Math.sin(d) / deep / half : 9 * Math.sign(d); }, first = off(want), side = Math.sign(first), least = clamp((r - 2.5) / 3); let more = 0; if (Math.abs(first) > within) while (more < 0.62 && off(want + side * more) * side > within) more += 0.02; want += side * more * least; }
    if (yaw === null || dt <= 0) { yaw = want; sway = 0; } else { const k = 1 - Math.exp(-dt * (calm ? 9 : 4.6)); yaw += angle(want - yaw) * k; sway += ((calm ? 0 : clamp((car.ay || 0) * -0.012, -0.16, 0.16)) - sway) * (1 - Math.exp(-dt * 3.2)); }
    const up = lerp(2.20, 3.05, p) * lerp(1, close, 0.6), quick = calm ? 0 : clamp((car.speed || 0) / 30), sin = Math.sin(yaw), cos = Math.cos(yaw);
    shot.at.set(car.x - sin * (back + 0.5 * quick) + cos * sway, (car.height || 0) + up, car.z - cos * (back + 0.5 * quick) - sin * sway); const reach = lerp(4.2, 5.0, p); shot.aim.set(car.x + sin * reach, (car.height || 0) + lerp(0.40, 0.05, p) - lower, car.z + cos * reach); if (c) { shot.aim.x = lerp(shot.aim.x, c.x, 0.22); shot.aim.z = lerp(shot.aim.z, c.z, 0.22); } shot.fov = lerp(43, 60, p) + quick * 4;
    if (hold) { const ax = shot.aim.x - shot.at.x, az = shot.aim.z - shot.at.z, look = Math.atan2(ax, az), off = angle(Math.atan2(car.x - shot.at.x, car.z - shot.at.z) - look), most = Math.atan(half * hold), turn = off - clamp(off, -most, most); if (turn) { const r = Math.hypot(ax, az); shot.aim.x = shot.at.x + Math.sin(look + turn) * r; shot.aim.z = shot.at.z + Math.cos(look + turn) * r; } }
    put(shot);
  }
  // A low camera near the car: round (radians from its nose, positive to its left), out (metres), up, on (height it looks at), fov.
  function near(car, { round = 0.62, out = 3.5, up = 0.42, on = 0.42, along = 0, fov = 34, name = 'near', tallOut = 1.62, tallFov = 1.12, tallOn = 0 } = {}, dt = 0) {
    change(name); if (mixLeft > 0) mixLeft = Math.max(0, mixLeft - dt); const a = car.heading + round, p = tall(), o = out * lerp(1, tallOut, p), s = Math.sin(car.heading), c = Math.cos(car.heading); shot.at.set(car.x + Math.sin(a) * o, (car.height || 0) + up * lerp(1, 1.5, p), car.z + Math.cos(a) * o); shot.aim.set(car.x + s * along, (car.height || 0) + on + tallOn * p, car.z + c * along); shot.fov = lerp(fov, fov * tallFov, p); yaw = null; put(shot);
  }
  // The start: low in front, drifting a little to the side while it waits. t: seconds since it began (still when calm).
  const start = (car, t = 0, dt = 0) => near(car, { round: 0.72 + (calm ? 0 : 0.10 * Math.sin(t * 0.22)), out: 3.7, up: 0.40, on: 0.40, along: 0.12, fov: 36, name: 'start', tallOut: 2.0, tallFov: 1.36, tallOn: 0.35 }, dt);
  // The finish: it stands low outside a gate { x, z, heading, width }, a little before it so that no gate cone hides the car, and turns with the car as it goes through.
  function finish(car, gate, dt = 0, { side = 1 } = {}) { change('finish'); if (mixLeft > 0) mixLeft = Math.max(0, mixLeft - dt); const s = Math.sin(gate.heading), c = Math.cos(gate.heading), w = gate.width / 2 + 0.95, p = tall(); shot.at.set(gate.x + c * w * side - s * 1.3, 0.42, gate.z - s * w * side - c * 1.3); const d = Math.hypot(car.x - shot.at.x, car.z - shot.at.z); shot.aim.set(car.x, 0.45, car.z); shot.fov = clamp(2 * Math.atan(lerp(1.35, 3.0, p) / Math.max(2.5, d)) * 180 / Math.PI, 9, lerp(48, 70, p)); yaw = null; put(shot); }
  return { chase, near, start, finish, cut() { mixLeft = 0; yaw = null; last = null; }, set flight(seconds) { mixLong = Math.max(0.01, seconds); }, set calm(v) { calm = !!v; }, get aim() { return aim; } };
}
