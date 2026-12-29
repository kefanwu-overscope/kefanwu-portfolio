// Pool Sniper's tour rig (2026-12-29): it poses the package assets/studio-motion/pool-20270118/ and draws the cloth, the laser's line and what is being
// made (project-model-tour-pool-making-20261229.js). Millimetres in the launcher's frame (pool-frame-20261229.js); every pose is a function of the
// channels alone. What is recorded, what is illustrated and what is schematic: tools/pool-20261229/README.md.
import { BALL, BALL_AT, chainPins, clearing, CUE, FRONT, FULL, HOOK, IDLER, IDLER_SET, LASER, liftOf, MOTOR, OPEN, PIN, PINION, PIVOT, REST, turnOf, UNIT as U } from './pool-frame-20261229.js';
import { aboutY, coverPlaces, RESTING as PARTS_REST, standing, writeChain, writeCover, writeTube } from './pool-shapes-20261229.js';
import { BOLT_HOLE, cutAt, JET, JET_AT, JET_KIT, JET_MACHINE, LATHE, latheAt, MAKING_PARTS, mill, prepareMill, millAt, PLASMA, PLASMA_AT, PLASMA_KIT, toolTip } from './project-model-tour-pool-making-20261229.js';

const clamp01 = (v) => Math.min(1, Math.max(0, v)), mix = (a, b, u) => a + (b - a) * u, smooth = (v) => { const u = clamp01(v); return u * u * (3 - 2 * u); };
const times = ([ax, ay, az, aw], [bx, by, bz, bw]) => [aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz];
const turned = ([x, y, z, w], [a, b, c]) => { const u = 2 * (y * c - z * b), v = 2 * (z * a - x * c), t = 2 * (x * b - y * a); return [a + w * u + y * t - z * v, b + w * v + z * u - x * t, c + w * t + x * v - y * u]; };
const about = ([x, y, z], a) => { const s = Math.sin(a / 2); return [x * s, y * s, z * s, Math.cos(a / 2)]; };
const HOME = Object.freeze([0, 0, 0, 1]), HIDDEN = Object.freeze({ position: [0, 0, 0], quaternion: HOME, visible: false });

// Which picture the stage holds: the launcher, or one piece being made.
export const SCENE = Object.freeze({ launcher: 0, plasma: 1, jet: 2, cover: 3, lathe: 4, mill: 5, join: 6 });
export const RESTING = Object.freeze({ scene: 0,
  rack: REST.rack, held: 1, cue: REST.cue, lift: 0, idler: IDLER_SET, rocker: 0, // the mechanism; held: the hooks carry the cue, so it goes with the rack; lift: how far the trigger is up
  open: 0, near: 0, solo: 0, bare: 0, marks: 0, // the clear wall, cover, battery and laser off; the trigger's near half off; the drive and the rack alone; no side plate behind the mechanism; the painted turn marks
  ball: 0, table: 0, laser: 0, // the ball: 0 away, else how far it has gone plus 1 (mm); the cloth, the laser's line
  plasma: 0, torch: 0, jet: 0, bed: 1, bridge: 1, jetHead: 1, jetNear: 0, piece: 1, bolt: 0, // the two cuts' clocks (s); how high the torch hangs; the waterjet's machine; the bolt, 0 over its hole, 1 as far as it goes
  bend1: 0, bend2: 0, bend3: 0, turn: 0, back: 0, spin: 0, // the cover's three corners; the lathe's cut, how far its tool stands away from the bar, its spindle
  made: 1, ghost: 0, full: 0, phase: 0, chart: 0, // an earlier shot's pull (0 to 1), kept to compare; what the hook does now, for the words; the chart larger, further forward; made: how much is there of a piece on a machine
  mill: 0, seconds: 0, rate: 1, raise: 0, grip: 0, gap: 0, glue: 0 }); // the mill's cut (0 to 1), its clock, the cutter's height over it, the vise's opening; the cue in front of its base; the epoxy

