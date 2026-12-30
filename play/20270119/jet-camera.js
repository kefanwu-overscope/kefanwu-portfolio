// The camera of STRAIGHT UP, as numbers: where it stands, where it looks, how wide. No THREE, so that a test can prove what matters: the horizon never tilts, the
// camera never looks more than 40 degrees down or 25 up, and the next gate is in the picture. The scene copies the numbers into its camera (jet.md, "Cameras").
// It hangs behind the aircraft and turns towards the way ahead: a point some metres on, on a line drawn through the middles of the gates. Laid over it is close
// behind and a little above; upright it steps back and down and looks up, so that a climb is seen from outside, from behind, and level.
// It does not carry the aircraft nailed to the middle of the picture: what the hand asks for is seen first as the aircraft moving in the picture, a moment later the camera comes after (SLACK); and what
// the button does is felt as distance: tipping over it runs away from the camera, standing up it comes back at it (SURGE).
import { clamp, mix, smooth } from './race-core.js';
import { bendsAt, gateAt, placeAt, road } from './jet-course.js';

const DEG = Math.PI / 180, turn = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
export const LIMITS = Object.freeze({ down: -40 * DEG, up: 25 * DEG, yaw: 115 * DEG, pitch: 60 * DEG }); // rad, and rad/s
// `wide` for a picture wider than high, `tall` for an upright phone. back: m behind; high: m above (below, upright); ahead: m on that it looks at; fov: degrees from top to bottom.
export const VIEWS = Object.freeze({
  wide: Object.freeze({ over: { back: 5.1, high: 1.4, ahead: 26, fov: 58 }, up: { back: 7.8, high: -1.9, ahead: 10, fov: 64 } }),
  tall: Object.freeze({ over: { back: 5.8, high: 1.8, ahead: 28, fov: 70 }, up: { back: 7.6, high: -1.7, ahead: 10, fov: 72 } }),
});
export const LOW = 0.6; // m over the ground or the roof, at the least
export const SLACK = Object.freeze({ time: 0.17, side: 1.15, high: 0.7 });     // s the camera is behind to the side and up; m at the most
export const SURGE = Object.freeze({ time: 0.38, back: 0.23, fov: 0.9, most: 8 }); // s; m and degrees for every m/s that it is faster than it was; m/s
export const WAITS = 0.05; // rad under the middle of the aircraft that it looks after a mishap
// The line through the middles of the gates at s: { u, w }.
export function lineAt(way, s, time) {
  let k = way.gates.findIndex((gate) => gate.s > s); if (k < 0) k = way.gates.length - 1; const b = way.gates[k], a = way.gates[k - 1], B = b.kind === 'line' ? { u: 0, w: 0 } : gateAt(b, time); if (!a) return B; const A = gateAt(a, time), e = smooth((s - a.s) / (b.s - a.s)); return { u: mix(A.u, B.u, e), w: mix(A.w, B.w, e) };
}

