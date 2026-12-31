// A lens between the scene and the screen, for a game whose picture has something in it that truly shines: the sun, an arc, lava, a lamp one looks into. The scene is drawn with its true light into a target of its own;
// what is brighter than white throws a soft glow round itself; then the film (light-film.js) makes the picture, at last and once. Taken out of KEEP YOUR COOL's lens (jacket-lens.js), whose ice, haze and rush stay there.
// A game without such a light does not need it: `film` alone costs nothing, this costs a target of the screen's size and nine small passes.
//   const lens = ctx.own(createLens({ film: LOOK, glow: 0.5 }));      LOOK: what the play also returns as `film`
//   await lens.compile(renderer, scene, camera, ctx.signal);          in create(), with `compile: false` in what it returns
//   render: ({ renderer, scene, camera }) => lens.render({ renderer, scene, camera })
import * as THREE from 'three';
import { film as setFilm } from './light-film.js';
import { compileUntil } from './stage.js';

const FULL = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
// (the first step takes only what is brighter than uFrom and keeps a single hot point from flickering: each of the five looks weighs less the brighter it is)
const DOWN = 'varying vec2 vUv; uniform sampler2D uMap; uniform vec2 uPixel; uniform float uFirst, uFrom; vec4 at(vec2 o) { vec3 c = texture2D(uMap, vUv + o * uPixel).rgb; if (uFirst < 0.5) return vec4(c, 1.0); c = min(c, vec3(40.0)); float most = max(c.r, max(c.g, c.b)); c *= max(0.0, most - uFrom) / max(most, 1e-4); return vec4(c, 1.0) / (1.0 + 0.25 * max(0.0, most - uFrom)); } void main() { vec4 s = (at(vec2(-1.0, -1.0)) + at(vec2(1.0, -1.0)) + at(vec2(-1.0, 1.0)) + at(vec2(1.0, 1.0))) * 0.1875 + at(vec2(0.0)) * 0.25; gl_FragColor = vec4(s.rgb / max(s.a, 1e-4), 1.0); }';
const UP = 'varying vec2 vUv; uniform sampler2D uMap, uUnder; uniform vec2 uPixel; uniform float uWide; void main() { vec3 s = vec3(0.0); s += texture2D(uMap, vUv + uPixel * vec2(-1.0, 0.0)).rgb + texture2D(uMap, vUv + uPixel * vec2(1.0, 0.0)).rgb + texture2D(uMap, vUv + uPixel * vec2(0.0, -1.0)).rgb + texture2D(uMap, vUv + uPixel * vec2(0.0, 1.0)).rgb; s += 2.0 * (texture2D(uMap, vUv + uPixel * vec2(-0.5, -0.5)).rgb + texture2D(uMap, vUv + uPixel * vec2(0.5, -0.5)).rgb + texture2D(uMap, vUv + uPixel * vec2(-0.5, 0.5)).rgb + texture2D(uMap, vUv + uPixel * vec2(0.5, 0.5)).rgb); gl_FragColor = vec4(mix(texture2D(uUnder, vUv).rgb, s / 12.0, uWide), 1.0); }';
const LAST = `varying vec2 vUv; uniform sampler2D uPicture, uGlow; uniform vec4 uMore; uniform vec3 uTint; uniform float uAspect; void main() { vec3 c = texture2D(uPicture, vUv).rgb + texture2D(uGlow, vUv).rgb * uTint * uMore.x; vec2 q = (vUv - 0.5) * vec2(min(uAspect, 1.6), 1.0); c *= 1.0 - uMore.y * smoothstep(0.35, 1.0, length(q)); gl_FragColor = vec4(c, 1.0);
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`;

