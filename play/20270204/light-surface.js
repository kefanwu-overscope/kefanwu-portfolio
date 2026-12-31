// Real surfaces for the games, one list for all: asphalt, grass, concrete, plaster, steel, cloth, wood, rubber, snow, lava, rock. Pictures made with an AI picture service from words alone (Higgsfield; which, and how
// large they are in metres: tools/studio-play-20270119/light.md); never for the project's own models. A picture is fetched only when a game asks for it, half as wide on phones, and belongs to the game that asked.
//   const [road, steel] = await loadSurfaces(ctx, ['asphalt-fresh', 'steel-brushed']);
//   road.dress(material, { unit: 1 });                    a MeshStandardMaterial that has not been drawn yet
// dress() lays it on the world (or on the thing itself), in true metres; mixes the picture with itself so that no repeat shows; gives grain to the light (normal) and to the shine (roughness).
import * as THREE from 'three';
import { apart, quiet } from './light-room.js';

const FOLDER = new URL('../../assets/play/20270129/surfaces/', import.meta.url).href;
// metres: what one picture covers. rough: [on its darkest, on its brightest places]. relief: how much of its light and dark is height (m from black to white); 0 where dark is colour and not depth.
// vary: false for a pattern that has to stay in step (planks, studs, threads). grey: its mean, linear, so that a surface can also be only a grain on another colour.
export const SURFACES = Object.freeze({
  'asphalt-fresh': { metres: [1.421, 1.421], rough: [0.93, 0.7], relief: 0.0045 },
  'asphalt-rubber': { metres: [3.707, 3.707], rough: [0.52, 0.86], relief: 0.0045, vary: false },
  'grass-mown': { metres: [2.78, 2.78], rough: [0.98, 0.8], relief: 0.023 },
  'grass-meadow': { metres: [2.78, 2.78], rough: [0.98, 0.82], relief: 0.027 },
  'concrete-poured': { metres: [2.78, 2.78], rough: [0.8, 0.62], relief: 0.01 },
  'concrete-painted': { metres: [2.78, 2.78], rough: [0.84, 0.56], relief: 0.0082 },
  'wall-render': { metres: [1.854, 1.854], rough: [0.92, 0.75], relief: 0.0097 },
  'steel-painted': { metres: [0.927, 0.927], rough: [0.54, 0.38], relief: 0.0021 },
  'steel-brushed': { metres: [0.463, 0.463], rough: [0.48, 0.28], relief: 0.0002 },
  'cloth-banner': { metres: [0.148, 0.148], rough: [0.95, 0.78], relief: 0.0013, vary: false },
  'rubber-mat': { metres: [0.34, 0.266], rough: [0.86, 0.52], relief: 0.0031, vary: false },
  'vinyl-track': { metres: [0.935, 0.935], rough: [0.46, 0.26], relief: 0.002 },
  'bench-wood': { metres: [0.927, 0.833], rough: [0.6, 0.4], relief: 0.00091, vary: false },
  'snow-field': { metres: [3.707, 3.707], rough: [0.72, 0.58], relief: 0.063 },
  'lava-crust': { metres: [1.895, 1.895], rough: [0.94, 0.7], relief: 0.023 },
  'gravel': { metres: [0.71, 0.71], rough: [0.95, 0.74], relief: 0.005 },
  'rock-basalt': { metres: [3.707, 3.707], rough: [0.95, 0.7], relief: 0.07 },
  'roof-felt': { metres: [1.854, 1.854], rough: [0.96, 0.82], relief: 0.0031 },
  'concrete-painted-panels': { metres: [2.78, 2.78], rough: [0.84, 0.56], relief: 0.0073 },
  'concrete-poured-panels': { metres: [2.78, 2.78], rough: [0.8, 0.62], relief: 0.0092 },
});

