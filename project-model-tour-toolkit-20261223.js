// Tools a guided tour may use besides the engine's own (2026-12-23; the manual with one example each:
// tools/model-tour/TOOLKIT-20261223.md):
//   kind: 'mark'    a path, arrow, wedge, height, length or point in the model's own space, with a short label
//   kind: 'figure'  one published figure, whole and as published, beside the model or alone, coming in from a side
//   kind: 'chart'   axes, points, limit lines, one point picked out
//   beat.tints      one even colour on a named part, following a value; kind: 'scale' is its small scale
//   beat.ghosts     pale copies of the model left standing where it was at earlier times
//
// A project's data module asks for them itself (import { toolkit } from './project-model-tour-toolkit-20261223.js'; then
// `toolkit` in its TOUR), so a tour without them neither loads nor runs any of this. The engine and its renderer call the
// four functions of `toolkit` below and nothing else; this file imports nothing (the renderer hands it three.js and its own
// helpers), so its rules can be tested in Node.
// Everything drawn is a function of the tour's time alone: times are seconds into the beat, as everywhere in a tour.

const clamp01 = (u) => Math.max(0, Math.min(1, u));
const smooth = (u) => { u = clamp01(u); return u * u * (3 - 2 * u); };
const smoother = (u) => { u = clamp01(u); return clamp01(u * u * u * (u * (6 * u - 15) + 10)); };
const mix = (a, b, u) => a + (b - a) * u;
const words = (value) => (value && typeof value === 'object' ? value.text : value) || '';
const list = (value) => (Array.isArray(value) ? value : value == null ? [] : [value]);

const KINDS = new Set(['mark', 'figure', 'chart', 'scale']), PANELS = new Set(['figure', 'chart']);
const INK = { ink: '#111316', leader: '#505b66', quiet: '#8a949d', blue: '#1f4e79' };
const LABEL_HEAD = 18; // a panel's own label row

// A rig for a model that only stands there (every tour needs one, and it is what moves the parts of a tour that has a story).
export const stillRig = Object.freeze({ channels: Object.freeze([]), prepare: () => ({}), pose: () => ({ key: '' }), transform: (state, pose, part) => ({ position: part.position, quaternion: part.quaternion }), carry: (state, pose, group, point) => point });

// ---- rules in plain numbers (tested in tools/room-tests/model-tour-toolkit.test.mjs) ----

// Two windows, [from, to] seconds into the beat: how far something is drawn on, and how much of it is left as it goes.
// A still (reduced motion) has it whole from the window's start.
export const drawnAt = (window, local, still = false) => (!window ? 1 : still ? (local >= window[0] ? 1 : 0) : smooth((local - window[0]) / Math.max(1e-6, window[1] - window[0])));
export const leftAt = (window, local) => (!window ? 1 : 1 - smooth((local - window[0]) / Math.max(1e-6, window[1] - window[0])));

// A panel that takes the whole stage (on white, over the model): the white comes first and goes last, the panel in between. A still
// has both from the start of its window.
const partOf = (window, from, to) => window && [mix(window[0], window[1], from), mix(window[0], window[1], to)];
export const wholeAt = (item, local, still = false) => ({ white: drawnAt(still ? item.draw : partOf(item.draw, 0, 0.35), local, still) * leftAt(partOf(item.out, 0.65, 1), local),
  item: { ...item, draw: still ? item.draw : partOf(item.draw, 0.3, 1), out: partOf(item.out, 0, 0.7) } });

// A value between keys [[time, value], ...]: eased, at rest at every key, the first's before it and the last's after.
export function valueAt(keys, local) {
  if (typeof keys === 'function') return keys(local);
  if (!keys?.length) return 0;
  if (local <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (local < keys[i][0]) return mix(keys[i - 1][1], keys[i][1], smoother((local - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0])));
  return keys[keys.length - 1][1];
}

const channels = (hex) => [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16) / 255);
// The one colour a ramp ('#rrggbb', evenly spaced over the range) has at a value, 0 to 1 a channel, as it is seen on the page.
export function rampColour(ramp, range, value) {
  const at = clamp01((value - range[0]) / (range[1] - range[0])) * (ramp.length - 1), k = Math.min(ramp.length - 2, Math.floor(at));
  if (ramp.length < 2) return channels(ramp[0]);
  const a = channels(ramp[k]), b = channels(ramp[k + 1]);
  return a.map((v, c) => mix(v, b[c], at - k));
}

// A tint at a time: its colour, and how much of the part's own look it covers.
export function tintAt(tint, local, still = false) {
  const value = valueAt(tint.value, local);
  return { value, colour: rampColour(tint.ramp, tint.range, value), cover: (tint.cover ?? 1) * drawnAt(tint.draw, local, still) * leftAt(tint.out, local) };
}

const sub = (a, b) => a.map((v, i) => v - b[i]), add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const long = (v) => Math.hypot(...v), unit = (v) => { const l = long(v) || 1; return v.map((x) => x / l); };
// v turned about an axis (degrees, right-handed).
export function turned(v, axis, degrees) {
  const k = unit(axis), a = degrees * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), w = cross(k, v), d = dot(k, v) * (1 - c);
  return v.map((x, i) => x * c + w[i] * s + k[i] * d);
}
// Points along an arc: from a point, round an axis through the centre, over so many degrees (a torque, a swing, a bend).
export function arcPoints(centre, from, axis, degrees, steps = Math.max(8, Math.ceil(Math.abs(degrees) / 5))) {
  const arm = sub(from, centre);
  return Array.from({ length: steps + 1 }, (unused, i) => add(centre, turned(arm, axis, degrees * i / steps)));
}
// The first f of a line through points of any dimension, by its length.
export function firstPart(points, f) {
  if (f >= 1 || points.length < 2) return f > 0 ? points : [];
  if (f <= 0) return [];
  const spans = points.slice(1).map((p, i) => long(sub(p, points[i])));
  let left = spans.reduce((a, b) => a + b, 0) * f;
  const out = [points[0]];
  for (let i = 0; i < spans.length; i++) {
    if (left <= spans[i]) { out.push(points[i].map((v, c) => mix(v, points[i + 1][c], left / Math.max(1e-12, spans[i])))); break; }
    left -= spans[i]; out.push(points[i + 1]);
  }
  return out;
}

// ---- marks: what each kind looks like and needs ----
// (steering-mk7-20270110) needs, without: a file of the tour's own models (tour.assets) the mark belongs with: drawn only while the file is on the
// stage, or only while it is not.
export const inPicture = (item, files) => !(item.needs && !files?.has(item.needs)) && !(item.without && files?.has(item.without));
// Unless a mark says otherwise it is drawn as the steering tour draws the same thing: a dimension or an angle 1 px with 7 x 2.4 px heads,
// a load 1.4 px (8 x 3), a torque 1.5 px (10 x 3.8), all in ink; a line that is no arrow 1 px in the leaders' slate. casing: white, px at
// each side of the line: the leaders' own 2 for what lies over the model, none for a dimension (it stands beside it) nor for a hidden mark
// (several of them side by side read as white tape).
export function styleOf(item) {
  const heads = item.type === 'arrow' ? item.heads || 'end' : item.type === 'path' ? item.heads || 'none' : 'both', line = item.type === 'arrow' || item.type === 'path';
  const [weight, l, w] = item.type === 'arrow' ? [1.4, 8, 3] : line && heads !== 'none' ? [1.5, 10, 3.8] : [1, 7, 2.4], size = item.head || l;
  return { heads, tone: item.tone || (line && heads === 'none' ? 'leader' : 'ink'), weight: item.weight || weight, head: [size, size * w / l], casing: item.casing ?? (line && !item.hide ? 2 : 0) };
}
const NEEDS = { path: ['points'], arrow: ['from', 'to'], wedge: ['at', 'from'], height: ['from', 'to'], length: ['from', 'to'], point: ['at'] };
const aimsOf = (item) => [...list(item.type === 'path' ? item.points : []), ...['at', 'from', 'to'].map((name) => item[name])].filter((aim) => aim != null);
// A group of marks shares what it says itself; each may say its own.
function itemsOf(overlayItem, narrow) {
  const whole = forStage(overlayItem, narrow);
  if (!whole) return [];
  if (!whole.items) return [whole];
  const { items, label, ...common } = whole;
  return items.flatMap((item, k) => { const own = forStage(item, narrow); return own ? [{ ...common, ...own, label: own.label || (label && k === (whole.labelOn ?? 0) ? label : null), order: k, count: items.length }] : []; });
}

// ---- panels: the room a figure or a chart takes, and the figure's own box in it ----
// zone: the engine's room for a view (caption: the words' width, 0 where they stand under the stage; left: a phone's margin). Returns the panel, the
// model's own room (rest, narrow stages) and w, how much of a wide stage's room the panel takes from the model.
export function panelRoom(beat, { zone, width, height }) {
  const kind = beat.camera?.panel;
  if (!PANELS.has(kind)) return null;
  const narrow = !zone.caption, item = forStage(beat.overlays?.find((overlay) => overlay.kind === kind), narrow);
  if (!item) return null;
  const alone = item.place === 'alone', tall = kind === 'figure' ? item.height / item.width : item.tall || 0.74;
  if (!narrow) {
    const x = Math.round(zone.captionX + zone.caption + zone.gap), free = width - x - zone.gutter, y = Math.round(zone.y), h = Math.round(zone.height);
    if (alone) return { w: 0, panel: { kind, x, y, w: Math.round(free), h, whole: true } };
    const w = Math.round(Math.min(free * (item.share || (kind === 'figure' ? 0.56 : 0.52)), (h - LABEL_HEAD) / tall));
    return { w, panel: { kind, x, y, w, h } };
  }
  // Under 330 px (a small phone) there is no room for both: the panel takes the stage, on white, while it is there. A panel starts where the
  // words do; only a wide figure, whose lettering needs it, goes out to 8 px from the stage's edges.
  const left = zone.left ?? 20, side = kind === 'figure' && tall < 0.6 ? 8 : left, most = width - 2 * side, whole = alone || height < 330, scale = (beat.overlays || []).find((overlay) => overlay.kind === 'scale' && overlay.phone !== false), band = scale ? 46 : 0;
  const top = whole ? 6 : 10, room = whole ? height - 12 : height * (item.share || 0.6) - top;
  const w = Math.round(item.look ? most : Math.min(most, (room - LABEL_HEAD) / tall)), h = Math.round(item.look ? room : LABEL_HEAD + w * tall);
  const x = whole || w > width - 2 * left ? Math.round((width - w) / 2) : Math.round(left), y = whole ? Math.round((height - h) / 2) : top, panel = { kind, x, y, w, h, ...(whole ? { whole: true } : {}) };
  if (whole) return { w: 0, panel, rest: zone };
  const from = y + h + 8 + band;
  if (band) panel.scale = { x: Math.max(x, Math.round(left)), y: y + h + 24 };
  return { w: 0, panel, rest: { ...zone, y: from, height: Math.max(60, height - 10 - from) } };
}
// The figure in its panel, under its label: as large as fits, never cut off by the panel, and no more than a quarter larger
// than its file. span: the share of its width a closer look shows (lookAt), the whole of it otherwise.
export function figureBox(panel, item, centred = false, span = [0, 1]) {
  const share = span[1] - span[0], k = Math.min(panel.w / (item.width * share), (panel.h - LABEL_HEAD) / item.height, 1.25), w = item.width * share * k, h = item.height * k;
  return { x: panel.x + (centred ? (panel.w - w) / 2 : 0), y: panel.y + (panel.h - LABEL_HEAD - h) / 2 + LABEL_HEAD, w, h, k };
}
// A closer look at a wide figure on a small stage (look: [[time, [x0, x1], stay], ...], shares of its width): what of it the
// panel shows at a time. It is whole before the first look and after the last.
const LOOK_MOVE = 1.1;
export function lookAt(look, local) {
  if (!look?.length) return [0, 1];
  const keys = look.flatMap(([t, span, stay = 0]) => [[t, span], [t + stay, span]]);
  keys.unshift([keys[0][0] - LOOK_MOVE, [0, 1]]); keys.push([keys[keys.length - 1][0] + LOOK_MOVE, [0, 1]]);
  return [0, 1].map((c) => valueAt(keys.map(([t, span]) => [t, span[c]]), local));
}

