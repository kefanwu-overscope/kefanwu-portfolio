// The FSAE brake rotor's model tour (seven-tours-20261223), on the shared engine (project-model-tour-20261221.js) and renderer.
// Two chapters: Design (what the rotor has to do, its iron, its heat, its versions, the results of the design review) and
// Fabrication (waterjet, surface grinder, and the brake it belongs to).
//
// It poses the front brake's package (assets/studio-motion/brake-front-20270118/) itself, and after its first frame fetches the
// rotor's versions and the shop's machines (tour.assets). Words on stage are the page's own, each with the field it is read from.
// What is recorded, what is read from photographs and what is schematic: tools/model-tour/README.md, "The brake rotor's tour".
//
// The strength and the fatigue beat (rotor-v3-20270108) stand after the thermal result (STRENGTH): V3 on a normal lap, based on test-day results and on
// the worst case, then its worst-case fatigue life. The beats on
// either side start and end so that the tour runs the same with them and without them (tools/room-tests/model-tour-brakeSim.test.mjs).
import { rotorVersions } from './project-model-tour-brake-rotor-20261223.js';
import { toolkit } from './project-model-tour-toolkit-20261223.js';
import { CUTTING, rotorCut } from './project-model-tour-brake-cut-20261223.js';
import { heatBeats, withHeat } from './project-model-tour-brake-heat-20261223.js';
import { withLoad } from './project-model-tour-load-20270118.js'; // the braking load comes on while the strength map is watched
import { DISC, surfaceGrinder } from './project-model-tour-surface-grinder-20261223.js';
import { grinderShown, leaving, makingBeats, SHOWN_VERSIONS, STROKES, VERSIONS_SHOWN } from './project-model-tour-brake-making-20261223.js';

// Source units a millimetre, and the middle of the disc: x is the axle (outboard positive), z up; the caliper sits at +y.
export const MM = 0.0146981627, MID = Object.freeze([0, 0, 1.425]);
const at = (x, y, z) => [x * MM, y * MM, MID[2] + z * MM], mm = (...values) => values.map((n) => n * MM);
const DEG = Math.PI / 180, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
// (a phone or a tablet held upright: its stage is narrow, so what leaves and enters has less far to go; read once, when the page loads)
const UPRIGHT = typeof matchMedia === 'function' && matchMedia('(orientation: portrait), (max-width: 767px)').matches;

// ---- The brake's parts, by the package's node names ----
const six = (prefix) => Array.from({ length: 6 }, (unused, k) => `${prefix}${k + 1}`);
export const PARTS = Object.freeze({
  rotor: ['rotor_face_outboard', 'rotor_face_inboard', 'rotor_cut_edge', 'rotor_hole_walls'],
  hub: ['hub_body', 'hub_ends'], pins: six('brake_pin_'), clips: six('pin_clip_'),
  padOut: ['pad_outboard_backing', 'pad_outboard_lining'], padIn: ['pad_inboard_backing', 'pad_inboard_lining'],
  pistonOut: ['piston_outboard'], pistonIn: ['piston_inboard'],
  caliperOut: ['caliper_outboard'], caliperIn: ['caliper_inboard', 'bleed_screw'], bolts: ['caliper_screws', 'pad_pins'],
});
const PADS = [...PARTS.padOut, ...PARTS.padIn], SQUEEZE_OUT = [...PARTS.padOut, ...PARTS.pistonOut], SQUEEZE_IN = [...PARTS.padIn, ...PARTS.pistonIn];
const CALIPER = [...PARTS.caliperOut, ...PARTS.caliperIn, ...PARTS.bolts], CALIPER_ALL = [...CALIPER, ...SQUEEZE_OUT, ...SQUEEZE_IN], MOUNT = [...PARTS.hub, ...PARTS.pins, ...PARTS.clips];
export const BRAKE = Object.freeze([...PARTS.rotor, ...MOUNT, ...CALIPER_ALL]);
const is = (names) => { const set = new Set(names); return (name) => set.has(name); };
const inRotor = is(PARTS.rotor), inMount = is(MOUNT), inPins = is(PARTS.pins), inClips = is(PARTS.clips), inCaliper = is(CALIPER_ALL), pressesIn = is(SQUEEZE_OUT), pressesOut = is(SQUEEZE_IN), outboard = is([...PARTS.caliperOut, ...SQUEEZE_OUT]), inBrake = is(BRAKE);

