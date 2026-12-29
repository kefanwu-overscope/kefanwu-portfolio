// The launcher's materials: colours are sRGB, judged by eye against the team's films on the site's own lights.
import { UNIT as S } from '../../pool-frame-20261229.js';
import { SLOTS as SCANNER } from '../scanner-20261223/slots.mjs';
const PRINT = { scale: 160, bumpStrength: 0.05, bumpDistance: 0.0005, roughnessVariation: 0.05 };
const lines = (axis, line, pitch = 0.5) => ({ axis, from: -6, to: 6, pitch: pitch * S, width: 0.42, line });
// Sheet metal in its own flat coordinates (package.mjs, uv in millimetres): rolling lines, slow tone, a scratch here and there, and a near room to mirror
// (rolled: studio-finishes-seat-20261224.js).
const ROLLED = { tone: 0.05, grain: 0.07, marks: 0.35, wave: 0.5 };
const METAL = { scale: 90, bumpStrength: 0.03, bumpDistance: 0.0004, roughnessVariation: 0.08 };
export const SLOTS = Object.freeze({
  blue: { name: 'Blue printed part, layers across', srgb: '#28339c', roughness: 0.6, surface: PRINT, finish: { specular: 0.35, print: lines([0, 1, 0], '#1b2371') } },
  blueUp: { name: 'Blue printed part, layers upward', srgb: '#28339c', roughness: 0.6, surface: PRINT, finish: { specular: 0.35, print: lines([0, 0, 1], '#1b2371') } },
  blackPrint: { name: 'Black printed laser mount', srgb: '#232528', roughness: 0.6, surface: PRINT, finish: { specular: 0.35, print: lines([0, 0, 1], '#1b1d1f') } },
  sheet: { name: 'Aluminum side plate', srgb: '#a3a8ad', roughness: 0.5, metalness: 0.72, finish: { rolled: ROLLED } },
  cutPlate: { name: 'Aluminum front plates and floor', srgb: '#a7acb1', roughness: 0.52, metalness: 0.7, finish: { rolled: { ...ROLLED, grain: 0.09 } } },
  cover: { name: 'Bent steel cover', srgb: '#9a9ea2', roughness: 0.46, metalness: 0.78, finish: { rolled: { tone: 0.12, grain: 0.16, marks: 0, wave: 1 } } },
  bar: { name: 'Bright machined metal', srgb: '#c9ccd0', roughness: 0.3, metalness: 1, finish: { bright: { scale: 1.3, low: 0.44, span: 0.42 } } },
  rail: { name: 'Drawer slide', srgb: '#b9bdc1', roughness: 0.4, metalness: 0.85, finish: { rolled: { tone: 0.03, grain: 0.1, marks: 0.15, wave: 0.3 } } },
  latch: { name: 'Latch plates', srgb: '#858b91', roughness: 0.45, metalness: 0.8, finish: { rolled: { ...ROLLED, tone: 0.07 } } },
  cue: { name: 'Turned 6061 aluminum cue', srgb: '#cfd2d6', roughness: 0.24, metalness: 1, surface: METAL },
  base: { name: 'Milled aluminum cue base', srgb: '#bfc3c8', roughness: 0.42, metalness: 0.82, surface: METAL },
  tip: { name: 'Cue tip', srgb: '#c5a57e', roughness: 0.85, finish: { specular: 0.15 } },
  steel: { name: 'Bright steel', srgb: '#cdd1d5', roughness: 0.3, metalness: 0.92 },
  sprocket: { name: 'Sprocket plate', srgb: '#a9adb1', roughness: 0.42, metalness: 0.85, finish: { rolled: ROLLED } },
  chain: { name: 'Roller chain', srgb: '#ffffff', roughness: 0.38, metalness: 0.85, vertexColors: true },
  can: { name: 'Motor can', srgb: '#b9bcc0', roughness: 0.38, metalness: 0.85 },
  black: { name: 'Black plastic', srgb: '#1c1d1f', roughness: 0.5 },
  screw: { name: 'Black screws', srgb: '#26272a', roughness: 0.42, metalness: 0.5 },
  rubber: { name: 'Black rubber', srgb: '#1b1c1d', roughness: 0.75, finish: { specular: 0.2 } },
  tubing: { name: 'Amber surgical tubing', srgb: '#cf9c4a', roughness: 0.42, finish: { specular: 0.4 } },
  rocker: { name: 'Green rocker', srgb: '#1f9a4a', roughness: 0.4 },
  white: { name: 'White marks', srgb: '#f2f2ee', roughness: 0.6 },
  red: { name: 'Red lead', srgb: '#c02a22', roughness: 0.5 },
  lens: { name: 'Laser window', srgb: '#8b1035', roughness: 0.2 },
  // (the scanner's acrylic with more in it: on the white page its sheet is a breath of grey-green and its cut edge, which gathers the light, the darkest and brightest thing about it)
  ...Object.fromEntries(Object.entries({ Far: { tint: '#a9bcc0', edge: '#6f858c', wall: 0.3, most: 0.6, shade: 0.3, gloss: 0.2 }, Face: { tint: '#dfe8ea', edge: '#a3b2b8', wall: 0.13, most: 0.42, shade: 0.06, gloss: 0.5 }, Edge: { tint: '#86a0a6', edge: '#58717a', wall: 0.46, most: 0.72, shade: 0.5, gloss: 0.5 }, Glint: { tint: '#ffffff', edge: '#eef6f7', wall: 0.75, most: 0.9, shade: 0.1, gloss: 0.8 }, Line: { tint: '#4d626a', edge: '#3c4f56', wall: 0.8, most: 0.92, shade: 0.34, gloss: 0.2 } })
    .map(([key, film]) => { const own = SCANNER[`acrylic${key}`]; return [`acrylic${key}`, { ...own, finish: { ...own.finish, film } }]; })),
  // for the tour alone
  mark: { name: 'Turn mark', srgb: '#e8630a', roughness: 0.6 },
  ball: { name: 'Cue ball', srgb: '#f4f1e8', roughness: 0.22, finish: { specular: 0.6 } },
  machine: { name: 'Machine parts', srgb: '#ffffff', roughness: 0.42, metalness: 0.55, vertexColors: true },
  vise: { name: 'Vise', srgb: '#606264', roughness: 0.42, metalness: 0.8, surface: { ...METAL, bumpStrength: 0.06 }, finish: { bare: { axis: [0, 0, 1], scale: 14, tone: 0.16, cut: 0.9 } } },
  parallel: { name: 'Ground parallels', srgb: '#b4b8bc', roughness: 0.35, metalness: 0.85, finish: { rolled: { tone: 0.04, grain: 0.06, marks: 0.2, wave: 0.3 } } },
  carbide: { name: 'End mill', srgb: '#a3a5a6', roughness: 0.3, metalness: 0.85 },
  epoxy: { name: 'Epoxy', srgb: '#e3d9b4', roughness: 0.25, finish: { specular: 0.5 } },
});
export { materialOf } from '../scanner-20261223/slots.mjs';
