// What ride-rider.js draws with: the reading of its files, and the one material that knows cloth, paint, tyre, chain, rime and glow.
// The files are glTF whose numbers were turned into differences, so that they pack small; `turnBack` makes them plain glTF again, in place.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { fetchProjectBuffer } from '../../studio-inspector-loader.js';
import { STUFF, NAMES } from './ride-stuff.js';

export const BONES = 23, UV = 1 / 8192;

export function turnBack(buffer) {
  const head = new DataView(buffer), size = head.getUint32(12, true), doc = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 20, size))), start = 28 + size;
  for (const v of doc.bufferViews) {
    const kind = v.extras?.turn; if (!kind) continue;
    const n = v.extras.count, at = start + (v.byteOffset || 0), from = new Uint8Array(buffer, at, v.byteLength).slice();
    if (kind === 'index') { const out = new Uint16Array(buffer, at, n); let top = 0; for (let i = 0; i < n; i++) { const x = top - (from[i] | from[n + i] << 8); out[i] = x; if (x >= top) top = x + 1; } continue; }
    const wide = kind.endsWith('2'), w = v.byteStride / (wide ? 2 : 1), out = wide ? new Int16Array(buffer, at, n * w) : new Uint8Array(buffer, at, n * w);
    for (let c = 0, p = 0; c < w; c++, p += n * (wide ? 2 : 1)) for (let i = 0, last = 0; i < n; i++) { const z = wide ? from[p + i] | from[p + n + i] << 8 : from[p + i]; last += z & 1 ? -((z + 1) >> 1) : z >> 1; out[i * w + c] = last; }
    if (kind === 'normal2') for (let i = 0; i < n * w; i += w) { let x = out[i] / 1023, y = out[i + 1] / 1023; const z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const s = x; x = (1 - Math.abs(y)) * (x >= 0 ? 1 : -1); y = (1 - Math.abs(s)) * (y >= 0 ? 1 : -1); } const l = 32767 / Math.hypot(x, y, z); out[i] = x * l; out[i + 1] = y * l; out[i + 2] = z * l; }
  }
  return buffer;
}
export const openModel = async (url, options) => readModel(await fetchProjectBuffer(new URL(url, import.meta.url), options));
export async function readModel(buffer) {
  const gltf = await new GLTFLoader().parseAsync(turnBack(buffer), ''), sets = {};
  gltf.scene.children.forEach((node) => { sets[node.name] = dress(node.geometry, node.scale.x); node.material.dispose(); });
  return { sets, info: gltf.parser.json.extras };
}
// the stuff of every corner becomes colour and looks, so that the shader needs no table
function dress(g, scale) {
  const { position: P, normal: N, uv: U, _kind: K, _more: M } = g.attributes, n = P.count, out = new THREE.BufferGeometry(), p = new Float32Array(3 * n), u = new Float32Array(2 * n), tint = new Uint8Array(4 * n), look = new Uint8Array(4 * n), bone = new Uint8Array(4 * n), extra = new Uint8Array(4 * n);
  const table = NAMES.map((k) => { const s = STUFF[k]; return { tint: [...s.c.map((x) => 255 * Math.pow(Math.min(1, x), 1 / 2.2)), 255 * s.r].map(Math.round), look: [255 * (s.m || 0), 255 * (s.k || 0), 255 * (s.l || 0), 0].map(Math.round), extra: [s.w || 0, s.e || 0, s.a || 0, 0] }; });
  for (let i = 0; i < n; i++) { p[3 * i] = P.getX(i) * scale; p[3 * i + 1] = P.getY(i) * scale; p[3 * i + 2] = P.getZ(i) * scale; u[2 * i] = U.getX(i) * UV; u[2 * i + 1] = U.getY(i) * UV; const s = table[K.getX(i)]; tint.set(s.tint, 4 * i); look.set(s.look, 4 * i); extra.set(s.extra, 4 * i); bone[4 * i] = K.getY(i); bone[4 * i + 1] = K.getZ(i); bone[4 * i + 2] = K.getW(i); }
  const set = (name, a, size, norm = false) => out.setAttribute(name, new THREE.BufferAttribute(a, size, norm)); set('position', p, 3); out.setAttribute('normal', N); set('uv', u, 2); set('aTint', tint, 4, true); set('aLook', look, 4, true); set('aBone', bone, 4); set('aExtra', extra, 4); out.setAttribute('aMore', M); out.setIndex(g.index);
  out.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.6); return out;
}