// How the brake opens, along its own axle, mm (outboard positive): the package's own table (tools/brake-front-20261223/parts.mjs).
const along = (parts, distance) => ({ parts, axis: [1, 0, 0], distance: distance * MM });
export const EXPLODE = Object.freeze({
  caliper: { stagger: 0, members: [along(PARTS.caliperOut, 60), along(PARTS.caliperIn, -60), along(PARTS.bolts, -95)] },
  pads: { stagger: 0, members: [along(PARTS.padOut, 27), along(PARTS.pistonOut, 45), along(PARTS.padIn, -27), along(PARTS.pistonIn, -45)] },
  // (the snap rings come off ahead of the hub, and the pins go the other way)
  mount: { stagger: 0, members: [along(PARTS.pins, 52), along(PARTS.clips, -56), along(PARTS.hub, -42)] },
});
// The pads stand this far off the faces, mm; to brake, they and their pistons close it.
export const CLEARANCE = 0.875;
// In the two beats about heat the pads are seen to close: the caliper's halves stand this much further out on either side, mm, and the pads with
// them, so that the way to the disc is long enough to see (channel `air`; schematic, README).
const AIR = 4;

// ---- Turning and placing ----
const about = (axis, degrees) => { const a = degrees * DEG / 2, k = Math.sin(a); return [axis[0] * k, axis[1] * k, axis[2] * k, Math.cos(a)]; };
const times = ([ax, ay, az, aw], [bx, by, bz, bw]) => [aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz];
const turned = ([x, y, z, w], [a, b, c]) => { const tx = 2 * (y * c - z * b), ty = 2 * (z * a - x * c), tz = 2 * (x * b - y * a); return [a + w * tx + y * tz - z * ty, b + w * ty + z * tx - x * tz, c + w * tz + x * ty - y * tx]; };
const add = (a, b) => a.map((v, k) => v + b[k]), mix = (a, b, u) => a.map((v, k) => v + (b[k] - v) * u);
// A part of the disc or round it, turned with the disc about its middle, which stands `to`.
const placed = (part, { quaternion, to }) => ({ position: add(turned(quaternion, part.position.map((v, k) => v - MID[k])), to), quaternion: times(quaternion, part.quaternion) });

// ---- The rotor's six versions, the plate it is cut from, and the surface grinder (loaded parts) ----
const live = (pose, file) => Boolean(pose.assets?.has(file));
const VERSIONS = rotorVersions({ order: SHOWN_VERSIONS, shown: (pose) => ({ at: pose.channels.version || 0, opacity: pose.channels.versions > 0 ? 1 : 0 }) });
const WATERJET = rotorCut({ mm: MM, middle: MID, upright: UPRIGHT, shown: (c) => ({ bed: c.tank || 0, bridge: c.bridge || 0, head: c.nozzle || 0, near: c.close || 0, piece: c.piece || 0 }) });
const GRINDER = surfaceGrinder({ passes: STROKES, side: -1, shown: grinderShown(UPRIGHT) });
export { STROKES };
const ASSETS = Object.freeze({ ...GRINDER.assets, sets: [['rotor-versions'], ['waterjet'], ['surface-grinder']], files: { ...VERSIONS.files, ...WATERJET.files, ...GRINDER.files }, parts: [...VERSIONS.parts, ...WATERJET.machine.parts, ...GRINDER.parts],
  finish: async (tools) => { const own = await Promise.all([GRINDER.finish(tools), WATERJET.finish(tools)]); return { get: (name, ao) => own[0].get(name, ao) || own[1].get(name, ao), dispose: () => own.forEach((each) => each.dispose()) }; } });

// ---- The disc between a machine and the place where it stands alone ----
// `off`: 0 as it lies on the machine, 1 home. It stands up on its edge, its outboard face towards the reader all the way, and goes home; the other way
// round it is laid down. `lying`: its middle on the machine then.
const ease = (u) => { u = clamp(u); return u * u * u * (u * (u * 6 - 15) + 10); }, part01 = (u, a, b) => ease((u - a) / (b - a));
export function offTable(off, lying) {
  const up = part01(off, 0, 0.56) * 90, home = part01(off, 0.42, 1), rise = (DISC.radius + 8) * Math.sin(up * DEG) * MM;
  return { quaternion: about([0, 1, 0], up - 90), to: mix([lying[0], lying[1], lying[2] + rise], MID, home) };
}
const onGrinder = (pose) => GRINDER.disc(pose).position;
// Out of its plate: straight up first, clear of the plate and the clamps on it, then as above.
const RISE = 52;
export function offPlate(off) {
  const up = part01(off, 0.26, 0.78) * 90, home = part01(off, 0.56, 1), rise = (RISE * part01(off, 0, 0.42) + (DISC.radius + 8) * Math.sin(up * DEG)) * MM;
  return { quaternion: about([0, 1, 0], up - 90), to: mix([MID[0], MID[1], MID[2] + rise], MID, home) };
}
const spun = ({ quaternion, to }, spin) => ({ quaternion: spin ? times(quaternion, about([1, 0, 0], -spin)) : quaternion, to });
// (`out` over 1: the finished disc on its way up out of the picture, before its plate comes)
const discAt = (pose) => { const c = pose.channels; return spun(c.out > 1 ? { quaternion: [0, 0, 0, 1], to: add(MID, [0, 0, leaving(c.out) * MM]) } : c.out < 1 ? offPlate(c.out) : c.off < 1 && live(pose, 'surface-grinder') ? offTable(c.off, onGrinder(pose)) : { quaternion: [0, 0, 0, 1], to: MID }, c.spin); };

