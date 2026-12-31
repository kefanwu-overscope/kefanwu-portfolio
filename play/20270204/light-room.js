// The light of a place that stands still, worked out once when the game is opened and kept: used by every game that wants it (tools/studio-play-20270119/light-room.md).
//   film(renderer, exposure)     one film curve for all: white stays white, the dark keeps its drawing, colours do not turn. Its slot in three.js is one that nobody else uses,
//                                so a hall with another curve can be alive beside it.
//   createLightRoom({ ... })     1. a sun picture of the whole place (one look from the sun at everything that stands still), 2. a coarse grid of light through the whole room: what
//                                comes from every side there, sky and what the lit things throw on, with their colour. patch(shader) hands both to a material: shadows, dark corners,
//                                a red wall that warms the white one beside it. Moving things use the same grid, so they grow dark under a roof by themselves.
//   surface(renderer, own)       one small repeating picture, drawn here (nothing is fetched): grain, blotches, runs and scratches, from which the games layer paint, stone, rubber, cloth.
import * as THREE from 'three';

/* ---------- the film: light-film.js ---------- */
export { film, filmed } from './light-film.js';

/* ---------- helpers ---------- */
const FULL = 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }', WIDE = 'out vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const HASH = `float h21(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }`;
// Runs a job with the renderer in a known state and puts everything back.
export function apart(renderer, job) {
  const was = { target: renderer.getRenderTarget(), tone: renderer.toneMapping, auto: renderer.shadowMap.autoUpdate, clear: renderer.autoClear, color: renderer.getClearColor(new THREE.Color()), alpha: renderer.getClearAlpha() }, flat = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), room = new THREE.Scene(), eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); flat.frustumCulled = false; room.add(flat);
  renderer.toneMapping = THREE.NoToneMapping; renderer.shadowMap.autoUpdate = false; renderer.autoClear = true; renderer.setClearColor(0, 0);
  const pass = (material, target) => { flat.material = material; renderer.setRenderTarget(target); renderer.render(room, eye); };
  try { return job(pass); } finally { flat.geometry.dispose(); renderer.setRenderTarget(was.target); renderer.toneMapping = was.tone; renderer.shadowMap.autoUpdate = was.auto; renderer.autoClear = was.clear; renderer.setClearColor(was.color, was.alpha); }
}
export const quiet = (options) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, ...options });
// Even ways over the whole ball.
const ways = (n) => Array.from({ length: n }, (_, k) => { const y = 1 - 2 * (k + 0.5) / n, r = Math.sqrt(1 - y * y), a = 2.399963 * k; return new THREE.Vector3(r * Math.cos(a), y, r * Math.sin(a)); });

// The light of an environment (what PMREMGenerator makes) in some directions, as numbers.
function skyOf(renderer, environment, list, pass) {
  const h = environment.image?.height || 1024, most = Math.log2(h) - 2, target = new THREE.WebGLRenderTarget(list.length, 1, { depthBuffer: false }), bytes = new Uint8Array(4 * list.length);
  const m = quiet({ uniforms: { uSky: { value: environment }, uWays: { value: list } }, vertexShader: FULL, fragmentShader: `#define ENVMAP_TYPE_CUBE_UV\n#define CUBEUV_TEXEL_WIDTH ${1 / (3 * Math.max(2 ** most, 112))}\n#define CUBEUV_TEXEL_HEIGHT ${1 / h}\n#define CUBEUV_MAX_MIP ${most.toFixed(1)}\n#include <common>\n#include <cube_uv_reflection_fragment>\nuniform sampler2D uSky; uniform vec3 uWays[${list.length}]; out vec4 o; void main() { o = vec4(sqrt(clamp(textureCubeUV(uSky, uWays[int(gl_FragCoord.x)], 0.4).rgb / 16.0, 0.0, 1.0)), 1.0); }` });
  pass(m, target); renderer.readRenderTargetPixels(target, 0, 0, list.length, 1, bytes); m.dispose(); target.dispose(); return list.map((_, i) => [0, 1, 2].map((c) => 16 * (bytes[4 * i + c] / 255) ** 2));
}

