// What the race leaves behind and throws up in HOLD THE LINE: the shade under each car, tyre marks, scuffs on the walls, sparks, dust. Every kind is one drawing; nothing is made while it runs.
import * as THREE from 'three';
import { CAR } from './line-car.js';

const ZERO = new THREE.Matrix4().makeScale(0, 0, 0), QUAD = () => new THREE.PlaneGeometry(1, 1);

export function buildMarks({ own, lowTier = false }) {
  const root = new THREE.Group(), clock = { value: 0 }, m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), size = new THREE.Vector3(), e = new THREE.Euler(0, 0, 0, 'YXZ');
  const flat = (count, fragment, more = {}) => { // flat pieces on the road or on a wall; `what`: strength, kind
    const g = own(QUAD()), what = new THREE.InstancedBufferAttribute(new Float32Array(2 * count), 2); what.setUsage(THREE.DynamicDrawUsage); g.setAttribute('what', what);
    const mesh = new THREE.InstancedMesh(g, own(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: 'attribute vec2 what; varying vec2 vUv, vWhat; void main() { vUv = uv; vWhat = what; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }', fragmentShader: fragment, ...more })), count);
    for (let i = 0; i < count; i++) mesh.setMatrixAt(i, ZERO); mesh.frustumCulled = false; root.add(mesh); return { mesh, what, count, next: 0 };
  };
  const put = (kind, i, position, turn, w, h, strength, sort = 0) => { m.compose(position, turn, size.set(w, h, 1)); kind.mesh.setMatrixAt(i, m); kind.what.setXY(i, strength, sort); kind.mesh.instanceMatrix.needsUpdate = true; kind.what.needsUpdate = true; };
  const lie = (heading, pitch = 0) => q.setFromEuler(e.set(-Math.PI / 2, heading, 0)).premultiply(new THREE.Quaternion().setFromAxisAngle(p.set(Math.sin(heading), 0, Math.cos(heading)), pitch)); // flat on the road, its width along the heading

  // the shade: deepest under the tyres and the chassis, none a hand's breadth away
  const shade = flat(4, `varying vec2 vUv, vWhat; float box(vec2 q, vec2 at, vec2 half_, float soft) { vec2 d = abs(q - at) - half_; return 1.0 - smoothstep(-soft, soft, length(max(d, 0.0)) + min(max(d.x, d.y), 0.0)); }
void main() { vec2 at = (vUv - 0.5) * vec2(0.34, 0.24); float a = 0.78 * box(at, vec2(0.0, 0.0), vec2(0.085, 0.048), 0.024); a = max(a, 0.44 * box(at, vec2(0.0, 0.0), vec2(0.078, 0.056), 0.060)); a = max(a, 0.92 * box(at, vec2(-0.057, 0.0635), vec2(0.009, 0.013), 0.012)); a = max(a, 0.92 * box(at, vec2(-0.057, -0.0635), vec2(0.009, 0.013), 0.012)); a = max(a, 0.62 * box(at, vec2(0.086, 0.0), vec2(0.010, 0.066), 0.014)); gl_FragColor = vec4(vec3(0.0), a * vWhat.x); }`); shade.mesh.renderOrder = 1;
  // scuffs on the walls, the oldest go first; and the rubber on the road, one band for each tyre
  const rubber = flat(lowTier ? 60 : 140, `varying vec2 vUv, vWhat; float h(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main() { vec2 e = min(vUv, 1.0 - vUv); float a = smoothstep(0.0, 0.22, e.y) * (vWhat.y > 0.5 ? smoothstep(0.0, 0.3, e.x) * (0.45 + 0.55 * h(floor(vUv * vec2(26.0, 9.0)) + vWhat.y)) : 1.0); gl_FragColor = vec4(vec3(0.012), a * vWhat.x); }`); rubber.mesh.renderOrder = 1;
  const trail = (() => { const count = lowTier ? 400 : 900, g = own(new THREE.BufferGeometry()), at = new THREE.BufferAttribute(new Float32Array(12 * count), 3), dark = new THREE.BufferAttribute(new Float32Array(8 * count), 2), index = new Uint16Array(6 * count); for (let i = 0; i < count; i++) index.set([4 * i, 4 * i + 1, 4 * i + 2, 4 * i, 4 * i + 2, 4 * i + 3], 6 * i); at.setUsage(THREE.DynamicDrawUsage); dark.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', at); g.setAttribute('dark', dark); g.setIndex(new THREE.BufferAttribute(index, 1));
    const mesh = new THREE.Mesh(g, own(new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: 'attribute vec2 dark; varying vec2 vDark; void main() { vDark = dark; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 vDark; void main() { gl_FragColor = vec4(vec3(0.012), vDark.x * smoothstep(1.0, 0.55, abs(vDark.y))); }' }))); mesh.frustumCulled = false; mesh.renderOrder = 1; root.add(mesh); return { mesh, at, dark, count, next: 0 }; })();
  // things that fly: where and when each began, how fast; the rest is worked out in the drawing
  const flying = (count, vertex, fragment, blending) => {
    const g = own(new THREE.InstancedBufferGeometry()); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = count;
    const from = new THREE.InstancedBufferAttribute(new Float32Array(4 * count).fill(-99), 4), way = new THREE.InstancedBufferAttribute(new Float32Array(4 * count), 4); from.setUsage(THREE.DynamicDrawUsage); way.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aFrom', from); g.setAttribute('aWay', way);
    const mesh = new THREE.Mesh(g, own(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending, uniforms: { uTime: clock }, vertexShader: `uniform float uTime; attribute vec4 aFrom, aWay; varying vec2 vAt; varying float vLeft, vKind; void main() { vKind = fract(aFrom.x * 91.7 + aFrom.z * 53.3); float age = uTime - aFrom.w, life = aWay.w; vLeft = age < 0.0 || age > life ? 0.0 : 1.0 - age / life; vAt = position.xy; if (vLeft <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; } ${vertex} }`, fragmentShader: `varying vec2 vAt; varying float vLeft, vKind; void main() { ${fragment} }` }))); mesh.frustumCulled = false; mesh.renderOrder = 4; root.add(mesh);
    let next = 0; return { throw(x, y, z, vx, vy, vz, life) { from.setXYZW(next, x, y, z, clock.value); way.setXYZW(next, vx, vy, vz, life); from.needsUpdate = way.needsUpdate = true; next = (next + 1) % count; }, clear() { from.array.fill(-99); from.needsUpdate = true; } };
  };
  const sparks = flying(lowTier ? 60 : 140, `vec3 at = aFrom.xyz + aWay.xyz * age + vec3(0.0, -4.2, 0.0) * age * age, way = aWay.xyz + vec3(0.0, -8.4, 0.0) * age; if (at.y < 0.002) { at.y = 0.004; } vec4 a = viewMatrix * vec4(at, 1.0), b = viewMatrix * vec4(at - way * 0.030, 1.0); vec2 along = normalize(a.xy - b.xy + 1e-6); vec4 here = mix(b, a, position.x + 0.5); here.xy += vec2(-along.y, along.x) * position.y * 0.0085 * (0.35 + 0.65 * vLeft); gl_Position = projectionMatrix * here;`,
    'float a = (1.0 - abs(vAt.y) * 2.0) * smoothstep(-0.5, 0.3, vAt.x) * min(1.0, vLeft * 2.5); gl_FragColor = vec4(mix(vec3(0.95, 0.16, 0.0), vec3(1.0, 0.62, 0.10), vLeft * (1.0 - abs(vAt.y))), a);', THREE.NormalBlending);
  // bits of the wall's red and white skin, tumbling
  const chips = flying(lowTier ? 40 : 90, `vec3 at = aFrom.xyz + aWay.xyz * age + vec3(0.0, -4.4, 0.0) * age * age; at.y = max(at.y, 0.004); float turn = vKind * 40.0 + age * (18.0 + 30.0 * vKind), wide = 0.006 + 0.007 * fract(vKind * 7.0); vec4 a = viewMatrix * vec4(at, 1.0); vec2 q = position.xy * vec2(wide, wide * (0.25 + 0.75 * abs(sin(turn * 0.7)))); a.xy += vec2(q.x * cos(turn) - q.y * sin(turn), q.x * sin(turn) + q.y * cos(turn)); gl_Position = projectionMatrix * a;`,
    'gl_FragColor = vec4(vKind > 0.45 ? vec3(0.60, 0.012, 0.018) : vec3(0.72), min(1.0, vLeft * 6.0));', THREE.NormalBlending);
  const dust = flying(lowTier ? 24 : 56, 'vec3 at = aFrom.xyz + aWay.xyz * (1.0 - exp(-4.0 * age)) / 4.0 + vec3(0.0, 0.03, 0.0) * age; vec4 a = viewMatrix * vec4(at, 1.0); a.xy += position.xy * (0.012 + 0.075 * (1.0 - vLeft)); gl_Position = projectionMatrix * a;', 'float r = length(vAt) * 2.0; gl_FragColor = vec4(vec3(0.42, 0.43, 0.45), 0.34 * vLeft * vLeft * smoothstep(1.0, 0.1, r));', THREE.NormalBlending);
  const last = Array.from({ length: 8 }, () => null), spot = new THREE.Vector3(), lift = 0.0012;

  return { root,
    tick(dt) { clock.value += dt; },
    // under every car: pose in three's axes
    under(poses) { poses.forEach((one, i) => put(shade, i, spot.set(one.x + Math.cos(one.heading) * 0.057, one.y + lift, one.z - Math.sin(one.heading) * 0.057), lie(one.heading, one.pitch), 0.34, 0.24, 1)); },
    // rubber from one of the rear tyres: k car, side 0 left 1 right; strength 0 lifts it off
    tyre(k, side, pose, strength) {
      const slot = 2 * k + side, z = (side ? 1 : -1) * CAR.track / 2 * 0.93, sin = Math.sin(pose.heading), cos = Math.cos(pose.heading), x = pose.x + sin * z, y = pose.y + lift * 1.3, w = pose.z + cos * z, old = last[slot];
      if (strength <= 0.02) { last[slot] = null; return; } if (!old) { last[slot] = { x, z: w, y, left: null, dark: 0 }; return; } const dx = x - old.x, dz = w - old.z, long = Math.hypot(dx, dz); if (long < 0.018) return; if (long > 0.25) { last[slot] = null; return; }
      const nx = -dz / long * 0.0056, nz = dx / long * 0.0056, dark = Math.min(0.55, strength * 0.75), left = [x + nx, y, w + nz], right = [x - nx, y, w - nz], l = old.left ?? [old.x + nx, old.y, old.z + nz], r = old.right ?? [old.x - nx, old.y, old.z - nz], i = trail.next * 12;
      trail.at.array.set(l, i); trail.at.array.set(r, i + 3); trail.at.array.set(right, i + 6); trail.at.array.set(left, i + 9); trail.dark.array.set([old.dark, 1, old.dark, -1, dark, -1, dark, 1], trail.next * 8); trail.at.needsUpdate = trail.dark.needsUpdate = true;
      trail.next = (trail.next + 1) % trail.count; last[slot] = { x, z: w, y, left, right, dark };
    },
    // a scuff on a wall's face: where, along which heading, which side it lies on (1 left of the car)
    scuff(at, heading, side, long, strength) { q.setFromEuler(e.set(0, heading, 0)); if (side > 0) q.multiply(new THREE.Quaternion().setFromAxisAngle(p.set(0, 1, 0), 0)); else q.multiply(new THREE.Quaternion().setFromAxisAngle(p.set(0, 1, 0), Math.PI)); put(rubber, rubber.next, at, q, long, 0.012, 0.75 * strength, 1 + Math.abs(at.x * 7 % 5)); rubber.next = (rubber.next + 1) % rubber.count; },
    sparks(at, heading, side, speed, n, random) { for (let i = 0; i < n; i++) { const f = speed * (0.25 + 0.75 * random()), a = (side > 0 ? 1 : -1) * (0.15 + 1.0 * random()) * 0.8, cos = Math.cos(heading), sin = Math.sin(heading); sparks.throw(at.x, at.y + 0.01 * random(), at.z, cos * f + sin * a, 0.35 + 1.1 * random(), -sin * f + cos * a, 0.16 + 0.34 * random()); } },
    chips(at, heading, side, speed, n, random) { for (let i = 0; i < n; i++) { const f = speed * (0.15 + 0.75 * random()), a = (side > 0 ? 1 : -1) * (0.1 + 0.9 * random()) * 0.7, cos = Math.cos(heading), sin = Math.sin(heading); chips.throw(at.x + 0.02 * random(), at.y + 0.012 * random(), at.z + 0.02 * random(), cos * f + sin * a, 0.5 + 1.2 * random(), -sin * f + cos * a, 0.35 + 0.45 * random()); } },
    dust(at, heading, side, speed, n, random) { for (let i = 0; i < n; i++) { const f = speed * 0.35 * random(), a = (side > 0 ? 1 : -1) * 0.25 * random(), cos = Math.cos(heading), sin = Math.sin(heading); dust.throw(at.x, at.y, at.z, cos * f + sin * a, 0.05 + 0.12 * random(), -sin * f + cos * a, 0.5 + 0.5 * random()); } },
    clear() { for (let i = 0; i < rubber.count; i++) rubber.mesh.setMatrixAt(i, ZERO); rubber.mesh.instanceMatrix.needsUpdate = true; rubber.next = 0; trail.dark.array.fill(0); trail.dark.needsUpdate = true; trail.next = 0; last.fill(null); sparks.clear(); chips.clear(); dust.clear(); },
  };
}
