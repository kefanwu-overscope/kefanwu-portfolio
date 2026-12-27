'use strict';
// The four maps of the V3 rotor for the page (rotor-v3-20270107): factor of safety and fatigue life, two cases each, drawn from the analysis' web data
// with the tour's colours (red = low factor, short life) and seen from outboard as in the tour. The ring marks the lowest value.
//   node tools/brake-v3-20270107/maps.cjs <web folder> <out folder>        (PLAYWRIGHT_MODULE, SHARP_MODULE, Chrome)
const fs = require('fs'), path = require('path'), { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core'), sharp = require(process.env.SHARP_MODULE || 'sharp'), { serve } = require('../model-tour/brake-tour/shoot.cjs');
const [FROM, OUT] = process.argv.slice(2), W = 1200, H = 1320;
const PICTURES = [
  ['strength-case-1', 'c1', 'strength', 'Case 1, driven like Mk.7', 'Lowest 2.95 at 2.0 kW; 2.07 at 2.75 kW', ['6+', '1'], 'Factor of safety'],
  ['strength-case-2', 'c2', 'strength', 'Case 2, driven like Mk.8', 'Lowest 1.19 at 4.9 kW', ['6+', '1'], 'Factor of safety'],
  ['life-case-1', 'c1', 'life', 'Case 1, driven like Mk.7', 'Minimum fatigue life 15 endurance events', ['100 million+', '15'], 'Endurance events to the first crack, log scale'],
  ['life-case-2', 'c2', 'life', 'Case 2, driven like Mk.8', 'Minimum fatigue life 15 endurance events', ['100 million+', '15'], 'Endurance events to the first crack, log scale'],
];
(async () => {
  const { MAPS, readWeb, share } = await import('./fields.mjs'), web = readWeb(FROM), site = await serve(), browser = await chromium.launch({ channel: 'chrome' });
  fs.mkdirSync(OUT, { recursive: true });
  try {
    const page = await browser.newPage({ viewport: { width: W, height: H } });
    await page.goto(`${site.base}/404.html`);
    for (const [file, own, id, title, lowest, ticks, label] of PICTURES) {
      const map = MAPS[id], values = web[`${own}_${map.name}`], worst = values.indexOf(Math.min(...values));
      const url = await page.evaluate(async ({ W, H, xy, tri, u, worst, title, lowest, ticks, label }) => {
        const family = getComputedStyle(document.body).fontFamily; await document.fonts.ready; await Promise.all([document.fonts.load(`600 46px ${family}`), document.fonts.load(`400 34px ${family}`)]);
        const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H }), pen = canvas.getContext('2d'), S = 5.42, X = W / 2, Y = 668; pen.fillStyle = '#fff'; pen.fillRect(0, 0, W, H);
        const ramp = (v) => { const h = 4 * (1 - Math.min(1, Math.max(0, v))), f = Math.min(h, 3.99999) % 1; return h < 1 ? [1, f, 0] : h < 2 ? [1 - f, 1, 0] : h < 3 ? [0, 1, f] : [0, 1 - f, 1]; };
        // each point of a triangle has its own value, so its own place on the scale; three samples to a pixel each way
        const F = 3, big = new ImageData(W * F, 1060 * F), top = Y - 530, px = (i) => [(X + xy[2 * i + 1] * S) * F, (Y - xy[2 * i] * S - top) * F];
        for (let t = 0; t < tri.length; t += 3) {
          const a = tri[t], b = tri[t + 1], c = tri[t + 2], [ax, ay] = px(a), [bx, by] = px(b), [cx, cy] = px(c), area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
          for (let y = Math.max(0, Math.floor(Math.min(ay, by, cy))); y <= Math.ceil(Math.max(ay, by, cy)); y++) for (let x = Math.floor(Math.min(ax, bx, cx)); x <= Math.ceil(Math.max(ax, bx, cx)); x++) {
            const p = ((x - ax) * (cy - ay) - (cx - ax) * (y - ay)) / area, q = ((bx - ax) * (y - ay) - (x - ax) * (by - ay)) / area; if (p < -1e-6 || q < -1e-6 || p + q > 1 + 1e-6) continue;
            const rgb = ramp(u[a] * (1 - p - q) + u[b] * p + u[c] * q), k = 4 * (y * W * F + x); for (let n = 0; n < 3; n++) big.data[k + n] = 255 * (0.94 * rgb[n] + 0.03); big.data[k + 3] = 255;
          }
        }
        const whole = Object.assign(document.createElement('canvas'), { width: W * F, height: 1060 * F }); whole.getContext('2d').putImageData(big, 0, 0); pen.imageSmoothingQuality = 'high'; pen.drawImage(whole, 0, top, W, 1060);
        const wx = X + xy[2 * worst + 1] * S, wy = Y - xy[2 * worst] * S; for (const [style, width] of [['#fff', 9], ['#111316', 4]]) { pen.beginPath(); pen.arc(wx, wy, 26, 0, 7); pen.strokeStyle = style; pen.lineWidth = width; pen.stroke(); }
        const write = (text, x, y, size, weight, align) => { pen.font = `${weight} ${size}px ${family}`; pen.fillStyle = '#111316'; pen.textAlign = align; pen.fillText(text, x, y); };
        write(title, 40, 58, 46, 600, 'left'); write(lowest, 40, 106, 36, 400, 'left');
        for (let i = 0; i < 560; i++) { pen.fillStyle = `rgb(${ramp(i / 559).map((v) => Math.round(255 * v)).join()})`; pen.fillRect(320 + i, 1218, 1.5, 26); }
        pen.strokeStyle = '#111316'; pen.lineWidth = 1.5; pen.strokeRect(320, 1218, 560, 26); write(ticks[0], 304, 1243, 36, 400, 'right'); write(ticks[1], 896, 1243, 36, 400, 'left'); write(label, 600, 1296, 36, 400, 'center');
        return canvas.toDataURL('image/png');
      }, { W, H, xy: [...web.xy], tri: [...web.triangles], u: [...values].map((value) => share(map, value)), worst, title, lowest, ticks, label });
      const out = path.join(OUT, `${file}.webp`); await sharp(Buffer.from(url.split(',')[1], 'base64')).webp({ quality: 90 }).toFile(out); console.log(out, fs.statSync(out).size, `worst x ${web.xy[2 * worst].toFixed(1)} y ${web.xy[2 * worst + 1].toFixed(1)}`);
    }
  } finally { await browser.close(); await site.close(); }
})().catch((error) => { console.error(error); process.exit(1); });
