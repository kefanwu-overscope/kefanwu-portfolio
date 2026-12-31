// HEAVY DUTY (aura): the camera. In the run it drives behind the robot, a little over it, and swings round softly when the robot turns on the spot; it comes nearer when a wall would stand in its way. Before and after, it goes round slowly.
import { viewAt, wallAt } from './aura-course.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), soft = (dt, t) => 1 - Math.exp(-dt / t);
export function createEye(camera, { calm = false } = {}) {
  const s = { yaw: 0, out: 3.6, x: 0, y: 0, z: 0, tx: 0, ty: 0, tz: 0, fov: 56, fresh: true, shake: 0, seed: 0, near: 1, quick: 0 };
  // how far back the way is free of what is higher than the camera, m
  const free = (x, z, dx, dz, out) => { let d = 0.6; while (d < out) { const v = Math.min(viewAt(x + dx * d, z + dz * d) - 0.22, wallAt(x + dx * d, z + dz * d) - 0.55); if (v < 0) return Math.max(0.9, d - 0.15); d += Math.max(0.12, v); } return out; };
  return { state: s, cut() { s.fresh = true; }, kick(much) { if (!calm) s.shake = Math.max(s.shake, much); },
    // at: { x, y, z, h, vx, vz, back }; long: how far the load reaches out; tall: how high it is; upright: a phone held upright; low: a low wide window
    chase(at, dt, { long = 0, tall = 0, upright = false, low = false, look = null } = {}) {
      const pace = Math.hypot(at.vx, at.vz), ahead = at.vx * Math.sin(at.h) + at.vz * Math.cos(at.h), way = pace > 1.2 && ahead > 0 ? wrap(at.h + 0.45 * wrap(Math.atan2(at.vx, at.vz) - at.h)) : at.h, k = s.fresh ? 1 : soft(dt, 0.26 + 0.12 * clamp(1 - pace / 3)); s.yaw = wrap(s.yaw + wrap(way - s.yaw) * k);
      const want = (upright ? 4.3 : 3.7) + 0.42 * long + 0.35 * tall + 0.10 * Math.min(5, pace), high = (upright ? 2.7 : 1.95) + 0.34 * tall, dx = -Math.sin(s.yaw), dz = -Math.cos(s.yaw), room = free(at.x, at.z, dx, dz, want), out = Math.min(want, room); s.out += (out - s.out) * (s.fresh ? 1 : soft(dt, out < s.out ? 0.10 : 0.45)); const tight = clamp((want - s.out) / want);
      const lead = (upright ? 1.7 : 2.3) + 0.14 * Math.min(5, pace), x = at.x + dx * s.out, z = at.z + dz * s.out, y = at.y + high + 1.25 * tight, tx = at.x - dx * lead * (1 - 0.8 * tight), tz = at.z - dz * lead * (1 - 0.8 * tight), ty = at.y + 0.62 + 0.12 * tall; const j = s.fresh ? 1 : soft(dt, 0.07), jy = s.fresh ? 1 : soft(dt, 0.16);
      s.x += (x - s.x) * j; s.z += (z - s.z) * j; s.y += (y - s.y) * jy; s.tx += (tx - s.tx) * j; s.tz += (tz - s.tz) * j; s.ty += (ty - s.ty) * jy; s.fresh = false; s.shake = Math.max(0, s.shake - 3.2 * dt); s.seed += dt * 34; const w = 0.06 * s.shake * s.shake; s.quick = pace;
      camera.position.set(s.x + w * Math.sin(s.seed * 1.3), s.y + w * Math.sin(s.seed * 1.9 + 1), s.z + w * Math.cos(s.seed * 1.6)); camera.up.set(0, 1, 0); camera.lookAt(s.tx, s.ty, s.tz); const fov = (upright ? 70 : low ? 52 : 57) + (calm ? 0 : 5 * clamp((pace - 2.5) / 4)); s.fov += (fov - s.fov) * soft(dt || 1, 0.4); camera.fov = s.fov; camera.updateProjectionMatrix(); },
    // how far out the camera may stand there and a little to both sides, m: while it goes round, it draws in before a wall and out again behind it, without a jump
    room(at, round, out) { let m = out; for (let k = -6; k <= 6; k++) { const a = at.h + round + 0.13 * k; m = Math.min(m, free(at.x, at.z, Math.sin(a), Math.cos(a), out) + 0.28 * Math.abs(k)); } return m; },
    // a picture from a place beside it: round (rad from its nose), out, up (m), on: the height it looks at, shift: how far to the right of the middle it stands (share of the width)
    near(at, { round, out, up, on = 0.6, fov = 34 }) { const a = at.h + round, x = at.x + Math.sin(a) * out, z = at.z + Math.cos(a) * out; camera.position.set(x, at.y + up, z); camera.up.set(0, 1, 0); camera.lookAt(at.x, at.y + on, at.z); camera.fov = s.fov = fov; camera.updateProjectionMatrix(); Object.assign(s, { x, y: at.y + up, z, tx: at.x, ty: at.y + on, tz: at.z }); } };
}
