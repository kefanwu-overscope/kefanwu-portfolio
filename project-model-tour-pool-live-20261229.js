// Pool Sniper's live pictures (2026-12-29), drawn over the model and moving with it: both wheels' turns, the pull with its force and stored energy,
// what the hook does, the two shots, the diameter on the lathe. An overlay of kind 'pool' says which of them a beat shows; every one is a
// function of the tour's time. withLive(toolkit) adds them to the tour's further tools, as the line follower's are.
import { BALL_AT, PINION, REST, STROKE, turnOf, UNIT as U } from './pool-frame-20261229.js';
import { latheAt, LATHE, radiusAt } from './project-model-tour-pool-making-20261229.js';

const clamp01 = (v) => Math.min(1, Math.max(0, v)), mix = (a, b, u) => a + (b - a) * u, smooth = (v) => { const u = clamp01(v); return u * u * (3 - 2 * u); };
const word = (text, source = null) => Object.freeze({ text, source });
export const ROLL = 470; // mm the ball goes after a full pull in the picture; a shorter pull by the square of it (an ideal spring)
export const WORDS = Object.freeze({
  motor: word('Motor'), wheel: word('Pinion'), one: word('1 turn'), half: word('½ turn'), tensioner: word('Tensioner'), pull: word('Pull'), force: word('Force'), energy: word('Stored energy'), ideal: word('Idealized'),
  hook: word('Hook'), bar: word('Cue bar'), trigger: word('Trigger'), short: word('Half pull'), long: word('Full pull'), thick: word('Thicker at the free end'), even: word('One diameter'),
  phases: Object.freeze([word('The hook holds the cue'), word('The trigger lifts the hook'), word('The tubing fires the cue'), word('The motor runs the rack forward'), word('The hook catches the cue again')]),
});
const SAYS = { turns: ['motor', 'wheel', 'one', 'half'], tension: ['tensioner'], pull: ['pull', 'force', 'energy', 'ideal'], names: ['hook', 'bar', 'trigger'], phase: [], shots: ['short', 'long'], gauge: ['thick', 'even'] };
export const pool = (show, draw, out) => ({ kind: 'pool', show, draw, out });
const liveOf = (beat) => (beat.overlays || []).filter(({ kind }) => kind === 'pool');
const said = (item) => item.show.flatMap((name) => (name === 'phase' ? WORDS.phases : SAYS[name].map((key) => WORDS[key])));

