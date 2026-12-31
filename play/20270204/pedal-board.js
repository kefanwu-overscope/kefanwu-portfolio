// The pedals before the one who plays: a row of ready sounds (one press each), and the pedalboard behind it (step on a pedal, turn a knob). It joins the
// rack of guitar-pedals.js (what is chosen), the boxes of pedal-boxes.js (what is seen) and the page (what can be pressed). It knows no guitar: whoever
// uses it says where the pedals may stand. guitar.md, "The pedals in the picture", tells how another scene puts them in.
//
// Where they are:
//   floor   on the ground of the scene itself, at their true size, seen by the scene's own camera (a wide window that shows the whole neck)
//   air     a second look, at the same pedals, in a free part of the picture (a wide window that shows a part of the neck)
//   sheet   the same on a dark board over the lower part of the picture (phones, and every start screen)
// Closed, only the pedals of the chosen sound stand there (none on a phone); open, all eight. The pictures of all sizes are in pictures/pedals.
import { createBoxes, BOX, KNOBS } from './pedal-boxes.js';
import { shine } from './guitar-light.js';

const LAYER = 3, PITCH = BOX.wide + BOX.gap, APART = 13, ROW = 9, TILT = 0.26, LEAST = 1.56, FAR = 1250; // millimetres; how far the second look leans towards the player
const TRAVEL = 150; // pixels of drag from one end of a knob to the other, as at the guitar's own
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), safe = (text) => `${text}`.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

const CSS = `
.pb, .pb * { box-sizing: border-box; } .pb { position: absolute; inset: 0; pointer-events: none; font: italic 800 17px/1 var(--display); color: var(--white); z-index: 2; }
.pb[hidden], .pb [hidden] { display: none; }
.pb button { all: unset; box-sizing: border-box; cursor: pointer; pointer-events: auto; touch-action: none; } .pb :is(button, [role="slider"]):focus-visible { outline: 3px solid var(--white); outline-offset: -3px; }
.pb-bar { position: absolute; display: flex; transform: skewX(var(--slant)); background: var(--glass-deep); height: max(48px, calc(50 * var(--u))); pointer-events: auto; }
.pb-bar button { position: relative; flex: 1 1 auto; min-width: 48px; height: 100%; display: flex; align-items: center; justify-content: center; gap: 6px; padding: 0 calc(11 * var(--u)); text-align: center; letter-spacing: -.015em; font-size: max(14px, calc(20 * var(--u))); white-space: nowrap; }
.pb-bar small { font: 600 14px/1 var(--text); font-style: normal; color: var(--soft); opacity: .8; }
.pb-bar button:not([aria-checked="true"], [data-own], [aria-expanded="true"]):hover { background: rgba(255, 255, 255, .14); } .pb-bar [aria-checked="true"] { background: var(--white); color: var(--ink); } .pb-bar [aria-checked="true"] small { color: var(--ink); }
.pb-bar[data-narrow] button { flex: 1 1 0; padding: 0; min-width: 47.6px; font-size: 14px; } @media (max-width: 379px) { .pb-bar[data-narrow] button { font-size: 13px; } }
.pb-bar[data-tight] button { padding: 0 2px; }
.pb-bar .pb-more { border-left: 1px solid rgba(255, 255, 255, .22); } .pb-more[data-own] { background: var(--white); color: var(--ink); } .pb-more[data-own] small { color: var(--ink); } .pb-more[aria-expanded="true"] { background: var(--accent); color: var(--on-accent); } .pb-more[aria-expanded="true"] small { color: inherit; }
.pb-name small { font: 600 14px/1 var(--text); color: var(--soft); }
.pb-name { position: absolute; background: var(--glass-deep); transform: skewX(var(--slant)); padding: 0 14px; height: 32px; display: flex; align-items: center; gap: 9px; font-size: max(14px, calc(19 * var(--u))); white-space: nowrap; }
.rh[data-layout="tall"] .pb-name { height: 24px; padding: 0 10px; font-size: 14px; } .pb .pb-one { position: absolute; transform: skewX(var(--slant)); background: var(--glass-deep); height: 48px; display: flex !important; align-items: center; justify-content: center; gap: 7px; font-size: 16px; letter-spacing: -.02em; white-space: nowrap; } .pb-one svg { width: 12px; height: 8px; fill: none; stroke: currentColor; stroke-width: 2.4; } .pb .pb-one[hidden] { display: none !important; } .pb-one[aria-expanded="true"] { background: var(--accent); color: var(--on-accent); } .pb-one[aria-expanded="true"] :is(i, svg) { display: none; } .pb-one i { width: 9px; height: 9px; border-radius: 50%; background: #ff4a2c; box-shadow: 0 0 7px #ff4a2c; } .pb-one[data-clean] i { background: #6d7782; box-shadow: none; }
.pb .pb-set > * { position: absolute; left: 0; top: 0; } .pb-set [role="slider"] { pointer-events: auto; touch-action: none; cursor: grab; } .pb-set [role="slider"]:active { cursor: grabbing; }
.pb-tip { position: absolute; left: 0; top: 0; padding: 0 12px; height: 32px; display: flex; align-items: center; gap: 8px; background: var(--ink); font-size: 16px; white-space: nowrap; box-shadow: 0 0 0 2px var(--white); transition: opacity .16s; } .pb-tip[data-off] { opacity: 0; } .pb-tip b { font-weight: 800; }
.play-hud[data-state="attract"] .pb { visibility: hidden; }
.rh[data-sheet] .race > .first { opacity: 0; } .rh[data-sheet] .race > :is(.hands, .chords, .neck, .row16, .apron), .rh[data-sheet] .start > :is(.about, .keys, .duo, .picks, .choose), .rh[data-sheet] .start::before, .rh[data-sheet][data-layout="low"] .start .name { visibility: hidden; } .rh[data-pedals] .race .first .clock { visibility: hidden; } .rh[data-layout="wide"]:has(.pb:not([hidden]) .pb-bar:not([hidden])) .race .place .n { font-size: min(calc(154 * var(--u)), calc(var(--word-room, 9999px) / 2.65)); }.rh[data-layout="wide"]:has(.pb:not([hidden]) .pb-bar:not([hidden])) .race .figure { font-size: min(calc(118 * var(--u)), calc(var(--word-room, 9999px) / 3)); } .rh[data-sheet] .dots { clip-path: inset(0 0 var(--sheet, 0px) 0); }
.rh[data-layout="tall"]:has(.pb-one:not([hidden])) .neck { right: 142px; } .rh[data-layout="tall"]:has(.pb:not([hidden])) .start .about { bottom: 354px; } .rh[data-layout="wide"]:has(.pb:not([hidden])) .start .about { top: calc(548 * var(--u)); max-width: calc(900 * var(--u)); }
.play-hud:has(.rh[data-sheet], .rh[data-air]) .kit-own { visibility: hidden; } .rh[data-layout="tall"]:has(.pb-one:not([hidden])) .kit-own { left: auto; right: 14px; top: 66px; bottom: auto; flex-direction: column; gap: 3px; } .rh[data-layout="tall"]:has(.pb-one:not([hidden])) .kit-own i { display: none; } .rh[data-layout="low"]:has(.pb-one:not([hidden])) .kit-own { top: 77px; }
@media (max-width: 789px) { .rh[data-layout="low"]:has(.pb-one:not([hidden])) .kit-own { left: 134px; top: 74px; } .rh[data-layout="low"]:has(.pb-one:not([hidden])) .kit-own button { padding: 0 7px; } }
`;

