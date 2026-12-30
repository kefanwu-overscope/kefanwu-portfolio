// A single-stroke alphabet of our own (capitals, figures, a few signs). Cap height 100, baseline at 100. [width, path]
// Look C writes it with a thin pen, look B makes round sign letters of it with a thick one.
export const GLYPHS = {
  A: [74, 'M0 100L37 0L74 100M12.6 66H61.4'],
  B: [62, 'M0 0V100H34A28 27 0 0 0 34 46H0M34 46A24 23 0 0 0 34 0H0'],
  C: [72, 'M71 21C63 7 51 0 38 0C15 0 0 20 0 50S15 100 38 100C51 100 63 93 71 79'],
  D: [70, 'M0 0V100H26C54 100 70 80 70 50S54 0 26 0Z'],
  E: [54, 'M54 0H0V100H54M0 48H46'],
  F: [52, 'M52 0H0V100M0 48H44'],
  G: [76, 'M72 21C64 7 52 0 38 0C15 0 0 20 0 50S15 100 38 100C60 100 75 85 76 56H46'],
  H: [66, 'M0 0V100M66 0V100M0 48H66'],
  I: [0, 'M0 0V100'],
  J: [46, 'M46 0V70C46 90 37 100 23 100S0 90 0 72'],
  K: [64, 'M0 0V100M61 0L0 62M22 40L64 100'],
  L: [50, 'M0 0V100H50'],
  M: [82, 'M0 100V0L41 66L82 0V100'],
  N: [68, 'M0 100V0L68 100V0'],
  O: [80, 'M40 0C16 0 0 20 0 50S16 100 40 100S80 80 80 50S64 0 40 0Z'],
  P: [60, 'M0 100V0H33A27 28 0 0 1 33 56H0'],
  Q: [80, 'M40 0C16 0 0 20 0 50S16 100 40 100S80 80 80 50S64 0 40 0ZM50 72L82 106'],
  R: [62, 'M0 100V0H33A26 27 0 0 1 33 54H0M34 54L62 100'],
  S: [62, 'M58 18C52 6 43 0 31 0C14 0 3 10 3 25C3 40 15 45 31 49C49 53 61 59 61 75C61 91 48 100 31 100C15 100 5 93 0 80'],
  T: [66, 'M0 0H66M33 0V100'],
  U: [66, 'M0 0V62C0 87 12 100 33 100S66 87 66 62V0'],
  V: [72, 'M0 0L36 100L72 0'],
  W: [102, 'M0 0L25 100L51 16L77 100L102 0'],
  X: [66, 'M0 0L66 100M66 0L0 100'],
  Y: [68, 'M0 0L34 52V100M68 0L34 52'],
  Z: [62, 'M2 0H60L0 100H62'],
  0: [60, 'M30 0C11 0 0 19 0 50S11 100 30 100S60 81 60 50S49 0 30 0Z'],
  1: [24, 'M0 20L24 0V100'],
  2: [58, 'M2 27C3 10 13 0 29 0S56 10 56 27C56 42 46 52 34 63L0 100H58'],
  3: [58, 'M3 20C7 7 16 0 28 0C44 0 54 10 54 24S44 47 27 47C46 47 58 58 58 73S45 100 28 100C14 100 4 92 0 79'],
  4: [64, 'M48 100V0L0 71H64'],
  5: [58, 'M52 0H9L5 45C11 39 19 36 28 36C46 36 58 48 58 67S46 100 28 100C14 100 4 92 0 80'],
  6: [58, 'M48 3C20 15 0 40 0 68C0 88 12 100 29 100S58 88 58 68S46 38 29 38S1 50 0 68'],
  7: [58, 'M0 0H58L20 100'],
  8: [60, 'M30 47C15 47 4 37 4 24S15 0 30 0S56 10 56 24S45 47 30 47C12 47 0 58 0 73S12 100 30 100S60 90 60 73S48 47 30 47Z'],
  9: [58, 'M10 97C38 85 58 60 58 32C58 12 46 0 29 0S0 12 0 32S12 62 29 62S57 50 58 32'],
  '.': [2, 'M0 98V100'], ',': [6, 'M5 96L0 112'], ':': [2, 'M1 38V40M1 88V90'], '-': [34, 'M0 54H34'], '+': [46, 'M23 31V77M0 54H46'], '/': [44, 'M0 104L44 -4'],
  "'": [2, 'M1 0V20'], '(': [18, 'M18 -8C-6 28 -6 72 18 108'], ')': [18, 'M0 -8C24 28 24 72 0 108'], '°': [24, 'M12 0A12 12 0 1 0 12.1 0Z'], '?': [50, 'M2 24C4 9 12 0 26 0S50 9 50 25C50 46 26 46 26 70M26 97V100'], '!': [2, 'M1 0V72M1 97V100'],
};
const CLOSE = { LT: -16, LY: -14, LV: -12, AT: -12, TA: -14, AV: -14, VA: -14, AY: -14, YA: -14, PA: -12, RT: -4, AW: -8, TO: -6, OT: -6, TR: -4, 74: -8 };
const noise = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; };
// pen: stroke width in cap-height units (100 = the height of a capital). hand 0..1: how much the letters wander.
export function lettering(text, { pen = 8, gap = 22, space = 46, hand = 0, wide = 1, seed = 1, slant = 0, title = text } = {}) {
  let x = 0, out = '', before = '', n = seed * 17;
  for (const ch of String(text).toUpperCase()) {
    if (ch === ' ') { x += space; before = ''; continue; }
    const glyph = GLYPHS[ch]; if (!glyph) throw new Error(`no letter for ${ch}`);
    if (before) x += gap + (CLOSE[before + ch] || 0);
    n += 1; const dy = noise(n) * 2.6 * hand, turn = noise(n + 0.37) * 1.7 * hand, grow = 1 + noise(n + 0.71) * 0.035 * hand;
    out += `<path d="${glyph[1]}" transform="translate(${x.toFixed(1)} ${dy.toFixed(1)}) rotate(${turn.toFixed(2)} ${glyph[0] / 2} 50) scale(${(wide * grow).toFixed(3)} ${grow.toFixed(3)})"/>`;
    x += glyph[0] * wide; before = ch;
  }
  const p = pen / 2 + 3, low = /[,Q()/]/i.test(text) ? 12 : 0;
  return `<svg class="ink" role="img" aria-label="${title}" viewBox="${-p} ${-p} ${(x + 2 * p).toFixed(1)} ${100 + 2 * p + low}" style="--em:${((100 + 2 * p + low) / 100).toFixed(3)}" fill="none" stroke="currentColor" stroke-width="${pen}" stroke-linecap="round" stroke-linejoin="round"><g${slant ? ` transform="skewX(${-slant})"` : ''}>${out}</g></svg>`;
}
