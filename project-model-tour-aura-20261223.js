// The AURA front swerve module's model tour (seven-tours-20261223), on the shared engine (project-model-tour-20261221.js) and renderer.
// Two chapters: Design (what the module does, its two drives, the chain that skipped and what was changed, the clearances, the printed test fit) and
// Fabrication (the waterjet, the TIG weld, the paint, and the module put together).
//
// It poses the module's package (assets/studio-motion/aura-20261223/, the listing with the hidden sets) itself; how everything stands when the module
// runs is project-model-tour-aura-kit-20261223.js. Words on stage are the page's own, each with the field it is read from. What is recorded, what is read
// from photographs and what is schematic: tools/model-tour/README.md, "The AURA module's tour", and tools/aura-20261223/README.md.
import { AXLE, climbedPins, DRIVE, DRIVES, LEVEL, links, OLD_STEERING, openingAt, ORIGIN, place, SECOND_MODULE_MM, SIDE_A, SIDE_B, STEERING, UNITS_PER_MM as MM } from './project-model-tour-aura-kit-20261223.js';
import { JET_LONG, LEVEL_AT_WELD, SHEET_CHANNELS, sheetKit } from './project-model-tour-aura-sheet-20261223.js';
import { carriedTo, poolAt, WELD_KIT, WELD_LOOKS, WELD_PARTS, weldPose } from './project-model-tour-aura-weld-20261223.js';
import { toolkit } from './project-model-tour-toolkit-20261223.js';

const DEG = Math.PI / 180, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (u) => { u = clamp(u); return u * u * u * (u * (u * 6 - 15) + 10); }, part01 = (u, a, b) => ease((u - a) / (b - a));
const add = (a, b) => a.map((v, k) => v + b[k]), mix = (a, b, u) => a.map((v, k) => v + (b[k] - v) * u);
// The module's own millimetres (u outboard, v to the robot's front, w up from the floor) in the package: a point, and a move.
export const at = (u, v, w) => [ORIGIN[0] - u * MM, ORIGIN[1] + v * MM, ORIGIN[2] + w * MM];
const by = (u, v, w) => [-u * MM, v * MM, w * MM];
// (a phone or a tablet held upright: its stage is narrow, so what leaves and enters has less far to go; read once, when the page loads)
const UPRIGHT = typeof matchMedia === 'function' && matchMedia('(orientation: portrait), (max-width: 767px)').matches;

// ---- the parts, by the package's groups ----
export const GROUPS = Object.freeze(['housing', 'steering_sprocket', 'turntable', 'top_mount', 'axle', 'drive_sprocket', 'wheel', 'wheel_studs', 'wheel_nuts', 'axle_bearings', 'encoder_coupling', 'encoder', 'motor_mount',
  'drive_motor', 'motor_sprocket', 'slot_bolts', 'stepper', 'stepper_sprocket', 'idlers']);
const TOP = ['steering_sprocket', 'turntable', 'top_mount'], STEER = ['stepper', 'stepper_sprocket', 'idlers'], PLATES = ['housing', 'motor_mount'];
// The final stepper's own bracket goes one way and the motor itself another when the old layout is shown.
const WITH_MOTOR = new Set(['drive_motor', 'motor_sprocket', 'slot_bolts', 'motor_mount']);
const HARDWARE = Object.freeze({ 'Base screws': [0, 0, -70], 'Mount bolt nuts': [46, 0, 0], 'Axle bearing, outer': [70, 0, 0], 'Axle bearing seal, outer': [70, 0, 0], 'Axle bearing, motor side': [-70, 0, 0], 'Axle bearing seal, motor side': [-70, 0, 0] });
// Bolted to each other: these go the same way when the module is put together.
const ON_WHEEL = new Set(['wheel', 'wheel_studs', 'wheel_nuts', 'drive_sprocket']);
const BRACKET = new Set(['Blue stepper bracket', 'Bracket inserts']);

// ---- moves ----
const NOWHERE = Object.freeze({ position: [0, 0, 0], quaternion: [0, 0, 0, 1], visible: false });
const quaternionOf = (m) => {   // of a 4 x 4 matrix that only turns and shifts, columns first
  const [a, b, c, , d, e, f, , g, h, i] = m, t = a + e + i;
  if (t > 0) { const s = 2 * Math.sqrt(t + 1); return [(f - h) / s, (g - c) / s, (b - d) / s, s / 4]; }
  if (a > e && a > i) { const s = 2 * Math.sqrt(1 + a - e - i); return [s / 4, (d + b) / s, (g + c) / s, (f - h) / s]; }
  if (e > i) { const s = 2 * Math.sqrt(1 + e - a - i); return [(d + b) / s, s / 4, (h + f) / s, (g - c) / s]; }
  const s = 2 * Math.sqrt(1 + i - a - e); return [(g + c) / s, (h + f) / s, s / 4, (b - d) / s];
};
const times = ([ax, ay, az, aw], [bx, by_, bz, bw]) => [aw * bx + ax * bw + ay * bz - az * by_, aw * by_ - ax * bz + ay * bw + az * bx, aw * bz + ax * by_ - ay * bx + az * bw, aw * bw - ax * bx - ay * by_ - az * bz];
const turned = ([x, y, z, w], [a, b, c]) => { const tx = 2 * (y * c - z * b), ty = 2 * (z * a - x * c), tz = 2 * (x * b - y * a); return [a + w * tx + y * tz - z * ty, b + w * ty + z * tx - x * tz, c + w * tz + x * ty - y * tx]; };
const about = (axis, degrees) => { const a = degrees * DEG / 2, k = Math.sin(a); return [axis[0] * k, axis[1] * k, axis[2] * k, Math.cos(a)]; };
// A move: { q, p }, x -> q x + p. `round`: a turn about a point.
const STILL = Object.freeze({ q: Object.freeze([0, 0, 0, 1]), p: Object.freeze([0, 0, 0]) });
const moveOf = (m) => ({ q: quaternionOf(m), p: [m[12], m[13], m[14]] });
const after = (a, b) => ({ q: times(a.q, b.q), p: add(turned(a.q, b.p), a.p) });   // b first, then a
const shifted = (move, d) => ({ q: move.q, p: add(move.p, d) });
const round = (axis, degrees, o) => { const q = about(axis, degrees); return { q, p: add(o, turned(q, o).map((v) => -v)) }; };

// ---- the old steering drive ----
// The stepper is the same one: it stood close to the 80-tooth sprocket on a flat plate, 3 mm lower. Between the two places it goes round the module on a wide
// arc, level, so that it keeps clear of the sprocket and of the housing.
const OLD_SHIFT = [OLD_STEERING.stepper[0] - STEERING.stepper[0], OLD_STEERING.stepper[1] - STEERING.stepper[1], -3];
export function stepperShift(old) {
  if (!(old > 0)) return [0, 0, 0];
  if (old >= 1) return OLD_SHIFT;
  const [a, b] = [STEERING.stepper, OLD_STEERING.stepper], polar = ([u, v]) => [Math.hypot(u, v), Math.atan2(v, u)], [ra, ta] = polar(a), [rb, tb] = polar(b);
  const t = ta + (tb - ta) * old, r = ra + (rb - ra) * old + 26 * Math.sin(Math.PI * old);
  return [r * Math.cos(t) - a[0], r * Math.sin(t) - a[1], OLD_SHIFT[2] * old];
}
// A chain that skips: `slips` counts the teeth it has jumped. The small sprocket goes on by a tooth (36 degrees) for each while the chain stands, its links
// climbing over the teeth and falling into the next gaps.
const TOOTH = 36, CLIMB = 1.15;
const climb = (slips) => { const f = slips - Math.floor(slips); return CLIMB * Math.sin(Math.PI * f) ** 2; };

