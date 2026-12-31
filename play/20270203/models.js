// The site's own published models, in the finishes the site already gives them, for a play.
//
// Three kinds are published:
//   room(key)    what stands in the room (models/room-current/): one file, light, but merged into one mesh for each material, so its
//                parts do not move on their own.
//   detail(key)  the project page's model (assets/studio-motion/): every part a mesh of its own with its name, for a play that moves parts.
//   file(path)   one of the tours' files (assets/model-tour/): machines, a torch, a bench.
// All come back upright (y up). The projects' models are in units of their own, about 2.8 to the longest side, not in metres.
//
// The specifiers below must be the very ones the room and the project pages use, ?v and all: another label is another copy of the
// module, and studio-finishes keeps its finishes in a table of its own. tools/play-tests/shell.test.mjs compares them.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { ROOM_EXHIBITS, prepareRoomExhibit } from '../../experience-exhibits.js?v=guard-20270120';
import { fetchProjectBuffer } from '../../studio-inspector-loader.js';
import { readBufferView, createSampledMotion } from '../../studio-motion-runtime.js?v=page-integrated-20260930';
import { applyPhotoFinish, applyPhotoPart } from '../../studio-photo-materials.js?v=steel-20261216';
import { installSourceMaterial } from '../../studio-inspector-materials.js?v=refined-20260930';
import { FILM_RENDER_ORDER, filmOf, finishesFor, installStudioFinish } from '../../studio-finishes-20261223.js';

const SITE = new URL('../../', import.meta.url), UPRIGHT = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
const at = (path) => new URL(path, SITE).href;

// The newest published package of each project that has a play (the ones its page shows: project-case-3d.js, or the index).
export const PACKAGES = Object.freeze({
  steering: 'assets/studio-motion/steering-realism-20270118/manifest.f74fe26697f0b007.json',
  brakeSim: 'assets/studio-motion/brake-front-20270118/manifest.5da6a552da115e78.json',
  pool: 'assets/studio-motion/pool-20270118/manifest.5b1802d361f8ca66.json',
  carbonSeat: 'assets/studio-motion/carbon-seat-20261223/manifest.a76ca4e586db8c68.json',
  telecaster: 'assets/studio-motion/telecaster-20270120/manifest.b77631b863c62651.json',
  education: 'assets/studio-motion/education-20270118/manifest.be55236462f6a567.json',
  scanner: 'assets/studio-motion/scanner-20261223/manifest.2e67cf2ce1a9782d.json',
  lineFollower: 'assets/studio-motion/line-follower-20270118/manifest.545fdff8dc612203.json',
  vineRobot: 'assets/studio-motion/vine-robot-20261223/manifest.39bbfaf204eaa17b.json',
  materialTest: 'assets/studio-motion/material-test-20270118/manifest.e15b825e71b24c2e.json',
  javelin: 'assets/studio-motion/javelin-20261223/manifest.458587c6f0049a17.json',
});

// One slot of a package as the project page makes it (studio-inspector.js, createMaterial).
function materialOf(source, key) {
  const [r, g, b, a = 1] = source.baseColor || [0.35, 0.35, 0.35, 1], opacity = source.opacity ?? a, side = source.doubleSide ? THREE.DoubleSide : THREE.FrontSide;
  const common = { name: source.name || '', color: new THREE.Color().setRGB(r, g, b), opacity, side, vertexColors: !!source.vertexColors,
    transparent: opacity < 0.999 || source.transparent === true || !!source.tracks?.opacity, depthWrite: source.depthWrite ?? opacity >= 0.999 };
  const material = source.unlit ? new THREE.MeshBasicMaterial({ ...common, toneMapped: false }) : new THREE.MeshPhysicalMaterial({ ...common,
    metalness: source.metalness ?? 0, roughness: source.roughness ?? 0.5, clearcoat: source.clearcoat ?? 0, clearcoatRoughness: source.clearcoatRoughness ?? 0.3, transmission: source.transmission ?? 0, ior: source.ior ?? 1.45 });
  if (source.emissive && material.emissive) material.emissive.fromArray(source.emissive);
  material.emissiveIntensity = source.emissiveIntensity ?? 1;
  source = applyPhotoFinish(key, material, source);
  material.userData.source = source; material.userData.motionUniforms = {};
  installSourceMaterial(material, source);
  if (source.finish) installStudioFinish(material, source);
  return material;
}

