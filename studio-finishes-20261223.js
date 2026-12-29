import * as THREE from 'three';

// Finishes a material slot asks for by name in its own source manifest (`finish: { film | print | bare | worn | specular }`),
// added on 2026-12-23. A slot without that field is untouched, so every model published before it draws as it did.
//
// film: a see-through wall that stays put. It replaces the renderer's transmission pass (a second drawing of the whole
//   scene into a blurred copy) for thin, milky or clear sheet: one drawing, front faces only, blended over what is
//   already there. A wall seen face on is thin and pale; seen on edge the light has further to go through it, so it is
//   denser and greyer (that is the outline). Highlights are drawn as white film over it, and fade where the wall turns
//   away, so an edge never goes white on the white page.
//   Fixed order, no sorting, no flicker: a closed shell's front faces, seen from outside, are its far wall's inner face
//   and its near wall's outer face. The model's generator writes the inner faces first, so the triangle order is the
//   right one from every side and nothing changes place as the model turns.
//   { tint, edge: '#rrggbb' as seen on the page, wall: 0 to 1 how much one wall hides face on, most: the densest an edge
//     gets, shade: how much the light's direction shows in it, gloss: the strength of the highlights }
//   soft (2026-12-24, only where a slot asks): { far, near: how wide what is behind the wall is spread, millimetres, seen from outside and
//     on the wall's own inner face; unit: the model's units to a millimetre; centre: the shell's middle }. A milky wall scatters: what
//     stands well behind it is a soft shape. The frame drawn so far (everything opaque) is copied once, on the graphics card, and the wall
//     lays that picture under itself, spread, instead of the sharp one. The spread is in millimetres of the model, so it is the same at
//     every size and never moves by itself. No second drawing of the scene. Drawn into anything but the canvas, it is the plain wall.
// print: the lines in the edge of a layered part: { axis: [x, y, z], from, to, pitch, width, line: '#rrggbb' }, in the model's own
//   units (width: the share of each pitch that is line), on faces square to nothing but the axis. Each pixel takes the share of
//   line under it and a little round it, and lines closer than about three pixels run together: first two by two (an
//   even number of lines; half as many, twice as wide), and those in turn into their mean tone, so they neither shimmer nor beat
//   against the pixels. The screen's pixels are meant: a canvas drawn at twice the screen's
//   density is made smaller again after this, and would beat there.
// bare: mill-finish metal: { axis: [x, y, z] (the sheet's own normal), scale, tone, cut }: a slow, uneven tone on the sheet's
//   faces, and a plainer, slightly darker cut edge.
// sheet: a mill-finish metal plate, for flat parts seen at any size (2026-12-24): { axis: the plate's normal, grain: the way it was rolled,
//   unit: the model's units to a millimetre, faces: [low, high] where its two faces lie along the axis (`twin: true` for a pair of
//   plates that mirror each other in y: the numbers are those of the one at +y), edge: '#rrggbb' of the cut, glow: [darkest, lightest], cloud: how stained,
//   relief: how far its face is from flat, lines: how plain the rolling's lines are (1 = brushed) }.
//   Nothing in a flat plate's own shape tells metal from plastic, so three things do, each fading out before it is finer than the
//   screen's pixels: the room it mirrors, one broad band of light passing into a darker one across the plate and moving as it turns;
//   its soft stains and rubbed places, with as much of the rolling's lines as `lines` asks for; and the cut, a paler, duller band with its two bright corners.
// wound: many close turns of clear line round a dark tube: { centre, axis: out along the tube, unit, pitch (mm), foot: where along the
//   axis the turns end (mm) and the clear wrap's creased edge begins }. From further off, turns run together two by two, so that it
//   still reads as wound and never as a plain ring.
// creased: limp coated film: { unit, size (mm, of its broad folds), depth }: soft ridges and hollows in its highlights. They keep their
//   places in the model's space, as a tube's wall does while it grows out at its tip.
// worn: a rubbed black print (studio-finish-worn-print-20261223.js).
// ground, streaks: a ground face and a water-cut wall (studio-finish-ground-20270118.js).
// specular: how strongly the surface mirrors the room (three's specularIntensity), 0 to 1.
// The finishes of one project's model alone (studio-finishes-seat-20261224.js, studio-finishes-carbon-20261223.js) are fetched with the first model that has a slot asking for one:
// await finishesFor(manifest) before its slots are made; every other page never asks for that file.
export const FILM_RENDER_ORDER = 2.5; // after the opaque parts and a tour's result field (2), before its fading parts (3)
// A material's own finish: its film's veil uniform (null without one), and the shader part to carry over to a copy of it (a clone keeps
// neither). Kept here rather than in userData, which three copies as JSON.
const FINISHES = new WeakMap();
export const filmOf = (material) => FINISHES.get(material)?.film || null;
export const finishOf = (material) => FINISHES.get(material) || null;
// [the finishes a file knows, how it is fetched, what in it installs one]; no finish is in two files
const MORE = [
  [['rolled', 'cut', 'webbing', 'hide', 'loops', 'spangle', 'bright', 'patch', 'dark'], async () => (await import('./studio-finishes-seat-20261224.js')).installSeatFinish],
  [['twill', 'plies', 'layers', 'bristles', 'wood', 'creases', 'run'], async () => (await import('./studio-finishes-carbon-20261223.js')).installCarbonFinish],
  [['timber'], async () => (await import('./studio-finishes-guitar-20261229.js')).installGuitarFinish],
  // (worn: a part of the shader like the ones below, so it goes with them)
  // (two finishes of a cut and ground plate, the brake disc's: parts of the shader too)
  [['ground', 'streaks'], async () => { plate = await import('./studio-finish-ground-20270118.js'); return () => null; }],
  [['worn'], async () => { ({ worn } = await import('./studio-finish-worn-print-20261223.js')); return () => null; }],
], installers = [];
let worn = null, plate = null;
export async function finishesFor(manifest) {
  await Promise.all(MORE.map(async ([kinds, load], i) => { if (!installers[i] && manifest.materials?.some(({ finish }) => finish && kinds.some((kind) => finish[kind]))) installers[i] = await load(); }));
}

