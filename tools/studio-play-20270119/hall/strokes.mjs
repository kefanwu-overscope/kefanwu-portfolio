// node strokes.mjs <look/strokes.js> > strokes.json : the interface designer's letter paths as polylines (cap height 100, y down)
import { pathToFileURL } from 'node:url';
const { GLYPHS } = await import(pathToFileURL(process.argv[2]));
const out = {};
for (const [ch, [w, d]] of Object.entries(GLYPHS)) {
  const t = d.match(/[A-Z]|-?\d*\.?\d+/g); let i = 0, c = '', x = 0, y = 0, sx = 0, sy = 0, lx = 0, ly = 0, line = null; const lines = [], num = () => +t[i++];
  const cubic = (a, b, e, f, g, h) => { const p = x, q = y; for (let k = 1; k <= 12; k++) { const s = k / 12, r = 1 - s; line.push([r ** 3 * p + 3 * r * r * s * a + 3 * r * s * s * e + s ** 3 * g, r ** 3 * q + 3 * r * r * s * b + 3 * r * s * s * f + s ** 3 * h]); } lx = e; ly = f; x = g; y = h; };
  while (i < t.length) {
    if (/[A-Z]/.test(t[i])) c = t[i++];
    if (c === 'M') { x = num(); y = num(); sx = x; sy = y; line = [[x, y]]; lines.push(line); c = 'L'; }
    else if (c === 'L') { x = num(); y = num(); line.push([x, y]); }
    else if (c === 'H') { x = num(); line.push([x, y]); }
    else if (c === 'V') { y = num(); line.push([x, y]); }
    else if (c === 'Z') { line.push([sx, sy]); x = sx; y = sy; }
    else if (c === 'C') cubic(num(), num(), num(), num(), num(), num());
    else if (c === 'S') { const a = 2 * x - lx, b = 2 * y - ly; cubic(a, b, num(), num(), num(), num()); }
    else if (c === 'A') { // half turns of the round letters: centre from the end points
      let rx = num(), ry = num(); num(); const large = num(), sweep = num(), X = num(), Y = num(), dx = (x - X) / 2, dy = (y - Y) / 2, l = (dx / rx) ** 2 + (dy / ry) ** 2; if (l > 1) { rx *= Math.sqrt(l); ry *= Math.sqrt(l); }
      const s = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, (rx * rx * ry * ry - rx * rx * dy * dy - ry * ry * dx * dx) / (rx * rx * dy * dy + ry * ry * dx * dx))), cx1 = s * rx * dy / ry, cy1 = -s * ry * dx / rx, cx = cx1 + (x + X) / 2, cy = cy1 + (y + Y) / 2;
      let a = Math.atan2((y - cy) / ry, (x - cx) / rx), b = Math.atan2((Y - cy) / ry, (X - cx) / rx); if (sweep && b < a) b += 2 * Math.PI; if (!sweep && b > a) b -= 2 * Math.PI;
      for (let k = 1; k <= 18; k++) { const q = a + (b - a) * k / 18; line.push([cx + rx * Math.cos(q), cy + ry * Math.sin(q)]); } x = X; y = Y;
    }
  }
  out[ch] = [w, lines.map((l) => l.map(([a, b]) => [Math.round(a * 100) / 100, Math.round(b * 100) / 100]))];
}
console.log(JSON.stringify(out));
