// The front rotor's six versions as one disc (seven-tours-20261223; V3 since rotor-v3-20270107): its holes and its rim change from one version to the next
// along a line that runs once round. Loaded parts of a tour (tour.assets) and their places; no picture, no caption, no numbers.
// How to use it: tools/brake-front-20261223/README.md, "The six versions". The meshes and their generator: that folder.
//
// Everything follows one number, `at`: 0 to 5, the version (ROTOR_VERSIONS) and the share of the way to the next. No state is kept,
// so a seek lands on the same picture from either side. At a whole number one version is drawn and nothing else. Between two, each
// is drawn on its own side of the line, decided for every pixel by its angle about the axle; the two share every face they both
// have, and where one of them is solid and the other is open, the solid one shows its cut section: no seam, no gap, no moment
// without a disc. The line starts at the top (or at `start` degrees) and runs clockwise as seen from outboard.
export const ROTOR_VERSIONS = Object.freeze(['mk7', 'diamond', 'small-holes', 'fallback', 'design-review', 'v3']);
export const FILE = 'rotor-versions.cb3a3d8dddf70bab.glb.gz';
export const PACKAGE = 'brake-front-20270118/manifest.5da6a552da115e78.json'; // whose finishes the disc wears
// The model's own frame: the disc's middle, and its units a millimetre. A file's step: its numbers a millimetre (a file's node has the
// model's axes, or the machine's).
export const FRAME = Object.freeze({ origin: Object.freeze([0, 0, 1.425]), unit: 0.0146981627 });
const STEP = 1 / 128, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const number = (v) => { const s = String(Number(v.toPrecision(9))); return /[.e]/.test(s) ? s : `${s}.0`; };

// The site's finishes (studio-inspector-materials.js, studio-finishes-20261223.js) read a point's place in the model's own units;
// a loaded file has whole numbers instead. This puts the places back, and gives the kits' own shaders vFileAt (millimetres) and
// vFileNormal, in the file's axes.
export function fileShader({ step, unit, origin = [0, 0, 0] }) {
  return { head: 'varying vec3 vFileAt;\nvarying vec3 vFileNormal;', vertexHead: 'varying vec3 vFileAt;\nvarying vec3 vFileNormal;',
    vertex: [['void main() {', `void main() {\n\tvFileAt = (position - 32768.0) * ${number(step)};\n\tvFileNormal = normal;\n\tvec3 fileAt = vFileAt * ${number(unit)} + vec3(${origin.map(number).join(', ')});`],
      ['attribute vec3 objectCoordinates;', ''], ['vStudio_objectCoordinates = objectCoordinates;', 'vStudio_objectCoordinates = fileAt;'], ['vFinishAt = position;', 'vFinishAt = fileAt;'],
      ['vStudio_surfaceScale = length(modelViewMatrix[0].xyz);', `vStudio_surfaceScale = length(modelViewMatrix[0].xyz) * ${number(1 / (step * unit))};`]] };
}
// Materials made as the page makes them, from slots as a model's manifest writes them.
export async function slotFinishes({ THREE, slots, both = false }) {
  const [{ installSourceMaterial }, { installStudioFinish, finishesFor }] = await Promise.all([import('./studio-inspector-materials.js?v=refined-20260930'), import('./studio-finishes-20261223.js')]), made = new Map();
  await finishesFor({ materials: slots });
  return {
    get(name) {
      const own = slots.find((slot) => slot.name === name);
      if (!own) return null;
      if (!made.has(name)) {
        const material = new THREE.MeshPhysicalMaterial({ name, color: new THREE.Color().setRGB(...own.baseColor.slice(0, 3)), metalness: own.metalness, roughness: own.roughness, ior: own.ior ?? 1.5, clearcoat: own.clearcoat ?? 0, clearcoatRoughness: own.clearcoatRoughness ?? 0.03, ...(both ? { side: THREE.DoubleSide, shadowSide: THREE.BackSide } : {}) });
        material.userData = { source: own, motionUniforms: {} };
        installSourceMaterial(material, own); installStudioFinish(material, own); made.set(name, material);
      }
      return made.get(name);
    },
    dispose() { for (const material of made.values()) material.dispose(); made.clear(); },
  };
}
export async function packageSlots(manifest) {
  const response = await fetch(new URL(manifest, document.baseURI), { cache: 'force-cache' });
  if (!response.ok) throw new Error(`Brake rotor: ${response.status}`);
  return (await response.json()).materials;
}

