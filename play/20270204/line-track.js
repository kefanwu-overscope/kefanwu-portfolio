// The course of HOLD THE LINE as things to see: the road with its four black lines, the red and white walls, the lit feet of the visitor's lane, the bridge,
// the gate at the start, the boards before the bends. Built from line-course.js alone, so every course gets the same pieces. Metres, three's axes: (x, z, -y).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { DECK_THICK, HIGH, LANE, LANES, LEFT, LOW, RIGHT, ROAD, WALL, laneAt, placeAt, thingAt, wrap } from './line-course.js';

export const FLOOR = -0.014;                   // m: the table's field lies this much under the road
const MINE = 1, HALF = ROAD / 2, TEXELS = 2048;
const BEND = (one) => one.name !== 'straight' && one.name !== 'bridge', TIGHT = (one) => BEND(one) || one.long < 1.2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

// Colours of the machine, linear: signal red, warm white, the hall's yellow, its blue.
export const PAINT = { red: [0.62, 0.010, 0.016], white: [0.78, 0.78, 0.76], yellow: [0.95, 0.52, 0.0], blue: [0.0, 0.10, 0.50], dark: [0.020, 0.022, 0.028], black: [0.008, 0.008, 0.010], steel: [0.42, 0.43, 0.45] };

// Bodies of one material each: { box or tube, at, turn, color, rough, metal }, merged into one drawing with the colour in the corners.
export function bodies(parts) {
  const list = parts.map(({ size, bevel = 0.006, tube, plane, at = [0, 0, 0], turn = [0, 0, 0], color = PAINT.white, rough = 0.32, metal = 0, geometry }) => {
    let g = geometry || (size ? new RoundedBoxGeometry(...size, 2, Math.min(bevel, 0.49 * Math.min(...size))) : tube ? new THREE.CylinderGeometry(tube[0], tube[0], tube[1], 20) : new THREE.PlaneGeometry(...plane)); if (g.index) { const flat = g.toNonIndexed(); g.dispose(); g = flat; } g.deleteAttribute('uv');
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), new THREE.Vector3(1, 1, 1))); const n = g.attributes.position.count, tint = new Float32Array(3 * n), look = new Float32Array(2 * n); for (let i = 0; i < n; i++) { tint.set(color, 3 * i); look.set([rough, metal], 2 * i); }
    g.setAttribute('color', new THREE.BufferAttribute(tint, 3)); g.setAttribute('look', new THREE.BufferAttribute(look, 2)); return g;
  });
  const whole = mergeGeometries(list); for (const g of list) g.dispose(); return whole;
}
export function bodyMaterial(options = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, ...options });
  m.onBeforeCompile = (shader) => { shader.vertexShader = `attribute vec2 look; varying vec2 vLook;\n${shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvLook = look;')}`; shader.fragmentShader = `varying vec2 vLook;\n${shader.fragmentShader.replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vLook.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vLook.y;')}`; };
  m.customProgramCacheKey = () => 'line-body'; return m;
}

