// The live side of the model tour (project-model-tour-20261204.js, v2 of 2026-12-03's): poses
// the steering model with the ideal paired-joint rig (R1), moves an orthographic camera between
// fitted keys, dims the parts not under discussion under an opaque white veil (one look in every
// beat: the shaded model, its subject at full shade), and projects the leader, the drafting
// overlays, the FEA fields and the ripple plots. Loaded by project-case-3d.js only for a stage
// marked data-tour, after the inspector module; studio-inspector.js calls beforeRender before a
// frame is drawn and afterRender after it (both opt-in hooks), and sizes its canvas with
// tourPixelRatio (below).
//
// Frame 0 is the cover: the inspector's own source view, scaled and moved by the same
// transform case-study.js gives the cover and its arrival drawing (data-tour-fit on the
// stage). At s = 1 it is the source view itself.
import * as THREE from 'three';
import { tourFor, groupAxis, RACK_GROUP, cameraAt, wheelAt, lineWeight, overlayDraw, beatIndexAt, homeFit, STEERING_TOUR,
  rotateByQuaternion as rotate, multiplyQuaternions as multiply, rigPose, carryPoint, fieldAt, rainbow, FEA_FIELD_URL, FEA_ANCHORS,
  RIPPLE, speedRatio, speedRatioAt, rippleTraceAt, parula, RIPPLE_THETA_DEG } from './project-model-tour-20261204.js';

const WORLD_ROTATION = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
const toWorld = (point) => new THREE.Vector3().fromArray(point).applyQuaternion(WORLD_ROTATION);
const WORLD_UP = new THREE.Vector3(0, 1, 0); // source Z
const SVG = 'http://www.w3.org/2000/svg';
const INK = '#111316', FOLD = '#505b66';

// The tour's canvas resolution (studio-inspector.js pixelRatio option; the other projects keep the
// inspector's own caps). 2026-12-04: phones were drawn at 1.25 device pixels per CSS pixel (0.42 of a
// DPR 3 screen) and desktops at exactly 1, so the tour now draws at the screen's own density up to 3,
// and twice the density on screens under 1.5 (a 2x2 supersample the browser averages down), within
// about 6 MP of backing store; never below the old desktop cap.
export function tourPixelRatio({ devicePixelRatio = 1, width = 0, height = 0 } = {}) {
  const density = Math.max(1, Number(devicePixelRatio) || 1);
  const wanted = density < 1.5 ? 2 * density : Math.min(density, 3);
  const budget = width > 0 && height > 0 ? Math.sqrt(6e6 / (width * height)) : wanted;
  return Math.max(Math.min(density, 2), Math.min(wanted, budget));
}

// ---- the steering model as the tour reads it ----
function readModel(nodes, manifest) {
  const report = manifest.source?.motionReport;
  if (manifest.project !== 'steering' || report?.shaftAxes?.length !== 3 || !report.groups) throw new Error('Steering tour: source axes unavailable.');
  const axes = report.shaftAxes.map(({ point, direction }) => { const length = Math.hypot(...direction); return { point, direction: direction.map((v) => v / length) }; });
  const raw = report.shaftAxes.map((axis) => axis.direction);
  const bend0 = raw[0][0] * raw[1][0] + raw[0][1] * raw[1][1] + raw[0][2] * raw[1][2];
  const groupOf = new Map();
  for (const [group, names] of Object.entries(report.groups)) for (const name of names) groupOf.set(name, group);
  const parts = manifest.nodes.map((source, index) => {
    const object = nodes[index], transform = source.transform || {};
    const group = groupOf.get(source.name) || source.group || 'fixed_frame';
    // Up to 240 vertices per part, for framing (source coordinates).
    const positions = object.geometry.attributes.position, step = Math.max(1, Math.floor(positions.count / 240)), samples = [];
    for (let i = 0; i < positions.count; i += step) samples.push([positions.getX(i), positions.getY(i), positions.getZ(i)]);
    return { index, name: source.name, group, object, samples, castShadow: object.castShadow,
      position: [...(transform.position || [0, 0, 0])], quaternion: [...(transform.quaternion || [0, 0, 0, 1])], scale: [...(transform.scale || [1, 1, 1])] };
  });
  const byName = new Map(parts.map((part) => [part.name, part]));
  return { axes, bend0, parts, byName, groupOf };
}

// The rig's pose at a wheel angle (radians), and where it carries a part's source point.
const poseOf = (model, wheel) => rigPose(model.axes, model.bend0, wheel);
const carry = (model, pose, group, point) => carryPoint(model.axes, pose, group, point);

// ---- the context veil: a G-buffer of normals, part ids and depth, then one composite pass ----
// v2 (2026-12-04): parts not under discussion keep their shading under an opaque white veil (60% at
// full weight), with a quiet outline (#8f99a2 at 35%) at their silhouettes and depth steps, so every beat
// is the same shaded model and the subject is the part at full shade. The veil is opaque paper over
// the drawn frame: nothing behind a dimmed part shows through it (the model has no pinion, rack
// teeth or U-joint crosses to show). The fold and seam pen of the 2026-12-03 line drawing is gone.
const VEIL = 0.6, OUTLINE = '#8f99a2', OUTLINE_STRENGTH = 0.35;
function createLinePass() {
  const gVertex = 'varying vec3 vN; void main() { vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
  const gFragment = `uniform float uId; uniform float uLine; varying vec3 vN;
    vec2 oct(vec3 n) { n /= (abs(n.x) + abs(n.y) + abs(n.z)); vec2 e = n.z >= 0.0 ? n.xy : (1.0 - abs(n.yx)) * vec2(n.x >= 0.0 ? 1.0 : -1.0, n.y >= 0.0 ? 1.0 : -1.0); return e * 0.5 + 0.5; }
    void main() { vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0); gl_FragColor = vec4(oct(n), uId, uLine); }`;
  const composite = new THREE.ShaderMaterial({
    uniforms: { tG: { value: null }, tD: { value: null }, uNear: { value: 0 }, uFar: { value: 1 }, uStep: { value: .004 }, uCurve: { value: .003 },
      uSS: { value: 1 }, uInk: { value: new THREE.Color(OUTLINE) }, uVeil: { value: VEIL }, uOutline: { value: OUTLINE_STRENGTH } },
    vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `precision highp float; precision highp int;
      uniform highp sampler2D tG; uniform highp sampler2D tD;
      uniform float uNear; uniform float uFar; uniform float uStep; uniform float uCurve; uniform int uSS;
      uniform vec3 uInk; uniform float uVeil; uniform float uOutline;
      float depthAt(ivec2 p) { return uNear + texelFetch(tD, p, 0).x * (uFar - uNear); }
      int idOf(vec4 g) { return int(g.b * 255.0 + 0.5); }
      void classify(ivec2 p, out vec3 color, out float alpha) {
        vec4 c = texelFetch(tG, p, 0); int idc = idOf(c); float lc = idc > 0 ? c.a : 0.0;
        float zc = depthAt(p);
        float ink = 0.0;
        for (int k = 0; k < 4; k++) {
          ivec2 d = k == 0 ? ivec2(1, 0) : k == 1 ? ivec2(-1, 0) : k == 2 ? ivec2(0, 1) : ivec2(0, -1);
          ivec2 q = p + d;
          vec4 g = texelFetch(tG, q, 0); int idn = idOf(g); float ln = idn > 0 ? g.a : 0.0;
          if (lc <= 0.0 && ln <= 0.0) continue;
          float zn = depthAt(q);
          if (idn != idc) {
            if (idc == 0 || idn == 0) ink = max(ink, idc == 0 ? ln : lc);
            else if (abs(zn - zc) > uStep) ink = max(ink, zn < zc ? ln : lc);
          } else if (idc > 0) {
            float zm = depthAt(p - d), z2 = depthAt(q + d);
            float curve = abs((zn - zc) - 0.5 * ((zc - zm) + (z2 - zn)));
            if (curve > uCurve) ink = max(ink, lc);
          }
        }
        float veil = lc * uVeil, line = ink * uOutline;
        alpha = 1.0 - (1.0 - veil) * (1.0 - line);
        color = alpha > 0.0 ? (vec3(1.0) * veil * (1.0 - line) + uInk * line) / alpha : vec3(0.0);
      }
      void main() {
        ivec2 base = ivec2(gl_FragCoord.xy) * uSS;
        vec3 sum = vec3(0.0); float coverage = 0.0;
        for (int j = 0; j < 2; j++) for (int i = 0; i < 2; i++) {
          if (i >= uSS || j >= uSS) continue;
          vec3 color; float alpha;
          classify(base + ivec2(i, j), color, alpha);
          sum += color * alpha; coverage += alpha;
        }
        if (coverage <= 0.0) discard;
        gl_FragColor = vec4(sum / coverage, coverage / float(uSS * uSS));
      }`,
    depthTest: false, depthWrite: false, transparent: true, toneMapped: false,
  });
  const triangle = new THREE.BufferGeometry();
  triangle.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const quad = new THREE.Mesh(triangle, composite);
  quad.frustumCulled = false;
  const quadScene = new THREE.Scene(); quadScene.add(quad);
  const quadCamera = new THREE.OrthographicCamera();
  let target = null;
  const materials = new Map();
  const size = new THREE.Vector2(), clear = new THREE.Color();
  function materialFor(part) {
    let material = materials.get(part.object);
    if (!material) {
      material = new THREE.ShaderMaterial({ uniforms: { uId: { value: (part.index + 1) / 255 }, uLine: { value: 0 } }, vertexShader: gVertex, fragmentShader: gFragment, side: THREE.DoubleSide });
      materials.set(part.object, material);
    }
    return material;
  }
  function draw({ renderer, scene, camera, parts, weights, hide = [] }) {
    const ratio = renderer.getPixelRatio();
    const ss = ratio < 1.5 ? 2 : 1;
    renderer.getDrawingBufferSize(size);
    const width = Math.max(1, Math.round(size.x * ss)), height = Math.max(1, Math.round(size.y * ss));
    if (!target) {
      target = new THREE.WebGLRenderTarget(width, height, { type: THREE.UnsignedByteType, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false, depthBuffer: true, samples: 0 });
      target.depthTexture = new THREE.DepthTexture(width, height);
    } else if (target.width !== width || target.height !== height) target.setSize(width, height);
    const previous = { target: renderer.getRenderTarget(), alpha: renderer.getClearAlpha(), background: scene.background, shadows: renderer.shadowMap?.needsUpdate, autoClear: renderer.autoClear };
    renderer.getClearColor(clear);
    const swapped = [], hidden = hide.filter((object) => object.visible);
    try {
      for (const object of hidden) object.visible = false;
      if (renderer.shadowMap) renderer.shadowMap.needsUpdate = false;
      scene.background = null;
      for (const part of parts) {
        const material = materialFor(part);
        material.uniforms.uLine.value = weights[part.index];
        swapped.push([part.object, part.object.material]);
        part.object.material = material;
      }
      renderer.setRenderTarget(target);
      renderer.setClearColor(0x000000, 0);
      renderer.clear(true, true, false);
      renderer.render(scene, camera);
    } finally {
      for (const [object, material] of swapped) object.material = material;
      for (const object of hidden) object.visible = true;
      scene.background = previous.background;
      renderer.setRenderTarget(previous.target);
      renderer.setClearColor(clear, previous.alpha);
      if (renderer.shadowMap) renderer.shadowMap.needsUpdate = previous.shadows;
    }
    // World units per G-buffer texel: depth steps and curvature are judged against it.
    const unit = (camera.top - camera.bottom) / camera.zoom / height;
    const uniforms = composite.uniforms;
    uniforms.tG.value = target.texture; uniforms.tD.value = target.depthTexture;
    uniforms.uNear.value = camera.near; uniforms.uFar.value = camera.far;
    uniforms.uStep.value = Math.max(0.0035, 3 * unit); uniforms.uCurve.value = Math.max(0.0025, 1.6 * unit);
    uniforms.uSS.value = ss;
    renderer.setRenderTarget(null);
    renderer.autoClear = false;
    renderer.render(quadScene, quadCamera);
    renderer.autoClear = previous.autoClear;
  }
  return { draw, dispose() { target?.dispose(); target?.depthTexture?.dispose(); for (const material of materials.values()) material.dispose(); composite.dispose(); triangle.dispose(); } };
}

