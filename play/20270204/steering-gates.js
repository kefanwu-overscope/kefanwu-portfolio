// The gates of the cone course, as one sees which is next by day: orange paint across the way through, arrows on the tarmac before it, and an orange flag at each end. The two gates
// after it wait in white. All of it stands in the landscape's own light: the paint is drawn by the tarmac (race-scenery-ground.js), the flags with the props' material.
// Shows things; no rules, no text. tools/studio-play-20270119/steering.md
import * as THREE from 'three';
import { course } from './steering-course.js';
import { PAINT } from './race-scenery-props.js';

const MOST = 5, HIGH = 2.15, REACH = 3.6, ASIDE = 0.45; // gates marked at once; m: a flag, how far the way through is marked beside a slalom cone, from a cone to its flag
const SHADED = 1.6; // (more of the sky's light than the land's flags have: orange stays orange on the side away from the sun)
const ORANGE = [0.66, 0.078, 0.003], WHITE = [0.74, 0.74, 0.72], RED = [0.62, 0.012, 0.010], clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), soft = (u) => u * u * (3 - 2 * u), toward = (v, to, most) => v + clamp(to - v, -most, most);

// One flag in its own axes: x outwards from the way through (side: +1 or -1), y up, z the way one drives. A sail on a bent pole, seen flat by whoever comes.
// part: 0 as it is, 1 the sail's colour, 2 its white bands
function shape(side) {
  const out = { position: [], normal: [], tint: [], look: [], part: [], index: [] }, put = (p, n, tint, look, part = 0) => { out.position.push(p[0] * side, p[1], p[2]); out.normal.push(n[0] * side, n[1], n[2]); out.tint.push(...tint); out.look.push(...look); out.part.push(part); return out.part.length - 1; }, tri = (a, b, c) => (side > 0 ? out.index.push(a, b, c) : out.index.push(a, c, b));
  const at = (t) => [0.72 * Math.max(0, t - 0.52) ** 2 * 2.6, HIGH * t], wide = (t) => 0.47 * Math.min(1, (t - 0.20) * 8) * Math.sqrt(Math.max(0, 1 - Math.max(0, t - 0.66) ** 2 * 7.6)), POLE = 5, ROUND = 5; let last = null;
  for (let k = 0; k <= POLE; k++) { const [x, y] = at(k / POLE), r = 0.022 - 0.002 * k, ring = Array.from({ length: ROUND + 1 }, (_, i) => { const a = 2 * Math.PI * i / ROUND; return put([x + r * Math.cos(a), y, r * Math.sin(a)], [Math.cos(a), 0, Math.sin(a)], PAINT.pale, [0.6, 0, 0]); }); if (last) for (let i = 0; i < ROUND; i++) { tri(last[i], ring[i + 1], last[i + 1]); tri(last[i], ring[i], ring[i + 1]); } last = ring; }
  const cuts = [0.21, 0.30, 0.34, 0.45, 0.56, 0.67, 0.76, 0.80, 0.86, 0.92, 0.96, 1]; let row = null; for (let k = 0; k + 1 < cuts.length; k++) { const band = cuts[k] === 0.30 || cuts[k] === 0.76 ? 2 : 1, line = (t) => { const [x, y] = at(t); return [0, 0.34, 0.68, 1].map((u) => put([x + Math.max(0.02, wide(t)) * u, y, 0.05 * u * u], [0, 0, -1], WHITE, [0.1, 0.8, u * 0.75], band)); }; row = line(cuts[k]); const next = line(cuts[k + 1]); for (let i = 0; i < 3; i++) { tri(row[i], next[i + 1], row[i + 1]); tri(row[i], next[i], next[i + 1]); } }
  for (const [r0, y0, r1, y1] of [[0.30, 0, 0.30, 0.03], [0.30, 0.03, 0.05, 0.09]]) for (let i = 0; i < 10; i++) { const a = 2 * Math.PI * i / 10, b = 2 * Math.PI * (i + 1) / 10, n = (q) => (y1 > 0.05 ? [0.25 * Math.cos(q), 0.97, 0.25 * Math.sin(q)] : [Math.cos(q), 0, Math.sin(q)]), p = [[r0, y0, a], [r0, y0, b], [r1, y1, b], [r1, y1, a]].map(([r, y, q]) => put([r * Math.cos(q), y, r * Math.sin(q)], n(q), PAINT.dark, [0.25, 0, 0])); tri(p[0], p[2], p[1]); tri(p[0], p[3], p[2]); }
  return out;
}

