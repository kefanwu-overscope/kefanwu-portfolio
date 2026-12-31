// The air of STRAIGHT UP: the sky with its clouds and the far green shore (one picture, tools/studio-play-20270119/jet-sky-bake.cjs), the sun, what shines on everything
// from all sides, the haze, and the water below. State in, picture out; nothing here knows the rules.
import * as THREE from 'three';
import { LIGHT, apart, quiet } from './light-room.js';
import { seeing } from './jet-build.js';

export const SUN = Object.freeze(new THREE.Vector3(0.42 * 0.866, 0.5, -0.9075 * 0.866).normalize());
export const WATER = -1.3;               // m, its level: the quay stands a little over it
const GAIN = 1.9, HAZE = [0.42, 0.60, 0.80], files = { sky: '../../assets/play/20270119/javelin/sky.a2baca2c4abd.webp' };
export async function picture(name, { signal, own }) {
  const answer = await fetch(new URL(files[name], import.meta.url), { signal }); if (!answer.ok) throw new Error(`Picture unavailable (${answer.status}).`);
  const map = own(new THREE.Texture(await createImageBitmap(await answer.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none', imageOrientation: 'flipY' }))); map.flipY = false; map.needsUpdate = true; map.userData.release = () => map.image?.close?.(); map.addEventListener('dispose', map.userData.release); return map;
}

// Colour of the sky in a direction. up: how much the far shore sinks because the eye is that high (rad).
const SKY = `uniform sampler2D uSky; uniform float uDip;
vec3 skyAt(vec3 d, float blur) { float e = asin(clamp(d.y, -1.0, 1.0)) + uDip * exp(-abs(d.y) * 9.0), t = pow(clamp(e, 0.0004, 1.5707963) / 1.5707963, 0.625); vec3 c = textureLod(uSky, vec2(atan(d.z, d.x) * 0.15915494 + (d.z < 0.0 ? 1.0 : 0.0), t), blur).rgb * ${GAIN.toFixed(1)};
	float grey = dot(c, vec3(0.2126, 0.7152, 0.0722)), land = smoothstep(0.02, 0.14, c.g - c.b) * smoothstep(0.30, 0.18, t); c = mix(c, mix(vec3(grey), c, 0.62) * vec3(0.33, 0.37, 0.42) + vec3(0.022, 0.044, 0.068), land); // (the far shore stands in the blue of the air)
	float most = max(c.r, max(c.g, c.b)), cloud = (1.0 - land) * (1.0 - smoothstep(0.16, 0.42, 1.0 - min(c.r, min(c.g, c.b)) / max(most, 1e-3))); c *= mix(vec3(1.0), mix(vec3(0.66, 0.69, 0.74), vec3(1.04, 1.02, 0.98), smoothstep(0.62, 1.35, grey)), cloud); // (clouds: heavy below, warm where the sun is on them)
	c = mix(c, mix(vec3(grey), c, 0.90), smoothstep(0.25, 0.5, t)); return mix(c, c * vec3(0.72, 0.85, 0.97), (1.0 - land) * smoothstep(0.42, 0.10, t)); }`;
const DOME = { vertexShader: 'varying vec3 vDir; void main() { vDir = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; }',
  fragmentShader: `varying vec3 vDir; uniform vec3 uSun; uniform float uSea; ${SKY}
void main() { vec3 d = normalize(vDir); vec3 c = skyAt(d, 0.0); float s = max(dot(d, uSun), 0.0);
  if (uSea > 0.5) { if (d.y < 0.0) c = mix(vec3(0.30, 0.50, 0.62), vec3(0.03, 0.16, 0.24), smoothstep(0.0, 0.35, -d.y)); }
  else c += vec3(1.0, 0.90, 0.72) * (6.0 * smoothstep(0.99985, 0.99994, s) + 0.75 * pow(s, 900.0) + 0.20 * pow(s, 90.0));
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` };

export function createAir({ ctx, scene, renderer, sky }) {
  const { own } = ctx, low = ctx.lowTier; sky.colorSpace = THREE.SRGBColorSpace; sky.wrapS = THREE.RepeatWrapping; sky.minFilter = THREE.LinearMipmapLinearFilter; sky.generateMipmaps = true; sky.anisotropy = 1;
  const shared = { uSky: { value: sky }, uDip: { value: 0 }, uSun: { value: SUN } }, dome = new THREE.Mesh(own(new THREE.SphereGeometry(10, 48, 24)), own(new THREE.ShaderMaterial({ ...DOME, uniforms: { ...shared, uSea: { value: 0 } }, side: THREE.BackSide, depthWrite: false }))); dome.frustumCulled = false; dome.renderOrder = 2; /* (last of what is solid: only where nothing stands before it) */ scene.add(dome); scene.background = null;
  { // what shines on everything: the same sky, filtered once
    const small = new THREE.Scene(), ball = dome.clone(); ball.material = dome.material.clone(); ball.material.uniforms = { ...shared, uSea: { value: 1 } }; ball.material.toneMapped = false; small.add(ball); const maker = new THREE.PMREMGenerator(renderer); scene.environment = own(maker.fromScene(small, 0, 0.1, 100, { size: 256 })).texture; maker.dispose(); ball.material.dispose(); }
  scene.environmentIntensity = 0.80; scene.fog = new THREE.FogExp2(new THREE.Color(...HAZE), 0.00105);
  const sun = new THREE.DirectionalLight(new THREE.Color(1.0, 0.90, 0.74), 5.6), size = low ? 1024 : 2048; sun.castShadow = true; sun.shadow.mapSize.set(size, size); sun.layers.enable(1); scene.add(sun, sun.target); let reach = 0;
  const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), SUN).normalize(), up = new THREE.Vector3().crossVectors(SUN, right), p = new THREE.Vector3();
  return { dome, sun, shared, sunWay: SUN,
    look(camera) { shared.uDip.value = Math.max(0, camera.position.y) / 1500; },
    // the shadow goes with what is looked at, in steps of one of its pixels
    shade(at, wide) { const pixel = 2 * wide / size, step = (way) => Math.round(at.dot(way) / pixel) * pixel; p.set(0, 0, 0).addScaledVector(right, step(right)).addScaledVector(up, step(up)).addScaledVector(SUN, at.dot(SUN)); sun.target.position.copy(p); sun.position.copy(p).addScaledVector(SUN, 90); if (reach !== wide) { reach = wide; const c = sun.shadow.camera; c.left = c.bottom = -wide; c.right = c.top = wide; c.near = 5; c.far = 220; c.updateProjectionMatrix(); sun.shadow.bias = -0.0003; sun.shadow.normalBias = pixel * 1.1; } sun.updateMatrixWorld(); sun.target.updateMatrixWorld(); } };
}

/* ---------- water ---------- */
// Two scales of small waves in one picture that repeats: slopes in r, g (fine) and b, a (coarse). Worked out here, so nothing is fetched.
function waves(renderer, own, n = 512) {
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, set = (count, low, top) => { const list = []; while (list.length < count) { const f = low * (top / low) ** rnd(), a = (rnd() + rnd() + rnd() - 1.5) * 1.35 + 0.62, x = Math.round(f * Math.cos(a)), y = Math.round(f * Math.sin(a)), long = Math.hypot(x, y); if (long < low * 0.8) continue; list.push(new THREE.Vector4(x, y, 1 / long ** 1.05, rnd() * 6.2832)); } return list; };
  const target = own(new THREE.WebGLRenderTarget(n, n, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 8 }));
  apart(renderer, (pass) => { const m = quiet({ uniforms: { uFine: { value: set(40, 9, 56) }, uWide: { value: set(26, 2, 12) } }, vertexShader: 'out vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: `precision highp float; in vec2 vUv; out vec4 o; uniform vec4 uFine[40]; uniform vec4 uWide[26];
// each wave has a sharp top and a flat trough
vec2 one(vec4 w) { float a = 6.2831853 * dot(w.xy, vUv) + w.w, s = sin(a); return normalize(w.xy) * w.z * length(w.xy) * cos(a) * exp(1.1 * (s - 1.0)) * 1.6; }
void main() { vec2 f = vec2(0.0), c = vec2(0.0); for (int i = 0; i < 40; i++) f += one(uFine[i]); for (int i = 0; i < 26; i++) c += one(uWide[i]); o = vec4(f * 0.105, c * 0.125) * 0.5 + 0.5; }` }); pass(m, target); m.dispose(); });
  return target.texture;
}
// coast(x, z): metres to the nearest thing that stands in the water (below 0: inside); sand(x, z): the same for the islands alone. Shallows and surf belong to the sand; a wall has only a thin line of foam at its foot.
const SMALL = 'if (far < 110.0) k = (', COAST = 'if (wall_ < 20.0) {';
export function createWater({ ctx, scene, air, coast, sand, middle, wide = 260, mirror = true }) {
  const { own } = ctx, n = 256, field = new Uint8Array(2 * n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) [coast, sand].forEach((far, k) => { field[2 * (j * n + i) + k] = Math.round(255 * Math.min(1, Math.max(0, far(middle.x + (i / (n - 1) - 0.5) * 2 * wide, middle.z + (j / (n - 1) - 0.5) * 2 * wide)) / 32)); });
  const shore = own(new THREE.DataTexture(field, n, n, THREE.RGFormat)); shore.magFilter = shore.minFilter = THREE.LinearFilter; shore.needsUpdate = true;
  const target = mirror ? own(new THREE.WebGLRenderTarget(512, 512, { type: THREE.HalfFloatType, samples: 0 })) : null, uniforms = { ...air.shared, uWaves: { value: waves(ctx.renderer, own) }, uShore: { value: shore }, uBox: { value: new THREE.Vector4(middle.x, middle.z, wide, 0) }, uTime: { value: 0 }, uHaze: { value: new THREE.Color(...HAZE) }, uMirror: { value: target?.texture || null }, uMirrorOn: { value: 0 }, uScreen: { value: new THREE.Vector2(1, 1) }, uWash: { value: Array.from({ length: 4 }, () => new THREE.Vector4()) } };
  const material = own(new THREE.ShaderMaterial({ uniforms, vertexShader: 'varying vec3 vAt; varying vec4 vOn; void main() { vec4 p = modelMatrix * vec4(position, 1.0); vAt = p.xyz; gl_Position = vOn = projectionMatrix * viewMatrix * p; }', fragmentShader: `varying vec3 vAt; varying vec4 vOn; uniform vec3 uSun; uniform sampler2D uWaves; uniform sampler2D uShore; uniform sampler2D uMirror; uniform float uMirrorOn; uniform vec4 uBox; uniform float uTime; uniform vec3 uHaze; uniform vec4 uWash[4]; uniform sampler2D lrGrain; ${SKY} ${LIGHT.replace(/texture\((lr[RGB]), u\)/g, 'textureLod($1, u, 0.0)')}
float sunHere(vec3 p) { vec3 q = (lrSunWay * vec4(p, 1.0)).xyz * 0.5 + 0.5; return any(lessThan(q, vec3(0.0))) || any(greaterThan(q, vec3(1.0))) ? 1.0 : texture(lrSunMap, vec3(q.xy, q.z - lrSunPx.z)); } // (one look is enough on moving water)
void main() {
  vec3 to = cameraPosition - vAt; float far = length(to); vec3 v = to / far; vec2 p = vAt.xz; float t = uTime;
  vec2 p1 = mat2(0.94, 0.34, -0.34, 0.94) * p, p2 = mat2(0.77, -0.64, 0.64, 0.77) * p; vec4 wind = texture2D(lrGrain, p * 0.0047 + vec2(0.0016, 0.0007) * t); float gust = wind.g * 0.65 + wind.b * 0.35; // patches of wind
  vec4 a = texture2D(uWaves, p / 10.3 + vec2(0.036, 0.025) * t) * 2.0 - 1.0, b = texture2D(uWaves, p1 / 27.0 + vec2(0.020, 0.013) * t) * 2.0 - 1.0, c = texture2D(uWaves, p2 / 93.0 + vec2(0.0068, 0.0047) * t) * 2.0 - 1.0, k = vec4(0.0); if (far < 110.0) k = (textureLod(uWaves, p1 / 3.3 + vec2(0.075, 0.045) * t, log2(1.0 + far * 0.12)) * 2.0 - 1.0) * smoothstep(110.0, 70.0, far); // (the smallest are not seen farther off)
  float windy = mix(0.55, 1.20, smoothstep(0.25, 0.8, gust)), calm = 1.0 / (1.0 + far * 0.004); vec2 bx = vec2(0.94 * b.x - 0.34 * b.y, 0.34 * b.x + 0.94 * b.y), bz = vec2(0.94 * b.z - 0.34 * b.w, 0.34 * b.z + 0.94 * b.w), cz = vec2(0.77 * c.z + 0.64 * c.w, -0.64 * c.z + 0.77 * c.w), kx = vec2(0.94 * k.x - 0.34 * k.y, 0.34 * k.x + 0.94 * k.y); vec2 s = (0.085 * kx + 0.110 * a.xy + 0.085 * a.zw + 0.080 * bx) * calm * windy + 0.070 * bz * sqrt(calm) + 0.045 * cz;
  float foam = 0.0; for (int i = 0; i < 4; i++) { vec2 q = p - uWash[i].xy; float r = length(q) + 1e-3, w = uWash[i].w, on = uWash[i].z; if (on > 0.0 && r < 3.2 * w) { float k = r / w, blow = on * exp(-(k - 1.0) * (k - 1.0) * 3.0), h1 = fract(t * 0.8), h2 = fract(t * 0.8 + 0.5), n = mix(textureLod(uWaves, q * (0.21 - 0.09 * h1) + 0.37 * float(i), 1.0).r, textureLod(uWaves, q * (0.21 - 0.09 * h2) + 0.61, 1.0).b, abs(2.0 * h1 - 1.0)); s += q / r * blow * (0.24 * sin(r * 4.0 - t * 15.0) + 0.5 * (n - 0.5)); foam += on * (smoothstep(0.62, 0.95, n + 0.30 * exp(-(k - 1.1) * (k - 1.1) * 9.0)) * smoothstep(2.6, 0.9, k) * smoothstep(0.15, 0.7, k)) * 0.6; } }
  vec3 n = normalize(vec3(-s.x, 1.0, -s.y)); vec2 g = (p - uBox.xy) / uBox.z * 0.5 + 0.5; vec2 near_ = mix(texture2D(uShore, clamp(g, 0.0, 1.0)).rg * 32.0, vec2(32.0), smoothstep(0.42, 0.5, max(abs(g.x - 0.5), abs(g.y - 0.5)))); float wall_ = near_.r, deep = near_.g;
  // what it mirrors: more the flatter one looks; far away the waves one cannot see any more tilt it up into the sky
  float rough = mix(0.004, 0.022, smoothstep(8.0, 420.0, far)) * windy, // (how much of the waves is smaller than a pixel)
     lit = sunHere(vAt), face = clamp(dot(n, v) + 1.1 * rough, 0.02, 1.0), f = 0.02 + 0.98 * pow(1.0 - face, 5.0) * (1.0 - 0.45 * smoothstep(60.0, 600.0, far)); vec3 r = reflect(-v, n); r.y = abs(r.y); vec3 up = skyAt(normalize(r + vec3(0.0, 0.03 + 3.0 * rough, 0.0)), 2.5) * vec3(0.86, 0.93, 1.0);
  if (uMirrorOn > 0.5) { vec2 q = vOn.xy / vOn.w * 0.5 + 0.5; vec4 m = texture2D(uMirror, vec2(1.0 - q.x, q.y) + s * vec2(0.16, 0.46) * min(1.0, 14.0 / far + 0.16)); up = mix(up, m.rgb / max(m.a, 1e-3), m.a); }
  // its own colour: deep blue, green where the sand comes up, the sand itself at the beach; and under the house, whose shaft stands open to the sea
  vec3 body = mix(vec3(0.0105, 0.078, 0.112), vec3(0.0150, 0.112, 0.142), clamp(0.5 + 0.5 * cz.x + 0.7 * (gust - 0.5), 0.0, 1.0)); float shoal = min(deep, 3.5 + 1.4 * wall_) + 2.0 * (gust - 0.5) + 0.6 * bz.x; body = mix(vec3(0.040, 0.200, 0.200), body, 1.0 - exp(-max(shoal - 0.3, 0.0) * 0.27)); float under = 0.0; body = mix(vec3(0.29, 0.285, 0.195), body, smoothstep(-0.2, 2.3, deep)); body = mix(body, vec3(0.010, 0.095, 0.130), under);
  float dim = 1.0; if (wall_ < 20.0) { float in_; vec3 round = lrLight(vAt + vec3(0.0, 1.0, 0.0), vec3(0.0, 1.0, 0.0), in_); dim = mix(1.0, clamp(dot(round, vec3(0.33)) / dot(lrSky(vec3(0.0, 1.0, 0.0)), vec3(0.33)), 0.0, 1.0), in_ * smoothstep(20.0, 14.0, wall_)); } float slope = dot(0.55 * a.xy * calm + 0.45 * bz + 0.3 * kx * calm, normalize(uSun.xz)); body *= (0.88 * dim + 0.68 * lit * (1.0 + 0.7 * slope));
  body += vec3(0.006, 0.050, 0.050) * lit * smoothstep(0.05, 0.9, a.z * 0.5 + b.z + 0.4) * pow(max(dot(-v.xz, normalize(uSun.xz)), 0.0), 2.0) * calm; // light through the crests when the sun is behind them
  if (deep < 8.0 && far < 120.0) { vec4 net = textureLod(uWaves, p / 17.0 + 0.020 * a.xy + vec2(0.012, -0.009) * t, log2(1.0 + far * 0.03)) * 2.0 - 1.0; body += vec3(0.10, 0.14, 0.10) * lit * pow(max(0.0, 1.0 - 1.5 * abs(net.x * 0.7 + b.y * 0.5)), 7.0) * smoothstep(8.0, 1.0, deep) * smoothstep(120.0, 15.0, far); }
  // the sun on it: near by single sparks, farther off one bright road
  vec3 h = normalize(v + uSun); float nh = max(dot(n, h), 1e-3), tan2 = (1.0 - nh * nh) / (nh * nh), wide_ = rough + 0.0016, glare = exp(-tan2 / wide_) / (3.14159 * wide_ * nh * nh * nh * nh), hv = 0.02 + 0.98 * pow(1.0 - max(dot(h, v), 0.0), 5.0); float sun = 2.5 * lit * hv * glare / (4.0 * max(face, 0.22));
  vec3 o = mix(body, up, clamp(f, 0.0, 1.0)) + vec3(1.0, 0.92, 0.78) * min(sun, mix(2.0, 0.80, smoothstep(30.0, 300.0, far)));
  if (deep < 9.0 || wall_ < 1.0) { // the surf: two or three thin lines that run in on the sand and break into lace
    float beach = smoothstep(7.0, 1.0, deep), lod = log2(1.0 + far * 0.10), wob = deep + 1.3 * (textureLod(lrGrain, p * 0.017, 0.0).g - 0.5) + 0.25 * a.x, run = fract(wob * 0.30 + t * 0.055), lace = textureLod(lrGrain, p * 0.19 + 0.03 * a.xy + vec2(0.01, 0.006) * t, lod).g * 0.55 + textureLod(lrGrain, p1 * 0.61 - vec2(0.012, 0.0) * t, lod + 1.7).g * 0.45, crest = smoothstep(0.80, 0.97, run) * smoothstep(1.0, 0.985, run), wash_ = smoothstep(0.55, 0.05, wob); foam = clamp(foam + smoothstep(9.0, 8.0, min(deep, 8.0 + wall_)) * smoothstep(0.36, 0.60, lace * (crest * beach * 1.25 + max(wash_, 0.9 * smoothstep(0.75, 0.25, wall_)) * 1.1)) * 0.9, 0.0, 0.92); }
  o = mix(o, vec3(0.78, 0.83, 0.86) * (0.42 * dim + 0.62 * lit), foam);
  float air_ = 1.0 - exp(-pow(far / 1400.0, 1.7)); if (air_ > 0.01) o = mix(o, mix(uHaze, skyAt(normalize(vec3(-v.x, 0.002, -v.z)), 3.0), 0.5) * 0.92, air_);
  gl_FragColor = vec4(o, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`.replace(...(ctx.lowTier ? [SMALL, SMALL.replace('110.0', '25.0')] : ['', ''])).replace(...(ctx.lowTier ? [COAST, COAST.replace('20.0', '-1.0')] : ['', ''])) }));
  const mesh = new THREE.Mesh(own(new THREE.CircleGeometry(2600, 64).rotateX(-Math.PI / 2)), material); mesh.position.set(middle.x, WATER, middle.z); mesh.renderOrder = 1; mesh.frustumCulled = false; scene.add(mesh);
  // the mirror picture: the scene once more from under the water, small; only what is in layer 1
  const eye = new THREE.PerspectiveCamera(), m = new THREE.Matrix4(), plane = new THREE.Plane(), clip = new THREE.Vector4(), q = new THREE.Vector4(), size = new THREE.Vector2(), up = new THREE.Vector3(); eye.layers.set(1); eye.matrixAutoUpdate = false; const flip = new THREE.Matrix4().makeScale(1, -1, 1).setPosition(0, 2 * WATER, 0), side = new THREE.Matrix4().makeScale(-1, 1, 1), colour = new THREE.Color();
  return { mesh, uniforms, wash: uniforms.uWash.value, mirror: target ? [eye, target] : null,
    reflect(renderer, camera, on = true) {
      camera.updateMatrixWorld(); const below = [[-1, -1], [1, -1], [-1, 1], [1, 1]].some(([x, y]) => up.set(x, y, 0.5).unproject(camera).sub(camera.position).y < 0); // (looking up the shaft one sees no water)
      uniforms.uMirrorOn.value = target && on && below && camera.position.y > WATER + 0.2 ? 1 : 0; if (!uniforms.uMirrorOn.value) return;
      renderer.getDrawingBufferSize(size); const w = Math.max(128, Math.round(size.x * 0.30)), h = Math.max(128, Math.round(size.y * 0.30)); if (target.width !== w || target.height !== h) target.setSize(w, h);
      // looking at the mirrored world, and left and right changed over, so that every face still looks outwards; the water reads the picture back the other way round
      camera.updateMatrixWorld(); eye.matrixWorldInverse.multiplyMatrices(camera.matrixWorldInverse, flip).premultiply(side); eye.matrixWorld.copy(eye.matrixWorldInverse).invert(); eye.projectionMatrix.copy(camera.projectionMatrix); eye.projectionMatrix.elements[8] *= -1; eye.position.setFromMatrixPosition(eye.matrixWorld);
      plane.set(up.set(0, 1, 0), -WATER + 0.05).applyMatrix4(eye.matrixWorldInverse); clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant); const e = eye.projectionMatrix.elements; q.set((Math.sign(clip.x) + e[8]) / e[0], (Math.sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); clip.multiplyScalar(2 / clip.dot(q)); e[2] = clip.x; e[6] = clip.y; e[10] = clip.z + 1; e[14] = clip.w; eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert(); eye.matrix.copy(eye.matrixWorld); eye.matrixWorldAutoUpdate = false;
      const was = { target: renderer.getRenderTarget(), shadow: renderer.shadowMap.autoUpdate, tone: renderer.toneMapping, alpha: renderer.getClearAlpha(), fog: scene.fog }; renderer.getClearColor(colour); renderer.shadowMap.autoUpdate = false; renderer.toneMapping = THREE.NoToneMapping; renderer.setRenderTarget(target); renderer.setClearColor(0, 0); renderer.clear(); seeing.uPlain.value = 1; renderer.render(scene, eye); seeing.uPlain.value = 0; renderer.setRenderTarget(was.target); renderer.setClearColor(colour, was.alpha); renderer.shadowMap.autoUpdate = was.shadow; renderer.toneMapping = was.tone; return true;
    } };
}
