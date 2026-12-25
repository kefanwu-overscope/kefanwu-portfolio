import * as THREE from 'three';

// A rubbed black print, as the Javelin's shells really look: satin near-black, rubbed a little paler in cloudy patches; the print's own
// fine rings and the lines rubbing leaves along the body, both faint and broken; long hair-fine scratches, thick in some places and rare in
// others; pale edges; and soft rows of small dark marks round the body, where the print's inside shows through: they come and go in
// irregular dark belts and never make a regular net.
// A slot asks for it by name in its source manifest, beside the finishes of studio-finishes-20261223.js:
//   finish: { worn: { scale, tone: '#rrggbb', share, rings, along, scratches, edges, bands, within, hollows, shadow } }
//   scale: millimetres a model unit; tone: the rubbed colour (one tint: it differs from the slot's own in lightness only);
//   share: how much of it shows, 0 to 1; rings, along, scratches, edges: the weight of each mark, 0 to 1;
//   bands: { from, to, soft, pitch, around, reach, weight }: the rows of marks, between two places along the part's x axis (millimetres; they
//   die out over `soft` at both ends), a row every `pitch`, `around` marks round the axis, not further from the axis than `reach`;
//   within: [from, to], millimetres from the axis over which the rubbing dies out (the ends of the wings carry hardly any);
//   hollows: { at: [y, z], ring, radius, from, to }: four round hollows along x, `ring` away from the axis at `at` to both sides, above and
//   below (millimetres): dark at the end `from`, where no light gets in, and no darker than the rest from `to` on;
//   shadow: how dark a cast shadow falls on it, 0 to 1. It falls softly (the light in the photographs is a wide one): a thin blade in front
//   of the body leaves a faint shade, not a hard ragged patch.
//   The body's axis is the part's own x.
// `worn(parameters)` has the shape of that file's own finishes ({ name, patch }): to switch it on, import it there and add
//   if (finish.worn) parts.push(worn(finish.worn));
// Without that line the slot is drawn plain, near-black with its print lines: nothing breaks.
// Every mark is averaged out before it is finer than the pixels, so nothing shimmers as the model turns.
export function worn({ scale = 1, tone = '#4d4a48', share = 0.5, rings = 0.6, along = 0.6, scratches = 0.6, edges = 0.4, bands = {}, within = [1e6, 2e6], hollows = {}, shadow = 0.6 } = {}) {
  const { from = 0, to = 0, soft = 20, pitch = 4, around = 84, reach = 1e6, weight = 0 } = bands, { at = [0, 0], ring = 0, radius = -1, from: dark = 0, to: light = 1 } = hollows;
  const uniforms = { uWorn: { value: new THREE.Vector4(scale, share, rings, along) }, uWornMarks: { value: new THREE.Vector4(scratches, edges, weight, reach) }, uWornBands: { value: new THREE.Vector4(from, to, pitch, around) },
    uWornTone: { value: new THREE.Color(tone) }, uWornWithin: { value: new THREE.Vector4(...within, soft, shadow) }, uWornHollow: { value: new THREE.Vector4(...at, ring, radius) }, uWornHollowAlong: { value: new THREE.Vector2(dark, light) } };
  return { name: 'worn', patch(shader) {
    Object.assign(shader.uniforms, uniforms);
    if (!shader.vertexShader.includes('vFinishAt')) {
      shader.vertexShader = shader.vertexShader.replace('void main() {', 'varying vec3 vFinishAt;\nvarying vec3 vFinishNormal;\nvoid main() {')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvFinishAt = position;\n\tvFinishNormal = normal;');
      shader.fragmentShader = shader.fragmentShader.replace('void main() {', 'varying vec3 vFinishAt;\nvarying vec3 vFinishNormal;\nvoid main() {');
    }
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', `uniform vec4 uWorn;
uniform vec4 uWornMarks;
uniform vec4 uWornBands;
uniform vec3 uWornTone;
uniform vec4 uWornHollow;
uniform vec2 uWornHollowAlong;
float wornHash(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
float wornNoise(vec3 p) {
	vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
	return mix(mix(mix(wornHash(i), wornHash(i + vec3(1,0,0)), f.x), mix(wornHash(i + vec3(0,1,0)), wornHash(i + vec3(1,1,0)), f.x), f.y),
		mix(mix(wornHash(i + vec3(0,0,1)), wornHash(i + vec3(1,0,1)), f.x), mix(wornHash(i + vec3(0,1,1)), wornHash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float wornAt(vec3 p) {
	vec3 across = max(abs(dFdx(p)), abs(dFdy(p)));
	return mix(0.5, wornNoise(p), 1.0 - smoothstep(0.35, 1.0, max(across.x, max(across.y, across.z))));
}
float wornHair(vec2 q, float turn, float place) { // long hair-fine scratches in the surface, all about one way, each bent a little
	float c = cos(turn), s = sin(turn), u = c * q.x + s * q.y, v = c * q.y - s * q.x + 1.1 * sin(0.021 * u + place);
	return smoothstep(0.74, 0.97, wornAt(vec3(0.022 * u + 3.0 * place, 3.3 * v, place)));
}
void main() {`)
      .replace('#include <color_fragment>', `#include <color_fragment>
	vec3 wornMm = vFinishAt * uWorn.x;
	float wornPixel = max(length(dFdx(wornMm)), length(dFdy(wornMm))), wornOut = length(wornMm.yz);
	float wornPatch = 0.45 * wornNoise(wornMm * vec3(0.02, 0.036, 0.036) + 2.6) + 0.35 * wornNoise(wornMm * vec3(0.012, 0.11, 0.11) + 9.4) + 0.2 * wornNoise(wornMm * vec3(0.09, 0.16, 0.16) + 21.4);
	float wornRing = 0.45 * wornAt(wornMm * vec3(2.6, 0.2, 0.2) + 3.1) + 0.35 * wornAt(wornMm * vec3(1.1, 0.16, 0.16) + 17.3) + 0.2 * wornAt(wornMm * vec3(0.42, 0.07, 0.07) + 29.9);
	float wornLine = 0.4 * wornAt(wornMm * vec3(0.035, 2.4, 2.4) + 7.7) + 0.35 * wornAt(wornMm * vec3(0.022, 1.0, 1.0) + 1.9) + 0.25 * wornAt(wornMm * vec3(0.012, 0.36, 0.36) + 13.7);
	vec3 wornFacing = normalize(vFinishNormal); // round the body a scratch runs along x and round the axis; on the flat of a wing or fin, along x and outward
	float wornRound = smoothstep(0.35, 0.75, abs(dot(wornFacing.yz, wornMm.yz)) / max(wornOut, 0.01));
	vec2 wornFlat = vec2(wornMm.x, wornOut), wornTurned = vec2(wornMm.x, 40.0 * atan(wornMm.y, wornMm.z));
	vec2 wornLie = wornRound > 0.5 ? wornTurned : wornFlat;
	float wornThick = smoothstep(0.28, 0.7, wornNoise(wornMm * vec3(0.026, 0.05, 0.05) + 51.0)), wornThin = smoothstep(0.45, 0.8, wornNoise(wornMm * vec3(0.05, 0.06, 0.06) + 77.0));
	float wornFine = wornThick * (wornHair(wornLie, 0.05, 5.3) + 0.8 * wornHair(wornLie, -0.09, 21.7) + 0.6 * wornHair(wornLie, 0.2, 33.9)) + wornThin * (0.4 * wornHair(wornLie, -0.45, 43.1) + 0.3 * wornHair(wornLie, 0.8, 61.9));
	vec2 wornRow = vec2(wornMm.x / uWornBands.z + 0.7 * wornNoise(wornMm * vec3(0.03, 0.02, 0.02) + 11.0), atan(wornMm.y, wornMm.z) / 6.2831853 * uWornBands.w + 2.2 * wornNoise(wornMm * vec3(0.12, 0.05, 0.05) + 5.0));
	vec2 wornSeen = 1.0 - smoothstep(vec2(0.22), vec2(0.5), wornPixel * vec2(1.0 / uWornBands.z, uWornBands.w / (6.2831853 * max(wornOut, 1.0))));
	vec2 wornWave = 0.5 + 0.5 * cos(6.2831853 * wornRow) * wornSeen;
	float wornMark = mix(0.375, wornWave.x * wornWave.x, wornSeen.x) * mix(0.66, 1.0, wornWave.y);
	float wornBelt = smoothstep(0.34, 0.74, wornNoise(wornMm * vec3(0.095, 0.022, 0.022) + 31.0)) * mix(0.35, 1.0, smoothstep(0.3, 0.65, wornNoise(wornMm * vec3(0.016, 0.075, 0.075) + 37.0)));
	float wornRows = uWornMarks.z * wornBelt * (0.4 + 2.2 * wornMark) * smoothstep(uWornBands.x - uWornWithin.z, uWornBands.x + uWornWithin.z, wornMm.x) * (1.0 - smoothstep(uWornBands.y - uWornWithin.z, uWornBands.y + uWornWithin.z, wornMm.x)) * (1.0 - smoothstep(uWornMarks.w - 0.6, uWornMarks.w, wornOut));
	float wornBend = max(length(dFdx(wornFacing)) / max(length(dFdx(wornMm)), 1e-4), length(dFdy(wornFacing)) / max(length(dFdy(wornMm)), 1e-4));
	float wornEdge = uWornMarks.y * smoothstep(0.2, 0.7, wornBend) * (1.0 - smoothstep(0.35, 1.2, wornPixel));
	float wornRub = 0.56 + 1.5 * (wornPatch - 0.5) + 0.6 * uWorn.z * (wornRing - 0.5) + 0.7 * uWorn.w * (wornLine - 0.5) + 0.55 * uWornMarks.x * wornFine - wornRows;
	float wornShare = clamp((uWorn.y * max(wornRub, 0.0) + wornEdge) * (1.0 - 0.8 * smoothstep(uWornWithin.x, uWornWithin.y, wornOut)), 0.0, 1.0);
	diffuseColor.rgb = mix(diffuseColor.rgb, uWornTone, wornShare);
	diffuseColor.rgb += uWornTone * 0.32 * min(uWornMarks.x * wornFine, 1.0) * (1.0 - 0.8 * smoothstep(uWornWithin.x, uWornWithin.y, wornOut));
	vec2 wornPod = wornMm.yz - uWornHollow.xy;
	float wornIn = min(length(abs(wornPod) - vec2(uWornHollow.z, 0.0)), length(abs(wornPod) - vec2(0.0, uWornHollow.z)));
	float wornDark = 0.94 * (1.0 - smoothstep(uWornHollow.w, uWornHollow.w + 0.15, wornIn)) * (1.0 - smoothstep(uWornHollowAlong.x, uWornHollowAlong.y, wornMm.x)) * (1.0 - smoothstep(uWornHollow.z + 1.0, uWornHollow.z + 0.95 * uWornHollow.w, length(wornPod)));
	diffuseColor.rgb *= 1.0 - wornDark;`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
	roughnessFactor = clamp(roughnessFactor + 0.14 * (0.6 - wornRub), 0.05, 1.0);`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
	material.specularColor *= 1.0 - wornDark;
	material.specularColorBlended *= 1.0 - wornDark;
	material.specularF90 *= 1.0 - wornDark;`)
      .replace('#include <shadowmap_pars_fragment>', `uniform vec4 uWornWithin;
#include <shadowmap_pars_fragment>
#if defined( USE_SHADOWMAP ) && defined( SHADOWMAP_TYPE_PCF ) && NUM_DIR_LIGHT_SHADOWS > 0
	float wornShadow(sampler2DShadow map, vec2 size, float intensity, float bias, float radius, vec4 coord) {
		float dark = uWornWithin.w * intensity;
		return (getShadow(map, size, dark, bias, 3.0 * radius, coord) + getShadow(map, size, dark, bias, 7.0 * radius, coord) + getShadow(map, size, dark, bias, 12.0 * radius, coord)) / 3.0;
	}
	#define getShadow wornShadow
#endif`);
  } };
}
