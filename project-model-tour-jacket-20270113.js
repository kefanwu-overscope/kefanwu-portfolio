// jA/Cket's model tour (jacket-20270113; its steps in a clearer order, order-20270115), on the shared engine (project-model-tour-20261221.js) and renderer. Two
// chapters: Design (the whole product, what is inside with its heater at work, the goal; how it cools: air over the cold fins, Peltier modules, water loop; the thermal
// model and the flows it was sized with; the fan's trade-off) and Fabrication (cover, base, seal and assembly, the test with its result, back in the product).
//
// It poses the package of the whole product (assets/model-tour/jacket-whole-20270118/: the cooling module's own parts as they were, and round
// them the jacket, the backpack, two hoses, a heater and a battery) itself; what the package does not have is made in the page
// (project-model-tour-jacket-kit-20261224.js, project-model-tour-jacket-air-20270113.js). Words on stage are the page's own, each with the
// field it is read from; the charts' numbers are project-model-tour-jacket-data-20261224.js. What is recorded, what is schematic and what is
// placed by eye: tools/model-tour/README.md, "The cooling module's tour", and tools/jacket-whole-20270113/README.md.
import { U, place, shift, ease, BLOCK, DRAWING, LAYOUT, PARTS, PLACE, AWAY, WATER, PROGRAM, SIGHT, COOLER, PELTIER, OPEN_MODULE, baseAt, cutterAt } from './project-model-tour-jacket-kit-20261224.js';
import { WHOLE, WHOLE_NAMES, WHOLE_CHANNELS, RESHAPE, isWhole, wholePlace } from './project-model-tour-jacket-air-20270113.js';
import { MODEL_RUNS, TEST_READINGS } from './project-model-tour-jacket-data-20261224.js';
import { paceBeats } from './project-model-tour-pace-20270111.js';
import { tools } from './project-model-tour-jacket-tools-20261224.js';
import { createSheetCut, createCutParts, circleRing, turnOf, turned as turnedBy, SHEETS } from './project-model-tour-waterjet-20261223.js';
import { waterjetMachine, basinAt } from './project-model-tour-waterjet-machine-20261223.js';

const DEG = Math.PI / 180, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mm = (...values) => values.map((v) => v * U), at = (...p) => place(p);
const add = (a, b) => a.map((v, k) => v + b[k]);

// ---- The module's parts, by the package's node names ----
const slots = (name, ...labels) => [name, ...labels.map((label) => `${name}: ${label}`)];
const modules = [1, 2, 3, 4].flatMap((k) => [...slots(`Peltier module ${k}`, 'core', 'pellets'), `Peltier module ${k} red lead`, `Peltier module ${k} black lead`]);
export const NAMES = Object.freeze({
  board: [...slots('Backboard', 'laser-cut edge', 'plies'), 'Backboard nuts'],
  radiator: ['Radiator frame', ...slots('Radiator fins', 'tubes'), 'Radiator bracket, lower', 'Radiator bracket, upper', 'Radiator clips', ...slots('Radiator clip screws', 'nuts'), 'Radiator bracket screws'],
  radiatorFans: ['upper', 'lower'].flatMap((k) => [`Radiator fan ${k} frame`, `Radiator fan ${k} rotor`, `Radiator fan ${k} screws`]),
  divider: [...slots('Divider sheet', 'sheet edges'), 'Divider screws'],
  rails: ['Cold side rail, left', 'Cold side rail, right', 'Cold side rail screws', ...slots('Cold side spacers and screws', 'screws')],
  duct: ['Printed air duct'], fanBracket: [...slots('Cold fan bracket', 'sheet edges'), 'Cold fan bracket screws'],
  heatsink: slots('Cold heatsink', 'fin ends'), coldScrews: ['Cold side screws'], outlet: ['Round air outlet'], coldFan: ['Cold fan frame', 'Cold fan rotor', 'Cold fan screws'],
  peltier: modules, base: slots('Waterblock base', 'cut edges', 'groove', 'milled faces'), ring: ['O-ring'], cover: slots('Waterblock cover', 'cut edges'), screws: Array.from({ length: 12 }, (unused, k) => `Cover screw ${k + 1}`),
  pump: [...slots('Pump', 'black plastic', 'screws'), 'Pump strap', 'Pump strap screws'],
  blockFittings: [...slots('Waterblock inlet fitting', 'fitting'), ...slots('Waterblock outlet fitting', 'fitting')], radiatorFittings: [...slots('Radiator outlet fitting', 'fitting'), ...slots('Radiator inlet fitting', 'fitting')],
  water: ['radiator to pump', 'pump to waterblock', 'waterblock to radiator'].map((k) => `Water, ${k}`), hoses: ['radiator to pump', 'pump to waterblock', 'waterblock to radiator'].map((k) => `Hose, ${k}`), clamps: slots('Hose clamps', 'red grips'),
});
const N = NAMES, LOOP = [...N.pump, ...N.blockFittings, ...N.radiatorFittings, ...N.water, ...N.hoses, ...N.clamps], HOT_SIDE = [...N.radiator, ...N.radiatorFans, ...N.divider, ...N.radiatorFittings], COLD_FAN = [...N.coldFan, ...N.fanBracket];
const STACK = [...N.heatsink, ...N.peltier, ...N.base, ...N.ring, ...N.cover, ...N.screws];
export const MODULE = Object.freeze(Object.values(NAMES).flat());
const GROUP = new Map(Object.entries({ radiatorFans: N.radiatorFans, divider: N.divider, heatsink: [...N.heatsink, ...N.coldScrews], outlet: N.outlet, coldFan: N.coldFan, peltier: N.peltier, base: N.base, ring: N.ring, cover: [...N.cover, ...N.screws], loop: LOOP.filter((name) => name !== 'Pump strap screws'), strapScrews: ['Pump strap screws'] }).flatMap(([group, names]) => names.map((name) => [name, group])));
const is = (names) => { const set = new Set(names); return (name) => set.has(name); };
const movesWithRadiator = is(HOT_SIDE), movesWithPump = is(N.pump), isHose = is([...N.water, ...N.hoses, ...N.clamps]), isWater = is(N.water), isColdFan = is(N.coldFan), isBase = is(N.base), isCover = is(N.cover), isRing = is(N.ring), screwOf = new Map(N.screws.map((name, k) => [name, k]));

// ---- How the module opens: the package's own order and distances (tools/jacket-model-20261223/motion.mjs), millimetres in the CAD's axes ----
const LOOP_STEPS = [[0.08, 0.40, [0, 76, 0]], [0.12, 0.24, [-6, 0, 5]], [0.32, 0.70, [132, 0, 0]]];
export const STEPS = Object.freeze({
  strapScrews: [[0, 0.14, [0, 0, 24]], ...LOOP_STEPS], loop: LOOP_STEPS, cover: [[0.38, 0.95, [0, 178, 0]]], ring: [[0.42, 0.97, [0, 160, 0]]], base: [[0.44, 0.98, [0, 123, 0]]],
  peltier: [[0.50, 1, [0, 75, 0]]], heatsink: [[0.54, 1, [0, 60, 0]]], outlet: [[0.20, 0.70, [-44, 0, 0]]], coldFan: [[0.24, 0.74, [0, -42, 0]]], radiatorFans: [[0.28, 0.80, [-26, 0, 0]]],
});
// In the heat path beat only the stack opens: the modules off the heatsink, the waterblock off the modules (mm up).
const STACKED = { peltier: 24, base: 56, ring: 56, cover: 56 };
export function opened(group, open, stack = 0) {
  const out = [0, stack * (STACKED[group] || 0), 0];
  for (const [a, b, by] of STEPS[group] || []) { const k = ease((open - a) / (b - a)); for (let i = 0; i < 3; i++) out[i] += by[i] * k; }
  return out;
}