// ---- the mechanism for a set of channels ----
export function mechanism(c) {
  const rack = c.rack, cue = c.held > 0.5 ? rack + HOOK : c.cue, latch = Math.max(clamp01(c.lift) * OPEN, clearing(cue - rack));
  return { rack, cue, latch, idler: c.idler, rocker: c.rocker };
}
const ballAt = (c) => BALL_AT - (c.ball - 1);

// ---- the model's parts that change their shape: the package has them in millimetres times U ----
const inMm = new WeakMap(), millimetres = (rest) => { if (!inMm.has(rest)) inMm.set(rest, { position: Float32Array.from(rest.position, (v) => v / U), normal: rest.normal, out: new Float32Array(rest.position.length) }); return inMm.get(rest); };
const scaled = (from, to) => { for (let i = 0; i < to.length; i++) to[i] = from[i] * U; return 'normals'; };
const START = chainPins(PARTS_REST.idler, turnOf(REST.rack));
let sheet = null;
const reshape = {
  chain: { changed: ({ state: m }) => `${m.idler}|${m.rack}`, write({ state: m }, position, rest, normal) { if (m.idler === PARTS_REST.idler && m.rack === REST.rack) return false; const own = millimetres(rest); writeChain(own.out, normal, own, START, m.idler, turnOf(m.rack)); return scaled(own.out, position); } },
  ...Object.fromEntries([0, 1].map((k) => [`tube_${k}`, { changed: ({ state: m }) => `${m.cue}`, write({ state: m }, position, rest, normal) { if (m.cue === REST.cue) return false; const own = millimetres(rest); writeTube(own.out, normal, k, m.cue); return scaled(own.out, position); } }])),
  cover: { changed: ({ channels: c }) => (c.scene === SCENE.cover ? `${c.bend1}|${c.bend2}|${c.bend3}` : ''), write({ channels: c }, position, rest, normal) { if (c.scene !== SCENE.cover || c.bend1 + c.bend2 + c.bend3 >= 3) return false; const own = millimetres(rest); sheet ||= coverPlaces(own.position); writeCover(own.out, normal, own, sheet, [c.bend1, c.bend2, c.bend3]); return scaled(own.out, position); } },
};

// ---- the cloth, a soft patch of it, and the laser's line on it ----
const linear = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)), CLOTH = linear('#4972b6');
const RINGS = 10, SPOKES = 64, PATCH = Object.freeze({ x: -330, y: -10, a: 700, b: 250 });
const LINE = Object.freeze({ from: -286, to: -900 }); // where the fan of the laser meets the cloth
const flat = { basic: true, toneMapped: false }, wash = { ...flat, color: '#ffffff', vertexColors: true, multiply: true, transparent: true, side: 'double' }, shy = { shadow: false, cast: false, receive: false };
const procedural = [
  { name: 'cloth', group: 'table', vertices: 1 + RINGS * SPOKES, colors: () => new Float32Array(3 * (1 + RINGS * SPOKES)).fill(1), colorsMove: true, material: wash, ...shy, renderOrder: 1,
    index: () => { const out = []; for (let j = 0; j < SPOKES; j++) { const n = (j + 1) % SPOKES; out.push(0, 1 + j, 1 + n); for (let i = 0; i + 1 < RINGS; i++) { const a = 1 + i * SPOKES; out.push(a + j, a + SPOKES + j, a + n, a + n, a + SPOKES + j, a + SPOKES + n); } } return Uint32Array.from(out); },
    changed: ({ channels: c }) => `${c.table}`, positions({ channels: c }, out, { color }) { const at = (k, r, a) => { const f = c.table * (1 - smooth((r - 0.5) / 0.5)); out.set([(PATCH.x + PATCH.a * r * Math.cos(a)) * U, (PATCH.y + PATCH.b * r * Math.sin(a)) * U, -0.2 * U], 3 * k); for (let n = 0; n < 3; n++) color.array[3 * k + n] = mix(1, CLOTH[n], f); }; at(0, 0, 0); for (let i = 0; i < RINGS; i++) for (let j = 0; j < SPOKES; j++) at(1 + i * SPOKES + j, 0.44 + 0.56 * i / (RINGS - 1), j / SPOKES * 2 * Math.PI); return out; } },
  { name: 'laser_line', group: 'table', vertices: 4, index: () => Uint32Array.from([0, 1, 2, 2, 1, 3]), material: { ...flat, color: '#e01b1b', side: 'double' }, ...shy, renderOrder: 2,
    changed: ({ channels: c }) => `${c.laser}`, positions({ channels: c }, out) { const to = mix(LINE.from, LINE.to, c.laser); [[LINE.from, -1.3], [LINE.from, 1.3], [to, -1.3], [to, 1.3]].forEach(([x, y], i) => out.set([x * U, y * U, 0.5 * U], 3 * i)); return out; } },
  ...MAKING_PARTS,
];

