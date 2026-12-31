// GROWTH SPURT: the vine's body. Clear coated film that grows at its tip by turning inside out: the wall lies still, the film comes forward inside at twice the
// tip's pace, runs out of the middle of the tip and rolls over its rim onto the ground. Every point of the skin knows its own place on the film (metres along
// it, and the angle round it), and everything printed on or creased into the film hangs on that place. So the marks do on the screen what the cloth does.
// Three sections as on the project's page: round; three chambers side by side; and a flat one with bamboo rods laid across both faces.
import * as THREE from 'three';
import { bodyAt, BODIES } from './vine-core.js';
import { clamp, dataTexture, dice, field, mix, smooth } from './vine-kit.js';

const NEAR = 0.05, NEARS = 60, FAR = 0.25, ROWS = 214; // the wall's rings stand at fixed places: near the tip every 50 mm, farther back every 250 mm
const NOSE = 20, SIDES = 48, FEW = 20, RODS = 0.0715, WEAVE = 0.0235, TAU = Math.PI * 2;
export const KIND = Object.freeze({ plain: 0, three: 1, bamboo: 2 });

// The film's own surface: fine creases across it, crossing crinkles, soft waves. Height only.
function creases() {
  const n = 512, h = new Float32Array(n * n), random = dice(31), a = field(6, 28, random), b = field(14, 64, random), c = field(48, 18, random);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) h[y * n + x] = 0.5 + 0.34 * (a(x / n * 6, y / n * 28) - 0.5) + 0.12 * (b(x / n * 14, y / n * 64) - 0.5) + 0.1 * (c(x / n * 48, y / n * 18) - 0.5);
  for (let i = 0; i < 210; i++) { // sharp folds, mostly round the tube (along x here), some slanting; steeper on one side
    let y = random() * n; const x0 = Math.floor(random() * n), long = 30 + Math.floor(random() * 150), deep = (0.05 + 0.15 * random()) * (random() < 0.5 ? -1 : 1), bend = (random() - 0.5) * 0.016, wide = 0.8 + 0.9 * random(); let way = (random() - 0.5) * (random() < 0.3 ? 2 : 0.5);
    for (let k = 0; k < long; k++) { way = clamp(way + bend, -1.15, 1.15); y += Math.tan(way); const X = (x0 + k) % n, much = deep * Math.sin(Math.PI * k / long) ** 0.7 * 0.55, c = Math.cos(way) / wide, reach = Math.ceil(7 / c); for (let j = -reach; j <= reach; j++) { const Y = Math.floor(y) + j, d = (Y - y) * c; h[(((Y % n) + n) % n) * n + X] += much * Math.exp(-d * d / (d < 0 ? 11 : 2.6)); } }
  }
  // in two bytes, so that a gentle slope has no steps in it; both are filtered alike, so their sum is right everywhere
  const data = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { const v = 255 * clamp(h[i] * 0.5 + 0.25), hi = Math.min(254, Math.floor(v)); data[4 * i] = hi; data[4 * i + 1] = 255 * clamp(v - hi); data[4 * i + 3] = 255; } return dataTexture(data, n, n);
}

