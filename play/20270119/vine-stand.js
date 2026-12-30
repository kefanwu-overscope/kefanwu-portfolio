// GROWTH SPURT: the project's own vessel at the mouth of the duct, sunk a little into the table: the published model as it stands in the room, without the short
// piece of body it ends in there, and with a spool that turns behind the milky wall. The strap of the body is what it winds up.
import * as THREE from 'three';
import { SPOOL } from './vine-core.js';
import { box, clamp, dress, flat, join, LOOK, mix, paintMaterial, rod, turned } from './vine-kit.js';

export const SCALE = 0.42, OUTLET = 0.15; // the model's units to the play's; the height at which the body comes out
const MODEL = { x: -1.16, y: 1.283 }, AXLE = 0.11; // in the model: where its outlet is, and its spool's axle
export async function createStand(models) {
  const { root } = await models.room('vineRobot'), group = new THREE.Group(), holder = new THREE.Group(), sunk = OUTLET - MODEL.y * SCALE;
  // its opaque parts wear one material here, each in its own finish; the milky wall stays by itself
  const solid = [], gone = []; root.updateMatrixWorld(true); root.traverse((o) => { if (!o.isMesh) return; const { material: m, geometry } = o; if (/pail/i.test(m.name)) { o.renderOrder = 8; m.opacity = 0.5; o.receiveShadow = true; return; } gone.push(o); if (/coated fabric|clear line/i.test(m.name)) return; const g = geometry.clone().applyMatrix4(o.matrixWorld); g.userData.small = /screw|gearbox|black printed|bamboo|bearing|motor/i.test(m.name.replace(/_/g, ' ')); solid.push(dress(g, { color: m.color.toArray(), rough: m.roughness, metal: m.metalness, glow: 0 })); });
  for (const o of gone) { o.removeFromParent(); o.geometry.dispose(); } solid.sort((a, b) => a.userData.small - b.userData.small); const large = solid.filter((g) => !g.userData.small).reduce((sum, g) => sum + g.index.count, 0); // screws and small parts stand last, so that a vessel far away goes without them
  const one = new THREE.Mesh(join(solid), paintMaterial()); one.castShadow = one.receiveShadow = true;
  holder.scale.setScalar(SCALE); holder.rotation.y = -Math.PI / 2; holder.position.set(0, sunk, -MODEL.x * SCALE); holder.add(root, one); group.add(holder);
  // the well it stands in, and the table's end behind it
  const deep = sunk - 0.004, paint = paintMaterial(), still = new THREE.Mesh(join([flat(1.62, 1.75, [0, deep, 0.86], LOOK.ink), ...[-1, 1].map((x) => box([0.04, 0.44, 1.76], [x * 0.81, deep / 2 - 0.02, 0.86], LOOK.white, { r: 0.012 })), box([1.66, 0.44, 0.04], [0, deep / 2 - 0.02, 1.74], LOOK.white, { r: 0.012 }), box([1.66, 0.44, 0.04], [0, deep / 2 - 0.03, 0.0], LOOK.white, { r: 0.012 }), box([1.58, 0.13, 0.03], [0, -0.0665, 0.017], LOOK.white, { r: 0.01 }),
    ...[-1, 1].map((x) => box([0.018, 0.018, 1.6], [x * 0.785, -0.03, 0.86], LOOK.lampCyan, { r: 0.008, soft: 1 })), box([1.5, 0.018, 0.018], [0, -0.03, 1.715], LOOK.lampCyan, { r: 0.008, soft: 1 })]), paint); still.receiveShadow = true; group.add(still);
  // the spool: two rims, and the strap on it with its light stitches
  const drum = new THREE.Group(), rims = new THREE.Mesh(join([turned([[0, -0.012], [0.243, -0.012], [0.246, 0], [0.243, 0.012], [0, 0.012]], [0, 0.12, 0], LOOK.ink), turned([[0, -0.012], [0.243, -0.012], [0.246, 0], [0.243, 0.012], [0, 0.012]], [0, -0.12, 0], LOOK.ink), rod(0.02, 0.9, 'y', [0, 0.05, 0], LOOK.steel)]), paint);
  const wound = new THREE.Mesh(join([rod(1, 0.21, 'y', [0, 0, 0], { ...LOOK.ink, rough: 0.7 }, { sides: 40 }), ...Array.from({ length: 9 }, (unused, i) => { const a = i / 9 * Math.PI * 2; return dress(new THREE.PlaneGeometry(0.035, 0.12), LOOK.pale, [Math.sin(a) * 1.004, 0, Math.cos(a) * 1.004], [0, a, 0]); })]), paint);
  drum.add(rims, wound); drum.position.set(0, OUTLET, (AXLE - MODEL.x) * SCALE); group.add(drum);
  return { group, shade(on) { one.castShadow = on; }, fine(on) { one.geometry.setDrawRange(0, on ? Infinity : large); }, height: 2.8 * SCALE + sunk, middle: (AXLE - MODEL.x) * SCALE, draw(turn, share) { drum.rotation.y = turn * SPOOL / 0.4; const r = mix(0.215, 0.12, clamp(share)); wound.scale.set(r, 1, r); } };
}

// The machine's own large picture, over the mouth of the duct, in the white frame of the hall's machine. Before the start it shows whom one is going to fetch, live, from the
// far end of the duct. target: what the second camera draws into.
export function createScreen() {
  const wide = 2.0, high = 1.25, target = new THREE.WebGLRenderTarget(640, 400, { type: THREE.HalfFloatType, samples: 4 }), group = new THREE.Group(), paint = paintMaterial();
  const frame = new THREE.Mesh(join([box([wide + 0.16, high + 0.16, 0.1], [0, 0, -0.056], LOOK.white, { r: 0.045 }), box([wide + 0.05, high + 0.05, 0.02], [0, 0, -0.004], LOOK.ink, { r: 0.008, soft: 1 }), box([wide + 0.1, 0.022, 0.022], [0, -high / 2 - 0.09, -0.02], LOOK.lampGreen, { r: 0.01, soft: 1 }),
    ...[-1, 1].map((x) => box([0.07, 1.5, 0.05], [x * (wide / 2 - 0.12), -high / 2 - 0.72, -0.09], LOOK.white, { r: 0.016, soft: 1 })), box([wide - 0.1, 0.06, 0.06], [0, -high / 2 - 0.16, -0.09], LOOK.white, { r: 0.016, soft: 1 })]), paint), picture = new THREE.Mesh(new THREE.PlaneGeometry(wide, high).translate(0, 0, 0.0075), new THREE.MeshBasicMaterial({ map: target.texture }));
  picture.material.color.setScalar(1.12); frame.castShadow = true; group.add(frame, picture); return { group, target, ratio: wide / high, dispose() { target.dispose(); } };
}
