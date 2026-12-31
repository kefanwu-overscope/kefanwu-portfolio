// HOT SEAT: the press brake: a bed with a slim die, a ram with a slim punch, as long as the line they bend. A machine of our own, without a maker's name; its measures are the ones the rules ask against (seat-fold.js, BRAKE).
import * as THREE from 'three';
import { BRAKE, seatOf } from './seat-fold.js';
import { K } from './seat-mesh.js';

const RAD = Math.PI / 180, V = THREE.Vector3;
export function createBrake({ own, accent }) {
  const group = new THREE.Group(), mat = (color, metalness, roughness, more) => own(new THREE.MeshStandardMaterial({ color, metalness, roughness, ...more })), steel = mat('#9aa0a6', 0.95, 0.30), dark = mat('#4a4f55', 0.9, 0.36), paint = mat('#333a42', 0.25, 0.5), base = mat('#23282e', 0.2, 0.5), trim = mat(accent, 0.1, 0.42), lamp = own(new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 4.9, 4.6) }));
  const add = (to, geometry, material, x, y, z, shadow = true) => { const m = new THREE.Mesh(own(geometry), material); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; to.add(m); return m; };
  const bar = (points) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(points.map(([z, y]) => new THREE.Vector2(z * K, y * K))), { depth: 1, bevelEnabled: false, curveSegments: 4 }); g.translate(0, 0, -0.5); g.rotateY(-Math.PI / 2); return own(g); }; // (drawn across, one unit long, lying along x)
  const h = BRAKE.punch, up = (h - BRAKE.tip) / BRAKE.slope, tall = BRAKE.high, w = BRAKE.die, d = BRAKE.deep;
  const punch = bar([[-BRAKE.tip, 0.4], [BRAKE.tip, 0.4], [h, up], [h, 58], [h - 3, 62], [h - 3, tall - 30], [h, tall - 26], [h, tall], [-h, tall], [-h, up]]), die = bar([[-9, 0], [0, -11], [9, 0], [w, 0], [w, -d + 16], [w - 3, -d + 13], [w - 3, -d], [-w + 3, -d], [-w + 3, -d + 13], [-w, -d + 16], [-w, 0]]);
  const MOST = 10, punches = new THREE.InstancedMesh(punch, steel, MOST), dies = new THREE.InstancedMesh(die, steel, MOST); for (const m of [punches, dies]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; } const ram = new THREE.Group(); ram.add(punches); group.add(ram, dies);
  const B = BRAKE.ram * K, D = BRAKE.bed * K, H = tall * K, L = 21;
  // the ram: a slab, the clamp that holds the punch, the lamp under its edge
  add(ram, new THREE.BoxGeometry(L, 0.42, 2 * B), dark, 0, H + 0.21, 0); add(ram, new THREE.BoxGeometry(L, 1.5, 2 * B * 0.92), paint, 0, H + 0.42 + 0.75, 0); add(ram, new THREE.BoxGeometry(L, 0.16, 2 * B * 1.5), base, 0, H + 2.0, 0); for (let i = -4; i <= 4; i++) add(ram, new THREE.BoxGeometry(0.12, 1.5, 0.2), base, i * 2.4, H + 1.17, B * 0.92 + 0.06, false); for (const x of [-7.4, 7.4]) { add(ram, new THREE.CylinderGeometry(0.42, 0.42, 9, 40), steel, x, H + 6.5, 0); add(group, new THREE.CylinderGeometry(0.95, 0.95, 7, 48), base, x, H + 8.2, 0); } add(ram, new THREE.BoxGeometry(L, 0.06, 0.02), trim, 0, H + 1.80, B * 0.92 + 0.01, false);
  const bolts = new THREE.InstancedMesh(own(new THREE.CylinderGeometry(0.075, 0.075, 0.09, 20)), steel, 40), M = new THREE.Matrix4(), Q = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)), P = new V(), S = new V(1, 1, 1); for (let i = 0; i < 40; i++) bolts.setMatrixAt(i, M.compose(P.set(((i % 20) - 9.5) * 1.02, i < 20 ? H + 0.21 : H + 0.21, i < 20 ? B : -B), Q, S)); ram.add(bolts);
  const light = add(ram, new THREE.BoxGeometry(12, 0.05, 0.05), lamp, 0, H + 0.03, B + 0.05, false); light.receiveShadow = false; const glow = new THREE.PointLight(0xf4f7ff, 30, 16, 1.4); glow.visible = false; glow.position.set(-1.8, 3.4, 5.2); group.add(glow); // (the light over the work, from the front: seat.js lends it the scene's one lamp)
  // the bed
  const y = -d * K; add(group, new THREE.BoxGeometry(L, 0.30, 2 * D), dark, 0, y - 0.15, 0); add(group, new THREE.BoxGeometry(L, 9, 2 * D * 0.94), paint, 0, y - 0.30 - 4.5, 0); add(group, new THREE.BoxGeometry(L, 0.07, 0.02), trim, 0, y - 0.62, D * 0.94 + 0.01, false); add(group, new THREE.BoxGeometry(L + 2.4, 0.4, 7), base, 0, y - 9.3, -0.6);
  for (const x of [-1, 1]) { add(group, new THREE.BoxGeometry(0.55, 22, 4.6), paint, x * (L / 2 + 0.3), 0, -1.6); add(group, new THREE.BoxGeometry(0.2, 22, 1.1), base, x * (L / 2 + 0.05), 0, 0.2); }
  const mark = own(new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 0.14, 0.06), transparent: true, opacity: 0.9, depthTest: false, depthWrite: false })), ring = new THREE.Mesh(own(new THREE.TorusGeometry(0.34, 0.03, 10, 48)), mark); ring.renderOrder = 9; ring.visible = false; group.add(ring);
  // how far the line has to go: a bright V at the end of the tools, each side at half the angle
  const aim = new THREE.Group(), ray = own(new THREE.MeshBasicMaterial({ color: new THREE.Color(accent).multiplyScalar(1.7), transparent: true, opacity: 0.95 })), arm = [1, -1].map((s) => { const h2 = new THREE.Group(), one = add(h2, new THREE.BoxGeometry(0.018, 0.022, 1), ray, 0, 0, s * 0.62, false); one.scale.z = 0.9; aim.add(h2); return h2; }); group.add(aim); let shown = '';
  return { group, ram, ring, trim, tool: steel, beam: dark, glow,
    aim(bend, on, sink) { aim.visible = on; if (!on) return; const half = bend.degrees * RAD / 2; aim.position.set(bend.long / 2 * K + 0.12, -sink, 0); arm[0].rotation.x = -half; arm[1].rotation.x = half; },
    // the tools for a line: as long as it is, in pieces with a hair between them
    tools(bend) { const half = bend.long / 2, long = 2 * (half - Math.min(BRAKE.end, bend.long * 0.12)) * K, key = long.toFixed(3); if (key === shown) return; shown = key; const n = Math.max(1, Math.min(MOST, Math.round(long / 0.62))), one = long / n; for (const m of [punches, dies]) { m.count = n; for (let i = 0; i < n; i++) m.setMatrixAt(i, M.compose(P.set((i + 0.5) * one - long / 2, 0, 0), Q.identity(), S.set(Math.max(0.04, one - 0.012), 1, 1))); m.instanceMatrix.needsUpdate = true; } },
    lift(v) { ram.position.y = v; },
    // how the work lies: the quaternion and the place of its group, for a line, with the side that is worked on toward the visitor (front 1) or away from him (-1)
    hold(part, amounts, bend, face, front, q, p) {
      const s = seatOf(part, amounts, bend, face), Y = new V(...s.z), Z = new V(...s.s).multiplyScalar(front), X = new V().crossVectors(Y, Z); M.makeBasis(X, Y, Z).transpose(); q.setFromRotationMatrix(M); const half = Math.abs((amounts[bend.name] || 0) * bend.degrees * RAD) / 2, sink = Math.min(9.5, 9 * Math.tan(half)) * K; p.set(...s.o).multiplyScalar(-K).applyQuaternion(q); p.y -= sink; return { sink, side: Math.sign(X.dot(new V(...s.a))) };
    },
    // which side of a line is the smaller one: that one lies toward the visitor
    frontOf(part, bend) { const kids = new Set([bend.name]); for (const b of part.bends) if (kids.has(b.of)) kids.add(b.name); let near = 0, far = 0; for (const [name, { ring: r }] of Object.entries(part.panels)) for (const [u, v] of r) { const d2 = (u - bend.at[0]) * bend.on[0] + (v - bend.at[1]) * bend.on[1]; if (kids.has(name)) near = Math.max(near, d2); else far = Math.max(far, -d2); } return near <= far ? 1 : -1; } };
}