// The picture of the folds: four grey pictures in one file -> one texture (normal x, normal y, shade, nearness of the shirt).
export async function openFolds(url, options) {
  const r = await fetch(new URL(url, import.meta.url), options); if (!r.ok) throw new Error(`The picture of the folds is not there (${r.status}).`);
  const image = await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), w = image.width, half = w / 2, canvas = typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(w, w) : Object.assign(document.createElement('canvas'), { width: w, height: w }), ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(image, 0, 0); image.close(); const from = ctx.getImageData(0, 0, w, w).data, to = new Uint8Array(half * half * 4);
  for (let y = 0; y < half; y++) for (let x = 0; x < half; x++) { const a = 4 * (y * w + x), t = 4 * (y * half + x); to[t] = from[a]; to[t + 1] = from[a + 4 * half]; to[t + 2] = from[a + 4 * half * w]; to[t + 3] = from[a + 4 * half * w + 4 * half]; }
  return { data: to, size: half };
}
export function foldsTexture(folds, renderer) { const t = new THREE.DataTexture(folds?.data || new Uint8Array([128, 128, 210, 60]), folds?.size || 1, folds?.size || 1); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = 4; t.needsUpdate = true; return t; }
// even noise that repeats: r fine, g broad, b grain in between
export function noiseTexture(size = 128, seed = 7) {
  let s = seed; const random = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }, layer = (cells) => { const v = Float32Array.from({ length: cells * cells }, random); return (x, y) => { const fx = x / size * cells, fy = y / size * cells, i = Math.floor(fx), j = Math.floor(fy), e = (t) => t * t * (3 - 2 * t), a = e(fx - i), b = e(fy - j), at = (q, r) => v[(r % cells) * cells + q % cells]; return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b; }; };
  const one = layer(size), two = layer(size / 2), mid = layer(size / 4), broad = layer(8), wide = layer(16), data = new Uint8Array(4 * size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) data.set([255 * (0.6 * one(x, y) + 0.4 * two(x, y)), 255 * (0.55 * broad(x, y) + 0.3 * wide(x, y) + 0.15 * mid(x, y)), 255 * (0.5 * mid(x, y) + 0.5 * two(x, y)), 255], 4 * (y * size + x));
  const t = new THREE.DataTexture(data, size, size); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

