// The kit guitar in pieces: which parts of the published package belong together, where each piece lies on the bench, its seat, the way in, its holes, and what
// turns about what. Numbers only: no THREE, no page. The rules (kit-core.js) and the picture read the same table.
//
// FRAME. Everything is in the package's own axes in millimetres of the drawing (times U: the package's units): x from the bridge to the nut, y across the
// strings (the thick one at the largest y), z out of the front. The body never moves: it lies on the bench, whose top is at z = BENCH. A piece lies `at` [x, y]
// (the middle of its `box`) with a `turn` of 0 to 3 quarters against its seat, counter-clockwise seen from the front.
// The computer (`wide`) shows x to the right, the upright phone (`tall`) x upwards: the bench is laid out twice, the guitar's own numbers stay the same.
//
// Everything about the guitar itself is measured from the package (tools/play-tests/kit-parts.test.mjs measures again); places on the bench, ways and the
// two bars are ours, and tools/studio-play-20270119/kit-clear.mjs carries every piece along its way through the package's own shapes.
export const U = 0.0028, BENCH = -22.2, BARS = 30; // (BARS: how high the two bars are on which a plate waits for its pickup)

// ---- the pieces ----
// nodes: names in the package. box: its outline from above at its seat. low: its lowest point there. host: what it is fastened to. fix: its packet.
// way: from hanging over the bench to the seat, offsets from the seat. half: seats after half a turn as well (its shape is the same; measured).
// raise: the cover has two posts for its screws that would run through the controls, so it cannot be pushed in along the bench: the guitar is lifted this
// far, the cover goes under it, and the guitar is set down on it.
const piece = (name, nodes, box, low, host, fix, way, more = {}) => Object.freeze({ name, nodes: Object.freeze(nodes.split(' ')), box: Object.freeze(box), low, host, fix, way: Object.freeze(way.map(Object.freeze)), half: false, ...more });
const above = [[0, 0, 60], [0, 0, 0]];
export const PIECES = Object.freeze({
  front: piece('Neck pickup', 'neck_pickup front_base', [142.4, -41, 157.6, 41], 7.4, 'guard', '1', [[42, 0, 48], [42, 0, -9], [0, 0, -9], [0, 0, 0]], { half: true }),
  rear: piece('Bridge pickup', 'rear_pickup rear_base rear_poles', [17.2, -34.8, 57.9, 36.5], 7.8, 'bridge', '2', [[0, 80, 48], [0, 80, -9], [0, 0, -9], [0, 0, 0]]),
  guard: piece('Pickguard', 'pickguard_clear pickguard_edge', [-25, -106, 176, 62], 22.3, 'body', 'A', above, { bars: [[-22, -103, 173, -91], [70, 45, 173, 57]] }),
  bridge: piece('Bridge', 'baseplate barrels set_screws tension', [-30.7, -37, 62, 37], 22.3, 'body', 'B', above, { bars: [[-27, -37, -15, 37], [59.5, -37, 71.5, 37]] }),
  controls: piece('Control panel', 'control_plate lever lever_tip knob_volume knurl_volume knob_tone knurl_tone index_tone pots pot_shafts', [4, -104, 166, -72], 1.2, 'guard', 'C', above),
  jack: piece('Output jack', 'jack_barrel jack_shoulder', [-17.7, -89.7, -0.3, -72.3], 4, 'guard', 'D', [[0, -48, 48], [0, -48, -12], [0, 0, -12], [0, 0, 0]], { half: true, round: true }),
  shield: piece('Cover', 'protection', [-25, -106, 172, -66], -22.2, 'guard', 'E', [[0, -78, 20], [0, -78, -33.4], [0, 0, -33.4], [0, 0, 0]], { raise: 33.4 }),
  neck: piece('Neck', 'neck head head_scarf fingerboard fret_01 fret_02 fret_03 fret_04 fret_05 fret_06 fret_07 fret_08 fret_09 fret_10 fret_11 fret_12 fret_13 fret_14 fret_15 fret_16 fret_17 fret_18 fret_19 fret_20 fret_21 fret_22 dots nut posts keys', [178.6, -53.8, 836.5, 55], -2.4, 'body', null, above),
});
export const IDS = Object.freeze(Object.keys(PIECES));
export const FIXED = Object.freeze(['body', ...Array.from({ length: 10 }, (unused, i) => `foil_${i}`)]); // lies on the bench from the start: the printed body with its copper
export const middle = (id) => { const [a, b, c, d] = PIECES[id].box; return [(a + c) / 2, (b + d) / 2]; };
export const sizeOf = (id, turn = 0) => { const [a, b, c, d] = PIECES[id].box; return turn % 2 ? [d - b, c - a] : [c - a, d - b]; };
// The package holds the tour's workshop too (a printer, a laser, a sheet of stock): 28 parts that a play drops as soon as it has the model.
export const WORKSHOP = Object.freeze(['bed', 'fill', 'nozzle', 'rail', 'honey', 'laser', 'beam', 'stock']); // (the package's `group`)

