// The live side of the model tour (project-model-tour-20261203.js): poses the steering
// model with the ideal paired-joint rig (R1), moves an orthographic camera between fitted
// keys, draws the parts not under discussion in the site's line style, and projects the
// leader and the drafting overlays. Loaded by project-case-3d.js only for a stage marked
// data-tour, after the inspector module; studio-inspector.js calls beforeRender before a
// frame is drawn and afterRender after it (both opt-in hooks).
//
// Frame 0 is the cover: the inspector's own source view, scaled and moved by the same
// transform case-study.js gives the cover and its arrival drawing (data-tour-fit on the
// stage). At s = 1 it is the source view itself.
import * as THREE from 'three';
import { tourFor, groupAxis, RACK_GROUP, cameraAt, wheelAt, lineWeight, overlayDraw, beatIndexAt, homeFit, STEERING_TOUR,
  rotateByQuaternion as rotate, multiplyQuaternions as multiply, rigPose, carryPoint, fieldAt, rainbow, FEA_FIELD_URL, FEA_ANCHORS } from './project-model-tour-20261203.js';

const WORLD_ROTATION = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
const toWorld = (point) => new THREE.Vector3().fromArray(point).applyQuaternion(WORLD_ROTATION);
const WORLD_UP = new THREE.Vector3(0, 1, 0); // source Z
const SVG = 'http://www.w3.org/2000/svg';
const INK = '#111316', FOLD = '#505b66';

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

