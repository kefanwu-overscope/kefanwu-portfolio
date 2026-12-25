// The kits' parts by file and node name, for build.mjs and the clearance tool.
import { bending, caliper, trimmer } from './parts.mjs';
export const KITS = { cutter: trimmer, caliper, bending };
export const glbParts = () => Object.entries(KITS).flatMap(([kit, make]) => Object.entries(make()).map(([node, part]) => ({ kit, node, part })));