// ---- the packets and what is in them ----
// kind: spring (sets a pickup's height), screw, nut. at: the holes in the guitar's frame. node: the package's names, k from 0. long: the part's length.
// head: the height of the head's top at its seat (the tip of the screwdriver). of: the piece it holds, in: what it goes into.
const packet = (kind, of, node, at, long, head, more = {}) => Object.freeze({ kind, of, node, at: Object.freeze(at.map(Object.freeze)), long, head, ...more });
export const PACKETS = Object.freeze({
  1: packet('spring', 'front', 'bolt_1_', [[150, -38], [150, 38]], 20.3, 27, { coil: 'coil_1_', bag: 0 }),
  2: packet('spring', 'rear', 'bolt_2_', [[52, -5], [31, 26], [21, -14]], 18.7, 25.5, { coil: 'coil_2_', bag: 1 }),
  A: packet('screw', 'guard', 'bolt_A_', [[74, 47], [119, 56], [169, 46], [160, -49], [106, -48]], 12.7, 27, { bag: 2, nodes: ['bolt_A_0', 'bolt_A_1', 'bolt_A_2', 'bolt_A_4', 'bolt_A_3'] }), // (once round the edge)
  B: packet('screw', 'bridge', 'bolt_B_', [[-7, -32.4], [-7, -10.8], [-7, 10.8], [-7, 32.4]], 14.7, 25.5, { bag: 3, first: true }), // first: all of them started before one is tightened
  C: packet('screw', 'controls', 'bolt_C_', [[11, -88], [158.5, -88]], 8.6, 28.3, { bag: 4 }),
  D: packet('nut', 'jack', 'jack_nut', [[-9, -81]], 4, 29.3, { bag: 5, nodes: ['jack_nut'] }),
  E: packet('screw', 'shield', 'bolt_E_', [[50, -69.15], [136, -69.15]], 13.8, 27, { bag: 6 }),
});
export const LETTERS = Object.freeze(Object.keys(PACKETS));
export const nodeOf = (letter, k) => PACKETS[letter].nodes?.[k] || PACKETS[letter].node + k;
export const BAG = Object.freeze({ size: Object.freeze([54.8, 72.8]), label: Object.freeze([0, 11.5]), parts: Object.freeze(['film', 'zip', 'folds', 'paper']) }); // bag0_film ...: about their own middle, from z = 0 up; hidden in the package, letters are ours

// ---- the leads ----
// Three leads with a plug each go into three sockets under the pickguard, from the side of the smaller x. `mouth`: where the plug's nose is when it meets the
// socket; from there it is pushed PUSH further until it clicks. The package draws both pickup leads yellow and the jack's white: yellow goes into either
// yellow socket. `tuck`: the sockets hang on their own short leads from the control panel; held in by this much they pass the pickguard's opening. `mark`: the letter that the interface shows at both ends (no such mark is on the kit).
export const LEADS = Object.freeze({
  front: Object.freeze({ mark: '1', colour: 'yellow', nodes: Object.freeze(['front_lead_hot', 'front_lead_return', 'front_plug']), socket: Object.freeze(['front_socket', 'front_tail_hot', 'front_tail_return']), tuck: Object.freeze([0, -9]), mouth: Object.freeze([95.9, -78.2, -5.7]), leaves: Object.freeze([64, -71, 4]) }),
  rear: Object.freeze({ mark: '2', colour: 'yellow', nodes: Object.freeze(['rear_lead_hot', 'rear_lead_return', 'rear_plug']), socket: Object.freeze(['rear_socket', 'rear_tail_hot', 'rear_tail_return']), tuck: Object.freeze([0, 0]), mouth: Object.freeze([65.9, -85.2, -4.7]), leaves: Object.freeze([37, -74, 4]) }),
  jack: Object.freeze({ mark: 'D', colour: 'white', nodes: Object.freeze(['jack_lead_hot', 'jack_lead_return', 'jack_plug']), socket: Object.freeze(['jack_socket', 'jack_tail_hot', 'jack_tail_return']), tuck: Object.freeze([13, 0]), mouth: Object.freeze([5.9, -86.2, -4.7]), leaves: Object.freeze([-1.4, -83.5, 0]) }),
});
export const LEAD_IDS = Object.freeze(Object.keys(LEADS));
export const PUSH = 8, PLUG = 5.9; // mm from the mouth to the click; how long a plug is
// Plugs are moved in a plane that leans from the bench in front of the guitar up to the sockets: [x, s], s from 0 (on the bench) to SLOPE (at the sockets).
const FOOT = [-150, BENCH + 3.2], HEAD = [-83.5, -5]; export const SLOPE = Math.hypot(HEAD[0] - FOOT[0], HEAD[1] - FOOT[1]);
export const onSlope = ([x, s]) => { const t = s / SLOPE; return [x, FOOT[0] + (HEAD[0] - FOOT[0]) * t, FOOT[1] + (HEAD[1] - FOOT[1]) * t]; };
export const mouthOf = (id) => [LEADS[id].mouth[0], SLOPE]; // in that plane

