// The field of LAST CONE STANDING: a floor of foam tiles in a frame with clear walls, 16 poles, the stacks and the slides on which cones are handed in, the marks of light that say whose pole and whose line it is, and all the cones.
// It stands as a machine in the arcade's own hall (light-hall.js). Everything here is this game's own; the cone is the project page's, the visitor's side has its red.
import * as THREE from 'three';
import { bodies, bodyMaterial } from './line-track.js';
import { floorTouch } from './light-touch.js';
import { CORNER, FOOT, HALF, LINES, NEST, PITCH, POLES, ROD, SOURCES } from './ftc-field.js';
import { G_FALL } from './ftc-core.js';

const PI = Math.PI, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), soft = (x) => { const t = clamp(x); return t * t * (3 - 2 * t); };
export const SIDE = [new THREE.Color(0.86, 0.030, 0.020), new THREE.Color(0.0, 0.25, 0.92)]; // light and paint of the two sides
const PAINT = { white: [0.76, 0.77, 0.78], alloy: [0.52, 0.54, 0.57], dark: [0.022, 0.024, 0.030], graphite: [0.06, 0.066, 0.078], yellow: [0.95, 0.50, 0.0], steel: [0.60, 0.61, 0.63] };
const MAX = 96;

export function buildArena({ own, renderer, mat, mirror, cone, lowTier }) {
  const root = new THREE.Group(), body = own(bodyMaterial({ envMap: mirror ?? null })), add = (geometry, material, { cast = false, receive = true, at = null, order = 0 } = {}) => { const mesh = new THREE.Mesh(own(geometry), material); own(material); mesh.castShadow = cast; mesh.receiveShadow = receive; mesh.renderOrder = order; if (at) mesh.position.set(...at); root.add(mesh); return mesh; };
  // ---- the machine round the field ----
  const W = 2 * HALF, frame = 0.14, out = W + 2 * frame, parts = [];
  parts.push({ size: [out, 0.12, out], bevel: 0.03, at: [0, -0.067, 0], color: PAINT.graphite, rough: 0.5 }, { size: [out - 0.10, 0.75, out - 0.10], bevel: 0.05, at: [0, -0.50, 0], color: PAINT.white, rough: 0.28 }, ...[1, -1].map((s) => ({ size: [out - 0.085, 0.10, (out - 0.085) / 2 - 0.004], bevel: 0.012, at: [0, -0.24, s * (out - 0.085) / 4], color: s > 0 ? [0.66, 0.012, 0.014] : [0.0, 0.11, 0.60], rough: 0.3 })));
  for (const s of [-1, 1]) { parts.push({ size: [out, 0.05, frame - 0.02], bevel: 0.014, at: [0, 0.018, s * (HALF + frame / 2)], color: PAINT.white, rough: 0.3 }, { size: [frame - 0.02, 0.05, W], bevel: 0.014, at: [s * (HALF + frame / 2), 0.018, 0], color: PAINT.white, rough: 0.3 }); }
  // the walls: clear panels between posts, a rail above and below
  const HIGH = 0.31, posts = [-HALF - 0.012, -HALF / 3, HALF / 3, HALF + 0.012];
  for (const s of [-1, 1]) { const d = s * (HALF + 0.012);
    for (const p of posts) { parts.push({ size: [0.026, HIGH, 0.026], bevel: 0.004, at: [p, HIGH / 2, d], color: PAINT.alloy, rough: 0.34, metal: 1 }); if (Math.abs(p) < HALF) parts.push({ size: [0.026, HIGH, 0.026], bevel: 0.004, at: [d, HIGH / 2, p], color: PAINT.alloy, rough: 0.34, metal: 1 }); }
    for (const y of [0.012, HIGH]) parts.push({ size: [W + 0.05, 0.022, 0.030], bevel: 0.004, at: [0, y, d], color: PAINT.alloy, rough: 0.34, metal: 1 }, { size: [0.030, 0.022, W + 0.05], bevel: 0.004, at: [d, y, 0], color: PAINT.alloy, rough: 0.34, metal: 1 }); }
  // ---- where cones wait ----
  for (const s of SOURCES) {
    const x = s.x, z = -s.y, c = SIDE[s.side], tone = [c.r * 0.8, c.g * 0.8, c.b * 0.8]; if (s.kind === 'chute') { const dir = -s.out[1], a = 0.62; // a slide from outside over the wall down to the floor
      const len = 0.52, mid = [x, 0.245, z + -s.out[1] * 0 + (s.out[1] < 0 ? 1 : -1) * 0.255]; void dir; const lean = (s.out[1] < 0 ? 1 : -1) * a; parts.push({ size: [0.135, 0.008, len], bevel: 0.002, at: mid, turn: [lean * -1, 0, 0], color: PAINT.white, rough: 0.26 }); for (const e of [-1, 1]) parts.push({ size: [0.008, 0.05, len], bevel: 0.002, at: [mid[0] + e * 0.068, mid[1] + 0.02, mid[2]], turn: [lean * -1, 0, 0], color: tone, rough: 0.32 }); }
    else parts.push({ tube: [0.070, 0.006], at: [x, 0.003, z], color: s.kind === 'last' ? PAINT.white : tone, rough: 0.4 });
  }
  const steady = add(bodies(parts), body, { cast: true });
  // ---- the poles: foot, rod, cap ----
  const poles = add(bodies(POLES.flatMap((p) => [{ tube: [0.052, 0.012], at: [p.x, 0.006, -p.y], color: PAINT.graphite, rough: 0.5 }, { tube: [0.024, 0.022], at: [p.x, 0.02, -p.y], color: PAINT.graphite, rough: 0.5 }, { tube: [ROD * 0.72, p.h - 0.03], at: [p.x, (p.h - 0.03) / 2, -p.y], color: PAINT.steel, rough: 0.28, metal: 1 }, { geometry: new THREE.CapsuleGeometry(ROD * 0.9, 0.028, 4, 14), at: [p.x, p.h - 0.026, -p.y], color: PAINT.yellow, rough: 0.35 }])), body, { cast: true });
  const glass = own(new THREE.MeshPhysicalMaterial({ color: 0xcfe2ee, transparent: true, opacity: 0.10, roughness: 0.05, metalness: 0, envMap: mirror ?? null, envMapIntensity: 0.5, depthWrite: false, side: THREE.DoubleSide })), panes = [];
  for (const s of [-1, 1]) for (const across of [0, 1]) { const g = new THREE.PlaneGeometry(W, HIGH - 0.03); if (across) g.rotateY(PI / 2); g.translate(across ? s * (HALF + 0.012) : 0, HIGH / 2, across ? 0 : s * (HALF + 0.012)); panes.push(g); }
  for (const g of panes) add(g, glass, { receive: false, order: 5 });
  // ---- the floor: 6 by 6 tiles, the two sides' corners, a light under the touch of everything that stands ----
  const touch = floorTouch({ renderer, own, box: [-HALF, -HALF, HALF, HALF], y: 0, reach: 0.11, tall: 0.4, things: [steady, poles], size: lowTier ? 512 : 1024, dark: 0.85 });
  const floor = own(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78, metalness: 0, envMapIntensity: 0.55 }));
  floor.onBeforeCompile = (shader) => { shader.vertexShader = `varying vec2 vAt;\n${shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvAt = position.xz;')}`;
    shader.fragmentShader = `varying vec2 vAt; float ftcSeam = 0.0;\n${shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
	{ vec2 p = vAt, px = fwidth(p), t = p / ${(W / 6).toFixed(5)} + 3.0; // the teeth with which the tiles hold each other
		vec2 tooth = 0.0075 * (smoothstep(-0.35, 0.35, sin(p.yx * 78.0)) * 2.0 - 1.0), f = abs(fract((p + tooth) / ${(W / 6).toFixed(5)} + 0.5) - 0.5) * ${(W / 6).toFixed(5)}; vec2 line = 1.0 - smoothstep(vec2(0.0008), vec2(0.0022) + px, f); ftcSeam = max(line.x, line.y) * clamp(1.0 - 90.0 * max(px.x, px.y) * 0.5, 0.25, 1.0); if (abs(p.x) > ${(HALF - 0.02).toFixed(3)} || abs(p.y) > ${(HALF - 0.02).toFixed(3)}) ftcSeam = 0.0;
		float which = mod(floor(t.x) + floor(t.y), 2.0); vec3 grey = mix(vec3(0.098, 0.106, 0.121), vec3(0.150, 0.160, 0.178), which);
		// the corners to park in, a band before each side's own wall
		vec2 a = abs(p) - ${CORNER.toFixed(3)} + 0.26; float side = step(p.y, 0.0), edge = min(a.x, a.y), w = max(px.x, px.y); vec3 team = mix(vec3(0.52, 0.018, 0.014), vec3(0.0, 0.13, 0.58), side);
		float inside = smoothstep(-w, w, edge), rim = smoothstep(-w, w, edge) * (1.0 - smoothstep(0.024 - w, 0.024 + w, edge)); float stripes = smoothstep(-0.08, 0.08, sin((p.x * sign(p.x) + p.y * sign(p.y)) * 46.0)); grey = mix(grey, team * mix(0.42, 0.86, stripes), inside * 0.90); grey = mix(grey, team * 1.25, rim);
		diffuseColor.rgb = grey * (1.0 - 0.62 * ftcSeam); }`)}`; }; floor.customProgramCacheKey = () => 'ftc-floor';
  mat.dress(floor, { plane: 'top', share: 0, bump: 0.9, size: 1.1, broad: 0.05, keepRough: true, far: 14 }); touch.wear(floor, { sun: 0.3 }); touch.wear(body, { sun: 0.25 });
  const ground = add(new THREE.PlaneGeometry(W, W).rotateX(-PI / 2), floor);

  // the stage round the machine: a mat in the two sides' colours with a white line round it, then the hall's floor, dark and polished; it passes into the picture of the hall far out
  const wide = own(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.34, metalness: 0, transparent: true, envMapIntensity: 0.55 })); wide.onBeforeCompile = (shader) => { shader.vertexShader = `varying vec2 vOut;\n${shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvOut = position.xz;')}`; shader.fragmentShader = `varying vec2 vOut; float ftcMat = 0.0;\n${shader.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n\troughnessFactor = mix(roughnessFactor, 0.62, ftcMat);').replace('#include <color_fragment>', `#include <color_fragment>
	{ float r = length(vOut), px = max(fwidth(vOut.x), fwidth(vOut.y)) * 1.2; vec2 b = abs(vOut) - ${(out / 2 - 0.05).toFixed(3)}; float near = length(max(b, 0.0)); vec3 ground = vec3(0.030, 0.037, 0.050), red = vec3(0.40, 0.006, 0.006), blue = vec3(0.0, 0.060, 0.40);
		float slope = vOut.y + 0.42 * abs(vOut.x) - 0.95, side = smoothstep(-px, px, slope); vec3 team = mix(blue, red, side); float bars = smoothstep(0.17 - px, 0.17 + px, abs(slope)), white = 1.0 - smoothstep(0.055 - px, 0.055 + px, abs(slope)); team = mix(mix(ground, vec3(0.62), white), team, bars);
		ftcMat = 1.0 - smoothstep(1.02 - px, 1.02 + px, near); float line = smoothstep(1.02 - px, 1.02 + px, near) * (1.0 - smoothstep(1.075 - px, 1.075 + px, near)); vec3 c = mix(ground, team, ftcMat); c = mix(c, vec3(0.62), line); diffuseColor.rgb = c * mix(0.30, 1.0, 1.0 - exp(-near * 5.0)); diffuseColor.a = 1.0 - smoothstep(3.8, 7.2, r); }`)}`; }; wide.customProgramCacheKey = () => 'ftc-hall-floor-2';
  add(new THREE.CircleGeometry(7.4, 48).rotateX(-PI / 2), wide, { at: [0, -0.875, 0], order: 1 });

  // ---- marks of light: whose pole, which lines, under the robots, where the cone goes ----
  const lit = (instances, geometry, fragment, order) => { const g = own(new THREE.InstancedBufferGeometry()); g.index = geometry.index; for (const k of ['position', 'uv']) g.setAttribute(k, geometry.attributes[k]); g.instanceCount = instances; const place = new THREE.InstancedBufferAttribute(new Float32Array(4 * instances), 4), tint = new THREE.InstancedBufferAttribute(new Float32Array(4 * instances), 4), more = new THREE.InstancedBufferAttribute(new Float32Array(4 * instances), 4); for (const a of [place, tint, more]) a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('place', place); g.setAttribute('tint', tint); g.setAttribute('more', more);
    const m = own(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: true, uniforms: { uTime: { value: 0 } }, vertexShader: 'attribute vec4 place, tint, more; varying vec4 vTint, vMore; varying vec2 vUv; void main() { vUv = uv; vTint = tint; vMore = more; float c = cos(place.w), s = sin(place.w); vec3 p = position * vec3(more.x, 1.0, more.y); p = vec3(c * p.x + s * p.z, p.y, -s * p.x + c * p.z) + place.xyz; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }',
      fragmentShader: `uniform float uTime; varying vec4 vTint, vMore; varying vec2 vUv; void main() { vec2 q = (vUv - 0.5) * vMore.xy; float px = max(fwidth(q.x), fwidth(q.y)), a = 0.0; ${fragment} a *= vTint.a; if (a < 0.004) discard; gl_FragColor = vec4(vTint.rgb, a);\n\t#include <tonemapping_fragment>\n\t#include <colorspace_fragment>\n}` })), mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = order; root.add(mesh);
    return { mesh, material: m, set(i, x, y, z, turn, wide, deep, color, alpha, c = 0, d = 0) { place.setXYZW(i, x, y, z, turn); tint.setXYZW(i, color.r, color.g, color.b, alpha); more.setXYZW(i, wide, deep, c, d); }, sent() { place.needsUpdate = tint.needsUpdate = more.needsUpdate = true; } }; };
  const flat = new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), white = new THREE.Color(1, 1, 1), green = new THREE.Color(0.02, 0.85, 0.22), amber = new THREE.Color(1, 0.55, 0.02), tone = new THREE.Color();
  // rings: more.z the middle of the line, more.w its half width; teeth when more.w < 0
  const rings = lit(16 + 6, flat, 'float r = length(q), t = abs(vMore.w); a = 1.0 - smoothstep(t - px, t + px, abs(r - vMore.z)); if (vMore.w < 0.0) a *= smoothstep(-0.15, 0.15, sin(atan(q.y, q.x) * 6.0 + uTime * 2.4)); a += 0.22 * exp(-abs(r - vMore.z) * 26.0) * (1.0 - smoothstep(0.40, 0.5, max(abs(vUv.x - 0.5), abs(vUv.y - 0.5))));', 3);
  const lines = lit(LINES.length, flat, 'float e = abs(q.y) / (vMore.y * 0.5), run = fract((vUv.x * vMore.x) * 1.6 - uTime * 0.55); a = (1.0 - smoothstep(0.30, 0.42, e)) * (0.66 + 0.34 * smoothstep(0.55, 1.0, run)) + 0.30 * (1.0 - e) * (1.0 - e); a *= smoothstep(0.0, 0.03, vUv.x) * smoothstep(0.0, 0.03, 1.0 - vUv.x);', 2);
  const under = lit(4 + 1, flat, 'vec2 h = vMore.xy * 0.5 - 0.055; vec2 e = abs(q) - h + 0.05; float d = length(max(e, 0.0)) + min(max(e.x, e.y), 0.0) - 0.05; a = (1.0 - smoothstep(vMore.z - px, vMore.z + px, abs(d))) + 0.35 * exp(-abs(d) * 34.0) * step(d, 0.055);', 2);
  const beams = lit(16, new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), 'float e = abs(vUv.x - 0.5) * 2.0; a = (exp(-e * 7.0) + 0.35 * exp(-e * 2.6)) * (1.0 - smoothstep(0.75, 1.0, e)) * pow(1.0 - vUv.y, 1.4);', 4); // (a pole that has just changed hands)
  // ---- the cones ----
  const paint = own(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: cone.color[3], metalness: 0, envMapIntensity: 0.9 })), cones = own(new THREE.InstancedMesh(cone.geometry, paint, MAX)), RED = new THREE.Color().setRGB(cone.color[0], cone.color[1], cone.color[2]), BLUE = new THREE.Color(0.0, 0.10, 0.62), LAST = new THREE.Color(0.80, 0.81, 0.82); cones.castShadow = cones.receiveShadow = true; cones.frustumCulled = false; cones.instanceMatrix.setUsage(THREE.DynamicDrawUsage); cones.setColorAt(0, RED); cones.instanceColor.setUsage(THREE.DynamicDrawUsage); root.add(cones);
  const m4 = new THREE.Matrix4(), base = new THREE.Matrix4().makeRotationX(-PI / 2).multiply(new THREE.Matrix4().makeScale(0.001, 0.001, 0.001)).multiply(new THREE.Matrix4().makeTranslation(0, 0, 100)), q = new THREE.Quaternion(), e3 = new THREE.Euler(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1); let n = 0;
  const color = (side, last) => (last ? LAST : side ? BLUE : RED), put = (x, y, h, tint, tx = 0, tz = 0, spin = 0) => { if (n >= MAX) return; cones.setMatrixAt(n, m4.compose(v.set(x, h, -y), q.setFromEuler(e3.set(tx, spin, tz, 'YXZ')), one).multiply(base)); cones.setColorAt(n++, tint); };
  const handed = SOURCES.map(() => 9), popped = POLES.map(() => 9), linked = LINES.map(() => 0), seen = LINES.map(() => 0);

  return {
    root, cones, floor, ground, glass, still: [steady, poles], CONE: { RED, BLUE, LAST },
    event(one) { if (one.type === 'hand') handed[one.i] = 0; if (one.type === 'placed') popped[one.pole] = 0; },
    clear() { handed.fill(9); popped.fill(9); linked.fill(0); },
    // robots: [{ cone: Matrix4, holds, x, y, a }], aim: { pole, fit: 0..1, good }
    draw(state, robots, dt, time, aim) {
      n = 0; rings.material.uniforms.uTime.value = lines.material.uniforms.uTime.value = under.material.uniforms.uTime.value = time;
      SOURCES.forEach((s, i) => { handed[i] += dt; const { count } = state.sources[i]; if (s.kind === 'chute') { if (count) { const t = soft(handed[i] / 0.34), back = (1 - t) * 0.42, up = back * 0.66; put(s.x + s.out[0] * back, s.y + s.out[1] * back, up, color(s.side), (s.out[1] < 0 ? 1 : -1) * 0.55 * (1 - t) * clamp(back * 12)); } } else for (let k = 0; k < count; k++) put(s.x, s.y, 0.006 + k * NEST, color(s.side, s.kind === 'last')); });
      state.poles.forEach((p, i) => p.stack.forEach((c, k) => { if (state.falls.some((f) => f.pole === i && f.counted && f.n === k)) return; put(POLES[i].x, POLES[i].y, FOOT + k * NEST, color(c.side, c.white), 0, 0, i + k); }));
      for (const f of state.falls) { const t = Math.min(f.t, f.hit), k = f.pole >= 0 ? soft((f.t - 0.5 * f.hit) / (0.5 * f.hit + 0.05)) : 0, drop = 0.5 * G_FALL * (f.pole >= 0 ? 0.75 : 1) * f.t * f.t; put(f.x + f.vx * t - k * f.ex, f.y + f.vy * t - k * f.ey, Math.max(f.rest, f.z - drop), color(f.side, f.white), f.ey * 3 * (1 - k), f.ex * 3 * (1 - k)); }
      for (const c of state.loose) { const speed = Math.hypot(c.vx, c.vy), tip = c.z > 0 ? Math.sin(c.age * 11 + c.spin) * 0.9 : 0.5 * Math.exp(-c.age * 2) * Math.sin(c.age * 13); put(c.x, c.y, c.z, color(c.side, c.white), tip * 0.8, tip * 0.5 + 0.04 * speed, c.spin); }
      robots.forEach((r) => { if (r.holds && n < MAX) { cones.setMatrixAt(n, r.cone); cones.setColorAt(n++, color(r.side, r.white)); } });
      cones.count = n; cones.instanceMatrix.needsUpdate = cones.instanceColor.needsUpdate = true;
      // the marks
      POLES.forEach((p, i) => { popped[i] += dt; const have = state.poles[i], pop = Math.exp(-popped[i] * 5), mine = have.owner >= 0; rings.set(i, p.x, 0.0035, -p.y, 0, 0.42 + 0.2 * pop, 0.42 + 0.2 * pop, mine ? tone.copy(SIDE[have.owner]).lerp(white, 0.7 * pop) : white, mine ? 1 : 0.16, 0.088 + 0.05 * pop, have.locked ? 0.018 : mine ? 0.011 : 0.004); beams.set(i, p.x, 0.004, -p.y, 0, 0.30, 1, mine ? SIDE[have.owner] : white, mine ? 0.85 * Math.exp(-popped[i] * 3.2) : 0); });
      LINES.forEach((l, i) => { const side = [0, 1].find((k) => state.lines[k].includes(i)); if (side !== undefined) seen[i] = side; linked[i] += ((side !== undefined ? 1 : 0) - linked[i]) * (1 - Math.exp(-dt * 7)); const a = POLES[l[0]], b = POLES[l[2]], dx = b.x - a.x, dy = b.y - a.y, long = Math.hypot(dx, dy); lines.set(i, (a.x + b.x) / 2, 0.0022, -(a.y + b.y) / 2, Math.atan2(dy, dx), long * linked[i], 0.085, SIDE[seen[i]], 0.95 * linked[i]); });
      robots.forEach((r, i) => under.set(i, r.x + 0.023 * Math.cos(r.a), 0.0028, -(r.y + 0.023 * Math.sin(r.a)), r.a, 0.72, 0.68, i ? SIDE[r.side] : white, r.out ? 0 : i ? 0.75 : 0.95, i ? 0.006 : 0.009));
      const p = aim && aim.pole >= 0 ? POLES[aim.pole] : null; tone.copy(aim?.good ? green : aim?.near ? amber : white);
      rings.set(16, p?.x ?? 0, 0.0045, p ? -p.y : 0, 0, 0.62, 0.62, tone, p ? 1 : 0, aim?.good ? 0.155 : 0.17 + 0.012 * Math.sin(time * 6), aim?.good ? 0.014 : -0.010); rings.set(17, p?.x ?? 0, (p?.h ?? 0) + 0.02, p ? -p.y : 0, 0, 0.3, 0.3, tone, p ? 0.9 : 0, 0.062, 0.005);
      const s = aim?.source; rings.set(18, s?.x ?? 0, 0.0045, s ? -s.y : 0, 0, 0.5, 0.5, tone.copy(aim?.close ? green : white), s ? 1 : 0, 0.105, aim?.close ? 0.011 : -0.009);
      const land = aim?.land; rings.set(19, land?.x ?? 0, 0.0052, land ? -land.y : 0, 0, 0.2, 0.2, tone.copy(aim?.good ? green : amber), land ? 0.95 : 0, 0.02, 0.02); for (const k of [20, 21]) rings.set(k, 0, 0, 0, 0, 0.1, 0.1, white, 0);
      const park = aim?.park; under.set(4, park?.x ?? 0, 0.003, park ? -park.y : 0, 0, 0.56, 0.56, tone.copy(green), park ? 0.5 + 0.4 * Math.sin(time * 7) : 0, 0.012); for (const one of [rings, lines, under, beams]) one.sent();
    },
  };
}
