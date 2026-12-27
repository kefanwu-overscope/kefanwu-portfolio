// The vine everting robot's new model tour (seven-tours-20261223), on the shared engine (project-model-tour-20261221.js) and renderer: two chapters,
// Design (what it does, how it seals and is fed, what the first vessel did, the study, the three bodies on the one outlet) and Fabrication (the
// waterjet, the frame going on, two of the fabric bodies). It took the place of project-model-tour-vineRobot-20261221.js, which
// stays in the repository, no longer played.
//
// It poses the robot's new package (assets/studio-motion/vine-robot-20261223/: see-through pail, screws, motor, white round converter). Parts that make
// a beat of their own come from their own modules (below); this file stages them: what is on the stage when, from where it is seen, in what light, and
// how one picture becomes the next. What is recorded, what is read from photographs and what is schematic: tools/model-tour/README.md, "The vine
// robot's new tour". Words on stage are the page's own, each with the field it is read from.
import { SHEET_BEAT, SHEET_LONG, SHEET_PARTS, SHEET_CHANNELS, MACHINE, isSheetPart, placeSheetPart } from './project-model-tour-vine-sheets-20261223.js';
import { bodyFrame, chamberBodyParts, chamberPress, chamberUnder, reachOver, barDown, CHAMBER as CHAMBER_SIZE, CHAMBER_STAGES, BAR } from './project-model-tour-vine-bodies-20261223.js';
import { bambooBodyParts, bambooPress, bambooUnder, BAMBOO_STAGES } from './project-model-tour-vine-bamboo-20261223.js';
import { heatSealerParts, OVER, FLOOR } from './project-model-tour-heat-sealer-20261223.js';
import { PLATE_IN_MODEL, PLATE_THICKNESS } from './project-model-tour-vine-plate-20261223.js';
import { gasketJoint, gasketBeat, blockFrame, OPENS } from './project-model-tour-vine-gasket-20261223.js';
import { airLine, airBeat, sheetFrame } from './project-model-tour-vine-air-20261223.js';
import { KIT as VINES, TOUR as VINE_BEATS } from './project-model-tour-vineRobot-spool-20261223.js';
import { FEA } from './project-model-tour-vine-fea-20261223.js';
export { FEA };

// Source units a millimetre (the live tour's fit of the study's surface to the package, 0.00661).
export const MM = 0.00661;
const range = (prefix, from, to) => Array.from({ length: to - from + 1 }, (unused, i) => `${prefix}${from + i}`);
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const DEG = Math.PI / 180;
// (a phone or a tablet held upright: its stage is narrow, so what leaves and enters has less far to go; read once, when the page loads)
const UPRIGHT = typeof matchMedia === 'function' && matchMedia('(orientation: portrait), (max-width: 767px)').matches;
// (where the words stand under the picture and a beat's phone views are taken: the style sheet's own rule)
const STACKED = typeof matchMedia === 'function' && matchMedia('(max-width: 899px), (max-aspect-ratio: 4/5)').matches;
// (a window much wider than high shows more of the bench to either side, and so does any very wide one: the stage's height has a limit)
const VERY_WIDE = typeof matchMedia === 'function' && matchMedia('(min-aspect-ratio: 21/10), (min-width: 2600px)').matches;
export const LAYOUT = Object.freeze({ UPRIGHT, STACKED, VERY_WIDE });

// ---- The robot's parts, by the package's node names, each added screw with what it holds ----
export const VINE = 'Functional vine — growing outer wall, rolling tip, inner retu';
export const PARTS = Object.freeze({
  vessel: ['mat_glass_part_0'],
  // The round body's short end: what stands out of the outlet, and what runs back over the collar, under the turns of clear line that hold it.
  stub: [VINE, 'outlet_tube_end'],
  converter: ['mat_printed_part_30'], converterScrews: ['converter_screws'], coupler: ['mat_aero_part_5', 'outlet_band'], outletGasket: ['mat_rubber_part_4'],
  fixedOutlet: ['mat_brass_part_0'],
  lidMount: ['mat_aero_part_4', 'lid_mount_lower'], lid: ['mat_printed_part_36'], lidGasket: ['mat_rubber_part_2'], lidScrews: ['lid_screws'],
  motor: ['mat_dark_part_0', 'motor_can', 'mat_rubber_part_3', 'mat_rubber_part_1'],
  // The spool, and what holds it at the pail's rim: its top plate, coupling, bearing and fixers.
  spool: ['mat_printed_part_35'], rim: ['mat_aero_part_8', 'mat_steel_part_0', 'mat_steel_part_2', 'mat_printed_part_31', 'mat_printed_part_32'],
  inner: ['mat_aero_part_2', 'mat_aero_part_7', 'mat_steel_part_1', 'mat_steel_part_3', 'mat_steel_part_4', 'mat_rubber_part_0', 'spool_mount_screws'],
  plates: ['mat_aero_part_3', 'mat_aero_part_6', 'mat_aero_part_0', 'mat_aero_part_1'],
  // The three C-shaped brackets with their screws and the printed connectors those hold.
  brackets: ['mat_printed_part_18', 'mat_printed_part_19', 'mat_printed_part_20', ...range('bracket_screws_', 1, 3)],
  connectors: [...range('mat_printed_part_', 0, 17), ...range('mat_printed_part_', 21, 29)],
  feet: ['mat_printed_part_33', 'mat_printed_part_34', 'mat_printed_part_37'],
});
const [NEAR_PLATE, FAR_PLATE, BACK_PLATE, BOTTOM_PLATE] = PARTS.plates, [FAR_FOOT, NEAR_FOOT, BACK_FOOT] = PARTS.feet;
export const ROBOT = Object.freeze(Object.values(PARTS).flat());
const IN_ROBOT = new Set(ROBOT);
// The reinforcement: all that is round the pail; and its brackets' screws, which the saved study does not have.
const FRAME = new Set([...PARTS.plates, ...PARTS.brackets, ...PARTS.connectors, ...PARTS.feet]), SCREWS = PARTS.brackets.filter((name) => name.startsWith('bracket_screws_')), NOT_STUDIED = new Set(SCREWS);

// ---- Beat 1: the robot opens (tour.explode; source units, x out of the back, z up; the outlet looks along -x) ----
// Every part leaves the way it comes off: the lid's stack straight up off the pail's flange, last on first, and the ring behind the flange down; the converter and
// what is on it along the outlet's own axis; the C-shaped brackets straight back, their arms sliding along the side plates;
// then the plates and feet away from the pail. The members of a group leave one after another and come home the other way round.
const UP = [0, 0, 1], OUT = [-1, 0, 0];
export const EXPLODE = Object.freeze({
  top: { stagger: 0.18, members: [
    { parts: PARTS.lidScrews, axis: UP, distance: 1.2 },
    { parts: PARTS.motor, axis: UP, distance: 1.02 },
    { parts: PARTS.lid, axis: UP, distance: 0.74 },
    { parts: PARTS.lidGasket, axis: UP, distance: 0.58 },
    { parts: [...PARTS.spool, ...PARTS.rim], axis: UP, distance: 0.36 },
    // (its ring is behind the pail's flange, as the page says, so it can only come down off it)
    { parts: PARTS.lidMount, axis: UP, distance: -0.1 },
  ] },
  outlet: { stagger: 0.2, members: [
    // (square to the converter's flange, which leans with the pail's wall)
    { parts: PARTS.converterScrews, axis: [-1, 0, -0.0284], distance: 0.86 },
    { parts: [...PARTS.coupler, ...PARTS.stub], axis: OUT, distance: 1.16 },
    { parts: PARTS.converter, axis: OUT, distance: 0.66 },
    { parts: PARTS.outletGasket, axis: OUT, distance: 0.3 },
  ] },
  frame: { stagger: 0.24, members: [
    { parts: [...PARTS.brackets, ...PARTS.connectors], axis: [1, 0, 0], distance: 1.25 },
    { parts: [BACK_PLATE, BACK_FOOT], axis: [1, 0, 0], distance: 0.42 },
  ] },
  // (once the brackets' arms are off them, and the bottom plate once it is out of the feet)
  sides: { stagger: 0.24, members: [
    { parts: [FAR_PLATE, FAR_FOOT], axis: [0, 1, 0], distance: 0.42 },
    { parts: [NEAR_PLATE, NEAR_FOOT], axis: [0, -1, 0], distance: 0.42 },
    { parts: [BOTTOM_PLATE], axis: [0, 0, -1], distance: 0.2 },
  ] },
});

