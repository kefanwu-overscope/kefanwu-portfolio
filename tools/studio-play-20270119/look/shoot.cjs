// The mock-ups as pictures. node shoot.cjs <pictures folder> <out folder> [screens, comma separated] [desk|phone|both] [scale] [more of the address, e.g. bg=none]
const path = require('node:path'), fs = require('node:fs'), { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright'), { serve } = require('./serve.cjs');
const ALL = 'hall,start,play,result,countdown,paused,waiting,loading,pool,weld,guitar', [pictures, out, screens = ALL, sizes = 'both', scale = '2', more = ''] = process.argv.slice(2), clear = /bg=none/.test(more); fs.mkdirSync(out, { recursive: true });
(async () => {
  const { server, origin } = await serve({ '/pictures/': path.resolve(pictures) }), browser = await chromium.launch({ channel: 'chrome' });
  try {
    for (const [size, width, height] of [['desk', 1440, 900], ['phone', 390, 844]]) if (sizes === 'both' || sizes === size) {
      const page = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor: +scale })).newPage(); page.on('pageerror', (e) => console.log('pageerror', String(e).slice(0, 300))); page.on('console', (m) => m.type() === 'error' && console.log(m.text(), m.location().url));
      for (const screen of (screens === 'all' ? ALL : screens).split(',')) {
        await page.goto(`${origin}/tools/studio-play-20270119/look/look.html?screen=${screen}${more ? `&${more}` : ''}`); await page.waitForFunction(() => window.__ready, null, { timeout: 15000 });
        await page.screenshot(clear ? { path: path.join(out, `${screen}-${size}-layer.png`), omitBackground: true } : { path: path.join(out, `${screen}-${size}.jpg`), type: 'jpeg', quality: 92 });
        // what leaves the screen, covers another control, is cut off, too small to read or too small for a thumb
        const bad = await page.evaluate(() => { const list = [], name = (e) => (e.getAttribute('aria-label') || e.textContent).trim().slice(0, 26), boxes = [];
          // the steering wheel's picture has clear margins: find what is really drawn, turned as it is
          const seen = (e, r) => { const w = e.offsetWidth, c = document.createElement('canvas'), t = parseFloat(e.style.getPropertyValue('--turn')) * Math.PI / 180, x = r.left + r.width / 2, y = r.top + r.height / 2; c.width = c.height = 400; const g = c.getContext('2d'); g.translate(200, 200); g.rotate(t); g.drawImage(e, -100, -100, 200, 200); const d = g.getImageData(0, 0, 400, 400).data; let a = 400, b = 400, f = 0, h = 0; for (let i = 0; i < 160000; i++) if (d[i * 4 + 3] > 90) { const u = i % 400, v = i / 400 | 0; a = Math.min(a, u); f = Math.max(f, u); b = Math.min(b, v); h = Math.max(h, v); } const k = w / 200; return { left: x + (a - 200) * k, right: x + (f - 200) * k, top: y + (b - 200) * k, bottom: y + (h - 200) * k }; };
          for (const e of document.querySelectorAll('#layer *')) { const r = e.getBoundingClientRect(); if (!r.width || e.closest('svg')) continue; const own = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
            if (own && parseFloat(getComputedStyle(e).fontSize) < 15) list.push(`small type ${name(e)}`); if (own && (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline')) list.push(`cut off ${name(e)}`);
            if (e.matches('button, .play-display, .play-marquee, .play-line, .play-note, .play-tip, .play-slider, .play-pad, .play-wheel img, .hall-say')) { const q = e.matches('img') ? seen(e, r) : r; if (q.left < -1 || q.top < -1 || q.right > innerWidth + 1 || q.bottom > innerHeight + 1) list.push(`outside ${name(e)} ${[q.left, q.top, q.right, q.bottom].map(Math.round)}`); if (e.matches('button:not(.hall-lamp)') && (r.height < 48 || r.width < 48)) list.push(`small ${name(e)} ${Math.round(r.width)}x${Math.round(r.height)}`); if (!e.parentElement.closest('button, .play-slider')) boxes.push([name(e), e.matches('img') ? seen(e, r) : r]); } }
          for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) { const [a, r] = boxes[i], [b, s] = boxes[j]; if (Math.min(r.right, s.right) - Math.max(r.left, s.left) > 2 && Math.min(r.bottom, s.bottom) - Math.max(r.top, s.top) > 2) list.push(`over each other: ${a} / ${b}`); } return list; });
        console.log(`${screen}-${size}`, bad.join(' | '));
      }
      await page.context().close();
    }
  } finally { await browser.close(); server.close(); }
})();