// ---- small SVG helpers (stage CSS pixels) ----
function svgNode(name, attributes = {}, parent = null) {
  const node = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  parent?.append(node);
  return node;
}
const pathOf = (points) => points.length ? `M${points.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('L')}` : '';
// The first f of a polyline, by length.
function partial(points, f) {
  if (f >= 1 || points.length < 2) return points;
  if (f <= 0) return [];
  const lengths = [0];
  for (let i = 1; i < points.length; i++) lengths.push(lengths[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y));
  const goal = lengths[lengths.length - 1] * f, out = [points[0]];
  for (let i = 1; i < points.length; i++) {
    if (lengths[i] < goal) { out.push(points[i]); continue; }
    const u = (goal - lengths[i - 1]) / Math.max(1e-9, lengths[i] - lengths[i - 1]);
    out.push({ x: points[i - 1].x + (points[i].x - points[i - 1].x) * u, y: points[i - 1].y + (points[i].y - points[i - 1].y) * u });
    break;
  }
  return out;
}
// A filled arrowhead at the end of a segment (drafting convention, dimension lines only).
function arrowhead(tip, from, length = 7, width = 2.4) {
  const dx = tip.x - from.x, dy = tip.y - from.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
  const bx = tip.x - ux * length, by = tip.y - uy * length;
  return `M${tip.x.toFixed(1)} ${tip.y.toFixed(1)}L${(bx - uy * width).toFixed(1)} ${(by + ux * width).toFixed(1)}L${(bx + uy * width).toFixed(1)} ${(by - ux * width).toFixed(1)}Z`;
}

