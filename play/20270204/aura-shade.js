// HEAVY DUTY (aura): what the works is made of. One lit material for everything that stands still, told apart by a number at each corner (aKind), and what the floors have on top of a plain picture: wet places and what they mirror.
// Light comes from the shared light room (light-room.js); sky and sun from jet-air.js.
import * as THREE from 'three';
import { seeThrough } from './jet-build.js';
import { PUDDLES } from './aura-course.js';

export const KIND = Object.freeze({ paint: 0, glass: 1, light: 2, mark: 3, steel: 4, panel: 5, rib: 6, card: 7, wood: 8, rubber: 9, slat: 10 });
// what each throws back into the room, for the light room's grid
export const TINT = 'if (vKind > 0.5 && vKind < 1.5) c = vec3(0.04, 0.05, 0.06); else if (vKind > 1.5 && vKind < 2.5) { glow = 3.0; c *= 0.9; } if (m.y < -0.9 && vAt.y > 3.6 && vKind > 4.5 && vKind < 5.5) { c = vec3(0.86, 0.80, 0.70); glow = 1.7; }' /* (the lamps are thin strips that a coarse grid sees now and then only: for it the whole ceiling shines a little instead) */;

const COMMON = `varying float vKind; varying vec2 vM; varying vec3 vWorld;
float auH(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float auN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(auH(i), auH(i + vec2(1, 0)), f.x), mix(auH(i + vec2(0, 1)), auH(i + vec2(1, 1)), f.x), f.y); }
float auLine(float x, float every, float wide, float px) { float d = abs(fract(x / every + 0.5) - 0.5) * every; return (1.0 - smoothstep(wide, wide + px * 1.5, d)) * min(1.0, 2.0 * wide / px); }`;

