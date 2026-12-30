// The other cars of FULL THROTTLE (drive): five rivals and the ghost of the own best lap, all of them this site's race car once more.
// Their shape is the plain one that car-far.glb.gz carries for the shadow (15,700 triangles, wheels, wings, driver and all), so nothing more goes over the wire for it;
// further away they use shorter lists of triangles over the same points (drive-lists.mjs). All bodies are one drawing for each level, all wheels another.
// tools/studio-play-20270119/drive.md, "The scene"
import * as THREE from 'three';
import { fetchProjectBuffer } from '../../studio-inspector-loader.js';
import { CAR } from './drive-car.js';

const LISTS = new URL('../../assets/play/20270122/drive/car-lists.bin.gz', import.meta.url), WHEELS = [[0.635, 0.23, 0.77, 1], [-0.635, 0.23, 0.77, -1], [0.625, 0.23, -0.77, 1], [-0.625, 0.23, -0.77, -1]];
// Their colours (linear): the first is the car's, the second its stripe and the helmet's. Yellow is the visitor's in this game, so no rival wears it.
const lin = (hex) => new THREE.Color(hex); // (three.js turns a written colour into a linear one)
export const TEAMS = Object.freeze([
  { name: 'ACE', color: '#f4f6f8', paint: lin(0xe9edf0), second: lin(0x10161d) },
  { name: 'LATE', color: '#e2200f', paint: lin(0xd61a10), second: lin(0xf2f2f0) },
  { name: 'WALL', color: '#35b8f0', paint: lin(0x159ee0), second: lin(0xf2f2f0) },
  { name: 'SLIDE', color: '#ff6a1f', paint: lin(0xff5a08), second: lin(0x141a22) },
  { name: 'ROOKIE', color: '#72c92b', paint: lin(0x55b81a), second: lin(0xf2f2f0) },
]);
export const YOU = '#ffc51f';
// How far each spring is pressed when the car stands (m: front, front, rear, rear), worked out as the rules do; what a wheel is pushed up beyond that is what one sees it move.
const G = 9.81, STANDS = [1 - CAR.front / CAR.wheelbase, 1 - CAR.front / CAR.wheelbase, CAR.front / CAR.wheelbase, CAR.front / CAR.wheelbase].map((share) => (CAR.mass * G * share / 2 - CAR.hub * G) / CAR.spring);
export const pressed = (travel, k) => (travel[k] ? travel[k] - STANDS[k] : 0); // (before the first step of the rules nothing is pressed yet)

