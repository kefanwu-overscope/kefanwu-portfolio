// TIG Master: what the interface of the frame does not know about these hands: the thumb that carries the torch, the list of pieces, and the cut through the weld that the inspection shows.
import { PHONE, FAULT, STATION, STATIONS, FIRST, LAST, DEEP, pieceOf } from './weld-core.js';
import { SCALE, placeOf } from './weld-place.js';
import { songList } from './solo-list.js';

// A mouse that holds the torch holds nothing else: while it welds it goes through the ring and the plates, every click is the rod and the wheel is the current. (Back and Pause stay.)
export const CSS = `.play-hud.is-welding .race :is(.hands, .dial, .scraps), .play-hud.is-welding .race :is(.hands, .dial, .scraps) * { pointer-events: none !important; }
.rh .scraps { position: absolute; display: flex; gap: calc(7 * var(--u)); left: calc(62 * var(--u)); top: calc(300 * var(--u)); transform: skewX(var(--slant)); } .rh .scraps[hidden], .rh .scraps button[hidden] { display: none; } .rh .scraps button { min-height: max(48px, calc(56 * var(--u))); padding: 0 calc(22 * var(--u)); display: flex; align-items: center; gap: calc(12 * var(--u)); background: var(--glass-deep); box-shadow: inset 0 0 0 2px #ffffff47; } .rh .scraps b { font-size: max(14px, calc(20 * var(--u))); letter-spacing: -.02em; white-space: nowrap; } .rh .scraps kbd { font: 700 max(14px, calc(15 * var(--u)))/1 var(--text); padding: 5px 7px; box-shadow: inset 0 0 0 1.5px #ffffff80; }
.rh:is([data-layout="tall"], [data-layout="low"]) .scraps { left: auto; right: 14px; top: 194px; } .rh[data-layout="low"] .scraps { right: 24px; top: 70px; } .rh:is([data-layout="tall"], [data-layout="low"]) .scraps :is(kbd, [data-do="scrap"]) { display: none; } .rh:is([data-layout="tall"], [data-layout="low"]) .scraps button { padding: 0 13px; }
@media (max-width: 640px) { .rh.rh[data-layout="low"] .picks { left: 290px; } .rh.rh[data-layout="low"] .picks b { font-size: 15px; } } .rh[data-layout="wide"] .picks .all { gap: calc(5 * var(--u)); } .rh[data-layout="wide"] .picks .all button { height: max(44px, calc(62 * var(--u))); grid-template: auto / 1fr auto; } .rh[data-layout="wide"] .picks b { grid-column: 1; font-size: max(15px, calc(21 * var(--u))); } .rh[data-layout="wide"] .picks small { grid-column: 2; } .rh[data-layout="wide"] .picks .mine:not(:empty) { grid-column: 1 / -1; }`;
const REST = Object.freeze([0.74, 0.42]); // where the mark waits: at the right, because the way to go is to the left

// The frame's pad for one thumb. It gives places on the plate; the torch wants the way the thumb goes, also beyond the plate's edge, so the finger is heard here and the plate shows only its mark.
// moved(dx, dy): the thumb went this far, in the rules' millimetres along the seam (to the left is on) and across it. held(on).
export function createHands({ hud, input, moved, held }) {
  const show = hud.parts.pad('Torch', { slot: 'right' }), pad = show.el; let last = null, box = null; const within = (v) => Math.min(0.84, Math.max(0.16, v)), mark = (p) => show(within((p.x - box.left) / box.width), within((p.y - box.top) / box.height));
  const undo = input.drag(pad, { down(p) { last = [p.x, p.y]; box = pad.getBoundingClientRect(); mark(p); held(true); }, move(p) { moved((last[0] - p.x) * PHONE.dragMm, (last[1] - p.y) * PHONE.dragAcrossMm); last = [p.x, p.y]; mark(p); }, up() { last = null; held(false); show(...REST); } });
  show(...REST); return { el: pad, dispose: undo, rest: () => show(...REST) };
}
// What stands beside the picture while a scrap lies on the bench: another one, or the piece itself.
export function createBar(hud, does) {
  const { html, race } = hud.look.kit, box = html(race, '<div class="scraps" hidden><button type="button" data-do="scrap"><b class="heavy up">New scrap</b><kbd aria-hidden="true">N</kbd></button><button type="button" data-do="piece"><b class="heavy up">Weld the piece</b><kbd aria-hidden="true">Enter</kbd></button></div>');
  box.addEventListener('click', (event) => { const what = event.target.closest('button')?.dataset.do; if (what) does(what); }); return { el: box, show(on) { if (box.hidden === on) box.hidden = !on; } };
}
// The pieces on the start screen: the list of the solo's songs, with other words.
export const pieceList = (hud) => { const face = songList(hud); return { ...face, get clear() { const own = face.clear; return innerWidth > 1150 ? { wide: [-240, 420, 600, -150], tall: own.tall, low: own.low } : own; } /* (on a computer the piece lies under the game's name, clear of the list and of Start) */, html: (row, radio) => face.html(row, radio).replaceAll(' song"', ' piece"') }; };

