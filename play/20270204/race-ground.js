// The ground of the race pair: worn asphalt whose stones, cracks and stains are drawn once by the graphics card into two repeating
// pictures, with seams, faded parking lines, the start line and the darkness under the car added where each point is shaded.
import * as THREE from 'three';
import { smoothShadows } from './race-material.js';

const NOISE = `
float hs(vec2 p, float s) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973) + s * 0.137); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 hv(vec2 p, float s) { return vec2(hs(p, s), hs(p + 57.3, s + 3.1)); }
float vn(vec2 p, float n, float s) { vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); return mix(mix(hs(mod(i, n), s), hs(mod(i + vec2(1.0, 0.0), n), s), f.x), mix(hs(mod(i + vec2(0.0, 1.0), n), s), hs(mod(i + 1.0, n), s), f.x), f.y); }
float fb(vec2 uv, float n, float s) { return 0.5 * vn(uv * n, n, s) + 0.27 * vn(uv * n * 2.0, n * 2.0, s + 1.0) + 0.15 * vn(uv * n * 4.0, n * 4.0, s + 2.0) + 0.08 * vn(uv * n * 8.0, n * 8.0, s + 3.0); }
// cells: x: nearest, y: how far inside its own cell, z: a number of its own
vec3 cells(vec2 uv, float n, float s, float loose) { vec2 p = uv * n, i = floor(p), f = p - i; float a = 9.0, b = 9.0, id = 0.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(float(x), float(y)), g = mod(i + o, n), c = o + 0.5 + loose * (hv(g, s) - 0.5) - f; float d = dot(c, c); if (d < a) { b = a; a = d; id = hs(g, s + 9.0); } else if (d < b) b = d; } return vec3(sqrt(a), sqrt(b) - sqrt(a), id); }`;
const FULL = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
// red: tone, green: height, blue: roughness
const STONES = `varying vec2 vUv; ${NOISE}
void main() {
	vec2 w = vUv + 0.0016 * (vec2(vn(vUv * 96.0, 96.0, 4.0), vn(vUv * 96.0, 96.0, 5.0)) - 0.5);
	vec3 a = cells(w, 118.0, 1.0, 0.95), b = cells(w + 0.37, 236.0, 2.0, 0.95), c = cells(w + 0.11, 420.0, 3.0, 0.9);
	float worn = fb(vUv, 6.0, 20.0), big = step(0.42, a.z), mid = step(0.30, b.z);
	float ha = big * smoothstep(0.05, 0.30, a.y) * (0.75 + 0.25 * a.z), hb = mid * smoothstep(0.06, 0.34, b.y) * (0.52 + 0.22 * b.z), hc = smoothstep(0.05, 0.4, c.y) * 0.34;
	float h = max(ha, max(hb, hc)), id = ha >= max(hb, hc) ? a.z : hb >= hc ? b.z : c.z, own = fract(id * 17.13);
	float stone = smoothstep(0.30, 0.62, h), tone = mix(0.16, mix(0.24, 0.62, own * own) + 0.20 * step(0.93, own), stone * (0.55 + 0.45 * worn)); tone *= 0.86 + 0.28 * vn(vUv * 512.0, 512.0, 8.0);
	float sand = vn(vUv * 700.0, 700.0, 6.0); h = mix(h, h * 0.86 + 0.14 * sand, 0.8);
	gl_FragColor = vec4(clamp(tone, 0.0, 1.0), h, mix(0.93, 0.70, stone * own), 1.0);
}`;
const TILTS = `varying vec2 vUv; uniform sampler2D uMap; uniform float uPixel;
void main() { vec4 m = texture2D(uMap, vUv); float x = texture2D(uMap, vUv + vec2(uPixel, 0.0)).g - texture2D(uMap, vUv - vec2(uPixel, 0.0)).g, y = texture2D(uMap, vUv + vec2(0.0, uPixel)).g - texture2D(uMap, vUv - vec2(0.0, uPixel)).g; gl_FragColor = vec4(0.5 - 0.5 * clamp(x * 1.6, -1.0, 1.0), 0.5 - 0.5 * clamp(y * 1.6, -1.0, 1.0), m.r, m.b); }`;
// red: sealed cracks, green: drips and stains, blue: broad tone, alpha: how much of the paint is left
const WEAR = `varying vec2 vUv; ${NOISE}
void main() {
	vec2 w = vUv + 0.020 * (vec2(fb(vUv, 9.0, 31.0), fb(vUv, 9.0, 41.0)) - 0.5) + 0.004 * (vec2(vn(vUv * 90.0, 90.0, 33.0), vn(vUv * 90.0, 90.0, 34.0)) - 0.5);
	vec3 c = cells(w, 5.0, 12.0, 0.8), fine = cells(w * 1.0 + 0.21, 17.0, 14.0, 0.85); float some = smoothstep(0.50, 0.56, fb(vUv, 3.0, 50.0)), hair = smoothstep(0.52, 0.60, fb(vUv, 5.0, 60.0));
	float crack = (1.0 - smoothstep(0.010, 0.020, c.y)) * some, thin = (1.0 - smoothstep(0.004, 0.022, fine.y)) * hair * 0.55;
	float spots = 0.0; for (int k = 0; k < 3; k++) { vec3 s = cells(vUv + float(k) * 0.313, 11.0 + 6.0 * float(k), 70.0 + float(k), 0.9); spots = max(spots, step(0.80, s.z) * (1.0 - smoothstep(0.06 + 0.10 * fract(s.z * 31.0), 0.30, s.x + 0.12 * vn(vUv * 60.0, 60.0, 77.0))) * (0.35 + 0.65 * fract(s.z * 7.7))); }
	gl_FragColor = vec4(max(crack, thin), spots, fb(vUv, 4.0, 80.0), smoothstep(0.30, 0.62, fb(vUv, 24.0, 90.0)) * (0.55 + 0.45 * vn(vUv * 380.0, 380.0, 95.0)));
}`;

