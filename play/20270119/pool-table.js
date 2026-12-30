// Pool Sniper: the table and the lit sign over it, as they stand in the approved pictures of the hall: blue cloth, dark charcoal rails, a white body with a light-blue line of light, slanted white legs. Built from the very numbers the balls bounce on (pool-physics.js: CUSHIONS, POCKETS, TABLE),
// so a ball turns back where the rubber is seen. Metres; three.js axes: a place (x, y) on the table is (x, height, -y) here.
// Everything is worked out here and in pool-hall.js (the hall round it), nothing is loaded. What is invented: tools/studio-play-20270119/pool.md.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { CUSHIONS, POCKETS, TABLE } from './pool-physics.js';
import { GROUND, HALL_TONES, makeHall } from './pool-hall.js';
import { lettering } from './signs.js';

const HX = TABLE.halfLength, HY = TABLE.halfWidth, TAU = Math.PI * 2;
export const BUILD = Object.freeze({ cushion: 0.0508, wood: 0.112, top: 0.0405, floor: GROUND, lamps: Object.freeze([[-0.8, 0.98, 0], [0, 0.98, 0], [0.8, 0.98, 0]]), bulb: 0.085, sign: Object.freeze({ half: 1.08, deep: 0.17, low: 1.02, high: 1.38 }) }); // (sign: the long lit box; its light is worked out as three lamps under it)
const IN = BUILD.cushion, OUT = IN + BUILD.wood, TOP = BUILD.top;
export const COLORS = Object.freeze({ cloth: '#0c4a9c', rail: '#26282b', body: '#e6eaec', plastic: '#1b1c1e', pearl: '#f1f1ec', lamp: '#fff3e2' });
const linear = (hex) => new THREE.Color(hex);

/* ---------- small makers ---------- */
function noise(seed) { let a = seed | 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const texture = (data, w, h, { color = false, format = THREE.RGBAFormat } = {}) => { const t = new THREE.DataTexture(data, w, h, format); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; if (color) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
// noise on a grid that closes on itself: a value for each place between 0 and 1
function field(w, h, random) { const g = new Float32Array(w * h).map(() => random()); return (x, y) => { const X = ((x % w) + w) % w, Y = ((y % h) + h) % h, i = Math.floor(X), k = Math.floor(Y), u = X - i, v = Y - k, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v), I = (i + 1) % w, K = (k + 1) % h; return (g[k * w + i] * (1 - s) + g[k * w + I] * s) * (1 - t) + (g[K * w + i] * (1 - s) + g[K * w + I] * s) * t; }; }

// the cloth's own grain, two sizes in two channels: r the fibres (the picture is 8 cm wide: thousands of short hairs, brushed along the table, over a worsted's fine slanting ribs), g soft clouds
function clothGrain() {
  const n = 512, data = new Uint8Array(n * n * 4), r = noise(11), a = field(n / 2, n / 2, r), c = field(8, 8, r), d = field(24, 24, r), hair = new Float32Array(n * n);
  for (let i = 0; i < 15000; i++) { let x = r() * n, y = r() * n, a = (r() + r() + r() - 1.5) * 0.9; const long = 5 + 15 * r() * r(), much = (r() - 0.5) * 0.5, bent = (r() - 0.5) * 0.06; for (let k = 0; k < long; k++) { hair[((y | 0) & 511) * n + ((x | 0) & 511)] += much * Math.sin(Math.PI * (k + 0.5) / long); x += Math.cos(a) + n; y += Math.sin(a) + n; x %= n; y %= n; a += bent; } }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const k = 4 * (y * n + x), rib = 0.5 + 0.5 * Math.sin((x + y) * TAU * 64 / n), v = 0.28 * a(x / 2, y / 2) + 0.18 * r() + 0.05 * rib + 0.245 + 0.62 * hair[y * n + x]; data[k] = 255 * Math.min(1, Math.max(0, v)); data[k + 1] = 255 * (0.6 * c(x / 64, y / 64) + 0.4 * d(x / 21.333, y / 21.333)); data[k + 3] = 255; }
  return texture(data, n, n);
}
// What years of play leave, over the whole bed: r where it is worn lighter, g chalk
function clothWear() {
  const w = 512, h = 256, data = new Uint8Array(w * h * 4), r = noise(5), soft = field(16, 8, r), fine = field(96, 48, r), worn = new Float32Array(w * h), chalk = new Float32Array(w * h), X = (x) => (x / (2 * HX + 0.12) + 0.5) * w, Y = (y) => (y / (2 * HY + 0.12) + 0.5) * h;
  const streak = (list, ax, ay, bx, by, wide, much) => { const n = Math.ceil(Math.hypot(X(bx) - X(ax), Y(by) - Y(ay)) * 1.5) + 1; for (let i = 0; i <= n; i++) { const u = i / n, cx = X(ax + (bx - ax) * u), cy = Y(ay + (by - ay) * u), R = wide / (2 * HX + 0.12) * w; for (let y = Math.max(0, Math.floor(cy - 2 * R)); y < Math.min(h, cy + 2 * R + 1); y++) for (let x = Math.max(0, Math.floor(cx - 2 * R)); x < Math.min(w, cx + 2 * R + 1); x++) { const d = ((x - cx) ** 2 + (y - cy) ** 2) / (R * R); list[y * w + x] = Math.max(list[y * w + x], much * Math.exp(-d) * Math.sin(Math.PI * Math.min(1, 0.12 + 0.88 * u))); } } };
  for (let i = 0; i < 46; i++) streak(worn, TABLE.headString + (r() - 0.5) * 0.3, (r() - 0.5) * 0.7, TABLE.footSpot + (r() - 0.5) * 0.25, (r() - 0.5) * 0.24, 0.006 + 0.01 * r(), 0.22 + 0.25 * r()); // the breaks
  for (let i = 0; i < 40; i++) { const p = POCKETS[Math.floor(r() * 6)]; streak(worn, p.x - p.ox * 0.5 + (r() - 0.5) * 0.7, p.y - p.oy * 0.4 + (r() - 0.5) * 0.3, p.mouth[0], p.mouth[1], 0.006, 0.15 + 0.25 * r()); }
  for (let i = 0; i < 13; i++) { const x = (r() * 2 - 1) * (HX - 0.1) * (i < 8 ? 0.9 : 1), y = (r() * 2 - 1) * (HY - 0.06), a = r() * TAU, l = 0.008 + 0.03 * r() * r(); streak(chalk, x, y, x + Math.cos(a) * l, y + Math.sin(a) * l, 0.003 + 0.003 * r(), 0.16 + 0.24 * r()); }
  streak(chalk, TABLE.footSpot, 0, TABLE.footSpot + 0.001, 0, 0.02, 0.35);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = y * w + x; data[4 * k] = 255 * Math.min(1, worn[k] * (0.5 + fine(x / 5.333, y / 5.333)) + 0.25 * soft(x / 32, y / 32)); data[4 * k + 1] = 255 * Math.min(1, chalk[k] * (0.6 + 0.6 * fine(x / 3, y / 3))); data[4 * k + 3] = 255; }
  const t = texture(data, w, h); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
