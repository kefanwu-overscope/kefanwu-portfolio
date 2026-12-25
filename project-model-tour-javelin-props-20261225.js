// The propeller step of the Javelin's tour (owner's notes of 2026-12-24): some of the ten propellers of the owner's screening side by side at one
// scale, each with its size, its calculated pitch speed against the 300 km/h goal and its tip Mach at 300 km/h against the 0.80 limit.
//
// Diameters, pitches, speeds and Mach numbers are the screening's own table. The blade is schematic: the shape of the tour's own propeller
// (tools/javelin-20261223/parts.mjs), scaled to the diameter and twisted to the pitch; no such propeller was measured. No row is named as bought,
// fitted, flown or chosen. tools/model-tour/README.md, "The Javelin's tour", says which rows are shown and why.
import { toolkit, drawnAt, leftAt } from './project-model-tour-toolkit-20261223.js';

const DEG = Math.PI / 180, INCH = 25.4, mix = (a, b, k) => a + (b - a) * k, clamp01 = (v) => Math.min(1, Math.max(0, v)), smooth = (k) => { k = clamp01(k); return k * k * (3 - 2 * k); };

// ---- the screening ----
// Its ten rows: diameter and pitch (in), pitch speed (km/h, 10% slip assumed), helical tip Mach at a forward speed of 300 km/h, and whether the
// script's estimated motor speed is within that propeller's own RPM limit. 8S assumed, which is not how the aircraft is built.
export const SCREENED = Object.freeze([
  [5, 5, 254.6, 0.760, false], [5.2, 6, 305.6, 0.787, false], [5.25, 6.25, 318.3, 0.794, false], [5.25, 6.25, 318.3, 0.794, true], [5.5, 6.5, 331.0, 0.828, false],
  [5.5, 6.5, 331.0, 0.828, true], [6, 5, 254.6, 0.897, true], [6, 6, 305.6, 0.897, false], [6.5, 6, 305.6, 0.967, false], [6.5, 6.5, 331.0, 0.967, false]].map(Object.freeze));
export const GOAL_SPEED = 300, MACH_LIMIT = 0.8;
export const NARROW = typeof matchMedia === 'function' && matchMedia('(max-width: 599px)').matches; // (a phone held upright has room for three; read once, as the tour's own)
const size = (d, p) => SCREENED.filter(([a, b]) => a === d && b === p).at(-1);
export const shownOn = (narrow) => (narrow ? [size(5, 5), size(5.25, 6.25), size(6.5, 6.5)] : [size(5, 5), size(5.25, 6.25), size(5.5, 6.5), size(6, 6), size(6.5, 6.5)]);
export const SHOWN = Object.freeze(shownOn(NARROW));
export const fails = ([, , speed, mach]) => (speed < GOAL_SPEED ? 'speed' : mach > MACH_LIMIT ? 'mach' : null);

// ---- one propeller, mm: x back, y aside, z out along its blade; its hub's middle at the origin ----
// The blade's edges as measured for the tour's 5 in propeller: distance out; the leading edge: ahead, aside; the trailing edge: ahead, aside; thickness.
const EDGES = [[2.6, 4.2, 2.6, 0.6, -2.6, 4.4], [5, 5.9, 3.6, 0.45, -2.5, 4.2], [7.5, 8, 4.5, 0.4, -2.3, 3.7], [10, 9.6, 5.1, 0.4, -2.2, 3.2], [12.5, 10.1, 5.45, 0.5, -2.25, 2.75], [15, 9.85, 5.6, 0.7, -2.45, 2.35],
  [18, 9.25, 5.6, 1, -2.7, 2], [22, 8.45, 5.5, 1.3, -3, 1.7], [27, 7.45, 5.28, 1.45, -3.35, 1.48], [33, 6.4, 5.08, 1.4, -3.45, 1.3], [39, 5.4, 4.8, 1.3, -3.22, 1.14], [45, 4.5, 4.5, 1.2, -2.8, 1], [51, 3.65, 4.12, 1.1, -2.27, 0.86], [57, 2.8, 3.75, 1.02, -1.6, 0.72], [60, 2.45, 3.55, 1, -1.2, 0.66], [63.5, 2.05, 3.3, 0.95, -0.7, 0.6]];