// ---- The rig ----
const AWAY = Object.freeze({ position: [0, 0, 0], quaternion: [0, 0, 0, 1], visible: false });
// How far the caliper slides off the rim, and the hub and the pins go along the axle, when they leave the disc alone (mm).
const CALIPER_OFF = UPRIGHT ? 60 : 240, HUB_OFF = 90, PINS_OFF = 90;
export const RIG = Object.freeze({
  procedural: [...WATERJET.own, ...GRINDER.own], deferParts: true, precompile: true,
  // disc: 1 the package's rotor stands there; off: its way off the grinder's table (offTable); spin: the disc, its hub, pins and clips, degrees;
  // clamp: 0 to 1 the pads on the faces; air: 0 to 1 the caliper's halves apart (AIR); caliper, mount: 0 home to 1 gone (the caliper off the rim, the hub and pins along the axle);
  // versions: 1 while the versions stand in the disc's place, version: which of those shown; dull: 1 the disc as it was cut, in the disc's place;
  // cut: the waterjet's clock; piece: 1 the plate and what is cut from it; out: the disc's way out of the plate (offPlate), or over 1 out of the picture; tank, bridge, nozzle: the
  // machine; close: 0 it is seen to its ends, 1 only round the plate; the rest: the grinder.
  channels: Object.freeze(['disc', 'dull', 'out', 'cut', 'piece', 'tank', 'bridge', 'nozzle', 'close', 'off', 'spin', 'clamp', 'air', 'caliper', 'mount', 'versions', 'version', 'grinder', 'ground', 'pass', 'lift', 'wheel', 'shade', 'aside', 'near']),
  prepare(manifest) {
    if (manifest.project !== 'brakeSim') throw new Error('Brake tour: not the brake model.');
    const names = new Set(manifest.nodes.map((node) => node.name));
    for (const name of BRAKE) if (!names.has(name)) throw new Error(`Brake tour: part ${name} missing.`);
    return { groups: {} };
  },
  pose(state, { channels = {}, t = 0, assets = null } = {}) {
    return { channels, t, wheel: 0, assets, key: Object.values(channels).join() };
  },
  transform(state, pose, part) {
    const { channels: c } = pose, { name } = part;
    if (inRotor(name)) {
      // (while the versions' file is on its way the disc itself stays)
      // (so while the grinder's is: the disc stands alone, first dull, then ground)
      if (!(c.disc > 0 || (c.ground > 0 && !(live(pose, 'surface-grinder') && live(pose, 'rotor-versions')))) || (c.versions > 0 && live(pose, 'rotor-versions'))) return AWAY;
      return { ...placed(part, discAt(pose)), visible: true };
    }
    if (inMount(name)) {
      const gone = c.mount || 0, pins = inPins(name), to = [MID[0] + (pins ? PINS_OFF : -HUB_OFF * (inClips(name) ? 1.25 : 1)) * gone * MM, MID[1], MID[2]];
      return { ...placed(part, { quaternion: about([1, 0, 0], -(c.spin || 0)), to }), visible: gone < 0.999 };
    }
    if (inCaliper(name)) {
      const gone = c.caliper || 0, air = (c.air || 0) * AIR, press = (c.clamp || 0) * (CLEARANCE - 0.01 + air) * (pressesIn(name) ? -1 : pressesOut(name) ? 1 : 0);
      return { position: [part.position[0] + (press + (outboard(name) ? air : -air)) * MM, part.position[1] + gone * CALIPER_OFF * MM, part.position[2]], quaternion: part.quaternion, visible: gone < 0.999 };
    }
    if (VERSIONS.has(name)) return VERSIONS.place(name, pose);
    if (WATERJET.has(name)) {
      // (dull: the piece alone, cut long since, until it lies on the grinder; and so all the time while the machine's file is on its way: no plate
      // without its clamps, no hole without a nozzle)
      if (c.dull > 0 || (c.piece > 0 && !live(pose, 'waterjet'))) return name === 'cut-piece' ? WATERJET.place(name, { ...pose, channels: { ...c, piece: c.dull > 0 ? 1 : c.piece, cut: 99 } }, discAt(pose)) : AWAY;
      if (!(c.tank > 0) && !(c.piece > 0)) return AWAY;
      return WATERJET.place(name, pose, (name === 'cut-piece' || name === 'cut-shade') && c.cut > CUTTING.rim[1] ? discAt(pose) : null);
    }
    if (GRINDER.has(name)) return live(pose, 'surface-grinder') ? GRINDER.place(name, pose) : AWAY;
    return AWAY;
  },
  carry(state, pose, group, point, name) {
    const c = pose.channels;
    if (inRotor(name) || group === 'rotor') { const { quaternion, to } = discAt(pose); return add(turned(quaternion, point.map((v, k) => v - MID[k])), to); }
    if (inCaliper(name)) return [point[0], point[1] + (c.caliper || 0) * CALIPER_OFF * MM, point[2]];
    return point;
  },
  points: {
    // The disc on its way out of the plate, as far as the view goes with it.
    lift(state, pose) { const { to } = offPlate(pose.channels.out ?? 1); return [to[0], to[1], MID[2] + (to[2] - MID[2]) * 0.92]; },
    // The middle of the grinder's view: the share of the table's stroke that the view goes with, a little behind the lane; then the disc itself as it lifts off.
    grind(state, pose) {
      const [x, y] = GRINDER.disc(pose).position.map((v) => v / MM), share = UPRIGHT ? 0.36 : 0.3, lane = at(x * share - (UPRIGHT ? 20 : 0), y * share + (UPRIGHT ? 4 : 10), UPRIGHT ? 22 : 0), { off = 0, pass = 0, lift = 0 } = pose.channels;
      // (once the last stroke is done the view turns to the disc while the wheel goes up)
      return pass >= STROKES ? mix(lane, offTable(off, onGrinder(pose)).to, part01(lift, 0, 46)) : lane;
    },
  },
});

