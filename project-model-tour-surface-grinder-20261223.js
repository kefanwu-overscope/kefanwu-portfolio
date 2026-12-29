// A plain manual surface grinder for a tour, and the front rotor on its table (seven-tours-20261223): loaded parts (tour.assets) and
// their places. How to use it: tools/brake-front-20261223/README.md, "The surface grinder". Its model and generator: that folder.
// Schematic: which way the disc lay, how many passes it took and how much came off are not recorded.
//
// Everything follows one number, `pass`: 0 to PASSES. Its whole part is the pass, its fraction the way through it: the table runs
// once from side to side (every other pass the other way) and, clear of the disc, moves over by one step. The disc's face is
// drawn ground exactly where the wheel has been, so a seek lands on the same picture from either side.
import { DULL_HEAD, dullFace, FILE as ROTOR_FILE, FRAME, fileShader, number, PACKAGE, packageSlots, slotFinishes } from './project-model-tour-brake-rotor-20261223.js';

export const FILE = 'surface-grinder.37f142dfdd17294f.glb.gz';
export const DISC = Object.freeze({ radius: 95.25, thickness: 4.75 });
export const PASSES = 15;
// mm: the wheel's radius and width; how far to either side of the disc's middle a pass runs; the first pass's line; one step; the
// share of a pass the table runs for (the rest: the step).
export const PASS = Object.freeze({ wheel: 101.5, width: 16, run: 157, first: -87.25, step: 174.5 / (PASSES - 1), share: 0.86 });
const STEP = 1 / 24, ROTOR_STEP = 1 / 128, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), smooth = (u) => { u = clamp(u); return u * u * (3 - 2 * u); };

// Where the wheel stands over the disc (mm from its middle: x to the operator's right, y away from the operator).
// (passes, side: surfaceGrinder's own options)
export function contactAt(pass, passes = PASSES, side = 1) {
  const p = clamp(Number(pass) || 0, 0, passes), k = Math.min(Math.floor(p), passes - 1), f = p - k, run = 0.5 - 0.5 * Math.cos(Math.PI * clamp(f / PASS.share));
  return { x: side * (k % 2 ? -1 : 1) * PASS.run * (2 * run - 1), y: PASS.first + stepOf(passes) * (k + (k < passes - 1 ? smooth((f - PASS.share) / (1 - PASS.share)) : 0)), lane: k };
}
const stepOf = (passes) => -2 * PASS.first / (passes - 1);

// The magnetic table's, the paint's and the wheel's finishes: slots as a model's manifest writes them (sRGB here, made linear below).
const paint = (color, more = {}) => ({ color, metalness: 0, roughness: 0.5, clearcoat: 0.2, clearcoatRoughness: 0.3, ...more }), axis = [0, 0, 1];
export const MACHINE_SLOTS = Object.freeze({
  // (every coat a neutral grey since realism-20270118, `blue` too, whose name the file's parts ask for: the owner wants no violet or blue on the page, and the disc is what is looked at)
  'Machine paint, cream': paint('#b9b8b4'), 'Machine paint, blue': paint('#5c5d5e', { roughness: 0.46 }), 'Machine paint, dark': paint('#353636', { roughness: 0.5 }), 'Machine black': paint('#17181a', { roughness: 0.34 }),
  'Machine cover, black cloth': paint('#1c1d1f', { roughness: 0.92, clearcoat: 0 }), 'Machine button, green': paint('#1d7a45'), 'Machine button, red': paint('#b3261e'),
  'Machined steel': { color: '#b9bcbf', metalness: 0.92, roughness: 0.32 },
  'Magnetic table, ground steel': { color: '#868686', metalness: 0.88, roughness: 0.36, finish: { bare: { axis, scale: 1.4, tone: 0.06, cut: 0.95 } } },
  'Magnetic table, brass lines': { color: '#b3934f', metalness: 0.9, roughness: 0.38 },
  'Grinding wheel, abrasive': { color: '#d9d2c6', metalness: 0, roughness: 0.96, procedural: { type: 'noise', coordinateSpace: 'object', scale: 75, mappingScale: [1, 1, 1], detail: 2, roughness: 0.6, lacunarity: 2.3, ramp: [{ position: 0.3, color: '#b9b0a2' }, { position: 0.72, color: '#eee9e0' }], bumpStrength: 0.6, bumpDistance: 0.01 } },
});
const linear = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
const machineSlots = () => Object.entries(MACHINE_SLOTS).map(([name, { color, procedural, ...slot }]) => ({ name, baseColor: [...linear(color), 1], ...slot, ...(procedural ? { procedural: { ...procedural, ramp: procedural.ramp.map((stop) => ({ ...stop, color: linear(stop.color) })) } } : {}) }));