const HUB = { radius: 6.2, long: 6, bore: 2.65 }, OWN = { radius: 63.5, pitch: 127 };
const STATIONS = [3, 3.4, 4, 4.8, 5.6, 6.4, 7.2, 8, 9, 10, 11.2, 12.5, 14, 15.6, 17.4, 19.5, 22, 25, 28.5, 32.5, 37, 41.5, 46, 50.5, 54.5, 57.5, 59.6, 60.8, 61.6, 62.2, 62.7, 63.1, 63.35, OWN.radius];
const edgeAt = (r) => { // a smooth curve through the listed stations
  let i = 0; while (i < EDGES.length - 2 && r > EDGES[i + 1][0]) i++;
  const slope = (j, k) => { const p = EDGES[Math.max(0, j - 1)], q = EDGES[Math.min(EDGES.length - 1, j + 1)]; return (q[k] - p[k]) / (q[0] - p[0]); }, a = EDGES[i], b = EDGES[i + 1], w = b[0] - a[0], u = (r - a[0]) / w, v = u * u * (3 - 2 * u);
  return [1, 2, 3, 4, 5].map((k) => a[k] * (1 - v) + b[k] * v + w * u * (1 - u) * ((1 - u) * slope(i, k) - u * slope(i + 1, k)));
};
// The angle the blade is turned by, `r` mm out on the tour's own propeller: from its helix to that of the asked diameter and pitch.
export const twistAt = (r, diameter, pitch) => { const s = diameter * INCH / 2 / OWN.radius; return Math.atan(pitch * INCH / (2 * Math.PI * r * s)) - Math.atan(OWN.pitch / (2 * Math.PI * r)); };
export function propellerMesh(diameter, pitch) {
  const N = 15, FROM = 3.6, WIDE = 6.17, s = diameter * INCH / 2 / OWN.radius, p = [], t = [];
  const hubWide = (r) => (r < FROM ? Math.sqrt(WIDE * WIDE - r * r) : Math.max(3.3, Math.sqrt(WIDE * WIDE - FROM * FROM) - FROM / Math.sqrt(WIDE * WIDE - FROM * FROM) * (r - FROM)));
  const root = (r, i, top) => { const a = (45 + (top ? -180 : 180) * i / N) * DEG, soft = (v) => Math.sign(v) * Math.abs(v) ** 0.34; return [HUB.long / 2 + (HUB.long / 2 - 0.22) * soft(Math.cos(a)), hubWide(r) * soft(Math.sin(a))]; };
  const ringOf = (r) => {
    const [la, ls, ta, ts, full] = edgeAt(r), cut = r > 59.6 ? 1 - 0.84 * (1 - Math.sqrt(Math.max(0, 1 - ((r - 59.6) / (OWN.radius - 59.6)) ** 2.2))) : 1, thick = full * (r > 62 ? mix(1, 0.45, (r - 62) / (OWN.radius - 62)) : 1), oval = 1 - smooth((r - 5) / 15), own = smooth((r - FROM) / 9.4);
    const from = [mix(ta, la, cut), mix(ts, ls, cut)], d = [ta - from[0], ts - from[1]], c = Math.hypot(...d), up = [-d[1] / c, d[0] / c], camber = 0.05 * c * smooth((r - 8) / 10), top = [], under = [];
    // (the section turned about the middle of its chord; not at the root, which is one moulding with the hub)
    const turn = twistAt(r, diameter, pitch) * own, cos = Math.cos(turn), sin = Math.sin(turn), middle = [(la + ta) / 2, (ls + ts) / 2];
    const twisted = ([ahead, aside]) => { const a = ahead - middle[0], b = aside - middle[1]; return [middle[0] + a * cos + b * sin, middle[1] - a * sin + b * cos]; };
    for (let i = 0; i <= N; i++) {
      const u = (1 - Math.cos(Math.PI * i / N)) / 2, thin = 1.29 * Math.sqrt(u) * (1 - u) ** 0.62 + 0.035 * (1 - u) + 0.05, half = thick * mix(thin, Math.sqrt(u * (1 - u)) * 0.98 + 0.02, oval), bow = camber * 4 * u * (1 - u);
      const place = (h) => twisted([from[0] + d[0] * u + up[0] * h, from[1] + d[1] * u + up[1] * h]), joined = (q, h) => [mix(q[0], h[0], own), mix(q[1], h[1], own)];
      top.push(joined(root(r, i, true), place(bow + half * mix(0.62, 0.5, oval)))); under.push(joined(root(r, i, false), place(bow - half * mix(0.38, 0.5, oval))));
    }
    return [...top, ...under.reverse()];
  };
  const rings = STATIONS.map((r) => [r, ringOf(r)]), put = (q) => p.push(q.map((v) => v * s)) - 1;
  const loft = (points, closed) => { // equal rings one after another, turned so that their faces look out
    const from = t.length, n = points[0].length, at = points.map((ring) => ring.map(put)), last = closed ? points.length : points.length - 1;
    for (let i = 0; i < last; i++) for (let j = 0; j < n; j++) { const a = at[i][j], b = at[i][(j + 1) % n], c = at[(i + 1) % at.length][j], d = at[(i + 1) % at.length][(j + 1) % n]; t.push([a, b, d], [a, d, c]); }
    if (!closed) for (const [ring, back] of [[at[0], true], [at.at(-1), false]]) { const half = ring.length / 2; for (let j = 0; j + 1 < half; j++) { const [a, b, c, d] = [ring[j], ring[j + 1], ring[n - 2 - j], ring[n - 1 - j]]; t.push(...(back ? [[a, c, b], [a, d, c]] : [[a, b, c], [a, c, d]])); } }
    const volume = t.slice(from).reduce((sum, [a, b, c]) => { const [x, y, z] = p[a], [u, v, w] = p[b], [f, g, h] = p[c]; return sum + x * (v * h - w * g) + y * (w * f - u * h) + z * (u * g - v * f); }, 0);
    if (volume < 0) for (let i = from; i < t.length; i++) t[i].reverse();
  };
  for (const side of [1, -1]) loft(rings.map(([r, ring]) => ring.map(([ahead, aside]) => [HUB.long / 2 - ahead, -side * aside, r * side])));
  const h = HUB.long, e = HUB.radius, about = (x, r) => Array.from({ length: 64 }, (unused, j) => { const a = 2 * Math.PI * j / 64; return [x, r * Math.sin(a), r * Math.cos(a)]; });
  loft([[h / 2, HUB.bore], [h / 2, e - 0.5], [h / 2 - 0.5, e], [0.9 - h / 2, e], [0.25 - h / 2, e - 0.25], [-h / 2, e - 0.8], [-h / 2, HUB.bore]].flatMap(([x, r], k, all) => (k === 0 || k === all.length - 1 ? [about(x, r), about(x, r)] : [about(x, r)])), true);
  return { p, t };
}

