// The dark where things stand. Two means, both cheap:
//   floorTouch({ ... })    for what stands still: one small picture, drawn once when the game is opened, of how much of the sky every point of a floor (a table, a road, a deck) still sees between the things that
//                          stand on it: a dark line along a foot, a soft corner beside a wall, deep shade under something that hangs low. wear(material) lays it on the floor and on the feet of the things.
//   createShades({ ... })  for the few things that move: one soft-edged shade under each, all in one drawing.
// The large, soft light of a room is light-room.js; this here is the fine line that says "it stands there". Costs and a recipe: tools/studio-play-20270119/light.md.
import * as THREE from 'three';
import { apart, quiet } from './light-room.js';

const FULL = 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }';
// box: [x0, z0, x1, z1] of the floor, y: its height, reach: how far a thing's shade goes (m of the game), things: [mesh, ...] or [{ mesh, material }] (material: a cut-out's own depth material), without the floor itself.
// size: pixels of the longer side. dark: how black the deepest place gets (0 to 1).
export function floorTouch({ renderer, own, box, y = 0, reach = 0.1, tall = reach * 4, things, size = 1024, rays = 16, steps = 20, dark = 0.9 }) {
  const [x0, z0, x1, z1] = box, wide = x1 - x0, deep = z1 - z0, k = size / Math.max(wide, deep), W = Math.max(8, Math.round(wide * k)), H = Math.max(8, Math.round(deep * k)), scene = new THREE.Scene(), group = new THREE.Group(), plain = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false }), began = performance.now(); scene.add(group);
  for (const one of things) { const from = one.mesh ?? one, mesh = from.isInstancedMesh ? new THREE.InstancedMesh(from.geometry, one.material ?? plain, from.count) : new THREE.Mesh(from.geometry, one.material ?? plain); if (from.isInstancedMesh) mesh.instanceMatrix = from.instanceMatrix; from.updateWorldMatrix(true, false); mesh.matrixAutoUpdate = false; mesh.matrix.copy(from.matrixWorld); mesh.matrixWorldNeedsUpdate = true; mesh.frustumCulled = false; group.add(mesh); }
  const depth = () => { const d = new THREE.DepthTexture(W, H, THREE.UnsignedIntType); d.minFilter = d.magFilter = THREE.NearestFilter; return new THREE.WebGLRenderTarget(W, H, { depthTexture: d, format: THREE.RedFormat }); }, under = depth(), over = depth(), under_ = reach * 0.5, span = tall + under_;
  const eye = new THREE.OrthographicCamera(-wide / 2, wide / 2, deep / 2, -deep / 2, 0, span), target = own(new THREE.WebGLRenderTarget(W, H, { depthBuffer: false, format: THREE.RedFormat, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 4 })), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  apart(renderer, (pass) => {
    // from above (how high a thing is there) and from below (how high over the floor it begins); x to the right in both; z downwards in the first, upwards in the second and in what comes of them
    eye.up.set(0, 0, -1); eye.position.set(cx, y + tall, cz); eye.lookAt(cx, y, cz); renderer.setRenderTarget(over); renderer.render(scene, eye);
    eye.up.set(0, 0, 1); eye.position.set(cx, y - under_, cz); eye.lookAt(cx, y + tall, cz); renderer.setRenderTarget(under); renderer.render(scene, eye); // (seen from below the right hand is still +x, the top is +z)
    const m = quiet({ uniforms: { uOver: { value: over.depthTexture }, uUnder: { value: under.depthTexture } }, vertexShader: FULL, fragmentShader: `precision highp float; precision highp int; uniform sampler2D uOver, uUnder; out vec4 o; const vec2 SIZE = vec2(${W}.0, ${H}.0);
float top_(vec2 u) { float d = textureLod(uOver, vec2(u.x, 1.0 - u.y), 0.0).r; return d >= 1.0 ? -1.0 : ${tall.toFixed(5)} - d * ${span.toFixed(5)}; } float gap_(vec2 u) { float d = textureLod(uUnder, u, 0.0).r; return d >= 1.0 ? 1e3 : max(0.0, d * ${span.toFixed(5)} - ${under_.toFixed(5)}); }
void main() { vec2 at = gl_FragCoord.xy / SIZE; float turn = 6.2831853 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) / ${rays}.0, open_ = 0.0;
	for (int r = 0; r < ${rays}; r++) { float a = 6.2831853 * float(r) / ${rays}.0 + turn; vec2 way = vec2(cos(a), sin(a)); float seen[8]; for (int i = 0; i < 8; i++) seen[i] = 1.0;
		for (int s = 0; s < ${steps}; s++) { float u = (float(s) + 0.5) / ${steps}.0, d = max(u * u * ${reach.toFixed(5)}, ${(0.4 / k).toFixed(6)}); vec2 p = at + way * d * ${k.toFixed(4)} / SIZE; if (any(lessThan(p, vec2(0.0))) || any(greaterThan(p, vec2(1.0)))) break; float t = top_(p); if (t <= 0.0005 * ${reach.toFixed(4)}) continue; float g = gap_(p); if (g > t) g = 0.0;
			float hi = atan(t, d) * 5.0929582, lo = atan(g, d) * 5.0929582, less = 1.0 - u * u; for (int i = 0; i < 8; i++) { float in_ = clamp(min(hi, float(i) + 1.0) - max(lo, float(i)), 0.0, 1.0); seen[i] = min(seen[i], 1.0 - in_ * less); } } // (eight steps of height, each with its own light)
		for (int i = 0; i < 8; i++) { float e = (float(i) + 0.5) * 0.19634954; open_ += seen[i] * 2.0 * sin(e) * cos(e) * 0.19634954; } }
	open_ /= ${rays}.0; o = vec4(mix(${(1 - dark).toFixed(3)}, 1.0, clamp(open_, 0.0, 1.0)), 0.0, 0.0, 1.0); }` }); pass(m, target); m.dispose();
  });
  for (const one of [under, over]) { one.depthTexture.dispose(); one.dispose(); } plain.dispose(); for (const mesh of group.children) mesh.dispose?.();
  const uniforms = { ltTouch: { value: target.texture }, ltBox: { value: new THREE.Vector4(x0, z0, 1 / wide, 1 / deep) }, ltFoot: { value: new THREE.Vector2(y, reach) } };
  const GLSL = `uniform sampler2D ltTouch; uniform vec4 ltBox; uniform vec2 ltFoot; float touch(vec3 p, vec3 n) { vec2 u = (p.xz + n.xz * ltFoot.y * 0.10 - ltBox.xy) * ltBox.zw; if (any(lessThan(u, vec2(0.0))) || any(greaterThan(u, vec2(1.0)))) return 1.0; return mix(texture(ltTouch, u).r, 1.0, smoothstep(0.0, 0.55, max(p.y - ltFoot.x, 0.0) / ltFoot.y)); }`;
  const self = { texture: target.texture, target, uniforms, glsl: GLSL, cost: { ms: Math.round(performance.now() - began), size: [W, H] },
    // into a standard material's shader (inside onBeforeCompile). The sky's light takes all of it, the lamp's a part: a foot is dark in the sun too
    patch(shader, { sun = 0.35 } = {}) { Object.assign(shader.uniforms, uniforms); shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\n${GLSL}`).replace('#include <aomap_fragment>', `#include <aomap_fragment>\n\t{ vec3 ltAt = ( ( vec4( - vViewPosition, 1.0 ) - viewMatrix[ 3 ] ) * viewMatrix ).xyz; float lt = touch( ltAt, transformNormalByInverseViewMatrix( normal, viewMatrix ) ); reflectedLight.indirectDiffuse *= lt; reflectedLight.indirectSpecular *= mix( 1.0, lt, 0.6 ); reflectedLight.directDiffuse *= mix( 1.0, lt, ${sun.toFixed(3)} ); }`); },
    wear(material, options) { const was = material.onBeforeCompile, key = material.customProgramCacheKey.call(material); material.onBeforeCompile = function (shader, r) { was.call(this, shader, r); self.patch(shader, options); }; material.customProgramCacheKey = () => `${key}|touch${options?.sun ?? ''}`; return material; } };
  return self;
}