// What the car is made of, by the number its file gives each corner (the order of STUFF in race-car-real.js): colour (linear), roughness, metal, whose paint.
// Paint: 1 the car's colour, 2 the second one. The dark parts are lifted a little: a rival is seen from behind, away from the sun, for a second at a time.
const DARK = [0.030, 0.031, 0.034], STUFF = [
  [DARK, 0.36, 0, 1], [DARK, 0.34, 0, 2], [[0.034, 0.035, 0.038], 0.42, 0, 0], [DARK, 0.46, 0, 0], [[0.032, 0.033, 0.036], 0.40, 0, 0], [[0.036, 0.037, 0.040], 0.46, 0, 0], [DARK, 0.36, 0, 1], [[0.020, 0.020, 0.022], 0.5, 0, 0],
  [[0.024, 0.024, 0.026], 0.56, 0, 0], [[0.013, 0.013, 0.0132], 0.84, 0, 0], [[0.0105, 0.0105, 0.011], 0.6, 0, 0], [[0.10, 0.10, 0.105], 0.36, 0.5, 0], [[0.36, 0.365, 0.375], 0.42, 0.5, 0], [[0.40, 0.02, 0.02], 0.34, 0.8, 0], [[0.34, 0.34, 0.35], 0.36, 0.9, 0], [[0.42, 0.425, 0.43], 0.42, 0.9, 0],
  [[0.024, 0.024, 0.026], 0.5, 0, 0], [[0.03, 0.03, 0.032], 0.9, 0, 0], [[0.7, 0.71, 0.72], 0.24, 0, 2], [[0.012, 0.013, 0.016], 0.1, 0.2, 0], [[0.018, 0.018, 0.019], 0.78, 0, 0], [[0.55, 0.56, 0.57], 0.86, 0, 0], [[0.03, 0.031, 0.035], 0.86, 0, 0], [[0.3, 0.3, 0.3], 0.84, 0, 1],
  [[0.3, 0.3, 0.3], 0.66, 0, 1], [[0.028, 0.029, 0.032], 0.8, 0, 0], [[0.03, 0.031, 0.033], 0.4, 0, 0], [[0.5, 0.5, 0.51], 0.3, 0.9, 0], [[0.4, 0.405, 0.41], 0.46, 0.8, 0], [[0.36, 0.365, 0.375], 0.34, 0.9, 0], [[0.05, 0.05, 0.055], 0.36, 0.1, 0], [[0.026, 0.026, 0.028], 0.38, 0, 0],
  [[0.38, 0.38, 0.39], 0.32, 0.9, 0], [[0.042, 0.043, 0.047], 0.44, 0.2, 0], [[0.5, 0.16, 0.01], 0.22, 0, 0], [[0.46, 0.01, 0.01], 0.3, 0, 0], [[0.022, 0.022, 0.023], 0.92, 0, 0], [[0.56, 0.565, 0.575], 0.24, 0.9, 0], [[0.018, 0.018, 0.02], 0.92, 0, 0], [[0.16, 0.006, 0.005], 0.2, 0, 3],
];
const OPEN = [0.8, 1.7]; // m from the eye
const WING = (y, z) => y > 0.72 && z < -0.6; // the rear wing: painted, so that one knows from behind who it is

export async function loadCarLists(options) {
  const buffer = await fetchProjectBuffer(LISTS, options), head = new Uint32Array(buffer, 0, 1), n = head[0], table = new Uint32Array(buffer, 4, 2 * n), out = []; let at = 4 + 8 * n;
  for (let k = 0; k < n; k++) { const count = table[2 * k + 1] * 3; out.push(new Uint16Array(buffer, at, count)); at += 2 * count; }
  const [p0, p1, p2, p3, m4, m5, m6, m7, s4, s5, s6, s7] = out; return { phone: [p0, p1, p2, p3], mid: [m4, m5, m6, m7], small: [s4, s5, s6, s7] };
}
// The visitor's car on a phone: the same points, half the triangles, and a small shape for the shadow.
export const lighten = (shade, lists) => ({ far: shade.far.map((part, k) => ({ ...part, index: k < 4 ? lists.phone[k] : lists.mid[k - 4] })) });

// parts of the plain car -> one shape. list: [part, mirrored]
function shape(list) {
  const n = list.reduce((s, [p]) => s + p.index.length, 0), P = new Float32Array(3 * n), N = new Float32Array(3 * n), T = new Uint8Array(4 * n), S = new Uint8Array(4 * n), I = new Uint32Array(n); let v = 0, i = 0;
  for (const [p, mirrored] of list) { const h = mirrored ? -1 : 1, map = new Map();
    for (let q = 0; q < p.index.length; q += 3) for (const c of mirrored ? [0, 2, 1] : [0, 1, 2]) { const w = p.index[q + c]; let at = map.get(w); if (at === undefined) { at = v++; map.set(w, at); const x = p.position.getX(w) * p.scale, y = p.position.getY(w) * p.scale, z = p.position.getZ(w) * p.scale, kind = p.kind.getX(w), [color, rough, metal, whose] = STUFF[kind] || STUFF[3], wing = kind === 5 && WING(y, z) && list.length > 1; P.set([h * x, y, z], 3 * at); N.set([h * p.normal.getX(w), p.normal.getY(w), p.normal.getZ(w)], 3 * at); T.set([...color.map((u) => Math.round(255 * Math.sqrt(u))), p.kind.getY(w)], 4 * at); S.set([255 * rough, 255 * metal, 85 * (wing ? 1 : whose), 0], 4 * at); } I[i++] = at; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P.slice(0, 3 * v), 3)); g.setAttribute('normal', new THREE.BufferAttribute(N.slice(0, 3 * v), 3)); g.setAttribute('aTint', new THREE.BufferAttribute(T.slice(0, 4 * v), 4, true)); g.setAttribute('aSkin', new THREE.BufferAttribute(S.slice(0, 4 * v), 4, true)); g.setIndex(new THREE.BufferAttribute(v < 65536 ? Uint16Array.from(I) : I, 1)); return g;
}
const wheelsOnly = (parts, lists) => { const with_ = (k) => ({ ...parts[k], index: lists ? lists[k - 4] : parts[k].index }); return [with_(6), with_(7)].filter((p) => p.index.length).map((p) => [p, false]); };
const bodyOnly = (parts, lists) => { const with_ = (k) => ({ ...parts[k], index: lists ? lists[k - 4] : parts[k].index }); return [[with_(4), false], [with_(4), true], [with_(5), false]]; };