// A picture off the server as a texture of the caller's. (createImageBitmap: decoded beside the frames)
export async function loadPicture(address, { signal, own = (one) => one, colorSpace = THREE.SRGBColorSpace, repeat = false, mips = true, sharp = 8 } = {}) {
  const answer = await fetch(address, { signal }); if (!answer.ok) throw new Error(`${address} did not come (${answer.status})`); const image = await createImageBitmap(await answer.blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  const t = own(new THREE.Texture(image)); t.flipY = false; t.colorSpace = colorSpace; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = mips; t.minFilter = mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = sharp; t.needsUpdate = true; own({ dispose: () => image.close?.() }); return t;
}

// Its relief: red and green the slope (0.5 is flat, one step of the picture's own metres), blue its light and dark round the mean (0.5), alpha a broad, slow change without a repeat of its own.
function reliefOf(renderer, own, picture) {
  const { width, height } = picture.image, target = own(new THREE.WebGLRenderTarget(width, height, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 4 })); let mean = [0.5, 0.5, 0.5];
  apart(renderer, (pass) => {
    const m = quiet({ uniforms: { uMap: { value: picture } }, vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: `precision highp float; uniform sampler2D uMap; out vec4 o; const vec2 S = vec2(${width}.0, ${height}.0); float L(vec2 p) { return sqrt(dot(textureLod(uMap, p / S, 0.0).rgb, vec3(0.2126, 0.7152, 0.0722))); }
void main() { vec2 p = gl_FragCoord.xy; float a = L(p + vec2(-1, 1)), b = L(p + vec2(0, 1)), c = L(p + vec2(1, 1)), d = L(p + vec2(-1, 0)), e = L(p + vec2(1, 0)), f = L(p + vec2(-1, -1)), g = L(p + vec2(0, -1)), h = L(p + vec2(1, -1)); vec2 s = vec2((c + 2.0 * e + h) - (a + 2.0 * d + f), (a + 2.0 * b + c) - (f + 2.0 * g + h)) / 8.0; float mean = sqrt(dot(textureLod(uMap, vec2(0.5), 12.0).rgb, vec3(0.2126, 0.7152, 0.0722))); o = vec4(clamp(0.5 - 2.0 * s, 0.0, 1.0), clamp(0.5 + 1.2 * (L(p) - mean), 0.0, 1.0), 1.0); }` }); pass(m, target); m.dispose();
    const one = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false }), n = quiet({ uniforms: { uMap: { value: picture } }, vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'precision highp float; uniform sampler2D uMap; out vec4 o; void main() { o = vec4(sqrt(textureLod(uMap, vec2(0.5), 12.0).rgb), 1.0); }' }), px = new Uint8Array(4); pass(n, one); renderer.readRenderTargetPixels(one, 0, 0, 1, 1, px); n.dispose(); one.dispose(); mean = [0, 1, 2].map((i) => Math.max(1e-3, (px[i] / 255) ** 2));
  });
  return { texture: target.texture, mean };
}