// thins: whatever stands between the eye and the robot goes thin, dot by dot
export function createWorks({ own, textures, thins = true }) {
  const m = own(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0 })), uniforms = { ...textures.uniforms }; m.customProgramCacheKey = () => `aura-works${thins ? '-thin' : ''}`; m.onBeforeCompile = (s) => {
    if (thins) seeThrough(s); Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace('void main() {', 'attribute float aKind; varying float vKind; varying vec2 vM; varying vec3 vWorld;\nvoid main() { vKind = aKind; vM = uv; vWorld = position;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', `${COMMON}\n${textures.glsl}\nvoid main() {`).replace('#include <color_fragment>', `#include <color_fragment>
	vec2 auW = fwidth(vM) + 1e-5; float auRough = 0.46, auMetal = 0.0, auLift = 0.0, auLiftY = 0.0, k_ = floor(vKind + 0.5); vec3 auGlow = vec3(0.0); vec2 mx = dFdx(vM), my = dFdy(vM); vec4 fine = textureGrad(lrGrain, vM * 0.9, mx * 0.9, my * 0.9), broad = textureGrad(lrGrain, vM * 0.13, mx * 0.13, my * 0.13);
	if (k_ < 0.5) { auRough = 0.40 + 0.10 * (fine.r - 0.5) + 0.05 * broad.g; diffuseColor.rgb *= 0.97 + 0.05 * broad.g; }
	else if (k_ < 1.5) { diffuseColor.rgb = vec3(0.018, 0.024, 0.030); auRough = 0.05; }
	else if (k_ < 2.5) { auGlow = diffuseColor.rgb * 2.6; diffuseColor.rgb *= 0.2; auRough = 0.3; }
	else if (k_ < 3.5) { diffuseColor.rgb *= 0.90 + 0.14 * fine.r; auRough = 0.42 + 0.16 * (fine.r - 0.5); }
	else if (k_ < 4.5) { auMetal = 0.9; auRough = 0.34 + 0.16 * (fine.a - 0.5); diffuseColor.rgb *= 0.95 + 0.1 * broad.g; }
	else if (k_ < 5.5) { vec2 cell = floor(vec2(vM.x / 1.2 + 0.5, vM.y / 3.1 + 0.5)); float j = max(auLine(vM.x, 1.2, 0.006, auW.x), auLine(vM.y, 3.1, 0.006, auW.y)); diffuseColor.rgb *= (0.965 + 0.045 * auH(cell)) * (0.975 + 0.04 * broad.g) * (1.0 - 0.5 * j); auRough = 0.55 + 0.1 * (auH(cell + 3.0) - 0.5); }
	else if (k_ < 6.5) { float u = fract(vM.x / 0.24), far = smoothstep(0.070, 0.022, auW.x); auLift = far * (smoothstep(0.10, 0.17, u) * (1.0 - smoothstep(0.17, 0.24, u)) - smoothstep(0.60, 0.67, u) * (1.0 - smoothstep(0.67, 0.74, u))) * 1.1; diffuseColor.rgb *= mix(0.93, mix(0.80, 1.0, smoothstep(0.12, 0.22, u) * (1.0 - smoothstep(0.62, 0.72, u))), far) * (0.96 + 0.06 * broad.g); auRough = 0.44; }
	else if (k_ < 7.5) { diffuseColor.rgb *= 0.92 + 0.10 * fine.b + 0.05 * broad.g; auRough = 0.86; }
	else if (k_ < 8.5) { float at = vM.y / 0.12, plank = floor(at), edge = auLine(vM.y, 0.12, 0.004, auW.y); vec4 g = textureGrad(lrGrain, vec2(vM.y * 2.0 + plank * 0.37, vM.x * 0.22), vec2(mx.y * 2.0, mx.x * 0.22), vec2(my.y * 2.0, my.x * 0.22)); diffuseColor.rgb *= (0.84 + 0.20 * auH(vec2(plank, 3.0))) * (0.86 + 0.26 * g.b) * (1.0 - 0.55 * edge); auRough = 0.74; }
	else if (k_ < 9.5) { auRough = 0.86; diffuseColor.rgb *= 0.9 + 0.2 * fine.r; }
	else { float u = fract(vM.y / 0.11), far = smoothstep(0.030, 0.009, auW.y); auLiftY = far * (0.5 - u) * 1.3; diffuseColor.rgb *= mix(0.94, 0.80 + 0.25 * smoothstep(0.0, 0.25, u), far); auRough = 0.42; auMetal = 0.15; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(auRough, 0.04, 1.0);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = auMetal;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += auGlow;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
	if (auLift != 0.0 || auLiftY != 0.0) { vec3 rx = dFdx(-vViewPosition), ry = dFdy(-vViewPosition); float s_ = sign(mx.x * my.y - my.x * mx.y); vec3 T = normalize((rx * my.y - ry * mx.y) * s_ + 1e-9), B = normalize((ry * mx.x - rx * my.x) * s_ + 1e-9); normal = normalize(normal - T * auLift * 0.55 - B * auLiftY * 0.55); }`); }; m.userData.uniforms = uniforms; return m;
}

// What a floor has over its picture. wet: puddles of the yard; shine: how smooth its paint is; shared: what createMirror gives (computers only)
export function onFloor(material, { shared, wet = false, shine = 0, key = '' }) {
  const was = material.onBeforeCompile, name = material.customProgramCacheKey.call(material); material.onBeforeCompile = function (s, r) { was.call(this, s, r); Object.assign(s.uniforms, shared);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D uMirror; uniform mat4 uMirrorTo; uniform vec2 uMirrorHow; uniform float uFloorAt; float auWet = 0.0;
float auPool(vec2 p) { float w = 0.0; ${wet ? PUDDLES.map(([x, z, a, b]) => `{ vec2 q = (p - vec2(${x.toFixed(2)}, ${z.toFixed(2)})) / vec2(${a.toFixed(2)}, ${b.toFixed(2)}); float t = atan(q.y, q.x); w = max(w, 1.0 - length(q) - 0.10 * sin(3.0 * t + ${x.toFixed(1)}) - 0.06 * sin(7.0 * t + ${z.toFixed(1)})); }`).join(' ') : ''} return smoothstep(0.0, 0.10, w); }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
	vec3 auAt = ((vec4(-vViewPosition, 1.0) - viewMatrix[3]) * viewMatrix).xyz; ${wet ? 'auWet = auPool(auAt.xz); diffuseColor.rgb *= mix(1.0, 0.42, auWet); roughnessFactor = mix(roughnessFactor, 0.05, auWet);' : ''} roughnessFactor = clamp(roughnessFactor - ${shine.toFixed(3)} * (1.0 - auWet), 0.05, 1.0);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n\t${wet ? 'normal = normalize(mix(normal, normalize(vNormal), 0.94 * auWet));' : ''}`)
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
	if (uMirrorHow.x > 0.5 && abs(auAt.y - uFloorAt) < 0.05) { vec3 wn = transformNormalByInverseViewMatrix(normal, viewMatrix); vec4 at = uMirrorTo * vec4(auAt, 1.0); radiance = mix(radiance, textureLod(uMirror, at.xy / at.w + wn.xz * 0.05, clamp(material.roughness * uMirrorHow.y, 0.0, 6.0)).rgb * mix(1.0, 2.6, auWet), smoothstep(0.62, 0.40, material.roughness)); }`); };
  material.customProgramCacheKey = () => `${name}|floor${wet ? 'w' : ''}${shine}${key}`; return material;
}

