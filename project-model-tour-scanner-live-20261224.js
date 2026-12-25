// The scanner tour's live scan and live calibration (seven-tours-20261223): two pictures that are made while the scanner works, beside it.
//
//   kind: 'scan'    the scan's picture: cell by cell under the beam, row by row from the bottom, back and forth; then the smoothed
//                   reconstruction of the page's figure grows out of it (melt). A canvas, with a frame round the newest cell, a dot of the
//                   same colour where the beam meets the object's plane and, while it is slow, a thin line from one to the other.
//   kind: 'errors'  percentage error against distance, its axis lying along the rule: each pair of marks appears over the target as it stops.
//
// Numbers: project-model-tour-scanner-scan-20261224.js (read from the page's two published figures; the live cells are that picture taken at
// a coarse raster, not raw readings: tools/model-tour/scanner-tour/README.md). Everything is a function of the tour's time.
//
// withLive(toolkit) returns the tour's further tools with these two added; the data module hands that to the engine as its `toolkit`.
import { ERRORS, SCALE, SURFACE } from './project-model-tour-scanner-scan-20261224.js';
import { OBJECT, cad } from './project-model-tour-scanner-rig-20261223.js';
import { HOME } from './studio-scanner-motion-20261223.js';

const clamp01 = (v) => Math.min(1, Math.max(0, v)), mix = (a, b, u) => a + (b - a) * u;
const smooth = (v) => { const u = clamp01(v); return u * u * (3 - 2 * u); };
const word = (text, source) => Object.freeze({ text, source });

// ---- the published surface ----
const { columns: COLUMNS, rows: ROWS, wide: WIDE, high: HIGH } = SURFACE;
export const LEVELS = Uint8Array.from(atob(SURFACE.levels), (c) => c.charCodeAt(0));
// The level (0 to 255 on the figure's colour scale) at x mm from the picture's right edge, y mm above its lower one.
export function levelAt(x, y) {
  const c = Math.min(COLUMNS - 1, Math.max(0, (1 - x / WIDE) * COLUMNS - 0.5)), r = Math.min(ROWS - 1, Math.max(0, (1 - y / HIGH) * ROWS - 0.5));
  const c0 = Math.min(COLUMNS - 2, Math.floor(c)), r0 = Math.min(ROWS - 2, Math.floor(r)), u = c - c0, v = r - r0, at = r0 * COLUMNS + c0;
  return (LEVELS[at] * (1 - u) + LEVELS[at + 1] * u) * (1 - v) + (LEVELS[at + COLUMNS] * (1 - u) + LEVELS[at + COLUMNS + 1] * u) * v;
}
const PALETTE = (() => {
  const stop = (i, c) => parseInt(SCALE.slice(6 * i + 2 * c, 6 * i + 2 * c + 2), 16), out = new Uint8Array(768);
  for (let k = 0; k < 256; k++) { const i = Math.min(31, k >> 3), u = (k - 8 * i) / (i === 31 ? 7 : 8); for (let c = 0; c < 3; c++) out[3 * k + c] = Math.round(mix(stop(i, c), stop(i + 1, c), u)); }
  return out;
})();
export const colourAt = (level) => { const k = 3 * Math.round(Math.min(255, Math.max(0, level))); return [PALETTE[k], PALETTE[k + 1], PALETTE[k + 2]]; };
const css = (level) => `rgb(${colourAt(level).join()})`;

