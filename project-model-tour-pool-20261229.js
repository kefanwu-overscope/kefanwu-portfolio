// Pool Sniper's model tour (2026-12-29), on the shared engine (project-model-tour-20261221.js) and renderer. Two chapters: Design (the launcher, what is
// in it, the chain drive, the tubing, the hook and its trigger, two shots, the laser, the test sets) and Fabrication (the side plate by plasma and on the
// waterjet, the bent top, the cue on the lathe, its base on the mill, both joined and the launcher closed round them, a shot). The rig is
// project-model-tour-pool-rig-20261229.js, the live pictures project-model-tour-pool-live-20261229.js, what is made on the machines project-model-tour-pool-making-20261229.js. Words on stage
// are the page's own, each with the field it is read from. What is recorded and what is illustrated: tools/pool-20261229/README.md.
import { FRONT, FULL, HOOK, IDLER, IDLER_SET, REST, UNIT as U } from './pool-frame-20261229.js';
import { toolkit } from './project-model-tour-toolkit-20261223.js';
import { JET_MACHINE, LATHE, MILL } from './project-model-tour-pool-making-20261229.js';
import { pool, ROLL, withLive } from './project-model-tour-pool-live-20261229.js';
import { poolAt, RESTING, RIG, SCENE } from './project-model-tour-pool-rig-20261229.js';

const DEG = Math.PI / 180, CUT = 0.001, PAGE = 'caseStudyData.pool.', MORE = 'caseStudySupplements.pool.sections', CUE_WORK = `${MORE}[0].items`, LOADING = `${MORE}[1].items`;
const text = (value, source) => Object.freeze({ text: value, source });
// A view from az degrees round the launcher (0 from its clear side, negative from the cue's end) and el degrees up; places and spans in millimetres.
const view = (az, el) => ({ dir: [Math.sin(az * DEG) * Math.cos(el * DEG), -Math.cos(az * DEG) * Math.cos(el * DEG), Math.sin(el * DEG)] });
const see = (az, el, at, wide, high, phone = null, more = {}) => ({ ...view(az, el), aim: poolAt(...at), span: [wide * U, high * U], margin: 1, lens: 14, ...(phone ? { phoneSpan: [phone[0] * U, phone[1] * U] } : {}), ...more });
// (a group's name stands for all its parts; one that is a part by itself is its own)
const GROUPS = Object.freeze({ clear: 'clear_through clear_face clear_edge clear_glint clear_line', side: 'side_plate', front: 'front_plate offset_plate front_standoffs', spacers: 'spacers spacer_screws', pinion: 'pinion sprocket_mount sprocket_rack pinion_screws shaft shaft_collars', motor_turns: 'sprocket_motor motor_hub motor_shaft', motor: 'motor_gearbox motor_can motor_cap motor_mount motor_screws motor_leads motor_leads_black', idler: 'idler_wheel idler_spacer idler_bolt idler_nut', rack: 'rack slide_inner latch_pin', slide: 'slide_outer', latches: 'latch_near latch_far', trigger: 'trigger_bar_1 trigger_frame_1 trigger_bar_2 trigger_frame_2 trigger_spacers trigger_screws_near trigger_screws_far', cue: 'cue cue_tip cue_base', tubes: 'tube_0 tube_1', battery: 'battery_box battery_screws', switch: 'switch_mount switch_screws switch_boot', rocker: 'rocker rocker_marks', laser: 'laser_mount laser_body laser_window', marks: 'mark_motor mark_rack', first_set: 'first_side first_front first_cue first_rack first_wheel first_latch first_bar', second_set: 'second_cue second_rack second_wheel second_mount second_motor_mount second_frame_near second_frame_far', vise: 'vise_fixed vise_plates parallels', vise_jaw: 'vise_jaw vise_plate_jaw vise_screw', end_mill: 'end_mill end_mill_shank collet spindle_nose', plasma_table: 'plate_slats plate_clamps', torch: 'torch torch_nozzle' }), names = (list) => [...new Set(list.flatMap((name) => (GROUPS[name] ? GROUPS[name].split(' ') : [name])))];
const grain = (parts, out, back) => ({ parts: names(parts), out: out || [-0.2, -0.1], ...(back ? { in: back } : {}), dissolve: true });

// ---- the channels, beat after beat: each starts from what the one before it left ----
const now = { ...RESTING };
function run(duration, own = {}) {
  const channels = {};
  for (const name of RIG.channels) { const keys = [...(own[name] || [])]; if (!keys.length || keys[0][0] > 0) keys.unshift([0, now[name]]); if (keys.at(-1)[0] < duration) keys.push([duration, keys.at(-1)[1]]); channels[name] = keys; now[name] = keys.at(-1)[1]; }
  return channels;
}
const at = (t, before, after) => [[0, before], [t, before], [+(t + CUT).toFixed(3), after]]; // changed at one moment, while nobody sees it
const flip = (first, ...changes) => { const keys = [[0, first]]; for (const [t, value] of changes) keys.push([t, keys.at(-1)[1]], [+(t + CUT).toFixed(3), value]); return keys; }; // a value that jumps, several times

