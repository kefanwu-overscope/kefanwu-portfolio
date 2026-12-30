// Pool Sniper, the snooker table: its light. One long flat lamp hangs over the table, a rectangle of twelve panels; everything on and round the table is lit by that rectangle
// itself, worked out exactly, not by bulbs that stand for it: so the cloth fades toward the cushions as under a real one, every ball has a shadow as soft as its lamp is large and
// black only where it touches, and the polished things mirror the panels where they really hang. The same sums stand here twice: as GLSL for the pictures and in plain JavaScript for the
// theatre (which counts each seat's share once) and the tests. Metres; three.js axes (x along the table, y up from the cloth, z across).
import * as THREE from 'three';

export const MOST = 22; // balls
export const LAMP = Object.freeze({ y: 1.74, a: 2.2, b: 1.06, many: Object.freeze([6, 2]), panel: Object.freeze([0.285, 0.35]), radiance: 3.0, color: '#ffeccf', deep: 0.34 }); // a, b: half its length and width; panel: half a panel; radiance: of the whole rectangle on the average
const CELL = [2 * LAMP.a / LAMP.many[0], 2 * LAMP.b / LAMP.many[1]], FILL = CELL[0] * CELL[1] / (4 * LAMP.panel[0] * LAMP.panel[1]), TAU = Math.PI * 2;
const SOFT = 0.62; // metres: how gradually a piece of the lamp goes behind a ball
export const PANEL_LIGHT = LAMP.radiance * FILL; // of a panel itself
const f = (v) => Number(v).toFixed(5);
export const lampColor = () => new THREE.Color(LAMP.color);

/* ---------- in plain JavaScript ---------- */
const part = (a, b, h) => { const p = Math.hypot(h, a), q = Math.hypot(h, b); return (a / p * Math.atan(b / p) + b / q * Math.atan(a / q)) / TAU; };
// the share of a flat upward face's sky that a rectangle at height h over it takes; x0 to x1, z0 to z1 seen from the face
export const above = (x0, x1, z0, z1, h) => (x1 > x0 && z1 > z0 && h > 0 ? part(x1, z1, h) - part(x0, z1, h) - part(x1, z0, h) + part(x0, z0, h) : 0);
export const lampOver = (x, y, z) => above(-LAMP.a - x, LAMP.a - x, -LAMP.b - z, LAMP.b - z, LAMP.y - y);
// the same for a face turned any way: corners of a flat shape, in order; the part under the face's own horizon is taken off softly
export function shareOf(corners, [px, py, pz], [nx, ny, nz]) {
  const d = corners.map(([x, y, z]) => { const v = [x - px, y - py, z - pz], l = Math.hypot(...v) || 1; return v.map((c) => c / l); }), F = [0, 0, 0];
  for (let i = 0; i < d.length; i++) { const [a, b] = [d[i], d[(i + 1) % d.length]], c = Math.min(1, Math.max(-1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])), s = Math.sqrt(Math.max(1e-12, 1 - c * c)), k = Math.acos(c) / s / TAU; F[0] += (a[1] * b[2] - a[2] * b[1]) * k; F[1] += (a[2] * b[0] - a[0] * b[2]) * k; F[2] += (a[0] * b[1] - a[1] * b[0]) * k; }
  const mid = [0, 1, 2].map((i) => d.reduce((a, v) => a + v[i], 0)); if (F[0] * mid[0] + F[1] * mid[1] + F[2] * mid[2] < 0) F.forEach((v, i) => { F[i] = -v; }); // (either way round)
  const l = Math.hypot(...F); return Math.max(0, (l * l + F[0] * nx + F[1] * ny + F[2] * nz) / (l + 1));
}
export const lampCorners = () => [[-LAMP.a, LAMP.y, -LAMP.b], [LAMP.a, LAMP.y, -LAMP.b], [LAMP.a, LAMP.y, LAMP.b], [-LAMP.a, LAMP.y, LAMP.b]];
// how much of the lamp one ball at c (radius r) hides from a place p, 0 to 1: the lamp in eight pieces, each hidden as gradually as it is large
const PIECES = [-1, 1].flatMap((k) => [-3, -1, 1, 3].map((i) => [i * LAMP.a / 4, k * LAMP.b / 2]));
export function hidden(p, c, r, soft = SOFT) {
  const d = [c[0] - p[0], c[1] - p[1], c[2] - p[2]], h = LAMP.y - p[1], d2 = d[0] ** 2 + d[1] ** 2 + d[2] ** 2; let all = 0, gone = 0;
  for (const [x, z] of PIECES) { const lx = x - p[0], lz = z - p[2], l2 = lx * lx + h * h + lz * lz, w = 1 / (l2 * l2), t = (d[0] * lx + d[1] * h + d[2] * lz) / Math.sqrt(l2); all += w; if (t <= 0) continue; const off = Math.sqrt(Math.max(0, d2 - t * t)), s = soft * t / Math.sqrt(l2), u = Math.min(1, Math.max(0, (off - r + s) / (2 * s))); gone += w * (1 - u * u * (3 - 2 * u)); }
  return gone / all;
}

