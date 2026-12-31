// The race pair's car, modelled: carries the same functions as race-car.js, so a game changes one import. Its shapes come in two
// small files: one with the car as the chase camera sees it (and the plain shape that throws the shadow), one with the close-up,
// which is only fetched when setDetail(true) is first called. Everything that moves hangs on a bone; one drawing holds the whole car.
// How to use it: tools/studio-play-20270119/race-car-real.md
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { fetchProjectBuffer } from '../../studio-inspector-loader.js';
import { clamp, lerp } from './race-geometry.js';
import { WEAVE, createSurfaceMaterial } from './race-material.js';

const FAR = '../../assets/play/20270119/race/car-far.glb.gz', NEAR = '../../assets/play/20270119/race/car-near.17998ab3f8dc4186.glb.gz', SKIN = 0.00025;
const V3 = (a) => new THREE.Vector3(...a), X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1), ONE = new THREE.Vector3(1, 1, 1);
const CORNERS = Object.freeze([{ at: 'front', hand: 1 }, { at: 'front', hand: -1 }, { at: 'rear', hand: 1 }, { at: 'rear', hand: -1 }]);
export const CAR = Object.freeze({ wheelbase: 1.54, trackFront: 1.27, trackRear: 1.25, tyreRadius: 0.23, tyreWidth: 0.20, width: 1.49, length: 3.25, nose: 1.24 });

// ---------------------------------------------------------------- what it is made of (colours are linear)
// colour, roughness, metal, clear coat, weave, finish. Finish: 1 the stop lamp, 2 the amber lamp, 3 brushed or sprayed paint with wear.
const BLUE = [0.008, 0.080, 0.345]; // the stripe and the wings' side plates: one line for all of them
const CARBON = [0.026, 0.027, 0.029], BLACK = [0.0105, 0.0105, 0.0115], WHITE = [0.60, 0.61, 0.62], RED = [0.40, 0.012, 0.014], ALLOY = [0.50, 0.505, 0.51];
const STUFF = [
  ['black', [0.0165, 0.0165, 0.0178], 0.36, 0, 0.55], ['stripe', BLUE, 0.34, 0, 0.7, 0, 3], ['weave', CARBON, 0.46, 0, 0.75, WEAVE.twill], ['panel', [0.0190, 0.0190, 0.0203], 0.48, 0, 0.12], ['frame', [0.0200, 0.0203, 0.0214], 0.40, 0, 0.16], ['kit', CARBON, 0.50, 0, 0.45, WEAVE.twill], ['plate', BLUE, 0.36, 0, 0.55, 0, 3], ['edge', [0.013, 0.013, 0.014], 0.50, 0, 0.1],
  ['floor', [0.020, 0.020, 0.021], 0.56, 0, 0.1, WEAVE.twill], ['tread', [0.0225, 0.0222, 0.0222], 0.84, 0, 0, WEAVE.tread], ['sidewall', [0.0165, 0.0165, 0.017], 0.60, 0, 0], ['barrel', [0.030, 0.031, 0.033], 0.36, 0.55, 0.2], ['spoke', [0.36, 0.365, 0.375], 0.42, 0.55, 0.15], ['nut', [0.40, 0.022, 0.018], 0.34, 0.9, 0], ['bolt', [0.34, 0.34, 0.35], 0.36, 0.95, 0], ['alloy', ALLOY, 0.40, 0.95, 0],
  ['plastic', [0.022, 0.022, 0.024], 0.50, 0, 0], ['foam', [0.026, 0.026, 0.028], 0.90, 0, 0, WEAVE.cloth], ['helmet', [0.70, 0.71, 0.72], 0.24, 0, 1], ['visor', [0.010, 0.011, 0.014], 0.08, 0.25, 1], ['rubber', [0.016, 0.016, 0.017], 0.78, 0, 0], ['suit', WHITE, 0.86, 0, 0, WEAVE.cloth], ['suit2', [0.024, 0.025, 0.029], 0.86, 0, 0, WEAVE.cloth], ['suit3', RED, 0.84, 0, 0, WEAVE.cloth],
  ['belt', [0.36, 0.012, 0.014], 0.66, 0, 0, WEAVE.webbing], ['glove', [0.026, 0.027, 0.030], 0.80, 0, 0, WEAVE.cloth], ['hans', CARBON, 0.40, 0, 0.6, WEAVE.twill], ['buckle', [0.52, 0.52, 0.53], 0.30, 0.95, 0], ['seat', [0.40, 0.405, 0.41], 0.46, 0.9, 0], ['damper', [0.36, 0.365, 0.375], 0.34, 0.95, 0], ['spring', [0.030, 0.031, 0.034], 0.36, 0.1, 0.4], ['arm', [0.0165, 0.0167, 0.0175], 0.38, 0, 0.2],
  ['rodend', [0.38, 0.38, 0.39], 0.32, 0.95, 0], ['rear', [0.0270, 0.0275, 0.0290], 0.44, 0.30, 0.10, 0, 4], ['amber', [0.50, 0.16, 0.010], 0.22, 0, 1, 0, 2], ['estop', [0.46, 0.010, 0.010], 0.30, 0, 0.8], ['grip', [0.020, 0.020, 0.021], 0.92, 0, 0], ['lip', [0.56, 0.565, 0.575], 0.24, 0.97, 0], ['neck', [0.016, 0.016, 0.018], 0.92, 0, 0, WEAVE.cloth], ['lamp', [0.115, 0.004, 0.004], 0.16, 0, 1, 0, 1],
  ['weld', [0.030, 0.030, 0.032], 0.36, 0.1, 0.1], ['glovepalm', RED, 0.80, 0, 0, WEAVE.cloth], ['screen', [0.01, 0.01, 0.012], 0.12, 0, 1], ['hose', [0.018, 0.018, 0.019], 0.55, 0, 0], ['shut', [0.0045, 0.0045, 0.005], 0.90, 0, 0], ['headtrim', [0.020, 0.020, 0.021], 0.70, 0, 0], ['tread2', [0.02, 0.02, 0.02], 0.8, 0, 0], ['label', [0.3, 0.3, 0.3], 0.6, 0, 0],
].map(([name, color, rough, metal, coat, weave = 0, finish = 0]) => ({ name, tint: color.map((x) => Math.round(255 * Math.pow(clamp(x), 1 / 2.2))), look: [rough, metal, coat, weave].map((x) => Math.round(255 * clamp(x))), finish }));