// ---- The cover on the waterjet: the shared sheet-cutting kit, the piece in its own place over the waterblock's base ----
// In the sheet's axes (millimetres from the cover's middle, x to the right, y into the machine) a hole of the shop drawing stands at:
const onSheet = ([dx, dy]) => [BLOCK.x[0] + dy + 60, 71.825 - BLOCK.z[0] - dx];
export const CUT = createSheetCut({
  outline: [[-60, -60], [60, -60], [60, 60], [-60, 60]], thickness: 10, sheet: { margin: 44.8 }, done: 'holes', startAt: [60, 30], from: [70, 100],
  openings: [...DRAWING.ports.map((p) => ({ kind: 'hole', ring: circleRing(onSheet(p), 6.6, 48) })), ...DRAWING.coverHoles.map((p) => ({ kind: 'hole', ring: circleRing(onSheet(p), 1.7, 16) }))],
  clock: { from: 2.35, to: 5.6 }, lift: { from: 5.7, to: 7.3, clear: 40, at: [0, -4, 72], turn: turnOf([1, 0, 0], 26) },
});
// Two clamps on the sheet's margin in front and two behind, their feet on the two slats nearest the middle.
export const CLAMPS = Object.freeze([-1, 1].flatMap((side) => [-38.1, 38.1].map((x) => Object.freeze({ at: [x, side * 93.8], out: [0, side] }))));
// (its water is pale, not basinAt's dark grey, which going white round the plate looked like a ring of smoke)
export const SHEET = createCutParts(CUT, { name: 'sheet', frame: { origin: place([-60, BLOCK.cover[1], 71.825]), x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1], unit: U }, metal: { ...SHEETS.aluminium, color: '#c9ccce', roughness: 0.42, metalness: 0.85, edge: '#b2b4b6' }, clock: (pose) => pose.channels.jetClock, jet: { standoff: 4, wide: 1.6 }, spray: { size: 2.2, splash: 2.4 }, water: { ...basinAt([0, 0]), tone: '#8b9694' }, clamps: CLAMPS });
// (from just off the stage: a tall page's is empty sooner and shows less to either side; a phone on its side has a wide one)
const NARROW = typeof matchMedia === 'function' && matchMedia('(orientation: portrait)').matches, JET_IN = NARROW ? [[0, -3000], [0.2, -3000], [1.35, 0]] : [[0, -6200], [0.26, -6200], [1.38, 0]];
// The module leaves to the right, up to speed in a quarter of a second and gone when it is off the stage; then, on the empty page, the camera steps back.
const LEAVES = NARROW ? [[0, 0], [0.25, 0.325, 'start'], [0.4, 0.715, 'steady'], [0.4005, 1]] : [[0, 0], [0.25, 0.325, 'start'], [0.51, 1, 'steady']], BACK = NARROW ? [0.41, 0.52] : [0.52, 0.63];
const jetFade = (c) => [2400 + (140 - 2400) * c.jetNear, 3600 + (250 - 3600) * c.jetNear];
export const JET = waterjetMachine(SHEET, { standoff: 4, head: { start: 100, down: 0.8, away: 160, park: [430, 130], leave: 0.9 }, clock: (pose) => pose.channels.jetClock, shown: ({ channels: c }) => ({ bed: c.jetBed, bridge: c.jetBridge, head: c.jetHead, fade: jetFade(c) }) });
// The whole machine comes in from the left with its sheet (`jetX`, mm).
const slid = (where, x) => (where && x ? { ...where, position: add(where.position, shift([x, 0, 0])), ...(where.fade ? { fade: { ...where.fade, focus: add(where.fade.focus, shift([x, 0, 0])) } } : {}) } : where);
// Once cut, the cover is the tour's own, its ports still plain; it follows the kit's piece up and round, then goes its own way.
function cutCover(pose) {
  const { middle, turn } = CUT.pieceAt(pose.channels.jetClock), from = SHEET.point(CUT.middle), to = SHEET.point(middle);
  return { position: add(add(to, turnedBy(turn, from.map((v) => -v))), shift([pose.channels.coverX, pose.channels.coverUp, 0])), quaternion: turn, visible: true };
}

// ---- The rig ----
const AWAY_X = 900; // mm: off the widest stage
const about = (axis, angle) => { const s = Math.sin(angle / 2); return [axis[0] * s, axis[1] * s, axis[2] * s, Math.cos(angle / 2)]; };
const times = ([ax, ay, az, aw], [bx, by, bz, bw]) => [aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz];
const turned = ([x, y, z, w], [a, b, c]) => { const tx = 2 * (y * c - z * b), ty = 2 * (z * a - x * c), tz = 2 * (x * b - y * a); return [a + w * tx + y * tz - z * ty, b + w * ty + z * tx - x * tz, c + w * tz + x * ty - y * tx]; };
// The cold-side fan's middle: flat under the fins, and upright beside them, where it stood first.
const FAN = [[-30, -18, 71.825], [57.5, 64, 71.825]], ROTOR_TURN = -1;
const OPENED = `Peltier module ${PELTIER.number}`;
const rotors = { 'Radiator fan upper rotor': 1, 'Radiator fan lower rotor': 1, 'Cold fan rotor': 1 };
// The twelve screws go in in opposite pairs; `drive` 0 to 6: how many pairs are in. Each is this far out and turns this often.
const PAIRS = [[1, 7], [10, 4], [0, 6], [3, 9], [2, 8], [11, 5]], SCREW = { up: 46, thread: 11, turns: 5 };
export const pairOf = (k) => PAIRS.findIndex((pair) => pair.includes(k));
export function screwAt(k, drive) {
  const u = clamp(drive - pairOf(k), 0, 1), down = ease(u / 0.45), into = clamp((u - 0.45) / 0.55);
  return { up: SCREW.up * (1 - down) + SCREW.thread * (1 - into), turn: -SCREW.turns * 2 * Math.PI * into, there: u > 0 || drive >= pairOf(k) };
}
export const RIG = Object.freeze({
  deferParts: true, precompile: true, reshape: RESHAPE,
  // open: the module apart, 0 to 1; stack: its heat path apart; away: -1 off to the left, 0 home, 1 off to the right; loopUp: the water loop over its
  // place, mm; layout, swing: 1 the earlier layout and its fan upright; fan: the module's fans, turns; filled: water in the hoses;
  // water, waterTail: the water line's two ends, mm; pale: that line gone over into the module's own pale water; drift, air: how far the streaks have run, mm, and the sizes of each kind;
  // peltier: 1 while one Peltier module is the open one of the tour's own; lid: its upper plate over its place, mm; warm: the tints of its plates; current: how far the marks have run, mm;
  // cooler: the PC cooler, 1 left, 0 home, -1 right; the rest: the shop, the seal and the thermometer (the kit says what each does).
  channels: Object.freeze(['open', 'stack', 'away', 'loopUp', 'layout', 'swing', 'fan', 'filled', 'water', 'waterTail', 'pale', 'drift', 'driftSize', 'air', 'airSize', 'airBefore', 'hotSize', 'cooler', 'coolerOn', 'fans',
    'coverOn', 'coverX', 'coverUp', 'baseOn', 'baseX', 'baseUp', 'ringOn', 'ringUp', 'ringIn', 'squeeze', 'section', 'drive', 'mill', 'spin', 'near', 'cut', 'vise', 'jaw', 'thermometer', 'jetClock', 'jetX', 'jetBed', 'jetBridge', 'jetHead', 'jetNear', 'jetPiece', 'peltier', 'lid', 'warm', 'current', 'currentSize', ...WHOLE_CHANNELS]),
  prepare(manifest) {
    if (manifest.project !== 'jacket') throw new Error('Jacket tour: not jA/Cket.');
    const names = new Set(manifest.nodes.map((node) => node.name));
    for (const name of [...MODULE, ...WHOLE_NAMES]) if (!names.has(name)) throw new Error(`Jacket tour: part ${name} missing.`);
    if (names.size !== MODULE.length + WHOLE_NAMES.length) throw new Error('Jacket tour: a part of the package that the tour does not know.');
    return { groups: {} };
  },
  pose(state, { channels = {}, t = 0, assets = null } = {}) {
    const known = new Map(), { away = 0, loopUp = 0, open = 0, stack = 0 } = channels, off = [AWAY_X * away, 0, 0];
    const offset = (group) => { let v = known.get(group); if (!v) { v = opened(group, open, stack); if (group === 'loop' || group === 'strapScrews') v[1] += loopUp; known.set(group, v = shift(add(v, off))); } return v; };
    return { channels, t, wheel: 0, assets, offset, module: Math.abs(away) < 0.9995, sectioned: channels.section > 0, key: Object.values(channels).join() };
  },
  transform(state, pose, part) {
    const { name } = part, own = PLACE.get(name);
    if (isWhole(name)) return wholePlace(part, pose);
    const { channels: c } = pose, { layout } = c, screw = screwOf.get(name);
    if (own && c.jetPiece > 0 && name === 'Cover, threaded: thread') return AWAY; // (a waterjet cuts no thread: the ports are plain until the seal; how they were threaded is not recorded)
    if (own) return (c.jetPiece > 0 && c.coverOn > 0 && name.startsWith('Cover, threaded') ? cutCover(pose) : own(pose)) || AWAY;
    if (SHEET.has(name)) return c.jetBed > 0 || c.jetHead > 0 ? slid(SHEET.place(name, c.jetClock, { all: c.jetBed, piece: c.coverOn > 0 ? 0 : 1, fade: jetFade(c), under: JET.jetAt(c.jetClock), machine: JET.live(pose) }), c.jetX) : AWAY;
    if (JET.has(name)) return c.jetBed > 0 || c.jetHead > 0 ? slid(JET.place(name, pose), c.jetX) : AWAY;
    // The waterblock is there before the module is, piece by piece, while it is made.
    if (!pose.module) {
      if (isBase(name) && c.baseOn > 0 && !pose.sectioned) return { ...baseAt(pose), quaternion: part.quaternion };
      if (screw === undefined || !(c.drive > -1)) return AWAY;
    }
    if (screw !== undefined && !pose.module && !(c.coverOn > 0)) return AWAY;
    if (screw !== undefined && c.drive < 6) {
      const { up, turn, there } = screwAt(screw, c.drive);
      const [dx, dy] = DRAWING.coverHoles[screw], axis = place([BLOCK.x[0] + dy, 0, BLOCK.z[0] + dx]), spun = about([0, 0, 1], turn), swung = turnedBy(spun, axis); // (its thread turns about the hole's own axis)
      return there ? { position: axis.map((v, i) => v - swung[i] + shift([0, up + c.coverUp, 0])[i]), quaternion: spun, visible: true } : AWAY;
    }
    if (screw !== undefined && (!pose.module || c.coverOn > 0)) return { position: add(part.position, shift([0, c.coverUp, 0])), quaternion: part.quaternion, visible: true };
    if (c.coverOn > 0 && isCover(name)) return AWAY; // (the threaded one, while the ports are open)
    if (c.baseOn > 0 && isBase(name)) return pose.sectioned ? AWAY : { ...baseAt(pose), quaternion: part.quaternion };
    if (c.baseOn > 0 && isRing(name)) return AWAY; // (between the plates, unseen)
    if (layout > 0 && isHose(name)) return AWAY; // (between the layouts the hoses are the tour's own)
    if (isWater(name) && !(c.filled > 0)) return AWAY;
    if (c.peltier > 0 && name === OPENED) return AWAY; // (its two plates are the open one's)
    const move = pose.offset(GROUP.get(name) || 'fixed'), side = movesWithRadiator(name) ? LAYOUT.radiator : movesWithPump(name) ? LAYOUT.pump : 0;
    let position = add(part.position, add(move, shift([side * layout, 0, 0]))), quaternion = part.quaternion;
    if (name in rotors) quaternion = times(quaternion, about([0, 0, 1], ROTOR_TURN * 2 * Math.PI * c.fan));
    if (c.swing > 0 && isColdFan(name)) {
      // (about the CAD's Z, a quarter turn; the model's y points the other way)
      const turn = about([0, -1, 0], c.swing * 90 * DEG), from = place(FAN[0]), to = place(FAN[0].map((v, k) => v + (FAN[1][k] - v) * c.swing));
      position = add(add(to, turned(turn, part.position.map((v, k) => v - from[k]))), move); quaternion = times(turn, quaternion);
    }
    return { position, quaternion, visible: true };
  },
  carry(state, pose, group, point, name) {
    const own = GROUP.get(name) || group, side = movesWithRadiator(name) ? LAYOUT.radiator : movesWithPump(name) ? LAYOUT.pump : 0;
    if (PLACE.has(name)) { const where = PLACE.get(name)(pose); return where ? add(point, where.position) : point; }
    return add(point, add(pose.offset(STEPS[own] ? own : 'fixed'), shift([side * pose.channels.layout, 0, 0])));
  },
  points: {
    // The two ends of the module's width at its foot, and the cutter's tip.
    widthLeft: () => at(-170, -140, 72), widthRight: (state, pose) => at(140 + (LAYOUT.width.earlier - LAYOUT.width.compact) * pose.channels.layout, -140, 72),
    widthMiddle: (state, pose) => at((140 - 170 + (LAYOUT.width.earlier - LAYOUT.width.compact) * pose.channels.layout) / 2, -166, 72),
    cutter: (state, pose) => { const [dx, dy, depth] = cutterAt(pose.channels.cut); return at(BLOCK.x[0] + dy, BLOCK.base[1] - Math.max(0, depth), BLOCK.z[0] + dx); },
  },
  procedural: Object.freeze([...PARTS, ...SHEET.parts]),
});