/* ---------- outlines ---------- */
// A rectangle, half sizes hx and hy, whose sides are bitten by circles round the pockets. `far`: the circle's part that is taken (true: the far side from the
// middle, for what lies outside; false: the near side, for the bed). Counter-clockwise.
function bitten(hx, hy, radius, far) {
  const points = [], arc = (p, a, b) => { const to = p.angle + (far ? 0 : Math.PI), turn = (v) => Math.atan2(Math.sin(v), Math.cos(v)), from = turn(a - to), end = turn(b - to), n = 26; for (let i = 0; i <= n; i++) { const t = to + from + (end - from) * i / n; points.push([p.x + radius(p) * Math.cos(t), p.y + radius(p) * Math.sin(t)]); } };
  const at = (sx, sy) => POCKETS.find((p) => Math.sign(Math.round(p.x * 10)) === sx && Math.sign(p.y) === sy), pocket = (sx, sy) => { const p = at(sx, sy); return { x: p.x, y: p.y, hole: p.hole, angle: Math.atan2(p.oy, p.ox) }; };
  const onY = (p, y, side) => { const d = Math.sqrt(Math.max(0, radius(p) ** 2 - (y - p.y) ** 2)); return Math.atan2(y - p.y, side * d); }, onX = (p, x, side) => { const d = Math.sqrt(Math.max(0, radius(p) ** 2 - (x - p.x) ** 2)); return Math.atan2(side * d, x - p.x); };
  let p = pocket(-1, -1); arc(p, onX(p, -hx, 1), onY(p, -hy, 1)); p = pocket(0, -1); arc(p, onY(p, -hy, -1), onY(p, -hy, 1)); p = pocket(1, -1); arc(p, onY(p, -hy, -1), onX(p, hx, 1));
  p = pocket(1, 1); arc(p, onX(p, hx, -1), onY(p, hy, -1)); p = pocket(0, 1); arc(p, onY(p, hy, 1), onY(p, hy, -1)); p = pocket(-1, 1); arc(p, onY(p, hy, 1), onX(p, -hx, -1));
  return points;
}
const flat = (geometry) => geometry.rotateX(-Math.PI / 2);
// rounds the light over a body of many small flat faces: where faces meet at less than about 35 degrees they share one normal. Large flat faces keep theirs, and their neighbours take it over at the edge.
function rounded(g) {
  const p = g.attributes.position, n = g.attributes.normal, places = new Map(), key = (i) => `${Math.round(p.getX(i) * 2e4)},${Math.round(p.getY(i) * 2e4)},${Math.round(p.getZ(i) * 2e4)}`, long = (i) => { const f = i - i % 3; let m = 0; for (let k = 0; k < 3; k++) { const a = f + k, b = f + (k + 1) % 3; m = Math.max(m, Math.hypot(p.getX(a) - p.getX(b), p.getZ(a) - p.getZ(b))); } return m > 0.2; };
  for (let i = 0; i < p.count; i++) { const v = [n.getX(i), n.getY(i), n.getZ(i), Math.abs(n.getY(i)) > 0.999 || long(i)], k = key(i), list = places.get(k); if (!list) places.set(k, [v]); else { const same = list.find((o) => o[0] * v[0] + o[1] * v[1] + o[2] * v[2] > 0.9999); if (!same) list.push(v); else same[3] ||= v[3]; } }
  for (let i = 0; i < p.count; i++) { const x = n.getX(i), y = n.getY(i), z = n.getZ(i), near = places.get(key(i)).filter((o) => o[0] * x + o[1] * y + o[2] * z > 0.82), own = near.find((o) => o[0] * x + o[1] * y + o[2] * z > 0.9999); if (own?.[3]) continue; const firm = near.filter((o) => o[3]), from = firm.length ? firm : near; let a = 0, b = 0, c = 0; for (const o of from) { a += o[0]; b += o[1]; c += o[2]; } const l = Math.hypot(a, b, c) || 1; n.setXYZ(i, a / l, b / l, c / l); }
  return g;
}
const path = (points, kind = THREE.Shape) => { const s = new kind(); points.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); return s; };
const roundRect = (hx, hy, r) => { const out = []; for (const [sx, sy, a] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= 12; i++) { const t = (a + i / 12) * Math.PI / 2; out.push([sx * (hx - r) + r * Math.cos(t), sy * (hy - r) + r * Math.sin(t)]); } return out; };
function mesh(positions, index, normals) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3)); if (normals) g.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3)); g.setIndex(index); if (!normals) g.computeVertexNormals(); return g; }