// ---------------------------------------------------------------- what moves (left side, metres, rounded)
const POINTS = {
  front: { wheel: [0.635, 0.23, 0.77], low: [[0.31, 0.15, 0.87], [0.31, 0.15, 0.67], [0.59, 0.15, 0.75]], high: [[0.33, 0.29, 0.86], [0.33, 0.28, 0.67], [0.56, 0.31, 0.73]], tie: [[0.26, 0.17, 0.81], [0.55, 0.18, 0.82]], pull: [0.50, 0.27, 0.74], rocker: { pivot: [0.30, 0.09, 0.74], rod: [0.40, 0.10, 0.74], damper: [0.37, 0.14, 0.74], fixed: [0.31, 0.30, 0.74] } },
  rear: { wheel: [0.625, 0.23, -0.77], low: [[0.36, 0.16, -0.60], [0.25, 0.15, -0.92], [0.60, 0.15, -0.76]], high: [[0.35, 0.29, -0.57], [0.24, 0.30, -0.91], [0.58, 0.31, -0.76]], tie: [[0.29, 0.22, -0.85], [0.57, 0.22, -0.85]], pull: [0.52, 0.27, -0.74], rocker: { pivot: [0.32, 0.10, -0.72], rod: [0.42, 0.10, -0.72], damper: [0.39, 0.16, -0.72], fixed: [0.30, 0.33, -0.67] }, shaft: [[0.15, 0.21, -0.78], [0.50, 0.23, -0.77]] } };
const HEAD = V3([0, 0.690, -0.045]), HAND = { at: V3([0, 0.508, 0.512]), tilt: 0.44, wrist: V3([0.146, -0.026, -0.078]) }, ARM = { shoulder: V3([0.166, 0.560, -0.008]), elbow: V3([0.226, 0.408, 0.206]) };
// Bones: the body, the head, the hand wheel with the hands; then the left side's, then the right side's in the same order.
const SIDE = ['uf', 'lf', 'hf', 'pf', 'kf', 'bf', 'df', 'tf', 'wf', 'ur', 'lr', 'hr', 'pr', 'kr', 'br', 'dr', 'tr', 'wr', 'sr', 'au', 'al'], FIRST = 3, BONES = FIRST + 2 * SIDE.length, at = Object.fromEntries(SIDE.map((n, k) => [n, FIRST + k]));
const TRAVEL = 0.045, STEPS = 45;

