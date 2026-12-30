// TIG Master: what the interface of the frame does not know about these hands. The thumb that carries the torch, and what the row of teeth tells about the seam.
import { PHONE, TACK, STATION, STATIONS } from './weld-core.js';

// A mouse that holds the torch holds nothing else: while it welds it goes through the ring and the rod's plate, every click is the rod and the wheel is the current. (Back and Pause stay.)
export const CSS = `.play-hud.is-welding .race :is(.hands, .dial), .play-hud.is-welding .race :is(.hands, .dial) * { pointer-events: none !important; }
.play-hud .rh.tight.tall .bead { display: none; } .play-hud .rh.tight.tall .tell { top: 198px; }`; // (on the smallest phones the share on the plate says it, and the picture gets the room)
const REST = Object.freeze([0.74, 0.42]); // where the mark waits: at the right, because the way to go is to the left

// The frame's pad for one thumb. It gives places on the plate; the torch wants the way the thumb goes, also beyond the plate's edge, so the finger is heard here and the plate shows only its mark.
// moved(dx, dy): the thumb went this far, in the rules' millimetres along the seam (to the left is on) and across it. held(on).
export function createHands({ hud, input, moved, held }) {
  const show = hud.parts.pad('Torch', { slot: 'right' }), pad = show.el; let last = null, box = null; const within = (v) => Math.min(0.84, Math.max(0.16, v)), mark = (p) => show(within((p.x - box.left) / box.width), within((p.y - box.top) / box.height));
  const undo = input.drag(pad, { down(p) { last = [p.x, p.y]; box = pad.getBoundingClientRect(); mark(p); held(true); }, move(p) { moved((last[0] - p.x) * PHONE.dragMm, (last[1] - p.y) * PHONE.dragAcrossMm); last = [p.x, p.y]; mark(p); }, up() { last = null; held(false); show(...REST); } });
  show(...REST); return { el: pad, dispose: undo, rest: () => show(...REST) };
}

// The seam in `n` teeth as it lies in the picture: its start, where the torch sets out, is on the right. 1 joined and clean, 0.5 joined with a fault, -1 burned through or passed and still open, 0 not yet.
// share: how much of it is joined.
const PASSED = 5; // mm the torch has gone on
export function beadOf(s, n, list = []) {
  const from = Math.round(TACK / STATION), to = STATIONS - from; let joined = 0;
  for (let k = 0; k < n; k++) { const a = Math.round(from + (to - from) * k / n), b = Math.round(from + (to - from) * (k + 1) / n); let whole = 0, clean = 0, hole = false;
    for (let i = a; i < b; i++) { if (s.hole[i]) hole = true; else if (s.fused[i] && !s.liquid[i]) { whole++; if (!s.fault[i]) clean++; } }
    joined += whole; list[n - 1 - k] = hole ? -1 : whole >= (b - a) * 0.6 ? (clean >= whole * 0.6 ? 1 : 0.5) : s.torch.x - b * STATION > PASSED ? -1 : 0; }
  return { list, share: joined / (to - from) };
}
