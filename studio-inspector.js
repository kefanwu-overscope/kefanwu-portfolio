import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createProjectResourceCache, fetchProjectBuffer, abortError } from './studio-inspector-loader.js';
import { clampProgress, readBufferView, createSampledMotion } from './studio-motion-runtime.js?v=page-integrated-20260930';
import { applyPhotoFinish, applyPhotoPart } from './studio-photo-materials.js?v=steel-20261216';
import { installSourceMaterial } from './studio-inspector-materials.js?v=refined-20260930';
import { FILM_RENDER_ORDER, filmOf, finishesFor, installStudioFinish } from './studio-finishes-20261223.js';
import { fitCameraEnvelope } from './studio-inspector-camera.js';

const RELEASE = 'tours-20261227';
const ASSET_ROOT = new URL('./assets/studio-motion/', import.meta.url);
const WORLD_ROTATION = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
const toWorld = (point) => new THREE.Vector3().fromArray(point).applyQuaternion(WORLD_ROTATION);

function disposeObject(root) {
  const geometries = new Set();
  const materials = new Set();
  const textures = new Set();
  root.traverse((object) => {
    if (object.geometry) geometries.add(object.geometry);
    for (const material of (Array.isArray(object.material) ? object.material : [object.material])) {
      if (!material) continue;
      materials.add(material);
      for (const value of Object.values(material)) if (value?.isTexture) textures.add(value);
    }
  });
  for (const geometry of geometries) geometry.dispose();
  for (const material of materials) material.dispose();
  for (const texture of textures) texture.dispose();
}

function createMaterial(source, key) {
  const base = source.baseColor || [0.35, 0.35, 0.35, 1];
  const opacity = source.opacity ?? base[3] ?? 1;
  const settings = {
    name: source.name || '',
    color: new THREE.Color().setRGB(base[0], base[1], base[2]),
    metalness: source.metalness ?? 0,
    roughness: source.roughness ?? 0.5,
    opacity,
    transparent: opacity < 0.999 || source.transparent === true || !!source.tracks?.opacity,
    depthWrite: source.depthWrite ?? opacity >= 0.999,
    side: source.doubleSide ? THREE.DoubleSide : THREE.FrontSide,
    vertexColors: !!source.vertexColors,
    clearcoat: source.clearcoat ?? 0,
    clearcoatRoughness: source.clearcoatRoughness ?? 0.3,
    transmission: source.transmission ?? 0,
    ior: source.ior ?? 1.45,
  };
  const material = source.unlit ? new THREE.MeshBasicMaterial({ color: settings.color, side: settings.side,
    vertexColors: settings.vertexColors, transparent: settings.transparent, opacity: settings.opacity,
    depthWrite: settings.depthWrite, toneMapped: false }) : new THREE.MeshPhysicalMaterial(settings);
  if (source.emissive && material.emissive) material.emissive.fromArray(source.emissive);
  material.emissiveIntensity = source.emissiveIntensity ?? 1;
  source = applyPhotoFinish(key, material, source);
  material.userData.source = source;
  material.userData.motionUniforms = {};
  installSourceMaterial(material, source);
  if (source.finish) installStudioFinish(material, source);
  return material;
}

function createGeometry(source, buffer, { dynamic = false, sourceCoordinates = false } = {}) {
  const geometry = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'uv', 'color', 'sourceCoordinates', 'objectCoordinates', 'heatExposure', 'attributeOpacity', 'attributeRoughness']) {
    if (!source[name]) continue;
    if (name === 'sourceCoordinates' && !sourceCoordinates) continue;
    let array = readBufferView(buffer, source[name]);
    // Deforming positions must not overwrite the immutable source buffer or
    // any sibling that shares the original component geometry.
    if (dynamic && (name === 'position' || name === 'normal' || name.startsWith('attribute'))) array = array.slice();
    const attribute = new THREE.BufferAttribute(array, source[name].itemSize || (name === 'uv' ? 2 : 3));
    if (dynamic && (name === 'position' || name === 'normal' || name.startsWith('attribute'))) attribute.setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute(name, attribute);
  }
  if (source.index) geometry.setIndex(new THREE.BufferAttribute(readBufferView(buffer, source.index), 1));
  for (const group of source.groups || []) geometry.addGroup(group.start, group.count, group.materialIndex);
  if (!geometry.attributes.normal) geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

// Parts with identical absolute motion can use one mesh without changing any
// source vertex, material, transform or sample. Transparent parts retain their
// own sorting; steering retains individual meshes for annotations.
function batchRigidParts(key, manifest, root, nodes) {
  if (key === 'steering') return;
  const groups = new Map();
  for (let index = 0; index < nodes.length; index++) {
    const object = nodes[index], source = manifest.nodes[index], material = object.material;
    if (Array.isArray(material) || material.transparent || material.transmission > 0 || object.userData.presentationHidden ||
        Object.keys(source.tracks || {}).some((name) => !['position', 'quaternion', 'scale', 'visible'].includes(name))) continue;
    const attributes = Object.entries(object.geometry.attributes).map(([name, attribute]) => [name, attribute.itemSize, attribute.array.constructor.name]);
    const id = JSON.stringify([material.uuid, source.materialIndices, source.transform, source.visible, source.tracks, attributes]);
    if (!groups.has(id)) groups.set(id, []);
    groups.get(id).push(index);
  }
  const retired = new Set();
  for (const indices of groups.values()) {
    if (indices.length < 2) continue;
    const leader = nodes[indices[0]], geometry = new THREE.BufferGeometry();
    // Which source parts the merged vertices came from, in order (metadata
    // only: the line-layer renderers ink them by source part).
    leader.userData.batch = indices.map((index) => ({ name: manifest.nodes[index].name, group: manifest.nodes[index].group,
      vertices: nodes[index].geometry.attributes.position.count }));
    let vertices = 0, indexCount = 0;
    for (const index of indices) {
      const part = nodes[index].geometry;
      vertices += part.attributes.position.count;
      indexCount += part.index?.count || part.attributes.position.count;
    }
    for (const [name, attribute] of Object.entries(leader.geometry.attributes)) {
      const array = new attribute.array.constructor(vertices * attribute.itemSize);
      let offset = 0;
      for (const index of indices) {
        const source = nodes[index].geometry.attributes[name].array;
        array.set(source, offset); offset += source.length;
      }
      geometry.setAttribute(name, new THREE.BufferAttribute(array, attribute.itemSize, attribute.normalized));
    }
    const indexArray = new (vertices > 65535 ? Uint32Array : Uint16Array)(indexCount);
    let vertexOffset = 0, indexOffset = 0;
    for (const index of indices) {
      const part = nodes[index].geometry, source = part.index?.array;
      const count = source?.length || part.attributes.position.count;
      for (let i = 0; i < count; i++) indexArray[indexOffset++] = vertexOffset + (source ? source[i] : i);
      vertexOffset += part.attributes.position.count;
      retired.add(part);
    }
    geometry.setIndex(new THREE.BufferAttribute(indexArray, 1));
    geometry.computeBoundingBox(); geometry.computeBoundingSphere();
    leader.geometry = geometry;
    leader.name = `${leader.name} (+${indices.length - 1} matching parts)`;
    for (const index of indices.slice(1)) { root.remove(nodes[index]); nodes[index] = leader; }
  }
  const retained = new Set(nodes.map((node) => node.geometry));
  for (const geometry of retired) if (!retained.has(geometry)) geometry.dispose();
}

