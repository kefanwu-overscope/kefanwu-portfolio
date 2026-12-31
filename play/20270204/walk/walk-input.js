// What a visitor does with hands, for walking: keys, a mouse that is caught or drags, two thumbs at once, a gamepad. It knows nothing of the hall:
// walk.js asks it once a frame (`take`) and is told of taps and of the keys that do something.
//
// Computer: W A S D walk; arrows up and down walk, left and right turn (with the mouse caught they step sideways: the mouse turns then); Shift is faster.
//   Dragging looks. A click that meets no machine catches the mouse; Escape frees it (that is the browser's own doing, the page only hears of it).
// Phone: the left thumb gets a stick where it lands, the right one looks, a tap points at a machine. Each finger is a pointer of its own.
export const FEEL = Object.freeze({
  mouse: 0.0022,                 // rad a pixel with the mouse caught (0.126 degrees, as most first-person games come out of the box)
  drag: 0.003,                   // rad a pixel dragging with the mouse: 400 pixels turn 69 degrees; faster makes one dizzy
  touch: 0.0052, quick: 0.7,     // rad a pixel under a thumb, and this share more for a quick swipe, so that small aims stay small and turning round is two swipes
  quickFrom: 300, quickTo: 1800, // pixels a second
  up: 0.8,                       // a thumb looks up and down a little slower than sideways
  keys: 2.2, keysSoft: 0.07,     // rad/s turning with the arrow keys, and s until it does
  pad: 2.9, padUp: 1.8, padDead: 0.14, // rad/s with the right stick held full; share of a stick that is still nothing
  stick: 52, dead: 7,            // pixels: the stick's reach, and what is still a resting thumb
  fastFrom: 1.35, fastTo: 1.7, follow: 1.9, // reaches: from here walking becomes running, from here the stick comes after the thumb
  tapPixels: { mouse: 5, touch: 10 }, tapSeconds: 0.35,
  spike: 350,                    // pixels in one event with the mouse at rest before: Windows does this now and then with a caught mouse; it is left out
});
const WALKS = { KeyW: [1, 0], KeyS: [-1, 0], KeyA: [0, -1], KeyD: [0, 1], ArrowUp: [1, 0], ArrowDown: [-1, 0] };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
// Where a thumb gets the stick: the left half, the lower part. Everywhere else it looks.
export const isStickSide = (x, y, width, height) => (height >= width ? x < width * 0.5 && y > height * 0.42 : x < width * 0.42 && y > height * 0.22);
// From the way the thumb is from where it landed (pixels, down is plus) to a wish.
export function stickWish(dx, dy, { stick, dead, fastFrom, fastTo } = FEEL) {
  const far = Math.hypot(dx, dy); if (far <= dead) return { forward: 0, side: 0, fast: 0 };
  const size = Math.min(1, (far - dead) / (stick - dead)); return { forward: -dy / far * size, side: dx / far * size, fast: clamp((far / stick - fastFrom) / (fastTo - fastFrom), 0, 1) };
}
export const swipeGain = (speed, { quick, quickFrom, quickTo } = FEEL) => 1 + quick * clamp((speed - quickFrom) / (quickTo - quickFrom), 0, 1);

