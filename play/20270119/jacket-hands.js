// What the visitor asks for in KEEP YOUR COOL (jacket): steering and the lever between cold and warm. Arrow keys or A and D steer, up and down or W and S move the lever,
// the mouse wheel and a drag on the lever move it too, a mouse button held anywhere on the road steers from where it was pressed. A thumb anywhere on the left half steers from where it
// came down, one anywhere on the right half pushes the lever up or down from where it stands; a gamepad has stick and shoulder keys.
// Each step of the rules reads it. The lever has places in between: it stays where one leaves it.
const KEYS = { left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'], warm: ['ArrowUp', 'KeyW'], cold: ['ArrowDown', 'KeyS'] };
export const SWEEP = 0.8; // s from one end of the lever to the other with a key held
const DEAD = 0.08, REACH = 58, MOUSE = 130, PUSH = 150, STEP = 1 / 120, clamp = (v, a = -1, b = 1) => Math.min(b, Math.max(a, v)); // stick; px from where a thumb, or the mouse, came down to full steering; px a thumb pushes the lever from one end to the other

export function createHands({ input, act = () => {}, shown = () => {} }) {
  let lever = 0, thumb = null, second = null, pad = null, held = [], live = false, set = false; const off = [];
  off.push(input.on('down', (p) => { if (!live) return; if (p.type !== 'mouse' && p.x > innerWidth * 0.5) { if (second) return; second = p; p.last = p.y; p.claim?.('lever'); return; } if (thumb) return; thumb = p; p.zero = p.x; p.claim?.('steer'); }), input.on('up', (p) => { if (p === thumb) { thumb = null; shown(0); } if (p === second) second = null; }));
  const wheel = (e) => { if (!live || e.ctrlKey) return; e.preventDefault(); lever = clamp(lever - Math.sign(e.deltaY) * Math.min(0.34, Math.abs(e.deltaY) * (e.deltaMode ? 33 : 1) / 520)); set = true; }; addEventListener('wheel', wheel, { passive: false }); off.push(() => removeEventListener('wheel', wheel));
  const drag = () => { if (!thumb || !input.pointers.has(thumb.id)) { thumb = null; return 0; } const reach = Math.min(thumb.type === 'mouse' ? MOUSE : REACH, innerWidth * 0.15); let d = thumb.x - thumb.zero; if (Math.abs(d) > reach) { thumb.zero = thumb.x - Math.sign(d) * reach; d = Math.sign(d) * reach; } return Math.abs(d) < 2 ? 0 : d / reach; };
  function poll(phase) {
    pad = null; for (const one of navigator.getGamepads?.() || []) if (one?.connected && one.buttons.length > 7) { pad = one; break; } if (!pad) { held = []; return; }
    const hit = (k) => { const on = !!pad.buttons[k]?.pressed, before = held[k]; held[k] = on; return on && !before; }, start = hit(9), a = hit(0), standing = phase !== 'running' && phase !== 'countdown'; if (standing) { if (start || a) act(phase === 'paused' ? 'resume' : 'start'); } else if (start) act('pause');
  }
  const stick = (v) => (Math.abs(v) < DEAD ? 0 : (v - Math.sign(v) * DEAD) / (1 - DEAD));
  // for one step of the rules: { steer or key, lever }
  function read() {
    let key = input.axis(KEYS.left, KEYS.right), warm = input.axis(KEYS.cold, KEYS.warm), steer; const d = drag(); if (thumb) { steer = d; shown(d); }
    if (pad) { const x = stick(pad.axes[0] || 0), cross = (pad.buttons[15]?.pressed ? 1 : 0) - (pad.buttons[14]?.pressed ? 1 : 0), y = stick(pad.axes[3] || 0); if (!key && x) steer = x; if (!key && cross) key = cross; warm ||= (pad.buttons[7]?.value || 0) + (pad.buttons[5]?.pressed ? 1 : 0) - (pad.buttons[6]?.value || 0) - (pad.buttons[4]?.pressed ? 1 : 0) + (pad.buttons[12]?.pressed ? 1 : 0) - (pad.buttons[13]?.pressed ? 1 : 0) || -y; }
    if (second) { if (!input.pointers.has(second.id)) second = null; else if (second.y !== second.last) { lever = clamp(lever - 2 * (second.y - second.last) / PUSH); second.last = second.y; set = true; } }
    if (warm) { lever = clamp(lever + clamp(warm) * 2 * STEP / SWEEP); set = true; } return key ? { key, lever } : { steer: steer ?? undefined, lever };
  }
  return { read, poll, lever(v) { if (v !== undefined) { lever = clamp(v); set = true; } return lever; }, get touched() { return set; }, live(on) { live = on; if (!on) thumb = second = null; }, forget() { thumb = second = null; lever = 0; set = false; }, get steering() { return !!thumb; }, get pushing() { return !!second; }, dispose() { for (const f of off) f(); } };
}