function buildResource(key, manifest, geometryBuffer, motionBuffer, { initial = false, loadMotion, batch = true } = {}) {
  if (manifest.schema !== 'studio-motion-v1' || manifest.coordinates !== 'blender-z-up') {
    throw new Error('Unsupported interactive model format.');
  }
  const root = new THREE.Group();
  root.name = key;
  root.quaternion.copy(WORLD_ROTATION);
  const materials = manifest.materials.map(source => createMaterial(source, key));
  const geometries = new Map();
  const nodes = [];
  const anchors = [];
  const sharedDynamic = new Map();
  try {
    for (const source of manifest.nodes) {
      const dynamic = !!(source.tracks?.deformationPosition || source.tracks?.attributeRoughness);
      const assigned = (source.materialIndices || [0]).map((index) => applyPhotoPart(key, source.name, materials[index]));
      const sourceCoordinates = assigned.some((material) => ['carbon', 'noise'].includes(material.userData.source.procedural?.type));
      const id = JSON.stringify(source.geometry);
      // The exporter certifies that this group has at most one visible cloth
      // at every source sample. All shared attributes are replaced on seek.
      const sharedId = dynamic && source.exclusiveDeformationGroup ? `${source.exclusiveDeformationGroup}:${id}` : null;
      let geometry = sharedId ? sharedDynamic.get(sharedId) : !dynamic && geometries.get(`${sourceCoordinates}:${id}`);
      if (!geometry) {
        geometry = createGeometry(source.geometry, geometryBuffer, { dynamic, sourceCoordinates });
        if (sharedId) sharedDynamic.set(sharedId, geometry);
        else if (!dynamic) geometries.set(`${sourceCoordinates}:${id}`, geometry);
      }
      if (assigned.some((material) => material.userData.source.procedural?.coordinateSpace === 'object') && !geometry.attributes.objectCoordinates) {
        geometry.setAttribute('objectCoordinates', new THREE.BufferAttribute(geometry.attributes.position.array.slice(), 3));
      }
      if (assigned.some((material) => material.userData.source.procedural?.type === 'carbon')) {
        const length = geometry.attributes.position.count;
        if (!geometry.attributes.attributeOpacity) geometry.setAttribute('attributeOpacity', new THREE.BufferAttribute(new Float32Array(length).fill(1), 1));
        if (!geometry.attributes.attributeRoughness) geometry.setAttribute('attributeRoughness', new THREE.BufferAttribute(new Float32Array(length).fill(assigned[0].roughness), 1));
      }
      const object = new THREE.Mesh(geometry, assigned.length === 1 ? assigned[0] : assigned);
      object.name = source.name;
      const opaqueSurface = assigned.every(material => !material.transparent && !material.userData.source.unlit && material.transmission < .02);
      object.castShadow = opaqueSurface;
      // A see-through wall (a slot's film finish) takes no hard shadow, and is drawn at its own fixed place in the order.
      const film = assigned.some(material => material.userData.source.finish?.film);
      object.receiveShadow = !film && assigned.some(material => !material.userData.source.unlit);
      if (film) object.renderOrder = FILM_RENDER_ORDER;
      const behind = film && filmOf(assigned[0])?.before; // (a milky wall looks at what is drawn behind it)
      if (behind) object.onBeforeRender = behind;
      object.userData.group = source.group;
      object.userData.sourceName = source.name;
      const transform = source.transform || {};
      object.position.fromArray(transform.position || [0, 0, 0]);
      object.quaternion.fromArray(transform.quaternion || [0, 0, 0, 1]);
      object.scale.fromArray(transform.scale || [1, 1, 1]);
      object.visible = source.visible !== false;
      if (key === 'ansysCfd' && (source.name === 'Pressure legend label' || source.name === 'Actual pressure range color scale' || source.name.startsWith('Pressure tick '))) {
        // The host presents the same source pressure scale as fixed, readable
        // HTML. These source-camera labels would turn backwards under orbit.
        object.userData.presentationHidden = true;
        object.visible = false;
      }
      object.matrixAutoUpdate = false;
      object.updateMatrix();
      if (dynamic) object.frustumCulled = false;
      root.add(object);
      nodes.push(object);
      const positions = geometry.attributes.position;
      const center = geometry.boundingBox.getCenter(new THREE.Vector3());
      let nearest = 0, distance = Infinity;
      const point = new THREE.Vector3();
      for (let i = 0; i < positions.count; i++) {
        const d = point.fromBufferAttribute(positions, i).distanceToSquared(center);
        if (d < distance) { distance = d; nearest = i; }
      }
      anchors.push({ ...(dynamic ? { positions, vertex: nearest } : { point: new THREE.Vector3().fromBufferAttribute(positions, nearest).toArray() }), bounds: geometry.boundingBox.clone() });
    }
    if (batch) batchRigidParts(key, manifest, root, nodes);
    const motion = createSampledMotion({ manifest, buffer: motionBuffer, nodes, materials, initial });
    motion.seek(0);
    root.updateMatrixWorld(true);
    // Box3 deliberately includes invisible assembly parts, which are still
    // needed to frame a complete assembly/explosion without clipping.
    const bounds = new THREE.Box3();
    for (const node of new Set(nodes)) if (!node.userData.presentationHidden) bounds.expandByObject(node);
    // (seven-tours-20261223: but for parts that say so, `framed: false`: a tour's hidden sets are lit with the rest and leave the frame as it is)
    const framed = manifest.nodes.some((source) => source.framed === false) ? new THREE.Box3() : null;
    if (framed) manifest.nodes.forEach((source, i) => { if (source.framed !== false && nodes[i]) framed.expandByObject(nodes[i]); });
    // Analytic mechanisms can extend beyond the archived one-sided samples.
    // Their initial controller exposes the same envelope as full motion, so
    // camera fitting is complete before the first visible source pose.
    const motionBounds = motion.bounds || manifest.bounds?.motion;
    if (motionBounds && key !== 'ansysCfd') {
      const { min, max } = motionBounds;
      for (const x of [min[0], max[0]]) for (const y of [min[1], max[1]]) for (const z of [min[2], max[2]]) { bounds.expandByPoint(toWorld([x, y, z])); framed?.expandByPoint(toWorld([x, y, z])); }
    }
    let motionController = null, motionRequest = null, closed = false;
    const entry = {
      key, root, manifest, motion, nodes, anchors, bounds, framed, motionReady: !initial,
      get byteLength() {
        let gpuBytes = 0;
        const buffers = new Set(entry.motion.buffers);
        for (const geometry of new Set(nodes.map((object) => object.geometry))) {
          for (const attribute of [...Object.values(geometry.attributes), geometry.index].filter(Boolean)) {
            gpuBytes += attribute.array.byteLength; buffers.add(attribute.array.buffer);
          }
        }
        return gpuBytes + [...buffers].reduce((total, buffer) => total + buffer.byteLength, 0);
      },
      ensureMotion() {
        if (closed) return Promise.reject(abortError());
        if (entry.motionReady) return Promise.resolve(entry);
        if (motionRequest) return motionRequest;
        const controller = new AbortController(); motionController = controller;
        const request = (async () => {
          const buffer = await loadMotion(controller.signal);
          if (closed || controller.signal.aborted) throw abortError();
          const next = createSampledMotion({ manifest, buffer, nodes, materials });
          next.seek(0);
          entry.motion = next; entry.motionReady = true;
          return entry;
        })();
        motionRequest = request;
        request.finally(() => {
          if (motionRequest === request) { motionRequest = null; motionController = null; }
        }).catch(() => {});
        return request;
      },
      cancelMotion() { motionController?.abort(); motionController = null; motionRequest = null; },
      dispose() { closed = true; entry.cancelMotion(); disposeObject(root); },
    };
    return entry;
  } catch (error) {
    disposeObject(root);
    for (const material of materials) material.dispose();
    throw error;
  }
}

