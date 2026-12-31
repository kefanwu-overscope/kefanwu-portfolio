// Version A, what a race adds: the dial in the lower right corner, the chain of skills, the pads for two thumbs, the road ahead. addRace(look) puts them on what look-a.js made;
// the frame does so for every game whose line in names.js says needs: 'race'. createRaceHud(root, options) makes the whole at once, for a game that draws its own interface (look: 'race').
import { NS, EASE, bars, clamp, clock, count, createLook, safe, title } from './look-a.js';
import { addMap } from './look-a-map.js';
import { nameOf } from './names.js';
import { FEELS } from './race-hand.js';

const STEERED = ['steering', 'drive'], FEEL_KEPT = 'kw-arcade-steering'; // the games with a car one steers; how their wheel answers is kept in this browser, one choice for both

// pads: false leaves the thumbs' pads away until look.pads(true): nobody listens to them yet
export function addRace(look, { on = () => {}, pads: wanted = true } = {}) {
  const { G, html, $, put, move, later, follow, runs, race, listeners, tools } = look.kit, { el } = look; addMap(look);

  // ---- the dial: one ring for all five games; what stands in it is the game's own
  const dial = html(race, '<div class="dial" role="img" aria-label="Dial" hidden><svg class="ring" viewBox="0 0 330 318" aria-hidden="true"></svg></div>'), ring = $('.ring', dial);
  const CX = 185, CY = 141, R = 116, FROM = 128, SWEEP = 244, point = (r, deg) => { const a = deg * Math.PI / 180; return [CX + r * Math.cos(a), CY + r * Math.sin(a)]; }; let segments = [], N = 0;
  const shape = (name, d, tag = 'path') => { const p = document.createElementNS(NS, tag); p.setAttribute('class', name); if (d) p.setAttribute('d', d); ring.append(p); return p; };
  // a ring of slanted teeth that grow towards its end; `flat`: all of one height
  function teeth(n, { from = FROM, sweep = SWEEP, thin = 7, thick = 25, flat = false, near = 0.8, end = 0.9, middle = false } = {}) {
    N = n; const step = sweep / n; return segments = Array.from({ length: n }, (unused, k) => { const t = middle ? Math.abs((k + 0.5) / n * 2 - 1) : k / (n - 1), h = flat ? thick : thin + (thick - thin) * t ** (middle ? 1 : 1.7), a = from + k * step, b = a + step - 1.35, rake = flat ? 1.6 : 2.4;
      return shape(`seg${!middle && t >= end ? ' over' : !middle && t >= near ? ' near' : ''}`, `M${[point(R, a), point(R, b), point(R + h, b + rake), point(R + h, a + rake)].map((q) => q.map((x) => x.toFixed(2)).join(' ')).join('L')}Z`); });
  }
  const speedText = $('b', html(dial, '<div class="foot"><div class="speed heavy print"><b>0</b><span>km/h</span></div></div>')), word = html(dial, '<div class="word up" hidden></div>');
  const pane = shape('glass', '', 'circle'); for (const [k, v] of [['cx', CX], ['cy', CY], ['r', 108]]) pane.setAttribute(k, v);
  const port = html(dial, '<div class="port"></div>'); let hand = null;
  const speedV = follow((v) => put(speedText, String(Math.round(v))), { rate: 22 });
  let wordWas = ''; function wordIs(text, tone = '') { const k = `${text}${tone}`; if (k === wordWas) return; wordWas = k; word.hidden = !text; word.textContent = text; word.className = `word up ${tone}`; if (text) look.kit.pop(word); }
  const pointer = () => shape('hand', 'M0 0 17 -9 17 9z'), aim = (d) => { const p = point(R - 4, d); hand.setAttribute('transform', `translate(${p[0].toFixed(1)} ${p[1].toFixed(1)}) rotate(${(d + 180).toFixed(1)})`); };
  const DIAL = {
    // temperature: the colours of hot iron; the target band is the only one with numbers
    heat() {
      const n = 40, hot = (t) => { const s = [[0, [92, 104, 120]], [0.22, [122, 40, 30]], [0.45, [206, 34, 18]], [0.62, [242, 84, 18]], [0.80, [255, 158, 26]], [1, [255, 226, 120]]]; let k = 0; while (k < s.length - 2 && t > s[k + 1][0]) k++; const u = clamp((t - s[k][0]) / (s[k + 1][0] - s[k][0])); return `rgb(${s[k][1].map((v, i) => Math.round(v + (s[k + 1][1][i] - v) * u)).join(',')})`; };
      teeth(n, { thick: 17, flat: true, near: 9, end: 9 }); const colors = segments.map((s, k) => hot(k / (n - 1))), mark = shape('band'), label = html(dial, '<div class="label" hidden></div>'); hand = pointer();
      const band = ([a, b]) => { const [p, q] = [FROM + SWEEP * a, FROM + SWEEP * b], o = R + 21; mark.setAttribute('d', `M${point(o, p)}L${point(o + 8, p)}A${o + 8} ${o + 8} 0 0 1 ${point(o + 8, q)}L${point(o, q)}`); }; band([0.6, 0.78]);
      const v = follow((t) => { segments.forEach((s, k) => { s.style.fill = (k + 0.5) / n <= t ? colors[k] : ''; }); aim(FROM + SWEEP * t); }, { rate: 7 }); aim(FROM);
      return ({ value, band: b, label: l }) => { if (value !== undefined) v.to(clamp(value)); if (b) band(b); if (l !== undefined) { put(label, l || ''); label.hidden = !l; } };
    },
    // steering: from the middle to both sides, with the free play as a gap in the middle
    steer() { const n = 41; teeth(n, { from: 180, sweep: 180, thin: 9, thick: 24, middle: true }); let play = 0.03; hand = pointer(); const show = (t) => { segments.forEach((s, k) => { const x = ((k + 0.5) / n) * 2 - 1, lit = t > 0 ? x > play && x <= t : x < -play && x >= t; s.style.fill = lit ? 'var(--accent)' : Math.abs(x) <= play ? '#fff' : ''; }); aim(180 + 90 * (t + 1)); }, v = follow(show, { rate: 26 }); show(0); return ({ value, play: p }) => { if (p !== undefined && p !== play) { play = p; show(v.is); } if (value !== undefined) v.to(clamp(value, -1, 1)); }; },
    // the aircraft: how far it is tipped, upright to level
    tilt() { teeth(30, { from: 180, sweep: 180, thin: 9, thick: 24, near: 0.7, end: 2 }); const v = follow((t) => segments.forEach((s, k) => s.classList.toggle('on', (k + 0.5) / 30 <= t)), { rate: 10 }); return ({ value }) => { if (value !== undefined) v.to(clamp(value)); }; },
    // the rider: from too cold through just right to too hot
    body() {
      const n = 37, cold = [53, 184, 240], mid = [255, 255, 255], hot = [255, 96, 24], mix = (a, b, t) => `rgb(${a.map((x, k) => Math.round(x + (b[k] - x) * t)).join(',')})`; teeth(n, { flat: true, thick: 17, near: 9, end: 9 });
      segments.forEach((s, k) => { const x = k / (n - 1) * 2 - 1; s.style.fill = Math.abs(x) < 0.24 ? '#fff' : mix(mid, x < 0 ? cold : hot, clamp((Math.abs(x) - 0.2) / 0.45)); }); hand = pointer();
      const show = (t) => { aim(FROM + SWEEP * (t + 1) / 2); segments.forEach((s, k) => { s.style.opacity = Math.abs((k + 0.5) / n * 2 - 1 - t) < 0.10 ? 1 : 0.62; }); }, v = follow(show, { rate: 8 }); show(0); return ({ value }) => { if (value !== undefined) v.to(clamp(value, -1, 1)); };
    },
  }, set = DIAL[G.dial]?.();

  // ---- upper middle: the words one earns
  const chain = html(race, `<div class="chain"><div class="in" hidden><div class="sum heavy print"><b>0</b><em>×1</em></div><div class="fuse"><i></i></div><div class="words heavy print up"></div></div><div class="bank heavy" hidden>${bars('l')}<b>0</b><span class="up">banked</span>${bars('r')}</div></div>`, dial);
  const chainIn = $('.in', chain), sumText = $('.sum b', chain), timesText = $('.sum em', chain), fuse = $('.fuse i', chain), words = $('.words', chain), bank = $('.bank', chain), bankText = $('b', bank), c = { on: false, sum: 0, n: 0, left: 0, full: 1, total: 0 };
  const sumV = follow((v) => put(sumText, count(v)), { rate: 11 }), bankV = follow((v) => put(bankText, count(v)), { rate: 8 }), base = 'translateX(-50%) skewX(-12deg)';
  runs.add((dt) => { if (!c.on || c.still) return; c.left -= dt; fuse.style.transform = `scaleX(${clamp(c.left / c.full).toFixed(4)})`; if (c.left <= 0) look.bank(); });

  // ---- thumbs (phones)
  const thumbs = html(race, `<div class="thumbs"${wanted ? '' : ' hidden'}></div>`), pads = {}, has = (n) => G.thumbs.includes(n), input = { steer: 0, throttle: 0, brake: 0, lever: 0 }, held = new Set(); // input: what the fingers ask for; what is drawn follows the finger while it is down, the game otherwise
  if (has('steer')) pads.steer = html(thumbs, '<div class="pad" role="slider" aria-label="Steer" aria-valuemin="-100" aria-valuemax="100" aria-valuenow="0" tabindex="0"><div class="fill"></div><div class="rib"></div><div class="knob"><svg viewBox="0 0 38 24" fill="none" stroke="currentColor" stroke-width="4.500"><path d="M11 3 3 12l8 9M27 3l8 9-8 9"/></svg><div class="tag up">Steer</div></div></div>');
  if (has('brake')) pads.brake = html(thumbs, `<button type="button" class="pedal stop${has('throttle') ? '' : ' lone'}" aria-label="Brake"><span class="fill"></span><span class="rib"></span><span class="tag up">Brake</span></button>`);
  if (has('throttle')) pads.throttle = html(thumbs, '<button type="button" class="pedal go" aria-label="Throttle"><span class="fill"></span><span class="rib"></span><span class="tag up">Go</span></button>');
  if (has('lever')) pads.lever = html(thumbs, `<div class="lever up" role="group" aria-label="${safe(G.lever.up)} or ${safe(G.lever.down)}"><button type="button" data-v="1">${safe(G.lever.up)}</button><button type="button" data-v="-1">${safe(G.lever.down)}</button></div>`);
  const hold = (node, set) => { if (!node) return; let id = null; const at = (e) => { const b = node.getBoundingClientRect(); set(clamp((e.clientX - b.left) / b.width), clamp((e.clientY - b.top) / b.height)); }, end = (e) => { if (e.pointerId === id) { id = null; set(null, null); held.delete(node); } };
    node.addEventListener('pointerdown', (e) => { if (id !== null) return; id = e.pointerId; try { node.setPointerCapture(id); } catch {} held.add(node); at(e); e.preventDefault(); }); node.addEventListener('pointermove', (e) => { if (e.pointerId === id) at(e); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) node.addEventListener(n, end); };
  const showPedal = (name, v) => { const n = pads[name]; if (n) { n.style.setProperty('--v', v.toFixed(3)); n.style.setProperty('--t', v > 0.14 && name === 'throttle' ? 'var(--on-accent)' : 'var(--white)'); } };
  const showSteer = (v) => { if (!pads.steer) return; const w = 0.35 * v; pads.steer.setAttribute('aria-valuenow', Math.round(100 * v)); $('.knob', pads.steer).style.left = `${50 + 100 * w}%`; $('.fill', pads.steer).style.transform = `scaleX(${2 * w})`; };
  const ask = (name, v, show) => { input[name] = v; show(v); on('input', input); }, showLever = (v) => pads.lever?.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.v === v));
  hold(pads.steer, (x) => ask('steer', x === null ? 0 : clamp((x - 0.5) / 0.38, -1, 1), showSteer)); for (const name of ['throttle', 'brake']) hold(pads[name], (x, y) => ask(name, y === null ? 0 : clamp(1.18 - y, 0.35, 1), (v) => showPedal(name, v))); // (the higher the thumb the further the pedal)
  // two halves, one above the other: one stays as it was put (cold or warm), the other springs back (stand up, tip over)
  pads.lever?.querySelectorAll('button').forEach((b) => { const v = +b.dataset.v, back = () => { if (G.lever.back) ask('lever', 0, showLever); }; b.addEventListener('pointerdown', (e) => { try { b.setPointerCapture(e.pointerId); } catch {} ask('lever', v, showLever); e.preventDefault(); }); for (const n of ['pointerup', 'pointercancel']) b.addEventListener(n, back); });
  // the same with the keys, for one who goes round with Tab
  for (const [name, node] of Object.entries(pads)) node.addEventListener('keydown', (e) => { if (name === 'steer') { const by = { ArrowLeft: -0.25, ArrowRight: 0.25 }[e.code]; if (by) { e.preventDefault(); ask('steer', clamp(input.steer + by, -1, 1), showSteer); } } else if (['Enter', 'Space'].includes(e.code) && !e.repeat) { e.preventDefault(); if (name === 'lever') ask('lever', +e.target.dataset.v, showLever); else ask(name, 1, (v) => showPedal(name, v)); } });
  for (const [name, node] of Object.entries(pads)) for (const type of ['keyup', 'focusout']) node.addEventListener(type, (e) => { if (type === 'keyup' && !['Enter', 'Space', 'ArrowLeft', 'ArrowRight'].includes(e.code)) return; if (name === 'steer') ask('steer', 0, showSteer); else if (name === 'lever') { if (G.lever.back) ask('lever', 0, showLever); } else if (!held.has(node)) ask(name, 0, (v) => showPedal(name, v)); });
  showSteer(0);

  listeners.enter = () => { listeners.map?.(); move(dial, [{ transform: 'translate(46%, 30%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { time: 0.55, delay: 0.05, keep: false }); if (look.layout !== 'wide') { move(thumbs, [{ transform: 'translate(0, 60%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { time: 0.55, delay: 0.04, keep: false }); move($('.apron', race), [{ transform: 'translate(0, 100%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { time: 0.55, keep: false }); } };
  Object.assign(look, {
    input,
    pads(show = true) { thumbs.hidden = !show; },
    speed(v) { dial.hidden = false; speedV.to(v); },
    pedals(throttle, brake) { for (const [name, v] of [['throttle', throttle], ['brake', brake]]) if (pads[name] && !held.has(pads[name])) showPedal(name, clamp(v)); },
    steer(v) { if (!held.has(pads.steer)) showSteer(clamp(v, -1, 1)); }, lever: showLever,
    // no dial, no pads, no apron: for a mode that is no race (its free part is then nearly the whole picture)
    dial(show = true) { dial.hidden = !show; el.classList.toggle('bare', !show); },
    // the dial: { value, band, play, label, word, tone }
    gauge(o) { dial.hidden = false; set?.(o); if (o.word !== undefined) wordIs(o.word, o.tone); }, port: () => { dial.hidden = false; return port; },
    rect(name) { return { dial, map: look.map.el, first: look.kit.first, chain, tools, port, thumbs: $('.apron', race) }[name]?.getBoundingClientRect(); },
    // what is free for the car and the road: the picture without the corners' parts (CSS pixels)
    free() { const b = el.getBoundingClientRect(), a = $('.apron', race).offsetHeight || 292, k = look.layout; if (el.matches('.bare')) { const t = k === 'low' ? 60 : b.height * 0.22, m = b.width * 0.06; return { x: b.x + m, y: b.y + t, width: b.width - 2 * m, height: b.height * 0.95 - t }; } return k === 'tall' ? { x: b.x, y: b.y + 204 + look.lower, width: b.width, height: Math.max(80, b.height - 204 - look.lower - a) } : k === 'low' ? { x: b.x + 226, y: b.y + 84, width: Math.max(80, b.width - 452), height: b.height - 84 } : { x: b.x + b.width * 0.26, y: b.y + b.height * 0.2, width: b.width * 0.46, height: b.height * 0.8 }; },

    // ---- the words one earns
    skill(text, points, { hold: seconds = 2.6 } = {}) {
      if (chainIn.hidden || !c.on) { el.dataset.chain = 'on'; look.kit.stop(chainIn); chainIn.hidden = false; bank.hidden = true; words.innerHTML = ''; c.sum = c.n = 0; sumV.to(0, true); put(sumText, '0'); move(chainIn, [{ transform: 'translateX(-50%) skewX(-12deg) translateY(-70%)', opacity: 0 }, { transform: base, opacity: 1 }], { time: 0.3 }); }
      c.sum += points; c.n += 1; c.left = c.full = seconds; c.on = true; const w = html(words, `<div><b>${safe(text)}</b><span>+${count(points)}</span></div>`, words.firstChild); while (words.children.length > 4) words.lastChild.remove(); move(w, [{ transform: 'translateX(-90px) scale(1.2)', opacity: 0 }, { transform: 'none', opacity: 1 }], { time: 0.34, ease: EASE.slam }); [...words.children].slice(1).forEach((o) => move(o, [{ transform: 'translateY(-90%)' }, { transform: 'none' }], { time: 0.22, keep: false }));
      sumV.to(c.sum); const m = `×${c.n}`; if (timesText.textContent !== m) { timesText.textContent = m; move(timesText, [{ transform: 'scale(1.7)' }, { transform: 'none' }], { time: 0.3, ease: EASE.slam, keep: false }); } look.say(`${text}, ${points} points`);
    },
    bank() { if (!c.on) return 0; c.on = false; const all = Math.round(c.sum * c.n); chainIn.hidden = true; bank.hidden = false; bankV.to(c.sum, true); bankV.to(all); move(bank, [{ transform: `${base} scaleX(.2)`, opacity: 0 }, { transform: `${base} scaleX(1)`, opacity: 1 }], { time: 0.34, ease: EASE.slam }); bank.querySelectorAll('.bars3 i').forEach((i, k) => move(i, [{ transform: 'scaleY(0)' }, { transform: 'none' }], { time: 0.24, delay: 0.14 + 0.045 * (k % 3) })); c.total += all; look.say(`${all} points banked`); later(1.45, () => { if (!c.on) move(bank, [{ transform: base, opacity: 1 }, { transform: `${base} translateY(-130%)`, opacity: 0 }], { time: 0.24, ease: EASE.out, done: () => { bank.hidden = true; if (!c.on) delete el.dataset.chain; } }); }); /* (a new chain may have begun meanwhile: the map stays away) */ on('banked', all); return all; },
    freeze(is) { c.still = !!is; }, // the fuse stands while the game does (a pause, the count after it)
    drop() { if (!c.on) return; c.on = false; look.say('Chain lost'); move(chainIn, [{ transform: base, opacity: 1 }, { transform: `${base} translateY(60%) rotate(4deg)`, opacity: 0 }], { time: 0.34, ease: EASE.out, done: () => { if (c.on) return; chainIn.hidden = true; delete el.dataset.chain; } }); },
  });
  // ---- how the wheel answers (race-hand.js): one line of the pause list, look.feel for the game. look.steers = false: not in this mode
  if (STEERED.includes(G.key)) {
    let feel = 'normal'; try { const kept = localStorage.getItem(FEEL_KEPT); if (FEELS.includes(kept)) feel = kept; } catch {} const pause = look.pause, called = () => feel[0].toUpperCase() + feel.slice(1); look.steers = true; Object.defineProperty(look, 'feel', { get: () => feel });
    look.pause = (told = {}) => {
      const s = pause(told); if (!look.steers || told.items) return s; const list = $('.list', s), line = html(list, `<button type="button" class="item up" data-do="feel">Steering<small>${called()}</small></button>`, $('[data-do=sound]', list));
      // (one line more: upright it would reach the map. A phone that is turned while the list stands gets the other height)
      const fit = () => { if (!list.isConnected && !fit.first) { removeEventListener('resize', turned); return; } fit.first = false; for (const one of list.querySelectorAll('.item')) one.style.height = el.matches('.tall') ? '48px' : ''; }, turned = () => requestAnimationFrame(() => requestAnimationFrame(fit)); fit.first = true; fit(); addEventListener('resize', turned);
      line.addEventListener('click', (e) => { e.stopPropagation(); feel = FEELS[(FEELS.indexOf(feel) + 1) % FEELS.length]; $('small', line).textContent = called(); look.say(`Steering ${called()}`); try { localStorage.setItem(FEEL_KEPT, feel); } catch {} }); return s;
    };
  }
  return Object.defineProperty(look, 'total', { get: () => c.total });
}

// The whole interface of a race for a game that draws its own (look: 'race'). on(what, value): the buttons, by their data-do, and 'input' from the pads.
export const RACE_GAMES = Object.fromEntries(['steering', 'brakeSim', 'drive', 'javelin', 'jacket'].map((key) => { const own = nameOf(key); return [key, { ...own, name: own.lines }]; }));
export function createRaceHud(root, { game = 'drive', reduced, layout = null, on = () => {} } = {}) { const own = RACE_GAMES[game], look = addRace(createLook(root, { game, name: { ...own, lines: own.name }, ...(reduced === undefined ? {} : { reduced }), layout, on }), { on }); root.dispatchEvent(new CustomEvent('play-face', { detail: look, bubbles: true })); return look; } // (hud.js hears it: hud.face)
export const raceTitle = ({ name, lines = name, size }) => title({ lines, size });
Object.assign(globalThis, { createRaceHud, RACE_GAMES, raceTitle, raceClock: clock }); // (FULL THROTTLE reaches them so)
