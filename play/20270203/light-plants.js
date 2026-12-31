// Plants as cards for every game: one sheet of pictures (oak, lime, maple, two groves, hazel, hawthorn, a hedge; made with an AI picture service, Higgsfield, Nano Banana 3, cut out and
// evened; the groves and the hedge are put together from the same plants), how each is found in it, and the lines of a shader that read one. Lit by the game that uses them.
//   const plants = await loadPlants(ctx);            the sheet (half as wide on phones) and which way each leaf mass looks
//   uniforms: { ...plants.uniforms }, fragmentShader: `${LOOK} void main() { vec4 t = plant(); ... vec4 f = texture2D(uPlantFacing, atSheet); ... }`
// plant() wants: vAt (0 to 1 on the card), vCell (number in CELLS), vOwn (x -1 or 1 mirrored, y 0 to 6.28 one number of its own, w how much it may bend: 1). It gives colour (linear) and cover; uPlantFacing: xy the way it looks (right, up), z how thick.
import * as THREE from 'three';
import { loadPicture } from './light-surface.js';

const FOLDER = new URL('../../assets/play/20270129/plants/', import.meta.url).href;
// rect: left, bottom, width, height in the sheet (0 to 1). size: metres. cover: what the cover of each mip level is multiplied by, so that a tree is as dense far away as it is near (measured on the pictures)
export const SHEET = Object.freeze({
  'oak': { rect: [0.003906, 0.510417, 0.413086, 0.484375], size: [14.1, 12.4], cover: [1.0, 0.947, 0.914, 0.901, 0.969, 1.137, 1.189] },
  'lime': { rect: [0.424805, 0.510417, 0.265137, 0.484375], size: [10.51, 14.4], cover: [1.0, 0.955, 0.909, 0.885, 1.049, 1.021, 1.475] },
  'maple': { rect: [0.697754, 0.510417, 0.271973, 0.484375], size: [8.09, 10.8], cover: [1.0, 0.961, 0.934, 0.9, 0.944, 1.035, 1.067] },
  'grove-a': { rect: [0.000000, 0.166667, 0.500000, 0.333333], size: [36.0, 18.0], cover: [1.0, 0.944, 0.939, 0.921, 0.976, 0.937, 0.858] },
  'grove-b': { rect: [0.500000, 0.166667, 0.500000, 0.333333], size: [36.0, 18.0], cover: [1.0, 0.952, 0.94, 0.902, 1.06, 0.916, 0.804] },
  'hazel': { rect: [0.003906, 0.003906, 0.168457, 0.156250], size: [4.17, 2.9], cover: [1.0, 0.972, 0.948, 0.939, 1.088, 1.591, 1.139] },
  'hawthorn': { rect: [0.180176, 0.003906, 0.262207, 0.156250], size: [4.92, 2.2], cover: [1.0, 1.021, 1.026, 1.002, 0.971, 1.212, 1.623] },
  'hedge': { rect: [0.450195, 0.003906, 0.545898, 0.156250], size: [13.51, 2.9], cover: [1.0, 0.97, 0.956, 0.935, 0.948, 1.579, 1.068] },
});
export const CELLS = Object.keys(SHEET), LEVELS = 8;

export const LOOK = `varying vec3 vP; varying vec2 vAt; varying vec4 vOwn; varying vec3 vSide; varying float vCell; uniform sampler2D uPlants, uPlantFacing; uniform vec4 uRectOf[${CELLS.length}]; uniform float uCoverOf[${CELLS.length * LEVELS}]; uniform vec2 uSheet; uniform float uFirst; vec2 atSheet; float inCard;
// the picture, bent a little differently for each tree above its trunk; the cover kept from level to level
vec4 plant() { int c = int(vCell + 0.5); vec4 r = uRectOf[c]; vec2 u = vAt; float up = smoothstep(0.12, 0.9, u.y); u.x += up * (0.045 * sin(u.y * 4.2 + vOwn.y) + 0.030 * sin(u.y * 9.0 + 2.3 * vOwn.y)) + up * 0.035 * sin(6.2831853 * u.x + vOwn.y * 1.7) * vOwn.w; u.y += 0.030 * vOwn.w * sin(5.0 * u.x + vOwn.y) * u.y * (1.0 - u.y) * 4.0; vec2 e = min(u, 1.0 - u); inCard = step(0.0, min(e.x, e.y)); atSheet = r.xy + clamp(u, 0.0, 1.0) * r.zw; vec2 dx = dFdx(u) * r.zw, dy = dFdy(u) * r.zw; float level = clamp(0.5 * log2(max(dot(dx * uSheet, dx * uSheet), dot(dy * uSheet, dy * uSheet)) + 1e-6), 0.0, 6.0); vec4 t = textureGrad(uPlants, atSheet, dx, dy);
	float l = min(level + uFirst, ${LEVELS - 1}.0); int k = int(l); float keep = mix(uCoverOf[c * ${LEVELS} + k], uCoverOf[c * ${LEVELS} + min(k + 1, ${LEVELS - 1})], fract(l)); t.a *= keep * inCard; return t; }`;

export const plantUniforms = (sheet, facing) => ({ uPlants: { value: sheet }, uPlantFacing: { value: facing }, uSheet: { value: new THREE.Vector2(sheet.image.width, sheet.image.height) }, uFirst: { value: sheet.image.width < 1500 ? 1 : 0 }, uRectOf: { value: CELLS.map((c) => new THREE.Vector4(...SHEET[c].rect)) }, uCoverOf: { value: CELLS.flatMap((c) => Array.from({ length: LEVELS }, (_, l) => SHEET[c].cover[Math.min(l, SHEET[c].cover.length - 1)])) } });
export async function loadPlants({ signal, own = (one) => one, lowTier }) {
  const one = (name, colorSpace) => loadPicture(FOLDER + name, { signal, own, colorSpace, sharp: 1 }), [sheet, facing] = await Promise.all([one(`plants${lowTier ? '-half' : ''}.webp`, THREE.SRGBColorSpace), one('plants-facing.webp', THREE.NoColorSpace)]); return { sheet, facing, uniforms: plantUniforms(sheet, facing) };
}
