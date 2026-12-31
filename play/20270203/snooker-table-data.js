// Pool Sniper, the snooker table: its sizes, its pockets with round jaws, its balls, cloth, cushions and cue, and where the balls stand. Settings for the
// physics in pool-physics.js; no THREE, no DOM, no clock. The frame is the same: x along the table, y across it (left when one looks up the table), z up.
// The baulk end is at -x, the black at +x.
//
// Where the numbers come from: [B] the book, Official Rules of the Games of Snooker and English Billiards, WPBSA, 2024-25, section 1; [M] measured on a snooker
// table with a high-speed camera: Mathavan, Jackson and Parkin, Am. J. Phys. 77 (2009) 788, and the cushion of the same three, Proc. IMechE C 224 (2010) 1863;
// [P] typical or chosen for play. The book leaves the pockets to templates that are not published, so everything about them is [P]. More in pool.md.
import { inPlay, line, makePhysics } from './pool-physics.js';
import { makeShots, turnTo } from './pool-shots.js';

const IN = 0.0254, RAD = Math.PI / 180;

export const BALL = Object.freeze({
  radius: 0.02625, // 52.5 mm across [B]
  mass: 0.142, // kg [P: usual sets weigh about this much; the book only wants them alike within 3 g]
  bounce: 0.95, contact: 0.00025, soft: 0.02, // as the pool balls [P]
});
export const CLOTH = Object.freeze({
  slide: 0.21, // a thicker, napped cloth holds a sliding ball a little more than the pool cloth's 0.2 [M: 0.178 to 0.245]
  roll: 0.0128, // [M: 0.0127 to 0.0129]
  spin: 10, bounce: 0.5, still: 0.05, // as on the pool table [P]
});
export const CUSHION = Object.freeze({
  height: 0.036, // the nose over the bed [M]
  bounce: 1, fade: 0.4, firm: 3.73, rub: 0.14, // a rolling ball springs back with 0.92 of a speed of 1 m/s, 0.90 of 2, 0.80 of 3.5, as measured from 0.3 to 3.5 m/s to within 0.03 m/s (at 1.5: 0.04) [M]; harder than that [P]
  parts: 80,
});

// ---- the table ----
const HX = 3.569 / 2, HY = 1.778 / 2; // 11 ft 8 1/2 in by 5 ft 10 in between the cushions' faces [B]
export const TABLE = Object.freeze({
  halfLength: HX, halfWidth: HY, nose: CUSHION.height,
  baulk: -HX + 0.737, d: 0.292, // the baulk-line, 29 in from the bottom cushion's face, and the radius of the D, 11 1/2 in [B]
  headString: -HX + 0.737, // the same line under the name that the shared code knows
  // mouth: how wide it is between the jaws where they run into the pocket; round: the radius with which the cushions curve into it; turn: by how much they turn;
  // shelf: from the crossing of the cushions' lines (corner) or from the cushion's line (middle) to where a ball falls; hole: the radius of that edge. All [P].
  corner: Object.freeze({ mouth: 0.086, round: 0.060, turn: 43 * RAD, shelf: 0.010, hole: 0.052 }),
  side: Object.freeze({ mouth: 0.095, round: 0.045, turn: 82 * RAD, shelf: 0.022, hole: 0.056 }),
  jaw: Object.freeze({ height: 0.036, bounce: 0.99 }), // the jaws are of the same rubber, cut back underneath: a ball that meets one hard springs across to the other and out again, a slow one drops [P]
  depth: 0.15, over: 0.03, // as the pool table [P]
});

