import * as THREE from 'three';
import { carbonOf } from './studio-finishes-carbon-20261223.js';

// Two small additions to the carbon seat's twill (studio-finishes-carbon-20261223.js), for its local patches. Installed by the tour that uses them on
// slots of its own package, after the package has been read and before its materials are copied; with their controls at 0 a slot looks as before.
//
// lay: a piece of cloth on its way on to the sheet under it. It touches along a line that runs across the piece; behind the line it lies, ahead of
//   it the cloth stands off in an even curve. controls.lay = [x, y, at, steep]: the way the line runs in the piece's own coordinates (uv, mm), how far
//   it has come, and how steeply the loose end stands (0: the piece lies flat); controls.layAlong: that way on the piece, a direction of the package's axes.
//   Its cut edge stays drier than the rest (EDGE mm of it, the frayed part and as much again, never thinner than a pixel or two), so that a piece can still
//   be seen once it is wet. controls.soak: how wet it is all over (0 to 1), where no brush goes over it; below 0 the front of the twill's own `wet` holds.
// under: the edges of the pieces that lie under a sheet, seen through it: a soft step of the shine, no geometry. controls.under = { map, share, turn }: the
//   slopes from `reliefOf`, how far the newest piece shows (0 to 1), and, for a sheet with coordinates of its own, [cos, sin, u, v] of its turn and middle.
const UNIT = 0.00460888917225829, ROUND = 34, EDGE = 7.5, DRY = 0.85;
export const NO_TURN = Object.freeze([1, 0, 0, 0]);