// ---- the line drawing: a G-buffer of normals, part ids and depth, then an edge pass ----
// Outlines (#111316) at silhouettes and depth steps, folds and seams (#505b66) where faces
// meet at more than 30 degrees or parts touch: the arrival drawing's two pens
// (tools/card-lines/lines.py), drawn live and only for parts in the drawing.
function createLinePass() {
  const gVertex = 'varying vec3 vN; void main() { vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
  const gFragment = `uniform float uId; uniform float uLine; varying vec3 vN;
    vec2 oct(vec3 n) { n /= (abs(n.x) + abs(n.y) + abs(n.z)); vec2 e = n.z >= 0.0 ? n.xy : (1.0 - abs(n.yx)) * vec2(n.x >= 0.0 ? 1.0 : -1.0, n.y >= 0.0 ? 1.0 : -1.0); return e * 0.5 + 0.5; }
    void main() { vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0); gl_FragColor = vec4(oct(n), uId, uLine); }`;
  const composite = new THREE.ShaderMaterial({
    uniforms: { tG: { value: null }, tD: { value: null }, uNear: { value: 0 }, uFar: { value: 1 }, uStep: { value: .004 }, uCurve: { value: .003 },
      uCos: { value: Math.cos(30 * Math.PI / 180) }, uSS: { value: 1 }, uInk: { value: new THREE.Color(INK) }, uFold: { value: new THREE.Color(FOLD) } },
    vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `precision highp float; precision highp int;
      uniform highp sampler2D tG; uniform highp sampler2D tD;
      uniform float uNear; uniform float uFar; uniform float uStep; uniform float uCurve; uniform float uCos; uniform int uSS;
      uniform vec3 uInk; uniform vec3 uFold;
      float depthAt(ivec2 p) { return uNear + texelFetch(tD, p, 0).x * (uFar - uNear); }
      int idOf(vec4 g) { return int(g.b * 255.0 + 0.5); }
      vec3 normalOf(vec4 g) { vec2 e = g.xy * 2.0 - 1.0; vec3 n = vec3(e, 1.0 - abs(e.x) - abs(e.y)); float t = max(-n.z, 0.0);
        n.x += n.x >= 0.0 ? -t : t; n.y += n.y >= 0.0 ? -t : t; return normalize(n); }
      void classify(ivec2 p, out vec3 color, out float alpha) {
        vec4 c = texelFetch(tG, p, 0); int idc = idOf(c); float lc = idc > 0 ? c.a : 0.0;
        float zc = depthAt(p); vec3 nc = normalOf(c);
        float ink = 0.0, fold = 0.0;
        for (int k = 0; k < 4; k++) {
          ivec2 d = k == 0 ? ivec2(1, 0) : k == 1 ? ivec2(-1, 0) : k == 2 ? ivec2(0, 1) : ivec2(0, -1);
          ivec2 q = p + d;
          vec4 g = texelFetch(tG, q, 0); int idn = idOf(g); float ln = idn > 0 ? g.a : 0.0;
          if (lc <= 0.0 && ln <= 0.0) continue;
          float zn = depthAt(q);
          if (idn != idc) {
            if (idc == 0 || idn == 0) ink = max(ink, idc == 0 ? ln : lc);
            else if (abs(zn - zc) > uStep) ink = max(ink, zn < zc ? ln : lc);
            else fold = max(fold, lc);
          } else if (idc > 0) {
            float zm = depthAt(p - d), z2 = depthAt(q + d);
            float curve = abs((zn - zc) - 0.5 * ((zc - zm) + (z2 - zn)));
            if (curve > uCurve) ink = max(ink, lc);
            else if (dot(nc, normalOf(g)) < uCos) fold = max(fold, lc);
          }
        }
        float line = max(ink, fold);
        vec3 pen = ink >= fold ? uInk : uFold;
        alpha = 1.0 - (1.0 - lc) * (1.0 - line);
        color = alpha > 0.0 ? (vec3(1.0) * lc * (1.0 - line) + pen * line) / alpha : vec3(0.0);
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

// ---- the FEA field: the analysed shaft's surface with its displacement, drawn over the part ----
// The asset (tools/model-tour/fea-field.py) is gzip: 'FEA1', a uint32 header length, a JSON header,
// then uint16 positions, int8 normals (padded to 4), one uint16 array per header field (here only
// the displacement, as a fraction of the legend's maximum, 0.0842 mm) and the triangle indices.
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
  let value = null;
  for (const item of header.fields || []) { const array = take(Uint16Array, n, 2); if (item.name === 'displacement') value = array; }
  if (!value) throw new Error('FEA field: no displacement.');
  const index = header.indexType === 'uint32' ? take(Uint32Array, 3 * m, 4) : take(Uint16Array, 3 * m, 2);
  const position = new Float32Array(3 * n), normal = new Float32Array(3 * n), fraction = new Float32Array(n), axial = new Float32Array(n);
  const { offset: o, scale: k } = header.position;
  const a = FEA_ANCHORS.axisDirection, r = FEA_ANCHORS.rackEndCentre, e = FEA_ANCHORS.loadedEndCentre;
  const span = (e[0] - r[0]) * a[0] + (e[1] - r[1]) * a[1] + (e[2] - r[2]) * a[2];
  for (let i = 0; i < n; i++) {
    for (let c = 0; c < 3; c++) { position[3 * i + c] = o[c] + q[3 * i + c] * k[c]; normal[3 * i + c] = nq[3 * i + c] / 127; }
    fraction[i] = value[i] / 65535;
    axial[i] = ((position[3 * i] - r[0]) * a[0] + (position[3 * i + 1] - r[1]) * a[1] + (position[3 * i + 2] - r[2]) * a[2]) / span;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  geometry.setAttribute('aValue', new THREE.BufferAttribute(fraction, 1));
  geometry.setAttribute('aAxial', new THREE.BufferAttribute(axial, 1));
  geometry.setIndex(new THREE.BufferAttribute(index, 1));
  geometry.computeBoundingBox(); geometry.computeBoundingSphere();
  return { geometry, header };
}
// Flat colour from the plot's rainbow, lit softly (no highlight, nothing above the plain colour):
// the solid shaft shows through where the sweep has not reached and while the field fades.
function fieldMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uSweep: { value: 0 }, uMix: { value: 0 } },
    vertexShader: `attribute float aValue; attribute float aAxial; varying float vValue; varying float vAxial; varying vec3 vN;
      void main() { vValue = aValue; vAxial = aAxial; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float uSweep; uniform float uMix; varying float vValue; varying float vAxial; varying vec3 vN;
      vec3 rainbow(float u) { float h = 4.0 * (1.0 - clamp(u, 0.0, 1.0)); float f = fract(min(h, 3.99999));
        return h < 1.0 ? vec3(1.0, f, 0.0) : h < 2.0 ? vec3(1.0 - f, 1.0, 0.0) : h < 3.0 ? vec3(0.0, 1.0, f) : vec3(0.0, 1.0 - f, 1.0); }
      void main() {
        float edge = 0.035;
        float cover = clamp((uSweep * (1.0 + edge) - vAxial) / edge, 0.0, 1.0);
        float alpha = cover * uMix;
        if (alpha <= 0.002) discard;
        vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0);
        float shade = 0.66 + 0.34 * max(dot(n, normalize(vec3(0.3, 0.55, 0.78))), 0.0);
        gl_FragColor = vec4(rainbow(vValue) * shade, alpha);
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
  // The FEA field (the shaft analysis' displacement, drawn over the shaft in its beat). Loaded once.
  const field = { mesh: null, geometry: null, header: null, failed: false, state: { index: -1, sweep: 0, mix: 0 } };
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
  // allows, so a leader runs a short way from the words to the part.
  function beatKey(beat, home, width, height, zone) {
    const spec = beat.camera;
    const z = spec.dir === 'source' ? home.z.clone() : toWorld(spec.dir).normalize();
    const { x, y } = spec.dir === 'source' ? { x: home.x.clone(), y: home.y.clone() } : basis(z, WORLD_UP);
    const box = bounds(fitPoints(beat), x, y, z);
    const margin = spec.margin || 1.08, eu = box.u1 - box.u0, ev = box.v1 - box.v0;
    let k, cx, captionX = null;
    if (zone.caption) {
      const available = width - 2 * zone.gutter - zone.caption - zone.gap;
      k = Math.min(zone.height / (ev * margin), available / (eu * margin));
      const group = zone.caption + zone.gap + eu * k;
      captionX = Math.max(zone.gutter, (width - group) / 2);
      cx = captionX + zone.caption + zone.gap + eu * k / 2;
    } else {
      k = Math.min(zone.width / (eu * margin), zone.height / (ev * margin));
      cx = zone.x + zone.width / 2;
    }
    const zy = zone.y + zone.height / 2;
    const ut = (box.u0 + box.u1) / 2 - (cx - width / 2) / k, vt = (box.v0 + box.v1) / 2 + (zy - height / 2) / k;
    const target = x.clone().multiplyScalar(ut).addScaledVector(y, vt).addScaledVector(z, box.w);
    return { z, up: y.clone(), target, position: target.clone().addScaledVector(z, home.dist), dist: home.dist, viewHeight: height / k, x, y, captionX };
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
    }
    pool.forEach((node) => { if (!node.dataset.used) { if (node.getAttribute('d')) node.setAttribute('d', ''); if (node.tagName === 'text' || node.tagName === 'rect') node.style.opacity = '0'; } });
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
      const key = `${layoutKey}:${beat.id}`;
      if (key !== fixtureKey) {
        fixtureKey = key;
        const caption = measureCaption(), dot = project(camera, beat.leader.point);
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
  // its ends, 0 to the maximum displacement (FEA_RESULT). Inside the stage: on wide stages above the caption, in its column (the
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
    if (!beat || f <= 0.001) { leaderGroup.style.visibility = 'hidden'; return; }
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
    field.state = state.free || state.ended ? { index: -1, sweep: 0, mix: 0 } : fieldAt(timeline, state.t, { still: state.still });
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
    field.mesh.material.uniforms.uMix.value = field.state.mix;
  }

  let lastState = null, lastPose = null, placedCaption = '', lastCamera = null;
  // What the last WebGL frame showed (camera, pose, drawing weights). While a beat holds, the
  // captions, leader and drafting still move but the model and camera do not: those frames
  // repaint the page layers only and leave the last WebGL frame on screen.
  let frameSignature = '', drawnSignature = '';
  const counts = { renders: 0, pageOnly: 0 };
  function signatureOf(camera, state) {
    const view = camera.matrixWorld.elements, projection = camera.projectionMatrix.elements;
    let text = `${layoutKey}|${lastWheel}|${state.free ? 1 : 0}|${lines ? 1 : 0}|${field.mesh?.visible ? `${field.state.sweep.toFixed(4)},${field.state.mix.toFixed(4)}` : '-'}|`;
    for (let i = 0; i < 16; i++) text += `${view[i].toFixed(6)},${projection[i].toFixed(6)},`;
    if (lines) for (const part of model.parts) text += `${weights[part.index].toFixed(4)},`;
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
    getState() { return { layout, keys: keys.map((key) => key && { target: key.target.toArray(), z: key.z.toArray(), viewHeight: key.viewHeight }), wheel: lastWheel, lines: !!lines, free, frames: { ...counts } }; },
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
    },
  };
  const events = new AbortController();
  window.addEventListener('case-tour-layout', () => { layoutKey = ''; captionGeometryKey = ''; director.invalidate(); }, { signal: events.signal });
  window.__caseTourRender = { getState: () => director.getState(), leaderHit: () => director.leaderHit(), partBox: (name) => director.partBox(name),
    fieldState: () => director.fieldState(), partPose: (name) => director.partPose(name), pick: (x, y) => director.pick(x, y) };
  void viewport;
  return director;
}