// ---- the housing on the bench ----
// It is welded upside down, its base flat on the bench: turned half round about a line along the robot's side. `flip` 0 as it stands in the module, 1 so.
export const BENCH_W = 12;                                       // the bench's top, in the module's height
const FLIP_AT = [0, 0, (LEVEL.base[1] + BENCH_W) / 2];
export const flipped = (flip) => (flip > 0 ? shifted(round([1, 0, 0], 180 * flip, at(...FLIP_AT)), by(0, 0, 70 * Math.sin(Math.PI * flip))) : STILL);
// The sheet they are cut from, and the machine: the plates come up out of it to where they lie on the bench.
export const SHEET = sheetKit(LEVEL_AT_WELD(BENCH_W));
// The two sides before they stand: `stand` 0 flat beside the base, as they were cut, to 1 in its slots. They turn up about their foot, clear of the base, go in
// over it and down: the tabs at their foot into the base's slots. In the module's own frame (the housing the right way up).
const foot = { 'Housing side, motor side': { u: SIDE_A[1], way: -1, flat: 62 - 44.75 }, 'Housing side, outer': { u: SIDE_B[0], way: 1, flat: 86 - 33.35 } };
export function sideMove(name, stand) {
  const f = foot[name]; if (!f || stand >= 1) return STILL;
  const up = part01(stand, 0, 0.5), over = part01(stand, 0.42, 0.8), down = part01(stand, 0.74, 1), clear = 26 * part01(stand, 0.05, 0.5) * (1 - down);
  // (flat: turned a quarter about the top edge of its foot, so that it lies level with the base)
  return shifted(round([0, 1, 0], f.way * 90 * (1 - up), at(f.u, 0, LEVEL.base[1])), by(f.way * f.flat * (1 - over), 0, -clear - (LEVEL.base[1] - LEVEL.base[0]) * (1 - up)));
}

// ---- the rig ----
const CHAINS = { drive: DRIVE.links, steering: STEERING.links, oldSteering: OLD_STEERING.links };
const chainSpec = (kind, part) => ({ name: `Running ${kind} chain, ${part}`, group: `run_${kind}`, body: { of: `Link: ${kind} chain, ${part}` }, material: { like: `Link: ${kind} chain, ${part}` }, instances: kind === 'drive' ? DRIVE.links : STEERING.links,
  opening: true, changed: (pose) => pose.chains[kind].key,
  instancesAt(pose, out) {
    const { runs } = pose.chains[kind]; let n = 0;
    for (const { places, count, dx = 0 } of runs) { const list = places()[part === 'inner' ? 'inner' : 'outer'], first = part === 'inner' ? 0 : 1; for (let i = 0; i < list.length; i++) { if (2 * i + first >= count) break; out.set(list[i], 16 * n); out[16 * n + 12] += dx; n++; } }
    return n;
  } });
export const RUNNING = ['drive', 'steering'].flatMap((kind) => ['inner', 'outer', 'pins'].map((part) => chainSpec(kind, part)));
const RESTING = { drive_chain: 'drive', steering_chain: 'steering' };

// ---- the paint ----
// A coat drawn over each bare piece of the housing, the same surface once more in the paint's colour: it comes on from the top down behind an uneven, misty
// edge, as sprayed paint does. How it was sprayed is not recorded (schematic); the painted parts of the package take its place when it is whole.
const COAT_SHADER = Object.freeze({ key: 'aura-coat', fade: true, vertexHead: 'varying vec3 vCoat;', vertex: [['#include <begin_vertex>', '#include <begin_vertex>\n\tvCoat = position;']],
  fragmentHead: `varying vec3 vCoat;
uniform float uTourPresence;
float coatHash(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float coatNoise(vec3 p) { vec3 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
	return mix(mix(mix(coatHash(i), coatHash(i + vec3(1, 0, 0)), u.x), mix(coatHash(i + vec3(0, 1, 0)), coatHash(i + vec3(1, 1, 0)), u.x), u.y),
		mix(mix(coatHash(i + vec3(0, 0, 1)), coatHash(i + vec3(1, 0, 1)), u.x), mix(coatHash(i + vec3(0, 1, 1)), coatHash(i + vec3(1, 1, 1)), u.x), u.y), u.z); }`,
  fragment: [['#include <color_fragment>', `#include <color_fragment>
	{ vec3 p = vCoat / ${MM.toFixed(8)}; float down = (${(ORIGIN[2] / MM + 172).toFixed(2)} - p.z) / 146.0 + 0.16 * (coatNoise(p / 21.0) - 0.5) + 0.07 * (coatNoise(p / 6.0) - 0.5);
	diffuseColor.a *= smoothstep(0.0, 0.17, uTourPresence * 1.36 - 0.1 - down); }`]] });
const COATED = ['Housing side, motor side', 'Housing side, outer', 'Housing base with its ear', 'Housing cross bar', 'Housing beads, motor side', 'Housing beads, outer side', 'Housing bead along the ear', 'Housing beads, cross bar'];
const COAT_PARTS = COATED.map((name) => Object.freeze({ name: `Paint: ${name}`, group: 'paint', body: { of: `Bare: ${name}` }, shadow: false,
  material: { color: '#777e82', roughness: 0.56, metalness: 0.08, transparent: true, depthWrite: true, offset: 1, receiveShadow: true, shader: COAT_SHADER },
  place: (c, pose) => { const on = c.coat || 0; if (!(on > 0) || !(c.bare > 0)) return { visible: false }; const move = after(RIG.housing(pose), sideMove(name, c.stand ?? 1)); return { visible: true, position: move.p, quaternion: move.q, fade: { focus: [0, 0, 0], near: 1e6, far: 2e6, presence: on } }; } }));

