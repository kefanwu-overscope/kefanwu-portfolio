// The Mk.7 seat's tour as a stage in Node, without a browser: the seat's package, the tour's own sheet, straps and waste, and the two machines, each
// part where the tour's rig has it at any time. clearance.mjs sweeps it; tools/room-tests/model-tour-seat.test.mjs reads poses from it.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { buildTimeline, channelAt } from '../../../project-model-tour-20261221.js';
import { TOUR } from '../../../project-model-tour-seat-20261223.js';
import { ASSETS, MM, RIG } from '../../../project-model-tour-seat-rig-20261223.js';
import { readBufferView } from '../../../studio-motion-runtime.js';
import { plasmaNodes } from '../../seat-mk7-20261224/plasma.mjs';
import { benderNodes } from '../../seat-mk7-20261224/bender.mjs';
export { ASSETS, MM, RIG, TOUR };

const FOLDER = new URL('../../../assets/studio-motion/seat-mk7-20261224/', import.meta.url);
const read = (name) => { const raw = readFileSync(new URL(name, FOLDER)), plain = raw[0] === 0x1f ? gunzipSync(raw) : raw; return plain.buffer.slice(plain.byteOffset, plain.byteOffset + plain.byteLength); };
// (the model the page's tour asks for: TOUR_MODELS in project-case-3d.js)
export const manifest = JSON.parse(readFileSync(new URL(/seat: 'assets\/studio-motion\/seat-mk7-20261224\/(manifest\.[0-9a-f]+\.json)'/.exec(readFileSync(new URL('../../../project-case-3d.js', import.meta.url), 'utf8'))[1], FOLDER), 'utf8'));
export const timeline = buildTimeline(TOUR), state = RIG.prepare(manifest);
export const channelsAt = (t) => Object.fromEntries(RIG.channels.map((name) => [name, channelAt(timeline, t, name)]));
export const poseAt = (t) => RIG.pose(state, { channels: channelsAt(t), t, channelsAt });

export const parts = [], buffer = read(manifest.buffers.geometry.url);
for (const node of manifest.nodes) parts.push({ name: node.name, group: node.group, from: 'seat', index: readBufferView(buffer, node.geometry.index), position: readBufferView(buffer, node.geometry.position) });
for (const spec of RIG.procedural) { const built = spec.build(); parts.push({ name: spec.name, group: spec.group, from: 'tour', spec, index: built.index, position: Float32Array.from(built.position) }); }
for (const { name, children } of [...plasmaNodes(), ...benderNodes()]) { // (the machines as they are generated, mm; a whole number's step in the file is a thirtieth of one)
  const spec = ASSETS.parts.find((part) => part.node === name); if (!spec) continue;
  const position = [], index = []; for (const { mesh } of children) { const from = position.length / 3; for (const v of mesh.position) position.push(v * MM); for (const i of mesh.index) index.push(from + i); }
  parts.push({ name: spec.name, group: name.split('-')[0], from: 'machines', spec, index: Uint32Array.from(index), position: Float32Array.from(position) });
}
export const named = (name) => parts.find((part) => part.name === name);
// The tour's own parts at a pose: the shape they have then is written into them.
export function shape(pose) {
  for (const part of parts) if (part.spec?.positions) { const at = RIG.transform(state, pose, part); if (!at?.visible) continue; const key = part.spec.changed(pose); if (part.at !== key) { part.spec.positions(pose, part.position); part.at = key; part.moved = true; } }
}
export const placeOf = (pose, part) => { const at = RIG.transform(state, pose, part); return at && at.visible !== false ? at : null; };
