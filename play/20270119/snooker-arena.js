// Pool Sniper, the snooker table: the theatre round it. One table in the middle of a small dark house, steep rows of seats close round three sides, a low wall, the two players' chairs with a small table,
// a curtain where they come in, plain score displays. Our own model of such a place: no name, no sign, nobody in particular. Metres, three.js axes (the baulk end at -x, the black at +x).
// The light: only the lamp over the table. What reaches the house is worked out from its rectangle and from the light the cloth throws back, so the first rows show and the others sink into the dark.
// How it is drawn: while one plays, the house behind the table is drawn first, smaller, out of focus as a lens would have it, and the table stands sharp before it (render). For the wide view all is drawn at once.
import * as THREE from 'three';
import { LAMP, lampColor, lampUniforms, lit, PANEL_LIGHT } from './snooker-light.js';
import { COLORS, GROUND, merged, swept, turned } from './snooker-table.js';
import { pose, stand } from './pool-view.js';

const HOME = new URL('../../assets/play/20270131/snooker/', import.meta.url).href, TAU = Math.PI * 2, RAD = Math.PI / 180, f = (v) => Number(v).toFixed(5), vec = (c) => `vec3(${c.map(f).join(', ')})`, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), soft = (a, b, v) => { const u = clamp((v - a) / (b - a)); return u * u * (3 - 2 * u); };
const dice = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/* ---------- the plan of the house ---------- */
export const PLAN = Object.freeze({ open: -4.6, set: -6.0, side: 3.5, end: 4.2, corner: 1.6, wall: 0.80, first: 0.20, rows: 10, tread: 0.82, rise: 0.38, step0: 0.18, seat: 0.54, aisle: 0.95, roof: 7.2 });
const P = PLAN, long = P.end - P.corner - P.open, across = 2 * (P.side - P.corner), bend = P.corner * Math.PI / 2, WHOLE = 2 * long + 2 * bend + across;
// a place on the edge of the floor (s metres along it, from the players' end round the table and back) and d metres outwards; and the way outwards there
export function edge(s, d = 0) {
  const cx = P.end - P.corner, cz = P.side - P.corner;
  if (s <= long) return { x: P.open + s, z: P.side + d, nx: 0, nz: 1 }; s -= long;
  if (s <= bend) { const a = s / P.corner, nx = Math.sin(a), nz = Math.cos(a); return { x: cx + (P.corner + d) * nx, z: cz + (P.corner + d) * nz, nx, nz }; } s -= bend;
  if (s <= across) return { x: P.end + d, z: cz - s, nx: 1, nz: 0 }; s -= across;
  if (s <= bend) { const a = s / P.corner, nx = Math.cos(a), nz = -Math.sin(a); return { x: cx + (P.corner + d) * nx, z: -cz + (P.corner + d) * nz, nx, nz }; } s -= bend;
  return { x: cx - s, z: -P.side - d, nx: 0, nz: -1 };
}
export const rowAt = (k) => ({ from: P.first + k * P.tread, y: GROUND + P.step0 + k * P.rise }); // where a row begins and how high its floor lies
export const AISLES = [2.5, long + bend * 0.5, long + bend * 1.5 + across, WHOLE - 2.5]; // (their middles, along the edge)
// the seats: { x, z, y (their floor), fx, fz (the way they look), row, s }
export function seats(rows = P.rows) {
  const out = [], parts = [[0.42, long, 0], [long, long + bend, 1], [long + bend, long + bend + across, 0], [long + bend + across, long + 2 * bend + across, 1], [long + 2 * bend + across, WHOLE - 0.42, 0]];
  for (let k = 0; k < rows; k++) { const { from, y } = rowAt(k), d = from + 0.40; for (const [a, b, round] of parts) { const wide = (b - a) * (round ? (P.corner + d) / P.corner : 1), n = Math.floor(wide / P.seat); for (let i = 0; i < n; i++) { const s = a + (i + 0.5 + (k % 2 ? 0.22 : -0.22)) / n * (b - a), near = AISLES.some((m) => Math.abs(s - m) * (round ? (P.corner + d) / P.corner : 1) < P.aisle / 2 + 0.20); if (near) continue; const e = edge(s, d), aim = Math.hypot(e.x * 0.75, e.z), fx = -e.nx * 0.6 - e.x * 0.75 / aim * 0.4, fz = -e.nz * 0.6 - e.z / aim * 0.4, l = Math.hypot(fx, fz); out.push({ x: e.x, z: e.z, y, fx: fx / l, fz: fz / l, row: k, s }); } } }
  return out;
}

/* ---------- the light of the house ---------- */
// The lamp's rectangle in eight pieces, cut off flat by its black skirt; the lit cloth in four; a breath of blue from the dark overhead, stronger along the back wall; red and blue at the players' end.
const SKIRT = [0.06, 0.66], GAIN = 3.6, BACK = COLORS.cloth.map((v) => (v * 0.55 + 0.030) * LAMP.radiance * 0.44 * 2.6), DIM = [0.017, 0.025, 0.045], WARM = lampColor().toArray();
export function houseLight(p, n) { // what a surface sends back for each unit of its colour
  let e = 0; for (const x of [-1.5, -0.5, 0.5, 1.5]) for (const z of [-0.5, 0.5]) { const d = [x * LAMP.a / 2 - p[0], LAMP.y - p[1], z * LAMP.b - p[2]], l2 = d[0] ** 2 + d[1] ** 2 + d[2] ** 2, l = Math.sqrt(l2), c = d[1] / l; if (c > 0) e += c * soft(...SKIRT, c) * Math.max(0, (n[0] * d[0] + n[1] * d[1] + n[2] * d[2]) / l * 0.85 + 0.15) / l2; }
  e *= GAIN * 4 * LAMP.a * LAMP.b / 8 / Math.PI * LAMP.radiance; let b = 0; for (const x of [-1.35, -0.45, 0.45, 1.35]) { const d = [x - p[0], -p[1], -p[2]], l2 = Math.max(0.3, d[0] ** 2 + d[1] ** 2 + d[2] ** 2), l = Math.sqrt(l2); b += Math.max(0, -d[1] / l) * Math.max(0, (n[0] * d[0] + n[1] * d[1] + n[2] * d[2]) / l * 0.7 + 0.3) / l2; }
  b *= 6.35 / 4 / Math.PI; const up = 0.55 + 0.45 * n[1]; return [0, 1, 2].map((i) => WARM[i] * e + BACK[i] * b + DIM[i] * up);
}
const HOUSE = /* glsl */`vec3 houseLight(vec3 p, vec3 n) {
  float e = 0.0; for (int i = 0; i < 8; i++) { vec3 d = vec3((float(i & 3) - 1.5) * ${f(LAMP.a / 2)}, ${f(LAMP.y)}, (float(i >> 2) - 0.5) * ${f(LAMP.b)}) - p; float l2 = dot(d, d), l = inversesqrt(l2), c = d.y * l; if (c > 0.0) e += c * smoothstep(${SKIRT.map(f).join(', ')}, c) * max(0.0, dot(n, d) * l * 0.85 + 0.15) / l2; }
  float b = 0.0; for (int i = 0; i < 4; i++) { vec3 d = vec3((float(i) - 1.5) * 0.9, 0.0, 0.0) - p; float l2 = max(0.3, dot(d, d)), l = inversesqrt(l2); b += max(0.0, -d.y * l) * max(0.0, dot(n, d) * l * 0.7 + 0.3) / l2; }
  return ${vec(WARM)} * e * ${f(GAIN * 4 * LAMP.a * LAMP.b / 8 / Math.PI * LAMP.radiance)} + ${vec(BACK)} * b * ${f(6.35 / 4 / Math.PI)} + ${vec(DIM)} * (0.55 + 0.45 * n.y);
}`;