/* ---------- the light of a place ---------- */
const RANGE = 6; // the brightest light the grid holds
const SUN = `
#ifndef LR_POOL
#define LR_POOL(p) 1.0
#endif
uniform highp sampler2DShadow lrSunMap; uniform mat4 lrSunWay; uniform vec4 lrSunPx; // px, half px, a bias, m of one px
float lrSun(vec3 p, vec3 n) { vec3 q = (lrSunWay * vec4(p + n * lrSunPx.w * 1.6, 1.0)).xyz * 0.5 + 0.5; if (any(lessThan(q, vec3(0.0))) || any(greaterThan(q, vec3(1.0)))) return 1.0; q.z -= lrSunPx.z; vec2 e = lrSunPx.xx * 0.9;

#ifdef LR_SOFT
	float f = 0.25 * (texture(lrSunMap, vec3(q.xy + e * LR_SOFT * vec2(-0.6, -0.9), q.z)) + texture(lrSunMap, vec3(q.xy + e * LR_SOFT * vec2(0.9, -0.6), q.z)) + texture(lrSunMap, vec3(q.xy + e * LR_SOFT * vec2(0.6, 0.9), q.z)) + texture(lrSunMap, vec3(q.xy + e * LR_SOFT * vec2(-0.9, 0.6), q.z))); if (f <= 0.0 || f >= 1.0) return LR_POOL(p) * f; // (four looks round it say the same: most of the picture is done here)
	float s = 0.0; for (int i = 0; i < 10; i++) { float r = sqrt((float(i) + 0.5) / 10.0) * LR_SOFT, a = 2.399963 * float(i); s += texture(lrSunMap, vec3(q.xy + lrSunPx.x * r * vec2(cos(a), sin(a)), q.z)); } return LR_POOL(p) * s / 10.0;
#else
	return LR_POOL(p) * 0.25 * (texture(lrSunMap, vec3(q.xy + e * vec2(-0.6, -0.9), q.z)) + texture(lrSunMap, vec3(q.xy + e * vec2(0.9, -0.6), q.z)) + texture(lrSunMap, vec3(q.xy + e * vec2(0.6, 0.9), q.z)) + texture(lrSunMap, vec3(q.xy + e * vec2(-0.9, 0.6), q.z)));
#endif
}`;
export const LIGHT = `${SUN} uniform highp sampler3D lrR, lrG, lrB; uniform vec3 lrFrom, lrOver, lrStep; uniform vec4 lrSkyR, lrSkyG, lrSkyB;
float lrOne(vec4 t, vec4 n) { float a = t.x * t.x * ${RANGE.toFixed(1)}; return a * max(0.12, 1.0 + 2.0 * dot(t.yzw * 2.0 - 1.0, n.yzw)); }
// what comes from the half ball round n (times PI: irradiance); in_: 1 inside the room, 0 outside it
// what is there is kept: lrSame asks it for another direction without reading it again
vec4 lrHereR, lrHereG, lrHereB; vec3 lrSame(vec3 n) { vec4 w = vec4(1.0, n); return vec3(lrOne(lrHereR, w), lrOne(lrHereG, w), lrOne(lrHereB, w)); }
vec3 lrLight(vec3 p, vec3 n, out float in_) { vec3 u = (p + n * lrStep * 0.75 - lrFrom) * lrOver, e = min(u, 1.0 - u); in_ = smoothstep(0.0, 0.03, min(e.x, e.z)) * step(-0.2, e.y); u = clamp(u.xzy, 0.0, 1.0); lrHereR = texture(lrR, u); lrHereG = texture(lrG, u); lrHereB = texture(lrB, u); return lrSame(n); }
vec3 lrSky(vec3 n) { vec4 w = vec4(1.0, n * 0.6667); return max(vec3(dot(lrSkyR, w), dot(lrSkyG, w), dot(lrSkyB, w)), vec3(1e-3)); }`;