/* ---------- the same in GLSL ---------- */
export const lampUniforms = () => ({ uHouse: { value: null }, uPolish: { value: 1 }, uBalls: { value: Array.from({ length: MOST }, () => new THREE.Vector4(0, -9, 0, 0)) } }); // xyz: where a ball is, w: 1 if it is there
export const LIGHT = (radius) => /* glsl */`
uniform vec4 uBalls[${MOST}]; uniform samplerCube uHouse; uniform float uPolish; // (uHouse: the theatre as seen from the table; uPolish: how strongly polished wood mirrors the lamp)
const float BALL_R = ${f(radius)}, SOFT = ${f(SOFT)}, LAMP_Y = ${f(LAMP.y)}; const vec2 LAMP_AB = vec2(${f(LAMP.a)}, ${f(LAMP.b)}); const vec3 LAMP_C = vec3(${lampColor().toArray().map(f).join(', ')});
float lampPart(float a, float b, float h2) { float p = inversesqrt(h2 + a * a), q = inversesqrt(h2 + b * b); return (a * p * atan(b * p) + b * q * atan(a * q)) * 0.15915494; }
float lampAbove(vec2 lo, vec2 hi, float h) { float h2 = h * h; return h <= 0.0 || hi.x <= lo.x || hi.y <= lo.y ? 0.0 : lampPart(hi.x, hi.y, h2) - lampPart(lo.x, hi.y, h2) - lampPart(hi.x, lo.y, h2) + lampPart(lo.x, lo.y, h2); }
float lampUp(vec3 p) { return max(1e-4, lampAbove(-LAMP_AB - p.xz, LAMP_AB - p.xz, LAMP_Y - p.y)); }
vec3 lampEdge(vec3 a, vec3 b) { float x = dot(a, b), y = abs(x), v = (0.8543985 + (0.4965155 + 0.0145206 * y) * y) / (3.4175940 + (4.1616724 + y) * y); return cross(a, b) * (x > 0.0 ? v : 0.5 * inversesqrt(max(1.0 - x * x, 1e-7)) - v); }
// the lamp as a face turned any way sees it (n is not needed for the first half, so one place can ask for several faces)
vec3 lampWay(vec3 p) { vec3 a = normalize(vec3(-LAMP_AB.x, LAMP_Y, -LAMP_AB.y) - p), b = normalize(vec3(LAMP_AB.x, LAMP_Y, -LAMP_AB.y) - p), c = normalize(vec3(LAMP_AB.x, LAMP_Y, LAMP_AB.y) - p), d = normalize(vec3(-LAMP_AB.x, LAMP_Y, LAMP_AB.y) - p); return -(lampEdge(a, b) + lampEdge(b, c) + lampEdge(c, d) + lampEdge(d, a)); }
float lampOn(vec3 way, vec3 n) { float l = length(way); return max(0.0, (l * l + dot(way, n)) / (l + 1.0)); }
// what the balls leave of the lamp's light at a place (x), and of the open space round it (y). own: the ball that asks, or -1
vec2 ballsLeave(vec3 p, vec3 n, int own) {
  vec2 left = vec2(1.0); float h = LAMP_Y - p.y; const vec4 AT = vec4(-0.75, -0.25, 0.25, 0.75) * LAMP_AB.x;
  vec4 lx = AT - p.x, a2 = lx * lx + h * h; float z0 = -0.5 * LAMP_AB.y - p.z, z1 = 0.5 * LAMP_AB.y - p.z; vec4 i0 = inversesqrt(a2 + z0 * z0), i1 = inversesqrt(a2 + z1 * z1), w0 = i0 * i0 * i0 * i0, w1 = i1 * i1 * i1 * i1; float all = dot(w0 + w1, vec4(1.0));
  for (int i = 0; i < ${MOST}; i++) {
    vec3 d = uBalls[i].xyz - p; if (i == own || uBalls[i].w < 0.5 || dot(d.xz, d.xz) > 0.09) continue; float d2 = dot(d, d), sin2 = min(1.0, BALL_R * BALL_R / d2);
    left.y *= 1.0 - 0.97 * clamp(dot(n, d) * inversesqrt(d2) * 0.5 + 0.5, 0.0, 1.0) * sin2;
    if (d.y < -0.4 * BALL_R) continue; vec4 m = d.x * lx + d.y * h, t0 = (m + d.z * z0) * i0, t1 = (m + d.z * z1) * i1, s0 = max(vec4(1e-5), SOFT * t0 * i0), s1 = max(vec4(1e-5), SOFT * t1 * i1);
    vec4 g0 = (1.0 - smoothstep(BALL_R - s0, BALL_R + s0, sqrt(max(vec4(0.0), d2 - t0 * t0)))) * step(0.0, t0), g1 = (1.0 - smoothstep(BALL_R - s1, BALL_R + s1, sqrt(max(vec4(0.0), d2 - t1 * t1)))) * step(0.0, t1); left.x *= 1.0 - (dot(w0, g0) + dot(w1, g1)) / all;
  }
  return left;
}
// how bright the lamp is where a ray from p along r meets it; soft: how far (metres, at the lamp) the ray spreads
float lampSeen(vec3 p, vec3 r, float soft) {
  if (r.y < 1e-3) return 0.0; vec2 q = p.xz + r.xz * (LAMP_Y - p.y) / r.y; if (abs(q.x) > LAMP_AB.x + 3.0 * soft + 0.1 || abs(q.y) > LAMP_AB.y + 3.0 * soft + 0.1) return 0.0;
  const vec2 CELL = vec2(${f(CELL[0])}, ${f(CELL[1])}), PANEL = vec2(${f(LAMP.panel[0])}, ${f(LAMP.panel[1])}); vec2 u = abs(fract((q + LAMP_AB) / CELL) - 0.5) * CELL, e = smoothstep(vec2(-soft), vec2(soft), PANEL - u), inside = smoothstep(vec2(-soft), vec2(soft), LAMP_AB - abs(q));
  return mix(e.x * e.y * ${f(FILL)}, 1.0, smoothstep(0.10, 0.34, soft)) * inside.x * inside.y * ${f(LAMP.radiance)};
}`;

