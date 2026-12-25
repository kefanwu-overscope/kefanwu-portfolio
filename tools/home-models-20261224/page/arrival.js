import * as THREE from 'three';
import { FALLBACK_MS, FOLD, MAX_RANGES, SPREAD_MS, shaders } from './arrival-shaders.js';
import { matches } from './select.mjs';

// The detail page's "drawn, then built" arrival: one see-through layer of lines for each step of the project's story, over the cover. This is the tool
// of 2026-10-29 (releases' harness: layers.js) with the order of the steps read from project.json ("arrival": steps is a list of lists of
// selectors, select.mjs; parts that no step names are drawn last, from the middle outwards; plain: parts that get no lines).
const SS = 2, CSS_AT_1440 = 1425;   // drawn at twice 1800 x 1200; a line's width is meant for a stage of 1425 px

function sourceParts(object) {
  const materials = [].concat(object.material).map((m) => m?.name || ''), count = object.geometry.attributes.position.count, batch = object.userData.batch;
  if (!Array.isArray(batch) || batch.reduce((sum, entry) => sum + entry.vertices, 0) !== count) return [{ name: object.userData.sourceName || object.name, group: object.userData.group, materials, start: 0, end: count }];
  let start = 0;
  return batch.map(({ name, group, vertices }) => ({ name, group, materials, start, end: (start += vertices) }));
}

function collect(nodes, { steps: order, plain = [], bodies = [] }) {
  const point = new THREE.Vector3(), whole = new THREE.Box3(), parts = [], loose = [];
  const objects = [...new Set(nodes)].filter((object) => object.isMesh && object.visible && !object.userData.presentationHidden);
  for (const object of objects) whole.expandByObject(object);
  const middle = whole.getCenter(new THREE.Vector3());
  const described = objects.map((object) => {
    const sources = sourceParts(object);
    for (const source of sources) {
      source.step = order.findIndex((selectors) => matches(selectors, source));
      source.plain = plain.length > 0 && matches(plain, source);
      if (source.step >= 0) continue;
      const positions = object.geometry.attributes.position, box = new THREE.Box3(), stride = Math.max(1, Math.floor((source.end - source.start) / 64));
      for (let i = source.start; i < source.end; i += stride) box.expandByPoint(point.fromBufferAttribute(positions, i));
      source.distance = box.isEmpty() ? 0 : box.getCenter(point).applyMatrix4(object.matrixWorld).distanceTo(middle);
      loose.push(source);
    }
    return { object, sources };
  });
  const used = [...new Set(described.flatMap(({ sources }) => sources.map((source) => source.step)).filter((step) => step >= 0))].sort((a, b) => a - b);
  loose.sort((a, b) => a.distance - b.distance).forEach((source, i) => { source.bucket = Math.min(3, Math.floor(i * 4 / loose.length)); });
  const steps = Math.min(8, used.length + (loose.length ? 1 : 0)), stagger = steps > 1 ? SPREAD_MS / (steps - 1) : 0;
  const slotOf = (step) => (step < 0 ? steps - 1 : Math.min(steps - 1, used.indexOf(step)));
  const slots = Array.from({ length: steps }, (_, i) => i * stagger), ids = new Map();
  const meshes = described.map(({ object, sources }) => {
    const ranges = [];
    for (const source of sources) {
      const slot = slotOf(source.step), delay = slots[slot] + (source.step < 0 ? source.bucket * FALLBACK_MS / 3 : 0), body = bodies.findIndex((selectors) => matches(selectors, source)), id = `${body < 0 ? object.uuid : `body ${body}`}:${slot}:${delay}:${source.plain}`;
      let part = ids.get(id);
      if (!part) { part = { slot, delay, plain: source.plain, names: [] }; ids.set(id, part); parts.push(part); }
      if (part.names.length < 4) part.names.push(source.name);
      const previous = ranges.at(-1);
      if (previous && previous.part === part) previous.end = source.end; else ranges.push({ part, end: source.end });
    }
    return { object, ranges };
  });
  parts.forEach((part, i) => { part.id = i + 1; });
  return { parts, meshes, slots, steps, loose: loose.map(({ name }) => name) };
}