// Soft shades that move. set(i, { x, y, z, heading, wide, deep, soft, dark, lift }): wide along the thing's own x, deep along its z (heading: radians round y); soft: how far the edge runs out; lift: how high the thing
// is off the ground: the shade grows paler and wider. dark 0 hides it. round: 0 a box, 1 an ellipse.
export function createShades({ own = (one) => one, count = 8, color = 0x05070a, order = 1 } = {}) {
  const shape = own(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), look = new THREE.InstancedBufferAttribute(new Float32Array(4 * count), 4), whole = new THREE.InstancedBufferAttribute(new Float32Array(2 * count), 2); shape.setAttribute('aLook', look); shape.setAttribute('aSize', whole); look.setUsage(THREE.DynamicDrawUsage); whole.setUsage(THREE.DynamicDrawUsage);
  const material = own(new THREE.ShaderMaterial({ name: 'light-shades', transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { uColor: { value: new THREE.Color(color) } },
    vertexShader: 'attribute vec4 aLook; attribute vec2 aSize; varying vec2 vAt; varying vec4 vLook; varying vec2 vHalf; void main() { vec2 whole = aSize + 2.0 * aLook.x; vAt = position.xz * whole; vHalf = aSize * 0.5; vLook = aLook; gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position.x * whole.x, 0.0, position.z * whole.y, 1.0); }',
    fragmentShader: `uniform vec3 uColor; varying vec2 vAt; varying vec4 vLook; varying vec2 vHalf; void main() { float s = max(vLook.x, 1e-5); vec2 q = abs(vAt) - vHalf + s * 0.55; float box = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - s * 0.55, egg = (length(vAt / max(vHalf, vec2(1e-5))) - 1.0) * min(vHalf.x, vHalf.y), d = mix(box, egg, vLook.z); float a = vLook.y * (1.0 - smoothstep(-s, s, d)); if (a < 0.004) discard; gl_FragColor = vec4(uColor, a);
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	}` })), mesh = new THREE.InstancedMesh(shape, material, count); mesh.name = 'light-shades'; mesh.frustumCulled = false; mesh.renderOrder = order; mesh.castShadow = mesh.receiveShadow = false; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); own(mesh);
  const m = new THREE.Matrix4(), turn = new THREE.Quaternion(), at = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1), UP = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < count; i++) mesh.setMatrixAt(i, m);
  return { mesh, set(i, { x = 0, y = 0, z = 0, heading = 0, wide = 1, deep = 1, soft = 0.1, dark = 0.6, lift = 0, round = 0 }) { const s = soft + 0.6 * lift, d = dark / (1 + 3 * lift / Math.max(1e-6, Math.min(wide, deep))); mesh.setMatrixAt(i, m.compose(at.set(x, y, z), turn.setFromAxisAngle(UP, heading), ONE)); look.setXYZW(i, s, d, round, 0); whole.setXY(i, wide, deep); mesh.instanceMatrix.needsUpdate = look.needsUpdate = whole.needsUpdate = true; } };
}