// ---- The fabric bodies on the bench, and their tool ----
// A place for a part that is moved as a whole: turned by `turn` ([axis, degrees] in order) about `about`, which goes to `to`.
const spun = (axis, degrees) => { const a = degrees * DEG / 2, k = Math.sin(a); return [axis[0] * k, axis[1] * k, axis[2] * k, Math.cos(a)]; };
const times = ([ax, ay, az, aw], [bx, by, bz, bw]) => [aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz];
const turned = ([x, y, z, w], [a, b, c]) => { const tx = 2 * (y * c - z * b), ty = 2 * (z * a - x * c), tz = 2 * (x * b - y * a); return [a + w * tx + y * tz - z * ty, b + w * ty + z * tx - x * tz, c + w * tz + x * ty - y * tx]; };
const placeAbout = (quaternion, about, to) => { const from = turned(quaternion, about); return { position: to.map((v, k) => v - from[k]), quaternion }; };
const mixAll = (a, b, u) => a.map((v, k) => v + (b[k] - v) * u);
// Whole numbers along `at` are the places of a list, and between two it goes from one to the next (the channel has the ease);
// `swing`: how far it stands out to the front half way to the next, so that a turn is clear of the tool ([along the jaws, to the front] where it goes
// out at the tool's open end); `turns`: the part of the way in which
// it is turned: tilted before it slides in over the tool's edge, and still tilted until it is off it.
const FIRST = [0, 0.6], LAST = [0.4, 1];
const along = (places, at) => {
  const k = Math.max(0, Math.min(places.length - 2, Math.floor(at))), u = Math.max(0, Math.min(1, at - k)), { swing = 0, turns: [a, b] = [0, 1] } = places[k], to = mixAll(places[k].to, places[k + 1].to, u), v = Math.max(0, Math.min(1, (u - a) / (b - a)));
  if (swing) { const [x, z] = Array.isArray(swing) ? swing : [0, swing], out = Math.sin(Math.PI * u); to[0] += x * out; to[1] += z * out; }
  return { to, turn: mixAll(places[k].turn, places[k + 1].turn, b - a < 1 ? v * v * (3 - 2 * v) : v) };
};
// The bench: the sealer's jaws run along x at the origin of the making scenes, 1 up; work comes in from the front, -y.
const BENCH = [0, 0, 1], bench = (x, y, z = 0) => [x * MM, y * MM, 1 + z * MM];
const BENCH_FRAME = bodyFrame({ origin: BENCH, x: [1, 0, 0], y: [0, 0, 1], z: [0, -1, 0], unit: MM });
const SEALER = heatSealerParts({ name: 'tour-sealer', gap: BAR.gap, frame: BENCH_FRAME });
// What leaves goes off to the left (GONE, mm: right out of the widest picture) and what comes next comes from the right (OFF) behind it,
// both level across the picture, whichever side the view is from: so much to the front for each millimetre along the bench (BY). In a wide picture it
// starts off slowly (LEAVES), so that the next one is close behind it.
const OFF = UPRIGHT ? 560 : 900, GONE = UPRIGHT ? 800 : 1800, LEAVES = UPRIGHT ? [] : ['start'], BY = { chamber: 0.42, bamboo: 0.12, robot: -0.33 };
// The three-chamber body on the bench: [along the jaws, out to the front] of its middle, and how it is turned. Open, its mouth is to the
// right. It is longer than the bar, so a line is pressed in two halves (the body's own module says how it lies for each, chamberUnder): the closed
// end's half goes in and the mouth's sticks out at the tool's open end; it comes out there, goes round on the bench end for end, and the mouth's half
// goes in. Each kind of seam is shown once (the owner, 2026-12-24): the body slides out at the open end and off to the right (`away`), and comes back
// (`back`) with its other line done the same way; then its far end goes in, once.
const turnedTo = (name, turn) => { const at = chamberUnder(name); if ((turn - at.turn) % 360) throw new Error(`Vine tour: ${name} lies the wrong way round.`); return { to: at.to, turn: [turn] }; };
// (how far a body goes off to the right in the middle of its beat: out of the widest picture there)
const ASIDE = UPRIGHT ? 940 : VERY_WIDE ? 2300 : 1250;
// (and from how far the bamboo body, whose picture is a larger one, comes back)
const BAMBOO_FROM = VERY_WIDE && !UPRIGHT ? 1500 : ASIDE;
const CHAMBER_REST = [chamberUnder('oneFar').to[0], 352], ROUND_OUT = { swing: [96, 196], turns: [0.06, 0.94] };
export const CHAMBER_WAY = {
  off: { to: [CHAMBER_REST[0] + OFF, CHAMBER_REST[1] - BY.chamber * OFF], turn: [180] },
  rest: { to: CHAMBER_REST, turn: [180] },
  oneFar: { ...turnedTo('oneFar', 180), ...ROUND_OUT },
  oneNear: { ...turnedTo('oneNear', 360), onto: 1 },
  away: { to: [chamberUnder('oneNear').to[0] + ASIDE, chamberUnder('oneNear').to[1]], turn: [360] },
  // (level across the picture, as what comes from the right does: a phone's view is from further round)
  back: { to: [ASIDE, UPRIGHT ? -210 : 190], turn: [UPRIGHT ? 418 : 396], turns: UPRIGHT ? [0.1, 0.72] : [0.2, 0.84], swing: [0, UPRIGHT ? 170 : 24], onto: 1 },
  first: turnedTo('first', 450),
  out: { to: [0, 520], turn: [405] },
  // (a little to the back as it goes: it is the longest thing here and would leave through the picture's foot)
  gone: { to: [-GONE, 520 + (UPRIGHT ? BY.bamboo : -0.2) * GONE], turn: [405] },
};
const CHAMBER_PLACES = Object.values(CHAMBER_WAY), chamberPlace = (name) => Object.keys(CHAMBER_WAY).indexOf(name);
const CHAMBER_HALF = [CHAMBER_SIZE.length / 2, CHAMBER_SIZE.around / 4];
const chamberLay = ({ channels }) => { const at = channels.chamberAt || 0, { to, turn } = along(CHAMBER_PLACES, at), lay = { to, turn: turn[0], over: OVER }; return { ...lay, onto: channels.sealer > 0 ? CHAMBER_PLACES[Math.floor(at)]?.onto ?? reachOver(lay, CHAMBER_HALF, OVER) : 0 }; };
const chamberAside = (at) => at >= chamberPlace('away') && at <= chamberPlace('back');
const CHAMBER = chamberBodyParts({ name: 'tour-chamber', frame: BENCH_FRAME, options: { lying: true }, progress: (pose) => pose.channels.chamber || 0, lay: chamberLay });
// The bamboo body on the bench, its mouth to the right: its rods and strips hang over it as it comes in, all in one stack. One long edge goes
// up to the bar, half of it in the jaws and the other half out past the tool's open end, the rest of it on the bench. For the edge's other half it
// comes off to the front, goes end for end and over (`over`) and in again: so the same edge is at the bar. Then it slides off to the right (`away`) and comes back
// (`back`) finished, its painted lines up. Places as [along the jaws, to the front], degrees: turn about the upright, tilt about its length.
const under = (name, turn) => { const at = bambooUnder(name, FLOOR); if ((turn - at.turn) % 360) throw new Error(`Vine tour: ${name} lies the wrong way round.`); return { ...at, turn }; };
const flat = (x, z, turn, tilt = 0) => ({ to: [x, z], turn, tilt, free: tilt });
const eased = (u, [a, b]) => { const v = Math.max(0, Math.min(1, (u - a) / (b - a))); return v * v * (3 - 2 * v); };
const BAMBOO_REST = [bambooUnder('oneFar', FLOOR).to[0], 300];
const straight = ({ tilts = [0, 1] } = {}) => (a, b, u) => { const v = eased(u, tilts); return { to: mixAll(a.to, b.to, u), turn: mix1(a.turn, b.turn, u), tilt: mix1(a.tilt, b.tilt, v), free: mix1(a.free, b.free, v) }; };
const mix1 = (a, b, u) => a + (b - a) * u;
// (the last of a way in: carried a little over the tool's lower jaw, mm, and laid down on it)
const laidDown = (u) => 3.2 * eased(u, [0.6, 0.8]) * (1 - eased(u, [0.88, 1]));
// (off the bar to the front, end for end and over, and in again; its other end, which lay lower, comes level with the rest before it stands across)
const over = ({ out, turns = [0.1, 0.9] }) => (a, b, u) => {
  const away = eased(u, [0, 0.42]) * (1 - eased(u, [0.58, 1])), v = eased(u, turns), tilt = mix1(a.tilt, b.tilt, v), apart = (a.free - a.tilt) * (1 - eased(u, [0.08, 0.42])) + (b.free - b.tilt) * eased(u, [0.58, 0.92]);
  return { to: [mix1(a.to[0], b.to[0], u), mix1(a.to[1], b.to[1], u) + out * away], turn: mix1(a.turn, b.turn, v), tilt, free: tilt + apart, rise: laidDown(u) };
};
export const BAMBOO_WAY = {
  off: flat(BAMBOO_REST[0] + OFF, BAMBOO_REST[1] - BY.bamboo * OFF, 180),
  rest: flat(...BAMBOO_REST, 180),
  oneFar: under('oneFar', 180), oneNear: under('oneNear', 360),
  away: { ...under('oneNear', 360), to: [bambooUnder('oneNear', FLOOR).to[0] + ASIDE, bambooUnder('oneNear', FLOOR).to[1] + 60] },
  back: flat(BAMBOO_FROM, 330 - BY.bamboo * BAMBOO_FROM, 172), out: flat(0, 330, 160),
  gone: flat(-GONE, 330 + BY.robot * GONE, 160),
};
const BAMBOO_GOES = [straight(), straight({ tilts: [0, 0.62] }), over({ out: 300 }), straight(), straight(), straight(), straight()];
const bambooAside = (at) => at >= bambooPlace('away') && at <= bambooPlace('back');
const BAMBOO_PLACES = Object.values(BAMBOO_WAY), bambooPlace = (name) => Object.keys(BAMBOO_WAY).indexOf(name);
const bambooLay = ({ channels }) => { const at = channels.bambooAt || 0, k = Math.max(0, Math.min(BAMBOO_PLACES.length - 2, Math.floor(at))); return BAMBOO_GOES[k](BAMBOO_PLACES[k], BAMBOO_PLACES[k + 1], Math.max(0, Math.min(1, at - k))); };
const BAMBOO = bambooBodyParts({ name: 'tour-bamboo', frame: BENCH_FRAME, floor: FLOOR, progress: (pose) => pose.channels.bamboo || 0, lay: bambooLay });
// The robot as a whole: home; on the bench's stage, as it leaves it; off to the left, behind it the first body comes in (`robot` 1, 2, 3).
const FAR = 1800, ROBOT_MID = [0.02, 0, 1.36], ROBOT_BENCH = bench(0, -330, -20);
const ROBOT_PLACES = [ROBOT_MID, ROBOT_BENCH, bench(-GONE, -330 - BY.chamber * GONE, -20)];
const robotPlace = (robot = 0, whole = 0) => { if (whole) return { position: [whole * FAR * MM, 0, 0], quaternion: STILL }; if (!(robot > 1)) return null; const k = Math.min(1, Math.floor(robot - 1)); return { position: mixAll(ROBOT_PLACES[k], ROBOT_PLACES[k + 1], robot - 1 - k).map((v, c) => v - ROBOT_MID[c]), quaternion: STILL }; };
const STILL = Object.freeze([0, 0, 0, 1]);

