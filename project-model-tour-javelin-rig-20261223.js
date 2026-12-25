// The Javelin's parts and the ways they really move (tools/javelin-20261223/README.md): plain numbers, no three.js.
// A tour keeps the channels below and asks, for each node of the package, where it stands; the package's own opening motion and
// the clearance sweep (tools/javelin-20261223/check.mjs) use the same function, so what is checked is what is drawn.
//
//   const rig = createJavelinRig(manifest.nodes);
//   rig.pose('propeller_top_left', { spin: { top_left: 90 }, propellers: 1 })   -> { position, quaternion, visible }
//
// Channels, all 0 (closed, still, whole) when left out:
//   screws, cover    0 to 1  the six cover screws out of their holes; the cover straight up (the screws, once out, go with it)
//   nose             0 to 1  the nose forward with all that is fixed in it, the packs strapped to its floor, and the cover
//   tail_screws, tail 0 to 1 the four tail screws out along their own axes; the tail straight back with transmitter and antenna
//   quarters         0 to 1  the four wing quarters straight out, each along its own span (or { top_left: 0.4, ... })
//   packs            0 to 1  both packs out through the open cover: the front one up (0 to 0.3) and forward (0.3 to 0.6), then the rear
//                            one forward (0.4 to 0.7) and up (0.7 to 1); they end over the bay, end to end (with cover 1 above them).
//                            At 0 their leads are plugged in and the straps are on; at anything more both are away and each pack's own plug hangs before it
//   nuts, propellers 0 to 1  nut and washer off the shaft, then the propeller
//   motor_screws     0 to 1  the four screws of each motor back, out of its foot, in the wing's own hollows
//   motors           0 to 1  motor, bell, propeller and nut forward off the wing (after motor_screws; its leads run through the wing: hide leads_<quarter>)
//   tubes            0 to 1  the wing tubes out of their passages, toward the body's axis (only with quarters 1, nose 1 and packs 1, and without
//                            the speed controllers, which go in after the tubes: hide esc_<quarter>)
//   spin             degrees, or { top_left: degrees, ... }: bell, shaft, propeller, washer and nut about the motor's own axis. Multiply by
//                    TURNS: neighbours turn opposite ways, each blade's leading edge first
//   bench            true: the stand and its strap are shown;  strap  false: without the strap;  stand  0 to 1  the stand away downward
//                    (only without the strap, which goes round the body, and with the propellers off). The lower propellers reach
//                    the stand's foot: on it they are off, or stand as in ON_STAND, and are never turned.
//   jig              true: the tube jig is shown;  feed  0 to 1  the long tube through its hole
//   parts            { group: false } hides a group (leads_top_left, flight_controller, transmitter, esc_top_left, ...). For a look into the empty nose
//                    hide vent_shades too: four thin black shades behind the vents, a drawing aid
export const UNITS_PER_MM = 2.8 / 543.7;
export const QUARTERS = ['top_left', 'bottom_left', 'bottom_right', 'top_right'];
// how far each goes, in millimetres
export const TRAVEL = { screws: 14, cover: 95, nose: 120, tail_screws: 16, tail: 95, quarters: 75, packUp: 62, packForward: 107.93, nuts: 34, propellers: 26, motor_screws: 11, motors: 45, tubes: 104, stand: 130, feed: 60 };
// the propellers as photographed on the stand: clear of its foot
export const ON_STAND = { bench: true, spin: { top_left: 99, bottom_left: 85, bottom_right: 59, top_right: 80 } };
// which way each motor turns so that its propeller pulls forward: read off the photographed blades (1: clockwise seen from the front)
export const TURNS = { top_left: 1, bottom_left: -1, bottom_right: 1, top_right: -1 };
const D = Math.SQRT1_2, SPAN = { top_left: [0, -D, D], bottom_left: [0, -D, -D], bottom_right: [0, D, -D], top_right: [0, D, D] };
// What is on board (tools/javelin-20261223/onboard.mjs): the packs are strapped to the nose's floor and go with it, as do their leads and all wiring as
// far as the joints; each speed controller (esc_<quarter>) goes with its wing quarter.
const RIDES_ONBOARD = { ...Object.fromEntries(['pack_1', 'pack_2', 'power_board', 'power_leads', 'pack_leads_1', 'pack_leads_2', 'pack_straps', 'capacitor', 'receiver', 'nose_wiring', 'inserts'].map((group) => [group, 'nose'])), remote_id: 'tail', tail_wiring: 'tail' };
// With the packs in their places their leads are joined to the aircraft's and the straps are round the front one; a pack on its way has its leads folded across its front.
const JOINED = new Set(['pack_leads_1', 'pack_leads_2', 'pack_straps']), FOLDED = /^pack_(lead_red|lead_black|plug)_/;
// The names of these parts for a tour's lists (the ones with a place in it from before keep their old names and are not repeated here).
const COLOURS = ['white', 'purple', 'green', 'blue', 'yellow', 'red', 'black'];
export const ONBOARD = Object.freeze({
  bay: Object.freeze(['flight_controller_gold', 'flight_controller_caps', ...['', '_gold', '_metal', '_chips', '_caps', '_coil'].map((k) => `power_board${k}`), ...['red', 'black', 'plugs', 'pins', 'sleeves', 'solder'].map((k) => `power_${k}`), ...['', '_band', '_end', '_red', '_black', '_solder'].map((k) => `capacitor${k}`), 'receiver', 'receiver_parts', 'receiver_antenna', 'airspeed_plug', 'airspeed_tubes', 'inserts', 'insert_bores', ...COLOURS.map((c) => `wires_${c}`)]),
  packs: Object.freeze(['pack_strip_1', 'pack_balance_1', 'pack_strip_2', 'pack_balance_2']),
  joined: Object.freeze([...[1, 2].flatMap((n) => ['red', 'black', 'plug'].map((k) => `pack_joined_${k}_${n}`)), 'pack_straps']),
  folded: Object.freeze([1, 2].flatMap((n) => [`pack_lead_red_${n}`, `pack_lead_black_${n}`, `pack_plug_${n}`])), // (these have had a place in the lists before)
  tail: Object.freeze(['transmitter_lead', 'remote_id', 'remote_id_parts', ...['red', 'black', 'yellow', 'blue'].map((c) => `tail_wires_${c}`)]),
  controller: Object.freeze(['board', 'pads', 'chips', 'caps', 'metal', 'leads', 'red', 'black', 'signal'].map((k) => `esc_${k}`)), // and _<quarter>
});
const RIDES = { nose: 'nose', vent_shades: 'nose', cover: 'nose', cover_screws: 'nose', battery: 'nose', flight_controller: 'nose', gnss: 'nose', airspeed_sensor: 'nose', camera: 'nose', pitot: 'nose', tail: 'tail', tail_screws: 'tail', transmitter: 'tail', antenna: 'tail', ...RIDES_ONBOARD };
const smooth = (k) => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };
const each = (value, quarter) => (value && typeof value === 'object' ? value[quarter] || 0 : value || 0);
const times = ([a, b, c, d], [x, y, z, w]) => [a * w + d * x + b * z - c * y, b * w + d * y + c * x - a * z, c * w + d * z + a * y - b * x, d * w - a * x - b * y - c * z];

