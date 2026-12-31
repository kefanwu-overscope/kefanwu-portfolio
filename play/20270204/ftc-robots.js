// The four robots of LAST CONE STANDING. The visitor's is the project page's own model, thinned out (tools/studio-play-20270119/ftc-robot-pack.mjs), moved by the page's own kinematics:
// the claw reaches out on its rail, flips the cone into the ring, the lift carries the ring up, the ring turns it over the pole. The ally and the two rivals are plain robots of this game's own, of three
// other shapes, that work by the same kinematics, so that all four take and place at the same distances and times.
import * as THREE from 'three';
import { fetchProjectBuffer } from '../../studio-inspector-loader.js';
import { C, U, coneBase, cycle, joints, plus, rest, seat, transformOf, wait, wheelX, wheelY, wrist, ring, travel } from '../../project-model-tour-ftc-rig-20270102.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ROBOT } from './ftc-robot-file.js';
import { TIME, wanted } from './ftc-core.js';

const PI = Math.PI, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), turned = ([x, y, z], a) => [Math.cos(a) * x - Math.sin(a) * z, y, Math.sin(a) * x + Math.cos(a) * z];
export const WHEEL = 0.048, MM = 0.001;

// ---- what the arms do: the page's cycle, led by the rules' own clock ----
export function workOf(r) {
  const u = (t) => clamp(r.t / t), high = 1000 * (r.grab?.high ?? r.high ?? 0), far = r.grab?.far ?? r.far ?? 0.8; let m, phase = 0;
  if (r.grab) { r.high = r.grab.high; r.far = r.grab.far; }
  if (r.arm === 'reach' || r.arm === 'bring') { phase = r.arm === 'reach' ? 0.205 * u(TIME.reach) : 0.205 + 0.326 * u(TIME.bring); m = cycle(phase, high); m.rail *= clamp((far - 0.597) / 0.43, 0, 1.03); }
  else if (r.arm === 'loaded') { phase = 0.531; m = cycle(phase); }
  else if (r.arm === 'raise' || r.arm === 'up' || r.arm === 'turn') { phase = 0.537 + 0.15 * clamp(r.lift / Math.max(0.1, wanted(r) || r.lift)); m = cycle(phase); m.turn = r.turn * r.turn * (3 - 2 * r.turn); }
  else { phase = 1; m = { ...rest }; m.turn = wait + (1 - wait) * r.turn * r.turn * (3 - 2 * r.turn); }
  if (r.arm !== 'reach' && r.arm !== 'bring') m.lift = r.lift; const j = joints(m); let cone = null;
  if (r.cone) { if (r.arm === 'bring' && phase <= 0.478) cone = { p: j.end, a: m.roll }; else cone = { p: plus(j.deposit, turned([0, 0, -seat], PI * m.turn)), a: PI * (1 + m.turn) }; }
  return { m, j, cone };
}

// ---- the visitor's: the page's model ----
const TINTED = { onBeforeCompile(shader) { shader.vertexShader = `attribute vec3 look; varying vec3 vLook;\n${shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvLook = look;')}`;
  shader.fragmentShader = `varying vec3 vLook;\n${shader.fragmentShader.replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vLook.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vLook.y;')}`; } };