export function bakeGround(renderer, size = 2048) {
  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; scene.add(quad);
  const before = renderer.getRenderTarget(), tone = renderer.toneMapping, auto = renderer.autoClear, shadow = renderer.shadowMap.autoUpdate; renderer.toneMapping = THREE.NoToneMapping; renderer.shadowMap.autoUpdate = false;
  const target = (n, mips) => { const t = new THREE.WebGLRenderTarget(n, n, { depthBuffer: false, generateMipmaps: mips, minFilter: mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, colorSpace: THREE.NoColorSpace }); t.texture.anisotropy = mips ? Math.min(16, renderer.capabilities.getMaxAnisotropy()) : 1; return t; };
  const draw = (fragmentShader, uniforms, t) => { const m = new THREE.ShaderMaterial({ vertexShader: FULL, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false }); quad.material = m; renderer.setRenderTarget(t); renderer.render(scene, camera); m.dispose(); };
  const rough = target(size, false), stones = target(size, true), wear = target(Math.min(1024, size), true); draw(STONES, {}, rough); draw(TILTS, { uMap: { value: rough.texture }, uPixel: { value: 1 / size } }, stones); draw(WEAR, {}, wear);
  renderer.setRenderTarget(before); renderer.toneMapping = tone; renderer.autoClear = auto; renderer.shadowMap.autoUpdate = shadow; rough.dispose(); quad.geometry.dispose();
  return { stones: stones.texture, wear: wear.texture, dispose() { stones.dispose(); wear.dispose(); } };
}

