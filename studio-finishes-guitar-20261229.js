import * as THREE from 'three';
import { CONTROLS, STRIP, STRIPS, STRIP_COLOURS, STRIP_FROM, UNIT } from './telecaster-frame-20261229.js';

// Finishes for the guitar (2026-12-29): finish.timber = 'body' | 'walnut' | 'maple' | 'board' | 'pearl'. All are drawn from the part's own place
// (its points, in millimetres), so the grain runs on through strips that are pushed together, and nothing has to be unwrapped.
//   body      walnut under three coats; coats.value = [brown, primer, white, 0]: how far along x (mm) each coat has come, soft at its front.
//             uv.x = 1 where the masks kept the wood bare. At rest all three have passed: the finished white guitar.
//   walnut    the bare strips
//   facets    true: its faces are lit one by one, and it has no inside (what the cutter has still to take)
//   section   for every solid of wood: { normal, d }: what lies beyond the plane is not drawn, and the solid's inside shows the cut face, flat, in
//             its own wood (the far skin is painted as the cut: a closed solid needs no cap)
// The controls (timberOf(material)) are uniforms: { coats: Vector4, section: Vector4 (a unit normal and its distance, mm), seams, wet }.
const FINISHES = new WeakMap();
export const timberOf = (material) => FINISHES.get(material) || null;
export const PASSED = 1e4;
const KIND = { body: 0, walnut: 1, maple: 2, board: 3, pearl: 4 };
const linear = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const strips = STRIP_COLOURS.map((rgb) => new THREE.Vector3(...rgb.map((v) => linear(v / 255))));

const HEAD = `
varying vec3 vTimberAt; varying float vTimberBare; varying vec3 vTimberFace;
uniform vec4 uTimberSection; uniform vec4 uTimberCoats; uniform float uTimberSeams;
uniform vec3 uTimberStrips[${STRIPS}];
float timberHash(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float timberNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(timberHash(i), timberHash(i + vec2(1.0, 0.0)), f.x), mix(timberHash(i + vec2(0.0, 1.0)), timberHash(i + vec2(1.0, 1.0)), f.x), f.y); }
// long grain along x: slow bands that wander, and short dark pores; faded where they would come closer than the screen shows
float timberGrain(vec3 p, float seed, float pores) {
	float across = p.y * 0.9 + p.z * 0.62 + seed * 17.3, along = p.x * 0.011 + seed * 5.1;
	float wander = 2.6 * timberNoise(vec2(along * 1.7, across * 0.05 + seed));
	float band = timberNoise(vec2(along, across * 0.34 + wander)), fine = timberNoise(vec2(p.x * 0.03 + seed, across * 1.9 + wander * 2.0));
	float pore = timberNoise(vec2(p.x * 0.13 + seed * 3.0, across * 3.6));
	float shown = 1.0 - smoothstep(0.25, 0.9, fwidth(across * 3.6));
	return 0.62 * (band - 0.5) + shown * (0.34 * (fine - 0.5) - pores * smoothstep(0.62, 0.95, pore));
}
vec3 timberWalnut(vec3 p, out float seam) {
	float n = clamp((${STRIP_FROM.toFixed(2)} - p.y) / ${STRIP.toFixed(2)}, 0.0, ${(STRIPS - 0.001).toFixed(3)}), k = floor(n);
	vec3 tone = uTimberStrips[int(k)];
	float d = min(fract(n), 1.0 - fract(n)) * ${STRIP.toFixed(2)};
	seam = (1.0 - smoothstep(0.12, 0.12 + max(0.35, 1.2 * fwidth(p.y)), d)) * step(0.5, n) * step(n, ${(STRIPS - 0.5).toFixed(1)});
	return tone * (1.0 + 0.95 * timberGrain(p, k * 1.37 + 0.3, 0.42));
}
// (end grain drinks the light: the strips' ends, and the body's sides where they cross the grain)
float timberEnd(vec3 face) { return 1.0 - 0.42 * smoothstep(0.5, 0.95, abs(face.x)); }
`;

