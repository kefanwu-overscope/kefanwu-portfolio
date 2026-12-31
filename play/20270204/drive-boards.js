// The boards of this circuit. Before the three hard braking places three bars, two, one, 45, 30 and 15 m from where the road begins to turn. They are light: a car that meets one sends it over the grass, and nobody is held up by it.
// One drawing for all of them, in the light of the landscape's other props (their material); only what is flying is written anew. After a while, and out of sight, they stand again.
// And round the outside of the great bends, behind the barrier, tall boards with an arrow: over the crest and in the drop one sees by them which way it goes before one sees the road.
import * as THREE from 'three';
import * as track from './drive-track.js';
import { PAINT } from './race-scenery-props.js';

const EVERY = 15, COUNTED = ['hairpin', 'elbow', 'last'], ARROWS = { sweeper: 10, hairpin: 5, bowl: 8, elbow: 7, last: 5 }, AGAIN = 20, FAR = 70, Y = new THREE.Vector3(0, 1, 0); // metres between two boards; the parts of the circuit (drive-track.js, things) that have them, for the arrows with the metres between two; s until one is put up again, and how far away one must be for that
// one board in its own axes (x to the left, y up, z forwards), its middle at the ground: a plate on two legs, on the side one drives towards `bars` red bars, or with `hand` (1 left, -1 right) an arrow
function shape(bars, hand = 0) {
  const out = { position: [], normal: [], aTint: [], aLook: [], index: [] };
  const face = (a, b, c, d, n, tint, gloss) => { const i = out.position.length / 3; for (const p of [a, b, c, d]) { out.position.push(...p); out.normal.push(...n); out.aTint.push(...tint, 1); out.aLook.push(gloss, 0, 0); } out.index.push(i, i + 1, i + 2, i, i + 2, i + 3); };
  const box = (x0, y0, z0, x1, y1, z1, tint, gloss) => { face([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], tint, gloss); face([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], tint, gloss); face([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], tint, gloss); face([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], tint, gloss); face([x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [0, 1, 0], tint, gloss); };
  if (hand) { box(-0.80, 1.12, -0.03, 0.80, 2.50, 0.03, PAINT.blue, 0.35); for (const x of [-0.55, 0.55]) box(x - 0.04, -0.25, 0.03, x + 0.04, 1.3, 0.09, PAINT.pale, 0.3);
    for (const up of [1, -1]) { const q = [[-0.50, 0.55], [0.02, 0.55], [0.50, 0], [-0.02, 0]].map(([x, y]) => [x * hand, 1.81 + y * up, -0.036]); if (hand * up < 0) q.reverse(); face(...q, [0, 0, -1], PAINT.white, 0.4); } return out; }
  box(-0.42, 0.55, -0.03, 0.42, 1.55, 0.03, PAINT.white, 0.35); for (const x of [-0.3, 0.3]) box(x - 0.03, -0.12, 0.03, x + 0.03, 0.75, 0.08, PAINT.pale, 0.3);
  for (let j = 0; j < bars; j++) face([0.36, 0.72 + 0.27 * j, -0.036], [-0.36, 0.60 + 0.27 * j, -0.036], [-0.36, 0.74 + 0.27 * j, -0.036], [0.36, 0.86 + 0.27 * j, -0.036], [0, 0, -1], PAINT.red, 0.4);
  return out;
}

// ground(x, z): the height of the land. material: that of the props (its shader works in the world's axes, so the corners are written in them)
export function createBoards({ way, ground, material }) {
  const boards = [], all = { position: [], normal: [], aTint: [], aLook: [], index: [] };
  const part = (name) => way.things.find((one) => one.name === name), add = (one) => { for (const name of ['position', 'normal', 'aTint', 'aLook']) for (const v of one[name]) all[name].push(v); };
  for (const bend of COUNTED.map(part)) { const side = -bend.hand; for (let bars = 1; bars <= 3; bars++) {
    const s = track.wrap(way, bend.from - EVERY * bars), p = track.placeAt(way, s, side * Math.min(track.wallAt(way, s, side) - 1.5, track.HALF + 4.9)), one = shape(bars), from = all.position.length / 3;
    boards.push({ s, bars, side, one, from, count: one.position.length / 3, home: new THREE.Vector3(p.y, ground(p.y, p.x), p.x), turned: p.heading, at: new THREE.Vector3(), q: new THREE.Quaternion(), v: new THREE.Vector3(), spin: new THREE.Vector3(), state: 'stands', time: 0 });
    add(one); for (const i of one.index) all.index.push(from + i);
  } }
  // the arrows never move, so their corners are written once; each looks back to where one comes from
  const arrows = []; for (const [name, every] of Object.entries(ARROWS)) { const bend = part(name), many = Math.max(2, Math.round((bend.to - bend.from) / every)); for (let k = 0; k < many; k++) {
    const s = bend.from + (bend.to - bend.from) * (k + 0.5) / many, side = -bend.hand, p = track.placeAt(way, s, side * (track.wallAt(way, s, side) + 0.95)), back = track.placeAt(way, s - 24, 0), one = shape(0, bend.hand), from = all.position.length / 3, turned = Math.atan2(p.y - back.y, p.x - back.x), sin = Math.sin(turned), cos = Math.cos(turned), low = ground(p.y, p.x);
    for (const [list, move] of [[one.position, true], [one.normal, false]]) for (let i = 0; i < list.length; i += 3) { const x = list[i], z = list[i + 2]; list[i] = x * cos + z * sin + (move ? p.y : 0); list[i + 1] += move ? low : 0; list[i + 2] = z * cos - x * sin + (move ? p.x : 0); }
    arrows.push({ s, side, x: p.y, z: p.x, hand: bend.hand }); add(one); for (const i of one.index) all.index.push(from + i); } }
  const geometry = new THREE.BufferGeometry(); for (const [name, size] of [['position', 3], ['normal', 3], ['aTint', 4], ['aLook', 3]]) geometry.setAttribute(name, new THREE.BufferAttribute(new Float32Array(all[name]), size)); geometry.setIndex(all.index);
  const mesh = new THREE.Mesh(geometry, material), V = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = geometry.attributes.position, N = geometry.attributes.normal; mesh.name = 'drive-boards'; mesh.frustumCulled = false;
  const MIDDLE = 1.05; // it turns about the middle of the plate
  function write(b) { const { one, from, count } = b; for (let i = 0; i < count; i++) { V.fromArray(one.position, 3 * i); V.y -= MIDDLE; V.applyQuaternion(b.q).add(b.at); P.setXYZ(from + i, V.x, V.y, V.z); V.fromArray(one.normal, 3 * i).applyQuaternion(b.q); N.setXYZ(from + i, V.x, V.y, V.z); } P.needsUpdate = N.needsUpdate = true; }
  function stand(b) { b.state = 'stands'; b.time = 0; b.q.setFromAxisAngle(Y, b.turned); b.at.copy(b.home); b.at.y += MIDDLE; write(b); }
  boards.forEach(stand);
  const met = (b, c) => { const dx = b.home.x - c.x, dz = b.home.z - c.z, f = Math.sin(c.heading), g = Math.cos(c.heading), along = dx * f + dz * g, left = dx * g - dz * f; return along > -1.3 && along < 1.7 && Math.abs(left) < 1.12 ? left || 0.01 : 0; };
  // cars: { x, z, heading, speed }, the visitor's first. eye: where one looks from. Says how hard the visitor's car met one (0: not at all).
  function update(dt, cars, eye) {
    let hard = 0; if (dt <= 0) return hard;
    for (const [i, b] of boards.entries()) {
      if (b.state === 'stands') { for (const [k, c] of cars.entries()) { const left = met(b, c); if (!left || Math.abs(c.speed) < 0.6) continue; // it goes up, on and to the outside, out of the way of whoever follows
          const f = Math.sin(c.heading), g = Math.cos(c.heading), v = c.speed, out = Math.sign(left) * (1.2 + 0.09 * Math.abs(v)); b.state = 'flies'; b.time = 0; b.v.set(f * v * 0.72 + g * out, 1.2 + 0.11 * Math.abs(v), g * v * 0.72 - f * out); b.spin.set(g, 0, -f).multiplyScalar(-(2 + 0.22 * v)).add(V.set(0, (i % 2 ? 1 : -1) * (1 + 0.06 * v), 0)); if (k === 0) hard = Math.max(hard, Math.min(1, Math.abs(v) / 30)); break; } if (b.state === 'stands') continue; }
      b.time += dt; if (b.state === 'lies') { if (b.time > AGAIN && b.home.distanceTo(eye) > FAR && b.at.distanceTo(eye) > FAR) stand(b); continue; }
      b.v.y -= 9.81 * dt; b.v.multiplyScalar(Math.exp(-0.35 * dt)); b.at.addScaledVector(b.v, dt); const turn = b.spin.length(); if (turn > 1e-3) b.q.premultiply(Q.setFromAxisAngle(V.copy(b.spin).divideScalar(turn), turn * dt)).normalize();
      V.set(0, 0, 1).applyQuaternion(b.q); const upright = Math.sqrt(Math.max(0, 1 - V.y * V.y)), low = ground(b.at.x, b.at.z) + 0.05 + 0.48 * upright; if (b.at.y < low) { // down: it slides, and falls flat
        b.at.y = low; if (b.v.y < 0) b.v.y *= -0.28; const slow = Math.exp(-3.2 * dt); b.v.x *= slow; b.v.z *= slow; b.spin.multiplyScalar(Math.exp(-7 * dt)); E.setFromQuaternion(b.q, 'YXZ'); E.x += (Math.PI / 2 * (E.x < 0 ? -1 : 1) - E.x) * Math.min(1, 7 * dt); b.q.setFromEuler(E);
        if (b.time > 0.8 && Math.hypot(b.v.x, b.v.z) < 0.4 && upright < 0.06) b.state = 'lies'; }
      write(b); if (b.time > 6) b.state = 'lies';
    }
    return hard;
  }
  return { mesh, boards, arrows, update, reset() { for (const b of boards) if (b.state !== 'stands') stand(b); }, dispose() { geometry.dispose(); mesh.removeFromParent(); } };
}
