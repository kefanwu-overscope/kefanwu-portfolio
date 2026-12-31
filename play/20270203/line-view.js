// The camera of HOLD THE LINE. Behind the visitor's car, on its lane and not on the car, so that one sees the car weave; low on the straights, higher before a bend and
// in it, so that the bend and the table are in the picture; lower again under the bridge. And the still pictures: the whole table, and the chase from above for the bot's show.
import * as THREE from 'three';
import { ROAD, laneAt, placeAt, thingAt, wrap } from './line-course.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, ease = (t) => t * t * t * (t * (6 * t - 15) + 10), LANE1 = laneAt(1);
const BENDS = new Set(['sweeper', 'esses', 'corner', 'hairpin']);

export function buildView({ way, camera, reduced }) {
  let raise = 0, off = 0, roll = 0, fast = 0, shake = 0, blend = 0, upright = false, wide = 2, ratio = 1, wished = 1, s = 0, home = -1, homeUp = null, table = null, far = null, coming = 1, over_ = 1, sink = 0, look = null, eyeUp = null; const eyeAt = new THREE.Vector3(), eyeTo = new THREE.Vector3(), pos = new THREE.Vector3(), aim = new THREE.Vector3(), up = new THREE.Vector3(), at = new THREE.Vector3(), to = new THREE.Vector3(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), m = new THREE.Matrix4(), Y = new THREE.Vector3(0, 1, 0);
  const world = (s_, across, high, out) => { const p = placeAt(way, wrap(way, s_), across); return out.set(p.x, p.z + high, -p.y); };
  const round = (s_, here) => { const d = ((wrap(way, s_) - here) % way.length + 1.5 * way.length) % way.length - way.length / 2; return d; };
  // how high the eye may be at a place: under the bridge and under the gate it ducks, softly
  const roof = (s_) => { const under = Math.abs(round(s_, way.bridge.over)), gate = Math.abs(round(s_, 0.02)); const a = 0.150 + 0.9 * Math.max(0, under - ROAD / 2 - 0.10), b = 0.33 + 1.2 * Math.max(0, gate - 0.10); return Math.min(a, b); };
  const bendAt = (s_) => (BENDS.has(thingAt(way, s_).name) ? 1 : 0);
  return {
    get blend() { return blend; }, get raise() { return raise; }, get look() { return look; }, set reducedMotion(v) { reduced = v; },
    // Angles count for the part of the picture that nothing covers (free): half its height is `open` metres at one metre. The whole canvas shows more.
    still(view, whole) { table = view; far = whole; },
    arrive(seconds = 0, stands = 0) { coming = seconds ? -stands / seconds : 1; over_ = !seconds ? 1 : reduced ? Infinity : seconds; }, resize(width, height, free, low = 0) { sink = low / height; wide = free.width / free.height; upright = wide < 1.05; wished = height / free.height; }, won(on) { home = on && !reduced ? Math.max(0, home) : -1; }, // over the line: the camera goes round the car
    knock(strength) { if (!reduced) shake = Math.max(shake, clamp(strength)); },
    cut(value = 1) { blend = value; raise = -1; eyeUp = null; ratio = wished; },
    // dt s; car { s, off, speed, turn }; toward: 1 the chase, 0 the still picture; over: seconds the way between them takes; time for the shake
    update({ dt, car, toward = 1, over = 2, time = 0, high = 0 }) {
      const speed = Math.max(0.6, car.speed), ahead = [0, 0.35, 0.7, 1.05].reduce((sum, t) => sum + bendAt(car.s + speed * t), 0) / 4, behind = bendAt(car.s - 0.1), want = Math.max(clamp(ahead * 1.5), behind * 0.85);
      if (raise < 0) { raise = want; off = car.off; fast = 0; roll = 0; } const k = (rate) => 1 - Math.exp(-rate * dt);
      raise += (want - raise) * k(2.6); off += (car.off - off) * k(8); fast += (clamp((car.speed - 2.0) / 0.9) - fast) * k(3); roll += (clamp(car.turn / 4, -1, 1) - roll) * k(5); shake *= Math.exp(-dt / 0.11);
      if (reduced) { off = 0; roll = 0; shake = 0; }
      const lift = Math.max(raise, high), back = mix(upright ? 0.66 : 0.56, upright ? 0.86 : 0.80, lift) + 0.17 * fast + high * 1.1, tall = mix(upright ? 0.290 : 0.215, upright ? 0.52 : 0.43, lift) + high * 0.62, front = mix(1.10, upright ? 0.80 : 0.52, lift) + high * 0.25;
      const climb = clamp((placeAt(way, wrap(way, car.s + 0.7)).z - placeAt(way, wrap(way, car.s - 0.3)).z) / 0.14), chase = (1 + 0.22 * climb) * (upright ? mix(0.262, 0.32, lift) : wide > 2.2 ? 0.223 : 0.25); s = car.s; const eye = s - back; const limit = Math.min(roof(eye), roof(eye + 0.25)) + 0.6 * high; const soon = Math.min(limit, ...[0.5, 0.75, 1.0, 1.25].map((far) => roof(eye + far) + 0.6 * high)), wanted = Math.min(tall, soon); eyeUp = eyeUp === null ? wanted : Math.min(limit, eyeUp + (wanted - eyeUp) * k(wanted < eyeUp ? 9 : 5)); // (it sinks before the bridge is over it, not at its edge)
      world(eye, LANE1 + 0.62 * off, 0, pos); const ground = pos.y; pos.y = ground + eyeUp; world(s + front, LANE1 + 0.30 * off, 0, aim); const near = world(s + 0.08, LANE1 + 0.55 * off, 0.02, to); aim.lerp(near, 0.30 + 0.12 * lift); aim.y += 0.015;
      if (shake > 0.001) { pos.y += 0.007 * shake * Math.sin(time * 78); pos.x += 0.006 * shake * Math.sin(time * 61 + 1); pos.z += 0.006 * shake * Math.sin(time * 69 + 2); }
      if (reduced) blend = toward; else blend = clamp(blend + Math.sign(toward - blend) * Math.min(Math.abs(toward - blend), dt / over));
      // the still picture: from the whole table down to the grid
      coming = Math.min(1, coming + dt / over_); const came = far ? ease(Math.max(0, coming)) : 1; let open0 = table?.open ?? 0.2; if (table) { eyeAt.copy(table.position); eyeTo.copy(table.target); if (came < 1) { eyeAt.lerpVectors(far.position, table.position, came); eyeTo.lerpVectors(far.target, table.target, came); open0 = mix(far.open, table.open, came); } }
      const e = ease(blend); ratio += (wished - ratio) * (raise < 0 || reduced ? 1 : k(5)); const open = mix(open0, chase * (reduced ? 1 : 1 + 0.24 * fast), e); camera.fov = 2 * THREE.MathUtils.radToDeg(Math.atan(open * ratio));
      // the race is over: from behind it swings round to the car's face, and goes on slowly
      if (home >= 0) {
        home += dt; const t = ease(clamp(home / 3.6)), round_ = Math.PI - 2.35 * t - 0.07 * Math.max(0, home - 3), away = mix(back, 0.60, t), g = placeAt(way, wrap(way, s), LANE1 + mix(0.62 * off, car.off, t)), along = Math.cos(round_) * away, left = Math.sin(round_) * away, roofs = Math.min(roof(s + along), roof(s + along + 0.2), roof(s + along - 0.2));
        homeUp = homeUp === null ? eyeUp : homeUp + (Math.min(0.24, roofs) - homeUp) * k(4); pos.set(g.x + Math.cos(g.heading) * along - Math.sin(g.heading) * left, g.z + mix(eyeUp, homeUp, t), -(g.y + Math.sin(g.heading) * along + Math.cos(g.heading) * left)); aim.lerp(to.set(g.x + Math.cos(g.heading) * 0.02, g.z + (upright ? 0.035 : 0.005) + 2 * away * open * ratio * sink, -(g.y + Math.sin(g.heading) * 0.02)), Math.min(1, 1.4 * t));
      } else homeUp = null;
      // where the road climbs or falls the car must not slip out of the picture's lower edge: look down as far as it takes
      world(s - 0.075, LANE1 + car.off, 0, to); const flat = Math.hypot(to.x - pos.x, to.z - pos.z), dip = Math.atan2(pos.y - to.y, flat), now = Math.atan2(pos.y - aim.y, Math.hypot(aim.x - pos.x, aim.z - pos.z)), least = dip - Math.atan(chase * 0.80); if (now < least && e > 0 && home < 0.8) aim.y = mix(pos.y - Math.tan(least) * Math.hypot(aim.x - pos.x, aim.z - pos.z), aim.y, ease(clamp(home / 0.8)));
      m.lookAt(pos, aim, up.copy(Y)); q.setFromRotationMatrix(m); if (!reduced) q.multiply(q2.setFromAxisAngle(at.set(0, 0, 1), -0.035 * roll));
      if (e < 1 && table) { camera.position.lerpVectors(eyeAt, pos, e); camera.position.y += Math.sin(e * Math.PI) * 0.06; m.lookAt(camera.position, eyeTo.lerp(aim, e), Y); q2.setFromRotationMatrix(m); camera.quaternion.slerpQuaternions(q2, q, e * e * e); } else { camera.position.copy(pos); camera.quaternion.copy(q); }
      camera.near = 0.02; camera.far = 260; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); look = aim;
    },
  };
}
