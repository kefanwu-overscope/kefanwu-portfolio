// The carbon seat's tour as a stage in Node, without a browser: the seat's package and the making's, each part where the tour's rig has it at any
// time. clearance.mjs sweeps it; tools/room-tests/model-tour-carbonSeat.test.mjs reads poses from it.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { buildTimeline, channelAt } from '../../../project-model-tour-20261221.js';
import { TOUR } from '../../../project-model-tour-carbonSeat-20261223.js';
import { ASSETS, MM, RIG } from '../../../project-model-tour-carbonSeat-rig-20261223.js';
import { readBufferView } from '../../../studio-motion-runtime.js';
import { readStoredPoses } from '../../../stored-poses-20261223.js';
export { MM, RIG, TOUR };

const FOLDER = new URL('../../../assets/studio-motion/carbon-seat-20261223/', import.meta.url);
const read = (name) => { const raw = readFileSync(new URL(name, FOLDER)), plain = raw[0] === 0x1f ? gunzipSync(raw) : raw; return plain.buffer.slice(plain.byteOffset, plain.byteOffset + plain.byteLength); };
const manifestOf = (name) => JSON.parse(readFileSync(new URL(name, FOLDER), 'utf8'));
export const seat = manifestOf(JSON.parse(readFileSync(new URL('../index.json', FOLDER), 'utf8')).projects.carbonSeat.manifest.split('/').at(-1)), making = manifestOf(ASSETS.files.making.file.split('/').at(-1));
export const timeline = buildTimeline(TOUR), state = RIG.prepare(seat);
export const channelsAt = (t) => Object.fromEntries(RIG.channels.map((name) => [name, channelAt(timeline, t, name)]));
export const poseAt = (t) => RIG.pose(state, { channels: channelsAt(t), t });

export const poses = readStoredPoses(making.storedPoses, new Uint8Array(read(making.storedPoses.url)));
const SOFT = Object.freeze({ right: 'sides', left: 'sides', main: 'main', film: 'bag', under: 'bag' });
export const parts = [];
for (const [from, manifest] of [['seat', seat], ['making', making]]) {
  const buffer = read(manifest.buffers.geometry.url);
  for (const node of manifest.nodes) {
    const spec = from === 'making' ? ASSETS.parts.find((part) => part.node === node.name) : null;
    if (from === 'making' && !spec) throw new Error(`The tour has no part for ${node.name}`);
    const soft = spec && Object.keys(SOFT).find((key) => poses.node(key) === node.name), stored = readBufferView(buffer, node.geometry.position), index = readBufferView(buffer, node.geometry.index);
    const part = { name: node.name, group: node.group, from, spec, index, position: soft ? stored.slice() : stored, colour: manifest.materials[node.materialIndices[0]].baseColor };
    if (node.group === 'laid patches') Object.assign(part, { normal: readBufferView(buffer, node.geometry.normal), uv: readBufferView(buffer, node.geometry.uv) });
    if (soft) { part.soft = SOFT[soft]; part.piece = poses.bind(soft, { geometry: { attributes: { position: { array: part.position }, normal: { array: new Float32Array(part.position.length) }, uv: { array: readBufferView(buffer, node.geometry.uv) } } } }); part.at = 0; }
    parts.push(part);
  }
}
for (const spec of RIG.procedural) { const built = spec.build(); parts.push({ name: spec.name, group: spec.group, from: 'tour', spec, index: built.index, position: built.position, colour: [...built.color.slice(0, 3)], colours: built.color }); }
export const named = (name) => parts.find((part) => part.name === name);
// The soft pieces at a pose: the shape they have then is written into them.
export function shape(pose) {
  for (const part of parts) if (part.piece) { const clock = part.soft === 'bag' ? pose.bagging : Math.max(0, pose[part.soft] - 1); if (part.at !== clock) { part.piece.set(clock); part.at = clock; part.moved = true; } }
}
export const placeOf = (pose, part) => { const at = RIG.transform(state, pose, part); return at && at.visible !== false ? at : null; };
