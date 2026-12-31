// The race pair's car: state in, picture out. It knows no rules, no clock and no camera; what it is shown is a function of the
// state it is given (and, for the springs of the body, of the last few moments). How to use it: tools/studio-play-20270119/race-look.md
import * as THREE from 'three';
import { Build, clamp, lerp, matrix } from './race-geometry.js';
import { LOOK as L, createSurfaceMaterial } from './race-material.js';
import * as S from './race-car-shapes.js';
import { fetchProjectBuffer } from '../../studio-inspector-loader.js';

const V3 = (a) => new THREE.Vector3(...a), UP = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1);
const CORNERS = [{ at: 'front', hand: 1 }, { at: 'front', hand: -1 }, { at: 'rear', hand: 1 }, { at: 'rear', hand: -1 }];
const TRAVEL = 0.045, STEPS = 45;

// One corner's linkage, solved once: every arm keeps its length. For a wheel height it gives the arm's, the upper arm's and the
// rocker's angle; everything else follows from those.
function linkage(p) {
  const about = (a, b) => { const o = V3(a), d = V3(b).sub(o).normalize(); return (point, angle, out) => out.copy(point).sub(o).applyAxisAngle(d, angle).add(o); };
  const lowTurn = about(p.low[0], p.low[1]), highTurn = about(p.high[0], p.high[1]), low0 = V3(p.low[2]), high0 = V3(p.high[2]), wheel0 = V3(p.wheel), push0 = V3(p.push), up0 = high0.clone().sub(low0), length = up0.length(); up0.divideScalar(length);
  const r = p.rocker, pivot = V3(r.pivot), axis = V3(r.axis).normalize(), rod0 = V3(r.rod), damper0 = V3(r.damper), rodLength = rod0.distanceTo(push0), spin = (q, angle, out) => out.copy(q).sub(pivot).applyAxisAngle(axis, angle).add(pivot);
  const low = new THREE.Vector3(), high = new THREE.Vector3(), up = new THREE.Vector3(), q = new THREE.Quaternion(), wheel = new THREE.Vector3(), push = new THREE.Vector3(), rod = new THREE.Vector3();
  const solve = (f, x, step = 1e-4) => { for (let k = 0; k < 24; k++) { const y = f(x), slope = (f(x + step) - f(x - step)) / (2 * step); if (Math.abs(y) < 1e-9 || !slope) break; x -= clamp(y / slope, -0.2, 0.2); } return x; };
  const wheelAt = (a, guess) => { lowTurn(low0, a, low); const b = solve((w) => highTurn(high0, w, high).distanceTo(low) - length, guess); highTurn(high0, b, high); up.copy(high).sub(low).normalize(); q.setFromUnitVectors(up0, up); wheel.copy(wheel0).sub(low0).applyQuaternion(q).add(low); return b; };
  const table = new Float64Array((STEPS + 1) * 3); let a = 0, b = 0, t = 0;
  const fill = (from, to, dir) => { a = b = t = 0; for (let k = from; k !== to; k += dir) { const want = (k / STEPS * 2 - 1) * TRAVEL; a = solve((w) => { b = wheelAt(w, b); return wheel.y - wheel0.y - want; }, a); b = wheelAt(a, b); lowTurn(push0, a, push); t = solve((w) => spin(rod0, w, rod).distanceTo(push) - rodLength, t); table.set([a, b, t], 3 * k); } };
  const mid = (STEPS + 1) >> 1; fill(mid, STEPS + 1, 1); fill(mid - 1, -1, -1);
  return { p, low0, high0, wheel0, push0, up0, rod0, damper0, fixed: V3(r.fixed), pivot, axis, tie0: V3(p.tie[1]), tieIn: V3(p.tie[0]), tieLength: V3(p.tie[1]).distanceTo(V3(p.tie[0])), lowTurn, highTurn, spin,
    angles(height, out) { const f = clamp((height / TRAVEL + 1) / 2) * STEPS, k = Math.min(Math.floor(f), STEPS - 1), w = f - k; for (let c = 0; c < 3; c++) out[c] = lerp(table[3 * k + c], table[3 * k + 3 + c], w); return out; } };
}

