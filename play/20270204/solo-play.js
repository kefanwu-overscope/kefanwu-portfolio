// FRET NOT, the solo: a rhythm game on four lanes. The rules are solo-core.js, the music solo-songs.js and solo-band.js, the lanes solo-way.js; this file joins
// them with the guitar of guitar-play.js: presses in at the time they happened, the band and the picture by one clock.
//
// A press is judged by the time of its event, laid on the audio clock (`band.time`), which counts the sound's way to the ear; so neither a slow picture nor a busy
// page makes it later. The tiles stand where that same clock says at the moment they are drawn.
import * as core from './solo-core.js';
import { SONGS, KEYS, song as songOf, clockOf } from './solo-songs.js';
import { createBand } from './solo-band.js';
import { createWay, plan } from './solo-way.js';
import { songList } from './solo-list.js';
import { fingerPoint, stringPoint, gapAt, fretX } from './guitar-map.js';
import { toWorld, fit, focal } from './guitar-view.js';
import { DISC, CELL, WAVE } from './guitar-stage.js';

const HALL = new URL('../../assets/play/20270204/guitar/hall.webp', import.meta.url).href, SHORT = { mountain: 'Mountain King', elise: 'Für Elise', stlouis: 'St. Louis Blues', entertainer: 'Entertainer', fifth: 'Symphony No. 5', march: 'Turkish March', toccata: 'Toccata', moonlight: 'Moonlight', csardas: 'Csárdás', asturias: 'Asturias', summer: 'Summer', caprice: 'Caprice No. 24' };
const LEVELS = [['easy', 'Easy'], ['normal', 'Normal'], ['hard', 'Hard']], LETTERS = ['D', 'F', 'J', 'K'], clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
const CSS = `
.solo { position: absolute; inset: 0; pointer-events: none; overflow: hidden; font-style: italic; color: #fff; --u: 1px; }
.solo[hidden], .solo [hidden] { display: none; }
.solo .key { position: absolute; left: 0; top: 0; font: italic 900 24px/1 var(--display); transform-origin: 0 0; }
.solo .key b { display: block; transform: translate(-50%, -50%); } .solo .key[data-on] b { transform: translate(-50%, calc(-50% + 4px)); }
.solo .word { position: absolute; left: 0; top: 0; font: italic 900 calc(44 * var(--u))/1 var(--display); letter-spacing: -.02em; white-space: nowrap; opacity: 0; text-shadow: 0 2px 0 #0b1118, 0 0 14px #0b1118cc; }
.solo .hint { position: absolute; margin: 0; padding: 0 16px; font: italic 700 calc(max(15px, 19 * var(--u)))/2.15 var(--display); white-space: nowrap; letter-spacing: 0; background: #0b1118; transform: translate(-50%, -50%) skewX(-12deg); transition: opacity .3s; } .solo .hint span { display: block; transform: skewX(6deg); } .solo .hint[data-off] { opacity: 0; } .solo[data-kind="low"] .hint { font-size: 14px; line-height: 26px; }
.solo[data-kind="wide"]::after { content: ""; position: absolute; inset: 45% 0 0 auto; width: calc(300 * var(--u)); z-index: -1; background: radial-gradient(80% 60% at 78% 52%, #0b111873, #0b111800); }
.solo::before { content: ""; position: absolute; inset: 0 0 auto; height: 176px; opacity: var(--body, 0); background: linear-gradient(#0b1118c8 62%, #0b111800); }
.solo .word[data-kind="good"] { color: #cfe9f7; } .solo .word[data-kind="miss"] { color: #aeb9c3; }
.solo .times { position: absolute; display: grid; justify-items: start; }
.solo .times b { transform-origin: 100% 60%; font: italic 900 calc(124 * var(--u))/.86 var(--display); letter-spacing: -.05em; text-shadow: 0 calc(5 * var(--u)) 0 #0b111899, 0 0 24px #0b111866; }
.play-hud[data-mode="solo"] .ph[data-layout="low"] .times { padding: 8px 14px 9px 12px; } .play-hud[data-mode="solo"] .ph[data-layout="low"] .times::before { content: ""; position: absolute; inset: 0; z-index: -1; background: #0b1118b8; transform: skewX(-12deg); }
.solo .times[data-n="4"] b { color: var(--earned, #ffc51f); } .solo .times[data-n="1"] b { opacity: .78; }
.solo .pips { display: flex; gap: calc(5 * var(--u)); margin-top: calc(14 * var(--u)); transform: skewX(-12deg); } .solo .pips i { width: calc(19 * var(--u)); height: calc(13 * var(--u)); background: #0b1118a6; box-shadow: inset 0 0 0 1px #ffffff55; } .solo .pips i[data-on] { background: #fff; box-shadow: none; } .solo .times[data-n="4"] .pips i { background: #ffc51f; box-shadow: none; }
.solo .crowd { position: absolute; font: italic 800 calc(19 * var(--u))/1 var(--display); text-shadow: 0 0 8px #0b1118cc; } .solo .crowd i { display: block; height: calc(12 * var(--u)); margin-top: calc(8 * var(--u)); background: #0b1118a6; transform: skewX(-12deg); overflow: hidden; } .solo .crowd u { display: block; height: 100%; background: #fff; transform-origin: 0 0; } .solo .crowd[data-low] u { background: var(--limit, #e2200f); }
.solo .thumb { position: absolute; background: #0b111880; box-shadow: inset 0 0 0 2px #ffffff8c; transform: skewX(-6deg); } .solo .thumb[data-on] { background: #ffffffd9; box-shadow: none; } .solo .thumb u { position: absolute; left: 24%; right: 24%; bottom: 16px; height: 5px; background: #fff; } .solo .thumb[data-on] u { background: #e2200f; }
.play-hud[data-mode="solo"] .ph .race .apron { display: none !important; }
.play-hud[data-mode="solo"] .ph[data-layout="tall"] .first { left: 20px; top: 68px; bottom: auto; gap: 9px; align-items: flex-start; } .play-hud[data-mode="solo"] .ph[data-layout="tall"] .place { height: 40px; } .play-hud[data-mode="solo"] .ph[data-layout="tall"] .first .n { font-size: clamp(36px, 11.2vw, 48px); line-height: 40px; } .play-hud[data-mode="solo"] .ph[data-layout="tall"] .strip > * { height: 23px; font-size: 14px; padding: 0 7px; } .play-hud[data-mode="solo"] .ph.tight[data-layout="tall"] .strip > * { font-size: 13px; padding: 0 5px; } .play-hud[data-mode="solo"] .ph.tight[data-layout="tall"] .strip b { font-size: 14px; } .play-hud[data-mode="solo"] .ph[data-layout="tall"] .strip b { font-size: 15px; } .play-hud[data-mode="solo"] .ph[data-layout="tall"] .under { min-width: 92px; }
.play-hud[data-mode="solo"] .ph[data-layout="tall"] .crowd, .play-hud[data-mode="solo"] .ph[data-layout="low"] .crowd { display: flex; align-items: center; gap: 6px; font-size: 13px; } .play-hud[data-mode="solo"] .ph:is([data-layout="tall"], [data-layout="low"]) .crowd[hidden] { display: none; } .play-hud[data-mode="solo"] .ph:is([data-layout="tall"], [data-layout="low"]) .crowd i { flex: 1; height: 8px; margin: 0; }
.play-hud[data-mode="solo"] .ph[data-layout="low"] .first { display: block; left: 24px; top: 14px; } .play-hud[data-mode="solo"] .ph[data-layout="low"] .place { height: 42px; } .play-hud[data-mode="solo"] .ph[data-layout="low"] .first .n { font-size: 48px; line-height: 42px; } .play-hud[data-mode="solo"] .ph[data-layout="low"] .under { margin-top: 5px; } .play-hud[data-mode="solo"] .ph[data-layout="low"] .strip { flex-direction: row; }
`;

