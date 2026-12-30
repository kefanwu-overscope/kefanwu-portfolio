// KEEP YOUR COOL (jacket): the cameras. Behind the rider while one rides, always with the rider in the middle; round the rider while the game waits, and from the roadside
// when it shows itself. me: { x, y, z, heading, road, lean, speed, s } in three.js axes (road: where the road points, not the front wheel).
import * as THREE from 'three';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, u) => a + (b - a) * u, soft = (u) => u * u * (3 - 2 * u);
// behind: m behind and over the road, what it looks at (m ahead, m high), field of view at rest and in the rush
export const CHASE = Object.freeze({ wide: { behind: 5.0, high: 2.05, ahead: 7, aim: 0.98, fov: [46, 56] }, tall: { behind: 6.7, high: 2.75, ahead: 9, aim: 0.95, fov: [60, 70] }, low: { behind: 4.9, high: 1.95, ahead: 7, aim: 0.95, fov: [44, 53] } });

export function createEyes(camera, { ground = () => -99, calm = () => false } = {}) {
  const at = new THREE.Vector3(), to = new THREE.Vector3(), was = new THREE.Vector3(), eye = new THREE.Vector3(), aim = new THREE.Vector3(); let name = '', fresh = true, fov = 50, roll = 0, side = 0, rush = 0, shake = 0, clock = 0, flight = 0, long = 0, from = null, pull = 0;
  const place = (dt, turn = 0) => { if (from && flight < long) { flight += dt; const u = soft(clamp(flight / long)); if (from.round) at.copy(eye); else at.lerpVectors(from.at, eye, u); to.lerpVectors(from.to, aim, from.round ? soft(clamp(flight / long * 2.4)) : u); camera.fov = mix(from.fov, fov, u); } else { from = null; at.copy(eye); to.copy(aim); camera.fov = fov; } camera.position.copy(at); camera.up.set(0, 1, 0); camera.lookAt(to); if (turn) camera.rotateZ(turn); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); fresh = false; };
  const go = (next, seconds) => { if (name === next) return; if (!fresh && seconds && !calm()) { from = { at: at.clone(), to: to.clone(), fov: camera.fov }; flight = 0; long = seconds; } else from = null; name = next; };
  return { get name() { return name; }, get rush() { return rush; },
    cut() { fresh = true; name = ''; from = null; side = NaN; }, hit(hard) { shake = Math.max(shake, Math.min(1, hard)); },
    // layout: wide, tall, low. banks: [right, left] here at the camera; push: m/s2 along; boost: 0..1
    chase(me, dt, { layout = 'wide', banks = [-7, 7], push = 0, boost = 0, rough = 0, across = 0, spread = 0, far = 1, flight: seconds = 0.8 } = {}) {
      go('chase', seconds); const c = CHASE[layout] || CHASE.wide; clock += dt; if (!Number.isFinite(side)) { side = across; rush = clamp((me.speed - 14) / 32); roll = 0; pull = 0; }
      side += (across - side) * (1 - Math.exp(-dt * 11)); rush += (clamp((me.speed - 14) / 32) + 0.45 * boost - rush) * (1 - Math.exp(-dt * 3)); pull += (clamp(push / 9, -1, 1) * 0.28 - pull) * (1 - Math.exp(-dt * 4)); roll += ((calm() ? 0 : -0.10 * me.lean) - roll) * (1 - Math.exp(-dt * 6)); shake *= Math.exp(-dt * 6);
      const F = [Math.sin(me.road), Math.cos(me.road)], back = c.behind * far + pull, d = clamp(side, banks[0] + 0.6, banks[1] - 0.6) - across, lift = 0.5 * me.over, jolt = calm() ? 0 : 0.004 * rush * rush + 0.012 * rough + 0.10 * shake;
      eye.set(me.x - F[0] * back + F[1] * d, me.y - me.over + lift + c.high * (0.5 + 0.5 * far) - me.rise * back * 0.55, me.z - F[1] * back - F[0] * d); aim.set(me.x + F[0] * c.ahead + F[1] * d * 0.4, me.y - me.over + lift * 1.3 + c.aim + me.rise * c.ahead * 0.8, me.z + F[1] * c.ahead - F[0] * d * 0.4);
      if (jolt) { eye.x += jolt * Math.sin(clock * 47); eye.y += jolt * Math.sin(clock * 61 + 1); aim.y += jolt * 2 * Math.sin(clock * 53 + 2); }
      fov = mix(c.fov[0], c.fov[1], clamp(rush, 0, 1.3)) + spread; place(dt, roll);
    },
    // round the rider: angle in degrees from straight ahead of the bike (90: the rider's right), out m, high m, on: what height it looks at, along: m further on
    round(me, angle, { out = 4, high = 1, on = 0.8, fov: f = 40, along = 0, across = 0, name: n = 'round', flight: seconds = 0.9, room = 99 } = {}, dt) {
      go(n, seconds); let a = me.heading - angle * Math.PI / 180; const F = [Math.sin(me.heading), Math.cos(me.heading)]; if (from && flight < long) { // on its way there it goes round him too, so that he is never out of the picture; room: m to the rock on that side
        const x = from.at.x - me.x, z = from.at.z - me.z; from.round ||= { a: Math.atan2(x, z), out: Math.hypot(x, z), high: from.at.y - me.y }; const u = soft(clamp((flight + dt) / long)), r = from.round, turn = Math.atan2(Math.sin(a - r.a), Math.cos(a - r.a)); a = r.a + turn * u; out = mix(r.out, out, u); high = mix(r.high, high, u);
      }
      const beside = Math.abs(Math.sin(me.heading - a)), near = beside > 0.05 ? Math.min(out, room / beside) : out; if (near < out) { f = 2 * Math.atan(Math.tan(f * Math.PI / 360) * out / near) * 180 / Math.PI; out = near; } // (closer, but as large as before)
      eye.set(me.x + Math.sin(a) * out, me.y + high, me.z + Math.cos(a) * out); aim.set(me.x + F[0] * along + F[1] * across, me.y + on, me.z + F[1] * along - F[0] * across); eye.y = Math.max(eye.y, ground(eye.x, eye.z) + 0.35); fov = f; side = NaN; place(dt);
    },
    // from a place beside the road, following with the lens so that the rider fills `size` m
    beside(me, post, dt, { size = 3.2, fov: [least, most] = [9, 52], on = 0.95, name: n = 'post' } = {}) { go(n, 0); eye.set(post.x, post.y, post.z); aim.set(me.x, me.y + on, me.z); const far = eye.distanceTo(aim); fov = clamp(2 * Math.atan(size / 2 / Math.max(0.5, far)) * 180 / Math.PI, least, most); side = NaN; place(dt); },
    speed(dt, out) { if (dt > 0) out.copy(camera.position).sub(was).divideScalar(dt); was.copy(camera.position); return out; } };
}