// ---- The pail and its frame, apart ----
// They part along the pail's back and front: the frame's open side is the outlet's. The one is first lifted (or let down) the screws' heads under the
// pail's floor clear of the bottom plate. `frame`: 1 it is off to the back, -1 to the front; `pail`: the same, with all that is on it; `panel`: the air panel off to the back.
const HEADS = 6;
const slid = (way, up) => { const far = Math.abs(way); return far > 0 ? [Math.sign(way) * Math.max(0, far - 0.02) / 0.98 * FAR * MM, 0, up * Math.min(1, far / 0.02) * HEADS * MM] : NOWHERE; }, NOWHERE = Object.freeze([0, 0, 0]);

// ---- Assembly: the plate that was cut, and all the rest of the frame, by `fit`, seconds of the beat ----
// The cut plate turns upright and stands where the model has it (PLATE_IN_MODEL); the bare pail comes to it; what is left of the frame comes along the
// pail's side from its back, and in. In what order it was put together is not recorded: they close in one behind another, not as numbered steps.
const quaternionOf = (x, y, z) => { // (of a turn with these three columns)
  const w = Math.sqrt(Math.max(0, 1 + x[0] + y[1] + z[2])) / 2, a = Math.sqrt(Math.max(0, 1 + x[0] - y[1] - z[2])) / 2, b = Math.sqrt(Math.max(0, 1 - x[0] + y[1] - z[2])) / 2, c = Math.sqrt(Math.max(0, 1 - x[0] - y[1] + z[2])) / 2;
  return [Math.sign(y[2] - z[1]) * a, Math.sign(z[0] - x[2]) * b, Math.sign(x[1] - y[0]) * c, w];
};
const smooth = (v, a = 0, b = 1) => { const u = Math.max(0, Math.min(1, (v - a) / (b - a))); return u * u * u * (u * (6 * u - 15) + 10); };
const slerp = (a, b, u) => {
  let d = a.reduce((sum, v, k) => sum + v * b[k], 0); const to = d < 0 ? b.map((v) => -v) : b; d = Math.min(1, Math.abs(d));
  const angle = Math.acos(d), s = Math.sin(angle), [p, q] = s < 1e-6 ? [1 - u, u] : [Math.sin((1 - u) * angle) / s, Math.sin(u * angle) / s], out = a.map((v, k) => p * v + q * to[k]), n = Math.hypot(...out); return out.map((v) => v / n);
};
const CUT_AT_LAST = { channels: Object.fromEntries(Object.entries(SHEET_BEAT.channels).map(([name, keys]) => [name, keys.at(-1)[1]])), t: SHEET_LONG };
// (its two sides, and its halves left and right, are the same to 0.05 mm: it stands with the face the jet saw toward the pail and the reader, so it never goes by on its edge)
const PLATE_TO = { position: PLATE_IN_MODEL.origin.map((v, k) => v - PLATE_THICKNESS * MM * PLATE_IN_MODEL.z[k]), quaternion: quaternionOf(PLATE_IN_MODEL.x, PLATE_IN_MODEL.y.map((v) => -v), PLATE_IN_MODEL.z.map((v) => -v)) }, inverse = ([x, y, z, w]) => [-x, -y, -z, w];
export const PLATE_WAY = Object.freeze({ from: 0.15, to: 1.95, swap: 2.9 });
// Where the plate is at `fit` seconds: { piece: the cut part's place, robot: the same place for the model's own plate (home and still once it stands) }. It is the cut part
// until the pail stands before it (`swap`), and from there on the model's.
export function plateAt(fit) {
  const at = placeSheetPart('cut-piece', CUT_AT_LAST), u = smooth(fit, PLATE_WAY.from, PLATE_WAY.to), quaternion = slerp(at.quaternion, PLATE_TO.quaternion, u), position = mixAll(at.position, PLATE_TO.position, u);
  position[2] += 70 * MM * Math.sin(Math.PI * u);
  const turn = times(quaternion, inverse(PLATE_TO.quaternion)), from = turned(turn, PLATE_TO.position);
  return { u, piece: { position, quaternion }, robot: u < 1 ? { position: position.map((v, k) => v - from[k]), quaternion: turn } : null };
}
// [names, how far to its side it comes along (mm), when it comes along the pail and when it goes in]
const FITS = [
  [[BOTTOM_PLATE], [0, 0, -34], [2.1, 3.5], [3.3, 3.85]],
  [[NEAR_PLATE, NEAR_FOOT], [0, -66, 0], [2.35, 3.75], [3.75, 4.35]],
  [[FAR_FOOT], [0, 66, 0], [2.55, 3.85], [3.85, 4.4]],
  [[BACK_PLATE, BACK_FOOT], [0, 0, 0], [2.7, 4.5], null],
  [[...PARTS.brackets.filter((name) => !SCREWS.includes(name)), ...PARTS.connectors], [0, 0, 0], [3.9, 5.7], null],
  [SCREWS, [0, 0, -30], [3.9, 5.7], [5.75, 6.75]],
], FIT_FROM = 1500;
const FIT = new Map(FITS.flatMap(([names, by, along, into]) => names.map((name) => [name, { by, along, into }])));
export const FITTED = 60; // (`fit` when nothing is being put together)
function fitted(name, fit) {
  const own = FIT.get(name); if (!own || fit >= FITTED) return NOWHERE;
  const far = 1 - smooth(fit, ...own.along), off = own.into ? 1 - smooth(fit, ...own.into) : 0;
  return far >= 1 ? null : [far * FIT_FROM * MM, own.by[1] * off * MM, own.by[2] * off * MM];
}
// The three brackets as they were cut go off, to the reader's left (on a phone, where they lie to the plate's right, to the right); the ones that are fitted come finished.
const LEFT = UPRIGHT ? [0, -1] : [-1, 0];
const steelGone = (fit) => { const u = smooth(fit, 0.05, 1.15); return u >= 1 ? null : [LEFT[0] * u * GONE * MM, LEFT[1] * u * GONE * MM, 0]; };

// ---- The lid's joint and the air line (their own modules) ----
export const JOINT = gasketJoint({ name: 'joint', frame: blockFrame(MM), progress: (pose) => pose.channels.seal || 0 });
const JOINT_SCREWS = new Set([...JOINT.names.screws, JOINT.names.washers]);
// (words under the picture: the sheet stands nearer, as a narrow picture shows less beside it)
export const AIR = airLine({ name: 'air', frame: sheetFrame(MM, STACKED ? { gap: 380 } : {}), read: ({ channels: { flow = 0, stage = 0, feed = 0, set = 0, psi = 0, reads = 0, end = 0, hose = 0 } }) => ({ flow, stage, feed, set, psi, pail: reads, end, hose }) });
const ON_PANEL = new Set(AIR.parts.map(({ name }) => name).filter((name) => ![AIR.names.end, AIR.names.digits, AIR.names.outlet].includes(name)));

// ---- The rig ----
// Every channel, and its value where a beat does not speak of it: the robot whole and at home as the cover shows it, nothing else there.
//   robot 0 away, 1 home, 2 on the bench's stage, 3 gone left; whole: the robot at home slid along x, 1 off to the back, -1 to the front; frame, pail, panel: slid off (above); bare 1: of the frame only what the study had; fit: assembly's clock.
//   vine, paid, off, screws, see, clear: the three bodies' own (their module; vine -1: the cover's, a bare shaft and the package's own short end of a body, as at the start and at the end; else a body is on it, wound in);
//   there: how much of that body and its strip shows, as it takes the short end's place and as the robot under it is cleared away; stub: 1 while the short end stands with it; gone: 1 while the robot is cleared away. block, seal: the lid's joint, how much of it shows and how far shut; air, end, hose, flow, stage, feed, set, psi: the air line, and
//   what its readout reads (the module calls that `pail`; here `reads`). cut to steel: the waterjet's. chamber, bamboo: how far each body is made; chamberAt, bambooAt: where it lies; sealer 0 to 1.
export const REST = Object.freeze({ robot: 1, whole: 0, frame: 0, pail: 0, panel: 0, bare: 0, fit: FITTED, vine: -1, paid: 0, off: 0, screws: 0, see: 1, clear: 0, there: 1, stub: 0, gone: 0,
  block: 0, seal: 0, air: 0, end: 0, hose: 0, flow: 0, stage: 0, feed: 0, set: 0, psi: 0, reads: 0, ...Object.fromEntries(SHEET_CHANNELS.map((name) => [name, 0])), chamber: 0, chamberAt: 0, bamboo: 0, bambooAt: 0, sealer: 0 });