export function createCamera({ calm = false } = {}) {
  let yaw = 0, pitch = 0, lift = 0, waits = 0, fast = 0, u = 0, w = 0, v = 0, fresh = true; const shot = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, fov: 50 };
  // state: the race; k: whom it follows; aspect: width over height; dt: s since the last picture (0: be there at once)
  function update(state, dt, aspect = 1.6, k = 0) {
    const way = road(), one = state.flyers[k], cut_ = fresh || dt <= 0, after = (time) => (cut_ ? 1 : 1 - Math.exp(-dt / time)), hang = (d, most) => most * Math.tanh(d / most); u += (one.u - u) * after(SLACK.time); w += (one.w - w) * after(SLACK.time); v += (one.v - v) * after(SURGE.time);
    const surge = calm ? 0 : clamp(one.v - v, -SURGE.most, SURGE.most), at = placeAt(way, one.s, one.u - hang(one.u - u, SLACK.side), one.w - hang(one.w - w, SLACK.high)), here = Math.sin(at.pitch), tall = smooth((1.2 - aspect) / 0.6), cut = cut_, soon = (time) => (cut ? 1 : 1 - Math.exp(-dt / time));
    lift += (Math.max(smooth((here - 0.25) / 0.5), 0.75 * (1 - one.tilt)) - lift) * soon(0.28); fast += (clamp((one.v - 18) / 14, 0, 1) - fast) * soon(0.35);
    const kind = (name) => mix(mix(VIEWS.wide.over[name], VIEWS.tall.over[name], tall), mix(VIEWS.wide.up[name], VIEWS.tall.up[name], tall), lift), back = kind('back') + (calm ? 0 : 0.7 * fast) + SURGE.back * surge, high = kind('high');
    const s = Math.min(way.length - 1, one.s + kind('ahead')), line = lineAt(way, s, state.time), aim = placeAt(way, s, line.u, line.w), dx = aim.x - at.x, dy = aim.y - at.y, flat = Math.hypot(dx, dy);
    const steep = smooth((Math.abs(here) - 0.8) / 0.15), wantYaw = at.heading + clamp(turn(Math.atan2(dy, dx) - at.heading), -1.1, 1.1) * smooth((flat - 2) / 5) * (1 - steep);
    waits += ((one.out ? 1 : 0) - waits) * soon(0.22); // (while it is brought back after a mishap it stands in the middle of the picture, whole, wherever the way goes on)
    const climb = Math.atan2(aim.z - at.z, Math.max(3, flat)), level = Math.atan2(high, back), wantPitch = clamp(mix(mix(-level * 0.75 + climb * 0.62, clamp(climb, -0.6, 0.36), lift), -level - WAITS, waits), LIMITS.down, LIMITS.up);
    if (cut) { yaw = wantYaw; pitch = wantPitch; } else { yaw += clamp(turn(wantYaw - yaw) * soon(0.16), -LIMITS.yaw * dt, LIMITS.yaw * dt); pitch += clamp((wantPitch - pitch) * soon(0.2), -LIMITS.pitch * dt, LIMITS.pitch * dt); } fresh = false;
    // behind along the line of sight, but never more than so far over or under the aircraft
    const down = clamp(-pitch, 0, 0.75) * (1 - lift), flatBack = back * Math.cos(down); shot.x = at.x - Math.cos(yaw) * flatBack; shot.y = at.y - Math.sin(yaw) * flatBack; shot.z = Math.max(bendsAt(way, one.s - back).floor + LOW, at.z + high + back * Math.sin(down) * 0.9); shot.yaw = yaw; shot.pitch = pitch; shot.fov = kind('fov') + (calm ? 0 : 5 * fast * (1 - tall)) + SURGE.fov * surge * (1 - 0.5 * tall); return shot;
  }
  return { update, cut() { fresh = true; }, get shot() { return shot; } };
}
// Where a place lands in the picture: x and y from -1 to 1 (plus is right, plus is up), and how far before the camera it is, m (below 0: behind it).
export function project(shot, aspect, { x, y, z }) {
  const dx = x - shot.x, dy = y - shot.y, dz = z - shot.z, cy = Math.cos(shot.yaw), sy = Math.sin(shot.yaw), cp = Math.cos(shot.pitch), sp = Math.sin(shot.pitch), flat = dx * cy + dy * sy, right = dx * sy - dy * cy, far = flat * cp + dz * sp, up = dz * cp - flat * sp, half = Math.tan((shot.fov * DEG) / 2);
  return { x: right / (Math.max(0.01, far) * half * aspect), y: up / (Math.max(0.01, far) * half), far };
}
// The frame's camera covers the whole window, the numbers here are for the part of it that nothing covers (ctx.hud.free()): the fov for the whole, in degrees.
export const wholeFov = (fov, freeHeight, windowHeight) => 2 / DEG * Math.atan(Math.tan(fov * DEG / 2) * windowHeight / Math.max(1, freeHeight));