// film: as in light-film.js. glow: how strong (0 to 1). from: the light from which on something glows (1: what is brighter than a white thing under an exposure of 1). wide: 0.4 close round the light to 0.8 far out.
// corner: how much darker the corners are (0 to 0.3). alpha: true if a game writes something of its own into the picture's alpha (twice the memory). samples: 4, or 0 where the edges are smoothed another way.
export function createLens({ film = 1, glow = 0.4, from = 1.25, wide = 0.62, corner = 0, tint = 0xffffff, alpha = false, samples = 4, levels = 5 } = {}) {
  const soft = alpha ? { type: THREE.HalfFloatType } : { type: THREE.UnsignedInt101111Type, format: THREE.RGBFormat }, plain = { ...soft, depthBuffer: false, colorSpace: THREE.NoColorSpace, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false }, picture = new THREE.WebGLRenderTarget(4, 4, { ...plain, depthBuffer: true, samples });
  const downs = Array.from({ length: levels }, () => new THREE.WebGLRenderTarget(4, 4, plain)), ups = Array.from({ length: levels - 1 }, () => new THREE.WebGLRenderTarget(4, 4, plain)), scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; scene.add(quad);
  const make = (fragmentShader, uniforms, more = {}) => new THREE.ShaderMaterial({ vertexShader: FULL, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...more }), v = (value) => ({ value }), down = make(DOWN, { uMap: v(null), uPixel: v(new THREE.Vector2()), uFirst: v(0), uFrom: v(from) }), up = make(UP, { uMap: v(null), uUnder: v(null), uPixel: v(new THREE.Vector2()), uWide: v(wide) });
  const more = new THREE.Vector4(glow, corner, 0, 0), last = make(LAST, { uPicture: v(picture.texture), uGlow: v(ups[0].texture), uMore: v(more), uTint: v(new THREE.Color(tint)), uAspect: v(1) }, { toneMapped: true }), size = new THREE.Vector2(); let W = 0, H = 0;
  const pass = (renderer, material, target) => { quad.material = material; renderer.setRenderTarget(target); renderer.render(scene, camera); };
  const fit = (renderer) => { renderer.getDrawingBufferSize(size); if (size.x === W && size.y === H) return; W = size.x; H = size.y; picture.setSize(W, H); let w = W, h = H; downs.forEach((t, k) => { w = Math.max(2, Math.round(w / 2)); h = Math.max(2, Math.round(h / 2)); t.setSize(w, h); if (k < ups.length) ups[k].setSize(w, h); }); last.uniforms.uAspect.value = W / H; };
  return { picture, film, calls: 0, triangles: 0, get glow() { return more.x; }, set glow(value) { more.x = value; }, get from() { return down.uniforms.uFrom.value; }, set from(value) { down.uniforms.uFrom.value = value; }, get corner() { return more.y; }, set corner(value) { more.y = value; }, get wide() { return up.uniforms.uWide.value; }, set wide(value) { up.uniforms.uWide.value = value; }, tint: last.uniforms.uTint.value,
    // builds the shaders as they will be drawn here: the scene's with true light, and its own four
    async compile(renderer, world, eye, signal = new AbortController().signal) {
      fit(renderer); const { toneMapping, toneMappingExposure, shadowMap } = renderer, { enabled, type } = shadowMap, out = renderer.getRenderTarget(), build = (target, what, eye_) => { renderer.setRenderTarget(target); return compileUntil(renderer, signal, what, eye_); }; setFilm(renderer, this.film); shadowMap.enabled = true; shadowMap.type = THREE.PCFShadowMap; // (as the frame sets them on a stage: the hall may still be on the screen meanwhile, so all is put back at once)
      const waits = [build(picture, world, eye)]; for (const [m, target] of [[down, downs[0]], [up, downs[0]], [last, null]]) { quad.material = m; waits.push(build(target, scene, camera)); }
      renderer.setRenderTarget(out); Object.assign(renderer, { toneMapping, toneMappingExposure }); Object.assign(shadowMap, { enabled, type }); await Promise.all(waits);
    },
    render({ renderer, scene: world, camera: eye }) {
      fit(renderer); setFilm(renderer, this.film); const { shadowMap, info } = renderer, auto = shadowMap.autoUpdate, reset = info.autoReset, out = renderer.getRenderTarget(); info.autoReset = false; const { calls, triangles } = info.render;
      renderer.setRenderTarget(picture); renderer.render(world, eye); shadowMap.autoUpdate = false;
      if (more.x > 0) { let one = picture; downs.forEach((t, k) => { down.uniforms.uMap.value = one.texture; down.uniforms.uPixel.value.set(1 / one.width, 1 / one.height); down.uniforms.uFirst.value = k ? 0 : 1; pass(renderer, down, t); one = t; }); for (let k = ups.length - 1; k >= 0; k--) { up.uniforms.uMap.value = one.texture; up.uniforms.uPixel.value.set(1 / one.width, 1 / one.height); up.uniforms.uUnder.value = downs[k].texture; pass(renderer, up, ups[k]); one = ups[k]; } }
      pass(renderer, last, out); shadowMap.autoUpdate = auto; this.calls = info.render.calls - calls; this.triangles = info.render.triangles - triangles; info.autoReset = reset;
    },
    dispose() { for (const t of [picture, ...downs, ...ups]) t.dispose(); for (const m of [down, up, last]) m.dispose(); quad.geometry.dispose(); } };
}
