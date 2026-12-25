import * as THREE from 'three';

// Finishes of the carbon seat's package (tools/carbon-seat-20261223), beside the shared ones in studio-finishes-20261223.js. A slot asks
// for one by name in its own source manifest; a slot without the field is left alone.
//
// finish.twill: { tow, dry, wet, cure, fringe, turn, comb, lap, rim }  a 2/2 twill drawn on the part's own weave coordinates (uv, in millimetres), so the
//   cloth follows the surface it lies on. Each tow is a slightly crowned band of straight fibres that goes over two and under two; it
//   mirrors light in a band across its fibres, which is what makes warp and weft trade places as the part turns. Three states of one
//   laminate: dry (silvery sheen), wet (gloss black under clear resin) and cured (satin). A pixel over the edge of a tow is lit once
//   for each direction and the two are added by area, so an edge glides from pixel to pixel; a pixel that covers more than a tow or two
//   takes the diagonals' tone, then the mean, and tilt finer than a pixel goes into the roughness. That is what keeps it from shimmering.
//     tow: millimetres;  wet: [u, v, at, band] wet where u*x + v*y < at (mm), null = nowhere;  cure: 0 wet to 1 cured;
//     fringe: how far (mm) the cut edge is frayed, by the corner number `attributeOpacity` = millimetres from the edge; uneven, or with
//     comb: true an even comb of threads behind one pale thread, as along a straight cut;
//     turn: degrees the weave lies turned in the part's coordinates (the wet front does not turn with it);
//     lap: [u, v, at, soft]: the soft shadow of a sheet that lies over this one, from its edge u*x + v*y = at outwards; control `lap` 0 to 1;
//     rim: { width, colour }: a bright cut edge that far (mm) in from the edge, never thinner than a pixel (needs `attributeOpacity` too).
// finish.plies: { count, wall }  the cut edge of the laminate: `count` even layers across `wall` (uv.y, mm).
// finish.layers: { pitch, width, line, band: { start, end, colour, line } }  the lines of a printed block (lines in uv.y, mm; `line` a linear
//   colour), and a stretch of it printed in another colour. Where a face runs along the lines they give way to their mean tone.
// finish.bristles, finish.wood: true  the brush: streaks along uv.y, darker where the bristles are wet; and a plain pale grain.
// finish.creases: { hem, turned }  the folds of a thin film, from a small stored relief (stored-poses-20261223.js): controls.creases.value =
//   creaseMap(relief) once, then controls.crease.value from 0 (smooth) to 1 (drawn close). turned: the film's other face, where a crest is a
//   furrow. Works together with the shared `film` finish, shows both sides, keeps its glints below the page's white, and draws the film's joined rim, `hem` mm wide
//   (by `attributeOpacity`), a little denser, so that free film can be seen on white.
// finish.run: count  strips that are laid along their length, one after another: uv.x of the k-th strip runs from k to k + 1 (k from 0),
//   and they are there up to the control's `run` (0 none, `count` all of them; that is where it starts).
//   { count, half, lengths, rims }: such strips as filling: a line of uneven width in a strip 2 * half mm wide (uv.y -1 to 1), `lengths` mm long each,
//   with thin smears pulled out beside it. Where uv.y runs from 2 to 4 instead, the line is thinner, greyer and in patches: the driver's side;
//   from 5 to 7: over the rim, which joins the two (`rims`: whether each strip begins and ends at one).
//
// Integrating: call installCarbonFinish(material, source) after installStudioFinish(material, source) in the inspector's createMaterial
// (one line), and copy the patch to a material's clone where a tour does that for the shared finishes (carbonOf(material).patch).
// The controls (carbonOf(material)) are uniforms: { wet: Vector4, cure, lap, run, wetTip, creases, crease }, and belong to
// the slot: parts that share a slot share them. The same values always give the same picture.
const FINISHES = new WeakMap();
export const carbonOf = (material) => FINISHES.get(material) || null;
const KINDS = ['twill', 'plies', 'layers', 'bristles', 'wood', 'creases', 'run'];
const NOWHERE = -1e6, EVERYWHERE = 1e6;

// albedo (linear), mirror strength head on | roughness along the fibre, spread across it, crown, crimp | clear coat, its roughness, gaps, unevenness
// | how narrow the shine is: where it is full, the power it falls off with (0: as the lights give it); the weave's own light where none falls; how soon it stops growing
export const TWILL_STATES = {
  dry: [[0.0085, 0.0087, 0.0092, 0.26], [0.23, 0.87, 0.41, 0.33], [0, 0.4, 0.8, 0.2], [0.42, 1.2, 0.02, 1.15]],
  wet: [[0.0026, 0.0028, 0.0032, 0.016], [0.32, 0.62, 0.24, 0.16], [1, 0.07, 0.5, 0.1], [1, 0, 0, 0]],
  cured: [[0.0086, 0.009, 0.0098, 0.041], [0.42, 0.6, 0.28, 0.18], [0.36, 0.42, 0.55, 0.12], [1, 0, 0.018, 0]],
};

