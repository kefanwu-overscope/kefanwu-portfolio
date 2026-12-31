// STRAIGHT UP with real surfaces: painted concrete on the walls, poured concrete on the quay, a meadow on the islands, plants from pictures. Taken in by jet-place.js (list of the places: bench/patches.cjs, javelin).
import * as THREE from 'three';
import { CELLS, LOOK, SHEET, loadPlants } from './light-plants.js';
import { loadSurfaces } from './light-surface.js';
import { seeing } from './jet-build.js';

export async function loadReal(ctx) { // three pictures on a computer, two and the plants half as wide on a phone
  const names = ['concrete-painted-panels', 'grass-meadow', ...(ctx.lowTier ? [] : ['concrete-poured-panels'])], [plants, [wall, lawn, floor = wall]] = await Promise.all([loadPlants(ctx), loadSurfaces(ctx, names)]), grey = (s) => new THREE.Vector4(...s.mean, s.spec.relief * s.map.image.width / s.spec.metres[0] * 0.5);
  return { plants, uniforms: { rsWall: { value: wall.map }, rsWallN: { value: wall.relief }, rsWallK: { value: grey(wall) }, rsFloor: { value: floor.map }, rsFloorN: { value: floor.relief }, rsFloorK: { value: grey(floor) }, rsLawn: { value: lawn.map }, rsLawnN: { value: lawn.relief }, rsLawnK: { value: grey(lawn) } } };
}

// a panel has its own piece of the picture, some of them turned over: no two alike, and the joint hides where they meet. at: metres; wx, wy: its steps from pixel to pixel
export const REAL = `uniform sampler2D rsWall, rsWallN, rsFloor, rsFloorN, rsLawn, rsLawnN; uniform vec4 rsWallK, rsFloorK, rsLawnK; float away; const float RS = ${(1 / 2.78).toFixed(5)};
vec3 rsPiece(sampler2D map, sampler2D slope, vec4 k, vec2 way, vec2 cell, vec2 wx, vec2 wy, out vec2 lean_, out float light_) { float a = ph(cell + 3.1), b = ph(cell + 5.7), f = b < 0.5 ? -1.0 : 1.0; vec2 u = way * RS * vec2(f, 1.0) + vec2(a, b * 7.0), dx = wx * RS * vec2(f, 1.0), dy = wy * RS * vec2(f, 1.0); light_ = 0.5; lean_ = vec2(0.0); if (away < 42.0) { vec4 r = textureGrad(slope, u, dx, dy); lean_ = (r.rg - 0.5) * k.w * vec2(f, 1.0); light_ = r.b; } return textureGrad(map, u, dx, dy).rgb / k.rgb; }`;