// part: 0 the wall, 1 the rolled tip, 2 the film on its way inside, 3 the strap, 4 the shade on the ground. place: the ring (wall, film, strap, shade) or the share of the roll.
const HEAD = /* glsl */`
attribute vec3 aFilm; uniform sampler2D uRows; uniform vec4 uEnd, uCore, uMood; uniform vec3 uNose; uniform float uKind, uClock; varying vec4 vFilm;
vec4 rowOf(float j) { return texelFetch(uRows, ivec2(int(clamp(j, 0.0, ${ROWS - 1}.0) + 0.5), 0), 0); }
// a section w by t (half sizes) at the angle a; folds: how much film is gathered in, 0 to 1
vec2 section(float a, float w, float t, float folds, float m) {
  float c = cos(a), s = sin(a); vec2 p;
  if (uKind < 0.5) p = vec2(w * c, t * s);
  else if (uKind < 1.5) { float x = sign(c) * pow(abs(c), 0.82), u = abs(x), v = u < 0.37 ? u / 0.37 : (u - 0.685) / 0.315, arc = sqrt(max(0.0, 1.0 - v * v)), high = u < 0.37 ? mix(0.66, 1.0, arc) : v < 0.0 ? mix(0.66, 0.95, arc) : 0.95 * arc; p = vec2(w * x, t * sign(s) * mix(high, pow(abs(s), 0.62), folds)); }
  else { p = vec2(w * sign(c) * pow(abs(c), 0.72), t * sign(s) * pow(abs(s), 0.5)); float hop = m / ${RODS.toFixed(4)}; hop = 2.0 * abs(hop - floor(hop) - 0.5); p.y *= 1.0 - 0.05 * hop * hop * hop * (1.0 - folds); }
  float pleat = 15.0 * a + 1.7 * sin(2.0 * a + 0.7) + 1.2 * sin(3.0 * a + 2.9) + 0.8 * sin(5.0 * a + 4.4), deep = 0.8 + 0.26 * sin(3.0 * a + 1.3) + 0.2 * sin(4.0 * a + 5.1);
  p *= 1.0 + 0.24 * folds * deep * sin(pleat);
  float limp = uMood.y * (1.0 - folds); // little air: the wall caves in between its creases
  p *= 1.0 - limp * (0.035 + 0.05 * sin(m * 23.0 + 2.6 * sin(2.0 * a + 1.0) + 3.0 * sin(m * 3.1)) * (0.6 + 0.4 * sin(3.0 * a + m * 5.0)) + 0.03 * sin(5.0 * a + m * 9.0));
  return p;
}
vec3 film(vec3 f, out vec2 at) {
  float a = f.z; vec4 end = uEnd; float span = uNose.y;
  if (f.x < 0.5) { vec4 r = rowOf(f.y); at = vec2(r.x, a); vec2 p = section(a, r.z, r.w, 0.0, r.x); p.y += uMood.w * sin(uClock * 83.0 + r.x * 7.0 + 2.0 * a); return vec3(p.x, r.y + p.y, -r.x); }
  if (f.x < 1.5) { // round the rim: from the wall forward, over, and back into the middle
    float q = 3.14159265 * f.y, open = 0.5 + 0.5 * cos(q), out1 = sin(q), g = 1.0 - open; float m = end.x + span * f.y; at = vec2(m, a);
    vec2 p = section(a, mix(uCore.x, end.z, open), mix(uCore.y, end.w, open), smoothstep(0.0, 1.0, g), m); float s = end.x + uNose.x * out1 * (1.0 + 0.1 * g * sin(5.0 * a + 1.0)); return vec3(p.x, end.y + uCore.z * g + uNose.z * (s - end.x) + p.y, -s);
  }
  vec4 r = rowOf(f.y); float back = end.x - r.x, m = end.x + span + back, thin = smoothstep(0.0, 0.32, back), low = smoothstep(0.0, 0.5, back); at = vec2(m, a); // the film inside: gathered, lying low in the tube
  float w = mix(uCore.x, 0.052, thin), t = mix(uCore.y, 0.044, thin), y = r.y + mix(uCore.z, 0.03 - 0.42 * r.w, low); t = min(t, r.w * 0.8); w = min(w, r.z * 0.8);
  if (f.x < 2.5) { vec2 p = section(a, w, t, 1.0, m); return vec3(p.x, y + p.y, -r.x); }
  return vec3(a * 0.034, y + 0.012 * sin(m * 5.0) + 0.004 * a, -r.x);
}`;
// The way the skin faces: across the ring's own direction and the film's (rings are laid so that this is outside on the wall, and goes on round the rim).
const PLACE = /* glsl */`
vec2 filmAt, spare; vec3 spot = film(aFilm, filmAt), filmNormal = vec3(0.0, 1.0, 0.0);
if (aFilm.x < 2.5) {
  bool roll = aFilm.x > 0.5 && aFilm.x < 1.5; float next = roll ? 0.02 : 1.0, most = roll ? 1.0 : ${ROWS - 1}.0;
  vec3 round = film(vec3(aFilm.xy, aFilm.z + 0.02), spare) - film(vec3(aFilm.xy, aFilm.z - 0.02), spare), along = film(vec3(aFilm.x, min(most, aFilm.y + next), aFilm.z), spare) - film(vec3(aFilm.x, max(0.0, aFilm.y - next), aFilm.z), spare);
  if (aFilm.x < 0.5) along = -along; vec3 across = cross(along, round); if (dot(across, across) > 1e-16) filmNormal = normalize(across);
}`;

