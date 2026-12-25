import { during } from '../../page/motion.mjs';

// The guitar opens: neck, pickguard, pickups, bridge and control plate lift off the body one after another, stand apart a moment and go back in the
// other order; the strings are gone while they are away. The camera stands still. Millimetres in the guitar's frame (telecaster-frame-20261229.js).
export const MM = 0.0028;
const UNITS = { // group: [way, leaves from .. to, comes back from .. to]
  neck: [[96, 0, 40], 0.06, 0.32, 0.66, 0.92], neckScrews: [[0, 0, -60], 0.05, 0.28, 0.70, 0.94], guard: [[0, 0, 116], 0.14, 0.40, 0.58, 0.84], neckPickup: [[0, 0, 76], 0.16, 0.42, 0.56, 0.82],
  bridge: [[0, 0, 84], 0.14, 0.40, 0.58, 0.84], bridgePickup: [[0, 0, 132], 0.16, 0.42, 0.55, 0.80], controls: [[0, 0, 104], 0.18, 0.44, 0.55, 0.81], jack: [[0, -56, 0], 0.18, 0.42, 0.58, 0.80],
};
export const partsAt = (t) => (group) => { const own = UNITS[group]; if (!own) return [0, 0, 0]; const [way, a, b, c, d] = own, f = during(t, a, b) - during(t, c, d); return way.map((v) => v * f); };
export const stringsAt = (t) => 1 - during(t, 0.01, 0.09) + during(t, 0.92, 0.99); // how much of the strings is there
export default {
  frames: 150, fps: 60, mode: 'assembly',
  what: 'The guitar opens: neck, pickguard, pickups, bridge and controls lift off the body and go back.',
  pose(t, { pick }) {
    if (t <= 0) return;
    const at = partsAt(t); for (const group of Object.keys(UNITS)) pick(`group:${group}`).move(at(group).map((v) => v * MM));
    const there = stringsAt(t); if (there < 1) pick('group:strings').fade(there);
  },
};
