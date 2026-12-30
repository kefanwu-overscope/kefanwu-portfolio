// Sun, sky and air of the racing games' landscape: one small table of the sky's light, worked out here from how air scatters sunlight,
// feeds the sky itself, the haze over the hills, the light in the shade and the shine on the road, so that they always agree.
// tools/studio-play-20270119/race-scenery.md
import * as THREE from 'three';

const RAD = Math.PI / 180, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const WIDE = 32, TALL = 48, GROUND = 6371e3, TOP = 6431e3, RAY = [5.802e-6, 13.558e-6, 33.1e-6], OZONE = [0.65e-6, 1.881e-6, 0.085e-6];

// What stands between a point `h` metres up and space, towards a way with sine `up`: Rayleigh, Mie and ozone, in metres of sea level air.
function veil(h, up, steps = 10) {
  const r = GROUND + h, b = r * up, long = -b + Math.sqrt(Math.max(0, b * b + TOP * TOP - r * r)), out = [0, 0, 0]; if (b < 0 && r * r - b * b < GROUND * GROUND) return null; let last = 0;
  for (let k = 1; k <= steps; k++) { const t = long * (k / steps) ** 2, m = (t + last) / 2, d = t - last, y = Math.sqrt(r * r + m * m + 2 * m * b) - GROUND; last = t; out[0] += Math.exp(-y / 8000) * d; out[1] += Math.exp(-y / 1200) * d; out[2] += Math.max(0, 1 - Math.abs(y - 25000) / 15000) * d; } return out; }
const passed = (v, mie) => v ? [0, 1, 2].map((c) => Math.exp(-(RAY[c] * v[0] + 1.11 * mie * v[1] + OZONE[c] * v[2]))) : [0, 0, 0];

// The sky seen from the ground as WIDE x TALL colours: across from the sun's side to the side away from it, up from the horizon (sine, by its root).
export function skyTable(elevation, { mie = 5.5e-6, power = 21, tint = [1, 1, 1] } = {}) {
  const sun = Math.sin(elevation * RAD), flat = Math.cos(elevation * RAD), data = new Float32Array(WIDE * TALL * 4), N = 22;
  for (let j = 0; j < TALL; j++) { const up = Math.max(0.0012, (j / (TALL - 1)) ** 2), level = Math.sqrt(1 - up * up), b = GROUND * up, long = -b + Math.sqrt(b * b + TOP * TOP - GROUND * GROUND), steps = []; let last = 0; const so = [0, 0, 0];
    for (let k = 1; k <= N; k++) { const t = long * (k / N) ** 2.2, m = (t + last) / 2, d = t - last; last = t; const y = Math.sqrt(GROUND * GROUND + m * m + 2 * m * b) - GROUND, dr = Math.exp(-y / 8000) * d, dm = Math.exp(-y / 1200) * d, dz = Math.max(0, 1 - Math.abs(y - 25000) / 15000) * d; so[0] += dr / 2; so[1] += dm / 2; so[2] += dz / 2; const near = [0, 1, 2].map((c) => Math.exp(-(RAY[c] * so[0] + 1.11 * mie * so[1] + OZONE[c] * so[2]))); so[0] += dr / 2; so[1] += dm / 2; so[2] += dz / 2; const lit = passed(veil(Math.max(0, y), sun, 6), mie); steps.push([dr, dm, near, lit, Math.exp(-y / 9000)]); }
    for (let i = 0; i < WIDE; i++) { const cos = level * flat * Math.cos(Math.PI * i / (WIDE - 1)) + up * sun, ray = 0.0596831 * (1 + cos * cos), g = 0.74, dust = 0.1193662 * (1 - g * g) * (1 + cos * cos) / ((2 + g * g) * Math.pow(1 + g * g - 2 * g * cos, 1.5)), at = 4 * (j * WIDE + i);
      for (let c = 0; c < 3; c++) { let sum = 0; for (const [dr, dm, near, lit, dense] of steps) { const many = 0.0796 * (0.30 + 0.70 * lit[c]) * 0.95 * dense; sum += near[c] * (lit[c] * (RAY[c] * dr * ray + mie * dm * dust) + many * (RAY[c] * dr + mie * dm) * 0.62); } data[at + c] = sum * power * tint[c]; } data[at + 3] = 1; } }
  const direct = passed(veil(0, sun, 24), mie).map((v) => v * power); return { data, direct };
}