export function installCarbonFinish(material, source) {
  const finish = source?.finish;
  if (!finish || !material.isMeshPhysicalMaterial || !KINDS.some((kind) => finish[kind]) || FINISHES.has(material)) return null;
  const parts = [], controls = {};
  if (finish.twill) parts.push(twill(material, finish.twill, controls));
  if (finish.plies) parts.push(plies(finish.plies));
  if (finish.layers) parts.push(layers(finish.layers));
  if (finish.bristles) parts.push(bristles(controls));
  if (finish.wood) parts.push(wood());
  if (finish.creases) { material.side = THREE.DoubleSide; parts.push(creases(finish.creases, controls)); }          // (loose film is seen from both sides)
  if (finish.run) parts.push(run(finish.run, controls));
  const patch = (shader, renderer) => { for (const part of parts) part.patch(shader, renderer); }, name = `carbon-finish-2:${parts.map((part) => part.name).join('+')}`;
  FINISHES.set(material, Object.assign(controls, { patch, key: name }));
  const own = Object.hasOwn(material, 'onBeforeCompile') ? material.onBeforeCompile : null, ownKey = own ? material.customProgramCacheKey() : 'plain';
  material.onBeforeCompile = (shader, renderer) => { own?.call(material, shader, renderer); patch(shader, renderer); };
  material.customProgramCacheKey = () => `${ownKey}|${name}`;
  material.needsUpdate = true;
  return controls;
}

// For a page whose inspector does not know these finishes yet: every slot of a loaded model, once. (beforeRender gives the nodes)
export function installCarbonFinishes(nodes) {
  let added = 0;
  for (const node of nodes) for (const material of Array.isArray(node.material) ? node.material : [node.material]) if (installCarbonFinish(material, material?.userData?.source)) added++;
  return added;
}

const coordinates = (shader) => {
  if (shader.vertexShader.includes('vCarbonAt')) return;
  shader.vertexShader = shader.vertexShader.replace('void main() {', 'varying vec2 vCarbonAt;\nvoid main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvCarbonAt = uv;');
  shader.fragmentShader = shader.fragmentShader.replace('void main() {', 'varying vec2 vCarbonAt;\nvoid main() {');
};

