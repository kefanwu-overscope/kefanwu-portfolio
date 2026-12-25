// The circuit's boards for the tour's circuit scene and the electronics box: a stepper driver on its own mini breadboard (used three times),
// its short jumpers in two versions, the controller on a fourth one, the 12 V to 5 V converter and a 2 A fuse holder. They belong to the
// separate pieces (props.mjs hands them on); each lies flat about the middle of its underside: X right, Y up, Z towards the viewer, millimetres.
// Which hole is where comes from project-model-tour-scanner-circuit-20261224.js, which the wires use too. README.md says which size is
// a data sheet's, which is read from photographs and which is assumed. No lettering and no maker's name on any of them.
import { block, crease, cylinder, extrude, join, lathe, map, move, panScrew, roundedRect, tube } from './mesh.mjs';
import { tone } from './slots.mjs';
import { BOARD, CONTROLLER, DRIVER, PITCH, TERMINALS, columnAt, rowAt } from '../../project-model-tour-scanner-circuit-20261224.js';

export const CIRCUIT_GROUPS = Object.freeze({ driver: 'Stepper driver on its mini breadboard, with heat sink, trimmer and capacitor', driver_links: 'Its short jumpers: enable and the three step-size pins to ground, reset to sleep', driver_links_fine: 'The same with the third step-size pin to 3.3 V', controller: 'Controller board on a mini breadboard', converter: '12 V to 5 V converter', fuse: 'In-line 2 A fuse holder', terminals: 'Screw terminals of the 12 V supply' });
export const CIRCUIT_PLACES = Object.freeze({ driver: Object.freeze([110, 0, 40]), driver_links: Object.freeze([160, 0, 40]), driver_links_fine: Object.freeze([190, 0, 40]), controller: Object.freeze([245, 0, 40]), converter: Object.freeze([310, 0, 40]), fuse: Object.freeze([365, 0, 40]), terminals: Object.freeze([395, 0, 40]) });

// Lying flat: a shape drawn on X and Y with Z as its height.
const lie = (mesh) => map(mesh, ([x, y, z]) => [x, z, -y]);
const quarter = (mesh) => map(mesh, ([x, y, z]) => [z, y, -x]); // a quarter turn about up: what lay along X lies along Z
const colour = (hex, ...meshes) => { const mesh = join(...meshes), c = tone(hex); return { ...mesh, color: Array.from({ length: mesh.position.length }, (unused, i) => c[i % 3]) }; };
const C = Object.freeze({ white: '#e9e8e3', groove: '#d3d2cc', hole: '#3a3b3c', black: '#17181a', chip: '#1d1e20', purple: '#2c1547', blue: '#0d2a4e', tan: '#a98c62', stripe: '#8f9295', trimmer: '#e4e3dc', red: '#c8252b', wire: '#1a1a1c', moulded: '#0f1011', mouth: '#0b0b0c',
  gold: '#d8b365', solder: '#ced1d3', alloy: '#cfd2d4', shield: '#c4c7c9' });
// A flat box lying on the board: middle x and z, its sides, from height y0 to y1.
const slab = (x, z, w, d, y0, y1, bevel = 0) => lie(bevel ? extrude([[x - w / 2, -z - d / 2], [x + w / 2, -z - d / 2], [x + w / 2, -z + d / 2], [x - w / 2, -z + d / 2]], [], y0, y1, bevel) : block([x - w / 2, -z - d / 2, y0], [x + w / 2, -z + d / 2, y1]));
const upright = (x, z, r, y0, y1, sides, bevel = 0) => lie(move(cylinder(r, y0, y1, sides, bevel), [x, -z, 0]));

// ---- the mini breadboard: 17 columns along X and two halves of five rows ----
// `under`: a stretch of X and Z that a board covers; the holes under it are not drawn.
function mini(under) {
  const { long, wide, high, gap } = BOARD, X = long / 2, Z = wide / 2, half = (from, to, r) => lie(extrude(roundedRect(-X, from, X, to, r, 3), [], 0.4, high, 0.28)), holes = [];
  for (let c = 1; c <= BOARD.columns; c++) for (const side of [-1, 1]) for (let n = 0; n < 5; n++) {
    const x = columnAt(c), z = side * rowAt(n), a = 0.64, y = high + 0.03;
    if (x > under[0] && x < under[1] && z > under[2] && z < under[3]) continue;
    holes.push({ position: [x - a, y, z + a, x + a, y, z + a, x + a, y, z - a, x - a, y, z - a], index: [0, 1, 2, 0, 2, 3] });
  }
  return [colour(C.white, half(gap / 2, Z, [0.3, 1.1, 1.1, 0.3]), half(-Z, -gap / 2, [1.1, 0.3, 0.3, 1.1])), colour(C.groove, slab(0, 0, long - 0.4, wide - 0.4, 0, high - 3.6)), colour(C.hole, ...holes)];
}
// Two rows of pins through a board: the black strip under it, and on top the pads with their solder.
const strips = (x, zs, n, y0, y1) => zs.map((z) => slab(x, z, n * PITCH, 2.5, y0, y1));
const pads = (at, y) => at.map(([x, z]) => upright(x, z, 0.92, y, y + 0.05, 12));
const solder = (at, y) => at.map(([x, z]) => lie(move(join(cylinder(0.62, y + 0.05, y + 0.5, 8), cylinder(0.34, y + 0.5, y + 1.15, 6)), [x, -z, 0])));

