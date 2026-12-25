// The two kits a tour loads when it needs them, as GLB files: the disc's five versions and the plate it is cut
// from (project-model-tour-brake-rotor-20261223.js shows them) and the surface grinder (project-model-tour-surface-grinder-20261223.js). build.mjs packs them.
import { GRINDER, grinderNodes } from './grinder.mjs';
import { glb } from './glb.mjs';
import { VERSIONS } from './outlines.mjs';
import { plate, rotor, SLOTS } from './parts.mjs';
import { join, put } from './solids.mjs';

const count = (nodes) => nodes.flatMap((n) => n.children).reduce((sum, { mesh }) => sum + mesh.index.length / 3, 0);
// The disc's own axes in the file are the model's: x along the axle (outboard), z up.
const axes = (mesh) => put(mesh, { x: [0, 0, 1], y: [0, -1, 0], z: [1, 0, 0] });
export function versionNodes() {
  return VERSIONS.map(({ id }) => { const d = rotor(id); return { name: `rotor-${id}`, children: [{ material: SLOTS[0].name, mesh: axes(join(d.top, d.bottom)) }, { material: SLOTS[2].name, mesh: axes(d.wall) }, { material: SLOTS[3].name, mesh: axes(d.holes) }] }; });
}
export const plateNodes = () => Object.entries(plate()).map(([piece, p]) => ({ name: `plate-${piece}`, children: [{ material: SLOTS[0].name, mesh: axes(join(p.top, p.bottom)) }, { material: SLOTS[2].name, mesh: axes(p.wall) }] }));
export function kitFiles() {
  const versions = [...versionNodes(), ...plateNodes()];
  const grinder = grinderNodes();
  return [{ name: 'rotor-versions', raw: glb(versions), about: { triangles: count(versions) } }, { name: 'surface-grinder', raw: glb(grinder, { step: GRINDER.step }), about: { triangles: count(grinder) } }];
}