export const RIG = Object.freeze({
  deferParts: true, precompile: true, looks: WELD_LOOKS, points: { pool: (state, pose) => poolAt(pose) || at(39.7, 0, BENCH_W + 6.35) },
  // module: 1 while the module's parts are there (all but the painted plates), plates: the painted housing and motor mount; steer, steer2: the two modules' steering
  // angle, degrees, counter-clockwise from above; wheel: how far the wheels have rolled, degrees; open: how far it is taken apart (the kit's OPENING), apart: 1, or to 2 for
  // out of the picture along the same axes; laid: how much of its two chains is on; top: the top mount lifted off; second: the other module and the deck, 0 out of the picture to 1
  // in place; deck: how far the deck is lifted off;
  // old: the stepper 0 where it stands now, 1 where it stood first; bracket, plate: each stepper mount with its sprocket, 0 gone to 1 on; idlers: 1 on; chainOld: how much of the
  // old chain is on; slips: teeth it has jumped; printed: the test fit's plates, 0 apart to 1 together (none: gone); bare: 1 the bare housing; stand, flip: on the bench.
  channels: Object.freeze(['module', 'plates', 'steer', 'steer2', 'wheel', 'open', 'apart', 'laid', 'laidSteer', 'laidDrive', 'top', 'second', 'deck', 'old', 'bracket', 'plate', 'idlers', 'chainOld', 'slips', 'printed', 'prints', 'motorIn', 'slid', 'hard', 'bare', 'stand', 'flip', 'turn', 'bar', 'seams', 'bench', 'clamped', 'tacks', 'mount', 'mountTorch', 'coat', 'laid2', ...SHEET_CHANNELS]),
  prepare(manifest) {
    if (manifest.project !== 'aura') throw new Error('AURA tour: not the AURA model.');
    const parts = new Map();
    for (const { name, group, transform = {} } of manifest.nodes) {
      const [set, own] = group.includes(':') ? group.split(':') : ['', group];
      parts.set(name, { name, group, set, own, plain: name.replace(/^[^:]+: /, ''), position: transform.position || [0, 0, 0], quaternion: transform.quaternion || [0, 0, 0, 1], scale: transform.scale || [1, 1, 1] });
    }
    for (const group of GROUPS) if (![...parts.values()].some((part) => part.group === group)) throw new Error(`AURA tour: ${group} missing.`);
    return { groups: {}, parts };
  },
  pose(state, { channels: c = {}, t = 0, still = false, channelsAt = null, assets = null } = {}) {
    const first = { steer: (c.steer || 0) * DEG, wheel: (c.wheel || 0) * DEG, slid: c.slid || 0 }, second = { steer: (c.steer2 || 0) * DEG, wheel: first.wheel };
    const there = c.module > 0, resting = !first.steer && !first.wheel && !first.slid, on = (share, count) => Math.round(clamp(share) * count);
    const pose = { channels: c, t, still, channelsAt, assets, first, second, wheel: 0, moves: new Map(), steer: first.steer, key: Object.values(c).join() };
    // the chains: the baked ones while the module stands as it is stored, links otherwise
    const runs = { drive: [], steering: [] }, baked = new Set();
    const once = (f) => { let made = null; return () => (made ||= f()); };
    const run = (kind, count, places, key, dx = 0) => { if (count > 0) runs[kind === 'oldSteering' ? 'steering' : kind].push({ count, places: once(places), dx, key: `${kind},${count},${key}` }); };
    if (there) {
      const drive = on((c.laid ?? 1) * (c.laidDrive ?? 1), CHAINS.drive), steering = on((c.laid ?? 1) * (c.laidSteer ?? 1), CHAINS.steering), old = on(c.chainOld || 0, CHAINS.oldSteering);
      if (resting && drive === CHAINS.drive) baked.add('drive'); else run('drive', drive, () => links('drive', first), `${c.steer},${c.wheel},${c.slid}`);
      if (resting && steering === CHAINS.steering) baked.add('steering'); else run('steering', steering, () => links('steering', first), `${c.steer}`);
      if (c.second > 0) for (const kind of ['drive', 'steering']) run(kind, on(c.laid2, CHAINS[kind]), () => links(kind, second, { second: true }), `2,${c.steer2},${c.wheel},${c.second}`, (1 - c.second) * AWAY_X * MM);
      if (old) { const lift = climb(c.slips || 0); run('oldSteering', old, () => links('oldSteering', first, lift > 1e-4 ? { pins: climbedPins(first.steer, lift) } : {}), `${c.steer},${lift.toFixed(4)}`); }
    }
    if (c.bare > 0) { if (weldPose(pose, RIG.housing(pose))) pose.motionKey = t.toFixed(4); if (pose.arc) pose.motionKey = t.toFixed(4); }
    pose.baked = baked;
    pose.chains = Object.fromEntries(Object.entries(runs).map(([kind, list]) => [kind, { runs: list, key: list.map(({ key }) => key).join('|') }]));
    return pose;
  },
  // The move that a group makes from where it is stored; kept for the pose, since many parts share it.
  move(pose, group, second) {
    const key = second ? `2:${group}` : group; let move = pose.moves.get(key);
    if (!move) {
      const c = pose.channels, m = place(group, second ? pose.second : pose.first, { second }); move = moveOf(m);
      if (!second && c.open > 0) { const way = openingAt(group, c.open), long = Math.hypot(...way), k = long && ((c.apart || 1) - 1) * FURTHER / long; move = shifted(move, by(...(ON_WHEEL.has(group) ? add(way, [0, 0, -k * long]) : way.map((v) => v * (1 + k))))); }
      if (!second && c.top > 0 && group === 'top_mount') move = shifted(move, by(0, 0, 130 * c.top));
      if (!second && c.motorIn < 1 && WITH_MOTOR.has(group)) move = shifted(move, by(-MOTOR_AWAY * (1 - c.motorIn), 0, 0));
      if (second) move = shifted(move, [(1 - c.second) * AWAY_X * MM, 0, 0]);
      pose.moves.set(key, move);
    }
    return move;
  },
  posed(state, pose, name) {
    const part = state.parts.get(name), c = pose.channels; if (!part) return null;
    const { set, own } = part, put = (move) => ({ position: add(turned(move.q, part.position), move.p), quaternion: times(move.q, part.quaternion), visible: true });
    if (set === '') {
      if (RESTING[own]) return pose.baked.has(RESTING[own]) ? { position: part.position, quaternion: part.quaternion, visible: true } : NOWHERE;
      // (what sits in the housing itself comes first when the module goes together: `hard`)
      if (HARDWARE[name] && (c.hard < 1 || own === 'housing')) { const h = c.hard ?? 1; return c.plates > 0 && h > 0.001 ? put(shifted(RIG.move(pose, own), by(...HARDWARE[name].map((v) => v * (1 - h))))) : NOWHERE; }
      if (PLATES.includes(own)) return c.plates > 0 && (own === 'housing' || c.module > 0) ? put(RIG.move(pose, own)) : NOWHERE;
      if (!(c.module > 0) || (own === 'top_mount' && c.top >= 0.999)) return NOWHERE;
      if (own === 'stepper' || own === 'stepper_sprocket') {
        const away = own === 'stepper_sprocket' ? name !== 'Stepper shaft' : BRACKET.has(name), on = away ? c.bracket ?? 1 : 1;
        if (away && on < 0.001) return NOWHERE;
        // (the shaft turns with whichever sprocket is on it)
        const turn = !away && own === 'stepper_sprocket' && c.plate > 0.5 ? shifted(after(RIG.oldTurn(pose), shifted(STILL, by(...OLD_SHIFT))), by(...OLD_SHIFT.map((v) => -v))) : RIG.move(pose, own);
        return put(shifted(turn, by(...add(stepperShift(c.old || 0), [0, 0, away ? 120 * (1 - on) : 0]))));
      }
      if (own === 'idlers') { const on = c.idlers ?? 1; return on < 0.001 ? NOWHERE : put(shifted(RIG.move(pose, own), by(0, 0, 120 * (1 - on)))); }
      return put(RIG.move(pose, own));
    }
    if (set === 'second') return c.second > 0 ? put(RIG.move(pose, own, true)) : NOWHERE;
    if (set === 'deck') return c.second > 0 && c.deck < 0.999 ? put(shifted(STILL, [(1 - c.second) * AWAY_X * MM, 0, 260 * (c.deck || 0) * MM])) : NOWHERE;
    if (set === 'old') { const on = c.plate || 0; if (!(c.module > 0) || on < 0.001) return NOWHERE;
      const back = add(stepperShift(c.old || 0), OLD_SHIFT.map((v) => -v)); return put(shifted(own === 'stepper_sprocket' ? RIG.oldTurn(pose) : STILL, by(...add(back, [0, 0, 120 * (1 - on)])))); }
    if (set === 'printed') return c.prints > 0 ? put(shifted(STILL, by(...printApart(part.plain, own, c.printed || 0, c.motorIn)))) : NOWHERE;
    if (set === 'bare') {
      if (!(c.bare > 0) || own !== 'housing' || c.blanks >= 1) return NOWHERE;
      // (the beads: the one along the ear is laid in the picture, and the stored one takes its place under the paint)
      if (/bead/.test(name)) return (/along the ear/.test(name) ? c.seams > 1.5 : c.seams > 0.001) ? put(RIG.housing(pose)) : NOWHERE;
      return put(after(RIG.housing(pose), part.plain === 'Housing cross bar' ? shifted(STILL, by(0, -190 * (1 - c.bar), 0)) : sideMove(part.plain, c.stand ?? 1)));
    }
    return NOWHERE;
  },
  // The old small sprocket, about its own shaft, with the teeth the chain has jumped.
  oldTurn: (pose) => { const m = moveOf(place('old:stepper_sprocket', pose.first)), slips = pose.channels.slips || 0; return slips ? after(round([0, 0, 1], TOOTH * slips, at(...OLD_STEERING.stepper, 0)), m) : m; },
  // The housing in the making scenes: on the bench, or turning by itself.
  housing: ({ channels: c }) => (c.turn ? after(round([0, 0, 1], c.turn, at(0, 0, 0)), flipped(c.flip || 0)) : flipped(c.flip || 0)),
  transform(state, pose, part) {
    if (SHEET.has(part.name)) return SHEET.place(part.name, pose) || NOWHERE;
    if (part.spec) {
      if (part.group === 'run_drive' || part.group === 'run_steering') return { position: [0, 0, 0], quaternion: [0, 0, 0, 1], visible: pose.chains[part.group.slice(4)].runs.length > 0 };
      const placed = part.spec.place(pose.channels, pose);
      return placed.visible ? { position: [0, 0, 0], quaternion: [0, 0, 0, 1], ...(part.spec.carried ? carriedTo(pose, placed) : placed) } : NOWHERE;
    }
    return RIG.posed(state, pose, part.name) || NOWHERE;
  },
  carry(state, pose, group, point, name) {
    const part = state.parts.get(name); if (!part) return point;
    const { position, quaternion, visible } = RIG.posed(state, pose, name);
    return visible === false && !(position[0] || position[1] || position[2]) ? add(turned(part.quaternion, point.map((v, k) => v * part.scale[k])), part.position) : add(turned(quaternion, point.map((v, k) => v * part.scale[k])), position);
  },
  procedural: Object.freeze([...RUNNING, ...WELD_PARTS, ...COAT_PARTS, ...SHEET.parts]),
});
// How much further out of the opened module its parts start when it is put together, mm (`apart` 2), along the same axes.
const FURTHER = 150;
// The second module and the deck come in from this far beside their place, mm.
const AWAY_X = 150;
// The motor with its printed mount comes from this far inboard, mm.
const MOTOR_AWAY = 170;
// The printed plates come on along their own axes, one after another: from how far, mm, and over which part of `printed`. The mount comes with the motor.
const PRINT_FROM = Object.freeze({ 'Housing side, motor side': [[-75, 0, 0], 0, 0.62], 'Housing side, outer': [[120, 0, 0], 0, 0.62], 'Housing base with its ear': [[0, 0, 110], 0.3, 0.86], 'Housing cross bar': [[0, -90, 0], 0.4, 1] });
const printApart = (plain, own, on, motorIn) => { if (own === 'motor_mount') return [-MOTOR_AWAY * (1 - motorIn), 0, 0]; const [from, a, b] = PRINT_FROM[plain], away = 1 - part01(on, a, b); return from.map((v) => v * away); };