const HOME_FROM_BENCH = ROBOT_MID.map((v, k) => v - ROBOT_BENCH[k]);
const AWAY = Object.freeze({ position: [0, 0, 0], quaternion: [0, 0, 0, 1], visible: false }), HERE = Object.freeze({ ...AWAY, visible: true }), ON_ROBOT = Object.freeze({ ...HERE, position: HOME_FROM_BENCH }); // (ON_ROBOT: the last body, on the robot's own stage)
const moved = (at, by) => (by === NOWHERE ? at : { ...at, position: add(at.position, by) });
const placed = (at, place) => (place ? { ...at, position: add(turned(place.quaternion, at.position), place.position), quaternion: times(place.quaternion, at.quaternion) } : at);
// A part of the robot, or of the bodies on it: its own place, then the pail's or the frame's, then the whole robot's.
function robotPart(name, at, { channels, robot }) {
  if (!(channels.robot > 0) || Math.abs(channels.whole) >= 0.999 || at.visible === false) return AWAY;
  if (!FRAME.has(name)) return Math.abs(channels.pail) >= 0.999 ? AWAY : placed(moved(at, slid(channels.pail, 1)), robot);
  if (Math.abs(channels.frame) >= 0.999 || (channels.bare > 0 && NOT_STUDIED.has(name))) return AWAY;
  if (name === FAR_PLATE && channels.fit < FITTED) return channels.fit < PLATE_WAY.swap ? AWAY : placed(at, plateAt(channels.fit).robot);
  const by = fitted(name, channels.fit);
  return by ? placed(moved(moved(at, slid(channels.frame, -1)), by), robot) : AWAY;
}
const STUB = new Set(PARTS.stub), VINE_NAMES = new Set(VINES.parts.map(({ name }) => name)), CHAMBER_NAMES = new Set(CHAMBER.parts.map(({ name }) => name)), BAMBOO_NAMES = new Set(BAMBOO.parts.map(({ name }) => name));
export const VINE_RIG = Object.freeze({
  // (the parts are built and their shaders compiled between the first frames, so none of them costs a long frame when it first shows)
  // (solidFade: the robot, cleared away and coming back, fades as one solid thing, and the body on it with it)
  deferParts: true, precompile: true, solidFade: (name) => VINE_NAMES.has(name),
  channels: Object.freeze(Object.keys(REST)),
  prepare(manifest) {
    if (manifest.project !== 'vineRobot') throw new Error('Vine tour: not the vine robot model.');
    const names = new Set(manifest.nodes.map((node) => node.name));
    for (const name of ROBOT) if (!names.has(name)) throw new Error(`Vine tour: part ${name} missing.`);
    return { groups: {} };
  },
  pose(state, { channels = {}, t = 0 } = {}) {
    const all = { ...REST, ...channels };
    return { channels: all, t, wheel: 0, key: Object.values(all).join(), robot: robotPlace(all.robot, all.whole) };
  },
  transform(state, pose, part) {
    const { channels } = pose, { name } = part;
    if (IN_ROBOT.has(name)) {
      const still = { position: part.position, quaternion: part.quaternion, visible: true };
      // (the cover's own short end stands until the body that takes its place, all the way in, has come up over it: `stub`, and the beat's `clear` takes it away softly)
      return robotPart(name, channels.vine >= 0 && VINES.hasNode(name) && !(STUB.has(name) && channels.stub > 0) ? VINES.node(part, pose) || still : still, pose);
    }
    if (VINE_NAMES.has(name)) {
      if (!(channels.vine >= 0 && channels.there > 0.004)) return AWAY;
      const at = robotPart(name, VINES.place(name, pose), pose); return channels.there < 1 && at.visible !== false ? { ...at, opacity: channels.there * (at.opacity ?? 1) } : at;
    }
    if (isSheetPart(name)) {
      if (channels.fit >= FITTED) return placeSheetPart(name, pose);
      if (name === 'cut-piece') return channels.fit < PLATE_WAY.swap ? { ...placeSheetPart(name, CUT_AT_LAST), ...plateAt(channels.fit).piece } : AWAY;
      const by = name.startsWith('steel-piece') ? steelGone(channels.fit) : null; return by ? moved(placeSheetPart(name, CUT_AT_LAST), by) : AWAY;
    }
    // (the slice comes and goes shut, on the robot: until it is all there its screws, which would show through it, are the robot's own)
    if (JOINT.has(name)) return channels.block > (JOINT_SCREWS.has(name) ? 0.999 : 0.004) ? { ...JOINT.place(name, channels.seal), opacity: channels.block } : AWAY;
    if (AIR.has(name)) return channels.air > 0 && !(ON_PANEL.has(name) && channels.panel >= 0.999) ? moved(AIR.place(name, pose), ON_PANEL.has(name) ? slid(channels.panel, 0) : NOWHERE) : AWAY;
    if (CHAMBER_NAMES.has(name)) { const at = channels.chamberAt; return at > 0 && at < CHAMBER_PLACES.length - 1 && !chamberAside(at) ? HERE : AWAY; }
    if (BAMBOO_NAMES.has(name)) { const at = channels.bambooAt; return at > 0 && at < BAMBOO_PLACES.length - 1 && !bambooAside(at) ? (channels.robot > 0 ? ON_ROBOT : HERE) : AWAY; }
    if (SEALER.has(name)) {
      if (!(channels.sealer > 0)) return AWAY;
      return SEALER.place(name, barDown(pressOf(channels)), { shown: channels.sealer, away: [0, 0, -46 * (1 - channels.sealer)], near: 330, far: 400, focus: [-20, -80, 0] });
    }
    return AWAY;
  },
  carry(state, pose, group, point, name) {
    if (!IN_ROBOT.has(name) && !VINE_NAMES.has(name)) return point;
    const at = robotPart(name, { position: point, quaternion: STILL, visible: true }, { ...pose, channels: { ...pose.channels, robot: Math.max(1, pose.channels.robot), bare: 0 } });
    return at === AWAY ? point : at.position;
  },
  points: {},
  procedural: Object.freeze([...VINES.parts, ...JOINT.parts, ...AIR.parts, ...SHEET_PARTS, ...CHAMBER.parts, ...BAMBOO.parts, ...SEALER.parts]),
});
// The bar's clock is the work's own: it is down when, and only when, the body under it is being pressed (and stays up while a body that is
// out of the picture is finished).
const pressOf = ({ chamberAt = 0, chamber = 0, bambooAt = 0, bamboo = 0 }) => (bambooAt > 0 ? (bambooAside(bambooAt) ? null : bambooPress(bamboo)) : chamberAt > 0 && !chamberAside(chamberAt) ? chamberPress(chamber) : null)?.clock ?? 0;

// ---- The tour. Times are seconds from each beat's start. ----
const text = (value, source) => ({ text: value, source });
// A view from az degrees round the robot (0 from its near side, -90 from its outlet) and el degrees up.
const view = (az, el) => ({ dir: [Math.sin(az * DEG) * Math.cos(el * DEG), -Math.cos(az * DEG) * Math.cos(el * DEG), Math.sin(el * DEG)] });
const mm = (...values) => values.map((n) => n * MM);
const place = (x, y, z) => mm(x, y, z);
// Lights. The page's own (frame 0, the study's field, the last picture); the robot's, one highlight along it; the shop's; the cloth's, a little more of the room.
const PAGE_LIGHT = { softbox: 0, sheen: 0, roll: 0, environment: 1, key: 1, fill: 1, sky: 1 };
const ROBOT_LIGHT = { softbox: 0.8, sheen: 1, roll: 30, environment: 0.85, key: 0.95, fill: 0.6, sky: 0.55 };
const SHOP_LIGHT = { softbox: 1, sheen: 0, roll: 0, environment: 1.1, key: 1, fill: 1, sky: 1 };
const CLOTH_LIGHT = { ...SHOP_LIGHT, environment: 1.05 };
// A beat's light: from what the beat before it left to this one's, `over` seconds (0: at once, where nothing is on the stage).
const lit = (from, to, [a, b] = [0, 0.9]) => Object.fromEntries(Object.keys(PAGE_LIGHT).map((name) => [name, from && from[name] !== to[name] ? [[a, from[name]], [b, to[name]]] : [[0, to[name]]]]));
// The robot's light brought in over `into`, its highlight carried along it from `roll` a to b, and another's given back over `back`.
const passing = (from, into, a, b, back, to = PAGE_LIGHT) => { const on = lit(from, ROBOT_LIGHT, into); return Object.fromEntries(Object.entries(on).map(([name, keys]) => [name, name === 'roll' ? [[into[0], a], [back[1], b]] : [...keys.slice(0, 1), [into[1], ROBOT_LIGHT[name]], [back[0], ROBOT_LIGHT[name]], [back[1], to[name]]]])); };
// Every channel is keyed in every beat, and keeps its last value to the beat's end (between two beats' keys the engine goes on from one to the other).
const kept = (duration, channels) => Object.fromEntries(Object.entries({ ...Object.fromEntries(Object.entries(REST).map(([name, value]) => [name, [[0, value]]])), ...channels })
  .map(([name, keys]) => [name, keys.at(-1)[0] < duration - 0.001 ? [...keys, [duration - 0.0005, keys.at(-1)[1]]] : keys]));
const CHANNELS = new Set(Object.keys(REST)), known = (channels) => { for (const name of Object.keys(channels)) if (!CHANNELS.has(name)) throw new Error(`Vine tour: no channel ${name}.`); return channels; };
// A beat of another module, begun `by` seconds later: its channels wait at their first values; its first view is held for the travel there.
const later = (beat, by) => {
  const at = (v) => v + by, keys = (track) => track.map(([t, ...rest], k) => [k ? at(t) : at(Math.max(0, t)), ...rest]);
  const tracks = (all) => all && Object.fromEntries(Object.entries(all).map(([name, track]) => [name, [[0, track[0][1]], ...keys(track)]]));
  return { ...beat, duration: at(beat.duration), caption: beat.caption.map(at), hold: at(beat.hold), channels: tracks(beat.channels), explode: tracks(beat.explode),
    camera: { ...beat.camera, path: beat.camera.path.map((key) => ({ ...key, t: at(key.t) })) },
    overlays: (beat.overlays || []).map((overlay) => ({ ...overlay, draw: overlay.draw?.map(at), out: overlay.out?.map(at), ...(overlay.hold > 0 ? { hold: at(overlay.hold) } : {}) })), clear: beat.clear?.map((spec) => ({ ...spec, out: spec.out?.map(at), in: spec.in?.map(at) })) };
};
// The stage's own white over its top and its foot, for as long as something larger than the picture runs out through them.
const edgesOff = (draw, out) => ({ kind: 'edge', foot: true, draw, out });
// A beat cut in two at `at`, where all its channels stand still.
const cutAt = (keys, at) => { const k = keys.findIndex(([t]) => t > at), last = k < 0 ? keys.at(-1) : keys[k - 1]; if (k > 0 && Math.abs(keys[k][1] - last[1]) > 1e-9) throw new Error('Vine tour: a beat is cut while something moves.'); return [[...keys.slice(0, k < 0 ? keys.length : k), [at - 0.0005, last[1]]], [[0, last[1]], ...(k < 0 ? [] : keys.slice(k).map(([t, ...rest]) => [t - at, ...rest]))]]; };

