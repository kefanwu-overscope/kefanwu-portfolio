// The guitar tour's live pictures (2026-12-29), drawn over the model and moving with it: the strips' numbers, the string's halves at the 12th
// fret, how far a string swings over each pickup with the small bars of its sound, the names of the wires' ways. An overlay of kind 'guitar'
// says which of them a beat shows; every one is a function of the tour's time. withLive(toolkit) adds them to the tour's further tools.
import { BLANK, BORES, SADDLE_Z, SCALE, STRIP, STRIPS, STRIP_FROM, TOP, fretAt, stringY } from './telecaster-frame-20261229.js';
import { clamp01, mix, shapeAt, smooth, spot, widest } from './project-model-tour-tele-rig-20270119.js';

const word = (text, source) => Object.freeze({ text, source });
export const WORDS = Object.freeze({
  half: word('Half', null), other: word('Half', null), twelfth: word('12th fret', null), seat: word('Bridge', null),
  warm: word('Warm', null), bright: word('Bright', null), slot: word('Slot', null), holes: word('Drilled holes', null), jack: word('Jack hole', null),
});
const wayY = (key, x) => { const { from, to } = BORES[key]; return from[1] + (to[1] - from[1]) * (x - from[0]) / (to[0] - from[0]); }; // where a way's axis is, at a place along the strings
export const PICKUPS = Object.freeze({ neck: 154.4, bridge: 38 }); // (the poles' middles, from the saddles, millimetres)
const TONES = 6, share = (d) => Array.from({ length: TONES }, (unused, i) => Math.abs(Math.sin((i + 1) * Math.PI * d / SCALE))), HEARD = { neck: share(PICKUPS.neck), bridge: share(PICKUPS.bridge) };
const SAYS = { numbers: [], halves: ['half', 'other', 'twelfth', 'seat'], swing: ['warm', 'bright'], ways: ['slot', 'holes', 'jack'] };
export const live = (show, draw, out) => ({ kind: 'guitar', show, draw, out });
const liveOf = (beat) => (beat.overlays || []).filter(({ kind }) => kind === 'guitar'), said = (item) => item.show.flatMap((name) => SAYS[name].map((key) => WORDS[key]));

