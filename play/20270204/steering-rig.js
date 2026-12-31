// The project's own steering system, in the finishes of its page (the published package): hand wheel, shafts and joints, rack. The hand turns the wheel
// and the two upper shafts, what gets through the free play turns the lower shaft and moves the rack. Round the wheel lie a scale and two needles, the
// wheel's and the rack's, and light between them while the free play is being taken up; round the rack's needle a window in the colour of the free play, as wide as that is. Shows things; no rules, no input.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { steeringShaftAngles } from '../../studio-steering-motion.js?v=page-integrated-20260930';
import { RACK_PER_RADIAN } from './race-insets.js';

const DEG = Math.PI / 180, GROUPS = ['fixed_frame', 'wheel_and_upper_shaft', 'middle_shaft_and_yokes', 'lower_shaft_and_yoke', 'rack_and_tie_rod_ends'];

// Parts that move together and wear the same finish become one shape: 70 parts, about 20 to draw.
function gather(model, own) {
  const { root, nodes, manifest } = model, inside = new THREE.Matrix4(), sets = new Map(), axes = manifest.source.motionReport.shaftAxes;
  const pivots = GROUPS.map((name) => { const g = new THREE.Group(); g.name = name; g.matrixAutoUpdate = false; return g; }), base = new THREE.Group(); base.quaternion.copy(root.quaternion); base.add(...pivots);
  for (const mesh of nodes) {
    if (!mesh.visible) continue; const part = Math.max(0, GROUPS.indexOf(mesh.userData.group)), { geometry, material } = mesh; mesh.updateMatrix(); inside.copy(mesh.matrix);
    const names = Object.keys(geometry.attributes).filter((name) => !/^morph/.test(name)).sort(), key = `${part}|${[material].flat().map((m) => m.uuid)}|${names}|${!!geometry.index}|${names.map((n) => geometry.attributes[n].itemSize + geometry.attributes[n].array.constructor.name)}`;
    if (!sets.has(key)) sets.set(key, { part, material, shapes: [], shadow: mesh.castShadow }); const shape = geometry.clone().applyMatrix4(inside); if (Array.isArray(material)) sets.set(`${key}|${mesh.name}`, { part, material, shapes: [shape], shadow: mesh.castShadow }); else sets.get(key).shapes.push(shape);
  }
  for (const { part, material, shapes, shadow } of sets.values()) { if (!shapes.length) continue; const shape = shapes.length === 1 ? shapes[0] : mergeGeometries(shapes, false); if (shape !== shapes[0]) for (const one of shapes) one.dispose(); own.push(shape); const mesh = new THREE.Mesh(shape, material); mesh.castShadow = shadow; mesh.receiveShadow = true; mesh.frustumCulled = false; pivots[part].add(mesh); }
  root.removeFromParent(); return { base, pivots, axes };
}

// A flat piece of a ring, in degrees clockwise from the top.
const arc = (inner, outer, from, to, steps = 60) => new THREE.RingGeometry(inner, outer, steps, 1, (90 - to) * DEG, (to - from) * DEG);
function needle(inner, outer, wide) { const s = new THREE.Shape(); s.moveTo(-wide / 2, outer); s.lineTo(wide / 2, outer); s.lineTo(wide * 0.16, inner); s.lineTo(-wide * 0.16, inner); return new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2, steps: 1 }); }

