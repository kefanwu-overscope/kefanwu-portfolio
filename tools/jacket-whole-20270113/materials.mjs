// The finishes of what stands round the cooling module, added to that module's own (tools/jacket-model-20261223/materials.mjs, unchanged).
import { SLOTS } from '../jacket-model-20261223/materials.mjs';
const linear = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
const slot = (label, name, srgb, metalness, roughness, more = {}) => ({ label, material: { name, baseColor: [...linear(srgb), 1], metalness, roughness, opacity: 1, doubleSide: false, colorSpace: 'linear', emissive: [0, 0, 0], emissiveIntensity: 0, transmission: 0, ior: 1.46, clearcoat: 0, clearcoatRoughness: 0.24, ...more, tracks: {}, initialTracks: {} } });
const grain = (scale, mappingScale, bumpStrength, bumpDistance, roughnessVariation, detail = 2) => ({ surfaceDetail: { scale, mappingScale, detail, roughness: 0.55, lacunarity: 2, bumpStrength, bumpDistance, roughnessVariation } });
const weave = grain(230, [1, 1, 1], 0.35, 0.0009, 0.1);
export const WHOLE = {
  shell: slot('shell', 'Translucent white shell', '#ffffff', 0, 0.62, { finish: { film: { tint: '#d3dbdf', edge: '#75848e', wall: 0.46, most: 0.88, shade: 0.24, gloss: 0.10, soft: { far: 9, near: 3, unit: 0.008, centre: [0.12, 1.93, 1.15] } } } }),
  shellTrim: slot('trim', 'White ribbed trim', '#d5dadd', 0, 0.8),
  zipTeeth: slot('zip', 'Zip', '#8e979c', 0.3, 0.45),
  strip: slot('light strip', 'Light strip, off', '#e6e9ea', 0, 0.4),
  bag: slot('bag', 'Black backpack fabric', '#2c2f32', 0, 0.86, { doubleSide: true, ...weave }),
  bagTrim: slot('bag trim', 'Backpack piping and zips', '#1e2022', 0, 0.7),
  webbing: slot('webbing', 'Backpack straps', '#26282b', 0, 0.88, weave),
  hose: slot('hose', 'Black ribbed hose', '#3e4246', 0, 0.55),
  band: slot('band', 'Hose clamp steel', '#b9bec1', 0.8, 0.34),
  batteryBody: slot('battery', 'Battery case', '#2b3440', 0, 0.5),
  batteryLid: slot('lid', 'Battery lid', '#9c2622', 0, 0.48),
  heaterTube: slot('tube', 'Clear heater tube', '#ffffff', 0, 0.1, { finish: { film: { tint: '#dfe7ea', edge: '#8d9ca5', wall: 0.10, most: 0.7, shade: 0.12, gloss: 1 } } }),
  coil: slot('coil', 'Heating coil', '#857a73', 0.7, 0.42),
};
Object.assign(SLOTS, WHOLE);