// ---- the raster ----
// The picture's lower right corner is where both axes are home: x is the carriage's way from there, y the gantry's. Rows: the page's scan
// has many more; sixteen are few enough to follow and enough for the shape. The first ones take their time.
export const FIELD = Object.freeze({ across: HOME.across, lift: HOME.lift, wide: WIDE, high: HIGH });
export const RASTER = Object.freeze({ rows: 16, columns: 26, start: 1.6, slow: Object.freeze([[1.25, 0.2], [0.95, 0.16], [0.7, 0.13], [0.5, 0.1]].map(Object.freeze)), cross: 0.28, rise: 0.079 });
const CELL = Object.freeze({ w: WIDE / RASTER.columns, h: HIGH / RASTER.rows }), LAST = RASTER.columns - 1;
const CROSS = 0.96, RAMP = 0.15; // of a row's step in `scan`: what the crossing takes, the step up the rest; of a crossing: how long it speeds up, and slows down
export const middleOf = (column, row) => [(column + 0.5) * CELL.w, (row + 0.5) * CELL.h];
export const CELLS = Object.freeze(Array.from({ length: RASTER.rows }, (unused, row) => Object.freeze(Array.from({ length: RASTER.columns }, (also, column) => levelAt(...middleOf(column, row))))));
// The channels' keys for it: the carriage crosses at one speed with a short start and stop, the gantry steps up; scan counts rows.
export function rasterKeys({ rows, start, slow, cross, rise } = RASTER) {
  const across = [], lift = [], scan = [[start - 0.12, -0.04]], place = (column) => FIELD.across + (column + 0.5) * CELL.w, height = (row) => FIELD.lift + (row + 0.5) * CELL.h;
  let t = start;
  for (let row = 0; row < rows; row++) {
    const [T, up] = slow[row] || [cross, rise], [from, to] = row % 2 ? [LAST, 0] : [0, LAST], d = RAMP / (2 * (1 - RAMP));
    const keys = [[0, 0], [RAMP, d, 'start'], [1 - RAMP, 1 - d, 'steady'], [1, 1, 'stop']];
    for (const [u, way, ease] of keys) { const at = +(t + u * T).toFixed(4); across.push([at, place(mix(from, to, way)), ...(ease ? [ease] : [])]); scan.push([at, row + CROSS * way, ...(ease ? [ease] : [])]); }
    lift.push([+t.toFixed(4), height(row)], [+(t + T).toFixed(4), height(row)]);
    t += T + up;
  }
  scan.push([+t.toFixed(4), rows]);
  return { across, lift, scan, end: +t.toFixed(4) };
}
// Where the scan is: the cell the beam is on (its column runs on between cells), and that place in the picture (mm).
export function scanAt(scan) {
  const v = Math.min(RASTER.rows, Math.max(0, scan)), row = Math.min(RASTER.rows - 1, Math.floor(v)), part = v - row, way = Math.min(1, part / CROSS), up = clamp01((part - CROSS) / (1 - CROSS)), stands = row === RASTER.rows - 1 ? 0 : smooth(up);
  const column = row % 2 ? LAST * (1 - way) : LAST * way, [x] = middleOf(column, row), y = middleOf(0, row)[1] + CELL.h * stands;
  return { row, way, up, column, x, y };
}
// How much of a cell is there: it comes as the beam reaches its middle, and stays.
export function cellShown(column, row, scan) {
  const now = scanAt(scan), order = row % 2 ? LAST - column : column;
  if (scan < 0) return row === 0 && order === 0 ? smooth(1 + scan / (1 - CROSS)) : 0;
  if (row < now.row) return 1;
  if (row > now.row) return row === now.row + 1 && order === 0 ? smooth(now.up) : 0;
  return smooth((now.way * LAST - order) / 0.7 + 1);
}
// The whole picture's levels, w by h points from its upper left corner, as the cells melt into the smoothed surface (melt 0 to 1): the steps
// between cells grow into slopes, and the slopes into the published surface.
const surfaces = new Map();
function surfaceOf(w, h) {
  const key = `${w}x${h}`; let own = surfaces.get(key);
  if (!own) { own = new Float32Array(w * h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) own[j * w + i] = levelAt((1 - (i + 0.5) / w) * WIDE, (1 - (j + 0.5) / h) * HIGH); surfaces.set(key, own); }
  return own;
}
export function pictureLevels(w, h, melt, out = new Float32Array(w * h)) {
  const slope = clamp01(melt / 0.6), to = smooth((melt - 0.3) / 0.7), smoothed = to > 0 ? surfaceOf(w, h) : null;
  const between = (n, count) => Array.from({ length: n }, (unused, i) => { const p = (i + 0.5) / n * count - 0.5, k = Math.min(count - 1, Math.max(0, Math.floor(p))), f = p - Math.floor(p), u = slope > 0 ? clamp01((f - 0.5) / slope + 0.5) : f < 0.5 ? 0 : 1; return p < 0 ? [0, 0, 0] : [k, Math.min(count - 1, k + 1), u]; });
  const xs = between(w, RASTER.columns), ys = between(h, RASTER.rows);
  for (let j = 0; j < h; j++) {
    const [r0, r1, v] = ys[j], a = CELLS[RASTER.rows - 1 - r0], b = CELLS[RASTER.rows - 1 - r1];
    for (let i = 0; i < w; i++) {
      const [c0, c1, u] = xs[i], coarse = mix(mix(a[LAST - c0], a[LAST - c1], u), mix(b[LAST - c0], b[LAST - c1], u), v), k = j * w + i;
      out[k] = smoothed ? mix(coarse, smoothed[k], to) : coarse;
    }
  }
  return out;
}