/* ---------- a standard surface under that lamp ---------- */
// The three lights with shadow maps are there for the launcher (its own surfaces, and its shadow): here only their shadows are asked, and the light comes from the rectangle.
const CHUNK = THREE.ShaderChunk.lights_fragment_begin, FROM = 'getSpotLightInfo( spotLight, geometryPosition, directLight );', TO = 'vSpotLightCoord[ i ] ) : 1.0;\n\t\t#endif\n\t\tRE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );', ASK = '? getShadow( spotShadowMap[ i ]';
if (CHUNK.split(FROM).length !== 2 || CHUNK.split(TO).length !== 2 || CHUNK.split(ASK).length !== 2) throw new Error('Snooker: three.js wrote its spotlights another way.');
const LIGHTS = CHUNK.replace(FROM, `${FROM} directLight.color = vec3( 1.0 ); directLight.visible = true;`).replace(TO, 'vSpotLightCoord[ i ] ) : 1.0;\n\t\t#endif\n\t\tlampThrough += directLight.color.r / float( NUM_SPOT_LIGHTS );').replace(ASK, '? lampShadow( spotShadowMap[ i ]');
// a shadow as soft as the lamp is large, without a pattern in it: a first look at nine places, and only where they do not agree (that is, near the launcher's shadow) eighteen more
const SHADOW = /* glsl */`
#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
#ifdef SHADOWMAP_TYPE_PCF
float lampShadow( sampler2DShadow map, vec2 size, float strength, float bias, float radius, vec4 at ) {
  at.xyz /= at.w; at.z += bias; if (at.x <= 0.0 || at.x >= 1.0 || at.y <= 0.0 || at.y >= 1.0 || at.z > 1.0) return 1.0; vec2 one = radius / size; float first = texture(map, at.xyz); for (int i = 0; i < 8; i++) { float a = float(i) * 0.78539816 + 0.6; first += texture(map, vec3(at.xy + vec2(cos(a), sin(a)) * one * (i % 2 == 0 ? 1.4 : 0.75), at.z)); }
  if (first < 0.01 || first > 8.99) return first / 9.0; float sum = 0.0; for (int i = 0; i < 18; i++) { float a = float(i) * 2.399963, r = sqrt((float(i) + 0.5) / 18.0) * 1.35; sum += texture(map, vec3(at.xy + vec2(cos(a), sin(a)) * r * radius / size, at.z)); } return sum / 18.0;
}
#else
#define lampShadow getShadow
#endif
#endif
`;
// head: more GLSL before main; color: after the colour is known (change diffuseColor.rgb); rough: after roughnessFactor; under: change lampLeft (the lamp's light), openLeft (all other), lampShine (the mirror); bend: change coatN, the way the polish faces; coat: 0 to 1, polish
export function lit(material, { radius, uniforms, head = '', color = '', rough = '', under = '', bend = '', balls = true, coat = 0, more = {}, uv = false }) {
  material.dithering = true;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms, more);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vAt, vFace;${uv ? ' varying vec2 vMap;' : ''}`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvAt = (modelMatrix * vec4(position, 1.0)).xyz; vFace = mat3(modelMatrix) * normal;${uv ? ' vMap = uv;' : ''}`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vAt, vFace;${uv ? ' varying vec2 vMap;' : ''}\n${LIGHT(radius)}\n${head}`).replace('#include <shadowmap_pars_fragment>', `#include <shadowmap_pars_fragment>\n${SHADOW}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\nvec3 face = normalize(vFace);\n${color}`).replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${rough}`)
      .replace('#include <lights_fragment_begin>', `float lampThrough = 0.0;\n${LIGHTS}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        vec3 seenN = transformNormalByInverseViewMatrix(normal, viewMatrix), seenV = normalize(cameraPosition - vAt); vec2 left = ${balls ? 'ballsLeave(vAt, seenN, -1)' : 'vec2(1.0)'}; float lampLeft = left.x * mix(1.0, lampThrough, float(NUM_SPOT_LIGHTS > 0)), openLeft = left.y, lampShine = 1.0, lampShare = lampOn(lampWay(vAt), seenN);
        ${under}
        reflectedLight.directDiffuse += material.diffuseContribution * LAMP_C * (lampShare * lampLeft * ${f(LAMP.radiance)});
        { vec3 r = reflect(-seenV, seenN); float way = (LAMP_Y - vAt.y) / max(r.y, 0.05), dull = material.roughness * material.roughness, edge = pow(1.0 - clamp(dot(seenN, seenV), 0.0, 1.0), 5.0); vec3 much = material.specularColorBlended + (1.0 - material.specularColorBlended) * edge * (1.0 - material.roughness);
          reflectedLight.directSpecular += LAMP_C * much${coat ? ` * ${f(1 - 0.72 * coat)}` : ''} * lampSeen(vAt, r, 0.02 + dull * way * 1.6) * lampShine * left.x;
          ${coat ? `vec3 coatN = seenN; ${bend}\n          r = reflect(-seenV, normalize(coatN)); way = (LAMP_Y - vAt.y) / max(r.y, 0.05); float bent = length(fwidth(coatN)), film = (0.042 + 0.75 * edge) * ${f(coat)}; reflectedLight.directSpecular += LAMP_C * uPolish * film / (1.0 + 5.0 * film) * lampSeen(vAt, r, (0.014 + bent) * way) * lampShine * left.x; reflectedLight.indirectSpecular += textureLod(uHouse, r, clamp(1.0 + log2(1.0 + 90.0 * bent), 0.0, 6.0)).rgb * film;` : ''} }
        reflectedLight.indirectDiffuse *= openLeft; reflectedLight.indirectSpecular *= openLeft;`);
  };
  material.customProgramCacheKey = () => `snooker ${head.length} ${color.length} ${rough.length} ${under.length} ${bend.length} ${balls} ${coat} ${uv}`; return material;
}
