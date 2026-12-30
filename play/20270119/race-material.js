// One lit material for everything that is modelled in the race pair. What a thing is made of travels with its vertices (aTint: its
// colour; aLook: roughness, metal, clear coat, weave; aShade: how much of the sky reaches it), so one draw call can hold paint,
// carbon, rubber, cloth and machined metal side by side. The small pictures it reads are made here, by code, at the start.
import * as THREE from 'three';

// Repeatable numbers from whole numbers (no Math.random anywhere in these modules).
export const hash = (x, y = 0, z = 0) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 2147483647 ^ 0x5bd1e995); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const WEAVE = Object.freeze({ none: 0, cloth: 0.25, twill: 0.5, webbing: 0.75, tread: 1 });

// Noise that repeats, four kinds in the four channels: r and g broad, b fine, a finest.
function noiseTexture(size = 256) {
  const data = new Uint8Array(size * size * 4), plans = [[4, 3, 11], [8, 3, 23], [32, 2, 37], [128, 1, 51]];
  plans.forEach(([cells, octaves, seed], channel) => {
    const out = new Float32Array(size * size); let weight = 1, sum = 0;
    for (let o = 0; o < octaves; o++) {
      const n = cells << o, grid = new Float32Array(n * n); for (let k = 0; k < n * n; k++) grid[k] = hash(k % n, Math.floor(k / n), seed + o);
      const ease = new Float32Array(size), cell = new Int32Array(size); for (let k = 0; k < size; k++) { const p = k * n / size, f = p - Math.floor(p); cell[k] = Math.floor(p); ease[k] = f * f * (3 - 2 * f); }
      for (let y = 0; y < size; y++) { const a = cell[y] * n, b = ((cell[y] + 1) % n) * n, fy = ease[y]; for (let x = 0; x < size; x++) { const i = cell[x], j = (i + 1) % n, fx = ease[x], p = grid[a + i] + (grid[a + j] - grid[a + i]) * fx, q = grid[b + i] + (grid[b + j] - grid[b + i]) * fx; out[y * size + x] += weight * (p + (q - p) * fy); } }
      sum += weight; weight *= 0.55;
    }
    for (let k = 0; k < size * size; k++) data[4 * k + channel] = Math.round(255 * out[k] / sum);
  });
  return finish(data, size, 8);
}
// A 2/2 twill, four yarns each way: r and g the tilt of the surface, b which way the yarn runs, a its height.
function twillTexture(size = 128) {
  const data = new Uint8Array(size * size * 4), n = 4, high = new Float32Array(size * size), way = new Uint8Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = x / size * n, v = y / size * n, i = Math.floor(u), j = Math.floor(v), fu = u - i - 0.5, fv = v - j - 0.5, warp = ((i + j) % 4 + 4) % 4 < 2;
    const across = warp ? fu : fv, along = warp ? ((v + i) % 2 + 2) % 2 / 2 - 0.5 : ((u + j) % 2 + 2) % 2 / 2 - 0.5, round = Math.sqrt(Math.max(0, 1 - 3.3 * across * across)), arch = 1 - 2.2 * along * along;
    high[y * size + x] = round * 0.62 + arch * 0.38; way[y * size + x] = warp ? 255 : 0;
  }
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const k = y * size + x, dx = high[y * size + (x + 1) % size] - high[y * size + (x + size - 1) % size], dy = high[((y + 1) % size) * size + x] - high[((y + size - 1) % size) * size + x]; data[4 * k] = Math.round(127.5 + 127.5 * Math.max(-1, Math.min(1, -dx * 4))); data[4 * k + 1] = Math.round(127.5 + 127.5 * Math.max(-1, Math.min(1, -dy * 4))); data[4 * k + 2] = way[k]; data[4 * k + 3] = Math.round(255 * high[k]); }
  return finish(data, size, 16);
}
function finish(data, size, anisotropy) { const t = new THREE.DataTexture(data, size, size); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = anisotropy; t.needsUpdate = true; return t; }