export function robotMaterial(options = {}) { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, ...options }); m.onBeforeCompile = TINTED.onBeforeCompile; m.customProgramCacheKey = () => 'ftc-robot'; return m; }
export async function loadRobot(ctx) {
  const raw = await fetchProjectBuffer(new URL(`../../${ROBOT[ctx.lowTier ? 'far' : 'near']}`, import.meta.url).href, { signal: ctx.signal }), buffer = raw.buffer ? raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength) : raw, bytes = new Uint8Array(buffer), length = new DataView(buffer).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(bytes.subarray(4, 4 + length))), base = 4 + length, parts = {};
  const read16 = (at, n) => { const out = new Uint16Array(n); let v = 0; for (let i = 0; i < n; i += 1) { v = (v + bytes[at + i] + 256 * bytes[at + n + i]) & 65535; out[i] = v; } return out; }, read8 = (at, n) => { const out = new Int8Array(n); let v = 0; for (let i = 0; i < n; i += 1) { v = (v + bytes[at + i]) & 255; out[i] = v > 127 ? v - 256 : v; } return out; };
  for (const c of head.chunks) {
    const n = c.corners, g = ctx.own(new THREE.BufferGeometry()), place = new Float32Array(3 * n), normal = new Int8Array(3 * n), color = new Float32Array(3 * n), look = new Float32Array(3 * n); let at = base + c.at;
    for (let k = 0; k < 3; k += 1, at += 2 * n) { const v = read16(at, n); for (let i = 0; i < n; i += 1) place[3 * i + k] = head.low[k] + head.size * v[i] / 65535; } for (let k = 0; k < 3; k += 1, at += n) { const v = read8(at, n); for (let i = 0; i < n; i += 1) normal[3 * i + k] = v[i]; }
    let i = 0; for (const [m, count] of c.ranges) { const [r, gr, b, rough, metal, shine] = head.materials[m]; for (const end = i + count; i < end; i += 1) { color.set([r, gr, b], 3 * i); look.set([rough, metal, shine], 3 * i); } }
    g.setAttribute('position', new THREE.BufferAttribute(place, 3)); g.setAttribute('normal', new THREE.BufferAttribute(normal, 3, true)); g.setAttribute('color', new THREE.BufferAttribute(color, 3)); g.setAttribute('look', new THREE.BufferAttribute(look, 3)); g.setIndex(new THREE.BufferAttribute(read16(at, c.count), 1)); parts[c.ride] = g;
    if (c.ride === 'cone0') parts.cone = { geometry: g, color: head.materials[c.ranges[0][0]] };
  }
  delete parts.cone0; parts.cone.geometry.deleteAttribute('color'); parts.cone.geometry.scale(1 / U, 1 / U, 1 / U); return parts; // (a cone in millimetres, its middle where the claw holds it)
}

