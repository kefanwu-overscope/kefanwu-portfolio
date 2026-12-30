// TIG Master: the workpiece. The steering rack's mount (a plate, two tabs that stand on it) in the outline of the published part, cut into the pieces it was welded from.
import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { SEAM } from './weld-core.js';
import { UNIT, MOUNT, OPEN, PART, TAB, HOLES, partX, partZ } from './weld-place.js';
import { heated, beadMaterial } from './weld-shade.js';

const M = MOUNT * UNIT, EDGE = 0.28; // (its edges are broken a little, as after a file)
export function createWork({ own, uniforms }) {
  const group = new THREE.Group(), steel = (tab, turn) => {
    return own(heated(new THREE.MeshStandardMaterial({ color: new THREE.Color(0.43, 0.435, 0.44), roughness: 0.42, metalness: 0.86 }), uniforms, { tab }));
  };
  const bevel = { bevelEnabled: true, bevelThickness: EDGE, bevelSize: EDGE, bevelOffset: -EDGE, bevelSegments: 2, curveSegments: 40 };
  const plateShape = new THREE.Shape([[PART.from, -PART.outer], [PART.to, -PART.outer], [PART.to, PART.outer], [PART.from, PART.outer]].map(([x, y]) => new THREE.Vector2(x, y)));
  for (const [x, y, r] of HOLES) plateShape.holes.push(new THREE.Path().absarc(x, y, r, 0, 2 * Math.PI, true));
  const plateShapeGeometry = own(toCreasedNormals(new THREE.ExtrudeGeometry(plateShape, { depth: PART.thick - 2 * EDGE, ...bevel }), 0.35));
  plateShapeGeometry.translate(-PART.middle, 0, -PART.thick + EDGE); plateShapeGeometry.rotateX(-Math.PI / 2); plateShapeGeometry.scale(M, M, M); plateShapeGeometry.translate(0, 0, PART.inner * M);
  const plate = new THREE.Mesh(plateShapeGeometry, steel(false, 0)); plate.name = 'plate';
  const thick = PART.outer - PART.inner, tabGeometry = own(toCreasedNormals(new THREE.ExtrudeGeometry(new THREE.Shape(TAB.map(([x, y]) => new THREE.Vector2(x, y))), { depth: thick - 2 * EDGE, ...bevel }), 0.35));
  tabGeometry.translate(-PART.middle, 0, -thick + EDGE); tabGeometry.scale(M, M, M);
  const tab = new THREE.Mesh(tabGeometry, steel(true, 1.1)); tab.name = 'tab'; tab.position.y = OPEN * UNIT;
  const second = new THREE.Mesh(tabGeometry, own(heated(new THREE.MeshPhysicalMaterial({ color: 0x8b8b8a, roughness: 0.5, metalness: 0.8 }), uniforms, { plain: true }))); second.position.z = partZ(-PART.inner) + thick * M; second.name = 'second tab';
  for (const one of [plate, tab, second]) { one.castShadow = one.receiveShadow = true; group.add(one); }
  // the bead: a net over the seam, bent into shape by the rules' own stations
  const net = (nx, nu, from, to) => { const at = new Float32Array((nx + 1) * (nu + 1) * 3), index = []; let k = 0; for (let i = 0; i <= nx; i++) for (let j = 0; j <= nu; j++) { at[k++] = from + (to - from) * i / nx; at[k++] = -1.18 + 2.36 * j / nu; at[k++] = 0; } for (let i = 0; i < nx; i++) for (let j = 0; j < nu; j++) { const a = i * (nu + 1) + j, b = a + nu + 1; index.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = own(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.BufferAttribute(at, 3)); g.setIndex(index); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), SEAM * UNIT); return g; };
  const bead = new THREE.Mesh(net(576, 22, 0, SEAM), own(beadMaterial(uniforms))), pool = new THREE.Mesh(net(48, 26, 0, 1), own(beadMaterial(uniforms, { pool: true })));
  for (const one of [bead, pool]) { one.receiveShadow = true; one.frustumCulled = false; group.add(one); }
  return { group, plate, tab, second, bead, pool, left: partX(PART.from) };
}
