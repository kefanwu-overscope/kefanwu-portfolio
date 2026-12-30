// KEEP YOUR COOL (jacket): the ground. One ribbon along the road of ride-course.js, 300 m to each side, in pieces of 96 m that are laid ahead of the rider and taken up behind.
// The shape is worked out here (rise), so that stones and posts can stand on it (height). What it is made of (sand, asphalt, snow, ice, lava, hot cracks) is worked out
// where each point is shaded, from how far it is along the road and across it: so every edge is sharp, at any distance, and nothing lies on top of something else.
import * as THREE from 'three';
import { BANK, banksAt, climateAt, placeAt } from './ride-course.js';
import { AIR, chance, END, NAMES, NOISE_LOOKED, ROCK } from './jacket-shade.js';

export const PIECE = 96, ROWS = 48, POST = 24; // m; rows in it; m between two posts beside the road
const STEP = PIECE / ROWS, IN = [0, 1.2, 2.6, 3.9, 4.6, 5.6, 7], OUT = [0.35, 0.8, 1.4, 2.2, 3.4, 5.2, 8, 12, 17, 24, 34, 50, 75, 115, 180, 300], SIDE = [...IN, ...OUT.map((e) => BANK + e)], COLS = SIDE.length * 2 - 1, MANY = 8;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, u) => a + (b - a) * u, smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---- noise for shapes: the same place always gives the same height
const TABLE = (() => { const t = new Float32Array(65536); let h = 0x2545f491; for (let i = 0; i < t.length; i++) { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; t[i] = (h >>> 0) / 4294967296; } return t; })();
const cell = (i, j) => TABLE[(Math.imul(i, 7919) + Math.imul(j, 104729)) & 65535];
export function noise(x, y) { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = cell(i, j), c = cell(i, j + 1); return mix(mix(a, cell(i + 1, j), u), mix(c, cell(i + 1, j + 1), u), v); }
const waves = (x, y) => 0.55 * noise(x, y) + 0.29 * noise(x * 2.03 + 11, y * 2.03) + 0.16 * noise(x * 4.1, y * 4.1 + 5), edge = (x, y) => 1 - Math.abs(2 * noise(x, y) - 1), edges = (x, y) => 0.6 * edge(x, y) + 0.4 * edge(x * 2.1 + 7, y * 2.1) * edge(x, y);

// The river of lava beside the road: metres beyond the bank's foot where its middle runs, and half its width. (The shader has the same two lines.)
export const riverAt = (s, side) => 9.0 + 2.2 * Math.sin(s * 0.021 + side * 1.7) + 1.1 * Math.sin(s * 0.057 + side * 4.0), riverWide = (s, side) => 2.0 + 0.7 * Math.sin(s * 0.034 + side * 2.2);

// How far the ground stands over the road: e metres beyond the bank's foot, on this side (1 left, -1 right). tight: 0..1, how far the banks have come together. lava: 0..1
const RISE = {
  desert(s, e, side, tight) {
    const a = side * 40, soft = 0.55 * smooth(0, 3.2, e) * (0.35 + 1.3 * noise(s / 13 + a, 1)) + 0.35 * smooth(2, 12, e), dune = smooth(9, 70, e) * (1.0 + 6.5 * Math.pow(edges(s / 95 + a, e / 60), 1.6)) + smooth(90, 280, e) * 7 * waves(s / 140 + a, e / 110); let h = soft + dune;
    if (tight > 0) { const block = Math.round(3 * noise(s / 7.3 + a, 5)) / 3, top = 8.6 + 5.5 * waves(s / 21 + a, 3) + 3.4 * block, jut = 0.45 + 0.8 * (noise(s / 5.1 + a, 9) - 0.35) + 0.5 * noise(s / 2.3, a), f = e - jut, low = 0.34 + 0.16 * noise(s / 11 + a, 17), wall = top * (low * smooth(0.1, 0.9, f) + 0.06 * smooth(0.9, 2.2, f) + (0.78 - low) * smooth(2.0, 2.9, f) + 0.16 * smooth(4, 9, f)) * (1 - 0.92 * smooth(20, 70, e)); h = Math.max(h, 0.30 * smooth(0, 0.9, e) * tight, wall * tight ** 1.3); }
    return h;
  },
  blizzard(s, e, side, tight) {
    const a = side * 40 + 9, bank = (0.95 + 0.6 * noise(s / 9 + a, 1)) * smooth(-0.2, 1.3, e) - 0.35 * smooth(2, 6, e), drift = smooth(4, 40, e) * 3.4 * waves(s / 40 + a, e / 26) + smooth(60, 280, e) * 12 * waves(s / 120 + a, e / 90); let h = bank + drift;
    if (tight > 0) { const top = 5.6 + 2.6 * waves(s / 15 + a, 3), f = e - 0.5 * noise(s / 3.7 + a, 9), wall = top * (0.72 * smooth(0, 1.5, f) + 0.28 * smooth(1.2, 5, f)) * (1 - 0.8 * smooth(14, 50, e)); h = Math.max(h, wall * tight ** 1.2); }
    return h;
  },
  volcano(s, e, side, tight, lava) {
    const a = side * 40 + 21, crumbs = (0.35 + 1.1 * edges(s / 4.3 + a, e / 3.1)) * smooth(0, 1.6, e) * (1 - 0.4 * smooth(5, 30, e)), wide = smooth(14, 80, e) * 5.5 * edges(s / 48 + a, e / 34) + smooth(80, 280, e) * 13 * waves(s / 90 + a, e / 80); let h = crumbs + wide;
    if (lava > 0) { const off = Math.abs(e - riverAt(s, side)), w = riverWide(s, side) * lava; h = mix(h, -0.45, lava * (1 - smooth(w * 0.85, w + 2.4, off))); }
    if (tight > 0) { const block = Math.round(4 * noise(s / 5.7 + a, 5)) / 4, top = 7.4 + 4 * edges(s / 12 + a, 3) + 3.0 * block, f = e - 0.45 - 0.9 * noise(s / 3.1 + a, 9), wall = top * (0.6 * smooth(0, 0.9, f) + 0.08 * smooth(0.9, 2.0, f) + 0.32 * smooth(1.9, 3.4, f)) * (1 - 0.9 * smooth(16, 60, e)); h = Math.max(h, 0.35 * smooth(0, 0.9, e) * tight, wall * tight ** 1.3); }
    return h;
  },
};