// box: [min, max] of what is lit (THREE.Vector3). sun: { way, color: linear [r, g, b] of the directional light x its intensity }. environment and strength: the scene's own.
// things: [{ mesh, albedo, glow, sheet, material }]: what stands still. albedo: linear [r, g, b], else the mesh's own colours; sheet: a surface without an inside; material: throws its own shadow
// (cut-out leaves), it is given only to the sun's picture. solid: false: seen by the sun only; thin: the share of light that goes through (leaves).  cell: the width of the grid's cells, m.  sharp: pixels of the sun's picture.
export function createLightRoom({ renderer, own, box, sun, environment, strength = 1, things, cell = 2.5, tall = cell, sharp = 4096, rays = 96, layers = 8, wide = 512, tint = '', ambient = 0.5, calm = 0.72, pool = '', soft = 0, again = null }) { // pool: how strong the lamp is at p, a line of GLSL (pools of light on a table); soft: ten looks at the sun's picture instead of four, so many pixels wide; again: a room made before; whatever wears that one now shows this one
  const [lo, hi] = box, size = hi.clone().sub(lo), nx = Math.max(2, Math.ceil(size.x / cell)), nz = Math.max(2, Math.ceil(size.z / cell)), ny = Math.max(2, Math.min(Math.floor(4096 / nz), Math.ceil(size.y / tall))), step = new THREE.Vector3(size.x / nx, size.y / ny, size.z / nz);
  const POOL = `${pool ? `#define LR_POOL(p) (${pool})\n` : ''}${soft ? `#define LR_SOFT ${soft.toFixed(2)}\n` : ''}`, light = sun.color.map((v) => v / Math.PI), to = sun.way.clone().normalize(), at = new THREE.Vector3(), camera = new THREE.OrthographicCamera(), scene = new THREE.Scene(), group = new THREE.Group(), made = []; scene.add(group);
  const look = (d, pad = 0) => { // the whole box, seen from the way d
    camera.up.set(0, 1, 0); if (Math.abs(d.y) > 0.98) camera.up.set(0, 0, 1); camera.position.set(0, 0, 0); camera.lookAt(-d.x, -d.y, -d.z); camera.updateMatrixWorld(); const back = camera.matrixWorld.clone().invert(), a = new THREE.Vector3(1e9, 1e9, 1e9), b = a.clone().negate();
    for (let i = 0; i < 8; i++) { at.set(i & 1 ? hi.x : lo.x, i & 2 ? hi.y : lo.y, i & 4 ? hi.z : lo.z).applyMatrix4(back); a.min(at); b.max(at); } Object.assign(camera, { left: a.x - pad, right: b.x + pad, bottom: a.y - pad, top: b.y + pad, near: -b.z - 40 * cell, far: -a.z + 2 * cell }); camera.updateProjectionMatrix(); return new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, back); };
  const depth = (w, h, compare) => { const d = new THREE.DepthTexture(w, h, compare ? THREE.UnsignedShortType : THREE.UnsignedIntType); d.minFilter = d.magFilter = compare ? THREE.LinearFilter : THREE.NearestFilter; if (compare) d.compareFunction = THREE.LessEqualCompare; return d; };
  // the sun's picture
  const sunMap = depth(sharp, sharp, true), sunTarget = new THREE.WebGLRenderTarget(sharp, sharp, { depthTexture: sunMap, format: THREE.RedFormat }), sunWay = new THREE.Matrix4();
  const shared = { lrSunMap: { value: sunMap }, lrSunWay: { value: sunWay }, lrSunPx: { value: new THREE.Vector4() }, lrFrom: { value: lo.clone() }, lrOver: { value: new THREE.Vector3(1 / size.x, 1 / size.y, 1 / size.z) }, lrStep: { value: step }, lrR: { value: null }, lrG: { value: null }, lrB: { value: null }, lrSkyR: { value: new THREE.Vector4() }, lrSkyG: { value: new THREE.Vector4() }, lrSkyB: { value: new THREE.Vector4() }, lrWay: { value: to } };
  const seen = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, uniforms: { ...shared, uWay: { value: new THREE.Vector3() }, uBefore: { value: null }, uFirst: { value: 1 }, uSize: { value: wide }, uAlbedo: { value: new THREE.Vector4() }, uGlow: { value: 0 }, uSheet: { value: 0 }, uThin: { value: 0 }, uLight: { value: new THREE.Vector3(...light) }, uAmbient: { value: new THREE.Vector3() } },
    vertexShader: `out vec3 vN, vAt, vC; ${tint ? 'in float aKind; out float vKind;' : ''} in vec3 color; uniform vec4 uAlbedo;
void main() { mat4 m = modelMatrix;
#ifdef USE_INSTANCING
	m = m * instanceMatrix;
#endif
	vec4 w = m * vec4(position, 1.0); vAt = w.xyz; vN = mat3(m) * normal; vC = uAlbedo.a > 0.5 ? uAlbedo.rgb : color;
#ifdef USE_INSTANCING_COLOR
	vC *= instanceColor.rgb;
#endif
	${tint ? 'vKind = aKind;' : ''} gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `${POOL}precision highp float; precision highp sampler2DShadow; in vec3 vN, vAt, vC; ${tint ? 'in float vKind;' : ''} layout(location = 0) out vec4 o; uniform vec3 uWay, uLight, uAmbient, lrWay; uniform sampler2D uBefore; uniform float uFirst, uSize, uGlow, uSheet, uThin; ${SUN} ${HASH}
