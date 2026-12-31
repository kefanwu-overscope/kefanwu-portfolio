// The project's own published parts, taken from the room's models (so a visitor who comes from the room has them already): the
// brake's V3 disc with its hub, pins, pads and caliper, for the car and for a small view that shows it glow; and the steering
// assembly, for a small view that turns with the hand wheel. How to use it: tools/studio-play-20270119/race-look.md
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { fetchProjectBuffer } from '../../studio-inspector-loader.js';
import { ROOM_EXHIBITS } from '../../experience-exhibits.js?v=guard-20270120';
import { createSurfaceMaterial } from './race-material.js';
import { MODEL as STEERING_MODEL, PARTS, RANGES, SHAFTS } from './race-steering-groups.js';
import { steeringShaftAngles } from '../../studio-steering-motion.js?v=page-integrated-20260930';
import { clamp } from './race-geometry.js';

const UNIT = 0.0680357; // metres to one unit of the brake model: its disc is 2.8 units and 190.5 mm across (7.5 in)
const DISC_MIDDLE = [0.0323, 1.4, 0.1114], DISC_AT = -0.015; // where the disc's middle lies in the model, and along the wheel's axle
async function load(url, options) { const buffer = await fetchProjectBuffer(new URL(url, new URL('../../', import.meta.url)), options); return new GLTFLoader().parseAsync(buffer, ''); }
const lookOf = (m) => [Math.pow(m.color.r, 1 / 2.2), Math.pow(m.color.g, 1 / 2.2), Math.pow(m.color.b, 1 / 2.2), m.roughness, m.metalness, m.clearcoat || 0];
// Several pieces of triangles as one geometry for the shared material: [{ geometry, from, to, look, heat(x, y, z), at(v), turn(n), flip }].
function join(pieces) {
  let n = 0; for (const p of pieces) n += 3 * (p.to - p.from); const index = new Uint32Array(n), P = [], N = [], C = [], S = [], H = [], v = new THREE.Vector3(); let w = 0;
  for (const p of pieces) { const g = p.geometry, I = g.index, seen = new Map(), A = g.attributes.position, B = g.attributes.normal; for (let t = p.from; t < p.to; t++) for (const c of p.flip ? [0, 2, 1] : [0, 1, 2]) { const k = I.getX(3 * t + c); let q = seen.get(k); if (q === undefined) { q = P.length / 3; seen.set(k, q); v.fromBufferAttribute(A, k); if (p.at) p.at(v); P.push(v.x, v.y, v.z); H.push(p.heat ? 255 * clamp(p.heat(v)) : 0); v.fromBufferAttribute(B, k); if (p.turn) p.turn(v); v.normalize(); N.push(v.x, v.y, v.z); C.push(...p.look.slice(0, 3).map((x) => 255 * clamp(x))); S.push(255 * p.look[3], 255 * p.look[4], 255 * p.look[5], 0); } index[w++] = q; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2).map((unused, k) => P[3 * (k >> 1) + 1 + (k & 1)]), 2)); g.setAttribute('aTint', new THREE.Uint8BufferAttribute(C, 3, true)); g.setAttribute('aLook', new THREE.Uint8BufferAttribute(S, 4, true)); g.setAttribute('aHeat', new THREE.Uint8BufferAttribute(H, 1, true)); g.setIndex(new THREE.BufferAttribute(index, 1)); g.computeBoundingBox(); g.computeBoundingSphere(); return g;
}

export async function loadBrakeParts(options) {
  const gltf = await load(ROOM_EXHIBITS.brakeSim.url, options), list = []; gltf.scene.updateMatrixWorld(true); gltf.scene.traverse((o) => { if (o.isMesh) list.push({ name: o.material.name, mesh: o }); });
  const turning = /iron|edge|hole|Hub|pin/i, hot = /iron|Waterjet|hole/i, dispose = () => { for (const { mesh } of list) { mesh.geometry.dispose(); mesh.material.dispose(); } };
  // kind: 'turning' or 'still'; left: for the car's left side (the published model is a right-hand wheel, seen from outside).
  // open: in the model's own place and handedness, for the small view.
  const geometry = (kind, left = false, open = false) => join(list.filter(({ name }) => turning.test(name) === (kind === 'turning')).map(({ name, mesh }) => ({ geometry: mesh.geometry, from: 0, to: mesh.geometry.index.count / 3, look: lookOf(mesh.material),
    at: (v) => { v.x = (v.x - DISC_MIDDLE[0]) * UNIT; v.y = (v.y - DISC_MIDDLE[1]) * UNIT; v.z = (v.z - DISC_MIDDLE[2]) * UNIT; if (open) return v; v.x += DISC_AT; v.z = -v.z; if (!left) v.x = -v.x; return v; }, turn: (v) => { if (open) return v; v.z = -v.z; if (!left) v.x = -v.x; return v; }, flip: !open && left,
    heat: hot.test(name) ? (v) => { const r = Math.hypot(v.y, v.z); return 0.16 + 0.84 * Math.pow(clamp((r - 0.036) / 0.030), 1.3) * (1 - 0.22 * clamp((r - 0.084) / 0.011)); } : kind === 'turning' ? () => 0.06 : null }))); return { geometry, dispose };
}