// What a smooth floor throws back: the scene once more from below the floor, everything under the floor cut away, half as large and with softer copies of itself.
export function createMirror({ own, renderer, share = 0.5 }) {
  const V = THREE.Vector3, target = own(new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter })), eye = new THREE.PerspectiveCamera(), size = new THREE.Vector2(), plane = new THREE.Plane(), clip = new THREE.Vector4(), q = new THREE.Vector4(), turn = new THREE.Matrix4(), at = new V(), to = new V(), UP = new V(0, 1, 0), none = own(new THREE.DataTexture(new Uint8Array(4), 1, 1)); none.needsUpdate = true; // (its own picture must not be read while it is drawn)
  const shared = { uMirror: { value: target.texture }, uMirrorTo: { value: new THREE.Matrix4() }, uMirrorHow: { value: new THREE.Vector2(0, 7.5) }, uFloorAt: { value: 0 } };
  return { shared, target, off() { shared.uMirrorHow.value.x = 0; }, draw(scene, camera, floor, hide) {
    renderer.getDrawingBufferSize(size); const w = Math.max(8, Math.round(size.x * share)), h = Math.max(8, Math.round(size.y * share)); if (target.width !== w || target.height !== h) target.setSize(w, h); camera.updateMatrixWorld(); turn.extractRotation(camera.matrixWorld); at.setFromMatrixPosition(camera.matrixWorld);
    to.set(0, 0, -1).applyMatrix4(turn).add(at); to.y = 2 * floor - to.y; at.y = 2 * floor - at.y; eye.position.copy(at); eye.up.set(0, 1, 0).applyMatrix4(turn).reflect(UP); eye.lookAt(to); eye.near = camera.near; eye.far = camera.far; eye.updateMatrixWorld(); eye.projectionMatrix.copy(camera.projectionMatrix);
    shared.uMirrorTo.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse); shared.uFloorAt.value = floor;
    plane.set(UP, -(floor + 0.002)).applyMatrix4(eye.matrixWorldInverse); clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant); const e = eye.projectionMatrix.elements; q.set((Math.sign(clip.x) + e[8]) / e[0], (Math.sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); clip.multiplyScalar(2 / clip.dot(q)); e[2] = clip.x; e[6] = clip.y; e[10] = clip.z + 1; e[14] = clip.w; eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();
    const { shadowMap, autoClear } = renderer, was = shadowMap.autoUpdate, tone = renderer.toneMapping, before = renderer.getRenderTarget(); shared.uMirrorHow.value.x = 0; shared.uMirror.value = none; shadowMap.autoUpdate = false; renderer.toneMapping = THREE.NoToneMapping; renderer.autoClear = true; hide(true); renderer.setRenderTarget(target); renderer.render(scene, eye); renderer.setRenderTarget(before); hide(false); renderer.toneMapping = tone; shadowMap.autoUpdate = was; renderer.autoClear = autoClear; shared.uMirror.value = target.texture; shared.uMirrorHow.value.x = 1; } };
}
