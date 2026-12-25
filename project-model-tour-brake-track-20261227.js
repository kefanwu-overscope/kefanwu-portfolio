// The course under the brake tour's live curve (new-tours-20261225, the owner's words: put the track map there, with a point that shows
// where the car is and whether it brakes or takes a corner). For project-model-tour-brake-heat-20261223.js; nothing else asks for this file.
// The line is our own, along the published map of the Michigan 2024 endurance course; the simulated lap lies on it segment by segment
// (assets/model-tour/brake-track-20261227/: track.js, provenance.json). Everything here is a function of the tour's time alone.
import { LINE, SEGMENTS } from './assets/model-tour/brake-track-20261227/track.js';

const smooth = (u) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
// ---- the line, m ----
const POINTS = []; for (let i = 0, x = 0, y = 0, far = 0; i < LINE.length; i += 2) { x += LINE[i]; y += LINE[i + 1]; if (i) far += Math.hypot(LINE[i], LINE[i + 1]) / 10; POINTS.push([x / 10, y / 10, far]); }
export const LONG = POINTS.at(-1)[2], SIZE = [0, 1].map((k) => Math.max(...POINTS.map((p) => p[k])));
// ---- the simulated lap on it ----
export const TRACK_LAP = SEGMENTS.reduce((sum, [, model]) => sum + model, 0);
const ENDS = []; { let model = 0, line = 0; for (const [corner, a, b] of SEGMENTS) ENDS.push({ corner: Boolean(corner), from: model, to: model += a, at: line, end: line += b }); ENDS.at(-1).end = LONG; }
export const segmentAt = (metres) => ENDS.find(({ to }) => metres < to) || ENDS.at(-1);
// From metres of the simulated lap to metres along the line: even within a segment.
export const alongLine = (metres) => { const { from, to, at, end } = segmentAt(metres); return at + (end - at) * Math.max(0, Math.min(1, (metres - from) / (to - from))); };
const before = (far) => { let a = 0, b = POINTS.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (POINTS[m][2] <= far) a = m; else b = m; } return a; };
export const placeAt = (far) => { const i = before(far), [x, y, s] = POINTS[i], [X, Y, S] = POINTS[i + 1], u = Math.max(0, Math.min(1, (far - s) / (S - s))); return [x + (X - x) * u, y + (Y - y) * u]; };
export const stretch = (from, to) => [placeAt(from), ...POINTS.filter(([, , s]) => s > from && s < to).map(([x, y]) => [x, y]), placeAt(to)];

// ---- what the car is doing, in one word ----
// doing(t): 'braking', 'cornering' or 'straight' at a moment of the film: braking where the model brakes, else its own kind of segment.
// What passes too quickly to be read (under BRIEF of a second) goes with what it stands among, so that the word never flickers.
const BRIEF = 0.16;
export function wordsOf(doing, from, to) {
  const step = 0.005, raw = [];
  for (let k = 0; from + k * step < to; k++) { const t = from + k * step, word = doing(t); if (raw.at(-1)?.word === word) raw.at(-1).to = t + step; else raw.push({ word, from: t, to: t + step }); }
  const out = [];
  for (let i = 0; i < raw.length;) {
    if (raw[i].to - raw[i].from >= BRIEF) { out.push({ ...raw[i] }); i += 1; continue; }
    const start = raw[i].from, sums = { braking: 0, cornering: 0, straight: 0 }; let j = i;
    while (j < raw.length && raw[j].to - raw[j].from < BRIEF) { sums[raw[j].word] += raw[j].to - raw[j].from; j += 1; }
    const end = raw[j - 1].to, word = ['braking', 'cornering', 'straight'].reduce((a, b) => (sums[b] > sums[a] + step ? b : a)), next = raw[j];
    if (end - start < 0.05 && next) next.from = start; else { const till = next && end - start < BRIEF && next.to - next.from > 2 * BRIEF ? start + BRIEF : end; out.push({ word, from: start, to: till }); if (next) next.from = till; }
    i = j;
  }
  return out.filter((one, i) => { const last = out[i - 1]; if (last?.word === one.word) { one.from = last.from; } return out[i + 1]?.word !== one.word; });
}
// ---- where the point is, all through the film ----
// Metres along the line since the first start, lap after lap. real(t) is the run's own; between `from` and `to`, where the run's laps go by too
// fast for the eye, the point drives about `rounds` laps instead, at one calm pace: it leaves the run's motion at
// `from` and is back on it at `to`, with the run's place and pace at both ends (its pace eases over `ease` seconds after and before them).
export function drive(real, { from, to, rounds, ease: [up, down] }) {
  const h = 1e-3, paceAt = (t, way) => (real(t + way * h) - real(t)) / (way * h), start = real(from), goal = Math.floor(start / LONG) * LONG + rounds * LONG + real(to) % LONG;
  const a = paceAt(from, -1), b = paceAt(to, 1), pace = (goal - start - (a * up + b * down) / 2) / (to - from - (up + down) / 2), shift = goal - real(to);
  // (the area under a smooth step from 0 to u)
  const area = (u) => u * u * u * (1 - u / 2), rise = (u) => { u = Math.max(0, Math.min(1, u)); return area(u); };
  const at = (t) => {
    if (t <= from) return real(t); if (t >= to) return real(t) + shift;
    const s = Math.min(t - from, up), first = a * s + (pace - a) * up * rise(s / up), mid = pace * Math.max(0, Math.min(t, to - down) - from - up), last = Math.max(0, t - (to - down));
    return start + first + mid + pace * last + (b - pace) * down * rise(last / down);
  };
  return Object.freeze({ at, pace, from, to, a, b });
}
// How much the word and the speed are there: they rest while the laps run by, and go when the run is over.
export const toldAt = (t, { rest: [a, b], back: [c, d], over: [e, f] }) => Math.max(1 - smooth((t - a) / (b - a)), smooth((t - c) / (d - c))) * (1 - smooth((t - e) / (f - e)));