// ---- The tour. Times are seconds from each beat's start. ----
const text = (value, source) => Object.freeze({ text: value, source });
// A view from az degrees round the module (0 from the inboard side, -90 from behind the robot, 180 from outboard) and el degrees up.
export const view = (az, el) => ({ dir: [Math.cos(az * DEG) * Math.cos(el * DEG), Math.sin(az * DEG) * Math.cos(el * DEG), Math.sin(el * DEG)] });
// Every channel keeps its last value to the end of its beat (between two beats' keys the engine goes on from one to the other).
const kept = (duration, channels) => Object.fromEntries(Object.entries(channels).map(([name, keys]) => [name, keys.at(-1)[0] < duration - 0.001 ? [...keys, [duration - 0.0005, keys.at(-1)[1]]] : keys]));
const HOME = Object.freeze({ module: [[0, 1]], plates: [[0, 1]], steer: [[0, 0]], steer2: [[0, 0]], wheel: [[0, 0]], open: [[0, 0]], apart: [[0, 1]], laid: [[0, 1]], laidSteer: [[0, 1]], laidDrive: [[0, 1]], top: [[0, 0]], second: [[0, 0]], deck: [[0, 0]], old: [[0, 0]],
  bracket: [[0, 1]], plate: [[0, 0]], idlers: [[0, 1]], chainOld: [[0, 0]], slips: [[0, 0]], printed: [[0, 0]], prints: [[0, 0]], motorIn: [[0, 1]], slid: [[0, 0]], hard: [[0, 1]], bare: [[0, 0]], stand: [[0, 1]], flip: [[0, 0]], turn: [[0, 0]], bar: [[0, 1]], seams: [[0, 0]], bench: [[0, 0]], clamped: [[0, 0]], tacks: [[0, 0]],
  mount: [[0, 0]], mountTorch: [[0, 0]], coat: [[0, 0]], laid2: [[0, 0]], cut: [[0, 0]], bed: [[0, 0]], bridge: [[0, 0]], head: [[0, 0]], near: [[0, 0]], rest: [[0, 0]], blanks: [[0, 0]] });
const channels = (duration, own) => kept(duration, { ...HOME, ...own });
const light = kept;
const PAGE_LIGHT = Object.freeze({ softbox: [[0, 0]], sheen: [[0, 0]], roll: [[0, 0]], environment: [[0, 1]], key: [[0, 1]], fill: [[0, 1]], sky: [[0, 1]] });
const SHOP_LIGHT = Object.freeze({ softbox: [[0, 1]], sheen: [[0, 0]], roll: [[0, 0]], environment: [[0, 1.1]], key: [[0, 1]], fill: [[0, 1]], sky: [[0, 1]] });
const mm = (...values) => values.map((n) => n * MM);
// Named for the see-through fades, which go by name.
const MOTOR_SIDE = ['Slotted motor plate', 'Motor mount side plate', 'Motor mount gusset', 'Motor mount beads', 'Mount bolts', 'Motor can', 'Motor end cap', 'Gear case', 'Gear case screws', 'Motor foot', 'Slot bolt nuts', 'Motor shaft', '9-tooth motor sprocket', 'Slot bolts'];
const ENCODER = ['Printed sleeve', 'Sleeve screw', 'Flange coupling', 'Flange coupling screws', 'Encoder shaft', 'Encoder body', 'Encoder face', 'Encoder face, hole floors', 'Encoder cradle', 'Cradle screws'];
const STEEL = ['Housing side, motor side', 'Housing side, outer', 'Housing base with its ear', 'Housing cross bar', 'Housing beads, motor side', 'Housing beads, outer side', 'Housing beads, cross bar', 'Base screws', 'Mount bolt nuts', 'Slotted motor plate', 'Motor mount side plate', 'Motor mount gusset', 'Motor mount beads', 'Mount bolts'];
const TOP_AND_STEPPER = ['80-tooth steering sprocket', 'Lower spacer', 'Turntable screw nuts', 'Upper spacer', 'Turntable screws', 'Turntable bearing, outer ring', 'Turntable bearing, inner ring', 'Top mount', 'Stepper laminations', 'Stepper end plates', 'Stepper cover', 'Stepper cover screws', 'Stepper cover screw recesses', 'Stepper screws', 'Blue stepper bracket', 'Bracket inserts', 'Stepper shaft', '18-tooth stepper sprocket', 'Idler rollers', 'Idler bearing races', 'Idler bearing seals', 'Near idler post', 'Far idler spacer', 'Far idler foot'];
const DECK = ['Deck staves', 'Top mount screws', 'Bracket screws', 'Idler screws', 'Idler screw recesses', 'Second module: Bracket screws'];
const PRINTED = ['Housing side, motor side', 'Housing side, outer', 'Housing base with its ear', 'Housing cross bar', 'Slotted motor plate', 'Motor mount side plate', 'Motor mount gusset'].map((name) => `Printed: ${name}`);
// Everything but the first module: what the deck beat brings in.
const FIRST_MODULE = [...GROUPS, 'drive_chain', 'steering_chain'], NEVER = [100, 101], BEFORE = [-0.2, -0.1];
const WHOLE = GROUPS, BOTH = [...GROUPS, ...GROUPS.map((group) => `second:${group}`), 'deck:deck'];
// How fast the wheel rolls in the pictures of the drive, degrees a second.
const ROLL = 46;

const RESULT = {
  id: 'result', eyebrow: 'Result',
  title: text('300 lb carried in testing, against a 200 lb initial payload target.', 'caseStudyData.aura.summary[1][1]'),
  line: text('The two front modules combine traction and steering.', 'caseStudyData.aura.chapters[0].note'),
  leader: null, duration: 10.5, travel: [0.2, 2.2], caption: [1.6, 9.0], hold: 5.0,
  camera: { early: true, ...view(-112, 13), fit: WHOLE, at: [5], margin: 1.04, lens: 14,
    path: [
      { t: 0.2, ...view(-140, 20), at: [0], margin: 1.16, lens: 0 },
      { t: 2.6, ...view(-120, 15), at: [3.0], margin: 1.06, lens: 12 },
      { t: 4.2, ...view(-112, 13), at: [5] },
      { t: 6.2, ...view(-104, 12), at: [5] },
      { t: 7.4, ...view(-108, 13), at: [6.6, 7.4], margin: 1.06 },
      { t: 8.3, ...view(-111, 14), at: [7.8, 8.3], margin: 1.08 },
      { t: 9.2, ...view(-115, 15), at: [9.1], margin: 1.12 },
      { t: 10.5, ...view(-104, 13), at: [10.4], margin: 1.3 },
    ] },
  light: light(10.5, { ...PAGE_LIGHT, softbox: [[0.35, 0], [1.8, 0.85]], environment: [[0.35, 1], [1.8, 1.04]] }),
  pose: [], lines: [],
  channels: channels(10.5, { laid: [[0, 1], [0.3, 1], [0.95, 0, 'steady'], [8.9, 0], [9.75, 1, 'steady']], open: [[0, 0], [0.75, 0], [4.1, 1, 'steady'], [6.0, 1], [9.0, 0, 'steady']] }),
};