// ---- the plain ones ----
const TONE = { white: [0.72, 0.73, 0.74], graphite: [0.055, 0.060, 0.070], dark: [0.022, 0.024, 0.028], alloy: [0.50, 0.52, 0.55], rubber: [0.020, 0.020, 0.022], red: [0.60, 0.018, 0.014], blue: [0.0, 0.115, 0.52], sky: [0.05, 0.36, 0.72], amber: [0.95, 0.46, 0.0] };
const LEAN = -PI / 6; // the lift leans back
// parts in millimetres of the robot's own axes (x to the claw, y left, z up): { box: [x, y, z] sizes, at, turn (round y, then z), color, rough, metal, bevel } or { rod: [radius, length], axis }
function shape(list) {
  const made = list.map(({ box, rod, hoop, axis = 'z', at = [0, 0, 0], lean = 0, yaw = 0, color = TONE.white, rough = 0.38, metal = 0, bevel = 5 }) => {
    let g = box ? new RoundedBoxGeometry(...box, 2, Math.min(bevel, 0.48 * Math.min(...box))) : rod ? new THREE.CylinderGeometry(rod[2] ?? rod[0], rod[0], rod[1], 18).rotateX(axis === 'z' ? PI / 2 : 0).rotateZ(axis === 'x' ? PI / 2 : 0) : new THREE.TorusGeometry(hoop[0], hoop[1], 10, 30); if (g.index) { const flat = g.toNonIndexed(); g.dispose(); g = flat; } g.deleteAttribute('uv');
    g.rotateY(lean).rotateZ(yaw).translate(...at); const n = g.attributes.position.count, tint = new Float32Array(3 * n), look = new Float32Array(3 * n); for (let i = 0; i < n; i += 1) { tint.set(color, 3 * i); look.set([rough, metal, 1], 3 * i); } g.setAttribute('color', new THREE.BufferAttribute(tint, 3)); g.setAttribute('look', new THREE.BufferAttribute(look, 3)); return g;
  }); const whole = mergeGeometries(made); for (const g of made) g.dispose(); return whole;
}
const post = (from, to, y, size, color, more = {}) => { const dx = to[0] - from[0], dz = to[1] - from[1]; return { box: [size[0], size[1], Math.hypot(dx, dz)], at: [(from[0] + to[0]) / 2, y, (from[1] + to[1]) / 2], lean: Math.atan2(dx, dz), color, ...more }; };
const alloy = { rough: 0.34, metal: 1 };
function plain(kind) {
  const team = kind === 0 ? TONE.red : TONE.blue, along = (s) => [wrist[0] - Math.sin(PI / 6) * s, wrist[2] + Math.cos(PI / 6) * s], g = {}, both = (make) => [-1, 1].flatMap(make);
  const chassis = [...both((s) => [{ box: [440, 14, 84], at: [22, s * 196, 74], color: kind === 1 ? TONE.graphite : TONE.alloy, ...(kind === 1 ? { rough: 0.5 } : alloy), bevel: 3 }, { box: [440, 12, 60], at: [22, s * 118, 74], color: TONE.alloy, ...alloy, bevel: 2 }]), { box: [30, 380, 60], at: [-190, 0, 74], color: TONE.alloy, ...alloy, bevel: 3 }, { box: [30, 380, 46], at: [214, 0, 68], color: TONE.alloy, ...alloy, bevel: 3 }, { box: [300, 230, 10], at: [20, 0, 44], color: TONE.dark, rough: 0.7 },
    { box: [150, 86, 46], at: [-80, 74, 108], color: TONE.dark, rough: 0.45, bevel: 7 }, { box: [96, 58, 26], at: [60, 92, 112], color: TONE.graphite, rough: 0.4, bevel: 5 }, { box: [40, 24, 8], at: [60, 92, 127], color: TONE.amber, rough: 0.5 }, ...both((s) => [{ rod: [18, 70], axis: 'y', at: [-147, s * 95, 48], color: TONE.dark, rough: 0.4 }, { rod: [18, 70], axis: 'y', at: [171, s * 95, 48], color: TONE.dark, rough: 0.4 }])];
  // the covers: three ways to look
  if (kind === 0) chassis.push(...both((s) => [{ box: [430, 6, 118], at: [22, s * 210, 138], color: TONE.white, rough: 0.32, bevel: 3 }, { box: [430, 8, 26], at: [22, s * 211, 176], color: team, rough: 0.3, bevel: 3 }, { box: [120, 70, 30], at: [170, s * 158, 178], color: TONE.white, rough: 0.32, bevel: 10 }]), { box: [70, 412, 100], at: [-202, 0, 150], color: TONE.white, rough: 0.32, bevel: 14 }, { box: [72, 414, 22], at: [-202, 0, 182], color: team, rough: 0.3, bevel: 8 });
  if (kind === 1) chassis.push(...both((s) => [{ box: [300, 8, 210], at: [-60, s * 208, 190], color: TONE.graphite, rough: 0.42, bevel: 3 }, { box: [306, 10, 12], at: [-60, s * 208, 298], color: team, rough: 0.28, bevel: 4 }, { box: [12, 10, 196], at: [92, s * 208, 196], color: team, rough: 0.28, bevel: 4 }, { box: [180, 8, 60], at: [170, s * 208, 128], color: team, rough: 0.3, bevel: 3 }]));
  if (kind === 2) chassis.push(...both((s) => [{ rod: [11, 452], axis: 'x', at: [22, s * 214, 150], color: TONE.sky, rough: 0.3 }, { rod: [9, 86], at: [-196, s * 214, 110], color: TONE.sky, rough: 0.3 }, { rod: [9, 86], at: [240, s * 214, 110], color: TONE.sky, rough: 0.3 }, { box: [150, 60, 92], at: [-140, s * 160, 158], color: TONE.white, rough: 0.3, bevel: 18 }, { box: [152, 20, 94], at: [-140, s * 160, 158], color: team, rough: 0.3, bevel: 8 }]), { rod: [11, 428], axis: 'y', at: [248, 0, 150], color: TONE.sky, rough: 0.3 }, { rod: [11, 428], axis: 'y', at: [-204, 0, 150], color: TONE.sky, rough: 0.3 });
  const wide = kind === 2 ? 58 : 74, [w1, w2] = [[-330, 60], [-300, 90]], tone = kind === 1 ? { color: TONE.graphite, rough: 0.4 } : { color: TONE.alloy, ...alloy };
  chassis.push(...both((s) => [post(along(w1[0]), along(w1[1]), C + s * wide, [30, 24], tone.color, { ...tone, bevel: 3 })]), { box: [26, 2 * wide, 26], at: [along(-318)[0], C, along(-318)[1]], lean: LEAN, ...tone, bevel: 3 }, post(along(-60), [150, 92], C + wide + 14, [16, 10], TONE.alloy, { ...alloy, bevel: 2 }), post(along(-60), [150, 92], C - wide - 14, [16, 10], TONE.alloy, { ...alloy, bevel: 2 }));
  g.body = shape(chassis);
  g.slide1 = shape([...both((s) => [post(along(-250), along(70), C + s * (wide - 19), [22, 12], TONE.alloy, { ...alloy, bevel: 2 })]), { box: [18, 2 * wide - 30, 18], at: [along(60)[0], C, along(60)[1]], lean: LEAN, color: team, rough: 0.35, bevel: 4 }]);
  g.slide2 = shape([...both((s) => [post(along(-190), along(14), C + s * (wide - 34), [18, 12], TONE.alloy, { ...alloy, bevel: 2 })]), { rod: [9, 2 * wide - 20], axis: 'y', at: [wrist[0], C, wrist[2]], color: TONE.dark, rough: 0.4 }, { box: [40, 26, 46], at: [wrist[0] + 14, C + wide - 24, wrist[2] - 6], color: TONE.dark, rough: 0.4, bevel: 6 }]);
  g.bucket = shape([...both((s) => [post([0, 0], [ring[0] * 0.72, ring[2]], s * 44, [16, 8], team, { rough: 0.34, bevel: 3 })]), { hoop: [50, 7], at: [ring[0], 0, ring[2]], color: team, rough: 0.34 }]);
  g.rail2 = shape([{ box: [360, 34, 34], at: [92, C, 147], color: TONE.alloy, ...alloy, bevel: 3 }, { box: [44, 56, 50], at: [262, C, 147], color: TONE.dark, rough: 0.42, bevel: 6 }]);
  g.arm = shape([...both((s) => [{ box: [236, 7, kind === 2 ? 22 : 30], at: [107, s * 20, 0], color: kind === 1 ? team : TONE.alloy, ...(kind === 1 ? { rough: 0.34 } : alloy), bevel: 2 }]), { rod: [12, 52], axis: 'y', at: [214, 0, 0], color: TONE.dark, rough: 0.4 }]);
  g.claw = shape([{ box: [54, 50, 40], at: [-104, 0, -40], color: TONE.dark, rough: 0.42, bevel: 6 }, { box: [44, 74, 12], at: [-84, 0, -10], color: TONE.white, rough: 0.36, bevel: 4 }]);
  for (const s of [-1, 1]) g[`jaw${s}`] = shape([{ box: [104, 10, 24], at: [44, s * 9, 0], color: team, rough: 0.36, bevel: 4 }, { box: [34, 8, 26], at: [86, s * 4, 0], color: TONE.rubber, rough: 0.85, bevel: 3 }]);
  return g;
}
function wheelShape() { const list = [{ rod: [25, 34], axis: 'y', color: TONE.alloy, ...alloy }, { rod: [35, 4], axis: 'y', at: [0, 17, 0], color: TONE.graphite, rough: 0.45 }, { rod: [35, 4], axis: 'y', at: [0, -17, 0], color: TONE.graphite, rough: 0.45 }], g = [shape(list)]; // rollers at 45 degrees round the hub
  for (let i = 0; i < 9; i += 1) { const one = new THREE.CapsuleGeometry(9, 26, 3, 8).toNonIndexed(); one.deleteAttribute('uv'); one.rotateZ(PI / 4).translate(0, 0, 38).rotateY(i * 2 * PI / 9); const n = one.attributes.position.count, tint = new Float32Array(3 * n), look = new Float32Array(3 * n); for (let k = 0; k < n; k += 1) { tint.set(TONE.rubber, 3 * k); look.set([0.72, 0, 1], 3 * k); } one.setAttribute('color', new THREE.BufferAttribute(tint, 3)); one.setAttribute('look', new THREE.BufferAttribute(look, 3)); g.push(one); }
  const whole = mergeGeometries(g); for (const one of g) one.dispose(); return whole; }

