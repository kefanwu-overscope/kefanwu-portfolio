// The card's movement: everything that is not the sheet comes off it, then the sides open and the back lies down, until the seat is the flat
// sheet it was folded from. The pan never moves. Frame 0 is the cover: at t = 0 nothing here touches the model.
//
// The fold is the site's own, seat-sheet-20261224.js, as in the project's tour. stateAt(t) is the whole movement, without a drawing: clearance.mjs
// beside this file walks the same states. Lengths are the package's own; the blank's shape is for showing (tools/seat-mk7-20261224/README.md).
import { during } from '../../page/motion.mjs';

const inPage = typeof window !== 'undefined', at = (file) => (inPage ? `/${file}` : new URL(`../../../../${file}`, import.meta.url).href);
const { foldSheet, panelPlaces, seatSheet } = await import(at('seat-sheet-20261224.js'));
const { picked, SHEET_OPTIONS } = await import(at('project-model-tour-seat-fold-20261224.js'));
const { placeAt } = await import(at('tools/seat-mk7-20261224/parts.mjs'));

// What comes off: how far along its own way out (a share of the way it opens in the package), and when. What runs over the joints of hip and arch
// or round a belt's opening is one bent length and cannot leave along a line: it fades where it is.
const SIDES = ['left', 'right'], sided = (...names) => names.flatMap((name) => SIDES.map((side) => `${name}-${side}`));
export const OFF = [
  { groups: ['frame-under', 'frame-upper'], share: .8, move: [0, .24], fade: [.04, .2] },
  { groups: ['screws-pan', 'screws-head'], share: .7, move: [0, .2], fade: [.05, .17] },
  { groups: ['strips-back', 'strips-pan', ...sided('strips-wing', 'strips-ear')], share: .6, move: [.01, .2], fade: [.03, .16] },
  { groups: ['edging-pan-front', 'edging-head-tab', ...sided('edging-arch-front', 'edging-arch-outside', 'edging-pan-side', 'edging-back-side', 'edging-hip-curve', 'edging-wing-lower-edge', 'edging-ear-lower-edge', 'edging-ear-outside', 'edging-wing-lip', 'edging-back-top')], share: 1, move: [.01, .2], fade: [.03, .16] },
  { groups: ['hip-bead', ...sided('edging-belt-opening', 'edging-hip-and-arch-lip', 'edging-hip-and-arch-lip-over-the-joint')], share: 0, move: null, fade: [.02, .16] },
  { groups: sided('edging-arch-inside-over-the-joint'), share: 0, move: null, fade: [.01, .085] }, // gone before the hip's edging passes it
];
// The bends, each from its first to its last moment: the sides, the ears and lips with them, the arches beside the pan, the back last.
export const OPEN = { hip: [.17, .56], wing: [.17, .60], ear: [.24, .64], wingLip: [.24, .62], head: [.30, .68], hipLip: [.22, .60], hipEnd: [.22, .60], arch: [.27, .70], archLip: [.32, .72], pan: [.40, .985] };
export const PLAIN = [.08, .40];
const PAN = panelPlaces({ bends: 1 }).get('pan');

export function stateAt(t) {
  const parts = [];
  for (const { groups, share, move, fade } of OFF) for (const group of groups) {
    const way = move && placeAt(group, 1), far = move ? share * during(t, ...move) : 0, seen = 1 - during(t, ...fade);
    parts.push({ group, by: way ? way.map((v) => v * far) : [0, 0, 0], seen });
  }
  return { parts, sheet: { bends: Object.fromEntries(Object.entries(OPEN).map(([bend, when]) => [bend, 1 - during(t, ...when)])), rims: 1 - during(t, ...PLAIN), held: 'pan', place: PAN } };
}

