import { during, degrees } from '../../page/motion.mjs';
import { place } from '../../../../project-model-tour-jacket-kit-20261224.js';
import { RESHAPE, WHOLE, curveNow, wholePlace } from '../../../../project-model-tour-jacket-air-20270113.js';

// The whole product comes apart along the line the pack opens on, away from the wearer. The two hoses loosen and leave; the pack, cut in two where its
// sides hold the outlets, opens like a door on its far side; then battery, heater and cooling module come out of it and stand beside the jacket,
// turned to show their fronts, while the jacket with the pack's near half makes room. Lengths: millimetres, u to the product's right (the warm
// side), v up, w away from the wearer. clearance.mjs beside this file walks the same poses.
const MM = .008;
export const by = ([u, v, w]) => [u * MM, -w * MM, v * MM];
export const COOLING = ['fixed', 'radiatorFans', 'divider', 'heatsink', 'outlet', 'coldFan', 'peltier', 'base', 'ring', 'cover', 'loop', 'strapScrews'].map((name) => `group:${name}`);
const names = (list) => list.map((name) => `name:${name}`);
export const PACK = names(WHOLE.bag), DOOR = names(WHOLE.bag.map((name) => `${name}: door`));
export const WORN = [...names([...WHOLE.shell, ...WHOLE.hood, ...WHOLE.strips, ...WHOLE.straps]), ...PACK];
export const HEATER = names(WHOLE.heater), BATTERY = names(WHOLE.battery);
export const CUT = 3;                              // where the pack parts: w, the height of its outlets' middles
export const HINGE = [184, 0, CUT], SWING = 112;
// [parts, their way, from, to]: what one part does adds up.
export const MOVES = [
  [WORN, [0, 0, -142], .30, .74], [DOOR, [0, 0, -142], .30, .74],
  [BATTERY, [0, 0, 140], .38, .66], [BATTERY, [-80, -165, 0], .50, .80],
  [HEATER, [0, 0, 180], .40, .76], [HEATER, [0, 80, 0], .54, .90],
  [COOLING, [0, 0, 218], .45, .87],
];
export const TURNS = [[BATTERY, [-37, 0, -40], .54, .88], [HEATER, [22, 0, 5], .60, .94], [COOLING, [20, 0, -6], .62, .95]];   // about an upright through their middles
export const ANGLE = -94, OPENS = [.20, .50];
// Either hose with its clamps on it: off its two ends, and gone before the pack opens (a bent hose leaves no line to take it out along).
export const HOSES = [['cool', 'cold', 'cool side', .02], ['warm', 'hot', 'warm side', .04]];
export const hoseAt = (t, late) => ({ off: 60 * during(t, late, .16 + late), there: 1 - during(t, .07 + late, .20 + late) });
const none = Object.fromEntries(['cool', 'warm'].flatMap((side) => ['Port', 'Jacket', 'Away', 'ClampBag', 'ClampJacket'].map((name) => [side + name, 0])));
export const hoseChannels = (side, off) => ({ ...none, whole: 1, [`${side}Port`]: off, [`${side}Jacket`]: off });
// How a clamp has turned and gone from its place, as it sits on its hose's end: { axis, angle, from, to }, in the package's own axes.
export function clampAt(side, end, name, which, off) {
  const seat = (curve) => { const k = Math.round(9 / curve.length * curve.n); return place(curve.frames[which === 'bag' ? k : curve.n - k].o); };
  const { quaternion: [x, y, z, w], position } = wholePlace({ name, position: [0, 0, 0], quaternion: [0, 0, 0, 1] }, { channels: hoseChannels(side, off) });
  const s = Math.hypot(x, y, z); return { axis: s > 1e-9 ? [x / s, y / s, z / s] : [0, 0, 1], angle: 2 * Math.atan2(s, w), from: seat(curveNow(none, end)), to: position };
}

export default {
  frames: 150, fps: 60, mode: 'assembly',
  what: 'The hoses are taken off, the pack opens on its far side, and the battery, the heating module and the cooling module come out and stand beside the jacket, turned to show their fronts.',
  // One mesh in the package, two in the card: everything beyond the plane goes with the door.
  cut: [{ parts: PACK, normal: [0, -1, 0], at: CUT * MM, name: 'door' }],
  pose(t, { pick }) {
    for (const [side, end, label, late] of HOSES) {
      const { off, there } = hoseAt(t, late), hose = `Hose, ${label}`;
      if (!(off > 0)) continue;
      pick(`name:${hose}`).write((position, normal, rest) => RESHAPE[hose].write({ channels: hoseChannels(side, off) }, position, rest, normal)).fade(there);
      for (const which of ['bag', 'jacket']) {
        const name = `Clamp, ${label}, ${which} end`, { axis, angle, from, to } = clampAt(side, end, name, which, off);
        pick(`name:${name}`).turn(axis, angle, from).move(to.map((v, i) => v - from[i])).fade(there);
      }
    }
    const open = during(t, ...OPENS); if (open > 0) pick(DOOR).turn([0, 0, 1], degrees(SWING) * open, by(HINGE));
    for (const [parts, about, from, to] of TURNS) { const share = during(t, from, to); if (share > 0) pick(parts).turn([0, 0, 1], degrees(ANGLE) * share, by(about)); }
    for (const [parts, way, from, to] of MOVES) { const share = during(t, from, to); if (share > 0) pick(parts).move(by(way.map((v) => v * share))); }
  },
};