const vector = (v, fallback) => new THREE.Vector3().fromArray(v || fallback);

export function installStudioFinish(material, source) {
  const finish = source.finish;
  if (!finish || !material.isMeshPhysicalMaterial) return;
  if (finish.specular !== undefined) material.specularIntensity = finish.specular;
  const parts = [];
  if (finish.film) parts.push(film(material, finish.film));
  if (finish.print) parts.push(print(finish.print));
  if (finish.bare) parts.push(bare(finish.bare));
  if (finish.sheet) parts.push(sheet(finish.sheet));
  if (finish.wound) parts.push(wound(finish.wound));
  if (finish.creased) parts.push(creased(finish.creased));
  if (finish.worn && worn) parts.push(worn(finish.worn));
  if (finish.ground && plate) parts.push(plate.ground(finish.ground));
  if (finish.streaks && plate) parts.push(plate.streaks(finish.streaks));
  const single = () => installers[MORE.findIndex(([kinds]) => kinds.some((kind) => finish[kind]))]?.(material, source);
  if (!parts.length) { const own = single(); if (own) FINISHES.set(material, { patch: own.patch, key: own.key, film: null }); return; }
  const patch = (shader, renderer) => { for (const part of parts) part.patch(shader, renderer); }, name = `studio-finish-1:${parts.map((part) => part.name).join('+')}`;
  FINISHES.set(material, { patch, key: name, film: parts.find((part) => part.film)?.film || null });
  const own = Object.hasOwn(material, 'onBeforeCompile') ? material.onBeforeCompile : null;
  const ownKey = own ? material.customProgramCacheKey() : 'plain';
  material.onBeforeCompile = (shader, renderer) => { own?.call(material, shader, renderer); patch(shader, renderer); };
  const key = `${ownKey}|${name}`;
  material.customProgramCacheKey = () => key;
  // (a film with folds: a copy of it takes both)
  const more = single();
  if (more) FINISHES.set(material, { ...FINISHES.get(material), patch: (shader, renderer) => { patch(shader, renderer); more.patch(shader, renderer); }, key: `${name}|${more.key}` });
}

// A finish's own coordinates: the part's, before it moves, so a mark stays on the part it is on.
function coordinates(shader) {
  if (shader.vertexShader.includes('vFinishAt')) return;
  shader.vertexShader = shader.vertexShader.replace('void main() {', 'varying vec3 vFinishAt;\nvarying vec3 vFinishNormal;\nvoid main() {')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvFinishAt = position;\n\tvFinishNormal = normal;');
  shader.fragmentShader = shader.fragmentShader.replace('void main() {', 'varying vec3 vFinishAt;\nvarying vec3 vFinishNormal;\nvoid main() {');
}