// ---- strings, posts and keys ----
// String k: 0 is the thick one. Its free end is drawn from the saddle over the nut to its own post. The published string_1 to string_6 are these, 1 the thick one.
export const SADDLE = Object.freeze([0, 1, 2, 3, 4, 5].map((k) => Object.freeze([0, 27 - 10.8 * k]))), NUT_X = 646.8;
export const NUT = Object.freeze([0, 1, 2, 3, 4, 5].map((k) => Object.freeze([NUT_X, 17.29 - 6.92 * k])));
export const POSTS = Object.freeze([0, 1, 2, 3, 4, 5].map((k) => Object.freeze([677.7 + 25 * k, 17.5 - 7.2 * k])));
// A key: its shaft lies along y at z = KEY_Z, its button sticks out of the head's side. (posts and keys are one mesh each in the package, six pieces in the order of k.)
export const KEYS = Object.freeze(POSTS.map(([x, y]) => Object.freeze([x, y + 30.1]))), KEY_Z = 2.1;
export const KNOBS = Object.freeze({ volume: Object.freeze([90, -88]), tone: Object.freeze([30, -88]), lever: Object.freeze([126.4, -88, 20.5]) }); // knobs turn about z, the lever about y through this point (guitar-map.js, LEVER)

// ---- the bench ----
// Slots that pieces are dealt to, so that no two goes look alike. turns: the quarters a piece may lie at in that slot.
const at = (x, y) => Object.freeze([x, y]);
export const BENCHES = Object.freeze({
  wide: Object.freeze({
    right: at(1, 0), up: at(0, 1),
    guard: Object.freeze({ at: at(-187, 8), turns: [0, 2] }), neck: Object.freeze({ at: at(236, 174), turns: [0, 2] }),
    small: Object.freeze([at(286, 52), at(388, 52), at(490, 52), at(-232, -152)]), long: Object.freeze([at(462, -48), at(462, -108)]), longTurns: [0, 2],
    packets: Object.freeze(Array.from({ length: 7 }, (unused, i) => at(-124 + 66 * i, -196))), packetTurn: 0, coil: at(-196, 178), driver: at(470, -176),
  }),
  tall: Object.freeze({
    right: at(0, -1), up: at(1, 0),
    guard: Object.freeze({ at: at(354, 62), turns: [0, 2] }), neck: Object.freeze({ at: at(302, 224), turns: [0, 2] }),
    small: Object.freeze([at(14, 118), at(122, 118), at(302, -92), at(406, -92)]), long: Object.freeze([at(112, -142), at(354, -172)]), longTurns: [0, 2],
    packets: Object.freeze(Array.from({ length: 7 }, (unused, i) => at(-106, 205 - 66 * i))), packetTurn: 3, coil: at(508, 106), driver: at(506, -72),
  }),
});
export const SMALL = Object.freeze(['front', 'rear', 'bridge', 'jack']), LONG = Object.freeze(['controls', 'shield']);
// The loose plugs lie in a row on the bench in front of the guitar, in the leads' plane.
export const PLUG_ROW = Object.freeze([at(20, 6), at(62, 6), at(104, 6)]);

