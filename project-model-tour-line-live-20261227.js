// The line follower tour's live pictures (2026-12-27), drawn over the model and moving with it: the fourteen sensors' lights, the error and both
// wheels' commands (the recorded run and the illustrated corner), the circuit's paths along the car's wires, the reading's scale, the two cars' weights, the lap's clock.
// An overlay of kind 'line' says which of them a beat shows; every one is a function of the tour's time. withLive(toolkit) adds them to the
// tour's further tools, as the scanner's live pictures are added.
import { SWITCH } from './line-follower-frame-20261227.js';
import { CIRCUIT, LAP, carPoint, sensorX, stateOf } from './project-model-tour-line-rig-20261227.js';

const clamp01 = (v) => Math.min(1, Math.max(0, v)), mix = (a, b, u) => a + (b - a) * u, smooth = (v) => { const u = clamp01(v); return u * u * (3 - 2 * u); };
const PAGE = 'caseStudyData.lineFollower.', word = (text, source) => Object.freeze({ text, source });
const TUNING = `${PAGE}chapters[2].paragraphs`, POWERS = 'caseStudySupplements.lineFollower.sections[5]';
export const WORDS = Object.freeze({
  error: word('Error', null), left: word('Left wheel', null), right: word('Right wheel', null), slips: word('Rear wheels slip', null), grips: word('Rear wheels grip', null), mass: word('about 35 g', 'caseStudySupplements.lineFollower.sections[2].items[4].value'),
  tape: word('White tape', 'caseStudySupplements.lineFollower.sections[6].items[3].value'), floor: word('Floor', null), first: word('428 g', `${PAGE}chapters[1].paragraphs[0]`), second: word('284 g', `${PAGE}chapters[1].paragraphs[0]`), one: word('First car', null), two: word('Second car, before the wing', null),
  four: word('4 mm', 'caseStudyData.lineFollower.engineering.checks[1][1]'), eight: word('8 mm', `${TUNING}[0]`), target: word('15 s target', null), lap: word('Best recorded lap', `${PAGE}chapters[3].paragraphs[0]`),
  volts: word('11.4 V', `${POWERS}.items[1].value`), five: word('5 V', `${POWERS}.items[1].value`), battery: word('Battery', null), switch: word('Switch', null), board: word('Arduino Mega', `${POWERS}.items[1].value`), driver: word('Motor driver', `${POWERS}.items[2].value`),
  inputs: word('A0 to A13', `${POWERS}.items[2].value`), pwm: word('PWM', `${POWERS}.items[2].value`), motor: word('Motor', `${POWERS}.items[2].value`), seen: word('Tape', null), input: word('Input', null), correction: word('Correction', null), wheel: word('Wheel', null),
  steps: Object.freeze([word('until the outer sensor loses the tape', 'caseStudySupplements.lineFollower.sections[6].items[3].value'), word('until it sees it again', 'caseStudySupplements.lineFollower.sections[6].items[3].value'), word('until an inner sensor finds it', 'caseStudySupplements.lineFollower.sections[6].items[3].value')]),
});
const SAYS = { lamps: [], error: ['error'], wheels: ['left', 'right'], slip: ['slips'], grip: ['grips'], mass: ['mass'], gauge: ['tape', 'floor'], weights: ['first', 'second', 'one', 'two'], pitch: ['four', 'eight'], clock: ['target', 'lap'], power: ['volts', 'five', 'battery', 'switch', 'board', 'driver'], signal: ['inputs', 'pwm', 'motor', 'board', 'driver', 'seen', 'input', 'correction', 'wheel'], steps: [] };
export const line = (show, draw, out) => ({ kind: 'line', show, draw, out });
const liveOf = (beat) => (beat.overlays || []).filter(({ kind }) => kind === 'line');
const said = (item) => item.show.flatMap((name) => (name === 'steps' ? WORDS.steps : SAYS[name].map((key) => WORDS[key])));
export const READS = Object.freeze({ to: 1023, tape: [80, 270], floor: [700, 900], sensor: 4 }); // the page's own two ranges; the marker goes from the middle of one to the middle of the other