// ---- The tour. Times are seconds from each beat's start. ----
const text = (value, source) => Object.freeze({ text: value, source });
// A view from az degrees round the upright (0 from the front, positive from the right) and el degrees up.
const view = (az, el) => ({ dir: [Math.sin(az * DEG) * Math.cos(el * DEG), -Math.cos(az * DEG) * Math.cos(el * DEG), Math.sin(el * DEG)] });
// Every channel keeps its last value to the end of its beat (between two beats' keys the engine goes on from one to the other).
const kept = (duration, channels) => Object.fromEntries(Object.entries(channels).map(([name, keys]) => [name, keys.at(-1)[0] < duration - 0.001 ? [...keys, [duration - 0.0005, keys.at(-1)[1]]] : keys]));
const HOME = Object.freeze(Object.fromEntries(RIG.channels.map((name) => [name, [[0, name === 'filled' ? 1 : name === 'drive' ? 6 : 0]]])));
const channels = (duration, own) => kept(duration, { ...HOME, ...own });
const PAGE_LIGHT = Object.freeze({ softbox: [[0, 0]], sheen: [[0, 0]], roll: [[0, 0]], environment: [[0, 1]], key: [[0, 1]], fill: [[0, 1]], sky: [[0, 1]] });
const SHOP_LIGHT = Object.freeze({ ...PAGE_LIGHT, softbox: [[0, 1]], environment: [[0, 1.1]] });
const MILL_LIGHT = Object.freeze({ ...PAGE_LIGHT, softbox: [[0, 0.45]], environment: [[0, 0.95]] }); // (milled aluminium is near white under the shop's full light)
const light = kept;
// The module's fans turn a third of a turn a second, so that no blade's place is passed three times in a second.
export const FAN_SPEED = 0.33;
const running = (from, duration) => ({ fan: [[0, from], [duration, from + FAN_SPEED * duration, 'steady']] });

const S = (i, j, name = 'value') => `caseStudySupplements.jacket.sections[${i}].items[${j}].${name}`, D = (path) => `caseStudyData.jacket.${path}`;

// Where one beat's camera hands over to the next one's.
const JOIN = Object.freeze({
  cool: { ...view(4, 13), aim: at(-20, 28, 64), span: mm(462, 412), lens: 13 },
  paths: { ...view(-30, 15), aim: at(-60, 88, 72), span: mm(250, 210), lens: 14 },
  model: { ...view(0, 7), aim: at(0, 20, 60), span: mm(410, 390), phoneSpan: mm(410, 390), lens: 8 },
  cover: { ...view(10, 21), aim: at(0, 30, 62), span: mm(560, 480), phoneSpan: mm(470, 436), lens: 12 },
});

// ---- The whole product ----
const ALL_ROUND = { fit: [], aim: at(0, 35, -85), span: mm(800, 740), lens: 14 }, FULL = 1;
const FIRST = { ...view(-129, 14), ...ALL_ROUND };
const BAG = WHOLE.bag, HOSES_ON = [...WHOLE.coolHose, ...WHOLE.coolClamps, ...WHOLE.warmHose, ...WHOLE.warmClamps], COOL_HOSE = [...WHOLE.coolHose, ...WHOLE.coolClamps], WARM_HOSE = [...WHOLE.warmHose, ...WHOLE.warmClamps];
const SEEN_IN = 0.13, OPEN_BAG = { parts: BAG, out: [-1, -0.5], floor: SEEN_IN }; // (what is left of the bag while its inside is shown)
const WHOLE_LINE = D('chapters[0].paragraphs[0]'), CARRIES = D('chapters[0].detailParagraphs[0]');
const TURN = Object.freeze({ inside: { ...view(-42, 16), ...ALL_ROUND }, target: { ...view(62, 16), ...ALL_ROUND }, heat: { ...view(-66, 15), ...ALL_ROUND } });
// Two pictures joined in one beat: the second one's keys begin at `s` seconds.
const later = (s, keys) => keys.map(([time, ...rest]) => [time + s, ...rest]);
const joined = (s, first, second) => Object.fromEntries(Object.entries(first).map(([name, keys]) => [name, [...keys, ...later(s, second[name] || [])]]));
const WHOLE_PRODUCT = {
  id: 'whole', eyebrow: 'Overview',
  title: text('jA/Cket', WHOLE_LINE), line: text('A backpack built to blow cooled or heated air into a jacket.', WHOLE_LINE),
  leader: null, duration: 6.5, travel: [0.9, 3.4], caption: [0.2, 6.3], hold: 1,
  camera: { early: true, ...FIRST, path: [{ t: 0.9, ...FIRST }, { t: 6.5, ...TURN.inside }] },
  light: light(6.5, PAGE_LIGHT), pose: [], lines: [],
  channels: channels(6.5, { whole: [[0, 1]] }),
};
const named = (label, from, to, side, draw, more = {}) => ({ kind: 'mark', type: 'path', tone: 'leader', weight: 1, casing: 0, points: [at(...from), at(...to)], side, label, draw, ...more });
// One side at work: its hose comes, goes over the outlet in the bag and the collar on the jacket, its clamps slide up and close; then its fan runs,
// its air comes through the hose and spreads in the jacket, which fills a little, and the strip lights up. The picture shows the way, no more.
const side = (name, t, more) => ({
  [`${name}Away`]: [[0, 1], [t, 1], [t + 1.0, 0]], [`${name}Port`]: [[0, 80], [t + 0.8, 80], [t + 1.4, 0]], [`${name}Jacket`]: [[0, 80], [t + 1.1, 80], [t + 1.7, 0]],
  [`${name}ClampBag`]: [[0, 1], [t + 1.4, 1], [t + 2.0, 0]], [`${name}ClampJacket`]: [[0, 1], [t + 1.7, 1], [t + 2.3, 0]], ...more,
});
const LOOSE = (name) => ({ [`${name}ClampBag`]: [[0, 0], [0.2, 0], [0.8, 1]], [`${name}ClampJacket`]: [[0, 0], [0.2, 0], [0.8, 1]], [`${name}Port`]: [[0, 0], [0.6, 0], [1.5, 80]], [`${name}Jacket`]: [[0, 0], [0.6, 0], [1.5, 80]], [`${name}Away`]: [[0, 0], [0.8, 0], [1.9, 1]] });
const HEATS = 5.2, WARMED = FAN_SPEED * 4.9; // (the heater's part of the beat begins; what its fan has turned at the end of it)
const INSIDE_BAG = {
  id: 'inside', eyebrow: 'Inside',
  title: text('The complete system', 'caseStudySupplements.jacket.sections[3].title'), line: text('The cooling module, a heating module, one 12 V battery.', CARRIES),
  again: { title: text('Heating', S(3, 2, 'label')), line: text('A resistive heater, the work of teammates.', S(3, 2)) },
  leader: null, duration: HEATS + 7.4, travel: [0, 0.001], caption: [0.3, 6.45], captionAgain: [6.55, 12.3], hold: 4,
  camera: { ...view(-24, 14), ...ALL_ROUND, path: [{ t: 0.001, ...TURN.inside }, { t: 2.4, ...view(-24, 13), ...ALL_ROUND }, { t: 5.0, ...view(-13, 13), ...ALL_ROUND }, { t: 7.5, ...view(68, 14), ...ALL_ROUND }, { t: 9.6, ...view(101, 14), ...ALL_ROUND }, { t: 11.2, ...view(108, 14), ...ALL_ROUND }, { t: HEATS + 7.4, ...TURN.target }] },
  light: light(HEATS + 7.4, PAGE_LIGHT), pose: [], lines: [],
  clear: [{ parts: BAG, out: [1.0, 1.9], floor: SEEN_IN }, { parts: COOL_HOSE, out: [1.2, 1.8] }, { parts: WARM_HOSE, out: [1.2, 1.8], in: [HEATS, HEATS + 0.5] }, { parts: WHOLE.warmHose, out: [HEATS + 2.0, HEATS + 2.7], floor: 0.3 }],
  overlays: [
    named(text('heating module', CARRIES), [168, 246, 82], [262, 262, 82], 'right', [2.2, 2.6], { out: [4.9, 5.2] }),
    named(text('cooling module', CARRIES), [140, 40, 118], [262, 40, 118], 'right', [2.6, 3.0], { out: [4.9, 5.2] }),
    named(text('12 V battery', CARRIES), [-60, -136, 66], [-60, -215, 66], 'below', [3.0, 3.4], { out: [4.9, 5.2] }),
    named(text('red for heating', S(3, 1)), [150, 90, -262], [150, 90, -400], 'right', [HEATS + 3.0, HEATS + 3.4], { out: [HEATS + 6.0, HEATS + 6.3] }),
  ],
  channels: channels(HEATS + 7.4, { whole: [[0, 1]], ...LOOSE('cool'), ...joined(HEATS, LOOSE('warm'), side('warm', 0)), ...Object.fromEntries(Object.entries({
    heatFan: [[0, 0], [2.0, 0], [3.0, FAN_SPEED / 2, 'start'], [7.4, WARMED, 'steady']], glow: [[0, 0], [2.1, 0], [3.0, 0.85], [6.2, 0.85], [7.1, 0]],
    warmRun: [[0, 0], [2.4, 0], [7.2, 2525, 'steady']], warmAir: [[0, 0], [2.4, 0], [2.4005, 1], [6.2, 1], [6.9, 0]], warmFill: [[0, 0], [3.5, 0], [5.7, 1], [6.2, 1], [7.3, 0]], red: [[0, 0], [2.6, 0], [3.1, 1], [6.4, 1], [7.1, 0]],
  }).map(([name, keys]) => [name, [[0, 0], ...later(HEATS, keys.slice(1))]])) }),
};
const ROUND_IT = WHOLE_NAMES.filter((name) => ![...BAG, ...HOSES_ON].includes(name)), LOOSE_HOSE = { coolAway: [[0, 1]], coolPort: [[0, 80]], coolJacket: [[0, 80]], coolClampBag: [[0, 1]], coolClampJacket: [[0, 1]] };

