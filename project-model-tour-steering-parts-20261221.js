// The finely tessellated steering parts (wow-20261221; tour.fine): the published model's own parts, tessellated again from
// the same CAD for close views, and which of the two is drawn. Only a part's geometry changes: materials, looks, places and
// names stay the published ones, and so does the resting frame, which draws the published meshes. Positions are in the
// package's own coordinates (Blender Z up, model units). Taken apart part by part, so no frame does it all.
// (assets/model-tour/steering-machines-20261221/steering-parts.glb.gz; tools/model-tour/README.md, "The fine parts".)
export async function fetchSteeringParts(url, signal) {
  const response = await fetch(url, { priority: 'low', signal });
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  let bytes = new Uint8Array(await response.arrayBuffer());
  if (bytes[0] === 0x1f && bytes[1] === 0x8b) bytes = new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  return bytes;
}
// The .gz holds its numbers as zigzag differences in byte planes (asset.extras.packed, as the machines' files do).
function unpack(bytes, gltf, base, only) {
  for (const [id, , width] of gltf.asset?.extras?.packed || []) {
    if (id !== only) continue;
    const { byteOffset, byteLength } = gltf.bufferViews[id], count = byteLength / 2, rows = count / width, at0 = base + byteOffset;
    const from = bytes.slice(at0, at0 + byteLength), to = new Uint16Array(count);
    for (let c = 0; c < width; c++) for (let r = 0, at = c * rows, last = 0; r < rows; r++, at++) {
      const z = from[at] | (from[at + count] << 8);
      last = (last + ((z >>> 1) ^ -(z & 1))) & 0xffff; to[r * width + c] = last;
    }
    bytes.set(new Uint8Array(to.buffer), at0);
  }
}
// One part a step: [part name, { position, normal, index, rest }] as plain arrays, node transforms baked, a mirrored
// part's winding turned.
export function* readSteeringParts(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (view.getUint32(0, true) !== 0x46546c67) throw new Error('Steering parts: not a GLB.');
  const length = view.getUint32(12, true), gltf = JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + length)));
  const base = bytes.byteOffset + 28 + length;
  const open = new Set(), ready = (id) => { if (!open.has(id)) { open.add(id); unpack(bytes, gltf, 28 + length, id); } };
  for (const node of gltf.nodes) {
    if (node.mesh === undefined) continue;
    const primitive = gltf.meshes[node.mesh].primitives[0], at = (id) => { const a = gltf.accessors[id]; ready(a.bufferView); return [a, gltf.bufferViews[a.bufferView]]; };
    const [pa, pv] = at(primitive.attributes.POSITION), [, nv] = at(primitive.attributes.NORMAL), [ia, iv] = at(primitive.indices), count = pa.count;
    const p = new Int16Array(bytes.buffer.slice(base + pv.byteOffset, base + pv.byteOffset + pv.byteLength)), n = new Int16Array(bytes.buffer.slice(base + nv.byteOffset, base + nv.byteOffset + nv.byteLength));
    const raw = bytes.buffer.slice(base + iv.byteOffset, base + iv.byteOffset + iv.byteLength), index = ia.componentType === 5125 ? new Uint32Array(raw) : new Uint16Array(raw);
    const [x, y, z, w] = node.rotation, [sx, sy, sz] = node.scale, [tx, ty, tz] = node.translation;
    const r = [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)];
    const position = new Float32Array(count * 3), normal = new Float32Array(count * 3), m = Math.sign(sx);
    // _REST: the published normal, as a quarter of its difference from the fine one
    const rv = primitive.attributes._REST === undefined ? null : at(primitive.attributes._REST)[1];
    const e = rv && new Int16Array(bytes.buffer.slice(base + rv.byteOffset, base + rv.byteOffset + rv.byteLength)), rest = e && new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const a = p[4 * i] / 32767 * sx, b = p[4 * i + 1] / 32767 * sy, c = p[4 * i + 2] / 32767 * sz;
      let u = n[4 * i] * m, v = n[4 * i + 1], q = n[4 * i + 2]; const l = Math.hypot(u, v, q) || 1; u /= l; v /= l; q /= l;
      for (let k = 0; k < 3; k++) {
        position[3 * i + k] = r[3 * k] * a + r[3 * k + 1] * b + r[3 * k + 2] * c + (k ? k > 1 ? tz : ty : tx);
        normal[3 * i + k] = r[3 * k] * u + r[3 * k + 1] * v + r[3 * k + 2] * q;
      }
      if (e) {
        let u1 = u + 4 * e[4 * i] / 32767 * m, v1 = v + 4 * e[4 * i + 1] / 32767, q1 = q + 4 * e[4 * i + 2] / 32767; const l1 = Math.hypot(u1, v1, q1) || 1; u1 /= l1; v1 /= l1; q1 /= l1;
        for (let k = 0; k < 3; k++) rest[3 * i + k] = r[3 * k] * u1 + r[3 * k + 1] * v1 + r[3 * k + 2] * q1;
      }
    }
    if (sx * sy * sz < 0) for (let i = 0; i < index.length; i += 3) { const t = index[i + 1]; index[i + 1] = index[i + 2]; index[i + 2] = t; }
    yield [node.name, { position, normal, index, rest }];
  }
}
// The published part's fine geometry beside its own (object.userData.steering: { published, fine }).
export function addSteeringPart(THREE, object, data) {
  const old = object?.geometry;
  if (!old) return false;
  const geometry = new THREE.BufferGeometry(), count = data.position.length / 3;
  geometry.setAttribute('position', new THREE.BufferAttribute(data.position, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(data.normal, 3));
  geometry.setIndex(new THREE.BufferAttribute(data.index, 1));
  // what the published materials read besides: object coordinates are the positions; opacity and roughness are constant on these parts
  for (const [key, attribute] of Object.entries(old.attributes)) {
    if (key in geometry.attributes) continue;
    if (key === 'objectCoordinates' || key === 'sourceCoordinates') geometry.setAttribute(key, new THREE.BufferAttribute(data.position.slice(), 3));
    else if (attribute.itemSize === 1) geometry.setAttribute(key, new THREE.BufferAttribute(new Float32Array(count).fill(attribute.getX(0)), 1));
  }
  for (const group of old.groups) if (old.groups.length === 1) geometry.addGroup(0, data.index.length, group.materialIndex);
  // the published box and sphere stay: anything that asks a part's extent gets the same answer
  old.computeBoundingBox(); old.computeBoundingSphere();
  geometry.boundingBox = old.boundingBox.clone(); geometry.boundingSphere = old.boundingSphere.clone();
  if (data.rest) geometry.userData.shading = { rest: data.rest, fine: data.normal.slice(), at: 1 };
  object.userData.steering = { published: old, fine: geometry };
  return true;
}
// Which mesh is drawn, and how it is shaded. A function of the tour time like everything else; call it before a frame is
// drawn, it does nothing when the value has not changed.
//   null: the published meshes themselves. The resting frame and frame 0 are then the live site's pixel for pixel.
//   0..1: the fine meshes. The six parts whose look changes most (the yokes' and the rack housing's turned creases, the
//         lower shaft's milled flats) go from the published shading at 0 to their own faces at 1; the others are the same.
// So a tour goes null -> 0 on the frame the camera leaves the resting pose, 0 -> 1 while it moves in, and back the same way.
// (null to 0 at the resting pose, measured: 2.0 % of the model's pixels at 1486 px and 2.5 % at 390 change by more than 8
// levels of 255, nearly all of them on edges, the mean is 0.9 levels.)
// names: only these parts. While the lower shaft is being milled it must stay null (mat_steel_part_11): the fine mesh's edge
// breaks would draw the flats' outlines through the stock that still fills them, before they are cut.
// Give it the renderer: the tour's shadow map is only redrawn when the pose changes, so a change of mesh asks for it here.
export function steeringDetail(model, k, renderer = null, names = null) {
  let changed = false, meshes = false;
  for (const part of model.parts) {
    const kept = part.object.userData?.steering;
    if (!kept || (names && !names.includes(part.name))) continue;
    const want = k === null ? kept.published : kept.fine, s = kept.fine.userData.shading;
    if (part.object.geometry !== want) { part.object.geometry = want; changed = meshes = true; }
    if (k === null || !s || s.at === k) continue;
    const to = kept.fine.attributes.normal, a = to.array, { rest, fine } = s;
    if (k <= 0) a.set(rest); else if (k >= 1) a.set(fine);
    else for (let i = 0; i < a.length; i += 3) {
      const x = rest[i] + (fine[i] - rest[i]) * k, y = rest[i + 1] + (fine[i + 1] - rest[i + 1]) * k, z = rest[i + 2] + (fine[i + 2] - rest[i + 2]) * k, l = Math.hypot(x, y, z) || 1;
      a[i] = x / l; a[i + 1] = y / l; a[i + 2] = z / l;
    }
    to.needsUpdate = true; s.at = k; changed = true;
  }
  if (meshes && renderer?.shadowMap) renderer.shadowMap.needsUpdate = true;
  return changed;
}

// Sends a geometry's buffers to the GPU before the part is drawn: one point of it into a one-pixel target.
export function createSender(THREE, renderer) {
  const target = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false }), scene = new THREE.Scene(), eye = new THREE.Camera();
  const material = new THREE.RawShaderMaterial({ vertexShader: 'attribute vec3 position; attribute vec3 normal; void main() { gl_Position = vec4(position * 0.0 + normal * 0.0 + 2.0, 1.0); }', fragmentShader: 'precision lowp float; void main() { gl_FragColor = vec4(1.0); }', depthTest: false, depthWrite: false });
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), material);
  mesh.frustumCulled = false; scene.add(mesh);
  let linked = false;
  Promise.race([Promise.resolve(renderer.compileAsync?.(scene, eye)).catch(() => {}), new Promise((resolve) => setTimeout(resolve, 1500))]).then(() => { linked = true; });
  return {
    ready: () => linked,
    send(geometry) {
      const previous = renderer.getRenderTarget(), shadows = renderer.shadowMap?.needsUpdate;
      mesh.geometry = geometry; if (renderer.shadowMap) renderer.shadowMap.needsUpdate = false;
      try { renderer.setRenderTarget(target); renderer.render(scene, eye); } finally { renderer.setRenderTarget(previous); if (renderer.shadowMap) renderer.shadowMap.needsUpdate = shadows; }
    },
    dispose() { target.dispose(); material.dispose(); },
  };
}