function film(material, { tint = '#d3dade', edge = '#8d9aa3', wall = 0.3, most = 0.86, shade = 0.12, gloss = 1, soft = null } = {}) {
  const uniforms = {
    uFilmTint: { value: new THREE.Color(tint) }, uFilmEdge: { value: new THREE.Color(edge) },
    uFilm: { value: new THREE.Vector4(wall, most, shade, gloss) },
  };
  // (a white body under the scene's own lights: how much light falls on the wall, whatever its colour)
  material.color.setRGB(1, 1, 1); material.metalness = 0;
  material.transmission = 0; material.transparent = true; material.depthWrite = false;
  material.side = THREE.FrontSide; material.toneMapped = false;
  // (a tour dims the parts a beat is not about: the film takes that veil in its own shader, so what stands inside keeps its own; and only
  // part of it, as it is nearly white already and has no drawn outline to be found by)
  const veil = uniforms.uFilmVeil = { value: 0 };
  const spread = soft ? softBehind(material, soft) : null;
  return { name: spread ? 'film-soft' : 'film', film: { veil, before: spread?.before || null }, patch(shader) {
    Object.assign(shader.uniforms, uniforms);
    spread?.patch(shader);
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', 'uniform vec3 uFilmTint;\nuniform vec3 uFilmEdge;\nuniform vec4 uFilm;\nuniform float uFilmVeil;\nvoid main() {')
      .replace('#include <opaque_fragment>', `
	float filmFacing = clamp(abs(dot(normal, geometryViewDir)), 0.0, 1.0);
	float filmBody = min(uFilm.y, 1.0 - pow(1.0 - uFilm.x, 1.0 / max(filmFacing, 0.06)));
	float filmLight = dot(totalDiffuse, vec3(0.2126, 0.7152, 0.0722));
	vec3 filmColour = mix(uFilmTint, uFilmEdge, pow(1.0 - filmFacing, 1.6)) * (1.0 - uFilm.z + 2.0 * uFilm.z * smoothstep(0.35, 1.5, filmLight));
	float filmShine = dot(totalSpecular, vec3(0.2126, 0.7152, 0.0722));
	filmShine = (1.0 - exp(-uFilm.w * max(0.0, filmShine - 0.035) * 4.0)) * smoothstep(0.02, 0.4, filmFacing);
	float filmAlpha = 1.0 - (1.0 - filmBody) * (1.0 - filmShine);
	filmColour = mix(mix(filmColour, vec3(1.0), filmShine / max(filmAlpha, 0.001)), vec3(1.0), 0.4 * uFilmVeil);
	gl_FragColor = vec4(filmColour, filmAlpha * diffuseColor.a);`);
  } };
}

// The picture behind a soft wall. `before` is the mesh's own onBeforeRender, so it also serves a faded copy of the material.
const DRAWN = new THREE.Vector2();
function softBehind(material, { far = 7, near = 2, unit = 1, centre = [0, 0, 0] }) {
  const uniforms = { uSoftBack: { value: null }, uSoft: { value: new THREE.Vector4(1, 1, far / 2, near / 2) }, uSoftOn: { value: 0 }, uSoftCentre: { value: vector(centre) }, uSoftUnit: { value: unit } };
  let back = null;
  material.addEventListener('dispose', () => { back?.dispose(); back = null; });
  return {
    before(renderer, scene, camera, geometry, drawn) {
      const plain = renderer.getRenderTarget() !== null || !drawn.isMeshPhysicalMaterial;
      if (drawn.isMeshPhysicalMaterial) drawn.blending = plain ? THREE.NormalBlending : THREE.NoBlending;
      uniforms.uSoftOn.value = plain ? 0 : 1;
      if (plain) return;
      renderer.getDrawingBufferSize(DRAWN);
      if (!back || back.image.width !== DRAWN.x || back.image.height !== DRAWN.y) {
        back?.dispose(); back = new THREE.FramebufferTexture(DRAWN.x, DRAWN.y);
        back.minFilter = THREE.LinearMipmapLinearFilter; back.magFilter = THREE.LinearFilter;
      }
      renderer.copyFramebufferToTexture(back);
      const gl = renderer.getContext();
      renderer.state.bindTexture(gl.TEXTURE_2D, renderer.properties.get(back).__webglTexture); gl.generateMipmap(gl.TEXTURE_2D); renderer.state.unbindTexture();
      uniforms.uSoftBack.value = back; uniforms.uSoft.value.x = 1 / DRAWN.x; uniforms.uSoft.value.y = 1 / DRAWN.y;
    },
    patch(shader) {
      coordinates(shader);
      Object.assign(shader.uniforms, uniforms);
      shader.fragmentShader = shader.fragmentShader.replace('void main() {', `uniform sampler2D uSoftBack;
uniform vec4 uSoft;
uniform float uSoftOn;
uniform vec3 uSoftCentre;
uniform float uSoftUnit;
// (thirteen places on two rings, each already a small mean of the picture: smooth, and the same for the same picture)
vec4 softSeen(vec2 at, float wide) {
	float level = max(0.0, log2(max(wide, 1.0)) - 0.6); vec4 sum = 0.2 * textureLod(uSoftBack, at * uSoft.xy, level);
	for (int k = 0; k < 6; k++) { float a = 1.0472 * float(k), b = a + 0.5236; sum += 0.085 * textureLod(uSoftBack, (at + 0.95 * wide * vec2(cos(a), sin(a))) * uSoft.xy, level) + 0.0483333 * textureLod(uSoftBack, (at + 1.75 * wide * vec2(cos(b), sin(b))) * uSoft.xy, level); }
	return sum;
}
void main() {`).replace('#include <colorspace_fragment>', `#include <colorspace_fragment>
	if (uSoftOn > 0.5) {
		float softPixels = uSoftUnit / max(length(vec2(length(dFdx(vFinishAt)), length(dFdy(vFinishAt)))) * 0.7071 * max(filmFacing, 0.35), 1e-6);
		float softOut = step(0.0, dot(vFinishNormal, vFinishAt - uSoftCentre)), softWide = softPixels * mix(uSoft.w, uSoft.z, softOut);
		vec4 softBack = mix(texelFetch(uSoftBack, ivec2(gl_FragCoord.xy), 0), softSeen(gl_FragCoord.xy, softWide), diffuseColor.a);
		gl_FragColor = vec4(mix(softBack.rgb, gl_FragColor.rgb, gl_FragColor.a), gl_FragColor.a + softBack.a * (1.0 - gl_FragColor.a));
	}`);
    },
  };
}

function print({ axis, from, to, pitch, width = 0.5, line }) {
  const uniforms = { uPrintAxis: { value: vector(axis, [0, 0, 1]) }, uPrint: { value: new THREE.Vector4(from, to, pitch, width) }, uPrintLine: { value: new THREE.Color(line) } };
  return { name: 'print', patch(shader, renderer) {
    coordinates(shader);
    Object.assign(shader.uniforms, uniforms, { uPrintScreen: { get value() { return Math.max(1, (renderer?.getPixelRatio() || 1) / (globalThis.devicePixelRatio || 1)); } } });
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', `uniform float uPrintScreen;
uniform vec3 uPrintAxis;
uniform vec4 uPrint;
uniform vec3 uPrintLine;
float printUpTo(float at, float by) { at = clamp(at, 0.0, (uPrint.y - uPrint.x) / uPrint.z) / by; return by * (floor(at) * uPrint.w + min(fract(at), uPrint.w)); }
float printLines(float at, float pixel, float by) { float wide = min(1.7 * pixel, by); return (printUpTo(at + 0.5 * wide, by) - printUpTo(at - 0.5 * wide, by)) / wide; }
void main() {`)
      .replace('#include <color_fragment>', `#include <color_fragment>
	float printAt = (dot(vFinishAt, uPrintAxis) - uPrint.x) / uPrint.z, printPixel = max(uPrintScreen * length(vec2(dFdx(printAt), dFdy(printAt))), 0.01);
	float printCount = floor((uPrint.y - uPrint.x) / uPrint.z + 0.5), printMean = uPrint.w * clamp((printCount - printAt) / printPixel + 1.0, 0.0, 1.0) * clamp(printAt / printPixel + 1.0, 0.0, 1.0);
	float printCoarse = mod(printCount, 2.0) < 0.5 ? mix(printLines(printAt, printPixel, 2.0), printMean, smoothstep(0.56, 1.0, printPixel)) : printMean;
	float printShare = mix(printLines(printAt, printPixel, 1.0), printCoarse, smoothstep(0.33, 0.43, printPixel));
	diffuseColor.rgb = mix(diffuseColor.rgb, uPrintLine, clamp(printShare, 0.0, 1.0) * (1.0 - smoothstep(0.3, 0.6, abs(dot(normalize(vFinishNormal), uPrintAxis)))));`);
  } };
}

function bare({ axis, scale = 9, tone = 0.1, cut = 0.86 }) {
  const uniforms = { uBareAxis: { value: vector(axis, [0, 0, 1]) }, uBare: { value: new THREE.Vector3(scale, tone, cut) } };
  return { name: 'bare', patch(shader) {
    coordinates(shader);
    Object.assign(shader.uniforms, uniforms);
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', `uniform vec3 uBareAxis;
uniform vec3 uBare;
float bareHash(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
float bareNoise(vec3 p) {
	vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
	return mix(mix(mix(bareHash(i), bareHash(i + vec3(1,0,0)), f.x), mix(bareHash(i + vec3(0,1,0)), bareHash(i + vec3(1,1,0)), f.x), f.y),
		mix(mix(bareHash(i + vec3(0,0,1)), bareHash(i + vec3(1,0,1)), f.x), mix(bareHash(i + vec3(0,1,1)), bareHash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
void main() {`)
      .replace('#include <color_fragment>', `#include <color_fragment>
	vec3 bareAt = vFinishAt * uBare.x;
	float bareTone = 0.55 * bareNoise(bareAt) + 0.3 * bareNoise(bareAt * 2.7 + 5.3) + 0.15 * bareNoise(bareAt * 7.1 + 1.7) - 0.5;
	float bareEdge = 1.0 - smoothstep(0.45, 0.7, abs(dot(normalize(vFinishNormal), uBareAxis)));
	diffuseColor.rgb *= (1.0 + uBare.y * 2.0 * bareTone) * mix(1.0, uBare.z, bareEdge);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
	roughnessFactor = clamp(roughnessFactor + 0.22 * bareTone + 0.12 * bareEdge, 0.05, 1.0);`);
  } };
}

// (one even noise, -1 to 1, for the two finishes below)
const NOISE = `
float finHash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float finNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return 2.0 * mix(mix(finHash(i), finHash(i + vec2(1, 0)), f.x), mix(finHash(i + vec2(0, 1)), finHash(i + vec2(1, 1)), f.x), f.y) - 1.0; }`;
const head = (shader, text, part) => { const key = part === 'vertexShader' ? 'vertexShader' : 'fragmentShader'; shader[key] = shader[key].replace('void main() {', `${text}\nvoid main() {`); };

function sheet({ axis, grain, unit = 1, faces = [0, 0], twin = false, edge = '#c9cac8', glow = [0.55, 1.3], cloud = 0.16, relief = 0.05, lines = 1 }) {
  const uniforms = { uSheetAxis: { value: vector(axis, [0, 0, 1]) }, uSheetGrain: { value: vector(grain, [1, 0, 0]) }, uSheet: { value: new THREE.Vector4(faces[0], faces[1], twin ? 1 : 0, 1 / unit) },
    uSheetEdge: { value: new THREE.Color(edge) }, uSheetLines: { value: lines }, uSheetGlow: { value: new THREE.Vector4(glow[0], glow[1], cloud, relief) } };
  return { name: 'sheet', patch(shader) {
    coordinates(shader);
    Object.assign(shader.uniforms, uniforms);
    head(shader, 'uniform vec3 uSheetAxis;\nuniform vec3 uSheetGrain;\nvarying vec3 vSheetAt;\nvarying vec3 vSheetN;\nvarying vec3 vSheetU;\nvarying vec3 vSheetV;', 'vertexShader');
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
	vSheetAt = mat3(modelMatrix) * position; vSheetN = normalize(normalMatrix * uSheetAxis); vSheetU = normalize(normalMatrix * uSheetGrain); vSheetV = normalize(normalMatrix * cross(uSheetAxis, uSheetGrain));`);
    head(shader, `uniform vec3 uSheetAxis;
uniform vec3 uSheetGrain;
uniform vec4 uSheet;
uniform float uSheetLines;
uniform vec3 uSheetEdge;
uniform vec4 uSheetGlow;
varying vec3 vSheetAt;
varying vec3 vSheetN;
varying vec3 vSheetU;
varying vec3 vSheetV;${NOISE}`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
	vec3 sheetMirror = vec3(1.0, uSheet.z > 0.5 && vFinishAt.y < 0.0 ? -1.0 : 1.0, 1.0), sheetNormal = normalize(vFinishNormal) * sheetMirror, sheetAt = vFinishAt * sheetMirror;
	float sheetDeep = dot(sheetAt, uSheetAxis);
	vec2 sheetP = vec2(dot(sheetAt, uSheetGrain), dot(sheetAt, cross(uSheetAxis, uSheetGrain))) * uSheet.w, sheetPx = fwidth(sheetP);
	sheetP.y += 700.0 * step(sheetMirror.y, 0.0);
	float sheetCut = 1.0 - smoothstep(0.45, 0.7, abs(dot(sheetNormal, uSheetAxis))), sheetPixel = max(length(sheetPx), 0.01);
	// (three lays of the rolling's lines, each gone before it is finer than the pixels: what is left from far off is the widest)
	float sheetLay = uSheetLines * finNoise(sheetP / vec2(90.0, 0.42)) * (1.0 - smoothstep(0.35, 1.0, sheetPx.y / 0.42));
	float sheetLay2 = uSheetLines * finNoise(sheetP / vec2(150.0, 1.5) + 17.0) * (1.0 - smoothstep(0.35, 1.0, sheetPx.y / 1.5));
	float sheetLay3 = uSheetLines * finNoise(sheetP / vec2(240.0, 5.5) + 41.0) * (1.0 - smoothstep(0.35, 1.0, sheetPx.y / 5.5));
	// (the plate's stains and rubbed places: soft, of every size, each size gone before a pixel could not show it)
	vec2 sheetC = sheetP + 9.0 * vec2(finNoise(sheetP / 27.0 + 3.0), finNoise(sheetP / 23.0 + 61.0));
	float sheetCloud = finNoise(sheetC / vec2(84.0, 46.0) + 5.0) + 0.5 * finNoise(sheetC / vec2(31.0, 19.0) + 31.0) + 0.4 * finNoise(sheetC / vec2(11.0, 8.0) + 71.0) * (1.0 - smoothstep(1.5, 4.0, sheetPixel));
	// (the cut: fine marks straight through it, and a narrow bright corner on both sides, never thinner than a pixel can show)
	vec3 sheetAlong = cross(sheetNormal, uSheetAxis); float sheetS = dot(sheetAt, sheetAlong) * uSheet.w;
	float sheetMark = finNoise(vec2(sheetS / 0.9, 3.0)) * (1.0 - smoothstep(0.35, 1.0, fwidth(sheetS) / 0.9));
	float sheetT = min(abs(sheetDeep - uSheet.x), abs(sheetDeep - uSheet.y)) * uSheet.w, sheetTx = max(fwidth(sheetT), 0.01), sheetArris = sheetCut * (1.0 - smoothstep(0.35, 0.35 + max(0.3, 0.9 * sheetTx), sheetT)) * min(1.0, 1.4 / sheetTx);
	diffuseColor.rgb = mix(diffuseColor.rgb * (1.0 + uSheetGlow.z * (0.5 * sheetCloud + 0.35 * sheetLay + 0.5 * sheetLay2 + 0.45 * sheetLay3)), uSheetEdge * (1.0 + 0.08 * sheetMark), sheetCut);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
	roughnessFactor = mix(clamp(roughnessFactor + 0.05 * sheetCloud + 0.05 * sheetLay, 0.2, 0.9), 0.62, sheetCut);`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
	metalnessFactor = mix(metalnessFactor, 0.35, sheetCut);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
	normal = normalize(normal + (1.0 - sheetCut) * (vSheetV * uSheetGlow.w * (sheetLay + 0.8 * sheetLay2 + 0.5 * sheetLay3) + vSheetU * uSheetGlow.w * 0.4 * sheetCloud) + sheetCut * 0.16 * sheetMark * normalize(mat3(vSheetU, vSheetV, vSheetN) * vec3(dot(sheetAlong, uSheetGrain), dot(sheetAlong, cross(uSheetAxis, uSheetGrain)), 0.0)));`)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
	{
		// (the room, at a room's distance: what a place on the plate mirrors depends on where it is as well as on the way it faces, so a
		// flat plate is never one tone. Two broad panels with a dimmer wall between, one phase apart for the plate's own size.)
		vec3 sheetTo = inverseTransformDirection(reflect(-geometryViewDir, normal), viewMatrix), sheetHit = vSheetAt + 1.9 * sheetTo;
		float sheetRoom = 0.5 + 0.5 * sin(dot(sheetHit, vec3(0.62, 1.18, -0.5)) + 0.35 * sheetCloud + 0.4), sheetRoom2 = 0.5 + 0.5 * sin(dot(sheetHit, vec3(-1.5, 0.7, 1.3)) + 2.0);
		float sheetSeen = mix(uSheetGlow.x, uSheetGlow.y, 0.72 * smoothstep(0.05, 0.95, sheetRoom) + 0.28 * sheetRoom2);
		// (most of it is this room and not the scene's, so the plate keeps its tone under every page's lights)
		reflectedLight.indirectSpecular = mix(mix(diffuseColor.rgb * sheetSeen, reflectedLight.indirectSpecular, 0.3), reflectedLight.indirectSpecular, sheetCut); reflectedLight.directSpecular *= 0.35;
		vec3 sheetAll = reflectedLight.indirectSpecular + reflectedLight.directSpecular; float sheetTop = max(sheetAll.r, max(sheetAll.g, sheetAll.b)), sheetKnee = 0.62 * (1.0 + uSheetGlow.z * (0.4 * sheetCloud + 0.4 * sheetLay2 + 0.3 * sheetLay3));
		// (a page's strips are several times white: held back to the plate's own tones)
		if (sheetTop > sheetKnee) { float sheetHold = sheetKnee * (1.0 + 0.45 * (1.0 - exp(1.0 - sheetTop / sheetKnee))) / sheetTop; reflectedLight.indirectSpecular *= sheetHold; reflectedLight.directSpecular *= sheetHold; }
		reflectedLight.indirectDiffuse += sheetArris * vec3(0.32);
	}`);
  } };
}

function wound({ centre, axis, unit = 1, pitch = 1.6, foot = -1e6 }) {
  const uniforms = { uWoundAt: { value: vector(centre, [0, 0, 0]) }, uWoundAxis: { value: vector(axis, [1, 0, 0]) }, uWound: { value: new THREE.Vector3(1 / unit, pitch, foot) } };
  return { name: 'wound', patch(shader, renderer) {
    coordinates(shader);
    Object.assign(shader.uniforms, uniforms, { uWoundScreen: { get value() { return Math.max(1, (renderer?.getPixelRatio() || 1) / (globalThis.devicePixelRatio || 1)); } } });
    head(shader, 'uniform vec3 uWoundAxis;\nvarying vec3 vWoundOut;', 'vertexShader');
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvWoundOut = normalize(normalMatrix * uWoundAxis);');
    head(shader, `uniform vec3 uWoundAt;
uniform vec3 uWoundAxis;
uniform vec3 uWound;
varying vec3 vWoundOut;
uniform float uWoundScreen;${NOISE}
// (one lay of turns: x how much of this pixel is the gap beside its turn, y where across the turn it is, -1 to 1, w how light the turn is)
vec4 woundTurns(float at, float px) {
	float one = 2.0 * fract(at) - 1.0, id = floor(at), wide = 0.70 + 0.12 * finNoise(vec2(id * 7.3, 2.0)), soft = max(0.12, 1.7 * px);
	return vec4(smoothstep(wide - soft, wide + soft, abs(one)), one * (1.0 - smoothstep(0.24, 0.6, px)), id, finNoise(vec2(id * 3.1, 5.0)));
}`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
	vec3 woundFrom = (vFinishAt - uWoundAt) * uWound.x; float woundX = dot(woundFrom, uWoundAxis); vec3 woundR = normalize(woundFrom - woundX * uWoundAxis);
	vec3 woundY = normalize(cross(uWoundAxis, vec3(0.0, 1.0, 0.0))), woundZ = cross(uWoundAxis, woundY); vec2 woundC = vec2(dot(woundR, woundY), dot(woundR, woundZ));
	// (each turn wanders a little on the tube, none quite like the next; no seam, as everything goes by the direction and not by an angle)
	float woundAt = (woundX + 0.22 * finNoise(woundC * 1.7 + 3.0) + 0.09 * finNoise(woundC * 5.0 + 9.0)) / uWound.y, woundPx = max(fwidth(woundAt), 1e-4);
	float woundFoot = 1.0 - smoothstep(uWound.z - 0.5, uWound.z + 0.2, woundX), woundStep = max(0.0, log2(uWoundScreen * woundPx / 0.27)), woundBy = exp2(floor(woundStep)), woundMix = smoothstep(0.55, 1.0, fract(woundStep));
	vec4 woundA = woundTurns(woundAt / woundBy, woundPx / woundBy), woundB = woundTurns(woundAt / (2.0 * woundBy), 0.5 * woundPx / woundBy), woundNow = mix(woundA, woundB, woundMix);
	float woundSeen = 1.0 - 0.45 * smoothstep(0.0, 3.0, woundStep), woundGap = woundNow.x, woundOne = woundNow.y;
	// (light runs along a bundle of round threads as one long streak each way it is seen from: streaks across the turns)
	float woundStreak = finNoise(woundC * 6.0 + vec2(0.012 * woundX, 0.0)) + 0.6 * finNoise(woundC * 15.0 + vec2(0.03 * woundX, 7.0)), woundEach = woundNow.w;
	float woundTone = mix(1.0 - 0.27, mix(1.0, 0.10, woundGap), woundSeen) * (1.0 + 0.30 * woundStreak) * (1.0 + 0.16 * woundEach * woundSeen);
	diffuseColor.rgb = mix(diffuseColor.rgb * woundTone, vec3(0.62, 0.635, 0.64), woundFoot);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
	roughnessFactor = mix(roughnessFactor + 0.4 * woundGap * woundSeen, 0.22, woundFoot);`)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n\tmetalnessFactor = mix(metalnessFactor, 0.0, woundFoot);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
	normal = normalize(normal + vWoundOut * 0.75 * woundOne * woundSeen * (1.0 - woundFoot));`);
  } };
}

function creased({ unit = 1, size = 34, depth = 1 }) {
  const uniforms = { uCrease: { value: new THREE.Vector2(1 / unit, depth) }, uCreaseSize: { value: 1 / size } };
  return { name: 'creased', patch(shader) {
    coordinates(shader);
    Object.assign(shader.uniforms, uniforms);
    head(shader, `uniform vec2 uCrease;
uniform float uCreaseSize;
float creaseHash(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
// (an even noise and its slope)
vec4 creaseNoise(vec3 p) {
	vec3 i = floor(p), f = fract(p), u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0), du = 30.0 * f * f * (f * (f - 2.0) + 1.0);
	float a = creaseHash(i), b = creaseHash(i + vec3(1,0,0)), c = creaseHash(i + vec3(0,1,0)), d = creaseHash(i + vec3(1,1,0)), e = creaseHash(i + vec3(0,0,1)), g = creaseHash(i + vec3(1,0,1)), h = creaseHash(i + vec3(0,1,1)), k = creaseHash(i + vec3(1,1,1));
	float k1 = b - a, k2 = c - a, k3 = e - a, k4 = a - b - c + d, k5 = a - c - e + h, k6 = a - b - e + g, k7 = -a + b + c - d + e - g - h + k;
	return vec4(2.0 * (a + k1 * u.x + k2 * u.y + k3 * u.z + k4 * u.x * u.y + k5 * u.y * u.z + k6 * u.z * u.x + k7 * u.x * u.y * u.z) - 1.0,
		2.0 * du * vec3(k1 + k4 * u.y + k6 * u.z + k7 * u.y * u.z, k2 + k5 * u.z + k4 * u.x + k7 * u.z * u.x, k3 + k6 * u.x + k5 * u.y + k7 * u.x * u.y));
}
// (a ridge where the noise crosses its middle: its slope turns there over a short way, as a fold does)
vec3 creaseRidge(vec4 n, float sharp) { float r = sqrt(n.x * n.x + sharp); return -n.yzw * n.x / r * max(0.0, 1.0 - 1.4 * abs(n.x)); }`);
    head(shader, 'varying mat3 vCreaseTurn;'); head(shader, 'varying mat3 vCreaseTurn;', 'vertexShader');
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvCreaseTurn = normalMatrix;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
	{
		vec3 creaseAt = vFinishAt * uCrease.x * uCreaseSize; float creasePx = length(fwidth(creaseAt));
		// (a fold narrower than a few pixels would glitter as the tube moves: each size of fold goes before it gets there, and what is left of
		// the change from pixel to pixel widens the highlight instead)
		vec4 bend = creaseNoise(creaseAt * 0.6 + 11.0); float creaseSoft = 40.0 * creasePx * creasePx;
		vec3 slope = 0.16 * bend.yzw + 0.30 * creaseRidge(creaseNoise(creaseAt * vec3(1.9, 1.0, 1.0) + 0.7 * bend.x), 0.02 + creaseSoft) * (1.0 - smoothstep(0.12, 0.3, creasePx)) + 0.17 * creaseRidge(creaseNoise(creaseAt * vec3(4.6, 2.3, 2.3) + 1.1 * bend.x + 5.0), 0.03 + 3.0 * creaseSoft) * (1.0 - smoothstep(0.03, 0.09, creasePx));
		normal = normalize(normal - uCrease.y * vCreaseTurn * slope);
		vec3 creaseTurned = fwidth(normal); roughnessFactor = sqrt(min(1.0, roughnessFactor * roughnessFactor + min(0.3, 3.0 * dot(creaseTurned, creaseTurned))));
	}`);
  } };
}