// The disc's face as it came off the waterjet, and ground where the wheel has been: the same sum as contactAt, for every pixel.
// (the disc lies with its outboard face up and the seat that is up on the car to the left: file x is up, -z right, y away)
// (its rim and its holes lie on the table, where little light gets in: they darken towards it. The page's lights cast no such shade
// inside a hole 10 mm wide. A pass number over PASSES lets the shade go again: shown().shade.)
function groundShader(unit, passes, side) {
  const file = fileShader({ step: ROTOR_STEP, unit, origin: FRAME.origin }), n = number;
  return { key: passes === PASSES && side === 1 ? 'brake-rotor-ground-2' : `brake-rotor-ground-2-${passes}-${side}`, fade: true, uniforms: {}, vertexHead: file.vertexHead, vertex: file.vertex, fragmentHead: `uniform float uTourPresence;\n${file.head}\n${DULL_HEAD}
float discGround(vec2 at) {
	float lane = min(floor(uTourPresence), ${n(passes - 1)}), run = 0.5 - 0.5 * cos(3.14159265 * clamp((uTourPresence - lane) / ${n(PASS.share)}, 0.0, 1.0));
	float line = ${n(PASS.first)} + ${n(stepOf(passes))} * lane, way = mod(lane, 2.0) < 0.5 ? ${n(side)} : ${n(-side)}, front = ${n(PASS.run)} * (2.0 * run - 1.0);
	float before = lane < 0.5 ? 0.0 : 1.0 - smoothstep(-0.25, 0.25, at.y - (line - ${n(stepOf(passes))} + ${n(PASS.width / 2)}));
	float now = (1.0 - smoothstep(-0.25, 0.25, at.y - (line + ${n(PASS.width / 2)}))) * (1.0 - smoothstep(-1.2, 1.2, way * at.x - front));
	return max(before, now);
}`,
    fragmentStart: '\n\tfloat discDone = discGround(vec2(-vFileAt.z, vFileAt.y));',
    fragment: [dullFace('discDone'), ['#include <clearcoat_normal_fragment_begin>', `if (abs(normalize(vFileNormal).x) <= 0.9) diffuseColor.rgb *= mix(1.0, mix(0.15, 0.65, smoothstep(${n(-DISC.thickness / 2)}, ${n(DISC.thickness / 2)}, vFileAt.x)), 1.0 - clamp(uTourPresence - ${n(passes)}, 0.0, 1.0));\n#include <clearcoat_normal_fragment_begin>`]] };
}

// The shade on the floor round the machine's foot (mm: its sides, its underside), deepest at the foot and gone in some 300 mm.
const FOOT = Object.freeze({ x: [-318, 318], y: [-233, 603], z: -1010 });
const FLOOR = Object.freeze({ key: 'brake-grinder-floor', fade: true, uniforms: {}, vertexHead: 'varying vec2 vFloorAt;', vertex: [['#include <project_vertex>', '#include <project_vertex>\n\tvFloorAt = position.xy;']],
  fragmentHead: 'uniform float uTourPresence; varying vec2 vFloorAt;',
  fragment: [['#include <color_fragment>', `#include <color_fragment>
	vec2 floorOff = max(abs(vFloorAt - vec2(${number((FOOT.x[0] + FOOT.x[1]) / 2)}, ${number((FOOT.y[0] + FOOT.y[1]) / 2)})) - vec2(${number((FOOT.x[1] - FOOT.x[0]) / 2)}, ${number((FOOT.y[1] - FOOT.y[0]) / 2)}), 0.0);
	float floorFar = length(floorOff);
	diffuseColor.a *= uTourPresence * (0.34 * exp(-floorFar / 26.0) + 0.17 * exp(-floorFar / 120.0)) * (1.0 - smoothstep(260.0, 640.0, floorFar));`]] });

