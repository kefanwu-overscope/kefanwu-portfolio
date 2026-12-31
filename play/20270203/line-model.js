// The cars of HOLD THE LINE: the project's own LineFollower, cut from its published model at three levels (tools/studio-play-20270119/line-car-bake.mjs).
// Near: the visitor's. Far: the three others. Shade: what throws the shadow. One drawing for each level; colour, gloss and finish travel with the corners.
// The wing's colour and its number are the game's; everything else is the car as its page shows it.
import * as THREE from 'three';
import { fetchProjectBuffer } from '../../studio-inspector-loader.js';
import { CAR } from './line-car.js';

const FILE = '../../assets/play/20270119/line/cars.0521ae0bd9cfed4b.bin.gz';
export const LIVERY = Object.freeze([{ color: [1.0, 0.54, 0.0], ink: 0.02 }, { color: [0.62, 0.012, 0.02], ink: 0.95 }, { color: [0.0, 0.16, 0.62], ink: 0.95 }, { color: [0.03, 0.40, 0.08], ink: 0.95 }]); // the visitor's yellow, then red, blue, green (linear)

export async function loadCars({ signal } = {}) {
  const buffer = await fetchProjectBuffer(new URL(FILE, import.meta.url), { signal }), size = new DataView(buffer).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, size))), base = 4 + size, levels = {};
  for (const mesh of head.meshes) {
    const g = levels[mesh.name] = new THREE.BufferGeometry(), n = mesh.vertices;
    g.setAttribute('position', new THREE.BufferAttribute(new Int16Array(buffer, base + mesh.position, 4 * n), 4, false)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(buffer, base + mesh.normal, 4 * n), 4, true));
    g.setAttribute('tint', new THREE.BufferAttribute(new Uint8Array(buffer, base + mesh.color, 4 * n), 4, true)); g.setAttribute('look', new THREE.BufferAttribute(new Uint8Array(buffer, base + mesh.look, 4 * n), 4, true));
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(buffer, base + mesh.index, 3 * mesh.triangles), 1)); g.userData.scale = mesh.scale;
  }
  return levels;
}

// The four numbers, white on nothing: read in the wing's own plane.
function numbers() {
  const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 128; const c = canvas.getContext('2d'); c.fillStyle = '#000'; c.fillRect(0, 0, 512, 128); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '800 118px "Inter Tight", Inter, Arial, sans-serif';
  for (let i = 0; i < 4; i++) c.fillText(String(i + 1), 64 + 128 * i, 70); const t = new THREE.CanvasTexture(canvas); t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
}