// `less`: a second index over the same points that takes every other one both ways, for the small second view.
function shell(parts) { // [part, rings, first place, last place]
  const film = [], index = [], less = []; let base = 0;
  for (const [part, rings, from, to, sides = SIDES, a0 = 0, a1 = TAU] of parts) {
    for (let j = 0; j < rings; j++) for (let i = 0; i <= sides; i++) film.push(part, from + (to - from) * j / (rings - 1), a0 + (a1 - a0) * i / sides);
    for (let j = 0; j + 1 < rings; j++) for (let i = 0; i < sides; i++) { const a = base + j * (sides + 1) + i, b = a + 1, c = a + sides + 1, d = c + 1; index.push(a, c, b, b, c, d); }
    const js = [], is = []; for (let j = 0; j < rings - 1; j += 2) js.push(j); js.push(rings - 1); for (let i = 0; i < sides; i += 2) is.push(i); is.push(sides);
    for (let j = 0; j + 1 < js.length; j++) for (let i = 0; i + 1 < is.length; i++) { const a = base + js[j] * (sides + 1) + is[i], b = base + js[j] * (sides + 1) + is[i + 1], c = base + js[j + 1] * (sides + 1) + is[i], d = base + js[j + 1] * (sides + 1) + is[i + 1]; less.push(a, c, b, b, c, d); }
    base += rings * (sides + 1);
  }
  const g = new THREE.BufferGeometry(), all = new Float32Array(film); g.setAttribute('aFilm', new THREE.BufferAttribute(all, 3)); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(all.length), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(all.length), 3)); g.setIndex(index); g.userData.less = new THREE.BufferGeometry(); for (const name of ['aFilm', 'position', 'normal']) g.userData.less.setAttribute(name, g.attributes[name]); g.userData.less.setIndex(less); return g;
}

