// What the visitor asks for in FULL THROTTLE (drive): arrow keys and WASD, a gamepad, the mouse, two thumbs. Each step of the rules reads it; nothing is smoothed here,
// the rules' own hands do that (race-hand.js, and drive-car.js, HANDS). tools/studio-play-20270119/drive.md, "Controls"
import { REACH, createKeys, landed } from './race-hand.js';

const KEYS = { go: ['ArrowUp', 'KeyW'], stop: ['ArrowDown', 'KeyS'] };
const DEAD = 0.08, STEP = 1 / 120, EASE = [14, 30], PULL = [50, 90]; // stick; the rules' step, s; px the mouse is pulled down before the throttle eases, and until it is up; before it brakes, and for the whole pedal

// input: ctx.input. thumbs(): what the interface's own pads ask for { steer, throttle, brake }. act(name): 'camera', 'line', 'start', 'pause'.
export function createHands({ input, thumbs = () => null, act = () => {}, shown = () => {}, feel = () => 'normal' }) {
  const keys = createKeys(input, { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 }); let landing = null, pad = null, held = [], thumb = null, mouse = null, reset = false, sticks = false; const off = []; // sticks: the pad's stick steers (until a key or its cross does)
  // a thumb anywhere on the left half of the picture steers from where it came down; the zero follows it past full lock, so the way back begins at once
  // the mouse alone: held down it drives, to the side of where it was pressed it steers, pulled down it eases the throttle and then brakes (the right button brakes at once)
  off.push(input.on('down', (p) => { if (p.type === 'mouse') { if (!mouse) { mouse = p; p.zero = p.x; p.claim?.('steer'); } return; } if (thumb || p.x > innerWidth * 0.5) return; thumb = p; p.zero = p.x; p.claim?.('steer'); }), input.on('up', (p) => { if (p === mouse) mouse = null; if (p === thumb) { thumb = null; shown(0); } }),
    input.on('key', (code) => { if (code === 'KeyC') act('camera'); else if (code === 'KeyL') act('line'); else if (code === 'KeyR') reset = true; }));
  const aside = (p, reach) => { let d = p.x - p.zero; if (Math.abs(d) > reach) { p.zero = p.x - Math.sign(d) * reach; d = Math.sign(d) * reach; } return Math.abs(d) < 2 ? 0 : d / reach; };
  const drag = () => { if (!thumb || !input.pointers.has(thumb.id)) { thumb = null; return 0; } return aside(thumb, Math.min(REACH.touch, innerWidth * 0.15)); };
  const moused = () => { if (!mouse || !input.pointers.has(mouse.id)) { mouse = null; return null; } const down = mouse.y - mouse.startY, far = ([from, all]) => Math.min(1, Math.max(0, (down - from) / all)), brake = mouse.button ? 1 : far(PULL); return { steer: aside(mouse, innerWidth * REACH.mouse), brake, throttle: brake ? 0 : 1 - far(EASE) }; };
  // The gamepad: polled once a frame, also on the standing screens, where its start button and A press the large button.
  function poll(phase) {
    pad = null; for (const one of navigator.getGamepads?.() || []) if (one?.connected && one.buttons.length > 7) { pad = one; break; } if (!pad) { held = []; return; }
    const hit = (k) => { const on = !!pad.buttons[k]?.pressed, was = held[k]; held[k] = on; return on && !was; }, start = hit(9), a = hit(0), b = hit(1), y = hit(3), standing = phase !== 'running' && phase !== 'countdown';
    if (standing) { if (start || a) act(phase === 'paused' ? 'resume' : 'start'); } else { if (start) act('pause'); if (y) act('camera'); if (b) reset = true; }
  }
  const stick = (v) => (Math.abs(v) < DEAD ? 0 : (v - Math.sign(v) * DEAD) / (1 - DEAD));
  // for one step of the rules: key -1 left, 0, 1 right, or steer -1 to 1 (plus is right), throttle and brake 0 to 1, soft: the pedals are no real ones (drive-car.js, HANDS.keyGas). steer is there only while something steers that knows a middle
  // (a thumb, the mouse, a stick): with keys, and with the hands off, the wheel comes back by itself (race-hand.js), and a steer of 0 would throw it straight at once
  function read() {
    const own = { ...thumbs() }, { key, late } = keys.take(STEP), out = { key, late, feel: feel(), throttle: input.axis([], KEYS.go) ? 1 : 0, brake: input.axis([], KEYS.stop) ? 1 : 0, soft: true, reset }; reset = false; if (!own.steer) landing = null; else own.steer = landed(own.steer, landing ??= own.steer);
    const m = moused(); if (key) sticks = false; else { const d = drag(); if (thumb || own.steer || m) out.steer = d || own.steer || m?.steer || 0; if (thumb) shown(d); }
    out.throttle = Math.max(out.throttle, own.throttle || 0, m?.throttle || 0); out.brake = Math.max(out.brake, own.brake || 0, m?.brake || 0);
    if (pad) { const x = stick(pad.axes[0] || 0), cross = (pad.buttons[15]?.pressed ? 1 : 0) - (pad.buttons[14]?.pressed ? 1 : 0); if (x) sticks = true; if (cross) sticks = false; if (!key && sticks && Math.abs(x) >= Math.abs(out.steer || 0)) out.steer = x; if (!key && cross) out.key = cross; const gas = pad.buttons[7]?.value || 0, foot = pad.buttons[6]?.value || 0; if (gas > 0.03 || foot > 0.03) out.soft = false; out.throttle = Math.max(out.throttle, gas); out.brake = Math.max(out.brake, foot); }
    return out;
  }
  // a short push in the pad's grips, where it can (hard 0 to 1)
  function shake(hard, seconds = 0.12) { try { void pad?.vibrationActuator?.playEffect?.('dual-rumble', { duration: 1000 * seconds, strongMagnitude: Math.min(1, hard), weakMagnitude: Math.min(1, hard * 0.7) })?.catch?.(() => {}); } catch {} }
  const frame = (now, seconds) => keys.frame(now, seconds);
  const pressing = () => !!(input.axis([], KEYS.go) || moused()?.throttle || (thumbs()?.throttle || 0) > 0.1 || (pad?.buttons[7]?.value || 0) > 0.1);
  return { read, poll, frame, pressing, shake, get pad() { return !!pad; }, forget() { thumb = mouse = null; reset = sticks = false; keys.forget(); }, dispose() { keys.dispose(); for (const f of off) f(); } };
}
