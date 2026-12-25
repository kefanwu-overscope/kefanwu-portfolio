// Colours and finishes, matched by eye to the lab's photographs (private, not in this repository) on the site's white studio. sRGB here, linear in the package.
const slot = (name, srgb, metalness, roughness, more = {}) => ({ name, srgb, metalness, roughness, ...more });
const grain = (scale, mappingScale, bumpStrength, bumpDistance, roughnessVariation) => ({ surfaceDetail: { scale, mappingScale, detail: 2, roughness: 0.55, lacunarity: 2, bumpStrength, bumpDistance, roughnessVariation } });
export const SLOTS = {
  base: slot('Dark grey textured housing', '#44484d', 0, 0.62, grain(420, [1, 1, 1], 0.35, 0.0006, 0.1)),
  panel: slot('Black panel', '#1d1f21', 0, 0.5), rubber: slot('Black rubber', '#17181a', 0, 0.75), black: slot('Black painted steel', '#232527', 0.15, 0.48), bellows: slot('Black bellows', '#1d1e20', 0, 0.78),
  white: slot('Warm white column', '#dcdad3', 0, 0.55), yellow: slot('Yellow stop', '#e0a51c', 0, 0.5), red: slot('Red stop button', '#c3242a', 0, 0.38), green: slot('Green lamp', '#4fae57', 0, 0.4),
  steel: slot('Turned steel', '#b9bdc0', 0.85, 0.32), ground: slot('Ground tool steel', '#a3a7a8', 0.8, 0.42, grain(260, [0.08, 1, 1], 0.35, 0.0005, 0.2)), blackSteel: slot('Blackened steel', '#2c2e30', 0.5, 0.46), aluminum: slot('Bare aluminum', '#c6c9cb', 0.8, 0.42),
  nickel: slot('Satin nickel', '#aaa196', 0.82, 0.4, grain(300, [1, 1, 1], 0.25, 0.0004, 0.16)), nickelSide: slot('Satin nickel, turned edge', '#9c948a', 0.82, 0.36),
  jaw: slot('Hardened steel', '#b4b8ba', 0.85, 0.36), plate: slot('Blank steel plate', '#c9c8c2', 0.4, 0.5), spring: slot('Spring wire', '#b5b8ba', 0.85, 0.3), cable: slot('Grey cable', '#6d7174', 0, 0.6), shade: slot('Dark recess', '#26282a', 0.2, 0.6),
  fabric: slot('Black woven fabric', '#1b1c1f', 0, 0.74), ink: slot('Curve', '#0072bd', 0, 0.55), axis: slot('Axes', '#5c6670', 0, 0.6),
  film: slot('Clear film', '#8ab6d0', 0, 0.16, { opacity: 0.62, transparent: true, depthWrite: false, doubleSide: true }), filmEdge: slot('Film edge', '#437b9b', 0, 0.35),
  // the kits' own
  blue: slot('Blue table', '#35678f', 0, 0.55), print: slot('Printed line', '#e9eef1', 0, 0.6), edge: slot('Light grey casting', '#c3c6c8', 0.1, 0.5), head: slot('Grey head', '#aeb2b5', 0.05, 0.45), clear: slot('Clear strip', '#dbe7ee', 0, 0.12),
  case: slot('Black chrome case', '#2a2c2f', 0.6, 0.28), lcd: slot('Grey display', '#a9b1aa', 0, 0.35),
};
