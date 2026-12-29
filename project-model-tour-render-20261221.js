// The live side of the detail pages' model tours (project-model-tour-20261205.js; the steering
// tour's 2026-12-04 renderer, made data-driven): poses the model from its tour's channels (a rig of
// rigid moves, as steering's ideal paired-joint rig R1, and/or the model's own source motion, as
// vineRobot's growth), moves an orthographic camera between fitted keys, dims the parts not under
// discussion under an opaque white veil (one look in every beat: the shaded model, its subject at
// full shade), and projects the leader, the drafting overlays, FEA fields and plot panels (steering's
// ripple plots; vineRobot's published FEA figures). Loaded by project-case-3d.js only for a stage
// marked data-tour, after the inspector module; studio-inspector.js calls beforeRender before a
// frame is drawn and afterRender after it (both opt-in hooks), sizes its canvas with tourPixelRatio
// (below), and seeks its source motion when the director asks (seekMotion).
//
// Frame 0 is the cover: the inspector's own source view, scaled and moved by the same
// transform case-study.js gives the cover and its arrival drawing (data-tour-fit on the
// stage). At s = 1 it is the source view itself.
import * as THREE from 'three';
import { tourReady, bodyOf, cameraAt, wheelAt, channelAt, lineWeight, overlayDraw, beatIndexAt, homeFit, fieldAt, rainbow, travelEase,
  viewState, stateView, blendState, trackAt, driftState, smoothSamples, sampleAt, explodeAt, explodeOffset, lightAt, LIGHT_BASE, cutTime } from './project-model-tour-20261221.js';
import { FILM_RENDER_ORDER, filmOf, finishOf } from './studio-finishes-20261223.js';

const WORLD_ROTATION = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
const toWorld = (point) => new THREE.Vector3().fromArray(point).applyQuaternion(WORLD_ROTATION);
const WORLD_UP = new THREE.Vector3(0, 1, 0); // source Z
const SVG = 'http://www.w3.org/2000/svg';

// The tour's canvas resolution (studio-inspector.js pixelRatio option; the other projects keep the
// inspector's own caps). 2026-12-04: phones were drawn at 1.25 device pixels per CSS pixel (0.42 of a
// DPR 3 screen) and desktops at exactly 1, so the tour now draws at the screen's own density up to 3,
// and twice the density on screens under 1.5 (a 2x2 supersample the browser averages down), within
// about 6 MP of backing store; never below the old desktop cap.
export function tourPixelRatio({ devicePixelRatio = 1, width = 0, height = 0 } = {}) {
  const density = Math.max(1, Number(devicePixelRatio) || 1);
  const wanted = density < 1.5 ? 2 * density : Math.min(density, 3);
  const budget = width > 0 && height > 0 ? Math.sqrt(6e6 / (width * height)) : wanted;
  return Math.max(Math.min(density, 2), Math.min(wanted, budget));
}

// ---- a machine's fade (machining-20261216) ----
// A machine part (steering's lathes and mill) whitens with its distance from a focus (the work): untouched within
// near, white beyond far (source units, carried into the world by the model's matrix), and as a whole by its
// presence (1 shown, 0 white). Opaque, mixed to the stage's white after tone mapping, as the veil is; a part whose
// presence is 0 is hidden. The uniforms are the material's own, so a see-through copy (fadeMaterial) shares them.
function machineFade(material) {
  const uniforms = { uTourFocus: { value: new THREE.Vector3() }, uTourRange: { value: new THREE.Vector2(1e6, 2e6) }, uTourPresence: { value: 1 } };
  material.userData.tourFade = uniforms;
  return addHook(material, 'tour-machine-fade', (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader.replace('void main() {', 'varying vec3 vTourWorld;\nvoid main() {')
      .replace('#include <project_vertex>', '#include <project_vertex>\n\tvTourWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', 'uniform vec3 uTourFocus;\nuniform vec2 uTourRange;\nuniform float uTourPresence;\nvarying vec3 vTourWorld;\nvoid main() {')
      .replace(/\}\s*$/, '\tfloat tourAway = smoothstep(uTourRange.x, uTourRange.y, distance(vTourWorld, uTourFocus));\n\tgl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.0), max(tourAway, 1.0 - uTourPresence));\n}\n');
  });
}
// A shader hook on a tour part's own material (machining-20261216): hooks run in the order added; the program's key
// names them all, so a material with the same hooks shares one program. A see-through copy (fadeMaterial) runs them too.
function addHook(material, key, hook) {
  const hooks = material.userData.tourHooks || (material.userData.tourHooks = []);
  hooks.push(hook);
  material.userData.tourHookKey = material.userData.tourHookKey ? `${material.userData.tourHookKey}+${key}` : key;
  // (toolkit-20261223: with the renderer, which a photo finish asks for its density: studio-finishes-20261223.js, print)
  material.onBeforeCompile = (shader, renderer) => { for (const each of material.userData.tourHooks) each(shader, renderer); };
  material.customProgramCacheKey = () => material.userData.tourHookKey;
  return material;
}
// A material's copy with its shader's hooks (a copy's user data is a JSON copy: no hook functions survive it; the source's
// own shader, its photo finish, is carried over as a hook, or its tour hooks if it has any).
// (toolkit-20261223: what a copy was made from, so a copied film wall is still known for one)
const COPIED = new WeakMap();
const filmIn = (material) => (material ? filmOf(material) || filmIn(COPIED.get(material)) : null);
function hookedCopy(source) {
  const material = source.clone();
  COPIED.set(material, source);
  delete material.userData.tourHooks; delete material.userData.tourHookKey;
  const own = source.userData.tourHooks;
  if (own?.length) own.forEach((hook, k) => addHook(material, k ? `own${k}` : source.userData.tourHookKey, hook));
  else if (source.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile) addHook(material, source.customProgramCacheKey(), source.onBeforeCompile);
  return material;
}
// realism-20261217 (machines): a tour part's own shader given by its rig as plain strings (steering's shop look, in
// project-model-tour-steering-machines-20261221.js): declarations at the head of each stage, chunk replacements, a
// line at the start of the fragment's main; uniforms as numbers or 2 to 4 numbers. With `fade` the material gets the
// machine's fade uniforms (set from the pose's fade, as machineFade's) without machineFade's whitening: the patch shows
// the part's presence itself.
function shaderPatch(material, patch) {
  const uniforms = {};
  for (const [name, value] of Object.entries(patch.uniforms || {})) uniforms[name] = { value: Array.isArray(value) ? new [THREE.Vector2, THREE.Vector3, THREE.Vector4][value.length - 2](...value) : value };
  if (patch.fade) material.userData.tourFade = Object.assign(uniforms, { uTourFocus: { value: new THREE.Vector3() }, uTourRange: { value: new THREE.Vector2(1e6, 2e6) }, uTourPresence: { value: 1 } });
  return addHook(material, patch.key, (shader) => {
    Object.assign(shader.uniforms, uniforms);
    let vertex = shader.vertexShader.replace('void main() {', `${patch.vertexHead || ''}\nvoid main() {`);
    for (const [from, to] of patch.vertex || []) vertex = vertex.replace(from, to);
    let fragment = shader.fragmentShader.replace('void main() {', `${patch.fragmentHead || ''}\nvoid main() {${patch.fragmentStart || ''}`);
    for (const [from, to] of patch.fragment || []) fragment = fragment.replace(from, to);
    shader.vertexShader = vertex; shader.fragmentShader = fragment;
  });
}
// ---- the TIG arc's light (machining-20261216, steering's weld beats) ----
// The arc lights the tour's own parts near it (the torch's cup, the bead, the filler rod, the heat tint): a warm
// point light with a soft core, falling off with distance (millimetres in the source, so the look does not depend on
// the stage's scale) and gone past its reach. It is a term in those parts' own shaders, set by uniforms each pose (0
// when the torch is not welding), not a three.js light: a light added to the scene would change every program's light
// count and re-link every shader of the model. The model's own parts near the arc get the same light from an overlay
// the rig builds on their surfaces (steering's made-insert-light and made-mount-light).
// realism-20261217: a second mode (uTourArcMode 1, the rack mount's weld): the arc and the pool are real lights in the
// shader's own lighting (the standard material's direct term: diffuse and a specular glint on the metal, which the warm
// diffuse-only light could hardly show on steel), cool white from the arc and orange from the pool, each falling off
// over its radius and gone by its reach (mm); and the rest of the light dips while the arc burns (uTourArcDim), as a
// camera's exposure does for the arc, so the arc and what it lights read on the white page. Mode 0 is unchanged.
const ARC_DIRECT = `
#ifndef TOUR_ARC_DIRECT
#define TOUR_ARC_DIRECT
uniform float uTourArcMode;
uniform float uTourArcDim;
uniform vec3 uTourPoolWorld;
uniform vec3 uTourPoolColor;
uniform float uTourPoolStrength;
uniform vec2 uTourPoolShape;
// steering-wow-20261221: how far a ray (from o along d, a unit) passes from the segment a to b, and where on it (s, 0 to 1).
float tourRayGap(vec3 o, vec3 d, vec3 a, vec3 b, out float s, out float t) {
	vec3 u = b - a, w = a - o;
	float A = dot(u, u), B = dot(d, u), D = dot(d, w), E = dot(u, w);
	s = clamp((B * D - E) / max(A - B * B, 1e-9), 0.0, 1.0);
	t = max(0.0, D + B * s);
	return length(o + d * t - a - u * s);
}
// (and the filler rod's shadow in the arc's light: a soft-edged one, sharper where the rod is close to what it falls on)
float tourRodShade(vec3 position) {
	#ifdef TOUR_NO_ROD
	return 1.0;
	#else
	if (uTourRodR <= 0.0) return 1.0;
	vec3 to = (viewMatrix * vec4(uTourArcWorld, 1.0)).xyz - position;
	float len = max(length(to), 1e-7), s, t;
	float gap = tourRayGap(position, to / len, (viewMatrix * vec4(uTourRodA, 1.0)).xyz, (viewMatrix * vec4(uTourRodB, 1.0)).xyz, s, t) * uTourArcScale;
	if (t >= len) return 1.0;
	float soft = 0.25 + 0.6 * clamp(t / len, 0.0, 1.0);
	return mix(0.12, 1.0, smoothstep(uTourRodR * (1.0 - soft), uTourRodR * (1.0 + soft), gap));
	#endif
}
void tourArcDirect(vec3 world, vec3 colour, float scale, float radius, float reach, vec3 position, vec3 n, vec3 viewDir, vec3 clearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight light) {
	vec3 L = (viewMatrix * vec4(world, 1.0)).xyz - position;
	float len = max(length(L), 1e-7), mm = len * scale;
	float k = 1.0 / (1.0 + mm * mm / (radius * radius)) * (1.0 - smoothstep(0.6 * reach, reach, mm));
	IncidentLight incident;
	incident.color = colour * k; incident.direction = L / len; incident.visible = true;
	#ifdef TOUR_ARC_SOFT
	// (the fix round: on the plates and the shaft a rough steel's broad light, brightest at the joint and falling off up both faces: the narrow glint
	// alone made two white ovals standing off from the arc)
	PhysicalMaterial soft = material;
	soft.roughness = max(material.roughness, 0.78);
	incident.color *= 0.5;
	RE_Direct_Physical(incident, position, n, viewDir, clearcoatNormal, soft, light);
	light.directDiffuse += material.specularColor * incident.color * (0.75 * saturate(dot(n, incident.direction)) + 0.06);
	#else
	RE_Direct_Physical(incident, position, n, viewDir, clearcoatNormal, material, light);
	#endif
}
#endif
`;
const ARC_DIRECT_APPLY = `
	if (uTourArcMode > 0.5) {
		float tourExposure = 1.0 - uTourArcDim;
		reflectedLight.directDiffuse *= tourExposure; reflectedLight.directSpecular *= tourExposure;
		reflectedLight.indirectDiffuse *= tourExposure; reflectedLight.indirectSpecular *= tourExposure;
		if (uTourArcStrength > 0.0) tourArcDirect(uTourArcWorld, uTourArcColor * uTourArcStrength * tourRodShade(geometryPosition), uTourArcScale, uTourArcRadius, uTourArcReach, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);
		if (uTourPoolStrength > 0.0) tourArcDirect(uTourPoolWorld, uTourPoolColor * uTourPoolStrength, uTourArcScale, uTourPoolShape.x, uTourPoolShape.y, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);
	}`;
const ARC_UNIFORMS = '#ifndef TOUR_ARC_UNIFORMS\n#define TOUR_ARC_UNIFORMS\nuniform vec3 uTourArcWorld;\nuniform vec3 uTourArcColor;\nuniform float uTourArcStrength;\nuniform float uTourArcScale;\nuniform float uTourArcRadius;\nuniform float uTourArcReach;\nuniform vec3 uTourArcFoot;\nuniform vec3 uTourArcTop;\nuniform float uTourArcHot;\nuniform float uTourArcLevel;\nuniform vec3 uTourRodA;\nuniform vec3 uTourRodB;\nuniform float uTourRodR;\n#endif\n';
function arcLit(material, uniforms) {
  return addHook(material, 'tour-arc-light', (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader.replace('void main() {', 'varying vec3 vTourArcWorld;\nvoid main() {')
      .replace('#include <project_vertex>', '#include <project_vertex>\n\tvTourArcWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', `${ARC_UNIFORMS}varying vec3 vTourArcWorld;\n${ARC_DIRECT}\nvoid main() {`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
	if (uTourArcMode < 0.5 && uTourArcStrength > 0.0) {
		vec3 tourArcL = uTourArcWorld - vTourArcWorld;
		float tourArcLength = max(length(tourArcL), 1e-7), tourArcMm = tourArcLength * uTourArcScale;
		float tourArcNL = max(dot(inverseTransformDirection(normal, viewMatrix), tourArcL / tourArcLength), 0.0);
		float tourArcE = uTourArcStrength * tourArcNL / (1.0 + tourArcMm * tourArcMm / (uTourArcRadius * uTourArcRadius)) * (1.0 - smoothstep(0.6 * uTourArcReach, uTourArcReach, tourArcMm));
		reflectedLight.directDiffuse += (material.diffuseColor + 0.6 * material.specularColor) * uTourArcColor * tourArcE;
	}${ARC_DIRECT_APPLY}`);
  });
}
// steering-wow-20261221: hot steel's (or tungsten's) own light at its heat h (0 cold, 1 white hot): dull red, orange, yellow,
// near white, saturated until it is nearly white, rising as h^1.35.
const HOT_COLOUR = `
#ifndef TOUR_HOT
#define TOUR_HOT
vec3 tourHot(float h) {
	h = clamp(h, 0.0, 1.0);
	vec3 c = mix(vec3(0.8, 0.07, 0.01), vec3(1.0, 0.27, 0.025), smoothstep(0.12, 0.42, h));
	c = mix(c, vec3(1.0, 0.55, 0.13), smoothstep(0.42, 0.72, h));
	c = mix(c, vec3(1.0, 0.86, 0.6), smoothstep(0.7, 1.0, h));
	return c * pow(h, 1.35);
}
#endif
`;
// steering-wow-20261221: a part heated by the arc at its own end (steering's tungsten point and rod tip, over arcLit): it glows by its
// distance from the arc's top (the tungsten) or its foot (the rod), `reach` mm, with uTourArcHot (the arc's level, and a
// moment after it stops, as the point cools).
function arcHeated(material, { at = 'top', reach = 2, gain = 3 }) {
	return addHook(material, `tour-arc-heated-${at}-${reach}-${gain}`, (shader) => {
		shader.fragmentShader = `#define TOUR_NO_ROD\n${shader.fragmentShader}`.replace('void main() {', `${HOT_COLOUR}void main() {`)
			.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
	float tourSelf = uTourArcHot * exp(-pow(distance(vTourArcWorld, ${at === 'top' ? 'uTourArcTop' : 'uTourArcFoot'}) * uTourArcScale / ${Number(reach).toFixed(3)}, 1.5));
	diffuseColor.rgb *= 1.0 - 0.8 * smoothstep(0.1, 0.6, tourSelf);
	totalEmissiveRadiance += tourHot(tourSelf) * ${Number(gain).toFixed(3)};`);
	});
}
// realism-20261217: the rack mount's own plate and tabs while it is welded (steering's weld field, set per pose; off, and
// costing one branch, everywhere else): (1) the heat tint, the steel's colour changed by the oxide on it, read off each
// seam's own frame (along it, into the gap, down the tab; mm): its distance from the bead's toe over the tint's width
// (wider on the plate than on the tab, wavering along the seam and across it, fainter through the metal to the far
// faces), coloured from the rig's table (TINT_STOPS' monotone cubic: grey at the toe, blue, purple, bronze, straw, bare
// metal), coming in behind the torch by the time since the arc passed there (the outer colours a little later), patchy;
// (2) a dull red glow in the metal beside the pool, gone within half a second; (3) the inside corners a little darker
// in the room's light (less of the room reaches into a corner); (4) the arc's and the pool's light (ARC_DIRECT).
// (stage 2: (5) a fill: the white page's light bounced back into the faces that see the room's dark floor (the plate's
// inner face, the bead in its corner), as a floor under the room's reflection and its diffuse light, so the same steel
// reads as the same steel on every face, a mid-dark grey with its form where it faces away; the corner's darkening
// tighter, in the corner alone. The floor is a soft card of light behind the viewer and a little below it (the page):
// what a face reflects toward it gets up to `hi`, what it reflects away from it `lo`, over a cosine from `from` to `to`,
// so a face's reflection still changes with its slope (a bead's ripples catch it on their crowns). tourFill(lo, hi,
// diffuse, from, to): the plate's and the tab's in weldSurface (broad), the bead's (narrower and darker away from the
// card, so it reads as metal; the plate's at its toes, where it wets into the plate) in beadScale.)
// (the fix round: `near`, a view-space offset, mm over its distance: a card near the work, so its light grades across a flat face too)
const tourFill = (lo, hi, diffuse, from, to, near = '') => `
	#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	if (uTourWeldOn > 0.0) {
		float tourCard = smoothstep(${from}, ${to}, dot(normalize(reflect(-geometryViewDir, normal)${near}), normalize(vec3(-0.2, -0.3, 1.0))));
		radiance += max(vec3(0.0), vec3(mix(${lo}, ${hi}, tourCard) * uTourWeldOn) - radiance) * 0.85;
		iblIrradiance += max(vec3(0.0), vec3(${diffuse} * uTourWeldOn) - iblIrradiance) * 0.85;
	}
	#endif`;
// (correction round: on the mount's plate and tabs (the weld field in line mode, uTourWeldShape.w > 0) the fill's low end
// 0.5, was 0.3, so the tab's inner face beside the near bead, facing away from the card, is not so dark beside the plate;
// the shaft's, ring mode, as before)
const TOUR_FILL = tourFill('(uTourWeldShape.w < 0.0 ? 0.3 : 0.4)', '0.95', '0.8', '-0.6', '0.95', ' + tourNear'), BEAD_FILL = tourFill('mix(uTourBeadFill.x, 0.3, tourBeadToe)', 'mix(uTourBeadFill.y, 0.85, tourBeadToe)', 'mix(0.6, 0.9, tourBeadToe)', 'mix(0.0, -0.6, tourBeadToe)', 'mix(0.95, 0.9, tourBeadToe)');
// process-20261222: a look with `own` is a piece still apart from what it is welded to (steering's plates, tube and splined ends). Its
// weld field is read where the piece will sit (uTourWeldSeat: the seated part's place, so its grain and edges ride with it as it closes in).
// uTourWeldOwn: how much of its own finish it shows (0 none: the look is then exactly the common one), how far the joint is shut (0 to 1:
// the shade in its corner), how plain the open joint's line is, and how much a `ring` piece's teeth are shaded as the round they stand on
// (weld.spin, 0 to 1: while it turns fast, so they do not flicker). own: { tone, cut (its cut edges' tone), depth (its grain's),
// run (the way its grain lies, a unit in the part's own frame), face (a plate's face; without it the piece is round, run its axis or, with
// `ring`, round it), at (a point on a round one's axis) }.
function weldSurface(material, uniforms, own = null) {
  return addHook(material, own ? 'tour-weld-surface-seated' : 'tour-weld-surface', (shader) => {
    Object.assign(shader.uniforms, uniforms);
    if (own) {
      Object.assign(shader.uniforms, { uTourOwn: { value: new THREE.Vector4(own.tone, own.cut ?? own.tone, own.depth, own.ring ? 1 : 0) }, uTourOwnRun: { value: new THREE.Vector3(...own.run) },
        uTourOwnFace: { value: new THREE.Vector3(...(own.face || [0, 0, 0])) }, uTourOwnAt: { value: new THREE.Vector3(...(own.at || [0, 0, 0])) }, uTourOwnMm: { value: 1 / own.unit } });
      shader.vertexShader = shader.vertexShader.replace('void main() {', 'uniform mat4 uTourWeldSeat;\nuniform float uTourOwnMm;\nvarying vec3 vTourOwn;\nvarying vec3 vTourOwnN;\nvoid main() {\n\tvTourOwn = position * uTourOwnMm;\n\tvTourOwnN = normal;');
    }
    shader.vertexShader = shader.vertexShader.replace('void main() {', 'varying vec3 vTourWeldWorld;\nvoid main() {')
      .replace('#include <project_vertex>', `#include <project_vertex>\n\tvTourWeldWorld = (${own ? 'uTourWeldSeat' : 'modelMatrix'} * vec4(transformed, 1.0)).xyz;`);
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', `${own ? '#define TOUR_SEATED\n' : ''}#define TOUR_ARC_SOFT
${ARC_UNIFORMS}${ARC_DIRECT}
#ifndef TOUR_WELD_ON
#define TOUR_WELD_ON
uniform float uTourWeldOn;
#endif
uniform vec3 uTourWeldA[2];
uniform vec3 uTourWeldT[2];
uniform vec3 uTourWeldGap[2];
uniform vec3 uTourWeldDown[2];
uniform vec2 uTourWeldFront;
uniform vec4 uTourWeldShape;
uniform vec4 uTourWeldCool;
uniform vec4 uTourWeldRing;
uniform float uTourWeldAge[34];
uniform vec4 uTourWeldLut[32];
varying vec3 vTourWeldWorld;
#ifdef TOUR_SEATED
uniform mat4 modelMatrix;
uniform mat4 uTourWeldSeat;
uniform vec4 uTourWeldOwn;
uniform vec4 uTourOwn;
uniform vec3 uTourOwnRun;
uniform vec3 uTourOwnFace;
uniform vec3 uTourOwnAt;
varying vec3 vTourOwn;
varying vec3 vTourOwnN;
#endif
${HOT_COLOUR}float tourWeldHash(vec2 p) { vec3 q = fract(p.xyx * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float tourWeldNoise(vec2 p) {
	vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
	return mix(mix(tourWeldHash(i), tourWeldHash(i + vec2(1.0, 0.0)), u.x), mix(tourWeldHash(i + vec2(0.0, 1.0)), tourWeldHash(i + vec2(1.0, 1.0)), u.x), u.y);
}
// (a line of half width h, d from its middle, as a screen's pixel p wide sees it; and how far, mm, one pixel goes along a direction)
float tourHair(float d, float h, float p) { p = max(p, 1e-4); return (clamp(d + 0.5 * p, -h, h) - clamp(d - 0.5 * p, -h, h)) / p; }
#define tourSpan(way) (0.85 * uTourArcScale * (abs(dot(tourPixX, way)) + abs(dot(tourPixY, way))))
float tourWeldAgeAt(int k, float x, float front) {
	if (x > front + 1e-4 || front <= 0.0) return -1.0;
	float f = clamp(x, 0.0, 1.0) * 16.0;
	int n = min(15, int(floor(f)));
	float a = uTourWeldAge[k * 17 + n], b = uTourWeldAge[k * 17 + n + 1];
	if (a < 0.0) return 0.0;
	if (b >= 0.0) return mix(a, b, f - float(n));
	float xn = float(n) / 16.0;
	return front > xn ? a * max(0.0, front - x) / (front - xn) : 0.0;
}
void main() {`)
      .replace('#include <color_fragment>', `#include <color_fragment>
	float tourWeldTint = 0.0, tourWeldHeat = 0.0, tourWeldAo = 1.0, tourOpen = 0.0;
	vec3 tourWeldColour = vec3(1.0), tourLean = vec3(0.0), tourNear = vec3(0.0);
	if (uTourWeldOn > 0.0) {
		// (the face's own normal, from the screen derivatives: faces end-on to a seam, the plate's cut end, show its tint
		// as rings round the corner; they take it at half strength)
		vec3 tourPixX = dFdx(vTourWeldWorld), tourPixY = dFdy(vTourWeldWorld), tourWeldN = normalize(cross(tourPixX, tourPixY));
		// (the fix round: the near card's offset, a card of light about 70 mm off; the steel's fine grain, along the plate's rolling and round the
		// shaft as it was turned, in the light alone; and, below, the plates' edges eased over a few tenths of a millimetre in the light)
		{
			vec3 g = vTourWeldWorld - uTourWeldA[0], across;
			tourNear = clamp((viewMatrix * vec4(g, 0.0)).xyz * uTourArcScale / 85.0, vec3(-0.55), vec3(0.55)) * vec3(1.0, 1.0, 0.0);
			vec2 fine;
			if (uTourWeldShape.w < 0.0) {
				vec3 q = g - dot(g, uTourWeldT[0]) * uTourWeldT[0];
				fine = vec2(fract(0.5 - atan(dot(q, uTourWeldDown[0]), dot(q, uTourWeldGap[0])) / 6.2831853) * 9.0, dot(g, uTourWeldT[0]) * uTourArcScale * 8.0); across = uTourWeldT[0];
			} else if (abs(dot(tourWeldN, uTourWeldT[0])) > 0.9) {
				across = uTourWeldDown[0];
				fine = vec2(dot(g, uTourWeldGap[0]) * uTourArcScale * 0.3, dot(g, across) * uTourArcScale * 6.0);
			} else {
				across = normalize(cross(tourWeldN, uTourWeldT[0]));
				fine = vec2(dot(g, uTourWeldT[0]) * uTourArcScale * 0.3, dot(g, across) * uTourArcScale * 6.0);
			}
			float grain = 0.6 * tourWeldNoise(fine) + 0.4 * tourWeldNoise(fine * vec2(2.3, 1.9) + 7.0) - 0.5;
			tourLean += across * grain * (uTourWeldShape.w < 0.0 ? 0.06 : 0.1) * (1.0 - smoothstep(0.3, 0.7, fwidth(fine.y)));
			diffuseColor.rgb *= 1.0 + (uTourWeldShape.w < 0.0 ? 0.05 : 0.1) * uTourWeldOn * grain * (1.0 - smoothstep(0.3, 0.7, fwidth(fine.y)));
		}
		for (int k = 0; k < 2; k++) {
			vec3 rel = vTourWeldWorld - uTourWeldA[k];
			// (stage 2: a seam is a line (the mount's T-joints, uTourWeldShape.w 1) or a ring round a shaft (the shaft's
			// inserts, w -span): there T is the shaft's axis out of it, Gap and Down the directions of the seam's start and a
			// quarter turn on, uTourWeldRing the corner's radius, the toes (down the shaft's outside from its end face, the bead
			// washing over the end face's edge; up the neck, from the end face) and the shaft's outside radius, mm; its x along
			// from the angle round, and the distance from the nearer toe back along the shaft's outside, or up the insert)
			float along, alongN, xs, grow, side, dist, r, over = 0.0, before = 1e3;
			vec3 tourWeldDir;
			if (uTourWeldShape.w < 0.0) {
				float a = dot(rel, uTourWeldT[k]) * uTourArcScale;
				vec3 q = rel - dot(rel, uTourWeldT[k]) * uTourWeldT[k];
				vec2 e = vec2(dot(q, uTourWeldGap[k]), dot(q, uTourWeldDown[k])) * uTourArcScale;
				float rr = length(e);
				if (a < -24.0 || a > uTourWeldRing.z + 16.0 || rr > uTourWeldRing.w + 1.0 || rr < uTourWeldRing.x - 1.5) continue;
				float turn = atan(e.y, e.x) / 6.2831853;
				xs = fract(-turn) / -uTourWeldShape.w;
				before = (1.0 - fract(-turn)) * uTourWeldShape.z / -uTourWeldShape.w;
				along = xs * uTourWeldShape.z; alongN = fract(0.5 - turn) * uTourWeldShape.z;
				// (merge round: the shaft's outside radius counts as the tube only up to the neck's toe; past it, at that radius,
				// are the insert's spline teeth, which took the tint and the glow at distance 0, a pink patch up to 16 mm away)
				bool tube = a < 0.3 || (rr > uTourWeldRing.w - 0.6 && a < uTourWeldRing.z);
				dist = tube ? max(0.0, -a - uTourWeldRing.y) : 1.2 * max(0.0, a - uTourWeldRing.z);
				side = tube ? uTourWeldShape.x : uTourWeldShape.y;
				r = length(vec2(rr - uTourWeldRing.x, a) - 0.8);
				grow = 0.97;
				tourWeldDir = normalize(cross(uTourWeldT[k], q));
			} else {
				along = dot(rel, uTourWeldT[k]) * uTourArcScale;
				float u = dot(rel, uTourWeldGap[k]) * uTourArcScale, w = dot(rel, uTourWeldDown[k]) * uTourArcScale;
				over = max(0.0, max(-along, along - uTourWeldShape.z));
				if (uTourWeldRing.z > 0.0 && u < 33.4 && u > -uTourWeldRing.y - 0.5 && w > -uTourWeldRing.y - 0.5 && min(u, w) < 0.6) {
					float R = uTourWeldRing.z, e0 = along + uTourWeldRing.x, e1 = uTourWeldShape.z + uTourWeldRing.x - along;
					float ease = smoothstep(0.6, 2.5, R / max(fwidth(along) + fwidth(u) + fwidth(w), 1e-5));
					if (abs(dot(tourWeldN, uTourWeldT[k])) > 0.9) {
						if (u > 0.0 && w < 0.1) tourLean += uTourWeldDown[k] * ease * max(0.0, 1.0 + w / R);
						if (w > 0.0 && u < 0.1) tourLean += uTourWeldGap[k] * ease * max(0.0, 1.0 + u / R);
						tourLean -= uTourWeldDown[k] * ease * max(0.0, 1.0 - (w + uTourWeldRing.y) / R) * step(0.0, u + uTourWeldRing.y);
						tourLean -= uTourWeldGap[k] * ease * max(0.0, 1.0 - (u + uTourWeldRing.y) / R);
					} else {
						#ifdef TOUR_SEATED
						// (a piece that runs on past the joint's ends has no edge there)
						ease *= 1.0 - uTourWeldOwn.x * max(step(min(e0, e1), -0.3), step(0.1, w));
						#endif
						tourLean += uTourWeldT[k] * ease * (max(0.0, 1.0 - max(0.0, e1) / R) - max(0.0, 1.0 - max(0.0, e0) / R));
					}
				}
				if (over > 12.0 || u > 24.0 || w > 24.0 || u < -8.0 || w < -8.0) continue;
				r = length(vec2(u, w) - 0.8) + 0.65 * max(0.0, -u) + 0.65 * max(0.0, -w);
				r = sqrt(r * r + over * over);
				dist = max(0.0, r - 2.3);
				if (u > -0.05 && w > -0.05) tourWeldAo = min(tourWeldAo, 1.0 - 0.4 * exp(-(u + w) / 1.4) * (1.0 - smoothstep(0.0, 4.0, over)));
				xs = clamp(along / uTourWeldShape.z, 0.0, 1.0); alongN = along;
				grow = 0.72 + 0.5 * xs;
				side = u > w ? uTourWeldShape.x : uTourWeldShape.y;
				tourWeldDir = uTourWeldT[k];
			}
			float front = k == 0 ? uTourWeldFront.x : uTourWeldFront.y;
			#ifdef TOUR_SEATED
			// (the open joint, until the pool has gone by: a hairline where the two pieces meet, as wide as it is and no wider than the screen can show,
			// in the shade they throw on each other, their broken edges leaning into it; the ends and the outside, which no bead covers, keep a
			// faint one until the pieces' own finishes are gone. A ring's joint has no hairline: its groove is its own steel, shaded down to the root, and
			// the end face round it goes into one even shade from its rim: near black at the insert, it read as rings within rings)
			{
				float ahead = 1.0 - smoothstep(-0.012, 0.012, front * 1.03 - 0.013 - clamp(xs, 0.0, 1.0));
				if (uTourWeldShape.w < 0.0) {
					float ga = dot(rel, uTourWeldT[k]) * uTourArcScale, gr = length(rel - dot(rel, uTourWeldT[k]) * uTourWeldT[k]) * uTourArcScale, deep = uTourWeldRing.w - gr;
					// (the bead begins thin: its first millimetres leave the groove open, until the pool comes round over them)
					ahead = max(ahead, (1.0 - smoothstep(0.012, 0.05, xs)) * (1.0 - smoothstep(-0.012, 0.012, front * 1.03 - 0.013 - xs + 1.0 / uTourWeldShape.w)));
					bool face = abs(dot(tourWeldN, uTourWeldT[k])) > 0.9 && ga < 0.2;
					float open = 1.0 - smoothstep(uTourWeldRing.z - 0.6, uTourWeldRing.z, ga);
					if (face) tourOpen = max(tourOpen, ahead * 0.38 * smoothstep(0.0, 1.9, deep));
					else if (ga > -0.2 && open > 0.0) {
						tourOpen = max(tourOpen, ahead * open * (0.48 * smoothstep(0.0, 1.6, deep) + 0.18 * exp(-max(ga, 0.0) / 0.8) * smoothstep(0.0, 0.8, deep)));
					}
				} else {
					float gu = dot(rel, uTourWeldGap[k]) * uTourArcScale, gw = dot(rel, uTourWeldDown[k]) * uTourArcScale;
					bool inner = gu > -0.08;
					if (inner ? gw > -0.08 : gu > -uTourWeldRing.y - 0.4) {
						float pu = tourSpan(uTourWeldGap[k]), pw = tourSpan(uTourWeldDown[k]), past = over - uTourWeldRing.x;
						float d = inner ? max(gu, gw) : gw, p = inner && gu > gw ? pu : pw;
						float hair = tourHair(d, 0.08, p) * (1.0 - smoothstep(0.02, 0.04 + tourSpan(uTourWeldT[k]), past));
						float shade = (inner ? 0.46 * exp(-max(d, 0.0) / 1.0) : 0.18 * exp(-abs(d) / 0.5)) * exp(-max(0.0, past) / 0.5);
						float still = inner ? ahead : max(ahead, 0.55 * uTourWeldOwn.x);
						tourOpen = max(tourOpen, still * (1.0 - (1.0 - shade) * (1.0 - 0.66 * hair)));
						if (!inner) tourLean += uTourWeldDown[k] * (gw < 0.0 ? 1.0 : -1.0) * 0.55 * still * uTourWeldOwn.z * (1.0 - smoothstep(0.08, 0.28, abs(gw))) * smoothstep(0.5, 1.6, 0.28 / max(pw, 1e-5)) * step(past, 0.04);
					}
				}
			}
			#endif
			float age = tourWeldAgeAt(k, xs, front);
			// (ahead of the pool the steel is not yet welded but warms within a millimetre or two of it: the heat runs on
			// past the front and fades, so there is no edge across the plate where the arc is)
			// (correction round: nothing ahead of the pool, so no orange ring round it; was a glow running on past the front)
			// (the fix round: round the shaft the heat runs back past the seam's start too, fading over 9 mm: it stopped there in a straight line)
			float keep = uTourWeldShape.w < 0.0 && front > 0.0 ? 1.0 - smoothstep(0.0, 9.0, before) : 0.0;
			if (age < 0.0 && !(keep > 0.0)) continue;
			float n1 = tourWeldNoise(vec2(alongN * 0.17 + float(k) * 9.1, dist * 0.06 + 3.0));
			float n2 = tourWeldNoise(vec2(alongN * 0.55 + float(k) * 4.3, dist * 0.42 + 11.0));
			float n3 = tourWeldNoise(vec2(alongN * 1.9 + 5.0, dist * 1.7 + float(k) * 2.0));
			// (wider toward the run's end, where the heat has built up, and wandering with the noise; past the ends it fades fast;
			// round a ring, no end: its noise from the far side, so its seam in the noise is behind the shaft)
			float width = side * (0.79 + 0.33 * n1 + 0.1 * (n2 - 0.5)) * grow;
			float f = dist / width + 0.09 * (n2 - 0.5) + 0.05 * (n3 - 0.5);
			// (stage 2: the outer colours' edge ragged, as heat tint is: two finer noises, stronger toward the edge)
			float n4 = tourWeldNoise(vec2(alongN * 0.8 + float(k) * 7.7, dist * 0.8 + 21.0)), n5 = tourWeldNoise(vec2(alongN * 2.6 + 13.0, dist * 2.2 + float(k) * 5.0));
			f += smoothstep(0.3, 0.85, f) * (0.15 * (n4 - 0.5) + 0.07 * (n5 - 0.5));
			float shown = age < 0.0 ? 0.0 : smoothstep(uTourWeldCool.y + uTourWeldCool.w * dist, uTourWeldCool.z + uTourWeldCool.w * dist, age);
			if (keep > 0.0) shown = max(shown, keep * smoothstep(uTourWeldCool.y + uTourWeldCool.w * dist, uTourWeldCool.z + uTourWeldCool.w * dist, tourWeldAgeAt(k, 0.0, front)));
			if (age < 0.0) { age = 1e3; }
			float fi = clamp(f, 0.0, 1.0) * 31.0;
			int i = min(30, int(floor(fi)));
			vec4 c = mix(uTourWeldLut[i], uTourWeldLut[i + 1], fi - float(i));
			float a = c.a * shown * (0.78 + 0.3 * n2 + 0.14 * (n3 - 0.5)) * (1.0 - smoothstep(0.92, 1.0, f)) * exp(-over / 2.5) * (1.0 - 0.5 * abs(dot(tourWeldN, tourWeldDir)));
			if (a > tourWeldTint) { tourWeldTint = a; tourWeldColour = c.rgb; }
			// (the members' glow: a soft gaussian round the seam's line, no edge at the toe; correction round: dull and brief,
			// rising as the heat soaks out of the pool (none at the arc itself, which is the pool's) and gone with the bead's
			// glow, uTourWeldCool.x, its reach about 1.7 mm; was full strength at the arc over about 2 mm)
			// (last look round: a faint glow on the steel right beside the bead, falling off over about 2 mm from its toes
			// (dist; was from the corner, so on the mount it lay under the bead), rising over the first 0.05 s behind the
			// arc (no edge across the plate at the pool's front) and fading with the bead's own glow)
			// (steering-wow-20261221: within a millimetre or so of the bead's toe, and none past the seam's ends but a little)
			float tourToe = max(0.0, max(dist, over > 0.0 ? r - 1.0 : 0.0));
// (the fix round: where a ring's seam runs on over its own start, the steel there is heated a second time: by the pass that is on it)
			float xh = uTourWeldShape.w < 0.0 && front > xs - 1.0 / uTourWeldShape.w ? xs - 1.0 / uTourWeldShape.w : xs, ah = xh > xs ? tourWeldAgeAt(k, xh, front) : age;
			tourWeldHeat = max(tourWeldHeat, 0.17 * exp(-max(0.0, (front - xh) * uTourWeldShape.z - 3.0) / 3.5) * (uTourWeldShape.w < 0.0 ? smoothstep(1.2, 4.0, xh * uTourWeldShape.z) : smoothstep(1.5, 5.0, xh * uTourWeldShape.z)) * smoothstep(0.0, 3.2, (front - xh) * uTourWeldShape.z - 0.5 * tourToe) * (0.4 * exp(-ah / 0.2) + 0.6 * pow(1.0 - smoothstep(0.0, uTourWeldCool.x, ah), 1.2)) * exp(-tourToe * tourToe / 0.16));
		}
		tourWeldTint *= uTourWeldOn; tourWeldHeat *= uTourWeldOn; tourWeldAo = mix(1.0, tourWeldAo, uTourWeldOn);
		#ifdef TOUR_SEATED
		tourWeldAo = mix(1.0, tourWeldAo, uTourWeldOwn.y);
		if (uTourWeldOwn.x > 0.0) {
			vec3 q = vTourOwn - uTourOwnAt;
			vec2 lay; float cut = 0.0;
			if (dot(uTourOwnFace, uTourOwnFace) > 0.0) {
				vec3 side = cross(uTourOwnFace, uTourOwnRun);
				cut = 1.0 - smoothstep(0.6, 0.85, abs(dot(normalize(vTourOwnN), uTourOwnFace)));
				vec2 flatLay = vec2(dot(q, uTourOwnRun), dot(q, side)), cutLay = vec2(dot(q, uTourOwnFace), dot(q, uTourOwnRun) + dot(q, side));
				lay = mix(flatLay, cutLay, step(0.5, cut));
			} else {
				vec3 e1 = normalize(cross(uTourOwnRun, vec3(0.31, 0.93, 0.12))), e2 = cross(uTourOwnRun, e1);
				vec2 round = vec2(dot(q, uTourOwnRun), 8.0 * atan(dot(q, e2), dot(q, e1)));
				lay = uTourOwn.w > 0.5 ? round.yx : round;
			}
			float away = 1.0 - smoothstep(0.35, 0.9, fwidth(lay.y) * 2.6);
			float streak = 0.55 * tourWeldNoise(vec2(lay.x * 0.05, lay.y * 2.6)) + 0.45 * tourWeldNoise(vec2(lay.x * 0.11 + 5.0, lay.y * 1.1 + 9.0)) - 0.5;
			diffuseColor.rgb *= 1.0 + uTourWeldOwn.x * (mix(uTourOwn.x, uTourOwn.y, cut) * (1.0 + uTourOwn.z * streak * mix(0.35, 1.0, away)) - 1.0);
		}
		diffuseColor.rgb *= 1.0 - tourOpen * uTourWeldOwn.z;
		#endif
		diffuseColor.rgb *= mix(vec3(1.0), tourWeldColour, clamp(tourWeldTint, 0.0, 1.0)) * mix(vec3(1.0), vec3(0.5, 0.2, 0.14), smoothstep(0.0, 0.1, tourWeldHeat)) * (1.0 - 0.8 * smoothstep(0.04, 0.24, tourWeldHeat));
	}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
	#ifdef TOUR_SEATED
	tourLean = mat3(modelMatrix) * (inverse(mat3(uTourWeldSeat)) * tourLean);
	if (uTourOwn.w > 0.5 && uTourWeldOwn.w > 0.0) {
		vec3 q = vTourOwn - uTourOwnAt;
		vec3 out1 = normalize(mat3(viewMatrix) * (mat3(modelMatrix) * (q - uTourOwnRun * dot(q, uTourOwnRun))));
		normal = normalize(mix(normal, out1, uTourWeldOwn.w * (1.0 - smoothstep(0.3, 0.6, abs(dot(normalize(vTourOwnN), uTourOwnRun))))));
	}
	#endif
	if (uTourWeldOn > 0.0) normal = normalize(normal + (viewMatrix * vec4(tourLean, 0.0)).xyz * uTourWeldOn);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
	totalEmissiveRadiance += tourHot(tourWeldHeat) * 2.0;`)
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>${TOUR_FILL}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
	reflectedLight.indirectDiffuse *= tourWeldAo; reflectedLight.indirectSpecular *= mix(1.0, tourWeldAo, 0.75);${ARC_DIRECT_APPLY}`);
  });
}
// realism-20261217: the pool's liquid surface (steering's mount weld): its normal stirred by two slow moving waves (the
// tour's time, uTourTime), so the arc's reflection and the room's slide over it as on a liquid.
function poolSurface(material, uniforms) {
  return addHook(material, 'tour-pool', (shader) => {
    shader.uniforms.uTourTime = uniforms.uTourTime;
    shader.vertexShader = shader.vertexShader.replace('void main() {', 'varying vec3 vTourPool;\nvoid main() {')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvTourPool = position / 0.006125;');
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', `uniform float uTourTime;
varying vec3 vTourPool;
void main() {`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
	vec2 tourWave = vTourPool.xy * 2.1;
	vec3 tourStir = vec3(sin(tourWave.x * 1.7 + uTourTime * 7.0) + 0.6 * sin(tourWave.y * 2.3 - uTourTime * 9.0 + 1.3),
		cos(tourWave.y * 1.5 + uTourTime * 6.0) + 0.6 * sin((tourWave.x + tourWave.y) * 1.9 + uTourTime * 8.0), 0.0);
	normal = normalize(normal + 0.07 * tourStir);
	// (stage 2: a liquid's mirror, smoother than the glow's own 0.16 for hot metal; the stir a little calmer, 0.07, was 0.11)
	roughnessFactor = 0.05;`);
  });
}
// realism-20261217: a soft light seen face-on (steering's mount arc): a square always facing the camera, its centre at
// the part's place and its half-size the part's scale along local X, drawn as light falling smoothly from its middle
// to nothing well inside its edge (no edge, no rectangle): a wide faint halo and a small bright core, times the arc's
// level (uTourArcLevel). Not depth-tested (as a lens's glare spreads over what is in front).
function softBillboard(material, uniforms, { halo, core, haloColour, coreColour }) {
  return addHook(material, `tour-billboard-${halo}-${core}`, (shader) => {
    shader.uniforms.uTourArcLevel = uniforms.uTourArcLevel;
    shader.vertexShader = shader.vertexShader.replace('void main() {', 'varying vec2 vTourQuad;\nvoid main() {')
      .replace('#include <project_vertex>', `vec4 mvPosition = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
	vTourQuad = position.xy / 0.006125;
	mvPosition.xy += vTourQuad * length((modelViewMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xyz) * 0.006125;
	gl_Position = projectionMatrix * mvPosition;`);
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', `uniform float uTourArcLevel;
varying vec2 vTourQuad;
void main() {`)
      .replace('#include <opaque_fragment>', `// (authored in display space: the added light lands on the screen after the sRGB encode, so a linear fall-off
	// would read as a flat disc with a rim)
	float tourD2 = dot(vTourQuad, vTourQuad);
	float tourEdge = 1.0 / (1.0 + ${halo.toFixed(2)});
	float tourHalo = max(0.0, (1.0 / (1.0 + ${halo.toFixed(2)} * tourD2) - tourEdge) / (1.0 - tourEdge)) * (1.0 - smoothstep(0.45, 1.0, tourD2));
	float tourCore = exp(-${core.toFixed(2)} * tourD2);
	vec3 tourShow = (vec3(${haloColour.map((c) => c.toFixed(3)).join(', ')}) * tourHalo + vec3(${coreColour.map((c) => c.toFixed(3)).join(', ')}) * tourCore) * uTourArcLevel;
	outgoingLight = pow(max(tourShow, vec3(0.0)), vec3(2.2));
	#include <opaque_fragment>`);
  });
}
// Heat (machining-20261216, steering's beads): a per-vertex attribute tourHeat (0 cold, 1 molten) glows from dull red
// through orange to a yellow white, and makes the metal wetter (smoother) as it nears molten. Never blue or white-out.
function heatGlow(material, gain = 2.2) {
  const uniforms = { uTourGlow: { value: gain } };
  return addHook(material, 'tour-heat', (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader.replace('void main() {', 'attribute float tourHeat;\nvarying float vTourHeat;\nvoid main() {')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvTourHeat = tourHeat;');
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', `uniform float uTourGlow;
varying float vTourHeat;
vec3 tourGlowColor(float h) {
	vec3 c = mix(vec3(0.5, 0.05, 0.01), vec3(1.0, 0.36, 0.05), smoothstep(0.2, 0.6, h));
	c = mix(c, vec3(1.0, 0.74, 0.4), smoothstep(0.72, 1.0, h));
	return c * h * h;
}
void main() {`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n\troughnessFactor = mix(roughnessFactor, 0.16, smoothstep(0.55, 1.0, vTourHeat));')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += tourGlowColor(vTourHeat) * uTourGlow;');
  });
}
// A soft glow (machining-20261216, steering's TIG arc): an unlit, added sphere seen brightest at its middle and fading
// to nothing at its rim (the surface's facing to the eye, to a power), so it reads as light round the arc, not a ball.
// (Review fix: depth-tested as if it were one radius nearer the eye, so the faces through the arc (the joint's plates,
// the cup's rim) no longer cut it with a hard line, while metal further in front (the shaft's near side when the seam
// runs behind it) still hides it. Only the depth moves; the sphere keeps its place and size on screen.)
function glowFalloff(material, power) {
  return addHook(material, `tour-glow-${power}`, (shader) => {
    shader.vertexShader = shader.vertexShader.replace('void main() {', 'varying float vTourGlow;\nvoid main() {')
      .replace('#include <project_vertex>', `#include <project_vertex>
	vTourGlow = pow(abs(dot(normalize(normalMatrix * normal), normalize(-mvPosition.xyz))), ${Number(power).toFixed(3)});
	float tourGlowR = length((modelViewMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xyz);
	vec4 tourGlowNear = projectionMatrix * vec4(mvPosition.xy, mvPosition.z + tourGlowR, 1.0);
	gl_Position.z = max(tourGlowNear.z / tourGlowNear.w, -0.999) * gl_Position.w;`);
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', 'varying float vTourGlow;\nvoid main() {')
      .replace('#include <opaque_fragment>', 'outgoingLight *= vTourGlow;\n\t#include <opaque_fragment>');
  });
}
// A surface overlay that fades where its face turns edge-on to the eye (machining-20261216, steering's heat tint): its
// alpha times smoothstep(lo, hi, |n.v|), per fragment, so a face seen edge-on (the mount's tab, edge-on in its camera)
// does not squeeze its whole gradient into a one-pixel line along the silhouette.
function facingFade(material, [lo, hi]) {
  return addHook(material, `tour-facing-${lo}-${hi}`, (shader) => {
    shader.vertexShader = shader.vertexShader.replace('void main() {', 'varying vec3 vTourFacingN;\nvarying vec3 vTourFacingV;\nvoid main() {')
      .replace('#include <project_vertex>', '#include <project_vertex>\n\tvTourFacingN = normalMatrix * normal;\n\tvTourFacingV = -mvPosition.xyz;');
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', 'varying vec3 vTourFacingN;\nvarying vec3 vTourFacingV;\nvoid main() {')
      .replace('#include <opaque_fragment>', `diffuseColor.a *= smoothstep(${Number(lo).toFixed(3)}, ${Number(hi).toFixed(3)}, abs(dot(normalize(vTourFacingN), normalize(vTourFacingV))));
	#include <opaque_fragment>`);
  });
}
// A tour part's own material from its rig's plain description (2026-12-15; machining-20261216: emissive, see-through,
// additive or multiplied, pulled toward the camera over the surface it lies on, unlit, and the hooks above).
// (stage 2: the uniforms for a weld field's kind, `kind` 'weld' or else the mount's; see arcUniforms.weldSets)
// realism-20261217 (perf, stage 2): a surface's vertex normals after its points move, the same numbers three's
// BufferGeometry.computeVertexNormals gives (r185, indexed path: each triangle in index order, its (C - B) x (A - B)
// added to its three corners' sums in the Float32 normals, all three read before any is written; then each normalised
// as Vector3.normalize does, times 1 / (length || 1)), worked on the typed arrays directly; was three's own call, about
// four times the work in its per-vertex attribute calls (the weld beads rewrite about 14,000 points a frame while they
// are laid). Anything else (not indexed, not plain Float32 xyz) goes to three's.
export function tourVertexNormals(geometry) {
  const index = geometry.index, position = geometry.attributes.position, normal = geometry.attributes.normal;
  if (!index || !position || !normal || index.isInterleavedBufferAttribute || position.isInterleavedBufferAttribute || normal.isInterleavedBufferAttribute
    || position.itemSize !== 3 || normal.itemSize !== 3 || position.normalized || normal.normalized || normal.count !== position.count
    || !(position.array instanceof Float32Array) || !(normal.array instanceof Float32Array) || index.itemSize !== 1) {
    geometry.computeVertexNormals();
    return;
  }
  const P = position.array, N = normal.array, I = index.array, count = index.count;
  N.fill(0, 0, normal.count * 3);
  for (let i = 0; i < count; i += 3) {
    const a = 3 * I[i], b = 3 * I[i + 1], c = 3 * I[i + 2];
    const bx = P[b], by = P[b + 1], bz = P[b + 2];
    const cbx = P[c] - bx, cby = P[c + 1] - by, cbz = P[c + 2] - bz, abx = P[a] - bx, aby = P[a + 1] - by, abz = P[a + 2] - bz;
    const x = cby * abz - cbz * aby, y = cbz * abx - cbx * abz, z = cbx * aby - cby * abx;
    const ax = N[a] + x, ay = N[a + 1] + y, az = N[a + 2] + z, bx2 = N[b] + x, by2 = N[b + 1] + y, bz2 = N[b + 2] + z, cx = N[c] + x, cy = N[c + 1] + y, cz = N[c + 2] + z;
    N[a] = ax; N[a + 1] = ay; N[a + 2] = az;
    N[b] = bx2; N[b + 1] = by2; N[b + 2] = bz2;
    N[c] = cx; N[c + 1] = cy; N[c + 2] = cz;
  }
  for (let i = 0, end = normal.count * 3; i < end; i += 3) {
    const x = N[i], y = N[i + 1], z = N[i + 2], scale = 1 / (Math.sqrt(x * x + y * y + z * z) || 1);
    N[i] = x * scale; N[i + 1] = y * scale; N[i + 2] = z * scale;
  }
  normal.needsUpdate = true;
}

// (steering-wow-20261221, the fix round) A moving surface's bounds, the numbers computeBoundingBox and computeBoundingSphere
// give (the sphere about the box's centre), in one walk over the plain array: a turned bar is some thousand points a frame.
export function tourBounds(geometry) {
  const position = geometry.attributes.position, P = position?.array;
  if (!(P instanceof Float32Array) || position.isInterleavedBufferAttribute || position.itemSize !== 3 || position.normalized) { geometry.computeBoundingSphere(); geometry.computeBoundingBox(); return; }
  let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
  const end = position.count * 3;
  for (let i = 0; i < end; i += 3) {
    const x = P[i], y = P[i + 1], z = P[i + 2];
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z;
  }
  const cx = (x0 + x1) * 0.5, cy = (y0 + y1) * 0.5, cz = (z0 + z1) * 0.5;
  let most = 0;
  for (let i = 0; i < end; i += 3) { const x = P[i] - cx, y = P[i + 1] - cy, z = P[i + 2] - cz, d = x * x + y * y + z * z; if (d > most) most = d; }
  geometry.boundingBox ??= new THREE.Box3(); geometry.boundingBox.min.set(x0, y0, z0); geometry.boundingBox.max.set(x1, y1, z1);
  geometry.boundingSphere ??= new THREE.Sphere(); geometry.boundingSphere.center.set(cx, cy, cz); geometry.boundingSphere.radius = Math.sqrt(most);
}

const weldUniformsOf = (uniforms, kind) => (uniforms?.weldSets && kind === 'weld' ? uniforms.weldSets.weld : uniforms);
const weldUniformSet = () => ({ uTourWeldOn: { value: 0 }, uTourWeldA: { value: [new THREE.Vector3(), new THREE.Vector3()] }, uTourWeldT: { value: [new THREE.Vector3(), new THREE.Vector3()] },
  uTourWeldGap: { value: [new THREE.Vector3(), new THREE.Vector3()] }, uTourWeldDown: { value: [new THREE.Vector3(), new THREE.Vector3()] },
  uTourWeldFront: { value: new THREE.Vector2() }, uTourWeldShape: { value: new THREE.Vector4(10, 7, 1, 1) }, uTourWeldCool: { value: new THREE.Vector4(0.45, 0.1, 0.62, 0.022) }, uTourWeldRing: { value: new THREE.Vector4() },
  uTourWeldSeat: { value: new THREE.Matrix4() }, uTourWeldOwn: { value: new THREE.Vector4(0, 1, 0, 0) },
  uTourWeldAge: { value: new Float32Array(34).fill(-1) }, uTourWeldLut: { value: new Float32Array(128) },
  // (correction round: the bead's ripples' contrast, 1 full; less while the shaft turns under the torch, beadScale)
  uTourBeadCrawl: { value: 1 } });
function proceduralMaterial(spec = {}, arcUniforms = null) {
  // The bodies' single-side TPU-coated fabric (opaque, dark navy in the photographs); colours per vertex (the seams).
  if (spec.fabric) return new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.56, metalness: 0, side: THREE.DoubleSide });
  // Bamboo rods.
  if (!spec.color) return new THREE.MeshStandardMaterial({ color: new THREE.Color('#d2bd96'), roughness: 0.62, metalness: 0 });
  // A plain colour (steering's schematic tools and weld beads, 2026-12-15; machining-20261216: both sides for the chips,
  // a thin ribbon).
  const common = { color: new THREE.Color(spec.color), vertexColors: Boolean(spec.vertexColors), ...(spec.side === 'double' ? { side: THREE.DoubleSide } : {}),
    ...(spec.transparent ? { transparent: true, depthWrite: Boolean(spec.depthWrite) } : {}),
    ...(spec.additive ? { blending: THREE.AdditiveBlending } : {}),
    // (machining-20261216: multiplied over what is drawn behind it, the steering weld's heat tint: the frame keeps
    // its colour where the tint's alpha is 0; three's multiply needs premultiplied alpha)
    ...(spec.multiply ? { blending: THREE.MultiplyBlending, premultipliedAlpha: true } : {}),
    ...(spec.offset ? { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -spec.offset } : {}),
    ...(spec.toneMapped === false ? { toneMapped: false } : {}) };
  const material = spec.basic ? new THREE.MeshBasicMaterial(common)
    : new THREE.MeshStandardMaterial({ ...common, roughness: spec.roughness ?? 0.6, metalness: spec.metalness ?? 0,
      ...(spec.emissive ? { emissive: new THREE.Color(spec.emissive), emissiveIntensity: spec.emissiveIntensity ?? 1 } : {}) });
  // machining-20261216: a machine's part (steering's lathes and mill) whitens with its distance from the work, so the
  // machine develops out of the white stage around the cut; and whitens as a whole by its presence (opaque).
  // (realism-20261217: or its own shader, which shows its presence itself: steering's shop look)
  if (spec.shader) shaderPatch(material, spec.shader);
  if (spec.machine && !spec.shader?.fade) machineFade(material);
  if (spec.facing) facingFade(material, spec.facing);
  if (spec.heat) heatGlow(material, spec.heatGain ?? 2.2);
  if (spec.arcLit && arcUniforms && !spec.basic) arcLit(material, arcUniforms);
  if (spec.glow && spec.basic) glowFalloff(material, spec.glow);
  // (realism-20261217: steering's mount weld: the pool's moving surface, the arc's soft light seen face-on, and the arc's
  // core, an added glow seen brightest along its middle with no depth push)
  if (spec.pool && arcUniforms) poolSurface(material, arcUniforms);
  if (spec.bead) beadScale(material, spec.bead, weldUniformsOf(arcUniforms, spec.bead.field));
  if (spec.billboard && arcUniforms) { softBillboard(material, arcUniforms, spec.billboard); material.depthTest = false; }
  if (spec.beam && spec.basic) beamFalloff(material, spec.beam, arcUniforms, spec.beamFoot);
  return material;
}
// wow-20261221: a loaded part's material for the tour: a copy of its finish with the options of a procedural part's
// material that make sense for one (envMapIntensity, shader, machine, facing, arcLit, arcHeated).
function dressedCopy(source, options, arcUniforms) {
  const material = hookedCopy(source);
  if (options.envMapIntensity !== undefined) material.envMapIntensity = options.envMapIntensity;
  if (options.shader) shaderPatch(material, options.shader);
  if (options.machine && !options.shader?.fade) machineFade(material);
  if (options.facing) facingFade(material, options.facing);
  if (options.arcLit) arcLit(material, arcUniforms);
  if (options.arcLit && options.arcHeated) arcHeated(material, options.arcHeated);
  return material;
}
// realism-20261217, stage 2: a TIG bead's fine ripples (steering's mount weld), drawn per pixel from each point's place on
// the bead (attribute tourBead: mm along the seam, s across it from toe -1 to toe +1, and how set the metal is, 0 in the
// pool): bead.ripples over the seam's bead.length mm, each a crescent bowed back toward the weld's start by `bow` of a
// ripple at the crown, with a steep rim and a long fall (`depth` mm, each ripple a little different); their slopes bend
// the surface's normal (a bump, its slope worked out from the ripple's own shape, so it is smooth from pixel to pixel),
// their crowns are a little smoother and their valleys a little darker. None in the pool, none at the toes (the bead
// wets in smoothly: there its roughness is the plate's, 0.55), and faded out where they would come closer than about
// three pixels apart, so they never shimmer. And the plate's fill (TOUR_FILL) while the weld field is on.
// (correction round: (1) the pool is the bead's own leading end (attribute tourBead's fourth number, how liquid): there
// it is liquid metal, opaque and silvery, a mirror (metalness 1, roughness 0.035), its surface stirred by slow waves (the
// tour's time), glowing near white only under the arc (its heat), so no orange glass; (3) the ripples' contrast times
// uTourBeadCrawl (faded while the shaft turns under the torch, so they do not crawl), and each ripple's depth varying
// more, 0.55 to 1.45 of `depth`, was 0.75 to 1.25)
function beadScale(material, bead, uniforms = null) {
  return addHook(material, `tour-bead3-${bead.ripples}-${bead.shade ?? 1}-${bead.fill ?? 'mount'}`, (shader) => {
    // (w: the rim's share of a ripple, 0 for the default 0.14)
    shader.uniforms.uTourBead = { value: new THREE.Vector4(bead.ripples / bead.length, bead.bow, bead.depth, bead.rim || 0) };
    shader.uniforms.uTourBeadUnit = { value: bead.unit };
    // (correction round: how strongly the ripples shade the bead's colour, bead.shade, 1 the mount's)
    shader.uniforms.uTourBeadShade = { value: bead.shade ?? 1 };
    // (and the fill's low and high ends on the bead, bead.fill, the mount's [0.1, 0.85])
    const fill = bead.fill ?? [0.1, 0.85];
    shader.uniforms.uTourBeadFill = { value: new THREE.Vector2(fill[0], fill[1]) };
    shader.uniforms.uTourWeldOn = uniforms?.uTourWeldOn || { value: 0 };
    shader.uniforms.uTourBeadCrawl = uniforms?.uTourBeadCrawl || { value: 1 };
    shader.uniforms.uTourTime = uniforms?.uTourTime || { value: 0 };
    if (uniforms) Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader.replace('void main() {', 'uniform float uTourBeadUnit;\nattribute vec4 tourBead;\nvarying vec4 vTourBead;\nvarying float vTourBeadMm;\nvoid main() {')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvTourBead = tourBead;\n\tvTourBeadMm = length((modelViewMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xyz) * uTourBeadUnit;');
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', `uniform vec4 uTourBead;
uniform float uTourWeldOn;
uniform float uTourBeadCrawl;
uniform float uTourBeadShade;
uniform vec2 uTourBeadFill;
uniform float uTourTime;
varying vec4 vTourBead;
varying float vTourBeadMm;
${ARC_UNIFORMS}${ARC_DIRECT}${HOT_COLOUR}void main() {`)
      .replace('#include <color_fragment>', `#include <color_fragment>
	float tourBeadP = vTourBead.x * uTourBead.x + uTourBead.y * (1.0 - vTourBead.y * vTourBead.y);
	float tourBeadI = floor(tourBeadP), tourBeadF = tourBeadP - tourBeadI;
	float tourBeadRand = fract(sin(tourBeadI * 12.9898 + 78.233) * 43758.5453);
	// (steering-wow-20261221: each ripple a rounded crescent, its crest toward its rim, meeting the next in a fine valley, as metal
	// that froze in steps does: a parabola over the ripple, skewed; it was a flat step with a sharp rim, which read as plates)
	float tourBeadG = pow(tourBeadF, 0.8);
	float tourBeadProfile = 1.0 - (2.0 * tourBeadG - 1.0) * (2.0 * tourBeadG - 1.0);
	float tourBeadSlope = -3.2 * (2.0 * tourBeadG - 1.0) * pow(max(tourBeadF, 0.03), -0.2);
	// (the valley between two ripples turned over about a pixel each side, so its line has no steps)
	tourBeadSlope *= smoothstep(0.0, 1.3, min(tourBeadF, 1.0 - tourBeadF) / max(fwidth(tourBeadP), 1e-5));
	tourBeadProfile = mix(0.67, tourBeadProfile, uTourBeadCrawl); tourBeadSlope *= uTourBeadCrawl;
	float tourBeadToe = smoothstep(0.75, 1.0, abs(vTourBead.y));
	float tourBeadL = smoothstep(0.05, 0.9, vTourBead.w);
	float tourBeadMask = clamp(vTourBead.z, 0.0, 1.0) * (1.0 - smoothstep(0.7, 0.95, abs(vTourBead.y))) * (1.0 - smoothstep(0.3, 0.55, fwidth(tourBeadP)));
	float tourBeadAmp = uTourBead.z * (0.55 + 0.9 * tourBeadRand) * tourBeadMask * vTourBeadMm * tourBeadSlope;
	diffuseColor.rgb *= mix(1.0, 0.7 + 0.36 * sqrt(max(tourBeadProfile, 0.0)), tourBeadMask * uTourBeadShade);
	// (the liquid: bright steel's own colour, a little cool, as a mirror)
	diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.5, 0.5, 0.51), tourBeadL);
	// (last look round: hot metal's own light outshines what it reflects: where it glows the bead reflects less of the
	// white room, so its glow reads as its colour, not a pale tint on a bright reflection)
	// (steering-wow-20261221: the liquid keeps its mirror, warm as the light it gives, so the puddle reads as wet metal)
	diffuseColor.rgb *= mix(mix(vec3(1.0), vec3(0.5, 0.2, 0.14), smoothstep(0.0, 0.12, vTourHeat)) * (1.0 - 0.9 * smoothstep(0.05, 0.3, vTourHeat)), mix(vec3(0.42, 0.27, 0.19), vec3(0.84, 0.58, 0.38), uTourArcLevel), tourBeadL);
	// (its surface: two slow waves across and along it, moving with the tour's time, about 0.03 mm high)
	float tourStirH = tourBeadL * 0.03 * vTourBeadMm * (sin(vTourBead.x * 2.3 + uTourTime * 7.0) * cos(vTourBead.y * 2.6 - uTourTime * 5.0)
		+ 0.5 * sin((vTourBead.x * 1.3 - vTourBead.y * 1.9) * 2.0 + uTourTime * 9.0));`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n\troughnessFactor = mix(clamp(roughnessFactor + (0.1 - 0.17 * tourBeadProfile) * tourBeadMask * uTourBeadShade, 0.08, 1.0), 0.55, tourBeadToe);')
      // (last look round: the liquid less of a mirror where it glows, 0.32 (0.035 as it cools toward freezing): there its
      // mirror showed the room's light panels as hard-cornered white shapes on the pool)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n\tmetalnessFactor = mix(metalnessFactor, 1.0, tourBeadL);\n\troughnessFactor = mix(roughnessFactor, mix(0.42, 0.13, uTourArcLevel), tourBeadL);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
	{
		vec3 tourBeadSx = dFdx(-vViewPosition), tourBeadSy = dFdy(-vViewPosition);
		vec3 tourBeadR1 = cross(tourBeadSy, normal), tourBeadR2 = cross(normal, tourBeadSx);
		float tourBeadDet = dot(tourBeadSx, tourBeadR1) * faceDirection;
		vec3 tourBeadGrad = sign(tourBeadDet) * (tourBeadAmp * (dFdx(tourBeadP) * tourBeadR1 + dFdy(tourBeadP) * tourBeadR2) + dFdx(tourStirH) * tourBeadR1 + dFdy(tourStirH) * tourBeadR2);
		normal = normalize(abs(tourBeadDet) * normal - tourBeadGrad);
	}`)
      // (the liquid's own light: near white where it is hot, under the arc, and a faint warmth across it; the solid
      // bead's glow as before, heatGlow)
      // (last look round: one light for the liquid and the solid, tourBeadHot, so the heat runs on from the pool into the
      // trail with no edge where it freezes; the bead's gain 2 gives 3 at the arc)
      // (and its form: brightest where the surface faces the eye, 0.55 of that at its silhouette, so the pool reads as a
      // rounded glob, not a flat cut-out of light)
      .replace('totalEmissiveRadiance += tourGlowColor(vTourHeat) * uTourGlow;', `{
		// (steering-wow-20261221: its own light by its heat; the liquid's hottest under the arc, by the distance from the arc's foot;
		// and, on the liquid, what it mirrors: the arc's own column, small and sharp, and the rod)
		vec3 tourEye = normalize(vViewPosition), tourAt = -vViewPosition;
		vec3 tourFoot = (viewMatrix * vec4(uTourArcFoot, 1.0)).xyz, tourTop = (viewMatrix * vec4(uTourArcTop, 1.0)).xyz;
		float tourNear = distance(tourAt, tourFoot) * uTourArcScale;
		float tourSpot = uTourArcLevel * (0.26 * exp(-tourNear * tourNear / 5.0) + 0.3 * exp(-tourNear * tourNear / 0.8));
		float tourH = mix(vTourHeat, max(mix(0.92, 0.66, uTourArcLevel) * vTourHeat, 0.36 * uTourArcLevel + tourSpot), tourBeadL);
		totalEmissiveRadiance += tourHot(tourH) * uTourGlow * (0.6 + 0.4 * abs(dot(normal, tourEye)));
		if (tourBeadL > 0.01 && uTourArcLevel > 0.0) {
			vec3 tourSee = reflect(-tourEye, normal);
			float s, t, gap = tourRayGap(tourAt, tourSee, tourFoot, tourTop, s, t) * uTourArcScale / mix(0.62, 0.2, s);
			totalEmissiveRadiance += vec3(2.6, 2.7, 2.9) * uTourArcLevel * tourBeadL * exp(-gap * gap) * step(1e-6, t);
			if (uTourRodR > 0.0) {
				gap = tourRayGap(tourAt, tourSee, (viewMatrix * vec4(uTourRodA, 1.0)).xyz, (viewMatrix * vec4(uTourRodB, 1.0)).xyz, s, t) * uTourArcScale;
				totalEmissiveRadiance += vec3(0.5, 0.2, 0.09) * uTourArcLevel * tourBeadL * (1.0 - smoothstep(0.8 * uTourRodR, 1.1 * uTourRodR, gap)) * step(1e-6, t);
			}
		}
	}`)
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>${BEAD_FILL}`);
  });
}
// realism-20261217: the arc's column (steering's mount weld): an added glow seen brightest along its middle (|n.v| to a
// power, so its sides fade to nothing), times the arc's level; depth-tested where it is (the bead and the cup hide it
// where they are in front).
// (last look round: `foot`, [z0, z1] in the part's own units along its +Z: the beam fading in from nothing at z0 to full
// at z1, so where the pool's surface cuts across the arc's foot it leaves no edge; the mount's arc's bell, whose foot
// the pool's crown cut as a hard-cornered white shape)
// (steering-wow-20261221: drawn as light, not as a shell: a strip standing on the arc's axis and turned to the eye round it (the part's
// local x across it, z along it, model units), its light the bell of a TIG arc: narrow and brightest at the tungsten's point,
// flaring to the pool, a white core in a thin cool skirt, falling smoothly to nothing inside the strip's edge)
function beamFalloff(material, power, uniforms, foot = null) {
  return addHook(material, `tour-beam-axial-${power}${foot ? `-${foot.join('-')}` : ''}`, (shader) => {
    if (uniforms) shader.uniforms.uTourArcLevel = uniforms.uTourArcLevel;
    shader.vertexShader = shader.vertexShader.replace('void main() {', 'varying vec2 vTourBeam;\nvoid main() {')
      .replace('#include <project_vertex>', `vTourBeam = position.xz / 0.006125;
	vec4 mvPosition = modelViewMatrix * vec4(0.0, 0.0, position.z, 1.0);
	vec3 tourAxis = normalize((modelViewMatrix * vec4(0.0, 0.0, 1.0, 0.0)).xyz);
	vec3 tourSide = cross(tourAxis, normalize(-mvPosition.xyz));
	mvPosition.xyz += tourSide / max(length(tourSide), 1e-4) * position.x * length((modelViewMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xyz);
	gl_Position = projectionMatrix * mvPosition;`);
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', `uniform float uTourArcLevel;
varying vec2 vTourBeam;
void main() {`)
      .replace('#include <opaque_fragment>', `// (authored in display space: the added light lands on the screen after the sRGB encode)
	float tourUp = clamp(vTourBeam.y / 2.0, 0.0, 1.0), tourOff = abs(vTourBeam.x);
	float tourBell = mix(0.95, 0.2, pow(tourUp, ${Number(power).toFixed(3)}));
	float tourCore = exp(-pow(tourOff / (0.55 * tourBell), 2.0)) * mix(0.95, 1.5, tourUp);
	float tourSkirt = exp(-pow(tourOff / (1.2 * tourBell), 2.0)) * mix(0.3, 0.5, tourUp);
	float tourEnds = smoothstep(${(foot ? foot[0] / 0.006125 : -0.6).toFixed(3)}, ${(foot ? foot[1] / 0.006125 : 0.2).toFixed(3)}, vTourBeam.y) * (1.0 - smoothstep(1.95, 2.45, vTourBeam.y));
	vec3 tourShow = (vec3(1.0, 1.02, 1.08) * tourCore + vec3(0.62, 0.72, 0.92) * tourSkirt) * tourEnds * uTourArcLevel;
	outgoingLight = pow(max(tourShow, vec3(0.0)), vec3(2.2));
	#include <opaque_fragment>`);
  });
}

// machining-20261216, round 3: a lathe's stock in its look (steering's bar): per vertex (tourCut) whether the face is
// freshly cut and where it lies across its feed marks; the bar's own faces toned darker and rougher, the cut ones a
// little lighter and smoother with the marks of its feed, faded out where they would come closer than about 3 pixels (no shimmer).
// (steering-wow-20261221, the fix round: marks.pitch is the feed's own; each groove takes a depth of its own, and so do the
// runs of two, four, eight and sixteen of them, each weaker than the one before, so at any distance the finest marks to be
// seen are a few pixels apart and uneven, as a turned face is, and the light breaks along them)
// (steering-process-20261222: its numbers are shared by every program made of the look, in `live`, and go back to the plain steel's as
// far as stock.settle(channels) says, 0 to 1: settleStock; the shadows lying on it come up with it, `shade`, on a stock that takes any)
function settleStock({ stock, tone, rough, marks, shade }, k = 0) {
  shade.value = stock.settle ? k : 1;
  tone.set(stock.bar.tone, stock.cut.tone).lerp({ x: 1, y: 1 }, k); rough.set(stock.bar.roughness, stock.cut.roughness).multiplyScalar(1 - k);
  marks.set(stock.marks.pitch, stock.marks.depth * (1 - k), .05 * (1 - k)); // (their pitch, how dark, how far they tilt the face)
}
function stockTone(material, stock, live = []) {
  const look = { stock, tone: new THREE.Vector2(), rough: new THREE.Vector2(), marks: new THREE.Vector3(), shade: { value: 1 } };
  settleStock(look); live.push(look);
  return addHook(material, 'tour-stock', (shader) => {
    shader.uniforms.uTourTone = { value: look.tone };
    shader.uniforms.uTourRough = { value: look.rough };
    shader.uniforms.uTourMarks = { value: look.marks };
    shader.uniforms.uTourShade = look.shade;
    shader.vertexShader = shader.vertexShader.replace('void main() {', 'attribute vec2 tourCut;\nvarying vec2 vTourCut;\nvoid main() {')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvTourCut = tourCut;');
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', 'uniform vec2 uTourTone;\nuniform vec2 uTourRough;\nuniform vec3 uTourMarks;\nuniform float uTourShade;\nvarying vec2 vTourCut;\n' + `float tourChance(float n) { return fract(sin(mod(n, 4096.0) * 12.9898) * 43758.5453); }
// (x: the depth there, 0 to 1; y: how steeply it changes along the feed)
vec2 tourFeed(float at, float pixel) {
	float sum = 0.0, slope = 0.0, all = 0.0, weight = 1.0, pitch = uTourMarks.x;
	for (int k = 0; k < 5; k++) {
		float x = at / pitch + 31.7 * float(k), i = floor(x), f = x - i, a = tourChance(i), b = tourChance(i + 1.0), seen = weight * (1.0 - smoothstep(0.28, 0.5, pixel / pitch));
		sum += seen * mix(a, b, f * f * (3.0 - 2.0 * f)); slope += seen * (b - a) * 6.0 * f * (1.0 - f); all += weight; weight *= 0.62; pitch *= 2.0;
	}
	return vec2(sum, slope) / all;
}
` + 'void main() {')
      .replace('#include <color_fragment>', `#include <color_fragment>
	float tourFresh = step(0.25, vTourCut.x);
	vec2 tourMarks = tourFeed(vTourCut.y, fwidth(vTourCut.y));
	diffuseColor.rgb *= mix(uTourTone.x, uTourTone.y, vTourCut.x) * (1.0 - uTourMarks.y * tourFresh * tourMarks.x);`)
      .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace(/directLight\.color \*= (\( directLight\.visible && receiveShadow \) \? get(?:Point)?Shadow\([^;]*: 1\.0);/g, 'directLight.color *= mix( 1.0, $1, uTourShade );'))
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n\troughnessFactor = clamp(roughnessFactor + mix(uTourRough.x, uTourRough.y, tourFresh), 0.04, 1.0);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
	vec3 tourAcross = dFdx(vViewPosition) * dFdx(vTourCut.y) + dFdy(vViewPosition) * dFdy(vTourCut.y);
	if (tourFresh > 0.5 && dot(tourAcross, tourAcross) > 0.0) normal = normalize(normal + normalize(tourAcross) * tourMarks.y * uTourMarks.z);`);
  });
}

// machining-20261216, round 4: a plate in its look (steering's rack mounts): a flat face of even steel shows one patch of
// the room and reads as paper, so the plate gets the low, uneven sheen of rolled plate: broad soft patches of tone and
// roughness (about `size` mm across; at most `mottle` lighter or darker, `roughness` smoother or rougher, the lighter the
// smoother) and faint streaks along the plate (at most `grain`), the streaks faded out where they would come closer
// than a few pixels. Laid out from the part's own position (`unit` model units per millimetre); its mean tone is the
// steel's.
// (realism-20261217, stage 2: with `plate.fine` and the weld field's uniforms, while that field is on (the rack mount's
// TIG beat, uTourWeldOn) the streaks are fine and irregular on every face (about 0.25 mm apart, broken at random lengths,
// laid along each face's own plane, so a cut edge shows a fine scale, not the plate's streaks seen at a slant as a coarse
// diagonal hatch); off, exactly the streaks above)
function plateFinish(material, plate, uniforms = null) {
  const fine = Boolean(plate.fine && uniforms);
  return addHook(material, fine ? 'tour-plate-fine' : 'tour-plate', (shader) => {
    shader.uniforms.uTourPlate = { value: new THREE.Vector4(plate.mottle, plate.roughness, plate.grain, plate.size) };
    shader.uniforms.uTourPlateUnit = { value: plate.unit };
    if (fine) shader.uniforms.uTourWeldOn = uniforms.uTourWeldOn;
    shader.vertexShader = shader.vertexShader.replace('void main() {', `uniform float uTourPlateUnit;\nvarying vec2 vTourPlate;\n${fine ? 'uniform float uTourWeldOn;\nvarying vec3 vTourPlate3;\n' : ''}void main() {`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n\tvTourPlate = position.xy / uTourPlateUnit;${fine ? '\n\tvTourPlate3 = position / uTourPlateUnit;' : ''}`);
    // (fine: while the weld field is on, the key light's shadow is looked up 8 times its normal offset further off the
    // surface, so a face lit at a glancing angle (the plate's cut edges, its far face) does not shadow itself in fine
    // diagonal bands; the tabs' shadow on the plate moves by under 2 mm)
    if (fine) shader.vertexShader = shader.vertexShader.replace('#include <shadowmap_vertex>', `#include <shadowmap_vertex>
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	if (uTourWeldOn > 0.0) {
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * ( worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias * ( 1.0 + 7.0 * uTourWeldOn ), 0.0 ) );
		}
		#pragma unroll_loop_end
	}
	#endif`);
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', `uniform vec4 uTourPlate;
varying vec2 vTourPlate;
${fine ? '#ifndef TOUR_WELD_ON\n#define TOUR_WELD_ON\nuniform float uTourWeldOn;\n#endif\nvarying vec3 vTourPlate3;' : ''}
float tourPlateHash(vec2 p) { vec3 q = fract(p.xyx * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float tourPlateNoise(vec2 p) {
	vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
	return mix(mix(tourPlateHash(i), tourPlateHash(i + vec2(1.0, 0.0)), u.x), mix(tourPlateHash(i + vec2(0.0, 1.0)), tourPlateHash(i + vec2(1.0, 1.0)), u.x), u.y);
}
void main() {`)
      .replace('#include <color_fragment>', `#include <color_fragment>
	float tourMottle = 0.65 * tourPlateNoise(vTourPlate / uTourPlate.w) + 0.35 * tourPlateNoise(vTourPlate / (0.43 * uTourPlate.w) + 17.0) - 0.5;
	vec2 tourStreak = vTourPlate * vec2(0.08, 1.6);
	float tourGrain = (tourPlateNoise(tourStreak) - 0.5) * (1.0 - smoothstep(0.25, 0.5, fwidth(tourStreak.y)));${fine ? `
	if (uTourWeldOn > 0.0) {
		vec3 tourPlateN = abs(normalize(cross(dFdx(vTourPlate3), dFdy(vTourPlate3))));
		vec2 tourPlateUv = tourPlateN.z > max(tourPlateN.x, tourPlateN.y) ? vTourPlate3.xy : (tourPlateN.y > tourPlateN.x ? vTourPlate3.xz : vTourPlate3.yz);
		vec2 tourFine = tourPlateUv * vec2(0.55, 4.0);
		float tourFineGrain = (0.6 * tourPlateNoise(tourFine) + 0.4 * tourPlateNoise(tourPlateUv * vec2(1.7, 7.1) + 5.0) - 0.5) * (1.0 - smoothstep(0.3, 0.6, fwidth(tourFine.y)));
		tourGrain = mix(tourGrain, 1.6 * tourFineGrain, uTourWeldOn);
	}` : ''}
	diffuseColor.rgb *= 1.0 + 2.0 * uTourPlate.x * tourMottle + 2.0 * uTourPlate.z * tourGrain;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n\troughnessFactor = clamp(roughnessFactor - 2.0 * uTourPlate.y * tourMottle, 0.04, 1.0);');
  });
}

// ---- the model as the tour reads it ----
// Its parts with their groups (the source package's groups where it has them, else each node's own),
// framing samples and source transforms, and the tour rig's state (steering: the shaft axes and joints).
// (merge round, the coordinator: the tour's start no later than the live one's) `defer`: a rig's own parts (steering's
// Fabrication machines, stock, beads and screws, none of them on stage before its second chapter) are not built here
// but by `finish`, in slices after the tour's first frame (or at once when a pose needs them); the model's own parts,
// with their looks, are ready for the first frame as before. The parts, their order and materials are the same either way.
function readModel(nodes, manifest, tour, arcUniforms = null, { defer = false } = {}) {
  if (manifest.project !== tour.key) throw new Error(`Model tour: the model is ${manifest.project}, not ${tour.key}.`);
  const rig = tour.rig ? tour.rig.prepare(manifest) : null;
  const groupOf = new Map();
  for (const [group, names] of Object.entries(rig?.groups || {})) for (const name of names) groupOf.set(name, group);
  const sampleOf = (array, count) => {
    const step = Math.max(1, Math.floor(count / 240)), samples = [];
    for (let i = 0; i < count; i += step) samples.push([array[3 * i], array[3 * i + 1], array[3 * i + 2]]);
    return samples;
  };
  const parts = manifest.nodes.map((source, index) => {
    const object = nodes[index], transform = source.transform || {};
    const group = groupOf.get(source.name) || source.group || 'fixed_frame';
    // Up to 240 vertices per part, for framing (source coordinates).
    const positions = object.geometry.attributes.position, step = Math.max(1, Math.floor(positions.count / 240)), samples = [];
    for (let i = 0; i < positions.count; i += step) samples.push([positions.getX(i), positions.getY(i), positions.getZ(i)]);
    // (seven-tours-20261223, rig.placed: a model whose nodes stand where their own transforms put them, one mesh used many times: its samples where they stand)
    if (tour.rig?.placed) { const seat = new THREE.Matrix4().compose(new THREE.Vector3(...(transform.position || [0, 0, 0])), new THREE.Quaternion(...(transform.quaternion || [0, 0, 0, 1])), new THREE.Vector3(...(transform.scale || [1, 1, 1]))), point = new THREE.Vector3(); for (const sample of samples) point.fromArray(sample).applyMatrix4(seat).toArray(sample); }
    return { index, name: source.name, group, object, samples, castShadow: object.castShadow,
      position: [...(transform.position || [0, 0, 0])], quaternion: [...(transform.quaternion || [0, 0, 0, 1])], scale: [...(transform.scale || [1, 1, 1])] };
  });
  // A tour's own parts (vineRobot v2: its modelled bodies and converters), built from its rig's plain
  // arrays and drawn as parts of the model (the veil, leaders and framing address them by name). Steering has none.
  const created = [], bakes = [];
  // (the model's own material of a part a look has taken: a rig part `like` it is made of that, not of the look's copy)
  const looked = [], lookMaterials = [], lookByName = new Map();
  const ownMaterial = (object) => looked.find(([owner]) => owner === object)?.[1] ?? object.material;
  function buildSpec(spec) {
    const geometry = new THREE.BufferGeometry();
    let samples = null;
    if (spec.build) {
      // (realism-20261217: a build may leave a slow part of itself to later, steering's machines' occlusion: bakes below)
      const built = spec.build({ defer: true });
      geometry.setAttribute('position', new THREE.BufferAttribute(built.position, 3));
      geometry.setIndex(new THREE.BufferAttribute(built.index, 1));
      // (machining-20261216: colours with alpha, colorSize 4: steering's heat tint; a fixed heat: its weld pool)
      if (built.color) geometry.setAttribute('color', new THREE.BufferAttribute(built.color, built.colorSize || 3));
      if (built.heat) geometry.setAttribute('tourHeat', new THREE.BufferAttribute(built.heat, 1));
      // (realism-20261217: and attributes of its own, steering's machines' finish and occlusion)
      for (const [name, { array, size }] of Object.entries(built.attributes || {})) geometry.setAttribute(name, new THREE.BufferAttribute(array, size));
      if (built.bake) bakes.push({ name: spec.name, bake: built.bake, geometry });
      geometry.computeVertexNormals();
      // (machining-20261216: a part built round its tool frames the tool alone, its first `frame` vertices)
      samples = sampleOf(built.position, built.frame ?? built.position.length / 3);
    } else if (spec.body) {
      // (process-20261222: one closed body of one of the model's own parts, its surface as it is there (bodyOf): steering's bracket plates)
      const whole = nodes[manifest.nodes.findIndex((node) => node.name === spec.body.of)].geometry, at = whole.attributes.position, corners = new Float32Array(at.count * 3);
      for (let i = 0; i < at.count; i++) { corners[3 * i] = at.getX(i); corners[3 * i + 1] = at.getY(i); corners[3 * i + 2] = at.getZ(i); }
      const order = whole.index ? whole.index.array : Uint32Array.from({ length: at.count }, (unused, i) => i);
      // (without a place the whole mesh: aura's chains, one link of the model many times over)
      const body = spec.body.near ? bodyOf(corners, order, spec.body.near) : { vertices: Array.from({ length: at.count }, (unused, i) => i), index: order };
      for (const [name, from] of Object.entries(whole.attributes)) {
        const array = new from.array.constructor(body.vertices.length * from.itemSize);
        body.vertices.forEach((v, i) => { for (let c = 0; c < from.itemSize; c++) array[i * from.itemSize + c] = from.array[from.isInterleavedBufferAttribute ? v * from.data.stride + from.offset + c : v * from.itemSize + c]; });
        geometry.setAttribute(name, new THREE.BufferAttribute(array, from.itemSize, from.normalized));
      }
      geometry.setIndex(new THREE.BufferAttribute(Uint32Array.from(body.index), 1));
      const own = Float32Array.from(body.vertices.flatMap((v) => [corners[3 * v], corners[3 * v + 1], corners[3 * v + 2]]));
      samples = sampleOf(own, own.length / 3);
    } else {
      const attribute = new THREE.BufferAttribute(new Float32Array(spec.vertices * 3), 3);
      attribute.setUsage(THREE.DynamicDrawUsage);
      geometry.setAttribute('position', attribute);
      geometry.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(spec.vertices * 3), 3));
      if (spec.colors) geometry.setAttribute('color', new THREE.BufferAttribute(spec.colors(), 3));
      // (realism-20261217: colours written with the surface each pose, steering's mount bead's oxide)
      if (spec.colorsMove) geometry.getAttribute('color').setUsage(THREE.DynamicDrawUsage);
      geometry.setIndex(new THREE.BufferAttribute(spec.index(), 1));
    }
    // machining-20261216: a part that glows (steering's beads and filler rod) has a heat per vertex, written with its
    // surface; a part painted per pose (steering's heat tint and the arc's light) rewrites its colours.
    if (spec.material?.heat && !geometry.getAttribute('tourHeat')) {
      const heat = new THREE.BufferAttribute(new Float32Array(geometry.getAttribute('position').count), 1);
      heat.setUsage(THREE.DynamicDrawUsage);
      geometry.setAttribute('tourHeat', heat);
    }
    if (spec.paint) geometry.getAttribute('color').setUsage(THREE.DynamicDrawUsage);
    // (round 3: a lathe's stock, its surface per vertex for its look, stockTone; written with its surface)
    if (spec.cutMarks) geometry.setAttribute('tourCut', new THREE.BufferAttribute(new Float32Array(geometry.getAttribute('position').count * 2), 2).setUsage(THREE.DynamicDrawUsage));
    // (realism-20261217: a bead's place per vertex for its shader's ripples, beadScale; written with its surface)
    // (correction round: four numbers a vertex when the rig says 4, the pool's liquid the fourth)
    if (spec.beadCoords) { const size = spec.beadCoords === true ? 3 : spec.beadCoords; geometry.setAttribute('tourBead', new THREE.BufferAttribute(new Float32Array(geometry.getAttribute('position').count * size), size).setUsage(THREE.DynamicDrawUsage)); }
    const like = spec.material?.like ? nodes[manifest.nodes.findIndex((node) => node.name === spec.material.like)] : null;
    // (the material from the rig's description: proceduralMaterial above; the arc's light uniforms shared by them all)
    // (seat-20261224: `like` with `machine: true`: a copy of that finish which whitens with its distance, as a machine's part does)
    const copied = Boolean(like && spec.material.machine), material = copied ? dressedCopy(ownMaterial(like), { machine: true }, arcUniforms) : like ? ownMaterial(like) : proceduralMaterial(spec.material, arcUniforms);
    // machining-20261216: many copies of one small mesh, each placed by the pose (steering's chips).
    const object = spec.instances ? new THREE.InstancedMesh(geometry, material, spec.instances) : new THREE.Mesh(geometry, material);
    if (spec.instances) { object.instanceMatrix.setUsage(THREE.DynamicDrawUsage); object.count = 0; }
    // (realism-20261217: and a colour per copy when the part gives them, steering's chips' heat tint)
    if (spec.instanceColours) object.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(spec.instances * 3).fill(1), 3).setUsage(THREE.DynamicDrawUsage);
    object.name = spec.name;
    // (machining-20261216: an order among the see-through parts: steering's heat tint under the arc's light under its glow)
    if (spec.renderOrder) object.renderOrder = spec.renderOrder;
    // (machining-20261216: a part may cast no shadow: the machines' castings and the chips)
    // (round 4: a see-through surface over the model's own, steering's heat tint, can take the shadows it lies in)
    // (realism-20261217: or cast none but take them, `cast: false`, steering's chucks; or cast but take none,
    // `receive: false`, steering's bars, whose long thin turned faces showed the shadow map's acne as fine diagonal bands)
    const casts = spec.shadow !== false && spec.cast !== false;
    object.castShadow = casts; object.receiveShadow = (spec.shadow !== false && spec.receive !== false) || Boolean(spec.material?.receiveShadow);
    object.matrixAutoUpdate = false; object.frustumCulled = !spec.positions && !spec.instances;
    object.userData.tourPart = true;
    nodes[0].parent.add(object);
    created.push({ object, owned: like && !copied ? null : material });
    // A tour part rides with its rig group when it names one (steering's machining and welding parts), else it is its own.
    // (merge round: a part built between frames is hidden and kept out of the model's parts until every deferred part
    // is built and has its look (finish), so no pose, fade or draw sees it before it is as it would have been)
    if (defer) object.visible = false;
    const part = { index: parts.length + staged.length, name: spec.name, group: spec.group || spec.name, object, samples, castShadow: casts, spec, signature: '',
      position: [0, 0, 0], quaternion: [0, 0, 0, 1], scale: [1, 1, 1] };
    (defer ? staged : parts).push(part); byName.set(part.name, part);
  }
  const staged = [];
  const byName = new Map(parts.map((part) => [part.name, part]));
  const pending = [...(rig ? tour.rig.procedural || [] : [])];
  if (!defer) for (const spec of pending.splice(0)) buildSpec(spec);
  // machining-20261216, round 3: a rig's looks (steering: the matte steel of the parts it machines and welds, and of
  // their stock): per look, one copy of the named parts' own material with the look's colour, roughness, metalness and
  // environment intensity set outright (not scaled from the model's), its own shader kept as the first of its tour
  // hooks (so a fading copy keeps it too); a look with `stock` also tones the bar and its cut faces (stockTone). The
  // model's own material is put back when the tour lets the model go (dispose), so the model elsewhere is untouched.
  // (merge round: applied again when deferred parts are built: a look already made is given to its parts built since)
  // (merge round, the start: a welded look's weld surface, its heat tint, glow and the arc's light, made the shared
  // steel a program of about 90 KB that took 250 to 300 ms to link on a cold shader cache, the first frame waiting on it
  // (the tour ready about 0.4 s later than the live one's on a first visit). A deferring rig's welded looks are made
  // with the deferred parts (lateWelds, from finish), compiled with them, and given to their parts only once the
  // browser has linked them (weldSwaps, swapWelds), so no drawn frame waits on one; until then they are the same steel
  // without it: the weld surface adds nothing while no weld field is on, and none is before the Fabrication chapter,
  // which waits for the deferred work.)
  let weldsGiven = !defer;
  const lateWelds = [], weldSwaps = [], stockLooks = [];
  const makeLook = (look, source, weld) => {
    const material = hookedCopy(source);
    // (the colour linear, as the model's own colours are: one grey value or a triple; or a CSS colour)
    if (typeof look.color === 'number') material.color.setRGB(look.color, look.color, look.color, THREE.LinearSRGBColorSpace);
    else if (Array.isArray(look.color)) material.color.setRGB(look.color[0], look.color[1], look.color[2], THREE.LinearSRGBColorSpace);
    else material.color.set(look.color);
    material.roughness = look.roughness; material.metalness = look.metalness;
    if (look.envMapIntensity !== undefined) material.envMapIntensity = look.envMapIntensity;
    if ('clearcoat' in material) material.clearcoat = 0;
    if ('sheen' in material) material.sheen = 0;
    if (material.emissive) material.emissive.setRGB(0, 0, 0);
    if (look.stock) stockTone(material, look.stock, stockLooks);
    // (stage 2: a look's `weld` names its field's kind, true for the mount's)
    const weldSet = weldUniformsOf(arcUniforms, look.weld);
    if (look.plate) plateFinish(material, look.plate, weldSet);
    // (realism-20261217: and a plate that is welded in the tour, its heat tint, glow, corners and the arc's light)
    if (weld && look.weld && arcUniforms) weldSurface(material, weldSet, look.own);
    material.name = `${source.name} (tour: ${look.name})`;
    material.userData.tourLook = look.name;
    return material;
  };
  const applyLooks = () => { for (const look of rig ? tour.rig.looks || [] : []) {
    const named = look.parts.map((name) => byName.get(name)).filter((part) => part && !looked.some(([object]) => object === part.object));
    if (!named.length) continue;
    const made = lookByName.get(look.name);
    if (made) { for (const part of named) { looked.push([part.object, part.object.material]); part.object.material = made; } continue; }
    const source = named[0].object.material, late = !weldsGiven && Boolean(look.weld && arcUniforms);
    const material = makeLook(look, source, !late);
    if (late) lateWelds.push({ look, source, interim: material });
    for (const part of named) { looked.push([part.object, part.object.material]); part.object.material = material; }
    lookMaterials.push(material); lookByName.set(look.name, material);
  } };
  // (the welded looks made again from the same source with their weld surface, for the parts that wear the first
  // (weldSwaps: part, first, welded); the first is disposed with the model)
  const giveWelds = () => {
    weldsGiven = true;
    for (const { look, source, interim } of lateWelds.splice(0)) {
      const material = makeLook(look, source, true);
      for (const name of look.parts) { const part = byName.get(name); if (part?.object.material === interim) weldSwaps.push([part, interim, material]); }
      lookMaterials.push(material); lookByName.set(look.name, material);
    }
  };
  applyLooks();
  // machining-20261216: parts the line pass leaves out (see-through, added light, unlit): steering's arc, glow, tint
  // and light, which its shader would draw as solid surfaces.
  const unlinedOf = () => parts.filter((part) => part.spec?.unlined || part.spec?.material && ['transparent', 'additive', 'basic', 'overlay'].some((key) => part.spec.material[key])).map((part) => part.object);
  // (realism-20261217: the parts' deferred bakes, done in slices between frames or at once when a part is first shown,
  // each writing into its own attributes: bakeParts and applyPose below)
  for (const entry of bakes) byName.get(entry.name).bake = entry;
  // (vine-robot-20261223) the published model's see-through walls (a slot's film finish)
  const films = parts.flatMap(({ object, index }) => (filmIn(object.material) ? [{ object, index, film: filmIn(object.material) }] : []));
  const model = { rig, parts, byName, groupOf, created, films, unlined: unlinedOf(), bakes, pending, weldSwaps, stockLooks,
    // (merge round) the welded looks given to their parts (once compiled: runDeferred)
    swapWelds() { for (const [part, interim, welded] of weldSwaps.splice(0)) if (part.object.material === interim) part.object.material = welded; },
    // (merge round) the deferred parts, for about ms (Infinity: all): true when every one is built, its looks given
    finish(ms = Infinity, onOpeningPart) {
      const end = performance.now() + ms;
      while (pending.length) {
        const spec = pending.shift(), from = bakes.length;
        buildSpec(spec);
        if (spec.opening) onOpeningPart?.(byName.get(spec.name));
        for (const entry of bakes.slice(from)) byName.get(entry.name).bake = entry;
        if (performance.now() >= end) break;
      }
      if (pending.length) return false;
      if (!model.built) { parts.push(...staged.splice(0)); giveWelds(); applyLooks(); model.unlined = unlinedOf(); model.built = true; }
      return true;
    },
    dispose() {
      for (const { object, owned } of created) { object.removeFromParent(); object.geometry.dispose(); owned?.dispose(); }
      // (a copy the tour has used is disposed twice, here and with the tour: the second dispose does nothing)
      for (const part of parts) { part.fadeMaterial?.dispose(); for (const material of [...(part.clearFade?.fade || []), ...(part.clearGrain?.fade || [])]) material.dispose(); }
      for (const [object, material] of looked) object.material = material;
      for (const material of lookMaterials) material.dispose();
    } };
  model.built = !pending.length;
  return model;
}

// ---- the light track (wow-20261221; the engine's lightAt) ----
// The tour's own softbox room: broad strips over the subject, fixed to the camera's axes, in a light grey surround. It is
// not a scene that is drawn and filtered (that costs hundreds of milliseconds of program links): each strip is written
// down as what it looks like through every blur the page's environment map holds, so one small pass a frame mixes it into
// a copy of the page's own map, texel by texel. The parts read that copy through the same programs as before, and at
// softbox 0 the copy is the page's map to the bit, so putting it in and taking it out show nothing.
// A strip: at [right, up, toward the eye] (where it hangs, a direction), long [right, up, toward] (the way its length
// runs), size [half width, half length] in degrees, level (its brightness; the page's room averages 1).
export const SOFTBOX = Object.freeze({
  surround: Object.freeze({ low: 0.42, high: 0.8 }),
  strips: Object.freeze([
    { at: [-0.35, 0.9, 0.45], long: [1, 0.12, 0.1], size: [15, 62], level: 4.6 },
    { at: [0.95, 0.25, 0.35], long: [0.1, 1, 0], size: [11, 50], level: 3.4 },
    { at: [-0.9, -0.05, 0.6], long: [0, 1, 0.1], size: [8, 45], level: 1.9 },
  ]),
});
const STRIPS_MAX = 6;
export function createLight(spec) {
  const { surround = SOFTBOX.surround, strips: first = SOFTBOX.strips, sheen = null } = spec || {};
  // (sheen: a second set of strips and its own surround, mixed in by the light track's `sheen`)
  const strips = sheen ? [...first, ...sheen.strips] : first, dim = sheen?.surround || surround;
  if (strips.length > STRIPS_MAX) throw new Error(`Model tour: the softbox takes ${STRIPS_MAX} strips.`);
  const across = [], along = [], facing = [];
  for (let k = 0; k < STRIPS_MAX; k++) {
    const strip = strips[k];
    const c = strip ? new THREE.Vector3(...strip.at).normalize() : new THREE.Vector3(0, 0, 1), v = strip ? new THREE.Vector3(...strip.long) : new THREE.Vector3(0, 1, 0);
    v.addScaledVector(c, -v.dot(c)).normalize();
    const u = new THREE.Vector3().crossVectors(v, c);
    across.push(new THREE.Vector4(u.x, u.y, u.z, strip ? Math.sin(strip.size[0] * Math.PI / 180) : 1));
    along.push(new THREE.Vector4(v.x, v.y, v.z, strip ? Math.sin(Math.min(89, strip.size[1]) * Math.PI / 180) : 1));
    facing.push(new THREE.Vector4(c.x, c.y, c.z, strip ? strip.level : 0));
  }
  const uniforms = { uRoom: { value: null }, uSize: { value: 256 }, uMix: { value: 0 }, uView: { value: new THREE.Matrix3() },
    uSurround: { value: new THREE.Vector2(surround.low, surround.high) }, uAcross: { value: across }, uAlong: { value: along }, uFacing: { value: facing } };
  const material = new THREE.RawShaderMaterial({ name: 'tour-light', glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, toneMapped: false, uniforms,
    vertexShader: 'in vec3 position; void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `precision highp float; precision highp int;
      uniform highp sampler2D uRoom; uniform float uSize, uMix; uniform mat3 uView; uniform vec2 uSurround;
      uniform vec4 uAcross[${STRIPS_MAX}], uAlong[${STRIPS_MAX}], uFacing[${STRIPS_MAX}];
      out vec4 colour;
      // (the map's faces and texels, as three's PMREMGenerator lays them out)
      vec3 directionOf(vec2 uv, int face) {
        uv = 2.0 * uv - 1.0;
        if (face == 0) return vec3(1.0, uv.y, uv.x);
        if (face == 1) return vec3(-uv.x, 1.0, -uv.y);
        if (face == 2) return vec3(-uv.x, uv.y, 1.0);
        if (face == 3) return vec3(-1.0, uv.y, -uv.x);
        if (face == 4) return vec3(-uv.x, -1.0, uv.y);
        return vec3(uv, -1.0);
      }
      float step1(float x, float blur) { x /= blur; float e = 1.0 - exp(-x * x * (4.0 / 3.14159265 + 0.147 * x * x) / (1.0 + 0.147 * x * x)); return 0.5 + 0.5 * sign(x) * sqrt(e); }
      void main() {
        vec4 room = texelFetch(uRoom, ivec2(gl_FragCoord.xy), 0);
        colour = room;
        if (uMix <= 0.0) return;
        // Which blur this texel belongs to (each half the size of the one before, then six at 16 across), and its place there.
        vec2 p = gl_FragCoord.xy; float size = uSize, y0 = 0.0, blur = 1.0 / uSize, x0 = 0.0;
        for (int i = 0; i < 12 && size > 16.0 && p.y >= y0 + 2.0 * size; i++) { y0 += 2.0 * size; size *= 0.5; blur = 1.0 / size; }
        if (size <= 16.0) {
          float extra = floor(p.x / 48.0); x0 = extra * 48.0;
          blur = extra < 0.5 ? 0.0625 : extra < 1.5 ? 0.125 : extra < 2.5 ? 0.215 : extra < 3.5 ? 0.35 : extra < 4.5 ? 0.446 : extra < 5.5 ? 0.526 : 0.582;
          if (extra > 6.5) return;
        }
        vec2 q = p - vec2(x0, y0);
        if (q.x >= 3.0 * size || q.y >= 2.0 * size) return;
        vec2 cell = floor(q / size), uv = (q - cell * size) / size;
        float texel = 1.0 / (size - 2.0);
        vec3 d = normalize(uView * directionOf(mix(vec2(-texel), vec2(1.0 + texel), uv), int(cell.x + 3.0 * cell.y)));
        float light = mix(uSurround.x, uSurround.y, step1(d.y, 0.55 + blur));
        float s = 1.41421356 * max(blur, 0.012);
        for (int k = 0; k < ${STRIPS_MAX}; k++) {
          if (uFacing[k].w <= 0.0) continue;
          float u = dot(d, uAcross[k].xyz), v = dot(d, uAlong[k].xyz), f = dot(d, uFacing[k].xyz), a = uAcross[k].w, b = uAlong[k].w;
          light += uFacing[k].w * (step1(u + a, s) - step1(u - a, s)) * (step1(v + b, 1.4 * s) - step1(v - b, 1.4 * s)) * step1(f, s);
        }
        colour = vec4(mix(room.rgb, vec3(light), uMix), 1.0);
      }` });
  const geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const mesh = new THREE.Mesh(geometry, material), quad = new THREE.Scene(), eye = new THREE.Camera();
  mesh.frustumCulled = false; quad.add(mesh);
  const levels = new Map(), euler = new THREE.Euler(), turned = new THREE.Matrix4(), axes = new THREE.Matrix4(), spin = new THREE.Matrix4();
  let target = null, room = null, home = null, last = '';
  // The scene's own lights and their brightness, read once; put back to those very numbers at their base.
  function own(scene) {
    if (home) return;
    home = { environment: scene.environmentIntensity, rotation: scene.environmentRotation.clone() };
    scene.traverse((light) => { if (light.isLight) levels.set(light, { base: light.intensity, name: light.isHemisphereLight || light.isAmbientLight ? 'sky' : light.castShadow ? 'key' : 'fill' }); });
  }
  const light = {
    get ready() { return Boolean(target); },
    state: null,
    program: { quad, eye },
    // Makes the copy and gives it to the scene (in the deferred queue, once its program is linked).
    make(renderer, scene) {
      if (scene.environment?.mapping !== THREE.CubeUVReflectionMapping || !scene.environment.image?.width) return false;
      own(scene);
      const { width, height } = scene.environment.image;
      target = new THREE.WebGLRenderTarget(width, height, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, colorSpace: THREE.LinearSRGBColorSpace, depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
      target.texture.mapping = THREE.CubeUVReflectionMapping; target.texture.name = 'tour-light';
      uniforms.uSize.value = height / 4;
      light.apply(renderer, scene, null, null);
      return true;
    },
    // The light at a value (lightAt; null: the page's own), for a camera. Returns whether the picture changes with it.
    apply(renderer, scene, value, camera) {
      if (!target) return;
      // (the page makes its map again when a lost context comes back: that one is the room from then on)
      if (scene.environment && scene.environment !== target.texture) { room = scene.environment; scene.environment = target.texture; last = ''; }
      const at = value || LIGHT_BASE, mix = at.softbox;
      scene.environmentIntensity = at.environment === 1 ? home.environment : home.environment * at.environment;
      scene.environmentRotation.copy(home.rotation);
      if (at.room) scene.environmentRotation.y += at.room * Math.PI / 180;
      for (const [item, { base, name }] of levels) item.intensity = at[name] === 1 ? base : base * at[name];
      let key = '0';
      if (mix > 0 && camera) {
        // From a texel of the map to the camera's axes, then round by the strips' own turn.
        axes.extractRotation(camera.matrixWorld).transpose();
        turned.makeRotationFromEuler(scene.environmentRotation);
        spin.makeRotationFromEuler(euler.set(-at.tilt * Math.PI / 180, -at.turn * Math.PI / 180, -at.roll * Math.PI / 180, 'YXZ')).multiply(axes).multiply(turned);
        uniforms.uView.value.setFromMatrix4(spin);
        key = `${mix},${at.sheen || 0},${uniforms.uView.value.elements.join()}`;
      }
      if (key === last) return;
      last = key;
      uniforms.uRoom.value = room; uniforms.uMix.value = mix;
      if (sheen) {
        const s = at.sheen || 0;
        uniforms.uSurround.value.set(surround.low + (dim.low - surround.low) * s, surround.high + (dim.high - surround.high) * s);
        strips.forEach((strip, k) => { facing[k].w = strip.level * (k < first.length ? 1 - s : s); });
      }
      const previous = renderer.getRenderTarget(), autoClear = renderer.autoClear;
      renderer.autoClear = false;
      renderer.setRenderTarget(target); renderer.render(quad, eye); renderer.setRenderTarget(previous);
      renderer.autoClear = autoClear;
      light.passes += 1;
    },
    passes: 0,
    // The strips alone as an environment map of its own (for a loaded part's finish), its axes the camera's unless turned.
    room(renderer, height = 1024) {
      const alone = new THREE.WebGLRenderTarget(height * 0.75, height, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, colorSpace: THREE.LinearSRGBColorSpace, depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
      alone.texture.mapping = THREE.CubeUVReflectionMapping; alone.texture.name = 'tour-strips';
      uniforms.uSize.value = height / 4; uniforms.uRoom.value = null; uniforms.uMix.value = 1; uniforms.uView.value.identity(); last = '';
      const previous = renderer.getRenderTarget(), autoClear = renderer.autoClear;
      renderer.autoClear = false; renderer.setRenderTarget(alone); renderer.render(quad, eye); renderer.setRenderTarget(previous); renderer.autoClear = autoClear;
      return alone;
    },
    dispose(scene) {
      if (scene && home) {
        if (target && scene.environment === target.texture) scene.environment = room;
        scene.environmentIntensity = home.environment; scene.environmentRotation.copy(home.rotation);
        for (const [item, { base }] of levels) item.intensity = base;
      }
      target?.dispose(); material.dispose(); geometry.dispose(); target = null;
    },
  };
  return light;
}

// ---- the context veil: a G-buffer of normals, part ids and depth, then one composite pass ----
// v2 (2026-12-04): parts not under discussion keep their shading under an opaque white veil (60% at
// full weight), with a quiet outline (#8f99a2 at 35%) at their silhouettes and depth steps, so every beat
// is the same shaded model and the subject is the part at full shade. The veil is opaque paper over
// the drawn frame: nothing behind a dimmed part shows through it (the model has no pinion, rack
// teeth or U-joint crosses to show). The fold and seam pen of the 2026-12-03 line drawing is gone.
const VEIL = 0.6, OUTLINE = '#8f99a2', OUTLINE_STRENGTH = 0.35;
function createLinePass() {
  const gVertex = 'varying vec3 vN; void main() { vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
  // (scanner-tour2-20261224, uGrain: a part that comes or goes as a grain of its own material is drawn here with the same holes, so that it
  // keeps its own shade in front of a veiled part, and what is seen between the grains keeps its veil; 1 for every other part: no holes)
  const gFragment = `uniform float uId; uniform float uLine; uniform float uGrain; uniform float uGrainStep; varying vec3 vN;
    vec2 oct(vec3 n) { n /= (abs(n.x) + abs(n.y) + abs(n.z)); vec2 e = n.z >= 0.0 ? n.xy : (1.0 - abs(n.yx)) * vec2(n.x >= 0.0 ? 1.0 : -1.0, n.y >= 0.0 ? 1.0 : -1.0); return e * 0.5 + 0.5; }
    void main() { if (uGrain < 1.0 && fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy / uGrainStep), vec2(0.06711056, 0.00583715)))) >= uGrain) discard;
      vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0); gl_FragColor = vec4(oct(n), uId, uLine); }`;
  const composite = new THREE.ShaderMaterial({
    uniforms: { tG: { value: null }, tD: { value: null }, uNear: { value: 0 }, uFar: { value: 1 }, uLens: { value: 0 }, uStep: { value: .004 }, uCurve: { value: .003 },
      uSS: { value: 1 }, uInk: { value: new THREE.Color(OUTLINE) }, uVeil: { value: VEIL }, uOutline: { value: OUTLINE_STRENGTH }, uGrains: { value: 0 } },
    vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `precision highp float; precision highp int;
      uniform highp sampler2D tG; uniform highp sampler2D tD;
      uniform float uNear; uniform float uFar; uniform float uStep; uniform float uCurve; uniform int uSS; uniform float uLens;
      uniform vec3 uInk; uniform float uVeil; uniform float uOutline; uniform float uGrains;
      float depthAt(ivec2 p) { float d = texelFetch(tD, p, 0).x; return uLens > 0.5 ? uNear * uFar / (uFar - d * (uFar - uNear)) : uNear + d * (uFar - uNear); }
      int idOf(vec4 g) { return int(g.b * 255.0 + 0.5); }
      bool grainAt(ivec2 p) { return abs(texelFetch(tG, p, 0).a * 255.0 - 2.0) < 0.5; } // (a part that comes or goes as a grain, draw() below)
      void classify(ivec2 p, out vec3 color, out float alpha) {
        vec4 c = texelFetch(tG, p, 0); int idc = idOf(c); float lc = idc > 0 ? c.a : 0.0;
        float zc = depthAt(p);
        float ink = 0.0;
        for (int k = 0; k < 4; k++) {
          ivec2 d = k == 0 ? ivec2(1, 0) : k == 1 ? ivec2(-1, 0) : k == 2 ? ivec2(0, 1) : ivec2(0, -1);
          ivec2 q = p + d;
          vec4 g = texelFetch(tG, q, 0); int idn = idOf(g); float ln = idn > 0 ? g.a : 0.0;
          if (lc <= 0.0 && ln <= 0.0) continue;
          float zn = depthAt(q);
          if (idn != idc) {
            if (idc == 0 || idn == 0) ink = max(ink, idc == 0 ? ln : lc);
            else if (abs(zn - zc) > uStep) ink = max(ink, zn < zc ? ln : lc);
          } else if (idc > 0) {
            if (uGrains > 0.5 && (grainAt(p - d) || grainAt(q + d))) continue; // (a hole in a grain is no edge of what is behind it)
            float zm = depthAt(p - d), z2 = depthAt(q + d);
            float curve = abs((zn - zc) - 0.5 * ((zc - zm) + (z2 - zn)));
            if (curve > uCurve) ink = max(ink, lc);
          }
        }
        float veil = lc * uVeil, line = ink * uOutline;
        alpha = 1.0 - (1.0 - veil) * (1.0 - line);
        color = alpha > 0.0 ? (vec3(1.0) * veil * (1.0 - line) + uInk * line) / alpha : vec3(0.0);
      }
      void main() {
        ivec2 base = ivec2(gl_FragCoord.xy) * uSS;
        vec3 sum = vec3(0.0); float coverage = 0.0;
        for (int j = 0; j < 2; j++) for (int i = 0; i < 2; i++) {
          if (i >= uSS || j >= uSS) continue;
          vec3 color; float alpha;
          classify(base + ivec2(i, j), color, alpha);
          sum += color * alpha; coverage += alpha;
        }
        if (coverage <= 0.0) discard;
        gl_FragColor = vec4(sum / coverage, coverage / float(uSS * uSS));
      }`,
    depthTest: false, depthWrite: false, transparent: true, toneMapped: false,
  });
  const triangle = new THREE.BufferGeometry();
  triangle.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const quad = new THREE.Mesh(triangle, composite);
  quad.frustumCulled = false;
  const quadScene = new THREE.Scene(); quadScene.add(quad);
  const quadCamera = new THREE.OrthographicCamera();
  let target = null;
  const materials = new Map();
  const size = new THREE.Vector2(), clear = new THREE.Color();
  function materialFor(part) {
    let material = materials.get(part.object);
    if (!material) {
      material = new THREE.ShaderMaterial({ uniforms: { uId: { value: ((part.id ?? part.index) + 1) / 255 }, uLine: { value: 0 }, uGrain: { value: 1 }, uGrainStep: { value: 1 } }, vertexShader: gVertex, fragmentShader: gFragment, side: THREE.DoubleSide });
      materials.set(part.object, material);
    }
    return material;
  }
  // (mask, toolkit-20261223: a tour's lines in the model's space, drawn into the last channel so that the veil leaves them alone)
  function draw({ renderer, scene, camera, parts, weights, hide = [], mask = null, grains = null }) {
    const ratio = renderer.getPixelRatio();
    const ss = ratio < 1.5 ? 2 : 1;
    renderer.getDrawingBufferSize(size);
    const width = Math.max(1, Math.round(size.x * ss)), height = Math.max(1, Math.round(size.y * ss));
    if (!target) {
      target = new THREE.WebGLRenderTarget(width, height, { type: THREE.UnsignedByteType, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false, depthBuffer: true, samples: 0 });
      target.depthTexture = new THREE.DepthTexture(width, height);
    } else if (target.width !== width || target.height !== height) target.setSize(width, height);
    const previous = { target: renderer.getRenderTarget(), alpha: renderer.getClearAlpha(), background: scene.background, shadows: renderer.shadowMap?.needsUpdate, autoClear: renderer.autoClear };
    renderer.getClearColor(clear);
    const swapped = [], hidden = hide.filter((object) => object.visible);
    try {
      for (const object of hidden) object.visible = false;
      if (renderer.shadowMap) renderer.shadowMap.needsUpdate = false;
      scene.background = null;
      for (const part of parts) {
        const material = materialFor(part);
        const grain = grains?.get(part.object) ?? 1;
        material.uniforms.uLine.value = grain < 1 && !weights[part.index] ? 2 / 255 : weights[part.index]; // (2 / 255: marked as a grain, no veil)
        material.uniforms.uGrain.value = grain; material.uniforms.uGrainStep.value = ss;
        swapped.push([part.object, part.object.material]);
        part.object.material = material;
      }
      mask?.(true);
      renderer.setRenderTarget(target);
      renderer.setClearColor(0x000000, 0);
      renderer.clear(true, true, false);
      renderer.render(scene, camera);
    } finally {
      mask?.(false);
      for (const [object, material] of swapped) object.material = material;
      for (const object of hidden) object.visible = true;
      scene.background = previous.background;
      renderer.setRenderTarget(previous.target);
      renderer.setClearColor(clear, previous.alpha);
      if (renderer.shadowMap) renderer.shadowMap.needsUpdate = previous.shadows;
    }
    // World units per G-buffer texel: depth steps and curvature are judged against it.
    const unit = (camera.top - camera.bottom) / camera.zoom / height;
    const uniforms = composite.uniforms;
    uniforms.tG.value = target.texture; uniforms.tD.value = target.depthTexture;
    const lens = camera.userData.tourLens; // (wow-20261221: a view through a lens has its own depth range, applyCamera)
    uniforms.uNear.value = lens ? lens.near : camera.near; uniforms.uFar.value = lens ? lens.far : camera.far; uniforms.uLens.value = lens ? 1 : 0;
    uniforms.uStep.value = Math.max(0.0035, 3 * unit); uniforms.uCurve.value = Math.max(0.0025, 1.6 * unit);
    uniforms.uSS.value = ss; uniforms.uGrains.value = grains ? 1 : 0;
    renderer.setRenderTarget(null);
    renderer.autoClear = false;
    renderer.render(quadScene, quadCamera);
    renderer.autoClear = previous.autoClear;
  }
  // (wow-20261221: its two programs asked for ahead of the first veil, whose first frame waited 30 to 50 ms for them)
  function warm({ renderer, camera, part }) {
    const small = target || new THREE.WebGLRenderTarget(1, 1), previous = renderer.getRenderTarget(), sample = new THREE.Scene();
    sample.add(new THREE.Mesh(part.object.geometry, materialFor(part)));
    try { renderer.setRenderTarget(small); renderer.compileAsync(sample, camera).catch(() => {}); } finally { renderer.setRenderTarget(previous); }
    renderer.compileAsync(quadScene, quadCamera).catch(() => {});
    if (small !== target) small.dispose();
  }
  return { draw, warm, dispose() { target?.dispose(); target?.depthTexture?.dispose(); for (const material of materials.values()) material.dispose(); composite.dispose(); triangle.dispose(); } };
}

// ---- small SVG helpers (stage CSS pixels) ----
function svgNode(name, attributes = {}, parent = null) {
  const node = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  parent?.append(node);
  return node;
}
const pathOf = (points) => points.length ? `M${points.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('L')}` : '';
// The first f of a polyline, by length.
function partial(points, f) {
  if (f >= 1 || points.length < 2) return points;
  if (f <= 0) return [];
  const lengths = [0];
  for (let i = 1; i < points.length; i++) lengths.push(lengths[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y));
  const goal = lengths[lengths.length - 1] * f, out = [points[0]];
  for (let i = 1; i < points.length; i++) {
    if (lengths[i] < goal) { out.push(points[i]); continue; }
    const u = (goal - lengths[i - 1]) / Math.max(1e-9, lengths[i] - lengths[i - 1]);
    out.push({ x: points[i - 1].x + (points[i].x - points[i - 1].x) * u, y: points[i - 1].y + (points[i].y - points[i - 1].y) * u });
    break;
  }
  return out;
}
// A filled arrowhead at the end of a segment (drafting convention, dimension lines only).
function arrowhead(tip, from, length = 7, width = 2.4) {
  const dx = tip.x - from.x, dy = tip.y - from.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
  const bx = tip.x - ux * length, by = tip.y - uy * length;
  return `M${tip.x.toFixed(1)} ${tip.y.toFixed(1)}L${(bx - uy * width).toFixed(1)} ${(by + ux * width).toFixed(1)}L${(bx + uy * width).toFixed(1)} ${(by - ux * width).toFixed(1)}Z`;
}

// ---- the FEA fields: the analysed shaft's surface with its displacement and stress, drawn over the part ----
// The asset (tools/model-tour/fea-field.py) is gzip: 'FEA1', a uint32 header length, a JSON header,
// then uint16 positions, int8 normals (padded to 4), one uint16 array per header field (the
// displacement as a fraction of its legend's 0.0842 mm, then the von Mises stress as a fraction of
// its legend's 272 MPa) and the triangle indices.
async function loadField(url, axialSpec) {
  const response = await fetch(url);
  if (!response.ok || !response.body || typeof DecompressionStream !== 'function') throw new Error(`FEA field unavailable (${response.status}).`);
  const buffer = await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const view = new DataView(buffer);
  if (String.fromCharCode(...new Uint8Array(buffer, 0, 4)) !== 'FEA1') throw new Error('FEA field: unknown format.');
  const length = view.getUint32(4, true);
  const header = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 8, length)));
  const n = header.vertexCount, m = header.triangleCount;
  let offset = 8 + length;
  const take = (Type, count, bytes) => { const array = new Type(buffer.slice(offset, offset + count * bytes)); offset += count * bytes; return array; };
  const q = take(Uint16Array, 3 * n, 2);
  const nq = take(Int8Array, 3 * n, 1); offset += (4 - (3 * n) % 4) % 4;
  let value = null, stressValue = null, partIndex = null;
  for (const item of header.fields || []) { const array = take(Uint16Array, n, 2); if (item.name === 'displacement') value = array; else if (item.name === 'vonMises' || item.slot === 'second') stressValue = array; else if (item.name === 'partIndex') partIndex = array; } // (seat-side-20270116: slot 'second', a second load's displacement)
  // 2026-12-15: an asset with the stress only (steering's cross screws) shows it in both slots.
  if (!value) value = stressValue;
  // 2026-12-24: and one with the displacement only (the Mk.7 seat's) the other way round.
  if (!stressValue) stressValue = value;
  if (!value || !stressValue) throw new Error('FEA field: displacement or stress missing.');
  const index = header.indexType === 'uint32' ? take(Uint32Array, 3 * m, 4) : take(Uint16Array, 3 * m, 2);
  const position = new Float32Array(3 * n), normal = new Float32Array(3 * n), fraction = new Float32Array(n), stress = new Float32Array(n), axial = new Float32Array(n);
  const { offset: o, scale: k } = header.position;
  const a = axialSpec.axis, r = axialSpec.from, e = axialSpec.to;
  const span = (e[0] - r[0]) * a[0] + (e[1] - r[1]) * a[1] + (e[2] - r[2]) * a[2];
  for (let i = 0; i < n; i++) {
    for (let c = 0; c < 3; c++) { position[3 * i + c] = o[c] + q[3 * i + c] * k[c]; normal[3 * i + c] = nq[3 * i + c] / 127; }
    fraction[i] = value[i] / 65535; stress[i] = stressValue[i] / 65535;
    axial[i] = ((position[3 * i] - r[0]) * a[0] + (position[3 * i + 1] - r[1]) * a[1] + (position[3 * i + 2] - r[2]) * a[2]) / span;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  geometry.setAttribute('aValue', new THREE.BufferAttribute(fraction, 1));
  geometry.setAttribute('aStress', new THREE.BufferAttribute(stress, 1));
  geometry.setAttribute('aAxial', new THREE.BufferAttribute(axial, 1));
  geometry.setIndex(new THREE.BufferAttribute(index, 1));
  geometry.computeBoundingBox(); geometry.computeBoundingSphere();
  return { geometry, header, partIndex };
}
// fix2/c (2026-12-06): why the field showed grey patches, and the two layers that keep the part from showing
// through. The field is the FE mesh's own surface, a different tessellation of the part than the site's STL
// (its facets and vertex lines sit up to 0.3 mm off it on steering's shaft, up to about 6.5 mm where the vine's
// brackets and plates were edited after the run), drawn over the part with a depth test. A polygon offset of a
// few depth units is micrometres here, so wherever the STL lay outside the FE surface (a vertex line along the
// shaft, facets at its shoulders and in its cross holes) the part won the depth test and its own grey (on the
// vine, its blue) showed inside the coloured band. Now:
//  - the field is lifted toward the camera by a fixed distance in depth (data.field.lift, source units; the
//    picture does not move on screen: only the depth it is tested at), so it wins wherever the two surfaces
//    are within that distance;
//  - under it, each analysed part's own surface carries the field too (its skin): every vertex of the part
//    takes the value of the nearest FE surface node of that part, and the skin is drawn on the part's own
//    triangles (a polygon offset settles those exactly equal depths). Where the part still stands outside the
//    lifted field (silhouettes; the vine's edited ends), the skin's colour shows, never the part's.
// Both draw only while the field does, with the same sweep, wipe and fade.
const FIELD_VERTEX = `attribute float aValue; attribute float aStress; attribute float aAxial; uniform float uLift; varying float vValue; varying float vStress; varying float vAxial; varying vec3 vN;
      void main() { vValue = aValue; vStress = aStress; vAxial = aAxial; vN = normalize(normalMatrix * normal);
        vec4 mv = modelViewMatrix * vec4(position, 1.0); vec4 clip = projectionMatrix * mv;
        vec4 lifted = projectionMatrix * (mv + vec4(0.0, 0.0, uLift, 0.0));
        gl_Position = vec4(clip.xy, lifted.z / lifted.w * clip.w, clip.w); }`;
// The FE surface nodes in cells, for the skins' nearest-node lookup (source units).
function nodeGrid(position, index) {
  const n = position.length / 3;
  let edge = 0, edges = 0;
  for (let t = 0; t + 2 < index.length && edges < 30000; t += 3) {
    const a = index[t], b = index[t + 1];
    edge += Math.hypot(position[3 * a] - position[3 * b], position[3 * a + 1] - position[3 * b + 1], position[3 * a + 2] - position[3 * b + 2]); edges += 1;
  }
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) { min[c] = Math.min(min[c], position[3 * i + c]); max[c] = Math.max(max[c], position[3 * i + c]); }
  const cell = Math.max(1e-6, 1.5 * edge / Math.max(1, edges), Math.max(max[0] - min[0], max[1] - min[1], max[2] - min[2]) / 1024);
  const dims = min.map((v, c) => Math.floor((max[c] - v) / cell) + 1);
  const cells = new Map();
  for (let i = 0; i < n; i++) {
    const key = Math.floor((position[3 * i] - min[0]) / cell) + dims[0] * (Math.floor((position[3 * i + 1] - min[1]) / cell) + dims[1] * Math.floor((position[3 * i + 2] - min[2]) / cell));
    let list = cells.get(key);
    if (!list) cells.set(key, list = []);
    list.push(i);
  }
  return { position, min, cell, dims, cells };
}
// The nearest node to (x, y, z) that accept() takes, searched in rings of cells; -1 past maxRing.
function nearestNode(grid, x, y, z, accept, maxRing = 24) {
  const { position, min, cell, dims, cells } = grid;
  const ix = Math.floor((x - min[0]) / cell), iy = Math.floor((y - min[1]) / cell), iz = Math.floor((z - min[2]) / cell);
  let best = -1, bestD = Infinity;
  for (let r = 0; r <= maxRing; r++) {
    if (best >= 0 && Math.sqrt(bestD) <= (r - 1) * cell) break;
    for (let dz = -r; dz <= r; dz++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz)) !== r) continue;
      const cx = ix + dx, cy = iy + dy, cz = iz + dz;
      if (cx < 0 || cy < 0 || cz < 0 || cx >= dims[0] || cy >= dims[1] || cz >= dims[2]) continue;
      const list = cells.get(cx + dims[0] * (cy + dims[1] * cz));
      if (!list) continue;
      for (const i of list) {
        if (accept && !accept(i)) continue;
        const d = (position[3 * i] - x) ** 2 + (position[3 * i + 1] - y) ** 2 + (position[3 * i + 2] - z) ** 2;
        if (d < bestD) { bestD = d; best = i; }
      }
    }
  }
  return { index: best, distance: Math.sqrt(bestD) };
}
// An analysed part's skin: a copy of its own geometry with the field's three attributes, every vertex taking
// the nearest FE node of that part (toField carries the part's geometry into the field's coordinates).
function skinGeometry(source, toField, fe, axialSpec, accept) {
  const geometry = source.clone();
  for (const name of Object.keys(geometry.attributes)) if (name !== 'position' && name !== 'normal') geometry.deleteAttribute(name);
  if (!geometry.attributes.normal) geometry.computeVertexNormals();
  const positions = geometry.attributes.position, count = positions.count;
  const value = new Float32Array(count), stress = new Float32Array(count), axial = new Float32Array(count);
  const a = axialSpec.axis, r = axialSpec.from, e = axialSpec.to;
  const span = (e[0] - r[0]) * a[0] + (e[1] - r[1]) * a[1] + (e[2] - r[2]) * a[2];
  const point = new THREE.Vector3(), distances = [];
  let missing = 0;
  for (let i = 0; i < count; i++) {
    point.fromBufferAttribute(positions, i).applyMatrix4(toField);
    let hit = nearestNode(fe.grid, point.x, point.y, point.z, accept);
    if (hit.index < 0 && accept) hit = nearestNode(fe.grid, point.x, point.y, point.z, null);
    if (hit.index < 0) { missing += 1; continue; }
    value[i] = fe.value[hit.index]; stress[i] = fe.stress[hit.index]; distances.push(hit.distance);
    axial[i] = ((point.x - r[0]) * a[0] + (point.y - r[1]) * a[1] + (point.z - r[2]) * a[2]) / span;
  }
  geometry.setAttribute('aValue', new THREE.BufferAttribute(value, 1));
  geometry.setAttribute('aStress', new THREE.BufferAttribute(stress, 1));
  geometry.setAttribute('aAxial', new THREE.BufferAttribute(axial, 1));
  distances.sort((x, y) => x - y);
  return { geometry, vertices: count, missing, maxDistance: distances.length ? distances[distances.length - 1] : null, p99Distance: distances.length ? distances[Math.floor(0.99 * (distances.length - 1))] : null };
}
// The overlays that belong to a field (fix2/c VV-7: drawn only once the field is on stage).
const FIELD_DRAFTING = new Set(['legend', 'torque', 'fixture', 'loads', 'support']);
// Narrow stages (fix2/c VV-9): the legend is two rows at the stage's top-left (title baseline 24 px, the bar and
// its ends on the row below, down to about 40 px), and a beat with camera.legendBand frames its model below
// PHONE_LEGEND_BAND, so the legend and the load label stand clear of it. With legendBand 'bottom' (2026-12-15, the
// fatigue beat) the band and the legend are at the stage's foot instead.
const PHONE_LEGEND_BAR = 96, PHONE_LEGEND_BAND = 48;
// The level run of a narrow stage's right-angle leader (navigator-20261215, routes elbow-left and elbow-right).
const PHONE_ELBOW_RUN = 28;
// Flat colour from the plot's rainbow, lit softly (no highlight, nothing above the plain colour):
// the solid shaft shows through where the sweep has not reached and while the field fades. The
// stress wipes over the displacement from the fixed end, the same way the displacement came on.
// The FE surface is lifted by lift (source units) in depth; a skin (lift 0) sits on its part's own triangles.
function fieldMaterial({ lift = 0, skin = false } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { uSweep: { value: 0 }, uStress: { value: 0 }, uMix: { value: 0 }, uLift: { value: lift } },
    vertexShader: FIELD_VERTEX,
    fragmentShader: `uniform float uSweep; uniform float uStress; uniform float uMix; varying float vValue; varying float vStress; varying float vAxial; varying vec3 vN;
      vec3 rainbow(float u) { float h = 4.0 * (1.0 - clamp(u, 0.0, 1.0)); float f = fract(min(h, 3.99999));
        return h < 1.0 ? vec3(1.0, f, 0.0) : h < 2.0 ? vec3(1.0 - f, 1.0, 0.0) : h < 3.0 ? vec3(0.0, 1.0, f) : vec3(0.0, 1.0 - f, 1.0); }
      void main() {
        float edge = 0.035;
        float cover = clamp((uSweep * (1.0 + edge) - vAxial) / edge, 0.0, 1.0);
        float wipe = clamp((uStress * (1.0 + edge) - vAxial) / edge, 0.0, 1.0);
        float alpha = cover * uMix;
        if (alpha <= 0.002) discard;
        vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0);
        float shade = 0.66 + 0.34 * max(dot(n, normalize(vec3(0.3, 0.55, 0.78))), 0.0);
        gl_FragColor = vec4(mix(rainbow(vValue), rainbow(vStress), wipe) * shade, alpha);
      }`,
    transparent: true, depthTest: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: skin ? -1 : -2, polygonOffsetUnits: skin ? -2 : -4, toneMapped: false,
  });
}
export async function createTourDirector({ host, viewport, canvas }) {
  const section = host.closest('.case-tour');
  const tour = await tourReady(section);
  const data = tour.tour;
  const timeline = tour.timeline;
  // (stage-20270118: the tour's stage, its files loaded only for a tour that has one; without them it is drawn in the page's own light)
  const stageKit = data.stage && (data.stage.finishes || data.stage.occlusion) ? await import('./project-tour-stage-20270118.js').catch(() => null) : null;
  const shadeKit = stageKit && data.stage.occlusion ? await import('./project-tour-occlusion-20270118.js').catch(() => null) : null;
  const stage = tour.stage, overlay = tour.overlay;
  let inspector = null, model = null, disposed = false, free = false;
  let qaRoute = null; // QA only: a narrow-stage leader route to try (window.__caseTourRender.leaderRoute)
  let layout = null, layoutKey = '', keys = [], lastWheel = NaN, lastShadowSet = '', lines = null;
  // The source motion as the tour poses it (data.motion: its channel; the progress last sought, NaN
  // until the motion is loaded and sought).
  const motion = { channel: data.motion?.channel || null, progress: NaN, ready: false };
  // One weight per part (the G-buffer holds part ids up to 254).
  const weights = new Float32Array(256);
  const world = new THREE.Vector3(), ndc = new THREE.Vector3();
  // The FEA fields (steering: the shaft analysis' displacement and stress, drawn over the shaft in their beats). Loaded once.
  // skins: the analysed parts' own surfaces carrying the field (fix2/c, above); cleared: the parts a field beat
  // takes off the stage so they do not stand over the field (data: beat.field.clear).
  const field = { mesh: null, geometry: null, header: null, partIndex: null, failed: false, skins: [], skinStats: null, cleared: new Map(), fading: [], solid: [], state: { index: -1, sweep: 0, stress: 0, mix: 0 } };
  // navigator-20261215: field layers built but not yet drawn once (warmLayers, in beforeRender).
  const unwarmed = [];
  if (timeline.beats.some((beat) => beat.field) && data.field) {
    loadField(new URL(data.field.url, document.baseURI).href, data.field.axial).then((loaded) => {
      if (disposed) { loaded.geometry.dispose(); return; }
      field.geometry = loaded.geometry; field.header = loaded.header; field.partIndex = loaded.partIndex;
      director.invalidate();
    }).catch((error) => { field.failed = true; console.warn('[case-tour] FEA field unavailable; the beat shows the analysed part plain, without its legend or drafting.', error); });
  }
  // 2026-12-15 (steering's fatigue beat): a second field, the cross screws' stress, drawn on their own FE surface in
  // the shaft's frame (data.screwField), only in the beat that names it (beat.screwField). Loaded once; if it fails the
  // beat shows the screws plain, without its legend.
  const screws = { mesh: null, geometry: null, header: null, failed: false, part: null, state: { index: -1, sweep: 0, stress: 0, mix: 0 } };
  if (timeline.beats.some((beat) => beat.screwField) && data.screwField) {
    loadField(new URL(data.screwField.url, document.baseURI).href, data.screwField.axial).then((loaded) => {
      if (disposed) { loaded.geometry.dispose(); return; }
      screws.geometry = loaded.geometry; screws.header = loaded.header;
      director.invalidate();
    }).catch((error) => { screws.failed = true; console.warn('[case-tour] Screw field unavailable; the beat shows the screws plain, without its legend.', error); });
  }

  // ---- overlay layer ----
  overlay.replaceChildren();
  const drafting = svgNode('g', { class: 'tour-drafting' }, overlay);
  const leaderGroup = svgNode('g', { class: 'tour-leader' }, overlay);
  const leaderHalo = svgNode('path', { class: 'tour-leader-halo' }, leaderGroup);
  const leaderLine = svgNode('path', { class: 'tour-leader-line' }, leaderGroup);
  const leaderDot = svgNode('circle', { class: 'tour-leader-dot', r: '2.5' }, leaderGroup);
  leaderGroup.style.visibility = 'hidden';
  const pool = new Map();
  function element(key, name, className) {
    let node = pool.get(key);
    if (!node) { node = svgNode(name, { class: className }, drafting); if (name === 'text') node.setAttribute('text-anchor', 'middle'); pool.set(key, node); }
    node.dataset.used = '1';
    return node;
  }

  // machining-20261216: the TIG arc's light (arcLit), shared by the tour's own materials; strength 0 unless welding.
  const arcUniforms = { uTourArcWorld: { value: new THREE.Vector3() }, uTourArcColor: { value: new THREE.Color(1, 1, 1) }, uTourArcStrength: { value: 0 },
    uTourArcScale: { value: 1 }, uTourArcRadius: { value: 1 }, uTourArcReach: { value: 1 },
    // (steering-wow-20261221: the arc's two ends, the heat of the tungsten's point, the filler rod as a capsule, 0 none)
    uTourArcFoot: { value: new THREE.Vector3() }, uTourArcTop: { value: new THREE.Vector3() }, uTourArcHot: { value: 0 },
    uTourRodA: { value: new THREE.Vector3() }, uTourRodB: { value: new THREE.Vector3() }, uTourRodR: { value: 0 },
    // realism-20261217: the real arc (arcLit mode 1, the weld surface): its mode, the exposure's dip, the pool's light,
    // the arc's level for its glow (0 to 1), the tour's time (the pool's surface), and the weld field (each seam's
    // corner line, along, gap and down directions, the stations' ages, how far each seam is laid, the tint's table,
    // widths and timing)
    uTourArcMode: { value: 0 }, uTourArcDim: { value: 0 }, uTourArcLevel: { value: 0 }, uTourTime: { value: 0 },
    uTourPoolWorld: { value: new THREE.Vector3() }, uTourPoolColor: { value: new THREE.Color(1, 1, 1) }, uTourPoolStrength: { value: 0 }, uTourPoolShape: { value: new THREE.Vector2(1, 1) },
    ...weldUniformSet() };
  // (stage 2: a weld field per kind, each with its own set of the weld uniforms (steering: 'mount', the rack mount's
  // plates and bead; 'weld', the shaft's and its inserts' bead), so one weld's tint, glow and fill never show on the
  // other's parts where the two fields overlap (the mount beat's first 0.7 s, and the shaft's tint fading as the camera
  // leaves it). The 'mount' set is the shared one above, so a material asking for no kind gets the mount's, as before.
  // Not enumerable, so spreading the uniforms into a shader leaves it out.)
  Object.defineProperty(arcUniforms, 'weldSets', { value: { mount: arcUniforms, weld: { ...arcUniforms, ...weldUniformSet() } } });
  const weldPoint = new THREE.Vector3(), weldNormal = new THREE.Matrix3(), weldTurn = new THREE.Quaternion(), weldOne = new THREE.Vector3(1, 1, 1);
  function setWeldField(set, weld, world) {
    if (!weld) { set.uTourWeldOn.value = 0; set.uTourBeadCrawl.value = 1; set.uTourWeldOwn.value.set(0, 1, 0, 0); return; } // (process-20261222: and no piece's own finish or calmed teeth: they stayed on the shaft at frame 0)
    weld.seams.forEach((seam, k) => {
      set.uTourWeldA.value[k].fromArray(seam.from).applyMatrix4(world);
      weldPoint.fromArray(seam.to).applyMatrix4(world);
      set.uTourWeldT.value[k].copy(weldPoint).sub(set.uTourWeldA.value[k]).normalize();
      set.uTourWeldGap.value[k].fromArray(seam.gap).applyMatrix3(weldNormal).normalize();
      set.uTourWeldDown.value[k].fromArray(seam.down).applyMatrix3(weldNormal).normalize();
    });
    set.uTourWeldOn.value = weld.on;
    // (process-20261222: the pieces still apart: where they sit, seat { position, quaternion }, and their own finish, own [amount, shut, open])
    weldPoint.fromArray(weld.seat?.position || [0, 0, 0]); weldTurn.fromArray(weld.seat?.quaternion || [0, 0, 0, 1]);
    set.uTourWeldSeat.value.compose(weldPoint, weldTurn, weldOne).premultiply(world);
    set.uTourWeldOwn.value.set(...(weld.own || [0, 1, 0]), weld.spin || 0);
    set.uTourWeldFront.value.set(weld.front[0], weld.front[1]);
    set.uTourWeldAge.value.set(weld.ages);
    set.uTourWeldLut.value.set(weld.lut);
    // (stage 2: a ring's seams (steering's shaft) say so by a negative w, their span)
    set.uTourWeldShape.value.set(weld.width[0], weld.width[1], weld.length, weld.ring ? -weld.span : 1);
    if (weld.ring) set.uTourWeldRing.value.fromArray(weld.ring); else set.uTourWeldRing.value.set(...(weld.edges || [0, 0, 0]), 0);
    set.uTourWeldCool.value.set(weld.cool.glow, weld.cool.tint[0], weld.cool.tint[1], weld.cool.tint[2]);
    set.uTourBeadCrawl.value = weld.crawl ?? 1;
  }
  function ensureModel(nodes, manifest) {
    if (model && model.parts[0]?.object === nodes[0]) return;
    unsteady(); model?.dispose?.();
    if (fine && fine.state !== 'idle') Object.assign(fine, { state: 'idle', reader: null, uploads: [], parts: 0, k: null, t: null });
    cancelDeferred();
    // (merge round: a rig that asks (steering) has its own parts built after the tour's first frame: deferredWork)
    model = readModel(nodes, manifest, data, arcUniforms, { defer: Boolean(data.rig?.deferParts) });
    stubAssets();
    // (a new model takes the loaded parts over once its own are built, as files not live yet)
    if (assets) { assets.live.clear(); assets.lastT = null; }
    keys = []; layoutKey = ''; lastWheel = NaN; lastShadowSet = ''; motion.progress = NaN; lastPoseKey = ''; lastMotionKey = ''; pendingKeys = [];
    followTables.clear(); trackViews.clear(); explodes = null;
  }
  // ---- after the first frame (merge round, the coordinator: the tour's start no later than the live one's) ----
  // A deferring rig's work, done in slices of a few milliseconds in the browser's idle time (or every 16 ms where there is
  // no idle callback) once the first frame is drawn, mostly in the tour's short still look before its first move: its own
  // parts built (model.finish), then the camera keys of the beats that frame them (pendingKeys, left out of the first
  // layout), then its materials and their faded copies compiled one part at a time (as precompileParts did for the whole
  // scene at once before the first frame), then the machines' occlusion bakes (bakeParts also takes a few ms a drawn
  // frame). A pose past the first beat while any of it is left (a seek into the second chapter, its button clicked at
  // once, or a Design beat whose see-through copies are not compiled yet) waits for it: the tour's clock stalls
  // (tour.stall) and the last picture stays while the rest is done CATCH_UP_MS a frame, so no frame does it all at once
  // (at once it was 105-111 ms, 550-630 ms at a 4x slowed CPU). Played from the start, it is done long before the
  // first beat ends.
  // (compiling: the programs asked for and not linked yet. A program's first draw waits for its link (three's first use
  // reads its log), 100 ms and more on a cold shader cache, so the picture also waits until they are all ready; not more
  // than COMPILE_WAIT_MS after the last was asked for, so a lost context or a program that never says it is ready
  // cannot hold the tour.)
  let pendingKeys = [], deferredHandle = null, compileQueue = null, deferredContext = null, compiling = 0, compileAskedAt = 0;
  const COMPILE_WAIT_MS = 4000;
  const stillCompiling = () => compiling > 0 && performance.now() - compileAskedAt < COMPILE_WAIT_MS;
  const idleCall = typeof requestIdleCallback === 'function' ? (fn) => requestIdleCallback(fn, { timeout: 100 }) : (fn) => setTimeout(fn, 16);
  const idleCancel = typeof cancelIdleCallback === 'function' ? cancelIdleCallback : clearTimeout;
  // An arriving kit has many hidden meshes. Send their buffers in idle
  // slices through the same one-pixel target as the steering fine parts.
  // Drawing and seeking never wait for this optional queue.
  let uploadHandle = null, sender = null;
  function stopUploads() {
    if (uploadHandle !== null) idleCancel(uploadHandle);
    uploadHandle = null;
    sender?.dispose();
    sender = null;
  }
  async function warmHidden(owner, renderer) {
    const queue = [...new Set(owner.parts.filter(p => !p.object.visible).map(p => p.object.geometry))];
    if (!queue.length) return;
    const { createSender } = await import('./project-model-tour-steering-parts-20261221.js');
    if (disposed || model !== owner) return;
    function send(deadline) {
      uploadHandle = null;
      if (disposed || model !== owner || renderer.getContext().isContextLost()) return stopUploads();
      try {
        sender ??= createSender(THREE, renderer);
        if (sender.ready()) {
          const until = performance.now() + Math.min(2, deadline?.timeRemaining?.() ?? 2);
          do { sender.send(queue.shift()); } while (queue.length && performance.now() < until);
        }
      } catch { return stopUploads(); }
      if (queue.length) uploadHandle = idleCall(send);
      else stopUploads();
    }
    uploadHandle = idleCall(send);
  }
  function cancelDeferred() { stopUploads(); if (deferredHandle !== null) idleCancel(deferredHandle); deferredHandle = null; compileQueue = null; }
  // Optional CPU preparation for a later beat. Never gate playback on it:
  // a direct seek finishes the same job through the rig's synchronous path.
  let prepHandle = null;
  function prepareRig(deadline) {
    prepHandle = null;
    if (disposed || !model) return;
    const end = performance.now() + Math.min(3, deadline?.timeRemaining?.() ?? 3);
    do {
      if (data.rig.prepareStep()) return;
    } while (performance.now() < end);
    prepHandle = idleCall(prepareRig);
  }
  const framesRigParts = (camera) => Boolean(rigChannels) && (!data.rig.wheelFraming || Boolean(camera.at));
  const deferredLeft = () => Boolean(model) && (!model.built || pendingKeys.length > 0 || followsLeft() || lightLeft() || occlusionLeft() || (data.rig?.deferParts && ((data.rig.precompile && !model.compiled) || stillCompiling() || model.bakes.length > 0 || model.weldSwaps.length > 0)));
  function fillPendingKey() {
    const [index, beat] = pendingKeys.shift();
    keys[index] = beatKey(beat, layout.home, layout.width, layout.height, layout.zone);
  }
  // The compile queue: each part's own material(s), then a tour part's faded copy and a model part's see-through copies.
  // (a part with a welded look still to come: that look and its see-through copy, the ones it will be drawn with)
  // wow-20261221 (tour.seeThrough: [{ part, from }]): a part that turns see-through has its triangles put in order once, the
  // farthest from that view's eye first, so what lies inside it is drawn before the wall in front of it. In the file's own
  // order the inside came last and covered the wall: the part jumped to a cut-open look the moment it began to fade.
  function orderFaces({ part: name, from }, own = null) {
    const part = model.byName.get(name), geometry = own || part?.object.geometry, index = geometry?.index, position = geometry?.attributes.position;
    if (!index || geometry.groups.length > 1) return;
    part.object.updateWorldMatrix(true, false);
    const toEye = new THREE.Vector3(...from).applyQuaternion(WORLD_ROTATION).normalize(), e = part.object.matrixWorld.elements;
    const g = [0, 1, 2].map((c) => e[4 * c] * toEye.x + e[4 * c + 1] * toEye.y + e[4 * c + 2] * toEye.z), n = index.count / 3;
    const depth = new Float32Array(n), faces = index.array, sorted = new faces.constructor(faces.length);
    for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) { const v = faces[3 * i + c]; depth[i] += g[0] * position.getX(v) + g[1] * position.getY(v) + g[2] * position.getZ(v); }
    Uint32Array.from({ length: n }, (unused, i) => i).sort((a, b) => depth[a] - depth[b]).forEach((face, i) => { sorted[3 * i] = faces[3 * face]; sorted[3 * i + 1] = faces[3 * face + 1]; sorted[3 * i + 2] = faces[3 * face + 2]; });
    geometry.setIndex(new THREE.BufferAttribute(sorted, 1));
  }
  function clearCopy(part, own) {
    if (part.clearFade?.material !== own) part.clearFade = { material: own, fade: (Array.isArray(own) ? own : [own]).map(fadeMaterial) };
    return Array.isArray(own) ? part.clearFade.fade : part.clearFade.fade[0];
  }
  // The scanner wires fade 150 ms into playback. Their transparent program
  // must start linking with the opening view, before the later rig is built.
  function openingFades() {
    for (const spec of timeline.beats[0].clear || []) {
      if (spec.dissolve || (spec.out || spec.in)?.[0] > 1.5) continue;
      for (const name of spec.parts || []) {
        const part = model.byName.get(name);
        if (part && !part.spec && part.object.material) compileOne([part, clearCopy(part, part.object.material)]);
      }
    }
  }
  // Link the running chains and the first specimen marking when their
  // meshes are built. Both appear before the full camera queue is ready.
  function openingPart(part) {
    const own = part.object.material;
    compileOne([part, own]);
    if (!part.spec.instances) {
      part.baseMaterial = own;
      part.fadeMaterial = fadeMaterial(own);
      compileOne([part, part.fadeMaterial]);
    }
  }
  function queueCompiles() {
    for (const spec of data.seeThrough || []) orderFaces(spec);
    const queue = [], welded = new Map(model.weldSwaps.map(([part, , material]) => [part, material]));
    for (const part of model.parts) {
      const own = welded.get(part) ?? field.cleared.get(part)?.material ?? part.object.material;
      if (!own) continue;
      queue.push([part, own]);
      if (part.spec && !part.spec.material?.overlay && (!part.spec.instances || part.spec.fadeInstances)) {
        if (!part.baseMaterial) part.baseMaterial = own;
        if (!part.fadeMaterial) part.fadeMaterial = (part.spec.dissolve ? ditherMaterial : fadeMaterial)(part.baseMaterial);
        queue.push([part, part.fadeMaterial]);
      } else if (!part.spec) {
        queue.push([part, clearCopy(part, own)]);
        if (dissolved.has(part.name)) { const grain = grainOf(part, own); queue.push([part, Array.isArray(own) ? grain : grain[0]]); }
      }
    }
    if (data.rig.solidFade) for (const part of model.parts) if (!part.spec && part.object.material) { const mesh = depthOf(part); if (!queue.some(([, material]) => material === mesh.material)) queue.push([{ object: mesh }, mesh.material]); }
    return queue;
  }
  // In Three r185 compileAsync waits for linking, but uniforms and attributes
  // are still discovered on the first draw. A fading double-sided material
  // can have two programs. Warm one ready program per idle callback.
  const reflected = new WeakSet(), pendingPrograms = new Set();
  let reflectionHandle = null;
  function reflectOne() {
    reflectionHandle = null;
    if (disposed) return;
    const program = pendingPrograms.values().next().value;
    pendingPrograms.delete(program);
    // A navigation or a lost context can invalidate a program in the queue.
    try { if (program?.program && program.isReady?.()) program.getUniforms?.(); } catch { /* first draw retries */ }
    if (pendingPrograms.size) reflectionHandle = idleCall(reflectOne);
  }
  function compileLater(object, camera, scene) {
    const { renderer } = deferredContext;
    const ready = (renderer.compileAsync || renderer.compile).call(renderer, object, camera, scene);
    if (ready?.then && renderer.extensions?.has('KHR_parallel_shader_compile')) {
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      ready.then(() => {
        if (disposed) return;
        for (const material of materials) {
          if (!material) continue;
          renderer.properties?.get(material)?.programs?.forEach((program) => {
            if (!reflected.has(program)) { reflected.add(program); pendingPrograms.add(program); }
          });
        }
        if (pendingPrograms.size && reflectionHandle === null) reflectionHandle = idleCall(reflectOne);
      }, () => {});
    }
    return ready;
  }
  function askCompile(object, camera, scene) {
    const ready = compileLater(object, camera, scene);
    if (ready?.then) { compiling += 1; compileAskedAt = performance.now(); ready.then(() => { compiling -= 1; }, () => { compiling -= 1; }); }
  }
  function compileOne([part, material]) {
    const { scene, camera } = deferredContext, object = part.object, was = object.material;
    object.material = material;
    try { askCompile(object, camera, scene); } catch { /* left to the first draw */ } finally { object.material = was; }
  }
  const CATCH_UP_MS = 12;
  function deferredWork(deadline) {
    deferredHandle = null;
    if (disposed || !model || !deferredContext) return;
    const room = deadline?.timeRemaining ? deadline.timeRemaining() : 6;
    runDeferred(performance.now() + Math.max(1, Math.min(4, room)));
    if (deferredLeft()) deferredHandle = idleCall(deferredWork);
  }
  // The work in order until end (each step is a few milliseconds; at least one is done).
  function runDeferred(end) {
    do {
      if (!model.built) model.finish(end - performance.now(), openingPart);
      else if (pendingKeys.length && layout) fillPendingKey();
      else if (followsLeft()) fillFollows(end);
      else if (lightLeft() && !lightAsked) readyLight();
      else if (occlusionLeft()) readyOcclusion();
      else if (data.rig?.precompile && !model.compiled) {
        compileQueue ??= queueCompiles();
        if (compileQueue.length) compileOne(compileQueue.shift());
        if (!compileQueue.length) { model.compiled = true; compileQueue = null; counts.precompiled = (counts.precompiled || 0) + 1; }
      } else if (lightLeft() && !stillCompiling()) readyLight();
      else if (model.weldSwaps.length && !stillCompiling()) model.swapWelds();
      else if (data.rig?.deferParts && model.bakes.length) bakePart(model.byName.get(model.bakes[0].name), Math.max(1, end - performance.now()));
      else break;
    } while (performance.now() < end);
  }
  // Whether the picture at t waits for the rest: anything past the first beat, or a camera key it needs not made yet.
  function needsDeferred(t) {
    if (beatIndexAt(timeline, t) > 0) return true;
    if (!pendingKeys.length && !followsLeft()) return false;
    const { from, to } = cameraAt(timeline, t), beat = beatIndexAt(timeline, t);
    const wanted = [from, to, beat >= 0 ? timeline.keyOf[beat] : 0];
    // (wow-20261221: a moving view needs its path's keys, and the track of a point it follows)
    for (const track of wanted.map((key) => timeline.cameraTracks?.[key])) for (const entry of track?.keys || []) {
      if (entry.follow && !followTables.get(entry.follow)?.done) return true;
      wanted.push(entry.key);
    }
    return pendingKeys.some(([index]) => wanted.includes(index));
  }

  // ---- the model's parts, finely tessellated (wow-20261221; tour.fine: { url, module, at }) ----
  // Asked for when the first frame has been drawn; read, and sent to the GPU, a part at a time in idle slices. They go in
  // as the picture jumps or passes into another beat, while the parts are in the air (the opening), or while the published
  // ones are drawn anyway (at(t) null), and from the published shading over FINE_RAMP_MS, so no hold changes under the
  // eye. If the file is late or fails the published parts stay. at(t, timeline): null (the published meshes) or 0 to 1
  // (the fine ones, from the published shading to their own).
  const FINE_RAMP_MS = 800;
  const fine = data.fine ? { state: 'idle', reader: null, uploads: [], sender: null, parts: 0, k: null, beat: -1, t: null, since: 0 } : null;
  async function askFine() {
    fine.state = 'loading';
    try {
      fine.kit = await import(new URL(data.fine.module, import.meta.url).href);
      const bytes = await fine.kit.fetchSteeringParts(new URL(data.fine.url, document.baseURI).href, (fine.abort = new AbortController()).signal);
      if (disposed) return;
      fine.reader = fine.kit.readSteeringParts(bytes); fine.state = 'reading';
      idleCall(readFine);
    } catch (error) { fine.state = 'failed'; if (!disposed) console.warn('Model tour: no fine parts', error); }
  }
  function readFine() {
    if (disposed || !model || !fine.reader) return;
    if (deferredLeft()) { idleCall(readFine); return; } // (the tour's own parts first)
    if (fine.uploads.length) { fine.sender ??= fine.kit.createSender(THREE, deferredContext.renderer); if (fine.sender.ready()) fine.sender.send(fine.uploads.shift()); idleCall(readFine); return; }
    const next = fine.reader.next();
    if (next.done) {
      // (the field's skins are copies of the parts they colour: made again on the fine ones, not while they are shown)
      if (field.mesh && !field.mesh.visible) remakeSkins(); else if (field.mesh) { fine.reader = { next: () => ({ done: true }) }; idleCall(readFine); return; }
      fine.reader = null; fine.state = 'ready'; fine.sender?.dispose(); fine.sender = null; director.invalidate(); return;
    }
    const [name, own] = next.value, object = model.byName.get(name)?.object;
    if (object && (!data.fine.names || data.fine.names.includes(name)) && fine.kit.addSteeringPart(THREE, object, own)) {
      fine.parts += 1;
      for (const spec of data.seeThrough || []) if (spec.part === name) orderFaces(spec, object.userData.steering.fine);
      fine.uploads.push(object.userData.steering.fine);
    }
    idleCall(readFine);
  }
  function remakeSkins() {
    for (const skin of field.skins) { skin.mesh.removeFromParent(); skin.mesh.geometry.dispose(); skin.mesh.material.dispose(); }
    field.skins.length = 0; buildSkins(field.part);
    unwarmed.push(...field.skins.map((skin) => [skin.mesh, skin.part]));
  }
  function applyFine(renderer, state) {
    const beat = beatIndexAt(timeline, state.t), sought = fine.t === null || Math.abs(state.t - fine.t) > 0.25, now = performance.now();
    let k = state.ended ? null : data.fine.at(state.t, timeline);
    const passing = beat !== fine.beat || Boolean(explodeAt(timeline, state.t));
    fine.beat = beat; fine.t = state.t;
    if (fine.state === 'ready' && (k === null || sought || passing)) { fine.state = 'live'; fine.since = sought || !state.playing ? -Infinity : now; }
    if (fine.state !== 'live') return;
    if (sought || !state.playing) fine.since = -Infinity;
    if (k !== null && now - fine.since < FINE_RAMP_MS) k = Math.min(k, Math.round(8 * (now - fine.since) / FINE_RAMP_MS) / 8);
    if (k === fine.k) return;
    fine.k = k; fine.kit.steeringDetail(model, k, renderer, data.fine.names || null);
    counts.fine = (counts.fine || 0) + 1;
  }

  // ---- the tour's own models (wow-20261221; project-model-tour-assets-20261221.js, tour.assets) ----
  // Asked for when the first frame has been drawn, taken apart in idle slices after all the other deferred work. A file's
  // parts go live together, once its programs are linked and its buffers sent, and only while neither they nor the parts
  // they stand in for are on the stage, or as the picture jumps (a seek), so nothing changes in view. Until then, and for
  // good if the file fails, the beat shows what it had (a part's `replaces`: the parts it stands in for).
  // (wow-20261222) assets.sets lists the files that are on the stage together: all of a set's files or none, so a loaded
  // chuck never turns in a stand-in's headstock. A seek to a picture whose set is still on its way, or that needs one within
  // LOOK_AHEAD seconds, waits for it, no more than `wait` ms and once a set: its files go to the front of the queue and the
  // last picture stays, with the page's loading note (tour.stall). A paused picture takes its set when it comes.
  // (seven-tours-20261223) assets.between: a set that comes while the tour plays through beats that show it, with nothing it stands in for, goes
  // on the stage as the next beat begins; a chapter made of such beats would otherwise run to its end without it.
  const LOOK_AHEAD = 2;
  const assets = data.assets ? { asked: false, kit: null, live: new Set(), waited: new Set(), hidden: new Map(), handle: null, last: null, until: 0, lastT: null, frames: new Map(), rooms: [], wanted: [],
    sets: [...(data.assets.sets || []).map((set) => [...set]), ...Object.keys(data.assets.files).filter((id) => !data.assets.sets?.some((set) => set.includes(id))).map((id) => [id])] } : null;
  if (assets) for (const spec of data.assets.parts) {
    if (!data.assets.files[spec.file]) throw new Error(`Model tour: ${spec.name} is in no file (${spec.file}).`);
    const { scale = 1, turn = [0, 0, 0, 1], origin = [0, 0, 0] } = data.assets.files[spec.file];
    // (what is known before the file is: its name, place and the points that frame it)
    assets.frames.set(spec.name, { name: spec.name, group: spec.group || spec.name, spec, stub: true, samples: spec.frame || [], position: [0, 0, 0], quaternion: [0, 0, 0, 1], scale: [1, 1, 1],
      object: new THREE.Mesh(new THREE.BufferGeometry()), frame: new THREE.Matrix4().compose(new THREE.Vector3(...origin), new THREE.Quaternion(...turn), new THREE.Vector3(scale, scale, scale)) });
    for (const name of spec.replaces || []) assets.hidden.set(name, spec.file);
  }
  const stubAssets = () => { if (assets) for (const [name, stub] of assets.frames) { if (model.byName.has(name)) throw new Error(`Model tour: two parts called ${name}.`); stub.object.visible = false; model.byName.set(name, stub); } };
  // A loaded part's own point (its file's units) in the source at a pose.
  const assetPoint = new THREE.Vector3(), assetTurn = new THREE.Quaternion();
  function carryAsset(stub, pose, point) {
    const next = data.rig.transform(model.rig, pose, stub);
    assetPoint.fromArray(point).applyMatrix4(stub.frame);
    if (next.scale) assetPoint.set(assetPoint.x * next.scale[0], assetPoint.y * next.scale[1], assetPoint.z * next.scale[2]);
    return assetPoint.applyQuaternion(assetTurn.fromArray(next.quaternion)).toArray().map((v, c) => v + next.position[c]);
  }
  function askAssets() {
    assets.asked = true;
    import('./project-model-tour-assets-20261221.js').then(({ createAssets }) => {
      if (disposed) return;
      const { renderer } = deferredContext;
      assets.kit = createAssets({ spec: { ...data.assets, sets: assets.sets }, wanted: assets.wanted, renderer, due: () => { if (assets.handle === null && !disposed) assets.handle = idleCall(assetWork); },
        dress: (material, options) => dressedCopy(material, options, arcUniforms),
        veiled: (part) => (part.spec.dissolve ? ditherMaterial : fadeMaterial)(part.baseMaterial),
        compile(object, material) { const was = object.material; object.material = material; try { return compileLater(object, deferredContext.camera, deferredContext.scene); } finally { object.material = was; } },
        room(spec) { const strips = createLight(spec), target = strips.room(renderer); strips.dispose(); assets.rooms.push(target); return target.texture; } });
    }).catch((error) => { assets.failed = true; console.warn('[case-tour] The tour\'s models are unavailable; the beats keep the parts they had.', error); });
  }
  function assetWork(deadline) {
    assets.handle = null;
    if (disposed || !assets.kit) return;
    if (!deferredLeft()) {
      const end = performance.now() + Math.max(1, Math.min(3, deadline?.timeRemaining ? deadline.timeRemaining() : 4));
      while (assets.kit.step() && performance.now() < end);
    }
    if (assets.kit.busy) assets.handle = idleCall(assetWork);
    else if (!lastState?.playing) director.invalidate();
  }
  const fileOf = (id) => assets.kit?.files.get(id), isLive = (set) => assets.live.has(set[0]);
  // The sets the picture at t needs and does not have yet (one with a failed file is not coming).
  function missingSets(t) {
    const missing = new Set(), coming = assets.sets.filter((set) => !isLive(set) && !set.some((id) => fileOf(id)?.state === 'failed'));
    if (!coming.length) return missing;
    const pose = poseOf(wheelAt(timeline, t), t);
    for (const stub of assets.frames.values()) {
      const set = coming.find((item) => item.includes(stub.spec.file));
      if (set && !missing.has(set) && data.rig.transform(model.rig, pose, stub)?.visible) missing.add(set);
    }
    return missing;
  }
  function goLive(id) {
    assets.live.add(id);
    for (const kit of assets.kit.kits) if (kit.spec.file === id) attachKit(kit);
  }
  function attachKit(kit) {
    const parent = model.parts[0].object.parent;
    if (model.parts.length + kit.parts.length > 253) throw new Error('Model tour: more parts than the veil can tell apart (254).');
    const id = model.parts.length;
    kit.parts.forEach((part, k) => {
      part.index = model.parts.length; part.id = id; model.parts.push(part); parent.add(part.object); weights[part.index] = 0;
      if (!k) model.byName.set(part.name, part);
      if (part.spec.unlined) model.unlined.push(part.object);
      if (!drawnOnce.has(part.object.material)) { drawnOnce.add(part.object.material); firstDraws.push(part); }
    });
  }
  // (steering-wow-20261221, the fix round) A program's first draw is where the driver finishes making it, about 6 ms each: the
  // mill's close parts, five new programs in one frame, held that frame up for 28 ms and more. So a kit's materials are drawn once
  // each while their parts are still off the stage, one in every fourth drawn frame, shrunk to a point (no pixel is touched).
  const drawnOnce = new WeakSet(), firstDraws = [];
  let firstDraw = null, firstDrawWait = 0;
  function drawFirst() {
    if (!firstDraws.length || (firstDrawWait = (firstDrawWait + 1) % 4)) return;
    const part = firstDraws.shift();
    if (part.object.visible) return; // (on the stage already: drawn as it is)
    firstDraw = { object: part.object, culled: part.object.frustumCulled, matrix: part.object.matrix.clone() };
    part.object.visible = true; part.object.frustumCulled = false; part.object.matrix.makeScale(0, 0, 0); part.object.matrixWorldNeedsUpdate = true;
    counts.firstDraws = (counts.firstDraws || 0) + 1;
  }
  function firstDrawn() {
    if (!firstDraw) return;
    const { object, culled, matrix } = firstDraw;
    object.visible = false; object.frustumCulled = culled; object.matrix.copy(matrix); object.matrixWorldNeedsUpdate = true;
    firstDraw = null;
  }
  // Before a frame at t: which files may go live now, and whether to wait. True: keep the last picture.
  function readyAssets(state) {
    if (assets.failed) return false;
    const jumped = assets.lastT === null || state.t < assets.lastT || state.t - assets.lastT > 0.25, waiting = assets.until > 0 && state.t === assets.lastT;
    const stepped = Boolean(data.assets.between) && assets.lastT !== null && beatIndexAt(timeline, assets.lastT) !== beatIndexAt(timeline, state.t);
    assets.lastT = state.t;
    const now = missingSets(state.t), ahead = jumped || waiting ? missingSets(Math.min(state.t + LOOK_AHEAD, timeline.duration)) : now;
    // (a visitor who has asked for less motion gets the files when a step that shows them is first chosen)
    if (!assets.asked) { if (!state.still || !(now.size || ahead.size)) return false; askAssets(); }
    for (const set of assets.sets) {
      if (isLive(set) || !set.every((id) => fileOf(id)?.state === 'ready')) continue;
      const onStage = now.has(set) || [...assets.hidden].some(([name, from]) => set.includes(from) && model.byName.get(name)?.object.visible);
      if (onStage && !jumped && !waiting && !stepped && state.playing) continue;
      set.forEach(goLive);
      if (!jumped && !waiting) break; // (one set a frame)
    }
    const missing = [...new Set([...now, ...ahead])].filter((set) => !isLive(set));
    if (!missing.length || state.ended) { assets.until = 0; return false; }
    if (jumped && !waiting) {
      assets.until = missing.some((set) => !assets.waited.has(set)) ? performance.now() + (data.assets.wait ?? 1500) : 0;
      for (const set of missing) assets.waited.add(set);
      assets.wanted.splice(0, Infinity, ...missing.flat()); assets.kit?.prefer();
    }
    if (!assets.until) return false;
    if (performance.now() > assets.until) { assets.until = 0; return false; }
    const end = performance.now() + CATCH_UP_MS;
    while (assets.kit?.step() && performance.now() < end);
    return true;
  }

  // ---- pose ----
  // The rig's pose for a value of the primary channel (steering: the wheel, degrees), and where it
  // carries a part's source point. A tour without a rig keeps every part at its source transform.
  // A rig that lists channels (vineRobot v2: explode, cage, swap, grow) also gets their values at t.
  const rigChannels = data.rig?.channels || null;
  const channelsAt = (t) => Object.fromEntries(rigChannels.map((name) => [name, channelAt(timeline, t, name)]));
  // Whether any of the rig's channels is away from rest at t (steering's Fabrication beats).
  const channelsActive = (t) => Boolean(rigChannels) && rigChannels.some((name) => channelAt(timeline, t, name) !== 0);
  // A tour part the pose fades (steering's stock, tools and beads, 2026-12-15): its own see-through, veiled copy of
  // its material while 0 < opacity < 1, drawn after the opaque parts and left out of the veil's G-buffer.
  let partFading = [];
  function fadePart(part, opacity) {
    const object = part.object;
    if (!part.baseMaterial) part.baseMaterial = object.material;
    part.clearness = opacity; // (the pose's; `posed` is whether the pose shows it)
    if (!(opacity < 1)) {
      if (object.material !== part.baseMaterial) { object.material = part.baseMaterial; object.renderOrder = filmIn(part.baseMaterial) ? FILM_RENDER_ORDER : 0; }
      return;
    }
    // (seat-tour-20261224: a part of the model itself fades with the copy that was compiled ahead for its clear windows; it hides
    // what lies behind it as its own part does, so a belt does not come through the pad on it)
    if (!part.fadeMaterial && !part.spec && part.clearFade?.material === part.baseMaterial && !Array.isArray(part.baseMaterial)) { part.fadeMaterial = part.clearFade.fade[0]; part.fadeMaterial.depthWrite = true; }
    if (!part.fadeMaterial) part.fadeMaterial = (part.spec?.dissolve ? ditherMaterial : fadeMaterial)(part.baseMaterial);
    // (realism-20261217: a part that asks comes and goes as a dither of itself, opaque, in its own place in the draw)
    if (part.spec?.dissolve) { part.fadeMaterial.userData.tourDither.value = Math.max(0, opacity); object.material = part.fadeMaterial; return; }
    part.fadeMaterial.opacity = Math.max(0, opacity);
    object.material = part.fadeMaterial; object.renderOrder = filmOf(part.baseMaterial) ? FILM_RENDER_ORDER : 3;
    partFading.push(part);
  }
  // (machining-20261216: and the time, whether the picture is a reduced-motion still, and the channels at any time:
  // steering's chips are a function of the tour's time and of the channels when each was thrown)
  const rigPoseOf = (value, t = 0, still = false) => (model.rig ? data.rig.pose(model.rig, rigChannels ? { wheel: value, channels: channelsAt(t), t, still, channelsAt, ...(assets ? { assets: assets.live } : {}) } : { wheel: value }) : { wheel: 0 });
  // (wow-20261221: and how far the tour's explode groups have moved their parts then, on top of the rig's own pose;
  // and which of its own models' files are in, `assets`, for a place that differs with them)
  const poseOf = !timeline.explode && !assets ? rigPoseOf : (value, t = 0, still = false) => Object.assign(rigPoseOf(value, t, still), timeline.explode ? { exploded: explodeAt(timeline, t) } : {}, assets ? { assets: assets.live } : {});
  const carry = (pose, group, point, name) => {
    const stub = assets?.frames.get(name), at = stub ? carryAsset(stub, pose, point) : model.rig ? data.rig.carry(model.rig, pose, group, point, name) : point;
    const moved = pose.exploded && explodeOffset(pose.exploded, name, group);
    return moved ? at.map((v, c) => v + moved[c]) : at;
  };
  // The model's parts in an explode group (their places are written every pose, so none stays where an earlier seek left it).
  let explodes = null;
  const inExplode = (part) => {
    if (!timeline.explode) return false;
    if (!explodes) { explodes = new Set(); for (const { members } of Object.values(timeline.explode.groups)) for (const { parts } of members) for (const name of parts) explodes.add(name); }
    return explodes.has(part.name) || explodes.has(part.group);
  };
  let lastPoseKey = '', lastMotionKey = '';
  const fadeFocus = new THREE.Vector3();
  // realism-20261217: a part's deferred bake (steering's machines' occlusion): for about ms (Infinity: to the end); the
  // attribute it writes (tourShop) sent again when it is done.
  // A part shown before its slices are done (a seek into a making beat just after the tour is ready) gets what is left
  // of FIRST_BAKE_MS a frame, shared by every part shown that frame, and goes to the head of the queue; the rest is
  // done BAKE_SHOWN_MS a frame after, drawing until it is done. (Was all at once: 170-180 ms at a 4x slowed CPU.)
  const FIRST_BAKE_MS = 10, BAKE_SHOWN_MS = 8;
  let firstBakeEnd = 0;
  const shownUnbaked = () => model.bakes.some((entry) => model.byName.get(entry.name)?.object?.visible);
  function bakePart(part, ms) {
    const entry = part.bake;
    if (!entry || !entry.bake(ms)) return false;
    if (entry.geometry.attributes.tourShop) entry.geometry.attributes.tourShop.needsUpdate = true;
    part.bake = null; model.bakes.splice(model.bakes.indexOf(entry), 1);
    return true;
  }
  function bakeParts(ms) {
    const end = performance.now() + ms;
    while (model.bakes.length && performance.now() < end) bakePart(model.byName.get(model.bakes[0].name), end - performance.now());
  }
  // seven-tours-20261223: a part of the model whose own points follow the pose (the scanner's belt and cables; screws that are one mesh and
  // turn in one by one). rig.reshape[name]: { changed(pose), write(pose, position, rest, normal) }. `changed` is what its shape depends on;
  // `write` puts its points for the pose into `position` (`rest`: the model's own points, normals and index), and gives false where the part
  // is as the model has it (the model's own points and normals come back, to the bit), 'normals' where it wrote those too; else they are worked out.
  function reshapePart(part, shape, pose) {
    const signature = shape.changed(pose), { geometry } = part.object;
    if (signature === part.signature) return;
    part.signature = signature;
    const own = part.reshaped ??= { rest: { position: geometry.attributes.position.array, normal: geometry.attributes.normal.array, index: geometry.index.array }, as: '', sphere: geometry.boundingSphere?.clone(), box: geometry.boundingBox?.clone() };
    const { position, normal } = geometry.attributes;
    // (numbers of its own to write in: two parts whose normals are alike share one array in a package's file, left and right bolts for one)
    if (!own.as) { own.as = 'rest'; position.array = position.array.slice(); normal.array = normal.array.slice(); }
    const wrote = shape.write(pose, position.array, own.rest, normal.array);
    if (wrote === false) {
      if (own.as === 'rest') return;
      own.as = 'rest'; position.array.set(own.rest.position); normal.array.set(own.rest.normal); normal.needsUpdate = true;
    } else { own.as = signature; if (wrote === 'normals') normal.needsUpdate = true; else tourVertexNormals(geometry); }
    position.needsUpdate = true;
    tourBounds(geometry);
  }
  function applyPose(renderer, value, t = 0, still = false) {
    const wheel = value * Math.PI / 180;
    firstBakeEnd = performance.now() + FIRST_BAKE_MS;
    const pose = poseOf(value, t, still);
    partFading = [];
    if (model.rig) for (const part of model.parts) {
      const explodable = inExplode(part), next = data.rig.transform(model.rig, pose, part) || (explodable ? { position: part.position, quaternion: part.quaternion } : null);
      if (!next) continue;
      const object = part.object;
      // (steering-wow-20261221, the fix round: a part that is away, and was when this last ran, has nothing to set: with the kits
      // most of the tour's own parts are, at any time)
      const away = next.visible === false;
      if (away && part.away && !object.visible) continue;
      part.away = away;
      object.position.fromArray(next.position); object.quaternion.fromArray(next.quaternion);
      const moved = explodable && explodeOffset(pose.exploded, part.name, part.group);
      if (moved) { object.position.x += moved[0]; object.position.y += moved[1]; object.position.z += moved[2]; }
      // (machining-20261216: a pose may scale a tour part: steering's arc, glow and pool grow and shrink with the arc)
      object.scale.fromArray(next.scale || part.scale);
      object.updateMatrix();
      if (next.visible !== undefined) object.visible = next.visible;
      if (assets) {
        // (a loaded part's mesh: its place, then its file's units and its own node, moved as the tour says)
        if (part.kit) {
          if (part.spec.nodes && part.kit.posed !== pose) { part.kit.posed = pose; part.kit.set(part.spec.nodes(pose.channels || {}, pose)); }
          object.matrix.multiply(part.local);
          if (!part.shown) object.visible = false;
        } else if (part.spec && assets.live.has(assets.hidden.get(part.name))) object.visible = false;
      }
      part.posed = next.visible === undefined ? undefined : object.visible; // (aura-20261223: what the pose says, for a part that stops being cleared)
      if (part.bake && object.visible && !bakePart(part, Math.max(0, firstBakeEnd - performance.now())) && part.bake) {
        model.bakes.splice(model.bakes.indexOf(part.bake), 1); model.bakes.unshift(part.bake);
      }
      // (seat-tour-20261224: and the model's own parts, for a rig that says so, `fades`: the seat's pads, trim and belts; vine-spool, 2026-12-24:
      // and a see-through wall of the package's own, which a rig may make clearer than it is made)
      if ((part.spec || data.rig.fades || filmOf(part.baseMaterial || object.material)) && (next.opacity !== undefined || part.fadeMaterial)) fadePart(part, object.visible ? next.opacity ?? 1 : 1);
      // machining-20261216: a machine part's fade (its focus and range in source units, its presence).
      const fade = part.baseMaterial?.userData.tourFade || object.material?.userData?.tourFade;
      if (fade && next.fade && object.visible) {
        object.parent.updateWorldMatrix(true, false);
        const scale = object.parent.matrixWorld.getMaxScaleOnAxis();
        fade.uTourFocus.value.copy(fadeFocus.fromArray(next.fade.focus).applyMatrix4(object.parent.matrixWorld));
        fade.uTourRange.value.set(next.fade.near * scale, next.fade.far * scale);
        fade.uTourPresence.value = next.fade.presence ?? 1;
      }
      // machining-20261216: copies of one mesh placed by the pose (steering's chips), rebuilt when their state changes.
      if (part.spec?.instances && object.visible) {
        const signature = part.spec.changed(pose);
        if (signature !== part.signature) {
          part.signature = signature;
          object.count = part.spec.instancesAt(pose, object.instanceMatrix.array, object.instanceColor?.array);
          object.instanceMatrix.needsUpdate = true;
          if (object.instanceColor) object.instanceColor.needsUpdate = true;
        }
      }
      // A tour part whose surface follows the pose (a body everting): rebuilt only when its state changes.
      // (machining-20261216: and a part painted per pose, steering's heat tint and the arc's light; a part's heat, its
      // beads' and the filler rod's, is written with its surface)
      const spec = part.spec;
      if ((spec?.positions || spec?.paint) && object.visible) {
        const signature = spec.changed(pose);
        if (signature !== part.signature) {
          part.signature = signature;
          const attributes = object.geometry.attributes;
          if (spec.positions) {
            spec.positions(pose, attributes.position.array, attributes);
            // (steering-wow-20261221, the fix round, perf: `shape`, what its points depend on: the same as last time, they are the same points, and
            // their normals and bounds are kept; steering's beads while they only cool)
            const shape = spec.shape ? spec.shape(pose) : null, moved = shape === null || shape !== part.shape;
            part.shape = shape;
            if (moved) attributes.position.needsUpdate = true;
            if (attributes.tourHeat) attributes.tourHeat.needsUpdate = true;
            if (attributes.tourCut) attributes.tourCut.needsUpdate = true;
            if (attributes.tourBead) attributes.tourBead.needsUpdate = true;
            if (spec.colorsMove && attributes.color) attributes.color.needsUpdate = true;
            if (moved) tourVertexNormals(object.geometry);
            // (last look round: and a rig's own normals over them where it knows the surface better, steering's beads'
            // toes taking their parts' faces' normals)
            if (moved && spec.normals) { spec.normals(attributes.normal.array); attributes.normal.needsUpdate = true; }
            // 2026-12-15: and its bounds (culling and picking read them; they were the surface's first state).
            // (steering-wow-20261221, perf: worked on the typed array, tourBounds)
            if (moved) tourBounds(object.geometry);
          }
          if (spec.paint) { spec.paint(pose, attributes); attributes.color.needsUpdate = true; }
        }
      }
      if (!spec && object.visible && data.rig.reshape?.[part.name]) reshapePart(part, data.rig.reshape[part.name], pose);
    }
    for (const look of model.stockLooks) if (look.stock.settle) settleStock(look, look.stock.settle(pose.channels || {}));
    // machining-20261216: the TIG arc's light (steering's weld beats): its place carried into the world with the
    // model, its strength (0 when the torch is not welding), colour and reach in millimetres.
    const arc = pose.arc;
    if (arc && model.parts[0]) {
      const parent = model.parts[0].object.parent;
      parent.updateWorldMatrix(true, false);
      arcUniforms.uTourArcWorld.value.fromArray(arc.position).applyMatrix4(parent.matrixWorld);
      arcUniforms.uTourArcScale.value = 1 / (parent.matrixWorld.getMaxScaleOnAxis() * arc.unit);
      arcUniforms.uTourArcStrength.value = arc.strength;
      arcUniforms.uTourArcColor.value.fromArray(arc.color);
      arcUniforms.uTourArcRadius.value = arc.radius; arcUniforms.uTourArcReach.value = arc.reach;
    } else arcUniforms.uTourArcStrength.value = 0;
    // (steering-wow-20261221: the arc's ends and the tungsten's heat, kept a moment after the arc, pose.arcEnds; the rod's shadow and mirror image)
    const ends = pose.arcEnds || null;
    arcUniforms.uTourArcHot.value = ends?.hot ?? 0;
    arcUniforms.uTourRodR.value = arc && ends?.rod ? ends.rod.radius : 0;
    if (ends && model.parts[0]) {
      const world = model.parts[0].object.parent.matrixWorld;
      arcUniforms.uTourArcFoot.value.fromArray(ends.foot).applyMatrix4(world); arcUniforms.uTourArcTop.value.fromArray(ends.top).applyMatrix4(world);
      if (ends.rod) { arcUniforms.uTourRodA.value.fromArray(ends.rod.a).applyMatrix4(world); arcUniforms.uTourRodB.value.fromArray(ends.rod.b).applyMatrix4(world); }
      if (!arc) arcUniforms.uTourArcScale.value = 1 / (world.getMaxScaleOnAxis() * ends.unit);
    }
    // realism-20261217: the real arc and the weld field (steering's mount weld), carried into the world the same way
    const weld = pose.weldField;
    // (stage 2: every field on, each to its own kind's set; a pose with one field (pose.weldField) as before)
    const fields = pose.weldFields || (weld ? [weld] : []);
    arcUniforms.uTourArcLevel.value = arc?.level ?? 0;
    arcUniforms.uTourTime.value = still ? 0 : t;
    arcUniforms.uTourPoolStrength.value = 0;
    if (weld && model.parts[0]) {
      const parent = model.parts[0].object.parent;
      parent.updateWorldMatrix(true, false);
      const world = parent.matrixWorld, scale = world.getMaxScaleOnAxis();
      weldNormal.setFromMatrix4(world);
      arcUniforms.uTourArcMode.value = 1;
      arcUniforms.uTourArcDim.value = pose.arcDim || 0;
      if (!arc) arcUniforms.uTourArcScale.value = 1 / (scale * weld.unit);
      for (const [kind, set] of Object.entries(arcUniforms.weldSets)) setWeldField(set, fields.find((field) => (field.kind === 'weld' ? 'weld' : 'mount') === kind), world);
      // (the fix round: the rig's own pool light, which outlasts the arc, where it gives one)
      const poolLight = ends?.pool || arc?.pool;
      if (poolLight) {
        arcUniforms.uTourPoolWorld.value.fromArray(poolLight.position).applyMatrix4(world);
        arcUniforms.uTourPoolColor.value.fromArray(poolLight.color);
        arcUniforms.uTourPoolStrength.value = poolLight.strength;
        arcUniforms.uTourPoolShape.value.set(poolLight.radius, poolLight.reach);
      }
    } else { arcUniforms.uTourArcMode.value = 0; arcUniforms.uTourArcDim.value = 0; for (const set of Object.values(arcUniforms.weldSets)) setWeldField(set, null); }
    lastMotionKey = pose.motionKey || '';
    const poseKey = (pose.key || '') + (pose.exploded ? `|${pose.exploded.key}` : '') + (assets?.live.size ? `|${assets.live.size}` : '');
    if ((wheel !== lastWheel || poseKey !== lastPoseKey) && renderer.shadowMap) renderer.shadowMap.needsUpdate = true;
    lastWheel = wheel; lastPoseKey = poseKey;
    return pose;
  }
  // A part's framing samples at a pose (a tour part whose surface follows the pose: its surface then).
  function samplesAt(part, pose) {
    if (!part.spec?.positions) return part.samples;
    const array = part.spec.positions(pose, new Float32Array(part.spec.vertices * 3)), samples = [];
    const step = Math.max(1, Math.floor(part.spec.vertices / 240));
    for (let i = 0; i < part.spec.vertices; i += step) samples.push([array[3 * i], array[3 * i + 1], array[3 * i + 2]]);
    return samples;
  }
  // The model's own source motion (vineRobot: the vine's growth), at its channel's value, sought in
  // this frame (studio-inspector.js seekMotion). Until the motion has loaded it stays at its first pose.
  function applyMotion(state) {
    if (!motion.channel || !inspector?.seekMotion) return;
    const value = state.ended ? 0 : channelAt(timeline, state.t, motion.channel);
    if (inspector.seekMotion(value)) motion.progress = value;
  }

  // ---- camera keys ----
  function basis(z, upHint) {
    const x = new THREE.Vector3().crossVectors(upHint, z).normalize();
    const y = new THREE.Vector3().crossVectors(z, x);
    return { x, y };
  }
  function homeKey(sourceView, width, height, fit) {
    const position = new THREE.Vector3().fromArray(sourceView.position), target = new THREE.Vector3().fromArray(sourceView.target), up = new THREE.Vector3().fromArray(sourceView.up);
    const z = position.clone().sub(target), dist = z.length(); z.normalize();
    const { x, y } = basis(z, up);
    const viewHeight0 = sourceView.frameWidth / Math.min(width / height, sourceView.frameAspect);
    const k = height / viewHeight0;
    const p0x = (width / 2 - fit.tx) / fit.s, p0y = (height / 2 - fit.ty) / fit.s;
    const shift = x.clone().multiplyScalar((p0x - width / 2) / k).addScaledVector(y, (height / 2 - p0y) / k);
    return { home: true, z, up, target: target.clone().add(shift), position: position.clone().add(shift), dist, viewHeight: fit.s === 1 ? viewHeight0 : viewHeight0 / fit.s, x, y };
  }
  // World points that a beat must keep in frame (its parts over its wheel range, plus overlays, plus
  // source points the tour lists: vineRobot's grown vine, which the loaded geometry does not hold).
  function fitPoints(beat, add) {
    const spec = beat.camera, names = spec.fit === 'all' ? null : new Set(spec.fit);
    // steering (2026-12-15) declares channels for its second chapter only (rig.wheelFraming): its Design beats keep
    // the wheel-angle framing below; a beat that lists its times (camera.at) is framed as posed then.
    if (rigChannels && (!data.rig.wheelFraming || spec.at)) {
      // A rig with channels (vineRobot v2): the parts as posed at the beat's hold (or the times it lists,
      // seconds into the beat); a part the pose hides is not framed.
      for (const time of spec.at || [beat.hold]) {
        const pose = poseOf(wheelAt(timeline, beat.start + time), beat.start + time);
        // (wow-20261221: a loaded part is framed by the points its spec gives, spec.frame, whether its file is in or not)
        for (const part of assets ? [...model.parts.filter((part) => !part.kit), ...[...assets.frames.values()].filter((stub) => names?.has(stub.name) || names?.has(stub.group))] : model.parts) {
          if (data.rig.unframed?.includes(part.name) || (names && !names.has(part.group) && !names.has(part.name))) continue;
          if (data.rig.transform(model.rig, pose, part)?.visible === false) continue;
          for (const sample of samplesAt(part, pose)) add(carry(pose, part.group, sample, part.name));
        }
      }
    } else {
      const angles = beat.pose.length ? [...new Set([0, ...beat.pose.map(([, deg]) => deg)])] : [0];
      for (const degrees of angles) {
        const pose = poseOf(degrees);
        for (const part of model.parts) {
          // (a tour part is framed only where a beat lists its times: steering's chapter parts are hidden here)
          if (part.spec || data.rig.unframed?.includes(part.name) || (names && !names.has(part.group) && !names.has(part.name))) continue;
          for (const sample of part.samples) add(carry(pose, part.group, sample));
        }
      }
    }
    if (spec.extra && data.fit?.[spec.extra]) for (const point of data.fit[spec.extra](model.rig)) add(point);
    for (const point of spec.points || []) add(point);
  }
  // Accumulate in sample order, reusing one vector. A camera fit on the
  // aircraft used to allocate and retain tens of thousands of world points.
  function frameBounds(beat, x, y, z, narrow) {
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity, w = 0, count = 0;
    const include = (point) => {
      const u = point.dot(x), v = point.dot(y);
      u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v);
      w += point.dot(z); count++;
    };
    if (beat.camera.aim) {
      for (const point of aimPoints(beat, x, y, narrow)) include(point);
    } else {
      const temp = new THREE.Vector3();
      fitPoints(beat, (source) => include(temp.fromArray(source).applyQuaternion(WORLD_ROTATION)));
    }
    return count ? { u0, u1, v0, v1, w: w / count } : null;
  }
  // A beat's key. On wide stages the caption holds one place for every beat (navigator-20261215: the stage's left
  // gutter, a fixed height; it moved with each beat's composition before), and the model is centred in the stage
  // to its right (after the gap), at the size its height allows. A beat with a plot panel
  // (the ripple beat) puts the panel between the words and the model on wide stages, and in the
  // stage's left part on narrow ones (the model then takes the right part).
  // The panel's width on wide stages: the ripple plots' column (steering), or the figures' (wider,
  // so a published figure keeps some of its detail).
  const panelWidth = (width, kind) => kind === 'figures' ? Math.round(Math.max(280, Math.min(400, width * 0.27)))
    : Math.round(Math.max(250, Math.min(340, width * 0.22)));
  // The most room between the words' gap and the model on a wide stage, as a share of the stage's height.
  const CAPTION_REACH = 0.16;
  function beatKey(beat, home, width, height, zone) {
    const spec = beat.camera;
    const z = spec.dir === 'source' ? home.z.clone() : toWorld(spec.dir).normalize();
    // A beat may roll the view (camera.up, a source direction: steering's shafts lie level in their making beats).
    const { x, y } = spec.dir === 'source' ? { x: home.x.clone(), y: home.y.clone() } : basis(z, spec.up ? toWorld(spec.up).normalize() : WORLD_UP);
    // (wow-20261221: or on a point, `span` across: camera.aim; a view with nothing to frame has no key)
    const box = frameBounds(beat, x, y, z, !zone.caption);
    if (!box) return null;
    // (realism-20261217: a beat may frame tighter on a narrow stage, camera.phoneMargin: steering's rack-mount weld)
    const margin = (spec.phoneMargin && !zone.caption ? spec.phoneMargin : spec.margin) || 1.08, eu = box.u1 - box.u0, ev = box.v1 - box.v0;
    let k, cx, zy = zone.y + zone.height / 2, captionX = null, panel = null;
    // (toolkit-20261223: a figure or a chart of the tour's further tools takes its own room: { w, panel, rest };
    // scanner-live-20261224: right: true, on a wide stage it stands at the model's right, not between the words and the model)
    const given = (spec.panel && tools?.room(beat, zone, width, height)) || null;
    if (spec.full) {
      // (wow-20261221: a view no words stand in front of may use the whole stage: camera.full)
      const side = zone.caption ? zone.gutter : zone.x;
      k = Math.min(zone.height / (ev * margin), (width - 2 * side) / (eu * margin));
      cx = width / 2;
      if (zone.caption) captionX = zone.captionX;
    } else if (zone.caption) {
      const P = given ? given.w : spec.panel ? panelWidth(width, spec.panel) : 0, G = P ? zone.gap : 0;
      const available = width - zone.captionX - zone.gutter - zone.caption - zone.gap - P - G;
      // (slim, slimSpan: how much further right in px, and how much more across as a share, a stage of 1024 px shows a view; none at 1280)
      const slim = Math.max(0, Math.min(1, (1280 - width) / 256));
      k = Math.min(zone.height / (ev * margin), available / (eu * margin)) / (1 + (spec.slimSpan || 0) * slim);
      captionX = zone.captionX;
      if (given) panel = given.panel;
      else if (spec.panel) {
        // One column: the surface above, the trace below (figures: stacked in the column).
        const x = Math.round(captionX + zone.caption + zone.gap), y = Math.round(zone.y), h = Math.round(zone.height), top = Math.round(h * 0.56);
        panel = { kind: spec.panel, x, y, w: P, h, surface: { x, y, w: P, h: top }, trace: { x, y: y + top + 6, w: P, h: h - top - 6 } };
      }
      const aside = given?.right ? P + G : 0, left = captionX + zone.caption + zone.gap + P + G - aside;
      // (2026-12-17) beside the words, not in the middle of whatever is left: a narrow model on a wide stage stood far
      // from its caption.
      const near = left + CAPTION_REACH * zone.height + eu * k / 2; // a slim model comes back toward the stage's centre, by at most 0.12 of its height
      cx = Math.min((left + width - zone.gutter - aside) / 2, Math.max(near, Math.min((width - aside) / 2, near + 0.12 * zone.height)));
      if (spec.slim) cx += spec.slim * slim;
    } else {
      let mz = zone;
      if (given) { panel = given.panel; mz = given.rest; }
      else if (spec.panel === 'figures') {
        // The figures stacked at the left, the model at the right, the stage's whole height.
        const P = Math.round(zone.width * 0.55);
        panel = { kind: spec.panel, x: Math.round(zone.x), y: Math.round(zone.y), w: P, h: Math.round(zone.height) };
        mz = { x: zone.x + P + 8, y: zone.y, width: zone.width - P - 8, height: zone.height };
      } else if (spec.panel) {
        // The surface at the upper left, the model at the upper right, the trace across the stage below.
        const P = Math.round(zone.width * 0.57), top = Math.round(zone.height * 0.56);
        const x = Math.round(zone.x), y = Math.round(zone.y), w = Math.round(zone.width), h = Math.round(zone.height);
        panel = { kind: spec.panel, x, y, w, h, surface: { x, y, w: P, h: top }, trace: { x, y: y + top + 6, w, h: h - top - 6 } };
        mz = { x: zone.x + P + 8, y: zone.y, width: zone.width - P - 8, height: top };
      }
      // fix2/c (VV-9): a field beat whose model fills a narrow stage keeps a band at the stage's top for its legend
      // and load label (camera.legendBand), so they stand clear of the model rather than over it.
      // 2026-12-15 (the fatigue beat): legendBand 'bottom' keeps the band at the stage's foot instead, for a model that
      // runs off the stage's top (the shaft, upright) but ends above its foot.
      if (spec.legendBand === 'bottom') { if (mz.y + mz.height > height - PHONE_LEGEND_BAND) mz = { ...mz, height: height - PHONE_LEGEND_BAND - mz.y }; }
      else if (spec.legendBand && mz.y < PHONE_LEGEND_BAND) mz = { ...mz, y: PHONE_LEGEND_BAND, height: mz.height - (PHONE_LEGEND_BAND - mz.y) };
      k = Math.min(mz.width / (eu * margin), mz.height / (ev * margin));
      cx = mz.x + mz.width / 2; zy = mz.y + mz.height / 2;
    }
    const ut = (box.u0 + box.u1) / 2 - (cx - width / 2) / k, vt = (box.v0 + box.v1) / 2 + (zy - height / 2) / k;
    const target = x.clone().multiplyScalar(ut).addScaledVector(y, vt).addScaledVector(z, box.w);
    const anchor = x.clone().multiplyScalar((box.u0 + box.u1) / 2).addScaledVector(y, (box.v0 + box.v1) / 2).addScaledVector(z, box.w);
    return { z, up: y.clone(), target, position: target.clone().addScaledVector(z, home.dist), dist: home.dist, viewHeight: height / k, x, y, captionX, panel, anchor, lens: lensOf(spec.lens) };
  }
  // ---- a beat's moving view (wow-20261221; the engine's cameraTracks) ----
  const lensOf = (degrees) => (degrees > 0 ? Math.tan(Math.min(40, degrees) * Math.PI / 360) : 0);
  // The source point an aim names, as posed: a fixed point [x, y, z]; { name, point } a point of a part (it rides with
  // the part); or a name the rig answers for (rig.points[name](state, pose): a tool's tip, the weld pool; null: none now).
  function aimPoint(aim, pose) {
    if (Array.isArray(aim)) return aim;
    if (typeof aim === 'string') return data.rig?.points?.[aim]?.(model.rig, pose) || null;
    const part = model.byName.get(aim.name);
    return carry(pose, aim.group || part?.group || 'fixed_frame', aim.point, aim.name);
  }
  function aimPoints(beat, x, y, narrow) {
    const spec = beat.camera, time = beat.start + (spec.at?.[0] ?? beat.hold);
    const point = aimPoint(spec.aim, poseOf(wheelAt(timeline, time), time));
    if (!point || !point.every(Number.isFinite)) return [];
    const span = (narrow && spec.phoneSpan) || spec.span || 1, [w, h] = Array.isArray(span) ? span : [span, span], centre = toWorld(point);
    // (steering-wow-20261221, the fix round: phoneShift, how far right and up of the aim a narrow stage looks, source units)
    if (narrow && spec.phoneShift) centre.addScaledVector(x, spec.phoneShift[0]).addScaledVector(y, spec.phoneShift[1]);
    return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => centre.clone().addScaledVector(x, u * w / 2).addScaledVector(y, v * h / 2));
  }
  // The track of a point a path follows: sampled through its beat once per model (in the deferred queue, a few
  // milliseconds a slice), smoothed, then read at any time, so the camera's place never depends on the order of seeks.
  const FOLLOW_STEP = 1 / 30;
  const followTables = new Map(), trackViews = new Map();
  const follows = Object.values(timeline.cameraTracks || {}).flatMap((track) => track.keys.map((entry) => entry.follow).filter(Boolean));
  // The light track's copy of the page's environment, made in the deferred queue (its small program linked first).
  let light = timeline.light ? createLight(data.light) : null, lightAsked = false;
  const lightLeft = () => Boolean(light) && !light.ready;
  // ---- the tour's stage (2027-01-18; project-tour-stage-20270118.js, tour.stage): how its metals take the stage light, and the shade in
  // the gaps and holes (project-tour-occlusion-20270118.js). Null for every tour without an entry there. ----
  const finishes = stageKit && data.stage.finishes ? stageKit.createFinishes(data.stage.finishes, hookedCopy) : null;
  let occlusion = shadeKit ? shadeKit.createOcclusion(data.stage.occlusion) : null, occlusionAsked = false;
  const watch = occlusion ? stageKit.createWatch() : null, hush = { amount: 0, parts: [], on: true, soft: 1 };
  const skipped = new Set(data.stage?.occlusion?.skip || []), covers = new Set(data.stage?.occlusion?.covers || []), solidLook = new WeakMap();
  const occlusionLeft = () => Boolean(occlusion) && !occlusionAsked;
  function readyOcclusion() {
    occlusionAsked = true;
    const { renderer, camera } = deferredContext;
    try { occlusion.warm({ renderer, camera, geometry: model.parts[0].object.geometry, ask: askCompile }); } catch (error) { console.warn('Model tour: no shade in the gaps', error); occlusion.dispose(); occlusion = null; }
  }
  // Whether a part can shade and be shaded at all: solid, lit, not a film, not acrylic or glass, not whitened by a machine's fade.
  function solidPart(part) {
    const own = part.baseMaterial || field.cleared.get(part)?.material || part.object.material;
    let solid = solidLook.get(own);
    if (solid === undefined) solidLook.set(own, solid = (Array.isArray(own) ? own : [own]).every((material) => material && material.isMeshStandardMaterial && !material.transparent && !(material.transmission > 0.02) && !(material.opacity < 1) && !material.userData.tourFade && !filmIn(material)));
    return solid && !skipped.has(part.name) && !skipped.has(part.group) && !part.spec?.instances && !part.spec?.unlined;
  }
  // How far a part is there now, 0 to 1: its grain, or its see-through copy's opacity less the white it goes to.
  function thereNow(part) {
    if (!part.object.visible || !part.object.material) return 0;
    const now = Array.isArray(part.object.material) ? part.object.material[0] : part.object.material;
    // (a milky wall keeps its look: no shade on it, and none of what is behind it drawn over it)
    if (covers.has(part.name) || covers.has(part.group)) return -1;
    // (a machine, a fixture, a coloured part: without shade, but what is behind it has none to show through it)
    if (!solidPart(part)) return !now.transparent && now.depthWrite && !(now.transmission > 0.02) && (now.userData.tourDither?.value ?? 1) > 0.5 ? -1 : 0;
    if (now.userData.tourDither) return now.userData.tourDither.value;
    return now.transparent ? now.opacity * (1 - (now.userData.tourVeil?.value || 0)) : 1;
  }
  const stageView = new THREE.Vector4();
  function applyStage(renderer, scene, camera, state) {
    // (three rounds the canvas's viewport when it is set and cuts it down when a render target is put away: set again, so that the light's
    // surroundings, built between two pictures, do not make the next one a fraction of a pixel narrower)
    renderer.setViewport(renderer.getViewport(stageView));
    if (finishes) finishes.apply(model.parts, light?.state ? light.state.softbox / data.stage.full : 0);
    if (!occlusion) return;
    // (none over a coloured analysis field, which keeps its own colours; none at the tour's two ends)
    const quiet = Math.max(...[field, screws].map(({ state: { mix, sweep } }) => mix * ease(sweep / 0.1)));
    hush.amount = state.ended || !hush.on ? 0 : data.stage.amount(state.t) * (1 - quiet) * watch.level;
    hush.parts = hush.amount > 0 ? model.parts.map((part) => ({ object: part.object, weight: thereNow(part), clear: Boolean((Array.isArray(part.object.material) ? part.object.material[0] : part.object.material)?.transparent) })) : [];
    scene.onBeforeRender = hush.amount > 0 ? () => occlusion.prepare({ renderer, scene, camera, parts: hush.parts }) : THREE.Object3D.prototype.onBeforeRender;
    softShadow(scene, 1 + ((data.stage.occlusion.shadow || 1) - 1) * hush.amount);
  }
  // The edge of the parts' shadows on each other: the same number of looks at the shadow map, over a wider ring.
  let shadowLight = null;
  function softShadow(scene, radius) {
    if (!shadowLight) scene.traverse((item) => { if (item.isDirectionalLight && item.castShadow) shadowLight ||= item; });
    if (shadowLight) { hush.soft = radius; shadowLight.shadow.radius = radius; }
  }
  function readyLight() {
    const { renderer, scene } = deferredContext;
    if (!lightAsked) { lightAsked = true; askCompile(light.program.quad, light.program.eye, light.program.quad); return; }
    try { if (!light.make(renderer, scene)) light = null; } catch (error) { console.warn('Model tour: no softbox light', error); light.dispose(scene); light = null; }
  }
  const followsLeft = () => follows.length > 0 && follows.some((follow) => !followTables.get(follow)?.done);
  function fillFollows(end) {
    for (const follow of follows) {
      let table = followTables.get(follow);
      if (table?.done) continue;
      const t0 = follow.from - follow.smooth, count = Math.ceil((follow.to - follow.from + 2 * follow.smooth) / FOLLOW_STEP) + 1;
      if (!table) followTables.set(follow, table = { points: [], t0, done: false });
      while (table.points.length < count) {
        const t = Math.max(follow.from, Math.min(follow.to, t0 + table.points.length * FOLLOW_STEP));
        const point = aimPoint(follow.aim, poseOf(wheelAt(timeline, t), t));
        table.points.push(point?.every(Number.isFinite) ? [...point] : null);
        if (performance.now() >= end) return;
      }
      // (where the point is not there the camera waits at its last place, or at its first)
      let last = table.points.find(Boolean) || [0, 0, 0];
      table.points = smoothSamples(table.points.map((point) => (last = point || last)), FOLLOW_STEP, follow.smooth);
      table.done = true;
      if (performance.now() >= end) return;
    }
  }
  function followShift(entry, t) {
    const { follow } = entry, table = follow && followTables.get(follow);
    if (!table?.done) return null;
    const from = sampleAt(table.points, FOLLOW_STEP, table.t0, entry.t), to = sampleAt(table.points, FOLLOW_STEP, table.t0, t);
    let move = to.map((v, c) => (v - from[c]) * follow.amount);
    if (follow.along) { const l = Math.hypot(...follow.along) || 1, n = follow.along.map((v) => v / l), d = move[0] * n[0] + move[1] * n[1] + move[2] * n[2]; move = n.map((v) => v * d); }
    return toWorld(move);
  }
  // Key k's view at time t: its own, or where its beat's path and drift have it then.
  function trackState(k, t) {
    const track = timeline.cameraTracks?.[k];
    if (!track) return keys[k];
    let views = trackViews.get(k);
    if (!views) {
      const entries = track.keys.filter((entry) => keys[entry.key]), own = keys[k] || keys[entries[0]?.key];
      if (!own) return keys[k];
      const view = (key) => viewState({ z: key.z.toArray(), up: key.up.toArray(), target: key.target.toArray(), viewHeight: key.viewHeight, lens: key.lens }, key.anchor.toArray());
      views = { own, view: view(own), entries, keys: entries.map((entry) => view(keys[entry.key])) };
      if (!pendingKeys.length) trackViews.set(k, views);
    }
    const { own, entries } = views;
    const at = (j, time) => { const S = views.keys[j], move = followShift(entries[j], time); return move ? { ...S, a: [S.a[0] + move.x, S.a[1] + move.y, S.a[2] + move.z] } : S; };
    const S = stateView(driftState(entries.length ? trackAt(entries, t, at) : views.view, track.drifts, t));
    const z = new THREE.Vector3(...S.z), target = new THREE.Vector3(...S.target);
    return { z, up: new THREE.Vector3(...S.up), target, position: target.clone().addScaledVector(z, own.dist), dist: own.dist, viewHeight: S.viewHeight,
      x: new THREE.Vector3(...S.x), y: new THREE.Vector3(...S.y), captionX: own.captionX, panel: own.panel, lens: S.lens };
  }
  // The camera a beat's labels are placed by. A still hold places them from the camera that first shows them, as before; a
  // beat whose camera moves places them from its dwell's, whatever frame shows them first, and they ride with it.
  const placing = new THREE.OrthographicCamera();
  const movesIn = (beat) => Boolean(timeline.cameraTracks?.[timeline.keyOf[beat.index]]);
  function placingCamera(camera, beat, time = beat.holdTime) {
    if (!movesIn(beat)) return camera;
    placing.near = camera.near; placing.far = camera.far;
    applyCamera(placing, null, cameraState(time));
    return placing;
  }
  // Frame 0's caption (the last beat's, at home): the one place every caption holds (navigator-20261215; it was
  // just left of the model as the cover shows it).
  function homeCaptionX(home, width, height, zone) {
    return zone.caption ? zone.captionX : null;
  }
  function readFit(width, height) {
    const [s, tx, ty] = String(stage?.dataset.tourFit || '').split(' ').map(Number);
    return Number.isFinite(s) && s >= 1 && Number.isFinite(tx) && Number.isFinite(ty) ? { s, tx, ty } : homeFit(width, height, data.footprint);
  }
  function zoneFor(width, height) {
    const pad = Math.max(14, Math.min(28, height * .04));
    const margin = parseFloat(getComputedStyle(section).getPropertyValue('--gutter')), gutter = margin || 56;
    // (left, toolkit-20261223: where the words under a narrow stage start)
    if (tour.phone()) return { x: pad, y: pad, width: width - 2 * pad, height: height - 2 * pad, caption: 0, left: margin || 20 };
    const box = tour.caption.getBoundingClientRect(), caption = box.width || 340;
    // The stylesheet places the words (its gutter, or further in on a very wide stage); the model follows them.
    const captionX = box.width ? Math.max(gutter, Math.round(box.left - canvas.getBoundingClientRect().left)) : gutter;
    // (guides-20261222: up to 1100 px wide the words stand on the page's 36 px margin; the views keep the room they were framed in,
    // 56 px at each side, so none grows toward the words.)
    const room = Math.max(56, gutter);
    return { x: room, y: pad, width: width - 2 * room, height: height - 2 * pad, caption: caption + Math.max(0, room - captionX), gap: Math.round(Math.max(40, Math.min(72, width * .04))), gutter: room, captionX };
  }
  function ensureLayout(sourceView) {
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!(width > 0) || !(height > 0) || !sourceView) return false;
    const key = `${width}x${height}:${stage?.dataset.tourFit || ''}:${tour.phone()}:${sourceView.frameWidth}`;
    if (key === layoutKey && keys.length) return true;
    layoutKey = key; captionTop = null;
    const fit = readFit(width, height);
    const home = homeKey(sourceView, width, height, fit);
    const zone = zoneFor(width, height);
    home.captionX = homeCaptionX(home, width, height, zone);
    keys = [home]; pendingKeys = []; trackViews.clear();
    // (merge round: a beat framed on the rig's own parts while they are not yet built gets its key later: deferredWork)
    // (wow-20261221, camera.early: a view of the page's own parts only, made at once: the first frame does not wait for the rest)
    const later = (camera) => !model.built && !camera.early && framesRigParts(camera);
    // (wow-20261221: a view may say what is different about it on a narrow stage: camera.phone, any of its own fields)
    const asSeen = (beat) => (beat.camera.phone && !zone.caption ? { ...beat, camera: { ...beat.camera, ...beat.camera.phone } } : beat);
    timeline.beats.map(asSeen).forEach((beat, index) => {
      if (beat.camera.home || beat.camera.same) keys[index + 1] = null;
      else if (later(beat.camera)) { keys[index + 1] = undefined; pendingKeys.push([index + 1, beat]); }
      else keys[index + 1] = beatKey(beat, home, width, height, zone);
    });
    // (realism-20261217: a beat's first view, before it swings to its own: camera.before, the engine's extra keys)
    for (const extra of timeline.extraKeys || []) {
      const beat = asSeen({ ...timeline.beats[extra.beat], camera: extra.camera });
      if (later(extra.camera)) { keys[extra.key] = undefined; pendingKeys.push([extra.key, beat]); }
      else keys[extra.key] = beatKey(beat, home, width, height, zone);
    }
    layout = { width, height, fit, zone, home };
    captionGeometryKey = '';
    return true;
  }
  const slerp = (a, b, u) => {
    const dot = Math.min(1, Math.max(-1, a.dot(b))), angle = Math.acos(dot);
    if (angle < 1e-6) return a.clone().lerp(b, u).normalize();
    const s = Math.sin(angle);
    return a.clone().multiplyScalar(Math.sin((1 - u) * angle) / s).addScaledVector(b, Math.sin(u * angle) / s);
  };
  function cameraState(t) {
    const { from, to, u, f, wide, glide } = cameraAt(timeline, t);
    // (wow-20261221: a beat's own path or drift carries on under the travel in and out, so neither starts nor stops it)
    const a = trackState(from, t), b = from === to ? a : trackState(to, t);
    if (!a || !b) return keys[0];
    if (from === to || u <= 0) return a;
    if (u >= 1) return b;
    // wow-20261221 (camera.glide): between a wide view and a close one, what the close one frames goes straight across the
    // stage from where one shows it to where the other does, however far the width changes; a plain mix of the two targets
    // sends it off the stage half way.
    if (glide) {
      const near = keys[a.viewHeight < b.viewHeight ? from : to] || b, anchor = (near.anchor || near.target).toArray();
      const view = (key) => viewState({ z: key.z.toArray(), up: key.up.toArray(), target: key.target.toArray(), viewHeight: key.viewHeight, lens: key.lens || 0 }, anchor);
      const S = stateView(blendState(view(a), view(b), u)), at = new THREE.Vector3(...S.target), eye = new THREE.Vector3(...S.z), reach = a.dist + (b.dist - a.dist) * u;
      // (the plane a view is measured in goes from one's depth to the other's: with a lens a step in it is a step in size)
      const depth = (key) => (key.target.x - anchor[0]) * key.z.x + (key.target.y - anchor[1]) * key.z.y + (key.target.z - anchor[2]) * key.z.z;
      at.addScaledVector(eye, depth(a) * (1 - u) + depth(b) * u);
      return { z: eye, up: new THREE.Vector3(...S.up), target: at, position: at.clone().addScaledVector(eye, reach), dist: reach, viewHeight: S.viewHeight, lens: S.lens };
    }
    const z = slerp(a.z, b.z, u);
    const hint = a.up.clone().lerp(b.up, u);
    const up = hint.addScaledVector(z, -hint.dot(z)).normalize();
    const target = a.target.clone().lerp(b.target, u);
    const dist = a.dist + (b.dist - a.dist) * u;
    // (realism-20261217: a pull-back return, steering's last beat: the view widens over the first (1 - wide) of the move,
    // ahead of its turn and its move across; every other move widens with them, as it did)
    const zoom = wide ? travelEase(Math.min(1, f / (1 - wide))) : u;
    // (steering-wow-20261221, the fix round: camera.handOver, [a, b], the source points the two views frame: each keeps its place on the stage to the
    // eye as the view turns from one to the other, for a rig that carries what leaves and what comes with the view)
    const carry = timeline.beats[to - 1]?.camera.handOver;
    if (carry) {
      // (the turn itself the shortest single one, from one view's axes to the other's: the rig carries its parts by the same)
      const turnOf = (key) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(key.up.clone().cross(key.z), key.up, key.z));
      const turn = turnOf(a).slerp(turnOf(b), u);
      z.set(0, 0, 1).applyQuaternion(turn); up.set(0, 1, 0).applyQuaternion(turn);
      const x = up.clone().cross(z), pa = toWorld(carry[0]), pb = toWorld(carry[1]), off = (key, p, axis) => p.clone().sub(key.target).dot(axis), xa = a.up.clone().cross(a.z), xb = b.up.clone().cross(b.z);
      target.copy(pa).lerp(pb, u).addScaledVector(x, -(off(a, pa, xa) * (1 - u) + off(b, pb, xb) * u)).addScaledVector(up, -(off(a, pa, a.up) * (1 - u) + off(b, pb, b.up) * u));
    }
    return { z, up, target, position: target.clone().addScaledVector(z, dist), dist, viewHeight: Math.exp(Math.log(a.viewHeight) + (Math.log(b.viewHeight) - Math.log(a.viewHeight)) * zoom),
      lens: a.lens || b.lens ? (a.lens || 0) + ((b.lens || 0) - (a.lens || 0)) * u : 0 };
  }
  function applyCamera(camera, controls, key) {
    const width = layout.width, height = layout.height;
    camera.position.copy(key.position);
    camera.up.copy(key.up);
    controls?.target.copy(key.target);
    camera.lookAt(key.target);
    if (camera.isOrthographicCamera) {
      camera.left = -key.viewHeight * width / height / 2;
      camera.right = key.viewHeight * width / height / 2;
      camera.top = key.viewHeight / 2;
      camera.bottom = -key.viewHeight / 2;
      camera.zoom = 1;
      camera.updateProjectionMatrix();
      if (key.lens > LENS_MIN) applyLens(camera, key);
      else if (camera.userData.tourLens) delete camera.userData.tourLens;
    }
    camera.updateMatrixWorld(true);
  }
  // wow-20261221: a view through a lens (camera.lens, degrees). The page's camera stays the parallel one it is (its
  // shaders and the free view's controls are made for it); only its projection becomes that of an eye standing back far
  // enough to see the framed point's plane at the same size, so nearer parts are larger and slide past as it moves.
  const LENS_MIN = 5e-4;
  function applyLens(camera, key) {
    const eye = key.viewHeight / 2 / key.lens, reach = 2 * key.dist, near = Math.max(0.04 * eye, eye - reach), far = eye + reach, k = near / eye;
    camera.position.copy(key.target).addScaledVector(key.z, eye);
    camera.projectionMatrix.makePerspective(camera.left * k, camera.right * k, camera.top * k, camera.bottom * k, near, far);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.userData.tourLens = { near, far, eye };
  }
  // QA: the ray through a stage point (three's own ray from a parallel camera has no perspective).
  function rayFrom(ray, point) {
    ray.setFromCamera(point, lastCamera);
    if (lastCamera.userData.tourLens) ray.set(lastCamera.position.clone(), new THREE.Vector3(point.x, point.y, 0.5).unproject(lastCamera).sub(lastCamera.position).normalize());
  }

  // ---- projection ----
  function project(camera, sourcePoint) {
    world.fromArray(sourcePoint).applyQuaternion(WORLD_ROTATION);
    ndc.copy(world).project(camera);
    return { x: (ndc.x + 1) / 2 * layout.width, y: (1 - ndc.y) / 2 * layout.height };
  }
  const projectAll = (camera, points) => points.map((point) => project(camera, point));

  function paintOverlays(camera, state, pose) {
    pool.forEach((node) => { node.dataset.used = ''; });
    const beatIndex = state.ended || state.free ? -1 : beatIndexAt(timeline, state.t);
    const beat = timeline.beats[beatIndex];
    for (const item of beat?.overlays || []) {
      // fix2/c (VV-7): a field beat's legend, loads, torque and fixture are drawn only with the field itself: while
      // the field is still on its way (or if it failed) the beat shows the part plain with its caption, never a
      // colour scale over a frame without the field.
      if (beat.field && FIELD_DRAFTING.has(item.kind) && !field.mesh) continue;
      if (beat.screwField && FIELD_DRAFTING.has(item.kind) && !screws.mesh) continue;
      const f = overlayDraw(item, state.t, beat, { still: state.still });
      if (f <= 0) continue;
      if (item.kind === 'centerlines') {
        const geometry = data.geometry.bends(model.rig);
        geometry.lines.forEach((line, i) => {
          element(`cl${i}`, 'path', 'tour-centerline').setAttribute('d', pathOf(partial(projectAll(camera, line), Math.min(1, f * (1 + i * .12)))));
        });
      } else if (item.kind === 'angle') {
        const geometry = data.geometry.bends(model.rig), points = projectAll(camera, geometry.arcs[item.at]);
        const shown = partial(points, f);
        // (wow-20261221: the angle itself, a pale sector that opens with its arc: overlay.wedge)
        if (item.wedge) element(`arw-${item.at}`, 'path', 'tour-wedge').setAttribute('d', shown.length > 1 ? `${pathOf([project(camera, geometry.centres[item.at]), ...shown])}Z` : '');
        element(`arc-${item.at}`, 'path', 'tour-dimension').setAttribute('d', pathOf(shown));
        const heads = element(`arch-${item.at}`, 'path', 'tour-arrow');
        heads.setAttribute('d', f > .98 ? `${arrowhead(points[0], points[2])}${arrowhead(points[24], points[22])}` : '');
        const centre = project(camera, geometry.centres[item.at]), mid = points[12];
        const dx = mid.x - centre.x, dy = mid.y - centre.y, d = Math.hypot(dx, dy) || 1;
        const label = element(`arl-${item.at}`, 'text', 'tour-dimension-label');
        label.textContent = item.label.text;
        // Beyond the arc along its bisector; the upper joint's wedge holds the bearing cage, so further.
        const offset = item.at === 'joint1' ? 21 + Math.min(23, d * .35) : 21;
        label.setAttribute('x', (mid.x + dx / d * offset).toFixed(1)); label.setAttribute('y', (mid.y + dy / d * offset + 4).toFixed(1));
        label.style.opacity = String(Math.max(0, (f - .6) / .4).toFixed(3));
      } else if (item.kind === 'dimension') {
        const geometry = data.geometry.rack(pose.rack);
        const extension = Math.min(1, f / .4), span = Math.max(0, Math.min(1, (f - .3) / .55));
        const extL = partial(projectAll(camera, geometry.extL), extension), extR = partial(projectAll(camera, geometry.extR), extension);
        element('ext-l', 'path', 'tour-extension').setAttribute('d', pathOf(extL));
        element('ext-r', 'path', 'tour-extension').setAttribute('d', pathOf(extR));
        const [a, b] = projectAll(camera, geometry.dim), mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        const left = { x: mid.x + (a.x - mid.x) * span, y: mid.y + (a.y - mid.y) * span }, right = { x: mid.x + (b.x - mid.x) * span, y: mid.y + (b.y - mid.y) * span };
        element('dim', 'path', 'tour-dimension').setAttribute('d', span > 0 ? pathOf([left, right]) : '');
        element('dim-heads', 'path', 'tour-arrow').setAttribute('d', span > .98 ? `${arrowhead(a, mid)}${arrowhead(b, mid)}` : '');
        const label = element('dim-label', 'text', 'tour-dimension-label');
        label.textContent = item.label.text;
        // Under the line: above it the column and the pinion housing stand in the way.
        label.setAttribute('x', mid.x.toFixed(1)); label.setAttribute('y', (mid.y + 18).toFixed(1));
        label.style.opacity = String(Math.max(0, (f - .75) / .25).toFixed(3));
      } else if (item.kind === 'travel') {
        const geometry = data.geometry.rack(pose.rack);
        const fixed = projectAll(camera, geometry.tickFixed), riding = projectAll(camera, geometry.tickRiding);
        element('tick-fixed', 'path', 'tour-extension').setAttribute('d', pathOf(fixed));
        element('tick-riding', 'path', 'tour-dimension').setAttribute('d', pathOf(riding));
        const label = element('tick-label', 'text', 'tour-dimension-label tour-travel-label');
        // Two short lines: the travel, then the rate it follows from.
        if (!label.firstChild) {
          const [lead, rest] = item.label.text.split(' (');
          svgNode('tspan', { dy: '-1.2em' }, label).textContent = lead;
          svgNode('tspan', { dy: '1.2em', class: 'tour-travel-rate' }, label).textContent = rest ? `(${rest}` : '';
        }
        // Over the rack bar, toward the column, clear of the leader that comes in from outside.
        const inward = project(camera, geometry.inward).x > fixed[1].x;
        label.setAttribute('text-anchor', inward ? 'start' : 'end');
        const labelX = (inward ? Math.min(fixed[1].x, riding[1].x) - 2 : Math.max(fixed[1].x, riding[1].x) + 2).toFixed(1);
        label.setAttribute('x', labelX);
        for (const span of label.children) span.setAttribute('x', labelX);
        label.setAttribute('y', (Math.min(fixed[1].y, riding[1].y) - 8).toFixed(1));
        // 2026-12-15 (T8): kept inside the stage, 10 px clear of its sides, at any width.
        try {
          const box = label.getBBox(), shift = Math.min(0, layout.width - 10 - (box.x + box.width)) + Math.max(0, 10 - box.x);
          if (Math.abs(shift) > .05) { const x = (Number(labelX) + shift).toFixed(1); label.setAttribute('x', x); for (const span of label.children) span.setAttribute('x', x); }
        } catch { /* not laid out yet */ }
        drafting.style.setProperty('--travel', String(f));
        for (const node of [pool.get('tick-fixed'), pool.get('tick-riding'), label]) node.style.opacity = f.toFixed(3);
      } else if (item.kind === 'size') paintSize(camera, item, f, pose);
      else if (item.kind === 'reading') paintReading(camera, item, f, state.t - beat.start, pose);
      else if (item.kind === 'outline') paintOutline(camera, item, f, pose);
      else if (item.kind === 'edge') { if (item.top !== false) paintEdge(f); if (item.foot) paintEdge(f, true); }
      else if (item.kind === 'torque') paintTorque(camera, item, f);
      else if (item.kind === 'fixture') paintFixture(camera, item, f, beat);
      else if (item.kind === 'legend') paintLegend(item, f, beat);
      else if (item.kind === 'ripple') paintRipple(item, f, state, beat);
      else if (item.kind === 'figures') paintFigures(item, f, beat);
      else if (item.kind === 'parts') paintParts(camera, item, f, beat, pose);
      else if (item.kind === 'loads') paintLoads(camera, item, f, pose);
      else if (item.kind === 'support') paintSupport(camera, item, f, pose);
    }
    pool.forEach((node) => { if (!node.dataset.used) { if (node.getAttribute('d')) node.setAttribute('d', ''); if (node.tagName === 'text' || node.tagName === 'rect' || node.tagName === 'circle' || node.tagName === 'image') node.style.opacity = '0'; } });
    // guides-polish-20261222: an edge with top: false has its bottom band alone (a weld beat's torch and rod), and tall, px, makes that band a lower one,
    // where a part that is not cut off comes near the stage's end.
    const low = beat?.overlays?.find((item) => item.kind === 'edge')?.tall, foot = pool.get('edge-foot');
    if (low && foot) { foot.setAttribute('y', layout.height - low); foot.setAttribute('height', low + 1); }
    tools?.paint(state, camera, pose);
    // Out of its beat the surface's canvas leaves the layer tree (display none, not only opacity 0), so the
    // page composites exactly as it did before the beat: frame 0 at the end is frame 0 at the start.
    if (plot.canvas && !plot.used) { plot.canvas.style.opacity = '0'; plot.canvas.style.display = 'none'; }
    plot.used = false;
  }

  // steering-process-20261222: the stage's top edge let go softly into the white above it, under the page's title, while a machine or its
  // spindle runs out through it: the stage's own white from nothing to whole over its top 44 px (30 on a phone), under every mark.
  // (its third round: with foot: true its bottom edge too, over the timeline, where a machine's table or bed is cut off by the stage's end; top: false,
  // its bottom edge alone)
  // (its last round: a picture of that white, as the legend's ramp is: painted as a gradient, the bands stopped two frames for about 75 ms each as they first came in)
  let edgePictures = null;
  function edgePicture(foot) {
    if (!edgePictures) {
      const canvas = document.createElement('canvas'), n = 180, pen = (canvas.width = 1, canvas.height = n, canvas.getContext('2d', { willReadFrequently: true })), stops = [[0, 1], [.2, .9], [.5, .5], [.8, .1], [1, 0]];
      edgePictures = [false, true].map((up) => {
        const column = pen.createImageData(1, n);
        for (let i = 0; i < n; i++) {
          const at = up ? 1 - (i + .5) / n : (i + .5) / n, k = stops.findIndex(([x]) => x >= at), [[x0, a0], [x1, a1]] = [stops[k - 1], stops[k]];
          column.data.fill(255, 4 * i, 4 * i + 3); column.data[4 * i + 3] = Math.round(255 * (a0 + (a1 - a0) * (at - x0) / (x1 - x0)));
        }
        pen.putImageData(column, 0, 0);
        return canvas.toDataURL('image/png');
      });
    }
    return edgePictures[foot ? 1 : 0];
  }
  function paintEdge(f, foot = false) {
    const name = foot ? 'edge-foot' : 'edge', tall = (tour.phone() ? 30 : 44) + 1, fresh = !pool.has(name), band = element(name, 'image', 'tour-edge');
    if (fresh) { band.setAttribute('preserveAspectRatio', 'none'); band.setAttribute('href', edgePicture(foot)); drafting.prepend(band); }
    for (const [key, value] of Object.entries({ x: 0, y: foot ? layout.height + 1 - tall : -1, width: layout.width, height: tall })) band.setAttribute(key, value);
    band.style.opacity = f.toFixed(3);
  }

  // steering-process-20261222 (second round): a round part's outline drawn in the raw stock it will be cut from, a fine white line on a thin
  // dark casing: its two sides along its axis and its rings, geometry.outline(item.at, pose) = { e1, e2, front, profile, rings };
  // it is drawn on, in its place, and stays. A cut surface is as light as the line: it goes as it is reached.
  function paintOutline(camera, item, f, pose) {
    const { e1, e2, front, stays, profile, rings } = data.geometry.outline(item.at, pose);
    const at = (centre, a, b) => project(camera, centre.map((v, k) => v + a[k] * b));
    // (across the part on the screen: the long way of a ring there, as paintSize has it; `near`: across it toward the viewer)
    const across = ({ centre, radius }) => {
      const o = at(centre, e1, 0), [p, q] = [e1, e2].map((e) => { const x = at(centre, e, radius); return { x: x.x - o.x, y: x.y - o.y }; });
      const turn = .5 * Math.atan2(2 * (p.x * q.x + p.y * q.y), p.x * p.x + p.y * p.y - q.x * q.x - q.y * q.y), c = Math.cos(turn), s = Math.sin(turn);
      const n = e1.map((v, k) => v * c + e2[k] * s), near = e1.map((v, k) => e2[k] * c - v * s), sign = near.reduce((sum, v, k) => sum + v * front[k], 0) < 0 ? -1 : 1;
      return [n, near.map((v) => v * sign)];
    };
    const sides = [1, -1].map((side) => profile.map((station) => at(station.centre, across(station)[0], side * station.radius)));
    const paths = [...sides, ...rings.map((ring) => { const [n, near] = across(ring), whole = ring.whole * 2 * Math.PI; return Array.from({ length: 41 }, (unused, k) => { const a = whole * k / 40; return at(ring.centre, n.map((v, i) => v * Math.cos(a) + near[i] * Math.sin(a)), ring.radius); }); })];
    const d = paths.map((points) => pathOf(partial(points, stays ? 1 : f))).join('');
    const casing = element(`outline-${item.at}-casing`, 'path', 'tour-dimension'), line = element(`outline-${item.at}`, 'path', 'tour-dimension');
    casing.setAttribute('d', d); casing.style.cssText = `stroke:#3a4046;stroke-width:3.4px;opacity:${stays ? .55 * f : .55}`;
    line.setAttribute('d', d); line.style.cssText = `stroke:#fff;stroke-width:1.6px;opacity:${stays ? f : 1}`;
  }

  // steering-process-20261222: a round part's diameter as a drawing marks it, at a station along it: two arrows from outside onto its
  // two outlines, square to it on the screen, its number beyond the upper one (or inside a hole: one line from side to side, a
  // head at each). The tour gives the station by name: geometry.size(item.at, pose) = { centre, e1, e2, radius } (e1, e2 across the part).
  function paintSize(camera, item, f, pose) {
    const { centre, e1, e2, radius } = data.geometry.size(item.at, pose), at = project(camera, centre), phone = tour.phone();
    const [p, q] = [e1, e2].map((e) => { const x = project(camera, centre.map((v, k) => v + e[k] * radius)); return { x: x.x - at.x, y: x.y - at.y }; });
    // (the outline's own two points: the ring's long way on the screen is square to the part's axis there)
    const turn = 0.5 * Math.atan2(2 * (p.x * q.x + p.y * q.y), p.x * p.x + p.y * p.y - q.x * q.x - q.y * q.y), c = Math.cos(turn), s = Math.sin(turn);
    let n = { x: p.x * c + q.x * s, y: p.y * c + q.y * s };
    if (n.y > 0) n = { x: -n.x, y: -n.y };
    const reach = Math.hypot(n.x, n.y) || 1, u = { x: n.x / reach, y: n.y / reach }, out = (item.inside ? -1 : 1) * (phone ? 20 : 32), k = Math.min(1, f / .7);
    const point = (r) => ({ x: at.x + u.x * r, y: at.y + u.y * r }), top = point(reach), foot = point(-reach), above = point(reach + Math.max(0, out)), below = point(-reach - Math.max(0, out));
    const id = `size-${item.at}`;
    // (inside: over the work itself, so on a white casing, as the leaders are)
    if (item.inside) { const casing = element(`${id}-casing`, 'path', 'tour-dimension'); casing.setAttribute('d', pathOf(partial([foot, top], k))); casing.style.cssText = 'stroke:#fff;stroke-width:4px;opacity:.85'; }
    const mark = element(id, 'path', 'tour-dimension');
    mark.style.strokeWidth = '1.5px'; mark.style.opacity = Math.max(0, Math.min(1, (f - .35) / .35)).toFixed(3); // (seen from half its length on: no stub is left as it goes)
    mark.setAttribute('d', item.inside ? pathOf(partial([foot, top], k)) : `${pathOf(partial([above, top], k))}${pathOf(partial([below, foot], k))}`);
    element(`${id}-heads`, 'path', 'tour-arrow').setAttribute('d', f > .7 ? (item.inside ? `${arrowhead(top, foot, 10, 3.6)}${arrowhead(foot, top, 10, 3.6)}` : `${arrowhead(top, above, 10, 3.6)}${arrowhead(foot, below, 10, 3.6)}`) : '');
    const label = element(`${id}-label`, 'text', 'tour-dimension-label');
    label.textContent = item.label.text;
    // (inside: its number beside the line's middle, in the hole or on the face it crosses; on a phone, whose picture is small, it runs
    // on from its arrow, away from what stands to the left of it: the chuck)
    label.setAttribute('text-anchor', item.inside || phone ? 'start' : 'middle');
    label.setAttribute('x', (item.inside ? at.x + 9 : above.x - (phone ? 3 : 0)).toFixed(1)); label.setAttribute('y', (item.inside ? at.y + 4 : above.y - 7).toFixed(1));
    label.style.opacity = String(Math.max(0, (f - .5) / .5).toFixed(3));
  }

  // A quantity read under the picture (seven-tours-20261223, the brake rotor's versions): its name over its value, centred on a source point.
  // values: [[seconds into the beat, { text, source }]], each shown from its time on; needs: the loaded file whose picture it belongs to, without
  // which nothing is said. notes: [[seconds, [names]]]: up to two short lines under the value, by their names in item.labels, changing in the same way.
  function paintReading(camera, item, f, at, pose) {
    if (item.needs && !pose.assets?.has(item.needs)) return;
    const p = project(camera, item.at), value = item.values.findLast(([from]) => at >= from) || item.values[0];
    const put = (id, className, text, y) => { const node = element(id, 'text', className); node.textContent = text; node.setAttribute('x', p.x.toFixed(1)); node.setAttribute('y', y.toFixed(1)); node.style.opacity = f.toFixed(3); };
    put('reading-label', 'tour-reading-label', item.label.text, p.y);
    put('reading-value', 'tour-reading-value', value[1].text, p.y + 28);
    (item.notes?.findLast(([from]) => at >= from)?.[1] || []).forEach((name, k) => put(`reading-note-${k}`, k ? 'tour-reading-label' : 'tour-reading-note', item.labels[name].text, p.y + 53 + 20 * k));
  }

  // ---- the FEA beat's drafting ----
  function shaftOnScreen(camera, geometry, radius) {
    const a = project(camera, geometry.end), b = project(camera, geometry.far), c = project(camera, geometry.centre);
    const dx = a.x - b.x, dy = a.y - b.y, d = Math.hypot(dx, dy) || 1, u = { x: dx / d, y: dy / d };
    const across = Math.max(...[geometry.e1, geometry.e2].map((e) => { const p = project(camera, geometry.centre.map((v, i) => v + e[i] * radius)); return Math.hypot(p.x - c.x, p.y - c.y); }));
    return { a, b, u, n: { x: -u.y, y: u.x }, across };
  }
  // The torque: a circular arrow round the shaft where the torque went in (a drafting arrow, not a
  // part). From this side the true circle is seen almost edge-on, a flat line that did not read as
  // an arrow, so it is drawn as a drafting ellipse opened to 0.38 of its width on the screen: the
  // near half across the front of the shaft, the far half left open behind it (both ends stop just
  // clear of its outline), and a filled head at its end. Its label sits beyond its outer side.
  const TORQUE_STEPS = 48;
  function paintTorque(camera, item, f) {
    const geometry = data.geometry.fea();
    const shaft = shaftOnScreen(camera, geometry, geometry.outerRadius);
    // At least 16 px beyond the outline on each side (a phone's shaft is about 7 px across).
    const c = project(camera, geometry.centre), a = Math.max(2 * shaft.across, shaft.across + 16), b = 0.38 * a;
    // phi measured from +n (across the shaft); sin(phi) > 0 is the far half, toward the loaded end.
    // Both ends stop on the far half 6 px clear of the shaft's outline, so the head is never hidden.
    const reach = Math.acos(Math.min(0.95, (shaft.across + 6) / a)), from = Math.PI - reach, span = Math.PI + 2 * reach;
    const points = [], hidden = [];
    for (let i = 0; i <= TORQUE_STEPS; i++) {
      const phi = from + span * i / TORQUE_STEPS, x = a * Math.cos(phi), y = b * Math.sin(phi);
      points.push({ x: c.x + shaft.n.x * x + shaft.u.x * y, y: c.y + shaft.n.y * x + shaft.u.y * y });
      hidden.push(Math.sin(phi) > 0 && Math.abs(x) < shaft.across + 3);
    }
    const count = Math.max(0, Math.round(f * TORQUE_STEPS));
    let d = '', open = false;
    for (let i = 0; i <= count; i++) {
      if (hidden[i]) { open = false; continue; }
      d += `${open ? 'L' : 'M'}${points[i].x.toFixed(1)} ${points[i].y.toFixed(1)}`; open = true;
    }
    element('torque-arc', 'path', 'tour-dimension tour-torque').setAttribute('d', d);
    const last = TORQUE_STEPS;
    element('torque-head', 'path', 'tour-arrow').setAttribute('d', f > .98 && !hidden[last] ? arrowhead(points[last], points[last - 3], 10, 3.8) : '');
    // The label beyond the arc's outermost point across the shaft, on the side away from the caption.
    let best = 0, bestSide = -Infinity;
    points.forEach((p, i) => { if (hidden[i]) return; const side = (p.x - shaft.b.x) * Math.sign(shaft.n.x || 1) * shaft.n.x + (p.y - shaft.b.y) * Math.sign(shaft.n.x || 1) * shaft.n.y; if (side > bestSide) { bestSide = side; best = i; } });
    const anchor = points[best], away = Math.sign(shaft.n.x || 1);
    const label = element('torque-label', 'text', 'tour-dimension-label');
    label.textContent = item.label.text;
    label.setAttribute('text-anchor', away > 0 ? 'start' : 'end');
    label.setAttribute('x', (anchor.x + away * 12).toFixed(1)); label.setAttribute('y', (anchor.y + 4).toFixed(1));
    label.style.opacity = String(Math.max(0, (f - .6) / .4).toFixed(3));
  }
  // The fixture: the drafting symbol for a fixed support (a base line and its hatch) beside the
  // shaft at the pinion joint's two cross holes, where the analysis held it. On wide stages it
  // stands on the side away from the caption. Under a narrow stage the leader rises from the
  // caption's words, so the symbol takes the side of the shaft away from that rising line.
  let fixtureKey = '', fixtureSide = 1;
  function paintFixture(camera, item, f, beat) {
    const geometry = data.geometry.fea();
    const shaft = shaftOnScreen(camera, geometry, geometry.fixtureRadius);
    const at = project(camera, geometry.fixture);
    let away = Math.sign(shaft.n.x || 1);
    // wow-20261221 (item.phoneSide): stated in the data where two beats share the symbol, so a step straight to the second
    // one shows it where the played tour does (worked out from the caption on screen, it depended on which came first).
    if (tour.phone() && item.phoneSide) away = item.phoneSide * Math.sign(shaft.n.x || 1);
    else if (tour.phone()) {
      const cameraKey = timeline.keyOf[beat.index], first = timeline.beats.find((item) => timeline.keyOf[item.index] === cameraKey && item.leader) || beat;
      const key = `${layoutKey}:${cameraKey}`;
      if (key !== fixtureKey) {
        fixtureKey = key;
        const placed = placingCamera(camera, beat), caption = measureCaption(), dot = project(placed, first.leader.phonePoint || first.leader.point);
        const rise = Math.max(caption.left + 6, Math.min(caption.right - 6, dot.x));
        fixtureSide = rise > (placed === camera ? at : project(placed, geometry.fixture)).x ? -1 : 1;
      }
      away = fixtureSide * Math.sign(shaft.n.x || 1);
    }
    const n = { x: shaft.n.x * away, y: shaft.n.y * away }, u = shaft.u;
    const base = { x: at.x + n.x * (shaft.across + 5), y: at.y + n.y * (shaft.across + 5) };
    const half = 12 * Math.min(1, f / .5);
    let d = `M${(base.x - u.x * half).toFixed(1)} ${(base.y - u.y * half).toFixed(1)}L${(base.x + u.x * half).toFixed(1)} ${(base.y + u.y * half).toFixed(1)}`;
    const hatch = Math.max(0, (f - .4) / .6);
    for (let k = 0; k < 5 && hatch > 0; k++) {
      const s = -12 + 6 * k, p = { x: base.x + u.x * s, y: base.y + u.y * s };
      const q = { x: p.x + (n.x * 6 - u.x * 5) * hatch, y: p.y + (n.y * 6 - u.y * 5) * hatch };
      d += `M${p.x.toFixed(1)} ${p.y.toFixed(1)}L${q.x.toFixed(1)} ${q.y.toFixed(1)}`;
    }
    element('fixture', 'path', 'tour-dimension').setAttribute('d', d);
    const label = element('fixture-label', 'text', 'tour-dimension-label');
    label.textContent = item.label.text;
    label.setAttribute('text-anchor', n.x >= 0 ? 'start' : 'end');
    label.setAttribute('x', (base.x + n.x * 14).toFixed(1)); label.setAttribute('y', (base.y + n.y * 14 + 4).toFixed(1));
    label.style.opacity = String(Math.max(0, (f - .6) / .4).toFixed(3));
  }
  // The legend: the plot's colour scale (SolidWorks' default rainbow), its quantity and unit, and
  // its ends, 0 to the field's maximum (FEA_RESULT). Inside the stage: on wide stages above the caption, in its column (the
  // model's side, and the column's lower part at 1024 px, hold drawn parts); on narrow ones at the
  // stage's upper left (the model and the leader take the lower part).
  let ramp = null, legendAt = null, legendKey = '';
  function legendPlace(phone, beat) {
    // 2026-12-15: a beat framed over a band at the stage's foot (camera.legendBand 'bottom') has its narrow legend there.
    const foot = phone && beat?.camera?.legendBand === 'bottom';
    const key = `${layoutKey}:${phone}:${tour.caption?.dataset.beat || ''}:${foot}`;
    if (key === legendKey && legendAt) return legendAt;
    legendKey = key;
    if (foot) legendAt = { x: 14, y: layout.height - PHONE_LEGEND_BAND + 24 };
    else if (phone) legendAt = { x: 14, y: 24 };
    else {
      const frame = section.querySelector('.tour-frame').getBoundingClientRect(), caption = tour.caption.getBoundingClientRect();
      legendAt = { x: caption.left - frame.left, y: Math.max(18, caption.top - frame.top - 58) };
    }
    return legendAt;
  }
  function makeRamp() {
    if (!ramp) {
      const defs = svgNode('defs', {}, overlay);
      ramp = svgNode('linearGradient', { id: 'tour-fea-ramp', x1: '0', x2: '1', y1: '0', y2: '0' }, defs);
      for (let k = 0; k <= 8; k++) { const [r, g, b] = rainbow(k / 8); svgNode('stop', { offset: String(k / 8), 'stop-color': `rgb(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)})` }, ramp); }
    }
  }
  // wow-20261221 (tour.legendPicture): the same ramp as a small picture under the bar's outline. The first gradient the
  // browser paints costs it more than 100 ms (its own program is compiled then), as the first legend came in over a moving
  // sweep; a picture costs nothing.
  let rampPicture = null;
  function legendPicture() {
    if (rampPicture) return rampPicture;
    const canvas = document.createElement('canvas'), n = 300, pen = (canvas.width = n, canvas.height = 1, canvas.getContext('2d', { willReadFrequently: true })), row = pen.createImageData(n, 1);
    for (let i = 0; i < n; i++) rainbow((i + 0.5) / n).forEach((v, c) => { row.data[4 * i + c] = Math.round(v * 255); }), row.data[4 * i + 3] = 255;
    pen.putImageData(row, 0, 0);
    return (rampPicture = canvas.toDataURL('image/png'));
  }
  function paintLegend(item, f, beat) {
    if (!data.legendPicture) makeRamp();
    const phone = tour.phone(), width = phone ? PHONE_LEGEND_BAR : 150;
    const { x: x0, y: y0 } = legendPlace(phone, beat);
    // A beat with two legends in turn (vineRobot: displacement, then stress) keys each one apart.
    const suffix = item.key ? `-${item.key}` : '';
    const title = element(`legend-title${suffix}`, 'text', 'tour-legend-label');
    title.textContent = item.label.text; title.setAttribute('text-anchor', 'start');
    title.setAttribute('x', x0.toFixed(1)); title.setAttribute('y', y0.toFixed(1));
    const colours = data.legendPicture ? element(`legend-colours${suffix}`, 'image', 'tour-legend-colours') : null;
    const bar = element(`legend-bar${suffix}`, 'rect', 'tour-legend-bar');
    const ticks = item.ticks.map((tick, k) => {
      const node = element(`legend-tick-${k}${suffix}`, 'text', 'tour-legend-label');
      node.textContent = tick.text;
      return node;
    });
    // Wide stages: the bar under the title, its ends under the bar. Narrow ones (fix2/c, VV-9): the ends beside
    // the bar on one row, so the legend is two short rows at the stage's top (PHONE_LEGEND_BAND keeps it clear).
    const barX = phone ? x0 + textWidth(ticks[0]) + 5 : x0, barY = phone ? y0 + 7 : y0 + 8;
    bar.setAttribute('x', barX.toFixed(1)); bar.setAttribute('y', barY.toFixed(1)); bar.setAttribute('width', String(width)); bar.setAttribute('height', '8'); bar.setAttribute('fill', colours ? 'none' : 'url(#tour-fea-ramp)');
    if (colours) { for (const name of ['x', 'y', 'width', 'height']) colours.setAttribute(name, bar.getAttribute(name)); if (!colours.hasAttribute('href')) { colours.setAttribute('preserveAspectRatio', 'none'); colours.setAttribute('href', legendPicture()); } colours.style.opacity = f.toFixed(3); }
    ticks.forEach((node, k) => {
      if (phone) { node.setAttribute('text-anchor', 'start'); node.setAttribute('x', (k ? barX + width + 5 : x0).toFixed(1)); node.setAttribute('y', (y0 + 15).toFixed(1)); }
      else { node.setAttribute('text-anchor', k ? 'end' : 'start'); node.setAttribute('x', (x0 + (k ? width : 0)).toFixed(1)); node.setAttribute('y', (y0 + 31).toFixed(1)); }
      node.style.opacity = f.toFixed(3);
    });
    title.style.opacity = f.toFixed(3); bar.style.opacity = f.toFixed(3);
  }

  // ---- part labels (vineRobot's exploded view): each a part's name in the page's own words, on a short
  // leader to a point on that part (it rides with the part). Placed once per layout and beat, from the
  // camera and pose of the hold (the labels draw after the parts have moved and leave before they move
  // back): each label takes the nearest free place round its point inside the stage, clear of the
  // other labels and, on wide stages, of the caption; a place over the model costs more than one beside
  // it. Narrow stages show the labels marked phone only. Text 11.5 px with a white halo. ----
  const partLabels = { key: '', placed: [] };
  function textWidth(node) {
    try { const width = node.getComputedTextLength(); if (width > 0) return width; } catch { /* not laid out */ }
    return node.textContent.length * 6.6;
  }
  function placeParts(camera, item, pose, items) {
    const width = layout.width, height = layout.height, pad = 6;
    const obstacles = [];
    if (!tour.phone()) {
      const frame = section.querySelector('.tour-frame').getBoundingClientRect(), box = tour.caption.getBoundingClientRect();
      obstacles.push({ x0: box.left - frame.left - 8, y0: box.top - frame.top - 8, x1: box.right - frame.left + 8, y1: box.bottom - frame.top + 8 });
    }
    // Explicit label stands need no silhouette. Only compute the projected
    // bounds if a label actually has to search for another place.
    let model2d;
    const measureModel = () => {
      let mx0 = Infinity, my0 = Infinity, mx1 = -Infinity, my1 = -Infinity;
      for (const part of model.parts) {
        if (!part.object.visible) continue;
        for (const sample of samplesAt(part, pose)) {
          const p = project(camera, carry(pose, part.group, sample, part.name));
          mx0 = Math.min(mx0, p.x); mx1 = Math.max(mx1, p.x); my0 = Math.min(my0, p.y); my1 = Math.max(my1, p.y);
        }
      }
      return { x0: mx0, y0: my0, x1: mx1, y1: my1 };
    };
    const overlap = (a, b) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
    const placed = [];
    const directions = [0, 180, -25, 205, 25, 155, -50, 230, 50, 130, -90, 90].map((deg) => deg * Math.PI / 180);
    items.forEach((entry, k) => {
      const part = model.byName.get(entry.part);
      const dot = project(camera, carry(pose, part?.group || entry.part, entry.point, entry.part));
      const node = element(`pl-text-${k}`, 'text', 'tour-part-label');
      node.textContent = entry.label.text;
      const w = textWidth(node), h = 13;
      // (seven-tours-20261223: entry.way, the one way a label may take, degrees from the right anticlockwise, on a wide stage and on a phone's)
      const way = entry.way?.[tour.phone() ? 1 : 0];
      let best = null;
      // (seven-tours-20261223, opt-in: entry.stand, where the label stands from its point, [right, up] on the picture in the model's own units, so it
      // keeps its place beside the model at every size; without room there the label is placed like any other. entry.phoneStand: a phone's own.)
      const stand = tour.phone() && entry.phoneStand || entry.stand;
      if (stand) {
        const base = carry(pose, part?.group || entry.part, entry.point, entry.part), at0 = project(camera, base);
        const unit = 1000 * Math.sqrt([0, 1, 2].reduce((sum, c) => { const p = project(camera, base.map((v, i) => v + (i === c ? 0.001 : 0))); return sum + (p.x - at0.x) ** 2 + (p.y - at0.y) ** 2; }, 0) / 2);
        const ex = dot.x + stand[0] * unit, ey = dot.y - stand[1] * unit, right = stand[0] >= 0;
        const box = right ? { x0: ex + 3, x1: ex + 3 + w, y0: ey - h / 2, y1: ey + h / 2 } : { x0: ex - 3 - w, x1: ex - 3, y0: ey - h / 2, y1: ey + h / 2 };
        if (box.x0 >= pad && box.y0 >= pad && box.x1 <= width - pad && box.y1 <= height - pad && !obstacles.some((o) => overlap(o, box) > 0) &&
          !placed.some((o) => overlap(o.box, { x0: box.x0 - 3, x1: box.x1 + 3, y0: box.y0 - 4, y1: box.y1 + 4 }) > 0)) { placed.push({ k, entry, dot, cost: 0, box, end: { x: ex, y: ey }, right }); return; }
      }
      model2d ??= measureModel();
      const cx = (model2d.x0 + model2d.x1) / 2;
      for (const distance of [22, 38, 58, 84, 116]) for (const angle of way === undefined ? directions : [way * Math.PI / 180]) {
        // Outward first: a point left of the model's middle looks left.
        const a = way === undefined && dot.x < cx ? Math.PI - angle : angle;
        const ex = dot.x + Math.cos(a) * distance, ey = dot.y - Math.sin(a) * distance;
        const right = Math.cos(a) >= -1e-6;
        const box = right ? { x0: ex + 3, x1: ex + 3 + w, y0: ey - h / 2, y1: ey + h / 2 } : { x0: ex - 3 - w, x1: ex - 3, y0: ey - h / 2, y1: ey + h / 2 };
        if (box.x0 < pad || box.y0 < pad || box.x1 > width - pad || box.y1 > height - pad) continue;
        if (obstacles.some((o) => overlap(o, box) > 0) || placed.some((o) => overlap(o.box, { x0: box.x0 - 3, x1: box.x1 + 3, y0: box.y0 - 4, y1: box.y1 + 4 }) > 0)) continue;
        // (guides-20261222: entry.lean, the side a label takes where both cost nearly the same, as a tablet's stage 2 px lower had sent
        // one across; on a phone's stage the labels stand too close for a side of their own.)
        // (vine-full, 2026-12-24: entry.least, how far out, px, a label asks to stand where there is room for it)
        const cost = distance + 3 * Math.max(0, (entry.least || 0) - distance) + 2.2 * overlap(model2d, box) / h + (entry.lean && width > 700 && entry.lean !== (right ? 'right' : 'left') ? 12 : 0);
        if (!best || cost < best.cost) best = { cost, box, end: { x: ex, y: ey }, right };
      }
      if (!best) return;
      placed.push({ k, entry, dot, ...best });
    });
    return placed;
  }
  function paintParts(camera, item, drawn, beat, pose) {
    const phone = tour.phone();
    const items = item.items.filter((entry) => !phone || entry.phone);
    // (seven-tours-20261223: a beat may show one set of labels after another, never two at once, each placed for a moment of its own: overlay.hold)
    const read = item.hold ?? beat.holdTime, key = `${layoutKey}:${beat.index}:${phone}${item.hold === undefined ? '' : `:${item.hold}`}`;
    const rides = movesIn(beat);
    if (key !== partLabels.key) { partLabels.key = key; partLabels.placed = placeParts(placingCamera(camera, beat, read), item, rides ? poseOf(wheelAt(timeline, read), read) : pose, items); }
    for (const label of partLabels.placed) {
      const { k, right } = label;
      const f = item.inTurn ? Math.max(0, Math.min(1, drawn * (1 + 0.7 * (items.length - 1)) - 0.7 * k)) : drawn; // (opt-in: one after the other)
      let { dot, end, box } = label;
      if (rides) {
        const { entry } = label, at = project(camera, carry(pose, model.byName.get(entry.part)?.group || entry.part, entry.point, entry.part)), dx = at.x - dot.x, dy = at.y - dot.y;
        dot = at; end = { x: end.x + dx, y: end.y + dy }; box = { x0: box.x0 + dx, x1: box.x1 + dx, y0: box.y0 + dy, y1: box.y1 + dy };
      }
      const shown = pathOf(partial([dot, end], f));
      element(`pl-halo-${k}`, 'path', 'tour-leader-halo').setAttribute('d', shown);
      element(`pl-line-${k}`, 'path', 'tour-leader-line').setAttribute('d', shown);
      const circle = element(`pl-dot-${k}`, 'circle', 'tour-leader-dot');
      circle.setAttribute('r', '2.5'); circle.setAttribute('cx', dot.x.toFixed(1)); circle.setAttribute('cy', dot.y.toFixed(1));
      circle.style.opacity = f >= 0.9 ? '1' : '0';
      const node = element(`pl-text-${k}`, 'text', 'tour-part-label');
      node.setAttribute('text-anchor', right ? 'start' : 'end');
      node.setAttribute('x', (right ? end.x + 3 : end.x - 3).toFixed(1)); node.setAttribute('y', (end.y + 4).toFixed(1));
      node.style.opacity = String(Math.max(0, (f - 0.55) / 0.45).toFixed(3));
      node.dataset.box = `${box.x0.toFixed(1)},${box.y0.toFixed(1)},${box.x1.toFixed(1)},${box.y1.toFixed(1)}`;
    }
    // Labels this layout could not place stay off (a narrow stage shows its phone set only).
    items.forEach((unused, k) => { if (!partLabels.placed.some((label) => label.k === k)) { const node = pool.get(`pl-text-${k}`); if (node) node.dataset.used = ''; } });
  }
  // ---- the FEA beat's loads (vineRobot: the study's pressure load on the plates): short arrows standing
  // off the loaded faces that face the camera, pointing the way the load acts, and their label. ----
  function paintLoads(camera, item, f, pose) {
    const toCamera = camera.getWorldDirection(new THREE.Vector3()).negate();
    let first = null;
    item.points.forEach((entry, k) => {
      // onto (2026-12-24, the Mk.7 seat's back): an arrow that ends on the loaded face instead of standing off it, for a load pushing away from the viewer.
      const off = entry.onto ? entry.dir.map((v) => -v) : entry.dir, normal = toWorld(off).normalize();
      const keyPath = `ld-${k}`, keyHead = `ldh-${k}`;
      if (normal.dot(toCamera) < 0.15) { element(keyPath, 'path', 'tour-dimension tour-load').setAttribute('d', ''); element(keyHead, 'path', 'tour-arrow').setAttribute('d', ''); return; }
      const part = model.byName.get(entry.part);
      const base = carry(pose, part?.group || entry.part, entry.at, entry.part);
      const a = project(camera, base), tip = project(camera, base.map((v, c) => v + off[c] * 0.001));
      const dx = tip.x - a.x, dy = tip.y - a.y, dl = Math.hypot(dx, dy) || 1, ux = dx / dl, uy = dy / dl;
      const length = 30 * Math.min(1, f / 0.7), start = { x: a.x + ux * 4, y: a.y + uy * 4 }, end = { x: start.x + ux * length, y: start.y + uy * length };
      element(keyPath, 'path', 'tour-dimension tour-load').setAttribute('d', length > 1 ? `M${start.x.toFixed(1)} ${start.y.toFixed(1)}L${end.x.toFixed(1)} ${end.y.toFixed(1)}` : '');
      element(keyHead, 'path', 'tour-arrow').setAttribute('d', f > 0.7 ? (entry.onto ? arrowhead(start, end, 8, 3) : arrowhead(end, start, 8, 3)) : '');
      // The label goes by the highest arrow on screen (clear of the model's lower part and the fixture).
      if (!first || end.y < first.end.y) first = { end, ux, uy, full: { x: start.x + ux * 30, y: start.y + uy * 30 } };
    });
    const label = element('ld-label', 'text', 'tour-dimension-label');
    label.textContent = item.label.text;
    // Narrow stages with a legend band (fix2/c, VV-9): the label stands in the band, at its right end on the
    // legend's first row, clear of the model the arrows stand on.
    if (first && item.phoneBand && tour.phone()) { label.setAttribute('text-anchor', 'end'); label.setAttribute('x', (layout.width - 14).toFixed(1)); label.setAttribute('y', '24.0'); }
    else if (first) {
      // Wide stages (fix2/c, VV-9): beside the highest arrow's full-length end, moved out along the row until it
      // stands clear of the model (placed once per layout and beat, from the hold's pose).
      // (seat-side-20270116, tip: true: off the arrow's other end, where it points)
      const start = item.tip ? first.ux < 0 : first.ux >= 0, at = loadLabelAt(camera, label, first, start, pose);
      placeInside(label, start, at.x, at.y);
    }
    label.style.opacity = first ? String(Math.max(0, (f - 0.6) / 0.4).toFixed(3)) : '0';
  }
  // Where the model is on screen, for the load label (fix2/c): a grid of 6 px cells marked by the field's own
  // surface nodes (dense on the analysed parts the arrows stand on) and every drawn part's framing samples,
  // grown by a cell.
  const loadLabel = { key: '', at: null };
  function loadLabelAt(camera, label, first, start, pose) {
    const key = `${layoutKey}:${tour.caption?.dataset.beat || ''}`;
    if (key === loadLabel.key && loadLabel.at) return loadLabel.at;
    const cell = 6, cols = Math.ceil(layout.width / cell), rows = Math.ceil(layout.height / cell), taken = new Uint8Array(cols * rows);
    const mark = (x, y) => { const i = Math.floor(x / cell), j = Math.floor(y / cell); for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const a = i + di, b = j + dj; if (a >= 0 && b >= 0 && a < cols && b < rows) taken[b * cols + a] = 1; } };
    if (field.mesh) {
      field.mesh.updateMatrixWorld(true);
      const position = field.geometry.attributes.position;
      for (let i = 0; i < position.count; i++) { ndc.fromBufferAttribute(position, i).applyMatrix4(field.mesh.matrixWorld).project(camera); mark((ndc.x + 1) / 2 * layout.width, (1 - ndc.y) / 2 * layout.height); }
    }
    for (const part of model.parts) {
      if (!part.object.visible) continue;
      for (const sample of samplesAt(part, pose)) { const p = project(camera, carry(pose, part.group, sample, part.name)); mark(p.x, p.y); }
    }
    const w = textWidth(label), y = first.full.y + 4, free = (x0) => {
      for (let x = x0; x <= x0 + w; x += cell / 2) for (const yy of [y - 10, y - 4, y + 2]) { const i = Math.floor(x / cell), j = Math.floor(yy / cell); if (i < 0 || j < 0 || i >= cols || j >= rows || taken[j * cols + i]) return false; }
      return true;
    };
    let x = first.full.x + (start ? 6 : -6);
    const step = start ? 4 : -4;
    for (let k = 0; k < 160; k++) {
      const left = start ? x : x - w;
      if (left < 6 || left + w > layout.width - 6) { x = first.full.x + (start ? 6 : -6); break; }
      if (free(left)) break;
      x += step;
    }
    loadLabel.key = key; loadLabel.at = { x, y };
    return loadLabel.at;
  }
  // ---- the FEA beat's fixtures: the drafting symbol for a fixed support (a base line and its hatch) at
  // each listed point, standing off the face the analysis held, and its label. ----
  function paintSupport(camera, item, f, pose) {
    const toCamera = camera.getWorldDirection(new THREE.Vector3()).negate();
    let labelled = false;
    item.points.forEach((entry, k) => {
      // A fixture on a side turned away from the camera is not drawn.
      if (toWorld(entry.normal).normalize().dot(toCamera) < 0.05) { element(`sp-${k}`, 'path', 'tour-dimension').setAttribute('d', ''); return; }
      const part = model.byName.get(entry.part);
      const base = carry(pose, part?.group || entry.part, entry.at, entry.part);
      const a = project(camera, base), out = project(camera, base.map((v, c) => v + entry.normal[c] * 0.001));
      const dx = out.x - a.x, dy = out.y - a.y, dl = Math.hypot(dx, dy) || 1, n = { x: dx / dl, y: dy / dl }, u = { x: -n.y, y: n.x };
      const at = { x: a.x + n.x * 5, y: a.y + n.y * 5 }, half = 12 * Math.min(1, f / 0.5);
      let d = `M${(at.x - u.x * half).toFixed(1)} ${(at.y - u.y * half).toFixed(1)}L${(at.x + u.x * half).toFixed(1)} ${(at.y + u.y * half).toFixed(1)}`;
      const hatch = Math.max(0, (f - 0.4) / 0.6);
      for (let j = 0; j < 5 && hatch > 0; j++) {
        const s0 = -12 + 6 * j, p = { x: at.x + u.x * s0, y: at.y + u.y * s0 };
        d += `M${p.x.toFixed(1)} ${p.y.toFixed(1)}L${(p.x + (n.x * 6 - u.x * 5) * hatch).toFixed(1)} ${(p.y + (n.y * 6 - u.y * 5) * hatch).toFixed(1)}`;
      }
      element(`sp-${k}`, 'path', 'tour-dimension').setAttribute('d', d);
      if (!labelled) {
        labelled = true;
        const label = element('sp-label', 'text', 'tour-dimension-label');
        label.textContent = item.label.text;
        placeInside(label, n.x >= 0, at.x + n.x * 14, at.y + n.y * 14 + 4);
        label.style.opacity = String(Math.max(0, (f - 0.6) / 0.4).toFixed(3));
      }
    });
  }
  // A drafting label kept whole inside the stage (narrow phones): its side flips, then it is clamped.
  function placeInside(label, start, x, y) {
    const w = textWidth(label), pad = 6, width = layout.width, height = layout.height;
    if (start && x + w > width - pad) { start = false; x -= 12; }
    else if (!start && x - w < pad) { start = true; x += 12; }
    x = start ? Math.max(pad, Math.min(width - pad - w, x)) : Math.max(pad + w, Math.min(width - pad, x));
    label.setAttribute('text-anchor', start ? 'start' : 'end');
    label.setAttribute('x', x.toFixed(1)); label.setAttribute('y', Math.max(pad + 10, Math.min(height - pad, y)).toFixed(1));
  }

  // ---- the ripple beat's plots (the owner's MATLAB model, RIPPLE) ----
  // A redraw of the scripts' own figures at the stage's resolution, not their images: the 3D surface
  // (surf(BB2, BB1, ripple_pp) at gamma 3 degrees, view(135, 25), parula, lit by a headlight as the
  // script's camlight headlight / lighting gouraud) on a canvas under the overlay, and the speed-ratio
  // trace of the 3 degree misalignment / 3 degree phasing case over the script's input sweep, in the
  // overlay. The trace follows the wheel: its dot is at the wheel's input angle (RIPPLE.thetaFromWheel)
  // and the curve is drawn over the span of input angles the wheel has swept in this beat. The dot on
  // the surface is the same case (beta1 27.5, beta2 30.5): its height is the trace's peak-to-peak.
  const plot = { canvas: null, sig: '', used: false, last: null, curve: null, marker: null, frame: null };
  // The ripple model is the steering tour's (data.plots.ripple); other tours have none.
  const ripple = data.plots?.ripple || null;
  const { RIPPLE, speedRatio, speedRatioAt, parula, thetas: RIPPLE_THETA_DEG, traceAt: rippleTraceAt } = ripple || {};
  const VIEW = ripple ? (() => {
    const az = RIPPLE.view.azimuth * Math.PI / 180, el = RIPPLE.view.elevation * Math.PI / 180;
    // MATLAB viewmtx(az, el): screen right, screen up, toward the viewer.
    return { right: [Math.cos(az), Math.sin(az), 0], up: [-Math.sin(el) * Math.sin(az), Math.sin(el) * Math.cos(az), Math.cos(el)],
      toward: [Math.sin(az) * Math.cos(el), -Math.cos(az) * Math.cos(el), Math.sin(el)] };
  })() : null;
  const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const GRID = ripple ? RIPPLE.grid : [[0, 1]], BMAX = ripple ? RIPPLE.bvals[RIPPLE.bvals.length - 1] : 1;
  const ZMIN = Math.min(...GRID.flat()), ZMAX = Math.max(...GRID.flat());
  // Plot-box coordinates (MATLAB's plot box: x = beta2, y = beta1, z = ripple; axis tight).
  const boxPoint = (beta2, beta1, z) => [beta2 / BMAX - 0.5, beta1 / BMAX - 0.5, ((z - ZMIN) / (ZMAX - ZMIN) - 0.5) * RIPPLE.view.box[2]];
  // The surface between grid nodes (bilinear: rows beta2, columns beta1), for the subdivided quads.
  function rippleAt(r, c) {
    const n = GRID.length - 1, r0 = Math.min(n - 1, Math.floor(r)), c0 = Math.min(n - 1, Math.floor(c)), u = r - r0, v = c - c0;
    return GRID[r0][c0] * (1 - u) * (1 - v) + GRID[r0 + 1][c0] * u * (1 - v) + GRID[r0][c0 + 1] * (1 - u) * v + GRID[r0 + 1][c0 + 1] * u * v;
  }
  // Text with subscripts: "β_1" draws β with a lowered 1 (11 px: no text on stage is smaller).
  function setMarkup(node, markup) {
    if (node.dataset.markup === markup) return;
    node.dataset.markup = markup;
    node.replaceChildren();
    for (const [index, piece] of markup.split(/_(\w+)/).entries()) {
      if (!piece) continue;
      if (index % 2) { svgNode('tspan', { dy: '3.5', 'font-size': '11px' }, node).textContent = piece; svgNode('tspan', { dy: '-3.5' }, node).textContent = '​'; }
      else node.append(document.createTextNode(piece));
    }
  }
  function plotText(key, markup, x, y, anchor, className, f) {
    const node = element(key, 'text', `tour-plot-label ${className || ''}`.trim());
    setMarkup(node, markup);
    node.setAttribute('text-anchor', anchor); node.setAttribute('x', x.toFixed(1)); node.setAttribute('y', y.toFixed(1));
    node.style.opacity = f.toFixed(3);
    return node;
  }
  function plotPath(key, d, className, f) {
    const node = element(key, 'path', className);
    node.setAttribute('d', d); node.style.opacity = f.toFixed(3);
    return node;
  }
  // The panel's layout (stage pixels): the surface and the trace in the rectangles the camera key gave them.
  function rippleLayout(rect) {
    const { surface, trace } = rect;
    // A small surface (narrow phones) keeps the end ticks of its bend axes only.
    const compact = surface.w < 200;
    // The surface's drawing area: below its title, clear of the tick labels on the left and below.
    const area = { x: surface.x + 22, y: surface.y + 22, w: surface.w - 30, h: surface.h - 22 - 24 };
    const corners = [];
    for (const bx of [0, BMAX]) for (const by of [0, BMAX]) for (const z of [ZMIN, ZMAX]) corners.push(boxPoint(bx, by, z));
    const us = corners.map((p) => dot3(p, VIEW.right)), vs = corners.map((p) => dot3(p, VIEW.up));
    const u0 = Math.min(...us), u1 = Math.max(...us), v0 = Math.min(...vs), v1 = Math.max(...vs);
    const k = Math.min(area.w / (u1 - u0), area.h / (v1 - v0));
    const ox = area.x + (area.w - (u1 - u0) * k) / 2 - u0 * k, oy = area.y + (area.h - (v1 - v0) * k) / 2 + v1 * k;
    const to2d = (p) => ({ x: ox + dot3(p, VIEW.right) * k, y: oy - dot3(p, VIEW.up) * k });
    // The trace's plot area: the case and the quantity above it, tick labels left and below, the angle under them.
    const plotArea = { x: trace.x + 34, y: trace.y + 20, w: trace.w - 40, h: Math.max(30, trace.h - 20 - 30) };
    return { rect, compact, surface, trace, to2d, plotArea };
  }
  // The surface into its canvas, at the screen's density: the back planes' grid, then the quads far to near.
  function renderSurface(geometry) {
    const { surface, to2d } = geometry;
    const density = Math.min(3, Math.max(1, window.devicePixelRatio || 1)) * ((window.devicePixelRatio || 1) < 1.5 ? 2 : 1);
    const canvas = plot.canvas;
    canvas.width = Math.round(surface.w * density); canvas.height = Math.round(surface.h * density);
    canvas.style.width = `${surface.w}px`; canvas.style.height = `${surface.h}px`;
    canvas.style.left = `${surface.x}px`; canvas.style.top = `${surface.y}px`;
    const g = canvas.getContext('2d');
    g.setTransform(density, 0, 0, density, -surface.x * density, -surface.y * density);
    g.clearRect(surface.x, surface.y, surface.w, surface.h);
    // Back planes (beta2 = 0, beta1 = 0) and the floor, with grid lines every 10 degrees and 0.1 of ripple.
    g.lineWidth = 0.8; g.strokeStyle = '#e3e7ea';
    const line = (a, b) => { const p = to2d(a), q = to2d(b); g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(q.x, q.y); g.stroke(); };
    for (let b = 0; b <= BMAX; b += 10) {
      line(boxPoint(b, 0, ZMIN), boxPoint(b, BMAX, ZMIN)); line(boxPoint(0, b, ZMIN), boxPoint(BMAX, b, ZMIN));
      line(boxPoint(b, 0, ZMIN), boxPoint(b, 0, ZMAX)); line(boxPoint(0, b, ZMIN), boxPoint(0, b, ZMAX));
    }
    for (let z = 0.1; z < ZMAX; z += 0.1) { line(boxPoint(0, 0, z), boxPoint(BMAX, 0, z)); line(boxPoint(0, 0, z), boxPoint(0, BMAX, z)); }
    // The surface: each grid cell in 2 x 2 bilinear quads, coloured by parula on its height and lit by a
    // headlight (ambient 0.3, diffuse 0.6, specular 0.9 with exponent 10: MATLAB's default material).
    const quads = [], n = GRID.length - 1, split = 2;
    for (let i = 0; i < n * split; i++) for (let j = 0; j < n * split; j++) {
      const r0 = i / split, r1 = (i + 1) / split, c0 = j / split, c1 = (j + 1) / split;
      const corners = [[r0, c0], [r1, c0], [r1, c1], [r0, c1]].map(([r, c]) => boxPoint(r * 2, c * 2, rippleAt(r, c)));
      const e1 = corners[2].map((v, a) => v - corners[0][a]), e2 = corners[3].map((v, a) => v - corners[1][a]);
      const normal = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
      const length = Math.hypot(...normal) || 1, light = Math.abs(dot3(normal, VIEW.toward)) / length;
      const zMean = (rippleAt(r0, c0) + rippleAt(r1, c0) + rippleAt(r1, c1) + rippleAt(r0, c1)) / 4;
      const colour = parula((zMean - ZMIN) / (ZMAX - ZMIN)).map((v) => Math.min(1, v * (0.3 + 0.6 * light) + 0.9 * light ** 10));
      const centre = corners.reduce((sum, p) => sum.map((v, a) => v + p[a] / 4), [0, 0, 0]);
      quads.push({ depth: dot3(centre, VIEW.toward), points: corners.map(to2d), fill: `rgb(${colour.map((v) => Math.round(v * 255)).join(',')})` });
    }
    quads.sort((a, b) => a.depth - b.depth);
    g.lineWidth = 0.6; g.lineJoin = 'round';
    for (const quad of quads) {
      g.beginPath(); quad.points.forEach((p, k) => (k ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))); g.closePath();
      g.fillStyle = quad.fill; g.strokeStyle = quad.fill; g.fill(); g.stroke();
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
  }
  function paintRipple(item, f, state, beat) {
    const key = keys[timeline.keyOf[beat.index]];
    const rect = key?.panel;
    if (!rect) return;
    if (!plot.canvas) {
      plot.canvas = document.createElement('canvas');
      plot.canvas.className = 'tour-plot';
      plot.canvas.setAttribute('aria-hidden', 'true');
      section.querySelector('.tour-frame').append(plot.canvas);
    }
    if (!plot.curve) {
      const { beta1, beta2, gamma } = RIPPLE.sensitivity;
      plot.curve = speedRatio(beta1, beta2, gamma);
      let max = -Infinity, min = Infinity;
      for (const v of plot.curve) { max = Math.max(max, v); min = Math.min(min, v); }
      plot.marker = { beta1, beta2, peakToPeak: max - min, max, min };
    }
    const sig = `${layoutKey}:${rect.x},${rect.y},${rect.w},${rect.h}:${window.devicePixelRatio || 1}`;
    if (sig !== plot.sig) { plot.sig = sig; plot.frame = rippleLayout(rect); renderSurface(plot.frame); }
    const geometry = plot.frame, labels = item.labels;
    plot.used = true;
    plot.canvas.style.display = '';
    plot.canvas.style.opacity = f.toFixed(3);
    // The surface's title, axes (the front floor edges and the left upright edge), ticks and names.
    const { surface, to2d, plotArea } = geometry;
    plotText('rp-title', labels.surfaceTitle.text, surface.x, surface.y + 11, 'start', 'tour-plot-title', f);
    const edge = (a, b) => { const p = to2d(a), q = to2d(b); return `M${p.x.toFixed(1)} ${p.y.toFixed(1)}L${q.x.toFixed(1)} ${q.y.toFixed(1)}`; };
    plotPath('rp-axes', edge(boxPoint(BMAX, 0, ZMIN), boxPoint(BMAX, BMAX, ZMIN)) + edge(boxPoint(BMAX, BMAX, ZMIN), boxPoint(0, BMAX, ZMIN)) + edge(boxPoint(BMAX, 0, ZMIN), boxPoint(BMAX, 0, ZMAX)), 'tour-plot-axis', f);
    for (const b of geometry.compact ? [0, 40] : [0, 20, 40]) {
      const p1 = to2d(boxPoint(BMAX, b, ZMIN)), p2 = to2d(boxPoint(b, BMAX, ZMIN));
      plotText(`rp-b1-${b}`, String(b), p1.x - 4, p1.y + 12, 'end', 'tour-plot-tick', f);
      plotText(`rp-b2-${b}`, String(b), p2.x + 4, p2.y + 12, 'start', 'tour-plot-tick', f);
    }
    const left = to2d(boxPoint(BMAX, BMAX * 0.55, ZMIN)), right = to2d(boxPoint(BMAX * 0.55, BMAX, ZMIN));
    plotText('rp-b1', labels.beta1.text, left.x - 10, left.y + 24, 'end', '', f);
    plotText('rp-b2', labels.beta2.text, right.x + 10, right.y + 24, 'start', '', f);
    for (const z of [0.25, 0.5]) {
      const p = to2d(boxPoint(BMAX, 0, z));
      plotText(`rp-z-${z}`, String(z), p.x - 4, p.y + 4, 'end', 'tour-plot-tick', f);
    }
    // The case on the surface: beta1 27.5, beta2 30.5 at its peak-to-peak ripple (the trace below).
    const marker = to2d(boxPoint(plot.marker.beta2, plot.marker.beta1, plot.marker.peakToPeak));
    const dotNode = element('rp-marker', 'circle', 'tour-plot-dot');
    dotNode.setAttribute('r', '3'); dotNode.setAttribute('cx', marker.x.toFixed(1)); dotNode.setAttribute('cy', marker.y.toFixed(1)); dotNode.style.opacity = f.toFixed(3);
    // The trace: the case, the quantity, the ideal pair's flat ratio, the curve and the wheel's dot.
    const { x: px, y: py, w: pw, h: ph } = plotArea, y0 = 0.96, y1 = 1.04;
    const tx = (theta) => px + (theta + 170) / 340 * pw, ty = (ratio) => py + (y1 - ratio) / (y1 - y0) * ph;
    plotText('rp-trace-title', labels.traceTitle.text, geometry.trace.x, geometry.trace.y + 11, 'start', 'tour-plot-title', f);
    plotText('rp-trace-y', labels.traceY.text, px + pw, geometry.trace.y + 11, 'end', '', f);
    let grid = '';
    for (const ratio of [0.97, 1.03]) grid += `M${px.toFixed(1)} ${ty(ratio).toFixed(1)}L${(px + pw).toFixed(1)} ${ty(ratio).toFixed(1)}`;
    for (const theta of [-90, 90]) grid += `M${tx(theta).toFixed(1)} ${py.toFixed(1)}L${tx(theta).toFixed(1)} ${(py + ph).toFixed(1)}`;
    plotPath('rp-trace-grid', grid, 'tour-plot-grid', f);
    plotPath('rp-trace-axes', `M${px.toFixed(1)} ${py.toFixed(1)}L${px.toFixed(1)} ${(py + ph).toFixed(1)}L${(px + pw).toFixed(1)} ${(py + ph).toFixed(1)}`, 'tour-plot-axis', f);
    for (const ratio of [0.97, 1, 1.03]) plotText(`rp-ty-${ratio}`, ratio.toFixed(2), px - 4, ty(ratio) + 4, 'end', 'tour-plot-tick', f);
    for (const theta of [-90, 0, 90]) plotText(`rp-tx-${theta}`, String(theta), tx(theta), py + ph + 13, 'middle', 'tour-plot-tick', f);
    plotText('rp-trace-x', labels.traceX.text, px + pw, py + ph + 27, 'end', '', f);
    plotPath('rp-ideal', `M${px.toFixed(1)} ${ty(1).toFixed(1)}L${(px + pw).toFixed(1)} ${ty(1).toFixed(1)}`, 'tour-plot-ideal', f);
    // Above the dashed line where the curve is at its lowest (input angles near -105 degrees): clear of it.
    plotText('rp-ideal-label', labels.ideal.text, tx(-100), ty(1) - 5, 'middle', 'tour-plot-tick', f);
    const curve = plot.curve, step = Math.max(1, Math.floor(curve.length / Math.max(60, pw * 1.5)));
    let ghost = '';
    for (let i = 0; i < curve.length; i += step) ghost += `${i ? 'L' : 'M'}${tx(RIPPLE_THETA_DEG[i]).toFixed(1)} ${ty(curve[i]).toFixed(1)}`;
    plotPath('rp-ghost', ghost, 'tour-plot-ghost', f);
    const trace = rippleTraceAt(timeline, state.ended ? -1 : state.t);
    let swept = '';
    if (trace && trace.to > trace.from) {
      const points = [trace.from];
      for (let i = 0; i < curve.length; i += step) if (RIPPLE_THETA_DEG[i] > trace.from && RIPPLE_THETA_DEG[i] < trace.to) points.push(RIPPLE_THETA_DEG[i]);
      points.push(trace.to);
      swept = points.map((theta, k) => `${k ? 'L' : 'M'}${tx(theta).toFixed(1)} ${ty(speedRatioAt(curve, theta)).toFixed(1)}`).join('');
    }
    plotPath('rp-curve', swept, 'tour-plot-curve', f);
    const now = trace ? speedRatioAt(curve, trace.theta) : null;
    const wheelDot = element('rp-dot', 'circle', 'tour-plot-dot');
    wheelDot.setAttribute('r', '3.5');
    if (trace) { wheelDot.setAttribute('cx', tx(trace.theta).toFixed(1)); wheelDot.setAttribute('cy', ty(now).toFixed(1)); }
    wheelDot.style.opacity = trace ? f.toFixed(3) : '0';
    plot.last = { beat: beat.id, f, panel: rect, theta: trace?.theta ?? null, from: trace?.from ?? null, to: trace?.to ?? null, ratio: now, marker: { ...plot.marker, x: marker.x, y: marker.y } };
  }

  // ---- a figure panel: the page's own published figures (vineRobot: the reinforcement FEA's two result
  // images), unmodified and whole, each under its caption from the page's gallery, stacked in the panel
  // the camera key gave the beat. A figure is an image of the analysis, not data the tour re-plots.
  const figureState = { last: null, loaded: new Map() };
  function paintFigures(item, f, beat) {
    const rect = keys[timeline.keyOf[beat.index]]?.panel;
    if (!rect) return;
    const figures = item.figures, gap = 12, labelHeight = 17;
    const each = (rect.h - gap * (figures.length - 1)) / figures.length;
    const placed = figures.map((figure, k) => {
      if (!figureState.loaded.has(figure.src)) {
        const probe = new Image();
        figureState.loaded.set(figure.src, probe);
        probe.decoding = 'async'; probe.src = new URL(figure.src, document.baseURI).href;
      }
      const top = rect.y + k * (each + gap), room = Math.max(10, each - labelHeight);
      const scale = Math.min(rect.w / figure.width, room / figure.height), w = figure.width * scale, h = figure.height * scale;
      const label = element(`fig-label-${k}`, 'text', 'tour-plot-label tour-plot-title tour-figure-label');
      label.textContent = figure.label.text; label.setAttribute('text-anchor', 'start');
      label.setAttribute('x', rect.x.toFixed(1)); label.setAttribute('y', (top + 12).toFixed(1));
      label.style.opacity = f.toFixed(3);
      const image = element(`fig-image-${k}`, 'image', 'tour-figure');
      if (image.getAttribute('href') !== figure.src) { image.setAttribute('href', figure.src); image.setAttribute('preserveAspectRatio', 'xMinYMin meet'); }
      image.setAttribute('x', rect.x.toFixed(1)); image.setAttribute('y', (top + labelHeight).toFixed(1));
      image.setAttribute('width', w.toFixed(1)); image.setAttribute('height', h.toFixed(1));
      image.style.opacity = f.toFixed(3);
      const frame = element(`fig-frame-${k}`, 'rect', 'tour-figure-frame');
      frame.setAttribute('x', rect.x.toFixed(1)); frame.setAttribute('y', (top + labelHeight).toFixed(1));
      frame.setAttribute('width', w.toFixed(1)); frame.setAttribute('height', h.toFixed(1));
      frame.style.opacity = f.toFixed(3);
      const probe = figureState.loaded.get(figure.src);
      return { src: figure.src, x: rect.x, y: top + labelHeight, w, h, label: figure.label.text, decoded: Boolean(probe.complete && probe.naturalWidth > 0) };
    });
    figureState.last = { beat: beat.id, f, panel: rect, figures: placed };
  }

  // The leader: from the caption's words to the named part (the existing drawn callout).
  let captionGeometry = null, captionGeometryKey = '';
  function measureCaption() {
    const frameBox = section.querySelector('.tour-frame').getBoundingClientRect();
    const title = tour.caption.querySelector('.tour-title'), line = tour.caption.querySelector('.tour-line');
    const box = tour.caption.getBoundingClientRect();
    // (steering-assembly-20261223: the words are still rising when a played beat's leader first asks, and this is measured once a beat:
    // what they have still to rise is taken off, or the line kept starting up to 8 px low, as it did beside the opening's title)
    const rise = (node) => parseFloat(/translateY\((.+?)px\)/.exec(node?.style.transform)?.[1]) || 0;
    let right = box.left, top = Infinity, bottom = -Infinity;
    if (typeof document.createRange === 'function') {
      const range = document.createRange();
      for (const node of [title, line]) {
        if (!node?.firstChild) continue;
        range.selectNodeContents(node);
        for (const rect of range.getClientRects()) { right = Math.max(right, rect.right); top = Math.min(top, rect.top - rise(node)); bottom = Math.max(bottom, rect.bottom); }
      }
    }
    const titleBox = title.getBoundingClientRect();
    // (guides-20261222: phones do not draw the label over the title, so a leader starts from the title there: from where it comes to
    // rest, for the words are still rising when the leader first asks)
    const label = tour.caption.querySelector('.tour-eyebrow'), eyebrow = label?.getBoundingClientRect(), labelled = !eyebrow || eyebrow.height > 0;
    return { left: box.left - frameBox.left, top: box.top - frameBox.top, right: right - frameBox.left, boxRight: box.right - frameBox.left, titleMid: (titleBox.top - rise(title) + Math.min(titleBox.height, 30) / 2) - frameBox.top,
      textTop: (labelled ? Math.min(Number.isFinite(top) ? top : box.top, eyebrow ? eyebrow.top - rise(label) : Infinity) : box.top + title.offsetTop) - frameBox.top };
  }
  function paintLeader(camera, state, pose, captionState) {
    const beat = timeline.beats[captionState.index];
    const f = state.free ? 0 : captionState.leader;
    if (!beat || !beat.leader || f <= 0.001) { leaderGroup.style.visibility = 'hidden'; return; }
    const key = `${captionState.index}:${layoutKey}`;
    if (key !== captionGeometryKey) { captionGeometry = measureCaption(); captionGeometryKey = key; }
    const dot = leaderDotAt(beat, camera, pose), points = leaderPoints(beat, dot, captionGeometry);
    const shown = partial(points, f);
    const d = pathOf(shown);
    leaderHalo.setAttribute('d', d); leaderLine.setAttribute('d', d);
    leaderDot.setAttribute('cx', dot.x.toFixed(1)); leaderDot.setAttribute('cy', dot.y.toFixed(1));
    leaderDot.style.opacity = f >= .9 ? '1' : '0';
    leaderGroup.style.visibility = 'visible';
    // (toolkit-20261223: under the white of a panel that takes the whole stage, as the part it points at is)
    if (tools) leaderGroup.style.opacity = (1 - tools.covered()).toFixed(3);
    leaderGroup.dataset.beat = beat.id;
    leaderGroup.dataset.x = dot.x.toFixed(1); leaderGroup.dataset.y = dot.y.toFixed(1);
  }
  function leaderDotAt(beat, camera, pose) {
    const part = model.byName.get(beat.leader.name);
    // (legend-fix, 2026-12-22: leader.phonePoint, another point on the same part for narrow stages, where the line comes in from
    // the other side)
    const anchor = carry(pose, part?.group || 'fixed_frame', (tour.phone() && beat.leader.phonePoint) || beat.leader.point, beat.leader.name);
    return project(camera, anchor);
  }
  // The leader's line from the words (captionGeometry: measureCaption) to its part.
  function leaderPoints(beat, dot, captionGeometry) {
    let points;
    const route = qaRoute || beat.leader.phone || 'up';
    if (tour.phone() && route.startsWith('elbow')) {
      // navigator-20261215: a short right-angle leader. Straight up from the caption's top edge, a fixed 28 px to one
      // side of the part (elbow-left: its left; elbow-right: its right), then level into the part's dot. Every beat
      // that uses it draws the same shape; the side is chosen per beat where the line crosses the least model.
      const x = Math.max(6, Math.min(layout.width - 6, dot.x + (route === 'elbow-left' ? -PHONE_ELBOW_RUN : PHONE_ELBOW_RUN)));
      const start = { x, y: captionGeometry.textTop - 9 };
      points = [start, { x, y: Math.min(start.y, dot.y) }, dot];
    } else if (tour.phone() && route !== 'up') {
      // 2026-12-15 (T7): a beat may route its narrow-stage leader round the model rather than up through it (data:
      // leader.phone, chosen per beat where the straight line crossed the most model at 320-768 px): up the stage's
      // left or right side from the caption's top edge, then across to the part at its height (left, right), or
      // straight from that side to the part (left-diagonal, right-diagonal).
      const side = route.startsWith('left') ? captionGeometry.left + 6 : Math.min(captionGeometry.boxRight ?? layout.width, layout.width) - 6;
      const start = { x: side, y: captionGeometry.textTop - 9 };
      points = route.endsWith('diagonal') ? [start, dot] : [start, { x: side, y: Math.min(start.y, dot.y) }, dot];
    } else if (tour.phone()) {
      // Under the stage: straight up from the caption's top edge, below the part.
      const x = Math.max(captionGeometry.left + 6, Math.min(captionGeometry.right - 6, dot.x));
      const start = { x, y: captionGeometry.textTop - 9 };
      points = Math.abs(x - dot.x) < 1 ? [start, dot] : [start, { x, y: Math.min(start.y, dot.y + 18) }, dot];
    } else {
      const start = { x: captionGeometry.right + 14, y: captionGeometry.titleMid };
      const elbow = { x: start.x + 22, y: start.y };
      points = [start, elbow, dot];
    }
    return points;
  }

  // The field over its part: the same transform as the part (it carries the part's source
  // coordinates), shown only while its beat's sweep and fade say so.
  // The analysed parts' skins (fix2/c): every part the asset names (steering: the shaft; vineRobot: the plates,
  // brackets, connectors and feet), a copy of its own geometry carrying the nearest FE node's values.
  const restMatrix = (part) => new THREE.Matrix4().compose(new THREE.Vector3().fromArray(part.position), new THREE.Quaternion().fromArray(part.quaternion), new THREE.Vector3().fromArray(part.scale));
  function buildSkins(fieldPart) {
    const listed = (value) => (Array.isArray(value) ? value : value ? [value] : []);
    const names = [...new Set([fieldPart.name, ...listed(field.header?.part), ...listed(field.header?.parts)])];
    const attributes = field.geometry.attributes;
    const fe = { grid: nodeGrid(attributes.position.array, field.geometry.index.array), value: attributes.aValue.array, stress: attributes.aStress.array };
    const toFieldPart = restMatrix(fieldPart).invert(), partNames = Array.isArray(field.header?.parts) ? field.header.parts : null;
    const stats = [];
    for (const name of names) {
      const part = model.byName.get(name);
      if (!part?.object.geometry?.attributes.position || !part.object.parent) continue;
      // Nodes of the same part where the asset says which part each node is on (vineRobot), else any node.
      const k = partNames ? partNames.indexOf(name) : -1;
      const accept = k >= 0 && field.partIndex ? (i) => field.partIndex[i] === k : null;
      const built = skinGeometry(part.object.userData.steering?.fine || part.object.geometry, toFieldPart.clone().multiply(restMatrix(part)), fe, data.field.axial, accept);
      const mesh = new THREE.Mesh(built.geometry, fieldMaterial({ skin: true }));
      mesh.name = `tour-fea-skin:${name}`; mesh.castShadow = false; mesh.receiveShadow = false;
      mesh.renderOrder = 1; mesh.matrixAutoUpdate = false; mesh.visible = false;
      part.object.parent.add(mesh);
      field.skins.push({ mesh, part });
      stats.push({ part: name, vertices: built.vertices, missing: built.missing, maxDistance: built.maxDistance, p99Distance: built.p99Distance });
    }
    field.skinStats = stats;
  }
  // The parts a field beat takes off the stage (beat.field.clear: { parts, out, in }, seconds into the beat): 1 as
  // usual, fading to 0 over out (gone: not drawn), back over in. A function of the tour time, like the rest.
  const ease = (u) => { const v = Math.max(0, Math.min(1, u)); return v * v * (3 - 2 * v); };
  // 2026-12-15: a beat may also list its own (beat.clear: [{ parts | except, out, in }]; except: every model part but
  // these names or groups), so a making beat shows its part alone. Returns each cleared part's shown fraction.
  // (seven-tours-20261223: once: a file of the tour's own models; the parts stay until it is on the stage.)
  // scanner-parts-20261224 (clear: { dissolve: true }): its parts come and go as a grain of their own opaque material (ditherMaterial) and not
  // see-through. A whole machine drawn see-through shows its parts' insides, and jumps to its outsides in the picture in which it is all there.
  const dissolved = new Set(timeline.beats.flatMap((beat) => (beat.clear || []).filter((spec) => spec.dissolve).flatMap((spec) => spec.parts || [])));
  const grainOf = (part, own) => (part.clearGrain?.material === own ? part.clearGrain : (part.clearGrain = { material: own, fade: (Array.isArray(own) ? own : [own]).map(ditherMaterial) })).fade;
  function clearAt(t, still) {
    const beat = timeline.beats[beatIndexAt(timeline, t)], specs = beat?.clear || (beat?.field?.clear ? [beat.field.clear] : null);
    if (!specs || !model || t < beat.start || t > beat.end) return null;
    const local = t - beat.start, ramp = ([a, b]) => (still ? (local >= a ? 1 : 0) : ease((local - a) / (b - a)));
    const shown = new Map();
    // (aura-20261223: `front`, see depthFirst)
    shown.front = new Set();
    // (javelin-20261223: `paper`, see applyClear)
    shown.paper = new Set();
    for (const spec of specs) {
      if (spec.once && !assets?.live.has(spec.once)) continue;
      let value = spec.out ? 1 - ramp(spec.out) : 0;
      // (floor, 2026-12-15: a part kept see-through rather than gone: steering's shaft round its cross screws)
      if (spec.floor) value = Math.max(value, spec.floor);
      if (spec.in) value = Math.max(value, ramp(spec.in));
      const names = spec.parts || model.parts.filter((part) => !part.spec && !spec.except.includes(part.name) && !spec.except.includes(part.group)).map((part) => part.name);
      for (const name of names) {
        const least = shown.get(name) ?? 1;
        if (value < least) shown.paper[spec.paper ? 'add' : 'delete'](name);
        shown.set(name, Math.min(least, value));
        if (spec.front) shown.front.add(name);
        if (spec.dissolve) (shown.grain ||= new Set()).add(name);
      }
    }
    return shown;
  }
  // A fading part's see-through copy of its own material, veiled in its own shader as the composite veils
  // the drawn frame (white over its shaded colour, by its context weight): while it fades it is left out of
  // the veil's G-buffer, so the parts behind it keep their own veil (fix2/c).
  function fadeMaterial(material) {
    const clone = Object.assign(material.clone(), { transparent: true, depthWrite: false });
    clone.userData.tourVeil = { value: 0 };
    // (a material whose soft edges are shares of a pixel's samples, the carbon seat's frayed cloth: while it fades they are its alpha)
    if (clone.alphaToCoverage) Object.assign(clone, { alphaToCoverage: false, blending: THREE.NormalBlending });
    // (machining-20261216: a machine part's fade comes along, its uniforms shared)
    const hooks = material.userData.tourHooks || [];
    // (vine-robot-20261223: and a slot's own finish, studio-finishes-20261223.js: a see-through wall fades as the wall it is)
    const finish = finishOf(material);
    clone.onBeforeCompile = (shader, renderer) => {
      for (const hook of hooks) hook(shader, renderer);
      finish?.patch(shader, renderer);
      shader.uniforms.uTourVeil = clone.userData.tourVeil;
      shader.fragmentShader = shader.fragmentShader.replace('void main() {', 'uniform float uTourVeil;\nvoid main() {')
        .replace(/\}\s*$/, '\tgl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.0), uTourVeil);\n}\n');
    };
    clone.customProgramCacheKey = () => (hooks.length ? `tour-fade-veil|${material.userData.tourHookKey}` : 'tour-fade-veil') + (finish ? `|${finish.key}` : '');
    return clone;
  }
  // realism-20261217 (machines): a tour part that asks (its spec's `dissolve`: steering's shaft bar, which comes in with
  // its lathe) comes and goes as a screen-door dither of its own opaque material rather than a see-through copy: a fine
  // grain (interleaved gradient noise in screen pixels, fixed, so no flicker), the drawn pixels lightened toward the page
  // as it goes, as the shop look's parts do. Its hooks run as its own material's.
  function ditherMaterial(material) {
    const clone = material.clone();
    clone.userData.tourDither = { value: 1 };
    const hooks = material.userData.tourHooks || [], finish = finishOf(material);
    clone.onBeforeCompile = (shader, renderer) => {
      for (const hook of hooks) hook(shader, renderer);
      finish?.patch(shader, renderer);
      shader.uniforms.uTourDither = clone.userData.tourDither;
      shader.fragmentShader = shader.fragmentShader
        .replace('void main() {', 'uniform float uTourDither;\nvoid main() {\n\tif (fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715)))) >= uTourDither) discard;')
        .replace(/\}\s*$/, '\tgl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.0), 0.6 * (1.0 - uTourDither));\n}\n');
    };
    clone.customProgramCacheKey = () => (hooks.length ? `tour-dither|${material.userData.tourHookKey}` : 'tour-dither') + (finish ? `|${finish.key}` : '');
    return clone;
  }
  // aura-20261223: parts cleared with `front: true` fade as one body: the depth of them all goes in first, so each pixel shows the
  // nearest of their surfaces alone, and no wall or part of theirs behind it. (Copies placed per instance fade as before.)
  function depthFirst(part, entry) {
    if (part.object.isInstancedMesh) return;
    if (!entry.front) {
      const { side } = Array.isArray(entry.material) ? entry.material[0] : entry.material;
      entry.front = Object.assign(new THREE.Mesh(part.object.geometry, new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true, side, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 })), { name: 'tour-depth', renderOrder: 2.5, matrixAutoUpdate: false, raycast() {} });
      part.object.add(entry.front);
    }
    entry.front.geometry = part.object.geometry; entry.front.visible = true;
  }
  // (vine-full, 2026-12-24, for a rig that asks: `solidFade`, which names the tour's own parts that go with them) The model's parts that fade together are seen through as one solid thing: their depth is laid down
  // first, without colour, and only what is in front of all the others is drawn. Without it each covers what was drawn before it, sorted whole by its middle, and in
  // the fade's first picture the small parts on a large one are gone and what is inside it shows. (A see-through wall is left out: what stands in it is to be seen.)
  let depthLooks = null;
  function depthOf(part) {
    if (part.depth) return part.depth;
    depthLooks ||= [THREE.FrontSide, THREE.DoubleSide].map((side) => new THREE.MeshBasicMaterial({ colorWrite: false, side, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 }));
    const own = part.object.material, both = (Array.isArray(own) ? own : [own]).some((material) => material.side === THREE.DoubleSide);
    const mesh = new THREE.Mesh(part.object.geometry, depthLooks[both ? 1 : 0]);
    mesh.matrixAutoUpdate = false; mesh.visible = false; mesh.renderOrder = 2.9; mesh.frustumCulled = part.object.frustumCulled; mesh.raycast = () => {};
    part.object.add(mesh);
    return part.depth = mesh;
  }
  function applyClear(state) {
    const clear = state.free || state.ended ? null : clearAt(state.t, state.still);
    field.fading = []; field.grains = null;
    for (const mesh of field.solid.splice(0)) mesh.visible = false;
    let digest = '';
    for (const [part, entry] of field.cleared) {
      if (entry.front) entry.front.visible = false;
      if (clear && (clear.get(part.name) ?? 1) < 1) continue;
      // (vine-full, 2026-12-24: a wall of the package's own that the pose has made clearer keeps that look; it is not this list's to give back)
      if (part.spec || !part.fadeMaterial || part.object.material !== part.fadeMaterial) { part.object.material = entry.material; part.object.renderOrder = entry.renderOrder; }
      // (and what the pose of the moment sought to has away stays away)
      if (entry.hidden) { part.object.visible = !part.away && (part.posed ?? true); entry.hidden = false; }
    }
    field.clearShown = 1;
    if (!clear || !model) return;
    for (const [name, shown] of clear) {
      digest += `${shown},`;
      if (shown >= 1) continue;
      const part = model.byName.get(name);
      if (!part) continue;
      let entry = field.cleared.get(part);
      // (vine-full, 2026-12-24: a wall of the package's own that the pose has made clearer wears its see-through copy when it is first asked for here. What is
      // its own is what that copy was made from: kept as its own, the copy stayed on the wall ever after, for whoever let the tour play and sought nothing)
      const base = part.baseMaterial || entry?.material || part.object.material, walled = !part.spec && Boolean(filmOf(base));
      if (!entry) field.cleared.set(part, entry = { material: walled ? base : part.object.material, renderOrder: walled ? FILM_RENDER_ORDER : part.object.renderOrder, fade: null, hidden: false });
      const weight = weights[part.index], grain = Boolean(clear.grain?.has(name));
      if (!grain || shown <= 0) weights[part.index] = 0;
      if (shown <= 0) {
        part.object.material = entry.material; part.object.renderOrder = entry.renderOrder;
        part.object.visible = false; entry.hidden = true;
        continue;
      }
      if (entry.hidden) { part.object.visible = !part.away && (part.posed ?? true); entry.hidden = false; }
      if (clear.front.has(name) && part.object.visible) depthFirst(part, entry);
      // Fading: drawn after the field (over it, as it stands in front of it), see-through by `shown`.
      if (entry.fade && entry.grain !== grain) entry.fade = null;
      entry.grain = grain;
      if (!entry.fade && grain) entry.fade = grainOf(part, entry.material);
      if (!entry.fade) entry.fade = part.clearFade?.material === entry.material ? part.clearFade.fade : (Array.isArray(entry.material) ? entry.material : [entry.material]).map(fadeMaterial);
      const own = Array.isArray(entry.material) ? entry.material : [entry.material];
      // (and such a wall goes from as clear as the pose has it, after what stands inside it)
      const as = shown * (walled ? part.clearness ?? 1 : 1);
      // (seven-tours-20261223, opt-in: a clear entry's `paper`: the part goes to the page's own white as a solid, its front hiding its inside,
      // rather than see-through; its last eighth lifts that white off whatever stands behind it.)
      const paper = clear.paper.has(name);
      entry.fade.forEach((material, i) => { if (grain) { material.userData.tourDither.value = shown; return; } material.depthWrite = paper; material.opacity = (own[i].opacity ?? 1) * (paper ? Math.min(1, 8 * shown) : as); material.userData.tourVeil.value = paper ? Math.min(1, (1 - shown) / 0.875) : VEIL * weight; });
      part.object.material = Array.isArray(entry.material) ? entry.fade : entry.fade[0];
      part.object.renderOrder = grain ? entry.renderOrder : walled ? 3.1 : 3;
      if (grain) { (field.grains ||= new Map()).set(part.object, shown); continue; }
      field.fading.push(part.object);
      if (data.rig?.solidFade && !walled && !part.spec) field.solid.push(depthOf(part));
    }
    // (and the tour's own parts that go with them, faded by the pose: those the rig names)
    if (field.solid.length) for (const part of partFading) if (part.spec && part.clearness > 0 && data.rig.solidFade(part.name)) field.solid.push(depthOf(part));
    for (const mesh of field.solid) { mesh.geometry = mesh.parent.geometry; mesh.visible = true; }
    field.clearShown = digest;
  }
  function applyField(state) {
    field.state = state.free || state.ended ? { index: -1, sweep: 0, stress: 0, mix: 0 } : fieldAt(timeline, state.t, { still: state.still });
    const beat = timeline.beats[field.state.index];
    applyClear(state);
    if (!field.mesh && field.geometry && model) {
      const part = model.byName.get(timeline.beats.find((item) => item.field)?.field.part);
      if (part?.object.parent) {
        field.mesh = new THREE.Mesh(field.geometry, fieldMaterial({ lift: 0 }));
        field.mesh.name = 'tour-fea-field'; field.mesh.castShadow = false; field.mesh.receiveShadow = false;
        field.mesh.renderOrder = 2; field.mesh.matrixAutoUpdate = false; field.mesh.visible = false;
        field.part = part;
        part.object.parent.add(field.mesh);
        const started = performance.now();
        buildSkins(part);
        field.skinMs = Math.round(performance.now() - started);
        unwarmed.push([field.mesh, part], ...field.skins.map((skin) => [skin.mesh, skin.part]));
      }
    }
    if (!field.mesh) return;
    const show = Boolean(beat) && field.state.mix > 0;
    field.mesh.visible = show;
    for (const skin of field.skins) skin.mesh.visible = show && skin.part.object.visible;
    if (!show) return;
    field.mesh.matrix.copy(field.part.object.matrix);
    field.mesh.matrixWorldNeedsUpdate = true;
    for (const skin of field.skins) { skin.mesh.matrix.copy(skin.part.object.matrix); skin.mesh.matrixWorldNeedsUpdate = true; }
    // The lift in view units: source units times the model's own scale in the scene.
    const scale = field.part.object.parent.matrixWorld.getMaxScaleOnAxis() || 1;
    for (const mesh of [field.mesh, ...field.skins.map((skin) => skin.mesh)]) {
      const uniforms = mesh.material.uniforms;
      uniforms.uSweep.value = field.state.sweep; uniforms.uStress.value = field.state.stress; uniforms.uMix.value = field.state.mix;
      if (mesh === field.mesh) uniforms.uLift.value = (data.field.lift || 0) * scale;
    }
  }
  // navigator-20261215: the field layers' first draw, done once where nobody sees it. On this machine's GPU the first
  // frame that drew a field's layers (its FE surface over its parts' skins) came out slightly different from every
  // later frame of the same pose: a few pixels where the lifted FE surface and a part's own surface sit within the lift
  // of each other showed the other layer (1 level in b322b692's framing of beats 07 and 08; up to 13 levels on 3 pixels
  // in the closer framing here), so a hold looked different the first time it was reached. The scene state, uniforms
  // and GL state were the same in both frames (the cause looks to be below WebGL; not proven). So when the layers are
  // built they are drawn once, all of them, in the current camera, and the frame is then drawn again as usual (the
  // canvas is cleared for it, so this draw is never shown).
  // machining-20261216: a rig that asks (steering) has its own parts' materials, and their see-through copies, compiled
  // when the model is first drawn, so no beat's start waits on a shader (the Fabrication chapter's machines, its weld's
  // glow, pool, rod, tint and light). Hidden parts are compiled too (the renderer's compile walks the whole scene).
  // Round 4: the model's own parts too. Their see-through copies are made here and kept (applyClear takes them), so
  // the Fabrication chapter's first frame, which fades the whole model, links no program (without this a first visit
  // waited about half a second there at 1440 for four of them, the matte plate's two among them).
  function precompileParts(renderer, scene, camera) {
    model.compiled = true;
    const tourParts = model.parts.filter((part) => part.spec && !part.spec.material?.overlay && !part.spec.instances);
    const modelParts = model.parts.filter((part) => !part.spec && part.object.material);
    const swapped = [];
    for (const part of tourParts) {
      if (!part.baseMaterial) part.baseMaterial = part.object.material;
      if (!part.fadeMaterial) part.fadeMaterial = (part.spec.dissolve ? ditherMaterial : fadeMaterial)(part.baseMaterial);
    }
    for (const part of modelParts) {
      const own = part.object.material;
      if (part.clearFade?.material !== own) part.clearFade = { material: own, fade: (Array.isArray(own) ? own : [own]).map(fadeMaterial) };
    }
    const compile = (renderer.compileAsync || renderer.compile).bind(renderer);
    try {
      compile(scene, camera)?.catch?.(() => {});
      for (const part of tourParts) { swapped.push([part, part.object.material]); part.object.material = part.fadeMaterial; }
      for (const part of modelParts) { swapped.push([part, part.object.material]); part.object.material = Array.isArray(part.clearFade.material) ? part.clearFade.fade : part.clearFade.fade[0]; }
      compile(scene, camera)?.catch?.(() => {});
    } catch { /* a compile that fails is left to the first draw */ } finally {
      for (const [part, material] of swapped) part.object.material = material;
      counts.precompiled = (counts.precompiled || 0) + 1;
    }
  }
  function warmLayers(renderer, scene, camera) {
    const layers = unwarmed.splice(0), saved = layers.map(([mesh]) => ({ visible: mesh.visible, culled: mesh.frustumCulled, matrix: mesh.matrix.clone(), mix: mesh.material.uniforms.uMix.value, sweep: mesh.material.uniforms.uSweep.value }));
    for (const [mesh, part] of layers) {
      mesh.visible = true; mesh.frustumCulled = false;
      mesh.matrix.copy(part.object.matrix); mesh.matrixWorldNeedsUpdate = true;
      mesh.material.uniforms.uMix.value = 1; mesh.material.uniforms.uSweep.value = 1;
    }
    // (wow-20261222) The layers alone: the model's own parts wait for the frame's draw. Drawn here before the first shadow map exists
    // they were refused one by one (52 WebGL warnings a load); after it they were a second whole draw for nothing.
    const parts = model.parts.filter((part) => part.object.visible && !layers.some(([mesh]) => mesh.parent === part.object));
    for (const part of parts) part.object.visible = false;
    const shadows = renderer.shadowMap?.needsUpdate;
    if (renderer.shadowMap) renderer.shadowMap.needsUpdate = false;
    try { renderer.render(scene, camera); } finally {
      if (renderer.shadowMap) renderer.shadowMap.needsUpdate = shadows;
      for (const part of parts) part.object.visible = true;
      layers.forEach(([mesh], i) => {
        const was = saved[i];
        mesh.visible = was.visible; mesh.frustumCulled = was.culled; mesh.matrix.copy(was.matrix); mesh.matrixWorldNeedsUpdate = true;
        mesh.material.uniforms.uMix.value = was.mix; mesh.material.uniforms.uSweep.value = was.sweep;
      });
      counts.warmed += layers.length;
      director.invalidate();
    }
  }
  // The cross screws' field (2026-12-15): attached to the shaft's parent with the shaft's transform, like the shaft's
  // own; the stress fills both of the material's slots, fully wiped in, swept on across the screen.
  function applyScrews(state) {
    screws.state = state.free || state.ended ? { index: -1, sweep: 0, stress: 0, mix: 0 } : fieldAt(timeline, state.t, { still: state.still, key: 'screwField' });
    if (!screws.mesh && screws.geometry && model) {
      const part = model.byName.get(data.screwField.part);
      if (part?.object.parent) {
        screws.mesh = new THREE.Mesh(screws.geometry, fieldMaterial({ lift: 0 }));
        screws.mesh.name = 'tour-fea-screws'; screws.mesh.castShadow = false; screws.mesh.receiveShadow = false;
        screws.mesh.renderOrder = data.screwField.over ? 4 : 2; screws.mesh.matrixAutoUpdate = false; screws.mesh.visible = false;
        screws.part = part;
        part.object.parent.add(screws.mesh);
        unwarmed.push([screws.mesh, part]);
      }
    }
    if (!screws.mesh) return;
    const show = screws.state.mix > 0;
    screws.mesh.visible = show;
    if (!show) return;
    screws.mesh.matrix.copy(screws.part.object.matrix);
    screws.mesh.matrixWorldNeedsUpdate = true;
    const scale = screws.part.object.parent.matrixWorld.getMaxScaleOnAxis() || 1, uniforms = screws.mesh.material.uniforms;
    uniforms.uSweep.value = screws.state.sweep; uniforms.uStress.value = data.screwField.fields.length > 1 ? screws.state.stress : 1; uniforms.uMix.value = screws.state.mix; // (rotor-v3-20270107: two fields wipe as the first asset's do)
    uniforms.uLift.value = (data.screwField.lift || 0) * scale;
  }

  // wow-20261221 (tour.light.steady: { parts, reflect, lift }): the named dark parts' materials (and so every part that
  // shares one: in the steering model all eleven black printed parts share the plate's) mirror less of the softbox
  // room (reflect: the share they keep) and are lifted a little (lift), by as much as that room is on, so a black plate is
  // the same dark grey whichever way it faces. At softbox 0 their own numbers are put back.
  const steadied = new Map();
  function steadyTones(mix) {
    const spec = data.light?.steady;
    if (!spec || !model) return;
    for (const name of spec.parts) for (const material of [model.byName.get(name)?.object.material].flat()) {
      if (!material?.isMeshPhysicalMaterial) continue;
      let own = steadied.get(material);
      if (!own) { if (!(mix > 0)) continue; steadied.set(material, own = { mirror: material.specularIntensity, glow: material.emissiveIntensity }); }
      material.specularIntensity = own.mirror * (1 - (1 - spec.reflect) * mix);
      material.emissiveIntensity = own.glow + spec.lift * mix;
    }
  }
  const unsteady = () => { for (const [material, own] of steadied) { material.specularIntensity = own.mirror; material.emissiveIntensity = own.glow; } steadied.clear(); };

  // ---- a tour's further tools (toolkit-20261223: marks, a figure or chart panel, an even tint, pale copies; tour.toolkit, set
  // by its own data module: project-model-tour-toolkit-20261223.js). Null for every other tour. ----
  let captionTop = null;
  const captionTopOf = () => (captionTop ??= tour.caption.getBoundingClientRect().top - section.querySelector('.tour-frame').getBoundingClientRect().top);
  const holdTools = new THREE.OrthographicCamera();
  const tools = data.toolkit?.director({ THREE, timeline, overlay, before: leaderGroup, toWorld, aimPoint, dressed: (material, key, hook) => addHook(hookedCopy(material), key, hook),
    layout: () => layout, layoutKey: () => layoutKey, narrow: () => tour.phone(), invalidate: () => director.invalidate(), legendPlace, panelOf: (beat) => keys[timeline.keyOf[beat.index]]?.panel || null,
    beatAt: (t) => timeline.beats[beatIndexAt(timeline, t)] || null, channel: (name, t) => channelAt(timeline, t, name),
    poseAt: (t) => poseOf(wheelAt(timeline, t), t, true), poseWith: (channels, t) => (model.rig ? data.rig.pose(model.rig, { wheel: wheelAt(timeline, t), channels: { ...(rigChannels ? channelsAt(t) : {}), ...channels }, t, still: true, channelsAt, ...(assets ? { assets: assets.live } : {}) }) : { wheel: 0 }),
    captionTop: captionTopOf,
    holdCamera(beat) { holdTools.near = lastCamera?.near ?? 0.1; holdTools.far = lastCamera?.far ?? 100; applyCamera(holdTools, null, cameraState(beat.holdTime)); return holdTools; },
    // Where the beat's own leader runs, near enough for a name to keep off it: from where the stylesheet puts the words, whatever they are.
    leaderAt(beat, camera, pose) {
      if (!beat.leader) return null;
      const { zone, width, height } = layout, from = zone.caption ? { right: zone.captionX + zone.caption, titleMid: captionTopOf() + 35 } : { left: zone.left, right: width - zone.left, boxRight: width, textTop: height + 40 };
      return leaderPoints(beat, leaderDotAt(beat, camera, pose), from).map(({ x, y }) => [x, y]);
    },
    // Where a part stands in a pose (null: it is not there), as applyPose puts it.
    placeOf(part, pose) {
      const next = (model.rig && data.rig.transform(model.rig, pose, part)) || { position: part.position, quaternion: part.quaternion }, moved = explodeOffset(pose.exploded, part.name, part.group);
      if (next.visible === false) return null;
      const place = new THREE.Matrix4().compose(new THREE.Vector3().fromArray(next.position), new THREE.Quaternion().fromArray(next.quaternion), new THREE.Vector3().fromArray(next.scale || part.scale));
      if (moved) { place.elements[12] += moved[0]; place.elements[13] += moved[1]; place.elements[14] += moved[2]; }
      if (!part.kit) return place;
      if (part.spec.nodes) { part.kit.posed = null; part.kit.set(part.spec.nodes(pose.channels || {}, pose)); }
      return part.shown ? place.multiply(part.local) : null;
    } }) || null;

  let lastState = null, lastPose = null, lastCamera = null;
  // What the last WebGL frame showed (camera, pose, drawing weights). While a beat holds, the
  // captions, leader and drafting still move but the model and camera do not: those frames
  // repaint the page layers only and leave the last WebGL frame on screen.
  let frameSignature = '', drawnSignature = '';
  const counts = { renders: 0, pageOnly: 0, warmed: 0 };
  // v2: exact values (no rounding). A frame drawn a hair before a camera move lands (smootherstep is flat
  // there: within 1e-6 of the key) used to match the landed frame and stand in for it; at the tour's
  // supersampled density that last hair could still move a pixel by one level.
  function signatureOf(camera, state) {
    const view = camera.matrixWorld.elements, projection = camera.projectionMatrix.elements;
    let text = `${layoutKey}|${lastWheel}|${lastPoseKey}|${lastMotionKey}|${motion.progress}|${state.free ? 1 : 0}|${lines ? 1 : 0}|${field.mesh?.visible ? `${field.state.sweep},${field.state.stress},${field.state.mix}` : '-'}|${field.clearShown ?? 1}|${screws.mesh?.visible ? `${screws.state.sweep},${screws.state.mix}` : '-'}|`;
    for (let i = 0; i < 16; i++) text += `${view[i]},${projection[i]},`;
    if (lines) for (const part of model.parts) text += `${weights[part.index]},`;
    for (const { film } of model.films) text += `${film.veil.value},`;
    if (light?.state) text += `|${Object.values(light.state)}`;
    if (occlusion) text += `|${hush.amount}`;
    if (tools) text += `|${tools.signature()}`;
    return text;
  }
  // Captions, drafting and the leader: page layers over the canvas, from the current camera.
  function paintPage(camera, state, pose) {
    lastCamera = camera;
    const captionState = state.free ? { index: -1, parts: [], leader: 0 } : tour.paintCaption(state) || { index: -1, leader: 0 };
    // navigator-20261215: every caption holds the stylesheet's one place on wide stages (the keys' captionX is that
    // place); the renderer no longer moves it per beat.
    paintOverlays(camera, state, pose);
    paintLeader(camera, state, pose, captionState);
    section.dataset.tourBeat = String(state.ended ? -1 : beatIndexAt(timeline, state.t));
  }
  let lastT = null, lastDrawn = 0; // (stage-20270118: the time of the last picture asked for, for the shade's watch)
  let held = false; // the last picture was kept while something it needs was on its way
  // ---- (steering-wow-20261221, the fix round) A phone's shadows ----
  // The stage's shadow map is 512 across on a small window, 1024 on others, with one offset for both, and round steel that lies nearly along the light
  // was striped by its own shadow there. A tour with a light track lifts the offset for the small map (SMALL_SHADOW times the stage's own); the
  // stage's number is put back for the larger one. (wow-20261222: and while the page's own light is on, so frame 0, the end and the
  // model at rest are the page's picture to the pixel, as on every other project)
  const SMALL_SHADOW = 5;
  let keyLight = null, liftedTo = null;
  function smallShadow(renderer, scene, lit) {
    if (!timeline.light) return;
    if (!keyLight) scene.traverse((light) => { if (light.isDirectionalLight && light.castShadow) keyLight ||= light; });
    const shadow = keyLight?.shadow, small = lit && shadow?.mapSize.x < 1024, lifted = liftedTo !== null && shadow?.normalBias === liftedTo;
    if (!shadow || small === lifted) return;
    shadow.normalBias = small ? liftedTo = shadow.normalBias * SMALL_SHADOW : liftedTo / SMALL_SHADOW;
    if (renderer.shadowMap) renderer.shadowMap.needsUpdate = true;
  }
  const director = {
    beforeRender({ renderer, scene, camera, controls, nodes, manifest, sourceView, time }) {
      if (disposed || !nodes?.length) return false;
      firstDrawn(); // (left over from a frame that was not drawn after all)
      ensureModel(nodes, manifest);
      tools?.dress(model);
      if (finishes) for (const part of model.parts) finishes.dress(part);
      deferredContext = { renderer, scene, camera };
      if (data.rig?.precompile && !model.compiled && !data.rig.deferParts) precompileParts(renderer, scene, camera);
      // (merge round, the start: a deferring rig's first frame asks for every program the scene has then at once, so the
      // browser links them side by side and the first draw waits for the slowest rather than for each in turn, as
      // precompileParts above does for its whole scene; a cold first visit drew 14 programs one after another)
      if (data.rig?.deferParts && !model.firstAsked) {
        model.firstAsked = true;
        try { (renderer.compileAsync || renderer.compile).call(renderer, scene, camera)?.catch?.(() => {}); } catch { /* left to the first draw */ }
        openingFades();
      }
      // (realism-20261217: a few milliseconds a frame for the parts' deferred bakes, after the first frame)
      const waiting = model.bakes.length > 0 && shownUnbaked();
      if (model.bakes.length && counts.renders) bakeParts(waiting ? BAKE_SHOWN_MS : 4);
      const told = tour.frame(time), at = told.ended || told.free ? told.t : cutTime(timeline, told.t);
      // (steering-wow-20261221, the fix round: never a frame from inside a cut)
      const state = at === told.t ? told : { ...told, t: at };
      if (!ensureLayout(sourceView)) return state.playing;
      smallShadow(renderer, scene, !state.ended && Boolean(lightAt(timeline, state.t)));
      if (deferredLeft() && needsDeferred(state.t)) {
        runDeferred(performance.now() + CATCH_UP_MS);
        if (deferredLeft()) { tour.stall?.(true); counts.stalled = (counts.stalled || 0) + 1; held = true; return 'tick'; }
      }
      if (assets && readyAssets(state)) { tour.stall?.(true); counts.stalled = (counts.stalled || 0) + 1; held = true; return 'tick'; }
      tour.stall?.(false);
      // Exploring freely during a making beat (steering's second chapter) shows the assembled model at rest.
      const rest = state.ended || (state.free && (channelsActive(state.t) || Boolean(explodeAt(timeline, state.t))));
      // (machining-20261216: a reduced-motion still, or the tour held at a beat's dwell, is a still picture: steering's
      // chips are not drawn in it)
      const settled = state.still || (!state.playing && timeline.beats.some((beat) => beat.holdTime === state.t));
      if (fine) applyFine(renderer, state);
      const pose = applyPose(renderer, rest ? 0 : wheelAt(timeline, state.t), rest ? 0 : state.t, rest ? false : settled);
      applyMotion(state);
      // Context weights (0 solid, 1 drawing); exploring freely shows the solid model.
      let any = false, shadowSet = '';
      for (const part of model.parts) {
        const weight = state.free || state.ended ? 0 : lineWeight(timeline, state.t, part.name, part.group);
        weights[part.index] = weight;
        if (weight > 0) any = true;
        const cast = part.castShadow && weight < .5;
        if (part.object.castShadow !== cast) part.object.castShadow = cast;
        shadowSet += cast ? '1' : '0';
      }
      // wow-20261221 (tour.unshadowed: { parts, at }): a part alone on the stage in a close view takes no shadow while at() says
      // so: nothing casts on it, and from this near the shadow map's own steps drew bands across it.
      if (data.unshadowed) {
        const off = !state.free && !state.ended && data.unshadowed.at(state.t, timeline);
        for (const name of data.unshadowed.parts) { const object = model.byName.get(name)?.object; if (!object) continue; object.userData.tourReceives ??= object.receiveShadow; object.receiveShadow = object.userData.tourReceives && !off; }
      }
      if (shadowSet !== lastShadowSet) { lastShadowSet = shadowSet; if (renderer.shadowMap) renderer.shadowMap.needsUpdate = true; }
      // A fading tour part carries its veil in its own shader (as a cleared part does).
      for (const part of partFading) { part.fadeMaterial.userData.tourVeil.value = VEIL * weights[part.index]; weights[part.index] = 0; }
      // (vine-robot-20261223: a see-through wall takes its veil in its own shader and stays out of the veil's G-buffer, so what stands inside it keeps its own)
      for (const { film, index } of model.films) { film.veil.value = VEIL * weights[index]; weights[index] = 0; }
      lines = any ? weights : null;
      applyField(state);
      applyScrews(state);
      if (!state.free) applyCamera(camera, controls, state.ended ? keys[0] : cameraState(state.t));
      else if (camera.userData.tourLens) applyCamera(camera, controls, { ...cameraState(state.t), lens: 0 });
      if (unwarmed.length) warmLayers(renderer, scene, camera);
      tools?.stage(state, scene);
      if (light?.ready) { light.apply(renderer, scene, light.state = state.ended ? null : lightAt(timeline, state.t), camera); steadyTones(light.state?.softbox || 0); }
      if (data.stage && (data.stage.full || data.stage.occlusion)) { // (a soft edge alone needs nothing here)
        // (only the wait after a drawn picture counts, while the tour plays on)
        watch?.frame(state.playing && lastT !== null && state.t > lastT && state.t - lastT < 1 && (watch.off || counts.renders > lastDrawn) ? performance.now() : null);
        lastT = state.t; lastDrawn = counts.renders;
        applyStage(renderer, scene, camera, state);
      }
      if (assets?.live.size && assets.kit.library()?.frame) {
        const shown = model.parts.filter((part) => part.kit && part.object.visible);
        if (shown.length) assets.kit.library().frame({ camera, materials: [...new Set(shown.map((part) => part.object.material))], light: light?.state || null });
      }
      lastState = state; lastPose = pose;
      if (state.playing) drawFirst();
      paintPage(camera, state, pose);
      // Free exploration: OrbitControls move the camera, so never match a drawn frame.
      frameSignature = state.free ? '' : signatureOf(camera, state);
      // (realism-20261217: a shown part still baking keeps the frames coming, still or paused, until its occlusion is in)
      if (waiting || (model.bakes.length > 0 && shownUnbaked())) { frameSignature = ''; return true; }
      // (wow-20261221: after a wait the page has already used up the seek's own redraw on the last picture, and a paused
      // tour asks for no other: this one is drawn)
      if (held) { held = false; return true; }
      if (!state.playing) return false;
      // Same picture as the last drawn frame: keep the clock running, skip the WebGL frame
      // (studio-inspector.js draws anyway when something else made it dirty).
      if (frameSignature && frameSignature === drawnSignature) { counts.pageOnly += 1; return 'tick'; }
      return true;
    },
    afterRender({ renderer, scene, camera }) {
      if (disposed || !model || !layout || !lastState) return false;
      lastCamera = camera;
      firstDrawn();
      if (hush?.amount > 0) occlusion.apply(renderer, hush.amount);
      if (lines) {
        if (!director.pass) director.pass = createLinePass();
        director.pass.draw({ renderer, scene, camera, parts: model.parts, weights: lines, grains: field.grains, hide: [...(field.mesh ? [field.mesh, ...field.skins.map((skin) => skin.mesh)] : []), ...(screws.mesh ? [screws.mesh] : []), ...field.fading, ...partFading.map((part) => part.object), ...model.films.map((wall) => wall.object),
          // (machining-20261216: the chips are copies placed per instance, which the line pass's shader does not read)
          ...model.parts.filter((part) => part.spec?.instances).map((part) => part.object), ...model.unlined], mask: tools?.masked });
      }
      tools?.after({ renderer, camera });
      drawnSignature = frameSignature;
      counts.renders += 1;
      if (data.rig?.warmHidden && model.built && !model.uploadAsked && !lastState?.still) {
        model.uploadAsked = true;
        warmHidden(model, renderer).catch(() => {});
      }
      if (counts.renders === 1 && data.rig?.prepareStep) prepHandle = idleCall(prepareRig);
      if (deferredHandle === null && deferredLeft()) deferredHandle = idleCall(deferredWork);
      if (!director.pass && data.rig?.deferParts && !deferredLeft() && renderer.compileAsync) {
        director.pass = createLinePass();
        idleCall(() => { if (!disposed && model) director.pass.warm({ renderer, camera, part: model.parts[0] }); });
      }
      if (fine?.state === 'idle') { fine.state = 'asked'; idleCall(() => { if (!disposed) askFine(); }); }
      if (assets && !assets.asked && !lastState?.still) idleCall(() => { if (!disposed && !assets.asked) askAssets(); });
      return false;
    },
    attach(next) { inspector = next; tour.connect(director); },
    invalidate() { inspector?.invalidate(); },
    revealed() { tour.revealed(); },
    status(state) { if (state === 'error') tour.fail('model'); },
    // The model's source motion has loaded, or failed to: a tour that needs it may start, or gives up.
    motionStatus({ ready = false, error = false } = {}) { if (ready || error) { motion.ready = ready; tour.motionSettled({ error: !ready }); director.invalidate(); } },
    setFree(value) {
      free = Boolean(value);
      if (!free) layoutKey = '';
      director.invalidate();
    },
    // (merge round) deferred: the second chapter's parts, keys, compiles or bakes are still being made after the first frame
    getState() { return { ...(fine ? { fine: { state: fine.state, k: fine.k, parts: fine.parts } } : {}), layout, keys: keys.map((key) => key && { target: key.target.toArray(), z: key.z.toArray(), viewHeight: key.viewHeight, panel: key.panel || null }), wheel: lastWheel, lines: !!lines, free, frames: { ...counts }, deferred: deferredLeft() }; },
    // QA: the ripple plots as last drawn (the panel, the trace's input angle and span, the dot's speed ratio).
    rippleState() { return { ...plot.last, shown: Boolean(plot.canvas && Number(plot.canvas.style.opacity) > 0), canvas: plot.canvas ? { width: plot.canvas.width, height: plot.canvas.height, cssWidth: parseFloat(plot.canvas.style.width), cssHeight: parseFloat(plot.canvas.style.height) } : null }; },
    // QA: the figure panel as last drawn (its rectangle, each figure's box and whether its image has decoded).
    figureState() {
      // Whether each image has decoded, read now (the panel records its layout when it draws).
      const figures = (figureState.last?.figures || []).map((item) => { const probe = figureState.loaded.get(item.src); return { ...item, decoded: Boolean(probe?.complete && probe.naturalWidth > 0) }; });
      return { ...figureState.last, figures, shown: Boolean(figureState.last && figureState.last.f > 0 && [...pool.values()].some((node) => node.tagName === 'image' && Number(node.style.opacity) > 0)) };
    },
    // QA: the source motion as last sought (its channel, progress, and whether it has loaded).
    motionState() { return { channel: motion.channel, progress: motion.progress, ready: motion.ready }; },
    // QA: the FEA field as last drawn, and how its surface sits on its part (source boxes).
    fieldState() {
      const box = field.geometry?.boundingBox, part = field.part || model?.byName.get(data.field?.part);
      part?.object.geometry.computeBoundingBox?.();
      const partBox = part?.object.geometry.boundingBox;
      return { loaded: Boolean(field.geometry), failed: field.failed, attached: Boolean(field.mesh), visible: Boolean(field.mesh?.visible), ...field.state,
        vertices: field.header?.vertexCount || 0, triangles: field.header?.triangleCount || 0,
        boxDelta: box && partBox ? Math.max(...['x', 'y', 'z'].flatMap((c) => [Math.abs(box.min[c] - partBox.min[c]), Math.abs(box.max[c] - partBox.max[c])])) : null,
        // Placed where the part is: the field's world matrix against the part's, as last drawn.
        matrixDelta: field.mesh && part ? Math.max(...field.mesh.matrixWorld.elements.map((v, i) => Math.abs(v - part.object.matrixWorld.elements[i]))) : null,
        // fix2/c: the depth lift (source units), the skins (nearest-node distances in source units) and the parts off the stage now.
        lift: data.field?.lift || 0, skins: field.skinStats, skinMs: field.skinMs ?? null, skinsVisible: field.skins.filter((skin) => skin.mesh.visible).length,
        cleared: [...field.cleared].filter(([key, entry]) => entry.hidden || key.object.material !== entry.material).map(([key, entry]) => ({ part: key.name, hidden: entry.hidden, opacity: entry.hidden ? 0 : (Array.isArray(key.object.material) ? key.object.material[0] : key.object.material).opacity })) };
    },
    // QA (2026-12-15): the cross screws' field as last drawn.
    screwFieldState() {
      return { loaded: Boolean(screws.geometry), failed: screws.failed, attached: Boolean(screws.mesh), visible: Boolean(screws.mesh?.visible), ...screws.state,
        vertices: screws.header?.vertexCount || 0, triangles: screws.header?.triangleCount || 0,
        matrixDelta: screws.mesh && screws.part ? Math.max(...screws.mesh.matrixWorld.elements.map((v, i) => Math.abs(v - screws.part.object.matrixWorld.elements[i]))) : null };
    },
    // QA (2026-12-15): the tour's own parts now on the stage, each as the box of its vertices in stage pixels from the last camera.
    tourPartBoxes() {
      if (!lastCamera || !model || !layout) return [];
      return model.parts.filter((part) => part.spec && part.object.visible).map((part) => {
        const position = part.object.geometry.attributes.position, point = new THREE.Vector3();
        let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
        part.object.updateWorldMatrix(true, false);
        for (let i = 0; i < position.count; i++) {
          point.fromBufferAttribute(position, i).applyMatrix4(part.object.matrixWorld).project(lastCamera);
          const x = (point.x + 1) / 2 * layout.width, y = (1 - point.y) / 2 * layout.height;
          left = Math.min(left, x); right = Math.max(right, x); top = Math.min(top, y); bottom = Math.max(bottom, y);
        }
        return { name: part.name, left, top, right, bottom, width: layout.width, height: layout.height };
      });
    },
    // QA: a part's transform as last posed (position and quaternion), and its source transform.
    partPose(name) {
      const part = model?.byName.get(name);
      return part ? { group: part.group, position: part.object.position.toArray(), quaternion: part.object.quaternion.toArray(), source: { position: part.position, quaternion: part.quaternion } } : null;
    },
    // QA: which part the leader's dot lands on (a ray through the dot, the first visible part hit).
    leaderHit() {
      if (!lastCamera || !model || leaderGroup.style.visibility !== 'visible') return null;
      const x = Number(leaderGroup.dataset.x), y = Number(leaderGroup.dataset.y);
      const ray = new THREE.Raycaster();
      rayFrom(ray, new THREE.Vector2(x / layout.width * 2 - 1, 1 - y / layout.height * 2));
      const hit = ray.intersectObjects(model.parts.filter((part) => part.object.visible).map((part) => part.object), false)[0];
      const beat = timeline.beats.find((item) => item.id === leaderGroup.dataset.beat);
      return { beat: beat?.id, target: beat?.leader.name, hit: hit?.object.name || null, group: hit ? model.parts.find((part) => part.object === hit.object)?.group : null, x, y };
    },
    // QA: the part under a stage point (first visible hit) and the hit in source coordinates.
    pick(x, y) {
      if (!lastCamera || !model) return null;
      const ray = new THREE.Raycaster();
      rayFrom(ray, new THREE.Vector2(x / layout.width * 2 - 1, 1 - y / layout.height * 2));
      const hit = ray.intersectObjects(model.parts.filter((part) => part.object.visible).map((part) => part.object), false)[0];
      return hit ? { name: hit.object.name, source: hit.point.clone().applyQuaternion(WORLD_ROTATION.clone().invert()).toArray().map((v) => Math.round(v * 1e4) / 1e4) } : null;
    },
    // QA (fix2/c): how the analysed parts' silhouette is covered on screen, sampled every `step` stage px over
    // their projected box: per sample 0 = no analysed part under it, 1 = an analysed part is the first surface
    // hit, 2 = another drawn part stands in front of it (its name is counted in occluders).
    fieldCoverage(step = 1, names = null) {
      if (!lastCamera || !model || !layout) return null;
      const list = (names || [...new Set([field.part?.name || data.field?.part, ...(Array.isArray(field.header?.parts) ? field.header.parts : [])])])
        .map((name) => model.byName.get(name)).filter(Boolean);
      const targets = list.map((part) => part.object);
      if (!targets.length) return null;
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const object of targets) {
        object.updateMatrixWorld(true);
        const position = object.geometry.attributes.position, every = Math.max(1, Math.floor(position.count / 4000));
        for (let i = 0; i < position.count; i += every) {
          ndc.fromBufferAttribute(position, i).applyMatrix4(object.matrixWorld).project(lastCamera);
          const x = (ndc.x + 1) / 2 * layout.width, y = (1 - ndc.y) / 2 * layout.height;
          x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
        }
      }
      x0 = Math.max(0, Math.floor(x0) - 2); y0 = Math.max(0, Math.floor(y0) - 2); x1 = Math.min(layout.width, Math.ceil(x1) + 2); y1 = Math.min(layout.height, Math.ceil(y1) + 2);
      const drawn = [...new Set([...model.parts.filter((part) => part.object.visible).map((part) => part.object), ...targets])];
      const ray = new THREE.Raycaster(), point = new THREE.Vector2(), occluders = {};
      let codes = '', cols = 0, rows = 0;
      for (let y = y0 + step / 2; y < y1; y += step) {
        rows += 1; cols = 0;
        for (let x = x0 + step / 2; x < x1; x += step) {
          cols += 1;
          point.set(x / layout.width * 2 - 1, 1 - y / layout.height * 2);
          rayFrom(ray, point);
          const hit = ray.intersectObjects(targets, false)[0];
          if (!hit) { codes += '0'; continue; }
          const first = ray.intersectObjects(drawn, false)[0];
          if (first && !targets.includes(first.object) && first.distance < hit.distance - 1e-6) { codes += '2'; occluders[first.object.name] = (occluders[first.object.name] || 0) + 1; } else codes += '1';
        }
      }
      return { x0, y0, x1, y1, step, cols, rows, codes, occluders, targets: list.map((part) => part.name), stage: { width: layout.width, height: layout.height } };
    },
    // QA: a part's geometry as last drawn (sums of its positions and normals: a deformed part's pose).
    partSums(name) {
      const part = model?.byName.get(name), attributes = part?.object.geometry.attributes;
      if (!attributes) return null;
      const sum = (attribute) => { let total = 0; for (let i = 0; i < attribute.array.length; i++) total += attribute.array[i] * ((i % 7) + 1); return total; };
      return { position: sum(attributes.position), normal: attributes.normal ? sum(attributes.normal) : null };
    },
    // QA: a part's on-screen box (stage px) from its vertices, as last drawn (exact: every vertex).
    partBox(name, exact = false) {
      const part = model?.byName.get(name);
      if (!lastCamera || !part) return null;
      const position = part.object.geometry.attributes.position, step = exact ? 1 : Math.max(1, Math.floor(position.count / 2000));
      part.object.updateMatrixWorld(true);
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (let i = 0; i < position.count; i += step) {
        ndc.fromBufferAttribute(position, i).applyMatrix4(part.object.matrixWorld).project(lastCamera);
        const x = (ndc.x + 1) / 2 * layout.width, y = (1 - ndc.y) / 2 * layout.height;
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      }
      return { x0, y0, x1, y1, width: x1 - x0, height: y1 - y0, stage: { width: layout.width, height: layout.height } };
    },
    pass: null,
    // Whether the inspector should fetch the model's source motion (false: the tour poses the model itself).
    sourceMotion: data.sourceMotion !== false,
    dispose() {
      if (disposed) return;
      disposed = true;
      cancelDeferred();
      if (prepHandle !== null) idleCancel(prepHandle);
      if (reflectionHandle !== null) idleCancel(reflectionHandle);
      pendingPrograms.clear();
      events.abort();
      tour.disconnect(director);
      director.pass?.dispose();
      light?.dispose(deferredContext?.scene);
      if (occlusion) { if (deferredContext) { deferredContext.scene.onBeforeRender = THREE.Object3D.prototype.onBeforeRender; softShadow(deferredContext.scene, 1); } occlusion.dispose(); }
      finishes?.dispose();
      if (assets) { if (assets.handle !== null) idleCancel(assets.handle); assets.kit?.dispose(); for (const target of assets.rooms) target.dispose(); }
      if (field.mesh) { field.mesh.removeFromParent(); field.mesh.material.dispose(); }
      if (screws.mesh) { screws.mesh.removeFromParent(); screws.mesh.material.dispose(); }
      screws.geometry?.dispose();
      for (const skin of field.skins) { skin.mesh.removeFromParent(); skin.mesh.geometry.dispose(); skin.mesh.material.dispose(); }
      for (const [part, entry] of field.cleared) {
        part.object.material = entry.material; part.object.renderOrder = entry.renderOrder;
        if (entry.hidden) part.object.visible = true;
        if (entry.front) { entry.front.removeFromParent(); entry.front.material.dispose(); }
        for (const material of entry.fade || []) material.dispose();
      }
      fine?.abort?.abort(); fine?.sender?.dispose();
      if (fine) for (const part of model?.parts || []) { const kept = part.object.userData?.steering; if (kept) { part.object.geometry = kept.published; kept.fine.dispose(); delete part.object.userData.steering; } }
      for (const { film } of model?.films || []) film.veil.value = 0;
      tools?.dispose();
      for (const part of model?.parts || []) part.depth?.removeFromParent();
      for (const material of depthLooks || []) material.dispose();
      unsteady(); model?.dispose?.();
      field.geometry?.dispose();
      overlay.replaceChildren();
      plot.canvas?.remove();
    },
  };
  const events = new AbortController();
  window.addEventListener('case-tour-layout', () => { layoutKey = ''; captionGeometryKey = ''; director.invalidate(); }, { signal: events.signal });
  window.__caseTourRender = { getState: () => director.getState(), leaderHit: () => director.leaderHit(), partBox: (name, exact) => director.partBox(name, exact),
    fieldState: () => director.fieldState(), screwFieldState: () => director.screwFieldState(), tourPartBoxes: () => director.tourPartBoxes(), partPose: (name) => director.partPose(name), pick: (x, y) => director.pick(x, y), rippleState: () => director.rippleState(),
    // QA (stage-20270118): the tour's stage as last drawn, and its shade put out or back.
    stageState: () => (data.stage ? { light: light?.state || null, finishes: finishes ? finishes.missing().map((finish) => finish.of || finish.parts) : null, occlusion: occlusion ? { ...occlusion.stats, amount: hush.amount, soft: hush.soft, watch: watch.stats() } : null } : null),
    stageScene: () => ({ parts: model?.parts || [], camera: deferredContext?.camera }),
    shade: (on) => { hush.on = Boolean(on); director.invalidate(); },
    toolState: () => tools?.report() || null, // QA (toolkit-20261223): the tour's further tools as last drawn
    figureState: () => director.figureState(), motionState: () => director.motionState(), partSums: (name) => director.partSums(name),
    fieldCoverage: (step, names) => director.fieldCoverage(step, names),
    // QA: whether a part is drawn now (a tour that hides parts: vineRobot's swapped converters and bodies).
    // QA (wow-20261221): the tour's own models: each file's state, those live, whether a seek waits for one, the queue's cost.
    assetState: () => (assets ? { asked: assets.asked, failed: Boolean(assets.failed), files: Object.fromEntries([...(assets.kit?.files || [])].map(([id, file]) => [id, file.state])), live: [...assets.live], waiting: assets.until > 0, busy: Boolean(assets.kit?.busy), stats: assets.kit ? { ...assets.kit.stats } : null,
      parts: model ? model.parts.filter((part) => part.kit).map((part) => ({ name: part.name, index: part.index, visible: part.object.visible, node: part.node.userData.name || part.node.name })) : [] } : null),
    // QA (wow-20261221): the light as last set (null: the page's own), whether the tour's copy is in, and its passes.
    lightState: () => (light ? { ready: light.ready, passes: light.passes, value: light.state } : null),
    // QA (wow-20261221): the camera at any tour time without going there (its view, the point's stage place, its lens).
    cameraAt: (t) => { if (!layout || !keys.length) return null; const key = cameraState(t); return { z: key.z.toArray(), up: key.up.toArray(), target: key.target.toArray(), viewHeight: key.viewHeight, lens: key.lens || 0 }; },
    partVisible: (name) => { const part = model?.byName.get(name); return part ? Boolean(part.object.visible) : null; },
    // QA (2026-12-15): try a narrow-stage leader route ('up', 'left', 'right', 'left-diagonal', 'right-diagonal'; null: the beat's own).
    leaderRoute: (route) => { qaRoute = route || null; director.invalidate?.(); return qaRoute; },
    // QA: where a part's source point is drawn now (stage px), carried with its part as posed (fix2: anchor checks).
    screenOf: (name, point) => { const part = model?.byName.get(name); return lastCamera && lastPose && part && layout ? project(lastCamera, carry(lastPose, part.group, point, name)) : null; },
    // QA (machining-20261216): where each drawn copy of an instanced part (steering's chips) is now (stage px), and its scale.
    instancesOf: (name) => {
      const part = model?.byName.get(name);
      if (!part?.spec?.instances || !lastCamera || !lastPose || !layout) return null;
      const m = part.object.instanceMatrix.array, out = [];
      for (let i = 0; i < (part.object.visible ? part.object.count : 0); i++) {
        const o = 16 * i, at = project(lastCamera, carry(lastPose, part.group, [m[o + 12], m[o + 13], m[o + 14]], name));
        out.push({ x: at.x, y: at.y, scale: Math.hypot(m[o], m[o + 1], m[o + 2]) });
      }
      return out;
    } };
  void viewport;
  return director;
}