// ---- The tour. Times are seconds from each beat's start. ----
const text = (value, source) => Object.freeze({ text: value, source });
// A view from az degrees round the axle (0 from outboard, negative towards the driver's side of the picture) and el degrees up.
const view = (az, el) => ({ dir: [Math.cos(az * DEG) * Math.cos(el * DEG), Math.sin(az * DEG) * Math.cos(el * DEG), Math.sin(el * DEG)] });
// Every channel keeps its last value to the end of its beat (between two beats' keys the engine goes on from one to the other).
const kept = (duration, channels) => Object.fromEntries(Object.entries(channels).map(([name, keys]) => [name, keys.at(-1)[0] < duration - 0.001 ? [...keys, [duration - 0.0005, keys.at(-1)[1]]] : keys]));
const HOME = Object.freeze({ disc: [[0, 1]], dull: [[0, 0]], out: [[0, 1]], cut: [[0, 0]], piece: [[0, 0]], tank: [[0, 0]], bridge: [[0, 0]], nozzle: [[0, 0]], close: [[0, 0]], off: [[0, 1]], spin: [[0, 0]], clamp: [[0, 0]], air: [[0, 0]], caliper: [[0, 0]], mount: [[0, 0]], versions: [[0, 0]], version: [[0, SHOWN_VERSIONS.length - 1]], grinder: [[0, 0]], ground: [[0, 0]], pass: [[0, 0]], lift: [[0, 0]], wheel: [[0, 0]], shade: [[0, 1]], aside: [[0, 0]], near: [[0, 0]] });
const channels = (duration, own) => kept(duration, { ...HOME, ...own });
const light = kept;
const ALONE = Object.freeze({ caliper: [[0, 1]], mount: [[0, 1]] });
// The shop's light: the softbox whole and the page's own lights at their full strength.
const SHOP_LIGHT = Object.freeze({ softbox: [[0, 1]], sheen: [[0, 0]], roll: [[0, 0]], environment: [[0, 1.1]], key: [[0, 1]], fill: [[0, 1]], sky: [[0, 1]] });
// The page's own light, on the numbers a coloured part or a scale needs.
const PAGE_LIGHT = Object.freeze({ softbox: [[0, 0]], sheen: [[0, 0]], roll: [[0, 0]], environment: [[0, 1]], key: [[0, 1]], fill: [[0, 1]], sky: [[0, 1]] });
// The disc turns at most this fast, degrees a second: a tenth of a turn, so that no more than three holes pass any place in a second.
export const TURN = 36;

