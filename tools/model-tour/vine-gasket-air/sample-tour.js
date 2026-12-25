// The gasket and the air line's own sample (seven-tours-20261223): the two beats alone, on the vine robot tour's own rig and package, between two
// moments of the robot at rest. It is not a page of the site: shoot.cjs in this folder serves it in place of the vine tour's data module. What
// the tour itself does with them (a rise into the one, the panel's coming in for the other): project-model-tour-vineRobot-20261223.js.
// (three folders up is the site's root in the page as well, where the file is served at the root)
import { TOUR as VINE, VINE_RIG, MM, JOINT, AIR, REST as ALL } from '../../../project-model-tour-vineRobot-20261223.js';
import { gasketBeat } from '../../../project-model-tour-vine-gasket-20261223.js';
import { airBeat } from '../../../project-model-tour-vine-air-20261223.js';

export { JOINT, AIR };
// (each of their channels' value when its beat is not on: nothing of it is there; what the readout reads is the tour's `reads`)
export const REST = Object.freeze({ block: [[0, 0]], seal: [[0, 0]], air: [[0, 0]], flow: [[0, 0]], stage: [[0, 0]], feed: [[0, 0]], set: [[0, 0]], psi: [[0, 0]], reads: [[0, 0]], end: [[0, 0]], hose: [[0, 0]] });
const reading = ({ pail, ...channels }) => ({ ...channels, ...(pail ? { reads: pail } : {}) }), rest = Object.fromEntries(Object.entries(ALL).map(([name, value]) => [name, [[0, value]]]));
const kept = (duration, channels) => Object.fromEntries(Object.entries({ ...rest, ...channels }).map(([name, keys]) => [name, keys.at(-1)[0] < duration - 0.001 ? [...keys, [duration - 0.0005, keys.at(-1)[1]]] : keys]));
const beats = [gasketBeat(JOINT, MM), airBeat(AIR, MM)].map((beat) => ({ ...beat, channels: kept(beat.duration, reading(beat.channels)) }));
const END = { ...VINE.beats.at(-1), id: 'end', duration: 1.5, travel: [0, 0.001], returnHome: undefined, caption: [1.3, 1.4], hold: 1, camera: { home: true }, light: Object.fromEntries(Object.entries({ softbox: 0, sheen: 0, roll: 0, environment: 1, key: 1, fill: 1, sky: 1 }).map(([name, value]) => [name, [[0, value]]])) };
export const TOUR = Object.freeze({
  ...VINE, field: undefined, rig: Object.freeze({ ...VINE_RIG, procedural: Object.freeze([...JOINT.parts, ...AIR.parts]) }), assets: undefined,
  chapters: Object.freeze([{ id: 'design', label: 'Design', from: 0 }]),
  beats: Object.freeze([{ ...END, id: 'before', eyebrow: 'Result', duration: 1, caption: [0.2, 0.9], hold: 0.5, channels: kept(1, {}) }, ...beats, { ...END, channels: kept(END.duration, {}) }]),
});
// What may touch (clearance-motion.cjs --vine --tour tools/model-tour/vine-gasket-air/sample-tour.js), and shifts that must be seen.
// (the block is a piece of the robot's own lid edge and stays in it: each of its parts lies in the robot's, of which nothing is there while it is looked at)
const HOME = ['joint-lid', 'joint-mount', 'joint-rim', 'joint-gasket', 'joint-screw-1', 'joint-screw-2', 'joint-washers-1', 'joint-washers-2'].flatMap((part) => ['mat_printed_part_36', 'mat_rubber_part_2', 'lid_screws', 'mat_aero_part_4', 'lid_mount_lower', 'mat_glass_part_0'].map((own) => [part, own]));
export const CLEARANCE = Object.freeze({
  work: [
    // the joint: the threads in the mount, the pail's edge in its groove, the washers under the heads, the gasket in both parts' ridges
    ['joint-mount', 'joint-screw-1'], ['joint-mount', 'joint-rim'], ['joint-screw-1', 'joint-washers-1'], ['joint-screw-2', 'joint-washers-2'], ['joint-gasket', 'joint-lid'], ['joint-gasket', 'joint-mount'], ['joint-gasket', 'joint-rim'], ...HOME,
    // (the second screw stands whole in the block, behind the cut: its hole is not drawn, as none of it can be seen)
    ['joint-lid', 'joint-screw-2'], ['joint-mount', 'joint-screw-2'], ['joint-gasket', 'joint-screw-2'],
    // the air line: the readout's arch stands on the lid, the two ports go through the pail's wall
    ['air-robot-end', 'mat_printed_part_36'], ['air-robot-end', 'mat_glass_part_0'],
  ],
  controls: [
    { beat: 'gasket', time: 3.6, part: 'joint-lid', shift: [0, 0, -0.03], hits: 'joint-mount' }, { beat: 'gasket', time: 0.5, part: 'joint-screw-1', shift: [0.02, 0.02, 0], hits: 'joint-lid' },
    { beat: 'air', time: 5.3, part: 'air-robot-end', shift: [0, 0.06, 0], hits: 'mat_dark_part_0' }, { beat: 'air', time: 5.3, part: 'air-needle-outlet', shift: [0, 0.02, 0], hits: 'air-panel' },
  ],
});
