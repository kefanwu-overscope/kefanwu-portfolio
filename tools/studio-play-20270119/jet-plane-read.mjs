// First step of the light Javelin of STRAIGHT UP: reads the published package of the project page and writes the outside parts as plain numbers for
// jet-plane-pack.py. Nothing is changed here: the same points, normals and faces.   node jet-plane-read.mjs <folder>
import './three-in-node.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
const { Quaternion, Vector3 } = await import('three');
const { readBufferView } = await import('../../studio-motion-runtime.js');
const HOME = new URL('../../assets/studio-motion/javelin-20261223/', import.meta.url), out = process.argv[2];
const manifest = JSON.parse(readFileSync(new URL('manifest.458587c6f0049a17.json', HOME))), packed = gunzipSync(readFileSync(new URL(manifest.buffers.geometry.url, HOME)));
const buffer = packed.buffer.slice(packed.byteOffset, packed.byteOffset + packed.byteLength), AXIS = 0.7871454358100891;
// what can be seen from outside: the shells, the shades behind the vents, motors, propellers, camera, pitot tube, antenna, screws
const OUTSIDE = /^(nose|cover|tail|tail_deep|vent_shades|camera|camera_bore|camera_glass|pitot_tube|pitot_tip|pitot_mount|antenna_stub|antenna_head|(cover|tail)_screw_\d|(wing|motor_base|motor_foot|stator|windings|bell|bell_face|bell_cuts|shaft|propeller|washer|nut)_(top|bottom)_(left|right))$/;
const parts = [], blob = []; let at = 0; const put = (a) => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), from = at; blob.push(b); at += b.length; return from; };
for (const node of manifest.nodes.filter((one) => OUTSIDE.test(one.name))) {
  const { position = [0, 0, 0], quaternion = [0, 0, 0, 1] } = node.transform, q = new Quaternion(...quaternion), v = new Vector3();
  const P = Float32Array.from(readBufferView(buffer, node.geometry.position)), N = Float32Array.from(readBufferView(buffer, node.geometry.normal)), I = Uint32Array.from(readBufferView(buffer, node.geometry.index));
  for (let i = 0; i < P.length; i += 3) { v.set(P[i], P[i + 1], P[i + 2]).applyQuaternion(q); P[i] = v.x + position[0]; P[i + 1] = v.y + position[1]; P[i + 2] = v.z + position[2] - AXIS; v.set(N[i], N[i + 1], N[i + 2]).applyQuaternion(q).normalize(); N[i] = v.x; N[i + 1] = v.y; N[i + 2] = v.z; }
  parts.push({ name: node.name, group: node.group, material: manifest.materials[(node.materialIndices || [0])[0]].name, pivot: [position[0], position[1], position[2] - AXIS], points: P.length / 3, faces: I.length / 3, P: put(P), N: put(N), I: put(I) });
}
writeFileSync(`${out}/materials.json`, JSON.stringify(manifest.materials.map(({ tracks, initialTracks, ...one }) => one))); writeFileSync(`${out}/outside.bin`, Buffer.concat(blob)); writeFileSync(`${out}/outside.json`, JSON.stringify(parts)); console.log(parts.length, 'parts', parts.reduce((s, p) => s + p.faces, 0), 'faces');