// Where one beat's camera hands over to the next one's (the brake whole, as framed at the end of the one and the start of the other).
const JOIN = Object.freeze({
  goal: { ...view(36, 16), fit: BRAKE, at: [0.1], margin: 1.1, lens: 14 },
  material: { ...view(46, 40), fit: BRAKE, at: [0.1], margin: 1.1, lens: 15 },
  model: { ...view(10, 36), fit: BRAKE, at: [0.1], margin: 1.16, lens: 14 },
  disc: { ...view(-22, 15), aim: at(0, 0, 0), span: mm(220, 226), phoneSpan: mm(220, 226), lens: 14, margin: 1 },
});

// The opened brake's parts by their names on the page: where each leader ends (the model's own units, on a face seen all the while) and which way it goes.
const NODES = 'caseStudySupplements.brakeSim.sections[8].items[2].value';
const NAMES = Object.freeze([
  { label: text('Rotor', NODES), part: 'rotor_face_outboard', point: [0.035, -0.067, 2.761], phone: true },
  { label: text('Hub', NODES), part: 'hub_ends', point: [0.432, -0.159, 1.7007], phone: true, way: [165, 165] },
  { label: text('Pads', 'caseStudySupplements.brakeSim.sections[2].items[0].label'), part: 'pad_inboard_backing', point: [-0.095, 1.132, 1.604], phone: true, way: [90, 90] },
  { label: text('Caliper', NODES), part: 'caliper_outboard', point: [0.3, 1.45, 0.618], phone: true },
]);
const RESULT = {
  id: 'result', eyebrow: 'Result',
  title: text('22% less rotor mass and 21% less inertia than Mk.7', 'caseStudyData.brakeSim.summary[1][1]'),
  line: text('Designed a lighter Mk.8 brake rotor around its endurance temperature range.', 'projectData.brakeSim.summary'),
  leader: null, duration: 10, travel: [0.2, 1.7], caption: [1.5, 9.2], hold: 4.6,
  camera: { early: true, ...view(47, 16), fit: BRAKE, at: [4.6], margin: 1.06, lens: 14,
    path: [
      { t: 0.2, ...view(-13, 17.2), at: [0], margin: 1.16, lens: 0 },
      { t: 1.7, ...view(14, 17), at: [2.2], margin: 1.08, lens: 10 },
      { t: 3.1, ...view(43, 16), at: [4.6] },
      { t: 6.0, ...view(51, 15), at: [4.6] },
      { t: 8.4, ...view(38, 15), at: [9.4], margin: 1.12 },
      { t: 10, ...JOIN.goal, at: [9.9] },
    ] },
  light: light(10, { softbox: [[0.35, 0], [1.6, 0.85]], sheen: [[0.3, 1]], roll: [[0.3, 40], [1.4, 40], [9.8, -40]], environment: [[0.35, 1], [1.6, 0.92]], key: [[0.35, 1], [1.6, 0.95]], fill: [[0.35, 1], [1.6, 0.7]], sky: [[0.35, 1], [1.6, 0.7]] }),
  explode: { caliper: [[0.6, 0], [2.7, 1], [6.1, 1], [8.3, 0]], pads: [[0.75, 0], [2.9, 1], [5.9, 1], [8.1, 0]], mount: [[0.8, 0], [3.1, 1], [5.7, 1], [7.9, 0]] },
  pose: [], lines: [], overlays: [{ kind: 'parts', items: NAMES, draw: [3.1, 3.5], out: [5.6, 5.8] }],
  channels: channels(10, { spin: [[0, 0], [8.4, 0], [10, 28.8, 'start']] }),
};

// Where the pads bring it to a stand, degrees: four sixths of a turn, the pattern as at the start.
const STOPPED = 240;
const GOAL = {
  // The whole project in one picture: the disc turns, the pads close on it, it slows and stands.
  id: 'goal', eyebrow: 'Goal',
  title: text('Rotor thermal requirements', 'caseStudyData.brakeSim.chapters[0].title'),
  line: text('Keeping the front rotor at 350–450°C for at least 80% of endurance after warm-up.', 'caseStudyData.brakeSim.engineering.goal'),
  leader: null, duration: 9.2, travel: [0, 0.001], caption: [0.9, 8.6], hold: 6.4,
  camera: { ...view(58, 37), lens: 14, fit: BRAKE, at: [0.1], margin: 1.04,
    path: [
      { t: 0.001, ...JOIN.goal },
      { t: 2.8, ...view(56, 37), margin: 1.05 },
      { t: 7.0, ...view(62, 36), margin: 1.03 },
      { t: 9.2, ...JOIN.material, at: [9.1] },
    ] },
  light: light(9.2, { ...SHOP_LIGHT, softbox: [[0, 0.85], [1.2, 1]], sheen: [[0, 1], [1.2, 0]], roll: [[0, -40], [1.2, -40], [1.201, 0]], environment: [[0, 0.92], [1.2, 1.1]], fill: [[0, 0.7], [1.2, 1]], sky: [[0, 0.7], [1.2, 1]], key: [[0, 0.95], [1.2, 1]] }),
  pose: [], lines: [], clear: [{ parts: [...PARTS.caliperOut, 'caliper_screws'], out: [1.2, 2.4], in: [7.3, 8.5], floor: 0.24 }],
  channels: channels(9.2, { spin: [[0, 28.8], [4.8, 28.8 + 4.8 * TURN, 'steady'], [4.8 + 2 * (STOPPED - 28.8 - 4.8 * TURN) / TURN, STOPPED, 'stop']], clamp: [[0, 0], [4.1, 0], [4.9, 1], [7.4, 1], [8.2, 0]] }),
};