// The faces as the plate comes: darker and duller than ground, and not quite even. done: 0 as cut, 1 ground (a GLSL expression).
// (The three numbers are a share of the package's own iron colour: change that colour and these have to follow, or the ground band fades.)
// DULL_HEAD goes into the same shader's head. (Each layer of the unevenness is turned another way, or their squares line up and show.)
export const DULL_HEAD = `float dullHash(vec2 p) { p = fract(p * vec2(0.1031, 0.1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
float dullNoise(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); return mix(mix(dullHash(i), dullHash(i + vec2(1.0, 0.0)), f.x), mix(dullHash(i + vec2(0.0, 1.0)), dullHash(i + vec2(1.0, 1.0)), f.x), f.y); }
float dullUneven(vec2 p) { return 0.40 * dullNoise(mat2(0.82, 0.57, -0.57, 0.82) * p * 0.034 + 91.0) + 0.27 * dullNoise(mat2(0.31, 0.95, -0.95, 0.31) * p * 0.071 + 37.0)
	+ 0.19 * dullNoise(mat2(0.96, -0.27, 0.27, 0.96) * p * 0.163 + 11.0) + 0.14 * dullNoise(mat2(0.62, -0.78, 0.78, 0.62) * p * 0.41 + 53.0); }`;
export const dullFace = (done) => ['#include <clearcoat_normal_fragment_begin>', `if (abs(normalize(vFileNormal).x) > 0.9) {
		float dullTone = dullUneven(vFileAt.yz);
		diffuseColor.rgb *= mix(vec3(0.295) * (0.83 + 0.34 * dullTone), vec3(1.0), ${done}); roughnessFactor = mix(0.66 + 0.12 * dullTone, roughnessFactor, ${done}); metalnessFactor = mix(0.45, metalnessFactor, ${done});
	}\n#include <clearcoat_normal_fragment_begin>`];

// The two versions at a place on the way and what each shows: presence p up to 1: the part of the disc the line has passed, p of a
// turn; 2 and over: the part it has still to pass, from p - 2 of a turn on. (One number, as the tour hands a part's shader few.)
// From -1 to 0 the last version goes back to the first by the same line. order: which versions are shown, by their places in the list (all of them).
const ALL = ROTOR_VERSIONS.map((unused, k) => k);
export function versionsAt(at, order = ALL) {
  const last = order.length - 1; at = clamp(Number(at) || 0, -1, last);
  if (at < 0) return at > -1 ? [{ version: order[last], presence: 3 + at }, { version: order[0], presence: 1 + at }] : [{ version: order[last], presence: 2 }];
  const now = Math.min(Math.floor(at), last), way = at - now;
  return way > 0 ? [{ version: order[now], presence: 2 + way }, { version: order[now + 1], presence: way }] : [{ version: order[now], presence: 2 }];
}
// (the hair the two overlap by, as a share of a turn: 0.003 mm at the rim. Less, and rounding leaves a dark pixel here and there.)
const HAIR = 5e-6;
function lineShader(start, unit) {
  const file = fileShader({ step: STEP, unit, origin: FRAME.origin });
  return { key: `brake-rotor-line-1-${start}`, fade: true, uniforms: {}, vertexHead: file.vertexHead, vertex: file.vertex, fragmentHead: `uniform float uTourPresence;\n${file.head}`,
    fragmentStart: `
	float rotorTurn = fract(atan(vFileAt.y, vFileAt.z) * 0.15915494309 + ${number(1 - start / 360)});
	if (uTourPresence < 1.5 ? rotorTurn > uTourPresence + ${number(HAIR)} : rotorTurn < uTourPresence - 2.0 - ${number(HAIR)}) discard;`,
    // The cut section: where the disc is open to the eye its far walls show their backs, exactly where the section would be seen.
    // They are drawn as one flat grey iron.
    fragment: [['#include <clearcoat_normal_fragment_begin>', 'if (!gl_FrontFacing) { normal = normalize(vViewPosition); diffuseColor.rgb = vec3(0.204, 0.205, 0.207); roughnessFactor = 0.8; metalnessFactor = 0.3; }\n#include <clearcoat_normal_fragment_begin>']] };
}