const RESULT = {
  // Frame 0, the finished robot; it opens along its own directions, turns a little, and goes back together.
  id: 'result', eyebrow: 'Result',
  title: text('45 runs across three body types.', 'caseStudyData.vineRobot.summary[1][1]'),
  line: text('Built an eversion platform for three soft-vine body geometries and frequent specimen changes.', 'projectData.vineRobot.summary'),
  evidence: text('Completed experiment', 'caseStudyData.vineRobot.engineering.checks[3][3]'),
  leader: null,
  duration: 9.5, travel: [0.2, 1.6], caption: [1.8, 8.6], hold: 4.6,
  camera: { early: true, ...view(-54, 17), fit: ROBOT, at: [4.6], margin: 1.04, lens: 14,
    path: [
      { t: 0.2, ...view(-57.4, 21), at: [0], margin: 1.12, lens: 0 },
      { t: 1.3, ...view(-55, 20), at: [1.6] },
      { t: 2.1, ...view(-52, 19), at: [2.5] },
      { t: 3.0, ...view(-50, 18), at: [3.2] },
      { t: 6.2, ...view(-58, 16), at: [5.8] },
      { t: 7.4, ...view(-62, 15), at: [6.95] },
      { t: 8.3, ...view(-66, 14), at: [7.9] },
      { t: 9.3, ...view(-71, 12), at: [9.3], margin: 1.12, lens: 18 },
    ] },
  light: { softbox: [[0.35, 0], [1.5, 0.8]], sheen: [[0.3, 1]], roll: [[0.3, 62], [1.3, 62], [9.3, -62]], environment: [[0.35, 1], [1.5, 0.76]], key: [[0.35, 1], [1.5, 0.95]], fill: [[0.35, 1], [1.5, 0.5]], sky: [[0.35, 1], [1.5, 0.5]] },
  explode: { top: [[0.6, 0], [3.0, 1], [6.2, 1], [8.8, 0]], outlet: [[0.7, 0], [2.7, 1], [6.5, 1], [8.7, 0]], frame: [[0.5, 0], [2.3, 1], [6.9, 1], [8.8, 0]], sides: [[1.75, 0], [3.2, 1], [6.0, 1], [7.45, 0]] },
  pose: [], channels: kept(9.5, {}), lines: [],
};

const GOAL_LONG = 5.5, [SPOOL_KIT, BODIES_KIT] = VINE_BEATS.beats, SPOOL_FROM = SPOOL_KIT.camera.path[0], OUT_WAY = SPOOL_KIT.channels.paid[0][1];
const GOAL = {
  // The view comes round to the outlet, where the body turns itself out toward the reader, and goes on round it to its side.
  id: 'goal', eyebrow: 'Goal',
  title: text('Evert interchangeable vine bodies', 'caseStudySupplements.vineRobot.sections[3].items[0].value'),
  line: text('Measure how cross-section, pressure, and contact load change their shape.', 'caseStudySupplements.vineRobot.sections[3].items[0].value'),
  leader: null, duration: GOAL_LONG, travel: [0, 1.2], caption: [0.95, 5.3], hold: 4,
  camera: { ...view(-120, 14), lens: 18, fit: [], aim: place(-170, 0, 210), span: mm(700, 470), margin: 1,
    path: [
      { t: 1.2, ...view(-102, 13), aim: place(-90, 0, 212), span: mm(560, 490), phoneSpan: mm(470, 600) },
      { t: 2.9, ...view(-122, 14), aim: place(-170, 0, 212), span: mm(700, 480), phoneSpan: mm(585, 645) },
      { ...SPOOL_FROM, t: GOAL_LONG },
    ] },
  light: lit(null, { ...ROBOT_LIGHT }), pose: [], lines: [],
  // (the body, wound in, comes up over the cover's short end while the view starts round, and then that goes: neither changes in one picture)
  channels: kept(GOAL_LONG, { vine: [[0, 0]], paid: [[0, 0], [0.9, 0], [4.4, OUT_WAY, 'stop']], there: [[0, 0], [0.4, 1]], stub: [[0, 1], [0.75, 1], [0.751, 0]] }),
  clear: [{ parts: PARTS.stub, out: [0.4, 0.75] }],
};
const SPOOL = {
  ...SPOOL_KIT,
  line: text("A black fabric strip ties each body's inner end to the internal spool, so turning the spool retracts or extends the vine.", 'projectData.vineRobot.details[2].points[3]'), phoneLine: null,
  light: lit(null, ROBOT_LIGHT), channels: kept(SPOOL_KIT.duration, known(SPOOL_KIT.channels)),
};

