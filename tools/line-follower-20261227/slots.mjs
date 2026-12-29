// The car's materials: colours are sRGB, judged by eye against the team's photographs on the site's own lights.
import { UNIT as S } from './cad.mjs';
const PRINT = { scale: 160, bumpStrength: 0.05, bumpDistance: 0.0005, roughnessVariation: 0.05 };
const lines = (axis, line, pitch = 0.4) => ({ axis, from: -6, to: 6, pitch: pitch * S, width: 0.42, line });
export const SLOTS = Object.freeze({
  chassis: { name: 'Black printed chassis', srgb: '#33353a', roughness: 0.6, surface: PRINT, finish: { specular: 0.4, print: lines([0, 0, 1], '#1d1f21') } },
  wing: { name: 'Black printed ballast wing', srgb: '#313338', roughness: 0.56, surface: PRINT, finish: { specular: 0.42, print: lines([1, 0, 0], '#1c1e20') } },
  mount: { name: 'Black printed mounts', srgb: '#222427', roughness: 0.6, surface: PRINT, finish: { specular: 0.4 } },
  tyre: { name: 'Orange printed tyre', srgb: '#ec6818', roughness: 0.62, surface: PRINT, finish: { specular: 0.35 } },
  nickel: { name: 'Nickel hub', srgb: '#d4d1c9', roughness: 0.25, metalness: 0.95, finish: { bright: { scale: 2.6, low: 0.42, span: 0.4 } } },
  can: { name: 'Motor can', srgb: '#c2c5c8', roughness: 0.28, metalness: 0.95, finish: { bright: { scale: 2.2, low: 0.38, span: 0.42 } } },
  brass: { name: 'Brass gears', srgb: '#cfa55a', roughness: 0.32, metalness: 0.9 },
  steel: { name: 'Bright steel', srgb: '#d5d8da', roughness: 0.2, metalness: 0.95, finish: { bright: { scale: 1.4, low: 0.44, span: 0.36 } } },
  black: { name: 'Black moulded plastic', srgb: '#1b1c1e', roughness: 0.45 },
  teal: { name: 'Teal circuit board', srgb: '#0b3f4d', roughness: 0.36, finish: { specular: 0.4 } },
  track: { name: 'Copper tracks under the teal', srgb: '#1b5a6c', roughness: 0.36, finish: { specular: 0.4 } },
  silk: { name: 'White print', srgb: '#e3e7e6', roughness: 0.6 },
  green: { name: 'Green circuit board', srgb: '#0c4f30', roughness: 0.36, finish: { specular: 0.4 } },
  arrayBoard: { name: 'Black sensor board', srgb: '#202226', roughness: 0.42 },
  ceramic: { name: 'Small capacitors', srgb: '#a68c62', roughness: 0.5 },
  solder: { name: 'Solder and pins', srgb: '#cfd2d3', roughness: 0.3, metalness: 0.85 },
  foil: { name: 'Silver foil battery', srgb: '#d6d8da', roughness: 0.26, metalness: 0.95, finish: { creased: { unit: S, size: 9, depth: 0.9 } } },
  blueWrap: { name: 'Blue battery wrap', srgb: '#2450b8', roughness: 0.35, finish: { specular: 0.5 } },
  white: { name: 'White plastic', srgb: '#eceae4', roughness: 0.55 },
  hole: { name: 'Breadboard holes', srgb: '#55575a', roughness: 0.8 },
  switchRed: { name: 'Red switch body', srgb: '#a5202c', roughness: 0.42 },
  red: { name: 'Red line', srgb: '#c9474c', roughness: 0.6 },
  blue: { name: 'Blue line', srgb: '#3a5cae', roughness: 0.6 },
  yellow: { name: 'Yellow connector', srgb: '#dc9c08', roughness: 0.45 },
  terminal: { name: 'Green screw terminal', srgb: '#1b7f60', roughness: 0.5 },
  wire: { name: 'Jumper wire', srgb: '#ffffff', roughness: 0.45, vertexColors: true },
  // for the tour alone
  scaleTop: { name: 'Scale, glass top', srgb: '#303338', roughness: 0.46, finish: { specular: 0.22 } },
  scaleBase: { name: 'Scale, body', srgb: '#b4b7ba', roughness: 0.6 },
  display: { name: 'Scale display', srgb: '#a9ad9e', roughness: 0.6, finish: { specular: 0.1 } },
  digit: { name: 'Display digits', srgb: '#121512', roughness: 0.8, finish: { specular: 0 } },
});
const linear = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
export const tone = linear;
export const materialOf = ({ name, srgb, roughness = 0.5, metalness = 0, vertexColors, finish, surface }) => ({ name, baseColor: [...linear(srgb), 1], metalness, roughness, opacity: 1, doubleSide: false, colorSpace: 'linear', emissive: [0, 0, 0], emissiveIntensity: 0,
  transmission: 0, ior: 1.46, clearcoat: 0, clearcoatRoughness: 0.03, tracks: {}, initialTracks: {}, ...(vertexColors ? { vertexColors } : {}), ...(finish ? { finish } : {}), ...(surface ? { surfaceDetail: surface } : {}) });