// ---- what the camera shows ----
// (`stand`: a plate on its two bars, wherever it lies: its box comes from the rules, lookOf.)
// box [x0, y0, x1, y1] on the plane z, pitch over the bench and yaw in degrees (0: from the side of `down` on the screen); px: pixels a millimetre at 1440 x 900
// and 390 x 844, what the simulated players and the reach of a finger go by (the scene measures its own).
const look = (box, pitch, yaw, px, z = 0) => Object.freeze({ box: Object.freeze(box), pitch, yaw, px, z });
export const LOOKS = Object.freeze({
  wide: Object.freeze({
    bench: look([-300, -240, 572, 240], 62, 0, 1.52, BENCH), guard: look([-32, -112, 182, 68], 56, 0, 3.6, 25), stand: look([0, 0, 0, 0], 56, 0, 3.4, 12), bridge: look([-52, -56, 108, 56], 54, 0, 5, 25),
    leads: look([-36, -146, 176, -14], 24, -4, 5, 0), strings: look([-40, -112, 840, 70], 60, 0, 1.5, 30), head: look([606, -76, 846, 60], 58, 0, 4.2, 20), whole: look([-40, -112, 840, 70], 40, -13, 1.5, 10),
  }),
  tall: Object.freeze({
    bench: look([-148, -236, 636, 282], 66, 0, 0.75, BENCH), guard: look([-32, -112, 182, 68], 60, 0, 1.95, 25), stand: look([0, 0, 0, 0], 60, 0, 1.9, 12), bridge: look([-60, -62, 90, 62], 60, 0, 2.7, 25),
    leads: look([-24, -150, 140, -66], 24, 90, 2.2, 0), strings: look([-40, -120, 330, 90], 62, 0, 1.45, 30), head: look([600, -78, 850, 86], 60, 0, 2.1, 20), whole: look([-40, -112, 840, 70], 66, 0, 0.62, 20),
  }),
});
// On an upright phone a thumb cannot travel along the whole guitar: the first REACH mm of its way carry the string's end to the nut, the camera riding along;
// from there on the end moves with the thumb.
export const GEAR = Object.freeze({ wide: null, tall: 96 });
export const along = (layout, a) => { const g = GEAR[layout]; if (!g) return a; if (a <= 0) return a; return a < g ? a * NUT_X / g : NUT_X + a - g; };
export const alongBack = (layout, x) => { const g = GEAR[layout]; if (!g || x <= 0) return x; return x < NUT_X ? x * g / NUT_X : x - NUT_X + g; };

// ---- small sums ----
export const spin = ([x, y], turn) => [[x, y], [-y, x], [-x, -y], [y, -x]][((turn % 4) + 4) % 4];
export const chance = (seed, k) => { let x = (Math.imul(seed | 0, 374761393) + Math.imul(k | 0, 668265263)) | 0; x = Math.imul(x ^ (x >>> 13), 1274126177); x ^= x >>> 16; return (x >>> 0) / 4294967296; };
const dealt = (list, seed, k) => { const out = [...list]; for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(chance(seed, k + i) * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; } return out; };
// Where everything lies at the start of a go. The same seed lays the same bench; the two layouts are dealt alike.
export function deal(layout, seed) {
  const b = BENCHES[layout], lies = {}, quarter = (k, list) => list[Math.floor(chance(seed, k) * list.length)];
  lies.guard = { at: [...b.guard.at], turn: quarter(11, b.guard.turns) }; lies.neck = { at: [...b.neck.at], turn: quarter(12, b.neck.turns) };
  dealt(SMALL, seed, 20).forEach((id, i) => { lies[id] = { at: [...b.small[i]], turn: id === 'jack' ? 0 : quarter(30 + SMALL.indexOf(id), [0, 1, 2, 3]) }; });
  dealt(LONG, seed, 40).forEach((id, i) => { lies[id] = { at: [...b.long[i]], turn: quarter(50 + i, b.longTurns) }; });
  const packets = {}; dealt(LETTERS, seed, 60).forEach((letter, i) => { packets[letter] = [...b.packets[i]]; });
  const plugs = {}; dealt(LEAD_IDS, seed, 80).forEach((id, i) => { plugs[id] = [...PLUG_ROW[i]]; });
  return { pieces: lies, packets, plugs };
}
// How a piece stands in the picture: shift and turn of its parts, whose own numbers are those of the seat. `lift`: how far over the seat's height.
export function standing(id, { at: [x, y], turn, lift = 0 }) { const [cx, cy] = middle(id), [a, b] = spin([cx, cy], turn); return { x: x - a, y: y - b, z: lift, angle: turn * Math.PI / 2 }; }
export const restLift = (id) => (PIECES[id].bars ? BENCH + BARS - PIECES[id].low : BENCH - PIECES[id].low); // on the bench, a plate on its two bars
export const carried = ([x, y], id, { at, turn }) => { const [cx, cy] = middle(id), [a, b] = spin([x - cx, y - cy], turn); return [at[0] + a, at[1] + b]; }; // a point of the seat's frame, on a piece that lies elsewhere