// The cushions run straight as far as the pockets, turn round a corner with a radius and go on into the pocket. A round corner is a circle that both straight
// parts touch, so a ball can only meet the piece of it that is really there.
const { POCKETS, CUSHIONS, TIPS } = (() => {
  const pockets = [], cushions = [], tips = [], { corner: c, side: s, jaw } = TABLE, LONG = 0.075;
  // from: where the straight cushion ends; along: the way it runs there, towards the pocket; into: square to it, into the cushion; back: the point the jaw's face looks at
  const turn = (from, along, into, { round, turn: by }, back) => {
    const x = from[0] + into[0] * round, y = from[1] + into[1] * round, cos = Math.cos(by), sin = Math.sin(by); tips.push(Object.freeze({ x, y, round, height: jaw.height, bounce: jaw.bounce }));
    const end = [x + round * (along[0] * sin - into[0] * cos), y + round * (along[1] * sin - into[1] * cos)], way = [along[0] * cos + into[0] * sin, along[1] * cos + into[1] * sin];
    cushions.push(line('jaw', end, [end[0] + way[0] * LONG, end[1] + way[1] * LONG], back, jaw));
  };
  const set = c.mouth / Math.SQRT2 + c.round * (Math.SQRT2 - 1); // from the crossing of the lines to where the curve begins
  const wide = s.mouth / 2 + s.round * Math.sin(s.turn); // the same from the middle of the long side
  for (const [sx, sy] of [[-1, -1], [-1, 1], [1, 1], [1, -1]]) {
    const deep = (c.shelf + c.hole) / Math.SQRT2, x = sx * (HX + deep), y = sy * (HY + deep);
    pockets.push(Object.freeze({ kind: 'corner', x, y, hole: c.hole, ox: sx / Math.SQRT2, oy: sy / Math.SQRT2, mouth: Object.freeze([sx * HX, sy * HY]) }));
    turn([sx * (HX - set), sy * HY], [sx, 0], [0, sy], c, [x, y]); turn([sx * HX, sy * (HY - set)], [0, sy], [sx, 0], c, [x, y]);
  }
  for (const sy of [-1, 1]) {
    const y = sy * (HY + s.shelf + s.hole); pockets.push(Object.freeze({ kind: 'side', x: 0, y, hole: s.hole, ox: 0, oy: sy, mouth: Object.freeze([0, sy * HY]) }));
    for (const sx of [-1, 1]) { turn([sx * wide, sy * HY], [-sx, 0], [0, sy], s, [0, y]); cushions.push(line('nose', [sx * wide, sy * HY], [sx * (HX - set), sy * HY], [0, 0], CUSHION)); }
  }
  for (const sx of [-1, 1]) cushions.push(line('nose', [sx * HX, -(HY - set)], [sx * HX, HY - set], [0, 0], CUSHION));
  return { POCKETS: Object.freeze(pockets), CUSHIONS: Object.freeze(cushions), TIPS: Object.freeze(tips) };
})();
export { CUSHIONS, POCKETS, TIPS };

// ---- the cue ----
export const CUE = Object.freeze({
  fastest: 7.5, slowest: 0.2, // m/s; the cue ball at full and at the least power, hit in the middle [P: nothing about the real launcher]
  mass: 0.5, miscue: 0.5, widest: 0.62, end: 30, // as in pool [P]
});

export const SNOOKER = makePhysics({ BALL, CLOTH, CUSHION, TABLE, CUE, POCKETS, CUSHIONS, TIPS });
export const { speedOf, ball, strike, advance, playOut } = SNOOKER;
export const { free, clash, within, place, sight, preview } = makeShots(SNOOKER);

// ---- the balls and their places ----
// The cue ball is 0, the reds are 1 to 15 (1 to 6 with six reds), the colours 16 to 21.
export const YELLOW = 16, GREEN = 17, BROWN = 18, BLUE = 19, PINK = 20, BLACK = 21;
export const COLOURS = Object.freeze([YELLOW, GREEN, BROWN, BLUE, PINK, BLACK]);
export const isRed = (id) => id >= 1 && id <= 15, isColour = (id) => id >= YELLOW && id <= BLACK;
export const worth = (id) => (isColour(id) ? id - 14 : isRed(id) ? 1 : 0); // 1 for a red, 2 (yellow) to 7 (black) [B 3.1]
export const NAMES = Object.freeze({ 0: 'Cue ball', 16: 'Yellow', 17: 'Green', 18: 'Brown', 19: 'Blue', 20: 'Pink', 21: 'Black' });
export const nameOf = (id) => (isRed(id) ? 'Red' : NAMES[id] || '');
export const SPOTS = Object.freeze({ // [B 1.1 f]; seen from the baulk end the yellow stands on the right
  [YELLOW]: Object.freeze([TABLE.baulk, -TABLE.d]), [GREEN]: Object.freeze([TABLE.baulk, TABLE.d]), [BROWN]: Object.freeze([TABLE.baulk, 0]),
  [BLUE]: Object.freeze([0, 0]), [PINK]: Object.freeze([HX / 2, 0]), [BLACK]: Object.freeze([HX - 0.324, 0]),
});

