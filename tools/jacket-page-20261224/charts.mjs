// The two drawn charts of the jA/Cket cooling module's page, as vectors:
//   assets/jacket-20270116/model-before-after-correction.svg   one processor at four power settings
//   assets/jacket-20261224/cold-heatsink-temperature.svg   the full-loop test, one reading every 30 seconds
// and their part of assets/jacket-20261224/provenance.json (written by provenance.mjs).
//
//   node tools/jacket-page-20261224/charts.mjs [--check]
//
// Each file holds the same chart three times, for three widths it is drawn at (a media query in a picture is asked
// against the picture's own box), so its small type is never under 11 px on a phone and never oversized on a desktop.
// The letters are the site's own Inter, inside the file: a picture cannot use the page's fonts.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { MODEL_RUNS, TEST_READINGS } from './data.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const OUT = (name) => `${ROOT}assets/${name.startsWith('model-') ? 'jacket-20270116' : 'jacket-20261224'}/${name}`;
const W = 640, H = 470;
const INK = '#111316', TEXT = '#30383f', MUTED = '#4b535b', HAIR = '#d9dde1', ACCENT = '#245cab', CONTROL = '#8a9299';
const n = (value) => String(Math.round(value * 100) / 100);
const esc = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;');
const label = (x, y, text, { size, anchor = 'start', fill = TEXT, weight = 400, halo }) =>
  `<text${halo ? ' class="on"' : ''} x="${n(x)}" y="${n(y)}" font-size="${size}"${anchor === 'start' ? '' : ` text-anchor="${anchor}"`} fill="${fill}"${weight === 400 ? '' : ` font-weight="${weight}"`}>${esc(text)}</text>`;
const line = (x1, y1, x2, y2, stroke, width) => `<path d="M${n(x1)} ${n(y1)}L${n(x2)} ${n(y2)}" stroke="${stroke}" stroke-width="${width}" fill="none"/>`;

