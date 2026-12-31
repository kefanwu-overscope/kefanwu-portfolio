// The cameras of FULL THROTTLE (drive): behind the car, in its seat, round it on the start screen, over the grid, beside the road, and round it again at the end.
// They only move the camera they are given; everything they need comes in as numbers. tools/studio-play-20270119/drive.md, "Cameras"
//
// at: { x, y, z (three.js axes), heading, pitch, roll } of the visitor's car as it is drawn. car: its state in the rules (speed, ax, ay, slide, shake ...).
import * as THREE from 'three';
import { TOP } from './drive-car.js';
import { RUSH, createLens } from './race-rush.js';

const DEG = Math.PI / 180, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, u) => a + (b - a) * u, soft = (u) => { u = clamp(u); return u * u * (3 - 2 * u); };
const turn = (d) => { d %= 2 * Math.PI; return d > Math.PI ? d - 2 * Math.PI : d < -Math.PI ? d + 2 * Math.PI : d; };

// Where somebody stands with a camera when nobody plays: metres along the lap, side (1 left, -1 right), height. Looked for by trying places on both sides every 8 m: from each one sees the car over or past every barrier
// from the moment it is that camera's turn until the car is LEAVES metres past it (drive-scene.test.mjs tries it again; for another circuit look for others).
export const LEAVES = 26, WATCH = Object.freeze([[72, -1, 1.2], [184, 1, 2.1], [280, -1, 1.2], [384, 1, 2.1], [488, -1, 1.2], [592, 1, 2.1], [680, -1, 1.2], [768, 1, 2.1], [864, -1, 1.2], [944, 1, 2.1], [1040, -1, 1.2], [1136, 1, 3.2], [1240, 1, 2.1], [1344, -1, 1.2], [1448, 1, 2.1]]);
// Behind the car: how far, how high, how wide stands in race-rush.js (RUSH.drive), measured there against the other races. Here is what this race adds, since its car can slide and its road climbs:
// hold: how far the tail comes round (rad) before the eye stops following the body; keep: the share of half the picture's width within which the road ahead stays; mine: the same for one's own car, slow and fast: slow, it comes before the road (standing across the road it lay under the dial, on a phone half outside; upright, where a car across fills the width, half of it); ahead: how far on the road is looked for (s); early: how much of the bend to come it turns in beforehand;
// follow: how fast it turns after the body (1/s: fast enough that no lag of the eye can be taken for the car's; and nothing here sways or leans in a corner that one could notice); floor: how fast it takes up the height of the road under it (1/s: 0.12 s); near: never closer than this (m).
export const CHASE = Object.freeze({ hold: 0.42, keep: 0.60, mine: [0.32, 0.56], ahead: 0.75, early: 0.20, follow: 15, floor: 8.3, near: 2.0 });
const SEAT = { eye: [0, 0.735, 0.02], fov: [66, 76] };

