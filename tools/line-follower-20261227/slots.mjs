// The car's materials: colours are sRGB, judged by eye against the team's photographs on the site's own lights.
import { UNIT as S } from './cad.mjs';
const PRINT = { scale: 160, bumpStrength: 0.05, bumpDistance: 0.0005, roughnessVariation: 0.05 };
const lines = (axis, line, pitch = 0.4) => ({ axis, from: -6, to: 6, pitch: pitch * S, width: 0.42, line });
export const SLOTS = Object.freeze({
  chassis: { name: 'Black printed chassis', srgb: '#2a2c2f', roughness: 0.6, surface: PRINT, finish: { specular: 0.4, print: lines([0, 0, 1], '#1d1f21') } },
  wing: { name: 'Black printed ballast wing', srgb: '#292b2e', roughness: 0.56, surface: PRINT, finish: { specular: 0.42, print: lines([1, 0, 0], '#1c1e20') } },
  mount: { name: 'Black printed mounts', srgb: '#222427', roughness: 0.6, surface: PRINT, finish: { specular: 0.4 } },
  tyre: { name: 'Orange printed tyre', srgb: '#e4580c', roughness: 0.62, surface: PRINT, finish: { specular: 0.35 } },
  nickel: { name: 'Nickel hub', srgb: '#d4d1c9', roughness: 0.25, metalness: 0.9 },
  can: { name: 'Motor can', srgb: '#c2c5c8', roughness: 0.3, metalness: 0.92 },
  brass: { name: 'Brass gears', srgb: '#cfa55a', roughness: 0.32, metalness: 0.9 },
  steel: { name: 'Bright steel', srgb: '#d5d8da', roughness: 0.2, metalness: 0.95 },
  black: { name: 'Black moulded plastic', srgb: '#1b1c1e', roughness: 0.45 },
  teal: { name: 'Teal circuit board', srgb: '#0b5563', roughness: 0.42 },
  green: { name: 'Green circuit board', srgb: '#0f5f38', roughness: 0.42 },
  arrayBoard: { name: 'Black sensor board', srgb: '#202226', roughness: 0.42 },
  solder: { name: 'Solder and pins', srgb: '#cfd2d3', roughness: 0.3, metalness: 0.85 },
  foil: { name: 'Silver battery wrap', srgb: '#cfd2d6', roughness: 0.34, metalness: 0.55 },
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
  scaleTop: { name: 'Scale, glass top', srgb: '#4a4e53', roughness: 0.3, finish: { specular: 0.5 } },
  scaleBase: { name: 'Scale, body', srgb: '#6b7076', roughness: 0.6 },
  display: { name: 'Scale display', srgb: '#c3cbbd', roughness: 0.6, finish: { specular: 0.1 } },
  digit: { name: 'Display digits', srgb: '#121512', roughness: 0.8, finish: { specular: 0 } },
});
const linear = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
export const tone = linear;
export const materialOf = ({ name, srgb, roughness = 0.5, metalness = 0, vertexColors, finish, surface }) => ({ name, baseColor: [...linear(srgb), 1], metalness, roughness, opacity: 1, doubleSide: false, colorSpace: 'linear', emissive: [0, 0, 0], emissiveIntensity: 0,
  transmission: 0, ior: 1.46, clearcoat: 0, clearcoatRoughness: 0.03, tracks: {}, initialTracks: {}, ...(vertexColors ? { vertexColors } : {}), ...(finish ? { finish } : {}), ...(surface ? { surfaceDetail: surface } : {}) });
