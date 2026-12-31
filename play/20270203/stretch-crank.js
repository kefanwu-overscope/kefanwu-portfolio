// The crank among the controls: the hall machine's red wheel, in the interface's own plain shapes. Circle it with a finger or the mouse, or hold its middle;
// the arrow key and D turn it too.
const make = (tag, name, more = {}) => { const el = document.createElement(tag); el.className = name; for (const [k, v] of Object.entries(more)) if (k === 'text') el.textContent = v; else el.setAttribute(k, v); return el; };
export const CSS = `
/* the start screen on an upright phone: the sentence is a narrow column at the left, just over the button, and the machine stands beside it down to the button; the picture is only darkened behind the words */
.rh.k-stretch.tall .start:not(:has(.tile)) .about { right: auto; max-width: min(46vw, 190px); bottom: 146px; text-wrap: balance; } .rh.k-stretch.tall:not(.tight) .start:not(:has(.tile)) .about { bottom: 176px; } .rh.k-stretch.tall .start:has(.own:not([hidden])) .about { bottom: 204px; }
.rh.k-stretch.tall .own { font-size: 18px; gap: 8px; padding: 8px 12px; } /* (narrow, or the machine has to give way to it) */
.rh.k-stretch.tall .start::before { background: linear-gradient(180deg, #090f186b, transparent 34%), linear-gradient(0deg, #090f18d6, #090f1894 118px, transparent 230px), linear-gradient(90deg, #090f188c, transparent 58%); }
/* the count stands over the sample and not over the machine's screen, which says what to do; and no line of the five samples before the plate that names it */
[data-state="countdown"] .rh .way{opacity:0}
.stretch-crank { --ring: calc(222 * var(--u)); position: relative; order: 3; align-self: flex-end; flex: none; width: var(--ring); height: var(--ring); border-radius: 50%; pointer-events: auto; touch-action: none; cursor: grab; user-select: none; -webkit-user-select: none; background: radial-gradient(circle, var(--glass-deep, #0b1118cc) 69%, transparent 70.5%); }
.stretch-crank:active { cursor: grabbing; }
.stretch-crank svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; pointer-events: none; }
.rh .stretch-crank__hub { position: absolute; left: 50%; top: 50%; width: calc(0.44 * var(--ring)); height: calc(0.44 * var(--ring)); min-width: 48px; min-height: 48px; padding: 0; border: 0; border-radius: 50%; transform: translate(-50%, -50%); touch-action: none; cursor: pointer; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: calc(5 * var(--u)); background: var(--ink, #0b1118); color: var(--white, #fff); font-size: max(15px, calc(25 * var(--u))); font-weight: 800; line-height: 1; letter-spacing: -0.02em; box-shadow: 0 0 0 calc(4 * var(--u)) #cfd4da; }
.rh .stretch-crank__hub kbd { font: 700 max(14px, calc(16 * var(--u)))/1 var(--display); opacity: 0.85; }
.rh .stretch-crank__hub.is-held { background: var(--white, #fff); color: var(--ink, #0b1118); }
.rh .stretch-crank__hub:focus-visible { outline: 3px solid var(--white, #fff); outline-offset: calc(7 * var(--u)); }
.stretch-crank__hint { opacity: 0; } .stretch-crank.is-asking .stretch-crank__hint { opacity: 1; }
.stretch-crank.is-off { filter: brightness(0.7); cursor: default; }
.rh.tall .stretch-crank { --ring: min(186px, 47vw); align-self: center; justify-self: end; } .rh.tall .stretch-crank__hub { font-size: 21px; } .rh.low .stretch-crank { --ring: 158px; } .rh.low .stretch-crank__hub { font-size: 18px; } .rh.tall .stretch-crank__hub kbd, .rh.low .stretch-crank__hub kbd { display: none; }
@media (prefers-reduced-motion: no-preference) { .stretch-crank.is-asking .stretch-crank__hint { animation: stretch-ask 2.4s linear infinite; transform-origin: 100px 100px; } @keyframes stretch-ask { to { transform: rotate(360deg); } } }`;

