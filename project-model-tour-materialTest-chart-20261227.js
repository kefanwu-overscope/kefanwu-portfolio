// The material tests' tour's live charts (new-tours-20261225): each curve is drawn while its specimen is pulled or bent, up to the crosshead's place in the
// picture beside it (channel `lift`, the same number the specimen's shape is made from) and from the records themselves (…-data-20261227.js).
//   { kind: 'tests', chart: 'fabric' | 'film' | 'polar' | 'rod', draw, out }   (without draw or out it goes on from, or into, the beat beside it)
// withTests(toolkit) returns the tour's further tools with these among them. Everything is a function of the tour's time.
import { RODS, SPECIMENS } from './project-model-tour-materialTest-data-20261227.js';
import { LEAD_ROD, SLOPE, TOUCH, clamp01, loadAt, mix, rodLoad, smooth, strainOf, stressOf } from './project-model-tour-materialTest-shapes-20261227.js';
import { TURN, travelOf } from './project-model-tour-materialTest-rig-20261227.js';
import { CLOTH, TABLE, toModel } from './project-model-tour-materialTest-setup-20261227.js';

const word = (text, source) => Object.freeze({ text, source }), PAGE = 'caseStudyData.materialTest.', EXTRA = 'caseStudySupplements.materialTest.sections';
const GROUPS = Object.freeze({
  MD: { lead: 'MD-1', modulus: 76.30, window: 20, colour: '#0072bd', test: 1 }, TD: { lead: 'TD-1', modulus: 69.89, window: 20, colour: '#2b8a6b', test: 2 }, 45: { lead: '45-1', modulus: 41.78, window: 20, colour: '#c2651a', test: 3 },
  LDPE: { lead: 'LDPE-1', modulus: 100.96, window: 7, colour: '#0072bd', test: 4 },
});
export const members = (group) => Object.keys(SPECIMENS).filter((name) => name.startsWith(`${group}-`));
export const curveOf = (name) => { const s = SPECIMENS[name], out = []; for (let i = 0; i < s.at.length; i += 2) out.push([strainOf(s, s.at[i]), stressOf(s, s.at[i + 1])]); return out; };
const CURVES = Object.fromEntries(Object.keys(SPECIMENS).map((name) => [name, curveOf(name)]));
// A group's fitted line: the published mean modulus, laid through the middle of that group's own points in its fit window.
export const FITS = Object.freeze(Object.fromEntries(Object.entries(GROUPS).map(([group, { modulus, window }]) => {
  const points = members(group).flatMap((name) => { const s = SPECIMENS[name], n = 40; return Array.from({ length: n + 1 }, (unused, i) => [window * i / n, stressOf(s, loadAt(s.at, window * i / n * s.gauge / 100))]); });
  const x = points.reduce((a, p) => a + p[0], 0) / points.length, y = points.reduce((a, p) => a + p[1], 0) / points.length; return [group, { slope: modulus / 100, from: y - modulus / 100 * x }];
})));
// The uniaxial modulus at an angle from the machine direction: the plane-stress relation through the three measured means (the page's own).
export const MEANS = Object.freeze({ md: 76.30, td: 69.89, bias: 41.78 });
const SHEAR = 4 / MEANS.bias - 1 / MEANS.md - 1 / MEANS.td;
export const modulusAt = (degrees) => { const a = degrees * Math.PI / 180, c = Math.cos(a) ** 2, s = Math.sin(a) ** 2; return 1 / (c * c / MEANS.md + s * s / MEANS.td + SHEAR * s * c); };
export const SOFTEST = (() => { let at = 0; for (let d = 0; d <= 90; d += 0.1) if (modulusAt(d) < modulusAt(at)) at = d; return at; })();
// The owner's own figure of it (assets/material-modulus-polar.webp, "Directional modulus" on the page), drawn live: the full circle, rings at 20 to 80 MPa,
// open circles where the figure has them. It stands about the middle of the cloth on the stage: MM_PER_MPA millimetres of the picture are one megapascal.
export const POLAR = Object.freeze({ rings: [20, 40, 60, 80], spokes: 30, marks: [0, 45, 90, 180, 225, 270], mmPerMpa: 1 / 0.24, reach: 94 });
export const rodCurve = (k) => { const record = RODS[k], out = [[0, 0]]; for (let i = 0; i < record.length; i += 2) if (record[i] > TOUCH[k] && record[i + 1] > 0) out.push([record[i] - TOUCH[k], record[i + 1]]); return out; };
const ROD_CURVES = Object.fromEntries(Object.keys(RODS).map((k) => [k, rodCurve(k)]));