const WHEELS = [['FL', 0, 1, -1, -1], ['FR', 0, -1, 1, 1], ['RL', 1, 1, 1, -1], ['RR', 1, -1, -1, 1]]; // name, front or back, side, what sliding and turning add
const spinOf = (roll, slip, a, [, , , s, w]) => -(roll + s * slip + w * a * 0.32) / WHEEL;

export function buildRobots(parts, { own, shadows = true }) {
  const root = new THREE.Group(), material = own(robotMaterial({ envMapIntensity: 1 })), q = new THREE.Quaternion(), m4 = new THREE.Matrix4(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), upright = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -PI / 2);
  const robots = [0, 1, 2, 3].map((k) => {
    const place = new THREE.Group(), model = new THREE.Group(), rides = {}; model.quaternion.copy(upright); model.scale.setScalar(k ? MM : MM / U); place.add(model); root.add(place);
    for (const [name, geometry] of Object.entries(k ? plain(k - 1) : parts)) { if (name === 'cone') continue; if (k) own(geometry); const mesh = new THREE.Mesh(geometry, material); mesh.castShadow = shadows; mesh.receiveShadow = true; mesh.frustumCulled = false; model.add(mesh); rides[name] = mesh; }
    return { place, model, rides, unit: k ? 1 / U : 1, cone: new THREE.Matrix4(), holds: false };
  });
  const wheels = new THREE.InstancedMesh(own(wheelShape()), material, 12); wheels.castShadow = shadows; wheels.receiveShadow = true; wheels.frustumCulled = false; wheels.instanceMatrix.setUsage(THREE.DynamicDrawUsage); own(wheels); root.add(wheels);
  // r: the robot of the rules, n: [x, y, a, roll, slip] between two steps, lean: [forward, aside] a little of what it accelerates
  function pose(k, r, n, lean = [0, 0]) {
    const one_ = robots[k], [x, y, a, roll, slip] = n, { m, j, cone } = workOf(r); one_.place.visible = !r.out; one_.place.position.set(x, 0, -y); one_.place.rotation.set(0, a, 0); one_.model.quaternion.copy(upright).premultiply(q.setFromEuler(new THREE.Euler(lean[1], 0, lean[0])));
    for (const [name, mesh] of Object.entries(one_.rides)) {
      if (name === 'body') continue; let at = null;
      if (name.startsWith('wheel')) { const w = WHEELS.find((o) => name.endsWith(o[0])), s = spinOf(roll, slip, a, w), X = wheelX[w[1]], p = plus([X, 0, 48], turned([-X, 0, -48], s)); mesh.position.set(p[0] * U, 0, p[2] * U); mesh.quaternion.set(0, -Math.sin(s / 2), 0, Math.cos(s / 2)); continue; }
      at = transformOf(name, m, j); mesh.position.fromArray(at.position).multiplyScalar(one_.unit); mesh.quaternion.fromArray(at.quaternion); if (at.scale) mesh.scale.fromArray(at.scale);
    }
    one_.place.updateMatrixWorld(true);
    if (k) WHEELS.forEach((w, i) => { const s = spinOf(roll, slip, a, w); wheels.setMatrixAt(4 * (k - 1) + i, m4.compose(v.set(wheelX[w[1]], w[2] * wheelY, 48), q.set(0, -Math.sin(s / 2), 0, Math.cos(s / 2)), one).premultiply(one_.model.matrixWorld)); if (r.out) wheels.setMatrixAt(4 * (k - 1) + i, m4.makeScale(0, 0, 0)); });
    one_.holds = !!cone; if (cone) one_.cone.compose(v.set(...cone.p), q.set(0, -Math.sin(cone.a / 2), 0, Math.cos(cone.a / 2)), one).premultiply(m4.copy(one_.model.matrixWorld).scale(v.setScalar(k ? 1 : U))); // (millimetres of its own axes to the world)
    wheels.instanceMatrix.needsUpdate = true; return one_;
  }
  return { root, robots, pose, material };
}
export { C, coneBase, travel };