// GLSL every material of the landscape shares.
export const AIR = `
uniform sampler2D uSky; uniform vec3 uSunWay; uniform vec3 uSunLight; uniform vec4 uAir; uniform vec3 uFill[4]; uniform sampler2D uShade; uniform vec4 uShadeBox; uniform highp sampler2DShadow uCarShade; uniform mat4 uCarWay; uniform vec4 uCarSize; uniform vec4 uCars[6]; uniform vec4 uTyres[4]; uniform vec4 uCarsMany;
vec3 skyAt(vec3 d) { vec2 h = d.xz / max(1e-4, length(d.xz)), s = uSunWay.xz / length(uSunWay.xz); float u = acos(clamp(dot(h, s), -1.0, 1.0)) * 0.3183099; return texture2D(uSky, vec2((u * ${WIDE - 1}.0 + 0.5) / ${WIDE}.0, (sqrt(clamp(d.y, 0.0, 1.0)) * ${TALL - 1}.0 + 0.5) / ${TALL}.0)).rgb; }
// light that comes from everywhere but the sun, onto a face that looks along n
vec3 fillAt(vec3 n) { return max(vec3(0.0), uFill[0] + uFill[1] * n.x + uFill[2] * n.y + uFill[3] * n.z); }
// what the air does on the way to the eye
vec3 through(vec3 c, vec3 P) { vec3 v = P - cameraPosition; float d = length(v); v /= max(d, 1e-3); float mid = max(0.0, 0.5 * (P.y + cameraPosition.y)); float od = uAir.x * d * exp(-mid * uAir.y); vec3 T = exp(-od * vec3(0.72, 1.0, 1.42)); float g = max(0.0, dot(v, uSunWay)); vec3 air = skyAt(vec3(v.x, 0.035, v.z)) * uAir.w * mix(vec3(0.66, 0.82, 1.04), vec3(1.0), smoothstep(0.35, 0.95, g)) /* (away from the sun the far hills are blue and darker than the sky) */ + uSunLight * vec3(1.05, 0.92, 0.70) * uAir.z * pow(g, 9.0); return c * T + air * (1.0 - T); }
// the sun on the ground: r with everything standing seen against it, g the open sky, b the same a metre up
vec4 shadeAt(vec2 p) { vec2 q = (p - uShadeBox.xy) * uShadeBox.zw; vec2 e = min(q, 1.0 - q); float in_ = smoothstep(0.0, 0.02, min(e.x, e.y)); return mix(vec4(1.0), texture2D(uShade, q), in_); }
float soften(float d, float w) { return clamp(0.5 + d / w, 0.0, 1.0); }
// the shade the other cars throw where the live shadow does not reach: their outline at five heights, moved along the light
float slab(vec2 q, float wide, float long_, float at_, float w) { return soften(wide - abs(q.x), w) * soften(long_ - abs(q.y - at_), w); }
float othersSun(vec2 P) { float s = 1.0; int many = int(uCarsMany.x); vec2 way = uSunWay.xz / max(uSunWay.y, 0.15);
	for (int k = 1; k < 6; k++) { if (k >= many) break; vec4 car = uCars[k]; vec2 d = P - car.xy; if (dot(d, d) > 24.0) continue; vec2 q = vec2(d.x * car.w - d.y * car.z, d.x * car.z + d.y * car.w), m = vec2(way.x * car.w - way.y * car.z, way.x * car.z + way.y * car.w);
		float o = max(slab(q + m * 0.10, 0.66, 1.25, 0.0, 0.22), slab(q + m * 0.32, 0.66, 1.05, -0.05, 0.26)); o = max(o, max(slab(q + m * 0.50, 0.30, 0.66, -0.22, 0.28), slab(q + m * 0.72, 0.20, 0.30, -0.25, 0.30) * 0.85)); o = max(o, slab(q + m * 0.95, 0.52, 0.20, -1.12, 0.28) * 0.9); s *= 1.0 - 0.94 * o; } return s; }
float carSun(vec3 P) { if (uCarSize.x < 0.5) return othersSun(P.xz); vec4 q = uCarWay * vec4(P, 1.0); vec3 c = q.xyz / q.w; vec2 rim = abs(c.xy - 0.5); float m = max(rim.x, rim.y); if (m > 0.5 || c.z > 1.0) return othersSun(P.xz); c.z -= uCarSize.z; float s = 0.0; vec2 t = vec2(uCarSize.y);
	s += texture(uCarShade, c) * 2.0; s += texture(uCarShade, c + vec3(t.x, 0.0, 0.0)) + texture(uCarShade, c - vec3(t.x, 0.0, 0.0)) + texture(uCarShade, c + vec3(0.0, t.y, 0.0)) + texture(uCarShade, c - vec3(0.0, t.y, 0.0)); s += 0.5 * (texture(uCarShade, c + vec3(t, 0.0)) + texture(uCarShade, c - vec3(t, 0.0)) + texture(uCarShade, c + vec3(t.x, -t.y, 0.0)) + texture(uCarShade, c + vec3(-t.x, t.y, 0.0))); float edge_ = smoothstep(0.42, 0.5, m); return edge_ > 0.0 ? mix(s / 8.0, othersSun(P.xz), edge_) : s / 8.0; }
// how much of the sky the cars leave to the ground under them: x for the sky, y for the sun that slips under
float underCars(vec2 P) { float open_ = 1.0; int many = int(uCarsMany.x);
	for (int k = 0; k < 6; k++) { if (k >= many) break; vec4 car = uCars[k]; vec2 d = P - car.xy; if (dot(d, d) > 7.5) continue; vec2 q = vec2(d.x * car.w - d.y * car.z, d.x * car.z + d.y * car.w); float body = soften(0.62 - abs(q.x), 0.46) * soften(0.98 - abs(q.y + 0.10), 0.60), nose = soften(0.28 - abs(q.x), 0.5) * soften(0.62 - abs(q.y - 1.15), 0.7), tail = soften(0.46 - abs(q.x), 0.55) * soften(0.34 - abs(q.y + 1.15), 0.5); float o = (1.0 - 0.84 * body) * (1.0 - 0.5 * nose) * (1.0 - 0.45 * tail);
		if (k == 0) for (int j = 0; j < 4; j++) { vec2 e = P - uTyres[j].xy, f = vec2(e.x * car.w - e.y * car.z, e.x * car.z + e.y * car.w); o *= 1.0 - 0.90 * exp(-pow(abs(f.x) / 0.135, 3.0) - f.y * f.y / 0.020); o *= 1.0 - 0.32 * exp(-dot(f, f) / 0.075); }
		else for (int j = 0; j < 4; j++) { vec2 f = vec2(abs(q.x) - 0.63, abs(q.y) - 0.77); o *= 1.0 - 0.80 * exp(-pow(abs(f.x) / 0.135, 3.0) - f.y * f.y / 0.022); break; }
		open_ *= o; } return open_; }`;