// ---- what the beats say ----
const CHECK = `${PAGE}engineering.checks`;
export const tests = (chart, draw, out, more = {}) => ({ kind: 'tests', chart, draw, out, say: SAY[chart], ...more });
const SAY = Object.freeze({
  fabric: word('Fabric moduli: 76.30, 69.89, and 41.78 MPa', `${CHECK}[0][2]`), film: word('LDPE: 100.96 MPa.', `${CHECK}[0][2]`),
  polar: word('Directional modulus', 'projectData.materialTest.gallery[11].caption'), rod: word('Force–deflection data for all eleven tested bamboo rods.', `${PAGE}chapters[3].note`),
});
const testsOf = (beat) => (beat.overlays || []).filter(({ kind }) => kind === 'tests');

// ---- the room: at the model's right on a wide stage, under it on a phone, beside it on a low one ----
export function testRoom(beat, { zone, width, height }) {
  if (beat.camera?.panel !== 'tests') return null;
  const round = (box) => Object.fromEntries(Object.entries(box).map(([name, v]) => [name, typeof v === 'number' ? Math.round(v) : v]));
  if (zone.caption) {
    const free = width - zone.captionX - zone.caption - zone.gap - zone.gutter, w = Math.min(520, free * (beat.camera.panelShare || 0.52)), h = Math.min(zone.height - 20, w * 0.92);
    return { w: Math.round(w), right: true, panel: round({ x: width - zone.gutter - w, y: zone.y + (zone.height - h) / 2, w, h }) };
  }
  if (height < 330) { const w = zone.width * 0.52; return { w: 0, panel: round({ x: zone.x + zone.width - w, y: zone.y, w, h: zone.height }), rest: { ...zone, width: zone.width - w - 10 } }; }
  const h = zone.height * 0.5; return { w: 0, panel: round({ x: zone.x, y: zone.y + zone.height - h, w: zone.width, h }), rest: { ...zone, height: zone.height - h - 8 } };
}