const forStage = (item, narrow) => (!item || (narrow && item.phone === false) ? null : narrow && item.phone && typeof item.phone === 'object' ? { ...item, ...item.phone } : item);

// ---- what the engine asks ----
const textOf = (value) => (value && typeof value === 'object' ? value : { text: String(value ?? '') });
// The words a beat's tools show or say that the engine's own list does not reach.
function strings(beat) {
  const found = [], note = (kind, name, value) => { if (value) found.push({ field: `overlay:${kind}:${name}`, ...textOf(value) }); };
  for (const overlay of beat.overlays || []) {
    if (!KINDS.has(overlay.kind)) continue;
    for (const item of [overlay, ...(overlay.phone && typeof overlay.phone === 'object' ? [overlay.phone] : [])]) {
      if (item !== overlay) note(overlay.kind, 'phone', item.label);
      for (const [k, own] of list(item.items).entries()) if (own.phone && typeof own.phone === 'object') note(overlay.kind, `item${k}:phone`, own.phone.label);
      for (const name of ['x', 'y']) { note(overlay.kind, name, item[name]?.label); for (const [value, label] of Object.entries(item[name]?.names || item[name]?.ticks?.names || {})) note(overlay.kind, `${name}:${value}`, label); }
      for (const [k, limit] of list(item.limits).entries()) note(overlay.kind, `limit${k}`, limit.label);
      for (const [k, tag] of list(item.tags).entries()) note(overlay.kind, `tag${k}`, tag);
      note(overlay.kind, 'hollow', item.hollow?.label); note(overlay.kind, 'pick', item.pick?.label); note(overlay.kind, 'band', item.band?.label);
    }
    note(overlay.kind, 'say', overlay.say);
  }
  return found;
}
// A beat's tools in words, for its text step (shown where there is no moving picture, read out where there is).
function say(beat) {
  return (beat.overlays || []).filter((overlay) => KINDS.has(overlay.kind) && overlay.say).map((overlay) => words(overlay.say));
}
// What a tour asks of these tools that its page must not show. cameraMoves: the engine's own list of a tour's moving views.
function conflicts(timeline, { cameraMoves = () => [], lightOff = () => false } = {}) {
  const found = [], moves = [...cameraMoves(timeline), ...(timeline.segments || []).map((segment) => [segment.t0, segment.t1])], rig = timeline.tour?.rig;
  if (timeline.tour && !rig) found.push('the tour has no rig and would never start (one that keeps every part in its place: stillRig)');
  // (a beat that keeps the view before it has that view's room)
  const viewOf = (beat) => { let at = beat; while (at?.camera.same) at = timeline.beats[at.index - 1]; return at?.camera || beat.camera; };
  for (const beat of timeline.beats) {
    const say = (message) => found.push(`${beat.id}: ${message}`), long = beat.end - beat.start, spans = (window) => Array.isArray(window) && window.length === 2 && window[1] > window[0] && window[0] >= 0 && window[1] <= long + 1e-6;
    for (const overlay of beat.overlays) {
      if (!KINDS.has(overlay.kind)) continue;
      const [draw, out] = [overlay.draw, overlay.out].map((window) => window && window.map((t) => t - beat.start));
      for (const [name, window] of [['draw', draw], ['out', out]]) if (window && !spans(window)) say(`a ${overlay.kind}'s ${name} is not a window inside the beat`);
      const items = overlay.kind === 'mark' && overlay.items || [];
      for (const item of [...items, ...(overlay.phone ? [overlay.phone] : [])]) for (const name of ['draw', 'out']) if (item[name] && !spans(item[name])) say(`a ${overlay.kind}'s ${name} is not a window inside the beat`);
      if (!out && !(items.length && items.every((item) => item.out)) && beat !== timeline.beats[timeline.beats.length - 1]) say(`its ${overlay.kind} has no out: it would go in one frame as the beat ends`);
      if (overlay.kind === 'mark') { markSlips(overlay, timeline).forEach(say); continue; }
      const read = [beat.start + (draw?.[1] ?? 0), beat.start + (out?.[0] ?? long)];
      for (const move of moves) if (Math.min(move[1], read[1]) - Math.max(move[0], read[0]) > 1e-6) say(`the camera moves (${move.map((t) => (t - beat.start).toFixed(2)).join(' to ')} s) while its ${overlay.kind} is read`);
      if (overlay.kind === 'scale' && overlay.phone !== false && !viewOf(beat).legendBand && !beat.overlays.some((other) => PANELS.has(other.kind) && other.phone !== false)) say('its scale has no room on a phone (camera.legendBand: true)');
      if (!PANELS.has(overlay.kind)) continue;
      if (beat.camera.full) say(`its ${overlay.kind} has no room in a view that takes the whole stage (camera.full)`);
      if (beat.camera.panel !== overlay.kind) say(`its ${overlay.kind} has no room (camera.panel: '${overlay.kind}')`);
      if (beat.leader && overlay.place !== 'alone') say(`the words' leader would cross its ${overlay.kind} on a wide stage (leader: null)`);
      if (!overlay.say) say(`its ${overlay.kind} says nothing in the text step (say)`);
      if (overlay.kind === 'figure' && !(overlay.width > 0 && overlay.height > 0)) say('its figure does not give its file\'s width and height');
      if (overlay.kind === 'chart' && !['x', 'y'].every((name) => overlay[name]?.to > overlay[name]?.from && overlay[name].ticks?.length)) say('its chart does not give both axes (from, to, ticks)');
      if (overlay.kind === 'chart' && !overlay.points?.length) say('its chart has no points');
      else if (overlay.kind === 'chart') for (const index of [...list(overlay.hollow?.points), ...(overlay.pick ? [overlay.pick.point] : [])]) if (!overlay.points[index]) say(`its chart has no point ${index}`);
    }
    for (const narrow of [false, true]) if (beat.overlays.filter((overlay) => PANELS.has(overlay.kind) && forStage(overlay, narrow)).length > 1) say(`it has more than one figure or chart ${narrow ? 'on a phone' : 'on a wide stage'}: they would stand on each other`);
    for (const tint of beat.tints || []) {
      // (a tint may stand over a cut between two beats: no out in the first, no draw in the second, the same colour at the cut)
      const meets = (other, name) => other?.tints?.some((next) => !next[name] && next.parts.join() === tint.parts.join() &&
        tintAt(next, name === 'out' ? other.duration : 0).colour.every((v, c) => Math.abs(v - tintAt(tint, name === 'out' ? 0 : long).colour[c]) < 0.004));
      if (tint.draw ? !spans(tint.draw) : !meets(timeline.beats[beat.index - 1], 'out')) say('a tint has no draw inside the beat: its part would change colour in one frame');
      if (tint.out ? !spans(tint.out) : !meets(timeline.beats[beat.index + 1], 'draw')) say('a tint has no out inside the beat: its part would change colour in one frame');
      if (lightOff(beat.start + (tint.draw?.[0] ?? 0), beat.start + (tint.out?.[1] ?? long))) say('the light is away from the page\'s own over a tinted part');
    }
    for (const overlay of beat.overlays) if (overlay.kind === 'scale' && !beat.tints?.[overlay.tint || 0]) say('a scale has no tint to go with');
    for (const ghost of beat.ghosts || []) {
      if (!spans(ghost.out)) say('its pale copies have no out inside the beat: they would go in one frame');
      const times = list(ghost.at);
      if (times.some((t, i) => i && t < times[i - 1])) say('its pale copies\' times are not in order');
      for (const channels of ghost.poses || []) for (const name of Object.keys(channels)) if (!rig?.channels?.includes(name)) say(`its pale copies ask for a channel ${name}, which the rig does not have`);
    }
  }
  return [...new Set(found)];
}
// What is wrong with a mark that can be seen in the data. (A part's name cannot: those are said on the page, in the console, when the beat is shown.)
function markSlips(overlay, timeline) {
  const found = [];
  for (const item of [false, true].flatMap((narrow) => itemsOf(overlay, narrow))) {
    if (!NEEDS[item.type]) { found.push(`there is no mark of type ${item.type}`); continue; }
    const missing = NEEDS[item.type].filter((name) => item[name] == null || (name === 'points' && !(item.points.length > 1)));
    if (item.type === 'wedge' && item.to == null && !(item.axis && item.degrees != null)) missing.push('to (or axis and degrees)');
    if (missing.length) found.push(`its ${item.type} does not say ${missing.join(', ')}`);
    if (!item.draw && !item.by) found.push(`its ${item.type} has no draw: it would be there whole in the beat's first frame`);
    if (item.by && !timeline.channels?.[item.by.channel]?.length) found.push(`its ${item.type} follows a channel ${item.by.channel}, which no beat moves`);
    for (const aim of aimsOf(item)) if (typeof aim === 'string' && !timeline.tour?.rig?.points?.[aim]) found.push(`its ${item.type} asks for a rig point ${aim}, which the rig does not have`);
  }
  return found;
}