// ---- where they stand: in one row across the picture, their blades upright, all at one scale ----
// (on a low stage the propellers are small and their numbers are not: they stand further apart)
export const LOW = typeof matchMedia === 'function' && matchMedia('(max-width: 899px) and (max-height: 620px)').matches;
export const APART = LOW ? 235 : 118, REACH = 6.5 * INCH / 2, GUTTER = 120, HIGH = 400, HEADROOM = 45, TURN = [40, 6]; // mm; the row names' room at the left, the whole comparison's height, the room over the blades; degrees off the picture's plane
export const across = (k, n = SHOWN.length) => (k - (n - 1) / 2) * APART;

// ---- the drawing: kind 'compare' ----
// (draw and out are the engine's: seconds of the tour by the time they are read here; every other time is the beat's own)
//   rows: [{ of: 'speed' or 'mach', label, unit, limit: words, at, from, to, rise: [from, to], why: words }], falls: [[from, to] or null for each propeller], fits, plane (u, v): a point of the row's plane
const words = (value) => (value && typeof value === 'object' ? value.text : value) || '', KIND = 'compare', mine = (beat) => (beat?.overlays || []).filter((item) => item.kind === KIND);
export const sizeText = ([d, p]) => `${d} × ${p} in`;
const COLUMN = { speed: 2, mach: 3 };
function strings(beat) {
  const found = toolkit.strings(beat);
  for (const item of mine(beat)) {
    const put = (name, value) => { if (value) found.push({ field: `overlay:${KIND}:${name}`, text: words(value), source: value?.source ?? null }); };
    put('say', item.say); put('fits', item.fits); put('measures', item.measures); item.tags.forEach((tag, k) => put(`tag${k}`, tag)); item.sizes.forEach((value, k) => put(`size${k}`, value));
    for (const row of item.rows) for (const name of ['label', 'unit', 'short', 'limit', 'why']) put(`${row.of}/${name}`, row[name]);
  }
  return found;
}
const say = (beat) => [...toolkit.say(beat), ...mine(beat).map((item) => words(item.say))];
function conflicts(timeline, options = {}) {
  const found = toolkit.conflicts(timeline, options), moves = (options.cameraMoves?.(timeline) || []).concat((timeline.segments || []).map((segment) => [segment.t0, segment.t1]));
  for (const beat of timeline.beats) for (const item of mine(beat)) {
    if (beat.camera.panel !== KIND) found.push(`${beat.id}: its ${KIND} has no room (camera.panel: '${KIND}')`);
    for (const [from, to] of moves) if (Math.min(to, item.out[0]) - Math.max(from, item.draw[1]) > 1e-6) found.push(`${beat.id}: the camera moves while its ${KIND} is read`);
  }
  return found;
}
// What stands of the comparison at a moment of its beat: for each propeller how far each of its marks has come, and how far it has dropped out.
export function comparisonAt(item, local, still = false) {
  return item.candidates.map((row, k) => ({ row, fails: fails(row), dropped: item.falls[k] ? drawnAt(item.falls[k], local, still) : 0, rise: Object.fromEntries(item.rows.map(({ of, rise }) => [of, drawnAt(rise, local, still)])) }));
}