export function installPatchFinish(material, { lay = false, under = false } = {}) {
  const own = carbonOf(material);
  if (!own || own.lay || own.under) return own;
  const flat = new THREE.DataTexture(new Uint8Array([128, 128, 128, 128]), 1, 1); flat.needsUpdate = true;
  if (lay) { own.lay = { value: new THREE.Vector4(1, 0, 1e4, 0) }; own.layAlong = { value: new THREE.Vector3(1, 0, 0) }; own.soak = { value: -1 }; }
  if (under) own.under = { map: { value: flat }, share: { value: 0 }, turn: { value: new THREE.Vector4(...NO_TURN) } };
  const patch = (shader) => {
    if (lay) {
      Object.assign(shader.uniforms, { uLay: own.lay, uLayAlong: own.layAlong, uSoak: own.soak });
      shader.vertexShader = shader.vertexShader.replace('void main() {', `uniform vec4 uLay;\nuniform vec3 uLayAlong;\nvoid main() {
	float layPast = max(dot(uv, uLay.xy) - uLay.z, 0.0), layRound = sqrt(layPast * layPast + ${(ROUND * ROUND).toFixed(1)});`)
        .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n\tobjectNormal = normalize(objectNormal + uLay.w * layPast / layRound * uLayAlong);')
        // (the package's normals look at the driver: the way off the mould is the other one)
        .replace('#include <begin_vertex>', `#include <begin_vertex>\n\ttransformed -= normal * (uLay.w * (layRound - ${ROUND.toFixed(1)}) * ${UNIT});`);
      // (the corner number of the frayed edge: millimetres from the cut)
      shader.fragmentShader = shader.fragmentShader.replace('void main() {', 'uniform float uSoak;\nvoid main() {').replace('vec3 twillIs = vec3(', `if (uSoak >= 0.0) twillWet = uSoak;
	{ float wide = max(${EDGE.toFixed(1)}, 2.0 * fwidth(vCarbonEdge)); twillWet *= 1.0 - ${DRY.toFixed(2)} * (1.0 - smoothstep(0.7 * wide, wide, vCarbonEdge)); }
	vec3 twillIs = vec3(`);
    }
    if (!under) return;
    Object.assign(shader.uniforms, { uUnder: own.under.map, uUnderShare: own.under.share, uUnderTurn: own.under.turn, uUnderPlace: { get value() { return own.under.map.value.userData?.place || new THREE.Vector4(0, 0, 0, 0); } } });
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', 'uniform sampler2D uUnder;\nuniform float uUnderShare;\nuniform vec4 uUnderTurn, uUnderPlace;\nvoid main() {').replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
	{
		vec2 underAt = vec2(uUnderTurn.x * vCarbonAt.x - uUnderTurn.y * vCarbonAt.y, uUnderTurn.y * vCarbonAt.x + uUnderTurn.x * vCarbonAt.y) + uUnderTurn.zw;
		vec4 rise = (texture2D(uUnder, (underAt - uUnderPlace.xy) * uUnderPlace.zw) * 255.0 - 128.0) / ${SLOPES.toFixed(1)};
		vec2 way = rise.xy + uUnderShare * rise.zw, slope = vec2(uUnderTurn.x * way.x + uUnderTurn.y * way.y, -uUnderTurn.y * way.x + uUnderTurn.x * way.y) * -faceDirection;
		vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px); float s = dot(px, r1) < 0.0 ? -1.0 : 1.0;
		vec2 a = dFdx(vCarbonAt), b = dFdy(vCarbonAt); vec3 gu = s * (r1 * a.x + r2 * b.x), gv = s * (r1 * a.y + r2 * b.y);
		normal = normalize(normal - slope.x * normalize(gu + vec3(1e-9)) - slope.y * normalize(gv + vec3(1e-9))); nonPerturbedNormal = normal;
	}`);
  };
  // (a copy that a tour makes for a fade takes `patch` and `key`; the material itself keeps its own hook)
  const before = own.patch, compile = material.onBeforeCompile, key = material.customProgramCacheKey, name = `|patches${lay ? '-lay' : ''}${under ? '-under' : ''}`;
  own.patch = (shader, renderer) => { before(shader, renderer); patch(shader); }; own.key += name;
  material.onBeforeCompile = (shader, renderer) => { compile.call(material, shader, renderer); patch(shader); };
  material.customProgramCacheKey = () => `${key.call(material)}${name}`;
  material.needsUpdate = true;
  return own;
}

// The slopes of what lies under a sheet, as a small picture over the flat place they are in: pieces [{ middle, turn, outline }], each `thick` mm. at(count): the
// first count - 1 pieces in red and green, the last one of them in blue and alpha, so that it can come through as the sheet settles.
// (Every further ply lies more smoothly over an edge: FADES of it comes through each time.)
const SLOPES = 900, STEP = 1.5, FADES = 0.45;
export function reliefOf(pieces, { low = [-156, 56], high = [156, 300], thick = 0.25, soft = 3 } = {}) {
  const width = Math.ceil((high[0] - low[0]) / STEP), height = Math.ceil((high[1] - low[1]) / STEP), count = width * height;
  const rises = pieces.map(({ middle, turn, outline }) => {
    const c = Math.cos(turn * Math.PI / 180), s = Math.sin(turn * Math.PI / 180), sides = outline.map(([x0, y0], i) => { const [x1, y1] = outline[(i + 1) % outline.length], l = Math.hypot(x1 - x0, y1 - y0); return [-(y1 - y0) / l, (x1 - x0) / l, ((y1 - y0) * x0 - (x1 - x0) * y0) / l]; });
    const rise = new Float32Array(count);
    for (let j = 0; j < height; j++) for (let i = 0; i < width; i++) {
      const u = low[0] + (i + 0.5) * STEP - middle[0], v = low[1] + (j + 0.5) * STEP - middle[1], x = c * u + s * v, y = c * v - s * u; let least = 1e9;
      for (const [a, b, d] of sides) least = Math.min(least, a * x + b * y + d);
      const t = Math.min(1, Math.max(0, (least + soft) / (2 * soft))); rise[j * width + i] = thick * t * t * (3 - 2 * t);
    }
    return rise;
  });
  const data = new Uint8Array(4 * count).fill(128), map = new THREE.DataTexture(data, width, height), before = new Float32Array(count); let shown = -1;
  Object.assign(map, { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: 4, needsUpdate: true });
  map.userData = { place: new THREE.Vector4(low[0], low[1], 1 / (STEP * width), 1 / (STEP * height)) };
  const slopes = (h, k) => { for (let j = 0; j < height; j++) for (let i = 0; i < width; i++) {
    const at = j * width + i, u = (h[at + (i < width - 1 ? 1 : 0)] - h[at - (i ? 1 : 0)]) / (2 * STEP), v = (h[at + (j < height - 1 ? width : 0)] - h[at - (j ? width : 0)]) / (2 * STEP);
    data[4 * at + k] = Math.max(0, Math.min(255, Math.round(128 + SLOPES * u))); data[4 * at + k + 1] = Math.max(0, Math.min(255, Math.round(128 + SLOPES * v)));
  } };
  return { map, at(many) {
    if (many === shown) return map;
    shown = many; before.fill(0); for (let k = 0; k < many - 1; k++) for (let i = 0; i < count; i++) before[i] = FADES * (before[i] + rises[k][i]);
    slopes(before, 0); slopes(many > 0 ? rises[many - 1] : before.fill(0), 2); map.needsUpdate = true;
    return map;
  } };
}