function drawing(context) {
  const { THREE, before } = context, SVG = 'http://www.w3.org/2000/svg', point = new THREE.Vector3(), nodes = new Map(), used = new Set(), layer = document.createElementNS(SVG, 'g');
  layer.setAttribute('class', 'tour-live'); before.parentNode.insertBefore(layer, before);
  const node = (name, tag, className = '') => { let own = nodes.get(name); if (!own) { own = document.createElementNS(SVG, tag); if (className) own.setAttribute('class', className); own.dataset.live = name; layer.append(own); nodes.set(name, own); } used.add(name); return own; };
  const put = (own, values) => { for (const [name, value] of Object.entries(values)) { const text = typeof value === 'number' ? value.toFixed(1) : value; if (own.getAttribute(name) !== text) own.setAttribute(name, text); } return own; };
  const fade = (own, value) => { const text = String(Math.round(1000 * clamp01(value)) / 1000); if (own.style.opacity !== text) own.style.opacity = text; return own; };
  const path = (name, d, style, opacity) => { const own = fade(put(node(name, 'path'), { d }), opacity); if (own.dataset.look !== style) { own.dataset.look = style; own.style.cssText = `${style};opacity:${own.style.opacity}`; } return own; };
  const HALO = 'paint-order:stroke;stroke:#fff;stroke-width:4px;stroke-linejoin:round';
  const text = (name, value, [x, y], anchor, opacity, { size = 13, title = false, colour = '#111316' } = {}) => { const own = node(name, 'text', `tour-plot-label${title ? ' tour-plot-title' : ''}`), look = `fill:${colour};${HALO};font-size:${size}px`; if (own.textContent !== value) own.textContent = value; put(own, { x, y, 'text-anchor': anchor }); if (own.dataset.look !== look) { own.dataset.look = look; own.style.cssText = look; } return fade(own, opacity); };
  const project = (camera, at) => { const { width, height } = context.layout(); point.copy(context.toWorld(at)).project(camera); return [(point.x + 1) / 2 * width, (1 - point.y) / 2 * height]; };
  const BLUE = '#0072bd', INK = '#111316', GREY = '#8a949d', ORANGE = '#d9480f', xy = ([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`, line = (colour, wide, more = '') => `stroke:${colour};stroke-width:${wide}px;fill:none;stroke-linecap:round;stroke-linejoin:round;${more}`;
  let report = null;
  function paintItem(item, beat, state, camera, pose) {
    const t = state.t - beat.start, [d0, d1] = item.draw.map((v) => v - beat.start), [o0, o1] = item.out.map((v) => v - beat.start), a = (state.still ? Number(t >= d0) : smooth((t - d0) / (d1 - d0))) * (1 - smooth((t - o0) / (o1 - o0)));
    if (!(a > 0)) return;
    const { width, height } = context.layout(), narrow = width < 600, c = pose.channels, m = pose.state, at = (name) => project(camera, context.aimPoint(name, pose)), mm = (x, y, z) => project(camera, [x * U, y * U, z * U]), show = new Set(item.show), big = narrow ? 14 : 17, small = narrow ? 12 : 13.5;
    const p = clamp01((m.cue - REST.cue) / STROKE); report = { beat: beat.id, show: item.show, level: a, pull: p, phase: c.phase };
    if (show.has('turns')) {
      // (how far each has turned since the pull began: an arc round each wheel, one turn against half a turn)
      const by = turnOf(REST.rack) - turnOf(m.rack), done = smooth((by - Math.PI + 0.05) / 0.05);
      for (const [name, centre, radius, angle, colour, value] of [['motor', [210.35, 63.75], 27, 2 * by, ORANGE, WORDS.one], ['wheel', [PINION.x, PINION.z], 44, by, BLUE, WORDS.half]]) {
        const n = 48, spot = (u) => { const q = Math.PI / 2 + angle * u; return mm(centre[0] + radius * Math.cos(q), -8, centre[1] + radius * Math.sin(q)); };
        if (angle > 0.02) { const d = `M${Array.from({ length: n + 1 }, (unused, i) => xy(spot(i / n))).join('L')}`; path(`${name}-under`, d, line('#fff', narrow ? 6 : 8), a * 0.9); path(`${name}-arc`, d, line(colour, narrow ? 3.4 : 4.6), a); }
        const [x, y] = mm(centre[0] + (name === 'motor' ? 6 : -8), -8, centre[1] + radius + (narrow ? 12 : 9)); text(`${name}-name`, WORDS[name].text, [x, y - big * 1.25], 'middle', a, { size: small }); text(`${name}-value`, value.text, [x, y], 'middle', a * done, { size: big + 3, title: true, colour });
      }
 report.turned = by;
    }
    if (show.has('tension')) { const [x, y] = at('idler'), dx = narrow ? 26 : 44, dy = narrow ? 40 : 58; path('tension-lead', `M${xy([x, y])}l${dx} ${-dy}`, line(INK, 1.3), a); text('tension-name', WORDS.tensioner.text, [x + dx, y - dy - 6], 'middle', a, { size: big, title: true }); }
    if (show.has('pull') || show.has('shots')) {
      // Force over pull for an ideal spring: a straight line; what lies under it is the energy. It grows with the pull and empties with the shot.
      const o = at('chart'), e = at('chart_end'), h = at('chart_top'), X = (u) => o[0] + (e[0] - o[0]) * u, Y = (v) => o[1] + (h[1] - o[1]) * v, wedge = (u) => `M${xy([X(0), Y(0)])}L${xy([X(u), Y(0)])}L${xy([X(u), Y(u)])}Z`;
      path('axes', `M${xy([X(0), Y(1.12)])}L${xy([X(0), Y(0)])}L${xy([X(1.08), Y(0)])}`, line('#30383f', 1.4), a);
      path('spring', `M${xy([X(0), Y(0)])}L${xy([X(1), Y(1)])}`, line(GREY, 1.4, 'stroke-dasharray:4 4'), a);
      if (p > 0.004) { path('wedge', wedge(p), `fill:${BLUE};fill-opacity:.28;stroke:none`, a); path('force', `M${xy([X(0), Y(0)])}L${xy([X(p), Y(p)])}L${xy([X(p), Y(0)])}`, line(BLUE, 2.4), a); }
      if (show.has('shots') && c.ghost > 0 && c.full > 0) path('ghost-full', wedge(1), `fill:${BLUE};fill-opacity:.2;stroke:${BLUE};stroke-width:2px;stroke-linejoin:round`, a);
      if (c.ghost > 0) path('ghost', wedge(c.ghost), `fill:${ORANGE};fill-opacity:.3;stroke:${ORANGE};stroke-width:2px;stroke-linejoin:round`, a);
      text('pull-name', WORDS.pull.text, [X(1.08), Y(0) + small + 5], 'end', a, { size: small }); text('force-name', WORDS.force.text, [X(0), Y(1.12) - 8], 'middle', a, { size: small }); text('ideal-name', WORDS.ideal.text, [X(0), Y(0) + small + 5], 'start', a * 0.85, { size: 12, colour: '#5c6670' });
      if (show.has('pull')) text('energy-name', WORDS.energy.text, [X(0.98), Y(0) - (narrow ? 8 : 12)], 'end', a * smooth((p - 0.72) / 0.12), { size: small, title: true, colour: BLUE });
    }
    if (show.has('names')) for (const [name, dx, dy, anchor] of [['hook', -34, -70, 'end'], ['bar', -30, 62, 'end'], ['trigger', 46, -58, 'start']]) { const k = narrow ? 0.62 : 1, [x, y] = at(name); path(`${name}-lead`, `M${xy([x, y])}l${(dx * k).toFixed(1)} ${(dy * k).toFixed(1)}`, line(INK, 1.3), a); path(`${name}-dot`, `M${xy([x - 2.4, y])}a2.4 2.4 0 1 0 4.8 0a2.4 2.4 0 1 0 -4.8 0`, `fill:${INK};stroke:#fff;stroke-width:1px`, a); text(`${name}-name`, WORDS[name].text, [x + dx * k + (anchor === 'end' ? -4 : 4), y + dy * k + (dy > 0 ? 12 : -3)], anchor, a, { size: big, title: true }); }
    if (show.has('phase') && c.phase > 0) { const now = Math.round(c.phase), [x0] = mm(-110, -10, 0), [x1] = mm(110, -10, 0), y = mm(0, -30, -8)[1] + (narrow ? 26 : 34); text('phase', WORDS.phases[now - 1].text, [clampTo((x0 + x1) / 2, 12, width - 12), Math.min(height - 12, y)], 'middle', a, { size: narrow ? 16 : 20, title: true, colour: now === 3 ? ORANGE : INK }); }
    if (show.has('shots')) for (const [key, pull, on, colour] of [['short', c.ghost, c.ghost > 0, ORANGE], ['long', 1, c.ghost > 0 && c.ball - 1 > ROLL * 0.97, BLUE]]) if (on) { const x = BALL_AT - ROLL * pull * pull, own = mm(x, 0, 0), y = own[1] + (narrow ? 26 : 34), [r] = mm(x + 28, 0, 0); if (key === 'short') path('short-ring', `M${xy([own[0] - (r - own[0]), own[1]])}a${(r - own[0]).toFixed(1)} ${((r - own[0]) * 0.4).toFixed(1)} 0 1 0 ${(2 * (r - own[0])).toFixed(1)} 0a${(r - own[0]).toFixed(1)} ${((r - own[0]) * 0.4).toFixed(1)} 0 1 0 ${(-2 * (r - own[0])).toFixed(1)} 0`, line(colour, 2.2), a); text(`${key}-name`, WORDS[key].text, [own[0], y], 'middle', a, { size: big, title: true, colour }); }
    if (show.has('gauge') && c.turn >= 1) {
      // The first cut's diameter at the chuck, drawn along the bar: at the free end the bar is thicker than that. The second cut brings it to one diameter.
      const even = c.turn >= 2, r = radiusAt(c.turn >= 2 ? 2 : 1, 27), side = (s, x, q) => project(camera, latheAt(x, 0, s * q)), level = a * (c.turn > 1.001 && c.turn < 2 ? 0.35 : 1), colour = even ? BLUE : ORANGE;
      for (const s of [-1, 1]) { path(`guide-${s}`, `M${xy(side(s, 27, r + 0.25))}L${xy(side(s, LATHE.long + 10, r + 0.25))}`, line(even ? BLUE : '#30383f', 1.6, 'stroke-dasharray:6 5'), level); for (const [k, x] of [[0, 34], [1, LATHE.long - 5]]) { const q = radiusAt(even ? 2 : 1, x), own = side(s, x, q + 0.3); path(`jaw-${s}-${k}`, `M${xy([own[0] - 7, own[1]])}h14M${xy(own)}v${s > 0 ? -22 : 22}`, line(k || even ? colour : '#30383f', 2.4), level); } }
      const [x, y] = side(1, LATHE.long - 5, 6); text('gauge-name', (even ? WORDS.even : WORDS.thick).text, [x, y - 34], narrow ? 'end' : 'middle', a * (even || c.turn <= 1.001 ? 1 : 0), { size: big, title: true, colour });
    }

  }
  const clampTo = (v, low, high) => Math.min(high, Math.max(low, v));
  return {
    paint(state, camera, pose) {
      used.clear(); report = null; const beat = state.free || state.ended ? null : context.beatAt(state.t);
      if (beat && pose) for (const item of liveOf(beat)) paintItem(item, beat, state, camera, pose);
      for (const [name, own] of nodes) { const value = used.has(name) ? '' : 'none'; if (own.style.display !== value) own.style.display = value; }
    },
    report: () => report, dispose() { layer.remove(); },
  };
}
export const withLive = (toolkit) => Object.freeze({
  strings: (beat) => [...toolkit.strings(beat), ...liveOf(beat).flatMap((item) => said(item).map((own) => ({ field: 'overlay:pool', ...own })))],
  say: (beat) => [...toolkit.say(beat), ...liveOf(beat).flatMap((item) => said(item).map(({ text }) => text))],
  conflicts(timeline, helpers) {
    const found = toolkit.conflicts(timeline, helpers);
    for (const beat of timeline.beats) for (const item of liveOf(beat)) for (const window of [item.draw, item.out]) if (!(window[1] > window[0] && window[0] >= beat.start && window[1] <= beat.end + 1e-6)) found.push(`${beat.id}: a live picture's window is not inside the beat`);
    return found;
  },
  director(context) {
    const inner = toolkit.director(context), live = drawing(context);
    return { ...inner, paint(state, camera, pose) { inner.paint(state, camera, pose); live.paint(state, camera, pose); }, report: () => ({ ...inner.report(), live: live.report() }), dispose() { live.dispose(); inner.dispose(); } };
  },
});
