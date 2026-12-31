// HEAVY DUTY (aura): the robot, from the project's own published model (tools/studio-play-20270119/aura-robot-bake.mjs). Seven parts: the board with all that is fixed to it, two front modules that steer, their two driven
// wheels, two rear wheels that only roll. Axes: x to its left, y up, z ahead; metres; the zero lies on the floor under the board's middle.
import * as THREE from 'three';
import { fetchProjectBuffer } from '../../studio-inspector-loader.js';

const FILE = '../../assets/play/20270204/aura/robot.75f3db2dfb3f5b3c.bin.gz';
export const DECK = 0.2449; // how high the board's top is, m

export function unpackRobot(buffer) {
  const size = new DataView(buffer).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, size))), base = 4 + size, n = head.vertices, m = 3 * head.triangles;
  const strands = (from, wide, out) => { for (let k = 0; k < wide; k++) for (let i = 0, last = 0; i < n; i++) { last += from[k * n + i]; out[wide * i + k] = last; } return out; }; // (each number of a corner lies by itself, as the step from the last one; the arrays wrap by themselves)
  const place = strands(new Int16Array(buffer, base + head.position, 4 * n), 4, new Int16Array(4 * n)), normal = strands(new Int8Array(buffer, base + head.normal, 4 * n), 4, new Int8Array(4 * n)), color = strands(new Uint8Array(buffer, base + head.color, 4 * n), 4, new Uint8Array(4 * n)), index = new Uint16Array(m), steps = new Int16Array(buffer, base + head.index, m); for (let i = 0, last = 0; i < m; i++) { last += steps[i]; index[i] = last; }
  return { head, place, normal, color, index };
}

export async function loadRobot(ctx) { return unpackRobot(await fetchProjectBuffer(new URL(FILE, import.meta.url).href, { signal: ctx.signal })); }

export function createRobot({ own, packed }) {
  const { head, place, normal, color, index } = packed, n = head.vertices, position = new Float32Array(3 * n), N = new Int8Array(4 * n), C = new Uint8Array(4 * n), S = new Uint8Array(4 * n), lists = Array.from({ length: 7 }, () => []), pivots = [[0, 0, 0], ...[1, -1, 1, -1].map((s) => [s * head.axles.front[0], head.axles.front[1], head.axles.front[2]]), ...[1, -1].map((s) => [s * head.axles.rear[0], head.axles.rear[1], head.axles.rear[2]])];
  for (let i = 0; i < n; i++) { const p = pivots[place[4 * i + 3]]; for (let k = 0; k < 3; k++) { position[3 * i + k] = place[4 * i + k] * head.scale - p[k]; N[4 * i + k] = normal[4 * i + k]; C[4 * i + k] = color[4 * i + k]; } C[4 * i + 3] = 255; S[4 * i] = color[4 * i + 3]; S[4 * i + 1] = 2 * Math.max(0, normal[4 * i + 3]); }
  for (let i = 0; i < index.length; i += 3) lists[place[4 * index[i] + 3]].push(index[i], index[i + 1], index[i + 2]);
  const all = lists.flat(), shared = { position: new THREE.BufferAttribute(position, 3), normal: new THREE.BufferAttribute(N, 4, true), color: new THREE.BufferAttribute(C, 4, true), aSkin: new THREE.BufferAttribute(S, 4, true) }, order = new THREE.BufferAttribute(new Uint16Array(all), 1), geometries = []; let from = 0;
  const material = own(new THREE.MeshStandardMaterial({ name: 'aura-robot', roughness: 1, metalness: 1 })); material.customProgramCacheKey = () => 'aura-robot'; material.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 color, aSkin; varying vec3 vTint; varying vec2 vSkin;').replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvTint = color.rgb * color.rgb; vSkin = aSkin.xy;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTint; varying vec2 vSkin;').replace('#include <color_fragment>', '#include <color_fragment>\n\tdiffuseColor.rgb = vTint;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(vSkin.x, 0.14, 1.0);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = min(1.0, vSkin.y);'); };
  const root = new THREE.Group(); root.name = 'aura-robot'; const parts = lists.map((list, k) => { const g = own(new THREE.BufferGeometry()); for (const [name, a] of Object.entries(shared)) g.setAttribute(name, a); g.setIndex(order); g.setDrawRange(from, list.length); from += list.length; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1.2); geometries.push(g); const mesh = new THREE.Mesh(g, material); mesh.castShadow = mesh.receiveShadow = true; mesh.position.set(...pivots[k]); mesh.rotation.order = 'YXZ'; return mesh; }); parts.forEach((p) => root.add(p));
  const r = head.axles.front[1];
  return { root, parts, material, wheel: r, axles: head.axles,
    // turn: where the front modules point (rad, plus: to the left); roll: metres rolled by the four wheels, front left, front right, rear left, rear right
    pose(turn, roll) { parts[1].rotation.y = parts[2].rotation.y = turn; for (const k of [0, 1]) { parts[3 + k].rotation.set(roll[k] / r, turn, 0); parts[5 + k].rotation.x = roll[2 + k] / r; } } };
}
