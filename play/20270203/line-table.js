// The machine HOLD THE LINE. The game's metres are the cars' own; the hall's table is drawn K times as large, so that the course fits it.
// The hall round it and what everything glossy mirrors come from light-hall.js (place `line`): the picture was taken from the middle of this very table.
import * as THREE from 'three';
import { FLOOR, PAINT, bodies, bodyMaterial } from './line-track.js';

export const K = 7.4;
// metres of the hall: this machine's place, its turn (degrees), the table's top
const AT = [3.4, 16.35], TURN = -38, TOP = 0.86;
// the point of the hall where the game's 0, 0, 0 is, when `middle` of the course lies in the middle of the table
export function placeOf(middle) { const c = Math.cos(TURN * Math.PI / 180), s = Math.sin(TURN * Math.PI / 180); return { origin: [AT[0] + (middle[1] * s - middle[0] * c) / K, AT[1] - (middle[0] * s + middle[1] * c) / K, TOP], turn: TURN, unit: K }; }
export const FIELD = [2.5 * K, 1.5 * K], CONSOLE = { y: -(0.81 + 0.20) * K, up: (0.845 - TOP) * K, tilt: 13 * Math.PI / 180, wide: 1.5 * K, deep: 0.44 * K, faders: [-0.485, -0.185, 0.115].map((x) => x * K), travel: 0.13 * K, button: 0.50 * K };
export const COLOURS = Object.freeze({ p: [0.86, 0.02, 0.03], i: [1.0, 0.50, 0.0], d: [0.0, 0.33, 0.86] });

