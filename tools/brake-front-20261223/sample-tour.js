// A sample to look at the front brake's package and its kits in the page's real engine, renderer and lights. It is not a page of the
// site: `node tools/brake-front-20261223/shoot.cjs` serves it, and the package, in place of the vine robot's. The words are that page's.
import { rotorPlate, rotorVersions } from '/project-model-tour-brake-rotor-20261223.js';
import { PASSES, surfaceGrinder } from '/project-model-tour-surface-grinder-20261223.js';

const MM = 0.0146981627, query = new URLSearchParams(location.search), kit = rotorVersions({ shown: ({ channels }) => ({ at: globalThis.__at ?? channels.at, opacity: channels.kit }) });
const grinder = surfaceGrinder({ shown: ({ channels }) => ({ pass: globalThis.__at !== undefined && channels.grind > 0 ? globalThis.__at : channels.pass, lift: channels.lift, spin: channels.spin, machine: channels.grind, guard: query.has('open') ? 0 : 1, tray: query.has('open') ? 0 : 1, disc: channels.grind, fade: query.has('whole') ? [2000, 3000] : [180, 420] }) });
const plate = rotorPlate({ shown: ({ channels: { plate: p } }) => (p > 0 ? { raw: p < 1.5 ? {} : null, rest: p > 1.5 ? {} : null, slugs: p > 1.5 ? { out: -14 * (p - 2), opacity: Math.max(0, 3 - p) } : null, disc: p > 1.5 ? { out: 9 * Math.min(1, p - 2) } : null } : {}) });
const ASSETS = Object.freeze({ ...grinder.assets, sets: [['rotor-versions'], ['surface-grinder']], files: { ...kit.files, ...grinder.files }, parts: [...kit.parts, ...plate.parts, ...grinder.parts] });
const RIG = Object.freeze({
  channels: Object.freeze(['at', 'kit', 'model', 'grind', 'pass', 'lift', 'spin', 'plate']),
  prepare: () => ({ groups: {} }),
  pose: (state, { channels = {}, t = 0 } = {}) => ({ channels, t, wheel: 0, key: `${Object.values(channels).join()}|${globalThis.__at}` }),
  transform(state, pose, part) {
    const { channels } = pose;
    if (kit.has(part.name)) return kit.place(part.name, pose);
    if (plate.has(part.name)) return plate.place(part.name, pose);
    if (grinder.has(part.name)) return grinder.place(part.name, pose);
    return { position: part.position, quaternion: part.quaternion, visible: channels.model > 0.5 && !part.name.startsWith('plate_') && (query.has('all') || part.name.startsWith('rotor_')) };
  },
  carry: (state, pose, group, point) => point,
  points: {},
  procedural: [],
});
// (a channel runs on from a beat's last key to the next beat's first, so each beat says where it ends)
const still = (v, end) => [[0, v], [end, v]], off = (end) => ({ grind: still(0, end), pass: still(0, end), lift: still(0, end), spin: still(0, end), plate: still(0, end) });
const text = (value, source) => ({ text: value, source });
const LIGHT = { softbox: [[0, 1]], environment: [[0, 1.1]], key: [[0, 1]], fill: [[0, 1]], sky: [[0, 1]] };
const view = (az, el) => { const a = az * Math.PI / 180, e = el * Math.PI / 180; return { dir: [Math.cos(a) * Math.cos(e), Math.sin(a) * Math.cos(e), Math.sin(e)] }; };
const base = { eyebrow: 'Result', title: text('Reinforced build', 'projectData.vineRobot.gallery[6].caption'), line: text('Reinforced build', 'projectData.vineRobot.gallery[6].caption'), leader: null, travel: [0, 0.001], caption: [0.2, 0.9], hold: 0.5, pose: [], lines: [], light: LIGHT };
const near = { ...view(Number(query.get('az') || -16), Number(query.get('el') || 14)), fit: [], aim: [0, Number(query.get('y') || 0), 1.425 + Number(query.get('z') || 0)], span: [Number(query.get('mm') || 235) * MM, Number(query.get('mm') || 235) * MM], margin: 1 };
export const TOUR = Object.freeze({
  key: 'vineRobot', id: 'vineRobot-20261205', subject: 'vine robot', title: 'Vine everting robot', sourceMotion: false, rig: RIG, assets: ASSETS,
  footprint: Object.freeze({ x0: 0.333, x1: 0.667, y0: 0.194, y1: 0.806 }), parts: {},
  beats: [
    { ...base, id: 'before', duration: 1, camera: near, channels: { at: [[0, 0], [1, 0]], kit: [[0, 0], [1, 0]], model: [[0, 1], [1, 1]], ...off(1) } },
    { ...base, id: 'change', duration: 6, caption: [0.4, 5.6], hold: 3, camera: near, channels: { at: [[0, 0], [1, 0], [5, 4, 'steady'], [6, 4]], kit: [[0, 1], [6, 1]], model: [[0, 0], [6, 0]], ...off(6) } },
    { ...base, id: 'grind', duration: 9, caption: [0.4, 8], hold: 3, camera: { ...near, ...view(Number(query.get('az') || -62), Number(query.get('el') || 26)) }, channels: { at: still(4, 9), kit: still(0, 9), model: still(0, 9), grind: still(1, 9), pass: [[0, 0], [1, 0], [8, PASSES, 'steady'], [9, PASSES]], lift: [[0, 60], [1, 0], [9, 0]], spin: [[0, 0], [9, 2000, 'steady']], plate: still(0, 9) } },
    { ...base, id: 'plate', duration: 4, caption: [0.4, 3.6], hold: 2, camera: near, channels: { at: still(4, 4), kit: still(0, 4), model: still(0, 4), ...off(4), plate: [[0, 1], [1, 1], [1.001, 2], [3, 3, 'steady'], [4, 3]] } },
    { ...base, id: 'after', duration: 1.2, caption: [0.3, 1.1], hold: 0.8, camera: near, channels: { at: still(4, 1.2), kit: still(0, 1.2), model: still(1, 1.2), ...off(1.2) } },
  ],
});
