// HOT SEAT: what is made. The first three parts are practice parts of our own; the last is the Mk.7 seat's sheet, as published (seat-shape.js). Millimetres in the flat blank.
// lines: what the player bends in one go: one line, or the two of a pair (the second follows by itself). In which order the seat really was bent is not known; which orders are possible here
// follows from the shape and the press brake's tools alone (seat-fold.js), and seat-orders.mjs proves it.
import { PANELS, BENDS, OUTLINE } from './seat-shape.js';

const ROLL = 4.445; // the middle radius of every bend, as in the seat
const RAD = Math.PI / 180, box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
// A practice part is written as rectangles that hang on each other's edges: [name, of, side, from, to, deep, degrees, way, corner]
function build(base, rows, more = {}) {
  const panels = { base: { ring: box(...base), holes: more.holes || [], windows: [] } }, rects = { base }, bends = [];
  for (const [name, of, side, a, b, deep, degrees, way, { cut = 0, holes = [] } = {}] of rows) {
    const [x0, y0, x1, y1] = rects[of], w = degrees * RAD * ROLL, on = { right: [1, 0], left: [-1, 0], top: [0, 1], bottom: [0, -1] }[side], along = { right: [0, 1], left: [0, 1], top: [1, 0], bottom: [1, 0] }[side];
    const at = { right: [x1, a], left: [x0, a], top: [a, y1], bottom: [a, y0] }[side], near = { right: x1 + w, left: x0 - w, top: y1 + w, bottom: y0 - w }[side], far = near + (on[0] + on[1]) * deep;
    rects[name] = on[0] ? [Math.min(near, far), a, Math.max(near, far), b] : [a, Math.min(near, far), b, Math.max(near, far)];
    const p = (l, d) => [at[0] + along[0] * l + on[0] * (w + d), at[1] + along[1] * l + on[1] * (w + d)], ring = cut ? [p(0, 0), p(b - a, 0), p(b - a, deep - cut), p(b - a - cut, deep), p(cut, deep), p(0, deep - cut)] : [p(0, 0), p(b - a, 0), p(b - a, deep), p(0, deep)];
    panels[name] = { ring: on[0] * along[1] - on[1] * along[0] > 0 ? [...ring].reverse() : ring, holes: holes.map(([l, d, r]) => [...p(l, d), r]), windows: [] };
    bends.push({ name, kind: name.replace(/[LR]$/, ''), of, at, along, on, long: b - a, far: [0, b - a], degrees, way, width: w });
  }
  return { panels, bends };
}
// The outer border of a practice part's blank, anticlockwise: each panel's, cut open where a child hangs on it, the child's own put in there
function outlineOf(part) {
  const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-6, turn = (ring) => (ring.reduce((sum, p, i) => { const q = ring[(i + 1) % ring.length]; return sum + p[0] * q[1] - q[0] * p[1]; }, 0) < 0 ? [...ring].reverse() : ring);
  const walk = (name) => { let ring = turn(part.panels[name].ring).map((p) => [...p]); for (const bend of part.bends.filter((b) => b.of === name)) ring = splice(ring, bend.at, [bend.at[0] + bend.along[0] * bend.long, bend.at[1] + bend.along[1] * bend.long], walk(bend.name), [bend.on[0] * bend.width, bend.on[1] * bend.width]); return ring; };
  function splice(ring, a, b, child, on) { // (both run anticlockwise: the parent's side runs from one end of the line to the other, the child's back)
    const n = ring.length, i = ring.findIndex((p, k) => { const q = ring[(k + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [a, b].every((x) => { const t = ((x[0] - p[0]) * (q[0] - p[0]) + (x[1] - p[1]) * (q[1] - p[1])) / l / l; return Math.abs((q[0] - p[0]) * (x[1] - p[1]) - (q[1] - p[1]) * (x[0] - p[0])) / l < 1e-6 && t > -1e-6 && t < 1 + 1e-6; }); });
    const p = ring[i], q = ring[(i + 1) % n], [from, to] = Math.hypot(a[0] - p[0], a[1] - p[1]) < Math.hypot(b[0] - p[0], b[1] - p[1]) ? [a, b] : [b, a], far = (x) => [x[0] + on[0], x[1] + on[1]], start = child.findIndex((x) => near(x, far(from))), inner = child.map((_, k) => child[(start + k) % child.length]);
    if (start < 0 || !near(inner.at(-1), far(to))) throw new Error('A blank does not close.');
    return [...ring.slice(0, i + 1), ...(near(p, from) ? [] : [from]), ...inner, ...(near(q, to) ? [] : [to]), ...ring.slice(i + 1)];
  }
  return walk(part.base);
}
const RAW = {
  bracket: { title: 'Bracket', ...build([-55, -60, 55, 60], [['foot', 'base', 'right', -60, 60, 62, 90, 1, { cut: 12, holes: [[32, 34, 8], [88, 34, 8]] }], ['tab', 'base', 'left', -60, 60, 44, 60, -1, { cut: 12, holes: [[60, 24, 8]] }]], { holes: [[0, 0, 26]] }),
    order: ['foot', 'tab'], lines: [['foot', 'Foot'], ['tab', 'Tab']] },
  channel: { title: 'Channel', ...build([-66, -120, 66, 120], [['sideL', 'base', 'left', -120, 120, 74, 90, 1], ['sideR', 'base', 'right', -120, 120, 74, 90, 1], ['lipL', 'sideL', 'left', -114, 114, 20, 90, 1, { cut: 5 }], ['lipR', 'sideR', 'right', -114, 114, 20, 90, 1, { cut: 5 }], ['tail', 'base', 'top', -60, 60, 46, 45, -1, { cut: 12 }]], { holes: [[0, -70, 17], [0, 0, 17], [0, 70, 17]] }),
    order: ['lip', 'tail', 'side'], lines: [['side', 'Sides'], ['tail', 'Tail'], ['lip', 'Lips']] },
  tray: { title: 'Tray', ...build([-120, -90, 120, 90], [['endL', 'base', 'left', -82, 82, 62, 90, 1], ['endR', 'base', 'right', -82, 82, 62, 90, 1], ['wallL', 'base', 'bottom', -120, 120, 70, 90, 1], ['wallR', 'base', 'top', -120, 120, 70, 90, 1],
      ['rimL', 'wallL', 'bottom', -92, 92, 18, 90, 1, { cut: 5 }], ['rimR', 'wallR', 'top', -92, 92, 18, 90, 1, { cut: 5 }], ['earL', 'endL', 'left', -74, 74, 30, 90, 1, { cut: 8, holes: [[40, 17, 6], [108, 17, 6]] }], ['earR', 'endR', 'right', -74, 74, 30, 90, 1, { cut: 8, holes: [[40, 17, 6], [108, 17, 6]] }]], { holes: [[-60, 0, 22], [0, 0, 22], [60, 0, 22]] }),
    order: ['rim', 'wall', 'ear', 'end'], lines: [['end', 'Ends'], ['wall', 'Walls'], ['rim', 'Rims'], ['ear', 'Ears']] },
  seat: { title: 'The seat', panels: PANELS, bends: BENDS, base: 'back', outline: OUTLINE, touch: [['hipL', 'archL'], ['hipR', 'archR'], ['hipLipL', 'archL'], ['hipLipR', 'archR'], ['hipEndL', 'archL'], ['hipEndR', 'archR'], ['hipLipL', 'archLipL'], ['hipLipR', 'archLipR'], ['hipEndL', 'archLipL'], ['hipEndR', 'archLipR'], ['hipL', 'archLipL'], ['hipR', 'archLipR']],
    order: ['wingLip', 'ear', 'head', 'hipLip', 'archLip', 'wing', 'hip', 'arch', 'pan'], lines: [['pan', 'Pan'], ['wing', 'Wings'], ['hip', 'Hips'], ['arch', 'Arches'], ['head', 'Head tab'], ['ear', 'Ears'], ['wingLip', 'Wing lips'], ['hipLip', 'Hip lips', ['hipEnd']], ['archLip', 'Arch lips']] },
};
export const PARTS = Object.freeze(Object.entries(RAW).map(([key, raw]) => {
  const part = { base: 'base', touch: [], ...raw, key };
  part.outline ||= outlineOf(part); part.lines = raw.lines.map(([kind, label, ride = []]) => { const own = part.bends.filter((b) => b.kind === kind); return Object.freeze({ kind, label, bends: own, ride: part.bends.filter((b) => ride.includes(b.kind)), degrees: Math.round(own[0].degrees), way: own[0].way }); });
  return Object.freeze(part);
}));
// The seam at a hip: where hip and arch meet in the finished seat, as the page's own model has it: [arch's panel, flat u, v], [hip's]; its length in millimetres
export const SEAM = Object.freeze({ long: 44, pairs: [[['archLip', 367.6, -84], ['hipLip', 309.3, 54]], [['archLip', 361, -82.6], ['hipLip', 304.5, 50.9]], [['archLip', 355.7, -81.5], ['hipLip', 299.6, 47.8]], [['arch', 351.4, -80.5], ['hip', 295.3, 45.1]], [['arch', 343, -80.5], ['hip', 290, 38.4]], [['arch', 334.6, -80.5], ['hip', 284.7, 31.7]], [['arch', 326.3, -80.5], ['hip', 279.5, 25.1]]] });
export const partOf = (key) => PARTS.find((part) => part.key === key);