// One cushion: its nose, the two jaws and the round corners between them, pulled back and down to the bed, and up to the rail.
function cushion(nose, jaws) {
  const inward = [-nose.nx, -nose.ny], end = (jaw, tip) => { const away = [jaw.bx - jaw.ax, jaw.by - jaw.ay], l = Math.hypot(...away), d = [away[0] / l, away[1] / l], reach = (IN + 0.002) / (d[0] * inward[0] + d[1] * inward[1]); return [tip[0] + d[0] * reach, tip[1] + d[1] * reach, d]; };
  const A = [nose.ax, nose.ay], B = [nose.bx, nose.by], near = (t) => jaws.find((j) => Math.hypot(j.ax - t[0], j.ay - t[1]) < 1e-6), a = end(near(A), A), b = end(near(B), B), t = [nose.tx, nose.ty], round = 0.007;
  const corner = (p, before, after) => Array.from({ length: 9 }, (unused, i) => { const u = i / 8, q = (1 - u) ** 2, m = 2 * u * (1 - u), s = u * u; return [p[0] + round * (before[0] * q + after[0] * s) + 0 * m, p[1] + round * (before[1] * q + after[1] * s)]; }); // a small parabola
  const line = [[a[0], a[1]], ...corner(A, a[2], t), ...corner(B, [-t[0], -t[1]], b[2]), [b[0], b[1]]], N = line.length;
  const out = line.map((p, i) => { const q = line[Math.max(0, i - 1)], r = line[Math.min(N - 1, i + 1)], x = r[0] - q[0], y = r[1] - q[1], l = Math.hypot(x, y); return [-y / l, x / l]; }), sign = out[Math.floor(N / 2)][0] * inward[0] + out[Math.floor(N / 2)][1] * inward[1] > 0 ? 1 : -1;
  // how far back and how high: under the nose to the bed, the round nose, a little up to the top
  const H = TABLE.nose, profile = [[0.019, 0], [0.0135, 0.006], [0.0062, 0.02], [0.0016, H - 0.0052], [0.0003, H - 0.002], [0, H], [0.0005, H + 0.0017], [0.0019, H + 0.0031], [0.0045, H + 0.0039]], positions = [], index = [];
  // Further back than the corner is round, both sides have met: there the corner is the point where they cross (the side pockets' jaws turn sharply)
  const turned = [A, B].map((tip, k) => { const u = out[k ? N - 2 : 1], v = out[Math.floor(N / 2)], dot = u[0] * v[0] + u[1] * v[1], share = sign / (1 + dot); return { tip, way: [(u[0] + v[0]) * share, (u[1] + v[1]) * share], most: 0.92 * round / Math.sqrt((1 - dot) / (1 + dot)) }; });
  for (const [back, up] of profile) for (let i = 0; i < N; i++) {
    const lean = i === 0 || i === N - 1 ? out[i === 0 ? 1 : N - 2] : out[i], c = i > 0 && i < N - 1 ? turned[i < 10 ? 0 : 1] : null; let x = line[i][0] + lean[0] * sign * back, y = line[i][1] + lean[1] * sign * back;
    if (c && back > c.most) { x = c.tip[0] + c.way[0] * back + (line[i][0] - c.tip[0]) * 0.06; y = c.tip[1] + c.way[1] * back + (line[i][1] - c.tip[1]) * 0.06; } positions.push(x, up, -y);
  }
  for (let k = 0; k + 1 < profile.length; k++) for (let i = 0; i + 1 < N; i++) { const q = k * N + i; index.push(q, q + 1, q + N, q + 1, q + N + 1, q + N); }
  const last = (profile.length - 1) * N, edge = []; for (let i = 0; i < N; i++) edge.push(new THREE.Vector2(positions[3 * (last + i)], -positions[3 * (last + i) + 2])); // the top, one flat piece behind the nose
  const base = positions.length / 3; for (const p of edge) positions.push(p.x, H + 0.0039, -p.y); for (const f of THREE.ShapeUtils.triangulateShape(edge, [])) index.push(base + f[0], base + f[1], base + f[2]);
  const g = mesh(positions, index); const n = g.attributes.normal, mid = Math.floor(N / 2) + 3 * N; // (both windings of a cushion come out the same way round: outward)
  if (n.getX(mid) * nose.nx - n.getZ(mid) * nose.ny < 0) { const i = g.index.array; for (let k = 0; k < base * 0 + i.length; k += 3) { const s = i[k]; i[k] = i[k + 1]; i[k + 1] = s; } g.computeVertexNormals(); }
  const pos = g.attributes.position; for (let i = base; i < pos.count; i++) n.setXYZ(i, 0, 1, 0); for (let k = 0; k < g.index.count; k += 3) { const i = g.index.array; if (i[k] < base) continue; const [p, q, r] = [i[k], i[k + 1], i[k + 2]], up = (pos.getZ(q) - pos.getZ(p)) * (pos.getX(r) - pos.getX(p)) - (pos.getX(q) - pos.getX(p)) * (pos.getZ(r) - pos.getZ(p)); if (up < 0) { i[k + 1] = r; i[k + 2] = q; } }
  return g;
}
// A band swept round a pocket: profile(share of the way round) gives a list of [radius, height].
function band(p, from, to, steps, profile, normalUp = true) {
  const positions = [], uv = [], index = [], first = profile(0.5), N = first.length; let run = [0]; for (let i = 1; i < N; i++) run.push(run[i - 1] + Math.hypot(first[i][0] - first[i - 1][0], first[i][1] - first[i - 1][1]));
  for (let k = 0; k <= steps; k++) { const u = k / steps, a = from + (to - from) * u; profile(u).forEach(([r, h], i) => { positions.push(p.x + r * Math.cos(a), h, -(p.y + r * Math.sin(a))); uv.push((a - from) * p.hole, run[i]); }); }
  for (let k = 0; k < steps; k++) for (let i = 0; i + 1 < N; i++) { const q = k * N + i; if (normalUp) index.push(q, q + N, q + 1, q + 1, q + N, q + N + 1); else index.push(q, q + 1, q + N, q + 1, q + N + 1, q + N); }
  const g = mesh(positions, index); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return g;
}
function merged(list) { // geometries with the same attributes in one
  const names = Object.keys(list[0].attributes), g = new THREE.BufferGeometry(), index = []; let base = 0;
  for (const one of list) { const n = one.attributes.position.count; if (one.index) for (const i of one.index.array) index.push(base + i); else for (let i = 0; i < n; i++) index.push(base + i); base += n; }
  for (const name of names) { const size = list[0].attributes[name].itemSize, all = new Float32Array(base * size); let at = 0; for (const one of list) { all.set(one.attributes[name].array, at); at += one.attributes[name].array.length; } g.setAttribute(name, new THREE.BufferAttribute(all, size)); }
  g.setIndex(index); for (const one of list) one.dispose(); return g;
}