// ---- the sheet in the page. A part's shape is not something `pick` gives out, so the two meshes of the sheet are found in the scene, which three
// announces to whoever listens for it (the event its own developer tools use). Their points are the fold's, but not always in its order: Chrome may
// walk the cut's loops in another order than the Node that wrote the package. So each point is looked up, by place, by normal and by its place on the
// flat sheet (uv), and every point of the fold has to be used once.
const scenes = [];
if (inPage) (window.__THREE_DEVTOOLS__ ??= new EventTarget()).addEventListener('observe', ({ detail }) => { if (detail.isScene) scenes.push(detail); });
let own = null;
function meshes() {
  const sheet = seatSheet(SHEET_OPTIONS), points = new Float32Array(3 * sheet.count), normals = new Float32Array(3 * sheet.count);
  const shown = foldSheet(sheet, { bends: 1, rims: 1, held: 'pan', place: PAN });
  const list = [['Seat sheet', 0, sheet.cut, false], ['Seat cut edges', sheet.cut, sheet.index.length, true]].map(([name, from, to, edge]) => {
    const found = scenes.flatMap((scene) => { const hits = []; scene.traverse((object) => { if (object.isMesh && object.name === name) hits.push(object); }); return hits; });
    if (found.length !== 1) throw new Error(`"${name}" is in the scene ${found.length} times`);
    const { position, normal, uv } = found[0].geometry.attributes, own = picked(sheet, from, to, edge);
    if (position.count !== own.of.length || !(position.array instanceof Float32Array) || !(normal.array instanceof Float32Array) || !uv) throw new Error(`"${name}" is not the fold's sheet: ${position.count} points instead of ${own.of.length}`);
    const away = (k, j) => { const i = own.of[j]; let far = 0; for (let c = 0; c < 3; c++) far = Math.max(far, Math.abs(position.array[3 * k + c] - shown.position[3 * i + c])); return far; };
    const unlike = (k, j) => { const i = own.of[j]; let far = Math.hypot(uv.array[2 * k] - own.uv[2 * j], uv.array[2 * k + 1] - own.uv[2 * j + 1]); for (let c = 0; c < 3; c++) far += Math.abs(normal.array[3 * k + c] - shown.normal[3 * i + c]); return far; };
    const used = new Set(); let off = 0;
    const of = Array.from({ length: position.count }, (unused, k) => {
      let best = k, least = away(k, k) < 1e-4 ? unlike(k, k) : Infinity;
      if (least > .05) for (let j = 0; j < own.of.length; j++) if (!used.has(j) && away(k, j) < 1e-4) { const u = unlike(k, j); if (u < least) { least = u; best = j; } }
      used.add(best); off = Math.max(off, away(k, best), least > .05 ? least : 0);
      return own.of[best];
    });
    if (used.size !== own.of.length) throw new Error(`"${name}": ${own.of.length - used.size} of the fold's points are not in it`);
    if (off > 1e-4) throw new Error(`"${name}" stands ${off} away from the fold's sheet`);
    found[0].frustumCulled = false;
    return { position, normal, of, rest: [position.array.slice(), normal.array.slice()] };
  });
  return { sheet, points, normals, list };
}
function shape(state) {
  own ??= meshes();
  const { sheet, points, normals, list } = own, whole = state.rims === 1 && Object.values(state.bends).every((amount) => amount === 1);
  if (!whole) foldSheet(sheet, state, points, normals);
  for (const { position, normal, of, rest } of list) {
    if (whole) { position.array.set(rest[0]); normal.array.set(rest[1]); } else of.forEach((i, k) => { for (let c = 0; c < 3; c++) { position.array[3 * k + c] = points[3 * i + c]; normal.array[3 * k + c] = normals[3 * i + c]; } });
    position.needsUpdate = normal.needsUpdate = true;
  }
}

export default {
  frames: 150, fps: 60, mode: 'unfold',
  what: 'Edging, strips, screws and the frame’s pieces come off the seat; then its sides open and its back lies down, and it is the flat sheet it was folded from. The pan stays where it is.',
  pose(t, { pick }) {
    const { parts, sheet } = stateAt(t);
    shape(sheet);
    for (const { group, by, seen } of parts) { if (by.some(Boolean)) pick(`group:${group}`).move(by); if (seen < 1) pick(`group:${group}`).fade(seen); }
  },
};