// ---- one shot as channels: the hook lets go at `t`, the cue runs forward in `fire` seconds; later the motor brings the rack forward until the hook catches the bar ----
const LOW = REST.rack - 2.2, CATCH = FRONT - HOOK; // the rack's forward end; where its hook's back lies on the bar of the cue standing right forward
const shot = ({ t, from, lift = 0.1, fire = 0.09, drop = 0.35, back, home }) => ({ // times: the rack goes forward from back to home
  lift: [[t - lift, 0], [t, 1], [t + fire + drop, 1], [t + fire + drop + 0.35, 0]],
  held: [[t, 1], [t + CUT, 0], [home + 0.2, 0], [home + 0.2 + CUT, 1]],
  cue: [[t, from + HOOK], [t + fire, FRONT, 'start']],
  rack: [[back, from], [home, LOW], [home + 0.2, CATCH], [home + 0.45, REST.rack]],
});
const joined = (...lists) => lists.flat().map(([t, ...rest]) => [+t.toFixed(4), ...rest]);
const PULLED = FULL.rack, HALF = (FULL.rack + REST.rack) / 2, ROCK = 0.16;

const COVERS = ['clear', 'cover', 'battery', 'laser'], NEAR = ['trigger_frame_2', 'trigger_bar_1', 'trigger_screws_near'];
const LAUNCHER = ['side', 'floor', 'front', 'spacers', 'pinion', 'bearings', 'motor_turns', 'motor', 'idler', 'chain', 'rack', 'slide', 'latches', 'trigger', 'cue', 'tubes', 'switch', 'rocker', ...COVERS];
const DRIVING = ['pinion', 'motor_turns', 'motor', 'idler', 'chain', 'rack', 'slide'];
const JOIN = Object.freeze({
  whole: see(-46, 24, [-8, 10, 62], 510, 330, [450, 400]),
  long: see(-24, 21, [-8, 10, 62], 600, 330, [560, 430]),
  apart: see(-24, 20, [0, 10, 86], 800, 480, [640, 620]),
  drive: see(-10, 8, [104, 0, 62], 330, 190, [320, 250]),
  pull: see(-8, 9, [-6, 0, 108], 590, 330, [545, 420]),
  hook: see(-8, 9, [-80, 0, 38], 315, 160, [214, 190], { phoneShift: [44 * U, 0] }),
  shots: see(-6, 12, [-262, 0, 130], 1080, 470, [1060, 640]),
  laser: see(-38, 24, [-200, 0, 30], 860, 420, [720, 640]),
  sets: see(-25, 24, [0, 0, 50], 520, 300, [470, 380]),
});

