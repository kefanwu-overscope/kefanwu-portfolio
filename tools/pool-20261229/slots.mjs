// The launcher's materials: colours are sRGB, judged by eye against the team's films on the site's own lights.
import { UNIT as S } from '../../pool-frame-20261229.js';
import { SLOTS as SCANNER } from '../scanner-20261223/slots.mjs';
const PRINT = { scale: 160, bumpStrength: 0.05, bumpDistance: 0.0005, roughnessVariation: 0.05 };
const lines = (axis, line, pitch = 0.5) => ({ axis, from: -6, to: 6, pitch: pitch * S, width: 0.42, line });
const METAL = { scale: 90, bumpStrength: 0.03, bumpDistance: 0.0004, roughnessVariation: 0.08 };
export const SLOTS = Object.freeze({
  blue: { name: 'Blue printed part, layers across', srgb: '#20297f', roughness: 0.6, surface: PRINT, finish: { specular: 0.35, print: lines([0, 1, 0], '#1a226c') } },
  blueUp: { name: 'Blue printed part, layers upward', srgb: '#20297f', roughness: 0.6, surface: PRINT, finish: { specular: 0.35, print: lines([0, 0, 1], '#1a226c') } },
  blueSet: { name: 'Blue printed part of a test set', srgb: '#20297f', roughness: 0.6, surface: PRINT, finish: { specular: 0.35 } },
  blackPrint: { name: 'Black printed laser mount', srgb: '#232528', roughness: 0.6, surface: PRINT, finish: { specular: 0.35, print: lines([0, 0, 1], '#1b1d1f') } },
  sheet: { name: 'Aluminum side plate', srgb: '#a3a8ad', roughness: 0.5, metalness: 0.72, surface: METAL },
  cutPlate: { name: 'Aluminum front plates and floor', srgb: '#a7acb1', roughness: 0.52, metalness: 0.7, surface: METAL },
  cover: { name: 'Bent steel cover', srgb: '#9a9ea2', roughness: 0.46, metalness: 0.78, surface: METAL },
  bar: { name: 'Bright machined metal', srgb: '#c9ccd0', roughness: 0.36, metalness: 0.85, surface: METAL },
  latch: { name: 'Latch plates', srgb: '#858b91', roughness: 0.45, metalness: 0.8, surface: METAL },
  cue: { name: 'Turned 6061 aluminum cue', srgb: '#cfd2d6', roughness: 0.32, metalness: 0.88, surface: METAL },
  base: { name: 'Milled aluminum cue base', srgb: '#bfc3c8', roughness: 0.42, metalness: 0.82, surface: METAL },
  tip: { name: 'Cue tip', srgb: '#c5a57e', roughness: 0.85, finish: { specular: 0.15 } },
  steel: { name: 'Bright steel', srgb: '#cdd1d5', roughness: 0.3, metalness: 0.92 },
  sprocket: { name: 'Sprocket plate', srgb: '#a9adb1', roughness: 0.42, metalness: 0.85, surface: METAL },
  chain: { name: 'Roller chain', srgb: '#6d6e6f', roughness: 0.4, metalness: 0.85 },
  can: { name: 'Motor can', srgb: '#b9bcc0', roughness: 0.38, metalness: 0.85 },
  black: { name: 'Black plastic', srgb: '#1c1d1f', roughness: 0.5 },
  screw: { name: 'Black screws', srgb: '#26272a', roughness: 0.42, metalness: 0.5 },
  rubber: { name: 'Black rubber', srgb: '#1b1c1d', roughness: 0.75, finish: { specular: 0.2 } },
  tubing: { name: 'Amber surgical tubing', srgb: '#cf9c4a', roughness: 0.42, finish: { specular: 0.4 } },
  rocker: { name: 'Green rocker', srgb: '#1f9a4a', roughness: 0.4 },
  white: { name: 'White marks', srgb: '#f2f2ee', roughness: 0.6 },
  red: { name: 'Red lead', srgb: '#c02a22', roughness: 0.5 },
  lens: { name: 'Laser window', srgb: '#8b1035', roughness: 0.2 },
  ...Object.fromEntries(['Far', 'Face', 'Edge', 'Glint', 'Line'].map((key) => [`acrylic${key}`, SCANNER[`acrylic${key}`]])),
  // for the tour alone
  mark: { name: 'Turn mark', srgb: '#e8630a', roughness: 0.6 },
  ball: { name: 'Cue ball', srgb: '#f4f1e8', roughness: 0.22, finish: { specular: 0.6 } },
  machine: { name: 'Machine parts', srgb: '#ffffff', roughness: 0.42, metalness: 0.55, vertexColors: true },
  vise: { name: 'Vise', srgb: '#6f767d', roughness: 0.48, metalness: 0.6 },
  parallel: { name: 'Ground parallels', srgb: '#b4b8bc', roughness: 0.35, metalness: 0.85 },
  carbide: { name: 'End mill', srgb: '#a3a5a6', roughness: 0.3, metalness: 0.85 },
  epoxy: { name: 'Epoxy', srgb: '#e3d9b4', roughness: 0.25, finish: { specular: 0.5 } },
});
export { materialOf } from '../scanner-20261223/slots.mjs';