export function createSolo(ctx, rig) {
  const { THREE, hud } = ctx, { g, set, strings, marks, colors } = rig, way = createWay(ctx), band = createBand({ audio: ctx.audio, pickups: g.pickups, body: rig.body });
  const calm = () => ctx.reducedMotion, chosen = () => { const set = { tune: KEYS[0], level: 'easy', ...ctx.setting }; return KEYS.includes(set.tune) ? set : { ...set, tune: KEYS[0] }; }, state = () => ctx.runner?.state;

  // ---- the page: letters on the line, the word, the chain, the crowd ----
  hud.style(CSS); const root = document.createElement('div'); root.className = 'solo'; root.setAttribute('aria-hidden', 'true'); root.hidden = true;
  root.innerHTML = `${LETTERS.map((c) => `<span class="key"><b>${c}</b></span>`).join('')}${LETTERS.map(() => '<i class="thumb" hidden><u></u></i>').join('')}<b class="word"></b><p class="hint"><span></span></p><div class="times"><b></b><div class="pips">${'<i></i>'.repeat(core.CHAIN)}</div></div><div class="crowd" hidden><span>Crowd</span><i><u></u></i></div>`;
  hud.look.el.querySelector('.shade').after(root); const $ = (one) => root.querySelector(one), letters = [...root.querySelectorAll('.key')], pads = [...root.querySelectorAll('.thumb')], word = $('.word'), hint = $('.hint'), times = $('.times'), pips = [...root.querySelectorAll('.pips i')], crowd = $('.crowd'), level = $('.crowd u');
  let spoken = null; function say(text, kind, lane) {
    word.textContent = text; word.dataset.kind = kind; spoken?.cancel(); const { x, line, u } = way.view, kindOf = way.view.kind, at = kindOf === 'wide' ? [way.view.w - 104 * u, line + 52 * u] : kindOf === 'low' ? [x + 2 * way.view.lane + 84, 208] : [x + 0.12 * way.view.w, way.view.top - 4]; void lane;
    const base = `translate(${at[0]}px, ${at[1]}px) translate(-50%, -50%)`; spoken = word.animate(calm() ? [{ transform: base, opacity: 1 }, { transform: base, opacity: 1, offset: 0.9 }, { transform: base, opacity: 0 }] : [{ transform: `${base} scale(${kind === 'miss' ? 1 : 1.12})`, opacity: 0.85 }, { transform: `${base} scale(1)`, opacity: 1, offset: 0.16 }, { transform: `${base} scale(1)`, opacity: 1, offset: 0.72 }, { transform: `${base} translateY(6px) scale(.96)`, opacity: 0 }], { duration: 520, easing: 'ease-out' });
  }
  let painted = {}; const once = (name, value, run) => { if (painted[name] === value) return; const first = !(name in painted); painted[name] = value; run(value, first); };
  function board(s) {
    once('times', s.times, (n, first) => { times.dataset.n = n; times.firstChild.textContent = `x${n}`; if (!first && n > 1 && !calm()) times.firstChild.animate([{ transform: 'scale(1.5)' }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.9,.3,1)' }); });
    once('hint', learnt > 1, (off) => hint.toggleAttribute('data-off', off)); once('body', Math.round(10 * bodyIn()), (v) => root.style.setProperty('--body', v / 10)); // (what to do stands there until it has been done)
    once('pips', s.times >= core.TIMES ? core.CHAIN : s.chain % core.CHAIN, (n) => pips.forEach((one, k) => one.toggleAttribute('data-on', k < n)));
    if (s.crowd !== null) { once('crowd', Math.round(100 * s.crowd), (v) => { level.style.transform = `scaleX(${v / 100})`; }); once('low', s.crowd < core.LOW, (low) => crowd.toggleAttribute('data-low', low)); } once('has', s.crowd !== null, (on) => { crowd.hidden = !on; });
    way.keys.forEach((key, k) => once(`key${k}`, key.down, (on) => { letters[k].toggleAttribute('data-on', on); pads[k].toggleAttribute('data-on', on); }));
  }

  // ---- where everything stands ----
  let screen = null, strip = null, hand = 5, handAt = null, finger = matchMedia('(pointer: coarse)').matches; const axes = {};
  function measure() {
    const w = ctx.width, h = ctx.height, kind = hud.look.layout, free = hud.free(), p = plan(w, h, kind, { calm: calm() }); way.resize(p); screen = { w, h, kind, free: [free.x + free.width / 2, free.y + free.height / 2] };
    root.style.setProperty('--u', `${kind === 'wide' ? Math.max(0.72, p.u) : kind === 'low' ? 0.5 : 0.54}px`); const touch = finger && kind === 'low';
    letters.forEach((one, k) => { const [x, y] = p.at(k - 1.5, 0); one.style.transform = `translate(${x.toFixed(1)}px, ${(y - 1).toFixed(1)}px)`; one.style.fontSize = `${kind === 'wide' ? Math.max(24, 32 * p.u) : kind === 'low' ? 19 : 24}px`; one.hidden = finger; });
    pads.forEach((one, k) => { one.hidden = !touch; const edge = p.x - 2 * p.lane - 14, each = (edge - 22) / 2, x = k < 2 ? 16 + k * (each + 6) : w - 16 - (4 - k) * each - (3 - k) * 6; Object.assign(one.style, { left: `${x}px`, top: `${h - 118}px`, width: `${each - 4}px`, height: '104px' }); });
    const u = p.u; if (kind === 'wide') place(times, { left: w - 172 * u, top: p.line - 150 * u }); else if (kind === 'low') place(times, { left: p.x + 2 * p.lane + 30, top: 74 }); else place(times, { left: w - 96, top: 58 });
    root.dataset.kind = kind; Object.assign(hint.style, { left: `${p.x}px`, top: `${kind === 'wide' ? p.line + 108 * u : kind === 'low' ? h - 16 : (p.line + 0.62 * p.high + 9 + h) / 2}px` }); hint.firstChild.textContent = touch ? 'Tap the pad as its note lands' : finger ? 'Tap the field as its note lands' : 'Press the key as its note lands';
    if (kind === 'wide') place(crowd, { left: w - 172 * u, top: p.line - 262 * u, width: 138 * u }); else if (kind === 'low') place(crowd, { left: p.x + 2 * p.lane + 34, top: 166, width: 104 }); else { const left = 20 + Math.min(48, Math.max(36, 0.112 * w)) * 3.42 + 9; place(crowd, { left, top: 97, width: Math.min(92, w - 104 - left) }); } crowd.style.fontSize = kind === 'wide' ? `${Math.max(14, 19 * u)}px` : '13px';
    neckView();
  }
  const place = (el, at) => { el.style.left = `${at.left}px`; el.style.top = `${at.top}px`; if (at.width) el.style.width = `${at.width}px`; };
  // The guitar's place in this picture: a box of the page in which some of its points shall stand. Wide: the whole neck, rising beside the lanes. A phone: the played part, above or behind them, and it goes along with the hand
  function boxed(points, { way: from, up, fov, box: [x, y, w, h] }) {
    const v = fit(points, { way: from, up, fov, width: w, height: h, screen: screen.h }), V = (a) => new THREE.Vector3(...a), back = V(v.position).sub(V(v.target)), d = back.length(), f = focal(fov, screen.h), right = V(up).cross(back).normalize(), top = back.clone().normalize().cross(right), dx = x + w / 2 - screen.free[0], dy = y + h / 2 - screen.free[1];
    const move = right.multiplyScalar(-dx * d / f).add(top.multiplyScalar(dy * d / f)); return { ...v, target: V(v.target).add(move).toArray(), position: V(v.position).add(move).toArray() };
  }
  function neckView() {
    const { w, h, kind } = screen, p = way.view, u = p.u, at = (string, fret) => toWorld(g, stringPoint(g, string, 2 ** (-fret / 12)));
    if (kind === 'wide') { const lean = 60 * Math.PI / 180; strip = null; axes.view = boxed([at(0, -0.6), at(5, -0.6), at(0, 24), at(5, 24)], { way: [-0.34, 1, 0.42], up: [Math.sin(lean), 0, -Math.cos(lean)], fov: 30, box: [p.x - 2 * p.lane - 356 * u, 34 * u, 330 * u, 560 * u] }); }
    else { const tall = kind === 'tall', [top, high] = tall ? p.strip : [66, 150], wide = tall ? w : p.x - 2 * p.lane, shown = tall ? 6.2 : 5.8, box = tall ? [10, top + 8, w - 20, high - 16] : [0, top, wide, high];
      const part = (from, to) => boxed([at(0, from), at(5, from), at(0, to), at(5, to)], { way: [0.1, 1, 0.34], up: [0.1, 0, -1], fov: 26, box });
      if (calm()) { strip = null; axes.view = part(-0.6, 22); } else { strip = { at: (fret) => part(fret - 0.3 * shown, fret + 0.7 * shown) }; follow(0, true); } // (less motion: the whole neck, and it stands)
    }
  }
  const bodyIn = () => (screen.kind === 'tall' && strip ? clamp((hand - 10) / 2.5) : 0); // (a phone, high up the neck: the white body comes into the picture behind the figures and the lanes)
  const cache = new Map(); let cached = '';
  function follow(dt, cut = false) { // (views worked out once for each half fret, and between two of them along a line)
    if (!strip) return; const key = `${screen.w}|${screen.h}|${screen.free}`; if (key !== cached) { cache.clear(); cached = key; } const goal = clamp(handAt ?? hand, 1, 19); hand = cut ? goal : hand + (goal - hand) * (1 - Math.exp(-dt / 0.15));
    const get = (k) => { if (!cache.has(k)) cache.set(k, strip.at(k / 2)); return cache.get(k); }, low = Math.floor(hand * 2), a = get(low), b = get(low + 1), t = hand * 2 - low; axes.view = { ...a, position: a.position.map((v, i) => lerp(v, b.position[i], t)), target: a.target.map((v, i) => lerp(v, b.target[i], t)) };
  }

  // ---- the song ----
  let tune = null, hands = [], beats = [], ready = null, wanted = null, own = 0; const backdrop = { asked: false, on: 0 };
  function prepare(key) { // works a song out while nobody waits; what is asked for last is what stands in the band
    if (wanted === key) return; wanted = key; ready = null; const s = songOf(key); band.load(s).then(() => { if (wanted === key) ready = key; }, () => {});
  }
  function take(key) { const s = songOf(key); if (tune === s) return; tune = s; hands = core.handsOf(s.notes); const clock = clockOf(s.tempo), last = s.bars.length - 1; beats = []; for (let bar = 0; bar < last; bar++) for (let k = 0; k < s.beatsInBar; k++) beats.push([clock(bar * s.beatsInBar + k), k === 0]); }
  function hall() { if (backdrop.asked) return; backdrop.asked = true; new THREE.TextureLoader().load(HALL, (t) => { t.colorSpace = THREE.NoColorSpace; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; ctx.own(t); set.ground.hall(t, [0.5, 0.56]); }); }

  // ---- presses, each at the time it happened ----
  const fingers = new Map(), late = []; let live = false;
  const heardAt = (when) => band.time(Number.isFinite(when) ? when : performance.now());
  function send(event) { const s = state(); if (!s || ctx.phase !== 'running' || !begun) return; band.heard(core.act(s, event)); see(s); }
  function down(lane, when) { way.down(lane, true); send({ t: 'down', lane, at: heardAt(when) }); }
  function up(lane, when) { way.down(lane, false); send({ t: 'up', lane, at: heardAt(when) }); }
  function laneAt({ x, type }) { const p = way.view; if (p.kind === 'low' && type === 'touch') { const edge = (p.x - 2 * p.lane - 14 - 22) / 2 + 19; return x < p.x ? (x < edge ? 0 : 1) : x > ctx.width - edge ? 3 : 2; } return p.kind === 'tall' ? clamp(Math.floor(4 * x / ctx.width), 0, 3) : clamp(Math.floor((x - p.x) / p.lane + 2), 0, 3); }
  // one mouse has one button: on a tile for two keys it presses both
  function lanesOf(pointer) { const lane = laneAt(pointer), s = state(); if (pointer.type !== 'mouse' || !s?.tiles) return [lane]; const at = heardAt(pointer.at), t = s.tiles.slice(s.first, s.first + 6).find((one) => !one.state && (one.lane === lane || one.twin === lane) && Math.abs(one.at - at) < 0.2); return t?.twin >= 0 ? [t.lane, t.twin] : [lane]; }
  const input = {
    key(code, when) { const lane = core.laneOf(code); if (lane < 0) return; if (finger) { finger = false; measure(); } down(lane, when); },
    keyup(code, when) { const lane = core.laneOf(code); if (lane >= 0) up(lane, when); },
    down(pointer) { if (pointer.type === 'touch' !== finger) { finger = pointer.type === 'touch'; measure(); } const lanes = lanesOf(pointer); fingers.set(pointer.id, lanes); for (const lane of lanes) down(lane, pointer.at); },
    up(pointer) { for (const lane of fingers.get(pointer.id) || []) up(lane, pointer.at); fingers.delete(pointer.id); },
  };

  // ---- what has happened, for the eye. Heard once, by its number ----
  let learnt = 0, told = 0, whole = null, flash = 0, seen = null, begun = false, was = '', pluck = null;
  function see(s) {
    for (const e of s.events) { if (e.n <= told) continue; told = e.n; const hot = s.times >= core.TIMES, t = s.tiles?.[e.k];
      if (e.type === 'perfect' || e.type === 'good') learnt++;
      if (e.type === 'perfect' || e.type === 'good' || e.type === 'half') { const lanes = e.type === 'half' ? [0, 1, 2, 3].filter((k) => t.got & (1 << k)) : [e.lane === t.twin ? t.lane : e.lane, t.twin >= 0 ? (e.lane === t.twin ? t.twin : t.twin) : -1].filter((k) => k >= 0); for (const lane of new Set(e.type === 'half' ? lanes : [t.lane, ...(t.twin >= 0 ? [t.twin] : [])])) way.hit(lane, e.type, { calm: calm(), hot }); say(e.type === 'perfect' ? 'Perfect' : e.type === 'good' ? 'Good' : 'Half', e.type === 'perfect' ? 'perfect' : e.type === 'good' ? 'good' : 'miss'); pluck = { age: 0, note: s.notes[t.i], big: e.type === 'perfect' }; }
      else if (e.type === 'miss') { way.hit(e.lane, 'miss'); say('Miss', 'miss'); } else if (e.type === 'times') hud.say(`Times ${e.times}`); else if (e.type === 'low') hud.say('The crowd is leaving'); else if (e.type === 'let') say('Let go', 'miss'); else if (e.type === 'held') for (const lane of t.twin >= 0 ? [t.lane, t.twin] : [t.lane]) way.hit(lane, 'perfect', { calm: calm(), hot });
      if (t && ['perfect', 'good', 'half', 'miss'].includes(e.type)) phrase(s, t, e.type); }
  }
  // a phrase begins where the music takes breath. Every tile of it met: light runs up the rails, the hall answers
  let phraseOf = []; function phrase(s, t, type) { const id = phraseOf[t.k]; if (!whole || whole.id !== id) whole = { id, clean: true, n: 0 }; whole.n++; if (type === 'miss' || type === 'half') whole.clean = false; if (phraseOf[t.k + 1] !== id && whole.clean && whole.n >= 4) { way.phrase({ calm: calm() }); flash = calm() ? 0 : 1; } }

  // ---- light on the neck: the place of the hand, the note that sounds, the one after it ----
  const y = g.boardTop + g.toPackage.y + 0.0006, spot = (string, fret) => { const p = toWorld(g, fingerPoint(g, string, fret)); return [p[0], y, p[2]]; };
  let glow = 0;
  function neck(s, dt) {
    marks.begin(); const n = core.current(s), after = s.notes[s.next], place = hands[after && (after.at - s.at < 0.14 || !s.next) ? s.next : s.next - 1]; // (the hand is there a little before its note)
    if (place) { handAt = place; hand4 = hand4 === null ? place : hand4 + (place - hand4) * (1 - Math.exp(-dt / 0.07)); }
    if (hand4 !== null) { const a = fretX(g, hand4 + 3), b = fretX(g, hand4 - 1), mid = (toWorld(g, stringPoint(g, 0, 0.7))[2] + toWorld(g, stringPoint(g, 5, 0.7))[2]) / 2; marks.add(CELL, (a + b) / 2 + g.toPackage.x, y, mid, (b - a) / 2 - 0.002, gapAt(g, 2 ** (-(hand4 + 1) / 12)) * 2.95, colors.hot, 0.17); }
    const dot = (string, fret, color, bright, size, solid) => { if (!fret) return; const p = spot(string, fret), r = Math.min(0.0125, gapAt(g, 2 ** (-fret / 12)) * 0.62) * size * (screen.kind === 'wide' ? 1.55 : 1); marks.add(DISC, p[0], p[1], p[2], r, r, color, bright, 1, solid); };
    if (after && after.at - s.at < 0.9) dot(after.string, after.fret, colors.hot, 0.42, 0.8, 0.4);
    const sounds = n && s.at - n.at < n.long + 0.03 && !s.dead; glow += ((sounds ? 1 : 0) - glow) * (1 - Math.exp(-dt / (sounds ? 0.015 : 0.09))); if (n && glow > 0.02) for (const [string, fret] of [[n.string, n.fret], ...(n.also || [])]) dot(string, fret, colors.lamp, glow, 1.25, 0.9);
    if (pluck) { pluck.age += dt; const t = pluck.age / 0.3; if (t >= 1) pluck = null; else for (const [string, fret] of [[pluck.note.string, pluck.note.fret], ...(pluck.note.also || [])]) { const p = spot(string, Math.max(1, fret)), r = 0.014 * (screen.kind === 'wide' ? 1.5 : 1) * (1.2 + (pluck.big ? 2.2 : 1.3) * (1 - (1 - t) ** 2)); marks.add(WAVE, p[0], p[1], p[2], r, r, colors.hot, (1 - t) ** 1.4, 1, 1 - t); } }
    marks.end();
  }
  let hand4 = null;

  // ---- the run ----
  const show = { is: 0, goal: 0 }; let fire = 0, part = 0, clockAt = 0;
  function rhythm(t) { // how hard the beat is just now; never more than three pulses a second
    let lo = 0, hi = beats.length - 1; if (hi < 0 || t < beats[0][0]) return 0; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (beats[m][0] <= t) lo = m; else hi = m - 1; } const gap = (beats[lo + 1]?.[0] ?? beats[lo][0] + 0.5) - beats[lo][0]; let k = lo; if (gap < 0.34 && (lo - beats.slice(0, lo + 1).findLastIndex(([, first]) => first)) % 2) k = lo - 1; if (k < 0) return 0; return Math.exp(-(t - beats[k][0]) / 0.15) * (beats[k][1] ? 1 : 0.62);
  }
  const lines = (t, look) => { const out = []; for (const [at, strong] of beats) { const a = (at - t) / look; if (a > 1.1) break; if (a > -0.02) out.push([a, strong]); } return out; };
  const mode = {
    core, countdown: false, linger: 1.3, attract: false, runOn: true, react: {},
    setting: [{ name: 'tune', label: 'Song', face: songList(hud), options: SONGS.map((s) => ({ value: s.key, label: s.name, note: s.composer })) }, { name: 'level', label: 'Level', options: LEVELS.map(([value, label]) => ({ value, label })) }],
    options() { const { tune: key } = chosen(); take(key); return { song: tune, touch: finger, own }; },
    input() { live = true; return begun && !band.playing ? {} : { clock: begun ? band.now() : state()?.at ?? 0 }; }, // (before the band is there the lanes wait; without a band time runs by itself)
    // a new run is a new state; a song that is not yet worked out lets the lanes wait for it, nothing else
    update() {
      const s = state(); if (!s) return; if (s !== seen) { seen = s; begun = false; told = 0; whole = null; pluck = null; hand4 = null; fire = 0; painted = {}; way.clear(); let p = -1; phraseOf = s.tiles.map((t, k) => (!k || t.first ? ++p : p)); }
      if (ctx.phase === 'running') { if (!begun) { if (live && ready === s.key && band.ready) { begun = true; band.start(); } else if (!live && s.time > 0) begun = true; } else if (was === 'paused' && live) { band.heard(core.act(s, { t: 'resume' })); band.start(s.from, { click: true }); } }
      was = ctx.phase; if (begun) band.heard(core.take(s));
    },
    screen(phase) { if (phase === 'paused') { const s = state(); core.act(s, { t: 'pause' }); band.pause(); for (let k = 0; k < 4; k++) way.down(k, false); fingers.clear(); was = 'paused'; } else if (phase === 'start') band.stop(); else if (phase === 'running' && was !== 'paused') hud.say(`${tune.name}, ${core.LEVELS[state().level].label}`); },
    draw({ dt, phase, real = dt }) {
      const s = state(); if (!s?.notes || !screen) return; const on = phase === 'running' || phase === 'paused' || phase === 'countdown'; if (phase === 'done' && !begun) band.stop(); rig.clock.tick(dt); follow(dt); rig.view = axes.view; rig.glide(Math.max(dt, on ? 0 : 1 / 120), on ? 1 : 0);
      show.goal = on ? 1 : 0; show.is = calm() ? show.goal : clamp(show.is + Math.sign(show.goal - show.is) * Math.max(dt, 1 / 240) / 0.45); part = calm() ? 1 : clamp(part + Math.max(dt, 1 / 240) / 0.5); const t = clockAt = live && begun && band.playing ? band.now() : s.at, hot = s.times >= core.TIMES, look = core.LEVELS[s.level].look;
      see(s); if (phase === 'running') board(s); root.hidden = phase !== 'running'; fire += ((s.times - 1) / (core.TIMES - 1) - fire) * (1 - Math.exp(-dt / 0.35)); flash = Math.max(0, flash - dt / 0.6); const beat = calm() || !on ? 0 : rhythm(t);
      set.ground.set({ part, beat: Math.min(1, beat * (0.55 + 0.45 * fire) + 0.8 * flash * flash), fire: on ? fire : 0 }); set.controls({ pickup: 0, volume: 1, tone: 1 }, dt || 1);
      strings.update(s, (k) => core.heldFret(s, k), dt, { quiet: calm(), near: screen.kind !== 'wide' }); if (on) neck(s, dt); else { marks.begin(); marks.end(); }
      const held = s.tiles[s.holding]; way.keys.forEach((key, k) => way.burning(k, !!held && phase === 'running' && (held.lane === k || held.twin === k) && (key.down || !live), calm()));
      way.draw({ list: show.is > 0 ? core.drawn(s, Math.max(t, s.at)).map((one) => Object.assign(one, { got: s.tiles[one.k].got })) : [], beats: lines(t, look), power: fire, hot, beat, time: t, look, show: show.is * show.is * (3 - 2 * show.is), dt, calm: calm(), body: bodyIn(), late: core.LEVELS[s.level].good / look });
    },
    display(s) { return s?.tiles && { big: s.score, plate: ['Streak', `${s.chain}`], glass: hud.look.layout === 'wide' ? SHORT[s.key] : hud.look.layout === 'low' ? band.pedals.name : null, share: core.progress(s), label: `${s.score} points, ${s.chain} in a row` }; },
    facts: (s) => [[s.score.toLocaleString('en-US'), 'Points'], [`${s.longest}`, 'Best streak'], [`${Math.round(100 * core.progress(s))}%`, 'Of the song']],
    outcome(r) {
      own = r.own ?? own; const { word: said } = core.verdict(r), order = LEVELS.map(([value]) => value), lower = order[order.indexOf(r.level) - 1], next = SONGS[(SONGS.findIndex((s) => s.key === r.key) + 1) % SONGS.length]; prepare(r.why === 'crowd' && lower ? r.key : next.key);
      return { text: `${said}. ${SONGS.find((s) => s.key === r.key).name}, ${LEVELS.find(([value]) => value === r.level)[1]}.`, rows: [['Perfect', `${r.perfect}/${r.of}`, true], ['Good', `${r.good + r.half}`], ['Missed', `${r.miss}`], ['Best streak', `${r.chain}`]].map(([name, value, me]) => ({ name, value, me: !!me })),
        offer: r.why === 'crowd' && lower ? { label: `Try ${LEVELS[order.indexOf(lower)][1]}`, set: { level: lower } } : { label: 'Next song', set: { tune: next.key } } };
    },
    again() { const { tune: key } = chosen(); prepare(key); way.clear(); live = false; begun = false; if (ctx.phase !== 'running') band.stop(); },
    resize() { rig.measure(); measure(); },
  };
  return { mode, input, band, pedals: band.pedals, way, measure, hall, prepare, SONGS, get state() { return { begun, live, ready, own, now: clockAt, finger, part }; },
    show(on) { root.hidden = true; way.mesh.visible = false; rig.view = on ? axes.view : null; if (!on) { band.stop(); part = 0; set.ground.set({ part: 0 }); } else { hall(); measure(); ctx.renderer.compileAsync(way.mesh, ctx.stage.camera, ctx.stage.scene).catch(() => {}); } }, // (the lanes' shader is made ready behind the start screen: made at the first picture it cost a quarter of a second)
    dispose() { band.dispose(); way.dispose(); root.remove(); } };
}
