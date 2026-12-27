// V3's line drawing for the page's list of versions, in the form of the others in assets/brake-iterations-20261224/ (a seat to the right, seen from outboard):
//   node tools/brake-front-20261223/drawing.mjs      writes assets/brake-iterations-20270107/v3.svg (an existing file must be identical)
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ROTOR, rotorRings } from '../../project-model-tour-brake-outline-20270107.js';
const { outer, inner } = rotorRings({ wave: 4 }), n = (v) => (Math.abs(v) < 0.005 ? 0 : v).toFixed(2), path = (ring) => `<path d="M${ring.map(([u, v]) => `${n(u)} ${n(-v)}`).join('L')}Z"/>`;
const holes = ROTOR.rows.flatMap(({ radius, r, count, phase }) => Array.from({ length: count }, (unused, k) => { const a = (phase + 360 * k / count) * Math.PI / 180; return `<circle cx="${n(radius * Math.cos(a))}" cy="${n(-radius * Math.sin(a))}" r="${r}"/>`; }));
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-97 -97 194 194" width="194" height="194" fill="none" stroke="#111316" stroke-width=".8" stroke-linejoin="round">${path(outer)}${path(inner)}${holes.join('')}</svg>`;
const file = fileURLToPath(new URL('../../assets/brake-iterations-20270107/v3.svg', import.meta.url));
if (fs.existsSync(file)) { if (fs.readFileSync(file, 'utf8') !== svg) throw new Error('v3.svg exists and differs'); } else { fs.mkdirSync(new URL('../../assets/brake-iterations-20270107/', import.meta.url), { recursive: true }); fs.writeFileSync(file, svg); }
