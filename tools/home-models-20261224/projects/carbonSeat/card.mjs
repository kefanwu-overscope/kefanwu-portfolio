import { during, ease } from '../../page/motion.mjs';

// The finished shell parts at its outermost ply, which never moves, and is built up again on it: ply, ply, reinforcement patch, and so on to the
// first ply. An exploded view that closes, seen from the driver's side; on the mould the plies went on from the other face, the first one first.
// Which patch lies between which plies is the package's own (tools/carbon-seat-20261223/README.md, "The local patches"). Millimetres in the seat's
// axes. clearance.mjs beside this file walks the same poses.
const LAST = 149, MM = 0.00460888917225829, clamp = (v) => Math.min(1, Math.max(0, v)), two = (n) => String(n).padStart(2, '0');
// A ply's way off the one under it: out along the release direction until it is clear of the sides, then up (the tour's own way, there `wideWay`).
export const plyWay = (u) => { const r = 1 - u, a = 3 * r * r * u, b = 3 * r * u * u, c = u * u * u; return [0, -(a * 165 + b * 150), a * 60 + b * 110 + c * 235]; };
const patchWay = (u) => [0, -Math.cos(Math.PI / 9) * 85 * u, Math.sin(Math.PI / 9) * 85 * u];
const FAR = .46;
// Opening, in frames: plies 1 to 19 leave as one and fade out above.
export const OPEN = { from: 5, to: 37, fade: [21, 34] };
// The one body and its twenty plies differ a little at the cut edges: it gives way to them, and comes back over them, in these frames.
const PARTS = [2, 10];
// Closing: [what, its number, first frame, how many frames it falls, how far off it sets out]. Every round is quicker than the one before and sets out
// nearer, so that the quick ones do not flicker beside the seat. The next piece sets out as the one before comes to rest: two at the far end of their way would touch.
export const LAID = (() => {
  const list = []; let at = 38;
  for (const [i, length] of [17, 14, 12, 10, 9, 8, 7, 7, 7].entries()) {
    const patch = 9 - i, fall = .4 * length + 2.2, far = FAR - .045 * i;
    list.push(['ply', 2 * patch + 1, at, fall, far], ['ply', 2 * patch, at + .37 * length, fall, far], ['patch', patch, at + .74 * length, .26 * length + 2, 1]);
    at += length;
  }
  list.push(['ply', 1, at, 11, FAR]);
  return list;
})();
const WHOLE = Math.ceil(Math.max(...LAID.map(([, , from, long]) => from + long))) - 1, DONE = WHOLE + 7;
export const shellAt = (frame) => Math.max(1 - during(frame, ...PARTS), during(frame, WHOLE, DONE));
// What is in the picture at a frame: { ply | patch number: { by: [x, y, z] mm off its place, shown: 0 to 1 } }; null: the finished shell itself.
export function placesAt(frame, { open = OPEN, laid = LAID } = {}) {
  if (frame <= PARTS[0] || frame >= DONE) return null;
  const plies = { 20: { by: [0, 0, 0], shown: 1 } }, patches = { 10: { by: [0, 0, 0], shown: 1 } };
  if (frame < open.fade[1]) {
    const by = plyWay(FAR * ease((frame - open.from) / (open.to - open.from))), shown = 1 - ease((frame - open.fade[0]) / (open.fade[1] - open.fade[0]));
    // (once it lets light through only its two outer faces are drawn: what lies between them is never seen)
    for (let n = 1; n <= 19; n++) if (shown === 1 || n === 1 || n === 19) plies[n] = { by, shown };
    if (shown === 1) for (let n = 1; n <= 9; n++) patches[n] = { by, shown };
    return { plies, patches };
  }
  for (const [what, n, from, long, far] of laid) {
    const u = clamp((frame - from) / long); if (u <= 0) continue;
    const left = (1 - u) ** 2 * (1 + .6 * u);
    (what === 'ply' ? plies : patches)[n] = { by: what === 'ply' ? plyWay(far * left) : patchWay(left), shown: ease((frame - from) / Math.min(4.5, .5 * long)) };
  }
  return { plies, patches };
}
export default {
  frames: 150, fps: 60, mode: 'layup',
  what: 'The finished shell opens at its outermost ply and is built up again on it: plies one after the other, with a small reinforcement patch over the seat pan after every second one, until the shell is whole.',
  pose(t, { pick }) {
    const now = placesAt(t * LAST); if (!now) return;
    const shell = shellAt(t * LAST); pick('group:shell').show(shell > 0).fade(shell);
    for (const [kind, title, total] of [['plies', 'Layer', 20], ['patches', 'Patch', 10]]) for (const [n, { by, shown }] of Object.entries(now[kind])) {
      if (shown > 0) pick(`name:${title} ${two(n)} of ${total}`).show(true).move(by.map((v) => v * MM)).fade(shown);
    }
  },
};
