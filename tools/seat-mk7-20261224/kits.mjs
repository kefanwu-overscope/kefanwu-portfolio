// The two kits a tour loads later, as GLB files. Used by build.mjs and check.mjs.
import { STEP as PLASMA_STEP } from '../../project-model-tour-plasma-cutter-20261224.js';
import { STEP as BENDER_STEP } from '../../project-model-tour-sheet-bender-20261224.js';
import { benderNodes } from './bender.mjs';
import { glb } from './glb.mjs';
import { plasmaNodes } from './plasma.mjs';

const count = (nodes) => nodes.reduce((sum, n) => sum + n.children.reduce((s, c) => s + c.mesh.index.length / 3, 0), 0);
export function kitFiles() {
  const plasma = plasmaNodes(), bender = benderNodes();
  return [{ name: 'plasma-cutter', raw: glb(plasma, { step: PLASMA_STEP }), about: { triangles: count(plasma) } }, { name: 'sheet-bender', raw: glb(bender, { step: BENDER_STEP }), about: { triangles: count(bender) } }];
}