function twill(material, { tow = 2, wet = null, cure = 1, dry = false, fringe = 0, turn = 0, comb = false, lap = null, rim = null }, controls) {
  controls.wet = { value: new THREE.Vector4(0, 1, dry ? NOWHERE : EVERYWHERE, 4) }; if (wet) controls.wet.value.fromArray(wet);
  controls.cure = { value: dry ? 0 : cure };
  controls.stroke = { value: new THREE.Vector4(0, 1, 0, 0) }; // a brush's row ahead of the front: [across (mm), way (1 or -1), how deep the row is (mm; 0: none), 0]
  if (lap) controls.lap = { value: 0 };
  const angle = turn * Math.PI / 180, edged = fringe || rim;
  const list = ['dry', 'wet', 'cured'].map((state) => TWILL_STATES[state]);
  const uniforms = { uTow: { value: tow }, uWet: controls.wet, uStroke: controls.stroke, uCure: controls.cure, uFringe: { value: fringe }, uTurn: { value: new THREE.Vector2(Math.cos(angle), Math.sin(angle)) },
    ...(lap ? { uLap: controls.lap, uLapAt: { value: new THREE.Vector4(...lap) } } : {}), ...(rim ? { uRim: { value: new THREE.Vector4(...rim.colour, rim.width) } } : {}),
    uTwillA: { value: list.map((s) => new THREE.Vector4(...s[0])) }, uTwillB: { value: list.map((s) => new THREE.Vector4(...s[1])) }, uTwillC: { value: list.map((s) => new THREE.Vector4(...s[2])) }, uTwillD: { value: list.map((s) => new THREE.Vector4(...s[3])) } };
  // (the two features the shader takes over must be compiled in)
  material.anisotropy = 0.01; material.clearcoat = 1; material.metalness = 0; material.color.setRGB(1, 1, 1);
  // (a thread's soft side covers part of a pixel's samples; the canvas itself must stay opaque there, or the page would show through it)
  if (fringe) Object.assign(material, { alphaToCoverage: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
  return { name: ['twill', fringe && (comb ? 'comb' : 'fringe'), lap && 'lap', rim && 'rim'].filter(Boolean).join('-'), patch(shader, renderer) {
    coordinates(shader);
    Object.assign(shader.uniforms, uniforms, { uTwillScreen: { get value() { return Math.sqrt(Math.max(1, (renderer?.getPixelRatio() || 1) / (globalThis.devicePixelRatio || 1))); } } });
    if (edged) shader.vertexShader = shader.vertexShader.replace('void main() {', 'attribute float attributeOpacity;\nvarying float vCarbonEdge;\nvoid main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvCarbonEdge = attributeOpacity;');
    let f = shader.fragmentShader;
    f = f.replace('void main() {', `uniform float uTow, uCure, uFringe, uTwillScreen;
uniform vec2 uTurn;
${lap ? 'uniform float uLap;\nuniform vec4 uLapAt;' : ''}
${rim ? 'uniform vec4 uRim;' : ''}
uniform vec4 uWet;
uniform vec4 uStroke;
uniform vec4 uTwillA[3];
uniform vec4 uTwillB[3];
uniform vec4 uTwillC[3];
uniform vec4 uTwillD[3];
${edged ? 'varying float vCarbonEdge;' : ''}
float threadUpTo(float x) { return floor(x) * 0.68 + clamp(fract(x) - 0.16, 0.0, 0.68); }
float twillHash(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
// The tows along u and those along v, each as this pixel sees them: (its share, place across the tow, place along the float, how deep in the gap), and tone.
vec4 twillPart[2];
float twillHue[2];
void twillTow(vec2 cell, vec2 inside, float pixel, float share) {
	float phase = mod(cell.x + cell.y, 4.0), soft = 1.5 * min(pixel, 0.6); bool alongV = phase < 1.5; int k = alongV ? 1 : 0;
	float across = 2.0 * (alongV ? inside.x : inside.y) - 1.0, along = (alongV ? phase + inside.y : phase - 2.0 + inside.x) - 1.0;
	twillPart[k] += share * vec4(1.0, across, along, 0.75 * smoothstep(0.62 - soft, 1.0 + soft, abs(across)) + 0.55 * smoothstep(0.7 - 0.5 * soft, 1.0 + 0.5 * soft, abs(along)));
	twillHue[k] += share * twillHash(alongV ? cell.x : cell.y + 71.0);
}
float twillNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec4 h = fract(sin(vec4(0.0, 1.0, 57.0, 58.0) + dot(i, vec2(1.0, 57.0))) * 43758.5453); return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y); }
void main() {`);
    f = f.replace('#include <color_fragment>', `#include <color_fragment>
	vec2 twillAt = vec2(dot(vCarbonAt, uTurn), dot(vCarbonAt, vec2(-uTurn.y, uTurn.x))) / uTow, twillDx = dFdx(twillAt), twillDy = dFdy(twillAt);
	float twillPixel = max(length(twillDx), length(twillDy)) * uTwillScreen;
	${fringe ? 'if (vCarbonEdge > 39.5) twillPixel = 9.0;          // (a loose thread is one thread, not a weave)' : ''}
	// (a pixel's footprint lies over up to two by two crossings: each gets its share of the area, so a tow's edge glides over the pixels)
	vec2 twillFoot = clamp((abs(twillDx) + abs(twillDy)) * uTwillScreen * 1.25, vec2(1e-4), vec2(1.0)), twillLow = twillAt - 0.5 * twillFoot, twillCorner = floor(twillLow);
	float twillNear = 1.0 - smoothstep(0.32, 0.62, twillPixel), twillFar = 1.0 - smoothstep(0.62, 1.15, twillPixel);
	float twillDiagonal = 0.5 + 0.6366 * cos(1.5707963 * (twillAt.x + twillAt.y - 1.5)) * 0.9;
	float twillAhead = dot(vCarbonAt, uWet.xy) - uWet.z;
	if (uStroke.z > 0.0) twillAhead = min(twillAhead, max(twillAhead - uStroke.z, uStroke.y * (vCarbonAt.x - uStroke.x)));
	float twillFront = twillAhead + (abs(uWet.z) > 9e5 ? 0.0 : uWet.w * (2.2 * twillNoise(vCarbonAt * vec2(0.09, 0.03)) + 1.2 * twillNoise(vCarbonAt * 0.31) - 1.7));
	float twillWet = 1.0 - smoothstep(-0.5 * uWet.w, 0.5 * uWet.w, twillFront);
	vec3 twillIs = vec3(1.0 - twillWet, twillWet * (1.0 - uCure), twillWet * uCure);
	// (a slow drift of tone over the resin's surface; dry cloth has none: its steep shine would turn it into stains)
	float twillSlow = 0.8 * (1.0 - twillIs.x) * (twillNoise(twillAt * 0.021 + 3.0) - 0.5);
	twillPart[0] = vec4(0.0); twillPart[1] = vec4(0.0); twillHue[0] = 0.0; twillHue[1] = 0.0;
	for (int k = 0; k < 4; k++) {
		vec2 cell = twillCorner + vec2(float(k & 1), float(k >> 1)), from = clamp(twillLow - cell, 0.0, 1.0), to = clamp(twillLow + twillFoot - cell, 0.0, 1.0), size = (to - from) / twillFoot;
		if (size.x * size.y > 0.0) twillTow(cell, 0.5 * (from + to), twillPixel, size.x * size.y);
	}
	for (int k = 0; k < 2; k++) {
		float w = max(twillPart[k].x, 1e-5); vec4 it = twillPart[k] / w;
		twillPart[k] = vec4(twillPart[k].x, twillNear * it.y, twillNear * it.z, mix(0.18, it.w, twillNear)); twillHue[k] = twillNear * (twillHue[k] / w - 0.5) + twillSlow;
	}
	float twillShare = mix(0.5, mix(clamp(twillDiagonal, 0.0, 1.0), twillPart[1].x, twillNear), twillFar);          // how much of the pixel shows tows along v
	vec4 twillA = uTwillA[0] * twillIs.x + uTwillA[1] * twillIs.y + uTwillA[2] * twillIs.z;
	vec4 twillB = uTwillB[0] * twillIs.x + uTwillB[1] * twillIs.y + uTwillB[2] * twillIs.z;
	vec4 twillC = uTwillC[0] * twillIs.x + uTwillC[1] * twillIs.y + uTwillC[2] * twillIs.z;
	vec4 twillD = uTwillD[0] * twillIs.x + uTwillD[1] * twillIs.y + uTwillD[2] * twillIs.z;
	vec2 twillShade = (1.0 - twillC.z * vec2(twillPart[0].w, twillPart[1].w)) * (1.0 + 2.0 * twillC.w * vec2(twillHue[0], twillHue[1]));
	${lap ? 'twillShade *= 1.0 - 0.8 * uLap * exp(-max(0.0, dot(vCarbonAt, uLapAt.xy) - uLapAt.z) / uLapAt.w);' : ''}
	${fringe ? `{
		// The frayed edge: near the cut only the tows that run out over it are left, each its own length, and light shows between them.
		vec2 e = vec2(dFdx(vCarbonEdge), dFdy(vCarbonEdge)); float d = twillDx.x * twillDy.y - twillDx.y * twillDy.x;
		vec2 slope = abs(vec2(twillDy.y * e.x - twillDx.y * e.y, twillDx.x * e.y - twillDy.x * e.x));
		float outV = step(slope.x, slope.y), thread = mix(twillAt.y, twillAt.x, outV) * 1.5, id = floor(thread), wide = 1.5 * mix(twillFoot.y, twillFoot.x, outV);
		float ragged = ${comb ? '1.0' : 'mix(0.16, 1.0, smoothstep(0.25, 0.8, twillNoise(vec2(id * 0.045 + 7.0 * outV, 2.0 + 3.0 * step(0.0, slope.x - slope.y)))))'}, deep = uFringe * ragged;
		float reach = deep * ${comb ? '(0.02 + 0.16 * twillHash(id * 1.7) + 0.5 * pow(twillHash(id * 0.61 + 5.0), 14.0))' : '(0.02 + 0.98 * pow(twillHash(id * 1.7 + 11.0 * outV), 1.6))'}, soft = max(fwidth(vCarbonEdge), 0.05), threads = (threadUpTo(thread + 0.5 * wide) - threadUpTo(thread - 0.5 * wide)) / wide;
		float zone = 1.0 - smoothstep(deep * 0.85, deep * 1.15, vCarbonEdge);
		float there = smoothstep(reach - soft, reach + soft, vCarbonEdge) * mix(1.0, threads, zone);
		diffuseColor.a *= mix(1.0, there, zone); if (diffuseColor.a < 0.02) discard;
		twillShare = mix(twillShare, outV, zone);
	}` : ''}
	float twillMean = mix(twillShade.x, twillShade.y, twillShare);
	diffuseColor.rgb *= twillA.rgb * twillMean;
	float twillPlainPart = 0.0;
	${comb ? `{ float wide = max(0.9, 0.9 * fwidth(vCarbonEdge)), line = clamp((0.5 * wide - abs(vCarbonEdge - 1.12 * uFringe)) / max(fwidth(vCarbonEdge), 0.05) + 0.5, 0.0, 1.0) * min(1.0, 0.9 / wide); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.44, 0.4, 0.31) * twillMean, line); twillPlainPart = line; }` : ''}
	${rim ? `{ float wide = max(uRim.w, 1.15 * fwidth(vCarbonEdge)), line = 1.0 - smoothstep(wide - max(fwidth(vCarbonEdge), 0.05), wide, vCarbonEdge); diffuseColor.rgb = mix(diffuseColor.rgb, uRim.rgb * twillMean, line); twillPlainPart = line; }` : ''}`);
    f = f.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
	vec3 twillU, twillV;
	{
		vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition); vec3 r1 = cross(py, normal), r2 = cross(normal, px); float d = dot(px, r1);
		float s = d < 0.0 ? -1.0 : 1.0;
		// (directions in which u and v grow, on the surface)
		vec3 gu = s * (r1 * twillDx.x + r2 * twillDy.x), gv = s * (r1 * twillDx.y + r2 * twillDy.y);
		twillU = normalize(gu + vec3(1e-9)); twillV = normalize(gv + vec3(1e-9)); twillU = normalize(cross(cross(gv, gu + vec3(1e-12)), gv) + vec3(1e-9) * gu);
	}`);
    // The light is worked out for the tows along u and for those along v, each with its own tilt, fibre direction and shade, and added by
    // their shares of the pixel. The loop closes before the ambient occlusion, so what a page adds to the lights is counted in both.
    f = f.replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
	vec3 twillPlain = normal, twillDiffuse = material.diffuseContribution / max(twillMean, 1e-4);
	ReflectedLight twillLight = ReflectedLight(vec3(0.0), vec3(0.0), vec3(0.0), vec3(0.0)); vec3 twillCoatDirect = vec3(0.0), twillCoatIndirect = vec3(0.0);
	material.clearcoat = clamp(twillC.x, 0.0, 1.0); material.clearcoatRoughness = min(1.0, max(twillC.y, 0.0525) + geometryRoughness);
	for (int k = 0; k < 2; k++) {
		float twillPartOf = k == 1 ? twillShare : 1.0 - twillShare; if (twillPartOf < 0.004) continue;
		{
			vec4 it = twillPart[k]; vec3 fibre = k == 1 ? twillV : twillU, over = k == 1 ? twillU : twillV; vec2 place = k == 1 ? twillAt : twillAt.yx;
			normal = normalize(twillPlain + twillB.z * it.y * over + twillB.w * it.z * fibre);
			// (tilt that is finer than the pixel turns into roughness; more of it on dry cloth, whose steep curve below would marble a smooth shine)
			float lost = 1.0 - twillNear, foot = min(k == 1 ? twillFoot.x : twillFoot.y, 1.0), rough = sqrt(twillB.x * twillB.x + (0.35 + 0.55 * twillIs.x) * lost * (twillB.z * twillB.z + twillB.w * twillB.w) + 0.4 * twillNear * foot * foot * twillB.z * twillB.z);
			material.roughness = min(1.0, clamp(rough + 0.06 * twillHue[k], 0.06, 1.0) + geometryRoughness);
			// (the single fibres of a tow, close up)
			float fine = 1.0 - smoothstep(0.03, 0.1, twillPixel), grain = fine > 0.0 ? twillNoise(vec2(26.0 * fract(place.x) + 31.0 * floor(place.x), 1.6 * place.y)) : 0.5;
			material.diffuseContribution = twillDiffuse * twillShade[k];
			material.specularColor = vec3(twillA.w) * (1.0 - 0.8 * twillPlainPart) * twillShade[k] * (1.0 + fine * 1.1 * (grain - 0.5)); material.specularColorBlended = material.specularColor; material.specularF90 = (1.0 - 0.35 * twillC.z * it.w) * mix(1.0, 0.3, twillIs.x);
			material.anisotropy = clamp(twillB.y, 0.0, 0.98); material.alphaT = mix(pow2(material.roughness), 1.0, pow2(material.anisotropy));
			fibre = normalize(fibre - normal * dot(fibre, normal)); material.anisotropyT = normalize(cross(fibre, normal)); material.anisotropyB = fibre;
		}`);
    f = f.replace('#include <aomap_fragment>', `	{
			// (dry fibres shine in a narrow band only, which wide studio lights would smear into a grey: what is weak gets weaker, what is strong stops
			// growing; and a face that no light looks at still shows its weave. Tow by tow, before the areas are added: afterwards it would beat with the pixels)
			float shine = dot(reflectedLight.directSpecular + reflectedLight.indirectSpecular, vec3(0.3333)), narrow = min(pow(max(shine, 1e-4) / twillD.x, twillD.y), 1.4), grazing = 1.0 - saturate(dot(normalize(vViewPosition), twillPlain));
			narrow /= 1.0 + shine * narrow * twillD.w; reflectedLight.directSpecular *= narrow; reflectedLight.indirectSpecular *= narrow;
			reflectedLight.indirectSpecular += twillD.z * (1.0 - smoothstep(0.0, 0.1, shine)) * (k == 1 ? 1.4 : 0.6) * twillShade[k] * (0.75 + 0.9 * grazing * grazing);
		}
		twillLight.directDiffuse += twillPartOf * reflectedLight.directDiffuse; twillLight.indirectDiffuse += twillPartOf * reflectedLight.indirectDiffuse;
		twillLight.directSpecular += twillPartOf * reflectedLight.directSpecular; twillLight.indirectSpecular += twillPartOf * reflectedLight.indirectSpecular;
		twillCoatDirect += twillPartOf * clearcoatSpecularDirect; twillCoatIndirect += twillPartOf * clearcoatSpecularIndirect;
		reflectedLight = ReflectedLight(vec3(0.0), vec3(0.0), vec3(0.0), vec3(0.0)); clearcoatSpecularDirect = vec3(0.0); clearcoatSpecularIndirect = vec3(0.0);
	}
	reflectedLight = twillLight; clearcoatSpecularDirect = twillCoatDirect; clearcoatSpecularIndirect = twillCoatIndirect; normal = twillPlain;
	vec3 geometryPosition = -vViewPosition, geometryNormal = normal, geometryViewDir = isOrthographic ? vec3(0.0, 0.0, 1.0) : normalize(vViewPosition), geometryClearcoatNormal = clearcoatNormal;
	#include <aomap_fragment>`);
    shader.fragmentShader = f;
  } };
}

