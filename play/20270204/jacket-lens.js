// KEEP YOUR COOL (jacket): the glass between the ride and the eye. The scene is drawn with its true light into a target of its own; then one pass makes the picture:
// glow round what is very bright, the hot haze (soft edges, air that trembles), ice that grows in from the edge, the rush at the edges at high speed, and the tones.
// The middle of the picture, where the rider and the road are, always stays sharp and clear.
import * as THREE from 'three';
import { NOISE } from './jacket-shade.js';

const FULL = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
// Ice on glass, drawn once: red when a place freezes over (0 at once .. 1 never), green and blue the tilt of the ice, alpha how milky it is
const ICE = `varying vec2 vUv; uniform float uAspect; ${NOISE}
// feathers as frost grows them on a cold pane: a bent stem with barbs on both sides, each of another length
float feathers(vec2 p, float many, float seed) { vec2 w = p + 0.42 * (vec2(fbm(p * 1.7 + seed), fbm(p * 1.7 + seed + 9.0)) - 0.5) + 0.05 * (vec2(fbm(p * 9.0 + seed), fbm(p * 9.0 + 4.0)) - 0.5); float id = floor(w.x * many), x = fract(w.x * many) - 0.5, own = hash1(vec2(id, seed)); x += 0.16 * (own - 0.5) + 0.10 * sin(w.y * 7.0 + own * 6.3); float a = abs(x), y = w.y * many * 5.5 + own * 9.0 - a * 7.5, t = abs(fract(y) - 0.5) * 2.0, long_ = 0.18 + 0.34 * hash1(vec2(floor(y), id + seed)); float stem = 1.0 - smoothstep(0.010, 0.050, a), barb = smoothstep(0.35, 0.95, t) * smoothstep(long_, long_ * 0.35, a); return max(stem, barb * 0.85); }
float height(vec2 p, float side) { vec2 q = mix(p, p.yx, side); return 0.52 * feathers(q, 3.2, 1.0) + 0.36 * feathers(q * vec2(1.0, 1.1) + 0.37, 7.5, 5.0) + 0.26 * fbm(p * 26.0) + 0.10 * hash1(floor(p * 420.0)); }
void main() { vec2 p = vUv * vec2(uAspect, 1.0) * 1.35; bool tall = uAspect < 1.0; vec2 e = min(vUv, 1.0 - vUv) / vec2(tall ? 0.20 : 0.165, tall ? 0.10 : (vUv.y < 0.5 ? 0.12 : 0.155)); float near = -log(exp(-e.x * 5.0) + exp(-e.y * 5.0)) / 5.0, side = step(e.x, e.y + 0.25 * (fbm(p * 2.0) - 0.5)); float h = height(p, side), t = near + (vUv.y < 0.5 ? 0.55 * exp(-pow((vUv.x - 0.5) / 0.20, 2.0)) + 0.12 : 0.0) + 0.70 * (fbm(p * vec2(3.2)) - 0.5) - 0.42 * (h - 0.35); vec2 tilt = vec2(dFdx(h), dFdy(h)) * 1.55; /* (five heights would take the shader compiler nine seconds) */ gl_FragColor = vec4(clamp(t, 0.0, 1.0), clamp(0.5 + tilt, 0.0, 1.0), clamp(1.05 * h, 0.0, 1.0)); }`;
const DOWN = 'varying vec2 vUv; uniform sampler2D uMap; uniform vec2 uPixel; uniform float uFirst; vec3 at(vec2 o) { vec3 c = texture2D(uMap, vUv + o * uPixel).rgb; return uFirst > 0.5 ? min(c, vec3(14.0)) : c; } void main() { vec3 a = at(vec2(-1.0, -1.0)), b = at(vec2(1.0, -1.0)), c = at(vec2(-1.0, 1.0)), d = at(vec2(1.0, 1.0)), m = at(vec2(0.0)); gl_FragColor = vec4((a + b + c + d) * 0.1875 + m * 0.25, 1.0); }';
const UP = 'varying vec2 vUv; uniform sampler2D uMap; uniform sampler2D uUnder; uniform vec2 uPixel; void main() { vec3 s = vec3(0.0); s += texture2D(uMap, vUv + uPixel * vec2(-1.0, 0.0)).rgb + texture2D(uMap, vUv + uPixel * vec2(1.0, 0.0)).rgb + texture2D(uMap, vUv + uPixel * vec2(0.0, -1.0)).rgb + texture2D(uMap, vUv + uPixel * vec2(0.0, 1.0)).rgb; s += 2.0 * (texture2D(uMap, vUv + uPixel * vec2(-0.5, -0.5)).rgb + texture2D(uMap, vUv + uPixel * vec2(0.5, -0.5)).rgb + texture2D(uMap, vUv + uPixel * vec2(-0.5, 0.5)).rgb + texture2D(uMap, vUv + uPixel * vec2(0.5, 0.5)).rgb); gl_FragColor = vec4(mix(texture2D(uUnder, vUv).rgb, s / 12.0, 0.62), 1.0); }';
const LAST = `varying vec2 vUv; ${NOISE}
uniform sampler2D uPicture; uniform sampler2D uSoft; uniform sampler2D uGlow; uniform sampler2D uIce; uniform vec4 uFeel; uniform vec4 uMore; uniform vec2 uCentre; uniform float uAspect; uniform float uTime; uniform vec3 uTint;
void main() {
	// uFeel: haze, frost, rush, flash. uMore: exposure, glow, shimmer, vignette
	vec2 uv = vUv, q = (vUv - uCentre) * vec2(uAspect, 1.0) / min(1.0, uAspect); float r = length(q * vec2(1.0, 0.80)), rim = smoothstep(0.20, 0.62, r);
	float wave = uMore.z * (0.30 + 0.70 * rim); if (wave > 0.0) { vec2 p = vUv * vec2(uAspect * 13.0, 19.0); uv += wave * 0.0085 * vec2(vnoise(p + vec2(0.0, -uTime * 3.4)) - 0.5, 0.45 * (vnoise(p + vec2(31.0, -uTime * 4.1)) - 0.5)); }
	float ice = 0.0; vec4 frost = vec4(1.0, 0.5, 0.5, 0.0); if (uFeel.y > 0.001) { frost = texture2D(uIce, vUv); float grown = uFeel.y * 0.98; ice = smoothstep(0.0, 0.16, grown - frost.r) * smoothstep(0.0, 0.05, uFeel.y); uv += (frost.gb - 0.5) * 0.10 * ice; }
	vec3 c = texture2D(uPicture, uv).rgb;
	#ifndef SIMPLE
	if (uFeel.z > 0.01) { float much = uFeel.z * smoothstep(0.34, 0.95, r) * clamp(texture2D(uPicture, uv).a, 0.0, 1.0); if (much > 0.01) { vec2 d = (uCentre - vUv) * 0.055 * much; vec3 s = c; float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), part = smoothstep(0.15, 0.55, much); /* (the farther ones out of the soft picture: sharp ones would stand beside each other like slices) */ for (int k = 1; k < 15; k++) { vec2 at = uv + d * (float(k) - j) * 0.28; s += min(mix(texture2D(uPicture, at).rgb, texture2D(uSoft, at).rgb, part * min(1.0, float(k) / 4.0)), vec3(4.0)); } c = s / 15.0; } }
	#endif
	float soft = clamp(uFeel.x * rim * 1.25 + ice * 0.92, 0.0, 1.0); if (soft > 0.004) c = mix(c, texture2D(uSoft, uv).rgb, soft);
	vec3 glow = texture2D(uGlow, uv).rgb; c += max(vec3(0.0), glow - 0.55) * uMore.y; c = mix(c, glow, 0.035);
	c = mix(c, uTint * (0.55 + 0.45 * dot(glow, vec3(0.33))), uFeel.x * 0.12 * (0.35 + 0.65 * rim)); // hot: at most 12 % of a veil where the rider is
	if (uFeel.x > 0.01) { // and glare that burns in from the edge, in tongues that rise: as strong a sign as the ice is, and as far from the middle
		vec2 e = min(vUv, 1.0 - vUv) / vec2(uAspect < 1.0 ? 0.30 : 0.20, uAspect < 1.0 ? 0.13 : 0.20), p = vUv * vec2(uAspect, 1.0) * 5.0; float near = -log(exp(-e.x * 4.0) + exp(-e.y * 4.0)) / 4.0 + (vUv.y < 0.5 ? 0.75 * exp(-pow((vUv.x - 0.5) / 0.17, 2.0)) : 0.0), lick = fbm(vec2(p.x * 1.6, p.y - uTime * 1.3) + 0.6 * fbm(p * 1.3 + vec2(0.0, -uTime * 0.8)));
		float burn = uFeel.x * smoothstep(1.05, -0.05, near + 1.1 * (0.5 - lick)); c = mix(c, vec3(1.7, 0.42, 0.045) * (0.25 + 1.0 * lick) + c * 0.55, 0.80 * burn); }
	if (ice > 0.0) { float deep = smoothstep(0.02, 0.62, uFeel.y * 0.98 - frost.r), milk = ice * mix(0.16 + 0.55 * frost.a, 0.62 + 0.36 * frost.a, deep); float edge = smoothstep(0.0, 0.05, uFeel.y * 0.98 - frost.r) * (1.0 - smoothstep(0.05, 0.16, uFeel.y * 0.98 - frost.r)); c = mix(c, mix(vec3(0.62, 0.78, 0.96), vec3(0.98, 1.05, 1.12), frost.a) * (0.62 + 0.42 * frost.a), min(0.90, milk + 0.10 * edge)); c += vec3(0.5, 0.62, 0.75) * ice * pow(max(0.0, frost.g + frost.b - 0.98) * 1.6, 2.0); }
	c *= 1.0 - uMore.w * smoothstep(0.45, 1.25, r); c = mix(c, vec3(1.05, 1.10, 1.18), uFeel.w); c *= uMore.x; gl_FragColor = vec4(c, 1.0);
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`;

