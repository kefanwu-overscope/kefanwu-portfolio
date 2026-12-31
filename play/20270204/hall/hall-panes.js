// The hall's wide lamps and light strips as what a mirror sees of them: bright rectangles, lit on one side, dimmer the more they are seen
// from the side (as Blender's area lamps with a spread do it). Not seen directly: they are drawn into the floor's picture and into the cube.
import * as THREE from 'three';

// One geometry: the corners of all panes behind those of `box`, if one is given (the room round them, so that both are one drawing).
// `pane`: brightness and the tangent of half the spread, 0 for the box; `paneWay`: where it shines, longer the narrower the spread.
export function panesGeometry(panes, { box = null, shift = [0, 0, 0] } = {}) {
  const position = [], normal = [], uv = [], pane = [], way = [], index = [];
  if (box) { const { position: p, normal: n } = box.attributes; for (let i = 0; i < p.count; i++) { position.push(p.getX(i), p.getY(i), p.getZ(i)); normal.push(n.getX(i), n.getY(i), n.getZ(i)); uv.push(0, 0); pane.push(0, 0, 0, 0); way.push(0, 1, 0); } index.push(...box.index.array); }
  const a = new THREE.Vector3(), b = new THREE.Vector3(), face = new THREE.Vector3();
  for (const [x, y, z, ax, ay, az, bx, by, bz, r, g, blue, spread] of panes) {
    const at = position.length / 3, half = Math.min(spread / 2, 1.55), tan = Math.tan(half); a.set(ax, ay, az); b.set(bx, by, bz); face.crossVectors(a, b).normalize().negate(); // it shines along its own -z
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { position.push(x + u * ax + v * bx - shift[0], y + u * ay + v * by - shift[1], z + u * az + v * bz - shift[2]); normal.push(face.x, face.y, face.z); uv.push(0, 0); pane.push(r, g, blue, tan); way.push(face.x / (tan - half), face.y / (tan - half), face.z / (tan - half)); }
    index.push(at, at + 1, at + 2, at, at + 2, at + 3); // seen from the back of the winding, like the inside of the box
  }
  const geometry = new THREE.BufferGeometry(); for (const [name, list, wide] of [['position', position, 3], ['normal', normal, 3], ['uv', uv, 2], ['pane', pane, 4], ['paneWay', way, 3]]) geometry.setAttribute(name, new THREE.Float32BufferAttribute(list, wide)); geometry.setIndex(index); geometry.computeBoundingSphere(); return geometry;
}
