// GROWTH SPURT: the paints of the hall's green machine and small makers. Every hard part of the scene wears one material: colour, roughness, metal and glow
// are written into the shape, so a whole machine is drawn in a few strokes. Units are those of vine-core.js; a place (x, y, s) stands at (x, y, -s).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// [colour (linear, as in the hall's own file), roughness, metalness, glow]
const look = (color, rough = 0.32, metal = 0, glow = 0) => Object.freeze({ color, rough, metal, glow });
export const LOOK = Object.freeze({
  white: look([0.72, 0.73, 0.75], 0.24), green: look([0.12, 0.6, 0.008], 0.28), amber: look([1, 0.58, 0.002], 0.32), orange: look([1, 0.13, 0.001], 0.28), red: look([0.76, 0.01, 0.022], 0.28),
  blue: look([0.002, 0.1, 0.74], 0.3), ink: look([0.022, 0.024, 0.03], 0.36), rubber: look([0.03, 0.031, 0.034], 0.78), steel: look([0.5, 0.51, 0.53], 0.36, 1), chrome: look([0.78, 0.79, 0.8], 0.12, 1), grey: look([0.2, 0.21, 0.23], 0.42), pale: look([0.46, 0.48, 0.5], 0.4),
  floor: look([0.034, 0.038, 0.046], 0.34), deck: look([0.020, 0.021, 0.024], 0.55, -1) /* (ribbed rubber: a metalness below zero tells the paint) */, lampCyan: look([0.03, 0.55, 1], 0.4, 0, 2.2), lampGreen: look([0.04, 0.9, 0.14], 0.4, 0, 1.7), lampAmber: look([1, 0.5, 0.03], 0.4, 0, 2), lampRed: look([1, 0.03, 0.02], 0.4, 0, 1.5), lampWhite: look([1, 0.97, 0.92], 0.4, 0, 1.6),
});
export const LIGHT = Object.freeze({ cyan: [0.03, 0.55, 1], green: [0.04, 0.9, 0.14], amber: [1, 0.42, 0.02], white: [0.85, 0.95, 1], red: [1, 0.03, 0.02], dark: [0.02, 0.02, 0.025] });

