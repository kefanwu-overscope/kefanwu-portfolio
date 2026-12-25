// The model tour's own models (wow-20261221): GLB files fetched once the tour has started, taken apart into tour parts.
// The renderer (project-model-tour-render-20261221.js) loads this module, and with it three's GLTFLoader, only for a tour
// that lists assets (tour.assets) and only after its first frame is drawn. How to use it: tools/model-tour/README.md,
// "Models for the tour". The work is a queue of small steps (step(), one or a few a slice), so none of it makes a long
// frame: unzip and parse a file, dress a part's materials, link a program, send a texture or a mesh to the GPU.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// A program that never says it is linked (a lost context) does not hold its file back for longer than this.
const LINK_WAIT_MS = 4000;
// A texture that has not arrived by then is not coming: the files that wear it count as failed (their beats keep the parts
// they had). Until then they wait for it, so no model is ever shown without its finish.
const TEXTURE_WAIT_MS = 30000;

async function fetchFile(url, signal, priority = 'low') {
  const response = await fetch(url, { signal, priority });
  if (!response.ok || !response.body) throw new Error(`${url}: ${response.status}`);
  if (!/\.gz($|\?)/.test(url)) return response.arrayBuffer();
  if (typeof DecompressionStream !== 'function') throw new Error('no DecompressionStream');
  return new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}

// A zipped file may keep its numbers as differences in byte planes, which zip far smaller: asset.extras.packed lists
// [bufferView, bytes a number, numbers a row] (the machines' exporter). This puts them back in place as plain glTF.
export function unpack(buffer) {
  const head = new DataView(buffer);
  if (head.getUint32(0, true) !== 0x46546c67) throw new Error('not a GLB file');
  const length = head.getUint32(12, true), json = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 20, length)));
  const packed = json.asset?.extras?.packed;
  if (!packed) return buffer;
  const start = 20 + length + 8;
  for (const [index, size, width] of packed) {
    const { byteOffset = 0, byteLength } = json.bufferViews[index], count = byteLength / size, rows = count / width;
    const from = new Uint8Array(buffer.slice(start + byteOffset, start + byteOffset + byteLength)), wide = size === 2;
    const to = wide ? new Uint16Array(buffer, start + byteOffset, count) : new Uint8Array(buffer, start + byteOffset, count), mask = wide ? 0xffff : 0xff;
    for (let c = 0; c < width; c++) for (let r = 0, at = c * rows, last = 0; r < rows; r++, at++) {
      const z = wide ? from[at] | (from[at + count] << 8) : from[at];
      last = (last + ((z >>> 1) ^ -(z & 1))) & mask; to[r * width + c] = last;
    }
  }
  return buffer;
}

const V = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(1, 1, 1);
// A file's frame to the tour's source frame: its unit (scale, source units a file unit), a turn and an origin.
export function fileFrame({ scale = 1, turn = [0, 0, 0, 1], origin = [0, 0, 0] } = {}) {
  return new THREE.Matrix4().compose(V.fromArray(origin), Q.fromArray(turn), S.setScalar(scale));
}

