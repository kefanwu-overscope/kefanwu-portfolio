// One way in for a mouse, a pen, several fingers at once, the wheel and the keys, while a play is open.
//
// The surface is an element of the play's own over the whole picture, so nothing here reaches the room's canvas (its orbit,
// its click on an exhibit) and nothing scrolls or zooms the page. A finger on the surface and a finger on a slider are two
// pointers and work together: every control captures its own.
const TAP_PIXELS = 9, TAP_SECONDS = 0.4;
// Keys that are the play's while it is open. The rest (Tab, F5, a shortcut with Ctrl) stay the browser's.
const OURS = /^(Arrow|Key|Digit|Numpad|Space|Enter|Page|Home|End|Backspace|Minus|Equal|Bracket|Comma|Period|Slash|Shift)/;
// On a focused button, switch or slider these keep their own meaning.
const CONTROLS = /^(Space|Enter|Arrow|Page|Home|End)/;

// drag(element, { down, move, up }): one pointer held on one element, captured, so it may leave the element and still counts.
// Each handler gets { id, type, x, y, startX, startY, event }; up also { cancelled }. Returns a function that takes it off.
export function drag(element, { down, move, up } = {}) {
  let held = null;
  const at = (event) => { held.x = event.clientX; held.y = event.clientY; held.event = event; return held; };
  const onDown = (event) => {
    if (held || event.button > 0) return;
    event.preventDefault(); event.stopPropagation();
    held = { id: event.pointerId, type: event.pointerType, startX: event.clientX, startY: event.clientY, x: 0, y: 0, event };
    try { element.setPointerCapture(event.pointerId); } catch {}
    if (down?.(at(event)) === false) held = null;
  };
  const onMove = (event) => { if (held?.id === event.pointerId) { event.stopPropagation(); move?.(at(event)); } };
  const end = (event, cancelled) => { if (held?.id !== event.pointerId) return; const last = at(event); held = null; up?.({ ...last, cancelled }); };
  const onUp = (event) => end(event, false), onCancel = (event) => end(event, true);
  const list = [['pointerdown', onDown], ['pointermove', onMove], ['pointerup', onUp], ['pointercancel', onCancel], ['lostpointercapture', onCancel]];
  for (const [type, handler] of list) element.addEventListener(type, handler);
  return () => { for (const [type, handler] of list) element.removeEventListener(type, handler); held = null; };
}