// Re-framed frame derivatives (assets/exploded/aura-reframe-20261022). A page
// that shows those frames passes derivativeFrames:true so its live view keeps
// the same composition; every other caller keeps the source framing.
// (scanner: its model of 2026-12-23 has a back fan and a hanging cable, and the camera, which fits the whole, would stand 3 % further off)
const derivativeFraming = Object.freeze({ aura: Object.freeze({ scale: 1.38, x: .5, y: .433 }), scanner: Object.freeze({ scale: 1.033, x: .5, y: .5 }) });

/**
 * Independent project workbench. The host hides/suspends its room renderer
 * while active; this renderer never schedules work for the hidden room.
 */
export function createStudioInspector({
  canvas,
  onStatus = () => {},
  onProgress = () => {},
  onPlaybackChange = () => {},
  onPartSelect = () => {},
  onFrame = () => {},
  // Optional pass drawn over each finished frame (the line-layer renderers).
  // Returning true asks for one more frame. Absent, nothing changes.
  afterRender = null,
  // Optional director (a scripted model tour, project-model-tour-render-20261205.js):
  // called before each frame is drawn, it may pose the nodes and the camera. Returning
  // true draws this frame and asks for the next. Absent, nothing changes.
  beforeRender = null,
  // Optional canvas resolution ({ devicePixelRatio, width, height, tier } -> device pixels per
  // CSS pixel; the tour's tourPixelRatio). Absent, the caps below apply (2, or 1.25 on tier low).
  pixelRatio = null,
  manifestUrl,
  quality = 'auto',
  transparentBackground = false,
  backgroundColor = 0x191919,
  derivativeFrames = false,
  framing = derivativeFrames ? derivativeFraming : {},
  // Shader programs link off the main thread and are complete before their first
  // draw (the detail pages, where a drawing or a card morph is on screen while the
  // model loads). Absent, the environment is built here and programs link inside
  // the first draw, as the export tools expect.
  warmPrograms = false,
  // While this returns true the canvas draws nothing and everything else goes on: a
  // model's first draw compiles shader variants on the GPU thread on Direct3D, which
  // stops the page's compositor too (250 ms on the detail pages), and the drawing that
  // covers the model until it ends must not stop.
  holdDraw = null,
  // false keeps every source part its own mesh, as steering always has (a model tour dims and points at
  // parts one by one). Absent, parts with identical motion are batched into one mesh as before.
  batchParts = true,
  // false never fetches the source motion (a model tour that poses the model itself: vineRobot v2); the
  // first pose (the initial motion) still loads with the model. Absent, nothing changes.
  sourceMotion = true,
} = {}) {
  if (!canvas) throw new Error('The project workbench needs a canvas.');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: transparentBackground, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(backgroundColor, transparentBackground ? 0 : 1);
  if (renderer.shadowMap) {
    renderer.shadowMap.enabled = true;
    // r185 replaced PCFSoftShadowMap with this type (same filtering, no warning).
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
  }
  const scene = new THREE.Scene();
  // An opaque page-matched backdrop also participates in the transmission
  // pass, so clear acrylic refracts the same surface shown behind the model.
  scene.background = transparentBackground ? null : new THREE.Color(backgroundColor);
  let environmentTarget;
  // 2026-11-04: reading a program's uniforms before its link has finished blocks
  // the main thread on the shader compiler. That wait, not the model's data, was
  // the long tasks on a live stage: about 380 ms in this environment's PMREM passes
  // and 250 ms in the model's first draw (buildResource itself takes 23 ms at 1920,
  // CPU profile). With KHR_parallel_shader_compile the link runs elsewhere and its
  // completion can be polled, so both are compiled first and drawn once linked.
  const lateLink = warmPrograms && renderer.extensions.has('KHR_parallel_shader_compile');
  function rebuildEnvironment() {
    environmentTarget?.dispose();
    const environment = new RoomEnvironment();
    const pmrem = new THREE.PMREMGenerator(renderer);
    environmentTarget = pmrem.fromScene(environment, 0.04);
    scene.environment = environmentTarget.texture;
    environment.dispose();
    pmrem.dispose();
  }
  if (!lateLink) rebuildEnvironment();
  scene.environmentIntensity = 0.65;
  scene.add(new THREE.HemisphereLight(0xffffff, 0x737373, 1));
  const keyLight = new THREE.DirectionalLight(0xffffff, 2.5);
  keyLight.position.set(4, 6, 5);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(window.innerWidth < 820 ? 512 : 1024, window.innerWidth < 820 ? 512 : 1024);
  keyLight.shadow.bias = -.00008;
  scene.add(keyLight);
  const fillLight = new THREE.DirectionalLight(0xffffff, 1.3);
  fillLight.position.set(-5, 2, -3);
  scene.add(fillLight);

  let camera = new THREE.PerspectiveCamera(38, 1, 0.001, 1000);
  camera.position.set(3, 2, 3);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.11;
  controls.enablePan = false;
  controls.rotateSpeed = 0.7;
  controls.zoomSpeed = 0.85;
  controls.minPolarAngle = 0.005;
  controls.maxPolarAngle = Math.PI - 0.005;
  controls.screenSpacePanning = true;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const lowTier = window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 820;
  let disposed = false;
  let active = true;
  let contextLost = false;
  let playing = false;
  let direction = 1;
  let progress = 0;
  let selectedKey = null;
  let resource = null;
  let state = 'idle';
  let raf = 0;
  let lastTime = 0;
  let dirty = true;
  let interaction = false;
  let loadTicket = 0;
  let sourceView = null;
  let viewHeight = 2;
  let frameWidth = 3;
  let frameAspect = 1.5;
  let radius = 1;
  let selectedAt = 0;
  let renderedFrames = 0;
  let shadowUpdates = 0;
  let poseDirty = false;
  let insideFrame = false;
  let motionTask = null;
  let motionCompletion = Promise.resolve(null);
  let motionError = false;
  const saved = new Map();
  const frameSamples = [];
  let manifestIndexRequest = null;
  const manifestIndexController = new AbortController();

  // Every program so far has linked and read its uniform table (the step three
  // otherwise runs inside the program's first draw). A driver that never reports
  // completion costs at most the cap, then the first draw links as it would without this.
  function programsLinked() {
    const cap = performance.now() + 4000;
    return new Promise((resolve) => {
      const check = () => {
        if (disposed || renderer.getContext().isContextLost()) { resolve(); return; }
        let waiting = false;
        for (const program of renderer.info.programs) {
          if (program.isReady()) program.getUniforms();
          else waiting = true;
        }
        if (waiting && performance.now() < cap) setTimeout(check, 10);
        else resolve();
      };
      check();
    });
  }
  // A dry pass of the PMREM generator: each of its render passes becomes a compile,
  // so all its programs start linking and nothing waits. The real pass then finds
  // them in the program cache (the dry pass holds them until it has run). Until this
  // pass ends there is no environmentTarget; an inspector disposed before then (a page
  // back from the bfcache during its first second) releases the pass itself, while the
  // renderer still knows the textures the pass allocated.
  let releaseWarmPass = null;
  async function warmEnvironment() {
    const room = new RoomEnvironment();
    const dry = new THREE.PMREMGenerator(new Proxy(renderer, {
      get: (target, name) => (name === 'render' ? (object, view) => { target.compile(object, view); } : target[name]),
      set: (target, name, value) => { target[name] = value; return true; },
    }));
    let unused = null;
    releaseWarmPass = () => {
      releaseWarmPass = null;
      unused?.dispose();
      dry.dispose();
      room.dispose();
    };
    try {
      unused = dry.fromScene(room, 0.04);
      await programsLinked();
    } finally {
      if (!disposed && !contextLost) rebuildEnvironment();
      releaseWarmPass?.();
    }
  }
  const environmentReady = lateLink ? warmEnvironment().catch(() => {}) : null;

  async function resolveManifestUrl(key, signal) {
    if (manifestUrl) {
      const relative = typeof manifestUrl === 'function' ? manifestUrl(key) :
        `${manifestUrl.replace(/\/$/, '')}/${encodeURIComponent(key)}/manifest.json`;
      return new URL(relative, document.baseURI);
    }
    if (signal.aborted) throw abortError();
    if (!manifestIndexRequest) {
      // The small catalog belongs to this inspector, so switching projects
      // must not abort a request that the next selection also needs.
      const request = (async () => {
        const response = await fetch(new URL(`index.json?v=${RELEASE}`, ASSET_ROOT), { signal: manifestIndexController.signal });
        if (!response.ok) throw new Error(`The interactive project catalog could not load (${response.status}).`);
        const index = await response.json();
        if (index.schema !== 'studio-motion-index-v1' || !index.projects || typeof index.projects !== 'object') {
          throw new Error('Unsupported interactive project catalog.');
        }
        return index;
      })();
      manifestIndexRequest = request;
      request.catch(() => { if (manifestIndexRequest === request) manifestIndexRequest = null; });
    }
    const index = await new Promise((resolve, reject) => {
      const abort = () => { signal.removeEventListener('abort', abort); reject(abortError()); };
      signal.addEventListener('abort', abort, { once: true });
      manifestIndexRequest.then(
        (value) => { signal.removeEventListener('abort', abort); resolve(value); },
        (error) => { signal.removeEventListener('abort', abort); reject(error); },
      );
    });
    if (signal.aborted) throw abortError();
    const relative = index.projects[key]?.manifest;
    if (typeof relative !== 'string' || !relative) throw new Error('This interactive project is unavailable.');
    return new URL(relative, ASSET_ROOT);
  }

  const cache = createProjectResourceCache({
    maxEntries: 2,
    maxBytes: lowTier ? 100 * 1024 * 1024 : 192 * 1024 * 1024,
    dispose: (entry) => entry.dispose(),
    load: async (key, signal, reserve) => {
      const url = await resolveManifestUrl(key, signal);
      if (signal.aborted) throw abortError();
      const response = await fetch(url, { signal });
      if (!response.ok) throw new Error(`The interactive model could not load (${response.status}).`);
      const manifest = await response.json();
      const buffers = manifest.buffers || {};
      const geometryFile = typeof buffers.geometry === 'string' ? buffers.geometry : buffers.geometry?.url || buffers.geometry?.uri;
      const motionFile = typeof buffers.motion === 'string' ? buffers.motion : buffers.motion?.url || buffers.motion?.uri;
      const initialFile = typeof buffers.initialMotion === 'string' ? buffers.initialMotion : buffers.initialMotion?.url || buffers.initialMotion?.uri;
      // Includes decoded attributes and likely GPU copies, leaving space before
      // any incoming binary starts to inflate. Precise accounting follows build.
      reserve((buffers.geometry?.byteLength || 0) * 3 + (buffers.motion?.byteLength || 0) * 2);
      const [geometryBuffer, motionBuffer] = await Promise.all([
        fetchProjectBuffer(new URL(geometryFile || 'geometry.bin.gz', url), { signal }),
        fetchProjectBuffer(new URL(initialFile || motionFile || 'motion.bin.gz', url), { signal }),
        finishesFor(manifest),
      ]);
      if (signal.aborted) throw abortError();
      return buildResource(key, manifest, geometryBuffer, motionBuffer, { initial: !!initialFile, batch: batchParts,
        loadMotion: (motionSignal) => {
          cache.reserve((buffers.motion?.byteLength || 0) * 2, 0);
          return fetchProjectBuffer(new URL(motionFile || 'motion.bin.gz', url), { signal: motionSignal });
        },
      });
    },
  });

  function emitStatus(next, extra = {}) {
    state = next;
    onStatus({ state: next, key: selectedKey, ...extra });
  }

  renderer.debug.onShaderError = (context, program, vertexShader, fragmentShader) => {
    console.error('[studio] Source material could not compile', context.getProgramInfoLog(program),
      context.getShaderInfoLog(vertexShader), context.getShaderInfoLog(fragmentShader));
    emitStatus('error', { message: 'This browser could not render the source material. The case study preview is still available.' });
    pause();
  };

  function invalidate() {
    dirty = true;
    if (!raf && !insideFrame && !disposed && active && !contextLost && !document.hidden) raf = requestAnimationFrame(frame);
  }

  function notifyPlayback() { onPlaybackChange({ playing, direction }); }

  function pause() {
    if (!playing) return;
    playing = false;
    notifyPlayback();
  }

  function setProgress(value) {
    if (disposed) return;
    const next = clampProgress(value);
    if (resource && !resource.motionReady && next !== 0) return;
    if (next === progress && !poseDirty) return;
    progress = next;
    poseDirty = true;
    invalidate();
  }

  // An opt-in director (the detail-page model tour, project-model-tour-render-20261205.js) poses the
  // source motion from inside its beforeRender: this seeks it at once, so the frame about to be drawn
  // shows that pose (setProgress takes effect on the next frame, and not at all on a frame drawn while
  // the tour is paused). False, and nothing changes, while the motion has not loaded. Unused, nothing changes.
  function seekMotion(value) {
    if (disposed || !resource?.motionReady) return false;
    const next = clampProgress(value);
    if (next !== progress || poseDirty) {
      progress = next;
      resource.motion.seek(progress);
      if (renderer.shadowMap) renderer.shadowMap.needsUpdate = true;
      poseDirty = false;
      onProgress(progress);
    }
    return true;
  }

  function frame(time) {
    raf = 0;
    if (disposed || !active || contextLost || document.hidden) return;
    insideFrame = true;
    const dt = lastTime ? Math.min((time - lastTime) / 1000, 0.08) : 0;
    lastTime = time;
    if (playing && resource) {
      setProgress(progress + direction * dt / resource.motion.duration);
      if ((direction > 0 && progress >= 1) || (direction < 0 && progress <= 0)) pause();
    }
    if (poseDirty && resource) {
      resource.motion.seek(progress);
      if (renderer.shadowMap) renderer.shadowMap.needsUpdate = true;
      onProgress(progress);
      poseDirty = false;
    }
    const moving = controls.update();
    let again = false;
    // An opt-in director (the detail-page model tour) returns true to draw this frame, or
    // 'tick' to keep the loop running without a WebGL frame (its page layers still move).
    const directive = beforeRender && resource && !holdDraw?.() ? beforeRender({ renderer, scene, camera, controls, nodes: resource.nodes, manifest: resource.manifest, sourceView, time }) : false;
    const directed = directive === true, ticking = directive === 'tick';
    if (dirty || moving || playing || directed) {
      if (!holdDraw?.()) {
        const started = performance.now();
        if (resource && renderer.shadowMap?.needsUpdate) shadowUpdates++;
        renderer.render(scene, camera);
        if (afterRender) again = afterRender({ renderer, scene, camera, nodes: resource?.nodes || [] }) === true;
        renderedFrames += 1;
        onFrame({ progress });
        frameSamples.push(performance.now() - started);
        if (frameSamples.length > 120) frameSamples.shift();
        dirty = again;
      }
      if (motionTask && !motionTask.scheduled) {
        const task = motionTask;
        task.scheduled = true;
        // Let the first source pose reach the screen before animation download
        // and decoding compete with its shader compilation and upload.
        requestAnimationFrame(() => setTimeout(() => finishMotion(task), 0));
      }
    }
    insideFrame = false;
    if ((playing || moving || interaction || again || directed || ticking) && !raf) raf = requestAnimationFrame(frame);
    else if (!raf) lastTime = 0;
  }

  async function finishMotion(task) {
    if (task !== motionTask || disposed || task.ticket !== loadTicket || task.signal?.aborted) { task.resolve(null); return; }
    try {
      await task.entry.ensureMotion();
      if (task !== motionTask || disposed || task.ticket !== loadTicket || task.signal?.aborted) { task.resolve(null); return; }
      motionError = false;
      poseDirty = true;
      setProgress(task.restoreProgress);
      cache.trim();
      if (!contextLost) emitStatus('ready', { motionReady: true, manifest: task.entry.manifest, message: 'Drag to rotate · scroll to zoom', loadMilliseconds: performance.now() - selectedAt });
      invalidate();
      task.resolve({ key: task.entry.key, motionReady: true });
    } catch (error) {
      if (task === motionTask && !disposed && task.ticket === loadTicket && error.name !== 'AbortError') {
        motionError = true;
        if (!contextLost) emitStatus('ready', { motionReady: false, motionError: true, manifest: task.entry.manifest, message: 'Animation could not load. You can still rotate the model.', error });
      }
      task.resolve(null);
    } finally {
      task.signal?.removeEventListener('abort', task.abort);
      if (motionTask === task) motionTask = null;
    }
  }

  function prepareMotion(entry, ticket, { signal, restoreProgress = 0 } = {}) {
    if (entry.motionReady) return Promise.resolve({ key: entry.key, motionReady: true });
    return new Promise((resolve) => {
      const task = { entry, ticket, signal, restoreProgress, resolve, scheduled: false,
        abort() {
          entry.cancelMotion();
          signal?.removeEventListener('abort', task.abort);
          if (motionTask === task) motionTask = null;
          resolve(null);
        },
      };
      signal?.addEventListener('abort', task.abort, { once: true });
      motionTask = task;
      if (signal?.aborted) task.abort();
    });
  }

  function cancelMotionTask() {
    if (!motionTask) return;
    motionTask.signal?.removeEventListener('abort', motionTask.abort);
    motionTask.abort(); motionTask = null;
  }

  function retryMotion() {
    if (!resource || disposed || !sourceMotion) return Promise.resolve(null);
    if (resource.motionReady || motionTask) return motionCompletion;
    motionError = false;
    motionCompletion = prepareMotion(resource, loadTicket, { restoreProgress: progress });
    emitStatus('ready', { motionReady: false, manifest: resource.manifest, message: 'Loading animation…' });
    invalidate();
    return motionCompletion;
  }

  function resize() {
    if (disposed) return;
    const box = canvas.getBoundingClientRect();
    const width = Math.max(1, box.width);
    const height = Math.max(1, box.height);
    const tier = quality === 'auto' ? (lowTier ? 'low' : 'high') : quality;
    const shadowSize = tier === 'low' ? 512 : 1024;
    if (keyLight.shadow.mapSize.x !== shadowSize) {
      keyLight.shadow.map?.dispose(); keyLight.shadow.map = null;
      keyLight.shadow.mapSize.set(shadowSize, shadowSize);
      if (renderer.shadowMap) renderer.shadowMap.needsUpdate = true;
    }
    const ratio = typeof pixelRatio === 'function' ? Number(pixelRatio({ devicePixelRatio: window.devicePixelRatio || 1, width, height, tier })) : NaN;
    renderer.setPixelRatio(ratio > 0 ? ratio : Math.min(window.devicePixelRatio || 1, tier === 'low' ? 1.25 : 2));
    renderer.setSize(width, height, false);
    if (camera.isOrthographicCamera) {
      viewHeight = frameWidth / Math.min(width / height, frameAspect);
      camera.left = -viewHeight * width / height / 2;
      camera.right = viewHeight * width / height / 2;
      camera.top = viewHeight / 2;
      camera.bottom = -viewHeight / 2;
    } else camera.aspect = width / height;
    camera.updateProjectionMatrix();
    applyViewCrop(width, height);
    invalidate();
  }

  // A host page may magnify the fixed source framing, as a portrait story does
  // for a project's whole-timeline footprint. data-view-crop="scale x y" maps a
  // canvas point p to (x, y) * size + scale * p. It is a pure view offset: the
  // camera direction, fitted envelope, poses and materials stay unchanged.
  function applyViewCrop(width, height) {
    const [scale, x, y] = (canvas.dataset?.viewCrop || '').split(' ').map(Number);
    if (scale > 1 && Number.isFinite(x) && Number.isFinite(y)) camera.setViewOffset(width, height, -x * width / scale, -y * height / scale, width / scale, height / scale);
    else if (camera.view?.enabled) camera.clearViewOffset();
  }

  // Free exploration starts from the visible pose: keep the current viewing
  // direction and fit the bounds of the parts shown now, plus a margin.
  function fitPose({ margin = 1.15 } = {}) {
    if (!resource || disposed) return false;
    resource.root.updateMatrixWorld(true);
    const forward = controls.target.clone().sub(camera.position).normalize();
    const right = forward.clone().cross(camera.up).normalize(), up = right.clone().cross(forward).normalize();
    const min = new THREE.Vector3(Infinity, Infinity, Infinity), max = new THREE.Vector3(-Infinity, -Infinity, -Infinity);
    const point = new THREE.Vector3(), local = new THREE.Vector3();
    for (const object of new Set(resource.nodes)) {
      if (!object.visible || object.userData.presentationHidden) continue;
      // Deforming cloth and membranes only know their current extent.
      if (!object.frustumCulled) object.geometry.computeBoundingBox();
      const bounds = object.geometry.boundingBox;
      for (const x of [bounds.min.x, bounds.max.x]) for (const y of [bounds.min.y, bounds.max.y]) for (const z of [bounds.min.z, bounds.max.z]) {
        point.set(x, y, z).applyMatrix4(object.matrixWorld);
        local.set(point.dot(right), point.dot(up), point.dot(forward));
        min.min(local); max.max(local);
      }
    }
    if (!Number.isFinite(min.x)) return false;
    const box = canvas.getBoundingClientRect();
    const aspect = Math.max(0.2, box.width / Math.max(1, box.height));
    const extent = max.clone().sub(min), middle = min.clone().add(max).multiplyScalar(.5);
    const target = right.clone().multiplyScalar(middle.x).addScaledVector(up, middle.y).addScaledVector(forward, middle.z);
    const width = Math.max(extent.x, extent.y * aspect, radius * .02) * margin;
    let distance = Math.max(camera.position.distanceTo(controls.target), extent.z + radius * .2);
    if (!camera.isOrthographicCamera) {
      const tangent = Math.tan((camera.fov || 38) * Math.PI / 360);
      distance = extent.z / 2 + width / 2 / (tangent * aspect);
    }
    const position = target.clone().addScaledVector(forward, -distance);
    applyView({ position: position.toArray(), target: target.toArray(), up: camera.up.toArray(), zoom: 1, frameWidth: width, frameAspect: aspect });
    return true;
  }

  function captureView() {
    return { position: camera.position.toArray(), target: controls.target.toArray(), up: camera.up.toArray(), zoom: camera.zoom, frameWidth, frameAspect };
  }

  function applyView(view) {
    if (view.frameWidth) frameWidth = view.frameWidth;
    if (view.frameAspect) frameAspect = view.frameAspect;
    controls.stopListenToKeyEvents();
    camera.position.fromArray(view.position);
    camera.up.fromArray(view.up || [0, 1, 0]);
    controls.target.fromArray(view.target);
    camera.zoom = view.zoom || 1;
    camera.lookAt(controls.target);
    camera.updateProjectionMatrix();
    // Consume any old damping delta before restoring the selected view.
    const damping = controls.enableDamping;
    controls.enableDamping = false;
    controls.update();
    camera.position.fromArray(view.position);
    controls.target.fromArray(view.target);
    camera.lookAt(controls.target);
    controls.update();
    controls.enableDamping = damping;
    resize();
    invalidate();
  }

  function initializeCamera(entry) {
    const bounds = entry.bounds;
    const center = bounds.getCenter(new THREE.Vector3());
    const size = bounds.getSize(new THREE.Vector3());
    radius = Math.max(size.length() / 2, 0.01);
    // One fixed source-light volume contains the whole mechanism envelope.
    // Orbiting/repainting UI reuses this map; only an applied pose invalidates it.
    keyLight.position.copy(center).addScaledVector(new THREE.Vector3(4, 6, 5).normalize(), radius * 3);
    keyLight.target.position.copy(center); keyLight.target.updateMatrixWorld();
    const shadowCamera = keyLight.shadow.camera;
    shadowCamera.left = shadowCamera.bottom = -radius * 1.08;
    shadowCamera.right = shadowCamera.top = radius * 1.08;
    shadowCamera.near = radius * .25; shadowCamera.far = radius * 6;
    shadowCamera.updateProjectionMatrix();
    keyLight.shadow.normalBias = radius * .0007;
    if (renderer.shadowMap) renderer.shadowMap.needsUpdate = true;
    const source = entry.manifest.camera || {};
    const box = canvas.getBoundingClientRect();
    const aspect = Math.max(0.2, box.width / Math.max(1, box.height));
    const orthographic = source.type === 'orthographic' || source.type === 'ORTHO' || source.orthoScale != null;
    camera = orthographic ? new THREE.OrthographicCamera(-1, 1, 1, -1, 0.001, 1000) : new THREE.PerspectiveCamera(source.fov || 38, aspect, 0.001, 1000);
    controls.object = camera;
    camera.near = Math.max(radius / 1000, 0.0001);
    camera.far = Math.max(radius * 100, 100);
    controls.minDistance = radius * 0.2;
    controls.maxDistance = radius * 12;
    controls.minZoom = 0.35;
    controls.maxZoom = 6;
    const sourcePosition = source.position ? toWorld(source.position) : center.clone().add(new THREE.Vector3(1, 0.6, 1).normalize().multiplyScalar(radius * 3.4));
    const target = source.target ? toWorld(source.target) : center;
    const up = source.up ? toWorld(source.up).normalize() : new THREE.Vector3(0, 1, 0);
    const sourceAspect = source.aspect || 1.5;
    // Blender's ortho_scale is horizontal for the landscape source images.
    // Preserve their camera direction while widening portrait framing so the
    // same complete project remains visible on a phone.
    frameWidth = source.orthoScale || radius * 2.2 * sourceAspect;
    frameAspect = sourceAspect;
    // Fit once to the entire source motion envelope using the original camera
    // axes. This keeps distant exploded components visible without moving the
    // camera as progress changes or altering the initial viewing direction.
    const fitted = fitCameraEnvelope({ bounds: entry.framed || bounds, position: sourcePosition, target, up, sourceAspect, aspect, fov: camera.fov || 38, orthoScale: frameWidth });
    if (orthographic) frameWidth = fitted.frameWidth;
    else sourcePosition.copy(target).addScaledVector(fitted.forward, -fitted.distance);
    // A dated frame derivative may re-frame one small project. Its centre (x, y,
    // fractions of the fitted landscape source frame, y down) moves to the
    // middle, then the orthographic width shrinks by its scale. The direction,
    // envelope fit, poses and materials are unchanged, so every page that
    // shows those frames passes the same entry to its live view.
    const reframe = framing[entry.key];
    if (orthographic && reframe?.scale > 1) {
      const right = fitted.forward.clone().cross(up).normalize(), cameraUp = right.clone().cross(fitted.forward).normalize();
      const shift = right.multiplyScalar((reframe.x - .5) * frameWidth).addScaledVector(cameraUp, (.5 - reframe.y) * frameWidth / frameAspect);
      target.add(shift); sourcePosition.add(shift); frameWidth /= reframe.scale;
    }
    sourceView = { position: sourcePosition.toArray(), target: target.toArray(), up: up.toArray(), zoom: 1, frameWidth, frameAspect };
    resize();
    applyView(sourceView);
    controls.saveState();
  }

  async function selectProject(key, { signal } = {}) {
    if (disposed) throw abortError();
    const ticket = ++loadTicket;
    cancelMotionTask();
    motionError = false;
    pause();
    if (resource) {
      saved.set(resource.key, { progress, view: captureView() });
      scene.remove(resource.root);
      renderer.renderLists.dispose();
      resource = null;
    }
    selectedKey = key;
    selectedAt = performance.now();
    emitStatus('loading', { message: 'Loading interactive model…' });
    invalidate();
    try {
      const entry = await cache.select(key, { signal });
      if (disposed || ticket !== loadTicket || signal?.aborted) throw abortError();
      if (lateLink) {
        await environmentReady;
        // A task of its own after the build.
        await new Promise((resolve) => setTimeout(resolve));
        if (disposed || ticket !== loadTicket || signal?.aborted) throw abortError();
        // Not in the scene yet, so no frame can draw (and wait on) a program still linking.
        renderer.compile(entry.root, camera, scene);
        await programsLinked();
        if (disposed || ticket !== loadTicket || signal?.aborted) throw abortError();
      }
      resource = entry;
      scene.add(entry.root);
      initializeCamera(entry);
      const previous = saved.get(key);
      poseDirty = true;
      setProgress(entry.motionReady ? previous?.progress || 0 : 0);
      if (previous?.view) applyView(previous.view);
      frameSamples.length = 0;
      motionCompletion = sourceMotion ? prepareMotion(entry, ticket, { signal, restoreProgress: previous?.progress || 0 }) : Promise.resolve(null);
      if (!contextLost) emitStatus('ready', { motionReady: entry.motionReady, message: entry.motionReady ? 'Drag to rotate · scroll to zoom' : 'Loading animation…', manifest: entry.manifest, loadMilliseconds: performance.now() - selectedAt });
      invalidate();
      return { key, manifest: entry.manifest, progress, motionReady: entry.motionReady, whenMotionReady: motionCompletion };
    } catch (error) {
      if (disposed || ticket !== loadTicket || error.name === 'AbortError') return null;
      emitStatus('error', { message: error.message || 'The interactive model is unavailable.', error });
      return null;
    }
  }

  function play({ direction: nextDirection = direction } = {}) {
    if (disposed || !resource?.motionReady || !active || contextLost) return;
    direction = nextDirection < 0 ? -1 : 1;
    if ((direction > 0 && progress >= 1) || (direction < 0 && progress <= 0)) setProgress(direction > 0 ? 0 : 1);
    playing = true;
    lastTime = 0;
    notifyPlayback();
    invalidate();
  }

  function setView(view) {
    if (!resource || !sourceView) return;
    if (view === 'source' || view === 'reset') { applyView(sourceView); return; }
    const vectors = { front: [0, 0, 1], side: [1, 0, 0], top: [0, 1, 0.001], iso: [1, 0.7, 1] };
    if (!vectors[view]) return;
    const target = resource.bounds.getCenter(new THREE.Vector3());
    const position = new THREE.Vector3().fromArray(vectors[view]).normalize().multiplyScalar(radius * 3.5).add(target);
    applyView({ position: position.toArray(), target: target.toArray(), up: [0, 1, 0], zoom: 1, frameWidth: radius * 2.2, frameAspect: 1 });
  }

  function setActive(value) {
    active = !!value;
    controls.enabled = active && !contextLost;
    if (!active) {
      pause();
      cancelAnimationFrame(raf);
      raf = 0;
      lastTime = 0;
    } else { resize(); invalidate(); }
  }

  const change = () => invalidate();
  const interactionStart = () => { interaction = true; invalidate(); };
  const interactionEnd = () => { interaction = false; invalidate(); };
  controls.addEventListener('change', change);
  controls.addEventListener('start', interactionStart);
  controls.addEventListener('end', interactionEnd);
  const visibilityChange = () => {
    if (document.hidden) {
      pause(); cancelAnimationFrame(raf); raf = 0; lastTime = 0;
    } else invalidate();
  };
  const lost = (event) => {
    event.preventDefault();
    contextLost = true;
    controls.enabled = false;
    pause();
    cancelAnimationFrame(raf); raf = 0;
    emitStatus('context-lost', { message: 'The 3D view was interrupted. Restoring the model…' });
  };
  const restored = () => {
    contextLost = false;
    renderer.setClearColor(backgroundColor, transparentBackground ? 0 : 1);
    if (renderer.shadowMap) renderer.shadowMap.needsUpdate = true;
    rebuildEnvironment();
    controls.enabled = active;
    emitStatus(resource ? 'ready' : 'idle', { message: '3D view restored.', ...(resource ? { manifest: resource.manifest, motionReady: resource.motionReady, motionError } : {}) });
    resize();
  };
  const reducedChange = () => { if (reducedMotion.matches) pause(); };
  document.addEventListener('visibilitychange', visibilityChange);
  canvas.addEventListener('webglcontextlost', lost);
  canvas.addEventListener('webglcontextrestored', restored);
  reducedMotion.addEventListener('change', reducedChange);
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);

  const raycaster = new THREE.Raycaster();
  let pointerDown = null;
  const pointerStart = (event) => { pointerDown = [event.clientX, event.clientY]; };
  const pointerEnd = (event) => {
    if (selectedKey !== 'steering' || !resource || !pointerDown || Math.hypot(event.clientX - pointerDown[0], event.clientY - pointerDown[1]) > 5) return;
    pointerDown = null;
    const box = canvas.getBoundingClientRect();
    raycaster.setFromCamera(new THREE.Vector2((event.clientX - box.left) / box.width * 2 - 1, -(event.clientY - box.top) / box.height * 2 + 1), camera);
    const hit = raycaster.intersectObjects(resource.nodes, false).find((result) => result.object.visible);
    if (hit) onPartSelect({ key: selectedKey, name: hit.object.name, group: hit.object.userData.group });
  };
  canvas.addEventListener('pointerdown', pointerStart);
  canvas.addEventListener('pointerup', pointerEnd);
  // Hosts that do not hold this instance (the page's motion story) address
  // its canvas: re-read data-view-crop, or fit the current pose to explore.
  const viewCrop = () => resize();
  const viewFit = (event) => fitPose(event.detail || {});
  canvas.addEventListener('studio-view-crop', viewCrop);
  canvas.addEventListener('studio-view-fit', viewFit);
  resize();

  function projectAnchor(selector) {
    if (!resource || !selector) return null;
    resource.root.updateMatrixWorld(true);
    camera.updateMatrixWorld(true);
    const candidates = [];
    resource.manifest.nodes.forEach((source, index) => {
      if (selector.name ? source.name !== selector.name : source.group !== selector.group) return;
      const object = resource.nodes[index], anchor = resource.anchors[index];
      if (!object.visible || object.userData.presentationHidden) return;
      // An optional point (the part's source coordinates) names one documented
      // feature of a unified mesh, such as a rotor's scalloped edge.
      const point = (selector.point ? new THREE.Vector3().fromArray(selector.point) : anchor.positions ? new THREE.Vector3().fromBufferAttribute(anchor.positions, anchor.vertex) : new THREE.Vector3().fromArray(anchor.point)).applyMatrix4(object.matrixWorld).project(camera);
      if (point.z < -1 || point.z > 1) return;
      candidates.push({ x: (point.x + 1) / 2, y: (1 - point.y) / 2, z: point.z, name: source.name });
    });
    // Closest source part in the requested group, never a screen-space guess.
    candidates.sort((a, b) => a.z - b.z);
    return candidates[0] || null;
  }

  // Export/QA only: the source part and its local point under a canvas
  // position (0-1), used to author feature points for unified meshes.
  function pickPoint(x, y) {
    if (!resource) return null;
    resource.root.updateMatrixWorld(true); camera.updateMatrixWorld(true);
    // Deforming parts outgrow the bounds they loaded with; refresh them for the ray.
    resource.nodes.forEach((object, index) => {
      const positions = resource.anchors[index]?.positions;
      if (!positions || object.userData.rayBounds === positions.version) return;
      object.geometry.computeBoundingBox(); object.geometry.computeBoundingSphere(); object.userData.rayBounds = positions.version;
    });
    raycaster.setFromCamera(new THREE.Vector2(x * 2 - 1, 1 - y * 2), camera);
    // See-through parts (glass, acrylic) are listed as passed; the hit is the first opaque part.
    const through = [], seeThrough = (material) => !Array.isArray(material) && (material.transparent || material.transmission > 0);
    const hit = raycaster.intersectObjects(resource.nodes, false).find((result) => {
      if (!result.object.visible || result.object.userData.presentationHidden) return false;
      if (!seeThrough(result.object.material)) return true;
      if (!through.includes(result.object.userData.sourceName)) through.push(result.object.userData.sourceName);
      return false;
    });
    if (!hit) return through.length ? { name: null, group: null, through } : null;
    let name = hit.object.userData.sourceName, group = hit.object.userData.group;
    // A merged rigid batch names the source part that owns the hit face.
    const batch = hit.object.userData.batch;
    if (batch && hit.face) {
      let offset = hit.face.a;
      for (const part of batch) { if (offset < part.vertices) { name = part.name; group = part.group; break; } offset -= part.vertices; }
    }
    return { name, group, point: hit.object.worldToLocal(hit.point.clone()).toArray(), ...(through.length ? { through } : {}) };
  }

  // Export/QA only. Callout placement uses these baked per-phase occupancy
  // masks, with no geometry scanning or pixel readback during page scrolling.
  function projectRegions() {
    if (!resource) return [];
    resource.root.updateMatrixWorld(true); camera.updateMatrixWorld(true);
    const regions = [], point = new THREE.Vector3();
    const dynamicBounds = new Map();
    resource.nodes.forEach((object, index) => {
      const anchor = resource.anchors[index], source = resource.manifest.nodes[index];
      if (!object.visible || object.userData.presentationHidden || /^(Fluent path|Flow tracer)/.test(source.name)) return;
      let bounds = anchor.bounds;
      if (anchor.positions) {
        if (!dynamicBounds.has(object.geometry)) { object.geometry.computeBoundingBox(); dynamicBounds.set(object.geometry, object.geometry.boundingBox); }
        bounds = dynamicBounds.get(object.geometry);
      }
      let minX = 1, minY = 1, maxX = 0, maxY = 0;
      for (const x of [bounds.min.x, bounds.max.x]) for (const y of [bounds.min.y, bounds.max.y]) for (const z of [bounds.min.z, bounds.max.z]) {
        point.set(x,y,z).applyMatrix4(object.matrixWorld).project(camera);
        minX = Math.min(minX, (point.x+1)/2); maxX = Math.max(maxX, (point.x+1)/2);
        minY = Math.min(minY, (1-point.y)/2); maxY = Math.max(maxY, (1-point.y)/2);
      }
      if (maxX > 0 && minX < 1 && maxY > 0 && minY < 1) regions.push({ x: Math.max(0,minX), y: Math.max(0,minY), width: Math.min(1,maxX)-Math.max(0,minX), height: Math.min(1,maxY)-Math.max(0,minY) });
    });
    return regions;
  }

  return {
    projectAnchor, projectRegions, pickPoint,
    selectProject, setProgress, seekMotion, play, pause, resize, setView, setActive, retryMotion, fitPose, invalidate,
    whenMotionReady: () => motionCompletion,
    reset({ camera: resetCamera = true } = {}) {
      if (motionTask) motionTask.restoreProgress = 0;
      pause(); setProgress(0); if (resetCamera) setView('source');
    },
    setQuality(value) { quality = ['auto', 'low', 'high'].includes(value) ? value : 'auto'; resize(); },
    getState() {
      return { key: selectedKey, state, progress, playing, direction, active, quality, motionReady: !!resource?.motionReady, motionError, reducedMotion: reducedMotion.matches,
        motionPose: resource?.motion?.pose || null, motionDuration: resource?.motion?.duration || null,
        cache: cache.stats(), objects: { ...renderer.info.memory }, drawCalls: renderer.info.render.calls, renderedFrames,
        camera: captureView(),
        sourceShaders: resource ? [...new Set(resource.nodes.flatMap((object) => Array.isArray(object.material) ? object.material : [object.material]))]
          .filter((material) => material.userData.source.procedural || material.userData.source.heat)
          .map((material) => ({ name: material.name, compiled: !!material.userData.sourceShaderCompiled, type: material.userData.source.procedural?.type || 'heat' })) : [],
        triangles: renderer.info.render.triangles,
        shadows: { enabled: !!renderer.shadowMap?.enabled, size: keyLight.shadow.mapSize.x, updates: shadowUpdates },
        renderMilliseconds: frameSamples.length ? frameSamples.reduce((a, b) => a + b, 0) / frameSamples.length : 0 };
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      loadTicket += 1;
      cancelMotionTask();
      manifestIndexController.abort();
      playing = false;
      cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      document.removeEventListener('visibilitychange', visibilityChange);
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.removeEventListener('webglcontextrestored', restored);
      canvas.removeEventListener('pointerdown', pointerStart);
      canvas.removeEventListener('pointerup', pointerEnd);
      canvas.removeEventListener('studio-view-crop', viewCrop);
      canvas.removeEventListener('studio-view-fit', viewFit);
      reducedMotion.removeEventListener('change', reducedChange);
      controls.dispose();
      cache.dispose();
      keyLight.shadow.map?.dispose(); keyLight.shadow.mapPass?.dispose();
      releaseWarmPass?.();
      environmentTarget?.dispose();
      renderer.dispose();
      resource = null;
      saved.clear();
    },
  };
}
