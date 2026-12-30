// STRETCH GOAL: the hall round the tester and its light, from the pictures all games share (light-hall.js). Two of them: one from where the eye is while one plays,
// close to the sample and as soft as a lens held so near throws it, one from where one stands before the machine, sharp. A point (x, y, z) of the machine is
// (7.15 + x, 21.4 - z, y) in the hall.
import { loadHall } from './light-hall.js';

// what the light falls on: a white part of the tester in full light is just white, and the machine's lamps are brighter than it
export const FILM = Object.freeze({ white: 1.60, contrast: 0.15, colour: 1.0 });
const mix = (a, b, u) => a + (b - a) * u;

export async function hallRound(ctx) {
  const hall = await loadHall(ctx, ['stretch', 'stretch-far']), room = hall.backdrop({ origin: [7.15, 21.4, 0], turn: 0, unit: 1, exposure: FILM, blur: [1.1, 0], last: true });
  // What steel, lacquer and film mirror: this hall, paler and darker than it is (else its green wall paints every piece of steel), and panels of light of the machine's own. One bright strip (with a paler one round it, so that it fades out) and dark walls:
  // that is what makes a round bar look like steel. The first stands at the player's left when one is close, a little to the right when one stands before the machine; the second gives the far edge its line, the third, overhead, draws a line along whatever lies: the rod, the bars, the folds of the bellows.
  const mirror = hall.mirror({ turn: 0, much: 0.55, calm: 0.55, lamps: [{ at: [3.0, 1.6, 2.5], size: [0.42, 7], light: 15 }, { at: [3.3, 1.6, 2.75], size: [1.7, 7], light: 3.2 }, { at: [-2.2, 1.4, -2.7], size: [0.45, 6], light: 6 }, { at: [1.4, 4, 0.3], size: [7, 0.6], light: 9 }] });
  return { mesh: room.mesh, mirror, wide(v) { hall.between(0, 1, v); room.light = mix(1.0, 1.16, v); room.look.y = mix(0.30, 0, v); room.material.uniforms.lhPlain.value = v < 0.001 ? 1 : 0; /* (the soft one needs no smoothing: one look instead of four) */ } }; // (close by the hall is a little calmer and darker than the sample; before the start the interface lays its shade over it, so it is given back brighter)
}