// ---- what can be potted from here ----
// How each pocket takes a ball, tried out with this table's own physics (rolling balls at 2 m/s, every 5 degrees off the straight way in; a test tries it again):
// mid, how far beside the middle of the mouth one aims (m, towards the side one comes from less than from the other), and half, how far off that it may run and still drop.
const mm = (list) => Object.freeze(list.map((v) => v / 1000));
export const TAKES = Object.freeze({
  corner: Object.freeze({ mid: mm([0, 3.5, 6.8, 10, 13.3, 16.5, 19.3, 22.5, 24.8, 29.3]), half: mm([27.3, 27.3, 26.5, 24.8, 22.5, 19.8, 16.5, 12.8, 9, 3]) }), // 0 to 45 degrees; the last is a ball that runs along the cushion
  side: Object.freeze({ mid: mm([0, -2, -4, -5.8, -7.5, -9, -10.3, -11.5, -12.3, -12.8, -12.8, -12.8, -12.3]), half: mm([34.8, 34.3, 33.8, 32.5, 30.8, 28.3, 26, 22.8, 19.5, 16, 12, 8, 3.5]) }), // 0 to 60 degrees
});
const read = (list, deg) => { const u = deg / 5, i = Math.floor(u); return i >= list.length - 1 ? (u <= list.length - 0.6 ? list[list.length - 1] : 0) : list[i] + (list[i + 1] - list[i]) * (u - i); };
// Where to send a ball at (x, y) so that it drops into pocket k: { x, y, near: the way there, half: the room to each side }, or null if it cannot go in from there.
export function opening(k, x, y) {
  const p = POCKETS[k], t = TAKES[p.kind], axis = Math.atan2(p.oy, p.ox); let [tx, ty] = p.mouth, half = 0, near = 0;
  for (let i = 0; i < 3; i++) { near = Math.hypot(tx - x, ty - y); if (near < 1e-6) return null; const a = Math.atan2(ty - y, tx - x), off = turnTo(a - axis), deg = Math.abs(off) / RAD, mid = read(t.mid, deg) * Math.sign(off); half = read(t.half, deg); if (half <= 0) return null; tx = p.mouth[0] - Math.sin(a) * mid; ty = p.mouth[1] + Math.cos(a) * mid; }
  return { x: tx, y: ty, near, half };
}
// Every ball of `ids` and every pocket with a free way, the likeliest first. aim: the plain geometric one (no throw, no squirt); window: how far off the aim may be, in radians.
export function chances(balls, ids = null, cue = balls[0]) {
  const list = [], R = BALL.radius, D = 2 * R;
  for (const b of balls) {
    if (b.id === 0 || !inPlay(b) || (ids && !ids.includes(b.id))) continue; const bx = b.x - cue.x, by = b.y - cue.y, straight = Math.hypot(bx, by);
    for (let k = 0; k < POCKETS.length; k++) {
      const t = opening(k, b.x, b.y); if (!t) continue; const ux = (t.x - b.x) / t.near, uy = (t.y - b.y) / t.near; if (bx * ux + by * uy < 0.15 * straight) continue; // (a quick look before the dear one)
      const gx = b.x - ux * D, gy = b.y - uy * D, cx = gx - cue.x, cy = gy - cue.y, far = Math.hypot(cx, cy); if (far < 1e-6 || Math.abs(gx) > HX - R + 0.0005 || Math.abs(gy) > HY - R + 0.0005) continue;
      const cut = (cx * ux + cy * uy) / far; if (cut < 0.2) continue; // no thinner than 78 degrees
      const both = [0, b.id]; if (!free(balls, b.x, b.y, t.x, t.y, both) || !free(balls, cue.x, cue.y, gx, gy, both)) continue;
      list.push({ ball: b.id, pocket: k, aim: Math.atan2(cy, cx), to: Math.atan2(uy, ux), cut: Math.acos(Math.min(1, cut)), near: t.near, far, window: t.half / t.near * D * cut / far });
    }
  }
  return list.sort((a, b) => b.window - a.window || a.ball - b.ball || a.pocket - b.pocket);
}