// ctx: { THREE, hud, audio }, the frame's own.   rack: createRack() (guitar-pedals.js).   unit: the scene's length of a millimetre.
// wants: { floor() -> null or { at: [x, y, z] the first of the eight, look: camera, settled: true once it stands, lead: where the guitar's lead comes from, [x, y, z] in millimetres from the first },
//          modes: the play's modes the pedals belong to; clear() -> null or (y) -> the x where the neck begins at that height (Solo),
//          heard(what) after a choice: 'board' | 'step' | 'knob', shadow(group) when the pedals on the ground have moved }
export function createPedalboard(ctx, { rack, scene, unit, floor = () => null, heard = () => {}, shadow = null, clear = null, deep, click = () => {}, boxes: given = null, modes = ['free', 'lights', 'solo'] }) {
  const { THREE, hud } = ctx, { pedals, boards } = rack, look = hud.look, boxes = given || createBoxes({ THREE, pedals, unit, contact: true, deep }), cam = new THREE.PerspectiveCamera(16, 1, 1, 100); cam.layers.set(LAYER); if (!given) { scene.add(boxes.group); if (scene.environment) shine(boxes.metals, scene.environment, { metal: 1 }); scene.traverse((n) => { if (n.isLight) n.layers.enable(LAYER); }); }
  const layer = (n) => boxes.group.traverse((m) => m.layers.set(n));

  // ---- the page ----
  // (a play may have other modes than these, as STRING THEORY has its bench: there the pedals are away, and their keys do nothing)
  hud.style(`${CSS}.play-hud[data-mode]${modes.map((one) => `:not([data-mode="${one}"])`).join('')} .pb { display: none; }`); const root = document.createElement('div'); root.className = 'pb'; root.hidden = true;
  const cell = (b, k) => `<button type="button" role="radio" aria-checked="false" tabindex="-1" data-board="${b.key}" aria-label="${safe(b.name)}. ${safe(b.line)}"><small aria-hidden="true">${k + 1}</small>${safe(b.name)}</button>`;
  root.innerHTML = `<div class="pb-bar" role="group" aria-label="Sound"><div role="radiogroup" aria-label="Ready sounds" style="display:contents">${boards.map(cell).join('')}</div><button type="button" class="pb-more" aria-expanded="false"><small aria-hidden="true">0</small><span></span></button></div><button type="button" class="pb-one"><i></i><span></span><svg viewBox="0 0 12 8" aria-hidden="true"><path d="M1.5 6.5 6 2l4.5 4.5"/></svg></button><div class="pb-name"><span></span><small></small></div><div class="pb-set" role="group" aria-label="Pedals">${pedals.map((p) => `${p.knobs.map((k) => `<div role="slider" tabindex="0" data-pedal="${p.key}" data-knob="${k.key}" aria-label="${safe(p.name)}, ${safe(k.name.toLowerCase())}" aria-valuemin="0" aria-valuemax="10"></div>`).join('')}<button type="button" data-pedal="${p.key}" aria-label="${safe(p.name)}" aria-pressed="false"></button>`).join('')}</div><div class="pb-tip" data-off aria-hidden="true"><span></span><b></b></div>`;
  look.el.append(root); const $ = (one) => root.querySelector(one), bar = $('.pb-bar'), picks = [...root.querySelectorAll('[data-board]')], more = $('.pb-more'), one = $('.pb-one'), name = $('.pb-name'), tip = $('.pb-tip'), set = $('.pb-set'), parts = [...set.children];
  const say = (text) => hud.say(text), at = (el, x, y, w, h) => { const next = `${Math.round(x)},${Math.round(y)},${Math.round(w)},${Math.round(h)}`; if (el.dataset.at === next) return; el.dataset.at = next; Object.assign(el.style, { left: `${Math.round(x)}px`, top: `${Math.round(y)}px`, width: `${Math.round(w)}px`, height: `${Math.round(h)}px` }); };

  let mode = 'free', phase = 'start', open = false, stand = [], kind = '', where = '', rect = null, scale = 1, dirty = true, told = 0, tipped = 0, gone = false;
  const lit = () => pedals.filter((p) => rack.is(p.key)).map((p) => p.key), running = () => phase === 'running' || phase === 'countdown' || phase === 'paused', starting = () => phase === 'start';

  // ---- what one does ----
  function pick(key) { if (!rack.choose(key)) return; if (!open) stand = lit(); const b = boards.find((x) => x.key === key); say(`${b.name}. ${b.line}`); heard('board'); }
  function step(key) { rack.step(key); if (!open && rack.is(key) && !stand.includes(key)) stand = pedals.map((p) => p.key).filter((k) => k === key || stand.includes(k)); click(rack.is(key)); say(`${pedals.find((p) => p.key === key).name} ${rack.is(key) ? 'on' : 'off'}`); heard('step'); }
  function turn(key, knob, value, speak = false) { rack.set(key, knob, clamp(value, 0, 1)); const p = pedals.find((x) => x.key === key), k = p.knobs.find((x) => x.key === knob); tip.children[0].textContent = k.name; tip.children[1].textContent = rack.say(key, knob); tip.dataset.for = `${key}|${knob}`; tip.removeAttribute('data-off'); tipped = 1.1; if (speak) say(`${k.name} ${rack.say(key, knob)}`); heard('knob'); }
  function toggle(on = !open) { if (on === open || (on && !can())) return; open = on; stand = lit(); dirty = true; look.el.toggleAttribute('data-sheet', open && wantsSheet()); say(open ? 'Pedals. Step on one, or turn a knob.' : `Pedals closed. ${rack.name}`); if (!open && set.contains(document.activeElement)) (more.checkVisibility() ? more : one).focus({ preventScroll: true }); }
  const can = () => (starting() || (running() && mode !== 'solo')) && phase !== 'paused';
  // a press counts when it goes down, as at a string; and it takes no focus: Space goes on strumming
  const press = (el, act) => { el.addEventListener('pointerdown', (e) => { if (e.button) return; e.preventDefault(); act(e); }); el.addEventListener('click', (e) => { if (e.detail === 0) act(null); }); };
  picks.forEach((b, k) => { press(b, () => pick(b.dataset.board)); b.addEventListener('keydown', (e) => { const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.code]; if (!by) return; e.preventDefault(); e.stopPropagation(); const next = picks[(k + by + picks.length) % picks.length]; pick(next.dataset.board); paint(); next.focus(); }); });
  press(more, () => toggle()); press(one, () => toggle());
  for (const el of parts) {
    const { pedal, knob } = el.dataset;
    if (!knob) { press(el, (e) => { step(pedal); if (!e) return; boxes.set(pedal, { down: true }); const up = () => { boxes.set(pedal, { down: false }); for (const t of ['pointerup', 'pointercancel', 'blur']) window.removeEventListener(t, up, true); }; for (const t of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(t, up, true); }); continue; }
    let from = null; el.addEventListener('pointerdown', (e) => { if (e.button) return; e.preventDefault(); el.setPointerCapture?.(e.pointerId); from = { id: e.pointerId, x: e.clientX, y: e.clientY, value: rack.value(pedal, knob) }; turn(pedal, knob, from.value); });
    el.addEventListener('pointermove', (e) => { if (from?.id === e.pointerId) turn(pedal, knob, from.value + (e.clientX - from.x - (e.clientY - from.y)) / TRAVEL); }); for (const t of ['pointerup', 'pointercancel']) el.addEventListener(t, (e) => { if (from?.id === e.pointerId) from = null; });
    el.addEventListener('wheel', (e) => { e.preventDefault(); e.stopPropagation(); turn(pedal, knob, rack.value(pedal, knob) - Math.sign(e.deltaY) * 0.05); }, { passive: false });
    el.addEventListener('keydown', (e) => { const by = { ArrowRight: 0.05, ArrowUp: 0.05, ArrowLeft: -0.05, ArrowDown: -0.05, PageUp: 0.2, PageDown: -0.2, Home: -1, End: 1 }[e.code]; if (!by) return; e.preventDefault(); e.stopPropagation(); turn(pedal, knob, Math.round((rack.value(pedal, knob) + by) * 20) / 20, true); });
  }
  // the frame's phase is another one: at a picture, or at a key that ends the show running by itself
  function follow(now) { if (now !== phase) { const was = phase; phase = now; dirty = true; if (open && (was === 'start') !== (now === 'start')) toggle(false); if (!open) stand = lit(); if ((!starting() && !running()) || (phase === 'paused' && wantsSheet())) toggle(false); } }
  // the number keys: 1 and on for the ready sounds, 0 for the pedals; in every mode, before the start as well
  // (the same press may just have ended the show that runs by itself: hence the frame's phase, not the last picture's)
  const keys = (e) => { const n = /^(?:Digit|Numpad)(\d)$/.exec(e.code || '')?.[1]; if (!n || root.hidden || !root.checkVisibility()) return; follow(ctx.phase || phase); if (e.repeat || e.isComposing || e.ctrlKey || e.metaKey || e.altKey || !(starting() || running()) || phase === 'paused') return; if (n === '0') toggle(); else if (boards[n - 1]) pick(boards[n - 1].key); };
  window.addEventListener('keydown', keys, true); const off = rack.listen(() => { dirty = true; });

  // ---- where everything stands ----
  const layout = () => look.layout, wantsSheet = () => starting() || layout() !== 'wide';
  const box = (q) => { const el = look.el.querySelector(q), b = el?.checkVisibility({ visibilityProperty: false }) ? el.getBoundingClientRect() : null; return b?.width ? b : null; };
  // how far apart the pedals of a closed board stand: a few with air between them, many close together
  const shaded = (r) => { const pad = Math.ceil(18 * scale); return { ...r, x: r.x - pad, y: r.y - pad, width: r.width + 2 * pad, height: r.height + 2 * pad, pad }; }; // (room for the soft shadow round them: without it the picture's edge cut it off)
  const between = () => (stand.length > 3 ? PITCH : BOX.wide + APART), wide1 = () => BOX.wide + (stand.length - 1) * between();
  function arrange() {
    const W = innerWidth, H = innerHeight, u = parseFloat(look.el.style.getPropertyValue('--base')) || 1, wide = layout() === 'wide', ground = running() && mode !== 'solo' && wide ? floor() : null, small = wide ? 0 : 1;
    kind = open ? (wantsSheet() ? 'sheet' : ground ? 'floor' : 'air') : running() && wide ? (ground ? 'floor' : 'air') : 'none'; const beside = kind === 'air' && mode === 'solo' ? clear?.() : null; if (kind === 'air' && mode === 'solo' && (!beside || !stand.length)) kind = 'none';
    // the row of sounds
    const row = starting() || (open && !ground) || wide; const seven = starting() && mode === 'solo' && !wide, short = seven && !open && H < 700; bar.hidden = !(row && can()) || short; one.hidden = !(can() && !wide && (seven || (running() && !open))); name.hidden = !(running() && phase !== 'paused' && layout() !== 'low' && mode === 'solo'); more.hidden = seven; one.dataset.says = seven ? (open ? 'Close' : short ? '' : 'Pedals') : '';
    const lines = kind === 'sheet' && layout() === 'tall' ? 2 : 1, across = 8 / lines; let list = open ? pedals.map((p) => p.key) : kind === 'none' ? [] : stand, tight = false;
    if (kind === 'sheet') {
      const most = wide ? 1.96 : 2.0, room = W - (small ? 14 : 124 * u); scale = clamp(Math.min(room / (across * BOX.wide + (across - 1) * 7), (H * (wide ? 0.32 : layout() === 'low' ? 0.36 : 0.6) / lines - 6) / BOX.long), LEAST, most); const high = Math.round((lines * BOX.long * 1.02 + (lines - 1) * ROW + 12) * scale + 48 + 26);
      rect = { x: 0, y: H - high, width: W, height: high, top: 62 };
    } else if (beside && kind === 'air') { const top = 218 * u + 32 + 8, left = 52 * u, long = wide1(), lean = 8; let most = Math.min(0.2 * H / BOX.long, 1.9); const touches = () => left + long * most + lean > beside(top + BOX.long * most) - 10; while (most > LEAST && touches()) most -= 0.02; if (touches()) kind = 'none'; /* (too many for the place beside the neck, their words would be too small to read: the name alone) */ scale = most; rect = shaded({ x: left - 14, y: top, width: long * scale + 2 * 14, height: (BOX.long + 14) * scale, top: 0 }); }
    else if (kind === 'air') { const top = 84 * Math.max(u, 0.9), long = open ? 8 * BOX.wide + 7 * 6 : wide1() + 8, from = Math.max(336, 432 * u); scale = clamp(Math.min((W - from - 8) / (8 * PITCH), 0.215 * H / BOX.long), LEAST, 2); const width = long * scale + 22, x = Math.min(open ? from : Math.max(from, 0.5 * W - width / 2), W - width - 4); tight = W < 1150 && x < 340; rect = { x, y: top, width, height: (BOX.long + 8) * scale, top: 0 }; if (!open) rect = shaded(rect); }
    else rect = null; if (kind === 'none') { rect = null; list = []; } look.el.toggleAttribute('data-pedals', tight); look.el.toggleAttribute('data-air', kind === 'air' && api.long);
    // the bar: over the tiles before the start, beside the tools while one plays, at the head of the sheet
    const tools = box('.tools'), size = bar.style, narrow = small || (W < 1150 && !starting()); bar.toggleAttribute('data-narrow', !!narrow); bar.removeAttribute('data-tight'); size.width = narrow && !small && kind !== 'sheet' ? `${Math.min(460, (tools?.left ?? W) - 12 - 338)}px` : 'auto';
    if (kind === 'sheet') Object.assign(size, { left: `${small ? 14 : 62 * u}px`, right: small ? '9px' : 'auto', top: `${rect.y + 14}px`, bottom: 'auto' });
    else if (starting()) { const duo = box('.duo'), tall = layout() === 'tall', low = layout() === 'low'; if (tall) Object.assign(size, { left: '16px', right: '9px', top: 'auto', bottom: `${box('.picks') ? H - box('.picks').top + 8 : 294}px` }); else if (low) { const edge = W < 600 ? 10 : 24; Object.assign(size, { left: `${Math.min(320, W - edge - 334)}px`, right: `${edge}px`, top: 'auto', bottom: '138px' }); } /* (seven sounds of 48 px each) */ else { const hint = box('.keys'); Object.assign(size, { left: `${duo ? duo.right + 12 : 84 * u}px`, right: 'auto', top: 'auto', bottom: `${236 * u}px` }); bar.toggleAttribute('data-tight', !!duo); if (duo) size.width = `${Math.min(740 * Math.max(u, 0.8), (hint?.left ?? W) - duo.right - 34)}px`; } }
    else Object.assign(size, { left: 'auto', right: `${W - (tools?.left ?? W) + Math.min(12, 14 * u)}px`, top: `${tools?.top ?? 24}px`, bottom: 'auto' });
    look.el.style.setProperty('--word-room', running() && layout() === 'wide' && !bar.hidden && tools ? `${Math.round(tools.left - bar.offsetWidth - 74 * u - 24)}px` : ''); // (the large word stays clear of the row of sounds, which is longer while it offers Unmute; widths, for both come in from the side)
    if (!one.hidden && seven) { const title = box('.start .name') || { bottom: layout() === 'low' ? 60 : 200 }; if (layout() === 'low') at(one, (tools?.left ?? W) - 10 - 100, 12, 100, 48); else at(one, W - 14 - 104, title.bottom - 58, 104, 48); }
    else if (!one.hidden) { const strip = box('.neck'), tall = layout() === 'tall'; if (tall && strip && mode === 'free') at(one, W - 26 - 104, strip.top + strip.height / 2 - 24, 104, 48); else if (tall) at(one, W - 14 - 90, (tools?.bottom ?? 58) + 8, 90, 48); else if (W < 790) at(one, 26, 77, 100, 48); else at(one, (tools?.left ?? W) - 10 - 100, 12, 100, 48); }
    if (!name.hidden) Object.assign(name.style, wide ? { left: `${52 * u}px`, top: `${218 * u}px` } : { left: '20px', top: '114px' }); // (on an upright phone: under the score)
    // the boxes
    const spot = {}; if (kind === 'floor') { const { at: [x, y, z] } = ground; boxes.group.position.set(x + BOX.wide / 2 * unit, y, z); const middle = 3.5 * PITCH; list.forEach((key, k) => { spot[key] = [open ? k * PITCH : middle + (k - (list.length - 1) / 2) * between(), 0]; }); }
    else { boxes.group.position.set(0, 0, 0); const step = open ? (lines === 2 ? Math.min((rect.width / scale - BOX.wide - 8) / (across - 1), BOX.wide + 16) : Math.min(PITCH + 4, (rect.width / scale - BOX.wide - 6) / (across - 1))) : between(); const n = open ? across : list.length; list.forEach((key, k) => { spot[key] = [(k % across - (n - 1) / 2) * step, (Math.floor(k / across) - (lines - 1) / 2) * (BOX.long + ROW)]; }); }
    const was = where; where = `${kind}${open}${mode}`; boxes.under(kind !== 'floor'); boxes.rails(kind === 'sheet' || (kind === 'air' && open) ? lines : 0, rect ? rect.width / scale + 40 : 0); layer(kind === 'floor' ? 0 : LAYER);
    boxes.place(spot, { leads: kind === 'floor' ? { from: ground.lead || [[-90, 2.2, 60], [-60, 2.2, 34], [-38, 2.2, -10]], to: [[(open ? 8 : 6) * PITCH, 2.2, 6], [(open ? 9.5 : 8) * PITCH, 2.2, -18], [13 * PITCH, 2.2, 10]] } : kind !== 'none', cut: ctx.reducedMotion || kind === 'sheet' || !['', 'none', kind].includes(was.split(/true|false/)[0]) }); root.dataset.kind = kind; // (cut: from one place to another at once; where nothing stood they rise)
    if (rect) { aim(); look.el.style.setProperty('--sheet', `${rect.height}px`); }
  }
  function aim() { const h = rect.height, w = rect.width, middle = (rect.top + h) / 2 - h / 2; cam.aspect = w / h; cam.fov = 2 * Math.atan(h / scale / 2 / FAR) * 180 / Math.PI; const s = unit, c = Math.cos(TILT), n = Math.sin(TILT), up = middle / scale; // (the middle of the pedals stands in the middle of what the head leaves)
    const y = 16, z = 3 - up / c; cam.position.set(0, (y + FAR * c) * s, (z + FAR * n) * s); cam.near = 0.4 * FAR * s; cam.far = 2 * FAR * s; cam.up.set(0, 1, 0); cam.lookAt(0, y * s, z * s); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); }
  // where a point of the boxes is on the page
  const V = new THREE.Vector3(); function project(p, camera, r) { V.fromArray(p).project(camera); return [r.x + (V.x + 1) / 2 * r.width, r.y + (1 - V.y) / 2 * r.height]; }
  function targets(ground) {
    const eye = kind === 'floor' ? ground?.look : cam, r = kind === 'floor' ? { x: 0, y: 0, width: innerWidth, height: innerHeight } : rect, live = kind !== 'none' && eye && r && can() && !(mode === 'solo' && running());
    for (const el of parts) {
      const b = boxes.box(el.dataset.pedal), show = live && b.size > 0.98; if (el.hidden === show) el.hidden = !show; if (!show) continue;
      const k = el.dataset.knob ? pedals.find((p) => p.key === b.key).knobs.findIndex((x) => x.key === el.dataset.knob) : 2, third = BOX.long / 3, z0 = -BOX.long / 2 + k * third, all = [[-BOX.wide / 2, z0], [BOX.wide / 2, z0], [-BOX.wide / 2, z0 + third], [BOX.wide / 2, z0 + third]].map(([x, z]) => project(boxes.point(b.key, x, z), eye, r)), xs = all.map((p) => p[0]), ys = all.map((p) => p[1]), high = Math.max(48, (ys[2] + ys[3] - ys[0] - ys[1]) / 2), mid = ys.reduce((a, v) => a + v, 0) / 4 + (high === 48 && k === 2 ? 1 : 0), w = Math.max(48, (xs[1] + xs[3] - xs[0] - xs[2]) / 2), cx = xs.reduce((a, v) => a + v, 0) / 4; at(el, cx - w / 2, mid - high / 2, w, high);
    }
    if (tip.dataset.for && !tip.hasAttribute('data-off')) { const [key, knob] = tip.dataset.for.split('|'), k = pedals.find((p) => p.key === key).knobs.findIndex((x) => x.key === knob); if (eye && r) { const [x, y] = project(boxes.point(key, KNOBS[k][0], KNOBS[k][1] - 14, BOX.high + 10), eye, r), w = tip.offsetWidth; tip.style.transform = `translate(${Math.round(clamp(x - w / 2, 8, innerWidth - w - 8))}px, ${Math.round(y - 38)}px) skewX(-12deg)`; } }
  }
  const write = (el, text) => { if (el.textContent !== text) el.textContent = text; };
  function paint() {
    const now = rack.board; picks.forEach((b, k) => { b.setAttribute('aria-checked', b.dataset.board === now); b.tabIndex = b.dataset.board === now || (!now && !k) ? 0 : -1; const cap = b.firstChild; cap.hidden = !caps(); }); more.firstChild.hidden = !caps(); more.setAttribute('aria-expanded', open); more.toggleAttribute('data-own', !now && !open); write(more.lastChild, open ? 'Close' : now ? 'Pedals' : caps() ? rack.name : 'Mine'); write(one.children[1], one.dataset.says || (now ? rack.name : 'Mine')); one.setAttribute('aria-label', open ? 'Close the pedals' : `Sound: ${rack.name}. Open the pedals`); one.setAttribute('aria-expanded', open); one.toggleAttribute('data-clean', !lit().length); write(name.firstChild, rack.name); write(name.lastChild, caps() ? `Keys 1 to ${boards.length}` : '');
    for (const p of pedals) boxes.set(p.key, { on: rack.is(p.key), knobs: p.knobs.map((k) => rack.value(p.key, k.key)) });
    for (const el of parts) { const { pedal, knob } = el.dataset; if (knob) { el.setAttribute('aria-valuenow', Math.round(100 * rack.value(pedal, knob)) / 10); el.setAttribute('aria-valuetext', rack.say(pedal, knob)); } else el.setAttribute('aria-pressed', rack.is(pedal)); }
  }
  const mouse = matchMedia('(hover: hover) and (pointer: fine)'), caps = () => mouse.matches && layout() === 'wide' && innerWidth > 1150;

  // ---- the second look ----
  const flat = new THREE.Scene(), eye2 = new THREE.OrthographicCamera(0, 1, 1, 0, -1, 1), plate = new THREE.BufferGeometry(); plate.setAttribute('position', new THREE.BufferAttribute(new Float32Array(18), 3)); plate.setAttribute('color', new THREE.BufferAttribute(new Float32Array(24), 4)); plate.setIndex([0, 1, 2, 0, 2, 3]);
  const dark = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }), sheet = new THREE.Mesh(plate, dark), edge = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ depthTest: false, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })); edge.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3)); edge.geometry.setIndex([0, 1, 2, 0, 2, 3]); sheet.frustumCulled = edge.frustumCulled = false; edge.renderOrder = 1; flat.add(sheet, edge);
  function render(renderer) {
    if (gone || root.hidden || !rect || (kind !== 'air' && kind !== 'sheet')) return; const before = { clear: renderer.autoClear, shadows: renderer.shadowMap.autoUpdate }, H = ctx.height, y = H - rect.y - rect.height, open2 = open && (kind === 'sheet' || kind === 'air'); if (!open2 && !stand.length) return;
    renderer.autoClear = false; renderer.shadowMap.autoUpdate = false; renderer.setViewport(rect.x, y, rect.width, rect.height); renderer.setScissor(rect.x, y, rect.width, rect.height); renderer.setScissorTest(true);
    if (open2) {
      const over = kind === 'sheet', lean = over ? 26 / rect.height : 0, p = plate.attributes.position, c = plate.attributes.color; [[0, 0], [1, 0], [1, 1], [0, 1 - lean]].forEach(([x, z], i) => { p.setXYZ(i, x, z, 0); }); const low = new THREE.Color('#0b1118'), high = new THREE.Color('#1b242e'); [low, low, high, high].forEach((v, i) => c.setXYZW(i, v.r, v.g, v.b, over ? 0.97 : 0.86)); p.needsUpdate = c.needsUpdate = true;
      const e = edge.geometry.attributes.position, t = 4 / rect.height; edge.visible = over; [[0, 1 - lean - t], [1, 1 - t], [1, 1], [0, 1 - lean]].forEach(([x, z], i) => e.setXYZ(i, x, z, 0)); e.needsUpdate = true; edge.material.color.set(getComputedStyle(look.el).getPropertyValue('--accent').trim() || '#e2200f'); renderer.render(flat, eye2);
    }
    const lamps = scene.environmentIntensity; scene.environmentIntensity = 0.62 * lamps; renderer.clearDepth(); renderer.render(scene, cam); scene.environmentIntensity = lamps; renderer.setScissorTest(false); renderer.setViewport(0, 0, ctx.width, ctx.height); renderer.autoClear = before.clear; renderer.shadowMap.autoUpdate = before.shadows;
  }

  // the parts of the page the sounds stand beside: they come in from the side, and are looked up again every sixth of a second, not at every picture
  const near = () => [['.duo', 'right'], ['.picks', 'top'], ['.start .name', 'bottom'], ['.keys', 'left'], ['.first', 'top'], ['.tools', 'left']].map(([q, side]) => Math.round(box(q)?.[side] ?? 0)).join();
  let seen = '', still = false, around = '', beats = 0; const api = {
    boxes, root, rack, get open() { return open; }, toggle, pick, step, turn, get kind() { return kind; }, get rect() { return rect; }, get standing() { return stand; }, get long() { return open || stand.length > 4; }, // (long: as wide as the open one)
   
    mode(value) { mode = value; dirty = true; }, show(on) { if (root.hidden === !on) return; if (!on) toggle(false); root.hidden = !on; where = seen = ''; beats = 0; dirty = true; for (const el of parts) el.dataset.at = ''; if (on) stand = lit(); },
    // once a picture. phase: the frame's
    draw(dt, now) {
      follow(now); if (!(beats++ % 10)) around = near();
      const ground = running() && mode !== 'solo' && layout() === 'wide' ? floor() : null, sign = `${phase}|${mode}|${open}|${layout()}|${innerWidth}x${innerHeight}|${!!ground}|${ground?.settled}|${stand}|${ground?.at}|${around}|${mode === 'solo' && running() && !!clear?.()}`; if (sign !== seen) { seen = sign; dirty = true; }
      if (dirty) { dirty = false; look.el.toggleAttribute('data-sheet', open && wantsSheet()); root.dataset.screen = starting() ? 'start' : 'play'; arrange(); paint(); told = 2; }
      const moved = boxes.update(dt, !!ctx.reducedMotion); if (moved || told > 0 || (kind === 'floor' && ground && !ground.settled)) { targets(ground); if (told > 0) told--; }
      if (kind === 'floor' && shadow) { if (moved && boxes.moving) still = false; else if (!still) { still = true; shadow(boxes.group); } } else if (shadow && kind !== 'floor' && still !== null) { still = null; shadow(null); }
      if (tipped > 0 && (tipped -= dt) <= 0) tip.setAttribute('data-off', ''); if (tipped > 0) targets(ground);
    },
    render, dispose() { if (gone) return; gone = true; off(); window.removeEventListener('keydown', keys, true); if (!root.closest('[data-leaving]')) { for (const name of ['data-sheet', 'data-air', 'data-pedals']) look.el?.removeAttribute?.(name); root.remove(); } /* (else it fades and goes with the display) */ if (!given) boxes.dispose(); plate.dispose(); dark.dispose(); edge.geometry.dispose(); edge.material.dispose(); },
  };
  return api;
}
