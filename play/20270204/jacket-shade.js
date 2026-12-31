// KEEP YOUR COOL (jacket): the light, the air and the surfaces of the three climates, for everything that stands in them.
// One table of light (CLIMATE), one set of uniforms that all materials share (createAir), the GLSL every one of them reads (AIR), and the repeating
// pictures of sand, snow, lava and rock, which the graphics card draws once while the game loads: nothing of them is fetched.
import * as THREE from 'three';

const RAD = Math.PI / 180, way = (right, up) => new THREE.Vector3(-Math.sin(right * RAD) * Math.cos(up * RAD), Math.sin(up * RAD), Math.cos(right * RAD) * Math.cos(up * RAD)); // degrees to the right of the road's way, and up
export const NAMES = Object.freeze(['desert', 'blizzard', 'volcano']);
// sun     where the strongest light comes from, and how strong it is on a white wall that faces it (radiance); in the volcano that is the mountain itself
// sky up, from below   what the rest of the sky and the ground give
// sight   m: the air has taken two thirds of a colour after so far; hard: how sharply it closes. veil: how much of the far land it hides
// The skies were made with the same suns: tools/studio-play-20270119/jacket/sky.py and clouds.py. The volcano's light is cool and falls from the ash; warm there is only what the mountain and the lava reach
export const CLIMATE = Object.freeze({
  desert: { sun: way(-78, 27), light: [1.62, 1.28, 0.90], sky: [0.34, 0.42, 0.56], floor: [0.40, 0.25, 0.13], sight: 560, hard: 1.25, veil: 0, expose: 1.0, wind: [-3.5, 0.1, -1.5] },
  blizzard: { sun: way(-22, 19), light: [0.66, 0.565, 0.43], sky: [0.325, 0.40, 0.485], floor: [0.31, 0.35, 0.40], sight: 112, hard: 1.40, veil: 0.34, expose: 1.04, wind: [-15, -1.8, -8] },
  volcano: { sun: way(5, 17), light: [0.30, 0.115, 0.040], sky: [0.215, 0.250, 0.285], floor: [0.105, 0.070, 0.052], sight: 330, hard: 1.2, veil: 0.04, expose: 1.12, wind: [2.2, -0.9, -1.0] },
});

export const BURST_COLOR = Object.freeze({ desert: [1.05, 0.70, 0.38], blizzard: [0.62, 0.66, 0.70], volcano: [0.33, 0.138, 0.058] });
export const PEAK = 4; // light in the pictures of the sky: value = (stored / 255)^2 * PEAK