function plies({ count = 20, wall = 5 }) {
  const uniforms = { uPly: { value: new THREE.Vector2(count, wall) } };
  return { name: 'plies', patch(shader, renderer) {
    coordinates(shader);
    Object.assign(shader.uniforms, uniforms, { uPlyScreen: { get value() { return Math.max(1, (renderer?.getPixelRatio() || 1) / (globalThis.devicePixelRatio || 1)); } } });
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', `uniform vec2 uPly;
uniform float uPlyScreen;
float plyHash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float plyUpTo(float x) { return floor(x) * 0.4 + min(fract(x), 0.4); }
void main() {`).replace('#include <color_fragment>', `#include <color_fragment>
	{
		float at = clamp(vCarbonAt.y / uPly.y, 0.0, 1.0) * uPly.x, pixel = max(uPlyScreen * fwidth(at), 0.02), wide = min(1.4 * pixel, 3.0);
		float line = (plyUpTo(at + 0.5 * wide + 0.2) - plyUpTo(at - 0.5 * wide + 0.2)) / wide;
		line = mix(line, 0.4, smoothstep(0.34, 0.5, pixel));
		// (in every other layer the fibres are cut across, in the next they lie along the edge)
		float ply = floor(at), along = vCarbonAt.x / 2.0, fine = 1.0 - smoothstep(0.1, 0.35, fwidth(along));
		float end = mix(0.5, mod(floor(along) + floor(mod(ply * 1.7, 4.0)), 4.0) < 1.5 ? 1.0 : 0.0, fine * (1.0 - smoothstep(0.34, 0.5, pixel)));
		// (a sawn edge: duller and lighter than the skins, so that the plies can be told apart)
		diffuseColor.rgb *= 2.1 * mix(1.0 + 0.5 * (end - 0.5) + 0.12 * (plyHash(vec2(ply, floor(along))) - 0.5) * fine, 0.08, line);
	}`);
  } };
}

const NOISE = `float carbonHash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float carbonNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(carbonHash(i), carbonHash(i + vec2(1.0, 0.0)), f.x), mix(carbonHash(i + vec2(0.0, 1.0)), carbonHash(i + vec2(1.0, 1.0)), f.x), f.y); }
`;
const paint = (name, uniforms, head, colour, rough = '') => ({ name, patch(shader, renderer) {
  coordinates(shader);
  Object.assign(shader.uniforms, uniforms, { uCarbonScreen: { get value() { return Math.max(1, (renderer?.getPixelRatio() || 1) / (globalThis.devicePixelRatio || 1)); } } });
  shader.fragmentShader = shader.fragmentShader.replace('void main() {', `uniform float uCarbonScreen;\n${NOISE}${head}\nvoid main() {`).replace('#include <color_fragment>', `#include <color_fragment>\n${colour}`);
  if (rough) shader.fragmentShader = shader.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${rough}`);
} });

function layers({ pitch = 0.9, width = 0.34, line = [0.2, 0.2, 0.2], band = null, unit = 0.00460888917225829 }) {
  const uniforms = { uLayer: { value: new THREE.Vector4(pitch, width, band?.start ?? 1e6, band?.end ?? 1e6) }, uLayerLine: { value: new THREE.Vector3(...line) },
    uBand: { value: new THREE.Vector3(...(band?.colour || line)) }, uBandLine: { value: new THREE.Vector3(...(band?.line || line)) }, uLayerUnit: { value: unit } };
  return paint('layers', uniforms, `uniform vec4 uLayer;
uniform float uLayerUnit;
uniform vec3 uLayerLine, uBand, uBandLine;
float layerUpTo(float x) { return floor(x) * uLayer.y + min(fract(x), uLayer.y); }`, `	{
		float at = vCarbonAt.y / uLayer.x, pixel = max(fwidth(at) * uCarbonScreen, 0.01), wide = min(1.6 * pixel, 4.0), soft = max(fwidth(vCarbonAt.y), 0.05);
		float share = mix((layerUpTo(at + 0.5 * wide) - layerUpTo(at - 0.5 * wide)) / wide, uLayer.y, smoothstep(0.33, 0.55, pixel));
		float rate = length(vec2(dFdx(vCarbonAt.y), dFdy(vCarbonAt.y))) * uLayerUnit / max(length(vec2(length(dFdx(vViewPosition)), length(dFdy(vViewPosition)))), 1e-7), across = smoothstep(0.12, 0.4, rate);
		share = mix(uLayer.y, share, across);
		float band = smoothstep(uLayer.z - soft, uLayer.z + soft, vCarbonAt.y) * (1.0 - smoothstep(uLayer.w - soft, uLayer.w + soft, vCarbonAt.y));
		float tone = 1.0 + 0.035 * across * (carbonHash(vec2(floor(at), 3.0)) - 0.5) * (1.0 - smoothstep(0.33, 0.55, pixel)) + 0.09 * (carbonNoise(vCarbonAt * vec2(0.012, 0.05)) - 0.5);
		diffuseColor.rgb = mix(mix(diffuseColor.rgb, uBand, band), mix(uLayerLine, uBandLine, band), share) * tone;
	}`);
}

function bristles(controls) {
  controls.wetTip = { value: 0 };                         // how far up the bristles the resin stands, 0 to 1
  return paint('bristles', { uWetTip: controls.wetTip }, 'uniform float uWetTip;\nfloat bristleWet = 0.0, bristleStrand = 0.5;', `	{
		float strand = carbonNoise(vec2(vCarbonAt.x * 3.1, vCarbonAt.y * 0.035)) * 0.65 + 0.35 * carbonNoise(vec2(vCarbonAt.x * 7.7, vCarbonAt.y * 0.06 + 9.0));
		float fine = 1.0 - smoothstep(0.35, 0.9, fwidth(vCarbonAt.x * 3.1));
		if (vCarbonAt.y < 3.2 * carbonNoise(vec2(vCarbonAt.x * 1.7, 31.0)) + 1.6 * carbonNoise(vec2(vCarbonAt.x * 4.9, 37.0)) - 1.0) discard;
		float lock = 0.6 * carbonNoise(vec2(vCarbonAt.x * 0.62 + 0.012 * vCarbonAt.y, 14.0 + vCarbonAt.y * 0.011)) + 0.4 * carbonNoise(vec2(vCarbonAt.x * 1.35, 21.0 + vCarbonAt.y * 0.02));
		float front = 50.0 * uWetTip + 13.0 * (strand - 0.5) + 9.0 * (carbonNoise(vec2(vCarbonAt.x * 0.17 + 4.0, 1.0)) - 0.5) + 5.0 * (carbonNoise(vec2(vCarbonAt.x * 0.9, 5.0)) - 0.5);
		bristleWet = uWetTip > 0.0 ? 1.0 - smoothstep(front - 8.0, front + 6.0, vCarbonAt.y) : 0.0;
		diffuseColor.rgb *= mix(1.0, 0.55 + 0.95 * strand, fine) * (0.5 + lock) * mix(0.78, 1.0, smoothstep(0.0, 18.0, vCarbonAt.y)) * mix(1.0, 0.42, bristleWet);
		bristleStrand = mix(0.5, strand, fine);
	}`, '\troughnessFactor = mix(roughnessFactor, 0.3 + 0.3 * bristleStrand, bristleWet);');
}

function wood() {
  return paint('wood', {}, '', `	{
		float ring = carbonNoise(vec2(vCarbonAt.x * 0.55 + 1.4 * carbonNoise(vCarbonAt * vec2(0.08, 0.012)), vCarbonAt.y * 0.013)), pore = carbonNoise(vec2(vCarbonAt.x * 4.2, vCarbonAt.y * 0.16));
		diffuseColor.rgb *= vec3(1.0, 0.985, 0.96) * (0.86 + 0.24 * ring + 0.07 * (pore - 0.5));
	}`);
}

// Heights (a byte each, `unit` mm) on a square grid -> their slopes along u and v, in a texture that gets calmer with distance by itself.
export function creaseMap({ data, width, height, low, step, unit }) {
  const slopes = new Uint8Array(width * height * 4), at = (i, j) => data[Math.min(Math.max(j, 0), height - 1) * width + Math.min(Math.max(i, 0), width - 1)] * unit;
  for (let j = 0; j < height; j++) for (let i = 0; i < width; i++) {
    const k = 4 * (j * width + i);
    slopes[k] = Math.round(127.5 + 100 * Math.max(-1.27, Math.min(1.27, (at(i + 1, j) - at(i - 1, j)) / (2 * step))));
    slopes[k + 1] = Math.round(127.5 + 100 * Math.max(-1.27, Math.min(1.27, (at(i, j + 1) - at(i, j - 1)) / (2 * step))));
    slopes[k + 2] = Math.min(255, at(i, j) * 60); slopes[k + 3] = 255;
  }
  const map = new THREE.DataTexture(slopes, width, height);
  Object.assign(map, { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: 4, needsUpdate: true });
  map.userData = { place: new THREE.Vector4(low[0] - step / 2, low[1] - step / 2, 1 / (step * width), 1 / (step * height)) };
  return map;
}

function creases({ hem = 0, turned = false }, controls) {
  const flat = new THREE.DataTexture(new Uint8Array([128, 128, 0, 255]), 1, 1); flat.needsUpdate = true;
  controls.creases = { value: flat }; controls.crease = { value: 0 };
  return { name: hem ? 'creases-hem' : 'creases', patch(shader) {
    coordinates(shader);
    Object.assign(shader.uniforms, { uCreases: controls.creases, uCrease: controls.crease, uCreaseTurn: { value: turned ? -1 : 1 }, uHem: { value: hem }, uCreasePlace: { get value() { return controls.creases.value.userData?.place || new THREE.Vector4(0, 0, 0, 0); } } });
    if (hem) shader.vertexShader = shader.vertexShader.replace('void main() {', 'attribute float attributeOpacity;\nvarying float vCarbonEdge;\nvoid main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvCarbonEdge = attributeOpacity;');
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', `uniform sampler2D uCreases;\nuniform float uCrease, uCreaseTurn, uHem;\nuniform vec4 uCreasePlace;\n${hem ? 'varying float vCarbonEdge;\n' : ''}void main() {`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
	{
		vec2 slope = (texture2D(uCreases, (vCarbonAt - uCreasePlace.xy) * uCreasePlace.zw).xy * 255.0 - 127.5) / 100.0 * uCrease * uCreaseTurn * faceDirection;
		vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px); float d = dot(px, r1), s = d < 0.0 ? -1.0 : 1.0;
		vec2 a = dFdx(vCarbonAt), b = dFdy(vCarbonAt); vec3 gu = s * (r1 * a.x + r2 * b.x), gv = s * (r1 * a.y + r2 * b.y);
		normal = normalize(normal - slope.x * normalize(gu + vec3(1e-9)) - slope.y * normalize(gv + vec3(1e-9)));
	}`).replace('#include <tonemapping_fragment>', `	gl_FragColor = min(gl_FragColor, vec4(0.90, 0.915, 0.925, 0.66));     // (a glint never hides what lies behind the film)
	${hem ? `{ float soft = max(fwidth(vCarbonEdge), 0.05), wide = max(uHem, 1.6 * soft), inHem = 1.0 - smoothstep(wide - soft, wide + soft, vCarbonEdge), line = clamp(1.3 - abs(vCarbonEdge - wide) / soft, 0.0, 1.0) * min(1.0, 1.2 / soft);
		gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.42, 0.49, 0.54), 0.55 * inHem); gl_FragColor.a = max(gl_FragColor.a, 0.34 * inHem + 0.2 * line); }` : ''}
#include <tonemapping_fragment>`);
  } };
}