export function createTextures() { const noise = noiseTexture(), twill = twillTexture(); return { noise, twill, dispose() { noise.dispose(); twill.dispose(); } }; }

// A shadow edge without grain: a tent over the shadow map in nine (or, plainer, four) filtered looks, in place of three.js's own
// five scattered ones, whose pattern shows on white paint.
export function smoothShadows(plain = false) {
  const chunk = THREE.ShaderChunk.shadowmap_pars_fragment, from = chunk.indexOf('float getShadow('), to = chunk.indexOf('#elif defined( SHADOWMAP_TYPE_VSM )'); if (from < 0 || to < from) return chunk; const tap = 'texture( shadowMap, vec3( base + vec2( ';
  const wide = `vec3 uw = vec3(4.0 - 3.0 * f.x, 7.0, 1.0 + 3.0 * f.x), vw = vec3(4.0 - 3.0 * f.y, 7.0, 1.0 + 3.0 * f.y), u = vec3((3.0 - 2.0 * f.x) / uw.x - 2.0, (3.0 + f.x) / uw.y, f.x / uw.z + 2.0) * texel.x, v = vec3((3.0 - 2.0 * f.y) / vw.x - 2.0, (3.0 + f.y) / vw.y, f.y / vw.z + 2.0) * texel.y;
				shadow = (${['x', 'y', 'z'].flatMap((a) => ['x', 'y', 'z'].map((b) => `uw.${a} * vw.${b} * ${tap}u.${a}, v.${b} ), c.z ) )`)).join(' + ')}) / 144.0;`;
  const small = `vec2 uw = vec2(3.0 - 2.0 * f.x, 1.0 + 2.0 * f.x), vw = vec2(3.0 - 2.0 * f.y, 1.0 + 2.0 * f.y), u = vec2((2.0 - f.x) / uw.x - 1.0, f.x / uw.y + 1.0) * texel.x, v = vec2((2.0 - f.y) / vw.x - 1.0, f.y / vw.y + 1.0) * texel.y;
				shadow = (${['x', 'y'].flatMap((a) => ['x', 'y'].map((b) => `uw.${a} * vw.${b} * ${tap}u.${a}, v.${b} ), c.z ) )`)).join(' + ')}) / 16.0;`;
  return `${chunk.slice(0, from)}float getShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			vec3 c = shadowCoord.xyz / shadowCoord.w; c.z += shadowBias; float shadow = 1.0; vec2 rim = abs( c.xy - 0.5 );
			if ( max( rim.x, rim.y ) < 0.5 && c.z <= 1.0 ) { vec2 texel = 1.0 / shadowMapSize, at = c.xy * shadowMapSize, base = floor( at + 0.5 ), f = at + 0.5 - base; base = ( base - 0.5 ) * texel;
				${plain ? small : wide}
				shadow = mix( shadow, 1.0, smoothstep( 0.46, 0.5, max( rim.x, rim.y ) ) ); }
			return mix( 1.0, shadow, shadowIntensity );
		}
	${chunk.slice(to)}`;
}