// ground(x, z): the height of the land. road(s, across): { x, y, z, heading } in three.js axes, s metres along the course. within(place, s): moves a place near s
// to this side of the barrier (an eye behind it would have the barrier between itself and the car) and says how high the road lies there.
export function createEyes(camera, { ground, road, within = () => {}, calm = false }) {
  const glass = createLens(RUSH.drive, { calm: () => calm }), eye = new THREE.Vector3(), aim = new THREE.Vector3(), up = new THREE.Vector3(), from = { eye: new THREE.Vector3(), aim: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0), fov: 50 }, arch = new THREE.Vector3(), to = { eye: new THREE.Vector3(), aim: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0), fov: 50 }, V = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ');
  let yaw = null, floor = null, quick = 0, lean = 0, jolt = 0, clock = 0, last = null, blend = 0, blendLong = 1, look = 0, side = 0, dip = 0;
  camera.near = 0.12; camera.far = 9000;
  // Every camera writes `to`; this carries it to the real one, softly after a change of camera (flight: seconds; 0 is a cut).
  function put(name, dt, flight = 0, arc = null) {
    if (last !== name) { if (last !== null && flight > 0 && !calm) { from.eye.copy(eye); from.aim.copy(aim); from.up.copy(up); from.fov = camera.fov; blend = blendLong = flight; if (arc) arch.copy(arc); else arch.set(0, 0, 0); } else blend = 0; last = name; }
    if (blend > 0) { blend = Math.max(0, blend - dt); const u = soft(1 - blend / blendLong); eye.lerpVectors(from.eye, to.eye, u).addScaledVector(arch, 4 * u * (1 - u)); aim.lerpVectors(from.aim, to.aim, u); up.lerpVectors(from.up, to.up, u).normalize(); camera.fov = mix(from.fov, to.fov, u); } else { eye.copy(to.eye); aim.copy(to.aim); up.copy(to.up); camera.fov = to.fov; }
    camera.position.copy(eye); camera.up.copy(up); camera.lookAt(aim); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  }
  const forget = () => { yaw = floor = null; glass.reset(); quick = lean = jolt = look = side = dip = 0; };

  // Behind the car. It follows the body: one feels the tail come round. When it comes round far, the eye stays behind the way the car goes, and whatever the car does the road ahead is held in the picture.
  function chase(at, car, dt, { layout = 'wide', height = 0, flight = 0.7, back = 1, arc = 0 } = {}) {
    const C = CHASE, v = Math.max(0, car.speed), k = (rate) => (yaw === null || dt <= 0 ? 1 : 1 - Math.exp(-rate * dt)); clock += dt; if (last !== 'chase') forget();
    const L = glass.step({ speed: v, ax: car.ax }, dt, { tall: layout === 'tall' ? 1 : 0, rough: 0.7 * clamp(car.shake) }); quick = L.quick; const loose = clamp(car.slide, -1.5, 1.5) * clamp((v - 3) / 6), s = car.s + Math.max(L.reach, v * C.ahead), p = road(s, car.across * 0.35), bend = clamp(turn(Math.atan2(p.x - at.x, p.z - at.z) - at.heading), -1, 1);
    const want = at.heading + Math.sign(loose) * Math.max(0, Math.abs(loose) - C.hold) + bend * C.early; yaw = yaw === null ? want : yaw + turn(want - yaw) * k(C.follow);
    side += ((calm ? 0 : clamp(-car.ay * 0.003, -0.06, 0.06)) - side) * k(8); const sin = Math.sin(yaw), cos = Math.cos(yaw), d = Math.max(C.near, L.back * back - (calm ? 0 : 0.16 * clamp(car.tow)));
    to.eye.set(at.x - sin * d + cos * side, 0, at.z - cos * d - sin * side); const under = (within(to.eye, car.s - d) ?? ground(to.eye.x, to.eye.z)) - at.y; floor = floor === null ? under : floor + (under - floor) * k(C.floor); /* (against the car's own height: on a steady climb it does not lag) */ to.eye.y = Math.max(at.y + floor + L.up, ground(to.eye.x, to.eye.z) + 0.6);
    to.aim.set(at.x + sin * L.reach, at.y + L.aim, at.z + cos * L.reach); V.set(p.x, p.y + L.aim, p.z); to.aim.lerp(V, 0.34);
    // the road ahead, and after it the car, stay within the middle of the picture
    const wide = Math.atan(Math.tan(L.fov * DEG / 2) * (camera.aspect || 1.6)), there = (q) => turn(Math.atan2(q.x - to.eye.x, q.z - to.eye.z) - Math.atan2(to.aim.x - to.eye.x, to.aim.z - to.eye.z)), past = (a, share) => Math.sign(a) * Math.max(0, Math.abs(a) - wide * share), swing = (a) => { if (!a) return; const x = to.aim.x - to.eye.x, z = to.aim.z - to.eye.z, c = Math.cos(a), n = Math.sin(a); to.aim.x = to.eye.x + x * c + z * n; to.aim.z = to.eye.z + z * c - x * n; }; swing(past(there(V), C.keep)); swing(past(there(at), C.mine[0] * (layout === 'tall' ? 0.5 : 1) + (C.mine[1] - C.mine[0] * (layout === 'tall' ? 0.5 : 1)) * Math.min(1, Math.max(0, (Math.abs(car.speed) - 4) / 9))));
    // the kerb and the grass shake it, a hit throws it; the fine shake of speed is the lens's own
    jolt *= Math.exp(-5.5 * dt); if (!calm) { const a = clock * 61, b = clock * 47.3, w = 0.010 * clamp(car.shake) * clamp(v / 14) + 0.05 * jolt; to.eye.y += w * (Math.sin(a) + 0.6 * Math.sin(b * 1.7)); to.eye.x += cos * w * 0.8 * Math.sin(b); to.eye.z -= sin * w * 0.8 * Math.sin(b); to.aim.y += w * 0.7 * Math.sin(a * 0.83 + 1); }
    lean += ((calm ? 0 : -0.2 * at.roll) - lean) * k(8); to.up.set(Math.cos(yaw) * Math.sin(-lean), Math.cos(lean), -Math.sin(yaw) * Math.sin(-lean)); to.fov = L.fov; put('chase', dt, flight, arc ? V.set(Math.cos(at.heading) * arc, 0, -Math.sin(at.heading) * arc) : null); if (blend <= 0) glass.shake(camera, height); // (arc: metres it swings out to the left on its way, round the car and not over it)
  }

  // In the seat: the eye where the visor is, the hand wheel straight in front of it. root: the car as it stands on the road.
  function seat(at, car, dt, { root, flight = 0, layout = 'wide' } = {}) {
    clock += dt; quick = clamp(Math.max(0, car.speed) / TOP); const v = Math.max(0, car.speed), k = (rate) => (dt <= 0 ? 1 : 1 - Math.exp(-rate * dt)), p = road(car.s + Math.max(7, v * 0.7), car.across * 0.4), most = layout === 'tall' ? 0.13 : 0.27, bend = clamp(0.55 * turn(Math.atan2(p.x - at.x, p.z - at.z) - at.heading), -most, most); if (last !== 'seat') { look = bend; side = dip = 0; jolt = 0; }
    look += (bend - look) * k(5); side += ((calm ? 0 : clamp(-car.ay * 0.0011, -0.03, 0.03)) - side) * k(6); dip += ((calm ? 0 : clamp(-car.ax * 0.0014, -0.02, 0.03)) - dip) * k(6); jolt *= Math.exp(-6 * dt);
    const w = calm ? 0 : 0.0007 * quick * quick + 0.0045 * clamp(car.shake) * clamp(v / 14) + 0.02 * jolt, tall = layout === 'tall'; V.set(SEAT.eye[0] + side, SEAT.eye[1] + (tall ? 0.035 : 0) + w * Math.sin(clock * 67) + w * 0.6 * Math.sin(clock * 91), SEAT.eye[2] + dip - (tall ? 0.10 : 0)); to.eye.copy(root.localToWorld(V));
    E.set(-at.pitch, at.heading + look, -at.roll * 0.8, 'YXZ'); Q.setFromEuler(E); to.aim.set(0, tall ? -0.30 : -0.155, 1).applyQuaternion(Q).multiplyScalar(12).add(to.eye); to.up.set(0, 1, 0).applyQuaternion(Q); to.fov = mix(SEAT.fov[0], SEAT.fov[1], calm ? 0.3 : quick) * (tall ? 1.16 : layout === 'low' ? 0.86 : 1); put('seat', dt, flight);
  }

  // Round the car. a: degrees from its nose, plus to its left; out, high, on: metres; fov. The start screen and the result walk with it.
  function round(at, a, { out = 4, high = 0.7, on = 0.42, fov = 34, name = 'round', flight = 0, along = 0 } = {}, dt = 0) {
    const h = at.heading + a * DEG, x = at.x + Math.sin(h) * out, z = at.z + Math.cos(h) * out; to.eye.set(x, Math.max(at.y + high, ground(x, z) + 0.24), z); to.aim.set(at.x + Math.sin(at.heading) * along, at.y + on, at.z + Math.cos(at.heading) * along); to.up.set(0, 1, 0); to.fov = fov; put(name, dt, flight);
  }
  // Along the grid while the lamps count: from the first car, low beside the row, back to one's own. u: 0 to 1; near its end the chase camera takes over.
  function grid(at, u, first, dt, layout = 'wide', side = 1) {
    if (layout === 'tall') { const e = soft(u), h = at.heading, f = Math.sin(h), g = Math.cos(h), d = mix(11.5, 7.3, e), w = side * mix(2.4, 5.2, e); to.eye.set(at.x + f * d + g * w, 0, at.z + g * d - f * w); to.eye.y = ground(to.eye.x, to.eye.z) + mix(0.5, 1.2, e); to.aim.set(at.x + f * 0.05 * e, at.y + 0.5, at.z + g * 0.05 * e); to.up.set(0, 1, 0); to.fov = 46; put('grid', dt, 0); return; } // (the whole car, small enough to stand under the figure that counts)
    const e = soft(u), h = at.heading, f = Math.sin(h), g = Math.cos(h), long = (first.x - at.x) * f + (first.z - at.z) * g, d = mix(long + 4.6, 3.9, e), w = side * mix(5.4, 3.5, e); to.eye.set(at.x + f * d + g * w, 0, at.z + g * d - f * w); to.eye.y = ground(to.eye.x, to.eye.z) + mix(0.55, 0.95, e);
    const on = d - mix(5.6, 5.5, e); to.aim.set(at.x + f * on, 0, at.z + g * on); to.aim.y = ground(to.aim.x, to.aim.z) + mix(0.55, 0.45, e); to.up.set(0, 1, 0); to.fov = 40; put('grid', dt, 0);
  }
  // Standing beside the road, turning with the car: the finish, and the race one watches when nobody plays. post: { x, y, z }.
  const was = new THREE.Vector3(), V2 = new THREE.Vector3(), E3 = new THREE.Vector3();
  function beside(at, post, dt, { fov = [9, 46], size = 3.4, name = 'beside', lag = 9 } = {}) {
    if (last !== name) { aim.set(at.x, at.y + 0.5, at.z); to.aim.copy(aim); was.copy(aim); } to.eye.set(post.x, post.y, post.z); const k = dt > 0 && last === name ? 1 - Math.exp(-lag * dt) : 1; V.set(at.x, at.y + 0.5, at.z); E3.copy(V); if (dt > 0) V.addScaledVector(V2.copy(V).sub(was), 0.85 / (dt * lag)); was.copy(E3); to.aim.lerp(V, k); /* (the eye goes with a car that keeps its speed, and lags when it changes) */ const d = to.eye.distanceTo(to.aim), want = clamp(2 * Math.atan(size / Math.max(2, d)) / DEG, fov[0], fov[1]); to.fov = last === name && dt > 0 ? mix(camera.fov, want, 1 - Math.exp(-5 * dt)) : want; to.up.set(0, 1, 0); put(name, dt, 0);
  }
  return { chase, seat, round, grid, beside, cut() { last = null; blend = 0; forget(); }, hit(hard) { jolt = Math.min(1.6, jolt + hard); }, get name() { return last; }, set calm(v) { calm = !!v; }, get calm() { return calm; }, get flying() { return blend > 0; }, get quick() { return last === 'chase' && blend <= 0 && !calm ? quick : 0; } };
}