// (a filled seam: uv.x runs along the k-th strip from k to k + 1, uv.y from -1 to 1 across it)
function run(strips, controls) {
  const count = strips.count || strips, smear = strips.half ? strips : null;
  controls.run = { value: count };
  const uniforms = { uRun: controls.run, ...(smear ? { uSmear: { value: smear.half }, uSmearLong: { value: Float32Array.from({ length: 24 }, (_, i) => smear.lengths[i] ?? 100) }, uSmearRims: { value: Array.from({ length: 24 }, (_, i) => new THREE.Vector2(...(smear.rims?.[i] || [0, 0]))) } } : {}) };
  return { name: smear ? 'smear' : 'run', patch(shader) {
    coordinates(shader); Object.assign(shader.uniforms, uniforms);
    let head = 'uniform float uRun;\n', cut = '\tif (vCarbonAt.x > uRun + 1e-4) discard;';
    if (smear) {
      head += `uniform float uSmear, uSmearLong[24];\nuniform vec2 uSmearRims[24];\n${NOISE}`;
      cut += `	{
		// (the driver's side: a thin grey line in patches, the open seam between them; towards a rim it widens into the strip that comes over it. w: where
		// the unevenness is read, so that each strip goes on where the one before it ends)
		float strip = clamp(floor(vCarbonAt.x), 0.0, 23.0), total = uSmearLong[int(strip)], along = (vCarbonAt.x - strip) * total, face = floor((vCarbonAt.y + 1.5) / 3.0), across = (vCarbonAt.y - 3.0 * face) * uSmear, side = step(0.0, across) * 40.0 + 90.0 * strip, off = abs(across), soft = max(fwidth(vCarbonAt.y) * uSmear, 0.04);
		vec2 rims = uSmearRims[int(strip)]; float w = face < 0.5 ? along : face < 1.5 ? along + 30.0 : along < 0.5 * total ? 7.0 * along : total + 5.0 * (total - along);
		float inner = (face > 0.5 && face < 1.5 ? 1.0 : 0.0) * smoothstep(5.0, 16.0, min(rims.x > 0.5 ? along : 1e3, rims.y > 0.5 ? total - along : 1e3)), there = smoothstep(0.53, 0.63, carbonNoise(vec2(w / 46.0, 90.0 * strip + 51.0)) + 0.16 * (carbonNoise(vec2(w / 2.2, side + 57.0)) - 0.5));
		float full = 0.95 + 1.1 * carbonNoise(vec2(w / 13.0, side)) + 0.5 * carbonNoise(vec2(w / 4.1, side + 7.0)), pull = smoothstep(0.5, 0.85, carbonNoise(vec2(w / 23.0, side + 13.0))) * (1.0 - inner);
		full = mix(full, there * (0.62 + 0.42 * full), inner);
		float thin = full + pull * (0.5 + 1.7 * carbonNoise(vec2(w / 2.6, side + 21.0))), here = 1.0 - smoothstep(thin - soft, thin + soft, off);
		if (here < 0.5) discard;
		float body = 1.0 - smoothstep(full - 0.25 - soft, full + 0.25 + soft, off);
		diffuseColor.rgb *= mix(0.62, 0.94 + 0.12 * carbonNoise(vec2(w / 1.7, across * 1.3 + strip)), body); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.3, 0.45, 0.25))) * vec3(0.66, 0.63, 0.56), max(inner, face > 0.5 ? 0.4 : 0.0));
	}`;
    }
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', `${head}void main() {`).replace('#include <color_fragment>', `#include <color_fragment>\n${cut}`);
  } };
}