// ---- what every material of the scene reads
export function createAir() {
  const v3 = () => new THREE.Vector3(), c = () => new THREE.Color();
  const u = {
    uTime: { value: 0 }, uPair: { value: new THREE.Vector3(0, 0, 0) },                    // the two climates of this place and how far the second has come
    uSun: { value: v3() }, uSunLight: { value: c() }, uSkyLight: { value: c() }, uFloorLight: { value: c() },
    uFog: { value: new THREE.Vector4(1 / 500, 1.25, 0, 0) },                              // 1 / sight, hardness, veil over the far land, whiteout
    uNext: { value: new THREE.Vector4(0, 0, 0, 0) }, uNextWay: { value: new THREE.Vector3(0, 0, 1) }, uNextLight: { value: new THREE.Vector4(0, 0, 0, 999) }, uDim: { value: 1 }, // (and what it throws on all that stands before it: colour, metres to the border)
    // the light of the climate ahead, through any fog
    uStrip: { value: null },                                                              // the colour of the horizon, all round, one line for each climate
    uBurst: { value: new THREE.Color(0.9, 0.98, 1.08) },                                    // the colour one rides through at the border
    uGust: { value: 0 },                                                                  // 0..1, how hard it blows over the road
  };
  const a = v3(), rgb = (to, x, y, m, k = 1) => to.setRGB((x[0] + (y[0] - x[0]) * m) * k, (x[1] + (y[1] - x[1]) * m) * k, (x[2] + (y[2] - x[2]) * m) * k);
  return { u, now: { sight: 500, expose: 1, wind: v3(), veil: 0 },
    // from, to: names; m: 0..1 of the change; more: -1..1, less or more of it; ahead: { color, much, way }
    set({ from, to, m, more = 0, strength = 1, ahead = null, white = 0, time }) {
      const x = CLIMATE[from], y = CLIMATE[to]; u.uBurst.value.setRGB(...BURST_COLOR[to]); const  mix = (p, q) => p + (q - p) * m; u.uTime.value = time; u.uPair.value.set(NAMES.indexOf(from), NAMES.indexOf(to), m);
      u.uSun.value.copy(a.copy(x.sun).lerp(y.sun, m).normalize()); rgb(u.uSunLight.value, x.light, y.light, m, to === 'desert' ? 1 + 0.12 * Math.max(0, more) : 1); rgb(u.uSkyLight.value, x.sky, y.sky, m); rgb(u.uFloorLight.value, x.floor, y.floor, m, to === 'volcano' ? 1 + 0.6 * Math.max(0, more) : 1);
      const thick = to === 'blizzard' ? (more > 0 ? 1 + 0.75 * more : 1 + 0.55 * more) * (0.65 + 0.35 * strength) : to === 'volcano' ? 1 + 0.25 * more : 1 + 0.5 * Math.max(0, more), sight = Math.exp(mix(Math.log(x.sight), Math.log(y.sight / thick))), veil = mix(x.veil, y.veil * (to === 'blizzard' && more < 0 ? 1 + 0.40 * more : 1));
      u.uFog.value.set(1 / (sight + (26 - sight) * white * 0.85), mix(x.hard, y.hard), veil + (1 - veil) * white, white); this.now.sight = sight; this.now.veil = veil; this.now.expose = mix(x.expose, y.expose); this.now.wind.fromArray(x.wind).lerp(a.fromArray(y.wind), m);
      if (ahead) { u.uNext.value.set(...ahead.color, ahead.much); u.uNextWay.value.copy(ahead.way); u.uNextLight.value.set(...ahead.light, ahead.far); u.uDim.value = 1 - ahead.dark * Math.exp(-ahead.far / 90); u.uSkyLight.value.multiplyScalar(u.uDim.value); u.uSunLight.value.multiplyScalar(u.uDim.value); } else { u.uNext.value.w = 0; u.uNextLight.value.set(0, 0, 0, 999); u.uDim.value = 1; }
    } };
}