// gates: painted lines across the road, at most four: { x, z, heading, width }.
// extra: a course's own paint and surface: { key, uniforms, head, color, glow }: GLSL before main, after the ground's colour (P, px, w, s, n1, ground, r, gSlope), and light of its own (added to totalEmissiveRadiance).
// pools: what the tall lamps put on the ground, drawn once: { texture (1 = 4 units of light), box: [x, z, 1 / width, 1 / depth], tint }.
export function createGround({ maps, noise, size = 1500, centre = [0, 0], gates = [], pools, simple = false, extra = null } = {}) {
  const lines = Array.from({ length: 4 }, (unused, k) => { const g = gates[k]; return g ? new THREE.Vector4(g.x, g.z, g.heading, g.width / 2) : new THREE.Vector4(0, 0, 0, 0); });
  const uniforms = { uStones: { value: maps.stones }, uWear: { value: maps.wear }, uNoise: { value: noise }, uGate: { value: lines }, uCar: { value: new THREE.Vector4(0, 0, 0, 1) }, uTyre: { value: Array.from({ length: 4 }, () => new THREE.Vector3(0, 0, 0)) }, uUnder: { value: 0 }, uPools: { value: pools.texture }, uPoolBox: { value: new THREE.Vector4(...pools.box) }, uLamp: { value: new THREE.Color(...pools.tint).multiplyScalar(4) } };
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 }); m.name = 'race-ground';
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms, extra?.uniforms); shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGround;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGround = (modelMatrix * vec4(position, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <shadowmap_pars_fragment>', smoothShadows(simple)).replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('( NUM_SPOT_LIGHTS > 0 )', '( 0 > 1 )')).replace('#include <common>', `#include <common>
varying vec3 vGround; uniform sampler2D uStones; uniform sampler2D uWear; uniform sampler2D uNoise; uniform vec4 uGate[4]; uniform vec4 uCar; uniform vec3 uTyre[4]; uniform float uUnder; uniform sampler2D uPools; uniform vec4 uPoolBox; uniform vec3 uLamp;
vec2 gSlope; float gRough; float gUnder; float gTar;
float soft(float d, float w) { return clamp(0.5 + d / w, 0.0, 1.0); }
float band(float d, float half_, float px) { return clamp((half_ - abs(d)) / px + 0.5, 0.0, 1.0) * min(1.0, 2.0 * half_ / px); }${extra?.head || ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
vec2 P = vGround.xz; float away = length(vViewPosition), px = max(length(vec2(length(dFdx(P)), length(dFdy(P)))) * 0.75, 0.0015);
vec4 n1 = texture2D(uNoise, P / 61.0), n2 = texture2D(uNoise, P / 13.7 + 0.31);
vec4 s = texture2D(uStones, P / 1.06);${simple ? '' : `
vec2 R = mat2(0.809, 0.588, -0.588, 0.809) * P; vec4 s2 = texture2D(uStones, R / 1.37 + 0.4); float pick = smoothstep(0.40, 0.60, n2.r); vec2 t2 = mat2(0.809, -0.588, 0.588, 0.809) * (s2.xy * 2.0 - 1.0);`}
vec4 w = texture2D(uWear, P / 17.0), wide = texture2D(uWear, P.yx / 71.0 + 0.2);
gSlope = s.xy * 2.0 - 1.0; float tone = s.z, r = s.w;${simple ? '' : ' gSlope = mix(gSlope, t2, pick); tone = mix(tone, s2.z, pick); r = mix(r, s2.w, pick);'}
float lane = 3.9, joint = P.y + 0.16 * (texture2D(uNoise, vec2(P.x / 23.0, 0.37)).r - 0.5); float at = abs(fract(joint / lane + 0.5) - 0.5) * lane, seam = floor(joint / lane + 0.5); float wob = texture2D(uNoise, P / vec2(1.7, 0.9)).g;
float strip = floor(joint / lane), stripTone = fract(sin(strip * 12.9898) * 43758.5453);
gTar = max(w.r, (1.0 - smoothstep(0.012 + 0.016 * wob, 0.020 + 0.016 * wob + px, at)) * smoothstep(0.42, 0.50, texture2D(uNoise, vec2(P.x / 47.0 + 0.618 * seam, 0.5)).r) * 0.8);
float broad = 0.62 + 0.34 * n1.r + 0.24 * n2.g + 0.26 * (wide.b - 0.4); broad *= 0.90 + 0.18 * stripTone;
vec3 ground = mix(vec3(0.030, 0.030, 0.0315), vec3(0.215, 0.208, 0.198), tone) * broad; ground = mix(ground, ground * vec3(0.52, 0.51, 0.50), 0.85 * w.g); ground = mix(ground, vec3(0.0165, 0.0165, 0.0172), 0.88 * gTar); r = mix(r, 0.72, 0.8 * gTar); r = mix(r, 0.66, 0.5 * w.g); gSlope *= 1.0 - 0.85 * gTar;
// parking lines from another life of this place: rows of stalls, mostly gone
{ vec2 q = P + vec2(3.0, 9.0); float row = abs(mod(q.y, 18.3) - 9.15), stall = abs(fract(q.x / 2.75) - 0.5) * 2.75; float old = max(band(stall - 1.375 + 1.375, 0.05, px) * step(row, 5.5), band(row - 0.0, 0.05, px)); old *= smoothstep(0.42, 0.62, texture2D(uNoise, P / 83.0 + 0.6).r) * smoothstep(0.30, 0.95, w.a) * 0.42; ground = mix(ground, vec3(0.42, 0.415, 0.39), old); r = mix(r, 0.72, old); gSlope *= 1.0 - 0.4 * old; }
for (int k = 0; k < 4; k++) { vec4 g = uGate[k]; if (g.w <= 0.0) continue; vec2 d = P - g.xy; float c = cos(g.z), q = sin(g.z), along = d.x * q + d.y * c, side = d.x * c - d.y * q; float line = band(along, 0.05, px) * step(abs(side), g.w) * (0.42 + 0.5 * smoothstep(0.0, 0.6, w.a + 0.25 * s.z)); ground = mix(ground, vec3(0.60, 0.60, 0.585), line); r = mix(r, 0.62, line); gSlope *= 1.0 - 0.45 * line; }${extra?.color || ''}
gRough = r; gSlope *= 0.46;
// what the car keeps off the ground below it
gUnder = 1.0; if (uUnder > 0.0) { vec2 d = P - uCar.xy; vec2 q = vec2(d.x * uCar.w - d.y * uCar.z, d.x * uCar.z + d.y * uCar.w); if (dot(q, q) < 9.0) { float body = soft(0.60 - abs(q.x), 0.42) * soft(0.86 - abs(q.y + 0.10), 0.55), nose = soft(0.25 - abs(q.x), 0.5) * soft(0.62 - abs(q.y - 0.95), 0.6), tail = soft(0.44 - abs(q.x), 0.55) * soft(0.30 - abs(q.y + 1.0), 0.5); gUnder = (1.0 - 0.86 * body) * (1.0 - 0.45 * nose) * (1.0 - 0.45 * tail); for (int k = 0; k < 4; k++) { vec2 e = P - uTyre[k].xy; vec2 f = vec2(e.x * uCar.w - e.y * uCar.z, e.x * uCar.z + e.y * uCar.w); gUnder *= 1.0 - 0.88 * exp(-pow(abs(f.x) / 0.135, 3.0) - f.y * f.y / 0.020); gUnder *= 1.0 - 0.30 * exp(-dot(f, f) / 0.075); } } gUnder = mix(1.0, gUnder, uUnder); }
diffuseColor.rgb *= ground;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${extra?.glow || ''}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(gRough, 0.2, 1.0);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ vec3 nx = normalize((viewMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xyz), nz = normalize((viewMatrix * vec4(0.0, 0.0, 1.0, 0.0)).xyz); normal = normalize(normal + (nx * gSlope.x + nz * gSlope.y)); }')
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectDiffuse *= gUnder; reflectedLight.indirectSpecular *= gUnder * (0.55 + 0.45 * s.z); reflectedLight.directDiffuse *= mix(1.0, gUnder, 0.72); reflectedLight.directSpecular *= gUnder;\n{ float near = 1.0 - smoothstep(8.0, 46.0, distance(P, uCar.xy)); near = 0.10 + 0.90 * near * near; reflectedLight.directDiffuse *= near; reflectedLight.directSpecular *= near; vec2 q = (P - uPoolBox.xy) * uPoolBox.zw; float lit = q.x > 0.0 && q.x < 1.0 && q.y > 0.0 && q.y < 1.0 ? texture2D(uPools, q).r : 0.0; reflectedLight.directDiffuse += uLamp * lit * diffuseColor.rgb * RECIPROCAL_PI * mix(1.0, gUnder, 0.55) * (1.0 + 0.5 * gSlope.x); }');
  };
  m.customProgramCacheKey = () => `race-ground-${simple}-${extra?.key || ''}`;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size, 1, 1).rotateX(-Math.PI / 2), m); mesh.position.set(centre[0], 0, centre[1]); mesh.receiveShadow = true; mesh.name = 'race-ground';
  return { mesh, uniforms, dispose() { mesh.geometry.dispose(); m.dispose(); mesh.removeFromParent(); } };
}
