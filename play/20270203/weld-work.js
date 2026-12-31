// TIG Master: the workpiece. Seven practice pieces of our own, each two cut pieces of plain steel (or a tube) set together as its joint wants it, drawn as thick as the rules say they are.
import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { SEAM, MARGIN } from './weld-core.js';
import { UNIT, SCALE, ENDS, placeOf } from './weld-place.js';
import { heated, beadMaterial } from './weld-shade.js';

const EDGE = 0.5, LONG = (ENDS[1] - ENDS[0]) * SCALE; // drawn mm: the edges are broken a little, as after a file; how long the pieces are
const norm = (x, y) => { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
// The outline of either piece across the seam, in drawn mm: [toward the visitor, up].
function outline(p, j, side) {
  const t = p.thick[side] * SCALE, g = p.gap * SCALE, wide = j.wide[side], way = side ? j.b : j.a, into = side ? j.bIn : j.aIn, at = (d, i) => [way[0] * d + into[0] * i, way[1] * d + into[1] * i];
  if (p.joint === 'butt') return [at(g / 2, 0), at(wide, 0), at(wide, t), at(g / 2, t)];
  if (p.joint === 'corner') return [at(g / 2, 0), at(wide, 0), at(wide, t), at(t + g / 2, t)]; // (mitred, so that both meet under the seam)
  if (!side) return [[-(j.behind || 0), 0], [wide, 0], [wide, -t], [-(j.behind || 0), -t]];
  if (p.joint === 'lap') return [[-wide, g], [0, g], [0, t], [-wide, t]];
  return [[-t, g], [0, g], [0, wide], [-t, wide]];
}
export function createWork({ own, uniforms }) {
  const group = new THREE.Group(), steel = (side) => own(heated(new THREE.MeshStandardMaterial({ color: new THREE.Color(0.40, 0.405, 0.41), roughness: 0.44, metalness: 0.86 }), uniforms, { side }));
  const sides = [-1, 1].map((sign) => ({ uDir: { value: new THREE.Vector2(1, 0) }, uIn: { value: new THREE.Vector2(0, -1) }, uTurn: { value: 0 }, uSide: { value: sign }, uCup: { value: new THREE.Vector4() }, uRodWay: { value: new THREE.Vector2() } }));
  const plate = new THREE.Mesh(new THREE.BufferGeometry(), steel(sides[0])), tab = new THREE.Mesh(new THREE.BufferGeometry(), steel(sides[1])), hinge = new THREE.Group(); plate.name = 'piece A'; tab.name = 'piece B'; hinge.add(tab); group.add(plate, hinge);
  for (const one of [plate, tab]) one.castShadow = one.receiveShadow = true;
  // the bead: a net over the seam, bent into shape by the rules' own stations
  const net = (nx, nu, from, to) => { const at = new Float32Array((nx + 1) * (nu + 1) * 3), index = []; let k = 0; for (let i = 0; i <= nx; i++) for (let j = 0; j <= nu; j++) { at[k++] = from + (to - from) * i / nx; at[k++] = -1.18 + 2.36 * j / nu; at[k++] = 0; } for (let i = 0; i < nx; i++) for (let j = 0; j < nu; j++) { const a = i * (nu + 1) + j, b = a + nu + 1; index.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = own(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.BufferAttribute(at, 3)); g.setIndex(index); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), SEAM * UNIT); return g; };
  const bead = new THREE.Mesh(net(576, 26, 0, SEAM), own(beadMaterial(uniforms))), pool = new THREE.Mesh(net(72, 34, 0, 1), own(beadMaterial(uniforms, { pool: true })));
  for (const one of [bead, pool]) { one.receiveShadow = true; one.frustumCulled = false; group.add(one); }

  // a straight piece: its outline along the seam, both ends filed; a round one is turned about the tube's axis
  const straight = (points) => { const s = new THREE.Shape(points.map(([z, y]) => new THREE.Vector2(-z, y))), g = new THREE.ExtrudeGeometry(s, { depth: LONG - 2 * EDGE, bevelEnabled: true, bevelThickness: EDGE, bevelSize: 0.22, bevelOffset: -0.22, bevelSegments: 2 }); g.translate(0, 0, -LONG / 2 + EDGE); g.rotateY(Math.PI / 2); return toCreasedNormals(g, 0.35); }; // (shape x is -z, so that turning it lays the outline the right way round)
  const turned = (points, R) => { const pts = [...points, points[0]].map(([z, y]) => new THREE.Vector2(R + z, y)), g = new THREE.LatheGeometry(pts, 128); g.translate(0, 0, -R); return toCreasedNormals(g, 0.35); };
  const flange = (p, j, R) => { const t = p.thick[0] * SCALE, w = R + j.wide[0], r = 9, s = new THREE.Shape(); s.moveTo(-w + r, -w); s.lineTo(w - r, -w); s.absarc(w - r, -w + r, r, -Math.PI / 2, 0); s.lineTo(w, w - r); s.absarc(w - r, w - r, r, 0, Math.PI / 2); s.lineTo(-w + r, w); s.absarc(-w + r, w - r, r, Math.PI / 2, Math.PI); s.lineTo(-w, -w + r); s.absarc(-w + r, -w + r, r, Math.PI, 1.5 * Math.PI);
    s.holes.push(new THREE.Path().absarc(0, 0, R - 11, 0, 2 * Math.PI, true)); const g = new THREE.ExtrudeGeometry(s, { depth: t - 2 * EDGE, bevelEnabled: true, bevelThickness: EDGE, bevelSize: EDGE, bevelOffset: -EDGE, bevelSegments: 2, curveSegments: 48 }); g.translate(0, 0, -t + EDGE); g.rotateX(-Math.PI / 2); g.translate(0, 0, -R); return toCreasedNormals(g, 0.35); };
  let place = null, low = 0;
  return { group, plate, tab, hinge, bead, pool, get place() { return place; }, get low() { return low; },
    // another piece on the bench
    lay(p, lean) {
      place = placeOf(p); const j = place.joint, R = place.R / UNIT, scale = (g) => g.scale(UNIT, UNIT, UNIT), swap = (mesh, g) => { mesh.geometry.dispose(); mesh.geometry = scale(g); };
      swap(plate, j.round ? flange(p, j, R) : straight(outline(p, j, 0))); swap(tab, j.round ? turned(outline(p, j, 1).map(([z, y]) => [z, y]), R) : straight(outline(p, j, 1)));
      for (const one of [plate, tab]) one.geometry.computeBoundingBox(); low = Math.min(plate.geometry.boundingBox.min.y, tab.geometry.boundingBox.min.y);
      const U = uniforms, flat = j.out[1] > 0.99; U.uDirA.value.set(...j.a); U.uDirB.value.set(...j.b); U.uBack.value.set(...j.bIn); U.uFold.value = j.fold ? p.thick[1] * SCALE : 0; U.uOpenWay.value.set(...j.out); U.uGap.value = p.gap; U.uRound.value = R; U.uThin.value = Math.min(...p.thick) * SCALE; U.uCrack.value = 0;
      sides.forEach((u, i) => { const way = i ? j.b : j.a, on = (v) => [v[0], v[2] * way[0] + v[1] * way[1]]; u.uDir.value.set(...way); u.uIn.value.set(...(i ? j.bIn : j.aIn)); u.uTurn.value = i && j.fold ? 1 : 0; u.uCup.value.set(...norm(...on(lean.torch)), ...norm(...on(lean.hand))); u.uRodWay.value.set(...norm(...on(lean.rod))); });
      this.bend(0); return flat;
    },
    // the bend test: piece B goes over about the joint, `angle` in degrees; crack: how far the bead has let go where it never held (drawn mm)
    bend(angle, crack = 0) {
      const j = place.joint, [way, most] = j.bend, a = way * Math.min(angle, most) * Math.PI / 180, turn = ([z, y]) => [z * Math.cos(a) - y * Math.sin(a), z * Math.sin(a) + y * Math.cos(a)]; // (a turn in the plane across the seam: from the visitor upwards is positive)
      hinge.rotation.x = -a; uniforms.uDirB.value.set(...turn(j.b)); uniforms.uBack.value.set(...turn(j.bIn)); uniforms.uCrack.value = crack;
    },
    dispose() { plate.geometry.dispose(); tab.geometry.dispose(); },
  };
}
export { MARGIN };
