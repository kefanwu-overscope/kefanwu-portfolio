// What the visitor works on: the printed mold, the cloths and patches, the resin on them, the vacuum bag and the finished part.
// How far a place is wet, what film stands on it and where the cloth stands off come from the rules (carbon-core.js, fields()); this file only shows them.
import * as THREE from 'three';
import { installCarbonFinish } from '../../studio-finishes-carbon-20261223.js';
import { FOLD, GRID, PATCH, patchCorners, TACKY_AT } from './carbon-core.js';
import { LIES, SHEET } from './carbon-surface.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, u) => a + (b - a) * u, ease = (u) => { const t = clamp(u, 0, 1); return t * t * (3 - 2 * t); };
export const TOW = 6;       // mm: the width of a tow in the picture. The cloth's own is 2 mm (the project page draws it so); three times that keeps the twill readable on a phone.
export const EDGE = 60;     // mm: so far the cloth reaches past the line the part is trimmed to. The rules let the brush paint so far (SKIRT).
export const PLY = 0.0015;  // m: how far one layer stands over the next. Thicker than cloth, so that an edge shows.
export const ROLL = Object.freeze({ y: 0.37, z: -0.53, r: 0.062, long: 1.0 }); // the roll behind the shoulders, m
const WIDE = GRID.columns * GRID.cell, TALL = GRID.rows * GRID.cell, STRIP = Object.freeze({ x: 330, v: GRID.v0, wide: 660, tall: TALL }); // STRIP: what the brush marks' picture covers, x as seen
const MOST = 8; // wrinkles at once
const DULLS = 0.68; // the age at which the skin begins to go dull. Chosen: a round that ends in time still sees it