// options:
//   shown    (pose) => { at, opacity = 1, turn = 0 }: the way through the versions; how much of the disc is there (whole while it
//            changes: a see-through disc shows both versions); its turn about the axle, degrees (positive: clockwise from outboard)
//   base     the folder of FILE; manifest: the model's (its finishes)
//   start    where the line starts, degrees clockwise from the top
//   order    which versions are shown and in what order, by their places in ROTOR_VERSIONS (all six); `at` counts through these
export function rotorVersions({ shown, order = ALL, name = 'brake-rotor', base = './assets/model-tour/brake-front-20270118/', manifest = `./assets/studio-motion/${PACKAGE}`, start = 0, wait = 4000, frame = FRAME } = {}) {
  if (typeof shown !== 'function') throw new Error('Brake rotor: shown(pose) says which version is on the stage.');
  const id = (k) => `${name}-${ROTOR_VERSIONS[k]}`, material = Object.freeze({ shader: lineShader(start, frame.unit) });
  const place = (k, pose) => {
    const { at, opacity = 1, turn = 0 } = shown(pose), own = opacity > 0.002 && versionsAt(at, order).find(({ version }) => version === k), half = -turn * Math.PI / 360;
    return { position: frame.origin, quaternion: [Math.sin(half), 0, 0, Math.cos(half)], scale: [1, 1, 1], visible: Boolean(own), opacity, fade: { focus: frame.origin, near: 1e4, far: 2e4, presence: own ? own.presence : 2 } };
  };
  const parts = Object.freeze(ROTOR_VERSIONS.map((version, k) => Object.freeze({ name: id(k), file: 'rotor-versions', node: `rotor-${version}`, material, cast: false, place: (channels, pose) => place(k, pose) })));
  const files = Object.freeze({ 'rotor-versions': Object.freeze({ file: FILE, scale: frame.unit }) }), finish = async ({ THREE }) => slotFinishes({ THREE, slots: await packageSlots(manifest), both: true });
  return { parts, files, finish, has: (part) => part.startsWith(`${name}-`), place: (part, pose) => place(ROTOR_VERSIONS.findIndex((version, k) => id(k) === part), pose),
    assets: Object.freeze({ base, wait, sets: [['rotor-versions']], files, parts, finish }) };
}

// The plate the disc is cut from, and the disc with its faces as they come off the plate: parts of the same file, in the model's own
// place, for a cut with no machine or for the moment after one. The cut is 1.1 mm wide, out of the scrap.
//   shown   (pose) => { raw, rest, slugs, disc }: each null, or { opacity = 1, out = 0 }: how far it stands out of the plate, mm (outboard +)
export function rotorPlate({ shown, name = 'brake-plate', frame = FRAME } = {}) {
  if (typeof shown !== 'function') throw new Error('Brake plate: shown(pose) says which pieces are on the stage.');
  const file = fileShader({ step: STEP, unit: frame.unit, origin: FRAME.origin }), material = Object.freeze({ shader: { key: 'brake-plate-1', uniforms: {}, vertexHead: file.vertexHead, vertex: file.vertex, fragmentHead: `${file.head}\n${DULL_HEAD}`, fragment: [dullFace('0.0')] } });
  const place = (piece, pose) => { const { opacity = 1, out = 0 } = shown(pose)[piece] || { opacity: 0 }; return { position: [frame.origin[0] + out * frame.unit, frame.origin[1], frame.origin[2]], quaternion: [0, 0, 0, 1], scale: [1, 1, 1], visible: opacity > 0.002, opacity }; };
  const parts = Object.freeze(['raw', 'rest', 'slugs', 'disc'].map((piece) => Object.freeze({ name: `${name}-${piece}`, file: 'rotor-versions', node: piece === 'disc' ? 'rotor-v3' : `plate-${piece}`, material, place: (channels, pose) => place(piece, pose) })));
  return { parts, has: (part) => part.startsWith(`${name}-`), place: (part, pose) => place(part.slice(name.length + 1), pose) };
}
