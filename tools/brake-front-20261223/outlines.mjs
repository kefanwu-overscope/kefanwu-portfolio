// The front rotor's outline (V3, whose numbers are the site's own module) and its five earlier versions, from numbers. Millimetres, in the disc's own plane, a mounting seat
// at angle 0 (on +u). Every shape is written as its sizes, read off the versions' own CAD (README.md says how closely it fits).
import { arc, circle, clean, polar, rounded } from './solids.mjs';
import { rotorRings } from '../../project-model-tour-brake-outline-20270107.js';

export const THICKNESS = 4.75;            // 0.187 in: the plate the disc was cut from
export const OUTSIDE = 95.25;             // 7.5 in across
export const SEATS = Object.freeze({ count: 6, radius: 43.4975, open: 5.3975 }); // six open seats: half rounds on this radius
// The rim's 24 waves, 3 mm deep: highest at the seats' own angle and every 15 degrees from it.
export const WAVES = Object.freeze({ count: 24, depth: 3 });

const D = Math.PI / 180, cosine = (steps) => Array.from({ length: steps }, (unused, k) => polar(OUTSIDE - WAVES.depth / 2 + WAVES.depth / 2 * Math.cos(WAVES.count * 2 * Math.PI * k / steps), 360 * k / steps));
const row = (radius, r, count, phase) => ({ radius, r, count, phase });

// bore: between two seats the inside opens into a pocket. side: the angle from a seat's middle to the pocket's side; toe and fillet:
// the radii at the tooth's end and at the pocket's bottom; pocket: its radius (none: a plain bore).
// holes: rows of round holes; openings: rows of angular ones, their corners [radius, angle from the opening's own middle].
export const VERSIONS = Object.freeze([
  { id: 'mk7', label: 'Mk.7', bore: null, holes: [row(69.85, 4.7625, 18, 0), row(81.39, 4.7625, 18, 12.935), row(85.725, 4.7625, 18, 3.202)] },
  { id: 'diamond', label: 'Diamond openings', bore: { side: 12.918, toe: 2.54, fillet: 2.54, pocket: 58.42 }, openings: [
    { count: 38, phase: 0, r: 0.762, corners: [[63.27, 0], [67.17, 2.14], [71.73, 0], [67.17, -2.14]] },
    { count: 38, phase: 7.391, r: 0.762, corners: [[70.4, 1.12], [76.55, -1.89], [81.39, 0.75]] },
    { count: 38, phase: -7.391, r: 0.762, corners: [[70.4, -1.12], [76.55, 1.89], [81.39, -0.75]] },
    { count: 38, phase: 180 / 38, r: 0.762, corners: [[78.76, 0], [82.81, 2.005], [90.85, 0], [82.81, -2.005]] },
    { count: 38, phase: 0, r: 1.27, corners: [[80.62, 0], [90.81, 2.47], [92.79, 0], [90.81, -2.47]] }] },
  { id: 'small-holes', label: '540 small holes', bore: { side: 13.683, toe: 2.54, fillet: 2.54, pocket: 52.144 }, holes: [
    [56.44, 1.923], [58.94, 1.143], [62.54, 2.131], [65.02, 1.27], [68.89, 2.348], [71.57, 1.397], [75.49, 2.572], [78.17, 1.524], [82.35, 2.807], [85.62, 1.651], [89.46, 3.05], [91.82, 1.778]]
    .map(([radius, r], k) => row(radius, r, 45, k % 2 ? 4 : 0)) },
  { id: 'fallback', label: '60-hole fallback', bore: { side: 16, toe: 0, fillet: 5.08, pocket: 57.404 }, holes: [row(75, 4.5, 30, 6), row(86, 4.5, 30, 0)] },
  { id: 'design-review', label: 'Design review rotor', waves: true, bore: { side: 13.6828, toe: 2.38, fillet: 2.38, pocket: 52.1439 }, holes: [row(61.8, 5.08, 24, 0), row(73.4, 5.08, 24, 7.5), row(85, 5.08, 24, 0)] },
  { id: 'v3', label: 'V3', outline: rotorRings },
]);
export const version = (id) => VERSIONS.find((v) => v.id === id);

// One seat's half round on the disc's side, from its lower corner to its upper: open towards the axle.
const seatEnds = () => { const { radius, open } = SEATS, a = 2 * Math.asin(open / 2 / radius) / D; return [polar(radius, -a), polar(radius, a), a]; };
export const SEAT_HALF_ANGLE = seatEnds()[2];
function boreRing(bore, seatStep, arcStep) {
  const { count, radius } = SEATS, [, , a] = seatEnds(), out = [], at = (r, degrees) => polar(r, degrees);
  for (let k = 0; k < count; k++) {
    const middle = 360 * k / count, next = middle + 360 / count;
    out.push(...arc(at(radius, middle), at(radius, middle - a), at(radius, middle + a), 1, seatStep));
    if (!bore) { out.push(...arc([0, 0], at(radius, middle + a), at(radius, next - a), 1, arcStep)); continue; }
    const { side, toe, fillet, pocket } = bore, lean = toe ? Math.asin(toe / (radius + toe)) / D : 0, root = Math.asin(fillet / (pocket - fillet)) / D;
    const up = (s, base) => { // the half of the pocket next to a seat, from the seat outward (s: +1 after the seat, -1 before the next)
      const t = (r, degrees) => at(r, base + s * degrees), line = [];
      if (toe) line.push(...arc([0, 0], t(radius, a), t(radius, side - lean), s, arcStep), ...arc(t(radius + toe, side - lean), t(radius, side - lean), t(Math.sqrt((radius + toe) ** 2 - toe ** 2), side), -s, 10));
      else line.push(...arc([0, 0], t(radius, a), t(radius, side), s, arcStep));
      line.push(...arc(t(pocket - fillet, side + root), t(Math.sqrt((pocket - fillet) ** 2 - fillet ** 2), side), t(pocket, side + root), s, 10));
      return line;
    };
    out.push(...up(1, middle), ...arc([0, 0], at(pocket, middle + side + root), at(pocket, next - side - root), 1, arcStep), ...up(-1, next).reverse());
  }
  return clean(out, 1e-3);
}
// A version as rings: { outer, bore, openings }. detail: facets to a hole (circle steps by radius), to a seat, round the rim.
export function rings(id, { hole = (r) => (r > 4 ? 40 : r > 2 ? 20 : 14), seatStep = 5, arcStep = 4, rim = 480, round = 180, corner = 25 } = {}) {
  const v = version(id), openings = [];
  if (v.outline) { const own = v.outline(); return { outer: own.outer, bore: own.inner, openings: own.openings }; } // (its own facets)
  for (const { radius, r, count, phase } of v.holes || []) for (let k = 0; k < count; k++) { const angle = phase + 360 * k / count; openings.push(circle(polar(radius, angle), r, hole(r), angle * D)); }
  for (const { count, phase, r, corners } of v.openings || []) for (let k = 0; k < count; k++) openings.push(rounded(corners.map(([radius, angle]) => [...polar(radius, angle + phase + 360 * k / count), r]), corner));
  return { outer: v.waves ? cosine(rim) : circle([0, 0], OUTSIDE, round), bore: boreRing(v.bore, seatStep, arcStep), openings };
}
