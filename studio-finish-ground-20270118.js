import * as THREE from 'three';

// Two finishes of one cut and ground plate, as the brake disc's photographs show it (realism-20270118):
// ground: a face off a surface grinder: fine straight lines close together, crossed by a second set, each a little lighter or darker than the
//   next and tilted a little across its own way, so the light draws out along them; it stays a dull, dark iron and never a polish.
//   { axis: the face's normal, unit: the model's units to a millimetre, turn: degrees the first set stands from the y axis, cross: degrees
//     between the two sets, lines: how plain they are, tilt: how much they turn the light }
// streaks: the wall a jet of water and grit leaves: matt, sandy, with uneven streaks through the plate that lean and spread toward the side
//   the jet came out of. { axis, unit, faces: [low, high] where the plate lies along the axis, tone, lean }
// Schematic: the direction and pitch of the lines and streaks are drawn to look like the photographs, they are not measured.
// Every mark runs into its own mean before it is finer than the pixels. A slot asks for one in its source manifest; studio-finishes-20261223.js
// fetches this file with the first model that has such a slot.
const COORDINATES = (shader) => {
  if (shader.vertexShader.includes('vFinishAt')) return;
  shader.vertexShader = shader.vertexShader.replace('void main() {', 'varying vec3 vFinishAt;\nvarying vec3 vFinishNormal;\nvoid main() {')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvFinishAt = position;\n\tvFinishNormal = normal;');
  shader.fragmentShader = shader.fragmentShader.replace('void main() {', 'varying vec3 vFinishAt;\nvarying vec3 vFinishNormal;\nvoid main() {');
};
const NOISE = `
#ifndef PLATE_NOISE
#define PLATE_NOISE
float plateHash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float plateNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return 2.0 * mix(mix(plateHash(i), plateHash(i + vec2(1, 0)), f.x), mix(plateHash(i + vec2(0, 1)), plateHash(i + vec2(1, 1)), f.x), f.y) - 1.0; }
float plateSeen(float at) { return 1.0 - smoothstep(0.22, 0.6, fwidth(at)); }
#endif`;
const head = (shader, text) => { shader.fragmentShader = shader.fragmentShader.replace('void main() {', `${text}\nvoid main() {`); };
const square = (axis) => { const n = new THREE.Vector3().fromArray(axis).normalize(), u = new THREE.Vector3(0, 1, 0); if (Math.abs(n.y) > 0.9) u.set(0, 0, 1); u.addScaledVector(n, -u.dot(n)).normalize(); return [n, u, new THREE.Vector3().crossVectors(n, u)]; };

export function ground({ axis = [1, 0, 0], unit = 1, turn = 12, cross = 68, lines = 1, tilt = 1 } = {}) {
  const [n, u, v] = square(axis), way = (degrees) => { const a = degrees * Math.PI / 180; return u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v, Math.sin(a)); };
  const uniforms = { uGroundAxis: { value: n }, uGroundA: { value: way(turn) }, uGroundB: { value: way(turn + cross) }, uGround: { value: new THREE.Vector3(1 / unit, lines, tilt) } };
  return { name: 'ground', patch(shader) {
    COORDINATES(shader); Object.assign(shader.uniforms, uniforms);
    head(shader, `${NOISE}
uniform vec3 uGroundAxis;
uniform vec3 uGroundA;
uniform vec3 uGroundB;
uniform vec3 uGround;
// one set of lines: three sizes of them across (0.3, 0.8 and 2.6 mm), long along
float groundSet(vec3 at, vec3 way, float from) {
	float along = dot(at, way), over = dot(at, cross(uGroundAxis, way)) + from;
	return 0.42 * plateSeen(over * 3.3) * plateNoise(vec2(over * 3.3, along * 0.022 + from)) + 0.36 * plateSeen(over * 1.25) * plateNoise(vec2(over * 1.25, along * 0.012 + 7.0)) + 0.22 * plateSeen(over * 0.38) * plateNoise(vec2(over * 0.38, along * 0.006 + 19.0));
}`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
	vec3 groundAt = vFinishAt * uGround.x; float groundFace = smoothstep(0.8, 0.95, abs(dot(normalize(vFinishNormal), uGroundAxis)));
	float groundA = groundFace * groundSet(groundAt, uGroundA, 11.0), groundB = groundFace * groundSet(groundAt, uGroundB, 37.0);
	diffuseColor.rgb *= 1.0 + uGround.y * (0.40 * groundA + 0.24 * groundB);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
	roughnessFactor = clamp(roughnessFactor + 0.10 * uGround.y * max(0.0, groundA + 0.6 * groundB), 0.05, 1.0);`)
      .replace('#include <clearcoat_normal_fragment_begin>', `{
		// (the lines' ways as the eye has them: from how the place changes over the pixels)
		vec3 groundDx = dFdx(vViewPosition), groundDy = dFdy(vViewPosition); vec3 atDx = dFdx(groundAt), atDy = dFdy(groundAt);
		vec3 overA = cross(uGroundAxis, uGroundA), overB = cross(uGroundAxis, uGroundB);
		vec3 r1 = cross(groundDy, normal), r2 = cross(normal, groundDx); float area = dot(groundDx, r1);
		vec3 wayA = (r1 * dot(atDx, overA) + r2 * dot(atDy, overA)) * sign(area), wayB = (r1 * dot(atDx, overB) + r2 * dot(atDy, overB)) * sign(area);
		if (dot(wayA, wayA) > 1e-20 && dot(wayB, wayB) > 1e-20) normal = normalize(normal + 0.10 * uGround.z * (groundA * normalize(wayA) + 0.6 * groundB * normalize(wayB)));
	}
#include <clearcoat_normal_fragment_begin>`);
  } };
}

export function streaks({ axis = [1, 0, 0], unit = 1, faces = [0, 1], tone = 1, lean = 0.5 } = {}) {
  const [n, u, v] = square(axis), uniforms = { uStreakAxis: { value: n }, uStreakU: { value: u }, uStreakV: { value: v }, uStreak: { value: new THREE.Vector4(1 / unit, faces[0], 1 / (faces[1] - faces[0]), tone) }, uStreakLean: { value: lean } };
  return { name: 'streaks', patch(shader) {
    COORDINATES(shader); Object.assign(shader.uniforms, uniforms);
    head(shader, `${NOISE}
uniform vec3 uStreakAxis;
uniform vec3 uStreakU;
uniform vec3 uStreakV;
uniform vec4 uStreak;
uniform float uStreakLean;`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
	float streakDeep = clamp((dot(vFinishAt, uStreakAxis) - uStreak.y) * uStreak.z, 0.0, 1.0); vec3 streakAt3 = vFinishAt * uStreak.x;
	vec2 streakAt = vec2(dot(streakAt3, uStreakU), dot(streakAt3, uStreakV)); streakAt += uStreakLean * streakDeep * streakDeep;
	float streakWide = max(fwidth(streakAt.x), fwidth(streakAt.y));
	float streak = (1.0 - smoothstep(0.1, 0.3, streakWide)) * 0.6 * plateNoise(streakAt * 2.2 + 3.0) + (1.0 - smoothstep(0.25, 0.7, streakWide)) * 0.55 * plateNoise(streakAt * 0.9 + 17.0);
	float grit = (1.0 - smoothstep(0.05, 0.16, streakWide)) * plateNoise(streakAt * 5.0 + streakDeep * 21.0);
	diffuseColor.rgb *= 1.0 + uStreak.w * (0.42 * streak * (0.35 + 0.65 * streakDeep) + 0.12 * grit + 0.10 * (0.5 - streakDeep));`);
  } };
}