function director(context) {
  const base = toolkit.director(context), SVG = 'http://www.w3.org/2000/svg', nodes = new Map();
  const make = (name, parent) => { const node = document.createElementNS(SVG, name); parent.append(node); return node; };
  const layer = document.createElementNS(SVG, 'g'); layer.setAttribute('class', 'tour-javelin-compare'); context.before.parentNode.insertBefore(layer, context.before);
  const set = (node, name, value) => { const text = typeof value === 'number' ? value.toFixed(1) : value; if (node.getAttribute(name) !== text) node.setAttribute(name, text); };
  const fade = (node, value) => { const text = String(Math.round(1000 * clamp01(value)) / 1000); if (node.style.opacity !== text) node.style.opacity = text; };
  const node = (name, tag, look) => { let made = nodes.get(name); if (!made) nodes.set(name, made = make(tag, layer)); if (made.getAttribute('class') !== look) made.setAttribute('class', look); return made; };
  const text = (name, value, x, y, { anchor = 'start', look = '', opacity = 1, fill = '' } = {}) => { const made = node(name, 'text', `tour-plot-label ${look}`.trim()); if (made.textContent !== value) made.textContent = value; set(made, 'x', x); set(made, 'y', y); set(made, 'text-anchor', anchor); if (made.style.fill !== fill) made.style.fill = fill; fade(made, opacity); return made; };
  const path = (name, d, look, opacity = 1, style = '') => { const made = node(name, 'path', look); set(made, 'd', d); if (made.dataset.look !== style) { made.dataset.look = style; made.style.cssText = style; } fade(made, opacity); return made; };
  const point = new context.THREE.Vector3(), spot = (camera, source) => { const { width, height } = context.layout(); point.copy(context.toWorld(source)).project(camera); return [(point.x + 1) / 2 * width, (1 - point.y) / 2 * height]; };
  let painted = [];
  const INK = '#111316', BLUE = '#0072bd', GREY = '#5c6670';

  function room(beat, zone, width, height) {
    if (!mine(beat).length) return base.room(beat, zone, width, height);
    if (zone.caption) return { w: 0, panel: { kind: KIND, y: Math.round(zone.y), h: Math.round(zone.height) } };
    // (words under the stage: the row in the upper part, its measures under it)
    const low = height < 330, top = low ? 31 : 42, high = low ? Math.round(0.26 * height) : Math.round(Math.min(230, 0.33 * height));
    return { w: 0, panel: { kind: KIND, y: 8, h: Math.round(height - 18) }, rest: { ...zone, y: top, height: high } };
  }
  function draw(item, beat, local, still, camera) {
    const panel = context.panelOf(beat), left = leftAt(item.out, beat.start + local), f = drawnAt(item.draw, beat.start + local, still); if (!panel || !(f > 0) || !(left > 0)) return false;
    fade(layer, left);
    const narrow = context.narrow(), n = item.candidates.length, hubs = item.candidates.map((row, k) => spot(camera, item.plane(across(k, n), 0))), state = comparisonAt(item, local, still);
    const [, tip] = spot(camera, item.plane(0, REACH)), [, foot] = spot(camera, item.plane(0, -REACH)), slot = n > 1 ? hubs[1][0] - hubs[0][0] : 100, { width, height } = context.layout(), low = narrow && height < 330;
    const x0 = narrow ? Math.max(12, Math.min(20, hubs[0][0] - slot / 2)) : hubs[0][0] - slot / 2 - (slot / APART) * GUTTER, x1 = Math.min(width - 12, hubs[n - 1][0] + slot / 2), end = panel.y + panel.h;
    const head = Math.max(12, tip - (narrow ? 22 : 30)), tags = item.tags.map(words).join(' · ');
    text('title', words(item.label), x0, head, { look: 'tour-plot-title', opacity: f }); text('tags', tags, x0, head + 15, { look: 'tour-plot-tick', opacity: f });
    // each one's size, and under it the word for the one that clears both lines
    const named = foot + 17; state.forEach(({ row, dropped }, k) => { const on = clamp01(f * 1.6 - 0.12 * k); text(`size${k}`, words(item.sizes[k]), hubs[k][0], named, { anchor: 'middle', look: 'tour-plot-title', opacity: on * (1 - 0.55 * dropped) }); });
    if (!narrow) text('sizes', words(item.measures), x0, named, { look: 'tour-plot-tick', opacity: f });
    const fits = drawnAt(item.fitsAt, local, still); state.forEach(({ fails: why }, k) => { if (!why) text(`fits${k}`, words(item.fits), hubs[k][0], named + 15, { anchor: 'middle', look: 'tour-plot-title', opacity: fits, fill: BLUE }); });
    // the two measures, each along its own line across the whole row
    const from = named + (low ? 20 : 24), each = (end - from) / 2, over = low ? 20 : narrow ? 17 : 6, marks = [];
    item.rows.forEach((measure, r) => {
      const top = from + r * each + over, bottom = from + (r + 1) * each - (low ? 4 : 8), y = (v) => bottom - (v - measure.from) / (measure.to - measure.from) * (bottom - top), line = y(measure.at), rise = state[0].rise[measure.of], on = drawnAt([measure.rise[0] - 0.5, measure.rise[0]], local, still);
      if (narrow) text(`${measure.of}-label`, low ? `${words(measure.short)} · ${words(measure.limit)}` : words(measure.short), x0, top - (low ? 8 : 5), { opacity: on });
      else { text(`${measure.of}-label`, words(measure.label), x0, top + 10, { opacity: on, look: 'tour-plot-title' }); text(`${measure.of}-unit`, words(measure.unit), x0, top + 24, { opacity: on, look: 'tour-plot-tick' }); }
      path(`${measure.of}-tracks`, hubs.map(([x]) => `M${x.toFixed(1)} ${bottom.toFixed(1)}V${top.toFixed(1)}`).join(''), 'tour-plot-grid', on);
      path(`${measure.of}-line`, `M${x0.toFixed(1)} ${line.toFixed(1)}H${mix(x0, x1, on).toFixed(1)}`, 'tour-plot-ideal', on);
      text(`${measure.of}-limit`, words(measure.limit), x0, narrow ? line - 5 : line + 14, { look: 'tour-plot-tick', opacity: low ? 0 : on, fill: INK });
      state.forEach(({ row, fails: why, dropped }, k) => {
        const [x] = hubs[k], value = row[COLUMN[measure.of]], now = mix(measure.from, value, rise), at = y(now), missed = why === measure.of, pale = missed ? 1 : 1 - 0.55 * dropped, colour = missed && dropped > 0.02 ? INK : why && dropped > 0.5 ? GREY : BLUE, shown = rise > 0 ? pale : 0;
        // (what it misses by, between its mark and the line)
        path(`${measure.of}-gap${k}`, missed && dropped > 0 ? `M${x.toFixed(1)} ${at.toFixed(1)}V${mix(at, line, dropped).toFixed(1)}` : '', '', missed ? 1 : 0, `fill:none;stroke:${INK};stroke-width:1.6px`);
        path(`${measure.of}-mark${k}`, `M${(x - 11).toFixed(1)} ${at.toFixed(1)}h22`, '', shown, `fill:none;stroke:${colour};stroke-width:3.4px;stroke-linecap:round`);
        const under = now <= measure.at, ty = under ? Math.max(at + 4, line + 14) : Math.min(at + 4, line - 5);
        const said = measure.digits ? now.toFixed(measure.digits) : String(Math.round(now));
        text(`${measure.of}-value${k}`, said, x + 16, Math.min(ty, bottom + 6), { opacity: rise > 0.02 ? pale : 0, fill: INK });
        if (missed) { const beside = under; text(`${measure.of}-why${k}`, words(measure.why), beside ? x - 7 : x, beside ? (at + line) / 2 + 4 : line + 14, { anchor: beside ? 'end' : 'middle', look: 'tour-plot-title', opacity: dropped }); }
        marks.push({ of: measure.of, k, value, x, y: at, line, rise, dropped });
      });
    });
    painted.push({ kind: KIND, f, left, foot, end, marks });
    return true;
  }
  function paint(state, camera, pose) {
    base.paint(state, camera, pose); painted = [];
    const beat = state.free || state.ended ? null : context.beatAt(state.t), [item] = mine(beat);
    const on = Boolean(item) && draw(item, beat, state.t - beat.start, Boolean(state.still), camera), display = on ? '' : 'none';
    if (layer.style.display !== display) layer.style.display = display;
  }
  return { ...base, room, paint, report: () => { const own = base.report(); return { ...own, painted: [...(own.painted || []), ...painted] }; }, dispose() { base.dispose(); layer.remove(); nodes.clear(); } };
}
export const tools = Object.freeze({ strings, say, conflicts, director });