export function installGuitarFinish(material, source) {
  const kind = KIND[source?.finish?.timber];
  if (kind === undefined || !material.isMeshPhysicalMaterial || FINISHES.has(material)) return null;
  if (source.finish.specular !== undefined) material.specularIntensity = source.finish.specular;
  const controls = { coats: { value: new THREE.Vector4(PASSED, PASSED, PASSED, 0) }, section: { value: new THREE.Vector4(0, 0, 1, PASSED) }, seams: { value: 1 }, strips: { value: strips } };
  const facets = Boolean(source.finish.facets); if (facets) material.flatShading = true; // (a skin whose points slide: each face its own light, either way round)
  const patch = (shader) => {
    Object.assign(shader.uniforms, { uTimberCoats: controls.coats, uTimberSection: controls.section, uTimberSeams: controls.seams, uTimberStrips: controls.strips });
    const bare = kind === 0;
    shader.vertexShader = shader.vertexShader.replace('void main() {', `varying vec3 vTimberAt; varying float vTimberBare; varying vec3 vTimberFace;\nvoid main() {`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n\tvTimberAt = position * ${(1 / UNIT).toFixed(6)}; vTimberFace = normal; vTimberBare = ${bare ? 'uv.x' : '0.0'};`);
    const look = {
      0: `	float seam; vec3 wood = timberWalnut(at, seam); wood *= (1.0 - 0.5 * seam * uTimberSeams) * timberEnd(timberCut ? uTimberSection.xyz : normalize(vTimberFace));
		if (timberCut) { diffuseColor.rgb = wood; timberRough = 0.7; }
		else {
			float edge = at.x + 16.0 * (timberNoise(at.yz * 0.035 + 3.0) - 0.5) + 7.0 * (timberNoise(at.xy * 0.11) - 0.5);
			vec3 on = (1.0 - vTimberBare) * smoothstep(vec3(-70.0, -210.0, -70.0), vec3(0.0), uTimberCoats.xyz - edge);
			// (the sealer: espresso, uneven, darker where it lay thicker, the wood's own strips and grain still in it; then a mist of primer that closes in patches)
			float thick = timberNoise(vec2(at.x * 0.012 + 4.0, at.y * 0.045)) * 0.6 + timberNoise(at.xy * 0.021 + 11.0) * 0.4, streak = timberGrain(at, 1.0, 0.3);
			vec3 brown = mix(vec3(0.054, 0.030, 0.0185), vec3(0.027, 0.0155, 0.0105), smoothstep(0.2, 0.8, thick)) * (0.72 + 2.8 * dot(wood, vec3(0.3333))) * (1.0 + 0.9 * streak);
			float patchy = 0.55 * timberNoise(vec2(at.x * 0.02 + 7.0, at.y * 0.07)) + 0.12 * streak, veil = smoothstep(0.0, 0.4, on.y) * clamp(0.16 + 0.5 * patchy, 0.0, 0.5); on.y = mix(veil, 1.0, smoothstep(0.42 + 0.3 * patchy, 0.95, on.y));
			diffuseColor.rgb = mix(mix(mix(wood, brown, on.x), vec3(0.56, 0.565, 0.57), on.y), diffuseColor.rgb, on.z);
			timberRough = mix(mix(mix(0.62, 0.4, on.x), 0.8, on.y), roughnessFactorOwn, on.z);
		}`,
      1: `	float seam; diffuseColor.rgb = timberWalnut(at, seam) * (1.0 - 0.5 * seam * uTimberSeams)${facets ? '' : ' * timberEnd(timberCut ? uTimberSection.xyz : normalize(vTimberFace))'}; timberRough = timberCut ? 0.7 : 0.62;`,
      2: `	diffuseColor.rgb *= 1.0 + 0.16 * timberGrain(at, 2.0, 0.12); timberRough = timberCut ? 0.7 : roughnessFactorOwn;`,
      3: `	diffuseColor.rgb *= 1.0 + 1.1 * timberGrain(at * vec3(1.0, 1.5, 1.0), 4.0, 0.5); timberRough = roughnessFactorOwn;`,
      // (a celluloid-like pearl: flakes that overlap, each with its own shade)
      4: `	float best = 0.0, second = 0.0;
		for (int layer = 0; layer < 2; layer++) {
			vec2 q = at.xy * (layer == 0 ? 0.085 : 0.17) + float(layer) * 7.7; q += 0.9 * vec2(timberNoise(q * 1.7), timberNoise(q * 1.7 + 9.0));
			vec2 cell = floor(q); float near = 9.0, shade = 0.0;
			for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) { vec2 c = cell + vec2(float(i), float(j)); vec2 o = c + vec2(timberHash(c), timberHash(c + 31.7)) - q; float d = dot(o, o); if (d < near) { near = d; shade = timberHash(c + 77.0); } }
			if (layer == 0) best = shade; else second = shade;
		}
		float sheen = 0.55 * best + 0.45 * second; diffuseColor.rgb *= 0.72 + 0.62 * sheen; diffuseColor.rgb += vec3(0.10, 0.012, 0.02) * smoothstep(0.72, 1.0, sheen); timberRough = roughnessFactorOwn;`,
    }[kind];
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', `${HEAD}\nfloat timberRough = 0.5; bool timberCut = false;\nvoid main() {\n	if (dot(vTimberAt, uTimberSection.xyz) > uTimberSection.w) discard;`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n	{ float roughnessFactorOwn = roughness; vec3 at = vTimberAt; timberCut = ${facets ? 'false' : '!gl_FrontFacing'};
		// (the cut face lies in the plane: the eye's ray is followed back to it, so its grain is the one there)
		if (timberCut) { vec3 ray = timberRay; float down = dot(ray, uTimberSection.xyz); if (abs(down) > 1e-4) at += ray * (uTimberSection.w - dot(at, uTimberSection.xyz)) / down; }\n	${look} }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n	roughnessFactor = timberRough;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n	if (timberCut) normal = normalize(vTimberCutNormal);');
    // (the ray and the plane's own normal, in the part's frame and the eye's)
    shader.vertexShader = shader.vertexShader.replace('varying vec3 vTimberAt;', 'uniform vec4 uTimberSection; varying vec3 vTimberRay; varying vec3 vTimberCutNormal; varying vec3 vTimberAt;')
      .replace('#include <project_vertex>', `#include <project_vertex>\n	{ mat3 turn = mat3(modelViewMatrix); vec3 toward = isPerspectiveMatrix(projectionMatrix) ? mvPosition.xyz : vec3(0.0, 0.0, -1.0); vTimberRay = toward * turn; vTimberCutNormal = turn * uTimberSection.xyz; }`);
    shader.fragmentShader = shader.fragmentShader.replace('varying vec3 vTimberAt;', 'varying vec3 vTimberRay; varying vec3 vTimberCutNormal; varying vec3 vTimberAt;').replaceAll('timberRay;', 'normalize(vTimberRay);');
  }, name = `guitar-finish-2:${source.finish.timber}${facets ? '-facets' : ''}`;
  FINISHES.set(material, Object.assign(controls, { patch, key: name })); CONTROLS[source.finish.timber].push(controls);
  const own = Object.hasOwn(material, 'onBeforeCompile') ? material.onBeforeCompile : null, ownKey = own ? material.customProgramCacheKey() : 'plain';
  material.onBeforeCompile = (shader, renderer) => { own?.call(material, shader, renderer); patch(shader, renderer); };
  material.customProgramCacheKey = () => `${ownKey}|${name}`;
  material.needsUpdate = true;
  return controls;
}