// dust: the height, in metres, up to which road dust lies on a part (0: none; instanced parts have no height of their own).
export function createSurfaceMaterial(textures, { dust = 0, side = THREE.FrontSide, extra = null, name = 'race-surface', simple = false, shade = false } = {}) {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 1, metalness: 1, clearcoat: 1, clearcoatRoughness: 0.13, ior: 1.5, side }); m.name = name; if (shade) m.defines.RACE_SHADE = '';
  m.userData.uniforms = { uNoise: { value: textures.noise }, uTwill: { value: textures.twill }, uDust: { value: dust }, ...(extra?.uniforms || {}) };
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, m.userData.uniforms);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>
attribute vec3 aTint; attribute vec4 aLook;
#ifdef RACE_SHADE
attribute float aShade;
#endif
varying vec3 vTint; varying vec4 vLook; varying vec3 vPlace; varying vec2 vSkin; varying float vShade;${extra?.vertexHead || ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vTint = aTint; vLook = aLook; vPlace = position; vSkin = uv; vShade = 1.0;
#ifdef RACE_SHADE
vShade = aShade;
#endif
${extra?.vertex || ''}`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <shadowmap_pars_fragment>', smoothShadows(simple)).replace('#include <common>', `#include <common>
uniform sampler2D uNoise; uniform sampler2D uTwill; uniform float uDust;
varying vec3 vTint; varying vec4 vLook; varying vec3 vPlace; varying vec2 vSkin; varying float vShade;
vec4 raceGrain; vec4 raceWeave; float raceDust; float raceKind;
// tilts a normal by a slope measured along the two directions of the skin
vec3 raceTilt(vec3 n, vec2 slope, vec2 skin) {
	vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition); vec2 sx = dFdx(skin), sy = dFdy(skin);
	vec3 qx = cross(py, n), qy = cross(n, px); vec3 t = qx * sx.x + qy * sy.x, b = qx * sx.y + qy * sy.y;
	float big = max(dot(t, t), dot(b, b)); if (big < 1e-20) return n; float s = inversesqrt(big); return normalize(n + t * s * slope.x + b * s * slope.y);
}${extra?.head || ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
vec3 raceTint = pow(vTint, vec3(2.2)); raceKind = vLook.w * 4.0;
raceGrain = texture2D(uNoise, vSkin * 2.3); raceWeave = vec4(0.5, 0.5, 0.5, 0.5);
if (raceKind > 1.5 && raceKind < 2.5) { raceWeave = texture2D(uTwill, vSkin / 0.0092); raceTint *= 0.62 + 0.62 * raceWeave.b * raceWeave.a + 0.12 * raceWeave.a; }
else if (raceKind > 0.5 && raceKind < 1.5) { raceWeave = texture2D(uTwill, vSkin / 0.0034); raceTint *= 0.80 + 0.32 * raceWeave.a; }
else if (raceKind > 2.5 && raceKind < 3.5) { raceWeave = texture2D(uTwill, vSkin / vec2(0.012, 0.0055)); raceTint *= 0.7 + 0.5 * raceWeave.a; }
else if (raceKind > 3.5) { vec4 worn = texture2D(uNoise, vSkin * vec2(0.9, 7.0)), fine = texture2D(uNoise, vSkin * vec2(6.0, 31.0)); raceTint *= 0.72 + 0.42 * worn.g + 0.34 * fine.b; }
raceTint *= 0.95 + 0.10 * raceGrain.g;
raceDust = 0.0;
#ifndef USE_INSTANCING
if (uDust > 0.0) { float low = 1.0 - smoothstep(0.02, uDust, vPlace.y); vec4 g = texture2D(uNoise, vPlace.zy * 1.7 + vPlace.x * 0.6); raceDust = clamp(low * low * (0.03 + 0.34 * g.g) + 0.03 * g.r * low, 0.0, 0.16); }
#endif
raceTint = mix(raceTint, vec3(0.088, 0.083, 0.076), raceDust);
diffuseColor.rgb *= raceTint;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(vLook.x * (0.90 + 0.22 * raceGrain.r) + 0.04 * (raceGrain.b - 0.5) + 0.45 * raceDust, 0.05, 1.0);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vLook.y * (1.0 - raceDust);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
if (raceKind > 0.5 && raceKind < 3.5) normal = raceTilt(normal, (raceWeave.xy * 2.0 - 1.0) * (raceKind > 1.5 && raceKind < 2.5 ? 0.30 : 0.55), vSkin);
if (raceKind > 0.5 && raceKind < 1.5) { vec2 e = vec2(0.016, 0.0), q = vSkin * vec2(1.1, 3.4); float h0 = texture2D(uNoise, q).g; normal = raceTilt(normal, vec2(h0 - texture2D(uNoise, q + e.xy).g, h0 - texture2D(uNoise, q + e.yx).g) * 3.0, vSkin); }${extra?.normal || ''}`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
if (raceKind > 1.5 && raceKind < 2.5) material.specularF90 = 0.22; // carbon seen flat would mirror a sky that the bodywork beside it hides
#ifdef USE_CLEARCOAT
material.clearcoat *= vLook.z * (1.0 - 0.85 * raceDust);
#endif`)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
reflectedLight.indirectDiffuse *= vShade; reflectedLight.directDiffuse *= mix(1.0, vShade, 0.30); reflectedLight.directSpecular *= mix(1.0, vShade, 0.55); float raceOcc = clamp(vShade * 1.25 - 0.05, 0.0, 1.0); reflectedLight.indirectSpecular *= raceOcc;
#ifdef USE_CLEARCOAT
clearcoatSpecularIndirect *= raceOcc;
#endif`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${extra?.emissive || ''}`);
    if (extra?.fragment) shader.fragmentShader = extra.fragment(shader.fragmentShader);
  };
  m.customProgramCacheKey = () => `${name}-${extra?.key || ''}-${simple}`;
  return m;
}