export function crankControl({ input, live, accent = '#e2200f' }) {
  const el = make('div', 'stretch-crank', { role: 'group', 'aria-label': 'Crank' }), hub = make('button', 'stretch-crank__hub', { type: 'button', 'aria-label': 'Hold to turn the crank' }); hub.innerHTML = '<span>Hold</span><kbd aria-hidden="true">\u2192</kbd>';
  el.innerHTML = `<svg viewBox="0 0 200 200" aria-hidden="true" focusable="false">
    <g class="turns">${[0, 60, 120].map((a) => `<rect x="16" y="95.5" width="168" height="9" fill="#cfd4da" transform="rotate(${a} 100 100)"/>`).join('')}</g>
    <circle cx="100" cy="100" r="85" fill="none" stroke="${accent}" stroke-width="18"/><circle cx="100" cy="100" r="94.6" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="1.6"/><circle cx="100" cy="100" r="75.4" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="1.6"/>
    <g class="stretch-crank__hint"><path d="M54 54A65 65 0 0 1 146 54" fill="none" stroke="#fff" stroke-width="6"/><path d="M137 37L153 62L125 60Z" fill="#fff"/></g>
    <g class="knob"><circle r="19" fill="#0b1118"/><circle r="15" fill="#fff"/></g></svg>`;
  el.append(hub); const turns = el.querySelector('.turns'), knob = el.querySelector('.knob');
  let grip = null, held = false, key = false, from = 0, went = 0, way = 1, at = -0.6, last = '', box = null; const TWO = 2 * Math.PI, nearest = (a) => { a %= TWO; return a > Math.PI ? a - TWO : a < -Math.PI ? a + TWO : a; };
  const angle = (p) => Math.atan2(p.y - box.y, p.x - box.x), reach = (p) => Math.hypot(p.x - box.x, p.y - box.y);
  const undo = input.drag(el, {
    down(p) { if (!live()) return false; const r = el.getBoundingClientRect(); box = { x: r.left + r.width / 2, y: r.top + r.height / 2, half: r.width / 2 }; went = 0; from = angle(p); if (reach(p) < 0.46 * box.half) held = true; else grip = from; return true; },
    move(p) { if (!box) return; const far = reach(p); if (held) { if (far > 0.54 * box.half) { const a = angle(p); went += nearest(a - from); from = a; if (Math.abs(went) > 0.3) { held = false; grip = a; } } else { went = 0; from = angle(p); } return; } if (far < 14) return; const a = angle(p), d = nearest(a - grip); if (Math.abs(d) > 0.02) way = Math.sign(d); grip = a; },
    up() { grip = null; held = false; },
  });
  hub.addEventListener('keydown', (e) => { if (e.code !== 'Enter' || !live()) return; e.preventDefault(); key = true; }); hub.addEventListener('keyup', (e) => { if (e.code === 'Enter') key = false; }); hub.addEventListener('blur', () => { key = false; });
  return { el, dispose: undo, hub,
    // what the core wants to know
    read() { if (!live()) { grip = null; held = false; key = false; } const down = held || key || input.down('ArrowRight') || input.down('KeyD'); return { grip: grip === null ? undefined : grip, hold: down }; },
    get touched() { return grip !== null || held || key || input.down('ArrowRight') || input.down('KeyD'); },
    get angle() { return at; },
    // the wheel follows the finger that holds it, and else its own speed (turns a second)
    show(speed, dt, { asking = false, off = false } = {}) {
      if (grip !== null) at += nearest(grip - at) * (1 - Math.exp(-dt / 0.03)); else at = nearest(at + way * speed * TWO * dt); const down = held || key || input.down('ArrowRight') || input.down('KeyD'), id = `${at.toFixed(3)}|${asking}|${off}|${down}`; if (id === last) return; last = id;
      const deg = at * 180 / Math.PI; turns.setAttribute('transform', `rotate(${deg.toFixed(2)} 100 100)`); knob.setAttribute('transform', `translate(${(100 + 85 * Math.cos(at)).toFixed(2)} ${(100 + 85 * Math.sin(at)).toFixed(2)})`); el.classList.toggle('is-asking', asking); el.classList.toggle('is-off', off); hub.classList.toggle('is-held', down);
    } };
}