// onKey(code): the frame's own keys (Enter, P); true takes the key away from the play. onTouch(): the picture was touched while the play sleeps.
export function createInput({ surface, root = surface, win = window, onEscape = () => {}, onKey = () => false, onTouch = () => {}, clock = () => performance.now() }) {
  const pointers = new Map(), held = new Set(), hits = new Map(), bound = new Map(), hearing = new Map(), gone = [];
  const point = { x: 0, y: 0, nx: 0, ny: 0, type: 'mouse', over: false, down: false };
  const stale = new Set(); // keys still pressed when the play took its attention away: they count again once they are let go
  let wheel = 0, off = false, asleep = false; // (asleep: before the start, in a pause and after the end nothing reaches the play)
  let by = win.matchMedia?.('(hover: none) and (pointer: coarse)').matches ? 'touch' : 'mouse'; const use = (what) => { by = what; if (root.dataset) root.dataset.by = what; }; // (what one plays with, from the start screen on: 'touch', 'mouse' or 'keys')
  const listen = (target, type, handler, options) => { target.addEventListener(type, handler, options); gone.push(() => target.removeEventListener(type, handler, options)); };
  const emit = (type, value, at) => { for (const handler of [...(hearing.get(type) || [])]) handler(value, at); };
  const size = () => ({ width: win.innerWidth || 1, height: win.innerHeight || 1 });

  function place(to, x, y) {
    const { width, height } = size();
    to.x = x; to.y = y; to.nx = x / width * 2 - 1; to.ny = 1 - y / height * 2;
    return to;
  }
  function follow(event) { place(point, event.clientX, event.clientY); point.type = event.pointerType || 'mouse'; }
  function onDown(event) {
    if (off) return;
    event.preventDefault?.();
    if (asleep) { onTouch(); return; }
    surface.focus?.({ preventScroll: true });
    try { surface.setPointerCapture(event.pointerId); } catch {}
    follow(event); point.down = true; point.over = true;
    const pointer = place({ id: event.pointerId, type: event.pointerType || 'mouse', button: event.button || 0, startX: event.clientX, startY: event.clientY,
      dx: 0, dy: 0, since: clock(), at: event.timeStamp || clock(), // (at: when it happened, not when it was heard; also of the lifting)
      travel: 0, path: [{ x: event.clientX, y: event.clientY }], owner: null, down: true, cancelled: false, tap: false,
      // the first to claim a pointer has it: a play that drags a thing claims it, and the camera's orbit leaves it alone
      claim(who = 'play') { if (pointer.owner && pointer.owner !== who) return false; pointer.owner = who; return true; },
      get seconds() { return (clock() - pointer.since) / 1000; } }, event.clientX, event.clientY);
    pointers.set(event.pointerId, pointer);
    emit('down', pointer);
  }
  function onMove(event) {
    if (off || asleep) return;
    const pointer = pointers.get(event.pointerId);
    if (!pointer) { if (event.pointerType !== 'touch') { follow(event); point.over = true; emit('hover', point); } return; }
    follow(event);
    const steps = event.getCoalescedEvents?.() || [];
    for (const step of steps.length ? steps : [event]) pointer.path.push({ x: step.clientX, y: step.clientY });
    const dx = event.clientX - pointer.x, dy = event.clientY - pointer.y;
    pointer.dx += dx; pointer.dy += dy; pointer.travel += Math.hypot(dx, dy);
    place(pointer, event.clientX, event.clientY);
    emit('move', pointer);
  }
  function end(event, cancelled) {
    const pointer = pointers.get(event.pointerId);
    if (!pointer) return;
    pointers.delete(event.pointerId);
    if (!cancelled) place(pointer, event.clientX, event.clientY);
    pointer.at = event.timeStamp || clock(); pointer.down = false; pointer.cancelled = cancelled; point.down = pointers.size > 0;
    if (pointer.type === 'touch') point.over = pointers.size > 0;
    pointer.tap = !cancelled && pointer.travel < TAP_PIXELS && pointer.seconds < TAP_SECONDS;
    emit('up', pointer);
    if (pointer.tap) emit('tap', pointer);
  }
  listen(surface, 'pointerdown', onDown);
  listen(surface, 'pointermove', onMove);
  listen(surface, 'pointerup', (event) => end(event, false));
  listen(surface, 'pointercancel', (event) => end(event, true));
  listen(surface, 'lostpointercapture', (event) => end(event, true));
  listen(surface, 'pointerleave', () => { if (!pointers.size) point.over = false; });

  // Nothing scrolls, zooms, or opens a menu.
  const stop = (event) => event.preventDefault();
  listen(root, 'contextmenu', stop);
  listen(root, 'touchmove', stop, { passive: false });
  for (const type of ['gesturestart', 'gesturechange', 'dblclick', 'dragstart', 'selectstart']) listen(root, type, stop, { passive: false });
  listen(root, 'wheel', (event) => {
    event.preventDefault();
    if (off || asleep) return;
    const turn = event.deltaMode === 1 ? event.deltaY / 3 : event.deltaMode === 2 ? event.deltaY : event.deltaY / 100;
    const notches = Math.max(-3, Math.min(3, turn));
    wheel += notches;
    emit('wheel', { notches, x: event.clientX, y: event.clientY, pinch: !!event.ctrlKey });
  }, { passive: false });

  listen(win, 'pointerdown', (event) => { if (!off) use(event.pointerType === 'touch' ? 'touch' : 'mouse'); }, true);
  // Keys are heard at the window, ahead of the page's own handlers further in.
  listen(win, 'keydown', (event) => {
    if (off || event.isComposing) return; if (OURS.test(event.code) || event.code === 'Tab') use('keys');
    if (event.code === 'Escape' || event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); if (!event.repeat) onEscape(); return; }
    if (stale.has(event.code)) { if (event.repeat) { event.preventDefault(); event.stopPropagation(); return; } stale.delete(event.code); }
    if (event.ctrlKey || event.metaKey || event.altKey || !OURS.test(event.code)) return;
    const control = event.target?.closest?.('.play-hud button, .play-hud a, .play-hud [role="slider"], .play-hud [role="radio"], .play-hud input');
    if (control && CONTROLS.test(event.code)) { if (asleep && !/^(Space|Enter)$/.test(event.code)) onKey(event.code); return; } // (its own handler takes it; the page behind is inert. An arrow also ends the picture that plays by itself)
    event.preventDefault(); event.stopPropagation();
    if (event.repeat || held.has(event.code) || onKey(event.code) || asleep) return;
    held.add(event.code); hits.set(event.code, (hits.get(event.code) || 0) + 1);
    for (const own of bound.get(event.code) || []) own.down?.();
    emit('key', event.code, event.timeStamp); // (the second: when it happened, for a play that goes with music)
  }, true);
  const lift = (code, at = clock()) => { if (!held.delete(code)) return; for (const own of bound.get(code) || []) own.up?.(); emit('keyup', code, at); };
  listen(win, 'keyup', (event) => { if (stale.delete(event.code)) { event.preventDefault(); event.stopPropagation(); } lift(event.code, event.timeStamp); }, true);
  function release() {
    for (const code of [...held]) { stale.add(code); lift(code); }
    for (const id of [...pointers.keys()]) end({ pointerId: id }, true);
    hits.clear(); wheel = 0;
  }
  listen(win, 'blur', () => { release(); stale.clear(); }); // (a key let go elsewhere is not heard)

  return {
    pointers, point, drag,
    // what is in use now, from the start screen on: 'touch', 'mouse' or 'keys' (the page's root carries it as data-by too)
    get by() { return by; },
    // on('down' | 'move' | 'up' | 'tap' | 'hover', pointer), on('wheel', { notches }), on('key' | 'keyup', code). Returns a function that takes it off.
    on(type, handler) { if (!hearing.has(type)) hearing.set(type, new Set()); hearing.get(type).add(handler); return () => hearing.get(type)?.delete(handler); },
    // is this key held; how far between two groups of keys (-1 to 1)
    down: (code) => held.has(code),
    axis: (less, more) => [more].flat().some((code) => held.has(code)) - [less].flat().some((code) => held.has(code)),
    // true once for each press of the key, however short, whoever asks first (a core's step)
    hit(code) { const n = hits.get(code) || 0; if (n) hits.set(code, n - 1); return n > 0; },
    bind(codes, own) { for (const code of [codes].flat()) { if (!bound.has(code)) bound.set(code, new Set()); bound.get(code).add(own); } return () => { for (const code of [codes].flat()) bound.get(code)?.delete(own); }; },
    // notches turned since it was last asked (down the page is positive)
    takeWheel() { const turned = wheel; wheel = 0; return turned; },
    endFrame() { for (const pointer of pointers.values()) { pointer.dx = pointer.dy = 0; pointer.path = [{ x: pointer.x, y: pointer.y }]; } },
    release,
    get asleep() { return asleep; },
    sleep(value) { value = !!value; if (value === asleep) return; asleep = value; release(); },
    mute(value) { off = value; if (value) release(); },
    dispose() { off = true; release(); for (const undo of gone) undo(); hearing.clear(); bound.clear(); },
  };
}
