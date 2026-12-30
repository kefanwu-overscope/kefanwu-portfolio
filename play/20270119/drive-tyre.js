// The tyre of FULL THROTTLE (drive): how much a slick holds, along and across at once, and how that depends on the load it carries.
// Rules only: no THREE, no DOM, no clock, no Math.random. A game: no figure in here is a measurement or a result of the project.
//   TEXTBOOK  the form everybody uses, or a usual value     CLASS  typical for a small single-seater on 10 inch slicks     PLAY  chosen for play
//
// Slip. The place where the tyre touches moves over the road with (vx, vy), seen from the wheel; its tread is laid down with w r. What is left over, (vx - w r, vy), rubs. That, over the
// faster of the two speeds, is the slip: 0 when it rolls, 1 when it is locked or spins on the spot, and it is never more than that, nor undefined for a car that stands.
// Each tyre is a string that has to be stretched first (relaxation length, TEXTBOOK): `pull` holds how far, in metres, and the slip is read from it. So a tyre answers after some centimetres
// of road and not after some time, and a standing car hangs on four springs: it stays where it is on a slope, without a rule for it.
import { clamp } from './race-core.js';

export const TYRE = Object.freeze({
  radius: 0.23,                 // m, the drawn wheel's
  grip: 1.70, load: 750, fade: 0.13, // force over load at the best slip under `load` N, and how it falls when the tyre carries more (CLASS, its upper end: 2.3 to 2.6 on a test belt, two thirds to three quarters of that on a road: 1.5 to 1.75; a tenth less for each 700 N more)
  shape: 1.35,                  // sin(shape atan(stiff slip)): the Magic Formula with its peak at slip 1 of our scale; far beyond it 85 % are left (TEXTBOOK form; CLASS: 1.3 to 1.4 across, more along). So a slide begins softly, and a hand can catch it
  along: 0.105, across: 0.145, grows: 0.16, // the slip with the most force, along and across (8.3 degrees) under `load`, and how much later it comes with `load` N more (CLASS)
  stretchAlong: 0.12, stretchAcross: 0.26, // m, relaxation lengths (CLASS)
  upright: 110000,              // N/m, how it springs under load (CLASS)
  rolling: 0.018,               // rolling drag over load on asphalt (CLASS)
});
export const STIFF = Math.tan(Math.PI / 2 / TYRE.shape);
export const curve = (slip) => Math.sin(TYRE.shape * Math.atan(STIFF * slip)); // slip 1: the most. Along and across share it as one arrow, so no force ever leaves the circle
export const mostOf = (load, grip = 1) => (load > 0 ? grip * TYRE.grip * load * (1 + TYRE.fade) / (1 + TYRE.fade * load / TYRE.load) : 0); // N
export const widen = (load) => 1 + TYRE.grows * (load / TYRE.load - 1);
// The slip (0 to 1) that gives a share of the most.
export const slipFor = (share) => Math.tan(Math.asin(clamp(share, 0, 1)) / TYRE.shape) / STIFF;

// What the ground is worth. grip: share of the asphalt's. plough: what it takes away from a wheel in it, over its load. bump: m, how uneven it is, half of it up and down.
export const GROUND = Object.freeze({
  road: Object.freeze({ grip: 1, plough: 0, bump: 0 }),
  kerb: Object.freeze({ grip: 0.95, plough: 0, bump: 0.005 }),       // painted concrete (PLAY)
  grass: Object.freeze({ grip: 0.50, plough: 0.07, bump: 0.005 }),   // slicks on dry grass (TEXTBOOK range 0.35 to 0.6)
  gravel: Object.freeze({ grip: 0.58, plough: 0.34, bump: 0.007 }),  // a bed made to stop cars (TEXTBOOK range 0.3 to 0.6 for the drag)
});