void main() { if (uThin > 0.0 && h21(gl_FragCoord.xy + 37.0 * uWay.xz) < uThin) discard; if (uFirst < 0.5 && gl_FragCoord.z <= texelFetch(uBefore, ivec2(gl_FragCoord.xy), 0).r + 2e-6) discard; vec3 n = normalize(vN); float side = dot(n, uWay); vec3 m = side > 0.0 ? -n : n, c = vC; float glow = uGlow; ${tint} // m: the side that looks at whoever sees it
	vec3 l = uLight * max(dot(m, lrWay), 0.0) * lrSun(vAt, m) + uAmbient * (0.62 + 0.38 * m.y); o = vec4(c * l + c * glow, side > 0.0 && uSheet < 0.5 ? 1.0 : 0.0); }` });
  for (const one of things) { const from = one.mesh, mesh = from.isInstancedMesh ? new THREE.InstancedMesh(from.geometry, seen, from.count) : new THREE.Mesh(from.geometry, seen); if (from.isInstancedMesh) { mesh.instanceMatrix = from.instanceMatrix; mesh.instanceColor = from.instanceColor; } from.updateMatrixWorld?.(); mesh.matrixAutoUpdate = false; mesh.matrix.copy(from.matrixWorld); mesh.matrixWorldNeedsUpdate = true; mesh.frustumCulled = false; group.add(mesh); made.push({ one, mesh });
    mesh.onBeforeRender = () => { const u = seen.uniforms; if (mesh.material !== seen) return; one.albedo ? u.uAlbedo.value.set(...one.albedo, 1) : u.uAlbedo.value.set(0, 0, 0, 0); u.uGlow.value = one.glow || 0; u.uSheet.value = one.sheet ? 1 : 0; u.uThin.value = one.thin || 0; seen.uniformsNeedUpdate = true; }; }
  const began = performance.now(), cost = {};
  apart(renderer, (pass) => {
    { sunWay.copy(look(to, 2 * cell)); const m = (camera.right - camera.left) / sharp, m2 = (camera.top - camera.bottom) / sharp; shared.lrSunPx.value.set(1 / sharp, 0.5 / sharp, 1.2 * Math.max(m, m2) / (camera.far - camera.near), Math.max(m, m2)); cost.sun = Math.max(m, m2);
      const plain = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false }); for (const { one, mesh } of made) { mesh.material = one.material || plain; mesh.visible = one.shadow !== false; } renderer.setRenderTarget(sunTarget); renderer.render(scene, camera); for (const { one, mesh } of made) { mesh.material = seen; mesh.visible = one.solid !== false; } plain.dispose(); sunTarget.depthTexture = null; own(sunMap); }
    // what every cell sees
    const list = ways(rays), sky = skyOf(renderer, environment, list, pass).map((c) => { const grey = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; return c.map((v) => strength * (grey + (v - grey) * calm)); }), mean = [0, 1, 2].map((c) => sky.reduce((a, s, i) => a + (list[i].y > 0 ? s[c] : 0), 0) / (rays / 2)); seen.uniforms.uAmbient.value.set(...mean).multiplyScalar(ambient);
    ['lrSkyR', 'lrSkyG', 'lrSkyB'].forEach((name, c) => { const v = shared[name].value.set(0, 0, 0, 0); list.forEach((d, i) => { const s = sky[i][c] / rays; v.x += s; v.y += 3 * s * d.x; v.z += 3 * s * d.y; v.w += 3 * s * d.z; }); });
    const layer = [0, 1].map(() => new THREE.WebGLRenderTarget(wide, wide, { type: THREE.HalfFloatType, magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter, depthTexture: depth(wide, wide) })), make = (count, type = THREE.HalfFloatType) => new THREE.WebGLRenderTarget(nx, nz * ny, { count, type, depthBuffer: false, magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter }), eye = make(1), sum = [make(4), make(4)];
    const CELL = `precision highp float; precision highp int; const ivec3 N = ivec3(${nx}, ${ny}, ${nz}); uniform vec3 lrFrom, lrStep; ivec3 cell() { ivec2 g = ivec2(gl_FragCoord.xy); return ivec3(g.x, g.y / N.z, g.y % N.z); }`;
    const gather = quiet({ uniforms: { ...shared, uTo: { value: new THREE.Matrix4() }, uDepth: { value: null }, uColor: { value: null }, uFirst: { value: 1 }, uSky: { value: new THREE.Vector3() } }, vertexShader: FULL, fragmentShader: `${CELL} uniform mat4 uTo; uniform sampler2D uDepth, uColor; uniform float uFirst; uniform vec3 uSky; layout(location = 0) out vec4 o;