// The box the module had to fit: 350 wide, 350 high, 200 deep, millimetres, the board inside its back.
const BOX = { x: [-190, 160], y: [-150, 200], z: [-27, 173] };
const corner = (i, j, k) => at(BOX.x[i], BOX.y[j], BOX.z[k]);
const EDGES = [[[0, 0, 1], [1, 0, 1]], [[0, 0, 1], [0, 1, 1]], [[0, 0, 1], [0, 0, 0]], [[1, 0, 1], [1, 1, 1]], [[1, 0, 1], [1, 0, 0]], [[0, 1, 1], [1, 1, 1]], [[0, 1, 1], [0, 1, 0]], [[0, 0, 0], [1, 0, 0]], [[0, 0, 0], [0, 1, 0]], [[1, 1, 1], [1, 1, 0]], [[1, 0, 0], [1, 1, 0]], [[0, 1, 0], [1, 1, 0]]];
const TARGET = {
  id: 'target', eyebrow: 'Goal',
  title: text('Target', D('engineering.checks[4][3]')), line: text('Air from 30 to 20°C, at least 100 W removed.', D('engineering.checks[4][0]')),
  leader: null, duration: 6.4, travel: [0, 0.001], caption: [0.2, 6.1], hold: 4.2,
  camera: { ...view(30, 17), fit: [], aim: at(-15, 25, 73), span: mm(470, 452), lens: 12,
    path: [{ t: 0.001, ...TURN.target }, { t: 1.9, ...view(32, 17), aim: at(-15, 25, 73), span: mm(476, 456) }, { t: 5.1, ...view(27, 16), aim: at(-15, 25, 73), span: mm(470, 452) }, { t: 6.4, ...JOIN.cool }] },
  light: light(6.4, PAGE_LIGHT), pose: [], lines: [],
  // (the product round the module goes faint, and stays so till the module's air has been seen)
  clear: [OPEN_BAG, { parts: ROUND_IT, out: [0.1, 0.9], floor: SEEN_IN }, { parts: WHOLE.warmHose, out: [-1, -0.5], floor: 0.3 }, { parts: WARM_HOSE, out: [0.1, 0.8] }, { parts: COOL_HOSE, out: [-1, -0.5] }],
  // (edge: the bag and the jacket, faint, run over the stage's top and bottom, here and in the next beat till the view steps back to all of them)
  overlays: [{ kind: 'edge', foot: true, draw: [0.4, 1.2] }, { kind: 'mark', type: 'path', hide: true, weight: 1.3, out: [5.1, 5.5], items: EDGES.map(([a, b], k) => ({ points: [corner(...a), corner(...b)], draw: k < 3 ? [1.4, 2.05] : k < 9 ? [2.0, 2.65] : [2.6, 3.25] })) },
    { kind: 'mark', type: 'point', shape: 'dot', size: 0.01, at: at(-15, BOX.y[0], BOX.z[1]), side: 'below', label: text('350 × 350 × 200 mm', D('engineering.constraints[1]')), draw: [2.6, 3.0], out: [5.1, 5.5] }],
  channels: channels(6.4, { whole: [[0, 1]], ...LOOSE_HOSE, heatFan: [[0, WARMED]] }),
};

// The module's own air first, its duct and outlet nearly clear: up from the fan, along the cold fins and out; then the product round it again, the hose on, and the air goes on into the jacket.
const COOL_STOP = 1.5 + (2 - FAN_SPEED * 1.5) / FAN_SPEED; // (its fan runs up in a second, slows down in two and stands after two whole turns)
const COOLING = {
  id: 'cooling', eyebrow: 'Cooling',
  title: text('Cold side', CARRIES), line: text('Fan blows air along the cold fins to the jacket.', D('chapters[1].paragraphs[1]')),
  leader: null, duration: 9.8, travel: [0, 0.001], caption: [0.4, 9.4], hold: 7,
  camera: { ...view(-104, 13), ...ALL_ROUND, path: [{ t: 0.001, ...JOIN.cool }, { t: 1.2, ...view(-20, 11), aim: at(-22, 30, 60), span: mm(456, 392), lens: 14 }, { t: 2.6, ...view(-26, 10), aim: at(-24, 30, 60), span: mm(452, 392), lens: 14 }, { t: 4.2, ...view(-68, 12), ...ALL_ROUND }, { t: 5.6, ...view(-92, 13), ...ALL_ROUND }, { t: 8.2, ...view(-108, 14), ...ALL_ROUND }, { t: 9.8, ...TURN.heat }] },
  light: light(9.8, PAGE_LIGHT), pose: [], lines: [],
  clear: [OPEN_BAG, { parts: ROUND_IT, out: [-1, -0.5], in: [3.3, 4.2], floor: SEEN_IN }, { parts: WARM_HOSE, out: [-1, -0.5] }, { parts: COOL_HOSE, out: [-1, -0.5], in: [3.3, 3.8] }, { parts: WHOLE.coolHose, out: [5.0, 5.7], in: [9.0, 9.7], floor: 0.3 },
    { parts: N.duct, out: [0.3, 1.1], in: [8.7, 9.4], floor: 0.16 }, { parts: N.outlet, out: [0.3, 1.1], in: [8.7, 9.4], floor: 0.45 }],
  overlays: [{ kind: 'edge', foot: true, out: [3.4, 3.9] }, named(text('blue for cooling', S(3, 1)), [-150, 90, -262], [-150, 90, -400], 'left', [6.0, 6.4], { out: [8.3, 8.6] })],
  channels: channels(9.8, { whole: [[0, 1]], ...side('cool', 3.0), heatFan: [[0, WARMED]],
    fan: [[0, 0], [0.5, 0], [1.5, FAN_SPEED / 2, 'start'], [COOL_STOP, 2 - FAN_SPEED, 'steady'], [COOL_STOP + 2, 2, 'stop']], air: [[0, 0], [9.8, 1270, 'steady']], airSize: [[0, 0], [1.0, 0], [1.7, 1], [7.9, 1], [8.5, 0]],
    coolRun: [[0, 0], [5.3, 0], [9.6, 2256, 'steady']], coolAir: [[0, 0], [5.3, 0], [5.4, 1], [7.9, 1], [8.6, 0]], coolFill: [[0, 0], [5.8, 0], [7.4, 1], [7.9, 1], [9.2, 0]], blue: [[0, 0], [5.5, 0], [6.0, 1], [8.3, 1], [9.0, 0]] }),
};