// ---- the stepper driver: logic pins on the left, power pins on the right, the enable and motor-supply end at the back ----
function driver() {
  const { high } = BOARD, { strip, thick, wide, long, middle } = DRIVER, y = high + strip, top = y + thick, s = top + 0.02, pins = Object.values(DRIVER.pins).map(({ side, column }) => [side * rowAt(1), columnAt(column)]);
  const [cx, cz] = DRIVER.capacitor, foot = columnAt(DRIVER.pins.GND.column);
  const dull = join(...mini([middle - long / 2, middle + long / 2, -wide / 2, wide / 2]).map(quarter),
    colour(C.black, ...strips(middle, [-rowAt(1), rowAt(1)], 8, high + 0.02, y).map(quarter)),
    colour(C.purple, slab(0, middle, wide, long, y, top, 0.12)),
    // the chip under the heat sink, the two current-sense resistors at the far end and a few small parts
    colour(C.chip, slab(0, middle + 0.6, 4.5, 9.8, s, s + 1), slab(-2.4, middle + 7.4, 1.7, 3.1, s, s + 0.6), slab(1.2, middle + 7.4, 1.7, 3.1, s, s + 0.6), slab(-3.4, middle - 8.6, 0.8, 1.5, s, s + 0.5)),
    colour(C.tan, slab(3.3, middle - 6.4, 1.3, 2, s, s + 1), slab(3.3, middle - 8.9, 1.3, 0.9, s, s + 0.8), slab(3.8, middle + 7.1, 0.9, 1.6, s, s + 0.7)),
    colour(C.trimmer, slab(-0.6, middle - 7.6, 3.1, 3.1, s, s + 1.2, 0.15)),
    // the capacitor, standing at the motor supply's two pins, with the pale stripe of its minus side
    colour(C.black, upright(cx, cz, DRIVER.canRadius, high + 0.4, high + DRIVER.canHigh, 28, 0.45)),
    colour(C.stripe, stripe(cx, cz, DRIVER.canRadius + 0.02, high + 1.1, high + DRIVER.canHigh - 0.7)));
  const sink = [slab(0, middle + 0.4, 9, 9, s + 1.02, s + 2.4), ...[0, 1, 2, 3].map((k) => slab(-3.9 + 2.6 * k, middle + 0.4, 1.2, 9, s + 2.4, s + 6.1))];
  const bright = join(colour(C.gold, ...pads(pins, top)), colour(C.solder, ...solder(pins, top), ...[-1, 1].map((k) => slab(k * 2.75, middle + 0.6, 1, 9, s, s + 0.35)), upright(-0.6, middle - 7.6, 1.05, s + 1.2, s + 1.42, 16)),
    colour(C.alloy, ...sink, upright(cx, cz, DRIVER.canRadius - 0.75, high + DRIVER.canHigh - 0.01, high + DRIVER.canHigh + 0.06, 24)),
    // (its second lead, from under the can to the ground pin's column)
    colour(C.solder, tube([[cx, high + 0.75, cz + 1.4], [cx, high + 0.75, foot - 0.5], [cx, high + 0.6, foot - 0.1], [cx, high + 0.2, foot], [cx, high - 2, foot]], 0.3, 6)));
  return { dull, bright };
}
function stripe(cx, cz, r, y0, y1) {
  const out = { position: [], index: [] }, n = 6, from = 0.35, to = -0.35;
  for (let k = 0; k <= n; k++) { const a = from + (to - from) * k / n; for (const y of [y0, y1]) out.position.push(cx + r * Math.cos(a), y, cz + r * Math.sin(a)); }
  for (let k = 0; k < n; k++) out.index.push(2 * k, 2 * k + 2, 2 * k + 3, 2 * k, 2 * k + 3, 2 * k + 1);
  return flipIfInward(out, [cx, 0, cz]);
}
const flipIfInward = (mesh, [cx, , cz]) => { const p = (i) => mesh.position.slice(3 * i, 3 * i + 3), [a, b, c] = mesh.index.slice(0, 3).map(p), u = b.map((v, k) => v - a[k]), w = c.map((v, k) => v - a[k]), n = [u[1] * w[2] - u[2] * w[1], 0, u[0] * w[1] - u[1] * w[0]]; return n[0] * (a[0] - cx) + n[2] * (a[2] - cz) > 0 ? mesh : { ...mesh, index: mesh.index.flatMap((v, i, all) => (i % 3 ? [] : [all[i], all[i + 2], all[i + 1]])) }; };
// Short jumpers from one column to the next on the logic side: [hex, from pin, to pin, row]. (The free rows beside the driver are 2, 3 and 4;
// the outermost one is left to the leads that come from the controller.)
function links(list) {
  const { high } = BOARD, arc = (a, b, n) => { const x = -rowAt(n), z0 = columnAt(DRIVER.pins[a].column), z1 = columnAt(DRIVER.pins[b].column), r = (z1 - z0) / 2, y = high + 1; return tube([[x, high - 2, z0], [x, y, z0], ...Array.from({ length: 5 }, (unused, k) => { const t = Math.PI * (k + 1) / 6; return [x, y + 1.1 * r * Math.sin(t), z0 + r - r * Math.cos(t)]; }), [x, y, z1], [x, high - 2, z1]], 0.62, 8); };
  return join(...list.map(([hex, a, b, n]) => colour(hex, arc(a, b, n))));
}