const MATERIAL = {
  id: 'material', eyebrow: 'Material',
  title: text('Rotor material', 'caseStudySupplements.brakeSim.sections[2].items[2].label'),
  line: text('The revised perforated, scalloped rotor is specified in ASTM A48 Class 40 cast iron.', 'projectData.brakeSim.details[2].points[0]'),
  leader: null, duration: 8, travel: [0, 0.001], caption: [0.8, 7.3], hold: 4,
  // (the disc alone, and nearer: from above, where the light runs along the ground face and the cut rim stands beside it)
  camera: { ...view(10, 46), lens: 16, fit: PARTS.rotor, at: [0.1], margin: 1.12,
    path: [
      { t: 0.001, ...JOIN.material },
      { t: 2.0, ...view(30, 44), phone: view(30, 34) },
      { t: 6.0, ...view(-4, 46), phone: view(2, 32) },
      { t: 8, ...JOIN.model },
    ] },
  light: light(8, { ...SHOP_LIGHT, sheen: [[0, 0], [1.4, 1], [6.4, 1], [7.9, 0]], roll: [[0, 0], [1.4, -58], [6.6, 46], [7.9, 0]] }),
  pose: [], lines: [], clear: [{ parts: CALIPER_ALL, out: [0.3, 1.2], in: [6.5, 7.5] }, { parts: MOUNT, out: [0.5, 1.4], in: [6.3, 7.3] }],
  channels: channels(8, { spin: [[0, STOPPED]] }),
};

// ---- Beat 5, the versions, and beats 8 and 9, the waterjet and the grinder: project-model-tour-brake-making-20261223.js ----
export const MASSES = Object.freeze(VERSIONS_SHOWN.map(({ from, mass }) => [from, mass]));
const FACE_ON = { ...view(-3, 2), lens: 8, aim: at(0, 0, -4), span: mm(214, 232), phoneSpan: mm(206, 232) };
const MAKING = makingBeats({ at, mm, upright: UPRIGHT, view, light, channels, JOIN, FACE_ON, SHOP_LIGHT, ALONE, on: (x, y, z) => WATERJET.point([x, y, z]) });

const MASS_END = { ...view(-46, 22), aim: at(0, 0, 0), span: mm(196, 212), lens: 14 };
const MASS = {
  id: 'mass', eyebrow: 'Mass',
  title: text('Rotor mass and inertia', 'caseStudyData.brakeSim.engineering.checks[0][0]'),
  line: text('Mass: 1.39 → 1.09 lb (−22%). Inertia: 11.55 → 9.13 lb·in² (−21%).', 'caseStudyData.brakeSim.engineering.checks[0][2]'),
  evidence: text('Design comparison', 'caseStudyData.brakeSim.engineering.checks[0][3]'),
  leader: null, duration: 6.5, travel: [0, 0.001], caption: [0.7, 5.9], hold: 4,
  camera: { ...view(-34, 20), lens: 14, fit: [], aim: at(0, 0, 0), span: mm(200, 206), margin: 1,
    path: [
      { t: 0.001, ...FACE_ON },
      { t: 2.0, ...view(-30, 17), aim: at(0, 0, 0), span: mm(200, 210), lens: 13 },
      { t: 6.5, ...MASS_END },
    ] },
  light: light(6.5, { ...SHOP_LIGHT, sheen: [[0, 0], [1.6, 1]], roll: [[0, 0], [1.6, 52], [6.4, -44]] }),
  pose: [], lines: [],
  channels: channels(6.5, { ...ALONE }),
};

// The two beats about heat, both from the owner's own endurance model run: the thermal model after the material, and the temperature over the 22 laps
// (project-model-tour-brake-heat-20261223.js).
const { heatIn: MODEL, live: THERMAL } = heatBeats({ text, at, mm, view, light, channels, pageLight: PAGE_LIGHT, join: JOIN, faceOn: FACE_ON, massEnd: MASS_END, parts: PARTS, brake: BRAKE, mount: MOUNT, caliperAll: CALIPER_ALL, alone: ALONE, stopped: STOPPED });

