// KEEP YOUR COOL: the rider in the cooling jacket on a motorbike. One drawing with bones, plus a small see-through one (windscreen, netting).
// How to use it, what is the project's and what is ours: tools/studio-play-20270119/ride-rider.md
import * as THREE from 'three';
import { openModel, openFolds, foldsTexture, noiseTexture, createSkins } from './ride-skin.js';

// Rounded sizes for rules and cameras, in metres. halfWidth: the mirrors, the widest part.
export const BIKE = Object.freeze({ wheelbase: 1.46, tyreFront: 0.30, tyreRear: 0.315, halfWidth: 0.47, length: 2.15, height: 1.82, maxLean: 0.75 });
const PLACE = '../../assets/play/20270119/ride/', FILE = { near: 'near.glb.gz', middle: 'middle.glb.gz', far: 'far.glb.gz', parked: 'parked.glb.gz' }, FOLDS = 'folds.webp';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), V3 = (a) => new THREE.Vector3(...a), X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1);

// Level names in, files out. The far level comes with every other one: it stands in until the finer one is there.
export async function loadRider({ level = 'near', signal } = {}) {
  const names = [...new Set(['far', level])], [folds, ...models] = await Promise.all([openFolds(PLACE + FOLDS, { signal }), ...names.map((n) => openModel(PLACE + FILE[n], { signal }))]);
  return { folds, models: Object.fromEntries(names.map((n, k) => [n, models[k]])) };
}
export const loadParkedBike = async ({ signal } = {}) => ({ models: { parked: await openModel(PLACE + FILE.parked, { signal }) } });
export const createRider = (options = {}) => create({ level: 'near', ...options });
export const createParkedBike = (options = {}) => create({ ...options, level: 'parked' });

