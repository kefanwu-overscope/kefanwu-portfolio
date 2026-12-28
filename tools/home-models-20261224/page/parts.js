import * as THREE from 'three';
import { matches } from './select.mjs';

// What a card's motion may do with a package's parts, for a pass the package has not stored itself. Called afresh for every frame, always from
// the package's own pose, so a frame looks the same whichever frame came before it. Lengths and axes are the package's (z up, its own units).
//   pick('group:hub').move([x, y, z])               on top of what it was given before
//   pick(...).turn([ax, ay, az], radians, [x, y, z])  about an axis through that point (the origin when left out)
//   pick(...).show(true | false)
//   pick(...).fade(0 to 1)                          its finish stays; it drops no shadow while it is not whole
//   pick(...).tint('#rrggbb', 0 to 1, light)       a colour laid on its finish, which keeps its light and shade; light: how light the bare finish stands (0 to 1)
//   pick(...).shape(([x, y, z]) => [x, y, z])      each point's place, from where the package holds it (a specimen that stretches); before any move or turn
//   pick(...).write((position, normal, rest) => ...)  the same for a whole mesh and its normals at once: two arrays to fill, rest as the package holds it (a chain, a tube)
//   pick(...).box()                                 its own middle and size as the package holds it, for turning about: { center, size }
// A card may ask for parts of one mesh to be two (cut: [{ parts, normal, at, name }]): what lies beyond the plane normal . p = at, the package's axes,
// becomes a part of its own, "<part>: <name>", with the same finish. The cut goes through the triangles, so at rest the two make the one.
export function createParts(nodes, manifest, cuts = []) {
  const all = manifest.nodes.map((source, index) => ({ object: nodes[index], name: source.name, group: source.group,
    materials: (source.materialIndices || [0]).map((slot) => manifest.materials[slot]?.name || ''), pale: null, own: null, dyed: null }));
  for (const { parts: chosen, normal, at, name } of cuts) for (const part of all.filter((one) => matches(chosen, one))) {
    const { object } = part, [near, beyond] = halves(object, new THREE.Plane(new THREE.Vector3(...normal), -at)), twin = object.clone();
    if (Array.isArray(object.material)) throw new Error(`${part.name}: a cut part has one finish`);
    object.geometry = near; twin.geometry = beyond; object.parent.add(twin);
    all.push({ ...part, object: twin, name: `${part.name}: ${name}` });
  }
  if (new Set(nodes).size !== nodes.length) throw new Error('A posed model needs every part as its own mesh');
  const extra = new THREE.Matrix4(), turn = new THREE.Matrix4(), axis = new THREE.Vector3();
  const touched = new Map();
  const state = (part) => {
    if (!touched.has(part)) touched.set(part, { matrix: new THREE.Matrix4(), visible: null, fade: 1, tint: null, shape: null, write: null });
    return touched.get(part);
  };
  // A copy of a finish that can let light through. three's own copy leaves out how a finish draws itself, so that is carried over by hand.
  const paler = (material) => {
    const copy = material.clone();
    copy.onBeforeCompile = material.onBeforeCompile; copy.customProgramCacheKey = material.customProgramCacheKey;
    copy.transparent = true; copy.userData = material.userData;
    return copy;
  };
  // A copy of a finish that wears a colour, as the brake's tour colours its disc (project-model-tour-brake-heat-20261223.js, ON_METAL).
  const coloured = (material) => {
    const copy = material.clone(), uniforms = { uDye: { value: new THREE.Vector3() }, uDyeMix: { value: 0 }, uDyeLight: { value: .6 } };
    copy.userData = material.userData;
    copy.onBeforeCompile = (shader, renderer) => {
      material.onBeforeCompile.call(copy, shader, renderer); Object.assign(shader.uniforms, uniforms);
      shader.fragmentShader = shader.fragmentShader.replace('void main() {', 'uniform vec3 uDye;\nuniform float uDyeMix;\nuniform float uDyeLight;\nvoid main() {').replace(/\}\s*$/, `
        float dyeLight = dot(gl_FragColor.rgb, vec3(0.2126, 0.7152, 0.0722)) / uDyeLight;
        vec3 dyed = mix(uDye * (0.42 + 0.58 * min(dyeLight, 1.0)), vec3(1.0), 0.42 * smoothstep(1.0, 1.5, dyeLight));
        gl_FragColor.rgb = mix(gl_FragColor.rgb, dyed, uDyeMix);\n}\n`);
    };
    copy.customProgramCacheKey = () => `${material.customProgramCacheKey.call(material)}|dye`;
    return { copy, uniforms };
  };
  const undo = () => {
    for (const part of touched.keys()) {
      const { object, own } = part;
      if (!own) continue;
      object.visible = own.visible; object.castShadow = own.castShadow; object.material = own.material; if (own.geometry) object.geometry = own.geometry; object.updateMatrix();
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
      write(fill) { for (const part of chosen) state(part).write = fill; return handle; },
      shape(place) { for (const part of chosen) state(part).shape = place; return handle; },
      tint(hex, amount, light = .6) { for (const part of chosen) state(part).tint = { rgb: [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16) / 255), amount: Math.max(0, Math.min(1, amount)), light }; return handle; },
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
      for (const [part, { matrix, visible, fade, tint, shape, write }] of touched) {
        const { object } = part;
        part.own = { visible: object.visible, castShadow: object.castShadow, material: object.material, geometry: object.geometry };
        if (shape) {
          const from = object.geometry.getAttribute('position'), points = new Float32Array(3 * from.count);
          for (let i = 0; i < from.count; i++) points.set(shape([from.getX(i), from.getY(i), from.getZ(i)]), 3 * i);
          part.shaped?.dispose(); part.shaped = object.geometry.clone(); part.shaped.setAttribute('position', new THREE.BufferAttribute(points, 3)); part.shaped.computeBoundingSphere(); part.shaped.computeBoundingBox(); object.geometry = part.shaped;
        }
        if (write) {
          const from = object.geometry, read = (name) => { const a = from.getAttribute(name), out = new Float32Array(3 * a.count); for (let i = 0; i < a.count; i++) { out[3 * i] = a.getX(i); out[3 * i + 1] = a.getY(i); out[3 * i + 2] = a.getZ(i); } return out; };
          part.rest ??= { position: read('position'), normal: read('normal') };
          const position = part.rest.position.slice(), normal = part.rest.normal.slice(); write(position, normal, part.rest);
          part.shaped?.dispose(); part.shaped = from.clone(); part.shaped.setAttribute('position', new THREE.BufferAttribute(position, 3)); part.shaped.setAttribute('normal', new THREE.BufferAttribute(normal, 3)); part.shaped.computeBoundingSphere(); part.shaped.computeBoundingBox(); object.geometry = part.shaped;
        }
        object.updateMatrix(); object.matrix.premultiply(matrix); object.matrixWorldNeedsUpdate = true;
        if (visible !== null) object.visible = visible;
        if (tint?.amount > 0) {
          if (fade < 1) throw new Error(`${part.name}: a tint and a fade at once`);
          const own = [].concat(object.material);
          part.dyed ??= own.map(coloured);
          for (const { uniforms } of part.dyed) { uniforms.uDye.value.fromArray(tint.rgb); uniforms.uDyeMix.value = tint.amount; uniforms.uDyeLight.value = tint.light; }
          object.material = Array.isArray(object.material) ? part.dyed.map(({ copy }) => copy) : part.dyed[0].copy;
        }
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

// One mesh as two along a plane. New points lie on the plane, on the edges it crosses, with everything the mesh keeps a point for.
function halves(object, plane) {
  object.updateMatrix();
  const own = plane.clone().applyMatrix4(object.matrix.clone().invert()), from = object.geometry, names = Object.keys(from.attributes), position = from.getAttribute('position'), index = from.index;
  const count = position.count, side = Array.from({ length: count }, (_, i) => own.distanceToPoint(new THREE.Vector3().fromBufferAttribute(position, i)));
  const values = Object.fromEntries(names.map((name) => { const a = from.getAttribute(name), out = []; for (let i = 0; i < count; i++) for (let k = 0; k < a.itemSize; k++) out.push(a.getComponent(i, k)); return [name, out]; }));
  const made = new Map(), crossing = (a, b) => {
    if (a > b) [a, b] = [b, a];
    const key = `${a},${b}`;
    if (!made.has(key)) {
      const share = side[a] / (side[a] - side[b]); made.set(key, count + made.size);
      for (const name of names) { const size = from.getAttribute(name).itemSize; for (let k = 0; k < size; k++) { const one = values[name][a * size + k]; values[name].push(one + (values[name][b * size + k] - one) * share); } }
    }
    return made.get(key);
  };
  const faces = [[], []];
  for (let i = 0; i < (index ? index.count : count); i += 3) {
    const t = [0, 1, 2].map((k) => (index ? index.getX(i + k) : i + k)), over = t.map((v) => side[v] > 0), n = over.filter(Boolean).length;
    if (n === 0 || n === 3) { faces[n ? 1 : 0].push(...t); continue; }
    const k = over.findIndex((v) => v === (n === 1)), [a, b, c] = [0, 1, 2].map((j) => t[(k + j) % 3]), p = crossing(a, b), q = crossing(a, c), alone = n === 1 ? 1 : 0;
    faces[alone].push(a, p, q); faces[1 - alone].push(p, b, c, p, c, q);
  }
  return faces.map((list) => {
    const half = new THREE.BufferGeometry();
    for (const name of names) half.setAttribute(name, new THREE.Float32BufferAttribute(values[name], from.getAttribute(name).itemSize));
    half.setIndex(list); return half;
  });
}