// The four arrows go up through the middles of the modules nearest each corner of the block.
const PLACES = [[-39, 92.825], [-39, 50.825], [-81, 92.825], [-81, 50.825]], WARM = '#b1522d';
// The three layers named beside the stack's right-hand corner, from the picture's right (a view from 38 degrees to the left): x, y, z of each one's own corner.
const HEAT_LINE = D('chapters[1].paragraphs[0]'), LAYERS = [['waterblock', 0, 99 + 56, 131.8], ['Peltier modules', -19, 87 + 24, 112.8], ['finned heatsink', -10, 66, 121.8]];
const besideStack = (reach, short = (name) => name) => LAYERS.map(([name, x, y, z]) => { const c = Math.cos(38 * DEG), s = Math.sin(38 * DEG), far = (reach + (0 - x) * c + (131.8 - z) * s); return { points: [at(x + 1.5 * c, y, z + 1.5 * s), at(x + far * c, y, z + far * s)], side: 'right', label: text(short(name), HEAT_LINE) }; });
// Then one of the four modules alone, open: heat into its lower plate, which lies on the heatsink, and out of the upper one, which lies under the waterblock.
const [PX, PZ] = PELTIER.at, LOW = PELTIER.y[0] + 24, LID = 15, TOP = PELTIER.y[5] + 24 + LID, ONE = { fit: [], aim: at(PX, 118.5, PZ), span: mm(104, 65), phoneSpan: mm(66, 72), lens: 14 };
const CLEARED = [...LOOP, ...N.outlet, ...N.duct, ...COLD_FAN, ...N.rails, ...N.coldScrews, ...N.divider], OTHERS = STACK.filter((name) => !name.startsWith(OPENED)), ROUND = MODULE.filter((name) => ![...CLEARED, ...STACK].includes(name)), INSIDE = [`${OPENED}: core`, `${OPENED}: pellets`];
const INTO = [[-16, -13], [-13, 5], [-5, 17]], OUT_OF = [[-12, 12], [12, 12], [-12, -12], [12, -12]], HOW = D('chapters[1].paragraphs[0]');
// (a name alone, by the arrows it speaks of: its own line is too short to see)
const said = (label, where, side, from = null) => ({ kind: 'mark', type: 'path', tone: 'leader', weight: from ? 1 : 0.01, casing: 0, points: [from || where.map((v, k) => v + (k === 2 ? 1e-4 : 0)), where], side, label, draw: [6.9, 7.3], out: [10.3, 10.6] });
const HEAT = {
  id: 'heat-path', eyebrow: 'Peltier modules',
  title: text('The hot side sets the design', D('chapters[1].title')),
  line: text('Four Peltier modules move heat.', HEAT_LINE),
  again: { title: text('Peltier module', S(0, 1, 'label')), line: text('Takes up heat on one face and gives it off on the other.', 'caseStudySupplements.jacket.sections[4].items[1].value') },
  leader: null, duration: 12.2, pace: 1.03, travel: [0, 0.001], caption: [0.2, 5.5], captionAgain: [5.6, 12.15], hold: 4,
  camera: { ...view(-36, 13), lens: 14, fit: [], aim: at(-60, 104, 72), span: mm(232, 196),
    path: [{ t: 0.001, ...TURN.heat }, { t: 2.0, ...view(-34, 14), aim: at(-60, 104, 72), span: mm(236, 200) }, { t: 4.8, ...view(-40, 13), aim: at(-60, 104, 72), span: mm(229, 195) }, { t: 6.4, ...view(-34, 24), ...ONE }, { t: 10.5, ...view(-27, 25), ...ONE }, { t: 12.2, ...JOIN.paths }] },
  light: light(12.2, PAGE_LIGHT), pose: [], lines: [{ group: 'all', except: [...STACK, ...OPEN_MODULE, 'Current'] }], fade: [0.2, 1.1],
  clear: [OPEN_BAG, { parts: COOL_HOSE, out: [0.05, 0.75] }, { parts: [...BAG, ...ROUND_IT], out: [0.05, 0.75] }, { parts: WARM_HOSE, out: [-1, -0.5] }, { parts: CLEARED, out: [0.2, 1.1], in: [11.4, 12.15] }, { parts: OTHERS, out: [4.8, 5.5], in: [10.95, 11.45] }, { parts: ROUND, out: [4.8, 5.5], in: [11.25, 11.95] }, { parts: INSIDE, out: [5.0, 5.7], in: [10.7, 11.1] }],
  overlays: [{ kind: 'mark', type: 'arrow', hide: true, lift: 0.02, weight: 2.6, head: 16, tone: WARM, stagger: 0.25, draw: [2.1, 3.6], out: [4.6, 5.0], items: PLACES.map(([x, z]) => ({ from: at(x, 86.5, z), to: at(x, z > 70 ? 131 : 124, z) })) },
    { kind: 'mark', type: 'path', tone: 'leader', weight: 1, casing: 0, draw: [1.9, 2.4], out: [4.5, 4.9], items: besideStack(20), phone: { items: besideStack(8, (name) => name.replace('finned ', '')) } }, { kind: 'edge', top: false, foot: true, draw: [0.2, 0.7] }, // (into the next beat, till the camera has stepped back)
    { kind: 'mark', type: 'arrow', hide: true, weight: 2.4, head: 12, tone: WARM, stagger: 0.08, draw: [7.3, 8.0], out: [10.3, 10.6], items: INTO.map(([x, z]) => ({ from: at(PX + x, LOW - 13, PZ + z), to: at(PX + x, LOW - 1.2, PZ + z) })) },
    { kind: 'mark', type: 'arrow', hide: true, weight: 2.4, head: 12, tone: WARM, stagger: 0.08, draw: [7.9, 8.6], out: [10.3, 10.6], items: OUT_OF.map(([x, z]) => ({ from: at(PX + x, TOP + 0.6, PZ + z), to: at(PX + x, TOP + 12.4, PZ + z) })) },
    said(text('cold side', HOW), at(PX - 13, LOW - 14.5, PZ + 5), 'below'), said(text('hot side', HOW), at(PX, TOP + 18.5, PZ), 'above'), said(text('current', S(0, 1)), at(PX - 5, LOW - 6, PZ + 42), 'below', at(PX - 5, LOW + 0.8, PZ + 42))],
  channels: channels(12.2, { whole: [[0, 1], [0.8, 1], [0.8005, 0]], heatFan: [[0, WARMED], [0.8, WARMED], [0.8005, 0]], stack: [[0, 0], [0.7, 0], [2.0, 1], [10.65, 1], [11.75, 0]], peltier: [[0, 0], [4.95, 0], [4.9505, 1], [11.15, 1], [11.1505, 0]], lid: [[0, 0], [5.8, 0], [6.8, LID], [10.1, LID], [10.75, 0]], warm: [[0, 0], [7.4, 0], [8.4, 1], [10.0, 1], [10.6, 0]],
    current: [[0, 0], [6.0, 0], [11.0, 130, 'steady']], currentSize: [[0, 0], [6.7, 0], [7.0, 1], [10.0, 1], [10.25, 0]] }),
};

const LOOP_FAN = FAN_SPEED * 5.5;
const PATHS = {
  id: 'paths', eyebrow: 'Hot side',
  title: text('Water loop', S(0, 2, 'label')), line: text('So water carries that heat to a radiator with two fans.', D('chapters[1].paragraphs[1]')),
  leader: null, duration: 7.2, travel: [0, 0.001], caption: [0.2, 6.9], hold: 4.5,
  camera: { ...view(20, 42), lens: 14, fit: MODULE, at: [2], margin: 1.02,
    path: [{ t: 0.001, ...JOIN.paths }, { t: 1.4, ...view(18, 42), at: [2] }, { t: 5.6, ...view(24, 41), at: [2] }, { t: 7.2, ...JOIN.model }] },
  light: light(7.2, PAGE_LIGHT), pose: [], lines: [], fade: [0, 0.4], overlays: [{ kind: 'edge', top: false, foot: true, out: [0.8, 1.2] }],
  clear: [{ parts: [...N.cover, ...N.screws], out: [0.3, 1.0], in: [5.8, 6.5], floor: 0.14 }],
  channels: channels(7.2, { water: [[0, 0], [1.0, 0], [4.2, WATER.end, 'steady']], waterTail: [[0, 0], [4.8, 0], [6.6, WATER.end, 'steady']],
    fan: [[0, 0], [1.2, 0], [2.2, FAN_SPEED / 2, 'start'], [7.2, LOOP_FAN, 'steady']], air: [[0, 0], [7.2, 927, 'steady']], hotSize: [[0, 0], [3.0, 0], [3.8, 1], [5.8, 1], [6.5, 0]] }),
};

const WIDTH = { kind: 'mark', type: 'length', from: 'widthLeft', to: 'widthRight', off: shift([0, -26, 0]) };
// What stands elsewhere in the earlier layout goes and comes back there, a third of a second each way, while the block, the fins, the outlet and
// the board stay: the only turn of the fan that is seen is the real one, from upright to flat.
const LINES_BETWEEN = ['radiatorToPump', 'pumpToBlock', 'blockToRadiator'].flatMap((key) => [`Hose between layouts, ${key}`, `Water between layouts, ${key}`]), CLAMPS_BETWEEN = ['Radiator', 'Pump', 'Waterblock'].flatMap((side) => slots(`${side} hose clamps`, 'grip'));
export const MOVED = Object.freeze([...HOT_SIDE, ...N.pump, ...N.water, ...N.hoses, ...N.clamps, ...N.coldFan, ...LINES_BETWEEN, ...CLAMPS_BETWEEN, ...slots('Backboard, wider', 'laser-cut edge')]);
const EARLIER_DUCT = ['Earlier air duct'], EARLIER_BRACKET = slots('Earlier fan bracket', 'rim'), SWAP = 0.33;
// (a part gone whole takes its shadow with it: this trace, too faint to see, keeps the shadows, so that they change over once with the layout and the board does not flash)
const TRACE = 0.01;
const SIZE = {
  id: 'size', eyebrow: 'Size',
  title: text('Fan trade-off', S(0, 5, 'label')),
  line: text('Gives up some air speed for a smaller module.', S(0, 5)),
  leader: null, duration: 8.2, pace: 0.89, travel: [0, 0.001], caption: [0.6, 7.7], hold: 2.6,
  camera: { ...JOIN.model, fit: [], aim: at(14, 12, 60), span: mm(410, 404), phoneSpan: mm(410, 404), path: [{ t: 0.001, ...JOIN.model }, { t: 1.2, ...view(4, 8), aim: at(14, 12, 60), span: mm(412, 406), phoneSpan: mm(412, 406) }, { t: 6.9, ...view(-3, 8), aim: at(14, 12, 60), span: mm(412, 406), phoneSpan: mm(412, 406) }, { t: 8.2, ...JOIN.cover }] },
  light: light(8.2, PAGE_LIGHT), pose: [], lines: [],
  clear: [{ parts: N.duct, out: [0, SWAP], in: [6.9, 7.7], floor: 0.16 }, { parts: [...N.duct, ...N.fanBracket], out: [0, SWAP], in: [4.3, 4.9] }, { parts: MOVED, out: [0, 0.32], in: [0.34, 0.7], floor: TRACE },
    { parts: EARLIER_DUCT, out: [-1, -0.5], floor: 0.34 }, { parts: [...EARLIER_DUCT, ...EARLIER_BRACKET], out: [-1, -0.5], in: [SWAP, 0.7] }, { parts: [...EARLIER_DUCT, ...EARLIER_BRACKET], out: [2.7, 3.1] }],
  overlays: [{ ...WIDTH, draw: [1.2, 1.8], out: [6.6, 6.95] },
    // (no figure while the line moves)
    { kind: 'value', at: 'widthMiddle', offset: [0, 18], values: [[1.5, text('371 mm', S(0, 4))]], draw: [1.5, 1.8], out: [3.5, 3.7] }, { kind: 'value', at: 'widthMiddle', offset: [0, 18], values: [[4.9, text('310 mm', S(0, 4))]], draw: [4.9, 5.15], out: [6.6, 6.95] }],
  channels: channels(8.2, { swing: [[0, 0], [SWAP, 0], [SWAP + 0.0005, 1], [3.1, 1], [4.3, 0]], layout: [[0, 0], [SWAP, 0], [SWAP + 0.0005, 1], [3.7, 1], [4.95, 0]], ...running(FAN_SPEED * 6.9, 8.2),
    air: [[0, 0], [3.2, 520, 'steady'], [8.2, 1008, 'steady']], airBefore: [[0, 0], [0.9, 0], [1.4, 1], [2.55, 1], [2.95, 0]], airSize: [[0, 0], [4.7, 0], [5.3, 1], [6.5, 1], [6.9, 0]] }),
};