const WHEELS = {
  id: 'two-wheels', eyebrow: 'Two wheels',
  title: text('Ackermann steering', 'projectData.aura.tools[1]'),
  line: text('The two front wheels steer independently to approach Ackermann behavior, reducing wheel scrub when turning under load.', 'projectData.aura.details[1].points[0]'),
  leader: null, duration: 8.5, travel: [0, 0.001], caption: [1.7, 7.7], hold: 4.4,
  // (a narrow stage sees the two modules one behind the other's shoulder, larger than side by side)
  camera: { ...view(-99, 40), lens: 14, fit: BOTH, at: [3.8, 6.2], margin: 1.04, phone: { ...view(-139, 40) },
    path: [
      { t: 0.001, ...view(-104, 13), fit: WHOLE, at: [0], margin: 1.3, phone: { ...view(-104, 13) } },
      { t: 1.4, ...view(-102, 15), at: [1.9], phone: { ...view(-134, 24) } },
      { t: 3.3, ...view(-99, 38), phone: { ...view(-141, 38) } },
      { t: 6.9, ...view(-95, 42), phone: { ...view(-137, 42) } },
      { t: 8.5, ...view(-128, 13), fit: WHOLE, at: [8.4], margin: 1.2, phone: { ...view(-128, 13) } },
    ] },
  light: light(8.5, { ...PAGE_LIGHT, softbox: [[0, 0.85]], environment: [[0, 1.04]] }),
  pose: [], lines: [], // (the deck and the second module come up out of the white beside the first, and go back into it; the deck, once it lies on both, turns pale; it is gone before the module under it goes: what is over a fading part hides it)
  clear: [{ except: FIRST_MODULE, out: BEFORE, in: [1.05, 1.8], front: true }, { except: [...FIRST_MODULE, 'deck:deck'], out: [6.6, 7.25], in: NEVER, front: true }, { parts: DECK, out: [5.9, 6.5], in: NEVER, front: true }, { parts: ['Deck staves'], out: [2.3, 3.2], in: NEVER, floor: 0.13, front: true }, { parts: DECK.slice(1), out: [2.3, 3.0], in: NEVER, front: true }],
  // (left first, then right: the wheel on the inside of the turn the further round; neither past its limit, tools/aura-20261223/README.md)
  channels: channels(8.5, { second: [[0, 0], [0.7, 0], [0.7001, 0.0001], [1.7, 1, 'stop'], [6.6, 1], [7.3, 0.0001, 'start'], [7.31, 0]], laid2: [[0, 0], [1.6, 0], [2.1, 1, 'steady'], [6.1, 1], [6.5, 0, 'steady']], deck: [[0, 0.18], [1.65, 0.18], [2.2, 0], [6.4, 0], [7.0, 0.18]],   // (over everything, and down onto its brackets)
    steer: [[0, 0], [2.6, 0], [3.9, 33], [4.4, 33], [6.2, -16], [6.6, -16], [7.6, 0]], steer2: [[0, 0], [2.6, 0], [3.9, 25], [4.4, 25], [6.2, -21], [6.6, -21], [7.6, 0]],
    wheel: [[0, 0], [2.0, 0], [3.0, 23, 'start'], [6.9, 23 + 3.9 * ROLL, 'steady'], [8.4995, 23 + 5.5 * ROLL, 'steady']] }),
};
const ROLLED = 23 + 5.5 * ROLL;

const NEAR_SIDE = ['Housing side, outer', 'Housing beads, outer side', 'Tyre', 'Dish hub', 'Hub bearing shields', 'Wheel studs', 'Wheel nuts', 'Axle bearing, outer', 'Axle bearing seal, outer', 'Axle collar', 'Collar set screw', 'Hub disc', 'Hub set screw', 'Sprocket spacer'];
// The middle of each sprocket's face to the outside, mm (across, forward, up).
const MOTOR_SPROCKET = [-30.4, -131, 112.5], WHEEL_SPROCKET = [-36.9, 0, 76.2];
const DRIVE_BEAT = {
  id: 'drive', eyebrow: 'Drive',
  title: text('Drive and load path', 'projectData.aura.details[2].title'),
  line: text('Packaged MY1016Z 24 V DC motors with a 9:16 sprocket ratio for loaded traction and acceleration.', 'projectData.aura.highlights[3]'),
  leader: null, duration: 9, travel: [0, 0.001], caption: [1.6, 8.2], hold: 4.6,
  camera: { ...view(-170, 7), lens: 14, fit: [], aim: at(-38, -78, 84), span: mm(400, 262), phoneSpan: mm(400, 300), margin: 1,
    path: [
      { t: 0.001, ...view(-128, 13), fit: WHOLE, at: [0.1], margin: 1.2 },
      { t: 2.0, ...view(-168, 8) },
      { t: 7.2, ...view(-179, 6) },
      { t: 9, ...view(-132, 34), fit: WHOLE, at: [8.9], margin: 1.12 },
    ] },
  light: light(9, { ...PAGE_LIGHT, softbox: [[0, 0.85]], environment: [[0, 1.04]] }),
  // (a mark on each sprocket, from its middle to a tooth: the small one gets round 16 times while the large one does 9)
  overlays: [['9-tooth motor sprocket', MOTOR_SPROCKET, 5, 18.6], ['16-tooth wheel sprocket', WHEEL_SPROCKET, 10, 32.5]].map(([on, [u, v, w], from, to]) => ({ kind: 'mark', type: 'path', on, points: [at(u, v, w + from), at(u, v, w + to)], tone: 'ink', weight: 2.2, draw: [2.1, 2.5], out: [6.9, 7.3] })),
  pose: [], lines: [], clear: [{ parts: NEAR_SIDE, out: [0.9, 1.9], in: [7.4, 8.4], floor: 0.1, front: true }],
  channels: channels(9, { wheel: [[0, ROLLED], [7.6, ROLLED + 7.6 * ROLL, 'steady'], [8.6, ROLLED + 8.1 * ROLL, 'stop']] }),
};
const DRIVEN = ROLLED + 8.1 * ROLL;

const STEERING_SET = ['steering_sprocket', 'turntable', 'stepper', 'stepper_sprocket', 'idlers', 'housing', 'old:stepper', 'old:stepper_sprocket'];
const ABOVE = { lens: 14, fit: WHOLE, margin: 1.05 };
const STEERING_BEAT = {
  id: 'steering', eyebrow: 'Steering',
  title: text('Steering geometry and actuation', 'projectData.aura.details[1].title'),
  line: text('Each NEMA 23 stepper drives an 18:80 sprocket reduction, trading steering speed for torque under load.', 'projectData.aura.details[1].points[1]'),
  leader: null, duration: 9, travel: [0, 0.001], caption: [1.6, 8.3], hold: 4.4,
  camera: { ...view(-104, 58), ...ABOVE, at: [2.0, 3.8, 7.0],
    path: [
      { t: 0.001, ...view(-132, 34), at: [0.1], margin: 1.12 },
      { t: 2.0, ...view(-108, 57) },
      { t: 7.6, ...view(-98, 60) },
      { t: 9, ...view(-94, 63), at: [8.9] },
    ] },
  light: light(9, { ...PAGE_LIGHT, softbox: [[0, 0.85]], environment: [[0, 1.04]] }),
  pose: [], lines: [], clear: [{ parts: ['Turntable bearing, inner ring', 'Top mount'], out: [0.7, 1.5], in: NEVER, front: true }],
  channels: channels(9, { wheel: [[0, DRIVEN]], top: [[0, 0], [0.4, 0], [1.6, 1]], steer: [[0, 0], [1.7, 0], [3.9, -40], [4.3, -40], [7.6, 34], [8.0, 34], [8.9, 22]] }),
};