// The view goes round to the lid's edge at the outlet and in to it, and the robot goes from round a slice of that edge, which stays where it is, shut as it is on the
// robot, and opens; from there on the beat is its module's own, which ends with the robot back round it. While nothing but the slice is there the robot gets its frame back.
const RISE = 1.8, ALONE = [0.86, 1.24], GASKET_KIT = later(gasketBeat(JOINT, MM), RISE), SPOOL_LAST = Object.fromEntries(Object.entries(SPOOL.channels).map(([name, keys]) => [name, keys.at(-1)[1]]));
// (what the pose has away while the robot fades is left out of the fade, or a seek into the middle of one would show it: `awayThen` on its way out, the cover's short end both ways, as a body is on the outlet)
const fading = ({ out, in: back }, awayThen = []) => [{ except: [...awayThen, ...PARTS.stub], out, in: back }, ...(awayThen.length ? [{ parts: awayThen, out: [-1, 0], in: back }] : []), { parts: PARTS.stub, out: [-1, 0] }];
// (and the body goes and comes with it, and its strip and the cloth on the spool)
const withIt = ({ out, in: back }) => [[0, 1], [out[0], 1], [out[1], 0], [back[0], 0], [back[1], 1]];
const until = (t, before, after) => [[0, before], [t, before], [t + 0.001, after]];
const SLICE = Object.fromEntries(Object.entries({ block: [[0, 0], [0.72, 0], [0.9, 1]], seal: [[0, 4], [1.2, 4], [1.78, 0]] }).map(([name, keys]) => [name, [...keys, ...GASKET_KIT.channels[name].filter(([t]) => t > RISE)]]));
// The outlet's joint opens by the converter being drawn off a little, with the body that is on it: the bodies' module moves both, so the cloth and its strip follow from the spool.
// The gasket behind it goes half as far (the beat's explode group, which keeps what is not the bodies' module's to move).
const FADE = { ...GASKET_KIT.clear[0], out: ALONE }, SPOUT = OPENS.spout, DRAWN_OFF = SPOUT.members[0].distance / MM / VINES.vines[0].offAll;
const LID_OPENS = { ...OPENS, spout: { ...SPOUT, members: SPOUT.members.map((member) => ({ ...member, parts: member.parts.filter((name) => !VINES.hasNode(name)) })) } };
const GASKETS = {
  ...GASKET_KIT, eyebrow: 'Gaskets', travel: [0, 0.001],
  camera: { ...GASKET_KIT.camera, path: [
    { ...SPOOL_KIT.camera.path.at(-1), lens: 18, t: 0.001 },
    { t: 0.85, ...view(-84, 21), aim: place(-120, -46, 385), span: mm(470, 330), phoneSpan: mm(400, 420), lens: 16 },
    ...GASKET_KIT.camera.path,
  ] },
  clear: fading(FADE, [...FRAME]), overlays: [edgesOff([0.25, 0.4], [1.1, 1.25]), ...GASKET_KIT.overlays],
  light: lit(ROBOT_LIGHT, CLOTH_LIGHT, [0.2, RISE]),
  channels: kept(GASKET_KIT.duration, known({ ...GASKET_KIT.channels, ...SLICE, vine: [[0, 0]], ...Object.fromEntries(['paid', 'clear', 'frame'].filter((name) => SPOOL_LAST[name] !== REST[name]).map((name) => [name, until(ALONE[1] + 0.02, SPOOL_LAST[name], REST[name])])),
    there: withIt(FADE), off: [[0, 0], [RISE + 6.3, 0], [RISE + 6.95, DRAWN_OFF], [RISE + 7.85, DRAWN_OFF], [RISE + 8.7, 0]] })),
};
const AIR_LATE = 0.7, AIR_IN = STACKED ? 1.25 : AIR_LATE + 0.25, { channels: { pail: READS, ...AIR_CHANNELS }, ...AIR_KIT } = later(airBeat(AIR, MM, { narrow: STACKED }), AIR_LATE);
// (cleared at one stroke where it has gone off the stage, not faded: a seek into a fade there would show it)
const AIR_FADE = { out: [AIR_IN + (STACKED ? 0.01 : 0.0499), AIR_IN + 0.05], in: AIR_KIT.clear[0].in };
const AIR_PATH = AIR_KIT.camera.path.map((key, k) => (k ? key : { ...key, t: AIR_IN }));
const AIR_LINE = {
  // The robot goes off to the left and the panel comes in from the right (words under the picture: the two stand there, and the view goes from the
  // one to the other); the robot is there again when the view comes to it, as it left, the round body on it.
  ...AIR_KIT, travel: [0, AIR_IN], light: lit(null, CLOTH_LIGHT),
  camera: { ...AIR_KIT.camera, path: AIR_PATH },
  clear: fading(AIR_FADE), overlays: [edgesOff([0.05, 0.18], [0.7, 0.9]), ...AIR_KIT.overlays],
  channels: kept(AIR_KIT.duration, known({ ...AIR_CHANNELS, reads: READS, vine: [[0, 0]], there: withIt(AIR_FADE), ...(STACKED ? {} : { panel: [[0, VERY_WIDE ? 0.8 : 0.72], [1.05, 0, 'stop']], whole: [[0, 0], [0.95, -1, 'start'], [1.001, -1], [1.002, 0]] }) })),
};
// (what the air line reads when the vessel's beat takes over from it)
const AIR_LEFT = Object.fromEntries(['flow', 'stage', 'feed', 'set', 'psi', 'reads'].map((name) => [name, [[0, AIR_LINE.channels[name].at(-1)[1]]]]));
const VESSEL_LONG = 6.6;
const VESSEL = {
  // The air panel and then the reinforcement go off to the right: what is left is the first vessel. (Its lid and converter are the reinforced build's; the words
  // name the first vessel. No bulge is drawn: how large it was is not recorded.)
  id: 'vessel', eyebrow: 'First vessel',
  title: text('Pressure containment', 'caseStudyData.vineRobot.engineering.checks[0][0]'),
  line: text('First vessel held 1.2 psi with substantial deformation.', 'caseStudyData.vineRobot.engineering.checks[0][2]'),
  evidence: text('Tested, then simulated', 'caseStudyData.vineRobot.engineering.checks[0][3]'),
  leader: { name: 'mat_glass_part_0', point: [-0.7184, -0.6464, 1.6414] },
  duration: VESSEL_LONG, travel: [0, 0.001], caption: [1.75, 6.15], hold: 4.2,
  camera: { ...view(-30, 15), lens: 16, fit: [], aim: place(-10, 0, 214), span: mm(500, 460), margin: 1,
    path: [
      { ...AIR_PATH.at(-1), t: 0.001 },
      { t: 2.0, ...view(-12, 14), aim: place(-10, 0, 214), span: mm(500, 460), phoneSpan: mm(450, 480) },
      { t: VESSEL_LONG, ...view(-40, 17), aim: place(-10, 0, 214), span: mm(480, 445), phoneSpan: mm(430, 470) },
    ] },
  light: passing(CLOTH_LIGHT, [0.2, 1.6], 30, -20, [VESSEL_LONG - 1.3, VESSEL_LONG - 0.05]), pose: [], lines: [],
  channels: kept(VESSEL_LONG, { ...AIR_LEFT, vine: [[0, 0]], air: [[0, 1], [1.8, 1], [1.801, 0]], end: [[0, 1], [0.1, 1], [0.5, 0]], hose: [[0, 1], [0.05, 1], [0.35, 0]],
    panel: [[0, 0], [0.25, 0], [1.6, 1, 'start']], frame: [[0, 0], [0.6, 0], [1.98, 1, 'start']] }),
};
// The analysis: the frame alone (what the study had of it), its field swept up from the fixed edges, then the stress wiped over it, as published. The pail goes off to the left as the frame comes in from the right.
const fea = (value, key) => ({ text: value, source: `fea:${key}` });
const ANALYSIS_LINE = text('FEA at 500 lbf per face predicts 1.475 mm displacement and 119.5 MPa peak stress; it does not establish physical 5 psi containment.', 'caseStudySupplements.vineRobot.sections[3].items[4].value');
const ANALYSIS = {
  id: 'fea', eyebrow: 'Analysis',
  title: text('Reinforcement FEA', 'projectData.vineRobot.details[3].points[3]'), line: ANALYSIS_LINE, phoneLine: ANALYSIS_LINE,
  leader: null, duration: 11.5, travel: [0, 1.5], caption: [2.0, 10.5], hold: 8.2,
  camera: { dir: [0.45, -0.75, 0.5], fit: [...PARTS.plates, ...PARTS.brackets.filter((name) => !SCREWS.includes(name)), ...PARTS.connectors], margin: 1.1, at: [8.2], legendBand: true },
  light: lit(null, PAGE_LIGHT), pose: [], lines: [],
  channels: kept(11.5, { vine: [[0, 0]], pail: [[0, 0], [0.05, 0], [1.35, -1, 'start']], frame: [[0, UPRIGHT ? 0.55 : 0.98], [0.15, UPRIGHT ? 0.55 : 0.98], [1.75, 0, 'stop'], [UPRIGHT ? 10.9 : 10.8, 0], [11.5, UPRIGHT ? -0.42 : VERY_WIDE ? -1 : -0.86, 'start']], bare: [[0, 1]] }),
  field: { part: FEA.field.part, sweep: [3.0, 4.2], stress: [6.4, 7.4], out: [10.3, 10.8] },
  overlays: [
    edgesOff([0.4, 0.6], [1.4, 1.6]), edgesOff([10.85, 11], [11.44, 11.5]),
    { kind: 'loads', label: text('500 lbf per face', 'caseStudyData.vineRobot.engineering.checks[0][2]'), points: FEA.loads, draw: [3.1, 3.9], out: [10.3, 10.8], phoneBand: true },
    { kind: 'support', label: fea(FEA.strings.fixture, 'fixture'), points: FEA.fixtures, draw: [3.2, 4.0], out: [10.3, 10.8] },
    { kind: 'legend', key: 'displacement', label: fea(FEA.strings.legend, 'legend'), ticks: [fea('0', 'legendMin'), fea(FEA.strings.legendMax, 'legendMax')], draw: [4.0, 4.6], out: [6.2, 6.5] },
    { kind: 'legend', key: 'stress', label: fea(FEA.strings.stressLegend, 'stressLegend'), ticks: [fea('0', 'legendMin'), fea(FEA.strings.stressLegendMax, 'stressLegendMax')], draw: [6.6, 7.1], out: [10.3, 10.8] },
  ],
};
// The three bodies on the one outlet, one take in two beats: the round one off and the three-chamber one on, then the bamboo one. The stage is empty for an instant between
// the frame's leaving and the pail's coming in, so the view changes sides there unseen: from this side the bodies grow away from the words.
const PAIL_IN = 1.0, TAKE = later(BODIES_KIT, PAIL_IN), HALF = TAKE.channels.vine.find(([, vine]) => vine === 2)[0], CHANGE = TAKE.channels.paid.filter(([t]) => t < HALF).filter(([, paid]) => paid === 1).at(-1)[0] - 0.2, TAKE_LONG = TAKE.duration;
const halves = Object.fromEntries(Object.entries(known(TAKE.channels)).map(([name, keys]) => [name, cutAt(keys, CHANGE)]));
const mixKey = (path, at) => { const k = path.findIndex(({ t }) => t > at), [a, b] = [path[k - 1], path[k]], u = (at - a.t) / (b.t - a.t), between2 = (p, q) => (Array.isArray(p) ? mixAll(p, q, u) : p + (q - p) * u); return { ...Object.fromEntries(['dir', 'aim', 'span', 'phoneSpan'].map((name) => [name, between2(a[name], b[name])])), phone: { dir: between2(a.phone.dir, b.phone.dir), aim: between2(a.phone.aim, b.phone.aim) }, t: at }; };
const TAKE_PATH = TAKE.camera.path, AT_CHANGE = mixKey(TAKE_PATH, CHANGE);
const CONVERTERS = {
  id: 'converters', eyebrow: 'Converters',
  title: text('Fixed outlet with replaceable converters', 'caseStudyData.vineRobot.engineering.checks[1][1]'),
  phoneTitle: text('Replaceable converters', 'caseStudyData.vineRobot.engineering.checks[1][1]'),
  line: text('A fixed outlet stiffens the cut wall while interchangeable converters change body geometry.', 'caseStudySupplements.vineRobot.sections[3].items[3].value'),
  evidence: text('Built + used', 'caseStudyData.vineRobot.engineering.checks[1][3]'),
  leader: null, duration: CHANGE, travel: [0, 0.001], caption: [1.5, CHANGE - 0.35], hold: 4.2,
  camera: { ...TAKE.camera, path: [{ ...TAKE_PATH[0], t: 0.001 }, ...TAKE_PATH.filter(({ t }) => t > 1.2 && t < CHANGE - 0.5), AT_CHANGE] },
  light: lit(null, ROBOT_LIGHT), pose: [], lines: [],
  channels: kept(CHANGE, { ...Object.fromEntries(Object.entries(halves).map(([name, [first]]) => [name, first])), pail: [[0, UPRIGHT ? -0.57 : VERY_WIDE ? -0.62 : -0.53], [PAIL_IN + 0.15, 0, 'stop']] }),
};
const BODIES_LONG = TAKE_LONG - CHANGE + 0.55;
const BODIES = {
  // (once the reinforcement is back on it, the robot goes off the way it came)
  id: 'bodies', eyebrow: 'Bodies',
  title: text('Interchangeable body geometry', 'caseStudyData.vineRobot.engineering.checks[1][0]'),
  line: text('The trial log records unloaded reference heights of 105 mm for the circular body, 80 mm for the three-chamber partitioned body and 82 mm for the stick-reinforced body.', 'projectData.vineRobot.details[4].points[1]'),
  phoneLine: text('Circular, three-partition, and stick-reinforced bodies used in the experiment.', 'caseStudyData.vineRobot.engineering.checks[1][2]'),
  leader: null, duration: BODIES_LONG, travel: [0, 0.001], caption: [0.2, 6.3], hold: 5,
  camera: { ...TAKE.camera, path: [{ ...AT_CHANGE, t: 0.001 }, ...TAKE_PATH.filter(({ t }) => t > CHANGE + 0.5).map((key) => ({ ...key, t: key.t - CHANGE }))] },
  light: lit(null, ROBOT_LIGHT), pose: [], lines: [], overlays: [edgesOff([BODIES_LONG - 0.6, BODIES_LONG - 0.45], [BODIES_LONG - 0.05, BODIES_LONG])],
  channels: kept(BODIES_LONG, { ...Object.fromEntries(Object.entries(halves).map(([name, [, second]]) => [name, second])), whole: [[0, 0], [BODIES_LONG - 0.85, 0], [BODIES_LONG, UPRIGHT ? 0.75 : 1, 'start']] }),
};