export function createJavelinRig(nodes) {
  const rest = new Map(nodes.map((node) => [node.name, { group: node.group, position: node.transform.position, quaternion: node.transform.quaternion, visible: node.visible !== false }]));
  return { nodes: rest, pose(name, channels = {}) {
    const node = rest.get(name); if (!node) return null;
    const c = channels, { group } = node, quarter = QUARTERS.find((q) => group.endsWith(q)), kind = quarter ? group.slice(0, -quarter.length - 1) : group, by = [0, 0, 0], T = TRAVEL;
    const go = (axis, mm) => { for (let k = 0; k < 3; k++) by[k] += axis[k] * mm; };
    let turn = 0, visible = node.visible;
    if (RIDES[group] === 'nose') go([-1, 0, 0], T.nose * (c.nose || 0));
    if (RIDES[group] === 'tail') go([1, 0, 0], T.tail * (c.tail || 0));
    if (group === 'cover' || group === 'cover_screws') go([0, 0, 1], T.cover * (c.cover || 0));
    if (group === 'cover_screws') go([0, 0, 1], T.screws * (c.screws || 0));
    if (group === 'tail_screws') go(SPAN[QUARTERS[Number(name.at(-1)) - 1]], T.tail_screws * (c.tail_screws || 0));
    if (group === 'pack_1' || group === 'pack_2') {
      const k = c.packs || 0, first = group === 'pack_1';
      go([0, 0, 1], T.packUp * smooth((k - (first ? 0 : 0.7)) / 0.3)); go([-1, 0, 0], T.packForward * smooth((k - (first ? 0.3 : 0.4)) / 0.3));
    }
    if (quarter) {
      go(SPAN[quarter], T.quarters * each(c.quarters, quarter));
      if (kind === 'tubes') go(SPAN[quarter], -T.tubes * each(c.tubes, quarter));
      if (kind === 'motor_screws') go([1, 0, 0], T.motor_screws * each(c.motor_screws, quarter));
      if (kind === 'motor' || kind === 'bell' || kind === 'propeller' || kind === 'nut') go([-1, 0, 0], T.motors * each(c.motors, quarter));
      if (kind === 'nut') go([-1, 0, 0], T.nuts * each(c.nuts, quarter) + T.propellers * each(c.propellers, quarter));
      if (kind === 'propeller') go([-1, 0, 0], T.propellers * each(c.propellers, quarter));
      if (kind === 'bell' || kind === 'propeller' || kind === 'nut') turn = each(c.spin, quarter);
    }
    if (group === 'stand' || group === 'strap') { if (group === 'stand') go([0, 0, -1], T.stand * (c.stand || 0)); visible = !!c.bench && (group === 'stand' || c.strap !== false); }
    if (group === 'jig' || group === 'jig_tube') { visible = !!c.jig; if (group === 'jig_tube') go([0, 1, 0], T.feed * (c.feed || 0)); }
    if (JOINED.has(group)) visible = !c.packs; else if (FOLDED.test(name)) visible = !!c.packs;
    if (c.parts?.[group] === false) visible = false;
    const half = turn * Math.PI / 360, quaternion = turn ? times([Math.sin(half), 0, 0, Math.cos(half)], node.quaternion) : node.quaternion;
    return { position: node.position.map((v, k) => v + by[k] * UNITS_PER_MM), quaternion, visible };
  } };
}

// The package's own motion, 0 to 1: the aircraft opens along its real directions and closes again. (The motors stand still: the
// aircraft has not flown, and nothing here may read as a flight.)
export function openingChannels(progress) {
  const up = (from, to) => smooth((progress - from) / (to - from)), way = (a, b, c, d) => up(a, b) * (1 - up(c, d));
  return { screws: way(0.02, 0.1, 0.9, 0.98), cover: 0.62 * way(0.08, 0.24, 0.76, 0.92), nose: 0.36 * way(0.18, 0.36, 0.64, 0.82), tail_screws: way(0.12, 0.2, 0.8, 0.88), tail: 0.44 * way(0.18, 0.36, 0.64, 0.82), quarters: 0.32 * way(0.26, 0.42, 0.58, 0.74) };
}