// The things a race car and its road are made of. Colours are linear.
const look = (r, g, b, rough, metal = 0, coat = 0, weave = 0) => Object.freeze({ color: [r, g, b], rough, metal, coat, weave });
export const LOOK = Object.freeze({
  paint: look(0.62, 0.635, 0.65, 0.42, 0, 0.55), shut: look(0.012, 0.012, 0.013, 0.8), carbon: look(0.021, 0.022, 0.024, 0.60, 0, 0.42, WEAVE.twill), carbonMatt: look(0.021, 0.022, 0.024, 0.55, 0, 0.12, WEAVE.twill), carbonDark: look(0.012, 0.012, 0.013, 0.62, 0, 0, WEAVE.twill),
  satin: look(0.020, 0.0205, 0.0215, 0.42, 0, 0.18), powder: look(0.030, 0.031, 0.033, 0.48, 0, 0.1), steel: look(0.42, 0.42, 0.43, 0.34, 0.95), machined: look(0.62, 0.63, 0.64, 0.30, 0.95), alloy: look(0.075, 0.078, 0.084, 0.36, 0.72, 0.25), lip: look(0.44, 0.45, 0.46, 0.28, 0.95), titanium: look(0.30, 0.28, 0.26, 0.36, 0.95), gold: look(0.33, 0.25, 0.13, 0.35, 0.9),
  rubber: look(0.0225, 0.0222, 0.0222, 0.84, 0, 0, WEAVE.tread), tyreSide: look(0.0175, 0.0175, 0.018, 0.56), foam: look(0.016, 0.016, 0.017, 0.92), plastic: look(0.022, 0.022, 0.024, 0.5), suit: look(0.055, 0.060, 0.070, 0.86, 0, 0, WEAVE.cloth), glove: look(0.030, 0.031, 0.034, 0.80, 0, 0, WEAVE.cloth), suede: look(0.018, 0.018, 0.019, 0.95), belt: look(0.022, 0.022, 0.024, 0.68, 0, 0, WEAVE.webbing),
  helmet: look(0.70, 0.71, 0.72, 0.26, 0, 1), visor: look(0.010, 0.011, 0.014, 0.10, 0.25, 1), fins: look(0.16, 0.162, 0.165, 0.5, 0.85), dark: look(0.004, 0.004, 0.0045, 0.9), caliper: look(0.025, 0.026, 0.028, 0.36, 0.2), spring: look(0.10, 0.105, 0.112, 0.40, 0.25, 0.4), hose: look(0.018, 0.018, 0.019, 0.55), lamp: look(0.10, 0.006, 0.005, 0.18, 0, 1),
});