/* ---------- a heap of plain faces ---------- */
class Heap {
  constructor() { this.p = []; this.n = []; this.c = []; this.g = []; this.i = []; }
  quad(a, b, c, d, color, glow = [0, 0, 0], glow2 = glow) { const at = this.p.length / 3, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1; [a, b, c, d].forEach((q, k) => { this.p.push(...q); this.n.push(n[0] / l, n[1] / l, n[2] / l); this.c.push(...color); this.g.push(...(k < 2 ? glow : glow2)); }); this.i.push(at, at + 1, at + 2, at, at + 2, at + 3); }
  box([x0, y0, z0], [x1, y1, z1], color, turn = 0, [cx, cz] = [0, 0], glow) { const c = Math.cos(turn), s = Math.sin(turn), at = (x, y, z) => [cx + x * c + z * s, y, cz - x * s + z * c]; const q = (a, b, e, d) => this.quad(at(...a), at(...b), at(...e), at(...d), color, glow);
    q([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]); q([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]); q([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]); q([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]); q([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]); q([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]); }
  add(geometry, color) { const at = this.p.length / 3, { position: p, normal: n } = geometry.attributes, ix = geometry.index?.array; for (let k = 0; k < p.count; k++) { this.p.push(p.getX(k), p.getY(k), p.getZ(k)); this.n.push(n.getX(k), n.getY(k), n.getZ(k)); this.c.push(...color); this.g.push(0, 0, 0); } if (ix) for (const k of ix) this.i.push(at + k); else for (let k = 0; k < p.count; k++) this.i.push(at + k); geometry.dispose(); }
  done() { const g = new THREE.BufferGeometry(); for (const [name, list] of [['position', this.p], ['normal', this.n], ['color', this.c], ['glow', this.g]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, 3)); g.setIndex(this.i); return g; }
}
const CARPET = [0.030, 0.033, 0.046], RISER = [0.016, 0.018, 0.026], PANEL = [0.024, 0.034, 0.052], STEP = [1.0, 0.62, 0.30];