const ITERATION = {
  id: 'iteration', eyebrow: 'Iteration',
  title: text('Chain skipping shaped the steering drive.', 'caseStudySupplements.aura.sections[5].items[2].value'), phoneTitle: text('Chain skipping', 'caseStudySupplements.aura.sections[1].items[1].value'),
  line: text('With the large difference in sprocket sizes and the short center distance the chain skipped.', 'caseStudySupplements.aura.sections[5].items[2].value'),
  leader: null, duration: 12, travel: [0, 0.001], caption: [1.2, 5.8], captionAgain: [6.3, 11.7], hold: 4.0,
  then: { line: text('Redesigning the mount for an 18-tooth driving sprocket set farther away gave enough sprocket spacing to tension the chain and reduced skipping; the final steering reduction is 18:80.', 'caseStudySupplements.aura.sections[5].items[2].value'),
    phoneLine: text('An 18-tooth driving sprocket set farther away gave enough sprocket spacing to tension the chain and reduced skipping', 'caseStudySupplements.aura.sections[5].items[2].value') },
  camera: { ...view(-92, 62), lens: 14, fit: STEERING_SET, margin: 1.04, at: [1.15, 2.6, 7.1, 10.5],
    path: [
      { t: 0.001, ...view(-94, 63), ...ABOVE, at: [0] },
      { t: 0.5, ...view(-93, 63), ...ABOVE, at: [0.45] },
      { t: 0.95, ...view(-91, 64), at: [0.7, 0.95, 1.1, 1.3, 1.5, 1.8] },
      { t: 1.6, ...view(-90, 64), at: [1.2, 1.5, 1.8] },
      { t: 2.4, ...view(-88, 64), at: [2.6, 5.4] },
      { t: 5.9, ...view(-91, 62), at: [2.6, 5.4] },
      { t: 6.8, ...view(-92, 61), at: [6.6, 7.0, 7.2, 7.4, 7.9], margin: 1.07 },
      { t: 8.2, ...view(-94, 60), at: [7.3, 7.6, 8.0, 8.2, 8.6], margin: 1.07 },
      { t: 9.6, ...view(-96, 58), at: [10.5, 11.8] },
      { t: 12, ...view(-100, 56), at: [11.999] },
    ] },
  light: light(12, { ...PAGE_LIGHT, softbox: [[0, 0.85]], environment: [[0, 1.04]] }),
  pose: [], lines: [], clear: [{ parts: [...MOTOR_SIDE, ...ENCODER], out: [0.1, 0.9], in: NEVER, front: true }],
  channels: channels(12, { wheel: [[0, DRIVEN]], top: [[0, 1]],
    laidDrive: [[0, 1], [0.05, 1], [0.6, 0, 'steady']], laidSteer: [[0, 1], [0.05, 1], [0.6, 0, 'steady'], [8.6, 0], [9.6, 1, 'steady']], idlers: [[0, 1], [0.4, 1], [1.1, 0], [7.9, 0], [8.7, 1]], bracket: [[0, 1], [0.5, 1], [1.2, 0], [7.0, 0], [7.8, 1]],
    plate: [[0, 0], [1.25, 0], [1.75, 1], [6.3, 1], [7.0, 0]], old: [[0, 0], [0.5, 0], [1.7, 1], [6.3, 1], [8.0, 0]], chainOld: [[0, 0], [1.75, 0], [2.3, 1, 'steady'], [5.7, 1], [6.2, 0, 'steady']],
    steer: [[0, 22], [0.7, 22], [1.6, 0], [2.2, 0], [2.7, 6], [3.0, 3.5], [3.6, 10], [3.9, 7], [4.5, 14], [4.8, 11], [5.4, 14], [9.7, 14], [11.8, -14]],
    slips: [[0, 0], [2.6, 0], [3.0, 1], [3.5, 1], [3.9, 2], [4.4, 2], [4.8, 3]] }),
};

const STEPS = {
  id: 'step-setting', eyebrow: 'Step setting',
  title: text('Steering engagement', 'caseStudyData.aura.engineering.checks[1][0]'),
  line: text('Moving motors inward improved spacing; changing 200 to 1600 steps reduced skipping but slowed steering.', 'caseStudyData.aura.engineering.checks[1][2]'),
  evidence: text('Observed tradeoff', 'caseStudyData.aura.engineering.checks[1][3]'),
  leader: null, duration: 7, travel: [0, 0.001], caption: [0.9, 6.3], hold: 3.2,
  camera: { ...view(-108, 44), ...ABOVE, at: [1.7, 2.4, 6.0], phoneMargin: 1.1,
    path: [
      { t: 0.001, ...view(-100, 56), fit: STEERING_SET, margin: 1.04, phoneMargin: 1.04, at: [0] },
      { t: 0.9, ...view(-105, 49), at: [0.9, 1.7], margin: 1.08 },
      { t: 1.9, ...view(-108, 46) },
      { t: 5.8, ...view(-112, 42) },
      { t: 7, ...view(-110, 24), at: [6.9], margin: 1.1 },
    ] },
  light: light(7, { ...PAGE_LIGHT, softbox: [[0, 0.85]], environment: [[0, 1.04]] }),
  pose: [], lines: [], clear: [{ parts: ['Turntable bearing, inner ring', 'Top mount'], out: BEFORE, in: [6.0, 6.8], front: true }, { parts: [...MOTOR_SIDE, ...ENCODER], out: BEFORE, in: [0.75, 1.4], front: true }],
  // (the same 28 degrees twice: in 0.45 s, and back eight times slower)
  channels: channels(7, { wheel: [[0, DRIVEN]], top: [[0, 1], [5.8, 1], [6.8, 0]], laidDrive: [[0, 0], [1.1, 0], [1.7, 1, 'steady']], steer: [[0, -14], [1.8, -14], [2.25, 14], [2.6, 14], [6.2, -14, 'steady'], [6.25, -14], [6.95, 0]] }),
};

const RUNS = ['axle', 'drive_sprocket', 'wheel', 'drive_motor', 'printed:housing', 'printed:motor_mount'];
// The module without its steering.
const LOWER = ['housing', 'axle', 'axle_bearings', 'drive_sprocket', 'wheel', 'encoder', 'motor_mount', 'drive_motor'];
const GAP = {
  id: 'clearance', eyebrow: 'Clearance',
  title: text('Mechanical clearance', 'caseStudyData.aura.engineering.checks[2][0]'),
  line: text('After testing several sprocket spacers, the thinnest one that cleared was kept, and shorter bolts were used to mount the drivetrain, freeing space for the rotating parts.', 'caseStudySupplements.aura.sections[5].items[3].value'),
  phoneLine: text('After testing several sprocket spacers, the thinnest one that cleared was kept', 'caseStudySupplements.aura.sections[5].items[3].value'),
  leader: null, duration: 8, travel: [0, 0.001], caption: [1.6, 7.1], hold: 4.4,
  camera: { ...view(-84, 0), lens: 16, fit: [], aim: at(-60, -20, 84), span: mm(300, 192), phoneSpan: mm(248, 261), margin: 1, phone: { aim: at(-34, -20, 84) },
    path: [
      { t: 0.001, ...view(-110, 24), fit: WHOLE, at: [0], margin: 1.1 },
      { t: 1.1, ...view(-101, 12), fit: LOWER, at: [1.1], margin: 1.24 },
      { t: 2.3, ...view(-90, 2) },
      { t: 6.4, ...view(-83, -3) },
      { t: 7.3, ...view(-104, 8), fit: LOWER, at: [7.3], margin: 1.24 },
      { t: 8, ...view(-120, 16), fit: LOWER, at: [7.9], margin: 1.12 },
    ] },
  light: light(8, { ...PAGE_LIGHT, softbox: [[0, 0.85]], environment: [[0, 1.04]] }),
  // (the gap between the running chain and the plate, marked under the two of them; how wide it is, is not said)
  overlays: [{ kind: 'mark', type: 'length', from: at(-42.6, 0, 37), to: at(-44.8, 0, 37), off: [0, 0, -20 * MM], draw: [2.4, 3.3], out: [6.1, 6.6] }],
  pose: [], lines: [], // (what stands before the gap turns pale; what is over it goes until the module is whole again)
  clear: [{ parts: ['Housing cross bar', 'Housing beads, cross bar', ...MOTOR_SIDE], out: [1.0, 1.9], in: [6.9, 7.7], floor: 0.1, front: true }, { parts: TOP_AND_STEPPER, out: [0.5, 1.2], in: NEVER, front: true }],
  channels: channels(8, { laidSteer: [[0, 1], [0.15, 1], [0.8, 0, 'steady']], wheel: [[0, DRIVEN], [1.0, DRIVEN], [2.0, DRIVEN + ROLL / 2, 'start'], [6.4, DRIVEN + 4.9 * ROLL, 'steady'], [7.4, DRIVEN + 5.4 * ROLL, 'stop']] }),
};
const CLEARED = DRIVEN + 5.4 * ROLL;