// ---------------------------------------------------------------- the shaders
const BONE_HEAD = `attribute vec4 aBone; attribute vec4 aMore; uniform vec4 uBones[${3 * BONES}]; uniform vec4 uWind;
vec4 boneRow(int row) { int i = int(aBone.x + 0.5) * 3 + row, j = int(aBone.y + 0.5) * 3 + row; return aBone.z > 0.5 ? mix(uBones[i], uBones[j], aBone.z / 255.0) : uBones[i]; }
// the wind in the loose cloth: three waves that run back over it; w gives the slope as well
vec3 windPlace(vec3 p, vec3 n, out vec3 slope) { vec3 a = vec3(31.0, -44.0, 52.0), b = vec3(-57.0, 38.0, 71.0), c = vec3(24.0, 83.0, 39.0); float f = aMore.y * uWind.y, x = dot(p, a) + uWind.x * 31.0, y = dot(p, b) + uWind.x * 47.0, z = dot(p, c) + uWind.x * 23.0;
  slope = f * (0.0046 * cos(x) * a + 0.0026 * cos(y) * b + 0.0030 * cos(z) * c); return p + n * f * (0.0046 * sin(x) + 0.0026 * sin(y) + 0.0030 * sin(z)); }
`;
const BONE_NORMAL = `vec4 boneX = boneRow(0), boneY = boneRow(1), boneZ = boneRow(2); vec3 slope, resting = windPlace(position, normal, slope), leant = normalize(normal - (slope - normal * dot(slope, normal)));
vec3 objectNormal = normalize(vec3(dot(boneX.xyz, leant), dot(boneY.xyz, leant), dot(boneZ.xyz, leant)));`;
const BONE_PLACE = '{ vec4 p = vec4(resting, 1.0); transformed = vec3(dot(boneX, p), dot(boneY, p), dot(boneZ, p)); }';
const HEAD = `attribute vec4 aTint; attribute vec4 aLook; attribute vec4 aExtra; varying vec4 vTint; varying vec4 vLook; varying vec4 vMore; varying vec3 vRest; varying vec4 vPlace;
${BONE_HEAD}`;
const FRAGMENT_HEAD = `varying vec4 vTint; varying vec4 vLook; varying vec4 vMore; varying vec3 vRest; varying vec4 vPlace;
uniform sampler2D uNoise; uniform sampler2D uFolds; uniform vec4 uSignal; uniform vec4 uLamps; uniform float uFine; uniform float uSnow; uniform vec2 uAir;
const vec3 AIR_COLD = vec3(0.010, 0.40, 1.0), AIR_WARM = vec3(1.0, 0.30, 0.010);
vec3 rideNormal(vec3 n, float h) { vec3 a = dFdx(-vViewPosition), b = dFdy(-vViewPosition), r1 = cross(b, n), r2 = cross(n, a); float d = dot(a, r1); vec3 g = sign(d) * (dFdx(h) * r1 + dFdy(h) * r2); return normalize(abs(d) * n - g); }
float rideDash(float x, float w, float soft) { float d = abs(fract(x) - 0.5); return 1.0 - smoothstep(w * 0.5 - soft, w * 0.5 + soft, d); }`;
// uAir: the air that is blown into the jacket, -1 cold to 1 warm, and how far it has run. uSignal: rime, glow, wheel blur, chain run. uLamps: brake, lights, time, light strips (-1 blue to 1 red)
const PATTERN = `
float kind = floor(vPlace.z + 0.5), lamp = mod(floor(vPlace.w + 0.5), 8.0), atlas = vPlace.w > 7.5 ? 1.0 : 0.0, shade = vMore.x, through = vLook.z, height = 0.0, coat = vLook.y, near_ = 0.0;
vec2 pitch = fwidth(vPlace.xy); float pixel = max(1e-5, length(fwidth(vRest)) * 0.7);
vec3 facing = abs(cross(dFdx(vRest), dFdy(vRest))); vec2 skin = facing.x > facing.y && facing.x > facing.z ? vRest.zy : facing.y > facing.z ? vRest.xz : vRest.xy;
float roughAdd = 0.0; vec3 base = pow(vTint.rgb, vec3(2.2)); metalnessFactor = vLook.x; roughnessFactor = vTint.w;
vec2 drift = vec2(vRest.x + 0.53 * vRest.y, vRest.z + 0.71 * vRest.y);      // no choice of a side in it: \`skin\` jumps where a face lies between two of them
vec4 grain = texture2D(uNoise, skin * 9.0), broad = texture2D(uNoise, drift * 1.7 + 0.31);
if (atlas > 0.5) {
  vec4 f = texture2D(uFolds, vPlace.xy); vec2 tilt = (f.rg * 2.0 - 1.0) * uFine; vec3 eye = -vViewPosition, q0 = dFdx(eye), q1 = dFdy(eye), p1 = cross(q1, normal), p0 = cross(normal, q0); vec2 s0 = dFdx(vPlace.xy), s1 = dFdy(vPlace.xy); vec3 T = p1 * s0.x + p0 * s1.x, B = p1 * s0.y + p0 * s1.y; float d = max(dot(T, T), dot(B, B)), k = d == 0.0 ? 0.0 : inversesqrt(d);
  normal = normalize(T * k * tilt.x + B * k * tilt.y + normal * sqrt(max(0.05, 1.0 - dot(tilt, tilt)))); shade = f.b; near_ = f.a * step(0.01, through);
}
if (kind == 1.0) { float fade = 1.0 - smoothstep(0.0005, 0.0016, pixel); vec2 w = skin * 900.0; height += 0.00016 * fade * sin(w.x) * sin(w.y); base *= 0.90 + 0.22 * broad.g * (0.7 + 0.6 * grain.r); }
else if (kind == 2.0) { float fade = 1.0 - smoothstep(0.0008, 0.0026, pixel); height += 0.0003 * fade * (0.5 + 0.5 * sin(vPlace.x * 2100.0 + (abs(fract(vPlace.y * 60.0) - 0.5)) * 9.0)); base *= 0.85 + 0.3 * grain.r; }
else if (kind == 3.0) {
  float x = vPlace.y - 1.0, a = abs(x), t = vPlace.x / 0.11 + (x > 0.0 ? 0.5 : 0.0), still = 1.0 - uSignal.z, soft = clamp(pixel / 0.11, 0.004, 0.5), fade = (1.0 - smoothstep(0.004, 0.016, pixel));
  float g = rideDash(t - a * 11.0 + 9.0 * a * a, 0.056, soft) * smoothstep(0.006, 0.012, a) * (1.0 - smoothstep(0.074, 0.080, a)); g = max(g, rideDash(t + 0.36 - a * 8.0, 0.050, soft) * smoothstep(0.034, 0.040, a) * (1.0 - smoothstep(0.094, 0.100, a)));
  float cut = mix(0.10 * (1.0 - smoothstep(0.08, 0.10, a)), g, still * fade + (1.0 - fade) * 0.0); base *= mix(1.0, 0.16, cut); base = mix(base, base * vec3(1.9, 1.75, 1.6), 0.35 * (1.0 - smoothstep(0.02, 0.075, a)) * (1.0 - cut)); height -= 0.004 * g * still * fade; height += 0.0003 * grain.r; roughAdd += 0.10 * cut - 0.10 * (1.0 - smoothstep(0.0, 0.05, a));
}
else if (kind == 4.0) { float t = (vPlace.x + uSignal.w) / 0.0159, still = 1.0 - uSignal.z, link = rideDash(t, 0.62, clamp(pixel / 0.0159, 0.02, 0.5)); base *= mix(1.0, mix(0.22, 1.15, link), still * (1.0 - smoothstep(0.004, 0.010, pixel))); height += 0.001 * link * still * (1.0 - smoothstep(0.002, 0.006, pixel)); roughAdd += 0.2 * grain.b; }
else if (kind == 5.0) { float fade = 1.0 - smoothstep(0.0012, 0.0040, pixel); height += 0.00035 * fade * texture2D(uNoise, skin * 14.0).r; roughAdd += 0.16 * (broad.b - 0.5); base *= 0.92 + 0.16 * broad.g; }
else if (kind == 6.0) { roughAdd += 0.16 * (texture2D(uNoise, vec2(skin.x * 1.3, skin.y * 34.0)).b - 0.5) + 0.14 * (broad.g - 0.5); base *= 0.88 + 0.24 * broad.g; }
else if (kind == 7.0) { float r = vPlace.y, still = 1.0 - uSignal.z, row = floor((r - 0.1195) / 0.0122), a = vPlace.x / 0.2243995 + row * 0.333; vec2 c = vec2((fract(a) - 0.5) * 0.2243995 * r, r - (0.1195 + (row + 0.5) * 0.0122)); float hole = (1.0 - smoothstep(0.0030 - pixel * 0.5, 0.0030 + pixel * 0.5, length(c))) * still; base *= mix(1.0, 0.03, hole); metalnessFactor *= 1.0 - hole; roughAdd += 0.10 * (texture2D(uNoise, vec2(r * 60.0, 0.3)).r - 0.4) + 0.5 * hole; }
else if (kind == 8.0) { vec4 flake = texture2D(uNoise, skin * 26.0); float fade = 1.0 - smoothstep(0.0008, 0.0030, pixel); normal = normalize(normal + fade * 0.10 * (flake.rgb - 0.5)); base *= 0.92 + 0.16 * flake.r; }
else if (kind == 9.0) { float fade = 1.0 - smoothstep(0.0010, 0.0030, pixel); float rib = sin(vPlace.x * 1500.0); height += 0.0007 * fade * rib; shade *= 1.0 - 0.10 * fade * (0.5 - 0.5 * rib); }
if (height != 0.0 && uFine > 0.5) normal = rideNormal(normal, height);
// road dust, more of it low down and on level faces
float dust = 0.34 * (1.0 - smoothstep(0.12, 0.95, vRest.y)) * smoothstep(0.30, 0.75, broad.g + 0.25 * grain.r) * (1.0 - 0.7 * step(0.5, lamp)); base = mix(base, vec3(0.150, 0.125, 0.098), dust * 0.45); roughAdd += 0.30 * dust; coat *= 1.0 - 0.7 * dust;
// thin white cloth: grey where the dark shirt lies close behind it
base = mix(base, base * vec3(0.44, 0.455, 0.47), near_ * 0.85);
// rime on the cold side
float cold = 0.0; if (uSignal.x > 0.001 && vMore.w > 0.004) { float edge = mix(1.15, 0.26, uSignal.x); cold = smoothstep(edge, edge + 0.20, vMore.w * (1.0 + 0.90 * (texture2D(uNoise, drift * 3.3).g - 0.5) + 0.80 * (texture2D(uNoise, drift * 9.0).r - 0.5))); float s = texture2D(uNoise, skin * 21.0).r; cold *= smoothstep(0.02, 0.42, s + 0.55 * cold - 0.10); base = mix(base, vec3(0.56, 0.70, 0.86) * (0.70 + 0.50 * s), cold * 0.88); metalnessFactor *= 1.0 - cold; coat *= 1.0 - cold; roughAdd += cold * (0.86 - roughnessFactor); normal = normalize(normal + cold * 0.55 * (texture2D(uNoise, skin * 17.0).rgb - 0.5)); }
// snow that lies on what faces up
if (uSnow > 0.001) { float up = inverseTransformDirection(nonPerturbedNormal, viewMatrix).y, lies = smoothstep(1.12 - uSnow, 1.62 - uSnow, up * (0.62 + 0.38 * shade) + 0.60 * (broad.g - 0.5) + 0.22 * (texture2D(uNoise, drift * 5.0).g - 0.5)) * step(lamp, 0.5) * (1.0 - uSignal.z * step(2.5, kind) * step(kind, 3.5)); base = mix(base, vec3(0.80, 0.84, 0.89), lies * 0.90); metalnessFactor *= 1.0 - lies; coat *= 1.0 - lies; roughAdd += lies * (0.92 - roughnessFactor); near_ *= 1.0 - lies; }
diffuseColor.rgb = base; roughnessFactor = clamp(roughnessFactor + roughAdd, 0.035, 1.0);
`;
const LIGHTS = `
#if NUM_DIR_LIGHTS > 0
if (through > 0.01) { float behind = max(0.0, 0.25 - dot(normal, directionalLights[0].direction)) / 1.25; reflectedLight.directDiffuse += BRDF_Lambert(base) * directionalLights[0].color * behind * through * shade * (1.0 - 0.6 * near_); }
#endif
`;
const GLOW = `
{ float open = mix(1.0, shade, 0.92); reflectedLight.indirectDiffuse *= open; reflectedLight.directDiffuse *= mix(1.0, open, 0.35); float spec = clamp(pow(open + 0.12, 1.0 + 1.5 * (1.0 - roughnessFactor)), 0.0, 1.0); reflectedLight.indirectSpecular *= spec; reflectedLight.directSpecular *= mix(1.0, spec, 0.4); }
vec3 ember = uSignal.y * uSignal.y * vec3(1.0, 0.20, 0.028);
if (lamp == 4.0) { reflectedLight.directDiffuse *= 1.0 - 0.7 * abs(uLamps.w); reflectedLight.indirectDiffuse *= 1.0 - 0.7 * abs(uLamps.w); }
if (lamp == 1.0) totalEmissiveRadiance += vec3(1.0, 0.004, 0.004) * (0.08 * uLamps.y + 0.80 * uLamps.x) * (0.75 + 0.5 * rideDash(vRest.x * 80.0, 0.6, 0.15));
else if (lamp == 2.0) totalEmissiveRadiance += vec3(1.0, 0.97, 0.90) * 3.2 * uLamps.y;
else if (lamp == 4.0) totalEmissiveRadiance += (uLamps.w < 0.0 ? vec3(0.010, 0.20, 1.0) * 1.3 : vec3(0.80, 0.004, 0.004)) * abs(uLamps.w);
else if (lamp == 3.0) totalEmissiveRadiance += ember * (0.02 + 1.25 * vMore.z * vMore.z) * (0.75 + 0.5 * texture2D(uNoise, vRest.yz * 2.3).g);
else if (lamp == 5.0) { // the cold side has the hose on the rider's left, the heater the one on his right: only the one that blows is lit, in rings that run to the jacket
  float mine = vRest.x > 0.0 ? max(0.0, -uAir.x) : max(0.0, uAir.x), ring = 0.5 + 0.5 * sin(vRest.y * 24.0 + uAir.y); totalEmissiveRadiance += (vRest.x > 0.0 ? AIR_COLD : AIR_WARM) * mine * (0.26 + 0.60 * ring * ring) * (0.35 + 0.65 * shade); }
else totalEmissiveRadiance += ember * vMore.z * vMore.z * 3.2 * (diffuseColor.rgb + 0.06);
if (through > 0.01 && abs(uAir.x) > 0.004) { // thin white cloth with air in it: it takes the colour of the air, brighter where a gust of it comes by
  float much = smoothstep(0.0, 0.55, abs(uAir.x)), far = distance(vRest, vec3(uAir.x < 0.0 ? 0.17 : -0.17, 1.02, -0.22)), gust = 0.5 + 0.5 * sin(far * 17.0 - uAir.y + 1.6 * broad.g); vec3 air = uAir.x < 0.0 ? AIR_COLD : AIR_WARM;
  float share = 0.66 * much * smoothstep(0.0, 1.0, clamp((0.50 + 0.10 * gust - far) * 4.5, 0.0, 1.0)); vec3 dim = mix(vec3(1.0), 0.30 * air, share); reflectedLight.indirectSpecular *= 1.0 - 0.7 * share; reflectedLight.directDiffuse *= dim; reflectedLight.indirectDiffuse *= dim; totalEmissiveRadiance += air * share * (0.26 + 0.34 * gust * gust) * (0.25 + 0.75 * shade); }
`;

