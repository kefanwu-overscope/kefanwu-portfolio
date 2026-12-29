// The shade that gathers in gaps, holes and inner corners of a model tour (2027-01-18; project-tour-stage-20270118.js says which
// tours have it and how strong). Loaded only by a tour that asks for it.
//
// Before a picture is drawn, the parts are drawn once more at half its resolution with nothing but their normals and depth
// (the veil's own G-buffer, createLinePass in project-model-tour-render-20261221.js, is the same idea at full resolution).
// From that, every half-resolution pixel looks at a dozen neighbours within `radius` of it and counts what stands over its
// surface; two passes of a small blur that keeps to one surface take the grain out. After the picture is drawn the result is
// multiplied into it, only where the picture's own depth says that a part was drawn (sample by sample at an outline): the canvas is
// opaque white, and a multiply without that test left grey specks on the page beside the parts. Nothing in the parts' materials
// changes, so at strength 0 the picture is exactly the one without it.
//
// Parts that come or go (a fade or a grain) are drawn into a second buffer with how far they are there. A pixel or a neighbour
// counts by that much, and what lies behind them by the rest, so their shade comes and goes with them and no frame jumps. A see-through
// part writes no depth, so where only the page is behind it its shade is laid on in a second draw.
// Films, acrylic and glass, unlit parts, and parts a machine's distance fade whitens take no part. Those of them that hide what is behind
// them are drawn into the first buffer as well, marked as having no shade: without that the shade of a hidden rim showed through a fixture.
import * as THREE from 'three';

const SOLID = 20, SOFT = 21, COVER = 22; // (camera layers of the parts drawn into the two buffers; every part stays on layer 0 as well)
const TRIANGLE = new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]);
const FLAT = 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }';
const PACK = `
  vec2 pack16(float v) { v = clamp(v, 0.0, 0.99998); float a = floor(v * 255.0); return vec2(a / 255.0, fract(v * 255.0)); }
  float unpack16(vec2 p) { return (floor(p.x * 255.0 + 0.5) + p.y) / 255.0; }`;

// three rounds the canvas's viewport when it is set, but cuts it down when a render target is put away again: at a width that is
// not a whole number of pixels the next picture would be a fraction of a pixel narrower than the one before. This sets it again.
const view = new THREE.Vector4();
export function keepViewport(renderer) { if (!renderer.getRenderTarget()) renderer.setViewport(renderer.getViewport(view)); }

