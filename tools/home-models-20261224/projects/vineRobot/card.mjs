import { during } from '../../page/motion.mjs';
import { KIT, MM, PARTS } from '../../../../project-model-tour-vineRobot-spool-20261223.js';

// The published card's story on the new model: the cloth body turns itself out of the round outlet, and inside, the spool lets it out. The growth is the
// package's stored movement; the spool turns as the tour's does (its own reel, project-model-tour-vine-spool-20261223.js), softly seen through the wall.
// Everything that grows takes cloth twice: once for the wall that stands, once for the film on its way to the tip.
// The black strip that ties the body's end to the spool stays inside from this side: it lies between the spool and the outlet, behind the
// converter's plate, and comes to the tip only with the last of the body, long after this pass. The cover does not show it, so neither does the card.
export const GROWS = 1.72 / MM, SPOOL = [18.567 * MM, 0, 0];   // the tip's way in millimetres (the package's motionReport, 0.07 to 1.79), and the spool's axis
export const grown = (t) => during(t, .02, .96);
const round = KIT.vines[0], first = round.table.from, angle = (paid) => round.reel.solve(first + paid).angle;
export const turned = (t) => angle(2 * GROWS * grown(t)) - angle(0);
export const SPOOL_PARTS = PARTS.spool;
export default {
  frames: 150, fps: 60, mode: 'extension',
  what: 'The cloth body turns itself inside out from the round outlet while the spool inside the pail lets it out. Growth, folds and the inner film are schematic.',
  progress: grown,
  pose(t, { pick }) { const by = turned(t); if (by) pick(SPOOL_PARTS.map((name) => `name:${name}`)).turn([0, 0, 1], by, SPOOL); },
};