// ---- who is on the stage ----
const TOOL = Object.freeze({ torch: 'plasma', plasma_table: 'plasma', chuck: 'lathe', tailstock: 'lathe', live_centre: 'lathe', turning_tool: 'lathe', vise: 'mill', vise_jaw: 'mill', end_mill: 'mill' });
const OFF_WHEN_OPEN = new Set(['clear', 'cover', 'battery', 'laser']), NEAR = new Set(['trigger_frame_2', 'trigger_bar_1', 'trigger_screws_near']);
const DRIVING = new Set(['pinion', 'motor_turns', 'motor', 'idler', 'chain', 'rack', 'slide']);
const MADE = Object.freeze({ lathe_bar: 'lathe', lathe_chip: 'lathe', mill_block: 'mill', mill_chips: 'mill' });
const ALONG = about([0, 1, 0], Math.PI / 2), OVER = about([1, 0, 0], Math.PI), RETREAT = 26; // (how far the lathe's tool stands off when it does not cut)
const free = (position, quaternion = HOME) => ({ position, quaternion, visible: true });
// The bolt over its hole in either plate, wherever that plate is: the rough hole does not let it in.
function boltAt(c) {
  const rough = c.scene === SCENE.plasma, kit = rough ? PLASMA_KIT : JET_KIT, plate = kit.place(rough ? 'plasma-piece' : 'jet-piece', rough ? c.plasma : c.jet, { all: 1, piece: 1, machine: true }), at = rough ? PLASMA_AT : JET_AT, deep = rough ? 13.95 : 0.1;
  const own = [BOLT_HOLE[0] - at[0], BOLT_HOLE[1] - at[1], mix(46, deep, c.bolt)], p = turned(plate.quaternion, own.map((v) => v * U)); return free(plate.position.map((v, k) => v + p[k]), plate.quaternion);
}
const toolAway = (c) => { const [x, y, z] = toolTip(c.turn).map((v) => v / U); return [x, y - RETREAT * c.back, z]; };

