// HOT SEAT: the plasma table. The slats, the hold-downs and the torch are the ones of the seat's own tour (plasma-cutter, assets/model-tour/seat-mk7-20261224); the raw sheet, the line, the cut and its sparks are made here.
import * as THREE from 'three';
import { triangles } from '../../seat-sheet-20261224.js';
import { K, FACE } from './seat-mesh.js';
import { CUT, wayOf, placeOn } from './seat-core.js';

const SLOTS = { 'Slats, burnt steel': ['#6b5f55', 0.45, 0.78], 'Table, grey paint': ['#565757', 0.05, 0.55], 'Pan, galvanised': ['#55585b', 0.35, 0.75], 'Hold-down, black oxide': ['#2b2b2d', 0.55, 0.42], 'Stud and nut, zinc': ['#a9acb0', 0.92, 0.34], 'Torch tip, copper': ['#c9713f', 0.95, 0.3], 'Torch cup, black': ['#1e1e20', 0, 0.46], 'Torch body, pale': ['#cfccc0', 0, 0.42], 'Torch rack, steel': ['#83868a', 0.9, 0.4], 'Torch lead, rubber': ['#232325', 0, 0.72] }; // (as the tour has them)
const HALF = [452, 550], TOP = FACE * K; // mm: the raw sheet, as in the tour
const OUT = '#include <tonemapping_fragment>\n#include <colorspace_fragment>';

/* ---------- sparks: short streaks that fly, fall and go out ---------- */
export function createSparks({ own, count = 120 }) {
  const at = new Float32Array(count * 12), glow = new Float32Array(count * 4), g = own(new THREE.BufferGeometry()), index = []; for (let i = 0; i < count; i++) index.push(4 * i, 4 * i + 1, 4 * i + 2, 4 * i, 4 * i + 2, 4 * i + 3);
  const P = new THREE.BufferAttribute(at, 3).setUsage(THREE.DynamicDrawUsage), G = new THREE.BufferAttribute(glow, 1).setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', P); g.setAttribute('aGlow', G); g.setIndex(index);
  const mesh = new THREE.Mesh(g, own(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, vertexShader: 'attribute float aGlow; varying float vGlow; void main() { vGlow = aGlow; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `varying float vGlow; void main() { gl_FragColor = vec4(mix(vec3(1.0, 0.30, 0.05), vec3(1.0, 0.86, 0.62), vGlow) * 5.0 * vGlow, 1.0);\n${OUT} }` })));
  mesh.frustumCulled = false; const all = Array.from({ length: count }, () => ({ life: 0, p: new THREE.Vector3(), v: new THREE.Vector3() })), side = new THREE.Vector3(), eye = new THREE.Vector3(), tail = new THREE.Vector3(); let next = 0, seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  return { mesh, clear() { for (const s of all) s.life = 0; },
    throw(p, n, speed = 6, up = 0.5, way = null) { for (let i = 0; i < n; i++) { const s = all[next = (next + 1) % count], a = rnd() * 6.283, r = 0.35 + 0.65 * rnd(); s.p.copy(p); s.v.set(Math.cos(a) * r, up * (0.3 + rnd()), Math.sin(a) * r).multiplyScalar(speed * (0.35 + 0.8 * rnd())); if (way) s.v.addScaledVector(way, speed * 0.7 * rnd()); s.life = s.long = 0.12 + 0.34 * rnd(); } },
    update(dt, camera, floor = -Infinity) { for (let i = 0; i < count; i++) { const s = all[i]; if (s.life > 0) { s.life -= dt; s.v.y -= 22 * dt; s.p.addScaledVector(s.v, dt); if (s.p.y < floor) { s.p.y = floor; s.v.y *= -0.35; } } const k = Math.max(0, s.life / (s.long || 1)); eye.subVectors(camera.position, s.p); side.crossVectors(s.v, eye).normalize().multiplyScalar(0.0011 * eye.length() * (k > 0 ? 1 : 0)); tail.copy(s.p).addScaledVector(s.v, -0.028); let j = 12 * i; for (const [q, w] of [[s.p, 1], [s.p, -1], [tail, -1], [tail, 1]]) { at[j++] = q.x + side.x * w; at[j++] = q.y + side.y * w; at[j++] = q.z + side.z * w; } glow[4 * i] = glow[4 * i + 1] = k; glow[4 * i + 2] = glow[4 * i + 3] = 0; } P.needsUpdate = G.needsUpdate = true; } };
}
// a plate of light that faces the camera
export function createFlare({ own, size = 1, color = [1, 0.93, 0.80], tight = 1 }) {
  const m = own(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: { uOn: { value: 0 }, uColor: { value: new THREE.Vector3(...color) } }, vertexShader: 'varying vec2 vAt; void main() { vAt = position.xy; vec4 p = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); p.xy += position.xy * length(modelMatrix[0].xyz); gl_Position = projectionMatrix * p; }', fragmentShader: `varying vec2 vAt; uniform float uOn; uniform vec3 uColor; void main() { float r = length(vAt), e = max(0.0, 1.0 - r); float g = e * e * (0.22 + ${(1.8 * tight).toFixed(2)} * exp(-r * r * 26.0)) + 7.0 * exp(-r * r * 240.0); gl_FragColor = vec4(uColor * g * uOn, 1.0);\n${OUT} }` }));
  const mesh = new THREE.Mesh(own(new THREE.PlaneGeometry(2, 2)), m); mesh.scale.setScalar(size); mesh.renderOrder = 8; mesh.frustumCulled = false; return { mesh, set on(v) { m.uniforms.uOn.value = v; mesh.visible = v > 0.002; } };
}

