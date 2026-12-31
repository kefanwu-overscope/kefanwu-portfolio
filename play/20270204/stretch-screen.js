// The machine's screen beside the sample: the live curve, a line and a dot, and nothing else (no numbers, no names of axes: it is a game's curve, none of
// the project's records). At a bank a tick stays where it was banked and the line goes on in grey to where the sample would have gone.
import { MATERIALS } from './stretch-core.js';

const W = 768, H = 512, LEFT = 46, RIGHT = 722, TOP = 58, LOW = 452;
export function curveScreen(ctx) {
  const { THREE: T, own } = ctx, canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H; const pen = canvas.getContext('2d'), map = own(new T.CanvasTexture(canvas)); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8;
  let last = '', tick = 0, drawnAt = -1, stageAt = '';
  for (const cut of ['800 88px', '600 82px']) document.fonts?.load(`${cut} 'Inter Tight'`).then(() => { last = stageAt = ''; }, () => {}); // (a canvas does not wait for its letters: the first hint would stand in another face)
  function draw(state, { warn = false, next = null, idle = -1, teach = false } = {}) { // next: the sample that is on its way in; teach: somebody's very first one, which says what to do instead
    const s = state.sample, m = MATERIALS.find((one) => one.key === (next || s.material)), { curve } = state, n = curve.length / 2, id = `${state.round}|${n}|${tick}|${s.past}|${state.phase}|${next}|${warn}|${Math.round(idle * 60)}|${teach}`; if (id === last) return; const stage = `${idle >= 0}|${state.round}|${state.phase}|${next}|${warn}|${tick}|${s.past}`; if (stage === stageAt && idle < 0 && state.time >= drawnAt && state.time - drawnAt < 0.03) return; last = id; stageAt = stage; drawnAt = state.time; // (thirty times a second is plenty)
    let most = 0; for (let i = 1; i < m.curve.length; i += 2) most = Math.max(most, m.curve[i]); const X = (v) => LEFT + (RIGHT - LEFT) * Math.min(1.03, v / 1.04), Y = (v) => LOW - (LOW - TOP) * Math.min(1.05, v / (1.1 * most));
    const back = pen.createLinearGradient(0, 0, 0, H); back.addColorStop(0, '#121a24'); back.addColorStop(1, '#0b1118'); pen.fillStyle = back; pen.fillRect(0, 0, W, H);
    pen.strokeStyle = 'rgba(150,200,232,.13)'; pen.lineWidth = 2; for (let i = 0; i <= 6; i++) { const x = LEFT + (RIGHT - LEFT) * i / 6; pen.beginPath(); pen.moveTo(x, TOP); pen.lineTo(x, LOW); pen.stroke(); } for (let i = 0; i <= 4; i++) { const y = TOP + (LOW - TOP) * i / 4; pen.beginPath(); pen.moveTo(LEFT, y); pen.lineTo(RIGHT, y); pen.stroke(); }
    pen.strokeStyle = 'rgba(170,214,240,.55)'; pen.lineWidth = 4; pen.beginPath(); pen.moveTo(LEFT, TOP); pen.lineTo(LEFT, LOW); pen.lineTo(RIGHT, LOW); pen.stroke();
    if (s.gold && state.phase !== 'swap') { const x = X(s.gold); pen.save(); pen.shadowColor = '#ffc53d'; pen.shadowBlur = s.past ? 34 : 8; pen.strokeStyle = s.past ? '#ffd873' : 'rgba(255,197,61,.72)'; pen.lineWidth = s.past ? 12 : 8; pen.beginPath(); pen.moveTo(x, TOP - 14); pen.lineTo(x, LOW); pen.stroke(); pen.restore(); }
    const line = (from, to, color, width, glow) => { if (to - from < 1) return; pen.save(); pen.shadowColor = color; pen.shadowBlur = glow; pen.strokeStyle = color; pen.lineWidth = width; pen.lineJoin = pen.lineCap = 'round'; pen.beginPath(); pen.moveTo(X(curve[2 * from]), Y(curve[2 * from + 1])); for (let i = from + 1; i <= to; i++) pen.lineTo(X(curve[2 * i]), Y(curve[2 * i + 1])); pen.stroke(); pen.restore(); };
    if (idle >= 0) { // nobody plays yet: a curve that means nothing, drawn over and over
      const f = (u) => (u < 0.16 ? 3.6 * u : u < 0.80 ? 0.576 + 0.30 * ((u - 0.16) / 0.64) ** 0.8 : 0.876 - 1.6 * (u - 0.80) ** 1.35), px = (u) => [LEFT + (RIGHT - LEFT) * 0.94 * u, LOW - (LOW - TOP) * f(u)]; pen.save(); pen.strokeStyle = pen.shadowColor = '#ffffff'; pen.shadowBlur = 12; pen.lineWidth = 11; pen.lineJoin = pen.lineCap = 'round'; pen.beginPath(); pen.moveTo(LEFT, LOW); for (let i = 1; i <= 60 * idle; i++) pen.lineTo(...px(i / 60)); pen.stroke(); pen.fillStyle = pen.shadowColor = '#ffffff'; pen.shadowBlur = 30; pen.beginPath(); pen.arc(...px(Math.floor(60 * idle) / 60), 17, 0, 7); pen.fill(); pen.restore();
    } else if (state.phase === 'ready' || next) { // before the first turn: what it is, and the one hint
      pen.fillStyle = back; pen.fillRect(LEFT - 20, TOP - 30, RIGHT - LEFT + 40, LOW - TOP + 60); pen.textAlign = 'left'; pen.textBaseline = 'alphabetic'; pen.fillStyle = '#ffffff'; pen.font = "800 88px 'Inter Tight', Inter, system-ui, sans-serif"; pen.fillText(teach ? 'Hold to pull' : m.name, LEFT, 118, RIGHT - LEFT);
      pen.fillStyle = '#c5ced8'; pen.font = "600 82px 'Inter Tight', Inter, system-ui, sans-serif"; let row = '', y = 212; for (const word of (teach ? 'Bank before it snaps.' : m.hint).split(' ')) { const next = row ? `${row} ${word}` : word; if (pen.measureText(next).width > RIGHT - LEFT + 10 && row) { pen.fillText(row, LEFT, y); y += 84; row = word; } else row = next; } pen.fillText(row, LEFT, y);
    } else if (state.phase !== 'swap') {
      const end = tick ? Math.min(tick - 1, n - 1) : n - 1; if (n) { if (tick) line(end, n - 1, '#8e9aa5', 9, 0); line(0, end, '#ffffff', 11, 12); const i = tick ? end : n - 1, x = n ? X(curve[2 * i]) : LEFT, y = n ? Y(curve[2 * i + 1]) : LOW;
        if (tick) { pen.fillStyle = '#7bea52'; pen.fillRect(x - 5, y - 46, 10, 92); }
        const e = n - 1, ex = X(curve[2 * e]), ey = Y(curve[2 * e + 1]), color = s.broken ? '#ff4a35' : tick ? '#c4ced6' : '#ffffff'; pen.save(); pen.shadowColor = color; pen.shadowBlur = 30; pen.fillStyle = color; pen.beginPath(); pen.arc(ex, ey, s.broken ? 15 : 17, 0, 7); pen.fill(); pen.restore(); if (s.broken) { pen.strokeStyle = '#ff4a35'; pen.lineWidth = 9; pen.lineCap = 'round'; pen.beginPath(); pen.moveTo(ex - 26, ey - 26); pen.lineTo(ex + 26, ey + 26); pen.moveTo(ex + 26, ey - 26); pen.lineTo(ex - 26, ey + 26); pen.stroke(); }
      } else { pen.fillStyle = '#ffffff'; pen.beginPath(); pen.arc(X(0), Y(0), 17, 0, 7); pen.fill(); }
    }
    map.needsUpdate = true;
  }
  return { map, draw, mark(on, state) { tick = on ? state.curve.length / 2 : 0; }, get marked() { return tick > 0; } };
}
