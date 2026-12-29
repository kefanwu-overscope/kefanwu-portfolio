import * as THREE from 'three';
import { CONTROLS, SPRAY, STRIP, STRIPS, STRIP_COLOURS, STRIP_FROM, TOP, UNIT } from './telecaster-frame-20261229.js';

// Finishes for the guitar (2026-12-29): finish.timber = 'body' | 'walnut' | 'maple' | 'board' | 'pearl', and for the education kit 'foil' | 'printed'. All are drawn from the part's own place
// (its points, in millimetres), so the grain runs on through strips that are pushed together, and nothing has to be unwrapped.
//   body      walnut under three coats, each sprayed on in strokes across the body (SPRAY in the frame: the can's way, the tour's rig moves the can along it);
//             coats.value = [brown, primer, white, 0]: how many strokes of each coat are done (3.4: the fourth is on its way); far above their number: all there.
//             uv.x = 1 where the masks kept the wood bare. At rest all three have passed: the finished white guitar.
//   walnut    the bare strips
//   foil      copper tape laid in strips (TAPE: where one ends on the next) and pressed down by hand: smooth between a few sharp folds, whose edges catch the light
//   mirror    a flat plate of polished chrome. A flat mirror under a parallel view shows one single spot of its surroundings, so it would be one flat grey: here its
//             flat faces look into a room that is near (ROOM), and a soft gradient, dark to light, runs across them and moves as the view turns. Its rounded edges keep the page's own light
//   printed   a part printed layer by layer along z: every layer a little lighter or darker than the next, and on top the lines of the last one at 45 degrees
//   facets    true: its faces are lit one by one, and it has no inside (what the cutter has still to take)
//   section   for every solid of wood: { normal, d }: what lies beyond the plane is not drawn, and the solid's inside shows the cut face, flat, in
//             its own wood (the far skin is painted as the cut: a closed solid needs no cap)
// The controls (timberOf(material)) are uniforms: { coats: Vector4, section: Vector4 (a unit normal and its distance, mm), seams, wet }.
const FINISHES = new WeakMap();
export const timberOf = (material) => FINISHES.get(material) || null;
export const PASSED = 1e4;
const KIND = { body: 0, walnut: 1, maple: 2, board: 3, pearl: 4, foil: 5, printed: 6, mirror: 7 };
const linear = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const strips = STRIP_COLOURS.map((rgb) => new THREE.Vector3(...rgb.map((v) => linear(v / 255))));