// ---- The thermal model: two temperatures, a link between them and one to the room, on a PC's cooler and then on the module ----
// (a ring drawn from `from` degrees on, where its name hangs)
const circleOf = (c, u, v, a, b = a, from = 0, n = 48) => Array.from({ length: n + 1 }, (unused, i) => { const g = (from / 360 + i / n) * 2 * Math.PI; return at(...c.map((w, k) => w + u[k] * a * Math.cos(g) + v[k] * b * Math.sin(g))); });
const FROM_MODEL = D('chapters[2].detailParagraphs[0]');
// Two rings that face the view (`seen`: its two angles), a line from one to the other and a short one out into the room; `tags`: how far
// under each ring its name hangs, mm.
const NODES = ({ seen: [az, el], hot, water, r = 40, draw, out, tags = null, phone }) => {
  const [sa, ca, se, ce] = [Math.sin(az * DEG), Math.cos(az * DEG), Math.sin(el * DEG), Math.cos(el * DEG)], right = [ca, 0, -sa], up = [-sa * se, ce, -ca * se], go = (p, v, d) => p.map((w, k) => w + v[k] * d), dot3 = (p, q) => p.reduce((sum, v, k) => sum + v * q[k], 0);
  const across = water.map((v, k) => v - hot[k]), far = Math.hypot(dot3(across, right), dot3(across, up)), edge = go(water, right, r);
  const tag = (c, name, down) => ({ points: [at(...go(c, up, -r)), at(...go(c, up, -down))], tone: 'leader', weight: 1, label: text(name, FROM_MODEL), side: 'below' });
  // (on a narrow stage the names stand beside the rings: under them they would lie on the parts)
  const beside = [{ points: [at(...go(hot, right, -r)), at(...go(hot, right, -r - 44))], side: 'left', label: text('processor', FROM_MODEL) }, { points: [at(...go(go(water, right, 0.7 * r), up, -0.72 * r)), at(...go(go(water, right, r + 34), up, -r - 26))], side: 'right', label: text('coolant and radiator', FROM_MODEL) }].map((item) => ({ ...item, tone: 'leader', weight: 1 }));
  return [
    { kind: 'mark', type: 'path', weight: 2, tone: 'blue', draw, out, items: [hot, water].map((c) => ({ points: circleOf(c, right, up, r) })), ...(phone ? { phone } : {}) },
    { kind: 'mark', type: 'path', weight: 1.6, tone: 'blue', draw: [draw[1] - 0.1, draw[1] + 0.4], out, items: [{ points: [at(...go(hot, across, r / far)), at(...go(water, across, -r / far))] }, ...(tags ? [{ points: [at(...edge), at(...go(edge, right, 34))], label: text('room air', FROM_MODEL), side: 'right' }] : [])], ...(phone ? { phone } : {}) },
    ...(tags ? [{ kind: 'mark', type: 'path', draw: [draw[1], draw[1] + 0.4], out, items: [tag(hot, 'processor', tags[0]), tag(water, 'coolant and radiator', tags[1])], phone: { items: beside, ...phone } }] : []),
  ];
};
const [px, py, pz] = COOLER.processor, [rx, ry, rz] = COOLER.radiator;
const RUN_LABELS = MODEL_RUNS.map(({ loggedW, about: rounded }) => text(`${rounded ? 'about ' : ''}${loggedW} W`, 'assets/jacket-20270116/model-before-after-correction.svg')), STEPS_AT = [3.2, 4.1, 5.0, 5.9]; // (seconds as played: a pace moves the windows of a mark, not a chart's own steps)
const FIGURE = 'assets/jacket-20270116/model-before-after-correction.svg', TUNED = S(1, 2);
// (correction-20270116: told in order: the measured dots, the raw model above them, then the one number taken off each run. Seconds as played: 8.1 is
// where the second words begin, 14.4 the third)
const MODEL_LASTS = 22.6;
const PC_COOLER = ['PC board', 'PC cold plate', 'PC cooler hoses', 'PC radiator', ...[1, 2].flatMap((k) => [`PC fan ${k} frame`, `PC fan ${k} rotor`])];
const MODEL = {
  id: 'model', eyebrow: 'Thermal model',
  title: text('To size the water loop', D('chapters[2].paragraphs[0]')), line: text('I used a thermal model, first checked on a PC cooler.', D('chapters[2].paragraphs[0]')),
  again: { title: text('The raw model ran too hot', D('chapters[2].paragraphs[1]')), line: text('1.5 to 27°C above the measured maximum.', D('chapters[2].paragraphs[1]')) },
  last: { title: text('One fixed correction per run', TUNED), line: text('Subtracted from the model’s curve, chosen by hand. It was then within 3.2°C.', TUNED) },
  leader: null, duration: 11.8, pace: [[0, 0], [5.2, 8.1], [11, 21.8], [11.8, MODEL_LASTS]], travel: [0, 0.001], caption: [0.3, 5.05], captionAgain: [5.15, 7.825], captionLast: [7.867, 11.4], hold: 10.6,
  camera: { ...view(24, 20), lens: 12, fit: [], aim: at(16, 62, 66), span: mm(330, 330), panel: 'chart',
    path: [{ t: 0.001, ...JOIN.model, panel: null }, { t: 1.7, hold: 9.6, ...view(24, 20), aim: at(16, 62, 66), span: mm(330, 330), phoneShift: mm(44, -8) }, { t: 11.8, ...view(23, 20), aim: at(8, 50, 64), span: mm(380, 380), panel: null }] },
  light: light(11.8, PAGE_LIGHT), pose: [], lines: [],
  overlays: [
    ...NODES({ seen: [24, 20], hot: [px, py + 8, pz], water: [rx + 14, ry, rz + 30], draw: [1.7, 2.4], out: [11.2, 11.6], tags: [92, 172] }),
    { kind: 'runs', runs: MODEL_RUNS, label: text('Highest average core temperature (°C)', FIGURE), labels: { measured: text('Measured', FIGURE), untuned: text('Raw model', FIGURE), tuned: text('Corrected model', FIGURE) },
      ticks: RUN_LABELS, y: { from: 20, to: 120, ticks: [20, 40, 60, 80, 100, 120] }, tall: 0.86, share: 0.58, phone: { tall: 0.62, share: 0.66 }, say: text('Chart of one processor at four power settings, logged at 76, 121, about 242 and about 265 W: measured 44, 52, 75 and 94°C; raw model 45.5, 60.1, 101.7 and 117.8°C; corrected by 2, 9, 28 and 27°C, it gives 43.5, 51.1, 73.7 and 90.8°C.', 'projectData.jacket.gallery[5].alt'),
      steps: STEPS_AT, untuned: [8.4, 10.6], tuned: [14.9, 19.3], draw: [1.4, 1.95], out: [11.2, 11.6] },
    { kind: 'value', at: at(px - 33, py + 40, pz + 33), offset: [-8, -10], anchor: 'end', values: RUN_LABELS.map((label, k) => [STEPS_AT[k] - 0.15, label]), draw: [1.96, 2.12], out: [4.9, 5.2], phone: false },
  ],
  clear: [{ parts: PC_COOLER, out: [-1, -0.5], in: [0.62, 1.2] }],
  // (the module leaves to the right; the PC cooler fades in close to its place, so that neither passes behind the words)
  channels: channels(11.8, { away: [[0, 0], [0.1, 0], [1.1, 1], [11.0, 1], [11.001, -1]], cooler: [[0, 0.22], [0.6, 0.22], [1.4, 0]], coolerOn: [[0, 0], [0.6, 0], [0.601, 1]], fans: [[0, 0], [11.8, MODEL_LASTS * FAN_SPEED, 'steady']], ...running(LOOP_FAN, 1.5) }),
};