const WATERJET = {
  id: 'waterjet', eyebrow: 'Waterjet',
  title: text('Aluminum + A36 fabrication', 'projectData.vineRobot.tools[5]'),
  line: text('Most of the reinforcement parts were waterjet-cut. Open cutouts preserved debugging visibility.', 'projectData.vineRobot.details[3].points[2]'),
  leader: null,
  // (the sheets, their cuts, the machine and the beat's own times and cameras: project-model-tour-vine-sheets-20261223.js)
  ...SHEET_BEAT, light: lit(null, SHOP_LIGHT), pose: [], lines: [],
  channels: kept(SHEET_LONG, known({ ...SHEET_BEAT.channels, robot: [[0, 0]], ...Object.fromEntries(['bed', 'bridge', 'head', 'steel'].map((name) => [name, [[0, 0.12], [0.45, 1], ...SHEET_BEAT.channels[name].slice(1)]])) })),
};
const ASSEMBLY_LONG = 8.3, ON_BENCH = add(ROBOT_MID, mm(0, 0, 10)), CHAMBER_FROM = { ...view(26, 18), aim: ON_BENCH, span: mm(760, 540), phoneSpan: mm(500, 580), phone: { ...view(26, 18) } };
const ASSEMBLY = {
  // The plate that was cut turns upright and stands; the bare pail comes to it, and the rest of the frame closes in round them; the screws go home.
  id: 'assembly', eyebrow: 'Assembly',
  title: text('Reinforced build', 'projectData.vineRobot.gallery[6].caption'),
  line: text('External structure carries the pressure load, and the polypropylene wall only seals.', 'projectData.vineRobot.details[3].points[1]'),
  leader: null, duration: ASSEMBLY_LONG, travel: [0, 0.001], caption: [2.0, 7.95], hold: 7.3,
  camera: { ...CHAMBER_FROM, lens: 16, fit: [], margin: 1,
    path: [
      { ...SHEET_BEAT.camera.path.at(-1), t: 0.001 },
      { t: 1.7, ...view(20, 30), aim: place(20, 40, 196), span: mm(700, 480), phoneSpan: mm(460, 520), phone: { ...view(24, 30) } },
      { t: 3.4, ...view(31, 24), aim: place(26, 0, 196), span: mm(760, 540), phoneSpan: mm(500, 580), phone: { ...view(31, 24) } },
      { t: 5.7, ...view(38, 17), aim: place(24, 0, 206), span: mm(700, 500), phoneSpan: mm(490, 570), phone: { ...view(37, 18) } },
      { ...CHAMBER_FROM, t: ASSEMBLY_LONG },
    ] },
  light: passing(SHOP_LIGHT, [0.2, 1.8], 40, -20, [ASSEMBLY_LONG - 1, ASSEMBLY_LONG - 0.05], CLOTH_LIGHT), pose: [], lines: [], overlays: [edgesOff([0.1, 0.25], [1.1, 1.3])],
  channels: kept(ASSEMBLY_LONG, { ...Object.fromEntries(Object.entries(CUT_AT_LAST.channels).map(([name, value]) => [name, [[0, value], [2, value], [2.001, 0]]])), vine: [[0, 0]], fit: [[0, 0], [8, 8, 'steady'], [8.001, FITTED]], pail: [[0, 0.9], [1.0, 0.9], [2.75, 0, 'stop']] }),
};

