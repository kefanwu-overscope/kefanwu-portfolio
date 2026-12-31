// The controls a game asks for (ctx.hud.button, switch, slider, gauge, lamps, custom) and what they look like in version A. What each takes and gives: interface.md, part 5. Loaded with look-a-play.js.
import { bars, clamp, safe } from './look-a.js';
import { drag } from './input.js';

// here: { look, parts, input(), cue, later(key, write), state(), changed(), lampsWritten() }
export function createControls({ look, parts, input, cue, later, state, changed }) {
  const { html, $, put, race, G } = look.kit, hands = html(race, '<div class="hands"><div class="g left"></div><div class="g center"></div><div class="g right"></div></div>'), controls = new Map();
  function add(el, { slot = 'center', name }, api) {
    if (!['left', 'center', 'right'].includes(slot)) throw new Error(`No slot '${slot}': left, center or right.`);
    el.dataset.slot = slot; $(`.${slot}`, hands).append(el); const off = [];
    Object.assign(api, { el, off, name, hide(value) { if (el.hidden === !!value) return; el.hidden = !!value; arrange(); }, remove() { for (const undo of off.splice(0)) undo(); el.remove(); api.dial?.el.remove(); controls.delete(name); arrange(); } });
    controls.set(name, api); arrange(); return api;
  }
  // one button is the main one, wide and in the game's colour: the one called so (main, primary, big), else one that is held, at the right first
  function arrange() { const all = [...controls.values()].filter((c) => c.kind === 'button' && !c.el.hidden), best = all.map((c) => [c.rank + (c.el.dataset.slot === 'right' ? 0.5 : 0), c]).filter(([r]) => r >= 1).sort((a, b) => b[0] - a[0])[0]?.[1]; for (const c of controls.values()) if (c.kind === 'button') { c.el.classList.toggle('main', c === best); fit(c); } race.toggleAttribute('data-hands', !!hands.querySelector('.g > :not([hidden])')); changed(); }
  const fit = (c) => { const words = c.words(); c.el.classList.toggle('long', words.length > (c.el.classList.contains('main') ? 8 : 6)); c.el.style.setProperty('--n', Math.max(3, ...words.split(/\s+/).map((w) => w.length))); };

  // Keys are bound like fingers. button.hit() is true once for each press: for a core's step.
  function button({ label, name = label, slot, keys = [], hint = '', hold = false, primary = false, big = false, main = primary || big, second = false, silent = false, aria, onPress, onRelease }) {
    const el = html(document.createElement('div'), `<button type="button" class="act${hint ? '' : ' bare'}">${bars('l')}<b class="heavy up">${safe(label)}</b>${hint ? `<kbd aria-hidden="true">${safe(hint)}</kbd>` : ''}</button>`), text = $('b', el); el.setAttribute('aria-label', aria || label); if (hold) el.setAttribute('aria-pressed', 'false');
    let holders = 0, presses = 0;
    const api = { kind: 'button', rank: second ? 0 : main ? 2 : hold ? 1 : 0, words: () => text.textContent, get held() { return holders > 0; }, get disabled() { return el.disabled; },
      hit() { if (!presses) return false; presses--; return true; },
      press() { if (el.disabled) return; if (!holders++) { presses++; if (hold) el.setAttribute('aria-pressed', 'true'); el.classList.add('is-held'); if (!silent) cue('press'); onPress?.(); } },
      release() { if (holders && !--holders) { if (hold) el.setAttribute('aria-pressed', 'false'); el.classList.remove('is-held'); if (!silent) cue('release'); onRelease?.(); } },
      disable(value) { value = !!value; if (el.disabled === value) return; el.disabled = value; if (value && holders) { holders = 1; api.release(); } },
      label(value) { if (text.textContent !== value) { text.textContent = value; if (!aria) el.setAttribute('aria-label', value); fit(api); } }, forget() { presses = 0; } };
    add(el, { slot, name }, api); api.off.push(drag(el, { down: () => api.press(), up: () => api.release() }));
    // Enter and Space on the focused button, and a screen reader's own click (which holds until the next one)
    let down = false; const onKey = (event) => { if (!['Enter', 'Space'].includes(event.code)) return; event.preventDefault(); if (event.type === 'keydown') { if (!down && !event.repeat) { down = true; api.press(); } } else if (down) { down = false; api.release(); } };
    el.addEventListener('keydown', onKey); el.addEventListener('keyup', onKey); el.addEventListener('blur', () => { if (down) { down = false; api.release(); } });
    el.addEventListener('click', (event) => { if (event.detail !== 0 || down) return; if (hold && api.held) api.release(); else { api.press(); if (!hold) api.release(); } });
    if (keys.length) api.off.push(input().bind(keys, { down: () => api.press(), up: () => api.release() })); return api;
  }
  // One of two or of several plates, the chosen one lit; each may have a second line: note
  function toggle({ label, name = label, slot, options, value = options[0].value, keys = [], onChange }) {
    const el = html(document.createElement('div'), `<div class="pick" role="radiogroup" aria-label="${safe(label)}">${options.map((o) => `<button type="button" role="radio"><b class="heavy up">${safe(o.label)}</b>${o.note ? ` <small>${safe(o.note)}</small>` : ''}</button>`).join('')}</div>`), all = [...el.children], at = () => options.findIndex((o) => o.value === value);
    const paint = () => all.forEach((b, i) => { const is = options[i].value === value; b.setAttribute('aria-checked', String(is)); b.tabIndex = is ? 0 : -1; });
    const api = { kind: 'switch', get value() { return value; }, set(next, silent = false) { if (next === value || !options.some((o) => o.value === next)) return; value = next; paint(); if (!silent) { cue('clunk'); onChange?.(value); } }, move(step) { const i = (at() + step + options.length) % options.length; api.set(options[i].value); return i; } };
    all.forEach((b, i) => b.addEventListener('click', () => api.set(options[i].value))); el.addEventListener('keydown', (event) => { const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.code]; if (!step) return; event.preventDefault(); all[api.move(step)].focus(); });
    paint(); add(el, { slot, name }, api); if (keys.length) api.off.push(input().bind(keys, { down: () => api.move(1) })); return api;
  }
  // The plate a value stands on. fader: it fills upward; rail: from left to right.
  function plate({ label, hint = '', ends = null, vertical, meter, color, on }) {
    const face = `<b class="heavy up">${safe(label)}</b><small class="up"></small>`, keys = hint ? `<span class="keys2" aria-hidden="true">${String(hint).split(/[\s/·,]+/).filter(Boolean).map((k) => `<kbd>${safe(k)}</kbd>`).join('')}</span>` : '';
    const el = html(document.createElement('div'), `<div class="${vertical ? 'fader' : 'rail'}${meter ? ' meter' : ''}${label.length > 2 ? ' word' : ''}" role="${meter ? 'meter' : 'slider'}" aria-label="${safe(label)}"${meter ? '' : ' tabindex="0"'}>${face}<span class="fill" aria-hidden="true"><span class="rib"></span>${face}</span><span class="mark" hidden></span>${keys}${ends ? `<span class="ends up" aria-hidden="true"><i>${safe(ends[0])}</i><i>${safe(ends[1])}</i></span>` : ''}</div>`); if (color) el.style.setProperty('--p', color); if (on) el.style.setProperty('--t', on); return el;
  }
  const COLORS = { P: ['var(--yellow)', 'var(--ink)'], I: ['var(--white)', 'var(--ink)'], D: ['var(--cyan)', 'var(--ink)'] };
  // what a slider and a gauge share: value, band, the words beside it
  function scale(spec, { meter }) {
    const { label, min = 0, max = 1, good = meter ? '' : 'Good', format = null, vertical = false, color = COLORS[label]?.[0], hint = '' } = spec, ringed = G.ring === label && !!parts.ring, el = plate({ ...spec, label, vertical: vertical || (!meter && ringed), meter, color, on: spec.on || COLORS[label]?.[1], hint });
    const dial = ringed ? parts.ring({ label, keys: hint ? String(hint).split(/[\s/·,]+/).filter(Boolean) : [] }) : null, faces = dial ? [el, dial.el] : [el]; if (dial) { el.classList.add('has-ring'); dial.el.setAttribute('role', meter ? 'meter' : 'slider'); dial.el.setAttribute('aria-label', label); if (!meter) dial.el.tabIndex = 0; }
    const part = (v) => clamp((v - min) / (max - min || 1)); let value = spec.value ?? min, band = null, was = null, heard = value, words = '', tone = '', advice = ''; for (const f of faces) { f.setAttribute('aria-valuemin', min); f.setAttribute('aria-valuemax', max); if (vertical && !meter) f.setAttribute('aria-orientation', 'vertical'); }
    const api = { kind: meter ? 'gauge' : 'slider', dial, get value() { return value; }, get inside() { return !!band && value >= band[0] - 1e-9 && value <= band[1] + 1e-9; },
      band(next) { band = next || null; $('.mark', el).hidden = !band; if (band) { el.style.setProperty('--a', part(band[0]).toFixed(4)); el.style.setProperty('--b', part(band[1]).toFixed(4)); } paint(); },
      // a small arrow beside the plate: which way would be better (1 more, -1 less, 0 none)
      advise(way) { const k = way > 0 ? 'more' : way < 0 ? 'less' : ''; if (k === advice) return; advice = k; el.dataset.advice = k; } };
    const paint = () => later(api, () => { const { inside } = api, own = words || (format ? format(value) : ''), read = own || (inside ? good : ''), full = band ? `${own ? `${own}, ` : ''}${inside ? (good || 'in the good range') : value < band[0] ? 'below the good range' : 'above the good range'}` : own || (meter ? String(+value.toFixed(2)) : ''); el.style.setProperty('--v', part(value).toFixed(4)); el.classList.toggle('is-inside', inside); el.dataset.tone = tone; el.querySelectorAll('small').forEach((s) => put(s, read)); for (const f of faces) { f.setAttribute('aria-valuenow', String(+value.toFixed(4))); if (full) f.setAttribute('aria-valuetext', full); } dial?.set(part(value), { band: band && band.map(part), word: read, tone: tone || (inside ? 'good' : '') }, was === null); if (!meter && was === false && inside && value !== heard && state() === 'running') cue('tick', { gain: 1.4 }); /* (not when the band moves onto a value nobody touches) */ was = inside; heard = value; });
    return { el, api, part, min, max, paint, write(v) { value = v; paint(); }, say(text, kind = tone) { if (text === words && kind === tone) return; words = text; tone = kind; paint(); } };
  }
  // Something for a thumb: the whole plate takes the finger.
  function slider(spec) {
    const { label, name = label, slot, min = 0, max = 1, step = (max - min) / 100, vertical = false, band = null, keys = null, sweep = 1.6, wheel = false, rest = 0, onInput } = spec, s = scale(spec, { meter: false }), { api, el, part } = s, up = el.classList.contains('fader'); let exact = api.value, held = 0, grab = 0, band_ = null, stands = 0, gone = 0;
    const round = (next) => clamp(min + Math.round((next - min) / step) * step, min, max);
    Object.defineProperty(api, 'held', { get: () => held > 0 });
    Object.assign(api, { set(next, silent = false) { exact = clamp(next, min, max); next = round(exact); if (Math.abs(next - api.value) < 1e-9) return; s.write(next); if (!silent) onInput?.(next); }, word: s.say, frame(dt) {
      if (!keys) return; const way = input().axis(keys.less || [], keys.more || []); if (way !== gone) { gone = way; stands = 0; } if (!way || (stands -= dt) > 0) return;
      const next = exact + way * (max - min) * dt / sweep, mid = rest && band_ ? (band_[0] + band_[1]) / 2 : null; if (mid !== null && (mid - exact) * way > 1e-6 && (mid - next) * way <= 0) { api.set(mid); exact = mid; stands = rest; } else api.set(next);
    } });
    const mark = api.band; api.band = (next) => { band_ = next || null; mark(next); }; add(el, { slot, name }, api);
    // on the edge of the fill it is taken where it is; elsewhere it comes to the finger
    const at = (p) => { const b = el.getBoundingClientRect(), c = getComputedStyle(el), top = parseFloat(c.paddingTop) || 0; return up ? 1 - (p.y - b.top - top) / (b.height - top - parseFloat(c.paddingBottom) || 1) : (p.x - b.left) / (b.width || 1); }, to = (x) => api.set(min + clamp(x) * (max - min)), grip = (node, where, reach) => api.off.push(drag(node, { down(p) { held = 1; const x = where(p), now = part(api.value); grab = Math.abs(x - now) < reach() ? now - x : 0; el.classList.add('is-held'); to(x + grab); }, move(p) { to(where(p) + grab); }, up() { held = 0; el.classList.remove('is-held'); } }));
    grip(el, at, () => 28 / ((up ? el.offsetHeight : el.offsetWidth) || 1)); if (api.dial) grip(api.dial.el, api.dial.at, () => 0.06);
    for (const f of [el, api.dial?.el]) f?.addEventListener('keydown', (event) => { const by = { ArrowRight: step, ArrowUp: step, ArrowLeft: -step, ArrowDown: -step, PageUp: 10 * step, PageDown: -10 * step }[event.code]; if (by) { event.preventDefault(); api.set(api.value + by); } else if (event.code === 'Home' || event.code === 'End') { event.preventDefault(); api.set(event.code === 'Home' ? min : max); } });
    if (wheel) api.off.push(input().on('wheel', ({ notches }) => api.set(exact - notches * Math.max(step, (max - min) / 40)))); api.band(band); return api;
  }
  // The same to look at only. (color: only for a temperature)
  function gauge(spec) { const s = scale(spec, { meter: true }); Object.assign(s.api, { set(next, { color, words, tone } = {}) { if (color) s.el.style.setProperty('--p', color); if (words !== undefined || tone !== undefined) s.say(words ?? '', tone ?? ''); if (next !== s.api.value) s.write(next); } }); add(s.el, { slot: spec.slot, name: spec.name ?? spec.label }, s.api); s.api.band(spec.band || null); return s.api; }
  // Your own element, with its own role and name; it does not lean. Read fingers on it with ctx.input.drag
  function custom(el, { slot, name }) { const words = el.localName === 'button' && !el.children.length && el.textContent; /* (a bare button gets the plate of the others) */ if (words) { el.innerHTML = `<b class="heavy up">${safe(words)}</b>`; el.classList.add('act', 'bare'); el.classList.toggle('long', words.length > 6); el.style.setProperty('--n', Math.max(3, ...words.split(/\s+/).map((w) => w.length))); } else el.classList.add('plain'); el.classList.add('play-control'); return add(el, { slot, name }, { kind: 'custom' }); }
  return { controls, button, switch: toggle, slider, gauge, custom };
}