// Strength of V3 over one lap, twice on one disc and one colour scale: the result based on test-day results comes on, the one based on the worst case
// (perfect driving conditions, 2,450 N of downforce) wipes over it. Then one map, the worst-case fatigue life. The fields are the analysis' own values at its own nodes on the
// outboard face (assets/model-tour/brake-v3-20270108/, tools/brake-v3-20270107/). The disc stands still; both beats have one view, so that the three
// maps are seen in the same place. Words and numbers are the page's.
const CHECK = 'caseStudyData.brakeSim.engineering.checks', CASES = 'caseStudyData.brakeSim.chapters[3].cases', MAPS = 'caseStudyData.brakeSim.chapters[3].maps';
const MAPPED = { ...view(-3, 2), lens: 8, aim: at(0, 0, UPRIGHT ? -52 : -34), span: mm(214, 272), phoneSpan: mm(206, 300) };
// (one beat's legend, and the lowest value of the map shown under the disc; results: [seconds, number, its short lines]; the legend is drawn again with each)
const mapped = ({ key, label, source, scale = source, ticks, name, results, on, off }) => [
  ...results.map(([from], k) => ({ kind: 'legend', key: `${key}${k + 1}`, label: text(label, source), ticks: ticks.map((tick) => text(tick, scale)), draw: k ? [from, from + 0.01] : [on, on + 0.5], out: k === results.length - 1 ? [off, off + 0.3] : [results[k + 1][0] - 0.01, results[k + 1][0]] })),
  { kind: 'reading', at: at(0, 0, UPRIGHT ? -113 : -109), label: name, values: results.map(([from, value]) => [from, value]), labels: Object.fromEntries(results.flatMap(([, , lines], k) => lines.map((line, n) => [`line${k}${n}`, line]))), notes: results.map(([from, , lines], k) => [from, lines.map((unused, n) => `line${k}${n}`)]), draw: [on, on + 0.4], out: [off, off + 0.3] },
];
const FEA = {
  id: 'strength', eyebrow: 'Strength',
  title: text('Strength over one lap', `${CHECK}[3][0]`),
  line: text('First based on test-day results, then on the worst case', 'caseStudySupplements.brakeSim.sections[8].items[4].value'),
  evidence: text('Calculated', `${CHECK}[3][3]`),
  leader: null, duration: 9.4, travel: [0, 0.001], caption: [0.9, 8.8], hold: 3.8,
  camera: { ...MAPPED, fit: [], margin: 1, legendBand: true, path: [{ t: 0.001, ...JOIN.disc, legendBand: false }, { t: 1.3, ...MAPPED, hold: 8.0 }, { t: 9.4, ...MAPPED }] },
  light: light(9.4, { ...PAGE_LIGHT, softbox: [[0, 1], [1.2, 0]], environment: [[0, 1.1], [1.2, 1]] }), pose: [], lines: [],
  field: { part: 'rotor_face_outboard', load: 'safety', sweep: [1.35, 1.75], stress: [4.9, 5.7], out: [8.9, 9.3] },
  overlays: mapped({ key: 'strength', label: 'Factor of safety', source: `${MAPS}[0].evidence`, scale: `${MAPS}[0].note`, ticks: ['6+', '1'], name: text('Lowest factor of safety', `${CASES}.rows[3][0]`), on: 2.3, off: 8.75, results: [
    [0, text('2.95', `${CHECK}[3][2]`), [text('Based on test-day results', `${CASES}.head[1]`)]],
    [5.3, text('1.19', `${CHECK}[3][2]`), [text('Based on the worst case', `${CASES}.head[2]`), text('Perfect driving, 2,450 N of downforce', 'caseStudySupplements.brakeSim.sections[8].items[6].value')]],
  ] }),
  channels: channels(9.4, { ...ALONE }),
};
const LIFE = {
  id: 'fatigue', eyebrow: 'Fatigue',
  title: text('Worst-case fatigue life', `${CHECK}[4][0]`),
  line: text('Assuming perfect driving conditions and 2,450 N of downforce, counted to the first crack', `${CHECK}[4][1]`),
  evidence: text('Calculated', `${CHECK}[4][3]`),
  leader: null, duration: 5.6, travel: [0, 0.001], caption: [0.4, 4.75], hold: 2.9,
  camera: { ...MAPPED, fit: [], margin: 1, legendBand: true, path: [{ t: 0.001, ...MAPPED }, { t: 0.01, ...MAPPED, hold: 4.5 }, { t: 5.6, ...JOIN.disc, legendBand: false }] },
  light: light(5.6, { ...PAGE_LIGHT, softbox: [[0, 0], [4.55, 0], [5.5, 1]], environment: [[0, 1], [4.55, 1], [5.5, 1.1]] }), pose: [], lines: [],
  screwField: { sweep: [0.3, 1.3], out: [4.1, 4.5] },
  overlays: mapped({ key: 'life', label: 'Endurance events to the first crack, log scale', source: `${MAPS}[1].note`, ticks: ['100 million+', '15'], name: text('Shortest life', `${MAPS}[1].note`), on: 0.8, off: 4.0, results: [
    [0, text('15', `${CHECK}[4][2]`), [text('endurance events', `${CHECK}[4][2]`), text('22 laps of 1 km each', `${CHECK}[4][2]`)]],
  ] }),
  channels: channels(5.6, { ...ALONE }),
};
export const STRENGTH = Object.freeze([FEA, LIFE]);
// (the sweep runs across the disc from the left)
const FIELD = (name, fields) => Object.freeze({ url: `assets/model-tour/brake-v3-20270108/${name}.bin.gz`, part: 'rotor_face_outboard', fields, axial: Object.freeze({ from: at(0, -96, 0), to: at(0, 96, 0), axis: [0, 1, 0] }), lift: 0.4 * MM });