const GOAL = {
  id: 'goal', eyebrow: 'Goal', title: text('Adjustable cue power and aiming', `${PAGE}chapters[0].title`), line: text('Reduce the need for a traditional pool stance and striking motion while keeping aim and shot strength under user control.', `${PAGE}engineering.goal`),
  phoneLine: text('Reduce the need for a traditional pool stance and striking motion', `${PAGE}engineering.goal`),
  leader: null, duration: 5.9, travel: [0.2, 1.4], caption: [0.6, 5.5], hold: 3.2,
  camera: { early: true, ...JOIN.whole, path: [{ t: 3.4, ...JOIN.long }, { t: 5.9, ...JOIN.long, ...view(-15, 20) }] },
  pose: [], lines: [], channels: run(5.9),
};
const PACKAGE = {
  id: 'package', eyebrow: 'Layout', title: text('Compact package', `${LOADING}[1].label`), line: text('Drive, rack, trigger and cue share a housing 53 mm wide.', `${LOADING}[1].value`),
  leader: null, duration: 7.0, travel: [0, CUT], caption: [0.6, 6.5], hold: 3.4,
  camera: { ...JOIN.apart, path: [{ t: CUT, ...JOIN.long, ...view(-15, 20) }, { t: 1.7, ...JOIN.apart }, { t: 4.2, ...JOIN.apart, ...view(-30, 21) }, { t: 6.6, ...JOIN.long, ...view(-20, 16) }, { t: 7.0, ...JOIN.long, ...view(-20, 16) }] },
  pose: [], lines: [], explode: { whole: [[0.2, 0], [2.0, 1], [4.2, 1], [6.5, 0]] }, channels: run(7.0),
};
const DRIVE = {
  id: 'drive', eyebrow: 'Drive', title: text('Drive ratio', `${LOADING}[2].label`), line: text('The 2:1 chain drive halves the motor’s speed and doubles its torque at the pinion. An adjustable tensioner reduces chain skipping.', `${LOADING}[2].value`),
  phoneLine: text('The 2:1 chain drive halves the motor’s speed and doubles its torque at the pinion.', `${LOADING}[2].value`),
  leader: null, duration: 11.0, travel: [0, CUT], caption: [0.6, 10.5], hold: 8.4,
  camera: { ...JOIN.drive, path: [{ t: CUT, ...JOIN.long, ...view(-20, 16) }, { t: 1.7, ...JOIN.drive }, { t: 11.0, ...JOIN.drive, ...view(-2, 5) }] },
  pose: [], lines: [], clear: [grain(LAUNCHER.filter((name) => !DRIVING.includes(name)), [0, 0.6])],
  channels: run(11.0, { solo: at(0.65, 0, 1), open: at(0.65, 0, 1), marks: at(0.65, 0, 1), idler: [[0, IDLER_SET], [0.8, IDLER_SET], [1.6, IDLER.loose], [2.4, IDLER.loose], [3.5, IDLER_SET]], rocker: [[0, 0], [4.2, 0], [4.4, ROCK], [9.6, ROCK], [9.8, 0]], rack: [[0, REST.rack], [4.4, REST.rack], [9.6, REST.rack + 20 * Math.PI, 'steady']] }),
  overlays: [pool(['tension'], [1.5, 1.9], [3.7, 4.0]), pool(['turns'], [4.1, 4.4], [10.5, 10.9])],
};
const TUBING = {
  id: 'tubing', eyebrow: 'Energy', title: text('Tubing', `${LOADING}[3].label`), line: text('Surgical tubing stores energy as a chain-driven rack and pinion pull back the cue.', `${PAGE}chapters[1].paragraphs[0]`),
  leader: null, duration: 8.0, travel: [0, CUT], caption: [0.6, 7.6], hold: 5.0,
  camera: { ...JOIN.pull, path: [{ t: CUT, ...JOIN.drive, ...view(-2, 5) }, { t: 1.8, ...JOIN.pull }, { t: 8.0, ...JOIN.pull, ...view(-12, 11) }] },
  pose: [], lines: [], clear: [grain(LAUNCHER.filter((name) => !DRIVING.includes(name) && !COVERS.includes(name) && name !== 'trigger'), null, [0.3, 0.9]), grain(['trigger'], null, [0.3, 0.9])],
  channels: run(8.0, { solo: at(0.2, 1, 0), marks: at(0.1, 1, 0), near: at(0.2, 0, 1), rocker: [[0, 0], [0.2, -ROCK], [1.7, -ROCK], [1.9, 0], [2.5, 0], [2.7, ROCK], [6.4, ROCK], [6.6, 0]], rack: [[0, now.rack], [0.2, now.rack], [1.7, REST.rack], [2.7, REST.rack], [6.4, PULLED]] }),
  overlays: [pool(['pull'], [1.6, 2.0], [7.5, 7.9])],
};
const FIRE = shot({ t: 4.6, from: PULLED, lift: 1.5, fire: 1.3, drop: 0.3, back: 7.0, home: 9.2 }), AGAIN = shot({ t: 12.1, from: PULLED, back: 12.9, home: 13.9 });
const HOOKED = {
  id: 'hook', eyebrow: 'Release', title: text('Hook and release', `${LOADING}[4].label`), line: text('The trigger lifts the hook off the cue bar and the tubing fires the cue. The rack stays back until the motor runs it forward and the hook catches the cue again.', `${LOADING}[4].value`),
  phoneLine: text('The trigger lifts the hook off the cue bar and the tubing fires the cue.', `${LOADING}[4].value`),
  leader: null, duration: 14.9, travel: [0, CUT], caption: [0.6, 14.4], hold: 12.4,
  camera: { ...JOIN.hook, path: [{ t: CUT, ...JOIN.pull, ...view(-12, 11) }, { t: 1.6, ...JOIN.hook, stop: true }, { t: 14.9, ...JOIN.hook }] },
  pose: [], lines: [], clear: [grain(['side', 'switch', 'rocker'], [0.1, 0.7])],
  channels: run(14.9, { bare: at(0.75, 0, 1), lift: joined([[0, 0]], FIRE.lift, AGAIN.lift), held: joined([[0, 1]], FIRE.held, AGAIN.held), cue: joined([[0, PULLED + HOOK]], FIRE.cue, [[9.9, FRONT], [9.901, PULLED + HOOK]], AGAIN.cue), rack: joined([[0, PULLED]], FIRE.rack, [[9.9, REST.rack], [11.4, PULLED]], AGAIN.rack),
    phase: flip(0, [1.4, 1], [3.1, 2], [4.6, 3], [6.9, 4], [9.25, 5], [10.4, 0]) }),
  overlays: [pool(['names'], [1.4, 1.8], [4.4, 4.6]), pool(['phase'], [1.4, 1.7], [10.0, 10.35])],
};
const ONE = shot({ t: 3.0, from: HALF, back: 3.9, home: 4.6 }), OPEN_CLEAR = (out, back) => grain([...COVERS, ...NEAR, 'side', 'switch', 'rocker'], out, back);
const SHOTS = {
  id: 'shots', eyebrow: 'Shot strength', title: text('Tubing storage and trigger position', `${PAGE}chapters[1].title`), line: text('The trigger latch holds the cue and can be released at any point along the loading track, so the release position sets the shot.', `${PAGE}chapters[1].paragraphs[0]`),
  phoneLine: text('The trigger latch holds the cue and can be released at any point along the loading track', `${PAGE}chapters[1].paragraphs[0]`),
  leader: null, duration: 9.6, travel: [0, CUT], caption: [1.6, 9.1], hold: 7.0,
  camera: { ...JOIN.shots, path: [{ t: CUT, ...JOIN.hook }, { t: 1.7, ...JOIN.shots, stop: true }, { t: 9.6, ...JOIN.shots }] },
  pose: [], lines: [], clear: [OPEN_CLEAR(null, [0.4, 0.9]), grain(['ball'], [4.6, 4.85], [4.95, 5.2])],
  channels: run(9.6, { bare: at(0.3, 1, 0), open: at(0.3, 1, 0), near: at(0.3, 1, 0), chart: at(0.05, 0, 1), table: [[0, 0], [0.4, 0], [1.3, 1]], lift: joined([[0, 0]], ONE.lift, [[7.0, 0], [7.1, 1], [9.0, 1], [9.4, 0]]), held: joined([[0, 1]], ONE.held, [[7.1, 1], [7.101, 0]]),
    cue: joined([[0, HALF + HOOK]], ONE.cue, [[5.05, FRONT], [5.051, PULLED + HOOK], [7.1, PULLED + HOOK], [7.19, FRONT, 'start']]), rack: joined([[0, REST.rack], [1.7, REST.rack], [2.6, HALF]], ONE.rack, [[5.2, REST.rack], [6.7, PULLED]]),
    ball: joined([[0, 0], [0.3, 0], [0.301, 1], [3.09, 1], [4.4, 1 + ROLL / 4, 'stop'], [4.9, 1 + ROLL / 4], [4.901, 1], [7.19, 1], [8.8, 1 + ROLL, 'stop']]), ghost: at(3.0, 0, 0.5), full: at(7.1, 0, 1) }),
  overlays: [pool(['shots'], [1.3, 1.7], [9.0, 9.4])],
};
const LASER = {
  id: 'laser', eyebrow: 'Aim', title: text('Laser', `${LOADING}[5].label`), line: text('A laser line on the cloth shows the shot direction.', `${LOADING}[5].value`),
  leader: null, duration: 5.4, travel: [0, CUT], caption: [0.6, 5.0], hold: 3.0,
  camera: { ...JOIN.laser, path: [{ t: CUT, ...JOIN.shots }, { t: 1.8, ...JOIN.laser }, { t: 5.4, ...JOIN.laser, ...view(-46, 22) }] },
  pose: [], lines: [], clear: [grain(['ball'], [0, 0.35], [0.6, 1.0])],
  channels: run(5.4, { chart: at(0.02, 1, 0), ghost: at(0.02, 0.5, 0), full: at(0.02, 1, 0), ball: at(0.45, 1 + ROLL, 1), rack: [[0, PULLED], [0.4, PULLED], [1.4, LOW], [1.6, CATCH], [1.85, REST.rack]], held: at(1.6, 0, 1), laser: [[0, 0], [1.9, 0], [3.1, 1]] }),
};
const PROTOTYPES = {
  id: 'prototypes', eyebrow: 'Iteration', title: text('Two test-fit prototypes', `${PAGE}engineering.checks[2][1]`), line: text('The team built two test-fit prototypes to check that the sliding trigger, rack and pinion, chain drive, laser pointer and tubing launcher could be integrated in the small package.', `${PAGE}engineering.checks[2][2]`),
  phoneLine: text('The team built two test-fit prototypes', `${PAGE}engineering.checks[2][2]`),
  leader: null, duration: 7.2, travel: [0, CUT], caption: [0.6, 6.8], hold: 4.8,
  camera: { ...JOIN.sets, path: [{ t: CUT, ...JOIN.laser, ...view(-46, 22) }, { t: 0.7, ...JOIN.laser, ...view(-44, 23) }, { t: 0.71, ...JOIN.sets, ...view(-34, 26), cut: true }, { t: 7.2, ...JOIN.sets, ...view(-20, 22) }] },
  pose: [], lines: [], clear: [grain([...LAUNCHER, 'ball'], [0, 0.55], [5.0, 5.5]), grain(['first_set'], [2.6, 3.0], [0.75, 1.2]), grain(['second_set'], [4.6, 5.0], [3.0, 3.4])],
  channels: run(7.2, { table: [[0, 1], [0.5, 0]], laser: [[0, 1], [0.4, 0]], ball: at(0.6, 1, 0), scene: flip(0, [0.65, SCENE.first], [3.0, SCENE.second], [5.0, SCENE.launcher]) }),
};
const PLATE = {
  id: 'plasma', eyebrow: 'Plasma', title: text('First plates', `${CUE_WORK}[5].label`), line: text('Early plasma-cut plates had poorly controlled tolerances.', `${CUE_WORK}[5].value`),
  leader: null, duration: 8.0, travel: [0, CUT], caption: [0.8, 7.5], hold: 5.0,
  camera: { ...see(-14, 48, [0, 0, 2], 292, 200, [230, 270]), path: [{ t: CUT, ...JOIN.sets, ...view(-20, 22) }, { t: 0.55, ...JOIN.sets, ...view(-20, 22) }, { t: 0.56, ...see(-22, 40, [0, 0, 6], 340, 230, [250, 300]), cut: true }, { t: 4.9, ...see(-14, 48, [-14, 0, 6], 320, 214, [230, 270], { phoneShift: [14 * U, 0] }) }, { t: 6.2, ...see(-62, 42, [44, 26, 106], 150, 100, [96, 116]) }, { t: 8.0, ...see(-64, 42, [44, 26, 106], 144, 96, [94, 112]) }] },
  pose: [], lines: [], clear: [grain(LAUNCHER, [0, 0.5]), grain(['torch'], [4.8, 5.1], [0.6, 1.0]), grain(['plasma_table'], null, [0.6, 1.0])],
  channels: run(8.0, { scene: flip(0, [0.55, SCENE.plasma]), bed: [[0, 0], [0.56, 0], [1.0, 1]], piece: [[0, 0], [0.56, 0], [1.0, 1]], plasma: [[0, 0], [0.6, 0], [5.6, 5.0, 'steady']], torch: [[0, 40], [0.7, 40], [1.25, 0], [4.65, 0], [5.15, 260]], bolt: [[0, 0], [5.5, 0], [5.501, 0.01], [6.4, 1, 'stop'], [6.7, 0.93], [7.0, 1]] }),
};
const T = 8.6, MM = (...v) => v.map((n) => n * U);
const JETTED = {
  id: 'waterjet', eyebrow: 'Waterjet', title: text('Side plate', `${CUE_WORK}[6].label`), line: text('The aluminum side plate was then cut on a waterjet, and its parts fit.', `${CUE_WORK}[6].value`),
  leader: null, duration: T, travel: [0, CUT], caption: [2.0, 8.2], hold: 5.0,
  camera: { ...see(-14, 47, [0, 0, 0], 480, 300, [330, 480]), path: [{ t: CUT, ...see(-64, 42, [44, 26, 106], 144, 96, [94, 112]) }, { t: 0.5, ...see(-64, 42, [44, 26, 106], 144, 96, [94, 112]) },
    { t: 0.51, ...view(-24, 19), aim: poolAt(-40, -60, 235), span: MM(3000, 2840), phoneSpan: MM(2900, 3000), lens: 28, cut: true, phone: { ...view(-26, 20) } }, { t: 1.6, ...view(-20, 20), aim: poolAt(-40, -60, 235), span: MM(2900, 2780), phoneSpan: MM(2800, 2900), lens: 28, phone: { ...view(-30, 22) } },
    { t: 3.1, ...see(-12, 44, [-24, -4, 0], 570, 350, [330, 480], { phoneShift: [24 * U, 0] }), phone: { ...view(-72, 46) } }, { t: 5.75, ...see(-8, 46, [-24, 0, 0], 550, 340, [320, 470], { phoneShift: [24 * U, 0] }), phone: { ...view(-76, 48) } }, { t: 5.76, ...see(-58, 42, [146, 44, 168], 164, 110, [104, 124]), cut: true }, { t: T, ...see(-64, 42, [146, 44, 168], 144, 96, [94, 112]) }] },
  pose: [], lines: [], clear: [grain(['plasma_table', 'torch'], [0, 0.45]), grain(['test_bolt'], [0, 0.4], [6.4, 6.7])],
  channels: run(T, { scene: flip(SCENE.plasma, [0.5, SCENE.jet]), piece: [[0, 1], [0.45, 0], [0.5, 0], [0.51, 1], [5.5, 1], [5.75, 0], [5.76, 0], [6.1, 1]], bolt: flip(1, [0.42, 0], [6.4, 0.01]).concat([[7.0, 0.01], [7.7, 1]]), bed: [[0, 1], [0.45, 0], [0.5, 0], [0.501, 1], [5.5, 1], [5.75, 0]], jet: [[0, 0], [0.55, 0], [T, T - 0.55, 'steady']], bridge: [[0, 1], [1.7, 1], [2.3, 0]], jetHead: [[0, 1], [5.6, 1], [6.1, 0]], jetNear: [[0, 0], [1.6, 0], [2.9, 1]] }),
};
const BENT = {
  id: 'cover', eyebrow: 'Sheet metal', title: text('Cover and clear side', `${CUE_WORK}[7].label`), line: text('The steel top was bent from sheet; the clear side is laser-cut acrylic.', `${CUE_WORK}[7].value`),
  leader: null, duration: 4.8, travel: [0, CUT], caption: [0.6, 4.4], hold: 2.6,
  camera: { ...see(-30, 24, [70, 0, 70], 470, 260, [420, 400]), path: [{ t: CUT, ...see(-64, 42, [146, 44, 168], 144, 96, [94, 112]) }, { t: 0.45, ...see(-64, 42, [146, 44, 168], 144, 96, [94, 112]) }, { t: 0.46, ...see(-36, 26, [40, 0, 120], 640, 400, [470, 560]), cut: true }, { t: 2.4, ...see(-32, 24, [60, 0, 88], 520, 320, [430, 460]) }, { t: 4.8, ...see(-28, 22, [70, 0, 78], 450, 250, [410, 380]) }] },
  pose: [], lines: [], clear: [grain(['test_bolt'], [0, 0.35]), grain(['cover'], null, [0.5, 0.9]), grain(['clear'], null, [3.0, 3.6])],
  channels: run(4.8, { scene: flip(SCENE.jet, [0.45, SCENE.cover]), piece: [[0, 1], [0.4, 0]], bolt: at(0.35, 1, 0), bend1: [[0, 0], [1.1, 0], [1.75, 1]], bend2: [[0, 0], [1.75, 0], [2.4, 1]], bend3: [[0, 0], [2.4, 0], [3.05, 1]] }),
};
const [ax, ay, az] = LATHE.axis, BAR = [ax + LATHE.face + 78, ay, az];
const TURNED = {
  id: 'cue', eyebrow: 'Lathe', title: text('Turning the cue', `${CUE_WORK}[2].label`), line: text('I turned the cue from solid 6061 aluminum on a lathe. Its far end had no support, so one diameter from end to end was the challenge.', `${CUE_WORK}[2].value`),
  phoneLine: text('I turned the cue from solid 6061 aluminum on a lathe. Its far end had no support', `${CUE_WORK}[2].value`),
  leader: null, duration: 11.4, travel: [0, CUT], caption: [0.6, 11.0], hold: 8.6,
  camera: { ...see(-14, 22, BAR, 270, 150, [226, 220]), path: [{ t: CUT, ...see(-28, 22, [70, 0, 78], 450, 250, [410, 380]) }, { t: 0.45, ...see(-28, 22, [70, 0, 78], 450, 250, [410, 380]) }, { t: 0.46, ...see(-30, 26, BAR, 320, 190, [250, 250]), cut: true }, { t: 2.2, ...see(-14, 20, BAR, 262, 146, [222, 220]) }, { t: 5.0, ...see(-10, 14, BAR, 256, 142, [220, 216]) }, { t: 11.4, ...see(-6, 12, BAR, 250, 140, [218, 214]) }] },
  pose: [], lines: [], clear: [grain(['cover'], [0, 0.4]), grain(['chuck', 'turning_tool'], null, [0.5, 0.9])],
  channels: run(11.4, { scene: flip(SCENE.cover, [0.45, SCENE.lathe]), made: [[0, 0], [0.46, 0], [0.9, 1]], spin: [[0, 0], [0.9, 0], [10.9, 210, 'steady'], [11.4, 214, 'stop']], turn: [[0, 0], [1.2, 0], [4.9, 1, 'steady'], [7.0, 1], [7.05, 1.0005], [10.0, 2, 'steady']], back: [[0, 0], [4.95, 0], [7.0, 1], [7.05, 1], [7.051, 0]] }),
  overlays: [pool(['gauge'], [5.0, 5.4], [10.9, 11.3])],
};
const BLOCK = [MILL.at[0], MILL.at[1] - 10, MILL.at[2] - 14];
const MILLED = {
  id: 'base', eyebrow: 'Mill', title: text('Milling the cue base', `${CUE_WORK}[3].label`), line: text('I machined the aluminum cue base on a conversational mill.', `${CUE_WORK}[3].value`),
  leader: null, duration: 9.0, travel: [0, CUT], caption: [0.6, 8.6], hold: 6.0,
  camera: { ...see(-24, 40, BLOCK, 158, 112, [126, 140]), path: [{ t: CUT, ...see(-6, 12, BAR, 250, 140, [218, 214]) }, { t: 0.45, ...see(-6, 12, BAR, 250, 140, [218, 214]) }, { t: 0.46, ...see(-34, 32, [0, -6, 70], 240, 170, [180, 210]), cut: true }, { t: 2.4, ...see(-26, 44, BLOCK, 170, 122, [134, 150]) }, { t: 9.0, ...see(-14, 48, BLOCK, 152, 110, [122, 138]) }] },
  pose: [], lines: [], clear: [grain(['chuck', 'turning_tool'], [0, 0.4]), grain(['vise', 'vise_jaw'], null, [0.5, 0.9]), grain(['end_mill'], [8.0, 8.4], [0.5, 0.9])],
  channels: run(9.0, { scene: flip(SCENE.lathe, [0.45, SCENE.mill]), made: [[0, 1], [0.4, 0], [0.46, 0], [0.9, 1]], grip: [[0, 7], [0.9, 7], [1.4, 0]], seconds: [[0, 0], [9.0, 9.0, 'steady']], raise: [[0, 40], [1.2, 40], [1.8, 0], [7.8, 0], [8.4, 46]], mill: [[0, 0], [1.8, 0], [7.8, 1, 'steady']], rate: at(0.1, 1, 1 / 6) }),
};
const BONDED = {
  id: 'assembly', eyebrow: 'Assembly', title: text('Joining cue and base', `${CUE_WORK}[4].label`), line: text('Epoxy alone holds the cue in its base.', `${CUE_WORK}[4].value`),
  leader: null, duration: 8.4, travel: [0, CUT], caption: [0.6, 4.6], hold: 3.0,
  camera: { ...see(-30, 22, [-118, 0, 20], 190, 106, [160, 136]), path: [{ t: CUT, ...see(-14, 48, BLOCK, 152, 110, [122, 138]) }, { t: 0.45, ...see(-14, 48, BLOCK, 152, 110, [122, 138]) }, { t: 0.46, ...see(-40, 24, [-124, 0, 20], 215, 120, [170, 150]), cut: true }, { t: 3.2, ...see(-30, 20, [-118, 0, 20], 186, 104, [160, 136]) }, { t: 5.0, ...JOIN.apart }, { t: 8.4, ...JOIN.whole }] },
  pose: [], lines: [], explode: { whole: [[0, 0], [3.9, 0], [3.901, 1], [5.0, 1], [7.7, 0]] },
  clear: [grain(['vise', 'vise_jaw'], [0, 0.4]), grain(['cue'], null, [0.5, 0.9]), grain(['epoxy'], [3.0, 3.6], [0.5, 0.9]), grain(LAUNCHER.filter((name) => name !== 'cue'), null, [4.0, 4.8])],
  channels: run(8.4, { scene: flip(SCENE.mill, [0.45, SCENE.join], [3.95, SCENE.launcher]), made: [[0, 1], [0.4, 0], [0.5, 0], [0.501, 1]], gap: [[0, 44], [1.1, 44], [2.8, 0]], glue: flip(0, [0.45, 1], [3.7, 0]) }),
};
const LAST = shot({ t: 4.2, from: PULLED, back: 4.9, home: 6.0 });
const SHOOT = {
  id: 'shot', eyebrow: 'Working prototype', title: text('Working build', `${PAGE}engineering.checks[0][3]`), line: text('Working cue-loading and release mechanism with laser aiming and adjustable shot strength.', `${PAGE}summary[1][1]`),
  leader: null, duration: 8.0, travel: [0, CUT], caption: [0.7, 6.8], hold: 4.6,
  camera: { ...see(-24, 17, [-250, 0, 70], 1080, 460, [900, 640]), path: [{ t: CUT, ...JOIN.whole }, { t: 1.9, ...see(-24, 17, [-250, 0, 70], 1080, 460, [900, 640]) }, { t: 5.8, ...see(-26, 18, [-240, 0, 70], 1060, 452, [900, 640]) }, { t: 7.2, ...JOIN.whole }] },
  returnHome: [6.9, 7.9], pose: [], lines: [], clear: [grain(['ball'], [5.7, 6.0], [0.4, 0.8])],
  channels: run(8.0, { table: [[0, 0], [0.3, 0], [1.2, 1], [5.6, 1], [6.5, 0]], ball: joined([[0, 0], [0.3, 0], [0.301, 1], [4.29, 1], [5.7, 1 + ROLL, 'stop'], [6.05, 1 + ROLL], [6.051, 0]]), laser: [[0, 0], [1.0, 0], [1.7, 1], [5.4, 1], [5.8, 0]], rocker: [[0, 0], [1.6, 0], [1.8, ROCK], [3.7, ROCK], [3.9, 0]],
    rack: joined([[0, REST.rack], [1.8, REST.rack], [3.7, PULLED]], LAST.rack), lift: joined([[0, 0]], LAST.lift), held: joined([[0, 1]], LAST.held), cue: joined([[0, PULLED + HOOK]], LAST.cue, [[6.9, FRONT], [7.0, REST.cue]]), bend1: at(0.05, 1, 0), bend2: at(0.05, 1, 0), bend3: at(0.05, 1, 0), plasma: at(0.05, now.plasma, 0), torch: at(0.05, now.torch, 0), jet: at(0.05, now.jet, 0), bed: at(0.05, 0, 1), piece: at(0.05, 0, 1), bridge: at(0.05, 0, 1), jetHead: at(0.05, 0, 1), jetNear: at(0.05, 1, 0),
    turn: at(0.05, 2, 0), spin: at(0.05, now.spin, 0), back: at(0.05, 0, 0), mill: at(0.05, 1, 0), seconds: at(0.05, 9, 0), rate: at(0.05, now.rate, 1), raise: at(0.05, now.raise, 0) }),
};