export const NOISE = `
float hash1(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vnoise(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); return mix(mix(hash1(i), hash1(i + vec2(1.0, 0.0)), f.x), mix(hash1(i + vec2(0.0, 1.0)), hash1(i + vec2(1.0, 1.0)), f.x), f.y); }
float fbm(vec2 p) { return 0.52 * vnoise(p) + 0.27 * vnoise(p * 2.03 + 7.1) + 0.14 * vnoise(p * 4.1 + 3.7) + 0.07 * vnoise(p * 8.3); }`;
// The same noise out of a small picture of chance, one look for each octave: a large shader that uses it often is built in a third of the time.
export const NOISE_LOOKED = `
uniform sampler2D uChance; float hash1(vec2 p) { return textureLod(uChance, (floor(p) + 0.5) / 256.0, 0.0).r; }
float vnoise(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); return textureLod(uChance, (i + f + 0.5) / 256.0, 0.0).r; }
float fbm(vec2 p) { return 0.52 * vnoise(p) + 0.27 * vnoise(p * 2.03 + 7.1) + 0.14 * vnoise(p * 4.1 + 3.7) + 0.07 * vnoise(p * 8.3); }`;
export function chance() { const n = 256, d = new Uint8Array(n * n); let h = 2463534242; for (let i = 0; i < d.length; i++) { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; d[i] = h >>> 24; } const t = new THREE.DataTexture(d, n, n, THREE.RedFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }
// The rock of the gorges and of the arches over them. q: metres along the wall and metres up (up is the world's: beds lie level however the road climbs); px: how many metres one dot of the picture is.
// Both give x: tone 0..1, y: how far the place looks up (a ledge) or down (under one), z: along the wall, w: how dark joints and hollows are.
export const ROCK = `
float dice1(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
vec2 grain(vec2 p) { float a = vnoise(p); return vec2(vnoise(p + vec2(0.35, 0.0)), vnoise(p + vec2(0.0, 0.35))) - a; }
// sandstone: beds of unlike thickness, some hard and standing out, some washed back; blocks broken out of their edges, joints from top to bottom of a bed
vec4 beds(vec2 q, float px) {
	float y = q.y * 0.80 + 1.1 * vnoise(vec2(q.x * 0.031, 3.0)) + 0.16 * vnoise(q * vec2(0.55, 0.3)); y += 0.44 * sin(y * 1.7); float n = floor(y); y += 0.40 * smoothstep(0.50, 0.57, vnoise(vec2(q.x * 0.66 + n * 3.7, n * 1.9))) + 0.12 * (vnoise(q * vec2(2.3, 1.1)) - 0.5); n = floor(y);
	float f = y - n, soft = px * 1.3, wide = mix(1.6, 5.2, dice1(n + 3.1)), x = q.x / wide + 17.0 * dice1(n + 8.3) + 0.22 * (vnoise(q * vec2(0.9, 1.7)) - 0.5), m = floor(x), g = x - m, near = min(g, 1.0 - g) * wide, here = dice1(n * 1.7 + m * 5.3);
	float mine = 0.75 * dice1(n + 0.5) + 0.40 * here, over = mine - 0.75 * dice1(n + 1.5) - 0.20, under = mine - 0.75 * dice1(n - 0.5) - 0.20; over = clamp(over * 2.6, -1.0, 1.0); under = clamp(under * 2.6, -1.0, 1.0);
	float top = smoothstep(0.78 - soft, 0.97, f), foot = smoothstep(0.20 + soft, 0.02, f), up = max(0.0, over) * top * 1.15 - max(0.0, under) * foot * 0.85, dark = max(0.0, -over) * smoothstep(0.55, 1.0, f) * 0.62 + max(0.0, under) * foot * 0.40 + 0.30 * smoothstep(0.05 + soft, 0.0, min(f, 1.0 - f));
	float joint = step(0.38, dice1(m * 3.3 + n * 7.7)) * smoothstep(0.075 + soft, 0.012, near) * min(1.0, 0.09 / (soft + 0.03)); dark += 0.62 * joint; float along = (here - 0.5) * 0.75 + (g > 0.5 ? 1.0 : -1.0) * smoothstep(0.30, 0.0, near) * 0.45;
	float thin = vnoise(vec2(q.y * 7.5 + 1.3 * vnoise(vec2(q.x * 0.21, q.y * 0.4)), q.x * 0.10 + n)) - 0.5, tone = 0.14 + 0.62 * dice1(n + 5.7) + 0.24 * (here - 0.5) + 0.42 * thin / (1.0 + soft * 6.0); return vec4(tone, up + 0.55 * thin / (1.0 + soft * 9.0), along, clamp(dark, 0.0, 1.0));
}
// basalt: thick flows one on another, each cracked into upright columns while it cooled, on a bed of red clinker (band). Where it cooled fast there are no columns (much = 0)
vec4 columns(vec2 q, float px, out float band, out float much) {
	float y = q.y * 0.27 + 0.62 * vnoise(vec2(q.x * 0.040, 7.0)) + 0.07 * vnoise(q * vec2(0.8, 0.4)), n = floor(y), wide = mix(0.62, 1.05, dice1(n + 2.2)), x = q.x / wide + 9.0 * dice1(n + 4.4) + 0.55 * (vnoise(vec2(q.x * 0.30, q.y * 0.26 + n)) - 0.5), m = floor(x), here = dice1(m * 1.3 + n * 9.1); y += 0.15 * (here - 0.5); n = floor(y);
	float f = y - n, g = x - m, soft = px * 1.3; much = smoothstep(0.36, 0.50, vnoise(vec2(q.x / 23.0 + 4.0 * n, n * 2.7))); band = smoothstep(0.21, 0.15, f + 0.07 * (vnoise(q * 2.1) - 0.5));
	float side = g < 0.30 ? -1.0 : g > 0.70 ? 1.0 : 0.35 * (here - 0.5), joint = smoothstep(0.09 + soft / wide, 0.015, min(g, 1.0 - g)) * min(1.0, 0.10 / (soft + 0.02)), tall = mix(0.8, 2.6, dice1(m * 7.1 + n)), c = fract(q.y / tall + here * 7.0), cut = smoothstep(0.045 + soft, 0.0, min(c, 1.0 - c) * tall) * min(1.0, 0.07 / (soft + 0.02)), keep = much * (1.0 - band);
	float top = smoothstep(0.90 - soft * 0.3, 0.99, f), up = top * 0.95 - smoothstep(0.23, 0.15, f) * (1.0 - band) * 0.7 + keep * smoothstep(0.86, 1.0, c) * (dice1(m + 3.0 * floor(q.y / tall)) - 0.35) * 0.8; return vec4(0.16 + 0.66 * mix(0.5, here, keep) + 0.20 * (dice1(n + 6.1) - 0.5), up, keep * (side * 0.78 + 0.30 * (here - 0.5)), clamp(keep * (0.80 * joint + 0.45 * cut) + 0.55 * smoothstep(0.30, 0.17, f) * (1.0 - band), 0.0, 1.0));
}`;

export const AIR = `
uniform float uTime; uniform vec3 uPair; uniform vec3 uSun; uniform vec3 uSunLight; uniform vec3 uSkyLight; uniform vec3 uFloorLight; uniform vec4 uFog; uniform vec4 uNext; uniform vec3 uNextWay; uniform vec4 uNextLight; uniform sampler2D uStrip; uniform float uGust; uniform vec3 uBurst;
vec3 horizon(vec3 dir) { float a = atan(-dir.x, dir.z) / 6.2831853 + 0.5; vec3 x = texture2D(uStrip, vec2(a, (uPair.x + 0.5) / 3.0)).rgb, y = texture2D(uStrip, vec2(a, (uPair.y + 0.5) / 3.0)).rgb; vec3 c = mix(x * x, y * y, uPair.z) * ${PEAK.toFixed(1)};
	float lobe = pow(max(0.0, dot(normalize(vec3(dir.x, 0.35 * dir.y, dir.z)), uNextWay)), 5.0) * exp(-max(0.0, dir.y) * 4.5); c = mix(c, uNext.rgb, uNext.w * lobe); return mix(c, uBurst, uFog.w); }
float hidden(float far) { return 1.0 - exp(-pow(max(0.0, far) * uFog.x, uFog.y)); }
vec3 inAir(vec3 color, vec3 world) { vec3 d = world - cameraPosition; float far = length(d); return mix(color, horizon(d / max(far, 0.001)), hidden(far)); }
// the light of the climate ahead, on what looks towards it; it dies away with the way from the border
vec3 border(vec3 n, vec3 world) { if (uNextLight.w > 900.0) return vec3(0.0); float far = max(0.0, uNextLight.w - dot(world - cameraPosition, uNextWay)); return uNextLight.rgb * exp(-far / 90.0) * (0.22 + 0.78 * max(0.0, dot(n, normalize(uNextWay + vec3(0.0, 0.40, 0.0))))); }
vec3 daylight(vec3 n, float sun) { return uSunLight * max(0.0, dot(n, uSun)) * sun + mix(uFloorLight, uSkyLight, 0.5 + 0.5 * n.y); }`;
export const END = '#include <tonemapping_fragment>\n#include <colorspace_fragment>';

// ---------------------------------------------------------------- the repeating pictures: red and green a tilt, blue the tone, alpha one thing more
const TILE = `
float hs(vec2 p, float s) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973) + s * 0.137); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 hv(vec2 p, float s) { return vec2(hs(p, s), hs(p + 57.3, s + 3.1)); }
float vn(vec2 p, vec2 n, float s) { vec2 i = floor(p), f = p - i; f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0); return mix(mix(hs(mod(i, n), s), hs(mod(i + vec2(1.0, 0.0), n), s), f.x), mix(hs(mod(i + vec2(0.0, 1.0), n), s), hs(mod(i + 1.0, n), s), f.x), f.y); }
float fb(vec2 uv, vec2 n, float s) { float a = 0.5, r = 0.0; for (int k = 0; k < 6; k++) { r += a * vn(uv * n, n, s + float(k)); n *= 2.0; a *= 0.5; } return r / 0.984; }
float rg(vec2 uv, vec2 n, float s) { float a = 0.5, r = 0.0, w = 1.0; for (int k = 0; k < 6; k++) { float v = 1.0 - abs(2.0 * vn(uv * n, n, s + float(k)) - 1.0); v *= v; r += a * v * w; w = clamp(v * 1.7, 0.0, 1.0); n *= 2.0; a *= 0.5; } return r; }
vec3 cells(vec2 uv, float n, float s, float loose) { vec2 p = uv * n, i = floor(p), f = p - i; float a = 9.0, b = 9.0, id = 0.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(float(x), float(y)), g = mod(i + o, n), c = o + 0.5 + loose * (hv(g, s) - 0.5) - f; float d = dot(c, c); if (d < a) { b = a; a = d; id = hs(g, s + 9.0); } else if (d < b) b = d; } return vec3(sqrt(a), sqrt(b) - sqrt(a), id); }`;
// each: height (0..1), tone (0..1), extra (0..1)
const SURFACES = {
  // ripples the wind drew, crossing and splitting, with coarse grains in their troughs
  sand: 'vec2 w = vUv + 0.050 * (vec2(fb(vUv, vec2(3.0), 1.0), fb(vUv, vec2(3.0), 11.0)) - 0.5) + 0.012 * (vec2(fb(vUv, vec2(11.0), 21.0)) - 0.5); float p = fract(w.y * 30.0 + 2.0 * w.x), r = p < 0.68 ? smoothstep(0.0, 0.68, p) : 1.0 - smoothstep(0.68, 1.0, p); float much = smoothstep(0.30, 0.62, fb(vUv, vec2(4.0), 31.0)); float grit = vn(vUv * 512.0, vec2(512.0), 41.0); vec3 c = cells(vUv, 46.0, 51.0, 0.95); float stone = step(0.90, c.z) * (1.0 - smoothstep(0.16, 0.26, c.x)); h = 0.40 * r * much + 0.30 * fb(vUv, vec2(6.0), 61.0) + 0.030 * grit + 0.20 * stone; tone = 0.40 + 0.26 * (fb(vUv, vec2(5.0), 71.0) - 0.5) + 0.16 * r * much + 0.16 * (grit - 0.5) - 0.24 * stone; extra = stone;',
  // hard snow with ridges all pointing one way, soft drifts between them, and single crystals that catch the sun
  snow: 'vec2 w = vUv + 0.030 * (vec2(fb(vUv, vec2(4.0), 1.0), fb(vUv, vec2(4.0), 11.0)) - 0.5); float r = rg(w, vec2(3.0, 9.0), 21.0), s = rg(w + 0.31, vec2(7.0, 26.0), 31.0), soft = fb(vUv, vec2(4.0), 41.0); h = 0.34 * r + 0.16 * s * smoothstep(0.35, 0.6, soft) + 0.40 * soft + 0.014 * vn(vUv * 512.0, vec2(512.0), 51.0); tone = 0.62 + 0.30 * (soft - 0.5) + 0.20 * (r - 0.4); extra = step(0.992, hs(floor(vUv * 700.0), 61.0));',
  // plates of cooled lava, their skin wrinkled like cloth, with gaps between them
  crust: 'vec2 w = vUv + 0.040 * (vec2(fb(vUv, vec2(5.0), 1.0), fb(vUv, vec2(5.0), 11.0)) - 0.5) + 0.010 * (vec2(fb(vUv, vec2(26.0), 13.0), fb(vUv, vec2(26.0), 17.0)) - 0.5); vec3 a = cells(w, 5.0, 21.0, 0.9), b = cells(w + 0.2, 13.0, 23.0, 0.9); float gap = min(a.y * 1.0, 0.09 + b.y * 0.55), rope = 0.5 + 0.5 * sin(6.2831853 * (9.0 * fb(vUv, vec2(4.0), 31.0) + 2.0 * a.z + 3.0 * a.x)); float lift = smoothstep(0.0, 0.16, gap); h = 0.42 * lift + 0.13 * rope * lift + 0.22 * fb(vUv, vec2(16.0), 41.0) + 0.16 * a.z; tone = 0.30 + 0.34 * (fb(vUv, vec2(9.0), 51.0) - 0.3) + 0.14 * rope * lift + 0.10 * a.z; extra = 1.0 - smoothstep(0.0, 0.10, gap);',
  // broken rock: faces, edges, dust in the hollows
  rock: 'vec2 w = vUv + 0.040 * (vec2(fb(vUv, vec2(4.0), 1.0), fb(vUv, vec2(4.0), 11.0)) - 0.5); vec3 a = cells(w, 7.0, 21.0, 1.0), b = cells(w + 0.4, 19.0, 23.0, 1.0); float r = rg(w, vec2(5.0), 31.0); h = 0.26 * a.z + 0.20 * smoothstep(0.0, 0.12, a.y) + 0.14 * b.z + 0.08 * smoothstep(0.0, 0.1, b.y) + 0.34 * r + 0.14 * fb(vUv, vec2(32.0), 41.0); tone = 0.34 + 0.40 * (fb(vUv, vec2(6.0), 51.0) - 0.3) + 0.20 * r + 0.10 * a.z; extra = 1.0 - smoothstep(0.0, 0.14, min(a.y, b.y + 0.04));',
};
const FULL = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const heights = (body) => `varying vec2 vUv; ${TILE}\nvoid main() { float h = 0.5, tone = 0.5, extra = 0.0; ${body} gl_FragColor = vec4(clamp(h, 0.0, 1.0), clamp(tone, 0.0, 1.0), extra, 1.0); }`;
const TILTS = 'varying vec2 vUv; uniform sampler2D uMap; uniform float uPixel; uniform float uSteep; void main() { vec4 m = texture2D(uMap, vUv); float x = texture2D(uMap, vUv + vec2(uPixel, 0.0)).r - texture2D(uMap, vUv - vec2(uPixel, 0.0)).r, y = texture2D(uMap, vUv + vec2(0.0, uPixel)).r - texture2D(uMap, vUv - vec2(0.0, uPixel)).r; vec2 t = vec2(x, y) * uSteep; gl_FragColor = vec4(0.5 - 0.5 * t / sqrt(1.0 + dot(t, t)), m.g, m.b); }';

// breathe: called between two of them, so that the page never stands still for long
export async function bakeSurfaces(renderer, { size = 1024, breathe = async () => {} } = {}) {
  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; scene.add(quad); const out = {}, steep = { sand: 34, snow: 30, crust: 30, rock: 30 };
  const target = (mips, type) => { const t = new THREE.WebGLRenderTarget(size, size, { depthBuffer: false, type, generateMipmaps: mips, minFilter: mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, colorSpace: THREE.NoColorSpace }); t.texture.anisotropy = mips ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 1; return t; };
  const make = (fragmentShader, uniforms = {}) => new THREE.ShaderMaterial({ vertexShader: FULL, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false }), rough = target(false, THREE.HalfFloatType), tilts = make(TILTS, { uMap: { value: rough.texture }, uPixel: { value: 1 / size }, uSteep: { value: 1 } }), all = Object.fromEntries(Object.entries(SURFACES).map(([name, body]) => [name, make(heights(body))]));
  const with_ = (material, t, run) => { const before = renderer.getRenderTarget(), tone = renderer.toneMapping, shadow = renderer.shadowMap.autoUpdate; renderer.toneMapping = THREE.NoToneMapping; renderer.shadowMap.autoUpdate = false; quad.material = material; renderer.setRenderTarget(t); const got = run(); renderer.setRenderTarget(before); renderer.toneMapping = tone; renderer.shadowMap.autoUpdate = shadow; return got; };
  // the graphics driver builds the shaders in the background while the loading picture moves
  const waits = [...Object.values(all), tilts].map((m) => with_(m, rough, () => renderer.compileAsync(scene, camera).catch(() => {}))); await Promise.race([Promise.all(waits), new Promise((yes) => setTimeout(yes, 6000))]);
  for (const name of Object.keys(all)) { const t = target(true, THREE.UnsignedByteType); with_(all[name], rough, () => renderer.render(scene, camera)); tilts.uniforms.uSteep.value = steep[name] * size / 1024; with_(tilts, t, () => renderer.render(scene, camera)); all[name].dispose(); out[name] = t; await breathe(); }
  tilts.dispose(); rough.dispose(); quad.geometry.dispose(); return { sand: out.sand.texture, snow: out.snow.texture, crust: out.crust.texture, rock: out.rock.texture, dispose() { for (const t of Object.values(out)) t.dispose(); } };
}