// One corner's linkage, solved once: every arm keeps its length; the pull rod hangs on the upper arm. For a wheel height it gives
// the lower arm's, the upper arm's and the rocker's angle; everything else follows from those.
function linkage(p) {
  const about = (a, b) => { const o = V3(a), d = V3(b).sub(o).normalize(); return { o, d, turn: (point, angle, out) => out.copy(point).sub(o).applyAxisAngle(d, angle).add(o) }; };
  const lowAxis = about(p.low[0], p.low[1]), highAxis = about(p.high[0], p.high[1]), r = p.rocker, rockAxis = about(r.pivot, [r.pivot[0], r.pivot[1], r.pivot[2] + 1]);
  const low0 = V3(p.low[2]), high0 = V3(p.high[2]), wheel0 = V3(p.wheel), pull0 = V3(p.pull), rod0 = V3(r.rod), damper0 = V3(r.damper), fixed = V3(r.fixed), up0 = high0.clone().sub(low0), length = up0.length(), rodLength = rod0.distanceTo(pull0); up0.divideScalar(length);
  const low = new THREE.Vector3(), high = new THREE.Vector3(), up = new THREE.Vector3(), q = new THREE.Quaternion(), wheel = new THREE.Vector3(), pull = new THREE.Vector3(), rod = new THREE.Vector3();
  const solve = (f, x, step = 1e-4) => { for (let k = 0; k < 24; k++) { const y = f(x), slope = (f(x + step) - f(x - step)) / (2 * step); if (Math.abs(y) < 1e-9 || !slope) break; x -= clamp(y / slope, -0.2, 0.2); } return x; };
  const wheelAt = (a, guess) => { lowAxis.turn(low0, a, low); const b = solve((w) => highAxis.turn(high0, w, high).distanceTo(low) - length, guess); highAxis.turn(high0, b, high); up.copy(high).sub(low).normalize(); q.setFromUnitVectors(up0, up); wheel.copy(wheel0).sub(low0).applyQuaternion(q).add(low); return b; };
  const table = new Float64Array((STEPS + 1) * 3); let a = 0, b = 0, t = 0;
  const fill = (from, to, dir) => { a = b = t = 0; for (let k = from; k !== to; k += dir) { const want = (k / STEPS * 2 - 1) * TRAVEL; a = solve((w) => { b = wheelAt(w, b); return wheel.y - wheel0.y - want; }, a); b = wheelAt(a, b); highAxis.turn(pull0, b, pull); t = solve((w) => rockAxis.turn(rod0, w, rod).distanceTo(pull) - rodLength, t); table.set([a, b, t], 3 * k); } };
  const mid = (STEPS + 1) >> 1; fill(mid, STEPS + 1, 1); fill(mid - 1, -1, -1);
  return { lowAxis, highAxis, rockAxis, low0, high0, wheel0, pull0, rod0, damper0, fixed, up0, tie0: V3(p.tie[1]), tieIn: V3(p.tie[0]), tieLength: V3(p.tie[1]).distanceTo(V3(p.tie[0])), shaft: p.shaft?.map(V3),
    angles(height, out) { const f = clamp((height / TRAVEL + 1) / 2) * STEPS, k = Math.min(Math.floor(f), STEPS - 1), w = f - k; for (let c = 0; c < 3; c++) out[c] = lerp(table[3 * k + c], table[3 * k + 3 + c], w); return out; } };
}

// The colour of glowing iron for a heat of 0 to 1. The scale is ours: nothing below about a third, then a deep red, cherry, orange.
export function glow(heat, out = new THREE.Color()) { const t = clamp((heat - 0.28) / 0.72); return out.setRGB(0.06 * t + 1.02 * Math.pow(t, 1.9), 0.150 * Math.pow(t, 3.2), 0.004 * Math.pow(t, 5)); }
// What a hot part gives up of its own shine: it outshines the light that falls on it, the blue of it first (else dull red over grey looks pink).
export const HOT = ' { float hot = 1.0 - exp(-7.0 * uGlow.r * vHeat); diffuseColor.rgb *= mix(vec3(1.0), vec3(0.36, 0.17, 0.10), hot); }';

// ---------------------------------------------------------------- the files
async function open(url, options) { const buffer = await fetchProjectBuffer(new URL(url, import.meta.url), options), gltf = await new GLTFLoader().parseAsync(buffer, ''), parts = []; gltf.scene.children.forEach((node) => { const g = node.geometry, a = g.attributes; parts.push({ scale: node.scale.x, position: a.position, normal: a.normal, uv: a.uv, kind: a._kind, index: g.index.array }); node.material.dispose(); }); return parts; }
// The car as the chase camera sees it. Give what it resolves to as `shade`; without it the car fetches it by itself and appears then.
export const loadCarShade = async (options) => ({ far: await open(FAR, options) });

// left half, middle, wheel and spokes of one level (and the same four of the plain one for the shadow) -> one geometry
function assemble(parts, plain) {
  const plan = []; // [part, mirrored, bone or null, move]
  const list = (set, spokes) => { const [left, middle, wheel, spoke] = set; if (spokes !== 'only') plan.push([left, false], [left, true], [middle, false]); for (const p of spokes === 'only' ? [spoke] : spokes === 'all' ? [wheel, spoke] : [wheel]) for (const end of ['front', 'rear']) for (const right of [false, true]) plan.push([p, right, at[end === 'front' ? 'wf' : 'wr'], POINTS[end].wheel]); };
  const count = () => plan.reduce((s, [p]) => s + p.index.length, 0); list(parts, 'none'); const main = count(); list(parts, 'only'); const all = count(); list(plain, 'all'); const end = count();
  const n = plan.reduce((s, [p]) => s + p.position.count, 0), P = new Float32Array(3 * n), N = new Int16Array(4 * n), U = new Float32Array(2 * n), T = new Uint8Array(4 * n), L = new Uint8Array(4 * n), B = new Uint8Array(4 * n), S = new Uint8Array(n), I = new Uint32Array(end); let v = 0, i = 0;
  for (const [p, mirrored, bone, move] of plan) {
    const h = mirrored ? -1 : 1, m = p.position.count, k = p.scale, shift = move || [0, 0, 0];
    for (let q = 0; q < m; q++, v++) {
      P[3 * v] = h * (p.position.getX(q) * k + shift[0]); P[3 * v + 1] = p.position.getY(q) * k + shift[1]; P[3 * v + 2] = p.position.getZ(q) * k + shift[2]; N[4 * v] = h * 32767 * p.normal.getX(q); N[4 * v + 1] = 32767 * p.normal.getY(q); N[4 * v + 2] = 32767 * p.normal.getZ(q);
      U[2 * v] = p.uv.getX(q) * SKIN; U[2 * v + 1] = p.uv.getY(q) * SKIN; const stuff = STUFF[p.kind.getX(q)], own = bone ?? p.kind.getZ(q); T.set(stuff.tint, 4 * v); L.set(stuff.look, 4 * v); S[v] = p.kind.getY(q);
      B[4 * v] = own + (mirrored && own >= FIRST ? SIDE.length : 0); B[4 * v + 1] = p.kind.getW(q); B[4 * v + 2] = stuff.finish;
    }
    const base = v - m, x = p.index; for (let q = 0; q < x.length; q += 3) { I[i++] = base + x[q]; I[i++] = base + x[q + (mirrored ? 2 : 1)]; I[i++] = base + x[q + (mirrored ? 1 : 2)]; }
  }
  const make = (from, to) => { const g = new THREE.BufferGeometry(); for (const [name, a] of Object.entries(shared)) g.setAttribute(name, a); g.setIndex(index); g.setDrawRange(from, to - from); return g; };
  const shared = { position: new THREE.BufferAttribute(P, 3), normal: new THREE.BufferAttribute(N, 4, true), uv: new THREE.BufferAttribute(U, 2), aTint: new THREE.BufferAttribute(T, 4, true), aLook: new THREE.BufferAttribute(L, 4, true), aShade: new THREE.BufferAttribute(S, 1, true), aBone: new THREE.BufferAttribute(B, 4) }, index = new THREE.BufferAttribute(I, 1);
  return { car: make(0, main), spokes: make(main, all), ranges: { car: [0, main], shadow: [all, end - all] } };
}