function drawing(context) {
  const { THREE, before } = context, SVG = 'http://www.w3.org/2000/svg', point = new THREE.Vector3(), nodes = new Map(), used = new Set(), layer = document.createElementNS(SVG, 'g');
  layer.setAttribute('class', 'tour-live'); before.parentNode.insertBefore(layer, before);
  const node = (name, tag, className = '') => { let own = nodes.get(name); if (!own) { own = document.createElementNS(SVG, tag); if (className) own.setAttribute('class', className); own.dataset.live = name; layer.append(own); nodes.set(name, own); } used.add(name); return own; };
  const put = (own, values) => { for (const [name, value] of Object.entries(values)) { const text = typeof value === 'number' ? value.toFixed(1) : value; if (own.getAttribute(name) !== text) own.setAttribute(name, text); } return own; };
  const fade = (own, value) => { const text = String(Math.round(1000 * clamp01(value)) / 1000); if (own.style.opacity !== text) own.style.opacity = text; return own; };
  const path = (name, d, className, opacity, style = '') => { const own = fade(put(node(name, 'path', className), { d }), opacity); if (style && own.dataset.look !== style) { own.dataset.look = style; own.style.cssText = `${style};opacity:${own.style.opacity}`; } return own; };
  const text = (name, value, x, y, anchor, className, opacity, size = '') => { const own = node(name, 'text', `tour-plot-label ${className}`.trim()); if (own.textContent !== value) own.textContent = value; if (size && own.style.fontSize !== size) own.style.fontSize = size; return fade(put(own, { x, y, 'text-anchor': anchor }), opacity); };
  const box = (name, x, y, w, h, fill, opacity, r = 2) => { const own = fade(put(node(name, 'rect'), { x: w < 0 ? x + w : x, y: h < 0 ? y + h : y, width: Math.abs(w), height: Math.abs(h), rx: r }), opacity); if (own.dataset.fill !== fill) { own.dataset.fill = fill; own.style.fill = fill; } return own; };
  const onStage = (camera, name, pose) => { const { width, height } = context.layout(); point.copy(context.toWorld(context.aimPoint(name, pose))).project(camera); return [(point.x + 1) / 2 * width, (1 - point.y) / 2 * height]; };
  const BLUE = '#0072bd', INK = '#111316', PALE = '#dfe4e8', ORANGE = '#e4580c';
  let report = null;
  // ---- the circuit: a path grows from its source along the wire, then its current or its signal runs along it ----
  const RED = '#c4231c', AMBER = '#c77700', GREEN = '#0b7a5e';
  const spot = (camera, pose, at) => { const { width, height } = context.layout(); point.copy(context.toWorld(carPoint(pose, at))).project(camera); return [(point.x + 1) / 2 * width, (1 - point.y) / 2 * height]; };
  function wire(name, way, { camera, pose, colour, w, grown = 1, opacity = 1, flow = null, pulse = null }) {
    if (!(grown > 0 && opacity > 0)) return;
    const p = way.map((at) => spot(camera, pose, at)), long = [0]; for (let i = 1; i < p.length; i++) long.push(long[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    const all = long.at(-1), place = (d) => { let i = 1; while (i < long.length - 1 && long[i] < d) i++; const u = clamp01((d - long[i - 1]) / (long[i] - long[i - 1] || 1)); return [mix(p[i - 1][0], p[i][0], u), mix(p[i - 1][1], p[i][1], u)]; }, xy = ([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`;
    const part = (from, to) => { const own = [place(from)]; for (let i = 0; i < p.length; i++) if (long[i] > from && long[i] < to) own.push(p[i]); own.push(place(to)); return `M${own.map(xy).join('L')}`; }, d = part(0, all * grown), look = (stroke, wide) => `stroke:${stroke};stroke-width:${wide}px;fill:none;stroke-linecap:round;stroke-linejoin:round`;
    path(`${name}-under`, d, '', opacity * 0.9, look('#fff', w + 2.4)); path(name, d, '', opacity, look(colour, w));
    const dot = (id, at, r, level) => { const [x, y] = place(at), own = fade(put(node(`${name}-${id}`, 'circle'), { cx: x, cy: y, r }), level); if (own.dataset.fill !== colour) { own.dataset.fill = colour; own.style.fill = '#fff'; own.style.stroke = colour; own.style.strokeWidth = '1.6px'; } };
    if (flow !== null) { const gap = 34, n = Math.floor(all * grown / gap); for (let i = 0; i <= n; i++) { const at = (flow % gap + gap) % gap + i * gap; if (at < all * grown) dot(`f${i}`, at, w * 0.8 + 0.6, opacity * smooth(at / 10) * smooth((all - at) / 10)); } }
    if (pulse !== null && pulse > 0 && pulse < 1) { const at = all * pulse; path(`${name}-lit`, part(Math.max(0, at - 38), at), '', 1, look(colour, w + 2.4)); dot('p', at, w + 2.6, 1); }
  }
  function paintCircuit(clock, a, pose, camera, { narrow, still, bits }) {
    const now = clock < 9 ? clock : clock - 10, go = (from, to) => (still ? 1 : smooth((now - from) / (to - from))), W = narrow ? 2 : 2.8, own = { camera, pose }, run = still ? 0 : clock * 46;
    const name = (id, word, at, dx, dy, anchor, colour, level, big = false) => { const [x, y] = spot(camera, pose, at), size = narrow ? (big ? '13.5px' : '12px') : (big ? '17px' : '13.5px'), label = text(`c-${id}`, word.text, x + dx * (narrow ? 0.62 : 1), y + dy * (narrow ? 0.7 : 1), anchor, big ? 'tour-plot-title' : '', a * level, size), look = `fill:${colour};paint-order:stroke;stroke:#fff;stroke-width:4px;stroke-linejoin:round`; if (label.dataset.look !== look) { label.dataset.look = look; label.style.cssText = `${look};opacity:${label.style.opacity};font-size:${size}`; } };
    if (clock < 9) {
      // (the battery's side stands under its 11.4 V; past the switch the way is dark until the lever is up)
      const later = still ? 1 : 1 - 0.72 * smooth((clock - 2.5) / 0.4), run2 = clock < 2.7 ? run : null, dark = still ? 0 : go(0.45, 0.8) * (1 - smooth((clock - 2.0) / 0.3)), LIT = [['switched', 1.15, 1.45], ['feeds', 1.45, 2.05]];
      if (dark > 0) for (const [key] of LIT) CIRCUIT[key].forEach((way, i) => wire(`dark-${key}-${i}`, way, { ...own, colour: '#7d868e', w: W * 0.6, opacity: a * dark }));
      CIRCUIT.supply.forEach((way, i) => wire(`supply-${i}`, way, { ...own, colour: RED, w: W + 0.6, grown: go(0, 0.55), opacity: a * later, flow: clock > 1.1 ? run2 : null }));
      for (const [key, from, to] of LIT) CIRCUIT[key].forEach((way, i) => wire(`${key}-${i}`, way, { ...own, colour: RED, w: W + 0.6, grown: go(from, to), opacity: a * later, flow: run2 }));
      CIRCUIT.logic.forEach((way, i) => wire(`logic-${i}`, way, { ...own, colour: AMBER, w: W, grown: go(2.7, 3.4), opacity: a, flow: clock > 2.7 ? run : null }));
      { const [x, y] = spot(camera, pose, SWITCH.pivot), [ex, ey] = spot(camera, pose, [-58, -138, 6]), g = go(0.2, 0.5); path('switch-lead', `M${(x - (narrow ? 7 : 9)).toFixed(1)} ${(y + 3).toFixed(1)}L${ex.toFixed(1)} ${ey.toFixed(1)}`, '', a * g, `stroke:${INK};stroke-width:1.4px;fill:none`); }
      name('battery', WORDS.battery, [36, -24, 11], 14, -16, 'start', INK, go(0, 0.3)); name('switch', WORDS.switch, [-58, -138, 6], -7, 12, 'end', INK, go(0.2, 0.5), true); name('board', WORDS.board, [0, -66, 8], 0, 5, 'middle', INK, go(1.6, 1.9));
      name('driver', WORDS.driver, [-45, -112, -4], -14, 6, 'end', INK, go(2.6, 2.9)); name('volts', WORDS.volts, [53, -58, 17], 14, 6, 'start', RED, go(0.2, 0.5) * Math.max(later, 0.45), true); name('five', WORDS.five, [58, -142, -6], 14, 8, 'start', AMBER, go(3.0, 3.3), true);
      Object.assign(report, { circuit: clock });
      return;
    }
    const t = clock - 10, ran = still ? 1 : 1 - 0.7 * smooth((t - 2.7) / 0.3), way = (from, to) => (still ? null : (t - from) / (to - from)), stood = still ? 1 : 1 - smooth((t - 2.6) / 0.3), told = still ? 0 : 1, after = (from) => (still ? 1 : 1 - 0.55 * smooth((t - from) / 0.3)), flow = t < 2.7 ? run : null;
    CIRCUIT.inputs.forEach((line, i) => { const lit = bits >> i & 1; wire(`input-${i}`, line, { ...own, colour: BLUE, w: narrow ? 1.1 : 1.6, grown: go(0.1 + 0.02 * i, 0.7 + 0.02 * i), opacity: a * (lit && t > 3 ? 0.8 : ran * after(1.0)), pulse: lit ? way(3.2, 3.9) : null }); });
    CIRCUIT.commands.forEach((line, i) => wire(`command-${i}`, line, { ...own, colour: GREEN, w: narrow ? 1.4 : 2, grown: go(1.0, 1.6), opacity: a * ran * after(1.7), flow: t > 1.6 ? flow : null, pulse: i % 2 ? null : way(i === 2 ? 4.3 : 4.45, i === 2 ? 4.8 : 5.05) }));
    CIRCUIT.drives.forEach((line, i) => wire(`drive-${i}`, line, { ...own, colour: RED, w: W, grown: go(1.7, 2.3), opacity: a * ran, flow: t > 2.3 ? flow : null, pulse: way(i ? 4.8 : 5.05, i ? 5.3 : 5.6) }));
    name('board', WORDS.board, [0, -66, 8], 0, 5, 'middle', INK, go(0.3, 0.6) * (still ? 0 : 1 - smooth((t - 0.9) / 0.25))); name('inputs', WORDS.inputs, [44, -94, 16], 16, -4, 'start', BLUE, go(0.5, 0.8) * stood, true); name('driver', WORDS.driver, [-45, -112, -4], -14, 6, 'end', INK, go(1.2, 1.5) * stood); name('pwm', WORDS.pwm, [0, -72, 22], 0, 5, 'middle', GREEN, go(1.3, 1.6) * stood, true); name('motor', WORDS.motor, [34, 0, 8], 0, -22, 'middle', RED, go(2.0, 2.3) * stood, true);
    const step = (from) => told * smooth((t - from) / 0.2);
    name('seen', WORDS.seen, [43.5, -150, -13], 0, 40, 'middle', ORANGE, step(3.0), true); name('input', WORDS.input, [40, -94, 16], 14, -2, 'start', BLUE, step(3.8), true); name('correction', WORDS.correction, [0, -66, 8], 0, 5, 'middle', GREEN, step(4.1), true); name('wheel', WORDS.wheel, [-72, 0, 0], -16, -16, 'end', RED, step(5.2), true);
    // (what the correction does: the right wheel goes further than the left one)
    for (const [side, long] of [[1, 26], [-1, 62]]) { const g = step(5.2) * smooth((t - 5.2) / 0.9); if (g > 0) { const [x0, y0] = spot(camera, pose, [side * 82, 6, -31]), [x1, y1] = spot(camera, pose, [side * 82, 6 - long * g, -31]), l = Math.hypot(x1 - x0, y1 - y0) || 1, u = (x1 - x0) / l, v = (y1 - y0) / l, k = narrow ? 6 : 9; path(`way-${side}`, `M${x0.toFixed(1)} ${y0.toFixed(1)}L${x1.toFixed(1)} ${y1.toFixed(1)}M${(x1 - k * (u + 0.6 * v)).toFixed(1)} ${(y1 - k * (v - 0.6 * u)).toFixed(1)}L${x1.toFixed(1)} ${y1.toFixed(1)}L${(x1 - k * (u - 0.6 * v)).toFixed(1)} ${(y1 - k * (v + 0.6 * u)).toFixed(1)}`, '', a * g, `stroke:${RED};stroke-width:${narrow ? 2.4 : 3.2}px;fill:none;stroke-linecap:round;stroke-linejoin:round`); } }
    Object.assign(report, { circuit: clock });
  }
  function paintLine(item, beat, state, camera, pose) {
    const t = state.t - beat.start, [d0, d1] = item.draw.map((v) => v - beat.start), [o0, o1] = item.out.map((v) => v - beat.start), a = (state.still ? Number(t >= d0) : smooth((t - d0) / (d1 - d0))) * (1 - smooth((t - o0) / (o1 - o0)));
    if (!(a > 0)) return;
    const { width, height } = context.layout(), narrow = width < 600, c = pose.channels, s = pose.state || stateOf(c), at = (name) => onStage(camera, name, pose), show = new Set(item.show), key = item.show.join('-');
    const lamps = Array.from({ length: 14 }, (unused, i) => at(`sensor${i}`)), pitch = Math.hypot(lamps[1][0] - lamps[0][0], lamps[1][1] - lamps[0][1]), r = Math.min(8, Math.max(2.6, pitch * 0.4));
    report = { beat: beat.id, show: item.show, level: a, bits: s.bits, command: s.command, step: s.step, lamps };
    if (show.has('lamps')) lamps.forEach(([x, y], i) => { const lit = s.bits >> i & 1, own = fade(put(node(`lamp-${i}`, 'circle'), { cx: x, cy: y, r: lit ? r * 1.15 : r * 0.8 }), a), look = lit ? `fill:${ORANGE};stroke:#fff;stroke-width:1.6px` : 'fill:#fff;stroke:#5c6670;stroke-width:1.2px;fill-opacity:.92'; if (own.dataset.look !== look) { own.dataset.look = look; own.style.cssText = `${look};opacity:${own.style.opacity}`; } });
    if (show.has('error')) {
      const [mx, my] = at('ahead'), [lx, ly] = lamps[0], [rx, ry] = lamps[13], off = my < (ly + ry) / 2 ? -1 : 1, y = my + off * 14, x0 = (lx + rx) / 2, seen = s.error === null ? x0 : at('seen')[0];
      path('error-line', `M${lx.toFixed(1)} ${y.toFixed(1)}H${rx.toFixed(1)}M${x0.toFixed(1)} ${(y - 7).toFixed(1)}V${(y + 7).toFixed(1)}`, 'tour-plot-axis', a, 'stroke:#30383f;stroke-width:1.2px;fill:none');
      path('error-way', Math.abs(seen - x0) > 1 ? `M${x0.toFixed(1)} ${y.toFixed(1)}H${seen.toFixed(1)}` : '', '', a, `stroke:${ORANGE};stroke-width:5px;fill:none`);
      path('error-mark', `M${seen.toFixed(1)} ${(y - off * 5).toFixed(1)}l-6 ${(off * 11).toFixed(1)}h12Z`, '', a, `fill:${ORANGE};stroke:#fff;stroke-width:1px`);
      text('error-name', WORDS.error.text, x0, off < 0 ? y - 16 : y + 25, 'middle', 'tour-plot-title', a, narrow ? '12px' : '13px');
    }
    if (show.has('wheels') && s.command) for (const [name, k, side] of [['left', 0, 1], ['right', 1, -1]]) {
      const [px0, py0] = at(name), px = show.has('steps') ? (narrow ? width - (k ? 34 : 92) : width - (k ? 84 : 184)) : px0, py = show.has('steps') ? height * (narrow ? 0.3 : 0.46) : py0, [qx] = at('ahead'), out = px > qx ? 1 : -1, w = narrow ? 11 : 16, x = show.has('steps') ? px : Math.min(width - 34, Math.max(34, px + out * (narrow ? 12 : 26))), fixed = show.has('steps'), tall = narrow ? 48 : 74, value = s.command[k], h = tall * value / 255;
      box(`${name}-back`, x - w / 2, py - tall, w, 2 * tall, PALE, a, 3); box(`${name}-bar`, x - w / 2, py, w, -h, value < 0 ? '#5c6670' : BLUE, a, 2);
      path(`${name}-zero`, `M${(x - w / 2 - 5).toFixed(1)} ${py.toFixed(1)}h${w + 10}`, 'tour-plot-axis', a, 'stroke:#111316;stroke-width:1.4px;fill:none');
      text(`${name}-value`, String(value), x, py - tall - 8, 'middle', 'tour-plot-title', a, narrow ? '13px' : '16px'); text(`${name}-name`, narrow ? name[0].toUpperCase() + name.slice(1) : WORDS[name].text, x, py - tall - (narrow ? 24 : 28), 'middle', '', a, '12px'); void side; void fixed;
    }
    if (show.has('steps') && s.step) { const [x, y] = narrow ? [width - 14, height * 0.3 + 72] : [width - 40, height * 0.46 + 106]; text('step', WORDS.steps[s.step - 1].text, x, y, 'end', 'tour-plot-title', a, narrow ? '13px' : '15px'); }
    for (const kind of ['slip', 'grip']) if (show.has(kind)) {
      const turning = kind === 'slip' ? ORANGE : BLUE;
      for (const side of ['left', 'right']) { const [x, y] = at(`${side}_back`), R = narrow ? 24 : 38, spin = c.spin / 22; const p = (v) => `${(x + R * Math.cos(v)).toFixed(1)} ${(y + R * Math.sin(v)).toFixed(1)}`; for (const n of [0, 1, 2]) path(`${kind}-${side}-${n}`, `M${p(spin + n * 2.094)}A${R} ${R} 0 0 1 ${p(spin + n * 2.094 + 1.25)}`, '', a, `stroke:${turning};stroke-width:2.4px;fill:none;stroke-linecap:round`); }
      const [x, y] = at('left_back'), [x2, y2] = at('right_back'), low = Math.max(y, y2); text(`${kind}-name`, WORDS[`${kind}s`].text, (x + x2) / 2, Math.min(height - 8, low + (narrow ? 40 : 54)), 'middle', 'tour-plot-title', a, narrow ? '13px' : '15px');
    }
    if (show.has('mass')) { const [x, y] = at('wing'), dx = narrow ? 14 : 34, dy = narrow ? 44 : 62; path('mass-lead', `M${x.toFixed(1)} ${y.toFixed(1)}l${-dx} ${dy - 14}`, '', a, 'stroke:#111316;stroke-width:1.3px;fill:none'); text('mass-name', WORDS.mass.text, x - dx, y + dy, 'middle', 'tour-plot-title', a, narrow ? '14px' : '17px'); }
    if (show.has('gauge')) {
      const mid = (lamps[0][0] + lamps[13][0]) / 2, half = Math.min(narrow ? width / 2 - 26 : 230, Math.max(110, Math.abs(lamps[0][0] - lamps[13][0]) * 0.5)), x0 = mid - half, x1 = mid + half, y = Math.min(...lamps.map((p) => p[1])) - (narrow ? 62 : 96), px = (v) => mix(x0, x1, v / READS.to);
      const own = lamps[READS.sensor], cover = smooth((13 - Math.abs(sensorX(READS.sensor) - s.shift)) / 6), value = mix(800, 175, cover);
      box('gauge-back', x0, y, x1 - x0, 12, PALE, a, 3); box('gauge-tape', px(READS.tape[0]), y, px(READS.tape[1]) - px(READS.tape[0]), 12, ORANGE, a * mix(0.4, 1, cover), 2); box('gauge-floor', px(READS.floor[0]), y, px(READS.floor[1]) - px(READS.floor[0]), 12, '#6f767d', a * mix(1, 0.4, cover), 2);
      text('gauge-tape-name', WORDS.tape.text, px(175), y - 24, 'middle', 'tour-plot-title', a, '13px'); text('gauge-tape-range', '80–270', px(175), y - 9, 'middle', '', a, '12px'); text('gauge-floor-name', WORDS.floor.text, px(800), y - 24, 'middle', 'tour-plot-title', a, '13px'); text('gauge-floor-range', '700–900', px(800), y - 9, 'middle', '', a, '12px');
      text('gauge-0', '0', x0, y + 27, 'middle', 'tour-plot-tick', a); text('gauge-1023', '1023', x1, y + 27, 'middle', 'tour-plot-tick', a);
      const x = px(value); path('gauge-link', `M${x.toFixed(1)} ${(y + 24).toFixed(1)}V${(y + 34).toFixed(1)}L${own[0].toFixed(1)} ${(own[1] - r * 1.8).toFixed(1)}`, 'tour-plot-axis', a, 'stroke:#30383f;stroke-width:1.1px;fill:none'); path('gauge-mark', `M${x.toFixed(1)} ${(y + 13).toFixed(1)}l-6 11h12Z`, '', a, `fill:${INK}`);
      const ringed = fade(put(node('gauge-ring', 'circle'), { cx: own[0], cy: own[1], r: r * 1.8 }), a); if (!ringed.dataset.look) { ringed.dataset.look = '1'; ringed.style.fill = 'none'; ringed.style.stroke = INK; ringed.style.strokeWidth = '1.4px'; }
      report.reading = value;
    }
    if (show.has('pitch')) {
      const own = lamps.slice(7), [ax, ay] = own[0], [bx, by] = own[1], mm = c.narrow > 0.5 ? WORDS.four : WORDS.eight, y = Math.max(ay, by) + 24;
      path('pitch-line', `M${ax.toFixed(1)} ${(ay + 9).toFixed(1)}V${(y + 4).toFixed(1)}M${bx.toFixed(1)} ${(by + 9).toFixed(1)}V${(y + 4).toFixed(1)}M${ax.toFixed(1)} ${y.toFixed(1)}H${bx.toFixed(1)}`, '', a, 'stroke:#111316;stroke-width:1.5px;fill:none'); text('pitch-name', mm.text, (ax + bx) / 2, y + 22, 'middle', 'tour-plot-title', a, '16px');
    }
    if (show.has('weights')) {
      const [x, y] = at('board'), [xe] = at('board_end'), long = Math.max(120, xe - x), done = c.first > 0.5 ? 0 : clamp01(c.reading / 284);
      box('weight-1', x, y, long, 12, '#8a949d', a, 2); text('weight-1-name', WORDS.one.text, x, y - 8, 'start', '', a, '12.5px'); text('weight-1-value', WORDS.first.text, x + long, y - 8, 'end', 'tour-plot-title', a, '14px');
      if (done > 0) { const w = long * 284 / 428; box('weight-2', x, y + 40, w * done, 12, BLUE, a, 2); text('weight-2-name', WORDS.two.text, x, y + 32, 'start', '', a * done, '12.5px'); text('weight-2-value', WORDS.second.text, x + w + 8, y + 51, 'start', 'tour-plot-title', a * smooth((done - 0.7) / 0.3), '14px'); }
    }
    if (show.has('clock')) {
      const seconds = c.lap, long = narrow ? Math.min(230, width - 60) : 260, x = narrow ? (width - long) / 2 : width - long - 56, y = narrow ? 48 : height - 62, px = (v) => x + long * v / LAP;
      text('clock-value', `${seconds.toFixed(seconds < LAP ? 1 : 0)} s`, x + long, y - 12, 'end', 'tour-plot-title', a, '22px'); text('clock-name', WORDS.lap.text, x, y - 12, 'start', '', a * smooth((seconds - LAP + 0.05) / 0.05), '12.5px');
      box('clock-back', x, y, long, 7, PALE, a, 3); box('clock-bar', x, y, Math.max(0.1, long * seconds / LAP), 7, BLUE, a, 3); path('clock-15', `M${px(15).toFixed(1)} ${(y - 5).toFixed(1)}v17`, '', a, 'stroke:#111316;stroke-width:1.4px;fill:none'); text('clock-15-name', WORDS.target.text, px(15), y + 27, 'middle', '', a, '12px');
      report.seconds = seconds;
    }
    if (show.has('power') || show.has('signal')) paintCircuit(c.circuit, a, pose, camera, { narrow, width, height, still: state.still, bits: s.bits });
    void key;
  }
  return {
    paint(state, camera, pose) {
      used.clear(); report = null;
      const beat = state.free || state.ended ? null : context.beatAt(state.t);
      if (beat && pose) for (const item of liveOf(beat)) paintLine(item, beat, state, camera, pose);
      for (const [name, own] of nodes) { const value = used.has(name) ? '' : 'none'; if (own.style.display !== value) own.style.display = value; }
    },
    report: () => report, dispose() { layer.remove(); },
  };
}
export const withLive = (toolkit) => Object.freeze({
  strings: (beat) => [...toolkit.strings(beat), ...liveOf(beat).flatMap((item) => said(item).map((own) => ({ field: 'overlay:line', ...own })))],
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