const STATUS = {
  id: 'status', eyebrow: 'Status',
  title: text('Status', 'caseStudyData.brakeSim.summary[2][0]'),
  line: text('Caliper rebuilding, line inspection, rear-cooling work, and vehicle-temperature comparison remain next steps.', 'caseStudySupplements.brakeSim.sections[8].items[4].value'),
  leader: null, duration: 10.4, travel: [0, 0.001], caption: [1.0, 8.6], hold: 6.0,
  camera: { ...view(-15, 15), lens: 8, fit: BRAKE, at: [9], margin: 1.12,
    path: [
      { t: 0.001, ...JOIN.disc },
      { t: 3.4, ...view(18, 16), fit: BRAKE, at: [5], margin: 1.12, lens: 14 },
      { t: 6.6, ...view(24, 16), fit: BRAKE, at: [5], margin: 1.12, lens: 14 },
    ] },
  returnHome: [7.9, 10.3],
  light: light(10.4, { ...SHOP_LIGHT, softbox: [[0, 1], [7.9, 1], [10.2, 0]], environment: [[0, 1.1], [7.9, 1.1], [10.2, 1]] }),
  pose: [], lines: [], clear: [{ parts: MOUNT, out: [-0.2, -0.1], in: [0.3, 1.2] }, { parts: CALIPER_ALL, out: [-0.2, -0.1], in: [2.45, 3.0] }],
  channels: channels(10.4, { mount: [[0, 1], [0.3, 1], [2.0, 0]], caliper: [[0, 1], [1.4, 1], [3.2, 0]], clamp: [[0, 0], [6.9, 0], [7.5, 1], [8.3, 1], [8.9, 0]],
    // (it ends at nought, where the tour began, so that the last picture is the first to the grain of the iron)
    spin: [[0, -120], [3.3, -120], [4.3, TURN / 2 - 120, 'start'], [6.8, TURN / 2 - 30, 'steady'], [7.4666667, 0, 'stop']] }),
};

// The whole tour, with or without the strength beats.
const DESIGN = [RESULT, GOAL, MATERIAL, MODEL, MAKING.versions, MASS, THERMAL], FABRICATION = [MAKING.waterjet, MAKING.grinding, STATUS];
export const FABRICATION_IDS = Object.freeze(FABRICATION.map(({ id }) => id));
export function tourWith(strength) {
  const design = [...DESIGN, ...(strength || [])];
  return Object.freeze({
    key: 'brakeSim', id: 'brakeSim-20261223', subject: 'brake', title: 'FSAE Racecar Brake', whole: Object.freeze(['surface-ground', 'warm-up', 'rear-cooling']),
    sourceMotion: false, rig: RIG, toolkit: withLoad(withHeat(toolkit)), assets: ASSETS, explode: EXPLODE, parts: {}, field: FIELD('strength', ['displacement', 'vonMises']), screwField: FIELD('life', ['vonMises']), legendPicture: true,
    footprint: Object.freeze({ x0: 0.237, x1: 0.819, y0: 0.108, y1: 0.893 }),
    chapters: Object.freeze([{ id: 'design', label: 'Design', from: 0 }, { id: 'fabrication', label: 'Fabrication', from: design.length }]),
    beats: Object.freeze([...design, ...FABRICATION]),
  });
}
export const TOUR = tourWith(STRENGTH);
