import * as THREE from 'three';
import { matches } from './select.mjs';

// The card's line sheet, first half: what stands where, with the cover's camera and pose, at four times 1200 x 800. The passes, their shaders and
// their file format are those of tools/card-lines/render.js (2026-10-27), so tools/card-lines/lines.py draws the lines from them. No pixel of the
// cover is read. settings (project.json, "lines"): hide and glass are lists of patterns on part names. Parts under `glass` go to a layer of their
// own, so that what the cover shows through them is drawn; `hide` leaves a part out.
const VERTEX = `precision highp float;
uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;
uniform mat3 normalMatrix;
in vec3 position;
in vec3 normal;
#ifdef USE_OPACITY
in float attributeOpacity;
out float vOpacity;
#endif
out vec3 vNormal;
out float vDepth;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vNormal = normalMatrix * normal;
  vDepth = -mv.z;
#ifdef USE_OPACITY
  vOpacity = attributeOpacity;
#endif
  gl_Position = projectionMatrix * mv;
}`;
// pass 0: view normal (rgb) + depth byte 2; pass 1: part id (rg) + depth bytes 0-1.
const FRAGMENT = `precision highp float;
uniform float partId;
uniform vec2 depthRange;
uniform float pass;
in vec3 vNormal;
in float vDepth;
#ifdef USE_OPACITY
in float vOpacity;
#endif
out vec4 outColor;
void main() {
#ifdef USE_OPACITY
  if (vOpacity < 0.5) discard;
#endif
  float t = floor(clamp((vDepth - depthRange.x) / (depthRange.y - depthRange.x), 0.0, 1.0) * 16777215.0);
  float b0 = floor(t / 65536.0);
  float rest = t - b0 * 65536.0;
  float b1 = floor(rest / 256.0);
  float b2 = rest - b1 * 256.0;
  if (pass < 0.5) {
    vec3 n = normalize(vNormal) * (gl_FrontFacing ? 1.0 : -1.0);
    outColor = vec4(n * 0.5 + 0.5, b2 / 255.0);
  } else {
    outColor = vec4(floor(partId / 256.0) / 255.0, mod(partId, 256.0) / 255.0, b0 / 255.0, b1 / 255.0);
  }
}`;

function layer({ renderer, scene, camera, nodes }, { width, height, ss, hide, glass, bodies }, wanted) {
  const objects = [...new Set(nodes)], records = [], swaps = [], box = new THREE.Box3(), corner = new THREE.Vector3(), numbers = [];
  let near = Infinity, far = -Infinity;
  camera.updateMatrixWorld(true);
  objects.forEach((object, index) => {
    const materials = [].concat(object.material), opacity = Math.max(...materials.map((m) => (m.transparent ? m.opacity : 1)));
    const carbon = materials.some((m) => m.userData.source?.procedural?.type === 'carbon');
    let shown = object.visible, parent = object.parent;
    while (shown && parent) { shown = parent.visible; parent = parent.parent; }
    const clear = glass.some((test) => test.test(object.name)), left = hide.some((test) => test.test(object.name));
    const hidden = Boolean(object.userData.presentationHidden) || materials.every((m) => m.visible === false) || opacity < .02 || left || (wanted === 'main' ? clear : !clear);
    const included = shown && !hidden;
    // (parts of one body, project.json's `bodies`, answer to the number of its first one: no line where they meet)
    const part = { name: object.name, group: object.userData.group || '', materials: materials.map((m) => m.name) }, body = bodies.findIndex((selectors) => matches(selectors, part));
    if (body >= 0) numbers[body] ??= index + 1;
    const id = body < 0 ? index + 1 : numbers[body];
    records.push({ id, name: object.name, group: object.userData.group || null, included, clear });
    if (!included) { swaps.push({ object, visible: object.visible, material: object.material }); object.visible = false; return; }
    if (!object.frustumCulled || object.geometry.boundingBox === null) object.geometry.computeBoundingBox();
    box.copy(object.geometry.boundingBox).applyMatrix4(object.matrixWorld);
    for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) {
      const depth = -corner.set(x, y, z).applyMatrix4(camera.matrixWorldInverse).z;
      near = Math.min(near, depth); far = Math.max(far, depth);
    }
    const defines = carbon && object.geometry.attributes.attributeOpacity ? { USE_OPACITY: '' } : {};
    const line = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERTEX, fragmentShader: FRAGMENT, defines, side: materials[0].side,
      uniforms: { partId: { value: id }, depthRange: { value: new THREE.Vector2() }, pass: { value: 0 } } });
    swaps.push({ object, visible: object.visible, material: object.material, line });
  });
  const pad = (far - near) * .02 + 1e-6, range = [near - pad, far + pad];
  const target = new THREE.WebGLRenderTarget(width, height, { type: THREE.UnsignedByteType, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter, generateMipmaps: false, depthBuffer: true, samples: 0 });
  const background = scene.background, alpha = renderer.getClearAlpha(), colour = renderer.getClearColor(new THREE.Color()), shadows = renderer.shadowMap.needsUpdate, buffers = [];
  try {
    renderer.shadowMap.needsUpdate = false; scene.background = null;
    for (const swap of swaps) if (swap.line) swap.object.material = swap.line;
    renderer.setClearColor(0x000000, 0);
    for (const pass of [0, 1]) {
      for (const swap of swaps) if (swap.line) { swap.line.uniforms.pass.value = pass; swap.line.uniforms.depthRange.value.set(...range); }
      renderer.setRenderTarget(target); renderer.clear(true, true, true); renderer.render(scene, camera);
      const pixels = new Uint8Array(width * height * 4);
      renderer.readRenderTargetPixels(target, 0, 0, width, height, pixels);
      buffers.push(pixels);
    }
  } finally {
    for (const swap of swaps) { swap.object.material = swap.material; swap.object.visible = swap.visible; swap.line?.dispose(); }
    renderer.setRenderTarget(null); renderer.setClearColor(colour, alpha); scene.background = background; renderer.shadowMap.needsUpdate = shadows; target.dispose();
  }
  return { buffers, meta: { width, height, ss, depthRange: range, unitsPerPixel: camera.isOrthographicCamera ? (camera.right - camera.left) / camera.zoom / width : null, objects: records } };
}

export async function depthPasses({ save, settings, ...frame }) {
  const ss = 4, tests = (list) => (list || []).map((text) => new RegExp(text));
  const options = { width: 1200 * ss, height: 800 * ss, ss, hide: tests(settings.hide), glass: tests(settings.glass), bodies: settings.bodies || [] };
  if (!frame.camera.isOrthographicCamera) throw new Error('The line sheet measures depth steps for a camera without perspective');
  const main = layer(frame, options, 'main');
  await save('lines/gbuffer-normal.rgba', main.buffers[0]); await save('lines/gbuffer-id.rgba', main.buffers[1]);
  let glassLayer = null;
  if (options.glass.length) {
    const clear = layer(frame, options, 'glass');
    await save('lines/gbuffer-glass-normal.rgba', clear.buffers[0]); await save('lines/gbuffer-glass-id.rgba', clear.buffers[1]);
    glassLayer = clear.meta;
  }
  await save('lines/meta.json', JSON.stringify({ ...main.meta, glassLayer }, null, 1));
  return { parts: main.meta.objects.filter((object) => object.included).length };
}