// ---- the calibration ----
// When the target stands at each of the plot's distances (seconds into the beat); it moves on at once, slower only over the two long ways.
const STANDS = [1.9, 2.6, 3.15, 3.6, 4.0, 4.3, 4.6, 4.9, 5.2, 5.5, 5.8, 6.1, 6.9, 8.25];
const MOVES = [0, 0.34, 0.28, 0.25, 0.22, 0.2, 0.2, 0.2, 0.2, 0.2, 0.2, 0.2, 0.65, 1.2];
export const STOPS = Object.freeze(ERRORS.map(([distance, before, after], i) => Object.freeze({ distance, before, after, at: STANDS[i] })));
export function targetKeys(stops = STOPS) {
  const keys = [];
  stops.forEach(({ distance, at }, i) => {
    const to = 10 * distance;
    if (i) {
      const from = 10 * stops[i - 1].distance, T = MOVES[i], t = at - T, d = 0.2 / (2 * (1 - 0.2));
      keys.push([t, from]);
      // (a long way at one speed, with a short start and stop)
      if (to - from > 100) keys.push([t + 0.2 * T, mix(from, to, d), 'start'], [t + 0.8 * T, mix(from, to, 1 - d), 'steady'], [at, to, 'stop']);
      else keys.push([at, to]);
    } else keys.push([at, to]);
  });
  return keys.map(([t, ...rest]) => [+t.toFixed(4), ...rest]);
}
const POP = 0.2, FALL = [0.12, 0.42]; // a mark before calibration comes up; the one after it goes down from there to its own error
export const CALIBRATED = STOPS[STOPS.length - 1].at + FALL[1]; // (the last mark stands)
// One stop's two marks at a time: how much each is there, and where the second is on its way.
export const marksAt = ({ before, after, at }, local, still = false) => {
  const t = still && local >= at ? Infinity : local - at, fall = smooth((t - FALL[0]) / (FALL[1] - FALL[0]));
  return { before: smooth(t / POP), after: smooth((t - FALL[0]) / 0.12), value: fall < 1 ? mix(before, after, fall) : after };
};
const AXIS = Object.freeze({ to: 180, high: 50, ticks: [0, 30, 60, 90, 120, 150], levels: [0, 10, 20, 30, 40, 50], limit: 3, from: 30 });
const SCANNER = 'caseStudyData.scanner.', GALLERY = 'projectData.scanner.gallery';
const numeral = (text) => word(text, null); // (the published plot's own numbers)

// ---- what a beat says it shows ----
export const scanPicture = (draw, out, own = {}) => ({ kind: 'scan', label: word('Scan output', `${GALLERY}[6].caption`), draw, out, ...own });
export const errorPlot = (draw, out) => ({ kind: 'errors', draw, out,
  labels: { title: word('Percentage error', `${GALLERY}[3].alt`), before: word('Before', `${GALLERY}[3].alt`), after: word('After calibration', `${GALLERY}[3].alt`), x: word('Distance', `${SCANNER}chapters[1].title`), limit: word('below 3%', `${SCANNER}chapters[1].paragraphs[0]`), unit: word('30 cm', `${SCANNER}chapters[1].paragraphs[0]`) },
  ticks: [...AXIS.ticks.filter((value) => value !== AXIS.from).map((value) => numeral(String(value))), ...AXIS.levels.slice(1).map((value) => numeral(value === AXIS.high ? `${value}%` : String(value)))],
  say: word('LiDAR percentage error before and after calibration', `${GALLERY}[3].alt`) });
const LIVE = new Set(['scan', 'errors']), liveOf = (beat) => (beat.overlays || []).filter(({ kind }) => LIVE.has(kind));