// ---- what every material here reads ----
export function makeWork({ own, renderer }) {
  const bytes = new Uint8Array(4 * GRID.columns * GRID.rows), field = own(new THREE.DataTexture(bytes, GRID.columns, GRID.rows, THREE.RGBAFormat));
  field.magFilter = field.minFilter = THREE.LinearFilter; field.needsUpdate = true;
  const marks = own(new THREE.WebGLRenderTarget(440, 672, { type: THREE.HalfFloatType, depthBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: 4 })); // (smaller pictures of itself: seen from afar the marks fade, and do not break into stripes)
  const uniforms = { uField: { value: field }, uMarks: { value: marks.texture }, uFolds: { value: 0 }, uFoldAt: { value: Array.from({ length: MOST }, () => new THREE.Vector4()) }, uFoldBy: { value: Array.from({ length: MOST }, () => new THREE.Vector2(1, 0)) },
    uResin: { value: new THREE.Color() }, uThick: { value: 0 }, uTack: { value: 0 }, uHard: { value: 0 }, uStand: { value: 1 }, uLaid: { value: 1 } };
  // The brush marks: each frame the bristles' print is laid along the way the brush went, and what is there levels out, thin resin at once, thick resin never.
  const flat = own(new THREE.PlaneGeometry(1, 1)), view = new THREE.OrthographicCamera(-STRIP.x, STRIP.x, STRIP.v + STRIP.tall, STRIP.v, -1, 1), stage = new THREE.Scene(), level = own(new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 0.5, 0.5), transparent: true, opacity: 0, depthTest: false, depthWrite: false, toneMapped: false }));
  const print = own(new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { uSize: { value: new THREE.Vector2(1, 1) }, uRun: { value: 0 }, uFade: { value: 1 } },
    vertexShader: 'varying vec2 vAt; void main() { vAt = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vAt; uniform vec2 uSize; uniform float uRun, uFade; float h(float n) { return fract(sin(n * 91.345) * 47453.5453); } float n1(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(h(i), h(i + 1.0), f); }
      void main() { vec2 p = (vAt - 0.5) * uSize; float across = p.y, wander = 1.6 * n1((uRun + p.x) * 0.013); float hair = 0.55 * n1(across * 0.21 + wander) + 0.45 * n1(across * 0.6 + 20.0 + 2.0 * wander);
        float side = 1.0 - smoothstep(0.72, 1.0, abs(vAt.y * 2.0 - 1.0)); gl_FragColor = vec4(vec3(hair), side * uFade); }` }));
  const over = new THREE.Mesh(flat, level), stroke = new THREE.Mesh(flat, print); over.scale.set(STRIP.wide, STRIP.tall, 1); over.position.set(0, STRIP.v + STRIP.tall / 2, 0); over.renderOrder = 0; stroke.renderOrder = 1; stage.add(over, stroke);
  let last = null, run = 0, old = 0;
  function markUp(draws) { const before = renderer.getRenderTarget(), auto = renderer.autoClear, shadows = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; renderer.autoClear = false; renderer.setRenderTarget(marks); draws(); renderer.setRenderTarget(before); renderer.autoClear = auto; renderer.shadowMap.autoUpdate = shadows; }
  const work = {
    uniforms, bytes, field,
    clear() { last = null; run = 0; old = 0; const c = renderer.getClearColor(new THREE.Color()), a = renderer.getClearAlpha(); markUp(() => { renderer.setClearColor(0x808080, 1); renderer.clear(true, false, false); renderer.setClearColor(c, a); }); },
    // hand: { x, v } as seen, or null while the brush is off the work; thickness as in the rules; reach: half the brush's width
    marks(hand, dt, thickness, reach) {
      const flows = dt / (0.55 * thickness ** 2.2 * (1 + 9 * uniforms.uTack.value)); old += flows; level.opacity = clamp(old, 0, 1); over.visible = old > 0.01; if (over.visible) old = 0; stroke.visible = false;
      if (hand) { if (last) { const dx = hand.x - last.x, dv = hand.v - last.v, far = Math.hypot(dx, dv); if (far > 1.5) { stroke.visible = true; stroke.position.set((hand.x + last.x) / 2, (hand.v + last.v) / 2, 0); stroke.rotation.z = Math.atan2(dv, dx); stroke.scale.set(far + 16, 2 * reach, 1); print.uniforms.uSize.value.set(far + 16, 2 * reach); print.uniforms.uRun.value = run; run += far; last = { ...hand }; } } else last = { ...hand }; } else last = null;
      if (over.visible || stroke.visible) markUp(() => renderer.render(stage, view));
    },
    folds(list) { const n = Math.min(MOST, list.length); uniforms.uFolds.value = n; for (let i = 0; i < n; i++) { const w = list[i]; uniforms.uFoldAt.value[i].set(w.x, w.v, w.dx, w.dv); uniforms.uFoldBy.value[i].set(w.long, w.high); } },
    // age 0 to 1: pale straw when it is mixed, dark amber when it has set. What it is in one word (resinOf in the rules) shows on its skin: wet, a mirror; tacky, a satin skin in which every stroke stays standing
    // (and that draws threads: carbon-strings.js); then, before it is hard, it goes dull from DULLS on, amber, its strokes set for good
    age(a, thickness, word) { uniforms.uTack.value = word === 'wet' ? ease((a - TACKY_AT + 0.04) / 0.04) : 1; uniforms.uHard.value = word === 'hard' ? 1 : ease((a - DULLS) / (1 - DULLS)); uniforms.uResin.value.setRGB(mix(0.84, 0.74, ease(a)), mix(0.55, 0.305, ease(a * 1.05)), mix(0.05, 0.008, ease(a * 1.2))); uniforms.uThick.value = clamp(1 - 1 / thickness, 0, 1); },
  };
  return work;
}

const READS = /* glsl */`
uniform sampler2D uField, uMarks; uniform int uFolds; uniform vec4 uFoldAt[${MOST}]; uniform vec2 uFoldBy[${MOST}]; uniform vec3 uResin; uniform float uThick, uTack, uHard, uStand, uLaid;
varying vec2 vPlace;
vec2 seatSeen(vec2 p) { float t = clamp((p.y - 640.0) / 60.0, 0.0, 1.0), b = mix(178.0, 236.0, t * t * (3.0 - 2.0 * t)), a = abs(p.x); return vec2(a <= b ? p.x : sign(p.x) * (b + (a - b) * ${FOLD.toFixed(3)}), p.y); }
float seatFold(vec2 at) {
  vec2 p = seatSeen(at); float sum = 0.0;
  for (int i = 0; i < ${MOST}; i++) { if (i >= uFolds) break; vec4 w = uFoldAt[i]; vec2 d = p - w.xy; float across = dot(d, w.zw) / 36.0, along = abs(d.y * w.z - d.x * w.w) / uFoldBy[i].x; across += 0.22 * sin(along * 2.6) * w.z; if (abs(across) < 1.0 && along < 1.0) { float k = 1.0 - across * across, l = 1.0 - along * along; sum += uFoldBy[i].y * k * k * l * sqrt(l); } }
  return min(sum, 1.15);
}`;
const FRAGMENT = `${READS}
float cureHash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float cureNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(cureHash(i), cureHash(i + vec2(1.0, 0.0)), f.x), mix(cureHash(i + vec2(0.0, 1.0)), cureHash(i + vec2(1.0, 1.0)), f.x), f.y); }
// how light a fold is on the side towards the lamp and how dark behind it, drawn plainly: on black cloth nothing else tells it
float cureFold(vec2 p) { if (uFolds == 0) return 1.0; vec2 e = vec2(5.0, 0.0); float h = seatFold(p), side = 0.7 * (seatFold(p + e.xy) - seatFold(p - e.xy)) - 0.7 * (seatFold(p + e.yx) - seatFold(p - e.yx)); return clamp(1.0 + uStand * (2.6 * side + 0.7 * h), 0.22, 2.6); }
// a height in metres on the surface tilts the normal (as three.js does for a bump map)
vec3 cureTilt(vec3 n, float dhx, float dhy) { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, n), r2 = cross(n, sx); float det = dot(sx, r1); return normalize(abs(det) * n - sign(det) * (dhx * r1 + dhy * r2)); }
vec4 cureField(vec2 at) { return uLaid * texture2D(uField, (at - vec2(${GRID.x0.toFixed(1)}, ${GRID.v0.toFixed(1)})) / vec2(${WIDE.toFixed(1)}, ${TALL.toFixed(1)})); }
float cureMark(vec2 at) { return texture2D(uMarks, (seatSeen(at) - vec2(${(-STRIP.x).toFixed(1)}, ${STRIP.v.toFixed(1)})) / vec2(${STRIP.wide.toFixed(1)}, ${STRIP.tall.toFixed(1)})).r - 0.5; }
// the resin's own surface: brush marks and the edge of a puddle, metres
vec2 cureSlope(vec2 at, float film) { const float D = 2.5; float mark = cureMark(at); vec2 s = vec2(cureMark(at + vec2(D, 0.0)), cureMark(at + vec2(0.0, D))) - mark; return s / D * (0.00004 + 0.0004 * uThick + 0.0007 * uTack) * smoothstep(0.02, 0.12, film + 0.05 + 0.1 * uTack); } // (metres of height to a millimetre of way, read from the picture 2.5 mm apart: the slope of the marks themselves, not of the screen's points)
`;
const TILTED = `#include <normal_fragment_begin>
	{ float fold = 0.024 * uStand * seatFold(vPlace); normal = cureTilt(normal, dFdx(fold), dFdy(fold)); nonPerturbedNormal = normal; }`;
const COATED = `#include <clearcoat_normal_fragment_maps>
	{ float film = cureField(vPlace).r * 0.4, high = 0.0009 * film; vec2 marks = cureSlope(vPlace, film); clearcoatNormal = cureTilt(clearcoatNormal, dFdx(high) + dot(marks, dFdx(vPlace)), dFdy(high) + dot(marks, dFdy(vPlace))); }`;
const chain = (material, name, patch) => { const own = Object.hasOwn(material, 'onBeforeCompile') ? material.onBeforeCompile : null, key = own ? material.customProgramCacheKey() : ''; material.onBeforeCompile = (shader, renderer) => { own?.call(material, shader, renderer); patch(shader); }; material.customProgramCacheKey = () => `${key}|${name}`; return material; };
const swap = (text, from, to) => { if (!text.includes(from)) throw new Error(`Shader text not found: ${from.slice(0, 60)}`); return text.replace(from, to); };

// ---- the cloth: the site's own twill, wet and dry by the cell instead of behind one front ----
export function clothMaterial(work, { fringe = 7, trim = null, line = true } = {}) {
  const material = new THREE.MeshPhysicalMaterial({ roughness: 0.5, side: THREE.DoubleSide }), cut = trim || { value: 0 }, lies = { value: 0 }, laid = { value: 0 }; Object.assign(material.userData, { lies, laid, resin: work.uniforms }); // laid: it takes resin; lies 0 to 1: its wrinkles have come up
  installCarbonFinish(material, { finish: { twill: { tow: TOW, dry: true, fringe } } });
  return chain(material, `cure-cloth-2${line ? '-line' : ''}`, (shader) => {
    Object.assign(shader.uniforms, work.uniforms, { uTrim: cut, uStand: lies, uLaid: laid });
    const { uTwillA: a, uTwillB: b, uTwillC: c, uTwillD: d } = shader.uniforms; // what is dry is a matt gray-black here, lighter than on the page, so that it is told from the wet at a glance
    a.value[0].set(0.058, 0.0605, 0.066, 0.1); b.value[0].set(0.42, 0.74, 0.42, 0.34); d.value[0].set(0.36, 1.12, 0.03, 2.4); c.value[0].set(0, 0.45, 0.72, 0.16);
    a.value[1].set(0.0021, 0.0022, 0.0026, 0.02); c.value[1].set(1, 0.07, 0.5, 0.1);
    let v = shader.vertexShader, f = shader.fragmentShader;
    v = swap(v, 'void main() {', `attribute vec2 place; attribute float cut; uniform float uTrim; varying float vCut;\n${READS}\nvoid main() {`);
    v = swap(v, 'vCarbonEdge = attributeOpacity;', 'vPlace = place; vCut = cut; vCarbonEdge = min(min(attributeOpacity, cut + uTrim), 39.0); transformed += normalize(objectNormal) * 0.024 * uStand * seatFold(place);');
    f = swap(f, 'void main() {', `${FRAGMENT}\nvarying float vCut;\nvoid main() {`);
    f = swap(f, 'float twillWet = 1.0 - smoothstep(-0.5 * uWet.w, 0.5 * uWet.w, twillFront);', `vec4 cureAt = cureField(vPlace); float cureRag = cureNoise(vPlace * 0.16) + 0.5 * cureNoise(vPlace * 0.41) - 0.75, cureStands = cureAt.r * 0.4;
	float cureSoaked = smoothstep(0.56, 0.86, cureAt.g + 0.13 * cureRag), cureCoat = max(cureSoaked, smoothstep(0.018, 0.06, cureStands + 0.02 * cureRag)); float twillWet = max(cureSoaked, 0.72 * cureCoat);`);
    f = swap(f, 'vec2 twillShade = ', `twillC.x = max(twillC.x, cureCoat); twillC.y = mix(0.45, mix(0.11 + 0.1 * uThick, mix(0.34, 0.62, uHard), uTack), cureCoat);\n\tvec2 twillShade = `);
    f = swap(f, 'float twillMean = ', `twillShade *= mix(vec2(1.0), vec2(0.72, 1.28), 0.6 + 0.4 * twillIs.x) * cureFold(vPlace); // (the two ways of the tows, told apart in any light)
	float twillMean = `);
    f = swap(f, 'float twillPlainPart = 0.0;', `float twillPlainPart = 0.0;
	diffuseColor.rgb += uResin * (0.06 * smoothstep(0.16, 0.42, cureStands) + (0.014 * uTack + 0.075 * uHard) * cureCoat * (0.7 + 0.5 * cureRag + 1.1 * cureMark(vPlace)));
	${line ? `{ float wide = max(1.5, 0.9 * fwidth(vCut)), run = (1.0 - smoothstep(wide * 0.5, wide * 0.5 + max(fwidth(vCut), 0.4), abs(vCut - ${EDGE.toFixed(1)}))); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.46, 0.44, 0.38), 0.75 * run); twillPlainPart = run; }` : ''}`);
    f = swap(f, '#include <normal_fragment_begin>', TILTED); f = swap(f, '#include <clearcoat_normal_fragment_maps>', COATED);
    shader.vertexShader = v; shader.fragmentShader = f;
  });
}

// ---- the printed mold, from the project's own blocks ----
export function makeMold({ data, work, own, matrix }) {
  const g = own(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.BufferAttribute(data.position, 3)); g.setAttribute('normal', new THREE.BufferAttribute(data.normal, 3)); g.setAttribute('uv', new THREE.BufferAttribute(data.uv, 2)); g.setAttribute('tone', new THREE.BufferAttribute(data.tone, 1)); g.setIndex(new THREE.BufferAttribute(data.index, 1));
  g.applyMatrix4(matrix);
  const material = own(new THREE.MeshPhysicalMaterial({ roughness: 0.62, clearcoat: 1, clearcoatRoughness: 0.08 }));
  // black, black with a blue band, gray, dark gray (the project's prints), the dark of an open gap, the putty
  const tones = [[0.03, 0.031, 0.033], [0.03, 0.031, 0.033], [0.255, 0.253, 0.243], [0.085, 0.087, 0.088], [0.02, 0.02, 0.02], [0.5, 0.42, 0.3]].map((c) => new THREE.Vector3(...c));
  chain(material, 'cure-mold-4', (shader) => {
    Object.assign(shader.uniforms, work.uniforms, { uTones: { value: tones } });
    shader.vertexShader = swap(swap(shader.vertexShader, 'void main() {', 'attribute float tone; varying float vTone; varying vec2 vPlace;\nvoid main() {'), '#include <begin_vertex>', '#include <begin_vertex>\n\tvTone = tone; vPlace = vec2(-uv.x, uv.y);');
    let f = shader.fragmentShader;
    f = swap(f, 'void main() {', `${FRAGMENT}\nuniform vec3 uTones[6]; varying float vTone;\nvoid main() {`);
    f = swap(f, '#include <color_fragment>', `#include <color_fragment>
	int moldKind = int(vTone + 0.5); vec3 moldTone = uTones[moldKind]; float moldPrint = moldKind < 4 ? 1.0 : 0.0;
	if (moldKind == 1) moldTone = mix(moldTone, vec3(0.018, 0.04, 0.27), smoothstep(205.0, 207.0, vPlace.y) * (1.0 - smoothstep(399.0, 401.0, vPlace.y)));
	{ float at = vPlace.y / 0.9, wide = fwidth(at), row = smoothstep(0.55, 0.75, abs(fract(at) - 0.5) * 2.0) * (1.0 - smoothstep(0.3, 0.7, wide)); moldTone *= 1.0 - 0.2 * row * moldPrint; moldTone *= 0.95 + 0.1 * cureNoise(vPlace * vec2(0.012, 0.05)) + 0.03 * moldPrint * (cureNoise(vec2(3.0, vPlace.y * 0.8)) - 0.5); }
	vec4 cureAt = cureField(vPlace); float film = cureAt.r * 0.4, moldWet = smoothstep(0.012, 0.045, film + 0.016 * (cureNoise(vPlace * 0.2) + 0.5 * cureNoise(vPlace * 0.47) - 0.75));
	moldTone = mix(moldTone, moldTone * mix(vec3(1.0), uResin / uResin.r, 0.97) * 1.06 + uResin * 0.05, moldWet * (0.72 + 0.28 * smoothstep(0.05, 0.3, film)));
	diffuseColor.rgb = moldTone;`);
    f = swap(f, '#include <normal_fragment_begin>', TILTED.replace('uStand * ', '0.0 * ')); f = swap(f, '#include <clearcoat_normal_fragment_maps>', COATED);
    f = swap(f, '#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n\tmaterial.clearcoat = moldWet; material.clearcoatRoughness = mix(0.06 + 0.1 * uThick, mix(0.32, 0.6, uHard), uTack); material.roughness = mix(material.roughness, 0.4, moldWet);');
    shader.fragmentShader = f;
  });
  const mesh = new THREE.Mesh(g, material); mesh.name = 'mold'; mesh.castShadow = mesh.receiveShadow = true; return mesh;
}

// ---- how far inside a closed line a place is, mm; negative outside ----
export const inside = (line, u, v) => { let far = 1e9, hit = false; for (let i = 0, j = line.length - 1; i < line.length; j = i++) { const [ax, ay] = line[j], [bx, by] = line[i], dx = bx - ax, dy = by - ay, t = clamp(((u - ax) * dx + (v - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1); far = Math.min(far, Math.hypot(u - ax - t * dx, v - ay - t * dy)); if ((ay > v) !== (by > v) && u < ((bx - ax) * (v - ay)) / (by - ay) + ax) hit = !hit; } return hit ? far : -far; };

function shape(count, faces, { place, uv, edge, cut }) {
  const g = new THREE.BufferGeometry(), set = (name, array, size, moves) => { const a = new THREE.BufferAttribute(array, size); if (moves) a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a); return a; };
  const position = set('position', new Float32Array(3 * count), 3, true), normal = set('normal', new Float32Array(3 * count), 3, true); set('uv', uv || place, 2); set('place', place, 2); set('attributeOpacity', edge, 1); set('cut', cut, 1); g.setIndex(new THREE.BufferAttribute(faces, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(LIES.x, 0.1, LIES.z), 1.2);
  return { g, position, normal };
}
// normals of a net of `wide` places a row, across the diagonals of each place's neighbours
function smooth(p, n, wide, tall) {
  for (let j = 0; j < tall; j++) for (let i = 0; i < wide; i++) {
    const a = 3 * (j * wide + Math.min(wide - 1, i + 1)), b = 3 * (j * wide + Math.max(0, i - 1)), c = 3 * (Math.min(tall - 1, j + 1) * wide + i), d = 3 * (Math.max(0, j - 1) * wide + i), k = 3 * (j * wide + i);
    const ux = p[a] - p[b], uy = p[a + 1] - p[b + 1], uz = p[a + 2] - p[b + 2], vx = p[c] - p[d], vy = p[c + 1] - p[d + 1], vz = p[c + 2] - p[d + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z) || 1; n[k] = x / l; n[k + 1] = y / l; n[k + 2] = z / l;
  }
}

// (every cloth has the same net and the same outline: how far each place is inside is worked out once)
const insides = new WeakMap(), insideOf = (outline, { wide, tall, count }) => { let all = insides.get(outline); if (all?.length !== count) { all = new Float64Array(count); for (let k = 0; k < count; k++) all[k] = inside(outline, -SHEET.u + (k % wide) * SHEET.step, SHEET.v0 + Math.floor(k / wide) * SHEET.step); insides.set(outline, all); } return all; };

// ---- one cloth: hanging from the roll, pulled over the mold, lying on it ----
export function makeCloth({ surface, work, own, outline, layer, over = null }) { // over(x, z): how high the work stands there, m; a cloth nobody holds comes to rest on that
  const { wide, tall, count, at, out } = surface.grid, trim = { value: 500 }, place = new Float32Array(2 * count), edge = new Float32Array(count), cut = new Float32Array(count), lies = new Float32Array(3 * count), crest = new Float32Array(3 * count), one = [0, 0, 0], within = insideOf(outline, surface.grid);
  for (let j = 0; j < tall; j++) for (let i = 0; i < wide; i++) {
    const k = j * wide + i, u = -SHEET.u + i * SHEET.step, v = SHEET.v0 + j * SHEET.step; place[2 * k] = u; place[2 * k + 1] = v; edge[k] = Math.min(SHEET.u - Math.abs(u), v - SHEET.v0, SHEET.v1 - v); cut[k] = Math.min(within[k] + EDGE, v - SHEET.v0 + 4, SHEET.v1 - 6 - v);
    for (let c = 0; c < 3; c++) lies[3 * k + c] = at[3 * k + c] + layer * PLY * out[3 * k + c];
    surface.spot(clamp(u, -150, 150), clamp(v, 175, 860), layer * PLY, one); crest.set(one, 3 * k);
  }
  const all = [], kept = []; for (let j = 0; j + 1 < tall; j++) for (let i = 0; i + 1 < wide; i++) { const k = j * wide + i, f = [k, k + 1, k + wide + 1, k, k + wide + 1, k + wide]; all.push(...f); if (Math.max(cut[k], cut[k + 1], cut[k + wide], cut[k + wide + 1]) > -1) kept.push(...f); }
  const { g, position, normal } = shape(count, new Uint16Array(all), { place, edge, cut }); own(g); const whole = g.index, trimmed = new THREE.BufferAttribute(new Uint16Array(kept), 1);
  const material = own(clothMaterial(work, { trim })), mesh = new THREE.Mesh(g, material); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.name = `cloth ${layer}`;
  // the side view from the hem back to the roll: a few points along a curve, and how far each is from the hem
  const N = 40, side = new Float32Array(3 * (N + 1)); let long = 0, leaves = 0;
  function curve(taken, held, hem) {
    leaves = mix(0.2, 1.32, taken); const ey = ROLL.y + ROLL.r * Math.sin(leaves), ez = ROLL.z + ROLL.r * Math.cos(leaves), hy = mix(0.05, mix(0.245, 0.3, held), taken), hz = mix(ROLL.z + 0.1, hem, taken), far = Math.hypot(ey - hy, ez - hz);
    const p1y = ey - Math.cos(leaves) * 0.36 * far - 0.02 * taken, p1z = ez + Math.sin(leaves) * 0.36 * far, p2y = hy + mix(0.36, 0.05, taken) * far, p2z = hz - mix(0.02, 0.36, taken) * far; let by = hy, bz = hz; long = 0;
    for (let n = 0; n <= N; n++) { const t = n / N, s = 1 - t, y = s * s * s * hy + 3 * s * s * t * p2y + 3 * s * t * t * p1y + t * t * t * ey, z = s * s * s * hz + 3 * s * s * t * p2z + 3 * s * t * t * p1z + t * t * t * ez; long += Math.hypot(y - by, z - bz); by = y; bz = z; side[3 * n] = long; side[3 * n + 1] = y; side[3 * n + 2] = z; }
  }
  const sideAt = (from) => { let n = 0; while (n < N - 1 && side[3 * n + 3] < from) n++; const t = clamp((from - side[3 * n]) / Math.max(1e-6, side[3 * n + 3] - side[3 * n]), 0, 1); return [mix(side[3 * n + 1], side[3 * n + 4], t), mix(side[3 * n + 2], side[3 * n + 5], t)]; }, CREST = [175, 860].map((v) => Math.round((v - SHEET.v0) / SHEET.step));
  // taken: 0 it hangs from the roll, 1 it is pulled out; held: whether a hand holds the hem up; x, v, turn: how far it is from its place; lowered: 0 to 1 on its way down
  function pose({ taken, held, x, v, turn, lowered, sway = 0, sunk = 0 }) {
    const p = position.array, hem = 0.5 - v / 1000, down = lowered > 0, first = ease(lowered / 0.5); curve(taken, held, hem);
    for (let j = 0, n = 0; j < tall; j++) {
      const from = (j * SHEET.step) / 1000; let y, z, w; while (n < N - 1 && side[3 * n + 3] < from) n++;
      if (from <= long) { const t = clamp((from - side[3 * n]) / Math.max(1e-6, side[3 * n + 3] - side[3 * n]), 0, 1); y = mix(side[3 * n + 1], side[3 * n + 4], t); z = mix(side[3 * n + 2], side[3 * n + 5], t); w = 1 - from / long; }
      else { const a = Math.min(leaves + (from - long) / ROLL.r, leaves + 5.4); y = ROLL.y + ROLL.r * Math.sin(a); z = ROLL.z + ROLL.r * Math.cos(a); w = 0; }
      if (down) { const r = clamp(j, CREST[0], CREST[1]), [cy, cz] = sideAt((r * SHEET.step) / 1000), k = 3 * (r * wide + (wide >> 1)); y += (crest[k + 1] - cy) * first; z += (crest[k + 2] - cz) * first; } // first it sinks as it is, until its middle lies on the mold
      const drift = ease(w * 1.6) * taken, c = Math.cos(turn * drift), s = Math.sin(turn * drift);
      for (let i = 0; i < wide; i++) {
        const k = 3 * (j * wide + i), u = (-SHEET.u + i * SHEET.step) / 1000, e = Math.abs(u) / 0.42, slack = w * (1 - w) * 4;
        let px = LIES.x + u * c + (x / 1000) * drift, py = y - (0.03 * w * taken + 0.012 * slack) * e * e * e + 0.0035 * slack * Math.sin(u * 17 + from * 9 + sway) + 0.0022 * w * Math.sin(u * 31 - from * 14), pz = z - u * s;
        if (down) { // then each place turns down about the crest it hangs from, those near the mold first; nothing swings back
          const lx = lies[k], ly = lies[k + 1], lz = lies[k + 2], kx = crest[k], ky = crest[k + 1], kz = crest[k + 2], far = Math.min(1, Math.hypot(px - lx, py - ly, pz - lz) / 0.34), q = clamp((lowered - 0.15) * 1.95 - 0.6575 * far, 0, 1), m = q * q * (3 - 2 * q);
          const ax = px - kx, ay = py - ky, az = pz - kz, bx = lx - kx, by = ly - ky, bz = lz - kz, la = Math.hypot(ax, ay, az), lb = Math.hypot(bx, by, bz), l = mix(la, lb, m);
          let dx = mix(ax / (la || 1), lb > 1e-4 ? bx / lb : 0, m), dy = mix(ay / (la || 1), lb > 1e-4 ? by / lb : 0, m), dz = mix(az / (la || 1), lb > 1e-4 ? bz / lb : 0, m); const d = Math.hypot(dx, dy, dz) || 1; if (lb <= 1e-4) { dx = ax / (la || 1); dy = ay / (la || 1); dz = az / (la || 1); } else { dx /= d; dy /= d; dz /= d; }
          px = kx + dx * l; py = ky + dy * l; pz = kz + dz * l;
        }
        if (down && over && lowered < 0.72) { const under = over.props(px, pz) * (1 - ease(clamp((lowered - 0.5) / 0.22, 0, 1))) - 0.018; if (under > py) py = under; } // (over the cup, not through it, until that side is cut off)
        if (sunk > 0 && over) { const under = over(px, pz) + 0.004, m = sunk * ease(Math.min(1, w * 2.4)); if (under < py) py = mix(py, under, m); }
        p[k] = px; p[k + 1] = py; p[k + 2] = pz;
      }
    }
    smooth(p, normal.array, wide, tall); position.needsUpdate = normal.needsUpdate = true;
  }
  let was = '';
  return {
    mesh, material, trim,
    hang(pose_) { if (g.index !== whole) g.setIndex(whole); trim.value = pose_.lowered > 0 ? mix(420, 0, ease(pose_.lowered * 1.5)) : 500; mesh.visible = true; const key = Object.values(pose_).map((v) => v.toFixed(5)).join(); if (key !== was) { was = key; pose(pose_); } }, // (one that only hangs is worked out once)
    lay() { was = ''; position.array.set(lies); normal.array.set(out); position.needsUpdate = normal.needsUpdate = true; trim.value = 0; if (g.index !== trimmed) g.setIndex(trimmed); mesh.visible = true; },
  };
}

// ---- a patch from an offcut ----
export function makePatch({ surface, work, own, side, layer }) {
  const cells = 14, wide = cells + 1, count = wide * wide, a0 = -92, a1 = 102, b0 = -84, b1 = 82, line = PATCH.outline.map(([a, b]) => [side * a, b]), local = new Float32Array(2 * count), place = new Float32Array(2 * count), uv = new Float32Array(2 * count), edge = new Float32Array(count), cut = new Float32Array(count).fill(400);
  for (let j = 0; j < wide; j++) for (let i = 0; i < wide; i++) { const k = j * wide + i, a = side * mix(side > 0 ? a0 : a1, side > 0 ? a1 : a0, i / cells), b = mix(b0, b1, j / cells); local[2 * k] = a; local[2 * k + 1] = b; uv[2 * k] = 0.8 * a - 0.6 * b + 700; uv[2 * k + 1] = 0.6 * a + 0.8 * b; edge[k] = inside(line, a, b); }
  const f = []; for (let j = 0; j < cells; j++) for (let i = 0; i < cells; i++) { const k = j * wide + i; if (Math.max(edge[k], edge[k + 1], edge[k + wide], edge[k + wide + 1]) > -1) f.push(k, k + 1, k + wide + 1, k, k + wide + 1, k + wide); }
  const { g, position, normal } = shape(count, new Uint16Array(f), { place, uv, edge, cut }); own(g);
  const mesh = new THREE.Mesh(g, own(clothMaterial(work, { fringe: 4, line: false }))); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.name = `patch ${side}`;
  const centre = [0, 0, 0], up = [0, 1, 0], ax = new THREE.Vector3(), ay = new THREE.Vector3(), n = new THREE.Vector3(), soft = new THREE.Vector3(0, 1, 0), spot = [0, 0, 0];
  const nx = [0, 0, 0];
  // piece: { side, x, v, turn } from its place; raised: m over the work; lowered 0 to 1
  function pose(piece, raised, lowered, dt) {
    const c = Math.cos(piece.turn), s = Math.sin(piece.turn), X = side * PATCH.x + piece.x, V = PATCH.v + piece.v, p = position.array, m = ease(lowered); surface.hand(X, V, centre, up); soft.lerp(n.set(up[0], up[1] + 0.6, up[2]).normalize(), dt === null ? 1 : 1 - Math.exp(-dt * 9)).normalize(); ax.set(1, 0, 0).addScaledVector(soft, -soft.x).normalize(); ay.crossVectors(soft, ax).negate(); // (along v, away from the visitor)
    if (ay.z > 0) ay.negate();
    for (let k = 0; k < count; k++) {
      const a = local[2 * k], b = local[2 * k + 1], u = a * c - b * s, v = a * s + b * c; place[2 * k] = surface.unseen(X + u, V + v); place[2 * k + 1] = V + v; const bow = (u * u + v * v) / 1e4 * 0.02 * Math.min(1, raised / 0.03);
      let x = centre[0] + (ax.x * u + ay.x * v) / 1000 + soft.x * (raised - bow), y = centre[1] + (ax.y * u + ay.y * v) / 1000 + soft.y * (raised - bow), z = centre[2] + (ax.z * u + ay.z * v) / 1000 + soft.z * (raised - bow);
      if (m > 0) { surface.spot(place[2 * k], place[2 * k + 1], layer * PLY, spot, nx); x = mix(x, spot[0], m); y = mix(y, spot[1], m); z = mix(z, spot[2], m); }
      p[3 * k] = x; p[3 * k + 1] = y; p[3 * k + 2] = z;
    }
    smooth(p, normal.array, wide, wide); position.needsUpdate = normal.needsUpdate = g.attributes.place.needsUpdate = true; mesh.visible = true;
  }
  return { mesh, pose, lay(piece) { pose({ ...piece }, 0, 1, null); }, corners: patchCorners };
}

// ---- the vacuum bag: a clear film over the tray, pulled on, then drawn down ----
export function makeBag({ surface, own, work, tray }) {
  // How high the work stands over each place of the table, looked at from above: the film lies on that when it is drawn down, and as a tent over it before.
  const wide = 61, tall = 77, x0 = LIES.x - tray.x, x1 = LIES.x + tray.x, z0 = tray.back, z1 = tray.front, count = wide * tall, high = new Float32Array(count).fill(tray.floor), dx = (x1 - x0) / (wide - 1), dz = (z1 - z0) / (tall - 1), g0 = surface.grid;
  for (let k = 0; k < g0.count; k++) { const i = Math.round((g0.at[3 * k] - x0) / dx), j = Math.round((g0.at[3 * k + 2] - z0) / dz), y = g0.at[3 * k + 1] + 0.006, u = -SHEET.u + (k % g0.wide) * SHEET.step; if (Math.abs(u) > 330) continue; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (i + a >= 0 && i + a < wide && j + b >= 0 && j + b < tall) { const q = (j + b) * wide + i + a; high[q] = Math.max(high[q], y); } }
  const rim = (i, j) => Math.min(i, wide - 1 - i, j, tall - 1 - j), tight = high.slice(), loose = high.slice(); for (let k = 0; k < count; k++) if (rim(k % wide, Math.floor(k / wide)) < 3) tight[k] = loose[k] = 0.006;
  const relax = (h, times, keep) => { for (let n = 0; n < times; n++) for (let j = 1; j < tall - 1; j++) for (let i = 1; i < wide - 1; i++) { const k = j * wide + i; if (rim(i, j) < 3) continue; const m = (h[k - 1] + h[k + 1] + h[k - wide] + h[k + wide]) / 4; h[k] = keep ? Math.max(high[k], m) : mix(h[k], m, 0.5); } };
  relax(tight, 5, true); relax(loose, 260, true); relax(loose, 30, false); { let low = 0; for (let k = 0; k < count; k++) if (rim(k % wide, Math.floor(k / wide)) >= 3) low = Math.max(low, high[k] + 0.008 - loose[k]); for (let k = 0; k < count; k++) loose[k] += low * ease(clamp((rim(k % wide, Math.floor(k / wide)) - 2) / 9, 0, 1)); } // (smoothing took it below the shoulders: up again, clear of everything)
  const uv = new Float32Array(2 * count), index = []; for (let k = 0; k < count; k++) { uv[2 * k] = (k % wide) * dx; uv[2 * k + 1] = Math.floor(k / wide) * dz; } for (let j = 0; j + 1 < tall; j++) for (let i = 0; i + 1 < wide; i++) { const k = j * wide + i; index.push(k, k + wide, k + wide + 1, k, k + wide + 1, k + 1); }
  const g = own(new THREE.BufferGeometry()), p = new Float32Array(3 * count), n = new Float32Array(3 * count), rod = new Float32Array(count); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('rod', new THREE.BufferAttribute(rod, 1)); g.setIndex(index); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(LIES.x, 0.1, LIES.z), 1.2);
  const own_ = { uDrawn: { value: 0 }, uShown: { value: 1 } }, material = own(new THREE.MeshPhysicalMaterial({ color: 0x0b0d0e, roughness: 0.24, specularIntensity: 1, ior: 1.5, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation }));
  chain(material, 'cure-bag-1', (shader) => {
    Object.assign(shader.uniforms, work.uniforms, own_); shader.vertexShader = swap(swap(shader.vertexShader, 'void main() {', 'attribute float rod; varying float vRod; varying vec2 vPlace;\nvoid main() {'), '#include <begin_vertex>', '#include <begin_vertex>\n\tvRod = rod; vPlace = uv * 1000.0;');
    let f = shader.fragmentShader; f = swap(f, 'void main() {', `${FRAGMENT}\nuniform float uDrawn, uShown; varying float vRod;
float crease(vec2 p, float a, float s) { float c = cos(a), d = sin(a); p = vec2(c * p.x + d * p.y, c * p.y - d * p.x); float n = cureNoise(p * s * vec2(0.13, 1.0) + 7.0 * a); return 1.0 - abs(2.0 * n - 1.0); }
float creases(vec2 p) { float slow = cureNoise(p * 0.006); float sharp = mix(1.4, 4.0, uDrawn), a = pow(crease(p, 0.35 + slow, 0.017), sharp) + pow(crease(p, 1.9 - slow, 0.014), sharp), b = pow(crease(p, 0.9, 0.034), 5.0) + pow(crease(p, 2.5, 0.03), 5.0); return mix(0.0011 * a, 0.0014 * a + 0.0022 * b, uDrawn); }\nvoid main() {\n\tif (vRod < 0.0) discard;`);
    f = swap(f, '#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n\troughnessFactor = mix(0.5, 0.2, uDrawn);'); f = swap(f, '#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n\t{ float h = creases(vPlace); normal = cureTilt(normal, dFdx(h), dFdy(h)); }');
    f = swap(f, '#include <opaque_fragment>', '#include <opaque_fragment>\n\tfloat bagEdge = 1.0 - abs(dot(normalize(vViewPosition), normal)); gl_FragColor.a = (0.07 + 0.3 * pow(bagEdge, 2.5) + 0.12 * smoothstep(0.012, 0.0, vRod)) * uShown; gl_FragColor.rgb = (gl_FragColor.rgb * mix(0.8, 1.15, uDrawn) + vec3(0.62, 0.68, 0.72) * 0.35 * gl_FragColor.a) * uShown;');
    shader.fragmentShader = f;
  });
  const mesh = new THREE.Mesh(g, material); mesh.name = 'bag'; mesh.renderOrder = 6; mesh.visible = false;
  let was = '';
  return {
    mesh, z: (pull) => mix(z1 - 0.004, z0 + 0.02, pull), rodAt: (pull) => { const z = mix(z1 - 0.004, z0 + 0.02, pull), j = clamp((z - z0) / dz, 0, tall - 1.001), a = Math.floor(j), k = a * wide + (wide >> 1); return [z, Math.max(0.02, mix(loose[k], loose[k + wide], j - a) + 0.012)]; },
    over(x, z) { const i = clamp((x - x0) / dx, 0, wide - 1.001), j = clamp((z - z0) / dz, 0, tall - 1.001), a = Math.floor(i), b = Math.floor(j), k = b * wide + a; return mix(mix(loose[k], loose[k + 1], i - a), mix(loose[k + wide], loose[k + wide + 1], i - a), j - b); }, // the loose film's height: what a cloth sinks to
    // pull 0 to 1: how far it is over the work; drawn 0 to 1: the air is out; gone 0 to 1: taken off again
    set(pull, drawn, gone) {
      mesh.visible = pull > 0.002 && gone < 1; own_.uDrawn.value = drawn; own_.uShown.value = 1 - gone; const key = `${pull.toFixed(4)}|${drawn.toFixed(4)}|${gone.toFixed(3)}`; if (!mesh.visible || key === was) return; was = key;
      const zr = mix(z1 - 0.004, z0 + 0.02, pull), rodHigh = this.rodAt(pull)[1];
      for (let j = 0; j < tall; j++) for (let i = 0; i < wide; i++) {
        const k = j * wide + i, z = z0 + j * dz, back = z - zr, up = pull < 1 ? Math.exp(-Math.max(0, back) / 0.05) : 0, m = ease(clamp(drawn * 1.6 - 0.6 * clamp((loose[k] - tight[k]) / 0.12, 0, 1), 0, 1)); let y = mix(loose[k], tight[k], m); y = mix(y, Math.max(y, rodHigh - 0.004), up) + 0.22 * ease(gone) * (rim(i, j) < 3 ? 0.3 : 1);
        p[3 * k] = x0 + i * dx; p[3 * k + 1] = y; p[3 * k + 2] = Math.max(z, Math.min(z + dz, zr)); rod[k] = back + dz;
      }
      smooth(p, n, wide, tall); for (let k = 0; k < 3 * count; k++) n[k] = -n[k]; for (const name of ['position', 'normal', 'rod']) g.attributes[name].needsUpdate = true;
    },
  };
}

// ---- the finished part: the project page's own shell in the cloth of this run, so that what stayed dry or wrinkled on the mold is seen in it ----
export function dressShell(mesh, material) {
  const g = mesh.geometry, uv = g.attributes.uv, n = uv.count, place = new Float32Array(2 * n), far = new Float32Array(n).fill(400); for (let k = 0; k < n; k++) { place[2 * k] = -uv.getX(k); place[2 * k + 1] = uv.getY(k); }
  g.setAttribute('place', new THREE.BufferAttribute(place, 2)); g.setAttribute('uv', g.attributes.place); g.setAttribute('cut', new THREE.BufferAttribute(far, 1)); g.setAttribute('attributeOpacity', g.attributes.cut); mesh.material = material;
}
