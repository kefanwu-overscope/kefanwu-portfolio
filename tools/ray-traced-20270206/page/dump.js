// Reads what the site's renderer has just drawn: every part that is visible, where it stands, its points as it shows them, its finish as it
// is after all of the site's own corrections, and the camera to the last digit. No three.js needed here, only the objects' own methods.
const MAPS = ['position', 'normal', 'uv', 'color', 'attributeOpacity', 'attributeRoughness', 'sourceCoordinates', 'heatExposure'];
const rgb = (c) => (c ? [c.r, c.g, c.b] : null);

function finish(material) {
  const m = material, out = { name: m.name, type: m.type };
  for (const k of ['roughness', 'metalness', 'opacity', 'transparent', 'transmission', 'ior', 'clearcoat', 'clearcoatRoughness', 'specularIntensity', 'anisotropy', 'anisotropyRotation', 'side', 'vertexColors', 'toneMapped', 'emissiveIntensity', 'sheen', 'thickness', 'depthWrite', 'visible']) if (m[k] !== undefined) out[k] = m[k];
  out.color = rgb(m.color); out.emissive = rgb(m.emissive);
  const source = m.userData?.source;
  if (source) out.source = Object.fromEntries(['baseColor', 'metalness', 'roughness', 'opacity', 'transmission', 'finish', 'procedural', 'surfaceDetail', 'unlit', 'doubleSide', 'heat'].filter((k) => source[k] !== undefined).map((k) => [k, source[k]]));
  return out;
}