const RUNNING_GEAR = ['Axle', 'Axle bearing, motor side', 'Axle bearing seal, motor side', 'Axle bearing, outer', 'Axle bearing seal, outer', 'Axle collar', 'Collar set screw', '16-tooth wheel sprocket', 'Sprocket spacer', 'Sprocket bolts', 'Hub disc', 'Hub set screw', 'Tyre', 'Dish hub', 'Hub bearing shields', 'Wheel studs', 'Wheel nuts'];
const MOTOR_GEAR = ['Motor can', 'Motor end cap', 'Gear case', 'Gear case screws', 'Motor foot', 'Slot bolt nuts', 'Motor shaft', '9-tooth motor sprocket', 'Slot bolts'];
const FIT = {
  id: 'test-fit', eyebrow: 'Test fit',
  title: text('Build iteration', 'caseStudyData.aura.engineering.checks[2][3]'),
  line: text('Before the steel parts were waterjet-cut and welded, the drivetrain was built as a 3D-printed subassembly to test the fit', 'caseStudySupplements.aura.sections[5].items[3].value'),
  leader: null, duration: 7.5, travel: [0, 0.001], caption: [1.1, 6.9], hold: 4.0,
  camera: { ...view(-134, 20), lens: 14, fit: RUNS, at: [3.4], margin: 1.12,
    path: [
      { t: 0.001, ...view(-120, 16), fit: LOWER, at: [0], margin: 1.12 },
      { t: 0.8, ...view(-126, 18), at: [0.9, 1.1, 1.3, 1.6], margin: 1.1 },
      { t: 1.7, ...view(-130, 19), at: [1.3, 1.6], margin: 1.08 },
      { t: 3.0, ...view(-134, 20) },
      { t: 7.5, ...view(-142, 22) },
    ] },
  light: light(7.5, { ...PAGE_LIGHT, softbox: [[0, 0.85]], environment: [[0, 1.04]] }),
  pose: [], lines: [], clear: [{ parts: TOP_AND_STEPPER, out: BEFORE, in: NEVER }, { parts: [...STEEL, ...ENCODER], out: [0.0, 0.65], in: NEVER, front: true }, { parts: PRINTED, out: BEFORE, in: [0.7, 1.4], front: true },
    { parts: [...RUNNING_GEAR, ...MOTOR_GEAR, ...PRINTED], out: [6.7, 7.48], in: NEVER, front: true },   // (all of it as one body)
    { parts: ['Axle bearing, motor side', 'Axle bearing seal, motor side', 'Axle bearing, outer', 'Axle bearing seal, outer'], out: [0, 0.6], in: [1.9, 2.4], front: true }],   // (they sit in the plates)
  // (the chain goes on slack; the motor slides back in its slots and tightens it)
  channels: channels(7.5, { wheel: [[0, CLEARED], [3.8, CLEARED], [4.3, CLEARED + 30, 'start'], [5.3, CLEARED + 170, 'steady'], [5.8, CLEARED + 200, 'stop']], laidSteer: [[0, 0]], laidDrive: [[0, 1], [0.3, 0, 'steady'], [2.6, 0], [3.2, 1, 'steady'], [5.9, 1], [6.4, 0, 'steady']],
    prints: [[0, 0], [0.69, 0], [0.6901, 1]], printed: [[0, 0], [0.75, 0], [2.1, 1]], motorIn: [[0, 1], [0.2, 1], [1.1, 0], [1.5, 0], [2.7, 1]], slid: [[0, 0], [1.4, 0], [1.45, 2.4], [3.2, 2.4], [3.75, 0]], plates: [[0, 1], [0.7, 1], [0.7001, 0]] }),
};