export function createTable({ own, file, metals, accent }) {
  const group = new THREE.Group(), flat = new THREE.Group(), mm = new THREE.Group(), made = new Map(); flat.rotation.x = -Math.PI / 2; group.add(flat); mm.scale.setScalar(K); mm.position.z = -TOP; flat.add(mm);
  const wear = (node) => { node.traverse((o) => { if (!o.isMesh) return; const name = o.material.name, [color, metalness, roughness] = SLOTS[name] || ['#777777', 0.5, 0.5]; if (!made.has(name)) made.set(name, own(new THREE.MeshStandardMaterial({ name, color, metalness, roughness }))); o.material = made.get(name); o.castShadow = false; o.receiveShadow = true; }); return node; };
  const take = (name) => { const node = file.node(name); node.removeFromParent(); node.position.set(0, 0, 0); node.quaternion.identity(); node.scale.setScalar(1); return wear(node); }, table = take('plasma-table'), holds = take('plasma-holds'), torch = new THREE.Group(); mm.add(table, holds); holds.position.z = 0;
  // (the torch stands between the eye and the line: above its cup it goes over into thin air)
  const thin = (m) => { m.transparent = true; m.onBeforeCompile = (shader) => { shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying float vHigh;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHigh = (modelMatrix * vec4(position, 1.0)).y;'); shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vHigh;').replace('#include <opaque_fragment>', 'diffuseColor.a *= 1.0 - 0.86 * smoothstep(0.32, 1.05, vHigh);\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'seat-thin'; };
  const body = take('plasma-torch'); torch.add(body); torch.scale.setScalar(K); flat.add(torch); body.traverse((o) => { if (!o.isMesh) return; if (o.material.name === 'Torch rack, steel') o.visible = false; thin(o.material); o.renderOrder = 5; });
  // the light of the cut
  const flare = createFlare({ own, size: 0.85 }), arc = new THREE.PointLight(0xffe6c4, 0, 12, 1.5); flat.add(flare.mesh, arc); const sparks = createSparks({ own }); group.add(sparks.mesh);

  /* ---------- the line that is to be cut, and the lane beside it ---------- */
  const U = { uAt: { value: 0 }, uTime: { value: 0 }, uAccent: { value: new THREE.Color(accent) }, uNear: { value: CUT.near }, uShow: { value: 1 } };
  const lineMaterial = own(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: U, vertexShader: 'attribute vec2 aAt; varying vec2 vAt; void main() { vAt = aAt; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vAt; uniform float uAt, uNear, uShow; uniform vec3 uAccent; float band(float d, float w) { float f = fwidth(vAt.x) * 0.9; return 1.0 - smoothstep(w - f, w + f, abs(d)); }
	void main() { float ahead = vAt.y - uAt, live = step(0.0, ahead), core = band(vAt.x, 1.0), lane = band(vAt.x, uNear), rim = lane - band(vAt.x, uNear - 0.7), near = 1.0 - smoothstep(90.0, 420.0, ahead); float a = (core * 0.98 + (0.24 * lane + 0.55 * rim) * (0.25 + 0.75 * near)) * live * uShow; if (a < 0.004) discard; gl_FragColor = vec4(uAccent * (0.9 + 0.9 * core), min(a, 1.0));\n${OUT} }` }));
  /* ---------- the slot behind the torch: dark, hot where it is young ---------- */
  const slotMaterial = own(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: U, vertexShader: 'attribute vec4 aCut; varying vec4 vCut; void main() { vCut = aCut; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec4 vCut; uniform float uTime; float band(float d, float w) { float f = fwidth(vCut.x) * 0.9; return 1.0 - smoothstep(w - f, w + f, abs(d)); }
	void main() { float what = vCut.z, age = max(0.0, uTime - vCut.y), wide = what > 2.5 && what < 3.5 ? 0.45 : what > 1.5 && what < 2.5 ? 2.5 + 0.5 * sin(vCut.w * 1.7) + 0.35 * sin(vCut.w * 4.1) : 1.15; float slot = band(vCut.x, wide), hot = exp(-age * 1.9), halo = exp(-vCut.x * vCut.x / (6.0 + 26.0 * wide * wide * 0.16));
	vec3 c = mix(vec3(0.012), vec3(4.6, 1.35, 0.22) * hot * hot + vec3(1.5, 0.22, 0.02) * hot, smoothstep(0.02, 0.4, hot)); float a = slot * (what > 2.5 && what < 3.5 ? 0.55 : 1.0) + (1.0 - slot) * halo * (0.75 * hot * hot + (what > 1.5 && what < 2.5 ? 0.34 : 0.10)); vec3 side = mix(vec3(0.05, 0.045, 0.04), vec3(2.2, 0.5, 0.06), hot * hot); gl_FragColor = vec4(mix(side, c, slot), min(a, 1.0));\n${OUT} }` }));
  const raw = new THREE.Mesh(new THREE.BufferGeometry(), metals.face), line = new THREE.Mesh(new THREE.BufferGeometry(), lineMaterial), slot = new THREE.Mesh(new THREE.BufferGeometry(), slotMaterial); raw.receiveShadow = true; for (const m of [line, slot]) { m.frustumCulled = false; m.renderOrder = 2; } slot.renderOrder = 3; flat.add(raw, line, slot);
  const kept = new Map(); let part = null, way = null, written = 0, lit = 0, clock = 0; const spot = new THREE.Vector3();
  function lay(next) { // another part's line on another sheet
    part = next; way = wayOf(part); written = 0; clock = 0; if (!kept.has(part.key)) {
      const ring = part.outline, us = ring.map((p) => p[0]), vs = ring.map((p) => p[1]), mid = [(Math.min(...us) + Math.max(...us)) / 2, (Math.min(...vs) + Math.max(...vs)) / 2], box = [[mid[0] - HALF[0], mid[1] - HALF[1]], [mid[0] + HALF[0], mid[1] - HALF[1]], [mid[0] + HALF[0], mid[1] + HALF[1]], [mid[0] - HALF[0], mid[1] + HALF[1]]];
      const { points, triangles: list } = triangles(box, [[...ring].reverse()]), g = own(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(points.flatMap(([u, v]) => [u * K, v * K, TOP]), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(points.flatMap(() => [0, 0, 1]), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(points.flat(), 2)); g.setIndex(list.flat());
      const l = own(new THREE.BufferGeometry()), pos = [], at = [], ix = [], W = 7; for (let i = 0; i <= way.count; i++) { const s = Math.min(way.total - 0.01, i * way.step); for (const d of [-W, W]) { const p = placeOn(way, s, d); pos.push(p.x * K, p.y * K, TOP + 0.002); at.push(d, i * way.step); } if (i) ix.push(2 * i - 2, 2 * i - 1, 2 * i + 1, 2 * i - 2, 2 * i + 1, 2 * i); } l.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); l.setAttribute('aAt', new THREE.Float32BufferAttribute(at, 2)); l.setIndex(ix);
      const n = Math.ceil(way.total / 3) + 40, c = own(new THREE.BufferGeometry()), jx = []; for (let i = 1; i < n; i++) jx.push(2 * i - 2, 2 * i - 1, 2 * i + 1, 2 * i - 2, 2 * i + 1, 2 * i); for (const [name, size] of [['position', 3], ['aCut', 4]]) c.setAttribute(name, new THREE.BufferAttribute(new Float32Array(2 * n * size), size).setUsage(THREE.DynamicDrawUsage)); c.setIndex(jx);
      kept.set(part.key, { raw: g, line: l, slot: c, mid, most: n });
    }
    const one = kept.get(part.key); raw.geometry = one.raw; line.geometry = one.line; slot.geometry = one.slot; mm.position.x = one.mid[0] * K; mm.position.y = one.mid[1] * K; mm.position.z = -TOP; slot.geometry.setDrawRange(0, 0);
  }
  return { arc, group, flat, lay, sparks, get lit() { return lit; }, torch,
    // where the torch is, in the game's units: { x, y, z, heading }
    at(run) { const p = placeOn(way, run.s, run.d); spot.set(p.x * K, TOP, -p.y * K); return { at: spot, heading: p.heading }; },
    draw(run, { dt, time, on, camera, still = false, gone = false }) {
      clock += dt; U.uTime.value = clock; U.uAt.value = run.s; U.uShow.value = gone ? 0 : 1; line.visible = !gone;
      const { path } = run, { position, aCut } = slot.geometry.attributes, most = kept.get(part.key).most; if (path.length < written) written = path.length; // (it went back: what is cut again is written again)
      for (; written < Math.min(most - 1, path.length); written++) { const [s, d, what] = path[written]; for (let e = 0; e < 2; e++) { const p = placeOn(way, Math.min(s, way.total - 0.01), d + (e ? 5 : -5)), i = 2 * written + e; position.setXYZ(i, p.x * K, p.y * K, TOP + 0.003); aCut.setXYZW(i, e ? 5 : -5, clock, what, s); } position.needsUpdate = aCut.needsUpdate = true; }
      const tip = placeOn(way, run.s, run.d); if (written) { for (let e = 0; e < 2; e++) { const q = placeOn(way, run.s, run.d + (e ? 5 : -5)), i = 2 * written + e; position.setXYZ(i, q.x * K, q.y * K, TOP + 0.003); aCut.setXYZW(i, e ? 5 : -5, clock, run.what || 1, run.s); } position.needsUpdate = aCut.needsUpdate = true; } slot.geometry.setDrawRange(0, Math.max(0, written) * 6);
      const burns = on && run.on && !run.lost; lit += ((burns ? 1 : 0) - lit) * (1 - Math.exp(-dt * 30)); const thin = run.what === 3 ? 0.45 : 1, flick = still ? 1 : 0.86 + 0.14 * Math.sin(time * 91) * Math.sin(time * 57 + 1);
      torch.position.set(tip.x * K, tip.y * K, TOP + (burns ? 0.026 : 0.10)); torch.visible = !gone; flare.mesh.position.set(tip.x * K, tip.y * K, TOP + 0.02); flare.on = lit * flick * thin; arc.position.set(tip.x * K, tip.y * K, TOP + 0.35); arc.intensity = 26 * lit * flick * thin;
      if (burns && !still && dt > 0) { spot.set(tip.x * K, TOP + 0.02, -tip.y * K); const back = new THREE.Vector3(-Math.cos(tip.heading), 0.2, Math.sin(tip.heading)); sparks.throw(spot, run.what === 3 ? 6 : run.what === 2 ? 3 : 2, run.what === 3 ? 7 : 4.5, 0.5, back); } sparks.update(dt, camera, TOP);
    } };
}