const FLOW = S(1, 3);
const FLOW_AT = { water: [10, 168, 38], air: [78, -48, 131] }; // (on the pump, on the lower of the radiator's fans)
const FLOORS = {
  id: 'floors', eyebrow: 'Flow rates',
  title: text('Minimum flows', S(1, 3, 'label')), line: text('Estimated before the build, for an assumed 103 W of heat.', FLOW),
  leader: null, duration: 6.9, travel: [0, 0.001], caption: [0.5, 6.65], hold: 4,
  // (on a low phone the air's name needs its room under the line)
  camera: { ...view(24, 26), lens: 12, fit: [], aim: at(6, 30, 62), span: mm(470, 410), phoneSpan: mm(470, 436),
    path: [{ t: 0.001, ...view(23, 20), aim: at(8, 50, 64), span: mm(380, 380), phoneSpan: mm(380, 380) }, { t: 1.8, ...view(25, 26), aim: at(6, 30, 62), span: mm(470, 410), phoneSpan: mm(470, 436) }, { t: 5.7, ...view(19, 24), aim: at(6, 30, 62), span: mm(470, 410), phoneSpan: mm(470, 436) }, { t: 6.9, ...JOIN.model }] },
  light: light(6.9, PAGE_LIGHT), pose: [], lines: [],
  overlays: [
    { kind: 'mark', type: 'path', tone: 'leader', weight: 1.2, draw: [1.8, 2.2], out: [5.8, 6.2], items: [{ points: [at(...FLOW_AT.water), at(FLOW_AT.water[0], 214, FLOW_AT.water[2])], side: 'above', label: text('at least 0.74 L/min', FLOW) }, { type: 'point', shape: 'dot', at: at(...FLOW_AT.water) }] },
    { kind: 'mark', type: 'path', tone: 'leader', weight: 1.2, draw: [2.2, 2.6], out: [5.8, 6.2], items: [{ points: [at(...FLOW_AT.air), at(FLOW_AT.air[0], -168, FLOW_AT.air[2])], side: 'below', label: text('at least 37.3 CFM', FLOW) }, { type: 'point', shape: 'dot', at: at(...FLOW_AT.air) }] },
  ],
  clear: [{ parts: MODULE, out: [-1, -0.5], in: [0.85, 1.45] }],
  channels: channels(6.9, { away: [[0, -1], [0.8, -1], [0.801, -0.11], [1.6, 0]], cooler: [[0, 0], [0.1, 0], [1.1, -1]], coolerOn: [[0, 1], [1.5, 1], [1.501, 0]], fans: [[0, MODEL_LASTS * FAN_SPEED], [1.4, (MODEL_LASTS + 1.4) * FAN_SPEED, 'steady']], ...running(0, 6.9) }),
};

// ---- Fabrication ----
const COVER = {
  id: 'cover', eyebrow: 'Waterjet',
  title: text('Waterblock cover', S(2, 0, 'label')), line: text('Cut on the waterjet, with two threaded ports.', S(2, 0)),
  leader: null, duration: 8.1, travel: [0, 0.001], caption: [2.5, 7.7], hold: 4.4,
  // The module goes; on the empty page the camera steps back, and the machine comes in whole with its sheet, about a second.
  camera: { ...view(-20, 46), lens: 17, fit: [], aim: at(-60, 109, 72), span: mm(300, 236), phoneSpan: mm(204, 256),
    path: [
      { t: 0.001, ...JOIN.cover },
      { t: BACK[0], ...view(8, 21), aim: at(0, 30, 62), span: mm(560, 480), phoneSpan: mm(470, 436), lens: 12 },
      { t: BACK[1], ...view(-23, 18), aim: at(20, 390, 10), span: mm(3000, 2700), phoneSpan: mm(2700, 2900), lens: 28 },
      { t: 1.85, ...view(-21, 19), aim: at(20, 390, 10), span: mm(2860, 2600), phoneSpan: mm(2600, 2800), lens: 28 },
      { t: 3.4, ...view(-20, 44), aim: at(-60, 109, 72), span: mm(300, 236), phoneSpan: mm(204, 256) },
      { t: 5.7, ...view(-14, 47), aim: at(-60, 109, 74), span: mm(290, 228), phoneSpan: mm(198, 250) },
      { t: 7.2, ...view(-14, 40), aim: at(-60, 160, 74), span: mm(270, 206), phoneSpan: mm(178, 230) },
      { t: 8.1, ...view(-15, 38), aim: at(-60, 150, 74), span: mm(290, 220), phoneSpan: mm(190, 246) },
    ] },
  light: light(8.1, { ...SHOP_LIGHT, softbox: [[0, 0], [1.2, 1], [3.0, 0.8], [5.8, 0.8], [7.4, 0.45]], environment: [[0, 1], [1.2, 1.1], [3.0, 1], [5.8, 1], [7.4, 0.95]] }), pose: [], lines: [], fade: [0, 0.4],
  overlays: [{ kind: 'edge', foot: true, draw: [0.7, 0.8], out: [6.6, 6.9] }],
  channels: channels(8.1, { away: LEAVES, ...running(15.1 * FAN_SPEED, 1.2), jetClock: [[0, 0], [8.1, 8.1, 'steady']], jetX: JET_IN, jetBed: [[0, 1], [5.9, 1], [6.8, 0]], jetBridge: [[0, 1], [1.95, 1], [2.6, 0]], jetHead: [[0, 1], [6.3, 1], [6.5, 0]], jetNear: [[0, 0], [1.6, 0], [2.7, 1]], jetPiece: [[0, 1]], coverOn: [[0, 0], [5.7, 0], [5.7005, 1]], drive: [[0, 6], [5.6, 6], [5.6005, -1]] }),
};

const CUTTING = [1.35, 9.2]; // the mill's program, from its first cut to the end of the groove, seconds into the beat
const COMES = typeof matchMedia === 'function' && matchMedia('(max-aspect-ratio: 4/5)').matches ? 0.1 : 0.28; // the base sets off: its machine reaches a tall page's stage later, and must not pass the cover
const BASE = {
  id: 'base', eyebrow: 'CNC mill',
  title: text('Waterblock base', S(2, 1, 'label')), line: text('O-ring groove, its depth and width held to ±0.005 in.', S(2, 1)),
  leader: null, duration: 10.5, pace: 0.9, travel: [0, 0.001], caption: [2.5, 10.0], hold: 6,
  // (the finished cover leaves over the top before the next piece comes: one workpiece in the picture at a time)
  camera: { ...view(-24, 46), lens: 17, fit: [], aim: at(-60, 100, 74), span: mm(224, 176), phoneSpan: mm(152, 200),
    path: [
      { t: 0.001, ...view(-15, 38), aim: at(-60, 150, 74), span: mm(290, 220), phoneSpan: mm(190, 246) },
      { t: 1.1, ...view(-28, 24), aim: at(-60, 150, 70), span: mm(620, 430), phoneSpan: mm(430, 540), lens: 22 },
      { t: 1.5, ...view(-28, 25), aim: at(-60, 148, 70), span: mm(590, 410), phoneSpan: mm(410, 520), lens: 22 },
      { t: 2.7, ...view(-26, 45), aim: at(-60, 100, 74), span: mm(226, 178), phoneSpan: mm(152, 200) },
      { t: 9.3, ...view(-18, 48), aim: at(-60, 100, 74), span: mm(218, 172), phoneSpan: mm(148, 194) },
      { t: 10.5, ...view(-20, 42), aim: at(-60, 102, 74), span: mm(224, 176), phoneSpan: mm(150, 200) },
    ] },
  light: light(10.5, MILL_LIGHT), pose: [], lines: [],
  overlays: [{ kind: 'edge', foot: true, draw: [0, 0.1] }], // (into the next beat, till the vise has gone)
  channels: channels(10.5, { away: [[0, 1]], drive: [[0, -1]], jetPiece: [[0, 1]], jetClock: [[0, 8.1]], coverOn: [[0, 1], [0.44, 1], [0.4405, 0]], coverUp: [[0, 0], [0.44, 340]], baseOn: [[0, 1]], baseX: [[0, -760], [COMES, -760], [1.12, 0]], vise: [[0, 0], [COMES, 0], [1.12, 1]], mill: [[0, 0], [0.45, 0], [1.3, 1], [9.35, 1], [10.2, 0]],
    cut: [[0, 0], [CUTTING[0], 0], [CUTTING[1], PROGRAM.after, 'steady'], [CUTTING[1] + 0.4, PROGRAM.end, 'steady']], spin: [[0, 0], [10.5, 26, 'steady']], near: [[0, 0], [1.4, 0], [2.6, 1]] }),
};

