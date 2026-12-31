// KEEP YOUR COOL (jacket): everything that flies. The wall that stands where the next climate begins; flakes, sand, ash and embers round the camera; what the wheels throw up.
// Flakes are moved by the graphics card alone; the wall is one picture under three suns (tools/studio-play-20270119/jacket/wall.py), lit here as snow, sand or ash.
import * as THREE from 'three';
import { AIR, END, NAMES, NOISE } from './jacket-shade.js';
import { textureOf } from './jacket-sky.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
// colours keep the canvas opaque: it stands over the room's page
const OVER = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };

// ---------------------------------------------------------------- the wall
export function createWall({ air, picture }) {
  const map = textureOf(picture, { mips: true, repeat: true }); map.anisotropy = 4; const root = new THREE.Group(); root.name = 'wall'; const g = new THREE.PlaneGeometry(1, 1, 48, 1), layers = [];
  const LAYERS = [{ z: 34, high: 128, size: 1.0, drift: 2.2, shift: 0.13, dark: 0.80 }, { z: 10, high: 76, size: 1.15, drift: 4.2, shift: 0.52, dark: 1.0 }, { z: -5, high: 24, size: 1.25, drift: 8.0, shift: 0.81, dark: 1.25 }]; // behind to front: the front one is a low skirt that rolls over the road
  for (const [k, l] of LAYERS.entries()) {
    const m = new THREE.ShaderMaterial({ name: 'wall', ...OVER, side: THREE.DoubleSide, uniforms: { ...air.u, uMap: { value: map }, uLayer: { value: new THREE.Vector4(l.high, l.size, l.drift, l.shift) }, uKind: { value: 1 }, uMuch: { value: 0 }, uDark: { value: l.dark } }, vertexShader: `uniform vec4 uLayer; varying vec3 vWorld; varying vec2 vAt; void main() { float x = position.x * 1500.0, y = (position.y + 0.5) * uLayer.x; vAt = vec2(x, y); vec4 w = modelMatrix * vec4(x, y - 1.5, -x * x / 1900.0 - y * 0.16, 1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `${NOISE}\n${AIR}
varying vec3 vWorld; varying vec2 vAt; uniform sampler2D uMap; uniform vec4 uLayer; uniform float uKind; uniform float uMuch; uniform float uDark;
void main() {
	vec2 q = vAt; float t = uTime; q += 2.6 * (vec2(fbm(vAt / 13.0 + vec2(t * 0.16, -t * 0.22)), fbm(vAt / 11.0 + vec2(9.0 - t * 0.13, -t * 0.26))) - 0.5) * smoothstep(0.0, 16.0, vAt.y + 5.0);
	vec2 uv = vec2((q.x + t * uLayer.z) / (3.54 * uLayer.x * uLayer.y) + uLayer.w, clamp(q.y / uLayer.x, 0.0, 1.0) * 0.985); vec4 m = texture2D(uMap, uv); vec3 l = m.rgb * m.rgb * 1.6; float a = m.a;
	float left = clamp(uSun.x, 0.0, 1.0), right = clamp(-uSun.x, 0.0, 1.0), front = 1.0 - max(left, right), side = l.r * left + l.g * right + l.b * front * 0.6; side = pow(max(side, 0.0), 1.45) * 1.35; float top = pow(max(l.b, 0.0), 1.3);
	vec3 c; float high = vAt.y / uLayer.x, body = smoothstep(0.0, 0.55, high);
	if (uKind < 0.5) { c = uSunLight * side * vec3(1.0, 0.70, 0.38) * 1.1 + vec3(0.95, 0.50, 0.17) * (0.30 + 0.75 * top) * (1.0 - 0.30 * high); a *= 0.80; }
	else if (uKind < 1.5) { float deep = 0.55 + 0.85 * smoothstep(0.30, 0.68, fbm(vec2(vAt.x / 95.0 + t * 0.02 + uLayer.w * 7.0, vAt.y / 60.0))); float up = smoothstep(4.0, 96.0, vAt.y); vec3 cold = mix(vec3(0.115, 0.155, 0.205), vec3(0.255, 0.315, 0.375), up); c = cold * (0.35 + 1.35 * top) * uDark * deep + uSunLight * side * vec3(0.80, 0.90, 1.02) * mix(0.05, 0.62, up * up) * uDark * deep; }
	else { float low_ = exp(-max(0.0, vAt.y) / 13.0), fire = low_ * smoothstep(0.35, 0.75, fbm(vec2(vAt.x / 17.0 + t * 0.2, vAt.y / 8.0 - t * 0.8))); c = vec3(0.060, 0.066, 0.074) * (0.35 + 1.3 * top + 0.8 * side) * (1.0 - 0.7 * low_) + vec3(0.34, 0.095, 0.020) * (0.16 * exp(-max(0.0, vAt.y) / 48.0) + 0.9 * low_) * (0.25 + top) + vec3(2.3, 0.58, 0.06) * fire * (0.12 + top); c = mix(vec3(0.62, 0.24, 0.07), c, smoothstep(0.10, 0.80, uMuch)); }
	float far = distance(vWorld, cameraPosition); a *= smoothstep(1.02, 0.80, high + 0.10 * (1.0 - m.a)) * smoothstep(3.0, 26.0, far) * mix(smoothstep(0.5, 9.0, vAt.y), 1.0, smoothstep(45.0, 130.0, far)) * smoothstep(uMuch * 1.5, uMuch * 1.5 - 0.42, high) * smoothstep(0.0, 0.5, uMuch) * smoothstep(750.0, 480.0, abs(vAt.x)); vec3 dir = normalize(vWorld - cameraPosition); if (uKind < 1.5) c = mix(c, horizon(dir), 0.16 * hidden(far * 0.4)); c = mix(c, uBurst, 0.9 * uFog.w); gl_FragColor = vec4(c, a);
	${END}
}` });
    const mesh = new THREE.Mesh(g, m); mesh.position.z = l.z; mesh.frustumCulled = false; mesh.renderOrder = 4 + k; root.add(mesh); layers.push(mesh);
  }
  root.visible = false;
  return { root,
    // at: { x, y, z, heading } of the front; kind: the climate behind it; much: 0..1 how plain it stands there
    set(at, kind, much) { root.visible = much > 0.004; if (!root.visible) return; root.position.set(at.x, at.y, at.z); root.rotation.y = at.heading; for (const l of layers) { l.material.uniforms.uKind.value = NAMES.indexOf(kind); l.material.uniforms.uMuch.value = much; } },
    dispose() { g.dispose(); map.dispose(); for (const l of layers) l.material.dispose(); root.removeFromParent(); } };
}

// ---------------------------------------------------------------- flakes, sand, ash, embers
const BOX = [46, 18, 64], KIND = { desert: { size: 0.010, light: [1.25, 0.86, 0.50], much: 0.10, fall: 0 }, blizzard: { size: 0.024, light: [0.98, 1.05, 1.14], much: 1, fall: 0 }, volcano: { size: 0.016, light: [0.21, 0.155, 0.135], much: 0.55, fall: 0 } };
export function createFlakes({ air, count = 2600 }) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const seed = new Float32Array(count * 4); let h = 987654321; const draw = () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return (h >>> 0) / 4294967296; }; for (let i = 0; i < seed.length; i++) seed[i] = draw(); g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 4)); g.instanceCount = count;
  const v3 = () => ({ value: new THREE.Vector3() }), own = { uBox: { value: new THREE.Vector3(...BOX) }, uMiddle: v3(), uDriftA: v3(), uDriftB: v3(), uRushA: v3(), uRushB: v3(), uLightA: { value: new THREE.Vector4() }, uLightB: { value: new THREE.Vector4() }, uMuch: { value: new THREE.Vector4() }, uShare: { value: 0 }, uPixel: { value: 0.001 }, uFireA: { value: 0 }, uFireB: { value: 0 } };
  const m = new THREE.ShaderMaterial({ name: 'flakes', ...OVER, uniforms: { ...air.u, ...own }, vertexShader: `
attribute vec4 aSeed; uniform vec3 uBox; uniform vec3 uMiddle; uniform vec3 uDriftA; uniform vec3 uDriftB; uniform vec3 uRushA; uniform vec3 uRushB; uniform vec4 uLightA; uniform vec4 uLightB; uniform vec4 uMuch; uniform float uShare; uniform float uPixel; uniform float uFireA; uniform float uFireB; uniform float uTime; varying vec2 vAt; varying vec4 vColor;
void main() {
	bool second = aSeed.w < uShare; float own_ = fract(aSeed.w * 57.31 + aSeed.x * 3.7); vec3 drift = second ? uDriftB : uDriftA, rush = second ? uRushB : uRushA; vec4 light = second ? uLightB : uLightA; float much = second ? uMuch.y : uMuch.x, fire = second ? uFireB : uFireA;
	bool ember = own_ < 0.34 * fire; if (ember) { drift = drift * vec3(0.6, -0.8, 0.6); rush.y = abs(rush.y) * 0.5; }
	vec3 p = mod(aSeed.xyz * uBox + drift - uMiddle, uBox) - uBox * 0.5 + uMiddle; p += 0.35 * vec3(sin(uTime * 1.7 + aSeed.x * 40.0), 0.5 * sin(uTime * 1.3 + aSeed.y * 50.0), sin(uTime * 1.9 + aSeed.z * 60.0));
	vec3 q = abs(p - uMiddle) / (uBox * 0.5); float show = step(fract(aSeed.w * 91.7), much) * (1.0 - smoothstep(0.80, 1.0, max(q.x, max(q.y, q.z)))); vec4 v = viewMatrix * vec4(p, 1.0); float depth = max(0.1, -v.z); show *= smoothstep(0.6, 2.2, depth);
	vec3 r = mat3(viewMatrix) * rush; vec2 line = r.xy - v.xy * r.z / -depth * 1.0; line = r.xy + v.xy / depth * r.z; float size = light.w * (0.55 + 1.1 * own_) * (ember ? 0.75 : 1.0), least = uPixel * depth * 0.75; show *= min(1.0, size / least) ; size = clamp(size, least, max(least, uPixel * depth * 2.6));
	line *= 0.0135; float long_ = length(line); vec2 way = long_ > 1e-4 ? line / long_ : vec2(0.0, 1.0); long_ = min(long_, 1.1); vec2 side = vec2(way.y, -way.x); v.xy += way * position.y * (size + 0.5 * long_) + side * position.x * size; gl_Position = projectionMatrix * v; vAt = position.xy;
	vec2 n = gl_Position.xy / gl_Position.w; float before = 1.0 - smoothstep(4.6, 6.5, depth); show *= 1.0 - 0.80 * before * (1.0 - smoothstep(0.18, 0.42, abs(n.x)));
	vColor = ember ? vec4(vec3(5.0, 1.35, 0.16) * (0.5 + 0.5 * sin(uTime * 9.0 + own_ * 300.0)) + vec3(1.6, 0.35, 0.03), show) : vec4(light.rgb, show * uMuch.z * mix(1.0, 0.50, smoothstep(0.02, 0.9, long_)) * mix(0.55, 1.0, smoothstep(2.0, 9.0, depth))); if (show < 0.01) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`, fragmentShader: `varying vec2 vAt; varying vec4 vColor; void main() { float a = (1.0 - smoothstep(0.25, 1.0, abs(vAt.x))) * (1.0 - smoothstep(0.35, 1.0, abs(vAt.y))); gl_FragColor = vec4(vColor.rgb, vColor.a * a);
	${END}
}` });
  const mesh = new THREE.Mesh(g, m); mesh.name = 'flakes'; mesh.frustumCulled = false; mesh.renderOrder = 20; const V = new THREE.Vector3(), W = new THREE.Vector3(), forward = new THREE.Vector3();
  const flow = (drift, rush, wind, ride, dt) => { drift.x = (drift.x + wind.x * dt) % BOX[0]; drift.y = (drift.y + wind.y * dt) % BOX[1]; drift.z = (drift.z + wind.z * dt) % BOX[2]; rush.copy(wind).sub(ride); };
  return { mesh, few(on) { g.instanceCount = on ? Math.min(count, 1800) : count; },
    // from, to, share: which two climates' flakes fly; much: [first, second] 0..1; ride: how the camera moves (m/s)
    update({ camera, from, to, share, much, winds, ride, height, clear = 0.9 }, dt) { camera.getWorldDirection(forward); own.uMiddle.value.copy(camera.position).addScaledVector(forward, 24); own.uMiddle.value.y = Math.max(own.uMiddle.value.y, camera.position.y + 1.5); flow(own.uDriftA.value, own.uRushA.value, V.fromArray(winds[0]), ride, dt); flow(own.uDriftB.value, own.uRushB.value, W.fromArray(winds[1]), ride, dt); const a = KIND[from], b = KIND[to]; own.uLightA.value.set(...a.light, a.size); own.uLightB.value.set(...b.light, b.size); own.uMuch.value.set(a.much * much[0], b.much * much[1], clear, 0); own.uShare.value = share; own.uFireA.value = from === 'volcano' ? 1 : 0; own.uFireB.value = to === 'volcano' ? 1 : 0; own.uPixel.value = 2 * Math.tan(camera.fov * Math.PI / 360) / height; mesh.visible = a.much * much[0] * (1 - share) + b.much * much[1] * share > 0.003; },
    dispose() { g.dispose(); m.dispose(); mesh.removeFromParent(); } };
}

// ---------------------------------------------------------------- what the wheels throw up: soft clouds, and hard bits that fly in arcs
export function createSpray({ air, clouds = 72, bits = 90 }) {
  const count = clouds + bits, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const at = new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4), color = new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4), way = new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4); for (const a of [at, color, way]) a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aAt', at); g.setAttribute('aColor', color); g.setAttribute('aRush', way); g.instanceCount = count;
  const m = new THREE.ShaderMaterial({ name: 'spray', ...OVER, uniforms: { ...air.u }, vertexShader: `attribute vec4 aAt; attribute vec4 aColor; attribute vec4 aRush; varying vec2 vAt; varying vec4 vColor; varying vec3 vWorld; varying float vSoft; varying float vOwn;
void main() { vec4 v = viewMatrix * vec4(aAt.xyz, 1.0); vSoft = aRush.w; vOwn = fract(aAt.w * 7.3 + aRush.x * 0.37 + aRush.y * 0.11); if (aRush.w > 0.5) { float a = aRush.x; v.xy += mat2(cos(a), sin(a), -sin(a), cos(a)) * position.xy * aAt.w; } else { vec2 l = (mat3(viewMatrix) * aRush.xyz).xy * 0.016; float n = length(l); vec2 w = n > 1e-4 ? l / n : vec2(0.0, 1.0); v.xy += w * position.y * (aAt.w + n) + vec2(w.y, -w.x) * position.x * aAt.w; } vAt = position.xy; vColor = aColor; vWorld = aAt.xyz; gl_Position = aColor.a < 0.003 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * v; }`,
    fragmentShader: `${NOISE}\n${AIR}\nvarying vec2 vAt; varying vec4 vColor; varying vec3 vWorld; varying float vSoft; varying float vOwn; void main() { float r = length(vAt), a; vec3 c = vColor.rgb; if (vSoft > 0.5) { float n = fbm(vAt * 1.9 + vOwn * 40.0); a = smoothstep(1.0, 0.15, r + 0.75 * (n - 0.45)) * smoothstep(1.0, 0.7, r); c *= 0.72 + 0.5 * n + 0.18 * vAt.y; } else a = 1.0 - smoothstep(0.5, 1.0, r); gl_FragColor = vec4(inAir(c, vWorld), vColor.a * a);
	${END}
}` });
  const mesh = new THREE.Mesh(g, m); mesh.name = 'spray'; mesh.frustumCulled = false; mesh.renderOrder = 6; const all = Array.from({ length: count }, () => ({ left: 0, full: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, size: 0, grow: 0, a: 0, c: [1, 1, 1], turn: 0, spin: 0, fall: 0, floor: 0 })); let nextCloud = 0, nextBit = 0;
  const throw_ = (o, to) => Object.assign(o, to);
  return { mesh,
    cloud(x, y, z, vx, vy, vz, { size = 0.3, grow = 1.6, seconds = 0.8, alpha = 0.4, color: c = [1, 1, 1] } = {}) { throw_(all[nextCloud], { left: seconds, full: seconds, x, y, z, vx, vy, vz, size, grow, a: alpha, c, turn: Math.random() * 6.28, spin: (Math.random() - 0.5) * 1.6, fall: 0.4 }); nextCloud = (nextCloud + 1) % clouds; },
    bit(x, y, z, vx, vy, vz, { size = 0.02, seconds = 0.6, alpha = 1, color: c = [1, 1, 1], floor = -99 } = {}) { throw_(all[clouds + nextBit], { left: seconds, full: seconds, x, y, z, vx, vy, vz, size, grow: 0, a: alpha, c, fall: 9.8, floor }); nextBit = (nextBit + 1) % bits; },
    update(dt) { let any = false; for (let i = 0; i < count; i++) { const o = all[i], k = i * 4; if (o.left <= 0) { color.array[k + 3] = 0; continue; } any = true; o.left -= dt; const soft = i < clouds, drag = Math.exp(-dt * (soft ? 2.2 : 0.4)); o.vx *= drag; o.vz *= drag; o.vy = o.vy * drag - o.fall * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; if (!soft && o.y < o.floor) { o.y = o.floor; o.vy = Math.abs(o.vy) * 0.35; o.vx *= 0.6; o.vz *= 0.6; } o.size += o.grow * dt; o.turn += o.spin * dt; const u = clamp(o.left / o.full); at.array[k] = o.x; at.array[k + 1] = o.y; at.array[k + 2] = o.z; at.array[k + 3] = o.size; color.array.set(o.c, k); color.array[k + 3] = o.a * (soft ? u * Math.min(1, (1 - u) * 9 + 0.25) : Math.min(1, u * 3)); if (soft) { way.array[k] = o.turn; way.array[k + 3] = 1; } else { way.array[k] = o.vx; way.array[k + 1] = o.vy; way.array[k + 2] = o.vz; way.array[k + 3] = 0; } } mesh.visible = any; if (any) for (const a of [at, color, way]) a.needsUpdate = true; },
    clear() { for (const o of all) o.left = 0; mesh.visible = false; },
    dispose() { g.dispose(); m.dispose(); mesh.removeFromParent(); } };
}

// ---------------------------------------------------------------- the hot side of the module, seen from behind: its glow on the air beside the bag
export function createEmber() {
  const g = new THREE.PlaneGeometry(1, 1), m = new THREE.ShaderMaterial({ name: 'ember', ...OVER, blending: THREE.AdditiveBlending, depthTest: false, uniforms: { uMuch: { value: 0 }, uTime: { value: 0 }, uUp: { value: new THREE.Vector3(0, 1, 0) } }, vertexShader: 'varying vec2 vAt; uniform vec3 uUp; void main() { vec4 v = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); vec2 up = normalize((viewMatrix * vec4(uUp, 0.0)).xy + vec2(0.0, 1e-4)), side = vec2(up.y, -up.x); v.xy += side * position.x * modelMatrix[0].x + up * position.y * modelMatrix[1].y; vAt = position.xy * 2.0; gl_Position = projectionMatrix * v; }',
    // (the slots of the hot heatsink, seen through the open side of the bag, and a soft light round them)
    fragmentShader: `varying vec2 vAt; uniform float uMuch; uniform float uTime; void main() { vec2 p = vAt / vec2(0.46, 0.50); float inside = smoothstep(1.0, 0.86, abs(p.x)) * smoothstep(1.0, 0.90, abs(p.y)), slot = smoothstep(0.30, 0.62, abs(fract(p.y * 5.5) - 0.5) * 2.0), flick = 0.93 + 0.07 * sin(uTime * 17.0 + p.y * 3.0), halo = pow(max(0.0, 1.0 - length(vAt)), 2.2) * 0.42; float a = (inside * slot * (0.95 - 0.35 * dot(p, p) * 0.5) + halo) * uMuch * flick; if (a < 0.002) discard; gl_FragColor = vec4(mix(vec3(1.5, 0.26, 0.03), vec3(3.0, 1.05, 0.20), inside * slot * uMuch) * a, 1.0);\n\t${END}\n}` });
  const mesh = new THREE.Mesh(g, m); mesh.name = 'ember'; mesh.frustumCulled = false; mesh.renderOrder = 7; mesh.scale.set(0.52, 0.66, 1); mesh.visible = false;
  return { mesh, set(at, much, time, up) { mesh.visible = much > 0.01; if (!mesh.visible) return; mesh.position.copy(at); if (up) m.uniforms.uUp.value.copy(up).normalize(); m.uniforms.uMuch.value = much; m.uniforms.uTime.value = time; }, dispose() { g.dispose(); m.dispose(); mesh.removeFromParent(); } };
}