export function createOcclusion({ radius = 0.1, strength = 0.8, samples = 16, reach = 0.05, bias = 0.08, gain = 4, ink = [0.02, 0.02, 0.03] } = {}) {
  const passes = [], own = (options) => { const material = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, vertexShader: FLAT, ...options }); passes.push(material); return material; };
  const weight = { value: 1 };
  const surface = new THREE.ShaderMaterial({ side: THREE.DoubleSide, toneMapped: false, blending: THREE.NoBlending, uniforms: { uWeight: weight, uPaper: { value: 0 } },
    vertexShader: `varying vec3 vN; void main() { vN = normalMatrix * normal; vec4 at = vec4(position, 1.0);
      #ifdef USE_INSTANCING
      at = instanceMatrix * at;
      #endif
      gl_Position = projectionMatrix * modelViewMatrix * at; }`,
    fragmentShader: `varying vec3 vN; uniform float uWeight, uPaper;
      vec2 oct(vec3 n) { n /= (abs(n.x) + abs(n.y) + abs(n.z)); vec2 e = n.z >= 0.0 ? n.xy : (1.0 - abs(n.yx)) * vec2(n.x >= 0.0 ? 1.0 : -1.0, n.y >= 0.0 ? 1.0 : -1.0); return e * 0.5 + 0.5; }
      void main() { vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0); gl_FragColor = vec4(oct(n), uWeight, uPaper); }` });
  // (each soft part with its own weight, and whether it is see-through (1) or a grain (0), which writes depth: three hands the object over just before it is drawn)
  const weights = new WeakMap();
  const cover = surface.clone(); cover.uniforms = { uWeight: { value: 0 }, uPaper: { value: 0 } };
  const soft = surface.clone(); soft.uniforms = { uWeight: { value: 1 }, uPaper: { value: 0 } };
  soft.onBeforeRender = (renderer, scene, camera, geometry, object) => { [soft.uniforms.uWeight.value, soft.uniforms.uPaper.value] = weights.get(object) ?? [0, 0]; soft.uniformsNeedUpdate = true; };

  const size = new THREE.Vector2(1, 1), whole = new THREE.Vector2();
  const shared = { tG: { value: null }, tD: { value: null }, tF: { value: null }, tE: { value: null }, uSize: { value: size }, uProj: { value: new THREE.Matrix4() }, uInv: { value: new THREE.Matrix4() },
    uRadius: { value: radius }, uReach: { value: 24 }, uSoft: { value: 0 }, uRange: { value: new THREE.Vector2(0, 1) }, uBias: { value: bias }, uGain: { value: gain } };
  const shade = own({ uniforms: shared, blending: THREE.NoBlending, defines: { TAPS: samples }, fragmentShader: `precision highp float; precision highp int;
      uniform highp sampler2D tG, tD, tF, tE; uniform vec2 uSize, uRange; uniform mat4 uProj, uInv; uniform float uRadius, uReach, uSoft, uBias, uGain;
      ${PACK}
      vec3 seen(ivec2 p, float d) { vec4 v = uInv * vec4((vec2(p) + 0.5) / uSize * 2.0 - 1.0, d * 2.0 - 1.0, 1.0); return v.xyz / v.w; }
      vec3 facing(vec2 e) { e = e * 2.0 - 1.0; vec3 n = vec3(e, 1.0 - abs(e.x) - abs(e.y)); if (n.z < 0.0) n.xy = (1.0 - abs(n.yx)) * vec2(n.x >= 0.0 ? 1.0 : -1.0, n.y >= 0.0 ? 1.0 : -1.0); return normalize(n); }
      float over(vec3 v, vec3 n, float r) { float l = length(v); return max(0.0, dot(v, n) / max(l, 1e-6) - uBias) * smoothstep(1.4 * r, 0.0, l); }
      // How much stands over a point: along a spiral, every neighbour within the radius that is above its surface.
      float shaded(ivec2 at, vec3 c, vec3 n) {
        float scale = uProj[1][1] * 0.5 * uSize.y / (uProj[2][3] < -0.5 ? -c.z : 1.0), px = min(uRadius * scale, uReach), r = px / scale;
        if (px < 1.0) return 0.0;
        // (sixteen turns of the spiral in a tile of four by four, which the blur below takes out to the last bit on a flat face)
        int cross = (at.x ^ at.y) & 3; float turn = float((cross & 1) << 3 | (at.y & 1) << 2 | (cross & 2) | (at.y >> 1 & 1)) / 16.0;
        float sum = 0.0;
        for (int i = 0; i < TAPS; i++) {
          float k = (float(i) + 0.3 + 0.6 * turn) / float(TAPS), a = 6.2831853 * (turn + float(i) * 0.61803399);
          ivec2 q = at + ivec2(round(vec2(cos(a), sin(a)) * (1.0 + k * sqrt(k) * (px - 1.0))));
          if (q.x < 0 || q.y < 0 || q.x >= int(uSize.x) || q.y >= int(uSize.y)) continue;
          float d = texelFetch(tD, q, 0).x, there = d < 1.0 && texelFetch(tG, q, 0).b > 0.5 ? over(seen(q, d) - c, n, r) : 0.0;
          if (uSoft > 0.5) { float e = texelFetch(tE, q, 0).x; if (e < d) there = mix(there, over(seen(q, e) - c, n, r), texelFetch(tF, q, 0).b); }
          sum += there;
        }
        return clamp(uGain * sum / float(TAPS), 0.0, 1.0);
      }
      void main() {
        ivec2 at = ivec2(gl_FragCoord.xy);
        float d = texelFetch(tD, at, 0).x, front = d, shadeOf = 0.0, cover = 1.0;
        vec4 g = texelFetch(tG, at, 0);
        if (d < 1.0 && g.b > 0.5) shadeOf = shaded(at, seen(at, d), facing(g.rg));
        if (uSoft > 0.5) { float e = texelFetch(tE, at, 0).x; if (e < d) { vec4 f = texelFetch(tF, at, 0); front = e; if (d >= 1.0 && f.a > 0.5) cover = 0.75; shadeOf = mix(shadeOf, shaded(at, seen(at, e), facing(f.rg)), f.b); } }
        if (front >= 1.0) { gl_FragColor = vec4(0.0); return; }
        float depth = clamp((-seen(at, front).z - uRange.x) / (uRange.y - uRange.x), 0.0, 1.0);
        gl_FragColor = vec4(shadeOf, cover, pack16(depth)); // (cover 0.75: a see-through part with only the page behind it)
      }` });
  const blur = own({ uniforms: { tA: { value: null }, uStep: { value: new THREE.Vector2(1, 0) }, uKeep: { value: 1 } }, blending: THREE.NoBlending, fragmentShader: `precision highp float; precision highp int;
      uniform highp sampler2D tA; uniform vec2 uStep; uniform float uKeep;
      ${PACK}
      void main() {
        ivec2 at = ivec2(gl_FragCoord.xy), along = ivec2(uStep);
        vec4 c = texelFetch(tA, at, 0);
        vec4 a = texelFetch(tA, at - along, 0), b = texelFetch(tA, at + along, 0);
        if (c.g < 0.5) {
          // (just outside an outline: the shade of what is beside it, marked with less than half a coverage: the outline's own
          // half-covered pixels take it, and would else be left light, in steps)
          float w = step(0.1, a.g) + step(0.1, b.g) + step(0.1, c.g);
          gl_FragColor = w > 0.0 ? vec4((step(0.1, a.g) * a.r + step(0.1, b.g) * b.r + step(0.1, c.g) * c.r) / w, 0.25, 0.0, 0.0) : vec4(0.0);
          return;
        }
        float z = unpack16(c.ba);
        // (the surface's own slope, from the nearer of the two next to it, so a face seen at a slant is still one face)
        float da = a.g > 0.5 ? z - unpack16(a.ba) : 9.0, db = b.g > 0.5 ? unpack16(b.ba) - z : 9.0, slope = abs(da) < abs(db) ? da : db;
        if (abs(slope) > uKeep * 4.0) slope = 0.0;
        float sum = c.r, all = 1.0;
        for (int k = -2; k <= 2; k++) {
          if (k == 0) continue;
          vec4 s = texelFetch(tA, at + along * k, 0);
          if (s.g < 0.5) continue;
          float w = (k == 2 || k == -2 ? 0.5 : 1.0) * (1.0 - smoothstep(uKeep, uKeep * 3.0, abs(unpack16(s.ba) - z - slope * float(k))));
          sum += w * s.r; all += w;
        }
        gl_FragColor = vec4(sum / all, c.g, c.ba);
      }` });
  // The result over the drawn picture: its colour times what is left of the light, its own alpha kept. Laid at the far end of the depth range:
  // `lay` passes where something nearer is drawn, `paper` where nothing is, and there only under a see-through part.
  const over = (paper) => ({ uniforms: laid, defines: paper ? { PAPER: 1 } : {}, depthTest: true, depthFunc: paper ? THREE.EqualDepth : THREE.GreaterDepth, vertexShader: 'void main() { gl_Position = vec4(position.xy, 1.0, 1.0); }',
    transparent: true, premultipliedAlpha: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    fragmentShader: `precision highp float; precision highp int;
      uniform highp sampler2D tA; uniform vec2 uWhole; uniform float uAmount; uniform vec3 uInk;
      void main() {
        ivec2 full = textureSize(tA, 0); vec2 p = gl_FragCoord.xy * vec2(full) / uWhole - 0.5; ivec2 base = ivec2(floor(p)); vec2 f = p - vec2(base);
        float sum = 0.0, all = 0.0;
        for (int j = 0; j < 2; j++) for (int i = 0; i < 2; i++) {
          vec4 s = texelFetch(tA, clamp(base + ivec2(i, j), ivec2(0), full - 1), 0);
          float near = (i == 0 ? 1.0 - f.x : f.x) * (j == 0 ? 1.0 - f.y : f.y);
          #ifdef PAPER
          sum += near * (s.g > 0.6 && s.g < 0.9 ? s.r : 0.0); all += near;
          #else
          float w = near * (s.g > 0.5 ? 1.0 : 0.01 * s.g) + 1e-5 * s.g;
          sum += w * s.r; all += w;
          #endif
        }
        if (all <= 0.0 || sum <= 0.0) discard;
        gl_FragColor = vec4(mix(vec3(1.0), uInk, uAmount * sum / all), 1.0);
      }` });
  const laid = { tA: { value: null }, uWhole: { value: whole }, uAmount: { value: 0 }, uInk: { value: new THREE.Vector3(...ink) } }, lay = own(over(false)), paper = own(over(true));

  const geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(TRIANGLE, 3));
  const quads = passes.map((material) => { const scene = new THREE.Scene(), mesh = new THREE.Mesh(geometry, material); mesh.frustumCulled = false; scene.add(mesh); return scene; });
  const [shadeQuad, blurQuad, layQuad, paperQuad] = quads, flatEye = new THREE.Camera(), eye = new THREE.Camera(), clear = new THREE.Color();
  const make = (depth) => {
    const target = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.UnsignedByteType, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false, depthBuffer: depth, samples: 0 });
    if (depth) target.depthTexture = new THREE.DepthTexture(size.x, size.y);
    return target;
  };
  eye.matrixWorldAutoUpdate = false;
  let solids = null, softs = null, first = null, second = null, ready = false;
  const stats = { drawn: 0, solid: 0, soft: 0, hides: 0, size: [0, 0] };

  // The parts' shade for the picture about to be drawn. parts: [{ object, weight, clear }] (0 left out, 1 a solid, between: on its way;
  // clear: by being see-through, not by a grain; -1: takes no part, but hides what is behind it).
  function prepare({ renderer, scene, camera, parts }) {
    renderer.getDrawingBufferSize(whole);
    const width = Math.max(1, Math.ceil(whole.x / 2)), height = Math.max(1, Math.ceil(whole.y / 2));
    if (!solids || size.x !== width || size.y !== height) {
      size.set(width, height);
      if (!solids) { solids = make(true); first = make(false); second = make(false); }
      for (const target of [solids, softs, first, second]) target?.setSize(width, height);
    }
    let some = 0, on = 0, hides = 0;
    for (const { object, weight: w, clear: through } of parts) {
      if (w >= 1) { object.layers.enable(SOLID); on += 1; } else if (w < 0) { object.layers.enable(COVER); hides += 1; } else if (w > 0) { weights.set(object, [w, through ? 1 : 0]); object.layers.enable(SOFT); some += 1; }
    }
    if (some && !softs) softs = make(true);
    const previous = { target: renderer.getRenderTarget(), alpha: renderer.getClearAlpha(), background: scene.background, override: scene.overrideMaterial, shadows: renderer.shadowMap?.needsUpdate, autoClear: renderer.autoClear, before: scene.onBeforeRender, moves: scene.matrixWorldAutoUpdate };
    renderer.getClearColor(clear);
    try {
      eye.projectionMatrix.copy(camera.projectionMatrix); eye.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
      eye.matrixWorld.copy(camera.matrixWorld); eye.matrixWorldInverse.copy(camera.matrixWorld).invert();
      if (renderer.shadowMap) renderer.shadowMap.needsUpdate = false;
      scene.background = null; scene.onBeforeRender = () => {}; scene.matrixWorldAutoUpdate = false;
      renderer.setClearColor(0x000000, 0); renderer.autoClear = true;
      scene.overrideMaterial = surface; eye.layers.set(SOLID);
      renderer.setRenderTarget(solids); renderer.render(scene, eye);
      if (hides) { scene.overrideMaterial = cover; eye.layers.set(COVER); renderer.autoClear = false; renderer.render(scene, eye); renderer.autoClear = true; }
      if (some) { scene.overrideMaterial = soft; eye.layers.set(SOFT); renderer.setRenderTarget(softs); renderer.render(scene, eye); }
      scene.overrideMaterial = null;
      const lens = camera.userData.tourLens;
      shared.tG.value = solids.texture; shared.tD.value = solids.depthTexture; shared.tF.value = some ? softs.texture : null; shared.tE.value = some ? softs.depthTexture : null; // (bound only in a picture that drew it: after a new size its depth would else be made at the old one)
      shared.uProj.value.copy(camera.projectionMatrix); shared.uInv.value.copy(camera.projectionMatrixInverse);
      shared.uRange.value.set(lens ? lens.near : camera.near, lens ? lens.far : camera.far);
      shared.uReach.value = Math.max(4, reach * height); shared.uSoft.value = some ? 1 : 0;
      renderer.autoClear = false;
      renderer.setRenderTarget(first); renderer.render(shadeQuad, flatEye);
      // (one face, for the blur: within a fifth of the radius of the plane through the pixel)
      blur.uniforms.uKeep.value = 0.12 * radius / (shared.uRange.value.y - shared.uRange.value.x);
      blur.uniforms.tA.value = first.texture; blur.uniforms.uStep.value.set(1, 0); renderer.setRenderTarget(second); renderer.render(blurQuad, flatEye);
      blur.uniforms.tA.value = second.texture; blur.uniforms.uStep.value.set(0, 1); renderer.setRenderTarget(first); renderer.render(blurQuad, flatEye);
    } finally {
      for (const { object, weight: w } of parts) if (w) { object.layers.disable(SOLID); object.layers.disable(SOFT); object.layers.disable(COVER); }
      scene.overrideMaterial = previous.override; scene.background = previous.background; scene.onBeforeRender = previous.before; scene.matrixWorldAutoUpdate = previous.moves;
      renderer.setRenderTarget(previous.target); renderer.setClearColor(clear, previous.alpha); renderer.autoClear = previous.autoClear;
      if (renderer.shadowMap) renderer.shadowMap.needsUpdate = previous.shadows;
      keepViewport(renderer);
    }
    ready = true;
    Object.assign(stats, { drawn: stats.drawn + 1, solid: on, soft: some, hides, size: [width, height] });
  }
  // Over the picture that has just been drawn.
  function apply(renderer, amount) {
    if (!ready || !(amount > 0)) return;
    laid.tA.value = first.texture; laid.uAmount.value = amount * strength;
    const autoClear = renderer.autoClear;
    renderer.autoClear = false; renderer.render(layQuad, flatEye); if (stats.soft) renderer.render(paperQuad, flatEye); renderer.autoClear = autoClear;
    ready = false;
  }
  // Its programs, asked for ahead of the first picture that needs them. ask(object, camera, scene): the tour's own queue.
  function warm({ renderer, camera, geometry: sample, ask }) {
    const small = new THREE.WebGLRenderTarget(1, 1), previous = renderer.getRenderTarget();
    try {
      renderer.setRenderTarget(small);
      for (const material of [surface, cover, soft]) { const scene = new THREE.Scene(); scene.add(new THREE.Mesh(sample, material)); ask(scene, camera, scene); }
      ask(shadeQuad, flatEye, shadeQuad); ask(blurQuad, flatEye, blurQuad);
    } finally { renderer.setRenderTarget(previous); keepViewport(renderer); small.dispose(); }
    ask(layQuad, flatEye, layQuad); ask(paperQuad, flatEye, paperQuad);
  }
  return { prepare, apply, warm, stats,
    dispose() { for (const target of [solids, softs, first, second]) { target?.depthTexture?.dispose(); target?.dispose(); } for (const material of [surface, cover, soft, ...passes]) material.dispose(); geometry.dispose(); solids = softs = first = second = null; } };
}
