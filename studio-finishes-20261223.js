import * as THREE from 'three';

// Finishes a material slot asks for by name in its own source manifest (`finish: { film | print | bare | specular }`),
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
// print: the lines in the edge of a layered part: { axis: [x, y, z], from, to, pitch, width, line: '#rrggbb' }, in the model's own
//   units (width: the share of each pitch that is line), on faces square to nothing but the axis. Each pixel takes the share of
//   line under it and a little round it, and lines closer than about three pixels run together: first two by two (an
//   even number of lines; half as many, twice as wide), and those in turn into their mean tone, so they neither shimmer nor beat
//   against the pixels. The screen's pixels are meant: a canvas drawn at twice the screen's
//   density is made smaller again after this, and would beat there.
// bare: mill-finish metal: { axis: [x, y, z] (the sheet's own normal), scale, tone, cut }: a slow, uneven tone on the sheet's
//   faces, and a plainer, slightly darker cut edge.
// specular: how strongly the surface mirrors the room (three's specularIntensity), 0 to 1.
// The Mk.7 seat's own finishes (studio-finishes-seat-20261224.js) are fetched with the first model that has a slot asking for one:
// await finishesFor(manifest) before its slots are made; every other page never asks for that file.
export const FILM_RENDER_ORDER = 2.5; // after the opaque parts and a tour's result field (2), before its fading parts (3)
// A material's own finish: its film's veil uniform (null without one), and the shader part to carry over to a copy of it (a clone keeps
// neither). Kept here rather than in userData, which three copies as JSON.
const FINISHES = new WeakMap();
export const filmOf = (material) => FINISHES.get(material)?.film || null;
export const finishOf = (material) => FINISHES.get(material) || null;
let seat = null;
const SEAT = ['rolled', 'cut', 'webbing', 'hide', 'loops', 'spangle', 'bright', 'patch', 'dark'];
export async function finishesFor(manifest) {
  if (!seat && manifest.materials?.some(({ finish }) => finish && SEAT.some((kind) => finish[kind]))) seat = await import('./studio-finishes-seat-20261224.js');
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
  if (!parts.length) { const own = seat?.installSeatFinish(material, source); if (own) FINISHES.set(material, { patch: own.patch, key: own.key, film: null }); return; }
  const patch = (shader, renderer) => { for (const part of parts) part.patch(shader, renderer); }, name = `studio-finish-1:${parts.map((part) => part.name).join('+')}`;
  FINISHES.set(material, { patch, key: name, film: parts.find((part) => part.film)?.film || null });
  const own = Object.hasOwn(material, 'onBeforeCompile') ? material.onBeforeCompile : null;
  const ownKey = own ? material.customProgramCacheKey() : 'plain';
  material.onBeforeCompile = (shader, renderer) => { own?.call(material, shader, renderer); patch(shader, renderer); };
  const key = `${ownKey}|${name}`;
  material.customProgramCacheKey = () => key;
}

// A finish's own coordinates: the part's, before it moves, so a mark stays on the part it is on.
function coordinates(shader) {
  if (shader.vertexShader.includes('vFinishAt')) return;
  shader.vertexShader = shader.vertexShader.replace('void main() {', 'varying vec3 vFinishAt;\nvarying vec3 vFinishNormal;\nvoid main() {')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvFinishAt = position;\n\tvFinishNormal = normal;');
  shader.fragmentShader = shader.fragmentShader.replace('void main() {', 'varying vec3 vFinishAt;\nvarying vec3 vFinishNormal;\nvoid main() {');
}

function film(material, { tint = '#d3dade', edge = '#8d9aa3', wall = 0.3, most = 0.86, shade = 0.12, gloss = 1 } = {}) {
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
  return { name: 'film', film: { veil }, patch(shader) {
    Object.assign(shader.uniforms, uniforms);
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
