// The jacket tour's drawing tools (jacket-20261224): the shared ones (project-model-tour-toolkit-20261223.js) and two charts of its own.
//   kind: 'runs'   groups side by side, one a run; in each a measured dot and the model's two answers, which always come and go together
//   kind: 'curve'  readings joined by straight lines, drawn at a constant speed, the last figure beside the pen
//   kind: 'value'  one figure beside a point of the model that changes at given times: values: [[seconds, words], ...]
// The charts take the room of the toolkit's charts (camera.panel: 'chart') and its type; the marks are the page's own figures' marks.
// Everything drawn is a function of the tour's time alone.
import { toolkit, panelRoom, drawnAt, leftAt } from './project-model-tour-toolkit-20261223.js';

const CHARTS = new Set(['runs', 'curve']), KINDS = new Set([...CHARTS, 'value']), HEAD = 18;
export const MARKS = Object.freeze({ measured: '#111316', untuned: '#4b535b', tuned: '#245cab', line: '#245cab' });
const charts = (beat) => mine(beat).filter((item) => CHARTS.has(item.kind));
const words = (value) => (value && typeof value === 'object' ? value.text : value) || '', clamp01 = (u) => Math.min(1, Math.max(0, u)), mine = (beat) => (beat?.overlays || []).filter((item) => KINDS.has(item.kind));
const share = (window, local, still) => (still ? (local >= window[0] ? 1 : 0) : clamp01((local - window[0]) / (window[1] - window[0])));

// What of the 'runs' chart stands at a time: each run's measured dot as its power is set (item.steps), then the model without its offset for all of
// them (item.untuned: [from, to]), then with it (item.tuned). The model's marks come one after the other; none of the second kind stands alone.
export function runsAt(item, local, still = false) {
  const n = item.runs.length, each = (window, k) => { const u = share(window, local, still) * (n + 0.8) - k; return drawnAt([0, 1.8], u, false); };
  return item.runs.map((run, k) => ({ measured: drawnAt([item.steps[k], item.steps[k] + 0.35], local, still), untuned: each(item.untuned, k), tuned: each(item.tuned, k) }));
}
// How far the pen of a 'curve' has come: x, the reading it last passed, and the place on the straight line it is on.
export function penAt(item, local, still = false) {
  const { points } = item, last = points.length - 1, x = points[0][0] + (points[last][0] - points[0][0]) * share(item.pen, local, still);
  let k = 0; while (k < last && points[k + 1][0] <= x + 1e-9) k += 1;
  const u = k === last ? 0 : (x - points[k][0]) / (points[k + 1][0] - points[k][0]);
  return { x, passed: k, y: k === last ? points[last][1] : points[k][1] + (points[k + 1][1] - points[k][1]) * u, on: share(item.pen, local, still) > 0 || local >= item.pen[0] };
}

function strings(beat) {
  const found = toolkit.strings(beat);
  for (const item of mine(beat)) for (const [name, value] of [['x', item.x?.label], ['say', item.say], ...(item.notes || []).map((note, k) => [`note${k}`, note]), ['given', item.given?.label], ...(item.given?.values || []).map((value, k) => [`given${k}`, value]), ...(item.values || []).map(([, value], k) => [`value${k}`, value])]) if (value) found.push({ field: `overlay:${item.kind}:${name}`, ...value });
  return found;
}
const say = (beat) => [...toolkit.say(beat), ...mine(beat).filter((item) => item.say).map((item) => words(item.say))];
function conflicts(timeline, options = {}) {
  const found = toolkit.conflicts(timeline, options), moves = (options.cameraMoves?.(timeline) || []).concat((timeline.segments || []).map((segment) => [segment.t0, segment.t1]));
  for (const beat of timeline.beats) for (const item of charts(beat)) {
    const at = (t) => (t - beat.start).toFixed(2);
    if (beat.camera.panel !== 'chart') found.push(`${beat.id}: its ${item.kind} has no room (camera.panel: 'chart')`);
    if (!item.say) found.push(`${beat.id}: its ${item.kind} says nothing in the text step (say)`);
    if (!item.draw || !item.out) { found.push(`${beat.id}: its ${item.kind} would come or go in one frame`); continue; }
    for (const [from, to] of moves) if (Math.min(to, item.out[0]) - Math.max(from, item.draw[1]) > 1e-6) found.push(`${beat.id}: the camera moves (${at(from)} to ${at(to)} s) while its ${item.kind} is read`);
  }
  return found;
}