function stands(rows) {
  const heap = new Heap(), stops = []; for (let s = 0; s < WHOLE - 1e-4;) { stops.push(s); const straight = s < long - 1e-6 || (s >= long + bend - 1e-6 && s < long + bend + across - 1e-6) || s >= long + 2 * bend + across - 1e-6, end = [long, long + bend, long + bend + across, long + 2 * bend + across, WHOLE].find((e) => e > s + 1e-6); s = Math.min(end, s + (straight ? 1.3 : bend / 7)); } stops.push(WHOLE);
  const run = (d0, y0, d1, y1, color) => { for (let i = 0; i + 1 < stops.length; i++) { const a = edge(stops[i], d0), b = edge(stops[i + 1], d0), c = edge(stops[i + 1], d1), d = edge(stops[i], d1); heap.quad([a.x, y0, a.z], [d.x, y1, d.z], [c.x, y1, c.z], [b.x, y0, b.z], color); } };
  const wallTop = GROUND + P.wall; // the low wall round the floor, with a capping
  run(0, GROUND, 0, wallTop - 0.03, PANEL); run(-0.02, wallTop - 0.03, -0.02, wallTop, [0.075, 0.045, 0.028]); run(-0.02, wallTop, 0.10, wallTop, [0.075, 0.045, 0.028]); run(0.10, wallTop, 0.10, rowAt(0).y, RISER); run(0.10, rowAt(0).y, P.first, rowAt(0).y, CARPET);
  for (let s = 0.75; s < WHOLE; s += 1.232) { const a = edge(s - 0.007, -0.003), b = edge(s + 0.007, -0.003); heap.quad([a.x, GROUND, a.z], [a.x, wallTop - 0.03, a.z], [b.x, wallTop - 0.03, b.z], [b.x, GROUND, b.z], [0.002, 0.002, 0.003]); }
  for (let k = 0; k < rows; k++) { const { from, y } = rowAt(k); if (k) run(from, y - P.rise, from, y, RISER); run(from, y, from + P.tread, y, CARPET); }
  for (const s of AISLES) for (let k = 0; k < rows; k++) { const { from, y } = rowAt(k), e = edge(s, from), t = Math.atan2(e.nx, e.nz), w = P.aisle / 2 - 0.05; // steps, each with a small warm light under its edge
    if (k) heap.box([-w, y - P.rise, -0.30], [w, y - P.rise / 2, 0.0], CARPET, t, [e.x, e.z]);
    for (const [y0, back] of k ? [[y - P.rise / 2, -0.301], [y, -0.002]] : []) { const at = (u, h) => { const x = u, z = back; return [e.x + x * Math.cos(t) + z * Math.sin(t), h, e.z - x * Math.sin(t) + z * Math.cos(t)]; }, g = STEP.map((v) => v * 0.16); if (back < -0.1) heap.quad(at(0.05, y0 - 0.060), at(-0.05, y0 - 0.060), at(-0.05, y0 - 0.040), at(0.05, y0 - 0.040), CARPET, g); } }
  const back = P.first + rows * P.tread, top = rowAt(rows - 1).y; run(back, top, back, P.roof, [0.020, 0.024, 0.040]);
  for (const s of [0, WHOLE]) { const flip = s === 0; for (let k = 0; k < rows; k++) { const { from, y } = rowAt(k), a = edge(s, from), b = edge(s, from + P.tread), q = [[a.x, GROUND, a.z], [b.x, GROUND, b.z], [b.x, y + 0.9, b.z], [a.x, y + 0.9, a.z]]; heap.quad(...(flip ? q : q.reverse()), PANEL); } } // the ends of the side stands
  return heap;
}
function setWall(heap) { // the players' end: a dark panelled wall with blue light from the floor, and the curtain in the middle
  const x = P.set, tall = 4.4, wide = 9.6, base = [0.026, 0.030, 0.044]; for (const side of [-1, 1]) for (let i = 0; i < 9; i++) { const z0 = side * (1.05 + i * 0.96), z1 = side * (1.05 + i * 0.96 + 0.90), a = Math.min(z0, z1), b = Math.max(z0, z1); heap.box([x - 0.08, GROUND, a], [x, GROUND + tall, b], base); }
  heap.quad([x - 0.16, GROUND, wide], [x - 0.16, GROUND, -wide], [x - 0.16, GROUND + tall, -wide], [x - 0.16, GROUND + tall, wide], [0.010, 0.011, 0.016]);
  heap.box([x - 0.10, GROUND + 2.75, -1.05], [x + 0.06, GROUND + tall, 1.05], base); for (const z of [-1.05, 0.97]) heap.box([x - 0.10, GROUND, z], [x + 0.06, GROUND + 2.75, z + 0.08], [0.046, 0.028, 0.017]); heap.box([x - 0.10, GROUND + 2.75, -1.05], [x + 0.06, GROUND + 2.83, 1.05], [0.046, 0.028, 0.017]);
}
const NIGHT = [0.0031, 0.0037, 0.0058]; // the air of the house: the least there is anywhere, so that the dark stays deep but is never a hole
// the house's own surfaces, the light worked out for every point. sharp: the same for what stands near
const houseMaterial = (own) => own(new THREE.ShaderMaterial({ vertexColors: true, dithering: true,
  vertexShader: 'attribute vec3 glow; varying vec3 vAt, vN, vC, vG; void main() { vec4 at = modelMatrix * vec4(position, 1.0); vAt = at.xyz; vN = normalize(mat3(modelMatrix) * normal); vC = color; vG = glow; gl_Position = projectionMatrix * viewMatrix * at; }',
  fragmentShader: /* glsl */`#include <common>
    #include <dithering_pars_fragment>
    varying vec3 vAt, vN, vC, vG; ${HOUSE}
    void main() { vec3 n = normalize(vN), v = normalize(cameraPosition - vAt), sum = vC * houseLight(vAt, n) + vG; if (!gl_FrontFacing) n = -n;
      float front = smoothstep(-5.80, -5.95, vAt.x) * step(0.3, n.x), up = vAt.y - ${f(GROUND)}, foot = abs(fract(vAt.z / 1.92 + 0.045) - 0.5) * 1.92; // blue lights stand on the floor before the wall
      sum += vC * vec3(0.08, 0.40, 1.0) * front * (4.6 * exp(-up / 1.0) * exp(-foot * foot / (0.07 + 0.22 * up * up)) * (0.35 + 0.65 * smoothstep(0.0, 0.25, up)) + 0.16);
      float far = length(max(vec2(0.0), abs(vAt.xz) - vec2(3.0, 2.4))); sum += vC * vec3(0.12, 0.42, 1.0) * 0.55 * smoothstep(7.2, 9.0, far) * smoothstep(1.2, 4.2, vAt.y) * exp(-(vAt.y - 3.4) * (vAt.y - 3.4) / 2.6); // and a last blue along the top of the house
      gl_FragColor = vec4(sum + ${vec(NIGHT)}, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      #include <dithering_fragment>
    }` }));