// ---- Fabrication ----
const on = (x, y, z) => SHEET.kit.point([x, y, z]);
const JET = {
  id: 'waterjet', eyebrow: 'Waterjet',
  title: text('Cutting', 'caseStudySupplements.aura.sections[4].items[0].label'),
  line: text('The wheel housings and motor mounts were cut from 0.25 in A36 plate on a waterjet.', 'caseStudySupplements.aura.sections[4].items[0].value'),
  leader: null, duration: JET_LONG, travel: [0, 0.001], caption: [2.6, 9.1], hold: 4.4,
  // The machine whole for a second and a half, its head coming down; in to the first plate, cut round while the machine goes but for its head; the other two;
  // up with all three, and to where the weld beat begins, the sheet and the machine gone.
  camera: { ...view(166, 42), lens: 17, fit: [], aim: on(-20, -120, 0), span: mm(330, 230), margin: 1,
    path: [
      { t: 0.001, ...view(157, 18), aim: on(-40, -60, 235), span: mm(3000, 2840), phoneSpan: mm(2900, 3000), lens: 28 },
      { t: 1.4, ...view(160, 19), aim: on(-40, -60, 235), span: mm(2900, 2780), phoneSpan: mm(2800, 2900), lens: 28 },
      { t: 3.05, ...view(165, 42), aim: on(-20, -120, 0), span: mm(330, 230), phoneSpan: mm(230, 270) },
      { t: 5.4, ...view(168, 44), aim: on(-20, -120, 0), span: mm(320, 224), phoneSpan: mm(224, 262) },
      { t: 6.6, ...view(169, 47), aim: on(-16, 0, 0), span: mm(480, 420), phoneSpan: mm(300, 440) },
      { t: 8.5, ...view(170, 47), aim: on(-16, 0, 0), span: mm(470, 412), phoneSpan: mm(296, 432) },
      { t: 10.4, ...view(166, 38), fit: ['bare:housing'], at: [11.9], margin: 1.22, aim: null },
    ] },
  light: light(JET_LONG, SHOP_LIGHT), pose: [], lines: [], overlays: [{ kind: 'edge', foot: true, draw: [1.6, 2.0], out: [10.1, 10.5] }], clear: [{ parts: ['Bare: Housing cross bar'], out: BEFORE, in: NEVER }],
  channels: channels(JET_LONG, { module: [[0, 0]], plates: [[0, 0]], bare: [[0, 1]], stand: [[0, 0]], flip: [[0, 1]], bar: [[0, 0.75]], cut: [[0, 0], [JET_LONG, JET_LONG, 'steady']], bed: [[0, 0], [0.45, 1], [9.2, 1], [10.2, 0]], bridge: [[0, 0], [0.45, 1], [1.5, 1], [2.1, 0]], head: [[0, 0], [0.45, 1], [9.0, 1], [9.5, 0]],
    near: [[0, 0], [1.4, 0], [2.6, 1], [5.5, 1], [6.6, 2]], rest: [[0, 0], [0.45, 1], [9.2, 1], [9.75, 0]], blanks: [[0, 1], [10.5, 1], [11.5, 0]], mount: [[0, 0], [10.4, 0], [10.4001, 1]] }),
};
// The housing lies upside down on the table for its seams: the corner that is welded faces up and out. The turn that rights it goes on through the paint.
const WELD = {
  id: 'weld', eyebrow: 'TIG weld',
  title: text('Welding', 'caseStudySupplements.aura.sections[4].items[1].label'),
  line: text('Tabs locate the housing plates; short TIG beads join them along the tabs.', 'caseStudySupplements.aura.sections[4].items[1].value'),
  leader: null, duration: 11, travel: [0, 0.001], caption: [1.2, 7.9], hold: 5.6,
  // (the seam stands to the right in the picture, so that the long arm of the plate ends before the words)
  camera: { ...view(173, 36), lens: 18, fit: [], aim: at(37, 42, 34), span: mm(150, 98), margin: 1, phone: { aim: at(37, 1, 34), span: mm(124, 138) },
    path: [
      { t: 0.001, ...view(166, 38), fit: ['bare:housing'], at: [0.1], margin: 1.22, aim: null },
      { t: 0.5, ...view(166, 37), fit: ['bare:housing'], at: [0.3, 0.6, 0.9], margin: 1.2, aim: null },
      { t: 1.1, ...view(167, 34), fit: ['bare:housing'], at: [0.9, 1.3, 1.6], margin: 1.2, aim: null },
      { t: 2.2, ...view(168, 31), fit: ['bare:housing'], at: [2.5], margin: 1.22, aim: null },
      { t: 3.5, ...view(172, 36) },
      { t: 6.4, ...view(178, 37) },
      { t: 7.7, ...view(180, 38) },
      { t: 8.7, ...view(187, 31), fit: ['bare:housing'], at: [8.4, 8.8, 9.2], margin: 1.12, aim: null },
      { t: 9.6, ...view(194, 26), fit: ['bare:housing'], at: [9.2, 9.6, 10], margin: 1.12, aim: null },
      { t: 11, ...view(204, 20), fit: ['bare:housing'], at: [10.999], margin: 1.12, aim: null },
    ] },
  light: light(11, SHOP_LIGHT), pose: [], lines: [], overlays: [{ kind: 'edge', foot: true, draw: [0.9, 1.2], out: [8.5, 8.9] }], clear: [{ parts: ['Bare: Housing cross bar'], out: BEFORE, in: [1.3, 1.8] }],
  channels: channels(11, { module: [[0, 0]], plates: [[0, 0]], laid: [[0, 0]], bare: [[0, 1]], flip: [[0, 1], [8.45, 1], [10.0, 0]], turn: [[0, 0], [8.45, 0], [11, 90, 'start']],
    stand: [[0, 0], [0.4, 0], [2.2, 1, 'steady']], bar: [[0, 0.75], [1.4, 0.75], [2.4, 1]], bench: [[0, 0], [0.7, 0], [1.9, 1], [8.0, 1], [8.6, 0]], clamped: [[0, 0], [1.9, 0], [2.6, 1], [7.7, 1], [8.2, 0]], tacks: [[0, 0], [2.6, 0], [2.8, 1], [10.6, 1], [10.9, 0]],
    mount: [[0, 1], [3.4, 1], [6.8, 2]], mountTorch: [[0, 0], [2.7, 0], [3.4, 1], [6.9, 1], [7.5, 2]], seams: [[0, 0], [8.3, 0], [9.1, 1]] }),
};
const PAINT = {
  id: 'paint', eyebrow: 'Paint',
  title: text('Paint', 'caseStudySupplements.aura.sections[4].items[2].label'),
  line: text('The welded parts were spray-painted for corrosion protection.', 'caseStudySupplements.aura.sections[4].items[2].value'),
  leader: null, duration: 6.5, travel: [0, 0.001], caption: [0.7, 5.9], hold: 3,
  camera: { ...view(214, 18), lens: 14, fit: ['bare:housing'], at: [2.2, 3.8], margin: 1.12,
    path: [
      { t: 0.001, ...view(204, 20), at: [0] },
      { t: 2.2, ...view(208, 19), at: [1.6, 2.2, 2.7] },
      { t: 4.2, ...view(212, 18), at: [3.4, 4.2, 4.6] },
      { t: 5.5, ...view(215, 17), at: [5.0, 5.6] },
      { t: 6.5, ...view(216, 17), fit: ['housing'], at: [6.45] },
    ] },
  light: light(6.5, SHOP_LIGHT), pose: [], lines: [],
  channels: channels(6.5, { module: [[0, 0]], laid: [[0, 0]], hard: [[0, 0]], plates: [[0, 0], [5.6, 0], [5.6001, 1]], bare: [[0, 1], [5.6, 1], [5.6001, 0]], turn: [[0, 90], [4.4, 318, 'steady'], [5.55, 360, 'stop']], seams: [[0, 1], [2.9, 1], [2.9001, 2]],
    mount: [[0, 2], [2.5, 2], [3.4, 2.999], [5.6, 2.999], [5.6001, 3]],   // (the bare plates keep the weld's finish until the paint covers them)
    coat: [[0, 0], [0.7, 0], [4.9, 1, 'steady']] }),
};
// The two loads, drawn to one scale (2 : 3) on the ground under the module, across the view: they are the whole robot's, so nothing presses on the module.
const LOAD_VIEW = -128 * DEG, along = (s, w) => at(-46 + Math.sin(LOAD_VIEW) * (s - 120), -70 + Math.cos(LOAD_VIEW) * (s - 120), w), PER_100_LB = 66;
const LOADS = [[2, -32, '200 lb target'], [3, -58, '300 lb carried']].map(([hundreds, w, words], k) => ({ kind: 'mark', type: 'path', points: [along(0, w), along(hundreds * PER_100_LB, w)], casing: 0, label: text(words, 'caseStudyData.aura.engineering.checks[0][2]'), side: 'right', labelAt: 'end', tone: k ? 'ink' : 'leader', weight: 4, draw: [5.7 + k * 0.7, 6.3 + k * 0.7], out: [8.9, 9.3] }));
const LOAD = {
  id: 'load-test', eyebrow: 'Load test',
  title: text('Payload capacity', 'caseStudyData.aura.engineering.checks[0][0]'),
  line: text('300 lb carried, exceeding the initial 200 lb target.', 'caseStudyData.aura.engineering.checks[0][2]'),
  evidence: text('Tested', 'caseStudyData.aura.engineering.checks[0][3]'),
  leader: null, duration: 11, travel: [0, 0.001], caption: [1.2, 9.4], hold: 7.4,
  camera: { ...view(-128, 17), lens: 12, fit: WHOLE, at: [7.4], margin: 1.12, points: [along(0, -60), along(300, -60)],
    path: [
      { t: 0.001, ...view(-144, 17), fit: ['housing'], points: [], at: [0.05], margin: 1.12 },
      { t: 1.2, ...view(-142, 16), at: [0.9, 1.6], margin: 1.04 },
      { t: 2.6, ...view(-140, 15), at: [2.0, 2.8, 3.1], margin: 1.09 },
      { t: 4.0, ...view(-135, 16), at: [3.4, 4.0], margin: 1.08 },
      { t: 6.0, ...view(-128, 17), at: [7.4] },
    ] },
  overlays: LOADS, returnHome: [9.2, 10.9], clear: [{ parts: Object.keys(HARDWARE), out: BEFORE, in: [0.3, 0.8] }, { except: ['housing', ...Object.keys(HARDWARE)], out: BEFORE, in: [0.9, 1.7], front: true }],
  light: light(11, { ...SHOP_LIGHT, softbox: [[0, 1], [8.4, 1], [10.6, 0]], environment: [[0, 1.1], [8.4, 1.1], [10.6, 1]] }),
  pose: [], lines: [],
  channels: channels(11, { hard: [[0, 0], [0.3, 0], [0.3001, 0.002], [1.6, 1]], open: [[0, 1], [1.9, 1], [5.0, 0, 'steady']], apart: [[0, 2], [0.2, 2], [2.0, 1, 'stop']], slid: [[0, 7], [4.5, 7], [5.1, 0]], laid: [[0, 0], [5.1, 0], [5.9, 1, 'steady']], wheel: [[0, -360], [6.1, -360], [6.8, -320, 'start'], [8.9, -40, 'steady'], [9.5, 0, 'stop']] }),
};

const DESIGN = [RESULT, WHEELS, DRIVE_BEAT, STEERING_BEAT, ITERATION, STEPS, GAP, FIT], FABRICATION = [JET, WELD, PAINT, LOAD];

// Loaded after the tour has started, before the scenes that need them.
const ASSETS = Object.freeze({ base: './assets/model-tour/steering-machines-20261221/', wait: 4000, files: { ...WELD_KIT.files, ...SHEET.machine.file }, parts: [...WELD_KIT.parts, ...SHEET.machine.parts], finish: SHEET.machine.assets.finish });

export const TOUR = Object.freeze({
  toolkit, key: 'aura', id: 'aura-20261223', subject: 'swerve module', title: 'AURA swerve drive',
  sourceMotion: false, rig: RIG, parts: {}, assets: ASSETS,
  footprint: Object.freeze({ x0: 0.220, x1: 0.780, y0: 0.178, y1: 0.821 }),
  chapters: Object.freeze([{ id: 'design', label: 'Design', from: 0 }, { id: 'fabrication', label: 'Fabrication', from: DESIGN.length }]),
  beats: Object.freeze([...DESIGN, ...FABRICATION]),
});