// The beats are written at an easy pace and shown a little quicker: every moment of a beat times one number.
function paced(beat, by) {
  const t = (v) => +(v * by).toFixed(4), window = (w) => (w ? w.map(t) : w), keys = (list) => list.map(([time, ...rest]) => [t(time), ...rest]), each = (all) => Object.fromEntries(Object.entries(all).map(([name, list]) => [name, keys(list)]));
  return { ...beat, duration: t(beat.duration), travel: window(beat.travel), caption: window(beat.caption), hold: t(beat.hold), ...(beat.returnHome ? { returnHome: window(beat.returnHome) } : {}), camera: { ...beat.camera, path: beat.camera.path.map((key) => ({ ...key, t: t(key.t) })) }, channels: each(beat.channels), ...(beat.explode ? { explode: each(beat.explode) } : {}),
    ...(beat.clear ? { clear: beat.clear.map((own) => ({ ...own, out: window(own.out), ...(own.in ? { in: window(own.in) } : {}) })) } : {}), ...(beat.overlays ? { overlays: beat.overlays.map((own) => ({ ...own, draw: window(own.draw), out: window(own.out) })) } : {}) };
}
const away = (parts, axis, distance) => ({ parts, axis, distance: distance * U });
export const EXPLODE = Object.freeze({ whole: { stagger: 0.25, members: [away(['battery'], [0, -1, 0], 150), away(['clear'], [0, -1, 0], 92), away(['laser'], [0, 0, 1], 150), away(['cover'], [0, 0, 1], 104), away(['trigger'], [0, 0, 1], 52), away(['motor', 'switch', 'rocker'], [0, 1, 0], 130), away(['side'], [0, 1, 0], 70), away(['floor', 'slide'], [0, 0, -1], 40), away(['front'], [-1, 0, 0], 30)] } });
const DESIGN = [GOAL, PACKAGE, DRIVE, TUBING, HOOKED, SHOTS, LASER, PROTOTYPES], FABRICATION = [PLATE, JETTED, BENT, TURNED, MILLED, BONDED, SHOOT];
export const TOUR = Object.freeze({
  key: 'pool', id: 'pool-20261229', subject: 'pool-cue launcher', title: 'Pool Sniper',
  sourceMotion: false, rig: RIG, toolkit: withLive(toolkit), parts: {}, explode: EXPLODE, assets: Object.freeze({ ...JET_MACHINE.assets, sets: [['waterjet']], parts: JET_MACHINE.parts }),
  footprint: Object.freeze({ x0: 0.1, x1: 0.9, y0: 0.1, y1: 0.9 }),
  chapters: Object.freeze([{ id: 'design', label: 'Design', from: 0 }, { id: 'fabrication', label: 'Fabrication', from: DESIGN.length }]),
  beats: Object.freeze([...DESIGN, ...FABRICATION].map((beat) => paced(beat, 0.9))),
});
export default TOUR;