/* ---------- velvet ---------- */
function curtain(own) {
  const g = new THREE.PlaneGeometry(2.06, 2.75, 132, 10), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i), h = p.getY(i) / 2.75 + 0.5, parted = Math.sign(u || 1) * 0.05 * Math.exp(-Math.abs(u) / 0.12) * (1 - h * 0.8), fold = 0.045 * Math.sin(u * 34 + 0.9 * Math.sin(u * 7)) + 0.014 * Math.sin(u * 71 + h * 1.4); p.setXYZ(i, u + parted, p.getY(i), fold * (0.55 + 0.45 * (1 - h)) + 0.02 * Math.sin(u * 5 + h * 2)); }
  g.computeVertexNormals(); g.rotateY(Math.PI / 2); g.translate(P.set - 0.02, GROUND + 1.375, 0); own(g);
  const m = own(new THREE.ShaderMaterial({ side: THREE.DoubleSide, dithering: true, vertexShader: 'varying vec3 vAt, vN; void main() { vAt = position; vN = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: /* glsl */`#include <common>
    #include <dithering_pars_fragment>
    varying vec3 vAt, vN; ${HOUSE}
    void main() { vec3 n = normalize(vN); if (n.x < 0.0) n = -n; vec3 v = normalize(cameraPosition - vAt); float up = vAt.y - ${f(GROUND)}, rim = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 2.0); vec3 red = vec3(0.115, 0.0045, 0.0055) * (0.35 + 1.5 * rim), l = houseLight(vAt, n);
      for (int i = -1; i < 2; i += 2) { vec3 d = vec3(${f(P.set + 0.62)}, ${f(GROUND + 3.0)}, float(i) * 0.55) - vAt; float w = length(d); d /= w; float cone = smoothstep(0.45, 0.97, d.y); l += vec3(1.0, 0.66, 0.40) * 3.0 * max(0.0, dot(n, d) * 0.8 + 0.2) * cone / (w * w) ; }
      gl_FragColor = vec4(red * l * (0.55 + 0.45 * n.x) + ${vec(NIGHT)}, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      #include <dithering_fragment>
    }` }));
  const mesh = new THREE.Mesh(g, m); mesh.name = 'curtain'; return mesh;
}

/* ---------- the people ---------- */
const VIEWS_OF = [[0, 0], [40, 0], [80, 0], [0, 1], [42, 1], [85, 1], [132, 1], [180, 1]];
const FRONT = [[2.05, 1.72, 1.36], [1.75, 1.50, 1.24], [1.30, 1.20, 1.10], [1, 1, 1]]; // the first rows sit in the glow of the table: a little more light than it really throws there, and warmer
// They sit still: nobody claps, breathes or sways (the owner, 2026-12-29: a clapping audience looked false). Applause is for the ears alone.
function crowd({ own, picture, list }) {
  const random = dice(147), N = list.length, geometry = own(new THREE.InstancedBufferGeometry()); geometry.setAttribute('position', new THREE.Float32BufferAttribute([-0.4, 0, 0, 0.4, 0, 0, 0.4, 1.1, 0, -0.4, 1.1, 0], 3)); geometry.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); geometry.setIndex([0, 1, 2, 0, 2, 3]);
  const sat = []; // nobody sits close to somebody who looks the same: there are only sixteen
  const people = list.map((s, i) => { const y = s.y + 1.05, near = FRONT[Math.min(s.row, FRONT.length - 1)], l = houseLight([s.x, y, s.z], [s.fx * 0.93, 0.36, s.fz * 0.93]), own_ = 0.72 + 0.56 * random(), first = (Math.floor(random() * 16) + i * 7) % 16, close = new Set(sat.filter((p) => Math.hypot(p.x - s.x, p.z - s.z) < 1.35).map((p) => p.who)), who = Array.from({ length: 16 }, (unused, k) => (first + 5 * k) % 16).find((k) => !close.has(k)) ?? first, off = (random() - 0.5) * 0.10, turn = (random() - 0.5) * 0.34, c = Math.cos(turn), n = Math.sin(turn); sat.push({ x: s.x, z: s.z, who }); return { x: s.x + s.fz * off, y: s.y + 0.35 + (random() - 0.5) * 0.05, z: s.z - s.fx * off, fx: s.fx * c + s.fz * n, fz: s.fz * c - s.fx * n, light: l.map((v, k) => v * own_ * near[k] + DIM[k] * 0.4), who, row: s.row, big: 0.95 + 0.09 * (random(), random()) }; }); // (one number is thrown away, so that everybody sits where the owner saw them)
  const attribute = (name, size) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(N * size), size); a.setUsage(THREE.DynamicDrawUsage); geometry.setAttribute(name, a); return a; }, aAt = attribute('aAt', 4), aWay = attribute('aWay', 3), aLight = attribute('aLight', 3);
  const uniforms = { uPeople: { value: picture }, uSoft: { value: 0 }, uFade: { value: new THREE.Vector2(0, 1) }, uDark: { value: 1 } };
  const material = own(new THREE.ShaderMaterial({ uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide, dithering: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    vertexShader: /* glsl */`attribute vec4 aAt; attribute vec3 aWay, aLight; uniform float uSoft; uniform vec2 uFade; varying vec3 vCellA, vCellB, vLight; varying vec2 vUv; varying vec3 vMix; varying float vSoft;
      const float YAW[8] = float[8](0.0, 40.0, 80.0, 0.0, 42.0, 85.0, 132.0, 180.0);
      void main() {
        vec3 foot = aAt.xyz, middle = foot + vec3(0.0, 0.55, 0.0), to = cameraPosition - middle; float far = length(to.xz), pitch = atan(to.y, far); vec2 c = to.xz / far, r = vec2(c.y, -c.x); // r: to the right on the screen
        float yaw = degrees(acos(clamp(dot(aWay.xy, c), -1.0, 1.0))), flip = dot(aWay.xy, r) < 0.0 ? -1.0 : 1.0; float high = yaw > 96.0 ? 1.0 : step(0.16, pitch);
        int a, b; float t; if (high < 0.5) { a = yaw < 40.0 ? 0 : 1; b = a + 1; } else { a = yaw < 42.0 ? 3 : yaw < 85.0 ? 4 : yaw < 132.0 ? 5 : 6; b = a + 1; } t = clamp((yaw - YAW[a]) / (YAW[b] - YAW[a]), 0.0, 1.0); t = smoothstep(0.25, 0.75, t);
        vMix = vec3(t, 0.0, 0.0); vCellA = vec3(aWay.z, float(a), flip); vCellB = vec3(aWay.z, float(b), flip); vUv = uv; vLight = aLight;
        float lean = clamp(pitch, -0.15, 0.62); vec3 right = vec3(r.x, 0.0, r.y), up = vec3(-c.x * sin(lean), cos(lean), -c.y * sin(lean)); vec2 q = position.xy * aAt.w; q.y -= 0.55 * aAt.w;
        vec3 at = middle + right * q.x + up * q.y; gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0); vMix.y = far; float near = length(cameraPosition - middle); vMix.z = smoothstep(uFade.x, uFade.y, near); vSoft = uSoft * (1.0 + 2.2 * smoothstep(5.0, 1.6, near));
        if (vMix.z <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      }`,
    fragmentShader: /* glsl */`#include <common>
      #include <dithering_pars_fragment>
      uniform sampler2D uPeople; uniform float uDark; varying vec3 vCellA, vCellB, vLight, vMix; varying vec2 vUv; varying float vSoft;
      vec4 one(vec3 cell, vec2 uv, float lod, vec2 pad) { float x = cell.z < 0.0 ? 1.0 - uv.x : uv.x; vec2 at = clamp(vec2(x, 1.0 - uv.y), pad, 1.0 - pad), e = smoothstep(vec2(0.0), pad, vec2(min(x, 1.0 - x), uv.y)) * smoothstep(vec2(0.0), pad * 0.7, vec2(1.0, 1.0 - uv.y)); return textureLod(uPeople, (at + cell.xy) / vec2(16.0, 8.0), lod) * e.x * e.y; } // (so that no neighbour in the picture shows)
      void main() {
        vec2 size = vec2(textureSize(uPeople, 0)) / vec2(16.0, 8.0), dx = dFdx(vUv) * size, dy = dFdy(vUv) * size; float lod = max(0.0, 0.5 * log2(max(dot(dx, dx), dot(dy, dy)) + 1e-8) + vSoft); vec2 pad = 0.55 * exp2(ceil(lod)) / size;
        vec4 a = one(vCellA, vUv, lod, pad), b = one(vCellB, vUv, lod, pad), sum = mix(a, b, vMix.x) * vMix.z;
        gl_FragColor = vec4(sum.rgb * vLight * uDark + ${vec(NIGHT)} * sum.a, sum.a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <dithering_fragment>
      }` }));
  const mesh = new THREE.Mesh(geometry, material); mesh.name = 'people'; mesh.frustumCulled = false; const order = people.map((p, i) => i), far = new Float32Array(N), last = new THREE.Vector3(1e9, 0, 0);
  // from the far to the near, sorted again only when the camera has moved
  function sort(eye, force = false) { if (!force && last.distanceToSquared(eye) < 0.01) return; last.copy(eye); for (let i = 0; i < N; i++) { const p = people[i]; far[i] = (p.x - eye.x) ** 2 + (p.y - eye.y) ** 2 + (p.z - eye.z) ** 2; } order.sort((a, b) => far[b] - far[a]); order.forEach((i, k) => { const p = people[i]; aAt.setXYZW(k, p.x, p.y, p.z, p.big); aWay.setXYZ(k, p.fx, p.fz, p.who); aLight.setXYZ(k, ...p.light); }); aAt.needsUpdate = aWay.needsUpdate = aLight.needsUpdate = true; }
  geometry.instanceCount = N; sort(new THREE.Vector3(0, 2, 0), true); return { mesh, uniforms, sort, people, count: N };
}

/* ---------- the score ---------- */
// One picture for all four displays. score: { left: { name, points, frames }, right: {…}, frame, of, at: 0 | 1 (who is at the table), best: the break so far }
export const SIGN = Object.freeze({ width: 1024, height: 512 });
export function drawScore(g, s, { width: W, height: H } = SIGN) {
  const font = (px, weight = 600) => `${weight} ${px}px "Segoe UI", "Helvetica Neue", Arial, sans-serif`, text = (t, x, y, px, color, { align = 'center', weight, most = W } = {}) => { g.fillStyle = color; g.textAlign = align; g.textBaseline = 'alphabetic'; let size = px; g.font = font(size, weight); while (g.measureText(t).width > most && size > 14) g.font = font(--size, weight); g.fillText(t, x, y); };
  g.fillStyle = '#05070b'; g.fillRect(0, 0, W, H); g.fillStyle = '#0b1019'; g.fillRect(22, 22, W - 44, H - 44); g.fillStyle = '#0f1723'; g.fillRect(22, 22, W - 44, 112); g.fillStyle = '#1d2a3c'; g.fillRect(22, 132, W - 44, 3); g.fillRect(W / 2 - 92, 160, 2, 250); g.fillRect(W / 2 + 90, 160, 2, 250);
  [s.left, s.right].forEach((one, k) => { const x = W / 4 - 12 + k * (W / 2 + 24); text(one?.name || '', x, 98, 54, '#e9edf2', { most: 420 }); text(String(one?.points ?? 0), x, 350, 210, k === s.at ? '#ffe9b8' : '#cfd6de', { weight: 700, most: 400 }); if (k === s.at) { g.fillStyle = '#e8b45a'; g.fillRect(x - 60, 384, 120, 7); } });
  text(`${s.left?.frames ?? 0}`, W / 2, 250, 78, '#e9edf2', { weight: 700 }); if (s.of) text(`(${s.of})`, W / 2, 306, 40, '#8b99aa'); text(`${s.right?.frames ?? 0}`, W / 2, 384, 78, '#e9edf2', { weight: 700 });
  if (s.best > 0) text(`Break ${s.best}`, W / 2, 462, 46, '#ffe9b8'); else if (s.frame) text(`Frame ${s.frame}`, W / 2, 462, 38, '#8b99aa');
}
function displays(own, material) {
  const canvas = document.createElement('canvas'); canvas.width = SIGN.width; canvas.height = SIGN.height; const g = canvas.getContext('2d'), picture = own(new THREE.CanvasTexture(canvas)); picture.colorSpace = THREE.SRGBColorSpace; picture.anisotropy = 4; let last = '';
  const group = new THREE.Group(); group.name = 'score displays'; const face = own(new THREE.MeshBasicMaterial({ map: picture })), color = new THREE.Color(0.62, 0.62, 0.62); face.color.copy(color); const w = 1.30, h = 0.65, stands = [], wall = [], heap = new Heap();
  const put = (x, y, z, turn, legs) => { const body = legs ? new Heap() : heap; const s = new THREE.PlaneGeometry(w, h); s.rotateY(turn); s.translate(x + Math.sin(turn) * 0.031, y, z + Math.cos(turn) * 0.031); if (legs) stands.push({ body, face: own(s), x, z, turn }); else wall.push(s); body.box([-w / 2 - 0.03, y - h / 2 - 0.03, -0.035], [w / 2 + 0.03, y + h / 2 + 0.03, 0.028], [0.040, 0.042, 0.050], turn, [x, z]); if (legs) for (const u of [-0.42, 0.42]) { body.box([u - 0.018, GROUND, -0.018], [u + 0.018, y - h / 2, 0.018], [0.040, 0.042, 0.050], turn, [x, z]); body.box([u - 0.025, GROUND, -0.20], [u + 0.025, GROUND + 0.02, 0.20], [0.040, 0.042, 0.050], turn, [x, z]); } };
  for (const z of [-1, 1]) { put(3.44, 0.10, z * 2.74, Math.atan2(-1, -z * 0.80), true); put(P.set + 0.05, GROUND + 2.05, z * 2.95, Math.PI / 2, false); }
  group.add(new THREE.Mesh(own(merged(wall)), face)); for (const s of stands) { s.group = new THREE.Group(); s.group.add(new THREE.Mesh(own(s.body.done()), material), new THREE.Mesh(s.face, face)); group.add(s.group); }
  return { group, heap, seenFrom(eye) { for (const s of stands) s.group.visible = (eye.x - s.x) * Math.sin(s.turn) + (eye.z - s.z) * Math.cos(s.turn) > -0.2; }, score(s) { const key = JSON.stringify(s); if (key === last) return; last = key; drawScore(g, s); picture.needsUpdate = true; }, picture };
}

/* ---------- the players' corner ---------- */
function corner(heap) { // two padded chairs and a small round table between them, with a jug's two glasses
  const oak = [0.085, 0.040, 0.018], cloth = [0.052, 0.016, 0.018]; for (const [z, turn] of [[1.72, 0.10], [3.02, -0.10]]) { const at = [-5.18, z], t = Math.PI / 2 + turn, y = GROUND, box = (a, b, c) => heap.box([a[0], y + a[1], a[2]], [b[0], y + b[1], b[2]], c, t, at); // (looks along its own +z)
    box([-0.27, 0.36, -0.24], [0.27, 0.47, 0.28], cloth); box([-0.27, 0.47, -0.31], [0.27, 0.98, -0.21], cloth); for (const x of [-0.325, 0.275]) { box([x, 0.60, -0.28], [x + 0.05, 0.645, 0.26], oak); box([x, 0, 0.19], [x + 0.05, 0.60, 0.24], oak); box([x, 0, -0.30], [x + 0.05, 0.98, -0.25], oak); } box([-0.275, 0.30, 0.20], [0.275, 0.36, 0.24], oak); }
  const table = turned([[0.0, 0.56], [0.24, 0.56], [0.245, 0.55], [0.24, 0.535], [0.03, 0.53], [0.022, 0.30], [0.03, 0.05], [0.16, 0.02], [0.17, 0.0]], 28); table.translate(-5.16, GROUND, 2.37); heap.add(table, oak);
}
function glasses(own) { const g = merged([[-5.10, 2.30], [-5.20, 2.47]].map(([x, z]) => { const l = turned([[0.0, 0.004], [0.028, 0.004], [0.034, 0.118], [0.0325, 0.118], [0.027, 0.010], [0, 0.010]], 20); l.translate(x, GROUND + 0.56, z); return l; }).concat([[-5.10, 2.30], [-5.20, 2.47]].map(([x, z]) => { const l = turned([[0.0, 0.075], [0.0305, 0.075], [0.0274, 0.012]], 20); l.translate(x, GROUND + 0.56, z); return l; }))); own(g); const m = own(new THREE.MeshStandardMaterial({ color: 0x9fb0b8, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.09, side: THREE.DoubleSide, envMapIntensity: 0.3, depthWrite: false })); const mesh = new THREE.Mesh(g, m); mesh.name = 'glasses'; return mesh; }

/* ---------- the floor ---------- */
function floor(own, uniforms, grain) {
  const shape = new THREE.Shape(), points = []; for (let s = 0; s <= WHOLE + 1e-6; s += s > long && s < long + bend || s > long + bend + across && s < long + 2 * bend + across ? bend / 10 : 0.3) { const e = edge(Math.min(s, WHOLE), 0.0); points.push([e.x, -e.z]); } points.push([P.open, P.side + 0], [P.set, P.side + 4], [P.set, -P.side - 4]); const ring = points.slice(0, -3); ring.push([P.open, P.side], [P.open, P.side + 5.2], [P.set - 0.1, P.side + 5.2], [P.set - 0.1, -P.side - 5.2], [P.open, -P.side - 5.2]);
  ring.reverse().forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y))); const g = own(new THREE.ShapeGeometry(shape)); g.rotateX(-Math.PI / 2); g.translate(0, GROUND, 0);
  const m = own(new THREE.ShaderMaterial({ dithering: true, uniforms: { uGrain: { value: grain } }, side: THREE.DoubleSide, vertexShader: 'varying vec3 vAt; void main() { vAt = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: /* glsl */`#include <common>
    #include <dithering_pars_fragment>
    uniform sampler2D uGrain; varying vec3 vAt; ${HOUSE}
    float corner(float x, float y, float h) { float a = sqrt(h * h + x * x), b = sqrt(h * h + y * y); return (x / a * atan(y / a) + y / b * atan(x / b)) / ${f(TAU)}; }
    float over(vec2 lo, vec2 hi, float h) { if (hi.x <= lo.x || hi.y <= lo.y) return 0.0; return corner(hi.x, hi.y, h) - corner(lo.x, hi.y, h) - corner(hi.x, lo.y, h) + corner(lo.x, lo.y, h); }
    void main() { vec2 ab = vec2(${f(LAMP.a)}, ${f(LAMP.b)}); float h = ${f(LAMP.y - GROUND)}; vec2 lo = -ab - vAt.xz, hi = ab - vAt.xz; float all = over(lo, hi, h);
      const float K = ${f((LAMP.y - GROUND) / (0.03 - GROUND))}; vec2 body = vec2(1.93, 1.035), a = max(lo, (-body - vAt.xz) * K), b = min(hi, (body - vAt.xz) * K); float seen = max(0.0, all - over(a, b, h)); // the table takes its part of the lamp away
      vec2 out2 = max(vec2(0.0), abs(vAt.xz) - ab); float slope = ${f(LAMP.y - GROUND)} / length(vec3(out2.x, ${f(LAMP.y - GROUND)}, out2.y)); seen *= smoothstep(0.15, 0.72, slope);
      vec4 g1 = texture2D(uGrain, vAt.xz / 0.55), g2 = texture2D(uGrain, vAt.zx / 2.3); float near = clamp(1.6 - 0.25 * distance(cameraPosition, vAt), 0.0, 1.0), pile = 1.0 + (0.9 * (g1.r - 0.5) + 0.35 * (g2.r - 0.5)) * mix(0.35, 1.0, near); vec3 own = vec3(0.038, 0.060, 0.092) * pile;
      float under = smoothstep(0.35, -0.25, max(abs(vAt.x) - 1.95, abs(vAt.z) - 1.05)); vec3 sum = own * (${vec(WARM)} * seen * ${f(LAMP.radiance * 2.2)} + ${vec(DIM)} * (1.0 - 0.75 * under) + vec3(0.016, 0.018, 0.022) + vec3(0.020, 0.019, 0.018) * under);
      float wall = vAt.x - ${f(P.set)}, foot = abs(fract(vAt.z / 1.92 + 0.045) - 0.5) * 1.92; sum += own * vec3(0.08, 0.40, 1.0) * 0.8 * exp(-wall / 0.6) * exp(-foot * foot / 0.22) * step(1.0, abs(vAt.z));
      gl_FragColor = vec4(sum + ${vec(NIGHT)}, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      #include <dithering_fragment>
    }` }));
  const mesh = new THREE.Mesh(g, m); mesh.name = 'floor'; return mesh;
}

/* ---------- where one looks from ---------- */
// Each takes the screen ({ fov, width, height, rect, tall }), the time and how things lie, and gives a view as pool-view.js wants it.
const drift = (t, a, b) => a + (b - a) * (0.5 - 0.5 * Math.cos(clamp(t) * Math.PI));
export const VIEWS = Object.freeze({
  // the opening: from high in the corner, slowly down and in. t: seconds
  wide({ tall, t = 0 }) { const u = t / 9; return tall ? pose({ from: [drift(u, 7.4, 6.35), drift(u, 4.0, 1.30), drift(u, 2.2, 0.95)], to: [drift(u, -0.6, -0.9), drift(u, 0.0, 0.42), -0.12], fov: drift(u, 58, 60) }) : pose({ from: [drift(u, 6.0, 5.15), drift(u, 4.1, 0.98), drift(u, 5.5, 4.05)], to: [drift(u, -0.55, -0.75), drift(u, -0.05, 0.22), drift(u, 0, -0.15)], fov: drift(u, 38, 42) }); },
  // between frames: low, from the players' corner across the table into the house
  between({ tall, t = 0 }) { const u = t / 12; return tall ? pose({ from: [-4.5, 0.62, drift(u, 1.9, 1.4)], to: [0.9, 0.16, -0.3], fov: 62 }) : pose({ from: [-4.6, 0.50, drift(u, 2.3, 1.6)], to: [1.0, 0.20, -0.45], fov: 42 }); },
  // the way in: out of the curtain, as a player comes in, up to the table under its lamp
  opening({ tall, t = 0 }) { const u = t / 8, w = Math.max(0, Math.min(1, u)), v = w * w * (3 - 2 * w); return pose({ from: [-5.75 + 1.75 * v, 0.80 - 0.24 * v, 0.10 + 0.95 * v * v], to: [0.4, 0.34 - 0.16 * v, -0.12 * v], fov: tall ? 66 : 50 - 6 * v }); },
  // behind the launcher
  launcher({ tall, cue: [x, y], aim }) { const c = Math.cos(aim), s = Math.sin(aim), at = (b, h) => [x + c * b, h, -(y + s * b)]; return tall ? pose({ from: at(-1.75, 1.02), to: at(0.75, 0), fov: 60 }) : pose({ from: at(-1.62, 0.66), to: at(1.05, 0.02), fov: 42 }); },
});

/* ---------- all of it ---------- */
export async function makeSnookerArena({ scene, renderer, own, shape, table, lowTier = false, small = false }) {
  const light = small || lowTier, rows = lowTier && small ? 7 : small ? 8 : P.rows, picture = await new THREE.TextureLoader().loadAsync(`${HOME}people-${light ? 1024 : 2048}.webp`); own(picture); picture.flipY = false; picture.colorSpace = THREE.SRGBColorSpace; picture.premultiplyAlpha = false; picture.anisotropy = 2; picture.wrapS = picture.wrapT = THREE.ClampToEdgeWrapping; picture.needsUpdate = true;
  const house = new THREE.Scene(), folk = new THREE.Scene(), material = houseMaterial(own), heap = stands(rows); house.name = 'house'; setWall(heap); heap.box([13.5, GROUND - 0.6, -13.5], [-13.5, 9, 13.5], [0, 0, 0]); // (turned inside out: whatever lies behind everything)
  for (const z of [-1, 1]) { const d = P.first + rows * P.tread - 0.02, s = long + bend + across / 2 - z * 1.35, a = edge(s - 0.9, d), b = edge(s + 0.9, d), y = rowAt(rows - 1).y + 1.75; heap.quad([a.x, y, a.z], [b.x, y, b.z], [b.x, y + 0.62, b.z], [a.x, y + 0.62, a.z], [0, 0, 0], [0.050, 0.030, 0.014], [0.026, 0.016, 0.008]); } // the control room's two dim windows
  for (const s of [AISLES[1], AISLES[2]]) { const e = edge(s, P.first + rows * P.tread - 0.03), y = rowAt(rows - 1).y + 2.1, t = Math.atan2(e.nx, e.nz); heap.box([-0.15, y, -0.03], [0.15, y + 0.11, 0], [0, 0, 0], t, [e.x, e.z], [0.012, 0.110, 0.050]); } // small green lights over the doors
  const steel = [0.030, 0.032, 0.038]; for (const z of [-2.6, 2.6]) for (const y of [5.55, 5.9]) heap.box([-5.5, y, z - 0.025], [7.0, y + 0.05, z + 0.025], steel); for (const x of [-3.6, 0, 3.6]) for (const y of [5.55, 5.9]) heap.box([x - 0.025, y, -5.6], [x + 0.025, y + 0.05, 5.6], steel); const random = dice(9); for (let i = 0; i < 16; i++) { const x = -4.6 + (i % 8) * 1.5 + 0.3 * random(), z = i < 8 ? -2.6 : 2.6; heap.box([x - 0.1, 5.15, z - 0.12], [x + 0.1, 5.5, z + 0.12], [0.014, 0.015, 0.018]); }
  const house1 = new THREE.Mesh(own(heap.done()), material); house1.name = 'house'; house1.frustumCulled = false; house.add(house1, curtain(own));
  const people = crowd({ own, picture, list: seats(rows).filter((s) => !(s.row === 0 && Math.abs(Math.abs(s.z) - 3.35) < 0.75 && s.x > 3.0)) }); folk.add(people.mesh);
  /* what stands on the floor, always sharp */
  const near = new Heap(); corner(near); const signs = displays(own, material); const base = near.p.length / 3; near.p.push(...signs.heap.p); near.n.push(...signs.heap.n); near.c.push(...signs.heap.c); near.g.push(...signs.heap.g); near.i.push(...signs.heap.i.map((i) => i + base));
  const props = new THREE.Mesh(own(near.done()), material); props.name = 'on the floor'; const ground = floor(own, table.uniforms, table.materials.grain); scene.add(props, signs.group, glasses(own)); house.add(ground);

  /* what the balls and the polished wood mirror of the house */
  const cube = own(new THREE.WebGLCubeRenderTarget(light ? 64 : 128, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter })), eye = own({ dispose() {} }) && new THREE.CubeCamera(0.05, 40, cube); eye.position.set(0, 0.45, 0);
  const all = new THREE.Scene(); { const before = renderer.getRenderTarget(), auto = renderer.autoClear; people.sort(eye.position, true); renderer.autoClear = true; all.add(house1, ...house.children.filter((c) => c !== house1), people.mesh); eye.update(renderer, all); for (const c of all.children.slice()) (c === people.mesh ? folk : house).add(c); scene.add(ground); renderer.setRenderTarget(before); renderer.autoClear = auto; }
  const pmrem = new THREE.PMREMGenerator(renderer), dark = own(pmrem.fromCubemap(cube.texture)); { const lampScene = new THREE.Scene(); lampScene.background = cube.texture; const l = table.lamp.children.find((c) => c.name === 'lamp light').clone(); l.position.y = -0.25; lampScene.add(l); const bed = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.8), new THREE.MeshBasicMaterial({ color: new THREE.Color(...BACK) })); bed.rotation.x = -Math.PI / 2; bed.position.y = -0.22; lampScene.add(bed); scene.environment = own(pmrem.fromScene(lampScene, 0, 0.05, 40)).texture; bed.geometry.dispose(); bed.material.dispose(); } pmrem.dispose();
  for (const m of Object.values(table.materials)) if (m.isMaterial) m.envMap = dark.texture; table.uniforms.uHouse.value = cube.texture;

  /* out of focus: the house in its own smaller picture, then through a round opening, then behind the table */
  const target = own(new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthTexture: own(new THREE.DepthTexture(4, 4, THREE.UnsignedIntType)) })), done = own(new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false })), flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), sheet = own(new THREE.PlaneGeometry(2, 2)), TAPS = light ? 18 : 40;
  const full = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 1.0, 1.0); }', uLens = { value: new THREE.Vector4() }, uSize = { value: new THREE.Vector2(1, 1) };
  const bokeh = own(new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { uHouse: { value: target.texture }, uDepth: { value: target.depthTexture }, uLens, uSize }, vertexShader: full, fragmentShader: /* glsl */`varying vec2 vUv; uniform sampler2D uHouse, uDepth; uniform vec4 uLens; uniform vec2 uSize; // lens: near, far, what is in focus (metres), the opening (share of the height)
    float blur(vec2 uv) { float z = texture2D(uDepth, uv).r, far = uLens.x * uLens.y / (uLens.y - z * (uLens.y - uLens.x)); return uLens.w * clamp(1.0 - uLens.z / far, 0.0, 1.0); }
    void main() { float mine = blur(vUv), all = 1.0; vec3 sum = texture2D(uHouse, vUv).rgb; vec2 one = vec2(uSize.y / uSize.x, 1.0); for (int i = 1; i < ${TAPS}; i++) { float r = sqrt(float(i) / ${f(TAPS)}), a = float(i) * 2.399963; vec2 at = vUv + vec2(cos(a), sin(a)) * r * mine * one; float w = smoothstep(r * 0.72 - 0.05, r * 0.72 + 0.12, blur(at) / max(1e-5, mine)); sum += texture2D(uHouse, at).rgb * w; all += w; } gl_FragColor = vec4(sum / all, 1.0); }` }));
  const behind = own(new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, dithering: true, uniforms: { uHouse: { value: done.texture } }, vertexShader: full, fragmentShader: '#include <common>\n#include <dithering_pars_fragment>\nvarying vec2 vUv; uniform sampler2D uHouse; void main() { gl_FragColor = vec4(texture2D(uHouse, vUv).rgb, 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n#include <dithering_fragment>\n}' }));
  const bokehScene = new THREE.Scene(), behindScene = new THREE.Scene(); { const a = new THREE.Mesh(sheet, bokeh), b = new THREE.Mesh(sheet, behind); a.frustumCulled = b.frustumCulled = false; bokehScene.add(a); behindScene.add(b); }
  const SCALE = light ? 0.42 : 0.55; let focus = 2.2, opening = 0.016, sharp = false; const place = new THREE.Vector3();
  const resize = (w, h) => { const W = Math.max(8, Math.round(w * SCALE)), H = Math.max(8, Math.round(h * SCALE)); if (target.width === W && target.height === H) return; target.setSize(W, H); done.setSize(W, H); uSize.value.set(W, H); };
  signs.score({ left: { name: 'You', points: 0, frames: 0 }, right: { name: 'Opponent', points: 0, frames: 0 } });
  return {
    picture: cube.texture, people, house, folk, seats: people.count, resize, score: signs.score, scorePicture: signs.picture,
    // which view is shown (its name): from among the audience all is drawn at once, else the house out of focus; far: metres to what is in focus, open: how wide the lens
    showing({ name, far = name === 'opening' || name === 'between' ? 3.6 : 2.4, open = (name === 'opening' || name === 'between' ? 0.0115 : 0.0215) * (small ? 0.6 : 1) }) { sharp = name === 'wide'; focus = far; opening = open; table.showLamp(name === 'over' ? 0 : 1); table.uniforms.uPolish.value = name === 'over' ? 0.12 : 1; },
    // draws the whole picture, in the frame's own order
    render({ renderer: r, scene: main, camera }) {
      camera.getWorldPosition(place); people.sort(place); signs.seenFrom(place); const auto = r.autoClear;
      if (sharp) { people.uniforms.uFade.value.set(0.9, 1.5); people.uniforms.uSoft.value = small ? 1.8 : 2.7; r.setRenderTarget(null); r.autoClear = true; r.render(house, camera); r.autoClear = false; r.render(main, camera); r.render(folk, camera); }
      else { people.uniforms.uFade.value.set(1.2, 2.2); people.uniforms.uSoft.value = 0; uLens.value.set(camera.near, camera.far, focus, opening); r.setRenderTarget(target); r.autoClear = true; r.render(house, camera); r.autoClear = false; r.render(folk, camera); r.setRenderTarget(done); r.render(bokehScene, flat); r.setRenderTarget(null); r.autoClear = true; r.render(behindScene, flat); r.autoClear = false; r.render(main, camera); }
      r.autoClear = auto;
    },
  };
}
