import * as THREE from 'three';

// Finishes of the seat's package (tools/seat-mk7-20261224) and of its two shop kits, beside the shared ones in
// studio-finishes-20261223.js. A slot asks for one by name in its own source manifest; a slot without the field is left alone.
// They are drawn on the part's own surface coordinates (`uv`, in millimetres), so they stay on the part however it folds or bends.
//
// finish.rolled: { grain, tone, marks, wave, gloss }  bare aluminium, in the sheet's own flat coordinates (uv: the blank's u and v), so the rolling
//   grain runs across the whole sheet and follows it through every bend. Fine streaks along u, a slow uneven tone, a slight waviness that moves
//   the reflections, a few thin scratches. gloss: small sharp lights on what is curved (the fused joints).
//   The page's camera has no perspective and its room is nearly even, so by the page's own light a flat panel is one flat grey, and dark where
//   it looks away from the lamp. This metal therefore mirrors a near room of its own: broad light and dark places a few hundred millimetres
//   away, looked up from each point of the sheet, on both of its faces alike. The page's lamp still shades it and drops shadows on it. It is
//   neutral, and however it is turned its brightest place stays clearly below the page's white.
// finish.cut: { lines }  the sheet's cut edge: short streaks across it. uv.x runs along the edge. It too stays below the page's white.
// finish.webbing: { rib, depth, edge, sheen }  woven belt: ribs across it between two cords along each border. uv.x across (0 in the middle), uv.y along; edge: half the width.
// finish.hide: { size, depth, dent }  a black, grained, leather-like cloth: a net of fine lines and small shallow wrinkles, in one broad dull light. How thick
//   and full the pad under it is, and its folds, are the mesh's. Black from every side: it does not turn silver at a low angle.
// finish.loops: { pitch }  hook-and-loop tape: rows of small dark tufts.
// finish.spangle: { size }  hot-dipped or worn plain steel: slow patches.
// finish.bright: { scale, low, span }  small bright zinc-plated steel: the near room again, `scale` times as fine, from `low` to low + span as shown.
// finish.patch: { edge, long }  a black cloth patch sewn on: a row of stitches a little inside its border. uv.x across (0 in the middle, to
//   `edge`), uv.y along (0 to `long`).
// finish.dark: { top }  black plastic, rubber, cloth and paint: as the page lights it, but never lighter than `top` (as shown, 0 to 1).
// finish.specular: how strongly a painted face mirrors (1: as usual); alone it leaves the material to the shared finishes.
//
// Every pattern fades into its mean before it gets finer than a pixel, so nothing shimmers. The same coordinates always give the same
// picture. The shared file asks for this one when a manifest names one of its kinds (finishesFor in studio-finishes-20261223.js), and installs
// and hands on its finishes like its own; the tour's machines take them from here (project-model-tour-seat-kits-20261224.js).
// installSeatFinishes(nodes) does the same by hand for a loaded model.
const FINISHES = new WeakMap(), KINDS = ['rolled', 'cut', 'webbing', 'hide', 'loops', 'spangle', 'bright', 'patch', 'dark'];
export const seatFinishOf = (material) => FINISHES.get(material) || null;