// ---- the drawing ----
// Heights in the panel, px from its top: name and lap count, the line, the word; `foot` is where the curve's own part begins. The lowest
// panel (a 320 px phone) has one row less: there the word stands in the name's place, and the name comes when the word goes.
const INSET = 7, TAIL = 0.11;
export function trackRoom(panel, small) {
  const k = (panel.w - 2 * INSET) / SIZE[0], top = panel.y + (small ? 18 : 34), high = SIZE[1] * k, name = panel.y + (small ? 10 : 12), word = small ? name : top + high + 32;
  return { x: panel.x + INSET, y: top, k, high, name, word, foot: small ? top + high + 4 : word + 14 };
}
const path = (points, { x, y, k }) => points.map(([a, b], i) => `${i ? 'L' : 'M'}${(x + a * k).toFixed(1)} ${(y + b * k).toFixed(1)}`).join('');
const SHADE = { fill: 'none', stroke: '#505b66', 'stroke-opacity': 0.3 };

// state: { far (m along the line since the first start), fast (0 to 1: how much of a trail), pace (m/s of film), lap (whole laps before it), laps,
// brakings: [[from, to] m], colour, kmh, word, told (0 to 1) }. The point itself is always there.
export function paintTrack({ node, set, fade, letter }, panel, small, labels, state) {
  const room = trackRoom(panel, small), wide = small ? 8 : 11, far = state.far % LONG, dot = placeAt(far), [x, y] = [room.x + dot[0] * room.k, room.y + dot[1] * room.k];
  set(letter(node('track-laps', 'text', { class: 'tour-plot-label', 'text-anchor': 'end' }), `Lap ${Math.min(state.laps, state.lap + 1)} of ${state.laps}`), { x: panel.x + panel.w, y: room.name });
  // the brakings on the line itself, in the grey they have over the curve; the course; what has been driven of it; its start
  set(node('track-brakings', 'path', { ...SHADE, 'stroke-linejoin': 'round' }), { d: state.brakings.map(([a, b]) => path(stretch(alongLine(a), alongLine(b)), room)).join(''), 'stroke-width': wide });
  set(node('track-line', 'path', { fill: 'none', stroke: '#aab3bb', 'stroke-width': small ? 1.6 : 2, 'stroke-linejoin': 'round' }), { d: `${path(stretch(0, LONG), room)}Z` });
  set(node('track-driven', 'path', { fill: 'none', stroke: '#111316', 'stroke-width': small ? 1.6 : 2, 'stroke-linejoin': 'round' }), { d: state.far >= LONG ? `${path(stretch(0, LONG), room)}Z` : path(stretch(0, Math.max(0.1, far)), room) });
  set(node('track-start', 'path', { fill: 'none', stroke: '#111316', 'stroke-width': 2 }), { d: `M${(room.x + POINTS[0][0] * room.k - 5).toFixed(1)} ${(room.y + POINTS[0][1] * room.k).toFixed(1)}h10` });
  // (a short soft trail while it is quick: TAIL seconds of its way, in its own colour)
  const long = TAIL * state.pace, round = (s) => ((s % LONG) + LONG) % LONG, back = (s, e) => { const [p, q] = [round(s), round(e)]; return p <= q ? path(stretch(p, q), room) : path(stretch(p, LONG), room) + path(stretch(0, q), room).replace('M', 'L'); };
  for (let k = 0; k < 4; k++) fade(set(node(`track-trail-${k}`, 'path', { fill: 'none', 'stroke-width': 6, 'stroke-linejoin': 'round' }), { d: state.fast > 0 ? back(state.far - long * (k + 1) / 4, state.far - long * k / 4) : '', stroke: state.colour }), state.fast * (0.7 - 0.17 * k));
  set(node('track-halo', 'circle', { r: 7, fill: '#fff' }), { cx: x, cy: y });
  set(node('track-dot', 'circle', { class: 'tour-track-dot', r: 5, stroke: '#111316', 'stroke-width': 1.5 }), { cx: x, cy: y, fill: state.colour });
  // the word, always in the same place, and how fast
  const size = small ? 13 : 16, said = letter(node('track-word', 'text', { class: 'tour-plot-label tour-plot-title' }), labels[state.word]); if (said.style.fontSize !== `${size}px`) said.style.fontSize = `${size}px`;
  const { told } = state; fade(set(letter(node('track-name', 'text', { class: 'tour-plot-label tour-plot-title' }), labels.course), { x: panel.x, y: room.name }), small ? 1 - smooth(told * 2) : 1);
  const shown = small ? smooth(told * 2 - 1) : told, key = state.word === 'braking' ? size - 1 : 0;
  fade(set(node('track-key', 'rect', { fill: '#505b66', 'fill-opacity': 0.3 }), { x: panel.x, y: room.word - size + 2, width: size - 2, height: size - 2 }), key ? shown : 0);
  fade(set(said, { x: panel.x + (key ? key + 4 : 0), y: room.word }), shown);
  const pace = letter(node('track-speed', 'text', { class: 'tour-plot-label' }), `${Math.round(state.kmh)} km/h`); if (pace.style.fontSize !== `${size - 2}px`) pace.style.fontSize = `${size - 2}px`;
  fade(set(pace, { x: panel.x + (small ? 96 : 122), y: room.word }), shown);
  return { room, dot: [x, y], along: far };
}