const PANEL = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false, uniforms: { uSize: { value: new THREE.Vector2(1, 1) }, uRound: { value: 14 }, uDark: { value: 0.72 }, uRim: { value: new THREE.Vector4(0, 0, 0, 0) }, uHalo: { value: new THREE.Color(0, 0, 0) } }, vertexShader: 'varying vec2 vQ; void main() { vQ = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'varying vec2 vQ; uniform vec2 uSize; uniform float uRound; uniform float uDark; uniform vec4 uRim; uniform vec3 uHalo; void main() { vec2 h = uSize * 0.5, d = abs(vQ) * h - h + uRound; float e = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - uRound; float inside = clamp(0.5 - e, 0.0, 1.0), line = clamp(1.0 - abs(e + 0.75), 0.0, 1.0); vec3 c = mix(vec3(0.115, 0.122, 0.138), vec3(0.040, 0.043, 0.050), clamp(length(vQ - vec2(0.0, 0.15)) * 0.85, 0.0, 1.0)); float o = length((vQ - vec2(-0.11, 0.0)) * vec2(1.10, 1.0)); c = mix(c, c * 0.35, step(0.001, uHalo.r) * (1.0 - smoothstep(0.55, 0.78, o))); c += uHalo * smoothstep(0.58, 0.80, o) * exp(-3.4 * max(o - 0.78, 0.0)); float lit = inside * (smoothstep(-5.0, -3.6, e) + 0.55 * exp(min(e, 0.0) * 0.075)) * uRim.a; gl_FragColor = vec4(mix(c + line * 0.09, uRim.rgb, clamp(lit, 0.0, 1.0)), max(inside * uDark + line * 0.10, clamp(lit, 0.0, 1.0) * inside)); }' });
// Puts a camera, looking against a direction, where a set of points just fills the picture.
function frame(camera, points, toward, aspect, fill = 0.88) {
  const dir = new THREE.Vector3(...toward).normalize(), mid = new THREE.Vector3(), right = new THREE.Vector3(0, 1, 0).cross(dir).normalize(), up = dir.clone().cross(right), tan = Math.tan(camera.fov * Math.PI / 360); for (const p of points) mid.addScaledVector(p, 1 / points.length); let far = 0; for (const p of points) far = Math.max(far, p.distanceTo(mid) * 3);
  for (let turn = 0; turn < 7; turn++) { let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; for (const p of points) { const q = p.clone().sub(mid), z = far - q.dot(dir), x = q.dot(right) / (z * tan * aspect), y = q.dot(up) / (z * tan); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } mid.addScaledVector(right, (x0 + x1) / 2 * far * tan * aspect).addScaledVector(up, (y0 + y1) / 2 * far * tan); far *= Math.max(x1 - x0, y1 - y0) / 2 / fill; }
  camera.position.copy(mid).addScaledVector(dir, far); camera.near = far * 0.1; camera.far = far * 4; camera.lookAt(mid);
}
const some = (meshes, every = 23) => { const out = []; for (const o of meshes) { const P = o.geometry.attributes.position; for (let k = 0; k < P.count; k += every) out.push(new THREE.Vector3().fromBufferAttribute(P, k)); } return out; };
// A small view drawn into a corner of the same canvas after the game's own picture. place: { x, y, width, height } in css pixels
// from the top left; round: the corner's radius; dark: how much of what is behind it is covered; rim: [r, g, b, a], a lit edge (screen colours).
function createInset(environment, setup) {
  const scene = new THREE.Scene(), back = new THREE.Scene(), camera = new THREE.PerspectiveCamera(28, 1, 0.01, 50), panel = PANEL.clone(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), panel), flat = new THREE.Camera(), size = new THREE.Vector2(), old = new THREE.Vector4(); quad.frustumCulled = false; back.add(quad); scene.environment = environment; scene.environmentIntensity = 1.5;
  const frame = setup(scene, camera, panel); return { scene, camera, ...frame,
    render(renderer, place, { round = 14, dark = 0.72, rim = [0, 0, 0, 0] } = {}) {
      renderer.getSize(size); const y = size.y - place.y - place.height, auto = renderer.autoClear, shadows = renderer.shadowMap.autoUpdate; renderer.getViewport(old); renderer.autoClear = false; renderer.shadowMap.autoUpdate = false; renderer.setViewport(place.x, y, place.width, place.height); renderer.setScissor(place.x, y, place.width, place.height); renderer.setScissorTest(true);
      panel.uniforms.uSize.value.set(place.width, place.height); panel.uniforms.uRound.value = round; panel.uniforms.uDark.value = dark; panel.uniforms.uRim.value.fromArray(rim); renderer.render(back, flat); renderer.clearDepth(); camera.aspect = place.width / place.height; frame.fit?.(camera.aspect); camera.updateProjectionMatrix(); renderer.render(scene, camera);
      renderer.setScissorTest(false); renderer.setViewport(old); renderer.autoClear = auto; renderer.shadowMap.autoUpdate = shadows; }, dispose() { quad.geometry.dispose(); panel.dispose(); frame.free?.(); scene.clear(); } };
}