const HEAD_V = `
attribute vec4 aTint; attribute vec4 aSkin; attribute vec3 aPaint; attribute vec3 aSecond; attribute vec4 aState;
varying vec4 vTintR; varying vec4 vSkinR; varying vec3 vPaintR; varying vec4 vStateR;`;

// shade: what loadCarShade() gave. lists: loadCarLists(). sunAt(x, z): how much of the sun reaches a place (0 to 1), or nothing.
export function createField({ shade, lists, count = 5, simple = false, sunAt = null, teams = TEAMS }) {
  const parts = shade.far, owned = [], keep = (o) => { owned.push(o); return o; }, root = new THREE.Group(); root.name = 'drive-field';
  const levels = [{ body: keep(shape(bodyOnly(parts))), wheel: keep(shape(wheelsOnly(parts))), far: simple ? 10 : 24 }, { body: keep(shape(bodyOnly(parts, lists.mid))), wheel: keep(shape(wheelsOnly(parts, lists.mid))), far: simple ? 34 : 70 }, { body: keep(shape(bodyOnly(parts, lists.small))), wheel: keep(shape(wheelsOnly(parts, lists.small))), far: 1e9 }];
  const skin = keep(new THREE.MeshStandardMaterial({ name: 'drive-rival', roughness: 1, metalness: 1 }));
  // What of a rival comes within arm's reach of the eye behind one's own car opens like a fine screen (his wing would fill a third of the picture); the rest of him stays. nearer than open[0] m: nothing, from open[1] m: all of it.
  const open = { value: new THREE.Vector2() };
  skin.onBeforeCompile = (s) => {
    s.uniforms.uOpen = open;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>${HEAD_V}`).replace('#include <begin_vertex>', '#include <begin_vertex>\nvTintR = aTint; vSkinR = aSkin; vPaintR = aSkin.z > 0.5 && aSkin.z < 0.9 ? aSecond : aPaint; vStateR = aState;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vTintR; varying vec4 vSkinR; varying vec3 vPaintR; varying vec4 vStateR; float rivalLamp; uniform vec2 uOpen;')
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n{ float off = length(vViewPosition); if (off < uOpen.y && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) >= (off - uOpen.x) / (uOpen.y - uOpen.x)) discard; }')
      .replace('#include <color_fragment>', '#include <color_fragment>\n{ vec3 own = vTintR.rgb * vTintR.rgb; float whose = vSkinR.z; rivalLamp = step(0.9, whose); diffuseColor.rgb = whose > 0.2 && whose < 0.9 ? vPaintR : own; }')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(vSkinR.x, 0.08, 1.0);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vSkinR.y;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(3.2, 0.03, 0.012) * rivalLamp * (0.03 + vStateR.x);')
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectDiffuse *= mix(0.35, 1.0, vTintR.a); reflectedLight.indirectSpecular *= mix(0.25, 1.0, vTintR.a); reflectedLight.directDiffuse *= vStateR.y; reflectedLight.directSpecular *= vStateR.y;');
  }; skin.customProgramCacheKey = () => 'drive-rival';
  // one drawing for each level: bodies, and four wheels for each of them
  const set = (g, many) => { const geometry = keep(g.clone()); for (const [name, size] of [['aPaint', 3], ['aSecond', 3], ['aState', 4]]) { const a = new THREE.InstancedBufferAttribute(new Float32Array(many * size), size); a.setUsage(THREE.DynamicDrawUsage); geometry.setAttribute(name, a); } const m = keep(new THREE.InstancedMesh(geometry, skin, many)); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.count = 0; m.visible = false; root.add(m); return m; };
  for (const one of levels) { one.bodies = set(one.body, count); one.wheels = set(one.wheel, 4 * count); }
  const lamps = Array.from({ length: count }, () => ({ stop: 0, own: 1, sun: 1 })), frustum = new THREE.Frustum(), PV = new THREE.Matrix4(), ball = new THREE.Sphere(new THREE.Vector3(), 2.2), M = new THREE.Matrix4(), B = new THREE.Matrix4(), W = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), V = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1), XX = new THREE.Vector3(1, 0, 0), YY = new THREE.Vector3(0, 1, 0), T = new THREE.Quaternion(), ROUND = new THREE.Quaternion().setFromAxisAngle(YY, Math.PI);
  const write = (mesh, k, matrix, team, state) => { mesh.setMatrixAt(k, matrix); const { aPaint, aSecond, aState } = mesh.geometry.attributes; aPaint.setXYZ(k, team.paint.r, team.paint.g, team.paint.b); aSecond.setXYZ(k, team.second.r, team.second.g, team.second.b); aState.setXYZW(k, state.stop, state.sun, 0, 0); };

  // cars: [{ x, y, z, heading, pitch, roll (the plane under its tyres), wheels, heave, dive, lean (its body on the springs), travel: four, turned: four, stop, hidden }] in three.js axes, one for each team. sunny: the share of the sun the key light has now. whole: so many of them at most in every detail (the others as from 24 m: while the visitor's own car stands there in its near form).
  // chased: the eye flies behind one's own car, and may come into a rival's; from the seat and from the roadside he is always whole.
  function update(cars, camera, dt = 0, sunny = 1, whole = 9, chased = false) {
    open.value.set(chased ? OPEN[0] : 0, chased ? OPEN[1] : 0);
    camera.updateMatrixWorld(); frustum.setFromProjectionMatrix(PV.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); const n = [0, 0, 0], zoom = Math.tan(camera.fov * Math.PI / 360) / Math.tan(25 * Math.PI / 180);
    cars.forEach((car, k) => {
      const at = lamps[k], team = teams[k]; at.stop += ((car.stop || 0) - at.stop) * (dt > 0 ? 1 - Math.exp(-30 * dt) : 1);
      if (sunAt) { at.own += (0.06 + 0.94 * sunAt(car.x, car.z) - at.own) * (dt > 0 ? 1 - Math.exp(-16 * dt) : 1); at.sun = at.own / Math.max(0.06, sunny); }
      ball.center.set(car.x, car.y + 0.5, car.z); if (car.hidden || !frustum.intersectsSphere(ball)) return; const far = camera.position.distanceTo(ball.center) * zoom, l = Math.max(levels.findIndex((one) => far < one.far), n[0] >= whole ? 1 : 0), level = levels[l], i = n[l]++;
      M.makeRotationFromEuler(E.set(-car.pitch, car.heading, -car.roll, 'YXZ')).setPosition(car.x, car.y, car.z); B.makeRotationFromEuler(E.set(-car.dive, 0, -car.lean, 'YXZ')).setPosition(0, car.heave, 0).premultiply(M); write(level.bodies, i, B, team, at);
      WHEELS.forEach(([x, y, z, side], w) => { Q.setFromAxisAngle(XX, car.turned[w]); T.setFromAxisAngle(YY, w < 2 ? car.wheels : 0).multiply(Q); if (side < 0) T.multiply(ROUND); W.compose(V.set(x, y + car.heave + car.dive * z - car.lean * x + pressed(car.travel, w), z), T, ONE).premultiply(M); write(level.wheels, 4 * i + w, W, team, at); });
    });
    levels.forEach(({ bodies, wheels }, l) => { for (const [mesh, many] of [[bodies, n[l]], [wheels, 4 * n[l]]]) { mesh.count = many; mesh.visible = many > 0; if (many) { mesh.instanceMatrix.needsUpdate = true; for (const name of ['aPaint', 'aSecond', 'aState']) mesh.geometry.attributes[name].needsUpdate = true; } } });
  }

  // ---- the ghost: only light on the edges of the shape, and nothing behind them shows through twice
  const ghost = new THREE.Group(); ghost.visible = false; ghost.name = 'drive-ghost'; root.add(ghost); let glow = null, wheels = null;
  function makeGhost() {
    const first = keep(new THREE.MeshBasicMaterial({ colorWrite: false })), light = keep(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthFunc: THREE.LessEqualDepth, blending: THREE.AdditiveBlending, uniforms: { uSeen: { value: 0 }, uTime: { value: 0 } }, vertexShader: 'varying vec3 vN; varying vec3 vE; varying float vY; void main() { mat4 m = modelViewMatrix;\n#ifdef USE_INSTANCING\n m = m * instanceMatrix;\n#endif\n vec4 p = m * vec4(position, 1.0); vN = normalize(mat3(m) * normal); vE = -p.xyz; vY = position.z; gl_Position = projectionMatrix * p; }', fragmentShader: 'varying vec3 vN; varying vec3 vE; varying float vY; uniform float uSeen; uniform float uTime; void main() { float f = 1.0 - abs(dot(normalize(vN), normalize(vE))); float band = 0.75 + 0.25 * sin(vY * 9.0 - uTime * 5.0); vec3 c = mix(vec3(0.10, 0.52, 0.86), vec3(0.75, 0.95, 1.0), f); gl_FragColor = vec4(c * (0.16 + 1.15 * pow(f, 2.2)) * band * uSeen, 1.0); }' }));
    const mids = levels[1], solid = new THREE.Mesh(mids.body, first), body = new THREE.Mesh(mids.body, light); solid.renderOrder = 6; body.renderOrder = 7; wheels = [first, light].map((m, k) => { const o = keep(new THREE.InstancedMesh(mids.wheel, m, 4)); o.renderOrder = 6 + k; o.frustumCulled = false; return o; }); glow = light; solid.frustumCulled = body.frustumCulled = false; ghost.add(solid, body, ...wheels);
  }
  // at: { x, y, z, heading, pitch, roll, rolled, wheels } or null. near: how far it is from the own car: too close it would only hide the road
  function setGhost(at, near = 9, dt = 0) {
    ghost.visible = !!at; if (!at) return; if (!glow) makeGhost(); ghost.position.set(at.x, at.y, at.z); ghost.rotation.set(-at.pitch, at.heading, -at.roll, 'YXZ'); glow.uniforms.uSeen.value = 0.15 + 0.85 * THREE.MathUtils.smoothstep(near, 1.5, 6); glow.uniforms.uTime.value += dt;
    WHEELS.forEach(([x, y, z, side], w) => { E.set(at.rolled || 0, 0, 0); Q.setFromEuler(E); if (side < 0) { E.set(0, Math.PI, 0); Q.multiply(new THREE.Quaternion().setFromEuler(E)); } W.compose(V.set(x, y, z), Q, ONE); for (const o of wheels) o.setMatrixAt(w, W); }); for (const o of wheels) o.instanceMatrix.needsUpdate = true;
  }
  return { root, update, setGhost, prepareGhost() { if (!glow) makeGhost(); }, levels, dispose() { for (const o of owned) o.dispose(); root.removeFromParent(); } };
}