// How much lava runs beside the road here: two rivers come down to it at the front, more of it in a stretch of more
export function lavaAt(way, s) { const c = climateAt(way, s), leg = way.legs[c.index]; if (leg.name !== 'volcano') return 0; const from = s - leg.from, left = leg.to - s; return clamp((0.75 * smooth(4, 34, from) * (1 - smooth(120, 190, from)) + 0.30 * smooth(1.0, 1.2, leg.strength) + Math.max(0, c.more)) * smooth(4, 40, left) * smooth(4, 30, from)); }

export function createLand({ air, maps, stones, wear, simple = false, ahead = 8 }) {
  const count = ahead + 2, root = new THREE.Group(); root.name = 'land'; const lots = chance(), shared = { ...air.u, uChance: { value: lots }, uSand: { value: maps.sand }, uSnow: { value: maps.snow }, uCrust: { value: maps.crust }, uRock: { value: maps.rock }, uStones: { value: stones }, uWear: { value: wear }, uBike: { value: new THREE.Vector4(0, -99, 0, 0) }, uHeat: { value: 0 } };
  const index = []; for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS - 1; c++) { const a = r * COLS + c, b = a + COLS; index.push(a, b, a + 1, a + 1, b, b + 1); } const indices = new THREE.BufferAttribute(new Uint16Array(index), 1), thin = []; for (let r = 0; r < ROWS; r += 2) for (let c = 0; c < COLS - 1; c++) { const a = r * COLS + c, b = a + 2 * COLS; thin.push(a, b, a + 1, a + 1, b, b + 1); } const sparse = new THREE.BufferAttribute(new Uint16Array(thin), 1); // (from the fourth piece on, 280 m away, every second row does; the rows where two pieces meet are in both)
  const base = new THREE.ShaderMaterial({ name: 'land', lights: true, vertexShader: VERTEX, fragmentShader: FRAGMENT, defines: { MANY, ...(simple ? { SIMPLE: 1 } : {}) }, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.lights, {}]) });
  const pieces = Array.from({ length: count }, () => {
    const g = new THREE.BufferGeometry(), n = (ROWS + 1) * COLS; g.setIndex(indices); for (const [name, size] of [['position', 3], ['normal', 3], ['aWay', 4], ['aKind', 4]]) { const a = new THREE.BufferAttribute(new Float32Array(n * size), size); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a); }
    const m = base.clone(); m.uniforms = { ...THREE.UniformsUtils.clone(THREE.UniformsLib.lights), ...shared, uThing: { value: Array.from({ length: MANY * 2 }, () => new THREE.Vector4()) }, uMany: { value: 0 } }; const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; mesh.visible = false; mesh.matrixAutoUpdate = false; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 360); root.add(mesh); return { mesh, g, m, k: -99 };
  });
  base.dispose(); let way = null, passes = [], rifts = [], onPiece = () => {}, few = false;
  const tightAt = (s) => { for (const p of passes) if (s > p.s - p.funnel && s < p.s + p.long + p.funnel) { const [r, l] = banksAt(way, s); return clamp((14 - (l - r)) / (14 - 2 * p.half)); } return 0; }, riftAt = (s) => { for (const r of rifts) if (s > r.s - 2 && s < r.s + r.long + 2) return smooth(r.s - 1, r.s + 1, s) * (1 - smooth(r.s + r.long - 1, r.s + r.long + 1, s)); return 0; };
  // everything one needs to know about the road at s, once for a row
  function rowAt(s, to = {}) { const at = placeAt(way, clamp(s, 0, way.length - 1), 0), over = s < 0 ? s : 0; to.s = s; to.x = at.y + Math.sin(at.heading) * over; to.y = at.z; to.z = at.x + Math.cos(at.heading) * over; to.heading = at.heading; const banks = banksAt(way, s); to.right = banks[0]; to.left = banks[1]; const c = climateAt(way, Math.max(0, s)); to.now = way.legs[c.index].name; to.was = way.legs[Math.max(0, c.index - 1)].name; to.change = c.change; to.tight = tightAt(s); to.rift = riftAt(s); to.lava = lavaAt(way, s); return to; }
  const riseAt = (row, e, side) => { const b = RISE[row.now](row.s, e, side, row.tight, row.lava); let h = row.change < 1 ? mix(RISE[row.was](row.s, e, side, row.tight, 0), b, row.change) : b; if (row.rift) h = mix(h, -0.75 - 0.4 * smooth(0, 6, e), row.rift * (1 - smooth(30, 60, e))); return h; };
  const O = {}, spot = (row, d, to) => { const bank = d >= 0 ? row.left : -row.right, side = d >= 0 ? 1 : -1, a = Math.abs(d), e = a - bank, turn = row.heading * (1 - smooth(20, 150, a)), y = e > 0 ? riseAt(row, e, side) : row.rift ? -0.6 * row.rift : 0; to.x = row.x + Math.cos(turn) * d; to.y = row.y + y; to.z = row.z - Math.sin(turn) * d; to.e = e; return to; };
  const R = {}, scratch = new Float32Array((ROWS + 3) * COLS * 3);
  function lay(piece, k) {
    piece.k = k; const s0 = k * PIECE, { g, m, mesh } = piece, pos = g.attributes.position.array, nor = g.attributes.normal.array, wayTo = g.attributes.aWay.array, kind = g.attributes.aKind.array;
    for (let r = -1; r <= ROWS + 1; r++) {
      const row = rowAt(s0 + r * STEP, R), inRow = r >= 0 && r <= ROWS;
      for (let c = 0; c < COLS; c++) {
        const j = c - SIDE.length + 1, u = SIDE[Math.abs(j)], bank = j >= 0 ? row.left : -row.right, d = (u <= BANK ? u * bank / BANK : bank + u - BANK) * (j < 0 ? -1 : 1), at = spot(row, d, O), i = ((r + 1) * COLS + c) * 3; scratch[i] = at.x; scratch[i + 1] = at.y; scratch[i + 2] = at.z;
        if (inRow) { const q = r * COLS + c, w = q * 4; wayTo[w] = row.s; wayTo[w + 1] = d; wayTo[w + 2] = at.e; wayTo[w + 3] = row.lava; const a = NAMES.indexOf(row.was), b = NAMES.indexOf(row.now); kind[w] = kind[w + 1] = kind[w + 2] = 0; kind[w + a] += 1 - row.change; kind[w + b] += row.change; kind[w + 3] = row.tight * smooth(0, 0.5, at.e) * (1 - smooth(14, 26, at.e)); }
      }
    }
    for (let r = 0; r <= ROWS; r++) for (let c = 0; c < COLS; c++) {
      const i = ((r + 1) * COLS + c) * 3, q = (r * COLS + c) * 3, l = c < COLS - 1 ? i + 3 : i, t = c ? i - 3 : i, f = i + COLS * 3, b = i - COLS * 3, ax = scratch[l] - scratch[t], ay = scratch[l + 1] - scratch[t + 1], az = scratch[l + 2] - scratch[t + 2], bx = scratch[f] - scratch[b], by = scratch[f + 1] - scratch[b + 1], bz = scratch[f + 2] - scratch[b + 2];
      let nx = by * az - bz * ay, ny = bz * ax - bx * az, nz = bx * ay - by * ax; const n = Math.hypot(nx, ny, nz) || 1; pos[q] = scratch[i]; pos[q + 1] = scratch[i + 1]; pos[q + 2] = scratch[i + 2]; nor[q] = nx / n; nor[q + 1] = ny / n; nor[q + 2] = nz / n;
    }
    for (const name of ['position', 'normal', 'aWay', 'aKind']) g.attributes[name].needsUpdate = true; const mid = rowAt(s0 + PIECE / 2, R); g.boundingSphere.center.set(mid.x, mid.y, mid.z);
    // what stands or lies on this piece, for its shadows and its edges
    const list = m.uniforms.uThing.value; let n = 0; for (const one of way.things) { if (one.s > s0 + PIECE + 6) break; if (one.s + one.long < s0 - 14 || n >= MANY) continue; const a = list[n * 2], b = list[n * 2 + 1], p = one.across === undefined ? null : placeAt(way, one.s + (one.kind === 'rock' ? one.radius : 0), one.across);
      if (one.kind === 'rock') { a.set(1, p.y, p.x, one.radius); b.set(one.s, one.across, 0, 0); } else if (one.kind === 'ice') { a.set(2, one.s, one.long, one.from); b.set(one.to, 0, 0, 0); } else if (one.kind === 'crack') { a.set(3, one.s, one.long, one.from); b.set(one.to, one.half, 0, 0); } else if (one.kind === 'rift') { a.set(4, one.s, one.long, NAMES.indexOf(way.legs[climateAt(way, one.s).index].name)); b.set(0, 0, 0, 0); } else if (one.kind === 'ramp') { a.set(5, one.s, one.long, one.across); b.set(one.half, 0, 0, 0); } else if (one.kind === 'battery') { a.set(6, p.y, p.x, 1); b.set(one.index, 0, 0, 0); } else continue; n += 1; } m.uniforms.uMany.value = n;
    mesh.visible = true; onPiece(k, s0);
  }
  return { root, uniforms: shared, count,
    set onPiece(fn) { onPiece = fn; },
    use(next) { way = next; passes = way.things.filter((t) => t.kind === 'pass'); rifts = way.things.filter((t) => t.kind === 'rift'); for (const p of pieces) { p.k = -99; p.mesh.visible = false; } },
    // lay what is missing round s; most: at most so many pieces now (one a picture while riding, all of them at the start)
    update(s, most = 1) { const first = Math.floor((s - 14) / PIECE); let done = 0; for (let k = first; k < first + count && done < most; k++) { if (k * PIECE > way.length - PIECE || pieces.some((p) => p.k === k)) continue; const free = pieces.find((p) => p.k < first || p.k >= first + count); if (!free) break; lay(free, k); done += 1; } for (const p of pieces) { const want = p.k - first >= (few ? 2 : 3) ? sparse : indices; if (p.g.index !== want) p.g.setIndex(want); } return done; },
    few(on) { few = on; }, // (close to the rider: see few in jacket-things.js)
    // a battery that is gone takes its light off the ground
    taken(index) { for (const p of pieces) for (let n = 0; n < p.m.uniforms.uMany.value; n++) { const l = p.m.uniforms.uThing.value; if (l[n * 2].x === 6 && l[n * 2 + 1].x === index) l[n * 2].w = 0; } },
    // a place beside the road: s, d metres left of the middle -> { x, y, z, e, heading }
    place(s, d) { const row = rowAt(s, {}), at = spot(row, d, {}); at.heading = row.heading; at.row = row; return at; }, rowAt, tightAt,
    dispose() { lots.dispose(); for (const p of pieces) { p.g.dispose(); p.m.dispose(); } root.removeFromParent(); } };
}