// Leaves, blades and people decide with their alpha how many samples of a pixel they cover. The frame's own alpha must stay whole all the
// same, or the page behind the canvas shines through every edge.
export const COVER = { alphaToCoverage: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
export const OUT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';

const DOME = { vertexShader: 'varying vec3 vWay; void main() { vWay = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; }',
  fragmentShader: `varying vec3 vWay; uniform sampler2D uClouds; uniform vec4 uCloud; uniform float uDisc; uniform vec3 uLand, uTone;${AIR}
void main() { vec3 d = normalize(vWay); vec3 c = skyAt(vec3(d.x, max(d.y, 0.0), d.z)); float g = max(0.0, dot(d, uSunWay));
	c *= mix(vec3(1.0), uTone, smoothstep(0.03, 0.42, d.y)); c += uSunLight * vec3(0.96, 0.87, 0.48) * (0.046 * pow(g, 60.0) + 0.022 * pow(g, 9.0)) * smoothstep(-0.02, 0.05, d.y); c /= 1.0 + 1.05 * max(0.0, dot(c, vec3(0.3, 0.6, 0.1)) - 0.50); c.g = max(c.g, mix(c.r, c.b, 0.33)); // (the air round a low sun is pale gold, not a white hole; and between the gold and the blue there is no lilac)
	float el = asin(clamp(d.y, -1.0, 1.0)) * 0.6366198, a = 0.36, b = 0.64, t = (-a + sqrt(a * a + 4.0 * b * max(el, 0.0))) / (2.0 * b); float az = atan(d.x, d.z) - atan(uSunWay.x, uSunWay.z) + uCloud.x; vec2 q = vec2(az * 0.15915494 + 0.5, t);
	vec2 dx = dFdx(q), dy = dFdy(q); dx.x -= floor(dx.x + 0.5); dy.x -= floor(dy.x + 0.5); vec4 k = textureGrad(uClouds, q, dx, dy); float off = sqrt(max(0.0, 2.0 - 2.0 * g)), disc = 1.0 - smoothstep(0.0050, 0.0085, off); // (the sun's own disc, and the glare the eye sees round it)
	c += uSunLight * uDisc * (6.0 * disc + 0.85 * exp(-off / 0.013) + 0.11 * exp(-off / 0.055)) * (1.0 - k.a);
	vec3 cloud = k.rgb * uCloud.y; float body_ = smoothstep(0.15, 0.80, dot(cloud, vec3(0.3, 0.6, 0.1)) / max(dot(uSunLight, vec3(0.3, 0.6, 0.1)) * 0.3183, 1e-3)); cloud *= mix(vec3(0.78, 0.81, 0.87), vec3(1.22, 1.14, 1.04), body_); cloud += uSunLight * vec3(1.0, 0.80, 0.50) * 0.16 * pow(g, 20.0) * (1.0 - k.a); float low = exp(-max(d.y, 0.0) * 26.0); c = mix(c, mix(cloud, c, 0.72 * low), k.a * uCloud.z);
	if (d.y < 0.0) c = mix(c, uLand, smoothstep(0.0, -0.05, d.y));
	c *= 1.0 + (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) * 0.012; gl_FragColor = vec4(c, 1.0);${OUT}}` };

// look: { sun: { elevation, azimuth }, ... }: degrees; azimuth from +Z towards +X. clouds: the picture (its middle column is the sun's side).
export function createAir({ renderer, look, clouds, blank, simple = false }) {
  const owned = [], keep = (o) => { owned.push(o); return o; }, { elevation, azimuth } = look.sun, a = azimuth * RAD, e = elevation * RAD, way = new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)), { data, direct } = skyTable(elevation, look.sky);
  const half = new Uint16Array(data.length); for (let k = 0; k < data.length; k++) half[k] = THREE.DataUtils.toHalfFloat(clamp(data[k], 0, 60000)); const table = keep(new THREE.DataTexture(half, WIDE, TALL, THREE.RGBAFormat, THREE.HalfFloatType)); table.magFilter = table.minFilter = THREE.LinearFilter; table.needsUpdate = true;
  // the light of the whole sky and of the sunlit land below, as one number for every way a face can look
  const light = new THREE.Color(...direct.map((v, c) => v * look.sun.tint[c] * look.sun.strength)), fill = [0, 1, 2, 3].map(() => new THREE.Vector3()), below = look.ground, flatSun = Math.sin(e); { const L0 = [0, 0, 0], L1 = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], nA = 32, nE = 24; let upLight = [0, 0, 0]; const add = (d, L, w) => { for (let c = 0; c < 3; c++) { L0[c] += L[c] * w; for (let k = 0; k < 3; k++) L1[k][c] += L[c] * d[k] * w; } };
    for (let j = 0; j < nE; j++) { const up = (j + 0.5) / nE, level = Math.sqrt(1 - up * up), row = Math.round(Math.sqrt(up) * (TALL - 1)); for (let i = 0; i < nA; i++) { const q = (i + 0.5) / nA * 2 * Math.PI, col = Math.round((q > Math.PI ? 2 * Math.PI - q : q) / Math.PI * (WIDE - 1)), at = 4 * (row * WIDE + col), L = [data[at], data[at + 1], data[at + 2]], w = 2 * Math.PI / nA / nE; add([Math.sin(a + q) * level, up, Math.cos(a + q) * level], L, w); for (let c = 0; c < 3; c++) upLight[c] += L[c] * up * w; } }
    const land = [0, 1, 2].map((c) => below[c] * (light.toArray()[c] * flatSun + upLight[c]) / Math.PI); for (let j = 0; j < nE; j++) { const up = -(j + 0.5) / nE, level = Math.sqrt(1 - up * up); for (let i = 0; i < nA; i++) { const q = (i + 0.5) / nA * 2 * Math.PI; add([Math.sin(q) * level, up, Math.cos(q) * level], land, 2 * Math.PI / nA / nE); } }
    fill[0].set(...L0.map((v) => v / 4 * look.fill)); L1.forEach((l, k) => fill[k + 1].set(...l.map((v) => v / 2 * look.fill))); for (const f of fill) { const g = 0.3 * f.x + 0.6 * f.y + 0.1 * f.z; f.lerp(new THREE.Vector3(g, g, g), look.calm ?? 0.42); } fill.land = land; }
  const empty = keep(new THREE.DepthTexture(1, 1)); empty.compareFunction = THREE.LessEqualCompare;
  const uniforms = { uSky: { value: table }, uSunWay: { value: way }, uSunLight: { value: light }, uAir: { value: new THREE.Vector4(...look.air) }, uFill: { value: fill }, uShade: { value: blank }, uShadeBox: { value: new THREE.Vector4(0, 0, 0, 0) }, uCarShade: { value: empty }, uCarWay: { value: new THREE.Matrix4() }, uCarSize: { value: new THREE.Vector4(0, 0, 0, 0) }, uCars: { value: Array.from({ length: 6 }, () => new THREE.Vector4(1e6, 1e6, 0, 1)) }, uTyres: { value: Array.from({ length: 4 }, () => new THREE.Vector4(1e6, 1e6, 0, 0)) }, uCarsMany: { value: new THREE.Vector4(0, 0, 0, 0) } };
  const dome = (disc, gain = 1) => keep(new THREE.ShaderMaterial({ ...DOME, uniforms: { ...uniforms, uClouds: { value: clouds }, uCloud: { value: new THREE.Vector4(0, look.clouds * gain, 1, 0) }, uDisc: { value: disc }, uLand: { value: new THREE.Color(...fill.land) }, uTone: { value: new THREE.Vector3(...look.deep) } }, side: THREE.BackSide, depthWrite: false }));
  const sky = new THREE.Mesh(keep(new THREE.BoxGeometry(10, 10, 10)), dome(1)); sky.frustumCulled = false; sky.renderOrder = -10; sky.name = 'scenery-sky';
  // what the car mirrors: the same sky without the sun's disc (the key light is the sun), over the sunlit land
  const room = new THREE.Scene(); room.add(new THREE.Mesh(sky.geometry, dome(0))); const maker = new THREE.PMREMGenerator(renderer), lit = keep(maker.fromScene(room, 0, 0.1, 100, { size: simple ? 128 : 256 })); maker.dispose();
  // the sun as a light of three.js, for the car and everything else a game adds; its shadow travels with the car
  const grey = 0.3 * light.r + 0.6 * light.g + 0.1 * light.b, key = new THREE.DirectionalLight(light.clone().lerp(new THREE.Color(grey, grey, grey), look.sun.cool ?? 0.45), 1), reach = look.reach || 8, texels = simple ? 1024 : 2048; key.castShadow = true; key.shadow.mapSize.set(texels, texels); Object.assign(key.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 2, far: 60 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.name = 'scenery-sun';
  const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), way).normalize(), up = new THREE.Vector3().crossVectors(way, right), at = new THREE.Vector3(), grid = 2 * reach / texels;
  function follow(x, y, z) { const p = at.set(x, y, z), u = Math.round(p.dot(right) / grid) * grid, v = Math.round(p.dot(up) / grid) * grid, w = p.dot(way); key.target.position.set(0, 0, 0).addScaledVector(right, u).addScaledVector(up, v).addScaledVector(way, w); key.position.copy(key.target.position).addScaledVector(way, 30); key.updateMatrixWorld(); key.target.updateMatrixWorld(); }
  // (three.js makes the shadow's picture while it draws the first time; the landscape reads the very same one)
  function link() { const map = key.shadow.map; if (map?.depthTexture && uniforms.uCarShade.value !== map.depthTexture) { uniforms.uCarShade.value = map.depthTexture; uniforms.uCarSize.value.set(1, 1.25 / texels, 0.0006, 0); } uniforms.uCarWay.value.copy(key.shadow.matrix); }
  return { uniforms, sky, key, way, light, fill, table, environment: { texture: lit.texture }, follow, link, reach, dispose() { key.shadow.dispose(); for (const o of owned) o.dispose(); } };
}