export function buildTable({ own, middle, mirror = null, surface = null }) {
  const root = new THREE.Group(); root.position.set(middle[0], 0, -middle[1]); const [fw, fd] = FIELD, plastic = own(bodyMaterial()), RAIL = [0.52, 0.525, 0.53];
  const add = (geometry, material, { cast = false, receive = true, at = null } = {}) => { const mesh = new THREE.Mesh(own(geometry), own(material)); mesh.castShadow = cast; mesh.receiveShadow = receive; if (at) mesh.position.set(...at); root.add(mesh); return mesh; };

  // ---- the table: the blue field, the white bank round it, the body ----
  const field = new THREE.PlaneGeometry(fw, fd); field.rotateX(-Math.PI / 2); const blue = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, envMap: mirror, envMapIntensity: 0.30 }); // (little of the hall's reds in it: blue and red would make violet)
  blue.userData.light = { mirrored: false }; // (the light room need not ask what stands in the way of its mirror)
  blue.onBeforeCompile = (shader) => { Object.assign(shader.uniforms, surface?.uniforms); shader.vertexShader = `varying vec2 vAt;\n${shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvAt = position.xz;')}`; shader.fragmentShader = `varying vec2 vAt; ${surface?.glsl ?? ''} float matted = 0.0, pile = 0.0;\n${shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
	{ float a = (vAt.x - vAt.y) / 0.9, px = fwidth(a), k = abs(fract(a) - 0.5); float stripe = clamp((k - 0.33) / px + 0.5, 0.0, 1.0); vec2 rim = vec2(${(fw / 2).toFixed(3)}, ${(fd / 2).toFixed(3)}) - abs(vAt); diffuseColor.rgb = mix(vec3(0.022, 0.080, 0.262), vec3(0.028, 0.092, 0.296), stripe) * (0.72 + 0.28 * smoothstep(0.42, 0.75, min(rim.x, rim.y))); vec4 fine = grain(vAt * 5.3), wide = grain(vAt * 0.23 + 0.3); vec2 thread = vAt * 560.0; float weave = sin(thread.x) * sin(thread.y) * (1.0 - smoothstep(0.0028, 0.0062, max(fwidth(vAt.x), fwidth(vAt.y)))); diffuseColor.rgb *= 1.0 + 0.42 * weave; pile = fine.r; matted = 0.6 * wide.g + 0.4 * grain(vAt * vec2(0.9, 0.35)).b; diffuseColor.rgb *= (0.86 + 0.28 * pile) * (0.88 + 0.20 * matted); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.04, 0.12, 0.33), 0.30 * grain(vAt * 0.61).a); }`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n\troughnessFactor = 0.42 + 0.22 * matted + 0.10 * pile;').replace('#include <lights_fragment_end>', 'radiance = vec3(0.45, 0.95, 1.35) * dot(radiance, vec3(0.3, 0.55, 0.15)); reflectedLight.directSpecular *= vec3(0.16, 0.42, 0.62);\n#include <lights_fragment_end>')}`; /* (what it mirrors keeps its light and loses its colour: red on blue would be violet) */ }; blue.customProgramCacheKey = () => 'line-field';
  const blueField = add(field, blue, { at: [0, FLOOR, 0] });
  const parts = [], bank = 0.42, up = 0.16, slope = (w, x, z, turn) => { const shape = new THREE.Shape(); shape.moveTo(0, 0); shape.lineTo(bank, up - 0.02); shape.quadraticCurveTo(bank + 0.01, up, bank + 0.04, up); shape.lineTo(bank + 0.30, up); shape.quadraticCurveTo(bank + 0.36, up, bank + 0.36, up - 0.06); shape.lineTo(bank + 0.36, -0.5); shape.lineTo(0, -0.5); shape.closePath(); const g = new THREE.ExtrudeGeometry(shape, { depth: w, bevelEnabled: false, curveSegments: 5 }); g.translate(0, 0, -w / 2); parts.push({ geometry: g, at: [x, FLOOR, z], turn: [0, turn, 0], color: RAIL, rough: 0.46 }); };
  slope(fw + 0.72, 0, fd / 2 - 0.42, -Math.PI / 2); slope(fw + 0.72, 0, -fd / 2 + 0.42, Math.PI / 2); slope(fd + 0.72, fw / 2 - 0.42, 0, 0); slope(fd + 0.72, -fw / 2 + 0.42, 0, Math.PI);
  const W = 2.62 * K, D = 1.62 * K, low = -TOP * K;
  parts.push({ size: [W, 0.70 * K, D], bevel: 0.16, at: [0, -0.40 * K, 0], color: PAINT.white, rough: 0.22 }, { size: [W + 0.02, 0.30 * K, D + 0.02], bevel: 0.12, at: [0, -0.56 * K, 0], color: PAINT.yellow, rough: 0.24 }, { size: [W + 0.03, 0.045 * K, D + 0.03], bevel: 0.05, at: [0, -0.385 * K, 0], color: PAINT.red, rough: 0.24 }, { size: [W - 0.6, 0.12 * K, D - 0.6], bevel: 0.05, at: [0, low + 0.06 * K, 0], color: PAINT.black, rough: 0.5 });
  // ---- the console in front, with the three faders ----
  const C = CONSOLE, zc = -C.y; parts.push({ size: [C.wide, 0.62 * K, C.deep], bevel: 0.14, at: [0, C.up - 0.34 * K, zc], color: PAINT.white, rough: 0.22 }, { size: [C.wide + 0.02, 0.22 * K, C.deep + 0.02], bevel: 0.10, at: [0, C.up - 0.50 * K, zc], color: PAINT.yellow, rough: 0.24 });
  const slanted = (x, y, z) => new THREE.Vector3(x, y, z).applyAxisAngle(new THREE.Vector3(1, 0, 0), C.tilt).add(new THREE.Vector3(0, C.up, zc)).toArray(), lean = [C.tilt, 0, 0];
  parts.push({ size: [C.wide + 0.15, 0.07 * K, C.deep + 0.15], bevel: 0.12, at: slanted(0, 0, 0), turn: lean, color: PAINT.dark, rough: 0.26 },
    { size: [C.wide + 0.42, 0.085 * K, 0.16], bevel: 0.06, at: slanted(0, 0.004 * K, -(C.deep / 2 + 0.13)), turn: lean, color: PAINT.white, rough: 0.22 }); // (a white rail behind it: from the road the plate's black edge was a slab across the picture)
  for (const x of C.faders) parts.push({ size: [0.255 * K, 0.03, 0.38 * K], bevel: 0.012, at: slanted(x, 0.036 * K, 0), turn: lean, color: PAINT.black, rough: 0.34 }, { size: [0.022 * K, 0.034, 0.31 * K], bevel: 0.006, at: slanted(x, 0.0365 * K, 0), turn: lean, color: [0.002, 0.002, 0.002], rough: 0.6 });
  parts.push({ geometry: new THREE.CylinderGeometry(0.095 * K, 0.10 * K, 0.03 * K, 48), at: slanted(C.button, 0.045 * K, 0), turn: lean, color: PAINT.steel, rough: 0.25, metal: 0.95 }, { geometry: new THREE.SphereGeometry(0.082 * K, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.42, 1), at: slanted(C.button, 0.058 * K, 0), turn: lean, color: [0.80, 0.012, 0.018], rough: 0.2 });
  // ---- behind: two posts, the big screen, the name ----
  const zb = -D / 2 - 0.10, posts = 1.01 * K; for (const s of [-1, 1]) parts.push({ size: [0.09 * K, 1.80 * K, 0.10 * K], bevel: 0.08, at: [s * posts, 0.68 * K, zb], color: PAINT.white, rough: 0.22 });
  const SCREEN = [1.92 * K, 0.86 * K], high = (1.97 - TOP) * K; parts.push({ size: [SCREEN[0] + 0.55, SCREEN[1] + 0.55, 0.35], bevel: 0.14, at: [0, high, zb], color: PAINT.white, rough: 0.24 }, { size: [SCREEN[0] + 0.08, SCREEN[1] + 0.08, 0.38], bevel: 0.03, at: [0, high, zb], color: PAINT.black, rough: 0.35 });
  // ---- a small screen on the far bank, as beside a racetrack ----
  const board = { w: 3.0, h: 1.12, z: -fd / 2 + 0.10 }; parts.push({ size: [board.w + 0.12, board.h + 0.12, 0.10], bevel: 0.03, at: [0, FLOOR + up + 0.20 + board.h / 2, board.z], color: PAINT.white, rough: 0.26 }, ...[-1, 1].map((s) => ({ size: [0.09, 0.42, 0.09], bevel: 0.02, at: [s * 1.1, FLOOR + up + 0.1, board.z - 0.02], color: PAINT.white, rough: 0.28 })));
  const body = add(bodies(parts), plastic, { cast: true }); body.frustumCulled = false;

  // ---- lines of light ----
  const glow = [], tube = (points, r, color, closed = false) => glow.push({ geometry: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), closed, 'catmullrom', 0.02), points.length * 6, r, 6, closed), color });
  { const x = fw / 2 + 0.10, z = fd / 2 + 0.10, y = FLOOR + up + 0.006, q = 0.3; tube([[-x + q, y, z], [x - q, y, z], [x, y, z - q], [x, y, -z + q], [x - q, y, -z], [-x + q, y, -z], [-x, y, -z + q], [-x, y, z - q]], 0.022, [2.3, 1.45, 0.55], true); }
  { const x = C.wide / 2 + 0.04, z = C.deep / 2 + 0.04, y = 0.02 * K; tube([[-x, y, z], [x, y, z], [x, y, -z], [-x, y, -z]].map((p) => slanted(...p)), 0.03, [0.3, 2.2, 3.4], true); }
  tube([[-SCREEN[0] / 2 - 0.16, high - SCREEN[1] / 2 - 0.16, zb + 0.2], [SCREEN[0] / 2 + 0.16, high - SCREEN[1] / 2 - 0.16, zb + 0.2], [SCREEN[0] / 2 + 0.16, high + SCREEN[1] / 2 + 0.16, zb + 0.2], [-SCREEN[0] / 2 - 0.16, high + SCREEN[1] / 2 + 0.16, zb + 0.2]], 0.045, [0.3, 2.2, 3.4], true);
  const lines = add(bodies(glow), new THREE.MeshBasicMaterial({ vertexColors: true }), { receive: false }); lines.frustumCulled = false;

  // ---- the caps: the visitor's three faders, moved by the same numbers ----
  const cap = new THREE.InstancedMesh(own(new RoundedCap()), own(new THREE.MeshStandardMaterial({ roughness: 0.22 })), 3), pose = new THREE.Matrix4(), turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), C.tilt), ONE = new THREE.Vector3(1, 1, 1); cap.castShadow = true; cap.customDepthMaterial = own(new THREE.MeshDepthMaterial()); cap.receiveShadow = true; root.add(cap); // (its own shadow material: three.js would change the shared one between single and instanced things in every picture)
  ['p', 'i', 'd'].forEach((key, i) => cap.setColorAt(i, new THREE.Color(...COLOURS[key]))); const faders = (knobs) => { ['p', 'i', 'd'].forEach((key, i) => { pose.compose(new THREE.Vector3(...slanted(C.faders[i], 0.062 * K, (0.5 - knobs[key]) * 2 * C.travel)), turn, ONE); cap.setMatrixAt(i, pose); }); cap.instanceMatrix.needsUpdate = true; };
  // the letters beside them
  const letters = document.createElement('canvas'); letters.width = 768; letters.height = 128; { const c = letters.getContext('2d'); c.clearRect(0, 0, 768, 128); c.fillStyle = '#fff'; c.font = '800 104px "Inter Tight", Inter, Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; ['P', 'I', 'D'].forEach((t, i) => c.fillText(t, 128 + 256 * i, 68)); }
  const ink = own(new THREE.CanvasTexture(letters)); ink.anisotropy = 4; const sign = new THREE.BufferGeometry(), sp = [], su = []; C.faders.forEach((x, i) => { const at = x - 0.090 * K, z = -0.034 * K, r = 0.042 * K, q = [[-r * 2, r], [r * 2, r], [r * 2, -r], [-r * 2, -r]].map(([a, b]) => slanted(at + a, 0.036 * K + 0.019, z + b)), u = [i / 3, (i + 1) / 3]; for (const k of [0, 1, 2, 0, 2, 3]) { sp.push(...q[k]); su.push(u[k === 1 || k === 2 ? 1 : 0], k > 1 ? 1 : 0); } }); sign.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); sign.setAttribute('uv', new THREE.Float32BufferAttribute(su, 2)); add(sign, new THREE.MeshBasicMaterial({ map: ink, transparent: true, depthWrite: false }), { receive: false });

  // ---- both screens show one picture ----
  const canvas = document.createElement('canvas'); canvas.width = 1024; canvas.height = 384; const screen = own(new THREE.CanvasTexture(canvas)); screen.colorSpace = THREE.SRGBColorSpace; screen.anisotropy = 4; screen.generateMipmaps = true; screen.minFilter = THREE.LinearMipmapLinearFilter;
  const shown = own(new THREE.MeshBasicMaterial({ map: screen })), small = new THREE.Mesh(own(new THREE.PlaneGeometry(board.w, board.h)), shown), large = new THREE.Mesh(own(new THREE.PlaneGeometry(SCREEN[0], SCREEN[0] * 0.375)), shown); small.position.set(0, FLOOR + up + 0.20 + board.h / 2, board.z + 0.052); large.position.set(0, high, zb + 0.196); root.add(small, large); const seen = { now: true }; small.onBeforeRender = large.onBeforeRender = () => { seen.now = true; }; // (drawn anew only while one of them is in the picture)
  const still = [{ mesh: blueField, albedo: [0.0, 0.12, 0.55], sheet: true }, { mesh: body }, { mesh: lines, glow: 1, shadow: false }];
  return { root, still, faders, canvas, screen, seen, board: { at: new THREE.Vector3(middle[0], FLOOR + up + 0.2 + board.h / 2, -middle[1] + board.z), ...board }, half: [fw / 2, fd / 2] };
}

// A fader's cap: a hand's width, waisted, with a white line across.
class RoundedCap extends THREE.ExtrudeGeometry {
  constructor() { const w = 0.055 * K, h = 0.052 * K, d = 0.036 * K, s = new THREE.Shape(); s.moveTo(-d, 0); s.lineTo(d, 0); s.quadraticCurveTo(d * 0.62, h * 0.55, d * 0.72, h * 0.93); s.quadraticCurveTo(d * 0.70, h, d * 0.58, h); s.quadraticCurveTo(0, h * 0.80, -d * 0.58, h); s.quadraticCurveTo(-d * 0.70, h, -d * 0.72, h * 0.93); s.quadraticCurveTo(-d * 0.62, h * 0.55, -d, 0); super(s, { depth: 2 * w - 0.06, bevelEnabled: true, bevelSize: 0.028, bevelThickness: 0.03, bevelSegments: 3, curveSegments: 6 }); this.translate(0, 0, -w + 0.03); this.rotateY(Math.PI / 2); }
}