// spec: tour.assets. dress(material, options): the renderer's copy of a material with the tour's hooks (its fades, the
// caption's column, the arc's light) for one part. compile(object, scene): asks for its program. veiled(part): its see-through or
// dithered copy. room(spec): a strip room as an environment map (the light track's). ready(): called when a step is due.
// wanted: the ids of the files a visitor is waiting for, if any (prefer() reads them again): fetched and prepared first.
export function createAssets({ spec, wanted = [], renderer, dress, veiled, compile, room, due }) {
  const base = new URL(spec.base || '', document.baseURI).href, abort = new AbortController();
  const files = new Map(Object.entries(spec.files).map(([id, file]) => [id, { id, ...file, state: 'asked', gltf: null, frame: fileFrame(file), links: [], images: [] }]));
  const queue = [], stats = { steps: 0, longest: 0, longestStep: '', ms: 0, bytes: 0 }, loader = new GLTFLoader(), textures = new Map(), geometries = new Set();
  const kits = [];
  let library = null, disposed = false;
  const add = (name, run) => { queue.push({ name, run }); due(); };
  const fail = (file, error) => { if (disposed || file.state === 'failed') return; file.state = 'failed'; console.warn(`[case-tour] ${file.file} unavailable; its beat keeps the parts it had.`, error); due(); };

  // One mesh drawn off the stage, one pixel wide: its buffers go to the GPU now, not in the frame that first shows it.
  const uploadTarget = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false }), uploadScene = new THREE.Scene(), uploadEye = new THREE.Camera();
  const uploadMaterial = new THREE.RawShaderMaterial({ vertexShader: 'attribute vec3 position; void main() { gl_Position = vec4(position * 0.0 + 2.0, 1.0); }', fragmentShader: 'precision lowp float; void main() { gl_FragColor = vec4(0.0); }', depthTest: false });
  const uploadMesh = new THREE.Mesh(new THREE.BufferGeometry(), uploadMaterial);
  uploadMesh.frustumCulled = false; uploadScene.add(uploadMesh);
  // (its small program linked before its first use, which would wait for the link)
  const uploadReady = Promise.race([Promise.resolve(renderer.compileAsync?.(uploadScene, uploadEye)).catch(() => {}), new Promise((resolve) => setTimeout(resolve, LINK_WAIT_MS))]);
  function upload(geometry) {
    const previous = renderer.getRenderTarget(), shadows = renderer.shadowMap?.needsUpdate;
    uploadMesh.geometry = geometry;
    if (renderer.shadowMap) renderer.shadowMap.needsUpdate = false;
    try { renderer.setRenderTarget(uploadTarget); renderer.render(uploadScene, uploadEye); } finally { renderer.setRenderTarget(previous); if (renderer.shadowMap) renderer.shadowMap.needsUpdate = shadows; }
  }
  const link = (file, object, material) => {
    const ready = compile(object, material);
    if (ready?.then) file.links.push(ready.catch(() => {}));
  };

  // A picture decoded off the main thread: from its bytes (an <img> is decoded on it, as it is drawn or sent, tens of
  // milliseconds for a set of tiles on a slow machine).
  async function decoded(url, flipY) {
    const response = await fetch(url, { signal: abort.signal, cache: 'force-cache', priority: 'low' });
    if (!response.ok) throw new Error(`${url}: ${response.status}`);
    return createImageBitmap(await response.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none', ...(flipY ? { imageOrientation: 'flipY' } : {}) });
  }
  // A texture to the GPU, its picture decoded first, in a step of its own. Resolves when it is there.
  async function sendTexture(texture, name) {
    const missing = () => !texture.image || texture.image.complete === false || texture.image.naturalWidth === 0;
    for (const until = performance.now() + TEXTURE_WAIT_MS; missing() && performance.now() < until && !disposed;) await new Promise((resolve) => setTimeout(resolve, 60));
    if (disposed) return;
    if (missing()) throw new Error(`${name} did not arrive`);
    if (typeof createImageBitmap === 'function' && typeof HTMLImageElement === 'function' && texture.image instanceof HTMLImageElement) {
      try {
        const bitmap = await decoded(texture.image.currentSrc || texture.image.src, texture.flipY);
        if (disposed) { bitmap.close(); return; }
        texture.image = bitmap; texture.flipY = false; texture.needsUpdate = true;
      } catch { /* sent as it is */ }
    }
    await new Promise((resolve) => add(name, () => { try { renderer.initTexture(texture); } finally { resolve(); } }));
  }

  // A part of the tour from a file's node: one tour part per mesh under it, all with the part's name, spec and place.
  function build(file, partSpec) {
    const holder = new THREE.Group(), found = partSpec.node ? [...file.gltf.scene.children].flatMap((child) => { const all = []; child.traverse((o) => { if ((o.userData.name || o.name) === partSpec.node) all.push(o); }); return all; })[0] : file.gltf.scene;
    if (!found) throw new Error(`no node ${partSpec.node}`);
    // (from its node's own frame: the place says where that frame goes)
    const root = found.clone(true);
    if (partSpec.node) { root.position.set(0, 0, 0); root.quaternion.identity(); root.scale.setScalar(1); }
    holder.add(root);
    const nodes = new Map(), parts = [], dressed = new Map(), options = partSpec.material || {};
    root.traverse((object) => { const name = object.userData.name || object.name; if (name && !nodes.has(name)) nodes.set(name, { object, position: object.position.clone(), quaternion: object.quaternion.clone(), scale: object.scale.clone(), visible: object.visible }); });
    root.traverse((source) => {
      if (!source.isMesh) return;
      const own = source.material;
      let material = dressed.get(own);
      if (!material) {
        const finish = library?.get?.(own.name, own.aoMap || null, own) || own;
        dressed.set(own, material = dress(finish, options));
      }
      const mesh = new THREE.Mesh(source.geometry, material), casts = partSpec.shadow !== false && partSpec.cast !== false;
      mesh.name = partSpec.name; mesh.castShadow = casts; mesh.receiveShadow = partSpec.shadow !== false && partSpec.receive !== false;
      mesh.matrixAutoUpdate = false; mesh.visible = false; mesh.userData.tourPart = true;
      if (partSpec.renderOrder) mesh.renderOrder = partSpec.renderOrder;
      if (!source.frustumCulled) mesh.frustumCulled = false; // (its shape is written as it goes: its bounds are not the file's)
      if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere();
      const part = { name: partSpec.name, group: partSpec.group || partSpec.name, object: mesh, samples: [], castShadow: casts, spec: partSpec, signature: '', position: [0, 0, 0], quaternion: [0, 0, 0, 1], scale: [1, 1, 1],
        local: new THREE.Matrix4(), shown: true, node: source };
      parts.push(part); geometries.add(source.geometry);
    });
    if (!parts.length) throw new Error(`no mesh under ${partSpec.node || file.file}`);
    let touched = [];
    const kit = { file, spec: partSpec, parts, nodes,
      // Its nodes as the tour has them now: { name: { position, quaternion, turn: [axis, degrees], scale, visible } }, each
      // over the file's own place for it (a turn is about the node's own origin); a node not named is as the file has it.
      set(moves) {
        for (const node of touched) { node.object.position.copy(node.position); node.object.quaternion.copy(node.quaternion); node.object.scale.copy(node.scale); node.object.visible = node.visible; }
        touched = [];
        for (const [name, move] of Object.entries(moves || {})) {
          const node = nodes.get(name);
          if (!node) { if (!kit.missing) { kit.missing = true; console.warn(`[case-tour] ${file.file} has no node ${name}.`); } continue; }
          touched.push(node);
          if (move.position) node.object.position.fromArray(move.position);
          if (move.quaternion) node.object.quaternion.fromArray(move.quaternion);
          if (move.turn) node.object.quaternion.multiply(Q.setFromAxisAngle(V.fromArray(move.turn[0]).normalize(), move.turn[1] * Math.PI / 180));
          if (move.scale) typeof move.scale === 'number' ? node.object.scale.setScalar(move.scale) : node.object.scale.fromArray(move.scale);
          if (move.visible !== undefined) node.object.visible = move.visible;
        }
        holder.updateMatrixWorld(true);
        for (const part of parts) {
          part.local.multiplyMatrices(file.frame, part.node.matrixWorld);
          part.shown = true;
          for (let node = part.node; node && node !== holder; node = node.parent) if (!node.visible) part.shown = false;
        }
      } };
    kit.set(null);
    for (const part of parts) part.kit = kit;
    // Then, a step each: its programs (and its fading copies'), its textures, its buffers.
    const linked = new Set();
    for (const part of parts) {
      const own = part.object.material;
      if (!linked.has(own)) {
        linked.add(own);
        add(`link ${part.name}`, () => link(file, part.object, own));
        for (const map of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'bumpMap', 'alphaMap']) if (own[map]) {
          if (!textures.has(own[map])) { const sent = sendTexture(own[map], `texture ${part.name} ${map}`); sent.catch(() => {}); textures.set(own[map], sent); }
          file.images.push(textures.get(own[map]));
        }
      }
      if (partSpec.fades !== false) add(`link ${part.name} fading`, () => { part.baseMaterial = own; part.fadeMaterial = veiled(part); link(file, part.object, part.fadeMaterial); });
      add(`buffers ${part.name}`, () => { if (!part.object.geometry.userData.tourSent) { part.object.geometry.userData.tourSent = true; upload(part.object.geometry); } });
    }
    return kit;
  }

  const started = Promise.resolve(typeof spec.finish === 'function' ? spec.finish({ THREE, renderer, base, room,
    texture: async (name, options = {}) => { const { flipY = true, ...rest } = options, texture = new THREE.Texture(await decoded(new URL(name, base).href, flipY)); texture.flipY = false; Object.assign(texture, rest); texture.needsUpdate = true; return texture; } }) : null)
    .then((made) => { library = made || null; }, (error) => { console.warn('[case-tour] The machines\' finishes are unavailable; the files\' own materials are used.', error); });
  // (wow-20261222) The files are fetched in the order the tour meets them, a set at a time, so the first set is in as soon as it can
  // be; the ones a visitor waits for go first.
  const inOrder = [...new Set([...(spec.sets || []).flat(), ...files.keys()])];
  let coming = 0;
  function fetchNext() {
    for (const id of wanted) if (!files.get(id).fetched) fetchModel(files.get(id), 'high');
    while (!coming) {
      const next = inOrder.find((id) => !files.get(id).fetched);
      if (!next) return;
      for (const id of (spec.sets || []).find((set) => set.includes(next)) || [next]) if (!files.get(id).fetched) fetchModel(files.get(id));
    }
  }
  function fetchModel(file, priority) {
    file.fetched = true; coming += 1;
    const url = new URL(file.file, base).href, parts = spec.parts.filter((part) => part.file === file.id);
    // (carbonSeat-tour, 2026-12-24: a file may bring its own reader, project-model-tour-package-20261223.js: { scene, bytes, steps })
    const bytes = file.reader ? file.reader({ url, signal: abort.signal, priority }) : fetchFile(url, abort.signal, priority);
    bytes.catch(() => {}).then(() => { coming -= 1; if (!disposed) fetchNext(); });
    Promise.all([bytes, started, uploadReady]).then(([buffer]) => {
      stats.bytes += buffer.byteLength ?? buffer.bytes;
      const parsed = (gltf) => {
        if (disposed) return;
        file.gltf = gltf;
        let left = parts.length;
        for (const partSpec of parts) add(`build ${partSpec.name}`, () => {
          kits.push(build(file, partSpec));
          if (--left) return;
          // (the last step for a file, queued after all of its links: ready when every program is linked and every
          // texture is there)
          add(`ready ${file.id}`, () => {
            const linked = Promise.race([Promise.all(file.links), new Promise((resolve) => setTimeout(resolve, LINK_WAIT_MS))]);
            Promise.all([linked, ...file.images]).then(() => { if (!disposed && file.state === 'asked') { file.state = 'ready'; due(); } }, (error) => fail(file, error));
          });
        });
      };
      if (file.reader) { for (const [name, run] of buffer.steps) add(`${name} ${file.id}`, run); add(`read ${file.id}`, () => parsed(buffer)); return; }
      add(`unpack ${file.id}`, () => { unpack(buffer); add(`parse ${file.id}`, () => { loader.parse(buffer, '', parsed, (error) => fail(file, error)); }); });
    }).catch((error) => fail(file, error));
  }
  fetchNext();

  const fileOfTask = (task) => [...files.values()].find((item) => task.name.endsWith(` ${item.id}`)) || files.get(spec.parts.find((part) => task.name.includes(` ${part.name}`))?.file);
  return {
    files, kits, stats, library: () => library,
    // The files in `wanted` are waited for: fetch them now, and take their steps first.
    prefer() { if (!disposed) fetchNext(); },
    get busy() { return queue.length > 0; },
    // The next step; false when there is none now.
    step() {
      const first = wanted.length ? queue.findIndex((item) => wanted.includes(fileOfTask(item)?.id)) : 0, task = queue.splice(Math.max(first, 0), 1)[0];
      if (!task) return false;
      const t0 = performance.now(), file = fileOfTask(task);
      try { task.run(); } catch (error) { if (file) fail(file, error); }
      const ms = performance.now() - t0;
      stats.steps += 1; stats.ms += ms;
      if (ms > stats.longest) { stats.longest = ms; stats.longestStep = task.name; }
      return true;
    },
    dispose() {
      disposed = true; abort.abort(); queue.length = 0;
      for (const kit of kits) for (const part of kit.parts) { part.object.removeFromParent(); part.object.material.dispose(); part.baseMaterial?.dispose(); part.fadeMaterial?.dispose(); }
      for (const file of files.values()) file.gltf?.scene.traverse((object) => { if (object.isMesh) object.material.dispose(); });
      for (const texture of textures.keys()) texture.dispose();
      for (const geometry of geometries) geometry.dispose();
      library?.dispose?.();
      uploadTarget.dispose(); uploadMaterial.dispose();
    },
  };
}