// The colour of glowing iron for a heat of 0 to 1. The scale is ours: nothing below about a third, then a deep red, cherry, orange.
export function glow(heat, out = new THREE.Color()) { const t = clamp((heat - 0.28) / 0.72); return out.setRGB(0.06 * t + 1.02 * Math.pow(t, 1.9), 0.150 * Math.pow(t, 3.2), 0.004 * Math.pow(t, 5)); }

// How much of the sky reaches each point of the body (made by tools/studio-play-20270119/race-shade-bake.mjs). The car can do without.
export async function loadCarShade(options) { const buffer = await fetchProjectBuffer(new URL('../../assets/play/20270119/race/car-shade.bin.gz', import.meta.url), options), [fine, plain] = new Uint32Array(buffer, 0, 2); return { fine: new Uint8Array(buffer, 8, fine), plain: new Uint8Array(buffer, 8 + fine, plain) }; }
// What a hot part gives up of its own shine: it outshines the light that falls on it, the blue of it first (else dull red over grey looks pink).
export const HOT = ' { float hot = 1.0 - exp(-7.0 * uGlow.r * vHeat); diffuseColor.rgb *= mix(vec3(1.0), vec3(0.36, 0.17, 0.10), hot); }';

export function createRaceCar({ textures, brake = null, fine = true, simple = false, shade = null } = {}) {
  const root = new THREE.Group(), body = new THREE.Group(); root.name = 'race-car'; root.add(body);
  const surface = createSurfaceMaterial(textures, { name: 'race-part', simple }), skin = createSurfaceMaterial(textures, { name: 'race-body', dust: 0.30, simple, shade: true }), owned = new Set(), sets = {};
  const lampOn = { value: 0 }, lampMaterial = new THREE.MeshStandardMaterial({ color: 0x3a0504, roughness: 0.25, emissive: new THREE.Color(1, 0.004, 0.002), emissiveIntensity: 0.1 });
  const heat = { value: new THREE.Color(0, 0, 0) }, discMaterial = createSurfaceMaterial(textures, { name: 'race-disc', extra: { key: 'heat', uniforms: { uGlow: heat }, vertexHead: 'attribute float aHeat; varying float vHeat;', vertex: 'vHeat = aHeat;', head: 'uniform vec3 uGlow; varying float vHeat;', normal: HOT, emissive: 'totalEmissiveRadiance += uGlow * vHeat * vHeat * (0.72 + 0.56 * raceGrain.g);' } });
  // A shape may bring a plainer one behind its own triangles; only that one is drawn when the shadow is made.
  const geometry = (build, shade = null) => { const n = build.i.length; if (shade) build.append(shade); const g = build.geometry(); if (shade) { g.setDrawRange(0, n); g.userData.shade = [n, build.i.length - n]; } owned.add(g); return g; }, plainShadow = (o) => { o.onBeforeShadow = (r, obj, c, s, g) => { if (g.userData.shade) g.setDrawRange(...g.userData.shade); }; o.onAfterShadow = (r, obj, c, s, g) => { if (g.userData.shade) g.setDrawRange(0, g.userData.shade[0]); }; return o; };
  const mesh = (g, m, parent = body, cast = true) => { const o = plainShadow(new THREE.Mesh(g, m)); o.castShadow = cast; o.receiveShadow = true; o.frustumCulled = false; parent.add(o); return o; };
  const many = (g, count, m = surface, cast = true) => { const o = plainShadow(new THREE.InstancedMesh(g, m, count)); o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.castShadow = cast; o.receiveShadow = true; o.frustumCulled = false; body.add(o); return o; };
  const shaded = (g, bytes, n) => { const all = new Uint8Array(g.attributes.position.count).fill(255); if (bytes && bytes.length === n) all.set(bytes); else if (bytes) console.warn('Race car: the shade file does not fit the body; it is left out.'); g.setAttribute('aShade', new THREE.BufferAttribute(all, 1, true)); return g; }, bodyShape = (f) => { const b = S.buildBody(f), n = b.count; return shaded(geometry(b, S.buildBody(0)), shade && (f ? shade.fine : shade.plain), n); };
  const shapes = (f) => sets[f ? 'fine' : 'plain'] || (sets[f ? 'fine' : 'plain'] = { body: bodyShape(f), head: geometry(S.buildHead(f), S.buildHead(0)), hand: geometry(S.buildHandWheel(f), S.buildHandWheel(0)), tyre: geometry(S.buildTyre(f), S.buildTyre(0)), rim: geometry(S.buildRim(f)), spoke: geometry(S.buildRim(f, true)), spring: geometry(S.buildSpring(f)), end: geometry(S.buildRodEnd(f)), rocker: geometry(S.buildRocker(f)), damperBody: geometry(S.buildDamperBody(f)), damperRod: geometry(S.buildDamperRod(f)),
    uprights: CORNERS.map(({ at, hand: side }) => { const b = new Build(); if (side < 0) b.place(new THREE.Matrix4().makeScale(-1, 1, 1)); return geometry(S.buildUpright(at === 'front', f, b)); }) });
  let detail = !!fine, now = shapes(detail);
  const shell = mesh(now.body, skin), head = mesh(now.head, surface), hand = mesh(now.hand, surface), tyres = many(now.tyre, 4), rims = many(now.rim, 4, surface, false), springs = many(now.spring, 4, surface, false);
  // spokes that turn too fast for the eye give way, dot by dot, to a veil
  const blur = { value: 0 }, spokeMaterial = createSurfaceMaterial(textures, { name: 'race-spoke', simple, extra: { key: 'spoke', uniforms: { uBlur: blur }, head: 'uniform float uBlur;', normal: ' if (uBlur > 0.002 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) < uBlur) discard;' } }), veilShape = S.buildSpokeVeil(), veilMaterial = new THREE.MeshStandardMaterial({ color: new THREE.Color(0.060, 0.062, 0.066), roughness: 0.5, metalness: 0.55, transparent: true, vertexColors: true, depthWrite: false, opacity: 0 }); owned.add(veilShape); veilMaterial.name = 'race-veil';
  const spokes = many(now.spoke, 4, spokeMaterial, false), veils = many(veilShape, 4, veilMaterial, false); veils.renderOrder = 4;
  const rods = many(geometry(S.buildRod(L.satin, 10)), 26), ends = many(now.end, 32, surface, false), rockers = many(now.rocker, 4, surface, false), damperBodies = many(now.damperBody, 4, surface, false), damperRods = many(now.damperRod, 4, surface, false);
  const joint = new Build(); joint.use(L.steel).turned([[-0.017, 0.0001], [-0.017, 0.0085, true], [-0.017, 0.0085], [-0.010, 0.0145], [0.010, 0.0145], [0.017, 0.0085, true], [0.017, 0.0085], [0.017, 0.0001, true]], { sides: 14, axis: 'y' }); const joints = many(geometry(joint), 8, surface, false);
  const uprights = now.uprights.map((g) => mesh(g, surface, body, false));
  const lamp = (() => { const b = new Build(); b.use(L.lamp).plate([[-0.056, -0.014, 0.006], [0.056, -0.014, 0.006], [0.056, 0.014, 0.006], [-0.056, 0.014, 0.006]], 0.005, matrix({ at: [0, 0.372, -1.1405] }), { edge: 0.0015 }); return mesh(geometry(b), lampMaterial, body, false); })();
  const links = { front: linkage(S.POINTS.front), rear: linkage(S.POINTS.rear) };
  // the driver's sleeves: a tube from the shoulder over the elbow to the wrist, drawn anew when the hands move
  const RINGS = 17, SIDES = 14, sleeves = (() => { const b = new Build(); b.use(L.suit); for (let a = 0; a < 2; a++) b.grid((u, v, out) => { out[0] = Math.cos(v) * 0.04; out[1] = Math.sin(v) * 0.04; out[2] = u * 0.55; return out; }, Array.from({ length: RINGS }, (q, k) => k / (RINGS - 1)), Array.from({ length: SIDES + 1 }, (q, k) => 2 * Math.PI * k / SIDES), { away: [0, 0, 0.27] }); const g = geometry(b), n = g.attributes.position.count; g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(3 * n), 3)); g.attributes.position.setUsage(THREE.DynamicDrawUsage); g.attributes.normal.setUsage(THREE.DynamicDrawUsage); return mesh(g, surface, body); })();
  const discs = [], calipers = [];
  const wheelFrames = CORNERS.map(() => ({ matrix: new THREE.Matrix4(), wheel: new THREE.Vector3(), quaternion: new THREE.Quaternion() }));
  const state = { roll: 0, pitch: 0, heave: 0, rollRate: 0, pitchRate: 0, headLean: 0, headTurn: 0, bump: [0, 0, 0, 0] };
  const M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), D = new THREE.Vector3(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), side = new THREE.Vector3(), front = new THREE.Vector3(), three = [0, 0, 0];
  const between = (a, b, radius, out) => { D.copy(b).sub(a); const l = D.length(); D.divideScalar(l); side.crossVectors(D, Z); if (side.lengthSq() < 1e-6) side.crossVectors(D, X); side.normalize(); front.crossVectors(side, D); return out.makeBasis(side.multiplyScalar(radius), D.multiplyScalar(l), front.multiplyScalar(radius)).setPosition(a); };
  const aimed = (at, toward, out) => { D.copy(at).sub(toward).normalize(); side.crossVectors(D, Z); if (side.lengthSq() < 1e-6) side.crossVectors(D, X); side.normalize(); front.crossVectors(side, D); return out.makeBasis(side, D, front).setPosition(at); };
  const flip = (v, handed) => { if (handed < 0) v.x = -v.x; return v; };
  let lastHand = NaN;

  function swap(f) { if (f === detail) return; detail = f; now = shapes(f); shell.geometry = now.body; head.geometry = now.head; hand.geometry = now.hand; tyres.geometry = now.tyre; rims.geometry = now.rim; spokes.geometry = now.spoke; springs.geometry = now.spring; ends.geometry = now.end; rockers.geometry = now.rocker; damperBodies.geometry = now.damperBody; damperRods.geometry = now.damperRod; now.uprights.forEach((g, k) => { uprights[k].geometry = g; }); }

  const shaftIn = S.skinX(0.2025, -0.8) - 0.012; // the drive shafts go into the closed tail
  function corners(steer, turned) {
    let rod = 0, end = 0, jn = 0;
    CORNERS.forEach(({ at, hand: h }, k) => {
      const l = links[at], bump = state.bump[k], [a, b, t] = l.angles(clamp(bump, -TRAVEL, TRAVEL), three), low = l.lowTurn(l.low0, a, new THREE.Vector3()), high = l.highTurn(l.high0, b, new THREE.Vector3()), up = C.copy(high).sub(low).normalize().clone();
      Q.setFromUnitVectors(l.up0, up); if (at === 'front') { const inner = steer * h > 0 ? 1.06 : 0.95; Q.premultiply(Q2.setFromAxisAngle(up, steer * h * inner)); }
      const f = wheelFrames[k], wheel = f.wheel.copy(l.wheel0).sub(l.low0).applyQuaternion(Q).add(low), tie = l.tie0.clone().sub(l.low0).applyQuaternion(Q).add(low), push = l.lowTurn(l.push0, a, new THREE.Vector3()), knee = l.spin(l.rod0, t, new THREE.Vector3()), moving = l.spin(l.damper0, t, new THREE.Vector3());
      // the inner end of the link slides sideways (rack) so that the link keeps its length
      const inner = l.tieIn.clone(); { const dy = tie.y - inner.y, dz = tie.z - inner.z, dx = Math.sqrt(Math.max(1e-6, l.tieLength ** 2 - dy * dy - dz * dz)); if (at === 'front') inner.x = tie.x - dx; }
      for (const v of [low, high, wheel, tie, push, knee, moving, inner]) flip(v, h); const fix = (p) => flip(V3(p), h);
      if (h < 0) Q.set(Q.x, -Q.y, -Q.z, Q.w); f.quaternion.copy(Q); f.matrix.compose(wheel, Q, S1);
      uprights[k].matrix.copy(f.matrix); uprights[k].matrixAutoUpdate = false; uprights[k].matrixWorldNeedsUpdate = true;
      Q2.setFromAxisAngle(X, turned / S.CAR.tyreRadius); M.compose(wheel, Q.clone().multiply(Q2), S1); if (h < 0) M.multiply(HALF); tyres.setMatrixAt(k, M); rims.setMatrixAt(k, M); spokes.setMatrixAt(k, M); M2.copy(f.matrix); if (h < 0) M2.multiply(HALF); veils.setMatrixAt(k, M2); if (at === 'front' && discs.length) { M2.compose(wheel, Q.clone().multiply(Q2), S1); discs[k].matrix.copy(M2); discs[k].matrixWorldNeedsUpdate = true; calipers[k].matrix.copy(f.matrix); calipers[k].matrixWorldNeedsUpdate = true; }
      const link = (p, q, r, inEnd, outEnd) => { D.copy(q).sub(p).normalize(); A.copy(p).addScaledVector(D, inEnd ? 0.040 : 0.010); B.copy(q).addScaledVector(D, outEnd ? -0.040 : -0.010); rods.setMatrixAt(rod++, between(A.clone(), B.clone(), r, M)); if (inEnd) ends.setMatrixAt(end++, aimed(p, q, M)); if (outEnd) ends.setMatrixAt(end++, aimed(q, p, M)); };
      link(fix(l.p.low[0]), low, 0.0088, true, false); link(fix(l.p.low[1]), low, 0.0088, true, false); link(fix(l.p.high[0]), high, 0.0080, true, false); link(fix(l.p.high[1]), high, 0.0080, true, false); link(push, knee, 0.0078, true, true); link(inner, tie, 0.0068, true, true);
      if (at === 'rear') { const from = flip(new THREE.Vector3(shaftIn, 0.2025, -0.8), h), to = flip(new THREE.Vector3(-0.145, 0, 0), h).applyQuaternion(Q).add(wheel); rods.setMatrixAt(rod++, between(from, to, 0.0115, M)); }
      for (const p of [low, high]) joints.setMatrixAt(jn++, M.compose(p, Q, S1));
      // rocker: +X to the push rod, +Y to the damper
      const pivot = fix(l.p.rocker.pivot), ex = knee.clone().sub(pivot).normalize(), ey = moving.clone().sub(pivot).normalize(), ez = new THREE.Vector3().crossVectors(ex, ey).normalize(); ey.crossVectors(ez, ex); rockers.setMatrixAt(k, M.makeBasis(ex, ey, ez).setPosition(pivot));
      const fixed = fix(l.p.rocker.fixed); damperBodies.setMatrixAt(k, aimed(fixed, moving, M).scale(DOWN)); damperRods.setMatrixAt(k, aimed(moving, fixed, M));
      D.copy(moving).sub(fixed).normalize(); A.copy(fixed).addScaledVector(D, 0.0615); B.copy(moving).addScaledVector(D, -0.0460); between(A.clone(), B.clone(), 1, M); M.scale(SPRING); springs.setMatrixAt(k, M);
    });
    for (const o of [tyres, rims, spokes, veils, rods, ends, joints, rockers, damperBodies, damperRods, springs]) o.instanceMatrix.needsUpdate = true; rods.count = rod; ends.count = end;
  }
  const S1 = new THREE.Vector3(1, 1, 1), HALF = new THREE.Matrix4().makeRotationY(Math.PI), DOWN = new THREE.Vector3(1, -1, -1), SPRING = new THREE.Vector3(1, 1 / 0.105, 1), facing = new THREE.Matrix4();
  facing.makeRotationX(S.HAND_WHEEL.tilt).setPosition(...S.HAND_WHEEL.at); hand.matrixAutoUpdate = false;

  function arms(angle) {
    if (angle === lastHand) return; lastHand = angle; hand.matrix.copy(facing).multiply(M.makeRotationZ(-angle)); hand.matrixWorldNeedsUpdate = true;
    const P = sleeves.geometry.attributes.position, N = sleeves.geometry.attributes.normal; let v = 0;
    for (const h of [1, -1]) {
      const s = V3(S.SHOULDER), w = V3(S.WRIST); s.x *= h; w.x *= h; w.applyMatrix4(hand.matrix); const along = w.clone().sub(s), d = Math.min(along.length(), 0.545), upper = 0.285, lower = 0.262; along.normalize();
      const x = (d * d + upper * upper - lower * lower) / (2 * d), y = Math.sqrt(Math.max(0.0004, upper * upper - x * x)), pole = new THREE.Vector3(h * 0.32, -1, -0.26); pole.addScaledVector(along, -pole.dot(along)).normalize(); const e = s.clone().addScaledVector(along, x).addScaledVector(pole, y);
      const path = new THREE.CubicBezierCurve3(s, s.clone().lerp(e, 0.70), w.clone().lerp(e, 0.70), w), T = new THREE.Vector3(), O = new THREE.Vector3(), U = new THREE.Vector3(0, 1, 0), W = new THREE.Vector3();
      for (let r = 0; r < RINGS; r++) { const t = r / (RINGS - 1); path.getPoint(t, O); path.getTangent(t, T); W.crossVectors(U, T).normalize(); U.crossVectors(T, W); const swell = Math.sqrt(Math.max(0.02, 1 - (1 - Math.min(1, t / 0.16)) ** 2)) * lerp(0.063, 0.034, Math.pow(t, 0.8)) + 0.006 * Math.exp(-(((t - 0.52) / 0.10) ** 2)) + 0.0016 * Math.sin(t * 46 + h), slope = -0.03;
        for (let k = 0; k <= SIDES; k++) { const a = 2 * Math.PI * k / SIDES, c = Math.cos(a), q = Math.sin(a); const nx = W.x * c + U.x * q, ny = W.y * c + U.y * q, nz = W.z * c + U.z * q; P.setXYZ(v, O.x + nx * swell, O.y + ny * swell, O.z + nz * swell); N.setXYZ(v, nx - T.x * slope, ny - T.y * slope, nz - T.z * slope); v++; } }
    }
    P.needsUpdate = N.needsUpdate = true;
  }

  // The brake's own parts from the room's published model (race-insets.js, loadBrakeParts): the disc with its hub and pins, which
  // turn, and the caliper with its pads, which do not. The model is a wheel seen from its right side; the left one is its mirror.
  function fitBrakes(parts) {
    for (const o of [...discs, ...calipers]) o.removeFromParent(); discs.length = calipers.length = 0;
    for (const h of [1, -1]) for (const [kind, list, m] of [['turning', discs, discMaterial], ['still', calipers, surface]]) { const g = parts.geometry(kind, h > 0); owned.add(g); const o = mesh(g, m, body, false); o.matrixAutoUpdate = false; list.push(o); }
    corners(0, 0);
  }

  // state: { x, z, heading, speed, distance, steer, handWheel, ax, ay, stop, heat, height }
  //   heading: radians, 0 along +Z, positive to the left. steer: the road wheels' angle, handWheel: the hand wheel's angle (radians,
  //   positive to the left); they are separate on purpose (free play). ax: speeding up (+) or braking (-), ay: to the left (+), m/s².
  //   stop: 0 to 1, the stop lamp. heat: 0 to 1, how much the front discs glow. distance: metres driven, it turns the wheels.
  function update(s, dt = 0) {
    const ax = s.ax || 0, ay = s.ay || 0, wantRoll = clamp(ay * 0.0021, -0.036, 0.036), wantPitch = clamp(-ax * 0.00135, -0.018, 0.018), rumble = Math.min(1, (s.speed || 0) / 14), d = s.distance || 0;
    if (dt > 0) { for (let left = Math.min(dt, 0.1); left > 1e-6; left -= 1 / 240) { const h = Math.min(left, 1 / 240); state.rollRate += h * (240 * (wantRoll - state.roll) - 17 * state.rollRate); state.roll += h * state.rollRate; state.pitchRate += h * (260 * (wantPitch - state.pitch) - 17 * state.pitchRate); state.pitch += h * state.pitchRate; } const k = 1 - Math.exp(-dt * 7); state.headLean += k * (clamp(ay * 0.011, -0.16, 0.16) - state.headLean); state.headTurn += k * (clamp((s.look ?? (s.steer || 0) * 1.4), -0.6, 0.6) - state.headTurn); }
    else { state.roll = wantRoll; state.pitch = wantPitch; state.rollRate = state.pitchRate = 0; state.headLean = clamp(ay * 0.011, -0.16, 0.16); state.headTurn = clamp((s.look ?? (s.steer || 0) * 1.4), -0.6, 0.6); }
    root.position.set(s.x || 0, s.height || 0, s.z || 0); root.rotation.set(0, s.heading || 0, 0);
    // small unevenness of the road, a function of the place, so that a seek gives the same picture
    const rough = (q) => 0.0016 * Math.sin(q * 2.9) + 0.0011 * Math.sin(q * 7.3 + 1.7) + 0.0007 * Math.sin(q * 17.1 + 0.4); state.heave = rumble * 0.6 * rough(d * 0.8);
    body.position.y = state.heave; body.rotation.set(state.pitch, 0, state.roll, 'YXZ');
    CORNERS.forEach(({ at, hand: h }, k) => { const p = S.POINTS[at].wheel, drop = state.heave + Math.sin(state.roll) * p[0] * h - Math.sin(state.pitch) * p[2]; state.bump[k] = -drop + rumble * rough(d + (at === 'rear' ? -1.6 : 0) + h * 3.1); });
    corners(s.steer || 0, d); arms(s.handWheel ?? (s.steer || 0) * 4.2);
    head.position.set(S.HEAD[0] + state.headLean * -0.16, S.HEAD[1], S.HEAD[2]); head.rotation.set(0.10 + clamp(-ax * 0.004, -0.05, 0.06), state.headTurn, state.headLean * -1, 'YXZ');
    lampOn.value = clamp(s.stop || 0); lampMaterial.emissiveIntensity = 0.04 + 0.85 * lampOn.value; glow(s.heat || 0, heat.value); blur.value = clamp(((s.speed || 0) - 5) / 7) * 0.97; spokes.visible = blur.value < 0.96; veils.visible = blur.value > 0.01; veilMaterial.opacity = blur.value;
  }
  if (brake) fitBrakes(brake);
  update({}, 0);
  return { root, body, update, fitBrakes, wheels: wheelFrames, setDetail: (f) => swap(!!f), get detail() { return detail ? 'fine' : 'plain'; }, state,
    // where the tyres touch the road, in the world: front left, front right, rear left, rear right
    contacts(out = CORNERS.map(() => new THREE.Vector3())) { root.updateMatrixWorld(); CORNERS.forEach((unused, k) => { out[k].copy(wheelFrames[k].wheel).applyMatrix4(body.matrixWorld); out[k].y = root.position.y; }); return out; },
    reset() { state.rollRate = state.pitchRate = 0; lastHand = NaN; }, dispose() { root.removeFromParent(); for (const g of owned) g.dispose(); surface.dispose(); skin.dispose(); discMaterial.dispose(); spokeMaterial.dispose(); veilMaterial.dispose(); lampMaterial.dispose(); for (const o of [tyres, rims, spokes, veils, rods, ends, joints, rockers, damperBodies, damperRods, springs]) o.dispose(); } };
}