// options:
//   shown   (pose) => { pass, lift = 0, spin = 0, machine = 1, guard = 1, tray = 1, floor = 1, disc = 1, shade = 1, aside = [0, 0], fade = [260, 620], rest = 1 }: the pass (0 to PASSES); how far the head
//           is up, mm; the wheel's turn, degrees; the machine's, its wheel guard's, its splash tray's, the soft
//           shade on the floor it stands on, and the disc's presence (0 gone); the table's shade in the disc's holes, which can be let go (to 0) once the last pass is done;
//           how far the table stands off its stroke, mm to the operator's right and away from them (while the disc is laid on it: 0 as soon as a
//           pass begins);
//           where the machine goes white with its distance from the wheel, mm (its guard never does); and how much of the saddle's colour is left, of
//           which a close view would show no more than a haze under the table
//   passes  how many strokes take the wheel across the disc (15: one every 12.5 mm, less than its width). Fewer are a time lapse, each still
//           from side to side; `pass` then runs from 0 to that
//   side    1: the first stroke begins with the disc at the operator's right; -1: at the left
//   frame   where the magnetic table's middle stands in the model's units, and its units a millimetre: by default so that the disc
//           lies at the model's own middle
export function surfaceGrinder({ shown, name = 'grinder', base = './assets/model-tour/brake-front-20270118/', manifest = `./assets/studio-motion/${PACKAGE}`, wait = 4000, passes = PASSES, side = 1, frame = { origin: [0, 0, FRAME.origin[2] - DISC.thickness / 2 * FRAME.unit], unit: FRAME.unit } } = {}) {
  if (typeof shown !== 'function') throw new Error('Surface grinder: shown(pose) says how far the work is.');
  const { unit } = frame, point = (at) => at.map((v, k) => frame.origin[k] + v * unit), focus = point([0, 0, DISC.thickness]), still = [0, 0, 0, 1];
  const about = (a, degrees) => { const half = degrees * Math.PI / 360; return [a[0] * Math.sin(half), a[1] * Math.sin(half), a[2] * Math.sin(half), Math.cos(half)]; };
  const state = (pose) => { const s = { pass: 0, lift: 0, spin: 0, machine: 1, guard: 1, tray: 1, floor: 1, disc: 1, shade: 1, aside: [0, 0], fade: [260, 620], rest: 1, ...shown(pose) }, at = contactAt(s.pass, passes, side); return { ...s, x: s.aside[0] - at.x, y: s.aside[1] - at.y, up: DISC.thickness + s.lift }; };
  const stand = (s, at, quaternion = still, more = {}) => ({ position: point(at), quaternion, scale: [1, 1, 1], visible: s.machine > 0.002, opacity: 1, fade: { focus, near: s.fade[0] * unit, far: s.fade[1] * unit, presence: smooth(s.machine) }, ...more });
  // (the two handwheels on the saddle's front go with it)
  const withSaddle = (s) => ({ fade: { focus, near: s.fade[0] * unit, far: s.fade[1] * unit, presence: smooth(s.machine) * smooth(s.rest) } });
  // (the folded covers fill the slot under and over the head's slide: z -66 to 556, the slide 46 to 284 with the head down on the
  // table; half a millimetre short at every end)
  const PLACES = {
    base: (s) => stand(s, [0, 0, 0]), saddle: (s) => stand(s, [0, s.y, 0], still, withSaddle(s)), table: (s) => stand(s, [s.x, s.y, 0]), tray: (s) => stand(s, [s.x, s.y, 0], still, { visible: s.machine * s.tray > 0.002, opacity: s.tray }), head: (s) => stand(s, [0, 0, s.up]), guard: (s) => stand(s, [0, 0, s.up], still, { visible: s.machine * s.guard > 0.002, opacity: s.guard, fade: { focus, near: 1e4, far: 2e4, presence: smooth(s.machine) } }),
    wheel: (s) => stand(s, [0, 0, s.up + PASS.wheel], about([0, 1, 0], s.spin)),
    'pleats-under': (s) => stand(s, [0, 314, -65.5], still, { scale: [1, 1, (s.up + 45.5 + 65.5) / 100] }), 'pleats-over': (s) => stand(s, [0, 314, s.up + 284.5], still, { scale: [1, 1, Math.max(0.05, (555.5 - 284.5 - s.up) / 100)] }),
    'handwheel-table': (s) => stand(s, [-238, -436.3 + s.y, -176], about([0, 1, 0], s.x * 3.6), withSaddle(s)), 'handwheel-cross': (s) => stand(s, [40, -436.3 + s.y, -224], about([0, 1, 0], s.y * 18), withSaddle(s)), 'handwheel-down': (s) => stand(s, [232, 372, 552], about([1, 0, 0], s.lift * 6)),
  };
  // The floor: no more than the machine's own soft shade on it, so that it stands on something; a part of the rig's (own), not of the file.
  const floor = (s) => ({ position: point([0, 0, 0]), quaternion: still, scale: [unit, unit, unit], visible: s.machine * s.floor > 0.002, opacity: 1, fade: { focus, near: 1e4, far: 2e4, presence: smooth(s.machine) * smooth(s.floor) } });
  const own = Object.freeze([Object.freeze({ name: `${name}-floor`, shadow: false, renderOrder: -1, material: Object.freeze({ color: '#23272c', basic: true, toneMapped: false, transparent: true, shader: FLOOR }), build: () => ({ position: Float32Array.from([-1100, -1000, FOOT.z, 1240, -1000, FOOT.z, 1240, 1370, FOOT.z, -1100, 1370, FOOT.z]), index: Uint32Array.from([0, 1, 2, 0, 2, 3]) }) })]);
  // The disc on the table: where the model's own rotor has to be to lie there too.
  const LYING = [0, -Math.SQRT1_2, 0, Math.SQRT1_2];
  const disc = (s) => ({ position: point([s.x, s.y, DISC.thickness / 2]), quaternion: LYING, scale: [1, 1, 1], visible: s.disc > 0.002, opacity: s.disc, fade: { focus, near: 1e4, far: 2e4, presence: clamp(Number(s.pass) || 0, 0, passes) + (s.pass >= passes ? 1 - clamp(s.shade) : 0) } });
  const shader = fileShader({ step: STEP, unit }), plain = Object.freeze({ machine: true, shader: { key: 'brake-grinder-1', uniforms: {}, vertexHead: shader.vertexHead, vertex: shader.vertex } });
  const parts = Object.freeze([...Object.keys(PLACES).map((id) => Object.freeze({ name: `${name}-${id}`, file: 'surface-grinder', node: `grinder-${id}`, material: plain, fades: id === 'guard' || id === 'tray', place: (channels, pose) => PLACES[id](state(pose)) })),
    Object.freeze({ name: `${name}-disc`, file: 'rotor-versions', node: 'rotor-v3', material: Object.freeze({ shader: groundShader(unit, passes, side) }), place: (channels, pose) => disc(state(pose)) })]);
  const files = Object.freeze({ 'surface-grinder': Object.freeze({ file: FILE, scale: unit }), 'rotor-versions': Object.freeze({ file: ROTOR_FILE, scale: unit }) });
  const finish = async ({ THREE }) => slotFinishes({ THREE, slots: [...await packageSlots(manifest), ...machineSlots()], both: true });
  return { parts, own, files, finish, point, disc: (pose) => disc(state(pose)), has: (part) => part.startsWith(`${name}-`), place: (part, pose) => { const id = part.slice(name.length + 1), s = state(pose); return id === 'disc' ? disc(s) : id === 'floor' ? floor(s) : PLACES[id]?.(s) || null; },
    assets: Object.freeze({ base, wait, sets: [['surface-grinder', 'rotor-versions']], files, parts, finish }) };
}
