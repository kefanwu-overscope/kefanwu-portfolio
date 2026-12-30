// STRETCH GOAL's lens: what stands behind the sample is out of focus, the further the softer, as for a camera held close to it.
// Two groups of meshes: the sharp ones are drawn straight onto the picture, with its own smooth edges; the soft ones first go to a smaller picture that is
// blurred by their distance and laid under them. Every mesh is drawn once. The depth goes along, so a soft thing in front still covers a sharp one.
// In a group's place: layer 0 sharp, layer 1 soft. Nothing else in this play uses layers.
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const VERTEX = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const HEAD = `
  varying vec2 vUv; uniform sampler2D tColor, tDepth; uniform vec2 uRange, uPixel; uniform float uFocus, uBase, uFar, uMost;
  float away(vec2 at) { return uRange.x * uRange.y / (uRange.y - (uRange.y - uRange.x) * texture2D(tDepth, at).x); }
  float blur(float z) { return min(uMost, uBase + uFar * (1.0 - exp(-abs(z - uFocus) / z / 0.3))); } // the radius, as a share of the picture's height: what is close behind grows soft sooner than in a real lens, the hall less
`;
const TAPS = 28; // (the hall's picture is soft before it comes here: what is left is the column and the board behind)

export function makeLens(ctx) {
  const { THREE: T, renderer } = ctx, { scene, camera } = ctx.stage, size = new T.Vector2(), soft = new Set();
  const able = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float'); // (without it everything is simply sharp)
  const share = { tDepth: { value: null }, uRange: { value: new T.Vector2() }, uFocus: { value: 1 }, uBase: { value: 0 }, uFar: { value: 0 }, uMost: { value: 0.05 } };
  const flat = (fragmentShader, uniforms, more = {}) => new FullScreenQuad(ctx.own(new T.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: HEAD + fragmentShader, uniforms: { ...share, ...uniforms }, depthTest: false, depthWrite: false, ...more })));
  let first = null, second = null, lit = false;
  // a disc of taps; each counts where its own blur reaches this place, and a far one is held back by what is nearer than it
  const spread = flat(`
    uniform float uLod;
    void main() {
      float z = away(vUv), own = blur(z), sum = 1.0; vec3 color = textureLod(tColor, vUv, 0.0).rgb;
      for (int i = 0; i < ${TAPS}; i++) {
        float r = sqrt((float(i) + 0.5) / ${TAPS}.0) * uMost, a = 2.39996323 * float(i);
        vec2 at = vUv + r * vec2(cos(a), sin(a)) * uPixel; float there = away(at), reach = blur(there);
        if (there > z) reach = min(reach, 2.0 * own);
        float counts = smoothstep(r - 0.10 * uMost, r + 0.10 * uMost, reach);
        color += mix(color / sum, textureLod(tColor, at, uLod).rgb, counts); sum += 1.0;
      }
      gl_FragColor = vec4(color / sum, 1.0);
    }`, { tColor: { value: null }, uPixel: { value: new T.Vector2() }, uLod: { value: 2 } }, { toneMapped: false });
  const lay = flat(`
    uniform sampler2D tSoft; uniform float uTall;
    float grain(vec2 at) { return fract(52.9829189 * fract(dot(at, vec2(0.06711056, 0.00583715)))) - 0.5; }
    void main() {
      float depth = texture2D(tDepth, vUv).x, radius = blur(away(vUv)) * uTall;
      gl_FragColor = vec4(mix(texture2D(tColor, vUv).rgb, texture2D(tSoft, vUv).rgb, smoothstep(0.7, 2.6, radius)), 1.0); gl_FragDepth = depth;
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor.rgb += grain(gl_FragCoord.xy) / 255.0;
    }`, { tColor: { value: null }, tSoft: { value: null }, uPixel: { value: new T.Vector2() }, uTall: { value: 1 } }, { depthTest: true, depthWrite: true, depthFunc: T.AlwaysDepth });
  // both groups throw their shadows, though only one is drawn: three.js (0.185) asks for the camera's layers again between its list of what to draw and
  // the shadows, and a LOD is told of the camera while that list is made. So this last child of the scene opens the layers just in time.
  const both = new T.Object3D(); both.isLOD = true; both.autoUpdate = true; both.update = (one) => { if (one === camera) one.layers.enable(0); }; both.layers.set(1); both.name = 'both groups throw shadows';

  function room() {
    renderer.getDrawingBufferSize(size); const k = Math.min(1, Math.sqrt((ctx.lowTier ? 5e5 : 9e5) / (size.x * size.y))), w = Math.max(2, Math.round(size.x * k)), h = Math.max(2, Math.round(size.y * k));
    if (!first) {
      first = ctx.own(new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, samples: 2, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, depthTexture: new T.DepthTexture(w, h) })); ctx.own(first.depthTexture);
      second = ctx.own(new T.WebGLRenderTarget(w >> 1, h >> 1, { type: T.HalfFloatType, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter }));
      share.tDepth.value = first.depthTexture; spread.material.uniforms.tColor.value = lay.material.uniforms.tColor.value = first.texture; lay.material.uniforms.tSoft.value = second.texture;
    } else if (first.width !== w || first.height !== h) { first.setSize(w, h); second.setSize(w >> 1, h >> 1); }
    lay.material.uniforms.uTall.value = size.y;
  }
  const lens = {
    // which meshes are soft now
    set(meshes, yes) { for (const one of meshes) { one.layers.set(yes ? 1 : 0); if (yes) soft.add(one); else soft.delete(one); } },
    // focus: metres from the eye that are sharp. base: how soft all of the soft group is at least; far: how much softer it gets with the distance (shares of the picture's height)
    focus: 1, base: 0, far: 0,
    render() {
      if (!lit) { lit = true; scene.traverse((one) => { if (one.isLight) one.layers.enableAll(); }); }
      if (!able || !soft.size) { camera.layers.enableAll(); renderer.render(scene, camera); camera.layers.set(0); return; }
      if (scene.children.at(-1) !== both) scene.add(both);
      room(); const shadows = renderer.shadowMap, was = shadows.autoUpdate, most = Math.min(0.055, lens.base + lens.far);
      share.uFocus.value = lens.focus; share.uBase.value = lens.base; share.uFar.value = lens.far; share.uMost.value = Math.max(1e-4, most); share.uRange.value.set(camera.near, camera.far);
      spread.material.uniforms.uPixel.value.set(first.height / first.width, 1); spread.material.uniforms.uLod.value = Math.max(0, Math.log2(0.9 * most * first.height * Math.sqrt(Math.PI / TAPS)));
      shadows.autoUpdate = true; camera.layers.set(1); renderer.setRenderTarget(first); renderer.render(scene, camera); shadows.autoUpdate = false;
      renderer.setRenderTarget(second); spread.render(renderer); renderer.setRenderTarget(null); lay.render(renderer);
      const { background } = scene, clear = renderer.autoClear; scene.background = null; renderer.autoClear = false; camera.layers.set(0); renderer.render(scene, camera);
      scene.background = background; renderer.autoClear = clear; shadows.autoUpdate = was;
    },
    // the shaders of the soft group before it is first needed (they are drawn without the picture's tone there)
    async warm(meshes) { if (!able) return; room(); const hidden = []; scene.traverse((one) => { if (one.isMesh && one.visible && !meshes.includes(one)) { one.visible = false; hidden.push(one); } }); camera.layers.enableAll(); renderer.setRenderTarget(first); const made = renderer.compileAsync(scene, camera); renderer.setRenderTarget(null); hidden.forEach((one) => { one.visible = true; }); camera.layers.set(0); await made; },
    get able() { return able; },
  };
  ctx.own({ dispose() { camera.layers.set(0); both.removeFromParent(); spread.dispose(); lay.dispose(); } });
  return lens;
}