function create({ files = null, level = 'near', simple = false } = {}) {
  const root = new THREE.Group(), lean = new THREE.Group(), empty = new THREE.BufferGeometry(); root.name = 'rider'; root.add(lean); empty.setAttribute('position', new THREE.Float32BufferAttribute([], 3));
  const noise = noiseTexture(), folds = foldsTexture(null), skins = createSkins({ folds, noise, simple }), { bones, uniforms: U } = skins, ended = new AbortController(), models = {}, asked = new Map(); let wanted = level, shown = null, closed = false, J = null, settle; const ready = new Promise((yes) => { settle = yes; });
  const solid = new THREE.Mesh(empty, skins.solid), glass = new THREE.Mesh(empty, skins.glass); solid.name = 'rider-solid'; glass.name = 'rider-glass'; solid.castShadow = solid.receiveShadow = true; solid.customDepthMaterial = skins.depth; glass.renderOrder = 3; solid.visible = glass.visible = false; solid.frustumCulled = glass.frustumCulled = false; lean.add(solid, glass);

  // ---- files and levels
  const show = () => { const next = models[wanted] ? wanted : ['near', 'middle', 'far'].find((n) => models[n]); if (closed || !next || next === shown) return; shown = next; solid.geometry = models[next].sets.solid; glass.geometry = models[next].sets.glass || empty; solid.visible = true; glass.visible = !!models[next].sets.glass; if (!J) { J = read(models[next].info); pose({}, 0); } };
  const take = (got) => { if (closed || !got) return; Object.assign(models, got.models); if (got.folds) { folds.image = { data: got.folds.data, width: got.folds.size, height: got.folds.size }; folds.dispose(); folds.needsUpdate = true; } show(); };
  const quiet = (e) => { if (e?.name !== 'AbortError') console.warn('Rider:', e); return false; };
  const fetchLevel = (n) => { if (models[n] || asked.has(n) || closed) return; asked.set(n, openModel(PLACE + FILE[n], { signal: ended.signal }).then((m) => { if (!closed) { models[n] = m; show(); } }).catch((e) => { asked.delete(n); quiet(e); })); };

  // ---- the pose
  const read = ({ bones: names, joints }) => { const p = Object.fromEntries(Object.entries(joints).map(([k, a]) => [k, V3(a)])); return { at: Object.fromEntries(names.map((n, k) => [n, k])), p, long: { arm: p.shoulderR.distanceTo(p.elbowR), fore: p.elbowR.distanceTo(p.wristR), thigh: p.hipsR.distanceTo(p.kneeR), shin: p.kneeR.distanceTo(p.ankleR) } }; };
  const mats = Array.from({ length: 12 }, () => new THREE.Matrix4()), [body, steerM, fork, wheel, swing, pelvis, chest, head, M, M2, F0, F1] = mats, Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), d = new THREE.Vector3(), e = new THREE.Vector3(), g = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  const put = (name, m) => { const i = 3 * J.at[name], k = m.elements; bones[i].set(k[0], k[4], k[8], k[12]); bones[i + 1].set(k[1], k[5], k[9], k[13]); bones[i + 2].set(k[2], k[6], k[10], k[14]); };
  const about = (point, q, out) => out.makeRotationFromQuaternion(q).setPosition(d.copy(point).applyQuaternion(q).negate().add(point));       // a turn round a point
  const frame = (from, to, pole, out) => { a.copy(to).sub(from).normalize(); b.copy(pole).addScaledVector(a, -pole.dot(a)).normalize(); c.crossVectors(a, b); return out.makeBasis(a, b, c).setPosition(from); };
  const now = { front: 0, rear: 0, vf: 0, vr: 0, ax: 0, fans: 0, blown: 0, lean: 0, time: 0, spin: 0, hot: 0 }, lift = [new THREE.Vector3(), new THREE.Vector3()];
  // a limb of two bones from `from` to `to`; the joint stays on the side where it was at rest, carried by `by`
  function limb(upper, lower, r0, r1, r2, from, to, by, l1, l2) {
    const span = d.copy(r2).sub(r0).normalize(), pole0 = lift[0].copy(r1).sub(r0); pole0.addScaledVector(span, -pole0.dot(span)).normalize(); const pole = lift[1].copy(pole0).transformDirection(by), line = e.copy(to).sub(from), far = Math.min(line.length(), (l1 + l2) * 0.9995); line.normalize(); const x = (l1 * l1 - l2 * l2 + far * far) / (2 * far), h = Math.sqrt(Math.max(1e-8, l1 * l1 - x * x));
    pole.addScaledVector(line, -pole.dot(line)).normalize(); g.copy(from).addScaledVector(line, x).addScaledVector(pole, h);
    frame(r0, r1, pole0, F0).invert(); frame(from, g, pole, F1).multiply(F0); put(upper, F1); frame(r1, r2, pole0, F0).invert(); frame(g, to, pole, F1).multiply(F0); put(lower, F1);
  }
  const s1 = new THREE.Vector3(), s2 = new THREE.Vector3();
  function pose(s, dt) {
    const p = J.p, ax = clamp(s.ax || 0, -12, 12), speed = Math.abs(s.speed || 0), bump = s.bump || [0, 0], roll = clamp(s.lean || 0, -0.95, 0.95), steer = clamp(s.steer || 0, -0.6, 0.6), t = now.time, road = Math.min(1, speed / 30);
    const shake = (k) => Math.sin(t * (17.3 + 3.1 * k) + k * 2.1) * 0.6 + Math.sin(t * (29.7 + 5.3 * k) + k * 4.7) * 0.4, h = dt > 0 ? Math.min(dt, 0.05) : 0, wf = clamp(bump[0], -0.05, 0.05) + 0.0016 * road * shake(1), wr = clamp(bump[1], -0.05, 0.05) + 0.0016 * road * shake(2);
    if (h > 0) { now.ax += (ax - now.ax) * (1 - Math.exp(-h * 9)); for (const [k, v, x, w] of [['front', 'vf', wf, 13], ['rear', 'vr', wr, 14]]) { const n = Math.ceil(h / 0.008), q = h / n; for (let i = 0; i < n; i++) { now[v] += (w * w * (x - now[k]) - 1.1 * w * now[v]) * q; now[k] += now[v] * q; } } } else if (!dt) { now.ax = ax; now.front = wf; now.rear = wr; now.vf = now.vr = 0; }
    const load = 0.014 * Math.min(1, Math.abs(roll) / 0.75), F = clamp(now.front + 0.0042 * now.ax - load, -0.07, 0.05), R = clamp(now.rear - 0.0026 * now.ax - load, -0.06, 0.05), len = p.axleF.z - p.axleR.z, tip = Math.atan2(F - R, len);
    root.position.set(s.x || 0, s.height || 0, s.z || 0); root.rotation.set(0, s.heading || 0, 0); lean.rotation.z = -roll;
    body.makeRotationX(-tip); body.setPosition(0, (F + R) / 2 - Math.sin(-tip) * 0, 0); put('body', body);
    Q.setFromAxisAngle(p.steer, steer); about(p.steerAt, Q, steerM).premultiply(body); put('steer', steerM); put('handR', steerM); put('handL', steerM);
    a.copy(p.axleF).applyMatrix4(steerM); const down = (p.axleF.y + wf - a.y) / Math.max(0.5, p.steer.y); fork.copy(steerM).multiply(M.makeTranslation(p.steer.x * down, p.steer.y * down, p.steer.z * down)); put('fork', fork);
    const roll_ = s.distance || 0; Q.setFromAxisAngle(X, (roll_ / BIKE.tyreFront) % (2 * Math.PI)); about(p.axleF, Q, wheel).premultiply(fork); put('wheelF', wheel);
    a.copy(p.axleR).applyMatrix4(body); const arm = p.axleR.distanceTo(p.pivot), turn = Math.asin(clamp((p.axleR.y + wr - a.y) / arm, -0.4, 0.4)); Q.setFromAxisAngle(X, turn); about(p.pivot, Q, swing).premultiply(body); put('swing', swing);
    Q.setFromAxisAngle(X, (roll_ / BIKE.tyreRear) % (2 * Math.PI)); about(p.axleR, Q, wheel).premultiply(swing); put('wheelR', wheel);
    if (level === 'parked') return;
    // the rider: hips on the seat, the back gives with the road and with braking, the shoulders lean in, the head stays nearer to level
    const cold = clamp(s.shiver || 0), sh = cold * (0.010 * Math.sin(t * 61) + 0.006 * Math.sin(t * 83 + 1)), give = clamp((now.vf + now.vr) * 0.05, -0.03, 0.03);
    pelvis.copy(body).multiply(M.makeTranslation(-0.016 * roll, 0.35 * give, 0)); put('pelvis', pelvis); put('footR', body); put('footL', body);
    // the bar takes the outer hand away: where an arm would be too short, the shoulders follow it, forwards and round
    let bow = 0, twist = 0; const most = 0.988 * (J.long.arm + J.long.fore), miss = (k) => Math.max(0, s1.copy(p[`shoulder${k}`]).applyMatrix4(chest).distanceTo(s2.copy(p[`wrist${k}`]).applyMatrix4(steerM)) - most);
    for (let i = 0; i < 6; i++) {
      Q.setFromAxisAngle(Z, -0.085 * roll + 0.006 * road * shake(4) + sh * 0.6).multiply(Q2.setFromAxisAngle(X, 0.010 * -now.ax * 0.8 + give * 0.9 + 0.004 * road * shake(3) + sh + bow)).multiply(Q2.setFromAxisAngle(p.fanAxis, 0.10 * steer + 0.05 * roll + twist)); about(p.waist, Q, chest).premultiply(pelvis);
      const r = miss('R'), l = miss('L'); if (r + l < 1e-4) break; bow += 1.6 * Math.max(r, l); twist += 2.2 * (r - l);
    }
    put('chest', chest);
    Q.setFromAxisAngle(Z, 0.36 * roll + 0.012 * road * shake(5)).multiply(Q2.setFromAxisAngle(X, 0.006 * now.ax - give * 0.8 + 0.008 * road * shake(6) - sh)).multiply(Q2.setFromAxisAngle(p.fanAxis, 0.32 * roll + 0.5 * steer)); about(p.neck, Q, head).premultiply(chest); put('head', head);
    for (const k of ['R', 'L']) {
      limb(`arm${k}`, `fore${k}`, p[`shoulder${k}`], p[`elbow${k}`], p[`wrist${k}`], s1.copy(p[`shoulder${k}`]).applyMatrix4(chest), s2.copy(p[`wrist${k}`]).applyMatrix4(steerM), chest, J.long.arm, J.long.fore);
      limb(`thigh${k}`, `shin${k}`, p[`hips${k}`], p[`knee${k}`], p[`ankle${k}`], s1.copy(p[`hips${k}`]).applyMatrix4(pelvis), s2.copy(p[`ankle${k}`]).applyMatrix4(body), body, J.long.thigh, J.long.shin);
    }
    for (const [name, way] of [['fanUpper', 1], ['fanLower', 1]]) { Q.setFromAxisAngle(p.fanAxis, way * now.spin); about(p[name], Q, M2).premultiply(chest); put(name, M2); }
  }

  const POINT = { head: ['head', 'head'], chest: ['shoulderR', 'chest'], cold: ['cold', 'chest'], hot: ['hot', 'chest'], exhaust: ['exhaust', 'body'], lamp: ['lamp', 'body'], brake: ['brake', 'body'] }, REST = { head: [0, 1.662, -0.045], chest: [0, 1.25, -0.2], cold: [0.17, 1.26, -0.45], hot: [-0.12, 1.24, -0.45], exhaust: [-0.22, 0.5, -0.86], lamp: [0, 0.915, 0.86], brake: [0, 0.895, -0.96] }, BY = { head, chest, body };
  const api = { root, body: lean, ready, get level() { return shown; },
    setLevel(n) { if (level === 'parked' || !FILE[n]) return; wanted = n; fetchLevel(n); show(); },
    update(s = {}, dt = 0) {
      now.time = s.t ?? now.time + (dt || 0); now.fans += (clamp(s.fans ?? 0.6) - now.fans) * (dt ? 1 - Math.exp(-dt * 2.5) : 1); now.spin = s.t === undefined ? (now.spin + now.fans * 21 * (dt || 0)) % (2 * Math.PI) : (s.t * 21 * now.fans) % (2 * Math.PI);
      const speed = Math.abs(s.speed || 0); U.uWind.value.set(now.time, clamp(speed / 32, 0, 1.15) * 0.9 + 0.05, 0, 0); U.uSignal.value.set(clamp(s.frost || 0), clamp(s.glow || 0), clamp((speed - 3) / 9), ((s.distance || 0) * 0.108 / 0.315) % (0.0159 * 64)); U.uLamps.value.set(clamp(s.stop || 0), clamp(s.lamp ?? 1), now.time, clamp(s.strip || 0, -1, 1)); U.uSnow.value = clamp(s.snow || 0); now.blown = (now.blown + (dt || 0) * (5 + 9 * Math.abs(s.air || 0))) % (2 * Math.PI); U.uAir.value.set(clamp(s.air || 0, -1, 1), now.blown);
      if (J) pose(s, dt); else { root.position.set(s.x || 0, s.height || 0, s.z || 0); root.rotation.set(0, s.heading || 0, 0); lean.rotation.z = -(s.lean || 0); }
    },
    contacts(out = [new THREE.Vector3(), new THREE.Vector3()]) { root.updateMatrixWorld(true); out[0].set(0, 0, 0.735).applyMatrix4(lean.matrixWorld); out[1].set(0, 0, -0.725).applyMatrix4(lean.matrixWorld); return out; },
    place(name, out = new THREE.Vector3()) { root.updateMatrixWorld(true); const [point, by] = POINT[name] || POINT.chest; if (J) out.copy(J.p[point]); else out.fromArray(REST[name] || REST.chest); if (name === 'chest' || !POINT[name]) out.setX(0); if (J) out.applyMatrix4(BY[by]); return out.applyMatrix4(lean.matrixWorld); },
    dispose() { if (closed) return; closed = true; ended.abort(); settle(false); root.removeFromParent(); for (const m of Object.values(models)) for (const x of Object.values(m.sets)) x.dispose(); empty.dispose(); folds.dispose(); noise.dispose(); skins.dispose(); } };
  // the files, last, when everything above is there
  if (files) { take(files); settle(true); if (level !== 'parked') fetchLevel(level); } else (level === 'parked' ? loadParkedBike({ signal: ended.signal }) : loadRider({ level: 'far', signal: ended.signal })).then((f) => { take(f); settle(!closed); if (level !== 'parked') fetchLevel(wanted); }).catch((e) => { settle(false); quiet(e); });
  return api;
}