// ---- the FEA fields: the analysed shaft's surface with its displacement and stress, drawn over the part ----
// The asset (tools/model-tour/fea-field.py) is gzip: 'FEA1', a uint32 header length, a JSON header,
// then uint16 positions, int8 normals (padded to 4), one uint16 array per header field (the
// displacement as a fraction of its legend's 0.0842 mm, then the von Mises stress as a fraction of
// its legend's 272 MPa) and the triangle indices.
async function loadField(url) {
  const response = await fetch(url);
  if (!response.ok || !response.body || typeof DecompressionStream !== 'function') throw new Error(`FEA field unavailable (${response.status}).`);
  const buffer = await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const view = new DataView(buffer);
  if (String.fromCharCode(...new Uint8Array(buffer, 0, 4)) !== 'FEA1') throw new Error('FEA field: unknown format.');
  const length = view.getUint32(4, true);
  const header = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 8, length)));
  const n = header.vertexCount, m = header.triangleCount;
  let offset = 8 + length;
  const take = (Type, count, bytes) => { const array = new Type(buffer.slice(offset, offset + count * bytes)); offset += count * bytes; return array; };
  const q = take(Uint16Array, 3 * n, 2);
  const nq = take(Int8Array, 3 * n, 1); offset += (4 - (3 * n) % 4) % 4;
  let value = null, stressValue = null;
  for (const item of header.fields || []) { const array = take(Uint16Array, n, 2); if (item.name === 'displacement') value = array; else if (item.name === 'vonMises') stressValue = array; }
  if (!value || !stressValue) throw new Error('FEA field: displacement or stress missing.');
  const index = header.indexType === 'uint32' ? take(Uint32Array, 3 * m, 4) : take(Uint16Array, 3 * m, 2);
  const position = new Float32Array(3 * n), normal = new Float32Array(3 * n), fraction = new Float32Array(n), stress = new Float32Array(n), axial = new Float32Array(n);
  const { offset: o, scale: k } = header.position;
  const a = FEA_ANCHORS.axisDirection, r = FEA_ANCHORS.rackEndCentre, e = FEA_ANCHORS.loadedEndCentre;
  const span = (e[0] - r[0]) * a[0] + (e[1] - r[1]) * a[1] + (e[2] - r[2]) * a[2];
  for (let i = 0; i < n; i++) {
    for (let c = 0; c < 3; c++) { position[3 * i + c] = o[c] + q[3 * i + c] * k[c]; normal[3 * i + c] = nq[3 * i + c] / 127; }
    fraction[i] = value[i] / 65535; stress[i] = stressValue[i] / 65535;
    axial[i] = ((position[3 * i] - r[0]) * a[0] + (position[3 * i + 1] - r[1]) * a[1] + (position[3 * i + 2] - r[2]) * a[2]) / span;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  geometry.setAttribute('aValue', new THREE.BufferAttribute(fraction, 1));
  geometry.setAttribute('aStress', new THREE.BufferAttribute(stress, 1));
  geometry.setAttribute('aAxial', new THREE.BufferAttribute(axial, 1));
  geometry.setIndex(new THREE.BufferAttribute(index, 1));
  geometry.computeBoundingBox(); geometry.computeBoundingSphere();
  return { geometry, header };
}
// Flat colour from the plot's rainbow, lit softly (no highlight, nothing above the plain colour):
// the solid shaft shows through where the sweep has not reached and while the field fades. The
// stress wipes over the displacement from the fixed end, the same way the displacement came on.
function fieldMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uSweep: { value: 0 }, uStress: { value: 0 }, uMix: { value: 0 } },
    vertexShader: `attribute float aValue; attribute float aStress; attribute float aAxial; varying float vValue; varying float vStress; varying float vAxial; varying vec3 vN;
      void main() { vValue = aValue; vStress = aStress; vAxial = aAxial; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float uSweep; uniform float uStress; uniform float uMix; varying float vValue; varying float vStress; varying float vAxial; varying vec3 vN;
      vec3 rainbow(float u) { float h = 4.0 * (1.0 - clamp(u, 0.0, 1.0)); float f = fract(min(h, 3.99999));
        return h < 1.0 ? vec3(1.0, f, 0.0) : h < 2.0 ? vec3(1.0 - f, 1.0, 0.0) : h < 3.0 ? vec3(0.0, 1.0, f) : vec3(0.0, 1.0 - f, 1.0); }
      void main() {
        float edge = 0.035;
        float cover = clamp((uSweep * (1.0 + edge) - vAxial) / edge, 0.0, 1.0);
        float wipe = clamp((uStress * (1.0 + edge) - vAxial) / edge, 0.0, 1.0);
        float alpha = cover * uMix;
        if (alpha <= 0.002) discard;
        vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0);
        float shade = 0.66 + 0.34 * max(dot(n, normalize(vec3(0.3, 0.55, 0.78))), 0.0);
        gl_FragColor = vec4(mix(rainbow(vValue), rainbow(vStress), wipe) * shade, alpha);
      }`,
    transparent: true, depthTest: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, toneMapped: false,
  });
}
export function createTourDirector({ host, viewport, canvas }) {
  const section = host.closest('.case-tour');
  const tour = tourFor(section);
  if (!tour) throw new Error('Steering tour: section unavailable.');
  const timeline = tour.timeline;
  const stage = tour.stage, overlay = tour.overlay;
  let inspector = null, model = null, disposed = false, free = false;
  let layout = null, layoutKey = '', keys = [], lastWheel = NaN, lastShadowSet = '', lines = null;
  const weights = new Float32Array(64);
  const world = new THREE.Vector3(), ndc = new THREE.Vector3();
  // The FEA fields (the shaft analysis' displacement and stress, drawn over the shaft in their beats). Loaded once.
  const field = { mesh: null, geometry: null, header: null, failed: false, state: { index: -1, sweep: 0, stress: 0, mix: 0 } };
  if (timeline.beats.some((beat) => beat.field)) {
    loadField(new URL(FEA_FIELD_URL, document.baseURI).href).then((loaded) => {
      if (disposed) { loaded.geometry.dispose(); return; }
      field.geometry = loaded.geometry; field.header = loaded.header;
      director.invalidate();
    }).catch((error) => { field.failed = true; console.warn('[case-tour] FEA field unavailable; the beat shows the solid shaft.', error); });
  }

  // ---- overlay layer ----
  overlay.replaceChildren();
  const drafting = svgNode('g', { class: 'tour-drafting' }, overlay);
  const leaderGroup = svgNode('g', { class: 'tour-leader' }, overlay);
  const leaderHalo = svgNode('path', { class: 'tour-leader-halo' }, leaderGroup);
  const leaderLine = svgNode('path', { class: 'tour-leader-line' }, leaderGroup);
  const leaderDot = svgNode('circle', { class: 'tour-leader-dot', r: '2.5' }, leaderGroup);
  leaderGroup.style.visibility = 'hidden';
  const pool = new Map();
  function element(key, name, className) {
    let node = pool.get(key);
    if (!node) { node = svgNode(name, { class: className }, drafting); if (name === 'text') node.setAttribute('text-anchor', 'middle'); pool.set(key, node); }
    node.dataset.used = '1';
    return node;
  }

  function ensureModel(nodes, manifest) {
    if (model && model.parts[0]?.object === nodes[0]) return;
    model = readModel(nodes, manifest);
    keys = []; layoutKey = ''; lastWheel = NaN; lastShadowSet = '';
  }

  // ---- pose ----
  function applyPose(renderer, wheelDegrees) {
    const wheel = wheelDegrees * Math.PI / 180;
    const pose = poseOf(model, wheel);
    for (const part of model.parts) {
      if (part.group === 'fixed_frame') continue;
      const object = part.object;
      if (wheel === 0) { object.position.fromArray(part.position); object.quaternion.fromArray(part.quaternion); }
      else if (part.group === RACK_GROUP) { object.position.fromArray([part.position[0] + pose.rack, part.position[1], part.position[2]]); object.quaternion.fromArray(part.quaternion); }
      else {
        const index = groupAxis(part.group), axis = model.axes[index], rotation = pose.rotations[index];
        const shifted = part.position.map((value, c) => value - axis.point[c]);
        object.position.fromArray(rotate(shifted, rotation).map((value, c) => value + axis.point[c]));
        object.quaternion.fromArray(multiply(rotation, part.quaternion));
      }
      object.scale.fromArray(part.scale);
      object.updateMatrix();
    }
    if (wheel !== lastWheel && renderer.shadowMap) renderer.shadowMap.needsUpdate = true;
    lastWheel = wheel;
    return pose;
  }

  // ---- camera keys ----
  function basis(z, upHint) {
    const x = new THREE.Vector3().crossVectors(upHint, z).normalize();
    const y = new THREE.Vector3().crossVectors(z, x);
    return { x, y };
  }
  function homeKey(sourceView, width, height, fit) {
    const position = new THREE.Vector3().fromArray(sourceView.position), target = new THREE.Vector3().fromArray(sourceView.target), up = new THREE.Vector3().fromArray(sourceView.up);
    const z = position.clone().sub(target), dist = z.length(); z.normalize();
    const { x, y } = basis(z, up);
    const viewHeight0 = sourceView.frameWidth / Math.min(width / height, sourceView.frameAspect);
    const k = height / viewHeight0;
    const p0x = (width / 2 - fit.tx) / fit.s, p0y = (height / 2 - fit.ty) / fit.s;
    const shift = x.clone().multiplyScalar((p0x - width / 2) / k).addScaledVector(y, (height / 2 - p0y) / k);
    return { home: true, z, up, target: target.clone().add(shift), position: position.clone().add(shift), dist, viewHeight: fit.s === 1 ? viewHeight0 : viewHeight0 / fit.s, x, y };
  }
  // World points that a beat must keep in frame (its parts over its wheel range, plus overlays).
  function fitPoints(beat) {
    const spec = beat.camera, names = spec.fit === 'all' ? null : new Set(spec.fit);
    const angles = beat.pose.length ? [...new Set([0, ...beat.pose.map(([, deg]) => deg)])] : [0];
    const points = [];
    for (const degrees of angles) {
      const pose = poseOf(model, degrees * Math.PI / 180);
      for (const part of model.parts) {
        if (names && !names.has(part.group) && !names.has(part.name)) continue;
        for (const sample of part.samples) points.push(toWorld(carry(model, pose, part.group, sample)));
      }
    }
    if (spec.extra === 'bends') for (const point of bendGeometry().fitPoints) points.push(toWorld(point));
    if (spec.extra === 'rack') for (const point of rackGeometry(0).fitPoints) points.push(toWorld(point));
    if (spec.extra === 'fea') for (const point of feaGeometry().fitPoints) points.push(toWorld(point));
    return points;
  }
  const bounds = (points, x, y, z) => {
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity, w = 0;
    for (const point of points) {
      const u = point.dot(x), v = point.dot(y);
      u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); w += point.dot(z);
    }
    return { u0, u1, v0, v1, w: w / Math.max(1, points.length) };
  };
  // A beat's key. On wide stages the caption and the model are composed as one group,
  // centred in the stage: the caption column, a gap, then the model at the size its height
  // allows, so a leader runs a short way from the words to the part. A beat with a plot panel
  // (the ripple beat) puts the panel between the words and the model on wide stages, and in the
  // stage's left part on narrow ones (the model then takes the right part).
  const panelWidth = (width) => Math.round(Math.max(250, Math.min(340, width * 0.22)));
  function beatKey(beat, home, width, height, zone) {
    const spec = beat.camera;
    const z = spec.dir === 'source' ? home.z.clone() : toWorld(spec.dir).normalize();
    const { x, y } = spec.dir === 'source' ? { x: home.x.clone(), y: home.y.clone() } : basis(z, WORLD_UP);
    const box = bounds(fitPoints(beat), x, y, z);
    const margin = spec.margin || 1.08, eu = box.u1 - box.u0, ev = box.v1 - box.v0;
    let k, cx, zy = zone.y + zone.height / 2, captionX = null, panel = null;
    if (zone.caption) {
      const P = spec.panel ? panelWidth(width) : 0, G = spec.panel ? zone.gap : 0;
      const available = width - 2 * zone.gutter - zone.caption - zone.gap - P - G;
      k = Math.min(zone.height / (ev * margin), available / (eu * margin));
      const group = zone.caption + zone.gap + P + G + eu * k;
      captionX = Math.max(zone.gutter, (width - group) / 2);
      if (spec.panel) {
        // One column: the surface above, the trace below.
        const x = Math.round(captionX + zone.caption + zone.gap), y = Math.round(zone.y), h = Math.round(zone.height), top = Math.round(h * 0.56);
        panel = { x, y, w: P, h, surface: { x, y, w: P, h: top }, trace: { x, y: y + top + 6, w: P, h: h - top - 6 } };
      }
      cx = captionX + zone.caption + zone.gap + P + G + eu * k / 2;
    } else {
      let mz = zone;
      if (spec.panel) {
        // The surface at the upper left, the model at the upper right, the trace across the stage below.
        const P = Math.round(zone.width * 0.57), top = Math.round(zone.height * 0.56);
        const x = Math.round(zone.x), y = Math.round(zone.y), w = Math.round(zone.width), h = Math.round(zone.height);
        panel = { x, y, w, h, surface: { x, y, w: P, h: top }, trace: { x, y: y + top + 6, w, h: h - top - 6 } };
        mz = { x: zone.x + P + 8, y: zone.y, width: zone.width - P - 8, height: top };
      }
      k = Math.min(mz.width / (eu * margin), mz.height / (ev * margin));
      cx = mz.x + mz.width / 2; zy = mz.y + mz.height / 2;
    }
    const ut = (box.u0 + box.u1) / 2 - (cx - width / 2) / k, vt = (box.v0 + box.v1) / 2 + (zy - height / 2) / k;
    const target = x.clone().multiplyScalar(ut).addScaledVector(y, vt).addScaledVector(z, box.w);
    return { z, up: y.clone(), target, position: target.clone().addScaledVector(z, home.dist), dist: home.dist, viewHeight: height / k, x, y, captionX, panel };
  }
  // Frame 0's caption (the last beat's, at home): just left of the model as the cover shows it.
  function homeCaptionX(home, width, height, zone) {
    if (!zone.caption) return null;
    const points = model.parts.flatMap((part) => part.samples.map((sample) => toWorld(sample)));
    const box = bounds(points, home.x, home.y, home.z), k = height / home.viewHeight;
    const left = width / 2 + (box.u0 - home.target.dot(home.x)) * k;
    return Math.max(zone.gutter, Math.min(width - zone.gutter - zone.caption, left - zone.gap - zone.caption));
  }
  function readFit(width, height) {
    const [s, tx, ty] = String(stage?.dataset.tourFit || '').split(' ').map(Number);
    return Number.isFinite(s) && s >= 1 && Number.isFinite(tx) && Number.isFinite(ty) ? { s, tx, ty } : homeFit(width, height, STEERING_TOUR.footprint);
  }
  function zoneFor(width, height) {
    const pad = Math.max(14, Math.min(28, height * .04));
    if (tour.phone()) return { x: pad, y: pad, width: width - 2 * pad, height: height - 2 * pad, caption: 0 };
    const gutter = parseFloat(getComputedStyle(section).getPropertyValue('--gutter')) || 56;
    const caption = tour.caption.getBoundingClientRect().width || 340;
    return { x: gutter, y: pad, width: width - 2 * gutter, height: height - 2 * pad, caption, gap: Math.round(Math.max(40, Math.min(72, width * .04))), gutter };
  }
  function ensureLayout(sourceView) {
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!(width > 0) || !(height > 0) || !sourceView) return false;
    const key = `${width}x${height}:${stage?.dataset.tourFit || ''}:${tour.phone()}:${sourceView.frameWidth}`;
    if (key === layoutKey && keys.length) return true;
    layoutKey = key;
    const fit = readFit(width, height);
    const home = homeKey(sourceView, width, height, fit);
    const zone = zoneFor(width, height);
    home.captionX = homeCaptionX(home, width, height, zone);
    keys = [home];
    timeline.beats.forEach((beat, index) => { keys[index + 1] = beat.camera.home || beat.camera.same ? null : beatKey(beat, home, width, height, zone); });
    layout = { width, height, fit, zone };
    captionGeometryKey = '';
    return true;
  }
  const slerp = (a, b, u) => {
    const dot = Math.min(1, Math.max(-1, a.dot(b))), angle = Math.acos(dot);
    if (angle < 1e-6) return a.clone().lerp(b, u).normalize();
    const s = Math.sin(angle);
    return a.clone().multiplyScalar(Math.sin((1 - u) * angle) / s).addScaledVector(b, Math.sin(u * angle) / s);
  };
  function cameraState(t) {
    const { from, to, u } = cameraAt(timeline, t);
    const a = keys[from], b = keys[to];
    if (!a || !b) return keys[0];
    if (from === to || u <= 0) return a;
    if (u >= 1) return b;
    const z = slerp(a.z, b.z, u);
    const hint = a.up.clone().lerp(b.up, u);
    const up = hint.addScaledVector(z, -hint.dot(z)).normalize();
    const target = a.target.clone().lerp(b.target, u);
    const dist = a.dist + (b.dist - a.dist) * u;
    return { z, up, target, position: target.clone().addScaledVector(z, dist), dist, viewHeight: Math.exp(Math.log(a.viewHeight) + (Math.log(b.viewHeight) - Math.log(a.viewHeight)) * u) };
  }
  function applyCamera(camera, controls, key) {
    const width = layout.width, height = layout.height;
    camera.position.copy(key.position);
    camera.up.copy(key.up);
    controls?.target.copy(key.target);
    camera.lookAt(key.target);
    if (camera.isOrthographicCamera) {
      camera.left = -key.viewHeight * width / height / 2;
      camera.right = key.viewHeight * width / height / 2;
      camera.top = key.viewHeight / 2;
      camera.bottom = -key.viewHeight / 2;
      camera.zoom = 1;
      camera.updateProjectionMatrix();
    }
    camera.updateMatrixWorld(true);
  }

  // ---- drafting geometry (source coordinates) ----
  function bendGeometry() {
    const [a0, a1, a2] = model.axes, d0 = a0.direction, d1 = a1.direction, d2 = a2.direction;
    const add = (p, d, s) => p.map((v, c) => v + d[c] * s);
    const joints = model.joints;
    const J1 = joints[0], J2 = joints[1];
    // Where the input and output centre lines meet (they are coplanar): the 55 degree apex.
    const r = a2.point.map((v, c) => v - a0.point[c]);
    const dd = d0[0] * d2[0] + d0[1] * d2[1] + d0[2] * d2[2];
    const rd0 = r[0] * d0[0] + r[1] * d0[1] + r[2] * d0[2], rd2 = r[0] * d2[0] + r[1] * d2[1] + r[2] * d2[2];
    const s = (rd0 - dd * rd2) / (1 - dd * dd);
    const X = add(a0.point, d0, s);
    const upper = [add(X, d0, -0.08), add(J1, d0, 0.6)];
    const middle = [add(J2, d1, -0.12), add(J1, d1, 0.42)];
    const lower = [add(J2, d2, -0.5), add(X, d2, 0.1)];
    const arc = (centre, from, to, radius) => {
      const cosine = from[0] * to[0] + from[1] * to[1] + from[2] * to[2], angle = Math.acos(Math.min(1, cosine));
      const e = to.map((v, c) => v - cosine * from[c]), length = Math.hypot(...e), en = e.map((v) => v / length);
      return Array.from({ length: 25 }, (unused, i) => { const phi = angle * i / 24; return centre.map((v, c) => v + radius * (Math.cos(phi) * from[c] + Math.sin(phi) * en[c])); });
    };
    // Radii put each arc in the open wedge beside its joint, clear of the yokes.
    const arcs = { joint1: arc(J1, d1, d0, 0.42), joint2: arc(J2, d2, d1, 0.42), apex: arc(X, d2, d0, 0.32) };
    const fitPoints = [...upper, ...middle, ...lower, ...Object.values(arcs).flatMap((points) => [points[0], points[12], points[24]])];
    return { lines: [upper, middle, lower], arcs, centres: { joint1: J1, joint2: J2, apex: X }, fitPoints };
  }
  function rackGeometry(rack) {
    const eye = (sign) => [sign * 1.35345 + rack, -1.1393, 0.2626];
    const L = eye(-1), R = eye(1), down = (p, s) => [p[0], p[1], p[2] - s];
    // The travel mark rides the other eye from the leader's (both move with the rack).
    const neutral = [-1.35345, -1.1393, 0.2626];
    return { L, R, extL: [down(L, 0.07), down(L, 0.44)], extR: [down(R, 0.07), down(R, 0.44)], dim: [down(L, 0.37), down(R, 0.37)],
      tickFixed: [[neutral[0], neutral[1], 0.40], [neutral[0], neutral[1], 0.49]], tickRiding: [[L[0], L[1], 0.40], [L[0], L[1], 0.49]],
      fitPoints: [down(L, 0.5), down(R, 0.5), [neutral[0], neutral[1], 0.62], [-neutral[0], neutral[1], 0.62]] };
  }

  // The FEA beat's drafting on the analysed shaft (source coordinates, FEA_ANCHORS): the torque
  // as a circular arrow round the spline bore where it went in, the fixture at the pinion joint's
  // cross holes.
  function feaGeometry() {
    const { loadedEndCentre: end, loadedEndInner: inner, axisDirection: axis, outerRadius, holeA, holeB } = FEA_ANCHORS;
    const add = (p, d, k) => p.map((v, c) => v + d[c] * k);
    const centre = end.map((v, c) => (v + inner[c]) / 2);
    // Two directions across the shaft: e1 in the source X-free plane, e2 = axis x e1.
    let e1 = [1, 0, 0].map((v, c) => v - axis[0] * axis[c]);
    const l1 = Math.hypot(...e1); e1 = e1.map((v) => v / l1);
    const e2 = [axis[1] * e1[2] - axis[2] * e1[1], axis[2] * e1[0] - axis[0] * e1[2], axis[0] * e1[1] - axis[1] * e1[0]];
    // e1 faces the camera in this beat, so the 290 degree arc wraps the front of the shaft and its
    // gap falls behind it; its two ends stand just clear of the shaft's outline.
    const radius = 2 * outerRadius;
    const arc = Array.from({ length: 49 }, (unused, i) => { const phi = (-145 + 290 * i / 48) * Math.PI / 180; return add(add(centre, e1, radius * Math.cos(phi)), e2, radius * Math.sin(phi)); });
    const fixture = holeA.map((v, c) => (v + holeB[c]) / 2);
    return { centre, arc, axis, e1, e2, radius, end, fixture, holes: [holeA, holeB],
      fitPoints: [...arc.filter((unused, i) => i % 6 === 0), add(fixture, e1, 2.2 * outerRadius), add(fixture, e1, -2.2 * outerRadius)] };
  }

  // ---- projection ----
  function project(camera, sourcePoint) {
    world.fromArray(sourcePoint).applyQuaternion(WORLD_ROTATION);
    ndc.copy(world).project(camera);
    return { x: (ndc.x + 1) / 2 * layout.width, y: (1 - ndc.y) / 2 * layout.height };
  }
  const projectAll = (camera, points) => points.map((point) => project(camera, point));

  function paintOverlays(camera, state, pose) {
    pool.forEach((node) => { node.dataset.used = ''; });
    const beatIndex = state.ended || state.free ? -1 : beatIndexAt(timeline, state.t);
    const beat = timeline.beats[beatIndex];
    for (const item of beat?.overlays || []) {
      const f = overlayDraw(item, state.t, beat, { still: state.still });
      if (f <= 0) continue;
      if (item.kind === 'centerlines') {
        const geometry = bendGeometry();
        geometry.lines.forEach((line, i) => {
          element(`cl${i}`, 'path', 'tour-centerline').setAttribute('d', pathOf(partial(projectAll(camera, line), Math.min(1, f * (1 + i * .12)))));
        });
      } else if (item.kind === 'angle') {
        const geometry = bendGeometry(), points = projectAll(camera, geometry.arcs[item.at]);
        const shown = partial(points, f);
        element(`arc-${item.at}`, 'path', 'tour-dimension').setAttribute('d', pathOf(shown));
        const heads = element(`arch-${item.at}`, 'path', 'tour-arrow');
        heads.setAttribute('d', f > .98 ? `${arrowhead(points[0], points[2])}${arrowhead(points[24], points[22])}` : '');
        const centre = project(camera, geometry.centres[item.at]), mid = points[12];
        const dx = mid.x - centre.x, dy = mid.y - centre.y, d = Math.hypot(dx, dy) || 1;
        const label = element(`arl-${item.at}`, 'text', 'tour-dimension-label');
        label.textContent = item.label.text;
        // Beyond the arc along its bisector; the upper joint's wedge holds the bearing cage, so further.
        const offset = item.at === 'joint1' ? 21 + Math.min(23, d * .35) : 21;
        label.setAttribute('x', (mid.x + dx / d * offset).toFixed(1)); label.setAttribute('y', (mid.y + dy / d * offset + 4).toFixed(1));
        label.style.opacity = String(Math.max(0, (f - .6) / .4).toFixed(3));
      } else if (item.kind === 'dimension') {
        const geometry = rackGeometry(pose.rack);
        const extension = Math.min(1, f / .4), span = Math.max(0, Math.min(1, (f - .3) / .55));
        const extL = partial(projectAll(camera, geometry.extL), extension), extR = partial(projectAll(camera, geometry.extR), extension);
        element('ext-l', 'path', 'tour-extension').setAttribute('d', pathOf(extL));
        element('ext-r', 'path', 'tour-extension').setAttribute('d', pathOf(extR));
        const [a, b] = projectAll(camera, geometry.dim), mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        const left = { x: mid.x + (a.x - mid.x) * span, y: mid.y + (a.y - mid.y) * span }, right = { x: mid.x + (b.x - mid.x) * span, y: mid.y + (b.y - mid.y) * span };
        element('dim', 'path', 'tour-dimension').setAttribute('d', span > 0 ? pathOf([left, right]) : '');
        element('dim-heads', 'path', 'tour-arrow').setAttribute('d', span > .98 ? `${arrowhead(a, mid)}${arrowhead(b, mid)}` : '');
        const label = element('dim-label', 'text', 'tour-dimension-label');
        label.textContent = item.label.text;
        // Under the line: above it the column and the pinion housing stand in the way.
        label.setAttribute('x', mid.x.toFixed(1)); label.setAttribute('y', (mid.y + 18).toFixed(1));
        label.style.opacity = String(Math.max(0, (f - .75) / .25).toFixed(3));
      } else if (item.kind === 'travel') {
        const geometry = rackGeometry(pose.rack);
        const fixed = projectAll(camera, geometry.tickFixed), riding = projectAll(camera, geometry.tickRiding);
        element('tick-fixed', 'path', 'tour-extension').setAttribute('d', pathOf(fixed));
        element('tick-riding', 'path', 'tour-dimension').setAttribute('d', pathOf(riding));
        const label = element('tick-label', 'text', 'tour-dimension-label tour-travel-label');
        // Two short lines: the travel, then the rate it follows from.
        if (!label.firstChild) {
          const [lead, rest] = item.label.text.split(' (');
          svgNode('tspan', { dy: '-1.2em' }, label).textContent = lead;
          svgNode('tspan', { dy: '1.2em', class: 'tour-travel-rate' }, label).textContent = rest ? `(${rest}` : '';
        }
        // Over the rack bar, toward the column, clear of the leader that comes in from outside.
        const inward = project(camera, [0, -1.1393, 0.49]).x > fixed[1].x;
        label.setAttribute('text-anchor', inward ? 'start' : 'end');
        const labelX = (inward ? Math.min(fixed[1].x, riding[1].x) - 2 : Math.max(fixed[1].x, riding[1].x) + 2).toFixed(1);
        label.setAttribute('x', labelX);
        for (const span of label.children) span.setAttribute('x', labelX);
        label.setAttribute('y', (Math.min(fixed[1].y, riding[1].y) - 8).toFixed(1));
        drafting.style.setProperty('--travel', String(f));
        for (const node of [pool.get('tick-fixed'), pool.get('tick-riding'), label]) node.style.opacity = f.toFixed(3);
      } else if (item.kind === 'torque') paintTorque(camera, item, f);
      else if (item.kind === 'fixture') paintFixture(camera, item, f, beat);
      else if (item.kind === 'legend') paintLegend(item, f);
      else if (item.kind === 'ripple') paintRipple(item, f, state, beat);
    }
    pool.forEach((node) => { if (!node.dataset.used) { if (node.getAttribute('d')) node.setAttribute('d', ''); if (node.tagName === 'text' || node.tagName === 'rect' || node.tagName === 'circle') node.style.opacity = '0'; } });
    // Out of its beat the surface's canvas leaves the layer tree (display none, not only opacity 0), so the
    // page composites exactly as it did before the beat: frame 0 at the end is frame 0 at the start.
    if (plot.canvas && !plot.used) { plot.canvas.style.opacity = '0'; plot.canvas.style.display = 'none'; }
    plot.used = false;
  }

  // ---- the FEA beat's drafting ----
  function shaftOnScreen(camera, geometry, radius) {
    const a = project(camera, geometry.end), b = project(camera, FEA_ANCHORS.rackEndCentre), c = project(camera, geometry.centre);
    const dx = a.x - b.x, dy = a.y - b.y, d = Math.hypot(dx, dy) || 1, u = { x: dx / d, y: dy / d };
    const across = Math.max(...[geometry.e1, geometry.e2].map((e) => { const p = project(camera, geometry.centre.map((v, i) => v + e[i] * radius)); return Math.hypot(p.x - c.x, p.y - c.y); }));
    return { a, b, u, n: { x: -u.y, y: u.x }, across };
  }
  // The torque: a circular arrow round the shaft where the torque went in (a drafting arrow, not a
  // part). From this side the true circle is seen almost edge-on, a flat line that did not read as
  // an arrow, so it is drawn as a drafting ellipse opened to 0.38 of its width on the screen: the
  // near half across the front of the shaft, the far half left open behind it (both ends stop just
  // clear of its outline), and a filled head at its end. Its label sits beyond its outer side.
  const TORQUE_STEPS = 48;
  function paintTorque(camera, item, f) {
    const geometry = feaGeometry();
    const shaft = shaftOnScreen(camera, geometry, FEA_ANCHORS.outerRadius);
    // At least 16 px beyond the outline on each side (a phone's shaft is about 7 px across).
    const c = project(camera, geometry.centre), a = Math.max(2 * shaft.across, shaft.across + 16), b = 0.38 * a;
    // phi measured from +n (across the shaft); sin(phi) > 0 is the far half, toward the loaded end.
    // Both ends stop on the far half 6 px clear of the shaft's outline, so the head is never hidden.
    const reach = Math.acos(Math.min(0.95, (shaft.across + 6) / a)), from = Math.PI - reach, span = Math.PI + 2 * reach;
    const points = [], hidden = [];
    for (let i = 0; i <= TORQUE_STEPS; i++) {
      const phi = from + span * i / TORQUE_STEPS, x = a * Math.cos(phi), y = b * Math.sin(phi);
      points.push({ x: c.x + shaft.n.x * x + shaft.u.x * y, y: c.y + shaft.n.y * x + shaft.u.y * y });
      hidden.push(Math.sin(phi) > 0 && Math.abs(x) < shaft.across + 3);
    }
    const count = Math.max(0, Math.round(f * TORQUE_STEPS));
    let d = '', open = false;
    for (let i = 0; i <= count; i++) {
      if (hidden[i]) { open = false; continue; }
      d += `${open ? 'L' : 'M'}${points[i].x.toFixed(1)} ${points[i].y.toFixed(1)}`; open = true;
    }
    element('torque-arc', 'path', 'tour-dimension tour-torque').setAttribute('d', d);
    const last = TORQUE_STEPS;
    element('torque-head', 'path', 'tour-arrow').setAttribute('d', f > .98 && !hidden[last] ? arrowhead(points[last], points[last - 3], 10, 3.8) : '');
    // The label beyond the arc's outermost point across the shaft, on the side away from the caption.
    let best = 0, bestSide = -Infinity;
    points.forEach((p, i) => { if (hidden[i]) return; const side = (p.x - shaft.b.x) * Math.sign(shaft.n.x || 1) * shaft.n.x + (p.y - shaft.b.y) * Math.sign(shaft.n.x || 1) * shaft.n.y; if (side > bestSide) { bestSide = side; best = i; } });
    const anchor = points[best], away = Math.sign(shaft.n.x || 1);
    const label = element('torque-label', 'text', 'tour-dimension-label');
    label.textContent = item.label.text;
    label.setAttribute('text-anchor', away > 0 ? 'start' : 'end');
    label.setAttribute('x', (anchor.x + away * 12).toFixed(1)); label.setAttribute('y', (anchor.y + 4).toFixed(1));
    label.style.opacity = String(Math.max(0, (f - .6) / .4).toFixed(3));
  }
  // The fixture: the drafting symbol for a fixed support (a base line and its hatch) beside the
  // shaft at the pinion joint's two cross holes, where the analysis held it. On wide stages it
  // stands on the side away from the caption. Under a narrow stage the leader rises from the
  // caption's words, so the symbol takes the side of the shaft away from that rising line.
  let fixtureKey = '', fixtureSide = 1;
  function paintFixture(camera, item, f, beat) {
    const geometry = feaGeometry();
    const shaft = shaftOnScreen(camera, geometry, 11.0 * 0.006125);
    const at = project(camera, geometry.fixture);
    let away = Math.sign(shaft.n.x || 1);
    if (tour.phone()) {
      const cameraKey = timeline.keyOf[beat.index], first = timeline.beats.find((item) => timeline.keyOf[item.index] === cameraKey && item.leader) || beat;
      const key = `${layoutKey}:${cameraKey}`;
      if (key !== fixtureKey) {
        fixtureKey = key;
        const caption = measureCaption(), dot = project(camera, first.leader.point);
        const rise = Math.max(caption.left + 6, Math.min(caption.right - 6, dot.x));
        fixtureSide = rise > at.x ? -1 : 1;
      }
      away = fixtureSide * Math.sign(shaft.n.x || 1);
    }
    const n = { x: shaft.n.x * away, y: shaft.n.y * away }, u = shaft.u;
    const base = { x: at.x + n.x * (shaft.across + 5), y: at.y + n.y * (shaft.across + 5) };
    const half = 12 * Math.min(1, f / .5);
    let d = `M${(base.x - u.x * half).toFixed(1)} ${(base.y - u.y * half).toFixed(1)}L${(base.x + u.x * half).toFixed(1)} ${(base.y + u.y * half).toFixed(1)}`;
    const hatch = Math.max(0, (f - .4) / .6);
    for (let k = 0; k < 5 && hatch > 0; k++) {
      const s = -12 + 6 * k, p = { x: base.x + u.x * s, y: base.y + u.y * s };
      const q = { x: p.x + (n.x * 6 - u.x * 5) * hatch, y: p.y + (n.y * 6 - u.y * 5) * hatch };
      d += `M${p.x.toFixed(1)} ${p.y.toFixed(1)}L${q.x.toFixed(1)} ${q.y.toFixed(1)}`;
    }
    element('fixture', 'path', 'tour-dimension').setAttribute('d', d);
    const label = element('fixture-label', 'text', 'tour-dimension-label');
    label.textContent = item.label.text;
    label.setAttribute('text-anchor', n.x >= 0 ? 'start' : 'end');
    label.setAttribute('x', (base.x + n.x * 14).toFixed(1)); label.setAttribute('y', (base.y + n.y * 14 + 4).toFixed(1));
    label.style.opacity = String(Math.max(0, (f - .6) / .4).toFixed(3));
  }
  // The legend: the plot's colour scale (SolidWorks' default rainbow), its quantity and unit, and
  // its ends, 0 to the field's maximum (FEA_RESULT). Inside the stage: on wide stages above the caption, in its column (the
  // model's side, and the column's lower part at 1024 px, hold drawn parts); on narrow ones at the
  // stage's upper left (the model and the leader take the lower part).
  let ramp = null, legendAt = null, legendKey = '';
  function legendPlace(phone) {
    const key = `${layoutKey}:${phone}:${tour.caption?.dataset.beat || ''}`;
    if (key === legendKey && legendAt) return legendAt;
    legendKey = key;
    if (phone) legendAt = { x: 14, y: 24 };
    else {
      const frame = section.querySelector('.tour-frame').getBoundingClientRect(), caption = tour.caption.getBoundingClientRect();
      legendAt = { x: caption.left - frame.left, y: Math.max(18, caption.top - frame.top - 58) };
    }
    return legendAt;
  }
  function paintLegend(item, f) {
    if (!ramp) {
      const defs = svgNode('defs', {}, overlay);
      ramp = svgNode('linearGradient', { id: 'tour-fea-ramp', x1: '0', x2: '1', y1: '0', y2: '0' }, defs);
      for (let k = 0; k <= 8; k++) { const [r, g, b] = rainbow(k / 8); svgNode('stop', { offset: String(k / 8), 'stop-color': `rgb(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)})` }, ramp); }
    }
    const phone = tour.phone(), width = phone ? 124 : 150;
    const { x: x0, y: y0 } = legendPlace(phone);
    const title = element('legend-title', 'text', 'tour-legend-label');
    title.textContent = item.label.text; title.setAttribute('text-anchor', 'start');
    title.setAttribute('x', x0.toFixed(1)); title.setAttribute('y', y0.toFixed(1));
    const bar = element('legend-bar', 'rect', 'tour-legend-bar');
    bar.setAttribute('x', x0.toFixed(1)); bar.setAttribute('y', (y0 + 8).toFixed(1)); bar.setAttribute('width', String(width)); bar.setAttribute('height', '8'); bar.setAttribute('fill', 'url(#tour-fea-ramp)');
    item.ticks.forEach((tick, k) => {
      const node = element(`legend-tick-${k}`, 'text', 'tour-legend-label');
      node.textContent = tick.text; node.setAttribute('text-anchor', k ? 'end' : 'start');
      node.setAttribute('x', (x0 + (k ? width : 0)).toFixed(1)); node.setAttribute('y', (y0 + 31).toFixed(1));
      node.style.opacity = f.toFixed(3);
    });
    title.style.opacity = f.toFixed(3); bar.style.opacity = f.toFixed(3);
  }

  // ---- the ripple beat's plots (the owner's MATLAB model, RIPPLE) ----
  // A redraw of the scripts' own figures at the stage's resolution, not their images: the 3D surface
  // (surf(BB2, BB1, ripple_pp) at gamma 3 degrees, view(135, 25), parula, lit by a headlight as the
  // script's camlight headlight / lighting gouraud) on a canvas under the overlay, and the speed-ratio
  // trace of the 3 degree misalignment / 3 degree phasing case over the script's input sweep, in the
  // overlay. The trace follows the wheel: its dot is at the wheel's input angle (RIPPLE.thetaFromWheel)
  // and the curve is drawn over the span of input angles the wheel has swept in this beat. The dot on
  // the surface is the same case (beta1 27.5, beta2 30.5): its height is the trace's peak-to-peak.
  const plot = { canvas: null, sig: '', used: false, last: null, curve: null, marker: null, frame: null };
  const VIEW = (() => {
    const az = RIPPLE.view.azimuth * Math.PI / 180, el = RIPPLE.view.elevation * Math.PI / 180;
    // MATLAB viewmtx(az, el): screen right, screen up, toward the viewer.
    return { right: [Math.cos(az), Math.sin(az), 0], up: [-Math.sin(el) * Math.sin(az), Math.sin(el) * Math.cos(az), Math.cos(el)],
      toward: [Math.sin(az) * Math.cos(el), -Math.cos(az) * Math.cos(el), Math.sin(el)] };
  })();
  const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const GRID = RIPPLE.grid, BMAX = RIPPLE.bvals[RIPPLE.bvals.length - 1];
  const ZMIN = Math.min(...GRID.flat()), ZMAX = Math.max(...GRID.flat());
  // Plot-box coordinates (MATLAB's plot box: x = beta2, y = beta1, z = ripple; axis tight).
  const boxPoint = (beta2, beta1, z) => [beta2 / BMAX - 0.5, beta1 / BMAX - 0.5, ((z - ZMIN) / (ZMAX - ZMIN) - 0.5) * RIPPLE.view.box[2]];
  // The surface between grid nodes (bilinear: rows beta2, columns beta1), for the subdivided quads.
  function rippleAt(r, c) {
    const n = GRID.length - 1, r0 = Math.min(n - 1, Math.floor(r)), c0 = Math.min(n - 1, Math.floor(c)), u = r - r0, v = c - c0;
    return GRID[r0][c0] * (1 - u) * (1 - v) + GRID[r0 + 1][c0] * u * (1 - v) + GRID[r0][c0 + 1] * (1 - u) * v + GRID[r0 + 1][c0 + 1] * u * v;
  }
  // Text with subscripts: "β_1" draws β with a lowered 1 (11 px: no text on stage is smaller).
  function setMarkup(node, markup) {
    if (node.dataset.markup === markup) return;
    node.dataset.markup = markup;
    node.replaceChildren();
    for (const [index, piece] of markup.split(/_(\w+)/).entries()) {
      if (!piece) continue;
      if (index % 2) { svgNode('tspan', { dy: '3.5', 'font-size': '11px' }, node).textContent = piece; svgNode('tspan', { dy: '-3.5' }, node).textContent = '​'; }
      else node.append(document.createTextNode(piece));
    }
  }
  function plotText(key, markup, x, y, anchor, className, f) {
    const node = element(key, 'text', `tour-plot-label ${className || ''}`.trim());
    setMarkup(node, markup);
    node.setAttribute('text-anchor', anchor); node.setAttribute('x', x.toFixed(1)); node.setAttribute('y', y.toFixed(1));
    node.style.opacity = f.toFixed(3);
    return node;
  }
  function plotPath(key, d, className, f) {
    const node = element(key, 'path', className);
    node.setAttribute('d', d); node.style.opacity = f.toFixed(3);
    return node;
  }
  // The panel's layout (stage pixels): the surface and the trace in the rectangles the camera key gave them.
  function rippleLayout(rect) {
    const { surface, trace } = rect;
    // A small surface (narrow phones) keeps the end ticks of its bend axes only.
    const compact = surface.w < 200;
    // The surface's drawing area: below its title, clear of the tick labels on the left and below.
    const area = { x: surface.x + 22, y: surface.y + 22, w: surface.w - 30, h: surface.h - 22 - 24 };
    const corners = [];
    for (const bx of [0, BMAX]) for (const by of [0, BMAX]) for (const z of [ZMIN, ZMAX]) corners.push(boxPoint(bx, by, z));
    const us = corners.map((p) => dot3(p, VIEW.right)), vs = corners.map((p) => dot3(p, VIEW.up));
    const u0 = Math.min(...us), u1 = Math.max(...us), v0 = Math.min(...vs), v1 = Math.max(...vs);
    const k = Math.min(area.w / (u1 - u0), area.h / (v1 - v0));
    const ox = area.x + (area.w - (u1 - u0) * k) / 2 - u0 * k, oy = area.y + (area.h - (v1 - v0) * k) / 2 + v1 * k;
    const to2d = (p) => ({ x: ox + dot3(p, VIEW.right) * k, y: oy - dot3(p, VIEW.up) * k });
    // The trace's plot area: the case and the quantity above it, tick labels left and below, the angle under them.
    const plotArea = { x: trace.x + 34, y: trace.y + 20, w: trace.w - 40, h: Math.max(30, trace.h - 20 - 30) };
    return { rect, compact, surface, trace, to2d, plotArea };
  }
  // The surface into its canvas, at the screen's density: the back planes' grid, then the quads far to near.
  function renderSurface(geometry) {
    const { surface, to2d } = geometry;
    const density = Math.min(3, Math.max(1, window.devicePixelRatio || 1)) * ((window.devicePixelRatio || 1) < 1.5 ? 2 : 1);
    const canvas = plot.canvas;
    canvas.width = Math.round(surface.w * density); canvas.height = Math.round(surface.h * density);
    canvas.style.width = `${surface.w}px`; canvas.style.height = `${surface.h}px`;
    canvas.style.left = `${surface.x}px`; canvas.style.top = `${surface.y}px`;
    const g = canvas.getContext('2d');
    g.setTransform(density, 0, 0, density, -surface.x * density, -surface.y * density);
    g.clearRect(surface.x, surface.y, surface.w, surface.h);
    // Back planes (beta2 = 0, beta1 = 0) and the floor, with grid lines every 10 degrees and 0.1 of ripple.
    g.lineWidth = 0.8; g.strokeStyle = '#e3e7ea';
    const line = (a, b) => { const p = to2d(a), q = to2d(b); g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(q.x, q.y); g.stroke(); };
    for (let b = 0; b <= BMAX; b += 10) {
      line(boxPoint(b, 0, ZMIN), boxPoint(b, BMAX, ZMIN)); line(boxPoint(0, b, ZMIN), boxPoint(BMAX, b, ZMIN));
      line(boxPoint(b, 0, ZMIN), boxPoint(b, 0, ZMAX)); line(boxPoint(0, b, ZMIN), boxPoint(0, b, ZMAX));
    }
    for (let z = 0.1; z < ZMAX; z += 0.1) { line(boxPoint(0, 0, z), boxPoint(BMAX, 0, z)); line(boxPoint(0, 0, z), boxPoint(0, BMAX, z)); }
    // The surface: each grid cell in 2 x 2 bilinear quads, coloured by parula on its height and lit by a
    // headlight (ambient 0.3, diffuse 0.6, specular 0.9 with exponent 10: MATLAB's default material).
    const quads = [], n = GRID.length - 1, split = 2;
    for (let i = 0; i < n * split; i++) for (let j = 0; j < n * split; j++) {
      const r0 = i / split, r1 = (i + 1) / split, c0 = j / split, c1 = (j + 1) / split;
      const corners = [[r0, c0], [r1, c0], [r1, c1], [r0, c1]].map(([r, c]) => boxPoint(r * 2, c * 2, rippleAt(r, c)));
      const e1 = corners[2].map((v, a) => v - corners[0][a]), e2 = corners[3].map((v, a) => v - corners[1][a]);
      const normal = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
      const length = Math.hypot(...normal) || 1, light = Math.abs(dot3(normal, VIEW.toward)) / length;
      const zMean = (rippleAt(r0, c0) + rippleAt(r1, c0) + rippleAt(r1, c1) + rippleAt(r0, c1)) / 4;
      const colour = parula((zMean - ZMIN) / (ZMAX - ZMIN)).map((v) => Math.min(1, v * (0.3 + 0.6 * light) + 0.9 * light ** 10));
      const centre = corners.reduce((sum, p) => sum.map((v, a) => v + p[a] / 4), [0, 0, 0]);
      quads.push({ depth: dot3(centre, VIEW.toward), points: corners.map(to2d), fill: `rgb(${colour.map((v) => Math.round(v * 255)).join(',')})` });
    }
    quads.sort((a, b) => a.depth - b.depth);
    g.lineWidth = 0.6; g.lineJoin = 'round';
    for (const quad of quads) {
      g.beginPath(); quad.points.forEach((p, k) => (k ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))); g.closePath();
      g.fillStyle = quad.fill; g.strokeStyle = quad.fill; g.fill(); g.stroke();
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
  }
  function paintRipple(item, f, state, beat) {
    const key = keys[timeline.keyOf[beat.index]];
    const rect = key?.panel;
    if (!rect) return;
    if (!plot.canvas) {
      plot.canvas = document.createElement('canvas');
      plot.canvas.className = 'tour-plot';
      plot.canvas.setAttribute('aria-hidden', 'true');
      section.querySelector('.tour-frame').append(plot.canvas);
    }
    if (!plot.curve) {
      const { beta1, beta2, gamma } = RIPPLE.sensitivity;
      plot.curve = speedRatio(beta1, beta2, gamma);
      let max = -Infinity, min = Infinity;
      for (const v of plot.curve) { max = Math.max(max, v); min = Math.min(min, v); }
      plot.marker = { beta1, beta2, peakToPeak: max - min, max, min };
    }
    const sig = `${layoutKey}:${rect.x},${rect.y},${rect.w},${rect.h}:${window.devicePixelRatio || 1}`;
    if (sig !== plot.sig) { plot.sig = sig; plot.frame = rippleLayout(rect); renderSurface(plot.frame); }
    const geometry = plot.frame, labels = item.labels;
    plot.used = true;
    plot.canvas.style.display = '';
    plot.canvas.style.opacity = f.toFixed(3);
    // The surface's title, axes (the front floor edges and the left upright edge), ticks and names.
    const { surface, to2d, plotArea } = geometry;
    plotText('rp-title', labels.surfaceTitle.text, surface.x, surface.y + 11, 'start', 'tour-plot-title', f);
    const edge = (a, b) => { const p = to2d(a), q = to2d(b); return `M${p.x.toFixed(1)} ${p.y.toFixed(1)}L${q.x.toFixed(1)} ${q.y.toFixed(1)}`; };
    plotPath('rp-axes', edge(boxPoint(BMAX, 0, ZMIN), boxPoint(BMAX, BMAX, ZMIN)) + edge(boxPoint(BMAX, BMAX, ZMIN), boxPoint(0, BMAX, ZMIN)) + edge(boxPoint(BMAX, 0, ZMIN), boxPoint(BMAX, 0, ZMAX)), 'tour-plot-axis', f);
    for (const b of geometry.compact ? [0, 40] : [0, 20, 40]) {
      const p1 = to2d(boxPoint(BMAX, b, ZMIN)), p2 = to2d(boxPoint(b, BMAX, ZMIN));
      plotText(`rp-b1-${b}`, String(b), p1.x - 4, p1.y + 12, 'end', 'tour-plot-tick', f);
      plotText(`rp-b2-${b}`, String(b), p2.x + 4, p2.y + 12, 'start', 'tour-plot-tick', f);
    }
    const left = to2d(boxPoint(BMAX, BMAX * 0.55, ZMIN)), right = to2d(boxPoint(BMAX * 0.55, BMAX, ZMIN));
    plotText('rp-b1', labels.beta1.text, left.x - 10, left.y + 24, 'end', '', f);
    plotText('rp-b2', labels.beta2.text, right.x + 10, right.y + 24, 'start', '', f);
    for (const z of [0.25, 0.5]) {
      const p = to2d(boxPoint(BMAX, 0, z));
      plotText(`rp-z-${z}`, String(z), p.x - 4, p.y + 4, 'end', 'tour-plot-tick', f);
    }
    // The case on the surface: beta1 27.5, beta2 30.5 at its peak-to-peak ripple (the trace below).
    const marker = to2d(boxPoint(plot.marker.beta2, plot.marker.beta1, plot.marker.peakToPeak));
    const dotNode = element('rp-marker', 'circle', 'tour-plot-dot');
    dotNode.setAttribute('r', '3'); dotNode.setAttribute('cx', marker.x.toFixed(1)); dotNode.setAttribute('cy', marker.y.toFixed(1)); dotNode.style.opacity = f.toFixed(3);
    // The trace: the case, the quantity, the ideal pair's flat ratio, the curve and the wheel's dot.
    const { x: px, y: py, w: pw, h: ph } = plotArea, y0 = 0.96, y1 = 1.04;
    const tx = (theta) => px + (theta + 170) / 340 * pw, ty = (ratio) => py + (y1 - ratio) / (y1 - y0) * ph;
    plotText('rp-trace-title', labels.traceTitle.text, geometry.trace.x, geometry.trace.y + 11, 'start', 'tour-plot-title', f);
    plotText('rp-trace-y', labels.traceY.text, px + pw, geometry.trace.y + 11, 'end', '', f);
    let grid = '';
    for (const ratio of [0.97, 1.03]) grid += `M${px.toFixed(1)} ${ty(ratio).toFixed(1)}L${(px + pw).toFixed(1)} ${ty(ratio).toFixed(1)}`;
    for (const theta of [-90, 90]) grid += `M${tx(theta).toFixed(1)} ${py.toFixed(1)}L${tx(theta).toFixed(1)} ${(py + ph).toFixed(1)}`;
    plotPath('rp-trace-grid', grid, 'tour-plot-grid', f);
    plotPath('rp-trace-axes', `M${px.toFixed(1)} ${py.toFixed(1)}L${px.toFixed(1)} ${(py + ph).toFixed(1)}L${(px + pw).toFixed(1)} ${(py + ph).toFixed(1)}`, 'tour-plot-axis', f);
    for (const ratio of [0.97, 1, 1.03]) plotText(`rp-ty-${ratio}`, ratio.toFixed(2), px - 4, ty(ratio) + 4, 'end', 'tour-plot-tick', f);
    for (const theta of [-90, 0, 90]) plotText(`rp-tx-${theta}`, String(theta), tx(theta), py + ph + 13, 'middle', 'tour-plot-tick', f);
    plotText('rp-trace-x', labels.traceX.text, px + pw, py + ph + 27, 'end', '', f);
    plotPath('rp-ideal', `M${px.toFixed(1)} ${ty(1).toFixed(1)}L${(px + pw).toFixed(1)} ${ty(1).toFixed(1)}`, 'tour-plot-ideal', f);
    // Above the dashed line where the curve is at its lowest (input angles near -105 degrees): clear of it.
    plotText('rp-ideal-label', labels.ideal.text, tx(-100), ty(1) - 5, 'middle', 'tour-plot-tick', f);
    const curve = plot.curve, step = Math.max(1, Math.floor(curve.length / Math.max(60, pw * 1.5)));
    let ghost = '';
    for (let i = 0; i < curve.length; i += step) ghost += `${i ? 'L' : 'M'}${tx(RIPPLE_THETA_DEG[i]).toFixed(1)} ${ty(curve[i]).toFixed(1)}`;
    plotPath('rp-ghost', ghost, 'tour-plot-ghost', f);
    const trace = rippleTraceAt(timeline, state.ended ? -1 : state.t);
    let swept = '';
    if (trace && trace.to > trace.from) {
      const points = [trace.from];
      for (let i = 0; i < curve.length; i += step) if (RIPPLE_THETA_DEG[i] > trace.from && RIPPLE_THETA_DEG[i] < trace.to) points.push(RIPPLE_THETA_DEG[i]);
      points.push(trace.to);
      swept = points.map((theta, k) => `${k ? 'L' : 'M'}${tx(theta).toFixed(1)} ${ty(speedRatioAt(curve, theta)).toFixed(1)}`).join('');
    }
    plotPath('rp-curve', swept, 'tour-plot-curve', f);
    const now = trace ? speedRatioAt(curve, trace.theta) : null;
    const wheelDot = element('rp-dot', 'circle', 'tour-plot-dot');
    wheelDot.setAttribute('r', '3.5');
    if (trace) { wheelDot.setAttribute('cx', tx(trace.theta).toFixed(1)); wheelDot.setAttribute('cy', ty(now).toFixed(1)); }
    wheelDot.style.opacity = trace ? f.toFixed(3) : '0';
    plot.last = { beat: beat.id, f, panel: rect, theta: trace?.theta ?? null, from: trace?.from ?? null, to: trace?.to ?? null, ratio: now, marker: { ...plot.marker, x: marker.x, y: marker.y } };
  }

  // The leader: from the caption's words to the named part (the existing drawn callout).
  let captionGeometry = null, captionGeometryKey = '';
  function measureCaption() {
    const frameBox = section.querySelector('.tour-frame').getBoundingClientRect();
    const title = tour.caption.querySelector('.tour-title'), line = tour.caption.querySelector('.tour-line');
    const box = tour.caption.getBoundingClientRect();
    let right = box.left, top = Infinity, bottom = -Infinity;
    if (typeof document.createRange === 'function') {
      const range = document.createRange();
      for (const node of [title, line]) {
        if (!node?.firstChild) continue;
        range.selectNodeContents(node);
        for (const rect of range.getClientRects()) { right = Math.max(right, rect.right); top = Math.min(top, rect.top); bottom = Math.max(bottom, rect.bottom); }
      }
    }
    const titleBox = title.getBoundingClientRect();
    const eyebrow = tour.caption.querySelector('.tour-eyebrow')?.getBoundingClientRect();
    return { left: box.left - frameBox.left, top: box.top - frameBox.top, right: right - frameBox.left, titleMid: (titleBox.top + Math.min(titleBox.height, 30) / 2) - frameBox.top,
      textTop: Math.min(Number.isFinite(top) ? top : box.top, eyebrow?.top ?? Infinity) - frameBox.top };
  }
  function paintLeader(camera, state, pose, captionState) {
    const beat = timeline.beats[captionState.index];
    const f = state.free ? 0 : captionState.leader;
    if (!beat || !beat.leader || f <= 0.001) { leaderGroup.style.visibility = 'hidden'; return; }
    const key = `${captionState.index}:${layoutKey}`;
    if (key !== captionGeometryKey) { captionGeometry = measureCaption(); captionGeometryKey = key; }
    const part = model.byName.get(beat.leader.name);
    const anchor = carry(model, pose, part?.group || 'fixed_frame', beat.leader.point);
    const dot = project(camera, anchor);
    let points;
    if (tour.phone()) {
      // Under the stage: straight up from the caption's top edge, below the part.
      const x = Math.max(captionGeometry.left + 6, Math.min(captionGeometry.right - 6, dot.x));
      const start = { x, y: captionGeometry.textTop - 9 };
      points = Math.abs(x - dot.x) < 1 ? [start, dot] : [start, { x, y: Math.min(start.y, dot.y + 18) }, dot];
    } else {
      const start = { x: captionGeometry.right + 14, y: captionGeometry.titleMid };
      const elbow = { x: start.x + 22, y: start.y };
      points = [start, elbow, dot];
    }
    const shown = partial(points, f);
    const d = pathOf(shown);
    leaderHalo.setAttribute('d', d); leaderLine.setAttribute('d', d);
    leaderDot.setAttribute('cx', dot.x.toFixed(1)); leaderDot.setAttribute('cy', dot.y.toFixed(1));
    leaderDot.style.opacity = f >= .9 ? '1' : '0';
    leaderGroup.style.visibility = 'visible';
    leaderGroup.dataset.beat = beat.id;
    leaderGroup.dataset.x = dot.x.toFixed(1); leaderGroup.dataset.y = dot.y.toFixed(1);
  }

  // The field over its part: the same transform as the part (it carries the part's source
  // coordinates), shown only while its beat's sweep and fade say so.
  function applyField(state) {
    field.state = state.free || state.ended ? { index: -1, sweep: 0, stress: 0, mix: 0 } : fieldAt(timeline, state.t, { still: state.still });
    const beat = timeline.beats[field.state.index];
    if (!field.mesh && field.geometry && model) {
      const part = model.byName.get(timeline.beats.find((item) => item.field)?.field.part);
      if (part?.object.parent) {
        field.mesh = new THREE.Mesh(field.geometry, fieldMaterial());
        field.mesh.name = 'tour-fea-field'; field.mesh.castShadow = false; field.mesh.receiveShadow = false;
        field.mesh.renderOrder = 2; field.mesh.matrixAutoUpdate = false; field.mesh.visible = false;
        field.part = part;
        part.object.parent.add(field.mesh);
      }
    }
    if (!field.mesh) return;
    const show = Boolean(beat) && field.state.mix > 0;
    field.mesh.visible = show;
    if (!show) return;
    field.mesh.matrix.copy(field.part.object.matrix);
    field.mesh.matrixWorldNeedsUpdate = true;
    field.mesh.material.uniforms.uSweep.value = field.state.sweep;
    field.mesh.material.uniforms.uStress.value = field.state.stress;
    field.mesh.material.uniforms.uMix.value = field.state.mix;
  }

  let lastState = null, lastPose = null, placedCaption = '', lastCamera = null;
  // What the last WebGL frame showed (camera, pose, drawing weights). While a beat holds, the
  // captions, leader and drafting still move but the model and camera do not: those frames
  // repaint the page layers only and leave the last WebGL frame on screen.
  let frameSignature = '', drawnSignature = '';
  const counts = { renders: 0, pageOnly: 0 };
  // v2: exact values (no rounding). A frame drawn a hair before a camera move lands (smootherstep is flat
  // there: within 1e-6 of the key) used to match the landed frame and stand in for it; at the tour's
  // supersampled density that last hair could still move a pixel by one level.
  function signatureOf(camera, state) {
    const view = camera.matrixWorld.elements, projection = camera.projectionMatrix.elements;
    let text = `${layoutKey}|${lastWheel}|${state.free ? 1 : 0}|${lines ? 1 : 0}|${field.mesh?.visible ? `${field.state.sweep},${field.state.stress},${field.state.mix}` : '-'}|`;
    for (let i = 0; i < 16; i++) text += `${view[i]},${projection[i]},`;
    if (lines) for (const part of model.parts) text += `${weights[part.index]},`;
    return text;
  }
  // Captions, drafting and the leader: page layers over the canvas, from the current camera.
  function paintPage(camera, state, pose) {
    lastCamera = camera;
    const captionState = state.free ? { index: -1, parts: [], leader: 0 } : tour.paintCaption(state) || { index: -1, leader: 0 };
    // A wide stage places each beat's caption beside its model (set while it is still clear).
    const placeKey = `${captionState.index}:${layoutKey}`;
    if (captionState.index >= 0 && placeKey !== placedCaption) {
      placedCaption = placeKey;
      const x = tour.phone() ? null : (keys[timeline.keyOf[captionState.index]] || keys[0])?.captionX;
      if (Number.isFinite(x)) tour.caption.style.left = `${Math.round(x)}px`; else tour.caption.style.removeProperty('left');
    }
    paintOverlays(camera, state, pose);
    paintLeader(camera, state, pose, captionState);
    section.dataset.tourBeat = String(state.ended ? -1 : beatIndexAt(timeline, state.t));
  }
  const director = {
    beforeRender({ renderer, scene, camera, controls, nodes, manifest, sourceView, time }) {
      if (disposed || !nodes?.length) return false;
      ensureModel(nodes, manifest);
      if (!model.joints) model.joints = manifest.source.motionReport.universalJoints.map((joint) => joint.center);
      const state = tour.frame(time);
      if (!ensureLayout(sourceView)) return state.playing;
      const pose = applyPose(renderer, state.ended ? 0 : wheelAt(timeline, state.t));
      // Context weights (0 solid, 1 drawing); exploring freely shows the solid model.
      let any = false, shadowSet = '';
      for (const part of model.parts) {
        const weight = state.free || state.ended ? 0 : lineWeight(timeline, state.t, part.name, part.group);
        weights[part.index] = weight;
        if (weight > 0) any = true;
        const cast = part.castShadow && weight < .5;
        if (part.object.castShadow !== cast) part.object.castShadow = cast;
        shadowSet += cast ? '1' : '0';
      }
      if (shadowSet !== lastShadowSet) { lastShadowSet = shadowSet; if (renderer.shadowMap) renderer.shadowMap.needsUpdate = true; }
      lines = any ? weights : null;
      applyField(state);
      if (!state.free) applyCamera(camera, controls, state.ended ? keys[0] : cameraState(state.t));
      lastState = state; lastPose = pose;
      paintPage(camera, state, pose);
      // Free exploration: OrbitControls move the camera, so never match a drawn frame.
      frameSignature = state.free ? '' : signatureOf(camera, state);
      if (!state.playing) return false;
      // Same picture as the last drawn frame: keep the clock running, skip the WebGL frame
      // (studio-inspector.js draws anyway when something else made it dirty).
      if (frameSignature && frameSignature === drawnSignature) { counts.pageOnly += 1; return 'tick'; }
      return true;
    },
    afterRender({ renderer, scene, camera }) {
      if (disposed || !model || !layout || !lastState) return false;
      lastCamera = camera;
      if (lines) {
        if (!director.pass) director.pass = createLinePass();
        director.pass.draw({ renderer, scene, camera, parts: model.parts, weights: lines, hide: field.mesh ? [field.mesh] : [] });
      }
      drawnSignature = frameSignature;
      counts.renders += 1;
      return false;
    },
    attach(next) { inspector = next; tour.connect(director); },
    invalidate() { inspector?.invalidate(); },
    revealed() { tour.revealed(); },
    status(state) { if (state === 'error') tour.fail('model'); },
    setFree(value) {
      free = Boolean(value);
      if (!free) layoutKey = '';
      director.invalidate();
    },
    getState() { return { layout, keys: keys.map((key) => key && { target: key.target.toArray(), z: key.z.toArray(), viewHeight: key.viewHeight, panel: key.panel || null }), wheel: lastWheel, lines: !!lines, free, frames: { ...counts } }; },
    // QA: the ripple plots as last drawn (the panel, the trace's input angle and span, the dot's speed ratio).
    rippleState() { return { ...plot.last, shown: Boolean(plot.canvas && Number(plot.canvas.style.opacity) > 0), canvas: plot.canvas ? { width: plot.canvas.width, height: plot.canvas.height, cssWidth: parseFloat(plot.canvas.style.width), cssHeight: parseFloat(plot.canvas.style.height) } : null }; },
    // QA: the FEA field as last drawn, and how its surface sits on its part (source boxes).
    fieldState() {
      const box = field.geometry?.boundingBox, part = field.part || model?.byName.get('mat_steel_part_11');
      part?.object.geometry.computeBoundingBox?.();
      const partBox = part?.object.geometry.boundingBox;
      return { loaded: Boolean(field.geometry), failed: field.failed, attached: Boolean(field.mesh), visible: Boolean(field.mesh?.visible), ...field.state,
        vertices: field.header?.vertexCount || 0, triangles: field.header?.triangleCount || 0,
        boxDelta: box && partBox ? Math.max(...['x', 'y', 'z'].flatMap((c) => [Math.abs(box.min[c] - partBox.min[c]), Math.abs(box.max[c] - partBox.max[c])])) : null,
        // Placed where the part is: the field's world matrix against the part's, as last drawn.
        matrixDelta: field.mesh && part ? Math.max(...field.mesh.matrixWorld.elements.map((v, i) => Math.abs(v - part.object.matrixWorld.elements[i]))) : null };
    },
    // QA: a part's transform as last posed (position and quaternion), and its source transform.
    partPose(name) {
      const part = model?.byName.get(name);
      return part ? { group: part.group, position: part.object.position.toArray(), quaternion: part.object.quaternion.toArray(), source: { position: part.position, quaternion: part.quaternion } } : null;
    },
    // QA: which part the leader's dot lands on (a ray through the dot, the first visible part hit).
    leaderHit() {
      if (!lastCamera || !model || leaderGroup.style.visibility !== 'visible') return null;
      const x = Number(leaderGroup.dataset.x), y = Number(leaderGroup.dataset.y);
      const ray = new THREE.Raycaster();
      ray.setFromCamera(new THREE.Vector2(x / layout.width * 2 - 1, 1 - y / layout.height * 2), lastCamera);
      const hit = ray.intersectObjects(model.parts.map((part) => part.object), false)[0];
      const beat = timeline.beats.find((item) => item.id === leaderGroup.dataset.beat);
      return { beat: beat?.id, target: beat?.leader.name, hit: hit?.object.name || null, group: hit ? model.parts.find((part) => part.object === hit.object)?.group : null, x, y };
    },
    // QA: the part under a stage point (first visible hit) and the hit in source coordinates.
    pick(x, y) {
      if (!lastCamera || !model) return null;
      const ray = new THREE.Raycaster();
      ray.setFromCamera(new THREE.Vector2(x / layout.width * 2 - 1, 1 - y / layout.height * 2), lastCamera);
      const hit = ray.intersectObjects(model.parts.map((part) => part.object), false)[0];
      return hit ? { name: hit.object.name, source: hit.point.clone().applyQuaternion(WORLD_ROTATION.clone().invert()).toArray().map((v) => Math.round(v * 1e4) / 1e4) } : null;
    },
    // QA: a part's on-screen box (stage px) from its vertices, as last drawn.
    partBox(name) {
      const part = model?.byName.get(name);
      if (!lastCamera || !part) return null;
      const position = part.object.geometry.attributes.position, step = Math.max(1, Math.floor(position.count / 2000));
      part.object.updateMatrixWorld(true);
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (let i = 0; i < position.count; i += step) {
        ndc.fromBufferAttribute(position, i).applyMatrix4(part.object.matrixWorld).project(lastCamera);
        const x = (ndc.x + 1) / 2 * layout.width, y = (1 - ndc.y) / 2 * layout.height;
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      }
      return { x0, y0, x1, y1, width: x1 - x0, height: y1 - y0, stage: { width: layout.width, height: layout.height } };
    },
    pass: null,
    dispose() {
      if (disposed) return;
      disposed = true;
      events.abort();
      tour.disconnect(director);
      director.pass?.dispose();
      if (field.mesh) { field.mesh.removeFromParent(); field.mesh.material.dispose(); }
      field.geometry?.dispose();
      overlay.replaceChildren();
      plot.canvas?.remove();
    },
  };
  const events = new AbortController();
  window.addEventListener('case-tour-layout', () => { layoutKey = ''; captionGeometryKey = ''; director.invalidate(); }, { signal: events.signal });
  window.__caseTourRender = { getState: () => director.getState(), leaderHit: () => director.leaderHit(), partBox: (name) => director.partBox(name),
    fieldState: () => director.fieldState(), partPose: (name) => director.partPose(name), pick: (x, y) => director.pick(x, y), rippleState: () => director.rippleState() };
  void viewport;
  return director;
}