void main() { vec3 p = lrFrom + (vec3(cell()) + 0.5) * lrStep, q = (uTo * vec4(p, 1.0)).xyz * 0.5 + 0.5; if (texture(uDepth, q.xy).r < q.z) o = texture(uColor, q.xy); else if (uFirst > 0.5) o = vec4(uSky, 0.0); else discard; }` });
    const add = quiet({ uniforms: { uSeen: { value: eye.texture }, uD: { value: new THREE.Vector3() }, uShare: { value: 1 / rays } }, vertexShader: FULL, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor, transparent: true, fragmentShader: `precision highp float; uniform sampler2D uSeen; uniform vec3 uD; uniform float uShare; layout(location = 0) out vec4 r; layout(location = 1) out vec4 g; layout(location = 2) out vec4 b; layout(location = 3) out vec4 k;
void main() { vec4 s = texelFetch(uSeen, ivec2(gl_FragCoord.xy), 0); float out_ = 1.0 - s.a; vec4 w = uShare * out_ * vec4(1.0, 3.0 * uD); r = s.r * w; g = s.g * w; b = s.b * w; k = vec4(uShare * s.a, 0.0, 0.0, 1.0); }` });
    renderer.setRenderTarget(sum[0]); renderer.clear();
    list.forEach((d, i) => { gather.uniforms.uTo.value.copy(look(d)); gather.uniforms.uSky.value.set(...sky[i]); seen.uniforms.uWay.value.copy(d); add.uniforms.uD.value.copy(d);
      for (let k = 0; k < layers; k++) { const now = layer[k % 2]; seen.uniforms.uFirst.value = k ? 0 : 1; seen.uniforms.uBefore.value = layer[(k + 1) % 2].depthTexture; renderer.autoClear = true; renderer.setRenderTarget(now); renderer.render(scene, camera); renderer.autoClear = false; gather.uniforms.uDepth.value = now.depthTexture; gather.uniforms.uColor.value = now.texture; gather.uniforms.uFirst.value = k ? 0 : 1; pass(gather, eye); }
      pass(add, sum[0]); });
    // cells inside something solid take the light of their neighbours, so that nothing dark leaks through a wall
    renderer.autoClear = true; const spread = quiet({ uniforms: { ...shared, uA: { value: null }, uB: { value: null }, uC: { value: null }, uK: { value: null } }, vertexShader: FULL, fragmentShader: `${CELL} uniform sampler2D uA, uB, uC, uK; layout(location = 0) out vec4 r; layout(location = 1) out vec4 g; layout(location = 2) out vec4 b; layout(location = 3) out vec4 k; const float LIMIT = 0.22;