const TURN = `
attribute vec4 tint; attribute vec4 look; attribute vec2 aSpin; attribute vec4 aWing; uniform float uScale;
varying vec3 vTint; varying vec4 vLook; varying vec3 vSpot; varying vec4 vWing; varying mat3 vSwing;
vec2 lineCode() { float c = floor(look.w * 255.0 + 0.5); return vec2(floor(c / 16.0), mod(c, 16.0)); }
mat2 lineTurn(float a) { float s = sin(a), c = cos(a); return mat2(c, s, -s, c); }
`;
function patch(material, atlas, depth = false) {
  const uniforms = { uScale: { value: 1 }, uAtlas: { value: atlas } }; material.userData.line = uniforms;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = TURN + shader.vertexShader
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
	vec2 code = lineCode(); float spin = code.x == 1.0 ? aSpin.x : code.x == 2.0 ? aSpin.y : 0.0; mat2 turning = lineTurn(-spin); objectNormal.xy = turning * objectNormal.xy;`)
      .replace('#include <begin_vertex>', `vec3 transformed = vec3(position) * uScale; vSpot = transformed; vTint = tint.rgb; vLook = vec4(look.rgb, 16.0 * lineCode().x + lineCode().y); vWing = aWing;
	{ vec2 at = lineCode(); float roll = at.x == 1.0 ? aSpin.x : at.x == 2.0 ? aSpin.y : 0.0; transformed.y -= ${CAR.wheel.toFixed(5)}; transformed.xy = lineTurn(-roll) * transformed.xy; transformed.y += ${CAR.wheel.toFixed(5)}; }
	#ifdef USE_INSTANCING
		vSwing = normalMatrix * mat3(instanceMatrix);
	#else
		vSwing = normalMatrix;
	#endif`);
    if (depth) return;
    shader.fragmentShader = `uniform sampler2D uAtlas; varying vec3 vTint; varying vec4 vLook; varying vec3 vSpot; varying vec4 vWing; varying mat3 vSwing; float lineFoil = 0.0;
float lineHash(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
float lineNoise(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(lineHash(i), lineHash(i + vec3(1,0,0)), f.x), mix(lineHash(i + vec3(0,1,0)), lineHash(i + vec3(1,1,0)), f.x), f.y), mix(mix(lineHash(i + vec3(0,0,1)), lineHash(i + vec3(1,0,1)), f.x), mix(lineHash(i + vec3(0,1,1)), lineHash(i + vec3(1,1,1)), f.x), f.y), f.z); }
` + shader.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
	float code = floor(vLook.w + 0.5), part = floor(code / 16.0), finish = code - 16.0 * part; diffuseColor.rgb = vTint * vTint;
	if (part == 3.0) { // the wing in the car's colour, its number on it as a sticker, a dark edge where the print shows
		diffuseColor.rgb = vWing.rgb; vec2 at = vec2(vSpot.z / 0.040 + 0.5, (vSpot.x + 0.0425) / 0.041 + 0.5);
		if (at.x > 0.0 && at.x < 1.0 && at.y > 0.0 && at.y < 1.0) { float n = floor(vWing.w), ink = vWing.w - n > 0.4 ? 0.9 : 0.012; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(ink), texture2D(uAtlas, vec2((at.x + n) / 4.0, at.y)).r); }
		float edge = abs(vSpot.z); diffuseColor.rgb *= 1.0 - 0.75 * smoothstep(0.0445, 0.0452, edge);
	}`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = vLook.x;
	if (finish == 4.0) roughnessFactor = clamp(roughnessFactor + 0.22 * (lineNoise(vSpot * 420.0) - 0.4), 0.12, 0.6);`)
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vLook.y;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
	{
		float far = length(fwidth(vSpot)); // metres of the car in one pixel
		if (finish == 1.0 || finish == 2.0) { // printed: the layers in its edges, 0.4 mm each, gone before they could glitter
			vec3 axis = finish == 1.0 ? vec3(0.0, 1.0, 0.0) : vec3(0.0, 0.0, 1.0); float along = dot(vSpot, axis) / 0.0004, fade = 1.0 - smoothstep(0.00006, 0.00016, far);
			normal = normalize(normal + vSwing * axis * 0.28 * fade * sin(6.2832 * along) * (1.0 - abs(dot(normalize(vSwing * axis), normal))));
		} else if (finish == 3.0) { // the battery's foil: soft folds
			vec3 p = vSpot * 260.0; float e = 0.12, n = lineNoise(p), m = lineNoise(p * 2.7 + 4.0); vec3 slope = vec3(lineNoise(p + vec3(e, 0, 0)) - n, lineNoise(p + vec3(0, e, 0)) - n, lineNoise(p + vec3(0, 0, e)) - n) / e + 0.45 * vec3(lineNoise(p * 2.7 + vec3(4.0 + e, 4, 4)) - m, lineNoise(p * 2.7 + vec3(4, 4.0 + e, 4)) - m, lineNoise(p * 2.7 + vec3(4, 4, 4.0 + e)) - m) / e;
			normal = normalize(normal - vSwing * slope * 0.55);
		}
	}`)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n\tmaterial.specularColorBlended *= mix(vLook.z, 1.0, metalnessFactor);');
  };
  material.customProgramCacheKey = () => `line-car-${depth}`;
  return material;
}

// cars.set(k, { x, y, z, heading, pitch, roll, left, right }) in three's own axes; cars.commit() once a frame.
export function buildCars(levels, { own, shadows = true }) {
  const root = new THREE.Group(), atlas = own(numbers()), matrix = new THREE.Matrix4(), turn = new THREE.Quaternion(), euler = new THREE.Euler(0, 0, 0, 'YZX'), at = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1), all = [];
  const make = (geometry, cars, depth) => {
    const g = own(new THREE.InstancedBufferGeometry().copy(geometry)); g.instanceCount = cars.length; const spin = new THREE.InstancedBufferAttribute(new Float32Array(2 * cars.length), 2), wing = new THREE.InstancedBufferAttribute(new Float32Array(4 * cars.length), 4);
    cars.forEach((k, i) => { const { color, ink } = LIVERY[k]; wing.setXYZW(i, ...color, k + (ink > 0.5 ? 0.5 : 0)); }); spin.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aSpin', spin); g.setAttribute('aWing', wing);
    const material = own(patch(depth ? new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }) : new THREE.MeshStandardMaterial({ roughness: 1, metalness: 1 }), atlas, depth)); material.userData.line.uScale.value = geometry.userData.scale;
    const mesh = new THREE.InstancedMesh(g, material, cars.length); mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    if (depth) { mesh.castShadow = true; mesh.customDepthMaterial = own(patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), atlas, true)); mesh.customDepthMaterial.userData.line.uScale.value = geometry.userData.scale; } else mesh.receiveShadow = true;
    root.add(mesh); all.push({ mesh, cars, spin }); return mesh;
  };
  const near = make(levels.near, [0]), far = make(levels.far, [1, 2, 3]); if (shadows) make(levels.shade, [0, 1, 2, 3], true);
  const poses = Array.from({ length: 4 }, () => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0, roll: 0, left: 0, right: 0 }));
  return { root, near, far, poses,
    commit() { for (const { mesh, cars, spin } of all) { cars.forEach((k, i) => { const p = poses[k]; matrix.compose(at.set(p.x, p.y, p.z), turn.setFromEuler(euler.set(p.roll, p.heading, p.pitch)), ONE); mesh.setMatrixAt(i, matrix); spin.setXY(i, p.left % 6.2831853, p.right % 6.2831853); }); mesh.instanceMatrix.needsUpdate = true; spin.needsUpdate = true; } },
  };
}