// ---- the room each takes ----
// Views name it: camera.panel 'errors', 'scan' (while it is made) or 'picture' (when it is done). On a wide stage the plot takes none (it
// stands over the rule, right of the scanner) and the picture stands at the model's right; on a phone the scene is above and the picture
// below; a stage under 330 px high is too low for that: there the plot stands over the rule, and the picture beside the scene.
const HEAD = 22, SHAPE = WIDE / HIGH;
export const PLOT_VIEW = 2.07; // how much wider than high a phone's view of the calibration is: its lower edge lies just under the floor
export function liveRoom(beat, { zone, width, height }) {
  const kind = beat.camera?.panel;
  if (kind !== 'errors' && kind !== 'scan' && kind !== 'picture') return null;
  const round = (box) => Object.fromEntries(Object.entries(box).map(([name, value]) => [name, typeof value === 'number' ? Math.round(value) : value]));
  if (zone.caption) {
    const x = zone.captionX + zone.caption + zone.gap, free = width - x - zone.gutter;
    if (kind === 'errors') return { w: 0, panel: round({ kind, over: true, x, y: zone.y, w: free, h: zone.height }) };
    const w = Math.min((zone.height - HEAD) * SHAPE, (free - zone.gap) * (kind === 'scan' ? 0.38 : 0.47)), h = w / SHAPE;
    return { w: Math.round(w), right: true, panel: round({ kind, x: width - zone.gutter - w, y: zone.y + (zone.height - HEAD - h) / 2 + HEAD, w, h }) };
  }
  const low = height < 330;
  if (kind === 'errors') {
    const strip = zone.width / PLOT_VIEW;
    if (low) return { w: 0, panel: round({ kind, over: true, low, x: zone.x, y: zone.y, w: zone.width, h: zone.height }), rest: { ...zone, y: zone.y + zone.height - strip, height: strip } };
    const high = Math.min(strip, zone.height * 0.42);
    return { w: 0, panel: round({ kind, over: false, x: zone.x, y: zone.y + high + 6, w: zone.width, h: zone.height - high - 6 }), rest: { ...zone, height: high } };
  }
  if (low) {
    const h = zone.height - HEAD, w = h * SHAPE;
    return { w: 0, panel: round({ kind, x: zone.x + zone.width - w, y: zone.y + HEAD, w, h }), rest: { ...zone, width: zone.width - w - 10 } };
  }
  const h = (zone.height - HEAD - 8) * (kind === 'scan' ? 0.46 : 0.6), w = h * SHAPE, scene = zone.height - HEAD - 8 - h;
  return { w: 0, panel: round({ kind, x: zone.x + (zone.width - w) / 2, y: zone.y + scene + 8 + HEAD, w, h }), rest: { ...zone, height: scene } };
}

