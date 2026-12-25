import { degrees, during } from '../../page/motion.mjs';

// The airframe never moves. The propellers run up and down first, as on the card before this one; then the front bay opens and the front pack comes up out of it.
// Travel is in the aircraft's own millimetres, within what project-model-tour-javelin-rig-20261223.js moves and tools/javelin-20261223/check.mjs has swept.
// clearance.mjs beside this file plays these same poses.
const MM = 2.8 / 543.7, up = (mm) => [0, 0, mm * MM];
// Two whole turns, so that they stop as they stood: peak about 14 degrees a frame. Neighbours turn opposite ways, each blade's leading edge first.
const MOTORS = [['top_left', 1, [43.8, -91.31, 244.16]], ['bottom_left', -1, [43.8, -91.31, 61.54]], ['bottom_right', 1, [43.8, 91.31, 61.54]], ['top_right', -1, [43.8, 91.31, 244.16]]];
export default {
  frames: 150, fps: 60, mode: 'assembly',
  what: 'The four propellers run up and down on their motors, neighbours turning opposite ways; then the six cover screws come out, the cover lifts off the front bay and the front battery pack rises out of it, over the flight controller and its wiring. The airframe stands still.',
  pose(t, { pick }) {
    const spin = during(t, 0, .64), screws = during(t, .22, .42), cover = during(t, .34, .88), pack = during(t, .52, .96), off = during(t, .42, .49), folded = during(t, .48, .55);
    if (spin > 0 && spin < 1) for (const [quarter, way, axle] of MOTORS) pick(`group:bell_${quarter}`, `group:propeller_${quarter}`, `group:nut_${quarter}`).turn([1, 0, 0], degrees(720 * way * spin), axle.map((mm) => mm * MM));
    if (screws > 0) pick('group:cover_screws').move(up(14 * screws));
    if (cover > 0) pick('group:cover', 'group:cover_screws').move(up(118 * cover));
    // The pack is unplugged first: the straps and its joined leads go, its own leads lie folded across its front and rise with it.
    if (off > 0) pick('group:pack_straps', 'group:pack_leads_1').fade(1 - off);
    if (folded > 0) pick('name:pack_lead_red_1', 'name:pack_lead_black_1', 'name:pack_plug_1').show(true).fade(folded);
    if (pack > 0) pick('group:pack_1').move(up(55 * pack));
  },
};
