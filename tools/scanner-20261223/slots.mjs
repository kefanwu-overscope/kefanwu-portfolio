// The scanner's materials. Colours are sRGB, judged by eye against photographs on the site's own lights (README.md says from what);
// `finish` is read by studio-finishes-20261223.js, `noise` and `surface` by studio-inspector-materials.js. No slot name is one that
// studio-photo-materials.js replaces for this project.
import { CIRCUIT_SLOTS } from './circuit-slots.mjs';
const S = 0.00564567; // model units to a millimetre
const PRINT = { scale: 160, bumpStrength: 0.05, bumpDistance: 0.0005, roughnessVariation: 0.05 };
// The fine crinkle of foil that was rubbed down by hand: about 2 mm from one fold to the next, longer up the sheet than across it.
const CRINKLE = { scale: 100, detail: 2, roughness: 0.55, lacunarity: 2.1, bumpStrength: 1, bumpDistance: 0.0015, roughnessVariation: 0.15, mappingScale: [1, 1, 0.36] };
// Fine print lines, 0.4 mm apart: closer than the pixels in a whole view, where they run into one tone, and lines in a close-up.
const lines = (axis, line, pitch = 0.4) => ({ axis, from: -4, to: 4, pitch: pitch * S, width: 0.42, line });
const UP = [0, 0, 1], DEPTH = [0, 1, 0];
export const SLOTS = Object.freeze({
  blueUp: { name: 'Blue printed part, layers upward', srgb: '#1e276a', roughness: 0.62, vertexColors: true, surface: PRINT, finish: { specular: 0.3, print: lines(UP, '#1a225f') } },
  blueFlat: { name: 'Blue printed back plate, layers front to back', srgb: '#303c9a', roughness: 0.62, vertexColors: true, surface: PRINT, finish: { specular: 0.3, print: lines(DEPTH, '#2a358a') } },
  blackPrint: { name: 'Black printed hood', srgb: '#26282b', roughness: 0.5, surface: PRINT, finish: { specular: 0.45, print: lines(DEPTH, '#1f2123') } },
  acrylicFace: { name: 'Clear acrylic, face', srgb: '#ffffff', roughness: 0.12, film: true, finish: { specular: 0.45, film: { tint: '#f0f3f4', edge: '#bcc6ca', wall: 0.045, most: 0.3, shade: 0.04, gloss: 0.3 } } },
  // (along the cut edges the tone changes, see edging() in parts.mjs: `shade` is how far)
  acrylicFar: { name: 'Clear acrylic, far cut edge seen through the sheet', srgb: '#ffffff', roughness: 0.3, film: true, vertexColors: true, finish: { specular: 0.2, film: { tint: '#c3cdd1', edge: '#98a4a9', wall: 0.17, most: 0.4, shade: 0.2, gloss: 0.1 } } },
  acrylicEdge: { name: 'Clear acrylic, cut edge', srgb: '#ffffff', roughness: 0.3, film: true, vertexColors: true, finish: { specular: 0.3, film: { tint: '#aab6bb', edge: '#8a979d', wall: 0.24, most: 0.5, shade: 0.36, gloss: 0.2 } } },
  acrylicBlue: { name: 'Clear acrylic, cut edge against a blue part', srgb: '#ffffff', roughness: 0.3, film: true, vertexColors: true, finish: { specular: 0.3, film: { tint: '#7f8fd0', edge: '#5767b4', wall: 0.32, most: 0.6, shade: 0.36, gloss: 0.2 } } },
  acrylicLine: { name: 'Clear acrylic, corner of the cut edge', srgb: '#ffffff', roughness: 0.3, film: true, vertexColors: true, finish: { specular: 0.2, film: { tint: '#6f7c83', edge: '#59666d', wall: 0.72, most: 0.88, shade: 0.34, gloss: 0.2 } } },
  acrylicGlint: { name: 'Clear acrylic, light along the corner of the cut edge', srgb: '#ffffff', roughness: 0.3, film: true, vertexColors: true, finish: { specular: 0.2, film: { tint: '#d3dadd', edge: '#ccd5d9', wall: 0.45, most: 0.6, shade: 0.24, gloss: 0.3 } } },
  plyFace: { name: 'Birch plywood, face', srgb: '#c9b48d', roughness: 0.62, noise: { scale: 3.2, detail: 3, roughness: 0.6, lacunarity: 2.2, mappingScale: [1.1, 17, 9], ramp: ['#bfa67c', '#d3c09c'], bumpStrength: 0.1, bumpDistance: 0.0006 } },
  plyScorch: { name: 'Birch plywood, browned beside the laser cut', srgb: '#ffffff', roughness: 0.62, vertexColors: true },
  plyEdge: { name: 'Birch plywood, laser-cut edge', srgb: '#170d08', roughness: 0.75, finish: { specular: 0.35, print: { axis: UP, from: 0.03482, to: 0.07068, pitch: 0.007172, width: 0.4, line: '#3f2816' } } },
  shade: { name: 'Unlit inside of the box', srgb: '#07080c', roughness: 1, finish: { specular: 0 } },
  rubber: { name: 'Black rubber', srgb: '#1b1c1d', roughness: 0.78 },
  blackPlastic: { name: 'Black moulded plastic', srgb: '#17181a', roughness: 0.36 },
  motorBlack: { name: 'Black motor body', srgb: '#1d1d1f', roughness: 0.33, metalness: 0.25 },
  laminations: { name: 'Motor laminations', srgb: '#26262a', roughness: 0.42, metalness: 0.45, finish: { print: { ...lines(UP, '#0f0f11', 0.5) } } },
  polished: { name: 'Polished rod', srgb: '#d3d7db', roughness: 0.14, metalness: 1 },
  polishedUpright: { name: 'Polished rod, upright', srgb: '#d3d7db', roughness: 0.16, metalness: 0.95, vertexColors: true },
  thread: { name: 'Threaded steel rod', srgb: '#c3c7ca', roughness: 0.24, metalness: 0.96 },
  nickel: { name: 'Nickel-plated flange', srgb: '#dcd6ca', roughness: 0.2, metalness: 0.8, vertexColors: true },
  screw: { name: 'Bright screws and nuts', srgb: '#d5d8da', roughness: 0.2, metalness: 0.96 },
  oxide: { name: 'Black screws', srgb: '#1d1f21', roughness: 0.5, metalness: 0.3 },
  aluminium: { name: 'Machined aluminium', srgb: '#c9cccd', roughness: 0.25, metalness: 0.88 },
  slitAluminium: { name: 'Machined aluminium, darkened in its slits', srgb: '#c9cccd', roughness: 0.27, metalness: 0.88, vertexColors: true },
  brass: { name: 'Brass nut', srgb: '#ccab69', roughness: 0.27, metalness: 0.9 },
  copper: { name: 'Copper foil', srgb: '#e5b196', roughness: 0.27, metalness: 0.88, vertexColors: true, surface: CRINKLE },
  copperTop: { name: 'Copper foil, faces that look up', srgb: '#d99b7e', roughness: 0.5, metalness: 0.8, vertexColors: true, surface: { ...CRINKLE, scale: 60, bumpDistance: 0.0008, mappingScale: [1, 1, 1] } }, // (duller: see parted() in foil.mjs)
  // (the same, but it casts no shadow: it lies a hair behind the outer face and would shade it)
  copperInner: { name: 'Copper foil, inner face', srgb: '#e5b196', roughness: 0.4, metalness: 0.88, vertexColors: true, transparent: true },
  stopRed: { name: 'Red stop cap', srgb: '#9a2c2f', roughness: 0.66, finish: { specular: 0.45 } },
  sheetSteel: { name: 'Galvanised steel case', srgb: '#aaadae', roughness: 0.42, metalness: 0.95, vertexColors: true, surface: { scale: 60, bumpStrength: 0.1, bumpDistance: 0.0006, roughnessVariation: 0.12 } },
  board: { name: 'Dark green circuit board', srgb: '#0e2a20', roughness: 0.5 },
  coil: { name: 'Copper winding', srgb: '#7d5a34', roughness: 0.5 },
  capacitor: { name: 'Dark blue component', srgb: '#1a2438', roughness: 0.4 },
  label: { name: 'Plain white label', srgb: '#f0f0ec', roughness: 0.55 },
  fanFrame: { name: 'Fan frame, warm grey', srgb: '#4a4d4b', roughness: 0.6 },
  fanPad: { name: 'Fan corner pads', srgb: '#454950', roughness: 0.75 },
  fanBlade: { name: 'Fan rotor, dark grey', srgb: '#303335', roughness: 0.5 },
  paleRing: { name: 'Pale ring on a fan hub', srgb: '#8b9093', roughness: 0.5 },
  beltBlack: { name: 'Toothed belt', srgb: '#202123', roughness: 0.82, finish: { specular: 0.4 } },
  braid: { name: 'Black braided sleeve', srgb: '#1f2022', roughness: 0.8, weave: 1.7, finish: { specular: 0.45 } },
  strap: { name: 'Grey woven strap', srgb: '#62656a', roughness: 0.88, weave: 0.45 },
  ivory: { name: 'Ivory terminal block', srgb: '#e6e2d4', roughness: 0.5 },
  lens: { name: 'Sensor lens', srgb: '#1c1116', roughness: 0.06, clearcoat: 1 },
  wireRed: { name: 'Red wire', srgb: '#c8252b', roughness: 0.42 },
  wireOrange: { name: 'Orange wire', srgb: '#cb6a1c', roughness: 0.45 },
  wireTeal: { name: 'Teal wire', srgb: '#23918f', roughness: 0.42 },
  wireBlue: { name: 'Blue wire', srgb: '#1f4ea8', roughness: 0.42 },
  knobBlue: { name: 'Blue trimmer', srgb: '#0f4ea6', roughness: 0.4 },
  wireBrown: { name: 'Brown wire', srgb: '#4a2a1d', roughness: 0.45 },
  wireOlive: { name: 'Olive brown wire', srgb: '#5d5138', roughness: 0.5 },
  wireBlack: { name: 'Black wire', srgb: '#1a1a1c', roughness: 0.45 },
  wireWhite: { name: 'White wire', srgb: '#e8e8e6', roughness: 0.45 },
  // the separate pieces for later beats (props.mjs)
  cardboard: { name: 'Plain cardboard', srgb: '#8e7454', roughness: 0.88, noise: { scale: 90, detail: 2, roughness: 0.7, mappingScale: [0.4, 1, 1], ramp: ['#8c7252', '#907656'] } },
  cardboardEdge: { name: 'Cardboard, cut edge', srgb: '#ffffff', roughness: 0.86, vertexColors: true },
  tape: { name: 'Black tape', srgb: '#202022', roughness: 0.5 },
  targetFace: { name: 'Flat target', srgb: '#dedfdc', roughness: 0.7 },
  steelRule: { name: 'Plain steel rule', srgb: '#c9cccd', roughness: 0.32, metalness: 0.8 },
  ruleMark: { name: 'Rule marks', srgb: '#1e1f20', roughness: 0.6 },
  breadboard: { name: 'White breadboard', srgb: '#ecebe6', roughness: 0.55 },
  breadboardHole: { name: 'Breadboard contacts', srgb: '#3a3b3c', roughness: 0.7 },
  boardBlue: { name: 'Blue controller board', srgb: '#0d2a4e', roughness: 0.4 },
  boardPurple: { name: 'Purple driver board', srgb: '#2c1547', roughness: 0.4 },
  ...CIRCUIT_SLOTS,
});
const linear = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
export const tone = (hex) => linear(hex); // (vertex colours are written linear, as the renderer reads them)
// A manifest slot from an entry above.
// (`weave`: the size of one cell of a woven surface in millimetres; such a part brings its own coordinates, flat on its skin)
export function materialOf({ name, srgb, roughness = 0.5, metalness = 0, clearcoat = 0, vertexColors, finish, surface, noise, weave, transparent }) {
  return { name, baseColor: [...linear(srgb), 1], metalness, roughness, opacity: 1, doubleSide: false, colorSpace: 'linear', emissive: [1, 1, 1], emissiveIntensity: 0, transmission: 0, ior: 1.46,
    clearcoat, clearcoatRoughness: 0.03, tracks: {}, initialTracks: {}, ...(transparent ? { transparent } : {}), ...(vertexColors ? { vertexColors } : {}), ...(finish ? { finish } : {}), ...(surface ? { surfaceDetail: surface } : {}),
    ...(noise ? { procedural: { type: 'noise', coordinateSpace: 'object', ...noise, ramp: noise.ramp.map((hex, i) => ({ position: i ? 0.66 : 0.34, color: linear(hex) })) } } : {}), ...(weave ? { procedural: { type: 'steering-weave', coordinateSpace: 'object', scale: 1 / (weave * S), faceNormal: [0, 0, 1], faceUp: [0, 1, 0], facePlanes: [0, 0] } } : {}) };
}