const VERTEX = `
#include <common>
#include <shadowmap_pars_vertex>
attribute vec4 aWay; attribute vec4 aKind; varying vec3 vWorld; varying vec3 vN; varying vec4 vWay; varying vec4 vKind;
void main() {
	vec3 transformed = position, objectNormal = normal; vec3 transformedNormal = normalMatrix * objectNormal; vWorld = position; vN = normal; vWay = aWay; vKind = aKind; vec4 worldPosition = vec4(position, 1.0); gl_Position = projectionMatrix * viewMatrix * worldPosition;
	#include <shadowmap_vertex>
}`;
const FRAGMENT = `
#include <common>
#include <packing>
#include <bsdfs>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
${NOISE_LOOKED}
${ROCK}
${AIR}
varying vec3 vWorld; varying vec3 vN; varying vec4 vWay; varying vec4 vKind;
uniform sampler2D uSand; uniform sampler2D uSnow; uniform sampler2D uCrust; uniform sampler2D uRock; uniform sampler2D uStones; uniform sampler2D uWear; uniform vec4 uThing[MANY * 2]; uniform float uMany; uniform vec4 uBike; uniform float uHeat;
float riverAt(float s, float side) { return 9.0 + 2.2 * sin(s * 0.021 + side * 1.7) + 1.1 * sin(s * 0.057 + side * 4.0); }
float riverWide(float s, float side) { return 2.0 + 0.7 * sin(s * 0.034 + side * 2.2); }
float band(float d, float half_, float px) { return clamp((half_ - abs(d)) / px + 0.5, 0.0, 1.0) * min(1.0, 2.0 * half_ / px); }
vec2 gX; vec2 gY;
vec4 look(sampler2D map, vec2 at, float size) { return textureGrad(map, at / size, gX / size, gY / size); }
// lava that flows: plates of dark skin on yellow and red, drifting; 0 dull .. 1 white hot
vec3 molten(vec2 p, float flow, float heat) { vec2 q = p + vec2(0.0, -flow); float a = textureGrad(uCrust, q / 7.0, gX / 7.0, gY / 7.0).a, b = textureGrad(uCrust, q.yx / 15.0 + 0.3, gY / 15.0, gX / 15.0).a, w = fbm(q * 0.35 + 3.0); float h = clamp(heat * (0.36 + 0.95 * max(a, 0.8 * b) + 0.55 * (w - 0.42)), 0.0, 1.2); return mix(vec3(0.20, 0.010, 0.0), vec3(3.4, 0.62, 0.045), smoothstep(0.05, 0.75, h)) + vec3(3.2, 2.0, 0.42) * smoothstep(0.62, 1.15, h); }
// a lake of it: black plates that drift, fire between them, and here and there a place where it wells up
vec3 crusted(vec2 p, float flow) { vec2 q = p + vec2(0.0, -flow) + 0.35 * vec2(fbm(p * 1.3 + 7.0), fbm(p.yx * 1.3 + 2.0)); float a = textureGrad(uCrust, q / 7.0, gX / 12.0, gY / 12.0).a, w = fbm(q * 0.55 + 3.0), c = a + 1.5 * (w - 0.47); return mix(vec3(0.034, 0.010, 0.006) + vec3(0.13, 0.012, 0.0015) * smoothstep(-0.25, 0.5, c), vec3(4.0, 0.72, 0.050), smoothstep(0.34, 0.80, c)) + vec3(3.4, 2.1, 0.42) * smoothstep(0.80, 1.25, c); }
void main() {
	vec3 N = normalize(vN); vec2 P = vWorld.xz; gX = dFdx(P); gY = dFdy(P); float s = vWay.x, d = vWay.y, e = vWay.z, side = d < 0.0 ? -1.0 : 1.0, far = distance(vWorld, cameraPosition), px = max(0.004, 0.7 * (length(vec2(dFdx(d), dFdy(d))))), pxs = max(0.004, 0.7 * length(vec2(dFdx(s), dFdy(s))));
	vec2 T = normalize(vec2(-0.0001, 1.0)); // the road's way in the world, from how s grows
	{ vec2 g = vec2(dFdx(s) * gY.y - dFdy(s) * gX.y, gX.x * dFdy(s) - gY.x * dFdx(s)); float l = length(g); if (l > 1e-7) T = g / l * sign(gX.x * gY.y - gX.y * gY.x); }
	float broad = vnoise(P / 31.0), rough = fbm(P / 2.7), fine = vnoise(P * 2.1);
	vec3 k = vKind.xyz; k = smoothstep(vec3(0.30), vec3(0.70), k + 0.7 * (rough - 0.5) * 4.0 * k * (1.0 - k)); k /= max(0.001, k.x + k.y + k.z);
	vec3 base = vec3(0.0), glow = vec3(0.0); vec2 tilt = vec2(0.0); float shine = 0.0, wet = 0.0, steep = 1.0 - smoothstep(0.62, 0.86, N.y), wall = clamp(vKind.w, 0.0, 1.0);
	vec4 r1 = vec4(0.5), r2 = r1; vec2 rockTilt = vec2(0.0); vec2 q3 = vec2(0.0); float strata = 0.0, clinker = 0.0, pillars = 0.0; vec4 sandstone = vec4(0.5, 0.0, 0.0, 0.0), basalt = sandstone;
	if (steep + wall > 0.01) { vec2 at = vec2(s, vWorld.y), x = vec2(dFdx(s), dFdx(vWorld.y)), y = vec2(dFdy(s), dFdy(vWorld.y)); vec2 big = mix(vec2(6.1, 4.3), vec2(3.3, 2.1), k.x); r1 = textureGrad(uRock, at / big, x / big, y / big); r2 = textureGrad(uRock, at.yx / 1.7 + 0.3, x.yx / 1.7, y.yx / 1.7); strata = vnoise(vec2(vWorld.y * 1.9 + 0.8 * broad + 0.25 * sin(s * 0.11), s * 0.012));
		float dot_ = max(length(vec2(x.x, y.x)), length(vec2(x.y, y.y))), near_ = 1.0 / (1.0 + dot_ * 14.0); vec2 q = vec2(s + 61.0 * side, vWorld.y), g = grain(q * vec2(2.7, 4.3)) * 0.9 + grain(q.yx * 11.0) * 0.7 * near_;
		if (k.y > 0.003) rockTilt += k.y * ((r1.xy - 0.5) * 2.0 + (r2.xy - 0.5) * 0.9);
		if (k.x > 0.003) { sandstone = beds(q, dot_); rockTilt += k.x * (vec2(-sandstone.z, -sandstone.y * 1.25) + g * 0.85 + (r2.xy - 0.5) * 0.22); }
		q3 = q; if (k.z > 0.003) { basalt = columns(q, dot_, clinker, pillars); rockTilt += k.z * (vec2(-basalt.z, -basalt.y * 1.25) + g * 0.9 + (r1.xy - 0.5) * 1.6 * (1.0 - pillars) * (1.0 - clinker) + (r2.xy - 0.5) * (0.4 + 1.5 * clinker)); } }
	float stone = max(wall, steep);
	if (k.x > 0.003) { // ---- sand
		vec4 a = look(uSand, P, 6.3), b = look(uSand, vec2(0.8 * P.x - 0.6 * P.y, 0.6 * P.x + 0.8 * P.y), 23.0); float tone = 0.6 * a.b + 0.4 * b.b, salt = uHeat * smoothstep(1.0, 9.0, e) ; vec3 c = mix(vec3(0.60, 0.285, 0.105), vec3(0.86, 0.50, 0.235), clamp(0.35 + 1.1 * (tone - 0.42) + 0.55 * (broad - 0.4), 0.0, 1.0)); c = mix(c, c * vec3(0.72, 0.60, 0.52), 0.55 * smoothstep(0.50, 0.72, rough) * smoothstep(0.35, 0.7, vnoise(P / 9.0))); c = mix(c, vec3(0.98, 0.88, 0.72), 0.85 * salt * smoothstep(0.25, 0.6, tone + 0.5 * broad));
		vec3 red = mix(vec3(0.42, 0.130, 0.048), vec3(0.80, 0.375, 0.170), clamp(sandstone.x + 0.25 * (r2.b - 0.5), 0.0, 1.0)); red = mix(red, vec3(0.90, 0.60, 0.36), 0.75 * smoothstep(0.62, 0.86, sandstone.x)); red *= 1.0 - 0.34 * smoothstep(0.52, 0.80, vnoise(vec2(s * 0.85 + 9.0 * side, vWorld.y * 0.07))) * (1.0 - 0.6 * max(0.0, sandstone.y)); red *= 1.0 - 0.72 * sandstone.w; stone *= 1.0 - k.x * 0.90 * smoothstep(0.70, 0.90, N.y + 0.16 * (rough - 0.5)); base += k.x * mix(c, red, stone); tilt += k.x * mix((a.xy - 0.5) * 1.35 + (b.xy - 0.5) * 0.8, vec2(0.0), stone); }
	if (k.y > 0.003) { // ---- snow
		vec4 a = look(uSnow, P, 9.0), b = look(uSnow, P.yx, 27.0); vec3 c = mix(vec3(0.80, 0.825, 0.85), vec3(0.955, 0.96, 0.965), clamp(0.55 + 0.9 * (0.6 * a.b + 0.4 * b.b - 0.5) + 0.25 * (broad - 0.5), 0.0, 1.0)); c = mix(c, mix(vec3(0.42, 0.62, 0.82), vec3(0.80, 0.90, 0.98), clamp(strata * 0.7 + r1.b * 0.6, 0.0, 1.0)), wall * 0.75); base += k.y * c; tilt += k.y * ((a.xy - 0.5) * 1.0 + (b.xy - 0.5) * 0.9) * (1.0 - 0.8 * wall); shine += k.y * a.a * 0.55 * smoothstep(60.0, 4.0, far); }
	if (k.z > 0.003) { // ---- cooled lava, glowing where its skin is open
		vec4 a = look(uCrust, P, 8.0), b = look(uCrust, P.yx, 21.0); vec3 c = mix(vec3(0.020, 0.018, 0.018), vec3(0.105, 0.088, 0.080), clamp(0.7 * a.b + 0.5 * b.b - 0.1, 0.0, 1.0)); vec3 rock = mix(vec3(0.030, 0.030, 0.033), vec3(0.122, 0.119, 0.124), clamp(basalt.x + 0.30 * (r2.b - 0.5), 0.0, 1.0)); rock = mix(rock, mix(vec3(0.046, 0.034, 0.031), vec3(0.112, 0.068, 0.054), clamp(1.6 * vnoise(q3 * vec2(1.7, 2.6)) - 0.5 + 0.5 * (r2.b - 0.5), 0.0, 1.0)), 0.80 * clinker); rock *= 1.0 - 0.80 * basalt.w; c = mix(c, rock, stone); base += k.z * c; tilt += k.z * ((a.xy - 0.5) * 1.5 + (b.xy - 0.5) * 1.2) * (1.0 - stone); wet += k.z * 0.35;
		if (stone > 0.01) { // fire in the cracks of the rock walls, in places, more of it low down
			float place = vnoise(vec2(s / 11.0 + 5.0 * side, vWorld.y / 6.0 + 2.0)) + 0.10 * r1.b + 0.16 * smoothstep(2.4, 0.6, e), there = smoothstep(0.52, 0.74, place) * smoothstep(0.30, 0.72, vnoise(vec2(s / 2.3, vWorld.y / 1.7 + 6.0))); glow += k.z * stone * (there * vec3(2.7, 0.36, 0.028) * max(max(smoothstep(0.40, 0.85, basalt.w) * pillars * 1.1, smoothstep(0.50, 1.0, r1.a) * (1.0 - pillars) * 0.9 * smoothstep(0.46, 0.62, vnoise(q3 * 0.9 + 3.0))), 0.9 * clinker * smoothstep(0.50, 0.95, r2.a)) + smoothstep(0.45, 0.8, place) * vec3(0.040, 0.0055, 0.001)) * (0.78 + 0.22 * sin(uTime * 1.9 + s * 0.4)); }
		float live = smoothstep(0.50, 0.66, vnoise(P / 17.0 + 4.0) + 0.16 * vWay.w) * smoothstep(1.2, 5.0, e) * (1.0 - stone) * (0.75 + 0.25 * sin(uTime * 1.7 + broad * 9.0)); glow += k.z * vec3(3.6, 0.55, 0.05) * live * (0.9 * smoothstep(0.35, 1.0, b.a) + 0.55 * smoothstep(0.5, 1.0, a.a));
		if (vWay.w > 0.0 && e > 0.0) { float off = abs(e - riverAt(s, side)), w = riverWide(s, side) * vWay.w + 0.35 * (rough - 0.5), in_ = 1.0 - smoothstep(w - 0.18, w + 0.10, off); vec3 l = molten(vec2(e * 1.6, s), uTime * 2.6, 1.25 - 0.45 * smoothstep(0.3, 1.0, off / max(w, 0.2))); glow = mix(glow + base * vec3(3.4, 0.95, 0.13) * k.z * (1.0 - 0.75 * stone) * exp(-max(0.0, off - w) / 1.7) * vWay.w, l, in_ * k.z); base *= 1.0 - in_; } }
	base = mix(base, base * mix(vec3(1.0), vec3(0.80, 0.84, 0.92), k.y), 0.0);
	// ---- the road
	float inside = max(0.0, -e), ragged = (rough - 0.5), on = smoothstep(4.62, 4.40, abs(d) + 0.55 * ragged) * smoothstep(-0.05, 0.35, inside + 0.3 * ragged), lie = 0.0; vec2 road = vec2(d, s); vec2 rx = vec2(dFdx(d), dFdx(s)), ry = vec2(dFdy(d), dFdy(s));
	if (on > 0.003) {
		vec4 t = textureGrad(uStones, road / 1.6, rx / 1.6, ry / 1.6), w = textureGrad(uWear, road / 17.0, rx / 17.0, ry / 17.0), w2 = textureGrad(uWear, road.yx / 53.0 + 0.2, rx.yx / 53.0, ry.yx / 53.0); float track = exp(-pow(abs(abs(d) - 1.75) / 0.62, 2.0));
		vec3 tar = mix(vec3(0.045, 0.045, 0.048), vec3(0.205, 0.198, 0.190), t.z) * (0.74 + 0.34 * w.b + 0.30 * (w2.b - 0.4)); tar *= 1.0 - 0.13 * track; tar = mix(tar, vec3(0.018), 0.85 * w.r); vec2 rt = (t.xy - 0.5) * 1.5 * (1.0 - 0.8 * w.r);
		float worn = 0.62 + 0.38 * smoothstep(0.1, 0.55, w.a + 0.25 * t.z), edge = band(abs(d) - 4.12, 0.065, px), dash = band(d, 0.065, px) * smoothstep(0.0, pxs, 3.0 - abs(mod(s, 12.0) - 3.0)); vec3 paint = mix(vec3(0.80, 0.79, 0.74), vec3(0.86, 0.60, 0.12), step(abs(d), 1.0)); float line = max(edge, dash) * worn; tar = mix(tar, paint, line); rt *= 1.0 - 0.5 * line;
		vec3 top = tar; vec2 topTilt = rt; float topWet = 0.30;
		{ // sand blown in from the sides, and thin across it where it lies in the wind
			vec2 q = vec2(d * 0.62, s * 0.085); float veil = fbm(q + vec2(0.0, 3.0)), much = smoothstep(2.3, 4.5, abs(d) + 1.6 * (veil - 0.45)) * 0.92 + 0.45 * smoothstep(0.56, 0.74, veil); much = clamp(much * (0.55 + 0.9 * t.w * (1.0 - t.z)), 0.0, 1.0) * k.x; vec4 a = look(uSand, P, 4.1); top = mix(top, mix(vec3(0.60, 0.31, 0.125), vec3(0.84, 0.50, 0.245), a.b), much); topTilt = mix(topTilt, (a.xy - 0.5) * 0.9, much); topWet *= 1.0 - 0.7 * much; }
		if (k.y > 0.003) { // packed snow with two wheel tracks down to the tar
			float rut = (abs(abs(abs(d) - 1.75) - 0.74 + 0.10 * (vnoise(vec2(s * 0.05, 3.0)) - 0.5)) - 0.05) / 0.17, close = 1.0 - smoothstep(0.15, 0.9, length(ry)); float bare = smoothstep(0.36, 0.62, exp(-rut * abs(rut)) + 0.55 * (vnoise(vec2(d * 1.3, s * 0.14)) - 0.5) + close * 0.42 * (vnoise(vec2(d * 9.0, s * 2.3)) - 0.5) + 0.40 * (w.b - 0.4)) ; vec4 a = look(uSnow, P, 5.0); vec3 c = mix(vec3(0.74, 0.765, 0.79), vec3(0.93, 0.94, 0.95), clamp(0.3 + a.b * 0.8, 0.0, 1.0));
			vec2 press = vec2(0.0); if (rut < 3.6) { // (pressed firm, a wall on each side, what was pushed out lies along it)
				float lump = vnoise(vec2(d * 4.0, s * 1.4)), deep = smoothstep(1.35, 0.25, rut) * (0.62 + 0.38 * smoothstep(0.30, 0.62, vnoise(vec2(s * 0.21, floor(d * 0.5) * 3.7)) + 0.35 * (lump - 0.5))), lip = exp(-pow((rut - 1.95) / 0.75, 2.0)) * (0.35 + 1.1 * lump), wall_ = exp(-pow((rut - 0.95) / 0.42, 2.0)) * sign(d) * sign(abs(d) - 1.75) * sign(abs(abs(d) - 1.75) - 0.74), tread = close * deep * (vnoise(vec2(d * 14.0, s * 7.0)) - 0.5);
				c = mix(c, vec3(0.40, 0.42, 0.445) * (0.86 + 0.40 * a.b + 0.75 * tread), 0.86 * deep); bare *= 0.42 * deep; c = mix(c, tar * 1.5 + vec3(0.050, 0.056, 0.062), bare); c = mix(c, vec3(0.965), 0.80 * clamp(lip, 0.0, 1.0)); c *= 1.0 - 0.34 * exp(-pow((rut - 1.12) / 0.30, 2.0)) * (0.5 + 0.8 * lump); press = vec2(0.95 * wall_ + lip * 0.9 * (lump - 0.5), lip * 0.9 * (0.5 - lump)); } else bare = 0.0;
			top = mix(top, c, k.y); topTilt = mix(topTilt, (a.xy - 0.5) * 0.9 * (1.0 - bare) + rt * bare + press, k.y); topWet = mix(topWet, 0.55 * bare + 0.12, k.y); }
		if (k.z > 0.003) { // ash in the corners, hair cracks with fire under them
			float ash = clamp(smoothstep(2.8, 4.6, abs(d) + 1.8 * (rough - 0.5)) + 0.35 * smoothstep(0.55, 0.8, fbm(vec2(d * 0.5, s * 0.1))), 0.0, 1.0); top = mix(top, mix(tar * 1.25, vec3(0.060, 0.052, 0.050), ash), k.z); topWet = mix(topWet, 0.75, k.z); float hair = smoothstep(0.30, 0.9, w.r) * smoothstep(0.42, 0.6, vnoise(road / 6.0)); glow += on * k.z * hair * vec3(2.6, 0.42, 0.04) * (0.6 + 0.4 * sin(uTime * 2.3 + s)); }
		base = mix(base, top, on); tilt = mix(tilt, topTilt, on); wet = mix(wet, topWet, on); glow *= mix(1.0, 1.0, on); stone *= 1.0 - on; wall *= 1.0 - on; steep *= 1.0 - on; }
	float sun = 1.0, close = 1.0; // sun: what is in no shadow; close: how open to the sky
	// ---- the things on it
	vec2 fallen = -uSun.xz / max(0.18, uSun.y); vec3 warm = vec3(0.0); float mirror = 0.0;
	for (int n = 0; n < MANY; n++) {
		if (float(n) >= uMany) break; vec4 a = uThing[n * 2], b = uThing[n * 2 + 1];
		if (a.x < 1.5) { vec2 q = P - a.yz; float r = a.w; if (dot(q, q) < 30.0) { vec2 c = fallen * 0.95; float u = clamp(dot(q, c) / max(0.001, dot(c, c)), 0.0, 1.0), l = length(q - c * u); sun *= smoothstep(-0.10, 0.16 + 0.35 * u, l - r * (1.0 - 0.32 * u)); close *= mix(0.32, 1.0, smoothstep(r * 0.75, r * 1.9, length(q))); } }
		else if (a.x < 2.5) { float u = s - a.y, rag = 0.55 * (vnoise(vec2(s * 0.9, d * 0.9)) - 0.5) + 0.22 * (fine - 0.5), in_ = min(min(u, a.z - u) * 0.9, min(d - a.w, b.x - d)) + rag; if (in_ > -0.3) { float m = smoothstep(0.0, max(0.05, px), in_) * step(e, 0.0); vec4 c = textureGrad(uCrust, road / 9.0, rx / 9.0, ry / 9.0), f = textureGrad(uRock, road.yx / 5.0, rx.yx / 5.0, ry.yx / 5.0); float vein = smoothstep(0.55, 1.0, c.a) * 0.55 + smoothstep(0.55, 1.0, f.a) * 0.22; vec3 ice = mix(vec3(0.030, 0.16, 0.26), vec3(0.09, 0.36, 0.50), clamp(f.b * 0.9 + 0.3 * broad, 0.0, 1.0)); ice = mix(ice, vec3(0.62, 0.80, 0.90), vein); base = mix(base, ice, m); tilt = mix(tilt, (f.xy - 0.5) * 0.10, m); wet = mix(wet, 0.0, m); mirror = max(mirror, m * (1.0 - 0.5 * vein)); base = mix(base, vec3(0.94, 0.97, 1.0), (1.0 - smoothstep(0.0, 0.22, abs(in_ + 0.04))) * 0.9); } }
		else if (a.x < 3.5) { float u = (s - a.y) / a.z, mid = mix(a.w, b.x, clamp(u, 0.0, 1.0)) + 0.36 * (vnoise(vec2(s * 1.1, 3.0)) - 0.5) + 0.16 * (vnoise(vec2(s * 4.3, 9.0)) - 0.5), slope = (b.x - a.w) / a.z, off = abs(d - mid) / sqrt(1.0 + slope * slope), ends = smoothstep(-0.02, 0.05, u) * smoothstep(1.02, 0.95, u), w = b.y * ends * (0.55 + 0.6 * vnoise(vec2(s * 0.8, 17.0))); float m = smoothstep(w + px, w - 0.06, off) * step(0.01, ends); glow = mix(glow, molten(vec2(d * 2.0, s) * 1.7, uTime * 0.7, 1.15 - 0.35 * off / max(w, 0.05)) * 1.5, m); base = mix(base, base * 0.25, smoothstep(w + 0.5, w, off) * ends); warm += vec3(3.0, 0.62, 0.075) * ends * exp(-max(0.0, off - w) / 0.9); }
		else if (a.x < 4.5) { float u = s - a.y + 0.8 * (vnoise(vec2(d * 0.8, 5.0)) - 0.5) + 0.3 * (vnoise(vec2(d * 3.1, 8.0)) - 0.5), v = a.y + a.z - s + 0.8 * (vnoise(vec2(d * 0.7, 15.0)) - 0.5) + 0.3 * (vnoise(vec2(d * 2.7, 18.0)) - 0.5), in_ = min(u, v); if (in_ > -2.5 && e < 40.0) { float m = smoothstep(0.35, 0.50, in_), lip = smoothstep(-0.1, 0.35, in_) * (1.0 - m); if (a.w > 1.5) { glow = mix(glow, crusted(vec2(s * 0.62, d * 0.52), uTime * 1.1), m); warm += vec3(3.4, 0.72, 0.085) * exp(-max(0.0, 0.4 - in_) / 1.3) * step(in_, 0.5); base = mix(base, vec3(0.02), max(m, lip * 0.8)); } else if (a.w > 0.5) { base = mix(base, mix(vec3(0.05, 0.22, 0.40), vec3(0.010, 0.045, 0.10), smoothstep(0.4, 5.0, in_)), m); base = mix(base, vec3(0.45, 0.70, 0.88), lip); mirror = max(mirror, 0.35 * m); } else { base = mix(base, vec3(0.26, 0.115, 0.045) * (0.6 + 0.8 * rough), m); base = mix(base, vec3(0.22, 0.085, 0.03), lip); close *= mix(1.0, 0.55, m); } tilt = mix(tilt, tilt * 0.4, m); on *= 1.0 - m; } }
		else if (a.x < 5.5) { float u = s - a.y, v = abs(d - a.w); if (u > -1.0 && u < a.z + 3.0) close *= 1.0 - 0.55 * smoothstep(b.x + 0.55, b.x - 0.05, v) * smoothstep(-0.8, 0.1, u) * smoothstep(a.z + 1.6, a.z - 0.1, u); }
		else { vec2 q = P - a.yz; warm += vec3(1.5, 0.80, 0.13) * a.w * mix(exp(-dot(q, q) / 1.3), 0.9 * exp(-dot(q, q) / 0.9) + 0.55 * exp(-length(q) / 1.9), k.y) * (0.85 + 0.15 * sin(uTime * 5.0)); close *= mix(1.0, 0.5, a.w * exp(-dot(q, q) / 0.10)); }
	}
	// the posts' shadows: thin lines, every ${POST} m
	{ float at = (floor(s / ${POST}.0) + 0.5) * ${POST}.0; vec2 q = vec2(s - at, abs(d) - 7.25), l = vec2(dot(fallen, T), dot(fallen, vec2(T.y, -T.x)) * side) * 1.05; float u = clamp(dot(q, l) / max(0.001, dot(l, l)), 0.0, 1.0), c = length(q - l * u); sun *= mix(1.0, smoothstep(0.02, 0.09 + 0.10 * u, c), step(abs(abs(d) - e - 7.0), 0.1) * smoothstep(120.0, 60.0, far)); close *= mix(0.45, 1.0, smoothstep(0.03, 0.22, length(q))); }
	close *= mix(1.0, 0.60 + 0.40 * smoothstep(-0.05, 0.9, abs(e - 0.02)), 0.5 + 0.5 * vKind.w);
	// ---- light
	vec3 side3 = normalize(cross(N, vec3(T.x, 0.0, T.y))), along = cross(side3, N); // two ways in the surface: up or out, and along the road
	if (stone > 0.0) N = normalize(N - (along * rockTilt.x * (dot(along, vec3(T.x, 0.0, T.y)) > 0.0 ? 1.0 : -1.0) + vec3(0.0, 1.0, 0.0) * rockTilt.y * 0.9) * 0.85 * stone * mix(1.0, 0.55, k.y));
	vec2 t2 = tilt; if (on > 0.003) t2 = mix(tilt, vec2(T.y, -T.x) * tilt.x + T * tilt.y, on); N = normalize(N + vec3(t2.x, 0.0, t2.y) * (1.0 - stone));
	float shade = 1.0;
	#ifdef USE_SHADOWMAP
		shade = getShadowMask();
	#endif
	sun *= shade; vec3 V = normalize(cameraPosition - vWorld); float lit = max(0.0, dot(N, uSun)); lit = mix(lit, 0.75 * lit + 0.25 * smoothstep(-0.35, 1.0, dot(N, uSun)), k.y); // (snow lets a little light through)
	vec3 light = uSunLight * lit * sun + mix(uFloorLight, uSkyLight, 0.5 + 0.5 * N.y) * close * (0.60 + 0.40 * shade) + warm * (0.7 + 0.3 * N.y); if (vWay.w > 0.0 && k.z > 0.0) { vec2 far_ = vec2(riverAt(s, 1.0), riverAt(s, -1.0)) + (abs(d) - e) - d * vec2(1.0, -1.0), many = vec2(riverWide(s, 1.0), riverWide(s, -1.0)) / 2.0; many *= many * many; vec3 L3 = vec3(T.y, 0.0, -T.x); vec2 to = vec2(max(0.0, dot(N, L3) * sign(far_.x) * 0.94 + N.y * 0.34), max(0.0, -dot(N, L3) * sign(far_.y) * 0.94 + N.y * 0.34)), reach = max(abs(far_), vec2(3.0)), l = many * mix(to, vec2(0.80), 0.85 * clamp(4.6 - abs(d), 0.0, 1.0) * step(e, 0.0)) * (3.0 * exp(-reach / 5.2) + 1.6 * exp(-reach / 7.0)); // (the wet road takes it from far)
		 light += k.z * vWay.w * vec3(1.0, 0.33, 0.060) * (l.x + l.y) * close * (1.0 - 0.8 * stone); }
	light += border(N, vWorld) * close * (0.4 + 0.6 * shade); light += k.z * stone * close * (0.55 * uSkyLight + vec3(0.36, 0.22, 0.15) * (0.35 + 0.65 * exp(-max(0.0, e) * 0.35)));
	float under = uBike.w * exp(-pow(length(vec2(dot(P - uBike.xy, vec2(T.y, -T.x)) / 0.34, dot(P - uBike.xy, T) / 0.95)), 3.0)); light *= 1.0 - 0.72 * under;
	vec2 tyre = vec2(dot(P - uBike.xy, vec2(T.y, -T.x)) / 0.16, (abs(dot(P - uBike.xy, T)) - 0.73) / 0.27);
	vec3 color = base * light; vec3 H = normalize(V + uSun); float grazing = pow(1.0 - max(0.0, dot(N, V)), 5.0);
	color += uSunLight * sun * lit * wet * (0.30 * pow(max(0.0, dot(N, H)), 22.0) + 1.2 * grazing * pow(max(0.0, dot(N, H)), 60.0)) + uSunLight * sun * shine * smoothstep(0.55, 1.0, dot(N, H)) * 2.4;
	{ vec3 R = reflect(-V, normalize(mix(vec3(0.0, 1.0, 0.0), N, 0.5))); R.y = abs(R.y); vec3 sky = mix(horizon(R), uSkyLight * 1.15, smoothstep(0.0, 0.7, R.y)); color = mix(color, sky, mirror * (0.16 + 0.84 * pow(1.0 - max(0.0, V.y), 4.0))); color += sky * wet * mix(0.16, 0.62, k.z * on) * mix(grazing, 0.05 + 0.95 * grazing, k.z) * (1.0 - mirror) * close; color += uSunLight * mirror * sun * pow(max(0.0, dot(R, uSun)), 220.0) * mix(14.0, 5.0, k.y); }
	color += glow;
	// ---- what the wind drives over the ground: long low veils of sand, snow or ash
	{ vec2 w = normalize(vec2(-0.86, -0.50)); float a = dot(P, vec2(w.y, -w.x)), b = dot(P, w), v = fbm(vec2(a * 0.55 + 3.2 * (vnoise(vec2(b * 0.21 - uTime * 0.9, a * 0.13)) - 0.5) + 1.2 * (vnoise(vec2(b * 0.63 - uTime * 2.1, a * 0.4)) - 0.5), b * 0.036 - uTime * 0.85)), veil = smoothstep(0.44, 0.82, v) * uGust * smoothstep(2.0, 9.0, far) * (1.0 - 0.72 * smoothstep(22.0, 85.0, far)) * (1.0 - stone) * (0.35 + 0.65 * step(e, 14.0)); vec3 c = k.x * vec3(1.05, 0.68, 0.36) + k.y * vec3(1.0, 1.07, 1.15) + k.z * vec3(0.115, 0.108, 0.108); color = mix(color, c * (0.75 + 0.25 * sun), (0.62 + 0.30 * k.y - 0.20 * k.x) * veil); }
	color *= 1.0 - 0.82 * uBike.w * exp(-dot(tyre, tyre)); // (where the tyres stand; over the drifting snow too, or he seems to float)
	color = inAir(color, vWorld);
	gl_FragColor = vec4(color, mix(clamp(11.0 / far, 0.12, 1.0), 1.0, k.x)); // (alpha: how much the rush may pull at it: what is far away does not move by)
	${END}
}`;