export function createGateMarks() {
  const { gates } = course(), A = Array.from({ length: MOST }, () => new THREE.Vector4()), B = Array.from({ length: MOST }, () => new THREE.Vector4()), C = Array.from({ length: MOST }, () => new THREE.Vector3());
  // where a gate's way through lies, metres to the left of the road's middle, and its flags
  const ways = gates.map((gate) => { const low = gate.pass < 0 ? -REACH : gate.pass ? 0 : gate.low, high = gate.pass > 0 ? REACH : gate.pass ? 0 : gate.high, c = Math.cos(gate.heading), s = Math.sin(gate.heading); return { low, high, flags: [high + ASIDE, low - ASIDE].map((left) => ({ x: gate.y + c * left, z: gate.x - s * left })) }; });
  // the paint: uMark: x, z, heading, the middle of the way through (m to the left); uMarkTo: half its width, how strong, how much of the arrows; uMarkTint: its colour
  const paint = { uniforms: { uMark: { value: A }, uMarkTo: { value: B }, uMarkTint: { value: C } }, head: `uniform vec4 uMark[${MOST}], uMarkTo[${MOST}]; uniform vec3 uMarkTint[${MOST}];`,
    color: `	for (int k = 0; k < ${MOST}; k++) { vec4 g = uMark[k], to = uMarkTo[k]; if (to.y <= 0.0) continue; vec2 d = P - g.xy; if (dot(d, d) > 90.0) continue; float c = cos(g.z), v = sin(g.z), ahead = d.x * v + d.y * c, side = abs(d.x * c - d.y * v - g.w), t = ahead + 0.36 * side - 0.36 * to.x, pt = max(fwidth(ahead) * 0.8, 0.004), in_ = clamp((to.x - side) / max(px, 0.004) + 0.5, 0.0, 1.0), coat = 0.80 + 0.20 * worn;
		float bar = band(t - 0.45, 0.36, pt), pale = band(t + 0.32, 0.17, pt), arrows = 0.92 * band(t + 2.30, 0.26, pt) + 0.80 * band(t + 4.20, 0.22, pt) + 0.66 * band(t + 6.00, 0.18, pt);
		float a = in_ * to.y * coat, one = a * clamp(bar + to.z * arrows, 0.0, 1.0); ground = mix(ground, uMarkTint[k], one); ground = mix(ground, white, a * pale); r = mix(r, 0.85, max(one, a * pale)); gSlope *= 1.0 - 0.6 * max(one, a * pale); totalEmissiveRadiance += uMarkTint[k] * one * 0.09; }` };
  const shapes = { 1: shape(1), [-1]: shape(-1) }, many = shapes[1].part.length, geometry = new THREE.BufferGeometry(), attribute = (n, size) => { const a = new THREE.BufferAttribute(new Float32Array(2 * MOST * many * n), n); a.setUsage(size ?? THREE.DynamicDrawUsage); return a; }, P = attribute(3), N = attribute(3), T = attribute(4), L = attribute(3), index = []; for (const [name, a] of [['position', P], ['normal', N], ['aTint', T], ['aLook', L]]) geometry.setAttribute(name, a);
  for (let k = 0; k < 2 * MOST; k++) { const one = shapes[k % 2 ? -1 : 1]; for (const i of one.index) index.push(k * many + i); L.array.set(one.look, 3 * k * many); } geometry.setIndex(index); geometry.setDrawRange(0, 0); const each = index.length / (2 * MOST), root = new THREE.Group(); let mesh = null;
  // live: the gates that are marked now. up: the flags' height, hue: 0 white to 1 orange, power: the paint; good: null while it waits, then whether it was met; fall: [left, right] flag knocked over
  const live = new Map(), tint = [0, 0, 0], v = new THREE.Vector3(), q = new THREE.Quaternion(), axis = new THREE.Vector3();
  const open = (index, now) => { const one = { index, up: now ? 1 : 0, hue: 0, power: 0, good: null, left: 0, fall: [0, 0], way: 0 }; live.set(index, one); return one; };
  function write(k, one, side) { // one flag, in the world's axes
    const from = shapes[side], flag = ways[one.index].flags[side > 0 ? 0 : 1], h = gates[one.index].heading, c = Math.cos(h), s = Math.sin(h), up = soft(one.up), fall = soft(one.fall[side > 0 ? 0 : 1]), start = k * many; axis.set(Math.cos(one.way), 0, -Math.sin(one.way)); q.setFromAxisAngle(axis, 1.46 * fall);
    for (let i = 0; i < many; i++) { let a = 3 * i; v.set(c * from.position[a] + s * from.position[a + 2], from.position[a + 1] * up, -s * from.position[a] + c * from.position[a + 2]); if (fall) v.applyQuaternion(q); P.setXYZ(start + i, flag.x + v.x, v.y, flag.z + v.z); v.set(c * from.normal[a] + s * from.normal[a + 2], from.normal[a + 1], -s * from.normal[a] + c * from.normal[a + 2]); if (fall) v.applyQuaternion(q); N.setXYZ(start + i, v.x, v.y, v.z); const part = from.part[i]; if (part === 1) T.setXYZW(start + i, tint[0] * (1 - 0.08 * one.hue), tint[1] * (1 + 0.12 * one.hue), tint[2], 1 + SHADED * one.hue); else T.setXYZW(start + i, from.tint[a], from.tint[a + 1], from.tint[a + 2], part ? 1.3 : 1); }
  }
  return { root, paint,
    // the props' material of the landscape, once that is there
    dress(material) { mesh = new THREE.Mesh(geometry, material); mesh.name = 'steering-flags'; mesh.frustumCulled = false; mesh.castShadow = true; root.add(mesh); },
    went(index, good) { const one = live.get(index); if (one) { one.good = good; one.left = good ? 0.5 : 1.6; } },
    // next: the numbers of the next gates in the order they come, also from one lap into the next; car: { x, z, heading }; calm: nothing rises or sinks, it is there or not; eye: the camera's place: a flag of a gate that is over goes down when it stands in its way
    update(next, dt = 0, car = null, calm = false, eye = null) {
      for (const k of next) if (!live.has(k)) open(k, calm || !dt); else if (live.get(k).good !== null && next[0] !== k) live.delete(k); /* (the same one, a lap later) */
      let n = 0; const pace = calm || !dt ? 1 : dt; for (const one of live.values()) {
        const ahead = next.indexOf(one.index), waits = one.good === null && ahead >= 0; if (!waits) one.left -= dt; const gone = !waits && (one.left <= 0 || (eye && ways[one.index].flags.some((flag) => Math.hypot(flag.x - eye.x, flag.z - eye.z) < 7.5)));
        one.up = toward(one.up, gone ? 0 : 1, pace * (gone ? 9 : 4)); one.hue = toward(one.hue, waits && ahead > 0 ? 0 : 1, pace * 6); one.power = toward(one.power, gone ? 0 : waits ? [1, 0.80, 0.42][ahead] ?? 0 : 1, pace * 5);
        if ((gone && one.up <= 0 && one.power <= 0) || ahead > 2 || n >= MOST) { live.delete(one.index); continue; }
        if (car) ways[one.index].flags.forEach((flag, k) => { if (!one.fall[k] && Math.hypot(flag.x - car.x - 0.5 * Math.sin(car.heading), flag.z - car.z - 0.5 * Math.cos(car.heading)) < 0.95) { one.way = car.heading; one.fall[k] = 0.01; } else if (one.fall[k]) one.fall[k] = Math.min(1, one.fall[k] + dt * 4.5); });
        const main = one.good === false ? RED : ORANGE, gate = gates[one.index], way = ways[one.index]; for (let k = 0; k < 3; k++) tint[k] = WHITE[k] + (main[k] - WHITE[k]) * one.hue;
        A[n].set(gate.y, gate.x, gate.heading, (way.low + way.high) / 2); B[n].set((way.high - way.low) / 2, one.power, waits && !ahead ? one.hue : 0, 0); C[n].set(...tint); write(2 * n, one, 1); write(2 * n + 1, one, -1); n++;
      }
      for (let k = n; k < MOST; k++) B[k].y = 0; geometry.setDrawRange(0, 2 * n * each); P.needsUpdate = N.needsUpdate = T.needsUpdate = true;
    },
    reset() { live.clear(); }, dispose() { geometry.dispose(); root.removeFromParent(); },
  };
}