// ---- the controller on its mini breadboard, its USB socket on the left, the digital side at the back ----
function controller() {
  const { high } = BOARD, { strip, thick, wide, long, digital, analogue } = CONTROLLER, y = high + strip, top = y + thick, s = top + 0.02, mid = (digital + analogue) / 2, xs = Array.from({ length: 15 }, (unused, j) => columnAt(j + 2)), pins = [digital, analogue].flatMap((z) => xs.map((x) => [x, z]));
  const usb = (r, grow, x0, x1) => { const w = 8.9 + 2 * grow, h = 3.2 + 2 * grow, outline = roundedRect(-w / 2, -h / 2, w / 2, h / 2, r, 4), solid = extrude(outline, [], x0, x1); return map(solid, ([a, b, x]) => [x, s + 1.62 + b, mid - a]); };
  const dull = join(...mini([-long / 2, long / 2, mid - wide / 2, mid + wide / 2]), colour(C.black, ...strips(0, [digital, analogue], 15, high + 0.02, y)), colour(C.blue, slab(0, mid, long, wide, y, top, 0.12)),
    colour(C.chip, slab(-3.5, mid - 1.2, 4.2, 4.2, s, s + 0.85), slab(-9.3, mid + 3, 3, 3, s, s + 0.9), slab(-8.6, mid - 3.4, 2.4, 1.6, s, s + 0.7), slab(18.6, mid, 4, 10.2, s, s + 0.8)),
    colour(C.tan, slab(-12.6, mid - 4.4, 1, 1.8, s, s + 0.8), slab(-0.6, mid + 4.2, 1.8, 1, s, s + 0.7), slab(-5.6, mid + 4.4, 1.8, 1, s, s + 0.6)),
    colour(C.trimmer, slab(-13.4, mid + 5.2, 1.7, 1.7, s, s + 0.9), slab(1.9, mid - 4.3, 3.2, 2.6, s, s + 0.7)), colour(C.black, upright(1.9, mid - 4.3, 0.75, s + 0.7, s + 1.1, 14)),
    colour(C.mouth, usb(1.1, -0.45, -long / 2 - 1.05, -long / 2 - 0.9)));
  const bright = join(colour(C.gold, ...pads(pins, top)), colour(C.solder, ...solder(pins, top)), colour(C.shield, slab(10.9, mid, 11.2, 10.2, s, s + 1.95, 0.25), usb(1.5, 0, -long / 2 - 1, -long / 2 + 6.4)));
  return { dull, bright };
}