function director(context) {
  const base = toolkit.director(context), SVG = 'http://www.w3.org/2000/svg', nodes = new Map(), uses = context.timeline.beats.map(mine);
  const make = (name, className, parent) => { const node = document.createElementNS(SVG, name); if (className) node.setAttribute('class', className); parent.append(node); return node; };
  const layer = document.createElementNS(SVG, 'g'); layer.setAttribute('class', 'tour-jacket-charts'); context.before.parentNode.insertBefore(layer, context.before);
  const white = make('rect', '', layer); white.setAttribute('fill', '#fff'); white.style.display = 'none';
  let drawn = new Set(), painted = [];
  const set = (node, name, value) => { const text = typeof value === 'number' ? value.toFixed(1) : value; if (node.getAttribute(name) !== text) node.setAttribute(name, text); };
  const fade = (node, value) => { const text = String(Math.round(1000 * clamp01(value)) / 1000); if (node.style.opacity !== text) node.style.opacity = text; };
  const show = (node, on) => { const value = on ? '' : 'none'; if (node.style.display !== value) node.style.display = value; };
  const wide = new Map(), measure = (node) => { const key = `${node.className.baseVal}|${node.textContent}`; if (!wide.has(key)) { const w = node.getComputedTextLength?.() || 0; if (!w) return node.textContent.length * 6.6; if (!document.fonts || document.fonts.status === 'loaded') wide.set(key, w); return w; } return wide.get(key); };

  function pen(key) {
    let own = nodes.get(key);
    if (!own) nodes.set(key, own = { group: make('g', '', layer), named: new Map() });
    drawn.add(key); show(own.group, true);
    const node = (name, tag, className) => { let made = own.named.get(name); if (!made) own.named.set(name, made = make(tag, className, own.group)); return made; };
    return {
      group: own.group,
      text(name, value, x, y, { anchor = 'start', look = '', opacity = 1 } = {}) { const made = node(name, 'text', `tour-plot-label ${look}`.trim()); if (made.textContent !== value) made.textContent = value; set(made, 'x', x); set(made, 'y', y); set(made, 'text-anchor', anchor); fade(made, opacity); return made; },
      // (in two lines where one is wider than its room)
      stacked(name, value, x, y, two, options) {
        const parts = value.split(' '), first = parts.slice(0, -2).join(' '), last = parts.slice(-2).join(' ');
        this.text(name, two && first ? first : value, x, y, options); this.text(`${name}, below`, two && first ? last : '', x, y + 14, { ...options, opacity: two && first ? options.opacity : 0 });
      },
      line(name, d, look, opacity = 1, style = '') { const made = node(name, 'path', look); set(made, 'd', d); if (style && made.dataset.look !== style) { made.dataset.look = style; made.style.cssText = style; } fade(made, opacity); return made; },
      // (the page's own marks: a full dot, an open ring, a diamond)
      mark(name, kind, x, y, size, opacity = 1) {
        const d = kind === 'tuned' ? `M${x.toFixed(1)} ${(y - 5.6 * size).toFixed(2)}l${(5.6 * size).toFixed(2)} ${(5.6 * size).toFixed(2)}l${(-5.6 * size).toFixed(2)} ${(5.6 * size).toFixed(2)}l${(-5.6 * size).toFixed(2)} ${(-5.6 * size).toFixed(2)}Z` : (() => { const r = (kind === 'untuned' ? 4 : kind === 'reading' ? 3.6 : 4.6) * size; return `M${(x - r).toFixed(2)} ${y.toFixed(1)}a${r.toFixed(2)} ${r.toFixed(2)} 0 1 0 ${(2 * r).toFixed(2)} 0a${r.toFixed(2)} ${r.toFixed(2)} 0 1 0 ${(-2 * r).toFixed(2)} 0Z`; })();
        const look = kind === 'untuned' ? `fill:#fff;stroke:${MARKS.untuned};stroke-width:1.8px` : `fill:${kind === 'measured' ? MARKS.measured : kind === 'tuned' ? MARKS.tuned : MARKS.line};stroke:#fff;stroke-width:1.4px;paint-order:stroke`;
        const made = node(name, 'path', ''); set(made, 'd', size > 0.01 ? d : ''); if (made.dataset.look !== look) { made.dataset.look = look; made.style.cssText = look; } fade(made, opacity); return made;
      },
    };
  }
  // The frame both charts share: the title with the unit, further rows over the plot, the axes. Returns the plot's box and scales.
  function frame(p, item, panel, a, rows, foot) {
    const { y: Y } = item, top = panel.y + Math.max(0, (panel.h - (HEAD + panel.w * (item.tall || 0.74))) / 2), bottom = Math.min(panel.y + panel.h, top + HEAD + panel.w * (item.tall || 0.74));
    p.text('title', words(item.label), panel.x, top + 12, { look: 'tour-plot-title', opacity: a });
    const left = Math.max(...Y.ticks.map((v) => String(v).length)) * 6.6 + 6, box = { x: panel.x + left, y: top + 12 + rows + 16, w: panel.w - left - 6, h: 0 }; box.h = bottom - foot - box.y;
    const py = (v) => box.y + box.h - (v - Y.from) / (Y.to - Y.from) * box.h;
    p.line('grid', Y.ticks.filter((v) => v > Y.from).map((v) => `M${box.x.toFixed(1)} ${py(v).toFixed(1)}h${(box.w * a).toFixed(1)}`).join(''), 'tour-plot-grid');
    p.line('axis', `M${box.x.toFixed(1)} ${(box.y + box.h).toFixed(1)}h${(box.w * a).toFixed(1)}`, 'tour-plot-axis');
    for (const v of Y.ticks) p.text(`y${v}`, String(v), box.x - 6, py(v) + 4, { anchor: 'end', look: 'tour-plot-tick', opacity: a });
    return { box, py, top, bottom };
  }
  function paintRuns(p, item, panel, a, local, still, narrow) {
    // The legend in one row, or two where the panel is too narrow for it.
    const names = [['measured', item.labels.measured], ['untuned', item.labels.untuned], ['tuned', item.labels.tuned]], made = names.map(([name, label]) => p.text(`legend-${name}`, words(label), 0, -40, { opacity: 0 })), widths = made.map(measure);
    const gap = 12, whole = widths.reduce((sum, w) => sum + w + 14, 0) + 2 * gap, split = whole > panel.w, state = runsAt(item, local, still);
    // (a group's name and its note stand in two lines where their room is less than they need: "about" over "242 W")
    // (where two notes side by side would run together, and on a phone, a row of their figures stands in their place, as in the page's own narrow figure)
    const room = (panel.w - 30) / item.runs.length, two = room < 78, notes = item.notes && !narrow && room >= 86, given = !notes && item.given, twice = room < 128;
    const { box, py, top, bottom } = frame(p, item, panel, a, split ? 38 : 20, 20 + (two ? 14 : 0) + (notes ? twice ? 28 : 14 : given ? 17 : 0));
    let x = panel.x + 5, y = top + 31;
    names.forEach(([name], k) => {
      if (split && k === 1) { x = panel.x + 5; y += 18; }
      const on = name === 'measured' ? a : a * clamp01(Math.max(...state.map((run) => run[name])) * 1.5);
      p.mark(`legend-mark-${name}`, name, x, y - 4, 1, on); set(made[k], 'x', x + 9); set(made[k], 'y', y); fade(made[k], on); x += widths[k] + 14 + gap;
    });
    const slot = box.w / item.runs.length, apart = Math.min(38, slot * 0.29), marks = [];
    if (given) p.text('given', words(given.label), panel.x, box.y + box.h + (two ? 46 : 32), { look: 'tour-plot-tick', opacity: a * clamp01(2 * Math.max(...state.map((run) => run.untuned))) });
    item.runs.forEach((run, k) => {
      const centre = box.x + slot * (k + 0.5), { measured } = state[k];
      p.stacked(`run${k}`, words(item.ticks[k]), centre, box.y + box.h + 15, two, { anchor: 'middle', opacity: a * (0.35 + 0.65 * measured) });
      if (notes && item.notes[k]) p.stacked(`note${k}`, words(item.notes[k]), centre, box.y + box.h + (two ? 44 : 30), twice, { anchor: 'middle', look: 'tour-plot-tick', opacity: a * clamp01(2 * state[k].untuned) });
      if (given && given.values[k]) p.text(`given${k}`, words(given.values[k]), centre, box.y + box.h + (two ? 46 : 32), { anchor: 'middle', look: 'tour-plot-tick', opacity: a * clamp01(2 * state[k].untuned) });
      ['measured', 'untuned', 'tuned'].forEach((name, j) => {
        const u = state[k][name], mx = centre + (j - 1) * apart, my = py(run[name]);
        p.mark(`mark-${name}${k}`, name, mx, my, u, u > 0 ? 1 : 0);
        if (apart > 27) p.text(`figure-${name}${k}`, String(run[name]), mx, my - 10, { anchor: 'middle', opacity: clamp01(2 * u - 1) });
        marks.push({ run: k, name, x: mx, y: my, shown: u });
      });
    });
    return { plot: box, marks, bottom };
  }
  function paintCurve(p, item, panel, a, local, still) {
    const { box, py } = frame(p, item, panel, a, 0, 36), { x: X, points } = item, px = (v) => box.x + 6 + (v - X.from) / (X.to - X.from) * (box.w - 12), at = penAt(item, local, still), digits = (v) => v.toFixed(1);
    for (const v of X.ticks) p.text(`x${v}`, String(v), px(v), box.y + box.h + 15, { anchor: 'middle', look: 'tour-plot-tick', opacity: a });
    p.line('x-ticks', X.ticks.map((v) => `M${px(v).toFixed(1)} ${(box.y + box.h).toFixed(1)}v4`).join(''), 'tour-plot-axis', a);
    p.text('x-label', words(X.label), box.x + box.w, box.y + box.h + 31, { anchor: 'end', opacity: a });
    const passed = at.on ? points.slice(0, at.passed + 1) : [], line = [...passed, ...(at.on ? [[at.x, at.y]] : [])];
    p.line('curve', line.length > 1 ? `M${line.map(([vx, vy]) => `${px(vx).toFixed(1)} ${py(vy).toFixed(1)}`).join('L')}` : '', '', 1, `fill:none;stroke:${MARKS.line};stroke-width:2px;stroke-linejoin:round;stroke-linecap:round`);
    points.forEach(([vx, vy], k) => { const u = k <= at.passed && at.on ? drawnAt([0, 0.18], (at.x - vx) + (k === points.length - 1 || still ? 1 : 0)) : 0; p.mark(`dot${k}`, 'reading', px(vx), py(vy), 0.5 + 0.5 * u, u > 0 || (k <= at.passed && at.on) ? 1 : 0); });
    // The first figure stays; the last one passed stands over the pen, clear of the line on its falling side.
    const [, first] = points[0], [, last] = points[at.passed], far = at.passed > 0, end = at.x >= points[points.length - 1][0] - 1e-9;
    p.text('first', digits(first), px(points[0][0]) + 9, py(first) + 1, { look: 'tour-plot-title', opacity: at.on ? 1 : 0 });
    p.text('last', digits(last), end ? px(at.x) + 4 : px(at.x) + 3, Math.min(py(at.y), py(last)) - 11, { anchor: end ? 'end' : at.x > 0.9 * X.to ? 'middle' : 'start', look: 'tour-plot-title', opacity: far ? 1 : 0 });
    return { plot: box, pen: { x: px(at.x), y: py(at.y), passed: at.passed, reading: last }, dots: points.map(([vx, vy]) => [px(vx), py(vy)]) };
  }
  // A figure on the stage: which of its values stands at the time; where it hangs, px from the point's place in the picture.
  const spot = new context.THREE.Vector3();
  function paintValue(key, item, beat, t, still, camera, pose) {
    const local = t - beat.start, shown = drawnAt(item.draw.map((v) => v - beat.start), local, still) * leftAt(item.out.map((v) => v - beat.start), local), source = context.aimPoint(item.at, pose);
    if (!(shown > 0) || !source) return;
    const { width, height } = context.layout(); spot.copy(context.toWorld(source)).project(camera);
    const [, value] = item.values.filter(([from]) => local >= from - 1e-9).at(-1) || item.values[0], x = (spot.x + 1) / 2 * width + item.offset[0], y = (1 - spot.y) / 2 * height + item.offset[1], p = pen(key);
    fade(p.group, shown); const made = p.text('value', words(value), x, y, { anchor: item.anchor || 'middle', look: 'tour-value' }); made.style.fontSize = '14px'; made.style.fontWeight = '600'; made.style.fill = '#111316'; made.style.strokeWidth = '4px';
    painted.push({ kind: 'value', text: words(value), x, y, shown });
  }
  // The room is the toolkit's: a chart of the same share and height.
  const room = (beat, zone, width, height) => { const [item] = charts(beat); return item ? panelRoom({ camera: { panel: 'chart' }, overlays: [{ ...item, kind: 'chart' }] }, { zone, width, height }) : base.room(beat, zone, width, height); };
  function paint(state, camera, pose) {
    base.paint(state, camera, pose);
    drawn = new Set(); painted = [];
    const { beat, t, still } = moment(state), narrow = context.narrow(); let blank = 0;
    if (beat) for (const [k, given] of uses[beat.index].entries()) {
      const item = narrow && given.phone && given.phone !== true ? { ...given, ...given.phone } : given;
      if (item.kind === 'value') { if (!narrow || given.phone !== false) paintValue(`${beat.index}:${k}`, item, beat, t, still, camera, pose); continue; }
      const panel = context.panelOf(beat), local = t - beat.start, left = leftAt(item.out && item.out.map((v) => v - beat.start), local), f = drawnAt(item.draw && item.draw.map((v) => v - beat.start), local, still);
      if (!panel || !(f > 0) || !(left > 0)) continue;
      if (panel.whole) blank = Math.min(clamp01(f * 3), clamp01(left * 3));
      const p = pen(`${beat.index}:${k}`); fade(p.group, left);
      const own = item.kind === 'runs' ? paintRuns(p, item, panel, f, local, still, narrow) : paintCurve(p, item, panel, f, local, still);
      painted.push({ kind: item.kind, f, left, panel, ...own });
    }
    show(white, blank > 0); fade(white, blank); if (blank > 0) { const { width, height } = context.layout(); set(white, 'width', width); set(white, 'height', height); }
    for (const [key, own] of nodes) if (!drawn.has(key)) show(own.group, false);
  }
  const moment = (state) => ({ t: state.t, beat: state.free || state.ended ? null : context.beatAt(state.t), still: Boolean(state.still) });
  return { ...base, room, paint, report: () => ({ ...base.report(), charts: painted }), dispose() { base.dispose(); layer.remove(); nodes.clear(); } };
}

export const tools = Object.freeze({ strings, say, conflicts, director });