// ---- the rows a strip is made of: close together in the bends, far apart on the straights ----
function rowsOf(way) {
  const rows = [0], fixed = new Set([way.n]); for (const one of way.things) fixed.add(Math.round(one.from / way.step)); const { bridge } = way; for (const s of [bridge.from, ...bridge.flat, bridge.to]) fixed.add(Math.round(wrap(way, s) / way.step));
  for (let i = 1; i <= way.n; i++) { const last = rows.at(-1); if (fixed.has(i) || Math.abs(way.heading[i] - way.heading[last]) > 0.055 || Math.abs(way.slope[i] - way.slope[last]) > 0.022 || (i - last) * way.step > 0.7) rows.push(i); }
  return rows;
}
// A strip along the road. profile: [{ a: metres left of the middle, h: above the road, n: [aside, up], ...own }], pairs: which two corners make a face. own(row, corner) -> four numbers for the shader.
function sweep(way, rows, profile, pairs, own, { from = null, only = null } = {}) {
  const P = [], N = [], W = [], I = [], wide = profile.length;
  rows.forEach((i) => { const h = way.heading[i], cos = Math.cos(h), sin = Math.sin(h), z = way.z[i], s = i * way.step; for (const q of profile) { P.push(way.x[i] - sin * q.a, q.floor !== undefined ? q.floor : z + q.h, -(way.y[i] + cos * q.a)); N.push(-sin * q.n[0], q.n[1], -cos * q.n[0]); W.push(...own(s, q)); } });
  for (let r = 0; r + 1 < rows.length; r++) { if (only && !only((rows[r] + rows[r + 1]) / 2 * way.step)) continue; for (const [a, b] of pairs) { const p = r * wide + a, q = r * wide + b; I.push(p, p + wide, q, q, p + wide, q + wide); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('way', new THREE.Float32BufferAttribute(W, 4)); g.setIndex(I); return g;
}

// What the road knows along its length, for the shaders: r tight (1) or loose (below a half: how hard the tyres still work there, 0 to 0.49, high right behind a bend and before the next), g metres to the next change, b which way the
// next bend turns, a the nearest joint.
function chart(way) {
  const data = new Float32Array(4 * TEXELS), at = (k) => way.things[(k + way.things.length) % way.things.length];
  for (let i = 0; i < TEXELS; i++) {
    const s = (i + 0.5) / TEXELS * way.length, one = thingAt(way, s), now = TIGHT(one); let k = one.index; do k += 1; while (TIGHT(at(k)) === now); const next = at(k), far = (next.from - s + way.length) % way.length; let turn = next; for (let j = k; !BEND(turn); j++) turn = at(j);
    const past = [0.10, 0.28, 0.55].filter((m) => TIGHT(thingAt(way, (s - m + way.length) % way.length))).length / 3, soon = Math.min(1, Math.max(0, 1 - far / 1.3));
    data.set([now ? 1 : 0.49 * Math.max(past, soon * soon * (3 - 2 * soon)), far, now ? 0 : turn.hand, way.joints.reduce((best, j) => Math.abs(j - s) < Math.abs(best - s) ? j : best, -9)], 4 * i);
  }
  const t = new THREE.DataTexture(data, TEXELS, 1, THREE.RGBAFormat, THREE.FloatType); t.wrapS = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t;
}

const LIGHTS = `
uniform sampler2D uChart; uniform float uLength, uHere, uTime, uSpeed; uniform vec2 uHit;
varying vec4 vWay;
const vec3 HOLD = vec3(1.0, 0.27, 0.0), LOOSE = vec3(0.0, 0.62, 0.17);
vec4 chartAt(float s) { float at = floor(fract(s / uLength) * 2048.0) + 0.5; vec4 c = texture2D(uChart, vec2(at / 2048.0, 0.5)); c.g -= fract(s / uLength) * uLength - at / 2048.0 * uLength; return c; } // (the way to the next change, exact between two texels)
// metres a place lies before the visitor's car, round the lap
float before(float s) { return mod(s - uHere + 4.0, uLength) - 4.0; }
vec3 zone(float s) { return chartAt(s).r > 0.5 ? HOLD : LOOSE; }
// a knock: the light at the foot of that wall is red and strong round the car for a moment (uHit: left, right)
vec3 struck(vec3 lit, float s, float hit) { float k = hit * smoothstep(1.5, 0.35, abs(before(s) - 0.12)); return mix(lit, vec3(3.4, 0.02, 0.01), k); }
float cover(float d, float half_, float px) { return clamp((half_ - abs(d)) / max(px, 1e-6) + 0.5, 0.0, 1.0) * min(1.0, 2.0 * half_ / max(px, 1e-6)); }
float roadHash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float roadNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(roadHash(i), roadHash(i + vec2(1, 0)), f.x), mix(roadHash(i + vec2(0, 1)), roadHash(i + vec2(1, 1)), f.x), f.y); }
`;
// What real little tyres left on a white sheet, off a picture (track-scuffs, made with an AI picture service; the ground taken away, only the marks kept), laid along the road in every lane: pieces 3.2 m long that
// begin and end in nothing, each from another place of the picture and some turned round, beginning elsewhere in every lane: no repeat, no seam. s: m along the road, x: m off the lane's line.
const SCUFFS = `uniform sampler2D uScuffs;
float scuffs(float s, float x, float lane) { float k = s / 3.2 + 0.37 * lane, i = floor(k), f = k - i, a = roadHash(vec2(i, lane + 3.0)), b = roadHash(vec2(i + 5.0, lane + 1.0)); vec2 way = vec2(b < 0.5 ? -1.0 : 1.0, a < 0.5 ? -1.0 : 1.0), dx = way * vec2(dFdx(vWay.y) / 0.62, dFdx(vWay.x) * 0.2875), dy = way * vec2(dFdy(vWay.y) / 0.62, dFdy(vWay.x) * 0.2875);
	return textureGrad(uScuffs, vec2(0.24 + 0.52 * fract(7.0 * a) + way.x * x / 0.62, 0.5 + way.y * (f - 0.5) * 0.92), dx, dy).r * smoothstep(0.0, 0.16, min(f, 1.0 - f)); }
`;
function withWay(material, uniforms, { head = '', color = '', rough = '', glow = '', shine = '' }, key) {
  material.onBeforeCompile = (shader) => {
    for (const name in uniforms) if (name !== 'glsl') shader.uniforms[name] = uniforms[name]; shader.vertexShader = `attribute vec4 way; varying vec4 vWay;\n${shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvWay = way;')}`;
    shader.fragmentShader = `${LIGHTS}${uniforms.glsl ?? ''}\n${head}` + shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\n${color}`).replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${rough}`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${glow}`).replace('#include <lights_fragment_end>', `${shine}\n#include <lights_fragment_end>`);
  };
  material.customProgramCacheKey = () => key; return material;
}

export function buildTrack(way, { own, renderer, mirror = null, surface = null, scuffs = null }) {
  const root = new THREE.Group(), rows = rowsOf(way), { bridge } = way, uniforms = { uChart: { value: own(chart(way)) }, uLength: { value: way.length }, uHere: { value: 0 }, uTime: { value: 0 }, uSpeed: { value: 0 }, uTell: { value: 1 }, uScuffs: { value: scuffs }, uJoints: { value: Float32Array.from({ length: 24 }, (_, i) => way.joints[i] ?? -9) }, uGo: { value: 0 }, uHit: { value: new THREE.Vector2() }, ...surface?.uniforms, glsl: surface?.glsl };
  const add = (geometry, material, { cast = false, receive = true, order = 0 } = {}) => { const mesh = new THREE.Mesh(own(geometry), own(material)); mesh.castShadow = cast; mesh.receiveShadow = receive; mesh.renderOrder = order; mesh.frustumCulled = false; root.add(mesh); return mesh; };
  const near = (s, at, within) => { const d = Math.abs(((s - at) % way.length + 1.5 * way.length) % way.length - way.length / 2); return d < within; }, open = (s) => near(s, bridge.at, (bridge.flat[1] - bridge.flat[0]) / 2), raised = (s) => near(s, bridge.at, (bridge.to - bridge.from) / 2);

  // ---- the road ----
  const lanes = Array.from({ length: LANES }, (_, i) => laneAt(i).toFixed(4));
  const across = [HALF, ...lanes.map(Number).flatMap((x, i, all) => [x + 0.06, x - 0.06, ...(i < LANES - 1 ? [(x + all[i + 1]) / 2] : [])]), -HALF].map((a) => ({ a, h: 0, n: [0, 1] })); // (narrow strips: the black lines stay smooth in a bend)
  add(sweep(way, rows, across, across.slice(1).map((_, i) => [i + 1, i]), (s, q) => { const h = way.heading[Math.round(s / way.step) % way.n]; return [s, q.a, Math.cos(h), Math.sin(h)]; }), withWay(Object.assign(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 }), { userData: { light: { mirrored: 'near' } } }), uniforms, {
    head: `${SCUFFS}uniform float uTell; uniform vec3 lrWay; float tape = 0.0, worn = 0.0, scratch = 0.0, blot = 0.5, laneOf = 0.0; vec3 lit = vec3(0.0);\n`,
    color: `
	{
		float s = vWay.x, a = vWay.y, px = max(fwidth(a), fwidth(s) * 0.25), ps = min(fwidth(s), 0.2), d = 9.0, mine = a - (${lanes[MINE]});
		vec3 c = vec3(0.675, 0.677, 0.668);
		float lane = floor((${(HALF - WALL).toFixed(3)} - a) / ${LANE.toFixed(3)}); bool own = lane == ${MINE.toFixed(1)};
		if (own) c = vec3(0.815, 0.814, 0.800); // the visitor's own lane is the lightest
		// a printed, satin sheet that has been driven on: dust where the wheels run, fine tracks of tyres, most where the cars brake and turn; hair scratches
		vec4 fine = grain(vec2(a, s) * 21.0), wide = grain(vec2(a, s) * vec2(1.13, 0.61)), run = grain(vec2(a * 2.3 + lane * 0.37, s * 0.21)); vec4 now = chartAt(s); laneOf = lane; blot = wide.g; scratch = run.a;
		float middle = a - (${lanes[0]} - ${LANE.toFixed(3)} * lane), hard = now.r > 0.5 ? 1.0 : 0.30 + 1.43 * now.r, wander = 0.008 * sin(s * 2.6 + lane * 5.0) + 0.004 * sin(s * 5.9 + lane);
		float wheel = (abs(middle + wander) - 0.0635) / 0.017; worn = 0.0; float dusty = hard * exp(-0.30 * wheel * wheel) * (0.35 + 0.65 * run.b);
		worn = scuffs(s, middle, lane) * (0.30 + 0.70 * hard) * mix(0.30, 1.0, smoothstep(0.35, 0.75, run.g)) * (0.55 + 0.45 * exp(-0.12 * wheel * wheel));
		float speck = wide.r; c *= (0.965 + 0.07 * fine.r) * (0.965 + 0.07 * speck) * (0.96 + 0.06 * blot); c *= 1.07 - 0.06 * dusty; c = mix(c, vec3(0.10, 0.10, 0.102), 0.20 * worn); c *= 1.0 - 0.045 * scratch * (0.4 + 0.6 * hard);
		${lanes.map((x) => `d = min(d, abs(a - (${x})));`).join(' ')}
		// where the faders want to change: arrows to the side the road will turn to; at the head of a straight arrows forward
		if (own) {
			vec4 here = now; float ahead = here.g, mark = 0.0; vec3 paint = HOLD;
			if (here.r < 0.5 && ahead < 1.70 && ahead > 0.14) { float k = fract((ahead - 0.14) / 0.52) * 0.52 - 0.26, arm = mine * here.b + abs(k) * 0.62; mark = max(cover(arm - 0.052, 0.019, px), cover(arm - 0.118, 0.019, px)) * step(abs(k), 0.175) * step(0.024, mine * here.b); }
			else if (here.r < 0.5 && s < uLength - 1.6 && s > 0.6 && chartAt(s - 1.5).r > 0.5) { float k = fract(s / 0.50) * 0.50 - 0.25, arm = k * 0.5 + (abs(mine) - 0.085); paint = LOOSE; mark = cover(arm, 0.021, px) * step(0.026, abs(mine)) * step(abs(mine), 0.146); }
			c = mix(c, paint * 0.92, mark * uTell);
		}
		// the start: a chequered band, and a box for every car
		float line = s > uLength * 0.5 ? s - uLength : s;
		if (line > -0.01 && line < 0.13) { vec2 q = vec2(line / 0.0325, (a + ${HALF.toFixed(3)}) / 0.0325); float soft = max(ps, px) / 0.0325, k = step(0.5, fract((floor(q.x) + floor(q.y)) * 0.5)); c = mix(mix(vec3(0.012), vec3(0.80), k), vec3(0.4), smoothstep(0.4, 1.6, soft)); }
		if (line > -0.62 && line < -0.125) { float side = 9.0; ${lanes.map((x) => `side = min(side, abs(a - (${x})));`).join(' ')} float box = max(cover(side - 0.118, 0.005, px) * smoothstep(-0.62, -0.45, line), cover(line + 0.135, 0.006, ps) * step(side, 0.123)); c = mix(c, vec3(0.0, 0.10, 0.46), 0.9 * box); }
		tape = cover(d, 0.0100, px); c = mix(c, vec3(0.017, 0.017, 0.018) * (0.55 + 0.9 * speck) + 0.012 * scratch + 0.008 * worn, tape);
		float jointed = abs(s - now.a), gap = max(cover(jointed, 0.0016, ps), (0.16 + 0.30 * wide.g) * exp(-jointed / 0.013)); c *= 1.0 - 0.85 * gap;
		// where the walls stand on it, less light comes
		float foot = 9.0; ${Array.from({ length: LANES }, (_, i) => `foot = min(foot, min(abs(a - (${(laneAt(i) + LEFT).toFixed(4)})), abs(a - (${(laneAt(i) - RIGHT).toFixed(4)}))));`).join(' ')}
		c *= (1.0 - (0.42 + 0.14 * wide.g) * exp(-foot / 0.010) - 0.24 * exp(-foot / 0.050)) * (1.0 - 0.60 * exp(-foot / 0.0036)); // (and a dark seam where they touch it)
		if (own) { float away = min(abs(mine - ${LEFT.toFixed(3)}), abs(mine + ${RIGHT.toFixed(3)})), far = before(s); lit = (now.r > 0.5 ? HOLD : LOOSE) * (0.85 * exp(-away / 0.0085) + 0.13 * exp(-away / 0.030)) * (0.5 + 0.5 * smoothstep(6.0, 0.0, abs(far - 1.0))); float hit = mine > 0.0 ? uHit.x : uHit.y; lit = mix(lit, vec3(3.4, 0.02, 0.01) * (0.55 * exp(-away / 0.02) + 0.20 * exp(-away / 0.07)), hit * smoothstep(1.5, 0.35, abs(far - 0.12))); }
		diffuseColor.rgb = c;
	}`,
    rough: `roughnessFactor = 0.215 + 0.05 * blot + 0.24 * worn + 0.10 * scratch; roughnessFactor = mix(roughnessFactor, 0.62, tape);`, glow: 'totalEmissiveRadiance += lit;',
    // the varnish mirrors the wall beside it: worked out from where the wall stands, no second picture
    shine: `{ vec3 r = transformNormalByInverseViewMatrix( reflect( - geometryViewDir, normal ), viewMatrix ); vec2 h = normalize(vWay.zw); vec3 left = vec3(-h.y, 0.0, -h.x), on = vec3(h.x, 0.0, -h.y); float aside = dot(r, left), side = aside < 0.0 ? -1.0 : 1.0, middle = vWay.y - (${lanes[0]} - ${LANE.toFixed(3)} * laneOf), to = side > 0.0 ? ${LEFT.toFixed(4)} - middle : middle + ${RIGHT.toFixed(4)};
	bool outer = side > 0.0 ? laneOf < 0.5 : laneOf > ${(LANES - 1.5).toFixed(1)}; float t = max(to, 0.0) / max(abs(aside), 0.02), up = t * max(r.y, 0.02), high = outer ? ${HIGH.toFixed(3)} : ${LOW.toFixed(3)}, soft = 0.0025 + t * 0.55 * material.roughness * material.roughness; float block = (vWay.x + t * dot(r, on)) / 0.20, red = smoothstep(-0.10 - soft * 9.0, 0.10 + soft * 9.0, 0.5 * sin(3.14159 * block) * -1.0); vec3 c = mix(vec3(0.78), vec3(0.60, 0.012, 0.018), red); if (!outer) c = mix(vec3(0.80), c, smoothstep(${(LOW - 0.011).toFixed(4)} - soft, ${(LOW - 0.011).toFixed(4)} + soft, up));
	vec3 w = up > high + soft ? vec3(0.0) : c * (lrSame( - left * side ) + directionalLights[ 0 ].color * RECIPROCAL_PI * max( dot( - left * side, lrWay ), 0.0 )); // and the hall's lamps, long unbroken lines under the ceiling, at their real distance: they glide by as one drives. The sheet itself lies flat: only its fine grain bends them a little
	vec3 e = transformNormalByInverseViewMatrix( reflect( - geometryViewDir, normalize( mix( nonPerturbedNormal, normal, 0.22 ) ) ), viewMatrix ); float far = 15.0 / max(e.y, 0.05), wide = far * (0.012 + 1.15 * material.roughness * material.roughness), q = dot(lrAt.xz + e.xz * far, vec2(0.79, 0.61)), d = abs(fract(q / 17.0 + 0.5) - 0.5) * 17.0, k = smoothstep(0.55 + wide, 0.55 - wide, d) * min(1.0, 1.1 / (0.55 + wide)); radiance = radiance * 0.85 + 5.0 * k * smoothstep(0.05, 0.25, e.y) * vec3(1.0, 0.98, 0.94);
	radiance = mix( radiance, w, 0.62 - 0.62 * smoothstep( high - soft, high + soft, up ) ) * (1.0 - 0.65 * tape); reflectedLight.directSpecular *= 0.42 - 0.30 * tape; }`, // (the black lines stay black)
  }, `line-road-${way.key ?? ''}${lanes}`));

  // ---- the walls ----
  const walls = [[HALF - WALL / 2, HIGH, 1, 0, 0], ...Array.from({ length: LANES - 1 }, (_, i) => [laneAt(i) - RIGHT - WALL / 2, LOW, 0, i + 1 === MINE ? -1 : 0, i === MINE ? 1 : 0]), [-HALF + WALL / 2, HIGH, 1, 0, 0]], w = WALL / 2, b = 0.0062, pieces = [];
  walls.forEach(([a, high, outer, lefts, rights], k) => { // lefts: its right face looks at the visitor's lane; rights: its left face does (in the drawing 1 is the light left of the visitor's car, 2 the one right of it)
    const deep = (side) => (k === 0 && side > 0 || k === LANES && side < 0 ? FLOOR : 0), side = (x) => [Math.sign(x), 0];
    const c = 0.293 * b, d = Math.SQRT1_2, q = [[w, deep(1), side(1)], [w, high - b, side(1)], [w - c, high - c, [d, d]], [w - b, high, [0, 1]], [-w + b, high, [0, 1]], [-w + c, high - c, [-d, d]], [-w, high - b, side(-1)], [-w, deep(-1), side(-1)]].map(([x, h, n], i) => ({ a: a + x, h, n, lit: i < 2 ? rights : i > 5 ? lefts : 0, outer, up: h })); // (a rounded edge)
    pieces.push(sweep(way, rows, q, [[1, 0], [2, 1], [3, 2], [4, 3], [5, 4], [6, 5], [7, 6]], (s, one) => [s, one.up, one.outer, one.lit < 0 ? 1 : 2 * one.lit]));
  });
  const wall = mergeGeometries(pieces); pieces.forEach((g) => g.dispose());
  add(wall, withWay(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.26, envMap: mirror, envMapIntensity: 0.42 }), uniforms, {
    head: 'vec3 lit = vec3(0.0); float worn = 0.0;\n', color: `
	{
		float s = vWay.x, up = vWay.y, px = fwidth(s), long_ = 0.20, at = s / long_, block = floor(at), k = fract(at), red = step(0.5, fract(block * 0.5));
		float soft = clamp(px / long_, 0.0, 1.0); vec3 c = mix(vec3(0.78, 0.78, 0.765), vec3(0.56, 0.020, 0.022), mix(red, 0.5, smoothstep(0.35, 1.0, soft)));
		if (vWay.z < 0.5) c = mix(vec3(0.80, 0.80, 0.79), c, step(${(LOW - 0.011).toFixed(4)}, up)); // between the lanes white, with a red and white edge
		vec4 fine = grain(vec2(up * 8.0 + vWay.z * 0.3, s * 1.9)), run = grain(vec2(up * 5.0 + 0.17 * vWay.z, s * 0.27)); worn = smoothstep(0.45, 0.9, grain(vec2(0.31 + 0.2 * vWay.z, s * 0.9)).g) * smoothstep(0.016, 0.0, abs(up - 0.017)) * (0.5 + 0.5 * run.b) + 0.22 * fine.a; c *= 0.96 + 0.07 * run.g; c = mix(c, vec3(0.06, 0.06, 0.065), 0.26 * worn); // rubber where the noses rub along
		float flat_ = transformNormalByInverseViewMatrix( normalize( vNormal ), viewMatrix ).y; c *= mix(0.74, 1.0, smoothstep(0.1, 0.85, flat_)); float groove = min(k, 1.0 - k) * long_; c *= 1.0 - 0.7 * cover(groove, 0.0011, px);
		c *= (0.66 + 0.34 * smoothstep(0.0, 0.02, up)) * (1.0 - 0.62 * exp(-max(up, 0.0) / 0.0028) * (1.0 - smoothstep(0.003, 0.010, fwidth(up)))); // the foot stands in its own shade
		if (vWay.w > 0.5) { float far = before(s), bar = cover(up - 0.0052, 0.0030, max(fwidth(up), 1e-5)); float hit = vWay.w > 1.5 ? uHit.y : uHit.x; lit = struck((zone(s) + 0.10) * (2.6 + 1.4 * smoothstep(5.0, 0.3, abs(far - 0.8))), s, hit) * bar + vec3(0.85, 0.004, 0.002) * hit * smoothstep(1.1, 0.1, abs(far - 0.12)) * (1.0 - bar); c = mix(c, vec3(0.04), 0.5 * cover(up - 0.0052, 0.0036, max(fwidth(up), 1e-5))); lit += zone(s) * 0.10 * exp(-max(up - 0.008, 0.0) / 0.006) * (1.0 - bar); }
		diffuseColor.rgb = c;
	}`, rough: 'roughnessFactor = 0.34 + 0.3 * worn;', glow: 'totalEmissiveRadiance += lit;',
  }, 'line-wall'), { cast: true });

  // ---- under the road where it climbs: a white bank, open over the road below ----
  const sides = [], deck = (h) => h;
  for (const hand of [1, -1]) { const a = hand * (HALF - 0.005), face = hand > 0 ? [[1, 0]] : [[0, 1]]; sides.push(sweep(way, rows, [{ a, h: deck(0), n: [hand, 0], v: 1 }, { a, h: 0, floor: FLOOR, n: [hand, 0], v: 0 }], face, (s, q) => [s, q.v, 0, 0], { only: (s) => raised(s) && !open(s) }), sweep(way, rows, [{ a, h: 0, n: [hand, 0], v: 1 }, { a, h: -DECK_THICK, n: [hand, 0], v: 0.92 }], face, (s, q) => [s, q.v, 0, 0], { only: open })); }
  sides.push(sweep(way, rows, [{ a: HALF, h: -DECK_THICK, n: [0, -1], v: 0.5 }, { a: -HALF, h: -DECK_THICK, n: [0, -1], v: 0.5 }], [[1, 0]], (s, q) => [s, q.v, 1, 0], { only: open }));
  for (const [s, face] of [[bridge.flat[0], 1], [bridge.flat[1], -1]]) { // the two ends the deck lies on
    const at = placeAt(way, wrap(way, s), 0), g = new THREE.PlaneGeometry(ROAD, at.z - FLOOR); g.rotateY(at.heading + face * Math.PI / 2); g.translate(at.x, (at.z + FLOOR) / 2, -at.y); const n = g.attributes.position.count, wayOf = new Float32Array(4 * n); for (let i = 0; i < n; i++) wayOf.set([s, (g.attributes.position.getY(i) - FLOOR) / (at.z - FLOOR), 2, 0], 4 * i); g.setAttribute('way', new THREE.BufferAttribute(wayOf, 4)); g.deleteAttribute('uv'); sides.push(g);
  }
  const bank = mergeGeometries(sides); sides.forEach((g) => g.dispose());
  add(bank, withWay(Object.assign(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.32, side: THREE.DoubleSide }), { userData: { light: { mirrored: true } } }), uniforms, { head: 'uniform float uGo;\n', color: `
	{ float v = vWay.y; vec3 c = vec3(0.72, 0.725, 0.73); if (vWay.z > 0.5 && vWay.z < 1.5) c = vec3(0.018, 0.022, 0.030); if (vWay.z > 1.5) c = mix(vec3(0.62, 0.012, 0.018), vec3(0.74), step(0.5, fract((v * 0.26 + vWay.x * 0.0) / 0.13 + 0.25))); c *= 0.55 + 0.45 * smoothstep(0.0, 0.35, v); diffuseColor.rgb = c; }` }, 'line-bank'), { cast: true });

  // ---- boards along the outside of every bend: they say where the road goes from as far as one can see ----
  const boards = [], place = (s, a, up) => { const p = placeAt(way, wrap(way, s), a); return { p, at: new THREE.Vector3(p.x, p.z + up, -p.y) }; }, others = (x, y, s) => { for (let i = 0; i < way.n; i += 6) { const far = Math.abs(((i * way.step - s) % way.length + 1.5 * way.length) % way.length - way.length / 2); if (far > 1.4 && Math.hypot(way.x[i] - x, way.y[i] - y) < HALF + 0.12) return true; } return false; };
  for (const one of way.things) if (BEND(one)) { const parts = one.hand ? [[one.from, one.to, one.hand]] : []; if (!one.hand) for (let s = one.from; s < one.to; s += 0.02) { const bend = placeAt(way, s).bend, hand = Math.abs(bend) > 0.3 ? Math.sign(bend) : 0, last = parts.at(-1); if (hand && (!last || last[2] !== hand || s - last[1] > 0.05)) parts.push([s, s, hand]); else if (hand) last[1] = s; }
    for (const [from, to, hand] of parts) { const n = Math.max(2, Math.round((to - from) / 0.62)); for (let i = 0; i < n; i++) { const s = from + 0.12 + (to - from - 0.1) * i / (n - 1) * 0.9, { p, at } = place(s, -hand * (HALF + 0.075), 0); if (raised(wrap(way, s)) || others(p.x, p.y, s)) continue; boards.push({ at, heading: p.heading, hand }); } } }
  const plate = new RoundedBoxGeometry(0.012, 0.105, 0.17, 2, 0.005); plate.translate(0, 0.118 + FLOOR, 0); const foot = new THREE.BoxGeometry(0.008, 0.075, 0.02); foot.translate(0.002, 0.036 + FLOOR, 0); const boardShape = mergeGeometries([plate, foot.toNonIndexed()]); plate.dispose(); foot.dispose();
  const board = new THREE.InstancedMesh(own(boardShape), own(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 })), Math.max(1, boards.length)); board.castShadow = true; board.customDepthMaterial = own(new THREE.MeshDepthMaterial()); board.receiveShadow = true; board.count = boards.length; board.frustumCulled = false;
  const hands = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, boards.length)), 1), m = new THREE.Matrix4(), turn = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), ONE = new THREE.Vector3(1, 1, 1); boards.forEach((one, i) => { m.compose(one.at, turn.setFromAxisAngle(UP, one.heading - one.hand * 0.5), ONE); board.setMatrixAt(i, m); hands.setX(i, one.hand); }); boardShape.setAttribute('aHand', hands);
  board.material.onBeforeCompile = (shader) => { shader.vertexShader = `attribute float aHand; varying vec3 vAt; varying float vHand;\n${shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvAt = position; vHand = aHand;')}`; shader.fragmentShader = `varying vec3 vAt; varying float vHand; float glow = 0.0;\n${shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
	{ float up = vAt.y - ${(0.118 + FLOOR).toFixed(4)}, x = -vAt.z * vHand, px = max(fwidth(x), fwidth(up)); vec3 c = vec3(0.03, 0.03, 0.035); // arrows that point the way the road turns; white on red
		if (up > -0.053) { c = vec3(0.62, 0.010, 0.016); float k = fract((x + abs(up) * 0.75) / 0.085 + 0.25) * 0.085; float arrow = cover0(k - 0.030, 0.0165, px) * step(abs(up), 0.041) * step(abs(x), 0.074); c = mix(c, vec3(0.92), arrow); glow = 0.35 * arrow; } diffuseColor.rgb = c; }`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += diffuseColor.rgb * glow;').replace('void main() {', 'float cover0(float d, float h, float px) { return clamp((h - abs(d)) / max(px, 1e-6) + 0.5, 0.0, 1.0); }\nvoid main() {')}`; }; board.material.customProgramCacheKey = () => 'line-board'; root.add(board);

  // ---- the gate over the start: three red lamps that go green ----
  const gate = placeAt(way, 0.02, 0), pivot = new THREE.Group(); pivot.position.set(gate.x, gate.z, -gate.y); pivot.rotation.y = gate.heading; root.add(pivot);
  const G = { high: 0.47, half: HALF + 0.07 }, frame = [
    ...[-1, 1].flatMap((side) => [{ size: [0.05, G.high, 0.05], bevel: 0.01, at: [0, G.high / 2 + FLOOR, side * G.half], color: PAINT.white, rough: 0.28 }, { size: [0.13, 0.03, 0.13], bevel: 0.01, at: [0, FLOOR + 0.015, side * G.half], color: PAINT.dark, rough: 0.45 }]),
    { size: [0.06, 0.082, 2 * G.half + 0.08], bevel: 0.014, at: [0, G.high + 0.02, 0], color: PAINT.yellow, rough: 0.28 }, { size: [0.03, 0.118, 0.44], bevel: 0.012, at: [-0.030, G.high + 0.02, 0], color: PAINT.black, rough: 0.35 },
  ], solid = new THREE.Mesh(own(bodies(frame)), own(bodyMaterial())); solid.castShadow = solid.receiveShadow = true; pivot.add(solid);
  const lamp = own(new THREE.CylinderGeometry(0.036, 0.036, 0.014, 28)); lamp.rotateZ(Math.PI / 2); const lamps = new THREE.InstancedMesh(lamp, own(new THREE.MeshBasicMaterial({ color: 0xffffff })), 3); for (let i = 0; i < 3; i++) { m.makeTranslation(-0.047, G.high + 0.02, (i - 1) * 0.125); lamps.setMatrixAt(i, m); lamps.setColorAt(i, new THREE.Color(0.06, 0.01, 0.01)); } pivot.add(lamps);
  const colour = new THREE.Color();
  const still = root.children.filter((o) => o.isMesh).map((mesh) => (mesh === board ? { mesh, albedo: [0.45, 0.10, 0.10] } : { mesh, albedo: mesh.geometry === wall ? [0.70, 0.36, 0.36] : mesh.geometry === bank ? [0.6, 0.6, 0.6] : [0.55, 0.56, 0.58], sheet: mesh.geometry !== wall })); still.push({ mesh: solid });
  return { root, still, uniforms, boards: boards.length, rows: rows.length,
    // lights: how many of the three are red (0 to 3); go: all green
    start(red, go = false) { for (let i = 0; i < 3; i++) lamps.setColorAt(i, go ? colour.setRGB(0.0, 1.15, 0.16) : i < red ? colour.setRGB(1.5, 0.012, 0.006) : colour.setRGB(0.05, 0.012, 0.012)); lamps.instanceColor.needsUpdate = true; },
    // the arrows on the road: only as long as there is something to tell
    tell(on) { uniforms.uTell.value = on ? 1 : 0; },
    // side 1 left, -1 right; strength 0 to 1
    hit(side, strength) { const v = uniforms.uHit.value; if (side > 0) v.x = Math.max(v.x, strength); else v.y = Math.max(v.y, strength); },
    update(s, speed, time, dt = 0) { uniforms.uHere.value = wrap(way, s); uniforms.uSpeed.value = speed; uniforms.uTime.value = time; uniforms.uHit.value.multiplyScalar(Math.exp(-dt / 0.22)); },
  };
}