// The disc with its caliper. set({ heat: 0 to 1, turn: radians, or turnBy: radians more }). Turn it at a pace the eye can follow (at
// most a turn and a half a second), not at the wheel's own.
export function createDiscInset({ brake, textures, environment }) {
  return createInset(environment, (scene, camera, panel) => {
    // Heat as iron shows it: the band the pads sweep is hottest, from there it falls to both edges; a colour for each place, from black over dull
    // red to orange, on a skin that turns dark and dull. The walls of the holes look into each other's shade and stay dark.
    const warm = { value: 0 }, material = createSurfaceMaterial(textures, { name: 'race-disc-view', extra: { key: 'heat-view', uniforms: { uWarm: warm }, vertexHead: 'attribute float aHeat; varying float vHeat; varying float vFace;', vertex: 'vHeat = aHeat; vFace = abs(normal.x);',
      head: `uniform float uWarm; varying float vHeat; varying float vFace; float hotHere;
vec3 iron(float t) { t = clamp(t, 0.0, 1.0); float r = 1.55 * pow(t, 1.7); return vec3(r, r * mix(0.012, 0.190, pow(t, 1.15)), r * 0.030 * t * t * t); }`,
      normal: ` { float rr = length(vPlace.yz), at = atan(vPlace.y, vPlace.z), ringed = texture2D(uNoise, vec2(rr * 21.0, at * 0.08)).a, patch_ = texture2D(uNoise, vec2(at * 0.11, rr * 2.0)).b;
	if (vHeat > 0.3) { diffuseColor.rgb *= 0.80 + 0.34 * ringed; roughnessFactor = clamp(roughnessFactor + 0.20 * (ringed - 0.5), 0.1, 1.0); }
	float off = (rr - 0.0790) / (rr < 0.0790 ? 0.0125 : 0.0150); hotHere = smoothstep(0.12, 0.80, vHeat) * (uWarm - 0.30 * (1.0 - exp(-off * off)) + 0.075 * (ringed - 0.5) + 0.10 * (patch_ - 0.5)) - 0.17;
	float skin = smoothstep(0.02, 0.22, uWarm - 0.14) * smoothstep(0.10, 0.60, vHeat); diffuseColor.rgb *= mix(vec3(1.0), vec3(0.150, 0.120, 0.105), skin); roughnessFactor = mix(roughnessFactor, 0.72, skin); }`,
      emissive: ' totalEmissiveRadiance += iron(hotHere / 0.83) * mix(0.10, 1.0, smoothstep(0.35, 0.85, vFace));' } });
    const turning = new THREE.Mesh(brake.geometry('turning', false, true), material), still = new THREE.Mesh(brake.geometry('still', false, true), material); scene.add(turning, still); const key = new THREE.DirectionalLight(0xfff0de, 2.6), rim = new THREE.DirectionalLight(0xdfe6f2, 1.2), ember = new THREE.PointLight(0xff4a14, 0, 0.6, 1.6); key.position.set(1.4, 1.5, 0.6); rim.position.set(0.3, 0.7, -1.6); ember.position.set(0.075, 0.0, 0.0); scene.add(key, rim, ember);
    camera.fov = 24; let turn = 0; const points = some([turning, still]);
    return { fit(aspect) { frame(camera, points, [0.86, 0.20, 0.46], aspect, 0.84); }, set({ heat = 0, turnBy = 0, turn: exact = null } = {}) { turn = exact ?? turn + turnBy; turning.rotation.x = -turn; warm.value = heat; panel.uniforms.uHalo.value.setRGB(0.42, 0.075, 0.010).multiplyScalar(Math.pow(clamp((heat - 0.26) / 0.74), 1.2)); ember.intensity = 0.045 * Math.pow(clamp((heat - 0.35) / 0.65), 2); }, free() { turning.geometry.dispose(); still.geometry.dispose(); material.dispose(); } };
  });
}