// A paint that has been in use: chips down to the steel, most of all along broken edges, and dirt (much: 0 to 1). It costs no triangle: the one material draws it, and a glow below zero tells it to.
export const worn = (paint, much = 0.7) => ({ ...paint, glow: -much });
const place = new THREE.Matrix4(), turn = new THREE.Euler(), quat = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1);
// A shape at its place in its paint.
export function dress(geometry, paint, at = [0, 0, 0], rot = null, scale = null) {
  if (geometry.index === null) geometry = indexed(geometry);
  for (const name of Object.keys(geometry.attributes)) if (name !== 'position' && name !== 'normal') geometry.deleteAttribute(name);
  geometry.clearGroups?.(); quat.setFromEuler(turn.set(...(rot || [0, 0, 0]))); geometry.applyMatrix4(place.compose(new THREE.Vector3(...at), quat, scale ? new THREE.Vector3(...scale) : one));
  const n = geometry.attributes.position.count, color = new Float32Array(3 * n), wear = new Float32Array(3 * n);
  for (let i = 0; i < n; i++) { color.set(paint.color, 3 * i); wear[3 * i] = paint.rough; wear[3 * i + 1] = paint.metal; wear[3 * i + 2] = paint.glow; }
  geometry.setAttribute('color', new THREE.BufferAttribute(color, 3)); geometry.setAttribute('wear', new THREE.BufferAttribute(wear, 3)); return geometry;
}
function indexed(geometry) { const n = geometry.attributes.position.count; geometry.setIndex(Array.from({ length: n }, (unused, i) => i)); return geometry; }
export const box = (size, at, paint, { r = 0.012, rot = null, soft = 2 } = {}) => dress(r <= 0 ? new THREE.BoxGeometry(...size) : soft < 2 ? chamfered(size, Math.min(r, ...size.map((v) => v / 2.01))) : new RoundedBoxGeometry(...size, soft, Math.min(r, ...size.map((v) => v / 2.01))), paint, at, rot);
// A box with its edges broken: 44 triangles, where a rounded one has 300.
function chamfered([x, y, z], c) {
  const h = [x / 2, y / 2, z / 2], at = [], normal = [], index = [], face = (points, n) => { const k = at.length / 3, [a, b, d] = points, u = b.map((v, i) => v - a[i]), w = d.map((v, i) => v - a[i]), turnedIn = (u[1] * w[2] - u[2] * w[1]) * n[0] + (u[2] * w[0] - u[0] * w[2]) * n[1] + (u[0] * w[1] - u[1] * w[0]) * n[2] < 0; for (const p of points) { at.push(...p); normal.push(...n); } for (let i = 2; i < points.length; i++) index.push(k, ...(turnedIn ? [k + i, k + i - 1] : [k + i - 1, k + i])); };
  for (let a = 0; a < 3; a++) { const b = (a + 1) % 3, d = (a + 2) % 3; for (const s of [-1, 1]) { const n = [0, 0, 0]; n[a] = s; face([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => { const p = [0, 0, 0]; p[a] = s * h[a]; p[b] = u * (h[b] - c); p[d] = v * (h[d] - c); return p; }), n);
    for (const t of [-1, 1]) { const m = [0, 0, 0]; m[a] = s * Math.SQRT1_2; m[b] = t * Math.SQRT1_2; face([[0, -1], [1, -1], [1, 1], [0, 1]].map(([k, v]) => { const p = [0, 0, 0]; p[a] = s * (h[a] - (k ? c : 0)); p[b] = t * (h[b] - (k ? 0 : c)); p[d] = v * (h[d] - c); return p; }), m); } } }
  for (const s of [-1, 1]) for (const t of [-1, 1]) for (const u of [-1, 1]) { const k = 1 / Math.sqrt(3); face([[s * h[0], t * (h[1] - c), u * (h[2] - c)], [s * (h[0] - c), t * h[1], u * (h[2] - c)], [s * (h[0] - c), t * (h[1] - c), u * h[2]]], [s * k, t * k, u * k]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3)); g.setIndex(index); return g;
}
export const flat = (w, d, at, paint, turned = 0) => dress(new THREE.PlaneGeometry(w, d), paint, at, [-Math.PI / 2, 0, turned]); // lies on the floor: w across, d along
const AXIS = { x: [0, 0, Math.PI / 2], y: [0, 0, 0], z: [Math.PI / 2, 0, 0] };
export const rod = (r, length, axis, at, paint, { sides = 20, r2 = r, open = false } = {}) => dress(new THREE.CylinderGeometry(r2, r, length, sides, 1, open), paint, at, AXIS[axis]);
export const turned = (profile, at, paint, { sides = 36, rot = null } = {}) => dress(new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), sides), paint, at, rot);
export const ball = (r, at, paint, { sides = 24, scale = null } = {}) => dress(new THREE.SphereGeometry(r, sides, Math.round(sides * 0.6)), paint, at, null, scale);
export function join(list) { const made = mergeGeometries(list, false); for (const g of list) g.dispose(); return made; }
const PI6 = Math.PI / 6;
// Slanting warning stripes on a flat piece w by h, amber and black; lies in the plane x, y, its front to +z.
export function stripes(w, h, { pitch = 0.07, lean = 1, a = LOOK.amber, b = LOOK.ink } = {}) {
  const out = [dress(new THREE.PlaneGeometry(w, h), b, [0, 0, 0])], shift = lean * h;
  for (let x = -w / 2 - Math.abs(shift); x < w / 2 + Math.abs(shift); x += pitch) {
    const cut = clip([[x, -h / 2], [x + pitch / 2, -h / 2], [x + pitch / 2 + shift, h / 2], [x + shift, h / 2]], w / 2); if (cut.length < 3) continue;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(cut.flatMap(([u, v]) => [u, v, 0.0015]), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(cut.flatMap(() => [0, 0, 1]), 3)); g.setIndex(cut.slice(2).flatMap((unused, i) => [0, i + 1, i + 2])); out.push(dress(g, a));
  }
  return join(out);
}
function clip(points, half) { // keeps what lies between x = -half and x = half
  for (const side of [-1, 1]) { const out = []; points.forEach((p, i) => { const q = points[(i + 1) % points.length], dp = half - side * p[0], dq = half - side * q[0]; if (dp >= 0) out.push(p); if (dp * dq < 0) { const t = dp / (dp - dq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }); points = out; }
  return points;
}
export const bolt = (r, high, axis, at, paint = LOOK.steel, back = false) => { const g = mergeGeometries([new THREE.CylinderGeometry(r, r, high, 6, 1, true), new THREE.CircleGeometry(r, 6, PI6).rotateX(-Math.PI / 2).translate(0, high / 2, 0)]); return dress(g, paint, at, axis === 'z' ? [back ? -Math.PI / 2 : Math.PI / 2, 0, 0] : axis === 'x' ? [0, 0, back ? Math.PI / 2 : -Math.PI / 2] : null); }; // a six sided head, 18 triangles, that looks along +axis (back: along -axis)
export const move = (geometry, at, rot = null, scale = null) => { quat.setFromEuler(turn.set(...(rot || [0, 0, 0]))); return geometry.applyMatrix4(place.compose(new THREE.Vector3(...at), quat, scale ? new THREE.Vector3(...scale) : one)); };

// The one material. glow: every glowing part times this. feet: for what stands still in the duct: up to twelve places [z, half its length, from how far out, how dark] where something stands on the deck; the deck is darker there, along the
// walls and at the rails' foot, and its rubber has ribs along the way.
export function paintMaterial({ feet = null, ...more } = {}) {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, ...more });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 wear; varying vec3 vWear, vSpotOf, vFaceOf;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vWear = wear; vSpotOf = position; vFaceOf = normal;
      #ifdef USE_INSTANCING
        vSpotOf.z += instanceMatrix[3].z * 1.37; // (no two of a kind are worn alike)
      #endif`);
    if (feet) shader.uniforms.uFeet = { value: feet }; shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
      ${feet ? 'uniform vec4 uFeet[12];' : ''} float ribOf = 0.0; varying vec3 vWear, vSpotOf, vFaceOf; float chipOf = 0.0, dirtOf = 0.0;
      float dots(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
      float cloud(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec2 e = vec2(0.0, 1.0); return mix(mix(mix(dots(i), dots(i + e.yxx), f.x), mix(dots(i + e.xyx), dots(i + e.yyx), f.x), f.y), mix(mix(dots(i + e.xxy), dots(i + e.yxy), f.x), mix(dots(i + e.xyy), dots(i + e.yyy), f.x), f.y), f.z); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { float grain = length(fwidth(vSpotOf)); if (vWear.z < -0.01) { float much = -vWear.z, near = 1.0 - smoothstep(0.004, 0.02, grain), a = cloud(vSpotOf * 9.0 + 3.0), b = cloud(vSpotOf * 74.0), c = cloud(vSpotOf * 3.7 + 9.0), scratch = cloud(vec3(vSpotOf.xy * mat2(0.8, 0.6, -0.6, 0.8) * vec2(9.0, 170.0), vSpotOf.z * 60.0)); vec3 n = abs(normalize(vFaceOf)); float edge = 1.0 - smoothstep(0.80, 0.95, max(n.x, max(n.y, n.z)));
        float high = a * 0.40 + b * 0.60 + 0.20 * edge, from = mix(0.92, 0.74, much), bare = step(0.5, vWear.y); chipOf = max(smoothstep(from, from + 0.05, high), 0.7 * much * smoothstep(0.80, 0.90, scratch) * smoothstep(0.50, 0.70, a)) * near; dirtOf = much * (smoothstep(0.3, 0.8, c) * 0.62 + smoothstep(from - 0.2, from, high) * 0.2 * near);
        diffuseColor.rgb = mix(diffuseColor.rgb * (1.0 - 0.5 * dirtOf), mix(vec3(0.16, 0.155, 0.15), diffuseColor.rgb * 0.62, bare), chipOf); } } // (bare metal has no paint to lose: it is only scratched and stained)
      ${feet ? `if (vFaceOf.y > 0.5 && vSpotOf.y < 0.05) { float x = abs(vSpotOf.x), dark = 1.0; if (x < 0.76) { dark = 1.0 - 0.62 * exp((x - 0.745) / 0.075); for (int i = 0; i < 12; i++) { vec4 q = uFeet[i]; dark *= 1.0 - q.w * (1.0 - smoothstep(0.0, 0.13, abs(vSpotOf.z - q.x) - q.y)) * smoothstep(q.z - 0.1, q.z, x); } } else dark = (1.0 - 0.5 * exp((0.795 - x) / 0.06)) * mix(0.62, 0.86, smoothstep(0.8, 1.35, x));
        if (vWear.y < -0.01) { float turn = vSpotOf.x * 420.0, seen = 1.0 - smoothstep(0.9, 2.6, fwidth(turn)); ribOf = seen * sin(turn); diffuseColor.rgb *= 1.0 + 0.4 * seen * cos(turn); } diffuseColor.rgb *= dark; }` : ''}`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(min(1.0, vWear.x + 0.4 * dirtOf), 0.5, chipOf);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(max(vWear.y, 0.0), 0.8, chipOf);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * max(vWear.z, 0.0);').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse *= 1.0 - 0.85 * step(0.01, vWear.z);'); if (feet) shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif (ribOf != 0.0) normal = normalize(normal + 0.42 * ribOf * viewMatrix[0].xyz);');
  };
  material.customProgramCacheKey = () => (feet ? 'vine paint, still' : 'vine paint'); return material;
}

// Repeatable chance and a soft noise that closes on itself.
export function dice(seed) { let a = seed | 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export function field(w, h, random) { const g = new Float32Array(w * h).map(() => random()); return (x, y) => { const X = ((x % w) + w) % w, Y = ((y % h) + h) % h, i = Math.floor(X), k = Math.floor(Y), u = X - i, v = Y - k, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v), I = (i + 1) % w, K = (k + 1) % h; return (g[k * w + i] * (1 - s) + g[k * w + I] * s) * (1 - t) + (g[K * w + i] * (1 - s) + g[K * w + I] * s) * t; }; }
export function dataTexture(data, w, h, { color = false, repeat = true } = {}) { const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat); t.wrapS = t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; if (color) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; }
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t, smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