// ---- the drawing side ----
const AXES = {
  fabric: { x: [0, 21], y: [0, 20], xs: [0, 5, 10, 15, 20], ys: [5, 10, 15, 20], xname: 'Strain, %', yname: 'Stress, MPa' },
  film: { x: [0, 205], y: [0, 14], xs: [0, 50, 100, 150, 200], ys: [2, 4, 6, 8, 10, 12], xname: 'Strain, %', yname: 'Stress, MPa' },
  rod: { x: [0, 2], y: [0, 180], xs: [0, 0.5, 1, 1.5, 2], ys: [50, 100, 150], xname: 'Deflection, mm', yname: 'Force, N' },
  break: { x: [0, 19.5], y: [0, 280], xs: [0, 5, 10, 15], ys: [50, 100, 150, 200, 250], xname: 'Deflection, mm', yname: 'Force, N' },
};
function drawing(context) {
  const { overlay, before } = context, SVG = 'http://www.w3.org/2000/svg', layer = document.createElementNS(SVG, 'g'), nodes = new Map(), used = new Set(); let report = null;
  layer.setAttribute('class', 'tour-live'); (before?.parentNode || overlay).insertBefore(layer, before || null);
  const node = (name, tag, className = '') => { let own = nodes.get(name); if (!own) { own = document.createElementNS(SVG, tag); if (className) own.setAttribute('class', className); own.dataset.live = name; layer.append(own); nodes.set(name, own); } used.add(name); return own; };
  const put = (own, values) => { for (const [name, value] of Object.entries(values)) { const text = typeof value === 'number' ? value.toFixed(1) : value; if (own.getAttribute(name) !== text) own.setAttribute(name, text); } return own; };
  const fade = (own, value) => { const text = String(Math.round(1000 * clamp01(value)) / 1000); if (own.style.opacity !== text) own.style.opacity = text; return own; };
  const path = (name, d, className, opacity = 1, stroke = null) => { const own = fade(put(node(name, 'path', className), { d }), opacity); if (stroke && own.style.stroke !== stroke) own.style.stroke = stroke; return own; };
  const text = (name, value, x, y, anchor, className, opacity, fill = null) => { const own = node(name, 'text', `tour-plot-label ${className}`.trim()); if (own.textContent !== value) own.textContent = value; if (fill) own.style.fill = fill; return fade(put(own, { x, y, 'text-anchor': anchor }), opacity); };
  const dot = (name, x, y, r, colour, opacity, hollow = false) => { const own = put(node(name, 'circle'), { cx: x, cy: y, r }); own.style.cssText = hollow ? `fill:#fff;stroke:${colour};stroke-width:1.8px` : `fill:${colour};stroke:#fff;stroke-width:1.4px`; return fade(own, opacity); };
  // The part of a curve up to x, its end on the line between two points of the record.
  const upTo = (points, x) => { const out = []; for (let i = 0; i < points.length; i++) { if (points[i][0] <= x) out.push(points[i]); else { if (i) { const [a, b] = [points[i - 1], points[i]], u = (x - a[0]) / (b[0] - a[0]); out.push([x, mix(a[1], b[1], u)]); } break; } } return out; };

  // A place of the model on the stage, px.
  const onStage = (camera, source) => { const { width, height } = context.layout(), p = context.toWorld(source).clone().project(camera); return [(p.x + 1) / 2 * width, (1 - p.y) / 2 * height]; };
  // The polar figure: the strip on the cloth points at the angle, a ray goes on from its end to the curve, and the curve is what the ray has passed.
  function polar(level, angle, camera) {
    const [cx, cy] = onStage(camera, toModel([TURN.x, TABLE, TURN.z])), far = onStage(camera, toModel([TURN.x + 80 * POLAR.mmPerMpa, TABLE, TURN.z])), k = (far[0] - cx) / 80;
    const at = (d, r) => [cx + k * r * Math.cos(d * Math.PI / 180), cy - k * r * Math.sin(d * Math.PI / 180)], to = (d, r) => at(d, r).map((v) => v.toFixed(1)).join(' '), ring = (r) => `M${to(0, r)}A${k * r} ${k * r} 0 0 0 ${to(180, r)}A${k * r} ${k * r} 0 0 0 ${to(0, r)}`;
    const half = [CLOTH.x / POLAR.mmPerMpa, (CLOTH.cut - CLOTH.back) / 2 / POLAR.mmPerMpa], edge = (d) => Math.min(half[0] / Math.max(1e-6, Math.abs(Math.cos(d * Math.PI / 180))), half[1] / Math.max(1e-6, Math.abs(Math.sin(d * Math.PI / 180))));
    const spokes = Array.from({ length: 360 / POLAR.spokes }, (unused, i) => i * POLAR.spokes);
    path('polar-inner', ring(20), 'tour-plot-grid', level * 0.5, '#ffffff'); path('polar-rings', ring(40) + ring(60) + spokes.map((d) => `M${to(d, edge(d))}L${to(d, 80)}`).join(''), 'tour-plot-grid', level, '#d3d8dc'); path('polar-outer', ring(80), 'tour-plot-grid', level, '#aab2b8');
    for (const d of spokes) { const [x, y] = at(d, 80), c = Math.cos(d * Math.PI / 180), s = Math.sin(d * Math.PI / 180); text(`polar-a${d}`, `${d}°`, x + 7 * c, y - 13 * s + 4, Math.abs(c) < 0.1 ? 'middle' : c > 0 ? 'start' : 'end', 'tour-plot-tick', level); }
    for (const r of POLAR.rings) { const own = text(`polar-r${r}`, String(r), cx + (r === 80 ? 14 : 4), cy - k * r + (r === 20 ? 14 : 4), 'start', 'tour-plot-tick', level); if (r === 20) { own.style.fill = '#e9edf0'; own.style.stroke = 'none'; } }
    const [lx, ly] = [cx - k * POLAR.reach, cy - k * 80]; text('polar-name', 'Directional', lx, ly - 18, 'start', 'tour-plot-title', level); text('polar-unit', 'modulus, MPa', lx, ly - 3, 'start', 'tour-plot-title', level);
    const run = []; for (let d = 0; d < angle; d += 1) run.push(to(d, modulusAt(d))); run.push(to(angle, modulusAt(angle)));
    path('polar-curve', angle > 0 ? `M${run.join('L')}` : '', 'tour-plot-curve', level).style.strokeWidth = '3px';
    if (angle < 360) { path('polar-ray', `M${to(angle, 22)}L${to(angle, modulusAt(angle))}`, '', level, '#2f7fb5').style.strokeWidth = '1.6px'; dot('polar-now', ...at(angle, modulusAt(angle)), 4.2, GROUPS.MD.colour, level); }
    // (a measured direction lights up as the strip comes to it; its mirror, half a turn on, is the same direction again)
    for (const d of POLAR.marks) {
      const lit = level * smooth((angle - d + 2) / 2) * Number(angle > 0), group = { 0: 'MD', 45: '45', 90: 'TD' }[d % 180], [x, y] = at(d, modulusAt(d)); if (!(lit > 0)) continue;
      dot(`polar-m${d}`, x, y, d < 180 ? 5.6 : 4.6, '#111316', lit, true); if (d >= 180) continue;
      const [tx, ty, side] = d === 0 ? [...at(0, 70), 'end'] : d === 45 ? [x + 11, y - 3, 'start'] : [cx, cy - k * 50 + 4, 'middle'];
      text(`polar-m${d}-name`, `${group === '45' ? '45°' : group} ${GROUPS[group].modulus.toFixed(2)}`, tx, ty - (d === 0 ? 7 : 0), side, 'tour-plot-title', lit, GROUPS[group].colour);
    }
    return [angle, modulusAt(angle)];
  }
  function paint(item, beat, state, camera) {
    const panel = context.panelOf(beat), t = state.t - beat.start, win = (name) => item[name]?.map((v) => v - beat.start); if (!panel && item.chart !== 'polar') return;
    const draw = win('draw'), out = win('out'), there = !draw ? 1 : state.still ? Number(t >= draw[0]) : smooth((t - draw[0]) / (draw[1] - draw[0])), level = there * (out ? 1 - smooth((t - out[0]) / (out[1] - out[0])) : 1);
    if (!(level > 0)) return;
    const c = Object.fromEntries(['lift', 'tested', 'strip', 'film', 'angle', 'rod', 'there'].map((name) => [name, context.channel(name, state.t)])), { chart } = item;
    if (chart === 'polar') { const end = polar(level, c.angle, camera); report = { chart, beat: beat.id, level, curves: { polar: end } }; return; }
    const at = (name) => { const w = item[name]; return !w ? 0 : state.still ? Number(t >= w[0]) : smooth((t - w[0]) / (w[1] - w[0])); };
    // (the bending chart's axes grow from the first two millimetres to the nose's whole way)
    const wide = chart === 'rod' ? (item.wide ? at('wide') : 0) : 0, A = chart === 'rod' && wide > 0 ? { ...AXES.break, x: [0, mix(AXES.rod.x[1], AXES.break.x[1], wide)], y: [0, mix(AXES.rod.y[1], AXES.break.y[1], wide)] } : AXES[chart];
    const narrow = panel.w < 420, x0 = panel.x + 34, x1 = panel.x + panel.w - 8, y0 = panel.y + panel.h - 36, y1 = panel.y + 24, X = (v) => x0 + (x1 - x0) * (v - A.x[0]) / (A.x[1] - A.x[0]), Y = (v) => y0 - (y0 - y1) * (v - A.y[0]) / (A.y[1] - A.y[0]);
    const line = (points) => (points.length > 1 ? `M${points.map(([x, y]) => `${X(x).toFixed(1)} ${Y(y).toFixed(1)}`).join('L')}` : ''), family = chart === 'rod' ? (wide > 0 ? 'break' : 'rod') : chart;
    text(`${chart}-yname`, A.yname, panel.x, panel.y + 10, 'start', 'tour-plot-title', level); text(`${chart}-xname`, A.xname, x1, y0 + 31, 'end', '', level);
    path('grid', A.ys.filter((v) => v <= A.y[1]).map((v) => `M${x0} ${Y(v).toFixed(1)}H${x1}`).join(''), 'tour-plot-grid', level); path('axis', `M${x0} ${y1}V${y0}H${x1}`, 'tour-plot-axis', level);
    const tickIn = chart === 'rod' && wide > 0 ? smooth((wide - 0.6) / 0.4) : 1;
    for (const v of A.ys) if (v <= A.y[1]) text(`${family}-y${v}`, String(v), x0 - 7, Y(v) + 4, 'end', 'tour-plot-tick', level * tickIn);
    for (const v of A.xs) if (v <= A.x[1]) text(`${family}-x${v}`, String(v), X(v), y0 + 15, 'middle', 'tour-plot-tick', level * tickIn);
    // (the first axes' numbers stay on their scale while it widens, and are gone before the new ones come)
    if (family === 'break' && wide < 0.35) { const old = level * (1 - smooth(wide / 0.35)); for (const v of AXES.rod.ys) text(`rod-y${v}`, String(v), x0 - 7, Y(v) + 4, 'end', 'tour-plot-tick', old); for (const v of AXES.rod.xs) text(`rod-x${v}`, String(v), X(v), y0 + 15, 'middle', 'tour-plot-tick', old); }
    report = { chart, beat: beat.id, panel, lift: c.lift, level, curves: {} };

    if (chart === 'fabric' || chart === 'film') {
      const names = chart === 'fabric' ? ['MD', 'TD', '45'] : ['LDPE'], now = chart === 'fabric' ? c.strip : c.film ? 4 : 0; let row = 0;
      if (chart === 'film') { const a = level * at('fit'); put(node('window', 'rect'), { x: X(0), y: y1, width: X(7) - X(0), height: y0 - y1 }); nodes.get('window').style.fill = '#dcebf5'; fade(nodes.get('window'), a); layer.prepend(nodes.get('window')); text('window-name', narrow ? '0–7%' : 'Fit window 0–7%', X(7) + 6, y1 + 11, 'start', '', a); }
      for (const group of names) {
        const { lead, colour, test, modulus } = GROUPS[group], done = c.tested >= test, on = now === test, s = SPECIMENS[lead], reach = done ? Infinity : on ? strainOf(s, c.lift) : -1;
        const points = done ? CURVES[lead] : on && c.lift > 0 ? upTo(CURVES[lead], reach) : [], rest = done ? level * (item.others?.[group] ? at2(item.others[group], t, state) : 1) : 0;
        path(`${group}-others`, rest > 0 ? members(group).filter((name) => name !== lead).map((name) => line(CURVES[name])).join('') : '', 'tour-plot-ghost', rest, colour);
        // (the film that lost its load: its curve stops there, marked)
        if (chart === 'film') { const end = SPECIMENS['LDPE-5'].at, k = end.findIndex((v, i) => i % 2 === 0 && end[i + 1] < 5 && i > 4) - 2, p = [strainOf(SPECIMENS['LDPE-5'], end[k]), stressOf(SPECIMENS['LDPE-5'], end[k + 1])]; path('lost', `M${X(p[0]) - 4} ${Y(p[1]) - 4}l8 8m0 -8l-8 8`, '', rest, '#c2261f').style.strokeWidth = '1.8px'; }
        const fit = done ? level * (item.fits?.[group] ? at2(item.fits[group], t, state) : 1) : 0, { slope, from } = FITS[group], last = chart === 'film' ? 9 : 20, long = mix(0, last, fit > 0 ? fit / level : 0);
        path(`${group}-fit`, fit > 0 ? line([[0, from], [long, from + slope * long]]) : '', 'tour-plot-ideal', level, chart === 'film' ? '#111316' : colour);
        path(`${group}-curve`, line(points), 'tour-plot-curve', level, colour).style.strokeWidth = '2.4px';
        // (the point comes with the first load and goes as the group's other curves come)
        const point = done ? (c.tested === test && item.others?.[group] ? level - rest : 0) : on ? level * smooth(c.lift / 0.5) : 0; if (point > 0 && points.length > 1) dot(`${group}-now`, X(points.at(-1)[0]), Y(points.at(-1)[1]), 4.2, colour, point);
        if (points.length) report.curves[lead] = points.at(-1);
        // (the group's name and its mean modulus, upper left where no curve is)
        const named = level * (done ? 1 : on ? smooth(c.lift / 2) : 0);
        if (named > 0) { const y = chart === 'film' ? y1 + 30 : y1 + 12 + 19 * row, x = chart === 'film' ? X(7) + 6 : x0 + 12; path(`${group}-key`, `M${x} ${y - 4}h16`, '', named, colour).style.strokeWidth = '2.6px'; text(`${group}-name`, group === '45' ? '45°' : group, x + 23, y, 'start', 'tour-plot-title', named); text(`${group}-value`, `${modulus.toFixed(2)} MPa`, x + (chart === 'film' ? 62 : 52), y, 'start', '', fit); }
        row += 1;
      }
    } else {
      const travel = c.rod ? travelOf(c) : 0, points = upTo(ROD_CURVES[4], travel), others = level * at('others');
      path('rods', others > 0 ? Object.keys(RODS).filter((k) => k !== '4').map((k) => line(upTo(ROD_CURVES[k], wide > 0 ? (wide < 1 ? A.x[1] : Infinity) : 1.55))).join('') : '', 'tour-plot-ghost', others * (wide > 0 ? 0.75 : 1));
      const fit = item.fit ? at('fit') : 1, gone = 1 - smooth(wide / 0.5); if (gone > 0) { path('rod-fit', line([[0, 0], [1.9 * fit, SLOPE * 1.9 * fit]]), 'tour-plot-ideal', level * gone * Number(fit > 0)); text('rod-fit-name', '81.7 N/mm', X(1.32), Y(SLOPE * 1.62), 'end', 'tour-plot-title', level * fit * gone); }
      path('rod-curve', line(points), 'tour-plot-curve', level).style.strokeWidth = '2.4px'; if (travel > 0) dot('rod-now', X(travel), Y(rodLoad(travel)), 4.2, GROUPS.MD.colour, level);
      if (points.length) report.curves.rod = [travel, rodLoad(travel)];
    }
  }
  const at2 = (window, t, state) => (state.still ? Number(t >= window[0]) : smooth((t - window[0]) / (window[1] - window[0])));
  return {
    paint(state, camera) {
      used.clear(); report = null; const beat = state.free || state.ended ? null : context.beatAt(state.t);
      if (beat) for (const item of testsOf(beat)) paint(item, beat, state, camera);
      for (const [name, own] of nodes) { const value = used.has(name) ? '' : 'none'; if (own.style.display !== value) own.style.display = value; }
    },
    report: () => report, dispose() { layer.remove(); },
  };
}
export const withTests = (toolkit) => Object.freeze({
  strings: (beat) => [...toolkit.strings(beat), ...testsOf(beat).map(({ chart, say }) => ({ field: `overlay:tests:${chart}`, ...say }))],
  say: (beat) => [...toolkit.say(beat), ...testsOf(beat).map(({ say }) => say.text)],
  conflicts(timeline, helpers) {
    const found = toolkit.conflicts(timeline, helpers);
    for (const beat of timeline.beats) for (const item of testsOf(beat)) { if (beat.camera.panel !== 'tests' && item.chart !== 'polar') found.push(`${beat.id}: its chart has no room (camera.panel)`); for (const w of [item.draw, item.out].filter(Boolean)) if (!(w[1] > w[0] && w[0] >= beat.start - 1e-6 && w[1] <= beat.end + 1e-6)) found.push(`${beat.id}: its chart's window is not inside the beat`); }
    return found;
  },
  director(context) {
    const inner = toolkit.director(context), live = drawing(context);
    return { ...inner, room: (beat, zone, width, height) => testRoom(beat, { zone, width, height }) || inner.room(beat, zone, width, height), paint(state, camera, pose) { inner.paint(state, camera, pose); live.paint(state, camera); }, report: () => ({ ...inner.report(), live: live.report() }), dispose() { live.dispose(); inner.dispose(); } };
  },
});
export { EXTRA, LEAD_ROD };
