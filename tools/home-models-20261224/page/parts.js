import * as THREE from 'three';
import { matches } from './select.mjs';

// What a card's motion may do with a package's parts, for a pass the package has not stored itself. Called afresh for every frame, always from
// the package's own pose, so a frame looks the same whichever frame came before it. Lengths and axes are the package's (z up, its own units).
//   pick('group:hub').move([x, y, z])               on top of what it was given before
//   pick(...).turn([ax, ay, az], radians, [x, y, z])  about an axis through that point (the origin when left out)
//   pick(...).show(true | false)
//   pick(...).fade(0 to 1)                          its finish stays; it drops no shadow while it is not whole
//   pick(...).box()                                 its own middle and size as the package holds it, for turning about: { center, size }
export function createParts(nodes, manifest) {
  const all = manifest.nodes.map((source, index) => ({ object: nodes[index], name: source.name, group: source.group,
    materials: (source.materialIndices || [0]).map((slot) => manifest.materials[slot]?.name || ''), pale: null, own: null }));
  if (new Set(nodes).size !== nodes.length) throw new Error('A posed model needs every part as its own mesh');
  const extra = new THREE.Matrix4(), turn = new THREE.Matrix4(), axis = new THREE.Vector3();
  const touched = new Map();
  const state = (part) => {
    if (!touched.has(part)) touched.set(part, { matrix: new THREE.Matrix4(), visible: null, fade: 1 });
    return touched.get(part);
  };
  // A copy of a finish that can let light through. three's own copy leaves out how a finish draws itself, so that is carried over by hand.
  const paler = (material) => {
    const copy = material.clone();
    copy.onBeforeCompile = material.onBeforeCompile; copy.customProgramCacheKey = material.customProgramCacheKey;
    copy.transparent = true; copy.userData = material.userData;
    return copy;
  };
  const undo = () => {
    for (const part of touched.keys()) {
      const { object, own } = part;
      if (!own) continue;
      object.visible = own.visible; object.castShadow = own.castShadow; object.material = own.material; object.updateMatrix();
      part.own = null;
    }
    touched.clear();
  };
  const pick = (...selectors) => {
    const chosen = all.filter((part) => matches(selectors.flat(), part));
    if (!chosen.length) throw new Error(`No part answers to ${JSON.stringify(selectors)}`);
    const handle = {
      parts: chosen.map(({ name, group }) => ({ name, group })),
      move([x, y, z]) { extra.makeTranslation(x, y, z); for (const part of chosen) state(part).matrix.premultiply(extra); return handle; },
      turn(direction, radians, [x, y, z] = [0, 0, 0]) {
        extra.makeTranslation(x, y, z).multiply(turn.makeRotationAxis(axis.fromArray(direction).normalize(), radians)).multiply(turn.makeTranslation(-x, -y, -z));
        for (const part of chosen) state(part).matrix.premultiply(extra);
        return handle;
      },
      show(value) { for (const part of chosen) state(part).visible = Boolean(value); return handle; },
      fade(value) { for (const part of chosen) state(part).fade *= Math.max(0, Math.min(1, value)); return handle; },
      box() {
        const box = new THREE.Box3(), one = new THREE.Box3();
        for (const { object } of chosen) { object.geometry.computeBoundingBox(); box.union(one.copy(object.geometry.boundingBox).applyMatrix4(new THREE.Matrix4().compose(object.position, object.quaternion, object.scale))); }
        return { center: box.getCenter(new THREE.Vector3()).toArray(), size: box.getSize(new THREE.Vector3()).toArray(), min: box.min.toArray(), max: box.max.toArray() };
      },
    };
    return handle;
  };
  return {
    pick, undo,
    pose(card, at) {
      undo();
      card.pose(at, { pick });
      for (const [part, { matrix, visible, fade }] of touched) {
        const { object } = part;
        part.own = { visible: object.visible, castShadow: object.castShadow, material: object.material };
        object.updateMatrix(); object.matrix.premultiply(matrix); object.matrixWorldNeedsUpdate = true;
        if (visible !== null) object.visible = visible;
        if (fade <= 0) object.visible = false;
        else if (fade < 1) {
          const own = [].concat(object.material);
          part.pale ??= own.map(paler);
          part.pale.forEach((copy, i) => { copy.opacity = own[i].opacity * fade; });
          object.material = Array.isArray(object.material) ? part.pale : part.pale[0];
          object.castShadow = false;
        }
      }
    },
  };
}