/* ---------- the balls' shadows, worked out for every lit surface ---------- */
export const MOST = 16; // balls
// shared by all materials here and by the balls: where the balls are (w: 1 there, 0 not), where the lamps are, where the camera is allowed to see the lamp
export const makeUniforms = () => ({ uBalls: { value: Array.from({ length: MOST }, () => new THREE.Vector4(0, -9, 0, 0)) }, uLamps: { value: BUILD.lamps.map((l) => new THREE.Vector3(...l)) } });
export const SHADE = /* glsl */`
uniform vec4 uBalls[${MOST}]; uniform vec3 uLamps[3];
const float BALL_R = 0.028575;
// the box holds the lamp's light together over the middle: a pool of light, three times as bright there as along the cushions, and hardly any beyond the rails
float lampFall(vec2 p) { return 1.45 - 1.12 * smoothstep(0.3, 1.2, length(p / vec2(${(HX + 0.1).toFixed(3)}, ${(HY + 0.16).toFixed(3)}))); }
// how much of each lamp the balls leave (xyz), and of the open sky over a surface (w)
vec4 ballShade(vec3 p, vec3 n) {
  vec4 left = vec4(1.0);
  for (int i = 0; i < ${MOST}; i++) {
    vec3 c = uBalls[i].xyz - p; if (uBalls[i].w < 0.5 || dot(c.xz, c.xz) > 0.05) continue; float far2 = dot(c, c); if (far2 < BALL_R * BALL_R * 0.96) continue;
    left.w *= 1.0 - 0.97 * clamp(dot(n, c) / sqrt(far2) * 0.5 + 0.5, 0.0, 1.0) * BALL_R * BALL_R / far2;
    for (int k = 0; k < 3; k++) {
      vec3 l = uLamps[k] - p; float d = length(l); l /= d; float t = dot(c, l); if (t <= 0.0) continue;
      float off = length(c - l * t), soft = ${BUILD.bulb.toFixed(3)} * t / d + 0.0007, cover = 1.0 - smoothstep(BALL_R - soft, BALL_R + soft, off);
      if (k == 0) left.x *= 1.0 - cover; else if (k == 1) left.y *= 1.0 - cover; else left.z *= 1.0 - cover;
    }
  }
  return left;
}`;
const LIGHTS = THREE.ShaderChunk.lights_fragment_begin, SPOT = 'vSpotLightCoord[ i ] ) : 1.0;\n\t\t#endif\n\t\tRE_Direct(';
if (LIGHTS.split(SPOT).length !== 2) throw new Error('Pool table: three.js wrote its spotlights another way.');
const LIT = LIGHTS.replace(SPOT, 'vSpotLightCoord[ i ] ) : 1.0;\n\t\t#endif\n\t\tdirectLight.color *= poolShade[ i ];\n\t\tRE_Direct(');
const ROOM = '0.42'; // how much of the hall's light reaches the table under its box (the launcher, which stands up into it, gets all of it)
// A standard material that also knows the balls' shadows. head: more GLSL before main; color: after the colour is known (change diffuseColor.rgb); rough: after roughnessFactor; under: how much ambient light is left (multiply poolOpen).
function shaded(material, uniforms, { head = '', color = '', rough = '', under = '', balls = true, shine = 1 } = {}, more = {}) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms, more);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPool; varying vec3 vPoolN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPool = (modelMatrix * vec4(position, 1.0)).xyz; vPoolN = mat3(modelMatrix) * normal;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vPool; varying vec3 vPoolN;\n${SHADE}\n${head}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${color}`).replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${rough}`)
      .replace('#include <lights_fragment_begin>', `vec4 poolAll = ${balls ? 'ballShade(vPool, normalize(vPoolN))' : 'vec4(1.0)'}; vec3 poolShade = poolAll.xyz * lampFall(vPool.xz); float poolOpen = poolAll.w;\n${under}\n${LIT}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\nreflectedLight.indirectDiffuse *= ${ROOM} * poolOpen; reflectedLight.indirectSpecular *= 0.8 * poolOpen;${shine < 1 ? ` reflectedLight.directSpecular *= ${shine.toFixed(2)}; reflectedLight.indirectSpecular *= ${shine.toFixed(2)};` : ''} reflectedLight.directDiffuse *= mix(1.0, poolOpen, 0.5);`);
  };
  material.customProgramCacheKey = () => `pool ${head.length} ${color.length} ${rough.length} ${under.length} ${balls} ${shine} ${material.type}`; return material;
}