// ---- the converter: a plain black block, its four screw terminals between ribs in front of it, on a plate with a slotted ear at each side ----
function converter() {
  const W = 47, ear = (sign) => [[sign * W / 2 - sign, -17], [sign * (W / 2 + 4.5), -17], [sign * 31.5, -12.5], [sign * 31.5, 2.5], [sign * (W / 2 + 4.5), 7], [sign * W / 2 - sign, 7]], slot = (sign) => roundedRect(sign * 27.6 - 1.7, -9.6, sign * 27.6 + 1.7, -0.6, 1.7, 5), ribs = [-2, -1, 0, 1, 2].map((k) => slab(k * 11.2, 18.4, 1.5, 12.8, 2, 14.6, 0.15));
  const dull = colour(C.moulded, lie(extrude(roundedRect(-W / 2, -26.5, W / 2, 26.4, 0.8, 3), [], 0, 2.4, 0.2)), ...[-1, 1].map((sign) => lie(extrude(ear(sign), [slot(sign)], 0, 2.2, 0.2))), lie(extrude(roundedRect(-W / 2, -11.9, W / 2, 26.4, 1, 3), [], 2.3, 22, 0.5)), slab(0, 18.4, 46.3, 12.8, 2.2, 6.6), slab(0, 13.2, 46.3, 2.2, 6.4, 13.2));
  const screws = [-1.5, -0.5, 0.5, 1.5].flatMap((k) => [slab(k * 11.2, 19.2, 8, 8.6, 6.62, 7.5, 0.12), lie(move(panScrew({ head: 6, high: 2.1, shank: 3, long: 0.8, segments: 18 }), [k * 11.2, -19.4, 7.5]))]);
  return { dull: join(dull, colour(C.moulded, ...ribs)), bright: colour(C.alloy, ...screws) };
}

// ---- the supply's strip of seven screws, along Z, its wires from the right ----
function terminals() {
  const { pitch, long, deep, high } = TERMINALS, mid = (k) => (k - 3) * pitch;
  const dull = colour(C.moulded, slab(0, 0, deep, long, 0, 1.4), slab(-deep / 2 + 1.1, 0, 2.2, long, 1.2, high, 0.2), ...Array.from({ length: 8 }, (unused, k) => slab(0.6, mid(k - 0.5), deep - 1.2, 1.3, 1.2, 5.6, 0.15)));
  const bright = colour(C.alloy, ...Array.from({ length: 7 }, (unused, k) => [slab(0.4, mid(k), 10.4, 7.4, 1.42, 2.2, 0.1), lie(move(panScrew({ head: 5.6, high: 2, shank: 3, long: 0.6, segments: 18 }), [0.2, -mid(k), 2.2]))]).flat());
  return { dull, bright };
}

// ---- a 2 A fuse holder: a smaller copy of the 15 A one in the same machine ----
function fuse() {
  const R = 4.5, ribs = 10, ribbed = (a) => R - 0.28 * (0.5 - 0.5 * Math.cos(ribs * a)), loop = [[0, -15], [2.1, -15], [2.3, -13.4], [3.3, -12.2], [R - 0.35, -11.6], [ribbed, -11], [ribbed, -1.4], [R - 0.2, -0.9], [3.9, -0.5], [3.9, 0.3], [R + 0.25, 0.7], [R + 0.25, 3.1], [R - 0.1, 3.5], [R - 0.1, 11], [R - 0.7, 11.8], [3, 12.6], [2.3, 13.4], [2.1, 15], [0, 15]];
  return colour(C.moulded, map(lathe(loop, 40), ([x, y, z]) => [x, y + R + 0.3, z]));
}

export function circuitPieces() {
  const list = [], put = (group, name, slot, mesh, from, degrees = 33) => list.push({ name, group, rides: 'fixed', slot, mesh: crease(mesh, degrees), at: CIRCUIT_PLACES[group], axes: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], like: null, from, bends: false });
  const two = (group, { dull, bright }, from) => { put(group, `${group}_board`, 'circuitDull', dull, from); put(group, `${group}_metal`, 'circuitMetal', bright, from); };
  two('driver', driver(), 'sizes and pin places from data sheets; heat sink, trimmer and colours from photographs; the kind of mini breadboard assumed');
  put('driver_links', 'driver_links', 'circuitDull', links([[C.wire, 'EN', 'M0', 2], [C.wire, 'M0', 'M1', 3], [C.wire, 'M1', 'M2', 2], [C.red, 'RST', 'SLP', 2]]), 'which pins: the wiring drawing; which holes: schematic', 60);
  put('driver_links_fine', 'driver_links_fine', 'circuitDull', links([[C.wire, 'EN', 'M0', 2], [C.wire, 'M0', 'M1', 3], [C.red, 'M2', 'RST', 3], [C.red, 'RST', 'SLP', 2]]), 'which pins: the wiring drawing; which holes: schematic', 60);
  two('controller', controller(), 'sizes and pin places from its data sheet; its own mini breadboard assumed');
  two('converter', converter(), 'shape read from a photograph; size assumed');
  two('terminals', terminals(), 'seven screws in a row: the wiring drawing; shape and size schematic');
  put('fuse', 'fuse', 'circuitDull', fuse(), 'assumed: a smaller copy of the 15 A holder', 40);
  return list;
}