void main() { ivec3 c = cell(); ivec2 at = ivec2(gl_FragCoord.xy); float in_ = texelFetch(uK, at, 0).r; if (in_ < LIMIT) { float w = 1.0 / max(1.0 - in_, 0.5); r = texelFetch(uA, at, 0) * w; g = texelFetch(uB, at, 0) * w; b = texelFetch(uC, at, 0) * w; k = vec4(0.0); return; }
	vec4 sr = vec4(0.0), sg = vec4(0.0), sb = vec4(0.0); float n = 0.0; for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) { ivec3 q = c + ivec3(x, y, z); if (any(lessThan(q, ivec3(0))) || any(greaterThanEqual(q, N))) continue; ivec2 e = ivec2(q.x, q.y * N.z + q.z); float v = texelFetch(uK, e, 0).r; if (v < LIMIT) { float w = 1.0 / (float(x * x + y * y + z * z) + 0.3) / max(1.0 - v, 0.5); sr += w * texelFetch(uA, e, 0); sg += w * texelFetch(uB, e, 0); sb += w * texelFetch(uC, e, 0); n += 1.0 / (float(x * x + y * y + z * z) + 0.3); } }
	if (n > 0.0) { r = sr / n; g = sg / n; b = sb / n; k = vec4(0.0); } else { r = texelFetch(uA, at, 0); g = texelFetch(uB, at, 0); b = texelFetch(uC, at, 0); k = vec4(in_); } }` });
    const PASSES = 3; for (let i = 0; i < PASSES; i++) { const [a, b] = [sum[i % 2], sum[(i + 1) % 2]]; ['uA', 'uB', 'uC', 'uK'].forEach((name, j) => { spread.uniforms[name].value = a.textures[j]; }); pass(spread, b); }
    const last = sum[PASSES % 2], pack = quiet({ uniforms: { uA: { value: null } }, vertexShader: FULL, fragmentShader: `precision highp float; uniform sampler2D uA; layout(location = 0) out vec4 o; void main() { vec4 v = texelFetch(uA, ivec2(gl_FragCoord.xy), 0); o = vec4(sqrt(clamp(v.x / ${RANGE.toFixed(1)}, 0.0, 1.0)), clamp(v.yzw / max(3.0 * v.x, 1e-4), -1.0, 1.0) * 0.5 + 0.5); }` }), bytes = make(1, THREE.UnsignedByteType);
    ['lrR', 'lrG', 'lrB'].forEach((name, c) => { pack.uniforms.uA.value = last.textures[c]; pass(pack, bytes); const data = new Uint8Array(4 * nx * ny * nz); renderer.readRenderTargetPixels(bytes, 0, 0, nx, nz * ny, data); const map = own(new THREE.Data3DTexture(data, nx, nz, ny)); map.minFilter = map.magFilter = THREE.LinearFilter; map.unpackAlignment = 4; map.needsUpdate = true; shared[name].value = map; });
    for (const one of [...layer.flatMap((l) => [l.depthTexture, l]), eye, ...sum, bytes, gather, add, spread, pack]) one.dispose();
  });
  seen.dispose(); sunTarget.dispose(); cost.ms = Math.round(performance.now() - began); cost.cells = [nx, ny, nz]; cost.bytes = 12 * nx * ny * nz + 2 * sharp * sharp;
  if (again) { for (const name in shared) again.uniforms[name].value = shared[name].value; }
  const LUM = 'vec3(0.2126, 0.7152, 0.0722)', held = again ? again.uniforms : shared;
  return { uniforms: held, cost,
    // into a MeshStandardMaterial's shader (inside onBeforeCompile). mirrored: what it mirrors grows dark where the place is closed in that direction (under a bridge, beside a wall).
    // 'near' asks the light that has been read for its own place already (three reads fewer, for a large open floor); false does without (for large dull things).
    patch(shader, { mirrored = true } = {}) { Object.assign(shader.uniforms, held); const begin = THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight );\n\t\tif ( UNROLLED_LOOP_INDEX == 0 ) directLight.color *= lrShade;');
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\n${POOL}${LIGHT}`).replace('#include <lights_fragment_begin>', `vec3 lrAt = ( ( vec4( - vViewPosition, 1.0 ) - viewMatrix[ 3 ] ) * viewMatrix ).xyz, lrN = transformNormalByInverseViewMatrix( normal, viewMatrix ); float lrShade = lrSun( lrAt, lrN );\n${begin}`)
        .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>\n\t{ float in_; vec3 e = lrLight( lrAt, lrN, in_ ); iblIrradiance = mix( iblIrradiance, PI * e, in_ );${mirrored ? ` vec3 r = transformNormalByInverseViewMatrix( reflect( - geometryViewDir, normal ), viewMatrix ), s = ${mirrored === 'near' ? 'lrSame( r )' : 'lrLight( lrAt, r, in_ )'}; float open_ = min( 1.0, dot( s, ${LUM} ) / dot( lrSky( r ), ${LUM} ) ); open_ = max( mix( open_ * open_, open_, material.roughness ), 0.85 * ( 1.0 - min( 1.0, 4.0 * material.roughness ) ) ); radiance = mix( radiance, mix( s * 0.8, radiance, open_ ), in_ );` : ''} }`); },
    // the same for a material that is made already and has not been drawn yet
    wear(material, how) { const was = material.onBeforeCompile, key = material.customProgramCacheKey.call(material), self = this; material.onBeforeCompile = function (shader, r) { was.call(this, shader, r); self.patch(shader, how); }; material.customProgramCacheKey = () => `${key}|light-room-${how?.mirrored ?? true}`; } };
}

/* ---------- surfaces ---------- */
// One repeating picture, 512 px: r fine grain, g blotches, b runs (long along v), a scratches. grain(m) reads it at m (its own width = 1).
export function surface(renderer, own, size = 512, sharp = 8) { // (sharp: how well it is read at a slant; 4 is enough where the camera stands high)
  const target = own(new THREE.WebGLRenderTarget(size, size, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: sharp }));
  apart(renderer, (pass) => { const m = quiet({ vertexShader: WIDE, fragmentShader: `precision highp float; in vec2 vUv; out vec4 o; ${HASH}