function drawing(context) {
  const { THREE, before } = context, SVG = 'http://www.w3.org/2000/svg', point = new THREE.Vector3(), nodes = new Map(), used = new Set(), layer = document.createElementNS(SVG, 'g');
  layer.setAttribute('class', 'tour-live'); before.parentNode.insertBefore(layer, before);
  const node = (name, tag, className = '') => { let own = nodes.get(name); if (!own) { own = document.createElementNS(SVG, tag); if (className) own.setAttribute('class', className); own.dataset.live = name; layer.append(own); nodes.set(name, own); } used.add(name); return own; };
  const put = (own, values) => { for (const [name, value] of Object.entries(values)) { const text = typeof value === 'number' ? value.toFixed(1) : value; if (own.getAttribute(name) !== text) own.setAttribute(name, text); } return own; };
  const fade = (own, value) => { const text = String(Math.round(1000 * clamp01(value)) / 1000); if (own.style.opacity !== text) own.style.opacity = text; return own; };
  const path = (name, d, opacity, style) => { const own = fade(put(node(name, 'path'), { d }), opacity); if (own.dataset.look !== style) { own.dataset.look = style; own.style.cssText = `${style};opacity:${own.style.opacity}`; } };
  const text = (name, value, x, y, anchor, className, opacity, size, fill = '') => { const own = node(name, 'text', `tour-plot-label ${className}`.trim()); if (own.textContent !== value) own.textContent = value; if (own.style.fontSize !== size) own.style.fontSize = size; if (own.style.fill !== fill) own.style.fill = fill; return fade(put(own, { x, y, 'text-anchor': anchor }), opacity); };
  const box = (name, x, y, w, h, fill, opacity, r = 1.5) => { const own = fade(put(node(name, 'rect'), { x, y, width: Math.max(0, w), height: Math.max(0, h), rx: r }), opacity); if (own.dataset.fill !== fill) { own.dataset.fill = fill; own.style.fill = fill; } };
  const on = (camera, at) => { const { width, height } = context.layout(); point.copy(context.toWorld(spot(at))).project(camera); return [(point.x + 1) / 2 * width, (1 - point.y) / 2 * height]; };
  const INK = '#111316', BLUE = '#0072bd', line = (stroke, w) => `stroke:${stroke};stroke-width:${w}px;fill:none;stroke-linecap:round`, xy = ([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`;
  let report = null;
  function paintItem(item, beat, state, camera, pose) {
    const t = state.t - beat.start, [d0, d1] = item.draw.map((v) => v - beat.start), [o0, o1] = item.out.map((v) => v - beat.start), a = (state.still ? Number(t >= d0) : smooth((t - d0) / (d1 - d0))) * (1 - smooth((t - o0) / (o1 - o0)));
    if (!(a > 0)) return;
    const { width } = context.layout(), narrow = width < 600, c = pose.channels, show = new Set(item.show), big = narrow ? '15px' : '19px', small = narrow ? '13px' : '15px';
    report = { beat: beat.id, show: item.show, level: a };
    if (show.has('numbers')) { // each strip's number, near its end, riding on it
      const gap = c.gap, size = Math.abs(on(camera, [0, STRIP, TOP])[1] - on(camera, [0, 0, TOP])[1]), px = Math.min(17, Math.max(9.5, size * 0.72));
      for (let n = 0; n < STRIPS; n++) { const own = clamp01(c.order * 1.9 - 0.9 * (((n + 1) * 7) % STRIPS) / STRIPS), [x, y] = on(camera, [BLANK[0] + 15, STRIP_FROM - STRIP * (n + 0.5) + ((STRIPS - 1) / 2 - n) * gap, TOP]); text(`strip-${n}`, String(n + 1), x, y + px * 0.36, 'middle', 'tour-plot-title', a * smooth((own - 0.97) / 0.03), `${px.toFixed(1)}px`); }
    }
    if (show.has('halves')) { // the string's two halves, on a line beside the neck
      const side = 104, z = 24, twelve = fretAt(12), at = (x, y = side) => on(camera, [x, y, z]), nut = at(SCALE), mid = at(twelve), end = at(0), g = smooth((t - d0) / 0.9), h = smooth((t - d0 - 0.7) / 0.9), reach = [mix(mid[0], end[0], h), mix(mid[1], end[1], h)], got = [mix(nut[0], mid[0], g), mix(nut[1], mid[1], g)];
      const tick = (name, x, level) => path(name, `M${xy(at(x, side - 9))}L${xy(at(x, side + 9))}`, a * level, line(INK, 1.6));
      path('half-1', `M${xy(nut)}L${xy(got)}`, a, line(BLUE, 2.6)); if (h > 0) path('half-2', `M${xy(mid)}L${xy(reach)}`, a, line(BLUE, 2.6)); tick('half-nut', SCALE, 1); tick('half-mid', twelve, g); tick('half-end', 0, h);
      path('half-fret', `M${xy(at(twelve, side - 10))}L${xy(at(twelve, 28))}`, a * g, `${line(INK, 1.2)};stroke-dasharray:3 4`);
      const name = (key, x, level, size, under = false, dx = 0) => { const [px, py] = at(x); text(`half-${key}`, WORDS[key].text, narrow ? px - 13 : px + dx, narrow ? py + 5 : py + (under ? 20 : -10), narrow ? 'end' : 'middle', // (on a phone the guitar stands steeply: the words beside the line)
        size === big ? 'tour-plot-title' : '', a * level, size); };
      name('half', (SCALE + twelve) / 2, smooth((g - 0.6) / 0.4), big); name('other', twelve / 2, smooth((h - 0.6) / 0.4), big); name('twelfth', twelve, g, small, narrow); name('seat', 0, h, small, narrow, narrow ? 8 : 0);
      report.halves = { nut, mid, end };
    }
    if (show.has('swing')) { // how far the string swings: its envelope, a double arrow over each pickup, and the bars of what the chosen pickup hears
      const k = (c.only || 3) - 1, env = (s) => Array.from({ length: 61 }, (unused, i) => { const x = SCALE * i / 60; return on(camera, [x, stringY(k, x) + s * c.swing * widest(x), SADDLE_Z]); }), up = env(1), low = env(-1), chosen = 1 - smooth(c.lever); // the switch toward the neck (lever 1): the neck pickup, chosen 0; toward the bridge (lever 0): the bridge pickup, chosen 1
      path('swing-band', `M${up.map(xy).join('L')}L${low.reverse().map(xy).join('L')}Z`, a, 'fill:#0072bd;fill-opacity:.10;stroke:#0072bd;stroke-opacity:.45;stroke-width:1.1px');
      path('swing-string', `M${Array.from({ length: 61 }, (unused, i) => { const x = SCALE * i / 60; return xy(on(camera, [x, stringY(k, x) + c.swing * shapeAt(x, c.phase), SADDLE_Z])); }).join('L')}`, a, line(BLUE, narrow ? 1.6 : 2.2));
      for (const [key, name] of [['neck', 'warm'], ['bridge', 'bright']]) {
        const x = PICKUPS[key], y = stringY(k, x), r = c.swing * widest(x), p = on(camera, [x, y + r, SADDLE_Z]), q = on(camera, [x, y - r, SADDLE_Z]), lit = key === 'neck' ? 1 - chosen : chosen, l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], s = Math.min(narrow ? 6 : 9, l * 0.35);
        const head = (o, d) => `M${xy([o[0] + d * s * u[0] - s * 0.6 * u[1], o[1] + d * s * u[1] + s * 0.6 * u[0]])}L${xy(o)}L${xy([o[0] + d * s * u[0] + s * 0.6 * u[1], o[1] + d * s * u[1] - s * 0.6 * u[0]])}`;
        path(`swing-${key}`, `M${xy(p)}L${xy(q)}${head(p, 1)}${head(q, -1)}`, a * mix(0.4, 1, lit), line(lit > 0.5 ? '#e4580c' : INK, narrow ? 2.4 : 3.2));
        const [wx, wy] = on(camera, [x, 114, TOP]); text(`swing-${name}`, WORDS[name].text, wx, wy, 'middle', 'tour-plot-title', a * lit, narrow ? '18px' : '24px');
      }
      const [bx, by] = on(camera, narrow ? [330, 105, 0] : [330, 110, 0]), w = narrow ? 9 : 15, gapW = narrow ? 4 : 6, tall = narrow ? 44 : 74;
      for (let i = 0; i < TONES; i++) { const v = mix(HEARD.neck[i], HEARD.bridge[i], chosen); box(`tone-${i}`, bx + i * (w + gapW), by - tall * v, w, tall * v, BLUE, a); }
      path('tone-base', `M${(bx - 4).toFixed(1)} ${(by + 1).toFixed(1)}H${(bx + TONES * (w + gapW)).toFixed(1)}`, a, line(INK, 1.2));
      report.chosen = chosen;
    }
    if (show.has('ways')) {
      const name = (key, at, to) => { const p = on(camera, at), q = on(camera, to), out = q[0] < p[0]; path(`way-${key}`, `M${xy(p)}L${xy(q)}`, a, line(INK, 1.4)); text(`way-${key}-name`, WORDS[key].text, q[0] + (out ? -7 : 7), q[1] + 5, out ? 'end' : 'start', 'tour-plot-title', a, big); };
      name('slot', [104, -22, 5], [118, 78, 5]); const { from, to } = BORES.jack; name('jack', [from[0] + 6, mix(from[1], to[1], 0.62), 5], [from[0] + 74, from[1] - 14, 5]);
      // (one word for the inner ways, a line to two of them)
      const label = narrow ? [124, -74, 5] : [152, -66, 5]; name('holes', [70, wayY('neck', 70), 5], label); path('way-holes-2', `M${xy(on(camera, [137, wayY('middle', 137), 5]))}L${xy(on(camera, label))}`, a, line(INK, 1.4));
    }
  }
  return {
    paint(state, camera, pose) {
      used.clear(); report = null;
      const beat = state.free || state.ended ? null : context.beatAt(state.t);
      if (beat && pose) for (const item of liveOf(beat)) paintItem(item, beat, state, camera, pose);
      for (const [name, own] of nodes) { const value = used.has(name) ? '' : 'none'; if (own.style.display !== value) own.style.display = value; }
    },
    report: () => report, dispose() { layer.remove(); },
  };
}
export const withLive = (toolkit) => Object.freeze({
  strings: (beat) => [...toolkit.strings(beat), ...liveOf(beat).flatMap((item) => said(item).map((own) => ({ field: 'overlay:guitar', ...own })))],
  say: (beat) => [...toolkit.say(beat), ...liveOf(beat).flatMap((item) => said(item).map(({ text }) => text))],
  conflicts(timeline, helpers) {
    const found = toolkit.conflicts(timeline, helpers);
    for (const beat of timeline.beats) for (const item of liveOf(beat)) for (const window of [item.draw, item.out]) if (!(window[1] > window[0] && window[0] >= beat.start && window[1] <= beat.end + 1e-6)) found.push(`${beat.id}: a live picture's window is not inside the beat`);
    return found;
  },
  director(context) {
    const inner = toolkit.director(context), own = drawing(context);
    return { ...inner, paint(state, camera, pose) { inner.paint(state, camera, pose); own.paint(state, camera, pose); }, report: () => ({ ...inner.report(), live: own.report() }), dispose() { own.dispose(); inner.dispose(); } };
  },
});