function boned(material, uniforms, key, full) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    if (!full) { shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\n${BONE_HEAD}`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvec4 boneX = boneRow(0), boneY = boneRow(1), boneZ = boneRow(2); vec3 slope, resting = windPlace(position, vec3(0.0), slope); ${BONE_PLACE}`); return; }
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\n${HEAD}`).replace('#include <beginnormal_vertex>', BONE_NORMAL).replace('#include <begin_vertex>', `#include <begin_vertex>\n${BONE_PLACE}\nvTint = aTint; vLook = aLook; vMore = aMore; vRest = position; vPlace = vec4(uv, aExtra.x, aExtra.y + 8.0 * aExtra.z);`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\n${FRAGMENT_HEAD}`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${PATTERN}`).replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat = coat; material.clearcoatRoughness = clamp(0.045 + 0.4 * dust, 0.045, 1.0);\n#endif').replace('#include <clearcoat_normal_fragment_maps>', '')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n${LIGHTS}`).replace('#include <aomap_fragment>', GLOW);
    if (key.startsWith('glass')) shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `float held = 0.20 + 0.10 * texture2D(uNoise, vRest.xy * 2.0).g; vec3 shown = totalDiffuse * held + totalSpecular + totalEmissiveRadiance;
if (vTint.w > 0.5) { vec2 cell = abs(fract(vPlace.xy / 0.0084) - 0.5); float thread = max(cell.x, cell.y), soft = clamp(pixel / 0.0084, 0.01, 0.6); held = mix(0.38, smoothstep(0.395 - soft * 0.5, 0.395 + soft * 0.5, thread), 1.0 - smoothstep(0.35, 0.9, pixel / 0.0084)); shown = (totalDiffuse + totalSpecular + totalEmissiveRadiance) * held; }
gl_FragColor = vec4(shown, held);`).replace('#include <premultiplied_alpha_fragment>', '');
  };
  material.customProgramCacheKey = () => `ride-${key}`; return material;
}
export function createSkins({ folds, noise, simple = false }) {
  const bones = Array.from({ length: 3 * BONES }, (u, k) => new THREE.Vector4(k % 3 === 0 ? 1 : 0, k % 3 === 1 ? 1 : 0, k % 3 === 2 ? 1 : 0, 0)), uniforms = { uBones: { value: bones }, uWind: { value: new THREE.Vector4() }, uSignal: { value: new THREE.Vector4() }, uLamps: { value: new THREE.Vector4() }, uNoise: { value: noise }, uFolds: { value: folds }, uFine: { value: 1 }, uSnow: { value: 0 }, uAir: { value: new THREE.Vector2() } };
  const make = (more = {}) => simple ? new THREE.MeshStandardMaterial(more) : new THREE.MeshPhysicalMaterial({ clearcoat: 1, ...more });
  const solid = boned(make({ name: 'ride' }), uniforms, `solid-${simple}`, true), glass = boned(make({ name: 'ride-glass', transparent: true, premultipliedAlpha: true, depthWrite: false, side: THREE.DoubleSide }), uniforms, `glass-${simple}`, true), depth = boned(new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }), uniforms, 'depth', false);
  return { bones, uniforms, solid, glass, depth, dispose() { solid.dispose(); glass.dispose(); depth.dispose(); } };
}
