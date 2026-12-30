// STRAIGHT UP: what stands on the picture. The interface is the shared one of the racing games (race-hud.js, look-a.js: version A); the frame tells this file each state (look: 'race'), and it says
// which screen, what the rules' events are called on it, and adds the few parts that are this game's own: the aircraft in the dial, the hint, the ring of the mouse, the stick with two axes and its one key.
import './race-hud.js';
import { FUSE } from './jet-core.js';
const make = (tag, name, more = {}) => { const one = document.createElement(tag); one.className = name; for (const [k, v] of Object.entries(more)) if (k === 'html') one.innerHTML = v; else one.setAttribute(k, v); return one; };
const { createRaceHud, raceClock } = window, clock = (t, places) => raceClock(Math.max(0, t), places), PICTURES = new URL('../../assets/play/20270119/javelin/', import.meta.url).href;
const WORDS = { late: 'Late brake', early: 'Quick away', close: 'Close one', slip: 'Slipstream' }, LAMP = 0.7, EARLY = 0.9; // s a figure of the countdown stands (the frame's); s that the first two narrow places are announced before the lamp

// (u: a pixel of a 1440 x 900 window; wide, tall and low are the interface's three layouts; T: with touch)
const CSS = `
.jet-pic { position: absolute; inset: 0; background: #0b1118 center / cover no-repeat url("${PICTURES}load.3aab619ed3cb.webp"); transition: opacity .18s linear; } .jet-pic.is-tall { background-image: url("${PICTURES}load-tall.fab87f4bc274.webp"); } .jet-pic[data-gone] { opacity: 0; }
.rh.jet[data-low] :is(*, *::before) { backdrop-filter: none !important; } .rh.jet[data-low] { --glass: rgba(11, 17, 24, .66); } .rh.jet[data-low] .apron { background: linear-gradient(180deg, rgba(11, 17, 24, .80), rgba(11, 17, 24, .92)); } /* (no live blur on a weak device) */
.rh.jet :is(.first, .dial, .map, .chain) { will-change: transform; } .rh.jet .dial .port canvas { will-change: transform; } /* (each its own layer: what moves does not paint the rest again) */
/* the aircraft in the dial, on green glass while it stands; no speed in real units: nothing here is a measured figure of the aircraft. Its teeth are dark until they are lit, on bright water and white walls */
.rh.jet .dial .foot { display: none; } .rh.jet .dial .word { font-size: max(14px, 25 * var(--u)); min-height: 24px; } .rh.jet .dial .port { overflow: visible; } .rh.jet .dial .glass { transition: fill .12s linear; } .rh.jet .dial.is-up .glass { fill: rgba(114, 201, 43, .62); }
.rh.jet :is(.map, .dial)::before { display: none; } .rh.jet .dial .seg { fill: rgba(11, 17, 24, .42); } .rh.jet .dial .seg.on { fill: var(--white); stroke: rgba(11, 17, 24, .55); stroke-width: 2; paint-order: stroke; } .rh.jet .dial .seg.near.on { fill: var(--accent); }
.rh.jet .dial { transition: opacity .3s linear; } .rh.jet[data-phase="countdown"] .dial { visibility: hidden; opacity: 0; } /* (nothing over the fourth pad while they wait) */
.rh.jet .chain .words div:nth-child(n+2) { display: none; } /* (one word: the next gate hangs right below it; on a phone it ends above the plate with the time) */
/* a mishap: smaller than a good word and beside the aircraft, which is thrown up through the middle of the picture; on an upright phone below it, left of the dial */
.rh.jet .call.is-bad { left: 25%; top: 37%; } .rh.jet .call.is-bad .slab { background: var(--red); color: var(--white); height: calc(92 * var(--u)); font-size: calc(76 * var(--u)); } .rh.jet.tall .call.is-bad:not(:has(.big)) { left: 126px; top: auto; bottom: 246px; } .rh.jet.tall .call.is-bad .slab { height: 54px; font-size: 41px; padding: 0 20px 0 16px; } .rh.jet.tight.tall .call.is-bad:not(:has(.big)) { left: 116px; bottom: 236px; } .rh.jet.tight.tall .call.is-bad .slab { height: 44px; font-size: 33px; } .rh.jet.tall .call.is-bad .bars3 { display: none; } .rh.jet.low .call.is-bad:not(:has(.big)) { left: 23%; top: 45%; } .rh.jet.low .call.is-bad .slab { height: 48px; font-size: 37px; }
.rh.jet.tall.tight .call:not(:has(.big), .is-bad) { top: 244px; } /* (under the plate with the gate, on a short phone too) */
/* one's own light, trail and mark on the map are one blue: green is one of the others */
.rh.jet { --mine: #2f7bff; } .rh.jet[data-phase="countdown"] .tags { z-index: 1; }
/* no chain behind the word for a mishap, and no advice beside it */
.rh.jet:has(.call.is-bad .slab) :is(.chain, .hint) { visibility: hidden; }
 /* (the name over one's own aircraft stands free below the count) */
.rh.jet .hurt { position: absolute; inset: 0; opacity: 0; box-shadow: inset 0 0 calc(130 * var(--u)) calc(16 * var(--u)) rgba(226, 32, 15, .85); }
.rh.jet .aim { position: absolute; left: -17px; top: -17px; opacity: 0; transition: opacity .12s linear; filter: drop-shadow(0 0 2px rgba(9, 15, 24, .8)); } .rh.jet .aim.is-on { opacity: .85; }
.rh.jet[data-layout="wide"] .end .title .n.time { font-size: calc(124 * var(--u)); height: calc(150 * var(--u)); } .rh.jet.low .end .title .n.time { font-size: 46px; height: 62px; } .rh.jet.tall[data-layout] .end::before { background: linear-gradient(180deg, rgba(9, 15, 24, .55), rgba(9, 15, 24, .34) 19%, rgba(9, 15, 24, 0) 30%, rgba(9, 15, 24, 0) 56%, rgba(9, 15, 24, .45) 84%); } /* (what is read stands on the left; the two figures low on the right, under the aircraft, as in the other races) */
/* what to do next, while it is new to somebody: before the start in the middle below, in the race over the dial, clear of the aircraft */
.rh.jet .hint { position: absolute; right: calc(40 * var(--u)); bottom: calc(396 * var(--u)); height: calc(58 * var(--u)); padding: 0 calc(22 * var(--u)) 0 calc(8 * var(--u)); display: flex; align-items: center; gap: calc(16 * var(--u)); background: var(--glass-deep); font-size: calc(31 * var(--u)); letter-spacing: -.02em; white-space: nowrap; opacity: 0; transform: skewX(var(--slant)) translateY(30%); transition: opacity .14s linear, transform .22s cubic-bezier(.12, .86, .18, 1); }
.rh.jet .hint.is-on { opacity: 1; transform: skewX(var(--slant)); } .rh.jet .hint b { height: calc(42 * var(--u)); padding: 0 calc(15 * var(--u)); display: flex; align-items: center; background: var(--white); color: var(--ink); font-weight: 800; } .rh.jet .hint.is-over b { background: var(--accent); } .rh.jet .hint.is-pad { right: 50%; bottom: 4%; translate: 50% 0; }
.rh.jet:is(.tall, .low) .hint { height: 40px; font-size: 19px; padding: 0 13px 0 6px; gap: 10px; } .rh.jet:is(.tall, .low) .hint b { height: 28px; padding: 0 9px; } .rh.jet.tall .hint { right: auto; left: 28px; bottom: 226px; } .rh.jet.tall .hint.is-pad { left: 50%; translate: -50% 0; } .rh.jet.low .hint, .rh.jet.low .hint.is-pad { right: 50%; bottom: 20px; translate: 50% 0; } .rh.jet.low .call:not(:has(.big), .is-bad) { top: 35%; } .rh.jet.low:has(.call .slab) .dial .word { visibility: hidden; } /* (under the chain, and one word at a time) */
/* the two thumbs: a stick with two axes on the left, one large key on the right. The whole left and the whole right half of the picture take the fingers; one that lands on a pad is handed on. (The box fills the picture: without one the keys hang at its top while they slide in) */
.rh.jet .thumbs :is(.pad, .lever button) { pointer-events: auto; } .rh.jet .thumbs :is(.pad, .lever button) * { pointer-events: none; } .rh.jet[data-touch] .thumbs { display: block; } .rh.jet:not([data-touch], .tall) .thumbs { display: none; }
.rh.jet .pad .rib { background: linear-gradient(90deg, transparent calc(50% - 1px), rgba(255, 255, 255, .26) calc(50% - 1px) calc(50% + 1px), transparent calc(50% + 1px)), linear-gradient(transparent calc(50% - 1px), rgba(255, 255, 255, .26) calc(50% - 1px) calc(50% + 1px), transparent calc(50% + 1px)); }
.rh.jet .pad .fill { display: none; } .rh.jet .pad .knob { inset: 50% auto auto 50%; width: 62px; height: 70px; margin: -35px 0 0 -31px; place-items: start center; padding-top: 7px; } .rh.jet .pad .knob svg { width: 36px; height: 36px; transform: none !important; } .rh.jet .pad .knob.is-held { background: var(--accent); } .rh.jet .pad .tag { bottom: 8px; }
.rh.jet .lever { display: block; } .rh.jet .lever button { width: 100%; height: 100%; padding: 0; text-align: center; font-size: 23px; line-height: 1; letter-spacing: -.02em; } .rh.jet .lever button + button { display: none; } .rh.jet .lever button:is(.is-wanted, [aria-pressed="true"]) { --p: var(--accent); }
.rh.jet.wide .pad { left: 34px; bottom: 34px; width: 190px; height: 178px; } .rh.jet.wide .lever { right: 34px; bottom: 34px; width: 170px; height: 178px; } .rh.jet.wide[data-touch] .map { display: none; } .rh.jet.wide[data-touch] .dial { --u: calc(var(--base) * .62); right: 24px; bottom: 226px; } .rh.jet.wide[data-touch] .hint:not(.is-pad) { bottom: calc(226px + 228 * var(--u)); }
.rh.jet.low .pad { width: 168px; height: 128px; }
.rh.jet.tall .apron { --apron: 206px !important; } .rh.jet.tall .pad { left: 28px; right: auto; bottom: 18px; width: min(166px, 45vw); height: 146px !important; } .rh.jet.tall .lever { right: 26px; bottom: 18px !important; width: min(150px, 38vw) !important; height: 146px !important; } .rh.jet.tall .lever button { font-size: 23px; padding: 0; } .rh.jet.tall .dial { --u: calc(var(--base) * .42) !important; left: auto; right: 10px; bottom: 204px !important; }
@media (prefers-reduced-motion: reduce) { .rh.jet .hint { transition: none; } }
`;
// one sheet for all the races, read once and kept
const sheet = () => { const href = new URL('./race-hud.css', import.meta.url).href; if ([...document.styleSheets].some((s) => s.href === href)) return Promise.resolve(); return new Promise((done) => { const link = make('link', '', { rel: 'stylesheet', href }); link.onload = link.onerror = () => done(); document.head.append(link); }); };