export const RIG = Object.freeze({
  channels: Object.freeze(Object.keys(RESTING)), reshape: Object.freeze(reshape), placed: true, deferParts: true, precompile: true,
  prepareStep: prepareMill,
  prepare(manifest) {
    if (manifest.project !== 'pool' || !manifest.nodes.some(({ name }) => name === 'live_centre')) throw new Error('Pool Sniper tour: not the model of 2026-12-30.');
    return { parts: new Map(manifest.nodes.map(({ name, group, transform }) => { const { shift } = standing(group, PARTS_REST); return [name, { group, at: transform.position.map((v, k) => v / U - shift[k]) }]; })), groups: {} };
  },
  pose(state, { channels = {}, assets } = {}) { const c = { ...RESTING, ...channels }; return { channels: c, state: mechanism(c), key: Object.values(c).join(), ...(assets ? { assets } : {}) }; },
  transform(state, pose, part) {
    const { channels: c, state: m } = pose, { name } = part, own = state.parts.get(name), scene = c.scene;
    if (!own) {
      if (name === 'cloth') return c.table > 0.002 ? free([0, 0, 0]) : HIDDEN;
      if (name === 'laser_line') return c.laser > 0 && c.table > 0 ? free([0, 0, 0]) : HIDDEN;
      if (name === 'plasma_dross') { if (scene !== SCENE.plasma) return HIDDEN; const { fade, ...on } = PLASMA_KIT.place('plasma-piece', c.plasma, { all: 1, piece: c.piece, sheet: c.bed }); return { ...on, opacity: c.piece }; } // (it goes with the piece it hangs from)
      if (PLASMA_KIT.has(name)) return scene === SCENE.plasma ? PLASMA_KIT.place(name, c.plasma, { all: 1, piece: c.piece, sheet: c.bed }) : HIDDEN;
      if (JET_KIT.has(name)) {
        if (scene !== SCENE.jet) return HIDDEN; const live = JET_MACHINE.live(pose);
        if (!live) return name === 'jet-piece' ? JET_KIT.place(name, 99, { all: 1, piece: c.piece }) : HIDDEN; // (its file never came: the finished plate alone)
        return JET_KIT.place(name, c.jet, { all: c.bed, piece: c.piece, fade: fadeOf(c.jetNear), under: JET_MACHINE.jetAt(c.jet), machine: live });
      }
      if (JET_MACHINE.has(name)) return scene === SCENE.jet ? JET_MACHINE.place(name, pose) : HIDDEN;
      return MADE[name] && scene === SCENE[MADE[name]] && !(name === 'mill_chips' && !(c.mill > 0 && c.mill < 1)) && c.made > 0.002 ? { ...free([0, 0, 0]), opacity: c.made } : HIDDEN;
    }
    const { group, at } = own, place = (shift, q = HOME) => free(at.map((v, k) => (v + shift[k]) * U), q);
    if (group === 'marks') return c.marks > 0.5 && scene === SCENE.launcher ? place([0, 0, 0], aboutY(standing(name === 'mark_motor' ? 'motor_turns' : 'pinion', m).turn)) : HIDDEN;
    if (group === 'ball') return c.ball > 0 ? place([ballAt(c), 0, BALL.radius], aboutY(-(c.ball - 1) / BALL.radius)) : HIDDEN;
    if (group === 'test_bolt') return c.bolt > 0 && (scene === SCENE.plasma || scene === SCENE.jet) ? boltAt(c) : HIDDEN;
    if (group === 'epoxy') return c.glue > 0 ? place([m.cue - c.gap, 0, 0]) : HIDDEN;
    if (TOOL[group]) {
      if (scene !== SCENE[TOOL[group]]) return HIDDEN;
      if (group === 'torch') { const [x, y] = PLASMA.at(c.plasma).nozzle; return free(PLASMA_KIT.point([x, y, 3 + c.torch])); }
      if (group === 'chuck') return free(latheAt(0, 0, 0), times(about([1, 0, 0], c.spin), ALONG));
      if (group === 'live_centre') return free(latheAt(LATHE.long - LATHE.seat, 0, 0), times(about([1, 0, 0], c.spin), ALONG)); // (its point sits in the bar's end and turns with it)
      if (group === 'tailstock') return free(latheAt(LATHE.long - LATHE.seat, 0, 0));
      if (group === 'turning_tool') { const p = toolAway(c); return free(p.map((v) => v * U), OVER); }
      if (group === 'vise') return free(millAt(0, 0, 0)); if (group === 'vise_jaw') return free(millAt(0, -c.grip, 0));
      if (group === 'end_mill') { const t = mill().tool(c.mill); return free(millAt(t.x, t.y, t.z + c.raise), about([0, 0, 1], -c.seconds * 40)); }
      return place([0, 0, 0]);
    }
    if (scene === SCENE.cover) return name === 'cover' || group === 'clear' ? place([0, 0, 0]) : HIDDEN;
    if (scene !== SCENE.launcher && scene !== SCENE.join) return HIDDEN;
    if (scene === SCENE.join && group !== 'cue') return HIDDEN;
    if (c.open > 0.5 && OFF_WHEN_OPEN.has(group)) return HIDDEN;
    if (c.solo > 0.5 && !DRIVING.has(group)) return HIDDEN;
    if (c.bare > 0.5 && (group === 'side' || group === 'switch' || group === 'rocker')) return HIDDEN;
    if (c.near > 0.5 && NEAR.has(name)) return HIDDEN;
    const { shift, turn } = standing(group, m); return place(name === 'cue' || name === 'cue_tip' ? [shift[0] - c.gap, 0, 0] : shift, aboutY(turn));
  },
  carry(state, pose, group, point, name) {
    const own = state.parts.get(name), next = own && RIG.transform(state, pose, { name }); if (!next || next.visible === false) return point;
    const { shift, turn } = standing(own.group, PARTS_REST), q = aboutY(turn), local = turned([-q[0], -q[1], -q[2], q[3]], point.map((v, k) => v - (own.at[k] + shift[k]) * U));
    return turned(next.quaternion, local).map((v, k) => v + next.position[k]);
  },
  points: Object.freeze(Object.fromEntries(Object.entries({
    bar: ({ m }) => [CUE.bar + m.cue, 0, CUE.z], hook: ({ m }) => hookAt(m), pivot: ({ m }) => [PIVOT[0] + m.rack, -8, PIVOT[1]], pin: ({ m }) => [PIN[0] + m.rack, -20, PIN[1] + liftOf(m.latch)], trigger: ({ m }) => [20, 34, 62 + liftOf(m.latch)],
    tip: ({ m }) => [CUE.tip + m.cue, 0, CUE.z], motor: () => [MOTOR.x, 14, MOTOR.z], wheel: () => [PINION.x, 14, PINION.z], idler: ({ m }) => [IDLER.x, 4, m.idler], tail: ({ m }) => [178.9 - REST.rack + m.rack, 0, 40],
    ball: ({ c }) => [BALL_AT - Math.max(0, c.ball - 1), 0, BALL.radius], ball_home: () => [BALL_AT, 0, 0], chart: ({ c }) => [mix(-236, -640, c.chart), -10, mix(136, 150, c.chart)], chart_end: ({ c }) => [mix(-66, -330, c.chart), -10, mix(136, 150, c.chart)], chart_top: ({ c }) => [mix(-236, -640, c.chart), -10, mix(222, 306, c.chart)],
    pull_from: () => [CUE.bar + REST.cue, -30, 0], pull_to: () => [CUE.bar + FULL.cue, -30, 0], pull_now: ({ m }) => [CUE.bar + m.cue, -30, 0], laser: () => LASER.from,
    bolt: ({ c }) => boltAt({ ...c, bolt: 1 }).position.map((v) => v / U),
    chuck_end: () => [LATHE.axis[0] + LATHE.face + 12, 0, LATHE.axis[2]], free_end: () => [LATHE.axis[0] + LATHE.face + LATHE.long, 0, LATHE.axis[2]], glue: ({ m }) => [CUE.base + m.cue, 0, CUE.z],
  }).map(([name, at]) => [name, (state, pose) => at({ c: pose.channels, m: pose.state }).map((v) => v * U)]))),
  procedural: Object.freeze(procedural),
});
const hookAt = (m) => { const x = -34 - PIVOT[0], z = 20 - PIVOT[1], a = m.latch; return [PIVOT[0] + m.rack + x * Math.cos(a) + z * Math.sin(a), -12, PIVOT[1] - x * Math.sin(a) + z * Math.cos(a)]; };
const UPRIGHT = typeof matchMedia === 'function' && matchMedia('(orientation: portrait), (max-width: 767px)').matches, ROOM = UPRIGHT ? [170, 290] : [190, 320];
const fadeOf = (near) => [mix(2400, ROOM[0], near ** 0.5), mix(3600, ROOM[1], near ** 0.5)];
export const poolAt = (x, y, z) => [x * U, y * U, z * U];
export const JET_LONG = JET.pieces[0].lift.to, PLASMA_LONG = PLASMA.pieces[0].lift.to, CUE_FRONT = FRONT;
export default RIG;
