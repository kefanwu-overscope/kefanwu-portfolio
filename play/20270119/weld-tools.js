// TIG Master: what the hands hold. The torch, its tungsten and the filler rod are the ones of the steering tour's welding scene (weld.glb), drawn a little smaller
// than the work, or the cup would hide the pool. The arc, its glow and the sparks are made here.
import * as THREE from 'three';
import { UNIT } from './weld-place.js';
import { heated } from './weld-shade.js';

const V = THREE.Vector3, basis = (z, y) => { const Z = z.clone().normalize(), Y = y.clone().addScaledVector(Z, -y.dot(Z)).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new V().crossVectors(Y, Z), Y, Z)); };
export const TORCH = Object.freeze({ scale: 0.62, out: 5.6, thick: 1.5 }); // drawn mm a millimetre; how much further than in the tour the tungsten stands out of the cup; its thickness, so that it reads on a phone
export const HOLD = Object.freeze({ torch: [0.40, 0.80, 0.40], hand: [1, 0.15, 0.55], rod: [-0.86, 0.33, 0.40] }); // which way the torch, its handle and the rod go from the pool: to the right, up, toward the visitor

export function createTools({ own, uniforms, file }) {
  const group = new THREE.Group(), plain = (material, more) => heated(material, uniforms, { plain: true, soft: 0.5, shine: 0.5, sharp: 20, ...more });
  const piece = (name) => { const node = file.node(name); node.removeFromParent(); node.position.set(0, 0, 0); node.traverse((o) => { if (o.isMesh) { o.receiveShadow = true; o.castShadow = false; } }); return node; }; // (what the hands hold throws no shadow: near the work it only drew dark patches on the steel)
  const torch = new THREE.Group(), body = piece('torch'), hoseAt = file.node('torch-hose').position.clone(), hose = piece('torch-hose'), tungsten = piece('torch-tungsten'), k = TORCH.scale * UNIT, seen = new Set();
  hose.position.copy(hoseAt); for (const one of [body, hose]) { const hold = new THREE.Group(); hold.add(one); hold.position.z = TORCH.out / TORCH.scale; torch.add(hold); }
  for (const o of [body, hose]) o.traverse((m) => { if (m.isMesh && !seen.has(m.material)) { seen.add(m.material); plain(m.material, { calm: true, soft: 0.95 }); } });
  tungsten.scale.multiply(new V(TORCH.thick, TORCH.thick, 1.15)); torch.add(tungsten); torch.scale.setScalar(k); torch.quaternion.copy(basis(new V(...HOLD.torch), new V(...HOLD.hand)));
  const hot = { value: 0 }, needle = own(new THREE.MeshPhysicalMaterial({ color: 0x8d8f92, roughness: 0.34, metalness: 0.9 })); // (its tip glows while the arc burns, and a little after)
  needle.onBeforeCompile = (shader) => { shader.uniforms.uHot = hot; shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying float vUp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvUp = (modelMatrix * vec4(position, 1.0) - modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).y;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vUp; uniform float uHot;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n float needleHot = uHot * exp(-max(vUp, 0.0) / 0.20); totalEmissiveRadiance += vec3(1.5, 0.62, 0.20) * needleHot * needleHot + vec3(0.5, 0.10, 0.01) * needleHot;'); };
  tungsten.traverse((o) => { if (o.isMesh) o.material = needle; });
  // the rod, its end melting
  const rod = new THREE.Group(), wire = piece('filler-rod'), copper = own(heated(new THREE.MeshPhysicalMaterial({ color: new THREE.Color(0.62, 0.29, 0.16), roughness: 0.34, metalness: 0.92 }), uniforms, { plain: true, soft: 0.7, shine: 0.9, sharp: 26 }));
  wire.traverse((o) => { if (o.isMesh) { o.material = copper; o.castShadow = false; } }); wire.scale.multiply(new V(0.62, 0.62, 1)); wire.position.z = 0.3; rod.add(wire);
  const drop = new THREE.Mesh(own(new THREE.SphereGeometry(0.8, 24, 16)), own(new THREE.MeshPhysicalMaterial({ color: 0xb9a99a, roughness: 0.16, metalness: 0.9, emissive: new THREE.Color(1, 0.36, 0.08), emissiveIntensity: 0 }))); drop.scale.set(1, 1, 1.25); rod.add(drop); rod.scale.setScalar(UNIT); rod.quaternion.copy(basis(new V(...HOLD.rod), new V(0, 1, 0)));

  // the arc: a bell of light between the tungsten and the pool, and a soft glow round it, both painted on small plates that face the camera
  const glow = own(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor, uniforms: { uOn: { value: 0 }, uTime: { value: 0 } }, // (a screen blend: light on light never burns out)
    vertexShader: 'varying vec2 vAt; void main() { vAt = position.xy; vec4 p = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); p.xy += position.xy * vec2(length(modelMatrix[0].xyz)); p.z += 0.35; gl_Position = projectionMatrix * p; }',
    fragmentShader: 'varying vec2 vAt; uniform float uOn, uTime; void main() { float r = length(vAt); float edge = smoothstep(1.0, 0.5, r), g = 0.95 * exp(-r * r * 420.0) + 0.34 * exp(-r * r * 70.0) + 0.26 * exp(-r * 5.2) * edge; vec2 s = abs(vAt); float star = 0.30 * edge * (exp(-s.y * 95.0 - s.x * 4.5) + exp(-s.x * 95.0 - s.y * 5.5)); gl_FragColor = vec4(mix(vec3(0.58, 0.84, 1.0), vec3(1.0), clamp(1.6 * g - 0.5, 0.0, 1.0)) * clamp(g + star, 0.0, 1.0) * uOn, 1.0); }' }));
  const halo = new THREE.Mesh(own(new THREE.PlaneGeometry(2, 2)), glow); halo.scale.setScalar(17 * UNIT); halo.renderOrder = 6; halo.frustumCulled = false;
  const flame = own(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor, uniforms: { uOn: { value: 0 }, uTip: { value: new V() }, uFoot: { value: new V() }, uLean: { value: 0 } },
    vertexShader: `uniform vec3 uTip, uFoot; varying vec2 vAt; void main() { vec4 a = viewMatrix * vec4(uTip, 1.0), b = viewMatrix * vec4(uFoot, 1.0); vec2 way = b.xy - a.xy; float len = max(length(way), 0.02); way /= len; vec2 side = vec2(-way.y, way.x); float s = position.y; vec4 p = mix(a, b, s); p.xy += side * position.x * ${(4.2 * UNIT).toFixed(3)}; p.z += 0.08; vAt = vec2(position.x * ${(4.2).toFixed(2)}, s); gl_Position = projectionMatrix * p; }`,
    fragmentShader: 'varying vec2 vAt; uniform float uOn, uLean; void main() { float s = vAt.y, wide = mix(0.42, 2.3, pow(clamp(s, 0.0, 1.0), 1.5)), x = (vAt.x - uLean * s) / wide, body = exp(-x * x * 1.6) * smoothstep(-0.10, 0.06, s) * smoothstep(1.16, 0.90, s), core = exp(-pow(vAt.x / mix(0.22, 0.8, s), 2.0)) * smoothstep(0.75, 0.0, s) * smoothstep(-0.1, 0.02, s); gl_FragColor = vec4((vec3(0.62, 0.88, 1.0) * body * 0.42 + vec3(1.0) * core * 0.85) * uOn, 1.0); }' }));
  const plume = new THREE.Mesh(own(new THREE.PlaneGeometry(2, 1.35, 1, 8).translate(0, 0.5, 0)), flame); plume.renderOrder = 5; plume.frustumCulled = false;

  // the smoke: a thin thread that rises from the pool, lit by the arc and gone a few centimetres up; behind the torch, never over the bead
  const smoke = own(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor, uniforms: { uOn: { value: 0 }, uTime: { value: 0 } },
    vertexShader: 'varying vec2 vAt; void main() { vAt = vec2(position.x, position.y + 0.5); vec4 p = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0), up = viewMatrix * vec4(0.0, 1.0, 0.0, 0.0); vec2 way = normalize(up.xy); p.xy += (way * vAt.y * 5.2 + vec2(way.y, -way.x) * position.x * 2.6); p.z += 0.5 + 4.2 * vAt.y; gl_Position = projectionMatrix * p; }',
    fragmentShader: `varying vec2 vAt; uniform float uOn, uTime; float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
void main() { float s = vAt.y, t = uTime, sway = (n(vec2(s * 4.2 - t * 0.55, 1.0)) - 0.5) * 0.80 * s + (n(vec2(s * 11.0 - t * 1.1, 5.0)) - 0.5) * 0.24 * s, x = vAt.x + 0.05 + 0.36 * s - sway, w = 0.014 + 0.055 * s, a = exp(-x * x / (w * w)) * (0.35 + 0.65 * n(vec2(x * 9.0 / (0.3 + s), s * 5.0 - t * 0.9))), y = vAt.x + 0.06 + 0.44 * s - sway * 1.5 - 0.14 * s * (n(vec2(s * 4.0 - t * 0.7, 9.0)) - 0.2), b = 0.6 * exp(-y * y / (w * w * 0.55));
  float g = (a + b) * smoothstep(0.5, 0.36, abs(vAt.x)) * smoothstep(0.0, 0.10, s) * pow(1.0 - s, 1.1) * (0.54 + 0.3 * exp(-s * 5.0)); gl_FragColor = vec4(vec3(0.70, 0.86, 1.0) * g * uOn, 1.0); }` }));
  const thread = new THREE.Mesh(own(new THREE.PlaneGeometry(1, 1)), smoke); thread.renderOrder = 4; thread.frustumCulled = false; thread.visible = false; group.add(thread); let puff = 0;

  // sparks: a handful, from a touch or a hole. Their ways are drawn from their numbers, so a stepped film shows the same ones.
  const MANY = 26, at = new Float32Array(MANY * 3), made = Array.from({ length: MANY }, (u, i) => { const r = (n) => { const s = Math.sin((i + 1) * n) * 43758.5453; return s - Math.floor(s); }; return { way: [(r(12.9) - 0.5) * 30, 14 + 26 * r(78.2), 4 + 26 * r(37.7)], life: 0.25 + 0.4 * r(9.1) }; });
  const dots = own(new THREE.BufferGeometry()); dots.setAttribute('position', new THREE.BufferAttribute(at, 3)); dots.setAttribute('life', new THREE.BufferAttribute(new Float32Array(made.map((m) => m.life)), 1));
  const sparkle = own(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uAge: { value: 9 }, uScale: { value: 1 } }, vertexShader: 'attribute float life; uniform float uAge, uScale; varying float vOn; void main() { vOn = clamp(1.0 - uAge / life, 0.0, 1.0); vec4 p = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * p; gl_PointSize = max(1.5, uScale * 0.075 / -p.z) * (0.4 + 0.6 * vOn); }', fragmentShader: 'varying float vOn; void main() { float r = length(gl_PointCoord - 0.5); if (vOn <= 0.0 || r > 0.5) discard; gl_FragColor = vec4(mix(vec3(1.0, 0.35, 0.05), vec3(1.0, 0.85, 0.55), vOn) * vOn * 1.4, 1.0); }' }));
  const sparks = new THREE.Points(dots, sparkle); sparks.frustumCulled = false; sparks.visible = false; const spark = { age: 9, from: [0, 0, 0] };
  group.add(torch, rod, plume, halo, sparks); for (const one of [halo, plume]) one.visible = false;

  return { group, torch, rod, drop, tungsten,
    spark(from) { spark.age = 0; spark.from = [...from]; },
    // tip: where the tungsten ends; foot: where the arc stands; on 0 to 1; warm: the tungsten's glow; dt seconds
    show({ tip, foot, on, warm, lean = 0, rodAt, melt, dt, scale, far = 0, bare = false, still = false }) {
      puff += ((on > 0.3 ? 1 : 0) - puff) * (1 - Math.exp(-dt * (on > 0.3 ? 1.6 : 2.6))); thread.visible = puff > 0.02 && far < 0.75; thread.position.fromArray(foot); thread.position.x -= 0.10; smoke.uniforms.uOn.value = puff * (still ? 0.6 : 1); if (!still) smoke.uniforms.uTime.value += dt; // (with less motion it stands)
      torch.visible = far < 0.75; rod.visible = torch.visible && !bare; // (bare: at the start screen the rod would lie across the title)
      torch.position.fromArray(tip); rod.position.fromArray(rodAt); hot.value = warm; drop.material.emissiveIntensity = 1.5 * melt; drop.visible = melt > 0.02; drop.scale.setScalar(0.5 + 0.65 * melt); drop.scale.z *= 1.25;
      halo.visible = plume.visible = on > 0.01; halo.position.fromArray(foot).lerp(torch.position, 0.35); glow.uniforms.uOn.value = on; flame.uniforms.uOn.value = on; flame.uniforms.uTip.value.fromArray(tip); flame.uniforms.uFoot.value.fromArray(foot); flame.uniforms.uLean.value = lean;
      spark.age += dt; sparks.visible = spark.age < 0.7; if (sparks.visible) { const t = spark.age; made.forEach(({ way }, i) => { at[3 * i] = spark.from[0] + way[0] * t * UNIT; at[3 * i + 1] = spark.from[1] + (way[1] * t - 45 * t * t) * UNIT; at[3 * i + 2] = spark.from[2] + way[2] * t * UNIT; }); dots.attributes.position.needsUpdate = true; sparkle.uniforms.uAge.value = t; sparkle.uniforms.uScale.value = scale; }
    } };
}