export function createLens({ simple = false } = {}) {
  const half = { type: THREE.HalfFloatType, depthBuffer: false, colorSpace: THREE.NoColorSpace, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false }, picture = new THREE.WebGLRenderTarget(4, 4, { ...half, depthBuffer: true, samples: 4 }), LEVELS = simple ? 4 : 5, downs = Array.from({ length: LEVELS }, () => new THREE.WebGLRenderTarget(4, 4, half)), ups = Array.from({ length: LEVELS - 1 }, () => new THREE.WebGLRenderTarget(4, 4, half)), ice = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false, colorSpace: THREE.NoColorSpace });
  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; scene.add(quad);
  const make = (fragmentShader, uniforms, more = {}) => new THREE.ShaderMaterial({ vertexShader: FULL, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...more }), v = (value) => ({ value });
  const down = make(DOWN, { uMap: v(null), uPixel: v(new THREE.Vector2()), uFirst: v(0) }), up = make(UP, { uMap: v(null), uUnder: v(null), uPixel: v(new THREE.Vector2()) }), frost = make(ICE, { uAspect: v(1) }), feel = new THREE.Vector4(), more = new THREE.Vector4(1, 0.16, 0, 0.30);
  const last = make(LAST, { uPicture: v(picture.texture), uSoft: v(null), uGlow: v(null), uIce: v(ice.texture), uFeel: v(feel), uMore: v(more), uCentre: v(new THREE.Vector2(0.5, 0.42)), uAspect: v(1), uTime: v(0), uTint: v(new THREE.Color(1.25, 0.72, 0.38)) }, { toneMapped: true, defines: simple ? { SIMPLE: 1 } : {} }); let W = 0, H = 0, iceFor = 0, stale = true;
  const pass = (renderer, material, target) => { quad.material = material; renderer.setRenderTarget(target); renderer.render(scene, camera); };
  function size(renderer) { const s = renderer.getDrawingBufferSize(new THREE.Vector2()); if (s.x === W && s.y === H) return; W = s.x; H = s.y; picture.setSize(W, H); let w = W, h = H; downs.forEach((t, k) => { const by = k ? 2 : 2; w = Math.max(2, Math.round(w / by)); h = Math.max(2, Math.round(h / by)); t.setSize(w, h); if (k < ups.length) ups[k].setSize(w, h); }); last.uniforms.uAspect.value = W / H; if (Math.abs(iceFor - W / H) > 0.02) stale = true; }
  return { feel, more, picture, uniforms: last.uniforms,
    // builds the shaders of the scene as they will be drawn here (true light, no tones), and its own
    async compile(renderer, world, eye) { size(renderer); const before = renderer.getRenderTarget(); renderer.setRenderTarget(picture); const a = renderer.compileAsync(world, eye); quad.material = down; renderer.setRenderTarget(downs[0]); const list = [down, up, frost].map((m) => { quad.material = m; return renderer.compileAsync(scene, camera); }); renderer.setRenderTarget(null); quad.material = last; list.push(renderer.compileAsync(scene, camera)); renderer.setRenderTarget(before); await Promise.all([a, ...list]); },
    render({ renderer, scene: world, camera: eye }) {
      size(renderer); const auto = renderer.shadowMap.autoUpdate, info = renderer.info.autoReset; renderer.info.autoReset = false; const { calls, triangles } = renderer.info.render; renderer.setRenderTarget(picture); renderer.render(world, eye); renderer.shadowMap.autoUpdate = false;
      if (stale) { stale = false; iceFor = W / H; const k = Math.min(1, 1100 / Math.max(W, H)); ice.setSize(Math.round(W * k), Math.round(H * k)); frost.uniforms.uAspect.value = W / H; pass(renderer, frost, ice); }
      let from = picture; downs.forEach((t, k) => { down.uniforms.uMap.value = from.texture; down.uniforms.uPixel.value.set(1 / from.width, 1 / from.height); down.uniforms.uFirst.value = k ? 0 : 1; pass(renderer, down, t); from = t; });
      for (let k = ups.length - 1; k >= 0; k--) { up.uniforms.uMap.value = from.texture; up.uniforms.uPixel.value.set(1 / from.width, 1 / from.height); up.uniforms.uUnder.value = downs[k].texture; pass(renderer, up, ups[k]); from = ups[k]; }
      last.uniforms.uSoft.value = ups[1].texture; last.uniforms.uGlow.value = ups[1].texture; pass(renderer, last, null); renderer.shadowMap.autoUpdate = auto; this.calls = renderer.info.render.calls - calls; this.triangles = renderer.info.render.triangles - triangles; renderer.info.autoReset = info;
    }, calls: 0, triangles: 0,
    dispose() { for (const t of [picture, ice, ...downs, ...ups]) t.dispose(); for (const m of [down, up, frost, last]) m.dispose(); quad.geometry.dispose(); } };
}