/* ---------- trees ---------- */
const KINDS = [['oak', 8.6, 1], ['lime', 10.4, 1], ['maple', 9.0, 1], ['lime', 11.6, 0.66]], num = (x) => x.toFixed(4), pick = (f) => KINDS.map((k, i) => `${i ? `k < ${i}.5 ? ` : 'k < 0.5 ? '}${f(k)}`).slice(0, -1).join(' : ') + ` : ${f(KINDS[3])}`;
const CARD = `attribute vec4 aAt; attribute vec2 aSort; varying vec2 vAt; varying float vCell; varying vec4 vOwn; varying vec3 vP, vSide;
vec2 cardSize(float k) { return ${pick(([c, h, w]) => `vec2(${num(h * w * SHEET[c].size[0] / SHEET[c].size[1])}, ${num(h)})`)}; } float cardCell(float k) { return ${pick(([c]) => `${CELLS.indexOf(c)}.0`)}; }
vec3 card(vec3 side) { float k = floor(aSort.x), m = fract(aSort.y * 7.0) > 0.5 ? -1.0 : 1.0; vec2 z = cardSize(k) * aAt.w * vec2(0.92 + 0.16 * fract(aSort.y * 13.0), 1.0); vCell = cardCell(k); vOwn = vec4(m, fract(aSort.y * 29.0) * 6.2831853, 1.0, 1.0); vAt = vec2(0.5 + position.x * m, position.y); vSide = side; vP = aAt.xyz + side * position.x * z.x + vec3(0.0, position.y * z.y - 0.10, 0.0); return vP; }`;
export function realTrees({ plants, sun, light }) {
  return new THREE.ShaderMaterial({ fog: true, alphaToCoverage: true, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...plants.uniforms, uSun: { value: sun.clone() }, uPlain: seeing.uPlain }, vertexShader: `uniform vec3 uSun; varying vec3 vLow, vHigh; varying float vLit; precision highp sampler3D; precision highp sampler2DShadow;
#include <fog_pars_vertex>
${light}
${CARD}
void main() { vec3 to = cameraPosition - aAt.xyz; vec2 f = normalize(to.xz); vec3 side = vec3(f.y, 0.0, -f.x), p = card(side); float h = cardSize(floor(aSort.x)).y * aAt.w, in_; vec3 c = aAt.xyz + vec3(0.0, 0.6 * h, 0.0); vHigh = lrLight(c + vec3(0.0, 0.35 * h, 0.0), vec3(0.0, 1.0, 0.0), in_); vLow = lrLight(c, vec3(-f.x, -0.35, -f.y), in_); vLit = 0.5 * (lrSun(c + uSun * 0.55 * h, vec3(0.0)) + lrSun(c + uSun * 0.55 * h + side, vec3(0.0))); vec4 mvPosition = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
}`, fragmentShader: `uniform vec3 uSun; uniform float uPlain; varying vec3 vLow, vHigh; varying float vLit; ${LOOK}
#include <fog_pars_fragment>
void main() { vec4 t = plant(); float a = (t.a - 0.5) / max(fwidth(t.a), 0.10) + 0.5; if (a < 0.05 || (uPlain > 0.5 && a < 0.5)) discard; vec4 q = texture2D(uPlantFacing, atSheet); vec2 m = (q.xy * 2.0 - 1.0) * vec2(vOwn.x, 1.0); vec3 V = normalize(cameraPosition - vP), F = normalize(vec3(V.x, 0.0, V.z)), n = normalize(vSide * m.x + vec3(0.0, 1.0, 0.0) * m.y + F * sqrt(max(0.0, 1.0 - dot(m, m))));
	float nl = dot(n, uSun), front = smoothstep(-0.30, 0.95, nl), back = max(0.0, 0.5 - 0.5 * nl), into = pow(max(0.0, dot(-V, uSun)), 4.0), green = smoothstep(1.02, 1.35, t.g / max(t.r, 1e-3)), thin = 1.0 - 0.80 * q.z, low = smoothstep(0.0, 0.42, vAt.y);
	float grey = dot(t.rgb, vec3(0.2126, 0.7152, 0.0722)); vec3 leaf = max(vec3(0.0), mix(vec3(grey), t.rgb, 1.0 + 0.10 * green)) * pow(0.07 / (grey + 0.02), 0.28) * vec3(1.17, 1.05, 0.80) * (0.82 + 0.34 * fract(vOwn.y * 3.7));
	vec3 c = leaf * (vec3(5.6, 4.7, 3.3) * vLit * (1.0 * front * mix(0.5, 1.0, low) + vec3(1.05, 1.15, 0.40) * green * thin * back * (0.24 + 1.1 * into)) + 2.5 * mix(vLow, vHigh, clamp(vAt.y * 1.25 - 0.15, 0.0, 1.0)) * mix(0.60, 1.0, 0.5 + 0.5 * m.y) * mix(0.65, 1.0, low)); gl_FragColor = vec4(c, uPlain > 0.5 ? 1.0 : clamp(a, 0.0, 1.0)); // (the mirror has no soft edges: whole or not at all)
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}` });
}
// for the sun's picture of what stands: the same tree turned to the sun, a few gaps more than the picture has
export const realShade = ({ plants }) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...plants.uniforms }, vertexShader: `${CARD} void main() { gl_Position = projectionMatrix * viewMatrix * vec4(card(vec3(-0.9075, 0.0, -0.42)), 1.0); }`, fragmentShader: `${LOOK} void main() { float a = plant().a; vec2 q = vAt * vec2(19.0, 17.0) + vOwn.y; if (a < 0.5 || sin(q.x + 1.7 * sin(q.y * 0.9)) * sin(q.y + 1.3 * sin(q.x * 1.1)) > 0.80) discard; gl_FragColor = vec4(1.0); }` });