export function createDump() {
  const meshes = new Map(), list = [], looks = [], lookOf = new Map(), frames = [], chunks = []; let bytes = 0;
  const put = (array) => { const at = bytes, view = new Uint8Array(array.buffer, array.byteOffset, array.byteLength); chunks.push(view.slice()); bytes += view.length; while (bytes % 4) { chunks.push(new Uint8Array(4 - bytes % 4)); bytes += 4 - bytes % 4; } return [at, array.byteLength]; };
  const look = (material) => { const value = finish(material), key = JSON.stringify(value); if (!lookOf.has(key)) { lookOf.set(key, looks.length); looks.push(value); } return lookOf.get(key); };
  function mesh(geometry) {
    const p = geometry.attributes.position, key = `${geometry.uuid}:${p.version ?? p.data?.version}:${geometry.attributes.normal?.version}:${geometry.index?.version}:${geometry.drawRange.start}:${geometry.drawRange.count}`;
    if (meshes.has(key)) return meshes.get(key);
    const entry = { id: list.length, attributes: {}, groups: [] };
    for (const name of MAPS) {
      const a = geometry.attributes[name]; if (!a) continue;
      const size = Math.min(a.itemSize, name === 'color' ? 3 : 4), data = new Float32Array(a.count * size), get = ['getX', 'getY', 'getZ', 'getW'];
      for (let i = 0; i < a.count; i++) for (let k = 0; k < size; k++) data[i * size + k] = a[get[k]](i);
      const low = Array(size).fill(Infinity), high = Array(size).fill(-Infinity); if (name === 'position') for (let i = 0; i < data.length; i++) { const k = i % size; low[k] = Math.min(low[k], data[i]); high[k] = Math.max(high[k], data[i]); }
      entry.attributes[name] = { at: put(data), count: a.count, size, ...(name === 'position' ? { min: low, max: high } : {}) };
    }
    const total = geometry.index ? geometry.index.count : p.count, from = geometry.drawRange.start, to = Math.min(total, from + geometry.drawRange.count);
    for (const group of geometry.groups.length ? geometry.groups : [{ start: 0, count: total, materialIndex: 0 }]) {
      const a = Math.max(from, group.start), b = Math.min(to, group.start + group.count); if (b <= a) continue;
      const index = new Uint32Array(b - a); for (let i = a; i < b; i++) index[i - a] = geometry.index ? geometry.index.getX(i) : i;
      entry.groups.push({ slot: group.materialIndex, at: put(index), count: b - a });
    }
    list.push(entry); meshes.set(key, entry.id); return entry.id;
  }
  return {
    frame(label, { scene, camera, canvas, renderer }) {
      scene.updateMatrixWorld(true); camera.updateMatrixWorld(true);
      const parts = [];
      scene.traverseVisible((o) => {
        if (!(o.isMesh || o.isInstancedMesh) || !o.geometry?.attributes.position) return;
        const materials = [].concat(o.material).filter(Boolean); if (!materials.length || materials.every((m) => m.visible === false || m.colorWrite === false)) return;
        if (!materials.some((m) => m.isMeshStandardMaterial || m.isMeshBasicMaterial)) { parts.skipped = (parts.skipped || 0) + 1; return; }
        const base = { name: o.userData.sourceName || o.name || o.uuid, group: o.userData.group || '', mesh: mesh(o.geometry), looks: materials.map(look), order: o.renderOrder, several: Array.isArray(o.material) };
        if (o.isInstancedMesh) { const m = o.matrix.clone(); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); parts.push({ ...base, name: `${base.name}#${i}`, matrix: m.premultiply(o.matrixWorld).toArray() }); } }
        else parts.push({ ...base, matrix: o.matrixWorld.toArray() });
      });
      const size = { width: canvas.width, height: canvas.height }, e = camera.projectionMatrix.elements.slice();
      frames.push({ label, size, skipped: parts.skipped || 0, camera: { orthographic: camera.isOrthographicCamera === true, matrix: camera.matrixWorld.toArray(), projection: e, near: camera.near, far: camera.far }, parts: [...parts] });
      return frames.length - 1;
    },
    last: () => frames[frames.length - 1].parts,
    // A plain GLB (float positions, one primitive a finish) and the table beside it. The first frame's parts are the file's scene.
    files(about) {
      const accessors = [], views = [], primitives = [], json = { asset: { version: '2.0', generator: 'site model export 2027-01-01' }, scene: 0 };
      const accessor = (at, length, componentType, count, type, more = {}) => { views.push({ buffer: 0, byteOffset: at, byteLength: length }); accessors.push({ bufferView: views.length - 1, componentType, count, type, ...more }); return accessors.length - 1; };
      const TYPE = [0, 'SCALAR', 'VEC2', 'VEC3', 'VEC4'], NAME = { position: 'POSITION', normal: 'NORMAL', uv: 'TEXCOORD_0', color: 'COLOR_0' };
      json.meshes = list.map((entry) => {
        const attributes = {}; for (const [name, a] of Object.entries(entry.attributes)) attributes[NAME[name] || `_${name.toUpperCase()}`] = accessor(a.at[0], a.at[1], 5126, a.count, TYPE[a.size], a.min ? { min: a.min, max: a.max } : {});
        return { name: `mesh_${entry.id}`, primitives: entry.groups.map((g) => ({ attributes, indices: accessor(g.at[0], g.at[1], 5125, g.count, 'SCALAR'), extras: { slot: g.slot } })) };
      });
      json.materials = looks.map((l) => ({ name: l.name || l.type, doubleSided: l.side === 2, pbrMetallicRoughness: { baseColorFactor: [...(l.color || [1, 1, 1]), l.opacity ?? 1], metallicFactor: l.metalness ?? 0, roughnessFactor: l.roughness ?? 1 }, ...(l.opacity < 1 ? { alphaMode: 'BLEND' } : {}) }));
      const seen = new Map();
      for (const part of frames[0].parts) { const m = json.meshes[part.mesh], k = part.looks.join(); if (!seen.has(part.mesh)) { seen.set(part.mesh, k); for (const p of m.primitives) p.material = part.looks[part.several ? p.extras.slot : 0]; } }
      json.nodes = frames[0].parts.map((part) => ({ name: part.name, mesh: part.mesh, matrix: part.matrix, extras: { group: part.group } })); json.scenes = [{ nodes: json.nodes.map((_, i) => i) }];
      json.accessors = accessors; json.bufferViews = views; json.buffers = [{ byteLength: bytes }];
      let text = new TextEncoder().encode(JSON.stringify(json)); const pad = (4 - text.length % 4) % 4, head = new DataView(new ArrayBuffer(20)), mid = new DataView(new ArrayBuffer(8));
      const words = [0x46546c67, 2, 20 + text.length + pad + 8 + bytes, text.length + pad, 0x4e4f534a]; words.forEach((w, i) => head.setUint32(4 * i, w, true)); mid.setUint32(0, bytes, true); mid.setUint32(4, 0x004e4942, true);
      return { glb: new Blob([head.buffer, text, ' '.repeat(pad), mid.buffer, ...chunks]), table: JSON.stringify({ about, materials: looks, meshes: list.map(({ id, attributes, groups }) => ({ id, points: attributes.position.count, attributes: Object.keys(attributes), slots: groups.map((g) => g.slot) })), frames }) };
    },
  };
}
// The same frame with each part in one flat colour, unsmoothed, 1 pixel = 1 value: red + 256 green = the part's place in the table + 1.
export function partPicture(THREE, { renderer, scene, camera }, parts, width, height) {
  const drawn = []; scene.traverseVisible((o) => { if (o.isMesh) drawn.push(o); });
  const own = drawn.map((o) => [o, o.material, o.onBeforeRender]), background = scene.background, tone = renderer.toneMapping, target = new THREE.WebGLRenderTarget(width, height, { samples: 0 });
  let i = 0;
  for (const o of drawn) { const shown = parts[i] && parts[i].name === (o.userData.sourceName || o.name || o.uuid) ? i++ : -1; o.material = new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(((shown + 1) & 255) / 255, ((shown + 1) >> 8) / 255, 0), side: THREE.DoubleSide, toneMapped: false, visible: shown >= 0 }); o.onBeforeRender = () => {}; }
  const auto = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
  const clear = new THREE.Color(), alpha = renderer.getClearAlpha(); renderer.getClearColor(clear); scene.background = null; renderer.setClearColor(0, 0); renderer.toneMapping = THREE.NoToneMapping;
  renderer.setRenderTarget(target); renderer.clear(); renderer.render(scene, camera);
  const pixels = new Uint8Array(width * height * 4); renderer.readRenderTargetPixels(target, 0, 0, width, height, pixels);
  renderer.setRenderTarget(null); target.dispose(); for (const [o, m, f] of own) { o.material = m; o.onBeforeRender = f; }
  scene.background = background; renderer.setClearColor(clear, alpha); renderer.toneMapping = tone; renderer.shadowMap.autoUpdate = auto;
  return pixels;
}