const HEAD = (simple, once, grain) => `uniform sampler2D lsMap, lsRelief; uniform vec4 lsSize, lsHow, lsRough; uniform vec3 lsMean, lsTint; vec3 lsN = vec3(0.0); float lsR = 0.5, lsBroad = 0.5;
float lsHash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float lsNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(lsHash(i), lsHash(i + vec2(1, 0)), f.x), mix(lsHash(i + vec2(0, 1)), lsHash(i + vec2(1, 1)), f.x), f.y); }
// at: metres on the surface. Two looks at different places of the picture, changing over in slow patches: no repeat to be seen (after I. Quilez)
vec3 lsLook(vec2 at) { vec2 u = at * lsSize.xy, dx = dFdx(u), dy = dFdy(u); ${once ? '' : 'lsBroad = 0.65 * lsNoise(at * 0.11 + 7.0) + 0.35 * lsNoise(at * 0.37); '}vec4 r; vec3 c;
	${grain ? 'r = textureGrad(lsRelief, u, dx, dy); float l = max(0.0, 1.0 + (r.b - 0.5) / (1.2 * sqrt(dot(lsMean, vec3(0.2126, 0.7152, 0.0722))))); c = lsMean * l * l;' : simple || once ? 'c = textureGrad(lsMap, u, dx, dy).rgb; r = textureGrad(lsRelief, u, dx, dy);' : 'if (lsSize.z > 0.5) { float l = 8.0 * lsNoise(u * 0.31 + 3.0), i = floor(l), f = fract(l); vec2 a = sin(vec2(3.0, 7.0) * i), b = sin(vec2(3.0, 7.0) * (i + 1.0)); f = smoothstep(0.25, 0.75, f); c = mix(textureGrad(lsMap, u + a, dx, dy).rgb, textureGrad(lsMap, u + b, dx, dy).rgb, f); r = mix(textureGrad(lsRelief, u + a, dx, dy), textureGrad(lsRelief, u + b, dx, dy), f); } else { c = textureGrad(lsMap, u, dx, dy).rgb; r = textureGrad(lsRelief, u, dx, dy); }'}
	lsR = r.b; lsN = vec3((r.rg - 0.5) * lsHow.x, 0.0); return c; }`;

