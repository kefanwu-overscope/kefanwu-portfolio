// Which parts of the whole product run into each other as they stand, the module's own among themselves left out (their check is
// tools/jacket-model-20261223/check.mjs). Prints each pair; exit code 1 if one is not meant.
import { wholeParts } from './parts.mjs';
import { moduleParts } from '../jacket-model-20261223/parts.mjs';
import { tree, crossings } from '../jacket-model-20261223/check.mjs';
import { at } from '../jacket-model-20261223/solids.mjs';
// Meant: cloth that lies on, is sewn to, or is held by something; hose ends pushed over their collars and gripped by their clamps; the
// heater's printed ends round their tube and fan; the round outlet and the hoses through the bag's own openings.
const MEANT = [[/^Jacket|^Backpack|^Light strip/, /^Jacket|^Backpack|^Light strip/], [/^Clamp, /, /^Hose, (cool|warm) side$/], [/^Heater/, /^Heater/], [/^Hose, cool side/, /^Round air outlet/], [/^Hose, warm side/, /^Heater outlet funnel/], [/^Hose, (cool|warm) side$/, /^Jacket opening/]];
const flat = ({ name, part, pivot }) => { const p = [], i = []; for (const s of part.slots.values()) { const b = p.length / 3; for (let k = 0; k < s.position.length; k += 3) p.push(...(pivot ? at(pivot, ...s.position.slice(k, k + 3)) : s.position.slice(k, k + 3))); for (const v of s.index) i.push(v + b); } return { name, mesh: tree(Float32Array.from(p), Uint32Array.from(i)), p }; };
const whole = wholeParts().map(flat), module = moduleParts().map(flat); let bad = 0;
whole.forEach((a, k) => { for (const b of [...module, ...whole.slice(k + 1)]) { const { count: hits, where } = crossings(a.mesh, b.mesh, [0, 0, 0]); if (!hits) continue; const meant = MEANT.some(([x, y]) => (x.test(a.name) && y.test(b.name)) || (x.test(b.name) && y.test(a.name))); if (!meant) bad++; console.log(`${meant ? 'meant ' : 'CROSS '} ${a.name} / ${b.name}: ${hits} at ${where.map(Math.round)}`); } });
process.exit(bad ? 1 : 0);