// A body's presses: when the bar's clock runs for each (seconds of its beat). The bar's window on the body's progress, and the body's way from one press to
// the next: it starts as the bar lifts off it (LEAVES_AT: a share of the clock) and lies still again before the bar is down (`steady`: a way that has its own ease).
const LEAVES_AT = 0.9, LIES_AT = 0.1;
const pressed = (stages, times) => Object.entries(times).flatMap(([name, [from, to]]) => [[from, stages[name][0]], [to, stages[name][1], 'steady']]);
const between = (times, start, place, steady = []) => { const all = Object.entries(times), keys = []; let leave = start; for (const [name, [from, to]] of all) { keys.push([leave, keys.length ? keys.at(-1)[1] : place(name) - 1], [from + LIES_AT * (to - from), place(name), ...(steady.includes(name) ? ['steady'] : [])]); leave = from + LEAVES_AT * (to - from); } return [...keys, [leave, keys.at(-1)[1]]]; };
// (a body goes off to the right from the lift of the bar to `at`, is finished out of sight, and is back at its next place `by`)
const offAndBack = (place, leave, at, by, next) => [[leave, place('away') - 1], [at, place('away'), 'start'], [at + 0.001, place('back')], [by, place(next), 'stop']];
const CHAMBER_LONG = 10, CHAMBER_TIMES = { oneFar: [4.0, 4.9], oneNear: [5.75, 6.55] }, CHAMBER_END = [7.8, 8.5], CHAMBER_ASIDE = 7.05;
const CHAMBER_BEAT = {
  // The robot goes off and the opened loop comes in behind it, its mouth to the reader: two loose inner sheets. It lies down and goes under the
  // bar along one line, half and half; it slides off and comes back with the other line done, and its far end goes in; it comes out sealed, flat and limp.
  id: 'three-chamber', eyebrow: 'Three chambers',
  title: text('Three-chamber body', 'caseStudySupplements.vineRobot.sections[2].items[0].label'),
  line: text('One outer loop with two inner partitions, heat-sealed from single-side TPU-coated fabric.', 'caseStudySupplements.vineRobot.sections[2].items[0].value'),
  leader: null, duration: CHAMBER_LONG, travel: [0, 0.001], caption: [1.9, 9.4], hold: 2.7,
  camera: { ...view(48, 18), lens: 16, fit: [], aim: bench(424, -285, -78), span: mm(330, 200), margin: 1,
    path: [
      { t: 0.001, ...view(26, 18), aim: bench(0, -330, -10), span: mm(760, 540), phoneSpan: mm(500, 580), phone: { ...view(26, 18) } },
      { t: 1.05, ...view(30, 20), aim: bench(150, -300, -30), span: mm(800, 520), phoneSpan: mm(600, 560), phone: { ...view(40, 22), aim: bench(195, -290, -30) } },
      { t: 2.05, ...view(60, 17), aim: bench(360, -285, -74), span: mm(420, 220), phoneSpan: mm(440, 380), phone: { ...view(72, 20), aim: bench(385, -285, -70) } },
      { t: 2.75, ...view(63, 17), aim: bench(352, -285, -76), span: mm(420, 220), phoneSpan: mm(430, 380), phone: { ...view(75, 19), aim: bench(385, -285, -72) } },
      { t: 3.35, ...view(38, 32), aim: bench(100, -225, -50), span: mm(900, 620), phoneSpan: mm(680, 620), phone: { ...view(58, 33), aim: bench(180, -190, -50) } },
      { t: 3.95, ...view(24, 42), aim: bench(76, -84, -8), span: mm(840, 460), phoneSpan: mm(750, 660), phone: { ...view(52, 43), aim: bench(172, -90, -20) } },
      { t: 4.8, ...view(19, 45), aim: bench(76, -62, -4), span: mm(810, 420), phoneSpan: mm(745, 660), phone: { ...view(49, 45), aim: bench(172, -80, -20) } },
      { t: 5.3, ...view(16, 43), aim: bench(126, -180, -40), span: mm(900, 710), phoneSpan: mm(760, 740), phone: { ...view(47, 45), aim: bench(166, -170, -40) } },
      { t: 5.85, ...view(13, 44), aim: bench(76, -66, -4), span: mm(820, 430), phoneSpan: mm(735, 650), phone: { ...view(45, 45), aim: bench(164, -86, -20) } },
      { t: 6.6, ...view(8, 45), aim: bench(74, -72, -4), span: mm(830, 440), phoneSpan: mm(735, 650), phone: { ...view(42, 46), aim: bench(162, -86, -20) } },
      { t: 7.2, ...view(0, 43), aim: bench(60, -200, -30), span: mm(840, 720), phoneSpan: mm(760, 780), phone: { ...view(36, 45), aim: bench(110, -190, -40) } },
      { t: 7.85, ...view(-10, 42), aim: bench(0, -190, -20), span: mm(780, 640), phoneSpan: mm(640, 680), phone: { ...view(31, 43), aim: bench(30, -190, -34) } },
      { t: 8.5, ...view(-14, 42), aim: bench(0, -200, -20), span: mm(780, 650), phoneSpan: mm(640, 680), phone: { ...view(27, 43), aim: bench(30, -190, -34) } },
      { t: 8.95, ...view(-13, 43), aim: bench(0, -330, -50), span: mm(900, 810), phoneSpan: mm(780, 820), phone: { ...view(20, 45), aim: bench(0, -330, -60) } },
      { t: 9.55, ...view(-11, 45), aim: bench(0, -453, -110), span: mm(780, 500), phoneSpan: mm(560, 570), phone: { ...view(10, 47), aim: bench(0, -453, -110) } },
      { t: CHAMBER_LONG, ...view(-10, 46), aim: bench(0, -453, -110), span: mm(770, 490), phoneSpan: mm(550, 560), phone: { ...view(8, 48), aim: bench(0, -453, -110) } },
    ] },
  light: lit(null, CLOTH_LIGHT), pose: [], lines: [],
  channels: kept(CHAMBER_LONG, { vine: [[0, 0]], robot: [[0, 2], [0.1, 2], [1.35, 3, ...LEAVES], [1.351, 0]],
    chamber: [[0, 0], [2.6, 0], [3.35, CHAMBER_STAGES.settle[1], 'steady'], ...pressed(CHAMBER_STAGES, CHAMBER_TIMES), [CHAMBER_ASIDE, CHAMBER_STAGES.oneNear[1]], [CHAMBER_ASIDE + 0.001, CHAMBER_STAGES.first[0]], ...pressed(CHAMBER_STAGES, { first: CHAMBER_END })],
    chamberAt: [[0, 0.0001], [0.1, 0.0001], [1.35, 1], ...between(CHAMBER_TIMES, 3.1, chamberPlace).slice(0, -1), ...offAndBack(chamberPlace, 6.47, CHAMBER_ASIDE, 7.86, 'first'), [8.43, chamberPlace('first')], [9.15, chamberPlace('out')]],
    sealer: [[0, 0], [3.0, 0], [3.5, 1], [8.75, 1], [9.1, 0]] }),
};
const BAMBOO_LONG = 9, BAMBOO_TIMES = { oneFar: [3.95, 4.75], oneNear: [5.9, 6.6] }, BAMBOO_ASIDE = 7.1;
const BAMBOO_BEAT = {
  // The tube comes in with its rods and strips hanging over their places; the rods are laid, the strips over their ends; one long edge goes under the
  // bar, half and half; the tube slides off and comes back with the other edge done. Its back's rods and strips were laid before.
  id: 'bamboo', eyebrow: 'Bamboo',
  title: text('Stick-reinforced body', 'projectData.vineRobot.gallery[1].caption'),
  line: text('Long, narrow fabric strips on either side of the bamboo, heat-sealed to the tube, hold the rods in place.', 'caseStudySupplements.vineRobot.sections[2].items[1].value'),
  leader: null, duration: BAMBOO_LONG, travel: [0, 0.001], caption: [1.7, 8.4], hold: 3.2,
  camera: { ...view(20, 30), lens: 16, fit: [], aim: bench(0, -292, -70), span: mm(560, 330), margin: 1,
    path: [
      { t: 0.001, ...view(-10, 46), aim: bench(0, -453, -110), span: mm(770, 490), phoneSpan: mm(550, 560), phone: { ...view(8, 48), aim: bench(0, -453, -110) } },
      { t: 0.65, ...view(4, 37), aim: bench(0, -400, -70), span: mm(680, 520), phoneSpan: mm(450, 480), phone: { ...view(24, 39), aim: bench(0, -340, -72) } },
      { t: 1.5, ...view(22, 28), aim: bench(170, -300, -58), span: mm(700, 380), phoneSpan: mm(600, 560), phone: { ...view(24, 38), aim: bench(195, -300, -60) } },
      { t: 2.9, ...view(26, 30), aim: bench(170, -300, -64), span: mm(690, 370), phoneSpan: mm(590, 550), phone: { ...view(26, 40), aim: bench(195, -300, -64) } },
      { t: 3.35, ...view(21, 33), aim: bench(135, -235, -45), span: mm(880, 620), phoneSpan: mm(760, 660), phone: { ...view(23, 41), aim: bench(140, -220, -50) } },
      { t: 3.85, ...view(16, 36), aim: bench(80, -120, -20), span: mm(860, 500), phoneSpan: mm(800, 640), phone: { ...view(20, 42), aim: bench(90, -120, -30) } },
      { t: 4.65, ...view(13, 36), aim: bench(80, -110, -20), span: mm(850, 490), phoneSpan: mm(800, 640), phone: { ...view(18, 42), aim: bench(90, -120, -30) } },
      { t: 5.28, ...view(10, 40), aim: bench(110, -270, -30), span: mm(900, 800), phoneSpan: mm(850, 840), phone: { ...view(16, 46), aim: bench(100, -290, -40) } },
      { t: 6.0, ...view(8, 37), aim: bench(80, -120, -20), span: mm(850, 510), phoneSpan: mm(800, 640), phone: { ...view(15, 42), aim: bench(90, -130, -30) } },
      { t: 7.0, ...view(3, 38), aim: bench(80, -130, -20), span: mm(850, 540), phoneSpan: mm(800, 660), phone: { ...view(14, 43), aim: bench(90, -140, -30) } },
      { t: 7.9, ...view(-6, 42), aim: bench(0, -320, -94), span: mm(720, 420), phoneSpan: mm(620, 580), phone: { ...view(12, 47), aim: bench(0, -326, -96) } },
      { t: BAMBOO_LONG, ...view(-8, 44), aim: bench(0, -330, -100), span: mm(690, 390), phoneSpan: mm(600, 560), phone: { ...view(12, 48), aim: bench(0, -330, -100) } },
    ] },
  light: lit(null, CLOTH_LIGHT), pose: [], lines: [],
  channels: kept(BAMBOO_LONG, { robot: [[0, 0]],
    chamber: [[0, CHAMBER_STAGES.first[1]]], chamberAt: [[0, chamberPlace('out')], [0.05, chamberPlace('out')], [1.35, chamberPlace('gone'), ...LEAVES]],
    bamboo: [[0, 0], [1.4, 0], [2.55, BAMBOO_STAGES.rods[1], 'steady'], [3.3, BAMBOO_STAGES.strips[1], 'steady'], ...pressed(BAMBOO_STAGES, BAMBOO_TIMES), [BAMBOO_ASIDE, BAMBOO_STAGES.oneNear[1]], [BAMBOO_ASIDE + 0.001, BAMBOO_STAGES.otherFar[1]]],
    bambooAt: [[0, 0.0001], [0.05, 0.0001], [1.35, 1], ...between(BAMBOO_TIMES, 3.35, bambooPlace, ['oneNear']).slice(0, -1), ...offAndBack(bambooPlace, 6.53, BAMBOO_ASIDE, 7.9, 'out')],
    sealer: [[0, 0], [3.15, 0], [3.6, 1], [6.95, 1], [7.25, 0]] }),
};
// The last shot: the bamboo body goes off to the left as the robot comes in; the round body comes out toward the reader once more, goes back in, and
// the robot stands as the cover shows it. The picture goes over from the bench's stage to the robot's own at the beat's start, where only the
// bamboo body is in it: it and the view are both put over by the same way, which nobody sees.
const STATUS_LONG = 7.2, BAMBOO_LAST = BAMBOO_BEAT.camera.path.at(-1), putOver = (aim) => add(aim, HOME_FROM_BENCH);
const STATUS = {
  id: 'status', eyebrow: 'Status',
  title: text('Reinforced vessel designed for 5 psi with FEA', 'caseStudyData.vineRobot.summary[2][1]'),
  line: text('About 3.3× the 1.5 psi max working pressure; not pressure-tested at 5 psi.', 'caseStudyData.vineRobot.summary[2][1]'),
  leader: null, duration: STATUS_LONG, travel: [0, 0.001], returnHome: [4.5, 6.5], caption: [1.9, 6.8], hold: 6.4,
  camera: { ...view(-60, 18), lens: 16, fit: [], aim: place(-60, 0, 210), span: mm(660, 490), margin: 1,
    path: [
      { ...BAMBOO_LAST, t: 0.001, aim: putOver(BAMBOO_LAST.aim), phone: { ...BAMBOO_LAST.phone, aim: putOver(BAMBOO_LAST.phone.aim) } },
      { t: 1.35, ...view(-30, 27), aim: place(-20, 0, 212), span: mm(700, 520), phoneSpan: mm(490, 570), phone: { ...view(-34, 26) } },
      { t: 4.5, ...view(-74, 17), aim: place(-70, 0, 210), span: mm(660, 490), phoneSpan: mm(500, 570), phone: { ...view(-74, 17) } },
    ] },
  light: passing(CLOTH_LIGHT, [0.2, 1.5], 40, -10, [4.6, 5.9]), pose: [], lines: [], overlays: [edgesOff([0.5, 0.65], [1.25, 1.45])],
  channels: kept(STATUS_LONG, { whole: [[0, UPRIGHT ? 0.74 : 0.95], [0.25, UPRIGHT ? 0.74 : 0.95], [1.65, 0, 'stop']], bamboo: [[0, BAMBOO_STAGES.otherFar[1]], [1.2, BAMBOO_STAGES.otherFar[1]], [1.201, 0]], bambooAt: [[0, bambooPlace('out')], [0.05, bambooPlace('out')], [1.2, bambooPlace('gone'), ...LEAVES], [1.201, 0]],
    paid: [[0, 0], [1.6, 0], [3.1, 0.3], [4.6, 0]], stub: [[0, 0], [4.6, 0], [4.601, 1], [5.461, 1], [5.462, 0]], there: [[0, 1], [5, 1], [5.45, 0], [5.462, 0], [5.463, 1]], vine: [[0, 0], [5.46, 0], [5.461, -1]] }),
  // (as it began: the cover's short end comes up under the body, and then the body goes, as the view goes home)
  clear: [{ parts: PARTS.stub, out: [-1, 0], in: [4.6, 5] }],
};

// (a light, too, keeps its last value to the beat's end)
const held = (beat) => ({ ...beat, light: Object.fromEntries(Object.entries(beat.light).map(([name, keys]) => [name, keys.at(-1)[0] < beat.duration - 0.001 ? [...keys, [beat.duration - 0.0005, keys.at(-1)[1]]] : keys])) });
// The shadows are drawn anew when a channel changes, and a robot that is cleared away changes none by itself: `gone` is 1 while it is off the stage, so that
// its shadows go and come with it, whichever way a moment is come to.
const goes = (beat) => {
  if (!beat.clear?.[0].except) return beat;
  const [{ out, in: back }] = beat.clear, first = out[1] > 0 ? [[0, 0], [out[1] - 0.001, 0], [out[1], 1]] : [[0, 1]];
  return { ...beat, channels: { ...beat.channels, gone: [...first, [back[0], 1], [back[0] + 0.001, 0], [beat.duration - 0.0005, 0]] } };
};
const BEATS = [RESULT, GOAL, SPOOL, GASKETS, AIR_LINE, VESSEL, ANALYSIS, CONVERTERS, BODIES, WATERJET, ASSEMBLY, CHAMBER_BEAT, BAMBOO_BEAT, STATUS].map(goes).map(held);
export const TOUR = Object.freeze({
  key: 'vineRobot', id: 'vineRobot-20261223', subject: 'vine robot', title: 'Vine everting robot',
  sourceMotion: false,
  rig: VINE_RIG,
  field: FEA.field, legendPicture: true,
  assets: MACHINE.assets,
  explode: Object.freeze({ ...EXPLODE, ...LID_OPENS }),
  light: { sheen: { surround: { low: 0.3, high: 0.6 }, strips: [
    { at: [0, 0.75, 0.66], long: [0, 0.66, -0.75], size: [12, 60], level: 5 }, { at: [-0.2, 0.95, 0.1], long: [1, 0, 0], size: [16, 75], level: 2.6 }] } },
  footprint: Object.freeze({ x0: 0.333, x1: 0.667, y0: 0.194, y1: 0.806 }),
  parts: PARTS,
  chapters: Object.freeze([{ id: 'design', label: 'Design', from: 0 }, { id: 'fabrication', label: 'Fabrication', from: BEATS.findIndex(({ id }) => id === WATERJET.id) }]),
  beats: Object.freeze(BEATS),
});