export function installSeatFinish(material, source) {
  const finish = source?.finish, kind = finish && KINDS.find((name) => finish[name]);
  if (finish?.specular !== undefined && material.isMeshPhysicalMaterial) material.specularIntensity = finish.specular;
  if (!kind || !material.isMeshPhysicalMaterial || FINISHES.has(material)) return null;
  const made = MAKE[kind](finish[kind], material), key = `seat-finish-14:${kind}`;
  const patch = (shader) => {
    Object.assign(shader.uniforms, { uSeatA: { value: new THREE.Vector4(...made.a) }, uSeatB: { value: made.b || 0 } });
    shader.vertexShader = shader.vertexShader.replace('void main() {', 'varying vec2 vSeatAt;\nvarying vec3 vSeatFrom;\nvoid main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvSeatAt = uv;\n\tvSeatFrom = mat3(modelMatrix) * transformed / length(modelMatrix[0].xyz);');
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', `${HEAD}\n${made.head || ''}\nvoid main() {`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n\tvec2 seatDx = dFdx(vSeatAt), seatDy = dFdy(vSeatAt);\n\tfloat seatPixel = max(length(seatDx), length(seatDy));\n\tfloat seatTone = 0.0, seatRough = 0.0; vec2 seatSlope = vec2(0.0);\n${made.body}\n\tdiffuseColor.rgb *= 1.0 + seatTone;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n\troughnessFactor = clamp(roughnessFactor + seatRough, 0.06, 1.0);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
	if (dot(seatSlope, seatSlope) > 0.0) {
		vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition), r0 = cross(q1, normal), r1 = cross(normal, q0);
		vec3 tu = r0 * seatDx.x + r1 * seatDy.x, tv = r0 * seatDx.y + r1 * seatDy.y; float d = dot(q0, r0), s = d < 0.0 ? -1.0 : 1.0;
		normal = normalize(normal - s * (seatSlope.x * tu / max(length(tu), 1e-9) + seatSlope.y * tv / max(length(tv), 1e-9)));
	}`)
      .replace('#include <opaque_fragment>', `${made.end || ''}#include <opaque_fragment>`);
  };
  FINISHES.set(material, { patch, key, kind });
  const own = Object.hasOwn(material, 'onBeforeCompile') ? material.onBeforeCompile : null, ownKey = own ? material.customProgramCacheKey() : 'plain';
  material.onBeforeCompile = (shader, renderer) => { own?.call(material, shader, renderer); patch(shader, renderer); };
  material.customProgramCacheKey = () => `${ownKey}|${key}`;
  material.needsUpdate = true;
  return FINISHES.get(material);
}

// For a page whose inspector does not know these finishes yet: every slot of a loaded model, once. (beforeRender gives the nodes)
export function installSeatFinishes(nodes) {
  let added = 0;
  for (const node of nodes) for (const material of Array.isArray(node.material) ? node.material : [node.material]) if (installSeatFinish(material, material?.userData?.source)) added++;
  return added;
}

// How brightly the page's own lamps fall here, 0 to 1, shadows and all, and which way a mirror here would look.
const LIT = `
	float seatLit = clamp(dot(reflectedLight.directDiffuse, vec3(0.3333)) / max(RECIPROCAL_PI * dot(material.diffuseContribution, vec3(0.3333)), 1e-5) / 2.4, 0.0, 1.0);
	vec3 seatEye = isOrthographic ? vec3(0.0, 0.0, 1.0) : normalize(vViewPosition), seatUp = transpose(mat3(viewMatrix)) * normal, seatRay = transpose(mat3(viewMatrix)) * reflect(-seatEye, normal);`;
const METAL = `${LIT}
	{
		// (lying flat, the whole sheet is seen at once and mirrors one place only: one calm sheen from its one end to the other instead of the room's patches, and quieter lines)
		vec3 seatIn = vSeatFrom + 0.8 * seatRay; float seatFlat = smoothstep(0.80, 0.97, seatUp.y), calm = 0.5 + 0.5 * sin(0.0020 * (vSeatAt.y - 107.5) + 0.0007 * vSeatAt.x + 1.4 * dot(seatRay, vec3(0.8, 0.0, 0.6)) - 0.8);
		// (realism-20270118: a flat panel mirrors one broad place of the room, light running out slowly across it, as rolled sheet does in the photographs; the room's
		// small patches read as dented sheet. What is bent small, the raised rims and the bends, still turns through the whole room.)
		float room = mix(mix(seatRoom(seatIn), seatRoom(0.34 * vSeatFrom + 0.62 * seatRay + vec3(0.35, 0.1, 0.2)), 0.72), 0.48 + 0.58 * calm, seatFlat);
		float shown = 0.265 + 0.50 * room + 0.05 * seatUp.y + 0.10 * (seatLit - 0.5);
		if (uSeatB > 0.0) { float glint = pow(max(dot(seatRay, normalize(vec3(-0.35, 0.9, 0.3))), 0.0), 24.0); glint += pow(max(dot(seatRay, normalize(vec3(0.5, 0.75, 0.45))), 0.0), 24.0); glint += pow(max(dot(seatRay, normalize(vec3(-0.5, 0.3, -0.8))), 0.0), 24.0); shown += 0.28 * uSeatB * glint; }
		shown *= 1.0 + mix(1.0, 0.35, seatFlat) * seatTone; shown = shown < 0.7 ? shown : 0.7 + 0.16 * (1.0 - exp((0.7 - shown) / 0.16));
		outgoingLight = vec3(seatLight(clamp(shown, 0.2, 0.86)));
	}
	`;
