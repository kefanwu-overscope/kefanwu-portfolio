// Version A of the interface: large slanted letters and clear dark plates in the corners, the picture whole behind them. DOM and SVG only.
// createLook(root, { game }) makes what every game shows: the figure in the upper left corner, the quiet buttons, a word, the standing screens.
// The parts only some games need are added to it: look-a-play.js (addPlay) and race-hud.js (addRace). Its style is look-a.css.
// Everything that moves hangs on tick(dt): a film or a test can step it by hand and always gets the same picture.
import { nameOf } from './names.js';

export const NS = 'http://www.w3.org/2000/svg', clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), count = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ',');
export const nth = (n) => (n % 10 === 1 && n % 100 !== 11 ? 'st' : n % 10 === 2 && n % 100 !== 12 ? 'nd' : n % 10 === 3 && n % 100 !== 13 ? 'rd' : 'th');
export const clock = (t, places = 1) => { const k = 10 ** places, all = Math.floor(t * k + 1e-6), m = Math.floor(all / k / 60), s = Math.floor(all / k) % 60, f = String(all % k).padStart(places, '0'); return `${m}:${String(s).padStart(2, '0')}.${f}`; };
// everything comes in fast and settles softly, a slam overshoots once
export const EASE = { in: 'cubic-bezier(.12,.86,.18,1)', out: 'cubic-bezier(.6,0,.9,.35)', slam: 'cubic-bezier(.16,1.36,.36,1)', both: 'cubic-bezier(.62,0,.2,1)' };
export const bars = (side) => `<span class="bars3 ${side}" aria-hidden="true"><i></i><i></i><i></i></span>`;
// words of a game go into the page as text, never as code
export const safe = (text) => String(text ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const ICON = { back: '<path d="M9.5 4 3.5 10l6 6M4 10h13"/>', sound: '<path d="M3 7.500v5h3.200L11 16.500v-13L6.200 7.500zM14 7.200c1.300 1.500 1.300 4.100 0 5.600M16.300 5c2.400 2.800 2.400 7.200 0 10"/>', mute: '<path d="M3 7.500v5h3.200L11 16.500v-13L6.200 7.500zM14 7.500l4 5M18 7.500l-4 5"/>', pause: '<path d="M6.500 4v12M13.500 4v12"/>' };
const line = (kind, text, size) => `<span class="${kind}" style="font-size:${size}em${size < 1 ? ';letter-spacing:.018em' : ''}">${safe(text)}</span>`;
export const title = ({ lines: [a, b], size: [x, y] = [1, 1] }) => `<h2 class="name heavy">${b ? line('a print', a, x) + line('b', b, y) : line('b', a, x)}</h2>`;

export function createLook(root, { game = 'drive', name = nameOf(game), reduced = matchMedia('(prefers-reduced-motion: reduce)').matches, layout = null, on = null, speak = null } = {}) {
  const G = name, el = document.createElement('div'); el.className = `rh${G.needs === 'race' ? '' : ' ph'}${G.kind ? ` k-${G.kind}` : ''}`; el.dataset.game = game; el.setAttribute('role', 'group'); el.setAttribute('aria-label', G.lines.join(' '));
  el.style.setProperty('--accent', G.accent.color); el.style.setProperty('--on-accent', G.accent.on); root.append(el);
  const still = () => (typeof reduced === 'function' ? reduced() : reduced);
  const html = (parent, text, before = null) => { const t = document.createElement('template'); t.innerHTML = text.trim(); const node = t.content.firstElementChild; parent.insertBefore(node, before); return node; };
  const $ = (s, from = el) => from.querySelector(s), put = (node, text) => { if (node && node.textContent !== text) node.textContent = text; };

  // ---- size: one unit is a pixel of a 1440 x 900 window; phones have their own layout in real pixels
  let kind = '', unit = 1, lower = 0, spot = [0, 0, 0]; const listeners = new Set();
  function resize() { const w = root.clientWidth, h = root.clientHeight; if (!w || !h) return; const was = kind; kind = layout || (h < 500 ? 'low' : w < h * 0.9 || w < 640 ? 'tall' : 'wide'); el.dataset.layout = kind; unit = kind === 'wide' ? clamp(Math.min(w / 1440, h / 900), 0.78, 1.6) : kind === 'tall' ? clamp(w / 390, 0.82, 1.5) : clamp(h / 390, 0.82, 1.3); el.style.setProperty('--base', `${unit.toFixed(4)}px`); el.classList.toggle('tight', kind === 'tall' ? w < 376 || h < 600 : kind === 'low' && w < 740);
    lower = kind === 'tall' ? Math.round(Math.max(0, 48 * unit - 48)) : 0; el.style.setProperty('--drop', `${lower}px`); // (upright and wide, a tablet: the row of buttons is higher, what stands under it stands lower)
    aim(); if (kind !== was) { el.classList.remove(was || 'none'); el.classList.add(kind); listeners.forEach((f) => f(kind)); } fit(); }
  // where 3-2-1 and GO stand: names.js, COUNT; upright a long figure pushes them to the right; where that leaves no room, or for a time, they stand lower down
  function aim() { const w = root.clientWidth, W = el.clientWidth, H = el.clientHeight, step = kind === 'wide' ? unit : 1, f = main.lastElementChild, at = ([mid, y, size]) => { const x = kind === 'low' && w < 740 && mid === 0.5 ? (w > 600 ? 0.45 : 0.61) : mid /* (narrow: between the figure and the buttons) */, large = size * unit, place = (v, all) => (v > 1 ? v * step : v * all), top = kind === 'tall' ? (y > 1 ? y + lower : Math.max(y * H, 200 + lower + 0.36 * large)) : place(y, H); return [place(x, W), top, large]; }; // (over the road it never stands on the plates above)
    spot = at(w < 376 && G.count?.tight || G.count?.[kind] || [0.5, 0.3, 120]);
    const [a, b, s] = spot, end = f ? first.offsetLeft + f.offsetLeft + f.offsetWidth + 0.3 * f.offsetHeight : 0;
    if (kind === 'tall') { if (G.first === 'time') spot = at([0.72, 0.2, 110]); else if (b < 160 + lower && end > a - 0.8 * s) spot = W - end > s ? [(end + W) / 2, b, s] : at([0.72, 0.2, 110]); }
    spot.forEach((v, k) => el.style.setProperty(`--c${'xys'[k]}`, `${v.toFixed(1)}px`)); }

  // ---- movement: every animation is stepped by tick(); nothing runs on a clock of its own
  const moves = new Set(), held = new Set(), timers = new Set(), values = [], runs = new Set(); let now = 0; // (held: moves that ended and keep their last picture; a page holds a paused animation, and its node, until it is cancelled)
  function move(node, frames, { time = 0.4, delay = 0, ease = EASE.in, keep = true, done = null } = {}) {
    if (!node) return null;
    if (still()) { const last = frames.at(-1); frames = [{ opacity: last.opacity ?? 1 }, { opacity: last.opacity ?? 1 }]; time = Math.min(time, 0.12); delay = 0; if (keep && last.transform !== undefined) node.style.transform = last.transform; }
    const a = node.animate(frames, { duration: time * 1000, delay: delay * 1000, easing: ease, fill: 'both' }); a.pause(); a.currentTime = 0; const one = { a, node, sorts: Object.keys(frames.at(-1)).sort().join(), from: now, end: time + delay, keep, done }; moves.add(one); return one;
  }
  const later = (seconds, f) => { const t = { at: now + seconds, f }; timers.add(t); return t; };
  // a number that runs after its goal; set(value) is only called while it moves
  const follow = (set, { rate = 14 } = {}) => { const v = { is: 0, goal: 0, set, rate, stale: true }; values.push(v); return { to(x, cut) { if (x === v.goal && !cut) return; v.goal = x; v.stale = true; if (cut || still()) v.is = x; }, get is() { return v.is; }, v }; };
  function tick(dt) {
    now += dt; for (const t of [...timers]) if (now >= t.at) { timers.delete(t); t.f(); }
    for (const m of [...moves]) { const t = now - m.from; m.a.currentTime = Math.min(t, m.end) * 1000; if (t >= m.end) { moves.delete(m); m.done?.(); if (m.keep && m.node.isConnected) { drop((o) => !o.node.isConnected || (o.node === m.node && o.sorts === m.sorts)); held.add(m); } else m.a.cancel(); } }
    for (const v of values) { if (!v.stale) continue; const d = v.goal - v.is; v.is = Math.abs(d) < 1e-4 * Math.max(1, Math.abs(v.goal)) ? v.goal : v.goal - d * Math.exp(-v.rate * dt); v.stale = v.is !== v.goal; v.set(v.is); }
    runs.forEach((r) => r(dt));
  }
  const drop = (is) => { for (const m of held) if (is(m)) { held.delete(m); m.a.cancel(); } }, stop = (node) => { for (const m of [...moves]) if (node.contains(m.node)) { moves.delete(m); m.a.cancel(); } drop((m) => node.contains(m.node)); };
  const pop = (node, from = 1.16) => move(node, [{ scale: from }, { scale: 1 }], { time: 0.24, ease: EASE.slam, keep: false });

  // ---- the corners
  html(el, '<div class="shade"></div>');
  const live = speak ? null : html(el, '<div class="say" aria-live="polite"></div>'), say = (text) => (speak ? speak(text) : put(live, text));
  const tagBox = html(el, '<div class="tags" aria-hidden="true"></div>'), race = html(el, '<div class="race" hidden></div>');
  const first = html(race, '<div class="first"><div class="main"></div><div class="under"><div class="strip up"></div><div class="way"><i></i></div></div><div class="chips" hidden></div></div>');
  const main = $('.main', first), strip = $('.strip', first), wayBox = $('.way', first), way = $('.way i', first), chipsBox = $('.chips', first);
  main.className = `main ${G.first === 'place' ? 'place' : 'figure'} heavy print`; main.innerHTML = G.first === 'place' ? '<span class="n">1</span><span class="beside"><span class="th up">st</span><span class="of">/1</span></span>' : `<span class="n">${G.first === 'time' ? '0:00.0' : '0'}</span>`;
  strip.innerHTML = `<span class="lap"><span class="lapword">${G.first === 'place' ? 'Lap' : G.first === 'time' ? 'Gate' : 'Corner'}</span> <b>0/0</b></span><span class="clock"${G.first === 'time' ? ' hidden' : ''}>0:00.0</span>`;
  const lap = $('.lap', strip), glass = $('.clock', strip); let big = $('.n', main);
  html(race, '<div class="apron"></div>'); const tellBox = html(race, '<div class="tell up" hidden></div>'), callBox = html(el, '<div class="call heavy" aria-hidden="true"></div>');
  if (G.needs !== 'race') { lap.hidden = glass.hidden = wayBox.hidden = G.first !== 'place'; }

  // ---- the quiet buttons
  const svg = (icon) => `<svg viewBox="0 0 20 20" aria-hidden="true">${icon}</svg>`;
  const tools = html(el, `<nav class="tools" aria-label="Game"><button type="button" data-do="back" aria-label="Back to Project Arcade">${svg(ICON.back)}<span class="words">Back</span></button><button type="button" data-do="project" aria-label="Open project"><span class="is-long">Open project</span><span class="is-short">Project</span></button><button type="button" data-do="modes" hidden>Change mode</button><button type="button" data-do="sound" aria-label="Sound" aria-pressed="true">${svg(ICON.sound)}<span class="ask" hidden>Unmute</span></button><button type="button" data-do="pause" aria-label="Pause" hidden>${svg(ICON.pause)}</button></nav>`), hold = $('[data-do=pause]', tools), choice = $('[data-do=modes]', tools);
  // (the touch that ends the attract picture also clicks what slides in under it: only what was pressed once it stood counts)
  let pressedAt = 0, openFrom = -1; const down = (e) => { pressedAt = e.timeStamp; }; addEventListener('pointerdown', down, { capture: true, passive: true });
  if (on) el.addEventListener('click', (e) => { if (e.detail && pressedAt < openFrom) return; const b = e.target.closest('[data-do]'); if (b) on(b.dataset.do, b.dataset.value, b.dataset.name); });
  let ends = [], shy = [], loud = true, tune = null, standing = null, kept = null, was = { place: null, of: 0 };

  const pointsV = follow((v) => { if (G.first === 'score' && !main.classList.contains('word1')) put(big, count(v)); }, { rate: 9 }), wayV = follow((v) => { way.style.transform = `scaleX(${v.toFixed(4)})`; }, { rate: 10 });
  const hush = () => { stop(callBox); callBox.innerHTML = ''; clash(); };
  // (where a figure of the count would lie on the word at the side, the word waits)
  const clash = () => { const [a, b, s] = spot, n = $('.big', callBox), r = n && n.offsetWidth / 2, t = tellBox, x = t.offsetLeft, y = t.offsetTop; t.style.visibility = n && x + t.offsetWidth > a - r && x < a + r && y + t.offsetHeight > b - 0.4 * s && y < b + 0.4 * s ? 'hidden' : ''; };
  function screen(node) { if (standing) { stop(standing); standing.remove(); } standing = node; kept = null; el.dataset.screen = node ? node.className.split(' ')[0] : 'race'; choice.hidden = true; if (node) { hush(); hold.hidden = true; el.append(tools); } return node; } // (a word called last does not stand over a screen)
  const from = (node, x, y, delay = 0, time = 0.4) => move(node, [{ transform: `translate(${x}, ${y})`, opacity: 0 }, { transform: 'none', opacity: 1 }], { time, delay });
  const lean = (node, x, delay, time = 0.36) => move(node, [{ transform: `translateX(${x}) skewX(-12deg)`, opacity: 0 }, { transform: 'skewX(-12deg)', opacity: 1 }], { time, delay });
  const tile = (m, mode) => `<button type="button" class="tile${m.picture ? '' : ' bare'}" role="radio" aria-checked="${m.value === mode}" tabindex="${m.value === mode ? 0 : -1}" data-do="mode" data-value="${safe(m.value)}"><span class="pic"${m.picture ? ` style="background-image:url('${safe(m.picture)}')"` : ''}></span><span class="best up"${m.best ? '' : ' hidden'}>Best ${safe(m.best)}</span><span class="t"><span class="up">${safe(m.label)}</span><small>${safe(m.note)}</small></span></button>`;
  // the rows of things to choose (README.md, `setting`)
  const radio = (o, one) => `role="radio" aria-checked="${one.value === o.value}" tabindex="${one.value === o.value ? 0 : -1}" data-do="setting" data-name="${o.name}" data-value="${safe(one.value)}"`, rowOf = (o) => o.face?.html(o, radio) ?? `<div class="duo up" role="radiogroup" aria-label="${safe(o.label)}">${o.options.map((one) => `<button type="button" ${radio(o, one)}>${safe(one.label)}</button>`).join('')}</div>`;
  const rowsOf = (setting) => [setting ?? []].flat(), rowsKey = (setting) => rowsOf(setting).map((o) => o.options.map((one) => one.value)).join('|');
  const caps = (keys) => keys.map(([list, word]) => `<span>${list.map((x) => `<kbd>${safe(x)}</kbd>`).join('')}${safe(word)}</span>`).join('');
  const facts_ = (facts, print = '') => `<div class="facts"${facts.length ? '' : ' hidden'}>${facts.map(([v, w]) => `<div><b class="heavy ${print}">${safe(v)}</b><span class="up ${print}">${safe(w)}</span></div>`).join('')}</div>`;

  const look = {
    el, name: G, tick, say, get layout() { return kind; }, get lower() { return lower; }, get time() { return now; }, get standing() { return standing; },
    // nothing moves any more (a test waits for it)
    get still() { return !moves.size && !timers.size && !values.some((v) => v.stale) && !look.counting; }, counting: false,
    onLayout(f) { listeners.add(f); f(kind); },
    sound(is, about = false) { loud = is; const b = $('[data-do=sound]', tools), t = $('.item[data-do=sound] small', el); b.setAttribute('aria-pressed', is); $('.ask', b).hidden = is || !about; b.classList.toggle('asks', !is && about); $('svg', b).innerHTML = is ? ICON.sound : ICON.mute; if (t) t.textContent = is ? 'On' : 'Off'; },
    music(is) { tune = is; const t = $('.item[data-do=music] small', el); if (t) t.textContent = is ? 'On' : 'Off'; }, // (true or false: a line of the pause list; null: this game has none)
    // the main button of a standing screen, for the keyboard
    get button() { return standing && $('.begin:not([aria-busy]), .item.on, .yes', standing); },
    focus() { look.button?.focus({ preventScroll: true }); },

    // ---- the first block: the one figure that counts, two plates, the thin line of how far
    place(p, n = was.of) { if (G.first !== 'place') return; if (n !== was.of) put($('.of', main), `/${n}`); if (p !== was.place) { put(big, `${p}`); put($('.th', main), nth(p)); if (was.place !== null) { const up = p < was.place; move(main, [{ transform: `translateX(${up ? -46 : 24}%) scale(${up ? 1.35 : 0.9})`, opacity: 0 }, { transform: 'none', opacity: 1 }], { time: 0.46, ease: EASE.slam, keep: false }); } } was = { place: p, of: n }; },
    lap(l, n, share = null, word = null) { lap.hidden = false; if (!$('b', lap)) lap.innerHTML = '<span class="lapword"></span> <b></b>'; if (word) put($('.lapword', lap), word); put($('b', lap), `${l}/${n}`); if (share !== null) look.share(share, n); },
    clock(t) { const s = clock(t); if (G.first === 'time') { main.hidden = false; put(big, s); } else { glass.hidden = false; put(glass, s); } },
    points(v, cut) { main.hidden = false; pointsV.to(v, cut || v < pointsV.is); }, // (it rolls only upwards: what falls stands at once)
    // parts: into how many the line is cut (laps, notes, balls), up to twenty
    share(share, parts = 0) { wayBox.hidden = share === null; if (share === null) return; wayV.to(clamp(share)); const k = `${parts}`; if (wayBox.dataset.n !== k) { wayBox.dataset.n = k; wayBox.querySelectorAll('u').forEach((u) => u.remove()); if (parts <= 20) for (let i = 1; i < parts; i++) html(wayBox, `<u style="left:${100 * i / parts}%"></u>`); } },
    // red places on that line: from 0 to 1, each as wide as one part
    faults(list, parts = 0) { const w = 100 / (parts || 40), key = list.join(); if (wayBox.dataset.bad === key) return; wayBox.dataset.bad = key; wayBox.querySelectorAll('s').forEach((s) => s.remove()); for (const at of list) html(wayBox, `<s style="left:${Math.min(100 - w, w * Math.floor(100 * at / w + 1e-6)).toFixed(2)}%;width:${w.toFixed(2)}%"></s>`); },
    // the two plates: in the game's colour, and on dark glass
    plates(word, figure, dark) { const key = `${word}|${figure}|${dark}`; if (strip.dataset.key === key) return; strip.dataset.key = key; lap.hidden = !word && !figure; lap.innerHTML = `${word ? `<span class="lapword">${safe(word)}</span>` : ''}${figure ? ` <b>${safe(figure)}</b>` : ''}`; const [few, more] = [dark].flat(); glass.hidden = !few; glass.innerHTML = `${safe(few || '')}${more ? `<em>&nbsp;${safe(more)}</em>` : ''}`; },
    // a word as the big figure (a chord, whose turn, seconds): two small ones beside it
    figure(text, small = '', under = '') { main.hidden = false; const key = `${text}|${small}|${under}`; if (main.dataset.key === key) return; const first1 = !main.dataset.key, rest = (k) => k?.replace(/^\d[\d:.]*\|/, '#'), same = rest(main.dataset.key) === rest(key); /* (a running time only changes its digits) */ main.dataset.key = key; const long = `${text}`.length; main.className = `main place word1 heavy print${long > 8 ? ' wide3' : long > 5 ? ' wide2' : long > 3 ? ' wide1' : ''}`; if (same) put(big, `${text}`); else { main.innerHTML = `<span class="n">${safe(text)}</span>${small || under ? `<span class="beside"><span class="th up">${safe(small)}</span><span class="of up">${safe(under)}</span></span>` : ''}`; big = $('.n', main); if (!first1) move(main, [{ transform: 'translateX(-16%) scale(1.12)', opacity: 0.1 }, { transform: 'none', opacity: 1 }], { time: 0.3, ease: EASE.slam, keep: false }); } },
    // back to points after a word
    number() { if (!main.dataset.key) return; delete main.dataset.key; main.className = 'main figure heavy print'; main.innerHTML = '<span class="n"></span>'; big = $('.n', main); put(big, count(pointsV.is)); },
    chips(list) { chipsBox.hidden = !list?.length; chipsBox.innerHTML = (list || []).map((c) => `<span class="${c.calm ? 'calm' : ''}">${safe(c.text)}</span>`).join(''); },
    // small plates over things in the picture (interface.md, part 6)
    // Of two that would touch, the nearer one is seen; on a phone none stands on the figures at the upper left
    tags(list = []) { const [bx, by] = G.kind === 'guitar' || kind === 'wide' ? [0, 0] : kind === 'tall' ? [176, 186 + lower] : [196, 118], w = root.clientWidth, h = root.clientHeight, least = (kind === 'wide' ? 14 : 13) / (25 * unit), box = list.map((t) => { const k = Math.max(least, t.size ?? 1) * unit; return { t, k, x: t.x * w, y: t.y * h, w: k * Math.max(34, 16 + 15 * `${t.place}`.length), h: 36 * k }; }), seen = [];
      for (const b of [...box].sort((p, q) => q.k - p.k)) { const at = box.indexOf(b), gap = shy[at] ? 7 : 0; b.hides = b.t.show !== 0 && ((b.x - b.w / 2 < bx && b.y - 48 * b.k < by + gap) || seen.some((o) => Math.abs(o.x - b.x) < (o.w + b.w) / 2 + gap && Math.abs(o.y - b.y) < Math.max(o.h, b.h) + gap)); if (!b.hides && b.t.show !== 0) seen.push(b); } shy = box.map((b) => b.hides);
      while (tagBox.children.length > list.length) tagBox.lastChild.remove(); list.forEach((t, k) => { const d = tagBox.children[k] || html(tagBox, '<div class="tagp heavy"><b></b></div>'); d.style.transform = `translate(${(t.x * w).toFixed(1)}px, ${(t.y * h).toFixed(1)}px) scale(${Math.max(least, t.size ?? 1).toFixed(3)})`; d.style.setProperty('--c', t.color); d.style.setProperty('--on', t.color === 'var(--accent)' ? 'var(--on-accent)' : t.dark ? '#fff' : 'var(--ink)'); d.style.opacity = shy[k] ? 0 : t.show ?? 1; put(d.firstChild, `${t.place}`); }); },
    // what a screen reader hears of the first block
    label(text) { first.setAttribute('role', 'img'); first.setAttribute('aria-label', text); },

    // ---- a word while one plays, off the thing one looks at
    tell(text, tone = '') { if (!text === tellBox.hidden && tellBox.textContent === (text || '') && tellBox.dataset.tone === tone) return; tellBox.hidden = !text; tellBox.textContent = text || ''; tellBox.dataset.tone = tone; tellBox.className = `tell up ${tone}`; if (text) lean(tellBox, '-30%', 0, 0.28); clash(); },
    // one word in the middle; never two, seldom longer than a second
    call(text, { small = '', seconds = 1.0, big: huge = false, speak: aloud = true } = {}) {
      hush(); if (!text) return; const n = html(callBox, huge ? `<div class="big print">${safe(text)}</div>` : `<div class="slab">${bars('l')}${safe(text)}${small ? `<small class="up">${safe(small)}</small>` : ''}${bars('r')}</div>`), base = 'translate(-50%, -50%) skewX(-12deg)';
      if (huge) aim(); if (huge && callBox.offsetLeft) { const room = 2 * Math.min(callBox.offsetLeft, el.clientWidth - callBox.offsetLeft) - 10, wide = n.offsetWidth + 0.25 * n.offsetHeight; if (wide > room) n.style.fontSize = `${(parseFloat(getComputedStyle(n).fontSize) * room / wide).toFixed(1)}px`; } // (GO is wider than a figure)
      move(n, huge ? [{ transform: `${base} scale(1.9)`, opacity: 0 }, { transform: `${base} scale(1)`, opacity: 1 }] : [{ transform: 'translate(-140%, -50%) skewX(-12deg)', opacity: 0 }, { transform: base, opacity: 1 }], { time: huge ? 0.22 : 0.32 }); n.querySelectorAll('.bars3 i').forEach((i, k) => move(i, [{ transform: 'scaleY(0)' }, { transform: 'none' }], { time: 0.22, delay: 0.16 + 0.045 * (k % 3) }));
      later(seconds, () => { if (n.isConnected) move(n, huge ? [{ transform: base, opacity: 1 }, { transform: `${base} scale(.72)`, opacity: 0 }] : [{ transform: base, opacity: 1 }, { transform: 'translate(60%, -50%) skewX(-12deg)', opacity: 0 }], { time: 0.2, ease: EASE.out, done: () => { n.remove(); clash(); } }); }); clash(); if (aloud) say(`${text} ${small}`.trim());
    },
    // on an upright phone: where the words above end and those below begin, on the start screen and on the result
    between() { const top = (n) => { let y = 0; for (; n && n !== root; n = n.offsetParent) y += n.offsetTop; return y; }, up = standing && $(':scope > :is(.name, .title)', standing), low = standing ? [...standing.children].filter((n) => n !== up && !n.matches('.auto') && n.offsetHeight).map(top) : []; return up && low.length ? [top(up) + up.offsetHeight + 8, Math.min(...low) - 8] : null; },
    get calling() { return tellBox.style.visibility === 'hidden'; },
    quiet() { hush(); look.tell(''); },

    // ---- the standing screens. Each returns its element
    // loading: a number while the game is fetched (the main button's place fills); kept: the name stands already and does not come in again
    start({ modes = [], mode = modes[0]?.value, best = null, keys = [], about = G.about, setting = null, loading = null, kept: again = false } = {}) { openFrom = el.dataset.screen === 'race' ? performance.now() + 350 : -1;
      screen(null); race.hidden = tagBox.hidden = true; const s = screen(html(el, `<section class="start" aria-label="Start"${modes.length > 2 ? ' data-three' : ''}>${title(G)}<p class="about">${safe(about)}</p><div class="keys up" aria-hidden="true"${keys.length ? '' : ' hidden'}>${caps(keys)}</div>${rowsOf(setting).map(rowOf).join('')}<div class="choose">${modes.length ? `<div class="tiles" role="radiogroup" aria-label="Game">${modes.map((m) => tile(m, mode)).join('')}</div>` : `<p class="own up"${best ? '' : ' hidden'}><small>Best</small><b class="heavy">${safe(best)}</b></p>`}${loading === null ? `<button type="button" class="begin" data-do="start">${bars('l')}<b class="heavy up">Start</b><span class="key up" aria-hidden="true">Enter</span></button>` : `<div class="begin" role="progressbar" aria-busy="true" aria-label="Loading" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">${bars('l')}<b class="heavy up">Loading</b><i><b class="heavy up" aria-hidden="true">Loading</b></i></div>`}</div></section>`));
      el.toggleAttribute('data-duo', rowsOf(setting).some((o) => !o.face)); kept = { modes: modes.map((m) => m.value).join(), setting: rowsKey(setting) };
      if (!again) { move($('.name .a', s), [{ transform: 'translateX(-70%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { time: 0.5, delay: 0.08 }); move($('.name .b', s), [{ transform: 'translateX(-115%)' }, { transform: 'none' }], { time: 0.5, delay: 0.16 }); from($('.about', s), '-30px', '0', 0.42); }
      s.querySelectorAll('.tile, .own').forEach((t, k) => move(t, [{ transform: 'translateY(130%)' }, { transform: 'none' }], { time: 0.46, delay: (again ? 0 : 0.28) + 0.07 * k })); if (!again || loading === null) move($('.begin', s), [{ transform: again ? 'none' : 'translateX(130%)', opacity: again ? 0.4 : 1 }, { transform: 'none', opacity: 1 }], { time: again ? 0.2 : 0.5, delay: again ? 0 : 0.4 }); move($('.keys', s), [{ opacity: 0 }, { opacity: 1 }], { time: 0.4, delay: again ? 0.2 : 0.7 }); if ($('.duo', s)) lean($('.duo', s), '-60%', again ? 0.1 : 0.36, 0.4);
      return s;
    },
    loading(share) { const b = standing && $('.begin[aria-busy]', standing); if (!b) return; b.setAttribute('aria-valuenow', Math.round(100 * clamp(share))); $(':scope > i', b).style.setProperty('--v', clamp(share).toFixed(3)); },
    // another mode was chosen: the same screen with other words. False: it has to be made anew
    refresh({ modes = [], mode, about, best, keys = [], setting = null }) {
      if (!standing || el.dataset.screen !== 'start' || !kept || kept.modes !== modes.map((m) => m.value).join() || kept.setting !== rowsKey(setting) || $('.begin[aria-busy]', standing)) return false;
      look.mode(mode); put($('.about', standing), about); const k = $('.keys', standing); k.innerHTML = caps(keys); k.hidden = !keys.length; modes.forEach((m) => { const b = $(`.tile[data-value="${CSS.escape(m.value)}"] .best`, standing); b.hidden = !m.best; b.textContent = `Best ${m.best}`; });
      rowsOf(setting).forEach((o) => { look.choose(`[role][data-name="${o.name}"]`, `${o.value}`); o.face?.paint?.(standing, o); }); const own = $('.own', standing); if (own) { own.hidden = !best; put($('b', own), `${best}`); } return true;
    },
    choose(all, value) { el.querySelectorAll(all).forEach((b) => { const is = b.dataset.value === value; b.setAttribute('aria-checked', is); b.tabIndex = is ? 0 : -1; }); },
    mode(value) { look.choose('.tile', value); },
    // the machine plays by itself behind the start screen: a small plate says so
    showing(words) { let p = standing && $('.auto', standing); if (!words) { p?.remove(); return; } if (!standing) return; p ||= html(standing, '<p class="auto up"></p>'); put(p, words); lean(p, '-30%', 0, 0.3); },
    // the answer to a key or a finger on a large button
    pressed(what) { const b = standing?.querySelector(`[data-do="${what}"]`); if (b) move(b, [{ scale: 0.955, filter: 'brightness(1.35)' }, { scale: 1, filter: 'none' }], { time: 0.26, ease: EASE.slam, keep: false }); },
    // the parts of the game that runs. entering: they fly in
    race(show = true, { pausable = true, entering = true } = {}) { if (!show) { race.hidden = true; return; } screen(null); race.hidden = false; tagBox.hidden = false; hold.hidden = !pausable; if (!entering) return; move(first, [{ transform: 'skewX(-12deg) translate(-60%, 0)', opacity: 0 }, { transform: 'skewX(-12deg)', opacity: 1 }], { time: 0.55, keep: false }); listeners.enter?.(); },
    pause({ facts = [], resume = 'Resume', change = true, head = 'Paused', words = '', items = null } = {}) {
      const list = items || [['resume', resume, 'P'], ['again', 'Start again'], ['sound', 'Sound', loud ? 'On' : 'Off'], ...(tune === null ? [] : [['music', 'Music', tune ? 'On' : 'Off']]), ...(change ? [['modes', 'Change mode']] : []), ['project', 'Open project'], ['back', 'Back to the arcade']]; race.hidden = tagBox.hidden = true;
      const s = screen(html(el, `<section class="pause${items ? ' broken' : ''}" role="dialog" aria-label="${safe(head)}"><div class="veil"></div><div class="side">${bars('r')}</div><div class="list"><h2 class="heavy up">${safe(head)}</h2>${words ? `<p class="why">${safe(words)}</p>` : ''}${list.map(([what, text, small], k) => `<button type="button" class="item${k ? '' : ' on'} up" data-do="${what}">${safe(text)}${small ? `<small${what === 'resume' ? ' class="key"' : ''}>${safe(small)}</small>` : ''}</button>`).join('')}</div><div class="now"><svg class="plan" viewBox="0 0 560 420" aria-hidden="true" hidden></svg>${facts_(facts)}</div></section>`));
      move($('.veil', s), [{ opacity: 0 }, { opacity: 1 }], { time: 0.2 }); move($('.side', s), [{ transform: 'translateX(-100%) skewX(-12deg)' }, { transform: 'skewX(-12deg)' }], { time: 0.42 }); [...$('.list', s).children].forEach((c, k) => lean(c, '-60%', 0.08 + 0.035 * k)); return s;
    },
    // title: a place; time: any other headline (a number counts up); note: a small plate in place of New best; change: the way back to the start screen stands among the quiet buttons
    result({ title: place = null, time = null, score = null, fresh = false, best = null, rows = [], facts = [], again = 'Play again', word = 'points', words = '', note = '', offer = null, change = false } = {}) {
      const p = /^(\d+)(st|nd|rd|th)$/i.exec(time ?? ''); if (p) { place = +p[1]; time = null; }
      race.hidden = tagBox.hidden = true; const head = typeof time === 'number' ? count(time) : `${time ?? ''}`, said = [score === null ? '' : word, !fresh && best !== null ? `best ${typeof best === 'number' ? count(best) : best}` : ''].filter(Boolean).join(', ');
      const s = screen(html(el, `<section class="end" role="dialog" aria-label="Result"><div class="title heavy"><div class="n${time !== null ? ' time' : ''}${head.includes(',') ? ' comma' : ''}${/\d/.test(head) ? '' : ' up'}"${time !== null ? ` style="--long:${Math.min(1, 8 / head.length).toFixed(3)}"` : ''}>${time !== null ? `<span${typeof time === 'number' ? ' data-to' : ''}>${safe(head)}</span>` : `${place}<small class="up">${nth(place)}</small>`}${bars('r')}</div>${fresh || said || note ? `<div class="score">${fresh || note ? `<div class="new up${fresh ? '' : ' calm'}">${fresh ? 'New best' : safe(note)}</div>` : ''}${score === null ? '' : '<b class="print">0</b>'}${said ? `<span class="up print">${safe(said)}</span>` : ''}</div>` : ''}</div><div class="board">${words ? `<p class="said">${safe(words)}</p>` : ''}${rows.map((r) => `<div class="row up${r.me ? ' me' : ''}${r.bad ? ' pen' : ''}" style="--c:${r.color || 'transparent'}">${r.place ? `<span class="p" style="flex:none">${r.place}</span>` : '<span class="gap"></span>'}${r.color ? '<i></i>' : ''}<span>${safe(r.name)}</span><b>${r.html || safe(r.value)}</b>${r.add !== undefined ? `<span class="add" style="flex:none">${safe(r.add)}</span>` : ''}</div>`).join('')}</div>${facts_(facts, 'print')}<div class="again"${offer ? ' data-offer' : ''}><button type="button" class="yes heavy up" data-do="again">${safe(again)}</button>${offer ? `<button type="button" class="up" data-do="offer">${safe(offer)}</button>` : ''}<button type="button" class="up" data-do="project">Open project</button><button type="button" class="up" data-do="back">Back to the arcade</button></div></section>`)); choice.hidden = !change;
      const n = $('.title .n', s), sc = $('.score b', s), up = [[sc, score], [$('[data-to]', n), time]].filter(([node]) => node); ends = up; fit(); for (const [node, to] of up) put(node, count(to)); move(n, [{ transform: 'translateX(-120%)' }, { transform: 'none' }], { time: 0.44, delay: 0.1 }); n.querySelectorAll('.bars3 i').forEach((i, k) => move(i, [{ transform: 'scaleY(0)' }, { transform: 'none' }], { time: 0.3, delay: 0.4 + 0.06 * k })); s.querySelectorAll('.row, .said').forEach((r, k) => move(r, [{ translate: '-60px 0', opacity: 0 }, { translate: '0 0', opacity: 1 }], { time: 0.34, delay: 0.42 + 0.055 * k })); from($('.score', s), '-30px', '0', 0.42, 0.36); s.querySelectorAll('.facts div').forEach((f, k) => from(f, '0', '24px', 0.7 + 0.08 * k, 0.36)); [...$('.again', s).children].forEach((b, k) => move(b, [{ transform: 'translateY(220%)' }, { transform: 'none' }], { time: 0.4, delay: 0.75 + 0.06 * k }));
      if (up.length && !still()) { let t = -0.5; look.counting = true; const run = (dt) => { t += dt; const x = clamp(t / 1.1); if (s.isConnected) for (const [node, to] of up) put(node, count(to * (1 - (1 - x) ** 3))); if (x >= 1 || !s.isConnected) { runs.delete(run); look.counting = false; if (fresh && s.isConnected) pop($('.new', s), 1.5); } }; runs.add(run); run(0); }
      if (!speak) say([place ? `${place}${nth(place)} place` : '', time ?? '', score === null ? '' : `${count(score)} ${word}`].filter(Boolean).join(', ')); return s;
    },
    // five bands of colour cross the screen; change the picture while they cover it (`half`)
    sweep(half = () => {}) { if (still()) { half(); return; } const s = html(el, `<div class="sweep" aria-hidden="true">${['red', 'white', 'cyan', 'ink', 'accent'].map((c) => `<i style="background:var(--${c})"></i>`).join('')}</div>`); [...s.children].forEach((b, k) => move(b, [{ transform: 'translateX(-135%) skewX(-12deg)' }, { transform: 'translateX(0%) skewX(-12deg)', offset: 0.5 }, { transform: 'translateX(135%) skewX(-12deg)' }], { time: 0.86, delay: 0.045 * k, ease: 'linear', done: k === 4 ? () => s.remove() : null })); later(0.52, half); },
    settle(seconds = 6) { for (let k = 0; k < seconds * 60; k++) tick(1 / 60); },
    dispose() { observer.disconnect(); removeEventListener('pointerdown', down, { capture: true }); document.fonts?.removeEventListener('loadingdone', fit); timers.clear(); runs.clear(); const end = () => { stop(el); moves.clear(); el.remove(); }; if (el.closest('[data-leaving]')) setTimeout(end, 300); else end(); },
  };
  // a long headline beside its score: letters as large as the window allows; on an upright phone the score goes under it before they get small (not over a long table)
  function fit() { const t = standing && $('.end .title', el); if (!t) return; const now = ends.map(([node]) => node.textContent), fits = (least) => { for (let k = 1; k > least; k -= 0.05) { t.style.setProperty('--fit', k.toFixed(2)); if (t.offsetLeft + t.scrollWidth + 0.22 * t.offsetHeight <= el.clientWidth - 4) return true; } return false; };
    for (const [node, to] of ends) node.textContent = count(to); /* (its size is that of the full number, also while it still counts up) */ t.classList.remove('stack'); const under = kind === 'tall' && el.querySelectorAll('.end .row').length < 5; if (!fits(under ? 0.72 : 0.4) && under) { t.classList.add('stack'); fits(0.4); } ends.forEach(([node], k) => { node.textContent = now[k]; }); }
  // what the added parts are made with
  look.kit = { G, html, $, put, move, later, follow, stop, pop, runs, still, race, first, main, strip, way: wayBox, tools, listeners, screen };
  const observer = new ResizeObserver(resize); observer.observe(root); resize(); look.resize = resize; document.fonts?.addEventListener('loadingdone', fit);
  return look;
}