// Stands at once, over a still of the start: the start screen itself, whose large button fills while the game loads (loading()). course() gives it what only the loaded game has.
export async function createHud({ ctx, names, colours, step, gates, length }) {
  await sheet(); if (ctx.signal.aborted) throw new DOMException('The play was left.', 'AbortError');
  const { act } = ctx, { root, surface } = ctx.hud, calm = () => ctx.reducedMotion, touch = matchMedia('(hover: none), (pointer: coarse)').matches || navigator.maxTouchPoints > 0; ctx.hud.style(CSS);
  let live = true, busy = false; const loud = () => ctx.audio.on, begin = (what) => { if (busy) return; busy = true; const go = () => { busy = false; if (live) act.start(); }; if (calm()) go(); else { face.pressed(what); face.sweep(go); } };
  const face = createRaceHud(root, { game: 'javelin', reduced: calm, on(what) { if (!live) return; if (what === 'start' || what === 'again') begin(what); else if (what === 'sound') { act.sound(!loud()); face.sound(loud()); } else if (what === 'music') { act.music(!ctx.music.on); face.music(ctx.music.on); } else if (['resume', 'pause', 'project', 'back'].includes(what)) { face.pressed(what); act[what](); } } });
  const { el: layer } = face, $ = (s) => layer.querySelector(s); layer.classList.add('jet'); layer.toggleAttribute('data-touch', touch); layer.toggleAttribute('data-low', !!ctx.lowTier); surface.after(layer); face.sound(loud()); // (under the curtain, over the surface)
  let pic = make('div', `jet-pic${face.layout === 'tall' ? ' is-tall' : ''}`, { 'aria-hidden': 'true' }); surface.after(pic); let share = 0, beat = 0; const KEYS = touch ? [] : [[['Arrows', 'Mouse'], 'Steer'], [['Space', 'Click'], 'Hold to stand up']];
  face.start({ keys: KEYS, loading: 0 }); { let last = performance.now(); const run = (now) => { if (!live || !pic) return; face.tick(Math.min(0.05, Math.max(0, (now - last) / 1000))); last = now; beat = requestAnimationFrame(run); }; beat = requestAnimationFrame(run); } // (until the first picture of the game itself nobody else steps it)
  const add = (name, html) => { const one = make('div', name, { html, 'aria-hidden': 'true' }); $('.race').append(one); return one; }, hint = add('hint', '<b></b><span></span>'), hurt = add('hurt', ''), aim = add('aim', '<svg viewBox="0 0 34 34" width="34" height="34" fill="none" stroke="#fff" stroke-width="2.6"><circle cx="17" cy="17" r="11"/><circle cx="17" cy="17" r="1.6" fill="#fff" stroke="none"/></svg>');
  const dial = $('.dial'), knob = $('.pad .knob'), pad = $('.pad'), key = $('.lever button'); dial.setAttribute('aria-label', 'How far it is tipped over'); $('.pad .knob svg').outerHTML = '<svg viewBox="0 0 38 38" fill="none" stroke="currentColor" stroke-width="4"><path d="M9 13 3 19l6 6M29 13l6 6-6 6M13 9l6-6 6 6M13 29l6 6 6-6"/></svg>'; for (const one of [pad, ...layer.querySelectorAll('.lever button')]) one.tabIndex = -1; face.place(1, 4);
  $('.thumbs').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); surface.dispatchEvent(new PointerEvent('pointerdown', e)); }, true); // (the surface catches the pointer, and every later word of it)

  // an arrow ends the autopilot's show, though the large button has the keys (the frame hears it only from the surface)
  layer.addEventListener('keydown', (e) => { if (layer.dataset.phase === 'attract' && e.code.startsWith('Arrow')) surface.dispatchEvent(new KeyboardEvent('keydown', { code: e.code, key: e.key, bubbles: true, cancelable: true })); });
  // what was written last, so that only changes are written
  const said = new Map(), set = (name, value, write) => { if (said.get(name) !== value) { said.set(name, value); write(value); } }; let points = [], port = null, turn = 1, hurts = 0, since = 1, taught = { up: 0, over: 0, steer: 0 }, wanted = null, lamp = 3, last = performance.now();
  const call = (text, { bad = false, ...more } = {}) => { $('.call').classList.toggle('is-bad', bad); face.call(text, more); };
  let due = null; const mishap = (text) => { if (face.layout === 'tall') due = { text, left: 0.24 }; else call(text, { bad: true, seconds: 0.9 }); }; // (on an upright phone the word waits until the aircraft has been thrown up past its place)
  const mates = (state) => state.flyers.slice(1).map((one, k) => ({ s: Math.min(length, Math.max(0, one.s)), color: colours[k + 1] }));
  const SCREENS = {
    start({ best, focus }) { face.start({ keys: KEYS, best: best ? best.toLocaleString('en-US') : null, kept: !!pic }); if (focus) face.focus(); pic = pic && (pic.dataset.gone = '', setTimeout(() => layer.parentNode?.querySelector('.jet-pic')?.remove(), 220), cancelAnimationFrame(beat), null); },
    attract: ({ words }) => face.showing(words),
    countdown({ lamp: n }) { lamp = n; if (layer.dataset.screen !== 'race') face.race(true); surface.focus({ preventScroll: true }); call(`${n}`, { big: true, seconds: LAMP - 0.16 }); },
    running(what, state) { if (layer.dataset.screen !== 'race') face.race(true); if (!state.time) call('Go', { seconds: 0.55 }); },
    paused(what, state) {
      face.music(ctx.music?.has ? ctx.music.on : null); const s = face.pause({ change: false, facts: [[clock(state.time), 'Time'], [`${Math.min(state.flyers[0].gate, gates)}/${gates}`, 'Gates'], [`${state.flyers[0].place}/4`, 'Place']] }), items = [...s.querySelectorAll('.item')]; face.plan(points, Math.min(length, state.flyers[0].s), mates(state), { step, closed: false }); face.focus();
      s.addEventListener('keydown', (e) => { const by = { ArrowDown: 1, ArrowUp: -1 }[e.code]; if (!by) return; e.preventDefault(); e.stopPropagation(); items[(items.indexOf(document.activeElement) + by + items.length) % items.length].focus(); }); s.addEventListener('focusin', (e) => items.forEach((one) => one.classList.toggle('on', one === e.target)));
    },
    done({ result: r, words, score, before, fresh }, state) {
      face.result({ title: r.finished ? r.place : null, time: r.finished ? null : 'Time up', score, best: before === null ? null : Math.max(before, score), fresh: fresh && before !== null, note: fresh && before === null ? 'First score' : '', word: 'points', words: words.text ?? words, facts: [[r.chain, 'Longest chain'], [r.misses + r.crashes, 'Mistakes']],
        rows: r.order.map((name, i) => { const k = state.flyers.findIndex((one) => one.name === name), one = state.flyers[k]; return { place: i + 1, name: names[k], color: colours[k], me: !k, value: one.finish !== null ? clock(one.finish, 2) : k ? 'On its way' : 'Out of time' }; }) }); face.focus();
    },
  };
  return { face, layer, touch, get size() { return face.layout; },
    loading(value) { share = Math.max(share, value); face.loading(share); },
    course(given) { ({ points, port } = given); face.port().append(port); face.map.set(points, { step, closed: false, scale: 1.05 }); },
    screen(name, what, state) { layer.dataset.phase = name; SCREENS[name]?.(what, state); },
    press(phase) { if (!['start', 'attract', 'done'].includes(phase)) return false; begin(phase === 'done' ? 'again' : 'start'); return true; }, // Enter or Space on a standing screen
    // the left thumb's stick, -1 to 1 on both axes; null: let go
    thumb(x, y) { set('stick', x === null ? 'none' : `${x.toFixed(2)} ${y.toFixed(2)}`, () => { knob.classList.toggle('is-held', x !== null); knob.style.translate = x === null ? '' : `${x * (pad.offsetWidth / 2 - 31)}px ${-y * (pad.offsetHeight / 2 - 35)}px`; }); },
    aim(point) { set('aim', point ? `${point.x} ${point.y}` : '', () => { aim.classList.toggle('is-on', !!point); if (point) aim.style.translate = `${point.x}px ${point.y}px`; }); },
    // nothing of the last race stays
    fresh() { due = null; said.clear(); hurts = 0; since = 1; lamp = 3; hint.classList.remove('is-on'); hurt.style.opacity = 0; wanted = null; face.quiet(); face.drop(); face.gauge({ word: '' }); },
    // what the rules say happened, only while somebody flies
    event(e) { if (e.type === 'link') face.skill(WORDS[e.how], e.points, { hold: FUSE + 0.1 }); else if (e.type === 'bank') face.bank(); else if (e.type === 'broken') face.drop();
      else if (e.type === 'crash') { hurts = 1; mishap('Crash'); } else if (e.type === 'knock') hurts = Math.max(hurts, 0.5 * e.strength); else if (e.type === 'miss') mishap('Missed'); else if (e.type === 'scrape') mishap('Too low'); else if (e.type === 'stall') call('Stand up', { seconds: 0.9 }); else if (e.type === 'finish') call('Finish', { seconds: 0.75 }); },
    // every picture. heading: of the course where one is, rad; tags: the others in the picture { k, x, y, size }
    draw(state, { phase, dt, real, heading, tags, up }) {
      const now = performance.now(), wall = Math.min(0.05, (now - last) / 1000); last = now; face.freeze(phase !== 'running'); if (['countdown', 'running', 'done'].includes(phase)) this.figures(state, { phase, dt, heading, tags, up }); if (!pic) face.tick(real ?? (dt || wall));
    },
    figures(state, { phase, dt, heading, tags, up }) {
      if (due && (due.left -= dt) <= 0) { const { text } = due; due = null; call(text, { bad: true, seconds: 0.8 }); }
      const [me] = state.flyers; if (hurts > 0) { hurts = Math.max(0, hurts - dt * 1.8); set('hurt', hurts.toFixed(2), (v) => { hurt.style.opacity = v; }); }
      set('over', me.tilt.toFixed(2), (v) => { port.style.transform = `rotate(${(90 * v).toFixed(1)}deg)`; }); set('up', !!up, (v) => { dial.classList.toggle('is-up', v); face.lever(v ? 1 : 0); }); face.gauge({ value: 0.02 + 0.98 * me.tilt }); if ((turn += dt) >= (ctx.lowTier ? 0.066 : 0.03) || !dt) { turn = 0; if (face.layout !== 'low' && !(face.layout === 'tall' && layer.dataset.chain)) face.map.at(Math.min(length, me.s), heading, mates(state)); } // (it draws three paths anew each time)
      face.tags(phase === 'done' ? [] : tags.map(({ k, ...one }) => ({ ...one, place: k ? state.flyers[k].place : 'You', color: colours[k], dark: k < 2 })));
      const soon = phase === 'countdown' && lamp < 3; // from the two on it says what to do at Go: whoever holds the button by then takes off at once
      const early = taught.up < 3 && state.cue.want === 'over' && state.cue.in < EARLY; // the first two narrow places say it earlier: somebody who reads it for the first time needs a second for it
      const want = soon ? 'up' : phase !== 'running' || state.done || me.out ? '' : state.cue.want === 'up' || early ? (me.up ? '' : 'up') : me.up && !(me.auto > 0) && state.cue.in > 1.1 ? 'over' : ''; // (no word to let go while the autopilot helps, or right before a narrow place)
      set('want', want, (v) => { key.classList.toggle('is-wanted', v === 'up'); face.gauge({ word: v === 'up' ? 'Stand up' : v === 'over' ? 'Let go' : '', tone: v ? 'good' : '' }); });
      if (want !== wanted) { if (wanted && !want) taught[wanted]++; wanted = want; }
      set('off', !!me.off, (v) => { key.textContent = v ? 'Stand up' : 'Take off'; }); if (taught.steer < 1 && me.gate > 2) taught.steer = 1; const steer = !want && phase === 'running' && !me.out && taught.steer < 1 && me.gate > 0 && me.tilt > 0.7; // (the first two rings are there to find out how it steers)
      const show = want ? taught[want] < (want === 'up' ? 4 : 3) : steer; set('hint', show ? (want || 'steer') + (state.cue.pad ? 'pad' : '') : '', (v) => { hint.classList.toggle('is-on', !!v); if (!v) return; const over = v.startsWith('over'), waits = v.endsWith('pad'), turn_ = v === 'steer'; hint.classList.toggle('is-over', over); hint.classList.toggle('is-pad', waits); hint.children[0].textContent = turn_ ? (touch ? 'Left thumb' : 'Arrows or mouse') : over ? 'Let go' : touch ? 'Hold' : 'Hold Space or click'; hint.children[1].textContent = turn_ ? (touch ? 'Steer' : 'Fly through the rings') : waits ? 'Take off' : over ? 'Tip over and fly' : 'Stand up'; ctx.hud.say(hint.textContent); });
      if ((since += dt) < 0.1 && dt) return; since = 0; const gate = Math.min(me.gate, gates); face.place(me.place, 4); face.clock(state.time); face.lap(gate, gates, me.s / length, 'Gate'); set('label', `Place ${me.place} of 4, gate ${gate} of ${gates}`, (v) => face.label(v));
    },
    remove() { live = false; cancelAnimationFrame(beat); if (!layer.closest('[data-leaving]')) layer.parentNode?.querySelector('.jet-pic')?.remove(); face.dispose(); } };
}