// The cut edges' bright places are drawn together, softly, below the page's white.
const CAP = `
	{ vec3 lit = outgoingLight; float most = max(lit.r, max(lit.g, lit.b)), knee = 0.3; if (most > knee) { float down = pow(most / knee, -0.66); outgoingLight = lit * down * (1.0 + 0.8 * (1.0 - down) * seatTone); float top = max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b)); if (top > 0.52) outgoingLight *= (0.52 + 0.14 * (1.0 - exp((0.52 - top) / 0.14))) / top; } }
	`;
// (realism-20270118: one large soft lamp over the seat and a wider, weaker one beside the eye. The pads' own shape, which is in their mesh, makes the light
// run out slowly over them and turn at their puffed edges; the grain breaks it into small dull glints. No pattern of light and dark of the shader's own.)
const LEATHER = `${LIT}
	{
		// (the lamps stand above and to the left of the eye, near enough that each place of the seat sees them a little differently, and one low on the right)
		vec3 seatTo = normalize(seatEye * mat3(viewMatrix)), seatSide = normalize(vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]));
		vec3 lampA = normalize(1.5 * seatTo - 1.5 * seatSide + vec3(0.0, 4.1, 0.0) - vSeatFrom), lampB = normalize(1.7 * seatTo + 2.9 * seatSide + vec3(0.0, 1.6, 0.0) - vSeatFrom);
		float one = max(dot(seatUp, normalize(lampA + seatTo)), 0.0), two = max(dot(seatUp, normalize(lampB + seatTo)), 0.0), rim = pow(1.0 - max(dot(normal, seatEye), 0.0), 3.0);
		float over = max(dot(seatUp, normalize(normalize(vec3(-0.2, 3.4, 0.5) - vSeatFrom) + 0.8 * seatTo)), 0.0);
		float dull = 0.075 * pow(one, 12.0) + 0.09 * pow(two, 14.0) + 0.14 * pow(over, 6.0), shine = 0.23 * pow(one, 46.0) + 0.17 * pow(two, 50.0) + 0.20 * pow(over, 30.0);
		// (a pad's puffed border and the sides of its folds turn away from both lamps: a weak light from each side finds them)
		float turned = pow(max(dot(normal, vec3(-0.60, 0.16, 0.78)), 0.0), 26.0) + pow(max(dot(normal, vec3(0.62, 0.10, 0.78)), 0.0), 26.0) + 0.8 * pow(max(dot(normal, vec3(0.05, 0.74, 0.67)), 0.0), 26.0) + 0.5 * pow(max(dot(normal, vec3(0.0, -0.50, 0.87)), 0.0), 26.0);
		shine += 0.15 * turned;
		float shown = 0.078 + 0.02 * seatUp.y + (dull + shine * (1.0 + 2.6 * seatTone)) * (0.5 + 0.5 * seatLit) + 0.04 * rim * max(seatUp.y, 0.0) + 0.05 * (seatLit - 0.5);
		outgoingLight = vec3(seatLight(clamp(shown * (1.0 + seatTone), 0.035, 0.56))) * vec3(1.0, 0.985, 0.965);
	}
	`;
// The belt: woven polyester. Its ribs catch a sheen across the belt that changes along it as it turns, over the page's own light.
const WOVEN = `${LIT}
	{
		vec3 seatTo = normalize(seatEye * mat3(viewMatrix)), lamp = normalize(vec3(-1.9, 3.3, -0.7) - vSeatFrom);
		float facing = max(dot(seatUp, normalize(lamp + seatTo)), 0.0), sheen = pow(facing, 7.0);
		outgoingLight = outgoingLight * (0.62 + 0.46 * sheen) + uSeatB * pow(facing, 16.0) * (0.35 + 0.65 * seatLit) * (0.5 + max(seatTone + 0.3, 0.0)) * (0.35 + 0.65 * normalize(diffuseColor.rgb + 0.001)) * 0.1;
	}
	`;
