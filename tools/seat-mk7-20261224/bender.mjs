// The sheet bender's loaded parts, in millimetres: a magnetic brake of the kind seen in the shop, unbranded. The machine's axes: x along
// the bend, y away from the operator, z up; the leaf's hinge is y 0, z 0, the bed's top z 0. The clamp bars' own z 0 is their under side and
// their own y 0 their working edge. What is from published drawings, what from the shop's picture and what is schematic: README.md.
import { BENDER } from '../../project-model-tour-sheet-bender-20261224.js';
import { box, join, lathe, prism, put, rounded, shifted, solid } from './solids.mjs';

const HALF = 660;
// a length along x of a section drawn in [y, z]
const run = (section, x0, x1, options = {}) => put(solid(prism(section, [], x0, x1, { soften: 0.5, ...options })), { x: [0, 1, 0], y: [0, 0, 1], z: [1, 0, 0] });
const rod = (a, b, r, steps = 28, crease = 25) => { const d = b.map((v, k) => v - a[k]), l = Math.hypot(...d), z = d.map((v) => v / l), side = Math.abs(z[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0], y0 = [z[1] * side[2] - z[2] * side[1], z[2] * side[0] - z[0] * side[2], z[0] * side[1] - z[1] * side[0]], m = Math.hypot(...y0), y = y0.map((v) => v / m), x = [y[1] * z[2] - y[2] * z[1], y[2] * z[0] - y[0] * z[2], y[0] * z[1] - y[1] * z[0]]; return put(lathe([[0, 0], [r - 0.7, 0], [r, 0.7], [r, l - 0.7], [r - 0.7, l], [0, l]], steps, { crease }), { origin: a, x, y, z }); };

function bed() {
  // the magnet's poles, bright and ground flat, with three dark slots between them
  const poles = [[1.2, 27], [41, 84], [98, 141], [155, 182]], slots = [[27, 41], [84, 98], [141, 155]];
  const top = join(...poles.map(([a, b]) => run([[a, -16], [b, -16], [b, 0], [a, 0]], -HALF + 6, HALF - 6, { soften: 0.35 }))), dark = join(...slots.map(([a, b]) => run([[a + 0.02, -16], [b - 0.02, -16], [b - 0.02, -0.7], [a + 0.02, -0.7]], -HALF + 6.5, HALF - 6.5, { soften: 0 })));
  const beam = run([[1.2, -16.03], [1.2, -150], [26, -190], [158, -190], [182, -166], [182, -16.03]], -HALF + 6, HALF - 6, { soften: 2 }), caps = join(...[1, -1].map((s) => { const x = [s * (HALF - 5.97), s * (HALF + 5)].sort((a, b) => a - b); return run([[0.4, -1.5], [0.4, -153], [25, -194], [160, -194], [185, -168], [185, -1.5]], x[0], x[1], { soften: 1 }); }));
  // one pedestal on a wide foot with two splayed feet
  const column = put(solid(prism(rounded([[-150, 32, 10], [150, 32, 10], [150, 152, 10], [-150, 152, 10]], 15), [], -BENDER.working + 78, -190.03, { soften: 0.8 })), {});
  const foot = (s) => put(solid(prism(rounded([[-254, -BENDER.working + 14, 6], [438, -BENDER.working + 14, 6], [438, -BENDER.working + 34, 6], [170, -BENDER.working + 78, 14], [14, -BENDER.working + 78, 14], [-254, -BENDER.working + 34, 6]], 15), [], -32, 32, { soften: 1.5 })), { origin: [s * 384, 0, 0], x: [0, 1, 0], y: [0, 0, 1], z: [1, 0, 0] });
  const cross = box([-351.9, 40, -BENDER.working + 22], [351.9, 144, -BENDER.working + 77.9], 3), pads = join(...[1, -1].flatMap((s) => [-222, 406].map((y) => shifted(lathe([[0, 0], [24, 0], [24, 8], [19, 14], [0, 14]], 32), [s * 384, y, -BENDER.working]))));
  return { 'Bed top, ground steel': top, 'Bed slots, black resin': dark, 'Bed, dark slate paint': join(beam, caps, column, foot(1), foot(-1), cross), 'Grips and knobs, black': pads };
}

function leaf() { // drawn with its bending face level, y toward the operator negative
  const face = run([[-0.3, 0], [-46, 0], [-46, -15], [-12, -15], [-0.3, -5]].reverse(), -HALF + 6, HALF - 6, { soften: 0.35 }); // the bright face the sheet lies on
  const extension = run([[-46.03, -0.02], [-78, -0.02], [-78, -26], [-46.03, -26]].reverse(), -HALF + 6, HALF - 6, { soften: 0.8 });
  const frame = run([[-14, -15.03], [-46, -15.03], [-46, -26.03], [-76, -26.03], [-76, -46], [-52, -52], [-52, -150], [-76, -156], [-76, -172], [-26, -172], [-14, -158]].reverse(), -HALF + 6, HALF - 6, { soften: 1 });
  const across = (z0, z1) => box([-HALF + 26, -58, z0], [HALF - 26, -52.03, z1], 0.5), upper = across(-64.5, -53.5), front = across(-125, -64.52), lower = across(-148.5, -125.02), screws = join(...[-600, -300, 0, 300, 600].flatMap((x) => [-71, -118.5].map((z) => put(lathe([[0, 0], [5.2, 0], [5.2, 1.6], [3.4, 3], [0, 3]], 20), { origin: [x, -58.02, z], x: [1, 0, 0], y: [0, 0, 1], z: [0, -1, 0] }))));
  // two handles in brackets on its lower edge, hanging down
  const brackets = join(...[1, -1].map((s) => box([s * 430 - 23, -100, -171], [s * 430 + 23, -76.03, -112], 3))), bars = join(...[1, -1].map((s) => rod([s * 430, -88, -171.03], [s * 430, -128, -420], 11))), grips = join(...[1, -1].map((s) => rod([s * 430, -128.16, -421], [s * 430, -146.4, -534.5], 15, 32)));
  return { 'Bed top, ground steel': face, 'Clamp bar, steel': extension, 'Leaf, dark steel': join(frame, brackets, screws), 'Leaf band, dark red paint': upper, 'Leaf front, cream paint': front, 'Leaf band, red paint': lower, 'Handles, bright steel': bars, 'Grips and knobs, black': grips };
}

function bar(long, knobs) { // a loose steel bar with a bevelled working edge, its top painted, the paint worn
  const h = long / 2, steel = run([[0, 0], [118, 0], [122, 4], [122, 26], [25, 26], [0, 3]], -h, h, { soften: 0.35 }), paint = run([[25.6, 26.02], [121.4, 26.02], [121.4, 31], [117, 35], [34, 35]], -h + 0.6, h - 0.6, { soften: 0.6 });
  const at = knobs.map((x) => [x, 74, 35.02]), balls = join(...at.map((p) => shifted(lathe([[0, 14.03], [7, 14.03], ...Array.from({ length: 13 }, (unused, k) => { const t = -Math.PI / 2 + 0.5 + (Math.PI - 0.5) * k / 12; return [16 * Math.cos(t) + (k === 12 ? -16 * Math.cos(t) : 0), 29 + 16 * Math.sin(t)]; })], 32), p))), stems = join(...at.map((p) => shifted(lathe([[0, 0], [9, 0], [9, 5], [5.2, 6], [5.2, 14], [0, 14]], 28), p)));
  return { 'Clamp bar, steel': steel, 'Clamp bar, worn mustard': paint, 'Grips and knobs, black': balls, 'Handles, bright steel': stems };
}

const node = (name, meshes) => ({ name, children: Object.entries(meshes).map(([material, mesh]) => ({ material, mesh })) });
export const benderNodes = () => [node('bender-bed', bed()), node('bender-leaf', leaf()), node('bender-bar-long', bar(BENDER.long, [-560, 560])), node('bender-bar-short', bar(BENDER.short, [0]))];