float n2(vec2 p, vec2 every) { vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0); vec2 a = mod(i, every), b = mod(i + 1.0, every); return mix(mix(h21(a), h21(vec2(b.x, a.y)), f.x), mix(h21(vec2(a.x, b.y)), h21(b), f.x), f.y); }
float fb(vec2 p, vec2 every, int n) { float s = 0.0, a = 0.5, all = 0.0; for (int i = 0; i < n; i++) { s += a * n2(p * every + 0.0, every); all += a; every *= 2.0; a *= 0.55; } return s / all; }
float line(vec2 p, float k) { float best = 0.0; vec2 q = p * 5.0, i = floor(q); for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) { vec2 c = i + vec2(x, y), w = mod(c, 5.0); float a = 6.2831 * h21(w + k), l = 0.25 + 0.65 * h21(w + k + 3.0); vec2 d = q - c - vec2(h21(w + k + 5.0), h21(w + k + 7.0)), t = vec2(cos(a), sin(a)); float u = dot(d, t), v = dot(d, vec2(-t.y, t.x)) + 0.10 * u * u; best = max(best, smoothstep(l, 0.2 * l, abs(u)) * smoothstep(0.016, 0.004, abs(v)) * h21(w + k + 9.0)); } return best; }
void main() { vec2 p = vUv; float a = n2(p * 256.0, vec2(256.0)) * 0.5 + n2(p * 128.0, vec2(128.0)) * 0.3 + n2(p * 64.0, vec2(64.0)) * 0.2, g = fb(p, vec2(5.0), 6), b = fb(p, vec2(48.0, 3.0), 3) * 0.7 + 0.3 * fb(p, vec2(17.0, 2.0), 3), s = max(line(p, 1.0), line(p + 0.37, 21.0)); o = vec4(a, smoothstep(0.22, 0.78, g), smoothstep(0.25, 0.8, b), s); }` }); pass(m, target); m.dispose(); });
  return { texture: target.texture, uniforms: { lrGrain: { value: target.texture } }, glsl: `uniform sampler2D lrGrain; vec4 grain(vec2 m) { return texture2D(lrGrain, m); }
// a normal leant by a height h (m), worked out on the screen; far away it goes flat by itself
vec3 lean(vec3 n, vec3 p, float h, float face) { vec3 x = dFdx(p), y = dFdy(p); vec3 r1 = cross(y, n), r2 = cross(n, x); float d = dot(x, r1) * face; vec3 g = sign(d) * (dFdx(h) * r1 + dFdy(h) * r2); return normalize(abs(d) * n - g); }` };
}