// ---- the drawing side ----
function drawing(context) {
  const { THREE, overlay, before } = context, SVG = 'http://www.w3.org/2000/svg', point = new THREE.Vector3();
  const layer = document.createElementNS(SVG, 'g'), nodes = new Map(), used = new Set();
  layer.setAttribute('class', 'tour-live'); before.parentNode.insertBefore(layer, before);
  const node = (name, tag, className = '') => {
    let own = nodes.get(name);
    if (!own) { own = document.createElementNS(SVG, tag); if (className) own.setAttribute('class', className); own.dataset.live = name; layer.append(own); nodes.set(name, own); }
    used.add(name);
    return own;
  };
  const put = (own, values) => { for (const [name, value] of Object.entries(values)) { const text = typeof value === 'number' ? value.toFixed(1) : value; if (own.getAttribute(name) !== text) own.setAttribute(name, text); } return own; };
  const fade = (own, value) => { const text = String(Math.round(1000 * clamp01(value)) / 1000); if (own.style.opacity !== text) own.style.opacity = text; return own; };
  const path = (name, d, className, opacity = 1) => fade(put(node(name, 'path', className), { d }), opacity);
  const text = (name, value, x, y, anchor, className, opacity) => { const own = node(name, 'text', `tour-plot-label ${className}`.trim()); if (own.textContent !== value) own.textContent = value; return fade(put(own, { x, y, 'text-anchor': anchor }), opacity); };
  const widths = new Map(), widthOf = (own) => { const key = `${own.getAttribute('class')}|${own.textContent}`; let w = widths.get(key); if (!w) { w = own.getComputedTextLength?.() || 0; if (w) widths.set(key, w); } return w || own.textContent.length * 6.4; };
  const placed = (camera, source) => { const { width, height } = context.layout(); point.copy(context.toWorld(source)).project(camera); return [(point.x + 1) / 2 * width, (1 - point.y) / 2 * height]; };
  let report = null;

  // ---- the scan's picture ----
  let canvas = null, pen = null, painted = '', small = null, smallPen = null, smallData = null, levels = null, shown = false;
  function picture(scan, melt, box) {
    if (!canvas) { canvas = document.createElement('canvas'); canvas.className = 'tour-plot'; canvas.setAttribute('aria-hidden', 'true'); overlay.parentNode.append(canvas); pen = canvas.getContext('2d'); }
    const density = Math.min(3, Math.max(1, globalThis.devicePixelRatio || 1)), w = Math.max(1, Math.round(box.w * density)), h = Math.max(1, Math.round(box.h * density)), key = `${w}x${h}|${scan}|${melt}`;
    if (key !== painted) {
      painted = key;
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      pen.clearRect(0, 0, w, h); pen.globalAlpha = 1;
      if (melt > 0) {
        if (!small) { small = document.createElement('canvas'); small.width = Math.round(2 * WIDE); small.height = Math.round(2 * HIGH); smallPen = small.getContext('2d'); smallData = smallPen.createImageData(small.width, small.height); levels = new Float32Array(small.width * small.height); }
        pictureLevels(small.width, small.height, melt, levels);
        const { data } = smallData;
        for (let i = 0; i < levels.length; i++) { const k = 3 * Math.round(levels[i]); data[4 * i] = PALETTE[k]; data[4 * i + 1] = PALETTE[k + 1]; data[4 * i + 2] = PALETTE[k + 2]; data[4 * i + 3] = 255; }
        smallPen.putImageData(smallData, 0, 0); pen.imageSmoothingEnabled = true; pen.imageSmoothingQuality = 'high'; pen.drawImage(small, 0, 0, w, h);
      } else for (let row = 0; row < RASTER.rows; row++) for (let column = 0; column < RASTER.columns; column++) {
        const there = cellShown(column, row, scan);
        if (!(there > 0)) continue;
        const x0 = Math.round((LAST - column) / RASTER.columns * w), x1 = Math.round((LAST - column + 1) / RASTER.columns * w), y0 = Math.round((1 - (row + 1) / RASTER.rows) * h), y1 = Math.round((1 - row / RASTER.rows) * h);
        pen.globalAlpha = there; pen.fillStyle = css(CELLS[row][column]); pen.fillRect(x0, y0, x1 - x0, y1 - y0);
      }
    }
    canvas.style.width = `${box.w}px`; canvas.style.height = `${box.h}px`; canvas.style.transform = `translate(${box.x}px, ${box.y}px)`;
  }
  function paintScan(item, beat, state, camera, pose) {
    const t = state.t - beat.start, own = context.panelOf(beat);
    if (!own) return;
    const window = (name) => item[name]?.map((v) => v - beat.start), draw = window('draw'), out = window('out'), f = !draw ? 1 : state.still ? Number(t >= draw[0]) : smooth((t - draw[0]) / (draw[1] - draw[0])), left = out ? 1 - smooth((t - out[0]) / (out[1] - out[0])) : 1, level = f * left;
    if (!(level > 0)) return;
    // (from the place it was made in to its place when it is done: the same on a wide stage, larger on a phone)
    const was = item.moves && context.panelOf(context.beatAt(beat.start - 0.01)), u = item.moves ? (state.still ? 1 : smooth((t - item.moves[0]) / (item.moves[1] - item.moves[0]))) : 1;
    const box = was ? Object.fromEntries(['x', 'y', 'w', 'h'].map((name) => [name, mix(was[name], own[name], u)])) : own;
    const scan = context.channel('scan', state.t), melt = !item.melt ? 0 : state.still ? Number(t >= item.melt[0]) : clamp01((t - item.melt[0]) / (item.melt[1] - item.melt[0]));
    picture(scan, melt, box); shown = true; canvas.style.display = ''; canvas.style.opacity = level.toFixed(3);
    fade(put(node('scan-frame', 'rect', 'tour-figure-frame'), { x: box.x - 0.5, y: box.y - 0.5, width: box.w + 1, height: box.h + 1 }), level);
    text('scan-label', item.label.text, box.x, box.y - 9, 'start', 'tour-plot-title', level);
    // The newest cell: a frame round it, and where the beam meets the object's plane a dot of what it reads there.
    const at = scanAt(scan), on = level * smooth(1 + scan / 0.04) * (1 - smooth((scan - RASTER.rows + 1 - CROSS) / (1 - CROSS))), wide = box.w / RASTER.columns, tall = box.h / RASTER.rows, cx = box.x + box.w * (1 - at.x / WIDE), cy = box.y + box.h * (1 - at.y / HIGH);
    report = { kind: 'scan', beat: beat.id, box, scan, melt, level, cell: { ...at, px: [cx, cy] }, dot: null };
    if (!(on > 0) || !pose) return;
    const reading = levelAt(at.x, at.y), [dx, dy] = placed(camera, context.aimPoint('plane', pose)), [ex, ey] = placed(camera, context.aimPoint('beyond', pose)), past = smooth((reading - 90) / 110);
    path('scan-past', `M${dx.toFixed(1)} ${dy.toFixed(1)}L${ex.toFixed(1)} ${ey.toFixed(1)}`, 'tour-plot-axis', 0.6 * on * past).style.stroke = '#1f4e79';
    const link = on * (1 - smooth((scan - 2) / 1.2)), x1 = dx < cx ? cx - wide / 2 - 3 : cx + wide / 2 + 3;
    path('scan-link', `M${(dx + 7).toFixed(1)} ${dy.toFixed(1)}L${x1.toFixed(1)} ${cy.toFixed(1)}`, 'tour-plot-axis', link);
    put(node('scan-newest-casing', 'rect'), { x: cx - wide / 2 - 1, y: cy - tall / 2 - 1, width: wide + 2, height: tall + 2, fill: 'none', stroke: '#fff', 'stroke-width': '4.5' }); fade(nodes.get('scan-newest-casing'), on);
    put(node('scan-newest', 'rect'), { x: cx - wide / 2 - 1, y: cy - tall / 2 - 1, width: wide + 2, height: tall + 2, fill: 'none', stroke: '#111316', 'stroke-width': '1.8' }); fade(nodes.get('scan-newest'), on);
    put(node('scan-dot', 'circle'), { cx: dx, cy: dy, r: '4.5', fill: css(reading), stroke: '#fff', 'stroke-width': '1.6' }); fade(nodes.get('scan-dot'), on);
    report.dot = { px: [dx, dy], reading };
  }

  // ---- the errors ----
  const TARGET = 254.5, LENS = 216, FLOOR = -9.6, TALL = 160, BEAM = 97; // (the target's middle, the plane distances count from, the floor, the target's height, the beam's height)
  function paintErrors(item, beat, state, camera) {
    const t = state.t - beat.start, panel = context.panelOf(beat), draw = item.draw.map((v) => v - beat.start), out = item.out.map((v) => v - beat.start);
    if (!panel) return;
    const f = state.still ? Number(t >= draw[0]) : clamp01((t - draw[0]) / (draw[1] - draw[0])), left = 1 - smooth((t - out[0]) / (out[1] - out[0]));
    if (!(f > 0) || !(left > 0)) return;
    const on = (from, to) => smooth((f - from) / (to - from)) * left, { labels } = item, spot = (distance, y = FLOOR) => placed(camera, cad([TARGET, y, LENS + 10 * distance]));
    const x0 = spot(0)[0], unit = (spot(AXIS.to)[0] - x0) / AXIS.to, right = panel.x + panel.w, px = (distance) => x0 + unit * distance, end = Math.min(AXIS.to, (right - x0) / unit), xe = px(end);
    const { low = false } = panel, top = panel.y + HEAD + (low ? 12 : 6), foot = panel.over ? Math.min(spot(10, FLOOR + TALL)[1], spot(Math.min(165, end), FLOOR + TALL)[1]) - 27 : panel.y + panel.h - 34, py = (value) => foot - (foot - top) * value / AXIS.high;
    // The frame: what is measured, the two kinds of mark (on a phone below the axis: the target's line passes above it), a line every ten per cent with its
    // number at the left (at the right on a low stage: the scanner stands at the left), the distances below.
    const narrow = panel.w < 480, titleX = panel.over && !narrow ? x0 : panel.x, a = on(0, 0.5);
    text('errors-title', labels.title.text, titleX, panel.y + 11, 'start', 'tour-plot-title', a);
    const after = text('errors-after', labels.after.text, 0, 0, 'end', '', a), was = text('errors-before', labels.before.text, 0, 0, 'end', '', a), wa = widthOf(after), wb = widthOf(was);
    const ky = panel.over ? panel.y + 11 : foot + 30, kx = panel.over ? right : panel.x + 13 + wb + 26 + wa;
    put(after, { x: kx, y: ky }); put(was, { x: kx - wa - 26, y: ky });
    dot('errors-key-after', kx - wa - 9, ky - 4, 4, true, a); dot('errors-key-before', kx - wa - 26 - wb - 9, ky - 4, 4, false, a);
    path('errors-grid', AXIS.levels.slice(1).map((value) => `M${x0.toFixed(1)} ${py(value).toFixed(1)}H${mix(x0, xe, on(0.1, 0.8)).toFixed(1)}`).join(''), 'tour-plot-grid', left);
    path('errors-axis', `M${x0.toFixed(1)} ${foot.toFixed(1)}H${mix(x0, xe, on(0.1, 0.8)).toFixed(1)}`, 'tour-plot-axis', left);
    for (const value of AXIS.levels.slice(1)) text(`errors-y-${value}`, value === AXIS.high ? `${value}%` : String(value), low ? xe : x0 - 8, py(value) + (low ? -4 : 4), 'end', 'tour-plot-tick', on(0.5, 1));
    // What the axis is of: under its end on a phone; on a wide stage in its numbers' row, before the farthest stop; on a low one there is no room, there it is
    // under the beam, once the target has gone far enough.
    const away = context.channel('targetAt', state.t) / 10, there = left * clamp01(context.channel('target', state.t)), last = STOPS[STOPS.length - 1].distance, nx = low ? (px(0) + px(away)) / 2 : panel.over ? px(last) - 16 : right;
    const name = text('errors-x', labels.x.text, nx, low ? spot(away / 2, BEAM)[1] + 14 : panel.over ? foot + 15 : foot + 30, low ? 'middle' : 'end', '', low ? a * smooth((px(away) - px(0) - 66) / 12) : a), clear = panel.over && !low ? nx - widthOf(name) - 14 : right;
    for (const value of AXIS.ticks) if (value || !low) { const x = px(value); text(`errors-x-${value}`, value === AXIS.from ? labels.unit.text : String(value), x, foot + 15, 'middle', 'tour-plot-tick', on(0.5, 1) * smooth((clear - x - 8) / 14)); }
    // Where the target is now: a mark on the axis, and a thin line to it, which goes away while it would run through one of the numbers.
    const x = px(away), edge = panel.over ? spot(away, FLOOR + TALL)[1] - 3 : spot(away)[1] + 3;
    const clearOf = panel.over ? Math.min(...AXIS.ticks.filter((value) => value || !low).map((value) => Math.abs(x - px(value)) - widthOf(nodes.get(`errors-x-${value}`)) / 2)) : 99, line = smooth((clearOf - 2) / 6);
    path('errors-now', there * line > 0 ? `M${x.toFixed(1)} ${edge.toFixed(1)}V${(panel.over ? foot : top - 6).toFixed(1)}` : '', 'tour-plot-axis', there * line * on(0.3, 0.8));
    path('errors-here', there > 0 ? `M${(x - 4.5).toFixed(1)} ${(foot + 6).toFixed(1)}H${(x + 4.5).toFixed(1)}L${x.toFixed(1)} ${(foot + 0.5).toFixed(1)}Z` : '', '', there * on(0.3, 0.8)).style.fill = '#111316';
    // The line the sentence names, from 30 cm on, as far as the target has come.
    const from = STOPS.find(({ distance }) => distance === AXIS.from), whole = STOPS[STOPS.length - 1], reach = state.still && t >= from.at ? AXIS.to : t >= whole.at ? mix(whole.distance, AXIS.to, smooth((t - whole.at) / 0.4)) : Math.max(AXIS.from, away), limit = Math.min(end, reach);
    path('errors-limit', t >= from.at ? `M${px(AXIS.from).toFixed(1)} ${py(AXIS.limit).toFixed(1)}H${px(limit).toFixed(1)}` : '', 'tour-plot-ideal', left);
    text('errors-limit-name', labels.limit.text, px(Math.min(end, 150)), py(AXIS.limit) - 6, 'end', 'tour-plot-title', left * smooth((t - whole.at + 0.1) / 0.4) || (state.still && t >= from.at ? left : 0));
    // The marks: at each stop the error before calibration comes up, and the one after it goes down from there to its own place.
    const r = narrow ? 3.6 : 4.4, dots = STOPS.map((stop, i) => {
      const { before: b, after: c, value } = marksAt(stop, t, state.still), at = px(stop.distance);
      path(`errors-way-${i}`, b > 0 ? `M${at.toFixed(1)} ${py(stop.before).toFixed(1)}V${py(c > 0 ? value : stop.before).toFixed(1)}` : '', 'tour-plot-axis', left * b * 0.8);
      return { at, b, c, value, stop };
    });
    dots.forEach(({ at, b, c, value, stop }, i) => { dot(`errors-before-${i}`, at, py(stop.before), r * b, false, b > 0 ? left : 0); dot(`errors-after-${i}`, at, py(value), r * c, true, c > 0 ? left : 0); });
    report = { kind: 'errors', beat: beat.id, panel, x0, unit, top, foot, target: { distance: away, px: x, at: spot(away) }, marks: dots.map(({ at, b, c, value, stop }) => ({ distance: stop.distance, px: at, before: b, after: c, value })) };
  }
  function dot(name, x, y, r, solid, opacity) {
    const own = put(node(name, 'circle'), { cx: x, cy: y, r: Math.max(0, r).toFixed(2) }), look = solid ? 'fill:#0072bd;stroke:#fff;stroke-width:1.2px' : 'fill:#fff;stroke:#5c6670;stroke-width:1.6px';
    if (own.dataset.look !== look) { own.dataset.look = look; own.style.cssText = look; }
    return fade(own, opacity);
  }
  return {
    paint(state, camera, pose) {
      used.clear(); report = null; shown = false;
      const beat = state.free || state.ended ? null : context.beatAt(state.t);
      if (beat) for (const item of liveOf(beat)) { if (item.kind === 'scan') paintScan(item, beat, state, camera, pose); else paintErrors(item, beat, state, camera); }
      for (const [name, own] of nodes) { const value = used.has(name) ? '' : 'none'; if (own.style.display !== value) own.style.display = value; }
      if (canvas && !shown) { canvas.style.display = 'none'; canvas.style.opacity = '0'; }
    },
    report: () => report,
    dispose() { layer.remove(); canvas?.remove(); },
  };
}