const BRIGHT = `${LIT}
	{
		float glint = pow(max(dot(seatRay, normalize(vec3(-0.35, 0.9, 0.3))), 0.0), 20.0) + pow(max(dot(seatRay, normalize(vec3(0.5, 0.75, 0.45))), 0.0), 20.0);
		float shown = (uSeatA.y + uSeatA.z * seatRoom(uSeatA.x * vSeatFrom + 1.6 * seatRay) + 0.05 * seatUp.y + 0.10 * (seatLit - 0.5) + 0.2 * glint) * (1.0 + seatTone);
		outgoingLight = vec3(0.985, 0.995, 1.01) * vec3(seatLight(clamp(shown, 0.2, 0.88)));
	}
	`;
const DARK = `
	{ float most = max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b)), top = seatLight(uSeatA.x), knee = 0.45 * top; if (most > knee) outgoingLight *= (knee + (top - knee) * (1.0 - exp((knee - most) / (top - knee)))) / most; }
	`;

const HEAD = `varying vec2 vSeatAt;
varying vec3 vSeatFrom;
uniform vec4 uSeatA;
uniform float uSeatB;
// the near room: 0 its dark places, 1 its light ones; the place in the model's units
float seatRoom(vec3 p) {
	p += 0.22 * sin(vec3(2.1 * p.y + 1.3 * p.z + 1.0, 1.9 * p.z - 1.6 * p.x + 2.0, 2.3 * p.x + 1.2 * p.y + 0.5));
	float one = sin(dot(p, vec3(-3.14, -3.45, -1.25)) + 6.23), two = sin(dot(p, vec3(4.35, -4.08, -0.49)) + 4.22), three = sin(dot(p, vec3(1.12, 4.45, -5.7)) + 3.17), four = sin(dot(p, vec3(1.0, -8.95, 1.87)) + 5.48);
	return smoothstep(-0.85, 0.95, 0.5 * one + 0.42 * two + 0.28 * three + 0.12 * four);
}
// the light that the page's film (ACES, exposure 1.05) shows as this grey
float seatLight(float shown) {
	float y = pow((shown + 0.055) / 1.055, 2.4), a = 1.0 - 0.983729 * y, b = 0.0245786 - 0.432951 * y, c = 0.000090537 + 0.238081 * y;
	return (sqrt(b * b + 4.0 * a * c) - b) / (3.5 * a);
}
float seatHash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float seatNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(seatHash(i), seatHash(i + vec2(1, 0)), f.x), mix(seatHash(i + vec2(0, 1)), seatHash(i + vec2(1, 1)), f.x), f.y); }
// the noise and how fast it changes along x and y
vec3 seatHill(vec2 p) {
	vec2 i = floor(p), f = fract(p), u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0), d = 30.0 * f * f * (f * (f - 2.0) + 1.0);
	float a = seatHash(i), b = seatHash(i + vec2(1, 0)), c = seatHash(i + vec2(0, 1)), e = seatHash(i + vec2(1, 1)), k = a - b - c + e;
	return vec3(a + (b - a) * u.x + (c - a) * u.y + k * u.x * u.y, d * (vec2(b - a, c - a) + k * u.yx));
}
vec3 seatTurned(vec2 at, float c, float s, float scale, float from) { mat2 turn = mat2(c, -s, s, c); vec3 n = seatHill(turn * at * scale + from); n.yz = n.yz * turn; return n; }
// a crease's depth (x, 0 to 1, deepest where the noise crosses its middle) and which way it falls, across the fold and by its own width: the ways are its way
// and square to it, long and wide in millimetres
vec3 seatCrease(vec2 at, vec2 way, vec2 size, float from) {
	vec2 side = vec2(-way.y, way.x); vec3 n = seatHill(vec2(dot(at, way) / size.x, dot(at, side) / size.y) + from); float v = (n.x - 0.5) / 0.17, deep = exp(-v * v);
	return vec3(deep, -2.0 * v * deep * (way * n.y * size.y / size.x + side * n.z) * 0.5);
}
// a skin of small uneven pebbles: 0 in the lines between them to 1 on them, and a number of each pebble's own
vec2 seatPebble(vec2 p) {
	vec2 i = floor(p), f = fract(p); float one = 9.0, two = 9.0, own = 0.0;
	for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 c = vec2(float(x), float(y)), q = c + 0.12 + 0.76 * vec2(seatHash(i + c), seatHash(i + c + 37.3)) - f; float d = dot(q, q); if (d < one) { two = one; one = d; own = seatHash(i + c + 71.9); } else two = min(two, d); }
	return vec2(smoothstep(0.02, 0.34, sqrt(two) - sqrt(one)), own);
}
// hills drawn out along a way: the height and how it changes, by its width
vec3 seatFold(vec2 at, vec2 way, vec2 size, float from) { vec2 side = vec2(-way.y, way.x); vec3 n = seatHill(vec2(dot(at, way) / size.x, dot(at, side) / size.y) + from); return vec3(n.x, way * n.y * size.y / size.x + side * n.z); }
// how much of a pattern of this pitch (mm) a pixel still shows
#define seatSees(pitch) (1.0 - smoothstep(0.22, 0.55, seatPixel / (pitch)))`;