const SEALED = 7.6; // (the closed block goes to its place in the module)
const LIFTED = [[0, 0], [0.5, 36], [1.25, 36], [1.9, 0]]; // (over the red outlet as the module comes in under it, mm)
const SEAL = {
  id: 'seal', eyebrow: 'Assembly',
  title: text('Seal', S(2, 2, 'label')), line: text('An O-ring lies in the groove, and 12 screws close the cover.', S(2, 2)),
  again: { title: text('Assembly', S(2, 3, 'label')), line: text('No leak on the first assembly.', S(2, 3)) },
  leader: null, duration: SEALED + 5.5, travel: [0, 0.001], caption: [0.7, 7.3], captionAgain: [8.2, SEALED + 5.1], hold: 4.3,
  camera: { ...view(-26, 34), lens: 15, fit: [], aim: at(-52, 104, 110), span: mm(150, 112), phoneSpan: mm(110, 130),
    path: [
      { t: 0.001, ...view(-20, 42), aim: at(-60, 102, 74), span: mm(224, 176), phoneSpan: mm(150, 200), lens: 17 },
      { t: 1.6, ...view(-24, 40), aim: at(-60, 104, 74), span: mm(214, 170), phoneSpan: mm(150, 200) },
      { t: 3.0, ...view(-27, 34), aim: at(-54, 104, 100), span: mm(158, 118), phoneSpan: mm(164, 172), phoneShift: mm(-12, 0) },
      { t: 4.9, ...view(-25, 32), aim: at(-53, 104, 102), span: mm(150, 112), phoneSpan: mm(160, 168), phoneShift: mm(-10, 0) },
      { t: 6.2, ...view(-22, 36), aim: at(-60, 108, 76), span: mm(214, 170), phoneSpan: mm(150, 200) },
      { t: SEALED, ...view(-10, 30), aim: at(-60, 108, 76), span: mm(260, 210), phoneSpan: mm(180, 240) },
      { t: SEALED + 1.5, ...view(8, 30), aim: at(-10, 40, 64), span: mm(430, 400), phoneSpan: mm(430, 400), lens: 13 },
      { t: SEALED + 5.5, ...view(24, 31), aim: at(-5, 28, 62), span: mm(420, 392), phoneSpan: mm(420, 392), lens: 13 },
    ] },
  light: joined(SEALED, light(SEALED, { ...MILL_LIGHT, softbox: [[0, 0.45], [1.4, 0.6]], environment: [[0, 0.95], [1.4, 1]] }), light(5.5, { ...PAGE_LIGHT, softbox: [[0, 0.6], [1.6, 0]] })), pose: [], lines: [], overlays: [{ kind: 'edge', foot: true, out: [0.9, 1.3] }],
  channels: joined(SEALED, channels(SEALED, { away: [[0, 1]], cut: [[0, PROGRAM.end]], baseOn: [[0, 1]], vise: [[0, 1], [0.25, 1], [1.1, 0]], jaw: [[0, 0], [0.3, 20]], near: [[0, 1]], ringOn: [[0, 0], [0.4, 0], [0.4005, 1]], ringUp: [[0, 120], [0.4, 120], [1.45, 0]], ringIn: [[0, 0], [1.4, 0], [2.5, 1, 'steady']],
    section: [[0, 0], [2.3, 0], [2.9, 1], [4.9, 1], [5.5, 0]], coverOn: [[0, 0], [2.6, 0], [2.6005, 1]], coverUp: [[0, 170], [2.6, 170], [3.8, 0]], squeeze: [[0, 0], [3.45, 0], [3.8, 1]], drive: [[0, -1], [4.6, -0.001, 'steady'], [6.7, 6, 'steady']] }), channels(5.5, { cut: [[0, PROGRAM.end]], ringOn: [[0, 1], [2.45, 1], [2.4505, 0]], ringIn: [[0, 1]], squeeze: [[0, 1]], baseOn: [[0, 1], [2.45, 1], [2.4505, 0]], coverOn: [[0, 1], [2.45, 1], [2.4505, 0]], coverUp: LIFTED, baseUp: LIFTED, ringUp: LIFTED,
    away: [[0, 1], [0.1, 1], [1.3, 0]], loopUp: [[0, 190], [1.3, 190], [2.4, 0]], filled: [[0, 0], [4.75, 0], [4.7505, 1]], water: [[0, 0], [2.3, 0], [4.7, WATER.end, 'steady']] })),
};

const START = 1.0, SPUN = FAN_SPEED / 2 + FAN_SPEED * (12.5 - START - 1), SPOT = circleOf([SIGHT.fins, SIGHT.y, SIGHT.z], [0, 1, 0], [0, 0, 1], SIGHT.ring);
const READING = 'assets/jacket-20261224/cold-heatsink-temperature.svg';
const OUTSIDE = { ...view(-36, 13), lens: 13, fit: [], aim: at(-118, 32, 66), span: mm(520, 372) };
const TEST = {
  id: 'test', eyebrow: 'Test',
  title: text('Reading the temperature', S(2, 4, 'label')), line: text('Infrared thermometer aimed at the heatsink.', D('engineering.checks[0][1]')),
  again: { title: text('17°C drop at the cold heatsink', D('summary[1][1]')), line: text('In about 6 minutes, on a measured 96 W.', D('summary[1][1]')), evidence: text('Measured', D('engineering.checks[0][3]')) },
  leader: null, duration: 12.5, travel: [0, 0.001], caption: [0.55, 5.27], captionAgain: [5.3, 12.42], hold: 9,
  camera: { ...OUTSIDE, panel: 'chart',
    path: [
      { t: 0.001, ...view(24, 31), aim: at(-5, 28, 62), span: mm(420, 392), panel: null },
      { t: 1.7, ...view(-30, 13), aim: at(-130, 44, 68), span: mm(470, 340), panel: null },
      { t: 3.1, ...view(-37, 12), aim: at(-172, 42, 71), span: mm(296, 222), phoneSpan: mm(272, 222), phoneShift: mm(-24, 0), panel: null },
      { t: 3.7, ...view(-38, 12), aim: at(-172, 42, 71), span: mm(290, 218), phoneSpan: mm(266, 218), phoneShift: mm(-24, 0), panel: null },
      { t: 4.6, hold: 7.15, ...OUTSIDE }, { t: 12.5, ...view(-24, 16), aim: at(-70, 28, 64), span: mm(500, 392), panel: null },
    ] },
  light: light(12.5, PAGE_LIGHT), pose: [], lines: [],
  clear: [{ parts: N.outlet, out: [1.9, 2.5], in: [11.8, 12.3], floor: 0.2 }, { parts: N.duct, out: [1.9, 2.5], in: [11.8, 12.3], floor: 0.2 }],
  overlays: [
    { kind: 'mark', type: 'path', weight: 1.3, draw: [2.3, 3.0], out: [11.7, 12.1], points: [at(SIGHT.lens, SIGHT.y, SIGHT.z), at(SIGHT.fins, SIGHT.y, SIGHT.z)] },
    { kind: 'mark', type: 'path', weight: 1.7, tone: 'blue', draw: [2.8, 3.4], out: [11.7, 12.1], points: SPOT },
    { kind: 'edge', foot: true, draw: [1.7, 2.3], out: [3.9, 4.4] }, // (the close view runs over the stage's top and bottom)
    { kind: 'curve', points: TEST_READINGS, label: text('Cold heatsink temperature (°C)', READING), x: { from: 0, to: 6.5, ticks: [0, 1, 2, 3, 4, 5, 6], label: text('Time (minutes)', READING) }, y: { from: 0, to: 25, ticks: [0, 5, 10, 15, 20, 25] }, tall: 0.8, share: 0.5, phone: { share: 0.58 },
      pen: [4.9, 10.3], draw: [4.5, 4.95], out: [11.75, 12.15], say: text('Line falling from 23.0°C at the start to 6.6°C at 4 minutes, a low of 5.2°C at 5 minutes and 5.5°C at 6.5 minutes.', 'projectData.jacket.gallery[7].alt') },
  ],
  channels: channels(12.5, { water: [[0, WATER.end]], thermometer: [[0, 0], [0.7, 0], [2.0, 1]], fan: [[0, 0], [START, 0], [START + 1, FAN_SPEED / 2, 'start'], [12.5, SPUN, 'steady']], drift: [[0, 0], [12.5, 580, 'steady']], driftSize: [[0, 0], [1.6, 0], [2.4, 1]] }),
};

// The product closes round the module again, the hoses on, and stands as it did at the start.
const WHOLE_TURNS = Math.ceil(SPUN + FAN_SPEED * 3.4), STOP_AT = 7.2, SLOWING = 2 * (STOP_AT - (WHOLE_TURNS - SPUN) / FAN_SPEED);
const STATUS = {
  id: 'status', eyebrow: 'Status',
  title: text('Built and bench tested', D('summary[2][1]')), line: text('The goal for the air is still open.', D('summary[2][1]')),
  leader: null, duration: 8.6, travel: [0, 0.001], caption: [0.95, 8.2], hold: 3.6,
  camera: { ...view(-50, 15), ...ALL_ROUND, path: [{ t: 0.001, ...view(-24, 16), aim: at(-70, 28, 64), span: mm(500, 392), lens: 13 }, { t: 2.4, ...view(-34, 16), ...ALL_ROUND }, { t: 4.6, ...view(-62, 15), ...ALL_ROUND }] },
  returnHome: [4.6, 8.0],
  light: light(8.6, PAGE_LIGHT), pose: [], lines: [],
  clear: [{ parts: WHOLE_NAMES.filter((name) => !BAG.includes(name)), out: [-1, -0.5], in: [1.3, 2.2] }, { parts: BAG, out: [-1, -0.5], in: [2.3, 3.4] }],
  channels: channels(8.6, { whole: [[0, 0], [1.3, 0], [1.3005, 1]], thermometer: [[0, 1], [1.1, 0]], water: [[0, WATER.end]], pale: [[0, 0], [3.6, 0], [4.4, 1]], drift: [[0, 580], [8.6, 979, 'steady']], driftSize: [[0, 1], [3.5, 1], [4.3, 0]], fan: [[0, SPUN], [STOP_AT - SLOWING, SPUN + FAN_SPEED * (STOP_AT - SLOWING), 'steady'], [STOP_AT, WHOLE_TURNS, 'stop']] }),
};

export const TOUR = Object.freeze({
  key: 'jacket', id: 'jacket-20270113', subject: 'heated and cooled jacket', title: 'jA/Cket', sourceMotion: false, rig: RIG, assets: JET.assets, toolkit: tools, parts: {},
  footprint: Object.freeze({ x0: 0.269, x1: 0.731, y0: 0.146, y1: 0.855 }),
  chapters: Object.freeze([{ id: 'design', label: 'Design', from: 0 }, { id: 'fabrication', label: 'Fabrication', from: 9 }]),
  beats: Object.freeze(paceBeats([WHOLE_PRODUCT, INSIDE_BAG, TARGET, COOLING, HEAT, PATHS, MODEL, FLOORS, SIZE, COVER, BASE, SEAL, TEST, STATUS])),
});