// ---------------------------------------------------------------- the bones in the shaders
const BONE_HEAD = `attribute vec4 aBone; uniform vec4 uBones[${3 * BONES}];
vec4 boneRow(int row) { int i = int(aBone.x + 0.5) * 3 + row; return aBone.y > 0.5 ? mix(uBones[i], uBones[i + 3], aBone.y / 252.0) : uBones[i]; }
`;
const BONE_NORMAL = 'vec4 boneX = boneRow(0), boneY = boneRow(1), boneZ = boneRow(2); vec3 objectNormal = normalize(vec3(dot(boneX.xyz, normal.xyz), dot(boneY.xyz, normal.xyz), dot(boneZ.xyz, normal.xyz)));', BONE_PLACE = '\n{ vec4 p = vec4(position, 1.0); transformed = vec3(dot(boneX, p), dot(boneY, p), dot(boneZ, p)); }\n';
function boned(material, bones, key) {
  const base = material.onBeforeCompile; material.onBeforeCompile = (shader, renderer) => { base.call(material, shader, renderer); shader.uniforms.uBones = { value: bones }; const lit = shader.vertexShader.includes('#include <beginnormal_vertex>') && !material.isMeshDepthMaterial;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\n${BONE_HEAD}`); if (lit) shader.vertexShader = shader.vertexShader.replace('#include <beginnormal_vertex>', BONE_NORMAL).replace('#include <begin_vertex>', `#include <begin_vertex>${BONE_PLACE}`); else shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nvec4 boneX = boneRow(0), boneY = boneRow(1), boneZ = boneRow(2);${BONE_PLACE}`); };
  const old = material.customProgramCacheKey.bind(material); material.customProgramCacheKey = () => `${old()}-bones-${key}`; return material;
}
// Finishes the shared material does not know. Paint: a fine speckle in its coat, dull scuffs, and small chips that show dark primer.
const FINISH = ` if (vFinish > 2.5 && vFinish < 3.5) { vec4 big = texture2D(uNoise, vSkin * vec2(0.9, 1.3)), small = texture2D(uNoise, vSkin * vec2(5.0, 3.1) + 0.37); float scuff = smoothstep(0.56, 0.80, big.g) * smoothstep(0.42, 0.72, small.r); diffuseColor.rgb *= 0.90 + 0.18 * big.r; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.82 + 0.010, 0.55 * scuff); roughnessFactor = clamp(roughnessFactor + 0.24 * scuff + 0.10 * (small.b - 0.5), 0.05, 1.0); }
if (vFinish > 3.5) { vec4 rub = texture2D(uNoise, vSkin * vec2(1.1, 9.0)); roughnessFactor = clamp(roughnessFactor + 0.10 * (rub.b - 0.5) + 0.12 * (texture2D(uNoise, vSkin * 1.4).g - 0.5), 0.05, 1.0); }`;

// sky: { texture, strength }: the light map of the place, stronger on the car than on what stands round it (a dark car under a dark sky).
export function createRaceCar({ textures, brake = null, fine = true, simple = false, shade = null, sky = null } = {}) {
  const root = new THREE.Group(), body = new THREE.Group(); root.name = 'race-car'; root.add(body); const bones = Array.from({ length: 3 * BONES }, (unused, k) => new THREE.Vector4(k % 3 === 0 ? 1 : 0, k % 3 === 1 ? 1 : 0, k % 3 === 2 ? 1 : 0, 0));
  const stopOn = { value: 0 }, blur = { value: new THREE.Vector4() }, heat = { value: new THREE.Color(0, 0, 0) }, ended = new AbortController(), owned = new Set(); let closed = false;
  const surface = createSurfaceMaterial(textures, { name: 'race-part', simple });
  const skin = boned(createSurfaceMaterial(textures, { name: 'race-car', dust: 0.30, simple, shade: true, extra: { key: 'car', uniforms: { uStop: stopOn }, vertexHead: ' varying float vFinish;', vertex: 'vFinish = aBone.z;', head: 'uniform float uStop; varying float vFinish;', normal: FINISH, emissive: 'if (vFinish > 0.5 && vFinish < 1.5) totalEmissiveRadiance += vec3(1.0, 0.004, 0.002) * (0.03 + 0.95 * uStop); if (vFinish > 1.5 && vFinish < 2.5) totalEmissiveRadiance += vec3(0.05, 0.014, 0.0);' } }), bones, 'car');
  // spokes that turn too fast for the eye give way, dot by dot, to a veil
  const spokeSkin = boned(createSurfaceMaterial(textures, { name: 'race-spoke', simple, shade: true, extra: { key: 'spoke', uniforms: { uBlur: blur }, head: 'uniform vec4 uBlur;', normal: ' float ringAt = length(vec2(abs(vPlace.z) - 0.77, vPlace.y - 0.23)), blurred = vPlace.z > 0.0 ? (vPlace.x > 0.0 ? uBlur.x : uBlur.y) : (vPlace.x > 0.0 ? uBlur.z : uBlur.w); if (blurred > 0.002 && ringAt > 0.0475 && ringAt < 0.0985 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) < blurred) discard;' } }), bones, 'spoke'), shadowSkin = boned(new THREE.MeshDepthMaterial(), bones, 'shadow');
  const discMaterial = createSurfaceMaterial(textures, { name: 'race-disc', extra: { key: 'heat', uniforms: { uGlow: heat }, vertexHead: 'attribute float aHeat; varying float vHeat;', vertex: 'vHeat = aHeat;', head: 'uniform vec3 uGlow; varying float vHeat;', normal: HOT, emissive: 'totalEmissiveRadiance += uGlow * vHeat * vHeat * (0.72 + 0.56 * raceGrain.g);' } });
  if (sky) for (const m of [skin, spokeSkin, surface]) { m.envMap = sky.texture; m.envMapIntensity = sky.strength; }
  const mesh = (g, m, cast = false) => { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; o.frustumCulled = false; body.add(o); return o; }, empty = new THREE.BufferGeometry(); empty.setAttribute('position', new THREE.Float32BufferAttribute([], 3)); owned.add(empty);
  const whole = mesh(empty, skin, true), spokes = mesh(empty, spokeSkin); whole.name = 'race-car-body'; spokes.name = 'race-car-spokes'; whole.customDepthMaterial = shadowSkin; whole.visible = spokes.visible = false;
  // only the plain car behind the visible one's triangles is drawn when the shadow is made
  whole.onBeforeShadow = (r, o, c, s, g) => { if (now) g.setDrawRange(...now.ranges.shadow); }; whole.onAfterShadow = (r, o, c, s, g) => { if (now) g.setDrawRange(...now.ranges.car); };
  const veil = (() => { const rings = [[0.0465, 0.9], [0.052, 0.72], [0.082, 0.50], [0.0965, 0.62], [0.0990, 0.9]], sides = simple ? 24 : 40, P = [], N = [], C = [], I = []; for (const [r, a] of rings) for (let k = 0; k <= sides; k++) { const t = 2 * Math.PI * k / sides; P.push(0.0545 + 0.0105 * clamp((0.103 - r) / 0.060), r * Math.cos(t), r * Math.sin(t)); N.push(1, 0, 0); C.push(1, 1, 1, a); } const w = sides + 1; for (let r = 0; r + 1 < rings.length; r++) for (let k = 0; k < sides; k++) { const a = r * w + k; I.push(a, a + w, a + w + 1, a, a + w + 1, a + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); g.setIndex(I); owned.add(g); return g; })();
  const veilMaterial = new THREE.MeshStandardMaterial({ name: 'race-veil', color: new THREE.Color(0.27, 0.275, 0.285), roughness: 0.5, metalness: 0.45, transparent: true, vertexColors: true, depthWrite: false, opacity: 0, side: THREE.DoubleSide }), veils = new THREE.InstancedMesh(veil, veilMaterial, 4); veils.instanceMatrix.setUsage(THREE.DynamicDrawUsage); veils.frustumCulled = false; veils.renderOrder = 4; veils.visible = false; body.add(veils);
  const links = { front: linkage(POINTS.front), rear: linkage(POINTS.rear) }, discs = [], calipers = [], wheelFrames = CORNERS.map(() => ({ matrix: new THREE.Matrix4(), wheel: new THREE.Vector3(), quaternion: new THREE.Quaternion() }));
  const state = { roll: 0, pitch: 0, heave: 0, rollRate: 0, pitchRate: 0, headLean: 0, headTurn: 0, bump: [0, 0, 0, 0] };

  // ---- the levels: far first, near when it is asked for
  let far = null, near = null, now = null, wanted = !!fine, shown = null, nearPromise = null;
  const show = () => { const next = wanted && near ? near : far; if (!next || next === now || closed) return; now = next; shown = next === near ? 'fine' : 'plain'; whole.geometry = now.car; spokes.geometry = now.spokes; whole.visible = spokes.visible = true; };
  const keep = (parts) => { const out = assemble(parts.slice(0, 4), farParts.slice(4, 8)); owned.add(out.car); owned.add(out.spokes); return out; }; let farParts = null, settle = null; const ready = new Promise((yes) => { settle = yes; });
  const useFar = ({ far: parts }) => { if (closed) return; farParts = parts; far = keep(parts); show(); settle(true); if (wanted) fetchNear(); };
  const quiet = (error) => { if (error?.name !== 'AbortError') console.warn('Race car:', error); return false; };
  let waitUntil = 0; // after a failed fetch the car stays plain and asks again some seconds later, not every frame
  function fetchNear() { if (!nearPromise && farParts && !closed && performance.now() > waitUntil) nearPromise = open(NEAR, { signal: ended.signal }).then((parts) => { if (closed) return false; near = keep(parts); show(); return true; }).catch((e) => { nearPromise = null; waitUntil = performance.now() + 8000; return quiet(e); }); return nearPromise; }
  if (shade?.far) useFar(shade); else loadCarShade({ signal: ended.signal }).then(useFar).catch((e) => { settle(false); quiet(e); });
  const setDetail = (f) => { wanted = !!f; if (wanted) fetchNear(); show(); };

  // ---- the pose
  const M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), Q3 = new THREE.Quaternion(), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), low = new THREE.Vector3(), high = new THREE.Vector3(), wheel = new THREE.Vector3(), up = new THREE.Vector3(), tie = new THREE.Vector3(), inner = new THREE.Vector3(), pull = new THREE.Vector3(), knee = new THREE.Vector3(), moving = new THREE.Vector3(), three = [0, 0, 0];
  // writes a bone: turn by q, with the point `from` (at rest) coming to `to`. On the right side the mirrored turn is written.
  const bone = (k, q, from, to, right = false) => { M.makeRotationFromQuaternion(q); const e = M.elements, x = to.x - (e[0] * from.x + e[4] * from.y + e[8] * from.z), y = to.y - (e[1] * from.x + e[5] * from.y + e[9] * from.z), z = to.z - (e[2] * from.x + e[6] * from.y + e[10] * from.z), s = right ? -1 : 1, i = 3 * (k + (right ? SIDE.length : 0)); bones[i].set(e[0], s * e[4], s * e[8], s * x); bones[i + 1].set(s * e[1], e[5], e[9], y); bones[i + 2].set(s * e[2], e[6], e[10], z); };
  // the turn that brings the line a0-b0 onto a-b, without twist
  const aim = (a0, b0, a, b, out) => out.setFromUnitVectors(A.copy(b0).sub(a0).normalize(), B.copy(b).sub(a).normalize());

  // turned: metres driven, the same for all four, or how far each wheel has turned (rad, four numbers)
  function corners(steer, turned, blurs = null) {
    CORNERS.forEach(({ at: end, hand: h }, k) => {
      const l = links[end], right = h < 0, name = (n) => at[n + (end === 'front' ? 'f' : 'r')], spun = turned.length ? turned[k] : turned / CAR.tyreRadius, [a, b, t] = l.angles(clamp(state.bump[k], -TRAVEL, TRAVEL), three); l.lowAxis.turn(l.low0, a, low); l.highAxis.turn(l.high0, b, high); up.copy(high).sub(low).normalize();
      Q.setFromUnitVectors(l.up0, up); if (end === 'front') { const more = steer * h > 0 ? 1.06 : 0.95; Q.premultiply(Q2.setFromAxisAngle(up, steer * h * more)); }
      wheel.copy(l.wheel0).sub(l.low0).applyQuaternion(Q).add(low); tie.copy(l.tie0).sub(l.low0).applyQuaternion(Q).add(low); bone(name('u'), Q, l.low0, low, right);
      Q3.copy(Q).multiply(Q2.setFromAxisAngle(X, spun)); bone(name('w'), Q3, l.wheel0, wheel, right);
      bone(name('l'), Q2.setFromAxisAngle(l.lowAxis.d, a), l.lowAxis.o, l.lowAxis.o, right); bone(name('h'), Q2.setFromAxisAngle(l.highAxis.d, b), l.highAxis.o, l.highAxis.o, right); bone(name('k'), Q2.setFromAxisAngle(l.rockAxis.d, t), l.rockAxis.o, l.rockAxis.o, right);
      l.highAxis.turn(l.pull0, b, pull); l.rockAxis.turn(l.rod0, t, knee); l.rockAxis.turn(l.damper0, t, moving); bone(name('p'), aim(l.pull0, l.rod0, pull, knee, Q2), l.pull0, pull, right);
      aim(l.fixed, l.damper0, l.fixed, moving, Q2); bone(name('b'), Q2, l.fixed, l.fixed, right); bone(name('d'), Q2, l.damper0, moving, right);
      // the inner end of the front link slides sideways (rack) so that the link keeps its length
      inner.copy(l.tieIn); if (end === 'front') { const dy = tie.y - inner.y, dz = tie.z - inner.z; inner.x = tie.x - Math.sqrt(Math.max(1e-6, l.tieLength ** 2 - dy * dy - dz * dz)); } bone(name('t'), aim(l.tieIn, l.tie0, inner, tie, Q2), l.tie0, tie, right);
      if (l.shaft) { C.copy(l.shaft[1]).sub(l.low0).applyQuaternion(Q).add(low); bone(at.sr, aim(l.shaft[0], l.shaft[1], l.shaft[0], C, Q2), l.shaft[1], C, right); }
      const f = wheelFrames[k]; if (right) { Q.set(Q.x, -Q.y, -Q.z, Q.w); wheel.x = -wheel.x; } f.wheel.copy(wheel); f.quaternion.copy(Q); f.matrix.compose(wheel, Q, ONE);
      if (blurs && blurs[k] < 0.02) veils.setMatrixAt(k, NONE); else veils.setMatrixAt(k, right ? M2.copy(f.matrix).multiply(HALF) : f.matrix); if (end === 'front' && discs.length) { discs[k].matrix.compose(wheel, Q3.copy(Q).multiply(Q2.setFromAxisAngle(X, spun)), ONE); discs[k].matrixWorldNeedsUpdate = true; calipers[k].matrix.copy(f.matrix); calipers[k].matrixWorldNeedsUpdate = true; }
    });
    veils.instanceMatrix.needsUpdate = true;
  }
  const NONE = new THREE.Matrix4().makeScale(0, 0, 0), blurs = [0, 0, 0, 0], HALF = new THREE.Matrix4().makeRotationY(Math.PI), TILT = new THREE.Quaternion().setFromAxisAngle(X, HAND.tilt), BACK = TILT.clone().invert(), wrist0 = HAND.wrist.clone().applyQuaternion(TILT).add(HAND.at), upper = ARM.elbow.distanceTo(ARM.shoulder), lower = ARM.elbow.distanceTo(wrist0), along0 = wrist0.clone().sub(ARM.shoulder).normalize(), pole0 = ARM.elbow.clone().sub(ARM.shoulder); pole0.addScaledVector(along0, -pole0.dot(along0)).normalize();
  let lastHand = NaN; const shoulder = new THREE.Vector3(), elbow = new THREE.Vector3(), wrist = new THREE.Vector3(), along = new THREE.Vector3(), pole = new THREE.Vector3();
  // the hands stay on the hand wheel; shoulder, elbow and wrist follow with arms of a fixed length
  function arms(angle) {
    if (angle === lastHand) return; lastHand = angle; Q.copy(TILT).multiply(Q2.setFromAxisAngle(Z, -angle)).multiply(BACK); bone(2, Q, HAND.at, HAND.at);
    for (const h of [1, -1]) {
      wrist.copy(wrist0); wrist.x *= h; wrist.sub(HAND.at).applyQuaternion(Q).add(HAND.at); wrist.x *= h; shoulder.copy(ARM.shoulder); along.copy(wrist).sub(shoulder); let d = along.length(); along.divideScalar(d); const most = (upper + lower) * 0.992; if (d > most) { shoulder.addScaledVector(along, d - most); d = most; }
      const x = (d * d + upper * upper - lower * lower) / (2 * d), y = Math.sqrt(Math.max(1e-5, upper * upper - x * x)); pole.copy(pole0).addScaledVector(along, -pole0.dot(along)).normalize(); elbow.copy(shoulder).addScaledVector(along, x).addScaledVector(pole, y);
      bone(at.au, aim(ARM.shoulder, ARM.elbow, shoulder, elbow, Q2), ARM.shoulder, shoulder, h < 0); bone(at.al, aim(ARM.elbow, wrist0, elbow, wrist, Q2), ARM.elbow, elbow, h < 0);
    }
  }

  // The brake's own parts from the room's published model (race-insets.js, loadBrakeParts): the disc with its hub and pins, which
  // turn, and the caliper with its pads, which do not. The model is a wheel seen from its right side; the left one is its mirror.
  function fitBrakes(parts) {
    for (const o of [...discs, ...calipers]) { o.removeFromParent(); o.geometry.dispose(); owned.delete(o.geometry); } discs.length = calipers.length = 0;
    for (const h of [1, -1]) for (const [kind, list, m] of [['turning', discs, discMaterial], ['still', calipers, surface]]) { const g = parts.geometry(kind, h > 0); owned.add(g); const o = mesh(g, m); o.matrixAutoUpdate = false; list.push(o); }
    corners(0, 0);
  }

  // state: { x, z, heading, speed, distance, steer, handWheel, ax, ay, stop, heat, height, bump }
  //   heading: radians, 0 along +Z, positive to the left. steer: the road wheels' angle, handWheel: the hand wheel's angle (radians,
  //   positive to the left); they are separate on purpose (free play). ax: speeding up (+) or braking (-), ay: to the left (+), m/s².
  //   stop: 0 to 1, the stop lamp. heat: 0 to 1, how much the front discs glow. distance: metres driven, it turns the wheels.
  //   bump: four wheel heights in metres on top of the springs' own (front left, front right, rear left, rear right); may be left out.
  //   pose: for a game whose rules have a body on springs and four wheels of their own (FULL THROTTLE); then nothing of either is made up here: { heave (m, plus up), dive (rad, plus nose up),
  //   lean (rad, plus when the left side is low), travel: four (m, how much further than at rest each wheel is pushed up towards the body), turned: four (rad), pace: four (m/s at the tread) }. May be left out.
  function update(s, dt = 0) {
    const ax = s.ax || 0, ay = s.ay || 0, wantRoll = clamp(ay * 0.0021, -0.036, 0.036), wantPitch = clamp(-ax * 0.00135, -0.018, 0.018), rumble = Math.min(1, (s.speed || 0) / 14), d = s.distance || 0;
    if (dt > 0) { for (let left = Math.min(dt, 0.1); left > 1e-6; left -= 1 / 240) { const h = Math.min(left, 1 / 240); state.rollRate += h * (240 * (wantRoll - state.roll) - 17 * state.rollRate); state.roll += h * state.rollRate; state.pitchRate += h * (260 * (wantPitch - state.pitch) - 17 * state.pitchRate); state.pitch += h * state.pitchRate; } const k = 1 - Math.exp(-dt * 7); state.headLean += k * (clamp(ay * 0.011, -0.16, 0.16) - state.headLean); state.headTurn += k * (clamp((s.look ?? (s.steer || 0) * 1.4), -0.6, 0.6) - state.headTurn); }
    else { state.roll = wantRoll; state.pitch = wantPitch; state.rollRate = state.pitchRate = 0; state.headLean = clamp(ay * 0.011, -0.16, 0.16); state.headTurn = clamp((s.look ?? (s.steer || 0) * 1.4), -0.6, 0.6); }
    const { pose } = s; if (pose) { state.roll = -pose.lean; state.pitch = -pose.dive; state.rollRate = state.pitchRate = 0; }
    root.position.set(s.x || 0, s.height || 0, s.z || 0); root.rotation.set(0, s.heading || 0, 0);
    // small unevenness of the road, a function of the place, so that a seek gives the same picture
    const rough = (q) => 0.0016 * Math.sin(q * 2.9) + 0.0011 * Math.sin(q * 7.3 + 1.7) + 0.0007 * Math.sin(q * 17.1 + 0.4); state.heave = pose ? pose.heave : rumble * 0.6 * rough(d * 0.8);
    body.position.y = state.heave; body.rotation.set(state.pitch, 0, state.roll, 'YXZ');
    CORNERS.forEach(({ at: end, hand: h }, k) => { if (pose) { state.bump[k] = pose.travel[k]; return; } const p = POINTS[end].wheel, drop = state.heave + Math.sin(state.roll) * p[0] * h - Math.sin(state.pitch) * p[2]; state.bump[k] = -drop + rumble * rough(d + (end === 'rear' ? -CAR.wheelbase : 0) + h * 3.1) + (s.bump?.[k] || 0); });
    const fast = (v) => clamp((v - 5) / 7) * 0.97; for (let k = 0; k < 4; k++) blurs[k] = fast(pose ? Math.abs(pose.pace[k]) : s.speed || 0); const most = Math.max(...blurs);
    corners(s.steer || 0, pose ? pose.turned : d, pose && blurs); arms(s.handWheel ?? (s.steer || 0) * 4.2);
    Q.setFromEuler(E.set(clamp(-ax * 0.004, -0.05, 0.06), state.headTurn, -state.headLean, 'YXZ')); bone(1, Q, HEAD, C.copy(HEAD).setX(state.headLean * -0.10));
    stopOn.value = clamp(s.stop || 0); glow(s.heat || 0, heat.value); blur.value.fromArray(blurs); spokes.visible = !!now; veils.visible = !!now && most > 0.01; veilMaterial.opacity = most;
  }
  const E = new THREE.Euler();
  if (brake) fitBrakes(brake); update({}, 0);
  return { root, body, update, fitBrakes, wheels: wheelFrames, setDetail, get detail() { return shown || 'plain'; }, state,
    // ready: the car can be seen (true) or its file did not come (false). close(): fetches the close-up and waits for it
    ready, close: () => ready.then((ok) => ok && (fetchNear() || true)),
    // where the tyres touch the road, in the world: front left, front right, rear left, rear right
    contacts(out = CORNERS.map(() => new THREE.Vector3())) { root.updateMatrixWorld(); CORNERS.forEach((unused, k) => { out[k].copy(wheelFrames[k].wheel).applyMatrix4(body.matrixWorld); out[k].y = root.position.y; }); return out; },
    reset() { state.rollRate = state.pitchRate = 0; lastHand = NaN; }, dispose() { closed = true; ended.abort(); settle(false); root.removeFromParent(); for (const g of owned) g.dispose(); veils.dispose(); for (const m of [surface, skin, spokeSkin, shadowSkin, discMaterial, veilMaterial]) m.dispose(); } };
}