// ---- the drawing side: one a tour's renderer, made once ----
function director(context) {
  const { THREE, timeline, overlay, before } = context;
  const SVG = 'http://www.w3.org/2000/svg';
  const make = (name, attributes = {}, parent = null, style = '') => {
    const node = document.createElementNS(SVG, name);
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
    if (style) node.style.cssText = style;
    parent?.append(node);
    return node;
  };
  const set = (node, name, value) => { const text = typeof value === 'number' ? value.toFixed(1) : value; if (node.getAttribute(name) !== text) node.setAttribute(name, text); };
  const fade = (node, value) => { const text = String(Math.round(1000 * clamp01(value)) / 1000); if (node.style.opacity !== text) node.style.opacity = text; };
  const show = (node, on) => { const value = on ? '' : 'none'; if (node.style.display !== value) node.style.display = value; };
  const letter = (node, value) => { if (node.textContent !== value) node.textContent = value; };

  const uses = timeline.beats.map((beat) => (beat.overlays || []).filter((item) => KINDS.has(item.kind)));
  const id = `tour-toolkit-${Math.random().toString(36).slice(2, 8)}`; // (two sections on one page keep their own clips)
  const layer = make('g', { class: 'tour-toolkit' });
  before.parentNode.insertBefore(layer, before);
  const defs = make('defs', {}, layer);
  const markClip = make('path', {}, make('clipPath', { id: `${id}-marks`, clipPathUnits: 'userSpaceOnUse' }, defs));
  const panelClip = make('rect', {}, make('clipPath', { id: `${id}-panels`, clipPathUnits: 'userSpaceOnUse' }, defs));
  const panels = make('g', { 'clip-path': `url(#${id}-panels)` }, layer), white = make('rect', { fill: '#fff' }, panels, 'display:none'), marks = make('g', { 'clip-path': `url(#${id}-marks)` }, layer), names = make('g', {}, layer), scales = make('g', {}, layer);
  const nodes = new Map(); // one set of nodes a tool, by its place in the tour
  let drawn = new Set(), state = {}, painted = [];

  // The column the words stand in: from just above them to the stage's foot, whatever this beat's words are.
  function column(beat) {
    const { zone, width, height } = context.layout();
    if (!zone.caption || beat.camera.full) return null;
    const right = zone.captionX + zone.caption + 10, top = Math.max(0, context.captionTop() - 12);
    return { right: Math.min(right, width), top: Math.min(top, height) };
  }

  // ---- marks ----
  const eye = new THREE.Vector3(), point3 = new THREE.Vector3();
  // A source point on the stage (px), and its depth there, `lift` source units nearer the eye.
  function placed(camera, source, lift = 0) {
    const { width, height } = context.layout();
    point3.copy(context.toWorld(source));
    if (lift) {
      if (camera.userData.tourLens) eye.copy(camera.position).sub(point3).normalize(); else eye.set(0, 0, 1).transformDirection(camera.matrixWorld);
      point3.addScaledVector(eye, lift);
    }
    point3.project(camera);
    return [(point3.x + 1) / 2 * width, (1 - point3.y) / 2 * height, point3.z];
  }
  const flat = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const towards = (a, b) => { const d = flat(a, b) || 1; return [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; };
  const step = (a, u, d) => [a[0] + u[0] * d, a[1] + u[1] * d, a[2]];
  // The end of a stage line taken back by d px (an arrowhead stands there).
  function shortened(points, d) {
    const out = points.slice();
    while (out.length > 1) {
      const last = out[out.length - 1], prev = out[out.length - 2], l = flat(prev, last);
      if (l > d) { out[out.length - 1] = prev.map((v, c) => mix(last[c], v, d / l)); return out; }
      d -= l; out.pop();
    }
    return out;
  }
  const lengthOf = (line) => line.slice(1).reduce((sum, p, i) => sum + flat(line[i], p), 0);
  // One mark as it stands: its lines (a dimension's extension lines, thinner, apart) and heads in stage px, where its label hangs and to
  // which side.
  function shapeOf(item, camera, pose, grow) {
    const lift = item.hide ? item.lift ?? 0 : 0, pt = (aim) => context.aimPoint(item.on && Array.isArray(aim) ? { name: item.on, point: aim } : aim, pose), { heads, head: [headL, headW] } = styleOf(item);
    const at = (source) => placed(camera, source, lift), result = { strokes: [], extensions: [], heads: [], fan: null, dot: null, anchor: null, out: [1, 0] };
    const all = (...aims) => { const points = aims.map(pt); return points.every((p) => p?.every(Number.isFinite)) ? points : null; };
    const head = (tip, back, scale = 1) => { if (scale > 0.05) result.heads.push({ tip, u: towards(back, tip), l: headL * scale, w: headW * scale }); };
    // A line with its heads, the ink ending inside each.
    const headed = (line, ends, size) => {
      const l = headL * size; let ink = line;
      if (ends === 'end' || ends === 'both') { const back = shortened(line, l); head(line[line.length - 1], back[back.length - 1], size); ink = shortened(line, 0.8 * l); }
      if (ends === 'both' || ends === 'start') { const back = shortened([...line].reverse(), l); head(line[0], back[back.length - 1], size); ink = shortened([...ink].reverse(), 0.8 * l).reverse(); }
      return ink;
    };
    if (item.type === 'path' || item.type === 'arrow') {
      const source = item.type === 'arrow' ? all(item.from, item.to) : all(...item.points);
      if (!source) return null;
      const line = firstPart(source, grow).map(at), whole = source.map(at);
      if (line.length < 2) return null;
      result.strokes.push(headed(line, heads, Math.min(1, lengthOf(line) / 16)));
      const where = item.labelAt || 'end', n = whole.length;
      if (where === 'middle') { const half = firstPart(source, 0.5).map(at), end = half[half.length - 1], u = towards(half[half.length - 2] || whole[0], end); result.anchor = end; result.out = [u[1], -u[0]]; if (result.out[1] > 0) result.out = result.out.map((v) => -v); }
      else if (where === 'start') { result.anchor = whole[0]; result.out = towards(whole[1], whole[0]); }
      else { result.anchor = item.follow === false ? whole[n - 1] : line[line.length - 1]; result.out = towards(line[line.length - 2], line[line.length - 1]); }
    } else if (item.type === 'wedge') {
      const [centre, from, to] = all(item.at, item.from, item.to || item.from) || [];
      if (!centre) return null;
      const arm = sub(from, centre), axis = item.axis || cross(arm, sub(to, centre)), range = Array.isArray(item.degrees) ? item.degrees : [0, item.degrees ?? Math.acos(clamp01(dot(unit(arm), unit(sub(to, centre))))) * 180 / Math.PI];
      const span = (range[1] - range[0]) * grow, first = add(centre, turned(arm, axis, range[0]));
      if (Math.abs(span) < 0.05) return null;
      // (as the steering tour draws an angle: a pale sector that opens with its arc, a head at each end of the arc)
      const arc = arcPoints(centre, first, axis, span).map(at), c = at(centre);
      result.fan = [c, ...arc];
      result.strokes.push(headed(arc, 'both', Math.min(1, lengthOf(arc) / (4 * headL))));
      const middle = arcPoints(centre, first, axis, range[1] - range[0], 2).map(at)[1];
      result.anchor = middle; result.out = towards(c, middle);
    } else if (item.type === 'height' || item.type === 'length') {
      const [a, b] = all(item.from, item.to) || [];
      if (!a) return null;
      const off = item.off || [0, 0, 0], foot = add(a, off), top = item.type === 'height' ? [foot[0], foot[1], b[2]] : add(b, off);
      const [pa, pb, qa, qb] = [a, b, foot, top].map(at), d = flat(qa, qb), u = towards(qa, qb);
      const line = smooth((grow - 0.3) / 0.55), side = [(qa[0] + qb[0] - pa[0] - pb[0]) / 2, (qa[1] + qb[1] - pa[1] - pb[1]) / 2], far = Math.hypot(...side);
      for (const [p, q] of [[pa, qa], [pb, qb]]) if (flat(p, q) > 8) { const e = towards(p, q); result.extensions.push(firstPart([step(p, e, 4), step(q, e, 5)], Math.min(1, grow / 0.4))); }
      const middle = qa.map((v, c) => (v + qb[c]) / 2), [x, y] = [qa, qb].map((q) => q.map((v, c) => mix(middle[c], v, line)));
      const ends = item.ends || 'arrows', inside = d > 4 * headL + 2;
      if (line > 0 && ends === 'arrows') {
        const l = Math.min(headL, d), size = clamp01((line - 0.6) / 0.4), tail = 1.6 * headL;
        if (inside) { result.strokes.push(size > 0 ? shortened([...shortened([x, y], 0.8 * l * size)].reverse(), 0.8 * l * size) : [x, y]); head(qa, qb, size); head(qb, qa, size); }
        else { result.strokes.push([qa, step(qa, u, -tail * line)], [qb, step(qb, u, tail * line)]); head(qa, step(qa, u, -tail), size); head(qb, step(qb, u, tail), size); } // (too short for two heads inside: they point in from outside)
      } else if (line > 0) {
        result.strokes.push([x, y]);
        if (ends === 'ticks') for (const q of [qa, qb]) result.strokes.push([step(q, [-u[1], u[0]], -4 * line), step(q, [-u[1], u[0]], 4 * line)]);
      }
      result.anchor = middle;
      const across = [u[1], -u[0]], sign = far > 2 ? Math.sign(across[0] * side[0] + across[1] * side[1]) || 1 : across[0] < 0 ? -1 : 1;
      result.out = across.map((v) => v * sign);
    } else if (item.type === 'point') {
      const [source] = all(item.at) || [];
      if (!source) return null;
      const c = at(source), r = (item.size || 5) * grow;
      if (item.shape === 'dot') result.dot = c; else result.strokes.push([step(c, [1, 0], -r), step(c, [1, 0], r)], [step(c, [0, 1], -r), step(c, [0, 1], r)]);
      result.anchor = step(c, [1, 0], r * 0.6); result.out = [1, 0];
    } else throw new Error(`no mark of type ${item.type}`);
    return result;
  }
  // How far a mark is drawn on at t, and how strongly it stands. A group with a stagger draws one after the other.
  function levels(item, beat, t, still) {
    let window = item.draw;
    if (window && item.stagger && item.count > 1) {
      const span = (window[1] - window[0]) / (1 + item.stagger * (item.count - 1)), from = window[0] + item.order * item.stagger * span;
      window = [from, from + span];
    }
    const shown = leftAt(item.out, t);
    if (item.by) return { grow: clamp01((context.channel(item.by.channel, beat.start + t) - item.by.from) / (item.by.to - item.by.from)), shown: shown * drawnAt(window, t, still) };
    return { grow: drawnAt(window, t, still), shown };
  }
  // A label's width, measured once (a measurement makes the page lay itself out); what was measured or chosen before the page's
  // own type had loaded is measured and chosen again.
  const widths = new Map(), typeIn = () => !document.fonts || document.fonts.status === 'loaded';
  if (!typeIn()) document.fonts.ready.then(() => { widths.clear(); chosen.clear(); if (!gone) context.invalidate(); });
  const textWidth = (node) => {
    const key = `${node.className.baseVal}|${node.textContent}`;
    let w = widths.get(key);
    if (w === undefined) { try { w = node.getComputedTextLength(); } catch { w = 0; } if (w > 0) widths.set(key, w); else w = node.textContent.length * 7; }
    return w;
  };
  const LABEL = { gap: 8, height: 13 };
  // A label beside its anchor, on the side it was given: kept inside the stage and out of the words' column.
  function labelBox(anchor, [u, v, further = 0], w, limits) {
    const side = Math.abs(u) > 0.4 ? Math.sign(u) : 0, x = anchor[0] + u * (LABEL.gap + further), y = anchor[1] + v * (LABEL.gap + further + (side ? 2 : 6));
    const x0 = Math.max(limits.x0, Math.min(limits.x1 - w, side > 0 ? x : side < 0 ? x - w : x - w / 2)), y0 = Math.max(limits.y0, Math.min(limits.y1 - LABEL.height, y - LABEL.height / 2));
    return { x0, y0, x1: x0 + w, y1: y0 + LABEL.height };
  }
  const limitsOf = (beat) => { const { width, height } = context.layout(), words = column(beat); return { x0: words ? words.right + 4 : 6, x1: width - 6, y0: 6, y1: height - 6 }; };
  // Which side each label of a beat takes, chosen once for a layout from the beat's own hold, so it never changes sides as the
  // view moves or by the order pictures are shown in. A side given by hand is kept.
  const chosen = new Map();
  function sidesOf(beat, narrow) {
    const gated = uses[beat.index].some((item) => item.needs || item.without), files = gated ? context.poseAt(beat.holdTime).assets : null, key = `${context.layoutKey()}:${beat.index}${gated ? `:${[...(files || [])].join()}` : ''}`;
    if (chosen.has(key)) return chosen.get(key);
    const sides = new Map(), camera = context.holdCamera(beat), pose = context.poseAt(beat.holdTime), limits = limitsOf(beat), shapes = new Map(), inked = [];
    // (the lines the labels keep off, as points every 6 px or so)
    const along = (line) => line.slice(1).forEach((p, i) => { const n = Math.ceil(flat(line[i], p) / 6); if (n < 400) for (let q = 0; q <= n; q++) inked.push([mix(line[i][0], p[0], q / Math.max(1, n)), mix(line[i][1], p[1], q / Math.max(1, n))]); });
    uses[beat.index].forEach((overlayItem, k) => {
      if (overlayItem.kind === 'mark' && inPicture(overlayItem, files)) itemsOf(overlayItem, narrow).forEach((item, j) => {
        let shape = null; try { shape = shapeOf(item, camera, pose, 1); } catch { /* told of when it is painted */ }
        if (!shape) return;
        shapes.set(`${k}:${j}`, shape);
        for (const line of [...shape.extensions, ...shape.strokes]) along(line);
        if (shape.fan) { const [c, ...arc] = shape.fan; for (const p of arc) for (const u of [0.25, 0.5, 0.75]) inked.push([mix(c[0], p[0], u), mix(c[1], p[1], u)]); }
      });
    });
    const taken = standing(beat, narrow), leader = context.leaderAt(beat, camera, pose), before = new Map();
    if (leader) { along(leader); const [x, y] = leader[leader.length - 1]; taken.push({ x0: x - 7, x1: x + 7, y0: y - 7, y1: y + 7 }); }
    uses[beat.index].forEach((overlayItem, k) => {
      if (overlayItem.kind !== 'mark') return;
      itemsOf(overlayItem, narrow).forEach((item, j) => {
        const shape = shapes.get(`${k}:${j}`);
        if (!item.label || !shape) return;
        if (item.again && before.has(words(item.label))) { sides.set(`${k}:${j}`, before.get(words(item.label))); return; } // (the same mark once more, later in the beat: its name where it stood)
        const node = markNodes(`${beat.index}:${k}:${j}`).label;
        show(node, true); letter(node, words(item.label)); // (shown to be measured; the painting after this hides what is not on)
        const w = textWidth(node), first = item.side ? { right: [1, 0], left: [-1, 0], above: [0, -1], below: [0, 1] }[item.side] : shape.out;
        const turns = [0, 10, 22].flatMap((further) => (item.side ? [0] : [0, 50, -50, 90, -90, 130, -130, 180]).map((degrees) => { const a = degrees * Math.PI / 180, [x, y] = first; return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), further]; }));
        const clash = (box) => taken.reduce((sum, other) => sum + Math.max(0, Math.min(box.x1, other.x1) - Math.max(box.x0, other.x0) + 4) * Math.max(0, Math.min(box.y1, other.y1) - Math.max(box.y0, other.y0) + 2), 0) +
          8 * inked.reduce((sum, [x, y]) => sum + (x > box.x0 - 3 && x < box.x1 + 3 && y > box.y0 - 2 && y < box.y1 + 2 ? 1 : 0), 0);
        let best = null;
        for (const out of turns) { const box = labelBox(shape.anchor, out, w, limits), cost = clash(box); if (!best || cost < best.cost - 0.5) best = { out, box, cost }; if (!cost) break; } // (its own side first, then the nearest that is free)
        taken.push(best.box); sides.set(`${k}:${j}`, best.out); before.set(words(item.label), best.out);
      });
    });
    chosen.set(key, sides);
    return sides;
  }
  // What else of the tools stands on the stage in a beat: its scale and the panel beside the model.
  function standing(beat, narrow) {
    const boxes = [], panel = context.panelOf(beat);
    if (panel && !panel.whole) boxes.push({ x0: panel.x, x1: panel.x + panel.w, y0: panel.y, y1: panel.y + panel.h });
    for (const overlayItem of uses[beat.index]) {
      const item = overlayItem.kind === 'scale' && forStage(overlayItem, narrow);
      if (!item) continue;
      const { x, y, W } = scalePlace(item, beat, narrow);
      boxes.push({ x0: x - 4, x1: x + Math.max(W + (item.band?.label ? 14 + 6.6 * words(item.band.label).length : 0), 6.6 * words(item.label).length) + 4, y0: y - 12, y1: y + (item.band ? 38 : 33) });
    }
    return boxes;
  }
  function markNodes(key) {
    let own = nodes.get(key);
    if (!own) {
      const group = make('g', { 'data-tool': 'mark' }, marks);
      own = { group, fan: make('path', { class: 'tour-wedge' }, group), halo: make('path', {}, group, 'fill:none;stroke:#fff;stroke-opacity:.9'), thin: make('path', { class: 'tour-extension' }, group), line: make('path', {}, group, 'fill:none'), heads: make('path', {}, group, 'stroke:#fff;stroke-opacity:.9;paint-order:stroke'),
        dot: make('circle', { class: 'tour-leader-dot', r: '2.5' }, group), label: make('text', { class: 'tour-dimension-label', 'data-tool': 'label' }, names) }; // (the names stand over every mark)
      nodes.set(key, own);
    }
    return own;
  }
  const pathOf = (points) => (points.length > 1 ? `M${points.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('L')}` : '');
  const headCorners = ({ tip, u, l, w }) => [tip, [tip[0] - u[0] * l - u[1] * w, tip[1] - u[1] * l + u[0] * w, tip[2]], [tip[0] - u[0] * l + u[1] * w, tip[1] - u[1] * l - u[0] * w, tip[2]]];
  function paintMark(key, sideKey, item, beat, t, still, camera, pose, narrow, order) {
    const { grow, shown } = levels(item, beat, t, still), seen = shown * (1 - coverOf(item.draw?.[0])); // (a panel that takes the whole stage covers the marks as it covers the model)
    if (!(grow > 0.002) || !(seen > 0.002) || !inPicture(item, pose.assets)) return;
    const shape = shapeOf(item, camera, pose, grow);
    if (!shape) return;
    const own = markNodes(key), look = styleOf(item), ink = INK[look.tone] || look.tone;
    drawn.add(key); show(own.group, true); fade(own.group, seen);
    // (one after the other in the data's own order, whichever was made first)
    if (own.order !== order) { own.order = order; own.group.dataset.order = order; const after = [...marks.children].find((other) => other !== own.group && Number(other.dataset.order) > order); marks.insertBefore(own.group, after || null); }
    if (item.hide) {
      ribbons.add(shape, { ink: channels(ink), weight: look.weight, alpha: shown, casing: look.casing });
      for (const name of ['fan', 'halo', 'thin', 'line', 'heads']) set(own[name], 'd', '');
    } else {
      const d = shape.strokes.map(pathOf).join(''), thin = shape.extensions.map(pathOf).join('');
      set(own.halo, 'd', look.casing > 0 ? d + thin : ''); set(own.line, 'd', d); set(own.thin, 'd', thin); set(own.fan, 'd', shape.fan ? `${pathOf(shape.fan)}Z` : '');
      set(own.heads, 'd', shape.heads.map((head) => `${pathOf(headCorners(head))}Z`).join(''));
      own.halo.style.strokeWidth = `${look.weight + 2 * look.casing}px`; own.line.style.strokeWidth = `${look.weight}px`; own.line.style.stroke = own.thin.style.stroke = ink; own.heads.style.fill = ink; own.heads.style.strokeWidth = `${1.5 * look.casing}px`;
    }
    show(own.dot, Boolean(shape.dot) && !item.hide);
    if (shape.dot) { set(own.dot, 'cx', shape.dot[0]); set(own.dot, 'cy', shape.dot[1]); own.dot.style.opacity = grow > 0.5 ? '1' : '0'; }
    let box = null;
    if (item.label) {
      letter(own.label, words(item.label));
      show(own.label, true);
      box = labelBox(shape.anchor, sidesOf(beat, narrow).get(sideKey) || shape.out, textWidth(own.label), limitsOf(beat));
      set(own.label, 'x', box.x0); set(own.label, 'y', box.y1 - 2.5);
      fade(own.label, seen * clamp01(item.by ? grow / 0.3 : (grow - 0.6) / 0.4));
    }
    painted.push({ kind: 'mark', type: item.type, grow, shown: seen, hidden: Boolean(item.hide), strokes: [...shape.extensions, ...shape.strokes], heads: shape.heads.map((head) => ({ tip: head.tip, u: head.u, l: head.l })), label: item.label ? { text: words(item.label), box, opacity: Number(own.label.style.opacity) } : null });
  }

  // Marks that stand behind parts where parts stand in front of them: ribbons of so many px in the model's own picture, drawn after
  // its opaque parts and tested against their depth. What is see-through (a film wall, a part that is leaving) is drawn after them
  // and so lies over the ink as over anything else behind it; the ink leaves its own depth, so a wall behind it does not.
  const ribbons = (() => {
    let vertices = [], faces = [], geometry = null, ink = null, stamp = null, mask = null, capacity = 0, sent = '';
    const buffer = new THREE.Vector2(), stage = new THREE.Vector3(1, 1, 1), column2 = new THREE.Vector2(-1, 1e6);
    const vertex = (p, colour, alpha, d, half, casing) => { vertices.push(p[0], p[1], p[2], colour[0], colour[1], colour[2], alpha, d, half, casing); return vertices.length / 10 - 1; };
    // One line as one strip, its corners mitred, so nothing is laid over itself; a turn too sharp for that starts a new strip.
    function strip(points, colour, alpha, half, casing) {
      const line = points.filter((p, i) => !i || flat(p, points[i - 1]) > 0.05), wide = Math.max(half, casing) + 1;
      let last = null;
      for (let i = 0; i < line.length; i++) {
        const a = i ? towards(line[i - 1], line[i]) : null, b = i + 1 < line.length ? towards(line[i], line[i + 1]) : null;
        const put = (n, k) => [vertex([line[i][0] + n[0] * wide * k, line[i][1] + n[1] * wide * k, line[i][2]], colour, alpha, wide, half, casing), vertex([line[i][0] - n[0] * wide * k, line[i][1] - n[1] * wide * k, line[i][2]], colour, alpha, -wide, half, casing)];
        const join = (pair) => { if (last) faces.push(last[0], last[1], pair[0], last[1], pair[1], pair[0]); last = pair; };
        const na = a && [-a[1], a[0]], nb = b && [-b[1], b[0]];
        if (!na || !nb) { if (na || nb) join(put(na || nb, 1)); continue; }
        const sum = [na[0] + nb[0], na[1] + nb[1]], l = Math.hypot(...sum), cos = l / 2;
        if (cos > 0.45) join(put([sum[0] / l, sum[1] / l], 1 / cos)); else { join(put(na, 1)); last = null; join(put(nb, 1)); }
      }
    }
    // (casing below -50: a face that leaves no depth, the pale fan of an angle and the white round a head)
    const NONE = -9, PALE = -99;
    const solid = (points, colour, alpha, casing) => { const ids = points.map((p) => vertex(p, colour, alpha, 0, 99, casing)); for (let i = 2; i < ids.length; i++) faces.push(ids[0], ids[i - 1], ids[i]); };
    const VERTEX = `attribute vec4 aInk; attribute vec3 aLine; uniform vec3 uStage; varying vec4 vInk; varying vec3 vLine;
      void main() { vInk = aInk; vLine = aLine; gl_Position = vec4(position.x / uStage.x * 2.0 - 1.0, 1.0 - position.y / uStage.y * 2.0, position.z, 1.0); }`;
    const FRAGMENT = (rest) => `uniform vec3 uStage; uniform vec2 uWords; varying vec4 vInk; varying vec3 vLine;
      void main() {
        vec2 at = vec2(gl_FragCoord.x, uStage.y * uStage.z - gl_FragCoord.y) / uStage.z;
        if (at.x < uWords.x && at.y > uWords.y) discard;
        float ink = clamp((vLine.y - abs(vLine.x)) * uStage.z + 0.5, 0.0, 1.0), casing = 0.9 * clamp((vLine.z - abs(vLine.x)) * uStage.z + 0.5, 0.0, 1.0);
        float alpha = ink + casing * (1.0 - ink);
        ${rest}
      }`;
    const over = { blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };
    const material = (rest, more) => new THREE.ShaderMaterial({ depthTest: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, uniforms: { uStage: { value: stage }, uWords: { value: column2 } }, vertexShader: VERTEX, fragmentShader: FRAGMENT(rest), ...more });
    return {
      begin() { vertices = []; faces = []; },
      add(shape, { ink: colour, weight, alpha, casing }) {
        const beyond = (half) => (casing > 0 ? half + casing : NONE), paper = [1, 1, 1];
        if (shape.fan) solid(shape.fan, channels(INK.blue), 0.13 * alpha, PALE);
        if (casing > 0) for (const head of shape.heads) solid(headCorners({ ...head, l: head.l + 2 * casing, w: head.w + 1.2 * casing, tip: step(head.tip, head.u, casing) }), paper, 0.9 * alpha, PALE);
        for (const [lines, half] of [[shape.extensions, 0.45], [shape.strokes, weight / 2]]) for (const line of lines) strip(line, colour, alpha, half, beyond(half));
        for (const head of shape.heads) solid(headCorners(head), colour, alpha, 0);
        if (shape.dot) { const ring = (r) => Array.from({ length: 20 }, (unused, i) => step(shape.dot, [Math.cos(i * Math.PI / 10), Math.sin(i * Math.PI / 10)], r)); solid(ring(4), paper, alpha, PALE); solid(ring(2.5), channels(INK.ink), alpha, 0); }
      },
      get digest() { let sum = 0; for (let i = 0; i < vertices.length; i++) sum = (Math.imul(sum, 31) + Math.round(vertices[i] * 4096)) | 0; return vertices.length ? `${vertices.length}:${sum}` : ''; },
      get count() { return faces.length / 3; },
      join(scene) {
        if (ink) return;
        // (among the opaque parts, after them all: a blended material that does not call itself transparent. So a part that refracts shows it too.)
        const draws = [[{ ...over }, 'if (alpha <= 0.002) discard; gl_FragColor = vec4((vInk.rgb * ink + vec3(casing * (1.0 - ink))) / alpha, alpha * vInk.a);', 5],
          [{ colorWrite: false, depthWrite: true }, 'if (vLine.z < -50.0 || vInk.a < 0.02 || ink < 0.5) discard; gl_FragColor = vec4(1.0);', 6]];
        [ink, stamp] = draws.map(([more, rest, order], k) => {
          const mesh = new THREE.Mesh(new THREE.BufferGeometry(), material(rest, more));
          mesh.name = k ? 'tour-ribbons-depth' : 'tour-ribbons'; mesh.renderOrder = order; mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = false; mesh.visible = false; mesh.matrixAutoUpdate = false; mesh.raycast = () => {};
          // (px of whatever it is drawn into: the page's canvas, or the veil pass's own larger one)
          mesh.onBeforeRender = (renderer) => { const target = renderer.getRenderTarget(), { width, height } = context.layout(); stage.set(width, height, (target ? target.width : renderer.getDrawingBufferSize(buffer).x) / width); };
          scene.add(mesh); return mesh;
        });
        ink.userData.own = ink.material;
        mask = material('gl_FragColor = vec4(0.0, 0.0, 0.0, alpha * vInk.a);', { blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor });
      },
      // In the veil pass's picture of the parts, whose last channel says how much each is whitened: none of it under the ink.
      mask(on) { if (!ink?.visible) return; ink.material = on ? mask : ink.userData.own; stamp.visible = !on; },
      warm(renderer, camera) {
        if (!ink) return;
        renderer.compileAsync?.(ink, camera).catch(() => {}); renderer.compileAsync?.(stamp, camera).catch(() => {});
        const small = new THREE.WebGLRenderTarget(1, 1), previous = renderer.getRenderTarget(), sample = new THREE.Mesh(ink.geometry, mask);
        try { renderer.setRenderTarget(small); renderer.compileAsync?.(sample, camera).catch(() => {}); } finally { renderer.setRenderTarget(previous); small.dispose(); }
      },
      // This frame's lines, into the model's picture (which is drawn after this, if anything in it has changed).
      send(beat) {
        if (!ink) return;
        ink.visible = stamp.visible = faces.length > 0;
        const words = beat && column(beat), key = `${this.digest}|${words ? `${words.right},${words.top}` : ''}`;
        if (!faces.length || key === sent) return;
        sent = key; column2.set(words ? words.right : -1, words ? words.top : 1e6);
        const count = vertices.length / 10, need = Math.max(count, faces.length / 3, 64);
        if (need > capacity) {
          capacity = Math.ceil(need * 1.5); geometry?.dispose(); geometry = new THREE.BufferGeometry();
          const attribute = (size) => new THREE.BufferAttribute(new Float32Array(capacity * size), size).setUsage(THREE.DynamicDrawUsage);
          geometry.setAttribute('position', attribute(3)); geometry.setAttribute('aInk', attribute(4)); geometry.setAttribute('aLine', attribute(3)); geometry.setIndex(new THREE.BufferAttribute(new Uint32Array(capacity * 3), 1).setUsage(THREE.DynamicDrawUsage));
          geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 0); geometry.boundingBox = new THREE.Box3(new THREE.Vector3(), new THREE.Vector3()); // (its numbers are px, not places in the scene)
          for (const mesh of [ink, stamp]) { if (mesh.geometry !== geometry && !mesh.geometry.index) mesh.geometry.dispose(); mesh.geometry = geometry; }
        }
        const { position, aInk, aLine } = geometry.attributes;
        for (let i = 0; i < count; i++) { const v = vertices, k = 10 * i; position.setXYZ(i, v[k], v[k + 1], v[k + 2]); aInk.setXYZW(i, v[k + 3], v[k + 4], v[k + 5], v[k + 6]); aLine.setXYZ(i, v[k + 7], v[k + 8], v[k + 9]); }
        geometry.index.array.set(faces);
        for (const attribute of [position, aInk, aLine, geometry.index]) attribute.needsUpdate = true;
        geometry.setDrawRange(0, faces.length);
      },
      dispose() { geometry?.dispose(); for (const mesh of [ink, stamp]) if (mesh) { mesh.removeFromParent(); (mesh.userData.own || mesh.material).dispose(); } mask?.dispose(); },
    };
  })();

  // ---- panels ----
  // How far off its place a panel stands while it comes or goes, px: from past the stage's edge on that side.
  function offset(item, box, f, leaving) {
    const { width, height } = context.layout(), side = (leaving && item.to) || item.from || 'right', k = 1 - f, clear = 24;
    const left = Number(panelClip.getAttribute('x')) || 0;
    return side === 'left' ? [-(box.x + box.w + clear - left) * k, 0] : side === 'top' ? [0, -(box.y + box.h + clear) * k] : side === 'bottom' ? [0, (height - box.y + clear + LABEL_HEAD) * k] : side === 'still' ? [0, 0] : [(width - box.x + clear) * k, 0];
  }
  const figures = new Map();
  function fetchFigure(src) {
    let file = figures.get(src);
    if (!file) {
      const image = new Image();
      figures.set(src, file = { ready: false, failed: false, image });
      image.decoding = 'async'; image.src = new URL(src, document.baseURI).href;
      image.decode().then(() => { file.ready = true; context.invalidate(); }, () => { file.failed = true; console.warn(`[case-tour] Figure unavailable: ${src}. Its beat keeps its words.`); });
    }
    return file;
  }
  // The panel that takes the whole stage in this beat, if one does, and how much of its white is up. A figure whose file is not there
  // covers nothing.
  function whiteOver(beat, t, still, narrow, timed) {
    if (!context.panelOf(beat)?.whole) return null;
    for (const overlayItem of uses[beat.index]) {
      const own = PANELS.has(overlayItem.kind) && forStage(overlayItem, narrow);
      if (own && (own.kind !== 'figure' || fetchFigure(own.src).ready)) { const { draw, out } = timed(own, overlayItem); return { from: draw?.[0] ?? 0, to: out?.[1] ?? Infinity, white: wholeAt({ draw, out }, t, still).white }; }
    }
    return null;
  }
  // How much of something that starts at a moment of the beat is covered: as the model is; all of it if it would only start as the panel
  // comes, or under it (it would show for a moment and go).
  const coverOf = (start = 0) => (!whole ? 0 : start > whole.from - 0.5 && start < whole.to - 0.3 ? 1 : whole.white);
  function paintFigure(key, asked, beat, t, still, narrow) {
    const panel = context.panelOf(beat), file = fetchFigure(asked.src);
    if (!panel || !file.ready) return;
    // (in the file's own proportions, whatever the tour says they are)
    const width = file.image.naturalWidth || asked.width, height = file.image.naturalHeight || asked.height;
    if (Math.abs(width / height * asked.height / asked.width - 1) > 0.005) once(asked.src, `${asked.src} is ${width} x ${height}, not ${asked.width} x ${asked.height}: it is shown as it is, in the room for the other.`);
    const item = { ...(panel.whole ? wholeAt(asked, t, still).item : asked), width, height }, f = drawnAt(item.draw, t, still) * leftAt(item.out, t);
    if (!(f > 0)) return;
    let own = nodes.get(key);
    if (!own) {
      const group = make('g', { 'data-tool': 'figure' }, panels), inner = make('rect', {}, make('clipPath', { id: `${id}-${key.replace(/:/g, '-')}`, clipPathUnits: 'userSpaceOnUse' }, group));
      own = { group, inner, image: null, holder: null, frame: null, label: null };
      own.holder = make('g', { 'clip-path': `url(#${inner.parentNode.id})` }, group);
      own.image = make('image', { class: 'tour-figure', href: item.src, preserveAspectRatio: 'none' }, own.holder);
      own.frame = make('rect', { class: 'tour-figure-frame' }, group);
      own.label = make('text', { class: 'tour-plot-label tour-plot-title tour-figure-label' }, group);
      nodes.set(key, own);
    }
    drawn.add(key); show(own.group, true);
    // (a narrow stage may look closer at a wide figure's parts in turn: item.look)
    const span = narrow && !still ? lookAt(item.look, t) : [0, 1], share = span[1] - span[0], box = figureBox(panel, item, narrow || item.place === 'alone', span), move = offset(item, box, f, Boolean(item.out && t >= item.out[0]));
    set(own.group, 'transform', `translate(${move[0].toFixed(1)} ${move[1].toFixed(1)})`); fade(own.group, still ? 1 : f * 3);
    letter(own.label, words(item.label)); show(own.label, true); set(own.label, 'x', box.x); set(own.label, 'y', box.y - 6);
    for (const node of [own.inner, own.frame]) { set(node, 'x', box.x); set(node, 'y', box.y); set(node, 'width', box.w); set(node, 'height', box.h); }
    set(own.image, 'x', box.x - span[0] / share * box.w); set(own.image, 'y', box.y); set(own.image, 'width', box.w / share); set(own.image, 'height', box.h);
    painted.push({ kind: 'figure', f, box, move, src: item.src, span, scale: box.k, panel });
  }

  function paintChart(key, asked, beat, t, still) {
    const panel = context.panelOf(beat);
    if (!panel) return;
    const item = panel.whole ? wholeAt(asked, t, still).item : asked, f = drawnAt(item.draw, t, still), left = leftAt(item.out, t);
    if (!(f > 0) || !(left > 0)) return;
    let own = nodes.get(key);
    if (!own) {
      const group = make('g', { 'data-tool': 'chart' }, panels);
      own = { group, named: new Map() };
      nodes.set(key, own);
    }
    const node = (name, tag, className) => { let made = own.named.get(name); if (!made) { made = make(tag, { class: className }, own.group); own.named.set(name, made); } return made; };
    const text = (name, value, x, y, anchor, className, opacity) => { const made = node(name, 'text', `tour-plot-label ${className}`.trim()); letter(made, value); set(made, 'x', x); set(made, 'y', y); set(made, 'text-anchor', anchor); fade(made, opacity); return made; };
    const path = (name, d, className, opacity = 1) => { const made = node(name, 'path', className); set(made, 'd', d); fade(made, opacity); return made; };
    const circle = (name, x, y, r, style, opacity = 1) => { const made = node(name, 'circle', ''); set(made, 'cx', x); set(made, 'cy', y); set(made, 'r', Math.max(0, r)); if (made.dataset.look !== style) { made.dataset.look = style; made.style.cssText = style; } fade(made, opacity); return made; };
    drawn.add(key); show(own.group, true); fade(own.group, left);
    // The rows above the plot: what it is, what kind of numbers these are, what goes up the side.
    const { x: X, y: Y } = item, tags = list(item.tags).map(words), size = Math.min(panel.h, LABEL_HEAD + 30 + panel.w * (item.tall || 0.74)), top = panel.y + (panel.h - size) / 2;
    const seen = (from, to) => smooth((f - from) / (to - from)), a = seen(0, 0.25);
    text('title', words(item.label), panel.x, top + 12, 'start', 'tour-plot-title', a);
    if (tags.length) text('tags', tags.join(' · '), panel.x, top + 27, 'start', 'tour-plot-tick', a);
    const row = top + (tags.length ? 27 : 12) + 17, spell = (axis, value) => words((axis.names || axis.ticks.names)?.[value]) || (axis.digits === undefined ? String(value) : value.toFixed(axis.digits));
    text('y-label', words(Y.label), panel.x, row, 'start', '', a);
    const wide = Math.max(...Y.ticks.map((value) => spell(Y, value).length)) * 6.4 + 7;
    const box = { x: panel.x + wide, y: row + 10, w: panel.w - wide - 10, h: 0 }; box.h = top + size - 34 - box.y;
    const px = (value) => box.x + (value - X.from) / (X.to - X.from) * box.w, py = (value) => box.y + box.h - (value - Y.from) / (Y.to - Y.from) * box.h;
    path('grid', Y.ticks.filter((value) => value > Y.from).map((value) => `M${box.x.toFixed(1)} ${py(value).toFixed(1)}h${(box.w * a).toFixed(1)}`).join(''), 'tour-plot-grid');
    path('axes', `M${box.x.toFixed(1)} ${(box.y + box.h - box.h * a).toFixed(1)}V${(box.y + box.h).toFixed(1)}h${(box.w * a).toFixed(1)}`, 'tour-plot-axis');
    for (const value of Y.ticks) text(`y-${value}`, spell(Y, value), box.x - 5, py(value) + 4, 'end', 'tour-plot-tick', a);
    for (const value of X.ticks) text(`x-${value}`, spell(X, value), px(value), box.y + box.h + 14, 'middle', 'tour-plot-tick', a);
    text('x-label', words(X.label), box.x + box.w, box.y + box.h + 30, 'end', '', a);
    // The limits, each along its own line, its name beside it.
    // A name stands where the fewest points, limits and names are under it, the place asked for first; chosen from the whole
    // chart, never from how much of it is drawn, so it does not move.
    const kept = item.points.map(([vx, vy]) => [px(vx) - 5, py(vy) - 5, px(vx) + 5, py(vy) + 5]);
    const settle = (node, w, places) => {
      let best = null;
      for (const [x0, y1] of places) {
        const out = x0 < box.x + 2 || x0 + w > panel.x + panel.w || y1 - 9 < box.y - 1 || y1 > box.y + box.h - 2;
        const cost = (out ? 100 : 0) + kept.reduce((sum, [a, b, c, d]) => sum + (x0 - 2 < c && x0 + w + 2 > a && y1 - 10 < d && y1 + 3 > b ? 1 : 0), 0);
        if (!best || cost < best.cost) best = { x0, y1, cost };
        if (!cost) break;
      }
      set(node, 'x', best.x0); set(node, 'y', best.y1); kept.push([best.x0, best.y1 - 10, best.x0 + w, best.y1 + 3]);
    };
    for (const limit of list(item.limits)) kept.push(limit.axis === 'x' ? [px(limit.at), box.y, px(limit.at), box.y + box.h] : [box.x, py(limit.at), box.x + box.w, py(limit.at)]);
    list(item.limits).forEach((limit, k) => {
      const u = seen(0.25, 0.45), across = limit.axis === 'x', at = across ? px(limit.at) : py(limit.at);
      path(`limit-${k}`, u > 0 ? (across ? `M${at.toFixed(1)} ${(box.y + box.h).toFixed(1)}v${(-box.h * u).toFixed(1)}` : `M${box.x.toFixed(1)} ${at.toFixed(1)}h${(box.w * u).toFixed(1)}`) : '', 'tour-plot-ideal');
      if (!limit.label) return;
      const made = own.named.get(`limit-label-${k}`) || text(`limit-label-${k}`, words(limit.label), box.x, box.y, 'start', 'tour-plot-tick', 0), w = textWidth(made), left = limit.side ? limit.side === 'left' : across && at > box.x + 0.6 * box.w;
      const sides = across ? [at + 6, at - 6 - w] : [box.x + box.w - w, box.x + 5], rows = across ? [box.y + 9, box.y + box.h - 6, box.y + box.h / 2] : [at - 5, at + 13];
      made.style.fill = INK.ink; fade(made, seen(0.38, 0.48)); if (left) sides.reverse();
      settle(made, w, rows.flatMap((y) => sides.map((x) => [x, y])));
    });
    // The points, one after the other; those that miss a limit turn hollow in their own window; one may be picked out.
    const hollow = new Set(list(item.hollow?.points)), empty = item.hollow ? drawnAt(item.hollow.at, t, still) : 0, n = item.points.length, run = clamp01((f - 0.45) / 0.55) * (n + 2);
    const pick = item.pick, picked = pick ? drawnAt(pick.at, t, still) * leftAt(pick.out, t) : 0, dots = [];
    if (pick) {
      const [vx, vy] = item.points[pick.point], x = px(vx), y = py(vy);
      path('guides', picked > 0 ? `M${x.toFixed(1)} ${(y + 9).toFixed(1)}V${mix(y + 9, box.y + box.h, picked).toFixed(1)}M${(x - 9).toFixed(1)} ${y.toFixed(1)}H${mix(x - 9, box.x, picked).toFixed(1)}` : '', 'tour-plot-axis', picked);
    }
    item.points.forEach(([vx, vy, big = 1], i) => { // (big: a point's size against the others, for two that share a place)
      const u = smooth((run - i) / 2), x = px(vx), y = py(vy), open = hollow.has(i) ? empty : 0;
      circle(`ring-${i}`, x, y, 4.4 * big * u, 'fill:#fff;stroke:#0072bd;stroke-width:1.6px', u > 0 ? 1 : 0);
      circle(`dot-${i}`, x, y, 4.4 * big * u * (1 - open), 'fill:#0072bd;stroke:none', u > 0 ? 1 : 0);
      dots.push({ x, y, shown: u, open });
    });
    // (hollow.label: what a hollow point means, beside a small one at the right end of the first row, there as the points turn hollow)
    if (item.hollow?.label) {
      const made = text('hollow-label', words(item.hollow.label), box.x + box.w, row, 'end', 'tour-plot-tick', empty); made.style.fill = INK.ink;
      circle('hollow-key', box.x + box.w - textWidth(made) - 8, row - 4, 3.6, 'fill:#fff;stroke:#0072bd;stroke-width:1.6px', empty);
    }
    if (pick) {
      const { x, y } = dots[pick.point];
      circle('pick', x, y, mix(4.4, 9, picked), 'fill:none;stroke:#111316;stroke-width:1.4px', picked);
      if (pick.label) {
        const made = own.named.get('pick-label') || text('pick-label', words(pick.label), x, y, 'start', 'tour-plot-title', 0), w = textWidth(made);
        fade(made, picked);
        settle(made, w, [[12, -7], [-12 - w, -7], [12, 15], [-12 - w, 15], [-w / 2, -14], [-w / 2, 23], [-12 - w, 4], [12, 4]].map(([dx, dy]) => [x + dx, y + dy]));
      }
    }
    painted.push({ kind: 'chart', f, left, panel, plot: box, dots, picked });
  }

  // ---- one even colour, and its scale ----
  const tinted = new Map(); // part name -> { part, own, copy, uniforms }
  let dressed = null;
  function dress(model) {
    if (!model || dressed === model) return;
    undress(); dressed = model; built = 0;
    for (const name of tintNames) if (!model.byName.has(name)) console.warn(`[case-tour] No part ${name} to tint.`);
    dressParts();
  }
  // (a part from one of the tour's own files is dressed when its file is there: until then its place is held by a stub)
  const tintNames = new Set(timeline.beats.flatMap((beat) => (beat.tints || []).flatMap((tint) => tint.parts)));
  let built = 0;
  function dressParts() {
    if (!dressed || built === dressed.parts.length) return;
    built = dressed.parts.length; clearGhosts();
    for (const name of tintNames) {
      const part = dressed.byName.get(name);
      if (!part || part.stub || tinted.has(name)) continue;
      const uniforms = { uTourTint: { value: new THREE.Color(1, 1, 1) }, uTourTintMix: { value: 0 } }, own = part.object.material;
      const copies = list(own).map((material) => context.dressed(material, 'tour-tint', (shader) => {
        Object.assign(shader.uniforms, uniforms);
        // (the page's own colours, after everything three.js does to them: a face turned to the viewer has the scale's colour, the others are a little darker)
        shader.fragmentShader = shader.fragmentShader.replace('void main() {', 'uniform vec3 uTourTint;\nuniform float uTourTintMix;\nvoid main() {')
          .replace(/\}\s*$/, '\tgl_FragColor.rgb = mix(gl_FragColor.rgb, uTourTint * min(1.0, 0.64 + 0.4615 * max(dot(normalize(normal), vec3(0.3, 0.55, 0.78)), 0.0)), uTourTintMix);\n}\n');
      }));
      const fading = part.fadeMaterial, copy = part.object.material = Array.isArray(own) ? copies : copies[0];
      if (part.baseMaterial === own) { part.baseMaterial = copy; part.fadeMaterial = undefined; } // (the engine makes the see-through one again, from this)
      tinted.set(name, { part, own, copies, uniforms, fading });
    }
  }
  function undress() {
    for (const { part, own, copies, fading } of tinted.values()) {
      if (list(part.object.material).some((material) => copies.includes(material))) part.object.material = own;
      if (list(part.baseMaterial).some((material) => copies.includes(material))) { part.fadeMaterial?.dispose(); part.baseMaterial = own; part.fadeMaterial = fading; }
      for (const copy of copies) copy.dispose();
    }
    tinted.clear(); clearGhosts(); dressed = null;
  }
  function applyTints(beat, t, still) {
    for (const { uniforms } of tinted.values()) uniforms.uTourTintMix.value = 0;
    let digest = '';
    for (const tint of beat?.tints || []) {
      const now = tintAt(tint, t, still);
      if (!(now.cover > 0)) continue;
      for (const name of tint.parts) { const own = tinted.get(name); if (!own) continue; own.uniforms.uTourTint.value.setRGB(...now.colour); own.uniforms.uTourTintMix.value = now.cover; }
      digest += `${now.colour},${now.cover};`;
    }
    return digest;
  }
  const bars = new Map();
  function barOf(ramp) { // (a picture, not a gradient: the first gradient a page paints holds two frames up)
    const key = ramp.join();
    if (!bars.has(key)) {
      const canvas = document.createElement('canvas'), n = 150, pen = (canvas.width = n, canvas.height = 1, canvas.getContext('2d', { willReadFrequently: true })), row = pen.createImageData(n, 1);
      for (let i = 0; i < n; i++) { rampColour(ramp, [0, 1], i / (n - 1)).forEach((v, c) => { row.data[4 * i + c] = Math.round(v * 255); }); row.data[4 * i + 3] = 255; }
      pen.putImageData(row, 0, 0); bars.set(key, canvas.toDataURL('image/png'));
    }
    return bars.get(key);
  }
  // Where a beat's scale stands, and its size. (a phone's, over the model with a panel: from the panel's own left edge)
  function scalePlace(item, beat, narrow) {
    const given = context.panelOf(beat)?.scale, { x, y } = given || context.legendPlace(narrow, beat);
    return { x, y: y - (narrow && item.band && !given ? 8 : 0), W: narrow ? 150 : 170 };
  }
  const SCALE_GAP = 12; // the least room between two numbers in a row, px
  function paintScale(key, item, beat, t, still, narrow) {
    const f = drawnAt(item.draw, t, still) * leftAt(item.out, t), seen = f * (1 - coverOf(item.draw?.[0])), tint = beat.tints?.[item.tint || 0];
    if (!(seen > 0) || !tint) return;
    let own = nodes.get(key);
    if (!own) {
      const group = make('g', { 'data-tool': 'scale' }, scales), text = () => make('text', { class: 'tour-legend-label' }, group);
      own = { group, title: text(), bar: make('image', { preserveAspectRatio: 'none', href: barOf(tint.ramp) }, group), edge: make('rect', { class: 'tour-legend-bar', fill: 'none' }, group),
        band: make('path', {}, group, 'fill:none;stroke:#111316;stroke-width:1.4px'), needleHalo: make('path', {}, group, 'fill:none;stroke:#fff;stroke-width:5px'), needle: make('path', {}, group, 'fill:none;stroke:#111316;stroke-width:2px'), texts: list(item.ticks).map(text), bandLabel: text() };
      nodes.set(key, own);
    }
    drawn.add(key); show(own.group, true); fade(own.group, seen);
    const { x, y, W } = scalePlace(item, beat, narrow), top = y + 8, at = (value) => x + W * clamp01((value - tint.range[0]) / (tint.range[1] - tint.range[0])), value = tintAt(tint, t, still).value;
    letter(own.title, words(item.label)); set(own.title, 'x', x); set(own.title, 'y', y);
    for (const node of [own.bar, own.edge]) { set(node, 'x', x); set(node, 'y', top); set(node, 'width', W); set(node, 'height', 8); }
    const row = list(item.ticks).map((tick, k) => {
      const node = own.texts[k]; letter(node, words(tick));
      const w = textWidth(node), a = at(tick.at ?? (k ? tint.range[1] : tint.range[0]));
      return { node, w, x0: Math.max(x, Math.min(x + W - w, a - w / 2)) };
    });
    const taken = [], free = (x0, w) => !taken.some(([from, to]) => x0 < to + SCALE_GAP && x0 + w > from - SCALE_GAP);
    for (const { node, x0, w } of [row[0], ...row.slice(1).reverse()].filter(Boolean)) { // (its ends first, then what has room between them)
      const on = free(x0, w);
      set(node, 'x', x0); set(node, 'y', top + (item.band ? 26 : 21)); fade(node, on ? 1 : 0);
      if (on) taken.push([x0, x0 + w]);
    }
    if (item.band) {
      const [a, b] = [item.band.from, item.band.to].map(at), label = words(item.band.label); letter(own.bandLabel, label);
      const w = textWidth(own.bandLabel), middle = (a + b) / 2, inside = (x0) => Math.max(x, Math.min(x + W - w, x0));
      // Under its bracket, in the numbers' own row; where a number is too near, at the end of a line out of the bracket, beside the bar.
      const under = [0, -4, 4, -8, 8].map((by) => inside(middle - w / 2 + by)).find((x0) => free(x0, w) && x0 + w / 2 > a - 2 && x0 + w / 2 < b + 2), out = label && under === undefined;
      set(own.band, 'd', `M${a.toFixed(1)} ${top + 11}v3H${b.toFixed(1)}v-3${out ? `m0 3H${x + W + 8}` : ''}`);
      set(own.bandLabel, 'x', out ? x + W + 12 : under ?? middle); set(own.bandLabel, 'y', top + (out ? 18 : 26));
    }
    const needle = item.needle === false ? '' : `M${at(value).toFixed(1)} ${(top - 2).toFixed(1)}v12`;
    set(own.needle, 'd', needle); set(own.needleHalo, 'd', needle);
    painted.push({ kind: 'scale', f: seen, value, x, y, width: W, at: at(value), colour: tintAt(tint, t, still).colour });
  }

  // ---- pale copies ----
  let ghosts = null, ghostMaterial = null;
  function clearGhosts() { for (const entry of ghosts || []) for (const mesh of entry.meshes) { mesh.removeFromParent(); mesh.dispose(); const at = dressed?.unlined.indexOf(mesh) ?? -1; if (at >= 0) dressed.unlined.splice(at, 1); } ghosts = null; }
  function buildGhosts() {
    if (ghosts || !dressed) return;
    ghosts = [];
    ghostMaterial ||= new THREE.ShaderMaterial({ side: THREE.DoubleSide, toneMapped: false,
      vertexShader: `varying vec3 vN; varying float vShown;
        void main() {
          mat4 own = modelViewMatrix * instanceMatrix;
          vN = normalize(mat3(own) * normal); vShown = instanceColor.r;
          gl_Position = projectionMatrix * own * vec4(position, 1.0);
          // (behind everything the live model draws, whichever way it has turned since; a later copy stands before an earlier one)
          float depth = gl_Position.z / gl_Position.w, band = 0.004;
          gl_Position.z = (1.0 - band * (0.5 + instanceColor.g) + 0.45 * band * clamp(depth, -1.0, 1.0)) * gl_Position.w;
        }`,
      fragmentShader: `varying vec3 vN; varying float vShown;
        void main() {
          vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0);
          float light = max(dot(n, normalize(vec3(0.3, 0.55, 0.78))), 0.0), rim = smoothstep(0.55, 1.0, 1.0 - abs(n.z));
          vec3 pale = mix(vec3(0.835, 0.855, 0.872), vec3(0.945, 0.955, 0.963), light) - 0.10 * rim;
          gl_FragColor = vec4(mix(vec3(1.0), pale, vShown), 1.0);
        }` });
    timeline.beats.forEach((beat) => (beat.ghosts || []).forEach((spec, index) => {
      const poses = spec.poses ? spec.poses.map((channels) => context.poseWith(channels, beat.holdTime)) : list(spec.at).map((local) => context.poseAt(beat.start + local));
      const named = (part, names) => names.includes(part.name) || names.includes(part.group);
      const parts = dressed.parts.filter((part) => !part.spec?.instances && !part.spec?.positions && (spec.parts ? named(part, spec.parts) : !part.spec || part.kit) && !(spec.except && named(part, spec.except)));
      const meshes = [];
      for (const part of parts) {
        const places = poses.map((pose) => context.placeOf(part, pose)), mesh = new THREE.InstancedMesh(part.object.geometry, ghostMaterial, poses.length);
        places.forEach((matrix, i) => mesh.setMatrixAt(i, matrix || new THREE.Matrix4().makeScale(0, 0, 0)));
        mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(3 * poses.length), 3);
        mesh.name = `tour-copy-${part.name}`; mesh.castShadow = false; mesh.receiveShadow = false; mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.visible = false; mesh.raycast = () => {};
        part.object.parent.add(mesh); meshes.push(mesh); dressed.unlined.push(mesh); // (no line and no veil: the engine's lines pass over them)
      }
      ghosts.push({ beat: beat.index, index, spec, count: poses.length, meshes, shown: '' });
    }));
  }
  function applyGhosts(beat, t, still) {
    if (!ghosts && !beat?.ghosts?.length) return '';
    buildGhosts();
    let digest = '';
    for (const entry of ghosts || []) {
      const { spec, count, meshes } = entry, on = beat && entry.beat === beat.index, times = list(spec.at);
      const shown = on ? Array.from({ length: count }, (unused, i) => (spec.strength ?? 1) * drawnAt(spec.draw ? [spec.draw[0], spec.draw[1]] : [times[i] ?? 0, (times[i] ?? 0) + 0.3], t, still) * leftAt(spec.out, t)) : [];
      const any = shown.some((v) => v > 0), key = shown.map((v) => v.toFixed(4)).join();
      for (const mesh of meshes) {
        mesh.visible = any;
        if (!any || key === entry.shown) continue;
        // (a copy not there yet is not drawn at all: white on white it would still stand in front of another)
        shown.forEach((v, i) => { mesh.instanceColor.setXYZ(i, v, i, 0); }); mesh.instanceColor.needsUpdate = true;
      }
      if (any && key !== entry.shown) for (const mesh of meshes) { const first = shown.findIndex((v) => v > 0), last = shown.length - [...shown].reverse().findIndex((v) => v > 0); mesh.count = first === 0 ? last : count; }
      if (any) { entry.shown = key; digest += `${entry.beat}:${entry.index}=${key};`; }
    }
    return digest;
  }

  // A word to the tour's author, once: the page goes on without the piece.
  const told = new Set(), once = (key, message) => { if (!told.has(key)) { told.add(key); console.warn(`[case-tour] ${message}`); } };
  // The part names a beat's marks and copies give, looked for when the beat is first shown (its parts are all there then).
  function nameCheck(beat) {
    if (!dressed || told.has(`names:${beat.index}`)) return;
    told.add(`names:${beat.index}`);
    const known = (name) => dressed.byName.has(name) || dressed.parts.some((part) => part.group === name);
    const aims = uses[beat.index].filter((item) => item.kind === 'mark').flatMap((item) => itemsOf(item, context.narrow())).flatMap((item) => [item.on, ...aimsOf(item).map((aim) => aim?.name)]);
    for (const name of new Set([...aims, ...(beat.ghosts || []).flatMap((spec) => [...(spec.parts || []), ...(spec.except || [])])])) if (name && !known(name)) console.warn(`[case-tour] ${beat.id}: no part ${name}.`);
  }

  let digest = '', awake = false, gone = false, current = null, whole = null, cover = 0;
  const hides = uses.some((items) => items.some((item) => item.kind === 'mark' && [false, true].some((narrow) => itemsOf(item, narrow).some((one) => one.hide))));
  function wake(renderer, camera) {
    awake = true;
    const idle = typeof requestIdleCallback === 'function' ? (fn) => requestIdleCallback(fn, { timeout: 1500 }) : (fn) => setTimeout(fn, 60);
    // (after the first picture, one thing at a time: the programs asked for, the figures fetched and decoded, before their beats)
    const jobs = [];
    if (hides) jobs.push(() => ribbons.warm(renderer, camera));
    if (timeline.beats.some((beat) => beat.ghosts?.length)) jobs.push(() => { buildGhosts(); const sample = ghosts?.find((entry) => entry.meshes.length)?.meshes[0]; if (sample) renderer.compileAsync?.(sample, camera).catch(() => {}); });
    for (const src of new Set(uses.flat().filter((item) => item.kind === 'figure').flatMap((item) => [item.src, ...(item.phone?.src ? [item.phone.src] : [])]))) jobs.push(() => fetchFigure(src));
    const next = () => { if (gone || !jobs.length) return; jobs.shift()(); idle(next); };
    idle(next);
  }
  return {
    dress,
    room: (beat, zone, width, height) => panelRoom(beat, { zone, width, height }),
    // The part of a frame that is in the model's own picture (before it is drawn, and before it is known whether it changed).
    stage(tourState, scene) {
      const off = tourState.free || tourState.ended, beat = off ? null : context.beatAt(tourState.t), local = beat ? tourState.t - beat.start : 0;
      dressParts();
      if (hides && scene) ribbons.join(scene);
      digest = applyTints(beat, local, tourState.still) + applyGhosts(beat, local, tourState.still);
    },
    // The page's layer over it.
    paint(tourState, camera, pose) {
      const off = tourState.free || tourState.ended, beat = off ? null : context.beatAt(tourState.t);
      current = beat; ribbons.begin(); painted = []; drawn = new Set(); whole = null; cover = 0;
      if (beat && uses[beat.index].length) {
        const t = tourState.t - beat.start, still = tourState.still, narrow = context.narrow(), { width, height } = context.layout(), words = column(beat);
        set(markClip, 'd', words ? `M0 0H${width}V${height}H${words.right.toFixed(1)}V${words.top.toFixed(1)}H0Z` : `M0 0H${width}V${height}H0Z`);
        set(panelClip, 'x', words ? words.right : 0); set(panelClip, 'y', 0); set(panelClip, 'width', width); set(panelClip, 'height', height);
        // (the engine has put the overlay's own windows on the tour's clock; what an item or a phone's version says itself is still in
        // seconds into the beat, as all of this file is)
        const timed = (item, overlayItem) => { const window = (name) => (item[name] && item[name] === overlayItem[name] ? item[name].map((v) => v - beat.start) : item[name]); return { ...item, draw: window('draw'), out: window('out') }; };
        whole = whiteOver(beat, t, still, narrow, timed); cover = whole?.white || 0;
        if (cover > 0) { set(white, 'width', width); set(white, 'height', height); fade(white, cover); }
        nameCheck(beat);
        // (each by itself: one that cannot be drawn is left out and told of, never the whole frame with it)
        const alone = (key, kind, draw) => { try { draw(); } catch (error) { drawn.delete(key); once(key, `${beat.id}: a ${kind} cannot be drawn and is left out (${error.message}).`); } };
        uses[beat.index].forEach((overlayItem, k) => {
          const key = `${beat.index}:${k}`, own = overlayItem.kind !== 'mark' && forStage(overlayItem, narrow), item = own && timed(own, overlayItem);
          if (overlayItem.kind === 'mark') itemsOf(overlayItem, narrow).forEach((one, j) => alone(`${key}:${j}`, 'mark', () => paintMark(`${key}:${j}`, `${k}:${j}`, timed(one, overlayItem), beat, t, still, camera, pose, narrow, 1000 * k + j)));
          else if (item) alone(key, item.kind, () => (item.kind === 'figure' ? paintFigure(key, item, beat, t, still, narrow) : item.kind === 'chart' ? paintChart(key, item, beat, t, still) : paintScale(key, item, beat, t, still, narrow)));
        });
      }
      for (const [key, own] of nodes) if (!drawn.has(key)) { show(own.group, false); if (own.label) show(own.label, false); }
      show(white, cover > 0); // (every time, so that no beat keeps an earlier one's)
      ribbons.send(beat);
      state = tourState;
    },
    // How much of the model a panel that takes the whole stage has covered: the engine's own leader goes with it.
    covered: () => (current ? coverOf(current.leaderIn - current.start) : 0),
    signature: () => `${digest}|${ribbons.digest}`,
    // The veil pass (parts a beat is not about, whitened) asks for the hidden marks' places, so that it leaves their ink alone.
    masked: (on) => ribbons.mask(on),
    // Once a picture is drawn.
    after({ renderer, camera }) { if (!awake) wake(renderer, camera); },
    // QA (window.__caseTourRender.toolState): what was drawn last.
    report: () => ({ t: state.t, beat: current?.id || null, painted, cover, ribbons: ribbons.count, words: current ? column(current) : null,
      tints: [...tinted].map(([name, own]) => ({ name, cover: own.uniforms.uTourTintMix.value, colour: own.uniforms.uTourTint.value.toArray() })),
      ghosts: (ghosts || []).map((entry) => ({ beat: timeline.beats[entry.beat].id, name: entry.meshes[0]?.name.replace('tour-copy-', ''), copies: entry.count, parts: entry.meshes.length, visible: entry.meshes.some((mesh) => mesh.visible), shown: entry.shown, matrices: entry.meshes.slice(0, 1).map((mesh) => [...mesh.instanceMatrix.array]) })),
      figures: Object.fromEntries([...figures].map(([src, file]) => [src, file.failed ? 'failed' : file.ready ? 'ready' : 'loading'])) }),
    dispose() { gone = true; undress(); ghostMaterial?.dispose(); ribbons.dispose(); layer.remove(); },
  };
}

export const toolkit = Object.freeze({ strings, say, conflicts, director });