function surfaceOf({ name, map, relief, mean, simple }) {
  const spec = SURFACES[name];
  // plane: 'top' (seen from above: x and z of the world), 'auto' (each face by the side it looks to: walls keep up and down), 'uv' (the thing's own uv, in metres when `unit` is 1). space: 'world', or 'own' for a thing that moves.
  // unit: units of the game in a metre. size: 2 draws it twice as large. turn: degrees. share: 1 the picture's own colour times `tint`, 0 only its light and dark on the colour the material has. bump, shine: more or less relief, a shift of the roughness.
  // once: one look and no slow light and dark: for a small thing (a plate, a table) on which no repeat can be seen. With share 0 besides, the light and dark is read from the relief and the picture itself not at all.
  // broad: slow light and dark over metres (0.12). keepRough: the roughness of the material stays, only its grain is added.
  const dress = (material, { plane = 'auto', space = 'world', unit = 1, size = 1, turn = 0, share = 1, tint = 0xffffff, bump = 1, shine = 0, broad = 0.12, keepRough = false, far = 60, once = false } = {}) => {
    const px = map.image.width, [w, h] = spec.metres, uniforms = { lsMap: { value: map }, lsRelief: { value: relief }, lsMean: { value: new THREE.Vector3(...mean) }, lsTint: { value: new THREE.Color(tint) }, lsSize: { value: new THREE.Vector4(1 / (w * size), 1 / (h * size), spec.vary === false ? 0 : 1, share) },
      lsHow: { value: new THREE.Vector4(bump * spec.relief / (w / px) * 0.5, broad, turn * Math.PI / 180, far * unit) }, lsRough: { value: new THREE.Vector4(spec.rough[0] + shine, spec.rough[1] + shine, keepRough ? 1 : 0, 0) } }, was = material.onBeforeCompile, key = material.customProgramCacheKey.call(material), one = (1 / unit).toFixed(6);
    material.onBeforeCompile = function (shader, r) { was.call(this, shader, r); Object.assign(shader.uniforms, uniforms); const uv = plane === 'uv', own = space === 'own' || uv;
      shader.vertexShader = `${own ? 'varying vec3 lsAt, lsWay; ' : ''}${uv ? 'varying vec2 lsUv;' : ''}\n${shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n\t${own ? 'lsAt = position; lsWay = normal;' : ''}${uv ? ' lsUv = uv;' : ''}`)}`;
      shader.fragmentShader = `${own ? 'varying vec3 lsAt, lsWay; ' : ''}${uv ? 'varying vec2 lsUv;' : ''}\n${shader.fragmentShader.replace('#include <common>', `#include <common>\n${HEAD(simple, once, once && share === 0)}`).replace('#include <color_fragment>', `#include <color_fragment>
	vec3 lsT, lsB; { ${own ? 'vec3 p = lsAt, n = normalize(lsWay);' : 'vec3 p = ((vec4(-vViewPosition, 1.0) - viewMatrix[3]) * viewMatrix).xyz, n = normalize(cross(dFdx(p), dFdy(p)));'} vec2 at;
		${uv ? 'at = lsUv; lsT = vec3(1.0, 0.0, 0.0); lsB = vec3(0.0, 1.0, 0.0);' : plane === 'top' ? 'at = vec2(p.x, -p.z); lsT = vec3(1.0, 0.0, 0.0); lsB = vec3(0.0, 0.0, -1.0);' : 'vec3 b = abs(n); if (b.y > 0.7071) { at = vec2(p.x, -p.z); lsT = vec3(1.0, 0.0, 0.0); lsB = vec3(0.0, 0.0, -1.0); } else if (b.x > b.z) { at = vec2(p.z, p.y); lsT = vec3(0.0, 0.0, 1.0); lsB = vec3(0.0, 1.0, 0.0); } else { at = vec2(p.x, p.y); lsT = vec3(1.0, 0.0, 0.0); lsB = vec3(0.0, 1.0, 0.0); }'}
		float c = cos(lsHow.z), s = sin(lsHow.z); at = mat2(c, -s, s, c) * at * ${uv ? '1.0' : one}; vec3 seen = lsLook(at), t = lsT * c + lsB * s; lsB = lsB * c - lsT * s; lsT = t; lsN *= smoothstep(lsHow.w, lsHow.w * 0.35, length(vViewPosition));
		diffuseColor.rgb = mix(diffuseColor.rgb * (dot(seen, vec3(0.2126, 0.7152, 0.0722)) / dot(lsMean, vec3(0.2126, 0.7152, 0.0722))), seen * lsTint, lsSize.w) * (1.0 + 2.0 * lsHow.y * (lsBroad - 0.5)); }`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n\t{ float g = mix(lsRough.x, lsRough.y, lsR); roughnessFactor = clamp(lsRough.z > 0.5 ? roughnessFactor + (g - 0.5 * (lsRough.x + lsRough.y)) : g, 0.04, 1.0); }')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n\tnormal = normalize(normal + mat3(${own ? 'viewMatrix * lsTurn' : 'viewMatrix'}) * (lsT * lsN.x + lsB * lsN.y));`)}`;
      if (own) { shader.vertexShader = `varying mat3 lsTurnV;\n${shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n\tlsTurnV = mat3(modelMatrix);')}`; shader.fragmentShader = `varying mat3 lsTurnV;\n${shader.fragmentShader.replace('mat3(viewMatrix * lsTurn)', '(mat3(viewMatrix) * lsTurnV)')}`; } };
    material.customProgramCacheKey = () => `${key}|surface|${plane}|${space}|${unit}|${simple ? 1 : 0}${once ? (share === 0 ? 'g' : 'o') : ''}`; material.needsUpdate = true; return uniforms; // (the numbers can still be changed while it is drawn)
  };
  return { name, map, relief, mean, spec, dress };
}

// ctx: the play's (renderer, own, signal, lowTier). At most three at a time for a game, two on a phone: each is 11 MB on the graphics card, 3 MB half as wide.
export async function loadSurfaces(ctx, names, { half = ctx.lowTier } = {}) {
  return Promise.all([names].flat().map(async (name) => { if (!SURFACES[name]) throw new Error(`There is no surface "${name}".`); const map = await loadPicture(`${FOLDER}${name}${half ? '-half' : ''}.webp`, { signal: ctx.signal, own: ctx.own, repeat: true }); const { texture, mean } = reliefOf(ctx.renderer, ctx.own, map); return surfaceOf({ name, map, relief: texture, mean, simple: !!half }); }));
}
