// The dot-matrix display: round lamps behind smoked glass. Words and numbers are drawn once in the site's own Inter Tight, small and hidden,
// and every lamp takes the average of the patch it stands on as its brightness. So the letters keep their curves (it is a display, not
// pixel lettering), any word or number works, and moving a line by less than a lamp moves smoothly.
//
// lines: [{ text, at: [x, y], size, align: 'left' | 'center' | 'right', power: 0..1, weight }]  x and y in lamps, y is the baseline, size is the height of a capital.
// bars:  [{ x, y, width, height, power }] in lamps
export const LAMP = { on: [255, 182, 77], hot: [255, 232, 190], off: 'rgba(255, 190, 110, .085)', fine: 8, face: '"Inter Tight"', capital: 0.727 };
let sheet = null;

export function brightness({ columns, rows, lines = [], bars = [] }) {
  const k = LAMP.fine; sheet ||= document.createElement('canvas'); sheet.width = columns * k; sheet.height = rows * k;
  const g = sheet.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#000'; g.fillRect(0, 0, sheet.width, sheet.height);
  for (const { text, at: [x, y], size, align = 'left', power = 1, weight = 700, track = 0.03 } of lines) {
    g.font = `${weight} ${size * k / LAMP.capital}px ${LAMP.face}, sans-serif`; g.textAlign = align; g.textBaseline = 'alphabetic'; g.letterSpacing = `${track * size * k}px`; g.fontVariantNumeric = 'tabular-nums'; g.fillStyle = `rgba(255,255,255,${power})`; g.fillText(text, x * k, y * k);
  }
  for (const { x, y, width, height, power = 1 } of bars) { g.fillStyle = `rgba(255,255,255,${power})`; g.fillRect(x * k, y * k, width * k, height * k); }
  const { data } = g.getImageData(0, 0, sheet.width, sheet.height), out = new Float32Array(columns * rows);
  for (let row = 0; row < rows; row++) for (let column = 0; column < columns; column++) { let sum = 0; for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) sum += data[4 * ((row * k + j) * sheet.width + column * k + i)]; out[row * columns + column] = sum / (255 * k * k); }
  return out;
}

// The two layouts. Both measure the words first: nothing ever runs into its neighbour or over the edge, however long a score gets.
export function layout({ columns, big, up, down, word }) {
  sheet ||= document.createElement('canvas'); const g = sheet.getContext('2d', { willReadFrequently: true }), left = 3, right = columns - 3;
  const wide = (text, size, weight) => { g.font = `${weight} ${100 / LAMP.capital}px ${LAMP.face}, sans-serif`; g.letterSpacing = '3px'; g.fontVariantNumeric = 'tabular-nums'; return g.measureText(text).width / 100 * size; };
  if (word) { const size = Math.min(12, (right - left) / wide(word, 1, 700)); return [{ text: word, at: [columns / 2, 14 + size / 2], size, align: 'center' }]; }
  const beside = Math.max(wide(up, 1, 600), wide(down, 1, 600)), gap = 6, least = 7; let size = 17.5, small = (right - left - gap - wide(big, size, 700)) / beside;
  if (small < least) { small = least; size = Math.min(size, (right - left - gap - small * beside) / wide(big, 1, 700)); } small = Math.min(small, 8);
  return [{ text: big, at: [left, 13 + size / 2], size }, { text: up, at: [right, 11.5], size: small, weight: 600, align: 'right' }, { text: down, at: [right, 23.5], size: small, weight: 600, align: 'right' }];
}

// One picture of the display into a canvas that is `columns * pitch` by `rows * pitch` CSS pixels large.
export function draw(canvas, { columns, rows, pitch, ratio = devicePixelRatio, level = 1, say, ...what }) {
  if (say) what.lines = layout({ columns, ...say });
  const values = brightness({ columns, rows, ...what }), p = pitch * ratio, g = canvas.getContext('2d'); canvas.width = Math.round(columns * p); canvas.height = Math.round(rows * p); canvas.style.width = `${columns * pitch}px`; canvas.style.height = `${rows * pitch}px`;
  g.clearRect(0, 0, canvas.width, canvas.height);
  const disc = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill(); };
  // unlit lamps: a faint bead with a darker lower half, so that the glass has something behind it
  for (let i = 0; i < values.length; i++) { const x = (i % columns + 0.5) * p, y = (Math.floor(i / columns) + 0.5) * p; g.fillStyle = LAMP.off; disc(x, y, p * 0.4); }
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < values.length; i++) { const v = Math.pow(values[i], 0.8) * level; if (v < 0.04) continue; const x = (i % columns + 0.5) * p, y = (Math.floor(i / columns) + 0.5) * p, [a, b, c] = LAMP.on;
    const glow = g.createRadialGradient(x, y, 0, x, y, p * 1.25); glow.addColorStop(0, `rgba(${a},${b},${c},${0.42 * v})`); glow.addColorStop(1, `rgba(${a},${b},${c},0)`); g.fillStyle = glow; g.fillRect(x - p * 1.25, y - p * 1.25, p * 2.5, p * 2.5); }
  g.globalCompositeOperation = 'source-over';
  for (let i = 0; i < values.length; i++) { const v = Math.pow(values[i], 0.8) * level; if (v < 0.04) continue; const x = (i % columns + 0.5) * p, y = (Math.floor(i / columns) + 0.5) * p, [a, b, c] = LAMP.on, [d, e, f] = LAMP.hot, h = Math.max(0, v - 0.45) * 1.3;
    g.fillStyle = `rgba(${a},${b},${c},${Math.min(1, 0.12 + v)})`; disc(x, y, p * (0.37 + 0.1 * v)); if (h > 0.02) { g.fillStyle = `rgba(${d},${e},${f},${h})`; disc(x, y, p * 0.27); } }
}
