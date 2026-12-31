// HEAVY DUTY (aura): the works put together and lit: what stands (aura-world.js) with the light worked out here when the game loads, the doors, the trucks without drivers, the cones, the lamps, the trees behind the walls.
import * as THREE from 'three';
import { BOXES, CONES, DOCK, GATES, TRUCKS, gateAt } from './aura-course.js';
import { KIND, TINT, createMirror, createWorks, onFloor } from './aura-shade.js';
import { HUE, buildBeacon, buildCone, buildGate, buildTruck, buildWorks, woods } from './aura-world.js';
import { createAir } from './jet-air.js';
import { realShade, realTrees } from './jet-real.js';
import { LIGHT, createLightRoom, surface } from './light-room.js';
import { createShades, floorTouch } from './light-touch.js';

const V3 = THREE.Vector3, UP = new V3(0, 1, 0), PI = Math.PI;

export function createScene({ ctx, scene, sky, plants, surfaces: [concrete, asphalt] }) {
  const { own, renderer, lowTier: low } = ctx, air = createAir({ ctx, scene, renderer, sky }), grain = surface(renderer, own), made = buildWorks(), group = new THREE.Group(); group.name = 'aura-works'; scene.add(group); scene.environmentIntensity = 0.62; scene.fog.density = 0.004;
  const still = createWorks({ own, textures: grain }), moving = createWorks({ own, textures: grain, thins: false }), marks = own(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  const add = (g, m, cast = false) => { const mesh = new THREE.Mesh(own(g), m); mesh.castShadow = cast; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; group.add(mesh); return mesh; };
  const works = add(made.geometry, still), lines = add(made.marks, marks); works.name = 'aura-works-still'; lines.renderOrder = 0.5;
  // the floors: painted in the halls, tar in the yard
  const mirror = low ? null : createMirror({ own, renderer }), shared = mirror?.shared ?? { uMirror: { value: null }, uMirrorTo: { value: new THREE.Matrix4() }, uMirrorHow: { value: new THREE.Vector2(0, 7.5) }, uFloorAt: { value: 0 } }, floor = (color, rough) => own(new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0 }));
  const mats = { shop: floor('#c3ccd2', 0.5), store: floor('#bcc9d4', 0.5), yard: floor('#ffffff', 0.9) }; onFloor(mats.shop, { shared, shine: 0.12, key: 's' }); onFloor(mats.store, { shared, shine: 0.12, key: 't' }); onFloor(mats.yard, { shared, wet: true, key: 'y' });
  concrete.dress(mats.shop, { plane: 'top', share: 0, keepRough: true, bump: 0.5 }); concrete.dress(mats.store, { plane: 'top', turn: 23, share: 0, keepRough: true, bump: 0.5 }); asphalt.dress(mats.yard, { plane: 'top' });
  const floors = { shop: add(made.floors.shop, mats.shop), store: add(made.floors.store, mats.store), yard: add(made.floors.yard, mats.yard) };
  const lawn = new THREE.Mesh(own(new THREE.PlaneGeometry(900, 900).rotateX(-PI / 2)), own(new THREE.MeshStandardMaterial({ color: '#6f9a34', roughness: 1 }))); lawn.position.y = -0.06; lawn.updateMatrix(); lawn.matrixAutoUpdate = false; group.add(lawn);

  // ---- what moves
  const gateShape = own(buildGate()), gates = GATES.map((g) => { const m = new THREE.Mesh(gateShape, moving); m.position.set(g.x, 0, g.z); m.castShadow = m.receiveShadow = true; scene.add(m); return m; });
  const signal = GATES.map((g) => { const m = own(new THREE.MeshBasicMaterial({ color: '#19ff6a' })), bar = own(new THREE.BoxGeometry(0.06, 0.1, g.w * 0.8)); for (const s of [-1, 1]) { const one = new THREE.Mesh(bar, m); one.position.set(g.x + s * 0.21, g.high + 0.62, g.z); scene.add(one); } return m; });
  const lampShape = own(buildBeacon()), beacons = GATES.map((g) => [-1, 1].map((s) => { const m = new THREE.Mesh(lampShape, moving); m.position.set(g.x + s * 0.32, g.high + 0.8, g.z); scene.add(m); return m; }));
  const truckShape = own(buildTruck()), trucks = TRUCKS.map(() => { const m = new THREE.Mesh(truckShape, moving); m.castShadow = m.receiveShadow = true; scene.add(m); return m; });
  const cones = own(new THREE.InstancedMesh(own(buildCone()), moving, CONES.length)), loose = CONES.map(() => null); cones.castShadow = cones.receiveShadow = true; cones.frustumCulled = false; scene.add(cones);
  const shades = createShades({ own, count: 6 }); scene.add(shades.mesh);

  // ---- trees behind the walls
  const list = woods(), leaf = own(new THREE.InstancedBufferGeometry()); { const q = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0); leaf.index = q.index; leaf.attributes = q.attributes; leaf.instanceCount = list.length; leaf.setAttribute('aAt', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap(([x, y, z, s]) => [x, y, z, s])), 4)); leaf.setAttribute('aSort', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap(([, , , , k, r]) => [k, r])), 2)); }
  const grove = new THREE.Mesh(leaf, own(realTrees({ plants, sun: air.sunWay, light: LIGHT }))); grove.frustumCulled = false; scene.add(grove);

  // ---- the light: the sun through the long windows and the roofs, and what the walls and floors throw back
  const c = air.sun.color, i = air.sun.intensity, room = createLightRoom({ renderer, own, box: [new V3(-37, -0.3, -23), new V3(37, 7.9, 25)], sun: { way: air.sunWay, color: [c.r * i, c.g * i, c.b * i] }, environment: scene.environment, strength: scene.environmentIntensity, calm: 0.92, tint: TINT,
    things: [{ mesh: works }, { mesh: floors.shop, albedo: [0.42, 0.45, 0.48], solid: true, shadow: false }, { mesh: floors.store, albedo: [0.42, 0.45, 0.48], shadow: false }, { mesh: floors.yard, albedo: [0.10, 0.10, 0.105], shadow: false }].map((one) => ({ ...one })), ...(low ? { cell: 2.0, tall: 1.6, sharp: 2048, rays: 48, layers: 6, wide: 256 } : { cell: 1.25, tall: 1.1, layers: 9 }) });
  Object.assign(grove.material.uniforms, room.uniforms);
  const touch = low ? null : { low: floorTouch({ renderer, own, box: [-34, -20, 34, 21.6], y: 0, reach: 0.5, tall: 2, size: 2048, things: [works] }), high: floorTouch({ renderer, own, box: [14, -18, 34, 8], y: DOCK, reach: 0.5, tall: 2, size: 1024, things: [works] }) };
  room.wear(still, { mirrored: true }); room.wear(moving, { mirrored: low ? false : 'near' }); room.wear(marks, { mirrored: false }); room.wear(lawn.material, { mirrored: false }); for (const m of Object.values(mats)) room.wear(m, { mirrored: 'near' }); if (touch) { touch.low.wear(mats.shop); touch.low.wear(mats.yard); touch.high.wear(mats.store); }

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new V3(), e = new THREE.Euler(), ONE = new V3(1, 1, 1), colour = { go: new THREE.Color(0.02, 1.6, 0.28), soon: new THREE.Color(2.4, 1.0, 0.05), stop: new THREE.Color(2.4, 0.06, 0.03), dark: new THREE.Color(0.12, 0.05, 0.01) };
  const standCone = (k) => { const [x, z] = CONES[k]; loose[k] = null; cones.setMatrixAt(k, m4.makeTranslation(x, x > 14 && z < 8 ? DOCK : 0, z)); cones.instanceMatrix.needsUpdate = true; }; CONES.forEach((_, k) => standCone(k));
  return { air, room, group, works, still, moving, grain, mirror, shades, trucks, gates, cones, cost: room.cost, faces: made.faces,
    wear(material, how = { mirrored: low ? false : 'near' }) { room.wear(material, how); return material; },
    reset() { CONES.forEach((_, k) => standCone(k)); },
    knockCone(k, vx, vz) { const [x, z] = CONES[k], v = Math.hypot(vx, vz) || 1; loose[k] = { x, z, y: x > 14 && z < 8 ? DOCK : 0, floor: x > 14 && z < 8 ? DOCK : 0, vx: vx * 1.05 + 0.5 * Math.sin(k), vz: vz * 1.05 + 0.5 * Math.cos(k), vy: 1.6 + 0.25 * v, a: 0, w: 3 + 1.6 * v, way: Math.atan2(vx, vz), rest: false }; },
    draw({ time, doors = 0, truckPoses, robot, dt }) {
      GATES.forEach((g, k) => { const { shut, warns } = gateAt(g, time, doors), blink = Math.sin(time * 14) > 0; gates[k].position.y = g.high * (1 - shut) + 0.004; signal[k].color.copy(shut > 0.05 ? colour.stop : warns ? (blink ? colour.soon : colour.dark) : colour.go); beacons[k].forEach((lamp) => { lamp.visible = !(warns || shut > 0.02) || blink; }); });
      trucks.forEach((one, k) => { const t = truckPoses[k]; one.position.set(t.x, t.x > 14 && t.z < 8 ? DOCK : 0, t.z); one.rotation.y = t.h; shades.set(1 + k, { x: t.x, y: one.position.y + 0.004, z: t.z, heading: t.h, wide: 0.95, deep: 2.2, soft: 0.16, dark: 0.62 }); });
      let any = false; loose.forEach((o, k) => { if (!o || o.rest) return; any = true; const h = Math.min(dt, 0.05); o.vy -= 9.81 * h; o.x += o.vx * h; o.z += o.vz * h; o.y += o.vy * h; o.a += o.w * h; if (o.y < o.floor + 0.10 * Math.abs(Math.sin(o.a))) { o.y = o.floor + 0.10 * Math.abs(Math.sin(o.a)); if (o.vy < 0) o.vy *= -0.32; o.vx *= 0.72; o.vz *= 0.72; o.w *= 0.7; if (Math.hypot(o.vx, o.vz) < 0.12) { o.rest = true; o.a = (Math.floor(o.a / PI) + 0.5) * PI; o.y = o.floor + 0.13; } } q.setFromEuler(e.set(o.a, o.way, 0, 'YXZ')); cones.setMatrixAt(k, m4.compose(p.set(o.x, o.y, o.z), q, ONE)); }); if (any) cones.instanceMatrix.needsUpdate = true;
    } };
}