// surface: the canvas. onTap(x, y, how: 'mouse' | 'touch' | 'caught') returns true if there was something; onAct(): E, Enter, the pad's A; onMap(): M, the pad's Y;
// onKind('mouse' | 'keys' | 'touch' | 'pad'): what the visitor uses now ('keys': came with Tab); onCaught(true | false).
export function createWalkInput({ surface, root = document.body, onTap = () => false, onAct = () => {}, onMap = () => {}, onKind = () => {}, onCaught = () => {}, feel = {} } = {}) {
  const how = { ...FEEL, ...feel }, keys = new Set(), off = [], on = (target, type, run, options) => { target.addEventListener(type, run, options); off.push(() => target.removeEventListener(type, run, options)); };
  let enabled = true, caught = false, turn = 0, up = 0, keyTurn = 0, kind = null, sensitivity = 1, last = 0, wanted = 0;
  let drag = null, stick = null, eye = null; const padHeld = {};
  const ring = document.createElement('div'); ring.className = 'walk-stick'; ring.setAttribute('aria-hidden', 'true'); ring.innerHTML = '<i></i>'; root.append(ring);
  const using = (now) => { if (now !== kind) { kind = now; onKind(now); } };
  // What the hands do anywhere on the page counts, also on a button or in the list. The frame round the picture is for those who come to it with Tab, nobody else.
  const tabbed = (yes) => (yes ? surface.setAttribute('data-tabbed', '') : surface.removeAttribute('data-tabbed'));
  on(window, 'pointerdown', (event) => { using(event.pointerType === 'mouse' ? 'mouse' : 'touch'); tabbed(false); }, { capture: true });
  on(window, 'keydown', (event) => { if (event.key === 'Tab') { tabbed(true); using('keys'); } else if (WALKS[event.code] || event.code === 'KeyE' || event.code === 'KeyM') tabbed(false); }, { capture: true });
  const view = () => { const r = surface.getBoundingClientRect(); return { left: r.left, top: r.top, width: r.width, height: r.height }; };
  const move = (dx, dy, rate, rise = 1) => { turn -= dx * rate * sensitivity; up -= dy * rate * rise * sensitivity; };

  // ---- the mouse ----
  function letGo() { if (document.pointerLockElement === surface) document.exitPointerLock?.(); }
  function capture() {
    if (!enabled || !surface.requestPointerLock) return; wanted = performance.now();
    // (right after an Escape the browser says no for about a second; then the next click does it)
    try { surface.requestPointerLock()?.catch?.(() => {}); } catch {}
  }
  on(document, 'pointerlockchange', () => { const now = document.pointerLockElement === surface; if (now === caught) return; caught = now; drag = null; last = 0; if (now && !enabled) { letGo(); return; } onCaught(now); });
  on(document, 'pointerlockerror', () => {});
  on(document, 'mousemove', (event) => {
    if (!caught || !enabled) return; const { movementX: dx, movementY: dy } = event, size = Math.max(Math.abs(dx), Math.abs(dy)), odd = size > how.spike && last < how.spike / 6; last = odd ? how.spike : size;
    if (!odd) move(dx, dy, how.mouse);
  });

  // ---- pointers ----
  on(surface, 'pointerdown', (event) => {
    if (!enabled) return; const { pointerId: id, clientX: x, clientY: y } = event, touch = event.pointerType !== 'mouse'; using(touch ? 'touch' : 'mouse');
    if (caught) { if (event.button === 0) onTap(0, 0, 'caught'); return; }
    if (!touch) { if (event.button === 0) { surface.focus?.({ preventScroll: true }); drag = { id, x, y, lx: x, ly: y, moved: false }; try { surface.setPointerCapture(id); } catch {} } return; }
    event.preventDefault(); try { surface.setPointerCapture(id); } catch {}
    const { left, top, width, height } = view(), at = event.timeStamp;
    if (!stick && isStickSide(x - left, y - top, width, height)) { stick = { id, x, y, sx: x, sy: y, dx: 0, dy: 0, at, moved: false }; Object.assign(ring.style, { left: `${x}px`, top: `${y}px` }); ring.classList.add('is-on'); draw(); }
    else if (!eye) eye = { id, sx: x, sy: y, lx: x, ly: y, at, before: at, moved: false };
  }, { passive: false });
  on(surface, 'pointermove', (event) => {
    if (!enabled) return; const { pointerId: id, clientX: x, clientY: y } = event;
    if (drag?.id === id) { if (!drag.moved && Math.hypot(x - drag.x, y - drag.y) <= how.tapPixels.mouse) return; if (drag.moved) move(x - drag.lx, y - drag.ly, how.drag); drag.moved = true; drag.lx = x; drag.ly = y; surface.classList.add('is-looking'); return; }
    if (stick?.id === id) {
      if (Math.hypot(x - stick.sx, y - stick.sy) > how.tapPixels.touch) stick.moved = true;
      stick.dx = x - stick.x; stick.dy = y - stick.y; const far = Math.hypot(stick.dx, stick.dy), most = how.follow * how.stick;
      if (far > most) { const k = (far - most) / far; stick.x += stick.dx * k; stick.y += stick.dy * k; stick.dx = x - stick.x; stick.dy = y - stick.y; Object.assign(ring.style, { left: `${stick.x}px`, top: `${stick.y}px` }); }
      draw();
    } else if (eye?.id === id) {
      if (!eye.moved && Math.hypot(x - eye.sx, y - eye.sy) <= how.tapPixels.touch * 0.6) return;
      const dx = x - eye.lx, dy = y - eye.ly, time = Math.max(0.004, (event.timeStamp - eye.before) / 1000); if (eye.moved) move(dx, dy, how.touch * swipeGain(Math.hypot(dx, dy) / time, how), how.up); eye.moved = true; eye.lx = x; eye.ly = y; eye.before = event.timeStamp;
    }
  });
  const end = (event, cancelled) => {
    const { pointerId: id, clientX: x, clientY: y } = event;
    if (drag?.id === id) { const { moved } = drag; drag = null; surface.classList.remove('is-looking'); if (!moved && !cancelled && enabled && !onTap(x, y, 'mouse')) capture(); return; }
    const finger = stick?.id === id ? stick : eye?.id === id ? eye : null; if (!finger) return; if (finger === stick) { stick = null; ring.classList.remove('is-on', 'is-fast'); } else eye = null;
    if (!cancelled && enabled && !finger.moved && (event.timeStamp - finger.at) / 1000 < how.tapSeconds && Math.hypot(x - finger.sx, y - finger.sy) <= how.tapPixels.touch) onTap(x, y, 'touch');
  };
  on(surface, 'pointerup', (event) => end(event, false)); on(surface, 'pointercancel', (event) => end(event, true));
  on(surface, 'lostpointercapture', (event) => { if (event.pointerId === stick?.id || event.pointerId === eye?.id || event.pointerId === drag?.id) end(event, true); });
  on(surface, 'contextmenu', (event) => { if (kind === 'touch') event.preventDefault(); });
  function draw() { if (!stick) return; const wish = stickWish(stick.dx, stick.dy, how), far = Math.hypot(stick.dx, stick.dy), k = far > how.stick ? how.stick / far : 1; ring.firstChild.style.transform = `translate(${stick.dx * k}px, ${stick.dy * k}px)`; ring.classList.toggle('is-fast', wish.fast > 0.5); }

  // ---- keys ----
  // What stands in a field or in a dialog keeps its keys; on a button only Enter and Space are its own.
  const taken = (event) => event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || !!event.target?.closest?.('input, select, textarea, [contenteditable]:not([contenteditable="false"]), [role="dialog"]');
  on(window, 'keydown', (event) => {
    if (!enabled || taken(event)) return; const { code } = event, button = event.target?.closest?.('button, a[href]');
    if (WALKS[code] || code === 'ArrowLeft' || code === 'ArrowRight' || code.startsWith('Shift')) { keys.add(code); if (code.startsWith('Arrow')) event.preventDefault(); if (kind !== 'mouse' && kind !== 'keys') using('mouse'); return; }
    if (event.repeat || button && /^(Enter|NumpadEnter|Space)$/.test(code)) return;
    if (code === 'KeyE' || code === 'Enter' || code === 'NumpadEnter') { if (kind !== 'keys') using('mouse'); event.preventDefault(); onAct(); } else if (code === 'KeyM') { event.preventDefault(); onMap(); }
  });
  on(window, 'keyup', (event) => keys.delete(event.code));
  function clear() { keys.clear(); drag = stick = eye = null; turn = up = keyTurn = 0; ring.classList.remove('is-on', 'is-fast'); surface.classList.remove('is-looking'); }
  on(window, 'blur', clear); on(document, 'visibilitychange', () => { if (document.hidden) clear(); });

  // ---- a gamepad ----
  let pads = 0; on(window, 'gamepadconnected', () => { pads++; }); on(window, 'gamepaddisconnected', () => { pads = Math.max(0, pads - 1); });
  function pad(seconds) {
    if (!pads) return null; const one = [...(navigator.getGamepads?.() || [])].find((p) => p?.connected && p.axes.length >= 4); if (!one) return null;
    const bent = (x, y) => { const far = Math.hypot(x, y); if (far < how.padDead) return [0, 0]; const size = Math.min(1, (far - how.padDead) / (0.95 - how.padDead)); return [x / far * size, y / far * size]; };
    const [side, back] = bent(one.axes[0], one.axes[1]), [rx, ry] = bent(one.axes[2], one.axes[3]), press = (i) => { const now = !!one.buttons[i]?.pressed, fresh = now && !padHeld[i]; padHeld[i] = now; return fresh; };
    turn -= rx * Math.abs(rx) * how.pad * seconds; up -= ry * Math.abs(ry) * how.padUp * seconds; if (side || back || rx || ry) using('pad'); if (press(0)) { using('pad'); onAct(); } if (press(3)) onMap();
    return { forward: -back, side, fast: one.buttons[7]?.value > 0.3 || one.buttons[10]?.pressed ? 1 : 0 };
  }

  return {
    // Once a frame: what is wished now, and how far was looked since the last time (radians; left and up are plus).
    take(seconds) {
      let forward = 0, side = 0, fast = keys.has('ShiftLeft') || keys.has('ShiftRight') ? 1 : 0; for (const code of keys) if (WALKS[code]) { forward += WALKS[code][0]; side += WALKS[code][1]; }
      const across = (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0); if (caught) side += across;
      const goal = caught ? 0 : -across * how.keys; keyTurn += (goal - keyTurn) * (1 - Math.exp(-seconds / how.keysSoft)); if (!goal && Math.abs(keyTurn) < 0.01) keyTurn = 0; turn += keyTurn * seconds;
      forward = clamp(forward, -1, 1); side = clamp(side, -1, 1);
      if (stick) { const wish = stickWish(stick.dx, stick.dy, how); if (wish.forward || wish.side) ({ forward, side, fast } = wish); }
      const held = enabled ? pad(seconds) : null; if (held && (held.forward || held.side)) ({ forward, side, fast } = held);
      const out = { forward, side, fast, turn, up }; turn = up = 0; return enabled ? out : { forward: 0, side: 0, fast: 0, turn: 0, up: 0 };
    },
    get caught() { return caught; }, get kind() { return kind; }, get enabled() { return enabled; }, get asked() { return wanted; },
    get sensitivity() { return sensitivity; }, set sensitivity(v) { sensitivity = clamp(v, 0.3, 3); },
    // Frees the mouse and lets go of everything; resolves when the mouse is really free, so that what comes next never starts with it caught.
    release() { clear(); if (document.pointerLockElement !== surface) return Promise.resolve(); return new Promise((done) => { const late = setTimeout(done, 400); document.addEventListener('pointerlockchange', () => { clearTimeout(late); done(); }, { once: true }); letGo(); }); },
    enable(now) { if (now === enabled) return; enabled = now; clear(); if (!now) letGo(); },
    capture, dispose() { letGo(); clear(); for (const undo of off.splice(0)) undo(); ring.remove(); },
  };
}