const ROOM = { 5: { size: 82, much: 0.8, dim: '0.17, 0.145, 0.125' }, 7: { size: 205, much: 1, dim: '0.150, 0.137, 0.126' } }; // (size: mm of a face from one bright side of the room to the next; much: how much of what it mirrors is that room; dim: the room's dim side)
const TAPE = 30, TAPE_FROM = -15; // the strips over the pockets' floors, across y (tools/education-20270103/parts.mjs), mm
const HEAD = `
varying vec3 vTimberAt; varying float vTimberBare; varying vec3 vTimberFace;
uniform vec4 uTimberSection; uniform vec4 uTimberCoats; uniform float uTimberSeams;
uniform vec3 uTimberStrips[${STRIPS}];
float timberHash(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float timberNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(timberHash(i), timberHash(i + vec2(1.0, 0.0)), f.x), mix(timberHash(i + vec2(0.0, 1.0)), timberHash(i + vec2(1.0, 1.0)), f.x), f.y); }
// Long grain along x: growth lines that wander a little, close together in one part of a strip and wide in another; and the wood's pores, short dark
// strokes along the grain, each about a fifth of a millimetre wide. Both fade to their mean where the screen cannot show them.
float timberGrain(vec3 p, float seed, float pores) {
	float turned = timberHash(vec2(seed, 7.7)) - 0.5, lie = sign(turned) * (0.55 + 0.8 * abs(turned)), across = p.y * cos(lie) + p.z * sin(lie) + seed * 37.3, along = p.x + seed * 211.0;
	float wander = 5.0 * timberNoise(vec2(along * 0.0075, across * 0.035)) + 1.1 * timberNoise(vec2(along * 0.028, across * 0.11 + 9.0));
	float ring = across + wander, broad = timberNoise(vec2(along * 0.004, ring * 0.16)), line = timberNoise(vec2(along * 0.006 + 40.0, ring * 1.05)), hair = timberNoise(vec2(along * 0.016 + 80.0, ring * 3.4));
	float px = fwidth(ring), tone = 0.62 * (broad - 0.5) + 0.46 * (line - 0.5) * (1.0 - smoothstep(0.35, 1.1, px)) + 0.2 * (hair - 0.5) * (1.0 - smoothstep(0.1, 0.32, px)), dark = 0.0;
	for (int layer = 0; layer < 2; layer++) {
		float n = float(layer), row = ring * 1.9 + n * 13.7, r = floor(row), at = along * (0.105 + 0.05 * n) + 31.0 * timberHash(vec2(r, 3.1 + n)), c = floor(at), rnd = timberHash(vec2(c + 5.0, r + 17.0 * n));
		float half_ = 0.05 + 0.1 * timberHash(vec2(r, c + 2.0)), off = abs(fract(row) - 0.25 - 0.5 * timberHash(vec2(c, r + 9.0))), w = fwidth(row), covers = clamp(2.0 * half_ / max(w, 1e-4), 0.0, 1.0);
		float lies = 1.0 - smoothstep(half_ - 0.5 * w, half_ + 0.5 * w + 0.02, off), ends = smoothstep(0.02, 0.12, fract(at)) * (1.0 - smoothstep(0.45 + 0.4 * rnd, 0.6 + 0.4 * rnd, fract(at)));
		dark += step(0.52, rnd) * ends * mix(2.0 * half_, lies * covers, 1.0 - smoothstep(0.55, 1.3, w));
	}
	return tone - pores * min(dark, 1.0);
}
vec3 timberWalnut(vec3 p, out float seam) {
	p.y -= 0.05 * vTimberFace.y * step(0.9, abs(vTimberFace.y)); // (a strip's own side lies on the line between two strips: it is its own)
	float n = clamp((${STRIP_FROM.toFixed(2)} - p.y) / ${STRIP.toFixed(2)}, 0.0, ${(STRIPS - 0.001).toFixed(3)}), k = floor(n);
	vec3 tone = uTimberStrips[int(k)];
	float d = min(fract(n), 1.0 - fract(n)) * ${STRIP.toFixed(2)};
	seam = (1.0 - smoothstep(0.08, 0.08 + max(0.3, 1.2 * fwidth(p.y)), d)) * step(0.5, n) * step(n, ${(STRIPS - 0.5).toFixed(1)});
	// (each strip has its own warmth, and a slow change of colour along it, from purple-brown to straw)
	float grain = timberGrain(p, k * 1.37 + 0.3, 0.5), drift = timberNoise(vec2(p.x * 0.006 + k * 3.7, p.y * 0.05 + k)) - 0.5;
	return tone * (1.0 + 0.95 * grain) * mix(vec3(1.0), vec3(1.16, 0.98, 0.82), drift + 0.35 * (timberHash(vec2(k, 2.2)) - 0.5));
}
// How much of a coat lies at a place after so many strokes: full under the can's way, thinner toward the next, a mist at the front.
float timberSprayed(vec3 p, float done) {
	if (done <= 0.0) return 0.0; if (done > 50.0) return 1.0;
	float mist = timberNoise(p.xy * 0.55) - 0.5, slow = timberNoise(p.xy * 0.07 + 5.0) - 0.5, bare = 1.0;
	for (int k = 0; k < ${SPRAY.strokes}; k++) {
		float stroke = float(k); if (done <= stroke) break;
		float way = ${SPRAY.from.toFixed(1)} + stroke * ${((SPRAY.to - SPRAY.from) / (SPRAY.strokes - 1)).toFixed(4)}, off = p.x - way; if (k == 0) off = max(off, 0.0); if (k == ${SPRAY.strokes - 1}) off = min(off, 0.0);
		float side = k % 2 == 0 ? 1.0 : -1.0, u = clamp((done - stroke) / ${SPRAY.cross.toFixed(2)}, 0.0, 1.0), front = -${SPRAY.half.toFixed(1)} + ${(2 * SPRAY.half).toFixed(1)} * u * u * (3.0 - 2.0 * u);
		bare *= 1.0 - (1.0 - smoothstep(24.0, 62.0, abs(off) + 16.0 * mist + 14.0 * slow)) * smoothstep(-34.0, 6.0, front - side * p.y + 14.0 * mist + 10.0 * slow);
	}
	return 1.0 - bare;
}
// Foil smoothed down by hand: wide fields that lie nearly flat, each its own way, and fine wrinkles that run through them where it had to give (much: 0 to 1).
// xy: how the face leans, z: 1 on a wrinkle's crest.
vec3 timberFoil(vec2 p, float much) {
	float px = fwidth(p.x) + fwidth(p.y); vec3 sum = vec3(0.0);
	{
		vec2 q = (p + 5.0 * vec2(timberNoise(p * 0.07), timberNoise(p * 0.07 + 7.0))) * 0.062, cell = floor(q), a = vec2(9.0), b = vec2(9.0), who = vec2(0.0);
		for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) {
			vec2 c = cell + vec2(float(i), float(j)), o = c + 0.12 + 0.76 * vec2(timberHash(c + 3.3), timberHash(c + 31.7)) - q;
			if (dot(o, o) < dot(a, a)) { b = a; a = o; who = c; } else if (dot(o, o) < dot(b, b)) b = o;
		}
		sum.xy += (vec2(timberHash(who + 9.0), timberHash(who + 21.0)) - 0.5) * 0.2 * smoothstep(0.0, 0.16, dot(0.5 * (a + b), normalize(b - a + 1e-5)));
	}
	p += 1.9 * vec2(timberNoise(p * 0.42 + 3.0), timberNoise(p * 0.42 + 11.0));
	for (int k = 0; k < 3; k++) {
		// (a wrinkle: where a wandering height crosses its middle; off: how far from there, in mm)
		float n = float(k), often = 0.1 * pow(2.0, n), turn = 0.9 + 1.3 * n, ca = cos(turn), sa = sin(turn), e = 0.06;
		vec2 q = vec2(0.55 * (ca * p.x + sa * p.y), 1.9 * (ca * p.y - sa * p.x)) * often + 17.0 * n; float h = timberNoise(q); vec2 up = vec2(timberNoise(q + vec2(e, 0.0)) - h, timberNoise(q + vec2(0.0, e)) - h) / e * often; up = vec2(ca * 0.55 * up.x - sa * 1.9 * up.y, sa * 0.55 * up.x + ca * 1.9 * up.y);
		float steep = length(up) + 1e-4, off = (h - 0.5) / steep, wide = max(0.5 - 0.1 * n, 0.6 * px), edge = off / wide, there = smoothstep(0.62 - 0.55 * much, 0.95 - 0.5 * much, timberNoise(p * 0.12 + 23.0 * n)) * smoothstep(0.02, 0.08, steep / often * 0.2) * min(1.0, 0.45 / wide) * (1.0 - 0.3 * n * (1.0 - much));
		sum += there * vec3(-up / steep * 0.3 * edge * exp(1.0 - 1.4 * edge * edge), 0.7 * exp(-3.0 * edge * edge));
		sum.xy += up / often * 0.045 * (0.3 + much) * (1.0 - smoothstep(0.3, 1.0, px * often));
	}
	return sum;
}
// The room a polished flat face looks into, near enough that every place on the face sees another part of it: from a dim side to a bright one, slowly, and back again over
// a softer edge; a little warm, warmer where it is dim. at: the place, mm; look: the mirrored ray, in the eye's frame.
vec3 timberRoom(vec3 at, vec3 look, float size, vec3 dim) {
	float s = dot(at.xy, vec2(0.92, 0.55)) / size + 0.55 * look.x + 0.32 * look.z + 0.045 * (timberNoise(at.xy * 0.035) - 0.5), u = fract(s), light = smoothstep(0.0, 0.66, u) * (1.0 - smoothstep(0.72, 1.0, u));
	return mix(dim, vec3(1.02, 0.99, 0.945), light);
}
// (one line of the printer after the other, each its own tone; coarser bands where the screen cannot show a single line)
float timberLines(float at, float seed) {
	float px = fwidth(at), sum = 0.0; for (int k = 0; k < 4; k++) { float n = pow(2.7, float(k)), a = at / n; sum += (0.5 - 0.1 * float(k)) * (timberNoise(vec2(a, seed + 3.0 * float(k))) - 0.5) * (1.0 - smoothstep(0.3, 0.9, px / n)); } return sum;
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
      0: `	float seam; vec3 wood = timberWalnut(at, seam); wood *= (1.0 - 0.4 * seam * uTimberSeams) * timberEnd(timberCut ? uTimberSection.xyz : normalize(vTimberFace));
		if (timberCut) { diffuseColor.rgb = wood; timberRough = 0.7; }
		else {
			vec3 on = (1.0 - vTimberBare) * vec3(timberSprayed(at, uTimberCoats.x), timberSprayed(at, uTimberCoats.y), timberSprayed(at, uTimberCoats.z));
			// (the sealer: espresso, uneven, darker where it lay thicker, the wood's own strips and grain still in it; then a mist of primer that closes in patches)
			float thick = timberNoise(vec2(at.x * 0.012 + 4.0, at.y * 0.045)) * 0.6 + timberNoise(at.xy * 0.021 + 11.0) * 0.4, streak = timberGrain(at, 1.0, 0.3);
			vec3 brown = mix(vec3(0.054, 0.030, 0.0185), vec3(0.027, 0.0155, 0.0105), smoothstep(0.2, 0.8, thick)) * (0.72 + 2.8 * dot(wood, vec3(0.3333))) * (1.0 + 0.9 * streak);
			float patchy = 0.55 * timberNoise(vec2(at.x * 0.02 + 7.0, at.y * 0.07)) + 0.12 * streak, veil = smoothstep(0.0, 0.4, on.y) * clamp(0.16 + 0.5 * patchy, 0.0, 0.5); on.y = mix(veil, 1.0, smoothstep(0.42 + 0.3 * patchy, 0.95, on.y));
			diffuseColor.rgb = mix(mix(mix(wood, brown, on.x), vec3(0.56, 0.565, 0.57), on.y), diffuseColor.rgb, on.z);
			timberRough = mix(mix(mix(0.62, 0.4, on.x), 0.8, on.y), roughnessFactorOwn, on.z);
		}`,
      1: `	float seam; diffuseColor.rgb = timberWalnut(at, seam) * (1.0 - 0.4 * seam * uTimberSeams)${facets ? '' : ' * timberEnd(timberCut ? uTimberSection.xyz : normalize(vTimberFace))'}; timberRough = timberCut ? 0.7 : 0.62;`,
      2: `	diffuseColor.rgb *= 1.0 + 0.16 * timberGrain(at, 2.0, 0.12); timberRough = timberCut ? 0.7 : roughnessFactorOwn;`,
      3: `	diffuseColor.rgb *= 1.0 + 1.1 * timberGrain(at * vec3(1.0, 1.5, 1.0), 4.0, 0.5); timberRough = roughnessFactorOwn;`,
      // (a celluloid-like pearl: small slivers that lie over each other every way, each brighter at one side, a few of them pale)
      4: `	float pearl = 0.0;
		for (int layer = 0; layer < 2; layer++) {
			vec2 q = at.xy * (layer == 0 ? 0.15 : 0.27) + float(layer) * 7.7; q += 0.35 * vec2(timberNoise(q * 1.3), timberNoise(q * 1.3 + 9.0));
			vec2 cell = floor(q); float near = 9.0, shade = 0.0;
			for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) {
				vec2 c = cell + vec2(float(i), float(j)), o = c + vec2(timberHash(c), timberHash(c + 31.7)) - q; float a = 3.1416 * timberHash(c + 53.1), ca = cos(a), sa = sin(a); vec2 r = vec2(ca * o.x + sa * o.y, ca * o.y - sa * o.x) * vec2(0.62, 1.55);
				float d = abs(r.x) + abs(r.y) + 0.25 * length(r), own = timberHash(c + 77.0); if (d < near) { near = d; shade = clamp(own + 0.55 * r.y, 0.0, 1.0); }
			}
			pearl += (layer == 0 ? 0.6 : 0.4) * shade;
		}
		float slivers = 1.0 - smoothstep(0.25, 0.9, fwidth(at.x) * 0.27); pearl = mix(0.5, pearl, slivers);
		diffuseColor.rgb *= 0.76 + 0.42 * pearl; diffuseColor.rgb += vec3(0.13, 0.024, 0.036) * smoothstep(0.74, 1.0, pearl); timberRough = roughnessFactorOwn;`,
      5: `	vec3 side = abs(vTimberFace); vec2 on = side.z > 0.6 ? at.xy : side.x > side.y ? at.yz + 40.0 : at.xz + 80.0; vec3 lean = timberFoil(on, side.z < 0.6 ? 0.85 : at.z > ${(TOP - 1).toFixed(1)} ? 0.0 : 0.38 + 0.5 * (timberNoise(at.xy * 0.03 + 2.0) - 0.5));
		float strip = (at.y - ${TAPE_FROM.toFixed(1)}) / ${TAPE.toFixed(1)}, end = side.z > 0.6 ? abs(fract(strip + 0.5) - 0.5) * ${TAPE.toFixed(1)} : 9.0;
		timberLean = side.z > 0.6 ? vec3(lean.xy, 0.0) : side.x > side.y ? vec3(0.0, lean.xy) : vec3(lean.x, 0.0, lean.y);
		diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 0.66, 0.5), 0.5 * min(lean.z, 1.0)); diffuseColor.rgb *= (0.95 + 0.1 * timberHash(vec2(floor(strip), 4.0))) * (1.0 - 0.5 * (1.0 - smoothstep(0.12, 0.12 + max(0.25, fwidth(at.y)), end))); timberRough = roughnessFactorOwn;`,
      6: `	float flatTop = smoothstep(0.7, 0.95, abs(vTimberFace.z)), line = mix(timberLines(at.z / 0.2, 2.0), timberLines((at.x + at.y) * 0.7071 / 0.42, 9.0), flatTop);
		diffuseColor.rgb *= 1.0 + mix(0.45, 0.1, flatTop) * line; timberRough = clamp(roughnessFactorOwn - 0.1 * line, 0.2, 1.0);`,
      7: `	timberRough = roughnessFactorOwn;`,
    }[kind];
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', `${HEAD}\nfloat timberRough = 0.5; bool timberCut = false; vec3 timberLean = vec3(0.0);${kind === 5 ? '\nuniform mat3 normalMatrix;' : ''}\nvoid main() {\n	if (dot(vTimberAt, uTimberSection.xyz) > uTimberSection.w) discard;`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n	{ float roughnessFactorOwn = roughness; vec3 at = vTimberAt; timberCut = ${facets ? 'false' : '!gl_FrontFacing'};
		// (the cut face lies in the plane: the eye's ray is followed back to it, so its grain is the one there)
		if (timberCut) { vec3 ray = timberRay; float down = dot(ray, uTimberSection.xyz); if (abs(down) > 1e-4) at += ray * (uTimberSection.w - dot(at, uTimberSection.xyz)) / down; }\n	${look} }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n	roughnessFactor = timberRough;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n	if (timberCut) normal = normalize(vTimberCutNormal);' + (kind === 5 ? '\n	normal = normalize(normal + normalMatrix * timberLean);' : ''))
      // (what the metal mirrors; roughness and the page's lights as ever)
      .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>' + (ROOM[kind] ? `
	#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	{ vec3 flat_ = abs(vTimberFace); radiance = mix(radiance, timberRoom(vTimberAt, reflect(-geometryViewDir, normal), ${ROOM[kind].size.toFixed(1)}, vec3(${ROOM[kind].dim})), ${ROOM[kind].much.toFixed(2)}${kind === 7 ? ' * smoothstep(0.985, 0.998, max(max(flat_.x, flat_.y), flat_.z))' : ''});${kind === 5 ? ' /* (a pocket\'s wall looks at the copper of its floor, not at the room) */ radiance *= mix(vec3(0.62, 0.36, 0.24), vec3(1.0), smoothstep(0.3, 0.7, flat_.z));' : ''} }
	#endif` : kind === 4 ? `
	#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	radiance = min(radiance, vec3(0.7)); // (a strip of the stage's light straight in its face would turn the red pink)
	#endif` : ''));
    // (the ray and the plane's own normal, in the part's frame and the eye's)
    shader.vertexShader = shader.vertexShader.replace('varying vec3 vTimberAt;', 'uniform vec4 uTimberSection; varying vec3 vTimberRay; varying vec3 vTimberCutNormal; varying vec3 vTimberAt;')
      .replace('#include <project_vertex>', `#include <project_vertex>\n	{ mat3 turn = mat3(modelViewMatrix); vec3 toward = isPerspectiveMatrix(projectionMatrix) ? mvPosition.xyz : vec3(0.0, 0.0, -1.0); vTimberRay = toward * turn; vTimberCutNormal = turn * uTimberSection.xyz; }`);
    shader.fragmentShader = shader.fragmentShader.replace('varying vec3 vTimberAt;', 'varying vec3 vTimberRay; varying vec3 vTimberCutNormal; varying vec3 vTimberAt;').replaceAll('timberRay;', 'normalize(vTimberRay);');
  }, name = `guitar-finish-13:${source.finish.timber}${facets ? '-facets' : ''}`;
  FINISHES.set(material, Object.assign(controls, { patch, key: name })); (CONTROLS[source.finish.timber] ||= []).push(controls);
  const own = Object.hasOwn(material, 'onBeforeCompile') ? material.onBeforeCompile : null, ownKey = own ? material.customProgramCacheKey() : 'plain';
  material.onBeforeCompile = (shader, renderer) => { own?.call(material, shader, renderer); patch(shader, renderer); };
  material.customProgramCacheKey = () => `${ownKey}|${name}`;
  material.needsUpdate = true;
  return controls;
}
