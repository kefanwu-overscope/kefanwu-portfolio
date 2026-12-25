// The scanner's parts where the tour's rig puts them at any time, from the package's own bytes and without a browser: for clearance.mjs and the
// room tests. The rig is asked exactly as the renderer asks it (transform for each node, write for each part whose own points move).
// SCANNER_PHONE=1: the phone's layout of the circuit beat.
import './phone.mjs'; // (first: the circuit's layout is chosen when its module is read)
import { readFileSync } from 'node:fs';
import { buildTimeline, channelAt } from '../../../project-model-tour-20261221.js';
import { mesh, readPackage } from '../../steering-assembly-20261223/check.mjs';
import { tree } from '../../scanner-20261223/contact.mjs';
import { TOUR } from '../../../project-model-tour-scanner-20261223.js';

const root = new URL('../../../', import.meta.url), json = (name) => JSON.parse(readFileSync(new URL(name, root), 'utf8'));
export const timeline = buildTimeline(TOUR);
export const pack = readPackage(json('assets/studio-motion/index.json').projects.scanner.manifest);
export const rig = TOUR.rig, state = rig.prepare(pack.manifest);
export const channelsAt = (t) => Object.fromEntries(rig.channels.map((name) => [name, channelAt(timeline, t, name)]));
export const parts = pack.manifest.nodes.map((node) => { const { position, normal, index } = mesh(pack, node); return { name: node.name, group: node.group, position, normal, index, own: { name: node.name, group: node.group, ...node.transform } }; });
const trees = new Map(); // a part's box tree as it lies in the package, made when first asked for
const treeOf = (part) => trees.get(part) || trees.set(part, tree(part.position, part.index)).get(part);
// One part at a pose: { p, q } its place, its points if the rig rewrites them, null while it is not on the stage.
export function placed(part, pose, { boxes = false } = {}) {
  const { position: p, quaternion: q, visible = true } = rig.transform(state, pose, part.own);
  if (!visible) return null;
  const shape = rig.reshape[part.name], body = { name: part.name, group: part.group, index: part.index, p, q };
  if (!shape) return { ...body, position: part.position, normal: part.normal, ...(boxes ? { tree: treeOf(part) } : {}) };
  const position = new Float32Array(part.position), normal = new Float32Array(part.normal), wrote = shape.write(pose, position, part, normal);
  if (wrote === false) return { ...body, position: part.position, normal: part.normal, wrote, ...(boxes ? { tree: treeOf(part) } : {}) };
  return { ...body, position, normal: wrote === 'normals' ? normal : null, wrote, ...(boxes ? { tree: tree(position, part.index) } : {}) };
}
export const at = (channels, options) => { const pose = rig.pose(state, { channels }); return parts.map((part) => placed(part, pose, options)).filter(Boolean); };