/* ---------- all of it ---------- */
// sign: the game's name; games: the two names beside it on the lit box
export function makeTable({ scene, renderer, own, lowTier, small, pictures, sign, games }) {
  const uniforms = makeUniforms(), group = new THREE.Group(); group.name = 'table'; scene.add(group);
  const grain = own(clothGrain()), wear = own(clothWear()), put = (geometry, material, more = {}) => { const m = new THREE.Mesh(geometry, material); m.receiveShadow = true; Object.assign(m, more); group.add(m); return m; };

  /* the cloth: bed and cushions */
  const near = CUSHIONS.filter((c) => c.kind === 'nose').map((c) => `d = min(d, length(p - clamp(dot(p - vec2(${c.ax.toFixed(4)}, ${c.ay.toFixed(4)}), vec2(${c.tx.toFixed(5)}, ${c.ty.toFixed(5)})), 0.0, ${c.length.toFixed(4)}) * vec2(${c.tx.toFixed(5)}, ${c.ty.toFixed(5)}) - vec2(${c.ax.toFixed(4)}, ${c.ay.toFixed(4)})));`).join(' ');
  const clothMaterial = own(shaded(new THREE.MeshStandardMaterial({ color: linear(COLORS.cloth), roughness: 0.94, metalness: 0, envMapIntensity: 0.55 }), uniforms, {
    head: `uniform sampler2D uGrain, uWear; float noseFar(vec2 p) { float d = 1.0; ${near} return d; }`,
    color: `vec3 clothN = normalize(vPoolN); vec2 clothAt = vec2(vPool.x, -vPool.z), clothUv = (abs(clothN.y) > 0.6 ? clothAt : vec2(clothAt.x + clothAt.y, vPool.y * 1.4)) / 0.078;
      vec4 clothGrain = texture2D(uGrain, clothUv, -0.7), clothSoft = texture2D(uGrain, clothUv * 0.085 + 0.31), clothOld = texture2D(uWear, clothAt / vec2(${(2 * HX + 0.12).toFixed(4)}, ${(2 * HY + 0.12).toFixed(4)}) + 0.5);
      float clothBed = step(vPool.y, 0.003), clothFibre = clothGrain.r - 0.5; diffuseColor.rgb *= 1.0 + 0.95 * clothFibre + 0.16 * (clothSoft.g - 0.5) + 0.1 * clothOld.r * clothBed;
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.3, 0.45, 0.62), clothOld.g * 0.055 * clothBed);
      vec2 clothSpot = abs(clothAt - vec2(${TABLE.footSpot.toFixed(4)}, 0.0)), clothHead = abs(clothAt - vec2(${TABLE.headSpot.toFixed(4)}, 0.0)); float clothMark = 1.0 - smoothstep(0.0076, 0.0084, min(length(clothSpot), length(clothHead)));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.012, 0.014, 0.02) * (1.0 + clothFibre), clothMark * clothBed * 0.86);`,
    shine: 0.4, // the nap: seen flat along the cloth it catches the light
    under: `float clothRim = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 3.0); poolShade *= 1.0 + 0.5 * clothRim; float clothFar = noseFar(clothAt), clothDip = clothBed * exp(-max(0.0, clothFar) / 0.016); poolOpen *= 1.0 - 0.62 * clothDip; poolShade *= 1.0 - 0.28 * clothDip; float clothSide = (1.0 - clothBed) * smoothstep(0.45, -0.5, clothN.y) * step(0.0005, vPool.y); totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.96, 0.9) * 0.28 * clothSide * (0.35 + 0.65 * smoothstep(0.0, 0.03, vPool.y)); float clothTop = (1.0 - clothBed) * smoothstep(0.55, 0.95, clothN.y), clothNose = (1.0 - clothBed) * exp(-abs(clothFar) / 0.0035) * smoothstep(-0.1, 0.5, clothN.y); float clothBack = clothTop * smoothstep(0.004, 0.05, clothFar); poolShade *= (1.0 - 0.16 * clothTop - 0.34 * clothBack) * (1.0 + 0.9 * clothNose); poolOpen *= 1.0 - 0.4 * clothBack; float clothHole = 1.0; ${POCKETS.map((p) => `clothHole = min(clothHole, (length(clothAt - vec2(${p.x.toFixed(4)}, ${p.y.toFixed(4)})) - ${p.hole.toFixed(4)}) / 0.02);`).join(' ')} float clothEdge = clothBed * (1.0 - smoothstep(-0.2, 1.0, clothHole)); poolOpen *= 1.0 - 0.4 * clothEdge; poolShade *= 1.0 - 0.35 * clothEdge;`,
  }, { uGrain: { value: grain }, uWear: { value: wear } }));
  const roll = 0.007, bed = flat(new THREE.ShapeGeometry(path(bitten(HX + IN + 0.004, HY + IN + 0.004, (p) => p.hole + roll, false)))); bed.deleteAttribute('uv');
  const lips = POCKETS.map((p) => { const middle = Math.atan2(p.oy, p.ox) + Math.PI, g = band(p, middle - 2.1, middle + 2.1, 44, () => [0, 1, 2, 3, 4, 5].map((i) => { const a = i / 5 * Math.PI / 2; return [p.hole + roll * (1 - Math.sin(a)), -roll * (1 - Math.cos(a))]; }).concat([[p.hole, -0.026]]), true); g.deleteAttribute('uv'); return g; });
  const noses = CUSHIONS.filter((c) => c.kind === 'nose'), jaws = CUSHIONS.filter((c) => c.kind === 'jaw');
  put(own(merged([bed, ...lips, ...noses.map((n) => cushion(n, jaws))])), clothMaterial, { name: 'cloth' });

  /* the rails: dark charcoal, softly rounded, with the fine grain of a coated board */
  const railMaterial = own(shaded(new THREE.MeshStandardMaterial({ color: linear(COLORS.rail), roughness: 0.32, metalness: 0, envMapIntensity: 1.1 }), uniforms, {
    head: 'uniform sampler2D uGrain;',
    color: `vec4 railGrain = texture2D(uGrain, (abs(normalize(vPoolN).y) > 0.6 ? vPool.xz : vec2(vPool.x + vPool.z, vPool.y)) * 7.0); diffuseColor.rgb *= 0.82 + 0.36 * railGrain.r;`,
    rough: 'roughnessFactor += 0.16 * (railGrain.r - 0.5);', under: 'totalEmissiveRadiance += diffuseColor.rgb * vec3(0.3, 0.35, 0.38) * (1.0 - smoothstep(0.35, 0.95, abs(normalize(vPoolN).y)));', // (the hall's light on its sides)
  }, { uGrain: { value: grain } }));
  const rails = path(roundRect(HX + OUT - 0.012, HY + OUT - 0.012, 0.1)); rails.holes.push(path(bitten(HX + IN + 0.0065 + 0.006, HY + IN + 0.0065 + 0.006, (p) => p.hole + 0.026, true).reverse(), THREE.Path));
  const rail = flat(new THREE.ExtrudeGeometry(rails, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 5, curveSegments: 1 })); rail.translate(0, TOP - 0.072, 0); rail.deleteAttribute('uv'); rounded(rail);
  const parts = [rail], low = -0.036, tall = 0.2, edge = low - tall, bodyX = HX + OUT - 0.018, bodyY = HY + OUT - 0.018, round = 0.095;
  const boxed = (w, h, d, r = 0.003) => { const g = new RoundedBoxGeometry(w, h, d, 2, r); g.deleteAttribute('uv'); return g; }, plate = new THREE.ShapeGeometry(path(roundRect(bodyX - 0.004, bodyY - 0.004, round))); plate.rotateX(Math.PI / 2); plate.translate(0, edge + 0.004, 0); plate.deleteAttribute('uv'); parts.push(plate); // (the dark underside)

  /* the white body, a thin shell round the pockets' bags, with the light of its line on it; the legs: two flat bars side by side, slanted, with a pin between them and a dark foot */
  const shell = (x, y, r, wide, from, to) => { const ring = path(roundRect(x, y, r)); ring.holes.push(path(roundRect(x - wide, y - wide, r - wide).reverse(), THREE.Path)); const g = flat(new THREE.ExtrudeGeometry(ring, { depth: to - from, bevelEnabled: false, curveSegments: 1 })); g.translate(0, from, 0); g.deleteAttribute('uv'); return rounded(g); };
  const white = [shell(bodyX, bodyY, round, 0.007, edge, low + 0.004)], LEG = [HX - 0.2, HY - 0.06], long = edge - BUILD.floor - 0.05, tilt = 0.13;
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    const add = (g, list, x, y, z, lean = tilt) => { g.translate(x, y, z); if (lean) g.rotateZ(sx * lean); g.translate(sx * LEG[0], edge - 0.012, sy * LEG[1]); list.push(g); }; // (they lean out along the table)
    for (const side of [-1, 1]) add(boxed(0.052, long / Math.cos(tilt), 0.017), white, 0, -long / 2 / Math.cos(tilt), side * 0.043); add(boxed(0.16, 0.016, 0.15), white, 0, -0.002, 0, 0);
    const pin = new THREE.CylinderGeometry(0.0095, 0.0095, 0.13, 16); pin.rotateX(Math.PI / 2); pin.deleteAttribute('uv'); add(pin, white, 0, -long * 0.52, 0);
    add(boxed(0.13, 0.013, 0.14), white, sx * Math.tan(tilt) * long, -long, 0, 0); const foot = new THREE.CylinderGeometry(0.036, 0.042, 0.032, 24); foot.deleteAttribute('uv'); add(foot, parts, sx * Math.tan(tilt) * long, -long - 0.022, 0, 0);
  }
  put(own(merged(parts)), railMaterial, { name: 'rails', castShadow: false });
  const lineGlsl = `vec3(${linear(HALL_TONES.line).toArray().map((v) => v.toFixed(4)).join(', ')})`, bodyMaterial = own(shaded(new THREE.MeshStandardMaterial({ color: linear(COLORS.body), roughness: 0.42, metalness: 0, envMapIntensity: 1.1 }), uniforms, {
    balls: false, under: `float bodyUp = vPool.y - ${edge.toFixed(4)}; poolShade *= 0.12; poolOpen *= bodyUp > 0.0 ? 1.0 - 0.45 * smoothstep(0.15, 0.2, bodyUp) : 0.72; totalEmissiveRadiance += diffuseColor.rgb * (bodyUp > 0.0 ? 0.09 : 0.045) + diffuseColor.rgb * ${lineGlsl} * (bodyUp > 0.0 ? 0.55 * exp(-bodyUp / 0.035) + 0.05 : 0.36 * exp(bodyUp / 0.09));`,
  }));
  put(own(merged(white)), bodyMaterial, { name: 'body' });
  put(own(shell(bodyX + 0.007, bodyY + 0.007, round + 0.007, 0.012, edge - 0.004, edge + 0.008)), own(new THREE.MeshBasicMaterial({ color: linear('#6fcdf8').multiplyScalar(1.5) })), { name: 'line', receiveShadow: false });

  /* the sights: 18 small round ones, a quarter and an eighth of the way along */
  const sights = [], gem = (x, y) => { const g = flat(new THREE.CircleGeometry(0.0058, 20)); g.translate(x, TOP + 0.00025, -y); g.deleteAttribute('uv'); sights.push(g); };
  for (const s of [-1, 1]) { for (const k of [-3, -2, -1, 1, 2, 3]) gem(k * HX / 4, s * (HY + IN + 0.052)); for (const k of [-1, 0, 1]) gem(s * (HX + IN + 0.052), k * HY / 2); }
  put(own(merged(sights)), own(shaded(new THREE.MeshStandardMaterial({ color: linear(COLORS.pearl), roughness: 0.24, envMapIntensity: 1.2 }), uniforms)), { name: 'sights' });

  /* the pockets: a lip of black plastic let into the rail, and a ribbed cup under it */
  const plastic = own(shaded(new THREE.MeshStandardMaterial({ color: linear(COLORS.plastic), roughness: 0.46, side: THREE.DoubleSide, envMapIntensity: 1 }), uniforms, {
    head: 'uniform sampler2D uGrain; varying vec2 vPoolUv;',
    color: `vec4 hide = texture2D(uGrain, vPoolUv * 9.0); diffuseColor.rgb *= 0.86 + 0.28 * hide.r; float rib = smoothstep(0.25, 0.75, abs(fract(vPool.y / 0.0125) - 0.5) * 2.0); diffuseColor.rgb *= vPool.y < 0.006 ? (0.45 + 1.25 * rib) * mix(1.0, 0.2, clamp(-vPool.y / 0.11, 0.0, 1.0)) : 1.0;`,
    under: 'float bag = clamp(-vPool.y / 0.1, 0.0, 1.0); poolOpen *= mix(1.0, 0.12, bag); poolShade *= mix(1.0, 0.25, bag);',
  }, { uGrain: { value: grain } }));
  const compile = plastic.onBeforeCompile; plastic.onBeforeCompile = (shader) => { compile(shader); shader.vertexShader = shader.vertexShader.replace('varying vec3 vPool;', 'varying vec3 vPool; varying vec2 vPoolUv;').replace('vPool = ', 'vPoolUv = uv; vPool = '); };
  const lipOf = (p) => { // rounded over the edge of the rail; it sinks between the cushions at both ends
    const middle = Math.atan2(p.oy, p.ox), half = p.kind === 'corner' ? 2.02 : 1.62, H = TOP + 0.0012; return band(p, middle - half, middle + half, 64, (u) => { const s = Math.min(1, Math.min(u, 1 - u) / 0.07), drop = (1 - s * s * (3 - 2 * s)) * 0.012, h = p.hole; return [[h + 0.0015, -0.05], [h + 0.0008, 0.012], [h + 0.0006, H - 0.0075], [h + 0.0016, H - 0.0035], [h + 0.0045, H - 0.0007], [h + 0.0085, H], [h + 0.0175, H - 0.0002], [h + 0.0212, H - 0.0013], [h + 0.0262, H - 0.0024], [h + 0.0276, TOP - 0.006]].map(([r, y], i) => [r, i < 2 ? y : y - drop]); }); };
  const bagOf = (p) => band(p, 0, TAU, 40, () => [[p.hole + 0.0012, -0.014], [p.hole + 0.001, -0.05], [p.hole - 0.003, -0.09], [p.hole - 0.011, -0.125], [p.hole - 0.025, -0.15], [p.hole - 0.045, -0.162], [0.0005, -0.166]].map(([r, y]) => [r, y]));
  const bags = POCKETS.map(bagOf); for (const b of bags) { const u = b.attributes.uv; for (let i = 0; i < u.count; i++) u.setY(i, u.getY(i) + 1); }
  put(own(merged([...POCKETS.map(lipOf), ...bags])), plastic, { name: 'pockets' });

  /* the long lit sign over the table: a white box, the game's name between the two games on both long sides, light under it, on two thin rods */
  const lamp = new THREE.Group(), S = BUILD.sign, wide = 2 * S.half - 0.05, high = S.high - S.low - 0.05, pane = document.createElement('canvas'), W = 1536, H = Math.round(W * high / wide); lamp.name = 'lamp'; scene.add(lamp); pane.width = W; pane.height = H + 16;
  { const g = pane.getContext('2d'), tones = HALL_TONES; g.fillStyle = '#fff'; g.fillRect(0, 0, W, H + 16); const fields = [[games[0], 0, 0.205, tones.amber, '#17130d'], [sign, 0.205, 0.795, tones.mural, '#ffffff'], [games[1], 0.795, 1, tones.red, '#ffffff']];
    for (const [text, a, b, back, ink] of fields) {
      const x = a * W + 5, w = (b - a) * W - 10; g.fillStyle = back; g.beginPath(); g.roundRect(x, 5, w, H - 10, 20); g.fill(); const light = g.createRadialGradient(x + w / 2, H / 2, 10, x + w / 2, H / 2, w * 0.6); light.addColorStop(0, 'rgba(255,255,255,0.22)'); light.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = light; g.fill();
      const svg = lettering(text, { pen: 21 }), [, , vw, vh] = svg.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number), k = Math.min(w * 0.84 / vw, H * 0.56 / vh); g.save(); g.translate(x + w / 2 - vw * k / 2, H / 2 - vh * k / 2); g.scale(k, k); g.translate((vh - 100) / 2, (vh - 100) / 2); g.strokeStyle = ink; g.lineWidth = 21; g.lineCap = g.lineJoin = 'round'; if (ink === '#ffffff') { g.shadowColor = 'rgba(255,255,255,0.75)'; g.shadowBlur = 16; }
      for (const [, d, at] of svg.matchAll(/<path d="([^"]+)" transform="translate\(([-\d.]+) 0\)"/g)) { const one = new Path2D(); one.addPath(new Path2D(d), new DOMMatrix([1, 0, 0, 1, +at, 0])); g.stroke(one); } g.restore();
    } }
  const words = own(new THREE.CanvasTexture(pane)); words.colorSpace = THREE.SRGBColorSpace; words.anisotropy = 8; words.generateMipmaps = true; words.minFilter = THREE.LinearMipmapLinearFilter;
  const face = (turn) => { const g = new THREE.PlaneGeometry(wide, high), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setY(i, (16 + u.getY(i) * H) / (H + 16)); g.translate(0, (S.low + S.high) / 2, S.deep + 0.0015); if (turn) g.rotateY(Math.PI); return g; }, shine = new THREE.PlaneGeometry(wide, 2 * S.deep - 0.04); shine.rotateX(Math.PI / 2); shine.translate(0, S.low - 0.0015, 0); { const u = shine.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, 0.5, 5 / (H + 16)); }
  const lit = own(new THREE.MeshBasicMaterial({ map: words, toneMapped: false, transparent: true })), casing = own(new THREE.MeshStandardMaterial({ color: linear('#f2f5f6'), roughness: 0.35, emissive: linear('#dfe8ec'), emissiveIntensity: 0.3, envMapIntensity: 0.8, transparent: true })); // (transparent always, so that its first fading does not have to wait for new shaders)
  const hung = [new RoundedBoxGeometry(2 * S.half, S.high - S.low, 2 * S.deep, 4, 0.03)]; hung[0].translate(0, (S.low + S.high) / 2, 0); for (const x of [-0.62, 0.62]) { const g = new THREE.CylinderGeometry(0.006, 0.006, 2.3, 10); g.translate(x, S.high + 1.14, 0); hung.push(g); } for (const g of hung) if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]);
  lamp.add(new THREE.Mesh(own(merged(hung)), casing), new THREE.Mesh(own(merged([face(false), face(true), shine])), lit)); lamp.children[1].renderOrder = 1;

  /* the hall round it: what stands behind everything, what is mirrored, what lights the shadows */
  const hall = makeHall({ pictures, scene, renderer, own, lowTier, small, lamp: COLORS.lamp, body: { hx: bodyX, hy: bodyY, low: edge, high: TOP, rail: low, legs: [LEG[0] + Math.tan(tilt) * long / 2, LEG[1]] } });

  /* and its light. Three lamps, each with the shadow of the launcher; the balls' shadows are worked out in the surfaces themselves */
  const lights = BUILD.lamps.map(([x, y, z], i) => { const l = new THREE.SpotLight(linear(COLORS.lamp), 3.05, 0, 1.15, 0.5, 2); l.position.set(x, y, z); l.target.position.set(x, 0, z); l.castShadow = true; l.shadow.mapSize.set(lowTier ? 512 : 1024, lowTier ? 512 : 1024); l.shadow.camera.near = 0.3; l.shadow.camera.far = 2.4; l.shadow.bias = -0.0008; l.shadow.normalBias = 0.0022; l.shadow.radius = 2; l.name = `lamp_${i}`; scene.add(l, l.target); return l; });
  const sky = new THREE.HemisphereLight(0xbccfd8, 0x40535e, 0.62); scene.add(sky);
  // seen: 0 to 1, how much of the lamp is there; from above it would hide the table, so it fades while the camera climbs past it
  let seen = 1; const showLamp = (v) => { if (v === seen) return; seen = v; lamp.visible = v > 0.01; for (const m of [lit, casing]) m.opacity = v; };
  return { group, lamp, showLamp, uniforms, lights, picture: hall.picture, sky, materials: { cloth: clothMaterial, rail: railMaterial, body: bodyMaterial, plastic } };
}