export function createBody({ low = false } = {}) {
  const group = new THREE.Group(), rows = new Float32Array(4 * ROWS), rowMap = new THREE.DataTexture(rows, ROWS, 1, THREE.RGBAFormat, THREE.FloatType); rowMap.needsUpdate = true; const bump = creases();
  const uniforms = { uRows: { value: rowMap }, uEnd: { value: new THREE.Vector4() }, uCore: { value: new THREE.Vector4(0.05, 0.05, 0, 0) }, uNose: { value: new THREE.Vector3(0.1, 0.3, 0) }, uMood: { value: new THREE.Vector4() }, uKind: { value: 0 }, uClock: { value: 0 }, uPrint: { value: new THREE.Color(0.0, 0.035, 0.12) }, uCut: { value: 0 } };
  // clear: [seen straight on, seen from the side]
  const wear = (material, { clear = null, print = false, strap = false, inner = false } = {}) => {
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\n${HEAD}`).replace('#include <beginnormal_vertex>', `${PLACE}\nvec3 objectNormal = filmNormal;`).replace('#include <begin_vertex>', 'vec3 transformed = spot; vFilm = vec4(filmAt, aFilm.x, aFilm.y);')
        .replace('#include <uv_vertex>', '');
      if (material.bumpMap) shader.vertexShader = shader.vertexShader.replace('vFilm = vec4(', `vBumpMapUv = vec2(filmAt.y / ${TAU.toFixed(5)}, filmAt.x * 0.9); vFilm = vec4(`);
      let f = shader.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vFilm; uniform float uKind, uCut; uniform vec3 uPrint; uniform vec4 uMood;
        float across(float a) { float c = cos(a); return sign(c) * pow(abs(c), 0.82); }
        float ring(float m, float every, float half1) { float d = abs(m - floor(m / every + 0.5) * every); return 1.0 - smoothstep(half1 - fwidth(m), half1 + fwidth(m), d); }
        // the stronger threads of the cloth, in both ways; too fine to be seen they are left out
        float thread(float x, float wide1) { float f = fwidth(x), d = abs(x - floor(x / ${WEAVE.toFixed(3)} + 0.5) * ${WEAVE.toFixed(3)}); return (1.0 - smoothstep(wide1 * 0.4, wide1 + f, d)) * (1.0 - smoothstep(0.12, 0.4, f / ${WEAVE.toFixed(3)})) * min(1.0, 1.4 * wide1 / max(wide1, f)); }
        // how far a place of the film is from the nearest seam along it, in metres of film: two between three chambers, one lap on the round body, the two edges of the flat one
        float toSeam(float a) { if (uKind < 0.5) { float d = abs(a - 1.95); return min(d, ${TAU.toFixed(5)} - d) * 0.15; } if (uKind < 1.5) return abs(abs(across(a)) - 0.37) * 0.235; return min(a, ${TAU.toFixed(5)} - a) < 1.57 ? min(a, ${TAU.toFixed(5)} - a) * 0.2 : abs(a - 3.14159) * 0.2; }
        // the film is gathered where it is welded: short folds that stand across the seam and die out beside it
        float pucker(vec2 at) { float d = toSeam(at.y), m = at.x, w = sin(m * 118.0 + 2.4 * sin(m * 19.0) + 1.7 * sin(m * 7.3)) + 0.6 * sin(m * 203.0 + 3.0 * sin(m * 11.0) + 1.0); return 0.0018 * w * exp(-d / (0.03 + 0.016 * sin(m * 41.0))) * smoothstep(0.004, 0.016, d); }`);
      if (print) f = f.replace('#include <color_fragment>', `#include <color_fragment>
        float seamAt = toSeam(vFilm.y), weld = 1.0 - smoothstep(0.009, 0.013, seamAt), pen = uKind > 1.5 ? 0.0 : 1.0 - smoothstep(0.0022, 0.0022 + fwidth(seamAt) + 0.0006, abs(seamAt - 0.0135)); // the weld, and the pen line it was made along
        float mark = ring(vFilm.x, 0.25, 0.0055)${inner ? ' * 0.8' : ''}, tape = uKind < 1.5 ? 0.0 : 1.0 - smoothstep(0.013, 0.013 + fwidth(vFilm.y) * 0.25, abs(abs(cos(vFilm.y)) - 0.36) * 0.3), cloth = ${inner ? '0.0' : 'max(thread(vFilm.x, 0.0012), thread(vFilm.y * 0.15, 0.0012))'};
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93), max(0.4 * cloth, max(pen, tape))); diffuseColor.rgb = mix(diffuseColor.rgb, uPrint, mark);`)
        .replace('#include <normal_fragment_maps>', `vec3 smoothly = normal; vec2 du = dFdx(vBumpMapUv), dv = dFdy(vBumpMapUv); float here = crease(vBumpMapUv); vec2 dents = bumpScale * vec2(crease(vBumpMapUv + du) - here, crease(vBumpMapUv + dv) - here); { float high = pucker(vFilm.xy) * ${inner ? '0.5' : '1.0'}; dents += vec2(dFdx(high), dFdy(high)); } normal = dented(-vViewPosition, normal, dents, faceDirection); float fold = clamp(1.5 * dot(normal - smoothly, vec3(0.35, 0.86, 0.36)), -0.8, 0.8);`)
        .replace('#include <bumpmap_pars_fragment>', `#include <bumpmap_pars_fragment>
        // as three.js does it, but with heights in the scene's own metres, so that a fold is as steep near by as far away
        float crease(vec2 at) { return 2.0 * dot(texture2D(bumpMap, at).xy, vec2(1.0, 1.0 / 255.0)); }
        vec3 dented(vec3 at, vec3 n, vec2 dH, float front) { vec3 sx = dFdx(at), sy = dFdy(at), r1 = cross(sy, n), r2 = cross(n, sx); float det = dot(sx, r1) * front; return normalize(abs(det) * n - sign(det) * (dH.x * r1 + dH.y * r2)); }`);
      if (strap) f = f.replace('#include <color_fragment>', `#include <color_fragment>
        float edge = abs(vFilm.y), stitch = ring(vFilm.x, 0.5, 0.009) * (1.0 - smoothstep(0.62, 0.7, edge)); float weave = 0.75 + 0.25 * sin(vFilm.x * 420.0) * sin(vFilm.y * 26.0); diffuseColor.rgb = mix(diffuseColor.rgb * weave, vec3(0.6), stitch);`);
      if (clear) f = f.replace('#include <opaque_fragment>', `
        float facing = abs(dot(normalize(normal), normalize(vViewPosition))), side = pow(1.0 - facing, 1.9), much = mix(${clear[0].toFixed(3)}, ${clear[1].toFixed(3)}, side); vec3 seen = outgoingLight * mix(0.62, 1.0, side);
        ${print ? 'much += cloth * mix(0.12, 0.2, side) + 0.1 * uMood.y; much = mix(much, max(much, 0.62), abs(fold)); seen = mix(seen, fold > 0.0 ? vec3(0.95, 0.98, 1.0) : 0.35 * seen, abs(fold)); much = mix(much, max(much, 0.5), weld); much = mix(much, 0.92, max(mark, max(pen, tape))); float strain = uMood.z * (0.55 + 0.45 * sin(vFilm.x * 31.0 + 2.0 * sin(vFilm.y * 3.0))); much += 0.34 * strain; seen = mix(seen, vec3(1.0), 0.3 * strain);' : ''}
        vec3 gloss = reflectedLight.directSpecular + reflectedLight.indirectSpecular; much = clamp(much + 0.8 * max(gloss.r, max(gloss.g, gloss.b)), 0.0, 1.0);
        ${inner ? '' : 'much *= smoothstep(0.0, 0.05, vFilm.x);'}
        gl_FragColor = vec4(seen, much);`);
      shader.fragmentShader = f;
    };
    material.customProgramCacheKey = () => `vine body ${clear} ${print} ${strap} ${inner} ${!!material.bumpMap}`; return material;
  };
  const add = (geometry, material, order) => { const m = new THREE.Mesh(geometry, material); m.frustumCulled = false; m.renderOrder = order; group.add(m); return m; };
  const skin = shell([[0, ROWS - NEARS, ROWS - 1, NEARS, FEW], [0, NEARS + 1, NEARS, 0], [1, NOSE, 0, 1]]), film = { color: 0xd6e2e6, roughness: 0.13, metalness: 0, transparent: true, depthWrite: false, bumpMap: bump, bumpScale: 1, envMapIntensity: 1.9 };
  const far = add(skin, wear(new THREE.MeshStandardMaterial({ ...film, side: THREE.BackSide }), { clear: [0.1, 0.46], print: true, inner: true }), 11);
  const strap = add(shell([[3, ROWS, 0, ROWS - 1, 2, -1, 1]]), wear(new THREE.MeshStandardMaterial({ color: 0x050506, roughness: 0.78, side: THREE.DoubleSide, transparent: true, forceSinglePass: true }), { strap: true }), 13);
  const inner = add(shell([[2, 41, 0, 40, 30], [2, ROWS - 40, 40, ROWS - 1, 10]]), wear(new THREE.MeshStandardMaterial({ ...film, side: THREE.DoubleSide, forceSinglePass: true, roughness: 0.24 }), { clear: [0.3, 0.8], print: true, inner: true }), 12);
  const near = add(skin, wear(new THREE.MeshStandardMaterial({ ...film, side: THREE.FrontSide }), { clear: [0.13, 0.9], print: true }), 14);

  // The shade it throws on what it lies on.
  const shade = add(shell([[4, ROWS, 0, ROWS - 1, 4, -1, 1]]), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms, vertexShader: `${HEAD.replace('varying vec4 vFilm;', '')}\nvarying vec2 vAt; varying float vMuch; void main() { vec4 r = rowOf(aFilm.y); float tip = uEnd.x + uNose.x; float x = aFilm.z * (r.z * 1.35 + 0.07) + 0.035, s = aFilm.y < 0.5 ? tip + 0.06 : r.x, low = r.y - r.w; vAt = vec2(aFilm.z, s); vMuch = smoothstep(-0.03, -0.004, low) * (1.0 - smoothstep(0.02, 0.2, low)) * smoothstep(0.0, 0.1, s) * (aFilm.y < 0.5 ? 0.0 : 1.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(x, 0.006, -s, 1.0); }`,
    fragmentShader: 'varying vec2 vAt; varying float vMuch; void main() { float d = abs(vAt.x); gl_FragColor = vec4(0.0, 0.004, 0.01, vMuch * 0.62 * pow(1.0 - d, 1.15)); }' }), 9);

  // Bamboo: rods across the top and the under side, 0.07 apart as on the page's drawing, each held to the film by two narrow strips of cloth (the strips are in the film's print).
  const cane = new THREE.CylinderGeometry(0.0082, 0.0082, 1, 6, 1, true).rotateZ(Math.PI / 2), most = low ? 150 : 260, rods = new THREE.InstancedMesh(cane, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.42 }), most); rods.frustumCulled = false; rods.instanceMatrix.setUsage(THREE.DynamicDrawUsage); group.add(rods);
  { const c = new THREE.Color(), r = dice(9); for (let i = 0; i < most; i++) rods.setColorAt(i, c.setRGB(0.56 + 0.12 * r(), 0.37 + 0.08 * r(), 0.13 + 0.05 * r())); }
  const at = {}, matrix = new THREE.Matrix4(), size = new THREE.Vector3(), spot = new THREE.Vector3(), way = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0);
  let body = null;

  // state: between(state, view) of the core. mood: { cup: 0..1 how far the tip is folded round the little robot }
  function draw(state, time, { cup = state.taking, reduced = false } = {}) {
    const { tip, air } = state, limp = clamp(0.42 * smooth((0.62 - air) / 0.4) + 0.75 * smooth((0.34 - air) / 0.3)), flatten = smooth((0.2 - air) / 0.2), shape = BODIES[state.body].flat || [1, 1];
    const reach = mix(0.105, 0.2, cup) * Math.min(1, tip / 0.3), base = Math.max(0.0001, tip - reach); // where the wall ends and the roll begins
    const read = (s) => { bodyAt(state, s, at); if (s < 0.5) { const k = 1 - smooth(s / 0.5), was = at.tall; at.wide = mix(at.wide, 0.146, k); at.tall = mix(at.tall, 0.146, k); at.y += at.tall - was; } if (flatten > 0) { const was = at.tall; at.tall *= 1 - 0.42 * flatten; at.wide *= 1 + 0.2 * flatten; at.y -= was - at.tall; } if (state.kinked) { const d = (s - (tip - 1.2)) / 0.16, k = Math.exp(-d * d); at.y += 0.1 * k; at.tall *= 1 - 0.62 * k; at.y -= 0.06 * k; at.wide *= 1 + 0.25 * k; } return at; };
    const first = Math.floor(base / NEAR - 1e-6), nearEnd = first - NEARS, second = Math.floor(nearEnd * NEAR / FAR);
    for (let j = 0; j < ROWS; j++) { const s = Math.max(0, j === 0 ? base : j <= NEARS ? (first - j + 1) * NEAR : (second - (j - NEARS) + 1) * FAR); read(s); rows[4 * j] = s; rows[4 * j + 1] = at.y; rows[4 * j + 2] = at.wide; rows[4 * j + 3] = at.tall; }
    rowMap.needsUpdate = true; read(base); const { y, wide, tall } = at, before = read(Math.max(0, base - 0.12)).y;
    uniforms.uEnd.value.set(base, y, wide, tall); uniforms.uCore.value.set(mix(0.05 * Math.sqrt(shape[0]), 0.115, cup), mix(0.045, 0.12, cup), mix(-0.012, 0.03, cup), 0);
    const down = clamp((y - before) / Math.max(0.02, Math.min(0.12, base)), -1.2, 0.3), long = 1.21 * Math.hypot(reach, (wide + tall) / 2) + 0.06; uniforms.uNose.value.set(reach, long, down);
    uniforms.uMood.value.set(air, limp, state.creak, reduced ? 0 : 0.0035 * state.creak); uniforms.uClock.value = time; uniforms.uKind.value = KIND[state.body]; uniforms.uPrint.value.setRGB(0.0, 0.03, 0.11);
    const taut = smooth((air - 0.5) / 0.42), relief = mix(0.036, 0.013, taut) + 0.09 * limp; near.material.bumpScale = relief; far.material.bumpScale = relief; inner.material.bumpScale = 0.05; near.material.roughness = mix(0.22, 0.10, taut) + 0.08 * limp;
    if (body !== state.body) { body = state.body; rods.visible = body === 'bamboo'; }
    if (!rods.visible) return; let n = 0; const put = (x, py, s, l, tilt) => { if (n >= most) return; matrix.compose(spot.set(x, py, -s), way.setFromAxisAngle(X, tilt), size.set(l, 1, 1)); rods.setMatrixAt(n++, matrix); };
    const rodsLong = 1.32; for (let k = Math.floor((base + long) / RODS + 0.45); k >= 0 && n < most - 1; k--) { const m = (k + 0.5) * RODS; if (m < base) { read(m); const l = at.wide * rodsLong; put(0, at.y + at.tall - 0.0135, m, l, 0); if (base - m < 2.5) put(0, at.y - at.tall + 0.012, m, l, 0); }
      else { const q = Math.PI * (m - base) / long, open = 0.5 + 0.5 * Math.cos(q), s = base + reach * Math.sin(q), h = mix(uniforms.uCore.value.y, tall, open) - 0.0125, l = mix(0.2, wide * rodsLong, open), mid = y + down * (s - base); put(0, mid + h, s, l, 0); put(0, mid - h, s, l, 0); } }
    rods.count = n; rods.instanceMatrix.needsUpdate = true;
  }
  const second = (on) => { near.geometry = on ? skin.userData.less : skin; }; // the small second view does with a quarter of the skin
  return { group, draw, second, uniforms, parts: { far, strap, inner, near, shade, rods }, tail: 0.052, dispose() { rowMap.dispose(); bump.dispose(); skin.userData.less.dispose(); } };
}