export async function loadSteeringParts(options) {
  const gltf = await load(STEERING_MODEL, options), meshes = new Map(); gltf.scene.updateMatrixWorld(true); gltf.scene.traverse((o) => { if (o.isMesh) { const at = gltf.parser.associations.get(o); meshes.set(`${at.nodes ?? at.meshes}.${at.primitives ?? 0}`, o); } }); const pieces = PARTS.map(() => []);
  for (const [m, p, ranges] of RANGES) { const mesh = meshes.get(`${m}.${p}`); if (!mesh || ranges.at(-1)[1] * 3 !== mesh.geometry.index.count) throw new Error('Race view: the steering model has changed; run steering-groups.mjs again.'); for (const [from, to, part] of ranges) pieces[part].push({ geometry: mesh.geometry, from, to, look: lookOf(mesh.material) }); }
  const parts = pieces.map(join); for (const o of meshes.values()) { o.geometry.dispose(); o.material.dispose(); } return { parts, dispose() { for (const g of parts) g.dispose(); } };
}
// The rack moves 4 in for a turn of the pinion (published), towards +X for a turn to the left, as in the site's own rig; 0.155575 units are an inch.
export const RACK_PER_RADIAN = 4 * 0.155575 / (2 * Math.PI);
// The steering assembly. set({ hand, out }): the hand wheel's angle and the angle that gets through to the lower shaft and the rack
// (radians, positive to the left; the same when out is left out). They differ while the free play is taken up.
export function createSteeringInset({ steering, textures, environment }) {
  return createInset(environment, (scene, camera) => {
    const material = createSurfaceMaterial(textures, { name: 'race-steering-view' }), bends = [0, 1].map((k) => SHAFTS[k].direction.reduce((s, v, c) => s + v * SHAFTS[k + 1].direction[c], 0)), groups = steering.parts.map((g) => { const o = new THREE.Mesh(g, material); o.matrixAutoUpdate = false; scene.add(o); return o; });
    const key = new THREE.DirectionalLight(0xfff0de, 1.7), rim = new THREE.DirectionalLight(0xbfd2ff, 2.6); key.position.set(-1, 4, -2); rim.position.set(-3, 1.5, 3); scene.add(key, rim); camera.fov = 26; scene.environmentIntensity = 1.7; const axis = new THREE.Vector3(), point = new THREE.Vector3(), M = new THREE.Matrix4();
    const turn = (o, k, angle) => { axis.fromArray(SHAFTS[k].direction).normalize(); point.fromArray(SHAFTS[k].point); o.matrix.makeRotationAxis(axis, angle).multiply(M.makeTranslation(-point.x, -point.y, -point.z)); o.matrix.premultiply(M.makeTranslation(point.x, point.y, point.z)); };
    const set = ({ hand = 0, out = hand } = {}) => { const limit = 1.45, a = clamp(hand, -limit, limit), b = clamp(out, -limit, limit), [wheel, middle] = steeringShaftAngles(a, bends), lower = steeringShaftAngles(b, bends)[2]; turn(groups[1], 0, wheel); turn(groups[2], 1, middle); turn(groups[3], 2, lower); groups[4].matrix.makeTranslation(RACK_PER_RADIAN * lower, 0, 0); }; set(); const points = some(groups);
    return { set, fit(aspect) { frame(camera, points, [-0.72, 0.40, -0.86], aspect, 0.90); }, free() { material.dispose(); } };
  });
}
