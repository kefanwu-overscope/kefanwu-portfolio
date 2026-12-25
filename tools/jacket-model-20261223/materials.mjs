// The colours and finishes, matched by eye to photographs of the built module (private, not in this repository), on the site's
// white studio. `label` names the slot where a part has more than one. sRGB colours here, linear in the package.
const linear = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
const slot = (label, name, srgb, metalness, roughness, more = {}) => ({ label, material: { name, baseColor: [...linear(srgb), 1], metalness, roughness, opacity: 1, doubleSide: false, colorSpace: 'linear', emissive: [0, 0, 0], emissiveIntensity: 0, transmission: 0, ior: 1.46, clearcoat: 0, clearcoatRoughness: 0.24, ...more, tracks: {}, initialTracks: {} } });
// Grain: scale in cells per package unit (125 mm), stretched by mappingScale along the package's x, y, z. 1 cell = 125 / scale mm.
const grain = (scale, mappingScale, bumpStrength, bumpDistance, roughnessVariation, detail = 2) => ({ surfaceDetail: { scale, mappingScale, detail, roughness: 0.55, lacunarity: 2, bumpStrength, bumpDistance, roughnessVariation } });

// The board in the two front views (figure 8): even light, because the module's long shadow on it reads as a stain there.
export const EVEN_BOARD = { baseColor: [...linear('#e2d7bf'), 1], procedural: undefined };

export const SLOTS = {
  aluminumMilled: slot('milled faces', 'Milled aluminum', '#c9ccce', 0.85, 0.42, grain(150, [0.05, 1, 1], 0.5, 0.0012, 0.22)),
  aluminumEdge: slot('cut edges', 'Aluminum, waterjet edge', '#b3b6b8', 0.7, 0.58, grain(130, [1, 1, 0.07], 0.6, 0.0016, 0.2)),
  aluminumFloor: slot('channel floors', 'Milled aluminum, floor of the channels', '#999da0', 0.8, 0.46, grain(150, [0.05, 1, 1], 0.5, 0.0012, 0.22)),
  aluminumGroove: slot('groove', 'Aluminum, O-ring groove', '#75797b', 0.6, 0.62),
  aluminumThread: slot('threads', 'Aluminum, cut thread', '#8f9395', 0.75, 0.42),
  rubber: slot('rubber', 'Black rubber', '#1b1c1d', 0, 0.68),
  ceramic: slot('ceramic', 'White ceramic', '#d0cfca', 0, 0.55),
  pellet: slot('pellets', 'Pellets between the plates', '#7c7f80', 0.4, 0.5),
  peltierCore: slot('core', 'Shaded gap between the plates', '#3b3c3d', 0, 0.9),
  wireRed: slot('red lead', 'Red lead', '#7c2b28', 0, 0.62),
  wireBlack: slot('black lead', 'Black lead', '#26282a', 0, 0.62),
  finEnd: slot('fin ends', 'Black heatsink, fin ends', '#474b4e', 0.25, 0.5),
  heatsink: slot('black fins', 'Black heatsink', '#1f2123', 0.25, 0.5),
  spacer: slot('spacers', 'Black plastic spacer', '#26282a', 0, 0.55),
  printBlack: slot('black print', 'Black print', '#232527', 0, 0.52, grain(190, [0.03, 1, 0.03], 0.3, 0.0008, 0.05, 0)),
  printRed: slot('red print', 'Dark red print', '#640b17', 0, 0.58, grain(190, [1, 0.03, 0.03], 0.25, 0.0008, 0.05, 0)),
  plasticWhite: slot('white plastic', 'White fan plastic', '#d3d6d8', 0, 0.5),
  plasticFrame: slot('white frame', 'White fan plastic, frame', '#8b9195', 0, 0.55),
  plasticBlack: slot('black plastic', 'Black plastic', '#202224', 0, 0.48),
  radiator: slot('black paint', 'Radiator, black paint', '#1b1d1f', 0.2, 0.42),
  fins: slot('fins', 'Radiator fins', '#303336', 0.35, 0.5),
  tubes: slot('tubes', 'Radiator, flat tubes', '#1f2123', 0.3, 0.5),
  hoseClear: slot('hose', 'Clear hose', '#98a2a7', 1, 0.08, { opacity: 0.2, transparent: true, doubleSide: true, depthWrite: false, clearcoat: 1, clearcoatRoughness: 0.06 }),
  water: slot('water', 'Water', '#f2f5f6', 0, 0.2, { opacity: 0.22, transparent: true, depthWrite: false }),
  sheetSteel: slot('sheet', 'Bare sheet steel', '#8a8e91', 1, 0.32, grain(120, [1, 1, 0.12], 0.25, 0.0008, 0.12)),
  sheetEdge: slot('sheet edges', 'Sheet steel, cut edge', '#6d7174', 0.7, 0.55),
  sheetBracket: slot('bracket', 'Bare steel bracket', '#94989b', 0.8, 0.48),
  wood: slot('wood', 'Birch plywood', '#cdb590', 0, 0.68, { procedural: { type: 'noise', coordinateSpace: 'object', scale: 62, mappingScale: [1, 1, 0.03], rotation: 0, detail: 2, roughness: 0.55, lacunarity: 2.2, ramp: [{ position: 0.25, color: [...linear('#bda179'), 1] }, { position: 0.75, color: [...linear('#d2bb93'), 1] }], bumpStrength: 0.1, bumpDistance: 0.0004 } }),
  woodEdge: slot('laser-cut edge', 'Plywood, laser-cut edge', '#3f2c1e', 0, 0.85),
  woodPly: slot('plies', 'Plywood, laser-cut edge, lighter plies', '#7d5d40', 0, 0.85),
  screwBlack: slot('screws', 'Black screws', '#232426', 0.45, 0.42),
  zinc: slot('nuts', 'Zinc nuts', '#a9adb0', 0.8, 0.38),
  brass: slot('brass screws', 'Brass screws', '#b08d4a', 0.8, 0.36),
  fitting: slot('fitting', 'Plated fitting', '#b9bdc0', 0.9, 0.26),
  clampSteel: slot('clamps', 'Clamp steel', '#aeb3b6', 0.85, 0.34),
  grip: slot('red grips', 'Red clamp grip', '#a81518', 0, 0.42),
};