const CHANNELS = ['position', 'normal', 'uv', 'color', 'sourceCoordinates', 'objectCoordinates', 'heatExposure', 'attributeOpacity', 'attributeRoughness'];
function geometryOf(source, buffer, bends) {
  const geometry = new THREE.BufferGeometry();
  for (const name of CHANNELS) if (source[name]) {
    const from = readBufferView(buffer, source[name]), moves = bends && (name === 'position' || name === 'normal' || name.startsWith('attribute'));
    geometry.setAttribute(name, new THREE.BufferAttribute(moves ? from.slice() : from, source[name].itemSize || (name === 'uv' ? 2 : 3)));
  }
  if (source.index) geometry.setIndex(new THREE.BufferAttribute(readBufferView(buffer, source.index), 1));
  for (const group of source.groups || []) geometry.addGroup(group.start, group.count, group.materialIndex);
  if (!geometry.attributes.normal) geometry.computeVertexNormals();
  geometry.computeBoundingBox(); geometry.computeBoundingSphere();
  return geometry;
}

export function createModels({ signal, own, onBytes = () => {} }) {
  const parse = (data, base) => new GLTFLoader().parseAsync(data, base);
  const bytes = async (url) => { const data = await fetchProjectBuffer(url, { signal }); onBytes(data.byteLength); return data; };
  const alive = () => { if (signal.aborted) throw new DOMException('The play was left.', 'AbortError'); };
  const boundsOf = (root) => { root.updateWorldMatrix(true, true); return new THREE.Box3().setFromObject(root); };
  // Whatever is loaded belongs to the play and goes with it (unless ctx.room.keep takes it over).
  const wrap = (root, more = {}) => {
    own(root);
    const names = new Map(); root.traverse((object) => { if (object.name && !names.has(object.name)) names.set(object.name, object); });
    return { root, bounds: boundsOf(root), node: (name) => names.get(name) || null, names: () => [...names.keys()], material(name) { let found = null; root.traverse((o) => { for (const m of [o.material].flat()) if (m?.name === name) found ||= m; }); return found; }, ...more };
  };

  async function room(key) {
    const exhibit = ROOM_EXHIBITS[key];
    if (!exhibit) throw new Error(`No room exhibit ${key}`);
    const { scene } = await parse(await bytes(at(exhibit.url)), at('models/room-current/')); alive();
    prepareRoomExhibit(scene, key);
    scene.traverse((o) => { if (o.isMesh) { const clear = [o.material].flat().some((m) => m.transparent || m.transmission > 0.02); o.castShadow = !clear; o.receiveShadow = true; } });
    return wrap(scene, { key, frontYaw: exhibit.frontYaw });
  }

  // motion: true also fetches the stored motion of the page's animation (model.seek(0 to 1)); without it the parts stand as they
  // start, and the play moves them itself. model.node('caliper_outboard') is one part; its place is in the package's own axes (z up).
  // from: the address of a play's own lighter copy of that package (tools/studio-play-20270119/steering-rig-pack.mjs makes one).
  async function detail(key, { motion = false, from = PACKAGES[key] } = {}) {
    if (!PACKAGES[key]) throw new Error(`No package for ${key}`);
    const url = at(from), response = await fetch(url, { signal });
    if (!response.ok) throw new Error(`${key}: ${response.status}`);
    const manifest = await response.json(), { buffers } = manifest, first = buffers.initialMotion && !motion;
    if (manifest.schema !== 'studio-motion-v1') throw new Error(`${key}: not a studio package`);
    // (the guitars' finish keeps every material it has dressed in a list for its film: what this visit adds is taken out again when it ends)
    const listed = manifest.materials.some((source) => source.finish?.timber) ? Object.values((await import('../../telecaster-frame-20261229.js')).CONTROLS) : [];
    const [buffer, poses] = await Promise.all([bytes(new URL(buffers.geometry.url, url)), (buffers.initialMotion || motion) && buffers.motion ? bytes(new URL((first ? buffers.initialMotion : buffers.motion).url, url)) : null, finishesFor(manifest)]);
    alive();
    const before = listed.map((list) => list.length), root = new THREE.Group(), materials = manifest.materials.map((source) => materialOf(source, key)), shapes = new Map(), nodes = [];
    if (listed.length) { const added = new Set(listed.flatMap((list, i) => list.slice(before[i]))); own({ dispose() { for (const list of listed) for (let i = list.length; i--;) if (added.has(list[i])) list.splice(i, 1); } }); }
    root.name = key; root.quaternion.copy(UPRIGHT);
    for (const material of materials) own(material); // (a slot that no part wears too)
    for (const source of manifest.nodes) {
      const bends = !!(source.tracks?.deformationPosition || source.tracks?.attributeRoughness), id = JSON.stringify(source.geometry);
      const worn = (source.materialIndices || [0]).map((index) => applyPhotoPart(key, source.name, materials[index])), kinds = worn.map((material) => material.userData.source.procedural);
      let geometry = !bends && shapes.get(id);
      if (!geometry) { geometry = geometryOf(source.geometry, buffer, bends); if (!bends) shapes.set(id, geometry); }
      const count = geometry.attributes.position.count, fill = (value) => new THREE.BufferAttribute(new Float32Array(count).fill(value), 1);
      if (kinds.some((kind) => kind?.coordinateSpace === 'object') && !geometry.attributes.objectCoordinates) geometry.setAttribute('objectCoordinates', new THREE.BufferAttribute(geometry.attributes.position.array.slice(), 3));
      if (kinds.some((kind) => kind?.type === 'carbon')) {
        if (!geometry.attributes.attributeOpacity) geometry.setAttribute('attributeOpacity', fill(1));
        if (!geometry.attributes.attributeRoughness) geometry.setAttribute('attributeRoughness', fill(worn[0].roughness));
      }
      const mesh = new THREE.Mesh(geometry, worn.length === 1 ? worn[0] : worn), { position = [0, 0, 0], quaternion = [0, 0, 0, 1], scale = [1, 1, 1] } = source.transform || {};
      const film = worn.some((material) => material.userData.source.finish?.film);
      mesh.name = source.name; mesh.userData.group = source.group;
      mesh.castShadow = worn.every((material) => !material.transparent && !material.userData.source.unlit && !(material.transmission >= 0.02));
      mesh.receiveShadow = !film && worn.some((material) => !material.userData.source.unlit);
      if (film) { mesh.renderOrder = FILM_RENDER_ORDER; const behind = filmOf(worn[0])?.before; if (behind) mesh.onBeforeRender = behind; }
      mesh.position.fromArray(position); mesh.quaternion.fromArray(quaternion); mesh.scale.fromArray(scale);
      mesh.visible = source.visible !== false; if (bends) mesh.frustumCulled = false;
      root.add(mesh); nodes.push(mesh);
    }
    const played = poses ? createSampledMotion({ manifest, buffer: poses, nodes, materials, initial: !!first }) : null;
    played?.seek(0);
    return wrap(root, { key, manifest, nodes, materials, duration: manifest.duration, seek: (share) => { if (motion) played?.seek(share); } });
  }

  // path: from assets/model-tour/ (or a whole address of the site). shop: true dresses it in the shop machines' finishes.
  // zUp: true for a file whose own axes have z up (most of the tours' files do); unit: how many of our units one of the file's is.
  async function file(path, { shop = false, zUp = false, unit = 1 } = {}) {
    const url = new URL(path, at('assets/model-tour/')).href, { unpack } = await import('../../project-model-tour-assets-20261221.js');
    const { scene } = await parse(unpack(await bytes(url)), new URL('./', url).href); alive();
    if (shop) {
      const base = at('assets/model-tour/steering-machines-20261221/'), { shopMaterials } = await import('../../assets/model-tour/steering-machines-20261221/shop-materials.js');
      const library = own(shopMaterials({ base }));
      scene.traverse((o) => { if (!o.isMesh || !/^shop-/.test(o.material.name)) return; const plain = o.material; try { o.material = library.get(plain.name, plain.aoMap || null); own(plain); } catch { o.material = plain; } });
      await library.ready(); alive();
    }
    scene.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
    const root = new THREE.Group(); root.add(scene);
    if (zUp) scene.quaternion.premultiply(UPRIGHT);
    root.scale.setScalar(unit);
    return wrap(root);
  }

  // A picture of the site as a texture. color: true for what is seen as colour (sRGB), false for roughness, normals.
  async function texture(path, { color = false, repeat = null } = {}) {
    const blob = new Blob([await bytes(at(path))]), image = await createImageBitmap(blob, { imageOrientation: 'flipY', colorSpaceConversion: 'none' }); alive();
    const made = own(new THREE.Texture(image));
    made.flipY = false; made.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    if (repeat) { made.wrapS = made.wrapT = THREE.RepeatWrapping; made.repeat.set(...repeat); }
    made.needsUpdate = true;
    return made;
  }

  return { room, detail, file, texture,
    // scales a loaded model so its longest side is this many metres and stands it on y = 0, over the middle
    stand(model, metres) {
      const { root } = model; let box = boundsOf(root); const size = box.getSize(new THREE.Vector3());
      root.scale.multiplyScalar(metres / Math.max(size.x, size.y, size.z)); box = boundsOf(root);
      const middle = box.getCenter(new THREE.Vector3()); root.position.x -= middle.x; root.position.z -= middle.z; root.position.y -= box.min.y;
      model.bounds = boundsOf(root);
      return model;
    } };
}