// Where the shop would cut: through the worst place, or through the middle of a sound seam.
export function cutAt(s, r) {
  if (r?.gap > 2 && r.at >= 0) return Math.min(LAST - 1, Math.max(FIRST, Math.round(r.at / STATION - 0.5)));
  const bad = FAULT.HOLE | FAULT.COLD | FAULT.SIDE | FAULT.BARE | FAULT.UNDERCUT | FAULT.SUNK; let best = -1, most = -1; for (let i = FIRST; i < LAST; i++) if (s.fault[i] & bad) { const v = Math.abs(i - STATIONS / 2); if (best < 0 || v < most) { best = i; most = v; } } return best < 0 ? STATIONS / 2 : best;
}
// The cut, ground, polished and etched, as one looks at it under a glass: two pieces of steel, the metal that was molten, the darker edge that was only hot. Drawn from the rules' own station.
export function drawCut(canvas, s, i) {
  const g = canvas.getContext('2d'), w = canvas.width, h = canvas.height, p = pieceOf(s), j = placeOf(p).joint, S = SCALE, near = Math.min(13, Math.max(9.5, 1.55 * p.wide * S * 0.62)), k = w / (2 * near), gap = p.gap * S, T = p.thick.map((t) => t * S), hole = s.hole[i] === 1;
  const flat = j.out[1] > 0.99, mid = flat ? [0, p.joint === 'corner' ? -4 : -T[0] / 2 + 0.8] : [1.6, 1.2], X = (z) => w / 2 + (z - mid[0]) * k, Y = (y) => h / 2 - (y - mid[1]) * k, at = (way, d, into, t) => [way[0] * d + into[0] * t, way[1] * d + into[1] * t];
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); const path = (pts) => { const q = new Path2D(); pts.forEach(([z, y], n) => (n ? q.lineTo(X(z), Y(y)) : q.moveTo(X(z), Y(y)))); q.closePath(); return q; }, far = 40;
  const body = [j.a, j.b].map((way, side) => { const into = side ? j.bIn : j.aIn, t = T[side], g2 = gap / 2; if (p.joint === 'butt') return path([at(way, g2, into, 0), at(way, far, into, 0), at(way, far, into, t), at(way, g2, into, t)]); if (p.joint === 'corner') return path([at(way, g2, into, 0), at(way, far, into, 0), at(way, far, into, t), at(way, t + g2, into, t)]); if (!side) return path([[j.round ? -far : -far, 0], [far, 0], [far, -t], [-far, -t]]); return p.joint === 'lap' ? path([[-far, gap], [0, gap], [0, t], [-far, t]]) : path([[-t, gap], [0, gap], [0, far], [-t, far]]); });
  g.save(); g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 3, 0, 7); g.clip(); g.fillStyle = '#0d1319'; g.fillRect(0, 0, w, h);
  const steel = g.createLinearGradient(0, 0, w, h); steel.addColorStop(0, '#c9ced2'); steel.addColorStop(1, '#a9afb4'); g.fillStyle = steel; for (const one of body) g.fill(one);
  const a = Math.max(0.05, s.width[i] / 2 - s.mid[i]) * S, b = Math.max(0.05, s.width[i] / 2 + s.mid[i]) * S, deep = [s.penA[i] * S, s.penB[i] * S], laid = s.seen[i] === 1 && !hole, fold = (d) => (j.fold && d > T[1] ? [-(d - T[1]), T[1]] : at(j.b, d, [0, 0], 0));
  // what was molten in either piece: a quarter of an ellipse from the toe down to the depth at the joint
  const melt = (grow) => { const pts = []; const side = (n, reach, d) => { const way = n ? j.b : j.a, into = n ? j.bIn : j.aIn, out = []; for (let q = 0; q <= 14; q++) { const f = q / 14 * Math.PI / 2; const u = (reach + grow) * Math.cos(f), v = (d + grow) * Math.sin(f); const [z0, y0] = n && j.fold && u > T[1] ? fold(u) : at(way, u, [0, 0], 0); out.push([z0 + into[0] * v, y0 + into[1] * v]); } return out; };
    pts.push(...side(0, a, deep[0]), ...side(1, b, deep[1]).reverse()); return pts; };
  const toeA = at(j.a, a, [0, 0], 0), toeB = fold(b), chord = Math.hypot(toeB[0] - toeA[0], toeB[1] - toeA[1]) || 1, up = [(toeA[1] - toeB[1]) / chord, (toeB[0] - toeA[0]) / chord], sign = up[0] * j.out[0] + up[1] * j.out[1] < 0 ? -1 : 1, off = (toeA[0] + toeB[0]) / 2 * up[0] * sign + (toeA[1] + toeB[1]) / 2 * up[1] * sign, high = 0.92 * S * s.height[i] + Math.max(0, -off) * 0.92, crown = []; for (let q = 0; q <= 20; q++) { const u = q / 20, d = 4 * u * (1 - u) * high; crown.push([toeB[0] + (toeA[0] - toeB[0]) * u + up[0] * sign * d, toeB[1] + (toeA[1] - toeB[1]) * u + up[1] * sign * d]); }
  if (s.seen[i] || hole) { g.save(); const both = new Path2D(); for (const one of body) both.addPath(one); g.clip(both); g.lineJoin = 'round'; for (const [grow, c] of [[1.5, 'rgba(84,92,100,.34)'], [0.8, 'rgba(66,73,80,.42)']]) { g.fillStyle = c; g.fill(path(melt(grow))); } g.restore(); }
  if (hole) { g.fillStyle = '#0d1319'; const m = Math.max(...T) * 1.05, thin = p.thick[1] <= p.thick[0] ? 1 : 0; g.beginPath(); g.ellipse(X(at(thin ? j.b : j.a, a * 0.55, thin ? j.bIn : j.aIn, m / 2)[0]), Y(at(thin ? j.b : j.a, a * 0.55, thin ? j.bIn : j.aIn, m / 2)[1]), k * a * 1.15, k * m, 0, 0, 7); g.fill(); }
  else if (laid) {
    // the weld: the melted steel and what the rod gave, in one body where it has run together; else it only lies on the pieces and the gap runs up into it
    const weld = path([...melt(0), ...crown]); g.save(); const shade = g.createLinearGradient(0, Y(toeB[1]) - 30, 0, Y(toeA[1]) + 60); shade.addColorStop(0, '#f2f4f5'); shade.addColorStop(1, '#d5dade'); g.fillStyle = shade; const sideA = s.penA[i] > 0.15, sideB = s.penB[i] > 0.15; if (sideA || sideB || s.metal[i] > 0.4) g.fill(weld);
    g.clip(weld); g.strokeStyle = 'rgba(90,100,110,.30)'; g.lineWidth = Math.max(1, w / 260); const heart = [(toeA[0] + toeB[0]) / 2, (toeA[1] + toeB[1]) / 2]; for (const pts of [melt(0)]) pts.forEach(([z, y], n) => { if (n % 2) return; g.beginPath(); g.moveTo(X(z), Y(y)); g.lineTo(X(heart[0] + (z - heart[0]) * 0.25), Y(heart[1] + (y - heart[1]) * 0.25)); g.stroke(); }); g.restore();
    if (!s.fused[i]) { g.strokeStyle = '#0d1319'; g.lineWidth = Math.max(2.5, k * gap * 0.8); g.lineCap = 'round'; const weak = [DEEP[0] * p.thick[0], DEEP[0] * p.thick[1]].map((n, q) => Math.min(DEEP[1], n) - [s.penA[i], s.penB[i]][q]), side = weak[1] > weak[0] ? 1 : 0, line = side ? [[-0.05, 0], ...[0.25, 0.5, 0.75, 0.96].map((u) => fold(b * u))] : [0, 0.25, 0.5, 0.75, 0.96].map((u) => at(j.a, a * u, [0, 0], 0)); g.beginPath(); line.forEach(([z, y], n) => (n ? g.lineTo(X(z), Y(y)) : g.moveTo(X(z), Y(y)))); g.stroke(); } // (the line where it lies on the steel without having run into it)
  }
  g.restore(); g.lineWidth = 5; g.strokeStyle = '#eef3f6'; g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 4, 0, 7); g.stroke();
}