// (its lighter copy of the published package: a third of the triangles and of the bytes)
export const RIG = 'assets/play/20270119/steering/rig.5e7b637eb0fdc922.json';
// model: await ctx.models.detail('steering', { from: RIG }). Units are the package's: about 3 across the rack, the hand wheel 1.35 across.
export function createSteeringRig({ model }) {
  const own = [], keep = (o) => { own.push(o); return o; }, { base, pivots, axes } = gather(model, own), root = new THREE.Group(); root.name = 'steering-rig'; root.add(base);
  const shafts = axes.map(({ point, direction }) => ({ point: new THREE.Vector3(...point), axis: new THREE.Vector3(...direction).normalize() })), bends = [0, 1].map((k) => axes[k].direction.reduce((sum, v, c) => sum + v * axes[k + 1].direction[c], 0));
  // the wheel's face: its middle, and the frame x right, y up, z to the driver
  const face = new THREE.Group(), middle = new THREE.Vector3(axes[0].point[0], axes[0].point[2], -axes[0].point[1]), out = new THREE.Vector3(axes[0].direction[0], axes[0].direction[2], -axes[0].direction[1]).normalize(), right = new THREE.Vector3(-1, 0, 0), up = new THREE.Vector3().crossVectors(out, right).normalize(); right.crossVectors(up, out);
  face.matrixAutoUpdate = false; face.matrix.makeBasis(right, up, out).setPosition(middle); root.add(face);
  const plain = (color, rough = 0.5, metal = 0, glow = 0) => keep(new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, emissive: color, emissiveIntensity: glow, side: THREE.DoubleSide })), add = (shape, material, z, parent = face) => { const o = new THREE.Mesh(keep(shape), material); o.position.z = z; parent.add(o); return o; };
  // the scale lies a little behind the wheel, so that the wheel's own rim passes in front of it
  // (a small one for the run, a larger one for the hand game)
  const BACK = -0.04, STEPS = 24, plate = plain(0x10161d, 0.55, 0.3), ivory = plain(0xf4f7fa, 0.5, 0, 0.55), quiet = plain(0x8b97a4, 0.6, 0, 0.3), orange = plain(0xff6a1f, 0.5, 0, 0.75), light = keep(new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff7a2a).multiplyScalar(1.3), transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }));
  const dials = [[45, 0.745, 0.925], [90, 0.80, 1.12]].map(([end, inner, outer]) => {
    const dial = new THREE.Group(), ticks = [], deep = outer - inner; face.add(dial); add(arc(inner, outer, -end - 5, end + 5, 96), plate, BACK, dial); add(arc(outer, outer + 0.012, -end - 5, end + 5, 96), quiet, BACK + 0.004, dial);
    for (let a = -end; a <= end; a += 5) { const long = deep * (a === 0 ? 0.42 : a % 15 ? 0.15 : 0.27), wide = a === 0 ? 0.016 : 0.0085; ticks.push(new THREE.PlaneGeometry(wide, long).translate(0, outer - 0.008 - long / 2, 0).applyMatrix4(new THREE.Matrix4().makeRotationZ(-a * DEG))); } add(mergeGeometries(ticks), quiet, BACK + 0.005, dial); for (const t of ticks) t.dispose();
    // the rack's needle and, over it, the wheel's; light between them
    const hands = [0, 1].map((k) => add(needle(inner + 0.004, outer - 0.004, k ? 0.030 : 0.022), k ? orange : ivory, BACK + (k ? 0.012 : 0.020), dial)), shape = keep(new THREE.BufferGeometry()), at = new THREE.BufferAttribute(new Float32Array((STEPS + 1) * 6), 3), index = [];
    for (let k = 0; k < STEPS; k++) index.push(2 * k, 2 * k + 1, 2 * k + 2, 2 * k + 2, 2 * k + 1, 2 * k + 3); at.setUsage(THREE.DynamicDrawUsage); shape.setIndex(index); shape.setAttribute('position', at); const gap = new THREE.Mesh(shape, light); gap.frustumCulled = false; gap.position.z = BACK + 0.010; dial.add(gap);
    const pane = shape.clone(), glass = keep(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false })), spot = pane.getAttribute('position'), window_ = new THREE.Mesh(keep(pane), glass); window_.frustumCulled = false; window_.position.z = BACK + 0.007; dial.add(window_);
    return { end, dial, glass, set(wheel, column, play) {
      window_.visible = play > 0; if (play > 0) { const low = inner + 0.004, high = outer - 0.004; for (let k = 0; k <= STEPS; k++) { const t = (column + play * (k / STEPS - 0.5)) * DEG, s = Math.sin(t), q = Math.cos(t); spot.setXYZ(2 * k, s * low, q * low, 0); spot.setXYZ(2 * k + 1, s * high, q * high, 0); } spot.needsUpdate = true; }
      hands[0].rotation.z = -wheel * DEG; hands[1].rotation.z = -column * DEG; const wide = wheel - column, low = inner + 0.02, high = outer - 0.02;
      for (let k = 0; k <= STEPS; k++) { const t = (column + wide * k / STEPS) * DEG, s = Math.sin(t), q = Math.cos(t); at.setXYZ(2 * k, s * low, q * low, 0); at.setXYZ(2 * k + 1, s * high, q * high, 0); } at.needsUpdate = true; gap.visible = Math.abs(wide) > 0.15; } };
  });
  const T = new THREE.Matrix4(), turn = (pivot, { point, axis }, angle) => { pivot.matrix.makeTranslation(point.x, point.y, point.z).multiply(T.makeRotationAxis(axis, angle)).multiply(T.makeTranslation(-point.x, -point.y, -point.z)); };
  const point = new THREE.Vector3(), edge = new THREE.Vector3();
  const rig = {
    root, pivots, face, middle,
    scale(end) { for (const one of dials) one.dial.visible = one.end === end; }, // degrees to each side: 45 or 90
    // the colour of the window that shows the free play
    tone(color) { for (const one of dials) one.glass.color.set(color); },
    // wheel: the hand's angle; column: what gets through; play: the free play, 0 to show no window. Degrees, plus to the right, as in the rules.
    set(wheel, column, play = 0) {
      const hand = -wheel * DEG, low = -column * DEG, [a, b] = steeringShaftAngles(hand, bends), c = steeringShaftAngles(low, bends)[2];
      turn(pivots[1], shafts[0], a); turn(pivots[2], shafts[1], b); turn(pivots[3], shafts[2], c); pivots[4].matrix.makeTranslation(RACK_PER_RADIAN * c, 0, 0); for (const pivot of pivots) pivot.matrixWorldNeedsUpdate = true;
      for (const one of dials) if (one.dial.visible) one.set(wheel, column, play);
    },
    // where the hand wheel is seen, in shares of the picture (0 to 1 from the top left), and how far its rim is from its middle, in shares of the height
    seen(camera) { root.updateWorldMatrix(true, true); point.copy(middle).applyMatrix4(root.matrixWorld).project(camera); const x = (point.x + 1) / 2, y = (1 - point.y) / 2; edge.set(0.68, 0, 0).applyMatrix4(face.matrixWorld).project(camera); return { x, y, radius: Math.hypot((edge.x - point.x) / 2 * camera.aspect, (edge.y - point.y) / 2) }; },
    dispose() { root.removeFromParent(); for (const one of own.splice(0)) one.dispose(); },
  };
  rig.scale(45); root.updateMatrixWorld(true); rig.set(0, 0); return rig;
}