export async function arrivalLayers({ renderer, scene, camera, nodes, arrival, width, height, save }) {
  const { parts, meshes, slots, steps, loose } = collect(nodes, arrival), W = width * SS, H = height * SS;
  const MAX_PARTS = parts.length > 127 ? 255 : 127;
  if (parts.length > MAX_PARTS || meshes.some((mesh) => mesh.ranges.length > MAX_RANGES)) throw new Error(`Too many parts for the line pass (${parts.length})`);
  const { PREPASS_VERTEX, PREPASS_FRAGMENT, OVERLAY_VERTEX, OVERLAY_FRAGMENT } = shaders(MAX_PARTS), paper = 'vec4 colour = vec4(vec3(paper), paper);';
  if (!OVERLAY_FRAGMENT.includes(paper)) throw new Error('The line pass has changed');
  const own = meshes.map(({ object }) => object.material);
  for (const { object, ranges } of meshes) {
    const material = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: PREPASS_VERTEX, fragmentShader: PREPASS_FRAGMENT, side: [].concat(object.material)[0]?.side ?? THREE.FrontSide,
      uniforms: { partId: { value: ranges[0].part.id }, rangeCount: { value: ranges.length > 1 ? ranges.length : 0 }, ranges: { value: Array.from({ length: MAX_RANGES }, () => new THREE.Vector2()) } } });
    ranges.forEach((range, i) => material.uniforms.ranges.value[i].set(i === ranges.length - 1 ? 1e9 : range.end, range.part.id));
    object.material = material;
  }
  const target = new THREE.WebGLRenderTarget(W, H, { type: THREE.UnsignedByteType, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false, depthTexture: new THREE.DepthTexture(W, H) });
  const background = scene.background, clear = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha();
  renderer.shadowMap.needsUpdate = false; scene.background = null; renderer.setClearColor(0x000000, 0); renderer.setRenderTarget(target);
  renderer.render(scene, camera);
  meshes.forEach(({ object }, i) => { object.material = own[i]; }); scene.background = background;
  const overlay = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: OVERLAY_VERTEX, fragmentShader: OVERLAY_FRAGMENT.replace(paper, 'vec4 colour = vec4(0.0);'),
    uniforms: { surface: { value: target.texture }, depth: { value: target.depthTexture }, texel: { value: new THREE.Vector2(1 / W, 1 / H) }, pixelRatio: { value: SS * width / CSS_AT_1440 },
      depthRange: { value: camera.far - camera.near }, depthStep: { value: 2.5 * 2 / (Math.abs(camera.projectionMatrix.elements[0]) * W) }, foldCos: { value: FOLD },
      ghost: { value: 0 }, measure: { value: 0 }, pencil: { value: 0 }, linesIn: { value: 1 }, inkMs: { value: 420 }, buildMs: { value: 600 }, sweep: { value: new THREE.Vector3(1, 0, 0) },
      easeTable: { value: Array.from({ length: 9 }, () => new THREE.Vector4(0, 0, 0, 0)) }, parts: { value: Array.from({ length: MAX_PARTS + 1 }, () => new THREE.Vector4(-1e6, -1e6, 1, 1)) },
      outlineInk: { value: new THREE.Vector3(0x11 / 255, 0x13 / 255, 0x16 / 255) }, foldInk: { value: new THREE.Vector3(0x50 / 255, 0x5b / 255, 0x66 / 255) } },
    transparent: true, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor }));
  overlay.frustumCulled = false;
  const sheet = new THREE.Scene().add(overlay), square = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const layer = new THREE.WebGLRenderTarget(W, H, { type: THREE.UnsignedByteType, format: THREE.RGBAFormat, depthBuffer: false }), pixels = new Uint8Array(W * H * 4);
  for (let slot = 0; slot <= steps; slot++) {   // the last one is every step together, for looking at
    for (const part of parts) overlay.material.uniforms.parts.value[part.id].set(slot === steps || part.slot === slot ? 1e6 : -1e6, -1e6, 1, part.plain ? 0 : 1);
    overlay.material.uniformsNeedUpdate = true;
    renderer.setRenderTarget(layer); renderer.setClearColor(0x000000, 0); renderer.clear(true, false, false);
    const autoClear = renderer.autoClear; renderer.autoClear = false; renderer.render(sheet, square); renderer.autoClear = autoClear;
    renderer.readRenderTargetPixels(layer, 0, 0, W, H, pixels);
    await save(`arrival/layer-${slot === steps ? 'all' : slot}.rgba`, pixels);
  }
  renderer.setRenderTarget(null); renderer.setClearColor(clear, alpha);
  const meta = { W, H, SS, steps, slots, sweep: steps === 1 && !loose.length, loose, parts: parts.map(({ id, slot, delay, plain, names }) => ({ id, slot, delay, plain, names })) };
  await save('arrival/meta.json', JSON.stringify(meta, null, 1));
  return { steps, loose: loose.length };
}