// The tour's further tools with these two among them.
export const withLive = (toolkit) => Object.freeze({
  strings: (beat) => [...toolkit.strings(beat), ...liveOf(beat).filter(({ say }) => say).map(({ kind, say }) => ({ field: `overlay:${kind}:say`, ...say }))],
  say: (beat) => [...toolkit.say(beat), ...liveOf(beat).filter(({ say }) => say).map(({ say }) => say.text)],
  conflicts(timeline, helpers) {
    const found = toolkit.conflicts(timeline, helpers);
    for (const beat of timeline.beats) for (const item of liveOf(beat)) {
      if (!['errors', 'scan', 'picture'].includes(beat.camera.panel)) found.push(`${beat.id}: its live picture has no room (camera.panel)`);
      for (const window of [item.draw, item.out].filter(Boolean)) if (!(window[1] > window[0] && window[0] >= beat.start && window[1] <= beat.end + 1e-6)) found.push(`${beat.id}: a live picture's window is not inside the beat`);
    }
    return found;
  },
  director(context) {
    const inner = toolkit.director(context), live = drawing(context);
    return { ...inner,
      room: (beat, zone, width, height) => liveRoom(beat, { zone, width, height }) || inner.room(beat, zone, width, height),
      paint(state, camera, pose) { inner.paint(state, camera, pose); live.paint(state, camera, pose); },
      report: () => ({ ...inner.report(), live: live.report() }),
      dispose() { live.dispose(); inner.dispose(); } };
  },
});
export { OBJECT };