const MAKE = {
  rolled: ({ tone = 0.05, grain = 0.06, marks = 0.5, wave = 0.9, gloss = 0 } = {}) => ({ a: [tone, grain, marks, wave], b: gloss, end: METAL, body: `
	{
		vec2 at = vSeatAt; float bend = 26.0 * seatNoise(at * 0.011);
		float s0 = seatNoise(vec2(at.x * 0.004, at.y * 0.17 + bend * 0.02)), s1 = seatNoise(vec2(at.x * 0.013, at.y * 0.62)), s2 = seatNoise(vec2(at.x * 0.045, at.y * 2.3)), s3 = seatNoise(vec2(at.x * 0.16, at.y * 7.0));
		float w1 = seatSees(1.6), w2 = seatSees(0.43), w3 = seatSees(0.14);
		float streak = 0.3 * (s0 - 0.5) + 0.35 * w1 * (s1 - 0.5) + 0.6 * w2 * (s2 - 0.5) + 0.7 * w3 * (s3 - 0.5);
		vec3 far = seatHill(at * 0.0056 + 3.7), near = seatHill(at * 0.017 + 11.3);
		seatTone = uSeatA.x * 0.7 * (0.7 * far.x + 0.3 * near.x - 0.5) + 1.7 * uSeatA.y * streak;
		// (nearly flat: a trace of unevenness over a hand's width; and the rolling grain itself, which is in the surface and not only in its colour)
		seatSlope = uSeatA.w * (0.0056 * 2.2 * far.yz + 0.017 * 0.3 * near.yz) + uSeatA.w * vec2(0.0, 0.018 * w1 * (s1 - 0.5) + 0.03 * w2 * (s2 - 0.5));
		// a few thin scratches, short and slightly curved, each inside its own square of the sheet
		float marks = 0.0;
		for (int k = 0; k < 4; k++) {
			float size = k == 0 ? 74.0 : k == 1 ? 41.0 : k == 2 ? 27.0 : 19.0; vec2 cell = floor(at / size + float(k) * 0.37), p = (at / size + float(k) * 0.37 - cell - 0.5) * size; float h = seatHash(cell + float(k) * 17.0), g = seatHash(cell + 12.9);
			float a = 6.2832 * seatHash(cell + 5.3), c = cos(a), s = sin(a), wide = k < 2 ? 0.2 : 0.13; vec2 q = vec2(c * p.x + s * p.y, c * p.y - s * p.x) - (vec2(seatHash(cell + 9.1), seatHash(cell + 2.7)) - 0.5) * vec2(0.3, 0.3) * size;
			float soft = 0.5 * seatPixel, reach = (0.08 + 0.26 * g * g) * size, there = clamp((wide * 0.5 + soft - abs(q.y - 0.011 * q.x * q.x * (h - 0.72))) / (2.0 * soft + 1e-4), 0.0, 1.0) * min(1.0, wide / max(seatPixel, 1e-4));
			marks += step(0.45, h) * there * (0.4 + 0.6 * g) * (1.0 - smoothstep(0.25 * reach, reach, abs(q.x)));
		}
		seatTone += 0.55 * uSeatA.z * marks;
	}` }),
  cut: ({ lines = 0.12 } = {}) => ({ a: [lines, 0, 0, 0], end: CAP, body: `
	{ float n = seatNoise(vec2(vSeatAt.x * 2.6, 0.4 * vSeatAt.y)) - 0.5, m = seatNoise(vec2(vSeatAt.x * 0.4, 3.0)) - 0.5; seatTone = uSeatA.x * (1.4 * n * seatSees(0.38) + 0.7 * m); seatRough = 0.12 * n * seatSees(0.38); }` }),
  webbing: ({ rib = 1.55, depth = 0.4, edge = 25, sheen = 0.5 } = {}) => ({ a: [rib, depth, edge, 0], b: sheen, end: WOVEN, body: `
	{
		// ribs across the belt, each a row of threads that go over and under; the rows step past one another by half a thread. Where the ribs get finer than the
		// picture can draw, every second one stays, and then every fourth, so that the belt keeps its ribs from a metre away, as in a photograph, and never turns into a flat band.
		float across = vSeatAt.x, along = vSeatAt.y, border = uSeatA.z - 3.0, inner = 1.0 - smoothstep(border - 0.3, border + 0.3, abs(across)), pitch = uSeatA.x;
		float see = seatSees(pitch), see2 = (1.0 - see) * seatSees(2.0 * pitch), see4 = (1.0 - see) * (1.0 - seatSees(2.0 * pitch)) * seatSees(4.0 * pitch);
		float y = along / pitch + 0.10 * (seatNoise(vSeatAt * vec2(0.07, 0.04)) - 0.5), row = floor(y), f = fract(y), cord = 1.3, x = across / cord + 0.5 * mod(row, 2.0), fine = seatSees(cord);
		float valley = pow(sin(3.14159 * f), 0.7), valley2 = pow(sin(3.14159 * fract(0.5 * y)), 0.7), valley4 = pow(sin(3.14159 * fract(0.25 * y)), 0.7), thread = -0.5 * cos(6.28318 * x);
		seatTone = inner * (see * (0.50 * valley - 0.38 + 0.26 * fine * thread * valley) + see2 * (0.62 * valley2 - 0.47) + 0.6 * see4 * (0.62 * valley4 - 0.47));
		seatSlope = inner * uSeatA.y * vec2(0.6 * see * fine * sin(6.28318 * x) * valley, -(see * cos(3.14159 * f) + see2 * cos(3.14159 * fract(0.5 * y))));
		// the woven border: two thick cords along each side
		float cordAt = (abs(across) - border) / 1.5, woven = 1.0 - inner, twist = fract(along / (2.0 * pitch) + 0.5 * cordAt);
		seatTone += woven * (seatSees(1.5) * (0.40 * sin(3.14159 * fract(cordAt)) - 0.34) + seatSees(2.0 * pitch) * 0.22 * (sin(3.14159 * twist) - 0.6) - 0.06);
		seatTone += 0.10 * (seatNoise(vSeatAt * vec2(0.05, 0.02)) - 0.5);
	}` }),
  hide: ({ size = 2.4, depth = 0.5, dent = 1 } = {}) => ({ a: [size, depth, dent, 0], end: LEATHER, body: `
	{
		// The pad's thickness, its crown, its puffed edges and its folds are in its mesh (tools/seat-mk7-20261224/soft.mjs, pad). Here only the skin: a pebbled
		// grain between fine dark lines, and here and there small shallow wrinkles where the cloth is slack.
		vec2 at = vSeatAt, way = mat2(0.8, 0.6, -0.6, 0.8) * at; float size = uSeatA.x;
		// (two sizes of pebbles, the larger drawn out and faint: the second is what is left of the grain from further away)
		vec2 bent = at + 0.5 * size * vec2(seatNoise(at / (1.7 * size)), seatNoise(at / (1.7 * size) + 9.0));
		float see = seatSees(0.8 * size), see3 = seatSees(1.4 * size); vec2 small = seatPebble(bent / size), large = seatPebble(vec2(way.x / (2.0 * size), way.y / (1.25 * size)) + 0.9 * vec2(seatNoise(at / (2.6 * size) + 4.0), seatNoise(at / (2.6 * size) + 15.0)));
		vec3 one = seatHill(bent / size), big = seatHill(way / (2.6 * size) + 11.0);
		float slack = smoothstep(0.42, 0.72, seatNoise(at * 0.021 + 8.0)), slack2 = smoothstep(0.42, 0.72, seatNoise(at * 0.017 + 23.0));
		vec2 pulled = at + 9.0 * vec2(seatNoise(at * 0.045), seatNoise(at * 0.045 + 6.0));
		vec3 w1 = seatSees(6.0) * seatFold(pulled, vec2(0.93, 0.37), vec2(24.0, 6.0), 13.0), w2 = seatSees(5.0) * seatFold(pulled, vec2(-0.42, 0.91), vec2(19.0, 5.0), 30.0);
		vec3 soft = seatHill(at * 0.022 + 3.0);
		seatTone = uSeatA.y * (see * (0.42 * (small.x - 0.72) + 0.16 * (small.y - 0.5)) + see3 * ((0.10 + 0.08 * slack) * (large.x - 0.78) + 0.16 * (large.y - 0.5))) + 0.06 * (seatNoise(at * 0.03) - 0.5);
		seatSlope = uSeatA.z * (0.05 * soft.yz + 0.095 * (slack * w1.yz + slack2 * w2.yz) + 0.05 * see * one.yz + 0.02 * see3 * big.yz);
	}` }),
  loops: ({ pitch = 1.5 } = {}) => ({ a: [pitch, 0, 0, 0], body: `
	{
		vec2 at = vSeatAt / uSeatA.x; at.x += 0.5 * mod(floor(at.y), 2.0); vec2 cell = floor(at), p = fract(at) - 0.5 - 0.22 * (vec2(seatHash(cell), seatHash(cell + 7.7)) - 0.5); float see = seatSees(uSeatA.x);
		float r = length(p * vec2(1.0, 1.25)), dot_ = 1.0 - smoothstep(0.12, 0.46, r);
		seatTone = see * (1.5 * dot_ - 0.55) + 0.3 * (seatNoise(vSeatAt * 0.13) - 0.5);
		seatSlope = see * 0.9 * dot_ * p;
	}` }),
  spangle: ({ size = 9 } = {}) => ({ a: [size, 0, 0, 0], body: `
	{ vec3 n = seatHill(vSeatAt / uSeatA.x), m = seatHill(vSeatAt / (0.31 * uSeatA.x) + 4.0); seatTone = 0.16 * (n.x - 0.5) + 0.1 * (m.x - 0.5); seatRough = 0.22 * (n.x - 0.5) + 0.12 * (m.x - 0.5); }` }),
  bright: ({ scale = 3, low = 0.5, span = 0.35 } = {}) => ({ a: [scale, low, span, 0], end: BRIGHT, body: `
	{ vec3 n = seatHill(vSeatAt * 0.11); seatTone = 0.05 * (n.x - 0.5); seatSlope = 0.02 * n.yz; }` }),
  patch: ({ edge = 20, long = 100 } = {}) => ({ a: [edge, long, 0, 0], body: `
	{
		vec2 at = vec2(abs(vSeatAt.x), min(vSeatAt.y, uSeatA.y - vSeatAt.y)), in_ = vec2(uSeatA.x - at.x, at.y); float see = seatSees(3.2), side = in_.x < in_.y ? vSeatAt.y : vSeatAt.x, d = min(in_.x, in_.y) - 2.6;
		float row = 1.0 - smoothstep(0.28, 0.28 + max(0.25, seatPixel), abs(d)), dash = smoothstep(0.12, 0.3, abs(fract(side / 3.2) - 0.5));
		seatTone = 4.5 * row * mix(0.75, dash, see) + 0.25 * (seatNoise(vSeatAt * 0.9) - 0.5) * seatSees(1.1) - 0.3 * (1.0 - smoothstep(0.0, 1.0, min(in_.x, in_.y)));
		seatSlope = vec2(0.0, 0.0);
	}` }),
  dark: ({ top = 0.42 } = {}) => ({ a: [top, 0, 0, 0], end: DARK, body: '' }),
};