// The three drawings: from how wide on the page, the size of the type, and whether every value is written.
const SIZES = [
  { name: 'wide', from: 560, type: 13, small: 12.6, values: 'all' },
  { name: 'middle', from: 400, to: 560, type: 18, small: 18, values: 'some' },
  { name: 'narrow', from: 280, to: 400, type: 26, small: 26, values: 'some' },
  { name: 'least', to: 280, type: 29, small: 29, values: 'some' },
];
// Below the drawing's last line on phones and small tablets: the page's enlarge button lies on the picture's lower right corner.
const CLEAR = { wide: 0, middle: 14, narrow: 20, least: 26 };
const font = readFileSync(`${ROOT}assets/fonts/Inter-500.woff2`).toString('base64');
function file(title, description, draw) {
  const shown = SIZES.map(({ name, from, to }) => {
    const range = [from && `(min-width:${from}px)`, to && `(max-width:${to - 0.02}px)`].filter(Boolean).join(' and ');
    return `@media ${range}{.${name}{display:inline}}`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W * 2}" height="${H * 2}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="t d">
<title id="t">${esc(title)}</title>
<desc id="d">${esc(description)}</desc>
<style>@font-face{font-family:"Inter";font-weight:100 900;src:url("data:font/woff2;base64,${font}") format("woff2")}
text{font-family:"Inter",ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;font-variant-numeric:tabular-nums}
.on{paint-order:stroke;stroke:#fff;stroke-width:4px;stroke-linejoin:round}
.wide,.middle,.narrow,.least{display:none}${shown}</style>
<rect width="${W}" height="${H}" fill="#fff"/>
${SIZES.map((size) => `<g class="${size.name}">${draw(size)}</g>`).join('\n')}
</svg>
`;
}

// Three marks a run, told apart by shape as well as by colour.
const MARKS = {
  measured: (x, y, r) => `<circle cx="${n(x)}" cy="${n(y)}" r="${r}" fill="${INK}"/>`,
  untuned: (x, y, r) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r - 0.75)}" fill="#fff" stroke="${MUTED}" stroke-width="2"/>`,
  tuned: (x, y, r) => `<path d="M${n(x)} ${n(y - r - 1.4)}L${n(x + r + 1.4)} ${n(y)}L${n(x)} ${n(y + r + 1.4)}L${n(x - r - 1.4)} ${n(y)}Z" fill="${ACCENT}"/>`,
};
const SERIES = [['measured', 'Measured'], ['untuned', 'Raw model'], ['tuned', 'Corrected model']];

function modelChart({ name, type, small, values }) {
  const wide = name === 'wide', least = name === 'least', narrow = least || name === 'narrow';
  const r = narrow ? 9 : wide ? 6 : 7.5;
  const out = [];
  // The axis is named above its numbers, the key stands under that.
  const heading = type * 1.05;
  out.push(label(0, heading, narrow ? 'Highest average core temp. (°C)' : 'Highest average core temperature (°C)', { size: type, fill: INK, weight: 600 }));
  let top = heading + type * 1.75, x = 0;
  const step = wide ? [0, 100, 236] : name === 'middle' ? [0, 134, 318] : null;
  SERIES.forEach(([key, words], index) => {
    if (step) x = step[index];
    const y = narrow ? top + (index ? 1 : 0) * type * 1.35 : top;
    if (narrow) x = [0, 0, least ? 296 : 262][index];
    const text = narrow ? ['Measured', 'Raw model', 'Corrected'][index] : words;
    out.push(MARKS[key](x + r + 1.4, y - type * 0.34, r), label(x + 2 * r + type * 0.7, y, text, { size: type }));
  });
  if (narrow) top += type * 1.35;
  const plot = { left: Math.ceil(type * 2.52 + 3), right: W - 2, top: top + type * 1.7, bottom: H - (narrow ? type * 4.2 + 8 : (wide ? 44 : 64) + CLEAR[name]) };
  const Y = (value) => plot.bottom - (value / 120) * (plot.bottom - plot.top);
  for (let value = 0; value <= 120; value += narrow ? 40 : 20) {
    out.push(line(plot.left, Y(value), plot.right, Y(value), value ? HAIR : CONTROL, 1),
      label(plot.left - type * 0.6, Y(value) + type * 0.36, String(value), { size: type, anchor: 'end', fill: MUTED }));
  }
  const band = (plot.right - plot.left) / MODEL_RUNS.length;
  MODEL_RUNS.forEach((run, index) => {
    const centre = plot.left + band * (index + 0.5);
    const gap = band * (wide ? 0.27 : 0.26);
    // The room between the measured value and the model's, before and after.
    [['measured', run.measured, -gap], ['untuned', run.untuned, 0], ['tuned', run.tuned, gap]].forEach(([key, value, dx]) => {
      out.push(MARKS[key](centre + dx, Y(value), r));
      if (values === 'all') out.push(label(centre + dx, Y(value) - type * 0.95, key === 'measured' ? String(value) : value.toFixed(1), { size: type, anchor: 'middle', fill: INK, halo: true }));
    });
    const about = run.about ? (least ? '≈' : 'about ') : '';
    const under = plot.bottom + type * 1.5;
    out.push(label(centre, under, `${about}${run.loggedW}${narrow ? '' : ' W'}`, { size: type, anchor: 'middle', fill: INK, weight: narrow ? 400 : 500 }));
    if (run.modelW !== run.loggedW) out.push(label(centre, under + small * (narrow ? 2.7 : 1.35), narrow ? String(run.modelW) : wide ? `model given ${run.modelW} W` : `model: ${run.modelW} W`, { size: small, anchor: 'middle', fill: MUTED }));
  });
  if (narrow) out.push(label(0, plot.bottom + type * 2.85, 'Logged power (W)', { size: type, fill: MUTED }), label(0, plot.bottom + type * 4.2, 'Model given (W)', { size: type, fill: MUTED }));
  return out.join('');
}

function testChart({ name, type, values }) {
  const wide = name === 'wide', narrow = name === 'narrow' || name === 'least';
  const r = narrow ? 7 : wide ? 4.5 : 6;
  const out = [label(0, type * 1.05, 'Cold heatsink temperature (°C)', { size: type, fill: INK, weight: 600 })];
  const plot = { left: Math.ceil(type * 1.88 + 3), right: W - r - 2, top: type * 2.9, bottom: H - type * 3.1 - CLEAR[name] };
  const X = (minute) => plot.left + r + 2 + (minute / 6.5) * (plot.right - plot.left - r - 2);
  const Y = (value) => plot.bottom - (value / 25) * (plot.bottom - plot.top);
  for (let value = 0; value <= 25; value += 5) {
    out.push(line(plot.left, Y(value), W, Y(value), value ? HAIR : CONTROL, 1),
      label(plot.left - type * 0.6, Y(value) + type * 0.36, String(value), { size: type, anchor: 'end', fill: MUTED }));
  }
  for (let minute = 0; minute <= 6; minute++) {
    out.push(line(X(minute), plot.bottom, X(minute), plot.bottom + 5, CONTROL, 1),
      label(X(minute), plot.bottom + type * 1.45, String(minute), { size: type, anchor: 'middle', fill: MUTED }));
  }
  out.push(label(plot.right + r, plot.bottom + type * 2.75, 'Time (minutes)', { size: type, anchor: 'end' }));
  out.push(`<path d="M${TEST_READINGS.map(([minute, value]) => `${n(X(minute))} ${n(Y(value))}`).join('L')}" fill="none" stroke="${ACCENT}" stroke-width="${narrow ? 3.5 : wide ? 2 : 2.75}" stroke-linejoin="round"/>`);
  // A ring of the paper keeps neighbouring marks apart from the line.
  TEST_READINGS.forEach(([minute, value]) => out.push(`<circle cx="${n(X(minute))}" cy="${n(Y(value))}" r="${r}" fill="${ACCENT}" stroke="#fff" stroke-width="${wide ? 1.5 : 2}"/>`));
  // The start, the minute from which it stays below 7, the lowest reading and the last.
  const written = [[0, 'start', type * 0.7, type * 0.1], [4, 'middle', 0, -type * 0.95], [5, 'middle', 0, type * (narrow ? 1.35 : 1.6)], [6.5, 'end', r, -type * 1.0]];
  for (const [minute, anchor, dx, dy] of written) {
    const value = TEST_READINGS.find(([at]) => at === minute)[1];
    out.push(label(X(minute) + dx, Y(value) + dy, value.toFixed(1), { size: type, anchor, fill: INK, weight: 600, halo: true }));
  }
  return out.join('');
}

export const CHARTS = {
  'model-before-after-correction.svg': file('One processor at four power settings: highest average core temperature, with the model before and after one fixed correction per run',
    MODEL_RUNS.map((run) => `${run.about ? 'About ' : ''}${run.loggedW} W logged${run.modelW !== run.loggedW ? `, ${run.modelW} W given to the model` : ''}: measured ${run.measured} °C, raw model ${run.untuned.toFixed(1)} °C, corrected by ${run.correction} °C: ${run.tuned.toFixed(1)} °C.`).join(' '), modelChart),
  'cold-heatsink-temperature.svg': file('Cold heatsink temperature, read by infrared thermometer in the full-loop test',
    TEST_READINGS.map(([minute, value]) => `${minute} min: ${value.toFixed(1)} °C`).join('; ') + '.', testChart),
};

if (process.argv[1] && fileURLToPath(import.meta.url).toLowerCase() === process.argv[1].replaceAll('/', '\\').toLowerCase()) {
  const check = process.argv.includes('--check');
  for (const [name, svg] of Object.entries(CHARTS)) {
    if (check) {
      if (readFileSync(OUT(name), 'utf8') !== svg) throw new Error(`${name} is not what charts.mjs draws`);
    } else writeFileSync(OUT(name), svg);
    console.log(`${check ? 'same' : 'wrote'} ${name} ${Buffer.byteLength(svg)} bytes`);
  }
}
